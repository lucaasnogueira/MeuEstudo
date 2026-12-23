/**
 * Prova discursiva do Analista-Tributário (edital 1/2026, item 9.7.2): 1 questão de Direito Tributário
 * e Previdenciário, 30 pontos, resposta entre 20 e 30 linhas, manuscrita. Elimina abaixo de 50%.
 */
export const DISCURSIVA = { pontos: 30, corte: 0.5, linhasMin: 20, linhasMax: 30, minutosSugeridos: 60 } as const;

/**
 * Critérios da correção, a partir do item 9.7.8 do edital ("acertos das respostas dadas, grau de conhecimento
 * do tema, fluência e coerência da exposição"). A divisão dos 30 pontos é nossa estimativa: o espelho real
 * da FGV só sai com o resultado.
 */
export const CRITERIOS = {
  conteudo: { nome: 'Acerto e completude', maximo: 18 },
  fundamentacao: { nome: 'Fundamentação legal', maximo: 6 },
  expressao: { nome: 'Fluência e coerência', maximo: 6 },
} as const;
export type Criterio = keyof typeof CRITERIOS;

/**
 * Caracteres por linha da folha de textos definitivos, em letra manuscrita média. É estimativa:
 * a contagem real depende da sua letra. Meça uma vez à mão e ajuste se precisar.
 */
export const CARACTERES_POR_LINHA = 72;

/** Linhas que o texto ocuparia na folha: cada parágrafo começa numa linha nova. */
export function contarLinhas(texto: string, porLinha = CARACTERES_POR_LINHA) {
  return texto.split('\n').reduce((n, p) => { const t = p.trim(); return n + (t ? Math.ceil(t.length / porLinha) : 0); }, 0);
}

/** Corta o texto no fim da última linha da folha: o que passar dela não é corrigido. */
export function cortarNaFolha(texto: string, max: number = DISCURSIVA.linhasMax, porLinha = CARACTERES_POR_LINHA) {
  const sai: string[] = []; let usadas = 0, cortou = false;
  for (const p of texto.split('\n')) {
    const t = p.trim(); if (!t) continue;
    const precisa = Math.ceil(t.length / porLinha);
    if (usadas + precisa <= max) { sai.push(t); usadas += precisa; continue; }
    const resta = max - usadas; if (resta > 0) sai.push(t.slice(0, resta * porLinha));
    cortou = true; break;
  }
  return { texto: sai.join('\n'), cortou };
}

export type SituacaoLinhas = 'curta' | 'ok' | 'longa';
export const situacaoLinhas = (n: number): SituacaoLinhas => (n < DISCURSIVA.linhasMin ? 'curta' : n > DISCURSIVA.linhasMax ? 'longa' : 'ok');

