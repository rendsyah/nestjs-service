import { ApiProperty } from '@nestjs/swagger';

export class SessionData {
  jti: string;
  user_id: number;
}

export class SignSessionResponse {
  access_token: string;
  session_data: SessionData;
}

export class SessionResponse {
  user_id: number;
  has_session: boolean;
}

export class LoginResponse {
  @ApiProperty()
  access_token: string;

  @ApiProperty({ type: 'string' })
  redirect_to: string | null;
}

export class ForgotResponse {
  @ApiProperty()
  token: string;

  @ApiProperty()
  expires_in: number;
}
