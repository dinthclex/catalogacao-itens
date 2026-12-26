/* =====================================================================================================================
 * js/objetos/jardim-vivo.js — [296ª rodada, 27/10/2026] JARDINAGEM VIVA: PLANTAR, REGAR, CRESCER, PODAR (window.JardimVivo)
 *
 * Pedido (verbatim): "-Deve ser possível implementar um sistema de jardinagem/manutenção. Poder plantar, regar, toda a sistemática de
 * jardinagem. Deve haver uma opção para desligar isto, para não pesar. Por padrão, a sistemática de crescimento deve ser simples. Deve
 * haver níveis do desligado até o modo completo. Para todos os níveis, deve ser otimizado."
 * + o prompt anexo (prompt-IA_jardinagem.txt): PlantManager com máquina de estados (SEMENTE → BROTO → JOVEM → ADULTA, SECA), umidade da
 * terra, progresso de crescimento e saúde, evaporação pelo tempo; crescimento suave (escala e altura) com tweens e folhas novas aparecendo;
 * plantar/regar/podar pela mira (raycast); partículas de água (THREE.Points); folhas secas que se podam com a tesoura (encolhem até sumir, bônus
 * de crescimento); terra que escurece e brilha quando molhada (rugosidade 0,9 → 0,4); folhas murchas quando falta água; lógica biológica
 * separada do 3D. Tween.js seria dependência nova — os tweens são próprios (requestAnimationFrame + easing), poucas linhas.
 *
 * NÍVEIS (Configurações 3D › Desempenho › 🌱 Jardinagem):
 *   • Desligada — nada roda (nenhum temporizador); vasos e plantas ficam como estão, só decoração.
 *   • Simples (PADRÃO) — a planta cresce só com o tempo (dias simulados desde o plantio); sem rega obrigatória. Conferência a cada 10 s,
 *     e o vaso só é refeito quando a fase/tamanho visível muda.
 *   • Normal — + umidade da terra (evapora pelo tempo, mais rápido com a planta grande), rega necessária, saúde (sobe com terra boa, cai
 *     com terra seca ou encharcada), planta seca se a saúde zera; cor e brilho da terra pela umidade. Conferência a cada 3 s.
 *   • Completa — + crescimento animado (a planta "brota" do chão e cresce suave; a folha nova abre), folhas murchando, folhas secas
 *     (velhas, embaixo) que se podam com a tesoura, partículas de água ao regar. Conferência a cada 1 s.
 * OTIMIZAÇÃO (todos os níveis): a biologia é ANALÍTICA — umidade, crescimento e saúde são calculados por fórmulas a partir do último registro
 * (umidade cai em linha reta → os instantes em que cruza 95 %, 15 % e 0 % são conhecidos), sem simular passo a passo; o 3D de um vaso só é
 * refeito quando a "assinatura visível" muda (fase, tamanho em degraus de 4 %, saúde em degraus de 20, umidade em degraus de 10, folhas
 * secas) e só se ele estiver no campo de visão (fora dele, espera); o mapa é gravado no máximo a cada 15 s.
 *
 * OBJETOS NOVOS: 'vaso-cultivo' (vaso de barro Ø 32 cm, jardineira 60 cm, canteiro elevado 1,2 × 0,6 m), 'semente-pacote' (alface, girassol,
 * tomate-cereja, manjericão — marca fictícia "Semear" — e muda de maranta) e 'tesoura-poda'. Com o pacote na mão (E), mire um lugar livre
 * da terra e aperte E: planta (o pacote fica na mão até acabar). Com o regador (ou pulverizador) cheio na mão, mire a terra e aperte E: rega.
 * Com a tesoura, mire uma folha seca (ou a planta seca) e aperte E. A janela do vaso também tem Plantar, Regar, Podar, Tirar e "+1 dia".
 * JavaScript global puro; funciona em file:///. Sem dependências novas.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const nivel = () => { const n = cfg().jardinagemNivel; return ['desligado', 'simples', 'normal', 'completo'].indexOf(n) >= 0 ? n : 'simples'; };
  const msDia = () => Math.max(5, +cfg().jardinagemDiaSeg || 120) * 1000;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ═════════════════════ LÓGICA BIOLÓGICA (pura: sem THREE, sem DOM) ═════════════════════ */
  const STATUS = { SEMENTE: 'semente', BROTO: 'broto', JOVEM: 'jovem', ADULTA: 'adulta', SECA: 'seca' };
  const ROT_FASE = { semente: 'Semente', broto: 'Broto', jovem: 'Jovem', adulta: 'Adulta', seca: 'Seca' };
  /* dias até cada fase (cultivo em vaso, clima ameno) e consumo de água da planta adulta (% da terra por dia) */
  const ESP = {
    alface: { rotulo: 'Alface crespa', germ: 4, jovem: 14, adulta: 40, alt: 0.22, larg: 0.28, agua: 18, cor: 0x7cc24a, secaCada: 9 },
    girassol: { rotulo: 'Girassol', germ: 7, jovem: 25, adulta: 70, alt: 1.5, larg: 0.45, agua: 16, cor: 0x4f8a2b, secaCada: 12 },
    tomate: { rotulo: 'Tomate-cereja', germ: 7, jovem: 28, adulta: 65, alt: 0.9, larg: 0.5, agua: 20, cor: 0x3f7f2a, secaCada: 10 },
    manjericao: { rotulo: 'Manjericão', germ: 6, jovem: 18, adulta: 45, alt: 0.4, larg: 0.32, agua: 15, cor: 0x3c9a3c, secaCada: 10 },
    maranta: { rotulo: 'Maranta (muda)', germ: 0.01, jovem: 20, adulta: 60, alt: 0.3, larg: 0.42, agua: 12, cor: 0x3b7d3f, muda: true, secaCada: 14 },
  };
  /* vasos: evaporação própria (% por dia), lugares de plantio (x, z) e terra */
  const POTE = {
    vaso: { rotulo: 'Vaso de barro Ø 32 cm', evap: 14, lugares: [[0, 0]], ySolo: 0.255, w: 0.32, d: 0.32, h: 0.29 },
    jardineira: { rotulo: 'Jardineira 60 × 20 cm', evap: 16, lugares: [[-0.19, 0], [0, 0], [0.19, 0]], ySolo: 0.16, w: 0.6, d: 0.2, h: 0.18 },
    /* [360ª] "um novo objeto para colocar um bloco de terra com grama ou não, cultivável e funcional para a jardinagem [...] controlar as suas
       dimensões" — bloco de terra no chão (dinâmico: os lugares de plantio são uma grade de 35 cm no tamanho do bloco e a terra é o topo do bloco) */
    bloco_terra: { rotulo: 'Bloco de terra (canteiro no chão, medidas livres)', evap: 9, dinamico: true, lugares: [], ySolo: 0.2, w: 1.0, d: 1.0, h: 0.2 },
    bloco_grama: { rotulo: 'Bloco de terra com grama (medidas livres)', evap: 7, dinamico: true, lugares: [], ySolo: 0.2, w: 1.0, d: 1.0, h: 0.2 },
    canteiro: { rotulo: 'Canteiro elevado de madeira 1,2 × 0,6 m', evap: 10, lugares: [[-0.4, -0.14], [0, -0.14], [0.4, -0.14], [-0.4, 0.14], [0, 0.14], [0.4, 0.14]], ySolo: 0.33, w: 1.2, d: 0.6, h: 0.36 },
  };
  /** [360ª] lugares de plantio e altura da terra do objeto (os blocos dinâmicos dependem das medidas dele) */
  function lugaresDe(Pd, o) {
    if (!Pd || !Pd.dinamico) return Pd ? Pd.lugares : []; const W = Math.max(0.2, +(o && o.largura) || Pd.w), D = Math.max(0.2, +(o && o.profundidade) || Pd.d), p = 0.35;
    const nx = Math.max(1, Math.min(12, Math.floor(W / p))), nz = Math.max(1, Math.min(12, Math.floor(D / p))), out = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) out.push([+(-W / 2 + (i + 0.5) * W / nx).toFixed(3), +(-D / 2 + (j + 0.5) * D / nz).toFixed(3)]);
    return out;
  }
  const ySoloDe = (Pd, o) => (Pd && Pd.dinamico ? Math.max(0.02, +(o && o.altura) || Pd.h) : (Pd ? Pd.ySolo : 0));
  /**
   * PlantManager — avalia um vaso no instante `agora` a partir do último registro, sem simular passo a passo.
   * jardim = { u: umidade % no instante t, t: ms, desloc: ms (avanço manual), plantas: [{ id, esp, lugar, d: dias de crescimento, s: saúde, podas, bonus }] }
   */
  class PlantManager {
    static faseDe(esp, d, s) { if (s <= 0) return STATUS.SECA; const e = ESP[esp] || ESP.alface; return d < e.germ ? STATUS.SEMENTE : d < e.jovem ? STATUS.BROTO : d < e.adulta ? STATUS.JOVEM : STATUS.ADULTA; }
    static tamanho(esp, d) { const e = ESP[esp] || ESP.alface; const t = cl(d / e.adulta, 0, 1); return t < e.germ / e.adulta ? 0 : 1 - Math.pow(1 - t, 1.6); }
    /** taxa de queda da umidade (%/dia): evaporação do vaso + consumo das plantas pelo tamanho */
    static taxa(j, modelo) { const P = POTE[modelo] || POTE.vaso; return P.evap + (j.plantas || []).reduce((a, p) => a + (p.s > 0 ? (ESP[p.esp] || ESP.alface).agua * PlantManager.tamanho(p.esp, p.d) : 0), 0); }
    /** estado no instante agora (não altera j) */
    static avaliar(j, modelo, agora, nv) {
      const out = { u: 60, plantas: [] }; if (!j) return out;
      const dt = Math.max(0, (agora - (j.t || agora)) / msDia());
      if (nv === 'desligado') { out.u = j.u != null ? j.u : 60; out.plantas = (j.plantas || []).map((p) => PlantManager._saida(p, p.d, p.s, nv)); return out; }
      if (nv === 'simples') { out.u = j.u != null ? j.u : 60; out.plantas = (j.plantas || []).map((p) => PlantManager._saida(p, p.s > 0 ? p.d + dt * (1 + (p.bonus || 0)) : p.d, p.s, nv)); return out; }
      const u0 = j.u != null ? j.u : 60, r = Math.max(0.1, PlantManager.taxa(j, modelo));
      /* a umidade cai em linha reta: intervalos encharcada (>95), boa (15–95), baixa (0–15) e seca (0) dentro de [0, dt] */
      const tA = Math.max(0, (u0 - 95) / r), tB = Math.max(0, (u0 - 15) / r), tC = Math.max(0, u0 / r);
      const enc = Math.min(dt, tA), boa = Math.max(0, Math.min(dt, tB) - tA), baixa = Math.max(0, Math.min(dt, tC) - Math.max(tA, tB)), seca = Math.max(0, dt - tC);
      out.u = Math.max(0, u0 - r * dt);
      out.plantas = (j.plantas || []).map((p) => {
        if (p.s <= 0) return PlantManager._saida(p, p.d, 0, nv);
        const f = (p.s >= 60 ? 1 : p.s / 60) * (1 + (p.bonus || 0));
        const d = p.d + (enc + boa) * f;
        let s = p.s; s = cl(s - 3 * enc, 0, 100); s = cl(s + 15 * boa, 0, 100); s = cl(s - 8 * baixa, 0, 100); s = cl(s - 30 * seca, 0, 100);
        return PlantManager._saida(p, d, s, nv);
      });
      return out;
    }
    static _saida(p, d, s, nv) {
      const e = ESP[p.esp] || ESP.alface, fase = PlantManager.faseDe(p.esp, d, s);
      const secas = nv === 'completo' && (fase === STATUS.JOVEM || fase === STATUS.ADULTA) ?   /* folhas secas: só no nível completo */
        Math.max(0, Math.min(4, Math.floor((d - e.jovem) / e.secaCada) + (s < 50 ? 1 : 0) - (p.podas || 0))) : 0;
      const prox = fase === STATUS.SEMENTE ? e.germ : fase === STATUS.BROTO ? e.jovem : fase === STATUS.JOVEM ? e.adulta : e.adulta, ant = fase === STATUS.SEMENTE ? 0 : fase === STATUS.BROTO ? e.germ : fase === STATUS.JOVEM ? e.jovem : e.adulta;
      return { id: p.id, esp: p.esp, lugar: p.lugar, d, s, fase, tamanho: PlantManager.tamanho(p.esp, d), progresso: fase === STATUS.ADULTA || fase === STATUS.SECA ? 1 : cl((d - ant) / Math.max(0.01, prox - ant), 0, 1), secas };
    }
    /** grava o estado avaliado como novo registro (antes de regar, plantar, podar…) */
    static consolidar(j, modelo, agora, nv) {
      const a = PlantManager.avaliar(j, modelo, agora, nv);
      const n = JSON.parse(JSON.stringify(j || {})); n.u = a.u; n.t = agora; n.plantas = (n.plantas || []).map((p, i) => Object.assign(p, { d: a.plantas[i].d, s: a.plantas[i].s }));
      return n;
    }
  }
  const agoraDe = (j) => Date.now() + ((j && j.desloc) || 0);
  const novoJardim = () => ({ u: 55, t: Date.now(), plantas: [] });
  function plantar(j, modelo, esp, lugar) {
    const n = PlantManager.consolidar(j || novoJardim(), modelo, agoraDe(j), nivel()); n.plantas = n.plantas || [];
    if (n.plantas.some((p) => p.lugar === lugar)) return null;
    const e = ESP[esp] || ESP.alface; n.plantas.push({ id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), esp, lugar, d: e.muda ? 3 : 0, s: 100, podas: 0, bonus: 0 });
    return n;
  }
  function regar(j, modelo, quanto) { const n = PlantManager.consolidar(j || novoJardim(), modelo, agoraDe(j), nivel()); n.u = cl((n.u || 0) + quanto, 0, 100); return n; }
  function podar(j, modelo, pid) { const n = PlantManager.consolidar(j, modelo, agoraDe(j), nivel()); const p = (n.plantas || []).find((x) => x.id === pid); if (!p) return null; p.podas = (p.podas || 0) + 1; p.d += 0.8; p.bonus = Math.min(0.25, (p.bonus || 0) + 0.05); return n; }   /* bônus: +0,8 dia e +5 % de vigor */
  function tirar(j, modelo, pid) { const n = PlantManager.consolidar(j, modelo, agoraDe(j), nivel()); n.plantas = (n.plantas || []).filter((p) => pid == null || p.id !== pid); return n; }

  /* ═════════════════════ 3D: vasos, terra e plantas (procedurais) ═════════════════════ */
  const lerpCor = (a, b, t) => { const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255; return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t); };
  /** terra: seca = marrom-claro fosco (rugosidade 0,9); molhada = marrom-escuro levemente brilhante (0,4) — em 11 degraus (materiais em cache) */
  function matTerra(c, u) {
    const k = Math.round(cl(u, 0, 100) / 10), t = k / 10, cor = lerpCor(0x9b7653, 0x3b2618, t), rug = 0.9 - 0.5 * t;
    return c.K.textura('terra296_' + k, (g, w, h) => { const r = (cor >> 16) & 255, gg = (cor >> 8) & 255, b = cor & 255; g.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = Math.random() * 50 - 25; g.fillStyle = 'rgba(' + cl(r + v, 0, 255) + ',' + cl(gg + v, 0, 255) + ',' + cl(b + v, 0, 255) + ',0.6)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, 128, 128, { roughness: rug });
  }
  /** material de folha: dupla face, levemente acetinado; a sombra é projetada só pela face da frente (folha fina dupla face fazia "acne" —
   *  manchas pretas de autossombra) */
  const _folhas = new Map();
  function folha(c, cor) { const T = c.T, k = cor + '|' + (T.REVISION || ''); let m = _folhas.get(k); if (!m || m._T !== T) { m = new T.MeshStandardMaterial({ color: cor, roughness: 0.62, metalness: 0, side: T.DoubleSide, shadowSide: T.FrontSide }); m.userData.odCompartilhado = true; m.userData.compartilhado = true; m._T = T; _folhas.set(k, m); } return m; }
  /** folha: lâmina ao longo de +y (base na origem), largura w, comprimento l, curvatura (dobra para +z), ondas na borda; inclinação e giro já na geometria */
  function folhaGeo(T, w, l, curva, ondas, incl, giro, forma) {
    const g = new T.PlaneGeometry(w, l, 4, 8); g.translate(0, l / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = y / l, sn = Math.max(0, Math.sin(Math.PI * cl(t, 0, 1))), perfil = forma === 'coracao' ? Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.15))) * (1 - t * 0.15) : forma === 'oval' ? Math.pow(sn, 0.7) : Math.pow(sn, 0.85);
      const xx = x * perfil; p.setX(i, xx); p.setZ(i, curva * t * t * l + (ondas ? Math.sin(t * Math.PI * ondas + x * 40) * w * 0.07 * Math.abs(x / (w / 2)) : 0) - Math.abs(xx) * 0.25); }
    g.rotateX(incl); g.rotateY(giro); g.computeVertexNormals(); return g;
  }
  function texMaranta(c) { return c.K.textura('maranta296', (g, w, h) => { g.fillStyle = '#3f7d42'; g.fillRect(0, 0, w, h); g.fillStyle = '#b6d39a'; g.fillRect(w * 0.47, 0, w * 0.06, h); for (let i = 1; i < 6; i++) { const y = h * (i / 6.4); g.fillStyle = 'rgba(40,24,18,.85)'; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(w / 2 + s * w * 0.2, y, w * 0.1, h * 0.03, 0, 0, TAU); g.fill(); }); g.strokeStyle = 'rgba(190,40,60,.8)'; g.lineWidth = 1.5; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(w / 2, y + h * 0.04); g.quadraticCurveTo(w / 2 + s * w * 0.2, y - h * 0.01, w / 2 + s * w * 0.45, y - h * 0.06); g.stroke(); }); } }, 64, 128, { roughness: 0.55, side: c.T.DoubleSide, shadowSide: c.T.FrontSide }); }
  /** posição (local do vaso) da folha seca k da planta — a mesma conta no desenho e no alvo da tesoura */
  function posFolhaSeca(e, tam, k) { const a = k * 2.39 + 0.6, r = 0.03 + e.larg * 0.28 * Math.max(0.3, tam); return [Math.cos(a) * r, 0.012, Math.sin(a) * r]; }
  /** desenha uma planta no estado st, em (x, y, z) local do vaso */
  function desenharPlanta(P, c, st, x, y, z, comp) {
    const { T, K } = c, e = ESP[st.esp] || ESP.alface, tam = Math.max(0.04, st.tamanho), s = st.s;
    const murcha = (1 - s / 100) * 0.9 + (st.u < 15 ? 0.35 : 0), seca = st.fase === STATUS.SECA;
    const corV = seca ? 0x7a5a2e : lerpCor(e.cor, 0xa08a3a, Math.round(cl((1 - s / 100) * 1.3, 0, 1) * 4) / 4), mf = folha(c, corV), haste = folha(c, seca ? 0x6b4f2a : lerpCor(0x5f8f3a, 0x8a7a3a, (1 - s / 100)));
    const nova = comp && st.fase !== STATUS.SEMENTE && !seca;   /* completo: a folha mais nova num grupo próprio (abre com tween) */
    P.sub(x, y, z, { parte: 'planta:' + st.id }, (Q) => {
      if (st.fase === STATUS.SEMENTE) { Q.esfera(0.012, 0, 0.002, 0, K.terra(), { segV: 6, sx: 1.4, sy: 0.4, sz: 1.4 }); Q.esfera(0.0025, 0.004, 0.006, 0, K.plastico(0x3a2a1a, 0.6), { seg: 8, segV: 6, sy: 0.6 }); return; }
      if (st.fase === STATUS.BROTO && tam < 0.12) {   /* broto: dois cotilédones */
        const hb = 0.02 + st.progresso * 0.03; Q.cil(0.0016, 0.002, hb, 0, hb / 2, 0, haste, { seg: 6 });
        [0, Math.PI].forEach((g0) => Q.add(folhaGeo(T, 0.012, 0.016 + st.progresso * 0.01, 0.2, 0, 1.1 + murcha * 0.4, g0, 'oval'), mf, 0, hb, 0)); return;
      }
      const esp = st.esp;
      if (esp === 'alface') {   /* roseta de folhas onduladas */
        const n = Math.round(6 + tam * 16);
        for (let i = 0; i < n; i++) { const a = i * 2.39996, t = i / n, l = (0.05 + 0.13 * tam) * (1 - t * 0.45), w = l * 0.9; if (nova && i === n - 1) continue; Q.add(folhaGeo(T, w, l, 0.5, 3, (1.25 - t * 0.9) * (1 + murcha * 0.25), a, 'oval'), folha(c, lerpCor(corV, 0xc8e68a, t * 0.6)), 0, 0.005 + t * 0.03 * tam, 0); }
        if (nova) Q.sub(0, 0.005 + 0.03 * tam, 0, { parte: 'folhaNova:' + st.id }, (R) => R.add(folhaGeo(T, 0.05 * tam + 0.02, 0.06 * tam + 0.02, 0.5, 3, 0.35, (n - 1) * 2.39996, 'oval'), folha(c, 0xc8e68a), 0, 0, 0));
      } else if (esp === 'maranta') {   /* folhas ovais variegadas em pecíolos */
        const n = Math.round(4 + tam * 10), mat = seca ? mf : texMaranta(c);
        for (let i = 0; i < n; i++) { const a = i * 2.39996, t = i / n, hp = (0.05 + 0.12 * tam) * (0.6 + 0.4 * Math.sin(i * 1.7) ** 2), incl = 0.9 + murcha * 0.7; const px = Math.cos(a) * 0.02 * tam, pz = Math.sin(a) * 0.02 * tam;
          Q.tubo([[0, 0, 0], [px * 2, hp * 0.6, pz * 2], [px * 3, hp, pz * 3]], 0.0015, haste, { curvo: true, seg: 5 });
          if (nova && i === n - 1) { Q.sub(px * 3, hp, pz * 3, { parte: 'folhaNova:' + st.id }, (R) => R.add(folhaGeo(T, 0.05 + 0.04 * tam, 0.08 + 0.07 * tam, 0.15, 0, incl, a + Math.PI / 2, 'oval'), mat, 0, 0, 0)); continue; }
          Q.add(folhaGeo(T, 0.05 + 0.04 * tam, 0.08 + 0.07 * tam, 0.15, 0, incl, a + Math.PI / 2 - Math.PI / 2 + t, 'oval'), mat, px * 3, hp, pz * 3); }
      } else if (esp === 'girassol' || esp === 'tomate' || esp === 'manjericao') {
        const H = e.alt * tam, base = esp === 'girassol' ? 0.012 : esp === 'tomate' ? 0.007 : 0.004, curva = murcha * 0.18 * H;
        Q.tubo([[0, 0, 0], [0, H * 0.5, curva * 0.3], [0, H, curva]], Math.max(0.002, base * tam), haste, { curvo: true, seg: 7 });
        if (esp === 'tomate' && tam > 0.4) Q.cil(0.006, 0.006, e.alt * 1.05, 0.05, e.alt * 0.5, 0, K.madeira(0xb08a5a), { seg: 6 });   /* tutor de bambu */
        const nNos = Math.round(3 + tam * (esp === 'manjericao' ? 8 : 9));
        for (let i = 0; i < nNos; i++) {
          const t = (i + 1) / (nNos + 1), yy = H * t, cz = curva * t * t, l = (esp === 'girassol' ? 0.16 : esp === 'tomate' ? 0.12 : 0.045) * (0.5 + tam * 0.6) * (1.1 - t * 0.5), w = l * (esp === 'girassol' ? 0.85 : 0.6);
          const pares = esp === 'manjericao' ? [i * 1.57, i * 1.57 + Math.PI] : [i * 2.39996];
          pares.forEach((a) => { if (nova && i === nNos - 1) return; Q.add(folhaGeo(T, w, l, 0.3, esp === 'tomate' ? 2 : 0, 1.0 + murcha * 0.6 + t * 0.2, a, esp === 'girassol' ? 'coracao' : 'oval'), mf, 0, yy, cz); });
          if (esp === 'tomate' && st.fase === STATUS.ADULTA && i % 2 === 1 && !seca) for (let f = 0; f < 3; f++) Q.esfera(0.011, Math.cos(i + f * 2) * 0.05, yy - 0.03 - f * 0.012, cz + Math.sin(i + f * 2) * 0.05, K.brilho(st.progresso > 0.5 || f ? 0xd7261e : 0x8bbf3a), { seg: 10, segV: 8 });
        }
        if (nova) Q.sub(0, H * nNos / (nNos + 1), curva, { parte: 'folhaNova:' + st.id }, (R) => R.add(folhaGeo(T, 0.04, 0.06, 0.3, 0, 0.6, (nNos - 1) * 2.39996, 'oval'), folha(c, lerpCor(corV, 0xb6e08a, 0.5)), 0, 0, 0));
        if (esp === 'girassol' && st.fase === STATUS.ADULTA) {   /* capítulo: miolo + pétalas, inclinado para o lado */
          Q.sub(0, H, curva, { rx: 0.5 + murcha * 0.6 }, (R) => { R.cil(0.06, 0.055, 0.025, 0, 0, 0, K.tecido(seca ? 0x3a2a1a : 0x4a2e16), { seg: 24 }); const np = 22; for (let k = 0; k < np; k++) R.add(folhaGeo(T, 0.03, 0.07, -0.1, 0, Math.PI / 2 - 0.15, k / np * TAU, 'oval'), folha(c, seca ? 0x8a6a2a : 0xf6c200), 0, 0, 0); });
        }
      }
      /* folhas secas (velhas, embaixo): cada uma num grupo próprio — a tesoura acha e o tween encolhe */
      for (let k = 0; k < (st.secas || 0); k++) { const [fx, fy, fz] = posFolhaSeca(e, tam, k); Q.sub(fx, fy, fz, { parte: 'folhaSeca:' + st.id + ':' + k }, (R) => R.add(folhaGeo(T, 0.035 + 0.03 * tam, 0.06 + 0.05 * tam, 0.4, 1, 1.45, k * 2.39 + 0.6 + Math.PI / 2, 'oval'), folha(c, 0x8a6a34), 0, 0, 0)); }
    });
  }
  function buildPote(P, c, modelo) {
    const { K, T } = c, Pd = POTE[modelo], obj = c.obj || {}, nv = nivel(), j = obj.jardim;
    const st = j ? PlantManager.avaliar(j, modelo, agoraDe(j), nv) : { u: 55, plantas: [] };
    const terra = matTerra(c, nv === 'simples' || nv === 'desligado' ? (j && j.u != null ? j.u : 55) : st.u);
    if (modelo === 'vaso') {
      const barro = K.textura('barro296', (g, w, h) => { g.fillStyle = '#b5623a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(' + (120 + Math.random() * 80 | 0) + ',60,35,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, { roughness: 0.88 });
      P.torno([[0.11, 0], [0.12, 0.01], [0.15, 0.24], [0.16, 0.245], [0.165, 0.29], [0.15, 0.29], [0.148, 0.255], [0.135, 0.03], [0.0, 0.03]], 0, 0, 0, barro, { seg: 40, tinta: true });
      P.cil(0.146, 0.146, 0.01, 0, Pd.ySolo - 0.005, 0, terra, { seg: 36 });
    } else if (modelo === 'jardineira') {
      const pl = K.plastico(0x5b3a26, 0.6); P.caixa(0.6, 0.018, 0.2, 0, 0.009, 0, pl, { tinta: true }); [-1, 1].forEach((s) => { P.caixa(0.6, 0.18, 0.012, 0, 0.09, s * 0.094, pl, { tinta: true }); P.caixa(0.012, 0.18, 0.2, s * 0.294, 0.09, 0, pl, { tinta: true }); });
      P.caixa(0.62, 0.012, 0.215, 0, 0.176, 0, pl, { r: 0.004, tinta: true }); P.caixa(0.576, 0.012, 0.176, 0, Pd.ySolo - 0.006, 0, terra);
    } else if (Pd.dinamico) {   /* [360ª] bloco de terra (com ou sem grama) do tamanho do objeto */
      const W = c.W, D = c.D, H = c.H, grama = modelo === 'bloco_grama' && !(obj.jardim && (obj.jardim.plantas || []).length > 0 && obj.gramaTirada360);
      const lado = K.textura('terraLado360', (g, w, h) => { g.fillStyle = '#5e4330'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = (Math.random() - 0.5) * 50; g.fillStyle = 'rgba(' + (94 + v | 0) + ',' + (67 + v | 0) + ',' + (48 + v | 0) + ',.6)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(160,150,130,.7)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 0, 7); g.fill(); } }, 128, 128, { roughness: 0.97 });
      P.caixa(W, H - 0.01, D, 0, (H - 0.01) / 2, 0, lado);
      if (grama) { const gm = K.textura('gramaTopo360', (g, w, h) => { g.fillStyle = '#4f8a2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = Math.random(); g.strokeStyle = v < 0.4 ? 'rgba(40,96,30,.8)' : v < 0.8 ? 'rgba(110,170,60,.75)' : 'rgba(150,190,80,.7)'; g.lineWidth = 1; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 5); g.stroke(); } }, 128, 128, { roughness: 0.95 });
        P.caixa(W, 0.012, D, 0, H - 0.006, 0, gm); P.caixa(W + 0.002, 0.02, D + 0.002, 0, H - 0.02, 0, K.textura('gramaBorda360', (g, w, h) => { g.fillStyle = '#4a6a2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(90,140,50,.8)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 3); } }, 64, 64, { roughness: 0.95 })); }
      else P.caixa(W, 0.01, D, 0, H - 0.005, 0, terra);
    } else {
      const mad = K.madeira(0x9a6b3f); for (let i = 0; i < 3; i++) { const y = 0.06 + i * 0.12; [-1, 1].forEach((s) => { P.caixa(1.2, 0.11, 0.025, 0, y, s * 0.2875, mad, { tinta: true }); P.caixa(0.025, 0.11, 0.55, s * 0.5875, y, 0, mad, { tinta: true }); }); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.05, 0.36, 0.05, a * 0.575, 0.18, b * 0.275, mad));
      P.caixa(1.15, 0.012, 0.55, 0, Pd.ySolo - 0.006, 0, terra);
    }
    const comp = nv === 'completo';
    const LG = lugaresDe(Pd, Object.assign({}, obj, { largura: c.W, profundidade: c.D, altura: c.H })), yS = Pd.dinamico ? c.H : Pd.ySolo;
    st.plantas.forEach((p) => { const L = LG[p.lugar]; if (!L) return; desenharPlanta(P, c, Object.assign({ u: st.u }, p), L[0], yS, L[1], comp); });
  }
  const mPote = (m) => ({ rotulo: POTE[m].rotulo, w: POTE[m].w, d: POTE[m].d, h: POTE[m].h, build: (P, c) => buildPote(P, c, m) });

  /* pacote de sementes (marca fictícia "Semear") e muda */
  function buildPacote(P, c, esp) {
    const { K } = c, e = ESP[esp];
    if (e.muda) { P.torno([[0.035, 0], [0.045, 0.07], [0.048, 0.075], [0, 0.075]], 0, 0, 0, K.plastico(0x1b1b1b, 0.6), { seg: 20 }); P.cil(0.043, 0.043, 0.006, 0, 0.07, 0, K.terra(), { seg: 20 }); desenharPlanta(P, c, { id: 'muda', esp, fase: STATUS.BROTO, tamanho: 0.25, progresso: 0.5, s: 100, u: 60, secas: 0 }, 0, 0.073, 0, false); return; }
    const tx = K.textura('pacote296_' + esp, (g, w, h) => { const cores = { alface: '#4caf50', girassol: '#f2b705', tomate: '#d7261e', manjericao: '#2e7d32' }; g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, w, h); g.fillStyle = cores[esp] || '#4caf50'; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('SEMEAR', w / 2, h * 0.14);
      g.fillStyle = cores[esp] || '#4caf50'; g.beginPath(); g.arc(w / 2, h * 0.5, w * 0.25, 0, TAU); g.fill(); g.fillStyle = '#5b3a1e'; g.beginPath(); g.arc(w / 2, h * 0.5, w * 0.1, 0, TAU); g.fill();
      g.fillStyle = '#222'; g.font = 'bold 17px sans-serif'; g.fillText(e.rotulo, w / 2, h * 0.82); g.font = '12px sans-serif'; g.fillText('Sementes · ' + e.adulta + ' dias', w / 2, h * 0.92); }, 128, 192, { roughness: 0.7 });
    P.caixa(0.09, 0.135, 0.004, 0, 0.0675, 0, tx); P.caixa(0.09, 0.008, 0.005, 0, 0.138, 0, K.papel(0xe8e2d0));
  }
  function buildTesoura(P, c) {
    const { K, T } = c, aco = K.metal(0xb8bec4, 0.3), cabo = K.plastico(0xc62828, 0.5);
    /* [375ª F] "a parte metálica está voltada para o lado contrário": o desenho da lâmina (em pé, +Y) era deitado com rx = −90°, que leva +Y para −Z —
       o mesmo lado dos cabos. Agora deita com +90° (as lâminas vão para +Z, os cabos para −Z), a lâmina de corte e a contralâmina em gancho
       cruzam no pivô, e a mola fica entre os cabos. */
    const lam = new T.Shape(); lam.moveTo(-0.007, -0.012); lam.lineTo(0.006, -0.012); lam.quadraticCurveTo(0.02, 0.022, 0.003, 0.072); lam.quadraticCurveTo(-0.004, 0.04, -0.007, 0.012); lam.closePath();
    const gan = new T.Shape(); gan.moveTo(0.007, -0.012); gan.lineTo(-0.006, -0.012); gan.quadraticCurveTo(-0.021, 0.02, -0.007, 0.056); gan.lineTo(0.001, 0.064); gan.quadraticCurveTo(-0.009, 0.036, 0.001, 0.014); gan.closePath();
    P.extrudar(lam, 0.0026, 0, 0.0168, 0, aco, { rx: Math.PI / 2, curva: 14 }); P.extrudar(gan, 0.0032, 0, 0.0136, 0, K.metal(0x8f969d, 0.4), { rx: Math.PI / 2, curva: 14 });
    [-1, 1].forEach((s) => P.tubo([[0.004 * s, 0.0152, -0.006], [0.016 * s, 0.0152, -0.035], [0.024 * s, 0.0152, -0.075], [0.02 * s, 0.0152, -0.122]], 0.0072, cabo, { curvo: true, seg: 10 }));
    { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 12; pts.push([-0.011 + 0.022 * i / 60, 0.0152 + 0.0038 * Math.sin(a), -0.036 + 0.0038 * Math.cos(a)]); } P.tubo(pts, 0.0008, aco, { curvo: true, seg: 5 }); }   /* mola que abre os cabos */
    P.cil(0.0065, 0.0065, 0.0105, 0, 0.0152, 0, aco, { seg: 16 }); P.caixa(0.0085, 0.0012, 0.0014, 0, 0.0208, 0, K.pintado(0x4b5563), { semArred: true });
  }

  /* ═════════════════════ registro dos tipos ═════════════════════ */
  CC.reg('vaso-cultivo', { rotulo: 'Vaso de cultivo (vaso, jardineira, canteiro) — plantar, regar, crescer', icone: '🪴', cat: 'jardim', modelos: { vaso: mPote('vaso'), jardineira: mPote('jardineira'), canteiro: mPote('canteiro'), bloco_terra: mPote('bloco_terra'), bloco_grama: mPote('bloco_grama') },
    painelExtra: (obj) => painelPote(obj), wireExtra: (panel, obj, ctx, salvar) => ligarPainel(panel, obj, ctx, salvar) });
  const mods = {}; Object.keys(ESP).forEach((k) => { mods[k] = { rotulo: ESP[k].muda ? 'Muda de ' + ESP[k].rotulo.replace(' (muda)', '') + ' (vasinho 9 cm)' : 'Pacote de sementes — ' + ESP[k].rotulo + ' ("Semear", 10 sementes)', w: ESP[k].muda ? 0.1 : 0.09, d: ESP[k].muda ? 0.1 : 0.01, h: ESP[k].muda ? 0.18 : 0.14, build: (P, c) => buildPacote(P, c, k) }; });
  CC.reg('semente-pacote', { rotulo: 'Sementes e mudas (alface, girassol, tomate-cereja, manjericão, maranta)', icone: '🌱', cat: 'jardim', mao: true, nomeMao: 'o pacote de sementes', modelos: mods });
  CC.reg('tesoura-poda', { rotulo: 'Tesoura de poda', icone: '✂️', cat: 'jardim', mao: true, nomeMao: 'a tesoura de poda', modelos: { padrao: { rotulo: 'Tesoura de poda 20 cm (lâmina de aço, cabo vermelho)', w: 0.06, d: 0.2, h: 0.03, build: buildTesoura } } });

  /* ═════════════════════ painel do vaso ═════════════════════ */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function painelPote(obj) {
    const mod = OD.modeloDe(obj), j = obj.jardim, nv = nivel(), st = j ? PlantManager.avaliar(j, mod, agoraDe(j), nv) : { u: 55, plantas: [] };
    const NV = { desligado: 'desligada (só decoração)', simples: 'simples (cresce com o tempo)', normal: 'normal (umidade e rega)', completo: 'completa (animações, poda)' };
    const linhas = st.plantas.map((p) => '<div style="font-size:12px;margin:3px 0">' + (p.fase === 'seca' ? '🥀' : '🌿') + ' <b>' + esc((ESP[p.esp] || {}).rotulo || p.esp) + '</b> — ' + ROT_FASE[p.fase] + (p.fase !== 'adulta' && p.fase !== 'seca' ? ' (' + Math.round(p.progresso * 100) + ' % da fase)' : '') + ' · ' + Math.round(p.d) + ' dias · tamanho ' + Math.round(p.tamanho * 100) + ' %' + (nv === 'normal' || nv === 'completo' ? ' · saúde ' + Math.round(p.s) + ' %' : '') + (p.secas ? ' · ' + p.secas + ' folha(s) seca(s)' : '') + '</div>').join('') || '<div style="font-size:12px;opacity:.7">Nenhuma planta ainda.</div>';
    const livres = lugaresDe(POTE[mod], obj).length - st.plantas.length;
    return '<div class="map-panel-section od-sec jv296"><div class="map-panel-section-title">🌱 Jardinagem</div>'
      + '<div style="font-size:11.5px;opacity:.75">Nível: ' + NV[nv] + ' · 1 dia = ' + Math.round(msDia() / 1000) + ' s (Configurações 3D › Desempenho)</div>'
      + (nv === 'normal' || nv === 'completo' ? '<div style="margin:4px 0;font-size:12px">💧 Umidade da terra: <b>' + Math.round(st.u) + ' %</b>' + (st.u < 15 ? ' — <span style="color:#f59e0b">seca, regue!</span>' : st.u > 95 ? ' — encharcada' : '') + '</div>' : '')
      + linhas
      + '<label class="map-panel-field"><span>Plantar</span><select id="jv-esp">' + Object.keys(ESP).map((k) => '<option value="' + k + '">' + esc(ESP[k].rotulo) + '</option>').join('') + '</select></label>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px"><button type="button" class="btn btn-sm" id="jv-plantar"' + (livres > 0 ? '' : ' disabled title="Sem lugar livre"') + '>🌱 Plantar (' + livres + ' livre' + (livres === 1 ? '' : 's') + ')</button>'
      + '<button type="button" class="btn btn-sm" id="jv-regar">💧 Regar</button><button type="button" class="btn btn-sm" id="jv-podar">✂️ Podar secas</button>'
      + '<button type="button" class="btn btn-sm" id="jv-dia" title="Avança 1 dia só neste vaso">⏩ +1 dia</button><button type="button" class="btn btn-sm" id="jv-tirar">🗑️ Tirar plantas</button></div></div>';
  }
  function ligarPainel(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), mod = OD.modeloDe(obj);
    const reabrir = () => setTimeout(() => { if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); }, 0);
    const gravar = (n, msg) => { if (!n) return; obj.jardim = n; salvar({ jardim: n }); visto.delete(obj.id); if (msg) toast(msg); reabrir(); };
    q('#jv-plantar')?.addEventListener('click', () => { const esp = q('#jv-esp').value, ocup = new Set(((obj.jardim || {}).plantas || []).map((p) => p.lugar)), L = lugaresDe(POTE[mod], obj).findIndex((_, i) => !ocup.has(i)); if (L < 0) return; gravar(plantar(obj.jardim, mod, esp, L), '🌱 ' + ESP[esp].rotulo + ' plantado(a).'); });
    q('#jv-regar')?.addEventListener('click', () => gravar(regar(obj.jardim, mod, 40), '💧 Regado.'));
    q('#jv-podar')?.addEventListener('click', () => { const j = obj.jardim; if (!j) return; const st = PlantManager.avaliar(j, mod, agoraDe(j), nivel()); let n = j, k = 0; st.plantas.forEach((p) => { for (let i = 0; i < p.secas; i++) { n = podar(n, mod, p.id) || n; k++; } }); if (!k) { toast('Nenhuma folha seca para podar.'); return; } gravar(n, '✂️ ' + k + ' folha(s) seca(s) podada(s).'); });
    q('#jv-dia')?.addEventListener('click', () => { const n = JSON.parse(JSON.stringify(obj.jardim || novoJardim())); n.desloc = (n.desloc || 0) + msDia(); gravar(n, '⏩ +1 dia neste vaso.'); });
    q('#jv-tirar')?.addEventListener('click', () => { if (!obj.jardim) return; gravar(tirar(obj.jardim, mod, null), '🗑️ Plantas retiradas.'); });
  }

  /* ═════════════════════ ciclo (conferência por nível) e tweens ═════════════════════ */
  const visto = new Map();   /* id do vaso → assinatura visível desenhada */
  const tamAnt = new Map();  /* id da planta → { tam, nFolhas } desenhados (para o tween) */
  function assinatura(st, nv) { return st.plantas.map((p) => p.id + ':' + p.fase + ':' + Math.round(p.tamanho * 25) + ':' + (nv === 'normal' || nv === 'completo' ? Math.round(p.s / 20) : '') + ':' + p.secas).join('|') + '#' + (nv === 'normal' || nv === 'completo' ? Math.round(st.u / 10) : ''); }
  const ease = (t) => 1 - Math.pow(1 - t, 3), easeBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  /** tween próprio: anima f(t) por `dur` ms (requestAnimationFrame) */
  function tween(dur, f, fim) { const t0 = performance.now(); const passo = (ag) => { const t = Math.min(1, (ag - t0) / dur); try { f(t); } catch (e) { return; } if (t < 1) requestAnimationFrame(passo); else if (fim) fim(); }; requestAnimationFrame(passo); }
  function raizDe(eng, obj) { const g = eng && eng._group; if (!g) return null; for (const n of g.children) if (n.userData && (n.userData.objRef === obj || (n.userData.objRef && n.userData.objRef.id === obj.id))) return n; let achou = null; g.traverse((n) => { if (!achou && n.userData && n.userData.objRef && n.userData.objRef.id === obj.id) achou = n; }); return achou; }
  function acharParte(raiz, nome) { let r = null; if (raiz) raiz.traverse((n) => { if (!r && n.userData && n.userData.parte === nome) r = n; }); return r; }
  /** refaz o vaso (só ele) e, no nível completo, anima o que cresceu */
  function refazer(eng, obj, st, nv) {
    try { eng.rebuildObjectIncremental(obj); } catch (e) { return; }
    if (nv !== 'completo') { st.plantas.forEach((p) => tamAnt.set(p.id, { tam: p.tamanho })); return; }
    const raiz = raizDe(eng, obj);
    st.plantas.forEach((p) => {
      const ant = tamAnt.get(p.id), g = acharParte(raiz, 'planta:' + p.id); tamAnt.set(p.id, { tam: p.tamanho });
      if (!g) return;
      if (!ant) { const y0 = g.position.y; g.scale.setScalar(0.01); g.position.y = y0 - 0.02; tween(1400, (t) => { const k = Math.max(0.01, easeBack(t)); g.scale.setScalar(k); g.position.y = y0 - 0.02 * (1 - t); }); }   /* brotar da terra */
      else if (p.tamanho > ant.tam + 0.001) { const k0 = Math.max(0.05, Math.max(0.04, ant.tam) / Math.max(0.04, p.tamanho)); g.scale.setScalar(k0); tween(1500, (t) => g.scale.setScalar(k0 + (1 - k0) * ease(t))); }   /* cresce suave */
      const fn = acharParte(raiz, 'folhaNova:' + p.id); if (fn && (!ant || p.tamanho > ant.tam + 0.001)) { fn.scale.setScalar(0.01); tween(1800, (t) => fn.scale.setScalar(Math.max(0.01, ease(t)))); }   /* a folha nova abre */
    });
  }
  const potes = (V) => ((V && V._map && V._map.objects) || []).filter((o) => o && o.tipo === 'vaso-cultivo' && o.jardim && (o.jardim.plantas || []).length);
  let _tSalvar = 0, _ultimo = 0;
  function salvarDepois() { clearTimeout(_tSalvar); _tSalvar = setTimeout(() => { try { const V = window.View3D; if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 15000); }
  function tick() {
    const nv = nivel(); if (nv === 'desligado') return;
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._map || document.hidden) return;
    const per = nv === 'simples' ? 10000 : nv === 'normal' ? 3000 : 1000, ag = performance.now(); if (ag - _ultimo < per - 50) return; _ultimo = ag;
    const naVista = window.AtualizacaoIncremental3D && AtualizacaoIncremental3D.naVista;
    potes(V).forEach((o) => {
      const mod = OD.modeloDe(o), j = o.jardim, agora = agoraDe(j), st = PlantManager.avaliar(j, mod, agora, nv), sig = assinatura(st, nv);
      /* registro diário (a taxa de evaporação depende do tamanho das plantas) — dado do mapa, gravado sem pressa */
      if ((nv === 'normal' || nv === 'completo') && agora - (j.t || agora) > msDia()) { o.jardim = PlantManager.consolidar(j, mod, agora, nv); salvarDepois(); }
      if (visto.get(o.id) === sig) return;
      if (!visto.has(o.id)) { visto.set(o.id, sig); st.plantas.forEach((p) => { if (!tamAnt.has(p.id)) tamAnt.set(p.id, { tam: p.tamanho }); }); return; }   /* 1ª vez: o que está desenhado já é este estado */
      if (naVista && !naVista(eng, o)) return;   /* fora do campo de visão: espera */
      const antes = visto.get(o.id); visto.set(o.id, sig); refazer(eng, o, st, nv);
      const fa = (antes || '').split('|').map((x) => x.split(':')[1]), fn = st.plantas.map((p) => p.fase);
      fn.forEach((f, i) => { if (fa[i] && fa[i] !== f) toast((f === 'seca' ? '🥀 ' : '🌿 ') + ((ESP[st.plantas[i].esp] || {}).rotulo || '') + ': ' + ROT_FASE[f].toLowerCase() + (f === 'seca' ? ' — faltou água' : '')); });
    });
  }
  setInterval(tick, 500);

  /* ═════════════════════ mão: plantar, regar (com partículas), podar ═════════════════════ */
  function mundo(eng, obj, lx, ly, lz) {
    const T = eng.THREE, raiz = raizDe(eng, obj);
    if (raiz) { raiz.updateMatrixWorld(true); return { w: raiz.localToWorld(new T.Vector3(lx, ly, lz)), q: raiz.getWorldQuaternion(new T.Quaternion()) }; }
    const V = window.View3D, alt = (V && V._map && V._map.alturaPiso) || 2.8, r = -(obj.angulo || 0), y0 = (obj.piso || 0) * alt + (+obj.elevacao || 0);
    return { w: new T.Vector3(obj.x + lx * Math.cos(r) + lz * Math.sin(r), y0 + ly, obj.y - lx * Math.sin(r) + lz * Math.cos(r)), q: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), r) };
  }
  /** grava o jardim do vaso (todas as cópias do mapa) e refaz só esse vaso — no nível completo, com a planta nova brotando */
  function gravarVaso(o, n) {
    try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { jardim: n }); else o.jardim = n; } catch (e) { o.jardim = n; }
    const V = window.View3D, eng = V && V._engine, vivo = ((V && V._map && V._map.objects) || []).find((x) => x.id === o.id) || o; if (vivo.jardim !== n && !vivo.jardim) vivo.jardim = n;
    if (eng) { const nv = nivel(), st = PlantManager.avaliar(vivo.jardim, OD.modeloDe(vivo), agoraDe(vivo.jardim), nv); visto.set(vivo.id, assinatura(st, nv)); refazer(eng, vivo, st, nv); }
    salvarDepois();
  }
  /** partículas de água (THREE.Points): jato em arco do bico até a terra, por ~1,2 s, depois descartadas */
  function aguaFX(eng, de, ate, fino) {
    const T = eng.THREE, N = fino ? 160 : 260, pos = new Float32Array(N * 3), vel = [], nasce = [];
    const dir = ate.clone().sub(de), dist = Math.max(0.05, dir.length()), tv = 0.45;
    for (let i = 0; i < N; i++) { const esp = fino ? 0.35 : 0.08; vel.push(new T.Vector3(dir.x / tv + (Math.random() - 0.5) * esp, dir.y / tv + 0.5 * 9.8 * tv + (Math.random() - 0.5) * esp, dir.z / tv + (Math.random() - 0.5) * esp)); nasce.push(Math.random() * 0.8); pos.set([de.x, de.y, de.z], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({ color: 0xbfe6ff, size: fino ? 0.008 : 0.012, transparent: true, opacity: 0.85, depthWrite: false });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.userData.rr296Ignorar = true; eng.scene.add(pts);
    tween(1300, (t) => { const s = t * 1.3; for (let i = 0; i < N; i++) { const a = Math.max(0, s - nasce[i]); if (a <= 0 || a > tv * 1.05) { pos[i * 3 + 1] = -1000; continue; } pos[i * 3] = de.x + vel[i].x * a; pos[i * 3 + 1] = de.y + vel[i].y * a - 4.9 * a * a; pos[i * 3 + 2] = de.z + vel[i].z * a; } g.attributes.position.needsUpdate = true; },
      () => { eng.scene.remove(pts); g.dispose(); m.dispose(); });
  }
  (function ganchoMao() {
    const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(ganchoMao, 500); return; } if (M._jardim296) return; M._jardim296 = true;
    M.registrarAlvos((view, tipo, mao) => {
      const out = [], eng = view && view._engine, nv = nivel(); if (!eng || !eng.THREE || nv === 'desligado') return out;
      if (tipo !== 'semente-pacote' && tipo !== 'regador' && tipo !== 'pulverizador' && tipo !== 'tesoura-poda') return out;
      const cam = view._camera, perto = (o) => !cam || Math.hypot(o.x - cam.x, o.y - cam.z) < 4;
      ((view._map && view._map.objects) || []).filter((o) => o.tipo === 'vaso-cultivo' && perto(o)).forEach((o) => {
        const mod = OD.modeloDe(o), Pd = POTE[mod], j = o.jardim, st = j ? PlantManager.avaliar(j, mod, agoraDe(j), nv) : { u: 55, plantas: [] };
        if (tipo === 'semente-pacote') {
          const esp = (mao && mao.dados && mao.dados.modelo) || 'alface', ocup = new Set(st.plantas.map((p) => p.lugar));
          lugaresDe(Pd, o).forEach((L, i) => { if (ocup.has(i)) return; const { w, q } = mundo(eng, o, L[0], ySoloDe(Pd, o) + 0.005, L[1]);
            out.push({ w, q, rotulo: 'terra', acao: 'Plantar ' + ESP[esp].rotulo.toLowerCase() + ' aqui', manter: true, dy: 0.04,
              encaixar: (d) => { const n = plantar(o.jardim, mod, esp, i); if (!n) return d; gravarVaso(o, n); const qtd = (d.qtd != null ? d.qtd : (ESP[esp].muda ? 1 : 10)) - 1; toast('🌱 ' + ESP[esp].rotulo + ' plantado(a)' + (qtd > 0 ? ' — restam ' + qtd : '')); if (qtd <= 0) { setTimeout(() => M.soltar(false), 0); return null; } return Object.assign({}, d, { qtd }); } }); });
        } else if (tipo === 'regador' || tipo === 'pulverizador') {
          /* grade de pontos sobre a terra (a mira precisa chegar a 4 cm de um deles) */
          const W = Pd.w * 0.85, D = Pd.d * 0.85, nx = Math.max(1, Math.round(W / 0.07)), nz = Math.max(1, Math.round(D / 0.07));
          for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
            const lx = nx === 1 ? 0 : -W / 2 + W * a / (nx - 1), lz = nz === 1 ? 0 : -D / 2 + D * b / (nz - 1); if (mod === 'vaso' && Math.hypot(lx, lz) > 0.13) continue;
            const { w, q } = mundo(eng, o, lx, ySoloDe(Pd, o), lz);
            out.push({ w, q, rotulo: 'terra', acao: 'Regar a terra', manter: true, inclina: tipo === 'regador' ? 0.7 : 0, dy: tipo === 'regador' ? 0.22 : 0.3,
              encaixar: (d) => {
                const Lq = window.Liquido, L = Lq && Lq.liqDe ? Lq.liqDe(d, tipo) : { tipo: 'agua', nivel: 1 };
                if (L.tipo !== 'agua' || L.nivel <= 0.02) { toast('O ' + (tipo === 'regador' ? 'regador' : 'pulverizador') + ' está vazio — encha na torneira (mire a torneira e aperte E).', 'error'); return d; }
                const gasto = tipo === 'regador' ? 0.2 : 0.1, nivelN = Math.max(0, L.nivel - gasto);
                gravarVaso(o, regar(o.jardim, mod, tipo === 'regador' ? 30 : 10));
                if (nv === 'completo') { const de = mao && mao.ext ? mao.ext.position.clone().add(new eng.THREE.Vector3(0, tipo === 'regador' ? 0.2 : 0.28, 0)) : w.clone().add(new eng.THREE.Vector3(0, 0.3, 0)); aguaFX(eng, de, w, tipo === 'pulverizador'); }
                toast('💧 Regado' + (nv === 'simples' ? ' (no nível simples a rega não é obrigatória)' : '') + ' · água no ' + (tipo === 'regador' ? 'regador' : 'pulverizador') + ': ' + Math.round(nivelN * 100) + ' %');
                return Object.assign({}, d, { liquido: { tipo: 'agua', nivel: nivelN } });
              } });
          }
        } else if (tipo === 'tesoura-poda') {
          st.plantas.forEach((p) => {
            const L = lugaresDe(Pd, o)[p.lugar]; if (!L) return; const e = ESP[p.esp] || ESP.alface;
            for (let k = 0; k < p.secas; k++) { const [fx, fy, fz] = posFolhaSeca(e, Math.max(0.04, p.tamanho), k), { w, q } = mundo(eng, o, L[0] + fx, ySoloDe(Pd, o) + fy + 0.02, L[1] + fz);
              out.push({ w, q, rotulo: 'folha seca', acao: 'Podar a folha seca', manter: true, dy: 0.03, encaixar: (d) => {
                const raiz = raizDe(eng, o), fg = acharParte(raiz, 'folhaSeca:' + p.id + ':' + k), fim = () => { const n = podar(o.jardim, mod, p.id); if (n) gravarVaso(o, n); };
                if (fg && nivel() === 'completo') tween(450, (t) => fg.scale.setScalar(Math.max(0.001, 1 - ease(t))), fim); else fim();
                toast('✂️ Folha seca podada — a planta ganhou vigor.'); return d; } }); }
            if (p.fase === 'seca') { const { w, q } = mundo(eng, o, L[0], ySoloDe(Pd, o) + 0.03, L[1]); out.push({ w, q, rotulo: 'planta seca', acao: 'Tirar a planta seca', manter: true, dy: 0.05, encaixar: (d) => { gravarVaso(o, tirar(o.jardim, mod, p.id)); toast('🗑️ Planta seca retirada — o lugar ficou livre.'); return d; } }); }
          });
        }
      });
      return out;
    });
  })();

  window.JardimVivo = { STATUS, ESP, POTE, PlantManager, plantar, regar, podar, tirar, avaliar: (o) => (o && o.jardim ? PlantManager.avaliar(o.jardim, OD.modeloDe(o), agoraDe(o.jardim), nivel()) : null), nivel, msDia, tween, aguaFX, tick };
})();
