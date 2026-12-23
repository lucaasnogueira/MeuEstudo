import { dataDoDia, MIN_GRAFICO as MIN, porcento, SIGLA, type Contagem, type LinhaMateria, type Semana } from '@meuestudo/core';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View, type DimensionValue } from 'react-native';
import { F, useCores } from './tema';
import { P } from './ui';

/**
 * Gráficos do painel de desempenho feitos só com View: sem dependência nativa nova.
 * No celular não há passar o mouse: tocar numa marca mostra os números logo abaixo do gráfico.
 */
const curto = (d: number) => dataDoDia(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const pct = (c: Contagem) => (c.tentativas ? c.certas / c.tentativas : 0);
const larg = (v: number): DimensionValue => `${Math.max(0, Math.min(100, v * 100))}%`;

/** Quadro de detalhe que aparece quando algo é tocado. */
function Detalhe({ children }: { children: ReactNode }) {
  const c = useCores();
  if (!children) return <P tam={13} cor={c.sutil} style={{ marginTop: 8 }}>Toque no gráfico para ver os números.</P>;
  return <View style={{ marginTop: 10, padding: 12, borderRadius: 5, backgroundColor: c.bg2, borderWidth: 1, borderColor: c.fio }}>{children}</View>;
}
const useSel = <T,>() => { const [s, setS] = useState<T | null>(null); return [s, (v: T) => setS((x) => (x === v ? null : v))] as const; };

export function Legenda({ itens }: { itens: [string, string][] }) {
  const c = useCores();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 }}>{itens.map(([cor, t]) => <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: cor, borderWidth: cor === c.bg2 ? 1 : 0, borderColor: c.fio }} /><P tam={13} cor={c.mut}>{t}</P></View>)}</View>;
}
export function LegendaCE() { const c = useCores(); return <Legenda itens={[[c.gOk, 'Certas'], [c.gErr, 'Erradas']]} />; }

/** Barra horizontal empilhada genérica: segmentos com 2px de folga entre si. */
function Empilhada({ partes, total, altura = 12 }: { partes: [number, string][]; total: number; altura?: number }) {
  const vis = partes.filter(([v]) => v > 0);
  return <View style={{ flex: 1, flexDirection: 'row', gap: 2, height: altura }}>{vis.map(([v, cor], i) => <View key={i} style={{ width: larg(v / total), backgroundColor: cor, borderTopLeftRadius: i ? 0 : 4, borderBottomLeftRadius: i ? 0 : 4, borderTopRightRadius: i === vis.length - 1 ? 4 : 0, borderBottomRightRadius: i === vis.length - 1 ? 4 : 0 }} />)}</View>;
}

