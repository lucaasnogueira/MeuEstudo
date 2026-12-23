import { corrigir, porcento, relogio } from '@meuestudo/core';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';
import { useLoja } from '@/loja';
import { F, useCores } from '@/tema';
import { H, Linha, P } from '@/ui';

export default function Historico() {
  const c = useCores(), l = useLoja(), router = useRouter();
  return <FlatList data={l.concluidos()} keyExtractor={(s) => s.id} contentContainerStyle={{ padding: 18, width: '100%', maxWidth: 760, alignSelf: 'center' }} ListEmptyComponent={<P>Os simulados concluídos ficam guardados aqui, com a correção completa.</P>}
    renderItem={({ item: s }) => { const r = corrigir(s, l.questao); return <Pressable accessibilityRole="button" accessibilityHint="Abre a correção" onPress={() => router.push(`/resultado/${s.id}`)}><Linha><View style={{ flex: 1 }}><P style={{ fontFamily: F.b }}>{s.nome}</P><P tam={14.5} cor={c.mut}>{new Date(s.concluidoEm!).toLocaleDateString('pt-BR')}, {r.ok} de {r.n}, {relogio(s.segundos)}</P></View><H cor={c.pen}>{porcento(r.ok, r.n)}</H></Linha></Pressable>; }} />;
}
