import { ExecutionContext, createParamDecorator } from '@nestjs/common';

export type UserClaims = {
  id: number;
  uuid: string;
  roles: string[];
};

export const User = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<{ user: UserClaims }>();
  return request.user;
});
