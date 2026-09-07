import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const setupSwagger = (app: INestApplication) => {
  const document = new DocumentBuilder()
    .setTitle('Official NestJS Service Documentation')
    .setDescription(
      'The NestJS Service provides a comprehensive interface for accessing all system endpoints, ' +
        'managing authentication and authorization, and interacting with core data models. ' +
        'This documentation is intended for internal development teams, integration partners, and authorized clients, ' +
        'with detailed information on request/response structures, security schemes, error handling, and practical usage examples.',
    )
    .setTermsOfService('http://example.com/terms')
    .setContact('Developer', 'http://www.example.com/support', 'rndyfrdynsyh@gmail.com')
    .setVersion('1.0.0')
    .setLicense('Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0.html')
    .addBearerAuth({
      type: 'http',
      description: 'Provide a valid JWT token. Example: Bearer eyJhbGciOiJIUzI1...',
    })
    .build();

  const swaggerDocs = SwaggerModule.createDocument(app, document);
  SwaggerModule.setup('/docs', app, swaggerDocs, {
    swaggerOptions: {
      defaultModelsExpandDepth: -1,
    },
  });
};
