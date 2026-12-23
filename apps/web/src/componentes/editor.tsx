'use client';
import { letra, type Questao } from '@meuestudo/core';
import { useState } from 'react';
import { usePerguntar } from '@/cliente/iniciar';
import { api, useLoja } from '@/cliente/loja';

/** Corrige uma questão no servidor; os outros aparelhos recebem na sincronização. */
export function Editor({ q, aoFechar }: { q: Questao; aoFechar: () => void }) {
  const l = useLoja(), perguntar = usePerguntar(), [v, setV] = useState(q), [msg, setMsg] = useState(''), [indo, setIndo] = useState(false), nova = !l.original(q.id);
  async function executar(f: () => Promise<unknown>) { setIndo(true); setMsg(''); try { await f(); await l.sincronizar(); aoFechar(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Não foi possível salvar.'); setIndo(false); } }
  return <form className="edit" onSubmit={(e) => { e.preventDefault(); void executar(() => api(`/api/questoes/${q.id}`, v, 'PUT')); }}>
    <label>Assunto<input type="text" value={v.tm} onChange={(e) => setV({ ...v, tm: e.target.value })} required /></label>
    <label>Enunciado<textarea rows={5} value={v.e} onChange={(e) => setV({ ...v, e: e.target.value })} required /></label>
    {v.a.map((a, i) => <label key={i}>Alternativa {letra(v, i)}<textarea rows={2} value={a} onChange={(e) => setV({ ...v, a: v.a.map((x, k) => (k === i ? e.target.value : x)) })} required /></label>)}
    <label>Gabarito<select value={v.g} onChange={(e) => setV({ ...v, g: Number(e.target.value) })}>{v.a.map((_, i) => <option key={i} value={i}>{letra(v, i)}</option>)}</select></label>
    <label>Comentário<textarea rows={5} value={v.c} onChange={(e) => setV({ ...v, c: e.target.value })} /></label>
    {msg && <p role="alert" className="aviso alerta" style={{ margin: 0 }}>{msg}</p>}
    <div className="row"><button className="b p" disabled={indo}>Salvar correção</button><button type="button" className="b" onClick={aoFechar}>Cancelar</button>
      {(nova || l.foiAlterada(q.id)) && <button type="button" className="b" disabled={indo} onClick={() => perguntar({ titulo: nova ? 'Excluir esta questão?' : 'Restaurar o texto original?', texto: nova ? 'Ela sai do banco em todos os aparelhos.' : 'A sua correção será descartada em todos os aparelhos.', sim: nova ? 'Excluir' : 'Restaurar', acao: () => void executar(() => api(`/api/questoes/${q.id}`, undefined, 'DELETE')) })}>{nova ? 'Excluir questão' : 'Restaurar original'}</button>}</div></form>;
}
