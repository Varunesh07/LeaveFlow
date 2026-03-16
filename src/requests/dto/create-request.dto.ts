import { ApiProperty } from '@nestjs/swagger';
import { LeaveType } from '@prisma/client';
import { IsDateString, IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class CreateRequestDto {
  @ApiProperty({ enum: LeaveType, example: LeaveType.VACATION })
  @IsEnum(LeaveType)
  type: LeaveType;

  @ApiProperty({ example: '2025-06-01' })
  @IsDateString()
  start_date: string;

  @ApiProperty({ example: '2025-06-05' })
  @IsDateString()
  end_date: string;

  @ApiProperty({ example: 'Family vacation' })
  @IsString()
  @IsNotEmpty()
  reason: string;
}
