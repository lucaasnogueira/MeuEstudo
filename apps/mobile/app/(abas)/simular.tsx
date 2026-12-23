import { candidatas, FONTES_PADRAO, IDS_MATERIAS, MATERIAS, ORIGENS, type MateriaId, type Modo, type Origem, type Predefinido, type Situacao } from '@meuestudo/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useIniciar, useLoja } from '@/loja';
import { useCores } from '@/tema';
import { Botao, Fichas, H, P, Tela } from '@/ui';

const PRE: [Predefinido, string, string][] = [['completa', 'Prova completa', '140 questões, até 8 horas, com pesos e cortes'], ['basicos', 'Manhã: básicos', '60 questões, 4 horas'], ['especificos', 'Tarde: específicos', '80 questões, 4 horas'], ['oficial-m', 'Oficial 2022, manhã', 'Prova da FGV'], ['oficial-t', 'Oficial 2022, tarde', 'Prova da FGV'], ['relampago', 'Certo ou errado', '30 afirmações rápidas']];
const troca = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
export default function Simular() {
  const c = useCores(), l = useLoja(), router = useRouter(), iniciar = useIniciar(), [ms, setMs] = useState<MateriaId[]>([]), [assunto, setAssunto] = useState(''), [n, setN] = useState(20), [sit, setSit] = useState<Situacao>(''), [fontes, setFontes] = useState<Origem[]>(FONTES_PADRAO), [modo, setModo] = useState<Modo>('estudo');
  const f = { fontes, situacao: sit, assunto: ms.length === 1 ? assunto : '' }, ctx = l.contexto(), disp = ms.reduce((s, m) => s + candidatas(ctx, m, f).length, 0), todas = ms.length === IDS_MATERIAS.length;
  return <Tela><H>Escolha o simulado</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14, marginBottom: 30 }}>{PRE.map(([k, t, d], i) => <Pressable key={k} accessibilityRole="button" onPress={() => iniciar(() => l.predefinido(k))} style={({ pressed }) => ({ flexGrow: 1, flexBasis: i ? '46%' : '100%', borderWidth: 2, borderRadius: 8, padding: 14, gap: 4, borderColor: i ? c.omr : c.pen, backgroundColor: i ? (pressed ? c.tint : 'transparent') : c.pen })}><H tam={20} cor={i ? c.ink : c.on}>{t}</H><P tam={14.5} cor={i ? c.mut : c.on}>{d}</P></Pressable>)}</View>
    <Botao titulo="Treinar discursiva (30 pontos)" aoTocar={() => router.push('/discursiva')} estilo={{ marginBottom: 30 }} />
    <H style={{ marginBottom: 16 }}>Monte o seu</H>
    <Fichas titulo="Matérias" itens={[['todas', 'Todas'] as const, ...MATERIAS.map((m) => [m.id, m.nome] as const)]} valores={todas ? ['todas', ...ms] : ms} aoTocar={(v) => { setMs(v === 'todas' ? (todas ? [] : IDS_MATERIAS) : troca(ms, v)); setAssunto(''); }} />
    {ms.length === 1 ? <Fichas titulo="Assunto" itens={[['', 'Todos'] as const, ...l.assuntos(ms[0]!).map((a) => [a.nome, `${a.nome} (${a.n})`] as const)]} valores={[assunto]} aoTocar={setAssunto} /> : null}
    <Fichas titulo="Quantidade" itens={[10, 20, 30, 50, 100].map((x) => [x, String(x)] as const)} valores={[n]} aoTocar={setN} />
    <Fichas<Situacao> titulo="Questões" itens={[['', 'Priorizar não vistas'], ['novas', 'Só não vistas'], ['erradas', 'Só as que errei'], ['favoritas', 'Favoritas']]} valores={[sit]} aoTocar={setSit} />
    <Fichas<Origem> titulo="Origem" itens={(['s', 'c', 'g', 'i', 'p'] as Origem[]).map((o) => [o, ORIGENS[o]] as const)} valores={fontes} aoTocar={(o) => setFontes(troca(fontes, o))} />
    <Fichas<Modo> titulo="Correção" itens={[['estudo', 'A cada questão'], ['prova', 'No final, com cronômetro']]} valores={[modo]} aoTocar={setModo} />
    <P cor={c.mut} style={{ marginBottom: 10 }}>{ms.length ? `${disp.toLocaleString('pt-BR')} questões disponíveis` : 'Escolha ao menos uma matéria'}</P><Botao principal titulo="Começar" desligado={!disp} aoTocar={() => iniciar(() => l.montar(ms, n, modo, f))} /></Tela>;
}
