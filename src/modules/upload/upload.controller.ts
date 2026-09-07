import { Body, Controller, HttpStatus, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';

import { ApiContract, SkipTimeout } from 'src/commons/decorators';
import { JwtAuthGuard } from 'src/commons/guards';

import { DirectUploadResponse, PresignUploadDto, PresignUploadResponse } from './dto';
import { UploadService } from './upload.service';

@ApiTags('Upload')
@Controller({
  path: 'upload',
  version: '1',
})
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('/presign')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Presign Upload' })
  @ApiContract({
    response: PresignUploadResponse,
    status: HttpStatus.CREATED,
    withForbidden: false,
    withNotFound: false,
  })
  async presign(@Body() dto: PresignUploadDto): Promise<PresignUploadResponse> {
    return await this.uploadService.presign(dto);
  }

  @Put('/direct')
  @SkipTimeout()
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Direct Upload' })
  @ApiConsumes('application/octet-stream')
  @ApiBody({
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiContract({
    response: DirectUploadResponse,
    status: HttpStatus.OK,
    withForbidden: false,
    withNotFound: false,
  })
  async direct(@Req() request: Request): Promise<DirectUploadResponse> {
    return await this.uploadService.direct(request);
  }
}
