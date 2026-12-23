import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, tokenValido } from './servidor/token';

/** Só /entrar é pública. As rotas de API fazem a própria autenticação (aceitam Bearer do app). */
export async function proxy(req: NextRequest) {
  const dentro = await tokenValido(req.cookies.get(COOKIE)?.value).catch(() => false), { pathname } = req.nextUrl;
  if (pathname === '/entrar') return dentro ? NextResponse.redirect(new URL('/', req.url)) : NextResponse.next();
  if (dentro) return NextResponse.next();
  return pathname.startsWith('/conteudo/') ? NextResponse.json({ erro: 'Entre novamente.' }, { status: 401 }) : NextResponse.redirect(new URL('/entrar', req.url));
}
export const config = { matcher: ['/((?!api/|_next/|icon.svg|manifest.webmanifest|favicon.ico).*)'] };
