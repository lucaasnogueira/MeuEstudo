# Arquitetura

```
 Web (Next.js)  ──┐                         ┌── PostgreSQL
 IndexedDB        ├── POST /api/sync ── API ─┤
 App (Expo)     ──┘      (Next.js)          └── Claude API (opcional)
 SQLite
```

## Decisões

**Next.js também é a API.** Para um usuário, um segundo serviço só somaria custo e manutenção. As regras ficam em `packages/core`, sem dependência de framework; se um dia houver muitos usuários, as rotas podem ir para um NestJS sem mexer nelas.

**Local primeiro.** Cada resposta é gravada no aparelho na hora e enviada depois. No app, o banco de questões vai embutido.

**Respostas imutáveis.** Revisão, estatísticas e nota são calculadas a partir do histórico, nunca gravadas. O id é `simulado:questão`, então reenviar não duplica, e dois aparelhos que sincronizam chegam ao mesmo resultado em qualquer ordem.

**Simulados e preferências: vence a alteração mais recente** (`atualizadoEm`). Por isso dá para começar na web e continuar no celular. Se os dois mexerem no mesmo simulado sem internet, fica a versão mais nova inteira.

**Cursor por sequência.** Um gatilho no PostgreSQL numera cada inclusão ou alteração (`seq`). O aparelho pede o que veio depois do último número. Um *advisory lock* impede que um número menor apareça depois.

**Questões no git, correções no banco.** O banco original é versionado em `packages/banco/dados`. A tabela `Questao` guarda só o que foi corrigido ou gerado, e isso prevalece sobre o original.

## Segurança

- Senha com scrypt; sessão em JWT de 90 dias, em cookie `HttpOnly` na web e no cofre do sistema no celular
- Trocar a senha invalida as sessões
- 5 tentativas erradas por IP (30 no total) a cada 15 minutos
- Páginas, questões e API exigem login; só `/entrar` e `/api/saude` são públicas
- Verificação de origem nas rotas com cookie; entrada validada com Zod

## Limites conhecidos

- A web precisa de conexão para abrir; quem funciona offline é o app
- Uma aba da web por vez
- Gerar questões e corrigi-las só pela web

## Banco de questões

`packages/banco/gerador` recria os JSON com `pnpm --filter @meuestudo/banco gerar` (Python 3). Os geradores de cálculo estão em `ger.py`; os pares de afirmações, em `fontes/pares*.txt`, no formato `verdadeira||falsa||fundamento`. O histórico aponta para o id da questão e para a posição da alternativa, e os dois saem de um sorteio com semente fixa: mexer nas fontes pode embaralhar questões já respondidas. Depois de gerar, confira o `git diff` e aceite só acréscimos. Para corrigir uma questão, use a web.
