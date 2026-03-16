import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalDecision } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class ManagerDecisionDto {
  @ApiProperty({ enum: ApprovalDecision, example: ApprovalDecision.APPROVED })
  @IsEnum(ApprovalDecision)
  decision: ApprovalDecision;

  @ApiPropertyOptional({ example: 'Please attach proper documents' })
  @IsString()
  @IsOptional()
  comment?: string;
}
