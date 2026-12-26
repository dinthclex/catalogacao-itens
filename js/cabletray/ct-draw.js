/* js/cabletray/ct-draw.js — [147ª rodada] CableTrayDraw: DESENHO da rota automática (polilinha 3D) de Eletrocalhas, Perfilados e Canaletas, no Mapa 2D e no "Ver em 3D".
 *
 * Mesmo desenho do RailingDraw (Guarda-Corpo): este módulo NÃO conhece o mapview.js nem o view3d.js por dentro — cada editor chama poucos ganchos:
 *   mapview: mv2dSync (ao trocar de ferramenta/objeto), mv2dClique (clique no canvas), mv2dPrevia (a cada redesenho), cabecalhoHtml/ligarCabecalho (barra de contexto);
 *   view3d:  cabecalho3D (ao trocar o objeto da hotbar), interceptar3D (clique de colocar), previa3D (a cada quadro, fantasma da rota).
 *
 * FLUXO DO MOUSE: com a sessão ativa (`CableTrayDraw.sessao.ativa`) o clique é INTERCEPTADO no topo dos handlers e vira um ponto {x, z, y}.
 *   2D: y = "Altura" do cabeçalho (altura da FACE DE BAIXO da calha acima do piso).  +/− (ou PageUp/PageDown) mudam a altura em 10 cm (Shift: 50 cm) —
 *       o próximo clique fica nessa altura; clicar no MESMO lugar do último ponto (ou apertar V) cria a SUBIDA/DESCIDA vertical ali.
 *   3D: o ponto vem da mira (raycast nas superfícies reais): no piso/tampo → piso + Altura; no teto/laje/viga → 25 cm abaixo dele; numa parede →
 *       encostado nela, na altura mirada (X, Y e Z livres). Dois pontos quase na mesma vertical (< 25 cm) viram um trecho vertical exato.
 *   Teclado (fase de CAPTURA — tem prioridade sobre os atalhos do editor): Enter/Esc/duplo clique finalizam, Backspace desfaz, Shift trava em 15°.
 */
