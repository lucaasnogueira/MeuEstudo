'use client';
import { CONCURSO, diasAte } from '@meuestudo/core';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ProvedorDialogo } from '@/cliente/iniciar';
import { ProvedorLoja, useLoja } from '@/cliente/loja';
import { Icone, Marca, type NomeIcone } from './icones';

const MENU: [string, string, NomeIcone][] = [['/', 'Painel', 'painel'], ['/desempenho', 'Desempenho', 'grafico'], ['/simular', 'Simular', 'simular'], ['/discursiva', 'Discursiva', 'caneta'], ['/cartas', 'Cartas', 'cartas'], ['/revisar', 'Revisar', 'revisar'], ['/historico', 'Histórico', 'historico'], ['/banco', 'Banco de questões', 'banco']];
const CONTA: [string, string, NomeIcone][] = [['/perfil', 'Perfil', 'perfil'], ['/ajustes', 'Ajustes', 'ajustes']];
const PAI: Record<string, string> = { '/prova': '/simular', '/resultado': '/historico' };
const SYNC = { parado: ['', 'Local'], sincronizando: ['vai', 'Sincronizando'], 'em-dia': ['ok', 'Sincronizado'], offline: ['mal', 'Sem conexão'], 'sem-sessao': ['mal', 'Sessão encerrada'], erro: ['mal', 'Erro ao sincronizar'] } as const;

export const iniciais = (nome?: string) => (nome ?? '').trim().split(/\s+/).filter(Boolean).map((p) => p[0]!).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase() || 'ME';

function Aviso() {
  const l = useLoja(), n = l.pendentes();
  if (l.sync === 'sem-sessao') return <div className="aviso alerta row entre" role="status"><span>Sua sessão terminou. O que você fizer fica salvo neste aparelho até entrar de novo.</span><a className="b" href="/entrar">Entrar</a></div>;
  if (l.sync === 'offline' || l.sync === 'erro') return <div className="aviso row entre" role="status"><span>{l.sync === 'offline' ? 'Sem conexão.' : 'O servidor não respondeu como esperado.'} {n > 0 ? 'Suas respostas estão salvas neste aparelho e serão enviadas depois.' : ''}</span><button className="b" onClick={() => void l.sincronizar()}>Tentar agora</button></div>;
  return null;
}

function Rodape({ atual }: { atual: string }) {
  const l = useLoja(), p = l.pref.perfil, [cls, txt] = SYNC[l.sync];
  return <div className="pe">
    <div className="contagem"><span>Prova objetiva</span><b>{diasAte(CONCURSO.prova)} dias</b></div>
    <Link className="eu" href="/perfil" aria-current={atual === '/perfil' ? 'page' : undefined}><span className="avatar" aria-hidden>{iniciais(p?.nome)}</span><span><b>{p?.nome || 'Criar perfil'}</b><small><i className={`ponto ${cls}`} />{txt}</small></span></Link>
  </div>;
}

export function Casca({ children }: { children: ReactNode }) {
  const c = usePathname(), base = `/${c.split('/')[1] ?? ''}`, atual = PAI[base] ?? base;
  const link = ([h, t, i]: [string, string, NomeIcone]) => <Link key={h} href={h} aria-current={atual === h ? 'page' : undefined}><Icone nome={i} />{t}</Link>;
  return <ProvedorLoja><ProvedorDialogo><div className="app">
    <aside className="lateral">
      <Link className="marca" href="/"><Marca /><span><b>MeuEstudo</b><small>ATRFB 2027</small></span></Link>
      <nav aria-label="Seções"><span className="rotulo">Estudo</span>{MENU.map(link)}<span className="rotulo">Conta</span>{CONTA.map(link)}</nav>
      <Rodape atual={atual} />
    </aside>
    <div className="conteudo"><main className="w"><Aviso />{children}</main></div>
  </div></ProvedorDialogo></ProvedorLoja>;
}
