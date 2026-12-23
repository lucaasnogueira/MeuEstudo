'use client';
import { CARACTERES_POR_LINHA, contarLinhas, CRITERIOS, DISCURSIVA, relogio, situacaoLinhas, type Correcao, type Criterio, type Discursiva } from '@meuestudo/core';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { usePerguntar } from '@/cliente/iniciar';
import { api, useLoja } from '@/cliente/loja';

const CORTE = DISCURSIVA.pontos * DISCURSIVA.corte;
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Folha pautada: fonte monoespaçada com largura de exatamente CARACTERES_POR_LINHA, então o que se vê é o que se conta. */
function Folha({ texto, mudar, so }: { texto: string; mudar?: (t: string) => void; so?: boolean }) {
  const n = contarLinhas(texto), total = Math.max(DISCURSIVA.linhasMax + 2, n + 3);
  return <div className="pauta-caixa"><div className="pauta" style={{ ['--linhas' as string]: total, ['--cpl' as string]: CARACTERES_POR_LINHA }}>
    <ol aria-hidden>{Array.from({ length: total }, (_, i) => <li key={i} className={i + 1 === DISCURSIVA.linhasMin ? 'min' : i + 1 === DISCURSIVA.linhasMax ? 'max' : i + 1 > DISCURSIVA.linhasMax ? 'fora' : ''}>{i + 1}</li>)}</ol>
    <textarea aria-label="Sua resposta" value={texto} readOnly={so} spellCheck onChange={(e) => mudar?.(e.target.value)} placeholder={so ? '' : 'Escreva sua resposta. Cada linha da pauta tem o tamanho de uma linha manuscrita média.'} />
  </div></div>;
}

function Linhas({ n }: { n: number }) {
  const s = situacaoLinhas(n);
  return <span className={`linhas ${s}`}><b className="num">{n}</b> de {DISCURSIVA.linhasMin} a {DISCURSIVA.linhasMax} linhas{s === 'curta' ? ` · faltam ${DISCURSIVA.linhasMin - n}` : s === 'longa' ? ` · ${n - DISCURSIVA.linhasMax} além da folha, não serão corrigidas` : ' · dentro do limite'}</span>;
}

