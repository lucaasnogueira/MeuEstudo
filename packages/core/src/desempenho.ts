import { CONCURSO, MATERIA, MATERIAS, OUTROS, type Materia } from './concurso';
import { diaDe } from './datas';
import type { Ficha } from './revisao';
import type { MateriaId, Questao, Resposta, Simulado } from './tipos';

/** Respostas mínimas para uma matéria entrar na estimativa; abaixo disso vale o chute (1 em 5). */
export const MINIMO = 8;
const CHUTE = 0.2;

export interface PorMateria extends Materia { respondidas: number; certas: number; acerto: number; temDados: boolean; assuntos: Record<string, { n: number; ok: number }> }

export function porMateria(banco: Record<MateriaId, Questao[]>, fichas: Map<string, Ficha>): PorMateria[] {
  return MATERIAS.map((m) => {
    let n = 0, ok = 0;
    const assuntos: PorMateria['assuntos'] = {};
    for (const q of banco[m.id]) {
      const f = fichas.get(q.id);
      if (!f || q.o === 'v') continue; // certo/errado não entra: a chance de chute é outra
      n++; if (f.ultima) ok++;
      const a = (assuntos[q.tm] ??= { n: 0, ok: 0 }); a.n++; if (f.ultima) a.ok++;
    }
    const temDados = n >= MINIMO;
    return { ...m, respondidas: n, certas: ok, temDados, acerto: temDados ? ok / n : CHUTE, assuntos };
  });
}

export function estimativa(ms: PorMateria[]) {
  const modulo = (peso: 1 | 2) => { const x = ms.filter((m) => m.peso === peso); return x.reduce((s, m) => s + m.acerto * m.questoes, 0) / x.reduce((s, m) => s + m.questoes, 0); };
  return { materiasComDados: ms.filter((m) => m.temDados).length, nota: Math.round(ms.reduce((s, m) => s + m.acerto * m.questoes * m.peso, 0)), total: CONCURSO.pontos, basicos: modulo(1), especificos: modulo(2) };
}

export const assuntosFracos = (ms: PorMateria[], limite = 6) =>
  ms.flatMap((m) => Object.entries(m.assuntos).filter(([t, a]) => a.n >= 4 && t !== OUTROS).map(([assunto, a]) => ({ m: m.id, assunto, n: a.n, acerto: a.ok / a.n })))
    .sort((a, b) => a.acerto - b.acerto || b.n - a.n).slice(0, limite);

export interface Resultado { n: number; ok: number; pontos: number; maximo: number; materias: { id: MateriaId; ok: number; n: number }[]; basicos: [number, number]; especificos: [number, number]; zeradas: MateriaId[]; acimaDosCortes: boolean }

/** Regras do item 9.6.12 do edital: 50% em cada módulo e nenhuma disciplina zerada. */
export function corrigir(s: Simulado, questao: (id: string) => Questao | undefined): Resultado {
  const pm = new Map<MateriaId, { ok: number; n: number }>();
  let n = 0, ok = 0, pontos = 0, maximo = 0;
  for (const id of s.qs) {
    const q = questao(id); if (!q) continue;
    const certo = s.r[id] === q.g, p = MATERIA[q.m].peso, x = pm.get(q.m) ?? { ok: 0, n: 0 };
    n++; maximo += p; x.n++; if (certo) { ok++; pontos += p; x.ok++; }
    pm.set(q.m, x);
  }
  const materias = MATERIAS.filter((m) => pm.has(m.id)).map((m) => ({ id: m.id, ...pm.get(m.id)! }));
  const modulo = (peso: number): [number, number] => materias.filter((m) => MATERIA[m.id].peso === peso).reduce<[number, number]>((a, m) => [a[0] + m.ok, a[1] + m.n], [0, 0]);
  const basicos = modulo(1), especificos = modulo(2), zeradas = materias.filter((m) => !m.ok).map((m) => m.id);
  const passa = ([a, b]: [number, number]) => a >= b * CONCURSO.corte;
  return { n, ok, pontos, maximo, materias, basicos, especificos, zeradas, acimaDosCortes: passa(basicos) && passa(especificos) && !zeradas.length };
}

export function ritmo(respostas: Iterable<Resposta>, agora = Date.now()) {
  const dias = new Map<number, number>(); let total = 0, certas = 0;
  for (const r of respostas) { total++; if (r.ok) certas++; const d = diaDe(r.t); dias.set(d, (dias.get(d) ?? 0) + 1); }
  const hoje = diaDe(agora); let sequencia = 0;
  for (let d = dias.has(hoje) ? hoje : hoje - 1; dias.has(d); d--) sequencia++;
  return { dias, total, certas, hoje: dias.get(hoje) ?? 0, sequencia };
}
