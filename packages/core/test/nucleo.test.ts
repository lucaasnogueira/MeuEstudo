import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aplicar, blocos, desempenho, CAIXAS, corrigir, diaDe, diasAte, distribuir, estimativa, IDS_MATERIAS, Loja, MATERIA, MATERIAS, montarFichas, porMateria, relogio, type Kv, type PedidoSync, type Questao, type Resposta, type RetornoSync, type Simulado, type Discursiva, contarLinhas, cortarNaFolha, situacaoLinhas, CARACTERES_POR_LINHA, TEMAS, CRITERIOS, DISCURSIVA, baralho, novaPartida, responder, conferirTempo, resumo, multiplicador, nivel, materiasComCartas, MODOS } from '../src';

const banco: Questao[] = IDS_MATERIAS.flatMap((m) => JSON.parse(readFileSync(new URL(`../../banco/dados/q-${m}.json`, import.meta.url), 'utf8')));
const memoria = (): Kv & { d: Map<string, string> } => { const d = new Map<string, string>(); return { d, ler: async (k) => d.get(k) ?? null, gravar: async (k, v) => void d.set(k, v), limpar: async () => d.clear() }; };

/** Servidor de mentira com o mesmo contrato da API real. */
function servidor() {
  let seq = 0; const r = new Map<string, [number, Resposta]>(), s = new Map<string, [number, Simulado]>(), dz = new Map<string, [number, Discursiva]>(); let p: [number, PedidoSync['preferencias']] = [0, null];
  const alvo = { fora: false, r, s, enviar: async (x: PedidoSync): Promise<RetornoSync> => {
    if (alvo.fora) throw new TypeError('rede');
    x = structuredClone(x);
    for (const a of x.respostas) if (!r.has(a.id)) r.set(a.id, [++seq, a]);
    for (const a of x.simulados) if (!s.has(a.id) || s.get(a.id)![1].atualizadoEm < a.atualizadoEm) s.set(a.id, [++seq, a]);
    if (x.preferencias && (!p[1] || p[1].atualizadoEm < x.preferencias.atualizadoEm)) p = [++seq, x.preferencias];
    for (const a of x.discursivas ?? []) if (!dz.has(a.id) || dz.get(a.id)![1].atualizadoEm < a.atualizadoEm) dz.set(a.id, [++seq, a]);
    const novo = <T,>(m: Map<string, [number, T]>) => [...m.values()].filter(([n]) => n > x.cursor).map(([, v]) => v);
    return structuredClone({ cursor: seq, mais: false, respostas: novo(r), simulados: novo(s), preferencias: p[0] > x.cursor ? p[1] : null, questoes: [], discursivas: novo(dz) });
  } };
  return alvo;
}

describe('edital', () => {
  it('soma 140 questões e 220 pontos', () => {
    expect(MATERIAS.reduce((s, m) => s + m.questoes, 0)).toBe(140);
    expect(MATERIAS.reduce((s, m) => s + m.questoes * m.peso, 0)).toBe(220);
  });
  it('conta os dias até a prova', () => expect(diasAte({ ano: 2027, mes: 3, dia: 21 }, new Date(2026, 11, 22, 23, 50).getTime())).toBe(89));
  it('formata o relógio', () => { expect(relogio(59)).toBe('0:59'); expect(relogio(28800)).toBe('8:00:00'); });
});

describe('revisão espaçada', () => {
  const D = 864e5, t0 = new Date(2027, 0, 5, 10).getTime();
  it('só entra na revisão quem errou', () => expect(aplicar(undefined, { ok: true, t: t0 }).caixa).toBe(-1));
  it('avança as caixas e sai no fim', () => {
    let f = aplicar(undefined, { ok: false, t: t0 }), t = t0;
    for (let i = 1; i < CAIXAS.length; i++) { t += CAIXAS[i - 1]! * D; f = aplicar(f, { ok: true, t }); expect(f.vence).toBe(diaDe(t) + CAIXAS[i]!); }
    expect(aplicar(f, { ok: true, t: t + 60 * D }).caixa).toBe(-1);
  });
  it('não depende da ordem de chegada', () => {
    const rs = [false, true, true].map((ok, i): Resposta => ({ id: `a${i}`, q: 'x', m: 'por', alt: 0, ok, t: t0 + i * D }));
    expect(montarFichas([rs[2]!, rs[0]!, rs[1]!])).toEqual(montarFichas(rs));
  });
});

