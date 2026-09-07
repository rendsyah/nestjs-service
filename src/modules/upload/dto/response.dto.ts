import { ApiProperty } from '@nestjs/swagger';

export class VerifyClaims {
  context: string;
  filename: string;
  filesize: number;
  mimetype: string;
}

export class PresignUploadResponse {
  @ApiProperty()
  url: string;

  @ApiProperty()
  token: string;

  @ApiProperty()
  expires: number;
}

export class DirectUploadResponse {
  @ApiProperty()
  filename: string;
}
