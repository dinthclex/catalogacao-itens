// testes/testar.mjs: monta projetos pequenos numa pasta temporária, compõe e confere no navegador.   node --test testes/testar.mjs
import { describe, test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import '../comum/opcoes.js';
import { compor } from '../nucleo/compor.mjs';
import { acharNavegador } from '../nucleo/conferir.mjs';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'compor-teste-')); after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const nav = acharNavegador() && typeof WebSocket !== 'undefined' ? 'navegador' : 'arquivos';
function projeto(nome, arqs) { const d = path.join(TMP, nome); for (const [n, t] of Object.entries(arqs)) { fs.mkdirSync(path.dirname(path.join(d, n)), { recursive: true }); fs.writeFileSync(path.join(d, n), t); } return d; }
const roda = (d, o = {}) => compor(globalThis.COMPOR.juntar({ projeto: d, conferir: nav, ...o }), undefined, { espera: 600 });
const le = (d, n) => fs.readFileSync(path.join(d, 'dist', n), 'utf8'), tem = (d, n) => fs.existsSync(path.join(d, 'dist', n));
const limpo = (r) => assert.deepEqual(r.falhas, []);
/* a página diz o que achou em erros de verdade: a conferência acusa se o composto se comportar diferente */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const CLASSICO = {
  'index.html': '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="css/a.css"><link rel="stylesheet" href="css/b.css"></head><body><!-- comentário com <script src="nao.js"></script> -->\n<script src="js/1.js"></script> <!-- um -->\n<script src="js/2.js"></script>\n<script src="js/3 com espaço.js"></script><script>window.meio = typeof Config + typeof C4;</script>\n<p id="p">oi</p><script src="js/4.js"></script><script src="js/5.js"></script><script src="js/6.js"></script><template><!-- x --><script src="fora.js"></script></template></body></html>',
  'css/a.css': 'body{color:red;background:url(../img/f.png)}', 'css/b.css': 'body{color:blue}', 'img/f.png': PNG,
  'js/1.js': '\ufeff// ção\nwindow.antes = typeof Config; const { a, b: [c = 5] } = { a: 1, b: [] }\n;let solta\nconst f1 = () => 1, F2 = (0, function () { return "</script><!--" });\n(function () { window.r1 = [a, c, solta, f1.name, F2()]; })()',
  'js/2.js': "'use strict';\nconst Config = { v: 1 };\nclass Bicho { static novo() { return new Bicho(); } }\nwindow.estrito = (function () { return this; })() === undefined;",
  'js/3 com espaço.js': "throw new Error('de propósito'); window.nunca = 1;",
  'js/4.js': 'function hoje() { return Config.v + C4 }\nvar C4v = 2; const C4 = 7; window.r4 = [hoje(), Bicho.novo().constructor.name, window.Config === undefined, C4v, typeof window.nunca];',
  'js/5.js': 'const C4 = 8; window.nao5 = 1;', 'js/6.js': 'window.r6 = document.currentScript.getAttribute("src"); if (window.r6 !== "js/6.js") throw new Error("mudou de lugar"); window.html1 = document.getElementById("p").textContent;'
};

