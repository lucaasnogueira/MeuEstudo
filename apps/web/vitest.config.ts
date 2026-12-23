import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
const c = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({ resolve: { alias: { '@': c('./src'), 'server-only': c('./test/vazio.ts') } }, test: { include: ['test/**/*.test.ts'] } });