/** Temas para treinar sem depender da IA. Conteúdo estável do edital; valores e prazos ficam de fora de propósito. */
export const TEMAS: { assunto: string; tema: string }[] = [
  { assunto: 'Lançamento tributário', tema: 'A sociedade empresária X apurou e declarou um tributo sujeito a lançamento por homologação, mas recolheu apenas parte do valor declarado. Meses depois, a fiscalização identificou também receitas omitidas na declaração.\n\nCom base no Código Tributário Nacional, responda de forma fundamentada:\na) o que é lançamento tributário e quais são suas modalidades;\nb) como a administração deve proceder em relação ao valor declarado e não pago e em relação às receitas omitidas;\nc) o que é homologação tácita e quais são seus efeitos.' },
  { assunto: 'Decadência e prescrição', tema: 'Um contribuinte foi autuado por tributo sujeito a lançamento por homologação, sem nenhum pagamento no período, e alega que o direito de lançar já se extinguiu. Após a constituição definitiva de outro crédito, a Fazenda demorou a propor a execução fiscal.\n\nResponda fundamentadamente:\na) a diferença entre decadência e prescrição no Direito Tributário;\nb) as regras de contagem do prazo decadencial, distinguindo a situação com e sem pagamento antecipado;\nc) o termo inicial da prescrição e as causas que a interrompem.' },
  { assunto: 'Responsabilidade tributária', tema: 'A empresa Alfa adquiriu o fundo de comércio da empresa Beta e continuou a explorar a mesma atividade no mesmo endereço. Beta encerrou suas atividades. Meses depois, a Receita Federal identificou débitos de Beta anteriores à aquisição. Um dos sócios-gerentes de Beta havia praticado atos com infração de lei.\n\nResponda fundamentadamente:\na) se Alfa responde pelos débitos de Beta e em que medida;\nb) em que hipóteses o sócio-gerente responde pessoalmente pelos créditos tributários;\nc) a diferença entre responsabilidade solidária, subsidiária e pessoal.' },
  { assunto: 'Suspensão da exigibilidade', tema: 'Um contribuinte foi autuado e, inconformado, pretende discutir o débito sem sofrer cobrança e mantendo a regularidade fiscal para participar de licitações.\n\nCom base no CTN, responda fundamentadamente:\na) quais são as hipóteses de suspensão da exigibilidade do crédito tributário;\nb) quais os efeitos da suspensão sobre a cobrança e sobre o cumprimento das obrigações acessórias;\nc) que tipo de certidão o contribuinte pode obter durante a suspensão e com que efeitos.' },
  { assunto: 'Denúncia espontânea', tema: 'Antes de qualquer procedimento fiscal, uma empresa percebeu que deixou de declarar e de recolher um tributo e pretende regularizar a situação. Outra empresa declarou corretamente o tributo, mas o recolheu com atraso.\n\nResponda fundamentadamente:\na) o que é a denúncia espontânea e quais são seus requisitos;\nb) quais penalidades ela afasta e quais encargos permanecem devidos;\nc) se o benefício alcança a segunda empresa, à luz da jurisprudência do STJ.' },
  { assunto: 'Imunidade, isenção e não incidência', tema: 'Um município, uma entidade beneficente de assistência social e uma empresa que atua em setor beneficiado por lei federal questionam a cobrança de tributos federais.\n\nResponda fundamentadamente:\na) a diferença entre imunidade, isenção e não incidência;\nb) o alcance da imunidade recíproca e a quem ela se estende;\nc) os requisitos para que a entidade beneficente usufrua da imunidade das contribuições para a seguridade social.' },
  { assunto: 'Contribuições previdenciárias', tema: 'Uma empresa contrata empregados e também remunera trabalhadores sem vínculo empregatício. Ela questiona quais valores pagos integram a base de cálculo das contribuições previdenciárias a seu cargo.\n\nCom base na Constituição e na Lei 8.212/1991, responda fundamentadamente:\na) a natureza jurídica das contribuições para a seguridade social;\nb) o fato gerador e a base de cálculo da contribuição da empresa sobre a folha de salários e demais rendimentos do trabalho;\nc) a regra de anterioridade aplicável a essas contribuições.' },
  { assunto: 'Obrigação tributária', tema: 'Uma empresa isenta de determinado tributo deixou de entregar a declaração exigida pela legislação e foi multada. Ela alega que, sem tributo a pagar, não há obrigação a cumprir.\n\nResponda fundamentadamente:\na) a diferença entre obrigação tributária principal e acessória;\nb) se a isenção dispensa o cumprimento de obrigações acessórias;\nc) o que ocorre com a obrigação acessória descumprida.' },
  { assunto: 'Exclusão do crédito tributário', tema: 'Uma lei federal concedeu isenção a determinado setor e, ao mesmo tempo, perdoou multas aplicadas a contribuintes desse setor. Um contribuinte que agiu com dolo pretende se beneficiar do perdão.\n\nResponda fundamentadamente:\na) o que são as causas de exclusão do crédito tributário;\nb) as características da isenção, inclusive quanto à revogação;\nc) o alcance da anistia e suas limitações.' },
  { assunto: 'Processo administrativo fiscal', tema: 'Uma empresa recebeu auto de infração lavrado pela Receita Federal e pretende contestá-lo na via administrativa antes de recorrer ao Judiciário.\n\nCom base no Decreto 70.235/1972, responda fundamentadamente:\na) como se instaura a fase litigiosa do processo administrativo fiscal;\nb) quais são os efeitos da impugnação sobre a exigibilidade do crédito;\nc) como se organizam as instâncias de julgamento e quando a decisão se torna definitiva.' },
  { assunto: 'Reforma tributária e CBS', tema: 'A Emenda Constitucional 132/2023 instituiu a Contribuição sobre Bens e Serviços (CBS) e o Imposto sobre Bens e Serviços (IBS), regulamentados pela Lei Complementar 214/2025.\n\nResponda fundamentadamente:\na) quais tributos a CBS substitui e qual ente a institui;\nb) o que significam a não cumulatividade ampla e a neutralidade aplicadas à CBS;\nc) a relação entre a CBS e o IBS quanto à base e às regras comuns.' },
  { assunto: 'Crédito tributário e garantias', tema: 'Um contribuinte com débitos inscritos em dívida ativa alienou bens após a inscrição, sem reservar patrimônio suficiente para o pagamento. Em seguida, teve a falência decretada.\n\nResponda fundamentadamente:\na) a presunção de fraude na alienação de bens pelo devedor tributário;\nb) as preferências do crédito tributário em relação a outros créditos;\nc) como o crédito tributário se situa na falência.' },
];
