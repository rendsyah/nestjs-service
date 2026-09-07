import { SetMetadata } from '@nestjs/common';

export const POLICY_KEY = 'policy';
export const Policy = (resource: string, action: string) =>
  SetMetadata(POLICY_KEY, { resource, action });
