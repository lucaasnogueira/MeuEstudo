import { ErroApi } from '@meuestudo/core';
import * as SecureStore from 'expo-secure-store';

let servidor = '', token = '';
export const servidorPadrao = process.env.EXPO_PUBLIC_API_URL ?? '';
export const enderecoAtual = () => servidor || servidorPadrao;
export async function lerSessao() { servidor = (await SecureStore.getItemAsync('servidor')) ?? ''; token = (await SecureStore.getItemAsync('token')) ?? ''; return !!token; }

async function pedir(caminho: string, corpo: unknown, prazo = 90_000): Promise<Response> {
  const aborto = new AbortController(), t = setTimeout(() => aborto.abort(), prazo);
  try {
    const r = await fetch(servidor + caminho, { method: 'POST', signal: aborto.signal, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(corpo) });
    if (!r.ok) throw new ErroApi(r.status, ((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? `Erro ${r.status}`);
    return r;
  } finally { clearTimeout(t); }
}
/** `prazo` em ms: a correção da discursiva pode levar mais que o padrão. */
export const api = async <T,>(caminho: string, corpo: unknown, prazo?: number) => (await (await pedir(caminho, corpo, prazo)).json()) as T;
export const apiTexto = async (caminho: string, corpo: unknown) => (await pedir(caminho, corpo)).text();

export async function entrar(url: string, senha: string) {
  const u = url.trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^\s/]+$/.test(u) && !(__DEV__ && /^http:\/\/[^\s/]+$/.test(u))) throw new Error('Informe o endereço com https://, sem caminho.');
  servidor = u; token = '';
  const r = await api<{ token: string }>('/api/entrar', { senha, aparelho: 'app' });
  token = r.token; await SecureStore.setItemAsync('servidor', u); await SecureStore.setItemAsync('token', token);
}
/** Mantém o endereço para facilitar a próxima entrada. */
export async function sair() { token = ''; await SecureStore.deleteItemAsync('token'); }
