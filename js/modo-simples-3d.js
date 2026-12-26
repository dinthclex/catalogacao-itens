/* js/modo-simples-3d.js — [344ª rodada] MODO SIMPLES dentro do Ver em 3D: o cenário só em caixas, com níveis de detalhe, automático até
 * 30 fps, Planta, cadastro de dispositivos e campos definidos pelo usuário (window.ModoSimples344).
 *
 * Pedidos (verbatim, 343ª):
 *   • "Deve ter um jeito para ajustar o nível de detalhe dos mapas. No 'Ver em 3D', deve ter um modo como 'navegável' e 'extremo' com o mesmo
 *     ajuste de detalhe."
 *   • "No 'Ver em 3D', defina níveis até atingir 30 fps, tão simples quanto as versões da extensão."
 *   • "No 'Ver em 3D', implemente o que o botão 'Planta' faz na extensão."
 *   • "Deve ter um jeito de adicionar os dispositivos (aba 'Dispositivos' da extensão) no 'Ver em 3D'."
 *   • "Os campos e rótulos dos dispositivos devem poder ser definidos em algum painel do app."
 *
 * Causa: o Ver em 3D monta cada peça com o modelo completo (portas com maçaneta, móveis, telhas…); mesmo com as otimizações, um conjunto de
 * prédios não chega a 30 fps em máquina modesta. O visualizador leve da extensão (extensoes/extensao-znuny/visualizador.html) já desenha o MESMO mapa
 * em caixas, com níveis 0–5, automático até 30 fps, corte por andar, Planta e a aba Dispositivos — mas só abria fora do app.
 *
 * O que faz:
 *   • ➕ › Ferramentas › "🧊 Modo simples": gera o mapa simples do mapa aberto (MapaSimples342.gerar) e abre o visualizador leve POR CIMA do
 *     Ver em 3D, na mesma posição e direção da câmera. O 3D completo fica pausado enquanto isso (nem lógica nem desenho). Na barra do
 *     visualizador: Andar / Voar / Planta, os andares, "Navegável | Extremo" (gerados na hora) e, na aba Mapa, o nível de detalhe e o
 *     automático até 30 fps. Ao fechar (✕ ou Esc), a câmera do 3D completo vai para onde a do modo simples estava.
 *   • ➕ › Ferramentas › "🗺️ Planta": o mesmo, já aberto na Planta (vista de cima com corte no andar em que a câmera está).
 *   • Aba Dispositivos dentro do Ver em 3D: os equipamentos do mapa (PCs, impressoras, racks…) aparecem na lista; "＋ Novo" + clique no chão
 *     cadastra outro. O inventário fica guardado NO MAPA (map.inventarioRede344), gravado com ele.
 *   • ➕ › Ferramentas › "🧾 Campos dos dispositivos": painel para trocar os rótulos, esconder campos e criar campos próprios (texto) em
 *     qualquer grupo; vale na hora no modo simples e pode ser baixado (campos-dispositivo.json) para a extensão do Znuny
 *     (aba Dados › "Importar campos e rótulos…"). Guardado nas configurações do app (camposDispositivo344).
 * Limites: o modo simples mostra caixas (não os modelos); a edição do cenário continua no 3D completo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const F = () => window.Ferr344, cfg = () => (window.MapConfig && MapConfig._cache) || {};
  let st = null;   /* { el, iframe, versao, aoMsg, pedidos } */
  const V = () => window.View3D;
  /* [363ª] "ao se clicar no botão 'Modo simples', deve mostrar o mapa atual, não o anterior que foi carregado antes" — causa: o View3D guarda o
     último mapa do 3D (View3D._map) mesmo depois de sair dele; aberto pela Planta baixa, o Modo simples pegava esse mapa velho. Agora vale o
     mapa da TELA ATUAL: o do 3D só com o 3D aberto; senão, o da Planta baixa. */
  function mapaAberto() { const v = V(), no3D = !!(v && v._map && v._container && v._container.isConnected && v._engine); return (no3D ? v._map : null) || (window.MapView && MapView._map) || (v && v._map) || null; }
  const mira363 = () => { try { return localStorage.getItem('ms363-mira') !== '0'; } catch (e) { return true; } };
  function gravarMapa(rot) { const v = V(); try { if (v && typeof v._saveMap === 'function') return v._saveMap(rot); if (window.MapView && MapView._saveMap && MapView._map === mapaAberto()) return MapView._saveMap(rot); if (window.DB && DB.saveMap) return DB.saveMap(mapaAberto()); } catch (e) { console.warn('[ModoSimples344] gravar', e); } }
  function cameraParaSimples() {
    const v = V(), c = v && v._camera; if (!c) return null;
    return { x: c.x, y: c.y, z: c.z, yaw: (c.yaw || 0) + Math.PI, pitch: -(c.pitch || 0) };   /* app: frente = (−sen, cos), pitch + para baixo; visualizador: yaw 0 = −z, pitch + para cima */
  }
  function gerar(versao) {
    const MS = window.MapaSimples342, m = mapaAberto(); if (!MS || !m) return null;
    /* [347ª] "Coloque o mapa como está, com todos os detalhes, para a extensão." — a versão "Completo" chegava aqui e era gerada como "Navegável";
     * agora vai como completo, com as peças do que o 3D já montou (js/mapa-como-esta.js) */
    const modo = versao === 'extremo' || versao === 'completo' ? versao : 'navegavel', P = modo === 'completo' && window.MapaComoEsta347 ? MapaComoEsta347.pecas() : null;
    const ms = MS.gerar(m, P ? { modo, pecas: P.pecas } : { modo });
    /* [350ª] teste de z-fighting na geração do mapa do Modo simples (o gerador corrige; aqui fica o registro da conferência) */
    try { const z = ms.estatisticas && ms.estatisticas.zFighting; if (z) { window.__zFighting350 = Object.assign({ modo }, z); console.info('[350ª] Modo simples (' + modo + '): z-fighting ' + z.achados + ' pares achados, ' + z.corrigidos + ' corrigidos, ' + z.restantes + ' restantes'); } } catch (e) { /* ignora */ }
    return ms;
  }
  function mandar(msg) { try { st && st.iframe && st.iframe.contentWindow && st.iframe.contentWindow.postMessage(msg, '*'); } catch (e) { /* fechado */ } }
  function enviarMapa(versao, primeira) {
    const t0 = performance.now(), ms = gerar(versao); if (!ms) { F().toast('Não deu para gerar o mapa simples deste mapa.', 'warn'); return; }
    st.versao = versao; if (primeira) { const cam = cameraParaSimples(); if (cam) ms.camera = cam; }
    mandar({ cz342: 'mapa', mapa: ms, versao, manterCamera: !primeira, modo: primeira ? st.modoInicial : null, aba: primeira ? st.abaInicial : null });
    st.geradoMs = Math.round(performance.now() - t0);
  }
  function ler(chave) {
    const m = mapaAberto();
    if (chave === 'inventario') return { existe: true, valor: (m && Array.isArray(m.inventarioRede344)) ? m.inventarioRede344 : [] };
    if (chave === 'config') return { existe: !!cfg().modoSimplesCfg344, valor: cfg().modoSimplesCfg344 || null };
    if (chave === 'campos') return { existe: !!cfg().camposDispositivo344, valor: cfg().camposDispositivo344 || null };
    return { existe: false, valor: null };
  }
  let tGrava = null;
  function gravar(chave, valor) {
    if (chave === 'inventario') { const m = mapaAberto(); if (!m) return; m.inventarioRede344 = Array.isArray(valor) ? valor : []; clearTimeout(tGrava); tGrava = setTimeout(() => gravarMapa('🖧 Dispositivos (modo simples)'), 500); }
    else if (chave === 'config') { try { MapConfig.set({ modoSimplesCfg344: valor || null }); } catch (e) { /* ignora */ } }
    else if (chave === 'campos') { try { MapConfig.set({ camposDispositivo344: valor || null }); } catch (e) { /* ignora */ } }
  }
  function pausar(liga) {
    const v = V(); if (!v) return;
    if (!v._loop344 && typeof v._loop === 'function') { const l0 = v._loop; v._loop344 = true;
      v._loop = function (t) { if (st && this._running) { this._pausadoMS344 = (this._pausadoMS344 || 0) + 1; this._loopHandle = requestAnimationFrame((tt) => this._loop(tt)); return; } return l0.apply(this, arguments); }; }
    try { if (liga) { document.exitPointerLock && document.exitPointerLock(); if (v._keys) Object.keys(v._keys).forEach((k) => { v._keys[k] = false; }); } } catch (e) { /* ignora */ }
  }
  function aoMsg(ev) {
    if (!st || !st.iframe || ev.source !== st.iframe.contentWindow) return; const m = ev.data; if (!m || typeof m !== 'object' || !m.cz342) return;
    if (m.cz342 === 'ler') { const r = ler(m.chave); mandar({ cz342: 'dado', id: m.id, existe: r.existe, valor: r.valor }); }
    else if (m.cz342 === 'gravar') gravar(m.chave, m.valor);
    else if (m.cz342 === 'pronto') { st.pronto = true; enviarMapa(st.versao, true); mandar({ cz342: 'mira', on: mira363() }); }
    else if (m.cz342 === 'pedir-mapa') enviarMapa(m.versao === 'extremo' || m.versao === 'completo' ? m.versao : 'navegavel', false);   /* [346ª] + versão "Completo" (todos os objetos) */
    else if (m.cz342 === 'camera') { const f = st.pedidos[m.pedido]; if (f) { delete st.pedidos[m.pedido]; f(m.cam); } }
    else if (m.cz342 === 'fechar') fechar();
  }
  function pedirCamera() { return new Promise((ok) => { if (!st || !st.pronto) return ok(null); const id = 'p' + Date.now(); st.pedidos[id] = ok; mandar({ cz342: 'pedir-camera', pedido: id }); setTimeout(() => { if (st && st.pedidos[id]) { delete st.pedidos[id]; ok(null); } }, 500); }); }
  function abrir(opc) {
    opc = opc || {}; const v = V(), m = mapaAberto();
    if (!m) { F().toast('Abra um mapa primeiro.', 'warn'); return false; }
    if (!window.MapaSimples342) { F().toast('O gerador do mapa simples não carregou (extensoes/extensao-znuny/js/mapa-simples-exportar.js).', 'warn'); return false; }
    if (st) { if (opc.modo) mandar({ cz342: 'modo', modo: opc.modo }); return true; }
    const el = document.createElement('div'); el.id = 'ms344'; el.style.cssText = 'position:fixed;inset:0;z-index:10040;background:#171a1f;display:flex;flex-direction:column';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:6px 10px;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border-bottom:1px solid var(--border,#3a4250);font-size:13px">'
      + '<b>🧊 Modo simples</b><span style="opacity:.75">o mesmo mapa só em caixas — o 3D completo está pausado</span><span style="flex:1"></span>'
      + '<button type="button" class="btn secondary sm" data-a="mira363" aria-pressed="' + (mira363() ? 'true' : 'false') + '" title="Como no Ver em 3D: clique no quadro para travar o cursor, mova o mouse para olhar, W/A/S/D para andar, clique no que está na mira (Esc solta o cursor). Desligado: arrastar para olhar.">🎯 Mira do 3D: ' + (mira363() ? 'ligada' : 'desligada') + '</button>'
      + '<button type="button" class="btn secondary sm" data-a="campos" title="Trocar rótulos, esconder campos e criar campos próprios dos dispositivos">🧾 Campos dos dispositivos</button>'
      + '<button type="button" class="btn sm" data-a="voltar" title="Fecha o modo simples e leva a câmera do 3D completo para onde você está (Esc)">↩ Voltar ao 3D completo</button></div>';
    const iframe = document.createElement('iframe'); iframe.title = 'Modo simples'; iframe.style.cssText = 'flex:1;border:0;width:100%;min-height:0;background:#bcd3ea';
    iframe.src = 'extensoes/extensao-znuny/visualizador.html?embutido=1&app=1';
    el.appendChild(iframe); document.body.appendChild(el);
    /* [349ª] "Ao clicar no botão 'Modo simples', depois, clicar no botão 'Campos dos dispositivos' (que fica no cabeçalho), acaba ficando atrás no
     * 'Modo simples'. Deve aparecer mais a frente" — causa: o gerenciador de janelas do app dá à janela um z-index (~960) menor que o do Modo
     * simples (10040). Com o Modo simples aberto, as janelas das ferramentas ficam sempre acima dele. */
    document.body.classList.add('ms344-aberto');
    if (!document.getElementById('ms344-css')) { const cs = document.createElement('style'); cs.id = 'ms344-css'; cs.textContent = 'body.ms344-aberto .jan344{z-index:10070!important}'; document.head.appendChild(cs); }
    st = { el, iframe, versao: opc.versao === 'extremo' ? 'extremo' : 'navegavel', modoInicial: opc.modo || null, abaInicial: opc.aba || null, pedidos: {}, pronto: false };
    window.addEventListener('message', aoMsg);
    st.tecla = (e) => { if (e.key === 'Escape' && st && !document.querySelector('.jan344')) { e.stopPropagation(); fechar(); } };
    document.addEventListener('keydown', st.tecla, true);
    el.querySelector('[data-a="voltar"]').addEventListener('click', () => fechar());
    el.querySelector('[data-a="campos"]').addEventListener('click', () => abrirCampos());
    el.querySelector('[data-a="mira363"]').addEventListener('click', (e) => { const on = !mira363(); try { localStorage.setItem('ms363-mira', on ? '1' : '0'); } catch (er) { /* ignora */ } e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); e.currentTarget.textContent = '🎯 Mira do 3D: ' + (on ? 'ligada' : 'desligada'); mandar({ cz342: 'mira', on }); });
    st.mapaId363 = m.id;   /* [363ª] diagnóstico: qual mapa foi aberto (vai para o arquivo de passos) */
    try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('modo-simples363', { mapa: m.id, nome: m.nome, tela: (window.Padroes363 && Padroes363.telaAtual()) || '', mapa3D: (v && v._map && v._map.id) || null, mapa2D: (window.MapView && MapView._map && MapView._map.id) || null }); } catch (er) { /* ignora */ }
    pausar(true);
    return true;
  }
  async function fechar(semCamera) {
    if (!st) return; const s = st;
    let cam = null; if (!semCamera) { try { cam = await pedirCamera(); } catch (e) { cam = null; } }
    clearTimeout(tGrava); if (tGrava) { tGrava = null; gravarMapa('🖧 Dispositivos (modo simples)'); }
    window.removeEventListener('message', aoMsg); document.removeEventListener('keydown', s.tecla, true); s.el.remove(); st = null; document.body.classList.remove('ms344-aberto');
    const v = V(), c = v && v._camera;
    if (cam && c && isFinite(cam.x) && isFinite(cam.z)) {
      c.x = cam.x; c.z = cam.z;
      if (cam.modo === 'andar' && isFinite(cam.y)) { c.y = cam.y; c.yaw = (cam.yaw || 0) - Math.PI; c.pitch = -(cam.pitch || 0); }
      else if (cam.modo === 'voar') { c.yaw = (cam.yaw || 0) - Math.PI; }
    }
  }

  /* ─────────── 🧾 Campos dos dispositivos ─────────── */
  const GRUPO_NOME = { geral: 'Identificação', lugar: 'Lugar', rede: 'Rede', ligacao: 'Ligação (cabo, rack)' };
  function camposAtuais() { const c = cfg().camposDispositivo344; return c && typeof c === 'object' ? JSON.parse(JSON.stringify(c)) : { rotulos: {}, ocultos: [], extras: [] }; }
  function definirCampos(c) { const limpo = c && typeof c === 'object' ? JSON.parse(JSON.stringify(c)) : null;   /* [347ª] grupos, ordem, listas, tipos e snaps também contam */ try { MapConfig.set({ camposDispositivo344: limpo }); } catch (e) { /* ignora */ } mandar({ cz342: 'campos', campos: limpo }); return limpo; }
  /* [347ª] "A janela do botão 'Campos dos dispositivos' deve ter um controle mais robusto. Deve ser possível excluir os campos existentes (todos),
   * adicionar, definir os involucros (fieldsets), a posição deles (deslocá-los para cima ou para baixo, como flash cards). [...] Deve ser possível
   * definir o nome desses invólucros." + "deve ser possível selecionar quais itens do catálogo de objetos vão ficar em algum dropdown [...] no
   * campo de rótulo 'Tipo'. Por padrão, já coloquei teclado, mouse. Ao trocar dentre as opções de um dropdown, deve ser aplicado de imediato." +
   * snaps verticais de andar. — CONSTRUTOR NOVO: cada invólucro é um cartão (nome editável, ⠿/↑↓ para mudar de lugar, 🗑 para excluir); dentro
   * dele, os campos (rótulo, ↑↓, mudar de invólucro, 🗑 — qualquer campo, inclusive os de fábrica; "Nome" e "Tipo" só se escondem da ficha);
   * campos próprios de texto ou de LISTA (com as opções); a lista "Tipo" com os itens do catálogo de objetos marcados; e os snaps verticais. Tudo
   * vale NA HORA (sem "Salvar"): grava nas configurações e manda para o modo simples aberto. */
  function abrirCampos() {
    const INV = window.InventarioRede342; if (!INV || !INV.CAMPOS_FABRICA) { F().toast('A lista de campos não carregou (extensoes/extensao-znuny/js/inventario-rede.js).', 'warn'); return; }
    const c = camposAtuais(); c.rotulos = c.rotulos || {}; c.ocultos = c.ocultos || []; c.extras = c.extras || [];
    if (!Array.isArray(c.grupos) || !c.grupos.length) c.grupos = (INV.GRUPOS_FABRICA || []).map((g) => ({ id: g.id, nome: g.nome }));
    c.grupoDe = c.grupoDe || {}; if (!Array.isArray(c.tiposExtra)) c.tiposExtra = (INV.TIPOS_EXTRA_PADRAO || []).map((t) => Object.assign({}, t)); c.snap = Object.assign({ andares: true, margemBaixo: 0.15, margemCima: 0.02 }, c.snap || {});
    const j = F().janela({ classe: 'campos344', titulo: '🧾 Campos dos dispositivos', sub: 'invólucros, campos, listas e snaps — vale na hora, no modo simples e na extensão', largura: 760 }), esc = F().esc;
    const aplicar = () => { definirCampos(c); INV.definirCampos(c); };
    const campos = () => { INV.definirCampos(c); return INV.CAMPOS.slice(); };
    const fabricaRot = (k) => { const f = INV.CAMPOS_FABRICA.find((x) => x[0] === k); return f ? f[1] : null; };
    const chaveExtra = (x) => 'extra.' + String(x.chave || x.rotulo || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
    const ordemAtual = () => campos().map((x) => x[0]);
    /* [350ª] ↑↓ no começo/fim de um quadro levam o campo para o quadro vizinho (antes isso era feito por uma lista de escolha em cada campo) */
    function mover(k, dir) {
      const o = ordemAtual(), i = o.indexOf(k); if (i < 0) return; const g = (INV.CAMPOS[i] || [])[2]; let jx = i + dir; while (jx >= 0 && jx < o.length && INV.CAMPOS[jx][2] !== g) jx += dir;
      if (jx >= 0 && jx < o.length) { o.splice(i, 1); o.splice(jx, 0, k); c.ordem = o; return; }
      const gi = c.grupos.findIndex((x) => x.id === g), viz = c.grupos[gi + dir]; if (!viz) return;
      c.grupoDe[k] = viz.id; o.splice(i, 1); const daViz = o.filter((x) => { const f = INV.CAMPOS.find((cc) => cc[0] === x); return f && f[2] === viz.id; });
      if (!daViz.length) o.push(k); else if (dir > 0) o.splice(o.indexOf(daViz[0]), 0, k); else o.splice(o.indexOf(daViz[daViz.length - 1]) + 1, 0, k); c.ordem = o;
    }
    /* [350ª] "cada campo tem dois espaços: o da esquerda está muito expremido; o outro é o dropdown e está muito largo. Ao clicar no botão '+ Campo',
     * não está funcionando. O dropdown nem deve ser assim, pois já é definido no título do fieldset, deste modo, fica só uma entrada por linha [...].
     * O botão de adicionar campo deve estar dentro de cada fieldset." + "os itens que foram marcados devem aparecer listados logo abaixo do campo
     * de busca" + "O visual da janela deve ser semelhante ao que vai ficar quando pronto." — cada invólucro aparece como o quadro (fieldset) da
     * ficha: a legenda é o nome (editável); dentro, uma linha por campo com o rótulo como na ficha (e a caixa de valor, apagada, só de
     * amostra); "＋ Campo" / "＋ Lista" dentro de cada quadro. ("＋ Campo" não fazia nada porque dependia de um texto digitado lá embaixo.) */
    let foco = null;
    function desenhar() {
      const L = campos(), cat = (window.Icons && Icons.mapObjectCatalog ? Icons.mapObjectCatalog() : []), rotCat = (k) => { const o = cat.find((x) => x.key === k); return o ? (o.label || k) : k; };
      const inp = 'background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:4px 7px;font:inherit;box-sizing:border-box';
      let h = '<p class="jDica">A ficha de cada PC, impressora, rack… (aba Dispositivos), como vai ficar. Cada quadro é um invólucro: o nome dele é a legenda (clique para trocar); arraste ⠿ (ou ↑↓) para mudar a ordem; 🗑 exclui. Dentro de cada quadro, um campo por linha; ↑↓ no começo/fim do quadro passam o campo para o quadro vizinho. Tudo vale na hora.</p><div class="c347-grupos"></div>'
        + '<div class="jLinha" style="margin:6px 0"><button type="button" class="btn secondary sm" data-a="+g">＋ Invólucro (quadro)</button></div>'
        + (c.ocultos.length ? '<div class="jDica" style="margin:4px 0">Excluídos (clique para pôr de volta): ' + c.ocultos.map((k) => '<button type="button" class="btn secondary sm" data-volta="' + esc(k) + '" style="margin:2px">↩ ' + esc(c.rotulos[k] || fabricaRot(k) || k) + '</button>').join('') + '</div>' : '')
        + '<h4>Lista "Tipo": itens do catálogo de objetos</h4><input type="search" id="c347-busca" placeholder="Buscar no catálogo…" style="width:100%;margin-bottom:4px">'
        + '<div class="c350-marcados" style="display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px">' + (c.tiposExtra.length ? '<span class="jDica" style="align-self:center">Marcados (' + c.tiposExtra.length + '):</span>' + c.tiposExtra.map((t) => '<span style="display:inline-flex;align-items:center;gap:3px;background:rgba(59,130,246,.18);border:1px solid rgba(59,130,246,.5);border-radius:999px;padding:1px 4px 1px 9px;font-size:12px">' + esc(t.rotulo || rotCat(t.id)) + '<button type="button" class="lo-b" data-desmarca="' + esc(t.id) + '" title="Tirar da lista Tipo" style="padding:0 4px">✕</button></span>').join('') : '<span class="jDica">Nenhum item do catálogo marcado.</span>') + '</div>'
        + '<div class="c347-cat" style="max-height:150px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:2px 8px;font-size:12px">'
        + cat.map((o) => { const on = c.tiposExtra.some((t) => t.id === o.key); return '<label style="display:flex;gap:4px;align-items:center" data-nome="' + esc((o.label || o.key).toLowerCase()) + '"><input type="checkbox" data-cat="' + esc(o.key) + '" data-rot="' + esc(o.label || o.key) + '"' + (on ? ' checked' : '') + '>' + esc(o.label || o.key) + '</label>'; }).join('') + '</div>'
        + '<h4>Snaps verticais (ao pôr no mapa)</h4><div class="jLinha" style="gap:12px;flex-wrap:wrap"><label><input type="checkbox" data-sn="andares"' + (c.snap.andares ? ' checked' : '') + '> Incluir os andares na lista vertical de snaps</label><label>Margem para baixo (cm) <input type="number" min="0" max="100" step="1" data-sn="margemBaixo" value="' + Math.round(c.snap.margemBaixo * 100) + '" style="width:64px"></label><label>Margem para cima (cm) <input type="number" min="0" max="100" step="1" data-sn="margemCima" value="' + Math.round(c.snap.margemCima * 100) + '" style="width:64px"></label></div><p class="jDica">Snap de baixo do andar = altura do andar − margem de baixo (o projetor fica logo abaixo da laje); snap de cima = altura do andar + margem de cima.</p>';
      j.corpo.innerHTML = h;
      const host = j.corpo.querySelector('.c347-grupos');
      window.ListaOrdenavel346.montar(host, { itens: c.grupos.map((g) => ({ id: g.id, nome: g.nome })), ordem: c.grupos.map((g) => g.id), ativos: null, aoMudar: (r) => { c.grupos = r.ordem.map((id) => c.grupos.find((g) => g.id === id)); aplicar(); desenhar(); } });
      host.querySelectorAll('.lo346 li').forEach((li) => {
        const g = c.grupos.find((x) => x.id === li.dataset.id), t = li.querySelector('.lo-t'); li.style.alignItems = 'flex-start';
        const dentro = L.filter((x) => x[2] === g.id);
        t.innerHTML = '<fieldset style="border:1px solid var(--border,#3a4250);border-radius:8px;padding:2px 8px 8px;margin:0;min-width:0"><legend style="padding:0 4px;display:flex;gap:4px;align-items:center;max-width:100%"><input type="text" data-gn value="' + esc(g.nome) + '" title="Nome do invólucro (legenda do quadro na ficha)" style="' + inp + ';font-weight:700;width:min(320px,52vw)"><button type="button" class="lo-b" data-gx title="Excluir o invólucro (os campos dele vão para o 1º)">🗑</button></legend>'
          + (dentro.length ? dentro.map((x) => { const ex = x[0].indexOf('extra.') === 0, xr = ex ? c.extras.find((e) => chaveExtra(e) === x[0]) : null, lista = xr && xr.tipo === 'lista';
            return '<div data-k="' + esc(x[0]) + '" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;align-items:center;margin-top:4px"><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><input type="text" data-rot="' + esc(x[0]) + '" value="' + esc(ex ? (xr && xr.rotulo) || x[1] : (c.rotulos[x[0]] || '')) + '" placeholder="' + esc(ex ? 'Nome do campo' : fabricaRot(x[0]) || '') + '" style="' + inp + ';width:100%;font-size:12.5px" title="' + (ex ? 'Campo próprio' + (lista ? ' (lista de escolha)' : '') : 'Rótulo (vazio = o de fábrica: ' + esc(fabricaRot(x[0]) || '') + ')') + '">'
              + (lista ? '<input type="text" data-op="' + esc(x[0]) + '" value="' + esc((xr.opcoes || []).join('; ')) + '" placeholder="opções da lista, separadas por ;" style="' + inp + ';width:100%;font-size:12px" title="Opções da lista, separadas por ponto e vírgula">' : '<div style="height:20px;border:1px dashed rgba(255,255,255,.14);border-radius:4px;opacity:.6;font-size:11px;padding:1px 6px">' + (ex ? 'texto' : 'valor') + '</div>') + '</div>'
              + '<div style="display:flex;gap:2px"><button type="button" class="lo-b" data-up="' + esc(x[0]) + '" title="Subir (no topo, vai para o quadro de cima)">↑</button><button type="button" class="lo-b" data-dn="' + esc(x[0]) + '" title="Descer (no fim, vai para o quadro de baixo)">↓</button><button type="button" class="lo-b" data-del="' + esc(x[0]) + '" title="Excluir o campo da ficha">🗑</button></div></div>'; }).join('') : '<div class="jDica" style="margin-top:3px">(sem campos)</div>')
          + '<div style="display:flex;gap:4px;margin-top:6px"><button type="button" class="btn secondary sm" data-novo="texto" data-g="' + esc(g.id) + '" title="Acrescenta um campo de texto neste quadro">＋ Campo</button><button type="button" class="btn secondary sm" data-novo="lista" data-g="' + esc(g.id) + '" title="Acrescenta um campo de lista (escolha entre opções) neste quadro">＋ Lista</button></div></fieldset>';
        t.querySelector('[data-gn]').addEventListener('change', (e) => { g.nome = e.target.value.trim() || g.nome; aplicar(); });
        t.querySelector('[data-gx]').addEventListener('click', (e) => { e.stopPropagation(); if (c.grupos.length < 2) { F().toast('Fica pelo menos um invólucro.', 'warn'); return; } c.grupos = c.grupos.filter((x) => x !== g); Object.keys(c.grupoDe).forEach((k) => { if (c.grupoDe[k] === g.id) delete c.grupoDe[k]; }); L.filter((x) => x[2] === g.id).forEach((x) => { c.grupoDe[x[0]] = c.grupos[0].id; }); aplicar(); desenhar(); });
      });
      const qa = (sel, fn, ev) => j.corpo.querySelectorAll(sel).forEach((x) => x.addEventListener(ev || 'click', (e) => { e.stopPropagation(); fn(x, e); }));
      qa('[data-rot]', (x) => { const k = x.dataset.rot, t = x.value.trim(); if (k.indexOf('extra.') === 0) { const e = c.extras.find((y) => chaveExtra(y) === k); if (e && t) e.rotulo = t; } else if (t) c.rotulos[k] = t; else delete c.rotulos[k]; aplicar(); }, 'change');
      qa('[data-op]', (x) => { const e = c.extras.find((y) => chaveExtra(y) === x.dataset.op); if (e) e.opcoes = x.value.split(';').map((s2) => s2.trim()).filter(Boolean); aplicar(); }, 'change');
      qa('[data-up]', (x) => { mover(x.dataset.up, -1); aplicar(); desenhar(); }); qa('[data-dn]', (x) => { mover(x.dataset.dn, 1); aplicar(); desenhar(); });
      qa('[data-del]', (x) => { const k = x.dataset.del; if (k.indexOf('extra.') === 0) c.extras = c.extras.filter((e) => chaveExtra(e) !== k); else if (c.ocultos.indexOf(k) < 0) c.ocultos.push(k); aplicar(); desenhar(); });
      qa('[data-volta]', (x) => { c.ocultos = c.ocultos.filter((k) => k !== x.dataset.volta); aplicar(); desenhar(); });
      qa('[data-a="+g"]', () => { const id = 'g' + Date.now().toString(36); c.grupos.push({ id, nome: 'Novo invólucro' }); aplicar(); desenhar(); });
      qa('[data-novo]', (x) => {   /* nome único: "Novo campo", "Novo campo 2"… */
        const tipo = x.dataset.novo, base = tipo === 'lista' ? 'Nova lista' : 'Novo campo'; let nome = base, n = 2; while (c.extras.some((e) => chaveExtra(e) === chaveExtra({ chave: nome }))) nome = base + ' ' + (n++);
        c.extras.push({ chave: nome, rotulo: nome, grupo: x.dataset.g, tipo, opcoes: tipo === 'lista' ? ['Opção 1', 'Opção 2'] : undefined }); c.grupoDe[chaveExtra({ chave: nome })] = x.dataset.g; foco = chaveExtra({ chave: nome }); aplicar(); desenhar();
      });
      qa('[data-cat]', (x) => { const k = x.dataset.cat; c.tiposExtra = c.tiposExtra.filter((t) => t.id !== k); if (x.checked) c.tiposExtra.push({ id: k, rotulo: x.dataset.rot }); aplicar(); const b = j.corpo.querySelector('#c347-busca'), q = b ? b.value : ''; desenhar(); const b2 = j.corpo.querySelector('#c347-busca'); if (b2 && q) { b2.value = q; b2.dispatchEvent(new Event('input')); } }, 'change');
      qa('[data-desmarca]', (x) => { c.tiposExtra = c.tiposExtra.filter((t) => t.id !== x.dataset.desmarca); aplicar(); desenhar(); });
      qa('[data-sn]', (x) => { const k = x.dataset.sn; c.snap[k] = x.type === 'checkbox' ? x.checked : Math.max(0, (+x.value || 0) / 100); aplicar(); }, 'change');
      const bu = j.corpo.querySelector('#c347-busca'); bu.addEventListener('input', () => { const q = bu.value.trim().toLowerCase(); j.corpo.querySelectorAll('.c347-cat label').forEach((l) => { l.style.display = !q || l.dataset.nome.indexOf(q) >= 0 ? '' : 'none'; }); });
      if (foco) { const i = j.corpo.querySelector('[data-rot="' + CSS.escape(foco) + '"]'); foco = null; if (i) { i.focus(); i.select(); i.scrollIntoView({ block: 'nearest' }); } }
    }
    desenhar();
    j.rod.innerHTML = '<button type="button" class="btn secondary sm" data-a="baixar" title="Para a extensão do Znuny: aba Dados › Importar campos e rótulos…">⬇️ Baixar para a extensão (campos-dispositivo.json)</button><button type="button" class="btn secondary sm" data-a="fabrica">Voltar aos de fábrica</button><span class="jDica" data-a="msg" style="flex:1;text-align:right">As mudanças já valem.</span>';
    const msg = (t) => { j.rod.querySelector('[data-a="msg"]').textContent = t; };
    j.rod.querySelector('[data-a="baixar"]').addEventListener('click', () => { F().baixar('campos-dispositivo.json', JSON.stringify({ formato: 'catalogacao-campos-dispositivo', versao: 2, campos: c }, null, 2), 'application/json'); msg('Baixado.'); });
    j.rod.querySelector('[data-a="fabrica"]').addEventListener('click', () => { Object.keys(c).forEach((k) => delete c[k]); Object.assign(c, { rotulos: {}, ocultos: [], extras: [], grupos: (INV.GRUPOS_FABRICA || []).map((g) => ({ id: g.id, nome: g.nome })), grupoDe: {}, tiposExtra: (INV.TIPOS_EXTRA_PADRAO || []).map((t) => Object.assign({}, t)), snap: { andares: true, margemBaixo: 0.15, margemCima: 0.02 } }); definirCampos(null); INV.definirCampos(null); desenhar(); msg('Campos de fábrica de volta.'); });
  }


  /* [353ª] "Deve ter um espelho do botão do 'Modo simples', que tem no 'Ver em 3D', na janela 'Ferramentas' do mapa 2D." — mesmo botão na
     janela 🧰 Ferramentas do 2D (pode ser movido/escondido na distribuição dela, como os outros); abre o visualizador leve do mapa aberto por
     cima do 2D; o botão de voltar passa a dizer "Voltar ao mapa 2D". */
  function botao2D() {
    const MV = window.MapView; if (!MV || !Array.isArray(MV.PTOOLS)) return false;
    if (!MV.PTOOLS.some((t) => t.id === 'modoSimples353')) MV.PTOOLS.push({ id: 'modoSimples353', icon: '🧊', label: 'Modo simples', title: 'Modo simples: o mapa só em caixas, leve (o mesmo botão do Ver em 3D) — andar, voar, Planta, níveis de detalhe e Dispositivos' });
    if (typeof MV._setPTool === 'function' && !MV._ms353) {
      MV._ms353 = true; const s0 = MV._setPTool;
      MV._setPTool = function (tool) {
        if (tool === 'modoSimples353') { const ok = abrir({}); if (ok && !(V() && V()._engine && V()._container && V()._container.isConnected)) { const b = st && st.el.querySelector('[data-a="voltar"]'); if (b) { b.textContent = '↩ Voltar ao mapa 2D'; b.title = 'Fecha o modo simples (Esc)'; } const sp = st && st.el.querySelector('b + span'); if (sp) sp.textContent = 'o mesmo mapa só em caixas'; } return; }
        return s0.apply(this, arguments);
      };
    }
    return true;
  }
  let n353 = 0; const iv353 = setInterval(() => { try { if (botao2D() && MapView._ms353) clearInterval(iv353); } catch (e) { /* ignora */ } if (++n353 > 400) clearInterval(iv353); }, 500);
  window.ModoSimples344 = { abrir, fechar, abrirCampos, definirCampos, camposAtuais, get aberto() { return !!st; }, get _st() { return st; }, _cameraParaSimples: cameraParaSimples };
  function registrar() {
    const f = F(); if (!f) return false;
    f.botao({ id: 'modo-simples', html: '🧊 Modo simples', titulo: '🧊 Modo simples: o mesmo mapa só em caixas (navegável ou lowpoly extremo), com nível de detalhe 0–5, automático até 30 fps, Andar/Voar/Planta e a aba Dispositivos — o 3D completo fica pausado', aoClicar: () => abrir({}) });
    /* [350ª] o "🗺️ Planta" que levava ao Modo simples saiu ("deve ser excluído"); fica o 🗺️ Planta do próprio 3D (js/planta-janela-3d.js) */
    /* [349ª] "O botão 'Dispositivos' [...] deve ser do 'Ver em 3D' [...]. Não redirecionar para o 'Modo simples', na aba dispositivos." — abre a
     * janela própria do 3D completo (js/dispositivos-3d.js); o Modo simples continua tendo a aba Dispositivos dele, com os mesmos dados. */
    f.botao({ id: 'dispositivos-simples', html: '🖧 Dispositivos', titulo: '🖧 Dispositivos: janela com a lista dos PCs, impressoras, racks… do cenário; clicar leva até ele e o destaca (também na Planta); ＋ Novo e clique no cenário para cadastrar outro (guardado no mapa)', aoClicar: () => { if (window.Dispositivos3D349) Dispositivos3D349.abrir(); else abrir({ aba: 'disp' }); } });
    f.botao({ id: 'campos-disp', html: '🧾 Campos dos dispositivos', titulo: '🧾 Campos dos dispositivos: trocar rótulos, esconder campos e criar campos próprios da ficha dos dispositivos', aoClicar: () => abrirCampos() });
    return true;
  }
  if (!registrar()) { let n = 0; const iv = setInterval(() => { if (registrar() || ++n > 100) clearInterval(iv); }, 200); }
})();
