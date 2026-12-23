import type { ReactNode } from 'react';

const P = {
  painel: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  grafico: <><path d="M3 3v18h18" /><path d="M7 16v-4" /><path d="M12 16V8" /><path d="M17 16v-6" /></>,
  caneta: <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  cartas: <><rect x="7" y="3" width="13" height="17" rx="2" /><path d="M4 7v12a2 2 0 0 0 2 2h9" /><path d="m11 11 2 2 3.5-4" /></>,
  simular: <><path d="M9 3h6" /><path d="M10 3v6.5L4.6 18.2A1.8 1.8 0 0 0 6.1 21h11.8a1.8 1.8 0 0 0 1.5-2.8L14 9.5V3" /><path d="M7.5 15h9" /></>,
  revisar: <><path d="M3 12a9 9 0 0 1 15.3-6.4L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.3 6.4L3 16" /><path d="M3 21v-5h5" /></>,
  historico: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  banco: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  ajustes: <><path d="M4 6h10" /><path d="M18 6h2" /><circle cx="16" cy="6" r="2" /><path d="M4 12h4" /><path d="M12 12h8" /><circle cx="10" cy="12" r="2" /><path d="M4 18h12" /><path d="M20 18h0" /><circle cx="18" cy="18" r="2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alvo: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  raio: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  nuvem: <path d="M7 18a5 5 0 1 1 1.2-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z" />,
  seta: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
} satisfies Record<string, ReactNode>;
export type NomeIcone = keyof typeof P;

export function Icone({ nome, tam = 18 }: { nome: NomeIcone; tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[nome]}</svg>;
}

/** Logotipo: quatro bolhas de um cartão-resposta, uma marcada a caneta. */
export function Marca({ tam = 32 }: { tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 32 32" aria-hidden>
    <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#fff" stroke="#e7e4dd" />
    <g fill="none" stroke="#d4402a" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="5" /><circle cx="21.5" cy="10.5" r="5" /><circle cx="10.5" cy="21.5" r="5" /></g>
    <circle cx="21.5" cy="21.5" r="5.9" fill="#1d3fb0" />
  </svg>;
}
