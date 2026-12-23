'use client';
import { corrigir, MATERIA, porcento, relogio } from '@meuestudo/core';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useIniciar } from '@/cliente/iniciar';
import { useLoja } from '@/cliente/loja';
import { Corrigida } from '@/componentes/questao';

export default function Resultado() {
  const { id } = useParams<{ id: string }>(), l = useLoja(), iniciar = useIniciar(), [so, setSo] = useState(true), [max, setMax] = useState(30), s = l.simulados.get(id);
  if (!s?.concluidoEm) return <><h1>Simulado não encontrado</h1><p style={{ marginTop: 12 }}><Link href="/historico">Ver o histórico</Link></p></>;
  const r = corrigir(s, l.questao), erradas = s.qs.filter((x) => { const q = l.questao(x); return q && s.r[x] !== q.g; }), lista = so ? erradas : s.qs.filter((x) => l.questao(x));
  return <><span className="sobre">Resultado</span><h1>{s.nome}</h1><p className="mut" style={{ marginTop: 6 }}>{new Date(s.concluidoEm).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}, em {relogio(s.segundos)}</p>
    <div className="dois painel" style={{ marginTop: 18 }}><section><div className="nota">{porcento(r.ok, r.n)}</div><p style={{ fontSize: 19, marginTop: 10 }}><b>{r.ok} de {r.n}</b> questões certas{['completa', 'basicos', 'especificos'].includes(s.tipo) && <>, <b>{r.pontos} de {r.maximo}</b> pontos</>}.</p>
      {s.tipo === 'completa' && <p className="coment"><b>{r.acimaDosCortes ? 'Acima dos cortes do edital.' : 'Abaixo dos cortes do edital.'}</b> Básicos {porcento(...r.basicos)}, específicos {porcento(...r.especificos)}; o mínimo é 50% em cada módulo{r.zeradas.length ? `. Zerou ${r.zeradas.map((m) => MATERIA[m].nome).join(', ')}, o que elimina` : ', sem zerar matéria'}.</p>}
      <div className="row"><button className="b p" disabled={!erradas.length} onClick={() => iniciar(() => l.refazerErradas(id))}>Refazer as erradas</button><Link className="b" href="/simular">Novo simulado</Link></div></section>
      <section><table className="tab"><thead><tr><th>Matéria</th><th className="n">Certas</th><th className="n">Acerto</th></tr></thead><tbody>{r.materias.map((m) => <tr key={m.id}><td>{MATERIA[m.id].nome}</td><td className="n">{m.ok} de {m.n}</td><td className="n"><b>{porcento(m.ok, m.n)}</b></td></tr>)}</tbody></table></section></div>
    <div className="barra" style={{ marginTop: 36 }}><h2>Correção comentada</h2><div className="fichas"><label><input type="checkbox" checked={so} onChange={(e) => setSo(e.target.checked)} />Só erradas e em branco</label></div></div>
    {lista.length ? lista.slice(0, max).map((x) => <Corrigida key={x} q={l.questao(x)!} marcada={s.r[x]} numero={s.qs.indexOf(x) + 1} />) : <p>Nenhum erro neste simulado.</p>}{lista.length > max && <button className="b" style={{ marginTop: 16 }} onClick={() => setMax(max + 50)}>Mostrar mais</button>}</>;
}