describe('simulados', () => {
  const nova = async (s = servidor()) => { const l = new Loja(memoria(), s.enviar); await l.carregar(banco); return l; };
  it('monta a prova completa na proporção do edital, sem repetir', async () => {
    const l = await nova();
    for (let i = 0; i < 15; i++) {
      const s = l.predefinido('completa')!;
      expect(new Set(s.qs).size).toBe(140);
      for (const m of MATERIAS) expect(s.qs.filter((q) => l.questao(q)!.m === m.id)).toHaveLength(m.questoes);
      expect(s.qs.some((q) => ['p', 'v'].includes(l.questao(q)!.o))).toBe(false);
    }
  });
  it('distribui exatamente n questões', () => { for (const n of [1, 10, 37, 100]) expect(distribuir(IDS_MATERIAS, n).reduce((s, p) => s + p.n, 0)).toBe(n); });
  it('aplica pesos, cortes e regra de matéria zerada', async () => {
    const l = await nova(), s = l.predefinido('completa')!;
    for (const id of s.qs) l.marcarAlternativa(s.id, id, l.questao(id)!.g);
    l.finalizar(s.id, 100);
    const c = l.simulados.get(s.id)!, r = corrigir(c, l.questao);
    expect([r.ok, r.pontos, r.maximo, r.acimaDosCortes]).toEqual([140, 220, 220, true]);
    const z = { ...c, r: { ...c.r } }; for (const id of c.qs) if (l.questao(id)!.m === 'ing') delete z.r[id];
    const rz = corrigir(z, l.questao); expect(rz.pontos).toBe(220 - MATERIA.ing.questoes); expect(rz.acimaDosCortes).toBe(false);
    expect(estimativa(porMateria(l.porMateria, l.fichas)).nota).toBe(220);
  });
  it('em modo estudo a primeira resposta vale', async () => {
    const l = await nova(), s = l.treinar('dad')!, q = l.questao(s.qs[0]!)!;
    l.marcarAlternativa(s.id, q.id, (q.g + 1) % q.a.length); l.marcarAlternativa(s.id, q.id, q.g);
    expect(l.fichas.get(q.id)).toMatchObject({ vezes: 1, ultima: false, caixa: 0 });
  });
});

describe('sincronização', () => {
  it('dois aparelhos, um deles offline, chegam ao mesmo estado', async () => {
    const s = servidor(), a = new Loja(memoria(), s.enviar), b = new Loja(memoria(), s.enviar);
    await a.carregar(banco); await b.carregar(banco);
    const x = a.treinar('leg')!; for (const id of x.qs) a.marcarAlternativa(x.id, id, 0); a.finalizar(x.id); await a.sincronizar();
    s.fora = true; const y = b.treinar('adu')!; for (const id of y.qs) b.marcarAlternativa(y.id, id, 1); b.finalizar(y.id); await b.sincronizar();
    expect(b.sync).toBe('offline'); expect(b.pendentes()).toBeGreaterThan(0);
    s.fora = false; await b.sincronizar(); await a.sincronizar();
    expect([a.respostas.size, b.respostas.size]).toEqual([40, 40]);
    expect(new Map([...a.fichas].sort())).toEqual(new Map([...b.fichas].sort()));
    expect(a.concluidos().map((c) => c.id).sort()).toEqual(b.concluidos().map((c) => c.id).sort()); expect(b.pendentes()).toBe(0);
  });
  it('repetir um envio não duplica respostas', async () => {
    const s = servidor(); let falhar = true;
    const l = new Loja(memoria(), async (p) => { const r = await s.enviar(p); if (falhar && p.respostas.length) { falhar = false; throw new TypeError('resposta perdida'); } return r; });
    await l.carregar(banco); const x = l.treinar('tri', undefined, 5)!; for (const id of x.qs) l.marcarAlternativa(x.id, id, 2);
    await l.sincronizar(); await l.sincronizar();
    expect(s.r.size).toBe(5); expect(l.respostas.size).toBe(5); expect(l.sync).toBe('em-dia');
  });
  it('retoma do armazenamento local depois de fechar', async () => {
    const kv = memoria(), s = servidor(); s.fora = true; const l = new Loja(kv, s.enviar); await l.carregar(banco);
    const x = l.predefinido('basicos')!; l.marcarAlternativa(x.id, x.qs[0]!, 1); l.favoritar(x.qs[1]!); await l.gravado();
    s.fora = false; const n = new Loja(kv, s.enviar); await n.carregar(banco);
    expect(n.emAndamento()?.r).toEqual({ [x.qs[0]!]: 1 }); expect(n.pref.favoritas).toEqual([x.qs[1]]);
    await n.sincronizar(); expect(s.s.get(x.id)?.[1].r).toEqual({ [x.qs[0]!]: 1 });
  });
});

describe('texto', () => {
  it('separa código, tabela e parágrafo', () => {
    expect(blocos('Considere:\nx = [1]\nprint(x)\nA saída é').map((b) => b.tipo)).toEqual(['p', 'codigo', 'p']);
    expect(blocos('A │ B\n1 │ 2\nFim')[0]).toEqual({ tipo: 'tabela', linhas: [['A', 'B'], ['1', '2']] });
    expect(blocos('CMV = 20 + 60 = 80.')[0]!.tipo).toBe('p');
  });
});

