import { Inject, Injectable } from '@nestjs/common';
import { Dir } from 'fs';
import fs from 'fs/promises';
import { Kysely } from 'kysely';
import path from 'path';

import { AppLoggerService } from 'src/commons/logger';
import { deleteFile } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import { CRON_CONSTANTS } from './cron.constant';
import { CleanupCronResponse } from './dto';

@Injectable()
export class CronService {
  private readonly TMP_DIR = path.resolve(process.cwd(), '..', 'public', 'tmp');

  constructor(
    @Inject(DB_CONNECTION) private readonly db: Kysely<DB>,
    private readonly loggerService: AppLoggerService,
  ) {
    this.loggerService.setContext(CronService.name);
  }

  /**
   * Handle cleanup OTP
   * @returns
   */
  async cleanupOtp(): Promise<number> {
    const result = await this.db
      .deleteFrom('otp')
      .where('expires_at', '<', new Date())
      .executeTakeFirst();

    this.loggerService.info('Cron: expired OTPs cleaned', {
      deletedCount: Number(result.numDeletedRows),
    });

    return Number(result.numDeletedRows);
  }

  /**
   * Handle cleanup temp files
   * @returns
   */
  async cleanupTempFiles(): Promise<number> {
    const now = Date.now();
    let deletedCount = 0;
    let dir: Dir;

    try {
      dir = await fs.opendir(this.TMP_DIR);
    } catch {
      this.loggerService.warn('Cron: temp directory not found, skipping cleanup', {
        dir: this.TMP_DIR,
      });
      return 0;
    }

    for await (const dirent of dir) {
      if (deletedCount >= CRON_CONSTANTS.BATCH_LIMIT) {
        this.loggerService.info('Cron: batch limit reached, more files remaining', {
          deletedCount,
          limit: CRON_CONSTANTS.BATCH_LIMIT,
        });
        break;
      }

      if (dirent.isFile()) {
        const filePath = path.join(this.TMP_DIR, dirent.name);

        try {
          const stat = await fs.stat(filePath);
          if (now - stat.mtimeMs > CRON_CONSTANTS.MAX_AGE_MS) {
            await deleteFile(filePath);
            deletedCount++;
          }
        } catch {
          this.loggerService.error('Cron: failed to process temp file, skipping', {
            file: dirent.name,
          });
        }
      }
    }

    if (deletedCount > 0) {
      this.loggerService.info('Cron: temp files cleaned', { deletedCount });
    }

    return deletedCount;
  }

  /**
   * Handle cleanup cron
   * @returns
   */
  async cleanup(): Promise<CleanupCronResponse> {
    const [otpDeleted, filesDeleted] = await Promise.all([
      this.cleanupOtp(),
      this.cleanupTempFiles(),
    ]);

    return {
      otpDeleted,
      filesDeleted,
    };
  }
}
