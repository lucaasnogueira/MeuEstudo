'use client';
import { CONCURSO, diasAte, ritmo, type Nivel } from '@meuestudo/core';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useLoja } from '@/cliente/loja';
import { iniciais } from '@/componentes/casca';
import { Icone } from '@/componentes/icones';

const NIVEIS: [Nivel, string, string][] = [['iniciante', 'Iniciante', 'Começando a estudar para fiscal'], ['intermediario', 'Intermediário', 'Já viu a maior parte do edital'], ['avancado', 'Avançado', 'Revisando e fazendo provas']];
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
/** Questões por hora sugeridas: resolver e ler o comentário leva uns 3 a 4 minutos. */
const RITMO: Record<Nivel, number> = { iniciante: 12, intermediario: 16, avancado: 20 };

export default function PaginaPerfil() {
  const l = useLoja(), router = useRouter(), atual = l.pref.perfil, novo = !atual;
  const [nome, setNome] = useState(atual?.nome ?? ''), [objetivo, setObjetivo] = useState(atual?.objetivo ?? 'Analista-Tributário da Receita Federal');
  const [nivel, setNivel] = useState<Nivel>(atual?.nivel ?? 'intermediario'), [horas, setHoras] = useState(String(atual?.horas ?? 3));
  const [dias, setDias] = useState<number[]>(atual?.dias ?? [1, 2, 3, 4, 5]), [meta, setMeta] = useState(String(l.pref.meta)), [salvo, setSalvo] = useState(false);
  const h = Math.min(16, Math.max(0.5, Number(horas) || 0)), sugerida = Math.min(300, Math.max(5, Math.round((h * RITMO[nivel]) / 5) * 5));
  const semanal = (Number(meta) || 0) * dias.length, ate = Math.floor((diasAte(CONCURSO.prova) / 7) * semanal), r = ritmo(l.respostas.values());
  const valido = nome.trim().length >= 2 && dias.length > 0;

  function salvar(e: FormEvent) {
    e.preventDefault(); if (!valido) return;
    l.salvarPerfil({ nome, objetivo, nivel, horas: h, dias }, Number(meta)); setMeta(String(l.pref.meta)); setSalvo(true);
    if (novo) router.push('/'); else setTimeout(() => setSalvo(false), 2500);
  }

  return <>
    <div className="cab"><div><span className="sobre">Conta</span><h1>{novo ? 'Crie seu perfil' : 'Seu perfil'}</h1><p>{novo ? 'Leva um minuto. Usamos para montar sua meta diária e acompanhar seu ritmo até a prova.' : 'Ajuste sua rotina quando ela mudar: a meta e o plano acompanham.'}</p></div>
      {!novo && <span className="selo ok"><Icone nome="nuvem" tam={14} />Sincronizado entre aparelhos</span>}</div>

    <form className="perfil" onSubmit={salvar}>
      <div>
        <section className="bloco"><h2>Sobre você</h2><p>Aparece no painel e na barra lateral.</p>
          <div className="campos">
            <div className="campo"><label htmlFor="nome">Nome</label><input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Como quer ser chamado" autoComplete="name" required autoFocus={novo} /></div>
            <div className="campo"><label htmlFor="obj">Objetivo</label><input id="obj" type="text" value={objetivo} onChange={(e) => setObjetivo(e.target.value)} maxLength={120} placeholder="Cargo ou concurso" /></div>
            <div className="campo largo"><span>Nível atual</span><div className="seg" role="radiogroup" aria-label="Nível atual">{NIVEIS.map(([v, t, d]) => <label key={v} title={d}><input type="radio" name="nivel" checked={nivel === v} onChange={() => setNivel(v)} />{t}</label>)}</div><small>{NIVEIS.find((n) => n[0] === nivel)![2]}</small></div>
          </div>
        </section>

        <section className="bloco"><h2>Rotina de estudo</h2><p>Com base nela sugerimos quantas questões resolver por dia.</p>
          <div className="campos">
            <div className="campo largo"><span>Dias da semana</span><div className="dias">{SEMANA.map((d, i) => <label key={d} data-l={'DSTQQSS'[i]}><input type="checkbox" checked={dias.includes(i)} onChange={() => setDias(dias.includes(i) ? dias.filter((x) => x !== i) : [...dias, i])} aria-label={d} />{d}</label>)}</div>{!dias.length && <small style={{ color: 'var(--bad)' }}>Escolha pelo menos um dia.</small>}</div>
            <div className="campo"><label htmlFor="horas">Horas por dia</label><input id="horas" type="number" min={0.5} max={16} step={0.5} value={horas} onChange={(e) => setHoras(e.target.value)} /><small>Tempo líquido, sem pausas.</small></div>
            <div className="campo"><label htmlFor="meta">Meta diária de questões</label><div className="row" style={{ flexWrap: 'nowrap' }}><input id="meta" type="number" min={5} max={300} value={meta} onChange={(e) => setMeta(e.target.value)} />{Number(meta) !== sugerida && <button type="button" className="b fant" onClick={() => setMeta(String(sugerida))}>Usar {sugerida}</button>}</div><small>Sugestão para {h}h no nível {NIVEIS.find((n) => n[0] === nivel)![1].toLowerCase()}: {sugerida}.</small></div>
          </div>
          <div className="acoes">{salvo && <span className="selo ok" role="status"><Icone nome="check" tam={14} />Salvo</span>}{!novo && <button type="button" className="b fant" onClick={() => router.back()}>Voltar</button>}<button className="b p lg" disabled={!valido}>{novo ? 'Criar perfil' : 'Salvar alterações'}</button></div>
        </section>
      </div>

      <aside className="bloco ficha-perfil" aria-label="Resumo">
        <div className="topo-f"><span className="avatar xl" aria-hidden>{iniciais(nome)}</span><div><h2>{nome.trim() || 'Seu nome'}</h2><p>{objetivo.trim() || 'Seu objetivo'}</p></div></div>
        <div className="grande"><b>{ate.toLocaleString('pt-BR')}</b><span>questões até a prova, se você mantiver essa rotina</span></div>
        <dl className="lista-dados">
          <div><dt>Prova</dt><dd>{new Date(CONCURSO.prova.ano, CONCURSO.prova.mes - 1, CONCURSO.prova.dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })} · {diasAte(CONCURSO.prova)} dias</dd></div>
          <div><dt>Estudo por semana</dt><dd>{dias.length} {dias.length === 1 ? 'dia' : 'dias'} · {(h * dias.length).toLocaleString('pt-BR')}h</dd></div>
          <div><dt>Questões por semana</dt><dd>{semanal.toLocaleString('pt-BR')}</dd></div>
          <div><dt>Já respondidas</dt><dd>{r.total.toLocaleString('pt-BR')}</dd></div>
          {atual && <div><dt>Perfil desde</dt><dd>{new Date(atual.criadoEm).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}</dd></div>}
        </dl>
      </aside>
    </form>
  </>;
}
