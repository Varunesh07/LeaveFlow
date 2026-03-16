import { ApiProperty } from '@nestjs/swagger';
import { ApprovalDecision } from '@prisma/client';

export class ApprovalEventEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  request_id: string;

  @ApiProperty()
  actor_id: string;

  @ApiProperty({ enum: ApprovalDecision })
  decision: ApprovalDecision;

  @ApiProperty({ nullable: true })
  comment: string | null;

  @ApiProperty()
  created_at: Date;
}
