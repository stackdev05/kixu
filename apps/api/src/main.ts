import "dotenv/config";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";

import { AppModule } from "./app.module";

async function setupSwagger(app: INestApplication): Promise<void> {
  const { DocumentBuilder, SwaggerModule } = await import("@nestjs/swagger");

  const pkg = JSON.parse(
    readFileSync(join(__dirname, "..", "package.json"), "utf8"),
  ) as { version: string };

  const config = new DocumentBuilder()
    .setTitle("Kixu API")
    .setVersion(pkg.version)
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("docs", app, document);
}

const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:5173",
  "https://kixu.com",
  "https://www.kixu.com",
  "https://admin.kixu.com",
];

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  });

  if (process.env.SWAGGER_ENABLED === "true") {
    await setupSwagger(app);
  }

  const port = Number(process.env.API_PORT) || 3001;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`Kixu API listening on http://localhost:${port}`);
}

bootstrap();
