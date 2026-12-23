'use client';
import { desempenho, MATERIA, ORIGENS, porcento, type Contagem, type LinhaMateria, type MateriaId, type Origem } from '@meuestudo/core';
import { Fragment, useState } from 'react';
import { useIniciar } from '@/cliente/iniciar';
import { useLoja } from '@/cliente/loja';
import { AcertoPorHora, BarrasMaterias, BarrasSemanas, DominioBanco, LegendaCE, LinhaAcerto, MapaCalor, MatrizPrioridade } from '@/componentes/graficos-desempenho';

const PERIODOS = [[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Tudo']] as const;
const TODAS = Object.keys(ORIGENS) as Origem[];
const pts = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const n = (v: number) => v.toLocaleString('pt-BR');

/** Variação contra o período anterior, em quantidade ou em pontos percentuais. */
function Delta({ agora, antes, tipo }: { agora: number; antes: number | null; tipo: 'qtd' | 'pp' }) {
  if (antes === null) return null;
  const d = tipo === 'pp' ? Math.round((agora - antes) * 100) : agora - antes;
  if (!d) return <span className="delta">= anterior</span>;
  return <span className={`delta ${d > 0 ? 'sobe' : 'desce'}`}>{d > 0 ? '▲' : '▼'} {d > 0 ? '+' : ''}{n(d)}{tipo === 'pp' ? ' pp' : ''}</span>;
}
const taxa = (c: Contagem | null) => (c && c.tentativas ? c.certas / c.tentativas : null);

export default function Desempenho() {
  const l = useLoja(), iniciar = useIniciar(), [dias, setDias] = useState<number>(30), [aberta, setAberta] = useState<MateriaId | null>(null), [ordem, setOrdem] = useState<'emJogo' | 'erradas' | 'acerto' | 'edital'>('emJogo');
  const desde = dias ? Date.now() - dias * 864e5 : 0, d = desempenho(l.porMateria, l.respostas.values(), l.fichas, desde), t = d.total, a = d.anterior;
  const acerto = (m: LinhaMateria) => (m.tentativas ? m.certas / m.tentativas : -1);
  const ms = ordem === 'edital' ? d.materias : [...d.materias].sort((x, y) => ordem === 'emJogo' ? y.emJogo - x.emJogo : ordem === 'erradas' ? y.erradas - x.erradas : acerto(x) - acerto(y));
  const prioridade = [...d.materias].sort((x, y) => y.emJogo - x.emJogo).slice(0, 3), maxJogo = Math.max(...d.materias.map((m) => m.emJogo));
  const erradas = (m: MateriaId) => iniciar(() => l.montar([m], 20, 'estudo', { situacao: 'erradas', fontes: TODAS }));
  const treinar = (m: LinhaMateria) => iniciar(() => l.treinar(m.id));
  const periodo = dias ? `nos últimos ${dias} dias` : 'no histórico todo', vsAnt = a ? `vs. ${dias} dias anteriores` : '';
  const tx = taxa(t), txa = taxa(a);

  return <>
    <div className="cab"><div><span className="sobre">Estudo</span><h1>Desempenho</h1><p>Acertos e erros por matéria e assunto, e onde estudar para ganhar mais pontos.</p></div>
      <div className="fichas" role="radiogroup" aria-label="Período">{PERIODOS.map(([v, r]) => <label key={v}><input type="radio" name="periodo" checked={dias === v} onChange={() => setDias(v)} />{r}</label>)}</div></div>

    <nav className="atalhos" aria-label="Seções do painel">{[['prioridade', 'Prioridades'], ['evolucao', 'Evolução'], ['materias', 'Matérias'], ['dominio', 'Banco'], ['horario', 'Horário'], ['detalhe', 'Tabela'], ['recorrentes', 'Erros recorrentes']].map(([id, r]) => <a key={id} href={`#${id}`}>{r}</a>)}</nav>

    <div className="kpis seis">
      <div><b>{n(t.tentativas)}</b>respostas {periodo}<Delta agora={t.tentativas} antes={a?.tentativas ?? null} tipo="qtd" /></div>
      <div><b className="c-ok">{n(t.certas)}</b>certas<Delta agora={t.certas} antes={a?.certas ?? null} tipo="qtd" /></div>
      <div><b className="c-err">{n(t.erradas)}</b>erradas</div>
      <div><b>{porcento(t.certas, t.tentativas)}</b>de acerto{tx !== null && <Delta agora={tx} antes={txa} tipo="pp" />}</div>
      <div><b>{porcento(t.vistas, t.banco)}</b>do banco visto<span className="delta">{n(t.vistas)} de {n(t.banco)}</span></div>
      <div><b>{n(t.pendentes)}</b>erradas a recuperar<span className="delta">{n(l.paraRevisar().length)} na revisão de hoje</span></div>
    </div>
    {a && <p className="mut sm" style={{ margin: '-6px 0 20px' }}>Setas comparam com o mesmo intervalo logo antes ({vsAnt}).</p>}

    <div className="dois" id="prioridade">
      <section><h2>O que estudar agora</h2><p className="mut sm" style={{ marginTop: 4 }}>Pontos que cada item ainda custa na prova: questões no edital × peso × chance de erro. Matéria pouco treinada conta como chute (20%).</p>
        <h3 style={{ margin: '16px 0 4px' }}>Matérias</h3>
        {prioridade.map((m) => <div key={m.id} className="item"><span><b>{m.nome}</b><br /><span className="mut sm">{m.tentativas ? `${porcento(m.certas, m.tentativas)} em ${m.tentativas} respostas` : 'sem respostas no período'} · peso {m.peso}, {m.questoes} questões</span><span className="trilho jogo" style={{ marginTop: 8 }}><i style={{ width: `${(m.emJogo / maxJogo) * 100}%` }} /></span></span><span className="row"><span className="num sm"><b>{pts(m.emJogo)}</b> pts</span><button className="b" onClick={() => treinar(m)}>Treinar</button></span></div>)}
        <h3 style={{ margin: '20px 0 4px' }}>Assuntos</h3>
        {d.plano.length ? d.plano.map((x) => <div key={x.m + x.assunto} className="item"><span><b>{x.assunto}</b><br /><span className="mut sm">{MATERIA[x.m].nome} · {x.erradas} {x.erradas === 1 ? 'erro' : 'erros'} em {x.tentativas} ({porcento(x.certas, x.tentativas)})</span></span><span className="row"><span className="num sm"><b>{pts(x.emJogo)}</b> pts</span><button className="b" onClick={() => iniciar(() => l.treinar(x.m, x.assunto))}>Treinar</button></span></div>)
          : <p className="mut sm" style={{ marginTop: 8 }}>Responda pelo menos 3 questões de um assunto {periodo} para ele entrar aqui.</p>}
      </section>
      <section><h2>Matriz de prioridade</h2><p className="mut sm" style={{ marginTop: 4 }}>Matérias que valem muito e você ainda erra ficam no canto vermelho. Clique numa bolha para treinar.</p><MatrizPrioridade ms={d.materias} aoEscolher={treinar} /></section>
    </div>

    <section className="bloco" id="evolucao" style={{ marginTop: 16 }}><h2>Evolução nas últimas 12 semanas</h2><p>Sempre 12 semanas, independente do período escolhido.</p>
      <div className="dois-in"><div><h3>Acerto por semana</h3><LinhaAcerto ss={d.semanas} /></div><div><div className="row entre"><h3>Volume por semana</h3><LegendaCE /></div><BarrasSemanas ss={d.semanas} /></div></div>
      <h3 style={{ margin: '28px 0 10px' }}>Acerto por matéria e semana</h3><MapaCalor ms={d.materias} ss={d.semanas} />
    </section>

    <div className="dois" style={{ marginTop: 16 }}>
      <section id="materias"><div className="row entre"><h2>Acertos e erros por matéria</h2><LegendaCE /></div><p className="mut sm" style={{ marginTop: 4 }}>Respostas {periodo}.</p><BarrasMaterias ms={d.materias} /></section>
      <section id="dominio"><h2>Domínio do banco</h2><p className="mut sm" style={{ margin: '4px 0 10px' }}>Situação de cada questão pela última resposta: acertada de primeira ou recuperada, em revisão depois de um erro, errada, ou nunca vista.</p><DominioBanco ms={d.materias} /></section>
    </div>

    <section className="bloco" id="horario" style={{ marginTop: 16 }}><h2>Acerto por horário</h2><p>Respostas {periodo}, agrupadas pela hora do dia. Barras claras: menos de 5 respostas.</p><AcertoPorHora hs={d.horas} /></section>

    <section className="bloco" id="detalhe">
      <div className="row entre"><div><h2>Detalhe por matéria</h2><p className="mut sm" style={{ margin: '2px 0 0' }}>Toque numa matéria para ver os assuntos.</p></div>
        <label className="row sm">Ordenar por <select value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)}><option value="emJogo">Pontos em jogo</option><option value="erradas">Mais erros</option><option value="acerto">Menor acerto</option><option value="edital">Ordem do edital</option></select></label></div>
      <div className="scroll" style={{ marginTop: 12 }}><table className="tab desemp"><thead><tr><th>Matéria</th><th className="n">Peso</th><th className="n">Respostas</th><th className="n">Certas</th><th className="n">Erradas</th><th>Acerto</th><th className="n">Vistas</th><th className="n">A recuperar</th><th className="n">Pts em jogo</th><th /></tr></thead>
        <tbody>{ms.map((m) => <Fragment key={m.id}>
          <tr className="clicavel" aria-expanded={aberta === m.id} onClick={() => setAberta(aberta === m.id ? null : m.id)}>
            <td><span className="seta" aria-hidden>{aberta === m.id ? '▾' : '▸'}</span> <b>{m.nome}</b></td><td className="n">{m.peso}</td><td className="n">{m.tentativas}</td><td className="n c-ok">{m.certas}</td><td className="n c-err">{m.erradas}</td>
            <td><Barrinha c={m} /></td><td className="n" title={`${m.vistas} de ${m.banco}`}>{porcento(m.vistas, m.banco)}</td><td className="n">{m.pendentes}</td><td className="n">{pts(m.emJogo)}</td>
            <td className="n" onClick={(e) => e.stopPropagation()}><button className="b" disabled={!m.pendentes} onClick={() => erradas(m.id)}>Refazer erradas</button></td></tr>
          {aberta === m.id && m.assuntos.map((x) => <tr key={x.assunto} className="sub">
            <td>{x.assunto}</td><td /><td className="n">{x.tentativas}</td><td className="n c-ok">{x.certas}</td><td className="n c-err">{x.erradas}</td><td><Barrinha c={x} /></td>
            <td className="n" title={`${x.vistas} de ${x.banco}`}>{x.vistas}/{x.banco}</td><td className="n">{x.pendentes}</td><td className="n">{pts(x.emJogo)}</td>
            <td className="n"><button className="b fant" onClick={() => iniciar(() => l.treinar(m.id, x.assunto))}>Treinar</button></td></tr>)}
        </Fragment>)}</tbody></table></div>
    </section>

    <section className="bloco" id="recorrentes">
      <div className="row entre"><div><h2>Erros recorrentes</h2><p className="mut sm" style={{ margin: '2px 0 0' }}>Questões que você errou duas vezes ou mais {periodo}; primeiro as que ainda estão erradas.</p></div>
        <button className="b p" disabled={!d.recorrentes.length} onClick={() => iniciar(() => l.criar('Erros recorrentes', d.recorrentes.map((r) => r.q), { tipo: 'revisao', modo: 'estudo' }))}>Refazer estas {d.recorrentes.length || ''}</button></div>
      {d.recorrentes.length ? d.recorrentes.map((r) => <div key={r.q.id} className="item"><span><span className="mut sm">{MATERIA[r.q.m].nome} · {r.q.tm}</span><br /><span className="trecho">{r.q.e}</span></span>
        <span className="sm num" style={{ textAlign: 'right' }}><b>{r.erros}×</b> errada<br /><span className="mut">{r.ultima ? 'acertou na última' : 'ainda errada'}</span></span></div>)
        : <p className="mut" style={{ marginTop: 12 }}>Nenhuma questão errada mais de uma vez {periodo}.</p>}
    </section>
  </>;
}

/** Percentual com mini barra e o corte de 50% marcado. */
function Barrinha({ c }: { c: Contagem }) {
  if (!c.tentativas) return <span className="mut">–</span>;
  const v = c.certas / c.tentativas;
  return <span className="barrinha"><span className="trilho"><i style={{ width: `${v * 100}%`, background: v < 0.5 ? 'var(--g-err)' : undefined }} /><u /></span><b className="num">{Math.round(v * 100)}%</b></span>;
}
