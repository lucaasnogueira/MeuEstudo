import { questao } from '@/servidor/esquemas';
import { explicarQuestao, iaLigada } from '@/servidor/ia';
import { erro, rota } from '@/servidor/rota';
export const maxDuration = 120;
export const POST = rota(async (q) => (iaLigada() ? new Response(explicarQuestao(q), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }) : erro(501, 'Configure ANTHROPIC_API_KEY para usar as explicações.')), questao);
