import { ApiProperty } from '@nestjs/swagger';

export class CleanupCronResponse {
  @ApiProperty()
  otpDeleted: number;

  @ApiProperty()
  filesDeleted: number;
}
