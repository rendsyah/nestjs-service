import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ACTION, RESOURCE } from 'src/commons/constants';
import { ApiContract, Policy, User, UserClaims } from 'src/commons/decorators';
import { JwtAuthGuard, PolicyGuard } from 'src/commons/guards';

import {
  CreateRoleDto,
  DetailRoleDto,
  DetailRoleResponse,
  ListRoleDto,
  ListRoleResponse,
  RoleOptionsResponse,
  UpdateRoleDto,
} from './dto';
import { RoleService } from './role.service';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Roles')
@Controller({
  path: 'roles',
  version: '1',
})
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get('/detail/:id')
  @Policy(RESOURCE.ROLE, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Detail Role' })
  @ApiContract({ response: DetailRoleResponse, status: HttpStatus.OK })
  async getDetail(@Param() dto: DetailRoleDto): Promise<DetailRoleResponse> {
    return await this.roleService.getDetail(dto);
  }

  @Get('/options')
  @Policy(RESOURCE.ROLE, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Options Role' })
  @ApiContract({
    response: [RoleOptionsResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getOptions(): Promise<RoleOptionsResponse[]> {
    return this.roleService.getOptions();
  }

  @Get('/list')
  @Policy(RESOURCE.ROLE, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get List Role' })
  @ApiContract({
    response: ListRoleResponse,
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getList(@Query() dto: ListRoleDto): Promise<ListRoleResponse> {
    return await this.roleService.getList(dto);
  }

  @Post()
  @Policy(RESOURCE.ROLE, ACTION.CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Role' })
  @ApiContract({ response: null, status: HttpStatus.CREATED, withNotFound: false })
  async create(@Body() dto: CreateRoleDto, @User() user: UserClaims): Promise<void> {
    return await this.roleService.create(dto, user);
  }

  @Patch('/:id')
  @Policy(RESOURCE.ROLE, ACTION.UPDATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Role' })
  @ApiContract({ response: null, status: HttpStatus.OK })
  async update(
    @Param() param: DetailRoleDto,
    @Body() dto: UpdateRoleDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.roleService.update(param, dto, user);
  }
}
