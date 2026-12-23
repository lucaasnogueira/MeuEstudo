import { NextResponse } from 'next/server';
import { pedidoSync } from '@/servidor/esquemas';
import { rota } from '@/servidor/rota';
import { sincronizar } from '@/servidor/sync';
export const maxDuration = 30;
export const POST = rota(async (p) => NextResponse.json(await sincronizar(p)), pedidoSync);
