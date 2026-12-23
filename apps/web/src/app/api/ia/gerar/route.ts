import { NextResponse } from 'next/server';
import type { Prisma } from '@/gerado/client';
import { pedidoGerar } from '@/servidor/esquemas';
import { gerarQuestoes, iaLigada } from '@/servidor/ia';
import { erro, rota } from '@/servidor/rota';
import { comTrava } from '@/servidor/sync';
export const maxDuration = 120;
export const POST = rota(async ({ materia, assunto }) => {
  if (!iaLigada()) return erro(501, 'Configure ANTHROPIC_API_KEY para gerar questões.');
  const qs = await gerarQuestoes(materia, assunto);
  if (!qs.length) return erro(502, 'A geração não devolveu questões válidas. Tente de novo.');
  await comTrava((tx) => tx.questao.createMany({ data: qs.map((q) => ({ id: q.id, dados: q as unknown as Prisma.InputJsonObject })) }));
  return NextResponse.json({ ids: qs.map((q) => q.id) });
}, pedidoGerar);
