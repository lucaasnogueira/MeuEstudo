import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/servidor/db';
import { erro, mesmaOrigem } from '@/servidor/rota';
import { senhaConfere } from '@/servidor/senha';
import { COOKIE, criarToken, DURACAO } from '@/servidor/token';

const JANELA = 15 * 60_000, POR_IP = 5, TOTAL = 30;
const corpo = z.object({ senha: z.string().min(1).max(200), aparelho: z.enum(['web', 'app']).default('web') });

export async function POST(req: NextRequest) {
  try {
    const r = corpo.safeParse(await req.json().catch(() => null));
    if (!r.success) return erro(400, 'Informe a senha.');
    if (r.data.aparelho === 'web' && !mesmaOrigem(req)) return erro(403, 'Origem não permitida.');
    const ip = (req.headers.get('x-vercel-forwarded-for') ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',').at(-1))?.trim().slice(0, 64) || 'local', desde = new Date(Date.now() - JANELA);
    const [doIp, total] = await Promise.all([db().tentativaLogin.count({ where: { ip, em: { gt: desde } } }), db().tentativaLogin.count({ where: { em: { gt: desde } } })]);
    if (doIp >= POR_IP || total >= TOTAL) return erro(429, 'Muitas tentativas. Aguarde 15 minutos.');
    if (!(await senhaConfere(r.data.senha))) { await db().tentativaLogin.create({ data: { ip } }); return erro(401, 'Senha incorreta.'); }
    await db().tentativaLogin.deleteMany({ where: { OR: [{ ip }, { em: { lt: desde } }] } });
    const token = await criarToken();
    if (r.data.aparelho === 'app') return NextResponse.json({ token });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' && req.nextUrl.hostname !== 'localhost', sameSite: 'lax', path: '/', maxAge: DURACAO });
    return res;
  } catch (e) { console.error('entrar', e); return erro(500, 'Erro interno. Confira a configuração do servidor.'); }
}
