'use client';
import { ErroApi, IDS_MATERIAS, Loja, type Questao, type RetornoSync } from '@meuestudo/core';
import { clear, createStore, get, set } from 'idb-keyval';
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

export async function api<T>(caminho: string, corpo?: unknown, metodo = 'POST'): Promise<T> {
  const r = await fetch(caminho, { method: metodo, headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  if (!r.ok) throw new ErroApi(r.status, ((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? `Erro ${r.status}`);
  return (await r.json()) as T;
}

let unica: Loja | undefined;
function obter() {
  if (!unica) {
    const s = createStore('meuestudo', 'estudo');
    unica = new Loja({ ler: async (k) => (await get<string>(k, s)) ?? null, gravar: (k, v) => set(k, v, s), limpar: () => clear(s) }, (p) => api<RetornoSync>('/api/sync', p));
  }
  return unica;
}
async function baixarBanco(progresso: (n: number) => void) {
  let n = 0;
  return (await Promise.all(IDS_MATERIAS.map(async (m) => { const r = await fetch(`/conteudo/q-${m}.json`); if (!r.ok) throw new ErroApi(r.status, 'banco'); const q = (await r.json()) as Questao[]; progresso(++n); return q; }))).flat();
}

const Ctx = createContext<Loja | null>(null);
/** Devolve a loja e redesenha o componente a cada mudança. */
export function useLoja() {
  const l = useContext(Ctx); if (!l) throw new Error('useLoja fora do provedor');
  useSyncExternalStore(l.assinar, l.instantaneo, l.instantaneo);
  return l;
}

let inicio: Promise<void> | undefined;
export function ProvedorLoja({ children }: { children: ReactNode }) {
  const [n, setN] = useState(0), [estado, setEstado] = useState<'carregando' | 'pronta' | 'falha' | 'outra-aba'>('carregando');
  const loja = typeof window === 'undefined' ? null : obter();
  useEffect(() => {
    const l = obter();
    inicio ??= baixarBanco(setN).then((b) => l.carregar(b));
    inicio.then(() => { setEstado((e) => (e === 'outra-aba' ? e : 'pronta')); void l.sincronizar(); }, (e) => { inicio = undefined; if (e instanceof ErroApi && e.status === 401) location.href = '/entrar'; else setEstado('falha'); });
    // uma aba por vez: duas cópias em memória gravando no mesmo lugar se sobrescreveriam
    const canal = new BroadcastChannel('meuestudo'), eu = Math.random().toString(36);
    canal.onmessage = (e) => { if (e.data !== eu) setEstado('outra-aba'); }; canal.postMessage(eu);
    const voltar = () => { if (document.visibilityState === 'visible' || l.pendentes()) void l.sincronizar(); }, rede = () => void l.sincronizar();
    document.addEventListener('visibilitychange', voltar); addEventListener('online', rede);
    return () => { canal.close(); document.removeEventListener('visibilitychange', voltar); removeEventListener('online', rede); };
  }, []);
  if (estado === 'outra-aba') return <div className="entrar"><div><h1>Aberto em outra aba</h1><p className="mut" style={{ marginTop: 10 }}>O estudo continua na aba mais recente.</p><button className="b p" onClick={() => location.reload()}>Usar esta aba</button></div></div>;
  if (estado === 'falha') return <div className="entrar"><div><h1>Não foi possível carregar o banco</h1><p className="mut" style={{ marginTop: 10 }}>Confira a conexão e tente de novo.</p><button className="b p" onClick={() => location.reload()}>Tentar de novo</button></div></div>;
  if (estado === 'carregando' || !loja) return <div className="entrar"><div><div className="girando" aria-hidden><i /><i /><i /><i /><i /></div><h1>Preparando seu estudo</h1><p className="mut" role="status" style={{ marginTop: 8 }}>Carregando o banco: {n} de {IDS_MATERIAS.length} matérias</p><div className="trilho" style={{ marginTop: 18 }}><i style={{ width: `${(n / IDS_MATERIAS.length) * 100}%` }} /></div></div></div>;
  return <Ctx.Provider value={loja}>{children}</Ctx.Provider>;
}
