import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = { title: { default: 'MeuEstudo', template: '%s | MeuEstudo' }, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };
const tema = `try{const t=localStorage.getItem('tema');if(t)document.documentElement.dataset.tema=t}catch{}`;
export default function Raiz({ children }: { children: ReactNode }) {
  return <html lang="pt-BR" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: tema }} /></head><body>{children}</body></html>;
}
