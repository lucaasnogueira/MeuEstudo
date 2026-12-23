import { FONTES_PADRAO, MATERIAS } from './concurso';
import { diaDe } from './datas';
import type { Ficha } from './revisao';
import type { MateriaId, Origem, Questao } from './tipos';

export type Situacao = '' | 'novas' | 'erradas' | 'favoritas';
export interface Filtro { fontes?: Origem[]; assunto?: string; situacao?: Situacao }
export interface Contexto {
  porMateria: Record<MateriaId, Questao[]>;
  fichas: Map<string, Ficha>;
  favoritas: Set<string>;
  sinalizadas: Set<string>;
  hoje?: number;
  aleatorio?: () => number;
}

const PESO: Record<Origem, number> = { s: 1.25, p: 1, c: 0.95, g: 0.6, i: 1, v: 1 };

export function embaralhar<T>(a: T[], rnd: () => number = Math.random) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; }
  return r;
}

export function candidatas(ctx: Contexto, m: MateriaId, f: Filtro = {}) {
  const fontes = f.fontes ?? FONTES_PADRAO;
  return ctx.porMateria[m].filter((q) => {
    if (!fontes.includes(q.o) || ctx.sinalizadas.has(q.id) || (f.assunto && q.tm !== f.assunto)) return false;
    const x = ctx.fichas.get(q.id);
    return f.situacao === 'novas' ? !x : f.situacao === 'erradas' ? !!x && !x.ultima : f.situacao === 'favoritas' ? ctx.favoritas.has(q.id) : true;
  });
}

/** Não vistas primeiro, depois as erradas, depois as acertadas há mais tempo; limita questões do mesmo modelo. */
export function sortear(ctx: Contexto, m: MateriaId, n: number, f: Filtro = {}): Questao[] {
  const rnd = ctx.aleatorio ?? Math.random, hoje = ctx.hoje ?? diaDe(Date.now());
  const fila = candidatas(ctx, m, f)
    .map((q) => {
      const x = ctx.fichas.get(q.id);
      return { q, v: rnd() ** (1 / PESO[q.o]) + (x ? (x.ultima ? -2 + Math.min(1, (hoje - x.dia) / 60) : -0.6) : 0) };
    })
    .sort((a, b) => b.v - a.v).map((x) => x.q);
  const livre = !!f.assunto || n > 60, conta = new Map<string, number>(), escolhidas: Questao[] = [], sobra: Questao[] = [];
  for (const q of fila) {
    if (escolhidas.length >= n) break;
    const max = q.o === 'g' ? 1 : q.f === 'ing-voc' ? 3 : 2, c = q.f ? conta.get(q.f) ?? 0 : 0;
    if (!livre && c >= max) { sobra.push(q); continue; }
    if (q.f) conta.set(q.f, c + 1);
    escolhidas.push(q);
  }
  while (escolhidas.length < n && sobra.length) escolhidas.push(sobra.shift()!);
  // questões do mesmo texto-base ficam juntas
  const grupos = new Map<string, Questao[]>();
  for (const q of embaralhar(escolhidas, rnd)) { const k = q.t ?? q.id; grupos.set(k, [...(grupos.get(k) ?? []), q]); }
  return [...grupos.values()].flatMap((g) => g.sort((a, b) => (a.id < b.id ? -1 : 1)));
}

/** Distribui n questões entre as matérias na proporção do edital. */
export function distribuir(ids: MateriaId[], n: number) {
  const ms = MATERIAS.filter((m) => ids.includes(m.id)), total = ms.reduce((s, m) => s + m.questoes, 0);
  const partes = ms.map((m) => ({ id: m.id, n: Math.floor((n * m.questoes) / total) }));
  let resto = n - partes.reduce((s, p) => s + p.n, 0);
  for (let i = 0; resto > 0 && partes.length; i = (i + 1) % partes.length, resto--) partes[i]!.n++;
  return partes.filter((p) => p.n > 0);
}

export const sortearConjunto = (ctx: Contexto, partes: { id: MateriaId; n: number }[], f?: Filtro) => partes.flatMap((p) => sortear(ctx, p.id, p.n, f));
export const blocoDaProva = (ctx: Contexto, peso?: 1 | 2) => sortearConjunto(ctx, MATERIAS.filter((m) => !peso || m.peso === peso).map((m) => ({ id: m.id, n: m.questoes })));

export const provaOficial = (qs: Iterable<Questao>, turno: 'm' | 't') =>
  [...qs].filter((q) => q.o === 'p' && q.id.includes(`-p${turno}`)).sort((a, b) => Number(a.id.slice(-2)) - Number(b.id.slice(-2)));
