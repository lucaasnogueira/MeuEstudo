import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useConta } from '@/loja';
import { enderecoAtual, entrar } from '@/sessao';
import { F, useCores } from '@/tema';
import { Aviso, Botao, H, P, Rotulo } from '@/ui';

export default function Entrar() {
  const c = useCores(), { definir } = useConta(), [url, setUrl] = useState(enderecoAtual()), [senha, setSenha] = useState(''), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const campo = { minHeight: 50, borderBottomWidth: 1.5, borderColor: c.omr, backgroundColor: c.tint, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 12, fontFamily: F.t, fontSize: 16, color: c.ink };
  const ir = async () => { setIndo(true); setErro(''); try { await entrar(url, senha); definir(true); } catch (e) { setErro(e instanceof TypeError ? 'Sem conexão com o servidor. Confira o endereço.' : e instanceof Error ? e.message : 'Não foi possível entrar.'); setIndo(false); } };
  return <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
    <View style={{ backgroundColor: c.campo, paddingHorizontal: 24, paddingTop: 72, paddingBottom: 30, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.6, borderColor: c.topo, backgroundColor: i === 3 ? c.topo : 'transparent' }} />)}</View>
      <H tam={40} cor={c.topo}>Treine como no dia da prova.</H><P cor={c.topo} style={{ opacity: 0.85 }}>MeuEstudo · Analista-Tributário da Receita Federal</P></View>
    <View style={{ padding: 24, gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
    <H tam={28} style={{ marginBottom: 4 }}>Entrar</H>
    <Rotulo>Endereço da sua instalação</Rotulo><TextInput accessibilityLabel="Endereço da sua instalação" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://seu-projeto.vercel.app" placeholderTextColor={c.mut} style={campo} />
    <Rotulo estilo={{ marginTop: 6 }}>Senha</Rotulo><TextInput accessibilityLabel="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="current-password" onSubmitEditing={() => void ir()} style={campo} />
    {erro ? <Aviso alerta><P>{erro}</P></Aviso> : null}<Botao principal titulo={indo ? 'Entrando…' : 'Entrar'} desligado={indo || !url || !senha} aoTocar={() => void ir()} estilo={{ marginTop: 8 }} /></View></ScrollView></KeyboardAvoidingView>;
}
