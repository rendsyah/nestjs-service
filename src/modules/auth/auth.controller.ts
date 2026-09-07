import { Body, Controller, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiContract } from 'src/commons/decorators';

import { AuthService } from './auth.service';
import {
  ForgotResponse,
  LoginDto,
  LoginResponse,
  RequestOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto';

@ApiTags('Auth')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/login')
  @ApiOperation({ summary: 'Login Authentication' })
  @ApiContract({
    response: LoginResponse,
    status: HttpStatus.CREATED,
    withAuth: false,
    withForbidden: false,
    withNotFound: false,
  })
  async login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return await this.authService.login(dto);
  }

  @Post('/request-otp')
  @ApiOperation({ summary: 'Request OTP' })
  @ApiContract({
    response: ForgotResponse,
    status: HttpStatus.CREATED,
    withAuth: false,
    withForbidden: false,
    withNotFound: false,
  })
  async requestOtp(@Body() dto: RequestOtpDto): Promise<ForgotResponse> {
    return await this.authService.requestOtp(dto);
  }

  @Post('/verify-otp')
  @ApiOperation({ summary: 'Verify OTP' })
  @ApiContract({
    response: ForgotResponse,
    status: HttpStatus.CREATED,
    withAuth: false,
    withForbidden: false,
    withNotFound: false,
  })
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<ForgotResponse> {
    return await this.authService.verifyOtp(dto);
  }

  @Post('/reset-password')
  @ApiOperation({ summary: 'Reset Password' })
  @ApiContract({
    response: null,
    status: HttpStatus.CREATED,
    withAuth: false,
    withForbidden: false,
    withNotFound: false,
  })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return await this.authService.resetPassword(dto);
  }
}
