import { MATERIA, relogio } from '@meuestudo/core';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, AppState, FlatList, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoja } from '@/loja';
import { Alternativas, Comentario, Texto } from '@/questao';
import { F, useCores } from '@/tema';
import { Botao, Caixa, H, P } from '@/ui';

export default function Prova() {
  useKeepAwake();
  const c = useCores(), l = useLoja(), router = useRouter(), s = l.emAndamento(), id = s?.id, [seg, setSeg] = useState(s?.segundos ?? 0), rel = useRef(seg), [grade, setGrade] = useState(false), rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const finalizar = useCallback(() => { if (!id) return; setGrade(false); l.finalizar(id, rel.current); router.replace(`/resultado/${id}`); }, [id, l, router]);
  useEffect(() => {
    if (!id) return;
    const lim = (l.simulados.get(id)?.limite ?? 0) * 60; rel.current = l.simulados.get(id)?.segundos ?? 0; setSeg(rel.current);
    const t = setInterval(() => { if (AppState.currentState !== 'active') return; rel.current++; setSeg(rel.current); if (rel.current % 15 === 0) l.salvarTempo(id, rel.current); if (lim && rel.current >= lim) { clearInterval(t); finalizar(); } }, 1000);
    const a = AppState.addEventListener('change', () => l.salvarTempo(id, rel.current));
    return () => { clearInterval(t); a.remove(); l.salvarTempo(id, rel.current); };
  }, [id, l, finalizar]);
  if (!s) return <View style={{ padding: 18, gap: 14 }}><H>Nenhum simulado em andamento</H><Botao principal titulo="Escolher um simulado" aoTocar={() => router.replace('/simular')} /></View>;
  const q = l.questao(s.qs[s.atual]!), n = Object.keys(s.r).length, falta = s.qs.length - n, resta = s.limite ? s.limite * 60 - seg : seg, marcada = q && s.r[q.id], corrigida = s.modo === 'estudo' && marcada !== undefined, ultima = s.atual === s.qs.length - 1;
  const ir = (i: number) => { l.irPara(s.id, i); setGrade(false); rolagem.current?.scrollTo({ y: 0, animated: false }); };
  const encerrar = () => Alert.alert('Finalizar o simulado?', falta ? `${falta} ${falta === 1 ? 'questão está' : 'questões estão'} em branco e contarão como erro na nota.` : 'Todas as questões foram respondidas.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Finalizar', onPress: finalizar }]);
  const marcar = (i: number) => { if (!q) return; if (s.modo === 'estudo') void Haptics.notificationAsync(i === q.g ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error); else void Haptics.selectionAsync(); l.marcarAlternativa(s.id, q.id, i); };
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}><Stack.Screen options={{ title: `${s.atual + 1} de ${s.qs.length}`, headerRight: () => <Text accessibilityLabel={`Tempo ${relogio(resta)}`} style={{ fontFamily: F.h, fontSize: 21, color: c.topo, fontVariant: ['tabular-nums'], paddingHorizontal: 8 }}>{relogio(resta)}</Text> }} />
    <ScrollView ref={rolagem} contentContainerStyle={{ padding: 18, width: '100%', maxWidth: 760, alignSelf: 'center' }}>{q ? <><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><P tam={15} cor={c.omr} style={{ fontFamily: F.b, flex: 1 }}>{MATERIA[q.m].nome}</P>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => l.favoritar(q.id)}><P tam={15} cor={c.pen}>{l.pref.favoritas.includes(q.id) ? 'Favorita ✓' : 'Favoritar'}</P></Pressable><Pressable accessibilityRole="button" hitSlop={10} onPress={() => l.alternarDuvida(s.id, q.id)} style={{ marginLeft: 18 }}><P tam={15} cor={c.pen}>{s.duvidas.includes(q.id) ? 'Dúvida ✓' : 'Dúvida'}</P></Pressable></View>
      {q.t ? <Caixa cor={c.tint} estilo={{ marginBottom: 14 }}><Texto>{q.t}</Texto></Caixa> : null}<Texto tam={17.5}>{q.e}</Texto><Alternativas q={q} marcada={marcada} corrigida={corrigida} riscadas={s.x[q.id]} aoMarcar={marcar} aoRiscar={(i) => l.riscar(s.id, q.id, i)} />{!corrigida && q.a.length > 2 ? <P tam={14} cor={c.mut} style={{ marginTop: 10 }}>Toque longo risca a alternativa.</P> : null}{corrigida ? <Comentario key={q.id} q={q} /> : null}</> : <P>Esta questão não existe mais no banco. Siga para a próxima.</P>}</ScrollView>
    <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderColor: c.line }}><Botao titulo="Anterior" desligado={!s.atual} aoTocar={() => ir(s.atual - 1)} estilo={{ flex: 1, paddingHorizontal: 6 }} /><Botao titulo={`${n}/${s.qs.length}`} aoTocar={() => setGrade(true)} estilo={{ flex: 1, paddingHorizontal: 6 }} /><Botao principal titulo={ultima ? 'Finalizar' : 'Próxima'} aoTocar={() => (ultima ? encerrar() : ir(s.atual + 1))} estilo={{ flex: 1, paddingHorizontal: 6 }} /></View>
    <Modal visible={grade} animationType="slide" onRequestClose={() => setGrade(false)}><SafeAreaView style={{ flex: 1, backgroundColor: c.bg, padding: 18 }}><H>{s.nome}</H><P cor={c.mut} style={{ marginBottom: 14 }}>{n} de {s.qs.length} respondidas. O traço marca as dúvidas.</P>
      <FlatList data={s.qs} numColumns={6} keyExtractor={(x) => x} columnWrapperStyle={{ gap: 8, marginBottom: 8 }} renderItem={({ item, index }) => { const r = s.r[item], v = l.questao(item), cor = r === undefined ? null : s.modo === 'estudo' ? (r === v?.g ? c.ok : c.bad) : c.pen; return <Pressable accessibilityRole="button" accessibilityLabel={`Questão ${index + 1}${r !== undefined ? ', respondida' : ''}`} onPress={() => ir(index)} style={{ width: 46, height: 46, borderRadius: 23, borderWidth: index === s.atual ? 4 : 1.5, borderColor: index === s.atual ? c.ink : cor ?? c.omr, backgroundColor: cor ?? 'transparent', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.s, fontSize: 15, color: cor ? c.on : c.ink }}>{index + 1}</Text>{s.duvidas.includes(item) ? <View style={{ position: 'absolute', bottom: 7, width: 16, height: 3, backgroundColor: c.omr }} /> : null}</Pressable>; }} />
      <View style={{ gap: 10, paddingTop: 10 }}><Botao principal titulo="Voltar à questão" aoTocar={() => setGrade(false)} /><Botao titulo="Finalizar e corrigir" aoTocar={encerrar} /></View></SafeAreaView></Modal></SafeAreaView>;
}