export function BarrasMaterias({ ms }: { ms: LinhaMateria[] }) {
  const c = useCores(), [sel, tocar] = useSel<string>(), max = Math.max(1, ...ms.map((m) => m.tentativas)), m = ms.find((x) => x.id === sel);
  return <View style={{ marginTop: 10 }}>{ms.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.nome}: ${x.certas} certas, ${x.erradas} erradas`} onPress={() => tocar(x.id)}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingHorizontal: 4, borderRadius: 4, backgroundColor: sel === x.id ? c.bg2 : 'transparent' }}>
    <P tam={13.5} style={{ width: 92 }} numberOfLines={1}>{x.nome}</P>
    {x.tentativas ? <View style={{ flex: 1, flexDirection: 'row' }}><View style={{ width: larg(x.tentativas / max) }}><Empilhada total={x.tentativas} partes={[[x.certas, c.gOk], [x.erradas, c.gErr]]} /></View></View> : <P tam={12.5} cor={c.sutil} style={{ flex: 1 }}>sem respostas</P>}
    <P tam={13} style={{ width: 70, textAlign: 'right' }}>{x.tentativas ? `${x.tentativas} · ${porcento(x.certas, x.tentativas)}` : ''}</P>
  </Pressable>)}
    <Detalhe>{m && <P tam={14}><P tam={14} style={{ fontFamily: F.b }}>{m.nome}</P>: {m.certas} certas, {m.erradas} erradas, {porcento(m.certas, m.tentativas)} de acerto</P>}</Detalhe></View>;
}

/** Colunas por semana ou por hora. `partes` de baixo para cima. */
function Colunas<T>({ itens, altura, chave, partes, rotulo, aoTocar, sel, max }: { itens: T[]; altura: number; chave: (t: T, i: number) => string | number; partes: (t: T, i: number) => [number, string][]; rotulo: (t: T, i: number) => string; aoTocar: (i: number) => void; sel: number | null; max: number }) {
  const c = useCores();
  return <View style={{ flexDirection: 'row', gap: 3, marginTop: 10 }}>{itens.map((t, i) => {
    const ps = partes(t, i).filter(([v]) => v > 0);
    return <Pressable key={chave(t, i)} accessibilityRole="button" onPress={() => aoTocar(i)} style={{ flex: 1, alignItems: 'center' }}>
      <View style={{ height: altura, width: '100%', maxWidth: 26, justifyContent: 'flex-end', gap: 2, borderBottomWidth: 1, borderColor: c.fio, backgroundColor: sel === i ? c.bg2 : 'transparent' }}>
        {[...ps].reverse().map(([v, cor], k) => <View key={k} style={{ height: Math.max(2, (v / max) * altura), backgroundColor: cor, borderTopLeftRadius: k ? 0 : 3, borderTopRightRadius: k ? 0 : 3 }} />)}
      </View>
      <P tam={10} cor={c.sutil} numberOfLines={1}>{rotulo(t, i)}</P></Pressable>;
  })}</View>;
}

export function BarrasSemanas({ ss }: { ss: Semana[] }) {
  const c = useCores(), [sel, tocar] = useSel<number>(), max = Math.max(1, ...ss.map((s) => s.tentativas)), s = sel === null ? null : ss[sel];
  if (!ss.some((x) => x.tentativas)) return <P cor={c.mut} style={{ marginTop: 8 }}>Nenhuma resposta nas últimas 12 semanas.</P>;
  return <><Colunas itens={ss} altura={120} max={max} sel={sel} aoTocar={tocar} chave={(x) => x.inicio} rotulo={(x, i) => (i % 3 ? '' : curto(x.inicio))} partes={(x) => [[x.certas, c.gOk], [x.erradas, c.gErr]]} />
    <Detalhe>{s && <P tam={14}><P tam={14} style={{ fontFamily: F.b }}>Semana de {curto(s.inicio)}</P>: {s.tentativas} respostas, {s.certas} certas, {s.erradas} erradas</P>}</Detalhe></>;
}

/** Linha de acerto semanal com o corte de 50%. Segmentos são Views giradas entre os pontos. */
export function LinhaAcerto({ ss }: { ss: Semana[] }) {
  const c = useCores(), [W, setW] = useState(0), [sel, tocar] = useSel<number>(), H = 150, L = 32;
  const x = (i: number) => L + (i * (W - L - 10)) / Math.max(1, ss.length - 1), y = (v: number) => 6 + (1 - v) * (H - 12);
  const pts = ss.map((s, i) => ({ i, s, v: pct(s) })).filter((p) => p.s.tentativas >= MIN), atual = pts.find((p) => p.i === sel);
  if (!pts.length) return <P cor={c.mut} style={{ marginTop: 8 }}>Responda pelo menos {MIN} questões numa semana para ver a curva.</P>;
  return <><View style={{ height: H + 18, marginTop: 10 }} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={`Acerto semanal: ${pts.map((p) => `${curto(p.s.inicio)} ${Math.round(p.v * 100)}%`).join(', ')}`}>
    {W > 0 && <>
      {[0, 0.5, 1].map((v) => <View key={v} style={{ position: 'absolute', left: 0, right: 0, top: y(v) - 8, flexDirection: 'row', alignItems: 'center' }}><P tam={10.5} cor={v === 0.5 ? c.omr : c.sutil} style={{ width: L - 4 }}>{v * 100}%</P><View style={{ flex: 1, height: 0, borderTopWidth: 1, borderColor: v === 0.5 ? c.omr : c.fio, borderStyle: v === 0.5 ? 'dashed' : 'solid' }} /></View>)}
      {pts.slice(1).map((p, k) => { const a = pts[k]!; if (a.i !== p.i - 1) return null; const x1 = x(a.i), y1 = y(a.v), x2 = x(p.i), y2 = y(p.v), len = Math.hypot(x2 - x1, y2 - y1);
        return <View key={p.i} style={{ position: 'absolute', left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1, width: len, height: 2, backgroundColor: c.gOk, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }} />; })}
      {pts.map((p) => <Pressable key={p.i} accessibilityRole="button" accessibilityLabel={`Semana de ${curto(p.s.inicio)}, ${Math.round(p.v * 100)}%`} onPress={() => tocar(p.i)} hitSlop={10} style={{ position: 'absolute', left: x(p.i) - 7, top: y(p.v) - 7, width: 14, height: 14, borderRadius: 7, backgroundColor: c.gOk, borderWidth: 2, borderColor: sel === p.i ? c.ink : c.bg }} />)}
      {ss.map((s, i) => i % 3 ? null : <P key={s.inicio} tam={10} cor={c.sutil} style={{ position: 'absolute', top: H + 2, left: x(i) - 16, width: 32, textAlign: 'center' }}>{curto(s.inicio)}</P>)}
    </>}</View>
    <Detalhe>{atual && <P tam={14}><P tam={14} style={{ fontFamily: F.b }}>Semana de {curto(atual.s.inicio)}</P>: {Math.round(atual.v * 100)}% ({atual.s.certas} de {atual.s.tentativas})</P>}</Detalhe></>;
}

/** Matéria × semana; mais azul = mais acerto. Ponto: menos de 5 respostas. */
export function MapaCalor({ ms, ss }: { ms: LinhaMateria[]; ss: Semana[] }) {
  const c = useCores(), [sel, tocar] = useSel<string>(), linhas = ms.filter((m) => m.semanas.some((x) => x.tentativas));
  if (!linhas.length) return <P cor={c.mut} style={{ marginTop: 8 }}>Sem respostas nas últimas 12 semanas.</P>;
  const [mid, si] = sel ? sel.split(':') : [], m = linhas.find((x) => x.id === mid), cel = m && si !== undefined ? m.semanas[Number(si)] : undefined;
  return <><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}><View style={{ gap: 2 }}>
    <View style={{ flexDirection: 'row', gap: 2 }}><View style={{ width: 40 }} />{ss.map((s, i) => <P key={s.inicio} tam={9.5} cor={c.sutil} style={{ width: 26, textAlign: 'center' }}>{i % 3 ? '' : curto(s.inicio)}</P>)}</View>
    {linhas.map((x) => <View key={x.id} style={{ flexDirection: 'row', gap: 2, alignItems: 'center' }}><P tam={12} style={{ width: 40, fontFamily: F.s }}>{SIGLA[x.id]}</P>{x.semanas.map((k, i) => {
      const v = pct(k), ok = k.tentativas >= MIN, id = `${x.id}:${i}`;
      return <Pressable key={i} disabled={!k.tentativas} accessibilityLabel={k.tentativas ? `${x.nome}, semana de ${curto(ss[i]!.inicio)}: ${porcento(k.certas, k.tentativas)}` : undefined} onPress={() => tocar(id)}
        style={{ width: 26, height: 26, borderRadius: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: !k.tentativas ? c.bg2 : ok ? c.gOk : c.bg2, opacity: ok ? 0.15 + v * 0.85 : 1, borderWidth: sel === id ? 2 : 0, borderColor: c.ink }}>
        {k.tentativas > 0 && !ok ? <P tam={11} cor={c.sutil}>·</P> : null}</Pressable>;
    })}</View>)}
  </View></ScrollView>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}><P tam={12} cor={c.mut}>0%</P>{[0.15, 0.4, 0.65, 1].map((o) => <View key={o} style={{ width: 18, height: 8, borderRadius: 2, backgroundColor: c.gOk, opacity: o }} />)}<P tam={12} cor={c.mut}>100% · ponto = menos de {MIN}</P></View>
    <Detalhe>{m && cel && <P tam={14}><P tam={14} style={{ fontFamily: F.b }}>{m.nome}</P>, semana de {curto(ss[Number(si)]!.inicio)}: {cel.certas} de {cel.tentativas} ({porcento(cel.certas, cel.tentativas)})</P>}</Detalhe></>;
}

/** Acerto (x) contra pontos da matéria na prova (y). Canto superior esquerdo = estudar já. */
export function MatrizPrioridade({ ms, aoTreinar }: { ms: LinhaMateria[]; aoTreinar: (m: LinhaMateria) => void }) {
  const c = useCores(), [W, setW] = useState(0), [sel, tocar] = useSel<string>(), H = 240, L = 28, B = 20, ymax = 50;
  const x = (v: number) => L + v * (W - L - 8), y = (v: number) => 6 + (1 - v / ymax) * (H - B - 6);
  const com = ms.filter((m) => m.tentativas > 0).sort((a, b) => b.tentativas - a.tentativas), sem = ms.filter((m) => !m.tentativas), rmax = Math.max(1, ...com.map((m) => m.tentativas)), m = com.find((k) => k.id === sel);
  return <><View style={{ height: H, marginTop: 10 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>{W > 0 && <>
    <View style={{ position: 'absolute', left: x(0), top: y(ymax), width: x(0.5) - x(0), height: y(22) - y(ymax), backgroundColor: c.badt }} />
    <P tam={12} cor={c.bad} style={{ position: 'absolute', left: x(0) + 6, top: y(ymax) + 2, fontFamily: F.b }}>Estudar já</P>
    {[0, 0.5, 1].map((v) => <View key={v} style={{ position: 'absolute', left: x(v), top: 6, height: H - B - 6, width: 0, borderLeftWidth: 1, borderColor: v === 0.5 ? c.omr : c.fio, borderStyle: v === 0.5 ? 'dashed' : 'solid' }} />)}
    {[0, 0.5, 1].map((v) => <P key={v} tam={10.5} cor={c.sutil} style={{ position: 'absolute', top: H - B + 2, left: x(v) - 16, width: 32, textAlign: 'center' }}>{v * 100}%</P>)}
    {[0, 22, 44].map((v) => <P key={v} tam={10.5} cor={c.sutil} style={{ position: 'absolute', left: 0, top: y(v) - 8, width: L - 6, textAlign: 'right' }}>{v}</P>)}
    {com.map((k) => { const r = 7 + 11 * Math.sqrt(k.tentativas / rmax), cx = x(k.certas / k.tentativas), cy = y(k.questoes * k.peso);
      return <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`${k.nome}: ${porcento(k.certas, k.tentativas)}, vale ${k.questoes * k.peso} pontos`} onPress={() => tocar(k.id)} hitSlop={8} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, alignItems: 'center' }}>
        <View style={{ width: r * 2, height: r * 2, borderRadius: r, borderWidth: 2, borderColor: sel === k.id ? c.ink : c.gOk, backgroundColor: c.gOk + '38' }} />
        <P tam={10.5} style={{ position: 'absolute', top: -15, width: 40, textAlign: 'center', fontFamily: F.b }}>{SIGLA[k.id]}</P></Pressable>; })}
  </>}</View>
    <P tam={12.5} cor={c.mut}>Vertical: pontos na prova (questões × peso). Tamanho: respostas.{sem.length ? ` Sem respostas: ${sem.map((k) => SIGLA[k.id]).join(', ')}.` : ''}</P>
    <Detalhe>{m && <View style={{ gap: 8 }}><P tam={14}><P tam={14} style={{ fontFamily: F.b }}>{m.nome}</P>: {porcento(m.certas, m.tentativas)} em {m.tentativas} respostas, vale {m.questoes * m.peso} pontos</P><Pressable accessibilityRole="button" onPress={() => aoTreinar(m)}><P tam={14} cor={c.pen} style={{ fontFamily: F.b }}>Treinar {m.nome} →</P></Pressable></View>}</Detalhe></>;
}

/** Situação de cada questão do banco, por matéria, em 100%. */
export function DominioBanco({ ms }: { ms: LinhaMateria[] }) {
  const c = useCores(), [sel, tocar] = useSel<string>(), m = ms.find((x) => x.id === sel);
  const seg = [['acertadas', c.gAce, 'Acertadas'], ['emRevisao', c.gRev, 'Em revisão'], ['erradas', c.gErr, 'Erradas'], ['naoVistas', c.bg2, 'Não vistas']] as const;
  return <><Legenda itens={seg.map(([, cor, t]) => [cor, t])} /><View style={{ marginTop: 8 }}>{ms.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.nome}: ${seg.map(([k, , t]) => `${t} ${x.dominio[k]}`).join(', ')}`} onPress={() => tocar(x.id)}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingHorizontal: 4, borderRadius: 4, backgroundColor: sel === x.id ? c.bg2 : 'transparent' }}>
    <P tam={13.5} style={{ width: 92 }} numberOfLines={1}>{x.nome}</P>
    <View style={{ flex: 1, borderRadius: 4, borderWidth: 1, borderColor: c.fio, overflow: 'hidden' }}><Empilhada total={x.banco} partes={seg.map(([k, cor]) => [x.dominio[k], cor])} /></View>
    <P tam={13} style={{ width: 40, textAlign: 'right' }}>{porcento(x.dominio.acertadas, x.banco)}</P></Pressable>)}</View>
    <Detalhe>{m && <View><P tam={14} style={{ fontFamily: F.b }}>{m.nome} · {m.banco} questões</P>{seg.map(([k, cor, t]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: cor, borderWidth: 1, borderColor: c.fio }} /><P tam={13.5}>{t}: {m.dominio[k]} ({porcento(m.dominio[k], m.banco)})</P></View>)}</View>}</Detalhe></>;
}

