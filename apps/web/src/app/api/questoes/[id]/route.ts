import type { Questao } from '@meuestudo/core';
import { NextResponse } from 'next/server';
import { Prisma } from '@/gerado/client';
import { questao } from '@/servidor/esquemas';
import { erro, rota } from '@/servidor/rota';
import { comTrava } from '@/servidor/sync';

type Ctx = { params: Promise<{ id: string }> };
/** Grava a correção de uma questão; os aparelhos recebem na próxima sincronização. */
export const PUT = rota<Ctx, Questao>(async (q, _r, { params }) => {
  const { id } = await params;
  if (q.id !== id) return erro(400, 'Identificador divergente.');
  const dados = q as unknown as Prisma.InputJsonObject;
  await comTrava((tx) => tx.questao.upsert({ where: { id }, create: { id, dados }, update: { dados } }));
  return NextResponse.json({ ok: true });
}, questao);
/** Restaura a questão original (ou remove uma gerada). */
export const DELETE = rota<Ctx>(async (_d, _r, { params }) => {
  const { id } = await params;
  await comTrava((tx) => tx.questao.updateMany({ where: { id }, data: { dados: Prisma.DbNull } }));
  return NextResponse.json({ ok: true });
});
