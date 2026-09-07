import { ApiProperty } from '@nestjs/swagger';

export class HealthDetail {
  @ApiProperty()
  status: string;

  @ApiProperty()
  message: string;
}

export class HealthResponseDto {
  @ApiProperty()
  status: 'ok' | 'error' | 'shutting_down';

  @ApiProperty({
    type: Object,
    description: 'Healthy component details',
    example: {
      database: {
        status: 'up',
      },
      redis: {
        status: 'up',
      },
    },
  })
  info: Record<string, HealthDetail>;

  @ApiProperty({
    type: Object,
    description: 'Failed component details',
    example: {
      redis: {
        status: 'down',
        message: 'Connection timeout',
      },
    },
  })
  error: Record<string, HealthDetail>;

  @ApiProperty({
    type: Object,
    description: 'All component details',
    example: {
      database: {
        status: 'up',
      },
      redis: {
        status: 'down',
        message: 'Connection timeout',
      },
    },
  })
  details: Record<string, HealthDetail>;
}
