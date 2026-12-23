import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { useConta, useLoja } from '@/loja';
import { enderecoAtual, sair } from '@/sessao';
import { F, useCores } from '@/tema';
import { Botao, Cab, H, P, Tela } from '@/ui';

const ESTADO = { parado: 'Ainda não sincronizado.', sincronizando: 'Sincronizando…', 'em-dia': 'Tudo sincronizado.', offline: 'Sem conexão.', 'sem-sessao': 'Sessão encerrada.', erro: 'Erro no servidor.' };
export default function Ajustes() {
  const c = useCores(), l = useLoja(), { definir } = useConta(), [meta, setMeta] = useState(String(l.pref.meta)), n = l.pendentes();
  return <Tela><Cab sobre="Conta" titulo="Ajustes" texto="Sincronização e seus dados neste aparelho." /><View style={{ gap: 10 }}><H tam={20}>Meta diária de questões</H><TextInput accessibilityLabel="Meta diária" value={meta} onChangeText={setMeta} onEndEditing={() => { l.definirMeta(Number(meta)); setMeta(String(l.pref.meta)); }} keyboardType="number-pad" style={{ minHeight: 48, width: 110, borderBottomWidth: 1.5, borderColor: c.omr, backgroundColor: c.tint, borderTopLeftRadius: 5, borderTopRightRadius: 5, paddingHorizontal: 12, fontFamily: F.t, fontSize: 17, color: c.ink }} />
    <H tam={20} style={{ marginTop: 22 }}>Sincronização</H><P cor={c.mut}>{ESTADO[l.sync]} {n ? `${n} ${n === 1 ? 'item espera' : 'itens esperam'} envio.` : ''}{'\n'}{enderecoAtual()}</P>
    {l.sync === 'sem-sessao' ? <Botao principal titulo="Entrar de novo" aoTocar={() => definir(false)} /> : <Botao titulo="Sincronizar agora" aoTocar={() => void l.sincronizar()} />}
    <Botao perigo titulo="Sair e apagar deste aparelho" estilo={{ marginTop: 30 }} aoTocar={() => Alert.alert('Sair deste aparelho?', n ? `${n} itens ainda não foram enviados e serão perdidos.` : 'Seu progresso continua salvo no servidor.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: () => void (async () => { await l.esquecer(); await sair(); definir(false); })() }])} />
    <P tam={14} cor={c.mut} style={{ marginTop: 20 }}>Versão {Constants.expoConfig?.version}</P></View></Tela>;
}
