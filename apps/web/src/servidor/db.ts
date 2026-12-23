import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/gerado/client';

const g = globalThis as { prisma?: PrismaClient };
/** Criado no primeiro uso, para o build não exigir banco. */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL');
  return (g.prisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }) }));
}
