/* =====================================================================================================================
 * js/bios/bios-nucleo-377.js — [377ª rodada, lote 10] SISTEMÁTICA DE BIOS: TELA DE TEXTO, AJUSTES, NAVEGAÇÃO E PARTIDA (window.BiosSim377)
 *
 * Pedido literal: "Sobre o sistema simulado de PCs, faça uma sistemática de BIOS. Fotos da BIOS na pasta 'bios' [...]. Há arquivos de vídeo
 * também [...]. Esses vídeos servem para observar uma animação que é feita no título superior da tela de BIOS. Fica mais claro que são
 * retângulos (um do lado do outro) que vão variando em tons, no vídeo da 'tela preta'. Implemente a navegação, o tipo de letra, mesmo a
 * resolução usada. Implemente algum jeito de se poder acessar a BIOS, ao iniciar um PC. Pesquise sobre outras BIOS, como telas semelhantes e
 * outras mais novas (que usam o mouse também)."
 *
 * Medidas tiradas das fotos e dos vídeos (nota de pesquisa 284):
 *   • 80 × 25 letras de 8 × 16 pontos = 640 × 400, esticada pelo monitor;
 *   • título: 64 retângulos de 10 pontos lado a lado. Cada um tem um tom de uma onda triangular (32 tons subindo, 32 descendo) que anda da
 *     esquerda para a direita: uma volta em 3,515 s = 64 batidas do relógio do PC (18,2 por segundo). Nas telas cinza e azul vai do preto ao
 *     azul, com letra branca; na tela preta, do preto ao cinza-claro, com letra preta (por isso o título some quando a parte escura passa);
 *   • molduras, colunas, janelas, sombras e textos de cada tela na posição das fotos.
 * Tudo aqui é desenhado num <canvas>: serve para a janela do PC, para o monitor do "Ver em 3D" e para a página exportada.
 * ===================================================================================================================== */
