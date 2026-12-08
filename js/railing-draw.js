/* js/railing-draw.js — [100ª rodada] RailingDraw: inserção do Guarda-Corpo/Corrimão (CustomRailing) por "Estrutura Padrão" ou "Desenhar Livremente (Polilinha)", no mapa 2D e no "Ver em 3D".
 *
 * ESTE MÓDULO NÃO CONHECE o mapview.js nem o view3d.js: é só (1) a máquina de estados da polilinha, (2) a conversão pontos → dados do objeto (JSON `guardaCorpo.pontos`),
 * (3) os botões do cabeçalho (HTML + classe `.active`) e (4) as prévias ("linha fantasma") 2D e 3D. Cada editor liga o que precisa em poucos ganchos.
 *
 * ── COMO O MOUSE ALTERNA ENTRE O FLUXO NORMAL E O FLUXO DE DESENHO ───────────────────────────────────────────────────────────────────────────────────────
 *   FLUXO NORMAL  (sessão inativa): o clique cai nos handlers de sempre do editor (carimbar o objeto, selecionar, arrastar…).
 *   FLUXO DESENHO (sessão ativa — `RailingDraw.sessao.ativa === true`): cada editor, NO TOPO do seu handler de clique/pointerdown, pergunta
 *        `if (RailingDraw.sessao.ativa) { …capturar o ponto…; return; }`
 *      ou seja, o clique é INTERCEPTADO antes de qualquer ação normal (nada é carimbado, selecionado ou arrastado enquanto se desenha).
 *   Teclado: ao ativar, a sessão registra UM listener `keydown` em fase de CAPTURA no `document` (Enter/Esc finalizam, Backspace desfaz o último ponto) e chama
 *      stopImmediatePropagation() — assim o Esc/Enter do editor (fechar painel, concluir parede…) não dispara junto. Ao finalizar/cancelar o listener é REMOVIDO
 *      (volta 100% ao fluxo normal). Duplo clique: o 2º clique rápido (<400 ms) no mesmo lugar não vira ponto, apenas finaliza.
 *
 * COORDENADAS: pontos do mundo {x, z, y} — x e z são o plano do mapa (z = y do mapa 2D); y = altura (0 no 2D; no 3D, a superfície mirada: chão/degrau/piso).
 */
