import { randomBytes, scryptSync } from 'node:crypto';
import { beforeEach, expect, it } from 'vitest';
import { questao } from '@/servidor/esquemas';
import { senhaConfere } from '@/servidor/senha';
import { criarToken, tokenValido } from '@/servidor/token';

const hash = (s: string) => { const sal = randomBytes(16); return `scrypt:${sal.toString('base64url')}:${scryptSync(s, sal, 64).toString('base64url')}`; };
beforeEach(() => { process.env.SESSAO_SEGREDO = 'x'.repeat(48); process.env.SENHA_HASH = hash('uma-senha-comprida'); });

it('confere a senha', async () => { expect(await senhaConfere('uma-senha-comprida')).toBe(true); expect(await senhaConfere('outra-senha')).toBe(false); expect(await senhaConfere('x', '')).toBe(false); });
it('aceita só tokens assinados com a chave atual', async () => {
  const t = await criarToken();
  expect(await tokenValido(t)).toBe(true); expect(await tokenValido(`${t}a`)).toBe(false); expect(await tokenValido('')).toBe(false);
  process.env.SENHA_HASH = hash('senha-nova-aqui'); expect(await tokenValido(t)).toBe(false);
});
it('recusa configuração incompleta', async () => { process.env.SESSAO_SEGREDO = ''; await expect(criarToken()).rejects.toThrow(/SESSAO_SEGREDO/); });
it('valida questões', () => {
  const q = { id: 'leg-x1', m: 'leg', o: 'i', tm: 'IPI', e: 'Enunciado', a: ['a', 'b', 'c', 'd', 'e'], g: 4, c: '' };
  expect(questao.safeParse(q).success).toBe(true); expect(questao.safeParse({ ...q, g: 5 }).success).toBe(false); expect(questao.safeParse({ ...q, a: ['a', 'a', 'c', 'd', 'e'] }).success).toBe(false);
});
