import type { Questao } from '@meuestudo/core';
import adm from '../dados/q-adm.json';
import adu from '../dados/q-adu.json';
import con from '../dados/q-con.json';
import ctb from '../dados/q-ctb.json';
import dad from '../dados/q-dad.json';
import ges from '../dados/q-ges.json';
import ing from '../dados/q-ing.json';
import leg from '../dados/q-leg.json';
import por from '../dados/q-por.json';
import rlm from '../dados/q-rlm.json';
import tri from '../dados/q-tri.json';

/** Banco completo, embutido no app do celular para funcionar sem internet. */
export const BANCO = [por, ing, rlm, con, adm, ges, dad, ctb, tri, leg, adu].flat() as Questao[];
