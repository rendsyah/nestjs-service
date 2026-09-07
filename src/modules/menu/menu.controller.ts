import { Body, Controller, Get, HttpStatus, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ACTION, RESOURCE } from 'src/commons/constants';
import { ApiContract, Policy, User, UserClaims } from 'src/commons/decorators';
import { JwtAuthGuard, PolicyGuard } from 'src/commons/guards';

import { DetailMenuDto, MenuOptionsResponse, MenuResponse, UpdateMenuDto } from './dto';
import { MenuService } from './menu.service';

@UseGuards(JwtAuthGuard, PolicyGuard)
@ApiTags('Menus')
@Controller({
  path: 'menus',
  version: '1',
})
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get()
  @Policy(RESOURCE.MENU, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get All Menus' })
  @ApiContract({
    response: [MenuResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getAll(): Promise<MenuResponse[]> {
    return await this.menuService.getAll();
  }

  @Get('/options')
  @Policy(RESOURCE.MENU, ACTION.READ)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Options Menu' })
  @ApiContract({
    response: [MenuResponse],
    status: HttpStatus.OK,
    withNotFound: false,
  })
  async getOptions(): Promise<MenuOptionsResponse[]> {
    return await this.menuService.getOptions();
  }

  @Patch('/:id')
  @Policy(RESOURCE.MENU, ACTION.UPDATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Menu' })
  @ApiContract({
    response: null,
    status: HttpStatus.OK,
  })
  async update(
    @Param() param: DetailMenuDto,
    @Body() dto: UpdateMenuDto,
    @User() user: UserClaims,
  ): Promise<void> {
    return await this.menuService.update(param, dto, user);
  }
}
