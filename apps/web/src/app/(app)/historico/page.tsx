'use client';
import { corrigir, porcento, relogio } from '@meuestudo/core';
import Link from 'next/link';
import { useLoja } from '@/cliente/loja';

export default function Historico() {
  const l = useLoja(), ss = l.concluidos();
  return <><div className="cab"><div><span className="sobre">Estudo</span><h1>Histórico</h1><p>Simulados concluídos, com a correção completa.</p></div></div>{ss.length ? <section className="bloco" style={{ paddingBlock: 6 }}>{ss.map((s) => { const r = corrigir(s, l.questao); return <div key={s.id} className="item"><span><b>{s.nome}</b><br /><span className="mut sm">{new Date(s.concluidoEm!).toLocaleDateString('pt-BR')}, {r.ok} de {r.n}, {relogio(s.segundos)}</span></span><span className="row"><b className="tempo num" style={{ fontSize: 15 }}>{porcento(r.ok, r.n)}</b><Link className="b" href={`/resultado/${s.id}`}>Ver correção</Link></span></div>; })}</section> : <section className="bloco"><h2>Nenhum simulado concluído</h2><p>Quando você terminar um simulado, ele aparece aqui com nota, tempo e correção.</p><Link className="b p" href="/simular">Fazer o primeiro</Link></section>}</>;
}
