import { diaDe } from './datas';
import type { Resposta } from './tipos';

/** Intervalos, em dias, da revisão espaçada. Errou: volta à primeira caixa. Passou da última: sai da revisão. */
export const CAIXAS = [1, 3, 7, 15, 30, 60];

/** Situação de uma questão, sempre derivada do histórico de respostas. */
export interface Ficha {
  vezes: number;
  certas: number;
  ultima: boolean;
  dia: number;
  /** -1 = fora da revisão */ caixa: number;
  vence: number;
}

export function aplicar(f: Ficha | undefined, r: Pick<Resposta, 'ok' | 't'>): Ficha {
  const dia = diaDe(r.t);
  const n: Ficha = { vezes: (f?.vezes ?? 0) + 1, certas: (f?.certas ?? 0) + (r.ok ? 1 : 0), ultima: r.ok, dia, caixa: f?.caixa ?? -1, vence: f?.vence ?? 0 };
  if (!r.ok) { n.caixa = 0; n.vence = dia + CAIXAS[0]!; }
  else if (n.caixa >= 0) {
    n.caixa++;
    const intervalo = CAIXAS[n.caixa];
    if (intervalo === undefined) { n.caixa = -1; n.vence = 0; } else n.vence = dia + intervalo;
  }
  return n;
}

export const ordemRespostas = (a: Resposta, b: Resposta) => a.t - b.t || (a.id < b.id ? -1 : 1);

export function montarFichas(respostas: Iterable<Resposta>) {
  const fichas = new Map<string, Ficha>();
  for (const r of [...respostas].sort(ordemRespostas)) fichas.set(r.q, aplicar(fichas.get(r.q), r));
  return fichas;
}
export const venceu = (f: Ficha | undefined, hoje: number) => !!f && f.caixa >= 0 && f.vence <= hoje;
