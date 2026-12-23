import type { Discursiva, PedidoSync, Resposta, RetornoSync, Simulado } from '@meuestudo/core';
import { beforeAll, describe, expect, it } from 'vitest';

// Apaga os dados do banco apontado: use um banco só de testes.
const url = process.env.TEST_DATABASE_URL;
const pedido = (p: Partial<PedidoSync> = {}): PedidoSync => ({ cursor: 0, respostas: [], simulados: [], preferencias: null, ...p });
const resp = (i: number): Resposta => ({ id: `s:q${i}`, q: `q${i}`, m: 'por', alt: 1, ok: true, t: 1_800_000_000_000 + i });

describe.skipIf(!url)('sincronização no PostgreSQL', () => {
  let sincronizar: (p: PedidoSync) => Promise<RetornoSync>;
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    const { db } = await import('@/servidor/db');
    await db().$executeRawUnsafe('TRUNCATE "Resposta", "Simulado", "Preferencia", "Questao", "Discursiva", "TentativaLogin"');
    ({ sincronizar } = await import('@/servidor/sync'));
  });
  it('pagina sem perder nem repetir', async () => {
    for (let i = 0; i < 2500; i += 500) await sincronizar(pedido({ respostas: Array.from({ length: 500 }, (_, k) => resp(i + k)) }));
    const ids: string[] = []; let cursor = 0, mais = true, voltas = 0;
    while (mais && voltas++ < 10) { const r = await sincronizar(pedido({ cursor })); ids.push(...r.respostas.map((x) => x.id)); cursor = r.cursor; mais = r.mais; }
    expect(ids).toHaveLength(2500); expect(new Set(ids).size).toBe(2500); expect((await sincronizar(pedido({ cursor }))).respostas).toEqual([]);
  });
  it('reenviar não duplica', async () => { const { cursor } = await ate(); const r = await sincronizar(pedido({ cursor, respostas: [resp(1), resp(9999)] })); expect(r.respostas.map((x) => x.id)).toEqual(['s:q9999']); });
  it('no simulado vence a versão mais recente', async () => {
    const s: Simulado = { id: 'a', nome: 'n', tipo: 'geral', modo: 'prova', limite: 0, qs: ['q1'], r: { q1: 2 }, x: {}, duvidas: [], atual: 0, segundos: 9, criadoEm: 1, concluidoEm: null, descartado: false, atualizadoEm: 10 };
    const { cursor } = await ate(); await sincronizar(pedido({ simulados: [s] })); await sincronizar(pedido({ simulados: [{ ...s, segundos: 1, atualizadoEm: 5 }] }));
    expect((await sincronizar(pedido({ cursor }))).simulados).toEqual([s]);
  });
  it('na discursiva vence a versão mais recente', async () => {
    const d: Discursiva = { id: 'd1', tema: 'Tema de teste suficientemente longo', assunto: 'x', texto: 'resposta', segundos: 60, criadoEm: 1, entregueEm: null, correcao: null, descartada: false, atualizadoEm: 10 };
    const { cursor } = await ate(); await sincronizar(pedido({ discursivas: [d] })); await sincronizar(pedido({ discursivas: [{ ...d, texto: 'velha', atualizadoEm: 5 }] }));
    expect((await sincronizar(pedido({ cursor }))).discursivas).toEqual([d]);
  });
  async function ate() { let r = await sincronizar(pedido()); while (r.mais) r = await sincronizar(pedido({ cursor: r.cursor })); return r; }
});
