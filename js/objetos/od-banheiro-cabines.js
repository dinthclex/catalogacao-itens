/* =====================================================================================================================
 * js/objetos/od-banheiro-cabines.js — [339ª] PEÇAS QUE FALTAVAM PARA OS BANHEIROS DO EDITOR DE PRÉDIOS (window.BanheiroCabines339):
 *   'cabine-sanitaria'  cabine de vaso / cabine PCD / box de chuveiro (divisórias de laminado TS com porta, box de vidro de correr, cortina)
 *   'banco-vestiario'   banco de espera / de vestiário (encostado na parede ou central, com ou sem cabideiro)
 *   'placa-sanitario'   placa de sinalização do banheiro (feminino, masculino, unissex, PCD, vestiários, chuveiros) — na porta ou na parede
 *
 * Pedido (verbatim, 339ª): "Sobre os banheiros, deve ter vários tipos de configurações e todo o sistema de água e esgoto deve poder ser
 * controlável. Deve ser possível definir se é banheiro feminino o masculino, com pequeno cartaz na parede do lado da entrada ou na porta. Deve
 * ser possível definir se vai ter box com chuveiro em vez de vaso sanitário naquela parte, se vai ter armários e bancos (centrais ou encostados
 * na parede) para que as pessoas aguardem."
 *
 * MEDIDAS DE MERCADO (fontes no relatório da rodada):
 *   • Divisória sanitária de laminado estrutural TS de 10 mm (desenhada com 25 mm, a espessura das de painel duplo), altura 1,80 m com 15 cm de
 *     vão livre embaixo (topo a 1,95 m), pés e ferragens de inox, travessa superior tubular; cabine comum 0,90 × 1,50 m, porta de 0,60 m
 *     abrindo para dentro; cabine acessível (NBR 9050) 1,60 × 1,70 m com porta de 0,90 m abrindo para fora e barra de apoio.
 *   • Box de chuveiro: 0,90 × 1,00 m (TS ou cortina), box de vidro temperado de 8 mm com porta de correr; soleira de granito de 3 cm.
 *   • Banco de vestiário: assento de ripas de madeira 1,50 × 0,35–0,40 m a 45 cm do chão, pés de tubo de aço; o central com cabideiro tem 1,80 m.
 *   • Placa de sinalização 15 × 20 cm (alumínio/acrílico), pictograma + texto, a 1,50–1,60 m do chão (NBR 9050: ao lado da porta, do lado da
 *     maçaneta, entre 1,40 e 1,60 m; na porta, no meio da folha).
 * Convenção do ObjDet: frente local = +z, costas em z = −D/2 (na parede), base em y = 0, eixo x = largura. JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar } = OD;
  function reg(tipo, rotulo, cat, cor, icone, def) {
    registrar(tipo, Object.assign({ rotulo }, def));
    const d = OD.REG[tipo], m0 = d.modelos[d.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo, categoria: cat, especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: cor }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, d);
  }

  // ─────────────────────────── CABINE SANITÁRIA / BOX DE CHUVEIRO ───────────────────────────
  /* obj.cabine339 = { esq: true|false (painel do lado esquerdo — cabines vizinhas dividem o painel), dir: true|false, abre: 'esquerda'|'direita' } */
  const CORES_TS = { azul: 0x2d5fa8, cinza: 0x8a9099, branco: 0xeceeef, verde: 0x2f7d5b, grafite: 0x3a3f46 };
  function cabine(P, c, s) {
    const { K, W, H, D, obj } = c, cb = Object.assign({ esq: true, dir: true, abre: 'direita' }, (obj && obj.cabine339) || {});
    const corTS = (obj && typeof obj.cor === 'string' && /^#/.test(obj.cor)) ? obj.cor : (CORES_TS[s.cor] || CORES_TS.azul);
    const ts = K.plastico(corTS, 0.35), inox = K.metal(0xc9ced6, 0.25), e = 0.025, folga = s.vidro ? 0.0 : 0.15, topo = Math.min(H, 1.95), hp = topo - folga;
    const zF = D / 2 - e / 2;   /* frente */
    if (s.soleira) P.caixa(W, 0.03, D, 0, 0.015, 0, K.plastico(0x3a3d40, 0.3));   /* soleira/piso de granito do box */
    if (s.vidro) {
      const vid = K.vidro(0xd8eef5, 0.22);
      [[-1, cb.esq], [1, cb.dir]].forEach(([sd, on]) => { if (on) { P.caixa(0.008, hp, D - 0.02, sd * (W / 2 - 0.004), folga + hp / 2 + 0.03, 0, vid); P.caixa(0.02, hp, 0.02, sd * (W / 2 - 0.01), folga + hp / 2 + 0.03, zF, inox); } });
      P.caixa(W / 2, hp - 0.02, 0.008, -W / 4, 0.03 + hp / 2, zF - 0.012, vid);   /* folha fixa */
      P.sub(0, 0, 0, { movel: { chave: 'porta:0', tipo: 'gaveta', curso: [-W / 2 + 0.04, 0, 0], rotulos: ['abrir o box', 'fechar o box'] } }, (Q) => { Q.caixa(W / 2, hp - 0.02, 0.008, W / 4, 0.03 + hp / 2, zF + 0.004, vid); Q.caixa(0.02, 0.3, 0.03, 0.04, 1.05, zF + 0.025, inox); });
      P.caixa(W, 0.03, 0.04, 0, topo + 0.015, zF, inox);   /* trilho de cima */
      return;
    }
    if (s.cortina) {
      P.cilDeitado(0.0125, W, 'x', 0, topo, zF, inox);   /* varão */
      const pano = K.plastico(s.corCortina || 0xdfe7ec, 0.8), n = 9;
      P.sub(0, 0, 0, { movel: { chave: 'porta:0', tipo: 'gaveta', curso: [-W * 0.55, 0, 0], rotulos: ['abrir a cortina', 'fechar a cortina'] } }, (Q) => { for (let i = 0; i < n; i++) Q.caixa(W / n * 0.98, topo - 0.32, 0.006, -W / 2 + (i + 0.5) * W / n, 0.3 + (topo - 0.32) / 2, zF + (i % 2 ? 0.02 : -0.02), pano, { ry: (i % 2 ? 0.35 : -0.35) }); });
      [[-1, cb.esq], [1, cb.dir]].forEach(([sd, on]) => { if (on) P.caixa(e, hp, D, sd * (W / 2 - e / 2), folga + hp / 2, 0, ts); });
      return;
    }
    /* laminado TS: laterais (com pés de inox), frente com pilastras e porta, travessa tubular por cima */
    [[-1, cb.esq], [1, cb.dir]].forEach(([sd, on]) => {
      if (!on) return; const x = sd * (W / 2 - e / 2);
      P.caixa(e, hp, D - 0.03, x, folga + hp / 2, -0.015, ts, { r: 0.004 });
      P.cil(0.012, 0.016, folga, x, folga / 2, zF - 0.02, inox, { seg: 12 });
    });
    const pil = s.pcd ? 0.35 : Math.max(0.1, (W - (s.porta || 0.6)) / 2), lp = W - 2 * pil;
    [-1, 1].forEach((sd) => P.caixa(pil, hp, e, sd * (W / 2 - pil / 2), folga + hp / 2, zF, ts, { r: 0.003 }));
    [-1, 1].forEach((sd) => P.cil(0.012, 0.016, folga, sd * (W / 2 - pil / 2), folga / 2, zF, inox, { seg: 12 }));
    P.cilDeitado(0.0125, W, 'x', 0, topo + 0.0125, zF, inox);
    const dir = cb.abre !== 'esquerda', hx = dir ? -lp / 2 : lp / 2, ang = (s.pcd ? 1 : -1) * (dir ? 1 : -1) * 95 * Math.PI / 180;   /* comum abre para dentro; PCD abre para fora */
    P.sub(hx, 0, zF, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'y', angulo: ang, rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (Q) => {
      const cx = -hx;
      Q.caixa(lp - 0.006, hp - 0.02, e, cx, folga + hp / 2, 0, ts, { r: 0.003 });
      Q.caixa(0.06, 0.03, 0.012, cx + (dir ? 1 : -1) * (lp / 2 - 0.06), 1.0, e / 2 + 0.006, inox, { r: 0.003 });   /* tarjeta livre/ocupado */
      Q.caixa(0.03, 0.012, 0.006, cx + (dir ? 1 : -1) * (lp / 2 - 0.06), 1.0, e / 2 + 0.013, K.led(0x22c55e));
      [0.3, hp - 0.25].forEach((y) => Q.caixa(0.02, 0.12, e + 0.01, cx - (dir ? 1 : -1) * (lp / 2 - 0.012), folga + y, 0, inox));   /* dobradiças */
    });
    if (s.pcd) { const ba = K.metal(0xc9ced6, 0.25); const ex = cb.lateral === 'esquerda' ? 1 : -1, xb = ex * (W / 2 - e); P.cilDeitado(0.016, 0.8, 'z', xb - ex * 0.05, 0.75, -D / 2 + 0.55, ba); [0.17, 0.93].forEach((dz) => { P.cilDeitado(0.035, 0.008, 'x', xb - ex * 0.004, 0.75, -D / 2 + dz, ba); P.cilDeitado(0.0155, 0.05, 'x', xb - ex * 0.025, 0.75, -D / 2 + dz, ba, { seg: 12 }); }); }   /* [378ª] a barra de apoio fica no painel lateral (na parede do fundo, que não é da cabine, ela ficava no ar) */
  }
  reg('cabine-sanitaria', 'Cabine sanitária / box de chuveiro (divisórias TS, vidro ou cortina)', 'copa', 0x2d5fa8, '<path d="M4 3h16v18H4z"/><path d="M12 3v18"/><circle cx="15" cy="12" r="1"/>', { padrao: 'ts_vaso', modelos: {
    ts_vaso: { rotulo: 'Cabine de vaso — divisória TS 0,90 × 1,50 × 1,95 m, porta de 0,60 m', info: 'Laminado estrutural TS, pés e ferragens de inox, tarjeta livre/ocupado', w: 0.9, d: 1.5, h: 1.95, build: (P, c) => cabine(P, c, { porta: 0.6 }) },
    ts_pcd: { rotulo: 'Cabine acessível (PCD) — 1,60 × 1,70 m, porta de 0,90 m abrindo para fora, barra de apoio', info: 'NBR 9050', w: 1.6, d: 1.7, h: 1.95, build: (P, c) => cabine(P, c, { porta: 0.9, pcd: true }) },
    ts_chuveiro: { rotulo: 'Box de chuveiro — divisória TS 0,90 × 1,00 m com porta e soleira', w: 0.9, d: 1.0, h: 1.95, build: (P, c) => cabine(P, c, { porta: 0.6, soleira: true }) },
    vidro_correr: { rotulo: 'Box de chuveiro — vidro temperado 8 mm com porta de correr, 0,90 × 0,90 m', w: 0.9, d: 0.9, h: 1.95, build: (P, c) => cabine(P, c, { vidro: true, soleira: true }) },
    cortina: { rotulo: 'Box de chuveiro — cortina de vinil com varão, 0,90 × 1,00 m', w: 0.9, d: 1.0, h: 1.95, build: (P, c) => cabine(P, c, { cortina: true, soleira: true }) },
  } });

  // ─────────────────────────── BANCO DE ESPERA / VESTIÁRIO ───────────────────────────
  function banco(P, c, s) {
    const { K, W, D, cor } = c, mad = K.madeira(cor || 0xb8875a), aco = K.pintado(0x2f3338), hA = 0.45, nR = Math.max(3, Math.round(D / 0.09));
    const prof = s.cabideiro && s.central ? D * 0.6 : D;
    for (let i = 0; i < nR; i++) P.caixa(W, 0.025, prof / nR * 0.8, 0, hA - 0.0125, -prof / 2 + (i + 0.5) * prof / nR, mad, { r: 0.004 });   /* ripas */
    const nP = W > 1.6 ? 3 : 2;
    for (let i = 0; i < nP; i++) {
      const x = -W / 2 + 0.1 + i * (W - 0.2) / (nP - 1);
      [-1, 1].forEach((sd) => P.caixa(0.03, hA - 0.025, 0.03, x, (hA - 0.025) / 2, sd * (prof / 2 - 0.04), aco));
      P.caixa(0.03, 0.03, prof - 0.04, x, hA - 0.04, 0, aco); P.caixa(0.03, 0.02, prof - 0.04, x, 0.06, 0, aco);
    }
    if (s.cabideiro) {
      const hT = 1.8, inox = K.metal(0xc9ced6, 0.25);
      if (s.central) {   /* tubos verticais no meio, travessa com ganchos dos dois lados e prateleira de sapatos embaixo */
        [-W / 2 + 0.1, W / 2 - 0.1].forEach((x) => P.caixa(0.04, hT - hA, 0.04, x, hA + (hT - hA) / 2, 0, aco));
        P.caixa(W - 0.16, 0.04, 0.04, 0, hT - 0.02, 0, aco); P.caixa(W - 0.16, 0.12, 0.02, 0, 1.55, 0, mad);
        for (let i = 0; i < 6; i++) [-1, 1].forEach((sd) => P.tubo([[-W / 2 + 0.2 + i * (W - 0.4) / 5, 1.6, 0], [-W / 2 + 0.2 + i * (W - 0.4) / 5, 1.6, sd * 0.08], [-W / 2 + 0.2 + i * (W - 0.4) / 5, 1.65, sd * 0.1]], 0.005, inox, { curvo: true }));
        P.caixa(W - 0.2, 0.02, D, 0, 0.12, 0, aco);   /* sapateira */
      } else {   /* painel de madeira na parede com ganchos */
        P.caixa(W, hT - hA - 0.15, 0.02, 0, hA + 0.15 + (hT - hA - 0.15) / 2, -D / 2 + 0.01, mad);
        for (let i = 0; i < 6; i++) P.tubo([[-W / 2 + 0.15 + i * (W - 0.3) / 5, 1.55, -D / 2 + 0.02], [-W / 2 + 0.15 + i * (W - 0.3) / 5, 1.55, -D / 2 + 0.1], [-W / 2 + 0.15 + i * (W - 0.3) / 5, 1.6, -D / 2 + 0.12]], 0.005, inox, { curvo: true });
      }
    }
  }
  reg('banco-vestiario', 'Banco de espera / de vestiário (ripas de madeira, pés de aço)', 'mobiliario', 0xb8875a, '<path d="M3 11h18v3H3z"/><path d="M5 14v5M19 14v5"/>', { padrao: 'parede', modelos: {
    parede: { rotulo: 'Banco encostado na parede — 1,50 × 0,35 m, assento a 45 cm', w: 1.5, d: 0.35, h: 0.45, build: (P, c) => banco(P, c, {}) },
    parede_cabideiro: { rotulo: 'Banco de parede com painel de cabides — 1,50 × 0,40 × 1,80 m', w: 1.5, d: 0.4, h: 1.8, build: (P, c) => banco(P, c, { cabideiro: true }) },
    central: { rotulo: 'Banco central (dos dois lados) — 1,50 × 0,40 m', w: 1.5, d: 0.4, h: 0.45, build: (P, c) => banco(P, c, {}) },
    central_cabideiro: { rotulo: 'Banco central com cabideiro e sapateira — 1,50 × 0,60 × 1,80 m', w: 1.5, d: 0.6, h: 1.8, build: (P, c) => banco(P, c, { cabideiro: true, central: true }) },
  } });

  // ─────────────────────────── PLACA DE SINALIZAÇÃO DO BANHEIRO ───────────────────────────
  const PLACAS = {
    feminino: { txt: 'FEMININO', bg: '#c2185b', fig: ['f'] }, masculino: { txt: 'MASCULINO', bg: '#1565c0', fig: ['m'] }, unissex: { txt: 'SANITÁRIO', bg: '#455a64', fig: ['m', 'f'] },
    pcd: { txt: 'ACESSÍVEL', bg: '#1565c0', fig: ['pcd'] }, vestiario_f: { txt: 'VESTIÁRIO FEMININO', bg: '#ad1457', fig: ['f', 'chuv'] }, vestiario_m: { txt: 'VESTIÁRIO MASCULINO', bg: '#0d47a1', fig: ['m', 'chuv'] }, chuveiros: { txt: 'CHUVEIROS', bg: '#00838f', fig: ['chuv'] },
  };
  /** pictogramas simples (boneco de saia / de calça, cadeira de rodas, chuveiro) em branco sobre a cor da placa */
  function desenharPlaca(g, w, h, p) {
    g.fillStyle = p.bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    const n = p.fig.length, lw = (w - 40) / n; g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    p.fig.forEach((f, i) => {
      const cx = 20 + lw * (i + 0.5), top = 40, s = Math.min(lw, 150) / 150;
      g.save(); g.translate(cx, top); g.scale(s, s);
      if (f === 'f' || f === 'm') {
        g.beginPath(); g.arc(0, 22, 20, 0, Math.PI * 2); g.fill();
        if (f === 'f') { g.beginPath(); g.moveTo(-14, 50); g.lineTo(14, 50); g.lineTo(38, 150); g.lineTo(-38, 150); g.closePath(); g.fill(); g.fillRect(-16, 150, 11, 60); g.fillRect(5, 150, 11, 60); }
        else { g.fillRect(-30, 50, 60, 95); g.fillRect(-30, 145, 26, 70); g.fillRect(4, 145, 26, 70); }
        g.fillRect(f === 'f' ? -52 : -46, 55, 12, 75); g.fillRect(f === 'f' ? 40 : 34, 55, 12, 75);
      } else if (f === 'pcd') {
        g.beginPath(); g.arc(-8, 20, 18, 0, Math.PI * 2); g.fill(); g.lineWidth = 16; g.beginPath(); g.moveTo(-10, 45); g.lineTo(-10, 120); g.lineTo(40, 120); g.lineTo(60, 190); g.stroke();
        g.lineWidth = 12; g.beginPath(); g.arc(0, 150, 55, -0.2 * Math.PI, 1.2 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(-10, 80); g.lineTo(40, 80); g.stroke();
      } else {
        g.lineWidth = 12; g.beginPath(); g.moveTo(-40, 10); g.lineTo(20, 10); g.lineTo(20, 40); g.stroke(); g.beginPath(); g.moveTo(-10, 40); g.lineTo(50, 40); g.lineTo(40, 58); g.lineTo(0, 58); g.closePath(); g.fill();
        for (let k = 0; k < 12; k++) g.fillRect(-2 + (k % 4) * 14, 75 + Math.floor(k / 4) * 40 + (k % 2) * 12, 5, 22);
      }
      g.restore();
    });
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 44; g.font = 'bold ' + fs + 'px system-ui,sans-serif';
    while (g.measureText(p.txt).width > w - 40 && fs > 18) { fs -= 2; g.font = 'bold ' + fs + 'px system-ui,sans-serif'; }
    g.fillText(p.txt, w / 2, h - 52);
  }
  function placa(P, c, chave) {
    const { K, W, H, D } = c, p = PLACAS[chave] || PLACAS.feminino;
    P.caixa(W, H, Math.max(0.003, D - 0.001), 0, H / 2, 0, K.metal(0xc9ced6, 0.3), { r: 0.004 });
    P.plano(W * 0.97, H * 0.97, 0, H / 2, D / 2 + 0.0006, K.textura('placa339_' + chave, (g, w, h) => desenharPlaca(g, w, h, p), 384, 512, { roughness: 0.35 }));
  }
  const modPlaca = {};
  Object.keys(PLACAS).forEach((k) => { modPlaca[k] = { rotulo: 'Placa "' + PLACAS[k].txt.toLowerCase() + '" — 15 × 20 cm', info: 'Pictograma + texto; a 1,50 m do chão (ao lado da porta) ou no meio da porta', w: 0.15, d: 0.006, h: 0.2, y0: 1.5, build: (P, c) => placa(P, c, k) }; });
  reg('placa-sanitario', 'Placa de sinalização do banheiro (feminino, masculino, PCD, vestiário…)', 'copa', 0xc2185b, '<rect x="6" y="3" width="12" height="18" rx="1"/><circle cx="12" cy="8" r="1.6"/><path d="M10 11h4l1 5h-6z"/>', { padrao: 'feminino', modelos: modPlaca });

  window.BanheiroCabines339 = { PLACAS, CORES_TS };
})();
