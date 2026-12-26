/* js/eletrica/el-ui.js — [151ª rodada] INTERFACE do sistema elétrico: desenho no Mapa 2D (fios virtuais, simbologia de fiação sobre as rotas,
 * alertas de ocupação, estado dos dispositivos, cômodos com rótulos e alças em Edição/Debug), ferramentas (🔌 fio virtual e ⬠ cômodo desenhado),
 * arraste das alças dos cômodos (isCustomPerimeter), rótulos HTML dos cômodos no 3D (projeção por quadro — o mesmo princípio do CSS2DRenderer, sem
 * dependência nova) e o PAINEL DE DISJUNTORES flutuante (também aberto pelo clique no quadro no 3D), com o diagrama unifilar.
 */
(function () {
  'use strict';
  const E = window.Eletrica; if (!E) return;
  const N = E.N;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n, d = 1) => (Number.isFinite(n) ? n : 0).toFixed(d).replace('.', ',');

  const UI = {
    _fioOrigem: null, _comodoPts: [], _mouse: null, _arraste: null, quadroFoco: null, _abertos: new Set(),

    // ═══════════════════════════════ 2D ═══════════════════════════════
    /** Gancho do MapRenderer (depois dos objetos e das prévias): tudo que o sistema elétrico desenha no mapa. */
    desenhar2D(ctx, R) {
      try { E.talvezAtualizar(); } catch (e) { /* ignora */ }
      this._garantirOuvintes2D();
      const st = E.estado, map = R.mapData; if (!map || !st || st.mapaId !== map.id) { this._previas(ctx, R); return; }
      const W = (x, z) => R.worldToScreen(x, z), z = R.view.zoom || 32, d = map.eletrica || {};
      const objs = map.objects || [], porId = new Map(objs.map((o) => [o.id, o])), fora378 = (o) => !!(R._pisoVisible && !R._pisoVisible(o));
      ctx.save();
      // (1) rotas com circuitos: simbologia de fiação (fase, neutro, terra, retorno) + alerta de ocupação
      if (st.ativo) this._simbologia(ctx, R, st, map);
      // (2) fios virtuais (interruptor → lâmpada); no Debug também quadro → dispositivo (alimentação por circuito)
      const lig = st.M ? st.M.ligacoes : [];
      ctx.lineWidth = 1.4;
      lig.forEach((l) => {
        const a = porId.get(l.de), b = porId.get(l.para); if (!a || !b) return;
        if (R._layerVisible && !R._layerVisible(a.layerId) && !R._layerVisible(b.layerId)) return;   /* [222ª] fio virtual some com as camadas das duas pontas */
        if (fora378(a) && fora378(b)) return;   /* [378ª] e quando as duas pontas estão em outros andares */
        const pa = W(a.x, a.y), pb = W(b.x, b.y);
        ctx.setLineDash(l.auto ? [2, 4] : [6, 4]); ctx.strokeStyle = l.auto ? 'rgba(61,214,255,0.8)' : 'rgba(255,209,102,0.9)';
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2 - Math.min(40, Math.hypot(pb.x - pa.x, pb.y - pa.y) * 0.15); ctx.quadraticCurveTo(mx, my, pb.x, pb.y); ctx.stroke();
      });
      if (E.flags.debug && st.M) {
        ctx.setLineDash([1, 3]); ctx.strokeStyle = 'rgba(180,190,200,0.6)';
        st.M.dispositivos.forEach((dv) => { const c = (d.circuitos || []).find((x) => x.id === dv.circuitoId), q = c && porId.get(c.quadroId); if (!q || (fora378(q) && fora378(dv._obj))) return; const pa = W(q.x, q.y), pb = W(dv._obj.x, dv._obj.y); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); });
      }
      ctx.setLineDash([]);
      // (3) estado de cada dispositivo (bolinha): lâmpada acesa/apagada, carga energizada, quadro OK/aviso/desarme
      if (st.ativo && st.res && z > 6) {
        objs.forEach((o) => {
          const cl = E.classeDe(o.tipo); if (!cl) return;
          if (R._layerVisible && !R._layerVisible(o.layerId)) return;   /* [222ª] bolinha de estado segue a camada */
          if (fora378(o)) return;   /* [378ª] bolinha de aparelho de outro andar não aparece nesta planta */
          const p = W(o.x, o.y), r = Math.max(3, Math.min(7, z * 0.06));
          let cor;
          if (cl === 'quadro') { const des = E.eDe(o).geralDesarmado || (d.circuitos || []).some((c) => c.quadroId === o.id && c.desarmado); cor = des ? ((Date.now() / 420 | 0) % 2 ? '#ff2a2a' : '#5a0000') : st.alertas.some((a) => a.quadroId === o.id) ? '#ffb300' : '#2ee66b'; if (des) this._redesenharEm(420); }
          else if (cl === 'interruptor') cor = E.eDe(o).ligado !== false ? '#3fae4a' : '#8a92a3';
          else if (!st.res.alimentados.has(o.id) && !(d.circuitos || []).length) return;   /* [350ª] "Bolinha cinza perto do gabinete/monitor no 2D" — era esta bolinha de estado da ELÉTRICA (carga sem energia, cinza) em todo PC/monitor, mesmo num mapa sem nenhum circuito: sem projeto elétrico, carga sem energia não ganha bolinha */
          else cor = st.res.alimentados.has(o.id) ? (cl === 'lampada' ? '#ffd66b' : '#2ee66b') : '#41464d';
          ctx.beginPath(); ctx.arc(p.x + r * 1.6, p.y - r * 1.6, r, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#111'; ctx.stroke();
        });
      }
      // (4) cômodos (só em Edição ou Debug)
      if (E.flags.edicao || E.flags.debug) this._comodos2D(ctx, R, map);
      ctx.restore();
      this._previas(ctx, R);
    },
    _redesenharEm(ms) { if (this._tRedesenho) return; this._tRedesenho = setTimeout(() => { this._tRedesenho = null; if (window.MapView) MapView._redrawDirty = true; }, ms); },
    /** Simbologia de fiação (NBR 5444): em cada trecho de rota com circuitos, traços inclinados — FASE (traço), NEUTRO (traço com bolinha),
     *  RETORNO (traço com bandeira), TERRA (traço com barra) — e o nome dos circuitos. Rota acima de 40 % de ocupação: faixa vermelha pulsando. */
    _simbologia(ctx, R, st, map) {
      const W = (x, z) => R.worldToScreen(x, z), d = map.eletrica || {}, circ = new Map((d.circuitos || []).map((c) => [c.id, c])), z = R.view.zoom || 32;
      (st.rede ? st.rede.rotas : []).forEach((r) => {
        const ids = Object.keys(st.rotasDe || {}).filter((cid) => st.rotasDe[cid].has(r.id)), oc = st.ocupacao[r.id];
        if (!ids.length) return;
        const P = r.pontos.map((p) => W(p[0], p[2]));
        if (oc && oc.excede) {
          const a = 0.35 + 0.25 * Math.sin(Date.now() / 200);
          ctx.save(); ctx.strokeStyle = `rgba(255,40,40,${a})`; ctx.lineWidth = Math.max(6, ((r.cfg && r.cfg.W) || 0.1) * z + 6); ctx.lineCap = 'round'; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.restore();
          this._redesenharEm(120);
        }
        if (z < 10) return;
        // fios de todos os circuitos da rota (contagem por tipo)
        const fios = []; ids.forEach((cid) => { const c = st.sis && st.sis.circuitos.get(cid); if (c) c.fios.forEach((f) => fios.push(f)); });
        let melhor = null; for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y); if (!melhor || L > melhor.L) melhor = { i, L }; }
        if (!melhor || melhor.L < 40) return;
        const a = P[melhor.i], b = P[melhor.i + 1], ux = (b.x - a.x) / melhor.L, uy = (b.y - a.y) / melhor.L, nx = -uy, ny = ux;
        const passo = 6, n = fios.length, cx = (a.x + b.x) / 2 - ux * passo * (n - 1) / 2, cy = (a.y + b.y) / 2 - uy * passo * (n - 1) / 2, h = 7;
        ctx.save(); ctx.lineWidth = 1.3; ctx.strokeStyle = '#ffe9a8'; ctx.fillStyle = '#ffe9a8';
        fios.forEach((f, k) => {
          const x = cx + ux * passo * k, y = cy + uy * passo * k, x0 = x - nx * h - ux * 2, y0 = y - ny * h - uy * 2, x1 = x + nx * h + ux * 2, y1 = y + ny * h + uy * 2;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          if (/Neutro/.test(f)) { ctx.beginPath(); ctx.arc(x1, y1, 2, 0, Math.PI * 2); ctx.fill(); }
          else if (/Retorno/.test(f)) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + ux * 4, y1 + uy * 4); ctx.stroke(); }
          else if (/Terra/.test(f)) { ctx.beginPath(); ctx.moveTo(x1 - ux * 3, y1 - uy * 3); ctx.lineTo(x1 + ux * 3, y1 + uy * 3); ctx.stroke(); }
        });
        if (z > 25) {
          const txt = ids.map((cid) => (circ.get(cid) || {}).nome || cid).join(' · ') + (oc ? `  (${fmt(oc.taxa, 0)} %)` : '');
          ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          const tx = (a.x + b.x) / 2 + nx * (h + 12), ty = (a.y + b.y) / 2 + ny * (h + 12), w = ctx.measureText(txt).width + 6;
          ctx.fillStyle = 'rgba(20,24,32,0.75)'; ctx.fillRect(tx - w / 2, ty - 12, w, 13); ctx.fillStyle = oc && oc.excede ? '#ff8080' : '#ffe9a8'; ctx.fillText(txt, tx, ty);
        }
        ctx.restore();
      });
    },
    _comodos2D(ctx, R, map) {
      const W = (x, z) => R.worldToScreen(x, z), cs = (map.eletrica && map.eletrica.comodos) || [];
      cs.forEach((c) => {
        if (!c.pontos || c.pontos.length < 3) return;
        const P = c.pontos.map((p) => W(p[0], p[1]));
        ctx.save();
        ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
        ctx.fillStyle = c.isCustomPerimeter ? 'rgba(255,159,28,0.08)' : 'rgba(61,214,255,0.07)'; ctx.fill();
        ctx.setLineDash([7, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = c.isCustomPerimeter ? '#ff9f1c' : '#3dd6ff'; ctx.stroke(); ctx.setLineDash([]);
        const Z = new N.RoomZone(c), cz = Z.centroide(), q = W(cz.x, cz.y);
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const txt = c.rotulo + (c.isCustomPerimeter ? ' ✱' : '') + (E.flags.debug ? ` · ${fmt(Z.area(), 1)} m²` : ''), w = ctx.measureText(txt).width + 10;
        ctx.fillStyle = 'rgba(15,18,24,0.8)'; ctx.fillRect(q.x - w / 2, q.y - 9, w, 18); ctx.fillStyle = '#fff'; ctx.fillText(txt, q.x, q.y);
        if (E.flags.edicao) P.forEach((p) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0b5'; ctx.lineWidth = 1.5; ctx.fillRect(p.x - 4.5, p.y - 4.5, 9, 9); ctx.strokeRect(p.x - 4.5, p.y - 4.5, 9, 9); });
        ctx.restore();
      });
    },
    _previas(ctx, R) {
      const m = this._mouse; if (!E.ferramenta || !m) return;
      const map = R.mapData; if (!map) return;
      ctx.save();
      if (E.ferramenta === 'fio' && this._fioOrigem) {
        const o = (map.objects || []).find((x) => x.id === this._fioOrigem); if (o) { const a = R.worldToScreen(o.x, o.y); ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.sx, m.sy); ctx.stroke(); }
      }
      if (E.ferramenta === 'comodo' && this._comodoPts.length) {
        const P = this._comodoPts.map((p) => R.worldToScreen(p[0], p[1]));
        ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = '#ff9f1c'; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.lineTo(m.sx, m.sy); ctx.stroke();
        ctx.setLineDash([]); P.forEach((p) => { ctx.fillStyle = '#ff9f1c'; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); });
      }
      ctx.restore();
    },

    // ─────────────── entrada no 2D (ferramentas e alças) ───────────────
    _canvas() { const mv = window.MapView; return mv && mv._container ? mv._container.querySelector('#map-canvas') : null; },
    _paraMundo(e) {
      const cv = this._canvas(), R = window.MapView && MapView._renderer; if (!cv || !R) return null;
      const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * (cv.width / r.width), sy = (e.clientY - r.top) * (cv.height / r.height), w = R.screenToWorld(sx, sy);
      return { x: w.x, z: w.y, sx, sy };
    },
    _garantirOuvintes2D() {
      const cv = this._canvas(); if (!cv || cv._eletrica) return;
      cv._eletrica = true;
      const parar = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
      cv.addEventListener('pointermove', (e) => {
        const w = this._paraMundo(e); if (!w) return; this._mouse = w;
        if (this._arraste) { const c = this._arraste.c; c.pontos[this._arraste.i] = [Math.round(w.x * 1000) / 1000, Math.round(w.z * 1000) / 1000]; c.isCustomPerimeter = true; MapView._redrawDirty = true; parar(e); return; }
        if (E.ferramenta) MapView._redrawDirty = true;
      }, true);
      cv.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const w = this._paraMundo(e); if (!w) return;
        // alça de cômodo (Modo Edição)
        if (E.flags.edicao && !E.ferramenta) { const h = this._alcaSob(w); if (h) { this._arraste = h; this._engoleClique = true; setTimeout(() => { this._engoleClique = false; }, 1500); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ } parar(e); return; } }
        if (E.ferramenta === 'fio') { parar(e); this._cliqueFio(w); return; }
        if (E.ferramenta === 'comodo') { parar(e); this._cliqueComodo(w); return; }
      }, true);
      const soltar = (e) => {
        if (!this._arraste) return;
        const c = this._arraste.c; this._arraste = null; parar(e);
        // mouseUp: cascata — pontos → ponto-dentro-de-polígono → grafo local do cômodo → cargas/desarmes
        E.atualizar(); if (window.Utils && Utils.toast) Utils.toast(`Cômodo "${c.rotulo}" ajustado à mão (as paredes não sobrescrevem mais este contorno).`, { duration: 1800 });
      };
      cv.addEventListener('pointerup', soltar, true);
      // ferramenta ativa ou arraste de alça: os eventos de mouse "compatíveis" (mousedown/up/click) também não chegam às ferramentas do mapa (ex.: Parede)
      ['click', 'dblclick', 'mousedown', 'mouseup'].forEach((ev) => cv.addEventListener(ev, (e) => { if (E.ferramenta || this._engoleClique) { e.preventDefault(); e.stopImmediatePropagation(); if (ev === 'click' || ev === 'dblclick') this._engoleClique = false; } }, true));
      if (!this._teclado) {
        this._teclado = true;
        document.addEventListener('keydown', (e) => {
          if (!E.ferramenta) return;
          const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
          if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.setFerramenta(null); }
          else if (e.key === 'Enter' && E.ferramenta === 'comodo') { e.preventDefault(); e.stopImmediatePropagation(); this._fecharComodo(); }
          else if (e.key === 'Backspace' && E.ferramenta === 'comodo') { e.preventDefault(); e.stopImmediatePropagation(); this._comodoPts.pop(); MapView._redrawDirty = true; }
        }, true);
      }
    },
    _alcaSob(w) {
      const map = E.mapaAtivo(), R = MapView._renderer; if (!map || !map.eletrica) return null;
      for (const c of map.eletrica.comodos || []) for (let i = 0; i < (c.pontos || []).length; i++) { const p = R.worldToScreen(c.pontos[i][0], c.pontos[i][1]); if (Math.hypot(p.x - w.sx, p.y - w.sy) <= 9) return { c, i }; }
      return null;
    },
    _dispositivoSob(w) {
      const map = E.mapaAtivo(), R = MapView._renderer; if (!map) return null;
      let best = null;
      (map.objects || []).forEach((o) => { if (!E.classeDe(o.tipo)) return; const p = R.worldToScreen(o.x, o.y), dd = Math.hypot(p.x - w.sx, p.y - w.sy); if (dd <= 18 && (!best || dd < best.d)) best = { o, d: dd }; });
      return best && best.o;
    },
    _cliqueFio(w) {
      const o = this._dispositivoSob(w);
      if (!o) { this._fioOrigem = null; MapView._redrawDirty = true; return; }
      if (!this._fioOrigem) { this._fioOrigem = o.id; MapView._redrawDirty = true; if (window.Utils && Utils.toast) Utils.toast('🔌 Saída: ' + (o.nome || o.tipo) + ' — agora clique na ENTRADA (lâmpada, ou qualquer dispositivo se a saída for o quadro).', { duration: 2200 }); return; }
      const r = E.ligar(this._fioOrigem, o.id, this.circuitoFoco || null);
      if (window.Utils && Utils.toast) Utils.toast(r.ok ? '✓ Ligado' + (r.circuitoId ? ' ao circuito ' + (((E.dados().circuitos || []).find((c) => c.id === r.circuitoId) || {}).nome || '') : '') : '✗ ' + r.motivo, { type: r.ok ? 'ok' : 'error', duration: 2000 });
      this._fioOrigem = null; MapView._redrawDirty = true;
    },
    _cliqueComodo(w) {
      const agora = Date.now(), pts = this._comodoPts, ult = pts[pts.length - 1];
      if (this._ultClique && agora - this._ultClique < 350 && ult && Math.hypot(ult[0] - w.x, ult[1] - w.z) < 0.25) { this._fecharComodo(); return; }
      this._ultClique = agora;
      if (pts.length >= 3) { const p0 = MapView._renderer.worldToScreen(pts[0][0], pts[0][1]); if (Math.hypot(p0.x - w.sx, p0.y - w.sy) < 10) { this._fecharComodo(); return; } }
      pts.push([Math.round(w.x * 100) / 100, Math.round(w.z * 100) / 100]); MapView._redrawDirty = true;
    },
    _fecharComodo() {
      const pts = this._comodoPts; this._comodoPts = [];
      if (pts.length >= 3) {
        const d = E.dados(), n = d.comodos.filter((c) => c.origem === 'manual').length + 1;
        d.comodos.push({ id: 'cmd_' + Math.random().toString(36).slice(2, 9), rotulo: 'Área ' + n, pontos: pts, origem: 'manual', isCustomPerimeter: true, piso: (MapView._renderer && MapView._renderer._pisoFiltro) || 0 });
        E.atualizar(); if (window.Utils && Utils.toast) Utils.toast('⬠ Cômodo "Área ' + n + '" criado — renomeie no painel elétrico.', { duration: 2000 });
        this.atualizarPainel();
      }
      MapView._redrawDirty = true;
    },
    setFerramenta(f) {
      E.ferramenta = f || null; this._fioOrigem = null; this._comodoPts = [];
      if (window.MapView) MapView._redrawDirty = true;
      this.atualizarPainel();
    },
    setFlag(k, v) { E.flags[k] = !!v; E.aplicar(); },

    // ═══════════════════════════════ 3D: rótulos dos cômodos (HTML projetado) ═══════════════════════════════
    rotulos3D(eng, map) {
      const mostrar = E.flags.edicao || E.flags.debug;
      if (!mostrar) { if (this._divRot) { this._divRot.remove(); this._divRot = null; } cancelAnimationFrame(this._rafRot); this._rafRot = null; return; }
      if (!this._divRot) { const d = document.createElement('div'); d.id = 'el-rotulos3d'; d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:55'; document.body.appendChild(d); this._divRot = d; }
      const div = this._divRot, THREE = eng.THREE, alt = E.alturaAndar(map);
      div.innerHTML = ((map.eletrica && map.eletrica.comodos) || []).map((c) => `<div data-id="${esc(c.id)}" style="position:absolute;transform:translate(-50%,-50%);padding:2px 8px;border-radius:6px;background:rgba(15,18,24,0.82);color:#fff;font:600 12px sans-serif;white-space:nowrap;border:1px solid ${c.isCustomPerimeter ? '#ff9f1c' : '#3dd6ff'}">${esc(c.rotulo)}</div>`).join('');
      const v3 = new THREE.Vector3();
      const passo = () => {
        if (!this._divRot || !(E.flags.edicao || E.flags.debug)) return;
        // canvas VISÍVEL do Ver em 3D (o do renderer pode estar fora da página quando a imagem é copiada para outro canvas)
        const cont = window.View3D && View3D._container, vis = [eng.renderer && eng.renderer.domElement].concat(cont ? [...cont.querySelectorAll('canvas')] : []).find((c) => c && document.body.contains(c) && c.offsetParent !== null && c.clientWidth > 50);
        const cv = vis, cam = eng.camera3; if (!cv || !cam) { div.style.display = 'none'; this._rafRot = requestAnimationFrame(passo); return; }
        div.style.display = ''; const r = cv.getBoundingClientRect();
        ((map.eletrica && map.eletrica.comodos) || []).forEach((c) => {
          const el = div.querySelector(`[data-id="${CSS.escape(c.id)}"]`); if (!el) return;
          const cz = new N.RoomZone(c).centroide(); v3.set(cz.x, (c.piso || 0) * alt + 1.4, cz.y).project(cam);
          if (v3.z > 1 || v3.z < -1) { el.style.display = 'none'; return; }
          el.style.display = ''; el.style.left = (r.left + (v3.x + 1) / 2 * r.width) + 'px'; el.style.top = (r.top + (1 - v3.y) / 2 * r.height) + 'px';
        });
        this._rafRot = requestAnimationFrame(passo);
      };
      cancelAnimationFrame(this._rafRot); this._rafRot = requestAnimationFrame(passo);
    },

    // ═══════════════════════════════ PAINEL DE DISJUNTORES ═══════════════════════════════
    abrirPainel(quadroId) {
      const map = E.mapaAtivo(); if (!map) return;
      E.dados(map);
      if (quadroId) this.quadroFoco = quadroId;
      if (!E.estado || E.estado.mapaId !== map.id) E.atualizar(map, { salvar: false });
      let el = document.getElementById('el-painel');
      if (!el) {
        el = document.createElement('div'); el.id = 'el-painel';
        el.style.cssText = 'position:fixed;top:70px;right:12px;width:min(470px,calc(100vw - 24px));max-height:calc(100vh - 90px);display:flex;flex-direction:column;background:var(--bg-elev,#1e232b);color:var(--text,#e8eaed);border:1px solid var(--border,#3a414b);border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.45);z-index:9000;font-size:13px';
        el.innerHTML = '<div class="el-cab" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--border,#3a414b);cursor:move;user-select:none"><b style="flex:1">⚡ Sistema elétrico</b><button type="button" class="btn secondary sm" data-acao="fechar" title="Fechar o painel">✕</button></div><div class="el-corpo" style="overflow:auto;padding:8px 10px"></div>';
        document.body.appendChild(el);
        this._arrastavel(el, el.querySelector('.el-cab'));
        el.addEventListener('click', (e) => this._acao(e));
        el.addEventListener('change', (e) => this._mudanca(e));
        ['keydown', 'pointerdown', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      }
      el.style.display = 'flex';
      this.atualizarPainel(true);
    },
    fecharPainel() { const el = document.getElementById('el-painel'); if (el) el.style.display = 'none'; this.setFerramenta(null); },
    _arrastavel(el, cab) {
      let o = null;
      cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); o = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
      cab.addEventListener('pointermove', (e) => { if (!o) return; el.style.left = Math.max(0, e.clientX - o.dx) + 'px'; el.style.top = Math.max(0, e.clientY - o.dy) + 'px'; el.style.right = 'auto'; });
      cab.addEventListener('pointerup', () => { o = null; });
    },
    atualizarPainel(forcar) {
      const el = document.getElementById('el-painel'); if (!el || el.style.display === 'none') return;
      const corpo = el.querySelector('.el-corpo'), foco = document.activeElement && el.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName);
      if (foco && !forcar) { this._pendente = true; return; }   // não troca o HTML enquanto o usuário digita
      const sc = corpo.scrollTop; corpo.innerHTML = this._html(); corpo.scrollTop = sc;
    },
    _html() {
      const map = E.mapaAtivo(); if (!map) return '<i>Sem mapa aberto.</i>';
      const d = E.dados(map), st = E.estado || {}, res = st.res, objs = map.objects || [];
      const quadros = objs.filter((o) => E.classeDe(o.tipo) === 'quadro');
      if (!quadros.some((q) => q.id === this.quadroFoco)) this.quadroFoco = quadros[0] ? quadros[0].id : null;
      const opt = (l, sel) => l.map(([v, r, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}${t ? ` title="${esc(t)}"` : ''}>${esc(r)}</option>`).join('');
      const btn = (acao, txt, title, extra = '', cls = 'secondary') => `<button type="button" class="btn ${cls} sm" data-acao="${acao}" ${extra} title="${esc(title)}">${txt}</button>`;
      const sec = (t, html, tit) => `<div style="margin:8px 0 4px;font-weight:700;border-bottom:1px solid var(--border,#3a414b);padding-bottom:2px" title="${esc(tit || '')}">${t}</div>${html}`;
      let h = `<label style="display:flex;gap:6px;align-items:center" title="Liga a SIMULAÇÃO neste mapa: o quadro alimenta os circuitos, os interruptores comandam as lâmpadas, a corrente é somada e o disjuntor desarma na sobrecarga. Desligada: as luminárias ficam como sempre (acesas)."><input type="checkbox" data-campo="ativo" ${d.ativo ? 'checked' : ''}> <b>Simulação elétrica ligada neste mapa</b></label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0" title="Modo de VÍNCULO entre interruptores e lâmpadas.">
          <label title="Fio virtual (padrão): você liga cada interruptor às suas lâmpadas (e o quadro a cada dispositivo) clicando nos terminais com a ferramenta 🔌."><input type="radio" name="el-modo" data-campo="modo" value="virtual" ${d.modo !== 'room' ? 'checked' : ''}> Fio virtual</label>
          <label title="Por cômodo: todos os interruptores de um cômodo comandam todas as lâmpadas do mesmo cômodo; o cômodo vira um ramo do quadro mais próximo (circuitos de iluminação e tomadas criados sozinhos). Os cliques de fio virtual ficam desligados."><input type="radio" name="el-modo" data-campo="modo" value="room" ${d.modo === 'room' ? 'checked' : ''}> Vínculo por cômodo</label>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${btn('fio', '🔌 Fio virtual', 'Ferramenta do Mapa 2D: clique no terminal de SAÍDA (interruptor ou quadro) e depois no de ENTRADA (lâmpada; do quadro, qualquer dispositivo). Esc sai.', E.ferramenta === 'fio' ? 'style="background:#ffb300;color:#111"' : '')}
          ${btn('comodo', '⬠ Desenhar cômodo', 'Ferramenta do Mapa 2D: clique os vértices de uma área livre (ex.: "Setor de TI"); clique no 1º ponto, dê duplo clique ou Enter para fechar. Backspace desfaz, Esc cancela.', E.ferramenta === 'comodo' ? 'style="background:#ffb300;color:#111"' : '')}
          ${btn('detectar', '🔄 Cômodos pelas paredes', 'Refaz a detecção dos cômodos pelos contornos fechados das paredes (portas e janelas não abrem o contorno). Contornos ajustados à mão (✱) são mantidos.')}
          ${btn('edicao', (E.flags.edicao ? '☑' : '☐') + ' ✏️ Edição', 'Modo Edição: mostra os cômodos (rótulos e contornos) e as ALÇAS dos vértices — arraste no Mapa 2D para mudar a área de atuação elétrica do cômodo.', E.flags.edicao ? 'style="background:#ffb300;color:#111"' : '')}
          ${btn('debug', (E.flags.debug ? '☑' : '☐') + ' 🐞 Debug', 'Modo Debug: mostra os cômodos e também as ligações quadro → dispositivo (alimentação por circuito).', E.flags.debug ? 'style="background:#ffb300;color:#111"' : '')}
        </div>`;
      if (!quadros.length) h += `<p style="color:#ffb300">⚠ Coloque um <b>Disjuntor (Quadro Elétrico)</b> do catálogo (Elétrica) no mapa: ele é a FONTE do sistema.</p>`;
      if (this.quadroFoco) {
        const qo = objs.find((o) => o.id === this.quadroFoco), e = E.eDe(qo), f = res && res.fases[qo.id], des = !!e.geralDesarmado, lig = e.ligado !== false;
        const bar = (fase, I) => { const p = Math.min(100, I / (e.geralA || 63) * 100); return `<div style="display:flex;align-items:center;gap:6px;font-size:12px"><span style="width:14px">${fase}</span><div style="flex:1;height:8px;background:#2a2f37;border-radius:4px;overflow:hidden"><div style="width:${p}%;height:100%;background:${p > 90 ? '#ff4d4d' : p > 70 ? '#ffb300' : '#2ee66b'}"></div></div><span style="width:58px;text-align:right">${fmt(I)} A</span></div>`; };
        h += sec('🗄️ Quadro', `
          ${quadros.length > 1 ? `<select data-campo="quadroFoco" style="width:100%;margin-bottom:4px">${opt(quadros.map((q) => [q.id, E.eDe(q).nomeQuadro || q.nome || 'Quadro']), this.quadroFoco)}</select>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            ${btn('geral', des ? '🔴 DESARMADO — rearmar' : lig ? '🟢 Geral LIGADO' : '⚫ Geral desligado', des ? 'O disjuntor geral desarmou por sobrecarga numa fase. Clique para REARMAR (se a sobrecarga continuar, ele desarma de novo).' : 'Liga/desliga o disjuntor geral do quadro (corta todos os circuitos).', '', des ? 'danger' : lig ? 'primary' : 'secondary')}
            <label title="Disjuntor geral (A)">Geral <select data-campo="q.geralA">${opt([25, 32, 40, 50, 63, 70, 80, 100, 125].map((a) => [a, a + ' A']), e.geralA || 63)}</select></label>
            <label title="Sistema de alimentação">Sistema <select data-campo="q.sistema">${opt([['mono', 'Monofásico'], ['bi', 'Bifásico'], ['tri', 'Trifásico']], e.sistema || 'tri')}</select></label>
            <label title="Tensão fase-neutro / fase-fase">Tensão <select data-campo="q.tensao">${opt([['127/220', '127/220 V'], ['220/380', '220/380 V'], ['220/220', '220/220 V']], (e.fn || 127) + '/' + (e.ff || 220))}</select></label>
          </div>
          ${f ? `<div style="margin-top:4px" title="Corrente em cada fase (circuitos ligados) comparada com o disjuntor geral.">${f.fases.map((fs) => bar(fs, f[fs] || 0)).join('')}</div>${f.desequilibrado ? `<div style="color:#ffb300;font-size:12px">⚠ Desequilíbrio de fases: ${fmt(f.divergencia, 0)} % (limite ${N.NBR.desequilibrioMax} %). ${f.sugestao ? esc(f.sugestao.texto) + ' ' + btn('sugestao', 'Aplicar', 'Move o circuito sugerido para a fase menos carregada.', `data-c="${esc(f.sugestao.circuitoId)}" data-f="${esc(f.sugestao.para)}"`) : ''}</div>` : ''}` : ''}`,
          'Quadro de distribuição selecionado (fonte do grafo elétrico).');
        // circuitos
        const cs = d.circuitos.filter((c) => c.quadroId === qo.id), porC = res ? res.carga.porCirc : {}, qd = res ? res.quedas : {};
        const linhas = cs.map((c) => {
          const pc = porC[c.id] || { P: 0, I: 0 }, q = qd[c.id] || {}, Cn = st.sis && st.sis.circuitos.get(c.id), S = Cn ? Cn.secaoEfetiva() : (c.secaoBitola || '—');
          const estado = c.desarmado ? ['danger', '🔴 DESARMADO', 'Desarmou por sobrecarga. Clique para REARMAR.'] : c.ligado !== false ? ['primary', '🟢 ON', 'Disjuntor ligado — clique para desligar.'] : ['secondary', '⚫ OFF', 'Disjuntor desligado — clique para ligar.'];
          const fasesOpt = c.esquema === 'tri' ? [['RST', 'R S T']] : c.esquema === 'bi' ? [['RS', 'R S'], ['ST', 'S T'], ['TR', 'T R']] : [['R', 'R'], ['S', 'S'], ['T', 'T']];
          const aberto = this._abertos.has(c.id), pctI = Math.min(100, pc.I / c.disjuntorA * 100);
          const nCargas = st.M ? st.M.dispositivos.filter((dv) => dv.circuitoId === c.id).length : 0;
          return `<div style="border:1px solid var(--border,#3a414b);border-radius:8px;padding:6px;margin:4px 0;${c.desarmado ? 'border-color:#ff4d4d;' : ''}">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              ${btn('circ', estado[1], estado[2], `data-c="${esc(c.id)}"`, estado[0])}
              <input data-campo="c.nome" data-c="${esc(c.id)}" value="${esc(c.nome)}" style="flex:1;min-width:120px" title="Nome do circuito">
              <span title="${c.polos === 3 || c.esquema === 'tri' ? 'Disjuntor TRIPOLAR (trifásico)' : c.esquema === 'bi' ? 'Disjuntor BIPOLAR (bifásico)' : 'Disjuntor MONOPOLAR (monofásico)'}" style="font-size:11px;padding:1px 5px;border-radius:4px;background:${c.esquema === 'tri' ? '#5b3fa8' : c.esquema === 'bi' ? '#2f6fd1' : '#3a414b'}">${c.esquema === 'tri' ? '3P' : c.esquema === 'bi' ? '2P' : '1P'}</span>
              ${btn('det', aberto ? '▾' : '▸', 'Detalhes: tipo, esquema, seção, rotas físicas, excluir.', `data-c="${esc(c.id)}"`)}
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px;font-size:12px">
              <label title="Disjuntor do circuito (A)"><select data-campo="c.disjuntorA" data-c="${esc(c.id)}">${opt(N.NBR.disjuntores.map((a) => [a, a + ' A']), c.disjuntorA)}</select></label>
              <label title="Fase(s)"><select data-campo="c.fase" data-c="${esc(c.id)}">${opt(fasesOpt, c.esquema === 'tri' ? 'RST' : c.fase)}</select></label>
              <span title="Carga ativa e corrente (I = P/V${c.esquema === 'tri' ? '·√3·FP' : ''})">${fmt(pc.P, 0)} W · <b>${fmt(pc.I)} A</b></span>
              <div style="width:60px;height:6px;background:#2a2f37;border-radius:3px;overflow:hidden" title="Corrente / disjuntor"><div style="width:${pctI}%;height:100%;background:${pctI >= 100 ? '#ff4d4d' : pctI > 80 ? '#ffb300' : '#2ee66b'}"></div></div>
              <span title="Seção do condutor (mm²)">${S} mm²</span>
              <span title="Queda de tensão ΔU% (L = comprimento real pelas rotas até a carga mais distante)" style="color:${q.excede ? '#ff8080' : 'inherit'}">ΔU ${fmt(q.pct || 0)} % · L ${fmt(q.L || 0)} m</span>
              <span title="Dispositivos no circuito">${nCargas} disp.</span>
            </div>
            ${aberto ? this._detalhesCircuito(c, map, st, opt) : ''}
          </div>`;
        }).join('');
        h += sec(`🔌 Circuitos (${cs.length})`, (linhas || '<i style="color:var(--text-dim)">Nenhum circuito: use 🔌 Fio virtual do quadro para um dispositivo, o modo por cômodo, ou crie um abaixo.</i>') +
          `<div style="display:flex;gap:6px;margin-top:4px">${btn('novo-ilum', '+ Iluminação (10 A)', 'Novo circuito de iluminação (1,5 mm²).')}${btn('novo-tug', '+ Tomadas (20 A)', 'Novo circuito de tomadas de uso geral (2,5 mm²).')}${btn('novo-tri', '+ Trifásico (TUE)', 'Novo circuito trifásico (disjuntor tripolar) para motores / ar-condicionado central.')}</div>`,
          'Sub-disjuntores do quadro: cada circuito terminal é um nó do grafo entre o quadro e os dispositivos.');
      }
      // alertas
      const al = (st.alertas || []).filter((a) => a.tipo !== 'semCircuito' || E.flags.debug);
      h += sec(`⚠ Alertas (${al.length})`, al.length ? al.map((a) => `<div style="font-size:12px;margin:2px 0;color:${a.nivel === 'erro' ? '#ff8080' : a.nivel === 'aviso' ? '#ffcf66' : 'var(--text-dim)'}">${a.nivel === 'erro' ? '⛔' : a.nivel === 'aviso' ? '⚠' : 'ℹ'} ${esc(a.texto || a.motivo)}</div>`).join('') + (al.some((a) => a.tipo === 'queda' || (a.tipo === 'fases' && / Sugestão: /.test(a.texto))) ? `<div style="margin-top:4px">${btn('afinar', '🔧 Acertar fios e fases', 'Faz de uma vez o que os avisos sugerem: engrossa o fio onde a queda de tensão passa de 4 % e troca circuitos de fase até equilibrar cada quadro.')}</div>` : '') : '<div style="font-size:12px;color:var(--text-dim)">Nenhum alerta.</div>', 'Sobrecargas (desarmes), queda de tensão acima de 4 %, desequilíbrio de fases, ocupação acima de 40 % e seções abaixo do mínimo.');
      // ocupação
      const oc = st.ocupacao || {}, ocIds = Object.keys(oc);
      h += sec(`📦 Ocupação da infraestrutura (${ocIds.length})`, ocIds.length ? ocIds.map((id) => { const o = oc[id], p = Math.min(100, o.taxa / o.limite * 100); return `<div style="display:flex;gap:6px;align-items:center;font-size:12px" title="${esc(o.nCabos + ' cabos · ' + fmt(o.areaCabos, 0) + ' mm² de cabos em ' + fmt(o.areaUtil, 0) + ' mm² úteis')}"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.nome)}</span><div style="width:90px;height:8px;background:#2a2f37;border-radius:4px;overflow:hidden"><div style="width:${p}%;height:100%;background:${o.excede ? '#ff4d4d' : p > 80 ? '#ffb300' : '#2ee66b'}"></div></div><b style="width:54px;text-align:right;color:${o.excede ? '#ff8080' : 'inherit'}">${fmt(o.taxa, 0)} %</b></div>`; }).join('') : '<div style="font-size:12px;color:var(--text-dim)">Nenhum circuito passando por eletrocalhas/perfilados/canaletas/eletrodutos.</div>', 'Taxa de ocupação = área dos cabos de todos os circuitos que passam pela rota ÷ área útil interna (NBR 5410: 40 % com 3 ou mais condutores).');
      // cômodos
      const cms = d.comodos || [];
      h += sec(`⬠ Cômodos (${cms.length})`, cms.map((c) => `<div style="display:flex;gap:6px;align-items:center;margin:2px 0;font-size:12px">
          <input data-campo="cm.rotulo" data-id="${esc(c.id)}" value="${esc(c.rotulo)}" style="flex:1" title="Rótulo do cômodo (ex.: Sala, Setor de TI)">
          <span title="${c.origem === 'paredes' ? 'Detectado pelas paredes' : 'Desenhado à mão'}${c.isCustomPerimeter ? ' · contorno ajustado à mão (as paredes não sobrescrevem)' : ''}">${c.origem === 'paredes' ? '🧱' : '✍'}${c.isCustomPerimeter ? '✱' : ''}</span>
          <select data-campo="cm.tensao" data-id="${esc(c.id)}" title="Tensão dos circuitos automáticos do cômodo (vazio = a do quadro)">${opt([['', 'V do quadro'], ['127', '127 V'], ['220', '220 V']], c.tensao || '')}</select>
          ${c.origem === 'paredes' && c.isCustomPerimeter ? btn('cm-paredes', '↺', 'Volta a seguir as paredes (descarta o ajuste manual).', `data-id="${esc(c.id)}"`) : ''}
          ${btn('cm-del', '🗑', c.origem === 'paredes' ? 'Remove este cômodo (volta na próxima detecção pelas paredes).' : 'Apaga esta área.', `data-id="${esc(c.id)}"`)}
        </div>`).join('') || '<div style="font-size:12px;color:var(--text-dim)">Nenhum cômodo: feche ambientes com paredes ou desenhe uma área (⬠).</div>', 'Cômodos/zonas: por paredes (automático) ou desenhados. Os dispositivos dentro do polígono recebem o roomID do cômodo.');
      // unifilar
      h += sec('📐 Diagrama unifilar', this._unifilarSVG(), 'Topologia do grafo elétrico (generateDiagramData): quadro → disjuntores → cargas.');
      return h;
    },
    _detalhesCircuito(c, map, st, opt) {
      const rotasRede = st.rede ? st.rede.rotas : [], auto = st.rotasDe && st.rotasDe[c.id] ? [...st.rotasDe[c.id]] : [];
      return `<div style="margin-top:6px;font-size:12px;display:grid;gap:4px">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <label title="Tipo do circuito (define a seção mínima)">Tipo <select data-campo="c.tipo" data-c="${c.id}">${opt([['iluminacao', 'Iluminação'], ['tug', 'Tomadas (TUG)'], ['tue', 'Uso específico (TUE)']], c.tipo)}</select></label>
          <label title="Esquema: mono (F+N+T, disjuntor 1P), bi (2F+T, 2P), tri (R S T + N + PE, tripolar)">Esquema <select data-campo="c.esquema" data-c="${c.id}">${opt([['mono', 'Monofásico'], ['bi', 'Bifásico'], ['tri', 'Trifásico']], c.esquema || 'mono')}</select></label>
          <label title="Seção do condutor: automático = a mínima pelo disjuntor (NBR 5410, método B1) e pelo tipo; a queda de tensão acima de 4 % sugere uma maior">Seção <select data-campo="c.secao" data-c="${c.id}">${opt([['', 'Automática']].concat(N.NBR.secoes.map((s) => [s, s + ' mm²'])), c.secaoBitola || '')}</select></label>
          ${c.esquema === 'tri' ? `<label title="Fator de potência da carga trifásica">FP <input type="number" step="0.01" min="0.5" max="1" data-campo="c.fp" data-c="${c.id}" value="${c.fp || 0.85}" style="width:58px"></label>` : ''}
        </div>
        <div title="Rotas físicas (eletrocalhas, perfilados, canaletas, eletrodutos) por onde o circuito passa: as AUTOMÁTICAS saem do caminho do quadro até cada carga; marque outras para forçar a passagem (entram na ocupação).">Rotas: ${rotasRede.length ? rotasRede.map((r) => { const man = (c.rotas || []).indexOf(r.id) >= 0, au = auto.indexOf(r.id) >= 0; return `<label style="margin-right:8px"><input type="checkbox" data-campo="c.rota" data-c="${c.id}" data-r="${r.id}" ${man ? 'checked' : ''}> ${esc(r.nome)}${au && !man ? ' <i style="color:var(--text-dim)">(auto)</i>' : ''}</label>`; }).join('') : '<i>nenhuma rota de infraestrutura no mapa</i>'}</div>
        <div>${c.auto ? '<i style="color:var(--text-dim)">Circuito automático do cômodo.</i> ' : ''}<button type="button" class="btn secondary sm" data-acao="c-del" data-c="${c.id}" title="Apaga o circuito (os dispositivos dele ficam sem circuito).">🗑 Excluir circuito</button></div>
      </div>`;
    },
    /** Diagrama UNIFILAR em SVG a partir de generateDiagramData(). */
    _unifilarSVG() {
      const st = E.estado; if (!st || !st.sis || !st.res) return '<div style="font-size:12px;color:var(--text-dim)">Ligue a simulação para ver o diagrama.</div>';
      const D = st.sis.generateDiagramData(), Q = D.quadros.find((q) => q.id === this.quadroFoco) || D.quadros[0]; if (!Q) return '';
      const lh = 46, w = 430, h = 70 + Q.circuitos.length * lh;
      let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="background:#12161c;border-radius:6px" font-family="sans-serif" font-size="10">`;
      s += `<text x="8" y="16" fill="#fff" font-weight="700">${esc(Q.nome)} — ${Q.sistema === 'tri' ? '3F+N+PE' : Q.sistema === 'bi' ? '2F+N+PE' : 'F+N+PE'} ${Q.fn}/${Q.ff} V</text>`;
      const corG = Q.geralDesarmado ? '#ff4d4d' : Q.ligado ? '#2ee66b' : '#888';
      s += `<line x1="30" y1="24" x2="30" y2="36" stroke="#ddd"/><rect x="22" y="36" width="16" height="12" fill="none" stroke="${corG}"/><line x1="22" y1="48" x2="38" y2="36" stroke="${corG}"/><text x="44" y="46" fill="${corG}">Geral ${Q.geralA} A ${Q.sistema === 'tri' ? '3P' : Q.sistema === 'bi' ? '2P' : '1P'}${Q.geralDesarmado ? ' — DESARMADO' : ''}</text>`;
      s += `<line x1="30" y1="48" x2="30" y2="${h - 10}" stroke="#ddd" stroke-width="2"/>`;
      Q.circuitos.forEach((c, i) => {
        const y = 66 + i * lh, cor = c.desarmado ? '#ff4d4d' : c.ligado ? '#2ee66b' : '#888';
        s += `<line x1="30" y1="${y}" x2="70" y2="${y}" stroke="#ddd"/><rect x="70" y="${y - 6}" width="16" height="12" fill="none" stroke="${cor}"/><line x1="70" y1="${y + 6}" x2="86" y2="${y - 6}" stroke="${cor}"/>`;
        // traços de fios sobre a linha do circuito (fase/neutro/terra/retorno)
        c.fios.forEach((f, k) => { const x = 100 + k * 6; s += `<line x1="${x - 2}" y1="${y + 5}" x2="${x + 2}" y2="${y - 5}" stroke="#ffe9a8"/>` + (/Neutro/.test(f) ? `<circle cx="${x + 2}" cy="${y - 5}" r="1.6" fill="#ffe9a8"/>` : /Retorno/.test(f) ? `<line x1="${x + 2}" y1="${y - 5}" x2="${x + 5}" y2="${y - 5}" stroke="#ffe9a8"/>` : /Terra/.test(f) ? `<line x1="${x}" y1="${y - 5}" x2="${x + 4}" y2="${y - 5}" stroke="#ffe9a8"/>` : '');
        });
        s += `<line x1="86" y1="${y}" x2="${w - 10}" y2="${y}" stroke="#555" stroke-dasharray="2 3"/>`;
        s += `<text x="132" y="${y - 3}" fill="${cor}">${esc(c.nome)}</text><text x="132" y="${y + 9}" fill="#aab">${c.disjuntorA} A ${c.polos}P · ${c.fase} · ${c.secao} mm² · ${fmt(c.P, 0)} W · ${fmt(c.I)} A · ΔU ${fmt(c.queda)} %</text>`;
        const cargas = c.cargas.length ? c.cargas.map((g) => (g.alimentado ? '●' : '○') + ' ' + g.nome + (g.via ? ' ⟵ ' + g.via.nome : '')).slice(0, 3).join('  ') + (c.cargas.length > 3 ? ` +${c.cargas.length - 3}` : '') : '';
        if (cargas) s += `<text x="132" y="${y + 21}" fill="#9ad" font-size="9">${esc(cargas.length > 78 ? cargas.slice(0, 77) + '…' : cargas)}</text>`;   // 3ª linha: cargas (● energizada, ○ sem energia) e o interruptor que comanda
      });
      return s + '</svg>';
    },
    _acao(e) {
      const b = e.target.closest('[data-acao]'); if (!b) return;
      const a = b.dataset.acao, map = E.mapaAtivo(), d = E.dados(map), cid = b.dataset.c;
      if (a === 'fechar') return this.fecharPainel();
      if (a === 'fio' || a === 'comodo') return this.setFerramenta(E.ferramenta === a ? null : a);
      if (a === 'edicao' || a === 'debug') { this.setFlag(a, !E.flags[a]); return this.atualizarPainel(true); }
      if (a === 'detectar') { d._forcarComodos = true; E.atualizar(map); if (window.Utils && Utils.toast) Utils.toast('⬠ ' + d.comodos.length + ' cômodo(s).', { duration: 1500 }); return; }
      if (a === 'geral') return E.alternarGeral(this.quadroFoco);
      if (a === 'circ') return E.alternarCircuito(cid);
      if (a === 'det') { if (this._abertos.has(cid)) this._abertos.delete(cid); else this._abertos.add(cid); return this.atualizarPainel(true); }
      if (a === 'afinar') { const r = E.afinar(map); E.atualizar(map); if (window.Utils && Utils.toast) Utils.toast('🔧 ' + (r.fios || r.fases ? [r.fios ? r.fios + ' circuito(s) com fio mais grosso' : '', r.fases ? r.fases + ' troca(s) de fase' : ''].filter(Boolean).join(' e ') + '.' : 'Nada a trocar.'), { duration: 3200 }); return; }   /* [378ª] ver Eletrica.afinar */
      if (a === 'sugestao') { const c = d.circuitos.find((x) => x.id === cid); if (c) { c.fase = b.dataset.f; E.atualizar(map); } return; }
      if (a === 'c-del') { d.circuitos = d.circuitos.filter((x) => x.id !== cid); (map.objects || []).forEach((o) => { if (o.eletrica && o.eletrica.circuitoId === cid) E.paraTodos(o.id, (x) => { x.eletrica = Object.assign({}, x.eletrica, { circuitoId: null }); }); }); E.atualizar(map); return; }
      if (a === 'cm-del') { d.comodos = d.comodos.filter((x) => x.id !== b.dataset.id); E.atualizar(map); return; }
      if (a === 'cm-paredes') { const c = d.comodos.find((x) => x.id === b.dataset.id); if (c) { c.isCustomPerimeter = false; d._forcarComodos = true; E.atualizar(map); } return; }
      if (/^novo-/.test(a) && this.quadroFoco) {
        const q = (map.objects || []).find((o) => o.id === this.quadroFoco), eq = E.eDe(q), tipo = a === 'novo-ilum' ? 'iluminacao' : a === 'novo-tug' ? 'tug' : 'tue';
        const esquema = a === 'novo-tri' ? (eq.sistema === 'tri' ? 'tri' : eq.sistema === 'bi' ? 'bi' : 'mono') : 'mono';
        const n = d.circuitos.filter((c) => c.quadroId === q.id).length + 1;
        d.circuitos.push({ id: 'c_' + Math.random().toString(36).slice(2, 8), quadroId: q.id, nome: (tipo === 'iluminacao' ? 'Iluminação ' : tipo === 'tug' ? 'Tomadas ' : 'Força trifásica ') + n, tipo, esquema, disjuntorA: tipo === 'iluminacao' ? 10 : tipo === 'tug' ? 20 : 32,
          fase: esquema === 'tri' ? 'RST' : esquema === 'bi' ? 'RS' : E._faseMono(d, { id: q.id, sistema: eq.sistema || 'tri' }), ligado: true, desarmado: false, rotas: [], fp: esquema === 'tri' ? 0.85 : 1 });
        if (!d.ativo) d.ativo = true;
        E.atualizar(map); return;
      }
    },
    _mudanca(e) {
      const t = e.target, k = t.dataset.campo; if (!k) return;
      const map = E.mapaAtivo(), d = E.dados(map), cid = t.dataset.c, c = cid ? d.circuitos.find((x) => x.id === cid) : null;
      if (k === 'ativo') { d.ativo = t.checked; if (!t.checked) this.setFerramenta(null); E.atualizar(map); this._luzesDeSempre(!t.checked); return; }
      if (k === 'modo') { d.modo = t.value; E.atualizar(map); return; }
      if (k === 'quadroFoco') { this.quadroFoco = t.value; return this.atualizarPainel(true); }
      if (k.startsWith('q.')) {
        const patch = k === 'q.geralA' ? { geralA: +t.value } : k === 'q.sistema' ? { sistema: t.value } : (() => { const [fn, ff] = t.value.split('/').map(Number); return { fn, ff }; })();
        E.paraTodos(this.quadroFoco, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, patch); }); E.atualizar(map); return;
      }
      if (c) {
        if (k === 'c.nome') { c.nome = t.value; c.nomeManual = true; }
        else if (k === 'c.disjuntorA') c.disjuntorA = +t.value;
        else if (k === 'c.fase') c.fase = t.value;
        else if (k === 'c.tipo') c.tipo = t.value;
        else if (k === 'c.esquema') { c.esquema = t.value; c.fase = t.value === 'tri' ? 'RST' : t.value === 'bi' ? 'RS' : 'R'; if (t.value === 'tri' && !c.fp) c.fp = 0.85; }
        else if (k === 'c.secao') c.secaoBitola = t.value ? +t.value : null;
        else if (k === 'c.fp') c.fp = Math.max(0.5, Math.min(1, +t.value || 0.85));
        else if (k === 'c.rota') { c.rotas = c.rotas || []; const r = t.dataset.r, i = c.rotas.indexOf(r); if (t.checked && i < 0) c.rotas.push(r); else if (!t.checked && i >= 0) c.rotas.splice(i, 1); }
        E.atualizar(map); return;
      }
      if (k === 'cm.rotulo' || k === 'cm.tensao') { const cm = d.comodos.find((x) => x.id === t.dataset.id); if (cm) { if (k === 'cm.rotulo') cm.rotulo = t.value || cm.rotulo; else cm.tensao = t.value ? +t.value : null; E.atualizar(map); } }
    },
    /** Simulação desligada: luminárias voltam ao comportamento de sempre (acesas) no 3D aberto. */
    _luzesDeSempre(on) {
      const eng = E._engine(); if (!eng || !on) return;
      (eng._pickMeshes || []).forEach((m) => { if (m.userData && m.userData.elMat && m.material) { if (m.material.color && m.userData.elMat.cor != null) m.material.color.setHex(m.userData.elMat.cor); if (m.material.emissive && m.userData.elMat.emis != null) { m.material.emissive.setHex(m.userData.elMat.emis); m.material.emissiveIntensity = m.userData.elMat.ei || 1; } } });
      (eng._dynamicLights || []).forEach((l) => { if (l.userData && l.userData._intensidadeOriginal !== undefined) l.intensity = l.userData._intensidadeOriginal; });
    },
  };
  E.UI = UI;
  window.EletricaUI = UI;
  // estilo compacto do painel (o CSS geral do app estica select/input a 100% e com fundo claro)
  try {
    const st = document.createElement('style');
    st.textContent = '#el-painel select,#el-painel input:not([type=checkbox]):not([type=radio]){width:auto;min-width:0;height:26px;padding:1px 6px;font-size:12px;margin:0;background:var(--bg,#14181e);color:var(--text,#e8eaed);border:1px solid var(--border,#3a414b);border-radius:5px}'
      + '#el-painel input[data-campo="c.nome"],#el-painel input[data-campo="cm.rotulo"]{flex:1;min-width:110px}#el-painel label{display:inline-flex;gap:4px;align-items:center;margin:0}#el-painel .btn{height:26px;padding:1px 8px;font-size:12px}'
      + '#el-painel .btn.danger{background:#c62828;color:#fff;border-color:#c62828}';
    document.head.appendChild(st);
  } catch (_) { /* sem DOM */ }
})();
