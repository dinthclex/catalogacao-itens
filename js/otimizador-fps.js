/* =====================================================================================================================
 * js/otimizador-fps.js — [227ª] OTIMIZADOR DE FPS DO MAPA 2D E DO "VER EM 3D" (window.OtimizadorFPS).
 *
 * Pedido: "Se o fps ficar abaixo de 12 por uns 8 segundos, deve aparecer um cartão (no padrão do app, como os cartões do '🧩 Customizado')
 * com um resumo e o botão 'aplicar otimização'. A otimização deve ser progressiva: vai reduzindo até o fps se manter em 20 por alguns
 * segundos, então aplica definitivamente, com indicadores visuais (barras/desenhos com mensagens)."
 *
 * MEDIÇÃO: um requestAnimationFrame próprio conta os quadros que o navegador conseguiu entregar (é o mesmo ritmo do laço do 3D e do
 * redesenho do 2D: se a tela pesa, o rAF cai junto). Só mede com o mapa 2D ou o 3D na tela e a aba visível.
 * CARTÃO: fps < 12 por 8 s seguidos → cartão com o fps medido, o que será mudado (só o que ainda não está no modo leve) e os botões
 * "⚡ Aplicar otimização" / "Agora não" (não volta a perguntar por 10 min).
 * PROGRESSIVO: aplica UM passo por vez (Configurações 3D/2D via MapConfig.set — gravado como qualquer ajuste), mede ~2,5 s; se o fps
 * passar a ficar ≥ 20 por 3 s seguidos, para e mantém ("aplicado definitivamente"); senão vai para o próximo passo. O cartão mostra a
 * barra de progresso dos passos, a lista com ✔/⏳, um gráfico do fps (linhas de 12 e 20) e a mensagem do momento. "↩ Desfazer" volta
 * todos os valores anteriores. Desligável em Configurações 3D › Desempenho ("Sugerir otimização quando o FPS ficar baixo").
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LIMITE = 12, ALVO = 20, JANELA_MS = 8000, MEDIR_MS = 2500, ESTAVEL_MS = 3000, ADIAR_MS = 10 * 60 * 1000;
  const PASSOS = {
    '3d': [
      { rotulo: 'Sombras desligadas', patch: { sombras3D: 'desligadas' } },
      { rotulo: 'Luminárias leves (cor, sem luz)', patch: { modoLuminarias3D: 'leve' } },
      { rotulo: 'Destaque da mira leve (contorno, caixa de colisão)', patch: { raycastHighlightStyle: 'outline2d', raycastPrecision: 'hitbox' } },
      { rotulo: 'Distância de renderização 20 m', patch: { renderDistance: 20 }, se: (c) => !(c.renderDistance <= 20) },
      { rotulo: 'Resolução média', patch: { resolucao3D: 'media' }, se: (c) => c.resolucao3D === 'alta' || !c.resolucao3D },
      { rotulo: 'Sem texturas (só as cores)', patch: { semTexturas3D: true } },
      { rotulo: 'Modelos low poly (formas mais simples)', patch: { lowPoly3D: true } },
      { rotulo: 'Resolução baixa', patch: { resolucao3D: 'baixa' }, se: (c) => c.resolucao3D !== 'baixa' },
      { rotulo: 'Distância 12 m e plano de corte a 25 m', patch: { renderDistance: 12, cameraZFar: 25 }, se: (c) => !(c.renderDistance <= 12) },
    ],
    '2d': [
      { rotulo: 'Destaques extras desligados', patch: { destaqueExtra2DDouradoAtivo: false, destaqueExtra2DRaioAtivo: false } },
      { rotulo: 'Transparência dos objetos desligada', patch: { objetoTransparencia2DAtivo: false } },
      { rotulo: 'Redesenho só quando algo muda', patch: { desempenho2DModoRedesenho: 'sobdemanda' } },
      { rotulo: 'Resolução do mapa 1×', patch: { resolucao2D: 1 }, se: (c) => !(c.resolucao2D <= 1) && (window.devicePixelRatio || 1) > 1 },
      { rotulo: 'Resolução do mapa 0,75×', patch: { resolucao2D: 0.75 }, se: (c) => !(c.resolucao2D <= 0.75) },
    ],
  };
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s)) : String(s));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const O = {
    _quadros: [], _hist: [], _abaixoDesde: 0, _adiadoAte: 0, _card: null, _rodando: false, _fase: null, _forcado: null,
    PASSOS, LIMITE, ALVO,
    iniciar() {
      if (this._rodando) return; this._rodando = true;
      const laco = (t) => { this._quadros.push(t); while (this._quadros.length && t - this._quadros[0] > 1000) this._quadros.shift(); requestAnimationFrame(laco); };
      requestAnimationFrame(laco);
      this._tick = setInterval(() => { try { this._verificar(); } catch (e) { console.warn('[OtimizadorFPS]', e); } }, 500);
    },
    /** fps dos últimos ~1 s (ou o valor forçado pelos testes). */
    fps() { if (this._forcado != null) return this._forcado; const q = this._quadros; return q.length < 2 ? 60 : Math.round((q.length - 1) * 1000 / Math.max(1, q[q.length - 1] - q[0])); },
    contexto() {
      const V = window.View3D, M = window.MapView, vis = (el) => !!(el && el.isConnected && el.offsetParent !== null);
      if (V && V._engine && vis(V._container)) return '3d';
      if (M && M._map && vis(M._container) && (!M._screen || M._screen === 'planta')) return '2d';
      return null;
    },
    _cfg() { return (window.MapConfig && MapConfig._cache) || {}; },
    _verificar() {
      const agora = performance.now(), ctx = this.contexto(), f = this.fps();
      this._hist.push(f); if (this._hist.length > 80) this._hist.shift();
      if (this._fase) { this._passoFase(agora, f); this._desenharGrafico(); return; }
      if (window.__testeSemOtimizador && this._forcado == null) return;
      if (!ctx || document.visibilityState === 'hidden' || this._cfg().otimizadorFps === false || agora < this._adiadoAte || this._card) { this._abaixoDesde = 0; return; }
      if (f < LIMITE) { if (!this._abaixoDesde) this._abaixoDesde = agora; else if (agora - this._abaixoDesde >= JANELA_MS) { this._abaixoDesde = 0; this.mostrarCartao(ctx); } }
      else this._abaixoDesde = 0;
    },
    /** Passos que ainda mudam algo (o que já está no modo leve fica de fora). */
    pendentes(ctx) {
      const c = this._cfg();
      return (PASSOS[ctx] || []).filter((p) => (!p.se || p.se(c)) && Object.keys(p.patch).some((k) => !igual(c[k], p.patch[k])));
    },
    mostrarCartao(ctx) {
      ctx = ctx || this.contexto() || '3d';
      const ps = this.pendentes(ctx);
      if (this._card) this._card.remove();
      const el = document.createElement('div'); el.className = 'otf-card'; this._card = el; this._ctx = ctx; this._lista = ps;
      ['pointerdown', 'click', 'keydown', 'wheel', 'mousedown'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      document.body.appendChild(el);
      this._desenharCartao();
      return el;
    },
    _desenharCartao(msg) {
      const el = this._card; if (!el) return;
      const ps = this._lista || [], fase = this._fase, feitos = fase ? fase.i : 0, total = ps.length;
      const media = this._hist.length ? Math.round(this._hist.slice(-16).reduce((a, b) => a + b, 0) / Math.min(16, this._hist.length)) : this.fps();
      const ondeTxt = this._ctx === '3d' ? 'no Ver em 3D' : 'no mapa 2D';
      const st = (i) => (!fase ? '•' : i < fase.i ? '✔' : i === fase.i && !fase.fim ? '⏳' : fase.fim && i < fase.i ? '✔' : '•');
      el.innerHTML = `
        <div class="otf-topo"><b>${fase && fase.fim ? (fase.ok ? '✅ Otimização aplicada' : '⚠️ Otimização no máximo') : '⚡ FPS baixo ' + ondeTxt}</b><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>
        <div class="otf-msg">${esc(msg || (fase ? fase.msg : `O ${this._ctx === '3d' ? '3D' : '2D'} ficou abaixo de ${LIMITE} fps por mais de ${JANELA_MS / 1000} s (agora ~${media} fps). A otimização aplica um ajuste por vez e para assim que o fps se mantiver em ${ALVO} por alguns segundos.`))}</div>
        <div class="otf-medidor" title="FPS medido agora"><div class="otf-barra-fps" style="width:${Math.min(100, media / 60 * 100)}%;background:${media < LIMITE ? '#ff5252' : media < ALVO ? '#ffb300' : '#43d17a'}"></div><span>${media} fps</span></div>
        <canvas class="otf-grafico" width="300" height="56" title="FPS ao longo do tempo (linhas: ${LIMITE} e ${ALVO} fps)"></canvas>
        ${total ? `<div class="otf-prog" title="Passos aplicados"><div style="width:${Math.round((fase && fase.fim && fase.ok ? fase.i : feitos) / total * 100)}%"></div></div>
        <ol class="otf-passos">${ps.map((p, i) => `<li class="${fase && i < fase.i ? 'feito' : fase && i === fase.i && !fase.fim ? 'agora' : ''}">${st(i)} ${esc(p.rotulo)}</li>`).join('')}</ol>` : '<div class="otf-msg">Tudo o que dá para aliviar já está no modo leve.</div>'}
        <div class="otf-botoes">
          ${!fase && total ? '<button type="button" class="btn sm" data-a="aplicar" title="Começa a otimização progressiva">⚡ Aplicar otimização</button><button type="button" class="btn sm secondary" data-a="adiar" title="Não pergunta de novo pelos próximos 10 minutos">Agora não</button>' : ''}
          ${fase && !fase.fim ? '<button type="button" class="btn sm secondary" data-a="parar" title="Para aqui e mantém o que já foi aplicado">⏹ Parar aqui</button>' : ''}
          ${fase && fase.antes && Object.keys(fase.antes).length ? '<button type="button" class="btn sm secondary" data-a="desfazer" title="Volta todos os valores de antes da otimização">↩ Desfazer</button>' : ''}
          ${fase && fase.fim ? '<button type="button" class="btn sm" data-a="fechar">OK</button>' : ''}
        </div>
        <label class="otf-sugerir" title="Espelho de Configurações 3D › Desempenho › &quot;Sugerir otimização quando o FPS ficar baixo&quot;: desmarcado, este cartão não aparece mais sozinho (2D e 3D). Dá para religar lá a qualquer momento."><input type="checkbox" data-a="sugerir" ${this._cfg().otimizadorFps !== false ? 'checked' : ''}> Sugerir otimização quando o FPS ficar baixo</label>
        <div class="otf-vivo" style="display:flex;gap:6px;align-items:center;margin-top:4px;flex-wrap:wrap" title="[281ª] O gráfico (e o medidor) vão se atualizando sozinhos na frequência escolhida — desmarcado, o gráfico fica parado no momento em que o cartão foi aberto."><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-a="vivo" ${this._vivoCfg().on ? 'checked' : ''}> Atualizar o gráfico a cada</label>
          <select data-a="freq" class="otf-freq" style="width:auto">${[0.25, 0.5, 1, 2].map((v) => `<option value="${v}" ${this._vivoCfg().freq === v ? 'selected' : ''}>${String(v).replace('.', ',')} s</option>`).join('')}</select></div>`;
      el.querySelectorAll('[data-a="fechar"]').forEach((b) => { b.onclick = () => this.fechar(); });
      const on = (a, fn) => { const b = el.querySelector(`[data-a="${a}"]`); if (b) b.onclick = fn; };
      on('aplicar', () => this.aplicar());
      on('adiar', () => { this._adiadoAte = performance.now() + ADIAR_MS; this.fechar(); });
      on('parar', () => this._terminar(true, 'Parado a pedido — mantive os ajustes já aplicados.'));
      on('desfazer', () => this.desfazer());
      /* [255ª] checkbox espelho da opção das Configurações 3D (mesma chave `otimizadorFps`); mantém a caixa da janela de configurações em dia, se aberta */
      const cbSug = el.querySelector('[data-a="sugerir"]');
      if (cbSug) cbSug.onchange = async () => {
        const v = !!cbSug.checked;
        try { if (window.MapConfig) await MapConfig.set({ otimizadorFps: v }); } catch (e) { console.warn('[OtimizadorFPS] sugerir', e); }
        document.querySelectorAll('#mc-otimizador-fps').forEach((x) => { x.checked = v; });
        try { window.Utils && Utils.toast(v ? 'A sugestão de otimização volta a aparecer quando o FPS ficar baixo.' : 'A sugestão de otimização não vai mais aparecer sozinha (dá para religar em Configurações 3D › Desempenho).', { duration: 2600 }); } catch (e) { /* ignora */ }
      };
      /* [281ª] gráfico ao vivo (liga/desliga + frequência) e cartão arrastável pelo título */
      const cbV = el.querySelector('[data-a="vivo"]'), selF = el.querySelector('[data-a="freq"]');
      if (cbV) cbV.onchange = () => { this._salvarVivo({ on: !!cbV.checked }); this._ligarVivo(); };
      if (selF) selF.onchange = () => { this._salvarVivo({ freq: +selF.value }); this._ligarVivo(); };
      this._ligarArrasto(el); this._ligarVivo();
      this._desenharGrafico();
    },
    /** [281ª] "Deve ser possível habilitar/desabilitar que ele vá se atualizando com uma determinada frequência (0,25s, 0,5s, 1s, 2s). Atualmente,
     *  ao clicar no botão, fica estática" — preferência guardada no navegador; amostra própria do FPS na frequência escolhida. */
    _vivoCfg() { let c = null; try { c = JSON.parse(localStorage.getItem('otf_vivo281') || 'null'); } catch (e) { c = null; } c = Object.assign({ on: true, freq: 0.5 }, c || {}); if ([0.25, 0.5, 1, 2].indexOf(+c.freq) < 0) c.freq = 0.5; c.freq = +c.freq; return c; },
    _salvarVivo(p) { try { localStorage.setItem('otf_vivo281', JSON.stringify(Object.assign(this._vivoCfg(), p))); } catch (e) { /* ignora */ } },
    _ligarVivo() {
      clearInterval(this._vivoT); this._vivoT = null; const c = this._vivoCfg();
      if (!this._card || !c.on) return;
      if (!this._histVivo) this._histVivo = this._hist.slice(-60);
      this._vivoT = setInterval(() => {
        if (!this._card || !this._card.isConnected) { clearInterval(this._vivoT); this._vivoT = null; return; }
        const f = this.fps(); this._histVivo.push(f); if (this._histVivo.length > 120) this._histVivo.shift();
        const med = this._card.querySelector('.otf-medidor'); if (med) { const b = med.querySelector('.otf-barra-fps'), sp = med.querySelector('span'); if (b) { b.style.width = Math.min(100, f / 60 * 100) + '%'; b.style.background = f < LIMITE ? '#ff5252' : f < ALVO ? '#ffb300' : '#43d17a'; } if (sp) sp.textContent = f + ' fps'; }
        this._desenharGrafico();
      }, c.freq * 1000);
    },
    /** [281ª] "Esta janela deve ser possível mover, ao clicar e arrastar pelo seu título. A parte para clicar e arrastar deve ficar dentro da área da
     *  tela": arrasta pelo topo (título); a posição é limitada para o título nunca sair da janela do navegador; fica guardada enquanto o app estiver aberto. */
    _ligarArrasto(el) {
      const topo = el.querySelector('.otf-topo'); if (!topo) return; topo.style.cursor = 'move'; topo.title = 'Arraste pelo título para mover';
      if (this._pos) { el.style.left = this._pos.x + 'px'; el.style.top = this._pos.y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; }
      topo.onpointerdown = (e) => {
        if (e.target.closest('button')) return; e.preventDefault(); const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        const mv = (ev) => { const th = topo.offsetHeight || 28, x = Math.max(0, Math.min(innerWidth - Math.min(r.width, 120), ev.clientX - dx)), y = Math.max(0, Math.min(innerHeight - th, ev.clientY - dy)); this._pos = { x, y }; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; };
        const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
      };
    },
    _desenharGrafico() {
      const cv = this._card && this._card.querySelector('.otf-grafico'); if (!cv) return;
      const fonte = this._vivoT && this._histVivo ? this._histVivo : this._hist;   /* [281ª] ao vivo: amostras na frequência escolhida */
      const g = cv.getContext('2d'), W = cv.width, H = cv.height, h = fonte.slice(-60), max = 60, y = (v) => H - 2 - Math.min(max, v) / max * (H - 4);
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,82,82,.10)'; g.fillRect(0, y(LIMITE), W, H - y(LIMITE));
      [[LIMITE, '#ff5252'], [ALVO, '#43d17a']].forEach(([v, c]) => { g.strokeStyle = c; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(0, y(v)); g.lineTo(W, y(v)); g.stroke(); });
      g.setLineDash([]); g.strokeStyle = '#00e5ff'; g.lineWidth = 2; g.beginPath();
      h.forEach((v, i) => { const x = W - (h.length - 1 - i) * (W / 59); if (i) g.lineTo(x, y(v)); else g.moveTo(x, y(v)); }); g.stroke();
      (this._fase && this._fase.marcas || []).forEach((k) => { const x = W - (this._hist.length - k) * (W / 59); if (x > 0) { g.fillStyle = '#ffb300'; g.fillRect(x - 1, 0, 2, H); } });
    },
    async aplicar() {
      const ps = this._lista || []; if (!ps.length || !window.MapConfig) return;
      this._fase = { i: 0, antes: {}, desde: 0, okDesde: 0, msg: '', marcas: [], fim: false };
      await this._aplicarPasso(0);
    },
    async _aplicarPasso(i) {
      const f = this._fase, p = this._lista[i]; if (!f || !p) return;
      const c = this._cfg(); Object.keys(p.patch).forEach((k) => { if (!(k in f.antes)) f.antes[k] = c[k] === undefined ? null : c[k]; });
      f.i = i; f.desde = performance.now(); f.okDesde = 0; f.msg = `Aplicando: ${p.rotulo} — medindo o fps…`; f.marcas.push(this._hist.length);
      this._desenharCartao();
      try { await MapConfig.set(Object.assign({}, p.patch)); } catch (e) { console.warn('[OtimizadorFPS] aplicar', e); }
      this._depoisDeAplicar(p.patch);
    },
    _depoisDeAplicar(patch) {
      if ('resolucao2D' in patch) { try { const M = window.MapView; if (M && M._renderer) { M._renderer.resize(); M._redrawDirty = true; } } catch (e) { /* ignora */ } }
    },
    _passoFase(agora, fps) {
      const f = this._fase; if (!f || f.fim || f.ocupado) return;
      if (fps >= ALVO) { if (!f.okDesde) f.okDesde = agora; } else f.okDesde = 0;
      if (f.okDesde && agora - f.okDesde >= ESTAVEL_MS) { f.i++; this._terminar(true, `FPS estável em ${fps} (≥ ${ALVO}) por ${ESTAVEL_MS / 1000} s — ajustes aplicados definitivamente.`); return; }
      if (agora - f.desde >= MEDIR_MS && !f.okDesde) {
        if (f.i + 1 < this._lista.length) { f.ocupado = true; this._aplicarPasso(f.i + 1).finally(() => { f.ocupado = false; }); }
        else { f.i = this._lista.length; this._terminar(false, `Todos os ${this._lista.length} ajustes aplicados; o fps ficou em ~${fps}. Mantive as mudanças (dá para desfazer).`); }
        return;
      }
      const restam = Math.max(0, Math.ceil(((f.okDesde ? ESTAVEL_MS - (agora - f.okDesde) : MEDIR_MS - (agora - f.desde))) / 1000));
      f.msg = f.okDesde ? `${fps} fps — confirmando estabilidade (${restam} s)…` : `Aplicando: ${this._lista[f.i].rotulo} — ${fps} fps (próximo passo em ${restam} s se não chegar a ${ALVO})`;
      this._desenharCartao();
    },
    _terminar(ok, msg) {
      const f = this._fase; if (!f) return;
      f.fim = true; f.ok = ok; f.msg = msg;
      if (f.i > this._lista.length) f.i = this._lista.length;
      this._desenharCartao();
      try { window.Utils && Utils.toast(ok ? '⚡ Otimização de FPS aplicada.' : '⚡ Otimização de FPS no máximo.', { type: ok ? 'ok' : 'warn' }); } catch (e) { /* ignora */ }
    },
    async desfazer() {
      const f = this._fase; if (!f) return;
      try { await MapConfig.set(Object.assign({}, f.antes)); this._depoisDeAplicar(f.antes); } catch (e) { /* ignora */ }
      f.fim = true; f.ok = false; f.msg = 'Valores anteriores restaurados.'; f.antes = {}; f.i = 0;
      this._desenharCartao();
    },
    fechar() { clearInterval(this._vivoT); this._vivoT = null; this._histVivo = null; if (this._card) this._card.remove(); this._card = null; this._fase = null; this._abaixoDesde = 0; },
  };
  window.OtimizadorFPS = O;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => O.iniciar()); else O.iniciar();
})();
