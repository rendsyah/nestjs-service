import { Body, Controller, Get, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ACTION, RESOURCE } from 'src/commons/constants';
import { ApiContract, Policy, User, UserClaims } from 'src/commons/decorators';
import { JwtAuthGuard, PolicyGuard } from 'src/commons/guards';

import {
  CreatePermissionDto,
  DetailPermissionDto,
  DetailPermissionResponse,
  GroupPermissionResponse,
  ListPermissionDto,
  ListPermissionResponse,
  PermissionResponse,
} from './dto';
import { PermissionService } from './permission.service';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Permissions')
@Controller({
  path: 'permissions',
  version: '1',
})
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get('/detail/:id')
  @Policy(RESOURCE.PERMISSION, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Detail Permission' })
  @ApiContract({
    response: DetailPermissionResponse,
    status: HttpStatus.OK,
  })
  async getDetail(@Param() dto: DetailPermissionDto): Promise<DetailPermissionResponse> {
    return await this.permissionService.getDetail(dto);
  }

  @Get('/groups')
  @Policy(RESOURCE.PERMISSION, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Group Permissions' })
  @ApiContract({
    response: [GroupPermissionResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getGroup(): Promise<GroupPermissionResponse[]> {
    return this.permissionService.getGroup();
  }

  @Get('/list')
  @Policy(RESOURCE.PERMISSION, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get List Permission' })
  @ApiContract({
    response: ListPermissionResponse,
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getList(@Query() dto: ListPermissionDto): Promise<ListPermissionResponse> {
    return await this.permissionService.getList(dto);
  }

  @Get()
  @Policy(RESOURCE.PERMISSION, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get All Permissions' })
  @ApiContract({
    response: [PermissionResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getAll(): Promise<PermissionResponse[]> {
    return this.permissionService.getAll();
  }

  @Post()
  @Policy(RESOURCE.PERMISSION, ACTION.CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Permission' })
  @ApiContract({
    response: null,
    status: HttpStatus.CREATED,
    withNotFound: false,
  })
  async create(@Body() dto: CreatePermissionDto, @User() user: UserClaims): Promise<void> {
    return await this.permissionService.create(dto, user);
  }
}
