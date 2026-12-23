import { contarLinhas, CRITERIOS, DISCURSIVA, relogio, situacaoLinhas, type Correcao, type Criterio, type Discursiva } from '@meuestudo/core';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, TextInput, View } from 'react-native';
import { useLoja } from '@/loja';
import { api } from '@/sessao';
import { F, useCores } from '@/tema';
import { Aviso, Botao, Caixa, H, P, Tela } from '@/ui';

const CORTE = DISCURSIVA.pontos * DISCURSIVA.corte;
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

function Linhas({ n }: { n: number }) {
  const c = useCores(), s = situacaoLinhas(n), cor = s === 'ok' ? c.ok : s === 'curta' ? c.warn : c.bad;
  return <View style={{ gap: 6 }}><P tam={14} cor={c.mut}><P tam={15} cor={cor} style={{ fontFamily: F.b }}>{n}</P> de {DISCURSIVA.linhasMin} a {DISCURSIVA.linhasMax} linhas{s === 'curta' ? ` · faltam ${DISCURSIVA.linhasMin - n}` : s === 'longa' ? ` · ${n - DISCURSIVA.linhasMax} além da folha` : ''}</P>
    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.bg2 }}><View style={{ width: `${Math.min(100, (n / DISCURSIVA.linhasMax) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: cor }} /><View style={{ position: 'absolute', left: `${(DISCURSIVA.linhasMin / DISCURSIVA.linhasMax) * 100}%`, top: -3, bottom: -3, width: 2, backgroundColor: c.omr }} /></View>
    <P tam={12} cor={c.sutil}>Linhas estimadas da folha manuscrita (cerca de 72 caracteres cada).</P></View>;
}

function Escrever({ d }: { d: Discursiva }) {
  useKeepAwake();
  const c = useCores(), l = useLoja(), router = useRouter(), [texto, setTexto] = useState(d.texto), [seg, setSeg] = useState(d.segundos), ref = useRef({ texto, seg });
  ref.current = { texto, seg };
  useEffect(() => { const t = setInterval(() => setSeg((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setTimeout(() => l.escreverDiscursiva(d.id, texto, ref.current.seg), 800); return () => clearTimeout(t); }, [texto, d.id, l]);
  useEffect(() => () => l.escreverDiscursiva(d.id, ref.current.texto, ref.current.seg), [d.id, l]);
  const n = contarLinhas(texto), entregar = () => { l.escreverDiscursiva(d.id, texto, seg); l.entregarDiscursiva(d.id, seg); };
  return <Tela>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><P tam={14} cor={c.omr} style={{ fontFamily: F.s, flex: 1 }}>{d.assunto}</P><H tam={22} cor={seg > DISCURSIVA.minutosSugeridos * 60 ? c.warn : c.ink}>{relogio(seg)}</H></View>
    <Caixa estilo={{ gap: 8, marginBottom: 16 }}>{d.tema.split('\n').filter(Boolean).map((p, i) => <P key={i} tam={15}>{p}</P>)}</Caixa>
    <Linhas n={n} />
    <TextInput accessibilityLabel="Sua resposta" multiline value={texto} onChangeText={setTexto} textAlignVertical="top" placeholder="Escreva sua resposta. Na prova é à mão: treine também no papel." placeholderTextColor={c.mut}
      style={{ minHeight: 420, marginTop: 12, padding: 14, borderWidth: 1.5, borderColor: c.line, borderRadius: 5, backgroundColor: c.bg, fontFamily: F.t, fontSize: 16, lineHeight: 26, color: c.ink }} />
    <View style={{ gap: 10, marginTop: 16 }}>
      <Botao principal titulo="Entregar e corrigir" desligado={!texto.trim()} aoTocar={() => n < DISCURSIVA.linhasMin || n > DISCURSIVA.linhasMax ? Alert.alert('Entregar fora do limite de linhas?', n < DISCURSIVA.linhasMin ? `Você escreveu ${n} linhas; o mínimo é ${DISCURSIVA.linhasMin}.` : `O que passar da ${DISCURSIVA.linhasMax}ª linha não será corrigido.`, [{ text: 'Voltar', style: 'cancel' }, { text: 'Entregar', onPress: entregar }]) : entregar()} />
      <Botao perigo titulo="Descartar" aoTocar={() => Alert.alert('Descartar este treino?', 'O texto escrito será apagado.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Descartar', style: 'destructive', onPress: () => { l.descartarDiscursiva(d.id); router.back(); } }])} />
    </View>
  </Tela>;
}

function Lista({ t, xs, marca, cor }: { t: string; xs: string[]; marca?: string; cor?: string }) {
  const c = useCores();
  return xs.length ? <Caixa estilo={{ marginTop: 16, gap: 8 }}><H tam={18} cor={cor ?? c.omr}>{marca ? `${marca} ` : ''}{t}</H>{xs.map((x, i) => <P key={i} tam={14.5}>• {x}</P>)}</Caixa> : null;
}

function Corrigida({ d }: { d: Discursiva }) {
  const c = useCores(), l = useLoja(), router = useRouter(), [corrigindo, setCorrigindo] = useState(false), [erro, setErro] = useState(''), [ver, setVer] = useState<'' | 'resposta' | 'modelo'>(''), pedido = useRef(false);
  async function corrigir() {
    if (pedido.current) return; pedido.current = true; setCorrigindo(true); setErro('');
    try { l.corrigirDiscursiva(d.id, await api<Correcao>('/api/ia/discursiva/corrigir', { tema: d.tema, texto: d.texto }, 300_000)); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível corrigir agora.'); }
    setCorrigindo(false); pedido.current = false;
  }
  useEffect(() => { if (!d.correcao) void corrigir(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const k = d.correcao, n = contarLinhas(d.texto);
  return <Tela>
    <P tam={14} cor={c.omr} style={{ fontFamily: F.s }}>{d.assunto}</P><P tam={13.5} cor={c.mut} style={{ marginBottom: 14 }}>{n} linhas · {relogio(d.segundos)}</P>
    {!k ? <Caixa estilo={{ gap: 12, alignItems: 'flex-start' }}>{corrigindo ? <><ActivityIndicator color={c.pen} /><P>A IA está montando o espelho e corrigindo. Costuma levar de 30 segundos a 2 minutos.</P></> : <><P cor={c.bad}>{erro || 'Ainda sem correção.'}</P><Botao principal titulo="Corrigir agora" aoTocar={() => void corrigir()} /></>}</Caixa> : <>
      <Caixa estilo={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><H tam={72} cor={k.nota >= CORTE ? c.pen : c.bad} style={{ letterSpacing: -3 }}>{fmt(k.nota)}</H><P tam={18} cor={c.mut}>de 30</P></View>
        <Aviso alerta={k.nota < CORTE}><P tam={15} style={{ fontFamily: F.b }}>{k.nota >= CORTE ? '✓ Acima do mínimo de 15 pontos' : '✕ Abaixo do mínimo de 15: eliminaria'}</P></Aviso>
        {(Object.keys(CRITERIOS) as Criterio[]).map((x) => { const v = k[x], m = CRITERIOS[x].maximo; return <View key={x} style={{ borderTopWidth: 1, borderColor: c.fio, paddingTop: 10, gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><P style={{ fontFamily: F.b }}>{CRITERIOS[x].nome}</P><P><P style={{ fontFamily: F.b }}>{fmt(v.nota)}</P> / {m}</P></View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.bg2 }}><View style={{ width: `${(v.nota / m) * 100}%`, height: 6, borderRadius: 3, backgroundColor: v.nota < m / 2 ? c.gErr : c.gOk }} /></View><P tam={14} cor={c.mut}>{v.comentario}</P></View>; })}
        <P tam={12.5} cor={c.sutil}>Estimativa da IA com os critérios do edital. A divisão 18 + 6 + 6 é nossa; o espelho oficial só sai com o resultado.</P>
      </Caixa>
      <Lista t="O que você acertou" xs={k.pontosFortes} marca="✓" cor={c.ok} />
      <Lista t="O que faltou" xs={k.faltou} marca="◐" cor={c.warn} />
      <Lista t="Erros jurídicos" xs={k.errosJuridicos} marca="✕" cor={c.bad} />
      <Lista t="Dispositivos que deveriam aparecer" xs={k.dispositivos} />
      <Lista t="Espelho da resposta completa" xs={k.espelho} />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}><Botao titulo="Sua resposta" estilo={{ flex: 1 }} aoTocar={() => setVer(ver === 'resposta' ? '' : 'resposta')} /><Botao titulo="Resposta modelo" estilo={{ flex: 1 }} aoTocar={() => setVer(ver === 'modelo' ? '' : 'modelo')} /></View>
      {ver ? <Caixa estilo={{ marginTop: 12, gap: 8 }}>{(ver === 'modelo' ? k.modelo : d.texto).split('\n').filter(Boolean).map((p, i) => <P key={i} tam={15}>{p}</P>)}</Caixa> : null}
    </>}
    <View style={{ gap: 10, marginTop: 22 }}>
      <Botao principal titulo="Novo treino" aoTocar={() => router.replace('/discursiva')} />
      <Botao titulo="Reescrever esta resposta" aoTocar={() => Alert.alert('Reescrever?', 'O texto volta para edição e a correção atual é apagada.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Reescrever', onPress: () => l.reabrirDiscursiva(d.id) }])} />
    </View>
  </Tela>;
}

export default function Pagina() {
  const { id } = useLocalSearchParams<{ id: string }>(), l = useLoja(), d = id ? l.discursivas.get(id) : undefined;
  if (!d || d.descartada) return <Tela><H>Treino não encontrado</H></Tela>;
  return d.entregueEm ? <Corrigida key={`${d.id}c`} d={d} /> : <Escrever key={`${d.id}e`} d={d} />;
}
