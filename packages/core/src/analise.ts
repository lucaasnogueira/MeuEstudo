import { MATERIAS, OUTROS, type Materia } from './concurso';
import { diaDe } from './datas';
import type { Ficha } from './revisao';
import type { MateriaId, Questao, Resposta } from './tipos';

/**
 * Painel de desempenho: tudo derivado do histórico de respostas, como o resto do núcleo.
 *
 * Prioridade de estudo = pontos que a matéria (ou o assunto) ainda custa na prova:
 * questões × peso × (1 − acerto ajustado). O acerto ajustado puxa o resultado para o chute
 * (20%) quando há poucas respostas, então matéria pouco treinada também sobe na lista.
 */
/** Siglas curtas para gráficos apertados. */
export const SIGLA: Record<MateriaId, string> = { por: 'POR', ing: 'ING', rlm: 'RLM', con: 'CON', adm: 'ADM', ges: 'AFO', dad: 'DAD', ctb: 'CTB', tri: 'TRI', leg: 'LEG', adu: 'ADU' };
/** Respostas mínimas para um percentual de acerto ser mostrado num gráfico: abaixo disso engana. */
export const MIN_GRAFICO = 5;

const CHUTE = 0.2;
const PESO_PRIORI = 8;
const ajustado = (certas: number, tentativas: number, k = PESO_PRIORI) => (certas + CHUTE * k) / (tentativas + k);

export interface Contagem { tentativas: number; certas: number; erradas: number }
export interface LinhaAssunto extends Contagem { assunto: string; vistas: number; banco: number; pendentes: number; emJogo: number }
export interface LinhaMateria extends Materia, Contagem {
  /** questões diferentes respondidas ao menos uma vez (no histórico todo) */ vistas: number;
  /** questões do banco */ banco: number;
  /** erradas na última tentativa: ainda não recuperadas */ pendentes: number;
  emRevisao: number;
  /** pontos que ainda se perdem na prova, pelo acerto ajustado */ emJogo: number;
  assuntos: LinhaAssunto[];
  dominio: Dominio;
  /** mesmas semanas de `Desempenho.semanas` */ semanas: Contagem[];
}
export interface Semana extends Contagem { inicio: number }
export interface Recorrente { q: Questao; vezes: number; erros: number; ultima: boolean }
/** Situação atual das questões do banco, pela última resposta. */
export interface Dominio { naoVistas: number; erradas: number; emRevisao: number; acertadas: number }
export interface Desempenho {
  total: Contagem & { vistas: number; banco: number; pendentes: number };
  /** mesmo intervalo, imediatamente antes do período; null quando o período é o histórico todo */ anterior: Contagem | null;
  /** respostas por hora do dia (0 a 23) */ horas: Contagem[];
  materias: LinhaMateria[];
  /** assuntos que mais custam pontos, do maior para o menor */ plano: (LinhaAssunto & { m: MateriaId })[];
  semanas: Semana[];
  recorrentes: Recorrente[];
}

const zero = (): Contagem => ({ tentativas: 0, certas: 0, erradas: 0 });
const somar = (c: Contagem, ok: boolean) => { c.tentativas++; if (ok) c.certas++; else c.erradas++; };

/**
 * @param desde momento (ms) a partir do qual as respostas entram nas contagens; 0 = histórico todo.
 *   Cobertura, pendentes e revisão sempre olham o estado atual (fichas).
 */
