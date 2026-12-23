'use client';
import { candidatas, FONTES_PADRAO, IDS_MATERIAS, MATERIA, MATERIAS, ORIGENS, provaOficial, type MateriaId, type Modo, type Origem, type Predefinido, type Situacao } from '@meuestudo/core';
import { useState } from 'react';
import { useIniciar } from '@/cliente/iniciar';
import { api, useLoja } from '@/cliente/loja';

function Escolha<T extends string | number>({ nome, titulo, valor, itens, mudar }: { nome: string; titulo: string; valor: T; itens: (readonly [T, string])[]; mudar: (v: T) => void }) {
  return <fieldset><legend>{titulo}</legend><div className="fichas">{itens.map(([v, t]) => <label key={v}><input type="radio" name={nome} checked={valor === v} onChange={() => mudar(v)} />{t}</label>)}</div></fieldset>;
}
const troca = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);

export default function Simular() {
  const l = useLoja(), iniciar = useIniciar();
  const [ms, setMs] = useState<MateriaId[]>([]), [assunto, setAssunto] = useState(''), [n, setN] = useState(20), [situacao, setSit] = useState<Situacao>(''), [fontes, setFontes] = useState<Origem[]>(FONTES_PADRAO), [modo, setModo] = useState<Modo>('prova');
  const [gm, setGm] = useState<MateriaId>('leg'), [ga, setGa] = useState(''), [gs, setGs] = useState(''), [gerando, setGerando] = useState(false);
  const f = { fontes, situacao, assunto: ms.length === 1 ? assunto : '' }, ctx = l.contexto(), disp = ms.reduce((s, m) => s + candidatas(ctx, m, f).length, 0), of = (t: 'm' | 't') => provaOficial(l.questoes.values(), t).length;
  const pre: [Predefinido, string, string][] = [['completa', 'Prova completa', '140 questões na proporção do edital, até 8 horas, com pesos e cortes'], ['basicos', 'Manhã: básicos', '60 questões de peso 1, 4 horas'], ['especificos', 'Tarde: específicos', '80 questões de peso 2, 4 horas'], ['oficial-m', 'Oficial 2022, manhã', `${of('m')} questões da FGV, sem a anulada`], ['oficial-t', 'Oficial 2022, tarde', `${of('t')} questões da FGV, sem as anuladas`], ['relampago', 'Certo ou errado', '30 afirmações rápidas, com correção na hora']];
  async function gerar() {
    setGerando(true); setGs('Escrevendo as questões, pode levar um minuto…');
    try { const { ids } = await api<{ ids: string[] }>('/api/ia/gerar', { materia: gm, assunto: ga }); await l.sincronizar(); setGs(''); iniciar(() => l.criar(`Inéditas: ${MATERIA[gm].nome}`, ids.flatMap((i) => l.questao(i) ?? []), { tipo: 'materia', modo: 'estudo' })); }
    catch (e) { setGs(e instanceof Error ? e.message : 'Não foi possível gerar agora.'); }
    setGerando(false);
  }
  return <><div className="cab"><div><span className="sobre">Estudo</span><h1>Novo simulado</h1><p>Comece por um modelo pronto ou monte o seu.</p></div></div><div className="pre">{pre.map(([k, t, d]) => <button key={k} onClick={() => iniciar(() => l.predefinido(k))}><b>{t}{k === 'completa' && <span className="etiqueta">Recomendado</span>}</b><span className="mut sm">{d}</span></button>)}</div>
    <section className="bloco"><h2>Monte o seu</h2><p>Escolha matérias, quantidade e tipo de correção.</p><form onSubmit={(e) => { e.preventDefault(); iniciar(() => l.montar(ms, n, modo, f)); }}>
      <fieldset><legend>Matérias</legend><div className="fichas"><label><input type="checkbox" checked={ms.length === IDS_MATERIAS.length} onChange={(e) => setMs(e.target.checked ? IDS_MATERIAS : [])} />Todas</label>{MATERIAS.map((m) => <label key={m.id}><input type="checkbox" checked={ms.includes(m.id)} onChange={() => { setMs(troca(ms, m.id)); setAssunto(''); }} />{m.nome}</label>)}</div></fieldset>
      {ms.length === 1 && <fieldset><legend>Assunto</legend><select aria-label="Assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)}><option value="">Todos os assuntos</option>{l.assuntos(ms[0]!).map((a) => <option key={a.nome} value={a.nome}>{a.nome} ({a.n})</option>)}</select></fieldset>}
      <Escolha nome="n" titulo="Quantidade" valor={n} mudar={setN} itens={[10, 20, 30, 50, 100].map((x) => [x, String(x)] as const)} />
      <Escolha<Situacao> nome="st" titulo="Questões" valor={situacao} mudar={setSit} itens={[['', 'Priorizar não vistas'], ['novas', 'Só não vistas'], ['erradas', 'Só as que errei'], ['favoritas', 'Favoritas']]} />
      <fieldset><legend>Origem</legend><div className="fichas">{(['s', 'c', 'g', 'i', 'p'] as Origem[]).map((o) => <label key={o}><input type="checkbox" checked={fontes.includes(o)} onChange={() => setFontes(troca(fontes, o))} />{ORIGENS[o]}</label>)}</div></fieldset>
      <Escolha<Modo> nome="modo" titulo="Correção" valor={modo} mudar={setModo} itens={[['prova', 'No final, com cronômetro'], ['estudo', 'A cada questão']]} />
      <div className="row"><button className="b p" disabled={!disp}>Começar</button><span className="mut">{ms.length ? `${disp.toLocaleString('pt-BR')} questões disponíveis` : 'Escolha ao menos uma matéria'}</span></div></form></section>
    <section className="bloco" style={{ marginTop: 20 }}><h2>Gerar questões inéditas</h2><p>O Claude escreve questões no estilo FGV e elas entram no seu banco. Confira a base legal: texto gerado pode conter erro.</p><div className="row"><select aria-label="Matéria" value={gm} onChange={(e) => { setGm(e.target.value as MateriaId); setGa(''); }}>{MATERIAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select><select aria-label="Assunto" value={ga} onChange={(e) => setGa(e.target.value)}><option value="">Todos os assuntos</option>{l.assuntos(gm).map((a) => <option key={a.nome}>{a.nome}</option>)}</select><button className="b" disabled={gerando} onClick={gerar}>Gerar 5 questões</button><span className="mut" role="status">{gs}</span></div></section></>;
}