/** Acerto por hora do dia. */
export function AcertoPorHora({ hs }: { hs: Contagem[] }) {
  const c = useCores(), [sel, tocar] = useSel<number>();
  const validas = hs.map((k, h) => ({ h, k })).filter((x) => x.k.tentativas >= MIN), melhor = [...validas].sort((a, b) => pct(b.k) - pct(a.k))[0], s = sel === null ? null : hs[sel];
  if (!melhor) return <P cor={c.mut} style={{ marginTop: 8 }}>Responda pelo menos {MIN} questões num mesmo horário para comparar.</P>;
  return <><P tam={14} cor={c.mut} style={{ marginTop: 4 }}>Melhor horário: <P tam={14} style={{ fontFamily: F.b }}>{melhor.h}h às {melhor.h + 1}h</P>, {porcento(melhor.k.certas, melhor.k.tentativas)} em {melhor.k.tentativas}.</P>
    <Colunas itens={hs} altura={100} max={1} sel={sel} aoTocar={tocar} chave={(_, h) => h} rotulo={(_, h) => (h % 6 ? '' : `${h}h`)}
      partes={(k, h) => !k.tentativas ? [] : k.tentativas < MIN ? [[0.04, c.fio]] : [[pct(k), h === melhor.h ? c.gOk : c.gRev]]} />
    <Detalhe>{s && s.tentativas > 0 && <P tam={14}><P tam={14} style={{ fontFamily: F.b }}>{sel}h às {sel! + 1}h</P>: {s.certas} de {s.tentativas} ({porcento(s.certas, s.tentativas)}){s.tentativas < MIN ? ', poucas respostas' : ''}</P>}</Detalhe></>;
}
