/* ============================================================================================================================================
 * js/estudo-exportar.js — [348ª rodada] EXPORTAR O MODO ESTUDO DOS OBJETOS COMO PÁGINA WEB INDEPENDENTE (window.EstudoExportar348)
 *
 * Pedido literal: "Deve ser possível exportar o modo estudo dos objetos como uma página web independente, organizada e estruturada em arquivos e
 * pastas ou em arquivo único."
 *
 * O que faz: toda janela de 🔬 modo estudo (Estudo320.janela — TV, rádio, cinematógrafo, janela basculante, algoritmos…) ganha
 *   "💾 Exportar página" no cabeçalho. O app percorre as abas uma a uma; de cada aba guarda o texto explicativo, o nome dos controles e uma
 *   SEQUÊNCIA de quadros do desenho/cena (16 quadros, ~2 s — vira uma animação na página, com ▶/⏸ e controle de quadro). Gera:
 *     • 📄 arquivo único (.html) — tudo dentro (imagens embutidas): abre com dois cliques, manda por e-mail;
 *     • 🗂️ pasta organizada (.zip) — index.html, estilo.css, script.js e imagens/<aba>/quadro-NN.png.
 *   A página não depende do app (nem de internet). Limite honesto: os controles interativos (arrastar, escolher valores) viram a sequência
 *   de quadros gravada com os valores do momento — não são recalculados na página.
 *
 * [349ª] Pedido literal: "A página exportada do modo estudo deve ser completa e interativa, assim como é no app. Apenas não estará vinculada
 * ao app."
 * Causa: a página da 348ª era uma GRAVAÇÃO (16 quadros por aba): não dava para arrastar, girar a cena 3D nem mexer nos controles.
 * O que faz agora: "💾 Exportar página" abre uma janela com três saídas —
 *     • 🧩 Página interativa, pasta (.zip): index.html + os mesmos arquivos de programa do app (js/, lib/, css/ e as texturas), abrindo SÓ o
 *       modo estudo, em tela cheia. É o próprio código do estudo rodando: abas, controles, arrastar, cena 3D, voz — tudo como no app;
 *     • 🧩 Página interativa, arquivo único (.html): o mesmo, com tudo embutido num só arquivo (grande: dezenas de MB);
 *     • 🎞️ Página leve (animação gravada): a da 348ª, pequena, sem os controles.
 *   A página interativa NÃO está ligada ao app: leva a própria cópia do programa e guarda os dados dela à parte (o armazenamento fica em
 *   memória e o banco do navegador ganha o sufixo "__estudo"), sem ler nem mudar mapas e patrimônios do app, e sem falar com servidor.
 *   De onde vêm os arquivos: servido por http(s), o app lê os próprios arquivos; em file:/// o navegador não deixa, então o app pede a
 *   pasta dele uma vez (a mesma leitura do "📦 Exportar versão do app").
 *   Para reabrir o estudo certo, cada item de window.ObjDocsEstudos[tipo] é anotado ao ser aberto; estudo aberto por outro caminho só tem a
 *   página leve.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.EstudoExportar348) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const slug = (s) => String(s || 'estudo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'estudo';
  const carregar = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });
  const baixar = (nome, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); };

  function quadro(api) {
    /* o maior canvas visível do palco (2D do esquema ou a tela da cena 3D) */
    const cvs = [...api.palco.querySelectorAll('canvas')].filter((c) => c.width > 10 && c.height > 10 && c.getClientRects().length);
    if (!cvs.length) return null; const c = cvs.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    try { const k = Math.min(1, 900 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/png'); } catch (e) { return null; }
  }
  /* [375ª I] janelas próprias (TV de tubo, rádio, placa, direção, cinematógrafo, laboratórios) têm o título em <header>, não em .cab */
  const tituloDe = (api) => (api.el.querySelector('.cab b, header b') || {}).textContent;
  async function coletar(api, aoProgresso) {
    const titulo = tituloDe(api) || 'Estudo', abas = api.abas || [...api.el.querySelectorAll('[data-aba]')].map((b) => ({ id: b.dataset.aba, rotulo: b.textContent.trim(), titulo: b.title }));
    const atual = api.aba, out = [];
    for (let i = 0; i < abas.length; i++) {
      const A = abas[i]; if (aoProgresso) aoProgresso(i, abas.length, A.rotulo);
      (api.mostrar || api.trocar)(A.id); await espera(1300);   /* [375ª H] sem refazer: a página sai com as modificações feitas em cada aba */
      const quadros = []; for (let f = 0; f < 16; f++) { await new Promise((r) => requestAnimationFrame(r));   /* [375ª I] logo depois do desenho: a cena 3D só pode ser lida no mesmo quadro (saía preta) */ const q = quadro(api); if (q && quadros[quadros.length - 1] !== q) quadros.push(q); await espera(125); }
      const ctl = [...api.ctl.querySelectorAll('label, button, .lbl')].map((x) => x.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 30);
      out.push({ id: A.id, rotulo: A.rotulo, titulo: A.titulo, texto: api.txtEl.innerHTML, quadros, ctl });
    }
    if (atual) (api.mostrar || api.trocar)(atual);
    return { titulo, abas: out, em: new Date().toLocaleString('pt-BR') };
  }
  const CSS = 'body{margin:0;font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f141b;color:#e5e9f0}header{padding:18px 22px;background:#151b24;border-bottom:1px solid #2a3340}h1{margin:0;font-size:22px}header p{margin:4px 0 0;opacity:.7;font-size:13px}nav{display:flex;flex-wrap:wrap;gap:6px;padding:10px 22px;position:sticky;top:0;background:#0f141bee;border-bottom:1px solid #2a3340}nav a{color:#9ec5ff;text-decoration:none;padding:4px 10px;border:1px solid #2a3a52;border-radius:999px;font-size:13px}main{max-width:1000px;margin:0 auto;padding:10px 22px 60px}section{margin:26px 0;padding:16px;border:1px solid #2a3340;border-radius:14px;background:#141a22}h2{margin:0 0 10px;font-size:18px}.anim{position:relative;background:#000;border-radius:10px;overflow:hidden}.anim img{display:block;width:100%;height:auto}.barra{display:flex;gap:8px;align-items:center;margin:6px 0 10px;font-size:13px}.barra button{background:#24324a;color:#fff;border:0;border-radius:8px;padding:4px 10px;cursor:pointer}.barra input{flex:1}.ctl{font-size:12.5px;opacity:.75;margin:8px 0}.ctl span{display:inline-block;border:1px solid #33435a;border-radius:6px;padding:1px 6px;margin:2px}.txt b{color:#fff}footer{text-align:center;opacity:.5;font-size:12px;padding:20px}';
  const JS = 'document.querySelectorAll(".anim").forEach(function(a){var q=JSON.parse(a.getAttribute("data-q")),img=a.querySelector("img"),i=0,tocando=q.length>1,b=a.nextElementSibling,bt=b.querySelector("button"),r=b.querySelector("input");r.max=Math.max(0,q.length-1);function mostra(){img.src=q[i];r.value=i;}bt.onclick=function(){tocando=!tocando;bt.textContent=tocando?"⏸":"▶";};r.oninput=function(){i=+r.value;tocando=false;bt.textContent="▶";mostra();};bt.textContent=tocando?"⏸":"▶";setInterval(function(){if(!tocando)return;i=(i+1)%q.length;mostra();},140);mostra();});';
  function montarHtml(d, srcs, unico) {
    let h = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(d.titulo) + '</title>'
      + (unico ? '<style>' + CSS + '</style>' : '<link rel="stylesheet" href="estilo.css">') + '</head><body><header><h1>' + esc(d.titulo) + '</h1><p>🔬 Modo estudo exportado do Catalogação de Itens em ' + esc(d.em) + ' — página independente (funciona sem o app e sem internet).</p></header>'
      + '<nav>' + d.abas.map((a, i) => '<a href="#aba-' + i + '">' + esc(a.rotulo) + '</a>').join('') + '</nav><main>';
    d.abas.forEach((a, i) => {
      const q = srcs[i];
      h += '<section id="aba-' + i + '"><h2>' + esc(a.rotulo) + '</h2>'
        + (q.length ? '<div class="anim" data-q="' + esc(JSON.stringify(q)) + '"><img alt="' + esc(a.rotulo) + '" src="' + esc(q[0]) + '"></div><div class="barra"><button type="button">⏸</button><input type="range" min="0" value="0"><span>' + q.length + ' quadro(s)</span></div>' : '')
        + (a.ctl.length ? '<div class="ctl">Controles no app: ' + a.ctl.map((c) => '<span>' + esc(c) + '</span>').join('') + '</div>' : '')
        + '<div class="txt">' + (a.texto || '') + '</div></section>';
    });
    h += '</main><footer>Catalogação de Itens — modo estudo</footer>' + (unico ? '<script>' + JS + '</' + 'script>' : '<script src="script.js"></' + 'script>') + '</body></html>';
    return h;
  }
  async function exportar(api, formato, aoProgresso) {
    const d = await coletar(api, aoProgresso), nome = slug(d.titulo);
    if (formato === 'unico') { baixar(nome + '.html', new Blob([montarHtml(d, d.abas.map((a) => a.quadros), true)], { type: 'text/html' })); return d; }
    if (!window.JSZip) await carregar('lib/jszip.min.js');
    const z = new JSZip(), raiz = z.folder(nome), srcs = d.abas.map((a, i) => a.quadros.map((q, k) => { const p = 'imagens/' + String(i + 1).padStart(2, '0') + '-' + slug(a.rotulo) + '/quadro-' + String(k + 1).padStart(2, '0') + '.png'; raiz.file(p, q.split(',')[1], { base64: true }); return p; }));
    raiz.file('index.html', montarHtml(d, srcs, false)); raiz.file('estilo.css', CSS); raiz.file('script.js', JS);
    raiz.file('LEIA-ME.txt', d.titulo + '\r\nModo estudo exportado do Catalogação de Itens em ' + d.em + '.\r\nAbra index.html no navegador. Pastas: imagens/<aba>/quadro-NN.png (a sequência de cada aba), estilo.css, script.js.\r\n');
    baixar(nome + '.zip', await z.generateAsync({ type: 'blob' })); return d;
  }
  /* ───────────── [349ª] página interativa ───────────── */
  let ULT = null;   /* o item de ObjDocsEstudos que abriu o estudo mais recente */
  function anotarEstudos() {
    const D = window.ObjDocsEstudos; if (!D) return;
    Object.keys(D).forEach((tipo) => { const L = D[tipo]; if (!Array.isArray(L)) return; L.forEach((it, i) => {
      if (!it || typeof it.abrir !== 'function' || it.abrir._x349) return; const o = it.abrir;
      it.abrir = function () { ULT = { tipo, i, rotulo: it.rotulo || '', t: Date.now() }; return o.apply(this, arguments); }; it.abrir._x349 = true;
    }); });
  }
  setInterval(anotarEstudos, 1200);
  /* o que a página exportada roda ANTES de tudo: isola os dados, dispensa o service worker e, com o app pronto, abre só o estudo */
  const LANCADOR = `(function(){'use strict';var C=window.ESTUDO_AUTONOMO349;if(!C)return;
document.documentElement.classList.add('estudo-autonomo');
function memoria(){var d=Object.create(null),s={getItem:function(k){k=String(k);return k in d?d[k]:null},setItem:function(k,v){d[String(k)]=String(v)},removeItem:function(k){delete d[String(k)]},clear:function(){Object.keys(d).forEach(function(k){delete d[k]})},key:function(i){return Object.keys(d)[i]||null}};Object.defineProperty(s,'length',{get:function(){return Object.keys(d).length}});return s}
['localStorage','sessionStorage'].forEach(function(n){var m=memoria();try{Object.defineProperty(window,n,{configurable:true,get:function(){return m}})}catch(e){}});
try{var F=window.IDBFactory&&IDBFactory.prototype;if(F&&!F.__estudo349){var ab=F.open,ap=F.deleteDatabase;F.open=function(n,v){return v===undefined?ab.call(this,n+'__estudo'):ab.call(this,n+'__estudo',v)};F.deleteDatabase=function(n){return ap.call(this,n+'__estudo')};F.__estudo349=true}}catch(e){}
try{var fo=window.fetch;if(fo)window.fetch=function(u,o){var m=String((o&&o.method)||(u&&u.method)||'GET').toUpperCase();if(m!=='GET'&&m!=='HEAD')return Promise.resolve(new Response('',{status:503,statusText:'pagina-independente'}));return fo.apply(this,arguments)}}catch(e){}
try{delete Navigator.prototype.serviceWorker}catch(e){}
/* arquivo único: os arquivos pedidos em tempo de execução (scripts, imagens) saem do que veio embutido */
var EMB=window.ESTUDO_EMBUTIDOS349;if(EMB){var urls={},b64=function(s){var b=atob(s),n=b.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=b.charCodeAt(i);return u},rel=function(u){try{var a=new URL(u,location.href),base=new URL('.',location.href);if(a.href.indexOf(base.href)!==0)return null;return decodeURIComponent(a.href.slice(base.href.length).split(/[?#]/)[0])}catch(e){return null}},
de=function(u){var p=rel(u);if(!p||!EMB[p])return null;if(!urls[p]){var e=EMB[p];urls[p]=URL.createObjectURL(new Blob([e.b?b64(e.d):e.d],{type:e.t}))}return urls[p]};
[[HTMLScriptElement,'src'],[HTMLImageElement,'src'],[HTMLLinkElement,'href']].forEach(function(x){try{var d=Object.getOwnPropertyDescriptor(x[0].prototype,x[1]);Object.defineProperty(x[0].prototype,x[1],{configurable:true,enumerable:true,get:function(){return d.get.call(this)},set:function(v){d.set.call(this,de(v)||v)}})}catch(e){}});
var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){if((n==='src'||n==='href')&&(this.tagName==='SCRIPT'||this.tagName==='IMG'||this.tagName==='LINK')){var r=de(v);if(r)v=r}return sa.call(this,n,v)};
var f2=window.fetch;if(f2)window.fetch=function(u,o){var r=typeof u==='string'?de(u):null;return r?f2.call(this,r,o):f2.apply(this,arguments)}}
var st=document.createElement('style');st.textContent='html.estudo-autonomo,html.estudo-autonomo body{background:#0f172a!important;overflow:hidden}html.estudo-autonomo body>*:not(.e320):not(.eL357):not(.radE):not(.pcbE):not(.dirE):not(.cineE):not(.crtE):not(.dosE):not(#ea349){display:none!important}html.estudo-autonomo .crtE{inset:0!important;border-radius:0!important;border:0!important}html.estudo-autonomo .e320{left:0!important;top:0!important;transform:none!important;width:100vw!important;max-width:100vw!important;height:100vh!important;max-height:100vh!important;border-radius:0!important;border:0!important}html.estudo-autonomo .e320 .cab{cursor:default}html.estudo-autonomo .x348{display:none!important}html.estudo-autonomo .eL357,html.estudo-autonomo .radE,html.estudo-autonomo .pcbE,html.estudo-autonomo .dirE,html.estudo-autonomo .cineE,html.estudo-autonomo .dosE{left:0!important;top:0!important;right:0!important;bottom:0!important;transform:none!important;width:100vw!important;max-width:100vw!important;height:100vh!important;max-height:100vh!important;border-radius:0!important;border:0!important}#ea349{position:fixed;inset:0;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;color:#e2e8f0;font:15px system-ui,sans-serif;background:#0f172a;z-index:10400;text-align:center;padding:20px}#ea349 button{font:15px system-ui;padding:8px 18px;border-radius:8px;border:1px solid #38bdf8;background:#0369a1;color:#fff;cursor:pointer}';(document.head||document.documentElement).appendChild(st);
/* [374ª D] "Acabou indo junto os botões 'Ocultar o cabeçalho do app' e 'Telas do app'" — botões que o app põe fora do <body> ou com estilo
   próprio passavam pela regra acima: agora TUDO que não é o estudo fica escondido com estilo inline !important (vale sobre qualquer CSS) */
var EST='.e320,.eL357,.radE,.pcbE,.dirE,.cineE,.crtE,.dosE,#ea349';function esconder(){var r=[document.documentElement];if(document.body)r.push(document.body);r.forEach(function(p){for(var i=0;i<p.children.length;i++){var el=p.children[i];if(el===document.head||el===document.body||/^(SCRIPT|STYLE|LINK|META|TITLE)$/.test(el.tagName))continue;if(el.matches&&el.matches(EST))continue;if(el.style.getPropertyValue('display')!=='none'||el.style.getPropertyPriority('display')!=='important')el.style.setProperty('display','none','important')}})}
try{new MutationObserver(esconder).observe(document.documentElement,{childList:true,subtree:false});var ob=setInterval(function(){if(document.body){clearInterval(ob);new MutationObserver(esconder).observe(document.body,{childList:true});esconder()}},50)}catch(e){}
var capa=null,abriu=false,tent=0;function tela(t,botao){if(!document.body)return;if(!capa){capa=document.createElement('div');capa.id='ea349';document.body.appendChild(capa)}capa.innerHTML='<div style="font-size:20px"><b></b></div><div class="m"></div>';capa.querySelector('b').textContent=C.titulo||'Modo estudo';capa.querySelector('.m').textContent=t;if(botao){var b=document.createElement('button');b.textContent=botao;b.onclick=function(){abrir(true)};capa.appendChild(b)}capa.style.display='flex'}
function abrir(deNovo){var D=window.ObjDocsEstudos,L=D&&D[C.tipo],it=L&&L[C.i];if(!it||typeof it.abrir!=='function')return false;if(!window.Estudo320||!window.MapConfig||!MapConfig._cache)return false;
try{it.abrir(C.opc||{})}catch(e){tela('Não deu para abrir o estudo: '+e.message,'Tentar de novo');return true}
abriu=true;if(capa)capa.style.display='none';if(C.aba&&!deNovo)setTimeout(function(){var b=document.querySelector('.e320 [data-aba="'+C.aba+'"],.eL357 [data-aba="'+C.aba+'"],.radE [data-aba="'+C.aba+'"],.pcbE [data-aba="'+C.aba+'"],.dirE [data-aba="'+C.aba+'"],.cineE [data-aba="'+C.aba+'"],.crtE [data-aba="'+C.aba+'"]');if(b)b.click()},400);return true}
var iv=setInterval(function(){if(!document.body)return;if(!abriu){if(!capa)tela('Carregando o modo estudo…');if(abrir()||++tent>240){if(!abriu)tela('O modo estudo não carregou. Recarregue a página.');}return}
if(!document.querySelector('.e320,.eL357,.radE,.pcbE,.dirE,.cineE,.crtE,.dosE'))tela('O estudo foi fechado.','🔬 Abrir de novo')},500);
document.title=C.titulo||document.title})();`;
  function fonteDoApp() {
    const X = window.ExportarApp; if (!X || !X._obterFonte) return Promise.reject(new Error('o leitor de arquivos do app (js/exportar-app.js) não carregou'));
    return X._obterFonte.call(Object.assign(Object.create(X), { _status() {} }));
  }
  const MIME = { js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', html: 'text/html', txt: 'text/plain', obj: 'text/plain', mtl: 'text/plain', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };
  const ext = (p) => (/\.([a-z0-9]+)$/i.exec(p) || [0, ''])[1].toLowerCase(), ehTexto = (p) => /^(js|css|json|svg|html|txt|obj|mtl)$/.test(ext(p));
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const txt = (u8) => new TextDecoder('utf-8').decode(u8);
  /* os arquivos que o app usou nesta sessão (os do index.html e os pedidos depois), relativos à pasta do app */
  function usadosNaSessao() {
    const base = new URL('.', location.href).href, out = new Set();
    try { performance.getEntriesByType('resource').forEach((e) => { if (e.name.indexOf(base) === 0) out.add(decodeURIComponent(e.name.slice(base.length).split(/[?#]/)[0])); }); } catch (e) { /* ignora */ }
    document.querySelectorAll('script[src],link[href],img[src]').forEach((n) => { const u = n.src || n.href; if (u && u.indexOf(base) === 0) out.add(decodeURIComponent(u.slice(base.length).split(/[?#]/)[0])); });
    return out;
  }
  async function exportarInterativa(api, formato, aoProgresso) {
    const origem = api._origem349; if (!origem) throw new Error('este estudo não foi aberto pelo botão de modo estudo de um objeto; use a página leve');
    const prog = (t) => { if (aoProgresso) aoProgresso(t); };
    prog('lendo os arquivos do app…'); const F = await fonteDoApp(); if (!F) throw new Error('a pasta do app não foi escolhida');
    const tem = new Set(F.caminhos), idx = txt(await F.ler('index.html')), usados = usadosNaSessao();
    const estaticos = []; idx.replace(/<script[^>]*\ssrc="([^"]+)"[^>]*>\s*<\/script>|<link[^>]*\shref="([^"]+)"[^>]*>/g, (m, a, b) => { const p = (a || b).split(/[?#]/)[0]; if (tem.has(p)) estaticos.push(p); return m; });
    const quer = new Set(estaticos); usados.forEach((p) => { if (tem.has(p)) quer.add(p); });
    F.caminhos.forEach((p) => { if (/^assets\/texturas\//.test(p) || /^(manifest\.json|favicon\.ico)$/.test(p) || /^assets\/icones?\//.test(p)) quer.add(p); });
    ['sw.js', 'index.html', 'index.php'].forEach((p) => quer.delete(p)); [...quer].forEach((p) => { if (/^(server|storage|extensoes\/servidor|tst)\//.test(p) || /\.(zip|opm)$/i.test(p)) quer.delete(p); });
    /* [374ª D] "Faça uma depuração na exportação tanto do modo estudo dos objetos quanto do app ou partes dele, verifique a real necessidade de
       cada dependência, testando e verificando o que realmente é necessário que seja exportado junto." — js/estudo-dependencias-374.js decide,
       para o tipo deste estudo, quais scripts do index.html ele precisa (núcleo medido + quem cita o tipo + quem define cada nome que esses
       scripts usam sem proteção); os demais ficam fora do pacote e do index.html exportado. Validado na bancada em 15 estudos de todas as
       famílias de janela (abre, todas as abas trocam, o desenho sai igual, sem erros). EstudoExportar348.completo = true exporta tudo. */
    const DEP = window.EstudoDeps374, fora = new Set();
    if (DEP && DEP.resolver && !(window.EstudoExportar348 && EstudoExportar348.completo)) {
      prog('vendo quais scripts este estudo usa…');
      const ordem = estaticos.filter((p) => /\.js$/i.test(p)), textos = new Map();
      { let k = 0; const um = async () => { while (k < ordem.length) { const p = ordem[k++]; try { textos.set(p, txt(await F.ler(p))); } catch (e) { textos.set(p, ''); } } }; await Promise.all(Array.from({ length: 12 }, um)); }
      try {
        const R = DEP.resolver(origem.tipo, textos, ordem); R.fora.forEach((p) => { if (quer.has(p)) { quer.delete(p); fora.add(p); } });
        /* os arquivos pedidos DURANTE a sessão (mapas, modelos, imagens, scripts carregados depois) só vão se algum script do estudo cita o nome
           deles — antes, tudo o que o app tinha carregado até ali (texturas do mapa aberto, modelos, dados) ia junto */
        const base = new Set(estaticos), citado = [...R.precisa].map((p) => textos.get(p) || '').join('\n'); let n = 0;
        [...quer].forEach((p) => { if (base.has(p) || /^assets\/(texturas|icones?)\//.test(p) || /^(manifest\.json|favicon\.ico)$/.test(p)) return; const nm = p.split('/').pop(); if (nm && citado.indexOf(nm) >= 0) return; quer.delete(p); n++; });
        if (n) prog(n + ' arquivos carregados na sessão que o estudo não usa ficaram de fora');
        /* [378ª] arquivos que o estudo pede só quando precisa (texto da Bíblia, gravuras): ele diz quais; antes, ia só o que já tinha sido aberto na sessão */
        const RE = api.arquivosExportar378 ? api.arquivosExportar378() : []; F.caminhos.forEach((p) => { if (RE.some((r) => r.test(p))) quer.add(p); });
      } catch (e) { console.warn('[EstudoExportar] dependências', e); }
      prog('dependências: ' + (ordem.length - fora.size) + ' de ' + ordem.length + ' scripts vão junto (' + fora.size + ' ficam de fora)');
    }
    const titulo = tituloDe(api) || 'Modo estudo', nome = slug(titulo) + '-interativo';
    const cfgJs = 'window.ESTUDO_AUTONOMO349=' + JSON.stringify({ tipo: origem.tipo, i: origem.i, rotulo: origem.rotulo, titulo, aba: api.aba || null, opc: api.estadoExportar378 ? api.estadoExportar378() : null, exportadoEm: new Date().toISOString(), versao: (window.Utils && Utils.APP_VERSION) || '' }) + ';';
    const lista = [...quer].sort(), dados = new Map(); let n = 0;
    /* [374ª D] leitura em paralelo (12 por vez): a exportação lia um arquivo de cada vez (minutos com ~1000 arquivos) */
    { let k = 0; const um = async () => { while (k < lista.length) { const p = lista[k++]; try { dados.set(p, await F.ler(p)); } catch (e) { /* arquivo listado mas ausente: segue */ } if (++n % 25 === 0) prog('lendo ' + n + ' de ' + lista.length + ' arquivos…'); } }; await Promise.all(Array.from({ length: 12 }, um)); }
    const cabeca = (h) => h.replace(/<title>[\s\S]*?<\/title>/i, () => '<title>' + esc(titulo) + '</title>').replace(/<script[^>]*\ssrc="([^"]+)"[^>]*>\s*<\/script>[^\n]*\n?/g, (m, src) => (fora.has(src.split(/[?#]/)[0]) ? '' : m));
    if (formato === 'pasta') {
      if (!window.JSZip) await carregar('lib/jszip.min.js');
      const z = new JSZip(), raiz = z.folder(nome);
      dados.forEach((u8, p) => raiz.file(p, u8));
      raiz.file('estudo-config.js', cfgJs); raiz.file('estudo-autonomo.js', LANCADOR);
      raiz.file('index.html', cabeca(idx).replace(/<script/i, () => '<script src="estudo-config.js"></' + 'script>\n<script src="estudo-autonomo.js"></' + 'script>\n<script'));
      raiz.file('LEIA-ME.txt', titulo + '\r\nModo estudo exportado do Catalogação de Itens em ' + new Date().toLocaleString('pt-BR') + ' — página INTERATIVA e independente.\r\n\r\nComo abrir: duplo clique em index.html (funciona direto do computador, em file:///, sem internet).\r\nO que tem aqui: index.html, estudo-config.js (qual estudo abrir), estudo-autonomo.js (abre só o estudo e isola os dados) e as pastas js/, lib/ e css/ com o programa.\r\nEsta página não lê nem altera os dados do app: o armazenamento dela fica em memória.\r\n');
      prog('compactando ' + dados.size + ' arquivos…');
      baixar(nome + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }));
      return { arquivos: dados.size, nome: nome + '.zip' };
    }
    /* arquivo único: os scripts e estilos do index.html entram no próprio HTML; o resto (pedido em tempo de execução) vai embutido e é
       servido por endereços de memória (blob:) pelo lançador */
    prog('montando o arquivo único…');
    const fecha = (c) => c.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), dentro = new Set();   /* dentro de <script>: "</script" fecharia a tag e "<!--" muda o modo de leitura do HTML */
    let h = cabeca(idx).replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)>\s*<\/script>/g, (m, a, src, c) => { const p = src.split(/[?#]/)[0], u = dados.get(p); if (!u) return m; dentro.add(p); return '<script' + a + c + ' data-arquivo="' + esc(p) + '">' + fecha(txt(u)) + '</' + 'script>'; });
    h = h.replace(/<link([^>]*)\shref="([^"]+)"([^>]*)>/g, (m, a, href, c) => { const p = href.split(/[?#]/)[0], u = dados.get(p); if (!u || !/stylesheet/i.test(a + c) || ext(p) !== 'css') return m; dentro.add(p);
      const dir = p.replace(/[^/]*$/, ''), css = txt(u).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (mm, q, ref) => { if (/^(data:|https?:|#)/.test(ref)) return mm; const alvo = new URL(ref, 'http://x/' + dir).pathname.slice(1), b = dados.get(decodeURIComponent(alvo)); return b ? 'url(data:' + (MIME[ext(alvo)] || 'application/octet-stream') + ';base64,' + b64(b) + ')' : mm; });
      return '<style data-arquivo="' + esc(p) + '">' + css.replace(/<\/style/gi, '<\\/style') + '</style>'; });
    const emb = {}; dados.forEach((u8, p) => { if (dentro.has(p)) return; const t = ehTexto(p); emb[p] = { t: MIME[ext(p)] || 'application/octet-stream', b: t ? 0 : 1, d: t ? txt(u8) : b64(u8) }; });
    const antes = '<script>' + cfgJs + '</' + 'script>\n<script>window.ESTUDO_EMBUTIDOS349=' + fecha(JSON.stringify(emb)) + ';</' + 'script>\n<script>' + fecha(LANCADOR) + '</' + 'script>\n';
    h = h.replace(/<script/i, () => antes + '<script');
    baixar(nome + '.html', new Blob([h], { type: 'text/html' }));
    return { arquivos: dados.size, nome: nome + '.html', bytes: h.length };
  }
  /* a janela de escolha */
  function escolher(api, b) {
    document.querySelectorAll('.x349-esc').forEach((x) => x.remove());
    const d = document.createElement('div'); d.className = 'x349-esc'; d.style.cssText = 'position:fixed;inset:0;z-index:10600;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:13px system-ui,sans-serif';
    const tem = !!api._origem349, porServidor = /^https?:$/.test(location.protocol);
    d.innerHTML = '<div style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;padding:16px 18px;width:min(560px,94vw);box-shadow:0 12px 40px rgba(0,0,0,.6)"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1;font-size:15px">💾 Exportar o modo estudo como página</b><button type="button" data-x="fechar" style="background:#1e293b;color:inherit;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer">✕</button></div>'
      + '<p style="margin:0 0 10px;opacity:.8">A página funciona sozinha, sem o app e sem internet.</p>'
      + [['pasta', '🧩 Página interativa — pasta (.zip)', 'Igual ao app: abas, controles, arrastar, cena 3D e voz. Descompacte e abra o index.html.', tem], ['unico', '🧩 Página interativa — arquivo único (.html)', 'O mesmo, com tudo embutido num arquivo só (grande: dezenas de MB; demora um pouco para abrir).', tem], ['leve-unico', '🎞️ Página leve — arquivo único (.html)', 'Só a animação gravada de cada aba e os textos (sem os controles). Pequena.', true], ['leve-pasta', '🎞️ Página leve — pasta (.zip)', 'A animação gravada, organizada em index.html, estilo.css, script.js e imagens/.', true]]
        .map(([k, t, s2, ok]) => '<button type="button" data-x="' + k + '"' + (ok ? '' : ' disabled') + ' style="display:block;width:100%;text-align:left;margin:6px 0;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:inherit;cursor:' + (ok ? 'pointer' : 'not-allowed') + ';opacity:' + (ok ? 1 : .5) + '"><b>' + t + '</b><br><span style="opacity:.75">' + s2 + '</span></button>').join('')
      + '<p data-x="msg" style="margin:8px 0 0;opacity:.8;min-height:18px">' + (tem ? (porServidor ? '' : 'Aberto por file:///: para a página interativa o app vai pedir a pasta dele (onde está o index.html), para copiar os arquivos.') : 'Página interativa indisponível: este estudo não foi aberto pelo botão de modo estudo de um objeto.') + '</p></div>';
    document.body.appendChild(d);
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    const msg = (t) => { d.querySelector('[data-x="msg"]').textContent = t; };
    d.addEventListener('click', async (e) => {
      const bt = e.target.closest('[data-x]'); if (!bt || bt.disabled) { if (e.target === d) d.remove(); return; } const k = bt.dataset.x; if (k === 'msg') return; if (k === 'fechar') { d.remove(); return; }
      d.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      try {
        if (k === 'pasta' || k === 'unico') { const r = await exportarInterativa(api, k, msg); msg('Pronto: ' + r.nome + ' (' + r.arquivos + ' arquivos).'); }
        else { await exportar(api, k === 'leve-unico' ? 'unico' : 'pasta', (i, n, r) => msg('gravando ' + (i + 1) + '/' + n + ' ' + r)); msg('Pronto.'); }
        try { Utils.toast('💾 Modo estudo exportado.', { type: 'success' }); } catch (er) { /* ignora */ }
        setTimeout(() => d.remove(), 1600);
      } catch (er) { msg('Não deu para exportar: ' + er.message); d.querySelectorAll('button').forEach((x) => { x.disabled = x.dataset.x !== 'fechar' && x.dataset.x.indexOf('leve') !== 0 && !tem; }); }
    });
  }
  function instalar() {
    const E = window.Estudo320; if (!E || !E.janela || E.janela._x348) return !!(E && E.janela && E.janela._x348);
    const j0 = E.janela;
    E.janela = function () {
      const api = j0.apply(this, arguments);
      try { if (api && ULT && Date.now() - ULT.t < 4000) api._origem349 = { tipo: ULT.tipo, i: ULT.i, rotulo: ULT.rotulo }; } catch (e) { /* ignora */ }
      try {
        const cab = api && api.el && api.el.querySelector('.cab');
        if (cab && !cab.querySelector('.x348')) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'x348'; b.textContent = '💾 Exportar página'; b.title = 'Exportar este modo estudo como página web independente (arquivo único .html ou pasta organizada .zip)';
          b.style.cssText = 'margin-left:6px;font-size:12px;padding:2px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(56,189,248,.18);color:inherit;cursor:pointer';
          const fechar = cab.querySelector('[data-fechar], .fechar, button:last-of-type'); cab.insertBefore(b, fechar && fechar.parentNode === cab ? fechar : null);
          b.addEventListener('click', (e) => { e.stopPropagation(); escolher(api, b); });   /* [349ª] interativa (pasta ou arquivo único) ou leve (gravada) */
        }
      } catch (e) { /* ignora */ }
      return api;
    };
    Object.keys(j0).forEach((k) => { E.janela[k] = j0[k]; }); E.janela._x348 = true;
    return true;
  }
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 200) clearInterval(iv); }, 300);
  window.EstudoExportar348 = { coletar, exportar, montarHtml, exportarInterativa, escolher, LANCADOR, _ult: () => ULT };
})();
