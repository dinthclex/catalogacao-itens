/* js/portas-marco-cor.js — [331ª] marco das portas (medidas, tom, posição da folha), cor no 3D e peças soltas das aberturas (window.Marco331).
 *
 * Pedidos (verbatim):
 *   • "Coloquei a porta 10 em uma parede que estava a 3,66m do chão e coloquei a porta a mesma altura, porém uma haste de madeira da porta
 *     acaba ficando entre o chão e a porta, em vez de ficar apenas na porta [...] Verifique se isto está acontecendo com as demais portas e
 *     janelas também" — a peça era a MATA-JUNTA da Porta 10 (a régua de madeira entre as duas folhas): ela entrava na cena sem a marca de
 *     "peça desta porta" (userData.pick). Ao mudar a altura no painel, o 3D refaz só a porta (rebuildAberturaIncremental), que tira o que
 *     tem a marca — a mata-junta ficava para trás, na altura antiga (o chão). Agora TODO grupo/malha que a construção de uma porta ou
 *     janela põe na cena ganha a marca abertura331 = { kind, id } (gancho por fora de todos os construtores: portas genéricas, metálicas,
 *     medidas, modelos, esquadrias, janelas) e o refazer tira também esses. Nenhuma outra porta/janela tinha peça sem marca hoje, mas a
 *     marca vale para qualquer construtor novo.
 *   • "As portas 1, 2 e 3 [...] Deve ser possivel habilitar o marco delas, assim como as demais." + "Deve ficar claro as dimensões do marco
 *     da porta. Deve ser possivel definir as medidas do marco da porta. [...] controlar a posição da porta em relação ao marco (mais para
 *     dentro ou mais para fora). Deve ser possível controlar o tom de cor do marco (claro, escuro)."
 *     el.marco331 = { ativo, largura (m, face do montante), profundidade (m; vazio = espessura da parede), tom: 'padrao'|'claro'|'escuro',
 *     posFolha (m, + = para a frente da parede) }.
 *       – Portas 1, 2 e 3 (genéricas): o marco é opcional (desligado por padrão, como antes); ligado, a folha fica por dentro dele.
 *       – Portas medidas (8, 9, 10, 11, 18): o marco delas passa a ter a largura e o tom escolhidos e a folha anda para dentro/fora.
 *       – As outras (metálicas, modelos, alumínio): o tom vale (o marco é a cor dominante das peças fixas da porta).
 *   • "Deve ser possivel controlar a cor das portas por meio do campo Cor." — as portas medidas ignoravam el.colorRGB (agora em
 *     portas-reais.js); as outras já usavam.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const GENERICAS = new Set(['padrao', 'madeira', 'metal']);
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : d);
  function cfg(el, wall) {
    const c = (el && el.marco331) || {}, gen = GENERICAS.has(el && el.tipo);
    /* [354ª] "No campo 'Largura' (do marco da porta), o 0 deve ser 0 mesmo, atualmente, acaba ficando um valor maior do que 0" — 0 era tratado
       como "não definido" (0,045) e o mínimo era 0,5 cm: agora 0 vale (sem montante) */
    const larguraDefinida = c.largura !== null && c.largura !== '' && c.largura !== undefined && Number.isFinite(+c.largura) && +c.largura >= 0;
    return { ativo: gen ? c.ativo === true : true, generica: gen, largura: larguraDefinida ? (+c.largura > 0 ? Math.max(0.005, Math.min(0.25, +c.largura)) : 0) : 0.045, larguraDefinida,
      profundidade: Number.isFinite(+c.profundidade) && +c.profundidade > 0 ? +c.profundidade : null, tom: c.tom === 'claro' || c.tom === 'escuro' ? c.tom : 'padrao', posFolha: num(c.posFolha, 0), aluminio: c.aluminio === true };
  }
  /* [360ª] "deve ser possível colocar o marco e batente de alumínio em todas as portas, os mesmos que são usados na porta 25" — el.marco331.aluminio:
     as peças fixas do marco (montantes, travessa e o U do batente) trocam o material pelo alumínio anodizado natural da Porta 25 */
  function matAlu(engine) { const T = engine.THREE; if (engine.mode === 'wireframe') return null; return engine._alu360 || (engine._alu360 = new T.MeshStandardMaterial({ color: 0xd5cfbf, roughness: 0.35, metalness: 0.6 })); }
  function aplicarAlu(engine, el, novos) {
    const C = cfg(el, null); if (!C.aluminio) return 0; const alu = matAlu(engine); if (!alu) return 0;
    const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), folhas = new Set();
    if (rt) [rt.leafMesh, rt.folha2 && rt.folha2.mesh, rt.folha2_265 && rt.folha2_265.mesh].concat((rt.basculantes || []).map((B) => B.g)).forEach((o) => { if (o && o.traverse) o.traverse((x) => folhas.add(x)); });
    const T = engine.THREE, box = new T.Box3(), v = new T.Vector3(), area = new Map(), mats = [];
    novos.forEach((n) => n.traverse((x) => { if (!x.isMesh || folhas.has(x) || !x.material || Array.isArray(x.material) || !x.material.color || x.material.transparent) return; box.setFromObject(x); box.getSize(v); if (v.y < 0.4) return; const a = v.y * Math.max(v.x, v.z), k = x.material.color.getHex(); area.set(k, (area.get(k) || 0) + a); mats.push(x); }));
    let dom = null, mx = -1; area.forEach((a, k) => { if (a > mx) { mx = a; dom = k; } }); if (dom == null) return 0; let n = 0;
    novos.forEach((nn) => nn.traverse((x) => { if (x.isMesh && !folhas.has(x) && x.material && !Array.isArray(x.material) && x.material.color && !x.material.transparent && x.material.color.getHex() === dom) { x.material = alu; x.userData.alu360 = true; n++; } }));
    return n;
  }
  /** cor (hex) no tom: claro/escuro mexem na luminosidade (HSL) */
  function tom(hex, t) {
    if (t !== 'claro' && t !== 'escuro') return hex;
    let r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    l = t === 'claro' ? Math.min(0.9, l + 0.22) : Math.max(0.05, l - 0.2);
    const f = (p, q, x) => { if (x < 0) x += 1; if (x > 1) x -= 1; if (x < 1 / 6) return p + (q - p) * 6 * x; if (x < 1 / 2) return q; if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6; return p; };
    if (s === 0) r = g = b = l; else { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
    return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
  }
  /** marco das portas genéricas (chamado por engine3d.js): 2 montantes + travessa no vão, com a marca de peça da porta */
  function construir(engine, el, pos, W, H, baseY, espParede, C, corFolha, wf) {
    if (!(C.largura > 0)) return;   /* [354ª] largura 0 = sem marco */
    const T = engine.THREE, g = new T.Group(), mc = C.largura, prof = Math.max(0.02, C.profundidade || espParede || 0.12);
    const base = el.tipo === 'metal' ? 0x8c9196 : el.tipo === 'madeira' ? 0x6b4527 : 0x7a5a3c, cor = tom(base, C.tom);
    const mat = wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshLambertMaterial({ color: cor });
    const add = (w, h, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, prof), mat); m.position.set(x, y, 0); g.add(m); };
    add(mc, H, -W / 2 + mc / 2, H / 2); add(mc, H, W / 2 - mc / 2, H / 2); add(W - 2 * mc, mc, 0, H - mc / 2);
    const rotY = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    g.position.set(pos.x, baseY, pos.y); g.rotation.y = rotY; engine._group.add(g);
    const pPos = { x: pos.x, y: baseY + H / 2, z: pos.y }, pick = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, H) / 2, obb: { half: { x: W / 2, y: H / 2, z: prof / 2 }, rotY } };
    engine.pickables.push(pick); g.traverse((o) => { if (o.isMesh) { o.userData.pick = pick; engine._pickMeshes.push(o); } });
    void corFolha;
  }
  /* ── tom do marco nas portas que têm construtor próprio (metálicas, modelos, alumínio): a cor dominante das peças FIXAS ── */
  function aplicarTom(engine, el, novos) {
    const C = cfg(el, null); if (C.tom === 'padrao' || GENERICAS.has(el.tipo) || (window.PortasReais && PortasReais.eh && PortasReais.eh(el))) return;
    const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), folhas = new Set();
    if (rt) [rt.leafMesh, rt.folha2 && rt.folha2.mesh, rt.folha2_265 && rt.folha2_265.mesh].concat((rt.basculantes || []).map((B) => B.g)).forEach((o) => { if (o && o.traverse) o.traverse((x) => folhas.add(x)); });
    const T = engine.THREE, box = new T.Box3(), v = new T.Vector3(), area = new Map(), mats = [];
    novos.forEach((n) => n.traverse((x) => { if (!x.isMesh || folhas.has(x) || !x.material || Array.isArray(x.material) || !x.material.color || x.material.transparent) return; box.setFromObject(x); box.getSize(v); const a = v.x * v.y + v.y * v.z + v.x * v.z, k = x.material.color.getHex(); area.set(k, (area.get(k) || 0) + a); mats.push(x); }));
    let dom = null, mx = -1; area.forEach((a, k) => { if (a > mx) { mx = a; dom = k; } }); if (dom == null) return;
    const novo = tom(dom, C.tom), cache = new Map();
    mats.forEach((x) => { if (x.material.color.getHex() !== dom) return; let m2 = cache.get(x.material); if (!m2) { m2 = x.material.clone(); m2.color.setHex(novo); cache.set(x.material, m2); } x.material = m2; });
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype._buildDoorOrWindowMesh !== 'function') return false; if (E.prototype._marco331) return true; E.prototype._marco331 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind) {
      const g = this._group, antes = g ? new Set(g.children) : null;
      const r = b0.apply(this, arguments);
      if (g && el) {
        const novos = g.children.filter((n) => !antes.has(n)); novos.forEach((n) => { n.userData.abertura331 = { kind, id: el.id }; });
        if (kind === 'porta') { try { aplicarTom(this, el, novos); } catch (e) { /* ignora */ } try { aplicarAlu(this, el, novos); } catch (e) { /* ignora */ } }
      }
      return r;
    };
    const r0 = E.prototype.rebuildAberturaIncremental;
    if (typeof r0 === 'function') E.prototype.rebuildAberturaIncremental = function (kind, el) {
      if (this._group && el) {
        const fora = this._group.children.filter((n) => n.userData && n.userData.abertura331 && n.userData.abertura331.id === el.id && n.userData.abertura331.kind === kind);
        fora.forEach((n) => { this._group.remove(n); const set = new Set(); n.traverse((x) => { set.add(x); if (x.isMesh) { try { x.geometry && x.geometry.dispose(); } catch (e) { /* ignora */ } } }); this._pickMeshes = (this._pickMeshes || []).filter((m) => !set.has(m)); });
      }
      return r0.apply(this, arguments);
    };
    return true;
  }
  /* depois de todos os construtores (portas-reais, porta-metal, modelos, esquadrias…) já terem embrulhado _buildDoorOrWindowMesh */
  const tentar = (n) => { if (window.Engine3D && Engine3D.prototype && Engine3D.prototype._marco331) return; if (n > 0 && instalar()) return; if (n < 30) setTimeout(() => tentar(n + 1), 300); };
  if (document.readyState === 'complete') setTimeout(() => tentar(1), 600); else window.addEventListener('load', () => setTimeout(() => tentar(1), 600));

  /* ── largura do marco de cada tipo (para o 2D): definida pelo usuário, a do modelo, ou nada (genérica sem marco) ── */
  function larguraMarco(door) {
    const C = cfg(door, null); if (C.generica) return C.ativo ? C.largura : 0; if (C.larguraDefinida) return C.largura;
    const PR = window.PortasReais && PortasReais.MODELOS && PortasReais.MODELOS[door.tipo]; if (PR) return PR.divisoria ? 0.04 : (PR.marco || 0.01);
    const PM = window.PortasModelos && PortasModelos.MODELOS && PortasModelos.MODELOS[door.tipo]; if (PM && PM.marco) return PM.marco;
    return 0.03;
  }
  /* ── 2D: os montantes do marco desenhados no vão (cheios, na cor/tom do marco), com a medida quando a porta está selecionada ──
     "O 2D de todas as portas deve ser mais fiel ao formato que ela tem no 3D. Deve ficar claro as dimensões do marco da porta." */
  (function gancho2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._drawDoorShape !== 'function') { setTimeout(gancho2D, 400); return; } if (R.prototype._marco2D331) return; R.prototype._marco2D331 = true;
    const d0 = R.prototype._drawDoorShape;
    R.prototype._drawDoorShape = function (ctx, door, pos, s) {
      const r = d0.apply(this, arguments);
      try {
        const mc = larguraMarco(door); if (!(mc > 0)) return r;
        const z = this.view.zoom, W = (+door.largura || 0.8), C = cfg(door, null), esp = Math.max(0.03, C.profundidade || (pos.wall && +pos.wall.espessura) || 0.12);
        const mpx = Math.max(1.5, mc * z), hw = W / 2 * z, he = Math.max(2, esp * z) / 2;
        const base = GENERICAS.has(door.tipo) ? (door.tipo === 'metal' ? 0x8c9196 : 0x7a5a3c) : 0x5b3a22, cor = '#' + tom(base, C.tom).toString(16).padStart(6, '0');
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((pos.angulo || 0) + (this.view.rot || 0)); ctx.setLineDash([]);
        ctx.fillStyle = cor; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1;
        [-1, 1].forEach((sg) => { const x0 = sg < 0 ? -hw : hw - mpx; ctx.fillRect(x0, -he, mpx, 2 * he); ctx.strokeRect(x0, -he, mpx, 2 * he); });
        const sel = door.id === this.selectedDoorId; 
        if (sel && hw > 30) {   /* a medida do marco, legível, perto do montante da direita */
          const t = 'marco ' + String(+(mc * 100).toFixed(1)).replace('.', ',') + ' × ' + String(+(esp * 100).toFixed(1)).replace('.', ',') + ' cm';
          ctx.font = '600 11px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,13,17,.9)';
          ctx.strokeText(t, hw, -he - 4); ctx.fillStyle = '#fcd34d'; ctx.fillText(t, hw, -he - 4);
        }
        ctx.restore();
      } catch (e) { /* ignora */ }
      return r;
    };
  })();
  /* ── seção "🚪 Marco e folha" na janela de propriedades da porta (2D e Ver em 3D) ── */
  function aplicar(dono, id, patch) {
    const V = window.View3D, M = window.MapView, mapas = [V && V._map, V && V._engine && V._engine.mapData, M && M._map].filter(Boolean), vistos = new Set(); let alvo = null;
    mapas.forEach((m) => (m.portas || []).forEach((d) => { if (d.id === id && !vistos.has(d)) { vistos.add(d); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete d[k]; else d[k] = JSON.parse(JSON.stringify(patch[k])); }); alvo = alvo || d; } }));
    try { if (M && M._map && M._saveMap) M._saveMap('🚪 Marco/folha da porta'); else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
    if (M) M._redrawDirty = true;
    try { const eng = V && V._engine, d = eng && eng.mapData && (eng.mapData.portas || []).find((x) => x.id === id); if (d && eng.rebuildAberturaIncremental) eng.rebuildAberturaIncremental('porta', d, []); } catch (e) { /* ignora */ }
    void dono; return alvo;
  }
  { const rodar332 = () => {
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      if (!pn.isConnected || pn.dataset.panelType !== 'porta' || !pn.dataset.entityId || pn.querySelector(':scope > .marco331')) return;
      const dono = pn._ctxHist || window.MapView, map = (dono && dono._map) || (window.MapView && MapView._map); if (!map) return;
      const d = (map.portas || []).find((x) => x.id === pn.dataset.entityId); if (!d) return;
      const C = cfg(d, null), mcAtual = larguraMarco(d), PR = window.PortasReais && PortasReais.MODELOS && PortasReais.MODELOS[d.tipo], cm = (v) => String(+(v * 100).toFixed(2)).replace('.', ',');
      const box = document.createElement('div'); box.className = 'map-panel-section marco331'; box.style.cssText = 'margin:6px 8px 0;padding:6px 8px;border:1px solid var(--border,#3a4250);border-radius:6px';
      const campo = (id, rot, val, tit, ex) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="number" step="any" data-k="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      box.innerHTML = '<div class="map-panel-section-title">🚪 Marco e folha</div>'
        + (C.generica ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Liga o marco (2 montantes + travessa) no vão; a folha fica por dentro dele"><input type="checkbox" data-k="ativo" style="width:auto"' + (C.ativo ? ' checked' : '') + '><span>Com marco</span></label>' : '')
        + campo('largura', 'Largura do montante do marco (cm)', cm(C.larguraDefinida ? C.largura : (mcAtual || C.largura)), 'A face do marco (vista de frente). Aparece em escala no 2D. 0 = sem montante.', ' min="0" max="25"')
        + campo('profundidade', 'Profundidade do marco (cm) — vazio = parede', C.profundidade ? cm(C.profundidade) : '', 'A medida do marco no sentido da espessura da parede', ' min="1" max="60"')
        + '<label class="map-panel-field" title="[360ª] Marco e batente de alumínio anodizado natural (os mesmos da Porta 25) em qualquer porta"><span>Material do marco</span><select data-k="aluminio"><option value="">Do modelo</option><option value="alu"' + (C.aluminio ? ' selected' : '') + '>Alumínio (como a Porta 25)</option></select></label>'
        + '<label class="map-panel-field" title="Tom de cor do marco"><span>Tom do marco</span><select data-k="tom">' + [['padrao', 'Padrão'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(([k, r]) => '<option value="' + k + '"' + (C.tom === k ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
        + ((C.generica || PR) ? campo('posFolha', 'Posição da folha no marco (cm, + = frente, − = trás)', cm(C.posFolha), 'Desloca a folha para dentro/fora em relação ao marco (no sentido da espessura da parede)', ' min="-30" max="30"') : '')
        + (PR && PR.dupla ? campo('larguraFolha2', 'Largura da 2ª folha (cm)', cm(+d.larguraFolha2 > 0 ? +d.larguraFolha2 : (+(d.largura || PR.preset.largura) - 0.02) * PR.dupla.secundaria / (PR.dupla.principal + PR.dupla.secundaria)), 'A folha estreita (com ferrolho); a principal fica com o resto do vão', ' min="15" max="120"') : '');
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => {
        const k = e.target && e.target.dataset && e.target.dataset.k; if (!k) return;
        const atual = Object.assign({}, d.marco331 || {}); let patch;
        if (k === 'larguraFolha2') { const v = parseFloat(String(e.target.value).replace(',', '.')); patch = { larguraFolha2: Number.isFinite(v) && v > 0 ? v / 100 : undefined }; }
        else {
          if (k === 'ativo') atual.ativo = e.target.checked; else if (k === 'tom') atual.tom = e.target.value;
          else if (k === 'aluminio') { if (e.target.value === 'alu') { atual.aluminio = true; if (C.generica) atual.ativo = true; } else delete atual.aluminio; }   /* [360ª] */
          else { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) atual[k] = v / 100; else delete atual[k]; }
          patch = { marco331: atual };
        }
        const antes = { marco331: d.marco331 ? JSON.parse(JSON.stringify(d.marco331)) : undefined, larguraFolha2: d.larguraFolha2 }, id = d.id;
        aplicar(dono, id, patch);
        if (window.History && History.push) History.push({ label: '🚪 Marco/folha da porta', undo: () => aplicar(dono, id, antes), redo: () => aplicar(dono, id, patch) });
      });
      const ref = pn.querySelector(':scope > .nv330-caixa') || pn.querySelector(':scope > .pp329-copiar'), cab = pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(box, ref.nextSibling); else if (cab && cab.nextSibling) pn.insertBefore(box, cab.nextSibling); else pn.appendChild(box);
    });
  }; setInterval(rodar332, 500); if (window.AoPainel332) AoPainel332(rodar332); }   /* [332ª] também na hora em que a janela aparece */
  window.Marco331 = { cfg, tom, construir, aplicarTom, GENERICAS, larguraMarco, matAlu, aplicarAlu };
})();
