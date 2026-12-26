/* js/core/PrinterEngine.js — [155ª rodada, 05/10/2026] Lógica das impressoras (window.PrinterEngine / VirtualPrinter).
 *
 * Pedido: "Há o objeto impressora em 'Objetos'. Pode exclui-lo, pois é só uma caixa. Em seguida é possível construir uma nova sistemática para as
 * impressoras" + prompts 7_impressora.txt e 8_impressora.txt + pesquisa de mercado (claude/pesquisa-hardware-impressoras.md):
 *   - famílias: laser mono, laser colorida, tanque de tinta, matricial, térmica (cupom) e plotter — velocidade (ppm), bandeja, aquecimento e
 *     consumo reais de catálogo;
 *   - conexão USB ou REDE (Ethernet/Wi-Fi) com IP ESTÁTICO obrigatório (ex.: 192.168.1.250 — prática de mercado: impressora de rede não usa DHCP
 *     dinâmico para não "sumir" da fila dos computadores);
 *   - consumíveis: paperCount (papel, até a capacidade da bandeja) e tonerLevel (0–100 %): cada página gasta 1 folha e 0,2 % de toner/tinta;
 *   - estados: Iniciando sistema → Aquecendo → Pronta ↔ Imprimindo…; erros: Sem papel, Toner/tinta no fim, Papel atolado nos roletes, Offline;
 *   - falhas: atolamento aleatório (chance por página, configurável) trava o spooler até "Remover papel atolado"; queda de energia no meio da
 *     folha congela a página e marca o trabalho como CORROMPIDO (a folha fica presa); sem rede, os trabalhos ficam RETIDOS e continuam depois.
 * DADOS (persistem com o mapa): obj.impressora = { ligado, conexao: 'rede'|'usb'|'wifi', ip, mascara, gateway, papel, toner, fila: [jobs],
 *   atolada: { jobId, pagina, prog } | null, contador, chanceAtolamento, compartilhada }. serialize()/deserialize() no formato do prompt 7.
 */
