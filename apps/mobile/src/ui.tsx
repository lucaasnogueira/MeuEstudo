import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useLoja } from './loja';
import { F, useCores } from './tema';

type T = TextProps & { cor?: string; tam?: number };
export const P = ({ cor, tam = 16, style, ...r }: T) => { const c = useCores(); return <Text {...r} style={[{ fontFamily: F.t, fontSize: tam, lineHeight: tam * 1.5, color: cor ?? c.ink }, style]} />; };
export const H = ({ cor, tam = 26, style, ...r }: T) => { const c = useCores(); return <Text accessibilityRole="header" {...r} style={[{ fontFamily: F.h, fontSize: tam, lineHeight: tam * 1.1, letterSpacing: -tam * 0.02, color: cor ?? c.ink }, style]} />; };
/** Rótulo de campo: tinta do formulário, sentence case. */
export const Rotulo = ({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) => { const c = useCores(); return <View style={estilo}><Text style={{ fontFamily: F.s, fontSize: 14, color: c.omr }}>{children}</Text></View>; };

export function Botao({ titulo, aoTocar, principal, desligado, perigo, estilo }: { titulo: string; aoTocar: () => void; principal?: boolean; desligado?: boolean; perigo?: boolean; estilo?: StyleProp<ViewStyle> }) {
  const c = useCores(), borda = desligado ? c.fio : principal ? c.pen : perigo ? c.bad : c.ink;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!desligado }} disabled={desligado} onPress={aoTocar}
    style={({ pressed }) => [{ minHeight: 48, paddingHorizontal: 18, borderWidth: 1.5, borderRadius: 5, alignItems: 'center', justifyContent: 'center', borderColor: borda, backgroundColor: desligado ? (principal ? c.fio : c.bg) : principal ? c.pen : pressed ? (perigo ? c.badt : c.bg2) : c.bg, opacity: pressed && principal ? 0.85 : 1 }, estilo]}>
    <Text style={{ fontFamily: F.s, fontSize: 16, color: desligado ? c.sutil : principal ? c.on : perigo ? c.bad : c.ink }}>{titulo}</Text></Pressable>;
}
/** Bolha de cartão-resposta: vazia em tinta vermelha, preenchida a caneta. */
export const Bolha = ({ cheia, tam = 16 }: { cheia: boolean; tam?: number }) => { const c = useCores(); return <View style={{ width: tam, height: tam, borderRadius: tam / 2, borderWidth: 1.5, borderColor: cheia ? c.pen : c.omr, backgroundColor: cheia ? c.pen : 'transparent' }} />; };

export function Fichas<V extends string | number>({ titulo, itens, valores, aoTocar }: { titulo: string; itens: (readonly [V, string])[]; valores: V[]; aoTocar: (v: V) => void }) {
  const c = useCores();
  return <View style={{ marginBottom: 22 }}><Rotulo estilo={{ marginBottom: 10 }}>{titulo}</Rotulo><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{itens.map(([v, t]) => { const s = valores.includes(v); return <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: s }} onPress={() => aoTocar(v)} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 10, paddingRight: 14, borderRadius: 21, borderWidth: 1.5, borderColor: s ? c.pen : c.line, backgroundColor: s ? c.pent : 'transparent' }}><Bolha cheia={s} /><P tam={15}>{t}</P></Pressable>; })}</View></View>;
}
/** Caixa de formulário: fio de tinta, sem sombra. `cor` vira um bloco preenchido (avisos, comentários). */
export const Caixa = ({ children, cor, estilo }: { children: ReactNode; cor?: string; estilo?: StyleProp<ViewStyle> }) => { const c = useCores(); return <View style={[cor ? { backgroundColor: cor, borderRadius: 5, padding: 16 } : { borderWidth: 1.5, borderColor: c.line, borderRadius: 5, padding: 16 }, estilo]}>{children}</View>; };
export const Aviso = ({ children, alerta, estilo }: { children: ReactNode; alerta?: boolean; estilo?: StyleProp<ViewStyle> }) => { const c = useCores(); return <View style={[{ backgroundColor: alerta ? c.badt : c.pent, borderLeftWidth: 3, borderColor: alerta ? c.bad : c.pen, paddingVertical: 12, paddingHorizontal: 14, borderTopRightRadius: 5, borderBottomRightRadius: 5 }, estilo]}>{children}</View>; };
export const Linha = ({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) => { const c = useCores(); return <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.fio }, estilo]}>{children}</View>; };
/** Cabeçalho de tela: rótulo em tinta, título grande, fio vermelho embaixo. */
export function Cab({ sobre, titulo, texto, children }: { sobre?: string; titulo: string; texto?: string; children?: ReactNode }) {
  const c = useCores();
  return <View style={{ borderBottomWidth: 1.5, borderColor: c.omr, paddingBottom: 18, marginBottom: 22, gap: 6 }}>{sobre ? <Text style={{ fontFamily: F.s, fontSize: 14, color: c.omr }}>{sobre}</Text> : null}<H tam={32}>{titulo}</H>{texto ? <P cor={c.mut}>{texto}</P> : null}{children}</View>;
}

/** Tela com rolagem, aviso de sincronização e puxar para sincronizar. */
export function Tela({ children }: { children: ReactNode }) {
  const c = useCores(), l = useLoja(), n = l.pendentes();
  const aviso = l.sync === 'sem-sessao' ? 'Sua sessão terminou. Entre de novo em Ajustes; o que você fizer fica salvo aqui.' : l.sync === 'offline' && n ? 'Sem conexão. Suas respostas estão salvas e serão enviadas depois.' : l.sync === 'erro' ? 'O servidor não respondeu como esperado. Puxe a tela para tentar de novo.' : '';
  return <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 48, width: '100%', maxWidth: 760, alignSelf: 'center' }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => void l.sincronizar()} tintColor={c.pen} />}>{aviso ? <Aviso alerta={l.sync === 'sem-sessao'} estilo={{ marginBottom: 18 }}><P tam={15}>{aviso}</P></Aviso> : null}{children}</ScrollView>;
}
