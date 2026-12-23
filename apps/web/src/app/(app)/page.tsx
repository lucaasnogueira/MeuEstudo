'use client';
import { assuntosFracos, CONCURSO, diasAte, estimativa, MATERIA, porcento, porMateria, ritmo } from '@meuestudo/core';
import Link from 'next/link';
import { useIniciar } from '@/cliente/iniciar';
import { useLoja } from '@/cliente/loja';
import { Calendario, CartaoProvavel, Evolucao } from '@/componentes/graficos';
import { Icone } from '@/componentes/icones';

export default function Painel() {
  const l = useLoja(), iniciar = useIniciar(), ms = porMateria(l.porMateria, l.fichas), e = estimativa(ms), r = ritmo(l.respostas.values()), rever = l.paraRevisar().length, fracos = assuntosFracos(ms), s = l.emAndamento(), tem = e.materiasComDados > 0;
  const p = l.pref.perfil, hora = new Date().getHours(), ola = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite', primeiro = p?.nome.trim().split(/\s+/)[0];
  const hoje = new Date().getDay(), dia = !p || p.dias.includes(hoje), falta = Math.max(0, l.pref.meta - r.hoje);
  return <>
    <div className="cab"><div><span className="sobre">{((d) => d[0]!.toUpperCase() + d.slice(1))(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h1>{ola}{primeiro ? `, ${primeiro}` : ''}</h1>
      <p>{!dia ? 'Hoje é dia de descanso no seu plano. Uma revisão curta mantém a sequência.' : falta ? `Faltam ${falta} questões para a meta de hoje.` : 'Meta de hoje cumprida. Bom trabalho.'}</p></div>
      <div className="row"><button className="b" disabled={!rever} onClick={() => iniciar(() => l.predefinido('revisao'))}>{rever ? `Revisar ${rever}` : 'Nada para revisar'}</button><Link className="b p" href="/simular"><Icone nome="simular" tam={16} />Novo simulado</Link></div></div>
    {!p && <div className="convite"><span className="avatar" aria-hidden><Icone nome="perfil" tam={16} /></span><div><b>Crie seu perfil</b><p>Informe sua rotina para receber uma meta diária sob medida e acompanhar o ritmo até a prova.</p></div><Link className="b p" href="/perfil">Criar perfil<Icone nome="seta" tam={16} /></Link></div>}
    {s && <div className="aviso row entre"><span><b>{s.nome}</b> em andamento: {Object.keys(s.r).length} de {s.qs.length} respondidas.</span><Link className="b p" href="/prova">Continuar</Link></div>}
    <div className="dois painel"><section><h2>Nota estimada</h2><p className="mut sm" style={{ marginTop: 4 }}>Prova em 21 de março de 2027 · faltam {diasAte(CONCURSO.prova)} dias · 140 questões</p>
      {tem ? <div className="nota">{e.nota}<small> de {e.total} pontos</small></div> : <div className="nota vazia">–<small> de {e.total} pontos</small></div>}
      <p className="mut sm">{!tem ? 'A nota estimada aparece quando você responder pelo menos 8 questões de uma matéria.' : e.materiasComDados < 11 ? `Estimativa com dados de ${e.materiasComDados} das 11 matérias; as outras entram com 20% (chute).` : 'Nota estimada pelo seu último resultado em cada questão.'}</p>
      <div className="cortes">{([['Básicos', e.basicos], ['Específicos', e.especificos]] as const).map(([t, v]) => <div key={t}><span><b>{t}</b><span>{tem ? `${Math.round(v * 100)}%` : '–'}</span></span><div className="trilho"><i style={{ width: `${tem ? v * 100 : 0}%` }} /><u /></div></div>)}<p className="mut sm">O traço marca o mínimo de 50% exigido em cada módulo. Zerar uma matéria também elimina.</p></div>
      <div className="row"><button className="b p" onClick={() => iniciar(() => l.predefinido('completa'))}>Fazer prova completa</button></div></section>
      <CartaoProvavel ms={ms} aoTreinar={(m) => iniciar(() => l.treinar(m.id))} /></div>
    <div className="kpis"><div><b>{r.hoje}<span className="mut" style={{ fontSize: '.5em' }}> / {l.pref.meta}</span></b>questões hoje</div><div><b>{r.sequencia}</b>{r.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}</div><div><b>{r.total.toLocaleString('pt-BR')}</b>respostas no total</div><div><b>{porcento(r.certas, r.total)}</b>de acerto geral</div></div>
    <div className="dois"><section><h2>Evolução nos simulados</h2><Evolucao simulados={l.concluidos()} /><h2 style={{ margin: '30px 0 12px' }}>Últimas 12 semanas</h2><Calendario dias={r.dias} meta={l.pref.meta} /></section>
      <section><h2>Assuntos a reforçar</h2>{fracos.length ? fracos.map((f) => <div key={f.m + f.assunto} className="item"><span><b>{f.assunto}</b><br /><span className="mut sm">{MATERIA[f.m].nome}, {porcento(f.acerto, 1)} em {f.n} questões</span></span><button className="b" onClick={() => iniciar(() => l.treinar(f.m, f.assunto))}>Treinar</button></div>) : <p className="mut" style={{ marginTop: 10 }}>Responda pelo menos 4 questões de um assunto para ele entrar nesta lista.</p>}</section></div></>;
}
