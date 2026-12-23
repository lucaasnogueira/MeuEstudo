import { desempenho, MATERIA, ORIGENS, porcento, type Contagem, type LinhaMateria, type MateriaId, type Origem } from '@meuestudo/core';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { AcertoPorHora, BarrasMaterias, BarrasSemanas, DominioBanco, LegendaCE, LinhaAcerto, MapaCalor, MatrizPrioridade } from '@/graficos';
import { useIniciar, useLoja } from '@/loja';
import { F, useCores } from '@/tema';
import { Botao, Caixa, Fichas, H, Linha, P, Tela } from '@/ui';

const PERIODOS = [[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Tudo']] as const;
const TODAS = Object.keys(ORIGENS) as Origem[];
const pts = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const n = (v: number) => v.toLocaleString('pt-BR');
const taxa = (c: Contagem | null) => (c && c.tentativas ? c.certas / c.tentativas : null);

function Secao({ titulo, texto, children, direita }: { titulo: string; texto?: string; children: ReactNode; direita?: ReactNode }) {
  const c = useCores();
  return <Caixa estilo={{ marginBottom: 18 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}><H tam={19} cor={c.omr}>{titulo}</H>{direita}</View>{texto ? <P tam={13.5} cor={c.mut} style={{ marginTop: 4 }}>{texto}</P> : null}{children}</Caixa>;
}

function Delta({ agora, antes, pp }: { agora: number; antes: number | null | undefined; pp?: boolean }) {
  const c = useCores();
  if (antes === null || antes === undefined) return null;
  const d = pp ? Math.round((agora - antes) * 100) : agora - antes;
  return <P tam={12.5} cor={!d ? c.sutil : d > 0 ? c.ok : c.bad}>{!d ? '= anterior' : `${d > 0 ? '▲ +' : '▼ '}${n(d)}${pp ? ' pp' : ''}`}</P>;
}

function Barrinha({ k }: { k: Contagem }) {
  const c = useCores();
  if (!k.tentativas) return <P tam={13} cor={c.sutil}>–</P>;
  const v = k.certas / k.tentativas;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: c.bg2 }}><View style={{ width: `${v * 100}%`, height: 5, borderRadius: 3, backgroundColor: v < 0.5 ? c.gErr : c.gOk }} /><View style={{ position: 'absolute', left: 21, top: -3, bottom: -3, width: 1.5, backgroundColor: c.omr }} /></View><P tam={13} style={{ fontFamily: F.b, minWidth: 34, textAlign: 'right' }}>{Math.round(v * 100)}%</P></View>;
}

export default function Desempenho() {
  const c = useCores(), l = useLoja(), iniciar = useIniciar(), [dias, setDias] = useState<number>(30), [aberta, setAberta] = useState<MateriaId | null>(null), [ordem, setOrdem] = useState<'emJogo' | 'erradas' | 'acerto'>('emJogo');
  const desde = dias ? Date.now() - dias * 864e5 : 0, d = desempenho(l.porMateria, l.respostas.values(), l.fichas, desde), t = d.total, a = d.anterior;
  const acerto = (m: LinhaMateria) => (m.tentativas ? m.certas / m.tentativas : -1);
  const ms = [...d.materias].sort((x, y) => ordem === 'emJogo' ? y.emJogo - x.emJogo : ordem === 'erradas' ? y.erradas - x.erradas : acerto(x) - acerto(y));
  const prioridade = [...d.materias].sort((x, y) => y.emJogo - x.emJogo).slice(0, 3), maxJogo = Math.max(...d.materias.map((m) => m.emJogo));
  const treinar = (m: LinhaMateria) => iniciar(() => l.treinar(m.id));
  const periodo = dias ? `nos últimos ${dias} dias` : 'no histórico todo', tx = taxa(t);
  const kpis: [string, string, ReactNode, string?][] = [
    [n(t.tentativas), 'respostas', <Delta key="r" agora={t.tentativas} antes={a?.tentativas} />],
    [n(t.certas), 'certas', <Delta key="c" agora={t.certas} antes={a?.certas} />, c.gOk],
    [n(t.erradas), 'erradas', null, c.gErr],
    [porcento(t.certas, t.tentativas), 'de acerto', tx === null ? null : <Delta key="a" agora={tx} antes={taxa(a)} pp />],
    [porcento(t.vistas, t.banco), 'do banco visto', <P key="v" tam={12.5} cor={c.sutil}>{n(t.vistas)} de {n(t.banco)}</P>],
    [n(t.pendentes), 'a recuperar', <P key="p" tam={12.5} cor={c.sutil}>{n(l.paraRevisar().length)} na revisão de hoje</P>],
  ];

  return <Tela>
    <Fichas titulo="Período" itens={PERIODOS.map(([v, r]) => [v, r] as const)} valores={[dias]} aoTocar={(v) => setDias(v)} />

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1.5, borderColor: c.line, borderRadius: 5, marginBottom: 8 }}>{kpis.map(([v, r, extra, cor], i) => <View key={r} style={{ width: '50%', padding: 14, borderColor: c.line, borderLeftWidth: i % 2 ? 1.5 : 0, borderTopWidth: i > 1 ? 1.5 : 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{cor ? <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: cor }} /> : null}<H tam={26}>{v}</H></View><P tam={13.5} cor={c.mut}>{r}</P>{extra}</View>)}</View>
    <P tam={12.5} cor={c.sutil} style={{ marginBottom: 18 }}>Respostas {periodo}.{a ? ` Setas comparam com os ${dias} dias anteriores.` : ''}</P>

    <Secao titulo="O que estudar agora" texto="Pontos que cada item ainda custa na prova: questões × peso × chance de erro. Matéria pouco treinada conta como chute (20%).">
      <P style={{ fontFamily: F.b, marginTop: 12 }}>Matérias</P>
      {prioridade.map((m) => <Linha key={m.id}><View style={{ flex: 1, gap: 4 }}><P style={{ fontFamily: F.b }}>{m.nome}</P><P tam={13.5} cor={c.mut}>{m.tentativas ? `${porcento(m.certas, m.tentativas)} em ${m.tentativas}` : 'sem respostas'} · {pts(m.emJogo)} pts em jogo</P><View style={{ height: 4, borderRadius: 2, backgroundColor: c.bg2 }}><View style={{ width: `${(m.emJogo / maxJogo) * 100}%`, height: 4, borderRadius: 2, backgroundColor: c.gErr }} /></View></View><Botao titulo="Treinar" aoTocar={() => treinar(m)} /></Linha>)}
      <P style={{ fontFamily: F.b, marginTop: 16 }}>Assuntos</P>
      {d.plano.length ? d.plano.map((x) => <Linha key={x.m + x.assunto}><View style={{ flex: 1 }}><P style={{ fontFamily: F.b }}>{x.assunto}</P><P tam={13.5} cor={c.mut}>{MATERIA[x.m].nome} · {x.erradas} {x.erradas === 1 ? 'erro' : 'erros'} em {x.tentativas} · {pts(x.emJogo)} pts</P></View><Botao titulo="Treinar" aoTocar={() => iniciar(() => l.treinar(x.m, x.assunto))} /></Linha>)
        : <P tam={14} cor={c.mut} style={{ marginTop: 6 }}>Responda pelo menos 3 questões de um assunto {periodo} para ele entrar aqui.</P>}
    </Secao>

    <Secao titulo="Matriz de prioridade" texto="Matérias que valem muito e você ainda erra ficam no canto vermelho."><MatrizPrioridade ms={d.materias} aoTreinar={treinar} /></Secao>

    <Secao titulo="Acerto por semana" texto="Últimas 12 semanas. O tracejado é o corte de 50%."><LinhaAcerto ss={d.semanas} /></Secao>
    <Secao titulo="Volume por semana" direita={<LegendaCE />}><BarrasSemanas ss={d.semanas} /></Secao>
    <Secao titulo="Acerto por matéria e semana" texto="Quanto mais azul, maior o acerto."><MapaCalor ms={d.materias} ss={d.semanas} /></Secao>
    <Secao titulo="Acertos e erros por matéria" texto={`Respostas ${periodo}.`} direita={<LegendaCE />}><BarrasMaterias ms={d.materias} /></Secao>
    <Secao titulo="Domínio do banco" texto="Situação de cada questão pela última resposta."><DominioBanco ms={d.materias} /></Secao>
    <Secao titulo="Acerto por horário" texto={`Respostas ${periodo}, pela hora do dia.`}><AcertoPorHora hs={d.horas} /></Secao>

    <Secao titulo="Detalhe por matéria" texto="Toque numa matéria para ver os assuntos.">
      <Fichas titulo="Ordenar por" itens={[['emJogo', 'Pontos em jogo'], ['erradas', 'Mais erros'], ['acerto', 'Menor acerto']] as const} valores={[ordem]} aoTocar={setOrdem} />
      {ms.map((m) => <View key={m.id} style={{ borderBottomWidth: 1, borderColor: c.fio }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberta === m.id }} onPress={() => setAberta(aberta === m.id ? null : m.id)} style={({ pressed }) => ({ paddingVertical: 12, gap: 6, backgroundColor: pressed ? c.bg2 : 'transparent' })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><P style={{ fontFamily: F.b, flex: 1 }}>{aberta === m.id ? '▾' : '▸'} {m.nome}</P><Barrinha k={m} /></View>
          <P tam={13} cor={c.mut}>{m.certas} certas · {m.erradas} erradas · {porcento(m.vistas, m.banco)} visto · {m.pendentes} a recuperar · {pts(m.emJogo)} pts</P>
        </Pressable>
        {aberta === m.id ? <View style={{ paddingBottom: 12, gap: 2 }}>
          <Botao titulo={m.pendentes ? `Refazer ${m.pendentes} erradas` : 'Nenhuma errada a refazer'} desligado={!m.pendentes} aoTocar={() => iniciar(() => l.montar([m.id], 20, 'estudo', { situacao: 'erradas', fontes: TODAS }))} estilo={{ marginBottom: 8 }} />
          {m.assuntos.map((x) => <Pressable key={x.assunto} accessibilityRole="button" accessibilityHint="Treina este assunto" onPress={() => iniciar(() => l.treinar(m.id, x.assunto))} style={({ pressed }) => ({ paddingVertical: 8, paddingLeft: 14, borderLeftWidth: 2, borderColor: c.fio, backgroundColor: pressed ? c.bg2 : 'transparent' })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><P tam={14} style={{ flex: 1 }}>{x.assunto}</P><Barrinha k={x} /></View>
            <P tam={12.5} cor={c.mut}>{x.certas} certas · {x.erradas} erradas · {x.vistas}/{x.banco} vistas · {pts(x.emJogo)} pts</P></Pressable>)}
        </View> : null}
      </View>)}
    </Secao>

    <Secao titulo="Erros recorrentes" texto={`Erradas duas vezes ou mais ${periodo}; primeiro as que ainda estão erradas.`}>
      {d.recorrentes.length ? <>{d.recorrentes.map((r) => <Linha key={r.q.id}><View style={{ flex: 1 }}><P tam={12.5} cor={c.mut}>{MATERIA[r.q.m].nome} · {r.q.tm}</P><P tam={14} numberOfLines={2}>{r.q.e}</P></View><View style={{ alignItems: 'flex-end' }}><P style={{ fontFamily: F.b }}>{r.erros}×</P><P tam={12} cor={c.mut}>{r.ultima ? 'acertou' : 'errada'}</P></View></Linha>)}
        <Botao principal titulo={`Refazer estas ${d.recorrentes.length}`} aoTocar={() => iniciar(() => l.criar('Erros recorrentes', d.recorrentes.map((r) => r.q), { tipo: 'revisao', modo: 'estudo' }))} estilo={{ marginTop: 14 }} /></>
        : <P tam={14} cor={c.mut} style={{ marginTop: 8 }}>Nenhuma questão errada mais de uma vez {periodo}.</P>}
    </Secao>
  </Tela>;
}
