// abrir.mjs: abre a página interativa (no navegador) ou o programa (janela própria).  node abrir.mjs pagina|programa [--so-endereco]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { painel, abrirNoSistema } from './nucleo/painel.mjs';
import { acharNavegador } from './nucleo/conferir.mjs';

const qual = process.argv[2] === 'programa' ? 'programa' : 'pagina', so = process.argv.includes('--so-endereco');
const sair = () => { P.fechar(); process.exit(0); };
const P = await painel({ aoFicarSo: qual === 'programa' ? sair : null }); process.on('SIGINT', sair); process.on('SIGTERM', sair);
if (so) console.log(P.url(qual));
else if (qual === 'programa' && acharNavegador()) {
  /* a janela do programa usa o Chrome ou o Edge que já existe, sem abas nem barra de endereço e com um perfil só dela */
  const perfil = path.join(os.tmpdir(), 'compor-janela-' + os.userInfo().username.replace(/\W/g, '_')); fs.mkdirSync(perfil, { recursive: true });
  const args = ['--app=' + P.url('programa'), '--user-data-dir=' + perfil, '--window-size=1120,780', '--no-first-run', '--no-default-browser-check', '--disable-sync']; if (process.getuid?.() === 0) args.push('--no-sandbox');
  console.log('Programa aberto. Esta janela de texto fecha junto com ele.'); spawn(acharNavegador(), args, { stdio: 'ignore' }).on('error', () => abrirNoSistema(P.url('programa')));
} else {
  const ok = await abrirNoSistema(P.url(qual)); if (qual === 'programa') console.log('Não achei Chrome, Edge, Brave nem Chromium: o programa abriu numa aba do navegador padrão.');
  console.log(ok ? 'Página aberta no navegador. Deixe esta janela aberta enquanto usar; para parar, feche-a ou aperte Ctrl+C.' : 'Abra este endereço no navegador:\n  ' + P.url(qual));
}
