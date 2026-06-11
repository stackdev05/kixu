import "dotenv/config";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { NestFactory } from "@nestjs/core";
import { ValidationPipe, type INestApplication } from "@nestjs/common";

import { AppModule } from "./app.module";

const DEV_ORIGINS = ["http://localhost:3000", "http://localhost:5173"];

function parseOrigins(): Set<string> {
  const fromEnv =
    process.env.CORS_ORIGINS?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];
  return new Set([...DEV_ORIGINS, ...fromEnv]);
}

function parseOriginRegex(): RegExp | null {
  const pattern = process.env.CORS_ORIGIN_REGEX?.trim();
  return pattern ? new RegExp(pattern) : null;
}

function resolvePort(): number {
  // Railway injects PORT; API_PORT is the local-dev override.
  return Number(process.env.PORT) || Number(process.env.API_PORT) || 3001;
}

async function setupSwagger(app: INestApplication): Promise<void> {
  const { DocumentBuilder, SwaggerModule } = await import("@nestjs/swagger");

  const pkg = JSON.parse(
    readFileSync(join(__dirname, "..", "package.json"), "utf8"),
  ) as { version: string };

  const config = new DocumentBuilder()
    .setTitle("Kixu API")
    .setVersion(pkg.version)
    .addBearerAuth()
    .addBearerAuth(
      { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      "optional-bearer",
    )
    .addTag("health", "Service health checks")

    .addTag("auth", "Authentication and session")

    .addTag("public-games", "Public games catalog")
    .addTag("public-categories", "Public categories")
    .addTag("public-search", "Public search")
    .addTag("public-play-events", "Public play tracking")
    .addTag("public-layout", "Public landing layout")
    .addTag("public-developers", "Public developer index")

    .addTag("admin/dashboard", "Admin dashboard metrics")
    .addTag("admin/games", "Admin game management")
    .addTag("admin/categories", "Admin category management")
    .addTag("admin/tags", "Admin tag management")
    .addTag("admin/layout", "Admin landing layout editor")
    .addTag("admin/classification", "Admin AI tag-to-category classification")
    .addTag("admin/ingest", "Admin provider game ingestion")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("docs", app, document);
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const allowed = parseOrigins();
  const originRegex = parseOriginRegex();

  app.enableCors({
    origin(origin, callback) {
      if (!origin || allowed.has(origin) || originRegex?.test(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    allowedHeaders: ["Authorization", "Content-Type"],
  });

  if (process.env.SWAGGER_ENABLED === "true") {
    await setupSwagger(app);
  }

  const port = resolvePort();
  await app.listen(port, "0.0.0.0");
  // eslint-disable-next-line no-console
  console.log(`Kixu API listening on http://0.0.0.0:${port}`);
}

bootstrap();
