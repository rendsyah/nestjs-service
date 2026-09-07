import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PermissionService } from 'src/modules/permission/permission.service';

import { POLICY_KEY, UserClaims } from '../decorators';

@Injectable()
export class PolicyGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const policy = this.reflector.getAllAndOverride<
      { resource: string; action: string } | undefined
    >(POLICY_KEY, [context.getHandler(), context.getClass()]);

    if (!policy) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as UserClaims;

    const hasPolicy = await this.permissionService.authorize(
      policy.resource,
      policy.action,
      user.roles,
    );

    if (!hasPolicy) {
      throw new ForbiddenException('Forbidden resources');
    }

    return true;
  }
}
