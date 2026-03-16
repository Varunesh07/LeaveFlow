import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalDecision } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class HrDecisionDto {
  @ApiProperty({ enum: ApprovalDecision, example: ApprovalDecision.APPROVED })
  @IsEnum(ApprovalDecision)
  decision: ApprovalDecision;

  @ApiPropertyOptional({ example: 'Insufficient documentation' })
  @IsString()
  @IsOptional()
  comment?: string;
}
