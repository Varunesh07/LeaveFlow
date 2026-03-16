import { ApiProperty } from '@nestjs/swagger';

export class DocumentEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  request_id: string;

  @ApiProperty()
  version: number;

  @ApiProperty()
  filename: string;

  @ApiProperty()
  uploaded_at: Date;
}
