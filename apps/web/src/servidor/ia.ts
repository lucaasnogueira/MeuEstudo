import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { CRITERIOS, cortarNaFolha, contarLinhas, DISCURSIVA, MATERIA, type Correcao, type MateriaId, type Questao } from '@meuestudo/core';
import { z } from 'zod';
import { questao, respostaIa } from './esquemas';

export const iaLigada = () => !!process.env.ANTHROPIC_API_KEY;
const modelo = () => process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

export async function gerarQuestoes(m: MateriaId, assunto: string): Promise<Questao[]> {
  const r = await new Anthropic().messages.create({
    model: modelo(), max_tokens: 9000,
    messages: [{ role: 'user', content: `Você elabora questões para o concurso de Analista-Tributário da Receita Federal (banca FGV, edital 1/2026).
Crie 5 questões INÉDITAS de ${MATERIA[m].nome}${assunto ? `, sobre o assunto <assunto>${assunto}</assunto>` : ', de assuntos variados do edital'}, em nível alto, com caso prático ou proposições I, II e III.
Regras:
- 5 alternativas de tamanho parecido, exatamente uma correta; nada de "todas as anteriores".
- Legislação vigente, considerando EC 132/2023, LC 214/2025, LC 224/2025 (IRRF de 17,5% sobre JCP), LC 225/2026 e LC 227/2026 (impugnação do Decreto 70.235/1972 em 20 dias úteis).
- Não use valor ou prazo de que não tenha certeza.
- Comente citando artigo ou súmula, sem mencionar letras de alternativas.
${m === 'ing' ? '- Enunciado e alternativas em inglês; comentário em português.\n' : ''}Responda só com JSON, sem cercas de código: [{"assunto":"","enunciado":"","alternativas":["","","","",""],"correta":0,"comentario":""}]. "correta" é o índice de 0 a 4; varie a posição.` }],
  });
  const texto = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  const i = texto.indexOf('['), f = texto.lastIndexOf(']');
  let bruto: unknown = null; try { bruto = JSON.parse(texto.slice(i, f + 1)); } catch { /* tratado abaixo */ }
  const v = respostaIa.safeParse(bruto);
  if (!v.success) return [];
  const base = `${m}-i${Date.now().toString(36)}`;
  return v.data.flatMap((x, n) => {
    const q = questao.safeParse({ id: `${base}${n}`, m, o: 'i', tm: assunto || x.assunto.slice(0, 120), e: x.enunciado, a: x.alternativas, g: x.correta, c: x.comentario });
    return q.success ? [q.data] : [];
  });
}

