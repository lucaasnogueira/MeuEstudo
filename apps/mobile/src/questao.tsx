import { blocos, letra, MATERIA, ORIGENS, type Questao } from '@meuestudo/core';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useLoja } from './loja';
import { apiTexto } from './sessao';
import { F, useCores } from './tema';
import { Botao, Caixa, P } from './ui';

export function Texto({ children, tam }: { children: string; tam?: number }) {
  const c = useCores();
  return <View>{blocos(children).map((b, i) => b.tipo === 'p' ? <P key={i} tam={tam} selectable style={{ marginBottom: 9 }}>{b.texto}</P>
    : b.tipo === 'codigo' ? <ScrollView key={i} horizontal style={{ backgroundColor: c.tint, borderRadius: 6, marginBottom: 12 }}><Text selectable style={{ padding: 12, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 14, lineHeight: 21, color: c.ink }}>{b.texto}</Text></ScrollView>
    : <ScrollView key={i} horizontal style={{ marginBottom: 12 }}><View style={{ flexDirection: 'row', borderTopWidth: 1, borderLeftWidth: 1, borderColor: c.line }}>{Array.from({ length: Math.max(...b.linhas.map((l) => l.length)) }, (_, k) => <View key={k}>{b.linhas.map((l, j) => <View key={j} style={{ borderRightWidth: 1, borderBottomWidth: 1, borderColor: c.line, paddingHorizontal: 9, height: 32, justifyContent: 'center' }}><P tam={15} numberOfLines={1}>{l[k] ?? ''}</P></View>)}</View>)}</View></ScrollView>)}</View>;
}
export function Alternativas({ q, marcada, corrigida, riscadas = [], aoMarcar, aoRiscar }: { q: Questao; marcada?: number; corrigida: boolean; riscadas?: number[]; aoMarcar?: (i: number) => void; aoRiscar?: (i: number) => void }) {
  const c = useCores();
  return <View style={{ gap: 4 }}>{q.a.map((a, i) => {
    const certa = corrigida && i === q.g, errada = corrigida && marcada === i && i !== q.g, sel = marcada === i, tinta = certa ? c.ok : errada ? c.bad : sel ? c.pen : null, risc = riscadas.includes(i) && !corrigida;
    return <Pressable key={i} accessibilityRole="radio" accessibilityState={{ checked: sel, disabled: corrigida }} accessibilityHint={aoRiscar ? 'Toque longo para riscar' : undefined} disabled={corrigida} onPress={() => aoMarcar?.(i)} onLongPress={() => aoRiscar?.(i)} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 10, borderRadius: 8, minHeight: 50, backgroundColor: certa ? c.okt : errada ? c.badt : pressed ? c.tint : 'transparent' })}>
      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.6, borderColor: tinta ?? c.omr, backgroundColor: tinta ?? 'transparent', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.b, fontSize: 15, color: tinta ? (certa || errada ? '#fff' : c.on) : c.omr }}>{letra(q, i)}</Text></View>
      <P style={[{ flex: 1, paddingTop: 2 }, risc && { textDecorationLine: 'line-through' }]} cor={risc ? c.mut : c.ink}>{a}{certa ? <Text style={{ fontFamily: F.b }}> (gabarito)</Text> : null}</P></Pressable>;
  })}</View>;
}
export function Comentario({ q }: { q: Questao }) {
  const c = useCores(), l = useLoja(), [ex, setEx] = useState(''), [indo, setIndo] = useState(false);
  const explicar = async () => { setIndo(true); setEx('Pensando…'); try { setEx(await apiTexto('/api/ia/explicar', q)); } catch (e) { setEx(e instanceof Error && e.name !== 'TypeError' ? e.message : 'Sem conexão para explicar agora.'); } setIndo(false); };
  return <View style={{ gap: 10, marginTop: 16 }}><Caixa cor={c.bg2}><P cor={c.omr} style={{ fontFamily: F.b }}>{q.tm}</P><Texto tam={16}>{q.c || 'Sem comentário.'}</Texto><P tam={14} cor={c.mut}>Origem: {ORIGENS[q.o]}{q.o === 'i' ? '. Confira a base legal.' : ''}{l.foiAlterada(q.id) ? '. Corrigida por você.' : ''}</P></Caixa>
    <Botao titulo="Explicar cada alternativa" desligado={indo} aoTocar={() => void explicar()} /><Botao titulo={l.pref.sinalizadas.includes(q.id) ? 'Devolver ao sorteio' : 'Sinalizar erro'} aoTocar={() => l.sinalizar(q.id)} />{ex ? <Caixa cor={c.bg2}><P tam={16} selectable>{ex}</P></Caixa> : null}</View>;
}
export function Corrigida({ q, marcada, numero }: { q: Questao; marcada?: number; numero: number }) {
  const c = useCores(), [base, setBase] = useState(false);
  return <View style={{ borderBottomWidth: 1, borderColor: c.line, paddingVertical: 18 }}><P tam={14} cor={c.omr} style={{ fontFamily: F.b }}>Questão {numero}, {MATERIA[q.m].nome}{marcada === undefined ? ', em branco' : ''}</P>
    {q.t ? <><Botao titulo={base ? 'Esconder texto-base' : 'Ver texto-base'} aoTocar={() => setBase(!base)} estilo={{ marginVertical: 8 }} />{base ? <Caixa cor={c.tint} estilo={{ marginBottom: 10 }}><Texto>{q.t}</Texto></Caixa> : null}</> : null}<Texto>{q.e}</Texto><Alternativas q={q} marcada={marcada} corrigida /><Comentario q={q} /></View>;
}
