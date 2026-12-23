import { NextResponse } from 'next/server';
import { pedidoCorrigir } from '@/servidor/esquemas';
import { corrigirDiscursiva, ErroIa, iaLigada } from '@/servidor/ia';
import { erro, rota } from '@/servidor/rota';
export const maxDuration = 300;
export const POST = rota(async ({ tema, texto }) => {
  if (!iaLigada()) return erro(501, 'Configure ANTHROPIC_API_KEY para corrigir a discursiva.');
  try { return NextResponse.json(await corrigirDiscursiva(tema, texto)); }
  catch (e) { if (e instanceof ErroIa) return erro(502, e.message); throw e; }
}, pedidoCorrigir);
