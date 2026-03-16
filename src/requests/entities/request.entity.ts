import { ApiProperty } from '@nestjs/swagger';
import { LeaveType, LeaveStatus } from '@prisma/client';
import { DocumentEntity } from './document.entity';
import { SignatureEntity } from './signature.entity';
import { ApprovalEventEntity } from './approval-event.entity';

export class RequestEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  employee_id: string;

  @ApiProperty({ enum: LeaveType })
  type: LeaveType;

  @ApiProperty()
  start_date: Date;

  @ApiProperty()
  end_date: Date;

  @ApiProperty()
  reason: string;

  @ApiProperty({ enum: LeaveStatus })
  status: LeaveStatus;

  @ApiProperty()
  current_document_version: number;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;

  @ApiProperty({ type: [DocumentEntity], required: false })
  documents?: DocumentEntity[];

  @ApiProperty({ type: [SignatureEntity], required: false })
  signatures?: SignatureEntity[];

  @ApiProperty({ type: [ApprovalEventEntity], required: false })
  approval_events?: ApprovalEventEntity[];
}
