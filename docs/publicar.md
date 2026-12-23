# Publicar

## 1. Banco de dados

Crie um PostgreSQL gerenciado (Neon, Supabase ou outro) e guarde duas URLs: a **com pool** (`DATABASE_URL`) e a **direta** (`DIRECT_URL`, usada nas migrações). Prefira a mesma região das funções da Vercel.

## 2. Web e API na Vercel

1. Suba o projeto para um repositório **privado** no GitHub. O banco contém a prova da FGV e os seus simulados.
2. Na Vercel, importe o repositório e defina **Root Directory** como `apps/web`.
3. Rode `pnpm senha` no computador e cadastre as variáveis de ambiente:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | URL com pool |
| `DIRECT_URL` | URL direta |
| `SENHA_HASH`, `SESSAO_SEGREDO` | saída do `pnpm senha` |
| `ANTHROPIC_API_KEY` | opcional: liga gerar e explicar questões (cobrado por uso) |
| `ANTHROPIC_MODEL` | opcional: padrão `claude-sonnet-5-6` |

4. Publique. O build aplica as migrações. Confira `https://seu-projeto.vercel.app/api/saude`: deve responder `{"ok":true}`.

Se usar *Preview Deployments*, aponte-os para outro banco: eles também aplicam migrações.

## 3. App Android

Precisa de uma conta Expo.

```sh
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init
pnpm apk
```

No fim sai um link para instalar o APK. Na primeira abertura, informe o endereço da Vercel e a senha. Para já vir preenchido, defina `EXPO_PUBLIC_API_URL` no ambiente do EAS.

## 4. iPhone

Instalar fora da App Store exige conta paga no Apple Developer Program: `npx eas-cli@latest build --platform ios --profile interno`. Sem ela, use a web e adicione à tela de início.

## Rotina

- **Trocar a senha:** rode `pnpm senha`, atualize as variáveis e publique de novo. Todas as sessões caem.
- **Cópia de segurança:** Ajustes, Exportar dados, além do backup do provedor do banco.
