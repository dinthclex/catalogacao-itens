/* js/exportar-objetos-365.js — [365ª rodada, lote 1] EXPORTAR UM OU MAIS OBJETOS COMO PÁGINA WEB (window.ExportarObjetos365)
 *
 * Pedido (verbatim): "Em Ajuda ('?', botão do cabeçalho do app), tem um botão 'Exportar versão do app'. Deve ser possível exportar um único
 * objeto por exemplo com todas as suas características (modo estudo, apresentação, poder observá-lo em 3D e 2D), apenas um objeto. Também
 * deve ser possível fazer isso com dois ou mais objetos. Deste modo, pode se ter uma página web só com aquele(s) objeto(s)."
 *
 * Como funciona (o mesmo caminho da "página interativa" do modo estudo — js/estudo-exportar.js, 349ª):
 *  • Onde: ❓ › 📦 Exportar versão do app › botão "🧩 Só objeto(s) — página web…"; e na janela 📤 Exportar objeto (propriedades) ›
 *    "🌐 Página web só com este objeto…".
 *  • Janela de escolha: os objetos do mapa aberto (com caixa de marcar; os já selecionados vêm marcados) e "➕ do catálogo" (busca nos
 *    tipos/modelos do app, entra um objeto novo com o tamanho padrão). Formato: pasta (.zip) ou arquivo único (.html, grande).
 *  • A página leva a cópia do programa do app (js/, lib/, css/, texturas e modelos — sem mapas de exemplo, demonstrações, pesquisas, servidor)
 *    e abre numa VITRINE: só aqueles objetos (com TODAS as características gravadas: ficha, especificações, patrimônio, histórico, cor,
 *    material, rotação…), cada um com 🎬 Apresentação, 🔬 Modo estudo (quando o tipo tem), 🗂️ Ficha, e os botões 🧊 Ver em 3D e 🗺️ Planta
 *    baixa (2D) com um mapa que só tem esses objetos, enfileirados.
 *  • A página não fica ligada ao app: os dados dela ficam à parte (armazenamento em memória e banco com o sufixo "__estudo", como no estudo),
 *    não lê nem muda mapas e patrimônios do app e não fala com servidor.
 *
 * [375ª B] Pedido (verbatim): "sobre a vitrine mencionada, ao abrir o app exportado, acaba ficando uma janela impossível de fechar. Podendo
 * fechá-la, deve ser possível acessá-la. Antes de mexer nisso, verifique a coerência do texto, pois o app acaba sendo exportado por inteiro.
 * Ao acessar as janelas do janela '📦 Exportar versão do app', as modificações e interações devem ser preservadas [...]. Por meio do
 * '📦 Exportar versão do app', deve ser possível exportar, também, apenas o(s) objeto(s). Do mesmo jeito que no modo estudo do objeto bília, pelo
 * botão 'Exportar página'."
 * Causas: (1) a janela da vitrine só tinha "recolher" (▾), nenhum ✕; (2) o texto dizia "abre numa vitrine só com eles", mas a página levava e
 * mostrava o app inteiro por trás; (3) fechar a janela a destruía e o que estava marcado se perdia.
 * Agora há três saídas, com o que cada uma leva dito no texto: "🧩 Só o(s) objeto(s)" (tela própria, o resto do app não aparece), "📦 O app
 * inteiro, aberto nos objetos" (a vitrine com ✕ e o botão 🧩 Objetos para reabrir) e "🎞️ Página leve" (imagens girando + a ficha, sem programa).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.ExportarObjetos365) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { Utils.toast(t, { type: tipo || 'ok', duration: 4200 }); } catch (e) { /* ignora */ } };
  const slug = (s) => String(s || 'objetos').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'objetos';
  const carregar = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });
  const baixar = (nome, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
  const rotTipo = (t) => { try { return (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(t)) || t || ''; } catch (e) { return t || ''; } };
  const rotModelo = (t, m) => { try { const d = window.ObjDet && ObjDet.REG && ObjDet.REG[t], x = d && d.modelos && d.modelos[m]; return (x && (x.rotulo || x.nome)) || m || ''; } catch (e) { return m || ''; } };
  const mapaAberto = () => { const V = window.View3D; if (V && V._map && V._engine && V._container && V._container.isConnected) return V._map; return (window.MapView && MapView._map) || null; };
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ─────────── o que a página exportada roda: isolamento (o mesmo do estudo) + a vitrine ─────────── */
  function lancador(soObjeto) {
    const L = (window.EstudoExportar348 && EstudoExportar348.LANCADOR) || '';
    const corte = L.indexOf("var st=document.createElement('style')");
    let base = corte > 0 ? L.slice(0, corte) : '';
    base = base.replace("var C=window.ESTUDO_AUTONOMO349;if(!C)return;\ndocument.documentElement.classList.add('estudo-autonomo');", "var C=window.VITRINE365;if(!C)return;document.documentElement.classList.add('vitrine365');");
    return base + (soObjeto ? SO_OBJETO : VITRINE) + '})();';
  }
  /* [375ª B] "Só o(s) objeto(s)": tela própria. Tudo o que não é a janela de um objeto fica escondido (a mesma regra do estudo exportado:
     estilo inline !important nos filhos da página), a Apresentação ocupa a tela e uma barra em cima troca de objeto e de vista. */
  const SO_OBJETO = `
var PODE='#so375,.apres-fundo,#objdocs-modal,.modal-backdrop,.jan346,.interobj,[class*="interagir"],.toast,.toasts,#toasts,.toast-wrap,.e320,.eL357,.radE,.pcbE,.dirE,.cineE,.crtE,.dosE,.objdocs-estudio,.confirma';
var css=document.createElement('style');css.textContent='html.vitrine365,html.vitrine365 body{background:#0f172a!important;overflow:hidden}html.vitrine365 .apres-fundo{top:46px!important;padding:0!important;background:#0f172a!important;z-index:1000!important}html.vitrine365 .apres-caixa{width:100%!important;height:100%!important;border-radius:0!important}html.vitrine365 .apres-caixa [data-a="fechar"],html.vitrine365 .apres-caixa [data-a329]{display:none!important}#so375{position:fixed;left:0;right:0;top:0;height:46px;z-index:1001;display:flex;align-items:center;gap:6px;padding:0 10px;background:#111827;color:#e2e8f0;border-bottom:1px solid #334155;font:13px system-ui,sans-serif;overflow-x:auto}#so375 b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:80px}#so375 button,#so375 select{flex:none}#so375 select{max-width:220px}html.vitrine365 [data-a="selecionar"],html.vitrine365 .x348,html.vitrine365 .sel373,html.vitrine365 .apres-caixa [title*="elecionar este"]{display:none!important}html.vitrine365 .e320{left:0!important;top:46px!important;transform:none!important;width:100vw!important;max-width:100vw!important;height:calc(100vh - 46px)!important;max-height:none!important;border-radius:0!important;border:0!important}#so375 select,#so375 button{font:inherit;color:inherit;background:#1e293b;border:1px solid #475569;border-radius:7px;padding:5px 9px;cursor:pointer;white-space:nowrap}#so375 button.at{background:#0369a1;border-color:#38bdf8}#so375 .f{flex:1}@media(max-width:760px){html.vitrine365 .apres-caixa{flex-direction:column}}';
document.head.appendChild(css);
function esconder(){if(!document.body)return;[document.documentElement,document.body].forEach(function(p){for(var i=0;i<p.children.length;i++){var el=p.children[i];if(el===document.head||el===document.body||/^(SCRIPT|STYLE|LINK|META|TITLE)$/.test(el.tagName))continue;var ok=el.matches(PODE)&&!/splash|config/i.test(el.id+' '+el.className);if(ok){if(el.dataset.so375){el.style.removeProperty('display');delete el.dataset.so375}continue}if(el.style.getPropertyValue('display')!=='none'||el.style.getPropertyPriority('display')!=='important'){el.dataset.so375='1';el.style.setProperty('display','none','important')}}})}
var ob=setInterval(function(){if(!document.body)return;clearInterval(ob);new MutationObserver(esconder).observe(document.body,{childList:true});new MutationObserver(esconder).observe(document.documentElement,{childList:true});esconder();setInterval(esconder,1500)},40);
var I=0,VISTA='apres',sair=null,L=function(s){return String(s||'').replace(/[<>&"]/g,'')};
function barra(){var p=document.createElement('div');p.id='so375';p.innerHTML='<b>🧩 '+L(C.titulo)+'</b>'+(C.itens.length>1?'<select title="Escolher o objeto">'+C.itens.map(function(it,i){return '<option value="'+i+'">'+L(it.rotulo)+'</option>'}).join('')+'</select>':'')+'<button data-v="apres">🎬 Apresentação</button><button data-v="estudo">🔬 Modo estudo</button><button data-v="ficha">🗂️ Ficha</button><button data-v="doc">📖 Documentação</button><span class="f"></span><small style="opacity:.6;white-space:nowrap">exportado em '+new Date(C.exportadoEm).toLocaleDateString('pt-BR')+'</small>';
document.body.appendChild(p);p.addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(b)ver(b.dataset.v)});var s=p.querySelector('select');if(s)s.onchange=function(){I=+s.value;ver('apres')};return p}
function fecharOutras(){document.querySelectorAll('.e320,.eL357,.radE,.pcbE,.dirE,.cineE,.crtE,.dosE,#objdocs-modal,.jan346').forEach(function(j){var b=j.querySelector('[data-fechar],.fechar,[data-x],.cab button:last-of-type');try{if(b)b.click()}catch(e){}if(j.isConnected)j.remove()})}
function ver(v){var it=C.itens[I],o=it.obj;fecharOutras();try{
 if(v==='apres'||!document.querySelector('.apres-fundo'))ApresentacaoModelos.abrir(o.tipo,o.modelo||null);
 if(v==='estudo'){var D=window.ObjDocsEstudos,E=D&&D[o.tipo];if(E&&E[0]&&E[0].abrir)E[0].abrir({})}
 if(v==='ficha'&&window.JanelasObjeto346)JanelasObjeto346.abrirFicha(MAPA,MAPA.objects[I]||o,false);
 if(v==='doc'&&window.ObjDocs)ObjDocs.abrir(o.tipo);
 }catch(e){console.warn('[só objeto]',e)}
 document.querySelectorAll('#so375 [data-v]').forEach(function(b){b.classList.toggle('at',b.dataset.v===v);if(b.dataset.v==='estudo')b.style.display=it.estudo?'':'none'})}
var MAPA=null,pronto=false,tent=0,iv=setInterval(async function(){if(pronto)return;if(!(window.App&&window.DB&&window.Mapping&&window.MapConfig&&MapConfig._cache&&window.ApresentacaoModelos&&window.ObjDocs&&document.body)){if(++tent>300)clearInterval(iv);return}
 pronto=true;clearInterval(iv);MAPA=Mapping.newMap({nome:C.titulo});MAPA.objects=C.itens.map(function(it){return JSON.parse(JSON.stringify(it.obj))});try{Mapping.ensureNewFields(MAPA)}catch(e){}
 barra();document.title=C.titulo;ver('apres');
 setInterval(function(){if(!document.querySelector('.apres-fundo'))ApresentacaoModelos.abrir(C.itens[I].obj.tipo,C.itens[I].obj.modelo||null)},1500)},300);
`;
  const VITRINE = `
var css=document.createElement('style');css.textContent='#vt365{position:fixed;left:14px;top:64px;z-index:2147480500;width:340px;max-height:calc(100vh - 90px);overflow:auto;background:rgba(15,23,42,.97);color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.5);font:13px/1.4 system-ui,sans-serif}#vt365 header{display:flex;align-items:center;gap:6px;padding:9px 11px;border-bottom:1px solid #334155;cursor:move}#vt365 header b{flex:1;font-size:14px}#vt365 .o{padding:8px 11px;border-bottom:1px solid #1e293b}#vt365 .o b{display:block;margin-bottom:4px}#vt365 .o small{opacity:.7;display:block;margin-bottom:5px}#vt365 button{cursor:pointer;margin:2px 3px 2px 0;border-radius:7px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;padding:4px 8px;font:inherit;font-size:12px}#vt365 button:hover{background:#334155}#vt365 .g{display:flex;flex-wrap:wrap;gap:3px;padding:8px 11px}#vt365.min .o,#vt365.min .g{display:none}';
document.head.appendChild(css);
var MAPA=null,pronto=false;try{localStorage.setItem('catalogo_opMode','mapeamento')}catch(e){}
function semAbertura(){var n=0,t=setInterval(function(){var b=[].slice.call(document.querySelectorAll('button')).find(function(x){return /Mapeamento de ambientes/.test(x.textContent)&&x.offsetParent});if(b){b.click();clearInterval(t)}if(++n>40)clearInterval(t)},500)}
function esp(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function montar(){
 var m=Mapping.newMap({nome:C.titulo});m.id='vitrine365';m.nome=C.titulo;m.objects=[];var x=0;
 C.itens.forEach(function(it){var o=JSON.parse(JSON.stringify(it.obj));var w=Math.max(.3,+o.largura||.6);x+=w/2;o.x=+x.toFixed(3);o.y=0;o.piso=0;delete o.layerId;m.objects.push(o);x+=w/2+.8});
 var dx=x/2;m.objects.forEach(function(o){o.x=+(o.x-dx).toFixed(3)});
 try{Mapping.ensureNewFields(m)}catch(e){}try{Mapping.ensureAllElementsLayered&&Mapping.ensureAllElementsLayered(m)}catch(e){}
 await DB.saveMap(m,{immediate:true});try{await DB.setCurrentMap(m.id)}catch(e){}MAPA=m;return m}
function painel(){var p=document.getElementById('vt365');if(p)return p;p=document.createElement('div');p.id='vt365';
 var h='<header><b>🧩 '+C.titulo.replace(/[<>&]/g,'')+'</b><button data-a="min" title="Recolher/abrir">▾</button><button data-a="x" title="Fechar esta janela (o botão 🧩 Objetos abre de novo)">✕</button></header><div class="g"><button data-a="3d">🧊 Ver em 3D</button><button data-a="2d">🗺️ Planta baixa (2D)</button></div>';
 C.itens.forEach(function(it,i){h+='<div class="o"><b>'+it.rotulo.replace(/[<>&]/g,'')+'</b><small>'+(it.sub||'').replace(/[<>&]/g,'')+'</small><button data-a="apres" data-i="'+i+'">🎬 Apresentação</button>'+(it.estudo?'<button data-a="estudo" data-i="'+i+'">🔬 Modo estudo</button>':'')+'<button data-a="ficha" data-i="'+i+'">🗂️ Ficha</button><button data-a="doc" data-i="'+i+'">📖 Documentação</button></div>'});
 h+='<div class="g" style="opacity:.7;font-size:11.5px">Página exportada do Catalogação de Itens ('+(C.versao||'')+') em '+new Date(C.exportadoEm).toLocaleString('pt-BR')+'. Os dados desta página ficam só nela.</div>';
 p.innerHTML=h;document.body.appendChild(p);
 var hd=p.querySelector('header'),ox=0,oy=0,arr=false;hd.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;arr=true;var r=p.getBoundingClientRect();ox=e.clientX-r.left;oy=e.clientY-r.top;hd.setPointerCapture(e.pointerId)});hd.addEventListener('pointermove',function(e){if(!arr)return;p.style.left=Math.max(0,e.clientX-ox)+'px';p.style.top=Math.max(0,e.clientY-oy)+'px'});hd.addEventListener('pointerup',function(){arr=false});
 p.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b)return;acao(b.dataset.a,+b.dataset.i)});return p}
function reabrir(){var b=document.getElementById('vt365b');if(!b){b=document.createElement('button');b.id='vt365b';b.type='button';b.textContent='🧩 Objetos';b.title='Abrir a janela dos objetos desta página';b.style.cssText='position:fixed;left:10px;bottom:46px;z-index:2147480400;border-radius:999px;border:1px solid #38bdf8;background:rgba(15,23,42,.95);color:#e2e8f0;padding:6px 12px;font:600 13px system-ui,sans-serif;cursor:pointer';b.onclick=function(){b.style.display='none';var p=painel();p.style.display='';p.classList.remove('min')};document.body.appendChild(b)}b.style.display=''}
function objDe(i){var it=C.itens[i];return MAPA&&MAPA.objects.find(function(o){return o.id===it.obj.id})}
async function acao(a,i){
 try{
 if(a==='x'){document.getElementById('vt365').style.display='none';reabrir();return}
 if(a==='min'){document.getElementById('vt365').classList.toggle('min');return}
 if(a==='3d'){await App.openView3D(MAPA.id);return}
 if(a==='2d'){try{if(window.View3D&&View3D._container&&View3D._container.isConnected&&App.closeView3D)await App.closeView3D()}catch(e){}App.navigate('mapa');await esp(900);var c=document.getElementById('classicmode-splash-close');if(c){c.click();await esp(400);App.navigate('mapa');await esp(900)}var pb=document.getElementById('mapa-entry-planta');if(pb)pb.click();return}
 var it=C.itens[i];
 if(a==='apres'){if(window.ApresentacaoModelos)ApresentacaoModelos.abrir(it.obj.tipo,it.obj.modelo||null);return}
 if(a==='doc'){if(window.ObjDocs)ObjDocs.abrir(it.obj.tipo);return}
 if(a==='estudo'){var D=window.ObjDocsEstudos,L=D&&D[it.obj.tipo];if(L&&L[0]&&L[0].abrir)L[0].abrir({});return}
 if(a==='ficha'){if(window.JanelasObjeto346)JanelasObjeto346.abrirFicha(MAPA,objDe(i)||it.obj,!!(window.View3D&&View3D._engine&&View3D._container&&View3D._container.isConnected));return}
 }catch(e){console.warn('[vitrine]',e);alert('Não deu: '+(e&&e.message||e))}}
var tent=0,iv=setInterval(async function(){if(pronto)return;if(!(window.App&&window.DB&&window.Mapping&&window.MapConfig&&MapConfig._cache&&document.body)){if(++tent>300)clearInterval(iv);return}
 pronto=true;clearInterval(iv);try{await DB.setSetting('splashSempreAoAbrir',false);await DB.setSetting('classicOperationMode','mapeamento')}catch(e){}semAbertura();try{await montar()}catch(e){console.warn('[vitrine] mapa',e)}painel();document.title=C.titulo},400);
`;

  /* ─────────── geração ─────────── */
  function fonteDoApp() {
    const X = window.ExportarApp; if (!X || !X._obterFonte) return Promise.reject(new Error('o leitor de arquivos do app (js/exportar-app.js) não carregou'));
    return X._obterFonte.call(Object.assign(Object.create(X), { _status() {} }));
  }
  const MIME = { js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', html: 'text/html', txt: 'text/plain', obj: 'text/plain', mtl: 'text/plain', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };
  const ext = (p) => (/\.([a-z0-9]+)$/i.exec(p) || [0, ''])[1].toLowerCase(), ehTexto = (p) => /^(js|css|json|svg|html|txt|obj|mtl)$/.test(ext(p));
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const txt = (u8) => new TextDecoder('utf-8').decode(u8);
  /** quais arquivos do app vão: o programa todo (os módulos são carregados sob demanda), sem dados de exemplo/servidor */
  function quais(caminhos) {
    return caminhos.filter((p) => {
      if (/^(js|lib|css)\//.test(p)) return !/\.(zip|opm|md)$/i.test(p);
      if (/^assets\/(texturas|icones?|modelos|biblia|sons|audio|fontes)\//.test(p)) return true;
      return /^(manifest\.json|favicon\.ico|LICENSE)$/.test(p);
    });
  }
  async function gerar(itens, formato, titulo, prog, soObjeto) {
    prog = prog || (() => {}); if (formato === 'leve') return gerarLeve(itens, titulo, prog);
    prog('lendo os arquivos do app…'); const F = await fonteDoApp(); if (!F) throw new Error('a pasta do app não foi escolhida');
    const idx = txt(await F.ler('index.html')), lista = quais(F.caminhos).sort(), dados = new Map(); let n = 0;
    for (const p of lista) { try { dados.set(p, await F.ler(p)); } catch (e) { /* listado mas ausente */ } if (++n % 40 === 0) prog('lendo ' + n + ' de ' + lista.length + ' arquivos…'); }
    const cfg = { titulo, itens, exportadoEm: new Date().toISOString(), versao: (window.Utils && Utils.APP_VERSION) || '' };
    const cfgJs = 'window.VITRINE365=' + JSON.stringify(cfg) + ';', L = lancador(soObjeto), nome = slug(titulo) + '-pagina';
    const cabeca = (h) => h.replace(/<title>[\s\S]*?<\/title>/i, () => '<title>' + esc(titulo) + '</title>');
    if (formato === 'pasta') {
      if (!window.JSZip) await carregar('lib/jszip.min.js');
      const z = new JSZip(), raiz = z.folder(nome);
      dados.forEach((u8, p) => raiz.file(p, u8));
      raiz.file('vitrine-config.js', cfgJs); raiz.file('vitrine-autonoma.js', L);
      raiz.file('index.html', cabeca(idx).replace(/<script/i, () => '<script src="vitrine-config.js"></' + 'script>\n<script src="vitrine-autonoma.js"></' + 'script>\n<script'));
      raiz.file('LEIA-ME.txt', titulo + '\r\nPágina exportada do Catalogação de Itens em ' + new Date().toLocaleString('pt-BR') + ' (' + cfg.versao + ').\r\n\r\nComo abrir: duplo clique em index.html (funciona direto do computador, em file:///, sem internet).\r\n'
        + 'Objetos: ' + itens.map((i) => i.rotulo).join('; ') + '.\r\n' + (soObjeto ? 'A página mostra só o(s) objeto(s): a barra de cima troca entre Apresentação, Modo estudo (quando o tipo tem), Ficha e Documentação.' : 'É o app inteiro, aberto num mapa só com esses objetos. A janela 🧩 Objetos tem, para cada um: Apresentação, Modo estudo (quando o tipo tem), Ficha e Documentação; o ✕ a fecha e o botão 🧩 Objetos a abre de novo.') + '\r\n'
        + 'Os dados desta página ficam só nela (não mexem no app de onde ela saiu).\r\n');
      prog('compactando ' + dados.size + ' arquivos…');
      baixar(nome + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, (m) => prog('compactando… ' + Math.round(m.percent) + '%')));
      return { arquivos: dados.size, nome: nome + '.zip' };
    }
    prog('montando o arquivo único…');
    const fecha = (c) => c.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), dentro = new Set();
    let h = cabeca(idx).replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)>\s*<\/script>/g, (m, a, src, c) => { const p = src.split(/[?#]/)[0], u = dados.get(p); if (!u) return m; dentro.add(p); return '<script' + a + c + ' data-arquivo="' + esc(p) + '">' + fecha(txt(u)) + '</' + 'script>'; });
    h = h.replace(/<link([^>]*)\shref="([^"]+)"([^>]*)>/g, (m, a, href, c) => { const p = href.split(/[?#]/)[0], u = dados.get(p); if (!u || !/stylesheet/i.test(a + c) || ext(p) !== 'css') return m; dentro.add(p); return '<style data-arquivo="' + esc(p) + '">' + txt(u).replace(/<\/style/gi, '<\\/style') + '</style>'; });
    const emb = {}; dados.forEach((u8, p) => { if (dentro.has(p)) return; const t = ehTexto(p); emb[p] = { t: MIME[ext(p)] || 'application/octet-stream', b: t ? 0 : 1, d: t ? txt(u8) : b64(u8) }; });
    h = h.replace(/<script/i, () => '<script>' + cfgJs + '</' + 'script>\n<script>window.ESTUDO_EMBUTIDOS349=' + fecha(JSON.stringify(emb)) + ';</' + 'script>\n<script>' + fecha(L) + '</' + 'script>\n<script');
    baixar(nome + '.html', new Blob([h], { type: 'text/html' }));
    return { arquivos: dados.size, nome: nome + '.html', bytes: h.length };
  }

  /** [375ª B] página leve: 24 imagens de cada objeto girando + medidas, texto e ficha — um .html pequeno, sem o programa do app */
  async function gerarLeve(itens, titulo, prog) {
    if (!window.ObjDocs || !ObjDocs._criarEstudio) throw new Error('o estúdio 3D não está nesta versão do app');
    const est = await ObjDocs._criarEstudio(720, 520, {}), blocos = [];
    try {
      for (let k = 0; k < itens.length; k++) {
        const it = itens[k], o = it.obj; prog('fotografando ' + (k + 1) + ' de ' + itens.length + ': ' + it.rotulo);
        await ObjDocs._foto(est, o.tipo, { modelo: o.modelo || undefined, campos: o, vista: 'tres_quartos' });
        const E = est.engine, T = E.THREE, cam = E.camera3, box = new T.Box3(), tmp = new T.Box3(); let achou = false; E.scene.updateMatrixWorld(true);
        E._group.traverse((n) => { const pk = n.userData && n.userData.pick; if (!pk || !/^(object|porta|janela)$/.test(pk.type)) return; tmp.setFromObject(n); if (tmp.isEmpty()) return; if (achou) box.union(tmp); else { box.copy(tmp); achou = true; } });
        const c = box.getCenter(new T.Vector3()), raio = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2), dist = raio / Math.sin(((cam.fov || 32) * Math.PI / 180) / 2) * 1.12, q = [];
        cam.near = Math.max(0.005, raio * 0.01); cam.far = Math.max(200, dist * 20); cam.updateProjectionMatrix();
        for (let f = 0; f < 24; f++) { const a = 0.7 + f * Math.PI / 12, p = 0.32; cam.position.set(c.x + dist * Math.cos(p) * Math.sin(a), c.y + dist * Math.sin(p), c.z + dist * Math.cos(p) * Math.cos(a)); cam.lookAt(c); E._presentFrame(); q.push(est.canvas.toDataURL('image/jpeg', 0.86)); if (f % 6 === 5) await new Promise((ok) => setTimeout(ok, 0)); }
        const d = ObjDocs.dados ? ObjDocs.dados(o.tipo) : { textos: {} }, tx = d.textos || {}, cm = (v) => Math.round((+v || 0) * 1000) / 10;
        const ficha = [['Tipo', rotTipo(o.tipo)], ['Modelo', o.modelo ? rotModelo(o.tipo, o.modelo) : ''], ['Medidas (L × P × A)', cm(o.largura) + ' × ' + cm(o.profundidade) + ' × ' + cm(o.altura) + ' cm'], ['Patrimônio', o.patrimonio || ''], ['Descrição', o.descricao || '']].concat(Object.keys(o.especificacoes && typeof o.especificacoes === 'object' ? o.especificacoes : {}).map((x) => [x, o.especificacoes[x]])).filter((x) => x[1] != null && x[1] !== '' && typeof x[1] !== 'object');
        blocos.push('<section><h2>' + esc(it.rotulo) + '</h2><div class="anim" data-q="' + esc(JSON.stringify(q)) + '"><img alt="' + esc(it.rotulo) + '" src="' + q[0] + '"></div><div class="barra"><button type="button">⏸</button><input type="range" min="0" max="23" value="0"></div><table>' + ficha.map((x) => '<tr><th>' + esc(x[0]) + '</th><td>' + esc(x[1]) + '</td></tr>').join('') + '</table>' + [tx.r, tx.u && 'Uso: ' + tx.u].filter(Boolean).map((t) => '<p>' + esc(t) + '</p>').join('') + '</section>');
      }
    } finally { try { est.dispose(); } catch (e) { /* ignora */ } }
    const h = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(titulo) + '</title><style>body{margin:0;font:15px/1.55 system-ui,sans-serif;background:#0f172a;color:#e5e9f0}header{padding:16px 20px;border-bottom:1px solid #2a3340}h1{margin:0;font-size:21px}main{max-width:900px;margin:auto;padding:16px}section{margin-bottom:34px}img{width:100%;border-radius:10px;display:block;cursor:grab;touch-action:pan-y;user-select:none}.barra{display:flex;gap:8px;margin:8px 0}.barra input{flex:1}button{background:#1e293b;color:inherit;border:1px solid #475569;border-radius:7px;padding:3px 12px;cursor:pointer}th{text-align:left;padding:3px 14px 3px 0;opacity:.75;font-weight:500}</style></head><body><header><h1>' + esc(titulo) + '</h1></header><main>' + blocos.join('') + '</main><script>'
      + 'document.querySelectorAll(".anim").forEach(function(a){var q=JSON.parse(a.dataset.q),m=a.firstChild,b=a.nextElementSibling,bt=b.firstChild,r=b.lastChild,i=0,on=true,x0=null;function v(n){i=(n%24+24)%24;m.src=q[i];r.value=i}m.draggable=false;setInterval(function(){if(on)v(i+1)},130);bt.onclick=function(){on=!on;bt.textContent=on?"⏸":"▶"};r.oninput=function(){on=false;bt.textContent="▶";v(+r.value)};m.onpointerdown=function(e){x0=e.clientX;on=false;bt.textContent="▶";m.setPointerCapture(e.pointerId)};m.onpointermove=function(e){if(x0==null)return;var d=Math.round((x0-e.clientX)/22);if(d){v(i+d);x0=e.clientX}};m.onpointerup=function(){x0=null}})</' + 'script></body></html>';
    const nome = slug(titulo) + '.html'; baixar(nome, new Blob([h], { type: 'text/html' })); return { arquivos: 1, nome, bytes: h.length };
  }

  /* ─────────── itens (objeto → o que vai para a página) ─────────── */
  const temEstudo = (t) => { try { const L = window.ObjDocsEstudos && ObjDocsEstudos[t]; return !!(L && L.length); } catch (e) { return false; } };
  function itemDe(o) {
    const ob = clone(o); Object.keys(ob).forEach((k) => { if (k.charAt(0) === '_') delete ob[k]; });
    return { rotulo: o.nome || rotTipo(o.tipo), sub: [rotTipo(o.tipo), o.modelo ? rotModelo(o.tipo, o.modelo) : ''].filter(Boolean).join(' · '), estudo: temEstudo(o.tipo), obj: ob };
  }
  function novoDoCatalogo(tipo, modelo) {
    const id = 'vt_' + Math.random().toString(36).slice(2, 8); let base = { id, tipo, x: 0, y: 0, angulo: 0, largura: 0.6, profundidade: 0.6, altura: 0.8 };
    try { const d = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo], m = d && d.modelos && (d.modelos[modelo] || d.modelos[d.padrao]); if (m) { ['largura', 'profundidade', 'altura'].forEach((k) => { if (m[k] != null) base[k] = m[k]; }); if (modelo) base.modelo = modelo; } } catch (e) { /* ignora */ }
    try { const MV = window.MapView; if (MV && MV._defaultObjectSize) Object.assign(base, MV._defaultObjectSize(tipo) || {}); } catch (e) { /* ignora */ }
    if (modelo) base.modelo = modelo; base.nome = rotTipo(tipo) + (modelo ? ' — ' + rotModelo(tipo, modelo) : '');
    return base;
  }
  function catalogo() {
    const out = [];
    try { (window.Icons && Icons.mapObjectCatalog ? Icons.mapObjectCatalog() : []).forEach((c) => {
      const d = window.ObjDet && ObjDet.REG && ObjDet.REG[c.key];
      if (d && d.modelos && Object.keys(d.modelos).length > 1) Object.keys(d.modelos).forEach((m) => out.push({ tipo: c.key, modelo: m, rot: c.label + ' — ' + rotModelo(c.key, m) }));
      else out.push({ tipo: c.key, modelo: null, rot: c.label });
    }); } catch (e) { /* ignora */ }
    return out;
  }

  /* ─────────── janela ─────────── */
  function abrir(iniciais) {
    /* [375ª B] a janela fechada continua guardada: reabrir mostra o que estava marcado, o título e o formato; o mapa mudou → recomeça */
    { const g = document.getElementById('eo365'); if (g && !(iniciais || []).length && g._mapa375 === mapaAberto() && g._n375 === ((mapaAberto() || {}).objects || []).length) { g.style.display = ''; return g; } if (g) g.remove(); }
    const map = mapaAberto(), doMapa = map ? (map.objects || []) : [], marcados = new Set((iniciais || []).map((o) => o.id));
    try { const MV = window.MapView; if (!marcados.size && MV && MV._toolSelection) MV._toolSelection.forEach((k) => { const id = String(k).replace(/^object:/, ''); if (doMapa.some((o) => o.id === id)) marcados.add(id); }); } catch (e) { /* ignora */ }
    const extras = []; (iniciais || []).forEach((o) => { if (!doMapa.some((x) => x.id === o.id)) extras.push(o); });
    const ov = document.createElement('div'); ov.id = 'eo365'; ov.className = 'modal-backdrop'; ov.style.zIndex = '2147483000'; ov._mapa375 = map; ov._n375 = doMapa.length;
    ov.innerHTML = '<div class="modal-sheet" style="max-width:640px;width:94vw;max-height:88vh;display:flex;flex-direction:column"><div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;flex:1">🧩 Página web só com objeto(s)</h3><button type="button" class="btn secondary sm" data-x>✕</button></div>'
      + '<div style="font-size:12.5px;opacity:.85;margin:6px 0">Marque um ou mais objetos. Eles vão com todas as características (ficha, especificações, patrimônio, histórico, cor, material…). A página não fica ligada ao app nem aos seus dados.</div>'
      + '<label style="font-size:12.5px">Título <input type="text" data-k="titulo" style="width:60%" value=""></label>'
      + '<div style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="search" data-k="busca" placeholder="Filtrar os objetos do mapa…" style="flex:1"><button type="button" class="btn secondary sm" data-a="todos">Marcar todos</button><button type="button" class="btn secondary sm" data-a="nenhum">Nenhum</button></div>'
      + '<div data-k="lista" style="flex:1;overflow:auto;border:1px solid var(--border,#334155);border-radius:8px;padding:4px 6px;min-height:120px"></div>'
      + '<details style="margin:6px 0"><summary style="cursor:pointer;font-size:12.5px">➕ Acrescentar do catálogo (um objeto novo, tamanho padrão)</summary><div style="display:flex;gap:6px;margin-top:4px"><input type="search" data-k="cbusca" placeholder="Buscar tipo ou modelo (ex.: bíblia, gabinete, rádio)…" style="flex:1"></div><div data-k="cat" style="max-height:160px;overflow:auto;font-size:12.5px;margin-top:4px"></div></details>'
      + '<div style="display:grid;gap:4px;font-size:12.5px;margin:4px 0"><b>O que a página mostra</b>' + [['so', '🧩 Só o(s) objeto(s)', 'tela própria, como a do "Exportar página" do modo estudo: Apresentação em 3D, Modo estudo (quando tem), Ficha e Documentação. O resto do app não aparece; os arquivos de programa vão junto porque é com eles que o 3D e o estudo funcionam.'], ['app', '📦 O app inteiro, aberto nos objetos', 'com cabeçalho, Ver em 3D e Planta baixa num mapa só com eles; uma janela 🧩 Objetos (dá para fechar e reabrir) leva a cada um.'], ['leve', '🎞️ Página leve', 'um .html pequeno, sem o programa: imagens do objeto girando, medidas, ficha e texto.']].map(([v, t, d], i) => '<label style="display:flex;gap:6px"><input type="radio" name="eo375m" value="' + v + '"' + (i ? '' : ' checked') + '><span><b>' + t + '</b> <span style="opacity:.75">— ' + d + '</span></span></label>').join('') + '</div>'
      + '<div data-k="fmt" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12.5px;margin:4px 0"><label><input type="radio" name="eo365f" value="pasta" checked> 🗂️ Pasta (.zip)</label><label title="Tudo num arquivo só (dezenas de MB)"><input type="radio" name="eo365f" value="unico"> 📄 Arquivo único (.html, grande)</label></div>'
      + '<div data-k="st" style="font-size:12.5px;min-height:18px;opacity:.9"></div><div style="display:flex;gap:6px;justify-content:flex-end"><button type="button" class="btn secondary sm" data-x>Fechar</button><button type="button" class="btn sm" data-a="ir">⬇ Gerar a página</button></div></div>';
    document.body.appendChild(ov);
    const q = (k) => ov.querySelector('[data-k="' + k + '"]'), st = q('st'), todos = doMapa.concat(extras);
    extras.forEach((o) => marcados.add(o.id));
    const desenhar = () => {
      const f = String(q('busca').value || '').toLowerCase();
      q('lista').innerHTML = todos.length ? todos.filter((o) => !f || ((o.nome || '') + ' ' + rotTipo(o.tipo) + ' ' + (o.modelo || '')).toLowerCase().indexOf(f) >= 0).map((o) => '<label style="display:flex;gap:6px;align-items:center;padding:2px 0;font-size:12.5px"><input type="checkbox" data-id="' + esc(o.id) + '"' + (marcados.has(o.id) ? ' checked' : '') + '><span><b>' + esc(o.nome || rotTipo(o.tipo)) + '</b> <span style="opacity:.7">' + esc(rotTipo(o.tipo) + (o.modelo ? ' · ' + rotModelo(o.tipo, o.modelo) : '')) + (temEstudo(o.tipo) ? ' · 🔬' : '') + '</span></span></label>').join('') : '<div style="opacity:.7;padding:8px">Nenhum mapa aberto: acrescente do catálogo abaixo.</div>';
      atualizarTitulo();
    };
    const atualizarTitulo = () => { const sel = todos.filter((o) => marcados.has(o.id)); if (!q('titulo').dataset.mexeu) q('titulo').value = sel.length === 1 ? (sel[0].nome || rotTipo(sel[0].tipo)) : sel.length ? sel.length + ' objetos' + (sel.length <= 3 ? ': ' + sel.map((o) => o.nome || rotTipo(o.tipo)).join(', ') : '') : 'Objetos'; st.textContent = sel.length + ' objeto(s) marcado(s).'; };
    q('titulo').addEventListener('input', () => { q('titulo').dataset.mexeu = '1'; });
    q('busca').addEventListener('input', desenhar);
    q('lista').addEventListener('change', (e) => { const i = e.target.closest('input[data-id]'); if (!i) return; if (i.checked) marcados.add(i.dataset.id); else marcados.delete(i.dataset.id); atualizarTitulo(); });
    let CAT = null;
    q('cbusca').addEventListener('input', () => { if (!CAT) CAT = catalogo(); const f = String(q('cbusca').value || '').toLowerCase().trim(); q('cat').innerHTML = !f ? '' : CAT.filter((c) => c.rot.toLowerCase().indexOf(f) >= 0).slice(0, 60).map((c, i) => '<div style="display:flex;gap:6px;align-items:center;padding:1px 0"><button type="button" class="btn secondary sm" data-add="' + esc(c.tipo) + '" data-mod="' + esc(c.modelo || '') + '">➕</button>' + esc(c.rot) + '</div>').join('') || '<i style="opacity:.7">nada encontrado</i>'; });
    q('cat').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (!b) return; const o = novoDoCatalogo(b.dataset.add, b.dataset.mod || null); todos.push(o); marcados.add(o.id); desenhar(); st.textContent = '➕ ' + o.nome + ' entrou na lista.'; });
    const modo = () => (ov.querySelector('input[name="eo375m"]:checked') || {}).value || 'so';
    ov.addEventListener('change', (e) => { if (e.target.name === 'eo375m') { const l = modo() === 'leve'; q('fmt').style.opacity = l ? .45 : 1; q('fmt').querySelectorAll('input').forEach((i) => { i.disabled = l; }); } });
    ov.addEventListener('click', async (e) => {
      if (e.target === ov || e.target.closest('[data-x]')) { ov.style.display = 'none'; return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'todos') { todos.forEach((o) => marcados.add(o.id)); desenhar(); }
      else if (a === 'nenhum') { marcados.clear(); desenhar(); }
      else if (a === 'ir') {
        const sel = todos.filter((o) => marcados.has(o.id)); if (!sel.length) { st.textContent = '⚠️ Marque pelo menos um objeto.'; return; }
        b.disabled = true; const fmt = (ov.querySelector('input[name="eo365f"]:checked') || {}).value || 'pasta', md = modo();
        try { const r = await gerar(sel.map(itemDe), md === 'leve' ? 'leve' : fmt, q('titulo').value || 'Objetos', (t) => { st.textContent = '⏳ ' + t; }, md === 'so'); st.textContent = '✅ ' + r.nome + ' (' + r.arquivos + ' arquivo(s)' + (r.bytes ? ', ' + (r.bytes / 1048576).toFixed(1).replace('.', ',') + ' MB' : '') + '). Abra o index.html (ou o .html) com dois cliques.'; toast('🧩 Página gerada: ' + r.nome); }
        catch (er) { st.textContent = '⚠️ ' + ((er && er.message) || er); }
        b.disabled = false;
      }
    });
    desenhar();
    return ov;
  }

  /* ─────────── entradas ─────────── */
  setInterval(() => {
    /* ❓ › 📦 Exportar versão do app */
    document.querySelectorAll('.expapp-sheet .expapp-topo').forEach((t) => {
      if (t.querySelector('.eo365-btn')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm eo365-btn';
      b.textContent = '🧩 Só objeto(s) — página web…'; b.title = 'Exportar um ou mais objetos como página web: só eles, em tela própria; o app inteiro aberto neles; ou uma página leve de imagens';
      b.addEventListener('click', (e) => { e.stopPropagation(); abrir([]); }); t.appendChild(b);
    });
    /* 📤 Exportar objeto (propriedades) */
    const ov = document.getElementById('expobj-ov');
    if (ov && !ov.querySelector('.eo365-btn')) {
      const ac = ov.querySelector('.expobj-acoes'); if (ac) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm eo365-btn'; b.textContent = '🌐 Página web só com este objeto…';
        b.title = 'Gera uma página web (pasta .zip ou arquivo único) que abre só este objeto: apresentação, modo estudo, ficha, 3D e 2D';
        b.addEventListener('click', (e) => { e.stopPropagation(); const nome = ((ov.querySelector('h2') || {}).textContent || '').replace(/^📤 Exportar objeto — /, ''); const map = mapaAberto();
          let o = null; try { const pn = document.querySelector('.map2d-props-panel[data-panel-type="object"]'); if (pn && map) o = (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId); } catch (er) { /* ignora */ }
          if (!o && map) o = (map.objects || []).find((x) => (x.nome || rotTipo(x.tipo)) === nome);
          ov.remove(); abrir(o ? [o] : []); });
        ac.insertBefore(b, ac.firstChild);
      }
    }
  }, 700);

  window.ExportarObjetos365 = { abrir, gerar, itemDe, quais, lancador };
})();
