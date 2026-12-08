/* =====================================================================================================================
 * js/pc/pc-conexoes-sata.js — CONECTORES SATA DE VERDADE (receptáculo no disco/drive e plugue no cabo) — window.PCSata
 *
 * [299ª rodada, 28/10/2026] Pedido (verbatim): "Há z-fighting na lateral do driver de CD/DVD. Detalhe mais os encaixes e sistemática dos cabos
 * e interior dos componentes (HD, Driver de CD/DVD)." e "Detalhe mais os conectores e conexões do pc, espelho e recorte."
 *
 * Antes, os conectores SATA dos discos/drives eram dois blocos pretos e os cabos terminavam num bloco solto perto deles. Agora:
 *   • RECEPTÁCULO (no disco, no SSD e no drive de CD/DVD): moldura (trilhos de cima e de baixo, paredes das pontas e fundo), a LÍNGUA de
 *     plástico em "L" (a perna do L é a chave que impede encaixar invertido) e os contatos dourados, um a um — 7 no de dados, 15 no de
 *     energia, passo de 1,27 mm (SATA 3.x). A face de encaixe olha para −z (traseira do disco); o corpo entra +z.
 *   • PLUGUE (no cabo): corpo com a boca em "L" espelhada, a trava metálica do plugue de dados (a lingueta que prende no receptáculo) e,
 *     no de energia, os 5 fios saindo por trás (amarelo 12 V, preto GND, vermelho 5 V, preto GND, laranja 3,3 V). A face de encaixe olha
 *     para +z; o corpo e a saída do cabo vão para −z.
 *   • posição exata: cada receptáculo leva userData.sataRecep = 'dados' | 'energia' — o PC acha onde ele está (já montado na baia) e encaixa
 *     o plugue ali, com o último trecho do cabo reto, entrando pela traseira (js/pc/pc-3d.js e js/pc/pc-gabinete-galvanizado.js).
 * Medidas: receptáculo de dados 10,4 × 4,3 mm, de energia 21,6 × 4,3 mm; plugue de dados 12,0 × 6,0 × 9 mm, de energia 23,4 × 6,0 × 11 mm.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MED = {
    dados: { W: 0.0104, H: 0.0043, n: 7, pW: 0.012, pH: 0.006, pD: 0.009 },
    energia: { W: 0.0216, H: 0.0043, n: 15, pW: 0.0234, pH: 0.006, pD: 0.011 },
  };
  const PASSO = 0.00127;
  const _mats = new Map();
  function mat(T, cor, opc) {
    const k = cor + '|' + JSON.stringify(opc || {}); let m = _mats.get(k); if (m && m._T === T) return m;
    m = new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.6, metalness: 0.05 }, opc || {})); m.userData.odCompartilhado = true; m._T = T; _mats.set(k, m); return m;
  }
  const cx = (T, w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

  /** Receptáculo do disco/drive. tipo 'dados' | 'energia'; opc.cor (plástico). Face de encaixe em z = 0 olhando para −z. */
  function receptaculo(T, tipo, opc) {
    opc = opc || {}; const M = MED[tipo] || MED.dados, g = new T.Group(), pl = mat(T, opc.cor != null ? opc.cor : 0x141416), ouro = mat(T, 0xd4af37, { metalness: 0.85, roughness: 0.25 });
    const prof = 0.0052, W = M.W, H = M.H;
    g.add(cx(T, W, 0.0006, prof, 0, H / 2 - 0.0003, prof / 2, pl));        /* trilho de cima */
    g.add(cx(T, W, 0.0006, prof, 0, -H / 2 + 0.0003, prof / 2, pl));       /* trilho de baixo */
    [-1, 1].forEach((s) => g.add(cx(T, 0.0007, H, prof, s * (W / 2 - 0.00035), 0, prof / 2, pl)));   /* paredes das pontas */
    g.add(cx(T, W, H, 0.0008, 0, 0, prof - 0.0004, pl));                   /* fundo */
    /* língua em L: a parte longa (com os contatos por baixo) e a perna do L na ponta esquerda (a chave) */
    const lw = W - 0.0026, ly = 0.0004; g.add(cx(T, lw, 0.0011, prof - 0.001, 0.0003, ly, (prof - 0.001) / 2 + 0.0003, pl));
    g.add(cx(T, 0.0011, H * 0.62, prof - 0.001, -W / 2 + 0.0013, ly - H * 0.2, (prof - 0.001) / 2 + 0.0003, pl));
    const n = M.n, x0 = 0.0003 - (n - 1) * PASSO / 2;
    for (let i = 0; i < n; i++) { const pre = tipo === 'dados' ? (i === 0 || i === 3 || i === 6) : (i % 5 === 3);   /* terra/pré-carga: contatos mais longos (encostam primeiro) */
      g.add(cx(T, 0.00062, 0.00012, pre ? 0.0042 : 0.0036, x0 + i * PASSO, ly - 0.00061, 0.0003 + (pre ? 0.0021 : 0.0024), ouro)); }
    g.userData.sataRecep = tipo; g.name = 'sata-' + tipo;
    return g;
  }

  /** Plugue do cabo. Face de encaixe em z = 0 olhando para +z; corpo para −z. opc: { cor, fios (bool, energia), trava (bool, dados) }.
   *  Devolve o grupo; g.userData.saida = [x, y, z] de onde o cabo sai (atrás). */
  function plugue(T, tipo, opc) {
    opc = opc || {}; const M = MED[tipo] || MED.dados, g = new T.Group(), cor = opc.cor != null ? opc.cor : (tipo === 'dados' ? 0x1b1b1d : 0x111113);
    const pl = mat(T, cor), boca = mat(T, 0x040405), aco = mat(T, 0xc9ced4, { metalness: 0.85, roughness: 0.3 });
    const W = M.pW, H = M.pH, D = M.pD;
    /* corpo com a boca em L (a boca é a cavidade onde entra a língua do receptáculo: escura e levemente funda) */
    g.add(cx(T, W, H, D - 0.0012, 0, 0, -(D - 0.0012) / 2 - 0.0012, pl));
    g.add(cx(T, W, 0.0009, 0.0012, 0, H / 2 - 0.00045, -0.0006, pl)); g.add(cx(T, W, 0.0009, 0.0012, 0, -H / 2 + 0.00045, -0.0006, pl));
    [-1, 1].forEach((s) => g.add(cx(T, 0.0008, H, 0.0012, s * (W / 2 - 0.0004), 0, -0.0006, pl)));
    g.add(cx(T, W - 0.0016, H - 0.0018, 0.0002, 0, 0, -0.0011, boca));
    g.add(cx(T, 0.0013, H * 0.5, 0.0012, -W / 2 + 0.0015 + 0.0008, -H * 0.12, -0.0006, pl));   /* o "L" espelhado da chave */
    /* nervuras de pegar (3 frisos de cada lado) */
    for (let i = 0; i < 3; i++) [-1, 1].forEach((s) => g.add(cx(T, W * 0.86, 0.0003, 0.0006, 0, s * (H / 2 + 0.00015), -D + 0.002 + i * 0.0018, pl)));
    if (tipo === 'dados' && opc.trava !== false) {   /* trava metálica: lâmina por cima com o dente que prende no receptáculo */
      g.add(cx(T, 0.0045, 0.00035, D * 0.72, 0, H / 2 + 0.0002, -D * 0.42, aco));
      g.add(cx(T, 0.0045, 0.0009, 0.0007, 0, H / 2 - 0.0001, -0.0005, aco));
      g.add(cx(T, 0.0045, 0.0007, 0.0012, 0, H / 2 + 0.0005, -D * 0.82, aco));   /* aba de apertar */
    }
    if (tipo === 'energia' && opc.fios !== false) {   /* 5 fios 18 AWG saindo por trás */
      const cores = [0xf2c200, 0x111111, 0xd61f1f, 0x111111, 0xf28c00];
      cores.forEach((c, i) => { const f = new T.Mesh(new T.CylinderGeometry(0.00105, 0.00105, 0.008, 8), mat(T, c, { roughness: 0.75 })); f.rotation.x = Math.PI / 2; f.position.set(-0.0084 + i * 0.0042, 0, -D - 0.004); g.add(f); });
    }
    g.userData.saida = [0, 0, -D - (tipo === 'energia' ? 0.008 : 0.0005)]; g.userData.sataPlugue = tipo; g.name = 'plugue-sata-' + tipo;
    return g;
  }

  /** Onde está (no espaço do grupo `raiz`) o receptáculo `tipo` dentro de `peca` (a malha do disco/drive já montada na baia). */
  function posicaoEm(T, raiz, peca, tipo) {
    if (!peca || !raiz) return null; let r = null; peca.traverse((n) => { if (!r && n.userData && n.userData.sataRecep === tipo) r = n; }); if (!r) return null;
    raiz.updateMatrixWorld(true); const v = r.getWorldPosition(new T.Vector3()); raiz.worldToLocal(v); return [v.x, v.y, v.z];
  }

  window.PCSata = { MED, receptaculo, plugue, posicaoEm };
})();