(function () {
  'use strict';
  const S = () => window.PCSim;
  const FAMILIAS = {
    impressora_laser: { rotulo: 'Impressora laser monocromática (30 ppm, rede)', ppm: 30, bandeja: 250, aquecimentoS: 9, consumivel: 'toner', w: { imprimindo: 460, pronta: 8, espera: 1.5 }, rj45: true, wifi: true, dim: [0.36, 0.36, 0.19], cor: 0xe8e9eb, saida: 'topo', papel: 'A4' },
    impressora_laser_cor: { rotulo: 'Impressora laser colorida (26 ppm, duplex, rede)', ppm: 26, bandeja: 250, aquecimentoS: 12, consumivel: 'toner (CMYK)', w: { imprimindo: 400, pronta: 65, espera: 9.7 }, rj45: true, wifi: true, dim: [0.41, 0.48, 0.25], cor: 0xf1f2f4, saida: 'topo', papel: 'A4', colorida: true },
    impressora_tanque: { rotulo: 'Multifuncional tanque de tinta (10 ppm, Wi-Fi)', ppm: 10, bandeja: 100, aquecimentoS: 2, consumivel: 'tinta', w: { imprimindo: 12, pronta: 4, espera: 0.7 }, rj45: true, wifi: true, dim: [0.375, 0.347, 0.179], cor: 0x2c2f35, saida: 'frente', papel: 'A4', colorida: true, tanques: true },
    impressora_matricial: { rotulo: 'Impressora matricial 9 agulhas (formulário contínuo)', ppm: 6, bandeja: 500, aquecimentoS: 1, consumivel: 'fita', w: { imprimindo: 27, pronta: 5, espera: 1.1 }, rj45: false, wifi: false, dim: [0.35, 0.275, 0.16], cor: 0xd9d4c7, saida: 'traseira', papel: 'formulário 80 colunas' },
    impressora_termica: { rotulo: 'Impressora térmica de cupom 80 mm (Ethernet)', ppm: 40, bandeja: 300, aquecimentoS: 1, consumivel: 'bobina térmica', w: { imprimindo: 29, pronta: 2, espera: 1 }, rj45: true, wifi: false, dim: [0.14, 0.2, 0.15], cor: 0x1f2125, saida: 'cupom', papel: 'bobina 80 mm', termica: true },
    impressora_plotter: { rotulo: 'Plotter 24" (A1, rolo 610 mm, rede)', ppm: 1.6, bandeja: 120, aquecimentoS: 4, consumivel: 'tinta', w: { imprimindo: 35, pronta: 9, espera: 0.3 }, rj45: true, wifi: true, dim: [1.02, 0.53, 0.93], cor: 0x2a2d33, saida: 'frente', papel: 'rolo 610 mm', plotter: true, y0: 0 },
  };
  // [160ª] Pedido: "As que você fez são muito semelhantes. Pesquise sobre outras impressoras de marcas [...] multifuncionais comerciais.
  // Para integrar ao catálogo. E também modelos mais simples, como que são colocadas em casa." Medidas de fichas técnicas reais (out/2026; ver claude/pesquisa-hardware-impressoras.md): medidas L×P×A (mm, bandejas fechadas), ppm, bandeja, ADF, painel,
  // consumo (imprimindo/pronta/repouso, W) e consumível. `forma` escolhe a malha 3D (js/pc/pc-impressora.js). Valores "est." = não publicados.
  Object.assign(FAMILIAS, {
    impressora_mfp_a4: { rotulo: 'Multifuncional laser A4 (escritório)', modeloPadrao: 'imp_arauto_lp41', ppm: 40, bandeja: 350, aquecimentoS: 6, consumivel: 'toner', w: { imprimindo: 510, pronta: 7.5, espera: 0.9 }, rj45: true, wifi: true, dim: [0.42, 0.39, 0.323], cor: 0xeceded, saida: 'interna', papel: 'A4' },
    impressora_mfp_a3: { rotulo: 'Multifuncional A3 de piso (copiadora corporativa)', modeloPadrao: 'imp_copia_c81', ppm: 45, bandeja: 1140, aquecimentoS: 4, consumivel: 'toner', w: { imprimindo: 674, pronta: 71, espera: 0.7 }, rj45: true, wifi: false, dim: [0.62, 0.724, 1.13], cor: 0xeeeeec, saida: 'interna', papel: 'A3/A4', piso: true },
    impressora_jato: { rotulo: 'Multifuncional jato de tinta (casa / home office)', modeloPadrao: 'imp_arauto_j42', ppm: 8.5, bandeja: 60, aquecimentoS: 2, consumivel: 'cartuchos', w: { imprimindo: 20, pronta: 2.8, espera: 1.5 }, rj45: false, wifi: true, dim: [0.428, 0.332, 0.2], cor: 0xd9dad6, saida: 'frente', papel: 'A4', colorida: true },
  });
  const MODELOS = {
    // ── escritório: multifuncionais laser A4 ──
    imp_arauto_lp41: { tipo: 'impressora_mfp_a4', marca: 'Arauto', rotulo: 'Arauto Laser Pro MFP 41', forma: 'mfp', ppm: 40, bandeja: 350, saidaCap: 150, adf: 50, duplex: true, painel: { tipo: 'toque', pol: 2.7 }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'toner AR-15 (3.050 pág.)', w: { imprimindo: 510, pronta: 7.5, espera: 0.9 }, dim: [0.42, 0.39, 0.323], peso: 12.6, cor: 0xeceded, corTopo: 0x34373c, rj45: true, wifi: true, aquecimentoS: 6.3, saida: 'interna', papel: 'A4', gavetas: 1, mp: true, ciclo: 80000, colorida: false },
    imp_arauto_le43: { tipo: 'impressora_mfp_a4', marca: 'Arauto', rotulo: 'Arauto Laser Empresa MFP E43', forma: 'mfp', ppm: 38, bandeja: 350, saidaCap: 150, adf: 50, duplex: true, painel: { tipo: 'toque', pol: 4.3 }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'toner AR-20 (3.000 pág.)', w: { imprimindo: 525, pronta: 10.1, espera: 1.2 }, dim: [0.42, 0.39, 0.323], peso: 13.0, cor: 0xe4e5e7, corTopo: 0x2a2c30, rj45: true, wifi: false, aquecimentoS: 6.5, saida: 'interna', papel: 'A4', gavetas: 1, mp: true, ciclo: 100000, colorida: false },
    imp_arauto_lc43: { tipo: 'impressora_mfp_a4', marca: 'Arauto', rotulo: 'Arauto Laser Cor Pro MFP C43', forma: 'mfp', ppm: 33, bandeja: 300, saidaCap: 150, adf: 50, duplex: true, painel: { tipo: 'toque', pol: 4.3, inclinavel: true }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'toner AR-23 CMYK (K 2.000 pág.)', w: { imprimindo: 585, pronta: 18, espera: 0.8 }, dim: [0.421, 0.435, 0.384], peso: 20.4, cor: 0xf0f0ef, corTopo: 0x34373c, rj45: true, wifi: true, aquecimentoS: 9.5, saida: 'interna', papel: 'A4', gavetas: 1, mp: true, ciclo: 50000, colorida: true },
    imp_copia_c41: { tipo: 'impressora_mfp_a4', marca: 'Cópia', rotulo: 'Cópia Ágil C41', forma: 'mfp', ppm: 40, bandeja: 251, saidaCap: 150, adf: 100, duplex: true, painel: { tipo: 'toque', pol: 7, inclinavel: true }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax', 'e-mail'], consumivel: 'toner CMYK (K 2.400 pág.)', w: { imprimindo: 587, pronta: 29, espera: 1.3 }, dim: [0.478, 0.475, 0.491], peso: 27.1, cor: 0xf3f3f1, corTopo: 0x5a5e64, rj45: true, wifi: false, aquecimentoS: 6.2, saida: 'interna', papel: 'A4', gavetas: 1, mp: false, ciclo: 125000, colorida: true },
    // ── corporativo: multifuncionais A3 de piso ──
    imp_copia_c81: { tipo: 'impressora_mfp_a3', marca: 'Cópia', rotulo: 'Cópia Torre C81', forma: 'mfp_piso', ppm: 45, bandeja: 1140, saidaCap: 500, adf: 250, duplex: true, painel: { tipo: 'toque', pol: 10.1 }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax', 'e-mail'], consumivel: 'kit de toner CMYK (K 59.000 pág.)', w: { imprimindo: 674, pronta: 71, espera: 0.67 }, dim: [0.62, 0.724, 1.13], peso: 143, cor: 0xf0f0ee, corTopo: 0x4b4f55, rj45: true, wifi: false, aquecimentoS: 3.7, saida: 'interna', papel: 'A3/A4', gavetas: 2, rodizios: true, ciclo: 200000, colorida: true },
    imp_copia_b81: { tipo: 'impressora_mfp_a3', marca: 'Cópia', rotulo: 'Cópia Torre B81 (mono)', forma: 'mfp_piso', ppm: 45, bandeja: 1140, saidaCap: 500, adf: 130, duplex: true, painel: { tipo: 'toque', pol: 10.1 }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax', 'e-mail'], consumivel: 'toner (52.000 pág.)', w: { imprimindo: 674, pronta: 71, espera: 0.71 }, dim: [0.62, 0.723, 1.13], peso: 129.5, cor: 0xf0f0ee, corTopo: 0x4b4f55, rj45: true, wifi: false, aquecimentoS: 4.4, saida: 'interna', papel: 'A3/A4', gavetas: 2, rodizios: true, ciclo: 200000, colorida: false },
    imp_copia_c71: { tipo: 'impressora_mfp_a3', marca: 'Cópia', rotulo: 'Cópia Ágil C71 (1 gaveta + estante)', forma: 'mfp_piso', ppm: 30, bandeja: 620, saidaCap: 500, adf: 130, duplex: true, painel: { tipo: 'toque', pol: 7, inclinavel: true }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'toner CMYK (K 31.300 pág.)', w: { imprimindo: 600, pronta: 94, espera: 0.4 }, dim: [0.616, 0.671, 0.988], peso: 77.6, cor: 0xf2f2f0, corTopo: 0x55595f, rj45: true, wifi: true, aquecimentoS: 5.4, saida: 'interna', papel: 'A3/A4', gavetas: 1, estante: true, ciclo: 129000, colorida: true },
    imp_arauto_lc78: { tipo: 'impressora_mfp_a3', marca: 'Arauto', rotulo: 'Arauto Laser Cor MFP E78', forma: 'mfp_piso', ppm: 25, bandeja: 1140, saidaCap: 500, adf: 200, duplex: true, painel: { tipo: 'toque', pol: 10.1, inclinavel: true }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'toner AR-91 (K 29.000 pág.)', w: { imprimindo: 580, pronta: 32, espera: 0.8 }, dim: [0.585, 0.646, 0.908], peso: 82.7, cor: 0xe9eaec, corTopo: 0x34373c, rj45: true, wifi: false, aquecimentoS: 11.1, saida: 'interna', papel: 'A3/A4', gavetas: 2, ciclo: 110000, colorida: true },
    // ── casa / home office: jato de tinta ──
    imp_arauto_j42: { tipo: 'impressora_jato', marca: 'Arauto', rotulo: 'Arauto Jato 42', forma: 'jato', ppm: 8.5, bandeja: 60, saidaCap: 25, adf: 35, duplex: false, painel: { tipo: 'icones' }, funcoes: ['imprimir', 'copiar', 'digitalizar'], consumivel: 'cartuchos AR-30 (≈120 pág.)', w: { imprimindo: 20, pronta: 2.8, espera: 1.53 }, dim: [0.428, 0.332, 0.2], peso: 4.82, cor: 0xd9dad6, corTopo: 0x9a9c99, rj45: false, wifi: true, aquecimentoS: 2, saida: 'frente', papel: 'A4', entrada: 'traseira', ciclo: 1000, colorida: true },
    imp_arauto_jp91: { tipo: 'impressora_jato', marca: 'Arauto', rotulo: 'Arauto Jato Pro 91', forma: 'jato', ppm: 22, bandeja: 250, saidaCap: 60, adf: 35, duplex: true, painel: { tipo: 'toque', pol: 2.7 }, funcoes: ['imprimir', 'copiar', 'digitalizar', 'fax'], consumivel: 'cartuchos AR-93 (K ≈1.250 pág.)', w: { imprimindo: 25, pronta: 5.06, espera: 1.22 }, dim: [0.439, 0.343, 0.278], peso: 9.29, cor: 0xeef0f2, corTopo: 0x3d4b5e, rj45: true, wifi: true, aquecimentoS: 2, saida: 'frente', papel: 'A4', entrada: 'gaveta', ciclo: 25000, colorida: true },
    // ── casa: tanque de tinta ──
    imp_arauto_t58: { tipo: 'impressora_tanque', marca: 'Arauto', rotulo: 'Arauto Tanque 58', forma: 'tanque', ppm: 12, bandeja: 100, saidaCap: 30, adf: 0, painel: { tipo: 'icones' }, funcoes: ['imprimir', 'copiar', 'digitalizar'], consumivel: 'garrafas AR-53/AR-52 (≈6.000 pág.)', w: { imprimindo: 15, pronta: 3.02, espera: 1.10 }, dim: [0.435, 0.362, 0.157], peso: 5.03, cor: 0x5e6267, corTopo: 0x8d9196, rj45: false, wifi: true, aquecimentoS: 2, saida: 'frente', papel: 'A4', tanquesPos: 'frente', ciclo: 3000, colorida: true, tanques: true },
    imp_epsilon_t32: { tipo: 'impressora_tanque', marca: 'Épsilon', rotulo: 'Épsilon Tanque T32', forma: 'tanque', ppm: 10, bandeja: 100, saidaCap: 30, adf: 0, painel: { tipo: 'botoes' }, funcoes: ['imprimir', 'copiar', 'digitalizar'], consumivel: 'garrafas EP-54 (≈4.500 pág.)', w: { imprimindo: 12, pronta: 4, espera: 0.7 }, dim: [0.375, 0.347, 0.179], peso: 3.9, cor: 0x1f2125, corTopo: 0x2b2e33, rj45: false, wifi: true, aquecimentoS: 2, saida: 'frente', papel: 'A4', tanquesPos: 'direita', colorida: true, tanques: true },
    imp_canone_g31: { tipo: 'impressora_tanque', marca: 'Cânone', rotulo: 'Cânone Tanque G31', forma: 'tanque', ppm: 8.8, bandeja: 100, saidaCap: 50, adf: 0, painel: { tipo: 'lcd', pol: 1.2 }, funcoes: ['imprimir', 'copiar', 'digitalizar'], consumivel: 'garrafas CN-19 (≈6.000 pág.)', w: { imprimindo: 11, pronta: 1.2, espera: 0.2 }, dim: [0.445, 0.33, 0.163], peso: 6.3, cor: 0x1c1d20, corTopo: 0x26282c, rj45: false, wifi: true, aquecimentoS: 2, saida: 'frente', papel: 'A4', tanquesPos: 'frente', colorida: true, tanques: true },
    // ── casa / pequeno escritório: laser ──
    imp_arauto_lm14: { tipo: 'impressora_laser', marca: 'Arauto', rotulo: 'Arauto Laser MFP M14', forma: 'laser_mfp', ppm: 20, bandeja: 150, saidaCap: 100, adf: 0, painel: { tipo: 'botoes' }, funcoes: ['imprimir', 'copiar', 'digitalizar'], consumivel: 'toner AR-14 (975 pág.)', w: { imprimindo: 300, pronta: 2, espera: 0.6 }, dim: [0.36, 0.264, 0.197], peso: 5.39, cor: 0xf1f1f0, corTopo: 0x2b2d31, rj45: false, wifi: true, aquecimentoS: 8.5, saida: 'interna', papel: 'A4', ciclo: 8000 },
    imp_irmao_l23: { tipo: 'impressora_laser', marca: 'Irmão', rotulo: 'Irmão Laser L23', forma: 'laser_simples', ppm: 30, bandeja: 251, saidaCap: 150, adf: 0, duplex: true, painel: { tipo: 'lcd', linha: true }, funcoes: ['imprimir'], consumivel: 'toner IR-23 (2.600 pág.)', w: { imprimindo: 460, pronta: 48, espera: 6 }, dim: [0.356, 0.36, 0.183], peso: 7.2, cor: 0x3a3c40, corTopo: 0x2a2c30, rj45: false, wifi: true, aquecimentoS: 8.5, saida: 'topo', papel: 'A4', ciclo: 15000 },
  };
  Object.keys(MODELOS).forEach((k) => { MODELOS[k].id = k; });
  /** Modelos disponíveis para um tipo de impressora (o 1º "" = modelo genérico do tipo, quando o tipo não tem modelo padrão). */
  const modelosDo = (tipo) => Object.keys(MODELOS).filter((k) => MODELOS[k].tipo === tipo);
  const ehImp = (o) => !!(o && FAMILIAS[o.tipo]);
  const _cacheFam = new Map();
  /** Família + modelo escolhido (obj.impressora.modelo). Sem modelo: o padrão do tipo (ou a família genérica). */
  const familia = (o) => {
    const tipo = o && FAMILIAS[o.tipo] ? o.tipo : 'impressora_laser', base = FAMILIAS[tipo];
    let mid = o && o.impressora && o.impressora.modelo; if (!(mid && MODELOS[mid] && MODELOS[mid].tipo === tipo)) mid = base.modeloPadrao || '';
    const k = tipo + '|' + mid; let f = _cacheFam.get(k);
    if (!f) { f = mid ? Object.assign({}, base, MODELOS[mid], { modelo: mid, rotulo: MODELOS[mid].rotulo }) : Object.assign({ modelo: '' }, base); _cacheFam.set(k, f); }
    return f;
  };
  const uid = (p) => (p || 'job') + '_' + Math.random().toString(36).slice(2, 8);

  const IP0 = '192.168.1.250';
  function dados(o) {
    const f = familia(o), d = o.impressora || {};
    return Object.assign({ ligado: true, conexao: f.rj45 ? 'rede' : 'usb', ip: IP0, mascara: '255.255.255.0', gateway: '192.168.1.1', papel: Math.round(f.bandeja * 0.6), toner: 85, fila: [], atolada: null, contador: 0, chanceAtolamento: 0.03, compartilhada: false }, d, { fila: Array.isArray(d.fila) ? d.fila : [] });
  }

  const PrinterEngine = {
    FAMILIAS, MODELOS, modelosDo, familia, ehImpressora: ehImp, dados, rt: {},
    /** Grava `patch` em obj.impressora em todas as cópias do mapa e salva (sem refazer a malha: o 3D lê o estado a cada quadro). */
    gravar(id, patch, opc = {}) {
      const o0 = S().obj(id); if (!o0) return; const novo = Object.assign({}, dados(o0), patch);
      S().paraTodos(id, (o) => { o.impressora = JSON.parse(JSON.stringify(novo)); });
      if (opc.salvar !== false) S().salvar();
      if (window.MapView) MapView._redrawDirty = true;
      if (window.PrinterUI && PrinterUI.atualizarPainel) try { PrinterUI.atualizarPainel(id); } catch (e) { /* ignora */ }
    },
    portas(o) {
      const f = familia(o), [W, D, H] = f.dim, out = [], z = -D / 2 - 0.003;
      const P = (id, tipo, rotulo, x, y) => out.push({ id, tipo, rotulo, local: [x, y, z], normal: [0, 0, -1], ativa: true });
      P('ac', 'ac', 'Entrada de energia', -W * 0.32, Math.min(0.05, H * 0.3));
      P('usb', 'usb', 'USB (tipo B)', W * 0.08, Math.min(0.06, H * 0.4));
      if (f.rj45) P('rj45', 'rj45', 'Rede RJ45 (10/100)', W * 0.22, Math.min(0.06, H * 0.4));
      return out;
    },
    rede(o) { const d = dados(o); let h = 0; String(o.id).split('').forEach((ch) => { h = (h * 33 + ch.charCodeAt(0)) >>> 0; }); return { modo: 'estatico', hostname: String(o.nome || 'IMPRESSORA').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').toUpperCase().slice(0, 15).replace(/^-+|-+$/g, '') || 'IMPRESSORA', ip: d.ip, mascara: d.mascara, gateway: d.gateway, dns: '', mac: '00:1B:A9:' + [(h >>> 16) & 255, (h >>> 8) & 255, h & 255].map((x) => x.toString(16).padStart(2, '0')).join(':').toUpperCase() }; },
    energizada(map, o) { const e = S().fonteDeEnergia(map, o); return e.ok; },
    fase(o) { return (this.rt[o.id] || {}).fase || 'desligado'; },
    erro(o) { return (this.rt[o.id] || {}).erro || null; },
    redeAtiva(o) { const f = this.fase(o); return f !== 'desligado' && f !== 'iniciando' && dados(o).conexao !== 'usb'; },
    consumoW(o) { const f = familia(o), fs = this.fase(o); return fs === 'imprimindo' ? f.w.imprimindo : fs === 'aquecendo' || fs === 'iniciando' ? f.w.imprimindo * 0.7 : fs === 'desligado' ? f.w.espera * 0.3 : f.w.pronta; },
    /** Texto curto de estado (LCD / painel / 2D). */
    status(o) {
      const r = this.rt[o.id] || {}, d = dados(o);
      if (r.fase === 'desligado' || !r.fase) return 'Desligada';
      if (r.fase === 'iniciando') return 'Iniciando Sistema...';
      if (r.fase === 'aquecendo') return 'Aquecendo';
      if (r.fase === 'imprimindo') return 'Imprimindo...';
      if (r.erro === 'atolada') return 'Erro: Papel Atolado nos Roletes';
      if (r.erro === 'semPapel') return 'Sem papel — coloque papel na bandeja';
      if (r.erro === 'semToner') return /toner/.test(familia(o).consumivel) ? 'Substitua o toner' : 'Reabasteça: ' + familia(o).consumivel;
      if (r.erro === 'offline') return r.offUsb ? 'Offline (cabo USB solto)' : 'Offline (sem rede)';
      return d.toner < 10 ? 'Pronta — ' + familia(o).consumivel + ' baixo' : 'Pronta';
    },
    led(o) { const r = this.rt[o.id] || {}; if (!r.fase || r.fase === 'desligado') return 'off'; if (r.erro) return 'vermelho'; if (r.fase === 'imprimindo' || r.fase === 'aquecendo' || r.fase === 'iniciando') return 'laranja'; return 'verde'; },

    // ───────────────────────── fila e trabalhos ─────────────────────────
    /** Coloca um trabalho na fila da impressora. { titulo, texto, origem (id do computador), via ('usb'|'rede'|'servidor') } → job */
    enfileirar(id, job) {
      const o = S().obj(id); if (!o) return null; const d = dados(o);
      const linhas = String(job.texto || '').split('\n').length, f = familia(o), porPag = f.termica ? 30 : f.plotter ? 200 : 50;
      const j = Object.assign({ id: uid('job'), titulo: 'Documento', texto: '', paginas: Math.max(1, Math.ceil(linhas / porPag)), feitas: 0, status: 'na fila', t: Date.now() }, job);
      d.fila.push(j); this.gravar(id, { fila: d.fila });
      return j;
    },
    cancelar(id, jobId) { const o = S().obj(id); if (!o) return; const d = dados(o); d.fila.forEach((j) => { if (j.id === jobId && j.status !== 'concluido') j.status = 'cancelado'; }); this.gravar(id, { fila: d.fila }); },
    limparConcluidos(id) { const o = S().obj(id); if (!o) return; const d = dados(o); this.gravar(id, { fila: d.fila.filter((j) => ['na fila', 'imprimindo', 'retido'].indexOf(j.status) >= 0) }); },
    removerAtolamento(id) {
      const o = S().obj(id); if (!o) return false; const d = dados(o); if (!d.atolada) return false;
      d.fila.forEach((j) => { if (j.id === d.atolada.jobId && j.status === 'retido') j.status = 'na fila'; });
      this.gravar(id, { atolada: null, fila: d.fila }); const r = this.rt[id]; if (r) { r.erro = null; if (r.fase === 'erro') r.fase = 'pronta'; }
      if (window.Utils && Utils.toast) Utils.toast('🧻 Papel atolado removido — a impressão continua.', { duration: 1600 });
      return true;
    },
    reporPapel(id, n) { const o = S().obj(id); if (!o) return; this.gravar(id, { papel: Math.min(familia(o).bandeja, n == null ? familia(o).bandeja : n) }); const r = this.rt[id]; if (r && r.erro === 'semPapel') r.erro = null; },
    trocarToner(id) { this.gravar(id, { toner: 100 }); const r = this.rt[id]; if (r && r.erro === 'semToner') r.erro = null; },
    alternarEnergia(id) { const o = S().obj(id); if (!o) return; const d = dados(o); this.gravar(id, { ligado: !d.ligado }); return !d.ligado; },
    paginaDeTeste(id) { const o = S().obj(id); if (!o) return; const r = this.rede(o), f = familia(o); return this.enfileirar(id, { titulo: 'Página de configuração', texto: ['PÁGINA DE CONFIGURAÇÃO', '', f.rotulo, 'Nome: ' + r.hostname, 'Conexão: ' + dados(o).conexao.toUpperCase(), 'IP (estático): ' + r.ip, 'Máscara: ' + r.mascara, 'Gateway: ' + r.gateway, 'MAC: ' + r.mac, 'Portas: RAW 9100 · IPP 631 · LPD 515', 'Páginas impressas: ' + dados(o).contador, f.consumivel + ': ' + Math.round(dados(o).toner) + ' %', 'Papel na bandeja: ' + dados(o).papel].join('\n'), origem: 'painel' }); },

    /** serialize()/deserialize() — formato do prompt 7 (id, name, type, position3D, network, status, connectedToDeviceId). */
    serialize(o) {
      const d = dados(o), map = S().mapaAtivo(), c = S().cabos(map).find((k) => (k.a.obj === o.id || k.b.obj === o.id) && (k.tipo === 'rj45' || k.tipo === 'usb'));
      return { id: o.id, name: o.nome || familia(o).rotulo, type: d.conexao === 'usb' ? 'usb' : d.conexao === 'wifi' ? 'network_wifi' : 'network_ethernet', family: o.tipo, position3D: { x: o.x, y: (+o.elevacao || 0), z: o.y },
        network: { isStaticIP: true, ipAddress: d.ip, subnetMask: d.mascara, gateway: d.gateway },
        status: { isPoweredOn: !!d.ligado, tonerLevel: Math.round(d.toner * 10) / 10, paperCount: d.papel, isShared: !!d.compartilhada },
        connectedToDeviceId: c ? (c.a.obj === o.id ? c.b.obj + ':' + c.b.porta : c.a.obj + ':' + c.a.porta) : null, queue: d.fila, jam: d.atolada, printed: d.contador };
    },
    deserialize(o, data) {
      if (!data) return; const st = data.status || {}, n = data.network || {};
      this.gravar(o.id, { ligado: st.isPoweredOn !== false, toner: +st.tonerLevel || 0, papel: +st.paperCount || 0, compartilhada: !!st.isShared, ip: n.ipAddress || '192.168.1.250', mascara: n.subnetMask || '255.255.255.0', gateway: n.gateway || '192.168.1.1', conexao: data.type === 'usb' ? 'usb' : data.type === 'network_wifi' ? 'wifi' : 'rede', fila: data.queue || [], atolada: data.jam || null, contador: +data.printed || 0 });
    },

    // ───────────────────────── máquina de estados (roda sempre, 2D ou 3D) ─────────────────────────
    tick() {
      const map = S() && S().mapaAtivo(); if (!map) return;
      const agora = performance.now();
      /* [241ª] lista das impressoras refeita só quando o nº de objetos muda (ou a cada 3 s) — antes: os 23 mil objetos a cada quadro */
      const n0 = (map.objects || []).length; if (!this._lst || this._lst.m !== map || this._lst.n !== n0 || agora - this._lst.t > 3000) this._lst = { m: map, n: n0, t: agora, lista: this._ips378((map.objects || []).filter((o) => ehImp(o))) };
      this._lst.lista.forEach((o) => {
        if (!ehImp(o)) return;
        const d = dados(o), f = familia(o), r = this.rt[o.id] || (this.rt[o.id] = { fase: 'desligado', t0: agora, erro: null });
        const energia = this.energizada(map, o) && d.ligado;
        if (!energia) {
          if (r.fase === 'imprimindo' && r.pag) {   // queda de energia no meio da folha: página congelada e trabalho corrompido
            const prog = Math.min(1, (agora - r.pag.t0) / r.pag.dur);
            d.fila.forEach((j) => { if (j.id === r.pag.jobId) j.status = 'corrompido'; });
            this.gravar(o.id, { fila: d.fila, atolada: { jobId: r.pag.jobId, pagina: r.pag.n, prog: Math.round(prog * 100) / 100, energia: true } });
            if (window.Utils && Utils.toast) Utils.toast('⚡ Queda de energia na impressora "' + (o.nome || f.rotulo) + '": folha presa no meio e trabalho corrompido.', { type: 'error', duration: 3600 });
          }
          if (r.fase !== 'desligado') { r.fase = 'desligado'; r.t0 = agora; r.pag = null; r.erro = null; this._mudou(o); }
          return;
        }
        if (r.fase === 'desligado') { r.fase = 'iniciando'; r.t0 = agora; this._mudou(o); return; }
        if (r.fase === 'iniciando' && agora - r.t0 > 1500) { r.fase = 'aquecendo'; r.t0 = agora; this._mudou(o); return; }
        if (r.fase === 'aquecendo' && agora - r.t0 > f.aquecimentoS * 1000) { r.fase = 'pronta'; r.t0 = agora; this._mudou(o); return; }
        if (r.fase === 'iniciando' || r.fase === 'aquecendo') return;
        // erros que travam a fila
        /* [378ª] "será uma oportunidade para ver se tudo funciona": ligada no computador só pelo cabo USB, a impressora ficava em "Offline (sem rede)" e nunca
           imprimia, porque a conta era uma só, a do cabo de rede, para qualquer trabalho. E a impressora só USB imprimia mesmo com o cabo solto. Agora
           cada trabalho espera o caminho por onde veio: USB = o cabo entre os dois; rede = o link; página de teste (pedida nela mesma) = nenhum. */
        let _lk = null, _us = null; const pend = (j) => j.status === 'na fila' || j.status === 'retido' || j.status === 'imprimindo';
        const link = () => (_lk == null ? (_lk = d.conexao !== 'usb' && (!window.NetworkManager || !!NetworkManager.estado(map, o).link)) : _lk);
        const pcsUsb = () => _us || (_us = new Set((S().cabosDe ? S().cabosDe(map, o.id) : S().cabos(map)).filter((k) => k.tipo === 'usb' && (k.a.obj === o.id || k.b.obj === o.id)).map((k) => (k.a.obj === o.id ? k.b.obj : k.a.obj))));
        const chega = (j) => !j.via || (j.origem != null && pcsUsb().has(j.origem)) || (j.via !== 'usb' && link());
        const presos = d.fila.filter((j) => pend(j) && !chega(j)), semCaminho = presos.length && !d.fila.some((j) => pend(j) && chega(j));
        r.offUsb = !!semCaminho && presos.every((j) => j.via === 'usb');
        const erro = d.atolada ? 'atolada' : semCaminho ? 'offline' : null;
        if (r.fase === 'imprimindo' && r.pag) {
          if (erro === 'offline') { /* a página em curso termina; os próximos ficam retidos */ }
          const prog = (agora - r.pag.t0) / r.pag.dur;
          if (!r.pag.jamTestado && prog > 0.45) { r.pag.jamTestado = true; if (Math.random() < (+d.chanceAtolamento || 0)) { d.fila.forEach((j) => { if (j.id === r.pag.jobId) j.status = 'retido'; }); this.gravar(o.id, { fila: d.fila, atolada: { jobId: r.pag.jobId, pagina: r.pag.n, prog: 0.45 } }); r.fase = 'pronta'; r.erro = 'atolada'; r.pag = null; this._mudou(o); if (window.Utils && Utils.toast) Utils.toast('🧻 "' + (o.nome || f.rotulo) + '": papel atolado nos roletes! Remova o papel atolado (painel da impressora).', { type: 'error', duration: 3800 }); return; } }
          if (prog >= 1) this._concluirPagina(map, o, d, f, r);
          return;
        }
        r.erro = erro;
        if (erro) { d.fila.forEach((j) => { if (j.status === 'na fila' && erro === 'offline') j.status = 'retido'; }); this._mudou(o); return; }
        d.fila.forEach((j) => { if (j.status === 'retido' && chega(j)) j.status = 'na fila'; else if (j.status === 'na fila' && !chega(j)) j.status = 'retido'; });
        const job = d.fila.find((j) => j.status === 'na fila' || j.status === 'imprimindo'); if (!job) { this._mudou(o); return; }
        if (d.papel <= 0) { r.erro = 'semPapel'; this._mudou(o); return; }
        if (d.toner <= 0) { r.erro = 'semToner'; this._mudou(o); return; }
        job.status = 'imprimindo';
        r.fase = 'imprimindo'; r.pag = { jobId: job.id, n: job.feitas + 1, t0: agora, dur: Math.max(1800, 60000 / f.ppm) }; this._mudou(o);
      });
    },
    /** [378ª] cada impressora nova recebe o seu IP: todas nasciam com 192.168.1.250, e com duas no mapa o ping e o "Adicionar pelo IP" achavam sempre a
     *  mesma. Vale para as que nunca tiveram o IP gravado; as outras ficam como estão (o painel avisa quando duas têm o mesmo). */
    _ips378(l) {
      const novas = l.filter((o) => !(o.impressora && o.impressora.ip)); if (!novas.length || l.length < 2) return l;
      const usados = new Set(l.filter((o) => o.impressora && o.impressora.ip).map((o) => o.impressora.ip));
      novas.forEach((o) => { const ip = this.ipLivre378(usados); usados.add(ip); if (ip !== IP0) this.gravar(o.id, { ip }); }); return l;
    },
    ipLivre378(usados) { if (!usados) { const m = S().mapaAtivo(); usados = new Set(((m && m.objects) || []).filter((o) => ehImp(o)).map((o) => dados(o).ip)); } for (let k = 250; k <= 254; k++) if (!usados.has('192.168.1.' + k)) return '192.168.1.' + k; for (let k = 249; k >= 200; k--) if (!usados.has('192.168.1.' + k)) return '192.168.1.' + k; return IP0; },
    _concluirPagina(map, o, d, f, r) {
      const job = d.fila.find((j) => j.id === r.pag.jobId);
      d.papel = Math.max(0, d.papel - 1); d.toner = Math.max(0, Math.round((d.toner - 0.2) * 10) / 10); d.contador++;
      if (job) { job.feitas++; if (job.feitas >= job.paginas) { job.status = 'concluido'; job.fim = Date.now(); } else job.status = 'na fila'; }
      const n = r.pag.n; r.pag = null; r.fase = 'pronta';
      this.gravar(o.id, { papel: d.papel, toner: d.toner, contador: d.contador, fila: d.fila });
      if (job && window.PrinterUI && PrinterUI.saidaFolha) try { PrinterUI.saidaFolha(o, job, n); } catch (e) { console.warn('[Impressora] folha:', e); }
      if (job && job.status === 'concluido' && window.Utils && Utils.toast) Utils.toast('🖨️ "' + job.titulo + '" impresso em ' + (o.nome || f.rotulo) + '.', { duration: 1800 });
    },
    _mudou(o) { const r = this.rt[o.id]; const sig = r.fase + (r.erro || ''); if (sig !== r._sig) { r._sig = sig; if (window.MapView) MapView._redrawDirty = true; if (window.PrinterUI && PrinterUI.atualizarPainel) try { PrinterUI.atualizarPainel(o.id); } catch (e) { /* ignora */ } } },
  };
  window.PrinterEngine = PrinterEngine;
  window.VirtualPrinter = PrinterEngine;   // nome do prompt 7
  setInterval(() => { try { PrinterEngine.tick(); } catch (e) { console.warn('[Impressora] tick:', e); } try { if (window.PrintServerManager) PrintServerManager.tick(); } catch (e) { /* ignora */ } }, 150);
})();
