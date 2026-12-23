'use client';
import { dataDoDia, MIN_GRAFICO as MIN, porcento, SIGLA, type Contagem, type LinhaMateria, type Semana } from '@meuestudo/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const curto = (d: number) => dataDoDia(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const pct = (c: Contagem) => (c.tentativas ? c.certas / c.tentativas : 0);

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null), [w, setW] = useState(0);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}

/** Dica que segue o ponteiro; os mesmos números estão nas tabelas, para quem não usa mouse. */
export function useDica() {
  const [d, setD] = useState<{ x: number; y: number; c: ReactNode } | null>(null);
  const alvo = (c: ReactNode) => ({ onPointerMove: (e: React.PointerEvent) => setD({ x: e.clientX, y: e.clientY, c }), onPointerLeave: () => setD(null) });
  return { alvo, mostrar: (e: React.PointerEvent, c: ReactNode) => setD({ x: e.clientX, y: e.clientY, c }), esconder: () => setD(null), dica: d && <div className="dica" role="tooltip" style={{ left: Math.min(d.x + 14, innerWidth - 270), top: d.y + 14 }}>{d.c}</div> };
}

export function Legenda({ itens }: { itens: [string, string][] }) {
  return <div className="legenda">{itens.map(([c, t]) => <span key={c}><i className={c} />{t}</span>)}</div>;
}
const CE: [string, string][] = [['ok', 'Certas'], ['err', 'Erradas']];
export const LegendaCE = () => <Legenda itens={CE} />;

export function BarrasMaterias({ ms }: { ms: LinhaMateria[] }) {
  const { alvo, dica } = useDica(), max = Math.max(1, ...ms.map((m) => m.tentativas));
  return <div className="hbarras">{ms.map((m) => <div key={m.id} className="hb" {...alvo(<><b>{m.nome}</b><br />{m.certas} certas · {m.erradas} erradas<br />{porcento(m.certas, m.tentativas)} de acerto</>)}>
    <span className="hb-nome">{m.nome}</span>
    <span className="hb-trilho">{m.tentativas ? <>{m.certas > 0 && <i className="ok" style={{ width: `${(m.certas / max) * 100}%` }} />}{m.erradas > 0 && <i className="err" style={{ width: `${(m.erradas / max) * 100}%` }} />}</> : <em className="mut sm">sem respostas</em>}</span>
    <span className="hb-val num">{m.tentativas ? <>{m.tentativas} <span className="mut">· {porcento(m.certas, m.tentativas)}</span></> : ''}</span>
  </div>)}{dica}</div>;
}

export function BarrasSemanas({ ss }: { ss: Semana[] }) {
  const { alvo, dica } = useDica(), max = Math.max(1, ...ss.map((s) => s.tentativas)), H = 150;
  if (!ss.some((s) => s.tentativas)) return <p className="mut" style={{ marginTop: 10 }}>Nenhuma resposta nas últimas 12 semanas.</p>;
  return <><div className="vbarras">{ss.map((s, i) => <div key={s.inicio} className="vb" {...alvo(<><b>Semana de {curto(s.inicio)}</b><br />{s.tentativas} respostas<br />{s.certas} certas · {s.erradas} erradas</>)}>
    <span className="vb-col" style={{ height: H }}>{s.erradas > 0 && <i className="err" style={{ height: `${(s.erradas / max) * 100}%` }} />}{s.certas > 0 && <i className="ok" style={{ height: `${(s.certas / max) * 100}%` }} />}</span>
    <small>{i % 2 ? '' : curto(s.inicio)}</small>
  </div>)}</div>{dica}</>;
}