describe('painel de desempenho', () => {
  const porM = Object.fromEntries(IDS_MATERIAS.map((m) => [m, banco.filter((q) => q.m === m)])) as Record<(typeof IDS_MATERIAS)[number], Questao[]>;
  const agora = new Date(2026, 11, 22, 12).getTime(), dia = 864e5;
  const qs = porM.leg.filter((q) => q.o !== 'v').slice(0, 6);
  const resp = (q: Questao, ok: boolean, t: number, s = 'a'): Resposta => ({ id: `${s}:${q.id}`, q: q.id, m: q.m, alt: ok ? q.g : (q.g + 1) % q.a.length, ok, t });
  const rs = [
    ...qs.map((q, i) => resp(q, i < 2, agora - 10 * dia)),
    resp(qs[5]!, false, agora - dia, 'b'),
    resp(porM.por[0]!, true, agora - 40 * dia),
  ];
  const fichas = montarFichas(rs);

  it('conta acertos, erros e cobertura por matéria', () => {
    const d = desempenho(porM, rs, fichas, 0, agora);
    expect(d.total).toMatchObject({ tentativas: 8, certas: 3, erradas: 5, vistas: 7, pendentes: 4 });
    const leg = d.materias.find((m) => m.id === 'leg')!;
    expect(leg).toMatchObject({ tentativas: 7, certas: 2, erradas: 5, vistas: 6, pendentes: 4, emRevisao: 4 });
    expect(leg.assuntos.reduce((s, a) => s + a.tentativas, 0)).toBe(7);
  });
  it('filtra pelo período sem mexer no estado atual', () => {
    const d = desempenho(porM, rs, fichas, agora - 30 * dia, agora);
    expect(d.total.tentativas).toBe(7);
    expect(d.materias.find((m) => m.id === 'por')!.vistas).toBe(1);
    expect(d.anterior).toEqual({ tentativas: 1, certas: 1, erradas: 0 });
    expect(desempenho(porM, rs, fichas, 0, agora).anterior).toBeNull();
  });
  it('separa o domínio do banco e as semanas por matéria', () => {
    const d = desempenho(porM, rs, fichas, 0, agora), leg = d.materias.find((m) => m.id === 'leg')!;
    expect(leg.dominio).toEqual({ naoVistas: leg.banco - 6, erradas: 4, emRevisao: 0, acertadas: 2 });
    expect(leg.semanas.reduce((s, c) => s + c.tentativas, 0)).toBe(7);
    expect(d.horas.reduce((s, c) => s + c.tentativas, 0)).toBe(8);
  });
  it('lista erros repetidos e pontos em jogo', () => {
    const d = desempenho(porM, rs, fichas, 0, agora);
    expect(d.recorrentes.map((r) => r.q.id)).toEqual([qs[5]!.id]);
    const leg = d.materias.find((m) => m.id === 'leg')!, por = d.materias.find((m) => m.id === 'por')!;
    expect(leg.emJogo).toBeGreaterThan(por.emJogo);
    expect(d.semanas.slice(-3).map((s) => s.tentativas)).toEqual([6, 0, 1]);
  });
});

describe('discursiva', () => {
  const L = CARACTERES_POR_LINHA, linha = (n: number) => 'x'.repeat(L * n);
  it('conta linhas por parágrafo e respeita os limites do edital', () => {
    expect(contarLinhas('')).toBe(0);
    expect(contarLinhas(`${linha(2)}x\n\n${linha(1)}`)).toBe(4);
    expect([19, 20, 30, 31].map(situacaoLinhas)).toEqual(['curta', 'ok', 'ok', 'longa']);
  });
  it('corta o texto na 30ª linha da folha', () => {
    const t = Array.from({ length: 8 }, () => linha(4)).join('\n'), c = cortarNaFolha(t);
    expect(c.cortou).toBe(true); expect(contarLinhas(c.texto)).toBe(30);
    expect(cortarNaFolha(linha(10))).toEqual({ texto: linha(10), cortou: false });
  });
  it('critérios somam os 30 pontos e há temas de todos os jeitos', () => {
    expect(Object.values(CRITERIOS).reduce((s, c) => s + c.maximo, 0)).toBe(DISCURSIVA.pontos);
    expect(TEMAS.length).toBeGreaterThanOrEqual(10);
  });
  it('sincroniza entre aparelhos e vence a alteração mais recente', async () => {
    const srv = servidor(), a = new Loja(memoria(), srv.enviar), b = new Loja(memoria(), srv.enviar);
    await a.carregar(banco); await b.carregar(banco);
    const d = a.criarDiscursiva(TEMAS[0]!.tema, TEMAS[0]!.assunto);
    a.escreverDiscursiva(d.id, 'primeira versão', 30); await a.sincronizar(); await b.sincronizar();
    expect(b.discursivas.get(d.id)?.texto).toBe('primeira versão');
    await new Promise((r) => setTimeout(r, 2));
    b.escreverDiscursiva(d.id, 'segunda versão', 60); b.entregarDiscursiva(d.id, 61); await b.sincronizar(); await a.sincronizar();
    expect(a.discursivas.get(d.id)).toMatchObject({ texto: 'segunda versão', segundos: 61 });
    a.escreverDiscursiva(d.id, 'depois de entregue', 70);
    expect(a.discursivas.get(d.id)!.texto).toBe('segunda versão');
    expect(a.listaDiscursivas()).toHaveLength(1); a.descartarDiscursiva(d.id); expect(a.listaDiscursivas()).toHaveLength(0);
  });
});

