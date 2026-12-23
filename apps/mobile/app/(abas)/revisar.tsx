import { MATERIAS } from '@meuestudo/core';
import { View } from 'react-native';
import { useIniciar, useLoja } from '@/loja';
import { F, useCores } from '@/tema';
import { Botao, H, Linha, P, Tela } from '@/ui';

export default function Revisar() {
  const c = useCores(), l = useLoja(), iniciar = useIniciar(), rv = l.paraRevisar(), favs = l.pref.favoritas.filter((i) => l.questao(i)).length;
  const linhas = MATERIAS.map((m) => ({ m, n: l.porMateria[m.id].filter((q) => (l.fichas.get(q.id)?.caixa ?? -1) >= 0).length, h: rv.filter((q) => q.m === m.id).length })).filter((x) => x.n);
  return <Tela><H tam={32}>{rv.length ? `${rv.length} ${rv.length === 1 ? 'questão vence' : 'questões vencem'} hoje` : 'Nada para revisar hoje'}</H><P cor={c.mut} style={{ marginVertical: 12 }}>Toda questão errada volta no dia seguinte. A cada acerto o intervalo cresce: 3, 7, 15, 30 e 60 dias. Errou de novo, recomeça.</P>
    <View style={{ gap: 10, marginBottom: 24 }}><Botao principal titulo="Revisar agora" desligado={!rv.length} aoTocar={() => iniciar(() => l.predefinido('revisao'))} /><Botao titulo={`Treinar favoritas (${favs})`} desligado={!favs} aoTocar={() => iniciar(() => l.predefinido('favoritas'))} /></View>
    {linhas.length ? linhas.map(({ m, n, h }) => <Linha key={m.id}><P style={{ flex: 1 }}>{m.nome}</P><P cor={c.mut}>{n} em revisão</P><P style={{ fontFamily: F.b, minWidth: 60, textAlign: 'right' }}>{h} hoje</P></Linha>) : <P>As questões que você errar aparecem aqui, separadas por matéria.</P>}</Tela>;
}
