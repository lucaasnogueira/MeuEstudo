import 'server-only';
import type { Discursiva, MateriaId, PedidoSync, Preferencias, Questao, RetornoSync, Simulado } from '@meuestudo/core';
import { db } from './db';

const TAM = { respostas: 1000, simulados: 100, questoes: 300, discursivas: 50 };
const TRAVA = 727001;

/** Toda escrita que recebe `seq` passa por aqui: a mesma trava do sync impede um `seq` menor de aparecer depois de o cursor passar. */
export function comTrava<T>(f: (tx: Parameters<Parameters<ReturnType<typeof db>['$transaction']>[0]>[0]) => Promise<T>): Promise<T> {
  return db().$transaction(async (tx) => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TRAVA})`; return f(tx); }, { timeout: 20000 });
}

export async function sincronizar(p: PedidoSync): Promise<RetornoSync> {
  return db().$transaction(async (tx) => {
    // um envio por vez: garante que nenhum `seq` menor apareça depois de o cursor ter passado
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TRAVA})`;
    if (p.respostas.length) await tx.resposta.createMany({ skipDuplicates: true, data: p.respostas.map((r) => ({ id: r.id, questao: r.q, materia: r.m, alternativa: r.alt, certa: r.ok, em: new Date(r.t) })) });
    for (const s of p.simulados) await tx.$executeRaw`
      INSERT INTO "Simulado" ("id", "dados", "atualizadoEm") VALUES (${s.id}, ${JSON.stringify(s)}::jsonb, ${BigInt(s.atualizadoEm)})
      ON CONFLICT ("id") DO UPDATE SET "dados" = EXCLUDED."dados", "atualizadoEm" = EXCLUDED."atualizadoEm" WHERE "Simulado"."atualizadoEm" < EXCLUDED."atualizadoEm"`;
    for (const d of p.discursivas ?? []) await tx.$executeRaw`
      INSERT INTO "Discursiva" ("id", "dados", "atualizadoEm") VALUES (${d.id}, ${JSON.stringify(d)}::jsonb, ${BigInt(d.atualizadoEm)})
      ON CONFLICT ("id") DO UPDATE SET "dados" = EXCLUDED."dados", "atualizadoEm" = EXCLUDED."atualizadoEm" WHERE "Discursiva"."atualizadoEm" < EXCLUDED."atualizadoEm"`;
    if (p.preferencias) await tx.$executeRaw`
      INSERT INTO "Preferencia" ("id", "dados", "atualizadoEm") VALUES (1, ${JSON.stringify(p.preferencias)}::jsonb, ${BigInt(p.preferencias.atualizadoEm)})
      ON CONFLICT ("id") DO UPDATE SET "dados" = EXCLUDED."dados", "atualizadoEm" = EXCLUDED."atualizadoEm" WHERE "Preferencia"."atualizadoEm" < EXCLUDED."atualizadoEm"`;

    const de = { where: { seq: { gt: BigInt(p.cursor) } }, orderBy: { seq: 'asc' as const } };
    const rs = await tx.resposta.findMany({ ...de, take: TAM.respostas });
    const ss = await tx.simulado.findMany({ ...de, take: TAM.simulados });
    const qs = await tx.questao.findMany({ ...de, take: TAM.questoes });
    const ds = await tx.discursiva.findMany({ ...de, take: TAM.discursivas });
    const pf = await tx.preferencia.findFirst(de);

    // se alguma lista veio cheia, o cursor para no menor último `seq` e o resto fica para a próxima página
    const cheias = [rs.length === TAM.respostas && rs.at(-1)!.seq, ss.length === TAM.simulados && ss.at(-1)!.seq, qs.length === TAM.questoes && qs.at(-1)!.seq, ds.length === TAM.discursivas && ds.at(-1)!.seq].filter((x): x is bigint => typeof x === 'bigint');
    const teto = cheias.length ? cheias.reduce((a, b) => (a < b ? a : b)) : null;
    const cabe = (x: { seq: bigint }) => teto === null || x.seq <= teto;
    const ultimo = [...rs, ...ss, ...qs, ...ds, ...(pf ? [pf] : [])].filter(cabe).reduce((m, x) => (x.seq > m ? x.seq : m), BigInt(p.cursor));
    return {
      cursor: Number(ultimo), mais: teto !== null,
      respostas: rs.filter(cabe).map((r) => ({ id: r.id, q: r.questao, m: r.materia as MateriaId, alt: r.alternativa, ok: r.certa, t: r.em.getTime() })),
      simulados: ss.filter(cabe).map((s) => s.dados as unknown as Simulado),
      preferencias: pf && cabe(pf) ? (pf.dados as unknown as Preferencias) : null,
      questoes: qs.filter(cabe).map((q) => ({ id: q.id, q: q.dados as unknown as Questao | null })),
      discursivas: ds.filter(cabe).map((d) => d.dados as unknown as Discursiva),
    };
  }, { timeout: 20000 });
}
