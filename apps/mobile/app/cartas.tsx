import { baralho, cartaAtual, conferirTempo, MATERIA, materiasComCartas, MODOS, multiplicador, nivel, novaPartida, porcento, responder, restante, resumo, VITORIA_CHEFAO, type MateriaId, type ModoJogo, type Partida, type Questao } from '@meuestudo/core';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLoja } from '@/loja';
import { F, useCores } from '@/tema';
import { Botao, Caixa, H, Linha, P, Tela } from '@/ui';

const ORDEM: ModoJogo[] = ['relogio', 'vidas', 'chefao', 'revisao'];
type Info = { recorde: boolean; antes: number; xpAntes: number };

function Nivel() {
  const c = useCores(), l = useLoja(), j = l.pref.jogo, v = nivel(j?.xp ?? 0);
  return <Caixa estilo={{ gap: 8, marginBottom: 18 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><P>Nível <P tam={22} style={{ fontFamily: F.h }}>{v.n}</P></P><P tam={13} cor={c.mut}>{v.xpNoNivel} / {v.xpParaSubir} XP · {j?.partidas ?? 0} partidas</P></View>
    <View style={{ height: 8, borderRadius: 4, backgroundColor: c.bg2 }}><View style={{ width: `${(v.xpNoNivel / v.xpParaSubir) * 100}%`, height: 8, borderRadius: 4, backgroundColor: c.pen }} /></View></Caixa>;
}

function Hub({ jogar }: { jogar: (m: ModoJogo, materia?: MateriaId) => void }) {
  const c = useCores(), l = useLoja(), rec = l.pref.jogo?.recordes ?? {}, [chefao, setChefao] = useState(false);
  const nRev = baralho({ porMateria: l.porMateria, fichas: l.fichas, sinalizadas: new Set(l.pref.sinalizadas) }, 'revisao').length;
  return <Tela>
    <P cor={c.mut} style={{ marginBottom: 14 }}>Afirmações de certo ou errado do edital, em modo jogo. Cada resposta entra na revisão espaçada e no desempenho.</P>
    <Nivel />
    <View style={{ gap: 10 }}>{ORDEM.map((m) => { const x = MODOS[m], off = m === 'revisao' && !nRev;
      return <Pressable key={m} accessibilityRole="button" accessibilityState={{ disabled: off, expanded: m === 'chefao' ? chefao : undefined }} disabled={off} onPress={() => (m === 'chefao' ? setChefao(!chefao) : jogar(m))}
        style={({ pressed }) => ({ borderWidth: 1.5, borderColor: m === 'relogio' ? c.pen : c.line, borderRadius: 8, padding: 16, gap: 4, opacity: off ? 0.5 : 1, backgroundColor: pressed ? c.pent : 'transparent' })}>
        <P tam={17} style={{ fontFamily: F.b }}>{x.nome}</P><P tam={14} cor={c.mut}>{x.descricao}</P>
        <P tam={14} style={{ fontFamily: F.s, marginTop: 4 }}>{m === 'revisao' ? (nRev ? `${nRev} cartas esperando` : 'Nada para revisar') : m === 'chefao' ? (chefao ? 'Escolha abaixo ▾' : 'Escolha a matéria ▸') : rec[m] ? `Recorde: ${rec[m]} pts` : 'Sem recorde ainda'}</P>
      </Pressable>; })}</View>
    {chefao ? <View style={{ marginTop: 16 }}><P tam={14} cor={c.mut}>20 cartas; vence com {Math.round(VITORIA_CHEFAO * 100)}% de acerto. Peso 2 vale pontos em dobro.</P>
      {materiasComCartas(l.porMateria).map((m) => <Pressable key={m} accessibilityRole="button" onPress={() => jogar('chefao', m)}><Linha><P style={{ flex: 1, fontFamily: F.b }}>{MATERIA[m].nome}{MATERIA[m].peso === 2 ? '  ×2' : ''}</P><P cor={c.mut}>{rec[`chefao:${m}`] ? `${rec[`chefao:${m}`]} pts` : '–'}</P><P cor={c.pen} style={{ fontFamily: F.b }}>Jogar →</P></Linha></Pressable>)}</View> : null}
  </Tela>;
}

function Jogo({ inicial, aoFim }: { inicial: Partida; aoFim: (p: Partida) => void }) {
  useKeepAwake();
  const c = useCores(), l = useLoja(), [p, setP] = useState(inicial), [verso, setVerso] = useState<{ ok: boolean; q: Questao } | null>(null), [agora, setAgora] = useState(Date.now()), [flash, setFlash] = useState<{ ok: boolean; t: string } | null>(null);
  const sessao = useRef(`jogo-${inicial.inicio.toString(36)}`), relogio = MODOS[p.modo].segundos > 0;
  useEffect(() => { if (!relogio) return; const t = setInterval(() => { const n = Date.now(); setAgora(n); setP((x) => conferirTempo(x, n)); }, 200); return () => clearInterval(t); }, [relogio]);
  useEffect(() => { if (p.fim !== null && !verso) aoFim(p); }, [p, verso, aoFim]);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 700); return () => clearTimeout(t); }, [flash]);
  const q = cartaAtual(p);
  const marcar = useCallback((alt: number) => {
    if (!q || verso) return;
    const n = responder(p, alt, Date.now()), lance = n.lances.at(-1), ok = !!lance?.ok;
    l.responderCarta(sessao.current, q.id, alt);
    void Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
    setFlash({ ok, t: ok ? `+${lance!.pontos}` : '✕' });
    if (!relogio) setVerso({ ok, q });
    setP(n);
  }, [q, verso, p, l, relogio]);
  const atual = verso?.q ?? q, rest = restante(p, agora), mult = multiplicador(p.combo), corBorda = verso ? (verso.ok ? c.ok : c.bad) : c.line;
  return <Tela>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
      <View><P tam={13} cor={c.mut}>{MODOS[p.modo].nome}{p.materia ? ` · ${MATERIA[p.materia].nome}` : ''}</P><H tam={30}>{p.pontos}<P tam={14} cor={c.sutil}> pts</P></H></View>
      <View style={{ alignItems: 'flex-end' }}>
        {MODOS[p.modo].vidas ? <P tam={20} accessibilityLabel={`${p.vidas} vidas`}>{Array.from({ length: MODOS[p.modo].vidas }, (_, i) => <P key={i} tam={20} cor={i < p.vidas ? c.bad : c.fio}>♥</P>)}</P> : null}
        {relogio ? <H tam={24} cor={rest < 10_000 ? c.bad : c.ink}>{Math.ceil(rest / 1000)}s</H> : <P tam={13} cor={c.mut}>{Math.min(p.i + (verso ? 0 : 1), p.cartas.length)} de {p.cartas.length}</P>}
        <P tam={13.5} cor={mult > 1 ? c.pen : c.sutil} style={{ fontFamily: mult > 1 ? F.b : F.t }}>{p.combo ? `${p.combo} seguidas${mult > 1 ? ` ×${mult}` : ''}` : 'Sem sequência'}</P>
      </View>
    </View>
    {relogio ? <View style={{ height: 6, borderRadius: 3, backgroundColor: c.bg2, marginBottom: 14 }}><View style={{ width: `${(rest / (MODOS[p.modo].segundos * 1000)) * 100}%`, height: 6, borderRadius: 3, backgroundColor: rest < 10_000 ? c.bad : c.pen }} /></View> : null}
    {atual ? <View style={{ minHeight: 280, borderWidth: 2, borderColor: corBorda, borderRadius: 14, padding: 20, gap: 14, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><P tam={12.5} cor={c.sutil} style={{ flex: 1 }}>{MATERIA[atual.m].nome} · {atual.tm}{MATERIA[atual.m].peso === 2 ? ' · ×2' : ''}</P>{flash ? <P tam={20} cor={flash.ok ? c.pen : c.bad} style={{ fontFamily: F.h }}>{flash.t}</P> : null}</View>
      <P tam={18} style={{ lineHeight: 27 }}>{atual.e}</P>
      {verso ? <View style={{ borderTopWidth: 1, borderColor: c.fio, paddingTop: 12, gap: 6 }}><P tam={15}><P tam={15} cor={verso.ok ? c.ok : c.bad} style={{ fontFamily: F.b }}>{verso.ok ? '✓ Você acertou' : '✕ Você errou'}</P> · a afirmação está <P tam={15} style={{ fontFamily: F.b }}>{atual.g === 0 ? 'CERTA' : 'ERRADA'}</P></P>{atual.c ? <P tam={14.5} cor={c.mut}>{atual.c}</P> : null}</View> : null}
    </View> : null}
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
      {verso ? <Botao principal titulo={p.fim !== null ? 'Ver resultado' : 'Próxima'} estilo={{ flex: 1, minHeight: 58 }} aoTocar={() => setVerso(null)} /> : <>
        <Botao titulo="✓ Certo" estilo={{ flex: 1, minHeight: 58 }} aoTocar={() => marcar(0)} />
        <Botao titulo="✕ Errado" estilo={{ flex: 1, minHeight: 58 }} aoTocar={() => marcar(1)} /></>}
    </View>
    <Botao titulo="Encerrar partida" estilo={{ marginTop: 22 }} aoTocar={() => aoFim(p.fim === null ? { ...p, fim: Date.now() } : p)} />
  </Tela>;
}

function Fim({ p, info, denovo, voltar }: { p: Partida; info: Info; denovo: () => void; voltar: () => void }) {
  const c = useCores(), l = useLoja(), r = resumo(p), subiu = nivel(info.xpAntes + r.xp).n > nivel(info.xpAntes).n, erradas = p.lances.filter((x) => !x.ok).flatMap((x) => l.questao(x.q) ?? []);
  return <Tela>
    <H tam={28}>{r.venceu === true ? 'Chefão derrotado!' : r.venceu === false ? 'O chefão venceu desta vez' : 'Fim de jogo'}</H>
    <P cor={c.mut} style={{ marginBottom: 14 }}>{MODOS[p.modo].nome}{p.materia ? ` · ${MATERIA[p.materia].nome}` : ''}</P>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1.5, borderColor: c.line, borderRadius: 5, marginBottom: 16 }}>{[[String(p.pontos), info.recorde ? 'pontos · novo recorde!' : info.antes ? `pontos · recorde ${info.antes}` : 'pontos'], [porcento(r.certas, r.n), `${r.certas} de ${r.n} certas`], [String(p.maiorCombo), 'maior sequência'], [`+${r.xp}`, subiu ? 'XP · subiu de nível!' : 'XP']].map(([v, t], i) => <View key={i} style={{ width: '50%', padding: 14, borderColor: c.line, borderLeftWidth: i % 2 ? 1.5 : 0, borderTopWidth: i > 1 ? 1.5 : 0 }}><H tam={26}>{v}</H><P tam={13.5} cor={c.mut}>{t}</P></View>)}</View>
    <Nivel />
    <View style={{ gap: 10, marginBottom: 22 }}><Botao principal titulo="Jogar de novo" aoTocar={denovo} /><Botao titulo="Outros modos" aoTocar={voltar} /></View>
    <H tam={20}>{erradas.length ? `As ${erradas.length} que você errou` : 'Nenhum erro nesta partida'}</H>{erradas.length ? <P tam={14} cor={c.mut}>Elas voltam amanhã na revisão espaçada.</P> : null}
    {erradas.map((q) => <View key={q.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: c.fio, gap: 4 }}><P tam={12.5} cor={c.mut}>{MATERIA[q.m].nome} · {q.tm}</P><P tam={15}>{q.e}</P><P tam={14}><P tam={14} style={{ fontFamily: F.b }}>{q.g === 0 ? 'Certa.' : 'Errada.'}</P> {q.c}</P></View>)}
  </Tela>;
}

export default function Cartas() {
  const l = useLoja(), [tela, setTela] = useState<{ t: 'hub' } | { t: 'jogo'; p: Partida } | { t: 'fim'; p: Partida; info: Info }>({ t: 'hub' }), fechou = useRef<Partida | null>(null);
  const jogar = (modo: ModoJogo, materia?: MateriaId) => { fechou.current = null; setTela({ t: 'jogo', p: novaPartida(modo, baralho({ porMateria: l.porMateria, fichas: l.fichas, sinalizadas: new Set(l.pref.sinalizadas) }, modo, materia), Date.now(), materia) }); };
  const aoFim = useCallback((p: Partida) => { if (fechou.current === p) return; fechou.current = p; setTela({ t: 'fim', p, info: l.encerrarPartida(p) }); }, [l]);
  if (tela.t === 'jogo') return <Jogo key={tela.p.inicio} inicial={tela.p} aoFim={aoFim} />;
  if (tela.t === 'fim') return <Fim p={tela.p} info={tela.info} denovo={() => jogar(tela.p.modo, tela.p.materia)} voltar={() => setTela({ t: 'hub' })} />;
  return <Hub jogar={jogar} />;
}