(function () {
  'use strict';
  const DUPLO_MS = 400, DUPLO_DIST = 0.15, DEDUP = 0.02, SNAP_POSTE = 0.15, ALTURA_PADRAO = 1.1, COMPRIMENTO_PADRAO = 2;
  const r3 = (n) => Math.round(n * 1000) / 1000;

  /** Estado da polilinha. Sem dependência de DOM além do listener de teclado. */
  class SessaoPolilinha {
    constructor() { this.ativa = false; this.pts = []; this.cursor = null; this._ultimoClique = null; this._cb = {}; this._tecla = null; this._teclaUp = null; this.shift = false; this.fontePostes = null; this.tolerancia = 0; }

    /** Liga o modo desenho. cb = { onChange(sessao), onFinish(pts), onCancel() }. */
    iniciar(cb) {
      this.cancelar(true);
      this.ativa = true; this.pts = []; this.cursor = null; this._ultimoClique = null; this._cb = cb || {};
      this._tecla = (e) => {   // fase de CAPTURA: tem prioridade sobre os atalhos normais do editor
        if (!this.ativa) return;
        const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;   // digitando num campo (busca de objetos etc.): Backspace/Enter/Esc são do campo
        if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.finalizar(); }
        else if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); this.desfazer(); }
      };
      document.addEventListener('keydown', this._tecla, true);
      // SHIFT segurado → o ponto/cursor trava em múltiplos de 15° em relação ao último ponto (não interrompe nenhuma tecla)
      this.shift = false;
      this._teclaShift = (e) => { if (e.key === 'Shift') { this.shift = e.type === 'keydown'; this._avisar(); } };
      document.addEventListener('keydown', this._teclaShift, true); document.addEventListener('keyup', this._teclaShift, true);
      this._avisar();
    }

    /** Clique do mouse (já convertido para o mundo). Devolve 'ponto' | 'finalizou'. */
    clicar(p, agora = (performance && performance.now ? performance.now() : Date.now()), shift) {
      if (!this.ativa) return null;
      const u = this._ultimoClique;
      if (u && agora - u.t < DUPLO_MS && Math.hypot(p.x - u.p.x, p.z - u.p.z) < DUPLO_DIST) { this.finalizar(); return 'finalizou'; }   // DUPLO CLIQUE
      this._ultimoClique = { t: agora, p: { x: p.x, z: p.z } };
      p = this.ajustar(p, shift);
      const l = this.pts[this.pts.length - 1];
      if (!l || Math.hypot(p.x - l.x, p.z - l.z) > DEDUP || Math.abs((p.y || 0) - l.y) > 0.05) this.pts.push({ x: p.x, z: p.z, y: p.y || 0, ext: p.poste === 'externo' ? (p.alvo || true) : false });
      this._avisar();
      return 'ponto';
    }

    /** Ajuste do ponto (clique e cursor): SHIFT → ângulo em múltiplos de 15° a partir do último ponto; sem shift → cola em vértice/poste já existente do traçado (um único poste, sem sobreposição). */
    ajustar(p, shift) {
      if (!p) return p;
      const sh = shift === undefined ? this.shift : shift, l = this.pts[this.pts.length - 1];
      if (sh && l) {
        const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz);
        if (d < 1e-6) return { x: p.x, z: p.z, y: p.y || 0 };
        const a = Math.round(Math.atan2(dz, dx) / (Math.PI / 12)) * (Math.PI / 12);
        return { x: l.x + Math.cos(a) * d, z: l.z + Math.sin(a) * d, y: p.y || 0 };
      }
      const CR = window.CustomRailing, esp = (CR && CR.PADRAO && CR.PADRAO.espacamentoPostes) || 1.2;
      const tol = this.tolerancia || SNAP_POSTE, cand = this.pts.map((q) => [q.x, q.z, q.y, false]);
      if (this.pts.length > 1 && CR && CR.postes) CR.postes(this.pts.map((q) => [q.x, q.z]), esp).forEach((q) => cand.push([q[0], q[1], p.y || 0, false]));
      if (this.fontePostes) { try { this.fontePostes().forEach((q) => cand.push([q[0], q[1], q[2] || 0, { id: q[3], vert: q[4], n: q[5] }])); } catch (_) { /* sem fonte */ } }   // postes de OUTROS objetos já inseridos
      let melhor = null, md = tol;
      cand.forEach((q) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < md) { md = d; melhor = q; } });
      return melhor ? { x: melhor[0], z: melhor[1], y: melhor[2] || 0, poste: melhor[3] ? 'externo' : 'proprio', alvo: melhor[3] || null } : p;
    }

    mover(p) { if (this.ativa) { this.cursor = p ? { x: p.x, z: p.z, y: p.y || 0 } : null; this._avisar(); } }
    desfazer() { if (this.ativa && this.pts.length) { this.pts.pop(); this._avisar(); } }

    /** Enter / Esc / duplo clique: com ≥ 2 pontos cria o objeto; com menos, só cancela. */
    finalizar() {
      if (!this.ativa) return;
      const pts = this.pts.slice(), cb = this._cb;
      this._encerrar();
      if (pts.length >= 2) { if (cb.onFinish) cb.onFinish(pts); } else if (cb.onCancel) cb.onCancel();
    }

    cancelar(silencioso) {
      if (!this.ativa) return;
      const cb = this._cb; this._encerrar();
      if (!silencioso && cb.onCancel) cb.onCancel();
    }

    _encerrar() {
      this.ativa = false; this.pts = []; this.cursor = null; this._ultimoClique = null;
      if (this._tecla) document.removeEventListener('keydown', this._tecla, true);
      if (this._teclaShift) { document.removeEventListener('keydown', this._teclaShift, true); document.removeEventListener('keyup', this._teclaShift, true); }
      this._tecla = null; this._teclaShift = null; this.shift = false;
      this._avisar();
    }
    _avisar() { if (this._cb && this._cb.onChange) this._cb.onChange(this); }

    /** Vértices + cursor (linha fantasma do último ponto até o mouse). */
    trajetoComCursor() { return this.cursor ? this.pts.concat([this.cursor]) : this.pts.slice(); }
  }

  const RailingDraw = {
    sessao: new SessaoPolilinha(),
    SessaoPolilinha,
    postesAuto: true,   // [112ª] colocar postes intermediários automaticamente (vale até recarregar)
    modoEscolhido: 'padrao',   // 'padrao' | 'livre' — a opção marcada no cabeçalho se mantém até recarregar a página (2D e 3D)
    modelo: 'tubular',   // modelo escolhido no cabeçalho (2D/3D): 'tubular' | 'amarelo' | 'inox' — vale para os próximos guarda-corpos criados
    ALTURA_PADRAO, COMPRIMENTO_PADRAO,

    /** pontos do mundo → campos do objeto (caixa centrada no trajeto; `guardaCorpo.pontos` em metros, relativos ao centro; `ref` = caixa original p/ escalar com o gizmo). */
    criarSpec(pts) {
      const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), ys = pts.map((p) => p.y || 0);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs), elev = Math.min(...ys);
      const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, l = Math.max(0.3, maxX - minX), d = Math.max(0.3, maxZ - minZ);
      const base = (window.CustomRailing && window.CustomRailing.PADRAO) || {};
      const md = window.CustomRailing && window.CustomRailing.aplicarModelo ? window.CustomRailing.aplicarModelo(this.modelo) : { gc: {}, cor: '#cfd4da', altura: ALTURA_PADRAO };
      return {
        x: r3(cx), y: r3(cz),
        extra: {
          forma: 'retangulo', largura: r3(l), profundidade: r3(d), altura: md.altura, elevacao: r3(elev), cor: md.cor,
          guardaCorpo: { ...base, ...md.gc, postesAuto: this.postesAuto !== false, formato: 'livre', desnivel: 0, semPostes: pts.map((p, i) => (p.ext ? i : -1)).filter((i) => i >= 0), pontos: pts.map((p) => [r3(p.x - cx), r3(p.z - cz), r3((p.y || 0) - elev)]), ref: { l: r3(l), d: r3(d) } },
        },
      };
    },

    /** ESTRUTURA PADRÃO: 2 pontos fixos, reta de 2 m centrada em (cx, cz) — o editor passa o centro da visualização atual. */
    criarPadrao(cx, cz, y = 0) {
      const h = COMPRIMENTO_PADRAO / 2;
      return this.criarSpec([{ x: cx - h, z: cz, y }, { x: cx + h, z: cz, y }]);
    },

    /** UNIR: o novo traçado N (N[0] = poste compartilhado, no FIM/INÍCIO do objeto alvo T) vira UM SÓ objeto com T (T é atualizado no lugar). Devolve false se não der. */
    unir(T, vert, N) {
      const CR = window.CustomRailing; if (!CR || !T || !N || N.length < 2) return false;
      const cam = CR.caminho(T), a = T.angulo || 0, co = Math.cos(a), si = Math.sin(a), omit = new Set((CR.cfgDe(T).semPostes) || []);
      const W = cam.map((q, i) => ({ x: T.x + q[0] * co - q[1] * si, z: T.y + q[0] * si + q[1] * co, y: (T.elevacao || 0) + q[2], ext: omit.has(i) }));
      if (vert !== 0 && vert !== W.length - 1) return false;
      const y0 = W[vert].y, novos = N.slice(1).map((q) => ({ x: q.x, z: q.z, y: q.y || 0, ext: q.ext || false }));
      const todos = vert === W.length - 1 ? W.concat(novos) : novos.slice().reverse().concat(W);
      const spec = this.criarSpec(todos), gc = spec.extra.guardaCorpo;
      Object.assign(T, { x: spec.x, y: spec.y, largura: spec.extra.largura, profundidade: spec.extra.profundidade, elevacao: spec.extra.elevacao, angulo: 0, forma: 'retangulo' });
      T.guardaCorpo = { ...(T.guardaCorpo || {}), formato: 'livre', desnivel: 0, pontos: gc.pontos, ref: gc.ref, semPostes: gc.semPostes };
      return true;
    },

    // ───────────── cabeçalho (os dois botões) ─────────────
    /** HTML dos dois botões. modo: null | 'livre'. A classe `.active` marca o modo ativo. `idPrefixo` evita ids duplicados entre 2D e 3D. */
    cabecalhoHtml(modo, idPrefixo = 'gc') {
      const MOD = (window.CustomRailing && window.CustomRailing.MODELOS) || {}, optM = Object.keys(MOD).map((k) => `<option value="${k}"${k === this.modelo ? ' selected' : ''}>${MOD[k].rotulo}</option>`).join('');
      return `<span class="gc-header-btns" style="display:inline-flex; gap:6px; align-items:center; flex-wrap:wrap">
        <select class="gc-modelo" id="${idPrefixo}-modelo" title="Tipo de guarda-corpo (vale para os próximos que você colocar)" style="max-width:230px">${optM}</select>
        <button type="button" class="btn secondary sm gc-chk${this.postesAuto !== false ? ' active' : ''}" id="${idPrefixo}-auto" aria-pressed="${this.postesAuto !== false}" title="Postes intermediários automáticos: ligado = postes extras distribuídos entre os pontos clicados; desligado = só nos pontos clicados">${this.postesAuto !== false ? '☑' : '☐'} Postes automáticos</button>
        <span class="gc-seg" role="group" aria-label="Modo de colocação (um ou outro)">
        <button type="button" class="btn secondary sm gc-btn${modo !== 'livre' ? ' active' : ''}" id="${idPrefixo}-padrao" aria-pressed="${modo !== 'livre'}" title="Estrutura pronta: clique no cenário para colocar o guarda-corpo padrão (o outro modo fica desligado)">📏 Estrutura Padrão Pronta</button>
        <button type="button" class="btn secondary sm gc-btn${modo === 'livre' ? ' active' : ''}" id="${idPrefixo}-livre" aria-pressed="${modo === 'livre'}" title="Clique ponto a ponto; Enter, Esc ou duplo clique finalizam; Backspace desfaz o último ponto">✏️ Desenhar Livremente (Polilinha)</button>
        </span>
      </span>`;
    },
    /** Liga os botões (dentro de `raiz`). `acoes` = { padrao(), livre() }. Retorna void. */
    ligarCabecalho(raiz, acoes, idPrefixo = 'gc') {
      const a = raiz.querySelector('#' + idPrefixo + '-padrao'), b = raiz.querySelector('#' + idPrefixo + '-livre');
      if (a) a.addEventListener('click', (e) => { e.stopPropagation(); acoes.padrao(); });
      if (b) b.addEventListener('click', (e) => { e.stopPropagation(); acoes.livre(); });
      const au = raiz.querySelector('#' + idPrefixo + '-auto');
      if (au) au.addEventListener('click', (e) => { e.stopPropagation(); this.postesAuto = this.postesAuto === false; au.classList.toggle('active', this.postesAuto); au.textContent = (this.postesAuto ? '☑' : '☐') + ' Postes automáticos'; au.setAttribute('aria-pressed', String(this.postesAuto)); if (acoes.auto) acoes.auto(this.postesAuto); });
      const sel = raiz.querySelector('#' + idPrefixo + '-modelo');
      if (sel) { ['click', 'mousedown', 'keydown'].forEach((ev) => sel.addEventListener(ev, (e) => e.stopPropagation())); sel.addEventListener('change', (e) => { e.stopPropagation(); this.modelo = sel.value; if (acoes.modelo) acoes.modelo(sel.value); }); }
    },
    /** Atualiza só a classe `.active` (sem refazer o HTML). */
    marcarAtivo(raiz, modo, idPrefixo = 'gc') {
      const a = raiz && raiz.querySelector('#' + idPrefixo + '-padrao'), b = raiz && raiz.querySelector('#' + idPrefixo + '-livre');
      if (a) { a.classList.toggle('active', modo !== 'livre'); a.setAttribute('aria-pressed', String(modo !== 'livre')); }
      if (b) { b.classList.toggle('active', modo === 'livre'); b.setAttribute('aria-pressed', String(modo === 'livre')); }
    },

    // ───────────── prévia 2D (canvas) ─────────────
    /** Desenha a polilinha e a linha fantasma até o cursor. `paraTela(x, z)` → {x, y} em px. */
    desenharPrevia2D(ctx, trajeto, paraTela) {
      if (!trajeto || !trajeto.length) return;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const n = this.sessao.pts.length, S = (p) => paraTela(p.x, p.z);
      // [130ª] raio da bola = raio REAL do poste do modelo escolhido (amarelo 3,5 cm; inox = prato; tubular = espessura), em pixels pelo zoom atual
      const CRr = window.CustomRailing, a0 = paraTela(0, 0), a1 = paraTela(1, 0), pxM = Math.hypot(a1.x - a0.x, a1.y - a0.y);
      const rPx = CRr && CRr.diamPoste ? Math.max(2.5, CRr.diamPoste({ modelo: this.modelo, espessura: (CRr.PADRAO && CRr.PADRAO.espessura) || 0.06 }) / 2 * pxM) : 3.5;
      const bolinha = (s, r, fill) => { ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); };
      if (trajeto.length > 1) {
        ctx.beginPath();
        trajeto.forEach((p, i) => { const s = S(p); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = 'rgba(90,170,255,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
        // postes (onde cada poste vertical será colocado), mesmo espaçamento do objeto final
        const esp = this.postesAuto === false ? 1e6 : ((window.CustomRailing && window.CustomRailing.PADRAO && window.CustomRailing.PADRAO.espacamentoPostes) || 1.2);
        const arr = trajeto.map((p) => [p.x, p.z]);
        const pp = (window.CustomRailing && window.CustomRailing.postes) ? window.CustomRailing.postes(arr, esp) : arr;
        pp.forEach((q) => bolinha(paraTela(q[0], q[1]), rPx, 'rgba(90,170,255,0.9)'));
      }
      trajeto.slice(0, n).forEach((p) => bolinha(S(p), rPx, '#ffb300'));
      if (trajeto.length > n) bolinha(S(trajeto[n]), rPx, 'rgba(90,170,255,0.55)');
      const cur = trajeto.length > n ? trajeto[n] : null;
      if (cur && cur.poste) {   // HOVER: o clique aqui usa o MESMO poste já existente (nada de 2º poste no mesmo ponto)
        const c = S(cur); ctx.beginPath(); ctx.arc(c.x, c.y, 11, 0, Math.PI * 2); ctx.strokeStyle = '#2ee66b'; ctx.lineWidth = 3; ctx.setLineDash([]); ctx.stroke();
        ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fillStyle = '#2ee66b'; ctx.fill();
      }   // GHOST: a bolinha do cursor = onde o poste será colocado
      ctx.restore();
    },

    // ───────────── prévia 3D (guarda-corpo fantasma azulado) ─────────────
    /** Ghost 3D: sem pontos → UM poste vertical no cursor; com pontos → o guarda-corpo completo (postes + hastes) até o cursor, em azul translúcido. */
    criarPrevia3D(THREE, grupo) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.45, depthWrite: false, emissive: 0x1d5fb0, emissiveIntensity: 0.4 });
      let rail = null, poste = null, sig = '';
      const base = (window.CustomRailing && window.CustomRailing.PADRAO) || {};
      const md = window.CustomRailing && window.CustomRailing.aplicarModelo ? window.CustomRailing.aplicarModelo(this.modelo) : { gc: {}, cor: '#cfd4da', altura: ALTURA_PADRAO };
      const apagar = () => { if (rail) { rail.dispose(); rail = null; } if (poste) { grupo.remove(poste); poste.geometry.dispose(); poste = null; } sig = ''; };
      return {
        atualizar(pts, cursor) {
          const todos = cursor ? pts.concat([cursor]) : pts.slice(), s = todos.map((p) => [Math.round(p.x * 20), Math.round(p.z * 20), Math.round((p.y || 0) * 20)].join(',')).join('|');
          if (s === sig) return; sig = s;
          if (rail) { rail.dispose(); rail = null; }
          if (poste) { grupo.remove(poste); poste.geometry.dispose(); poste = null; }
          if (!todos.length) return;
          if (todos.length === 1) {   // ghost inicial: um único poste vertical
            const g = new THREE.CylinderGeometry(0.025, 0.025, ALTURA_PADRAO, 12); poste = new THREE.Mesh(g, mat);
            poste.position.set(todos[0].x, (todos[0].y || 0) + ALTURA_PADRAO / 2, todos[0].z); poste.renderOrder = 999; grupo.add(poste); return;
          }
          const AR = window.AutomatedRailing; if (!AR) return;
          rail = new AR(todos.map((p) => new THREE.Vector3(p.x, p.y || 0, p.z)), {
            alturaRailing: ALTURA_PADRAO, espacamentoPostes: (RailingDraw.postesAuto !== false) ? base.espacamentoPostes : 1e6, perfilBarras: base.perfil, espessuraCorrimao: base.espessura, quantidadeBarrasIntermediarias: base.barras, material: mat,
          }, THREE);
          rail.group.traverse((o) => { o.renderOrder = 999; o.raycast = () => {}; });
          grupo.add(rail.group);
        },
        limpar() { apagar(); },
        dispose() { apagar(); mat.dispose(); },
      };
    },
  };

  // estilo do botão ativo (auto-contido: não depende do style.css)
  try {
    const st = document.createElement('style');
    st.textContent = '.gc-btn.active,.gc-chk.active{background:#ffb300 !important;color:#1b1b1b !important;border-color:#ffb300 !important;font-weight:700}' +
      '.gc-seg{display:inline-flex;border:1.5px solid #8a8f98;border-radius:8px;overflow:hidden;gap:0}.gc-seg .gc-btn{border-radius:0 !important;border:0 !important;margin:0 !important}.gc-seg .gc-btn+.gc-btn{border-left:1.5px solid #8a8f98 !important}.gc-seg .gc-btn:not(.active){opacity:.75}';
    document.head.appendChild(st);
  } catch (_) { /* sem DOM */ }
  window.RailingDraw = RailingDraw;
})();
