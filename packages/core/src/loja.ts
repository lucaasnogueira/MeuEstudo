import { CONCURSO, FONTES_PADRAO, IDS_MATERIAS, MATERIA } from './concurso';
import { diaDe } from './datas';
import { chaveRecorde, resumo, type Partida } from './jogo';
import { aplicar, montarFichas, ordemRespostas, venceu, type Ficha } from './revisao';
import { blocoDaProva, distribuir, embaralhar, provaOficial, sortear, sortearConjunto, type Contexto, type Filtro } from './sorteio';
import type { AlteracaoQuestao, Correcao, Discursiva, MateriaId, Modo, PedidoSync, Perfil, Preferencias, Questao, Resposta, RetornoSync, Simulado, TipoSimulado } from './tipos';

/** Armazenamento local: IndexedDB na web, SQLite no celular. */
export interface Kv { ler(chave: string): Promise<string | null>; gravar(chave: string, valor: string): Promise<void>; limpar(): Promise<void> }
export type Sincronizador = (p: PedidoSync) => Promise<RetornoSync>;
export class ErroApi extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }

export type EstadoSync = 'parado' | 'sincronizando' | 'em-dia' | 'offline' | 'sem-sessao' | 'erro';
export type Predefinido = 'completa' | 'basicos' | 'especificos' | 'oficial-m' | 'oficial-t' | 'relampago' | 'revisao' | 'favoritas';

const LOTE = 400;
const PREF0: Preferencias = { favoritas: [], sinalizadas: [], meta: 40, atualizadoEm: 0 };
const vazio = <T,>(f: () => T) => Object.fromEntries(IDS_MATERIAS.map((m) => [m, f()])) as Record<MateriaId, T>;

/**
 * Estado do estudo, local primeiro. Tudo é gravado no aparelho na hora e enviado depois.
 * As respostas são imutáveis: as fichas de revisão e as estatísticas são recalculadas a partir delas,
 * por isso dois aparelhos que sincronizam chegam sempre ao mesmo resultado.
 */
export class Loja {
  porMateria = vazio<Questao[]>(() => []);
  questoes = new Map<string, Questao>();
  respostas = new Map<string, Resposta>();
  fichas = new Map<string, Ficha>();
  simulados = new Map<string, Simulado>();
  discursivas = new Map<string, Discursiva>();
  pref: Preferencias = { ...PREF0 };
  sync: EstadoSync = 'parado';
  pronta = false;
  versao = 0;

