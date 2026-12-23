import { useColorScheme } from 'react-native';

/** Mesmo sistema da web: papel, tinta vermelha do formulário (estrutura), caneta azul (o que você marca). */
const claro = {
  bg: '#ffffff', bg2: '#f7f6f4', ink: '#17151a', mut: '#66626b', sutil: '#94909a', fio: '#ebe8e4',
  omr: '#d4402a', line: '#efc2b8', tint: '#fcefec', campo: '#cf3b25', topo: '#ffffff',
  pen: '#1d3fb0', pent: '#e9edfb', on: '#ffffff',
  ok: '#127a42', okt: '#e7f6ed', bad: '#c4261c', badt: '#fdeceb', warn: '#b06a00',
  /** gráficos: certas × erradas e domínio do banco; validados para daltonismo neste fundo */
  gOk: '#2d4fd6', gErr: '#c62a1f', gRev: '#8b9ff0', gAce: '#2d4fd6',
};
const escuro: typeof claro = {
  bg: '#131115', bg2: '#1a181d', ink: '#f1eef1', mut: '#a7a1ab', sutil: '#6f6a74', fio: '#2a272e',
  omr: '#ff6e54', line: '#5b2b24', tint: '#2a1715', campo: '#2a1210', topo: '#ffcfc4',
  pen: '#86a2ff', pent: '#1b2240', on: '#0e1430',
  ok: '#55d08f', okt: '#112a1c', bad: '#ff8378', badt: '#34181a', warn: '#f2b14d',
  gOk: '#4f6ef7', gErr: '#e5484d', gRev: '#7d93f5', gAce: '#3d5ae0',
};
export type Cores = typeof claro;
export const useCores = (): Cores => (useColorScheme() === 'dark' ? escuro : claro);
/** t: texto · b: texto forte · h: títulos · s: rótulos e botões */
export const F = { t: 'Archivo_400Regular', b: 'Archivo_600SemiBold', h: 'Archivo_800ExtraBold', s: 'Archivo_600SemiBold' };
