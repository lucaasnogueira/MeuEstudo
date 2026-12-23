import { BANCO } from '@meuestudo/banco';
import { Loja, type RetornoSync, type Simulado } from '@meuestudo/core';
import { useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';
import { api, lerSessao } from './sessao';

const loja = new Loja({ ler: (k) => Storage.getItem(k), gravar: (k, v) => Storage.setItem(k, v), limpar: async () => { await Storage.clear(); } }, (p) => api<RetornoSync>('/api/sync', p));
const Ctx = createContext<{ dentro: boolean; definir: (d: boolean) => void }>({ dentro: false, definir: () => {} });
export const useConta = () => useContext(Ctx);
export function useLoja() { useSyncExternalStore(loja.assinar, loja.instantaneo); return loja; }

export function ProvedorLoja({ children, aoAbrir }: { children: ReactNode; aoAbrir: () => void }) {
  const [dentro, definir] = useState(false), [pronto, setPronto] = useState(false);
  useEffect(() => {
    void (async () => { const d = await lerSessao().catch(() => false); await loja.carregar(BANCO); definir(d); setPronto(true); aoAbrir(); })();
    const s = AppState.addEventListener('change', (e) => { if (e === 'active' || loja.pendentes()) void loja.sincronizar(); });
    return () => s.remove();
  }, [aoAbrir]);
  useEffect(() => { if (dentro && pronto) void loja.sincronizar(); }, [dentro, pronto]);
  return pronto ? <Ctx.Provider value={{ dentro, definir }}>{children}</Ctx.Provider> : null;
}
export function useIniciar() {
  const router = useRouter();
  return (criar: () => Simulado | null | undefined) => {
    const ir = () => { if (criar()) router.push('/prova'); else Alert.alert('Nenhuma questão atende a esses filtros', 'Amplie as fontes, o assunto ou a situação das questões.'); };
    const s = loja.emAndamento(), n = s ? Object.keys(s.r).length : 0;
    if (n) Alert.alert('Substituir o simulado em andamento?', `“${s!.nome}” tem ${n} ${n === 1 ? 'resposta' : 'respostas'} e ainda não foi corrigido.`, [{ text: 'Voltar', style: 'cancel' }, { text: 'Substituir', style: 'destructive', onPress: ir }]); else ir();
  };
}
