'use client';
import { MATERIA, MATERIAS, ORIGENS, type MateriaId, type Origem } from '@meuestudo/core';
import { useDeferredValue, useMemo, useState } from 'react';
import { useLoja } from '@/cliente/loja';
import { Editor } from '@/componentes/editor';
import { Corrigida } from '@/componentes/questao';

const limpar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), OS = Object.keys(ORIGENS) as Origem[];
export default function Banco() {
  const l = useLoja(), [t, setT] = useState(''), [m, setM] = useState<MateriaId | ''>(''), [o, setO] = useState<Origem | '' | 'sinalizadas' | 'corrigidas'>(''), [n, setN] = useState(20), [aberta, setAberta] = useState(''), [edita, setEdita] = useState(''), busca = limpar(useDeferredValue(t).trim());
  const todas = useMemo(() => [...l.questoes.values()], [l.questoes]), cv = todas.filter((q) => q.o === 'v').length;
  const texto = useMemo(() => new Map(todas.map((q) => [q.id, limpar(`${q.e} ${q.a.join(' ')} ${q.c}`)])), [todas]);
  const r = todas.filter((q) => (!m || q.m === m) && (!o || (o === 'sinalizadas' ? l.pref.sinalizadas.includes(q.id) : o === 'corrigidas' ? l.foiAlterada(q.id) : q.o === o)) && (!busca || texto.get(q.id)!.includes(busca)));
  return <><div className="cab"><div><span className="sobre">Estudo</span><h1>Banco de questões</h1><p>{(todas.length - cv).toLocaleString('pt-BR')} questões, mais {cv} afirmações de certo ou errado.</p></div></div>
    <details><summary>Composição por matéria e origem</summary><div className="scroll"><table className="tab"><thead><tr><th>Matéria</th>{OS.map((x) => <th key={x} className="n">{ORIGENS[x]}</th>)}</tr></thead><tbody>{MATERIAS.map((x) => <tr key={x.id}><td>{x.nome}</td>{OS.map((y) => <td key={y} className="n">{l.porMateria[x.id].filter((q) => q.o === y).length}</td>)}</tr>)}</tbody></table></div></details>
    <div className="row" style={{ margin: '14px 0' }}><input type="search" aria-label="Buscar" placeholder="Buscar no enunciado ou comentário" style={{ flex: '1 1 240px' }} value={t} onChange={(e) => { setT(e.target.value); setN(20); }} /><select aria-label="Matéria" value={m} onChange={(e) => { setM(e.target.value as MateriaId); setN(20); }}><option value="">Todas as matérias</option>{MATERIAS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
      <select aria-label="Origem" value={o} onChange={(e) => { setO(e.target.value as typeof o); setN(20); }}><option value="">Todas as origens</option>{OS.map((x) => <option key={x} value={x}>{ORIGENS[x]}</option>)}<option value="sinalizadas">Sinalizadas com erro</option><option value="corrigidas">Corrigidas por você</option></select></div>
    <p className="mut" role="status">{r.length.toLocaleString('pt-BR')} encontradas</p>
    {r.slice(0, n).map((q) => <div key={q.id} className="questao"><div className="item" style={{ border: 0, padding: 0 }}><span><span className="etq">{MATERIA[q.m].nome}, {q.tm}</span><br />{q.e.slice(0, 190)}{q.e.length > 190 && '…'}</span><button className="b" aria-expanded={aberta === q.id} onClick={() => { setAberta(aberta === q.id ? '' : q.id); setEdita(''); }}>{aberta === q.id ? 'Fechar' : 'Abrir'}</button></div>
      {aberta === q.id && (edita === q.id ? <Editor q={q} aoFechar={() => setEdita('')} /> : <><Corrigida q={q} /><button className="b" style={{ marginTop: 12 }} onClick={() => setEdita(q.id)}>Corrigir questão</button></>)}</div>)}
    {r.length > n && <button className="b" style={{ marginTop: 16 }} onClick={() => setN(n + 40)}>Mostrar mais</button>}</>;
}
