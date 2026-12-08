/* ============================================================================================================================================
 * js/dispositivos-3d.js — [349ª rodada] "🖧 DISPOSITIVOS" DO PRÓPRIO "VER EM 3D": lista flutuante, ir até, destaque e ficha (window.Dispositivos3D349)
 *
 * Pedido literal: "O botão 'Dispositivos' (no botão lateral direito, no botão vertical 'Ferramentas') deve ser do 'Ver em 3D', ou seja, deve
 * exibir uma janela flutuante com a lista de dispositivos que tem no cenário. Deve funcionar em conjunto, por exemplo, com o 'Planta' (que
 * gera a vista top-down), clicando em um dispositivo na lista, vai direto para ele no cenário e o destaca, mesmo com zoom afastado. Não
 * redirecionar para o 'Modo simples', na aba dispositivos. Deve ser um modo próprio do 'Ver em 3D' mesmo." e "tanto a aba 'Dispositivos'
 * quanto a aba 'Mapa' devem ser implementados para funcionarem no 'Ver em 3D' independente do 'Modo simples', mas usando os mesmos dados".
 *
 * Causa: o botão abria o Modo simples (outro desenho, em caixas) na aba Dispositivos; no 3D completo não havia lista.
 *
 * O que faz: janela "🖧 Dispositivos" por cima do 3D completo, com os MESMOS dados do Modo simples e da extensão:
 *   • a lista = os equipamentos postos no mapa (PCs, impressoras, racks… reconhecidos por MapaSimples342) + o inventário guardado no mapa
 *     (map.inventarioRede344); busca sem acento (nome, IP, MAC, patrimônio, sala), filtro por tipo;
 *   • clicar num item: vai até ele — na Planta, centra a vista nele (troca de andar se preciso); andando, leva a câmera para perto,
 *     olhando para ele — e põe uma MARCA de tamanho fixo na tela (alfinete pulsando com o nome), visível mesmo de muito longe;
 *   • ficha com os campos definidos em "🧾 Campos dos dispositivos" (invólucros, rótulos, listas): Editar, Mover / Pôr no mapa (clique no
 *     cenário), Excluir, e "＋ Novo" (clique no cenário onde ele fica). Tudo é gravado no mapa, no mesmo formato.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Dispositivos3D349) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const V3 = () => window.View3D, INV = () => window.InventarioRede342, F = () => window.Ferr344;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICONE = { pc: '🖥️', notebook: '💻', monitor: '🖵', impressora: '🖨️', projetor: '📽️', rack: '🗄️', switch: '🔀', roteador: '📶', servidor: '🗃️', nobreak: '🔋', telefone: '☎️', camera: '📷', teclado: '⌨️', mouse: '🖱️', outro: '📦' };
  const icone = (t) => ICONE[t] || '📦';
  let J = null, S = { lista: [], sel: null, editando: false, pegando: null, busca: '', tipo: '', todos: false };

  function mapa() { const v = V3(); return (v && v._map) || null; }
  function carregar() {
    const m = mapa(), I = INV(); if (!m || !I) { S.lista = []; return; }
    try { I.definirCampos(cfg().camposDispositivo344 || null); } catch (e) { /* ignora */ }
    const porId = {}, lista = [];
    (Array.isArray(m.inventarioRede344) ? m.inventarioRede344 : []).forEach((d0) => { if (!d0 || porId[d0.id]) return; const d = I.normalizar(d0); porId[d.id] = d; lista.push(d); });
    let doMapa = []; try { const MS = window.MapaSimples342; if (MS) doMapa = MS.gerar(m, { modo: 'extremo', itens: window.__itensMapaSimples342 || undefined }).dispositivos || []; } catch (e) { console.warn('[Dispositivos3D349] mapa simples', e); }
    doMapa.forEach((d0) => {   /* mesmo id: o lugar e a rede vêm do mapa; o que foi preenchido aqui fica (igual ao Modo simples) */
      const d = I.normalizar(d0), a = porId[d.id];
      if (a) { ['x', 'y', 'z', 'ang', 'l', 'p', 'a', 'predio', 'andar'].forEach((k) => { if (d[k] != null) a[k] = d[k]; }); if (d.rede) a.rede = Object.assign({}, a.rede || {}, d.rede); a._doMapa = true; }
      else { d._doMapa = true; lista.push(d); porId[d.id] = d; }
    });
    S.lista = lista; if (S.sel) S.sel = porId[S.sel.id] || null;
  }
  let tGrava = null;
  function gravar() {
    const m = mapa(); if (!m) return;
    m.inventarioRede344 = S.lista.map((d) => { const c = JSON.parse(JSON.stringify(d)); delete c._doMapa; delete c._novo; return c; });
    clearTimeout(tGrava); tGrava = setTimeout(() => { const v = V3(); try { if (v && typeof v._saveMap === 'function') v._saveMap('🖧 Dispositivos'); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[Dispositivos3D349] gravar', e); } }, 400);
  }
  const resumo = (d) => { const r = d.rede || {}, I = INV(); return [I.ROTULO[d.tipo] || d.tipo, r.ip, d.patrimonio ? 'pat. ' + d.patrimonio : '', [d.predio, d.andar, d.sala].filter(Boolean).join(' / ')].filter(Boolean).join(' · '); };
  function filtrada() { const I = INV(); let l = S.busca ? I.buscar(S.lista, S.busca) : S.lista.slice(); if (l.length && l[0] && l[0].d) l = l.map((x) => x.d); if (S.tipo) l = l.filter((d) => d.tipo === S.tipo); return l; }

  /* ── ir até e destacar ── */
  function marcar() {
    const M = window.Marcas3D349; if (!M) return;
    [...M._marcas.keys()].forEach((k) => { if (k.indexOf('disp349:') === 0) M.tirar(k); });
    if (!J) { M.tirar('disp349'); return; }
    if (S.todos) S.lista.filter((d) => isFinite(d.x) && d !== S.sel).slice(0, 300).forEach((d) => M.por('disp349:' + d.id, { x: d.x, y: (d.y || 0) + (d.a || 0.4), z: d.z, icone: icone(d.tipo), pulsar: false }));
    const d = S.sel; if (d && isFinite(d.x)) M.por('disp349', { x: d.x, y: (d.y || 0) + (d.a || 0.4), z: d.z, icone: icone(d.tipo), rotulo: d.nome || INV().ROTULO[d.tipo] }); else M.tirar('disp349');
  }
  function irAte(d) {
    const v = V3(), c = v && v._camera; if (!d || !c) return;
    if (!isFinite(d.x) || !isFinite(d.z)) { F().toast('"' + (d.nome || 'Dispositivo') + '" ainda não tem lugar no mapa — use "Pôr no mapa".', 'warn'); return; }
    const P = window.Planta3D347, PJ = window.PlantaJanela349;
    if (P && P.ativa && PJ) PJ.irPara(d.x, d.y || 0, d.z, { aproximar: 30 });
    else {   /* andando/voando: chega perto, pelo lado de onde a câmera vem, olhando para ele */
      let dx = d.x - c.x, dz = d.z - c.z, n = Math.hypot(dx, dz); if (n < 0.01) { dx = 0; dz = 1; n = 1; } dx /= n; dz /= n;
      const altP = +(v._map && v._map.alturaPiso) || 2.8, olho = v.EYE_HEIGHT || 1.6, alvoY = (d.y || 0) + (d.a || 0.4) / 2;
      let chao = 0; try { const PJn = PJ && PJ.niveis && PJ.niveis(); if (PJn && PJn.length) PJn.forEach((nv) => { if ((d.y || 0) >= nv.base - 0.3) chao = nv.base; }); else chao = Math.max(0, Math.floor(((d.y || 0) + 0.3) / altP)) * altP; } catch (e) { chao = 0; }
      c.x = d.x - dx * 1.9; c.z = d.z - dz * 1.9; c.y = chao + olho; c.yaw = Math.atan2(-dx, dz); c.pitch = Math.max(-0.2, Math.min(1.2, Math.atan2(c.y - alvoY, 1.9)));
      try { const E = v._engine; E._needsRender = true; E.requestRender && E.requestRender(); } catch (e) { /* ignora */ }
    }
  }
  function selecionar(d, ir) { S.sel = d; S.editando = false; marcar(); desenhar(); if (d && ir) irAte(d); }

  /* ── pegar um ponto do cenário (＋ Novo / Mover) ── */
  function pontoDoClique(px, py) {
    const v = V3(), E = v._engine, T = E.THREE || window.THREE, cv = (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer.domElement), q = cv.getBoundingClientRect(), cam = E.camera3 || E.camera;
    const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((px - q.left) / q.width * 2 - 1, -((py - q.top) / q.height * 2 - 1)), cam);
    const corte = (E.renderer.clippingPlanes && E.renderer.clippingPlanes[0]) ? E.renderer.clippingPlanes[0].constant : Infinity, nrm = new T.Vector3();
    let hits = []; try { hits = rc.intersectObjects([E._group], true); } catch (e) { hits = []; }
    for (const h of hits) { if (!h.face || h.point.y > corte || h.object.isLine || h.object.isSprite) continue; nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (nrm.y > 0.5) return { x: h.point.x, y: h.point.y, z: h.point.z }; }   /* a 1ª face virada para cima (mesa, piso) */
    const o = rc.ray.origin, dd = rc.ray.direction; if (Math.abs(dd.y) < 1e-6) return null; const t = -o.y / dd.y; return t > 0 ? { x: o.x + dd.x * t, y: 0, z: o.z + dd.z * t } : null;
  }
  document.addEventListener('mousedown', (e) => {
    if (!S.pegando || !J) return; const v = V3(), E = v && v._engine, cv = E && (E.canvas || E.renderer.domElement); if (!cv || e.target !== cv || e.button !== 0) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const p = pontoDoClique(e.clientX, e.clientY), quem = S.pegando; S.pegando = null; if (!p) { desenhar(); return; }
    const r3 = (n) => Math.round(n * 1000) / 1000, I = INV();
    if (quem === 'novo') { const d = I.normalizar({ tipo: S.tipo || 'pc', nome: '', x: r3(p.x), y: r3(p.y), z: r3(p.z), ang: 0 }); d.nome = ''; d._novo = true; S.lista.push(d); S.sel = d; S.editando = true; }
    else { quem.x = r3(p.x); quem.y = r3(p.y); quem.z = r3(p.z); gravar(); }
    marcar(); desenhar();
  }, true);
  function pegar(quem) { S.pegando = quem; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } desenhar(); }

  /* ── a janela ── */
  function ficha(d) {
    const I = INV(); let h = '<div class="d349-ficha"><div class="jLinha" style="justify-content:space-between"><b>' + icone(d.tipo) + ' ' + esc(d.nome || '(sem nome)') + '</b><button type="button" class="icon-btn sm" data-a="fecha-ficha" title="Fechar a ficha">✕</button></div>';
    if (S.editando) {
      const GI = I.GRUPOS_INFO || [{ id: 'geral', nome: 'Identificação' }], fs = {}; GI.forEach((g) => { fs[g.id] = ''; });
      I.CAMPOS.forEach((c) => {
        const val = I.ler(d, c[0]), g = fs[c[2]] != null ? c[2] : GI[0].id, nm = 'name="' + esc(c[0]) + '"'; let campo;
        if (c[0] === 'tipo') campo = '<select ' + nm + '>' + I.TIPOS.map((t) => '<option value="' + esc(t) + '"' + (t === d.tipo ? ' selected' : '') + '>' + esc(I.ROTULO[t] || t) + '</option>').join('') + '</select>';
        else if (I.LISTAS && I.LISTAS[c[0]]) campo = '<select ' + nm + '><option value="">—</option>' + I.LISTAS[c[0]].map((op) => '<option' + (op === val ? ' selected' : '') + '>' + esc(op) + '</option>').join('') + '</select>';
        else if (c[0] === 'rede.dhcp') { fs[g] += '<label class="d349-ck"><input type="checkbox" ' + nm + (val ? ' checked' : '') + '> ' + esc(c[1]) + '</label>'; return; }
        else if (c[0] === 'obs') campo = '<textarea ' + nm + ' rows="2">' + esc(val || '') + '</textarea>';
        else campo = '<input type="text" ' + nm + ' value="' + esc(val == null ? '' : val) + '" autocomplete="off"' + (c[0] === 'rede.mascara' ? ' placeholder="255.255.255.0 ou /24"' : c[0] === 'rede.mac' ? ' placeholder="AA:BB:CC:DD:EE:FF"' : '') + '>';
        fs[g] += '<label class="d349-c"><span>' + esc(c[1]) + '</span>' + campo + '</label>';
      });
      h += '<form class="d349-form">' + GI.map((g) => (fs[g.id] ? '<fieldset><legend>' + esc(g.nome) + '</legend>' + fs[g.id] + '</fieldset>' : '')).join('') + '<div class="d349-erro" style="color:#fca5a5"></div><div class="jLinha"><button type="submit" class="btn sm">Salvar</button><button type="button" class="btn secondary sm" data-a="cancela">Cancelar</button></div></form>';
    } else {
      h += '<div class="jDica">' + esc(resumo(d)) + '</div><dl class="d349-dl">';
      I.CAMPOS.forEach((c) => { if (['nome', 'tipo', 'predio', 'andar', 'sala'].indexOf(c[0]) >= 0) return; const val = I.ler(d, c[0]); if (val == null || val === '' || val === false) return; h += '<dt>' + esc(c[1]) + '</dt><dd>' + esc(val === true ? 'sim' : val) + '</dd>'; });
      const cidr = I.redeDoIp((d.rede || {}).ip, (d.rede || {}).mascara); if (cidr) h += '<dt>Rede</dt><dd>' + esc(cidr) + '</dd>';
      if (!isFinite(d.x)) h += '<dt>Mapa</dt><dd>ainda sem lugar — use "Pôr no mapa"</dd>';
      h += '</dl>' + I.avisos(S.lista).filter((a) => a.id === d.id).map((a) => '<div style="color:#fca5a5">⚠ ' + esc(a.texto) + '</div>').join('')
        + '<div class="jLinha">' + (isFinite(d.x) ? '<button type="button" class="btn sm" data-a="ir">Ir até</button>' : '') + '<button type="button" class="btn secondary sm" data-a="editar">Editar</button><button type="button" class="btn secondary sm" data-a="mover" title="Depois clique no cenário, no lugar do dispositivo">' + (S.pegando === d ? '👆 clique no cenário…' : isFinite(d.x) ? 'Mover' : 'Pôr no mapa') + '</button><button type="button" class="btn secondary sm" data-a="excluir" style="color:#fca5a5">Excluir</button></div>';
    }
    return h + '</div>';
  }
  function desenhar() {
    if (!J || !J.el.isConnected) return; const I = INV(), l = filtrada(), foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.i === 'busca';
    J.corpo.innerHTML = '<div class="d349-topo"><input type="search" data-i="busca" placeholder="Buscar: nome, IP, MAC, patrimônio, sala…" value="' + esc(S.busca) + '" autocomplete="off">'
      + '<div class="jLinha"><select data-i="tipo" title="Filtrar por tipo (e o tipo do ＋ Novo)"><option value="">todos os tipos</option>' + I.TIPOS.map((t) => '<option value="' + esc(t) + '"' + (t === S.tipo ? ' selected' : '') + '>' + esc(I.ROTULO[t] || t) + '</option>').join('') + '</select>'
      + '<button type="button" class="btn sm" data-a="novo" title="Depois clique no cenário onde o dispositivo fica">' + (S.pegando === 'novo' ? '👆 clique no cenário…' : '＋ Novo') + '</button><label title="Põe um alfinete em cada dispositivo com lugar no mapa"><input type="checkbox" data-i="todos"' + (S.todos ? ' checked' : '') + '> marcar todos</label><button type="button" class="btn secondary sm" data-a="exportar" title="Baixa o inventário (inventario-rede.json) — é o arquivo que a extensão Requisitar serviços aceita em ⚙ › Importar inventário… e a extensão do Znuny em Dados › Importar">⬇️ Exportar inventário</button></div>'
      + '<div class="jDica">' + l.length + ' de ' + S.lista.length + ' dispositivo(s)' + (S.lista.length ? '' : ' — ponha PCs, impressoras, racks… no mapa ou use ＋ Novo') + '</div></div>'
      + '<ul class="d349-lista">' + l.slice(0, 400).map((d) => '<li data-id="' + esc(d.id) + '"' + (S.sel && S.sel.id === d.id ? ' class="sel"' : '') + '><span class="ic">' + icone(d.tipo) + '</span><span class="tx"><b>' + esc(d.nome || '(sem nome)') + '</b><small>' + esc(resumo(d)) + '</small></span>' + (isFinite(d.x) ? '' : '<span class="jDica" title="Sem lugar no mapa">sem lugar</span>') + '</li>').join('') + '</ul>'
      + (S.sel ? '<div class="d350-div" title="Arraste para mudar a altura da lista e da ficha (duplo clique: meio a meio)"><span></span></div>' + ficha(S.sel) : '');
    if (foco) { const b = J.corpo.querySelector('[data-i="busca"]'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
    if (S._aplicarH) S._aplicarH();
  }
  function estilo() {
    if (document.getElementById('d349-css')) return; const s = document.createElement('style'); s.id = 'd349-css';
    s.textContent = '.disp349 .jCorpo{display:flex;flex-direction:column;gap:6px;padding:8px 10px}.disp349 [data-i=busca]{width:100%;box-sizing:border-box;background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:5px 8px;font:inherit}'
      + '.d349-lista{list-style:none;margin:0;padding:0;flex:1 1 auto;min-height:60px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px}.d349-lista li{display:flex;gap:8px;align-items:center;padding:5px 8px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.06)}.d349-lista li:hover{background:rgba(59,130,246,.18)}.d349-lista li.sel{background:rgba(250,204,21,.2)}'
      + '.d349-lista .tx{display:flex;flex-direction:column;min-width:0;flex:1}.d349-lista small{opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.d349-lista .ic{font-size:17px}'
      + '.d349-ficha{border:1px solid var(--border,#3a4250);border-radius:6px;padding:6px 8px;flex:1 1 auto;min-height:80px;overflow:auto}.disp349 .jCorpo{flex:1;min-height:0;overflow:hidden}.disp349.d350-com .d349-lista{flex:0 0 var(--hl,40%)}.d350-div{flex:0 0 10px;cursor:row-resize;display:flex;align-items:center;justify-content:center;touch-action:none;margin:-2px 0}.d350-div span{width:46px;height:4px;border-radius:3px;background:rgba(255,255,255,.28)}.d350-div:hover span,.d350-div.ativo span{background:var(--accent,#4f8cff)}.d349-dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:4px 0}.d349-dl dt{opacity:.7}.d349-dl dd{margin:0;word-break:break-word}'
      + '.d349-form fieldset{border:1px solid var(--border,#3a4250);border-radius:6px;margin:6px 0;padding:4px 8px 8px}.d349-form legend{font-size:11px;text-transform:uppercase;opacity:.75;padding:0 4px}.d349-c{display:grid;grid-template-columns:120px 1fr;gap:6px;align-items:center;margin-top:4px}.d349-c input,.d349-c select,.d349-c textarea{width:100%;box-sizing:border-box;background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:3px 6px;font:inherit}.d349-ck{display:block;margin-top:4px}';
    document.head.appendChild(s);
  }
  function abrir() {
    const f = F(); if (!f || !f.janela) return false;
    if (!mapa()) { f.toast('Abra um mapa primeiro.', 'warn'); return false; }
    if (!INV()) { f.toast('A lista de campos não carregou (extensoes/extensao-znuny/js/inventario-rede.js).', 'warn'); return false; }
    if (J && J.el.isConnected) { carregar(); desenhar(); return true; }
    estilo(); carregar();
    J = f.janela({ classe: 'disp349', titulo: '🖧 Dispositivos', sub: 'do cenário', largura: 360, aoFechar: () => { J = null; S.pegando = null; marcar(); } });
    J.el.style.left = '14px'; J.el.style.top = '92px'; J.el.style.transform = 'none'; J.el.style.maxHeight = 'calc(100vh - 150px)'; J.el.style.height = 'min(640px, calc(100vh - 150px))'; J.rod.remove();
    /* [350ª] "ao clicar em um dispositivo, o contêiner que aparece em baixo fica com uma altura muito pequena. Deve ser possível ter uma barra
     * horizontal arrastável entre os dois contêiners [...] de modo a redimensionar as alturas" — divisor arrastável (mouse e toque); a altura
     * da lista fica guardada neste navegador. */
    let hl = 0; try { hl = +localStorage.getItem('disp350.hl') || 0; } catch (e) { hl = 0; }
    const aplicarH = () => { const lista = J && J.corpo.querySelector('.d349-lista'); J.el.classList.toggle('d350-com', !!S.sel); if (lista && hl > 0) J.el.style.setProperty('--hl', hl + 'px'); };
    J.corpo.addEventListener('pointerdown', (e) => {
      const dv = e.target.closest('.d350-div'); if (!dv) return; e.preventDefault(); const lista = J.corpo.querySelector('.d349-lista'); if (!lista) return;
      const y0 = e.clientY, h0 = lista.getBoundingClientRect().height, max = J.corpo.getBoundingClientRect().height - 140; dv.classList.add('ativo'); dv.setPointerCapture(e.pointerId);
      const mv = (ev) => { hl = Math.round(Math.max(60, Math.min(max, h0 + ev.clientY - y0))); aplicarH(); };
      const up = () => { dv.classList.remove('ativo'); dv.removeEventListener('pointermove', mv); dv.removeEventListener('pointerup', up); dv.removeEventListener('pointercancel', up); try { localStorage.setItem('disp350.hl', String(hl)); } catch (er) { /* ignora */ } };
      dv.addEventListener('pointermove', mv); dv.addEventListener('pointerup', up); dv.addEventListener('pointercancel', up);
    });
    J.corpo.addEventListener('dblclick', (e) => { if (!e.target.closest('.d350-div')) return; hl = Math.round((J.corpo.getBoundingClientRect().height - 120) / 2); aplicarH(); try { localStorage.setItem('disp350.hl', String(hl)); } catch (er) { /* ignora */ } });
    S._aplicarH = aplicarH;
    J.corpo.addEventListener('input', (e) => { const i = e.target; if (i.dataset.i === 'busca') { S.busca = i.value; desenhar(); } });
    J.corpo.addEventListener('change', (e) => { const i = e.target; if (i.dataset.i === 'tipo') { S.tipo = i.value; desenhar(); } else if (i.dataset.i === 'todos') { S.todos = i.checked; marcar(); } else if (S.editando && S.sel && (i.name === 'tipo' || (INV().LISTAS && INV().LISTAS[i.name]))) { INV().por(S.sel, i.name, i.value); marcar(); } });
    J.corpo.addEventListener('click', (e) => {
      const li = e.target.closest('.d349-lista li'); if (li) { const d = S.lista.find((x) => x.id === li.dataset.id); if (d) selecionar(d, true); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, d = S.sel;
      if (a === 'exportar') { const I = INV(), txt = I.paraJSON(S.lista.map((d) => { const c = JSON.parse(JSON.stringify(d)); delete c._doMapa; delete c._novo; return c; })), aa = document.createElement('a'); aa.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); aa.download = 'inventario-rede.json'; document.body.appendChild(aa); aa.click(); setTimeout(() => { URL.revokeObjectURL(aa.href); aa.remove(); }, 2000); return; }
      if (a === 'novo') pegar(S.pegando === 'novo' ? null : 'novo');
      else if (a === 'fecha-ficha') selecionar(null);
      else if (!d) return;
      else if (a === 'ir') irAte(d);
      else if (a === 'editar') { S.editando = true; desenhar(); }
      else if (a === 'mover') pegar(S.pegando === d ? null : d);
      else if (a === 'cancela') { S.editando = false; if (d._novo) { S.lista = S.lista.filter((x) => x !== d); S.sel = null; marcar(); } desenhar(); }
      else if (a === 'excluir') { if (!window.confirm('Excluir "' + (d.nome || 'dispositivo') + '" do inventário?' + (d._doMapa ? '\n(O objeto continua no mapa e volta para a lista ao reabrir.)' : ''))) return; S.lista = S.lista.filter((x) => x !== d); S.sel = null; gravar(); marcar(); desenhar(); }
    });
    J.corpo.addEventListener('submit', (e) => {
      e.preventDefault(); const fm = e.target, d = S.sel, I = INV(); if (!d) return;
      const c = JSON.parse(JSON.stringify(d)); delete c._novo;
      I.CAMPOS.forEach((cp) => { const el = fm.elements[cp[0]]; if (!el) return; I.por(c, cp[0], el.type === 'checkbox' ? (el.checked || '') : el.value.trim()); });
      const n = I.normalizar(c), erros = I.avisos([n]).map((a) => a.texto);
      if (erros.length) { fm.querySelector('.d349-erro').textContent = '⚠ ' + erros.join(' · '); return; }
      if (d._doMapa) n._doMapa = true; const i = S.lista.indexOf(d); if (i >= 0) S.lista[i] = n; else S.lista.push(n);
      S.sel = n; S.editando = false; gravar(); marcar(); desenhar();
    });
    desenhar(); marcar(); return true;
  }
  /* sair do 3D ou trocar de mapa: fecha */
  setInterval(() => { if (!J) return; const v = V3(); if (!v || !v._container || !v._container.isConnected) { try { J.fechar(); } catch (e) { J = null; } } }, 1500);
  window.Dispositivos3D349 = { abrir, irAte, selecionar: (id, ir) => { const d = S.lista.find((x) => x.id === id); if (d) selecionar(d, ir !== false); return d || null; }, lista: () => S.lista.slice(), recarregar: () => { carregar(); desenhar(); marcar(); }, get aberto() { return !!J; }, _S: S };
})();
