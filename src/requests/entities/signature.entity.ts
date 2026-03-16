import { ApiProperty } from '@nestjs/swagger';

export class SignatureEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  request_id: string;

  @ApiProperty()
  document_version: number;

  @ApiProperty()
  signer_id: string;

  @ApiProperty()
  signature_filename: string;

  @ApiProperty()
  is_valid: boolean;

  @ApiProperty()
  signed_at: Date;
}