describe('composição', { concurrency: 3 }, () => {

test('scripts comuns: ordem, const do topo, use strict, erro isolado e CSS', async () => {
  const d = projeto('classico', { ...CLASSICO, 'js/9.js': '', '.env': 'SENHA=1', 'dados/x.json': '{}' }), r = await roda(d); limpo(r);
  assert.equal(tem(d, '.env'), false); assert.equal(tem(d, 'dados/x.json'), true); assert.equal(tem(d, 'js/1.js'), false); assert.equal(tem(d, 'js/6.js'), true);
  assert.ok(r.paginas['index.html'].depois.pedidos < r.paginas['index.html'].antes.pedidos); assert.ok(!le(d, 'index.html').includes('nao.js')); assert.ok(le(d, 'index.html').includes('<template><script src="fora.js">'));
  assert.ok(r.avisos.some((a) => /de novo "C4"/.test(a)));
});
for (const [n, o] of [['um arquivo só', { empacotar: 'unico', compactar: 'completo' }], ['dentro do HTML', { empacotar: 'embutido', compactar: 'sintaxe' }], ['sem juntar', { empacotar: 'nao', compactar: 'nada', juntarCss: false }], ['com mapas', { mapas: true, isolarErros: true }]])
  test('scripts comuns, ' + n, async () => { const d = projeto('c-' + n.replace(/\W/g, ''), CLASSICO); const r = await roda(d, o); limpo(r); if (o.mapas) assert.ok(fs.readdirSync(path.join(d, 'dist/pacotes')).some((x) => x.endsWith('.map'))); if (o.empacotar === 'embutido') assert.match(le(d, 'index.html'), /url\("?(pacotes\/|data:)/); });

const MODULOS = {
  'index.html': '<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"lib/":"./lib/"}}</script></head><body><div id="r"></div><script type="module" src="./src/main.js"></script></body></html>',
  'lib/soma.js': 'export const soma = (a, b) => a + b;', 'src/main.js': "import { soma } from 'lib/soma.js'; import './e.css'; import foto from './f.png'; const t = await import('./tarde.js'); window.resultado = soma(1, 2) + t.x; document.getElementById('r').innerHTML = '<img src=\"' + foto + '\">'; if (window.resultado !== 12) throw new Error('conta');",
  'src/tarde.js': 'export const x = 9;', 'src/e.css': '#r{color:red}', 'src/f.png': PNG
};
test('módulos ES em file:///', async () => { const d = projeto('modulos', MODULOS), r = await roda(d); limpo(r); assert.ok(!/<script[^>]*type="module"[^>]*src/.test(le(d, 'index.html'))); });
test('módulo que importa da internet fica embutido na página', async () => { const d = projeto('internet', { 'index.html': '<!doctype html><body><script type="module">import x from "https://exemplo.invalid/x.js"; import { y } from "./y.js"; window.x = x + y;</script></body>', 'y.js': 'export const y = 1;' }), r = await roda(d, { conferir: 'arquivos' }); limpo(r); assert.match(le(d, 'index.html'), /<script type="module">[^<]*https:\/\/exemplo\.invalid/); });
test('imagem grande importada por um módulo', async () => { const g = Buffer.concat([PNG, Buffer.alloc(9000)]), d = projeto('imagem', { 'index.html': '<!doctype html><body><script type="module" src="a/m.js"></script></body>', 'a/g.png': g, 'a/m.js': 'import u from "./g.png"; const i = new Image(); i.onerror = () => { throw new Error("imagem"); }; i.src = u;' }); for (const e of ['pacotes', 'embutido']) limpo(await roda(d, { empacotar: e })); });
test('módulos ES só por servidor, divididos', async () => { const d = projeto('modulos-servidor', { ...MODULOS, 'index.html': MODULOS['index.html'].replace(/<script type="importmap">.*?<\/script>/, ''), 'src/main.js': MODULOS['src/main.js'].replace("'lib/soma.js'", "'../lib/soma.js'") }), r = await roda(d, { fileUrl: false }); limpo(r); assert.match(le(d, 'index.html'), /type="module"/); });

test('service worker adaptado', async () => {
  const d = projeto('sw', { ...CLASSICO, 'sw.js': "const CACHE = 'v7'; const L = ['./', './index.html', './js/1.js', './js/2.js', './js/4.js', './img/f.png'];\nself.addEventListener('fetch', () => {});", 'lista.js': 'window.L = [["index.html",1],["js/1.js",2],["img/f.png",3]];' }), r = await roda(d, { sw: 'adaptar', listas: ['lista.js'], conferir: 'arquivos' }); limpo(r);
  const s = le(d, 'sw.js'); assert.ok(!s.includes('js/1.js')); assert.ok(s.includes('pacotes/')); assert.ok(s.includes('img/f.png')); assert.match(s, /v7-p[0-9a-f]{8}/); assert.ok(le(d, 'lista.js').includes('pacotes/'));
});
test('extras de publicação', async () => { const d = projeto('extras', { ...CLASSICO, 'js/2.js': CLASSICO['js/2.js'] + 'window.grande = "' + 'ab '.repeat(900) + '";' }), r = await roda(d, { comprimidos: 'ambos', zip: true, cabecalhos: 'netlify', dominio: 'a.b.c', pagina404: true, sw: 'gerar', conferir: 'arquivos' }); limpo(r); for (const n of ['.nojekyll', 'CNAME', '404.html', '_headers', 'sw.js']) assert.ok(tem(d, n), n); assert.ok(fs.statSync(r.zip.arquivo).size > 500); assert.ok(fs.readdirSync(path.join(d, 'dist/pacotes')).some((n) => n.endsWith('.br'))); });

test('a página traz o mesmo perfil do projeto de exemplo', () => { const L = (p) => fs.readFileSync(path.join(import.meta.dirname, '..', p), 'utf8'), w = {}; new Function('window', L('pagina/perfil.js'))(w); assert.deepEqual(w.COMPOR_PERFIL, JSON.parse(L('projetos/catalogacao-itens.json'))); });
test('nunca apaga o que não fez', async () => {
  const d = projeto('guarda', { ...CLASSICO, 'dist/foto-da-familia.txt': 'x' }); await assert.rejects(roda(d), /não foram criados por esta ferramenta/); assert.equal(le(d, 'foto-da-familia.txt'), 'x');
  await assert.rejects(roda(d, { saida: '.' }), /não pode ser o projeto/); await assert.rejects(roda(d, { saida: '..' }), /não pode ser o projeto/); await assert.rejects(roda(d, { entrada: ['nao.html'] }), /não existe/);
});
test('compor de novo troca o resultado e mantém o .git da saída', async () => { const d = projeto('denovo', CLASSICO), o = { conferir: 'arquivos' }; await roda(d, o); fs.mkdirSync(path.join(d, 'dist/.git')); fs.writeFileSync(path.join(d, 'dist/.git/x'), ''); fs.writeFileSync(path.join(d, 'dist/velho.txt'), ''); limpo(await roda(d, o)); assert.ok(tem(d, '.git/x')); assert.ok(!tem(d, 'velho.txt')); });

});
