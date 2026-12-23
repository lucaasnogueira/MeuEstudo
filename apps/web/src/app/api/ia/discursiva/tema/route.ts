import { NextResponse } from 'next/server';
import { pedidoTema } from '@/servidor/esquemas';
import { ErroIa, gerarTemaDiscursiva, iaLigada } from '@/servidor/ia';
import { erro, rota } from '@/servidor/rota';
export const maxDuration = 120;
export const POST = rota(async ({ assunto }) => {
  if (!iaLigada()) return erro(501, 'Configure ANTHROPIC_API_KEY para gerar temas com IA. Os temas prontos funcionam sem ela.');
  try { return NextResponse.json(await gerarTemaDiscursiva(assunto)); }
  catch (e) { if (e instanceof ErroIa) return erro(502, e.message); throw e; }
}, pedidoTema);
