'use client';
import { useState, type FormEvent } from 'react';
import { Marca } from '@/componentes/icones';

/** Folha ilustrada: 20 questões com a alternativa marcada (determinística, para não mudar a cada visita). */
const FOLHA = Array.from({ length: 20 }, (_, i) => ({ n: i + 1, x: (i * 7 + 3) % 5 }));

export default function Entrar() {
  const [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro(''); setIndo(true);
    try {
      const r = await fetch('/api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha: new FormData(e.currentTarget).get('senha') }) });
      if (r.ok) { location.href = '/'; return; }
      setErro(((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? 'Não foi possível entrar.');
    } catch { setErro('Sem conexão com o servidor.'); }
    setIndo(false);
  }
  return (
    <main className="acesso">
      <section className="vitrine" aria-hidden>
        <div className="marca"><Marca tam={38} /><span><b>MeuEstudo</b><small>Analista-Tributário da Receita Federal</small></span></div>
        <h2>Treine como no dia da prova.</h2>
        <p>Mais de 4 mil questões no estilo FGV, simulados com pesos e cortes do edital e revisão espaçada do que você errou.</p>
        <div className="folha"><header>Cartão de respostas<span>Prova objetiva · manhã</span></header>
          <ol>{FOLHA.map(({ n, x }) => <li key={n}><span>{n}</span>{'ABCDE'.split('').map((l, j) => <i key={l} className={j === x ? 'x' : ''}>{l}</i>)}</li>)}</ol></div>
        <footer>Prova objetiva em 21 de março de 2027</footer>
      </section>
      <form onSubmit={enviar}>
        <div className="marca so-m"><Marca /><span><b>MeuEstudo</b></span></div>
        <div><h1>Entrar</h1><p className="mut" style={{ margin: '8px 0 0' }}>Use a senha definida no servidor.</p></div>
        <div className="campo"><label htmlFor="senha">Senha</label><input id="senha" name="senha" type="password" autoComplete="current-password" required autoFocus /></div>
        {erro && <p role="alert" className="aviso alerta" style={{ margin: 0 }}>{erro}</p>}
        <button className="b p lg" disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</button>
        <p className="mut sm" style={{ margin: 0 }}>Acesso pessoal. Seu progresso fica salvo neste aparelho e no servidor.</p>
      </form>
    </main>
  );
}
