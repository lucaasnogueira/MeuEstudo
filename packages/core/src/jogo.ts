import { MATERIA } from './concurso';
import { diaDe } from './datas';
import { venceu, type Ficha } from './revisao';
import { embaralhar } from './sorteio';
import type { MateriaId, Questao } from './tipos';

/**
 * Jogo de cartas com as afirmações de certo ou errado do banco. Cada resposta vira uma Resposta comum,
 * então alimenta a revisão espaçada e o painel de desempenho como qualquer simulado.
 */
export type ModoJogo = 'relogio' | 'vidas' | 'chefao' | 'revisao';

export const MODOS: Record<ModoJogo, { nome: string; descricao: string; cartas: number; segundos: number; vidas: number }> = {
  relogio: { nome: 'Contra o relógio', descricao: '60 segundos. Acertos seguidos multiplicam os pontos.', cartas: 80, segundos: 60, vidas: 0 },
  vidas: { nome: 'Sobrevivência', descricao: '3 vidas. Até onde você vai sem errar três vezes?', cartas: 120, segundos: 0, vidas: 3 },
  chefao: { nome: 'Chefão da matéria', descricao: '20 cartas de uma matéria. Acerte 70% para vencer.', cartas: 20, segundos: 0, vidas: 0 },
  revisao: { nome: 'Cartas para revisar', descricao: 'As que vencem hoje e as que você errou, com o fundamento.', cartas: 30, segundos: 0, vidas: 0 },
};
export const VITORIA_CHEFAO = 0.7;

/** Multiplicador pelo número de acertos seguidos. */
export const multiplicador = (combo: number) => (combo >= 10 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1);
/** Matérias de peso 2 valem o dobro, como na prova. */
export const pontosDaCarta = (q: Questao, combo: number) => 10 * MATERIA[q.m].peso * multiplicador(combo);

/** XP acumulado vira nível: cada nível pede um pouco mais que o anterior. */
export function nivel(xp: number) {
  const n = Math.floor(Math.sqrt(Math.max(0, xp) / 150)) + 1, base = 150 * (n - 1) ** 2, prox = 150 * n ** 2;
  return { n, xpNoNivel: xp - base, xpParaSubir: prox - base };
}

export interface ContextoJogo { porMateria: Record<MateriaId, Questao[]>; fichas: Map<string, Ficha>; sinalizadas?: Set<string>; hoje?: number }

/** Matérias que têm cartas (português e inglês não têm afirmações de certo ou errado). */
export const materiasComCartas = (porMateria: Record<MateriaId, Questao[]>) => (Object.keys(porMateria) as MateriaId[]).filter((m) => porMateria[m].some((q) => q.o === 'v'));

/**
 * Monta o baralho: primeiro as que vencem na revisão, depois as erradas, depois as nunca vistas, depois o resto.
 * Primeiro uma carta por família (afirmações do mesmo fundamento), depois o resto; e nunca duas da mesma família seguidas.
 */
export function baralho(ctx: ContextoJogo, modo: ModoJogo, materia?: MateriaId): Questao[] {
  const hoje = ctx.hoje ?? diaDe(Date.now()), ms = materia ? [materia] : materiasComCartas(ctx.porMateria);
  const todas = ms.flatMap((m) => ctx.porMateria[m].filter((q) => q.o === 'v' && !ctx.sinalizadas?.has(q.id)));
  const grupo = (q: Questao) => { const f = ctx.fichas.get(q.id); return venceu(f, hoje) ? 0 : f && !f.ultima ? 1 : !f ? 2 : 3; };
  const pool = modo === 'revisao' ? todas.filter((q) => grupo(q) <= 1) : todas;
  const ordem = [0, 1, 2, 3].flatMap((g) => embaralhar(pool.filter((q) => grupo(q) === g)));
  const fam = (q: Questao) => q.f ?? q.id, vistas = new Set<string>(), primeiras: Questao[] = [], resto: Questao[] = [];
  for (const q of ordem) (vistas.has(fam(q)) ? resto : primeiras).push(q), vistas.add(fam(q));
  const sai = [...primeiras, ...resto].slice(0, MODOS[modo].cartas);
  // nos jogos a ordem é embaralhada para não ficar previsível; na revisão, as vencidas vêm primeiro
  return separarFamilias(modo === 'revisao' ? sai : embaralhar(sai), fam);
}

/** Reordena para não haver duas cartas da mesma família lado a lado, quando possível. */
function separarFamilias(xs: Questao[], fam: (q: Questao) => string) {
  const a = [...xs];
  for (let i = 1; i < a.length; i++) {
    if (fam(a[i]!) !== fam(a[i - 1]!)) continue;
    const j = a.findIndex((q, k) => k > i && fam(q) !== fam(a[i - 1]!) && (k + 1 >= a.length || fam(a[k + 1]!) !== fam(a[i]!)));
    if (j > 0) [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface Lance { q: string; ok: boolean; pontos: number }
export interface Partida {
  modo: ModoJogo;
  materia?: MateriaId;
  cartas: Questao[];
  i: number;
  pontos: number;
  combo: number;
  maiorCombo: number;
  vidas: number;
  lances: Lance[];
  inicio: number;
  fim: number | null;
}

export function novaPartida(modo: ModoJogo, cartas: Questao[], agora = Date.now(), materia?: MateriaId): Partida {
  return { modo, materia, cartas, i: 0, pontos: 0, combo: 0, maiorCombo: 0, vidas: MODOS[modo].vidas, lances: [], inicio: agora, fim: cartas.length ? null : agora };
}

export const restante = (p: Partida, agora = Date.now()) => (MODOS[p.modo].segundos ? Math.max(0, MODOS[p.modo].segundos * 1000 - (agora - p.inicio)) : Infinity);
export const cartaAtual = (p: Partida) => (p.fim === null ? p.cartas[p.i] : undefined);

/** Encerra a partida se o tempo acabou; devolve a mesma partida se nada mudou. */
export function conferirTempo(p: Partida, agora = Date.now()): Partida {
  return p.fim === null && restante(p, agora) === 0 ? { ...p, fim: p.inicio + MODOS[p.modo].segundos * 1000 } : p;
}

/** Aplica a resposta à carta atual. `alt` é o índice marcado (0 = Certo, 1 = Errado). */
export function responder(p0: Partida, alt: number, agora = Date.now()): Partida {
  const p = conferirTempo(p0, agora), q = cartaAtual(p);
  if (!q) return p;
  const ok = alt === q.g, combo = ok ? p.combo + 1 : 0, pontos = ok ? pontosDaCarta(q, combo) : 0;
  const vidas = !ok && MODOS[p.modo].vidas ? p.vidas - 1 : p.vidas, i = p.i + 1;
  const acabou = i >= p.cartas.length || (MODOS[p.modo].vidas > 0 && vidas <= 0);
  return { ...p, i, combo, maiorCombo: Math.max(p.maiorCombo, combo), pontos: p.pontos + pontos, vidas, lances: [...p.lances, { q: q.id, ok, pontos }], fim: acabou ? agora : null };
}

export function resumo(p: Partida) {
  const certas = p.lances.filter((l) => l.ok).length, n = p.lances.length, acerto = n ? certas / n : 0;
  return { certas, erradas: n - certas, n, acerto, venceu: p.modo === 'chefao' ? n === p.cartas.length && acerto >= VITORIA_CHEFAO : null, xp: p.pontos + certas * 5 };
}

/** Recorde por modo; o chefão guarda um recorde por matéria. */
export const chaveRecorde = (modo: ModoJogo, materia?: MateriaId) => (modo === 'chefao' && materia ? `chefao:${materia}` : modo);
