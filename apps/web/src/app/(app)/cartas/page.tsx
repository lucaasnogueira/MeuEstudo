'use client';
import { baralho, cartaAtual, conferirTempo, MATERIA, materiasComCartas, MODOS, multiplicador, nivel, novaPartida, porcento, responder, restante, resumo, VITORIA_CHEFAO, type MateriaId, type ModoJogo, type Partida } from '@meuestudo/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLoja } from '@/cliente/loja';

const ORDEM: ModoJogo[] = ['relogio', 'vidas', 'chefao', 'revisao'];

function Nivel() {
  const l = useLoja(), j = l.pref.jogo, v = nivel(j?.xp ?? 0);
  return <div className="nivel"><span className="nivel-n">Nível <b>{v.n}</b></span><span className="trilho"><i style={{ width: `${(v.xpNoNivel / v.xpParaSubir) * 100}%` }} /></span><span className="mut sm num">{v.xpNoNivel} / {v.xpParaSubir} XP · {j?.partidas ?? 0} partidas</span></div>;
}

function Hub({ jogar }: { jogar: (m: ModoJogo, materia?: MateriaId) => void }) {
  const l = useLoja(), rec = l.pref.jogo?.recordes ?? {}, [chefao, setChefao] = useState(false), ctx = { porMateria: l.porMateria, fichas: l.fichas, sinalizadas: new Set(l.pref.sinalizadas) };
  const nRev = baralho(ctx, 'revisao').length, ms = materiasComCartas(l.porMateria);
  return <>
    <div className="cab"><div><span className="sobre">Estudo</span><h1>Cartas</h1><p>Afirmações de certo ou errado do edital, em modo jogo. Cada resposta entra na revisão espaçada e no desempenho.</p></div></div>
    <Nivel />
    <div className="modos">{ORDEM.map((m) => { const x = MODOS[m], off = m === 'revisao' && !nRev; return <button key={m} className={`modo ${m}`} disabled={off} onClick={() => (m === 'chefao' ? setChefao(!chefao) : jogar(m))} aria-expanded={m === 'chefao' ? chefao : undefined}>
      <b>{x.nome}</b><span className="mut sm">{x.descricao}</span>
      <span className="sm num rec">{m === 'revisao' ? (nRev ? `${nRev} cartas esperando` : 'Nada para revisar') : m === 'chefao' ? 'Escolha a matéria' : rec[m] ? `Recorde: ${rec[m]!.toLocaleString('pt-BR')} pts` : 'Sem recorde ainda'}</span></button>; })}</div>
    {chefao && <section className="bloco"><h2>Escolha o chefão</h2><p>20 cartas da matéria; vence com {Math.round(VITORIA_CHEFAO * 100)}% de acerto. Matérias de peso 2 valem pontos em dobro.</p>
      <div className="chefoes">{ms.map((m) => { const r = rec[`chefao:${m}`]; return <button key={m} className="b" onClick={() => jogar('chefao', m)}><span>{MATERIA[m].nome}{MATERIA[m].peso === 2 && <span className="etiqueta">×2</span>}</span><span className="mut sm num">{r ? `${r} pts` : '–'}</span></button>; })}</div></section>}
    <p className="mut sm" style={{ marginTop: 16 }}>Atalhos: <kbd>C</kbd> ou <kbd>←</kbd> certo, <kbd>E</kbd> ou <kbd>→</kbd> errado, <kbd>Enter</kbd> próxima.</p>
  </>;
}

