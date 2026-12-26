/* js/pc/pc-sistema.js — [152ª rodada, 04/10/2026] PCAssemblySimulator: a LÓGICA do PC (window.PCSim).
 *
 * Pedido (prompt 1_pc.txt): componentes com estados (isInstalled, hasPower, isConnectedToVideo); SnapPoints; cabos com validação de porta
 * (energia, cabos internos da fonte, HDMI/DisplayPort, RJ45, P2); checkSystemFunctionality() = busca em grafo a partir da TOMADA DA PAREDE: o PC
 * só dá boot se a placa-mãe tiver energia E houver CPU, RAM e cooler; ligado → ventoinhas giram e o monitor mostra o sistema; sem cabo de vídeo →
 * "Sem Sinal". Prompt 2_pc.txt: sequência de boot POST → logo da marca fictícia → menu de dual boot → área de trabalho.
 *
 * DADOS (persistem com o mapa — mesmo objeto nos mapas do 2D e do "Ver em 3D"):
 *   obj.pc (gabinete/workstation): { pecas:{gabinete, placaMae, cpu, cooler, ram[], gpu, psu, m2[], sata[]}, ligado, chavePsu, tampaAberta,
 *                                    cabosInternos:{atx24, eps, pcie, sata}, soPadrao:'win'|'unix'|'mac' }
 *   obj.pc (monitor):  { modelo, ligado }        obj.pc (notebook): { ligado, soPadrao }
 *   map.pcCabos: [{ id, tipo:'ac'|'hdmi'|'dp'|'usb'|'p2'|'rj45'|'vga'|'usbc', a:{obj, porta}, b:{obj, porta} }]
 * ESTADO DE EXECUÇÃO (não persiste, recalculado): fase do boot de cada PC (PCSim.rt), energia/vídeo de cada aparelho (PCSim.estado).
 *
 * Integração: tomadas do sistema elétrico (js/eletrica): uma tomada só dá energia se a simulação elétrica do mapa estiver DESLIGADA (energia ideal)
 * ou se o circuito dela estiver energizado; a potência dos aparelhos ligados nela entra na carga do circuito (Eletrica.montarModelo → cargaNaTomada).
 */
