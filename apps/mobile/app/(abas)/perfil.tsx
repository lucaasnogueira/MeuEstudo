import { CONCURSO, diasAte, ritmo, type Nivel } from '@meuestudo/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useLoja } from '@/loja';
import { F, useCores } from '@/tema';
import { Botao, Cab, Caixa, H, P, Rotulo, Tela } from '@/ui';

const NIVEIS: [Nivel, string, string][] = [['iniciante', 'Iniciante', 'Começando a estudar para fiscal'], ['intermediario', 'Intermediário', 'Já viu a maior parte do edital'], ['avancado', 'Avançado', 'Revisando e fazendo provas']];
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const RITMO: Record<Nivel, number> = { iniciante: 12, intermediario: 16, avancado: 20 };
const iniciais = (nome?: string) => (nome ?? '').trim().split(/\s+/).filter(Boolean).map((p) => p[0]!).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase() || 'ME';

export default function Perfil() {
  const c = useCores(), l = useLoja(), router = useRouter(), atual = l.pref.perfil, novo = !atual;
  const [nome, setNome] = useState(atual?.nome ?? ''), [objetivo, setObjetivo] = useState(atual?.objetivo ?? 'Analista-Tributário da Receita Federal');
  const [nivel, setNivel] = useState<Nivel>(atual?.nivel ?? 'intermediario'), [horas, setHoras] = useState(String(atual?.horas ?? 3));
  const [dias, setDias] = useState<number[]>(atual?.dias ?? [1, 2, 3, 4, 5]), [meta, setMeta] = useState(String(l.pref.meta)), [salvo, setSalvo] = useState(false);
  const h = Math.min(16, Math.max(0.5, Number(horas.replace(',', '.')) || 0)), sugerida = Math.min(300, Math.max(5, Math.round((h * RITMO[nivel]) / 5) * 5));
  const semanal = (Number(meta) || 0) * dias.length, ate = Math.floor((diasAte(CONCURSO.prova) / 7) * semanal), r = ritmo(l.respostas.values()), valido = nome.trim().length >= 2 && dias.length > 0;
  const campo = { minHeight: 48, borderBottomWidth: 1.5, borderColor: c.omr, backgroundColor: c.tint, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 12, fontFamily: F.t, fontSize: 16, color: c.ink } as const;
  const salvar = () => { if (!valido) return; l.salvarPerfil({ nome, objetivo, nivel, horas: h, dias }, Number(meta)); setMeta(String(l.pref.meta)); setSalvo(true); if (novo) router.replace('/'); else setTimeout(() => setSalvo(false), 2500); };

  return <Tela>
    <Cab sobre="Conta" titulo={novo ? 'Crie seu perfil' : 'Seu perfil'} texto={novo ? 'Leva um minuto. Usamos para montar sua meta diária e acompanhar seu ritmo até a prova.' : 'Ajuste sua rotina quando ela mudar: a meta e o plano acompanham.'} />

    <View style={{ backgroundColor: c.campo, borderRadius: 5, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 1.5 }}>
      <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: c.pen, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.topo }}><Text style={{ fontFamily: F.h, fontSize: 20, color: c.on }}>{iniciais(nome)}</Text></View>
      <View style={{ flex: 1 }}><H tam={21} cor={c.topo}>{nome.trim() || 'Seu nome'}</H><P tam={14} cor={c.topo} style={{ opacity: 0.85 }}>{objetivo.trim() || 'Seu objetivo'}</P></View>
    </View>
    <Caixa estilo={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, marginBottom: 22 }}><H tam={56} cor={c.pen} style={{ letterSpacing: -2.5 }}>{ate.toLocaleString('pt-BR')}</H><P tam={14.5} cor={c.mut}>questões até a prova, se você mantiver essa rotina</P>
      <View style={{ flexDirection: 'row', marginTop: 14, borderTopWidth: 1, borderColor: c.fio, paddingTop: 12 }}>{[[`${dias.length}`, dias.length === 1 ? 'dia/semana' : 'dias/semana'], [`${semanal.toLocaleString('pt-BR')}`, 'questões/semana'], [r.total.toLocaleString('pt-BR'), 'respondidas']].map(([v, t]) => <View key={t} style={{ flex: 1 }}><P style={{ fontFamily: F.b }} tam={17}>{v}</P><P tam={13} cor={c.mut}>{t}</P></View>)}</View></Caixa>

    <H tam={20} style={{ marginBottom: 14 }}>Sobre você</H>
    <View style={{ gap: 16, marginBottom: 26 }}>
      <View style={{ gap: 6 }}><Rotulo>Nome</Rotulo><TextInput accessibilityLabel="Nome" value={nome} onChangeText={setNome} maxLength={60} placeholder="Como quer ser chamado" placeholderTextColor={c.sutil} autoComplete="name" style={campo} /></View>
      <View style={{ gap: 6 }}><Rotulo>Objetivo</Rotulo><TextInput accessibilityLabel="Objetivo" value={objetivo} onChangeText={setObjetivo} maxLength={120} placeholder="Cargo ou concurso" placeholderTextColor={c.sutil} style={campo} /></View>
      <View style={{ gap: 6 }}><Rotulo>Nível atual</Rotulo><View style={{ flexDirection: 'row', borderWidth: 1.5, borderColor: c.line, borderRadius: 5, overflow: 'hidden' }}>{NIVEIS.map(([v, t], i) => { const s = nivel === v; return <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: s }} onPress={() => setNivel(v)} style={{ flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: s ? c.pen : 'transparent', borderLeftWidth: i ? 1.5 : 0, borderColor: c.line }}><Text style={{ fontFamily: F.s, fontSize: 14, color: s ? c.on : c.ink }}>{t}</Text></Pressable>; })}</View><P tam={13.5} cor={c.mut}>{NIVEIS.find((n) => n[0] === nivel)![2]}</P></View>
    </View>

    <H tam={20} style={{ marginBottom: 14 }}>Rotina de estudo</H>
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}><Rotulo>Dias da semana</Rotulo><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{SEMANA.map((d, i) => { const s = dias.includes(i); return <Pressable key={d} accessibilityRole="checkbox" accessibilityLabel={d} accessibilityState={{ checked: s }} onPress={() => setDias(s ? dias.filter((x) => x !== i) : [...dias, i])} style={{ alignItems: 'center', gap: 5 }}><View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1.6, borderColor: s ? c.pen : c.omr, backgroundColor: s ? c.pen : 'transparent', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.h, fontSize: 15, color: s ? c.on : c.omr }}>{'DSTQQSS'[i]}</Text></View><Text style={{ fontFamily: F.s, fontSize: 11.5, color: s ? c.ink : c.mut }}>{d}</Text></Pressable>; })}</View>{!dias.length ? <P tam={13.5} cor={c.bad}>Escolha pelo menos um dia.</P> : null}</View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <View style={{ flex: 1, gap: 6 }}><Rotulo>Horas por dia</Rotulo><TextInput accessibilityLabel="Horas por dia" value={horas} onChangeText={setHoras} keyboardType="decimal-pad" style={campo} /></View>
        <View style={{ flex: 1, gap: 6 }}><Rotulo>Meta diária</Rotulo><TextInput accessibilityLabel="Meta diária de questões" value={meta} onChangeText={setMeta} keyboardType="number-pad" style={campo} /></View>
      </View>
      {Number(meta) !== sugerida ? <Pressable accessibilityRole="button" onPress={() => setMeta(String(sugerida))} hitSlop={8}><P tam={14.5} cor={c.pen} style={{ fontFamily: F.b }}>Usar a sugestão: {sugerida} questões por dia</P></Pressable> : <P tam={14} cor={c.mut}>Meta igual à sugestão para {h}h no seu nível.</P>}
    </View>

    <View style={{ borderTopWidth: 1.5, borderColor: c.line, marginTop: 26, paddingTop: 18, gap: 10 }}>{salvo ? <P cor={c.ok} style={{ fontFamily: F.b }}>Salvo e sincronizado entre aparelhos.</P> : null}<Botao principal titulo={novo ? 'Criar perfil' : 'Salvar alterações'} desligado={!valido} aoTocar={salvar} /></View>
  </Tela>;
}
