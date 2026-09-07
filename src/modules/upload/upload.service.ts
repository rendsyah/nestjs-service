import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  HttpException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import fs from 'fs';
import path from 'path';

import { AppConfigService } from 'src/commons/config';
import { AppLoggerService } from 'src/commons/logger';
import { AppQueueService } from 'src/commons/queue';
import { deleteFile, validateFileContent } from 'src/commons/utils';

import {
  DirectUploadResponse,
  PresignUploadDto,
  PresignUploadResponse,
  ProcessUploadDto,
  VerifyClaims,
} from './dto';
import { UPLOAD_CONSTANTS } from './upload.constant';

@Injectable()
export class UploadService implements OnModuleInit {
  private readonly TMP_DIR = path.resolve(process.cwd(), '..', 'public', 'tmp');

  constructor(
    private readonly configService: AppConfigService,
    private readonly loggerService: AppLoggerService,
    private readonly queueService: AppQueueService,
    private readonly jwtService: JwtService,

    @InjectQueue(UPLOAD_CONSTANTS.QUEUE.NAME)
    private readonly uploadQueue: Queue,
  ) {
    this.loggerService.setContext(UploadService.name);
  }

  onModuleInit() {
    if (!fs.existsSync(this.TMP_DIR)) {
      fs.mkdirSync(this.TMP_DIR, { recursive: true });
    }
  }

  /**
   * Handle presign upload
   * @param dto
   * @returns
   */
  async presign(dto: PresignUploadDto): Promise<PresignUploadResponse> {
    if (dto.filesize > UPLOAD_CONSTANTS.UPLOAD.MAX_FILE_SIZE) {
      throw new BadRequestException('File size is too large');
    }

    const generateExt = path.extname(dto.filename);
    const generateFilename = `${randomUUID()}${generateExt}`;
    const generateContext = path.basename(dto.context);

    const generateExpires = this.configService.UPLOAD_JWT_EXPIRES_IN;
    const generateToken = await this.jwtService.signAsync(
      {
        context: generateContext,
        filename: generateFilename,
        filesize: dto.filesize,
        mimetype: dto.mimetype,
      },
      {
        secret: this.configService.UPLOAD_JWT_SECRET,
        expiresIn: generateExpires,
      },
    );

    const generateURL = '/upload/direct';

    return {
      url: generateURL,
      token: generateToken,
      expires: generateExpires,
    };
  }

  /**
   * Handle direct upload
   * @param request
   * @returns
   */
  async direct(request: Request): Promise<DirectUploadResponse> {
    const auth = request.headers.authorization;
    const token = auth?.replace(/^Bearer\s+/i, '') ?? '';

    let verify: VerifyClaims;

    try {
      verify = await this.jwtService.verifyAsync<VerifyClaims>(token, {
        secret: this.configService.UPLOAD_JWT_SECRET,
      });
    } catch {
      throw new UnauthorizedException();
    }

    const safeFilename = path.basename(verify.filename);
    const filename = path.join('/assets', path.basename(verify.context), safeFilename);
    const savePath = path.resolve(this.TMP_DIR, safeFilename);

    const stream = fs.createWriteStream(savePath);

    await new Promise<void>((resolve, reject) => {
      let isAborted = false;
      let isResolved = false;
      let isRejected = false;

      const safeReject = (err: Error) => {
        if (!isRejected) {
          isRejected = true;
          reject(err);
        }
      };

      const cleanup = async () => {
        request.unpipe(stream);
        stream.destroy();
        await deleteFile(savePath);
      };

      request.on('close', () => {
        if (isResolved) return;
        if (!request.complete) {
          isAborted = true;
          void cleanup();
          safeReject(new HttpException('Request aborted', 499));
          return;
        }
        if (!stream.writableEnded && !isAborted) {
          isAborted = true;
          void cleanup();
          safeReject(new HttpException('Connection closed', 499));
        }
      });

      stream.on('finish', () => {
        if (!isAborted) {
          isResolved = true;
          resolve();
        }
      });

      stream.on('error', (error) => {
        if (!isAborted) {
          void cleanup();
          safeReject(error);
        }
      });

      request.pipe(stream);
    });

    const stat = await fs.promises.stat(savePath);
    const actualSize = stat.size;

    if (actualSize !== verify.filesize) {
      await deleteFile(savePath);
      throw new BadRequestException('File size mismatch');
    }

    if (actualSize > UPLOAD_CONSTANTS.UPLOAD.MAX_FILE_SIZE) {
      await deleteFile(savePath);
      throw new BadRequestException('File size is too large');
    }

    const isValid = await validateFileContent(savePath, verify.mimetype);

    if (!isValid) {
      await deleteFile(savePath);
      throw new BadRequestException('Invalid file content');
    }

    return {
      filename,
    };
  }

  /**
   * Handle process upload
   * @param dto
   */
  async process(dto: ProcessUploadDto): Promise<void> {
    await this.queueService.add(this.uploadQueue, UPLOAD_CONSTANTS.QUEUE.JOB, dto, {
      attempts: UPLOAD_CONSTANTS.QUEUE.ATTEMPT,
      backoff: UPLOAD_CONSTANTS.QUEUE.BACKOFF_MS,
      removeOnComplete: UPLOAD_CONSTANTS.QUEUE.REMOVE_ON_COMPLETE,
    });
    this.loggerService.info('Upload: job added to queue', {
      job_name: UPLOAD_CONSTANTS.QUEUE.JOB,
      data: dto,
    });
  }
}
