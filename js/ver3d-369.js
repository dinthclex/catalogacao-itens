/* js/ver3d-369.js — [369ª rodada, lote 4] VER EM 3D (window.Ver3D369)
 *
 * Pedidos (verbatim, trechos):
 *  • "O destaque tracejado amarelo acaba não acompanhando as rotações do objeto. Testei com um objeto Telha. No Giro em Y acompanha, porém, no
 *    Giro de inclinação, não está acompanhando. [...] Mesmo com rotações aplicadas nele ou aplicação de outras dimensões, deve continuar
 *    destacando a sua silhueta."
 *    Causa: o contorno pontilhado simples (_drawOutline2D, também o substituto do Sobel) projetava uma caixa montada só com a medida e o giro
 *    em Y do objeto. Agora usa as caixas das PRÓPRIAS malhas do objeto (cada uma com a sua matriz de mundo — inclinação, giro em X/Z, escala),
 *    projetadas na tela, e contorna o fecho delas.
 *  • "Sobre as escavações feitas no mundo, os mascotes e animais, ou seja, todos os objetos com vida própria devem ir para além do chão
 *    também. Deste modo, tendo um buraco, acabam por cair nele. Tendo que pular para sair."
 *    → animais terrestres (Fauna) e o mascote caem (com gravidade) no buraco escavado embaixo deles e, ao chegar na borda, pulam para sair.
 *  • "Ao subir para o sótão, estando a colisão e gravidade ativados, acaba se ficando preso nas madeiras do telhado. Isso deve ser tratado de
 *    forma generalizada para toda a sistemática de colisão. [...] deixando como padrão nas 'configurações 3D'."
 *    → 🧗 Desenroscar (Configurações 3D › 🧍 Colisão, ligado por padrão): andando e sem sair do lugar por 0,3 s, o personagem (1) sobe um
 *    degrau baixo (até 45 cm) que esteja segurando os pés, ou (2) se está ENCAIXADO entre peças (a própria posição já é colisão), vai para o
 *    ponto livre mais perto (até 60 cm). Parede normal não é atravessada: em pé, livre, encostado numa parede, nada acontece.
 *  • LOD: o checkbox duplicado saiu (js/ver3d-363.js); cores da silhueta esmaecidas por inteiro (js/config3d-dependencias.js) e escondidas
 *    quando o estilo não é a silhueta (aqui).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ver3D369) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const tentar = (f) => { try { return f(); } catch (e) { return undefined; } };

  /* ═════════ 1) contorno pontilhado que segue inclinação, giros e escala ═════════ */
  const cacheMalhas = new WeakMap();   /* engine → { lista, n, id, malhas } */
  window.addEventListener('od:motor-fechado', (e) => cacheMalhas.delete(e.detail.eng));   /* [379ª] a lista era a de todas as malhas clicáveis da cena que fechou */
  function malhasDe(eng, hit) {
    if (!hit || hit.type !== 'object' || hit.id == null) return null;
    const L = eng._pickMeshes || []; let c = cacheMalhas.get(eng);
    if (!c || c.lista !== L || c.n !== L.length || c.id !== hit.id) {
      const raiz = new Set(), out = [];
      L.forEach((m) => { const p = m.userData && m.userData.pick; if (p && p.type === 'object' && p.id === hit.id) raiz.add(m); });
      /* as malhas de pick podem ser só a caixa de colisão: sobe até o grupo do objeto e pega as malhas visíveis dele */
      raiz.forEach((m) => { let g = m; while (g.parent && g.parent !== eng._group && g.parent !== eng.scene && !(g.userData && g.userData.odObjId === hit.id)) g = g.parent; if (g.userData && g.userData.odObjId === hit.id || g.parent === eng._group) { g.traverse((x) => { if (x.isMesh && !x.isInstancedMesh && x.geometry && out.length < 400) out.push(x); }); } });
      if (!out.length) raiz.forEach((m) => out.push(m));
      c = { lista: L, n: L.length, id: hit.id, malhas: [...new Set(out)] }; cacheMalhas.set(eng, c);
    }
    return c.malhas;
  }
  function instalarContorno() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype._drawOutline2D !== 'function') return false; if (E.prototype._d369) return true; E.prototype._d369 = true;
    const d0 = E.prototype._drawOutline2D;
    E.prototype._drawOutline2D = function (hit, camera) {
      try {
        const ms = malhasDe(this, hit); if (!ms || !ms.length || !this._outlineCtx) return d0.apply(this, arguments);
        const T = this.THREE, w = this._outlineCanvas.width, h = this._outlineCanvas.height; if (!w || !h) return;
        const cam3 = this.camera3; cam3.updateMatrixWorld(); const pts = [], v = new T.Vector3(), vis = (x) => { for (let o = x; o; o = o.parent) if (o.visible === false) return false; return true; };
        const near = new T.Vector3(), dir = new T.Vector3(); cam3.getWorldPosition(near); cam3.getWorldDirection(dir);
        let algum = false;
        for (const m of ms) {
          if (!vis(m) && !(m.userData && m.userData.pick)) continue;
          const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (!b || !isFinite(b.min.x)) continue;
          m.updateMatrixWorld(); algum = true;
          for (let i = 0; i < 8; i++) {
            v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld);
            if ((v.x - near.x) * dir.x + (v.y - near.y) * dir.y + (v.z - near.z) * dir.z <= 0.05) return d0.apply(this, arguments);   /* atrás da câmera: o de antes decide */
            v.project(cam3); pts.push({ x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h });
          }
        }
        if (!algum || pts.length < 3) return d0.apply(this, arguments);
        const hull = this._convexHull2D(pts); if (hull.length < 2) return;
        const ctx = this._outlineCtx; ctx.save(); ctx.strokeStyle = 'rgba(255,242,117,0.85)'; ctx.lineWidth = Math.max(1, Math.min(2, w / 480)); ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(hull[0].x, hull[0].y); for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i].x, hull[i].y); ctx.closePath(); ctx.stroke(); ctx.restore();
      } catch (e) { return d0.apply(this, arguments); }
    };
    /* caixa justa / caixa-volume: o giro completo do objeto (não só o Y) */
    const u0 = E.prototype._updateHoverHighlight;
    if (typeof u0 === 'function') E.prototype._updateHoverHighlight = function () {
      const r = u0.apply(this, arguments);
      try {
        const hit = this._miraAtual; if (!hit || hit.type !== 'object') return r; const st = (this._config && this._config.raycastHighlightStyle) || 'hitbox';
        if (st !== 'tightbox' && st !== 'hitbox') return r;
        const ms = malhasDe(this, hit); if (!ms || !ms.length) return r; let raiz = ms[0]; while (raiz.parent && raiz.parent !== this._group && raiz.parent !== this.scene) raiz = raiz.parent;
        const q = new this.THREE.Quaternion(); raiz.getWorldQuaternion(q); const e = new this.THREE.Euler().setFromQuaternion(q, 'YXZ');
        if (Math.abs(e.x) < 1e-3 && Math.abs(e.z) < 1e-3) return r;   /* só giro em Y: o de antes já acerta */
        [this._hoverWall, this._hoverPick].forEach((m) => { if (m && m.visible) m.quaternion.copy(q); });
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }

  /* ═════════ 2) animais e mascote caem nos buracos e pulam para sair ═════════ */
  const G = 9.8, ESTADO = new WeakMap();
  function vivos(V) {
    const out = [], F = window.Fauna377;   /* [377ª] a fauna refeita tem o laço próprio */
    if (F && F.ST && Array.isArray(F.ST.ent)) F.ST.ent.forEach((e) => { if (e && e.root && (e.k === 'animal' || e.k === 'aranha')) { const s = F.ST.est && F.ST.est[e.obj && e.obj.id]; if (e.k !== 'animal' && s && /voar|teia/.test(String(s.modo || '')) ) return; if (s && s.teia) return; out.push(e.root); } });
    const M = window.FriendlyCompanionNPC, n = M && M.npc; if (n && n.grupo && !n._naEscada && !(n.piso > 0)) out.push(n.grupo);
    return out;
  }
  let tUlt = 0;
  function quedaQuadro(eng) {
    const V = window.View3D, m = V && V._map; if (!m || !m.subsolo || !window.Subsolo || cfg().vivosCaem369 === false) return; if (!V._engine || V._engine !== eng) return;
    const ag = performance.now(), dt = Math.min(0.05, tUlt ? (ag - tUlt) / 1000 : 0.016); tUlt = ag;
    vivos(V).forEach((r) => {
      const yb = r.position.y; let s = ESTADO.get(r); if (!s) { s = { off: 0, vy: 0 }; ESTADO.set(r, s); }
      let alvo = 0; const hs = Subsolo.chaoSob(m, r.position.x, r.position.z, yb + 0.35); if (hs !== null && hs < yb - 0.02) alvo = Math.max(-40, hs - yb);
      if (s.vy > 0 || s.off > alvo + 1e-3) { s.vy -= G * dt; s.off += s.vy * dt; if (s.off <= alvo) { s.off = alvo; s.vy = 0; } }
      else if (s.off < alvo - 1e-3) { const sub = alvo - s.off; s.vy = Math.sqrt(2 * G * (sub + 0.25)); }   /* borda mais alta: pula */
      if (s.off < -1e-4 || s.vy) r.position.y = yb + s.off;
    });
  }
  function instalarQueda() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype.render !== 'function') return false; if (E.prototype._q369) return true; E.prototype._q369 = true;
    const r0 = E.prototype.render;
    E.prototype.render = function () { tentar(() => quedaQuadro(this)); return r0.apply(this, arguments); };
    return true;
  }

  /* ═════════ 3) 🧗 desenroscar (colisão + gravidade) ═════════ */
  const ST = { preso: 0, ult: 0, n: 0 };
  function instalarDesenroscar() {
    const V = window.View3D; if (!V || typeof V._moverDeslizando !== 'function') return false; if (V._dz369) return true; V._dz369 = true;
    const m0 = V._moverDeslizando;
    V._moverDeslizando = function (cx, cz, nx, nz, feetY) {
      const r = m0.apply(this, arguments);
      try {
        if (cfg().desenroscar369 === false || this._gravityEnabled === false || this._colisaoDesligada) return r;
        const pedido = Math.hypot(nx - cx, nz - cz), andou = Math.hypot(r.x - cx, r.z - cz), ag = performance.now(), dt = ST.ult ? Math.min(0.1, (ag - ST.ult) / 1000) : 0; ST.ult = ag;
        if (pedido < 1e-4 || andou > pedido * 0.15) { ST.preso = 0; return r; }
        ST.preso += dt; if (ST.preso < 0.3) return r;
        const cam = this._camera, fy = Number.isFinite(feetY) ? feetY : (cam.y - (this.EYE_HEIGHT || 1.65));
        const livre = (x, z, f) => { const q = this._resolveCollision(x, z, f); return q && Math.hypot(q.x - x, q.z - z) < 1e-3; };
        /* (1) degrau baixo segurando os pés: tenta com os pés mais altos */
        for (const k of [0.12, 0.24, 0.36, 0.45]) {
          const q = m0.call(this, cx, cz, nx, nz, fy + k);
          if (Math.hypot(q.x - cx, q.z - cz) > pedido * 0.5 && livre(q.x, q.z, fy + k)) { cam.y += k + 0.02; this._grounded = false; if (this._vel) this._vel.y = Math.max(this._vel.y || 0, 0); ST.preso = 0; ST.n++; return q; }
        }
        /* (2) encaixado (a própria posição já é colisão): ponto livre mais perto, preferindo o lado para onde se quer ir */
        if (!livre(cx, cz, fy)) {
          const ux = (nx - cx) / pedido, uz = (nz - cz) / pedido; let melhor = null;
          for (const rr of [0.08, 0.16, 0.25, 0.35, 0.45, 0.6]) {
            for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; if (!livre(x, z, fy)) continue; const nota = rr - 0.05 * (Math.cos(a) * ux + Math.sin(a) * uz); if (!melhor || nota < melhor.nota) melhor = { x, z, nota }; }
            if (melhor) break;
          }
          if (melhor) { ST.preso = 0; ST.n++; tentar(() => { if (!ST.avisou) { ST.avisou = true; Utils.toast('🧗 Desenroscado: o personagem estava preso entre peças e foi para o ponto livre mais perto (Configurações 3D › 🧍 Colisão › Desenroscar).', { duration: 3500 }); } }); return { x: melhor.x, z: melhor.z }; }
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }

  /* ═════════ 4) Configurações 3D: opções novas e o bloco da silhueta ═════════ */
  function decorarConfig() {
    const sh = document.querySelector('.mapconfig-sheet'); if (!sh) return;
    const col = sh.querySelector('#mc-col-chao'), sec = col && col.closest('.mapconfig-section');
    if (sec && !sec.querySelector('[data-c369]')) {
      const c = cfg(), d = document.createElement('div'); d.style.cssText = 'margin-top:8px;padding-top:6px;border-top:1px dashed var(--border,#334155)';
      d.innerHTML = '<label class="radio-opt" title="Andando e sem sair do lugar por 0,3 s: sobe um degrau baixo que segura os pés (até 45 cm) ou, se o personagem estiver encaixado entre peças (vigas, caibros, móveis), vai para o ponto livre mais perto (até 60 cm). Não atravessa paredes."><input type="checkbox" data-c369="desenroscar369"' + (c.desenroscar369 !== false ? ' checked' : '') + '><span><span class="t">🧗 Desenroscar automaticamente</span><br><span class="d">Para não ficar preso em vigas, caibros e cantos com a colisão e a gravidade ligadas (padrão: ligado).</span></span></label>'
        + '<label class="radio-opt"><input type="checkbox" data-c369="vivosCaem369"' + (c.vivosCaem369 !== false ? ' checked' : '') + '><span><span class="t">🐾 Animais e mascote caem nos buracos escavados</span><br><span class="d">E pulam para sair quando chegam na borda (padrão: ligado).</span></span></label>';
      d.addEventListener('change', (e) => { const k = e.target.dataset.c369; if (k) tentar(() => MapConfig.set({ [k]: e.target.checked })); });
      sec.appendChild(d);
    }
    const st = sh.querySelector('#mc-raycast-style'), box = sh.querySelector('#mc-sil285');
    if (st && box) {
      if (!st._s369) { st._s369 = true; st.addEventListener('change', () => setTimeout(decorarConfig, 0)); }
      const sil = st.value === 'silhueta'; let nota = sh.querySelector('#mc-sil-nota369');
      if (!nota) { nota = document.createElement('div'); nota.id = 'mc-sil-nota369'; nota.className = 'd'; nota.style.cssText = 'font-size:12px;opacity:.75;margin:6px 0 0'; nota.textContent = 'Cores pelo estado, tracejado, espessura e brilho da silhueta: aparecem quando o estilo é "Silhueta pontilhada do objeto renderizado".'; box.parentNode.insertBefore(nota, box); }
      box.style.display = sil ? '' : 'none'; nota.style.display = sil ? 'none' : '';
    }
  }


  /* ═════════ 5) cabeçalho do Ver em 3D: "✕ Sair do 3D" sempre no grupo, à esquerda ═════════
   * Pedido (verbatim): "No cabeçalho, por algum motivo, o botão mais à esquerda está saindo do grupo e acaba ficando por cima do segundo [...]
   *   (que é o botão de modo, 'Modo Navegação' ou 'Modo Edição'). Retornei para as configurações de fábrica e voltou ao normal."
   * O "voltou ao normal com as configurações de fábrica" aponta para um estilo gravado (posição/arraste salvos de uma versão anterior) que
   * tirava o botão do fluxo. Agora, sempre que o cabeçalho é montado (e a cada 1,5 s com o 3D aberto), se o ✕ estiver fora do lugar (com
   * posição/deslocamento próprios ou por cima do botão de modo), os estilos que o tiravam do fluxo são retirados (a ordem dos botões não é mexida) e o diagnóstico fica no arquivo de
   * passos ("cab3d-sair-fora-do-grupo"), com os estilos que estavam nele. */
  function cabecalho3D() {
    const bar = document.querySelector('.camera-topbar'); if (!bar || !bar.offsetWidth) return;
    const x = bar.querySelector('#v3d-close'), md = bar.querySelector('#v3d-modelar-toggle'); if (!x) return;
    const cs = getComputedStyle(x), fora = (cs.position !== 'static' && cs.position !== 'relative') || (x.style.left || x.style.top || x.style.transform || x.style.order || x.style.gridArea);
    let sobre = false; if (md && md.offsetWidth) { const a = x.getBoundingClientRect(), b = md.getBoundingClientRect(); sobre = a.right > b.left + 4 && a.left < b.right - 4 && a.bottom > b.top + 4 && a.top < b.bottom - 4; }
    if (!fora && !sobre) return;
    const antes = { pai: x.parentElement && (x.parentElement.id || x.parentElement.className), primeiro: bar.firstElementChild === x, estilo: x.getAttribute('style') || '', pos: cs.position, sobre };
    ['position', 'left', 'top', 'right', 'bottom', 'transform', 'order', 'grid-area', 'z-index', 'margin', 'translate'].forEach((p) => x.style.removeProperty(p));
    tentar(() => window.StepRecorder && StepRecorder.diag && StepRecorder.diag('cab3d-sair-fora-do-grupo', antes));
  }
  setInterval(() => tentar(cabecalho3D), 1500);

  let n = 0; const iv = setInterval(() => { let ok = true; [instalarContorno, instalarQueda, instalarDesenroscar].forEach((f) => { if (!tentar(f)) ok = false; }); if (ok || ++n > 120) clearInterval(iv); }, 500);
  try { new MutationObserver((ms) => { for (const m of ms) for (const x of m.addedNodes) if (x.nodeType === 1 && (x.classList.contains('mapconfig-sheet') || (x.querySelector && x.querySelector('.mapconfig-sheet')))) { tentar(decorarConfig); return; } }).observe(document.body, { childList: true }); } catch (e) { /* ignora */ }
  setInterval(() => tentar(decorarConfig), 800);
  window.Ver3D369 = { cabecalho3D, malhasDe, quedaQuadro, ST, ESTADO, decorarConfig };
})();
