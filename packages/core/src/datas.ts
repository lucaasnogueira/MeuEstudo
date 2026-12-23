const DIA = 864e5;
/** Número do dia no calendário local; imune a horário de verão. */
export const diaDe = (t: number | Date) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DIA); };
export const dataDoDia = (dia: number) => { const d = new Date(dia * DIA); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export const diasAte = (d: { ano: number; mes: number; dia: number }, agora = Date.now()) => Math.max(0, Date.UTC(d.ano, d.mes - 1, d.dia) / DIA - diaDe(agora));
export function relogio(segundos: number) {
  const s = Math.max(0, Math.round(segundos)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (n: number) => String(n).padStart(2, '0');
  return `${h ? `${h}:${p(m)}` : m}:${p(s % 60)}`;
}
export const porcento = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
