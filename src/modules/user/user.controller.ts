import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

import { ACTION, RESOURCE } from 'src/commons/constants';
import {
  ApiContract,
  Policy,
  SkipTimeout,
  SkipTransform,
  User,
  UserClaims,
} from 'src/commons/decorators';
import { JwtAuthGuard, PolicyGuard } from 'src/commons/guards';

import {
  ChangePasswordUserDto,
  CreateUserDto,
  DetailUserDto,
  DetailUserResponse,
  ExportUserDto,
  ListUserDto,
  ListUserResponse,
  ResourceUserResponse,
  UpdateAccountUserDto,
  UpdateUserDto,
} from './dto';
import { UserService } from './user.service';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Users')
@Controller({
  path: 'users',
  version: '1',
})
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('/resource')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Resource User' })
  @ApiContract({
    response: ResourceUserResponse,
    status: HttpStatus.OK,
  })
  async getResource(@User() user: UserClaims): Promise<ResourceUserResponse> {
    return await this.userService.getResource(user);
  }

  @Get('/detail/:id')
  @Policy(RESOURCE.USER, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Detail User' })
  @ApiContract({
    response: DetailUserResponse,
    status: HttpStatus.OK,
  })
  async getDetail(@Param() dto: DetailUserDto): Promise<DetailUserResponse> {
    return await this.userService.getDetail(dto);
  }

  @Get('/list')
  @Policy(RESOURCE.USER, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get List User' })
  @ApiContract({
    response: ListUserResponse,
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getList(@Query() dto: ListUserDto): Promise<ListUserResponse> {
    return await this.userService.getList(dto);
  }

  @Get('/export')
  @Policy(RESOURCE.USER, ACTION.EXPORT)
  @SkipTransform()
  @SkipTimeout()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Export User' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
    withNotFound: false,
    isStream: true,
  })
  async getExport(@Query() dto: ExportUserDto, @Res() res: Response): Promise<void> {
    await this.userService.getExport(dto, res);
  }

  @Post()
  @Policy(RESOURCE.USER, ACTION.CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create User' })
  @ApiContract({
    response: null,
    status: HttpStatus.CREATED,
    withNotFound: false,
  })
  async create(@Body() dto: CreateUserDto, @User() user: UserClaims): Promise<void> {
    return await this.userService.create(dto, user);
  }

  @Patch('/account')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Account User' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async updateAccount(@Body() dto: UpdateAccountUserDto, @User() user: UserClaims): Promise<void> {
    return await this.userService.updateAccount(dto, user);
  }

  @Patch('/change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change Password User' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async changePassword(
    @Body() dto: ChangePasswordUserDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.userService.changePassword(dto, user);
  }

  @Patch('/:id')
  @Policy(RESOURCE.USER, ACTION.UPDATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update User' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async update(
    @Param() param: DetailUserDto,
    @Body() dto: UpdateUserDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.userService.update(param, dto, user);
  }
}