function Escrever({ d }: { d: Discursiva }) {
  const l = useLoja(), perguntar = usePerguntar(), router = useRouter(), [texto, setTexto] = useState(d.texto), [seg, setSeg] = useState(d.segundos), ref = useRef({ texto, seg });
  ref.current = { texto, seg };
  useEffect(() => { const t = setInterval(() => setSeg((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setTimeout(() => l.escreverDiscursiva(d.id, texto, ref.current.seg), 800); return () => clearTimeout(t); }, [texto, d.id, l]);
  useEffect(() => () => l.escreverDiscursiva(d.id, ref.current.texto, ref.current.seg), [d.id, l]);
  const n = contarLinhas(texto), passou = seg > DISCURSIVA.minutosSugeridos * 60;
  const entregar = () => { l.escreverDiscursiva(d.id, texto, seg); l.entregarDiscursiva(d.id, seg); };
  return <>
    <div className="barra"><div><span className="sobre">Discursiva · {d.assunto}</span><span className={`tempo ${passou ? 'alerta' : ''}`}>{relogio(seg)}</span><span className="mut sm"> · sugestão: {DISCURSIVA.minutosSugeridos} min</span></div>
      <div className="row"><button className="b fant" onClick={() => perguntar({ titulo: 'Descartar este treino?', texto: 'O texto escrito será apagado.', sim: 'Descartar', acao: () => { l.descartarDiscursiva(d.id); router.push('/discursiva'); } })}>Descartar</button>
        <button className="b p" disabled={!texto.trim()} onClick={() => n < DISCURSIVA.linhasMin || n > DISCURSIVA.linhasMax ? perguntar({ titulo: 'Entregar fora do limite de linhas?', texto: n < DISCURSIVA.linhasMin ? `Você escreveu ${n} linhas; o edital pede no mínimo ${DISCURSIVA.linhasMin}. A resposta tende a ficar incompleta.` : `Você escreveu ${n} linhas; o que passar da ${DISCURSIVA.linhasMax}ª não será corrigido.`, sim: 'Entregar assim', acao: entregar }) : entregar()}>Entregar e corrigir</button></div></div>
    <section className="bloco enunciado"><h2>Enunciado</h2>{d.tema.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</section>
    <div className="row entre" style={{ margin: '18px 0 8px' }}><Linhas n={n} /><span className="mut sm">Na prova é à mão, de caneta, sem consulta. Treine também no papel.</span></div>
    <Folha texto={texto} mudar={setTexto} />
  </>;
}

function Nota({ c }: { c: Correcao }) {
  const passa = c.nota >= CORTE;
  return <section className="cartao-nota"><div className={`nota ${passa ? '' : 'baixa'}`}>{fmt(c.nota)}<small> de 30</small></div>
    <p className={`veredito ${passa ? 'passa' : 'nao'}`}>{passa ? '✓ Acima do mínimo de 15 pontos' : '✕ Abaixo do mínimo de 15 pontos: eliminaria'}</p>
    {(Object.keys(CRITERIOS) as Criterio[]).map((k) => { const v = c[k], m = CRITERIOS[k].maximo; return <div key={k} className="criterio"><div className="row entre"><b>{CRITERIOS[k].nome}</b><span className="num"><b>{fmt(v.nota)}</b> / {m}</span></div><div className="trilho"><i style={{ width: `${(v.nota / m) * 100}%`, background: v.nota < m / 2 ? 'var(--g-err)' : undefined }} /><u /></div><p className="sm">{v.comentario}</p></div>; })}
    <p className="mut sm">Estimativa da IA com os critérios do edital (item 9.7.8). A divisão em 18 + 6 + 6 pontos é nossa; o espelho oficial da FGV só sai com o resultado.</p></section>;
}

const Lista = ({ t, xs, cls }: { t: string; xs: string[]; cls?: string }) => xs.length ? <section className={`bloco lista-c ${cls ?? ''}`}><h2>{t}</h2><ul>{xs.map((x, i) => <li key={i}>{x}</li>)}</ul></section> : null;

function Corrigir({ d }: { d: Discursiva }) {
  const l = useLoja(), router = useRouter(), perguntar = usePerguntar(), [estado, setEstado] = useState<'' | 'corrigindo'>(''), [erro, setErro] = useState(''), pedido = useRef(false);
  async function corrigir() {
    if (pedido.current) return; pedido.current = true; setEstado('corrigindo'); setErro('');
    try { l.corrigirDiscursiva(d.id, await api<Correcao>('/api/ia/discursiva/corrigir', { tema: d.tema, texto: d.texto })); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível corrigir agora.'); }
    setEstado(''); pedido.current = false;
  }
  useEffect(() => { if (!d.correcao) void corrigir(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const c = d.correcao, n = contarLinhas(d.texto);
  return <>
    <div className="cab"><div><span className="sobre">Discursiva · {d.assunto}</span><h1>{c ? 'Correção' : 'Corrigindo'}</h1><p>{new Date(d.entregueEm!).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })} · {n} linhas · {relogio(d.segundos)}</p></div>
      <div className="row"><Link className="b" href="/discursiva">Todos os treinos</Link><button className="b" onClick={() => perguntar({ titulo: 'Reescrever esta resposta?', texto: 'O texto volta para edição e a correção atual é apagada.', sim: 'Reescrever', acao: () => l.reabrirDiscursiva(d.id) })}>Reescrever</button></div></div>
    {!c && <section className="bloco">{estado === 'corrigindo' ? <><div className="girando" aria-hidden><i /><i /><i /><i /><i /></div><p role="status">A IA está montando o espelho e corrigindo. Costuma levar de 30 segundos a 2 minutos.</p></> : <><p className="erro-c" role="alert">{erro || 'Ainda sem correção.'}</p><button className="b p" onClick={corrigir}>Corrigir agora</button></>}</section>}
    {c && <div className="dois-c">
      <div><Nota c={c} /><Lista t="O que você acertou" xs={c.pontosFortes} cls="bom" /><Lista t="O que faltou" xs={c.faltou} cls="falta" /><Lista t="Erros jurídicos" xs={c.errosJuridicos} cls="ruim" /><Lista t="Dispositivos que deveriam aparecer" xs={c.dispositivos} /></div>
      <div><Lista t="Espelho: o que a resposta completa aborda" xs={c.espelho} />
        <section className="bloco"><h2>Enunciado</h2>{d.tema.split('\n').filter(Boolean).map((p, i) => <p key={i} className="sm">{p}</p>)}</section>
        <details className="bloco" open><summary><b>Sua resposta</b> · <Linhas n={n} /></summary><Folha texto={d.texto} so /></details>
        <details className="bloco"><summary><b>Resposta modelo</b></summary>{c.modelo.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</details>
        <div className="row" style={{ marginTop: 16 }}><button className="b p" onClick={() => router.push('/discursiva')}>Novo treino</button></div></div>
    </div>}
  </>;
}

export default function Pagina() {
  const { id } = useParams<{ id: string }>(), l = useLoja(), d = l.discursivas.get(id);
  if (!d || d.descartada) return <><h1>Treino não encontrado</h1><p style={{ marginTop: 12 }}><Link href="/discursiva">Ver os treinos</Link></p></>;
  return d.entregueEm ? <Corrigir key={`${d.id}c`} d={d} /> : <Escrever key={`${d.id}e`} d={d} />;
}
