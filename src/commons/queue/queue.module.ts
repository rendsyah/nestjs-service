import { Global, Module } from '@nestjs/common';

import { AppQueueService } from './queue.service';

@Global()
@Module({
  providers: [AppQueueService],
  exports: [AppQueueService],
})
export class AppQueueModule {}
