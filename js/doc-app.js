/* =====================================================================================================================
 * js/doc-app.js — [267ª rodada, 20/10/2026] DOCUMENTAÇÃO DO APP E MODO APRESENTAÇÃO (window.DocApp).
 *
 * Pedido (verbatim): "fazer o documentação do app acessível pelas 'configurações 2D' explicando cada botão com render do botão e as opções.
 * Deve ter índices e campo para busca. depois de feita toda a documentação do app (cada botão e opção), fazer um modo de apresentação de cada
 * botão e opção. Usar um prompt de IA para isto. Na documentação e também na apresentação deve aparecer as dicas de uso, por exemplo, em
 * objetos com dimensões muito extenção um lado estiver alinhado e outro não e os objetos que foram usados para o alinhamento do objeto
 * extenso esão alinhaod entre si, significa que o objeto extenso tem uma pequena rotação (possivelmente acidental). Deve haver outras dicas
 * de uso como esta."
 *
 * DE ONDE VÊM OS ITENS
 *   • Inventário gerado varrendo a interface (js/doc-app-inventario.js, window.DOC_APP_INVENTARIO): cabeçalhos e ferramentas do 2D e do 3D,
 *     Configurações 2D e 3D (seções › subtítulos › opções), janelas de propriedades (parede, porta, janela, objeto) e a seção própria de
 *     cada tipo de objeto.
 *   • Varredura AO VIVO (colher): o que estiver montado na tela quando a documentação abre (o 2D, o 3D, as Configurações abertas) substitui
 *     o item do inventário com a mesma chave — a documentação acompanha botões novos sem precisar gerar o inventário de novo.
 *   • Objetos: js/objdocs-dados.js (o que é, como usar, medidas) + os modelos de cada tipo (ObjDet).
 *   • Textos escritos à mão: áreas, DICAS DE USO e o PROMPT de IA (js/doc-app-dados.js).
 *   Cada item tem o RENDER do próprio botão/opção (o elemento da interface clonado, desativado) — ou um desenho equivalente.
 *
 * JANELA DA DOCUMENTAÇÃO: índice (áreas › grupos) à esquerda, campo de busca (sem acento, várias palavras), cartões com render, descrição,
 *   opções, valor atual e as dicas ligadas; "📍 Mostrar na tela" destaca o elemento real quando ele está montado.
 * APRESENTAÇÃO: passo a passo por área (ou tudo), destacando o elemento real (holofote) ou mostrando o render no centro, com a narração
 *   (voz pt-BR opcional) e as dicas. O ROTEIRO segue o PROMPT de IA: (1) gerado localmente com as mesmas regras; (2) "Copiar prompt + itens"
 *   para usar em qualquer IA e "Colar resposta da IA" (JSON); (3) "Gerar com serviço de IA" num endpoint compatível com a API de chat da
 *   OpenAI (URL, modelo e chave guardados só neste aparelho). O roteiro fica guardado no aparelho.
 * Entrada: Configurações 2D › "📖 Documentação do app". JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const DADOS = () => window.DOC_APP_DADOS || { AREAS: [], DICAS: [], PROMPT: '' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } } };

  // ═══════════════════════════════ VARREDURA DA INTERFACE ═══════════════════════════════
  /** Render: o elemento clonado, sem ids nem eventos, desativado. */
  function renderDe(el, limite) {
    try {
      const c = el.cloneNode(true);
      [c].concat(Array.from(c.querySelectorAll('*'))).forEach((n) => {
        n.removeAttribute('id'); n.removeAttribute('for'); Array.from(n.attributes).forEach((a) => { if (/^data-/i.test(a.name)) n.removeAttribute(a.name); }); Array.from(n.attributes).forEach((a) => { if (/^on/i.test(a.name)) n.removeAttribute(a.name); });
        if (/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) { n.setAttribute('disabled', ''); n.setAttribute('tabindex', '-1'); }
        if (n.tagName === 'SCRIPT') n.remove();
      });
      c.style && (c.style.display = '', c.style.visibility = '', c.style.position = '');
      const h = c.outerHTML; return h.length > (limite || 6000) ? null : h;
    } catch (e) { return null; }
  }
  const textoProprio = (el) => { const c = el.cloneNode(true); c.querySelectorAll('select, option, .d, input').forEach((n) => n.remove()); return limpa(c.textContent); };
  /**
   * Varre `root` em ordem de documento: títulos (h4/h5/subtítulos/títulos de seção) definem grupo/subgrupo; cada controle vira um item.
   * opc: { area, grupo, classificar(el) → area|null, pularSemId, k0 }
   */
  function colher(root, opc) {
    const o = opc || {}, out = [], feitos = new WeakSet(); if (!root) return out;
    let grupo = o.grupo || '', sub = '';
    const sel = 'h4, h5, .mc-subtitulo, .map-panel-section-title, .map-panel-head b, label.radio-opt, label.field, label.map-panel-field, .map-panel-field, button, select, input, [role=button]';
    root.querySelectorAll(sel).forEach((el) => {
      if (feitos.has(el)) return;
      const tag = el.tagName;
      if (/^H[45]$/.test(tag) || el.classList.contains('mc-subtitulo') || el.classList.contains('map-panel-section-title') || (tag === 'B' && el.closest('.map-panel-head'))) {
        const t = limpa(el.textContent); if (!t) return;
        if (tag === 'H5' || el.classList.contains('mc-subtitulo')) sub = t; else { grupo = t; sub = ''; }
        return;
      }
      let ctrl = el, label = null;
      if (tag === 'LABEL' || el.classList.contains('map-panel-field')) { label = el; ctrl = el.querySelector('input, select, textarea, button'); if (!ctrl) return; }
      else { const l = el.closest('label.radio-opt, label.field, label.map-panel-field, .map-panel-field'); if (l && root.contains(l)) { if (feitos.has(l)) return; label = l; } }
      if (label) { feitos.add(label); label.querySelectorAll('input, select, textarea, button').forEach((n) => feitos.add(n)); }
      feitos.add(ctrl);
      if (ctrl.type === 'hidden') return;
      if (o.pularAntesDoTitulo && !grupo) return;   /* atalhos de navegação no topo das Configurações */
      const area = o.classificar ? o.classificar(ctrl) : o.area; if (!area) return;
      if (o.pularSemId && !ctrl.id && !label) return;
      let tipo = ctrl.tagName === 'SELECT' ? 'select' : ctrl.tagName === 'INPUT' ? (ctrl.type || 'text') : ctrl.tagName === 'TEXTAREA' ? 'texto' : 'botao';
      let rotulo = '', desc = '';
      if (label) {
        const t = label.querySelector('.t, .lbl'); rotulo = limpa(t ? t.textContent : '') || (label.querySelector('span') ? limpa(label.querySelector('span').textContent) : '') || textoProprio(label);
        const d = label.querySelector('.d'); desc = limpa(d ? d.textContent : '') || limpa(label.getAttribute('title')) || limpa(ctrl.getAttribute('title'));
      } else {
        rotulo = limpa(ctrl.textContent) || limpa(ctrl.getAttribute('aria-label')) || limpa(ctrl.getAttribute('placeholder')) || limpa((ctrl.getAttribute('title') || '').split(/[:—(.]/)[0]);
        desc = limpa(ctrl.getAttribute('title'));
      }
      if (!rotulo && !desc) return;
      if (rotulo.length > 90) rotulo = rotulo.slice(0, 88) + '…';
      const it = { area, grupo: (o.grupoDe ? o.grupoDe(ctrl) : '') || grupo || o.grupo || '', sub: o.grupoDe ? '' : sub, tipo, id: ctrl.id || '', rotulo, desc };
      if (tipo === 'select') it.opcoes = Array.from(ctrl.options || []).map((op) => limpa(op.textContent)).filter(Boolean).slice(0, 40);
      if (tipo === 'number' || tipo === 'range') { ['min', 'max', 'step'].forEach((a) => { if (ctrl.getAttribute(a) != null) it[a] = ctrl.getAttribute(a); }); }
      if (tipo === 'checkbox') it.valor = ctrl.checked ? 'ligado' : 'desligado'; else if (tipo === 'radio') { it.valor = ctrl.checked ? 'escolhido' : ''; it.nome = ctrl.name; } else if (ctrl.value != null && tipo !== 'botao') it.valor = limpa(ctrl.tagName === 'SELECT' && ctrl.selectedOptions[0] ? ctrl.selectedOptions[0].textContent : ctrl.value).slice(0, 60);
      it.render = renderDe(label || ctrl);
      it.k = it.area + ':' + (it.id || slug(it.grupo + '-' + (it.sub || '') + '-' + it.rotulo + (tipo === 'radio' ? '-' + (ctrl.value || '') : '')));
      if (o.seletor !== false && ctrl.id) it.sel = '#' + (window.CSS && CSS.escape ? CSS.escape(ctrl.id) : ctrl.id);
      if (o.seletor !== false) Object.defineProperty(it, '_el', { value: label || ctrl, enumerable: false, writable: true });   /* referência viva (não vai para o inventário) */
      out.push(it);
    });
    return out;
  }
  /** classificação dos botões da Planta baixa e do app por id */
  function classe2D(el) {
    const id = el.id || '';
    if (/^map2d-drawer-(tool|hdr)-/.test(id)) return null;            /* gaveta: repete os do cabeçalho e da barra lateral */
    if (/^ptool-|^map-toolsidebar/.test(id) || id === 'tbm-tool') return 'ferramentas2d';
    if (/^bbm-|^map-rotate|^map2d-drawer|^map-minimap3d/.test(id)) return 'rodape2d';
    if (/^tbm-|^map-/.test(id)) return 'mapa2d';
    return null;
  }
  function grupo2D(el) {
    const id = el.id || '';
    if (/^tbm-piso/.test(id)) return 'Piso selecionado (contorno, furos e recortes)';
    if (/^ptool-|^map-toolsidebar|^tbm-tool$/.test(id)) return 'Barra lateral de ferramentas';
    if (/^map-rotate/.test(id)) return 'Rotação da grade';
    if (/^map2d-drawer/.test(id)) return 'Gaveta "Mais ferramentas"';
    if (/^bbm-zoom|^bbm-fit|^bbm-goto/.test(id)) return 'Zoom e enquadramento';
    if (/^bbm-|^map-minimap3d/.test(id)) return 'Rodapé';
    if (/^tbm-(cut|copy|paste|image|deselect|undo|redo|history)/.test(id)) return 'Edição';
    if (/^tbm-(grid|rulers|gridsnap)/.test(id)) return 'Grade, réguas e encaixe';
    if (/^tbm-dup/.test(id)) return 'Duplicados';
    if (/^map-(cores|layers|scripts|console)/.test(id)) return 'Cores, camadas e scripts';
    return 'Cabeçalho';
  }
  function grupo3D(el) {
    const id = el.id || '';
    if (/^v3d-debug/.test(id) || el.closest('[id*="debug"]')) return 'Depuração';
    if (/^v3d-(close|mode|config|newcube3d|search|modelar-toggle|hud|outliner|camadas|info-btn)$/.test(id)) return 'Cabeçalho';
    if (/^v3d-(scripts|console-scripts|ambiente|etiquetas|cftv|rede-antipassaros|infra|som|mascote|extenso|esgoto|subsolo|filme|perseguicao|assar|mundo-proc|imprensa|cinema|escritorio)$/.test(id)) return 'Ferramentas';
    if (/^v3d-(jumpbtn|runbtn)$/.test(id)) return 'Controles de toque';
    if (/objcat|m3d-sidebar/.test(id) || el.closest('[id*="objcat"]')) return 'Catálogo lateral (ferramentas, objetos, tijolos, propriedades)';
    if (el.closest('[class*="compass"], [id*="compass"], [class*="bussola"], [id*="bussola"]') || /^(Norte|Nordeste|Leste|Sudeste|Sul|Sudoeste|Oeste|Noroeste)$/.test((el.getAttribute('title') || '').trim())) return 'Bússola';
    return 'Barra de construção (embaixo)';
  }
  function classe3D(el) {
    if (el.closest('.docapp-root, .modal-backdrop')) return null;
    if (!el.id && el.closest('[id*="objcat-lista"], [id*="objcat-grid"], [id*="objcat-itens"], [id*="objcat-body"], [id*="debug"]')) return null;   /* itens do catálogo (são os objetos) e painéis de depuração */
    if (!el.id && !(el.getAttribute('title') || '').trim()) return null;
    return 'ver3d';
  }
  function classeApp(el) { if (el.closest && el.closest('#tbm-row0, .topbar-mapa-set, [id^="map"]')) return null; return 'app'; }
  /** varre o que está montado agora */
  function colherAoVivo() {
    const itens = [];
    const MV = window.MapView, c2 = MV && MV._container;
    /* os botões da Planta baixa ficam em parte no cabeçalho do app (fora do contêiner do mapa): varre o documento só pelos ids conhecidos */
    if (c2 && c2.isConnected) itens.push(...colher(document.body, { classificar: (el) => (el.closest('.docapp-root, .modal-backdrop') ? null : classe2D(el)), pularSemId: true, grupoDe: grupo2D }));
    document.querySelectorAll('#topbar-default, .classic-shell, #classic-shell, .bottom-nav').forEach((r) => itens.push(...colher(r, { classificar: classeApp, grupo: 'Cabeçalho e abas' })));
    const V = window.View3D, c3 = V && V._container;
    if (c3 && c3.isConnected) itens.push(...colher(c3, { classificar: classe3D, grupoDe: grupo3D }));
    document.querySelectorAll('.mapconfig-sheet').forEach((sh) => { if (sh.closest('.docapp-root')) return; itens.push(...colher(sh, { area: sh.classList.contains('mapconfig-sheet--2d') ? 'config2d' : 'config3d', pularAntesDoTitulo: true })); });
    return itens;
  }

  // ═══════════════════════════════ OBJETOS (ObjDocs + ObjDet) ═══════════════════════════════
  function itensObjetos() {
    const out = [], D = (window.ObjDocsDados && ObjDocsDados.D) || {}, REG = (window.ObjDet && ObjDet.REG) || {}, tipos = new Set(Object.keys(D).concat(Object.keys(REG)));
    const rotTipo = (t) => (REG[t] && REG[t].rotulo) || (window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t] && Icons.MAP_OBJECT_EXTRAS[t].label) || t;
    Array.from(tipos).sort((a, b) => rotTipo(a).localeCompare(rotTipo(b), 'pt')).forEach((t) => {
      const d = D[t] || {}, mods = REG[t] ? Object.keys(REG[t].modelos || {}).map((k) => limpa(REG[t].modelos[k].rotulo || k)) : [];
      const cat = window.ObjCategorias && ObjCategorias.deChave ? (ObjCategorias.deChave(t) || {}) : {};
      let icone = (window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t] && Icons.MAP_OBJECT_EXTRAS[t].svg) || '';
      out.push({ k: 'objetos:' + t, area: 'objetos', grupo: limpa(cat.label || cat.nome || cat.id || 'Outros'), sub: '', tipo: 'objeto', id: t, rotulo: rotTipo(t), desc: [d.r, d.u ? 'Uso: ' + d.u : '', d.m ? 'Medidas: ' + d.m : ''].filter(Boolean).join(' '),
        opcoes: mods.slice(0, 30), render: '<span class="docapp-objicone">' + (icone || '📦') + '</span>' });
    });
    return out;
  }

  // ═══════════════════════════════ CONJUNTO COMPLETO ═══════════════════════════════
  let _cache = null;
  function itens(refazer) {
    if (_cache && !refazer) return _cache;
    const mapa = new Map(), add = (it) => { if (!it || !it.k) return; const n = Object.assign({}, mapa.get(it.k) || {}, it); if (it._el) Object.defineProperty(n, '_el', { value: it._el, enumerable: false, writable: true }); mapa.set(it.k, n); };
    const INV = window.DOC_APP_INVENTARIO || { itens: [] };
    (INV.itens || []).forEach(add);
    try { colherAoVivo().forEach(add); } catch (e) { console.warn('[DocApp] varredura', e); }
    try { itensObjetos().forEach(add); } catch (e) { console.warn('[DocApp] objetos', e); }
    const ordemA = DADOS().AREAS.map((a) => a.id), lista = Array.from(mapa.values());
    /* ordem: área (do índice) → ordem de chegada (que é a ordem da interface) */
    const pos = new Map(); lista.forEach((it, i) => pos.set(it.k, i));
    lista.sort((a, b) => (ordemA.indexOf(a.area) - ordemA.indexOf(b.area)) || (pos.get(a.k) - pos.get(b.k)));
    lista.forEach((it) => { it.dicas = dicasDe(it).map((d) => d.id); });
    _cache = lista; return lista;
  }
  /** dicas ligadas a um item: por id, por área ou por palavra no rótulo/grupo */
  function dicasDe(it) {
    const txt = norm(it.rotulo + ' ' + it.grupo + ' ' + (it.sub || '') + ' ' + it.id);
    return DADOS().DICAS.filter((d) => (d.onde || []).some((w) => { if (w === it.id) return true; if (w.indexOf('area:') === 0) return false; if (!(w.length > 3) || /^[a-z0-9]+-[a-z0-9-]+$/.test(w)) return false; const nw = norm(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp('(^|[^a-z0-9])' + nw + '([^a-z0-9]|$)').test(txt); }));
  }
  const dicasDaArea = (area) => DADOS().DICAS.filter((d) => (d.onde || []).indexOf('area:' + area) >= 0);

  // ═══════════════════════════════ ESTILO ═══════════════════════════════
  function estilo() {
    if (document.getElementById('docapp-css')) return;
    const st = document.createElement('style'); st.id = 'docapp-css';
    st.textContent = `
      .docapp-root{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:stretch;justify-content:center}
      .docapp-win{background:var(--bg-elev,#1b1f27);color:var(--text,#e5e7eb);width:min(1200px,100vw);height:100vh;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.5)}
      .docapp-top{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--border,#333a46);flex-wrap:wrap}
      .docapp-top h3{margin:0;font-size:17px;flex:1 1 auto}
      .docapp-top input[type=search]{flex:1 1 260px;min-width:160px;padding:7px 10px;border-radius:8px;border:1px solid var(--border,#3a4250);background:var(--bg,#11141a);color:inherit;font-size:14px}
      .docapp-body{flex:1;display:flex;min-height:0}
      .docapp-idx{width:290px;flex:none;overflow:auto;border-right:1px solid var(--border,#333a46);padding:8px 6px;font-size:13px}
      .docapp-idx details{margin:2px 0}.docapp-idx summary{cursor:pointer;padding:4px 6px;border-radius:6px;font-weight:600}
      .docapp-idx a{display:block;padding:3px 8px 3px 18px;color:inherit;opacity:.85;text-decoration:none;border-radius:6px;cursor:pointer}
      .docapp-idx a:hover,.docapp-idx summary:hover{background:rgba(127,127,127,.15)}
      .docapp-idx .n{opacity:.55;font-weight:400;font-size:11px;margin-left:4px}
      .docapp-main{flex:1;overflow:auto;padding:10px 16px 40px;user-select:text}
      .docapp-uma352:not(.docapp-buscando352) .docapp-main .docapp-area:not(.atual352){display:none}.docapp-umasec352.on{background:#2563eb;color:#fff;border-color:#2563eb}.docapp-area{margin:4px 0 18px}.docapp-area>h2{font-size:19px;margin:14px 0 4px}.docapp-area>p{opacity:.85;margin:0 0 8px;font-size:14px}
      .docapp-grupo>h3{font-size:15px;margin:14px 0 6px;padding-bottom:3px;border-bottom:1px solid var(--border,#333a46)}
      .docapp-sub{font-size:13px;opacity:.75;margin:8px 0 4px;font-weight:600}
      .docapp-item{display:grid;grid-template-columns:minmax(120px,240px) 1fr;gap:10px;padding:8px;border:1px solid var(--border,#333a46);border-radius:10px;margin:6px 0;background:rgba(127,127,127,.05)}
      .docapp-item.marcado{outline:2px solid #f59e0b}
      .docapp-render{display:flex;align-items:center;justify-content:center;min-height:40px;padding:6px;border-radius:8px;background:var(--bg,#11141a);overflow:hidden;pointer-events:none;font-size:13px}
      .docapp-render > *{position:relative!important;inset:auto!important;transform:none!important;margin:0!important;max-width:100%}
      .docapp-render .radio-opt,.docapp-render .field,.docapp-render .map-panel-field{margin:0;width:100%}
      .docapp-render select,.docapp-render input{max-width:100%}
      .docapp-objicone svg{width:34px;height:34px;stroke:currentColor;fill:none}.docapp-objicone{font-size:28px}
      .docapp-tx b{font-size:14px}.docapp-tx .meta{font-size:11px;opacity:.6;margin-left:6px}
      .docapp-tx p{margin:3px 0;font-size:13px;opacity:.9}
      .docapp-op{font-size:12px;opacity:.85;margin:3px 0}.docapp-op span{display:inline-block;padding:1px 6px;margin:2px 3px 0 0;border-radius:10px;background:rgba(127,127,127,.18)}
      .docapp-dica{margin:5px 0 0;padding:6px 8px;border-left:3px solid #f59e0b;background:rgba(245,158,11,.10);border-radius:6px;font-size:12.5px}
      .docapp-html363{font-size:13px;line-height:1.5}.docapp-html363 h3{font-size:14px;margin:12px 0 4px}.docapp-html363 code{background:rgba(148,163,184,.15);padding:0 4px;border-radius:4px}.docapp-tab363{border-collapse:collapse;width:100%;margin:6px 0;font-size:12.5px}.docapp-tab363 th,.docapp-tab363 td{border:1px solid rgba(148,163,184,.25);padding:3px 6px;text-align:left;vertical-align:top}.docapp-tab363 th{background:rgba(148,163,184,.12)}
      .docapp-dica b{display:block;font-size:12.5px}
      .docapp-btns{display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}
      .docapp-hl{background:rgba(250,204,21,.35);border-radius:3px}
      .docapp-vazio{opacity:.7;padding:30px;text-align:center}
      .docapp-janelas{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 12px}
      .docapp-janela{width:290px;max-height:420px;overflow:hidden;border:1px solid var(--border,#3a4250);border-radius:12px;background:var(--bg-elev,#1b1f27);box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer;display:flex;flex-direction:column}
      .docapp-janela:hover{outline:2px solid #f59e0b}
      .docapp-jan-head{font-weight:700;font-size:12.5px;padding:7px 10px;border-bottom:1px solid var(--border,#3a4250);background:rgba(127,127,127,.08)}
      .docapp-jan-body{padding:6px 8px;overflow:hidden;font-size:12px;zoom:.85}
      .docapp-jan-campo{margin:2px 0}
      .docapp-root.docapp-sem-idx .docapp-idx{display:none}.docapp-menu.on{background:rgba(127,127,127,.22)}.docapp-idx summary.ativo{background:rgba(79,140,255,.22)}.docapp-item{content-visibility:auto;contain-intrinsic-size:auto 160px}
      @media (max-width:760px){.docapp-idx{display:none}.docapp-idx.aberto{display:block;position:absolute;z-index:3;background:var(--bg-elev,#1b1f27);height:calc(100vh - 60px)}.docapp-item{grid-template-columns:1fr}}
      .docapp-spot{position:fixed;z-index:2147483600;border-radius:10px;box-shadow:0 0 0 9999px rgba(0,0,0,.6),0 0 0 3px #facc15 inset;pointer-events:none;transition:all .35s}
      .docapp-pres{position:fixed;z-index:2147483601;left:50%;bottom:16px;transform:translateX(-50%);width:min(720px,calc(100vw - 24px));background:var(--bg-elev,#1b1f27);color:var(--text,#e5e7eb);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6);padding:12px 14px;font-size:14px}
      .docapp-pres .pres-passo{font-weight:700;min-width:46px}.docapp-pres.pres-manual .pres-passo{background:#facc15;color:#1c1917;border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,.35)}
      .docapp-pres .pres-modo{font-size:11.5px;margin:4px 0 2px;padding:2px 8px;border-radius:6px;background:rgba(79,140,255,.14)}.docapp-pres .pres-modo.manual{background:rgba(250,204,21,.18);color:#fde68a;font-weight:600}
      .docapp-pres .pres-ir{display:flex;align-items:center;gap:8px;margin-top:6px}.docapp-pres .pres-ir input[type=range]{flex:1;accent-color:#facc15}.docapp-pres .pres-ir input[type=number]{width:64px}.docapp-pres .pres-ir label{font-size:12px;white-space:nowrap}
      .docapp-passos{position:fixed;z-index:2147483602;left:50%;top:8vh;transform:translateX(-50%);width:min(620px,calc(100vw - 24px));max-height:70vh;display:flex;flex-direction:column;background:var(--bg-elev,#1b1f27);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.55);font:13px system-ui,sans-serif}
      .docapp-passos .cab{display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--border,#3a4250)}.docapp-passos .cab input{flex:1}.docapp-passos .lst{overflow:auto;padding:4px}
      .docapp-passos [data-i]{display:grid;grid-template-columns:44px 1fr;gap:0 8px;width:100%;text-align:left;background:transparent;border:0;color:inherit;padding:4px 6px;border-radius:6px;cursor:pointer}.docapp-passos [data-i]:hover{background:rgba(127,127,127,.15)}.docapp-passos [data-i].atual{background:rgba(250,204,21,.18)}
      .docapp-passos .n{grid-row:span 2;opacity:.6;text-align:right;font-variant-numeric:tabular-nums}.docapp-passos .o{font-size:11px;opacity:.6}
      .docapp-pres .cab{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.docapp-pres .cab b{flex:1;font-size:15px}
      .docapp-pres .narr{margin:8px 0;line-height:1.45;max-height:38vh;overflow:auto}
      .docapp-pres .cent{display:flex;justify-content:center;margin:6px 0;pointer-events:none}
      .docapp-pres .prog{height:4px;background:rgba(127,127,127,.25);border-radius:3px;overflow:hidden}.docapp-pres .prog i{display:block;height:100%;background:#facc15;width:0}
      .docapp-setup textarea{width:100%;min-height:120px;font-family:monospace;font-size:12px}
      .docapp-setup label{display:block;margin:6px 0 2px;font-size:12px;opacity:.85}.docapp-setup input[type=text],.docapp-setup input[type=password],.docapp-setup select{width:100%;padding:5px 7px}
    `;
    document.head.appendChild(st);
  }

  // ═══════════════════════════════ JANELA DA DOCUMENTAÇÃO ═══════════════════════════════
  let _win = null;
  function areaInfo(id) { return DADOS().AREAS.find((a) => a.id === id) || { id, titulo: id, icone: '•', texto: '' }; }
  function dicaHtml(d) { return '<div class="docapp-dica"><b>💡 ' + esc(d.titulo) + '</b>' + esc(d.texto) + '</div>'; }
  function realce(txt, termos) { let h = esc(txt); termos.forEach((t) => { if (t.length < 2) return; const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'); h = h.replace(re, '<span class="docapp-hl">$1</span>'); }); return h; }
  function elDe(it) { if (it._el && it._el.isConnected) return it._el; if (!it.sel) return null; try { return document.querySelector(it.sel); } catch (e) { return null; } }
  function elementoVivo(it) {
    const el = elDe(it);
    if (!el || el.closest('.docapp-root')) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? el : null;
  }
  function itemHtml(it, termos) {
    const DIC = DADOS().DICAS, dicas = (it.dicas || []).map((id) => DIC.find((d) => d.id === id)).filter(Boolean);
    const tipoTxt = { botao: 'botão', checkbox: 'liga/desliga', radio: 'opção (escolha uma)', select: 'lista de opções', number: 'número', range: 'controle deslizante', color: 'cor', text: 'texto', texto: 'texto', objeto: 'tipo de objeto' }[it.tipo] || it.tipo;
    let h = '<div class="docapp-item" data-k="' + esc(it.k) + '"><div class="docapp-render">' + (it.render || '<button class="icon-btn" disabled>' + esc(it.rotulo) + '</button>') + '</div><div class="docapp-tx">';
    h += '<b>' + realce(it.rotulo, termos) + '</b><span class="meta">' + esc(tipoTxt) + (it.valor ? ' · atual: ' + esc(it.valor) : '') + '</span>';
    if (it.desc && norm(it.desc) !== norm(it.rotulo)) h += '<p>' + realce(it.desc, termos) + '</p>';
    if (it.opcoes && it.opcoes.length) h += '<div class="docapp-op">' + (it.tipo === 'objeto' ? 'Modelos: ' : 'Opções: ') + it.opcoes.map((o) => '<span>' + realce(o, termos) + '</span>').join('') + '</div>';
    if (it.min != null || it.max != null) h += '<div class="docapp-op">Faixa: ' + esc(it.min != null ? it.min : '…') + ' a ' + esc(it.max != null ? it.max : '…') + (it.step ? ' (passo ' + esc(it.step) + ')' : '') + '</div>';
    dicas.forEach((d) => { h += dicaHtml(d); });
    h += '<div class="docapp-btns">' + (it.sel || it._el ? '<button type="button" class="btn sm" data-docapp-mostrar="' + esc(it.k) + '">📍 Mostrar na tela</button>' : '') + '<button type="button" class="btn sm" data-docapp-lista338="' + esc(it.k) + '" title="Põe este item na 📌 lista personalizada">➕ Minha lista</button>' + '<button type="button" class="btn sm" data-docapp-apresentar="' + esc(it.k) + '">▶ Apresentar a partir daqui</button></div>';
    return h + '</div></div>';
  }
  function filtrar(lista, q) {
    const termos = norm(q).split(/\s+/).filter(Boolean); if (!termos.length) return { lista, termos: [] };
    return { termos, lista: lista.filter((it) => { const t = norm([it.rotulo, it.desc, it.grupo, it.sub, (it.opcoes || []).join(' '), areaInfo(it.area).titulo, (it.dicas || []).map((id) => { const d = DADOS().DICAS.find((x) => x.id === id); return d ? d.titulo + ' ' + d.texto : ''; }).join(' ')].join(' ')); return termos.every((w) => t.indexOf(w) >= 0); }) };
  }
  /** [287ª] "A janela de propriedades deve estar presente na documentação do app […] com renderizações dos botões e janelas." — cada janela é
   *  montada com os desenhos dos próprios campos dela, na ordem em que aparecem (cabeçalho + seções + campos), e a janela que estiver aberta
   *  na tela agora entra inteira (clonada, desativada). Clicar numa janela leva aos cartões explicando cada campo. */
  function janelasHtml(g, areaId) {
    let h = '<div style="font-weight:600;margin:10px 0 6px">🪟 As janelas</div><div class="docapp-janelas">';
    const viva = Array.from(document.querySelectorAll('.map2d-props-panel')).find((p) => p.offsetParent !== null && !p.closest('.docapp-root'));
    if (viva) { const r = renderDe(viva, 60000); if (r) h += '<div class="docapp-janela"><div class="docapp-jan-head">🟢 Aberta agora na tela</div><div class="docapp-jan-body docapp-render" style="display:block">' + r + '</div></div>'; }
    let gi = 0;
    g.forEach((lst, gk) => {
      const gid = 'docapp-g-' + areaId + '-' + (gi++); if (gi > 40) return;
      const campos = lst.filter((it) => it.render).slice(0, 18).map((it) => '<div class="docapp-jan-campo">' + it.render + '</div>').join('');
      if (!campos) return;
      h += '<div class="docapp-janela" data-docapp-ir="' + gid + '" title="Ver a explicação de cada campo"><div class="docapp-jan-head">' + esc(gk === '—' ? 'Janela' : gk) + '<span style="float:right;opacity:.6">✕</span></div><div class="docapp-jan-body docapp-render" style="display:block">' + campos + (lst.length > 18 ? '<div style="opacity:.6;font-size:11px;padding:4px">… e mais ' + (lst.length - 18) + ' campos</div>' : '') + '</div></div>';
    });
    return h + '</div>';
  }
  function montarConteudo(win, q, pronto) {
    const todos = itens(), { lista, termos } = filtrar(todos, q), main = win.querySelector('.docapp-main'), idx = win.querySelector('.docapp-idx');
    const porArea = new Map(); lista.forEach((it) => { if (!porArea.has(it.area)) porArea.set(it.area, new Map()); const g = porArea.get(it.area), gk = it.grupo || '—'; if (!g.has(gk)) g.set(gk, []); g.get(gk).push(it); });
    let h = '', ih = '';
    const dicasFiltradas = termos.length ? DADOS().DICAS.filter((d) => termos.every((w) => norm(d.titulo + ' ' + d.texto).indexOf(w) >= 0)) : DADOS().DICAS;
    DADOS().AREAS.forEach((A) => {
      const g = porArea.get(A.id), ehDicas = A.id === 'dicas', ehInicio = A.id === 'inicio';
      const ehTexto363 = !!A.html && (!termos.length || termos.every((w) => norm(A.titulo + ' ' + (A.texto || '') + ' ' + A.html.replace(/<[^>]+>/g, ' ')).indexOf(w) >= 0));   /* [363ª] área só de texto (ex.: Arquivos do app) */
      if (!g && !(ehDicas && dicasFiltradas.length) && !(ehInicio && !termos.length) && !ehTexto363) return;
      const n = g ? Array.from(g.values()).reduce((s, l) => s + l.length, 0) : (ehDicas ? dicasFiltradas.length : 0);
      h += '<section class="docapp-area" id="docapp-a-' + A.id + '"><h2>' + A.icone + ' ' + esc(A.titulo) + '</h2>' + (A.html ? '<div class="docapp-html363">' + A.html + '</div>' : (A.texto ? '<p>' + esc(A.texto) + '</p>' : ''));   /* [363ª] A.html: texto com tabela/listas, escrito à mão em doc-app-dados.js */
      ih += '<details' + (termos.length ? ' open' : '') + '><summary data-docapp-ir="docapp-a-' + A.id + '">' + A.icone + ' ' + esc(A.titulo) + (n ? '<span class="n">' + n + '</span>' : '') + '</summary>';
      dicasDaArea(A.id).forEach((d) => { if (!ehDicas) h += dicaHtml(d); });
      if (A.id === 'paineis' && g && !termos.length) h += janelasHtml(g, A.id);   /* [287ª] o desenho de cada janela de propriedades */
      if (ehDicas) { dicasFiltradas.forEach((d) => { h += '<div id="docapp-d-' + d.id + '">' + dicaHtml(d) + '</div>'; ih += '<a data-docapp-ir="docapp-d-' + d.id + '">' + esc(d.titulo) + '</a>'; }); }
      let gi = 0;
      if (g) g.forEach((lst, gk) => {
        const gid = 'docapp-g-' + A.id + '-' + (gi++);
        h += '<div class="docapp-grupo" id="' + gid + '">' + (gk !== '—' ? '<h3>' + realce(gk, termos) + '</h3>' : '');
        ih += '<a data-docapp-ir="' + gid + '">' + esc(gk === '—' ? 'Geral' : gk) + '<span class="n">' + lst.length + '</span></a>';
        let sub = null;
        lst.forEach((it) => { if ((it.sub || '') !== sub) { sub = it.sub || ''; if (sub) h += '<div class="docapp-sub">' + realce(sub, termos) + '</div>'; } h += itemHtml(it, termos); });
        h += '</div>';
      });
      h += '</section>'; ih += '</details>';
    });
    idx.innerHTML = '<div style="font-size:11px;opacity:.6;margin:0 6px 6px">' + lista.length + ' itens' + (termos.length ? ' encontrados' : '') + ' · ' + DADOS().DICAS.length + ' dicas</div>' + ih;
    if (!h) { main.innerHTML = '<div class="docapp-vazio">Nada encontrado para "' + esc(q) + '". Tente outra palavra (a busca ignora acentos e aceita várias palavras).</div>'; if (pronto) pronto(); return; }
    /* [287ª] "ao clicar para acessar a documentação, demora para aparecer as coisas. A janela deve aparecer de cara, as outras coisas devem ir
       carregando em segundo plano" — as seções entram uma a uma (a primeira já, as demais a cada quadro), sem travar a janela. */
    const partes = h.split('</section>').filter((x) => x.trim()).map((x) => x + '</section>'), ger = (win._ger287 = (win._ger287 || 0) + 1);
    main.innerHTML = partes.shift() + (partes.length ? '<div class="docapp-carregando" style="opacity:.6;padding:14px;font-size:13px">⏳ Carregando o restante (' + partes.length + ' seções)…</div>' : '');
    const passo = () => {
      if (!win.isConnected || win._ger287 !== ger) return;
      const c = main.querySelector('.docapp-carregando'), n = partes.shift(); if (n != null && c) c.insertAdjacentHTML('beforebegin', n);
      if (partes.length) { if (c) c.textContent = '⏳ Carregando o restante (' + partes.length + ' seções)…'; setTimeout(passo, 16); } else { if (c) c.remove(); if (pronto) pronto(); }
    };
    if (partes.length) setTimeout(passo, 16); else if (pronto) pronto();
  }
  function abrir(opc) {
    estilo(); fechar(); const o = opc || {};
    const root = document.createElement('div'); root.className = 'docapp-root';
    root.innerHTML = '<div class="docapp-win"><div class="docapp-top"><button type="button" class="icon-btn sm docapp-menu" title="Índice">☰</button><h3>📖 Documentação do app</h3>'
      + '<input type="search" placeholder="Buscar botão, opção, dica… (ex.: snap, rotação, carpete)" class="docapp-q">'
      + '<button type="button" class="btn sm docapp-pres-btn" title="Apresentação passo a passo de cada botão e opção">▶ Apresentação</button>'
      + '<button type="button" class="btn sm docapp-atual" title="Varre de novo a interface montada agora (2D, 3D, configurações abertas)">⟳ Atualizar</button>'
      + '<button type="button" class="btn sm docapp-lista338" title="📌 Lista personalizada: junte a explicação só dos botões e partes que você escolher (pelo ➕ de cada cartão ou apontando na tela)">📌 Minha lista</button>'
      /* [352ª] "Deve ter dois modos: o atual (em que todas as seções ficam na mesma rolagem vertical) e um outro modo que, quando ativado, ao se
         estar em uma seção (clicada na parte esquerda da janela), na rolagem vertical, fica só o conteúdo dessa seção [...] Um simples botão de
         toggle" + "Deve ter um botão para poder baixar a documentação em PDF." */
      + '<button type="button" class="btn sm docapp-umasec352" aria-pressed="false" title="Uma seção por vez: a rolagem mostra só a seção escolhida no índice (à esquerda). Desligado: todas as seções em sequência na mesma rolagem.">📑 Uma seção por vez</button>'
      + '<button type="button" class="btn sm docapp-pdf352" title="Baixar a documentação em PDF (no modo Uma seção por vez: só a seção aberta)">⬇️ PDF</button>'
      + '<button type="button" class="icon-btn sm docapp-x" title="Fechar">✕</button></div>'
      + '<div class="docapp-body"><nav class="docapp-idx"></nav><div class="docapp-main"></div></div></div>';
    document.body.appendChild(root); _win = root;
    const q = root.querySelector('.docapp-q'); let t = null;
    q.value = o.busca || '';
    root.querySelector('.docapp-main').innerHTML = '<div class="docapp-vazio">⏳ Montando a documentação — varrendo os botões e opções da tela…</div>';
    const irPara = () => {
      if (o.k) { const el = root.querySelector('[data-k="' + (window.CSS && CSS.escape ? CSS.escape(o.k) : o.k) + '"]'); if (el) { el.classList.add('marcado'); el.scrollIntoView({ block: 'center' }); } }
      if (o.area && !o.ir) { const a = root.querySelector('#docapp-a-' + o.area); if (a) a.scrollIntoView({ block: 'start' }); }
      if (o.ir) irSecao(o.ir);   /* [338ª] de novo no fim da carga (o que entrou antes pode ter mudado de altura) */
    };
    /* [338ª] ir direto a uma seção (Dicas de uso, Janelas de propriedades…): a seção é desenhada aos poucos, então espera ela existir; marca o item do
     *  índice e rola a lista até o título dela */
    const irSecao = (id) => { const a = root.querySelector('#docapp-a-' + id); if (!a) return false; const main = root.querySelector('.docapp-main'); main.scrollTop = Math.max(0, a.offsetTop - main.offsetTop - 4); root.querySelectorAll('.docapp-idx summary.ativo').forEach((x) => x.classList.remove('ativo')); const sm = root.querySelector('.docapp-idx summary[data-docapp-ir="docapp-a-' + id + '"]'); if (sm) { sm.classList.add('ativo'); const det = sm.closest('details'); if (det) det.open = true; sm.scrollIntoView({ block: 'nearest' }); } return true; };
    if (o.ir) { let n = 0; const tentar = () => { if (!root.isConnected) return; if (irSecao(o.ir) || ++n > 200) return; setTimeout(tentar, 40); }; setTimeout(tentar, 60); }
    /* [287ª] a janela aparece na hora; a varredura (pesada) e a montagem rodam logo depois, sem segurar a abertura */
    setTimeout(() => { if (!root.isConnected) return; _cache = null; try { itens(true); } catch (e) { console.warn('[DocApp]', e); } montarConteudo(root, q.value, irPara); }, 30);
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => montarConteudo(root, q.value), 160); });
    root.querySelector('.docapp-x').onclick = fechar;
    /* [338ª] "O botão de índice (3 traços horizontais) não está dando toggle no índice. O índice sempre fica sendo mostrado." — na tela larga o ☰ só
     *  trocava uma classe usada no celular; agora esconde/mostra o índice também no computador (lembrado neste aparelho) */
    const idxEl = root.querySelector('.docapp-idx'), estreita = () => window.innerWidth <= 760;
    if (!estreita() && LS.get('docApp.semIndice', false)) root.classList.add('docapp-sem-idx');
    const sincMenu = () => { const b = root.querySelector('.docapp-menu'), visivel = estreita() ? idxEl.classList.contains('aberto') : !root.classList.contains('docapp-sem-idx'); b.classList.toggle('on', visivel); b.title = visivel ? 'Esconder o índice' : 'Mostrar o índice'; b.setAttribute('aria-pressed', visivel ? 'true' : 'false'); };
    root.querySelector('.docapp-menu').onclick = () => { if (estreita()) idxEl.classList.toggle('aberto'); else { const sem = root.classList.toggle('docapp-sem-idx'); LS.set('docApp.semIndice', sem); } sincMenu(); };
    sincMenu();
    root.querySelector('.docapp-atual').onclick = () => { _cache = null; itens(true); montarConteudo(root, q.value); };
    root.querySelector('.docapp-pres-btn').onclick = () => configurarApresentacao();
    root.querySelector('.docapp-lista338').onclick = () => { if (window.DocAppLista338) DocAppLista338.abrir(); };
    /* [352ª] uma seção por vez + PDF */
    const btU = root.querySelector('.docapp-umasec352'), mainEl = root.querySelector('.docapp-main');
    const aplicarSec = () => { const on = root.classList.contains('docapp-uma352'), secs = [...mainEl.querySelectorAll('.docapp-area')]; if (!secs.length) return; if (!root.dataset.sec352 || !secs.some((a) => a.id === root.dataset.sec352)) root.dataset.sec352 = secs[0].id; secs.forEach((a) => a.classList.toggle('atual352', a.id === root.dataset.sec352)); if (on) { btU.textContent = '📑 Uma seção por vez: ligado'; } else btU.textContent = '📑 Uma seção por vez'; btU.setAttribute('aria-pressed', on ? 'true' : 'false'); btU.classList.toggle('on', on); };
    root._aplicarSec352 = aplicarSec;
    if (LS.get('docApp.umaSecao352', false)) root.classList.add('docapp-uma352');
    btU.onclick = () => { const on = root.classList.toggle('docapp-uma352'); LS.set('docApp.umaSecao352', on); aplicarSec(); if (on) mainEl.scrollTop = 0; };
    new MutationObserver(() => aplicarSec()).observe(mainEl, { childList: true });
    q.addEventListener('input', () => root.classList.toggle('docapp-buscando352', !!q.value.trim()));
    root.querySelector('.docapp-pdf352').onclick = async (e) => { const b = e.currentTarget; if (!window.PDF352) return; b.disabled = true; const t0 = b.textContent; b.textContent = '⏳ PDF…'; try { const so = root.classList.contains('docapp-uma352') && root.dataset.sec352 ? root.dataset.sec352.replace(/^docapp-a-/, '') : null; await PDF352.documentacao(so); } finally { b.disabled = false; b.textContent = t0; } };
    root.addEventListener('mousedown', (e) => { if (e.target === root) fechar(); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
    root.addEventListener('click', (e) => {
      const ir = e.target.closest('[data-docapp-ir]'); if (ir) { const alvo = root.querySelector('#' + ir.dataset.docappIr); { const ar = alvo && alvo.closest('.docapp-area'); if (ar && root._aplicarSec352) { root.dataset.sec352 = ar.id; root._aplicarSec352(); } } if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (ir.tagName === 'A') root.querySelector('.docapp-idx').classList.remove('aberto'); }
      const sumIdx = e.target.closest('.docapp-idx summary'); if (sumIdx) { root.querySelectorAll('.docapp-idx summary.ativo').forEach((x) => x.classList.remove('ativo')); sumIdx.classList.add('ativo'); }
      const mo = e.target.closest('[data-docapp-mostrar]'); if (mo) { const it = itens().find((x) => x.k === mo.dataset.docappMostrar); mostrarNaTela(it); }
      const ml = e.target.closest('[data-docapp-lista338]'); if (ml && window.DocAppLista338) { DocAppLista338.adicionarK(ml.dataset.docappLista338); ml.textContent = '✓ Na lista'; }
      const ap = e.target.closest('[data-docapp-apresentar]'); if (ap) { const k = ap.dataset.docappApresentar, it = itens().find((x) => x.k === k); configurarApresentacao({ area: it ? it.area : 'tudo', inicio: k }); }
    });
    setTimeout(() => q.focus(), 50);
  }
  function fechar() { if (_win) { _win.remove(); _win = null; } }
  /** destaca o elemento real por 3 s (fecha a documentação enquanto isso e reabre no mesmo item) */
  function mostrarNaTela(it) {
    if (!it) return; const el = elementoVivo(it);
    if (!el) { aviso('Este botão não está na tela agora (abra a tela dele — ' + areaInfo(it.area).titulo + ' — e tente de novo). O desenho dele está no cartão.'); return; }
    const q = _win && _win.querySelector('.docapp-q') ? _win.querySelector('.docapp-q').value : '';
    fechar(); el.scrollIntoView({ block: 'center', inline: 'center' });
    const spot = holofote(el);
    setTimeout(() => { spot.remove(); abrir({ busca: q, k: it.k }); }, 2600);
  }
  function holofote(el) {
    estilo(); const r = el.getBoundingClientRect(), s = document.createElement('div'); s.className = 'docapp-spot';
    Object.assign(s.style, { left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px' });
    document.body.appendChild(s); return s;
  }
  function aviso(m) { try { if (window.Utils && Utils.toast) { Utils.toast(m, { duration: 3200 }); return; } } catch (e) { /* ignora */ } alert(m); }

  // ═══════════════════════════════ ROTEIRO (prompt de IA) ═══════════════════════════════
  const ROTEIRO_KEY = 'docApp.roteiro', IA_KEY = 'docApp.ia';
  /** narração local, seguindo as mesmas regras do PROMPT */
  function narracaoLocal(it) {
    const A = areaInfo(it.area), DIC = DADOS().DICAS, frases = [];
    const onde = A.titulo + (it.grupo ? ', em "' + it.grupo + '"' + (it.sub ? ' › "' + it.sub + '"' : '') : '');
    const oque = { botao: 'o botão', checkbox: 'a opção liga/desliga', radio: 'a opção', select: 'a lista', number: 'o campo numérico', range: 'o controle deslizante', color: 'a escolha de cor', objeto: 'o objeto' }[it.tipo] || 'o item';
    frases.push('Este é ' + oque + ' "' + it.rotulo + '", que fica em ' + onde + '.');
    if (it.desc && norm(it.desc) !== norm(it.rotulo)) { let d = it.desc.replace(/\s+/g, ' ').trim(); if (d.length > 420) d = d.slice(0, 417).replace(/\s\S*$/, '') + '…'; frases.push(/[.!?…]$/.test(d) ? d : d + '.'); }
    if (it.opcoes && it.opcoes.length) frases.push((it.tipo === 'objeto' ? 'Os modelos incluem: ' : 'As opções são: ') + it.opcoes.slice(0, 4).join('; ') + (it.opcoes.length > 4 ? '; entre outras.' : '.'));
    if (it.valor && it.tipo !== 'radio') frases.push('Agora está: ' + it.valor + '.');
    const d0 = (it.dicas || []).map((id) => DIC.find((d) => d.id === id)).filter(Boolean)[0]; if (d0) frases.push('Dica: ' + d0.texto);
    return frases.join(' ');
  }
  const roteiro = () => LS.get(ROTEIRO_KEY, {});
  const narracao = (it, modo) => (modo !== 'local' && roteiro()[it.k]) || narracaoLocal(it);
  /** itens compactos para mandar à IA */
  function paraIA(lista) {
    const DIC = DADOS().DICAS;
    return lista.map((it) => { const o = { k: it.k, area: areaInfo(it.area).titulo, grupo: [it.grupo, it.sub].filter(Boolean).join(' › '), rotulo: it.rotulo, desc: (it.desc || '').slice(0, 600) }; if (it.opcoes && it.opcoes.length) o.opcoes = it.opcoes.slice(0, 12); const ds = (it.dicas || []).map((id) => { const d = DIC.find((x) => x.id === id); return d ? d.titulo + ': ' + d.texto : null; }).filter(Boolean); if (ds.length) o.dicas = ds; return o; });
  }
  function promptCompleto(lista) { return DADOS().PROMPT + '\n\nITENS (JSON):\n' + JSON.stringify(paraIA(lista)); }
  function lerRespostaIA(txt) {
    let s = String(txt || '').trim(); const m = s.match(/\{[\s\S]*\}/); if (m) s = m[0];
    const obj = JSON.parse(s); if (!obj || typeof obj !== 'object') throw new Error('resposta sem JSON');
    const r = roteiro(); let n = 0; Object.keys(obj).forEach((k) => { if (typeof obj[k] === 'string' && obj[k].trim()) { r[k] = obj[k].trim(); n++; } }); LS.set(ROTEIRO_KEY, r); return n;
  }
  /** endpoint compatível com /v1/chat/completions (OpenAI, LM Studio, Ollama com a API OpenAI, etc.) — em lotes de 30 itens */
  async function gerarComServico(lista, cfg, progresso) {
    let total = 0;
    for (let i = 0; i < lista.length; i += 30) {
      const lote = lista.slice(i, i + 30);
      const res = await fetch(cfg.url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, cfg.chave ? { Authorization: 'Bearer ' + cfg.chave } : {}),
        body: JSON.stringify({ model: cfg.modelo || 'gpt-4o-mini', temperature: 0.4, messages: [{ role: 'system', content: DADOS().PROMPT }, { role: 'user', content: 'ITENS (JSON):\n' + JSON.stringify(paraIA(lote)) }] }) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json(), txt = j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : (j.message && j.message.content) || '';
      total += lerRespostaIA(txt); if (progresso) progresso(Math.min(lista.length, i + 30), lista.length);
    }
    return total;
  }

  // ═══════════════════════════════ APRESENTAÇÃO ═══════════════════════════════
  function listaDaArea(area) { const l = itens(); return area && area !== 'tudo' ? l.filter((it) => it.area === area) : l; }
  function configurarApresentacao(opc) {
    estilo(); const o = opc || {}, ia = LS.get(IA_KEY, {}), nR = Object.keys(roteiro()).length;
    const areas = DADOS().AREAS.filter((A) => A.id !== 'inicio' && A.id !== 'dicas' && listaDaArea(A.id).length);
    const root = document.createElement('div'); root.className = 'docapp-root'; root.style.zIndex = 2147483100; root.style.alignItems = 'center';
    root.innerHTML = '<div class="docapp-win docapp-setup" style="height:auto;max-height:92vh;width:min(640px,96vw);border-radius:14px;overflow:auto;padding:14px">'
      + '<div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;flex:1">▶ Apresentação dos botões e opções</h3><button type="button" class="icon-btn sm" data-x>✕</button></div>'
      + '<label>O que apresentar</label><select data-area><option value="tudo">Tudo (' + itens().length + ' passos)</option>' + areas.map((A) => '<option value="' + A.id + '"' + (o.area === A.id ? ' selected' : '') + '>' + A.icone + ' ' + esc(A.titulo) + ' (' + listaDaArea(A.id).length + ')</option>').join('') + '</select>'
      + '<label><input type="checkbox" data-sotela> Só os que estão na tela agora (com holofote)</label>'
      + '<label title="IA: usa as narrações que uma IA escreveu e que ficaram guardadas neste aparelho (geradas pelo &quot;Copiar prompt + itens&quot; → colar a resposta, ou pelo &quot;Gerar com o serviço&quot;, logo abaixo); o passo sem narração guardada usa a local. Local: o app monta a narração na hora, com as mesmas regras do prompt (onde fica, o que faz, opções, valor atual e uma dica).">Roteiro (narração) <small style="opacity:.7">— passe o mouse para ver a diferença</small></label><select data-modo><option value="ia"' + (nR ? ' selected' : '') + '>Roteiro gerado por IA quando houver (' + nR + ' passos guardados), senão o local</option><option value="local"' + (nR ? '' : ' selected') + '>Roteiro local (as mesmas regras do prompt)</option></select>'
      + '<label><input type="checkbox" data-voz' + (LS.get('docApp.voz', true) ? ' checked' : '') + '> Narrar em voz alta (pt-BR)</label>'
      + '<label>Tempo mínimo por passo (s)</label><input type="text" data-tempo value="' + LS.get('docApp.tempo', 5) + '">'
      + '<div class="docapp-btns" style="margin:10px 0"><button type="button" class="btn" data-ir>▶ Começar</button></div>'
      + '<details style="margin-top:6px"><summary><b>🤖 Gerar o roteiro com IA</b></summary>'
      + '<p style="font-size:12.5px;opacity:.85">O prompt abaixo pede uma narração de 2 a 4 frases por botão/opção, citando opções e terminando com uma dica de uso. Use de um dos jeitos:</p>'
      + '<label>Prompt de IA</label><textarea readonly data-prompt>' + esc(DADOS().PROMPT) + '</textarea>'
      + '<div class="docapp-btns"><button type="button" class="btn sm" data-copiar>📋 Copiar prompt + itens da área escolhida</button></div>'
      + '<label>Resposta da IA (cole aqui o JSON {"chave": "narração"})</label><textarea data-resposta placeholder=\'{"mapa2d:tbm-gridsnap": "Este é o ímã..."}\'></textarea>'
      + '<div class="docapp-btns"><button type="button" class="btn sm" data-colar>📥 Guardar a resposta</button><button type="button" class="btn sm" data-limpar>🗑️ Apagar o roteiro guardado</button></div>'
      + '<label>Serviço de IA (opcional, API compatível com /v1/chat/completions — fica só neste aparelho)</label><input type="text" data-url placeholder="https://…/v1/chat/completions" value="' + esc(ia.url || '') + '">'
      + '<label>Modelo</label><input type="text" data-modelo placeholder="ex.: gpt-4o-mini, llama3.1" value="' + esc(ia.modelo || '') + '">'
      + '<label>Chave (se o serviço pedir)</label><input type="password" data-chave value="' + esc(ia.chave || '') + '">'
      + '<div class="docapp-btns"><button type="button" class="btn sm" data-gerar>🌐 Gerar com o serviço</button><span data-st style="font-size:12px;opacity:.8"></span></div></details></div>';
    document.body.appendChild(root);
    const q = (s) => root.querySelector('[' + s + ']'), st = q('data-st');
    q('data-x').onclick = () => root.remove();
    q('data-copiar').onclick = async () => { const txt = promptCompleto(listaDaArea(q('data-area').value)); try { await navigator.clipboard.writeText(txt); aviso('Prompt + ' + listaDaArea(q('data-area').value).length + ' itens copiados — cole numa IA e traga a resposta (JSON).'); } catch (e) { q('data-resposta').value = txt; aviso('Não consegui copiar automaticamente: o texto ficou no campo de resposta, copie de lá.'); } };
    q('data-colar').onclick = () => { try { const n = lerRespostaIA(q('data-resposta').value); aviso('Roteiro guardado: ' + n + ' passos.'); q('data-modo').value = 'ia'; } catch (e) { aviso('Não entendi a resposta (precisa ser um JSON {"chave": "texto"}): ' + e.message); } };
    q('data-limpar').onclick = () => { LS.set(ROTEIRO_KEY, {}); aviso('Roteiro de IA apagado — a apresentação usa o roteiro local.'); };
    q('data-gerar').onclick = async () => {
      const cfg = { url: q('data-url').value.trim(), modelo: q('data-modelo').value.trim(), chave: q('data-chave').value.trim() }; LS.set(IA_KEY, cfg);
      if (!cfg.url) { aviso('Informe a URL do serviço.'); return; }
      try { st.textContent = 'gerando…'; const n = await gerarComServico(listaDaArea(q('data-area').value), cfg, (a, b) => { st.textContent = a + ' / ' + b; }); st.textContent = '✓ ' + n + ' passos'; q('data-modo').value = 'ia'; }
      catch (e) { st.textContent = '✗ ' + e.message + ' (o navegador pode bloquear o serviço por CORS — use "Copiar prompt" e cole a resposta)'; }
    };
    q('data-ir').onclick = () => {
      const area = q('data-area').value, so = q('data-sotela').checked; let lista = listaDaArea(area); if (so) lista = lista.filter((it) => elementoVivo(it));
      if (!lista.length) { aviso('Nenhum passo para apresentar com essa escolha.'); return; }
      LS.set('docApp.voz', q('data-voz').checked); LS.set('docApp.tempo', Math.max(2, parseFloat(q('data-tempo').value) || 5));
      root.remove(); fechar();
      const i0 = o.inicio ? Math.max(0, lista.findIndex((it) => it.k === o.inicio)) : 0;
      apresentar(lista, { inicio: i0, modo: q('data-modo').value, voz: q('data-voz').checked, tempo: Math.max(2, parseFloat(q('data-tempo').value) || 5) });
    };
  }
  let _pres = null;
  function apresentar(lista, opc) {
    pararApresentacao(); estilo();
    const o = Object.assign({ inicio: 0, modo: 'ia', voz: true, tempo: 5 }, opc || {}), P = { i: o.inicio, tocando: true, timer: null, spot: null, ocultos: [] };
    const box = document.createElement('div'); box.className = 'docapp-pres';
    box.innerHTML = '<div class="cab"><b data-tit></b><span data-cont style="font-size:12px;opacity:.7"></span>'
      + '<button type="button" class="icon-btn sm pres-passo" data-ant title="Voltar UM passo (pausa a apresentação; ← no teclado)">⏮ 1</button><button type="button" class="icon-btn sm" data-play title="Pausar/continuar a apresentação automática (espaço)">⏸</button><button type="button" class="icon-btn sm pres-passo" data-prox title="Avançar UM passo (pausa a apresentação; → no teclado)">1 ⏭</button>'
      + '<button type="button" class="icon-btn sm" data-lista title="Escolher um passo na lista (com busca)">☰ passos</button>'
      + '<button type="button" class="icon-btn sm" data-doc title="Abrir este item na documentação">📖</button><button type="button" class="icon-btn sm" data-sair title="Sair (Esc)">✕</button></div>'
      + '<div class="pres-modo" data-modo-pres></div>'
      + '<div style="font-size:11.5px;opacity:.65" data-onde></div><div class="cent" data-cent></div><div class="narr" data-narr></div><div data-dicas></div>'
      /* [338ª] "Deve haver algum jeito para selecionar um passo dentre todos de modo rápido, pois tendo 222 passos, atualmente não tem como ir direto
       *  para um passo 180" — a barra de progresso virou um controle deslizante, com o número do passo para digitar e a lista com busca (☰ passos) */
      + '<div class="pres-ir"><input type="range" data-barra min="1" step="1" title="Arraste para ir a qualquer passo"><label>passo <input type="number" data-num min="1" title="Digite o número do passo e Enter"> / <span data-total></span></label></div>';
    document.body.appendChild(box); P.box = box; _pres = P;
    const q = (s) => box.querySelector('[' + s + ']');
    const falar = (txt, fim) => {
      if (!o.voz || !window.speechSynthesis) { fim(); return; }
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.05; const v = speechSynthesis.getVoices().find((x) => /^pt(-|_)BR/i.test(x.lang)); if (v) u.voice = v; u.onend = fim; u.onerror = fim; speechSynthesis.speak(u); } catch (e) { fim(); }
    };
    const restaurar = () => { P.ocultos.forEach(([el, d]) => { el.style.visibility = d; }); P.ocultos = []; if (P.spot) { P.spot.remove(); P.spot = null; } };
    const passo = () => {
      clearTimeout(P.timer); restaurar(); if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* ignora */ }
      if (P.i >= lista.length) { q('data-narr').textContent = 'Fim da apresentação. ✓'; q('data-cent').innerHTML = ''; q('data-dicas').innerHTML = ''; P.tocando = false; q('data-play').textContent = '▶'; return; }
      const it = lista[P.i], A = areaInfo(it.area), txt = narracao(it, o.modo), DIC = DADOS().DICAS;
      q('data-tit').textContent = it.rotulo; q('data-cont').textContent = (P.i + 1) + ' / ' + lista.length; q('data-onde').textContent = A.icone + ' ' + A.titulo + (it.grupo ? ' › ' + it.grupo : '') + (it.sub ? ' › ' + it.sub : '');
      q('data-narr').textContent = txt; { const b = q('data-barra'), n = q('data-num'); b.max = lista.length; b.value = P.i + 1; if (document.activeElement !== n) n.value = P.i + 1; n.max = lista.length; q('data-total').textContent = lista.length; }
      modoPres();
      q('data-dicas').innerHTML = (it.dicas || []).map((id) => DIC.find((d) => d.id === id)).filter(Boolean).slice(0, 2).map(dicaHtml).join('');
      /* elemento real na tela: esconde as janelas por cima dele e põe o holofote; senão, o render no centro */
      let el = elDe(it);
      if (el && el.closest('.docapp-root, .docapp-pres')) el = null;
      if (el) { const r0 = el.getBoundingClientRect(); if (!(r0.width > 1 && r0.height > 1)) el = null; }
      /* esconde as janelas que não contêm o elemento (com o elemento fora da tela, esconde todas: o render fica sozinho no centro) */
      const sheet = el ? el.closest('.modal-backdrop') : null;
      document.querySelectorAll('.modal-backdrop').forEach((m) => { if (m !== sheet && !m.closest('.docapp-root')) { P.ocultos.push([m, m.style.visibility]); m.style.visibility = 'hidden'; } });
      if (el) { el.scrollIntoView({ block: 'center', inline: 'nearest' }); P.spot = holofote(el); q('data-cent').innerHTML = ''; }
      /* [272ª] a caixa da narração nunca fica por cima do botão destacado (ex.: rodapé da grade do mapa 2D) */
      posicionarCaixa(box, el ? el.getBoundingClientRect() : null);
      if (!el) q('data-cent').innerHTML = '<div class="docapp-render" style="min-width:200px;max-width:100%">' + (it.render || '<button class="icon-btn" disabled>' + esc(it.rotulo) + '</button>') + '</div>';
      const t0 = Date.now(), minimo = Math.max(o.tempo * 1000, Math.min(20000, txt.length * 55));
      const avancar = () => { if (!P.tocando || _pres !== P) return; const falta = minimo - (Date.now() - t0); P.timer = setTimeout(() => { if (P.tocando && _pres === P) { P.i++; passo(); } }, Math.max(400, o.voz ? 700 : falta)); };
      if (P.tocando) { if (o.voz) falar(txt, avancar); else avancar(); }
    };
    /* [338ª] "Às vezes se deseja avançar apenas um passo. Deve ter destaque para isso." — ⏮ 1 / 1 ⏭ andam EXATAMENTE um passo e pausam a apresentação
     *  automática (a faixa amarela "passo a passo" diz isso); ▶ volta a avançar sozinho a partir dali */
    const modoPres = () => { const m = q('data-modo-pres'); if (!m) return; m.className = 'pres-modo' + (P.tocando ? '' : ' manual'); m.textContent = P.tocando ? '▶ avançando sozinho — ⏮ 1 / 1 ⏭ (ou ← →) andam um passo e pausam' : '⏸ passo a passo — ⏮ 1 / 1 ⏭ (ou ← →) andam exatamente um passo; ▶ volta a avançar sozinho'; q('data-play').textContent = P.tocando ? '⏸' : '▶'; box.classList.toggle('pres-manual', !P.tocando); };
    const pausar = () => { P.tocando = false; clearTimeout(P.timer); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } };
    const irPara = (i, manter) => { if (!manter) pausar(); P.i = Math.max(0, Math.min(lista.length - 1, i)); passo(); };
    q('data-ant').onclick = () => irPara(P.i - 1);
    q('data-prox').onclick = () => irPara(P.i + 1);
    q('data-play').onclick = () => { P.tocando = !P.tocando; if (P.tocando) passo(); else { pausar(); modoPres(); } };
    q('data-barra').addEventListener('input', (e) => { const n = +e.target.value; q('data-num').value = n; const it = lista[n - 1]; q('data-tit').textContent = it ? it.rotulo : ''; q('data-cont').textContent = n + ' / ' + lista.length; });
    q('data-barra').addEventListener('change', (e) => irPara(+e.target.value - 1, P.tocando));
    q('data-num').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const n = parseInt(e.target.value, 10); if (n >= 1) irPara(n - 1, P.tocando); } });
    q('data-num').addEventListener('change', (e) => { const n = parseInt(e.target.value, 10); if (n >= 1 && n - 1 !== P.i) irPara(n - 1, P.tocando); });
    q('data-lista').onclick = () => listaPassos(lista, P.i, (i) => irPara(i, P.tocando));
    q('data-sair').onclick = pararApresentacao;
    q('data-doc').onclick = () => { const it = lista[Math.min(P.i, lista.length - 1)]; pararApresentacao(); abrir({ k: it && it.k }); };
    P.tecla = (e) => { if (_pres !== P) return; if (e.target && e.target.closest && e.target.closest('.docapp-passos')) return; if (e.key === 'Escape') pararApresentacao(); else if (e.key === 'ArrowRight') q('data-prox').click(); else if (e.key === 'ArrowLeft') q('data-ant').click(); else if (e.key === ' ') { e.preventDefault(); q('data-play').click(); } };
    document.addEventListener('keydown', P.tecla, true);
    P.restaurar = restaurar; passo(); return P;
  }
  /** [338ª] lista de todos os passos, com busca (sem acento), para pular direto para um deles */
  function listaPassos(lista, atual, escolher) {
    const old = document.querySelector('.docapp-passos'); if (old) { old.remove(); return; }
    const w = document.createElement('div'); w.className = 'docapp-passos';
    w.innerHTML = '<div class="cab"><b>☰ Passos (' + lista.length + ')</b><input type="search" placeholder="buscar pelo nome, área ou grupo… ou o número" data-q><button type="button" class="icon-btn sm" data-x>✕</button></div><div class="lst" data-l></div>';
    document.body.appendChild(w);
    const desenhar = (qs) => {
      const t = norm(qs).trim(), num = /^\d+$/.test(t) ? +t : 0;
      const linhas = lista.map((it, i) => ({ it, i })).filter(({ it, i }) => !t || (num ? String(i + 1).startsWith(t) : norm(it.rotulo + ' ' + areaInfo(it.area).titulo + ' ' + (it.grupo || '') + ' ' + (it.sub || '')).indexOf(t) >= 0));
      w.querySelector('[data-l]').innerHTML = linhas.slice(0, 600).map(({ it, i }) => '<button type="button" data-i="' + i + '"' + (i === atual ? ' class="atual"' : '') + '><span class="n">' + (i + 1) + '</span><span class="r">' + esc(it.rotulo) + '</span><span class="o">' + esc(areaInfo(it.area).titulo + (it.grupo ? ' › ' + it.grupo : '')) + '</span></button>').join('') + (linhas.length > 600 ? '<div class="o" style="padding:6px">… mais ' + (linhas.length - 600) + ' — refine a busca</div>' : '') + (linhas.length ? '' : '<div class="o" style="padding:6px">Nenhum passo encontrado.</div>');
    };
    desenhar('');
    const qi = w.querySelector('[data-q]'); qi.addEventListener('input', () => desenhar(qi.value)); qi.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') w.remove(); if (e.key === 'Enter') { const b = w.querySelector('[data-i]'); if (b) b.click(); } });
    w.querySelector('[data-x]').onclick = () => w.remove();
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { w.remove(); escolher(+b.dataset.i); } });
    setTimeout(() => { qi.focus(); const a = w.querySelector('.atual'); if (a) a.scrollIntoView({ block: 'center' }); }, 30);
  }
  /** [272ª] coloca a caixa da apresentação onde ela NÃO cobre o retângulo r do elemento destacado: embaixo (padrão), em cima,
   *  à direita ou à esquerda — a primeira posição livre; sem nenhuma livre, no lado com mais espaço, encolhendo a narração. */
  function posicionarCaixa(box, r) {
    const st = box.style, narr = box.querySelector('[data-narr]');
    st.left = '50%'; st.right = 'auto'; st.top = 'auto'; st.bottom = '16px'; st.transform = 'translateX(-50%)'; st.width = ''; if (narr) narr.style.maxHeight = '';
    if (!r) return;
    const vw = window.innerWidth, vh = window.innerHeight, m = 12, R = { l: r.left - 10, t: r.top - 10, r: r.right + 10, b: r.bottom + 10 };
    const cruza = (b) => !(b.r <= R.l || b.l >= R.r || b.b <= R.t || b.t >= R.b);
    const bw = () => box.offsetWidth, bh = () => box.offsetHeight;
    const emBaixo = () => { const w = bw(), h = bh(); return { l: (vw - w) / 2, r: (vw + w) / 2, t: vh - 16 - h, b: vh - 16 }; };
    if (!cruza(emBaixo())) return;
    const tenta = [
      () => { st.top = '16px'; st.bottom = 'auto'; const w = bw(), h = bh(); return { l: (vw - w) / 2, r: (vw + w) / 2, t: 16, b: 16 + h }; },
      () => { const w = Math.min(420, vw - R.r - 2 * m); if (w < 260) return null; st.transform = 'none'; st.left = (R.r + m) + 'px'; st.width = w + 'px'; st.top = '16px'; st.bottom = 'auto'; return { l: R.r + m, r: R.r + m + w, t: 16, b: 16 + bh() }; },
      () => { const w = Math.min(420, R.l - 2 * m); if (w < 260) return null; st.transform = 'none'; st.left = m + 'px'; st.width = w + 'px'; st.top = '16px'; st.bottom = 'auto'; return { l: m, r: m + w, t: 16, b: 16 + bh() }; }
    ];
    for (const f of tenta) { st.left = '50%'; st.transform = 'translateX(-50%)'; st.width = ''; const b = f(); if (b && !cruza(b)) return; }
    /* nenhuma livre: no espaço maior (acima ou abaixo do elemento), com a narração mais curta */
    st.left = '50%'; st.transform = 'translateX(-50%)'; st.width = '';
    const cima = R.t - 16, baixo = vh - R.b - 16, espaco = Math.max(120, Math.max(cima, baixo) - 8);
    if (cima >= baixo) { st.top = '16px'; st.bottom = 'auto'; } else { st.top = 'auto'; st.bottom = '16px'; }
    if (narr) { const resto = bh() - narr.offsetHeight; narr.style.maxHeight = Math.max(40, espaco - resto) + 'px'; }
  }
  function pararApresentacao() {
    const P = _pres; if (!P) return; _pres = null; clearTimeout(P.timer); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignora */ }
    if (P.restaurar) P.restaurar(); if (P.box) P.box.remove(); document.removeEventListener('keydown', P.tecla, true);
  }

  // ═══════════════════════════════ ENTRADA NAS CONFIGURAÇÕES 2D ═══════════════════════════════
  function secaoConfig() {
    const n = _cache ? _cache.length : ((window.DOC_APP_INVENTARIO && DOC_APP_INVENTARIO.itens) || []).length;   /* [287ª] sem varrer a tela ao abrir as Configurações (deixava lento) */
    return '<div class="mapconfig-section" id="mc-sec-docapp"><h4 title="Explicação de cada botão e opção do app, com o desenho do botão, índice, busca, dicas de uso e uma apresentação passo a passo">📖 Documentação do app</h4>'
      + '<p class="d" style="font-size:12px;color:var(--text-dim);margin:2px 0 6px">' + n + ' botões e opções documentados (com o desenho de cada um), índice, busca e ' + DADOS().DICAS.length + ' dicas de uso. A apresentação passa por cada botão destacando-o na tela, com narração (roteiro por prompt de IA).</p>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" id="mc-docapp-abrir">📖 Abrir a documentação</button><button type="button" class="btn sm" id="mc-docapp-apresentar">▶ Apresentação</button><button type="button" class="btn sm" id="mc-docapp-dicas">💡 Dicas de uso</button><button type="button" class="btn sm" id="mc-docapp-lista338" title="Lista personalizada: escolha botões e partes do app (apontando na tela ou pela documentação) e tenha só a explicação deles, para ler, apresentar ou exportar">📌 Lista personalizada</button><button type="button" class="btn sm" id="mc-docapp-janelas287" title="As janelas de propriedades desenhadas (parede, porta, janela, objetos) e a explicação de cada campo">🪟 Janela de propriedades</button></div></div>';
  }
  /* [338ª] "Por algum motivo, logo que se acessa as 'configurações 2D', o botão '📖 Documentação do app' aparece só depois, enquanto os demais
   *  botões de cabeçalho já estão ali." — a seção só entrava depois de MapConfig.open terminar (leituras do banco) e o botão de atalho dela
   *  esperava a varredura de 0,6 s. Agora a seção entra assim que a folha aparece (observador) e o atalho é pedido na mesma hora. */
  function inserirSecao(sh) {
    if (!sh || sh.querySelector('#mc-sec-docapp')) return;
    const ref = sh.querySelector('#mc-sec-geral') || sh.querySelector('.mapconfig-section'), tmp = document.createElement('div'); tmp.innerHTML = secaoConfig(); const sec = tmp.firstElementChild;
    if (ref) ref.parentNode.insertBefore(sec, ref); else sh.appendChild(sec);
    sec.querySelector('#mc-docapp-abrir').onclick = () => abrir();
    sec.querySelector('#mc-docapp-apresentar').onclick = () => configurarApresentacao({ area: 'config2d' });
    /* [338ª] "Ao clicar no botão 'Dicas de uso', deve ir direto para a seção 'Dicas de uso' da documentação. Atualmente está indo para a mesma
     *  parte que os demais botões. A mesma coisa para o botão '🪟 Janela de propriedades'." — os dois abrem já no lugar certo (abrir({ ir }) espera a
     *  lista ser desenhada e rola até a seção, com o item do índice marcado) */
    sec.querySelector('#mc-docapp-janelas287').onclick = () => abrir({ area: 'paineis', ir: 'paineis' });
    sec.querySelector('#mc-docapp-dicas').onclick = () => abrir({ ir: 'dicas' });
    sec.querySelector('#mc-docapp-lista338').onclick = () => { if (window.DocAppLista338) DocAppLista338.abrir(); };
    try { const md = sh.closest('.modal-backdrop') || sh.parentElement; if (md && md._mcTocCompletar) md._mcTocCompletar(); } catch (e) { /* ignora */ }
  }
  function ganchoConfig() {
    const MC = window.MapConfig; if (!MC || !MC.open || MC._docApp267) return !!(MC && MC._docApp267); MC._docApp267 = true;
    const o0 = MC.open;
    MC.open = async function (map, opts) {
      let obs = null;
      if (opts && opts.context === '2d') { obs = new MutationObserver(() => { const ss = document.querySelectorAll('.mapconfig-sheet--2d'); const sh = ss[ss.length - 1]; if (sh) inserirSecao(sh); }); obs.observe(document.body, { childList: true, subtree: true }); }
      let r; try { r = await o0.apply(this, arguments); } finally { if (obs) obs.disconnect(); }
      try { if (opts && opts.context === '2d') { const sheets = document.querySelectorAll('.mapconfig-sheet--2d'); inserirSecao(sheets[sheets.length - 1]); } } catch (e) { console.warn('[DocApp] seção nas Configurações 2D', e); }
      return r;
    };
    return true;
  }
  if (!ganchoConfig()) { document.addEventListener('DOMContentLoaded', ganchoConfig); const t = setInterval(() => { if (ganchoConfig()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  window.DocApp = { elDe, elementoVivo, renderDe, itemHtml, areaInfo, dicaHtml, narracao: (it, m) => narracao(it, m), abrir, fechar, itens, colher, colherAoVivo, classe2D, classe3D, grupo3D, itensObjetos, dicasDe, narracaoLocal, promptCompleto, lerRespostaIA, gerarComServico, apresentar, configurarApresentacao, pararApresentacao, mostrarNaTela };
})();
