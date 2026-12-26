/* =====================================================================================================================
 * js/bios/bios-partida-377.js — [377ª rodada, lote 10] DA TECLA LIGAR ATÉ O SISTEMA (BiosSim377.Partida e BiosSim377.montar)
 *
 * Pedido: "Implemente a navegação, o tipo de letra, mesmo a resolução usada. Implemente algum jeito de se poder acessar a BIOS, ao
 * iniciar um PC."
 *  • Partida: testes (POST) ou logotipo → DEL ou F2 abrem a BIOS, F11 ou F12 abrem o menu de partida, TAB troca o logotipo pelos testes →
 *    senha, se houver → dispositivo escolhido → sistema. É a mesma no PC do mapa, na tela PC e no simulador de BIOS exportado.
 *  • montar(host, fonte): mostra a tela num elemento da página, com teclado, mouse, toque e uma barra de teclas para o celular. A tela de
 *    640 × 400 é ampliada em passos inteiros antes de esticar para 16:9: os pontos ficam nítidos.
 * ===================================================================================================================== */
window.BIOS377_PARTES = window.BIOS377_PARTES || [];
(function (f) { window.BIOS377_PARTES.push(f.toString()); f(); })(function () {
  'use strict';
  const B = window.BiosSim377; if (!B || B.Partida) return; const K = B.COR;

  // ═════════════════════════════════════════ logotipo ═════════════════════════════════════════
  let _lg = null; const LW = 1280, LH = 720;
  function telaLogo() { if (!_lg) { const c = document.createElement('canvas'); c.width = LW; c.height = LH; _lg = { c, g: c.getContext('2d') }; } return _lg; }
  function Logo() { const c = this.canvas = document.createElement('canvas'); c.width = LW; c.height = LH; this.g = c.getContext('2d'); this.sig = ''; }
  Logo.prototype.pintar = function (msg, t) {
    const pt = Math.floor(t / 120) % 12, sig = msg + '|' + pt; if (sig === this.sig) return false; const g = this.g, novo = this.msg !== msg; this.sig = sig;
    if (novo) { this.msg = msg; const l = telaLogo(), q = l.g; q.fillStyle = '#000'; q.fillRect(0, 0, LW, LH); const gr = q.createLinearGradient(500, 0, 780, 0); gr.addColorStop(0, '#6ad1ff'); gr.addColorStop(1, '#a86bff'); q.strokeStyle = gr; q.lineWidth = 11; q.beginPath(); q.arc(640, 280, 66, 0, 7); q.stroke(); q.lineWidth = 5; q.beginPath(); q.ellipse(640, 280, 118, 32, -0.35, 0, 7); q.stroke(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '600 66px "Segoe UI", Roboto, Arial, sans-serif'; q.fillText('\u00d3RBITA', 640, 462); q.fillStyle = '#b8c2d0'; q.font = '20px "Segoe UI", Roboto, Arial, sans-serif'; q.fillText(msg, 640, 690); g.drawImage(l.c, 0, 0); }
    g.fillStyle = '#000'; g.fillRect(600, 540, 80, 80); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, k = ((i - pt + 12) % 12) / 11; g.fillStyle = 'rgba(255,255,255,' + (0.12 + 0.8 * k).toFixed(2) + ')'; g.beginPath(); g.arc(640 + Math.cos(a) * 26, 580 + Math.sin(a) * 26, 4, 0, 7); g.fill(); } return true;
  };

  // ═════════════════════════════════════════ partida ═════════════════════════════════════════
  /** o = { hw(), dados(), padrao, aoGravar(d), aoBoot(disp|null, lista), aoReiniciar(), externo } — externo: quem chama controla o tempo dos testes */
  function Partida(o) { this.o = o; this.t = new B.Tela(); this.lg = Partida.logo || (Partida.logo = new Logo()); this.ses = null; this.ligar(); }
  Partida.prototype = {
    ligar() { this.estado = 'post'; this.t0 = performance.now(); this.pede = null; this.mostrar = false; this.ses = null; this.disp = null; this.erros = 0; this.val = ''; this._ler(); this.t.refazer(); this._sig = null; },
    _ler() { this.dados = this.o.dados() || {}; this.v = B.valores(this.dados, this.o.padrao); this.hw = Object.assign({}, (B.MODELOS[this.modelo()] || {}).hw || B.HW_PADRAO, this.o.hw ? this.o.hw() : {}); },
    modelo() { const m = (this.dados && this.dados.modelo) || 'classica'; return B.MODELOS[m] ? m : 'classica'; },
    T(s) { return this.v.lang === 'Portuguese' && B.traduzir ? B.traduzir(s) : s; },
    quieto() { return this.v.quiet === 'Enabled' && !this.mostrar; },
    get canvas() { return this.ses ? this.ses.canvas : this._txt ? this.t.canvas : this.lg.canvas; },
    /** quem pede a BIOS: 'setup' | 'menu' */
    pedir(q) { if (this.estado === 'semBoot' || this.estado === 'so' || this.estado === 'travada' || this.estado === 'erro') { this.ligar(); if (this.o.aoReiniciar) this.o.aoReiniciar(); } if (this.estado !== 'post' && this.estado !== 'logo') return false; if (!this.pede) { this.pede = q; this.tPede = performance.now(); } return true; },
    abrirSetup() { this._ler(); this.pede = null; if (this.dados.senhaS && !this._liberado) { this._senha('setup'); return; } this._liberado = false; this.estado = 'setup'; this.ses = new B.Sessao({ hw: this.o.hw ? this.o.hw() : null, dados: this.dados, padrao: this.o.padrao, aoGravar: (d) => { this.dados = d; if (this.o.aoGravar) this.o.aoGravar(d); }, aoSair: (i) => { this.ses = null; const b = i && i.bootar; this.ligar(); this.disp = b || null; if (this.o.aoReiniciar) this.o.aoReiniciar(i || {}); } }); },
    _senha(para) { this.estado = 'senha'; this.para = para; this.val = ''; this.erros = 0; this.err = false; },
    _menu() { this.pede = null; this._ler(); if (this.dados.senhaU && !this._liberado) { this._senha('menu'); return; } this.estado = 'menu'; this.sel = 0; },
    /** dispositivos que podem iniciar, na ordem da BIOS (sem os desligados nem os de controladora desligada) */
    lista() { return B.partidaDe(this.dados, this.hw, this.o.padrao); },
    fimPost() { const v = this.v, d = this.dados; if ((d.senhaU || d.senhaS) && (v.senhaQuando === 'Always' || v.senhaQuando === 'System') && !this._liberado) { this._senha('boot'); return; } this._liberado = false; const L = this.lista(), alvo = this.disp ? L.filter((x) => x.id === this.disp).concat(L.filter((x) => x.id !== this.disp)) : L; this.fila = alvo; this.escolhido = !!this.disp; this._prox(); },
    _prox() { const d = this.fila.shift(); if (d && d.id === 'pxe') { this.estado = 'pxe'; this.t0 = performance.now(); return; } if (this.o.aoBoot && this.o.aoBoot(d || null, this) !== false) { this.estado = 'fim'; return; } this.estado = d ? 'so' : 'semBoot'; this.dev = d; this.t0 = performance.now(); },
    /** o computador parou: 'erro' (mostra os testes e o motivo) ou 'semDisco' */
    parar(tipo, linhas) { this.estado = tipo === 'semDisco' ? 'semBoot' : 'erro'; this.linhas = linhas || []; this.ses = null; this.pede = null; this.t0 = performance.now(); this._ler(); },
    // ── teclado ──
    tecla(k, ev) {
      const e = this.estado; if (this.ses) return this.ses.tecla(k, ev);
      if (e === 'post' || e === 'logo') { if (k === 'Delete' || k === 'F2') return this.pedir('setup'); if (k === 'F11' || k === 'F12' || (k === 'F8' && this.modelo() === 'grafica')) return this.pedir('menu'); if (k === 'Tab' || (k === 'Escape' && !this.o.externo)) { this.mostrar = true; return true; } return false; }
      if (e === 'senha') { if (this.err) { this.err = false; if (this.erros >= 3) return true; } if (k === 'Backspace') this.val = this.val.slice(0, -1); else if (k === 'Escape' && this.para !== 'boot') { this.ligar(); if (this.o.aoReiniciar) this.o.aoReiniciar({}); } else if (k === 'Enter') { const r = B.resumo(this.val), ok = r === this.dados.senhaS || (r === this.dados.senhaU && !!this.dados.senhaU); if (ok) { this._liberado = true; const p = this.para; if (p === 'setup') this.abrirSetup(); else if (p === 'menu') { this._liberado = true; this._menu(); } else this.fimPost(); } else { this.val = ''; this.erros++; this.err = true; if (this.erros >= 3) this.estado = 'travada'; } } else if (k.length === 1 && this.val.length < 6) this.val += k; return true; }
      if (e === 'menu') { const L = B.partidaDe(this.dados, this.hw, this.o.padrao, true), n = L.length + 1; if (k === 'ArrowDown') this.sel = (this.sel + 1) % n; else if (k === 'ArrowUp') this.sel = (this.sel + n - 1) % n; else if (k === 'Escape') { this.disp = null; this._liberado = true; this.fimPost(); } else if (k === 'Enter') { if (this.sel === n - 1) this.abrirSetup(); else { this.disp = L[this.sel].id; this._liberado = true; this.fila = [L[this.sel]]; this.escolhido = true; this._prox(); } } return true; }
      if (e === 'so' || e === 'semBoot' || e === 'erro') { if (/^(Shift|Control|Alt|Meta)/.test(k)) return false; this.ligar(); if (k === 'Delete' || k === 'F2') this.pedir('setup'); if (this.o.aoReiniciar) this.o.aoReiniciar({}); return true; }
      return e === 'travada' || e === 'pxe';
    },
    apontar(tipo, x, y, bt) { if (this.ses) return this.ses.apontar(tipo, x, y, bt); if (tipo !== 'baixo') return; if (this.estado === 'menu' && this._mr) { const r = this._mr, cx = x * 80, cy = Math.floor(y * 25); if (cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) { this.sel = cy - r.y; this.tecla('Enter'); } } else if (this.estado === 'so' || this.estado === 'semBoot') this.tecla('Enter'); },
    // ── desenho ──
    quadro(ag) {
      ag = ag == null ? performance.now() : ag; if (this.ses) { this._txt = true; return this.ses.quadro(ag); }
      const t = this.t, e = this.estado, dt = ag - this.t0, T = (s) => this.T(s), rap = this.v.quick === 'Enabled'; let msg = null;
      if (e === 'fim') return false;
      if (e === 'post' || e === 'logo') {
        if (this.pede) { msg = T(this.pede === 'setup' ? 'Entering Setup...' : 'Opening the boot menu...'); if (ag - this.tPede > 650) { if (this.pede === 'setup') this.abrirSetup(); else this._menu(); return this.quadro(ag); } }
        else if (!this.o.externo) { const dP = (this.quieto() ? 3200 : 2700) * (rap ? 1 : 1.7) * (this.o.curto ? 0.6 : 1); if (e === 'post' && dt > dP) { if (this.quieto() || this.mostrar) { this.fimPost(); return this.quadro(ag); } this.estado = 'logo'; this.t0 = ag; return this.quadro(ag); } if (e === 'logo' && dt > (this.o.curto ? 700 : 1500)) { this.fimPost(); return this.quadro(ag); } }
        const md = B.MODELOS[this.modelo()];
        if (e === 'logo' || this.quieto()) { this._txt = false; return this.lg.pintar(msg || (this.v.msgDel === 'Enabled' ? T(md.teclas) : ''), ag); }
        this._txt = true; B.post(t, { modelo: this.modelo(), hw: this.hw, v: this.v, dt, mostrar: true, msg }); return t.pintar(ag);
      }
      this._txt = true;
      if (e === 'erro') { B.post(t, { modelo: this.modelo(), hw: this.hw, v: this.v, dt: 9e9, mostrar: true, extra: [{ t: '' }].concat(this.linhas.map((l) => ({ t: l, f: 12 }))) }); return t.pintar(ag); }
      if (e === 'menu') { t.limpar(K.CINZA, K.PRETO); this._mr = B.menuPartida(t, T, B.partidaDe(this.dados, this.hw, this.o.padrao, true), this.sel); return t.pintar(ag); }
      t.limpar(K.CINZA, K.PRETO); const pisca = Math.floor(ag / 270) % 2 ? '_' : ' ';
      if (e === 'senha' || e === 'travada') { const w = 44, x = 18; t.encher(x, 9, w, 5, ' ', K.BRANCO, K.AZUL); t.caixa(x, 9, w, 5, K.BRANCO, K.AZUL); if (e === 'travada') { const s = T('System locked. Turn the computer off.'); t.por(x + ((w - s.length) >> 1), 11, s, K.AMAR); } else if (this.err) { const s = T('Wrong password'); t.por(x + ((w - s.length) >> 1), 11, s, K.AMAR); } else { const s = T('Enter Password') + ': '; t.por(x + 5, 11, s); t.por(x + 5 + s.length, 11, ('*'.repeat(this.val.length) + pisca).padEnd(7), K.BRANCO, K.PRETO); } }
      else if (e === 'pxe') { t.por(0, 0, 'ORBIOS UNDI PXE-2.1 (build 082)'); t.por(0, 1, T('Network boot (PXE)')); t.por(0, 3, 'CLIENT MAC ADDR: ' + String(this.hw.mac || '').replace(/-/g, ' ')); if (dt > 500) t.por(0, 4, 'DHCP' + '.'.repeat(Math.min(24, Math.floor((dt - 500) / 90))) + (dt < 2700 ? '/-\\|'[Math.floor(dt / 90) % 4] : '')); if (dt > 2700) { t.por(0, 6, 'PXE-E53: ' + T('No boot file received')); t.por(0, 7, 'PXE-M0F: ' + T('Exiting PXE ROM.')); } if (dt > 3900) { this._prox(); return this.quadro(ag); } }
      else if (e === 'semBoot') { t.por(0, 1, T('Reboot and Select proper Boot device')); t.por(0, 2, T('or Insert Boot Media in selected Boot device and press a key') + pisca); }
      else if (e === 'so') { t.por(0, 0, T('Loading Operating System ...')); if (dt > 1300) { t.por(0, 2, T('Boot device') + ': ' + this.dev.nome); t.por(0, 4, T('This simulator ends here: the operating system would start now.'), K.BRANCO); t.por(0, 6, T('Press any key to restart') + pisca); } }
      return t.pintar(ag);
    },
  };

  /** Lista dos dispositivos de partida valendo os ajustes. todos=true inclui os desligados na ordem (menu de partida mostra todos). */
  B.partidaDe = (dados, hw, padrao, todos) => { const s = Object.create(B.Sessao.prototype); s.dados = dados || {}; s.modelo = s.dados.modelo || 'classica'; s.v = B.valores(s.dados, padrao); s.hw = Object.assign({}, (B.MODELOS[s.modelo] || {}).hw || B.HW_PADRAO, hw || {}); const v = s.v; return s._ordemAtual(s.dados.ordem).filter((x) => todos || x[0] !== '-').map((x) => s.disp(x)).filter((d) => d && !(d.cls === 'usb' && v.usb === 'Disabled') && !(/^(sata|cd)/.test(d.id) && v.sata === 'Disabled')); };

  // ═════════════════════════════════════════ na página ═════════════════════════════════════════
  const TECLAS = [['DEL', 'Delete'], ['F1', 'F1'], ['F2', 'F2'], ['F5', 'F5'], ['F7', 'F7'], ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['TAB', 'Tab'], ['ESC', 'Escape'], ['\u2212', '-'], ['+', '+'], ['\u2190', 'ArrowLeft'], ['\u2191', 'ArrowUp'], ['\u2193', 'ArrowDown'], ['\u2192', 'ArrowRight'], ['ENTER', 'Enter']];
  const CSS = '.bios377{position:absolute;inset:0;background:#000;display:flex;flex-direction:column}.bios377-tela{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}.bios377 canvas{display:block;outline:none;touch-action:none;background:#000}.bios377-tec{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;padding:6px;background:#111827;user-select:none;-webkit-user-select:none}.bios377-tec button{min-width:42px;height:36px;padding:0 9px;border:1px solid #475569;border-radius:6px;background:#1f2937;color:#f1f5f9;font:600 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}.bios377-tec button:active{background:#2563eb}';
  /** fonte = Partida ou Sessao. opc = { teclado:true, barra:true|false|'auto', cheio:true (estica no elemento todo) } */
  B.montar = (host, fonte, opc) => {
    opc = Object.assign({ teclado: true, barra: 'auto', cheio: false }, opc || {}); const st = document.createElement('style'); st.textContent = CSS; const raiz = document.createElement('div'); raiz.className = 'bios377'; const ar = document.createElement('div'); ar.className = 'bios377-tela'; raiz.append(st, ar); host.appendChild(raiz);
    const c = document.createElement('canvas'); c.tabIndex = 0; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'Tela da BIOS'); ar.appendChild(c); const g = c.getContext('2d'); let src = null, k = 1, vivo = true, lw = 0, lh = 0, id = 0, fora = 0;
    const barra = document.createElement('div'); barra.className = 'bios377-tec'; TECLAS.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t[0]; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fonte.tecla(t[1], {}); }); barra.appendChild(b); });
    const temBarra = opc.barra === true || (opc.barra === 'auto' && window.matchMedia && matchMedia('(pointer: coarse)').matches); if (temBarra) raiz.appendChild(barra);
    const medir = () => { const w = ar.clientWidth, h = ar.clientHeight; if (w === lw && h === lh) return; lw = w; lh = h; if (opc.cheio) { c.style.width = '100%'; c.style.height = '100%'; } else { const e = Math.min(w / 16, h / 9); c.style.width = Math.floor(e * 16) + 'px'; c.style.height = Math.floor(e * 9) + 'px'; } src = null; };
    const q = () => {
      if (!vivo) return; id = requestAnimationFrame(q); if (!c.isConnected) { if (++fora > 180) vivo = false; return; } fora = 0; medir(); if (!lw || !lh) return; const m = fonte.quadro(performance.now()), s = fonte.canvas; if (!s) return;
      if (s !== src) { src = s; const larg = c.clientWidth * Math.min(2, window.devicePixelRatio || 1); k = s.width === 640 ? Math.max(1, Math.min(3, Math.ceil(larg / 640))) : 1; c.width = s.width * k; c.height = s.height * k; g.imageSmoothingEnabled = false; s._faixa = null; g.drawImage(s, 0, 0, c.width, c.height); c.style.cursor = s.width === 1280 && fonte.ses ? 'none' : 'default'; return; }
      if (m) { const f = s._faixa; if (f) { g.drawImage(s, 0, f[0], s.width, f[1] - f[0], 0, f[0] * k, c.width, (f[1] - f[0]) * k); s._faixa = null; } else g.drawImage(s, 0, 0, c.width, c.height); }
    };
    const tecla = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const n = B.nomeTecla(e); if (/^(Shift|CapsLock|NumLock|Dead)$/.test(n)) return; const r = fonte.tecla(n, e); if (r) { e.preventDefault(); e.stopPropagation(); } };
    if (opc.teclado) c.addEventListener('keydown', tecla);
    const pos = (e) => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); try { c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); } catch (x) { /* ignora */ } fonte.apontar('baixo', ...pos(e), e.button); }); c.addEventListener('pointermove', (e) => fonte.apontar('move', ...pos(e))); c.addEventListener('pointerup', (e) => fonte.apontar('cima', ...pos(e))); c.addEventListener('pointercancel', (e) => fonte.apontar('cima', ...pos(e))); c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') fonte.apontar('fora', ...pos(e)); }); c.addEventListener('wheel', (e) => { e.preventDefault(); fonte.apontar('roda', ...pos(e), e.deltaY); }, { passive: false }); c.addEventListener('contextmenu', (e) => e.preventDefault());
    id = requestAnimationFrame(q); if (opc.teclado) setTimeout(() => { try { c.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }, 30);
    return { raiz, canvas: c, foco: () => c.focus({ preventScroll: true }), barra(on) { if (on === undefined) on = !barra.isConnected; if (on) raiz.appendChild(barra); else barra.remove(); lw = 0; return on; }, destruir() { vivo = false; cancelAnimationFrame(id); raiz.remove(); } };
  };
  B.Partida = Partida; B.TECLAS = TECLAS;
});
