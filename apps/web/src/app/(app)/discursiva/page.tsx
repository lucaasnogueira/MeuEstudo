'use client';
import { contarLinhas, DISCURSIVA, relogio, TEMAS } from '@meuestudo/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, useLoja } from '@/cliente/loja';

export default function Discursivas() {
  const l = useLoja(), router = useRouter(), ds = l.listaDiscursivas(), [assunto, setAssunto] = useState(''), [gerando, setGerando] = useState(false), [msg, setMsg] = useState('');
  const corrigidas = ds.filter((d) => d.correcao), notas = corrigidas.map((d) => d.correcao!.nota), corte = DISCURSIVA.pontos * DISCURSIVA.corte;
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const comecar = (tema: string, a: string) => router.push(`/discursiva/${l.criarDiscursiva(tema, a).id}`);
  async function gerar() {
    setGerando(true); setMsg('Escrevendo o tema, leva alguns segundos…');
    try { const t = await api<{ assunto: string; tema: string }>('/api/ia/discursiva/tema', { assunto }); comecar(t.tema, t.assunto); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Não foi possível gerar agora.'); setGerando(false); }
  }
  return <>
    <div className="cab"><div><span className="sobre">Estudo</span><h1>Discursiva</h1><p>1 questão de Direito Tributário e Previdenciário, 30 pontos, entre 20 e 30 linhas. Abaixo de 15 pontos elimina.</p></div></div>

    <div className="kpis">
      <div><b>{ds.length}</b>treinos</div>
      <div><b>{media === null ? '–' : media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b>nota média de 30</div>
      <div><b>{notas.length ? Math.max(...notas).toLocaleString('pt-BR') : '–'}</b>melhor nota</div>
      <div><b>{notas.length ? `${notas.filter((n) => n >= corte).length} de ${notas.length}` : '–'}</b>acima do corte (15)</div>
    </div>

    <div className="dois">
      <section><h2>Tema pronto</h2><p className="mut sm" style={{ marginTop: 4 }}>Funciona sem IA para escrever; a correção usa a IA.</p>
        {TEMAS.map((t) => <div key={t.assunto} className="item"><span><b>{t.assunto}</b><br /><span className="mut sm trecho">{t.tema.split('\n')[0]}</span></span><button className="b" onClick={() => comecar(t.tema, t.assunto)}>Escrever</button></div>)}
      </section>
      <section><h2>Tema inédito com IA</h2><p className="mut sm" style={{ marginTop: 4 }}>A IA escreve um caso prático no estilo FGV. Deixe em branco para um assunto variado.</p>
        <div className="row" style={{ marginTop: 12 }}><input type="text" placeholder="Ex.: responsabilidade de terceiros" value={assunto} maxLength={160} onChange={(e) => setAssunto(e.target.value)} style={{ flex: 1 }} /><button className="b p" disabled={gerando} onClick={gerar}>Gerar tema</button></div>
        <p className="mut sm" role="status" style={{ marginTop: 8 }}>{msg}</p>
        <h2 style={{ marginTop: 24 }}>Seus treinos</h2>
        {ds.length ? ds.map((d) => { const n = contarLinhas(d.texto); return <div key={d.id} className="item"><span><b>{d.assunto || 'Tema'}</b><br /><span className="mut sm">{new Date(d.criadoEm).toLocaleDateString('pt-BR')} · {n} linhas · {relogio(d.segundos)}{!d.entregueEm ? ' · rascunho' : !d.correcao ? ' · aguardando correção' : ''}</span></span>
          <span className="row">{d.correcao && <b className={`num nota-d ${d.correcao.nota >= corte ? 'passa' : 'nao'}`}>{d.correcao.nota.toLocaleString('pt-BR')}<small>/30</small></b>}<Link className="b" href={`/discursiva/${d.id}`}>{d.entregueEm ? 'Ver' : 'Continuar'}</Link></span></div>; })
          : <p className="mut" style={{ marginTop: 10 }}>Escolha um tema para começar. Treine pelo menos uma por semana até a prova.</p>}
      </section>
    </div>
  </>;
}
