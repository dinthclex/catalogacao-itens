/* =====================================================================================================================
 * [186ª] Objetos detalhados — ESCRITÓRIO (Ferramentas › Objetos › Escritório). Substitui as caixas antigas por modelos com peças
 * reais e várias versões de cada um (campo "Modelo" no painel). Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md.
 *   gabinete / gabinete2 · monitor / monitor2 · teclado / teclado2 · mouse / mouse2 · estabilizador · telefone · grampeador ·
 *   calculadora · arquivo · quadro (branco/cortiça/cavalete) · quadro-parede (pintura/foto) · quadro-mesa (porta-retrato)
 * Convenção: frente = +z local (o lado de quem usa), base em y = 0, largura no eixo x.
 * Marcas reais só como referência de medida no texto; o visual é genérico (sem logotipos).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D2R = Math.PI / 180;
  if (!window.ObjDet) return;
  const { registrar, tex } = window.ObjDet;

  // ─────────────────────────── texturas genéricas ───────────────────────────
  function texGrade(T, chave, furo, passo, fundo, cor) {   /* chapa perfurada / grade de ventilação */
    return tex(T, 'grd_' + chave, 128, 128, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; for (let y = passo / 2; y < h; y += passo) for (let x = ((y / passo) % 2 ? passo : passo / 2); x < w; x += passo) { g.beginPath(); g.arc(x, y, furo, 0, Math.PI * 2); g.fill(); } });
  }
  function texTomadas(T, n) {   /* tomadas NBR 14136 (2P+T) em linha */
    return tex(T, 'tom_' + n, 64 * n, 64, (g, w, h) => {
      g.fillStyle = '#25282c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) { const cx = 32 + i * 64; g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(cx, 32, 24, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d9d9d4'; g.beginPath(); g.arc(cx, 32, 19, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; [[-8, -2], [8, -2], [0, 9]].forEach(([dx, dy]) => { g.beginPath(); g.arc(cx + dx, 32 + dy, 3.6, 0, Math.PI * 2); g.fill(); }); }
    });
  }
  function texPainelIO(T) {   /* espelho traseiro de I/O da placa-mãe */
    return tex(T, 'io_painel', 128, 256, (g, w, h) => {
      g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h);
      const porta = (x, y, pw, ph, c) => { g.fillStyle = '#1b1d20'; g.fillRect(x, y, pw, ph); if (c) { g.fillStyle = c; g.fillRect(x + 2, y + 2, pw - 4, ph - 4); } };
      porta(14, 14, 44, 20); porta(70, 14, 44, 20);   /* PS/2 / DP */
      for (let i = 0; i < 3; i++) { porta(14, 50 + i * 26, 30, 14, '#2d63c8'); porta(70, 50 + i * 26, 30, 14, '#2d63c8'); }   /* USB 3.x azuis */
      porta(30, 140, 60, 26, '#1b1d20'); g.fillStyle = '#e0c060'; g.fillRect(36, 146, 48, 3);   /* RJ-45 */
      ['#3cb371', '#e8a0c8', '#5aa7e6'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(30 + i * 34, 196, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(30 + i * 34, 196, 4, 0, Math.PI * 2); g.fill(); });
    });
  }
  function texTela(T, chave, estilo) {   /* tela desligada: preto com reflexo suave (sem conteúdo de marca) */
    return tex(T, 'tela_' + chave, 256, 160, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#11161d'); gr.addColorStop(0.55, '#07090c'); gr.addColorStop(1, '#0c1016'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.42, 0); g.lineTo(w * 0.18, h); g.lineTo(-w * 0.1, h); g.closePath(); g.fill();
      if (estilo === 'lcd') { g.fillStyle = '#9fb59a'; g.fillRect(0, 0, w, h); g.fillStyle = '#26301f'; g.font = 'bold 90px monospace'; g.textAlign = 'right'; g.fillText('0.', w - 12, h - 30); }
    });
  }
  function texArte(T, chave, seed) {   /* pintura abstrata/paisagem genérica gerada (nenhuma obra real) */
    return tex(T, 'arte_' + chave, 256, 192, (g, w, h) => {
      let s = seed || 7; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      const ceu = g.createLinearGradient(0, 0, 0, h * 0.6); ceu.addColorStop(0, ['#f4c27a', '#9cc8e8', '#e9a6a6', '#b8d8c0'][seed % 4]); ceu.addColorStop(1, '#f6efe0'); g.fillStyle = ceu; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) { g.fillStyle = ['#5d7a5a', '#3f5b6e', '#7d5f45', '#4f6f52'][(seed + k) % 4]; g.globalAlpha = 0.55 + k * 0.15; g.beginPath(); g.moveTo(0, h); let y = h * (0.45 + k * 0.12); g.lineTo(0, y); for (let x = 0; x <= w; x += 16) { y += (rnd() - 0.5) * 22; g.lineTo(x, Math.max(h * 0.3, Math.min(h * 0.95, y))); } g.lineTo(w, h); g.closePath(); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = 'rgba(255,240,200,0.85)'; g.beginPath(); g.arc(w * (0.2 + rnd() * 0.6), h * 0.22, 14, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(0,0,0,0.04)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    });
  }
  function texCortica(T) {
    return tex(T, 'cortica', 256, 256, (g, w, h) => { g.fillStyle = '#b98b55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const k = Math.random(); g.fillStyle = k < 0.5 ? 'rgba(120,80,40,0.35)' : 'rgba(230,190,130,0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
  }
  function texPapelAnot(T, i) {
    return tex(T, 'anot_' + i, 128, 160, (g, w, h) => { g.fillStyle = ['#fffbe6', '#fdf27a', '#ffffff', '#c9f0ff'][i % 4]; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,60,120,0.55)'; g.lineWidth = 3; for (let y = 28; y < h - 10; y += 16) { g.beginPath(); g.moveTo(12, y); g.lineTo(12 + 40 + Math.random() * 60, y); g.stroke(); } });
  }

  // ─────────────────────────── GABINETES ───────────────────────────
  function gabOEM(P, c, slim) {
    const { K, W, H, D, cor } = c, corpo = K.pintado(cor || 0x2a2d31), frente = K.plastico(0x1b1d20, 0.45), esc = K.borracha();
    const pe = 0.012;
    P.caixa(W, H - pe, D, 0, pe + (H - pe) / 2, 0, corpo, { r: 0.006, tinta: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.012, 0.014, pe, sx * (W / 2 - 0.02), pe / 2, sz * (D / 2 - 0.03), esc, { seg: 10 }));
    // frontal de plástico (mais alto e com respiro) + grade
    P.caixa(W + 0.002, H - pe - 0.004, 0.014, 0, pe + (H - pe) / 2, D / 2 + 0.005, frente, { r: 0.005 });
    const gr = c.K.textura('grade_frente', (g, w, h) => { const t = texGrade(c.T, 'f', 3, 10, '#202226', '#08090a').image; g.drawImage(t, 0, 0, w, h); }, 128, 128, { roughness: 0.6 });
    P.plano(W * 0.72, (H - pe) * 0.48, 0, pe + (H - pe) * 0.32, D / 2 + 0.0125, gr);
    // botão de força (anel de LED), USB, fone/microfone e (torre) bandeja de mídia
    const yb = H - 0.035;
    P.cilDeitado(0.009, 0.006, 'z', W * (slim ? 0 : 0.22), yb, D / 2 + 0.013, K.metal(0xc9cdd2, 0.3));
    P.toro(0.0105, 0.0012, W * (slim ? 0 : 0.22), yb, D / 2 + 0.0122, K.led(0xffffff), { seg: 20 });
    [-0.012, 0.012].forEach((dy) => { P.caixa(0.0135, 0.0055, 0.004, -W * 0.18, yb + dy - (slim ? 0.03 : 0), D / 2 + 0.0125, K.plastico(0x0d0d0e)); P.caixa(0.011, 0.0018, 0.002, -W * 0.18, yb + dy - (slim ? 0.03 : 0), D / 2 + 0.0145, K.plastico(0x2d63c8)); });
    P.cilDeitado(0.0035, 0.004, 'z', -W * 0.18 + 0.02, yb - 0.04, D / 2 + 0.0125, K.plastico(0x0d0d0e));
    if (!slim) { P.caixa(W * 0.75, 0.012, 0.003, 0, H - 0.075, D / 2 + 0.0128, K.plastico(0x141518)); P.caixa(W * 0.7, 0.0015, 0.002, 0, H - 0.075, D / 2 + 0.0142, K.plastico(0x050505)); }
    // traseira: espelho de I/O, ventilador da fonte, slots de expansão
    const tio = K.textura('io_painel', (g, w, h) => { g.drawImage(texPainelIO(c.T).image, 0, 0, w, h); }, 128, 256, { roughness: 0.45, metalness: 0.4 });
    P.plano(0.045, 0.16, -W / 2 + 0.04, H - 0.11, -D / 2 - 0.0008, tio, { ry: Math.PI });
    const yf = slim ? H - 0.06 : 0.08; P.toro(0.033, 0.003, W * 0.12, yf, -D / 2 - 0.002, K.metal(0x8b9096), { ry: Math.PI });
    for (let i = -2; i <= 2; i++) P.caixa(0.064, 0.0025, 0.002, W * 0.12, yf + i * 0.012, -D / 2 - 0.002, K.metal(0x8b9096));
    P.cilDeitado(0.012, 0.004, 'z', W * 0.12, yf, -D / 2 - 0.002, K.plastico(0x111111));
    for (let i = 0; i < (slim ? 2 : 4); i++) P.caixa(0.014, 0.1, 0.002, W / 2 - 0.035 - i * 0.02 - 0.03, H * 0.42, -D / 2 - 0.001, K.metal(0x5c6167));
    P.caixa(0.024, 0.018, 0.012, -W * 0.2, yf - 0.015, -D / 2 - 0.006, K.plastico(0x111111));   /* entrada IEC de energia */
  }
  function gabGamer(P, c) {
    const { K, W, H, D, cor } = c, corpo = K.pintado(cor || 0x111214), vid = K.vidro(0x223040, 0.28);
    P.caixa(W, H - 0.025, D, 0, 0.025 + (H - 0.025) / 2, 0, corpo, { r: 0.004, tinta: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.04, 0.025, 0.06, sx * (W / 2 - 0.03), 0.0125, sz * (D / 2 - 0.05), K.borracha()));
    // frente em tela metálica + 3 ventoinhas de 120 mm com anel RGB
    const tmalha = K.textura('malha_gamer2', (g, w, h) => { g.fillStyle = '#16171a'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let y = 3; y < h; y += 6) for (let x = (y / 6) % 2 ? 6 : 3; x < w; x += 6) { g.beginPath(); g.arc(x, y, 2.3, 0, Math.PI * 2); g.fill(); } }, 128, 128, { roughness: 0.7, transparent: true, alphaTest: 0.4, side: c.T.DoubleSide });   /* furos de verdade: as ventoinhas RGB aparecem através da tela */
    P.plano(W - 0.016, H - 0.06, 0, H / 2 + 0.01, D / 2 + 0.0015, tmalha);
    [H * 0.72, H * 0.45, H * 0.18].forEach((y, i) => { P.toro(0.052, 0.004, 0, y + 0.02, D / 2 - 0.008, K.emissor([0xff2a6d, 0x05d9e8, 0x7a5cff][i], 1.6), { seg: 32 }); P.cilDeitado(0.016, 0.01, 'z', 0, y + 0.02, D / 2 - 0.012, K.plastico(0x0e0e10)); for (let k = 0; k < 7; k++) P.caixa(0.044, 0.002, 0.012, Math.cos(k * 0.9) * 0.026, y + 0.02 + Math.sin(k * 0.9) * 0.026, D / 2 - 0.012, K.plastico(0x18181b), { rz: k * 0.9 + 0.5 }); });
    // lateral de vidro (lado esquerdo) e o interior visível
    P.caixa(0.004, H - 0.06, D - 0.03, -W / 2 - 0.002, H / 2 + 0.01, 0, vid, { solta: true, parte: 'vidroLateral' });
    P.caixa(0.002, H - 0.09, D - 0.08, W / 2 - 0.03, H / 2 + 0.01, 0, K.plastico(0x1f2a1f));   /* placa-mãe */
    P.caixa(0.12, 0.03, 0.27, W / 2 - 0.09, H * 0.5, -0.03, K.plastico(0x202226));                /* placa de vídeo */
    P.caixa(0.115, 0.002, 0.25, W / 2 - 0.09, H * 0.5 - 0.016, -0.03, K.emissor(0x05d9e8, 1.2));
    P.cilDeitado(0.045, 0.026, 'x', W / 2 - 0.06, H * 0.72, -0.02, K.metal(0x7a7f86));            /* cooler do processador */
    P.toro(0.045, 0.003, W / 2 - 0.074, H * 0.72, -0.02, K.emissor(0xff2a6d, 1.4), { ry: Math.PI / 2 });
    [0, 1, 2, 3].forEach((i) => P.caixa(0.008, 0.032, 0.006, W / 2 - 0.035, H * 0.72 - 0.01, 0.06 + i * 0.012, K.emissor(0x7a5cff, 1)));   /* memórias */
    P.caixa(W - 0.012, 0.09, D - 0.02, 0, 0.025 + 0.045, 0, K.pintado(0x0c0c0d));                   /* túnel da fonte */
    // topo: filtro de pó e botões
    P.plano(W * 0.7, D * 0.6, 0, H + 0.0008, -0.02, tmalha, { rx: -Math.PI / 2 });
    P.cilDeitado(0.008, 0.006, 'y', 0, H + 0.002, D / 2 - 0.04, K.metal(0xc9cdd2, 0.3));
  }
  function gabMini(P, c) {
    const { K, W, H, D, cor } = c;
    P.caixa(W, H, D, 0, H / 2, 0, K.pintado(cor || 0x2b2e33), { r: 0.012, tinta: true });
    P.caixa(W - 0.01, 0.003, D - 0.01, 0, H + 0.0005, 0, K.plastico(0x1a1b1e, 0.35), { r: 0.01 });
    P.cilDeitado(0.0055, 0.004, 'z', W / 2 - 0.02, H / 2, D / 2 + 0.002, K.metal(0xd8dbe0, 0.25)); P.toro(0.0062, 0.0008, W / 2 - 0.02, H / 2, D / 2 + 0.0035, K.led(0x5ab0ff), { seg: 16 });
    [-0.03, -0.012].forEach((x) => P.caixa(0.0125, 0.005, 0.003, x, H / 2, D / 2 + 0.001, K.plastico(0x0b0b0c)));
    for (let i = 0; i < 9; i++) P.caixa(0.004, H * 0.45, 0.002, -W / 2 + 0.02 + i * (W - 0.04) / 8, H / 2, -D / 2 - 0.001, K.plastico(0x0b0b0c));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.008, 0.008, 0.003, sx * (W / 2 - 0.02), -0.0015, sz * (D / 2 - 0.02), K.borracha(), { seg: 10 }));
  }
  const GAB = {
    torre_oem: { rotulo: 'Torre corporativa — 15,4 × 29,2 × 32,4 cm', info: 'Gabinete de escritório: frente com respiro, USB, botão com LED; fonte e I/O atrás', w: 0.154, d: 0.292, h: 0.324, build: (P, c) => gabOEM(P, c, false) },
    sff: { rotulo: 'Compacto SFF (small form factor) — 9,5 × 29,2 × 29 cm', w: 0.095, d: 0.292, h: 0.29, build: (P, c) => gabOEM(P, c, true) },
    gamer_atx: { rotulo: 'Mid-tower ATX gamer, lateral de vidro e ventoinhas RGB — 21 × 42 × 46 cm', info: 'Frente em tela metálica, 3 ventoinhas de 120 mm; interior visível pelo vidro', w: 0.21, d: 0.42, h: 0.46, build: gabGamer },
    mini_pc: { rotulo: 'Mini PC — 11,7 × 11,2 × 5,4 cm', w: 0.117, d: 0.112, h: 0.054, build: gabMini },
  };
  registrar('gabinete', { padrao: 'torre_oem', modelos: GAB });
  registrar('gabinete2', { padrao: 'gamer_atx', modelos: GAB });

  // ─────────────────────────── MONITORES ───────────────────────────
  function monitor(P, c, s) {
    const { K, W, H, D, T, cor } = c, k = W / s.w;   /* escala proporcional se o objeto for redimensionado */
    const hp = s.hp * k, esp = s.esp * k, bz = s.bz * k, bb = s.bb * k, yP = H - hp, zP = D / 2 - esp - 0.01 * k;
    const carc = K.plastico(cor || 0x17181b, 0.5), tela = K.textura('tela_' + (s.id || 'm'), (g, w, h) => { g.drawImage(texTela(T, 'base').image, 0, 0, w, h); }, 256, 160, { roughness: 0.12, metalness: 0.15 });
    if (s.curvo) {   /* painel côncavo para quem olha (bordas avançam para +z): geometrias "dobradas" num arco de raio R */
      const R = s.curvo * k, T2 = c.T;
      const dobrar = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = x / R; p.setXYZ(i, (R - z) * Math.sin(a), p.getY(i), R - (R - z) * Math.cos(a)); } p.needsUpdate = true; geo.computeVertexNormals(); return geo; };
      /* [379ª] a moldura era uma caixa inteira 0,6 mm atrás da tela: a mais de 5 m, com menos dobras em cada uma, a caixa preta passava à frente e a tela sumia. Agora são quatro barras em volta
         da tela e um fundo 2,5 cm atrás dela */
      const barra = (w, h, x, y, f, z, n) => { const b = new T2.BoxGeometry(w, h, f, n, 1, 1); b.translate(x, 0, z); dobrar(b); P.add(b, carc, 0, yP + y, zP + esp, { tinta: true }); }, ef = esp * 0.45, hm = hp - bz - bb;
      barra(W, bb, 0, bb / 2, ef, -ef / 2, 24); barra(W, bz, 0, hp - bz / 2, ef, -ef / 2, 24); [-1, 1].forEach((sg) => barra(bz, hm, sg * (W - bz) / 2, bb + hm / 2, ef, -ef / 2, 1)); barra(W - bz * 2, hm, 0, bb + hm / 2, 0.003 * k, -ef + 0.0015 * k, 24);
      const tr = new T2.BoxGeometry(W * 0.86, hp * 0.8, esp * 0.5, 40, 1, 1); tr.translate(0, 0, -esp * 0.7); dobrar(tr); P.add(tr, carc, 0, yP + hp * 0.48, zP + esp, { tinta: true });
      const tl = new T2.PlaneGeometry(W - bz * 2, hp - bz - bb, 24, 1); tl.translate(0, 0, 0.0006); dobrar(tl); P.add(tl, tela, 0, yP + bb + (hp - bz - bb) / 2, zP + esp, { parte: 'tela' });
      const ta = new T2.PlaneGeometry(W - bz * 2, hp - bz - bb, 24, 1); ta.translate(0, 0, 0.0011); dobrar(ta); P.sub(0, yP + bb + (hp - bz - bb) / 2, zP + esp, { parte: 'f378:acesa' }, (Q) => Q.add(ta, K.plastico(0x0f3d6e, 0.3), 0, 0, 0)).visible = false;   /* [379ª] tela ligada (E) */
    } else {
      P.caixa(W, hp, esp * 0.45, 0, yP + hp / 2, zP + esp * 0.775, carc, { r: 0.004, tinta: true });                                    /* moldura fina */
      P.caixa(W * 0.86, hp * 0.82, esp * 0.6, 0, yP + hp * 0.48, zP + esp * 0.25, carc, { r: 0.02 * k, tinta: true });                  /* tampa traseira */
      P.plano(W - bz * 2, hp - bz - bb, 0, yP + bb + (hp - bz - bb) / 2, zP + esp + 0.0005, tela, { parte: 'tela' });
      P.sub(0, yP + bb + (hp - bz - bb) / 2, zP + esp + 0.001, { parte: 'f378:acesa' }, (Q) => Q.plano(W - bz * 2, hp - bz - bb, 0, 0, 0, K.plastico(0x0f3d6e, 0.3))).visible = false;   /* [379ª] tela ligada (E) */
      P.caixa(0.03 * k, 0.003, 0.002, 0, yP + bb * 0.45, zP + esp + 0.0004, K.plastico(0x2b2d31));                                     /* faixa inferior */
      P.cilDeitado(0.0022, 0.002, 'z', W / 2 - 0.03 * k, yP + bb * 0.45, zP + esp + 0.0004, K.led(0xf5f5f5));                          /* LED de liga/desliga */
    }
    // pé: coluna + base
    const bw = s.bw * k, bd = s.bd * k, col = K.plastico(0x2a2c30, 0.4);
    P.caixa(bw, 0.016, bd, 0, 0.008, 0, col, { r: 0.03 * k });
    /* [367ª] "verificar partes voando": a coluna ficava 4,5 cm atrás da tampa traseira (a tela flutuava). Agora a coluna encosta na tampa
       (4 mm para dentro) e uma placa VESA faz a ligação. */
    const zTras = s.curvo ? zP + esp * 0.05 : zP - esp * 0.05, zCol = zTras - 0.0125 * k + 0.004;
    const hCol = Math.max(0.05, yP + hp * 0.45 - 0.016);
    P.caixa(0.07 * k, hCol, 0.025 * k, 0, 0.016 + hCol / 2, zCol, col, { r: 0.008 });
    P.caixa(0.1 * k, 0.1 * k, 0.008, 0, yP + hp * 0.45, zTras + 0.002, col, { r: 0.004 });   /* placa VESA */
    P.caixa(0.03 * k, 0.02, 0.006, 0, 0.016 + 0.012, zCol - 0.0125 * k - 0.002, K.plastico(0x0e0e0f));   /* passa-cabo (atrás da coluna) */
  }
  const MON = {
    p24: { rotulo: '24" Full HD IPS — 53,8 × 18 × 49,6 cm', info: 'Moldura 5,4 mm nas laterais/topo, 16,7 mm embaixo; VESA 100', w: 0.538, d: 0.18, h: 0.496, build: (P, c) => monitor(P, c, { id: 'p24', w: 0.538, hp: 0.3185, esp: 0.052, bz: 0.0054, bb: 0.0167, bw: 0.24, bd: 0.18 }) },
    p27: { rotulo: '27" QHD — 61,1 × 18,5 × 52,5 cm', w: 0.611, d: 0.185, h: 0.525, build: (P, c) => monitor(P, c, { id: 'p27', w: 0.611, hp: 0.3625, esp: 0.05, bz: 0.0055, bb: 0.017, bw: 0.25, bd: 0.185 }) },
    e20: { rotulo: '19,5" HD básico — 46,9 × 16,6 × 36,4 cm', info: 'Moldura mais grossa, base fixa', w: 0.469, d: 0.166, h: 0.364, build: (P, c) => monitor(P, c, { id: 'e20', w: 0.469, hp: 0.283, esp: 0.05, bz: 0.014, bb: 0.019, bw: 0.2, bd: 0.166 }) },
    curvo34: { rotulo: '34" ultrawide curvo (1800R) — 80,7 × 22 × 45,5 cm', w: 0.807, d: 0.22, h: 0.455, build: (P, c) => monitor(P, c, { id: 'c34', w: 0.807, hp: 0.363, esp: 0.055, bz: 0.006, bb: 0.018, bw: 0.3, bd: 0.22, curvo: 1.8 }) },
  };
  registrar('monitor', { padrao: 'p24', modelos: MON });
  registrar('monitor2', { padrao: 'p27', modelos: MON });

  // ─────────────────────────── TECLADOS ───────────────────────────
  /* layout em unidades (1 u = tecla comum); cada linha da frente para trás invertida no fim (fileira das F no fundo). */
  const L_PRINC = [
    [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [1.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  ];
  /* [350ª] pedido: "Todos os teclados devem ter as letras e símbolos nas teclas." — legendas ABNT2 de cada tecla num atlas (uma textura para
     todas, letra clara em tecla escura e escura em tecla clara), cada legenda é um plano fino 0,2 mm acima do topo da tecla com as UVs da
     sua célula (tudo junta numa malha só por material). */
  const LEG350 = [
    ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
    ["'\n\"", '1\n!', '2\n@', '3\n#', '4\n$', '5\n%', '6\n¨', '7\n&', '8\n*', '9\n(', '0\n)', '-\n_', '=\n+', '⌫'],
    ['Tab ⇆', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '´\n`', '[\n{', 'Enter'],
    ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç', '~\n^', 'Enter ↵'],
    ['⇧ Shift', '\\\n|', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',\n<', '.\n>', ';\n:', '⇧ Shift'],
    ['Ctrl', '❖', 'Alt', '', 'AltGr', '❖', '☰', 'Ctrl'],
  ];
  const NAV350 = [['PrtSc', 'ScrLk', 'Pause'], ['Ins', 'Home', 'PgUp'], ['Del', 'End', 'PgDn'], ['↑'], ['←', '↓', '→']];
  const NUM350 = { 1: ['Num', '/', '*', '-'], 2: ['7', '8', '9', '+'], 3: ['4', '5', '6'], 4: ['1', '2', '3', 'Enter'], 5: ['0', ',\nDel'] };
  const TODAS350 = [].concat(...LEG350, ...NAV350, ...Object.values(NUM350)).filter((x, i, a) => x && a.indexOf(x) === i);
  function atlasTeclas350(K, clara) {
    const n = TODAS350.length, col = 12, lin = Math.ceil(n / col), cel = 64;
    const mat = K.textura('teclas350_' + (clara ? 'c' : 'e'), (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = clara ? '#1b1c1f' : '#f2f3f5'; g.textAlign = 'center'; g.textBaseline = 'middle';
      TODAS350.forEach((t, i) => { const cx = (i % col) * cel + cel / 2, cy = Math.floor(i / col) * cel + cel / 2, p = String(t).split('\n');
        if (p.length > 1) { g.font = '600 20px Arial'; g.fillText(p[1], cx - 10, cy - 12); g.fillText(p[0], cx - 10, cy + 13); }
        else { const L = p[0].length; g.font = '600 ' + (L <= 1 ? 30 : L <= 3 ? 19 : 14) + 'px Arial'; g.fillText(p[0], cx, cy); } });
    }, col * cel, lin * cel, { transparent: true, depthWrite: false, roughness: 0.6, metalness: 0 });
    return { mat, col, lin };
  }
  function legenda350(P, A, txt, x, y, z, wk, dk) {
    const i = TODAS350.indexOf(txt); if (i < 0 || !A) return; const T = P.T, s = Math.min(wk, dk) * 0.86, g = new T.PlaneGeometry(Math.min(wk * 0.92, s * (txt.length > 4 ? 1.45 : 1)), s);
    const u0 = (i % A.col) / A.col, u1 = u0 + 1 / A.col, v1 = 1 - Math.floor(i / A.col) / A.lin, v0 = v1 - 1 / A.lin, wr = Math.min(1, (txt.length > 4 ? 1.45 : 1)), du = (u1 - u0) * (1 - wr) / 2;
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) < 0.5 ? u0 + du : u1 - du, uv.getY(k) < 0.5 ? v0 : v1);
    P.add(g, A.mat, x, y, z, { rx: -Math.PI / 2 });
  }
  function teclado(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || s.cor || 0x1b1c1f, 0.6), tec = K.plastico(s.corTecla || 0x26282c, 0.5);
    const cT = s.corTecla || 0x26282c, clara = (((cT >> 16) & 255) * 0.3 + ((cT >> 8) & 255) * 0.59 + (cT & 255) * 0.11) > 140, A = c.wf ? null : atlasTeclas350(K, clara);
    const colsU = 15 + (s.nav ? 3.5 : 0) + (s.num ? 4.5 : 0), u = (W - s.margem * 2) / colsU, prof = 6 * u + 0.5 * u;
    const z0 = -prof / 2 + (D - prof) * 0.1, base = s.base;
    // corpo levemente em cunha (frente mais baixa) + pés
    P.caixa(W, base, D, 0, base / 2, 0, corpo, { r: s.redondo ? 0.012 : 0.008, tinta: true, rx: s.cunha || 0 });
    /* [379ª] "digitar" (E): doze letras em três grupos descem alternadas; as outras continuam numa peça só */
    const GT = { A: 0, F: 0, K: 0, O: 0, S: 1, R: 1, I: 1, M: 1, D: 2, U: 2, P: 2, E: 2 }, moveis = [[], [], []];
    const tecla = (x, z, wU, hU, leg, Q) => {
      if (!Q && leg in GT) { moveis[GT[leg]].push([x, z, wU, hU, leg]); return; } const P1 = Q || P;
      const wk = wU * u - u * 0.12, dk = (hU || 1) * u - u * 0.12, y = base + s.hTecla / 2 + (z - z0) * -(s.cunha || 0);
      if (s.redondo && wU <= 1.01) P1.cil(wk / 2, wk / 2, s.hTecla, x, y, z, tec, { seg: 14 });
      else P1.caixa(wk, s.hTecla, dk, x, y, z, tec, { r: Math.min(wk, dk) * 0.18, chanfro: s.hTecla * 0.3 });
      if (leg) legenda350(P1, A, leg, x, y + s.hTecla / 2 + 0.0002, z, wk * (s.redondo && wU <= 1.01 ? 0.72 : 0.8), dk * 0.8);
    };
    const xIni = -W / 2 + s.margem;
    L_PRINC.forEach((lin, r) => { let x = xIni, k = 0; const z = z0 + (r === 0 ? 0 : 0.5 * u) + r * u + u / 2; lin.forEach((wU) => { if (wU < 0) { x += -wU * u; return; } tecla(x + wU * u / 2, z, wU, 1, (LEG350[r] || [])[k++]); x += wU * u; }); });
    if (s.nav) {
      const xn = xIni + 15.5 * u; for (let i = 0; i < 3; i++) tecla(xn + (i + 0.5) * u, z0 + u / 2, 1, 1, NAV350[0][i]);
      [1, 2].forEach((r) => { for (let i = 0; i < 3; i++) tecla(xn + (i + 0.5) * u, z0 + 0.5 * u + r * u + u / 2, 1, 1, NAV350[r][i]); });
      tecla(xn + 1.5 * u, z0 + 0.5 * u + 4 * u + u / 2, 1, 1, '↑'); for (let i = 0; i < 3; i++) tecla(xn + (i + 0.5) * u, z0 + 0.5 * u + 5 * u + u / 2, 1, 1, NAV350[4][i]);
    }
    if (s.num) {
      const xp = xIni + (s.nav ? 19 : 15.5) * u;
      for (let r = 1; r <= 5; r++) for (let i = 0; i < 4; i++) {
        if (i === 3 && (r === 3 || r === 5)) continue; if (r === 5 && i === 1) continue;
        const alto = i === 3 && (r === 2 || r === 4), largo = r === 5 && i === 0;
        tecla(xp + (i + 0.5 + (largo ? 0.5 : 0)) * u, z0 + 0.5 * u + r * u + u / 2 + (alto ? u / 2 : 0), largo ? 2 : 1, alto ? 2 : 1, (NUM350[r] || [])[r === 5 && i > 1 ? 1 : i]);
      }
      [0, 1, 2].forEach((i) => P.cilDeitado(0.0018, 0.002, 'y', xp + (0.8 + i * 1.1) * u, base + 0.0006, z0 + u * 0.4, K.led(0x58e06a)));
    }
    moveis.forEach((L, i) => P.sub(0, 0, 0, { parte: 'f378:tk' + i }, (Q) => L.forEach((t) => tecla(t[0], t[1], t[2], t[3], t[4], Q))));
    if (s.cabo) P.tubo([[0, base * 0.6, -D / 2], [0, base * 0.5, -D / 2 - 0.04], [0.02, 0.003, -D / 2 - 0.12]], 0.0022, K.borracha(), { cabo: 1, curvo: true });
  }
  const TEC = {
    abnt2: { rotulo: 'Completo ABNT2 com teclado numérico — 45 × 15,5 × 2,35 cm', info: '104/107 teclas, membrana, cabo USB', w: 0.45, d: 0.155, h: 0.0235, build: (P, c) => teclado(P, c, { margem: 0.012, nav: true, num: true, base: 0.014, hTecla: 0.008, cunha: -0.03, cabo: true }) },
    compacto: { rotulo: 'Compacto sem fio, teclas redondas — 27,9 × 12,4 × 1,6 cm', w: 0.279, d: 0.124, h: 0.016, build: (P, c) => teclado(P, c, { margem: 0.01, redondo: true, base: 0.011, hTecla: 0.005, cor: 0x3a3d42, corTecla: 0x1f2124 }) },
    mecanico_tkl: { rotulo: 'Mecânico TKL (sem numérico) — 36 × 14 × 3,8 cm', info: 'Teclas altas (keycaps) sobre placa de alumínio', w: 0.36, d: 0.14, h: 0.038, build: (P, c) => teclado(P, c, { margem: 0.01, nav: true, base: 0.02, hTecla: 0.014, cunha: -0.05, cabo: true, cor: 0x2f3237, corTecla: 0xe6e6e0 }) },
  };
  registrar('teclado', { padrao: 'abnt2', modelos: TEC });
  registrar('teclado2', { padrao: 'compacto', modelos: TEC });

  // ─────────────────────────── MOUSES ───────────────────────────
  function mouse(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || s.cor || 0x1d1e21, 0.45);
    P.caixa(W * 0.92, 0.004, D * 0.92, 0, 0.002, 0, K.plastico(0x0c0c0d), { r: Math.min(W, D) * 0.4 });   /* base com pés de PTFE */
    if (s.vertical) {
      P.esfera(0.5, 0, H * 0.5, 0, corpo, { sx: W * 0.9, sy: H, sz: D, rz: -0.55, tinta: true, seg: 24, segV: 16 });
      P.esfera(0.5, W * 0.32, 0.018, D * 0.05, corpo, { sx: W * 0.35, sy: 0.03, sz: D * 0.55, seg: 16 });   /* apoio do polegar */
      P.sub(-W * 0.18, H * 0.82, -D * 0.22, { parte: 'f378:roda' }, (Q) => Q.cilDeitado(0.0085, 0.006, 'x', 0, 0, 0, K.borracha(0x2c2d30)));
      P.caixa(0.002, H * 0.3, D * 0.35, -W * 0.05, H * 0.72, -D * 0.25, K.plastico(0x0a0a0a), { rz: -0.55 });
      return;
    }
    P.esfera(0.5, 0, 0.004, 0, corpo, { sx: W, sy: (H - 0.004) * 2, sz: D, thetaL: Math.PI / 2, tinta: true, seg: 26, segV: 12 });
    /* [350ª] "os mouses estão com uma chapa projetada na frente, depois da roda": a "divisão dos botões" era uma placa reta de 42% da altura
       que saía para fora da casca curva. Agora é um SULCO que acompanha a superfície (tubo fino escuro afundado 0,3 mm) da roda até a ponta,
       e a roda fica no rasgo, saindo só ~3,5 mm. */
    const sup = (z) => 0.004 + (H - 0.004) * Math.sqrt(Math.max(0, 1 - Math.pow(2 * z / D, 2)));
    const sulco = []; for (let i = 0; i <= 8; i++) { const z = -D * 0.1 - i * (D * 0.37 / 8); sulco.push([0, sup(z) - 0.0003, z]); }
    P.tuboDobrado(sulco, 0.0007, K.plastico(0x050505), { raio: 0.02 });
    const zR = -D * 0.2, yR = sup(zR) - 0.006;
    P.caixa(0.0085, 0.004, 0.022, 0, sup(zR) - 0.0016, zR, K.plastico(0x050505));                          /* rasgo da roda */
    P.sub(0, yR, zR, { parte: 'f378:roda' }, (Q) => {   /* [379ª] a roda gira (E) */
      Q.cilDeitado(0.0095, 0.0065, 'x', 0, 0, 0, K.borracha(0x3a3b3e), { seg: 20 });                        /* roda de rolagem */
      for (let k = 0; k < 18; k++) { const a = k * Math.PI * 2 / 18; Q.caixa(0.0066, 0.0008, 0.0012, 0, Math.sin(a) * 0.0096, Math.cos(a) * 0.0096, K.borracha(0x2a2b2e), { rx: -a }); }   /* estrias */
    });
    if (s.rgb) { P.esfera(0.5, 0, sup(D * 0.22) - 0.0008, D * 0.22, K.emissor(0xff2a6d, 1.4), { sx: W * 0.18, sy: 0.005, sz: D * 0.12, rx: 0.33 });   /* [378ª] o logotipo aceso estava dentro da casca */ [-1, 1].forEach((sx) => P.caixa(0.004, 0.01, D * 0.12, sx * W * 0.47, H * 0.45, -D * 0.05, K.plastico(0x2b2c30))); }
    if (s.cabo) P.tubo([[0, H * 0.3, -D / 2], [0, 0.006, -D / 2 - 0.05], [0.03, 0.003, -D / 2 - 0.2]], 0.0016, K.borracha(), { cabo: 1, curvo: true });
  }
  const MOU = {
    padrao: { rotulo: 'Óptico com fio, ambidestro — 6,2 × 11,3 × 3,8 cm', w: 0.062, d: 0.113, h: 0.038, build: (P, c) => mouse(P, c, { cabo: true }) },
    vertical: { rotulo: 'Ergonômico vertical 57° — 7,9 × 12 × 7,8 cm', info: 'Posição de "aperto de mão"', w: 0.079, d: 0.12, h: 0.078, build: (P, c) => mouse(P, c, { vertical: true, cor: 0x2c2e33 }) },
    gamer: { rotulo: 'Gamer com botões laterais e LED — 6,8 × 12,8 × 4,2 cm', w: 0.068, d: 0.128, h: 0.042, build: (P, c) => mouse(P, c, { cabo: true, rgb: true, cor: 0x121214 }) },
  };
  registrar('mouse', { padrao: 'padrao', modelos: MOU });
  registrar('mouse2', { padrao: 'vertical', modelos: MOU });

  // ─────────────────────────── ESTABILIZADOR / NOBREAK ───────────────────────────
  function estab(P, c, s) {
    const { K, W, H, D, T, cor } = c, corpo = K.plastico(cor || 0x1e2023, 0.5);
    P.caixa(W, H - 0.008, D, 0, 0.008 + (H - 0.008) / 2, 0, corpo, { r: 0.012, tinta: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.01, 0.011, 0.008, sx * (W / 2 - 0.02), 0.004, sz * (D / 2 - 0.025), K.borracha(), { seg: 10 }));
    for (let i = 0; i < 7; i++) P.caixa(W * 0.6, 0.002, 0.006, 0, H + 0.0005, -D * 0.3 + i * 0.012, K.plastico(0x0b0b0c));   /* respiro no topo */
    const ttom = K.textura('tomadas_' + s.tomadas, (g, w, h) => { g.drawImage(texTomadas(T, s.tomadas).image, 0, 0, w, h); }, 64 * s.tomadas, 64, { roughness: 0.6 });
    if (s.nobreak) {
      P.caixa(W * 0.8, H * 0.22, 0.004, 0, H * 0.72, D / 2 + 0.001, K.plastico(0x0d0e10, 0.25));
      P.plano(W * 0.5, H * 0.12, 0, H * 0.72, D / 2 + 0.0035, K.textura('lcd_nb', (g, w, h) => { g.fillStyle = '#0a2a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fe0ff'; g.font = 'bold 34px monospace'; g.fillText('115V 32%', 6, 44); }, 160, 64, { emissive: 0x0a2a3a, roughness: 0.3 }));
      P.cilDeitado(0.009, 0.005, 'z', 0, H * 0.4, D / 2 + 0.002, K.metal(0xd0d3d8, 0.3)); P.toro(0.01, 0.0012, 0, H * 0.4, D / 2 + 0.004, K.led(0x34d399), { seg: 16 });
      P.plano(W * 0.85, 0.052, 0, H * 0.4, -D / 2 - 0.0008, ttom, { ry: Math.PI });
    } else {
      P.plano(W * 0.86, 0.05 * Math.min(1, W / (0.064 * s.tomadas)), 0, H * 0.55, D / 2 + 0.0008, ttom);   /* tomadas na frente (NBR 14136) */
      P.sub(-W * 0.28, H * 0.22, D / 2 + 0.004, { parte: 'f378:chave' }, (Q) => Q.caixa(0.022, 0.014, 0.008, 0, 0, 0, K.plastico(0x9b1c1c)));          /* chave liga/desliga — [378ª] funciona (js/objetos/funcoes-378.js) */
      [0x22c55e, 0xf59e0b, 0xef4444].forEach((cc, i) => { P.cilDeitado(0.0025, 0.0015, 'z', W * 0.05 + i * 0.016, H * 0.22, D / 2 + 0.0007, K.plastico([0x14532d, 0x5a3a08, 0x5a1414][i], 0.4), { seg: 8 }); P.sub(W * 0.05 + i * 0.016, H * 0.22, D / 2 + 0.0018, { parte: 'f378:led' + i }, (Q) => Q.cilDeitado(0.0025, 0.001, 'z', 0, 0, 0, K.led(cc), { seg: 8 })).visible = false; });
      P.cilDeitado(0.006, 0.012, 'z', W * 0.32, H * 0.22, D / 2 + 0.006, K.plastico(0x111111));          /* porta-fusível */
    }
    P.tubo([[-W * 0.3, 0.03, -D / 2], [-W * 0.3, 0.015, -D / 2 - 0.05], [-W * 0.1, 0.004, -D / 2 - 0.3]], 0.003, K.borracha(), { cabo: 1, curvo: true });   /* cabo de força */
  }
  registrar('estabilizador', { padrao: 'speedy_1000', modelos: {
    speedy_1000: { rotulo: 'Estabilizador 1000 VA, 6 tomadas NBR 14136 — 12,1 × 15 × 19,5 cm', info: 'Microprocessado, LEDs de rede/sobrecarga, fusível externo', w: 0.121, d: 0.15, h: 0.195, build: (P, c) => estab(P, c, { tomadas: 6 }) },
    nobreak_600: { rotulo: 'Nobreak 600 VA com display, 6 tomadas atrás — 10 × 30 × 16 cm', info: 'Medidas aproximadas de nobreaks de 600 VA de mesa', w: 0.1, d: 0.3, h: 0.16, build: (P, c) => estab(P, c, { tomadas: 6, nobreak: true }) },
    filtro_linha: { rotulo: 'Filtro de linha / régua 5 tomadas — 30 × 5,5 × 4,5 cm', w: 0.3, d: 0.055, h: 0.045, build: (P, c) => { const { K, W, H, D, T } = c; P.caixa(W, H, D, 0, H / 2, 0, K.plastico(c.cor || 0x1e2023, 0.5), { r: 0.01, tinta: true }); P.plano(W * 0.82, D * 0.82, 0.01, H + 0.0006, 0, K.textura('tomadas_5', (g, w, h) => { g.drawImage(texTomadas(T, 5).image, 0, 0, w, h); }, 320, 64), { rx: -Math.PI / 2 }); P.caixa(0.02, 0.008, 0.014, -W / 2 + 0.02, H + 0.004, 0, K.emissor(0xef4444, 0.7)); P.tubo([[W / 2, H / 2, 0], [W / 2 + 0.06, 0.004, 0], [W / 2 + 0.4, 0.003, 0.05]], 0.003, K.borracha(), { cabo: 1, curvo: true }); } },
  } });

  // ─────────────────────────── TELEFONES ───────────────────────────
  function perfilLateral(P, pts, largura, mat, opc) {   /* polígono (z, y) extrudado na largura (eixo x) */
    const T = P.T, s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
    const g = new T.ExtrudeGeometry(s, { depth: largura, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }); g.translate(0, 0, -largura / 2); g.rotateY(Math.PI / 2);
    return P.add(g, mat, 0, 0, 0, opc);
  }
  function telefone(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || s.cor || 0x2b2e33, 0.5), tec = K.plastico(0xd9dbde, 0.45);
    const hf = H * 0.42, ht = H * 0.78, inc = Math.atan2(ht - hf, D);
    perfilLateral(P, [[D / 2 - 0.003, 0.003], [-D / 2 + 0.003, 0.003], [-D / 2 + 0.003, ht], [D / 2 - 0.003, hf]], W - 0.006, corpo, { tinta: true });
    const yTopo = (z) => hf + (D / 2 - z) / D * (ht - hf);
    // teclado 4 × 3 na metade da frente
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const z = D / 2 - 0.025 - r * 0.018 - (s.ip ? 0 : 0), x = (k - 1) * 0.024 + (s.ip ? W * 0.18 : 0); P.caixa(0.017, 0.006, 0.012, x, yTopo(z) + 0.003, z, tec, { r: 0.003, rx: inc }); }
    if (s.ip) {   /* display + teclas de função */
      P.caixa(W * 0.55, 0.004, 0.05, -W * 0.12, yTopo(-0.02) + 0.002, -0.02, K.plastico(0x0e0f11, 0.25), { rx: inc });
      P.plano(W * 0.5, 0.042, -W * 0.12, yTopo(-0.02) + 0.0058, -0.02, K.textura('lcd_ip', (g, w, h) => { g.fillStyle = '#b8c9b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#28331f'; g.font = 'bold 22px monospace'; g.fillText('Ramal 2010', 8, 30); g.fillText('10:42', 8, 60); }, 160, 80), { rx: -Math.PI / 2 + inc });
      for (let i = 0; i < 4; i++) P.caixa(0.016, 0.005, 0.008, -W * 0.3 + i * 0.022, yTopo(0.025) + 0.003, 0.025, K.plastico(0x3a3d42), { rx: inc });
    }
    // monofone sobre o gancho (lado esquerdo) + cordão espiral
    /* [367ª] "fone no gancho encostando nas duas partes e virado para a base, sem partes voando": o fone ficava inclinado e a cápsula da
       frente flutuava 3 cm acima do tampo (que desce para a frente). Agora o lado esquerdo é um berço plano na altura de trás e o fone
       fica deitado nele, com as duas cápsulas (para baixo) apoiadas. */
    const xm = -W / 2 + 0.035, ym = ht + 0.012;
    P.caixa(0.062, ht - 0.011 - 0.003, D * 0.9, xm, 0.003 + (ht - 0.014) / 2, 0, corpo, { r: 0.006, tinta: true });   /* berço plano */
    P.caixa(0.05, 0.03, D * 0.92, xm, ym + 0.004, -0.002, corpo, { r: 0.012, tinta: true });
    [-1, 1].forEach((sz) => P.cil(0.024, 0.026, 0.026, xm, ym - 0.01, sz * (D / 2 - 0.03), corpo, { tinta: true }));
    const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 20 * Math.PI; pts.push([xm - 0.03 - t * 0.03 + Math.cos(a) * 0.006, 0.02 + Math.sin(a) * 0.006 + (1 - t) * 0.02, D / 2 - 0.03 - t * 0.08]); }
    P.tubo(pts, 0.0016, K.plastico(cor || s.cor || 0x2b2e33, 0.5), { cabo: 1, curvo: true });
  }
  registrar('telefone', { padrao: 'pleno', modelos: {
    pleno: { rotulo: 'Telefone com fio de mesa/parede — 14,5 × 20 × 9 cm', info: 'Teclado de 12 teclas, flash/redial/mute, monofone com cordão espiral', w: 0.145, d: 0.2, h: 0.09, build: (P, c) => telefone(P, c, {}) },
    ip: { rotulo: 'Telefone IP com display — 19 × 20 × 15 cm', info: 'Display de 2 linhas, teclas de função, PoE', w: 0.19, d: 0.2, h: 0.15, build: (P, c) => telefone(P, c, { ip: true, cor: 0x1c1d20 }) },
  } });

  // ─────────────────────────── GRAMPEADOR / CALCULADORA ───────────────────────────
  function grampeador(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = K.plastico(cor || 0x111214, 0.4), met = K.metal(0xb8bdc3, 0.3);
    P.caixa(W, H * 0.2, D, 0, H * 0.1, 0, corpo, { r: W * 0.4, tinta: true });                           /* base */
    P.caixa(W * 0.55, 0.002, D * 0.16, 0, H * 0.205, -D * 0.38, met);                                      /* bigorna */
    const ang = s.aberto ? 0.35 : 0.06;
    P.sub(0, H * 0.32, D / 2 - D * 0.08, { parte: 'f378:braco' }, (Q) => { const y0 = H * 0.32, z0 = D / 2 - D * 0.08; Q.caixa(W * 0.9, H * 0.42, D * 0.92, 0, H * 0.62 - y0, -D * 0.02 - z0, corpo, { r: W * 0.35, tinta: true, rx: ang });   /* braço — [378ª] gira no eixo de trás (E: grampear) */
      Q.caixa(W * 0.7, H * 0.25, D * 0.7, 0, H * 0.5 - y0, -D * 0.05 - z0, met, { rx: ang }); });                           /* trilho dos grampos */
    P.cilDeitado(H * 0.18, W * 1.02, 'x', 0, H * 0.32, D / 2 - D * 0.08, met);                            /* eixo traseiro */
  }
  registrar('grampeador', { padrao: 'mesa_26_6', modelos: {
    mesa_26_6: { rotulo: 'Grampeador de mesa 26/6 (até 25 folhas) — 5,5 × 17 × 7 cm', w: 0.055, d: 0.17, h: 0.07, build: (P, c) => grampeador(P, c, {}) },
    grande: { rotulo: 'Grampeador grande 23/8 (até 100 folhas) — 7 × 27 × 10 cm', w: 0.07, d: 0.27, h: 0.1, build: (P, c) => grampeador(P, c, { aberto: true }) },
  } });
  function calc(P, c, s) {
    const { K, W, H, D, T, cor } = c, corpo = K.plastico(cor || s.cor || 0x2b2e33, 0.5), inc = s.inclina || 0;
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.008, tinta: true, rx: inc });
    const yS = (z) => H / 2 + (H / 2) * Math.cos(inc) - z * Math.sin(inc) + 0.0006;   /* topo da caixa girada (rx = inc) em torno do centro */
    P.caixa(W * 0.82, 0.003, D * 0.2, 0, yS(-D * 0.32), -D * 0.32, K.plastico(0x111), { rx: inc });
    P.sub(0, yS(-D * 0.32) + 0.0018, -D * 0.32, { parte: 'f378:lcd', rx: -Math.PI / 2 + inc }, (Q) => Q.plano(W * 0.78, D * 0.17, 0, 0, 0, K.textura('lcd_calc', (g, w, h) => { g.drawImage(texTela(T, 'lcd', 'lcd').image, 0, 0, w, h); }, 256, 100, { roughness: 0.3 })));
    if (s.solar) P.caixa(W * 0.35, 0.0015, D * 0.06, W * 0.2, yS(-D * 0.45), -D * 0.45, K.plastico(0x3a2a20, 0.2), { rx: inc });
    const cols = s.cols || 5, rows = s.rows || 5, kw = W * 0.82 / cols, kd = D * 0.62 / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const z = -D * 0.15 + (r + 0.5) * kd, x = -W * 0.41 + (k + 0.5) * kw; const cc = k === cols - 1 ? 0xd9822b : (r === 0 ? 0x5c6168 : 0xe6e7e8); P.caixa(kw * 0.8, 0.005, kd * 0.75, x, yS(z) + 0.0025, z, K.plastico(cc, 0.45), { r: 0.002, rx: inc }); }
  }
  registrar('calculadora', { padrao: 'mesa12', modelos: {
    mesa12: { rotulo: 'Calculadora de mesa 12 dígitos, solar — 10,5 × 15 × 3 cm', w: 0.105, d: 0.15, h: 0.03, build: (P, c) => calc(P, c, { solar: true, inclina: -0.12 }) },
    cientifica: { rotulo: 'Calculadora científica — 8 × 16 × 1,7 cm', w: 0.08, d: 0.16, h: 0.017, build: (P, c) => calc(P, c, { cols: 5, rows: 8, cor: 0x1c1e22 }) },
  } });

  // ─────────────────────────── ARQUIVO / GAVETEIRO ───────────────────────────
  /* [375ª K] caixa oca com gavetas de verdade (E abre; o conteúdo fica em obj.conteudo375 — js/conter-375.js). Antes era um bloco maciço com
     frentes coladas: nada abria e não havia onde guardar. */
  function arquivo(P, c, s) {
    const { K, W, H, D, cor } = c, corpo = s.madeira ? K.madeira(cor || 0x9a7653, 'mdf') : K.pintado(cor || 0x8f959c), puxa = s.madeira ? K.metal(0x2a2b2e, 0.4) : K.cromo(), tn = !s.madeira, e = s.madeira ? 0.015 : 0.004;
    const rod = s.rodizios ? 0.06 : 0.01, hc = H - rod, zF = D / 2 - 0.018, prof = D - 0.022;
    [-1, 1].forEach((k) => P.caixa(e, hc - 0.03, prof, k * (W / 2 - e / 2), rod + (hc - 0.03) / 2, zF - prof / 2, corpo, { tinta: tn }));
    P.caixa(W - 2 * e, hc - 0.03, e, 0, rod + (hc - 0.03) / 2, zF - prof + e / 2, corpo, { tinta: tn }); P.caixa(W - 2 * e, e, prof - e, 0, rod + e / 2, zF - (prof - e) / 2, corpo, { tinta: tn });
    P.caixa(W + 0.004, 0.03, D, 0, H - 0.015, 0, corpo, { r: 0.003, tinta: tn });   /* tampo */
    const n = s.gavetas, alturas = s.alturas || Array(n).fill((hc - 0.04) / n), chapa = K.metal(0x9aa0a6, 0.5);
    let y = rod + 0.01;
    alturas.forEach((hg, i) => {
      if (i) P.caixa(W - 2 * e, 0.003, 0.03, 0, y - 0.003, zF - 0.016, corpo, { tinta: tn });   /* travessa entre as gavetas */
      const wi = W - 2 * e - 0.026, pg = prof - e - 0.02, hp = Math.max(0.05, Math.min(hg * 0.55, 0.16)), curso = pg * 0.86;
      [-1, 1].forEach((k) => P.caixa(0.008, 0.02, pg, k * (W / 2 - e - 0.005), y + 0.03, zF - pg / 2 - 0.004, chapa));   /* corrediças */
      P.sub(0, y, zF, { movel: { chave: 'gaveta:' + i, tipo: 'gaveta', curso: [0, 0, curso], rotulos: ['abrir a gaveta', 'fechar a gaveta'], interior: [-wi / 2, wi / 2, y + 0.012, y + hg - 0.02, zF - pg, zF - 0.01] } }, (Q) => {
        Q.caixa(W - 0.012, hg - 0.006, 0.018, 0, hg / 2, 0.009, corpo, { r: 0.002, tinta: tn });
        if (s.madeira) Q.caixa(W * 0.35, 0.012, 0.012, 0, hg - 0.035, 0.024, puxa, { r: 0.004 });
        else { Q.caixa(W * 0.42, 0.02, 0.022, 0, hg * 0.62, 0.029, puxa, { r: 0.006 }); Q.caixa(0.08, 0.035, 0.003, 0, hg * 0.78, 0.0195, K.plastico(0xf3f3ef)); }   /* puxador concha + porta-etiqueta */
        Q.caixa(wi, 0.002, pg, 0, 0.011, -pg / 2, chapa); [-1, 1].forEach((k) => Q.caixa(0.002, hp, pg, k * (wi / 2 - 0.001), 0.012 + hp / 2, -pg / 2, chapa)); Q.caixa(wi - 0.004, hp, 0.002, 0, 0.012 + hp / 2, -pg + 0.001, chapa);
        if (window.Pastas375) Pastas375.naGaveta({ caixa: (w, h, d, x, yy, z, m, o) => Q.caixa(w, h, d, x, yy + 0.012, z, m, o) }, c, 'gaveta:' + i, wi - 0.012, hg - 0.04, -pg, pg - 0.02);
      });
      y += hg;
    });
    P.cilDeitado(0.009, 0.01, 'z', W / 2 - 0.04, H - 0.015, D / 2 + 0.004, K.cromo());   /* fechadura (no tampo: a frente anda com a gaveta) */
    if (s.rodizios) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (W / 2 - 0.05), z = sz * (D / 2 - 0.06); P.cil(0.012, 0.012, 0.02, x, rod - 0.01, z, K.metal(0x333)); P.cilDeitado(0.022, 0.016, 'x', x, 0.022, z + 0.012, K.borracha()); });
  }
  registrar('arquivo', { padrao: 'aco4', modelos: {
    aco4: { rotulo: 'Arquivo de aço 4 gavetas p/ pasta suspensa — 47 × 57 × 136,2 cm', info: 'Chapa de aço com pintura eletrostática, fechadura, puxador e porta-etiqueta', w: 0.47, d: 0.57, h: 1.362, build: (P, c) => arquivo(P, c, { gavetas: 4 }) },
    aco3: { rotulo: 'Arquivo de aço 3 gavetas — 47 × 57 × 102 cm', w: 0.47, d: 0.57, h: 1.02, build: (P, c) => arquivo(P, c, { gavetas: 3 }) },
    volante: { rotulo: 'Gaveteiro volante 3 gavetas com rodízios — 40 × 50 × 62 cm', info: '1 gaveta de lápis + 2 comuns, vai embaixo da mesa', w: 0.4, d: 0.5, h: 0.62, build: (P, c) => arquivo(P, c, { gavetas: 3, rodizios: true, alturas: [0.12, 0.19, 0.24] }) },
    madeira2: { rotulo: 'Gaveteiro de MDF 2 gavetas — 45 × 50 × 72 cm', w: 0.45, d: 0.5, h: 0.72, build: (P, c) => arquivo(P, c, { gavetas: 2, madeira: true }) },
  } });

  // ─────────────────────────── QUADROS ───────────────────────────
  function quadroBranco(P, c, s) {
    const { K, W, H, D, T } = c, alu = K.metal(0xc4c8cd, 0.32), y0 = s.cavalete ? 0.85 : 0, hq = s.cavalete ? H - 0.85 : H;
    P.caixa(W, hq, 0.012, 0, y0 + hq / 2, 0, s.cortica ? K.textura('cortica', (g, w, h) => g.drawImage(texCortica(T).image, 0, 0, w, h), 256, 256, { roughness: 0.95 }) : K.brilho(0xf7f8f9), { parte: 'superficie' });
    const m = 0.022; [hq - m / 2 + 0.001, m / 2 - 0.001].forEach((y) => P.caixa(W + 0.002, m, 0.02, 0, y0 + y, 0.002, alu, { r: 0.004 })); [-1, 1].forEach((sx) => P.caixa(m, hq - 2 * m + 0.01, 0.02, sx * (W / 2 - m / 2 + 0.001), y0 + hq / 2, 0.002, alu, { r: 0.004 }));   /* [378ª] moldura 1 mm além da chapa (as laterais ficavam no mesmo plano) e montantes entre as travessas */
    if (s.cortica) {
      [[-0.25, 0.6, 0], [0.05, 0.55, 1], [0.3, 0.62, 2], [-0.1, 0.25, 3]].forEach(([fx, fy, i]) => { const x = fx * W, y = y0 + fy * hq; P.plano(0.15, 0.19, x, y, 0.0072, K.textura('anot_' + i, (g, w, h) => g.drawImage(texPapelAnot(T, i).image, 0, 0, w, h), 128, 160), { rz: (i - 1.5) * 0.06 }); P.esfera(0.006, x, y + 0.08, 0.012, K.plastico([0xe53935, 0x1e88e5, 0x43a047, 0xfdd835][i], 0.3)); });
    } else {
      P.caixa(W * 0.5, 0.012, 0.06, 0, y0 + 0.006, 0.035, alu, { r: 0.004 });                                  /* calha para pincéis */
      [[0x1e3a8a, -0.18], [0xb91c1c, -0.08], [0x111111, 0.02]].forEach(([cc, x]) => { P.cilDeitado(0.0085, 0.13, 'x', W * x, y0 + 0.021, 0.04, K.plastico(cc, 0.35)); });
      P.caixa(0.12, 0.03, 0.05, W * 0.18, y0 + 0.027, 0.04, K.plastico(0x2f3338));                               /* apagador */
    }
    if (s.cavalete) { const p = K.metal(0x2c2e31, 0.5); [[-W * 0.4, 0.25], [W * 0.4, 0.25], [0, -0.45]].forEach(([x, z]) => P.tubo([[x * 0.6, y0 + hq * 0.3, 0], [x, 0.01, z]], 0.012, p)); P.caixa(W * 0.9, 0.025, 0.05, 0, y0 - 0.02, 0.02, p); }
  }
  registrar('quadro', { padrao: 'branco120', modelos: {
    branco120: { rotulo: 'Quadro branco 120 × 90 cm, moldura de alumínio', info: 'Fórmica brilhante, calha para pincéis e apagador; borda inferior a ~0,90 m', w: 1.2, d: 0.08, h: 0.9, y0: 0.9, build: (P, c) => quadroBranco(P, c, {}) },
    branco200: { rotulo: 'Quadro branco 200 × 120 cm (sala de aula/reunião)', w: 2.0, d: 0.08, h: 1.2, y0: 0.85, build: (P, c) => quadroBranco(P, c, {}) },
    cortica: { rotulo: 'Quadro de avisos de cortiça 90 × 60 cm, com recados', w: 0.9, d: 0.03, h: 0.6, y0: 1.2, build: (P, c) => quadroBranco(P, c, { cortica: true }) },
    cavalete: { rotulo: 'Quadro branco com cavalete (flip chart) 90 × 60 cm — altura 1,80 m', w: 0.9, d: 0.7, h: 1.8, build: (P, c) => quadroBranco(P, c, { cavalete: true }) },
  } });
  function pintura(P, c, s) {
    const { K, W, H, D, T } = c, mold = s.preto ? K.plastico(0x141414, 0.35) : K.madeira(0x5b3a22), lar = s.larg || 0.04;
    const arte = K.textura('arte_' + s.seed, (g, w, h) => g.drawImage(texArte(T, 'p' + s.seed, s.seed).image, 0, 0, w, h), 256, 192, { roughness: 0.85 });
    if (s.passe) { P.caixa(W - lar * 2, H - lar * 2, 0.004, 0, H / 2, D / 2 - 0.012, K.papel(0xf5f3ee)); P.plano(W - lar * 2 - 0.08, H - lar * 2 - 0.08, 0, H / 2, D / 2 - 0.0095, arte); P.caixa(W - lar * 2, H - lar * 2, 0.002, 0, H / 2, D / 2 - 0.006, K.vidro(0xffffff, 0.12), { solta: true }); }
    else { P.caixa(W - lar * 2, H - lar * 2, D * 0.6, 0, H / 2, -D * 0.1, K.papel(0xefe8da)); P.plano(W - lar * 2, H - lar * 2, 0, H / 2, D * 0.2 + 0.0005, arte); }
    [[0, H - lar / 2, W, lar], [0, lar / 2, W, lar]].forEach(([x, y, w, h]) => P.caixa(w, h, D, x, y, 0, mold, { r: 0.004 })); [-1, 1].forEach((sx) => P.caixa(lar, H - lar * 2, D, sx * (W / 2 - lar / 2), H / 2, 0, mold));
  }
  registrar('quadro-parede', { padrao: 'pintura60', modelos: {
    pintura60: { rotulo: 'Pintura em tela 60 × 40 cm, moldura de madeira', info: 'Paisagem genérica gerada (sem obra real)', w: 0.6, d: 0.035, h: 0.4, y0: 1.4, build: (P, c) => pintura(P, c, { seed: 3 }) },
    pintura100: { rotulo: 'Pintura grande 100 × 70 cm, moldura de madeira', w: 1.0, d: 0.04, h: 0.7, y0: 1.25, build: (P, c) => pintura(P, c, { seed: 11, larg: 0.05 }) },
    foto30: { rotulo: 'Foto 30 × 40 cm com passe-partout e vidro, moldura preta', w: 0.3, d: 0.025, h: 0.4, y0: 1.45, build: (P, c) => pintura(P, c, { seed: 22, preto: true, passe: true, larg: 0.02 }) },
  } });
  function retrato(P, c, s) {
    const { K, W, H, D, T } = c, mold = s.digital ? K.plastico(0x111214, 0.3) : K.madeira(0xc49a6c), inc = 0.18;
    const arte = s.digital ? K.textura('arte_dig', (g, w, h) => g.drawImage(texArte(T, 'd', 5).image, 0, 0, w, h), 256, 192, { emissive: 0x222222, roughness: 0.3 }) : K.textura('arte_r' + s.seed, (g, w, h) => g.drawImage(texArte(T, 'r' + s.seed, s.seed).image, 0, 0, w, h), 256, 192);
    const hh = H / Math.cos(inc), lar = s.digital ? 0.012 : 0.015, zc = 0;
    P.caixa(W, hh, 0.012, 0, H / 2, zc, mold, { rx: -inc, r: 0.003 });
    P.plano(W - lar * 2, hh - lar * 2, 0, H / 2 + Math.sin(inc) * 0.001, zc + 0.0065, arte, { rx: -inc });
    P.caixa(W * 0.25, H * 0.8, 0.004, 0, H * 0.392, zc - H * 0.182, mold, { rx: 0.3 });   /* pé traseiro */
    if (s.digital) P.cilDeitado(0.002, 0.002, 'z', W / 2 - 0.02, H * 0.08, zc + 0.0068 + H * 0.42 * Math.tan(inc), K.led(0x3b82f6));
  }
  registrar('quadro-mesa', { padrao: 'r10x15', modelos: {
    r10x15: { rotulo: 'Porta-retrato de mesa 10 × 15 cm (madeira)', w: 0.13, d: 0.08, h: 0.18, build: (P, c) => retrato(P, c, { seed: 4 }) },
    r15x21: { rotulo: 'Porta-retrato de mesa 15 × 21 cm (madeira)', w: 0.18, d: 0.1, h: 0.24, build: (P, c) => retrato(P, c, { seed: 9 }) },
    digital: { rotulo: 'Porta-retrato digital 8" — 21 × 9 × 16 cm', w: 0.21, d: 0.09, h: 0.16, build: (P, c) => retrato(P, c, { digital: true }) },
  } });
})();
