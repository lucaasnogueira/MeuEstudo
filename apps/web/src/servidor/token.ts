import { jwtVerify, SignJWT } from 'jose';

export const COOKIE = 'meuestudo';
export const DURACAO = 60 * 60 * 24 * 90;

/** O hash da senha entra na chave: trocar a senha encerra todas as sessões. */
function chave() {
  const s = process.env.SESSAO_SEGREDO, h = process.env.SENHA_HASH;
  if (!s || s.length < 32 || !h) throw new Error('Configure SENHA_HASH e SESSAO_SEGREDO (rode: pnpm senha)');
  return new TextEncoder().encode(`${s}|${h}`);
}
export const criarToken = async () => new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('dono').setIssuedAt().setExpirationTime(`${DURACAO}s`).sign(chave());
export async function tokenValido(t: string | undefined | null) {
  if (!t) return false;
  const k = chave();
  try { return (await jwtVerify(t, k, { algorithms: ['HS256'], subject: 'dono' })).payload.sub === 'dono'; } catch { return false; }
}