window.BIOS377_PARTES = window.BIOS377_PARTES || [];
(function (f) { window.BIOS377_PARTES.push(f.toString()); f(); })(function () {
  'use strict';
  const B = window.BiosSim377 = window.BiosSim377 || {}; if (B.Tela) return;
  /* paleta VGA de 16 cores */
  const PAL = [0x000000, 0x0000AA, 0x00AA00, 0x00AAAA, 0xAA0000, 0xAA00AA, 0xAA5500, 0xAAAAAA, 0x555555, 0x5555FF, 0x55FF55, 0x55FFFF, 0xFF5555, 0xFF55FF, 0xFFFF55, 0xFFFFFF];
  const PRETO = 0, AZUL = 1, CIANO = 3, VERM = 4, CINZA = 7, CINZAE = 8, AZULC = 9, AMAR = 14, BRANCO = 15;
  const abgr = (rgb) => (0xFF000000 | ((rgb & 255) << 16) | (rgb & 0xFF00) | (rgb >> 16 & 255)) >>> 0;
  const PALU = new Uint32Array(PAL.map(abgr));
  const TIQUE = 1000 / 18.2065;                              /* batida do relógio do PC */

  // ═════════════════════════════════════════ tela de texto 80 × 25 ═════════════════════════════════════════
  function Tela() {
    this.ch = new Array(2000).fill(' '); this.fg = new Uint8Array(2000).fill(CINZA); this.bg = new Uint8Array(2000);
    this._c = new Array(2000).fill(null); this._f = new Uint8Array(2000); this._b = new Uint8Array(2000);
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 400; this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(640, 400); this.px = new Uint32Array(this.img.data.buffer); this.px.fill(PALU[0]);
    this.onda = null; this._tq = -1;
  }
  Tela.prototype = {
    limpar(f, b) { this.ch.fill(' '); this.fg.fill(f == null ? CINZA : f); this.bg.fill(b || 0); this.onda = null; },
    por(x, y, s, f, b) { if (y < 0 || y > 24) return; s = String(s); for (let i = 0; i < s.length; i++) { const cx = x + i; if (cx < 0 || cx > 79) continue; const k = y * 80 + cx; this.ch[k] = s[i]; if (f != null) this.fg[k] = f; if (b != null) this.bg[k] = b; } },
    encher(x, y, w, h, c, f, b) { for (let j = y; j < y + h; j++) this.por(x, j, c.repeat(Math.max(0, w)), f, b); },
    cor(x, y, w, h, f, b) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < 80 && j >= 0 && j < 25) { const k = j * 80 + i; if (f != null) this.fg[k] = f; if (b != null) this.bg[k] = b; } },
    caixa(x, y, w, h, f, b, dupla) { const m = dupla ? '\u2554\u2550\u2557\u2551\u255a\u255d' : '\u250c\u2500\u2510\u2502\u2514\u2518'; this.por(x, y, m[0] + m[1].repeat(w - 2) + m[2], f, b); for (let j = 1; j < h - 1; j++) { this.por(x, y + j, m[3], f, b); this.por(x + w - 1, y + j, m[3], f, b); } this.por(x, y + h - 1, m[4] + m[1].repeat(w - 2) + m[5], f, b); },
    /** sombra das janelas: uma coluna à direita e uma linha embaixo; o texto que está por baixo continua, cinza no preto */
    sombra(x, y, w, h) { this.cor(x + w, y + 1, 1, h, CINZA, PRETO); this.cor(x + 1, y + h, w, 1, CINZA, PRETO); },
    /** desenha só as letras que mudaram; devolve true se algo mudou */
    pintar(agora) {
      const px = this.px, F = B.Fonte; let mudou = false, y0 = 400, y1 = 0; const ini = this.onda ? 80 : 0;
      for (let k = ini; k < 2000; k++) {
        const c = this.ch[k], f = this.fg[k], b = this.bg[k]; if (c === this._c[k] && f === this._f[k] && b === this._b[k]) continue;
        this._c[k] = c; this._f[k] = f; this._b[k] = b; const g = F.glifo(c), cf = PALU[f], cb = PALU[b], y = (k / 80 | 0) * 16; let p = y * 640 + (k % 80) * 8;
        for (let l = 0; l < 16; l++, p += 640) { const v = g[l]; px[p] = v & 128 ? cf : cb; px[p + 1] = v & 64 ? cf : cb; px[p + 2] = v & 32 ? cf : cb; px[p + 3] = v & 16 ? cf : cb; px[p + 4] = v & 8 ? cf : cb; px[p + 5] = v & 4 ? cf : cb; px[p + 6] = v & 2 ? cf : cb; px[p + 7] = v & 1 ? cf : cb; }
        mudou = true; if (y < y0) y0 = y; if (y + 16 > y1) y1 = y + 16;
      }
      if (this.onda) {   /* [377ª] "são retângulos (um do lado do outro) que vão variando em tons" */
        const tq = Math.floor((agora || 0) / TIQUE), linha = this.ch.slice(0, 80).join(''), sig = tq + linha + this.fg[31] + this.onda; if (sig !== this._tq) {
          this._tq = sig; const cor = this.onda, R = cor >> 16 & 255, G = cor >> 8 & 255, Bl = cor & 255, cf = PALU[this.fg[31]], tons = new Uint32Array(64);
          for (let i = 0; i < 64; i++) { const q = ((tq - i) % 64 + 64) % 64, n = (q < 32 ? q : 63 - q) / 31; tons[i] = abgr((Math.round(R * n) << 16) | (Math.round(G * n) << 8) | Math.round(Bl * n)); }
          for (let l = 0; l < 16; l++) for (let x = 0; x < 640; x++) px[l * 640 + x] = tons[x / 10 | 0];
          for (let c = 0; c < 80; c++) if (linha[c] !== ' ') { const g = F.glifo(linha[c]); for (let l = 0; l < 16; l++) for (let b = 0; b < 8; b++) if (g[l] >> (7 - b) & 1) px[l * 640 + c * 8 + b] = cf; }
          for (let k = 0; k < 80; k++) this._c[k] = null; mudou = true; y0 = 0; if (y1 < 16) y1 = 16;
        }
      }
      if (mudou) { this.ctx.putImageData(this.img, 0, 0, 0, y0, 640, y1 - y0); const q = this.canvas._faixa; this.canvas._faixa = q ? [Math.min(q[0], y0), Math.max(q[1], y1)] : [y0, y1]; }
      return mudou;
    },
    refazer() { this._c.fill(null); this._tq = -1; },
  };
  const quebrar = (s, w) => { const out = []; String(s).split('\n').forEach((l) => { if (l.length <= w) { out.push(l); return; } let at = ''; l.split(' ').forEach((p) => { while (p.length > w) { if (at) { out.push(at); at = ''; } out.push(p.slice(0, w)); p = p.slice(w); } if ((at + ' ' + p).trim().length > w) { out.push(at); at = p; } else at = at ? at + ' ' + p : p; }); out.push(at); }); return out; };
  const d2 = (n) => String(n).padStart(2, '0');

  // ═════════════════════════════════════════ ajustes (iguais em todos os modelos) ═════════════════════════════════════════
  /* Valores "Optimal Defaults": os que aparecem nas fotos */
  const PADRAO = {
    lang: 'English', patrimonial: '', serie: '',
    vt: 'Disabled', speedstep: 'Enabled', turbo: 'Enabled',
    sata: 'Enabled', sataModo: 'SATA Mode', smart1: 'Auto', smart2: 'Auto', smart3: 'Auto', smart4: 'Auto', smart5: 'Auto',
    usb: 'Enabled', usbLegado: 'Enabled',
    fanCheck: 'Enabled', fanCheck1: 'Disabled', fanCtl: 'Enabled', fanModo: 'Auto', fanIdle: '40%', fanIni: '42', fanSlope: '4', fanFull: '78',
    vgaPrim: 'PCIE VGA Card First', igpuMem: '64MB', dvmt: 'DVMT Mode', dvmtMem: 'Maximum DVMT',
    audio: 'Enabled', falante: 'Enabled', lan: 'Enabled', lanRom: 'Disabled', com1: '3F8/IRQ4', com2: '2F8/IRQ3', lpt: '378', lptModo: 'Normal', chassi: 'Enabled', chassiReset: 'Disabled',
    heciBB: 'Enabled', heci: 'Enabled', heciS5: 'Enabled',
    eup: 'Disabled', suspend: 'S3 (STR)', pme: 'Disabled', ring: 'Disabled', acLoss: 'Power Off',
    pnp: 'No', irq1: 'Auto', irq2: 'Auto',
    tpm: 'Yes', tpmCmd: 'Enabled', tpmDono: 'Owned',
    quick: 'Enabled', quiet: 'Enabled', numlock: 'On', ps2mouse: 'Auto', kbErro: 'Disabled', msgDel: 'Enabled', flashWP: 'Disabled',
    /* só nos modelos mais novos (tela gráfica) */
    xmp: 'Disabled', perfil: 'Normal', secureBoot: 'Enabled', csm: 'Disabled', fastBoot: 'Enabled', logoTela: 'Auto', aura: 'Enabled', ventCurva: 'Standard', vcore: 'Auto', bclk: '100.00', multi: 'Auto', rebar: 'Enabled', wifi: 'Enabled', senhaQuando: 'Setup',
    /* só no modelo de duas colunas */
    virus: 'Disabled', floppy: 'Disabled', seekFd: 'Disabled', a20: 'Fast', typematic: 'Disabled', apic: 'Enabled', dramClk: 'By SPD', video: 'EGA/VGA', haltOn: 'All , But Keyboard',
  };
  for (let i = 0; i < 14; i++) if (i !== 6 && i !== 7) PADRAO['usbp' + i] = 'Enabled';
  /** Ajustes de uma máquina: os padrões + o que foi gravado (dados.v). `dados` = { modelo, v, ordem, senhaS, senhaU, relogio, esquema } */
  function valores(dados, padraoLocal) { const md = B.MODELOS[(dados && dados.modelo) || 'classica']; return Object.assign({}, PADRAO, (md && md.padrao) || {}, padraoLocal || {}, (dados && dados.v) || {}); }
  /* a senha não fica escrita no arquivo do mapa: guarda-se um resumo (é simulação, não proteção de verdade) */
  const resumo = (s) => { let h = 2166136261; for (const c of String(s).toUpperCase()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

  /** Máquina de exemplo (simulador de BIOS sozinho): marcas fictícias; tamanhos e números de um computador de 2011 como o das fotos */
  const HW_PADRAO = {
    placa: 'OB-H55M-X', cpu: { fab: '\u00cdcone', nome: 'V5 CPU 650', freq: 3.2, turbo: 3.46, nucleos: 2, threads: 4, l1: 128, l2: 512, l3: 4096, multi: 24 },
    memMB: 4096, memTipo: 'DDR3', memMhz: 1333, pentes: [{ slot: 'DIMM_A1', mb: 2048 }, { slot: 'DIMM_B1', mb: 2048 }],
    discos: [null, { tipo: 'Hard Disk', vendor: 'Sans\u00e3o SSD PLUS 120GB', tam: '120GB', dma: 'Ultra DMA-5' }, null, null, null], nvme: [],
    usb: [{ nome: 'Multi Flash Reader' }], video: 'integrado', mac: '02-1A-38-5F-0E-31', serie: '1A2B3C4D5E', cooler: true, aberto: false, rpm: 2315, tCpu: 71, tSis: 46,
  };

  // ═════════════════════════════════════════ sessão de setup ═════════════════════════════════════════
  /** opc = { hw, dados, modelo, padrao, aoGravar(dados), aoSair({salvou, reiniciar, bootar}), agora() } */
  function Sessao(opc) {
    this.opc = opc; this.dados = JSON.parse(JSON.stringify(opc.dados || {})); this.modelo = opc.modelo || this.dados.modelo || 'classica'; if (!B.MODELOS[this.modelo]) this.modelo = 'classica'; this.dados.modelo = this.modelo;
    this.hw = Object.assign({}, B.MODELOS[this.modelo].hw || HW_PADRAO, opc.hw || {}); this.v = valores(this.dados, opc.padrao); this._base = valores({ modelo: this.modelo }, opc.padrao); this._v0 = JSON.stringify(this.v);
    this.ordem = this._ordemAtual(this.dados.ordem); this.rel = this.dados.relogio || 0; this.esq = this.dados.esquema || 0; this.t0 = performance.now(); this.fim = false; this.sujo = true; this.mudou = false;
    this.motor = new (B.Motores[(B.MODELOS[this.modelo] || B.MODELOS.classica).motor])(this, B.MODELOS[this.modelo] || B.MODELOS.classica);
    this.canvas = this.motor.canvas; this.W = this.motor.W; this.H = this.motor.H;
  }
  Sessao.prototype = {
    pt() { return this.v.lang === 'Portuguese'; },
    T(s) { return this.pt() && B.traduzir ? B.traduzir(s) : s; },
    data() { return new Date(Date.now() + this.rel); },
    /** dispositivos de partida, na ordem gravada; os novos entram no fim */
    dispositivos() {
      const h = this.hw, L = []; h.discos.forEach((d, i) => { if (d && d.tipo !== 'ATAPI CDROM') L.push({ id: 'sata' + (i + 1), cls: 'hd', nome: 'SATA:PS-' + d.vendor, curto: d.vendor, tam: d.tam }); });
      const nv = (h.nvme || []).map((d, i) => ({ id: 'nvme' + (i + 1), cls: 'hd', nome: 'NVME:' + d.vendor, curto: d.vendor, tam: d.tam })); if (this.modelo === 'grafica') L.unshift(...nv); else L.push(...nv);
      h.discos.forEach((d, i) => { if (d && d.tipo === 'ATAPI CDROM') L.push({ id: 'cd' + (i + 1), cls: 'cd', nome: 'CDROM:PS-' + d.vendor, curto: d.vendor }); });
      (h.usb || []).forEach((d, i) => L.push({ id: d.id || 'usb' + (i + 1), cls: 'usb', nome: 'USB:' + d.nome, curto: d.nome })); if (this.v.lanRom === 'Enabled') L.push({ id: 'pxe', cls: 'rede', nome: 'Network:PXE Boot ROM', curto: 'PXE' });
      return L;
    },
    _ordemAtual(gr) { const ds = this.dispositivos(), ids = ds.map((d) => d.id), out = (gr || []).filter((x) => ids.indexOf(String(x).replace('-', '')) >= 0); ids.forEach((i) => { if (out.indexOf(i) < 0 && out.indexOf('-' + i) < 0) out.push(i); }); return out; },   /* '-id' = desligado no menu de partida */
    disp(id) { id = String(id || '').replace('-', ''); return this.dispositivos().find((d) => d.id === id); },
    definir(id, val) { if (this.v[id] === val) return; this.v[id] = val; this.mudou = true; this.sujo = true; if (id === 'lanRom') this.ordem = this._ordemAtual(this.ordem); if (id === 'tpm' || id === 'tpmCmd') this.v.tpmDono = this.v.tpmDono || 'Owned'; },
    /** valor seguinte/anterior (teclas + e -) */
    girar(id, ops, d) { const i = ops.indexOf(this.v[id]); this.definir(id, ops[((i < 0 ? 0 : i) + d + ops.length) % ops.length]); },
    padroes() { const p = Object.assign({}, this._base); p.lang = this.v.lang; p.patrimonial = this.v.patrimonial; p.serie = this.v.serie; p.tpmDono = this.v.tpmDono; this.v = p; this.ordem = this._ordemAtual([]); this.mudou = true; this.sujo = true; },
    descartar() { this.v = JSON.parse(this._v0); this.ordem = this._ordemAtual(this.dados.ordem); this.rel = this.dados.relogio || 0; this.mudou = false; this.sujo = true; },
    salvar() {
      const base = this._base, v = {}; Object.keys(this.v).forEach((k) => { if (this.v[k] !== base[k]) v[k] = this.v[k]; });
      Object.assign(this.dados, { modelo: this.modelo, v, ordem: this.ordem.slice(), relogio: Math.round(this.rel), esquema: this.esq }); if (this.v.chassiReset === 'Enabled') delete this.dados.v.chassiReset;
      this._v0 = JSON.stringify(this.v); this.mudou = false; if (this.opc.aoGravar) this.opc.aoGravar(JSON.parse(JSON.stringify(this.dados)));
    },
    /** data e hora valem na hora (como no relógio de verdade), sem esperar o "salvar" */
    acertarRelogio(ms) { this.rel += ms; this.dados.relogio = Math.round(this.rel); this.sujo = true; if (this.opc.aoGravar) { const d = JSON.parse(JSON.stringify(this.opc.dados || {})); d.relogio = this.dados.relogio; this.opc.dados = d; this.opc.aoGravar(d); } },
    senha(tipo) { return this.dados[tipo === 'user' ? 'senhaU' : 'senhaS'] || ''; },
    definirSenha(tipo, s) { this.dados[tipo === 'user' ? 'senhaU' : 'senhaS'] = s ? resumo(s) : ''; this.mudou = true; this.sujo = true; if (tipo !== 'user' && !s) this.dados.senhaU = ''; },
    confereSenha(s) { const r = resumo(s); return r === this.dados.senhaS ? 'sup' : r === this.dados.senhaU ? 'user' : null; },
    sair(info) { if (this.fim) return; this.fim = true; if (info && info.salvou) this.salvar(); if (this.opc.aoSair) this.opc.aoSair(Object.assign({ reiniciar: true }, info)); },
    /** sensores: variam devagar, seguem os ajustes de ventoinha e a existência do cooler */
    sensores() {
      const t = (performance.now() - this.t0) / 1000, h = this.hw, o = Math.sin(t / 7) * 1.4 + Math.sin(t / 2.3) * 0.7, cheio = this.v.fanCtl === 'Disabled', man = this.v.fanModo === 'Manual';
      const base = h.cooler === false ? Math.min(104, h.tCpu + t * 0.6) : h.tCpu - (cheio ? 9 : man ? (parseInt(this.v.fanIdle, 10) - 40) * 0.15 : 0), cpu = Math.round(base + o);
      const pct = B.curvaVent && this.modelo === 'grafica' ? B.curvaVent(this.v, cpu) : cheio ? 100 : Math.max(man ? parseInt(this.v.fanIdle, 10) : 40, Math.min(100, (man ? parseInt(this.v.fanIdle, 10) : 40) + (cpu - (man ? +this.v.fanIni : 42)) * (man ? +this.v.fanSlope : 0.35)));
      return { cpu, sis: Math.round(h.tSis + Math.sin(t / 11) * 0.8), rpm: h.cooler === false ? 0 : Math.round((h.rpm + Math.sin(t / 1.7) * 6) * (0.55 + 0.45 * pct / 100) / 0.78 / 8) * 8 - 1, vcore: (1.301 + Math.round(Math.sin(t / 1.9)) * 0.008).toFixed(3), v33: '3.353', v5: '4.959', v12: (12.096 + Math.round(Math.sin(t / 3.1)) * 0.048).toFixed(3), pct };
    },
    tecla(k, ev) { if (this.fim) return true; const r = this.motor.tecla(k, ev); this.sujo = true; return r !== false; },
    apontar(tipo, x, y, bt) { if (this.fim) return; if (this.motor.apontar) this.motor.apontar(tipo, x, y, bt); },
    quadro(agora) { return this.motor.quadro(agora == null ? performance.now() : agora, this.sujo) && (this.sujo = false, true); },
    destruir() { this.fim = true; },
  };
  B.Motores = B.Motores || {}; B.MODELOS = B.MODELOS || {};

  // ═════════════════════════════════════════ janelas comuns do modo texto ═════════════════════════════════════════
  /** Janelas das fotos. cores = { fundo, letra, linha, sel, bt, btF } */
  const Jan = {
    lista(t, T, j, cor) {   /* "Options": título no meio da linha de cima, 3 letras de moldura em cada canto */
      const n = j.ops.length, vis = Math.min(n, 19), lar = Math.max(22, Math.max(...j.ops.map((o) => T(o).length)) + 4), h = vis + 2, x = (80 - lar) >> 1, y = (25 - h) >> 1; if (j.sel < j.rol) j.rol = j.sel; if (j.sel >= (j.rol || 0) + vis) j.rol = j.sel - vis + 1; j.rol = j.rol || 0;
      t.encher(x, y, lar, h, ' ', cor.letra, cor.fundo); t.caixa(x, y, lar, h, cor.linha, cor.fundo); t.por(x + 3, y, ' '.repeat(lar - 6)); const tit = T(j.tit || 'Options'); t.por((80 - tit.length) >> 1, y, tit, cor.linha);
      for (let i = 0; i < vis; i++) { const o = j.ops[i + j.rol]; t.por(x + 2, y + 1 + i, T(o).padEnd(lar - 4), i + j.rol === j.sel ? cor.sel : cor.letra, i + j.rol === j.sel && cor.selF != null ? cor.selF : cor.fundo); }
      t.sombra(x, y, lar, h); j._r = { x: x + 1, y: y + 1, w: lar - 2, h: vis };
    },
    msg(t, T, j, cor) {
      let L = []; j.txt.forEach((s) => L = L.concat(quebrar(T(s), 58))); const lar = Math.max(24, Math.max(...L.map((l) => l.length)) + 6), h = L.length + 6, x = (80 - lar) >> 1, y = (25 - h) >> 1;
      t.encher(x, y, lar, h, ' ', cor.letra, cor.fundo); t.caixa(x, y, lar, h, cor.linha, cor.fundo); const bloco = L.length > 1;
      L.forEach((l, i) => t.por(bloco && !/\?$/.test(l) ? x + 3 : (80 - l.length) >> 1, y + 2 + i, l, cor.letra)); t.por(x, y + h - 3, '\u251c' + '\u2500'.repeat(lar - 2) + '\u2524', cor.linha);
      const bs = j.bt.map((b) => '[' + T(b) + ']'), vao = Math.max(2, (lar >> 1) - 10), tot = bs.reduce((a, b) => a + b.length, 0) + (bs.length > 1 ? vao : 0); let bx = x + ((lar - tot) >> 1); j._b = [];
      bs.forEach((b, i) => { t.por(bx, y + h - 2, b, i === j.sel ? cor.bt : cor.letra, i === j.sel ? cor.btF : cor.fundo); j._b.push({ x: bx, y: y + h - 2, w: b.length }); bx += b.length + vao; }); t.sombra(x, y, lar, h);
    },
    senha(t, T, j, cor) { const r = T(j.rot), lar = r.length + 15, x = (80 - lar) >> 1, y = 10; t.encher(x, y, lar, 5, ' ', cor.letra, cor.fundo); t.caixa(x, y, lar, 5, cor.linha, cor.fundo); t.por(x + 3, y + 2, r, cor.letra); t.por(x + 3 + r.length + 2, y + 2, '*'.repeat(j.val.length).padEnd(6), BRANCO, CINZA); t.sombra(x, y, lar, 5); },
  };

  // ═════════════════════════════════════════ motor A: menu em abas (fotos) ═════════════════════════════════════════
  /* modelo = { abas:[{rot,col,pag}], paginas:{id:{tit,itens(s)}}, tema:[...], cop, linhas:{...} } */
  function MotorAbas(ses, md) { this.s = ses; this.m = md; this.t = new Tela(); this.canvas = this.t.canvas; this.W = 640; this.H = 400; this.aba = 0; this.pilha = [{ p: md.abas[0].pag, sel: -1, rol: 0 }]; this.jan = null; this.campo = 0; this._ts = 0; this._ini(); }
  MotorAbas.prototype = {
    get topo() { return this.pilha[this.pilha.length - 1]; },
    pagina() { return this.m.paginas[this.topo.p]; },
    itens() { const s = this.s; return this.pagina().itens(s, s.v, s.hw).filter((i) => i && !(i.oc && i.oc(s.v))); },
    livre(i) { return i && 'op sub hora data txt ac'.split(' ').indexOf(i.t) >= 0 && !(i.des && i.des(this.s.v)); },
    _ini() { const L = this.itens(), k = this.topo; if (!this.livre(L[k.sel])) { k.sel = L.findIndex((i) => this.livre(i)); } this.campo = 0; },
    tecla(k, ev) {
      if (this.jan) return this._teclaJan(k, ev);
      const L = this.itens(), tp = this.topo, it = L[tp.sel], s = this.s;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { if (this.pilha.length > 1) return true; this.irAba((this.aba + (k === 'ArrowRight' ? 1 : this.m.abas.length - 1)) % this.m.abas.length); return true; }
      if (k === 'ArrowDown' || k === 'ArrowUp') { const d = k === 'ArrowDown' ? 1 : -1; let i = tp.sel; for (let n = 0; n < L.length; n++) { i = (i + d + L.length) % L.length; if (this.livre(L[i])) break; } tp.sel = i; this.campo = 0; return true; }
      if (k === 'Home' || k === 'End' || k === 'PageUp' || k === 'PageDown') {
        const liv = L.map((x, i) => (this.livre(x) ? i : -1)).filter((x) => x >= 0); if (!liv.length) return true;
        if (k === 'Home' || k === 'PageUp') { tp.sel = liv[0]; tp.rol = 0; } else { tp.sel = liv[liv.length - 1]; tp.rol = Math.max(0, this._nLin(L) - 18); tp.fixo = true; } this.campo = 0; return true;
      }
      if (k === 'Tab') { if (it && (it.t === 'hora' || it.t === 'data')) this.campo = (this.campo + (ev && ev.shiftKey ? 2 : 1)) % 3; return true; }
      if (k === '+' || k === '-' || k === '=' || k === ' ') { const d = k === '-' ? -1 : 1; if (!it) return true; if (it.t === 'op') { if (it.ger) it.ger(d); else s.girar(it.id, it.ops, d); } else if (it.t === 'hora') s.acertarRelogio(d * [3600e3, 60e3, 1e3][this.campo]); else if (it.t === 'data') this._data(d); return true; }
      if (it && it.t === 'txt' && (k.length === 1 || k === 'Backspace')) { let v = s.v[it.id] || ''; v = k === 'Backspace' ? v.slice(0, -1) : v.length < it.max ? v + k : v; s.definir(it.id, v); return true; }
      if (it && (it.t === 'hora' || it.t === 'data') && /^\d$/.test(k)) { this._digito(it.t, +k); return true; }
      if (k === 'Enter') { if (!it) return true; this._entrar(it); return true; }
      if (k === 'Escape') { if (this.pilha.length > 1) { this.pilha.pop(); this.campo = 0; return true; } this.m.esc ? this.m.esc(this) : this.perguntar('Discard changes and exit setup?', () => s.sair({ salvou: false })); return true; }
      if (k === 'F1') { this.jan = { t: 'ajuda' }; return true; }
      if (k === 'F2' || k === 'F3') { if (this.m.tema.length > 1) { s.esq = (s.esq + (k === 'F3' ? 1 : this.m.tema.length - 1)) % this.m.tema.length; this.t.refazer(); } return true; }
      if (k === 'F7') { this.perguntar('Discard Changes?', () => { s.descartar(); this._ini(); }); return true; }
      if (k === 'F9') { this.perguntar('Load Optimal Defaults?', () => s.padroes()); return true; }
      if (k === 'F10') { this.perguntar('Save configuration changes and exit setup?', () => s.sair({ salvou: true })); return true; }
      return k.length > 1 && /^F\d+$/.test(k);
    },
    irAba(i) { this.aba = i; this.pilha = [{ p: this.m.abas[i].pag, sel: -1, rol: 0 }]; this._ini(); },
    _entrar(it) {
      const s = this.s;
      if (it.t === 'sub') { this.pilha.push({ p: it.p, sel: -1, rol: 0 }); this._ini(); } else if (it.t === 'ac') it.fn(this, s); else if (it.t === 'hora' || it.t === 'data') this.campo = (this.campo + 1) % 3;
      else if (it.t === 'op') { const cur = it.atual ? it.atual() : s.v[it.id]; this.jan = { t: 'lista', ops: it.ops, sel: Math.max(0, it.ops.indexOf(cur)), rol: 0, ok: (o) => { if (it.def) it.def(o); else s.definir(it.id, o); } }; }
    },
    perguntar(txt, ok, bt) { this.jan = { t: 'msg', txt: [].concat(txt), bt: bt || ['Ok', 'Cancel'], sel: 0, ok }; },
    pedirSenha(rot, ok) { this.jan = { t: 'senha', rot, val: '', ok }; },
    _teclaJan(k, ev) {
      const j = this.jan;
      if (j.t === 'ajuda') { if (k === 'Enter' || k === 'Escape' || k === ' ') this.jan = null; return true; }
      if (j.t === 'senha') { if (k === 'Escape') { this.jan = null; if (j.fim) j.fim(); } else if (k === 'Enter') { this.jan = null; j.ok(j.val); } else if (k === 'Backspace') j.val = j.val.slice(0, -1); else if (k.length === 1 && j.val.length < 6) j.val += k; return true; }
      if (j.t === 'lista') { if (k === 'Escape') this.jan = null; else if (k === 'ArrowDown') j.sel = (j.sel + 1) % j.ops.length; else if (k === 'ArrowUp') j.sel = (j.sel + j.ops.length - 1) % j.ops.length; else if (k === 'Home') j.sel = 0; else if (k === 'End') j.sel = j.ops.length - 1; else if (k === 'Enter') { this.jan = null; j.ok(j.ops[j.sel], j.sel); } return true; }
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') j.sel = (j.sel + 1) % j.bt.length; else if (k === 'Escape') this.jan = null; else if (k === 'Enter') { this.jan = null; if (j.sel === 0 && j.ok) j.ok(); }
      else if (/^[yYsS]$/.test(k) && j.ok) { this.jan = null; j.ok(); } else if (/^[nN]$/.test(k)) this.jan = null;
      return true;
    },
    _data(d) { const D = this.s.data(), E = new Date(D); if (this.campo === 0) E.setMonth(E.getMonth() + d); else if (this.campo === 1) E.setDate(E.getDate() + d); else E.setFullYear(E.getFullYear() + d); this.s.acertarRelogio(E - D); },
    _digito(t, n) { const a = performance.now(), D = this.s.data(), E = new Date(D); this._dig = a - (this._digT || 0) < 2500 && this._digC === t + this.campo ? String(this._dig) + n : String(n); this._digT = a; this._digC = t + this.campo; let v = +this._dig;
      if (t === 'hora') { v = +String(v).slice(-2); if (this.campo === 0) { if (v > 23) v = n; E.setHours(v); } else if (this.campo === 1) { if (v > 59) v = n; E.setMinutes(v); } else { if (v > 59) v = n; E.setSeconds(v); } }
      else if (this.campo === 0) { v = +String(v).slice(-2); if (v > 12) v = n; if (v > 0) E.setMonth(v - 1); } else if (this.campo === 1) { v = +String(v).slice(-2); if (v > 31) v = n; if (v > 0) E.setDate(v); } else { if (this._dig.length < 4) return; E.setFullYear(+this._dig.slice(-4)); }
      this.s.acertarRelogio(E - D); },
    _nLin(L) { return L.length; },
    /** mouse/toque no modo texto: as BIOS das fotos não têm; aqui serve para quem está no celular */
    apontar(tipo, px, py) {
      if (tipo !== 'baixo') return; const x = Math.floor(px * 80), y = Math.floor(py * 25), j = this.jan; this.s.sujo = true;
      if (j) { if (j.t === 'lista' && j._r) { if (x >= j._r.x && x < j._r.x + j._r.w && y >= j._r.y && y < j._r.y + j._r.h) { j.sel = y - j._r.y + (j.rol || 0); this._teclaJan('Enter'); } else this.jan = null; } else if (j.t === 'msg') { const i = (j._b || []).findIndex((b) => y === b.y && x >= b.x && x < b.x + b.w); if (i >= 0) { j.sel = i; this._teclaJan('Enter'); } } else if (j.t === 'ajuda') this.jan = null; return; }
      if (y === this.m.lin.menu && this.pilha.length === 1) { const i = this.m.abas.findIndex((a) => x >= a.col - 1 && x <= a.col + this.s.T(a.rot).length); if (i >= 0) this.irAba(i); return; }
      const r = this._mapa && this._mapa[y]; if (r != null && x < 54) { if (this.topo.sel === r) { const it = this.itens()[r]; if (it.t !== 'hora' && it.t !== 'data') this._entrar(it); else this.campo = (this.campo + 1) % 3; } else { this.topo.sel = r; this.campo = 0; } return; }
      if (x >= 54 && y >= 15 && this._leg) { const l = this._leg[y - 15]; if (l) { const m = { Enter: 'Enter', F1: 'F1', F10: 'F10', ESC: 'Escape', Tab: 'Tab', '+-': '+' }[l[0]]; if (m) this.tecla(m); } }
    },
    legenda(it) {
      const L = [['\u2190\u2192'.replace('\u2190\u2192', '\u2190\u2192'), 'Select Screen'], ['\u2191\u2193', 'Select Item']]; const t = it && it.t;
      if (t === 'op') L.push(['+-', 'Change Option']); else if (t === 'hora' || t === 'data') L.push(['+-', 'Change Field'], ['Tab', 'Select Field']); else if (t === 'sub') L.push(['Enter', 'Go to Sub Screen']); else if (t === 'ac') L.push(['Enter', it.leg || 'Go to Sub Screen']);
      L.push(['F1', 'General Help'], ['F10', 'Save and Exit'], ['ESC', 'Exit']); return L;
    },
    desenhar() { (this.m.desenhar || desenharAbas).call(this, this.t, this.s, this.m); },
    quadro(agora, sujo) { if (sujo || agora - this._ts > 480) { this._ts = agora; this.desenhar(); } return this.t.pintar(agora - this.s.t0); },
  };
  B.Motores.abas = MotorAbas;

  /** Desenho das fotos (moldura, painel de ajuda à direita, legenda) */
  function desenharAbas(t, s, m) {
    const T = (x) => s.T(x), C = m.tema[s.esq] || m.tema[0], L = this.itens(), tp = this.topo, pg = this.pagina();
    if (!this.livre(L[tp.sel])) this._ini();
    t.limpar(C.item, C.fundo); t.onda = C.onda; const tit = T(m.titulo); t.por((80 - tit.length) >> 1, 0, tit, C.titF, 0);
    t.encher(0, 1, 80, 1, ' ', C.menu, C.menuF);
    m.abas.forEach((a, i) => { if (this.pilha.length > 1 && i !== this.aba) return; const on = i === this.aba; t.por(a.col, 1, T(a.rot), on ? C.aba : C.menu, on ? C.abaF : C.menuF); });
    t.caixa(0, 2, 80, 22, C.linha, C.fundo); t.por(54, 2, '\u252c', C.linha); for (let y = 3; y < 23; y++) t.por(54, y, '\u2502', C.linha); t.por(54, 23, '\u2534', C.linha);
    t.por(2, 3, T(pg.tit), C.tit); t.por(2, 4, '\u2500'.repeat(51), C.linha);
    const vis = 18, n = L.length; if (tp.sel >= 0 && !tp.fixo) { if (tp.sel < tp.rol) tp.rol = tp.sel; if (tp.sel >= tp.rol + vis) tp.rol = tp.sel - vis + 1; const pr = L.findIndex((x) => this.livre(x)); if (tp.sel === pr && tp.sel < vis) tp.rol = 0; } tp.fixo = false; tp.rol = Math.max(0, Math.min(tp.rol, Math.max(0, n - vis))); this._mapa = {};
    for (let i = 0; i < vis && i + tp.rol < n; i++) { const it = L[i + tp.rol], y = 5 + i, on = i + tp.rol === tp.sel, liv = this.livre(it); if (liv) this._mapa[y] = i + tp.rol; linhaItem(t, s, it, y, on, liv, C, this.campo); }
    if (n > vis + tp.rol) t.por(53, 22, '\u25bc', C.linha); if (tp.rol > 0) t.por(53, 5, '\u25b2', C.linha);
    const it = L[tp.sel];
    if (it) { if (it.aj == null && it.t === 'op') { t.encher(56, 3, 22, 1, ' ', C.opF, C.opB); const o = T('Options'); t.por(56 + ((22 - o.length) >> 1), 3, o, C.opF); it.ops.slice(0, 9).forEach((o, i) => t.por(56, 5 + i, T(o).slice(0, 23), C.ajuda)); }
      else quebrar(T(it.aj || ''), 23).slice(0, 11).forEach((l, i) => t.por(56, 3 + i, l.slice(0, 23), C.ajuda)); }
    this._leg = this.legenda(it); this._leg.forEach((l, i) => { t.por(56, 15 + i, l[0], C.ajuda); t.por(62, 15 + i, T(l[1]).slice(0, 17), C.ajuda); });
    t.encher(0, 24, 80, 1, ' ', C.pe, C.peF); t.por((80 - m.cop.length) >> 1, 24, m.cop, C.pe);
    janelas(t, s, this.jan, C);
  }
  function janelas(t, s, j, C) {
    if (!j) return; const T = (x) => s.T(x);
    if (j.t === 'lista') Jan.lista(t, T, j, C.lista); else if (j.t === 'msg') Jan.msg(t, T, j, C.msg); else if (j.t === 'senha') Jan.senha(t, T, j, C.msg); else if (j.t === 'ajuda') {
      const c = C.msg, L = [['\u2190\u2192', 'Select Screen', '\u2191\u2193', 'Select Item'], ['+-', 'Change Option/Field', 'Enter', 'Go to Sub Screen'], ['PGDN', 'Next Page', 'PGUP', 'Previous Page'], ['HOME', 'Go to Top of Screen', 'END', 'Go to Bottom of Screen'], ['F2/F3', 'Change Colors', 'F7', 'Discard Changes'], ['F9', 'Load Optimal Defaults', 'F10', 'Save and Exit'], ['ESC', 'Exit', '', '']];
      t.encher(8, 6, 64, 14, ' ', c.letra, c.fundo); t.caixa(8, 6, 64, 14, c.linha, c.fundo); t.por(11, 8, T('General Help'), c.letra); L.forEach((l, i) => { t.por(11, 9 + i, l[0], c.letra); t.por(17, 9 + i, T(l[1]).slice(0, 23), c.letra); t.por(41, 9 + i, l[2], c.letra); t.por(47, 9 + i, T(l[3]).slice(0, 23), c.letra); });
      t.por(8, 17, '\u251c' + '\u2500'.repeat(62) + '\u2524', c.linha); t.por(37, 18, '[Ok]', c.bt, c.btF); t.sombra(8, 6, 64, 14);
    }
  }
  /** uma linha do painel da esquerda */
  function linhaItem(t, s, it, y, on, liv, C, campo) {
    const T = (x) => s.T(x), x0 = 2 + (it.n || 0) * 2, cv = 33, f = on ? C.sel : liv ? C.item : C.info; if (on && C.selF != null) t.encher(2, y, 51, 1, ' ', C.sel, C.selF); const bg = on && C.selF != null ? C.selF : null;
    if (it.t === 'esp') return; if (it.t === 'tr') { t.por(2, y, '\u2500'.repeat(51), C.linha); return; }
    if (it.t === 'tit') { t.por(x0, y, T(it.r), C.tit); return; } if (it.t === 'inf') { t.por(x0, y, typeof it.r === 'function' ? it.r() : T(it.r), C.info); return; }
    if (it.t === 'par') { t.por(x0, y, T(it.r), C.info); t.por(cv + (it.d || 0), y, typeof it.val === 'function' ? it.val() : T(it.val), C.info); return; }
    if (it.t === 'sub') { t.por(2, y, '\u25ba', f, bg); t.por(4, y, T(it.r).slice(0, 28), f, bg); if (it.val) t.por(cv, y, '[' + T(it.val()) + ']', f, bg); return; }
    if (it.t === 'ac') { t.por(x0, y, T(it.r), f, bg); if (it.val) t.por(cv + (it.d || 0), y, '[' + T(it.val) + ']', f, bg); return; }
    if (it.t === 'txt') { t.por(x0, y, T(it.r), f, bg); t.por(cv, y, '[' + String(s.v[it.id] || '').padEnd(it.max) + ']', on ? C.sel : C.item, bg); return; }
    if (it.t === 'hora' || it.t === 'data') {
      t.por(x0, y, T(it.r), f, bg); const D = s.data(), p = it.t === 'hora' ? [d2(D.getHours()), d2(D.getMinutes()), d2(D.getSeconds())] : [d2(D.getMonth() + 1), d2(D.getDate()), String(D.getFullYear())], pre = it.t === 'data' ? T(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][D.getDay()]) + ' ' : '', sep = it.t === 'hora' ? ':' : '/';
      const n = on && C.selF != null ? C.sel : C.item; let x = cv; t.por(x, y, '[' + pre, n, bg); x += 1 + pre.length; p.forEach((q, i) => { t.por(x, y, q, on && i === campo ? C.sel : n, on && C.selF != null && i === campo ? C.campoF : bg); if (on && C.selF != null && i === campo) t.cor(x, y, q.length, 1, C.campo, C.campoF); x += q.length; if (i < 2) { t.por(x, y, sep, n, bg); x++; } }); t.por(x, y, ']', n, bg); return;
    }
    if (it.t === 'op') { t.por(x0, y, T(it.r), f, bg); const v = it.atual ? it.atual() : s.v[it.id], larg = it.w || 18, txt = (it.un ? it.un(v) : T(v) || '').slice(0, larg); t.por(cv + (it.d || 0), y, '[' + txt + ']', f, bg); }
  }

  // ═════════════════════════════════════════ partida (POST) ═════════════════════════════════════════
  /** Desenha a tela de partida no modo texto. o = { modelo, hw, v, dt (ms), fase:'post'|'logo', msg, extra:[{t,cor}] } */
  function post(t, o) {
    const m = B.MODELOS[o.modelo] || B.MODELOS.classica, h = Object.assign({}, m.hw || HW_PADRAO, o.hw || {}), v = o.v, pt = v.lang === 'Portuguese', T = (s) => (pt && B.traduzir ? B.traduzir(s) : s); t.limpar(CINZA, PRETO);
    const c = h.cpu, L = [], p = (s, f) => L.push([s, f]); const dt = o.dt || 0, quieto = v.quiet === 'Enabled' && !o.mostrar, passo = v.quick === 'Enabled' ? 1 : 1.7, conta = Math.min(h.memMB, Math.floor(h.memMB * Math.max(0, dt / passo - 250) / 700 / 64) * 64);
    if (quieto && !o.extra) return false;   /* tela do logotipo: quem chama desenha */
    p(m.assin[0], BRANCO); p(m.assin[1]); p(''); p(h.placa + ' BIOS Revision ' + m.versao); p('CPU : ' + (c ? c.fab + ' ' + c.nome + ' @ ' + c.freq.toFixed(2) + 'GHz' : T('NOT DETECTED')), c ? null : 12); if (c) p(' ' + T('Speed') + ' : ' + c.freq.toFixed(2) + ' GHz   ' + T('Count') + ' : ' + c.threads); p('');
    p('DRAM Clocking = ' + (v.xmp !== 'Disabled' && h.xmpMhz ? h.xmpMhz : h.memMhz) + ' MHz ' + (h.memTipo || '')); p(T('Total Memory') + ' : ' + (h.memMB ? conta + 'MB ' + (conta >= h.memMB ? 'OK' : '') : T('ERROR')), h.memMB ? null : 12);
    if (v.usb === 'Enabled') { p(T('Initializing USB Controllers') + ' .. ' + (dt > 900 * passo ? T('Done.') : '')); const nu = (h.usb || []).length; p(T('USB Device(s)') + ' : ' + (h.teclado === false ? T('0 Keyboard, ') : T('1 Keyboard, ')) + (h.mouse === false ? T('0 Mouse, ') : T('1 Mouse, ')) + nu + ' ' + T('Storage Device')); } p('');
    if (v.sata === 'Enabled') h.discos.forEach((d, i) => p('SATA' + (i + 1) + '  : ' + (d ? d.vendor : T('Not Detected')))); else p(T('SATA Controller') + ' : ' + T('Disabled'));
    (h.nvme || []).forEach((d, i) => p('M.2_' + (i + 1) + '  : ' + d.vendor));
    if (v.fanCheck === 'Enabled' && h.cooler === false) p(T('CPU Fan Error!'), 12); if (v.chassi === 'Enabled' && h.aberto) p(T('Chassis intrusion detected!'), AMAR);
    (o.extra || []).forEach((e) => p(e.t, e.f || 12));
    const n = o.extra ? L.length : Math.min(L.length, Math.floor(dt / (95 * passo)) + 3); L.slice(0, Math.min(n, 23)).forEach((l, i) => t.por(0, i, l[0].slice(0, 80), l[1] == null ? CINZA : l[1]));
    if (o.msg) t.por(0, 24, o.msg, BRANCO); else if (v.msgDel === 'Enabled' && !o.extra) t.por(0, 24, T(m.teclas || 'Press DEL to run Setup, F11 for Boot Menu'), CINZA);
    return true;
  }
  /** menu de partida (F11): lista de dispositivos sobre a tela da partida */
  function menuPartida(t, T, disps, sel) { const ops = disps.map((d) => d.nome.slice(0, 40)).concat([T('Enter Setup')]), w = 46, h = ops.length + 7, x = 17, y = (25 - h) >> 1; t.encher(x, y, w, h, ' ', BRANCO, AZUL); t.caixa(x, y, w, h, BRANCO, AZUL); const c = (s) => x + ((w - s.length) >> 1); let s = T('Please select boot device:'); t.por(c(s), y + 1, s); t.por(x, y + 2, '\u251c' + '\u2500'.repeat(w - 2) + '\u2524'); ops.forEach((o, i) => t.por(x + 2, y + 3 + i, (' ' + o).padEnd(w - 4), i === sel ? AZUL : BRANCO, i === sel ? CINZA : AZUL)); t.por(x, y + h - 4, '\u251c' + '\u2500'.repeat(w - 2) + '\u2524'); s = T('\u2191 and \u2193 to move selection'); t.por(c(s), y + h - 3, s); s = T('ENTER to select / ESC to continue'); t.por(c(s), y + h - 2, s); return { x: x + 1, y: y + 3, w: w - 2, h: ops.length }; }

  /** nomes das teclas: aceita KeyboardEvent */
  function nomeTecla(e) { let k = e.key; if (k === 'Add') k = '+'; if (k === 'Subtract') k = '-'; if (k === 'Esc') k = 'Escape'; if (k === 'Del') k = 'Delete'; return k; }
  Object.assign(B, { Tela, Sessao, Jan, janelas, linhaItem, desenharAbas, MotorAbas, post, menuPartida, nomeTecla, PADRAO, HW_PADRAO, valores, resumo, quebrar, TIQUE, PAL, COR: { PRETO, AZUL, CIANO, VERM, CINZA, CINZAE, AZULC, AMAR, BRANCO, VERDEC: 10, CIANOC: 11, VERMC: 12 } });
});
