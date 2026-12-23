# MeuEstudo

Simulados para o concurso de Analista-Tributário da Receita Federal (ATRFB 2027, FGV), na web e no celular, com o mesmo progresso nos dois.

- 3.682 questões de cinco alternativas e 888 afirmações de certo ou errado, nas 11 matérias do edital 1/2026
- Prova completa, por turno, prova oficial de 2022, por matéria ou assunto, com pesos e cortes do edital
- Nota estimada, assuntos fracos e revisão espaçada dos erros
- App nativo que funciona sem internet e sincroniza depois
- Correção de questões pela web, distribuída para todos os aparelhos

| Pasta | O que é |
|---|---|
| `apps/web` | Next.js: interface web e API |
| `apps/mobile` | Expo: Android e iOS |
| `packages/core` | Regras compartilhadas: sorteio, revisão, nota, sincronização |
| `packages/banco` | Questões em JSON e o gerador |

## Rodar no computador

Precisa de Node 22 ou mais novo, Docker e pnpm (`corepack enable` instala o pnpm na versão certa).

```sh
pnpm install
pnpm db:up
cp apps/web/.env.example apps/web/.env    # no PowerShell: copy
pnpm senha                                # cole as duas linhas em apps/web/.env
pnpm db:migrar
pnpm dev                                  # http://localhost:3000
```

Celular, com o app Expo Go instalado e na mesma rede Wi-Fi: `pnpm mobile`, leia o QR code e informe `http://IP-DO-COMPUTADOR:3000` como endereço. Se o Expo Go recusar a versão do SDK, gere o APK (veja a publicação).

## Verificar

```sh
pnpm verificar    # tipos, testes e build
```

Os testes de sincronização usam um PostgreSQL só de testes, indicado em `TEST_DATABASE_URL` (as tabelas são apagadas); sem a variável, são pulados.

Publicação: [docs/publicar.md](docs/publicar.md). Decisões técnicas: [docs/arquitetura.md](docs/arquitetura.md).
