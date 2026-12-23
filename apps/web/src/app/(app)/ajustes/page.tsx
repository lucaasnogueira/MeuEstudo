'use client';
import { useEffect, useState } from 'react';
import { usePerguntar } from '@/cliente/iniciar';
import { api, useLoja } from '@/cliente/loja';

const ESTADO = { parado: 'Ainda não sincronizado.', sincronizando: 'Sincronizando…', 'em-dia': 'Tudo sincronizado.', offline: 'Sem conexão.', 'sem-sessao': 'Sessão encerrada.', erro: 'Erro no servidor.' };
export default function Ajustes() {
  const l = useLoja(), perguntar = usePerguntar(), [tema, setTema] = useState(''), [meta, setMeta] = useState(String(l.pref.meta)), n = l.pendentes();
  useEffect(() => setTema(document.documentElement.dataset.tema ?? ''), []);
  const mudarTema = (t: string) => { setTema(t); if (t) document.documentElement.dataset.tema = t; else delete document.documentElement.dataset.tema; try { if (t) localStorage.setItem('tema', t); else localStorage.removeItem('tema'); } catch { /* sem armazenamento */ } };
  const sair = async () => { await api('/api/sair', {}).catch(() => null); await l.esquecer(); location.href = '/entrar'; };
  function baixar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exportadoEm: new Date().toISOString(), respostas: l.historico(), simulados: l.concluidos(), preferencias: l.pref }, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'meuestudo.json' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <><div className="cab"><div><span className="sobre">Conta</span><h1>Ajustes</h1><p>Aparência, sincronização e seus dados.</p></div></div><div className="bloco edit" style={{ maxWidth: 560, marginTop: 0, gap: 26 }}>
    <fieldset style={{ margin: 0 }}><legend>Aparência</legend><div className="fichas">{[['', 'Do sistema'], ['claro', 'Clara'], ['escuro', 'Escura']].map(([v, t]) => <label key={v}><input type="radio" name="tema" checked={tema === v} onChange={() => mudarTema(v!)} />{t}</label>)}</div></fieldset>
    <label>Meta diária de questões<input type="number" min={5} max={300} value={meta} onChange={(e) => setMeta(e.target.value)} onBlur={() => { l.definirMeta(Number(meta)); setMeta(String(l.pref.meta)); }} style={{ width: 110 }} /></label>
    <section><h3>Sincronização</h3><p className="mut" role="status" style={{ marginTop: 6 }}>{ESTADO[l.sync]} {n > 0 && `${n} ${n === 1 ? 'item espera' : 'itens esperam'} envio.`}</p><button className="b" onClick={() => void l.sincronizar()}>Sincronizar agora</button></section>
    <section><h3>Seus dados</h3><p className="mut" style={{ marginTop: 6 }}>Baixe respostas, simulados e preferências em JSON.</p><button className="b" onClick={baixar}>Exportar dados</button></section>
    <section><button className="b perigo" onClick={() => perguntar({ titulo: 'Sair deste navegador?', texto: n ? `${n} itens ainda não foram enviados e serão perdidos. Sincronize antes de sair.` : 'Seu progresso continua salvo no servidor.', sim: n ? 'Sair mesmo assim' : 'Sair', acao: () => void sair() })}>Sair</button></section></div></>;
}