export function explicarQuestao(q: Questao): ReadableStream<Uint8Array> {
  const L = 'ABCDE', fluxo = new Anthropic().messages.stream({
    model: modelo(), max_tokens: 2000,
    messages: [{ role: 'user', content: `Explique em português do Brasil, em texto simples sem markdown, a questão de concurso abaixo (ATRFB, FGV). Diga por que cada alternativa está certa ou errada, citando artigo ou súmula, e feche com a pegadinha. Se achar que o gabarito está errado ou desatualizado, avise na primeira linha. Não invente dispositivo.
<questao>
${q.t ? `Texto: ${q.t}\n` : ''}${q.e}
${q.a.map((a, i) => `${L[i]}) ${a}`).join('\n')}
Gabarito: ${L[q.g]}
Comentário existente: ${q.c}
</questao>` }],
  });
  const enc = new TextEncoder();
  return new ReadableStream({
    async start(c) { try { for await (const e of fluxo) if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') c.enqueue(enc.encode(e.delta.text)); c.close(); } catch (e) { console.error('explicar', e); c.error(e); } },
    cancel() { fluxo.abort(); },
  });
}

// ---------- discursiva ----------

/** Recusa do modelo ou resposta fora do formato: a rota devolve a mensagem ao usuário. */
export class ErroIa extends Error {}

/** Modelos que aceitam o fallback do servidor em caso de recusa; outros seguem sem ele. */
const COM_FALLBACK = new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']);

async function estruturado<T extends z.ZodType>(esquema: T, prompt: string, max_tokens: number): Promise<z.infer<T>> {
  const model = modelo(), fallback = COM_FALLBACK.has(model);
  const r = await new Anthropic().beta.messages.parse({
    model, max_tokens,
    ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    output_config: { format: betaZodOutputFormat(esquema) },
    messages: [{ role: 'user', content: prompt }],
  });
  if (r.stop_reason === 'refusal') throw new ErroIa('O modelo recusou este pedido. Reformule o tema ou tente de novo.');
  if (r.stop_reason === 'max_tokens' || !r.parsed_output) throw new ErroIa('A resposta da IA veio incompleta. Tente de novo.');
  return r.parsed_output as z.infer<T>;
}

const CONTEXTO = `Concurso de Analista-Tributário da Receita Federal (banca FGV, edital 1/2026). A prova discursiva tem 1 questão de Direito Tributário e Previdenciário, vale 30 pontos e deve ser respondida entre 20 e 30 linhas, à mão e sem consulta.
Legislação vigente a considerar, além da CF, do CTN, da Lei 8.212/1991 e do Decreto 70.235/1972: EC 132/2023, LC 214/2025, LC 225/2026 (Código de Defesa do Contribuinte) e LC 227/2026.`;

const temaIa = z.object({ assunto: z.string(), tema: z.string() });
export async function gerarTemaDiscursiva(assunto: string) {
  const t = await estruturado(temaIa, `${CONTEXTO}

Escreva UMA questão discursiva inédita no estilo da FGV${assunto ? ` sobre <assunto>${assunto}</assunto>` : ', de assunto relevante do edital de Direito Tributário e Previdenciário'}.
Formato: um caso prático curto (personagens genéricos, como "a sociedade empresária X") seguido de "Responda de forma fundamentada:" e de 2 ou 3 itens a), b), c) que se respondam bem em 20 a 30 linhas no total.
Não use valores, alíquotas ou prazos de que não tenha certeza; prefira pedir conceitos, requisitos e efeitos.
Em "assunto", dê um nome curto ao tema (até 6 palavras). Em "tema", o enunciado completo, com quebras de linha.`, 4000);
  return { assunto: t.assunto.trim().slice(0, 160), tema: t.tema.trim().slice(0, 6000) };
}

const notaIa = z.object({ nota: z.number(), comentario: z.string() });
const correcaoIa = z.object({
  espelho: z.array(z.string()), conteudo: notaIa, fundamentacao: notaIa, expressao: notaIa,
  pontosFortes: z.array(z.string()), faltou: z.array(z.string()), errosJuridicos: z.array(z.string()), dispositivos: z.array(z.string()), modelo: z.string(),
});

export async function corrigirDiscursiva(tema: string, textoOriginal: string): Promise<Correcao> {
  const linhas = contarLinhas(textoOriginal), { texto, cortou } = cortarNaFolha(textoOriginal);
  const c = await estruturado(correcaoIa, `${CONTEXTO}

Você é examinador da FGV e corrige a resposta de um candidato com rigor de banca. Primeiro monte o espelho de correção (os pontos que uma resposta completa precisa abordar, com o fundamento legal), depois avalie a resposta contra ele.

Critérios, a partir do item 9.7.8 do edital (acerto das respostas, grau de conhecimento do tema, fluência e coerência):
- conteudo: acerto e completude em relação ao espelho, de 0 a ${CRITERIOS.conteudo.maximo};
- fundamentacao: citação correta de dispositivos, súmulas e jurisprudência pertinentes, de 0 a ${CRITERIOS.fundamentacao.maximo};
- expressao: fluência, coerência, organização e correção da língua, de 0 a ${CRITERIOS.expressao.maximo}.
O edital manda reduzir a nota, proporcionalmente, em caso de abordagem tangencial, parcial ou diluída em divagações, e de cópia do enunciado. Resposta que não trata do tema recebe zero em conteúdo.
A resposta ocupa cerca de ${linhas} linhas manuscritas; o edital pede entre ${DISCURSIVA.linhasMin} e ${DISCURSIVA.linhasMax}.${cortou ? ` Ela passou de ${DISCURSIVA.linhasMax} linhas: o texto abaixo já foi cortado na última linha da folha, e o que sobrou não é corrigido.` : ''}${linhas < DISCURSIVA.linhasMin ? ' Ela está abaixo do mínimo: considere isso ao avaliar a completude.' : ''}

Comentários em português do Brasil, diretos, dirigidos ao candidato ("você"). Não invente dispositivo; se não tiver certeza de um número de artigo, descreva a regra sem o número. Em "modelo", escreva uma resposta nota máxima com 20 a 30 linhas, em parágrafos.

<enunciado>
${tema}
</enunciado>

<resposta_do_candidato>
${texto}
</resposta_do_candidato>`, 16000);

  const n = (k: keyof typeof CRITERIOS) => ({ nota: Math.round(Math.min(CRITERIOS[k].maximo, Math.max(0, c[k].nota)) * 2) / 2, comentario: c[k].comentario.slice(0, 4000) });
  const conteudo = n('conteudo'), fundamentacao = n('fundamentacao'), expressao = n('expressao'), lista = (x: string[], k = 20) => x.slice(0, k).map((s) => s.slice(0, 2000));
  return {
    nota: conteudo.nota + fundamentacao.nota + expressao.nota, conteudo, fundamentacao, expressao,
    espelho: lista(c.espelho), pontosFortes: lista(c.pontosFortes), faltou: lista(c.faltou), errosJuridicos: lista(c.errosJuridicos), dispositivos: lista(c.dispositivos, 30),
    modelo: c.modelo.slice(0, 12000), corrigidaEm: Date.now(),
  };
}
