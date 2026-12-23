import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE, tokenValido } from './token';

export const erro = (status: number, mensagem: string) => NextResponse.json({ erro: mensagem }, { status });

/** Autentica (cookie na web, Bearer no celular), valida o corpo e padroniza os erros. */
export function rota<C, T = undefined>(tratar: (dados: T, req: NextRequest, ctx: C) => Promise<Response>, esquema?: z.ZodType<T>) {
  return async (req: NextRequest, ctx: C) => {
    try {
      const bearer = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
      if (!(await tokenValido(bearer ?? req.cookies.get(COOKIE)?.value))) return erro(401, 'Entre novamente.');
      if (!bearer && !mesmaOrigem(req)) return erro(403, 'Origem não permitida.');
      let dados = undefined as T;
      if (esquema) {
        const r = esquema.safeParse(await req.json().catch(() => null));
        if (!r.success) return erro(400, `Dados inválidos: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
        dados = r.data;
      }
      return await tratar(dados, req, ctx);
    } catch (e) {
      console.error(req.nextUrl.pathname, e);
      return erro(500, 'Erro interno.');
    }
  };
}
/** Barreira contra CSRF nas rotas que usam cookie. */
export function mesmaOrigem(req: NextRequest) {
  if (req.method === 'GET') return true;
  const o = req.headers.get('origin');
  try { return !!o && new URL(o).host === req.headers.get('host'); } catch { return false; }
}
