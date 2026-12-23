export type MateriaId = 'por' | 'ing' | 'rlm' | 'con' | 'adm' | 'ges' | 'dad' | 'ctb' | 'tri' | 'leg' | 'adu';

/** s: seus simulados · p: prova oficial · c: conceitual · g: cálculo/código · i: gerada por IA · v: certo ou errado */
export type Origem = 's' | 'p' | 'c' | 'g' | 'i' | 'v';

/** Formato compacto usado nos arquivos do banco (chaves curtas para reduzir o tamanho). */
export interface Questao {
  id: string;
  /** matéria */ m: MateriaId;
  /** origem */ o: Origem;
  /** assunto */ tm: string;
  /** enunciado */ e: string;
  /** alternativas */ a: string[];
  /** índice da correta */ g: number;
  /** comentário */ c: string;
  /** texto-base */ t?: string;
  /** família: questões do mesmo modelo, para não repetir no mesmo simulado */ f?: string;
}

export interface Resposta {
  /** `${simulado}:${questao}`: determinístico, então reenviar nunca duplica */
  id: string;
  q: string;
  m: MateriaId;
  alt: number;
  ok: boolean;
  /** momento, em ms */ t: number;
}

export type TipoSimulado = 'completa' | 'basicos' | 'especificos' | 'oficial' | 'materia' | 'geral' | 'revisao' | 'relampago';
export type Modo = 'prova' | 'estudo';

export interface Simulado {
  id: string;
  nome: string;
  tipo: TipoSimulado;
  modo: Modo;
  /** minutos; 0 = sem limite */ limite: number;
  qs: string[];
  /** alternativa marcada por questão */ r: Record<string, number>;
  /** alternativas riscadas */ x: Record<string, number[]>;
  duvidas: string[];
  atual: number;
  segundos: number;
  criadoEm: number;
  concluidoEm: number | null;
  descartado: boolean;
  atualizadoEm: number;
}

export type Nivel = 'iniciante' | 'intermediario' | 'avancado';

/** Quem estuda: personaliza saudação, plano semanal e ritmo sugerido. */
export interface Perfil {
  nome: string;
  /** cargo ou objetivo, texto livre */ objetivo: string;
  nivel: Nivel;
  /** horas de estudo por dia */ horas: number;
  /** dias da semana em que estuda, 0 = domingo */ dias: number[];
  criadoEm: number;
}

export interface Preferencias {
  favoritas: string[];
  sinalizadas: string[];
  meta: number;
  perfil?: Perfil | null;
  /** jogo de cartas: XP total, recordes por modo e partidas jogadas */
  jogo?: { xp: number; recordes: Record<string, number>; partidas: number } | null;
  atualizadoEm: number;
}

/** Alteração feita sobre o banco original: correção sua ou questão nova. `q: null` restaura a original. */
export interface AlteracaoQuestao { id: string; q: Questao | null }

/** Nota de um critério da correção da discursiva. */
export interface NotaCriterio { nota: number; comentario: string }
export interface Correcao {
  /** soma dos critérios, de 0 a 30 */ nota: number;
  conteudo: NotaCriterio; fundamentacao: NotaCriterio; expressao: NotaCriterio;
  /** o que uma resposta completa precisava abordar */ espelho: string[];
  pontosFortes: string[]; faltou: string[]; errosJuridicos: string[];
  /** artigos, súmulas e leis que deveriam aparecer */ dispositivos: string[];
  /** resposta modelo, entre 20 e 30 linhas */ modelo: string;
  corrigidaEm: number;
}
/** Treino de questão discursiva: vence a alteração mais recente, como os simulados. */
export interface Discursiva {
  id: string;
  tema: string;
  assunto: string;
  texto: string;
  segundos: number;
  criadoEm: number;
  entregueEm: number | null;
  correcao: Correcao | null;
  descartada: boolean;
  atualizadoEm: number;
}

export interface PedidoSync {
  cursor: number;
  respostas: Resposta[];
  simulados: Simulado[];
  preferencias: Preferencias | null;
  /** opcional: versões antigas do app não enviam */ discursivas?: Discursiva[];
}
export interface RetornoSync {
  cursor: number;
  mais: boolean;
  respostas: Resposta[];
  simulados: Simulado[];
  preferencias: Preferencias | null;
  questoes: AlteracaoQuestao[];
  discursivas?: Discursiva[];
}
