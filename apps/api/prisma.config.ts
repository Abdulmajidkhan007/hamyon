import { defineConfig } from 'prisma/config';

// DATABASE_URL is only required by commands that talk to the database
// (migrate, studio). `prisma generate` works without it, which keeps
// `npm ci` and the Docker build independent of any credentials.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
