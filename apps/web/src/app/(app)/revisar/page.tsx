'use client';
import { MATERIAS } from '@meuestudo/core';
import { useIniciar } from '@/cliente/iniciar';
import { useLoja } from '@/cliente/loja';

export default function Revisar() {
  const l = useLoja(), iniciar = useIniciar(), rv = l.paraRevisar(), favs = l.pref.favoritas.filter((i) => l.questao(i)).length;
  const linhas = MATERIAS.map((m) => ({ m, n: l.porMateria[m.id].filter((q) => (l.fichas.get(q.id)?.caixa ?? -1) >= 0).length, h: rv.filter((q) => q.m === m.id).length })).filter((x) => x.n);
  return <><span className="sobre">Revisão espaçada</span><h1>{rv.length ? `${rv.length} ${rv.length === 1 ? 'questão vence' : 'questões vencem'} hoje` : 'Nada para revisar hoje'}</h1><p className="mut" style={{ maxWidth: '66ch', marginTop: 10 }}>Toda questão errada volta no dia seguinte. A cada acerto o intervalo cresce: 3, 7, 15, 30 e 60 dias. Errou de novo, recomeça.</p>
    <div className="row" style={{ margin: '18px 0 30px' }}><button className="b p" disabled={!rv.length} onClick={() => iniciar(() => l.predefinido('revisao'))}>Revisar agora</button><button className="b" disabled={!favs} onClick={() => iniciar(() => l.predefinido('favoritas'))}>Treinar favoritas ({favs})</button></div>
    {linhas.length ? <section className="bloco" style={{ maxWidth: 640 }}><table className="tab"><thead><tr><th>Matéria</th><th className="n">Em revisão</th><th className="n">Hoje</th></tr></thead><tbody>{linhas.map(({ m, n, h }) => <tr key={m.id}><td>{m.nome}</td><td className="n">{n}</td><td className="n"><b>{h}</b></td></tr>)}</tbody></table></section> : <p className="mut">As questões que você errar aparecem aqui, separadas por matéria.</p>}</>;
}
