import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { ManagerDecisionDto } from './dto/manager-decision.dto';
import { HrDecisionDto } from './dto/hr-decision.dto';
import { ApprovalDecision, LeaveStatus, LeaveType, Role } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService) {}

  // ─── HELPERS ────────────────────────────────────────────────────

  // saves uploaded file to disk and returns the relative path
  private saveFile(file: Express.Multer.File, folder: string): string {
    const uploadPath = path.join(process.cwd(), 'uploads', folder);

    // create folder if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    // create unique filename using timestamp to avoid conflicts
    const filename = `${Date.now()}-${file.originalname}`;
    const filepath = path.join(uploadPath, filename);

    // write file buffer to disk
    fs.writeFileSync(filepath, file.buffer);

    // return relative path to store in DB
    return `uploads/${folder}/${filename}`;
  }

  // validates that end_date is not before start_date
  private validateDates(start_date: string, end_date: string) {
    const start = new Date(start_date);
    const end = new Date(end_date);
    if (end < start) {
      throw new BadRequestException('end_date cannot be before start_date');
    }
  }

  // calculates number of days between two dates inclusive
  private calculateDays(start_date: Date, end_date: Date): number {
    const diff = end_date.getTime() - start_date.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }

  // ─── CREATE REQUEST ─────────────────────────────────────────────

  async create(
    dto: CreateRequestDto,
    currentUser: any,
    documentFile?: Express.Multer.File,
    signatureFile?: Express.Multer.File,
  ) {
    // validate dates
    this.validateDates(dto.start_date, dto.end_date);

    // EMERGENCY requires both document and signature
    if (dto.type === LeaveType.EMERGENCY) {
      if (!documentFile)
        throw new BadRequestException(
          'Document is required for EMERGENCY leave',
        );
      if (!signatureFile)
        throw new BadRequestException(
          'Signature is required for EMERGENCY leave',
        );
    }

    // check if employee has enough leave balance
    const balance = await this.prisma.leaveBalance.findUnique({
      where: {
        employee_id_year: {
          employee_id: currentUser.id,
          year: new Date().getFullYear(),
        },
      },
    });

    if (!balance)
      throw new BadRequestException('Leave balance not found for current year');

    const requestedDays = this.calculateDays(
      new Date(dto.start_date),
      new Date(dto.end_date),
    );
    const remainingDays = balance.total_allocated - balance.total_used;

    if (requestedDays > remainingDays) {
      throw new BadRequestException(
        `Not enough leave balance. Requested: ${requestedDays} days, Available: ${remainingDays} days`,
      );
    }

    // determine initial status
    // if top level manager (manager_id is null) → goes directly to HR
    const initialStatus =
      currentUser.manager_id === null
        ? LeaveStatus.PENDING_HR
        : LeaveStatus.PENDING_MANAGER;

    // create everything in a transaction so if anything fails nothing is saved
    return this.prisma.$transaction(async (tx) => {
      // create the leave request
      const request = await tx.leaveRequest.create({
        data: {
          employee_id: currentUser.id,
          type: dto.type,
          start_date: new Date(dto.start_date),
          end_date: new Date(dto.end_date),
          reason: dto.reason,
          status: initialStatus,
          current_document_version: dto.type === LeaveType.EMERGENCY ? 1 : 0,
        },
      });

      // if EMERGENCY save document and signature
      if (dto.type === LeaveType.EMERGENCY && documentFile && signatureFile) {
        const documentPath = this.saveFile(documentFile, 'documents');
        const signaturePath = this.saveFile(signatureFile, 'signatures');

        await tx.document.create({
          data: {
            request_id: request.id,
            version: 1,
            filename: documentPath,
          },
        });

        await tx.signature.create({
          data: {
            request_id: request.id,
            document_version: 1,
            signer_id: currentUser.id,
            signature_filename: signaturePath,
            is_valid: true,
          },
        });
      }

      // log the submission in approval events
      await tx.approvalEvent.create({
        data: {
          request_id: request.id,
          actor_id: currentUser.id,
          decision: ApprovalDecision.SUBMITTED,
          comment: null,
        },
      });

      return request;
    });
  }

  // ─── UPDATE REQUEST (when RETURNED) ─────────────────────────────

  async update(
    id: string,
    dto: UpdateRequestDto,
    currentUser: any,
    documentFile?: Express.Multer.File,
    signatureFile?: Express.Multer.File,
  ) {
    // fetch the request
    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
    });

    if (!request) throw new NotFoundException('Request not found');

    // only the employee who created it can edit it
    if (request.employee_id !== currentUser.id) {
      throw new NotFoundException('Request not found');
    }

    // can only edit if status is RETURNED
    if (request.status !== LeaveStatus.RETURNED) {
      throw new BadRequestException(
        'Request can only be edited when status is RETURNED',
      );
    }

    // validate dates if provided
    const start = dto.start_date ?? request.start_date.toISOString();
    const end = dto.end_date ?? request.end_date.toISOString();
    this.validateDates(start, end);

    return this.prisma.$transaction(async (tx) => {
      let newVersion = request.current_document_version;

      // if new document uploaded → increment version
      if (documentFile) {
        if (request.type !== LeaveType.EMERGENCY) {
          throw new BadRequestException(
            'Documents can only be uploaded for EMERGENCY leave',
          );
        }

        newVersion = request.current_document_version + 1;
        const documentPath = this.saveFile(documentFile, 'documents');

        await tx.document.create({
          data: {
            request_id: request.id,
            version: newVersion,
            filename: documentPath,
          },
        });
      }

      // if new signature uploaded → invalidate old, save new
      if (signatureFile) {
        if (request.type !== LeaveType.EMERGENCY) {
          throw new BadRequestException(
            'Signatures can only be uploaded for EMERGENCY leave',
          );
        }

        // invalidate all previous signatures
        await tx.signature.updateMany({
          where: { request_id: request.id },
          data: { is_valid: false },
        });

        const signaturePath = this.saveFile(signatureFile, 'signatures');

        await tx.signature.create({
          data: {
            request_id: request.id,
            document_version: newVersion,
            signer_id: currentUser.id,
            signature_filename: signaturePath,
            is_valid: true,
          },
        });
      }

      // update the request
      const updated = await tx.leaveRequest.update({
        where: { id },
        data: {
          reason: dto.reason ?? request.reason,
          start_date: dto.start_date
            ? new Date(dto.start_date)
            : request.start_date,
          end_date: dto.end_date ? new Date(dto.end_date) : request.end_date,
          current_document_version: newVersion,
          status: LeaveStatus.PENDING_MANAGER,
        },
      });

      // log resubmission
      await tx.approvalEvent.create({
        data: {
          request_id: request.id,
          actor_id: currentUser.id,
          decision: ApprovalDecision.RESUBMITTED,
          comment: null,
        },
      });

      return updated;
    });
  }

  // ─── GET ALL REQUESTS (scoped by role) ──────────────────────────

  async findAll(currentUser: any) {
    if (currentUser.role === Role.EMPLOYEE) {
      // employee sees only their own requests
      return this.prisma.leaveRequest.findMany({
        where: { employee_id: currentUser.id },
        orderBy: { created_at: 'desc' },
      });
    }

    if (currentUser.role === Role.MANAGER) {
      // manager sees requests of direct subordinates
      const subordinates = await this.prisma.user.findMany({
        where: { manager_id: currentUser.id },
        select: { id: true },
      });

      const subordinateIds = subordinates.map((s) => s.id);

      return this.prisma.leaveRequest.findMany({
        where: { employee_id: { in: subordinateIds } },
        orderBy: { created_at: 'desc' },
      });
    }

    if (currentUser.role === Role.HR) {
      // HR sees all PENDING_HR requests
      return this.prisma.leaveRequest.findMany({
        where: { status: LeaveStatus.PENDING_HR },
        orderBy: { created_at: 'desc' },
      });
    }
  }

  // ─── GET ONE REQUEST (full details) ─────────────────────────────

  async findOne(id: string, currentUser: any) {
    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        documents: { orderBy: { version: 'asc' } },
        signatures: { orderBy: { signed_at: 'asc' } },
        approval_events: { orderBy: { created_at: 'asc' } },
      },
    });

    if (!request) throw new NotFoundException('Request not found');

    // employee can only see their own
    if (
      currentUser.role === Role.EMPLOYEE &&
      request.employee_id !== currentUser.id
    ) {
      throw new NotFoundException('Request not found');
    }

    // manager can only see requests of their direct subordinates
    if (currentUser.role === Role.MANAGER) {
      const subordinate = await this.prisma.user.findFirst({
        where: {
          id: request.employee_id,
          manager_id: currentUser.id,
        },
      });

      const isOwnRequest = request.employee_id === currentUser.id;

      if (!subordinate && !isOwnRequest) {
        throw new NotFoundException('Request not found');
      }
    }

    // HR can see any request
    return request;
  }

  // ─── MANAGER DECISION ───────────────────────────────────────────

  async managerDecision(id: string, dto: ManagerDecisionDto, currentUser: any) {
    // only managers can make this decision
    if (currentUser.role !== Role.MANAGER) {
      throw new ForbiddenException('Only managers can make this decision');
    }

    // only APPROVED, REJECTED, RETURNED allowed
    if (
      ![
        ApprovalDecision.APPROVED,
        ApprovalDecision.REJECTED,
        ApprovalDecision.RETURNED,
      ].includes(dto.decision as any)
    ) {
      throw new BadRequestException('Invalid decision');
    }

    // comment mandatory for REJECTED and RETURNED
    if (
      (dto.decision === ApprovalDecision.REJECTED ||
        dto.decision === ApprovalDecision.RETURNED) &&
      !dto.comment
    ) {
      throw new BadRequestException(
        'Comment is required when rejecting or returning a request',
      );
    }

    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!request) throw new NotFoundException('Request not found');

    // request must be in PENDING_MANAGER status
    if (request.status !== LeaveStatus.PENDING_MANAGER) {
      throw new BadRequestException('Request is not pending manager approval');
    }

    // current manager must be the direct manager of the employee
    if (request.employee.manager_id !== currentUser.id) {
      throw new ForbiddenException('You are not the manager of this employee');
    }

    // determine new status based on decision
    const newStatus =
      dto.decision === ApprovalDecision.APPROVED
        ? LeaveStatus.PENDING_HR
        : dto.decision === ApprovalDecision.REJECTED
          ? LeaveStatus.REJECTED
          : LeaveStatus.RETURNED;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id },
        data: { status: newStatus },
      });

      await tx.approvalEvent.create({
        data: {
          request_id: id,
          actor_id: currentUser.id,
          decision: dto.decision,
          comment: dto.comment ?? null,
        },
      });

      return updated;
    });
  }

  // ─── HR DECISION ─────────────────────────────────────────────────

  async hrDecision(id: string, dto: HrDecisionDto, currentUser: any) {
    // only HR can make this decision
    if (currentUser.role !== Role.HR) {
      throw new ForbiddenException('Only HR can make this decision');
    }

    // only APPROVED, REJECTED, RETURNED allowed
    if (
      ![
        ApprovalDecision.APPROVED,
        ApprovalDecision.REJECTED,
        ApprovalDecision.RETURNED,
      ].includes(dto.decision as any)
    ) {
      throw new BadRequestException('Invalid decision');
    }

    // comment mandatory for REJECTED and RETURNED
    if (
      (dto.decision === ApprovalDecision.REJECTED ||
        dto.decision === ApprovalDecision.RETURNED) &&
      !dto.comment
    ) {
      throw new BadRequestException(
        'Comment is required when rejecting or returning a request',
      );
    }

    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
    });

    if (!request) throw new NotFoundException('Request not found');

    // request must be in PENDING_HR status
    if (request.status !== LeaveStatus.PENDING_HR) {
      throw new BadRequestException('Request is not pending HR approval');
    }

    // special case — if HR is approving their own request, another HR must approve it
    if (request.employee_id === currentUser.id) {
      throw new ForbiddenException('You cannot approve your own leave request');
    }

    const newStatus =
      dto.decision === ApprovalDecision.APPROVED
        ? LeaveStatus.APPROVED
        : dto.decision === ApprovalDecision.REJECTED
          ? LeaveStatus.REJECTED
          : LeaveStatus.RETURNED;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id },
        data: { status: newStatus },
      });

      // if approved increment total_used in leave balance
      if (dto.decision === ApprovalDecision.APPROVED) {
        const days = this.calculateDays(request.start_date, request.end_date);

        await tx.leaveBalance.update({
          where: {
            employee_id_year: {
              employee_id: request.employee_id,
              year: request.start_date.getFullYear(),
            },
          },
          data: { total_used: { increment: days } },
        });
      }

      await tx.approvalEvent.create({
        data: {
          request_id: id,
          actor_id: currentUser.id,
          decision: dto.decision,
          comment: dto.comment ?? null,
        },
      });

      return updated;
    });
  }
}
