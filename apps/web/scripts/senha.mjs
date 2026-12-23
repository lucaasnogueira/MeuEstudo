// Gera SENHA_HASH e SESSAO_SEGREDO. A senha é digitada aqui e não é gravada em lugar nenhum.
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

const mudo = new Writable({ write: (_c, _e, ok) => ok() });
const rl = createInterface({ input: process.stdin, output: mudo, terminal: process.stdin.isTTY });
const linhas = rl[Symbol.asyncIterator]();
const ler = async (p) => { process.stdout.write(p); const { value } = await linhas.next(); process.stdout.write('\n'); return value ?? ''; };

const senha = await ler('Nova senha (mínimo de 12 caracteres): ');
if (senha.length < 12) { console.error('Senha curta demais. Use 12 caracteres ou mais.'); process.exit(1); }
if ((await ler('Repita a senha: ')) !== senha) { console.error('As senhas não conferem.'); process.exit(1); }
rl.close();
const sal = randomBytes(16);
console.log('\nCopie para o .env (local) ou para as variáveis de ambiente (Vercel):\n');
console.log(`SENHA_HASH="scrypt:${sal.toString('base64url')}:${scryptSync(senha, sal, 64).toString('base64url')}"`);
console.log(`SESSAO_SEGREDO="${randomBytes(48).toString('base64url')}"`);
