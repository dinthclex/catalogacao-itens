/* js/objetos/portas-novas-359.js — [359ª, lote B] PORTAS NOVAS 26, 27 E 28 — ÁREAS TÉCNICAS (window.PortasNovas359), montadas pelo mesmo motor
 * das esquadrias (js/objetos/od-esquadrias-aluminio.js › EXT, como as Portas 20–25): marco, 1 ou 2 folhas que giram (E / duplo clique),
 * "Abrir as duas folhas", maçanetas trocáveis, mola aérea, prendedor de piso etc.
 *
 * Pedidos (verbatim):
 *  • "Sobre uma nova porta, a da foto 'paredes com tijolos de seis furos.jpg'. Medidas do recorte na parede: 208cm x 100,2cm." → Porta 26.
 *  • "Sobre duas novas portas, como na foto 'mais dois tipos de porta.jpg'. A porta da esquerda tem 181cm de largura (com as duas folhas, é uma
 *    porta de duas folhas totalmente em veneziana metálica) e a porta da direita tem 120cmde largura (com as duas folhas, é uma porta metálica
 *    de chapa frisada/canelada com aletas de ventilação). São portas que geralmente encontram-se em áreas técnicas, casas de máquinas, abrigos
 *    de gás e subestações elétricas." → Portas 27 e 28.
 *
 * Construção (fotos + o comum nessas portas — "porta de abrigo"/"porta veneziana de chapa"):
 *  • 26 — vão 100,2 × 208 cm; marco de cantoneira 3 cm saliente 3 mm das faces; folha de chapa lisa 4 cm (cinza-grafite quase preta), com a
 *    CHAPA DE CHUTE na parte de baixo (faixa de 25 cm de chapa sobreposta, a costura clara da foto), maçaneta de alavanca com ESPELHO (chave
 *    embaixo) a 1,00 m, 3 dobradiças de 10 cm.
 *  • 27 — 181 cm, 2 folhas de ~88 cm de VENEZIANA de chapa dobrada: quadro de 5 cm (travessa de baixo de 10 cm), aletas de 5 cm a cada 4,5 cm
 *    inclinadas 45° (o ar passa, a vista e a chuva não), maçaneta na folha principal e 2 ferrolhos de embutir (em cima e embaixo) na passiva.
 *    Altura 210 cm (estimada).
 *  • 28 — 120 cm, 2 folhas de ~58 cm de CHAPA FRISADA (canelada: frisos verticais de 1,5 cm a cada 4,5 cm, saindo 6 mm) com uma GRELHA DE
 *    VENTILAÇÃO de aletas em cima e outra embaixo em cada folha (abrigo de gás e subestação pedem ventilação permanente alta e baixa). Altura
 *    212 cm (estimada).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const TIPOS = {
    metal_escura_tecnica: { label: 'Porta 26 — metal escura lisa, chapa de chute e maçaneta de alavanca com espelho (vão 100,2 × 208 cm)', preset: { largura: 1.002, altura: 2.08 }, cor: 0x2a2c2f,
      cfg: { chute: 0.25, marco: 0.03 } },
    veneziana_metal_2f: { label: 'Porta 27 — 2 folhas de veneziana metálica (área técnica, casa de máquinas) — 181 × 210 cm', preset: { largura: 1.81, altura: 2.10 }, cor: 0x474c52,
      cfg: { marco: 0.04, passo: 0.045, inclinacao: 45, ambasFolhas: true } },
    chapa_frisada_2f: { label: 'Porta 28 — 2 folhas de chapa frisada (canelada) com aletas de ventilação em cima e embaixo (abrigo de gás, subestação) — 120 × 212 cm', preset: { largura: 1.20, altura: 2.12 }, cor: 0x3d4247,
      cfg: { marco: 0.04, frisoPasso: 0.045, grelhaAltura: 0.18, ambasFolhas: true } },
  };
  function mats(T, wf, cw, cor) {
    if (wf) { const b = new T.MeshBasicMaterial({ color: cw, wireframe: true }); return { pint: b, pintE: b, pintC: b, preto: b, cromo: b, aco: b }; }
    const c = new T.Color(cor);
    return { pint: new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.35 }), pintE: new T.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.78), roughness: 0.6, metalness: 0.35 }),
      pintC: new T.MeshStandardMaterial({ color: c.clone().lerp(new T.Color(0x9aa0a6), 0.25), roughness: 0.5, metalness: 0.4 }), preto: new T.MeshStandardMaterial({ color: 0x121314, roughness: 0.8, metalness: 0.1 }),
      cromo: new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 }), aco: new T.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.45, metalness: 0.7 }) };
  }
  const corDe = (el, k) => (el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : TIPOS[k].cor);
  /** marco de cantoneira no vão (laterais e em cima), 3 mm saliente das faces */
  function marco(C, M, W, H, prof, mc) { const pm = prof + 0.006; C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, 0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, 0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, 0, M.pintE); }
  /** maçaneta de alavanca com espelho (chave embaixo) nas duas faces; hinge = lado da dobradiça (a alavanca aponta para ele) */
  function alavancaEspelho(F, M, x, y, e, hinge) {
    [-1, 1].forEach((k) => {
      const z = (d) => k * (e / 2 + d);
      const MC = window.EsquadriasAluminio.HELP.MAC375;   /* [375ª F] peças próprias: trocar ou tirar a maçaneta não deixa a do modelo por baixo, e a alavanca do modelo também se mexe ao abrir */
      F.peca(MC('espelho', x, y, e, hinge), () => { F.caixa(0.045, 0.2, 0.006, x, y - 0.055, z(0.003), M.cromo); F.caixa(0.007, 0.018, 0.002, x, y - 0.12, z(0.0065), M.preto); });
      F.peca(MC('alavanca', x, y, e, hinge), () => { F.cil(0.009, 0.05, x, y, z(0.03), M.cromo, 'z', 12); F.caixa(0.125, 0.018, 0.014, x + hinge * 0.058, y, z(0.058), M.cromo); });
    });
  }
  function dobradicas(F, M, Wf, Hf, e, lado) { [-Hf / 2 + 0.22, 0, Hf / 2 - 0.22].forEach((y) => F.cil(0.0095, 0.1, lado * (Wf / 2 + 0.003), y, e / 2 - 0.004, M.aco, 'y', 10)); }
  function ferrolhos(F, M, Wf, Hf, e, lado) { [[Hf / 2 - 0.09, 1], [-Hf / 2 + 0.09, -1]].forEach(([y, sg]) => { 
    /* [375ª F] "As trancas cinzas (da parte de cima e da parte de baixo, que ficam na folha sem a fechadura) devem funcionar de verdade": guia fixa + haste com
       botão que corre 3 cm (E na tranca ou na janela da porta); presa, a 2ª folha não abre — js/fechadura-folha-375.js */
    const x = -lado * (Wf / 2 - 0.03); F.caixa(0.03, 0.16, 0.006, x, y, e / 2 + 0.003, M.aco); F.caixa(0.022, 0.014, 0.014, x, y + sg * 0.066, e / 2 + 0.012, M.aco);
    F.peca({ ferrolho375: sg }, () => { F.cil(0.006, 0.16, x, y + sg * 0.012, e / 2 + 0.012, M.cromo, 'y', 10); F.cil(0.007, 0.022, x, y - sg * 0.045, e / 2 + 0.026, M.cromo, 'z', 10); }); }); }

  /* ───────── Porta 26 ───────── */
  function montar26(x) {
    const { T, el, s, C, folhas, W, H, prof, hs, wf, cw } = x, Hh = x.H4, M = mats(T, wf, cw, corDe(el, el.tipo));
    const mc = Math.max(0.015, num(s.marco, 0.03)); marco(C, M, W, H, prof, mc);
    const e = 0.04, Wf = W - 2 * mc - 0.006, Hf = H - mc - 0.01, yF0 = 0.005, zF = prof / 2 + 0.003 - e / 2 - 0.002;
    const F = new Hh.Coletor(T), yl = (h) => -Hf / 2 + (h - yF0);
    F.caixa(Wf, Hf, e, 0, 0, 0, M.pint);
    const ch = Math.max(0, Math.min(0.6, num(s.chute, 0.25))), pb = s.parteBaixo375 || 'chute';   /* [375ª F] 'chute' (de sempre) | 'aletas' | 'lisa' */
    if (pb === 'aletas') {
      const gw = Math.max(0.2, Math.min(Wf - 0.12, num(s.saidaLarg375, 0.6))), gh = Math.max(0.1, Math.min(0.6, num(s.saidaAlt375, 0.3))), y0 = -Hf / 2 + 0.12;
      if (s.saidaTampa375) { [-1, 1].forEach((k) => { F.caixa(gw + 0.05, gh + 0.05, 0.0015, 0, y0 + gh / 2, k * (e / 2 + 0.00075), M.pintC); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => F.cil(0.004, 0.003, a * (gw / 2 + 0.012), y0 + gh / 2 + b * (gh / 2 + 0.012), k * (e / 2 + 0.002), M.aco, 'z', 8)); }); }   /* chapa parafusada tapando */
      else {   /* abertura de verdade na folha: quadro em volta + aletas a 45° (o ar passa, a vista não) */
        F.porMat.delete(M.pint); const x1 = gw / 2, yb = y0, yt = y0 + gh;
        F.caixa(Wf, Hf / 2 - yt, e, 0, (Hf / 2 + yt) / 2, 0, M.pint); F.caixa(Wf, yb + Hf / 2, e, 0, (yb - Hf / 2) / 2, 0, M.pint); [-1, 1].forEach((k) => F.caixa(Wf / 2 - x1, gh, e, k * (Wf / 2 + x1) / 2, (yb + yt) / 2, 0, M.pint));
        [-1, 1].forEach((k) => { F.caixa(gw + 0.04, 0.02, 0.002, 0, yt + 0.01, k * (e / 2 + 0.001), M.pintE); F.caixa(gw + 0.04, 0.02, 0.002, 0, yb - 0.01, k * (e / 2 + 0.001), M.pintE); [-1, 1].forEach((q) => F.caixa(0.02, gh, 0.002, q * (x1 + 0.01), (yb + yt) / 2, k * (e / 2 + 0.001), M.pintE)); });
        const n = Math.max(3, Math.round(gh / 0.035)), dy = gh / n; for (let i = 0; i < n; i++) F.caixa(gw, 0.0018, Math.min(e * 1.25, dy * 1.8), 0, yb + (i + 0.5) * dy, 0, i % 2 ? M.pint : M.pintE, Math.PI / 4);
      }
    }
    if (pb === 'chute' && ch > 0.02) [-1, 1].forEach((k) => { F.caixa(Wf - 0.008, ch, 0.0015, 0, -Hf / 2 + 0.006 + ch / 2, k * (e / 2 + 0.00075), M.pintC); F.caixa(Wf - 0.008, 0.004, 0.002, 0, -Hf / 2 + 0.006 + ch, k * (e / 2 + 0.001), M.pintE); });
    alavancaEspelho(F, M, -hs * (Wf / 2 - 0.065), yl(1.0), e, hs);
    dobradicas(F, M, Wf, Hf, e, hs);
    folhas.push({ g: F.fechar(new T.Group()), Wf, Hf, yF0, hingeSign: hs, principal: true, centro: 0 });
    return zF;
  }
  /* ───────── Porta 27 ───────── */
  function folhaVeneziana(T, Hh, M, Wf, Hf, e, s, lado, principal, yF0) {
    const F = new Hh.Coletor(T), q = 0.05, tT = 0.06, tB = 0.10, yl = (h) => -Hf / 2 + (h - yF0);
    F.caixa(q, Hf, e, -Wf / 2 + q / 2, 0, 0, M.pint); F.caixa(q, Hf, e, Wf / 2 - q / 2, 0, 0, M.pint); F.caixa(Wf - 2 * q, tT, e, 0, Hf / 2 - tT / 2, 0, M.pint); F.caixa(Wf - 2 * q, tB, e, 0, -Hf / 2 + tB / 2, 0, M.pint);
    const y0 = -Hf / 2 + tB, y1 = Hf / 2 - tT, passo = Math.max(0.03, Math.min(0.1, num(s.passo, 0.045))), n = Math.max(1, Math.floor((y1 - y0) / passo)), dy = (y1 - y0) / n, inc = Math.max(20, Math.min(70, num(s.inclinacao, 45))) * Math.PI / 180;
    const lw = Math.min(e * 1.2, dy * 1.3 / Math.sin(inc));
    for (let i = 0; i < n; i++) F.caixa(Wf - 2 * q + 0.004, 0.0018, lw, 0, y0 + (i + 0.5) * dy, 0, i % 2 ? M.pint : M.pintE, inc);
    if (principal) alavancaEspelho(F, M, -lado * (Wf / 2 - 0.05), yl(1.0), e, lado); else ferrolhos(F, M, Wf, Hf, e, lado);
    dobradicas(F, M, Wf, Hf, e, lado);
    return F.fechar(new T.Group());
  }
  function montar27(x) {
    const { T, el, s, C, folhas, W, H, prof, hs, wf, cw } = x, Hh = x.H4, M = mats(T, wf, cw, corDe(el, el.tipo));
    const mc = Math.max(0.015, num(s.marco, 0.04)), gap = 0.003; marco(C, M, W, H, prof, mc);
    const e = 0.04, Wf = (W - 2 * mc - 3 * gap) / 2, Hf = H - mc - 0.01 - gap, yF0 = 0.01, zF = prof / 2 + 0.003 - e / 2 - 0.002;
    [hs, -hs].forEach((lado, i) => folhas.push({ g: folhaVeneziana(T, Hh, M, Wf, Hf, e, s, lado, i === 0, yF0), Wf, Hf, yF0, hingeSign: lado, principal: i === 0, centro: lado * (W / 2 - mc - gap - Wf / 2) }));
    return zF;
  }
  /** [375ª F] tela de arame fino em losangos (malha de ~2,5 cm) sobre fundo escuro, numa textura só */
  const TELAS = new Map();
  function telaDiagonal(T, M, w, h, wf) {
    if (wf) return M.pint; const k = [M.pint.color.getHex(), w.toFixed(3), h.toFixed(3)].join('|'); let m = TELAS.get(k); if (m) return m;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, 64, 64);
    [['#5a5f65', 6], ['#b4bac0', 3]].forEach(([c, l]) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); [-64, 0, 64].forEach((d) => { g.moveTo(d, 0); g.lineTo(d + 64, 64); g.moveTo(d + 64, 0); g.lineTo(d, 64); }); g.stroke(); });
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 0.025)), Math.max(1, Math.round(h / 0.025))); t.anisotropy = 8; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    m = new T.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.2 }); m.userData.manterTextura = true; TELAS.set(k, m); return m;
  }
  /* ───────── Porta 28 ───────── */
  function folhaFrisada(T, Hh, M, Wf, Hf, e, s, lado, principal, yF0, wf) {
    const F = new Hh.Coletor(T), yl = (h) => -Hf / 2 + (h - yF0), gh = Math.max(0.08, Math.min(0.4, num(s.grelhaAltura, 0.18))), gw = Wf - 0.12;
    F.caixa(Wf, Hf, e, 0, 0, 0, M.pint);
    const yG = [Hf / 2 - 0.08 - gh / 2, -Hf / 2 + 0.10 + gh / 2];   /* grelhas: em cima e embaixo */
    /* [375ª F] "deve ser possível definir o que vai ficar naquelas 4 regiões": aletas (de sempre) | grade de arame em diagonal | igual ao resto da porta */
    const R = s.regioes375 || {}, qual = [R[(principal ? 'p' : 's') + 'Cima'] || 'aletas', R[(principal ? 'p' : 's') + 'Baixo'] || 'aletas'];
    yG.forEach((yc, iG) => { if (qual[iG] !== 'grade') return; [-1, 1].forEach((k) => {
      F.caixa(gw + 0.02, gh + 0.02, 0.003, 0, yc, k * (e / 2 + 0.0015), M.pintE); const g = new T.PlaneGeometry(gw, gh); if (k < 0) g.rotateY(Math.PI); F.geo(g, telaDiagonal(T, M, gw, gh, wf), 0, yc, k * (e / 2 + 0.0042));
      [[0, gh / 2 - 0.004, gw, 0.008], [0, -gh / 2 + 0.004, gw, 0.008], [gw / 2 - 0.004, 0, 0.008, gh - 0.016], [-gw / 2 + 0.004, 0, 0.008, gh - 0.016]].forEach(([x, y, w, h]) => F.caixa(w, h, 0.004, x, yc + y, k * (e / 2 + 0.006), M.pint));
    }); });
    yG.forEach((yc, iG) => qual[iG] === 'aletas' && [-1, 1].forEach((k) => {
      const z = (d) => k * (e / 2 + d);
      F.caixa(gw + 0.02, gh + 0.02, 0.003, 0, yc, z(0.0015), M.pintE);   /* moldura da grelha */
      F.caixa(gw, gh, 0.002, 0, yc, z(0.0035), M.preto);                  /* o fundo escuro (a abertura) */
      const n = Math.max(3, Math.round(gh / 0.028)); for (let i = 0; i < n; i++) F.caixa(gw, 0.0018, 0.022, 0, yc - gh / 2 + (i + 0.5) * gh / n, z(0.008), M.pint, k * 0.7);   /* aletas inclinadas */
    }));
    /* frisos verticais entre as grelhas (e acima/abaixo delas) */
    const passo = Math.max(0.025, Math.min(0.12, num(s.frisoPasso, 0.045))), nF = Math.max(1, Math.floor((Wf - 0.05) / passo)), x0 = -((nF - 1) * passo) / 2;
    const topoB = [-Hf / 2 + 0.02], fimB = []; if (qual[1] !== 'friso') { fimB.push(yG[1] - gh / 2 - 0.02); topoB.push(yG[1] + gh / 2 + 0.02); } if (qual[0] !== 'friso') { fimB.push(yG[0] - gh / 2 - 0.02); topoB.push(yG[0] + gh / 2 + 0.02); } fimB.push(Hf / 2 - 0.02);
    const faixas = topoB.map((a, i) => [a, fimB[i]]).filter(([a, b]) => b - a > 0.03);
    for (let i = 0; i < nF; i++) faixas.forEach(([a, b]) => [-1, 1].forEach((k) => F.caixa(0.015, b - a, 0.006, x0 + i * passo, (a + b) / 2, k * (e / 2 + 0.003), M.pintE)));
    if (principal) alavancaEspelho(F, M, -lado * (Wf / 2 - 0.05), yl(1.0), e + 0.012, lado); else ferrolhos(F, M, Wf, Hf, e + 0.012, lado);
    dobradicas(F, M, Wf, Hf, e, lado);
    return F.fechar(new T.Group());
  }
  function montar28(x) {
    const { T, el, s, C, folhas, W, H, prof, hs, wf, cw } = x, Hh = x.H4, M = mats(T, wf, cw, corDe(el, el.tipo));
    const mc = Math.max(0.015, num(s.marco, 0.04)), gap = 0.003; marco(C, M, W, H, prof, mc);
    const e = 0.035, Wf = (W - 2 * mc - 3 * gap) / 2, Hf = H - mc - 0.01 - gap, yF0 = 0.01, zF = prof / 2 + 0.003 - e / 2 - 0.008;
    [hs, -hs].forEach((lado, i) => folhas.push({ g: folhaFrisada(T, Hh, M, Wf, Hf, e, s, lado, i === 0, yF0, wf), Wf, Hf, yF0, hingeSign: lado, principal: i === 0, centro: lado * (W / 2 - mc - gap - Wf / 2) }));
    return zF;
  }

  /* ───────── painel ───────── */
  function painelHtml(d, s, F) {
    let h = '';
    const sel = (id, rot, v, L, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + L.map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
    if (d.tipo === 'metal_escura_tecnica') {
      const pb = s.parteBaixo375 || 'chute'; h += sel('pe-pbaixo', 'Parte de baixo', pb, [['chute', 'Chapa de chute (padrão)'], ['aletas', 'Saída de ar com aletas'], ['lisa', 'Lisa até embaixo']], 'O que fica na parte de baixo da folha');
      if (pb === 'aletas') h += F.campo('Saída de ar: largura (cm)', 'pe-saw', F.cm(F.num(s.saidaLarg375, 0.6)), ' min="20" max="90"') + F.campo('Saída de ar: altura (cm)', 'pe-sah', F.cm(F.num(s.saidaAlt375, 0.3)), ' min="10" max="60"') + '<label title="Chapa parafusada nas duas faces, tapando a saída de ar"><input type="checkbox" id="pe-sat"' + (s.saidaTampa375 ? ' checked' : '') + '> Tapar com chapa</label>';
      if (pb !== 'chute') return h;
    }
    if (d.tipo === 'metal_escura_tecnica') return h + F.campo('Chapa de chute (cm de altura, 0 = sem)', 'pe-chute', F.cm(F.num(s.chute, 0.25)), ' min="0" max="60"', 'Faixa de chapa sobreposta na parte de baixo da folha, nas duas faces');
    if (d.tipo === 'veneziana_metal_2f') { h += F.campo('Aletas: passo (cm)', 'pe-passo', F.cm(F.num(s.passo, 0.045)), ' min="3" max="10"'); h += F.campo('Inclinação das aletas (°)', 'pe-inc', Math.round(F.num(s.inclinacao, 45)), ' min="20" max="70" step="1"'); }
    if (d.tipo === 'chapa_frisada_2f') { h += F.campo('Frisos: passo (cm)', 'pe-friso', F.cm(F.num(s.frisoPasso, 0.045)), ' min="2.5" max="12"'); h += F.campo('Altura das grelhas de ventilação (cm)', 'pe-grelha', F.cm(F.num(s.grelhaAltura, 0.18)), ' min="8" max="40"'); const R = s.regioes375 || {}, O = [['aletas', 'Aletas (padrão)'], ['grade', 'Grade de arame em diagonal'], ['friso', 'Igual ao resto da porta']]; [['pCima', 'Folha principal, em cima'], ['pBaixo', 'Folha principal, embaixo'], ['sCima', '2ª folha, em cima'], ['sBaixo', '2ª folha, embaixo']].forEach(([k, r]) => { h += sel('pe-rg-' + k, r, R[k] || 'aletas', O); }); }
    h += '<label title="A 2ª folha abre junto com a principal"><input type="checkbox" id="pe-ambas"' + (s.ambasFolhas !== false ? ' checked' : '') + '> Abrir as duas folhas</label>';
    if (s.ambasFolhas === false) h += '<label title="Abre só a 2ª folha (ferrolhos soltos)"><input type="checkbox" id="pe-f2"' + (+d.anguloFolha2 > 0 ? ' checked' : '') + '> 2ª folha aberta</label>';
    return h;
  }
  function ligarPainel(panel, d, salvar, refazer, up) {
    const cmN = (id, k, mn, mx, inteiro) => { const e = panel.querySelector('#' + id); if (!e) return; e.addEventListener('change', () => { let v = parseFloat(String(e.value).replace(',', '.')); if (!Number.isFinite(v)) return; v = Math.max(mn, Math.min(mx, v)); up({ [k]: inteiro ? Math.round(v) : +(v / 100).toFixed(4) }, true); }); };
    panel.querySelector('#pe-pbaixo')?.addEventListener('change', (e) => up({ parteBaixo375: e.target.value === 'chute' ? null : e.target.value }, true)); panel.querySelector('#pe-sat')?.addEventListener('change', (e) => up({ saidaTampa375: e.target.checked || null }, true)); cmN('pe-saw', 'saidaLarg375', 20, 90); cmN('pe-sah', 'saidaAlt375', 10, 60);
    ['pCima', 'pBaixo', 'sCima', 'sBaixo'].forEach((k) => panel.querySelector('#pe-rg-' + k)?.addEventListener('change', (e) => up({ regioes375: Object.assign({}, (d.portaModelo || {}).regioes375, { [k]: e.target.value }) }, true)));
    cmN('pe-chute', 'chute', 0, 60); cmN('pe-passo', 'passo', 3, 10); cmN('pe-friso', 'frisoPasso', 2.5, 12); cmN('pe-grelha', 'grelhaAltura', 8, 40);
    const inc = panel.querySelector('#pe-inc'); if (inc) inc.addEventListener('change', () => { const v = Math.round(parseFloat(inc.value)); if (Number.isFinite(v)) up({ inclinacao: Math.max(20, Math.min(70, v)) }, true); });
    panel.querySelector('#pe-ambas')?.addEventListener('change', (e) => up({ ambasFolhas: e.target.checked }, true));
    panel.querySelector('#pe-f2')?.addEventListener('change', (e) => { d.anguloFolha2 = e.target.checked ? 90 : 0; salvar({ anguloFolha2: d.anguloFolha2 }); });
  }

  function instalar() {
    const EA = window.EsquadriasAluminio, D = window.DOOR_TYPES; if (!EA || !EA.EXT || !EA.HELP || !EA.PORTAS || !D) return false; if (EA._novas359) return true; EA._novas359 = true;
    const MONT = { metal_escura_tecnica: montar26, veneziana_metal_2f: montar27, chapa_frisada_2f: montar28 };
    Object.keys(TIPOS).forEach((k) => {
      const t = TIPOS[k]; EA.PORTAS[k] = { label: t.label, preset: t.preset, cor: t.cor, cfg: t.cfg };
      if (!D[k]) D[k] = { label: t.label, color: '#' + t.cor.toString(16).padStart(6, '0'), material: 'metal', preset: t.preset };
      EA.EXT[k] = { montar: MONT[k], dupla: k !== 'metal_escura_tecnica', painelHtml, ligarPainel };
    });
    try { const PL = window.PlantaPortas341; if (PL && PL.DETALHE354) Object.keys(TIPOS).forEach((k) => PL.DETALHE354.add(k)); } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 60) setTimeout(() => tentar(n + 1), 250); })(0);
  window.PortasNovas359 = { TIPOS };
})();
