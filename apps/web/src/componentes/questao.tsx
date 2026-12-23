'use client';
import { blocos, letra, MATERIA, ORIGENS, type Questao } from '@meuestudo/core';
import { useState } from 'react';
import { useLoja } from '@/cliente/loja';

export function Texto({ children }: { children: string }) {
  return <div className="txt">{blocos(children).map((b, i) => b.tipo === 'p' ? <p key={i}>{b.texto}</p> : b.tipo === 'codigo' ? <pre key={i}>{b.texto}</pre>
    : <div key={i} className="scroll"><table><tbody>{b.linhas.map((l, j) => <tr key={j}>{l.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>)}</div>;
}
export function Alternativas({ q, marcada, corrigida, riscadas = [], aoMarcar, aoRiscar }: { q: Questao; marcada?: number; corrigida: boolean; riscadas?: number[]; aoMarcar?: (i: number) => void; aoRiscar?: (i: number) => void }) {
  return <div>{q.a.map((a, i) => {
    const c = ['alt', marcada === i && 'sel', corrigida && i === q.g && 'certa', corrigida && marcada === i && i !== q.g && 'errada', riscadas.includes(i) && 'risc'].filter(Boolean).join(' ');
    return <div key={i} className={c}><button disabled={corrigida} aria-pressed={marcada === i} onClick={() => aoMarcar?.(i)}><span className="bolha">{letra(q, i)}</span><span>{a}{corrigida && i === q.g && <b className="sm"> (gabarito)</b>}</span></button>
      {!corrigida && aoRiscar && q.a.length > 2 ? <button className="ic" aria-label={`Riscar alternativa ${letra(q, i)}`} title="Riscar" onClick={() => aoRiscar(i)}><s>{letra(q, i)}</s></button> : <span />}</div>;
  })}</div>;
}
export function Comentario({ q }: { q: Questao }) {
  const loja = useLoja(), [ex, setEx] = useState(''), [indo, setIndo] = useState(false), fora = loja.pref.sinalizadas.includes(q.id);
  async function explicar() {
    setIndo(true); setEx('Pensando…');
    try {
      const r = await fetch('/api/ia/explicar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) });
      if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => null)) as { erro?: string } | null)?.erro);
      const l = r.body.pipeThrough(new TextDecoderStream()).getReader(); let t = '';
      for (;;) { const { done, value } = await l.read(); if (done) break; t += value; setEx(t); }
    } catch (e) { setEx((e instanceof Error && e.message) || 'Não foi possível explicar agora. Tente de novo.'); }
    setIndo(false);
  }
  return <><div className="coment"><b>{q.tm}</b><Texto>{q.c || 'Sem comentário.'}</Texto><p className="mut sm">Origem: {ORIGENS[q.o]}{q.o === 'i' && '. Confira a base legal.'}{loja.foiAlterada(q.id) && '. Corrigida por você.'}</p></div>
    <div className="row"><button className="b" onClick={() => loja.sinalizar(q.id)}>{fora ? 'Devolver ao sorteio' : 'Sinalizar erro'}</button><button className="b" disabled={indo} onClick={explicar}>Explicar cada alternativa</button></div>
    {ex && <div className="coment" style={{ whiteSpace: 'pre-wrap' }} aria-live="polite">{ex}</div>}</>;
}
export function Corrigida({ q, marcada, numero }: { q: Questao; marcada?: number; numero?: number }) {
  return <article className="questao"><p className="etq">{numero ? `Questão ${numero}, ` : ''}{MATERIA[q.m].nome}{numero && marcada === undefined ? ', em branco' : ''}</p>
    {q.t && <details><summary>Texto-base</summary><div className="base"><Texto>{q.t}</Texto></div></details>}<div className="en"><Texto>{q.e}</Texto></div><Alternativas q={q} marcada={marcada} corrigida /><Comentario q={q} /></article>;
}
