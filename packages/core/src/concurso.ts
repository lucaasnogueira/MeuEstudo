import type { MateriaId, Origem, Questao } from './tipos';

export interface Materia { id: MateriaId; nome: string; questoes: number; peso: 1 | 2 }

/** Edital RFB 1/2026, itens 9.6.1 a 9.6.12, cargo Analista-Tributário. */
export const CONCURSO = {
  nome: 'ATRFB 2027',
  prova: { ano: 2027, mes: 3, dia: 21 },
  pontos: 220,
  corte: 0.5,
  minutosPorTurno: 240,
} as const;

export const MATERIAS: Materia[] = [
  { id: 'por', nome: 'Português', questoes: 10, peso: 1 },
  { id: 'ing', nome: 'Inglês', questoes: 8, peso: 1 },
  { id: 'rlm', nome: 'RLM e Estatística', questoes: 8, peso: 1 },
  { id: 'con', nome: 'Constitucional', questoes: 8, peso: 1 },
  { id: 'adm', nome: 'Administrativo', questoes: 8, peso: 1 },
  { id: 'ges', nome: 'Administração e Finanças', questoes: 8, peso: 1 },
  { id: 'dad', nome: 'Fluência em Dados', questoes: 10, peso: 1 },
  { id: 'ctb', nome: 'Contabilidade', questoes: 16, peso: 2 },
  { id: 'tri', nome: 'Tributário e Previdenciário', questoes: 20, peso: 2 },
  { id: 'leg', nome: 'Legislação Tributária', questoes: 22, peso: 2 },
  { id: 'adu', nome: 'Legislação Aduaneira', questoes: 22, peso: 2 },
];
export const MATERIA = Object.fromEntries(MATERIAS.map((m) => [m.id, m])) as Record<MateriaId, Materia>;
export const IDS_MATERIAS = MATERIAS.map((m) => m.id);

export const ORIGENS: Record<Origem, string> = {
  s: 'Seus simulados', p: 'Prova oficial 2022', c: 'Conceituais', g: 'Cálculo e código', i: 'Geradas por IA', v: 'Certo ou errado',
};
export const FONTES_PADRAO: Origem[] = ['s', 'c', 'g', 'i'];
/** Assunto atribuído quando a classificação automática não teve confiança. */
export const OUTROS = 'Outros tópicos do edital';

export const letra = (q: Questao, i: number) => (q.a.length === 2 ? 'CE' : 'ABCDE')[i] ?? '?';
