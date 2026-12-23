export type Bloco = { tipo: 'p'; texto: string } | { tipo: 'codigo'; texto: string } | { tipo: 'tabela'; linhas: string[][] };
const CODIGO = /^( {2,}|def |for .*:$|while .*:$|print ?\(|mean\(|import \w|git (init|add|commit)\b|[a-zA-Z_]\w*(\[[^\]]*\])? ?(=|<-) ?[[{\w(\"']|[a-z]\w*\.\w+\(|lista\(|\}|(SELECT|FROM|JOIN|WHERE|GROUP BY|HAVING|ORDER BY|DELETE FROM) )/;

/** Separa parágrafos, código e tabelas (colunas com │) do texto de uma questão. */
export function blocos(s: string): Bloco[] {
  const r: Bloco[] = [];
  for (const l of s.split('\n')) {
    const u = r.at(-1);
    if (l.includes('│')) { const c = l.split('│').map((x) => x.trim()); if (u?.tipo === 'tabela') u.linhas.push(c); else r.push({ tipo: 'tabela', linhas: [c] }); }
    else if (CODIGO.test(l) && !l.endsWith('.')) { if (u?.tipo === 'codigo') u.texto += `\n${l}`; else r.push({ tipo: 'codigo', texto: l }); }
    else if (l.trim()) r.push({ tipo: 'p', texto: l });
  }
  return r;
}
