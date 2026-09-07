import { Module } from '@nestjs/common';

import { MenuModule } from '../menu/menu.module';
import { PermissionModule } from '../permission/permission.module';
import { UploadModule } from '../upload/upload.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [MenuModule, PermissionModule, UploadModule],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
