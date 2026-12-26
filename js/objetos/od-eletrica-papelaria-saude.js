/* =====================================================================================================================
 * js/objetos/od-eletrica-papelaria-saude.js — [280ª rodada, 23/10/2026] ELÉTRICA DOMÉSTICA, PAPELARIA, FARMÁCIA E BANHEIRO
 *
 *   ELÉTRICA: extensão (cabo 5 m com bloco de 3 tomadas; carretel 10 m com 4 tomadas), filtro de linha/régua (4, 6 e 8 tomadas, chave
 *     iluminada — E liga), LÂMPADA INCANDESCENTE (A60 60 W e 100 W, bolinha G45 40 W, vela C35 40 W: bulbo de vidro, filamento de tungstênio
 *     em espiral sobre os fios-suporte, haste/botão de vidro, base de rosca E27 e contato central) e SOQUETE E27 (baquelite pendente com fio,
 *     porcelana de teto, adaptador). Funciona: lâmpada na mão → mire um soquete vazio (E) para rosquear; E no soquete acende/apaga (o
 *     filamento brilha); E no soquete com a lâmpada apagada e a mão vazia… acende (com lâmpada) — R com a lâmpada na mão não se aplica.
 *     Plugues no padrão brasileiro NBR 14136 (pinos redondos Ø 4 mm, 10 A, terra central).
 *   PAPELARIA: caneta (esferográfica cristal com tampa, retrátil), borracha (branca e bicolor), lápis (sextavado 17,5 cm com borracha),
 *     apontador (metal, com depósito), régua (metal 30 cm, acrílico transparente 30 cm e 15 cm — escala em mm), TESOURA ARTICULADA (escolar
 *     13 cm e multiuso 21 cm: E abre/fecha as lâminas no pino).
 *   FARMÁCIA: algodão (rolo 50 g e bolas), álcool 70% (1 L — recipiente), álcool em gel 500 mL (válvula pump), álcool isopropílico 99,8%
 *     (1 L e spray 120 mL).
 *   BANHEIRO: escova de dentes, pasta de dentes (tubo 90 g e caixa), perfume (frasco de vidro 100 mL com válvula spray), sabonete (barra e
 *     embalagem), fio-dental (estojo 50 m), água sanitária 2 L (frasco com alça — recipiente), cesto de roupas (plástico vazado com tampa que
 *     abre e de vime), desentupidor (ventosa de borracha e cabo de madeira).
 *   Marcas fictícias. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2000 }); } catch (e) { /* ignora */ } };
  const branco = (K) => K.plastico(0xf4f4f2, 0.45);

  // ═════════════════════════════════════ ELÉTRICA ═════════════════════════════════════
  /** plugue NBR 14136 (2P+T, 10 A): corpo sextavado com 3 pinos redondos — virado para −z */
  function plugue(P, K, x, y, z, ry) {
    P.sub(x, y, z, { ry: ry || 0 }, (Q) => { Q.cil(0.017, 0.019, 0.035, 0, 0, 0, branco(K), { rx: Math.PI / 2, seg: 6 }); Q.cil(0.012, 0.007, 0.03, 0, 0, 0.03, branco(K), { rx: Math.PI / 2, seg: 12 });
      [[-0.0095, 0.002], [0.0095, 0.002], [0, -0.006]].forEach(([px, py]) => Q.cil(0.002, 0.002, 0.019, px, py, -0.027, K.metal(0xc8a24a, 0.25), { rx: Math.PI / 2, seg: 8 })); });
  }
  /** tomada 2P+T (rebaixo sextavado com 3 furos) numa face +y em (x, y, z) */
  function tomada(P, K, x, y, z, cor) { P.cil(0.016, 0.016, 0.003, x, y, z, K.plastico(cor || 0xe6e6e2, 0.5), { seg: 6 }); [[-0.0095, 0.002], [0.0095, 0.002], [0, -0.006]].forEach(([px, pz]) => P.cil(0.0025, 0.0025, 0.0032, x + px, y + 0.0002, z + pz, K.plastico(0x111111, 0.6), { seg: 8 })); }
  function extensao(P, c, s) {
    const { K } = c, cabo = K.plastico(0xf2f2f2, 0.5);
    if (s.carretel) {
      [-1, 1].forEach((k) => P.cil(0.13, 0.13, 0.012, k * 0.07, 0.14, 0, K.plastico(0xf2b705, 0.4), { rz: Math.PI / 2, seg: 28 })); P.cil(0.08, 0.08, 0.13, 0, 0.14, 0, K.plastico(0xf2b705, 0.4), { rz: Math.PI / 2, seg: 22 });
      P.cilDeitado(0.0935, 0.122, 'x', 0, 0.14, 0, cabo, { seg: 22 }); for (let i = 0; i < 6; i++) P.toro(0.0935, 0.004, -0.05 + i * 0.02, 0.14, 0, cabo, { ry: Math.PI / 2, seg: 22, segT: 5 });   /* [378ª] as voltas flutuavam em volta do tambor: agora é o cabo enrolado, com as voltas de fora em relevo */
      P.caixa(0.16, 0.05, 0.07, 0, 0.29, 0, K.plastico(0x1b1b1b, 0.5), { r: 0.01 }); for (let i = 0; i < 4; i++) tomada(P, K, -0.06 + i * 0.04, 0.316, 0, 0x1b1b1b);
      P.cil(0.01, 0.01, 0.1, 0.09, 0.14, 0, K.plastico(0x1b1b1b, 0.5), { rz: Math.PI / 2, seg: 10 }); P.caixa(0.05, 0.3, 0.03, 0, 0.15, -0.14, K.plastico(0x1b1b1b, 0.5), { r: 0.008 });   /* manivela e pé */
      plugue(P, K, 0.12, 0.02, 0.2, 0.4); P.tubo([[0.06, 0.12, 0.08], [0.1, 0.03, 0.15], [0.12, 0.02, 0.18]], 0.004, cabo, { cabo: 1, curvo: true, seg: 6 });
      return;
    }
    P.caixa(0.13, 0.04, 0.055, 0, 0.02, 0.2, cabo, { r: 0.008 }); for (let i = 0; i < 3; i++) tomada(P, K, -0.04 + i * 0.04, 0.041, 0.2);
    for (let i = 0; i < 7; i++) P.toro(0.07 + (i % 4 === 3 ? 1 : i % 4) * 0.005, 0.0044, 0, 0.0044 + i * 0.007, -0.02, cabo, { rx: Math.PI / 2, seg: 30, segT: 6 });
    P.tubo([[0, 0.02, 0.17], [0.03, 0.01, 0.1], [0.07, 0.005, 0.03]], 0.0035, cabo, { cabo: 1, curvo: true, seg: 6 }); plugue(P, K, -0.1, 0.02, -0.12, -0.6);
  }
  function filtroLinha(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado), n = s.n, L = 0.07 + n * 0.042, cor = K.plastico(c.cor || 0x1b1b1b, 0.4);
    P.caixa(L, 0.04, 0.06, 0, 0.02, 0, cor, { r: 0.012, tinta: true });
    for (let i = 0; i < n; i++) tomada(P, K, -L / 2 + 0.075 + i * 0.042, 0.0405, 0, 0x2a2a2a);
    P.caixa(0.026, 0.012, 0.018, -L / 2 + 0.03, 0.044, 0, lig ? K.emissor(0xef4444, 1.4) : K.plastico(0x7a1010, 0.4), { r: 0.003, rz: lig ? -0.15 : 0.15, parte: 'ligar' });   /* chave iluminada */
    P.caixa(0.008, 0.004, 0.004, L / 2 - 0.02, 0.041, 0.02, lig ? K.led(0x22c55e) : K.plastico(0x0a3a1a, 0.5));   /* LED "protegido" */
    P.tubo([[L / 2, 0.02, 0], [L / 2 + 0.08, 0.01, 0.02], [L / 2 + 0.16, 0.005, 0.1], [L / 2 + 0.1, 0.005, 0.25]], 0.004, cor, { cabo: 1, curvo: true, seg: 6 }); plugue(P, K, L / 2 + 0.1, 0.02, 0.28, Math.PI);
  }
  CC.reg('extensao', { rotulo: 'Extensão elétrica (cabo / carretel)', icone: '🔌', cat: 'casa', mao: true, nomeMao: 'a extensão', modelos: {
    cabo_5m: { rotulo: 'Extensão 5 m, 3 tomadas 2P+T 10 A (cabo PP 2 × 1 mm²)', w: 0.24, d: 0.42, h: 0.05, build: (P, c) => extensao(P, c, {}) },
    carretel_10m: { rotulo: 'Extensão em carretel 10 m, 4 tomadas 2P+T 10 A', w: 0.3, d: 0.42, h: 0.32, build: (P, c) => extensao(P, c, { carretel: true }) },
  } });
  CC.reg('filtro-linha', { rotulo: 'Filtro de linha / régua de tomadas', icone: '🔌', cat: 'casa', mao: true, nomeMao: 'o filtro de linha', ligarSemParte: false, modelos: {
    t4: { rotulo: 'Filtro de linha 4 tomadas 2P+T (chave iluminada, fusível)', info: 'E na chave liga/desliga', w: 0.42, d: 0.32, h: 0.05, build: (P, c) => filtroLinha(P, c, { n: 4 }) },
    t6: { rotulo: 'Filtro de linha 6 tomadas 2P+T', w: 0.5, d: 0.32, h: 0.05, build: (P, c) => filtroLinha(P, c, { n: 6 }) },
    t8: { rotulo: 'Régua 8 tomadas 2P+T (bancada)', w: 0.6, d: 0.32, h: 0.05, build: (P, c) => filtroLinha(P, c, { n: 8 }) },
  } });
  CC.ligavel('filtro-linha', ['ligar o filtro de linha', 'desligar o filtro de linha']);

  /* LÂMPADA INCANDESCENTE (origem = ponta da rosca; bulbo para cima) */
  const BULBOS = {
    a60_60w: { rot: 'Lâmpada incandescente A60 60 W E27 (Ø 60 × 105 mm)', perfil: [[0.0135, 0.026], [0.016, 0.034], [0.03, 0.06], [0.0302, 0.085], [0.024, 0.1], [0.012, 0.105], [0, 0.106]], w: 0.06, h: 0.106 },
    a60_100w: { rot: 'Lâmpada incandescente A60 100 W E27 (Ø 60 × 105 mm)', perfil: [[0.0135, 0.026], [0.016, 0.034], [0.03, 0.06], [0.0302, 0.085], [0.024, 0.1], [0.012, 0.105], [0, 0.106]], w: 0.06, h: 0.106, forte: true },
    bolinha_40w: { rot: 'Lâmpada bolinha G45 40 W E27 (Ø 45 × 75 mm)', perfil: [[0.0135, 0.026], [0.015, 0.032], [0.022, 0.045], [0.0225, 0.058], [0.016, 0.071], [0, 0.075]], w: 0.045, h: 0.075 },
    vela_40w: { rot: 'Lâmpada vela C35 40 W (Ø 35 × 100 mm)', perfil: [[0.0135, 0.026], [0.016, 0.04], [0.0175, 0.06], [0.014, 0.08], [0.006, 0.095], [0, 0.1]], w: 0.035, h: 0.1 },
  };
  function lampada(P, c, k, acesa) {
    const { K } = c, b = BULBOS[k] || BULBOS.a60_60w, vid = acesa ? K.emissor(0xfff1c8, b.forte ? 2.2 : 1.5) : K.vidro(0xf5f2ea, 0.3);
    P.torno(b.perfil, 0, 0, 0, vid, { seg: 24, suave: 16 });
    const rosca = K.metal(0xc0c4c8, 0.3); P.cil(0.0132, 0.0132, 0.024, 0, 0.014, 0, rosca, { seg: 20 }); for (let i = 0; i < 4; i++) P.toro(0.0134, 0.0012, 0, 0.005 + i * 0.0055, 0, rosca, { rx: Math.PI / 2, seg: 20, segT: 4 });   /* rosca Edison E27 */
    P.cil(0.009, 0.006, 0.004, 0, 0.001, 0, K.plastico(0x111111, 0.5), { seg: 14 }); P.cil(0.003, 0.003, 0.002, 0, -0.001, 0, K.metal(0x8a8a8a, 0.3), { seg: 10 });   /* isolante de vidro preto e contato central */
    const yf = b.h * 0.62, fil = acesa ? K.emissor(0xffd27a, 3) : K.metal(0x6a6a6a, 0.4);
    P.cil(0.005, 0.007, b.h * 0.3, 0, 0.04, 0, K.vidro(0xf5f2ea, 0.5), { seg: 10 }); P.cil(0.0012, 0.0012, yf - 0.03, -0.004, 0.03 + (yf - 0.03) / 2, 0, K.metal(0x9a9a9a, 0.3), { seg: 4 }); P.cil(0.0012, 0.0012, yf - 0.03, 0.004, 0.03 + (yf - 0.03) / 2, 0, K.metal(0x9a9a9a, 0.3), { seg: 4 });   /* haste e fios-suporte */
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 9; pts.push([-0.009 + t * 0.018, yf + Math.sin(a) * 0.0012, Math.cos(a) * 0.0012]); } P.tubo([[-0.004, yf - 0.002, 0], [-0.009, yf, 0]], 0.0005, K.metal(0x9a9a9a, 0.3), { seg: 3 }); P.tubo([[0.004, yf - 0.002, 0], [0.009, yf, 0]], 0.0005, K.metal(0x9a9a9a, 0.3), { seg: 3 });
    P.tubo(pts, 0.0006, fil, { curvo: true, seg: 3 });   /* filamento em espiral (tungstênio) */
    if (acesa) { const m = P.esfera(0.004, 0, yf, 0, K.emissor(0xfff1c8, 1), { seg: 6, solta: true }); if (m) m.userData.odLuz280 = { cor: 0xffe2a8, int: b.forte ? 1.6 : 1.0, dist: 4.5 }; }
  }
  CC.reg('lampada', { rotulo: 'Lâmpada incandescente E27 (A60, bolinha, vela)', icone: '💡', cat: 'casa', mao: true, nomeMao: 'a lâmpada',
    modelos: Object.fromEntries(Object.entries(BULBOS).map(([k, b]) => [k, { rotulo: b.rot, info: 'Na mão: mire um soquete vazio e aperte E para rosquear.', w: b.w, d: b.w, h: b.h, build: (P, c) => lampada(P, c, k, false) }])) });
  /* SOQUETE E27 — com ou sem lâmpada (obj.lampada = modelo); E acende/apaga */
  function soquete(P, c, s) {
    const { K } = c, o = c.obj || {}, lamp = o.lampada, acesa = !!(o.ligado && lamp && !o.queimada), bak = K.plastico(0x1b1b1b, 0.5), por = K.plastico(0xf4f1ea, 0.25);
    let yB;   /* altura da boca do soquete (de onde a lâmpada sai, para baixo) */
    if (s.tipo === 'pendente') { P.cil(0.002, 0.002, 0.5, 0, 0.32, 0, K.plastico(0x111111, 0.5), { seg: 6 }); P.cil(0.018, 0.02, 0.06, 0, 0.04, 0, bak, { seg: 18 }); P.cil(0.02, 0.02, 0.008, 0, 0.074, 0, bak, { seg: 18 }); P.cil(0.0145, 0.0145, 0.002, 0, 0.01, 0, K.metal(0xc0c4c8, 0.3), { seg: 18 }); yB = 0.01; }
    else if (s.tipo === 'teto') { P.cil(0.04, 0.045, 0.015, 0, 0.07, 0, por, { seg: 22 }); P.cil(0.022, 0.024, 0.06, 0, 0.033, 0, por, { seg: 22 }); [-1, 1].forEach((k) => P.cil(0.003, 0.003, 0.002, k * 0.03, 0.078, 0, K.metal(0x8a8a8a, 0.3), { seg: 8 })); yB = 0.004; }
    else { P.cil(0.0135, 0.0135, 0.025, 0, 0.0525, 0, K.metal(0xc0c4c8, 0.3), { seg: 18 }); P.cil(0.02, 0.022, 0.04, 0, 0.02, 0, K.plastico(0xf2f2f2, 0.4), { seg: 18 }); yB = 0.0; }
    if (lamp && BULBOS[lamp]) P.sub(0, yB + 0.024, 0, { rx: Math.PI, parte: 'lampada' }, (Q) => lampada(Q, c, lamp, acesa));
  }
  CC.reg('soquete', { rotulo: 'Soquete E27 (pendente, de teto, adaptador)', icone: '🔩', cat: 'casa', modelos: {
    pendente: { rotulo: 'Soquete E27 de baquelite pendente (com fio 50 cm)', info: 'Fica no teto (eleve-o). Lâmpada na mão → mire o soquete. E acende/apaga.', w: 0.04, d: 0.04, h: 0.58, y0: 2.0, build: (P, c) => soquete(P, c, { tipo: 'pendente' }) },
    teto: { rotulo: 'Soquete E27 de porcelana de teto (plafonier simples)', w: 0.09, d: 0.09, h: 0.08, y0: 2.62, build: (P, c) => soquete(P, c, { tipo: 'teto' }) },
    adaptador: { rotulo: 'Soquete E27 avulso / adaptador de bocal', w: 0.045, d: 0.045, h: 0.065, build: (P, c) => soquete(P, c, { tipo: 'adaptador' }) },
  } });
  /* luz de verdade quando acesa: PointLight no centro do bulbo (limite de 6 luzes acesas) */
  (function ganchoLuz() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoLuz, 400); return; } if (E._luz280) return; E._luz280 = true; let tl = 0;
    E.porQuadro.push((dt, view, eng) => { try { eng = eng || (view && view._engine); if (!eng || !eng._group || !eng.THREE) return; const t = performance.now(); if (t - tl < 700) return; tl = t; let n = 0;
      const IC = window.IndiceCena372; (IC ? IC.comMarca(eng._group, 'odLuz280') : (() => { const l = []; eng._group.traverse((m) => { if (m.userData && m.userData.odLuz280) l.push(m); }); return l; })()).forEach((m) => { const L = m.userData && m.userData.odLuz280; if (!L || m.userData._pl) return; if (n++ >= 6) return;   /* [372ª] índice da cena */ const pl = new eng.THREE.PointLight(L.cor, L.int, L.dist, 2); pl.castShadow = false; m.add(pl); m.userData._pl = pl; });
    } catch (er) { /* ignora */ } }); })();
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 400); return; } if (I._soq280) return; I._soq280 = true;
    I.registrar({ id: 'soquete-280', prioridade: 27, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'soquete') return null;
      if (!o.lampada) return { rotulo: 'soquete vazio (pegue uma lâmpada e mire aqui)', executar: () => toast('💡 Pegue uma lâmpada (E nela) e, com ela na mão, mire este soquete e aperte E.') };
      if (mi.parte === 'lampada' && !o.ligado) return { rotulo: 'desrosquear a lâmpada', executar: () => { const l = o.lampada; CC.gravarObj(o, { lampada: null }); if (window.MaoItens) MaoItens.segurar(window.View3D, 'lampada', { modelo: l }, { desfazer: () => CC.gravarObj(o, { lampada: l }) }); } };
      return { rotulo: o.ligado ? 'apagar a lâmpada' : 'acender a lâmpada', executar: () => CC.gravarObj(o, { ligado: !o.ligado }) };
    } }); })();
  (function ganchoM() { const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(ganchoM, 400); return; } if (M._soq280) return; M._soq280 = true;
    M.registrarAlvos((view, tipo) => { if (tipo !== 'lampada') return []; const eng = view._engine, T = eng && eng.THREE, out = []; if (!T) return out;
      (view._map.objects || []).forEach((o) => { if (o.tipo !== 'soquete' || o.lampada) return; const root = eng._group.children.find((g) => g.userData && g.userData.objRef === o); if (!root) return; root.updateMatrixWorld(true);
        const yB = (o.modelo || 'pendente') === 'pendente' ? 0.01 : (o.modelo === 'teto' ? 0.004 : 0), w = root.localToWorld(new T.Vector3(0, yB - 0.03, 0));
        out.push({ w, q: root.getWorldQuaternion(new T.Quaternion()), inclina: Math.PI, dy: 0.02, rotulo: 'soquete', acao: 'Rosquear a lâmpada no soquete', encaixar: (d) => { CC.gravarObj(o, { lampada: d.modelo || 'a60_60w' }); toast('💡 Lâmpada rosqueada — E no soquete acende.'); } }); });
      return out; }); })();

  // ═════════════════════════════════════ PAPELARIA ═════════════════════════════════════
  function caneta(P, c, s) {
    const { K } = c, cor = s.cor || 0x1d4ed8, corpo = s.retratil ? K.plastico(0xe5e7eb, 0.35) : K.vidro(0xf2f6f8, 0.5), L = 0.145;
    P.sub(0, 0.0045, 0, { rz: Math.PI / 2 }, (Q) => {
      Q.cil(0.0042, 0.0042, L * 0.82, 0, 0, 0, corpo, { seg: s.retratil ? 16 : 6 });   /* cristal: corpo sextavado */
      Q.cil(0.0012, 0.0012, L * 0.8, 0, 0, 0, K.plastico(cor, 0.3), { seg: 6 });   /* carga com tinta */
      Q.cil(0.0042, 0.0012, 0.016, 0, -L * 0.41 - 0.008, 0, s.retratil ? K.plastico(0x111111, 0.4) : K.vidro(0xf2f6f8, 0.5), { seg: 12 }); Q.cil(0.0008, 0.0006, 0.004, 0, -L * 0.41 - 0.018, 0, K.metal(0xc8ccd0, 0.3), { seg: 8 });   /* ponteira e esfera de tungstênio */
      if (s.retratil) { Q.cil(0.0035, 0.0035, 0.012, 0, L * 0.41 + 0.006, 0, K.plastico(cor, 0.3), { seg: 12 }); Q.caixa(0.002, 0.045, 0.004, 0.0048, L * 0.28, 0, K.metal(0xc8ccd0, 0.25)); Q.cil(0.0046, 0.0046, 0.03, 0, -L * 0.3, 0, K.borracha(0x333333), { seg: 16 }); }
      else { Q.cil(0.0034, 0.0034, 0.008, 0, L * 0.41 + 0.004, 0, K.plastico(cor, 0.3), { seg: 12 }); Q.cil(0.0048, 0.0048, 0.05, 0, -L * 0.36, 0, K.plastico(cor, 0.3), { seg: 12 }); Q.caixa(0.0016, 0.035, 0.003, 0.0052, -L * 0.33, 0, K.plastico(cor, 0.3)); }   /* tampa com clipe */
    });
  }
  function lapis(P, c) {
    const { K, T } = c, L = 0.175, g = new T.CylinderGeometry(0.0037, 0.0037, L - 0.035, 6);
    P.sub(0, 0.0037, 0, { rz: Math.PI / 2 }, (Q) => { Q.add(g, K.plastico(0xf2b705, 0.4), 0, 0, 0); Q.cil(0.0036, 0.0009, 0.02, 0, -(L - 0.035) / 2 - 0.01, 0, K.madeira(0xe0b47a), { seg: 6 }); Q.cil(0.0009, 0.0001, 0.005, 0, -(L - 0.035) / 2 - 0.0225, 0, K.plastico(0x333333, 0.6), { seg: 8 });   /* madeira apontada e grafite */
      Q.cil(0.0039, 0.0039, 0.01, 0, (L - 0.035) / 2 + 0.005, 0, K.metal(0xc8ccd0, 0.3), { seg: 12 }); Q.cil(0.0036, 0.0036, 0.008, 0, (L - 0.035) / 2 + 0.014, 0, K.borracha(0xf28b9b), { seg: 12 }); });   /* virola e borracha */
  }
  function borracha(P, c, s) { const { K } = c; if (s.bicolor) { P.caixa(0.03, 0.009, 0.018, -0.015, 0.0045, 0, K.borracha(0xd32f2f), { r: 0.002 }); P.caixa(0.03, 0.009, 0.018, 0.015, 0.0045, 0, K.borracha(0x1d4ed8), { r: 0.002 }); return; } P.caixa(0.042, 0.011, 0.022, 0, 0.0055, 0, K.borracha(0xf6f6f2), { r: 0.002 }); P.caixa(0.026, 0.0112, 0.0222, 0.006, 0.0055, 0, CC.rotulo(K, 'borr', { fundo: '#1d4ed8', nome: 'MACIA', cor: '#fff', tam: 0.3, nomeY: 0.5, w: 128, h: 64 })); }
  function apontador(P, c, s) {
    const { K } = c;
    if (s.deposito) { P.caixa(0.035, 0.025, 0.06, 0, 0.0125, 0, K.vidro(0x60a5fa, 0.6), { r: 0.006 }); P.caixa(0.03, 0.022, 0.022, 0, 0.0135, 0.02, K.plastico(0x1d4ed8, 0.4), { r: 0.004 }); P.cil(0.005, 0.0045, 0.02, 0, 0.0135, 0.031, K.plastico(0x111111, 0.6), { rx: Math.PI / 2, seg: 12 }); P.caixa(0.016, 0.0005, 0.012, 0, 0.0251, 0.02, K.metal(0xd0d4d8, 0.2)); return; }
    P.caixa(0.025, 0.013, 0.016, 0, 0.0065, 0, K.metal(0xb8bec4, 0.3), { r: 0.0015 }); P.cil(0.0045, 0.0035, 0.025, 0, 0.0075, 0, K.plastico(0x111111, 0.6), { rz: Math.PI / 2, seg: 12 }); P.caixa(0.02, 0.0006, 0.009, 0, 0.0133, 0.0, K.metal(0xe5e7eb, 0.15)); P.cil(0.0018, 0.0018, 0.0016, 0, 0.0141, 0, K.metal(0x8a8a8a, 0.3), { seg: 8 });   /* lâmina e parafuso */
  }
  function regua(P, c, s) {
    const { K } = c, L = s.L, Wd = s.metal ? 0.025 : 0.035, e = s.metal ? 0.001 : 0.003;
    const tex = K.textura('regua_' + L + (s.metal ? 'm' : 't'), (g, w, h) => { g.fillStyle = s.metal ? '#c9ced3' : 'rgba(230,240,248,0.0)'; g.clearRect(0, 0, w, h); g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = 1; const mm = (L * 1000), px = w / (mm + 10); for (let i = 0; i <= mm; i++) { const x = (i + 5) * px, a = i % 10 === 0 ? 0.42 : i % 5 === 0 ? 0.3 : 0.18; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * a); g.stroke(); if (i % 10 === 0) { g.font = 'bold ' + Math.round(h * 0.2) + 'px Arial'; g.textAlign = 'center'; g.fillText(String(i / 10), x, h * 0.62); } } g.font = Math.round(h * 0.14) + 'px Arial'; g.textAlign = 'left'; g.fillText(s.metal ? 'AÇO INOX — cm' : 'ACRÍLICO — cm', 6, h * 0.9); }, 2048, 128, s.metal ? { roughness: 0.35, metalness: 0.7 } : { transparent: true, opacity: 0.85, roughness: 0.1 });
    if (!s.metal) P.caixa(L + 0.01, e, Wd, 0, e / 2, 0, K.vidro(0xdcecf5, 0.35));
    P.plano(L + 0.01, Wd, 0, e + 0.0003, 0, tex, { rx: -Math.PI / 2 });
    if (s.metal) P.caixa(L + 0.01, e, Wd, 0, e / 2, 0, K.metal(0xc9ced3, 0.25));
  }
  /** TESOURA articulada: as duas metades giram no pino (E abre/fecha). [377ª] mesmo desenho da tesoura de maquete: js/objetos/ferramentas-corte-377.js */
  function tesoura(P, c, s) { window.FerramentasCorte377.tesoura(P, c, s); }
  CC.reg('caneta', { rotulo: 'Caneta esferográfica', icone: '🖊️', cat: 'papelaria', mao: true, nomeMao: 'a caneta', modelos: {
    cristal_azul: { rotulo: 'Caneta cristal azul 1.0 mm (corpo sextavado, tampa)', w: 0.15, d: 0.012, h: 0.01, build: (P, c) => caneta(P, c, { cor: 0x1d4ed8 }) },
    cristal_preta: { rotulo: 'Caneta cristal preta', w: 0.15, d: 0.012, h: 0.01, build: (P, c) => caneta(P, c, { cor: 0x111111 }) },
    cristal_vermelha: { rotulo: 'Caneta cristal vermelha', w: 0.15, d: 0.012, h: 0.01, build: (P, c) => caneta(P, c, { cor: 0xc62828 }) },
    retratil: { rotulo: 'Caneta retrátil com clipe e grip', w: 0.15, d: 0.012, h: 0.012, build: (P, c) => caneta(P, c, { retratil: true, cor: 0x1d4ed8 }) },
  } });
  CC.reg('lapis', { rotulo: 'Lápis grafite nº 2 (sextavado, com borracha)', icone: '✏️', cat: 'papelaria', mao: true, nomeMao: 'o lápis', modelos: { hb: { rotulo: 'Lápis HB nº 2 — 17,5 cm', w: 0.175, d: 0.008, h: 0.008, build: lapis } } });
  CC.reg('borracha', { rotulo: 'Borracha escolar', icone: '🧽', cat: 'papelaria', mao: true, nomeMao: 'a borracha', modelos: {
    branca: { rotulo: 'Borracha branca macia (4,2 × 2,2 × 1,1 cm)', w: 0.042, d: 0.022, h: 0.011, build: (P, c) => borracha(P, c, {}) },
    bicolor: { rotulo: 'Borracha bicolor (lápis/caneta)', w: 0.06, d: 0.018, h: 0.009, build: (P, c) => borracha(P, c, { bicolor: true }) },
  } });
  CC.reg('apontador', { rotulo: 'Apontador', icone: '✏️', cat: 'papelaria', mao: true, nomeMao: 'o apontador', modelos: {
    metal: { rotulo: 'Apontador de metal (lâmina de aço)', w: 0.025, d: 0.016, h: 0.015, build: (P, c) => apontador(P, c, {}) },
    deposito: { rotulo: 'Apontador com depósito', w: 0.035, d: 0.065, h: 0.026, build: (P, c) => apontador(P, c, { deposito: true }) },
  } });
  CC.reg('regua', { rotulo: 'Régua (metal, acrílico transparente)', icone: '📏', cat: 'papelaria', mao: true, nomeMao: 'a régua', modelos: {
    metal_30: { rotulo: 'Régua de aço inox 30 cm', w: 0.31, d: 0.025, h: 0.002, build: (P, c) => regua(P, c, { L: 0.3, metal: true }) },
    acrilico_30: { rotulo: 'Régua de acrílico transparente 30 cm', w: 0.31, d: 0.035, h: 0.004, build: (P, c) => regua(P, c, { L: 0.3 }) },
    acrilico_15: { rotulo: 'Régua de acrílico transparente 15 cm', w: 0.16, d: 0.035, h: 0.004, build: (P, c) => regua(P, c, { L: 0.15 }) },
  } });
  CC.reg('tesoura', { rotulo: 'Tesoura (escolar, multiuso) — articulada', icone: '✂️', cat: 'papelaria', mao: true, nomeMao: 'a tesoura', modelos: {
    escolar: { rotulo: 'Tesoura escolar sem ponta 13 cm', info: 'E abre/fecha (lâmina gira no pino)', w: 0.13, d: 0.05, h: 0.012, build: (P, c) => tesoura(P, c, { L: 0.13, cor: 0x1d4ed8 }) },
    multiuso: { rotulo: 'Tesoura multiuso 21 cm (argola grande)', w: 0.21, d: 0.08, h: 0.012, build: (P, c) => tesoura(P, c, { L: 0.21, cor: 0x111111, multiuso: true }) },
  } });

  // ═════════════════════════════════════ FARMÁCIA E BANHEIRO ═════════════════════════════════════
  /** [377ª] alça soprada: tubo no plano z = 0 que segue os pontos [x, y], com seção oval constante (rz de meia largura, rx de meia espessura) e as duas
      pontas que se abrem aos poucos até entrar no corpo do frasco (sem emenda seca) */
  function alcaGeo(T, pts, rz, rx) {
    const N = 44, S = 16, cur = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal'), pos = [], idx = [], L = cur.getLength();
    for (let i = 0; i <= N; i++) {
      const p = cur.getPointAt(i / N), t = cur.getTangentAt(i / N), d = Math.min(i, N - i) / N * L, ab = 1 + 1.15 * Math.pow(Math.max(0, 1 - d / 0.03), 2);
      for (let j = 0; j < S; j++) { const a = j / S * TAU, u = Math.cos(a) * rx * ab, v = Math.sin(a) * rz * ab; pos.push(p.x - t.y * u, p.y + t.x * u, v); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c1 = a + S, d1 = b + S; idx.push(a, b, c1, b, d1, c1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function frasco(P, c, s) {
    const { K } = c, R = s.R, H = s.H, corpo = s.vidro ? K.vidro(s.cor || 0xf2f6f8, 0.4) : K.plastico(s.cor || 0xffffff, 0.35);
    const perf = s.perfil || [[R * 0.92, 0], [R, 0.006], [R, H * 0.78], [R * 0.6, H * 0.9], [s.gargalo || 0.014, H * 0.95], [s.gargalo || 0.014, H]];
    const xF = s.x || 0;   /* [377ª] frasco com alça: o corpo vai para um lado e o conjunto (corpo + alça) fica centrado */
    P.torno(perf, xF, 0, 0, corpo, { seg: 28, sx: s.sx || 1, sz: s.sz || 1 });
    if (s.rec) window.Liquido.desenhar(P, c, CC.perfilInterno(perf, 0.0015, 0.003).map(([r, y]) => [r * Math.min(s.sx || 1, s.sz || 1), y]), xF, 0, {});
    if (s.rot) P.cil(R * Math.max(s.sx || 1, s.sz || 1) * 1.003 + 0.0005, R * Math.max(s.sx || 1, s.sz || 1) * 1.003 + 0.0005, s.rotH || H * 0.45, xF, s.rotY || H * 0.38, 0, CC.rotulo(K, s.rot.k, Object.assign({ w: 512, h: 192, tam: 0.24, nomeY: 0.33, subY: 0.68, tamSub: 0.13 }, s.rot)), { seg: 28, aberto: true, sx: s.sx || 1, sz: s.sz || 1, ry: s.tampa === 'alca' ? Math.PI : 0 });
    const g = s.gargalo || 0.014;
    if (s.tampa === 'pump') { P.cil(g + 0.004, g + 0.004, 0.015, 0, H + 0.007, 0, K.plastico(0xffffff, 0.4), { seg: 16 }); P.cil(0.004, 0.004, 0.025, 0, H + 0.027, 0, K.plastico(0xffffff, 0.4), { seg: 10 }); P.caixa(0.016, 0.012, 0.04, 0, H + 0.045, 0.012, K.plastico(0xffffff, 0.4), { r: 0.004 }); }
    else if (s.tampa === 'spray') { P.cil(g + 0.002, g + 0.002, 0.012, 0, H + 0.006, 0, K.metal(0xc8a24a, 0.25), { seg: 16 }); P.cil(0.009, 0.009, 0.016, 0, H + 0.02, 0, K.plastico(0x111111, 0.4), { seg: 14 }); if (s.capa) P.cil(g + 0.006, g + 0.006, 0.035, 0, H + 0.02, 0, K.vidro(0xf2f2f2, 0.5), { seg: 16 }); }
    else if (s.tampa === 'alca') {
      /* [377ª] "remodele a alça dando um melhor acabamento. Deve ficar simétrico e com o formato adequado para que se possa pegar, além de as
         extremidades irem até a garrafa, sem ficarem parcialmente para fora" — causa: a alça era um tubo curvo posto a 1,1 cm do centro (z = −R·0,2),
         e as pontas paravam no ar antes do ombro. Agora ela fica no plano do meio do frasco, tem seção redonda constante e vão de 2,3 cm para os
         dedos; as duas pontas entram no corpo e um colar arredondado (como no plástico soprado) faz a emenda. */
      P.cil(g + 0.003, g + 0.003, 0.022, xF, H + 0.009, 0, K.plastico(s.corTampa || 0x1565c0, 0.4), { seg: 20 });
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; P.caixa(0.0012, 0.017, 0.0014, xF + Math.cos(a) * (g + 0.0031), H + 0.008, Math.sin(a) * (g + 0.0031), K.plastico(s.corTampa || 0x1565c0, 0.4), { ry: -a }); }
      P.torno([[g, 0], [g + 0.0055, 0.0006], [g + 0.0055, 0.0032], [g, 0.0038]], xF, H - 0.0065, 0, corpo, { seg: 24 });
      P.add(alcaGeo(c.T, [[xF + R * 0.5, H * 0.838], [xF + R * 0.86, H * 0.862], [xF + R * 1.22, H * 0.868], [xF + R * 1.5, H * 0.83], [xF + R * 1.585, H * 0.74], [xF + R * 1.56, H * 0.64], [xF + R * 1.42, H * 0.545], [xF + R * 1.16, H * 0.478], [xF + R * 0.86, H * 0.435]], 0.0082, 0.0062), corpo, 0, 0, 0, {});
    }
    else P.cil(g + 0.003, g + 0.003, 0.022, 0, H + 0.011, 0, K.plastico(s.corTampa || 0xffffff, 0.4), { seg: 16 });
  }
  const ROT = (k, faixa, nome, sub) => ({ k, fundo: '#ffffff', faixa, nome, sub, cor: faixa, corSub: '#fff', faixaY: 0.58, faixaH: 0.22 });
  CC.reg('farmacia', { rotulo: 'Farmácia (algodão, álcool 70%, gel, isopropílico)', icone: '💊', cat: 'saude', mao: true, nomeMao: 'o produto', modelos: {
    alcool70: { rotulo: 'Álcool etílico 70% — 1 L', info: 'Recipiente (despejar/derramar)', w: 0.09, d: 0.07, h: 0.24, build: (P, c) => frasco(P, c, { R: 0.045, H: 0.215, sz: 0.75, rec: true, corTampa: 0xc62828, rot: ROT('alc70', '#c62828', 'ÁLCOOL 70%', 'ANTISSÉPTICO · 1 L') }) },
    gel: { rotulo: 'Álcool em gel 70% — 500 mL (válvula pump)', w: 0.075, d: 0.05, h: 0.23, build: (P, c) => frasco(P, c, { R: 0.037, H: 0.16, sz: 0.65, tampa: 'pump', rot: ROT('gel', '#1565c0', 'ÁLCOOL GEL', '70% · 500 mL') }) },
    isopropilico: { rotulo: 'Álcool isopropílico 99,8% — 1 L', w: 0.09, d: 0.07, h: 0.24, build: (P, c) => frasco(P, c, { R: 0.045, H: 0.215, sz: 0.75, rec: true, corTampa: 0x1565c0, rot: ROT('iso', '#0f766e', 'ISOPROPÍLICO', '99,8% · LIMPEZA ELETRÔNICA · 1 L') }) },
    iso_spray: { rotulo: 'Álcool isopropílico spray — 120 mL', w: 0.04, d: 0.04, h: 0.16, build: (P, c) => frasco(P, c, { R: 0.02, H: 0.13, gargalo: 0.01, tampa: 'spray', rot: ROT('isos', '#0f766e', 'ISOPROPÍLICO', 'SPRAY · 120 mL') }) },
    algodao: { rotulo: 'Algodão hidrófilo em rolo — 50 g', w: 0.1, d: 0.06, h: 0.13, build: (P, c) => { const { K } = c; P.caixa(0.09, 0.12, 0.055, 0, 0.06, 0, K.vidro(0xeaf2f8, 0.45), { r: 0.012 }); P.caixa(0.08, 0.11, 0.045, 0, 0.06, 0, K.tecido(0xfdfdfd), { r: 0.02 }); P.plano(0.07, 0.05, 0, 0.07, 0.0278, CC.rotulo(K, 'alg', { fundo: '#1e88e5', nome: 'ALGODÃO', sub: 'HIDRÓFILO · 50 g', cor: '#fff', corSub: '#fff', subY: 0.72, w: 256, h: 180 })); } },
    algodao_bolas: { rotulo: 'Algodão em bolas — 95 g (pote)', w: 0.09, d: 0.09, h: 0.12, build: (P, c) => { const { K } = c; P.cil(0.045, 0.045, 0.1, 0, 0.05, 0, K.vidro(0xeaf2f8, 0.35), { seg: 24 }); for (let i = 0; i < 26; i++) P.esfera(0.012, Math.cos(i * 2.4) * 0.025 * ((i % 3) / 2), 0.012 + Math.floor(i / 7) * 0.02, Math.sin(i * 2.4) * 0.025 * ((i % 3) / 2), K.tecido(0xfdfdfd), { seg: 8, segV: 6 }); P.cil(0.047, 0.047, 0.015, 0, 0.107, 0, K.plastico(0x1e88e5, 0.4), { seg: 24 }); } },
  } });
  window.Liquido.registrar('farmacia', { cap: (m) => (m === 'iso_spray' ? 0.12 : m === 'gel' ? 0.5 : 1), tipoPadrao: 'alcool', nivelPadrao: 1 });
  /* álcool isopropílico já sai com o tipo certo */
  (function () { const d = OD.REG.farmacia, b = d.modelos.isopropilico.build; d.modelos.isopropilico.build = (P, c) => { if (c.obj && !c.obj.liquido) c.obj.liquido = { tipo: 'isopropilico', nivel: 1 }; b(P, c); }; })();

  function higiene(P, c, k) {
    const { K, T } = c;
    if (k === 'escova') { P.sub(0, 0.006, 0, {}, (Q) => { Q.caixa(0.15, 0.007, 0.012, 0.02, 0, 0, K.plastico(c.cor || 0x22a06b, 0.3), { r: 0.003, tinta: true }); Q.caixa(0.06, 0.009, 0.014, 0.04, 0, 0, K.borracha(0xffffff), { r: 0.004 }); Q.caixa(0.026, 0.005, 0.011, -0.065, 0.004, 0, K.plastico(c.cor || 0x22a06b, 0.3), { r: 0.002 }); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) Q.cil(0.0012, 0.0012, 0.011, -0.075 + i * 0.003, 0.012, -0.0035 + j * 0.0035, K.plastico(j === 1 ? 0x60a5fa : 0xffffff, 0.6), { seg: 4 }); }); return; }
    if (k === 'pasta') {   /* [378ª] bisnaga: redonda no bico e achatada na dobra (era um cilindro cortado, com o rótulo impresso na tampa de trás) */
      const nx = 9, na = 22, g = new T.PlaneGeometry(1, 1, nx, na), pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) { const t = pos.getX(i) + 0.5, q = pos.getY(i), a = q * Math.PI * 2, hb = 0.0007 + 0.0168 * Math.pow(t, 0.62), la = 0.027 - 0.0095 * t; pos.setXYZ(i, -0.066 + t * 0.121, hb + Math.cos(a) * hb, -Math.sin(a) * la); uv.setXY(i, t, q + 0.5); } g.computeVertexNormals();
      P.caixa(0.007, 0.0016, 0.054, -0.0685, 0.0008, 0, K.plastico(0xf4f4f4, 0.4)); P.cil(0.0175, 0.011, 0.009, 0.0593, 0.0175, 0, K.plastico(0xffffff, 0.35), { rz: Math.PI / 2, seg: 22 }); P.add(g, CC.rotulo(K, 'pasta', { fundo: '#ffffff', faixa: '#c62828', nome: 'SORRISO+', sub: 'CREME DENTAL · 90 g', cor: '#c62828', corSub: '#fff', subY: 0.72, w: 256, h: 256 }), 0, 0, 0); P.cil(0.0125, 0.0115, 0.018, 0.0725, 0.0175, 0, K.plastico(0xffffff, 0.3), { rz: Math.PI / 2, seg: 16 }); return; }
    if (k === 'caixa_pasta') { P.caixa(0.17, 0.04, 0.04, 0, 0.02, 0, CC.rotulo(K, 'cxpasta', { fundo: '#ffffff', faixa: '#c62828', nome: 'SORRISO+', sub: 'CREME DENTAL · 90 g', cor: '#c62828', corSub: '#fff', subY: 0.72, w: 512, h: 128 })); return; }
    if (k === 'perfume') { const vid = K.vidro(0xf4d38c, 0.45); P.caixa(0.07, 0.09, 0.035, 0, 0.045, 0, vid, { r: 0.008 }); P.caixa(0.06, 0.07, 0.025, 0, 0.042, 0, K.vidro(0xe9b84a, 0.6), { r: 0.006 }); P.cil(0.006, 0.006, 0.012, 0, 0.096, 0, K.metal(0xc8a24a, 0.25), { seg: 12 }); P.cil(0.009, 0.009, 0.012, 0, 0.106, 0, K.metal(0xc8a24a, 0.2), { seg: 14 }); P.caixa(0.04, 0.035, 0.035, 0, 0.13, 0, K.plastico(0x111111, 0.2), { r: 0.004 }); P.plano(0.04, 0.02, 0, 0.05, 0.0181, CC.rotulo(K, 'perf', { fundo: 'rgba(0,0,0,0)', nome: 'ÉTOILE', sub: 'EAU DE PARFUM 100 mL', cor: '#3b2a0a', corSub: '#3b2a0a', w: 256, h: 128, tam: 0.3, nomeY: 0.4, subY: 0.75, tamSub: 0.12 })); return; }
    if (k === 'sabonete') { P.caixa(0.09, 0.025, 0.055, 0, 0.0125, 0, K.plastico(0xf8e1ec, 0.25), { r: 0.012 }); return; }
    if (k === 'sabonete_cx') { P.caixa(0.095, 0.032, 0.06, 0, 0.016, 0, CC.rotulo(K, 'sabcx', { fundo: '#fde7f0', faixa: '#be185d', nome: 'FLOR DE LIS', sub: 'SABONETE · 90 g', cor: '#be185d', corSub: '#fff', subY: 0.72 }), { r: 0.003 }); return; }
    if (k === 'fio') { P.caixa(0.05, 0.016, 0.05, 0, 0.008, 0, K.plastico(0xffffff, 0.3), { r: 0.012 }); P.caixa(0.05, 0.0015, 0.05, 0, 0.0165, 0, CC.rotulo(K, 'fio', { fundo: '#e0f2fe', nome: 'FIO DENTAL', sub: '50 m · MENTA', cor: '#0369a1', corSub: '#0369a1', w: 128, h: 128 }), { r: 0.01 }); P.caixa(0.008, 0.004, 0.006, 0, 0.017, 0.022, K.metal(0xc8ccd0, 0.3)); return; }
    if (k === 'desentupidor') { P.torno([[0.0, 0.07], [0.012, 0.07], [0.04, 0.06], [0.065, 0.03], [0.07, 0.0], [0.064, 0.0], [0.058, 0.026], [0.035, 0.052], [0, 0.06]], 0, 0, 0, K.borracha(0xc62828), { seg: 28 }); P.cil(0.012, 0.012, 0.5, 0, 0.31, 0, K.madeira(0xb07a45), { seg: 12 }); return; }
  }
  CC.reg('higiene', { rotulo: 'Higiene pessoal (escova, pasta, perfume, sabonete, fio-dental)', icone: '🪥', cat: 'saude', mao: true, nomeMao: 'o item de higiene', modelos: {
    escova: { rotulo: 'Escova de dentes (cerdas macias)', w: 0.19, d: 0.016, h: 0.022, build: (P, c) => higiene(P, c, 'escova') },
    pasta: { rotulo: 'Creme dental — tubo 90 g', w: 0.17, d: 0.04, h: 0.036, build: (P, c) => higiene(P, c, 'pasta') },
    caixa_pasta: { rotulo: 'Creme dental na caixa', w: 0.17, d: 0.04, h: 0.04, build: (P, c) => higiene(P, c, 'caixa_pasta') },
    perfume: { rotulo: 'Perfume 100 mL (frasco de vidro, válvula spray)', w: 0.07, d: 0.035, h: 0.15, build: (P, c) => higiene(P, c, 'perfume') },
    sabonete: { rotulo: 'Sabonete em barra 90 g', w: 0.09, d: 0.055, h: 0.025, build: (P, c) => higiene(P, c, 'sabonete') },
    sabonete_cx: { rotulo: 'Sabonete na embalagem 90 g', w: 0.095, d: 0.06, h: 0.032, build: (P, c) => higiene(P, c, 'sabonete_cx') },
    fio: { rotulo: 'Fio-dental 50 m (estojo)', w: 0.05, d: 0.05, h: 0.018, build: (P, c) => higiene(P, c, 'fio') },
  } });
  CC.reg('desentupidor', { rotulo: 'Desentupidor de pia/vaso (ventosa)', icone: '🪠', cat: 'saude', mao: true, nomeMao: 'o desentupidor', modelos: { vaso: { rotulo: 'Desentupidor de vaso — ventosa Ø 14 cm, cabo 50 cm', w: 0.14, d: 0.14, h: 0.56, build: (P, c) => higiene(P, c, 'desentupidor') } } });
  CC.reg('agua-sanitaria', { rotulo: 'Água sanitária 2 L (frasco com alça)', icone: '🧴', cat: 'saude', mao: true, nomeMao: 'a água sanitária', modelos: {
    l2: { rotulo: 'Água sanitária 2 L', info: 'Recipiente (despejar/derramar)', w: 0.14, d: 0.09, h: 0.3, build: (P, c) => frasco(P, c, { R: 0.055, H: 0.27, sz: 0.75, x: -0.0145, rotH: 0.085, rotY: 0.062, rec: true, tampa: 'alca', cor: 0xf4f4f4, corTampa: 0x1565c0, rot: ROT('agsan', '#1565c0', 'CLARIN', 'ÁGUA SANITÁRIA · 2 L') }) },
    l1: { rotulo: 'Água sanitária 1 L', w: 0.1, d: 0.07, h: 0.25, build: (P, c) => frasco(P, c, { R: 0.045, H: 0.22, sz: 0.75, rec: true, cor: 0xf4f4f4, corTampa: 0x1565c0, rot: ROT('agsan1', '#1565c0', 'CLARIN', 'ÁGUA SANITÁRIA · 1 L') }) },
  } });
  window.Liquido.registrar('agua-sanitaria', { cap: (m) => (m === 'l1' ? 1 : 2), tipoPadrao: 'agua_sanitaria', nivelPadrao: 1 });
  /** [316ª] "Ao abrir a tampa do cesto de roupas, a parte oca deve aparecer. Atualmente fica sem parte oca": a parede era uma superfície só
   *  (torno de um lado), que some vista por dentro. Agora o perfil é fechado — sobe por fora, faz a borda e desce por dentro com a espessura esp —
   *  e o torno gera as duas faces (externa e interna). */
  function paredeOca316(perfil, esp) {
    const fora = perfil.map((p) => [p[0], p[1]]), dentro = perfil.slice().reverse().map((p, i, arr) => [Math.max(0.001, p[0] - esp), i === arr.length - 1 ? Math.max(p[1], 0.006) : p[1]]);
    return fora.concat(dentro).concat([[fora[0][0], fora[0][1]]]);
  }
  window.ParedeOca316 = paredeOca316;
  function cesto(P, c, s) {
    const { K } = c, R = s.R, H = s.H;
    if (s.vime) { const v = K.textura('vime', (g, w, h) => { g.fillStyle = '#b8894a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a2a'; g.lineWidth = 2; for (let y = 0; y < h; y += 8) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + ((x / 8) % 2 ? 3 : -3)); g.stroke(); } for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(80,50,20,.4)'; g.fillRect(x, 0, 3, h); } }, 128, 128, { roughness: 0.9 }); P.torno(paredeOca316([[R * 0.85, 0], [R, H * 0.1], [R * 1.05, H]], 0.008), 0, 0, 0, v, { seg: 28 }); P.cil(R * 0.85 - 0.004, R * 0.85 - 0.004, 0.01, 0, 0.005, 0, v, { seg: 28 }); P.toro(R * 1.05, 0.012, 0, H, 0, K.madeira(0x9a6a3a), { rx: Math.PI / 2, seg: 28 }); }
    else { const v = K.textura('cesto_vaz', (g, w, h) => { g.fillStyle = '#e2e8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#334155'; for (let y = 10; y < h - 10; y += 16) for (let x = 4; x < w; x += 12) { g.beginPath(); g.ellipse(x + (y % 32 ? 6 : 0), y, 3, 6, 0, 0, 7); g.fill(); } }, 128, 128, { roughness: 0.6 }); P.torno(paredeOca316([[R * 0.85, 0], [R, H]], 0.004), 0, 0, 0, v, { seg: 24 }); P.cil(R * 0.85, R * 0.85, 0.006, 0, 0.003, 0, K.plastico(0xe2e8f0, 0.5), { seg: 24 }); P.toro(R, 0.008, 0, H, 0, K.plastico(0xe2e8f0, 0.5), { rx: Math.PI / 2, seg: 24 }); }
    P.sub(0, H + 0.008, -R, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.8, rotulos: ['abrir a tampa do cesto', 'fechar a tampa do cesto'] } }, (Q) => { Q.cil(R * 1.04, R * 1.04, 0.012, 0, 0.006, R, s.vime ? K.madeira(0x9a6a3a) : K.plastico(0xe2e8f0, 0.5), { seg: 24 }); Q.cil(0.02, 0.02, 0.012, 0, 0.018, R, K.plastico(0x334155, 0.5), { seg: 12 }); });
  }
  CC.reg('cesto-roupas', { rotulo: 'Cesto de roupas (com tampa)', icone: '🧺', cat: 'saude', semEmpilhar: true, modelos: {
    plastico: { rotulo: 'Cesto de roupas plástico vazado 60 L (Ø 40 × 55 cm)', info: 'Tampa abre (E); roupas podem ser guardadas dentro.', w: 0.42, d: 0.42, h: 0.58, build: (P, c) => cesto(P, c, { R: 0.2, H: 0.55 }) },
    vime: { rotulo: 'Cesto de roupas de vime (Ø 42 × 50 cm)', w: 0.46, d: 0.46, h: 0.53, build: (P, c) => cesto(P, c, { R: 0.21, H: 0.5, vime: true }) },
  } });

  window.EletricaPapelariaSaude = { plugue, tomada, extensao, filtroLinha, lampada, soquete, caneta, lapis, borracha, apontador, regua, tesoura, frasco, higiene, cesto, BULBOS };
})();
