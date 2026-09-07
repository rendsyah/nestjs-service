import { createZodDto } from 'nestjs-zod';

import { LoginSchema, RequestOtpSchema, VerifyOtpSchema, ResetPasswordSchema } from '../auth.pipe';

export class LoginDto extends createZodDto(LoginSchema) {}

export class RequestOtpDto extends createZodDto(RequestOtpSchema) {}

export class VerifyOtpDto extends createZodDto(VerifyOtpSchema) {}

export class ResetPasswordDto extends createZodDto(ResetPasswordSchema) {}
