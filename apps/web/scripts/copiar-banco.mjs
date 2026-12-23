// Publica o banco de questões como arquivos estáticos (protegidos por login em src/proxy.ts).
import { cpSync, rmSync } from 'node:fs';
const destino = new URL('../public/conteudo/', import.meta.url);
rmSync(destino, { recursive: true, force: true });
cpSync(new URL('../../../packages/banco/dados/', import.meta.url), destino, { recursive: true });