(function () {
  'use strict';
  const C = window.PCCatalogo;
  const uid = (p) => (p || 'pcc') + '_' + Math.random().toString(36).slice(2, 9);
  /** [378ª] mesmo prédio de peças e andares diferentes: as peças dele têm todas piso 0, então a laje entre os dois aparelhos não era percebida */
  const outroAndar378 = (a, b) => !!(a.edificioId && a.edificioId === b.edificioId && a.edificio && b.edificio && a.edificio.andar != null && b.edificio.andar != null && +a.edificio.andar !== +b.edificio.andar);

  // ───────────────────────── tipos de objeto do sistema ─────────────────────────
  const CLASSE = { pc_gabinete: 'desktop', workstation: 'desktop', pc_escritorio: 'desktop', pc_casa: 'desktop', pc_casa_preto: 'desktop', pc_antigo: 'desktop' /* [281ª] */, pc_laboratorio_atx: 'desktop' /* [350ª] */, pc_mini: 'desktop' /* [357ª] mini PC */, pc_monitor_s16: 'monitor', pc_monitor_a16: 'monitor', pc_monitor_a20: 'monitor', pc_monitor_h17: 'monitor', pc_laboratorio: 'desktop' /* [296ª] */, notebook: 'notebook', pc_monitor: 'monitor', tomada: 'tomada', 'tomada-20a': 'tomada', 'tomada-dupla': 'tomada', 'tomada-tripla': 'tomada', 'tomada-4x4': 'tomada', 'interruptor-tomada': 'tomada' };   // [153ª] tomadas com vários módulos (js/eletrica/el-dispositivos.js)
  // [155ª] periféricos e impressoras
  Object.assign(CLASSE, { pc_teclado: 'teclado', pc_mouse: 'mouse', pc_caixa_som: 'som', pc_pendrive: 'pendrive', pc_hd_externo: 'pendrive', pc_ssd_externo: 'pendrive' /* [375ª J] discos externos: o mesmo comportamento de unidade, mas com cabo */ });
  const ehImpressora = (tipo) => /^impressora_/.test(tipo || '');
  const ehRedeEquip = (tipo) => !!(window.RedeEquip && RedeEquip.ehEquipRede(tipo));
  const classeDe = (tipo) => CLASSE[tipo] || (ehImpressora(tipo) ? 'impressora' : ehRedeEquip(tipo) ? 'rede' : (window.InfraRede && InfraRede.classe(tipo)) || null);   // [162ª] 'infra': câmeras IP, catracas, cancelas, servidores… (js/core/InfraRede.js)
  const HOSTS = { desktop: 1, notebook: 1 };
  /* [222ª] RÉGUAS (bancada de laboratório com tomadas, filtros de linha…): objetos que RECEBEM energia por um cabo de força (porta 'ac') e a
   *  REDISTRIBUEM pelas próprias tomadas (portas 'ac' com saida:true). Registradas por outros módulos (PCSim.registrarRegua): { eh(o), portas(o),
   *  ligada(o, porta) }. A cadeia de energia segue: aparelho → tomada da régua (precisa estar ligada no botão) → régua → cabo de força → tomada da parede. */
  const REGUAS = [];
  function reguaDe(o) { if (!o) return null; for (const r of REGUAS) { try { if (r.eh(o)) return r; } catch (e) { /* ignora */ } } return null; }
  /** Classe pelo OBJETO (régua depende do modelo, não só do tipo). */
  const classeObj = (o) => (o ? (reguaDe(o) ? 'regua' : classeDe(o.tipo)) : null);
  /** A porta é uma SAÍDA de energia (tomada de parede ou tomada de régua)? */
  const ehSaidaAc = (o, pt) => !!(pt && pt.tipo === 'ac' && (pt.saida || classeObj(o) === 'tomada'));

  // ───────────────────────── conectores ─────────────────────────
  // css = cor do cabo no mapa 2D (clara, para aparecer no fundo escuro); cor = cor real do cabo no 3D.
  // max = comprimento máximo do cabo (m) que o simulador oferece; folga: a rota real (deitada na mesa/chão) é ~25 % maior que a reta.
  const CONECTORES = {
    ac: { rotulo: 'Energia (cabo de força IEC C13 / tomada NBR 14136)', cor: 0x1b1b1b, raio: 0.0035, max: 3.0, css: '#d1d5db' },
    hdmi: { rotulo: 'HDMI', cor: 0x2b2b2b, raio: 0.003, max: 5.0, css: '#f59e0b' },
    dp: { rotulo: 'DisplayPort', cor: 0x222222, raio: 0.003, max: 3.0, css: '#a78bfa' },
    vga: { rotulo: 'VGA (D-sub)', cor: 0x274b8a, raio: 0.0035, max: 3.0, css: '#3b82f6' },
    usbc: { rotulo: 'USB-C (DP Alt Mode)', cor: 0xd0d0d0, raio: 0.0025, max: 2.0, css: '#e879f9' },
    usb: { rotulo: 'USB', cor: 0x111111, raio: 0.0022, max: 5.0, css: '#60a5fa' },
    p2: { rotulo: 'Áudio P2 (3,5 mm)', cor: 0x3fa34d, raio: 0.0018, max: 3.0, css: '#4ade80' },
    rj45: { rotulo: 'Rede RJ45 (par trançado)', cor: 0x2f7fd1, raio: 0.0028, max: 100, css: '#38bdf8' },
    dvi: { rotulo: 'DVI-I (vídeo digital + analógico)', cor: 0xf5f5f0, raio: 0.0035, max: 5.0, css: '#f8fafc' },   /* [281ª] */
    paralela: { rotulo: 'Paralela LPT (DB-25, impressora)', cor: 0x7a1f3d, raio: 0.004, max: 3.0, css: '#be185d' },   /* [281ª] */
    svideo: { rotulo: 'S-Video (mini-DIN 4/7, saída de TV)', cor: 0x111111, raio: 0.003, max: 5.0, css: '#94a3b8' },   /* [296ª] placa de vídeo das fotos */
  };

  /** Portas de um objeto (coordenadas LOCAIS a partir do centro da base: x = largura, y = altura, z = profundidade; frente = +z, traseira = -z).
   *  `ativa` = a porta "funciona" agora (ex.: saídas da GPU só existem com GPU instalada). Cada porta aceita 1 cabo. */
  function portas(obj) {
    const rg = reguaDe(obj); if (rg) { try { return rg.portas(obj) || []; } catch (e) { return []; } }   /* [222ª] */
    if (obj && obj.tipo === 'pc_mini' && window.MiniPC357) return MiniPC357.portas(obj);   /* [357ª] traseira e frente do mini PC (js/pc/mini-pc-357.js) */
    const cl = classeDe(obj.tipo); if (!cl) return [];
    const out = [];
    const P = (id, tipo, rotulo, x, y, z, nx, ny, nz, ativa) => out.push({ id, tipo, rotulo, local: [x, y, z], normal: [nx, ny, nz], ativa: ativa !== false });
    if (cl === 'tomada' && window.EletricaDisp && EletricaDisp.tem(obj)) return EletricaDisp.portas(obj).filter((p) => p.tipo === 'ac');   // [153ª] uma porta por módulo de tomada, na face real
    // [155ª] equipamentos de rede (switch, patch panel, espelho/tomada de rede): portas RJ45/keystone da FRENTE (posição pela engine de rede)
    if (cl === 'rede') { const sp = RedeEquip.especificar(obj.tipo); return (sp && sp.portas || []).filter((q) => q.tipo === 'rj45' || q.tipo === 'keystone').map((q) => ({ id: 'p' + q.n, n: q.n, tipo: 'rj45', rotulo: (sp.rotulo || 'Equipamento') + ' — porta ' + q.n, local: null, normal: [0, 0, 1], ativa: true, rede: true })); }
    // [155ª] periféricos: o cabo é preso ao periférico (fixo: sem plugue nessa ponta); só a ponta do PC tem o plugue USB/P2
    if (cl === 'teclado') { P('usb', 'usb', 'Cabo USB do teclado', 0.0, 0.012, -0.075, 0, 0, -1); out[0].fixo = true; return out; }
    if (cl === 'mouse') { P('usb', 'usb', 'Cabo USB do mouse', 0.0, 0.016, 0.062, 0, 0, 1); out[0].fixo = true; return out; }
    if (cl === 'som') { P('usb', 'usb', 'Alimentação USB das caixas', -0.15, 0.03, -0.05, 0, 0, -1); P('p2', 'p2', 'Áudio P2 das caixas', -0.13, 0.03, -0.05, 0, 0, -1); out.forEach((q) => { q.fixo = true; }); return out; }
    if (cl === 'pendrive' && obj.tipo !== 'pc_pendrive') { P('usb', 'usb', 'Cabo USB do ' + (obj.tipo === 'pc_ssd_externo' ? 'SSD' : 'HD') + ' externo', 0, 0.006, obj.tipo === 'pc_ssd_externo' ? -0.05 : -0.0575, 0, 0, -1); out[0].fixo = true; return out; }   // [375ª J]
    if (cl === 'pendrive') { P('usb', 'usb', 'Conector USB do pendrive', 0, 0.004, -0.03, 0, 0, -1); out[0].direto = true; return out; }
    if (cl === 'impressora') return (window.PrinterEngine ? PrinterEngine.portas(obj) : []);
    if (cl === 'infra') return window.InfraRede ? InfraRede.portas(obj) : [];   // [162ª] RJ45 (e às vezes energia) dos dispositivos de segurança/infraestrutura
    if (cl === 'tomada') {
      // tomada de parede: 1 módulo 2P+T; o objeto é fininho, a "boca" fica para a frente (+z)
      P('s1', 'ac', 'Tomada', 0, 0.06, 0.02, 0, 0, 1);
      return out;
    }
    if (cl === 'monitor') {
      const m = monitorDe(obj);
      const g = geomMonitor(m), yP = g.yTela + g.hTela * 0.27, zP = -0.041;   // na traseira da "corcunda" (z -0,018…-0,038)
      P('ac', 'ac', m.fonte === 'externa' ? 'Entrada DC da fonte externa (adaptador de mesa; o cabo de força vai no adaptador)' : 'Entrada de energia', -g.wTela * 0.22, yP, zP, 0, -0.3, -1);
      m.portas.forEach((t, i) => P(t + (m.portas.slice(0, i).filter((x) => x === t).length + 1), t, (CONECTORES[t] || {}).rotulo + ' ' + (i + 1), g.wTela * (0.05 + i * 0.06), yP, zP, 0, -0.3, -1));
      return out;
    }
    if (cl === 'notebook') {
      // laterais da base (0,36 × 0,25): esquerda USB/HDMI/RJ45, direita carregador e USB
      const y = 0.01;
      P('ac', 'ac', 'Carregador (USB-C PD)', 0.18, y, -0.06, 1, 0, 0);
      P('usb1', 'usb', 'USB-A 1', 0.18, y, 0.0, 1, 0, 0);
      P('hdmi1', 'hdmi', 'HDMI', -0.18, y, -0.07, -1, 0, 0);
      P('rj451', 'rj45', 'Rede RJ45', -0.18, y, -0.02, -1, 0, 0);
      P('usb2', 'usb', 'USB-A 2', -0.18, y, 0.03, -1, 0, 0);
      P('p21', 'p2', 'Fone/microfone P2', -0.18, y, 0.07, -1, 0, 0);
      return out;
    }
    // desktop: painel traseiro. Placa-mãe de pé no lado +x (o vidro fica no -x): o espelho de I/O fica colado ao plano da placa (no alto), as saídas
    // da placa de vídeo ficam no suporte (bracket) horizontal do slot PCIe, logo abaixo, e a entrada IEC C14 da fonte embaixo.
    const d = dadosPC(obj), p = C.normalizar(d.pecas), G = geomDesktop(p), mb = C.get('placaMae', p.placaMae), cpu = C.get('cpu', p.cpu), gpu = C.get('gpu', p.gpu);
    const zT = -G.P / 2 - 0.003, xIO = G.xB - 0.024, yIO = G.yT - 0.012;
    P('ac', 'ac', 'Entrada de energia da fonte (IEC C14)', -0.035, G.yPsu, zT, 0, 0, -1, !!p.psu);
    const nUsb = mb ? Math.min(6, mb.usbTras) : 4;
    for (let i = 0; i < nUsb; i++) P('usb' + (i + 1), 'usb', 'USB traseira ' + (i + 1), xIO - 0.008 + (i % 2) * 0.016, yIO - 0.012 - Math.floor(i / 2) * 0.012, zT, 0, 0, -1, !!mb);
    const y2 = yIO - 0.012 - Math.ceil(nUsb / 2) * 0.012 - 0.008;
    P('rj45', 'rj45', 'Rede RJ45 (' + ((mb && mb.lan) || '1G') + ')', xIO, y2, zT, 0, 0, -1, !!mb);
    (mb ? mb.video : ['hdmi', 'dp']).forEach((t, i) => P(t + '_mb', t, (CONECTORES[t] || {}).rotulo + ' da placa-mãe (vídeo integrado)', xIO, y2 - 0.02 - i * 0.014, zT, 0, 0, -1, !!(mb && cpu && cpu.igpu)));
    const yP2 = y2 - 0.02 - 2 * 0.014 - 0.006;
    if (mb && mb.paralela) P('lpt1', 'paralela', 'Paralela LPT1 (DB-25 fêmea, impressora)', xIO - 0.008, yP2 - 0.034, zT, 0, 0, -1, true);   /* [281ª] placas antigas — de pé, como no espelho de I/O */
    P('p2_out', 'p2', 'Áudio P2 — saída (verde)', xIO - 0.008, yP2, zT, 0, 0, -1, !!mb);
    P('p2_mic', 'p2', 'Áudio P2 — microfone (rosa)', xIO + 0.008, yP2, zT, 0, 0, -1, !!mb);
    const yG = G.yT - G.vS - 0.012;
    const sa = gpu ? gpu.saidas : ['hdmi', 'dp', 'dp'];
    sa.forEach((t, i) => { const n = sa.slice(0, i + 1).filter((x) => x === t).length; P(t + '_gpu' + n, t, (CONECTORES[t] || {}).rotulo + ' ' + n + ' da placa de vídeo', G.xB - 0.03 - i * 0.022, yG, zT, 0, 0, -1, !!gpu); });
    // painel frontal (no alto da frente): USB-A e P2
    const fr = G.gab.frontal || {};
    const fpOk = d.cabosInternos.painelFrontal !== false && !!mb;   // [154ª] sem o cabo do painel frontal, USB/P2 da frente não funcionam
    for (let i = 0; i < (fr.usbA || 0); i++) P('fusb' + (i + 1), 'usb', (fr.linha && i === fr.usbA - 1 ? 'USB 3.0' : 'USB') + ' frontal ' + (i + 1), (fr.xUsb && fr.xUsb[i] != null ? fr.xUsb[i] : fr.linha ? -G.L / 2 + 0.03 + i * 0.022 + (i === fr.usbA - 1 ? 0.03 : 0) : -0.03 + i * 0.016), G.yFrente, G.P / 2 + 0.002, 0, 0, 1, fpOk);
    if (fr.p2) P('fp2', 'p2', 'Fone P2 frontal', fr.xP2 != null ? fr.xP2 : fr.linha ? -G.L / 2 + 0.03 + (fr.usbA - 1) * 0.022 + 0.008 : 0.04, G.yFrente - (fr.xP2 != null ? 0.007 : 0), G.P / 2 + 0.002, 0, 0, 1, fpOk);   /* [263ª] xUsb/xP2: posições do painel das fotos (fone embaixo, microfone em cima) */
    // [154ª] placas de rede PCIe x1: porta RJ45 no suporte (bracket) do slot
    (p.nic || []).forEach((k, i) => { const n = k && C.get('nic', k); if (!n || !n.porta) return; const v = G.vX1[i]; if (v == null) return; P('rj45_nic' + (i + 1), 'rj45', 'Rede RJ45 da ' + n.rotulo, G.xB - 0.04, G.yT - v - 0.01, zT, 0, 0, -1, true); });
    return out;
  }

  /** Geometria compartilhada do gabinete (lógica + 3D): dimensões, plano da placa-mãe (xB), canto de cima/trás da placa (yT, zR) e altura do slot PCIe (vS). */
  function geomDesktop(p) {
    const gab = C.get('gabinete', p.gabinete) || C.get('gabinete', 'gab_mid_atx'), mb = C.get('placaMae', p.placaMae);
    const [hv, wu] = mb ? C.FORMATO_MM[mb.formato].map((v) => v / 1000) : [0.305, 0.244], itx = !!(mb && mb.formato === 'ITX');
    /* [276ª] slots de expansão no passo padrão de 20,32 mm (0,8"), a partir do PCIe x16 (slot 0, o mais perto do processador): os PCIe x1 ficam
       nos slots 1, 3 e 4 (como na placa das fotos: x16, x1, PCI, PCI) — assim cada placa cai na frente de uma abertura da traseira (antes o x1
       ficava ACIMA do x16, atrás do espelho do I/O). PASSO = 0,02032. */
    const PASSO = 0.02032, vS = itx ? hv - 0.02 : Math.min(0.175, hv - 0.035), idxX1 = [1, 3, 4].filter((k) => vS + k * PASSO < hv - 0.008).slice(0, mb ? (mb.pciex1 || 0) : 0), vX1 = idxX1.map((k) => vS + k * PASSO);   // [154ª] slots PCIe x1 (placa de rede)
    /* [167ª] fonte em cima (psuTopo): a placa desce para baixo da fonte; recuoPlaca: torres estreitas; yFrente: altura da linha de USB/P2 da frente */
    const yPsu = gab.psuTopo ? gab.A - 0.047 : 0.055, yFrente = gab.frontal && gab.frontal.frontalY != null ? gab.frontal.frontalY : gab.A - 0.02 - (gab.frontal && gab.frontal.linha ? (gab.baias525 || 0) * 0.043 + 0.01 : 0);   /* [263ª] frontalY: altura da fileira USB/P2 (ao lado do leitor de cartões) */
    /* [276ª] fonte em cima: a placa fica logo abaixo da fonte (5 mm de folga) — antes ficava 3,5 cm mais baixa e a Micro-ATX de 24,4 cm passava
       do fundo do gabinete; assim os 4 slots de expansão caem nas 4 aberturas da traseira */
    /* [276ª] zR: borda de trás da placa a 1,2 cm da traseira (antes 3 cm) — com o slot a 1,76 cm da borda, o suporte (bracket) das placas de
       expansão fica encostado por dentro da chapa traseira, na frente da abertura do slot */
    const yT = gab.psuTopo ? Math.min(gab.A - 0.035 - 0.095 + 0.04, yPsu - 0.043 - 0.005) : gab.A - 0.035;
    return { gab, mb, L: gab.L, A: gab.A, P: gab.P, xB: gab.L / 2 - (gab.recuoPlaca || 0.028), zR: -gab.P / 2 + 0.012, yT, hv, wu, itx, vR: itx ? 0.075 : 0.085, vS, vX1, idxX1, PASSO, yPsu, yFrente };
  }

  // geometria do monitor (usada pelas portas e pelo 3D): tela proporcional às polegadas e à proporção da resolução
  function geomMonitor(m) {
    const diag = m.pol * 0.0254, ar = m.res[0] / m.res[1], hTela = diag / Math.sqrt(1 + ar * ar), wTela = hTela * ar;
    return { wTela, hTela, espTela: 0.045, yTela: 0.11, bezel: 0.008, base: Math.min(0.26, wTela * 0.45) };
  }

  // ───────────────────────── dados por objeto (com padrões; NÃO grava) ─────────────────────────
  function dadosPC(obj) {
    const d = obj.pc || {};
    const preset = C.PRESETS[obj.tipo] || C.PRESETS.pc_gabinete;
    /* [378ª] a carcaça do mini PC é só dele, e a dele é sempre essa: mapa antigo em que ela foi trocada pela lista de gabinetes volta à certa */
    let pec = d.pecas || preset; { const tn = !!(C.get('gabinete', pec.gabinete) || {}).tiny; if (tn !== (obj.tipo === 'pc_mini')) pec = Object.assign({}, pec, { gabinete: preset.gabinete }); }
    return {
      pecas: C.normalizar(pec),
      ligado: !!d.ligado, chavePsu: d.chavePsu !== false, tampaAberta: !!d.tampaAberta,
      cabosInternos: Object.assign({ atx24: true, eps: true, pcie: true, sata: true, painelFrontal: true }, d.cabosInternos || {}),   // [154ª] + cabo do painel frontal (F_PANEL/USB/áudio)
      soPadrao: d.soPadrao || 'win',
    };
  }
  /* [350ª] modelo padrão por tipo (os 4 monitores novos) e propriedades próprias do objeto (obj.pc.monitor350: pol, res [w, h], hz,
     portas ['vga', 'dvi', 'hdmi', 'dp'…], fonte 'externa' | 'interna') por cima do modelo do catálogo — o tamanho da tela segue a diagonal e a
     proporção da resolução (geomMonitor). */
  const MON_TIPO350 = { pc_monitor_s16: 'mon_156_sanmei633', pc_monitor_a16: 'mon_156_aurea1621', pc_monitor_a20: 'mon_195_aurea2050', pc_monitor_h17: 'mon_17_helio176' };
  function dadosMonitor(obj) { const d = obj.pc || {}, pad = MON_TIPO350[obj.tipo] || 'mon_238_fhd'; return { modelo: C.get('monitor', d.modelo) ? d.modelo : pad, ligado: d.ligado !== false, custom: d.monitor350 || null }; }
  function monitorDe(obj) {
    const d = dadosMonitor(obj), b = C.get('monitor', d.modelo) || C.get('monitor', 'mon_238_fhd'), c = d.custom; if (!c) return b;
    const m = Object.assign({}, b);
    if (+c.pol > 5 && +c.pol < 120) m.pol = +c.pol;
    if (Array.isArray(c.res) && +c.res[0] > 100 && +c.res[1] > 100) m.res = [Math.round(+c.res[0]), Math.round(+c.res[1])];
    if (+c.hz > 10) m.hz = +c.hz;
    if (Array.isArray(c.portas) && c.portas.length) m.portas = c.portas.filter((t) => CONECTORES[t]);
    if (c.fonte === 'externa' || c.fonte === 'interna') m.fonte = c.fonte;
    m.rotulo = 'Personalizado: ' + m.pol + '" ' + m.res[0] + ' × ' + m.res[1] + ' ' + m.hz + ' Hz'; return m;
  }
  function dadosNotebook(obj) { const d = obj.pc || {}; return { ligado: !!d.ligado, soPadrao: d.soPadrao || 'win' }; }

  /** Lista de componentes no formato pedido pelo prompt (isInstalled / hasPower / isConnectedToVideo). */
  function componentes(obj, map) {
    const d = dadosPC(obj), p = d.pecas, est = estadoDe(map, obj) || {}, out = [];
    const add = (familia, slot, id) => { const it = C.get(familia === 'm2' || familia === 'sata' ? 'armaz' : familia, id); out.push({ familia, slot, id, rotulo: it ? it.rotulo : '(vazio)', isInstalled: !!it, hasPower: !!(it && est.placaEnergizada), isConnectedToVideo: familia === 'gpu' ? !!(it && est.videoAtivo) : false }); };
    ['placaMae', 'cpu', 'cooler', 'gpu', 'psu'].forEach((f) => add(f, 0, p[f]));
    p.ram.forEach((k, i) => add('ram', i, k)); p.m2.forEach((k, i) => add('m2', i, k)); p.sata.forEach((k, i) => add('sata', i, k)); (p.nic || []).forEach((k, i) => add('nic', i, k)); (p.optico || []).forEach((k, i) => add('optico', i, k)); add('espelho', 0, p.espelho);   /* [273ª] + unidades ópticas */
    return out;
  }

  // ───────────────────────── mapa ativo / gravação (mesmo padrão do sistema elétrico) ─────────────────────────
  const PCSim = {
    C, CONECTORES, CLASSE, classeDe, classeObj, reguaDe, ehSaidaAc, portas,
    /** [222ª] Registra um tipo de régua (bancada com tomadas, filtro de linha): { eh(o), portas(o), ligada(o, porta) }. */
    registrarRegua(def) { if (def && REGUAS.indexOf(def) < 0) REGUAS.push(def); },
    /** [378ª] tem placa de vídeo? O computador que acabou de sair do catálogo ainda não tem obj.pc.pecas (as peças são as do modelo): quem olhava só
     *  obj.pc.pecas.gpu dizia "o PC não tem placa de vídeo" e deixava as saídas dela de fora das ligações automáticas. */
    temGpu(o) { return !!(o && classeDe(o.tipo) === 'desktop' && dadosPC(o).pecas.gpu); },
    ehImpressora, ehRedeEquip, HOSTS, geomMonitor, geomDesktop, dadosPC, dadosMonitor, monitorDe, dadosNotebook, componentes,
    rt: {},          // id → { fase, t0, so, motivo }   (estado de execução do boot)
    estado: null,    // { mapaId, porId: Map(id → estado), t }
    _sig: '',

    mapaAtivo() {
      const mv = window.MapView && MapView._map, v = window.View3D && View3D._map;
      if (mv && v && mv.id === v.id && mv !== v) { if (Array.isArray(mv.pcCabos) && v.pcCabos !== mv.pcCabos) v.pcCabos = mv.pcCabos; else if (!mv.pcCabos && v.pcCabos) mv.pcCabos = v.pcCabos; }
      if (mv && v && mv.id !== v.id) { const c = View3D._container; if (c && document.body.contains(c) && c.offsetParent !== null) return v; }
      return mv || v || null;
    },
    mapas() { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; },
    cabos(map) { map = map || this.mapaAtivo(); if (!map) return []; if (!Array.isArray(map.pcCabos)) map.pcCabos = []; return map.pcCabos; },
    /** [242ª] cabos ligados ao objeto `id` (índice por ponta, refeito a cada tarefa ou quando a lista muda de tamanho) — antes cada tomada,
     *  monitor e aparelho percorria os ~4 mil cabos do campus (tomadas × cabos a cada atualização). */
    cabosDe(map, id) {
      const L = this.cabos(map); let I = this._idxCab;
      if (!I || I.L !== L || I.n !== L.length) {
        const por = new Map(), add = (k, c) => { let a = por.get(k); if (!a) { a = []; por.set(k, a); } a.push(c); };
        for (let i = 0; i < L.length; i++) { const c = L[i]; if (!c || !c.a || !c.b) continue; add(c.a.obj, c); if (c.b.obj !== c.a.obj) add(c.b.obj, c); }
        I = this._idxCab = { L, n: L.length, por }; Promise.resolve().then(() => { if (this._idxCab === I) this._idxCab = null; });
      }
      return I.por.get(id) || [];
    },
    paraTodos(id, fn) { const vistos = new Set(); this.mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === id); if (o && !vistos.has(o)) { vistos.add(o); fn(o, m); } }); },
    obj(id, map) {
      if (map) {   /* [213ª] índice id → objeto. [242ª] guardado entre quadros (antes: refeito a cada tarefa — os 23 mil objetos do campus num Map
                      novo A CADA QUADRO); validado na consulta (o objeto na posição guardada ainda tem esse id) e refeito quando o array muda */
        const arr = map.objects || []; let I = this._idxObj;
        const mk = () => { const porId = new Map(); for (let i = 0; i < arr.length; i++) { const x = arr[i]; if (x && x.id != null) porId.set(x.id, i); } return (this._idxObj = { map, arr, n: arr.length, porId, t: performance.now() }); };
        if (!I || I.map !== map || I.arr !== arr || I.n !== arr.length) I = mk();
        let i = I.porId.get(id); if (i != null) { const o = arr[i]; if (o && o.id === id) return o; }
        /* [378ª] pedido: "Testes abrir, trocar peças, fazer ligações". Apagar um aparelho e pôr outro no lugar deixa a lista com o MESMO tamanho: o índice
           parecia bom e o aparelho novo só era encontrado até 10 s depois ("Objeto não encontrado", nenhuma porta em 🔌 Conexões). Objeto novo entra no
           fim da lista: se o último não está no índice, ele é refeito na hora (as duas pontas custam nada para conferir). */
        const nv = arr.length - 1; if (nv >= 0 && arr[nv] && I.porId.get(arr[nv].id) !== nv) { I = mk(); i = I.porId.get(id); if (i != null && arr[i] && arr[i].id === id) return arr[i]; }
        if (performance.now() - I.t > 10000) { I = mk();   /* [242ª] id que não existe (cabo para objeto apagado) não refaz o índice a cada consulta: no máx. a cada 10 s */ i = I.porId.get(id); if (i != null && arr[i] && arr[i].id === id) return arr[i]; }
        return null;
      }
      const ms = this.mapas(); for (const m of ms) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null;
    },
    salvar(map) {
      map = map || this.mapaAtivo(); if (!map) return;
      clearTimeout(this._tSalvar);
      this._tSalvar = setTimeout(() => {
        try { if (window.MapView && MapView._map === map && MapView._saveMap) MapView._saveMap('pc'); else if (window.DB && DB.saveMap) DB.saveMap(map); } catch (e) { console.warn('[PC] salvar:', e); }
      }, 200);
    },
    /** Grava `patch` em obj.pc em todas as cópias abertas do mapa (2D e 3D), reconstrói a malha 3D e salva. */
    gravarPC(id, patch, opc = {}) {
      const o0 = this.obj(id); if (!o0) return;
      const novo = Object.assign({}, o0.pc || {}, patch);
      this.paraTodos(id, (o) => { o.pc = JSON.parse(JSON.stringify(novo)); });
      if (opc.rebuild !== false) this.reconstruir3D(id);
      this.salvar(); this.atualizar(null, { forcar: true });
    },
    reconstruir3D(id) {
      const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready || !v._map) return;
      const o = (v._map.objects || []).find((x) => x.id === id); if (o) { try { eng.rebuildObjectIncremental(o); } catch (e) { console.warn('[PC] 3D:', e); } }
      if (window.PCSim3D) PCSim3D.marcarCabos();
    },
    /** Desfazer/refazer: fotografa obj.pc dos ids envolvidos + map.pcCabos antes, executa `fn`, e registra no Histórico. */
    comHistorico(rotulo, ids, fn) {
      const map = this.mapaAtivo(); if (!map || this._semHist378) return fn();   /* [378ª] dentro de uma ação que já guarda tudo num passo só */
      const foto = () => ({ pcs: ids.map((id) => { const o = this.obj(id); return [id, o && o.pc ? JSON.stringify(o.pc) : null]; }), cabos: JSON.stringify(this.cabos(map)) });
      const antes = foto(); const r = fn(); const depois = foto();
      if (antes.cabos === depois.cabos && antes.pcs.every((x, i) => x[1] === depois.pcs[i][1])) return r;   /* [378ª] nada mudou: não vira um passo vazio do Ctrl+Z */
      const aplicar = (f) => {
        f.pcs.forEach(([id, s]) => this.paraTodos(id, (o) => { if (s == null) delete o.pc; else o.pc = JSON.parse(s); }));
        const lista = this.cabos(map); lista.splice(0, lista.length, ...JSON.parse(f.cabos));
        ids.forEach((id) => this.reconstruir3D(id)); if (window.PCSim3D) PCSim3D.marcarCabos(); this.salvar(map); this.atualizar(map, { forcar: true });
      };
      if (window.History && History.push) History.push({ label: rotulo, undo: async () => aplicar(antes), redo: async () => aplicar(depois) });
      return r;
    },

    // ───────────────────────── montagem (instalar / remover peças) ─────────────────────────
    /** Instala `id` da `familia` no `slot` (índice para ram/m2/sata). Valida pelo catálogo (mesma regra do SnapPoint). Devolve null ou o motivo. */
    instalar(objId, familia, id, slot, extra) {
      const o = this.obj(objId); if (!o || classeDe(o.tipo) !== 'desktop') return 'Objeto não é um PC montável.';
      const d = dadosPC(o), p = JSON.parse(JSON.stringify(d.pecas)); let sobras = [];
      const motivo = C.podeEncaixar(p, familia, id, slot); if (motivo) return motivo;
      if (d.ligado && familia !== 'sata' && familia !== 'espelho' && this.rodando(o)) return 'Desligue o PC antes de trocar peças (risco de dano elétrico).';   /* [276ª] o espelho do I/O é só chapa */
      if (Array.isArray(p[familia])) { const i = slot == null ? p[familia].indexOf(null) : slot; if (i < 0 || i >= p[familia].length) return 'Sem slot livre.'; p[familia][i] = id; }
      else p[familia] = id;
      if (familia === 'espelho') delete p.semEspelho;   /* [276ª] */
      if (familia === 'placaMae') { const n = C.normalizar(p); Object.assign(p, n); }
      /* [281ª] a placa-mãe volta com as peças que estavam nela (extra.sub); o que não couber neste gabinete (ex.: placa de vídeo comprida) volta
         para o cenário ao lado do PC (devolvido em this._sobrasInstalacao) — nada some */
      if (familia === 'placaMae' && extra && extra.sub) sobras = this.aplicarSub(p, extra.sub);
      if (familia === 'gabinete') { const n = C.normalizar(p); Object.assign(p, n); }
      this.comHistorico('Instalar peça: ' + (C.get(familia === 'm2' || familia === 'sata' ? 'armaz' : familia, id) || {}).rotulo, [objId], () => this.gravarPC(objId, { pecas: p }));
      if (familia === 'psu') this._religarCaboFonte(o);   // [157ª] o cabo de força que veio junto com a fonte volta a ser ligado
      this._sobrasInstalacao = sobras.length ? { pcId: objId, itens: sobras } : null;
      return null;
    },
    /** [281ª] aplica as peças guardadas na placa (sub) em p (peças do PC, já com a placa-mãe); devolve as que não couberam [{ familia, id }] */
    aplicarSub(p, sub) {
      const sobras = [], tenta = (fam, id, slot) => { if (!id) return; const m = C.podeEncaixar(p, fam, id, slot); if (m) { sobras.push({ familia: fam, id, motivo: m }); return; } if (Array.isArray(p[fam])) { if (slot != null && slot < p[fam].length && !p[fam][slot]) p[fam][slot] = id; else { const i = p[fam].indexOf(null); if (i >= 0) p[fam][i] = id; else sobras.push({ familia: fam, id, motivo: 'sem slot' }); } } else p[fam] = id; };
      tenta('cpu', sub.cpu); tenta('cooler', sub.cooler); (sub.ram || []).forEach((id, i) => tenta('ram', id, i)); (sub.m2 || []).forEach((id, i) => tenta('m2', id, i)); tenta('gpu', sub.gpu); (sub.nic || []).forEach((id, i) => tenta('nic', id, i));
      return sobras;
    },
    /** [157ª] "Deve ser possível tirar/colocar a fonte do pc também. Se tiver um cabo, o cabo vai junto." Ao retirar a fonte, o cabo de força ligado
     *  nela sai junto (o lado da tomada fica guardado em obj.pc.caboFonte — ou na peça, se ela for para a mão/cenário); ao instalar uma fonte, o cabo
     *  guardado volta a ser ligado na entrada C14 (se a tomada continuar livre e ao alcance). */
    _soltarCaboFonte(o) {
      const map = this.mapaAtivo(), c = this.caboNaPorta(map, o.id, 'ac'); if (!c) return null;
      const outra = c.a.obj === o.id ? c.b : c.a, lista = this.cabos(map); lista.splice(lista.indexOf(c), 1);
      if (window.PCSim3D) PCSim3D.marcarCabos();
      return { obj: outra.obj, porta: outra.porta };
    },
    _religarCaboFonte(o) {
      const cf = o.pc && o.pc.caboFonte; if (!cf) return;
      this.paraTodos(o.id, (x) => { if (x.pc) delete x.pc.caboFonte; });
      const r = this.conectar({ obj: o.id, porta: 'ac' }, { obj: cf.obj, porta: cf.porta }, { avisar: false });
      if (window.Utils && Utils.toast) Utils.toast(r.ok ? '🔌 O cabo de força veio junto com a fonte e foi religado na tomada.' : '🔌 Cabo de força da fonte não religado: ' + r.motivo, { type: r.ok ? 'ok' : 'error', duration: 2600 });
    },
    remover(objId, familia, slot) {
      const o = this.obj(objId); if (!o) return null;
      const d = dadosPC(o), p = JSON.parse(JSON.stringify(d.pecas));
      const quente = this.rodando(o);   // [154ª] pode retirar com o PC ligado — o PC reage (ver _efeitoQuente)
      let tirado = null;
      if (familia === 'cpu' && p.cpu && p.cooler) return 'Tire o cooler antes do processador (ele fica preso por cima da CPU).';   /* [281ª] antes o cooler sumia junto */
      if (Array.isArray(p[familia])) { tirado = p[familia][slot || 0]; p[familia][slot || 0] = null; }
      /* [281ª] "As peças não podem desaparecer. Se uma placa mãe foi retirada e tinha peças ligadas a ela, então, estas peças devem permanecer
         nela": o que estava encaixado NA PLACA (CPU, cooler, RAM, M.2, placa de vídeo, placas PCIe x1) sai junto, guardado em this._subRetirada
         — a mão (js/pc/pc-3d.js) leva a placa com as peças e, ao recolocá-la num PC, elas voltam; deixada no cenário, a placa avulsa as mostra. */
      if (!Array.isArray(p[familia]) && familia === 'placaMae' && p.placaMae) this._subRetirada = { cpu: p.cpu || null, cooler: p.cooler || null, ram: (p.ram || []).slice(), m2: (p.m2 || []).slice(), gpu: p.gpu || null, nic: (p.nic || []).slice() };
      else if (familia === 'placaMae') this._subRetirada = null;
      if (Array.isArray(p[familia])) { /* tratado acima */ }
      else { tirado = p[familia]; p[familia] = null; if (familia === 'placaMae') { p.cpu = null; p.cooler = null; p.ram = p.ram.map(() => null); p.m2 = p.m2.map(() => null); p.gpu = null; p.nic = (p.nic || []).map(() => null); /* [280ª] o espelho do I/O fica no gabinete */ } /* [281ª] o cooler não some mais: com ele por cima, o processador não sai (ver abaixo) */ }
      if (!tirado) return null;
      if (familia === 'espelho') p.semEspelho = true;   /* [276ª] tirado pelo usuário (placas com o espelho "integrado" não o recolocam sozinhas) */
      const disco0 = d.pecas.m2.concat(d.pecas.sata).find(Boolean), eraBoot = (familia === 'm2' || familia === 'sata') && tirado === disco0 && (Array.isArray(d.pecas[familia]) ? d.pecas[familia].indexOf(tirado) === (slot || 0) : true);
      let caboFonte = null;   // [157ª] o cabo de força sai junto com a fonte (dentro do histórico: desfazer devolve o cabo)
      /* [278ª] "quando se retira a placa de rede sem fio, deve ficar uma abertura também naquela parte": a placa de rede (e a de vídeo) sai
         com o suporte (bracket) dela, e o slot da traseira fica VAZADO (sem a tampa do slot) — obj.pc.semTampaSlot recebe o(s) índice(s) */
      let semTS = null;
      if (familia === 'nic' || familia === 'gpu') {
        try { const G = geomDesktop(d.pecas), ks = familia === 'nic' ? [G.idxX1[slot || 0]] : Array.from({ length: Math.ceil(((C.get('gpu', tirado) || {}).slots) || 1) }, (_, k) => k);
          const st0 = (o.pc && Array.isArray(o.pc.semTampaSlot)) ? o.pc.semTampaSlot.slice() : []; ks.forEach((k) => { if (k != null && st0.indexOf(k) < 0) st0.push(k); }); semTS = st0; } catch (e) { semTS = null; }
      }
      this.comHistorico('Retirar peça', [objId], () => { caboFonte = familia === 'psu' ? this._soltarCaboFonte(o) : null; const pt = caboFonte ? { pecas: p, caboFonte } : { pecas: p }; if (semTS) pt.semTampaSlot = semTS; this.gravarPC(objId, pt); });
      if (caboFonte && window.Utils && Utils.toast) Utils.toast('🔌 O cabo de força saiu junto com a fonte (volta a ser ligado quando a fonte for recolocada).', { duration: 2400 });
      if (quente) this._efeitoQuente(o, familia, { eraBoot });
      return tirado;
    },
    alternarTampa(objId) { const o = this.obj(objId); if (!o) return; const d = dadosPC(o); this.gravarPC(objId, { tampaAberta: !d.tampaAberta }); return !d.tampaAberta; },
    alternarCaboInterno(objId, k) {
      const o = this.obj(objId); if (!o) return; const d = dadosPC(o), quente = this.rodando(o), solta = d.cabosInternos[k] !== false;
      const ci = Object.assign({}, d.cabosInternos, { [k]: !solta }); this.comHistorico('Cabo interno ' + k, [objId], () => this.gravarPC(objId, { cabosInternos: ci }));
      if (quente && solta) { if (k === 'pcie' && d.pecas.gpu) this._efeitoQuente(o, 'gpu', { cabo: true }); if (k === 'sata' && !d.pecas.m2.some(Boolean) && d.pecas.sata.some(Boolean)) this._efeitoQuente(o, 'sata', { eraBoot: true, cabo: true }); }
      return null;
    },
    /** [154ª] Peça retirada (ou cabo solto) com o PC LIGADO: fonte/placa/24p/EPS = desliga na hora (cascata de energia); RAM, placa de vídeo, placa de rede
     *  ou disco do sistema = o sistema TRAVA (tela de erro; o monitor perde o sinal se a imagem vinha da GPU); CPU = trava sem imagem; cooler = superaquece. */
    _efeitoQuente(o, familia, info) {
      const r = this.rt[o.id]; if (!r || r.fase === 'desligado') return;
      const agora = performance.now(), trava = (cod, txt) => { r.fase = 'travado'; r.t0 = agora; r.motivo = cod; r.motivoTxt = txt; };
      if (familia === 'ram') trava('MEMORY_MANAGEMENT', 'Um pente de memória foi retirado com o computador ligado.');
      else if (familia === 'gpu') trava('VIDEO_TDR_FAILURE', info && info.cabo ? 'A placa de vídeo perdeu a alimentação (cabo PCIe solto).' : 'A placa de vídeo foi retirada com o computador ligado.');
      else if (familia === 'nic') trava('PCI_BUS_DRIVER_INTERNAL', 'A placa de rede foi retirada do slot PCIe com o computador ligado.');
      else if ((familia === 'm2' || familia === 'sata') && info && info.eraBoot) trava('INACCESSIBLE_BOOT_DEVICE', 'O disco do sistema operacional foi retirado ou perdeu a conexão.');
      else if (familia === 'cpu') { r.fase = 'semPost'; r.t0 = agora; r.motivo = 'cpu'; }
      else if (familia === 'cooler') { r.fase = 'superaquecido'; r.t0 = agora; }
      this.atualizar(null, { forcar: true });
      if (window.Utils && Utils.toast) Utils.toast(r.fase === 'travado' ? '💥 O PC travou: ' + r.motivoTxt : r.fase === 'semPost' ? '💥 Processador retirado: o PC travou sem imagem.' : r.fase === 'superaquecido' ? '🔥 Sem cooler: o processador vai superaquecer e desligar.' : 'Peça retirada.', { type: 'error', duration: 3600 });
    },
    /** Botão POWER (gabinete/notebook) ou botão do monitor. */
    alternarEnergia(objId) {
      const o = this.obj(objId); if (!o) return null; const cl = classeDe(o.tipo);
      const lig = cl === 'monitor' ? dadosMonitor(o).ligado : (o.pc && o.pc.ligado);
      if (cl === 'desktop' && o.tipo !== 'pc_mini' && dadosPC(o).cabosInternos.painelFrontal === false) { if (window.Utils && Utils.toast) Utils.toast('O cabo do painel frontal (F_PANEL) está solto: o botão POWER não chega à placa-mãe.', { type: 'error', duration: 3000 }); return !!lig; }   // [154ª]
      this.gravarPC(objId, { ligado: !lig }, { rebuild: false });
      return !lig;
    },

    // ───────────────────────── cabos externos ─────────────────────────
    /** Posição de MUNDO de uma porta (para validar o comprimento e desenhar o cabo). */
    posPorta(map, o, portaId) {
      if (window.EletricaDisp && EletricaDisp.tem(o)) return EletricaDisp.portaMundo(map, o, portaId);   // [153ª] posição real na parede
      if (ehRedeEquip(o.tipo)) {   // [155ª] porta da frente de switch/patch panel/espelho de rede (mesma conta da engine de rede: mm, frente = +z)
        const n = +String(portaId).replace(/^p/, ''), eng = window.View3D && View3D._engine, pt = portas(o).find((q) => q.id === portaId); if (!pt) return null;
        let w = null; if (eng && eng._ready && eng._redePortaMundo && eng.mapData === map) { try { w = eng._redePortaMundo(o, n); } catch (e) { w = null; } }
        if (!w) { const sp = RedeEquip.especificar(o.tipo), q = sp.portaPorN[n], K = 0.001, a = -(o.angulo || 0), c = Math.cos(a), sn = Math.sin(a), lx = q.x * K, f = q.atras ? -1 : 1, lz = f * sp.profundidade / 2 * K; w = { x: o.x + lx * c + lz * sn, y: (o.piso || 0) * ((map && map.alturaPiso) || 2.8) + (+o.elevacao || 0) + q.y * K, z: o.y - lx * sn + lz * c, nx: f * sn, nz: f * c }; }
        return { x: w.x, y: w.y, z: w.z, nx: w.nx, ny: 0, nz: w.nz, porta: pt };
      }
      const pt = portas(o).find((p) => p.id === portaId); if (!pt) return null;
      const alt = (map && map.alturaPiso) || 2.8, pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]) || {};
      const y0 = (o.piso || 0) * alt + (+o.elevacao || 0) + (o.semY0 ? 0 : (pf.y0 || 0));
      const a = (window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -((o.angulo || 0) * Math.PI / 180)), c = Math.cos(a), s = Math.sin(a);
      const [lx, ly, lz] = pt.local, [nx, ny, nz] = pt.normal;
      return { x: o.x + lx * c + lz * s, y: y0 + ly, z: o.y - lx * s + lz * c, nx: nx * c + nz * s, ny, nz: -nx * s + nz * c, porta: pt };
    },
    caboNaPorta(map, objId, portaId) { return this.cabosDe(map, objId).find((c) => (c.a.obj === objId && c.a.porta === portaId) || (c.b.obj === objId && c.b.porta === portaId)) || null; },
    /** Pode ligar (objA,portaA) em (objB,portaB)? Regras: mesmo conector, portas livres, objetos diferentes, distância dentro do comprimento do cabo. */
    validarCabo(map, a, b) {
      const oa = this.obj(a.obj, map), ob = this.obj(b.obj, map); if (!oa || !ob) return 'Objeto não encontrado.';
      if (a.obj === b.obj) return 'As duas pontas no mesmo aparelho.';
      const pa = portas(oa).find((p) => p.id === a.porta), pb = portas(ob).find((p) => p.id === b.porta); if (!pa || !pb) return 'Porta não encontrada.';
      if (pa.tipo !== pb.tipo) return `Conectores diferentes: ${CONECTORES[pa.tipo].rotulo} × ${CONECTORES[pb.tipo].rotulo}.`;
      if (pa.tipo === 'ac') { const sa = ehSaidaAc(oa, pa), sb = ehSaidaAc(ob, pb); if (!sa && !sb) return 'O cabo de força vai do aparelho até uma TOMADA.'; if (sa && sb) return 'Tomada com tomada não.'; }   /* [222ª] régua: suas tomadas são saídas; a entrada dela vai numa tomada */
      if (pa.tipo === 'usb' || pa.tipo === 'p2') { const ha = !!HOSTS[classeDe(oa.tipo)], hb = !!HOSTS[classeDe(ob.tipo)]; if (ha === hb) return ha ? 'USB/P2 de computador com computador não.' : 'Um dos lados do cabo USB/P2 precisa ser um computador.'; }   // [155ª]
      if (pa.tipo === 'rj45') { const ra = classeDe(oa.tipo) === 'rede', rb = classeDe(ob.tipo) === 'rede'; if (ra && rb) return 'Entre equipamentos de rede use a ligação de cabos da rede (tecla L no 3D).'; if (ra && window.RedeEquip && RedeEquip.caboDaPorta(map, oa.id, pa.n, 'frente')) return 'A porta ' + pa.n + ' já tem um cabo da rede.'; if (rb && window.RedeEquip && RedeEquip.caboDaPorta(map, ob.id, pb.n, 'frente')) return 'A porta ' + pb.n + ' já tem um cabo da rede.'; }
      if (pa.tipo === 'ac') { const mini = oa.tipo === 'pc_mini' ? oa : ob.tipo === 'pc_mini' ? ob : null, f = mini && window.FonteMiniPC365 && FonteMiniPC365.alimenta ? FonteMiniPC365.alimenta(map, mini) : null; if (f) return 'A entrada DC já está com "' + (f.fonte.nome || 'a fonte externa') + '" encaixada (para soltar: propriedades da fonte › Encaixes).'; }   /* [378ª] */
      if (this.caboNaPorta(map, a.obj, a.porta)) return `A porta "${pa.rotulo}" já está ocupada.`;
      if (this.caboNaPorta(map, b.obj, b.porta)) return `A porta "${pb.rotulo}" já está ocupada.`;
      const A = this.posPorta(map, oa, a.porta), B = this.posPorta(map, ob, b.porta);
      if ((oa.piso || 0) !== (ob.piso || 0) || outroAndar378(oa, ob)) return 'Aparelhos em andares diferentes.';
      const dist = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.25, max = CONECTORES[pa.tipo].max;
      if (dist > max) return `Longe demais: precisa de ~${dist.toFixed(1)} m de cabo ${CONECTORES[pa.tipo].rotulo} (máx. ${max} m).`;
      return null;
    },
    conectar(a, b, opc = {}) {
      const map = this.mapaAtivo(); const motivo = this.validarCabo(map, a, b); if (motivo) return { ok: false, motivo };
      const oa = this.obj(a.obj, map), pa = portas(oa).find((p) => p.id === a.porta);
      const cabo = { id: uid('cabo'), tipo: pa.tipo, a: { obj: a.obj, porta: a.porta }, b: { obj: b.obj, porta: b.porta } };
      this.comHistorico('Conectar cabo ' + CONECTORES[pa.tipo].rotulo, [], () => { this.cabos(map).push(cabo); });
      if (window.PCSim3D) PCSim3D.marcarCabos();
      this.salvar(map); this.atualizar(map, { forcar: true });
      if (opc.avisar !== false && window.Utils && Utils.toast) Utils.toast('🔌 Cabo ' + CONECTORES[pa.tipo].rotulo + ' conectado.', { duration: 1400 });
      return { ok: true, cabo };
    },
    desconectar(caboId) {
      const map = this.mapaAtivo(), lista = this.cabos(map), i = lista.findIndex((c) => c.id === caboId); if (i < 0) return false;
      this.comHistorico('Desconectar cabo', [], () => { lista.splice(i, 1); });
      if (window.PCSim3D) PCSim3D.marcarCabos();
      this.salvar(map); this.atualizar(map, { forcar: true });
      return true;
    },
    /** Objeto apagado do mapa: os cabos ligados nele somem junto. */
    limparOrfaos(map) {
      const lista = this.cabos(map), ids = new Set((map.objects || []).map((o) => o.id)); let n = 0;
      for (let i = lista.length - 1; i >= 0; i--) if (!ids.has(lista[i].a.obj) || !ids.has(lista[i].b.obj)) { lista.splice(i, 1); n++; }
      return n;
    },
    /** Pares possíveis (porta livre deste objeto → portas livres compatíveis de outros objetos ao alcance). Usado pelo painel "🔌 Conexões". */
    opcoesDeConexao(map, obj, portaId) {
      const pt = portas(obj).find((p) => p.id === portaId); if (!pt) return [];
      const out = [];
      (map.objects || []).forEach((o) => {
        if (o.id === obj.id || !classeObj(o)) return;
        portas(o).forEach((q) => { if (q.tipo !== pt.tipo) return; if (this.validarCabo(map, { obj: obj.id, porta: portaId }, { obj: o.id, porta: q.id })) return; out.push({ obj: o, porta: q }); });
      });
      if (pt.tipo === 'p2' && classeObj(obj) === 'som') out.sort((a, b) => /mic/.test(a.porta.id) - /mic/.test(b.porta.id));   /* [378ª] caixa de som: a entrada de microfone fica por último (no mini PC ela vinha primeiro, e a caixa ligada ali não toca) */
      return out;
    },

    // ───────────────────────── energia e funcionamento (checkSystemFunctionality) ─────────────────────────
    /** A tomada tem energia? Sem simulação elétrica ligada no mapa = energia ideal; com ela = circuito energizado (cascata de js/eletrica). */
    tomadaEnergizada(map, tomadaId) {
      if (!map || !map.eletrica || !map.eletrica.ativo) return true;
      const E = window.Eletrica, st = E && E.estado; if (!st || st.mapaId !== map.id || !st.res) return true;
      return st.res.alimentados.has(tomadaId);
    },
    /** [378ª] por que a tomada não tem energia. Num mapa com quadro, a tomada nova que não entrou em nenhum circuito dizia "disjuntor desligado",
     *  e a pessoa procurava um disjuntor que não existia. */
    motivoTomada378(t) { return t && t.eletrica && t.eletrica.circuitoId ? 'A tomada está sem energia (disjuntor desligado/desarmado).' : 'A tomada não está em nenhum circuito do quadro de distribuição: escolha um em Propriedades da tomada › Circuito.'; },
    /** [352ª] pedido: "Deve haver algum jeito para marcar que liga mesmo sem cabo de energia, pois é um cenário simulado." — por aparelho
     *  (obj.energia352.semCabo, em 🔌 Conexões) ou para todos (Configurações 3D › Simulador de PC). Só vale quando NÃO há cabo de força: com o
     *  cabo ligado, a tomada/disjuntor decidem como sempre. */
    ligaSemCabo(map, obj) {
      if (obj && obj.energia352 && obj.energia352.semCabo) return true;
      try { const c = window.MapConfig && MapConfig._cache; if (c && c.energiaSemCabo352) return true; } catch (e) { /* ignora */ }
      return !!(map && map.energiaSemCabo352);
    },
    /** De onde vem a energia de um aparelho: segue o cabo 'ac' até a tomada. */
    fonteDeEnergia(map, obj, prof) {
      const c = this.cabosDe(map, obj.id).find((k) => k.tipo === 'ac' && ((k.a.obj === obj.id && k.a.porta === 'ac') || (k.b.obj === obj.id && k.b.porta === 'ac')));
      if (!c && obj.tipo === 'pc_mini' && window.FonteMiniPC365 && FonteMiniPC365.alimenta) {   /* [378ª] fonte externa posta na mesa (objeto "Fonte externa do mini PC"): encaixada no mini PC e na tomada, ela também liga */
        const f = FonteMiniPC365.alimenta(map, obj); if (f && f.motivo && this.ligaSemCabo(map, obj)) return { ok: true, semCabo: true };
        if (f) { if (f.motivo) return { ok: false, motivo: f.motivo }; if (!this.tomadaEnergizada(map, f.tomada.id)) return { ok: false, motivo: this.motivoTomada378(f.tomada), tomadaId: f.tomada.id }; return { ok: true, tomadaId: f.tomada.id, via: f.fonte.id }; }
      }
      if (!c) { if (this.ligaSemCabo(map, obj)) return { ok: true, semCabo: true }; return { ok: false, motivo: reguaDe(obj) ? 'A bancada não está ligada na energia (cabo de força dela desconectado).' : 'Cabo de força desconectado.' }; }   /* [352ª] "liga mesmo sem cabo" (cenário simulado) */
      const outra = c.a.obj === obj.id ? c.b : c.a, t = this.obj(outra.obj, map);
      /* [222ª] tomada de uma RÉGUA (bancada): precisa da caixa ligada no botão e da própria régua com energia (recursivo, até 3 réguas em cascata) */
      const rg = reguaDe(t);
      if (rg) {
        const pt = portas(t).find((q) => q.id === outra.porta); if (!pt || !pt.saida) return { ok: false, motivo: 'O cabo de força não chega a uma tomada.' };
        if (!rg.ligada(t, pt)) return { ok: false, motivo: 'A caixa de tomadas da ' + (t.nome || 'bancada') + ' está desligada (botão liga/desliga).', reguaId: t.id };
        if ((prof || 0) >= 3) return { ok: false, motivo: 'Réguas demais em cascata.' };
        const up = this.fonteDeEnergia(map, t, (prof || 0) + 1);
        if (!up.ok) return { ok: false, motivo: (t.nome || 'Bancada') + ' sem energia: ' + up.motivo, reguaId: t.id };
        return { ok: true, tomadaId: up.tomadaId, caboId: c.id, via: t.id };
      }
      if (!t || classeDe(t.tipo) !== 'tomada') return { ok: false, motivo: 'O cabo de força não chega a uma tomada.' };
      if (!this.tomadaEnergizada(map, t.id)) return { ok: false, motivo: this.motivoTomada378(t), tomadaId: t.id };
      return { ok: true, tomadaId: t.id, caboId: c.id };
    },
    /** checkSystemFunctionality(): busca a partir da tomada da parede → cabo → fonte → cabos internos → placa-mãe → CPU/RAM/cooler. */
    checkSystemFunctionality(map, obj) {
      const cl = classeDe(obj.tipo);
      if (cl === 'notebook') { const e = this.fonteDeEnergia(map, obj), d = dadosNotebook(obj); return { hasPower: e.ok, placaEnergizada: e.ok, isBooting: e.ok && d.ligado, podeBootar: true, motivos: e.ok ? [] : [e.motivo], energia: e, temDisco: true }; }
      const d = dadosPC(obj), p = d.pecas, motivos = [];
      const e = this.fonteDeEnergia(map, obj); if (!e.ok) motivos.push(e.motivo);
      const mini = obj.tipo === 'pc_mini';   /* [378ª] fonte externa: sem chave I/O e sem cabos por dentro */
      const psuOk = !!p.psu && (d.chavePsu || mini); if (!p.psu) motivos.push(mini ? 'Sem a fonte externa (escolha uma na janela de peças).' : 'Sem fonte de alimentação.'); else if (!d.chavePsu && !mini) motivos.push('Chave I/O da fonte desligada (atrás do gabinete).');
      const hasPower = e.ok && psuOk;
      if (mini) d.cabosInternos = { atx24: true, eps: true, pcie: true, sata: true, painelFrontal: true };
      const mbOk = !!p.placaMae && d.cabosInternos.atx24 && d.cabosInternos.eps;
      if (p.placaMae && !d.cabosInternos.atx24) motivos.push('Cabo ATX 24 pinos da placa-mãe desconectado.');
      if (p.placaMae && !d.cabosInternos.eps) motivos.push('Cabo EPS 8 pinos (CPU) desconectado.');
      const placaEnergizada = hasPower && mbOk;
      const v = C.validar(p);
      v.erros.forEach((x) => motivos.push(x));
      const gpu = C.get('gpu', p.gpu), gpuEnergizada = !!(gpu && placaEnergizada && d.cabosInternos.pcie);
      if (gpu && !d.cabosInternos.pcie) motivos.push('Cabo de força PCIe da placa de vídeo desconectado.');
      // isBooting = placa energizada + CPU + RAM + cooler (prompt); demais erros (fonte fraca, peça que não cabe) também impedem.
      const podeBootar = placaEnergizada && v.ok;
      const temDisco = p.m2.some(Boolean) || p.sata.some(Boolean);
      return { hasPower, placaEnergizada, gpuEnergizada, podeBootar, isBooting: podeBootar && d.ligado, motivos, avisos: v.avisos, consumo: v.consumo, energia: e, temDisco };
    },
    /** Estado de execução AGORA (precisa de PCSim.atualizar ter rodado). */
    estadoDe(map, obj) { const st = this.estado; if (!st || (map && st.mapaId !== map.id)) return null; return st.porId.get(obj.id) || null; },
    rodando(obj) { const r = this.rt[obj.id]; return !!(r && r.fase && r.fase !== 'desligado'); },

    // ───────────────────────── vídeo: monitor ← cabo ← porta de vídeo do PC ─────────────────────────
    videoDoMonitor(map, mon) {
      const fontes = [];
      this.cabosDe(map, mon.id).forEach((c) => {
        if (['hdmi', 'dp', 'vga', 'usbc', 'dvi'].indexOf(c.tipo) < 0) return;   /* [281ª] + DVI */
        const meu = c.a.obj === mon.id ? c.a : c.b.obj === mon.id ? c.b : null; if (!meu) return;
        const outro = meu === c.a ? c.b : c.a, pc = this.obj(outro.obj, map); if (!pc) return;
        const pt = portas(pc).find((p) => p.id === outro.porta);
        fontes.push({ pc, porta: pt, cabo: c });
      });
      return fontes;
    },

    // ───────────────────────── atualização (máquina de estados do boot) ─────────────────────────
    /** Fases: desligado → post (2,4 s) → logo (2 s) → menu (dual boot, 5 s ou escolha) → carregando (2 s) → desktop.
     *  Falhas: 'semPost' (sem RAM/CPU: ventoinhas giram, sem imagem), 'superaquecido' (sem cooler: desliga), 'semDisco' (sem boot). */
    DUR: { post: 2400, logo: 2000, menu: 5000, carregando: 2200 },
    atualizar(map, opc = {}) {
      map = map || this.mapaAtivo(); if (!map) return null;
      const agora = performance.now(), porId = new Map();
      if (opc.forcar) this._sig = '';
      /* [241ª] lógica só no setor carregado: com o 3D aberto, PCs e monitores de um setor onde a câmera não está ficam congelados no último
         estado (a carga deles nas tomadas continua a mesma) — antes: os 668 PCs e 668 monitores do campus a cada 120 ms. */
      const prevPI = this.estado && this.estado.mapaId === map.id ? this.estado.porId : null, Dsp = window.Desempenho;
      const parado = (o) => !!(prevPI && Dsp && !opc.forcar && prevPI.has(o.id) && !Dsp.ativo(o));
      const nObj = (map.objects || []).length; const ult = nObj ? map.objects[nObj - 1] : null; if (!this._lst || this._lst.m !== map || this._lst.n !== nObj || this._lst.ult !== ult || agora - this._lst.t > 3000) this._lst = { m: map, n: nObj, ult, t: agora, hosts: (map.objects || []).filter((o) => HOSTS[classeDe(o.tipo)]), monitores: (map.objects || []).filter((o) => classeDe(o.tipo) === 'monitor') };
      this._lst.hosts.forEach((o) => {
        const cl = classeDe(o.tipo); if (!HOSTS[cl]) return;   // só computadores dão boot (monitores depois; impressoras: PrinterEngine)
        if (parado(o)) { porId.set(o.id, prevPI.get(o.id)); return; }
        const chk = this.checkSystemFunctionality(map, o);
        const r = this.rt[o.id] || (this.rt[o.id] = { fase: 'desligado', t0: agora });
        const ligado = cl === 'notebook' ? dadosNotebook(o).ligado : dadosPC(o).ligado;
        const deveRodar = ligado && chk.hasPower && (cl === 'notebook' || chk.placaEnergizada);
        if (!deveRodar) { if (r.fase !== 'desligado') { r.fase = 'desligado'; r.t0 = agora; r.motivo = !chk.hasPower ? 'semEnergia' : 'desligado'; } }
        else if (r.fase === 'desligado') {
          // retomada (mapa recarregado com o PC ligado): volta direto para a área de trabalho
          const retomar = opc.retomar && chk.podeBootar && chk.temDisco;
          r.fase = retomar ? 'desktop' : 'post'; r.t0 = agora; r.so = r.so || (cl === 'notebook' ? dadosNotebook(o) : dadosPC(o)).soPadrao;
        }
        this._avancar(o, r, chk, agora);
        porId.set(o.id, Object.assign({ fase: r.fase, so: r.so, classe: cl, ventoinhas: r.fase !== 'desligado' && chk.placaEnergizada, videoAtivo: false }, chk));
      });
      this._lst.monitores.forEach((m) => {
        if (classeDe(m.tipo) !== 'monitor') return;
        if (parado(m)) { porId.set(m.id, prevPI.get(m.id)); return; }
        const dm = dadosMonitor(m), e = this.fonteDeEnergia(map, m), energizado = e.ok && dm.ligado;
        let sinal = null;
        if (energizado) this.videoDoMonitor(map, m).some((f) => {
          const sp = porId.get(f.pc.id); if (!sp || sp.fase === 'desligado' || sp.fase === 'semPost') return false;
          const portaOk = f.porta && f.porta.ativa && (f.porta.id.indexOf('_gpu') < 0 || sp.gpuEnergizada);
          if (!portaOk) return false;
          sinal = { pcId: f.pc.id, porta: f.porta.id, caboId: f.cabo.id }; sp.videoAtivo = true; return true;
        });
        porId.set(m.id, { classe: 'monitor', hasPower: e.ok, ligado: dm.ligado, energizado, sinal, energia: e, led: !e.ok || !dm.ligado ? 'off' : sinal ? 'ativo' : 'standby' });
      });
      const ant = this.estado;
      this.estado = { mapaId: map.id, porId, t: Date.now() };
      // mudou algo visível? (fase/energia/sinal) → avisa 2D/3D
      const sig = [...porId].map(([id, s]) => id + ':' + (s.fase || '') + (s.led || '') + (s.hasPower ? 1 : 0) + (s.videoAtivo ? 1 : 0) + (s.sinal ? s.sinal.pcId : '')).join('|');
      if (sig !== this._sig || !ant || ant.mapaId !== map.id) {
        this._sig = sig;
        if (window.MapView) MapView._redrawDirty = true;
        if (window.PCSim3D) PCSim3D.estadoMudou();
        if (window.PCSimUI && PCSimUI.atualizarBancada) try { PCSimUI.atualizarBancada(); } catch (e) { /* ignora */ }
        // carga das tomadas mudou → recalcula o sistema elétrico (se ativo)
        const cargas = this.assinaturaCargas(map);
        if (cargas !== this._sigCargas) { this._sigCargas = cargas; if (map.eletrica && map.eletrica.ativo && window.Eletrica) { clearTimeout(this._tEl); this._tEl = setTimeout(() => { try { Eletrica.atualizar(map, { salvar: false }); } catch (e) { /* ignora */ } }, 50); } }
      }
      return this.estado;
    },
    _avancar(o, r, chk, agora) {
      const dt = agora - r.t0, D = this.DUR, vai = (f) => { r.fase = f; r.t0 = agora; };
      if (r.fase === 'desligado' || r.fase === 'desktop' || r.fase === 'travado') return;
      if (classeDe(o.tipo) === 'notebook') { if (r.fase === 'post' && dt > 1200) vai('logo'); else if (r.fase === 'logo' && dt > D.logo) vai('menu'); else if (r.fase === 'menu' && dt > D.menu) vai('carregando'); else if (r.fase === 'carregando' && dt > D.carregando) vai('desktop'); return; }
      const p = dadosPC(o).pecas;
      if (r.fase === 'semPost') return;
      if (r.fase === 'post') {
        if (!p.cpu || !p.ram.some(Boolean) || !p.placaMae) { vai('semPost'); return; }
        if (!p.cooler && dt > 1600) { vai('superaquecido'); return; }
        if (dt > D.post) vai(chk.podeBootar ? 'logo' : 'erroPost');
      } else if (r.fase === 'superaquecido' && dt > 3500) { r.fase = 'desligado'; r.t0 = agora; r.motivo = 'superaquecido'; setTimeout(() => this.gravarPC(o.id, { ligado: false }, { rebuild: false }), 0); }
      else if (r.fase === 'logo' && dt > D.logo) vai(chk.temDisco ? 'menu' : 'semDisco');
      else if (r.fase === 'menu' && dt > D.menu) vai('carregando');
      else if (r.fase === 'carregando' && dt > D.carregando) vai('desktop');
    },
    /** Escolha no menu de dual boot (teclado/clique na tela do monitor ou no painel). */
    escolherSO(pcId, so) { const r = this.rt[pcId]; if (!r) return; r.so = so; if (r.fase === 'menu') { r.fase = 'carregando'; r.t0 = performance.now(); } this.atualizar(null, { forcar: true }); },
    reiniciar(pcId) { const r = this.rt[pcId]; if (!r || r.fase === 'desligado') return; r.fase = 'post'; r.t0 = performance.now(); this.atualizar(null, { forcar: true }); },

    /** [155ª] Periféricos ligados num computador: teclado/mouse/caixas (cabo inteiro e, nas caixas, USB + P2), pendrives e impressoras USB. Notebook tem os embutidos. */
    perifericosDe(map, pc) {
      map = map || this.mapaAtivo(); const out = { teclado: false, mouse: false, som: false, pendrives: [], impressorasUsb: [], embutidos: classeDe(pc.tipo) === 'notebook' };
      const lig = (cl) => this.cabos(map).filter((c) => (c.a.obj === pc.id || c.b.obj === pc.id)).map((c) => { const o2 = this.obj(c.a.obj === pc.id ? c.b.obj : c.a.obj, map); return { c, o: o2, porta: c.a.obj === pc.id ? c.a.porta : c.b.porta }; }).filter((x) => x.o && classeDe(x.o.tipo) === cl);
      const pt = (porta) => (portas(pc).find((q) => q.id === porta) || {}).ativa !== false;
      out.teclado = out.embutidos || lig('teclado').some((x) => pt(x.porta));
      out.mouse = out.embutidos || lig('mouse').some((x) => pt(x.porta));
      const som = lig('som'); out.som = out.embutidos || (som.some((x) => x.c.tipo === 'usb' && pt(x.porta)) && som.some((x) => x.c.tipo === 'p2' && /p2_out|fp2|p21/.test(x.porta) && pt(x.porta)));
      out.pendrives = lig('pendrive').filter((x) => pt(x.porta)).map((x) => x.o);
      out.impressorasUsb = lig('impressora').filter((x) => x.c.tipo === 'usb' && pt(x.porta)).map((x) => x.o);
      return out;
    },
    /** [155ª] Configuração de rede do computador (padrão: DHCP; hostname pelo nome; MAC fixo derivado do id). */
    redeDe(o) {
      const r = Object.assign({ modo: 'dhcp', hostname: '', ip: '', mascara: '255.255.255.0', gateway: '192.168.1.1', dns: '10.0.0.1' }, (o.pc && o.pc.rede) || {});
      if (!r.hostname) r.hostname = String(o.nome || o.tipo || 'PC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 15).replace(/-+$/, '') || 'PC';
      let h = 0; String(o.id).split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
      r.mac = r.mac || ['02', (h >>> 24 & 255), (h >>> 16 & 255), (h >>> 8 & 255), (h & 255), ((h * 7) & 255)].map((x, i) => (i ? x.toString(16).padStart(2, '0') : x)).join(':').toUpperCase();
      return r;
    },

    /** Potência (W) puxada da tomada `tomadaId` pelos aparelhos do sistema de PC ligados nela (entra no circuito elétrico). */
    cargaNaTomada(map, tomadaId) {
      let w = 0; const st = this.estado && this.estado.mapaId === map.id ? this.estado.porId : null;
      this.cabosDe(map, tomadaId).forEach((c) => {
        if (c.tipo !== 'ac') return;
        const ponta = c.a.obj === tomadaId ? c.b : c.b.obj === tomadaId ? c.a : null; if (!ponta) return;
        const o = this.obj(ponta.obj, map); if (!o) return; const s = st && st.get(o.id), cl = classeDe(o.tipo);
        if (cl === 'monitor') { const m = monitorDe(o); w += s && s.led === 'ativo' ? m.w : s && s.led === 'standby' ? m.standby : 0; }
        else if (cl === 'notebook') w += s && s.fase !== 'desligado' ? 45 : 1;
        else if (cl === 'desktop') { const d = dadosPC(o); w += s && s.fase && s.fase !== 'desligado' ? C.consumo(d.pecas, s.fase === 'desktop').ac : (d.pecas.psu && d.chavePsu ? 2 : 0); }
        else if (cl === 'impressora' && window.PrinterEngine) w += PrinterEngine.consumoW(o);   // [155ª]
      });
      return w;
    },
    assinaturaCargas(map) {
      /* [241ª] tomadas fora do setor da câmera: carga congelada (os PCs delas também estão — ver atualizar) */
      const Dsp = window.Desempenho, n0 = (map.objects || []).length, u0 = n0 ? map.objects[n0 - 1] : null; let L = this._lstT;
      if (!L || L.m !== map || L.n !== n0 || L.u !== u0 || performance.now() - L.t > 3000) L = this._lstT = { m: map, n: n0, u: u0, t: performance.now(), lista: (map.objects || []).filter((o) => classeDe(o.tipo) === 'tomada') };
      return L.lista.map((t) => { if (Dsp && t._cgPC != null && !Dsp.ativo(t)) return t._cgPC; const v = t.id + ':' + this.cargaNaTomada(map, t.id); try { Object.defineProperty(t, '_cgPC', { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* ignora */ } return v; }).join('|');
    },
    /** Chamado periodicamente (3D: a cada quadro, limitado; 2D: a cada desenho): avança o boot e reage a mudanças de energia. */
    tick() {
      const agora = performance.now(); if (agora - (this._tTick || 0) < 120) return; this._tTick = agora;
      const map = this.mapaAtivo(); if (!map) return;
      const prim = !this.estado || this.estado.mapaId !== map.id;
      this.atualizar(map, { retomar: prim });
    },
  };
  const estadoDe = (map, obj) => PCSim.estadoDe(map, obj);
  window.PCSim = PCSim;
  // nomes pedidos no prompt (aliases): PCAssemblySimulator.checkSystemFunctionality(map, obj)
  window.PCAssemblySimulator = PCSim;

  // ───────────────────────── integração com o sistema elétrico (carga das tomadas) ─────────────────────────
  function ganchoEletrica() {
    const E = window.Eletrica; if (!E || E._pcHook) return !!E;
    E._pcHook = true;
    const mm = E.montarModelo.bind(E);
    E.montarModelo = function (map) {
      const M = mm(map);
      try { M.dispositivos.forEach((dv) => { if (dv.classe !== 'tomada') return; const w = PCSim.cargaNaTomada(map, dv.id); if (w > 0) { dv.potencia = (dv.aparelhoLigado ? dv.potencia : 0) + w; dv.aparelhoLigado = true; dv.cargaPC = w; } }); } catch (e) { console.warn('[PC] carga nas tomadas:', e); }
      return M;
    };
    const as = E.assinatura.bind(E);
    E.assinatura = function (map) { let s = as(map); try { s += '#pc:' + PCSim.assinaturaCargas(map); } catch (e) { /* ignora */ } return s; };
    return true;
  }
  if (!ganchoEletrica()) document.addEventListener('DOMContentLoaded', ganchoEletrica);
})();
