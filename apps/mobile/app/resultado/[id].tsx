import { corrigir, MATERIA, porcento, relogio } from '@meuestudo/core';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useIniciar, useLoja } from '@/loja';
import { Corrigida } from '@/questao';
import { F, useCores } from '@/tema';
import { Botao, Caixa, Fichas, H, Linha, P } from '@/ui';

export default function Resultado() {
  const { id } = useLocalSearchParams<{ id: string }>(), c = useCores(), l = useLoja(), iniciar = useIniciar(), [so, setSo] = useState(true), s = l.simulados.get(id);
  if (!s?.concluidoEm) return <View style={{ padding: 18 }}><H>Simulado não encontrado</H></View>;
  const r = corrigir(s, l.questao), erradas = s.qs.filter((x) => { const q = l.questao(x); return q && s.r[x] !== q.g; });
  return <FlatList data={so ? erradas : s.qs.filter((x) => l.questao(x))} keyExtractor={(x) => x} initialNumToRender={3} contentContainerStyle={{ padding: 18, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' }} ListEmptyComponent={<P style={{ marginTop: 12 }}>Nenhum erro neste simulado.</P>}
    renderItem={({ item }) => <Corrigida q={l.questao(item)!} marcada={s.r[item]} numero={s.qs.indexOf(item) + 1} />}
    ListHeaderComponent={<View><H>{s.nome}</H><P cor={c.mut}>{new Date(s.concluidoEm).toLocaleDateString('pt-BR')}, em {relogio(s.segundos)}</P><H tam={84} cor={c.pen}>{porcento(r.ok, r.n)}</H><P tam={18}>{r.ok} de {r.n} questões certas{['completa', 'basicos', 'especificos'].includes(s.tipo) ? `, ${r.pontos} de ${r.maximo} pontos` : ''}.</P>
      {s.tipo === 'completa' ? <Caixa cor={c.bg2} estilo={{ marginTop: 12 }}><P><P style={{ fontFamily: F.b }}>{r.acimaDosCortes ? 'Acima dos cortes do edital.' : 'Abaixo dos cortes do edital.'}</P> Básicos {porcento(...r.basicos)}, específicos {porcento(...r.especificos)}; o mínimo é 50% em cada módulo{r.zeradas.length ? `. Zerou ${r.zeradas.map((m) => MATERIA[m].nome).join(', ')}, o que elimina` : ', sem zerar matéria'}.</P></Caixa> : null}
      <View style={{ marginVertical: 18 }}>{r.materias.map((m) => <Linha key={m.id}><P style={{ flex: 1 }}>{MATERIA[m.id].nome}</P><P cor={c.mut}>{m.ok} de {m.n}</P><P style={{ fontFamily: F.b, width: 52, textAlign: 'right' }}>{porcento(m.ok, m.n)}</P></Linha>)}</View>
      <Botao principal titulo="Refazer as erradas" desligado={!erradas.length} aoTocar={() => iniciar(() => l.refazerErradas(id))} estilo={{ marginBottom: 24 }} /><Fichas titulo="Correção comentada" itens={[[1, 'Erradas e em branco'], [0, 'Todas']]} valores={[so ? 1 : 0]} aoTocar={(v) => setSo(v === 1)} /></View>} />;
}