  private originais = new Map<string, Questao>();
  private alteradas = new Map<string, Questao>();
  private cursor = 0;
  private pendR = new Set<string>();
  private pendS = new Set<string>();
  private pendD = new Set<string>();
  private pendP = false;
  private ouvintes = new Set<() => void>();
  private sujas = new Set<string>();
  private gravacao: Promise<void> = Promise.resolve();
  private emCurso: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private kv: Kv, private enviar: Sincronizador) {}

  assinar = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f); }; };
  instantaneo = () => this.versao;
  private avisar() { this.versao++; this.ouvintes.forEach((f) => f()); }

  // ---------- carga e gravação ----------
  async carregar(banco: Questao[]) {
    this.originais = new Map(banco.map((q) => [q.id, q]));
    const [alt, meta, pref, sims, disc, ...resp] = await Promise.all(['questoes', 'meta', 'pref', 'simulados', 'discursivas', ...IDS_MATERIAS.map((m) => `resp:${m}`)].map((k) => this.json(k)));
    this.alteradas = new Map(((alt as Questao[]) ?? []).map((q) => [q.id, q]));
    const x = meta as { cursor: number; r: string[]; s: string[]; d?: string[]; p: boolean } | null;
    if (x) { this.cursor = x.cursor; this.pendR = new Set(x.r); this.pendS = new Set(x.s); this.pendD = new Set(x.d ?? []); this.pendP = x.p; }
    if (pref) this.pref = pref as Preferencias;
    this.simulados = new Map(((sims as Simulado[]) ?? []).map((s) => [s.id, s]));
    this.discursivas = new Map(((disc as Discursiva[]) ?? []).map((d) => [d.id, d]));
    this.respostas = new Map((resp as (Resposta[] | null)[]).flatMap((r) => r ?? []).map((r) => [r.id, r]));
    this.fichas = montarFichas(this.respostas.values());
    this.indexar(); this.pronta = true; this.avisar();
  }
  private async json(k: string): Promise<unknown> { const v = await this.kv.ler(k); if (!v) return null; try { return JSON.parse(v); } catch { return null; } }
  private indexar() {
    this.questoes = new Map([...this.originais, ...this.alteradas]);
    this.porMateria = vazio<Questao[]>(() => []);
    for (const q of this.questoes.values()) this.porMateria[q.m]?.push(q);
  }
  private marcar(...ks: string[]) { ks.forEach((k) => this.sujas.add(k)); this.gravacao = this.gravacao.then(() => this.descarregar()).catch(() => {}); }
  private async descarregar() {
    const ks = [...this.sujas]; this.sujas.clear();
    if (!ks.length) return;
    const valor = (k: string): unknown => {
      if (k === 'questoes') return [...this.alteradas.values()];
      if (k === 'pref') return this.pref;
      if (k === 'simulados') return [...this.simulados.values()];
      if (k === 'discursivas') return [...this.discursivas.values()];
      return [...this.respostas.values()].filter((r) => r.m === k.slice(5));
    };
    // dados antes dos metadados: se o app fechar no meio, o cursor antigo refaz a busca e nada se perde
    try {
      await Promise.all(ks.filter((k) => k !== 'meta').map((k) => this.kv.gravar(k, JSON.stringify(valor(k)))));
      await this.kv.gravar('meta', JSON.stringify({ cursor: this.cursor, r: [...this.pendR], s: [...this.pendS], d: [...this.pendD], p: this.pendP }));
    } catch (e) { ks.forEach((k) => this.sujas.add(k)); throw e; }
  }
  /** Espera as gravações locais pendentes. */
  gravado = () => this.gravacao;

  // ---------- consulta ----------
  questao = (id: string) => this.questoes.get(id);
  original = (id: string) => this.originais.get(id);
  foiAlterada = (id: string) => this.alteradas.has(id) && this.originais.has(id);
  contexto(): Contexto { return { porMateria: this.porMateria, fichas: this.fichas, favoritas: new Set(this.pref.favoritas), sinalizadas: new Set(this.pref.sinalizadas) }; }
  emAndamento() { return [...this.simulados.values()].filter((s) => !s.concluidoEm && !s.descartado).sort((a, b) => b.atualizadoEm - a.atualizadoEm)[0]; }
  concluidos() { return [...this.simulados.values()].filter((s) => s.concluidoEm && !s.descartado).sort((a, b) => b.concluidoEm! - a.concluidoEm!); }
  paraRevisar() { const hoje = diaDe(Date.now()), fora = new Set(this.pref.sinalizadas); return [...this.questoes.values()].filter((q) => !fora.has(q.id) && venceu(this.fichas.get(q.id), hoje)); }
  assuntos(m: MateriaId) {
    const c = new Map<string, number>();
    for (const q of this.porMateria[m]) if (q.o !== 'v') c.set(q.tm, (c.get(q.tm) ?? 0) + 1);
    return [...c].map(([nome, n]) => ({ nome, n })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  }
  pendentes() { return this.pendR.size + this.pendS.size + this.pendD.size + (this.pendP ? 1 : 0); }

  // ---------- simulados ----------
  /** Cria o simulado e descarta o que estava em andamento. Devolve null se não houver questões. */
  criar(nome: string, qs: Questao[], o: { tipo: TipoSimulado; modo?: Modo; limite?: number }): Simulado | null {
    if (!qs.length) return null;
    const atual = this.emAndamento(); if (atual) this.mudar(atual.id, { descartado: true });
    const t = Date.now();
    const s: Simulado = { id: t.toString(36) + Math.random().toString(36).slice(2, 8), nome, tipo: o.tipo, modo: o.modo ?? 'prova', limite: o.limite ?? 0, qs: qs.map((q) => q.id), r: {}, x: {}, duvidas: [], atual: 0, segundos: 0, criadoEm: t, concluidoEm: null, descartado: false, atualizadoEm: t };
    this.simulados.set(s.id, s); this.pendS.add(s.id); this.marcar('simulados'); this.avisar(); this.agendar();
    return s;
  }
  predefinido(k: Predefinido) {
    const c = this.contexto(), min = CONCURSO.minutosPorTurno;
    switch (k) {
      case 'completa': return this.criar('Prova completa', blocoDaProva(c), { tipo: 'completa', limite: min * 2 });
      case 'basicos': return this.criar('Manhã: básicos', blocoDaProva(c, 1), { tipo: 'basicos', limite: min });
      case 'especificos': return this.criar('Tarde: específicos', blocoDaProva(c, 2), { tipo: 'especificos', limite: min });
      case 'oficial-m': return this.criar('Prova oficial 2022, manhã', provaOficial(this.questoes.values(), 'm'), { tipo: 'oficial', limite: 270 });
      case 'oficial-t': return this.criar('Prova oficial 2022, tarde', provaOficial(this.questoes.values(), 't'), { tipo: 'oficial', limite: 270 });
      case 'relampago': return this.criar('Certo ou errado', embaralhar(IDS_MATERIAS.flatMap((m) => sortear(c, m, 4, { fontes: ['v'] }))).slice(0, 30), { tipo: 'relampago', modo: 'estudo' });
      case 'revisao': return this.criar('Revisão do dia', embaralhar(this.paraRevisar()).slice(0, 40), { tipo: 'revisao', modo: 'estudo' });
      case 'favoritas': return this.criar('Favoritas', embaralhar(this.pref.favoritas.flatMap((i) => this.questao(i) ?? [])), { tipo: 'revisao', modo: 'estudo' });
    }
  }
  treinar(m: MateriaId, assunto?: string, n = 20) {
    return this.criar(assunto ? `${MATERIA[m].nome}: ${assunto}` : MATERIA[m].nome, sortear(this.contexto(), m, n, { assunto, fontes: [...FONTES_PADRAO, 'p'] }), { tipo: 'materia', modo: 'estudo' });
  }
  montar(ids: MateriaId[], n: number, modo: Modo, f: Filtro) {
    const qs = sortearConjunto(this.contexto(), distribuir(ids, n), f), so = ids.length === 1 ? MATERIA[ids[0]!].nome : '';
    return this.criar(so ? so + (f.assunto ? `: ${f.assunto}` : '') : ids.length === IDS_MATERIAS.length ? 'Simulado geral' : `Simulado com ${ids.length} matérias`, qs, { tipo: so ? 'materia' : 'geral', modo, limite: modo === 'prova' ? Math.round(qs.length * 2.5) : 0 });
  }
  refazerErradas(id: string) {
    const s = this.simulados.get(id); if (!s) return null;
    return this.criar(`Erradas de ${s.nome}`, s.qs.flatMap((i) => { const q = this.questao(i); return q && s.r[i] !== q.g ? [q] : []; }), { tipo: 'revisao', modo: 'estudo' });
  }
  private mudar(id: string, p: Partial<Simulado>, enviar = true) {
    const s = this.simulados.get(id); if (!s) return;
    this.simulados.set(id, { ...s, ...p, atualizadoEm: Math.max(Date.now(), s.atualizadoEm + 1) });
    this.pendS.add(id); this.marcar('simulados'); this.avisar(); if (enviar) this.agendar();
  }
  marcarAlternativa(id: string, qid: string, alt: number) {
    const s = this.simulados.get(id), q = this.questao(qid);
    if (!s || !q || s.concluidoEm || alt < 0 || alt >= q.a.length) return;
    if (s.modo === 'estudo') { if (s.r[qid] !== undefined) return; this.registrar(s.id, q, alt); this.mudar(id, { r: { ...s.r, [qid]: alt } }); return; }
    const r = { ...s.r }; if (r[qid] === alt) delete r[qid]; else r[qid] = alt;
    this.mudar(id, { r });
  }
  riscar(id: string, qid: string, alt: number) { const s = this.simulados.get(id); if (!s) return; const v = s.x[qid] ?? []; this.mudar(id, { x: { ...s.x, [qid]: v.includes(alt) ? v.filter((k) => k !== alt) : [...v, alt] } }, false); }
  alternarDuvida(id: string, qid: string) { const s = this.simulados.get(id); if (s) this.mudar(id, { duvidas: s.duvidas.includes(qid) ? s.duvidas.filter((q) => q !== qid) : [...s.duvidas, qid] }, false); }
  irPara(id: string, i: number) { const s = this.simulados.get(id); if (s) this.mudar(id, { atual: Math.max(0, Math.min(s.qs.length - 1, i)) }, false); }
  salvarTempo(id: string, segundos: number) { const s = this.simulados.get(id); if (s && !s.concluidoEm && segundos > s.segundos) this.mudar(id, { segundos }, false); }
  finalizar(id: string, segundos?: number) {
    const s = this.simulados.get(id); if (!s || s.concluidoEm) return;
    if (s.modo === 'prova') for (const [qid, alt] of Object.entries(s.r)) { const q = this.questao(qid); if (q) this.registrar(id, q, alt); }
    this.mudar(id, { concluidoEm: Date.now(), segundos: Math.max(s.segundos, segundos ?? 0) });
    void this.sincronizar();
  }
  private registrar(sim: string, q: Questao, alt: number) {
    const r: Resposta = { id: `${sim}:${q.id}`, q: q.id, m: q.m, alt, ok: alt === q.g, t: Date.now() };
    if (this.respostas.has(r.id)) return;
    this.respostas.set(r.id, r); this.fichas.set(q.id, aplicar(this.fichas.get(q.id), r)); this.pendR.add(r.id); this.marcar(`resp:${q.m}`);
  }

  // ---------- discursivas ----------
  /** Treinos de discursiva, do mais recente para o mais antigo. */
  listaDiscursivas() { return [...this.discursivas.values()].filter((d) => !d.descartada).sort((a, b) => b.criadoEm - a.criadoEm); }
  criarDiscursiva(tema: string, assunto: string): Discursiva {
    const t = Date.now(), d: Discursiva = { id: `d${t.toString(36)}${Math.random().toString(36).slice(2, 8)}`, tema, assunto, texto: '', segundos: 0, criadoEm: t, entregueEm: null, correcao: null, descartada: false, atualizadoEm: t };
    this.discursivas.set(d.id, d); this.pendD.add(d.id); this.marcar('discursivas'); this.avisar(); this.agendar();
    return d;
  }
  private mudarD(id: string, p: Partial<Discursiva>) {
    const d = this.discursivas.get(id); if (!d) return;
    this.discursivas.set(id, { ...d, ...p, atualizadoEm: Math.max(Date.now(), d.atualizadoEm + 1) });
    this.pendD.add(id); this.marcar('discursivas'); this.avisar(); this.agendar();
  }
  /** Rascunho: só enquanto não foi entregue. */
  escreverDiscursiva(id: string, texto: string, segundos: number) { const d = this.discursivas.get(id); if (d && !d.entregueEm) this.mudarD(id, { texto: texto.slice(0, 20000), segundos: Math.max(d.segundos, Math.round(segundos)) }); }
  entregarDiscursiva(id: string, segundos: number) { const d = this.discursivas.get(id); if (d && !d.entregueEm) this.mudarD(id, { entregueEm: Date.now(), segundos: Math.max(d.segundos, Math.round(segundos)) }); }
  /** Reabre para reescrever: apaga a correção anterior. */
  reabrirDiscursiva(id: string) { const d = this.discursivas.get(id); if (d?.entregueEm) this.mudarD(id, { entregueEm: null, correcao: null }); }
  corrigirDiscursiva(id: string, c: Correcao) { const d = this.discursivas.get(id); if (d?.entregueEm) this.mudarD(id, { correcao: c }); }
  descartarDiscursiva(id: string) { this.mudarD(id, { descartada: true }); }

  // ---------- jogo de cartas ----------
  /** Uma carta respondida no jogo vira Resposta comum (sem criar simulado, para não descartar o que estiver em andamento). */
  responderCarta(sessao: string, qid: string, alt: number) {
    const q = this.questao(qid); if (!q || alt < 0 || alt >= q.a.length) return;
    this.registrar(sessao, q, alt); this.avisar(); this.agendar();
  }
  /** Soma o XP e atualiza o recorde ao fim da partida. */
  encerrarPartida(p: Partida) {
    const j = this.pref.jogo ?? { xp: 0, recordes: {}, partidas: 0 }, k = chaveRecorde(p.modo, p.materia), antes = j.recordes[k] ?? 0, r = resumo(p);
    if (!r.n) return { recorde: false, antes, xpAntes: j.xp };
    this.preferir({ jogo: { xp: j.xp + r.xp, partidas: j.partidas + 1, recordes: { ...j.recordes, [k]: Math.max(antes, p.pontos) } } });
    return { recorde: p.pontos > antes, antes, xpAntes: j.xp };
  }

  // ---------- preferências ----------
  private preferir(p: Partial<Preferencias>) { this.pref = { ...this.pref, ...p, atualizadoEm: Math.max(Date.now(), this.pref.atualizadoEm + 1) }; this.pendP = true; this.marcar('pref'); this.avisar(); this.agendar(); }
  private alternar = (a: string[], id: string) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]);
  favoritar(id: string) { this.preferir({ favoritas: this.alternar(this.pref.favoritas, id) }); }
  sinalizar(id: string) { this.preferir({ sinalizadas: this.alternar(this.pref.sinalizadas, id) }); }
  definirMeta(meta: number) { this.preferir({ meta: Math.min(300, Math.max(5, Math.round(meta) || 40)) }); }
  /** Cria ou atualiza o perfil; a meta diária vem junto porque o formulário é o mesmo. */
  salvarPerfil(p: Omit<Perfil, 'criadoEm'>, meta: number) {
    const dias = [...new Set(p.dias.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    const perfil: Perfil = { nome: p.nome.trim().slice(0, 60), objetivo: p.objetivo.trim().slice(0, 120), nivel: p.nivel, horas: Math.min(16, Math.max(0.5, p.horas || 2)), dias, criadoEm: this.pref.perfil?.criadoEm ?? Date.now() };
    this.preferir({ perfil, meta: Math.min(300, Math.max(5, Math.round(meta) || 40)) });
  }

  // ---------- sincronização ----------
  private agendar() { clearTimeout(this.timer); this.timer = setTimeout(() => void this.sincronizar(), 2500); }
  sincronizar() { return (this.emCurso ??= this.executarSync().finally(() => { this.emCurso = null; })); }
  private async executarSync() {
    this.sync = 'sincronizando'; this.avisar();
    try {
      for (let mais = true, voltas = 0; (mais || this.pendentes() > 0) && voltas < 200; voltas++) {
        const rs = [...this.pendR].slice(0, LOTE).flatMap((i) => this.respostas.get(i) ?? []);
        const ss = [...this.pendS].slice(0, 20).flatMap((i) => this.simulados.get(i) ?? []);
        const pp = this.pendP ? this.pref : null;
        const ds = [...this.pendD].slice(0, 10).flatMap((i) => this.discursivas.get(i) ?? []);
        const v = await this.enviar({ cursor: this.cursor, respostas: rs, simulados: ss, preferencias: pp, discursivas: ds });
        rs.forEach((r) => this.pendR.delete(r.id));
        // só deixa de estar pendente se não mudou enquanto o envio acontecia
        ss.forEach((s) => { if (this.simulados.get(s.id)?.atualizadoEm === s.atualizadoEm) this.pendS.delete(s.id); });
        if (pp && this.pref.atualizadoEm === pp.atualizadoEm) this.pendP = false;
        ds.forEach((d) => { if (this.discursivas.get(d.id)?.atualizadoEm === d.atualizadoEm) this.pendD.delete(d.id); });
        this.receber(v); mais = v.mais;
      }
      this.sync = 'em-dia';
    } catch (e) {
      const recusado = e instanceof ErroApi && e.status === 400;
      if (recusado) await this.isolarRecusados();
      this.sync = e instanceof ErroApi ? (e.status === 401 ? 'sem-sessao' : recusado && !this.pendentes() ? 'em-dia' : 'erro') : 'offline';
    }
    this.avisar();
  }
  /** O servidor recusou o lote (400): envia cada pendência sozinha e descarta só a que ele recusa, para uma não travar as outras. */
  private async isolarRecusados() {
    const um = async (p: Partial<PedidoSync>, ok: () => void, descartar: () => void) => {
      try { this.receber(await this.enviar({ cursor: this.cursor, respostas: [], simulados: [], preferencias: null, ...p })); ok(); }
      catch (e) { if (e instanceof ErroApi && e.status === 400) descartar(); else throw e; }
    };
    try {
      for (const id of [...this.pendS]) { const s = this.simulados.get(id); if (!s) { this.pendS.delete(id); continue; } await um({ simulados: [s] }, () => { if (this.simulados.get(id)?.atualizadoEm === s.atualizadoEm) this.pendS.delete(id); }, () => this.pendS.delete(id)); }
      for (const id of [...this.pendD]) { const d = this.discursivas.get(id); if (!d) { this.pendD.delete(id); continue; } await um({ discursivas: [d] }, () => { if (this.discursivas.get(id)?.atualizadoEm === d.atualizadoEm) this.pendD.delete(id); }, () => this.pendD.delete(id)); }
      if (this.pendP) { const p = this.pref; await um({ preferencias: p }, () => { if (this.pref.atualizadoEm === p.atualizadoEm) this.pendP = false; }, () => { this.pendP = false; }); }
      for (const id of [...this.pendR]) { const r = this.respostas.get(id); if (!r) { this.pendR.delete(id); continue; } await um({ respostas: [r] }, () => this.pendR.delete(id), () => this.pendR.delete(id)); }
    } catch { /* sem rede ou sem sessão: o estado já reflete e tudo continua pendente */ }
    this.marcar('meta');
  }
  private receber(v: RetornoSync) {
    const ks = new Set<string>(); let refazer = false;
    for (const r of v.respostas) if (!this.respostas.has(r.id)) { this.respostas.set(r.id, r); ks.add(`resp:${r.m}`); refazer = true; }
    for (const s of v.simulados) { const l = this.simulados.get(s.id); if (!l || s.atualizadoEm > l.atualizadoEm) { this.simulados.set(s.id, s); this.pendS.delete(s.id); ks.add('simulados'); } }
    for (const d of v.discursivas ?? []) { const l = this.discursivas.get(d.id); if (!l || d.atualizadoEm > l.atualizadoEm) { this.discursivas.set(d.id, d); this.pendD.delete(d.id); ks.add('discursivas'); } }
    if (v.preferencias && v.preferencias.atualizadoEm > this.pref.atualizadoEm) { this.pref = v.preferencias; this.pendP = false; ks.add('pref'); }
    if (v.questoes.length) { this.alterar(v.questoes); ks.add('questoes'); }
    if (refazer) this.fichas = montarFichas(this.respostas.values());
    this.cursor = v.cursor; this.marcar('meta', ...ks); this.avisar();
  }
  private alterar(xs: AlteracaoQuestao[]) { for (const { id, q } of xs) if (q) this.alteradas.set(id, q); else this.alteradas.delete(id); this.indexar(); }
  /** Apaga os dados deste aparelho (saída da conta). O que já foi sincronizado continua no servidor. */
  async esquecer() {
    clearTimeout(this.timer); await this.emCurso; await this.gravacao; await this.kv.limpar();
    this.respostas.clear(); this.fichas.clear(); this.simulados.clear(); this.discursivas.clear(); this.alteradas.clear(); this.pendR.clear(); this.pendS.clear(); this.pendD.clear();
    this.pendP = false; this.cursor = 0; this.pref = { ...PREF0 }; this.sync = 'parado'; this.sujas.clear(); this.indexar(); this.avisar();
  }
  historico = () => [...this.respostas.values()].sort(ordemRespostas);
}