(function () {
  'use strict';
  const CTS = () => window.CableTraySystem, CAT = window.CTCatalog, V = window.CTKernel.V;
  const DUPLO_MS = 400, DUPLO_DIST = 0.15, r3 = (n) => Math.round(n * 1000) / 1000;

  class SessaoRota {
    constructor() { this.ativa = false; this.pts = []; this.cursor = null; this.altura = 2.4; this.chave = null; this._cb = {}; this.shift = false; this._ult = null; this.tolSnap = 0.12; this.fonteSnap = null; }
    iniciar(chave, altura, cb) {
      this.cancelar(true);
      Object.assign(this, { ativa: true, pts: [], cursor: null, chave, altura, _cb: cb || {}, _ult: null, shift: false });
      this._tecla = (e) => {
        if (!this.ativa) return;
        const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
        const k = e.key, passo = e.shiftKey ? 0.5 : 0.1;
        if (k === 'Enter' || k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.finalizar(); }
        else if (k === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); this.desfazer(); }
        else if (k === '+' || k === '=' || k === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); this.mudarAltura(+passo); }
        else if (k === '-' || k === '_' || k === 'PageDown') { e.preventDefault(); e.stopImmediatePropagation(); this.mudarAltura(-passo); }
        else if (k === 'v' || k === 'V') { e.preventDefault(); e.stopImmediatePropagation(); this.vertical(); }
      };
      this._shiftFn = (e) => { if (e.key === 'Shift') { this.shift = e.type === 'keydown'; this._avisar(); } };
      document.addEventListener('keydown', this._tecla, true); document.addEventListener('keydown', this._shiftFn, true); document.addEventListener('keyup', this._shiftFn, true);
      this._avisar();
    }
    mudarAltura(d) { this.altura = Math.max(0, Math.round((this.altura + d) * 100) / 100); if (this.cursor && this.cursor._2d) this.cursor.y = this.altura; if (this._cb.onAltura) this._cb.onAltura(this.altura); this._avisar(); }
    /** Subida/descida no mesmo ponto: acrescenta um ponto na vertical do último, na altura atual. */
    vertical() { const l = this.pts[this.pts.length - 1]; if (!l || Math.abs(this.altura - l.y) < 0.05) return; const bit = this.bitAtual ? this.bitAtual() : null; this.pts.push(Object.assign({ x: l.x, z: l.z, y: this.altura }, bit ? { bit } : {})); this._avisar(); }
    /** Ajuste: Shift = 15°; cola num ponto/vértice existente; ponto quase na vertical do último vira vertical exata. */
    ajustar(p) {
      if (!p) return p;
      const l = this.pts[this.pts.length - 1];
      if (l && Math.hypot(p.x - l.x, p.z - l.z) < (p._2d ? 0.06 : 0.25) && Math.abs((p.y || 0) - l.y) > 0.05) return { ...p, x: l.x, z: l.z, vertical: true };
      if (this.shift && l) { const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); if (d > 1e-6) { const a = Math.round(Math.atan2(dz, dx) / (Math.PI / 12)) * (Math.PI / 12); return { ...p, x: l.x + Math.cos(a) * d, z: l.z + Math.sin(a) * d }; } }
      const cand = this.pts.map((q) => [q.x, q.z, q.y]);
      if (this.fonteSnap) { try { this.fonteSnap().forEach((q) => cand.push(q)); } catch (_) { /* sem fonte */ } }
      let melhor = null, md = this.tolSnap;
      cand.forEach((q) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < md) { md = d; melhor = q; } });
      return melhor ? { ...p, x: melhor[0], z: melhor[1], y: p._2d ? p.y : (melhor[2] != null ? melhor[2] : p.y), snap: true } : p;
    }
    clicar(p, agora = performance.now()) {
      if (!this.ativa || !p) return null;
      const u = this._ult;
      if (u && agora - u.t < DUPLO_MS && Math.hypot(p.x - u.p.x, p.z - u.p.z) < DUPLO_DIST) { this.finalizar(); return 'finalizou'; }
      this._ult = { t: agora, p: { x: p.x, z: p.z } };
      p = this.ajustar(p);
      const l = this.pts[this.pts.length - 1];
      const bit = this.bitAtual ? this.bitAtual() : null;   // [149ª] hidráulica: bitola ativa no clique (trocar no meio do desenho → redução automática)
      if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 0.01 || Math.abs(p.y - l.y) > 0.02) this.pts.push(Object.assign({ x: r3(p.x), z: r3(p.z), y: r3(p.y || 0) }, p.nw ? { nw: p.nw } : {}, p.sup ? { sup: p.sup } : {}, bit ? { bit } : {}));   // nw = normal da parede mirada (3D)
      this._avisar(); return 'ponto';
    }
    mover(p) { if (this.ativa) { this.cursor = p; this._avisar(); } }
    desfazer() { if (this.ativa && this.pts.length) { this.pts.pop(); this._avisar(); } }
    finalizar() { if (!this.ativa) return; const pts = this.pts.slice(), cb = this._cb; this._encerrar(); if (pts.length >= 2) { if (cb.onFinish) cb.onFinish(pts); } else if (cb.onCancel) cb.onCancel(); }
    cancelar(silencioso) { if (!this.ativa) return; const cb = this._cb; this._encerrar(); if (!silencioso && cb.onCancel) cb.onCancel(); }
    _encerrar() {
      this.ativa = false; this.pts = []; this.cursor = null; this._ult = null;
      if (this._tecla) document.removeEventListener('keydown', this._tecla, true);
      if (this._shiftFn) { document.removeEventListener('keydown', this._shiftFn, true); document.removeEventListener('keyup', this._shiftFn, true); }
      this._tecla = this._shiftFn = null; this.shift = false; this._avisar();
    }
    _avisar() { if (this._cb && this._cb.onChange) this._cb.onChange(this); }
    trajetoComCursor() { return this.cursor ? this.pts.concat([this.ajustar(this.cursor)]) : this.pts.slice(); }
  }

  const CableTrayDraw = {
    sessao: new SessaoRota(),
    SessaoRota,

    trata(chave) { return CTS() && CTS().ehCT(chave); },
    /** Sessão de desenho ativa no MAPA 2D (o mapview suprime ghost/hover/arraste enquanto isso). */
    ativo2D() { return this.sessao.ativa && this.sessao._dono === 'mv'; },
    ehRota(chave) { return CTS() && CTS().ehRota(chave); },
    familia(chave) { return CTS().familiaDe(chave); },
    /** [149ª] Família de tubo (eletroduto / água fria / água quente / acessórios hidráulicos)? */
    ehTubo(chave) { return !!(window.CTTubos && window.CTTubos.ehTubo(this.familia(chave))); },
    alturaPadrao(fam) { return CTS().ESTADO.rota.altura[fam] != null ? CTS().ESTADO.rota.altura[fam] : 2.4; },

    /** JSON `calha` da próxima rota/peça da família (cabeçalho) + opções da rota. */
    calhaAtual(chave) {
      const fam = this.familia(chave), E = CTS().ESTADO;
      if (fam === 'fixacao') return {};
      const c = Object.assign({}, E[fam]);
      if (this.ehRota(chave) && this.ehTubo(chave)) {   // [149ª] tubos: instalação/abraçadeira do cabeçalho; espaçamento padrão da família (1,0 m / 1,2 m)
        Object.assign(c, { fixacao: E.rota.fixacao });
        if (E.rota.instalacao && fam === 'eletroduto') c.instalacao = E.rota.instalacao;
        if (E.rota.abracadeira) c.abracadeira = fam === 'eletroduto' || E.rota.abracadeira !== 'cunha' ? E.rota.abracadeira : 'D';
      } else if (this.ehRota(chave)) Object.assign(c, { espacamento: E.rota.espacamento, fixacao: E.rota.fixacao, terminais: E.rota.terminais, emendas: E.rota.emendas, suporte: E.rota.suporte || 'auto' });
      return c;
    },

    /** Pontos do mundo → spec do objeto (Mapping.addObject). */
    criarSpec(chave, pts) {
      const c = this.calhaAtual(chave);
      // [147ª] CANALETA mirada numa PAREDE (3D): monta "de lado" — base encostada na parede, abertura para o ambiente. O lado (ladoParede) é o que faz
      //   a normal da calha n = ±(UP × d) apontar para FORA da parede: sinal de (UP × d)·nParede no 1º trecho horizontal (d = direção do trecho).
      if (this.familia(chave) === 'canaleta' && pts.filter((p) => p.sup === 'teto').length * 2 > pts.length) c.orientacao = 'invertida';   // [148ª] canaleta no teto
      else if (this.familia(chave) === 'canaleta') {
        const iw = pts.findIndex((p) => p.nw);
        if (iw >= 0) {
          let d = null;
          for (let i = 0; i < pts.length - 1 && !d; i++) { const dx = pts[i + 1].x - pts[i].x, dz = pts[i + 1].z - pts[i].z; if (Math.hypot(dx, dz) > 0.05) d = [dx, dz]; }
          if (d) { const sx = d[1], sz = -d[0], nw = pts[iw].nw; c.orientacao = 'parede'; c.ladoParede = sx * nw[0] + sz * nw[1] >= 0 ? 1 : -1; }
        }
      }
      if (this.ehTubo(chave)) {   // [149ª] bitola de cada trecho (hidráulica) — só grava a lista se houver troca no meio do traçado
        const bits = pts.map((p) => p.bit || c.medida);
        if (pts.length > 1) c.medida = bits[1];
        if (bits.slice(1).some((b) => b !== bits[1])) c.bitolas = bits;
      }
      const R = CAT.resolver(c), spec = CTS().specDeRota(pts.map((p) => ({ x: p.x, z: p.z, y: p.y })), c, R.W, R.H);
      // [149ª] tubos: normal da superfície mirada em cada ponto (parede → horizontal; teto → para baixo) — frente das caixas/conduletes e lado das abraçadeiras
      if (this.ehTubo(chave) && pts.some((p) => p.nw || p.sup === 'teto')) spec.extra.calha.nn = pts.map((p) => (p.nw ? [p.nw[0], 0, p.nw[1]] : p.sup === 'teto' ? [0, -1, 0] : null));
      // [148ª] normal da parede mirada (3D) nos pontos — dica de abertura dos trechos verticais (para fora da parede)
      const nv = pts.filter((p) => p.nw).map((p) => [Math.round((p.x - spec.x) * 1000) / 1000, Math.round((p.z - spec.y) * 1000) / 1000, p.nw[0], p.nw[1]]);
      if (nv.length) spec.extra.calha.nv = nv;
      return spec;
    },

    // ─────────────── cabeçalho (2D e 3D) ───────────────
    cabecalhoHtml(chave, pre = 'ctx-ct') {
      const fam = this.familia(chave), E = CTS().ESTADO, e = CAT.porChave(chave);
      if (this.ehTubo(chave)) return window.CTTubos.cabecalhoHtml(fam, E, this.ehRota(chave), pre, this.sessao.ativa && this.sessao.chave === chave ? this.sessao : null, this.alturaPadrao(fam));   // [149ª]
      if (fam === 'fixacao') return `<span class="map2d-toolctx-info" style="font-size:11px">🔧 ${e ? e.peca.rotulo : ''} — clique para colocar · nas rotas automáticas os suportes já vêm sozinhos</span>`;
      const F = CAT.FAMILIAS[fam], cur = E[fam], R = CAT.resolver(cur);
      const T = CTS().TITULOS || {}, opt = (lista, sel) => lista.map(([v, r, t]) => `<option value="${v}"${v === sel ? ' selected' : ''}${t ? ` title="${t}"` : ''}>${r}</option>`).join('');
      const subs = Object.keys(F.subtipos).map((k) => [k, F.subtipos[k].rotulo, T.subtipo ? T.subtipo(fam, k) : '']), meds = CAT.medidasDe(fam, R.subtipo).map((m) => [m, m.replace('x', '×'), T.medida ? T.medida(m) : '']);
      // [148ª] titles explicativos em todos os campos (medida: "150 mm de largura × 100 mm de altura"; o que é largura e o que é extensão)
      let h = `<span class="ct-header" style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
        <select id="${pre}-sub" title="Tipo de ${F.rotulo.toLowerCase()} (vale para as próximas peças/rotas). ${T.subtipo ? T.subtipo(fam, R.subtipo) : ''}" style="max-width:210px">${opt(subs, R.subtipo)}</select>
        <select id="${pre}-med" title="${T.medida ? T.medida(R.medida) + '. ' : ''}${T.geral || ''}">${opt(meds, R.medida)}</select>
        <button type="button" class="btn secondary sm ct-chk${R.tampa ? ' active' : ''}" id="${pre}-tampa" title="${R.tampa ? 'Com tampa de encaixe — clique para colocar as próximas SEM tampa' : 'Sem tampa — clique para colocar as próximas COM tampa de encaixe'}">${R.tampa ? '☑' : '☐'} Tampa</button>`;
      if (fam === 'eletrocalha') h += `<select id="${pre}-curvas" title="Curvas da eletrocalha: com recortes a 45° (trechos retos em meia-esquadria — padrão) ou lisas (em arco).">${opt([['chanfro', 'Curvas 45°', 'Recortes a 45° (meia-esquadria): 90° = 2 recortes de 45°.'], ['raio', 'Curvas lisas', 'Curva contínua em arco (raio constante).']], R.curvas)}</select>`;
      if (this.ehRota(chave)) {
        const alt = this.sessao.ativa && this.sessao.chave === chave ? this.sessao.altura : this.alturaPadrao(fam);
        h += `<label title="Altura da face de baixo da ${F.rotulo.toLowerCase()} acima do piso (2D). Durante o desenho: + / − mudam 10 cm (Shift: 50 cm); V ou clicar no mesmo ponto = subida/descida." style="display:inline-flex;gap:4px;align-items:center;font-size:12px">Altura <input type="number" step="0.05" min="0" id="${pre}-alt" value="${alt.toFixed(2)}" style="width:62px"> m</label>
        ${fam === 'canaleta' ? '' : `<select id="${pre}-sup" title="Suporte usado nos trechos retos: Automático escolhe pela superfície (teto → suspensão, parede/pilar → mão francesa, piso → pedestal); os demais valem quando a superfície que exigem estiver perto.">${opt(CAT.PREFERENCIAS_SUPORTE, E.rota.suporte || 'auto')}</select>`}
        <select id="${pre}-fix" title="Como os suportes encontram onde se fixar: raycaster (procura teto, viga, parede, pilar e piso reais perto de cada suporte; sem nada perto fica 'no ar'), altura do andar (suspensão até o teto do andar) ou sem suportes.">${opt([['raycast', '🔎 Fixação: raycaster'], ['andar', '🏢 Fixação: altura do andar'], ['nenhuma', '⛔ Sem suportes']], E.rota.fixacao)}</select>
        <label title="Distância máxima entre suportes (m)" style="display:inline-flex;gap:4px;align-items:center;font-size:12px">a cada <input type="number" step="0.1" min="0.5" max="3" id="${pre}-esp" value="${E.rota.espacamento}" style="width:52px"> m</label>
        <span class="map2d-toolctx-info" style="font-size:11px">✏️ ${this.sessao.ativa ? (this.sessao.pts.length ? this.sessao.pts.length + ' ponto(s) · ' : '') + 'clique ponto a ponto · + / − altura · V sobe/desce · Enter, Esc ou duplo clique finalizam · Backspace desfaz' : 'clique na grade para começar a rota'}</span>`;
      } else h += `<span class="map2d-toolctx-info" style="font-size:11px">clique para colocar a peça avulsa</span>`;
      // [377ª] encaixar uma peça na outra, boca com boca (ct-montar-377.js)
      if (window.CTMontar377) h += `<button type="button" class="btn secondary sm" id="${pre}-montar" title="Escolher as peças numa barra e encaixar uma na outra, com subidas, descidas, andares e suportes">🧩 Montar peça por peça</button>`;
      return h + '</span>';
    },
    ligarCabecalho(raiz, chave, pre = 'ctx-ct', aoMudar) {
      const fam = this.familia(chave), E = CTS().ESTADO; if (fam === 'fixacao') return;
      if (this.ehTubo(chave)) { window.CTTubos.ligarCabecalho(raiz, fam, E, pre, aoMudar, this.sessao); return; }   // [149ª]
      const q = (s) => raiz.querySelector('#' + pre + '-' + s), para = (el) => ['click', 'mousedown', 'keydown', 'pointerdown'].forEach((ev) => el && el.addEventListener(ev, (e) => e.stopPropagation()));
      ['sub', 'med', 'alt', 'fix', 'esp', 'curvas', 'sup', 'montar'].forEach((k) => para(q(k)));
      q('montar')?.addEventListener('click', (e) => { e.stopPropagation(); if (/^v3d/.test(pre)) CTMontar377.abrir3D(null, fam); else CTMontar377.abrir2D(null, fam); });   // [377ª]
      q('curvas')?.addEventListener('change', (e) => { E[fam].curvas = e.target.value; if (aoMudar) aoMudar('curvas'); });
      q('sup')?.addEventListener('change', (e) => { E.rota.suporte = e.target.value; if (aoMudar) aoMudar('sup'); });
      q('sub')?.addEventListener('change', (e) => { const lista = CAT.medidasDe(fam, e.target.value); E[fam].subtipo = e.target.value; if (lista.indexOf(E[fam].medida) < 0) E[fam].medida = lista[0]; if (fam === 'canaleta') E[fam].tampa = e.target.value === 'lisa'; if (aoMudar) aoMudar('sub'); });
      q('med')?.addEventListener('change', (e) => { E[fam].medida = e.target.value; if (aoMudar) aoMudar('med'); });
      q('tampa')?.addEventListener('click', (e) => { e.stopPropagation(); E[fam].tampa = !E[fam].tampa; if (aoMudar) aoMudar('tampa'); });
      q('alt')?.addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return; E.rota.altura[fam] = Math.max(0, v); if (this.sessao.ativa) this.sessao.altura = Math.max(0, v); if (aoMudar) aoMudar('alt'); });
      q('fix')?.addEventListener('change', (e) => { E.rota.fixacao = e.target.value; if (aoMudar) aoMudar('fix'); });
      q('esp')?.addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) E.rota.espacamento = Math.max(0.5, Math.min(3, v)); if (aoMudar) aoMudar('esp'); });
    },

    // ─────────────── prévia 2D ───────────────
    /** Desenha a rota em andamento (faixa na largura real + vértices + altura de cada ponto). `paraTela(x, z)` → {x, y}. */
    desenharPrevia2D(ctx, prev, paraTela) {
      const pts = prev.pts; if (!pts || !pts.length) return;
      const S = (p) => paraTela(p.x, p.z), a0 = paraTela(0, 0), a1 = paraTela(1, 0), z = Math.hypot(a1.x - a0.x, a1.y - a0.y);
      ctx.save();
      if (pts.length > 1) {
        // objeto temporário: o MESMO desenho da rota final (barras, curvas, subidas, suportes)
        const spec = this.criarSpec(prev.chave, pts), tmp = Object.assign({ id: '__ct_previa__', tipo: prev.chave, x: spec.x, y: spec.y }, spec.extra);
        const c = paraTela(tmp.x, tmp.y); ctx.translate(c.x, c.y);
        try { CTS().desenharRota2D(ctx, tmp, z, { fill: 'rgba(90,170,255,0.45)', stroke: 'rgba(40,110,210,0.95)', semRotulo: false }); } catch (e) { /* trecho degenerado */ }
        ctx.setTransform(ctx.getTransform().a, 0, 0, ctx.getTransform().d, 0, 0);
        ctx.restore(); ctx.save();
      }
      pts.forEach((p, i) => {
        const s = S(p), ult = i === pts.length - 1 && prev.temCursor;
        ctx.beginPath(); ctx.arc(s.x, s.y, ult ? 4 : 5, 0, Math.PI * 2); ctx.fillStyle = ult ? 'rgba(90,170,255,0.8)' : '#ffb300'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        if (z > 14) { ctx.font = '11px sans-serif'; ctx.fillStyle = '#10141a'; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; const t = 'h ' + p.y.toFixed(2); ctx.strokeText(t, s.x + 7, s.y - 7); ctx.fillText(t, s.x + 7, s.y - 7); }
      });
      const cur = prev.temCursor ? pts[pts.length - 1] : null;
      if (cur && cur.snap) { const c = S(cur); ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.strokeStyle = '#2ee66b'; ctx.lineWidth = 3; ctx.stroke(); }
      if (cur && cur.vertical) { const c = S(cur); ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#1b1f24'; ctx.fillText('↕ subida/descida', c.x + 10, c.y + 14); }
      ctx.restore();
    },

    // ─────────────── MAPA 2D (mapview) ───────────────
    /** Chamado de `_updateToolCtx`: liga/religa a sessão quando o objeto armado é uma ROTA; cancela quando sai dela. Devolve true se religou (o chamador dá return). */
    mv2dSync(mv) {
      const S = this.sessao, chave = mv._ptool === 'objects' && typeof mv._objectStampType === 'string' ? mv._objectStampType : null;
      if (S.ativa && S._dono === 'mv' && (!chave || !this.ehRota(chave) || chave !== S.chave)) S.cancelar(true);
      if (chave && this.ehRota(chave) && !S.ativa && !(mv._activeLayerLocked && mv._activeLayerLocked())) { this._iniciar2D(mv, chave); return true; }
      return false;
    },
    _iniciar2D(mv, chave) {
      const S = this.sessao, fam = this.familia(chave);
      S.iniciar(chave, this.alturaPadrao(fam), {
        onFinish: (pts) => { this._criar2D(mv, chave, pts); this._iniciar2D(mv, chave); },
        onCancel: () => { if (mv._ptool === 'objects' && mv._objectStampType === chave) this._iniciar2D(mv, chave); else mv._updateToolCtx && mv._updateToolCtx(); },
        onChange: () => { mv._redrawDirty = true; this._atualizarInfo2D(mv); },
        onAltura: (h) => { CTS().ESTADO.rota.altura[fam] = h; const el = mv._container && mv._container.querySelector('#toolctx-ct-alt'); if (el) el.value = h.toFixed(2); },
      });
      S._dono = 'mv';
      S.bitAtual = this._bitAtual(chave);
      S.fonteSnap = () => this._verticesExistentes(mv._map, fam);
      mv._updateToolCtx && mv._updateToolCtx();
    },
    /** [149ª] Hidráulica: a bitola ativa do cabeçalho é gravada em cada ponto clicado. */
    _bitAtual(chave) { const fam = this.familia(chave), F = CAT.FAMILIAS[fam]; return F && F.hidraulico ? () => CTS().ESTADO[fam].medida : null; },
    _atualizarInfo2D(mv) {
      const el = mv._container && mv._container.querySelector('.ct-header .map2d-toolctx-info'); if (!el) return;
      const S = this.sessao; el.textContent = '✏️ ' + (S.pts.length ? S.pts.length + ' ponto(s) · ' : '') + 'clique ponto a ponto · + / − altura (' + S.altura.toFixed(2) + ' m) · V sobe/desce · Enter, Esc ou duplo clique finalizam · Backspace desfaz';
    },
    _verticesExistentes(map, fam) {
      const out = []; ((map && map.objects) || []).forEach((o) => { if (CTS().ehRota(o.tipo) && CTS().familiaDe(o.tipo) === fam) CTS().pontosMundo(o).forEach((p) => out.push([p.x, p.z, p.y])); });
      try { if (window.CTMontarN && CTMontarN.FAMILIAS.includes(fam) && map) CTMontarN.rede(map, fam).forEach((b) => { if (!b.com && !b.rota) out.push([b.p[0], b.p[2], b.p[1]]); }); } catch (_) { /* sem peças */ }   // [377ª] a rota também começa e termina nas bocas das peças montadas
      return out;
    },
    _mundoDoEvento2D(mv, e) {
      const cv = mv._container.querySelector('#map-canvas'), r = cv.getBoundingClientRect();
      const w = mv._renderer.screenToWorld((e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height));
      return { x: w.x, z: w.y, y: this.sessao.altura, _2d: true };
    },
    /** Clique no canvas com a sessão ativa: vira ponto. */
    mv2dClique(mv, e) {
      const S = this.sessao; if (!S.ativa || S._dono !== 'mv') return false;
      S.tolSnap = Math.max(0.05, 9 / Math.max(1, (mv._renderer.view && mv._renderer.view.zoom) || 32));
      S.clicar(this._mundoDoEvento2D(mv, e));
      return true;
    },
    /** A cada redesenho: cursor + dados da prévia (ou null). Também empurra o fantasma para o "Ver em 3D" aberto ao lado (Workspace). */
    mv2dPrevia(mv) {
      const S = this.sessao; if (!S.ativa || S._dono !== 'mv') { this._ghost3DDe2D(null); return null; }
      if (mv._mouseScreen) { const w = mv._renderer.screenToWorld(mv._mouseScreen.x, mv._mouseScreen.y); S.cursor = { x: w.x, z: w.y, y: S.altura, _2d: true }; }
      const pts = S.trajetoComCursor(), prev = { chave: S.chave, pts, temCursor: !!S.cursor };
      this._ghost3DDe2D(pts.length ? prev : null);
      return prev;
    },
    _criar2D(mv, chave, pts) {
      if (!mv._map || !window.Mapping) return;
      const spec = this.criarSpec(chave, pts);
      const o = Mapping.addObject(mv._map, spec.x, spec.y, chave, Object.assign({}, spec.extra, { layerId: mv._activeLayerId }));
      if (o && o.id) { mv._colocadosRecentes = (mv._colocadosRecentes || []).filter((c) => Date.now() - c.t < 700); mv._colocadosRecentes.push({ id: o.id, t: Date.now() }); }
      mv._saveMap && mv._saveMap();
      if (window.Utils && Utils.toast) Utils.toast(CAT.FAMILIAS[this.familia(chave)].rotulo + ': rota criada ✓ (barras, conexões, emendas e suportes automáticos)', { type: 'ok', duration: 2200 });
    },
    /** Workspace: fantasma da rota em andamento no 2D também no "Ver em 3D" ao lado (mesmo mapa). */
    _ghost3DDe2D(prev) {
      const v = window.View3D, mv = window.MapView;
      if (!v || !v._engine || !v._engine._ready || !v._map || !mv || !mv._map || v._map.id !== mv._map.id) { if (this._g3) this._g3.limpar(); return; }
      if (!prev || prev.pts.length < 2) { if (this._g3) this._g3.limpar(); return; }
      if (!this._g3 || this._g3.eng !== v._engine) { if (this._g3) this._g3.dispose(); this._g3 = this.criarFantasma3D(v._engine); }
      this._g3.atualizar(prev.chave, prev.pts, null, !!prev.temCursor);
    },

    // ─────────────── fantasma 3D (rota translúcida até o cursor) ───────────────
    /** Rota temporária translúcida (fantasma) até o cursor.
     *  [148ª rodada] OTIMIZADO — pedido: "otimize o sistema de ghost do 3D, pois acaba ficando mais lento quando avança na colocação das eletrocalhas [...]
     *  Depois que elas são inseridas fica bem mais rápido [...] implemente como se já estivessem no cenário". CAUSA RAIZ: a cada movimento da mira a rota
     *  INTEIRA (todos os pontos já clicados) era refeita do zero — geometria de todas as barras/curvas + materiais novos (e o descarte dos antigos) — então
     *  o custo crescia a cada ponto. Agora o fantasma tem DUAS rotas:
     *    • FIXA: os pontos já clicados até o MEIO do último trecho — montada UMA vez por clique (fica parada, como se já estivesse no cenário);
     *    • CAUDA: do meio do último trecho → último ponto → cursor — só 2 trechos e 1 conexão, refeita a cada movimento (custo constante).
     *  Sem emendas, terminais e suportes (só a calha e as conexões) e com UM jogo de materiais translúcidos compartilhado (não é recriado a cada quadro). */
    criarFantasma3D(engine) {
      const THREE = engine.THREE, self = this; let fixa = null, cauda = null, sigFixa = '', sigCauda = '', marca = null, mats = null, sigMats = '';
      const pronto = (g) => g.traverse((m) => { if (m.isMesh) { m.renderOrder = 998; m.raycast = () => {}; m.castShadow = false; m.receiveShadow = false; } });
      const materiais = (cfgCalha) => {
        const sg = JSON.stringify(cfgCalha);
        if (mats && sg === sigMats) return mats;
        if (mats) Object.values(mats).forEach((m) => m.dispose && m.dispose());
        mats = window.CTPieces.materiais(THREE, CAT.resolver(cfgCalha), { barato: true });
        Object.values(mats).forEach((mt) => { mt.transparent = true; mt.opacity = 0.55; mt.depthWrite = false; if (mt.emissive) { mt.emissive.setHex(0x1d5fb0); mt.emissiveIntensity = 0.35; } else if (mt.color) mt.color.lerp(new THREE.Color(0x5aa9ff), 0.35); });
        sigMats = sg; return mats;
      };
      const rota = (atual, cfgCalha, pts) => {
        if (pts.length < 2) { if (atual) atual.dispose(); return null; }
        if (atual && atual._famFantasma !== cfgCalha.familia) { atual.dispose(); atual = null; }   // [149ª] trocou de família → outra classe de rota
        const r = atual || CTS().novaRota(THREE, { calha: cfgCalha, suportes: false, terminais: false, emendas: false, pontas: 'livre', mats: materiais(cfgCalha) });
        r._famFantasma = cfgCalha.familia;
        if (!atual) engine.scene.add(r.group);
        r.setConfig(cfgCalha); r.opc.mats = materiais(cfgCalha); r.opc.terminais = false; r.opc.emendas = false; r.opc.suportes = false;
        r.opc.bitolas = pts.some((p) => p.bit) ? pts.map((p) => p.bit || null) : null;   // [149ª] hidráulica: redução aparece já no fantasma
        r.updateRoute(pts.map((p) => [p.x, p.y, p.z])); pronto(r.group);
        return r;
      };
      const q = (p) => [Math.round(p.x * 50), Math.round(p.y * 50), Math.round(p.z * 50)].join(',');
      return {
        eng: engine,
        /** pts = pontos clicados + (se temCursor) o cursor no fim. */
        atualizar(chave, pts, cursor, temCursor = true) {
          const cfgCalha = self.calhaAtual(chave), sc = JSON.stringify(cfgCalha) + chave;
          const fixos = temCursor ? pts.slice(0, -1) : pts.slice(), cur = temCursor ? pts[pts.length - 1] : null;
          // parte fixa: até o meio do último trecho clicado
          let corte = null, ptsFixa = [];
          if (fixos.length >= 2 && cur) { const a = fixos[fixos.length - 2], b = fixos[fixos.length - 1]; corte = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }; ptsFixa = fixos.slice(0, -1).concat([corte]); }
          else if (!cur) ptsFixa = fixos;
          const sf = sc + '|' + ptsFixa.map(q).join(';');
          if (sf !== sigFixa) { sigFixa = sf; fixa = rota(fixa, cfgCalha, ptsFixa); }
          // cauda: (meio do último trecho) → último ponto → cursor
          const ptsCauda = !cur ? [] : (corte ? [corte, fixos[fixos.length - 1], cur] : fixos.concat([cur]));
          const sca = sc + '|' + ptsCauda.map(q).join(';');
          if (sca !== sigCauda) { sigCauda = sca; cauda = rota(cauda, cfgCalha, ptsCauda); }
          // marcador do cursor: esfera + linha até o piso (noção de profundidade/altura)
          const c = cursor;
          if (c) {
            if (!marca) {
              marca = new THREE.Group();
              const esf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffb300, depthTest: false })); esf.renderOrder = 999;
              const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)]), ln = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0xffb300, dashSize: 0.08, gapSize: 0.06, depthTest: false }));
              ln.computeLineDistances(); ln.renderOrder = 999; marca.add(esf); marca.add(ln); marca.userData.ln = ln; engine.scene.add(marca);
              marca.traverse((o) => { o.raycast = () => {}; });
            }
            marca.visible = true; marca.position.set(c.x, c.y, c.z); marca.userData.ln.scale.y = Math.max(0.01, c.y);
          } else if (marca) marca.visible = false;
        },
        limpar() { if (fixa) { fixa.dispose(); fixa = null; } if (cauda) { cauda.dispose(); cauda = null; } sigFixa = sigCauda = ''; if (marca) marca.visible = false; },
        dispose() {
          this.limpar();
          if (mats) { Object.values(mats).forEach((m) => m.dispose && m.dispose()); mats = null; sigMats = ''; }
          if (marca) { marca.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); if (marca.parent) marca.parent.remove(marca); marca = null; }
        },
      };
    },

    // ─────────────── VER EM 3D (view3d) ───────────────
    _chave3D(v) { const e = v._buildTool === 'objeto' && (v._objectCatalog || [])[v._objectIndex]; return e && this.trata(e.key) ? e.key : null; },
    /** Chamado de `_renderHotbar`: mostra/esconde o cabeçalho flutuante; liga a sessão quando o objeto armado é uma rota. */
    cabecalho3D(v) {
      if (!v || !v._container) return;
      const chave = this._chave3D(v), S = this.sessao;
      if (S.ativa && S._dono === 'v3d' && (!chave || chave !== S.chave)) { S.cancelar(true); }
      let el = v._container.querySelector('#v3d-ct-header');
      if (this._g3d && !S.ativa && (!chave || !this.ehRota(chave))) this._g3d.limpar();   // fora da rota: some o fantasma e o marcador da mira
      if (!chave) { if (el) el.style.display = 'none'; return; }
      if (this.ehRota(chave) && !S.ativa) this._iniciar3D(v, chave);
      if (!el) {
        el = document.createElement('div'); el.id = 'v3d-ct-header';
        el.style.cssText = 'position:absolute; top:56px; left:50%; transform:translateX(-50%); z-index:60; display:flex; gap:8px; align-items:center; flex-wrap:wrap; justify-content:center; padding:6px 10px; border-radius:10px; background:rgba(20,24,32,0.86); border:1px solid rgba(255,255,255,0.18); color:#fff; font-size:12px; max-width:min(96vw,1100px)';
        (v._container.querySelector('#v3d-hotbar')?.parentElement || v._container).appendChild(el);
      }
      el.style.display = 'flex';
      const e = CAT.porChave(chave);
      el.innerHTML = `<b style="white-space:nowrap">${e ? e.peca.rotulo : chave}</b>` + this.cabecalhoHtml(chave, 'v3d-ct');
      this.ligarCabecalho(el, chave, 'v3d-ct', () => this.cabecalho3D(v));
    },
    _iniciar3D(v, chave) {
      const S = this.sessao, fam = this.familia(chave);
      if (this._lockFn) document.removeEventListener('pointerlockchange', this._lockFn);
      this._lockFn = () => { if (!document.pointerLockElement && S.ativa && S._dono === 'v3d') S.finalizar(); };
      document.addEventListener('pointerlockchange', this._lockFn);
      S.iniciar(chave, this.alturaPadrao(fam), {
        onFinish: async (pts) => { await this._criar3D(v, chave, pts); if (this._chave3D(v) === chave) this._iniciar3D(v, chave); this.cabecalho3D(v); },
        onCancel: () => { if (this._g3d) this._g3d.limpar(); if (this._chave3D(v) === chave) this._iniciar3D(v, chave); this.cabecalho3D(v); },
        onChange: () => { const el = v._container && v._container.querySelector('#v3d-ct-header .map2d-toolctx-info'); if (el) el.textContent = '✏️ ' + (S.pts.length ? S.pts.length + ' ponto(s) · ' : '') + 'mire e clique ponto a ponto (piso, teto, parede) · + / − altura no piso (' + S.altura.toFixed(2) + ' m) · V sobe/desce · Enter/Esc finalizam · Backspace desfaz'; },
        onAltura: (h) => { CTS().ESTADO.rota.altura[fam] = h; const el = v._container && v._container.querySelector('#v3d-ct-alt'); if (el) el.value = h.toFixed(2); },
      });
      S._dono = 'v3d';
      S.bitAtual = this._bitAtual(chave);
      S.fonteSnap = () => this._verticesExistentes(v._map, fam);
      S.tolSnap = 0.15;
    },
    /** Ponto 3D da mira: raycast nas superfícies reais (piso, paredes, tetos, objetos que não sejam eletrocalhas). */
    pontoDaMira(v) {
      const eng = v._engine, ray = eng && eng.centerRay && eng.centerRay(v._camera); if (!ray || !eng.THREE) return null;
      const THREE = eng.THREE, rc = this._rc || (this._rc = new THREE.Raycaster());
      rc.set(new THREE.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new THREE.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize()); rc.far = 200;
      const alvos = (eng._pickMeshes || []).filter((m) => { const k = m.userData && m.userData.pick; return k && !(k.ref && CTS().ehCT(k.ref.tipo)); });
      const h = rc.intersectObjects(alvos, false)[0];
      const fam = this.familia(this.sessao.chave || 'ct-ec-rota'), R = CAT.resolver(CTS().ESTADO[fam] || {}), H = R.H + (R.tampa ? R.t : 0), tubo = !!R.tubo;
      let p;
      if (!h) { const f = eng.raycastFloor && eng.raycastFloor(ray.origin, ray.dir); if (!f) return null; p = { x: f.x, y: this.sessao.altura, z: f.z }; }
      else {
        const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        if (nrm.y > 0.7) p = { x: h.point.x, y: h.point.y + this.sessao.altura, z: h.point.z };                       // piso/tampo: + altura de instalação
        else if (nrm.y < -0.7 && tubo) p = { x: h.point.x, y: h.point.y - R.D / 2 - 0.012, z: h.point.z, sup: 'teto' };   // [149ª] tubo: preso no teto (abraçadeira), eixo logo abaixo
        else if (nrm.y < -0.7) p = fam === 'canaleta' ? { x: h.point.x, y: h.point.y - 0.002, z: h.point.z, sup: 'teto' }   // [148ª] canaleta: colada no teto, abertura para baixo
          : { x: h.point.x, y: h.point.y - H - 0.25, z: h.point.z };                                                     // teto/laje/viga: 25 cm abaixo
        else {   // parede/pilar: encostado, na altura mirada (canaleta: base COLADA na parede — monta de lado, ver criarSpec; demais: 5 cm de folga p/ a mão francesa)
          const hn = Math.hypot(nrm.x, nrm.z) || 1, nx = nrm.x / hn, nz = nrm.z / hn, off = fam === 'canaleta' ? 0.002 : tubo ? R.D / 2 + 0.012 : R.W / 2 + 0.05;   // [149ª] tubo: eixo a meio diâmetro + abraçadeira da parede
          p = { x: h.point.x + nx * off, y: h.point.y, z: h.point.z + nz * off, nw: [r3(nx), r3(nz)] };
        }
      }
      return Object.assign({ x: r3(p.x), y: r3(Math.max(0, p.y)), z: r3(p.z) }, p.nw ? { nw: p.nw, sup: 'parede' } : {}, p.sup ? { sup: p.sup } : {});
    },
    /** Clique de colocar no 3D: com a sessão ativa vira ponto (true = interceptado). */
    interceptar3D(v, entry) {
      const S = this.sessao; if (!S.ativa || S._dono !== 'v3d' || !entry || entry.key !== S.chave) return false;
      const p = this.pontoDaMira(v); if (p) S.clicar(p);
      return true;
    },
    /** A cada quadro (ghost): fantasma da rota até a mira. Devolve true se tratou (o chamador não desenha o ghost comum). */
    previa3D(v) {
      const S = this.sessao; if (!S.ativa || S._dono !== 'v3d') return false;
      const eng = v._engine; if (!eng || !eng.THREE) return true;
      if (!this._g3d || this._g3d.eng !== eng) { if (this._g3d) this._g3d.dispose(); this._g3d = this.criarFantasma3D(eng); }
      const p = this.pontoDaMira(v), q = p ? S.ajustar(p) : null; S.cursor = q;
      this._g3d.atualizar(S.chave, q ? S.pts.concat([q]) : S.pts, q, !!q);
      return true;
    },
    async _criar3D(v, chave, pts) {
      if (this._g3d) this._g3d.limpar();
      if (!v._map || !window.Mapping) return;
      const spec = this.criarSpec(chave, pts);
      const o = Mapping.addObject(v._map, spec.x, spec.y, chave, Object.assign({}, spec.extra, { layerId: v._layerIdParaNovosItens ? v._layerIdParaNovosItens() : undefined }));
      if (v._afterObjectAddedIncremental) await v._afterObjectAddedIncremental(o);
      if (window.Utils && Utils.toast) Utils.toast(CAT.FAMILIAS[this.familia(chave)].rotulo + ': rota criada ✓', { type: 'ok', duration: 1800 });
    },
  };

  try {
    const st = document.createElement('style');
    st.textContent = '.ct-chk.active{background:#ffb300 !important;color:#1b1b1b !important;border-color:#ffb300 !important;font-weight:700}'
      // cabeçalho flutuante do 3D: campos compactos numa linha (o CSS geral do app estica select/input a 100%)
      + '#v3d-ct-header select,#v3d-ct-header input{width:auto !important;min-width:0 !important;max-width:230px;height:26px !important;padding:1px 6px !important;font-size:12px !important;margin:0 !important;flex:0 0 auto}'
      + '#v3d-ct-header input[type=number]{width:62px !important}#v3d-ct-header .btn{height:26px;padding:1px 8px;font-size:12px}#v3d-ct-header .ct-header{flex-wrap:wrap;justify-content:center}';
    document.head.appendChild(st);
  } catch (_) { /* sem DOM */ }
  window.CableTrayDraw = CableTrayDraw;
})();