/** Percentual de acerto por semana, com o corte de 50% do edital tracejado. */
export function LinhaAcerto({ ss }: { ss: Semana[] }) {
  const [ref, W] = useLargura<HTMLDivElement>(), { mostrar, esconder, dica } = useDica(), [sel, setSel] = useState<number | null>(null);
  const H = 190, L = 34, B = 22, x = (i: number) => L + (i * (W - L - 12)) / Math.max(1, ss.length - 1), y = (v: number) => 8 + (1 - v) * (H - B - 8);
  const pts = ss.map((s, i) => ({ i, s, v: pct(s), ok: s.tentativas >= MIN })).filter((p) => p.ok), ult = pts.at(-1);
  // linha interrompida onde falta dado: cada trecho só liga semanas consecutivas
  const trechos: (typeof pts)[] = [];
  for (const p of pts) { const t = trechos.at(-1); if (t && t.at(-1)!.i === p.i - 1) t.push(p); else trechos.push([p]); }
  return <div ref={ref}>{!pts.length ? <p className="mut" style={{ marginTop: 10 }}>Responda pelo menos {MIN} questões numa semana para ver a curva.</p> : W > 0 && <svg className="g" height={H} role="img" aria-label={`Acerto semanal: ${pts.map((p) => `${curto(p.s.inicio)} ${Math.round(p.v * 100)}%`).join(', ')}`}
    onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.round(((e.clientX - r.left - L) / (W - L - 12)) * (ss.length - 1)), p = pts.find((q) => q.i === i); setSel(p ? i : null); if (p) mostrar(e, <><b>Semana de {curto(p.s.inicio)}</b><br />{Math.round(p.v * 100)}% de acerto<br />{p.s.certas} de {p.s.tentativas}</>); else esconder(); }}
    onPointerLeave={() => { setSel(null); esconder(); }}>
    {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={v === 0.5 ? 'var(--tinta)' : 'var(--line)'} strokeDasharray={v === 0.5 ? '5 4' : undefined} /><text x={0} y={y(v) + 4}>{v * 100}%</text></g>)}
    <text x={W} y={y(0.5) - 6} textAnchor="end" style={{ fill: 'var(--tinta)' }}>corte</text>
    {ss.map((s, i) => i % 2 ? null : <text key={s.inicio} x={x(i)} y={H - 4} textAnchor="middle">{curto(s.inicio)}</text>)}
    {sel !== null && <line x1={x(sel)} x2={x(sel)} y1={8} y2={H - B} stroke="var(--fio-2)" />}
    {trechos.map((t, k) => <polyline key={k} fill="none" stroke="var(--pen)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={t.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} />)}
    {pts.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={sel === p.i ? 6 : 4} fill="var(--pen)" stroke="var(--bg)" strokeWidth={2} />)}
    {ult && <text x={x(ult.i)} y={y(ult.v) - 12} textAnchor={pts.length > 1 ? 'end' : 'middle'} style={{ fill: 'var(--ink)', fontWeight: 700 }}>{Math.round(ult.v * 100)}%</text>}
  </svg>}{dica}</div>;
}

/** Matéria × semana, intensidade do azul = acerto. Célula vazia: sem respostas suficientes. */
export function MapaCalor({ ms, ss }: { ms: LinhaMateria[]; ss: Semana[] }) {
  const { alvo, dica } = useDica();
  const linhas = ms.filter((m) => m.semanas.some((c) => c.tentativas));
  if (!linhas.length) return <p className="mut" style={{ marginTop: 10 }}>Sem respostas nas últimas 12 semanas.</p>;
  return <div className="scroll"><table className="calor"><thead><tr><th />{ss.map((s, i) => <th key={s.inicio} scope="col">{i % 2 ? '' : curto(s.inicio)}</th>)}</tr></thead>
    <tbody>{linhas.map((m) => <tr key={m.id}><th scope="row">{m.nome}</th>{m.semanas.map((c, i) => {
      const v = pct(c), ok = c.tentativas >= MIN;
      return <td key={i} {...(c.tentativas ? alvo(<><b>{m.nome}</b>, semana de {curto(ss[i]!.inicio)}<br />{c.certas} de {c.tentativas} ({porcento(c.certas, c.tentativas)}){!ok && <><br /><span className="mut">poucas respostas</span></>}</>) : {})}>
        {c.tentativas > 0 && <span className={ok ? (v >= 0.7 ? 'forte' : '') : 'pouco'} style={ok ? { background: `color-mix(in oklab, var(--g-ok) ${Math.round(12 + v * 88)}%, var(--papel-2))` } : undefined}>{ok ? Math.round(v * 100) : '·'}</span>}
      </td>;
    })}</tr>)}</tbody></table>
    <div className="escala mut sm"><span>0%</span><i /><span>100% de acerto</span><span style={{ marginLeft: 16 }}>· = menos de {MIN} respostas</span></div>{dica}</div>;
}

