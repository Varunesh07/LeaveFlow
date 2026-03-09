import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class UserEntity {
  @ApiProperty({ example: 'uuid-here' })
  id: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 'john@company.com' })
  email: string;

  @ApiProperty({ enum: Role, example: Role.EMPLOYEE })
  role: Role;

  @ApiProperty({ example: 'uuid-here', nullable: true })
  manager_id: string | null;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
  created_at: Date;
}
