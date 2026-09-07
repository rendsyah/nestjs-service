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
  CreateMenuGroupDto,
  DetailMenuGroupDto,
  DetailMenuGroupResponse,
  ListMenuGroupDto,
  ListMenuGroupResponse,
  MenuGroupOptionsResponse,
  UpdateMenuGroupDto,
} from './dto';
import { MenuGroupService } from './menu-group.service';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Menu Groups')
@Controller({
  path: 'menu-groups',
  version: '1',
})
export class MenuGroupController {
  constructor(private readonly menuGroupService: MenuGroupService) {}

  @Get('/detail/:id')
  @Policy(RESOURCE.MENU_GROUP, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Detail Menu Group' })
  @ApiContract({
    response: DetailMenuGroupResponse,
    status: HttpStatus.OK,
  })
  async getDetail(@Param() dto: DetailMenuGroupDto): Promise<DetailMenuGroupResponse> {
    return await this.menuGroupService.getDetail(dto);
  }

  @Get('/options')
  @Policy(RESOURCE.MENU_GROUP, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Options Menu Group' })
  @ApiContract({
    response: [MenuGroupOptionsResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getOptions(): Promise<MenuGroupOptionsResponse[]> {
    return this.menuGroupService.getOptions();
  }

  @Get('/list')
  @Policy(RESOURCE.MENU_GROUP, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get List Menu Group' })
  @ApiContract({
    response: ListMenuGroupResponse,
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getList(@Query() dto: ListMenuGroupDto): Promise<ListMenuGroupResponse> {
    return await this.menuGroupService.getList(dto);
  }

  @Post()
  @Policy(RESOURCE.MENU_GROUP, ACTION.CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Menu Group' })
  @ApiContract({
    response: null,
    status: HttpStatus.CREATED,
    withNotFound: false,
  })
  async create(@Body() dto: CreateMenuGroupDto, @User() user: UserClaims): Promise<void> {
    return await this.menuGroupService.create(dto, user);
  }

  @Patch('/:id')
  @Policy(RESOURCE.MENU_GROUP, ACTION.UPDATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Menu Group' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async update(
    @Param() param: DetailMenuGroupDto,
    @Body() dto: UpdateMenuGroupDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.menuGroupService.update(param, dto, user);
  }
}