function Jogo({ inicial, aoFim, sair }: { inicial: Partida; aoFim: (p: Partida) => void; sair: (p: Partida) => void }) {
  const l = useLoja(), [p, setP] = useState(inicial), [verso, setVerso] = useState<{ ok: boolean; q: NonNullable<ReturnType<typeof cartaAtual>> } | null>(null), [agora, setAgora] = useState(Date.now()), [flash, setFlash] = useState<{ k: number; t: string } | null>(null);
  const sessao = useRef(`jogo-${inicial.inicio.toString(36)}`), relogio = MODOS[p.modo].segundos > 0;
  useEffect(() => { if (!relogio) return; const t = setInterval(() => { const n = Date.now(); setAgora(n); setP((x) => conferirTempo(x, n)); }, 100); return () => clearInterval(t); }, [relogio]);
  useEffect(() => { if (p.fim !== null && !verso) aoFim(p); }, [p, verso, aoFim]);
  const q = cartaAtual(p);
  const marcar = useCallback((alt: number) => {
    if (!q || verso) return;
    const n = responder(p, alt, Date.now()), lance = n.lances.at(-1);
    l.responderCarta(sessao.current, q.id, alt);
    setFlash({ k: n.lances.length, t: lance?.ok ? `+${lance.pontos}` : '✕' });
    if (relogio) setP(n); else { setVerso({ ok: !!lance?.ok, q }); setP(n); }
  }, [q, verso, p, l, relogio]);
  const proxima = useCallback(() => setVerso(null), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; const c = e.key.toLowerCase();
      if (verso) { if (c === 'enter' || c === ' ') { e.preventDefault(); proxima(); } return; }
      if (c === 'c' || c === 'arrowleft') marcar(0); else if (c === 'e' || c === 'arrowright') marcar(1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [marcar, proxima, verso]);
  const atual = verso?.q ?? q, rest = restante(p, agora), mult = multiplicador(p.combo);
  return <div className="jogo">
    <div className="placar">
      <span><span className="mut sm">{MODOS[p.modo].nome}{p.materia ? ` · ${MATERIA[p.materia].nome}` : ''}</span><b className="pts num">{p.pontos.toLocaleString('pt-BR')} <small>pts</small></b></span>
      <span className={`combo ${mult > 1 ? 'on' : ''}`} aria-live="polite">{p.combo > 0 ? <>{p.combo} seguidas{mult > 1 && <b> ×{mult}</b>}</> : 'Sem sequência'}</span>
      {MODOS[p.modo].vidas > 0 && <span className="vidas" aria-label={`${p.vidas} vidas`}>{Array.from({ length: MODOS[p.modo].vidas }, (_, i) => <i key={i} className={i < p.vidas ? 'cheia' : ''}>♥</i>)}</span>}
      {relogio ? <span className="num tempo">{Math.ceil(rest / 1000)}s</span> : <span className="mut sm num">{Math.min(p.i + (verso ? 0 : 1), p.cartas.length)} de {p.cartas.length}</span>}
      <button className="b fant" onClick={() => sair(p)}>Encerrar</button>
    </div>
    {relogio && <div className="trilho tempo-bar"><i style={{ width: `${(rest / (MODOS[p.modo].segundos * 1000)) * 100}%` }} /></div>}
    {atual && <div className={`carta ${verso ? (verso.ok ? 'virada certa' : 'virada errada') : ''}`} key={atual.id}>
      <span className="carta-tag">{MATERIA[atual.m].nome} · {atual.tm}{MATERIA[atual.m].peso === 2 && ' · ×2'}</span>
      <p className="carta-texto">{atual.e}</p>
      {verso && <div className="carta-verso"><b>{verso.ok ? '✓ Você acertou' : '✕ Você errou'}</b> · a afirmação está <b>{atual.g === 0 ? 'CERTA' : 'ERRADA'}</b>{atual.c && <p>{atual.c}</p>}</div>}
      {flash && <span key={flash.k} className={`flutua ${flash.t === '✕' ? 'mal' : ''}`} aria-hidden>{flash.t}</span>}
    </div>}
    {verso ? <div className="botoes-carta"><button className="b p lg" autoFocus onClick={proxima}>{p.fim !== null ? 'Ver resultado' : 'Próxima'}</button></div>
      : <div className="botoes-carta"><button className="b lg ce certo" onClick={() => marcar(0)}>✓ Certo</button><button className="b lg ce errado" onClick={() => marcar(1)}>✕ Errado</button></div>}
  </div>;
}

function Fim({ p, info, denovo, voltar }: { p: Partida; info: { recorde: boolean; antes: number; xpAntes: number }; denovo: () => void; voltar: () => void }) {
  const l = useLoja(), r = resumo(p), subiu = nivel(info.xpAntes + r.xp).n > nivel(info.xpAntes).n, erradas = p.lances.filter((x) => !x.ok).flatMap((x) => l.questao(x.q) ?? []);
  return <>
    <div className="cab"><div><span className="sobre">{MODOS[p.modo].nome}{p.materia ? ` · ${MATERIA[p.materia].nome}` : ''}</span><h1>{r.venceu === true ? 'Chefão derrotado!' : r.venceu === false ? 'O chefão venceu desta vez' : 'Fim de jogo'}</h1></div>
      <div className="row"><button className="b p" onClick={denovo}>Jogar de novo</button><button className="b" onClick={voltar}>Outros modos</button></div></div>
    <div className="kpis"><div><b className="num">{p.pontos.toLocaleString('pt-BR')}</b>pontos{info.recorde ? <span className="etiqueta" style={{ marginLeft: 6 }}>Novo recorde</span> : info.antes ? <span className="delta">recorde: {info.antes}</span> : null}</div>
      <div><b>{porcento(r.certas, r.n)}</b>{r.certas} de {r.n} certas</div><div><b>{p.maiorCombo}</b>maior sequência</div><div><b>+{r.xp}</b>XP{subiu && <span className="etiqueta" style={{ marginLeft: 6 }}>Subiu de nível</span>}</div></div>
    <Nivel />
    <section className="bloco" style={{ marginTop: 16 }}><h2>{erradas.length ? `Revise as ${erradas.length} que você errou` : 'Nenhum erro nesta partida'}</h2><p>{erradas.length ? 'Elas voltam amanhã na revisão espaçada.' : 'Bom trabalho.'}</p>
      {erradas.map((q) => <div key={q.id} className="item"><span><span className="mut sm">{MATERIA[q.m].nome} · {q.tm}</span><br />{q.e}<br /><span className="sm"><b>{q.g === 0 ? 'Certa' : 'Errada'}.</b> {q.c}</span></span></div>)}</section>
  </>;
}

export default function Cartas() {
  const l = useLoja(), [tela, setTela] = useState<{ t: 'hub' } | { t: 'jogo'; p: Partida } | { t: 'fim'; p: Partida; info: { recorde: boolean; antes: number; xpAntes: number } }>({ t: 'hub' }), fechou = useRef<Partida | null>(null);
  const jogar = (modo: ModoJogo, materia?: MateriaId) => { fechou.current = null; setTela({ t: 'jogo', p: novaPartida(modo, baralho({ porMateria: l.porMateria, fichas: l.fichas, sinalizadas: new Set(l.pref.sinalizadas) }, modo, materia), Date.now(), materia) }); };
  const aoFim = useCallback((p: Partida) => { if (fechou.current === p) return; fechou.current = p; setTela({ t: 'fim', p, info: l.encerrarPartida(p) }); }, [l]);
  if (tela.t === 'jogo') return <Jogo key={tela.p.inicio} inicial={tela.p} aoFim={aoFim} sair={(p) => aoFim(p.fim === null ? { ...p, fim: Date.now() } : p)} />;
  if (tela.t === 'fim') return <Fim p={tela.p} info={tela.info} denovo={() => jogar(tela.p.modo, tela.p.materia)} voltar={() => setTela({ t: 'hub' })} />;
  return <Hub jogar={jogar} />;
}
