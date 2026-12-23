'use client';
import { MATERIA, relogio } from '@meuestudo/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { usePerguntar } from '@/cliente/iniciar';
import { useLoja } from '@/cliente/loja';
import { Alternativas, Comentario, Texto } from '@/componentes/questao';

export default function Prova() {
  const l = useLoja(), router = useRouter(), perguntar = usePerguntar(), s = l.emAndamento(), id = s?.id, [seg, setSeg] = useState(s?.segundos ?? 0), rel = useRef(seg);
  const finalizar = () => { if (!id) return; l.finalizar(id, rel.current); router.replace(`/resultado/${id}`); };
  const fim = useRef(finalizar); fim.current = finalizar;
  useEffect(() => {
    if (!id) return;
    const lim = (l.simulados.get(id)?.limite ?? 0) * 60; rel.current = l.simulados.get(id)?.segundos ?? 0; setSeg(rel.current);
    const t = setInterval(() => { if (document.hidden) return; rel.current++; setSeg(rel.current); if (rel.current % 15 === 0) l.salvarTempo(id, rel.current); if (lim && rel.current >= lim) { clearInterval(t); fim.current(); } }, 1000);
    return () => { clearInterval(t); l.salvarTempo(id, rel.current); };
  }, [id, l]);
  const q = s && l.questao(s.qs[s.atual]!);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const c = l.emAndamento(), x = c && l.questao(c.qs[c.atual]!); if (!c || !x || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const k = e.key.toUpperCase(), i = (x.a.length === 2 ? 'CE' : 'ABCDE').indexOf(k);
      if (k.length === 1 && i >= 0) l.marcarAlternativa(c.id, x.id, i); else if (k === 'ARROWRIGHT') l.irPara(c.id, c.atual + 1); else if (k === 'ARROWLEFT') l.irPara(c.id, c.atual - 1); else if (k === 'M') l.alternarDuvida(c.id, x.id);
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [l]);
  if (!s) return <><h1>Nenhum simulado em andamento</h1><p style={{ marginTop: 12 }}><Link className="b p" href="/simular">Escolher um simulado</Link></p></>;
  const ir = (i: number) => { l.irPara(s.id, i); scrollTo(0, 0); }, n = Object.keys(s.r).length, falta = s.qs.length - n, resta = s.limite ? s.limite * 60 - seg : seg;
  const encerrar = () => perguntar({ titulo: 'Finalizar o simulado?', texto: falta ? `${falta} ${falta === 1 ? 'questão está' : 'questões estão'} em branco e contarão como erro na nota.` : 'Todas as questões foram respondidas.', sim: 'Finalizar e corrigir', acao: finalizar });
  const marcada = q && s.r[q.id], corrigida = s.modo === 'estudo' && marcada !== undefined, fav = !!q && l.pref.favoritas.includes(q.id);
  return <div className="prova"><section>{q ? <><div className="barra"><span><b>Questão {s.atual + 1}</b> de {s.qs.length}<br /><span className="mut sm">{MATERIA[q.m].nome}</span></span><span className="tempo" role="timer" style={s.limite && resta < 600 ? { color: 'var(--bad)' } : undefined}>{relogio(resta)}</span>
      <span className="row"><button className="ic" aria-pressed={fav} aria-label="Favoritar" title="Favoritar" onClick={() => l.favoritar(q.id)}><svg width="22" viewBox="0 0 24 24" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.500-2.900-5.500 2.900 1-6.300L3 9.700l6.200-.9z" /></svg></button><button className="b" onClick={() => l.alternarDuvida(s.id, q.id)}>{s.duvidas.includes(q.id) ? 'Desmarcar' : 'Marcar dúvida'}</button></span></div>
      {q.t && <div className="base"><Texto>{q.t}</Texto></div>}<div className="en"><Texto>{q.e}</Texto></div><Alternativas q={q} marcada={marcada} corrigida={corrigida} riscadas={s.x[q.id]} aoMarcar={(i) => l.marcarAlternativa(s.id, q.id, i)} aoRiscar={(i) => l.riscar(s.id, q.id, i)} />{corrigida && <Comentario key={q.id} q={q} />}</> : <p>Esta questão não existe mais no banco. Siga para a próxima.</p>}
      <div className="row entre" style={{ marginTop: 20 }}><button className="b" disabled={!s.atual} onClick={() => ir(s.atual - 1)}>Anterior</button>{s.atual < s.qs.length - 1 ? <button className="b p" onClick={() => ir(s.atual + 1)}>Próxima</button> : <button className="b p" onClick={encerrar}>Finalizar</button>}</div></section>
    <aside className="lado"><h3>{s.nome}</h3><p className="mut sm" style={{ margin: '6px 0 12px' }}>{n} de {s.qs.length} respondidas</p><div className="grade">{s.qs.map((x, i) => { const r = s.r[x], v = l.questao(x); return <button key={x} aria-label={`Questão ${i + 1}${r !== undefined ? ', respondida' : ''}`} className={[r !== undefined && (s.modo === 'estudo' ? (r === v?.g ? 'c' : 'e') : 'r'), i === s.atual && 'aqui', s.duvidas.includes(x) && 'd'].filter(Boolean).join(' ')} onClick={() => ir(i)}>{i + 1}</button>; })}</div>
      <button className="b" style={{ marginTop: 16, width: '100%' }} onClick={encerrar}>Finalizar e corrigir</button><p className="mut sm" style={{ marginTop: 12 }}>Teclado: A a E responde, setas navegam, M marca dúvida. Pode sair e continuar no celular.</p></aside></div>;
}
