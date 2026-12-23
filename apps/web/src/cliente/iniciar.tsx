'use client';
import type { Simulado } from '@meuestudo/core';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { useLoja } from './loja';

interface Pergunta { titulo: string; texto: string; sim?: string; acao?: () => void }
const Ctx = createContext<(p: Pergunta) => void>(() => {});
export const usePerguntar = () => useContext(Ctx);
export function ProvedorDialogo({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Pergunta | null>(null), ref = useRef<HTMLDialogElement>(null);
  const perguntar = useCallback((x: Pergunta) => { setP(x); requestAnimationFrame(() => { if (!ref.current?.open) ref.current?.showModal(); }); }, []);
  return <Ctx.Provider value={perguntar}>{children}<dialog ref={ref} aria-labelledby="dlg-t"><h2 id="dlg-t">{p?.titulo}</h2><p style={{ marginTop: 10 }}>{p?.texto}</p><div className="row"><button className="b p" onClick={() => { ref.current?.close(); p?.acao?.(); }}>{p?.sim ?? 'Entendi'}</button>{p?.acao && <button className="b" onClick={() => ref.current?.close()}>Voltar</button>}</div></dialog></Ctx.Provider>;
}
/** Cria um simulado, confirmando antes se houver outro em andamento. */
export function useIniciar() {
  const loja = useLoja(), router = useRouter(), perguntar = usePerguntar();
  return (criar: () => Simulado | null | undefined) => {
    const ir = () => { if (criar()) router.push('/prova'); else perguntar({ titulo: 'Nenhuma questão atende a esses filtros', texto: 'Amplie as fontes, o assunto ou a situação das questões.' }); };
    const s = loja.emAndamento(), n = s ? Object.keys(s.r).length : 0;
    if (n) perguntar({ titulo: 'Substituir o simulado em andamento?', texto: `“${s!.nome}” tem ${n} ${n === 1 ? 'resposta' : 'respostas'} e ainda não foi corrigido.`, sim: 'Substituir', acao: ir }); else ir();
  };
}