describe('jogo de cartas', () => {
  const porM = Object.fromEntries(IDS_MATERIAS.map((m) => [m, banco.filter((q) => q.m === m)])) as Record<(typeof IDS_MATERIAS)[number], Questao[]>;
  const ctx = { porMateria: porM, fichas: new Map() };
  it('baralho só tem certo ou errado, sem repetir família', () => {
    const b = baralho(ctx, 'vidas');
    expect(b.length).toBe(MODOS.vidas.cartas); expect(b.every((q) => q.o === 'v')).toBe(true);
    expect(new Set(b.map((q) => q.id)).size).toBe(b.length);
    expect(b.slice(1).filter((q, i) => (q.f ?? q.id) === (b[i]!.f ?? b[i]!.id)).length).toBeLessThanOrEqual(2);
    expect(materiasComCartas(porM)).not.toContain('por');
    expect(baralho(ctx, 'chefao', 'adu').every((q) => q.m === 'adu')).toBe(true);
  });
  it('revisão traz só vencidas e erradas', () => {
    const q = porM.leg.find((x) => x.o === 'v')!, fichas = montarFichas([{ id: 'j:1', q: q.id, m: 'leg', alt: 1 - q.g, ok: false, t: Date.now() }]);
    expect(baralho({ porMateria: porM, fichas }, 'revisao').map((x) => x.id)).toEqual([q.id]);
  });
  it('combo multiplica, peso 2 dobra e vidas encerram', () => {
    const cartas = baralho(ctx, 'vidas', 'leg').slice(0, 10); let p = novaPartida('vidas', cartas, 0);
    for (let i = 0; i < 3; i++) p = responder(p, cartas[i]!.g, 1);
    expect(p.pontos).toBe(20 + 20 + 40); expect(p.combo).toBe(3); expect(multiplicador(10)).toBe(4);
    for (let i = 3; i < 6; i++) p = responder(p, 1 - cartas[i]!.g, 2);
    expect(p.vidas).toBe(0); expect(p.fim).toBe(2); expect(resumo(p)).toMatchObject({ certas: 3, erradas: 3 });
    expect(responder(p, 0, 3)).toBe(p);
  });
  it('relógio encerra aos 60 segundos e chefão exige 70%', () => {
    const r = novaPartida('relogio', baralho(ctx, 'relogio'), 0);
    expect(conferirTempo(r, 59_999).fim).toBeNull(); expect(conferirTempo(r, 60_001).fim).toBe(60_000);
    const cs = baralho(ctx, 'chefao', 'tri'); let c = novaPartida('chefao', cs, 0, 'tri');
    cs.forEach((q, i) => { c = responder(c, i < 14 ? q.g : 1 - q.g, 1); });
    expect(resumo(c).venceu).toBe(true);
  });
  it('nível cresce com o XP', () => { expect(nivel(0).n).toBe(1); expect(nivel(150).n).toBe(2); expect(nivel(600).n).toBe(3); });
  it('a loja grava a carta como resposta e o recorde ao fim', async () => {
    const l = new Loja(memoria(), servidor().enviar); await l.carregar(banco);
    const cs = baralho({ porMateria: l.porMateria, fichas: l.fichas }, 'chefao', 'adm'); let p = novaPartida('chefao', cs, 0, 'adm');
    for (const q of cs) { l.responderCarta('jogo-x', q.id, q.g); p = responder(p, q.g, 1); }
    expect(l.respostas.size).toBe(20); expect(l.emAndamento()).toBeUndefined();
    expect(l.encerrarPartida(p).recorde).toBe(true); expect(l.pref.jogo!.recordes['chefao:adm']).toBe(p.pontos);
    expect(l.encerrarPartida(p).recorde).toBe(false);
  });
});
