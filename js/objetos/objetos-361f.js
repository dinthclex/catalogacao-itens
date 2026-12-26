/* js/objetos/objetos-361f.js — [361ª, lote F] OBJETOS NOVOS: PRENDEDOR DE ROUPAS, BANDEJA, FORMA CULINÁRIA, CENTRÍFUGA, AUTOCLAVE, CORTINA LEVE
 * AO VENTO, MOTOR TRIFÁSICO FUNCIONAL (COM SOM), CAIXA DE REDUÇÃO (OPACA / TRANSPARENTE), EIXO E HÉLICE ACOPLÁVEIS (window.Objetos361F).
 *
 * Pedido (verbatim, trechos): "prendedor de roupas (funcional)"; "bandeja (metal inox/alumínio, madeira, plástico)"; "forma culinária";
 * "centrífuga (tipos/tamanhos)"; "autoclave (industrial/hospitalar, de pequena a grande, com o interior, portas e funcionamento real)";
 * "cortina de pano leve que balança com o vento, otimizada"; "motor trifásico funcional com som real, onde se possa acoplar uma caixa de
 * engrenagens (opaca ou transparente, mostrando as engrenagens), hélice e eixo — cada um como objeto separado do catálogo".
 *
 * COMO FUNCIONA
 *  • Prendedor (madeira, plástico, inox): a perna de cima gira na mola — E abre/fecha (parte móvel do ObjDet).
 *  • Bandejas e formas: perfis torneados (redondos) ou de 4 lados (retangulares, com cantos vivos) — acabamento da forma: alumínio,
 *    antiaderente, vidro refratário ou silicone.
 *  • Centrífugas (micro, clínica, refrigerada de piso com caçambas basculantes, de cesto industrial, de roupas): painel com rotação e tempo,
 *    ▶ Iniciar / ■ Parar (ou E no 3D); acelera e desacelera como a real; a tampa trava enquanto o rotor gira e não parte com a tampa aberta;
 *    as caçambas do rotor basculante abrem com a rotação.
 *  • Autoclaves (vertical de laboratório, de bancada, hospitalar de barreira com 2 portas, industrial horizontal): câmara por dentro (cestos,
 *    bandejas, carrinho), portas que abrem (E), ciclo real simulado — vácuo pulsado, aquecimento, esterilização (134 °C/121 °C), exaustão,
 *    secagem e arejamento — com pressão × temperatura do vapor saturado, porta travada durante o ciclo, lâmpada de estado e visor no 3D,
 *    gráfico no painel e aceleração do tempo (1×, 10×, 60×).
 *  • Cortina leve (voil, linho, voil colorido): o pano ondula com o vento (campo "Vento"); otimização: uma malha de 24 × 18 vértices por
 *    cortina, atualizada a ≤ 30 quadros/s, só perto da câmera (≤ 25 m) e dentro da vista; cortinas iguais dividem a mesma geometria.
 *  • Motor trifásico (1, 5 e 20 cv de 4 polos; 3 cv de 2 polos): ⚡ Ligado, frequência do inversor (0–60 Hz), sentido de giro, 🔊 som
 *    sintetizado em tempo real (zumbido magnético em 2× a frequência da rede, tom das pás da ventoinha, ruído do ar e dos rolamentos), que
 *    sobe com a rotação e cai com a distância. O eixo (com chaveta) e a ventoinha (atrás da grade) giram.
 *  • Caixa de redução 1:3, 1:5, 1:10 (2 estágios coaxiais de engrenagens retas): carcaça opaca ou transparente; as 3 árvores giram com a
 *    relação certa (entrada, intermediária ao contrário, saída). Eixo (0,5 / 1 / 2 m; com mancais) e hélice (ventilação, naval, aeronáutica,
 *    axial) — ACOPLAMENTO: a ponta de entrada de um encosta na ponta de saída do outro (mesma altura e direção) e o giro passa adiante; o
 *    botão "🔗 Acoplar ao mais próximo" encaixa a peça sozinha. A animação mostra o giro em câmera lenta proporcional (a mesma escala na
 *    cadeia inteira, para as engrenagens engrenarem certo).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const OD = () => window.ObjDet;
  /* ─────────── materiais próprios (dupla face / transparentes), por THREE ─────────── */
  const _mats = new Map();
  function mat(c, chave, f) { const k = chave + '|' + (c.T.REVISION || ''); if (!_mats.has(k)) { const m = f(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true, compartilhado: true }); _mats.set(k, m); } return _mats.get(k); }
  function env(c) { try { const ML = window.MaterialLibrary; return ML && ML.envMap && c.engine ? ML.envMap(c.engine) : null; } catch (e) { return null; } }
  const metalDS = (c, cor, rug) => mat(c, 'm361' + cor + '_' + rug, () => { const m = new c.T.MeshStandardMaterial({ color: cor, metalness: 0.45, roughness: Math.max(0.3, rug), side: c.T.DoubleSide }); const e = env(c); if (e) { m.envMap = e; m.envMapIntensity = 0.9; } return m; });
  const solidoDS = (c, cor, rug) => mat(c, 's361' + cor + '_' + rug, () => new c.T.MeshStandardMaterial({ color: cor, metalness: 0, roughness: rug == null ? 0.6 : rug, side: c.T.DoubleSide }));
  const vidroDS = (c, cor, op) => mat(c, 'v361' + cor + '_' + op, () => new c.T.MeshStandardMaterial({ color: cor, metalness: 0.1, roughness: 0.08, transparent: true, opacity: op, depthWrite: false, side: c.T.DoubleSide }));
  const brilho = (c, cor) => mat(c, 'b361' + cor, () => new c.T.MeshBasicMaterial({ color: cor }));
  /* perfil torneado de 4 lados (retangular com cantos vivos): raios do perfil em "meio-lado" (0,5 = borda), alturas em metros; sx/sz dão W e D */
  function geoRet(T, perfil) {
    const g0 = new T.LatheGeometry(perfil.map(([u, y]) => new T.Vector2(Math.max(0, u) * Math.SQRT2, y)), 4); g0.rotateY(Math.PI / 4);
    const g = g0.toNonIndexed(); g.computeVertexNormals(); g0.dispose(); return g;
  }
  /* perfil de bandeja/forma: fundo, parede inclinada, borda */
  const perfilPanela = (R, h, ab, esp, aba) => [[0, 0], [R - ab, 0], [R, h], [R + aba, h], [R + aba, h - esp], [R - esp * 0.6, h - esp], [R - ab - esp * 0.6, esp], [0, esp]];

  /* ══════════════ PRENDEDOR ══════════════ */
  function prendedor(P, c, s) {
    const { K, W, D, H, T } = c, m = s.mat === 'madeira' ? K.madeira(0xd9b98a) : s.mat === 'inox' ? K.metal(0xc9ced3, 0.25) : K.plastico(c.cor || s.cor || 0x2e86de, 0.4);
    const e = H * 0.36, x0 = -W * 0.06, yP = H * 0.5;
    P.caixa(W, e, D, 0, e / 2, 0, m, { r: s.mat === 'inox' ? 0 : 0.0008 });
    if (s.mat !== 'inox') P.caixa(W * 0.06, e * 0.4, D * 1.01, W * 0.38, e - e * 0.2, 0, K.plastico(0x222222));   /* sulco da boca */
    const mola = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 5, z = -D / 2 + 0.0005 + (D - 0.001) * i / 40; mola.push([x0 + Math.cos(a) * H * 0.16, yP + Math.sin(a) * H * 0.16, z]); }
    P.tubo(mola, Math.max(0.0004, H * 0.025), K.metal(0xb0b6bd, 0.3), { curvo: true, seg: 5 });
    P.sub(x0, yP, 0, { movel: { chave: 'pinca', tipo: 'porta', eixo: 'z', angulo: 0.32, rotulos: ['abrir o prendedor (apertar o cabo)', 'soltar o prendedor'] } }, (Q) => {
      Q.caixa(W, e, D, -x0, H - e / 2 - yP, 0, m, { r: s.mat === 'inox' ? 0 : 0.0008 });
      if (s.mat !== 'inox') Q.caixa(W * 0.06, e * 0.4, D * 1.01, W * 0.38 - x0, H - e + e * 0.2 - yP, 0, K.plastico(0x222222));
    });
    void T;
  }
  /* ══════════════ BANDEJA ══════════════ */
  function bandeja(P, c, s) {
    const { K, T, W, D, H } = c, cor = c.cor;
    const m = s.mat === 'inox' ? metalDS(c, 0xd0d4d8, 0.22) : s.mat === 'aluminio' ? metalDS(c, 0xc4c8cc, 0.38) : s.mat === 'madeira' ? K.madeira(0xb07a45) : solidoDS(c, cor || s.cor || 0xb23a2a, 0.45);
    if (s.forma === 'redonda') {
      const R = W / 2 - 0.006; P.torno(perfilPanela(R, H, 0.008, 0.0012, 0.006).map(([r, y]) => [r, y]), 0, 0, 0, m, { seg: 48 });
      if (s.mat === 'inox') P.toro(R + 0.006, 0.0018, 0, H, 0, m, { rx: Math.PI / 2, seg: 48 });
      return;
    }
    if (s.mat === 'madeira' && s.pes) { P.sub(0, 0.16, 0, {}, (Q) => bandeja(Q, c, Object.assign({}, s, { pes: false }))); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.02, 0.16, 0.02, a * (W / 2 - 0.04), 0.08, b * (D / 2 - 0.04), m)); return; }   /* [378ª] apoia nos pés (antes a origem era o fundo da bandeja e os pés entravam 16 cm na cama) */
    if (s.mat === 'madeira') {   /* fundo + laterais; cabeceiras com alça vazada */
      const t = 0.012, hw = H; P.caixa(W, 0.008, D, 0, 0.004, 0, m, { semArred: true });
      [-1, 1].forEach((k) => P.caixa(W - 2 * t, hw * 0.55, t, 0, hw * 0.275, k * (D / 2 - t / 2), m));
      [-1, 1].forEach((k) => { const sh = new T.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(D / 2, hw); sh.lineTo(-D / 2, hw); sh.closePath(); const fu = new T.Path(); fu.absellipse(0, hw * 0.68, D * 0.16, hw * 0.13, 0, TAU, false); sh.holes.push(fu); P.extrudar(sh, t, k * (W / 2 - t / 2), 0, 0, m, { ry: Math.PI / 2 }); });
      return;
    }
    const g = geoRet(T, perfilPanela(0.5, H, 0.03, 0.004, 0.012)); P.add(g, m, 0, 0, 0, { sx: W, sz: D });
    if (s.alcas) [-1, 1].forEach((k) => P.tubo([[k * W * 0.49, H * 0.9, -D * 0.18], [k * (W / 2 + 0.03), H * 0.9, -D * 0.15], [k * (W / 2 + 0.03), H * 0.9, D * 0.15], [k * W * 0.49, H * 0.9, D * 0.18]], 0.004, m, { curvo: true }));
    if (s.divisorias) { const d = solidoDS(c, cor || s.cor || 0x8a8f96, 0.5); P.caixa(0.004, H * 0.8, D * 0.9, -W * 0.15, H * 0.4, 0, d); P.caixa(W * 0.3, H * 0.8, 0.004, W * 0.15 + 0.002, H * 0.4, 0, d); P.caixa(0.004, H * 0.8, D * 0.45, W * 0.1, H * 0.4, -D * 0.22, d); }
  }
  /* ══════════════ FORMA CULINÁRIA ══════════════ */
  function acabForma(c) { const a = (c.obj && c.obj.acab361) || 'aluminio';
    return a === 'antiaderente' ? solidoDS(c, 0x2b2b2d, 0.45) : a === 'vidro' ? vidroDS(c, 0xd7ecf3, 0.45) : a === 'silicone' ? solidoDS(c, 0xc0392b, 0.7) : metalDS(c, 0xc8ccd0, 0.35); }
  function forma(P, c, s) {
    const { T, W, D, H } = c, m = acabForma(c), vid = c.obj && c.obj.acab361 === 'vidro', esp = vid ? 0.005 : 0.0012;
    if (s.tipo === 'redonda' || s.tipo === 'pizza') { P.torno(perfilPanela(W / 2 - 0.008, H, s.tipo === 'pizza' ? 0.004 : 0.004, esp, 0.008), 0, 0, 0, m, { seg: 48 }); return; }
    if (s.tipo === 'pudim') { const R = W / 2 - 0.006, ri = W * 0.11; P.torno([[ri, H], [ri + 0.008, 0], [R, 0], [R + 0.006, H], [R + 0.011, H], [R + 0.011, H - esp], [R + 0.006 - esp, H - esp], [R - esp, esp], [ri + 0.008 + esp, esp], [ri + esp, H]], 0, 0, 0, m, { seg: 48 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.caixa(0.004, H * 0.9, 0.012, Math.cos(a) * (R - 0.01), H * 0.45, Math.sin(a) * (R - 0.01), m, { ry: -a }); } return; }   /* caneluras */
    if (s.tipo === 'removivel') { const R = W / 2 - 0.004; P.torno([[R - 0.002, 0.004], [R, H], [R + 0.004, H], [R + 0.004 - esp, 0.004]], 0, 0, 0, m, { seg: 48 }); P.cil(R - 0.002, R - 0.002, 0.004, 0, 0.004, 0, m, { seg: 40 }); P.caixa(0.03, H * 0.6, 0.01, R + 0.008, H * 0.5, 0, m); return; }
    if (s.tipo === 'muffin') {
      const sh = new T.Shape(); sh.moveTo(-W / 2, -D / 2); sh.lineTo(W / 2, -D / 2); sh.lineTo(W / 2, D / 2); sh.lineTo(-W / 2, D / 2); sh.closePath();
      const nx = 4, nz = 3, rc = Math.min(W / nx, D / nz) * 0.4; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + (i + 0.5) * W / nx, z = -D / 2 + (j + 0.5) * D / nz; const p = new T.Path(); p.absarc(x, z, rc, 0, TAU, true); sh.holes.push(p);
        P.torno([[0, 0], [rc * 0.72, 0], [rc, H - 0.003], [rc - esp, H - 0.003], [rc * 0.72 - esp, esp], [0, esp]], x, 0, z, m, { seg: 28 }); }
      P.extrudar(sh, 0.003, 0, H - 0.0015, 0, m, { rx: -Math.PI / 2 }); return;
    }
    P.add(geoRet(T, perfilPanela(0.5, H, s.tipo === 'pao' ? 0.04 : 0.025, esp / Math.max(0.1, Math.min(W, D)), 0.02)), m, 0, 0, 0, { sx: W, sz: D });
  }

  /* corpo em caixa com um furo redondo em cima (câmara de profundidade `prof`): blocos em volta + tampo com furo + câmara aberta */
  function corpoComFuro(P, c, W, D, hb, r, zc, prof, m, mc) {
    const T = c.T, yf = hb - prof; P.caixa(W, yf, D, 0, yf / 2, 0, m, { semArred: true });
    P.caixa((W / 2 - r), prof, D, -(W / 2 + r) / 2, yf + prof / 2, 0, m, { semArred: true }); P.caixa((W / 2 - r), prof, D, (W / 2 + r) / 2, yf + prof / 2, 0, m, { semArred: true });
    const zb = -D / 2, zf = D / 2; if (zc - r > zb) P.caixa(2 * r, prof, zc - r - zb, 0, yf + prof / 2, (zb + zc - r) / 2, m, { semArred: true }); if (zf > zc + r) P.caixa(2 * r, prof, zf - zc - r, 0, yf + prof / 2, (zf + zc + r) / 2, m, { semArred: true });
    const sh = new T.Shape(); sh.moveTo(-r, -r); sh.lineTo(r, -r); sh.lineTo(r, r); sh.lineTo(-r, r); sh.closePath(); const fu = new T.Path(); fu.absarc(0, 0, r * 0.97, 0, TAU, true); sh.holes.push(fu);
    P.extrudar(sh, 0.006, 0, hb + 0.003, zc, m, { rx: -Math.PI / 2 });
    P.cil(r * 0.97, r * 0.97, prof, 0, yf + prof / 2, zc, mc, { aberto: true, seg: 36 }); P.cil(r * 0.97, r * 0.97, 0.004, 0, yf + 0.002, zc, mc, { seg: 36 });
  }
  /* ══════════════ CENTRÍFUGA ══════════════ */
  const CENT = {
    micro: { rot: 'Microcentrífuga de bancada — 24 tubos de 1,5/2 mL, até 15 000 rpm', w: 0.24, d: 0.28, h: 0.14, rpm: 15000, tau: 3 },
    clinica: { rot: 'Centrífuga clínica de bancada — 12 tubos de 15 mL, até 4 000 rpm', w: 0.38, d: 0.46, h: 0.32, rpm: 4000, tau: 5 },
    refrigerada: { rot: 'Centrífuga refrigerada de piso — rotor basculante 4 × 750 mL, até 4 700 rpm', w: 0.72, d: 0.85, h: 0.95, rpm: 4700, tau: 9, balde: true },
    cesto: { rot: 'Centrífuga industrial de cesto (sólido/líquido) — cesto Ø 1,2 m, até 1 200 rpm', w: 1.6, d: 1.6, h: 1.3, rpm: 1200, tau: 14 },
    roupas: { rot: 'Centrífuga de roupas doméstica — 2 800 rpm', w: 0.42, d: 0.45, h: 0.66, rpm: 2800, tau: 6 },
  };
  function centrifuga(P, c, k) {
    const { K, W, D, H, T } = c, s = CENT[k], branco = K.plastico(0xeef0f2, 0.4), cinza = K.plastico(0x6b7280, 0.5), al = metalDS(c, 0xc5c9ce, 0.3), escuro = K.plastico(0x1f2328, 0.6);
    const painel = (x, y, z, w, h) => { P.caixa(w, h, 0.01, x, y, z, escuro); P.add(new T.PlaneGeometry(w * 0.45, h * 0.45), brilho(c, 0x22c55e), x - w * 0.2, y + h * 0.1, z + 0.0055); for (let i = 0; i < 3; i++) P.cil(h * 0.12, h * 0.12, 0.004, x + w * 0.12 + i * w * 0.1, y - h * 0.15, z + 0.006, K.plastico(i ? 0x9aa0a6 : 0xdc2626), { rx: Math.PI / 2, seg: 12 }); };
    if (k === 'micro' || k === 'clinica') {
      /* [363ª F] pedido: "as extremidades da hélice de giro estão se sobrepondo a tampa. Devem ficar de baixo da tampa." Causa: o rotor ficava
         EM CIMA do corpo (base em hb − 1 cm, topo a 22 % da altura acima disso), dentro da cúpula da tampa, e os tubos inclinados (45°) furavam a
         cúpula. Agora o corpo tem uma CUBA (furo de Ø do rotor + 1,2 cm, com fundo e parede de inox) e o rotor fica todo dentro dela: o topo do
         rotor e dos tubos fica 6 mm abaixo da borda da cuba — a tampa fecha por cima sem encostar. */
      const hb = H * 0.72, R = Math.min(W, D) * 0.36, zc = -D * 0.06, hr = H * 0.24, prof = Math.min(hb - 0.02, hr + 0.012);
      corpoComFuro(P, c, W, D, hb, R + 0.012, zc, prof, branco, metalDS(c, 0xb9bec4, 0.4));
      painel(0, hb * 0.5, D / 2 + 0.005, W * 0.6, hb * 0.5);
      const rotor = P.sub(0, hb - prof + 0.004, zc, {}, (Q) => {
        Q.torno([[0, 0], [R * 0.95, 0], [R * 0.7, H * 0.2], [0, H * 0.22]], 0, 0, 0, al, { seg: 36 });
        const n = k === 'micro' ? 24 : 12, rt = k === 'micro' ? 0.0055 : 0.009, ht = k === 'micro' ? 0.04 : 0.1;
        for (let i = 0; i < n; i++) { const a = i / n * TAU; Q.cil(rt, rt * 0.8, ht, Math.cos(a) * R * 0.72, H * 0.12, Math.sin(a) * R * 0.72, K.plastico(i % 3 ? 0xf5f5f0 : 0xfde68a, 0.3), { ry: -a, rz: 0.78, seg: 10 }); }
        Q.cil(0.008, 0.008, H * 0.08, 0, H * 0.24, 0, cinza);
      }); rotor.userData.rot361 = { eixo: 'y', rel: 1 };
      P.sub(0, hb, -D / 2 + 0.02, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.7, trava: 'trava361', rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {
        Q.add(new T.SphereGeometry(1, 28, 10, 0, TAU, 0, Math.PI / 2), branco, 0, 0, D / 2 - 0.02 + zc, { sx: W * 0.47, sy: H - hb, sz: (D - 0.04) * 0.5 });
        Q.cil(R * 0.45, R * 0.45, 0.003, 0, (H - hb) * 0.96, D / 2 - 0.02 + zc, vidroDS(c, 0x9ad0e6, 0.45), { seg: 24 });
      });
      return;
    }
    if (k === 'refrigerada') {
      const hb = H - 0.06, R = 0.19; corpoComFuro(P, c, W, D, hb, R + 0.14, 0.02, 0.36, branco, metalDS(c, 0x6b7280, 0.5));
      P.caixa(W * 0.9, 0.012, 0.05, 0, 0.03, D / 2 + 0.02, cinza); painel(0, hb - 0.12, D / 2 + 0.005, W * 0.7, 0.14); for (let i = 0; i < 4; i++) P.caixa(0.06, 0.03, 0.06, (i % 2 ? 1 : -1) * W * 0.4, 0.015, (i < 2 ? 1 : -1) * D * 0.4, cinza);
      const rotor = P.sub(0, hb - 0.08, 0.02, {}, (Q) => {
        Q.cil(0.05, 0.06, 0.08, 0, 0.04, 0, al); [0, Math.PI / 2].forEach((a) => Q.caixa(R * 2, 0.02, 0.05, 0, 0.07, 0, al, { ry: a }));
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const b = Q.sub(Math.cos(a) * R * 0.92, 0.07, Math.sin(a) * R * 0.92, { ry: -a }, (B) => { B.torno([[0, -0.16], [0.045, -0.155], [0.055, 0], [0.058, 0.005]], 0, 0, 0, al, { seg: 20 }); B.caixa(0.02, 0.01, 0.12, 0, 0, 0, al); }); b.userData.balde361 = { base: -a }; }
      }); rotor.userData.rot361 = { eixo: 'y', rel: 1 };
      P.sub(0, hb, -D / 2 + 0.03, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.4, trava: 'trava361', rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => { Q.caixa(W * 0.86, 0.06, D * 0.82, 0, 0.03, D * 0.41, branco, { r: 0.015 }); Q.caixa(W * 0.3, 0.025, 0.04, 0, 0.07, D * 0.78, cinza); });
      return;
    }
    if (k === 'cesto') {
      const Rc = 0.66, hc = 0.75, yb = 0.35; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; P.caixa(0.12, yb, 0.12, Math.cos(a) * 0.68, yb / 2, Math.sin(a) * 0.68, K.pintado(0x3a5068)); }
      P.cil(0.72, 0.72, hc + 0.1, 0, yb + (hc + 0.1) / 2, 0, metalDS(c, 0xb9bec4, 0.4), { aberto: true, seg: 40 }); P.cil(0.72, 0.72, 0.01, 0, yb, 0, metalDS(c, 0xb9bec4, 0.4), { seg: 40 });
      P.toro(0.72, 0.02, 0, yb + hc + 0.1, 0, metalDS(c, 0xb9bec4, 0.4), { rx: Math.PI / 2, seg: 40 });
      P.cil(0.05, 0.07, 0.03, 0, yb + 0.018, 0, metalDS(c, 0x9aa1a8, 0.5), { seg: 16 });   /* [378ª] cubo do eixo que gira o cesto */
      const cesto = P.sub(0, yb + 0.03, 0, {}, (Q) => { Q.cil(Rc, Rc, hc, 0, hc / 2, 0, metalDS(c, 0x9aa1a8, 0.5), { aberto: true, seg: 36 }); Q.cil(Rc, Rc, 0.01, 0, 0.005, 0, metalDS(c, 0x9aa1a8, 0.5), { seg: 36 });
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; Q.caixa(0.03, hc, 0.012, Math.cos(a) * (Rc - 0.01), hc / 2, Math.sin(a) * (Rc - 0.01), K.pintado(0x1f2937), { ry: -a }); } Q.cil(0.1, 0.14, 0.12, 0, 0.06, 0, metalDS(c, 0x9aa1a8, 0.5)); });
      cesto.userData.rot361 = { eixo: 'y', rel: 1 };
      P.cilDeitado(0.16, 0.42, 'z', 0.95, 0.25, 0, K.pintado(0x1f6f43)); P.caixa(0.06, 0.4, 0.5, 0.78, 0.2, 0, K.pintado(0x3a5068));
      P.sub(0, yb + hc + 0.12, -0.72, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.5, trava: 'trava361', rotulos: ['abrir a tampa do cesto', 'fechar a tampa'] } }, (Q) => { Q.cil(0.74, 0.74, 0.02, 0, 0.01, 0.72, metalDS(c, 0xb9bec4, 0.4), { seg: 40, thetaL: Math.PI }); });
      P.caixa(0.5, 0.06, 0.05, 0.78, 1.1, 0.469, K.pintado(0x3a5068)); painel(1.0, 1.1, 0.5, 0.3, 0.3); return;   /* [378ª] braço do painel (ficava solto ao lado do tanque) */
    }
    /* roupas */
    const R = W * 0.47, hb = H - 0.03; P.cil(R, R, hb, 0, hb / 2, 0, solidoDS(c, 0xeef0f2, 0.4), { aberto: true, seg: 36 }); P.cil(R, R, 0.01, 0, 0.005, 0, branco, { seg: 36 }); P.add(new T.RingGeometry(R * 0.8, R, 36), solidoDS(c, 0xeef0f2, 0.4), 0, hb, 0, { rx: -Math.PI / 2 });
    const cesto = P.sub(0, hb * 0.25, 0, {}, (Q) => { Q.cil(R * 0.76, R * 0.76, hb * 0.7, 0, hb * 0.35, 0, metalDS(c, 0xd0d4d8, 0.3), { aberto: true, seg: 30 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; Q.caixa(0.012, hb * 0.6, 0.006, Math.cos(a) * R * 0.74, hb * 0.35, Math.sin(a) * R * 0.74, K.plastico(0x9aa0a6), { ry: -a }); } });
    cesto.userData.rot361 = { eixo: 'y', rel: 1 };
    P.sub(0, hb, -R, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.6, trava: 'trava361', rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => Q.cil(R, R, 0.03, 0, 0.015, R, K.plastico(0xdfe3e6), { seg: 36 }));
    P.caixa(0.1, 0.04, 0.04, 0, hb - 0.06, R - 0.01, K.plastico(0x2563eb));
  }

  /* ══════════════ AUTOCLAVE ══════════════ */
  const AUTOC = {
    vertical: { rot: 'Autoclave vertical de laboratório — 75 L, carga por cima', w: 0.6, d: 0.6, h: 1.05 },
    bancada: { rot: 'Autoclave de bancada (consultório) — câmara Ø 25 × 35 cm, 21 L', w: 0.5, d: 0.6, h: 0.42 },
    hospitalar: { rot: 'Autoclave hospitalar de barreira — câmara 66 × 66 × 100 cm (≈ 435 L), 2 portas', w: 1.15, d: 1.5, h: 1.95, duas: true },
    industrial: { rot: 'Autoclave industrial horizontal — Ø 1,5 × 3 m, porta de abertura rápida', w: 3.8, d: 2.0, h: 2.3 },
  };
  function autoclave(P, c, k) {
    const { K, T, W, D, H } = c, inox = metalDS(c, 0xc9ced3, 0.28), inoxE = metalDS(c, 0xaab0b6, 0.45), branco = K.plastico(0xeef0f2, 0.35), escuro = K.plastico(0x1f2328, 0.6);
    const lamp = (x, y, z) => { const m = P.add(new T.SphereGeometry(0.014, 12, 8), brilho(c, 0x334155), x, y, z, { solta: true }); if (m) m.userData.lamp361 = true; };
    const tela = (x, y, z, w, h, ry) => { const m = P.add(new T.PlaneGeometry(w, h), brilho(c, 0x0b1220), x, y, z, { solta: true, ry: ry || 0 }); if (m) m.userData.tela361 = true; };
    const manometro = (x, y, z, r, ry) => { P.cil(r, r, 0.03, x, y, z, inox, { rx: Math.PI / 2, ry: ry || 0, seg: 24 }); P.cil(r * 0.85, r * 0.85, 0.002, x + Math.sin(ry || 0) * 0.016, y, z + Math.cos(ry || 0) * 0.016, K.plastico(0xf8fafc), { rx: Math.PI / 2, ry: ry || 0, seg: 24 }); };
    if (k === 'bancada') {
      const R = 0.135, L = 0.36, yc = H * 0.5, zf = D / 2;
      const xc = -W * 0.1, zt = zf - L - 0.02, Df = zf - zt; P.caixa(W, H, zt + D / 2, 0, H / 2, (zt - D / 2) / 2, branco, { r: 0.02 });   /* parte de trás */
      P.caixa(xc - R + W / 2, H, Df, (-W / 2 + xc - R) / 2, H / 2, zt + Df / 2, branco, { semArred: true }); P.caixa(W / 2 - xc - R, H, Df, (W / 2 + xc + R) / 2, H / 2, zt + Df / 2, branco, { semArred: true });
      P.caixa(2 * R, H - yc - R, Df, xc, (H + yc + R) / 2, zt + Df / 2, branco, { semArred: true }); P.caixa(2 * R, yc - R, Df, xc, (yc - R) / 2, zt + Df / 2, branco, { semArred: true });
      const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath(); const fu = new T.Path(); fu.absarc(-W * 0.1, yc, R, 0, TAU, true); sh.holes.push(fu);
      P.extrudar(sh, 0.012, 0, 0, zf - 0.006, branco);
      P.cilDeitado(R, L, 'z', -W * 0.1, yc, zf - L / 2 - 0.012, inox, { aberto: true, seg: 36 }); P.cil(R, R, 0.004, -W * 0.1, yc, zf - L - 0.012, inoxE, { rx: Math.PI / 2, seg: 36 });
      [-0.05, 0.03].forEach((y) => { P.caixa(R * 1.6, 0.004, L * 0.9, -W * 0.1, yc + y, zf - L / 2 - 0.02, inoxE); for (let i = 0; i < 6; i++) P.caixa(R * 1.4, 0.0045, 0.004, -W * 0.1, yc + y + 0.0005, zf - 0.05 - i * L * 0.14, escuro); });   /* bandejas perfuradas */
      P.sub(-W * 0.1 - R - 0.02, yc, zf + 0.004, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.9, trava: 'trava361', rotulos: ['abrir a porta da autoclave', 'fechar a porta'] } }, (Q) => {
        Q.cil(R + 0.02, R + 0.02, 0.03, R + 0.02, 0, 0.015, inox, { rx: Math.PI / 2, seg: 36 }); Q.cil(R * 0.95, R * 0.95, 0.006, R + 0.02, 0, -0.002, K.borracha ? K.borracha(0x8a1c1c) : escuro, { rx: Math.PI / 2, seg: 36 });
        Q.caixa(0.03, 0.12, 0.03, 2 * R + 0.02, 0, 0.045, escuro, { r: 0.008 }); });
      tela(W * 0.33, H * 0.68, zf + 0.007, 0.12, 0.07); lamp(W * 0.33, H * 0.48, zf + 0.012); manometro(W * 0.33, H * 0.3, zf + 0.004, 0.035);
      return;
    }
    if (k === 'vertical') {
      const R = W * 0.36, hc = H * 0.72; P.cil(R + 0.03, R + 0.03, hc, 0, hc / 2 + 0.06, 0, solidoDS(c, 0xeef0f2, 0.35), { aberto: true, seg: 36 }); P.add(new T.RingGeometry(R, R + 0.03, 36), branco, 0, hc + 0.06, 0, { rx: -Math.PI / 2 }); P.cil(R, R, hc - 0.05, 0, hc / 2 + 0.09, 0, inox, { aberto: true, seg: 36 });
      P.cil(R + 0.04, R + 0.04, 0.06, 0, 0.03, 0, K.pintado(0x334155), { seg: 36 }); P.cil(R, R, 0.004, 0, 0.12, 0, inoxE, { seg: 36 });
      P.cil(R * 0.85, R * 0.85, hc * 0.5, 0, 0.12 + hc * 0.25, 0, inoxE, { aberto: true, seg: 24 });   /* cesto */
      for (let i = 0; i < 10; i++) P.toro(R * 0.85, 0.002, 0, 0.14 + i * hc * 0.05, 0, escuro, { rx: Math.PI / 2, seg: 24 });
      P.sub(0, hc + 0.06, -R - 0.03, { movel: { chave: 'porta', tipo: 'porta', eixo: 'x', angulo: -1.6, trava: 'trava361', rotulos: ['abrir a tampa da autoclave', 'fechar a tampa'] } }, (Q) => {
        Q.add(new T.SphereGeometry(1, 28, 8, 0, TAU, 0, Math.PI / 2), inox, 0, 0, R + 0.03, { sx: R + 0.04, sy: 0.12, sz: R + 0.04 }); Q.cil(R + 0.06, R + 0.06, 0.03, 0, 0, R + 0.03, inox, { seg: 36 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; Q.caixa(0.03, 0.06, 0.03, Math.cos(a) * (R + 0.07), 0.01, R + 0.03 + Math.sin(a) * (R + 0.07), escuro); }   /* manípulos de aperto */
        Q.cil(0.012, 0.012, 0.1, 0, 0.16, R + 0.03, inox); });
      const zf = R + 0.03; tela(0, 0.5, zf + 0.003, 0.14, 0.08); lamp(0.12, 0.5, zf + 0.008); manometro(-0.13, 0.5, zf - 0.005, 0.045);
      return;
    }
    if (k === 'hospitalar') {
      const cw = 0.66, ch = 0.66, cd = 1.0, y0 = 0.75, zc = 0;
      const cb = K.plastico(0xe5e7eb, 0.4), Lz = cd + 0.04; P.caixa(W, 0.25, D, 0, 0.125, 0, K.pintado(0x475569));
      P.caixa((W - cw) / 2, H, Lz, -(W + cw) / 4, H / 2, zc, cb, { semArred: true }); P.caixa((W - cw) / 2, H, Lz, (W + cw) / 4, H / 2, zc, cb, { semArred: true });
      P.caixa(cw, H - y0 - ch, Lz, 0, (H + y0 + ch) / 2, zc, cb, { semArred: true }); P.caixa(cw, y0 - 0.25, Lz, 0, (y0 + 0.25) / 2, zc, cb, { semArred: true });
      [-1, 1].forEach((s) => { const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath(); const fu = new T.Path(); fu.moveTo(-cw / 2, y0); fu.lineTo(-cw / 2, y0 + ch); fu.lineTo(cw / 2, y0 + ch); fu.lineTo(cw / 2, y0); fu.closePath(); sh.holes.push(fu); P.extrudar(sh, 0.03, 0, 0, s * (cd / 2 + 0.035), inox); });
      /* câmara por dentro */
      const dentro = solidoDS(c, 0xbfc5cb, 0.35); [[0, y0 + 0.001, cw, cd, 'h'], [0, y0 + ch - 0.001, cw, cd, 'h']].forEach(([x, y, w, d]) => P.caixa(w - 0.002, 0.002, d, x, y, zc, dentro));
      [-1, 1].forEach((s) => P.caixa(0.002, ch, cd, s * (cw / 2 - 0.001), y0 + ch / 2, zc, dentro));
      for (let j = 0; j < 2; j++) { const y = y0 + 0.08 + j * 0.3; P.caixa(cw * 0.998, 0.012, cd * 0.92, 0, y, zc, inoxE); for (let i = 0; i < 2; i++) { const zb = zc - cd * 0.22 + i * cd * 0.44, wb = cw * 0.8, hb = 0.2, db = cd * 0.38;   /* cestos aramados */
        P.caixa(wb, 0.004, db, 0, y + 0.01, zb, inoxE); [0.012, hb].forEach((yy) => [-1, 1].forEach((t) => { P.caixa(wb, 0.004, 0.004, 0, y + yy, zb + t * db / 2, inoxE); P.caixa(0.004, 0.004, db, t * wb / 2, y + yy, zb, inoxE); }));
          for (let q = 0; q <= 12; q++) [-1, 1].forEach((t) => P.caixa(0.0025, hb, 0.0025, -wb / 2 + q * wb / 12, y + hb / 2, zb + t * db / 2, inoxE)); for (let q = 0; q <= 8; q++) [-1, 1].forEach((t) => P.caixa(0.0025, hb, 0.0025, t * wb / 2, y + hb / 2, zb - db / 2 + q * db / 8, inoxE)); } }   /* cesto aramado */
      [-1, 1].forEach((s, i) => { if (i === 1 && !AUTOC[k].duas) return;
        P.sub(0, y0, s * (cd / 2 + 0.055), { movel: { chave: i ? 'porta2' : 'porta', tipo: 'gaveta', curso: [0, ch + 0.02, 0], trava: 'trava361', rotulos: [i ? 'abrir a porta do lado limpo' : 'abrir a porta (lado sujo)', 'fechar a porta'] } }, (Q) => { Q.caixa(cw + 0.08, ch + 0.06, 0.04, 0, ch / 2, 0, inox, { r: 0.01 }); Q.caixa(cw * 0.5, 0.03, 0.02, 0, ch * 0.2, s * 0.03, escuro); }); });
      P.caixa(0.22, 0.6, 0.05, W / 2 - 0.15, 1.2, cd / 2 + 0.06, escuro); tela(W / 2 - 0.15, 1.35, cd / 2 + 0.086, 0.17, 0.13); lamp(W / 2 - 0.15, 1.12, cd / 2 + 0.09); manometro(-W / 2 + 0.14, 1.6, cd / 2 + 0.06, 0.06);
      return;
    }
    /* industrial horizontal */
    const R = Math.min(D, H) * 0.36, L = W * 0.72, yc = R + 0.35, x0 = -W / 2 + 0.2;
    [0.2, 0.5, 0.8].forEach((f) => P.caixa(0.2, yc - R * 0.5, R * 1.5, x0 + L * f, (yc - R * 0.5) / 2, 0, K.pintado(0x3a5068)));
    P.cilDeitado(R, L, 'x', x0 + L / 2, yc, 0, inox, { aberto: true, seg: 40 }); P.add(new T.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), inox, x0, yc, 0, { sx: R, sy: R * 0.35, sz: R, rz: Math.PI / 2 });   /* [378ª] a escala do tampo estava no eixo trocado: saía um bico achatado em vez de uma calota */
    P.cilDeitado(R * 0.98, L, 'x', x0 + L / 2, yc, 0, inoxE, { aberto: true, seg: 40 });
    [-0.35, 0.35].forEach((z) => P.caixa(L * 0.95, 0.03, 0.04, x0 + L / 2, yc - R * 0.55, z * R, inoxE));   /* trilhos */
    P.caixa(L * 0.6, 0.6, R * 1.1, x0 + L * 0.55, yc - R * 0.55 + 0.33, 0, inoxE, { semArred: true });   /* carrinho com carga */
    P.toro(R + 0.06, 0.06, x0 + L, yc, 0, inox, { ry: Math.PI / 2, seg: 40 });   /* aro de travamento */
    /* [363ª F] "a porta está abrindo para dentro, deve abrir para fora": com +1,9 rad a folha (que vai da dobradiça para −z) girava para −x,
       entrando no vaso; com −1,9 rad ela gira para +x — para fora da câmara, como a porta de abertura rápida real */
    P.sub(x0 + L + 0.06, yc, R + 0.08, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.9, trava: 'trava361', rotulos: ['abrir a porta da autoclave', 'fechar a porta'] } }, (Q) => {
      Q.add(new T.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), inox, 0.04, 0, -(R + 0.08), { sx: R + 0.06, sy: R * 0.3, sz: R + 0.06, rz: -Math.PI / 2 }); Q.cilDeitado(R + 0.07, 0.06, 'x', 0.03, 0, -(R + 0.08), inox, { seg: 40 });
      Q.cilDeitado(0.04, 0.3, 'x', 0.25, 0, -(R + 0.08), escuro); Q.toro(0.2, 0.015, 0.4, 0, -(R + 0.08), escuro, { ry: Math.PI / 2 }); [0, 1, 2].forEach((k) => Q.caixa(0.016, 0.4, 0.016, 0.392, 0, -(R + 0.08), escuro, { rx: k * Math.PI / 3, semArred: true })); });   /* raios do volante */
    P.tubo([[x0 + L * 0.3, yc + R, 0], [x0 + L * 0.3, yc + R + 0.4, 0], [x0 + L * 0.7, yc + R + 0.4, 0], [x0 + L * 0.7, yc + R, 0]], 0.04, K.pintado(0xb45309));
    P.cil(0.04, 0.04, 0.3, x0 + L * 0.5, yc + R + 0.15, 0.2, K.pintado(0xdc2626));   /* válvula de segurança */
    const xp = W / 2 - 0.35; P.caixa(0.5, 1.6, 0.35, xp, 0.8, R + 0.3, K.pintado(0xcbd5e1)); tela(xp, 1.25, R + 0.476, 0.32, 0.22); lamp(xp, 1.02, R + 0.48); manometro(x0 + L * 0.5, yc + R * 0.6, R * 0.85, 0.09, 0);
  }

  /* ══════════════ CORTINA LEVE ══════════════ */
  function estampa(g, w, h, s) {
    const hex = (n) => '#' + n.toString(16).padStart(6, '0'); g.fillStyle = hex(s.cor); g.fillRect(0, 0, w, h); const cs = s.cores || [0xd94f70, 0x3a7d44, 0xf2c94c];
    if (s.est === 'listrada') { for (let i = 0; i < 8; i++) { g.fillStyle = hex(cs[i % cs.length]); g.fillRect(i * w / 8, 0, w / 16, h); } }
    else if (s.est === 'xadrez') { g.globalAlpha = 0.45; for (let i = 0; i < 4; i++) { g.fillStyle = hex(cs[0]); g.fillRect(i * w / 4, 0, w / 8, h); g.fillRect(0, i * h / 4, w, h / 8); } g.globalAlpha = 1; }
    else if (s.est === 'poa') { g.fillStyle = hex(cs[0]); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc((x + (y % 2) * 0.5) * w / 6 + 10, y * h / 6 + 18, 9, 0, Math.PI * 2); g.fill(); } }
    else if (s.est === 'floral') { const flor = (x, y, r, cor) => { g.fillStyle = hex(cor); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, r * 0.5, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(x, y, r * 0.5, 0, Math.PI * 2); g.fill(); };
      g.strokeStyle = hex(cs[1]); g.lineWidth = 4; g.beginPath(); g.moveTo(0, h * 0.8); g.bezierCurveTo(w * 0.3, h * 0.4, w * 0.6, h, w, h * 0.3); g.stroke(); flor(w * 0.25, h * 0.3, 22, cs[0]); flor(w * 0.72, h * 0.7, 18, cs[2]); flor(w * 0.85, h * 0.15, 12, cs[0]); }
    else if (s.est === 'tropical') { for (let i = 0; i < 5; i++) { const x = (i * 97) % w, y = (i * 61) % h, a = i * 1.3; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hex(cs[i % 2]); g.beginPath(); g.ellipse(0, 0, 60, 22, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.stroke(); for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 14, 0); g.lineTo(k * 14 + 10, -18); g.stroke(); } g.restore(); } }
    else if (s.est === 'estrelas') { g.fillStyle = hex(cs[2]); for (let i = 0; i < 9; i++) { const x = (i * 83) % w + 14, y = (i * 47) % h + 14, r = 10 + (i % 3) * 4; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
    else if (s.est === 'geometrica') { g.strokeStyle = hex(cs[0]); g.lineWidth = 5; for (let i = -1; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(k * w / 8, i * h / 4 + (k % 2) * h / 8); g.stroke(); } }
  }
  function cortina(P, c, s) {
    const { T, W, H } = c, hp = H - 0.07, nx = 24, ny = 18, g = new T.PlaneGeometry(W, hp, nx, ny), p = g.attributes.position, dobras = Math.max(3, Math.round(W / 0.12));
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / W + 0.5) * dobras * Math.PI) * 0.025);
    g.computeVertexNormals();
    /* [363ª G] "deve ter mais estampas de desenho da cortina além da branco transparente atual" — estampas desenhadas em canvas (repetem a cada
       ~40 cm de pano): floral, listrada, xadrez, poá, folhagens tropicais, estrelas (quarto infantil) e geométrica */
    let mapa = null; if (s.est && OD() && OD().tex) { mapa = OD().tex(T, 'cort363_' + s.est, 256, 256, (g, w, h) => estampa(g, w, h, s)); if (mapa) { mapa = mapa.clone(); mapa.needsUpdate = true; mapa.wrapS = mapa.wrapT = T.RepeatWrapping; mapa.repeat.set(Math.max(1, W / 0.4), Math.max(1, hp / 0.4)); } }
    const m = mat(c, 'cort361' + s.cor + '_' + s.op + '_' + (s.est || '') + '_' + Math.round(W * 10) + 'x' + Math.round(hp * 10), () => new T.MeshStandardMaterial({ color: mapa ? 0xffffff : s.cor, map: mapa, roughness: 0.95, metalness: 0, side: T.DoubleSide, transparent: s.op < 1, opacity: s.op, depthWrite: s.op >= 0.8 }));
    const v = metalDS(c, 0x9a7b4f, 0.35), o = c.obj || {};
    /* [365ª] "deve ser possível colocar duas cortinas, uma de cada lado, em uma janela, podendo abri-las e fechá-las. O vento deve atuar nas
       cortinas." — par de folhas (padrão; "1 folha inteira" no painel): cada folha é presa na sua ponta do varão e, ao abrir (E ou painel),
       se recolhe para o seu lado franzindo (as argolas correm junto); o vento continua agindo nas duas (menos no pano recolhido). */
    if (o.folhas365 !== 1) {
      const wp = W / 2 + 0.02, nd = Math.max(3, Math.round(wp / 0.12)), k0 = o.cortAberta365 ? 1 : 0;
      [-1, 1].forEach((sd) => { const sb = P.sub(sd * W / 2, 0, 0, { parte: 'cortina365:' + (sd < 0 ? 'e' : 'd') }, (Q) => {
          const g2 = new T.PlaneGeometry(wp, hp, 14, ny), p2 = g2.attributes.position; g2.translate(-sd * wp / 2, 0, 0);
          for (let i = 0; i < p2.count; i++) p2.setZ(i, Math.sin((Math.abs(p2.getX(i)) / wp) * nd * Math.PI) * 0.025); g2.computeVertexNormals();
          const ms = Q.add(g2, m, 0, hp / 2 + 0.01, 0, { solta: true }); if (ms) { ms.userData.vento361 = { hp, k: k0 }; ms.castShadow = false; }
          for (let i = 0; i <= nd; i++) Q.toro(0.02, 0.003, -sd * i * wp / nd, H - 0.03, 0, v, { ry: Math.PI / 2, seg: 12 }); });
        sb.userData.cortina365 = { lado: sd, k: k0 }; sb.scale.set(1 - 0.78 * k0, 1, 1 + 1.3 * k0); });
      P.cilDeitado(0.012, W + 0.2, 'x', 0, H - 0.03, 0, v, { seg: 12 }); [-1, 1].forEach((k) => P.esfera(0.025, k * (W / 2 + 0.11), H - 0.03, 0, v));
      [-1, 1].forEach((k) => P.caixa(0.02, 0.06, 0.05, k * (W / 2 + 0.05), H - 0.03, -0.025, v)); return;
    }
    const mesh = P.add(g, m, 0, hp / 2 + 0.01, 0, { solta: true }); if (mesh) { mesh.userData.vento361 = { hp }; mesh.castShadow = false; } P.cilDeitado(0.012, W + 0.2, 'x', 0, H - 0.03, 0, v, { seg: 12 }); [-1, 1].forEach((k) => P.esfera(0.025, k * (W / 2 + 0.11), H - 0.03, 0, v));
    for (let i = 0; i <= dobras; i++) P.toro(0.02, 0.003, -W / 2 + i * W / dobras, H - 0.03, 0, v, { ry: Math.PI / 2, seg: 12 });
    [-1, 1].forEach((k) => P.caixa(0.02, 0.06, 0.05, k * (W / 2 + 0.05), H - 0.03, -0.025, v));
  }

  /* ══════════════ MOTOR, REDUTOR, EIXO, HÉLICE ══════════════ */
  const MOTOR = {
    m1: { rot: 'Motor trifásico 1 cv (0,75 kW), 4 polos — 1 730 rpm, carcaça 80', w: 0.32, d: 0.17, h: 0.2, rpm: 1730, cv: 1 },
    m5: { rot: 'Motor trifásico 5 cv (3,7 kW), 4 polos — 1 740 rpm, carcaça 112M', w: 0.48, d: 0.26, h: 0.3, rpm: 1740, cv: 5 },
    m20: { rot: 'Motor trifásico 20 cv (15 kW), 4 polos — 1 760 rpm, carcaça 160L', w: 0.78, d: 0.4, h: 0.45, rpm: 1760, cv: 20 },
    m3p2: { rot: 'Motor trifásico 3 cv (2,2 kW), 2 polos — 3 450 rpm, carcaça 90L', w: 0.38, d: 0.2, h: 0.23, rpm: 3450, cv: 3 },
  };
  const YC = { motor361: 0.52, redutor361: 0.4, eixo361: 0.5, helice361: 0.5 };
  /* [365ª] BASE ATÉ O PISO — "o motor trifásico não está ligado às engrenagens de redução (a engrenagem e a hélice não giram); a hélice está
     desalinhada": no exemplo cada peça estava no chão com o eixo numa altura diferente (motor 15,6 cm, redução 10,4, eixo 1,25, hélice 30 cm),
     e o acoplamento exige os eixos na mesma linha. Ao acoplar, a cadeia sobe para o eixo da peça maior — e agora cada peça que subiu ganha
     uma BASE de aço (perfis e chapa) até o piso, como na montagem real, em vez de ficar flutuando; o eixo solto ganha dois mancais nela. */
  function base361(P, c, w, d, x) {
    const o = c.obj || {}, e = num(o.elevacao, 0); if (!o.base361 || e < 0.005) return;
    const fe = c.K.pintado(0x4b5563), ch = c.K.pintado(0x6b7280);
    P.caixa(w, 0.008, d, x || 0, -0.004, 0, ch);   /* chapa de apoio */
    [-1, 1].forEach((s) => [-1, 1].forEach((t) => P.caixa(0.03, e - 0.008, 0.03, (x || 0) + s * (w / 2 - 0.015), -e / 2 - 0.004, t * (d / 2 - 0.015), fe)));   /* pés (cantoneiras) */
    if (e > 0.12) [-1, 1].forEach((t) => P.caixa(w, 0.025, 0.02, x || 0, -e + 0.04, t * (d / 2 - 0.015), fe));   /* travessas */
    P.caixa(w + 0.02, 0.006, d + 0.02, x || 0, -e + 0.003, 0, ch);   /* sapata no piso */
  }
  function motor(P, c) {
    const { K, W, D, H } = c, corpo = K.pintado(c.cor || 0x1f6f43), ls = W * 0.14, yc = H * YC.motor361, R = Math.min(H * 0.42, D * 0.45), xb0 = -W / 2, xb1 = W / 2 - ls, Lb = xb1 - xb0 - W * 0.12, xm = xb0 + W * 0.12 + Lb / 2;
    P.caixa(Lb * 0.85, 0.02, D * 0.92, xm, 0.01, 0, corpo); [-1, 1].forEach((s) => P.caixa(Lb * 0.18, yc - R * 0.7, D * 0.12, xm + s * Lb * 0.3, (yc - R * 0.7) / 2 + 0.01, 0, corpo)); base361(P, c, Lb * 0.9, D * 0.95, xm);
    /* [363ª F] "Dentro do motor trifásico deve ter o induzido e estator e o rotor. além dos bornes para poder fazer as associações estrela e
       triângulo." — a carcaça era um cilindro maciço. Agora: carcaça oca (vista em CORTE com "✂ Ver em corte" no painel: meia carcaça
       aberta), estator de chapas com as cabeças de bobina de cobre nas 2 pontas, rotor de gaiola (barras e anéis de alumínio) preso no eixo e
       girando com ele, rolamentos nas tampas; e a CAIXA DE LIGAÇÃO com tampa que abre (E): 6 bornes U1 V1 W1 / W2 U2 V2 e as 3 plaquetas de
       latão na posição da ligação escolhida (Y = estrela, 380 V; Δ = triângulo, 220 V). */
    const corte = !!(c.obj && c.obj.corte361), lig = (c.obj && c.obj.lig361) || 'triangulo';
    if (corte) { P.add(new c.T.CylinderGeometry(R, R, Lb, 28, 1, true, Math.PI, Math.PI), solidoDS(c, c.cor || 0x1f6f43, 0.5), xm, yc, 0, { rz: Math.PI / 2 }); }
    else P.cilDeitado(R, Lb, 'x', xm, yc, 0, corpo, { tinta: true, seg: 28, aberto: true });
    [-1, 1].forEach((sd) => P.cilDeitado(R * 0.995, 0.006, 'x', xm + sd * (Lb / 2 - 0.003), yc, 0, corpo, { seg: 28 }));   /* tampas (mancais) */
    const Ls = Lb * 0.62, ferroS = metalDS(c, 0x5b636b, 0.45), cobre = metalDS(c, 0xb8642a, 0.35);
    P.add(new c.T.CylinderGeometry(R * 0.93, R * 0.93, Ls, 28, 1, true), ferroS, xm, yc, 0, { rz: Math.PI / 2 });   /* estator (pacote de chapas) */
    P.add(new c.T.CylinderGeometry(R * 0.6, R * 0.6, Ls, 28, 1, true), ferroS, xm, yc, 0, { rz: Math.PI / 2 });
    [-1, 1].forEach((sd) => { P.add(new c.T.RingGeometry(R * 0.6, R * 0.93, 28), ferroS, xm + sd * Ls / 2, yc, 0, { ry: Math.PI / 2 }); P.toro(R * 0.76, R * 0.12, xm + sd * (Ls / 2 + R * 0.1), yc, 0, cobre, { ry: Math.PI / 2, seg: 24 }); });   /* cabeças de bobina */
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.caixa(Ls, R * 0.05, R * 0.05, xm, yc + Math.cos(a) * R * 0.64, Math.sin(a) * R * 0.64, cobre); }   /* lados de bobina nas ranhuras */
    const rotor = P.sub(xm, yc, 0, {}, (Q) => { const al = metalDS(c, 0xc0c6cc, 0.35), rr = R * 0.56; Q.cilDeitado(rr, Ls, 'x', 0, 0, 0, metalDS(c, 0x6b737b, 0.4), { seg: 24 }); [-1, 1].forEach((sd) => Q.cilDeitado(rr * 1.01, R * 0.08, 'x', sd * (Ls / 2 + R * 0.04), 0, 0, al, { seg: 24 }));
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; Q.caixa(Ls, rr * 0.08, rr * 0.08, 0, Math.cos(a) * rr * 0.97, Math.sin(a) * rr * 0.97, al, { rx: a }); }
      Q.cilDeitado(R * 0.16, Lb + 0.004, 'x', 0, 0, 0, metalDS(c, 0xc9ced3, 0.25), { seg: 14 }); });
    rotor.userData.rot361 = { eixo: 'x', rel: 1 };
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; if (corte && Math.sin(a) > -0.05) continue; P.caixa(Lb * 0.96, 0.008, R * 0.12, xm, yc + Math.sin(a) * (R + R * 0.05), Math.cos(a) * (R + R * 0.05), corpo, { rx: -a }); }
    P.cilDeitado(R * 1.02, 0.02, 'x', xb1 - 0.01, yc, 0, corpo, { seg: 28 }); P.cilDeitado(R * 0.3, 0.03, 'x', xb1 + 0.012, yc, 0, metalDS(c, 0x8a9098, 0.4));
    /* tampa defletora com grade (a ventoinha aparece entre os anéis) */
    const xt = xb0 + W * 0.06; P.cilDeitado(R * 1.03, W * 0.12, 'x', xt, yc, 0, corpo, { aberto: true, seg: 28 });
    for (let i = 1; i <= 4; i++) P.toro(R * 1.03 * i / 4.4, 0.0025, xb0 + 0.002, yc, 0, K.plastico(0x111111), { ry: Math.PI / 2, seg: 24 });
    [0, Math.PI / 2].forEach((a) => P.caixa(0.004, R * 2, 0.006, xb0 + 0.002, yc, 0, K.plastico(0x111111), { rx: a }));
    const vent = P.sub(xb0 + W * 0.05, yc, 0, {}, (Q) => { Q.cilDeitado(R * 0.2, 0.03, 'x', 0, 0, 0, K.plastico(0x222222)); Q.cilDeitado(R * 0.1, W * 0.12, 'x', W * 0.055, 0, 0, metalDS(c, 0xc9ced3, 0.25), { seg: 10 }); /* [378ª] ponta de eixo da ventoinha */ for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; Q.caixa(0.02, R * 0.75, 0.004, 0, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, K.plastico(0x222222), { rx: a }); } });
    vent.userData.rot361 = { eixo: 'x', rel: 1 };
    const eixo = P.sub(xb1, yc, 0, {}, (Q) => { const r = R * 0.16; Q.cilDeitado(r, ls, 'x', ls / 2, 0, 0, metalDS(c, 0xc9ced3, 0.25), { seg: 16 }); Q.caixa(ls * 0.6, r * 0.5, r * 0.5, ls * 0.6, r * 0.9, 0, metalDS(c, 0x9aa0a6, 0.3)); Q.caixa(0.0008, r * 1.7, r * 0.36, ls + 0.0004, 0, 0, K.pintado(0xf59e0b)); /* [378ª] risco de tinta no topo do eixo, para ver o giro (era um quadrado maior do que o eixo, com as quinas para fora) */ });
    eixo.userData.rot361 = { eixo: 'x', rel: 1 };
    { const bx = xm + Lb * 0.1, bw = Lb * 0.3, bh = R * 0.44, bd = R * 0.6, by = yc + R - 0.004, e = 0.003;   /* caixa de ligação (fundo + 4 paredes) */
      P.caixa(bw, e, bd, bx, by + e / 2, 0, corpo); [-1, 1].forEach((sd) => { P.caixa(bw, bh, e, bx, by + bh / 2, sd * (bd / 2 - e / 2), corpo); P.caixa(e, bh, bd - 2 * e, bx + sd * (bw / 2 - e / 2), by + bh / 2, 0, corpo); });
      const bloco = K.plastico(0x7a2e12, 0.5), lat = metalDS(c, 0xc9a54a, 0.3), dx = bw * 0.22, dz = bd * 0.2, yb = by + e + 0.008;
      P.caixa(bw * 0.8, 0.008, bd * 0.7, bx, by + e + 0.004, 0, bloco);
      const pos = { U1: [-1, -1], V1: [0, -1], W1: [1, -1], W2: [-1, 1], U2: [0, 1], V2: [1, 1] };
      Object.keys(pos).forEach((k) => { const [i, j] = pos[k]; P.cil(0.0035, 0.0035, 0.012, bx + i * dx, yb + 0.006, j * dz, lat, { seg: 8 }); P.cil(0.006, 0.006, 0.003, bx + i * dx, yb + 0.0105, j * dz, lat, { seg: 6 }); });
      const ponte = (a, b) => { const [i1, j1] = pos[a], [i2, j2] = pos[b], x1 = bx + i1 * dx, z1 = j1 * dz, x2 = bx + i2 * dx, z2 = j2 * dz; P.caixa(Math.hypot(x2 - x1, z2 - z1) + 0.012, 0.0015, 0.008, (x1 + x2) / 2, yb + 0.0085, (z1 + z2) / 2, lat, { ry: -Math.atan2(z2 - z1, x2 - x1) }); };
      if (lig === 'estrela') { ponte('W2', 'U2'); ponte('U2', 'V2'); } else { ponte('U1', 'W2'); ponte('V1', 'U2'); ponte('W1', 'V2'); }
      P.sub(bx, by + bh, -bd / 2, { movel: { chave: 'caixa363', tipo: 'porta', eixo: 'x', angulo: -1.8, rotulos: ['abrir a caixa de ligação', 'fechar a caixa de ligação'] } }, (Q) => { Q.caixa(bw + 0.004, e, bd + 0.004, 0, e / 2, bd / 2, corpo); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => Q.cil(0.003, 0.003, 0.002, i * bw * 0.4, e + 0.001, bd / 2 + j * bd * 0.4, metalDS(c, 0xc9ced3, 0.3), { seg: 6 })); }); }
    { const pw = Math.max(0.05, Lb * 0.16), ph = pw * 0.6; P.caixa(pw + 0.006, ph + 0.006, R * 0.14, xm, yc, R + R * 0.05, corpo); P.caixa(pw, ph, 0.002, xm, yc, R + R * 0.12 + 0.0008, metalDS(c, 0xd6d9dc, 0.3)); }   /* placa de identificação — [378ª] sobre um ressalto da carcaça (uma aleta cruzava a placa no meio) */
    P.cilDeitado(0.012, 0.03, 'z', xm + Lb * 0.1, yc + R + R * 0.22, R * 0.32, K.borracha ? K.borracha(0x111111) : K.plastico(0x111111));   /* prensa-cabo */
  }
  function engrenagem(T, z, m, larg) {
    const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, p = TAU / z, s = new T.Shape();
    for (let i = 0; i < z; i++) { const a = i * p; const pts = [[rf, a], [ra, a + 0.32 * p], [ra, a + 0.5 * p], [rf, a + 0.82 * p]]; pts.forEach(([rr, aa], j) => { const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); }); }
    s.closePath(); const fu = new T.Path(); fu.absarc(0, 0, Math.max(m * 1.5, rf * 0.25), 0, TAU, true); s.holes.push(fu);
    const g = new T.ExtrudeGeometry(s, { depth: larg, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -larg / 2); g.rotateY(Math.PI / 2); return g;
  }
  const RED = { r3: { rot: 'Caixa de redução 1:3 (2 estágios coaxiais)', i: 3 }, r5: { rot: 'Caixa de redução 1:5 (2 estágios coaxiais)', i: 5 }, r10: { rot: 'Caixa de redução 1:10 (2 estágios coaxiais)', i: 10 } };
  const dentes = (i) => { const z1 = 12, z2 = Math.round(z1 * Math.sqrt(i)); return { z1, z2, real: Math.pow(z2 / z1, 2) }; };
  function redutor(P, c, k) {
    const { K, T, W, D, H, obj } = c, tr = !!(obj && obj.transp361), { z1, z2 } = dentes(RED[k].i), yc = H * YC.redutor361;
    const mod = Math.min((H * 0.6 - 0.012) * 2 / (z1 + 2 * z2 + 2), (yc - 0.012) * 2 / (z2 + 2)), a = mod * (z1 + z2) / 2, larg = D * 0.22;
    const casca = tr ? vidroDS(c, 0xbfe3f0, 0.18) : K.pintado(c.cor || 0x2f5d8a), t = 0.006;
    P.caixa(W, t, D, 0, t / 2, 0, casca, { semArred: true }); P.caixa(W, t, D, 0, H - t / 2, 0, casca, { semArred: true });
    [-1, 1].forEach((s) => { P.caixa(W, H - 2 * t, t, 0, H / 2, s * (D / 2 - t / 2), casca, { semArred: true }); P.caixa(t, H - 2 * t, D - 2 * t, s * (W / 2 - t / 2), H / 2, 0, casca, { semArred: true }); });
    if (tr) { const ar = K.pintado(0x1e3a5f); [[0, t / 2, W, D], [0, H - t / 2, W, D]].forEach(([x, y, w, d]) => { P.caixa(w, 0.004, 0.006, x, y, d / 2, ar); P.caixa(w, 0.004, 0.006, x, y, -d / 2, ar); P.caixa(0.006, 0.004, d, w / 2, y, 0, ar); P.caixa(0.006, 0.004, d, -w / 2, y, 0, ar); }); }   /* arestas visíveis */
    [-1, 1].forEach((s) => P.caixa(W * 0.25, 0.012, D * 1.25, s * W * 0.3, 0.006, 0, K.pintado(0x2f5d8a))); base361(P, c, W * 0.85, D * 1.25, 0);
    P.cil(0.012, 0.012, 0.02, W * 0.3, H + 0.01, 0, K.plastico(0xdc2626));   /* respiro */
    P.cil(0.012, 0.012, 0.004, -W * 0.3, H * 0.25, D / 2 + 0.002, vidroDS(c, 0xfbbf24, 0.7), { rx: Math.PI / 2 });   /* visor de óleo */
    const aco = metalDS(c, 0xbfc4ca, 0.3), bronze = metalDS(c, 0xb08d57, 0.35), rs = Math.max(0.008, mod * 2.2);
    [[-W / 2, yc], [W / 2, yc]].forEach(([x, y]) => P.toro(rs * 1.6, rs * 0.4, x, y, 0, K.plastico(0x111111), { ry: Math.PI / 2 }));
    const xa = -W * 0.2, xb = W * 0.2;
    /* [363ª F] "Devem ser de acordo com o número de dentes e não devem patinar" — a relação de giro já vinha do número de dentes, mas a FASE
       inicial dos dentes era arbitrária (só a 2ª engrenagem tinha meio passo de giro): no ponto de contato, dente entrava em dente e a
       imagem parecia escorregar. Agora cada par começa engrenado: na linha dos centros, um tem o MEIO DO VÃO e o outro o MEIO DO DENTE (o
       dente do perfil fica centrado em 0,41 passo; o vão em 0,91 passo). */
    const fase = (z, ang, vao) => { const p = TAU / z; return ang - (vao ? 0.91 : 0.41) * p; }, CIMA = Math.PI / 2, BAIXO = -Math.PI / 2;
    const ent = P.sub(0, yc, 0, {}, (Q) => { Q.cilDeitado(rs, W * 0.3 + 0.04, 'x', -W / 2 + (W * 0.3 + 0.04) / 2 - 0.04, 0, 0, aco); Q.add(engrenagem(T, z1, mod, larg), aco, xa, 0, 0, { rx: fase(z1, CIMA, true) }); Q.caixa(0.03, rs * 0.5, rs * 0.5, -W / 2 - 0.02, rs * 0.9, 0, aco); });
    ent.userData.rot361 = { eixo: 'x', rel: 1 };
    const s1 = Math.sqrt(dentes(RED[k].i).real);
    const inter = P.sub(0, yc + a, 0, {}, (Q) => { Q.cilDeitado(rs * 0.9, W * 0.6, 'x', 0, 0, 0, aco); Q.add(engrenagem(T, z2, mod, larg), bronze, xa, 0, 0, { rx: fase(z2, BAIXO, false) }); Q.add(engrenagem(T, z1, mod, larg), aco, xb, 0, 0, { rx: fase(z1, BAIXO, true) }); });
    inter.userData.rot361 = { eixo: 'x', rel: -1 / s1 };
    const sai = P.sub(0, yc, 0, {}, (Q) => { Q.cilDeitado(rs * 1.2, W * 0.3 + 0.04, 'x', W / 2 - (W * 0.3 + 0.04) / 2 + 0.04, 0, 0, aco); Q.add(engrenagem(T, z2, mod, larg), bronze, xb, 0, 0, { rx: fase(z2, CIMA, false) }); Q.caixa(0.03, rs * 0.6, rs * 0.6, W / 2 + 0.02, rs * 1.1, 0, aco); });
    sai.userData.rot361 = { eixo: 'x', rel: 1 / (s1 * s1) };
  }
  const EIXO = { e05: { rot: 'Eixo de aço 0,5 m × Ø 25 mm (com chaveta)', w: 0.5, r: 0.0125 }, e1: { rot: 'Eixo de aço 1 m × Ø 30 mm (com chaveta)', w: 1, r: 0.015 }, e2: { rot: 'Eixo de aço 2 m × Ø 40 mm (com chaveta)', w: 2, r: 0.02 }, e1m: { rot: 'Eixo 1 m × Ø 30 mm com 2 mancais de rolamento', w: 1, r: 0.015, mancal: true } };
  function eixo(P, c, k) {
    const { K, W, H } = c, s = EIXO[k], yc = H * YC.eixo361, r = s.mancal ? s.r : Math.min(s.r, H / 2), aco = metalDS(c, 0xc9ced3, 0.25);
    const sb = P.sub(0, yc, 0, {}, (Q) => { Q.cilDeitado(r, W, 'x', 0, 0, 0, aco, { seg: 16 }); [-1, 1].forEach((t) => Q.caixa(0.05, r * 0.5, r * 0.5, t * (W / 2 - 0.03), r * 0.9, 0, metalDS(c, 0x9aa0a6, 0.3))); Q.caixa(0.004, r * 2.1, r * 2.1, 0, 0, 0, K.pintado(0xf59e0b)); });
    sb.userData.rot361 = { eixo: 'x', rel: 1 };
    if (!s.mancal && c.obj && c.obj.base361 && num(c.obj.elevacao, 0) > 0.005) { const fe = K.pintado(0x374151);   /* eixo solto numa base: dois mancais de pé */
      [-1, 1].forEach((t) => { const x = t * W * 0.3; P.cilDeitado(r * 2.6, 0.035, 'x', x, yc, 0, fe, { seg: 20 }); const el = num(c.obj.elevacao, 0), y0 = -el, y1 = yc - r * 2.4; P.caixa(0.035, y1 - y0, 0.06, x, (y0 + y1) / 2, 0, fe); P.caixa(0.05, 0.008, 0.13, x, -num(c.obj.elevacao, 0) + 0.004, 0, fe); }); }
    if (s.mancal) [-1, 1].forEach((t) => { const x = t * W * 0.3, fe = K.pintado(0x374151); P.caixa(0.04, 0.012, 0.13, x, 0.006, 0, fe); P.caixa(0.035, yc - 0.012, 0.06, x, (yc - 0.012) / 2 + 0.012, 0, fe); P.cilDeitado(r * 2.6, 0.035, 'x', x, yc, 0, fe, { seg: 20 }); });
  }
  const HEL = {
    vent3: { rot: 'Hélice de ventilação 3 pás Ø 60 cm (alumínio)', d: 0.6, n: 3, corda: 0.16, passo: 0.45, cor: 0xb8bec4, cubo: 0.06 },
    naval3: { rot: 'Hélice naval 3 pás Ø 40 cm (bronze)', d: 0.4, n: 3, corda: 0.14, passo: 0.6, cor: 0xb08d57, cubo: 0.05 },
    aero2: { rot: 'Hélice aeronáutica 2 pás Ø 1,2 m (madeira)', d: 1.2, n: 2, corda: 0.09, passo: 0.35, cor: 0x9a6a3c, cubo: 0.05, torcida: true },
    axial6: { rot: 'Hélice axial 6 pás Ø 50 cm (exaustor)', d: 0.5, n: 6, corda: 0.1, passo: 0.5, cor: 0x4b5563, cubo: 0.07 },
  };
  function helice(P, c, k) {
    const { K, W, D, H } = c, s = HEL[k], R = Math.min(D, H) / 2, yc = H * YC.helice361, m = k === 'aero2' ? K.madeira(s.cor) : metalDS(c, s.cor, 0.3), rc = s.cubo * (R / (s.d / 2));
    const h = P.sub(0, yc, 0, {}, (Q) => {
      Q.cilDeitado(rc, W, 'x', 0, 0, 0, m, { seg: 18 }); Q.add(new c.T.SphereGeometry(rc, 16, 8, 0, TAU, 0, Math.PI / 2), m, W / 2, 0, 0, { rz: -Math.PI / 2 });
      for (let i = 0; i < s.n; i++) { const fi = i / s.n * TAU;
        /* [363ª F] "As pás da hélice não devem ficar voando, devem ficar ligadas a parte central" — a raiz da pá começava exatamente na
           superfície do cubo: com o ângulo de passo, os cantos da raiz ficavam fora do cilindro (frestas de até 1 cm). Agora a raiz entra
           até a metade do raio do cubo e há um colar de fixação em volta de cada pá. */
        Q.cil(rc * 0.42, rc * 0.42, rc * 0.5, 0, Math.cos(fi) * rc * 1.05, Math.sin(fi) * rc * 1.05, m, { rx: fi, seg: 12 });
        if (s.torcida) for (let j = 0; j < 4; j++) { const r0 = j ? rc + (R - rc) * j / 4 : rc * 0.5, r1 = rc + (R - rc) * (j + 1) / 4, rm = (r0 + r1) / 2, cor = s.corda * (1 - j * 0.15) * (R / (s.d / 2)); Q.caixa(0.012, r1 - r0 + 0.002, cor, 0, Math.cos(fi) * rm, Math.sin(fi) * rm, m, { rx: fi, ry: s.passo * (1 - j * 0.18) }); }
        else { const rm = (rc * 0.5 + R) / 2, cor = s.corda * (R / (s.d / 2)); Q.caixa(0.006, R - rc * 0.5, cor, 0, Math.cos(fi) * rm, Math.sin(fi) * rm, m, { rx: fi, ry: s.passo }); Q.cil(cor / 2, cor / 2, 0.006, 0, Math.cos(fi) * (R - cor * 0.3), Math.sin(fi) * (R - cor * 0.3), m, { rx: fi, ry: s.passo, rz: Math.PI / 2, seg: 14 }); }
      } });
    h.userData.rot361 = { eixo: 'x', rel: 1 };
  }

  /* ══════════════ RUNTIME: giro, acoplamento, som, vento, autoclave ══════════════ */
  const ST = { cen: {}, mot: {}, auto: {}, rpm: {}, escala: {}, lig: [], nos: [], ultScan: 0, ultAcopl: 0, tempo: 0 };
  const mapa = () => { const V = window.View3D; return (V && V._map) || (window.MapView && MapView._map) || null; };
  const objPorId = (id) => { const m = mapa(); return m && m.objects ? m.objects.find((o) => o.id === id) : null; };
  const medida = (o) => { const d = OD() && OD().REG[o.tipo]; const mm = d && d.modelos[OD().modeloDe(o)]; return { W: num(o.largura, mm ? mm.w : 0.3), H: num(o.altura, mm ? mm.h : 0.3), D: num(o.profundidade, mm ? mm.d : 0.3) }; };
  /* pontas de acoplamento (entrada/saída) no mundo: [x, y(altura), z, ângulo] */
  function pontas(o) {
    if (!YC[o.tipo]) return null; const { W, H } = medida(o), rot = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), cs = Math.cos(rot), sn = Math.sin(rot), y = num(o.elevacao, 0) + H * YC[o.tipo];
    const p = (lx) => [num(o.x, 0) + lx * cs, y, num(o.y, 0) - lx * sn];
    return { ent: o.tipo === 'motor361' ? null : p(-W / 2), sai: o.tipo === 'helice361' ? null : p(W / 2), rot, piso: o.piso || 0 };
  }
  const relacao = (o) => (o.tipo === 'redutor361' ? 1 / dentes((RED[OD().modeloDe(o)] || RED.r5).i).real : 1);
  function acoplar() {   /* árvore de acoplamentos a partir dos motores */
    const m = mapa(); ST.lig = []; if (!m || !m.objects) return;
    const els = m.objects.filter((o) => YC[o.tipo]), pt = new Map(); els.forEach((o) => pt.set(o.id, pontas(o)));
    const usados = new Set(), fila = els.filter((o) => o.tipo === 'motor361');
    fila.forEach((o) => usados.add(o.id));
    for (let i = 0; i < fila.length; i++) {
      const pai = fila[i], pp = pt.get(pai.id); if (!pp || !pp.sai) continue;
      const filho = els.find((o) => { if (usados.has(o.id)) return false; const q = pt.get(o.id); if (!q || !q.ent || q.piso !== pp.piso) return false; const d = Math.hypot(q.ent[0] - pp.sai[0], q.ent[2] - pp.sai[2]), dy = Math.abs(q.ent[1] - pp.sai[1]); return d < 0.04 && dy < 0.03 && Math.cos(q.rot - pp.rot) > 0.995; });
      if (filho) { usados.add(filho.id); ST.lig.push([filho.id, pai.id]); fila.push(filho); }
    }
  }
  function rpmMotorAlvo(o) { const s = MOTOR[OD().modeloDe(o)] || MOTOR.m5; return o.ligado361 ? s.rpm * cl(num(o.hz361, 60), 0, 60) / 60 * (o.sentido361 === -1 ? -1 : 1) : 0; }
  let RE_TIPOS = null; const reTipos = () => RE_TIPOS || (RE_TIPOS = new RegExp('^(' + Object.keys(TIPOS).join('|') + ')$'));
  function scan(eng) {
    ST.nos = []; const m = mapa(); if (!eng || !eng._group || !m) return; const porId = new Map((m.objects || []).map((o) => [o.id, o]));
    eng._group.children.forEach((r) => { const id = r.userData && r.userData.odObjId; if (!id) return; const o = porId.get(id); if (!o || !TIPOS[o.tipo]) return;
      const ent = { root: r, obj: o, rot: [], baldes: [], lamp: [], tela: [], pano: [] };
      r.traverse((x) => { const u = x.userData || {}; if (u.rot361) ent.rot.push(x); if (u.balde361) ent.baldes.push(x); if (u.lamp361) ent.lamp.push(x); if (u.tela361) ent.tela.push(x); if (u.vento361) ent.pano.push(x); if (u.odMovel && u.odMovel.trava) u.odMovel.obj = u.odMovel.obj || o; });
      if (ent.rot.length || ent.lamp.length || ent.tela.length || ent.pano.length) ST.nos.push(ent); });
  }
  /* — centrífuga — */
  const cenSt = (o) => ST.cen[o.id] || (ST.cen[o.id] = { rodando: false, rpm: 0, fim: 0 });
  const tampaAberta = (o) => { const a = o.abertos || {}; return Object.keys(a).some((k) => /^(tampa|porta)/.test(k) && a[k]); };
  function centrifugaIniciar(o, ligar) {
    const s = cenSt(o); if (ligar === undefined) ligar = !s.rodando;
    if (ligar) { if (tampaAberta(o)) { toast('🔒 Feche a tampa antes de iniciar (trava de segurança da centrífuga).', 'error'); return false; } const mx = (CENT[OD().modeloDe(o)] || CENT.clinica).rpm; s.alvo = cl(num(o.rpm361, mx), 100, mx); s.rodando = true; s.fim = ST.tempo + cl(num(o.tempo361, 5), 0.1, 99) * 60; o.trava361 = true; toast('▶ Centrífuga: ' + Math.round(s.alvo).toLocaleString('pt-BR') + ' rpm por ' + num(o.tempo361, 5) + ' min'); }
    else { s.rodando = false; toast('■ Centrífuga parando — a tampa destrava quando o rotor parar.'); }
    return true;
  }
  /* — autoclave: programas e física do vapor saturado — */
  const PROG = { 134: { rot: '134 °C — 4 min (instrumentais embalados)', T: 134, est: 4, vac: true, sec: 15 }, 121: { rot: '121 °C — 20 min (tecidos, borrachas)', T: 121, est: 20, vac: true, sec: 15 },
    prion: { rot: '134 °C — 18 min (príon)', T: 134, est: 18, vac: true, sec: 15 }, liquidos: { rot: 'Líquidos 121 °C — 20 min, exaustão lenta, sem vácuo', T: 121, est: 20, vac: false, sec: 0, exa: 15 }, bowie: { rot: 'Teste Bowie-Dick (134 °C — 3,5 min)', T: 134, est: 3.5, vac: true, sec: 1 } };
  const SAT = [[1.013, 100], [1.5, 111.4], [2.0, 120.2], [2.5, 127.4], [3.0, 133.5], [3.5, 138.9]];
  const tSat = (pa) => { if (pa <= SAT[0][0]) return 100 - (SAT[0][0] - pa) * 40; for (let i = 1; i < SAT.length; i++) if (pa <= SAT[i][0]) { const [p0, t0] = SAT[i - 1], [p1, t1] = SAT[i]; return t0 + (t1 - t0) * (pa - p0) / (p1 - p0); } return SAT[SAT.length - 1][1]; };
  const pSat = (T) => { for (let i = 1; i < SAT.length; i++) if (T <= SAT[i][1]) { const [p0, t0] = SAT[i - 1], [p1, t1] = SAT[i]; return p0 + (p1 - p0) * (T - t0) / (t1 - t0); } return 3.5; };
  function fases(pr) {   /* [nome, duração (min), função(f) → pressão manométrica (bar)] */
    const pg = pSat(pr.T) - 1.013, F = [];
    if (pr.vac) for (let i = 0; i < 3; i++) { F.push(['Vácuo pulsado ' + (i + 1) + '/3 — retira o ar', 1.5, (f) => (i ? 0.3 : 0) + (-0.85 - (i ? 0.3 : 0)) * Math.min(1, f * 1.3)]); F.push(['Injeção de vapor ' + (i + 1) + '/3', 1, (f) => -0.85 + 1.15 * f]); }
    else F.push(['Purga do ar com vapor', 3, (f) => 0.1 * f]);
    F.push(['Aquecimento até ' + pr.T + ' °C', 4, (f) => (pr.vac ? 0.3 : 0.1) + (pg - (pr.vac ? 0.3 : 0.1)) * f]);
    F.push(['Esterilização a ' + pr.T + ' °C', pr.est, () => pg]);
    F.push(['Exaustão do vapor' + (pr.exa ? ' (lenta, para os líquidos não ferverem)' : ''), pr.exa || 3, (f) => pg * (1 - f)]);
    if (pr.sec) F.push(['Secagem a vácuo', pr.sec, (f) => -0.8 * Math.min(1, f * 6)]);
    F.push(['Arejamento (entra ar filtrado)', 2, (f) => (pr.sec ? -0.8 : 0) * (1 - f)]);
    return F;
  }
  const autoSt = (o) => ST.auto[o.id] || (ST.auto[o.id] = { ativo: false, t: 0, hist: [] });
  function autoclaveEstado(o) {
    const s = autoSt(o); if (!s.ativo) return { fase: s.fim ? '✔ Ciclo concluído — pode abrir a porta' : 'Pronta (porta ' + (tampaAberta(o) ? 'aberta' : 'fechada') + ')', p: 0, T: s.Tult != null ? s.Tult : 25, resta: 0, k: -1 };
    const pr = PROG[o.prog361] || PROG[134], F = fases(pr); let t = s.t / 60, k = 0; for (; k < F.length && t > F[k][1]; k++) t -= F[k][1];
    if (k >= F.length) return { fase: 'fim', p: 0, T: 80, resta: 0, k };
    const f = t / F[k][1], p = F[k][2](f), nome = F[k][0], Tv = /Vácuo|Injeção|Purga/.test(nome) ? 95 + 10 * (p + 0.85) / 1.15 : /Secagem/.test(nome) ? 105 - 20 * f : /Arejamento/.test(nome) ? 85 - 10 * f : tSat(p + 1.013);
    const resta = F.slice(k).reduce((a, x) => a + x[1], 0) - t; return { fase: nome, p, T: Tv, resta, k };
  }
  function autoclaveIniciar(o, ligar) {
    const s = autoSt(o); if (ligar === undefined) ligar = !s.ativo;
    if (ligar) { if (tampaAberta(o)) { toast('🔒 Feche a(s) porta(s) para iniciar o ciclo.', 'error'); return false; } s.ativo = true; s.t = 0; s.hist = []; s.fim = false; o.trava361 = true; toast('▶ Autoclave: ' + (PROG[o.prog361] || PROG[134]).rot + ' — porta travada'); }
    else { s.ativo = false; s.fim = false; s.abortado = true; toast('■ Ciclo abortado — despressurizando; a porta destrava.', 'error'); setTimeout(() => { o.trava361 = false; }, 1500); }
    return true;
  }
  /* — som (WebAudio): uma voz por objeto ligado perto da câmera — */
  const SOM = { ctx: null, vozes: new Map(), pend: false };
  function ctxAudio() {
    if (SOM.ctx) return SOM.ctx; const A = window.AudioFX && AudioFX._ctx; if (A) return (SOM.ctx = A);
    if (!SOM.pend) { SOM.pend = true; const f = () => { try { if (!SOM.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) SOM.ctx = (window.AudioFX && AudioFX._ctx) || new AC(); } if (SOM.ctx && SOM.ctx.state === 'suspended') SOM.ctx.resume(); } catch (e) { /* ignora */ } }; ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, f, { capture: true })); }
    return null;
  }
  function ruido(A) { if (SOM.buf) return SOM.buf; const n = A.sampleRate * 2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5 + (Math.random() * 2 - 1) * 0.15; } return (SOM.buf = b); }
  function voz(A, id) {
    let v = SOM.vozes.get(id); if (v) return v;
    let dest = A.destination; try { const d = window.AudioFX && AudioFX.destino && AudioFX._ctx === A ? AudioFX.destino('efeitos') : null; if (d) dest = d; } catch (e) { /* ignora */ }
    const g = A.createGain(); g.gain.value = 0; g.connect(dest);
    const hum = A.createOscillator(); hum.type = 'sawtooth'; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; const gh = A.createGain(); gh.gain.value = 0.25; hum.connect(lp); lp.connect(gh); gh.connect(g);
    const h2 = A.createOscillator(); h2.type = 'sine'; const g2 = A.createGain(); g2.gain.value = 0.08; h2.connect(g2); g2.connect(g);
    const tom = A.createOscillator(); tom.type = 'triangle'; const gt = A.createGain(); gt.gain.value = 0.12; tom.connect(gt); gt.connect(g);
    const nz = A.createBufferSource(); nz.buffer = ruido(A); nz.loop = true; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8; const gn = A.createGain(); gn.gain.value = 0.5; nz.connect(bp); bp.connect(gn); gn.connect(g);
    [hum, h2, tom, nz].forEach((x) => x.start());
    v = { g, hum, h2, tom, bp, gh, gt, gn, ult: 0 }; SOM.vozes.set(id, v); return v;
  }
  function soar(lista, cam) {   /* lista: [{ id, pos, amp, hz, rps, pas, ar, chiado }] */
    const A = ctxAudio(); if (!A || A.state !== 'running') return; const t = A.currentTime, ativos = new Set();
    lista.sort((a, b) => a.d - b.d).slice(0, 4).forEach((s) => { const v = voz(A, s.id); ativos.add(s.id); const vol = s.amp / (1 + Math.pow(s.d / 2.2, 2));
      v.g.gain.setTargetAtTime(vol, t, 0.08); v.hum.frequency.setTargetAtTime(Math.max(20, s.hz * 2), t, 0.1); v.h2.frequency.setTargetAtTime(Math.max(40, s.hz * 4), t, 0.1);
      v.tom.frequency.setTargetAtTime(Math.max(20, s.rps * s.pas), t, 0.1); v.gt.gain.setTargetAtTime(s.tom != null ? s.tom : 0.12, t, 0.1); v.gh.gain.setTargetAtTime(s.zumbido != null ? s.zumbido : 0.25, t, 0.1);
      v.bp.frequency.setTargetAtTime(cl(s.ar, 80, 9000), t, 0.1); v.gn.gain.setTargetAtTime(s.ruido != null ? s.ruido : 0.5, t, 0.1); v.ult = t; });
    SOM.vozes.forEach((v, id) => { if (!ativos.has(id)) { v.g.gain.setTargetAtTime(0, t, 0.15); if (t - v.ult > 3) { try { [v.hum, v.h2, v.tom].forEach((x) => x.stop()); v.g.disconnect(); } catch (e) { /* ignora */ } SOM.vozes.delete(id); } } });
    void cam;
  }
  /* — telas e lâmpadas das autoclaves — */
  function telaAutoclave(mesh, o, e, T) {
    if (!mesh.userData.cv361) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; mesh.material = new T.MeshBasicMaterial({ map: tx }); mesh.userData.cv361 = cv; mesh.userData.tx361 = tx; }
    const cv = mesh.userData.cv361, g = cv.getContext('2d'); g.fillStyle = '#0b1220'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#38bdf8'; g.font = 'bold 18px monospace'; g.fillText(e.T.toFixed(1) + ' °C', 12, 30); g.fillStyle = '#fbbf24'; g.fillText((e.p >= 0 ? '+' : '') + e.p.toFixed(2) + ' bar', 132, 30);
    g.fillStyle = '#e2e8f0'; g.font = '13px sans-serif'; const f = e.fase.length > 34 ? e.fase.slice(0, 33) + '…' : e.fase; g.fillText(f, 12, 58); if (e.resta > 0) g.fillText('Faltam ' + Math.ceil(e.resta) + ' min', 12, 78);
    const h = autoSt(o).hist; g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.beginPath(); h.forEach((q, i) => { const x = 12 + i / Math.max(1, h.length - 1) * 232, y = 150 - (q + 1) / 3.2 * 60; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    mesh.userData.tx361.needsUpdate = true;
  }
  /* — quadro — */
  const _v = { a: null, b: null };
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; dt = Math.min(dt || 0.016, 0.1); ST.tempo += dt; const T = eng.THREE || window.THREE;
    if (!ST.nos.length && !SOM.vozes.size && window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(mapa(), reTipos())) return;
    if (ST.tempo - ST.ultScan > 0.5 || !ST.ultScan) { ST.ultScan = ST.tempo; scan(eng); }
    if (!ST.nos.length) { if (SOM.vozes.size) soar([], null); return; }
    if (ST.tempo - ST.ultAcopl > 0.4) { ST.ultAcopl = ST.tempo; acoplar(); }
    const cam = eng.camera3 || eng.camera; if (!_v.a && T) { _v.a = new T.Vector3(); _v.b = new T.Vector3(); }
    /* motores (rampa) */
    const rpmIn = {}, esc = {};
    ST.nos.forEach((n) => { const o = n.obj; if (o.tipo !== 'motor361') return; const s = ST.mot[o.id] || (ST.mot[o.id] = { rpm: 0 }), alvo = rpmMotorAlvo(o), carga = ST.lig.filter(([f, p]) => p === o.id).length, tau = Math.abs(alvo) > Math.abs(s.rpm) ? 0.6 + carga * 0.3 : 2.2 + carga * 1.2;
      s.rpm += (alvo - s.rpm) * (1 - Math.exp(-dt / tau)); if (Math.abs(s.rpm) < 1 && !alvo) s.rpm = 0; rpmIn[o.id] = s.rpm; esc[o.id] = Math.min(1, 480 / (MOTOR[OD().modeloDe(o)] || MOTOR.m5).rpm); });
    ST.lig.forEach(([f, p]) => { const po = objPorId(p); if (po == null || rpmIn[p] == null) return; rpmIn[f] = rpmIn[p] * relacao(po); esc[f] = esc[p]; });
    ST.rpm = rpmIn;
    /* centrífugas */
    ST.nos.forEach((n) => { const o = n.obj; if (o.tipo !== 'centrifuga361') return; const s = cenSt(o), cf = CENT[OD().modeloDe(o)] || CENT.clinica; if (s.rodando && ST.tempo >= s.fim) { s.rodando = false; toast('✔ Centrífuga: tempo concluído — desacelerando.'); }
      const alvo = s.rodando ? s.alvo || cf.rpm : 0; s.rpm += (alvo - s.rpm) * (1 - Math.exp(-dt / (alvo > s.rpm ? cf.tau * 0.35 : cf.tau * 0.5))); if (!s.rodando && s.rpm < 20) { s.rpm = 0; o.trava361 = false; } rpmIn[o.id] = s.rpm; esc[o.id] = Math.min(1, 420 / cf.rpm);
      n.baldes.forEach((b) => { b.rotation.z = Math.min(1, s.rpm / 450) * Math.PI / 2 * 0.95; }); });
    /* autoclaves */
    ST.nos.forEach((n) => { const o = n.obj; if (o.tipo !== 'autoclave361') return; const s = autoSt(o), ac = cl(num(o.acel361, 10), 1, 600);
      if (s.ativo) { s.t += dt * ac; const e = autoclaveEstado(o); if (e.fase === 'fim') { s.ativo = false; s.fim = true; o.trava361 = false; toast('✔ Autoclave: ciclo concluído — porta destravada.'); } else { s.Tult = e.T; if (!s.hist.length || s.t - (s.ht || 0) > 20) { s.hist.push(e.p); s.ht = s.t; if (s.hist.length > 400) s.hist.shift(); } } }
      if (ST.tempo - (s.ultTela || 0) > 0.5) { s.ultTela = ST.tempo; const e = autoclaveEstado(o), cor = s.ativo ? (/Esteriliz/.test(e.fase) ? 0xf59e0b : 0x3b82f6) : s.fim ? 0x22c55e : 0x334155;
        n.lamp.forEach((m) => { if (!m.userData.matProprio) { m.material = m.material.clone(); m.userData.matProprio = true; } m.material.color.setHex(cor); });
        const perto = cam && n.root ? (n.root.getWorldPosition(_v.a), _v.a.distanceTo(cam.position) < 10) : false; if (perto && T) n.tela.forEach((m) => telaAutoclave(m, o, e, T)); } });
    /* giro das peças */
    /* [363ª F] "Acredito que a hélice está girando para o lado oposto do que deveria" — causa: o giro positivo em torno de +x, visto da
       ponta do eixo (de fora, olhando para o motor), é ANTI-horário (regra da mão direita), mas o painel chamava o sentido +1 de "Horário
       (visto do eixo)". Agora +1 gira mesmo no sentido horário visto da ponta do eixo; a redução de 2 estágios mantém o sentido (entrada e
       saída coaxiais, a intermediária gira ao contrário) e a hélice gira como a saída.
       Também: a imagem limita o giro a 0,4 passo de dente por quadro (câmera lenta automática) — acima disso os dentes "andavam para trás"
       (efeito estroboscópico, como a roda de carroça no cinema). */
    const lim = {}; ST.nos.forEach((n) => { const o = n.obj; if (o.tipo !== 'motor361' || !rpmIn[o.id]) return; const passo = TAU / 12 * 0.4, giro = Math.abs(rpmIn[o.id]) / 60 * TAU * (esc[o.id] || 1) * dt; lim[o.id] = giro > passo ? passo / giro : 1; });
    ST.lig.forEach(([f, p]) => { if (lim[p] != null) lim[f] = lim[p]; });
    ST.nos.forEach((n) => { const r = rpmIn[n.obj.id]; if (!r) return; const w = -r / 60 * TAU * (esc[n.obj.id] || 1) * (lim[n.obj.id] == null ? 1 : lim[n.obj.id]) * dt; n.rot.forEach((g) => { const u = g.userData.rot361; g.rotation[u.eixo] += w * (u.rel || 1); }); });
    /* [365ª] abrir/fechar as cortinas (par de folhas): cada folha corre para a sua ponta do varão em ~1,2 s */
    ST.nos.forEach((n) => { if (n.obj.tipo !== 'cortina-leve361') return; if (!n.cort365) { n.cort365 = []; n.root.traverse((x) => { if (x.userData && x.userData.cortina365) n.cort365.push(x); }); }
      const alvo = n.obj.cortAberta365 ? 1 : 0; n.cort365.forEach((sb) => { const u = sb.userData.cortina365; if (Math.abs(u.k - alvo) < 1e-3) return; u.k += Math.sign(alvo - u.k) * Math.min(Math.abs(alvo - u.k), dt / 1.2); const e = u.k * u.k * (3 - 2 * u.k); sb.scale.set(1 - 0.78 * e, 1, 1 + 1.3 * e); sb.traverse((x) => { if (x.userData && x.userData.vento361) x.userData.vento361.k = e; }); }); });
    /* vento nas cortinas */
    if (cam && T) ventar(eng, cam, dt);
    /* som */
    const sons = []; if (cam) ST.nos.forEach((n) => { const o = n.obj; if (o.som361 === false) return; n.root.getWorldPosition(_v.a); const d = _v.a.distanceTo(cam.position); if (d > 25) return;
      if (o.tipo === 'motor361' && Math.abs(rpmIn[o.id] || 0) > 5) { const r = Math.abs(rpmIn[o.id]), sm = MOTOR[OD().modeloDe(o)] || MOTOR.m5, hz = o.ligado361 ? cl(num(o.hz361, 60), 1, 60) : 0, ch = ST.lig.some(([f, p]) => p === o.id); sons.push({ id: o.id, d, amp: 0.05 + 0.012 * Math.sqrt(sm.cv), hz: hz || 1, rps: r / 60, pas: 8, ar: 180 + r / 60 * 30, zumbido: hz ? 0.25 : 0, tom: 0.1 + (ch ? 0.08 : 0), ruido: 0.35 + Math.min(0.5, r / 3600) }); }
      if (o.tipo === 'centrifuga361' && (rpmIn[o.id] || 0) > 5) { const r = rpmIn[o.id]; sons.push({ id: o.id, d, amp: 0.06, hz: 30, rps: r / 60, pas: 1, ar: 300 + r / 8, zumbido: 0.05, tom: 0.06, ruido: 0.4 }); }
      if (o.tipo === 'autoclave361' && autoSt(o).ativo) { const e = autoclaveEstado(o), bomba = /Vácuo|Secagem/.test(e.fase), vapor = /Exaust|Injeção|Purga|Aquec/.test(e.fase); if (bomba || vapor) sons.push({ id: o.id, d, amp: 0.05, hz: bomba ? 25 : 10, rps: 25, pas: bomba ? 2 : 1, ar: vapor ? 5000 : 400, zumbido: bomba ? 0.3 : 0, tom: 0.02, ruido: vapor ? 0.8 : 0.3 }); } });
    if (window.Acess376 && Acess376.on) sons.forEach((q) => Acess376.cont('m361:' + q.id, q.id, { rotulo: 'funcionando', cat: 'maquinas', forca: 0.6 }));   /* [376ª] */
    soar(sons, cam);
  }
  /* cortinas: só perto da câmera e dentro da vista; ≤ 30 atualizações/s; geometria compartilhada atualizada uma vez por quadro */
  const BASE = new WeakMap(); let _vAcum = 0; let _fr = null, _mt = null;
  const MOLAS = new WeakMap();
  function ventar(eng, cam, dt) {
    _vAcum += dt; if (_vAcum < 1 / 30) return; const dtt = _vAcum; _vAcum = 0; const T = eng.THREE || window.THREE; if (!_fr) { _fr = new T.Frustum(); _mt = new T.Matrix4(); }
    _mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_mt); const feitos = new Set(), t = ST.tempo; void dtt;
    ST.nos.forEach((n) => n.pano.forEach((m) => {
      const geo = m.geometry; if (!geo || feitos.has(geo)) return; m.getWorldPosition(_v.a); if (!ST.semCorte && _v.a.distanceTo(cam.position) > 25) return; if (!geo.boundingSphere) geo.computeBoundingSphere();
      const bs = geo.boundingSphere.clone().applyMatrix4(m.matrixWorld); bs.radius += 0.3; if (!ST.semCorte && !_fr.intersectsSphere(bs)) return; feitos.add(geo);
      const p = geo.attributes.position; let b = BASE.get(geo); if (!b) { b = Float32Array.from(p.array); BASE.set(geo, b); }
      const hp = m.userData.vento361.hp, vento = cl(num(n.obj.vento361, 0.5), 0, 1), A = (0.03 + vento * 0.22) * (1 - 0.6 * (m.userData.vento361.k || 0)), rajada = 0.65 + 0.35 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1);
      /* [363ª G] "O movimento deve ser de modo que não seja uma simples animação [...] a troca do último frame para o primeiro gera um salto. [...]
         faça alguma sistemática de movimento que seja cíclica e contínua." — antes a posição era uma FUNÇÃO do tempo (a mesma fórmula a cada
         quadro); quando o tempo do relógio do motor era reiniciado (reabrir o 3D, voltar de outra aba, cena recompilada) o pano saltava de volta.
         Agora cada vértice é uma MASSA-MOLA integrada quadro a quadro: o vento (soma de ondas com períodos que não se repetem juntos — 3,7 s,
         2,0 s e 17 s — mais a rajada) é a FORÇA, e o pano responde com inércia e amortecimento; o estado só continua do ponto em que estava,
         nunca volta a um "primeiro quadro". */
      let est = MOLAS.get(geo); if (!est || est.z.length !== p.count) { est = { z: new Float32Array(p.count), v: new Float32Array(p.count), x: new Float32Array(p.count) }; MOLAS.set(geo, est); }
      const h = Math.min(0.05, dtt), kM = 22, cM = 3.2;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], f = Math.pow(cl((hp / 2 - y) / hp, 0, 1), 1.5);
        const F = A * rajada * f * (Math.sin(t * 1.7 + x * 2.3 - y * 0.8) * 0.7 + Math.sin(t * 3.1 + x * 5.1 + y * 1.9) * 0.3 + Math.sin(t * 0.37 + x * 0.9) * 0.4) + A * 0.6 * f * rajada;
        est.v[i] += (kM * (F - est.z[i]) - cM * est.v[i]) * h; est.z[i] += est.v[i] * h; est.x[i] += ((A * 0.15 * f * Math.sin(t * 2.2 + y * 3)) - est.x[i]) * Math.min(1, h * 4);
        p.array[i * 3 + 2] = b[i * 3 + 2] + est.z[i]; p.array[i * 3] = x + est.x[i]; }
      p.needsUpdate = true; geo.computeVertexNormals();
    }));
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._of361) return; E._of361 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { if (!ST.erro) { ST.erro = true; console.warn('[Objetos361F]', e); } } }); })(0);

  /* ══════════════ painéis ══════════════ */
  const linha = (rot, html, tit) => '<label class="map-panel-field"' + (tit ? ' title="' + esc(tit) + '"' : '') + '><span>' + rot + '</span>' + html + '</label>';
  const chk = (cls, on, rot) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" class="' + cls + '"' + (on ? ' checked' : '') + ' style="width:auto"> <span>' + rot + '</span></label>';
  function vivo(panel, f) { const t = setInterval(() => { if (!panel.isConnected) { clearInterval(t); return; } try { f(); } catch (e) { /* ignora */ } }, 400); f(); }
  function acoplarMaisProximo(obj, salvar) {
    const m = mapa(); if (!m) return; const q = pontas(obj); if (!q || !q.ent) return; let best = null, bd = 3;
    acoplar(); const energ = new Set((m.objects || []).filter((o) => o.tipo === 'motor361').map((o) => o.id)); ST.lig.forEach(([f]) => energ.add(f));   /* preferir quem já está numa cadeia com motor */
    const ocupados = new Set((m.objects || []).filter((o) => YC[o.tipo] && o.id !== obj.id).map((o) => { const pp = pontas(o); return pp && pp.ent ? pp.ent.map((v) => v.toFixed(2)).join() : ''; }));
    (m.objects || []).forEach((o) => { if (o.id === obj.id || !YC[o.tipo] || o.tipo === 'helice361') return; const pp = pontas(o); if (!pp || !pp.sai || (pp.piso !== q.piso)) return; if (ocupados.has(pp.sai.map((v) => v.toFixed(2)).join())) return; const d0 = Math.hypot(pp.sai[0] - num(obj.x, 0), pp.sai[2] - num(obj.y, 0)); if (d0 > 3) return; const d = d0 - (energ.has(o.id) ? 50 : 0); if (d < bd) { bd = d; best = { o, pp }; } });
    if (!best) { toast('Nenhuma ponta de saída livre (motor, redução ou eixo) a menos de 3 m.', 'error'); return; }
    const { W, H } = medida(obj), rot = best.pp.rot, cs = Math.cos(rot), sn = Math.sin(rot), lx = W / 2;
    const x = best.pp.sai[0] + lx * cs, y = best.pp.sai[2] - lx * sn, elev = best.pp.sai[1] - H * YC[obj.tipo];
    if (elev < -0.001) {   /* a peça não cabe acima do piso: sobe a cadeia inteira (motor numa base), como se faz na montagem real */
      const sobe = -elev, cad = [best.o]; let id = best.o.id; for (let i = 0; i < 20; i++) { const l = ST.lig.find(([f]) => f === id); if (!l) break; const po = objPorId(l[1]); if (!po) break; cad.push(po); id = po.id; }
      const V = window.View3D, eng = V && V._engine; cad.forEach((o) => { o.elevacao = num(o.elevacao, 0) + sobe; o.semY0 = true; o.base361 = o.elevacao > 0.005; try { if (eng && eng._ready && eng.rebuildObjectIncremental) eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } });
      toast('⬆ A cadeia subiu ' + Math.round(sobe * 100) + ' cm (base) para a peça caber acima do piso.'); }
    salvar({ x, y, angulo: best.o.angulo || 0, elevacao: Math.max(0, elev), semY0: true, base361: obj.tipo !== 'helice361' && elev > 0.005 }); toast('🔗 Acoplado a "' + (best.o.nome || best.o.tipo) + '"');
  }
  const painelAcopl = (obj) => '<div class="map-panel-section of361"><div class="of361-acopl" style="font-size:11.5px;opacity:.85"></div><button type="button" class="of361-acoplar">🔗 Acoplar ao mais próximo</button>' + chk('of361-som', obj.som361 !== false, '🔊 Som') + '</div>';
  function ligarAcopl(panel, obj, salvar) {
    const b = panel.querySelector('.of361-acoplar'); if (b) b.onclick = () => acoplarMaisProximo(obj, salvar);
    const s = panel.querySelector('.of361-som'); if (s) s.addEventListener('change', () => salvar({ som361: s.checked }));
    const inf = panel.querySelector('.of361-acopl'); if (inf) vivo(panel, () => { acoplar(); const pai = ST.lig.find(([f]) => f === obj.id), fil = ST.lig.find(([, p]) => p === obj.id), nm = (id) => { const o = objPorId(id); return o ? (o.nome || o.tipo) : id; };
      const rp = ST.rpm[obj.id] || 0;
      inf.innerHTML = (pai ? '⬅ entrada acoplada a <b>' + esc(nm(pai[1])) + '</b>' : '⬅ entrada livre') + ' · ' + (fil ? 'saída → <b>' + esc(nm(fil[0])) + '</b>' : 'saída livre') + '<br>Rotação agora: <b>' + Math.round(Math.abs(rp)).toLocaleString('pt-BR') + ' rpm</b>' + (obj.tipo === 'redutor361' ? ' na entrada · relação real 1:' + dentes((RED[OD().modeloDe(obj)] || RED.r5).i).real.toFixed(2).replace('.', ',') : ''); });
  }

  /* ══════════════ registro ══════════════ */
  const TIPOS = { 'prendedor361': 1, 'bandeja361': 1, 'forma361': 1, 'centrifuga361': 1, 'autoclave361': 1, 'cortina-leve361': 1, motor361: 1, redutor361: 1, eixo361: 1, helice361: 1 };
  (function registrar(n) {
    const O = OD(); if (!O || !O.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (O.REG.motor361) return;
    O.registrar('prendedor361', { rotulo: 'Prendedor de roupas (madeira, plástico, inox) — abre com E', padrao: 'madeira', icone: '🧷', modelos: {
      madeira: { rotulo: 'Prendedor de madeira com mola — 7,2 cm', w: 0.072, d: 0.011, h: 0.016, build: (P, c) => prendedor(P, c, { mat: 'madeira' }) },
      plastico: { rotulo: 'Prendedor de plástico com mola — 7,5 cm', w: 0.075, d: 0.012, h: 0.017, build: (P, c) => prendedor(P, c, { mat: 'plastico' }) },
      inox: { rotulo: 'Prendedor de aço inox — 5,5 cm', w: 0.055, d: 0.008, h: 0.012, build: (P, c) => prendedor(P, c, { mat: 'inox' }) } } });
    O.registrar('bandeja361', { rotulo: 'Bandeja (inox, alumínio, madeira, plástico)', padrao: 'inox-retangular', icone: '🍽️', modelos: {
      'inox-retangular': { rotulo: 'Bandeja de inox retangular com alças — 50 × 35 cm', w: 0.56, d: 0.35, h: 0.03, build: (P, c) => bandeja(P, Object.assign({}, c, { W: c.W - 0.06 }), { mat: 'inox', alcas: true }) },
      'inox-garcom': { rotulo: 'Bandeja de garçom de inox redonda — Ø 35 cm', w: 0.35, d: 0.35, h: 0.02, build: (P, c) => bandeja(P, c, { mat: 'inox', forma: 'redonda' }) },
      'aluminio-retangular': { rotulo: 'Bandeja de alumínio retangular — 45 × 30 cm', w: 0.45, d: 0.3, h: 0.025, build: (P, c) => bandeja(P, c, { mat: 'aluminio' }) },
      'aluminio-redonda': { rotulo: 'Bandeja de alumínio redonda — Ø 40 cm', w: 0.4, d: 0.4, h: 0.025, build: (P, c) => bandeja(P, c, { mat: 'aluminio', forma: 'redonda' }) },
      'madeira-alcas': { rotulo: 'Bandeja de madeira com alças vazadas — 45 × 30 cm', w: 0.45, d: 0.3, h: 0.07, build: (P, c) => bandeja(P, c, { mat: 'madeira' }) },
      'madeira-cama': { rotulo: 'Bandeja de café na cama (madeira, com pés) — 50 × 32 cm', w: 0.5, d: 0.32, h: 0.07, build: (P, c) => bandeja(P, c, { mat: 'madeira', pes: true }) },
      'plastico-lanchonete': { rotulo: 'Bandeja de plástico de lanchonete — 44 × 30 cm', w: 0.44, d: 0.3, h: 0.02, build: (P, c) => bandeja(P, c, { mat: 'plastico', cor: 0xb23a2a }) },
      'plastico-selfservice': { rotulo: 'Bandeja de self-service com divisórias — 40 × 30 cm', w: 0.4, d: 0.3, h: 0.03, build: (P, c) => bandeja(P, c, { mat: 'plastico', cor: 0x8a8f96, divisorias: true }) } } });
    O.registrar('forma361', { rotulo: 'Forma culinária (bolo, pudim, assadeira, pão, torta, muffin, pizza)', padrao: 'redonda', icone: '🥧', modelos: {
      redonda: { rotulo: 'Forma redonda de bolo — Ø 25 × 6,5 cm', w: 0.25, d: 0.25, h: 0.065, build: (P, c) => forma(P, c, { tipo: 'redonda' }) },
      pudim: { rotulo: 'Forma de pudim (com furo) — Ø 22 × 9 cm', w: 0.22, d: 0.22, h: 0.09, build: (P, c) => forma(P, c, { tipo: 'pudim' }) },
      assadeira: { rotulo: 'Assadeira retangular — 40 × 28 × 6 cm', w: 0.4, d: 0.28, h: 0.06, build: (P, c) => forma(P, c, { tipo: 'assadeira' }) },
      pao: { rotulo: 'Forma de pão / bolo inglês — 30 × 11 × 7 cm', w: 0.3, d: 0.11, h: 0.07, build: (P, c) => forma(P, c, { tipo: 'pao' }) },
      removivel: { rotulo: 'Forma de fundo removível (torta) — Ø 24 × 4 cm', w: 0.26, d: 0.24, h: 0.04, build: (P, c) => forma(P, Object.assign({}, c, { W: c.W - 0.02 }), { tipo: 'removivel' }) },
      muffin: { rotulo: 'Forma de muffin / cupcake — 12 cavidades, 35 × 27 cm', w: 0.35, d: 0.27, h: 0.03, build: (P, c) => forma(P, c, { tipo: 'muffin' }) },
      pizza: { rotulo: 'Forma de pizza — Ø 35 cm', w: 0.35, d: 0.35, h: 0.015, build: (P, c) => forma(P, c, { tipo: 'pizza' }) } },
      painelExtra: (obj) => '<div class="map-panel-section of361">' + linha('Acabamento', '<select class="of361-acab">' + [['aluminio', 'Alumínio'], ['antiaderente', 'Antiaderente'], ['vidro', 'Vidro refratário'], ['silicone', 'Silicone']].map(([v, r]) => '<option value="' + v + '"' + ((obj.acab361 || 'aluminio') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select>') + '</div>',
      wireExtra: (panel, obj, ctx, salvar) => { const s = panel.querySelector('.of361-acab'); if (s) s.addEventListener('change', () => salvar({ acab361: s.value })); } });
    const modC = {}; Object.keys(CENT).forEach((k) => { const s = CENT[k]; modC[k] = { rotulo: s.rot, w: s.w, d: s.d, h: s.h, build: (P, c) => centrifuga(P, c, k) }; });
    O.registrar('centrifuga361', { rotulo: 'Centrífuga (micro, clínica, refrigerada, industrial de cesto, de roupas)', padrao: 'clinica', icone: '🌀', modelos: modC,
      painelExtra: (obj) => { const cf = CENT[O.modeloDe(obj)] || CENT.clinica; return '<div class="map-panel-section of361">' + linha('Rotação (rpm)', '<input type="number" class="of361-rpm" min="100" max="' + cf.rpm + '" step="100" value="' + Math.round(num(obj.rpm361, cf.rpm)) + '">', 'Até ' + cf.rpm + ' rpm neste modelo') + linha('Tempo (min)', '<input type="number" class="of361-tempo" min="0.1" max="99" step="0.5" value="' + num(obj.tempo361, 5) + '">')
        + '<div style="display:flex;gap:6px"><button type="button" class="of361-ini">▶ Iniciar</button><button type="button" class="of361-par">■ Parar</button></div><div class="of361-est" style="font-size:11.5px;opacity:.85;margin-top:3px"></div>' + chk('of361-som', obj.som361 !== false, '🔊 Som') + '</div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const r = panel.querySelector('.of361-rpm'), t = panel.querySelector('.of361-tempo'); if (r) r.addEventListener('change', () => salvar({ rpm361: +r.value })); if (t) t.addEventListener('change', () => salvar({ tempo361: +t.value }));
        panel.querySelector('.of361-ini').onclick = () => centrifugaIniciar(objPorId(obj.id) || obj, true); panel.querySelector('.of361-par').onclick = () => centrifugaIniciar(objPorId(obj.id) || obj, false);
        const s = panel.querySelector('.of361-som'); if (s) s.addEventListener('change', () => salvar({ som361: s.checked }));
        const est = panel.querySelector('.of361-est'); vivo(panel, () => { const s2 = cenSt(obj), res = s2.rodando ? Math.max(0, s2.fim - ST.tempo) : 0; est.textContent = (s2.rodando ? '🟢 Girando: ' : s2.rpm > 0 ? '🟡 Desacelerando: ' : '⚪ Parada: ') + Math.round(s2.rpm).toLocaleString('pt-BR') + ' rpm' + (res ? ' · faltam ' + Math.floor(res / 60) + ':' + String(Math.floor(res % 60)).padStart(2, '0') : '') + (o3d() ? '' : ' (abra o 3D para ver girar)'); }); } });
    const modA = {}; Object.keys(AUTOC).forEach((k) => { const s = AUTOC[k]; modA[k] = { rotulo: s.rot, w: s.w, d: s.d, h: s.h, build: (P, c) => autoclave(P, c, k) }; });
    O.registrar('autoclave361', { rotulo: 'Autoclave (laboratório, consultório, hospitalar de barreira, industrial)', padrao: 'bancada', icone: '♨️', modelos: modA,
      painelExtra: (obj) => '<div class="map-panel-section of361">' + linha('Programa', '<select class="of361-prog">' + Object.keys(PROG).map((k) => '<option value="' + k + '"' + (String(obj.prog361 || 134) === k ? ' selected' : '') + '>' + PROG[k].rot + '</option>').join('') + '</select>')
        + linha('Tempo da simulação', '<select class="of361-acel">' + [[1, '1× (real)'], [10, '10×'], [60, '60×'], [300, '300×']].map(([v, r]) => '<option value="' + v + '"' + (num(obj.acel361, 10) === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select>')
        + '<div style="display:flex;gap:6px"><button type="button" class="of361-ini">▶ Iniciar ciclo</button><button type="button" class="of361-par">■ Abortar</button></div><div class="of361-est" style="font-size:11.5px;margin-top:3px"></div><canvas class="of361-graf" width="260" height="90" style="width:100%;background:#0b1220;border-radius:6px;margin-top:4px"></canvas>' + chk('of361-som', obj.som361 !== false, '🔊 Som (bomba de vácuo e vapor)') + '</div>',
      wireExtra: (panel, obj, ctx, salvar) => { const pg = panel.querySelector('.of361-prog'), ac = panel.querySelector('.of361-acel'); pg.addEventListener('change', () => salvar({ prog361: pg.value })); ac.addEventListener('change', () => salvar({ acel361: +ac.value }));
        panel.querySelector('.of361-ini').onclick = () => autoclaveIniciar(objPorId(obj.id) || obj, true); panel.querySelector('.of361-par').onclick = () => autoclaveIniciar(objPorId(obj.id) || obj, false);
        const s = panel.querySelector('.of361-som'); if (s) s.addEventListener('change', () => salvar({ som361: s.checked }));
        const est = panel.querySelector('.of361-est'), cv = panel.querySelector('.of361-graf');
        vivo(panel, () => { const o = objPorId(obj.id) || obj, e = autoclaveEstado(o); est.innerHTML = '<b>' + esc(e.fase) + '</b><br>' + e.T.toFixed(1).replace('.', ',') + ' °C · ' + (e.p >= 0 ? '+' : '') + e.p.toFixed(2).replace('.', ',') + ' bar (manométrica)' + (e.resta > 0 ? ' · faltam ' + Math.ceil(e.resta) + ' min de ciclo' : '') + (autoSt(o).ativo ? ' · 🔒 porta travada' : '') + (o3d() ? '' : '<br><i>O ciclo anda com o 3D aberto.</i>');
          const g = cv.getContext('2d'), h = autoSt(o).hist; g.fillStyle = '#0b1220'; g.fillRect(0, 0, 260, 90); g.strokeStyle = '#334155'; g.beginPath(); g.moveTo(0, 90 - 1 / 3.2 * 80); g.lineTo(260, 90 - 1 / 3.2 * 80); g.stroke(); g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.beginPath(); h.forEach((q, i) => { const x = i / Math.max(1, h.length - 1) * 256 + 2, y = 86 - (q + 1) / 3.2 * 80; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.fillStyle = '#94a3b8'; g.font = '10px sans-serif'; g.fillText('pressão (bar) ao longo do ciclo', 4, 10); }); } });
    O.registrar('cortina-leve361', { rotulo: 'Cortina de pano leve (balança com o vento)', padrao: 'voil', icone: '🪟', modelos: {
      voil: { rotulo: 'Cortina de voil branco — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xf8f8f4, op: 0.55 }) },
      floral: { rotulo: 'Cortina estampada floral (voil) — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xfbf7ee, op: 0.82, est: 'floral', cores: [0xd94f70, 0x3a7d44, 0xe07b39] }) },
      listrada: { rotulo: 'Cortina listrada (algodão leve) — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xf4efe4, op: 0.9, est: 'listrada', cores: [0x2f5d8a, 0x9bb7d4, 0xf4efe4] }) },
      xadrez: { rotulo: 'Cortina xadrez (cozinha) — 1,6 × 1,4 m', w: 1.6, d: 0.06, h: 1.4, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xffffff, op: 0.92, est: 'xadrez', cores: [0xc0392b] }) },
      poa: { rotulo: 'Cortina de poá (bolinhas) — 2,0 × 2,4 m', w: 2.0, d: 0.08, h: 2.4, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xf7e8ef, op: 0.85, est: 'poa', cores: [0x7a3b5c] }) },
      tropical: { rotulo: 'Cortina de folhagens tropicais — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xf3f1e6, op: 0.9, est: 'tropical', cores: [0x2e6b3a, 0x5aa05a] }) },
      estrelas: { rotulo: 'Cortina infantil de estrelas — 2,0 × 2,2 m', w: 2.0, d: 0.08, h: 2.2, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0x23395b, op: 0.92, est: 'estrelas', cores: [0, 0, 0xf2d24a] }) },
      geometrica: { rotulo: 'Cortina geométrica (zigue-zague) — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xeeeae2, op: 0.88, est: 'geometrica', cores: [0x4a4a4a] }) },
      linho: { rotulo: 'Cortina de linho leve bege — 2,8 × 2,6 m', w: 2.8, d: 0.08, h: 2.6, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xd9cbb0, op: 0.9 }) },
      'voil-azul': { rotulo: 'Cortina de voil azul-claro — 2,0 × 2,4 m', w: 2.0, d: 0.08, h: 2.4, semProto353: true, build: (P, c) => cortina(P, c, { cor: 0xbfdcf2, op: 0.6 }) } },
      painelExtra: (obj) => '<div class="map-panel-section of361">' + linha('🌬️ Vento', '<input type="range" class="of361-vento" min="0" max="1" step="0.05" value="' + num(obj.vento361, 0.5) + '">', '0 = parado; 1 = vento forte')
        + linha('🪟 Folhas', '<select class="of365-folhas"><option value="2"' + (obj.folhas365 !== 1 ? ' selected' : '') + '>2 folhas — uma de cada lado da janela</option><option value="1"' + (obj.folhas365 === 1 ? ' selected' : '') + '>1 folha inteira</option></select>', 'Com 2 folhas: E no 3D abre/fecha (cada folha corre para o seu lado)')
        + (obj.folhas365 !== 1 ? '<button type="button" class="of365-abrir">' + (obj.cortAberta365 ? '↔ Fechar as cortinas' : '↔ Abrir as cortinas') + '</button>' : '') + '</div>',
      wireExtra: (panel, obj, ctx, salvar) => { const fo = panel.querySelector('.of365-folhas'); if (fo) fo.onchange = () => salvar({ folhas365: +fo.value === 1 ? 1 : 2 }, { rebuild: true }); const ab = panel.querySelector('.of365-abrir'); if (ab) ab.onclick = () => { const o = objPorId(obj.id) || obj, I = window.Interacao, nv = !o.cortAberta365; o.cortAberta365 = nv; try { if (I && I.gravarObj) I.gravarObj(o.id, { cortAberta365: nv }); else salvar({ cortAberta365: nv }); } catch (e) { salvar({ cortAberta365: nv }); } ab.textContent = o.cortAberta365 ? '↔ Fechar as cortinas' : '↔ Abrir as cortinas'; };
        const v = panel.querySelector('.of361-vento'); if (v) { v.addEventListener('input', () => { const o = objPorId(obj.id); if (o) o.vento361 = +v.value; }); v.addEventListener('change', () => salvar({ vento361: +v.value })); } } });
    const modM = {}; Object.keys(MOTOR).forEach((k) => { const s = MOTOR[k]; modM[k] = { rotulo: s.rot, w: s.w, d: s.d, h: s.h, build: (P, c) => motor(P, c) }; });
    O.registrar('motor361', { rotulo: 'Motor trifásico funcional (com som; acopla redução, eixo, hélice)', padrao: 'm5', icone: '⚙️', modelos: modM,
      painelExtra: (obj) => '<div class="map-panel-section of361">' + chk('of361-lig', !!obj.ligado361, '⚡ Ligado') + linha('Frequência do inversor (Hz)', '<input type="range" class="of361-hz" min="0" max="60" step="1" value="' + num(obj.hz361, 60) + '"> <span class="of361-hzv">' + num(obj.hz361, 60) + ' Hz</span>', 'Rotação = nominal × Hz / 60')
        + linha('Sentido', '<select class="of361-sent"><option value="1"' + (obj.sentido361 === -1 ? '' : ' selected') + '>Horário (visto da ponta do eixo)</option><option value="-1"' + (obj.sentido361 === -1 ? ' selected' : '') + '>Anti-horário (inverter 2 fases)</option></select>')
        + linha('Ligação dos bornes', '<select class="of361-ligacao"><option value="triangulo"' + ((obj.lig361 || 'triangulo') === 'triangulo' ? ' selected' : '') + '>Δ Triângulo — rede de 220 V</option><option value="estrela"' + (obj.lig361 === 'estrela' ? ' selected' : '') + '>Y Estrela — rede de 380 V</option></select>', 'Plaquetas de latão na caixa de ligação (abra com E)') + chk('of361-corte', !!obj.corte361, '✂ Ver em corte (estator, bobinas e rotor)') + '</div>' + painelAcopl(obj),
      wireExtra: (panel, obj, ctx, salvar) => { const l = panel.querySelector('.of361-lig'), hz = panel.querySelector('.of361-hz'), hv = panel.querySelector('.of361-hzv'), se = panel.querySelector('.of361-sent');
        l.addEventListener('change', () => { ctxAudio(); salvar({ ligado361: l.checked }); }); hz.addEventListener('input', () => { hv.textContent = hz.value + ' Hz'; const o = objPorId(obj.id); if (o) o.hz361 = +hz.value; }); hz.addEventListener('change', () => salvar({ hz361: +hz.value })); se.addEventListener('change', () => salvar({ sentido361: +se.value })); const lg = panel.querySelector('.of361-ligacao'), ct = panel.querySelector('.of361-corte'); if (lg) lg.addEventListener('change', () => salvar({ lig361: lg.value })); if (ct) ct.addEventListener('change', () => salvar({ corte361: ct.checked }));
        ligarAcopl(panel, obj, salvar); } });
    const modR = {}; Object.keys(RED).forEach((k) => { modR[k] = { rotulo: RED[k].rot + ' — 26 × 20 × 26 cm', w: 0.26, d: 0.2, h: 0.26, build: (P, c) => redutor(P, c, k) }; });
    O.registrar('redutor361', { rotulo: 'Caixa de engrenagens / redução (opaca ou transparente)', padrao: 'r5', icone: '⚙️', modelos: modR,
      painelExtra: (obj) => '<div class="map-panel-section of361">' + chk('of361-tr', !!obj.transp361, '🔍 Carcaça transparente (mostra as engrenagens)') + '</div>' + painelAcopl(obj),
      wireExtra: (panel, obj, ctx, salvar) => { const t = panel.querySelector('.of361-tr'); t.addEventListener('change', () => salvar({ transp361: t.checked })); ligarAcopl(panel, obj, salvar); } });
    const modE = {}; Object.keys(EIXO).forEach((k) => { const s = EIXO[k]; modE[k] = { rotulo: s.rot, w: s.w, d: s.mancal ? 0.13 : s.r * 2, h: s.mancal ? 0.075 : s.r * 2, build: (P, c) => eixo(P, c, k) }; });
    O.registrar('eixo361', { rotulo: 'Eixo de transmissão (acoplável)', padrao: 'e1', icone: '➖', modelos: modE, painelExtra: (obj) => painelAcopl(obj), wireExtra: (panel, obj, ctx, salvar) => ligarAcopl(panel, obj, salvar) });
    const modH = {}; Object.keys(HEL).forEach((k) => { const s = HEL[k]; modH[k] = { rotulo: s.rot, w: 0.1, d: s.d, h: s.d, build: (P, c) => helice(P, c, k) }; });
    O.registrar('helice361', { rotulo: 'Hélice (ventilação, naval, aeronáutica, axial) — acoplável', padrao: 'vent3', icone: '🌀', modelos: modH, painelExtra: (obj) => painelAcopl(obj), wireExtra: (panel, obj, ctx, salvar) => ligarAcopl(panel, obj, salvar) });
  })(0);
  const o3d = () => { const V = window.View3D; return !!(V && V._engine && V._engine._ready); };

  /* ══════════════ E no 3D ══════════════ */
  (function interacoes(k) {
    const I = window.Interacao; if (!I || !I.registrar) { if (k < 200) setTimeout(() => interacoes(k + 1), 300); return; } if (I._of361) return; I._of361 = true;
    const grava = (o, patch) => { try { (I.gravarObj || ((id, p) => Object.assign(o, p)))(o.id, patch); } catch (e) { Object.assign(o, patch); } };
    I.registrar({ id: 'trava361', prioridade: 21, alvo(m) { if (!m.movel || !m.obj || !m.obj.trava361) return null; const mv = m.movel.userData.odMovel; if (!mv || !mv.trava || (mv.k || 0) >= 0.5) return null; return { rotulo: '🔒 travada (em funcionamento)', executar: () => toast(m.obj.tipo === 'autoclave361' ? '🔒 Porta travada: a câmara está em ciclo (pressão/vácuo). Espere o fim ou aborte no painel.' : '🔒 Tampa travada enquanto o rotor gira.', 'error') }; } });
    I.registrar({ id: 'motor361', prioridade: 18, alvo(m) { const o = m.obj; if (!o) return null;
      if (o.tipo === 'cortina-leve361' && o.folhas365 !== 1) return { rotulo: o.cortAberta365 ? '↔ fechar as cortinas' : '↔ abrir as cortinas', executar: () => grava(o, { cortAberta365: !o.cortAberta365 }) };   /* [365ª] */
      if (o.tipo === 'motor361') return { rotulo: o.ligado361 ? 'desligar o motor' : 'ligar o motor', executar: () => { ctxAudio(); grava(o, { ligado361: !o.ligado361 }); } };
      if (o.tipo === 'centrifuga361') { const s = cenSt(o); return { rotulo: s.rodando ? 'parar a centrífuga' : 'iniciar a centrífuga', executar: () => { ctxAudio(); centrifugaIniciar(o); } }; }
      if (o.tipo === 'autoclave361') { const s = autoSt(o); return { rotulo: s.ativo ? 'abortar o ciclo da autoclave' : 'iniciar o ciclo da autoclave', executar: () => { ctxAudio(); autoclaveIniciar(o); } }; }
      return null; } });
  })(0);
  window.Objetos361F = { ST, CENT, AUTOC, MOTOR, RED, EIXO, HEL, PROG, dentes, pontas, acoplar, autoclaveEstado, autoclaveIniciar, centrifugaIniciar, tSat, pSat, fases, quadro, scan };
})();
