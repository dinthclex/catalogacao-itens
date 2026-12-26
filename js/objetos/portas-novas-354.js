/* js/objetos/portas-novas-354.js — [354ª] lote F (2ª parte): PORTAS NOVAS 20 a 24 (window.PortasNovas354), montadas com as peças da Porta 4
 * (js/objetos/od-esquadrias-aluminio.js: caixilho de alumínio com vidro, haste do meio, bandeira maxim-ar e alavanca).
 *
 * Pedidos (verbatim):
 *  • "deve ter uma versão da porta 4 (alumínio com vidro) semelhante a porta 7 (com uma folha maior e outra menor)." → Porta 20.
 *  • "deve ter uma versão da porta 4 com duas folhas, com a possibilidade de deixar as bandeiras fixas na parte de cima (sem poder abrir). O
 *    sistema antipânico deve ser com um mecanismo móvel, ou seja, ao empurrar a haste preta horizontal, ela move um mecanismo que destrava a
 *    porta. A placa de 'SAÍDA' deve ficar na parte de baixo da bandeira de cima e deve ser opcional. A largura desta nova versão deve ser de
 *    241,5cm. [...] O adesivo 'APERTE E EMPURRE' ('aperte e empurre.png') deve ser opcional e ficar logo acima da haste do meio da porta, entre
 *    o vidro de cima e o vidro de baixo, do lado que tem a haste horizontal do sistema antipânico." → Porta 21.
 *  • "deve ter uma porta como a porta 6, mas com o estilo da porta 4." → Porta 22.
 *  • "deve ter uma porta de grade com marco fino de metal (pasta 'porta de grade')." → Porta 23.
 *  • "deve ter uma porta de grade, semelhante a porta 10, mas com a parte menor sem abrir (pasta 'porta de grade 2'). Os chumbadores são
 *    horizontais e vão, paralelos ao chão." → Porta 24.
 *
 * Construção (fotos + catálogos):
 *  • 20/21/22 — o mesmo marco de perfil 2,5 × 3,7 cm da Porta 4 rente à face de fora, travessa no topo das folhas e bandeira em cima; cada
 *    folha é o caixilho de 8 cm com a haste do meio de 10 cm e os dois vidros (folhaAluminio). A folha passiva (sem maçaneta) tem 2 ferrolhos
 *    de embutir. Porta 20: folha de 115 cm (a da Porta 4) + folha de 34 cm (a proporção da Porta 7), a menor fica fechada (abre pelo painel).
 *    Porta 22: 2 folhas iguais de ~85,5 cm (as medidas da Porta 6: 178,8 × 265,4 cm, folha de 210 cm).
 *  • 21 — 241,5 cm, 2 folhas que abrem juntas no sentido da fuga, bandeira dividida em 2 vidros (fixos por padrão; ou maxim-ar), barra
 *    antipânico em cada folha (NBR 11785: tubo de empurrar entre 2 mecanismos, a 0,90–1,10 m do piso — aqui na altura da haste do meio),
 *    com o MECANISMO MÓVEL: ao abrir, a barra afunda 1,8 cm e as 2 hastes verticais (trinco de cima e de baixo, fechamento em 2 pontos)
 *    recolhem 2 cm; quando a porta termina de abrir, a barra volta (mola). Mola aérea em cada folha (fecha sozinha em 4 s, opcional). Placa
 *    SAÍDA (NBR 13434) colada na parte de baixo da bandeira, do lado de quem sai (opcional). Adesivo "APERTE E EMPURRE" (verde, boneco
 *    correndo — desenhado em canvas a partir da foto) logo acima da haste do meio de cada folha, do lado da barra (opcional).
 *  • 23 — grade de ferro: marco de tubo 3 × 3 cm (fino), folha com quadro de tubo 3 × 3 cm, barras redondas Ø 1,2 cm a cada ~11 cm, 2
 *    travessas chatas, 3 gonzos (dobradiças de pino) e a fechadura de sobrepor com bola; cor azul das fotos (muda pela Cor).
 *  • 24 — a mesma grade em 2 partes (como a Porta 10: 148 × 214,5 cm): a parte maior abre; a menor (45 cm) é fixa, soldada no marco, separada
 *    por um montante. Chumbadores HORIZONTAIS (barras chatas com a ponta dobrada, paralelas ao chão) saindo das laterais do marco para dentro
 *    da parede, 3 de cada lado — aparecem também na planta 2D.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const ALU = 0xd5cfbf, AZUL = 0x2f4f9a;
  const TIPOS = {
    aluminio_vidro_2f_desiguais: { label: 'Porta 20 — alumínio com vidro, folha maior + folha menor (como a Porta 7), bandeira maxim-ar (155 × 271 cm)', preset: { largura: 1.55, altura: 2.71 }, cor: ALU,
      cfg: { folhaAltura: 2.13, haste: 0.10, alturaHaste: 0.98, contorno: 0.08, perfil: 0.025, prof: 0.037, folhaMenor: 0.34, ambasFolhas: false } },
    aluminio_vidro_2f_antipanico: { label: 'Porta 21 — alumínio com vidro, 2 folhas com antipânico de barra móvel, bandeiras fixas, placa SAÍDA (241,5 × 271 cm)', preset: { largura: 2.415, altura: 2.71 }, cor: ALU,
      cfg: { folhaAltura: 2.13, haste: 0.10, alturaHaste: 0.98, contorno: 0.08, perfil: 0.025, prof: 0.037, ambasFolhas: true, bandeirasFixas: true, placaSaida: true, adesivo: true, molaFecha: true } },
    aluminio_vidro_2f_iguais: { label: 'Porta 22 — como a Porta 6 (2 folhas iguais com bandeira), no estilo da Porta 4 (178,8 × 265,4 cm)', preset: { largura: 1.788, altura: 2.654 }, cor: ALU,
      cfg: { folhaAltura: 2.10, haste: 0.10, alturaHaste: 0.98, contorno: 0.08, perfil: 0.025, prof: 0.037, ambasFolhas: true } },
    grade_marco_fino: { label: 'Porta 23 — de grade, com marco fino de metal (95 × 212 cm)', preset: { largura: 0.95, altura: 2.12 }, cor: AZUL,
      cfg: { tubo: 0.03, barra: 0.012, passo: 0.11, travessas: 2 } },
    grade_parte_fixa: { label: 'Porta 24 — de grade em 2 partes, a menor fixa, chumbadores horizontais (148 × 214,5 cm)', preset: { largura: 1.48, altura: 2.145 }, cor: AZUL,
      cfg: { tubo: 0.03, barra: 0.012, passo: 0.11, travessas: 2, parteFixa: 0.45, chumbadores: 3 } },
    /* [356ª] "Sobre uma nova Porta, na pasta 'nova porta' [...] Ela tem a mesma altura da porta 7, abre um recorte na parede de 86,3cm. A parte de
       cima é uma estrutura de alumínio [...] São entre 9 e 10 tiras de alumínio. Acredito que são para passagem de ar. O marco é de alumínio
       também. Nesse prédio da foto, essas portas dão para o banheiro." — é a BANDEIRA DE VENEZIANA FIXA (ventilação permanente do banheiro:
       aletas inclinadas que deixam o ar passar e impedem a visão), sobre uma folha lisa pintada, no marco de alumínio. */
    veneziana_aluminio_1f: { label: 'Porta 25 — folha lisa com bandeira de veneziana de alumínio (ventilação, banheiro), marco de alumínio (86,3 × 273 cm)', preset: { largura: 0.863, altura: 2.73 }, cor: 0x1f4f9e,
      cfg: { folhaAltura: 2.10, laminas: 10, perfil: 0.04, prof: 0.06, inclinacao: 45 } },
  };
  const ANTI = new Set();   /* mecanismos antipânico vivos: { el, k ('p'|'f2'), barra, cima, baixo, press, eng } */

  /* ───────── adesivo "APERTE E EMPURRE" (canvas: placa verde, boneco correndo empurrando a barra, letras brancas) ───────── */
  let texAE = null;
  function texAdesivo(T) {
    if (texAE) return texAE;
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#0d5c33'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#d9f2e2'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 236);
    g.strokeStyle = '#e8f5ec'; g.fillStyle = '#e8f5ec'; g.lineCap = 'round'; g.lineWidth = 18;
    g.beginPath(); g.arc(108, 62, 20, 0, Math.PI * 2); g.fill();                               /* cabeça */
    g.beginPath(); g.moveTo(100, 88); g.lineTo(84, 150); g.stroke();                           /* tronco inclinado */
    g.beginPath(); g.moveTo(98, 100); g.lineTo(140, 116); g.lineTo(168, 108); g.stroke();       /* braço empurrando */
    g.beginPath(); g.moveTo(96, 104); g.lineTo(60, 122); g.stroke();                           /* outro braço */
    g.beginPath(); g.moveTo(84, 150); g.lineTo(118, 182); g.lineTo(110, 226); g.stroke();       /* perna da frente */
    g.beginPath(); g.moveTo(84, 150); g.lineTo(56, 186); g.lineTo(26, 192); g.stroke();         /* perna de trás */
    g.lineWidth = 10; g.beginPath(); g.moveTo(182, 40); g.lineTo(182, 220); g.stroke();         /* a porta */
    g.beginPath(); g.moveTo(170, 108); g.lineTo(194, 108); g.stroke();                         /* a barra */
    g.font = 'bold 58px Arial, Helvetica, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('APERTE E', 214, 92); g.fillText('EMPURRE', 214, 168);
    const t = new T.CanvasTexture(c); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.userData = { compartilhado: true }; return (texAE = t);
  }

  /* ───────── portas de alumínio de 2 folhas (20, 21, 22) ───────── */
  function montarAluminio(x) {
    const { T, engine, el, s, M, C, folhas, extras, W, H, prof, hs, sw, wf, cw } = x, Hh = x.H4;
    const p = num(s.perfil, 0.025), d = num(s.prof, 0.037), z0 = prof / 2 - d / 2, hF = Math.min(H - 0.15, num(s.folhaAltura, 2.13)), folga = 0.004;
    C.caixa(p, H, d, -W / 2 + p / 2, H / 2, z0, M.alu); C.caixa(p, H, d, W / 2 - p / 2, H / 2, z0, M.alu); C.caixa(W - 2 * p, p, d, 0, H - p / 2, z0, M.alu);
    const yT = hF + folga; C.caixa(W - 2 * p, p, d, 0, yT + p / 2, z0, M.alu);
    const hb = H - p - (yT + p), wb = W - 2 * p, yB0 = yT + p;
    if (el.tipo === 'aluminio_vidro_2f_antipanico') {
      C.caixa(p, hb, d, 0, yB0 + hb / 2, z0, M.alu);                               /* montante do meio da bandeira */
      const w2 = (wb - p) / 2;
      [-1, 1].forEach((sg, i) => {
        const cx = sg * (p / 2 + w2 / 2);
        if (s.bandeirasFixas !== false) { C.anel(w2, hb, 0.024, d - 0.004, cx, yB0 + hb / 2, z0, M.alu); Hh.vidraca(C, engine, M, w2 - 0.048, hb - 0.048, cx, yB0 + hb / 2, z0, d - 0.004); }
        else {
          const g = Hh.bandeiraMaximAr(T, engine, M, el, i ? 'bandeiraAberta2' : 'bandeiraAberta', w2 - 0.006, hb - 0.006, d - 0.008, 0.024, 0.014, 0.005, H - p - 0.003, z0, w2, 30);
          g.forEach((o) => { o.position.x += cx; }); extras.push(...g);
          extras.push(Hh.alavancaBandeira(T, M, el, i ? 'bandeiraAberta2' : 'bandeiraAberta', cx + sg * (w2 / 2 - 0.07), yT + p / 2, z0 - d / 2 - 0.004));
        }
      });
      if (s.placaSaida !== false) extras.push(placaSaida(T, wf, cw, Hh, yB0 + 0.1, z0 - sw * (d / 2 + 0.011), sw));
    } else {
      extras.push(...Hh.bandeiraMaximAr(T, engine, M, el, 'bandeiraAberta', wb - 0.006, hb - 0.006, d - 0.008, 0.024, 0.014, 0.005, H - p - 0.003, z0, wb, 30));
      extras.push(Hh.alavancaBandeira(T, M, el, 'bandeiraAberta', hs * (W / 2 - p - 0.07), yT + p / 2, z0 - d / 2 - 0.004));
    }
    Hh.sulcoInterno(C, M, W, H, 0, H / 2, z0 - d / 2 - 0.002);
    [-1, 1].forEach((k) => C.caixa(W + 0.02, 0.01, 0.01, 0, 0.005, z0 + k * 0.012, M.aluE));   /* soleira */
    const livre = W - 2 * p - 3 * folga, Hf = hF - folga;
    let Wa, Wb;
    if (el.tipo === 'aluminio_vidro_2f_desiguais') { Wb = Math.max(0.2, Math.min(livre / 2, num(s.folhaMenor, 0.34))); Wa = livre - Wb; } else { Wa = Wb = livre / 2; }
    const cA = hs * (W / 2 - p - folga - Wa / 2), cB = -hs * (W / 2 - p - folga - Wb / 2);
    folhas.push({ g: Hh.folhaAluminio(T, engine, M, Wa, Hf, d, s, hs), Wf: Wa, Hf, yF0: folga, hingeSign: hs, principal: true, centro: cA });
    folhas.push({ g: Hh.folhaAluminio(T, engine, M, Wb, Hf, d, s, -hs, el.tipo === 'aluminio_vidro_2f_antipanico' ? {} : { semMacaneta: true, ferrolhos: true }), Wf: Wb, Hf, yF0: folga, hingeSign: -hs, principal: false, centro: cB });
    if (el.tipo === 'aluminio_vidro_2f_antipanico') folhas.forEach((f, i) => { try { antipanico(T, wf, cw, el, f, s, sw, d, i ? 'f2' : 'p', engine); if (s.adesivo !== false) adesivo(T, f, s, sw, d); } catch (e) { console.warn('[antipânico 354]', e); } });
    return z0;
  }
  function placaSaida(T, wf, cw, Hh, y, z, sw) {
    const Mt = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.5, metalness: 0 }, o || {}));
    const tx = Hh.texSaida352(T), face = () => wf ? Mt(0) : new T.MeshStandardMaterial({ map: tx, emissive: 0x0b3d1f, emissiveMap: tx, emissiveIntensity: 0.6, roughness: 0.5 });
    const g = new T.Group(); g.userData.parte = 'placaSaida354';
    const placa = new T.Mesh(new T.BoxGeometry(0.36, 0.16, 0.012), wf ? Mt(0) : [Mt(0x00873e), Mt(0x00873e), Mt(0x00873e), Mt(0x00873e), face(), face()]);
    placa.position.set(0, y, z); if (sw > 0) placa.rotation.y = Math.PI; g.add(placa); return g;
  }
  /** barra antipânico com mecanismo móvel numa folha (no grupo da folha: gira junto) */
  function antipanico(T, wf, cw, el, f, s, sw, e, k, engine) {
    const Mt = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.4, metalness: 0.6 }, o || {}));
    const preto = Mt(0x17181a, { metalness: 0.2, roughness: 0.6 }), inox = Mt(0xc9cdd2), corpo = Mt(0x9ea3a9, { metalness: 0.5 });
    const leaf = f.g, Wf = f.Wf, Hf = f.Hf, hs = f.hingeSign, zE = -sw * (e / 2), zM = sw * (e / 2);
    const yB = -Hf / 2 + Math.max(0.9, Math.min(1.1, num(s.alturaHaste, 0.98))), xa = hs * (Wf / 2 - 0.09), xb = -hs * (Wf / 2 - 0.06);
    const box = (pai, w, h, d, x, y, z, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); pai.add(q); return q; };
    [xa, xb].forEach((x) => box(leaf, 0.08, 0.10, 0.05, x, yB, zE - sw * 0.025, preto));                       /* caixas dos mecanismos */
    const barra = new T.Group(); barra.position.set(0, 0, 0); leaf.add(barra);
    const tubo = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, Math.abs(xb - xa) - 0.06, 18), preto); tubo.rotation.z = Math.PI / 2; tubo.position.set((xa + xb) / 2, yB, zE - sw * 0.072); barra.add(tubo);
    [xa, xb].forEach((x) => box(barra, 0.03, 0.03, 0.03, x - Math.sign(x - (xa + xb) / 2) * 0.045, yB, zE - sw * 0.06, preto));   /* braços da barra */
    /* hastes do trinco (fechamento em 2 pontos: em cima e no chão), do lado do mecanismo do trinco */
    const Lc = Hf / 2 - 0.04 - (yB + 0.05), Lb = (yB - 0.05) - (-Hf / 2 + 0.04);
    const cima = box(leaf, 0.016, Lc, 0.01, xb, yB + 0.05 + Lc / 2, zE - sw * 0.008, inox);
    const baixo = box(leaf, 0.016, Lb, 0.01, xb, -Hf / 2 + 0.04 + Lb / 2, zE - sw * 0.008, inox);
    box(cima, 0.03, 0.04, 0.018, 0, Lc / 2 - 0.02, -sw * 0.004, preto); box(baixo, 0.03, 0.04, 0.018, 0, -Lb / 2 + 0.02, -sw * 0.004, preto);   /* pontas (trincos) */
    if (s.molaFecha !== false) { box(leaf, 0.25, 0.05, 0.045, hs * (Wf / 2 - 0.2), Hf / 2 - 0.06, zM + sw * 0.0225, corpo); box(leaf, 0.24, 0.016, 0.012, hs * (Wf / 2 - 0.2) - hs * 0.12, Hf / 2 - 0.02, zM + sw * 0.05, preto); }
    const it = { el, k, barra, cima, baixo, y0c: cima.position.y, y0b: baixo.position.y, sw, press: 0, eng: engine }; ANTI.add(it);
  }
  function adesivo(T, f, s, sw, e) {
    const Hf = f.Hf, ct = Math.max(0.03, num(s.contorno, 0.08)), hs = Math.max(0.03, num(s.haste, 0.10));
    const yH = Math.max(ct + 0.2, Math.min(Hf - ct - 0.2, num(s.alturaHaste, 0.98) - 0.005)) - Hf / 2, w = Math.min(0.26, f.Wf - 2 * ct - 0.04), h = w / 2;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texAdesivo(T), toneMapped: false }));
    m.position.set(0, yH + hs / 2 + 0.02 + h / 2, -sw * 0.0042); if (sw > 0) m.rotation.y = Math.PI; m.userData.parte = 'adesivo354'; f.g.add(m);
  }
  /* animação do mecanismo: ao começar a abrir, a barra afunda e as hastes recolhem; aberta (> 60°) ou fechada, voltam */
  function animarAnti(engine, dt) {
    if (!ANTI.size) return;
    ANTI.forEach((it) => {
      if (it.eng !== engine) { if (it.eng && it.eng._estudio3d) ANTI.delete(it); return; } let q = it.barra, raiz = null; while (q) { raiz = q; q = q.parent; } if (raiz !== engine.scene) { if (!it.barra.parent || !it.barra.parent.parent) ANTI.delete(it); return; }
      const rt = engine._doorRuntime && engine._doorRuntime.get(it.el.id); if (!rt) return;
      const ang = it.k === 'p' ? +rt.anguloAtualAnim || 0 : (rt.folha2_265 ? +rt.folha2_265.ang || 0 : 0), alvo = it.k === 'p' ? (it.el.aberta || +it.el.anguloAbertura > 0 ? 90 : 0) : ang;
      const quer = (ang > 0.3 && ang < 60) || (alvo > 0 && ang < 60 && it.k === 'p') ? 1 : 0;
      const dP = quer - it.press; if (Math.abs(dP) < 1e-3) return; it.press += Math.sign(dP) * Math.min(Math.abs(dP), 8 * Math.max(0.016, Math.min(0.1, dt || 0.016)));
      it.barra.position.z = it.sw * 0.018 * it.press; it.cima.position.y = it.y0c - 0.02 * it.press; it.baixo.position.y = it.y0b + 0.02 * it.press;
    });
  }
  /* mola aérea da Porta 21: fecha sozinha 4 s depois de aberta */
  function molaFecha(engine) {
    const portas = engine.mapData && engine.mapData.portas; if (!portas) return; const agora = performance.now();
    for (const el of portas) {
      if (!el || el.tipo !== 'aluminio_vidro_2f_antipanico') continue; const s = cfg(el); if (s.molaFecha === false) continue;
      const ab = el.aberta || (el.anguloAbertura != null && +el.anguloAbertura > 0); if (!ab) { el._abertaDesde354 = 0; continue; }
      if (!el._abertaDesde354) { el._abertaDesde354 = agora; continue; }
      if (agora - el._abertaDesde354 > 4000) { el._abertaDesde354 = 0; el._velocidadeGrausPorSeg = 25; el.aberta = false; if (el.anguloAbertura != null) el.anguloAbertura = 0; }
    }
  }

  /* ───────── portas de grade (23, 24) ───────── */
  function materiaisGrade(T, wf, cw, cor) {
    if (wf) { const b = new T.MeshBasicMaterial({ color: cw, wireframe: true }); return { pint: b, pintE: b, preto: b, cromo: b, chumb: b }; }
    const c = new T.Color(cor);
    return { pint: new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.25 }), pintE: new T.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.8), roughness: 0.6, metalness: 0.25 }),
      preto: new T.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.6, metalness: 0.3 }), cromo: new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 }),
      chumb: new T.MeshStandardMaterial({ color: 0x6b6f75, roughness: 0.7, metalness: 0.3 }) };
  }
  /** painel de grade w × h centrado (0,0) no Coletor: quadro de tubo, barras redondas, travessas chatas */
  function painelGrade(C, M, w, h, s, cx, cy, z) {
    const tb = Math.max(0.015, num(s.tubo, 0.03)), br = Math.max(0.006, num(s.barra, 0.012)), passo = Math.max(0.06, num(s.passo, 0.11)), nT = Math.max(0, Math.min(4, Math.round(num(s.travessas, 2))));
    C.anel(w, h, tb, tb, cx, cy, z, M.pint);
    const li = w - 2 * tb, n = Math.max(1, Math.round(li / passo) - 1), dx = li / (n + 1);
    for (let i = 1; i <= n; i++) C.cil(br / 2, h - 2 * tb, cx - li / 2 + i * dx, cy, z, M.pint, 'y', 8);
    for (let i = 1; i <= nT; i++) C.caixa(li, 0.03, 0.008, cx, cy - h / 2 + tb + i * (h - 2 * tb) / (nT + 1), z, M.pint);
  }
  function folhaGrade(T, M, Wf, Hf, s, lado, Coletor) {
    const C = new Coletor(T); painelGrade(C, M, Wf, Hf, s, 0, 0, 0);
    const tb = Math.max(0.015, num(s.tubo, 0.03)), xm = -lado * (Wf / 2 - tb / 2), ym = -Hf / 2 + 1.0;
    C.caixa(0.10, 0.14, 0.045, xm + lado * 0.03, ym, -0.03, M.preto);                       /* fechadura de sobrepor */
    C.cil(0.006, 0.05, xm + lado * 0.03, ym + 0.03, 0.03, M.cromo, 'z', 10); C.geo(new T.SphereGeometry(0.024, 14, 10), M.cromo, xm + lado * 0.03, ym + 0.03, 0.06);   /* bola */
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((y) => { C.cil(0.011, 0.1, lado * (Wf / 2 + 0.01), y, 0, M.pintE, 'y', 12); C.caixa(0.03, 0.06, 0.006, lado * (Wf / 2 - 0.01), y, 0, M.pintE); });   /* gonzos (meia de cima, na folha) */
    return C.fechar(new T.Group());
  }
  function montarGrade(x) {
    const { T, engine, el, s, C, folhas, extras, W, H, prof, hs, wf, cw } = x, Hh = x.H4;
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : TIPOS[el.tipo].cor, M = materiaisGrade(T, wf, cw, cor);
    const tb = Math.max(0.015, num(s.tubo, 0.03)), z0 = prof / 2 - tb / 2 - 0.002, folga = 0.006;
    C.caixa(tb, H, tb, -W / 2 + tb / 2, H / 2, z0, M.pint); C.caixa(tb, H, tb, W / 2 - tb / 2, H / 2, z0, M.pint); C.caixa(W - 2 * tb, tb, tb, 0, H - tb / 2, z0, M.pint);   /* marco fino de tubo */
    let livreW = W - 2 * tb, cFolha = 0;
    if (el.tipo === 'grade_parte_fixa') {
      const wfx = Math.max(0.2, Math.min(livreW - 0.4, num(s.parteFixa, 0.45))), xM = -hs * (W / 2 - tb - wfx - tb / 2);
      C.caixa(tb, H - tb, tb, xM, (H - tb) / 2, z0, M.pint);                                       /* montante entre a parte fixa e a folha */
      painelGrade(C, M, wfx, H - tb, s, -hs * (W / 2 - tb - wfx / 2), (H - tb) / 2, z0);            /* parte fixa, soldada */
      livreW = livreW - wfx - tb; cFolha = hs * (W / 2 - tb - livreW / 2);
      /* chumbadores horizontais (paralelos ao chão), 3 por lado, entrando 10 cm na parede, com a ponta dobrada */
      const nC = Math.max(2, Math.min(5, Math.round(num(s.chumbadores, 3))));
      const CC = new Hh.Coletor(T);
      for (let i = 0; i < nC; i++) { const y = 0.25 + i * (H - 0.5) / (nC - 1); [-1, 1].forEach((sg) => { CC.caixa(0.11, 0.03, 0.005, sg * (W / 2 + 0.055), y, z0, M.chumb); CC.caixa(0.005, 0.05, 0.005, sg * (W / 2 + 0.108), y - 0.01, z0, M.chumb); }); }
      const gC = CC.fechar(new T.Group()); gC.userData.parte = 'chumbadores354'; gC.traverse((o) => { if (o.isMesh) o.userData.mac334 = true; }); extras.push(gC);   /* fora da medida do corte da parede (o vão continua o do marco) */
    }
    const Wf = livreW - 2 * folga, Hf = H - tb - folga - 0.01;
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((y) => C.cil(0.011, 0.1, cFolha + hs * (Wf / 2 + 0.01), 0.01 + Hf / 2 + y - 0.1, z0, M.pintE, 'y', 12));   /* gonzos (meia de baixo, no marco) */
    folhas.push({ g: folhaGrade(T, M, Wf, Hf, s, hs, Hh.Coletor), Wf, Hf, yF0: 0.01, hingeSign: hs, principal: true, centro: cFolha });
    return z0;
  }

  /* ───────── [356ª] Porta 25: folha lisa + bandeira de veneziana de alumínio ───────── */
  function montarVeneziana(x) {
    const { T, el, s, C, folhas, W, H, prof, hs, wf, cw } = x, Hh = x.H4;
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : TIPOS[el.tipo].cor, MG = materiaisGrade(T, wf, cw, cor);
    const alu = wf ? MG.pint : new T.MeshStandardMaterial({ color: ALU, roughness: 0.35, metalness: 0.6 }), aluE = wf ? MG.pint : new T.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.45, metalness: 0.55 });
    const p = Math.max(0.025, num(s.perfil, 0.04)), d = Math.max(0.03, num(s.prof, 0.06)), z0 = prof / 2 - d / 2, folga = 0.004;
    const semBand = s.marcoVeneziana375 === false;   /* [375ª F] "além da opção 'veneziana acima da porta', deve ter a opção para o marco da veneziana": sem ele a porta termina na folha */
    const hF = semBand ? Math.max(1.6, H - p - folga) : Math.max(1.6, Math.min(H - 0.25, num(s.folhaAltura, 2.10))), tv = semBand ? 0 : 0.05;
    C.caixa(p, H, d, -W / 2 + p / 2, H / 2, z0, alu); C.caixa(p, H, d, W / 2 - p / 2, H / 2, z0, alu); C.caixa(W - 2 * p, p, d, 0, H - p / 2, z0, alu);   /* marco de alumínio */
    C.caixa(W - 2 * p, tv, d, 0, hF + tv / 2, z0, alu);                                                                   /* travessa entre a folha e a veneziana */
    /* [360ª] "deve ser possível habilitar/desabilitar a veneziana acima da porta, ficando só o marco e batente de alumínio" — sem veneziana, o
       vão de cima fica aberto, emoldurado pelo marco e pela travessa (que é o batente de cima da folha) */
    /* (o próprio marco de alumínio é o batente: a folha fecha contra ele) */
    /* veneziana fixa: n aletas inclinadas (o ar passa entre elas, a vista não) */
    const y0 = hF + tv, y1 = H - p, hV = Math.max(0.1, y1 - y0), n = Math.max(4, Math.min(20, Math.round(num(s.laminas, 10)))), passo = hV / n, inc = Math.max(20, Math.min(70, num(s.inclinacao, 45))) * Math.PI / 180;
    const larg = Math.min(d * 0.95, passo * 1.35 / Math.sin(inc)), wL = W - 2 * p;
    if (s.veneziana !== false && !semBand) {
      for (let i = 0; i < n; i++) { const g = new T.BoxGeometry(wL, 0.0025, larg); g.rotateX(inc); C.geo(g, i % 2 ? alu : aluE, 0, y0 + passo * (i + 0.5), z0); }
      [-1, 1].forEach((sg) => C.caixa(0.008, hV, d, sg * (wL / 2 - 0.004), y0 + hV / 2, z0, aluE));
    }                           /* montantes que seguram as aletas */
    /* folha lisa pintada (a cor da porta) com maçaneta de alavanca dos dois lados e a fechadura */
    const Wf = W - 2 * p - 2 * folga, Hf = hF - 0.012, F = new Hh.Coletor(T), ef = 0.035;
    F.caixa(Wf, Hf, ef, 0, 0, 0, MG.pint);
    const xm = -hs * (Wf / 2 - 0.065), ym = -Hf / 2 + 1.02;
    [-1, 1].forEach((sg) => { F.peca(Hh.MAC375('espelho', xm, ym, ef, hs), () => { F.cil(0.026, 0.008, xm, ym, sg * (ef / 2 + 0.004), MG.cromo, 'z', 16); F.cil(0.012, 0.006, xm, ym - 0.09, sg * (ef / 2 + 0.003), MG.cromo, 'z', 12); }); F.peca(Hh.MAC375('alavanca', xm, ym, ef, hs), () => { F.cil(0.009, 0.05, xm, ym, sg * (ef / 2 + 0.03), MG.cromo, 'z', 10); F.caixa(0.12, 0.018, 0.016, xm + hs * 0.055, ym, sg * (ef / 2 + 0.055), MG.cromo); }); });
    [-Hf / 2 + 0.22, Hf / 2 - 0.22, 0].forEach((y) => F.cil(0.008, 0.1, hs * (Wf / 2 + 0.003), y, 0, alu, 'y', 10));        /* dobradiças */
    folhas.push({ g: F.fechar(new T.Group()), Wf, Hf, yF0: 0.006, hingeSign: hs, principal: true, centro: 0 });
    return z0;
  }

  /* ───────── painel ───────── */
  function cfg(el) { return Object.assign({}, (TIPOS[el.tipo] || {}).cfg || {}, el.portaModelo || {}); }
  function painelHtml(d, s, F) {
    let h = '';
    if (d.tipo === 'veneziana_aluminio_1f') {
      h += F.campo('Altura da folha (cm)', 'pe-hf', F.cm(F.num(s.folhaAltura, 2.10)), ' min="160" max="260"', 'O que sobra até a Altura total é a veneziana');
      h += '<label title="Desmarcado: tira toda a estrutura de cima (montantes, travessa e aletas); a altura da porta passa a ser a da folha com o marco"><input type="checkbox" id="pe-mven"' + (s.marcoVeneziana375 !== false ? ' checked' : '') + '> Marco da veneziana (estrutura acima da porta)</label>';
      if (s.marcoVeneziana375 === false) return h;
      h += '<label title="Desmarcado: sem as aletas — fica só o marco de alumínio e a travessa (o vão de cima aberto)"><input type="checkbox" id="pe-ven"' + (s.veneziana !== false ? ' checked' : '') + '> Veneziana acima da porta</label>';
      if (s.veneziana !== false) h += F.campo('Aletas da veneziana', 'pe-lam', Math.round(F.num(s.laminas, 10)), ' min="4" max="20" step="1"', 'Tiras de alumínio inclinadas (ventilação)');
      if (s.veneziana !== false) h += F.campo('Inclinação das aletas (°)', 'pe-inc', Math.round(F.num(s.inclinacao, 45)), ' min="20" max="70" step="1"');
      return h;
    }
    if (d.tipo.indexOf('aluminio') === 0) {
      h += F.campo('Altura da folha (cm)', 'pe-hf', F.cm(F.num(s.folhaAltura, 2.13)), ' min="150" max="300"', 'O que sobra até a Altura total é a bandeira');
      h += F.campo('Altura da haste do meio (cm, centro)', 'pe-ah', F.cm(F.num(s.alturaHaste, 0.98)), ' min="40" max="200"');
      if (d.tipo === 'aluminio_vidro_2f_desiguais') h += F.campo('Largura da folha menor (cm)', 'pe-fm', F.cm(F.num(s.folhaMenor, 0.34)), ' min="20" max="80"', 'A folha maior é o que sobra');
      h += '<label title="A 2ª folha abre junto com a principal"><input type="checkbox" id="pe-ambas"' + (s.ambasFolhas !== false ? ' checked' : '') + '> Abrir as duas folhas</label>';
      if (s.ambasFolhas === false) h += '<label title="Abre só a 2ª folha (ferrolhos soltos)"><input type="checkbox" id="pe-f2"' + (+d.anguloFolha2 > 0 ? ' checked' : '') + '> 2ª folha aberta</label>';
      if (d.tipo === 'aluminio_vidro_2f_antipanico') {
        h += '<label title="Bandeiras de cima fixas (sem abrir). Desmarcado: as duas abrem (maxim-ar), cada uma com a sua alavanca"><input type="checkbox" id="pe-bfix"' + (s.bandeirasFixas !== false ? ' checked' : '') + '> Bandeiras fixas</label>';
        h += '<label><input type="checkbox" id="pe-saida"' + (s.placaSaida !== false ? ' checked' : '') + '> Placa SAÍDA (embaixo da bandeira)</label>';
        h += '<label><input type="checkbox" id="pe-ades"' + (s.adesivo !== false ? ' checked' : '') + '> Adesivo "APERTE E EMPURRE"</label>';
        h += '<label title="Volta a fechar sozinha uns 4 s depois de aberta"><input type="checkbox" id="pe-mola"' + (s.molaFecha !== false ? ' checked' : '') + '> Mola fecha a porta sozinha</label>';
      } else h += '<label title="Bandeira maxim-ar: abre a parte de baixo para fora (também pela alavanca)"><input type="checkbox" id="pe-band"' + (d.bandeiraAberta ? ' checked' : '') + '> Bandeira aberta</label>';
    } else {
      h += F.campo('Tubo do marco e do quadro (cm)', 'pe-tb', F.cm(F.num(s.tubo, 0.03)), ' min="1.5" max="8"');
      h += F.campo('Barras: diâmetro (cm)', 'pe-br', F.cm(F.num(s.barra, 0.012)), ' min="0.6" max="4"');
      h += F.campo('Barras: espaço entre eixos (cm)', 'pe-ps', F.cm(F.num(s.passo, 0.11)), ' min="6" max="30"');
      h += F.campo('Travessas', 'pe-tr', Math.round(F.num(s.travessas, 2)), ' min="0" max="4" step="1"');
      if (d.tipo === 'grade_parte_fixa') { h += F.campo('Largura da parte fixa (cm)', 'pe-pf', F.cm(F.num(s.parteFixa, 0.45)), ' min="20" max="120"'); h += F.campo('Chumbadores por lado', 'pe-ch', Math.round(F.num(s.chumbadores, 3)), ' min="2" max="5" step="1"'); }
    }
    return h;
  }
  function ligarPainel(panel, d, salvar, refazer, up) {
    const cmN = (id, k, mn, mx, inteiro) => { const e = panel.querySelector('#' + id); if (!e) return; e.addEventListener('change', () => { let v = parseFloat(String(e.value).replace(',', '.')); if (!Number.isFinite(v)) return; v = Math.max(mn, Math.min(mx, v)); up({ [k]: inteiro ? Math.round(v) : +(v / 100).toFixed(4) }); }); };
    if (d.tipo === 'veneziana_aluminio_1f') {
      const cf = () => cfg(d), semB = cf().marcoVeneziana375 === false, pp = Math.max(0.025, num(cf().perfil, 0.04)) + 0.004;
      const altura = (v) => { d.altura = +v.toFixed(4); salvar({ altura: d.altura }); };
      panel.querySelector('#pe-mven')?.addEventListener('change', (e) => { const s = cf(), hF = num(s.folhaAltura, 2.10); if (!e.target.checked) { const ant = +d.altura || 2.73; up({ marcoVeneziana375: false, alturaCom375: ant }); altura(hF + pp); setTimeout(() => up({}, true), 0); } else { const v = num(s.alturaCom375, 2.73); up({ marcoVeneziana375: null, alturaCom375: null }); altura(Math.max(v, hF + 0.3)); setTimeout(() => up({}, true), 0); } });
      if (semB) panel.querySelector('#pe-hf')?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) altura(Math.max(1.6, Math.min(2.6, v / 100)) + pp); });
      cmN('pe-hf', 'folhaAltura', 160, 260); const nI = (id, k, mn, mx) => { const e = panel.querySelector('#' + id); if (e) e.addEventListener('change', () => { const v = Math.round(parseFloat(e.value)); if (Number.isFinite(v)) up({ [k]: Math.max(mn, Math.min(mx, v)) }, true); }); }; nI('pe-lam', 'laminas', 4, 20); nI('pe-inc', 'inclinacao', 20, 70); panel.querySelector('#pe-ven')?.addEventListener('change', (e) => up({ veneziana: e.target.checked }, true)); return; }
    cmN('pe-hf', 'folhaAltura', 150, 300); cmN('pe-ah', 'alturaHaste', 40, 200); cmN('pe-fm', 'folhaMenor', 20, 80); cmN('pe-tb', 'tubo', 1.5, 8); cmN('pe-br', 'barra', 0.6, 4); cmN('pe-ps', 'passo', 6, 30); cmN('pe-tr', 'travessas', 0, 4, true); cmN('pe-pf', 'parteFixa', 20, 120); cmN('pe-ch', 'chumbadores', 2, 5, true);
    const ck = (id, k, recar) => panel.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: e.target.checked }, recar));
    ck('pe-ambas', 'ambasFolhas', true); ck('pe-bfix', 'bandeirasFixas'); ck('pe-saida', 'placaSaida'); ck('pe-ades', 'adesivo'); ck('pe-mola', 'molaFecha');
    panel.querySelector('#pe-f2')?.addEventListener('change', (e) => { d.anguloFolha2 = e.target.checked ? 90 : 0; salvar({ anguloFolha2: d.anguloFolha2 }); });
    panel.querySelector('#pe-band')?.addEventListener('change', (e) => { d.bandeiraAberta = e.target.checked; salvar({ bandeiraAberta: e.target.checked }); });
  }

  function instalar() {
    const EA = window.EsquadriasAluminio, D = window.DOOR_TYPES; if (!EA || !EA.EXT || !EA.HELP || !D) return false; if (EA._novas354) return true; EA._novas354 = true;
    Object.keys(TIPOS).forEach((k) => {
      const t = TIPOS[k]; EA.PORTAS[k] = { label: t.label, preset: t.preset, cor: t.cor, cfg: t.cfg };
      if (!D[k]) D[k] = { label: t.label, color: '#' + t.cor.toString(16).padStart(6, '0'), material: 'metal', preset: t.preset };
      EA.EXT[k] = { montar: k === 'veneziana_aluminio_1f' ? montarVeneziana : k.indexOf('grade') === 0 ? montarGrade : montarAluminio, dupla: k.indexOf('aluminio') === 0, painelHtml, ligarPainel };
    });
    const E = window.Engine3D;
    if (E && E.prototype && !E.prototype._novas354) {
      E.prototype._novas354 = true; const a0 = E.prototype._updateDoorAnimations;
      if (a0) E.prototype._updateDoorAnimations = function (dt) { const r = a0.call(this, dt); try { animarAnti(this, dt); molaFecha(this); } catch (e) { /* ignora */ } return r; };
    }
    try { const PL = window.PlantaPortas341; if (PL && PL.DETALHE354) ['grade_marco_fino', 'grade_parte_fixa', 'aluminio_vidro_2f_antipanico', 'veneziana_aluminio_1f'].forEach((k) => PL.DETALHE354.add(k)); } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 60) setTimeout(() => tentar(n + 1), 250); })(0);
  window.PortasNovas354 = { TIPOS, ANTI, cfg, texAdesivo, animarAnti };
})();