/** Onde estudar: acerto (x) contra o valor da matéria na prova (y). Canto superior esquerdo = estudar já. */
export function MatrizPrioridade({ ms, aoEscolher }: { ms: LinhaMateria[]; aoEscolher: (m: LinhaMateria) => void }) {
  const [ref, W] = useLargura<HTMLDivElement>(), { alvo, dica } = useDica();
  const H = 280, L = 40, B = 28, T = 10, R = 16, ymax = 50;
  const x = (v: number) => L + v * (W - L - R), y = (v: number) => T + (1 - v / ymax) * (H - T - B);
  const com = ms.filter((m) => m.tentativas > 0), sem = ms.filter((m) => !m.tentativas), rmax = Math.max(1, ...com.map((m) => m.tentativas));
  return <div ref={ref} className="matriz">{W > 0 && <svg className="g" height={H} role="img" aria-label="Matriz de prioridade: acerto por matéria contra pontos na prova">
    <rect x={x(0)} y={y(ymax)} width={x(0.5) - x(0)} height={y(22) - y(ymax)} fill="var(--badt)" />
    <text x={x(0) + 8} y={y(ymax) + 16} style={{ fill: 'var(--bad)', fontWeight: 600 }}>Estudar já</text>
    <text x={x(1) - 8} y={y(0) - 8} textAnchor="end">Manter</text>
    {[0, 0.25, 0.5, 0.75, 1].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={T} y2={H - B} stroke={v === 0.5 ? 'var(--tinta)' : 'var(--line)'} strokeDasharray={v === 0.5 ? '5 4' : undefined} /><text x={x(v)} y={H - 8} textAnchor="middle">{v * 100}%</text></g>)}
    {[0, 22, 44].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
    {com.sort((a, b) => b.tentativas - a.tentativas).map((m) => {
      const v = m.certas / m.tentativas, r = 6 + 12 * Math.sqrt(m.tentativas / rmax), cx = x(v), cy = y(m.questoes * m.peso);
      return <g key={m.id} className="ponto-m" onClick={() => aoEscolher(m)} {...alvo(<><b>{m.nome}</b><br />{Math.round(v * 100)}% de acerto em {m.tentativas}<br />vale {m.questoes * m.peso} pontos na prova<br /><span className="mut">clique para treinar</span></>)}>
        <circle cx={cx} cy={cy} r={r + 6} fill="transparent" />
        <circle cx={cx} cy={cy} r={r} fill="var(--pen)" fillOpacity={0.22} stroke="var(--pen)" strokeWidth={2} />
        <text x={cx} y={cy - r - 4} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{SIGLA[m.id]}</text>
      </g>;
    })}
  </svg>}
    <p className="mut sm" style={{ margin: '4px 0 0' }}>Eixo vertical: pontos da matéria na prova (questões × peso). Tamanho: respostas no período.{sem.length > 0 && <> Sem respostas: {sem.map((m) => m.nome).join(', ')}.</>}</p>{dica}</div>;
}

/** Situação atual de cada questão do banco, por matéria, em 100%. */
export function DominioBanco({ ms }: { ms: LinhaMateria[] }) {
  const { alvo, dica } = useDica();
  const seg: [keyof LinhaMateria['dominio'], string, string][] = [['acertadas', 'dom-a', 'Acertadas'], ['emRevisao', 'dom-r', 'Em revisão'], ['erradas', 'dom-e', 'Erradas'], ['naoVistas', 'dom-n', 'Não vistas']];
  return <><Legenda itens={seg.map(([, c, t]) => [c, t])} /><div className="hbarras">{ms.map((m) => <div key={m.id} className="hb" {...alvo(<><b>{m.nome}</b> · {m.banco} questões<br />{seg.map(([k, c, t]) => <span key={k} style={{ display: 'block' }}><i className={`mini ${c}`} />{t}: {m.dominio[k]} ({porcento(m.dominio[k], m.banco)})</span>)}</>)}>
    <span className="hb-nome">{m.nome}</span>
    <span className="hb-trilho cheio">{seg.map(([k, c]) => m.dominio[k] > 0 && <i key={k} className={c} style={{ width: `${(m.dominio[k] / m.banco) * 100}%` }} />)}</span>
    <span className="hb-val num">{porcento(m.dominio.acertadas, m.banco)}</span>
  </div>)}</div>{dica}</>;
}

/** Acerto por hora do dia: em que horário você rende mais. */
export function AcertoPorHora({ hs }: { hs: Contagem[] }) {
  const { alvo, dica } = useDica(), H = 130;
  const validas = hs.map((c, h) => ({ h, c })).filter((x) => x.c.tentativas >= MIN), melhor = [...validas].sort((a, b) => pct(b.c) - pct(a.c))[0];
  if (!validas.length) return <p className="mut" style={{ marginTop: 10 }}>Responda pelo menos {MIN} questões num mesmo horário para comparar.</p>;
  return <>{melhor && <p className="mut sm" style={{ margin: '4px 0 0' }}>Seu melhor horário: <b style={{ color: 'var(--ink)' }}>{melhor.h}h às {melhor.h + 1}h</b>, com {porcento(melhor.c.certas, melhor.c.tentativas)} em {melhor.c.tentativas} respostas.</p>}
    <div className="vbarras horas">{hs.map((c, h) => { const ok = c.tentativas >= MIN; return <div key={h} className="vb" {...(c.tentativas ? alvo(<><b>{h}h às {h + 1}h</b><br />{c.certas} de {c.tentativas} ({porcento(c.certas, c.tentativas)}){!ok && <><br /><span className="mut">poucas respostas</span></>}</>) : {})}>
      <span className="vb-col" style={{ height: H }}>{c.tentativas > 0 && <i className={ok ? (h === melhor?.h ? 'ok' : 'ok fraco') : 'pouco'} style={{ height: ok ? `${pct(c) * 100}%` : '4px' }} />}</span>
      <small>{h % 3 ? '' : `${h}h`}</small></div>; })}</div>{dica}</>;
}
