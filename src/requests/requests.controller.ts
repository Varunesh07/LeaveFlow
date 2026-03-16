import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { RequestsService } from './requests.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { ManagerDecisionDto } from './dto/manager-decision.dto';
import { HrDecisionDto } from './dto/hr-decision.dto';
import { RequestEntity } from './entities/request.entity';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('Requests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('requests')
export class RequestsController {
  constructor(private requestsService: RequestsService) {}

  // ─── CREATE REQUEST ───────────────────────────────────────────────
  @Post()
  @ApiOperation({ summary: 'Create a leave request' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type', 'start_date', 'end_date', 'reason'],
      properties: {
        type: { type: 'string', enum: ['VACATION', 'EMERGENCY'] },
        start_date: { type: 'string', example: '2026-06-01' },
        end_date: { type: 'string', example: '2026-06-05' },
        reason: { type: 'string', example: 'Family vacation' },
        document: {
          type: 'string',
          format: 'binary',
          description: 'Required for EMERGENCY',
        },
        signature: {
          type: 'string',
          format: 'binary',
          description: 'Required for EMERGENCY',
        },
      },
    },
  })
  @ApiResponse({ status: 201, type: RequestEntity })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'document', maxCount: 1 },
        { name: 'signature', maxCount: 1 },
      ],
      { storage: memoryStorage() },
    ),
  )
  create(
    @Body() dto: CreateRequestDto,
    @CurrentUser() currentUser,
    @UploadedFiles()
    files: {
      document?: Express.Multer.File[];
      signature?: Express.Multer.File[];
    },
  ) {
    return this.requestsService.create(
      dto,
      currentUser,
      files?.document?.[0],
      files?.signature?.[0],
    );
  }

  // ─── UPDATE REQUEST (when RETURNED) ──────────────────────────────
  @Patch(':id')
  @ApiOperation({ summary: 'Edit a returned leave request' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', example: 'Updated reason' },
        start_date: { type: 'string', example: '2026-06-01' },
        end_date: { type: 'string', example: '2026-06-05' },
        document: {
          type: 'string',
          format: 'binary',
          description: 'Optional — only for EMERGENCY',
        },
        signature: {
          type: 'string',
          format: 'binary',
          description: 'Optional — only for EMERGENCY',
        },
      },
    },
  })
  @ApiResponse({ status: 200, type: RequestEntity })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'document', maxCount: 1 },
        { name: 'signature', maxCount: 1 },
      ],
      { storage: memoryStorage() },
    ),
  )
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRequestDto,
    @CurrentUser() currentUser,
    @UploadedFiles()
    files: {
      document?: Express.Multer.File[];
      signature?: Express.Multer.File[];
    },
  ) {
    return this.requestsService.update(
      id,
      dto,
      currentUser,
      files?.document?.[0],
      files?.signature?.[0],
    );
  }

  // ─── GET ALL REQUESTS ─────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: 'Get all requests scoped by role' })
  @ApiResponse({ status: 200, type: [RequestEntity] })
  findAll(@CurrentUser() currentUser) {
    return this.requestsService.findAll(currentUser);
  }

  // ─── GET ONE REQUEST ──────────────────────────────────────────────
  @Get(':id')
  @ApiOperation({ summary: 'Get full details of a request' })
  @ApiResponse({ status: 200, type: RequestEntity })
  @ApiResponse({ status: 404, description: 'Request not found' })
  findOne(@Param('id') id: string, @CurrentUser() currentUser) {
    return this.requestsService.findOne(id, currentUser);
  }

  // ─── MANAGER DECISION ─────────────────────────────────────────────
  @Patch(':id/manager')
  @Roles(Role.MANAGER)
  @ApiOperation({ summary: 'Manager approves, rejects or returns a request' })
  @ApiResponse({ status: 200, type: RequestEntity })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  managerDecision(
    @Param('id') id: string,
    @Body() dto: ManagerDecisionDto,
    @CurrentUser() currentUser,
  ) {
    return this.requestsService.managerDecision(id, dto, currentUser);
  }

  // ─── HR DECISION ──────────────────────────────────────────────────
  @Patch(':id/hr')
  @Roles(Role.HR)
  @ApiOperation({ summary: 'HR approves, rejects or returns a request' })
  @ApiResponse({ status: 200, type: RequestEntity })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  hrDecision(
    @Param('id') id: string,
    @Body() dto: HrDecisionDto,
    @CurrentUser() currentUser,
  ) {
    return this.requestsService.hrDecision(id, dto, currentUser);
  }
}
