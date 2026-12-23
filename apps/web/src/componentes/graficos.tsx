'use client';
import { corrigir, dataDoDia, diaDe, porcento, type PorMateria, type Simulado } from '@meuestudo/core';
import { useEffect, useRef, useState } from 'react';
import { useLoja } from '@/cliente/loja';

export function CartaoProvavel({ ms, aoTreinar }: { ms: PorMateria[]; aoTreinar: (m: PorMateria) => void }) {
  const linha = (m: PorMateria) => { const f = m.temDados ? Math.round(m.acerto * m.questoes) : 0; return <button key={m.id} className="mat" onClick={() => aoTreinar(m)} title={`${m.certas} certas em ${m.respondidas} respondidas`}><b>{m.nome}</b><span className="bolhas" aria-hidden>{Array.from({ length: m.questoes }, (_, i) => <i key={i} className={i < f ? 'f' : ''} />)}</span><em>{porcento(m.certas, m.respondidas)}</em></button>; };
  return <section className="cartao"><h2>Seu cartão de respostas provável</h2><p className="mut sm">Cada bolha é uma questão da prova; as azuis são as que você acertaria hoje. Toque na matéria para treinar.</p><h3>Manhã, peso 1</h3>{ms.filter((m) => m.peso === 1).map(linha)}<h3>Tarde, peso 2</h3>{ms.filter((m) => m.peso === 2).map(linha)}</section>;
}
export function Evolucao({ simulados }: { simulados: Simulado[] }) {
  const loja = useLoja(), ref = useRef<HTMLDivElement>(null), [W, setW] = useState(0);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new ResizeObserver(() => setW(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []);
  const ss = simulados.filter((s) => s.qs.length >= 10 && !['relampago', 'revisao'].includes(s.tipo)).slice(0, 15).reverse().map((s) => ({ s, r: corrigir(s, loja.questao) })).filter((x) => x.r.n);
  const H = 210, x = (i: number) => (ss.length < 2 ? W / 2 : 34 + (i * (W - 60)) / (ss.length - 1)), y = (v: number) => H - 24 - (v * (H - 44)) / 100, p = ss.map(({ r }, i) => [x(i), y((r.ok / r.n) * 100)] as const), u = p.at(-1), ur = ss.at(-1)?.r;
  return <div ref={ref}>{!ss.length ? <p className="mut" style={{ marginTop: 10 }}>Conclua um simulado de 10 ou mais questões para ver a curva.</p> : W > 0 && <svg className="g" height={H} role="img" aria-label={`Percentual de acerto por simulado: ${ss.map(({ r }) => porcento(r.ok, r.n)).join(', ')}`}>
    {[0, 50, 100].map((v) => <g key={v}><line x1={34} x2={W} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray={v === 50 ? '5 4' : undefined} /><text x={0} y={y(v) + 4}>{v}%</text></g>)}
    <defs><linearGradient id="evo-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--pen)" stopOpacity={0.18} /><stop offset="1" stopColor="var(--pen)" stopOpacity={0} /></linearGradient></defs>
    {p.length > 1 && <polygon fill="url(#evo-area)" points={`${p[0]![0]},${H - 24} ${p.map((q) => q.join()).join(' ')} ${p.at(-1)![0]},${H - 24}`} />}
    <polyline fill="none" strokeLinejoin="round" strokeLinecap="round" stroke="var(--pen)" strokeWidth={2} points={p.map((q) => q.join()).join(' ')} />
    {p.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={5} fill="var(--pen)" stroke="var(--bg)" strokeWidth={2}><title>{`${ss[i]!.s.nome}: ${ss[i]!.r.ok} de ${ss[i]!.r.n}, ${new Date(ss[i]!.s.concluidoEm!).toLocaleDateString('pt-BR')}`}</title></circle>)}
    {u && ur && <text x={u[0]} y={u[1] - 12} textAnchor={ss.length > 1 ? 'end' : 'middle'} style={{ fill: 'var(--ink)', fontWeight: 700 }}>{porcento(ur.ok, ur.n)}</text>}</svg>}</div>;
}
export function Calendario({ dias, meta }: { dias: Map<number, number>; meta: number }) {
  const hoje = diaDe(Date.now()), ini = hoje - 77 - new Date().getDay();
  return <div className="cal">{Array.from({ length: hoje - ini + 1 }, (_, i) => { const n = dias.get(ini + i) ?? 0; return <i key={i} title={`${dataDoDia(ini + i).toLocaleDateString('pt-BR')}: ${n} questões`} style={n ? { background: `color-mix(in oklab, var(--pen) ${Math.max(18, Math.min(100, (n / meta) * 100))}%, var(--tint))` } : undefined} />; })}</div>;
}
