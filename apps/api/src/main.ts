import dotenv from 'dotenv'
import { NestFactory } from '@nestjs/core'
import {
  SwaggerModule,
  DocumentBuilder,
} from '@nestjs/swagger'

import {
  AppModule,
  ObserveInstrument,
} from './app.module.js'

dotenv.config({ path: '.env' })

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  })

  const config = new DocumentBuilder()
      .setTitle('TeamFlow API')
      .setDescription('TeamFlow backend API documentation')
      .setVersion('1.0')
      .addBearerAuth()
      .build()

  const document = SwaggerModule.createDocument(app, config)

  SwaggerModule.setup('api/docs', app, document)

  await app.listen(process.env.PORT ?? 3000)
}

await bootstrap()