export function desempenho(banco: Record<MateriaId, Questao[]>, respostas: Iterable<Resposta>, fichas: Map<string, Ficha>, desde = 0, agora = Date.now(), nSemanas = 12): Desempenho {
  const porId = new Map<string, Questao>();
  for (const m of MATERIAS) for (const q of banco[m.id]) porId.set(q.id, q);

  const cm = new Map<MateriaId, Contagem>(), ca = new Map<string, Contagem>(), erros = new Map<string, number>();
  const hoje = diaDe(agora), semana0 = hoje - ((new Date(agora).getDay() + 6) % 7) - (nSemanas - 1) * 7;
  const semanas: Semana[] = Array.from({ length: nSemanas }, (_, i) => ({ inicio: semana0 + i * 7, ...zero() }));
  const total = zero(), anterior = desde ? zero() : null, horas = Array.from({ length: 24 }, zero), semM = new Map<MateriaId, Contagem[]>();
  const inicioAnterior = desde - (agora - desde);

  for (const r of respostas) {
    if (r.t < desde) { if (anterior && r.t >= inicioAnterior) somar(anterior, r.ok); continue; }
    somar(horas[new Date(r.t).getHours()]!, r.ok);
    const q = porId.get(r.q);
    somar(total, r.ok);
    let c = cm.get(r.m); if (!c) cm.set(r.m, (c = zero())); somar(c, r.ok);
    if (q) { const k = `${q.m}\u0000${q.tm}`; let a = ca.get(k); if (!a) ca.set(k, (a = zero())); somar(a, r.ok); }
    if (!r.ok) erros.set(r.q, (erros.get(r.q) ?? 0) + 1);
    const s = Math.floor((diaDe(r.t) - semana0) / 7);
    if (s >= 0 && s < nSemanas) {
      somar(semanas[s]!, r.ok);
      let sm = semM.get(r.m); if (!sm) semM.set(r.m, (sm = Array.from({ length: nSemanas }, zero))); somar(sm[s]!, r.ok);
    }
  }

  let vistasT = 0, bancoT = 0, pendT = 0;
  const materias = MATERIAS.map((m): LinhaMateria => {
    const qs = banco[m.id], porAssunto = new Map<string, { banco: number; vistas: number; pendentes: number }>();
    let vistas = 0, pendentes = 0, emRevisao = 0, acertadas = 0;
    for (const q of qs) {
      const f = fichas.get(q.id), a = porAssunto.get(q.tm) ?? { banco: 0, vistas: 0, pendentes: 0 };
      a.banco++;
      if (f) {
        vistas++; a.vistas++;
        if (f.caixa >= 0) emRevisao++;
        if (!f.ultima) { pendentes++; a.pendentes++; } else if (f.caixa < 0) acertadas++;
      }
      porAssunto.set(q.tm, a);
    }
    const c = cm.get(m.id) ?? zero(), valor = m.questoes * m.peso;
    // cada assunto vale uma fatia da matéria proporcional ao seu tamanho no banco
    const assuntos = [...porAssunto].map(([assunto, b]): LinhaAssunto => {
      const a = ca.get(`${m.id}\u0000${assunto}`) ?? zero();
      return { assunto, ...a, ...b, emJogo: (valor * b.banco / qs.length) * (1 - ajustado(a.certas, a.tentativas, 4)) };
    }).sort((x, y) => y.emJogo - x.emJogo);
    vistasT += vistas; bancoT += qs.length; pendT += pendentes;
    return { ...m, ...c, vistas, banco: qs.length, pendentes, emRevisao, emJogo: valor * (1 - ajustado(c.certas, c.tentativas)), assuntos,
      dominio: { naoVistas: qs.length - vistas, erradas: pendentes, emRevisao: vistas - pendentes - acertadas, acertadas },
      semanas: semM.get(m.id) ?? Array.from({ length: nSemanas }, zero) };
  });

  // plano: só assuntos com algum treino; os nunca vistos já aparecem pela prioridade da matéria
  const plano = materias.flatMap((m) => m.assuntos.filter((a) => a.tentativas >= 3 && a.assunto !== OUTROS && a.erradas > 0).map((a) => ({ ...a, m: m.id })))
    .sort((a, b) => b.emJogo - a.emJogo).slice(0, 8);

  const recorrentes = [...erros].filter(([, n]) => n >= 2).flatMap(([id, n]): Recorrente[] => {
    const q = porId.get(id), f = fichas.get(id);
    return q && f ? [{ q, erros: n, vezes: f.vezes, ultima: f.ultima }] : [];
  }).sort((a, b) => Number(a.ultima) - Number(b.ultima) || b.erros - a.erros).slice(0, 10);

  return { total: { ...total, vistas: vistasT, banco: bancoT, pendentes: pendT }, anterior, horas, materias, plano, semanas, recorrentes };
}
