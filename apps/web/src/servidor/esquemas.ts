import { IDS_MATERIAS, type Correcao, type MateriaId, type PedidoSync, type Questao } from '@meuestudo/core';
import { z } from 'zod';

const id = z.string().min(1).max(160), ms = z.number().int().min(0).max(4102444800000);
const materia = z.enum(IDS_MATERIAS as [Questao['m'], ...Questao['m'][]]);

export const questao: z.ZodType<Questao> = z.object({
  id: z.string().regex(/^[\w-]{3,80}$/), m: materia, o: z.enum(['s', 'p', 'c', 'g', 'i', 'v']),
  tm: z.string().trim().min(1).max(120), e: z.string().trim().min(5).max(12000),
  a: z.array(z.string().trim().min(1).max(3000)).refine((a) => a.length === 2 || a.length === 5, 'use 2 ou 5 alternativas').refine((a) => new Set(a).size === a.length, 'há alternativas repetidas'),
  g: z.number().int().min(0), c: z.string().max(12000), t: z.string().max(12000).optional(), f: z.string().max(80).optional(),
}).refine((q) => q.g < q.a.length, 'gabarito fora das alternativas');

const simulado = z.object({
  id, nome: z.string().max(200), tipo: z.enum(['completa', 'basicos', 'especificos', 'oficial', 'materia', 'geral', 'revisao', 'relampago']), modo: z.enum(['prova', 'estudo']),
  limite: z.number().int().min(0).max(1440), qs: z.array(id).min(1).max(1000), r: z.record(id, z.number().int().min(0).max(4)), x: z.record(id, z.array(z.number().int().min(0).max(4)).max(5)),
  duvidas: z.array(id).max(1000), atual: z.number().int().min(0).max(1000), segundos: z.number().min(0).max(10_000_000), criadoEm: ms, concluidoEm: ms.nullable(), descartado: z.boolean(), atualizadoEm: ms,
});
const textos = (max: number) => z.array(z.string().max(2000)).max(max);
const nota = (max: number) => z.object({ nota: z.number().min(0).max(max), comentario: z.string().max(4000) });
export const correcao: z.ZodType<Correcao> = z.object({
  nota: z.number().min(0).max(30), conteudo: nota(18), fundamentacao: nota(6), expressao: nota(6),
  espelho: textos(20), pontosFortes: textos(20), faltou: textos(20), errosJuridicos: textos(20), dispositivos: textos(30), modelo: z.string().max(12000), corrigidaEm: ms,
});
const discursiva = z.object({
  id, tema: z.string().min(10).max(6000), assunto: z.string().max(160), texto: z.string().max(20000), segundos: z.number().min(0).max(10_000_000),
  criadoEm: ms, entregueEm: ms.nullable(), correcao: correcao.nullable(), descartada: z.boolean(), atualizadoEm: ms,
});
export const pedidoSync: z.ZodType<PedidoSync> = z.object({
  cursor: z.number().int().min(0),
  respostas: z.array(z.object({ id: z.string().min(1).max(320), q: id, m: materia, alt: z.number().int().min(0).max(4), ok: z.boolean(), t: ms })).max(500),
  simulados: z.array(simulado).max(50),
  preferencias: z.object({ favoritas: z.array(id).max(10000), sinalizadas: z.array(id).max(10000), meta: z.number().int().min(5).max(300), atualizadoEm: ms,
    perfil: z.object({ nome: z.string().max(60), objetivo: z.string().max(120), nivel: z.enum(['iniciante', 'intermediario', 'avancado']), horas: z.number().min(0.5).max(16), dias: z.array(z.number().int().min(0).max(6)).max(7), criadoEm: ms }).nullable().optional(),
    jogo: z.object({ xp: z.number().int().min(0).max(1e9), partidas: z.number().int().min(0).max(1e7), recordes: z.record(z.string().max(40), z.number().int().min(0).max(1e8)) }).nullable().optional(),
  }).nullable(),
  discursivas: z.array(discursiva).max(20).optional(),
});
export const pedidoGerar: z.ZodType<{ materia: MateriaId; assunto: string }> = z.object({ materia, assunto: z.string().max(120) });
export const respostaIa = z.array(z.object({ assunto: z.string(), enunciado: z.string(), alternativas: z.array(z.string()).length(5), correta: z.number().int().min(0).max(4), comentario: z.string() }));
export const pedidoTema: z.ZodType<{ assunto: string }> = z.object({ assunto: z.string().max(160) });
export const pedidoCorrigir: z.ZodType<{ tema: string; texto: string }> = z.object({ tema: z.string().min(10).max(6000), texto: z.string().trim().min(1, 'escreva a resposta').max(20000) });
