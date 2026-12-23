import { contarLinhas, DISCURSIVA, relogio, TEMAS } from '@meuestudo/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLoja } from '@/loja';
import { api } from '@/sessao';
import { F, useCores } from '@/tema';
import { Botao, Caixa, H, Linha, P, Tela } from '@/ui';

export default function Discursivas() {
  const c = useCores(), l = useLoja(), router = useRouter(), ds = l.listaDiscursivas(), [assunto, setAssunto] = useState(''), [gerando, setGerando] = useState(false), [msg, setMsg] = useState('');
  const notas = ds.flatMap((d) => (d.correcao ? [d.correcao.nota] : [])), corte = DISCURSIVA.pontos * DISCURSIVA.corte;
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const comecar = (tema: string, a: string) => router.push(`/discursiva/${l.criarDiscursiva(tema, a).id}`);
  async function gerar() {
    setGerando(true); setMsg('Escrevendo o tema…');
    try { const t = await api<{ assunto: string; tema: string }>('/api/ia/discursiva/tema', { assunto }, 150_000); setMsg(''); comecar(t.tema, t.assunto); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Não foi possível gerar agora.'); }
    setGerando(false);
  }
  return <Tela>
    <P cor={c.mut} style={{ marginBottom: 14 }}>1 questão de Direito Tributário e Previdenciário, 30 pontos, entre 20 e 30 linhas. Abaixo de 15 pontos elimina.</P>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1.5, borderColor: c.line, borderRadius: 5, marginBottom: 22 }}>{[[String(ds.length), 'treinos'], [media === null ? '–' : media.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), 'nota média de 30'], [notas.length ? String(Math.max(...notas)) : '–', 'melhor nota'], [notas.length ? `${notas.filter((n) => n >= corte).length}/${notas.length}` : '–', 'acima do corte']].map(([v, t], i) => <View key={t} style={{ width: '50%', padding: 14, borderColor: c.line, borderLeftWidth: i % 2 ? 1.5 : 0, borderTopWidth: i > 1 ? 1.5 : 0 }}><H tam={26}>{v}</H><P tam={13.5} cor={c.mut}>{t}</P></View>)}</View>

    {ds.length ? <><H tam={21}>Seus treinos</H>{ds.map((d) => <Linha key={d.id}><View style={{ flex: 1 }}><P style={{ fontFamily: F.b }}>{d.assunto || 'Tema'}</P><P tam={13.5} cor={c.mut}>{new Date(d.criadoEm).toLocaleDateString('pt-BR')} · {contarLinhas(d.texto)} linhas · {relogio(d.segundos)}{!d.entregueEm ? ' · rascunho' : !d.correcao ? ' · sem correção' : ''}</P></View>
      {d.correcao ? <H tam={22} cor={d.correcao.nota >= corte ? c.ink : c.bad}>{d.correcao.nota}<P tam={13} cor={c.sutil}>/30</P></H> : null}<Botao titulo={d.entregueEm ? 'Ver' : 'Seguir'} aoTocar={() => router.push(`/discursiva/${d.id}`)} /></Linha>)}<View style={{ height: 24 }} /></> : null}

    <Caixa estilo={{ marginBottom: 22, gap: 10 }}><H tam={19} cor={c.omr}>Tema inédito com IA</H><P tam={14} cor={c.mut}>Caso prático no estilo FGV. Deixe em branco para um assunto variado.</P>
      <TextInput accessibilityLabel="Assunto" value={assunto} onChangeText={setAssunto} maxLength={160} placeholder="Ex.: responsabilidade de terceiros" placeholderTextColor={c.mut} style={{ minHeight: 48, borderBottomWidth: 1.5, borderColor: c.omr, backgroundColor: c.tint, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 12, fontFamily: F.t, fontSize: 16, color: c.ink }} />
      <Botao principal titulo={gerando ? 'Gerando…' : 'Gerar tema'} desligado={gerando} aoTocar={() => void gerar()} />{msg ? <P tam={14} cor={c.mut}>{msg}</P> : null}</Caixa>

    <H tam={21}>Temas prontos</H><P tam={14} cor={c.mut}>Escrever funciona sem internet; a correção precisa dela.</P>
    {TEMAS.map((t) => <Linha key={t.assunto}><View style={{ flex: 1 }}><P style={{ fontFamily: F.b }}>{t.assunto}</P><P tam={13.5} cor={c.mut} numberOfLines={2}>{t.tema.split('\n')[0]}</P></View><Botao titulo="Escrever" aoTocar={() => comecar(t.tema, t.assunto)} /></Linha>)}
  </Tela>;
}
