import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // vazio só durante o `prisma generate`, que não acessa o banco
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || '' },
});
