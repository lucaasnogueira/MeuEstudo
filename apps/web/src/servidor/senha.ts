import { scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify<string, Buffer, number, Buffer>(scrypt);
export async function senhaConfere(senha: string, hash = process.env.SENHA_HASH ?? '') {
  const [tipo, sal, esperado] = hash.split(':');
  if (tipo !== 'scrypt' || !sal || !esperado) return false;
  const b = Buffer.from(esperado, 'base64url');
  return timingSafeEqual(await derivar(senha, Buffer.from(sal, 'base64url'), b.length), b);
}
