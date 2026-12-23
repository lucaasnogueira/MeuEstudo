import { NextResponse } from 'next/server';
import { rota } from '@/servidor/rota';
import { COOKIE } from '@/servidor/token';
export const POST = rota(async () => { const r = NextResponse.json({ ok: true }); r.cookies.delete(COOKIE); return r; });
