/* =====================================================================================================================
 * js/lil-gui-compat.js — [244ª rodada, 14/10/2026] PAINEL DE PROPRIEDADES NO ESTILO "lil-gui" (window.lil.GUI).
 *
 * Pedido: Outliner "com recursos do 'lil-gui' (a sucessora moderna e oficial da antiga dat.gui)".
 * LIMITE HONESTO: nesta sessão não deu para baixar a biblioteca lil-gui (npm, jsDelivr, cdnjs e unpkg recusados pela rede). Este arquivo
 * implementa, do zero, o MESMO jeito de usar (subconjunto da API pública da lil-gui 0.20) para o Outliner funcionar offline:
 *   const gui = new lil.GUI({ container, title });  gui.add(obj, 'x', -10, 10, 0.01).name('X').onChange(fn).listen();
 *   gui.add(obj, 'modo', ['a', 'b']) · gui.add(obj, 'ligado') · gui.add(obj, 'acao') (função = botão) · gui.addColor(obj, 'cor')
 *   gui.addFolder('Material') · controller.disable() / enable() / updateDisplay() / destroy() · gui.title() / destroy() / open() / close()
 * Se a lil-gui oficial for carregada ANTES deste arquivo (lib/lil-gui.umd.min.js, que expõe window.lil), ela é usada e este arquivo não faz nada.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.lil && window.lil.GUI) return;
  const CSS = '.lilc{--bg:#1f1f1f;--fg:#ebebeb;--wg:#424242;--wf:#535353;--hl:#2cc9ff;--lw:40%;font:11px/1.2 -apple-system,"Segoe UI",system-ui,sans-serif;color:var(--fg);background:var(--bg);user-select:none;width:100%}'
    + '.lilc .lilc-t{display:flex;align-items:center;gap:6px;height:24px;padding:0 8px;background:#111;cursor:pointer;font-weight:600}.lilc .lilc-t:before{content:"▾";opacity:.7}.lilc.fechado>.lilc-t:before{content:"▸"}'
    + '.lilc.fechado>.lilc-c{display:none}.lilc .lilc-c{padding:2px 0}.lilc .lilc-f{margin:2px 0 2px 6px;border-left:2px solid #333}.lilc .lilc-f>.lilc-t{background:transparent;height:20px}'
    + '.lilc .lilc-r{display:flex;align-items:center;min-height:22px;padding:1px 8px;gap:6px}.lilc .lilc-r.off{opacity:.45;pointer-events:none}.lilc .lilc-n{width:var(--lw);flex:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.lilc .lilc-w{flex:1;display:flex;gap:4px;align-items:center;min-width:0}.lilc input,.lilc select{background:var(--wg);color:var(--fg);border:0;border-radius:2px;height:18px;font:inherit;padding:0 4px;min-width:0}'
    + '.lilc input[type=text],.lilc input[type=number]{flex:1;width:100%}.lilc input:focus,.lilc select:focus{outline:1px solid var(--hl)}.lilc input[type=checkbox]{width:14px;height:14px;accent-color:var(--hl)}'
    + '.lilc input[type=color]{width:34px;padding:0 2px;height:18px}.lilc .lilc-s{flex:1.4;height:18px;background:var(--wg);border-radius:2px;position:relative;cursor:ew-resize}.lilc .lilc-s>i{position:absolute;left:0;top:0;bottom:0;background:var(--hl);opacity:.55;border-radius:2px}'
    + '.lilc button.lilc-b{flex:1;height:20px;background:var(--wg);color:var(--fg);border:0;border-radius:2px;font:inherit;cursor:pointer}.lilc button.lilc-b:hover{background:var(--wf)}.lilc .lilc-txt{flex:1;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';
  function estilo() { if (document.getElementById('lilc-css')) return; const st = document.createElement('style'); st.id = 'lilc-css'; st.textContent = CSS; document.head.appendChild(st); }
  const ouvindo = new Set(); let raf = 0;
  function laco() { raf = 0; ouvindo.forEach((c) => { if (!c.dom.isConnected) { ouvindo.delete(c); return; } if (document.activeElement && c.dom.contains(document.activeElement)) return; c.updateDisplay(); }); if (ouvindo.size) raf = requestAnimationFrame(laco); }

  class Controller {
    constructor(gui, obj, prop, tipo) {
      this.parent = gui; this.object = obj; this.property = prop; this._tipo = tipo; this._name = prop; this._onChange = null; this._onFinish = null; this._disabled = false;
      this.dom = document.createElement('div'); this.dom.className = 'lilc-r';
      this.$name = document.createElement('div'); this.$name.className = 'lilc-n'; this.$name.textContent = prop;
      this.$widget = document.createElement('div'); this.$widget.className = 'lilc-w';
      this.dom.append(this.$name, this.$widget); gui.$c.appendChild(this.dom); gui.controllers.push(this);
    }
    getValue() { return this.object[this.property]; }
    setValue(v) { this.object[this.property] = v; this._mudou(); this.updateDisplay(); return this; }
    _mudou(fim) { if (this._onChange) this._onChange.call(this, this.getValue()); if (fim !== false && this._onFinish) this._onFinish.call(this, this.getValue()); }
    name(n) { this._name = n; this.$name.textContent = n; this.$name.title = n; return this; }
    onChange(fn) { this._onChange = fn; return this; }
    onFinishChange(fn) { this._onFinish = fn; return this; }
    listen(v) { if (v === false) ouvindo.delete(this); else { ouvindo.add(this); if (!raf) raf = requestAnimationFrame(laco); } return this; }
    disable(v) { this._disabled = v !== false; this.dom.classList.toggle('off', this._disabled); return this; }
    enable(v) { return this.disable(v === false); }
    show(v) { this.dom.style.display = v === false ? 'none' : ''; return this; }
    hide() { return this.show(false); }
    updateDisplay() { return this; }
    destroy() { ouvindo.delete(this); this.dom.remove(); const i = this.parent.controllers.indexOf(this); if (i >= 0) this.parent.controllers.splice(i, 1); }
  }
  class NumberController extends Controller {
    constructor(gui, obj, prop, min, max, step) {
      super(gui, obj, prop, 'number'); this._min = min; this._max = max; this._step = step;
      this.$input = document.createElement('input'); this.$input.type = 'number'; if (step != null) this.$input.step = step; else this.$input.step = 'any';
      this.$slider = document.createElement('div'); this.$slider.className = 'lilc-s'; this.$fill = document.createElement('i'); this.$slider.appendChild(this.$fill);
      if (min != null && max != null) this.$widget.appendChild(this.$slider);
      this.$widget.appendChild(this.$input);
      const aplicar = (v, fim) => { if (!Number.isFinite(v)) return; if (this._min != null) v = Math.max(this._min, v); if (this._max != null) v = Math.min(this._max, v); if (this._step) v = Math.round(v / this._step) * this._step; this.object[this.property] = +v.toFixed(6); this._mudou(fim); this.updateDisplay(); };
      this.$input.addEventListener('input', () => aplicar(parseFloat(String(this.$input.value).replace(',', '.')), false));
      this.$input.addEventListener('change', () => aplicar(parseFloat(String(this.$input.value).replace(',', '.')), true));
      const arrastar = (e) => { const r = this.$slider.getBoundingClientRect(), k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); aplicar(this._min + (this._max - this._min) * k, e.type === 'pointerup'); };
      this.$slider.addEventListener('pointerdown', (e) => { this.$slider.setPointerCapture(e.pointerId); arrastar(e); const mv = (ev) => arrastar(ev), up = (ev) => { arrastar(ev); this.$slider.removeEventListener('pointermove', mv); this.$slider.removeEventListener('pointerup', up); }; this.$slider.addEventListener('pointermove', mv); this.$slider.addEventListener('pointerup', up); });
      this.updateDisplay();
    }
    min(v) { this._min = v; return this; } max(v) { this._max = v; return this; } step(v) { this._step = v; this.$input.step = v; return this; }
    updateDisplay() { const v = +this.getValue(); if (document.activeElement !== this.$input) this.$input.value = Number.isFinite(v) ? (Math.round(v * 1e4) / 1e4) : ''; if (this._min != null && this._max != null) this.$fill.style.width = (Math.min(1, Math.max(0, (v - this._min) / ((this._max - this._min) || 1))) * 100) + '%'; return this; }
  }
  class BooleanController extends Controller {
    constructor(gui, obj, prop) { super(gui, obj, prop, 'boolean'); this.$input = document.createElement('input'); this.$input.type = 'checkbox'; this.$widget.appendChild(this.$input); this.$input.addEventListener('change', () => { this.object[this.property] = this.$input.checked; this._mudou(); }); this.updateDisplay(); }
    updateDisplay() { this.$input.checked = !!this.getValue(); return this; }
  }
  class OptionController extends Controller {
    constructor(gui, obj, prop, opcoes) {
      super(gui, obj, prop, 'option'); this.$select = document.createElement('select'); this.$widget.appendChild(this.$select); this.options(opcoes);
      this.$select.addEventListener('change', () => { this.object[this.property] = this._vals[this.$select.selectedIndex]; this._mudou(); });
    }
    options(op) { this._vals = Array.isArray(op) ? op.slice() : Object.values(op); const nomes = Array.isArray(op) ? op.map(String) : Object.keys(op); this.$select.innerHTML = ''; nomes.forEach((n) => { const o = document.createElement('option'); o.textContent = n; this.$select.appendChild(o); }); this.updateDisplay(); return this; }
    updateDisplay() { const i = this._vals.indexOf(this.getValue()); this.$select.selectedIndex = i; return this; }
  }
  class StringController extends Controller {
    constructor(gui, obj, prop) { super(gui, obj, prop, 'string'); this.$input = document.createElement('input'); this.$input.type = 'text'; this.$widget.appendChild(this.$input); this.$input.addEventListener('input', () => { this.object[this.property] = this.$input.value; this._mudou(false); }); this.$input.addEventListener('change', () => { if (this._onFinish) this._onFinish.call(this, this.getValue()); }); this.updateDisplay(); }
    updateDisplay() { if (document.activeElement !== this.$input) this.$input.value = this.getValue() == null ? '' : String(this.getValue()); return this; }
  }
  class FunctionController extends Controller {
    constructor(gui, obj, prop) { super(gui, obj, prop, 'function'); this.$name.style.display = 'none'; this.$btn = document.createElement('button'); this.$btn.type = 'button'; this.$btn.className = 'lilc-b'; this.$btn.textContent = prop; this.$widget.appendChild(this.$btn); this.$btn.addEventListener('click', () => { const f = this.getValue(); if (typeof f === 'function') f.call(this.object); if (this._onChange) this._onChange.call(this, f); }); }
    name(n) { super.name(n); this.$btn.textContent = n; return this; }
  }
  class ColorController extends Controller {
    constructor(gui, obj, prop) { super(gui, obj, prop, 'color'); this.$input = document.createElement('input'); this.$input.type = 'color'; this.$txt = document.createElement('span'); this.$txt.className = 'lilc-txt'; this.$widget.append(this.$input, this.$txt);
      this.$input.addEventListener('input', () => { const v = this.getValue(), h = this.$input.value; if (v && typeof v === 'object' && typeof v.set === 'function') v.set(h); else this.object[this.property] = h; this._mudou(false); this.updateDisplay(); });
      this.$input.addEventListener('change', () => { if (this._onFinish) this._onFinish.call(this, this.getValue()); }); this.updateDisplay(); }
    _hex() { const v = this.getValue(); if (v && typeof v === 'object' && typeof v.getHexString === 'function') return '#' + v.getHexString(); if (typeof v === 'number') return '#' + v.toString(16).padStart(6, '0'); return /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#ffffff'; }
    updateDisplay() { const h = this._hex(); if (document.activeElement !== this.$input) this.$input.value = h; this.$txt.textContent = h; return this; }
  }
  class GUI {
    constructor(opc) {
      opc = opc || {}; estilo(); this.parent = opc.parent || null; this.controllers = []; this.folders = []; this._title = opc.title || 'Controls';
      this.domElement = document.createElement('div'); this.domElement.className = this.parent ? 'lilc-f' : 'lilc';
      this.$title = document.createElement('div'); this.$title.className = 'lilc-t'; this.$title.textContent = this._title;
      this.$c = document.createElement('div'); this.$c.className = 'lilc-c'; this.domElement.append(this.$title, this.$c);
      this.$title.addEventListener('click', () => this.domElement.classList.toggle('fechado'));
      if (opc.width) this.domElement.style.width = opc.width + 'px';
      if (this.parent) this.parent.$c.appendChild(this.domElement); else if (opc.container) opc.container.appendChild(this.domElement); else if (opc.autoPlace !== false) { this.domElement.style.cssText += ';position:fixed;top:0;right:15px;width:245px;z-index:1001'; document.body.appendChild(this.domElement); }
    }
    add(obj, prop, a, b, c) {
      const v = obj[prop];
      if (Array.isArray(a) || (a && typeof a === 'object')) return new OptionController(this, obj, prop, a);
      if (typeof v === 'number') return new NumberController(this, obj, prop, a, b, c);
      if (typeof v === 'boolean') return new BooleanController(this, obj, prop);
      if (typeof v === 'function') return new FunctionController(this, obj, prop);
      return new StringController(this, obj, prop);
    }
    addColor(obj, prop) { return new ColorController(this, obj, prop); }
    addFolder(t) { const f = new GUI({ parent: this, title: t }); this.folders.push(f); return f; }
    title(t) { this._title = t; this.$title.textContent = t; return this; }
    open(v) { this.domElement.classList.toggle('fechado', v === false); return this; }
    close() { return this.open(false); }
    show(v) { this.domElement.style.display = v === false ? 'none' : ''; return this; }
    hide() { return this.show(false); }
    controllersRecursive() { return this.folders.reduce((a, f) => a.concat(f.controllersRecursive()), this.controllers.slice()); }
    destroy() { this.controllersRecursive().forEach((c) => ouvindo.delete(c)); this.domElement.remove(); if (this.parent) { const i = this.parent.folders.indexOf(this); if (i >= 0) this.parent.folders.splice(i, 1); } }
  }
  window.lil = { GUI, Controller, compatOutliner: true };
})();
