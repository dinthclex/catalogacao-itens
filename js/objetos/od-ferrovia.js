/* =====================================================================================================================
 * [198ª] SISTEMA FERROVIÁRIO (prompt 5, item 5) — tipos 'ferrovia' (via + trens) e 'estacao-ferroviaria' (plataforma), categoria
 * "🏙️ Objetos da cidade".
 *
 * TRILHOS: caminho vetorial contínuo THREE.CatmullRomCurve3 (centrípeta) em coordenadas locais do objeto: circuito oval (estádio),
 * retângulo arredondado ou linha reta (vai e volta). A via é desenhada ao longo da curva: lastro (perfil trapezoidal de 3,2/2,6 m),
 * dormentes a cada 0,6 m, 2 trilhos na bitola larga de 1,60 m (CPTM / metrô de SP) e, no trem regional, postes e fio da catenária.
 *
 * POSICIONAMENTO AO LONGO DA CURVA (fórmulas):
 *   • parametrização por comprimento de arco: s ∈ [0, L), u = s / L, P(s) = curva.getPointAt(u) (getPointAt usa a tabela u→t do Three,
 *     então distâncias iguais em s são distâncias iguais no trilho). Circuito fechado: s ← ((s mod L) + L) mod L.
 *   • cada carro i (comprimento Lc, engate g) tem o centro em sᵢ = s_frente − i·(Lc + g) − Lc/2; os truques ficam em sᵢ ± 0,35·Lc;
 *     centro do carro = (P(s_f) + P(s_t)) / 2 e rumo = atan2(−Δz, Δx) da corda P(s_f) − P(s_t) — assim o carro fica sobre a corda e não
 *     "sai" do trilho nas curvas.
 *   • velocidade: aceleração a = 0,9 m/s² até v_max; frenagem para parar exatamente em s_alvo: v = min(v, √(2·b·d)), b = 0,9 m/s²,
 *     d = distância até o ponto de parada (perfil desacelerado suave, o mesmo de uma interpolação ease-out).
 * ESTAÇÕES: uma 'estacao-ferroviaria' a até 10 m da via é ligada a ela no ponto s mais próximo. Ao chegar: para alinhado com o centro da
 *   plataforma, abre as portas (todas as folhas de cada carro deslizam juntas: 2 malhas por carro), sinal sonoro (Web Audio, "plim-plom")
 *   + voz sintetizada do navegador (speechSynthesis, pt-BR) "Atenção passageiros, estação …; próxima parada: …", espera o tempo de
 *   parada, fecha e parte. O painel de LED da plataforma mostra o próximo trem pelo relógio do cenário (TimeManager).
 * SINALIZAÇÃO: antes de cada estação há um sinal de via (vermelho/verde). O trecho sinal→fim da plataforma é um BLOCO: vermelho enquanto
 *   houver trem dentro dele; com 2–3 composições na mesma via, o trem de trás para antes de um sinal vermelho (não entra no bloco ocupado).
 * HIBERNAÇÃO / LOD: a mais de 700 m da câmera a via sai do laço de animação (os trens ficam congelados); anúncios e portas só tocam com a
 *   câmera a até 150 m da estação.
 * Configuração em obj.trem = { tipo: 'metro'|'regional'|'vlt'|'inox_metropolitano', vagoes, composicoes, vmax (km/h), parada (s), anuncios }.
 * [209ª] (prompt 8 — TransitControlSystem, parte 1):
 *   • novo tipo 'inox_metropolitano' — trem metropolitano de inox como o das Linhas 8/9 de São Paulo (8 carros de aço inox, faixas esmeralda e
 *     cinza, 4 portas por lado, 3 kV CC por catenária; 21,5 × 2,98 × 3,65 m; 90 km/h). Máscara frontal integrada = extrusão
 *     (P.extrudar) de um PERFIL LATERAL com bisel, para-brisa inclinado com moldura preta e faróis de LED; PORTAS PLUG (embutidas) de
 *     folha dupla em 4 subgrupos [lado × sentido]: 1º a folha sai 6 cm para fora, depois desliza 0,62 m ao longo do carro;
 *     pantógrafo de braço único nos carros ímpares (1º, 3º, 5º…: construirCarro recebe o índice i) e 2 condicionadores de ar no teto.
 *   • áudio do trem, sinalização em bloco na via inteira e a VilaTrilhos Engenharia ficam em js/objetos/od-transporte.js
 *     (window.ODTransporte), chamado por ganchos: depoisVia → criar(R), quadroFerrovias → preQuadro/limite/quadro, descartar → descartar(R).
 *   • estações sem nome recebem um nome fictício fixo (ODTransporte.nomeEstacao).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar, canvasTex } = OD, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const BITOLA = 1.6, TOPO_TRILHO = 0.6, PISO_CARRO = 1.15;
  /* [246ª] "verifique novamente os trens, para observar se não tem obstáculos nas portas, se as rodas dos trens não ficam aparecendo por
   *  dentro, z-fighting, janelas de vidro nos trens." — JANELAS DE VIDRO DE VERDADE: as laterais (montantes entre as portas) agora têm
   *  vãos reais de janela, com peitoril a JAN_Y1 e verga a JAN_Y2 acima do piso, e vidro (K.vidro translúcido) no MEIO da espessura da
   *  chapa (nenhuma face coplanar); a textura só pinta a faixa escura em volta (antes as janelas eram só desenhadas no canvas).
   *  RODAS: o piso fica só 0,55 m acima do topo do trilho, então a roda de 0,42 m de raio (topo a 1,39 m) furava o piso e aparecia no
   *  salão; agora R_RODA = 0,26 m apoiada no trilho (centro = TOPO_TRILHO + R_RODA, topo a 1,12 m, abaixo do piso de 1,15 m). */
  const JAN_Y1 = 0.95, JAN_Y2 = 1.9, R_RODA = 0.26;
  const TIPOS_TREM = {
    metro: { rotulo: 'Metrô (azul e prata, 4 portas por lado)', Lc: 21.0, W: 3.1, H: 3.55, cor: '#1d4ed8', faixa: '#93c5fd', vmax: 80, vagoes: 6, cat: false },
    regional: { rotulo: 'Trem metropolitano (vermelho, catenária)', Lc: 20.0, W: 3.0, H: 3.7, cor: '#b91c1c', faixa: '#fca5a5', vmax: 90, vagoes: 8, cat: true },
    vlt: { rotulo: 'VLT (veículo leve sobre trilhos)', Lc: 12.0, W: 2.65, H: 3.4, cor: '#15803d', faixa: '#86efac', vmax: 50, vagoes: 3, cat: true },
    /* [209ª] metropolitano de inox (Linhas 8-Diamante/9-Esmeralda): inox, faixa esmeralda + cinza, plug doors, 3 kV CC */
    inox_metropolitano: { rotulo: 'Metropolitano (inox, faixas esmeralda/cinza, 3 kV CC)', Lc: 21.5, W: 2.98, H: 3.65, cor: '#00936b', faixa: '#6b7280', vmax: 90, vagoes: 8, cat: true, estilo: 'inox_metropolitano', entreEixos: 2.5 },
  };
  const cfgTrem = (obj) => { const t = Object.assign({ tipo: 'metro', composicoes: 1, parada: 18, anuncios: true }, obj.trem || {}); const T0 = TIPOS_TREM[t.tipo] || TIPOS_TREM.metro; t.tipo = TIPOS_TREM[t.tipo] ? t.tipo : 'metro'; t.vagoes = Math.round(cl(+t.vagoes || T0.vagoes, 1, 10)); t.composicoes = Math.round(cl(+t.composicoes || 1, 1, 3)); t.vmax = cl(+t.vmax || T0.vmax, 10, 160); t.parada = cl(+t.parada || 18, 5, 120); return t; };

  // ─────────────────────────── curva ───────────────────────────
  function pontosDe(modelo, W, D) {
    const P = [];
    if (modelo === 'reta') { for (let i = 0; i <= 6; i++) P.push([-W / 2 + W * i / 6, 0]); return { P, fechada: false }; }
    if (modelo === 'retangular') {
      const r = Math.min(W, D) * 0.22, ax = W / 2 - r, az = D / 2 - r, cantos = [[ax, -az, -Math.PI / 2], [ax, az, 0], [-ax, az, Math.PI / 2], [-ax, -az, Math.PI]];
      cantos.forEach(([cx, cz, a0], k) => { for (let i = 0; i <= 4; i++) { const a = a0 + (Math.PI / 2) * i / 4; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } const [nx, nz] = cantos[(k + 1) % 4]; for (let i = 1; i < 4; i++) { const f = i / 4, a1 = a0 + Math.PI / 2; P.push([cx + Math.cos(a1) * r + (nx + Math.cos(a1) * r - cx - Math.cos(a1) * r) * f, cz + Math.sin(a1) * r + (nz + Math.sin(a1) * r - cz - Math.sin(a1) * r) * f]); } });
      return { P, fechada: true };
    }
    const R = Math.min(D / 2, W / 2), ax = W / 2 - R;   /* oval (estádio): 2 retas + 2 semicírculos */
    for (let i = 0; i <= 5; i++) P.push([-ax + 2 * ax * i / 5, -R]);
    for (let i = 1; i < 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 10; P.push([ax + Math.cos(a) * R, Math.sin(a) * R]); }
    for (let i = 0; i <= 5; i++) P.push([ax - 2 * ax * i / 5, R]);
    for (let i = 1; i < 10; i++) { const a = Math.PI / 2 + Math.PI * i / 10; P.push([-ax + Math.cos(a) * R, Math.sin(a) * R]); }
    return { P, fechada: true };
  }
  function curvaDe(T, modelo, W, D, obj) {
    if (modelo === 'livre' && obj && window.Tracado) return Tracado.curva3(T, obj);   /* [230ª] traçado desenhado (Bézier + arcos, com greide) */
    const { P, fechada } = pontosDe(modelo, W, D), pts = P.filter((p, i) => i === 0 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05).map(([x, z]) => new T.Vector3(x, 0, z));
    if (fechada && pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 0.1) pts.pop();
    const c = new T.CatmullRomCurve3(pts, fechada, 'centripetal'); c.arcLengthDivisions = 2000; c.updateArcLengths();
    return { curva: c, fechada, L: c.getLength() };
  }
  /** Amostras uniformes por comprimento de arco: posição, tangente e lado (normal horizontal). */
  function amostras(T, C, passo) {
    const n = Math.max(8, Math.ceil(C.L / passo)), out = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = C.curva.getPointAt(Math.min(u, 1)), t = C.curva.getTangentAt(Math.min(u, 1)); out.push({ p, t, n: new T.Vector3(-t.z, 0, t.x).normalize() }); }
    return out;
  }
  /** Faixa (BufferGeometry) varrendo um PERFIL [[lado, altura], …] ao longo das amostras — sem Frenet (não vira de cabeça para baixo). */
  /* [378ª] "faces invertidas, faces invisíveis": o lastro, os trilhos, o cabo aéreo e um dos parapeitos eram varridos no sentido contrário — de cima só se viam os dormentes
     soltos no chão. O perfil fechado agora é sempre percorrido no sentido que deixa as faces para fora; no aberto, a face visível fica à direita de quem segue
     o perfil (o lastro vai da direita para a esquerda; o túnel e a trincheira continuam vistos por dentro). */
  function perfilAoLongo(T, A, perfil, fechadoPerfil) {
    if (fechadoPerfil) { let s = 0; perfil.forEach((p, i) => { const q = perfil[(i + 1) % perfil.length]; s += p[0] * q[1] - q[0] * p[1]; }); if (s < 0) perfil = perfil.slice().reverse(); }
    const pos = [], idx = [], m = perfil.length;
    A.forEach(({ p, n }) => perfil.forEach(([o, h]) => pos.push(p.x + n.x * o, p.y + h, p.z + n.z * o)));
    const arestas = fechadoPerfil ? m : m - 1;
    for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < arestas; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) * m + k, d = (i + 1) * m + (k + 1) % m; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const uv = new Float32Array((pos.length / 3) * 2); for (let i = 0; i < A.length; i++) for (let k = 0; k < m; k++) { uv[(i * m + k) * 2] = i * 0.5; uv[(i * m + k) * 2 + 1] = k / Math.max(1, m - 1); } g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return g;
  }

  // ─────────────────────────── via (build) ───────────────────────────
  /** [230ª] obra em andamento: comprimento já assentado (m), catenária (m) e se está concluída. */
  function obraDe(obj, L) { const o = obj && obj.obra; if (!o || o.concluida) return { ok: true, trilho: L, cat: L }; return { ok: false, trilho: cl(+o.progresso || 0, 0, L), cat: cl(+o.catenaria || 0, 0, L) }; }
  function via(P, c) {
    const { K, T, W, D, obj } = c, modelo = OD.modeloDe(obj), C = curvaDe(T, modelo, W, D, obj), Atodo = amostras(T, C, 1.0), cfg = cfgTrem(obj);
    const ob = obraDe(obj, C.L), corta = (A, lim) => { if (lim >= C.L - 0.01) return A; const n = Math.floor(lim / C.L * (A.length - 1)); return A.slice(0, Math.max(0, n + 1)); };
    const A = corta(Atodo, ob.trilho);
    const brita = K.wf ? K.plastico() : K.textura('fer_brita', (g, w, h) => { g.fillStyle = '#7d7a75'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 80 + Math.random() * 90 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 8) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2); } }, 128, 128);
    if (A.length > 1) {
      P.add(perfilAoLongo(T, A, [[1.7, 0.01], [1.3, 0.38], [-1.3, 0.38], [-1.7, 0.01]], false), brita, 0, 0, 0);
      [-BITOLA / 2, BITOLA / 2].forEach((o) => P.add(perfilAoLongo(T, A, [[o - 0.036, 0.47], [o - 0.036, TOPO_TRILHO], [o + 0.036, TOPO_TRILHO], [o + 0.036, 0.47]], true), K.metal(0x9aa0a6, 0.3), 0, 0, 0));
    }
    const A2 = corta(amostras(T, C, 0.6), ob.trilho), dorm = K.pintado(0x5b5048);
    for (let i = 0; i < A2.length - (C.fechada && ob.ok ? 1 : 0); i++) { const { p, t } = A2[i]; P.caixa(2.8, 0.16, 0.24, p.x, p.y + 0.43, p.z, dorm, { ry: Math.atan2(-t.z, t.x) + Math.PI / 2 }); }
    if (TIPOS_TREM[cfg.tipo].cat && ob.cat > 1) {   /* catenária: postes a cada ~50 m do lado de fora, braço e fio de contato a 5,6 m */
      const poste = K.pintado(0x6b7280), Ac = corta(amostras(T, C, 50), ob.cat);
      for (let i = 0; i < Ac.length - (C.fechada && ob.ok ? 1 : 0); i++) { const { p, n } = Ac[i], x = p.x + n.x * 3.2, z = p.z + n.z * 3.2, y0 = (p.y > 0.5 || p.y < -1.5) ? p.y : 0, hP = p.y + 6.6 - y0; P.cil(0.12, 0.15, hP, x, y0 + hP / 2, z, poste, { seg: 8 }); P.caixa(0.08, 0.08, 3.4, (x + p.x) / 2, p.y + 6.2, (z + p.z) / 2, poste, { ry: Math.atan2(n.x, n.z) }); }
      const Aw = corta(amostras(T, C, 4), ob.cat); if (Aw.length > 1) P.add(perfilAoLongo(T, Aw, [[-0.012, 5.6], [-0.012, 5.62], [0.012, 5.62], [0.012, 5.6]], true), K.metal(0x7c5a3a, 0.4), 0, 0, 0);
    }
    const conc = K.pintado(0xa8a29e);
    if (modelo === 'livre' && window.Tracado) {   /* [230ª] viaduto (laje + guarda-corpo), pilares e túnel — [247ª] relevo, túnel por anéis, guia da planta */
      const vis = A.length > 1 ? A : [], nT = Math.max(1, Atodo.length - 1), At = C.A || Tracado.amostrar(obj, 2);
      const altDe = (a, k) => a.p.y - (Tracado.noS(At, k / nT * C.L).hTer || 0);   /* altura sobre o chão real (terreno) */
      const tre = (cond) => { const out = []; let cur = null; vis.forEach((a, k) => { if (cond(a, k)) { if (!cur) { cur = []; out.push(cur); } cur.push(a); } else cur = null; }); return out.filter((t) => t.length > 1); };
      tre((a, k) => altDe(a, k) > 0.5).forEach((t) => {
        P.add(perfilAoLongo(T, t, [[2.4, 0.0], [2.4, -1.2], [-2.4, -1.2], [-2.4, 0.0]], false), conc, 0, 0, 0);
        [-1, 1].forEach((sg) => P.add(perfilAoLongo(T, t, [[sg * 2.4, 0], [sg * 2.4, 1.1], [sg * 2.25, 1.1], [sg * 2.25, 0]], true), conc, 0, 0, 0));
      });
      if (Tracado.tunel3D) Tracado.tunel3D(P, c, obj, { meia: 2.6, c: 2.6, ate: ob.ok ? Infinity : Math.max(ob.trilho, cl(+((obj.obra || {}).tunel) || 0, 0, C.L)) });   /* [247ª] anéis da tuneladora */
      else tre((a) => a.p.y < -1.5).forEach((t) => P.add(perfilAoLongo(T, t, [[-2.8, -0.2], [-2.8, 6.6], [2.8, 6.6], [2.8, -0.2]], false), K.wf ? K.plastico() : K.pintado(0x8a8580), 0, 0, 0));
      Tracado.pilares(obj, { esp: 1.2 }).filter((pl) => pl.s <= ob.trilho).forEach((pl) => { const y0 = pl.yBase || 0, h = Math.max(0.5, pl.yTopo - y0); P.cil(0.8, 0.9, h, pl.x, y0 + h / 2, pl.z, conc, { seg: 16 }); P.caixa(1.8, 0.9, 4.6, pl.x, pl.yTopo - 0.45, pl.z, conc, { ry: Math.atan2(-pl.tz, pl.tx) }); });
      if (!ob.ok && Tracado.guia3D) Tracado.guia3D(P, c, obj, ob.trilho, 2.2);   /* [247ª] planta de planejamento: o que falta é guia tracejada */
    }
    if (!C.fechada && ob.ok) {   /* para-choques de fim de linha */
      const zebra = K.textura('fer_zebra', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let a = -h; a < w; a += 20) { g.beginPath(); g.moveTo(a, h); g.lineTo(a + 10, h); g.lineTo(a + 10 + h, 0); g.lineTo(a + h, 0); g.fill(); } }, 128, 32);
      if (modelo === 'livre') [0, 1].forEach((u) => { const p = C.curva.getPointAt(u), t = C.curva.getTangentAt(u), sg = u ? 1 : -1, x = p.x + t.x * sg * 1.2, z = p.z + t.z * sg * 1.2, ry = Math.atan2(-t.z, t.x); P.caixa(0.4, 1.1, 3.0, x, p.y + 0.55, z, K.pintado(0xf2c230), { ry }); P.caixa(0.42, 0.25, 3.02, x, p.y + 1.0, z, zebra, { ry }); });
      else [-1, 1].forEach((k) => { const x = k * (W / 2 + 1.2); P.caixa(0.4, 1.1, 3.0, x, 0.55, 0, K.pintado(0xf2c230)); P.caixa(0.42, 0.25, 3.02, x, 1.0, 0, zebra); });
    }
  }

  // ─────────────────────────── trem (malhas por carro) ───────────────────────────
  function texCarro(T, tipo) {
    const t = TIPOS_TREM[tipo];
    /* [246ª] linha do canvas de uma altura yr acima do piso: v = (yr + 0,2) / (H − 0,25) (UV da carroceria, flipY → topo do canvas = v 1);
       as faixas acompanham os vãos reais das janelas (JAN_Y1…JAN_Y2) — as janelas claras pintadas saíram (agora há vidro de verdade) */
    const fy = (yr) => (1 - (yr + 0.2) / (t.H - 0.25)), faixaY = (g, w, h, y1, y2) => g.fillRect(0, fy(y2) * h, w, (fy(y1) - fy(y2)) * h);
    if (t.estilo === 'inox_metropolitano') return canvasTex(T, 'fer_carro_' + tipo, 1024, 128, (g, w, h) => {   /* [209ª] inox escovado, janelas grandes, faixa esmeralda sob as janelas e cinza acima */
      g.fillStyle = '#cfd4d8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(255,255,255,' + (0.05 + Math.random() * 0.06).toFixed(3) + ')'; g.fillRect(0, y, w, 1); }
      g.fillStyle = t.faixa; g.fillRect(0, h * 0.17, w, h * 0.035);
      g.fillStyle = '#10161d'; faixaY(g, w, h, JAN_Y1 - 0.06, JAN_Y2 + 0.06);   /* [246ª] moldura escura em volta dos vãos das janelas */
      g.fillStyle = t.cor; faixaY(g, w, h, JAN_Y1 - 0.42, JAN_Y1 - 0.14); g.fillStyle = '#9aa3ab'; faixaY(g, w, h, JAN_Y1 - 0.52, JAN_Y1 - 0.46);
    });
    return canvasTex(T, 'fer_carro_' + tipo, 512, 128, (g, w, h) => {
      g.fillStyle = '#d6d9dd'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x, 0, 2, h); }
      g.fillStyle = '#1b2430'; faixaY(g, w, h, JAN_Y1 - 0.06, JAN_Y2 + 0.06);   /* faixa das janelas ([246ª] alinhada aos vãos reais) */
      g.fillStyle = t.cor; faixaY(g, w, h, 0.35, 0.75); g.fillStyle = t.faixa; faixaY(g, w, h, 0.17, 0.3);
    });
  }
  /** Materiais de 2 faces (cache): de dentro do carro (passageiro a bordo) as paredes e o teto também aparecem. */
  const _df = new Map();
  function duplaFace(m) { if (!m || m.side === 2) return m; if (!_df.has(m.uuid)) { const c = m.clone(); c.side = 2; c.userData = {}; _df.set(m.uuid, c); } return _df.get(m.uuid); }
  /** [213ª] CARROCERIA COM VÃOS DE PORTA DE VERDADE. Pedido verbatim: "O trem, ao abrir as portas, está dando para entrar, porém fica uma
   *  superfície preta, em vez de poder ver o interior do trem, mesmo que do lado de fora." CAUSA: a carroceria era UMA caixa maciça (o
   *  interior ficava dentro dela) e, para a porta aberta "parecer aberta", havia uma placa escura (0x111827) rente a cada vão — era essa a
   *  superfície preta. AGORA: laterais montadas em faixas (saia sob o piso, verga acima das portas e montantes entre os vãos), testas, teto
   *  e fundo separados; os vãos ficam VAZIOS (vê-se o salão, os bancos e as luzes de dentro e de fora). A textura lateral continua
   *  contínua: o UV de cada faixa é recalculado pela posição no carro (u = (x − xa)/(xb − xa), v = (y − yb)/(yt − yb)). */
  function carroceria(T, P, mat, xa, xb, yb, yt, W, y0, xs, larg, altV, opc) {
    opc = opc || {};
    const esp = 0.06, uv = (geo, cx, cy) => { const p = geo.attributes.position, u = geo.attributes.uv; for (let k = 0; k < p.count; k++) u.setXY(k, (p.getX(k) + cx - xa) / (xb - xa), (p.getY(k) + cy - yb) / (yt - yb)); u.needsUpdate = true; return geo; };
    /* [246ª] emendas horizontais SOBREPOSTAS 4 mm (exceto na base yb e no topo yt): antes as faixas só se encostavam e, nas junções em
       "T", pontinhos do interior piscavam pela fresta (parecia z-fighting ao longe). A sobreposição não pisca: o UV vem da posição do
       vértice, então as duas faces coplanares mostram exatamente a mesma cor da textura. */
    const faixa = (x0, x1, y1, y2, z) => { if (x1 - x0 < 0.01 || y2 - y1 < 0.01) return; if (y1 > yb + 1e-6) y1 -= 0.004; if (y2 < yt - 1e-6) y2 += 0.004; const cx = (x0 + x1) / 2, cy = (y1 + y2) / 2; P.add(uv(new T.BoxGeometry(x1 - x0, y2 - y1, esp), cx, cy), mat, cx, cy, z); };
    const yv = y0 + altV, ord = xs.slice().sort((a, b) => a - b), yj1 = y0 + JAN_Y1, yj2 = y0 + JAN_Y2, vid = opc.vidro;
    const jMin = opc.janMin != null ? opc.janMin : xa, jMax = opc.janMax != null ? opc.janMax : xb;
    /* [246ª] montante [x0, x1] com vãos de janela: n janelas de ~1,3 m e colunas de 18 cm, a 0,8 m da borda da porta (a folha aberta
       desliza por cima) e fora de [janMin, janMax] (escadas do teto, cabine). Vidro de 12 mm no meio da chapa de 6 cm (faces a ±6 mm do
       centro, longe das faces ±30 mm da chapa) e 2 cm maior que o vão de cada lado — as bordas ficam escondidas DENTRO das colunas. */
    const montante = (x0, x1, z, pA, pB) => {
      const a = Math.max(x0 + (pA ? 0.8 : 0.3), jMin), b = Math.min(x1 - (pB ? 0.8 : 0.3), jMax), len = b - a, col = 0.18;
      let n = len >= 0.5 ? Math.max(1, Math.round(len / 1.3)) : 0; while (n > 1 && (len - (n - 1) * col) / n < 0.5) n--;
      if (!vid || !n) { faixa(x0, x1, y0, yv, z); return; }
      const w = (len - (n - 1) * col) / n; faixa(x0, x1, y0, yj1, z); faixa(x0, x1, yj2, yv, z);
      let x = x0; for (let k = 0; k < n; k++) { const ja = a + k * (w + col), jb = ja + w; faixa(x, ja, yj1, yj2, z); P.caixa(w + 0.04, yj2 - yj1 + 0.04, 0.012, (ja + jb) / 2, (yj1 + yj2) / 2, z, vid); x = jb; }
      faixa(x, x1, yj1, yj2, z);
    };
    [-1, 1].forEach((s) => {
      const z = s * (W / 2 - esp / 2);
      faixa(xa, xb, yb, y0, z); faixa(xa, xb, yv, yt, z);                     /* saia sob o piso e verga acima das portas */
      let x = xa, pA = false; ord.forEach((xc) => { montante(x, xc - larg / 2, z, pA, true); x = xc + larg / 2; pA = true; }); montante(x, xb, z, pA, false);   /* montantes entre os vãos */
    });
    [xa + esp / 2, xb - esp / 2].forEach((x) => P.caixa(esp, yt - yb, W - 2 * esp, x, (yb + yt) / 2, 0, mat));   /* testas */
    /* [246ª] forro e estrado ENTRE as chapas (antes tinham a largura/comprimento total: faces coplanares com as faces externas das laterais
       e das testas → z-fighting numa faixa de 8 cm no alto e 20 cm embaixo de toda a lateral); o estrado desce 5 cm e o piso do salão
       (topo a y0 + 5 mm, a altura em que se pisa) fica por cima dele, sem degrau na soleira */
    P.caixa(xb - xa - 2 * esp, 0.08, W - 2 * esp, (xa + xb) / 2, yt - 0.04, 0, opc.forro || mat);                /* forro/teto */
    P.caixa(xb - xa - 2 * esp, y0 - 0.05 - yb, W - 2 * esp, (xa + xb) / 2, (yb + y0 - 0.05) / 2, 0, mat);   /* estrado sob o piso */
    if (opc.piso) P.caixa(xb - xa - 2 * esp - 0.01, 0.05, W - 2 * esp - 0.01, (xa + xb) / 2, y0 - 0.02, 0, opc.piso);   /* [246ª] piso do salão */
  }
  /** [246ª] Interior do salão entre xa e xb: bancos longitudinais (assento + encosto) INTERROMPIDOS diante de cada porta (vão + 25 cm de
   *  cada lado — antes um banco contínuo de L − 3 m passava na frente de todas as portas), balaústres no corredor só nos trechos entre
   *  portas (nenhum no caminho de quem entra) e a luz logo abaixo do forro (antes ficava enterrada dentro dele). */
  function interiorCarro(P, K, xa, xb, W, yt, y0, xs, larg, corBanco) {
    const esp = 0.06, segs = []; let a = xa + 0.3;
    xs.slice().sort((p, q) => p - q).forEach((x) => { segs.push([a, x - larg / 2 - 0.25]); a = x + larg / 2 + 0.25; }); segs.push([a, xb - 0.3]);
    const balaustre = K.metal(0xd1d5db, 0.2);
    segs.forEach(([a0, b0]) => {
      const len = b0 - a0, cx = (a0 + b0) / 2; if (len < 0.6) return;
      [-1, 1].forEach((s) => { const m = corBanco(s); P.caixa(len, 0.46, 0.46, cx, y0 + 0.23, s * (W / 2 - esp - 0.005 - 0.23), m); P.caixa(len, 0.46, 0.06, cx, y0 + 0.67, s * (W / 2 - esp - 0.04), m); });
      if (len > 1.2) { const n = Math.max(1, Math.round(len / 2.6)); for (let k = 0; k < n; k++) P.cil(0.02, 0.02, yt - y0 - 0.05, a0 + len * (k + 0.5) / n, y0 + (yt - y0 - 0.05) / 2, 0, balaustre, { seg: 6 }); }
    });
    P.caixa(xb - xa - 1.0, 0.02, 0.4, (xa + xb) / 2, yt - 0.095, 0, K.emissor(0xfffaf0, 1.0));   /* luz (5 mm abaixo do forro) */
  }
  /** [246ª] Truque com rodas de raio R_RODA APOIADAS no trilho (centro a TOPO_TRILHO + R_RODA; topo a 1,12 m, abaixo do piso — antes a roda
   *  de 0,42 m ia de 0,55 m, abaixo do trilho, a 1,39 m, 19 cm acima do piso do salão), eixos, longarinas por FORA das rodas e travessa;
   *  tudo abaixo do estrado (y < 0,95 m). */
  function truque(P, K, bx, entre) {
    const yc = TOPO_TRILHO + R_RODA, roda = K.metal(0x52525b, 0.5), quadro = K.pintado(0x1f2328);
    [-entre / 2, entre / 2].forEach((dx) => { [-1, 1].forEach((sz) => P.cil(R_RODA, R_RODA, 0.12, bx + dx, yc, sz * BITOLA / 2, roda, { rx: Math.PI / 2, seg: 16 })); P.cil(0.07, 0.07, BITOLA + 0.1, bx + dx, yc, 0, quadro, { rx: Math.PI / 2, seg: 8 }); });
    [-1, 1].forEach((sz) => P.caixa(entre + 0.9, 0.2, 0.1, bx, yc - 0.03, sz * (BITOLA / 2 + 0.16), quadro));
    P.caixa(0.5, 0.14, BITOLA + 0.42, bx, yc, 0, quadro);
  }
  /** [246ª] Caixas de equipamentos sob o piso (0,68…0,945 m: acima do trilho de 0,60 m, 5 mm abaixo do estrado) com vãos nos truques —
   *  antes uma caixa única de L − 0,6 m descia a 0,595 m (entrava nos trilhos) e escondia os truques. */
  function equipamentos(P, K, L, W, entre) {
    const g = entre / 2 + 0.6, b = L * 0.35, m = K.pintado(0x2b2f35);
    [[-(L / 2 - 0.3), -b - g], [-b + g, b - g], [b + g, L / 2 - 0.3]].forEach(([a, c]) => { if (c - a > 0.2) P.caixa(c - a, 0.265, W - 0.3, (a + c) / 2, 0.8125, 0, m); });
  }
  /** [246ª] Folha de porta com JANELA DE VIDRO de verdade: moldura (base até o peitoril, verga, 2 colunas de 10 cm) e vidro de 1 cm no
   *  meio da espessura da folha (antes: folha maciça; no inox uma placa escura quase opaca colada por fora). */
  function folhaPorta(Q, cx, w, y1, y2, z, esp, mat, vid) {
    const j1 = PISO_CARRO + JAN_Y1, j2 = PISO_CARRO + JAN_Y2, cy = (j1 + j2) / 2;
    Q.caixa(w, j1 - y1, esp, cx, (y1 + j1) / 2, z, mat); Q.caixa(w, y2 - j2, esp, cx, (j2 + y2) / 2, z, mat);
    [-1, 1].forEach((k) => Q.caixa(0.1, j2 - j1, esp, cx + k * (w / 2 - 0.05), cy, z, mat));
    Q.caixa(w - 0.2 + 0.03, j2 - j1 + 0.03, 0.01, cx, cy, z, vid);
  }
  /** [209ª] Carro do metropolitano de inox. Eixos locais: x = comprimento (frente +x), y = altura, z = largura.
   *  MÁSCARA FRONTAL: um perfil lateral (plano XY) — saia/defletor → para-choque → para-brisa inclinado (≈ 62° com o chão) → curva do
   *  teto — extrudado em Z na largura do carro com bisel de 8 cm (P.extrudar). Para-brisa = placa escura sobre o segmento inclinado do
   *  perfil (ângulo θ = atan2(Δy, Δx) do segmento), com moldura preta um pouco maior atrás; faróis de LED (brancos na frente da
   *  composição, vermelhos na traseira). PORTAS PLUG: 4 subgrupos [lado s = ±1 × sentido d = ±1]; posicionar() aplica as 2 fases. */
  /* [231ª] ESCADAS DE ACESSO AO TETO: duas por carro (em diagonal — frente/lado +z e trás/lado −z), corrimãos verticais e degraus a cada
     30 cm, presas na lateral. Quem encosta numa delas segurando W sobe até o teto; no teto, na borda da escada, S desce (ver escalada()). */
  const ESC_X = (L) => L / 2 - 0.8;
  const escadasDe = (L) => [{ lx: ESC_X(L), sz: 1 }, { lx: -ESC_X(L), sz: -1 }];
  function escadasTeto(P, K, L, W, H, y0) {
    const met = K.metal(0xd1d5db, 0.4);
    escadasDe(L).forEach(({ lx, sz }) => {
      const zz = sz * (W / 2 + 0.07), y1 = 0.35, y2 = y0 + H - 0.2;
      [-0.22, 0.22].forEach((dx) => P.caixa(0.035, y2 - y1, 0.035, lx + dx, (y1 + y2) / 2, zz, met));
      for (let y = y1 + 0.15; y < y2 - 0.05; y += 0.3) P.caixa(0.44, 0.03, 0.03, lx, y, zz, met);
      P.caixa(0.5, 0.04, 0.12, lx, y2 + 0.02, sz * (W / 2 + 0.02), met);   /* alça no topo */
    });
  }
  function construirInoxMetropolitano(T, K, tipo, cabFrente, cabTras, i) {
    const t = TIPOS_TREM[tipo], P = new OD.Pecas(T, K), L = t.Lc, W = t.W, H = t.H, y0 = PISO_CARRO, CAB = 1.9;
    const lat = K.wf ? K.plastico() : new T.MeshStandardMaterial({ map: texCarro(T, tipo), metalness: 0.55, roughness: 0.32 });
    const preto = K.pintado(0x0b0f14), esm = K.pintado(0x00936b);
    const xa = cabTras ? -L / 2 + CAB : -L / 2 + 0.2, xb = cabFrente ? L / 2 - CAB : L / 2 - 0.2;
    const nP = 4, xs = []; for (let k = 0; k < nP; k++) xs.push(-L / 2 + L * (k + 0.5) / nP);
    const vidJ = K.vidro(0x9fb8c8, 0.3), ytC = y0 + H - 0.45;   /* [246ª] vidro das janelas laterais e das portas */
    carroceria(T, P, lat, xa, xb, y0 - 0.2, ytC, W, y0, xs, 1.34, 2.08, { vidro: vidJ, piso: K.pintado(0x4b5563), forro: K.pintado(0xe5e7eb), janMin: -(ESC_X(L) - 0.3), janMax: ESC_X(L) - 0.3 });   /* [213ª] laterais com vãos de porta reais (antes: caixa maciça); [246ª] + janelas de vidro */
    P.caixa(xb - xa - 0.2, 0.25, W - 0.3, (xa + xb) / 2, y0 + H - 0.32, 0, K.pintado(0xd5d9dd));   /* teto */
    equipamentos(P, K, L, W, t.entreEixos);                                                         /* saia / equipamentos sob o piso ([246ª] com vãos nos truques) */
    const cab = (s) => {
      /* [246ª] o perfil começa 9 cm À FRENTE da testa (xf − CAB): com o bisel de 8 cm a traseira da casca fica 1 cm à frente da testa —
         antes começava 5 cm atrás e, com o bisel, entrava 13 cm no salão e tinha a face lateral coplanar com a chapa (z-fighting);
         a base sobe para y0 − 0,42 (com o bisel, 0,65 m: acima do topo do trilho, antes descia a 0,52 m e cortava os trilhos) */
      const xf = L / 2, yb = y0 - 0.42, yt = y0 + H - 0.2, sh = new T.Shape(), pt = (x, y) => [s * x, y], xr = xf - CAB + 0.09;
      const p = [pt(xr, yb), pt(xf - 0.18, yb), pt(xf + 0.02, y0 + 0.32), pt(xf + 0.02, y0 + 1.05), pt(xf - 0.42, y0 + 2.88)];
      sh.moveTo(p[0][0], p[0][1]); for (let k = 1; k < p.length; k++) sh.lineTo(p[k][0], p[k][1]);
      sh.quadraticCurveTo(s * (xf - 0.62), yt, s * (xf - 1.05), yt); sh.lineTo(s * xr, yt); sh.lineTo(p[0][0], p[0][1]);
      P.extrudar(sh, W - 0.16, 0, 0, 0, K.pintado(0xe2e5e8), { bisel: 0.08, curva: 8 });
      /* para-brisa inclinado sobre o segmento D→E do perfil: direção u = (Δx, Δy)/|D→E|, normal para fora n = (s·Δy, −s·Δx)/|D→E|;
         a casca extrudada fica 8 cm (bisel) para fora da linha do perfil → moldura a 10 cm e vidro a 12 cm da linha, girados φ = atan2(Δy, Δx) */
      const Dx = s * (xf + 0.02), Dy = y0 + 1.05, Ex = s * (xf - 0.42), Ey = y0 + 2.88, dx = Ex - Dx, dy = Ey - Dy, Ls = Math.hypot(dx, dy), phi = Math.atan2(dy, dx), nx = s * dy / Ls, ny = -s * dx / Ls, mx = (Dx + Ex) / 2, my = (Dy + Ey) / 2;
      P.caixa(Ls + 0.2, 0.03, W - 0.24, mx + nx * 0.1, my + ny * 0.1, 0, preto, { rz: phi });                    /* moldura preta */
      P.caixa(Ls - 0.12, 0.02, W - 0.5, mx + nx * 0.12, my + ny * 0.12, 0, K.vidro(0x1f2a36, 0.88), { rz: phi });   /* vidro */
      P.caixa(0.18, 0.025, 1.1, Ex - dx / Ls * 0.2 + nx * 0.135, Ey - dy / Ls * 0.2 + ny * 0.135, 0, K.emissor(0xffb020, 1.3), { rz: phi });   /* letreiro de destino (LED âmbar) */
      /* faixa esmeralda na frente, para-choque e engate */
      P.caixa(0.05, 0.16, W - 0.3, s * (xf + 0.11), y0 + 0.55, 0, esm);
      P.caixa(0.35, 0.22, 0.5, s * (xf + 0.12), y0 - 0.15, 0, K.metal(0x3f454c, 0.5));
      /* faróis de LED (2 por lado) e letreiro de destino âmbar no alto do para-brisa */
      [-1, 1].forEach((sz) => { P.caixa(0.05, 0.1, 0.34, s * (xf + 0.115), y0 + 0.86, sz * (W / 2 - 0.42), K.emissor(s > 0 ? 0xf8fbff : 0xff2020, 1.8)); P.caixa(0.05, 0.06, 0.18, s * (xf + 0.115), y0 + 0.72, sz * (W / 2 - 0.42), K.emissor(s > 0 ? 0xfff2c4 : 0xff2a2a, 1.2)); });
    };
    if (cabFrente) cab(1); if (cabTras) cab(-1);
    /* truques: entre-eixos 2,5 m, centros a ±0,35·L (15,05 m entre centros) */
    [-1, 1].forEach((s) => truque(P, K, s * L * 0.35, t.entreEixos));   /* [246ª] rodas apoiadas no trilho, abaixo do piso */
    /* teto: 2 condicionadores de ar e, nos carros ímpares (1º, 3º, 5º…), pantógrafo de braço único tocando o fio de contato a 5,60 m */
    const yTeto = y0 + H - 0.195;
    [-1, 1].forEach((s) => { P.caixa(2.6, 0.34, 1.9, s * L * 0.3, yTeto + 0.17, 0, K.pintado(0xcfd3d7), { r: 0.06 }); P.caixa(2.2, 0.02, 1.5, s * L * 0.3, yTeto + 0.345, 0, K.pintado(0x6b7280)); });
    if (t.cat && i % 2 === 0) {
      const yb = yTeto + 0.12, ar = K.metal(0x4b5563, 0.4), ap = K.metal(0x9aa0a6, 0.3);
      [-0.55, 0.55].forEach((dx) => [-0.35, 0.35].forEach((dz) => P.cil(0.05, 0.06, 0.12, dx, yTeto + 0.06, dz, K.pintado(0x7c2d12), { seg: 8 })));   /* isoladores */
      P.caixa(1.4, 0.08, 0.9, 0, yb, 0, ar);
      const joelho = [0.42, yb + 0.48, 0], cabeca = [-0.12, 5.56, 0];
      [-0.3, 0.3].forEach((dz) => P.tubo([[-0.62, yb + 0.05, dz], [joelho[0], joelho[1], dz * 0.4]], 0.035, ar, { seg: 6 }));
      P.tubo([joelho, cabeca], 0.025, ar, { seg: 6 });
      P.caixa(0.12, 0.04, 1.55, cabeca[0], 5.58, 0, ap); [-0.78, 0.78].forEach((dz) => P.caixa(0.12, 0.04, 0.2, cabeca[0], 5.55, dz * 1.05, ap, { rx: dz > 0 ? -0.5 : 0.5 }));
    }
    /* interior: piso (agora na carroceria), bancos longitudinais (esmeralda/cinza), balaústres, luz — [246ª] só no salão (xa…xb: antes
       os bancos, balaústres e a luz atravessavam a testa e entravam na cabine) e livres diante das portas */
    interiorCarro(P, K, xa, xb, W, ytC, y0, xs, 1.34, (s) => K.pintado(s > 0 ? 0x0f766e : 0x6b7280));
    /* portas plug: 4 por lado, folhas de 0,64 m rente à carroceria; 4 subgrupos [s × d]; [246ª] com janela de vidro de verdade */
    const folhas = [];
    [-1, 1].forEach((s) => [-1, 1].forEach((d) => { const f = P.sub(0, 0, 0, { parte: 'portas_' + s + '_' + d }, (Q) => { xs.forEach((x) => { folhaPorta(Q, x + d * 0.345, 0.68, y0 - 0.03, y0 + 2.12, s * (W / 2 + 0.025), 0.04, Q.K.pintado(0xc4cad0), Q.K.vidro(0x9fb8c8, 0.3)); Q.caixa(0.68, 0.1, 0.02, x + d * 0.345, y0 + 0.7, s * (W / 2 + 0.05), Q.K.pintado(0x00936b)); }); }); f.userData.plug = { s, d }; folhas.push(f); }));
    /* [213ª] sem a placa escura do vão: a carroceria agora tem os vãos abertos (ver carroceria()) */
    if (!K.wf) escadasTeto(P, K, L, W, H, y0);   /* [231ª] */
    const g = new T.Group(); P.finalizar(g); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; m.material = duplaFace(m.material); } }); g.userData.folhas = folhas; g.userData.parte = 'carro_trem'; g.userData.indice = i; return g;
  }
  function construirCarro(T, K, tipo, cabFrente, cabTras, i) {
    if (TIPOS_TREM[tipo].estilo === 'inox_metropolitano') return construirInoxMetropolitano(T, K, tipo, cabFrente, cabTras, i || 0);   /* [209ª] */
    const t = TIPOS_TREM[tipo], P = new OD.Pecas(T, K), L = t.Lc, W = t.W, H = t.H, y0 = PISO_CARRO;
    const lat = K.wf ? K.plastico() : new T.MeshStandardMaterial({ map: texCarro(T, tipo), metalness: 0.45, roughness: 0.35 });
    const nP = L > 15 ? 4 : 2, xs = []; for (let i = 0; i < nP; i++) xs.push(-L / 2 + L * (i + 0.5) / nP);
    const xa = -(L - 0.4) / 2, xb = (L - 0.4) / 2, ytC = y0 + H - 0.45, vidJ = K.vidro(0x9fb8c8, 0.3);   /* [246ª] vidro das janelas */
    carroceria(T, P, lat, xa, xb, y0 - 0.2, ytC, W, y0, xs, 1.32, 2.08, { vidro: vidJ, piso: K.pintado(0x4b5563), forro: K.pintado(0xe5e7eb), janMin: -(ESC_X(L) - 0.3), janMax: ESC_X(L) - 0.3 });   /* [213ª] laterais com vãos de porta reais; [246ª] + janelas de vidro */
    P.caixa(L - 0.6, 0.25, W - 0.3, 0, y0 + H - 0.32, 0, K.pintado(0xc9cdd2));   /* teto */
    equipamentos(P, K, L, W, 1.9);                                                /* saia / equipamentos sob o piso ([246ª] com vãos nos truques) */
    /* [246ª] cabine: para-choque 5 cm à frente da face da cabine e com a base 5 cm abaixo dela (antes a face frontal e a de baixo eram
       coplanares com as da cabine → z-fighting); para-brisa de vidro de verdade (translúcido) */
    const cab = (s) => { P.caixa(1.0, H - 0.6, W - 0.1, s * (L / 2 - 0.3), y0 + (H - 0.6) / 2, 0, K.pintado(0xe5e7eb)); P.caixa(0.05, 1.1, W - 0.5, s * (L / 2 + 0.2), y0 + 1.75, 0, K.vidro(0x1f2937, 0.85)); P.caixa(0.06, 0.18, 0.5, s * (L / 2 + 0.22), y0 + 0.5, s * 0.9, K.emissor(s > 0 ? 0xfff7d6 : 0xff2a2a, 1.4)); P.caixa(0.06, 0.18, 0.5, s * (L / 2 + 0.22), y0 + 0.5, -s * 0.9, K.emissor(s > 0 ? 0xfff7d6 : 0xff2a2a, 1.4)); P.caixa(0.1, 0.4, W - 0.4, s * (L / 2 + 0.2), y0 + 0.15, 0, K.pintado(TIPOS_TREM[tipo].cor === '#1d4ed8' ? 0x1d4ed8 : 0x7f1d1d)); };
    if (cabFrente) cab(1); if (cabTras) cab(-1);
    /* truques (bogies) com 4 rodas cada, a ±0,35·L — [246ª] rodas apoiadas no trilho, abaixo do piso */
    [-1, 1].forEach((s) => truque(P, K, s * L * 0.35, 1.9));
    if (TIPOS_TREM[tipo].cat && cabFrente) { const py = y0 + H; P.caixa(1.6, 0.1, 0.9, L * 0.25, py, 0, K.pintado(0x374151)); [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([dx, dz]) => P.cil(0.05, 0.06, 0.22, L * 0.25 + dx, py - 0.13, dz, K.pintado(0x7f1d1d), { seg: 8 })); P.tubo(   /* [378ª] isoladores: a base do pantógrafo estava 15 cm acima do teto */[[L * 0.25 - 0.6, py + 0.05, 0], [L * 0.25, py + 1.1, 0], [L * 0.25 + 0.5, py + 2.05, 0]], 0.03, K.metal(0x52525b), { seg: 5 }); P.caixa(0.15, 0.05, 1.5, L * 0.25 + 0.5, py + 2.1, 0, K.metal(0x9aa0a6)); }   /* pantógrafo encostando no fio a 5,6 m */
    /* interior: piso (agora na carroceria), bancos longitudinais, balaústres, luz — [246ª] só no salão (a cabine fechada ocupa os
       últimos 0,8 m) e livres diante das portas */
    interiorCarro(P, K, cabTras ? -(L / 2 - 0.8) : xa, cabFrente ? L / 2 - 0.8 : xb, W, ytC, y0, xs, 1.32, () => K.pintado(0x64748b));
    /* portas: 4 por lado (VLT 2), folhas duplas de 0,65 m; as folhas que abrem para −x de TODAS as portas numa malha, as de +x noutra.
       [246ª] folha de 0,65 m com 5 mm de folga no meio e 5 mm POR FORA da chapa (z = W/2 + 0,005…0,055: antes entrava 5 mm na lateral
       e tinha a face da borda coplanar com a do vão), com janela de vidro de verdade. [378ª] cobre 2 a 4 cm da borda do vão, como a vedação de um
       trem (em cima e nos lados dava para ver o céu) */
    const folhas = [-1, 1].map((d) => P.sub(0, 0, 0, { parte: 'portas_' + d }, (Q) => { xs.forEach((x) => [-1, 1].forEach((s) => folhaPorta(Q, x + d * 0.345, 0.68, y0 - 0.03, y0 + 2.12, s * (W / 2 + 0.03), 0.05, Q.K.metal(0xb6bcc3, 0.3), Q.K.vidro(0x9fb8c8, 0.3)))); }));
    /* [213ª] sem a placa escura do vão (era a "superfície preta"): os vãos da carroceria ficam abertos */
    if (!K.wf) escadasTeto(P, K, L, W, H, y0);   /* [231ª] */
    const g = new T.Group(); P.finalizar(g); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; m.material = duplaFace(m.material); } }); g.userData.folhas = folhas; g.userData.parte = 'carro_trem'; return g;
  }

  // ─────────────────────────── estação (build) ───────────────────────────
  /** [209ª] Nome da estação: o digitado; sem nome (ou genérico) → nome fictício fixo pelo id (ODTransporte.nomeEstacao). */
  const nomeEst = (o) => (window.ODTransporte && ODTransporte.nomeEstacao ? ODTransporte.nomeEstacao(o) : ((o.estacao && o.estacao.nome) || o.nome || 'Estação'));
  function estacao(P, c) {
    const { K, W, D, obj } = c, h = 1.15, nome = nomeEst(obj);   /* [209ª] sem nome → nome fictício fixo */
    /* [230ª] estação construída pela operadora: paredes de fundo; durante a obra (obra.fracao < 1) a plataforma, os pilares e as paredes sobem aos poucos */
    if (obj.obra) {
      const f = obj.obra.concluida ? 1 : cl(+obj.obra.fracao || 0, 0, 1), hp = h * Math.min(1, f / 0.3);
      if (hp > 0.02) P.caixa(W, hp, D, 0, hp / 2, 0, K.pintado(0xb8b2a8));
      const fw = cl((f - 0.3) / 0.7, 0, 1); if (fw > 0.01) { P.caixa(W, 3.4 * fw, 0.25, 0, h + 1.7 * fw, D / 2 - 0.12, K.pintado(0xd6d3d1)); [-1, 1].forEach((sg) => P.caixa(0.25, 3.4 * fw, D * 0.6, sg * (W / 2 - 0.12), h + 1.7 * fw, D * 0.2, K.pintado(0xd6d3d1))); }
      if (f < 1) { const nC = Math.max(2, Math.round(W / 10)); for (let i = 0; i < nC; i++) { const x = -W / 2 + 5 + i * (W - 10) / Math.max(1, nC - 1); if (fw > 0.01) P.cil(0.15, 0.15, 3.6 * fw, x, h + 1.8 * fw, D * 0.15, K.pintado(0x475569), { seg: 10 }); } return; }
    }
    if (!obj.obra) P.caixa(W, h, D, 0, h / 2, 0, K.pintado(0xb8b2a8));
    P.caixa(W, 0.02, 0.1, 0, h + 0.01, -D / 2 + 0.6, K.pintado(0xf2c230)); P.caixa(W, 0.02, 0.4, 0, h + 0.01, -D / 2 + 1.0, K.pintado(0xd6b740));   /* faixa amarela de segurança e piso tátil */
    P.caixa(W, 0.12, 0.15, 0, h - 0.06, -D / 2 + 0.07, K.pintado(0xe5e7eb));
    const nC = Math.max(2, Math.round(W / 10)); for (let i = 0; i < nC; i++) { const x = -W / 2 + 5 + i * (W - 10) / Math.max(1, nC - 1); P.cil(0.15, 0.15, 3.6, x, h + 1.8, D * 0.15, K.pintado(0x475569), { seg: 10 }); if (i % 2 === 0) { P.caixa(1.8, 0.06, 0.45, x + 2.5, h + 0.45, D * 0.15 + 0.6, K.madeira(0x8a5a33)); P.caixa(0.08, 0.45, 0.4, x + 1.7, h + 0.22, D * 0.15 + 0.6, K.pintado(0x374151)); P.caixa(0.08, 0.45, 0.4, x + 3.3, h + 0.22, D * 0.15 + 0.6, K.pintado(0x374151)); } }
    P.caixa(W - 2, 0.2, D + 0.6, 0, h + 3.7, 0, K.pintado(0x94a3b8), { rx: 0.04 });   /* cobertura */
    if (!K.wf && window.ODCidade && ODCidade.placa) [-W / 3, W / 3].forEach((x) => { P.caixa(4.5, 0.7, 0.06, x, h + 3.1, -D / 2 + 1.4, ODCidade.placa(c, 'est_' + nome, nome.toUpperCase(), '#0f172a', '#f8fafc', 512, 80)); P.cil(0.02, 0.02, 0.5, x - 2, h + 3.4, -D / 2 + 1.4, K.metal(0x6b7280), { seg: 4 }); P.cil(0.02, 0.02, 0.5, x + 2, h + 3.4, -D / 2 + 1.4, K.metal(0x6b7280), { seg: 4 }); });
    P.caixa(6, h, 3, W / 2 + 3, h / 2, D / 2 - 1.5, K.pintado(0xb8b2a8), { rz: 0.17 });   /* rampa de acesso */
    P.caixa(0.06, 1.0, 1.4, 0, h + 2.95, -D / 2 + 1.35, K.pintado(0x111827), { ry: Math.PI / 2 }); [-0.5, 0.5].forEach((x) => P.cil(0.02, 0.02, 0.35, x, h + 3.55, -D / 2 + 1.35, K.metal(0x6b7280), { seg: 6 }));   /* [378ª] hastes que seguram o painel na cobertura */
  }
  function depoisEstacao(g, c) {
    if (c.wf) return; const T = c.T, cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const tex = new T.CanvasTexture(cv);
    const m = new T.Mesh(new T.PlaneGeometry(1.36, 0.34), new T.MeshBasicMaterial({ map: tex })); m.position.set(0, 1.15 + 3.0, -c.D / 2 + 1.35 - 0.035); m.rotation.y = Math.PI; m.userData.parte = 'painel_led'; g.add(m);
    const m2 = m.clone(); m2.position.z = -c.D / 2 + 1.35 + 0.035; m2.rotation.y = 0; g.add(m2);
    _paineis.set(c.obj.id, { cv, tex, txt: '', g }); escreverPainel(c.obj.id, ['Aguardando trem', '']);
  }
  const _paineis = new Map();
  function escreverPainel(id, linhas) { const p = _paineis.get(id); if (!p) return; const txt = linhas.join('|'); if (txt === p.txt) return; p.txt = txt; const g = p.cv.getContext('2d'); g.fillStyle = '#050505'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fbbf24'; g.font = 'bold 20px monospace'; g.fillText(linhas[0] || '', 8, 26); g.fillStyle = '#f59e0b'; g.font = '16px monospace'; g.fillText(linhas[1] || '', 8, 52); p.tex.needsUpdate = true; }

  // ─────────────────────────── sinais de via ───────────────────────────
  function sinal(T, K) {
    const P = new OD.Pecas(T, K); P.cil(0.06, 0.06, 3.2, 0, 1.6, 0, K.pintado(0x374151), { seg: 8 }); P.caixa(0.32, 0.7, 0.22, 0, 3.4, 0, K.plastico(0x111111));
    const luzes = ['verm', 'verde'].map((n, i) => P.sub(0, 3.55 - i * 0.3, 0.12, { parte: 'sinal_' + n }, (Q) => Q.cil(0.09, 0.09, 0.03, 0, 0, 0, Q.K.emissor(n === 'verm' ? 0xff2a2a : 0x22e36a, 0.2), { rx: Math.PI / 2, seg: 12 })));
    const g = new T.Group(); P.finalizar(g); luzes.forEach((s) => s.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.userData = {}; } })); g.userData.luzes = luzes; return g;
  }
  const corSinal = (s, verm) => { s.userData.luzes.forEach((l, i) => l.traverse((m) => { if (m.isMesh) m.material.emissiveIntensity = (i === 0) === verm ? 2.6 : 0.08; })); };

  // ─────────────────────────── runtime ───────────────────────────
  const _vias = new Map();   /* id da ferrovia → runtime */
  function depoisVia(g, c) {
    const antigo = _vias.get(c.obj.id); if (antigo) descartar(antigo); if (c.wf) return; if (window.ODPredio && ODPredio.instalarDistanciaCidade) ODPredio.instalarDistanciaCidade(c.engine);
    const T = c.T, K = OD.kit(c.engine, false, 0), cfg = cfgTrem(c.obj), C = curvaDe(T, OD.modeloDe(c.obj), c.W, c.D, c.obj), tt = TIPOS_TREM[cfg.tipo];
    const R = { obj: c.obj, g, T, eng: c.engine, cfg, C, tt, trens: [], estacoes: [], sinais: [], tEst: 0, Ltrem: cfg.vagoes * (tt.Lc + 0.8) - 0.8, emObra: !obraDe(c.obj, C.L).ok };
    for (let k = 0; k < (R.emObra ? 0 : cfg.composicoes); k++) {
      const carros = []; for (let i = 0; i < cfg.vagoes; i++) { const car = construirCarro(T, K, cfg.tipo, i === 0, i === cfg.vagoes - 1, i); g.add(car); carros.push(car); }
      R.trens.push({ s: C.fechada ? (C.L * k / cfg.composicoes + R.Ltrem) % C.L : Math.min(C.L, R.Ltrem + 2), dir: 1, v: 0, fase: 'rodando', t: 0, portas: 0, carros, alvo: null, ultimaEst: null, id: k + 1 });
    }
    _vias.set(c.obj.id, R);
    if (window.ODTransporte && !R.emObra) try { ODTransporte.criar(R); } catch (e) { console.warn('[Ferrovia] transporte:', e); }   /* [209ª] blocos, áudio, VilaTrilhos, estado salvo dos trens */
    posicionar(R, 0); ganchoPiso();
  }
  function descartar(R) { if (window.ODTransporte) try { ODTransporte.descartar(R); } catch (e) { /* ignora */ } R.trens.forEach((t) => t.carros.forEach((car) => { if (car.parent) car.parent.remove(car); car.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); })); R.sinais.forEach((s) => { if (s.g.parent) s.g.parent.remove(s.g); s.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.isMesh && m.material && !(m.material.userData && m.material.userData.odCompartilhado)) m.material.dispose(); }); }); _vias.delete(R.obj.id); }
  const wrap = (R, s) => (R.C.fechada ? ((s % R.C.L) + R.C.L) % R.C.L : cl(s, 0, R.C.L));
  const ponto = (R, s) => R.C.curva.getPointAt(wrap(R, s) / R.C.L);
  /** [230ª] Pose dos carros: centro na corda entre os truques (agora em 3D: altura e arfagem pelo greide), inclinação nas curvas
   *  (superelevação ∝ v²/(g·R), até 4°) e um balanço leve com a velocidade — o trem "flui" como nos jogos de ação em trem
   *  (quem está dentro ou em cima é levado junto pela matriz do carro, então sente o mesmo balanço). */
  function posicionar(R, dt) {
    const L = R.tt.Lc, tempo = performance.now() / 1000;
    R.trens.forEach((tr) => tr.carros.forEach((car, i) => {
      const sc = tr.s - tr.dir * (i * (L + 0.8) + L / 2), pf = ponto(R, sc + 0.35 * L), pt = ponto(R, sc - 0.35 * L);   /* corda entre os truques */
      const hx = pf.x - pt.x, hz = pf.z - pt.z, hy = (pf.y || 0) - (pt.y || 0), hh = Math.hypot(hx, hz) || 1e-6;
      car.rotation.order = 'YZX';
      car.position.set((pf.x + pt.x) / 2, ((pf.y || 0) + (pt.y || 0)) / 2, (pf.z + pt.z) / 2); car.rotation.y = Math.atan2(-hz, hx); car.rotation.z = Math.atan2(hy, hh);
      /* curvatura na corda: ângulo entre as tangentes dos truques / distância */
      const tf = R.C.curva.getTangentAt(wrap(R, sc + 0.35 * L) / R.C.L), tt2 = R.C.curva.getTangentAt(wrap(R, sc - 0.35 * L) / R.C.L);
      const curv = (tt2.x * tf.z - tt2.z * tf.x) / Math.max(1, 0.7 * L), v = tr.v || 0;
      const alvoRoll = cl(-v * v * curv / 9.81 * 0.55, -0.07, 0.07) * tr.dir, ud = car.userData;
      ud.rolagemCarro = ud.rolagemCarro == null ? alvoRoll : ud.rolagemCarro + (alvoRoll - ud.rolagemCarro) * Math.min(1, (dt || 0.016) * 2.5);
      const bal = v > 0.5 ? Math.sin(tempo * (1.1 + v * 0.05) + i * 0.7) * 0.004 * Math.min(1, v / 15) : 0;
      car.rotation.x = ud.rolagemCarro + bal;
      const ab = tr.portas; car.userData.folhas.forEach((f, k) => {
        /* [246ª] curso 0,68 m (antes 0,62: a folha aberta ainda tapava 4 cm do vão de cada lado — obstáculo na porta) */
        const pl = f.userData.plug;   /* [209ª] porta plug: fase 1 (ab ≤ 0,25) sai 6 cm para fora; fase 2 desliza 0,68 m */
        if (pl) { const sai = Math.min(1, ab / 0.25), des = Math.max(0, (ab - 0.25) / 0.75); f.position.z = pl.s * 0.06 * sai; f.position.x = pl.d * 0.68 * des; }
        else f.position.x = (k ? 1 : -1) * 0.68 * ab;
      });
    }));
  }
  /** Mundo ↔ local do objeto (rotation.y = −ângulo). */
  const paraMundo = (o, x, z) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return [o.x + x * c - z * s, o.y + x * s + z * c]; };
  const paraLocal = (o, x, z) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = z - o.y; return [dx * c + dz * s, -dx * s + dz * c]; };
  /** Liga as estações (a até 10 m da via) ao ponto s mais próximo e cria um sinal antes de cada uma. */
  function ligarEstacoes(R) {
    const map = (window.View3D && View3D._map) || null; if (!map) return; const amos = amostras(R.T, R.C, 2), est = [];
    (map.objects || []).filter((o) => o.tipo === 'estacao-ferroviaria').forEach((o) => {
      const [lx, lz] = paraLocal(R.obj, o.x, o.y); let best = -1, bd = 1e9; amos.forEach((a, i) => { const d = Math.hypot(a.p.x - lx, a.p.z - lz); if (d < bd) { bd = d; best = i; } });
      if (bd <= 10 + (+o.profundidade || 6) / 2) est.push({ obj: o, s: best / (amos.length - 1) * R.C.L, nome: nomeEst(o), Lp: +o.largura || 90 });
    });
    est.sort((a, b) => a.s - b.s);
    const sig = est.map((e) => e.obj.id + '@' + e.s.toFixed(1)).join(','); if (sig === R.sigEst) return; R.sigEst = sig; R.estacoes = est;
    R.sinais.forEach((s) => { if (s.g.parent) s.g.parent.remove(s.g); }); R.sinais = [];
    const K = OD.kit(R.eng, false, 0);
    if (window.ODTransporte) return;   /* [209ª] sinalização em bloco na via inteira (od-transporte.js) substitui os sinais só antes das estações */
    est.forEach((e) => { const s0 = wrap(R, e.s - e.Lp / 2 - 60), p = ponto(R, s0), t = R.C.curva.getTangentAt(wrap(R, s0) / R.C.L), n = { x: -t.z, z: t.x }, g = sinal(R.T, K); g.position.set(p.x - n.x * 2.4, 0, p.z - n.z * 2.4); g.rotation.y = Math.atan2(-t.z, t.x) - Math.PI / 2; R.g.add(g); R.sinais.push({ g, s0, s1: wrap(R, e.s + e.Lp / 2), est: e, verm: false }); });
  }
  const noTrecho = (R, s, a, b) => { if (!R.C.fechada || a <= b) return s >= a && s <= b; return s >= a || s <= b; };
  function ocupa(R, tr, a, b) { for (let d = 0; d <= R.Ltrem; d += 5) if (noTrecho(R, wrap(R, tr.s - tr.dir * d), a, b)) return true; return false; }
  /** Distância (no sentido da marcha) de s até o alvo. */
  function adiante(R, tr, s, alvo) { let d = (alvo - s) * tr.dir; if (R.C.fechada) d = ((d % R.C.L) + R.C.L) % R.C.L; return d; }
  function proximaEstacao(R, tr) { let melhor = null, bd = 1e9; R.estacoes.forEach((e) => { const parar = wrap(R, e.s + tr.dir * R.Ltrem / 2), d = adiante(R, tr, tr.s, parar); if (d > 0 && d < bd && e !== tr.ultimaEst) { bd = d; melhor = { e, parar, d }; } }); return melhor; }
  function anunciar(R, tr, e) {
    if (!R.cfg.anuncios) return; const prox = (() => { const i = R.estacoes.indexOf(e); return R.estacoes.length > 1 ? R.estacoes[(i + tr.dir + R.estacoes.length) % R.estacoes.length] : null; })();
    const nm = (n) => (/^esta[çc][ãa]o\b/i.test(n) ? n : 'Estação ' + n), txt = 'Atenção, passageiros. ' + nm(e.nome) + '.' + (prox && prox !== e ? ' Próxima parada: ' + nm(prox.nome) + '.' : '') + ' Cuidado com o vão entre o trem e a plataforma.';
    legenda('📢 ' + txt); tocarChime(R, e);
    try { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 0.95; const vz = speechSynthesis.getVoices().find((v) => /pt[-_]BR/i.test(v.lang)); if (vz) u.voice = vz; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (er) { /* sem voz */ }
    R.ultimoAnuncio = txt;
  }
  function tocarChime(R, e) {
    if (R && e && window.ODTransporte && ODTransporte.chime(R, e)) return;   /* [209ª] chime posicional (THREE.PositionalAudio) na plataforma */
    try { const A = window.AudioFX, ctx = (A && A._ctx) || (tocarChime._ctx = tocarChime._ctx || new (window.AudioContext || window.webkitAudioContext)()); if (!ctx || ctx.state === 'suspended') { if (ctx && ctx.resume) ctx.resume(); }
      [659.3, 523.3, 784.0].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + i * 0.42; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9); o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 1); });
    } catch (er) { /* sem áudio */ }
  }
  let _leg = null, _legAte = 0;
  function legenda(txt) { if (!_leg) { _leg = document.createElement('div'); _leg.id = 'od-trem-legenda'; _leg.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:9000;background:rgba(15,23,42,.86);color:#fde68a;font:13px system-ui,Arial;padding:6px 12px;border-radius:8px;pointer-events:none;max-width:80vw;text-align:center'; document.body.appendChild(_leg); } _leg.textContent = txt; _leg.style.display = 'block'; _legAte = performance.now() + 7000; }

  function quadroFerrovias(dt, view, eng) {
    if (_leg && _legAte && performance.now() > _legAte) { _leg.style.display = 'none'; _legAte = 0; }
    if (!_vias.size || !eng) return; dt = Math.min(dt || 0.016, 0.1);
    const cam = eng.camera3, cp = cam ? cam.getWorldPosition(new eng.THREE.Vector3()) : null;
    _vias.forEach((R) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { descartar(R); return; }
      R.tEst -= dt; if (R.tEst <= 0) { R.tEst = 2; ligarEstacoes(R); }
      const [cx, cz] = cp ? paraLocal(R.obj, cp.x, cp.z) : [0, 0], W = +R.obj.largura || 300, D = +R.obj.profundidade || 120;
      const distCam = Math.hypot(Math.max(0, Math.abs(cx) - W / 2), Math.max(0, Math.abs(cz) - D / 2)); R.hibernando = distCam > 700; if (R.hibernando) return;   /* congelada */
      const vmax = R.cfg.vmax / 3.6, a = 0.9, b = 0.9;
      const carona = acharCarona(R, view);   /* [207ª] você dentro de um carro: anda junto com ele */
      if (window.ODTransporte) ODTransporte.preQuadro(R, dt);   /* [209ª] ocupação dos blocos */
      const tPortas = R.tt.estilo === 'inox_metropolitano' ? 2.4 : 1.6;   /* [209ª] porta plug: sai e desliza (mais lenta) */
      R.trens.forEach((tr) => {
        const vAnt = tr.v;
        if (tr.fase === 'rodando') {
          const pe = proximaEstacao(R, tr); let lim = vmax, dAlvo = 1e9;
          if (pe) dAlvo = pe.d;
          /* sinal vermelho à frente (bloco ocupado por OUTRO trem): parar 8 m antes */
          R.sinais.forEach((sg) => { const outro = R.trens.some((o) => o !== tr && ocupa(R, o, sg.s0, sg.s1)); if (!outro) return; const d = adiante(R, tr, tr.s, sg.s0) - 8; if (d > -2 && d < dAlvo) { dAlvo = Math.max(0, d); pe && (pe.porSinal = true); tr.porSinal = true; } });
          /* [209ª] sinalização em bloco na via inteira: bloco à frente ocupado/interditado → parar 8 m antes (curva v = √(2·b·d)) */
          if (window.ODTransporte) { const dB = ODTransporte.limite(R, tr); if (dB != null && dB < dAlvo) { dAlvo = dB; tr.porSinal = true; } }
          /* [230ª] operadora ferroviária: linha parada → para na próxima estação e fica nela */
          const op = window.ODOperadora && ODOperadora.estadoLinha ? ODOperadora.estadoLinha(R) : 'normal';
          if (op === 'parada' && pe) { dAlvo = Math.min(dAlvo, pe.d); }
          else if (op === 'parada') lim = Math.max(0, tr.v - b * dt);   /* sem estação à frente: freia (desaceleração de serviço) e para onde estiver */
          /* [230ª] curvas do traçado livre: v ≤ √(a·R) com aceleração lateral de 1,0 m/s² (olhando 120 m à frente) */
          if (R.C.A && window.Tracado) { for (let k = 0; k <= 120; k += 20) { const q = Tracado.noS(R.C.A, wrap(R, tr.s + tr.dir * k)); lim = Math.min(lim, Math.sqrt(1.0 * Math.max(30, q.R)) + k * 0.06); } }
          if (dAlvo < 1e8) lim = Math.min(lim, Math.sqrt(2 * b * Math.max(0, dAlvo)));
          /* [230ª] arranque suave (jerk limitado 0,8 m/s³): a aceleração cresce aos poucos, sem tranco */
          const alvoA = tr.v < lim - 0.3 ? a : 0; tr.aCur = tr.aCur == null ? 0 : tr.aCur + cl(alvoA - tr.aCur, -0.8 * dt, 0.8 * dt);
          const v0Em = tr.v; tr.v = tr.v < lim ? Math.min(lim, tr.v + Math.max(tr.aCur, 0.04) * dt) : lim;   /* acima da curva de frenagem v = √(2·b·d): segue a curva (desaceleração constante b) */
          /* [205ª] carro sobre a via (passagem de nível): frenagem de emergência 1,3 m/s² — pode não dar tempo de parar */
          const dOb = window.ODPassagem && ODPassagem.obstaculoTrem ? ODPassagem.obstaculoTrem(R, tr) : null;
          if (dOb != null) { const vOb = Math.sqrt(2 * 1.3 * Math.max(0, dOb)); if (tr.v > vOb) tr.v = Math.max(vOb, Math.min(tr.v, v0Em - 1.3 * dt), 0); tr.emergencia = true; } else tr.emergencia = false;
          const ds = Math.min(tr.v * dt, Math.max(0, dAlvo)); tr.s = wrap(R, tr.s + tr.dir * ds); tr.dist = (tr.dist || 0) + ds;   /* [209ª] distância acumulada (juntas dos trilhos) */
          if (!R.C.fechada && (tr.s >= R.C.L - 0.01 || tr.s <= 0.01) && !pe) { tr.dir = -tr.dir; tr.s = wrap(R, tr.s + tr.dir * (R.Ltrem)); }
          if (pe && !tr.porSinal && pe.d - ds < 0.3) { tr.v = 0; tr.fase = 'abrindo'; tr.t = 0; tr.est = pe.e; if (distCamEst(R, pe.e, cp) < 150) anunciar(R, tr, pe.e); }
          tr.porSinal = false;
        } else if (tr.fase === 'abrindo') { tr.portas = Math.min(1, tr.portas + dt / tPortas); if (tr.portas >= 1) { tr.fase = 'embarque'; tr.t = 0; } }
        else if (tr.fase === 'embarque') { tr.t += dt; if (tr.t >= R.cfg.parada && !(window.ODOperadora && ODOperadora.estadoLinha && ODOperadora.estadoLinha(R) === 'parada')) { tr.fase = 'fechando'; if (distCamEst(R, tr.est, cp) < 150) tocarChime(R, tr.est); } }
        else if (tr.fase === 'fechando') { tr.portas = Math.max(0, tr.portas - dt / tPortas); if (tr.portas <= 0) { tr.fase = 'rodando'; tr.ultimaEst = tr.est;
          if (!R.C.fechada) { const ultimo = tr.dir > 0 ? R.estacoes[R.estacoes.length - 1] : R.estacoes[0]; if (tr.est === ultimo) { tr.dir = -tr.dir; tr.s = wrap(R, tr.s + tr.dir * R.Ltrem); } } } }
        tr.acc = (tr.v - vAnt) / Math.max(dt, 1e-3);   /* [209ª] aceleração (som do inversor ∝ |a|) */
        if (tr.fase === 'rodando' && tr.ultimaEst && R.C.fechada && R.estacoes.length === 1 && (() => { const d = adiante(R, tr, tr.s, wrap(R, tr.ultimaEst.s + tr.dir * R.Ltrem / 2)); return d > 1 && d < R.C.L * 0.5; })()) tr.ultimaEst = null;   /* via com 1 estação: libera depois de meia volta */
      });
      posicionar(R, dt);
      if (window.ODTransporte && !R.emObra) try { ODTransporte.quadro(R, dt, cp, view, eng); } catch (e) { if (!R._avisouT) { R._avisouT = true; console.warn('[Ferrovia] transporte:', e); } }   /* [209ª] sinais de bloco, áudio, desgaste, robô VilaTrilhos */
      R.sinais.forEach((sg) => { const v = R.trens.some((o) => ocupa(R, o, sg.s0, sg.s1)); if (v !== sg.verm) { sg.verm = v; corSinal(sg.g, v); } else if (sg._ini !== true) { sg._ini = true; corSinal(sg.g, v); } });
      /* painéis de LED: próximo trem pelo relógio do cenário */
      R.estacoes.forEach((e) => {
        let eta = 1e9, parado = false; R.trens.forEach((tr) => { if (tr.est === e && tr.fase !== 'rodando') { parado = true; return; } const d = adiante(R, tr, tr.s, wrap(R, e.s + tr.dir * R.Ltrem / 2)); const t = d / Math.max(4, vmax * 0.75) + (R.estacoes.length > 1 ? R.cfg.parada * Math.floor(d / (R.C.L / R.estacoes.length + 1)) : 0); if (t < eta) eta = t; });
        const h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : null, hh = h == null ? '' : (() => { const x = (h + eta / 3600) % 24, H = Math.floor(x), M = Math.floor((x - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); })();
        escreverPainel(e.obj.id, parado ? [e.nome.slice(0, 18), 'TREM NA PLATAFORMA'] : [e.nome.slice(0, 18), 'PRÓXIMO ' + hh + ' (' + Math.max(0, Math.round(eta / 60)) + ' min)']);
      });
      /* [207ª] passageiro: a posição (no referencial do carro) e o rumo acompanham o carro onde você está; dá para andar dentro */
      if (carona && view && view._camera) { const { car, l, rot } = carona; car.updateMatrixWorld(true); const w = car.localToWorld(l.clone()); view._camera.x = w.x; view._camera.z = w.z; view._camera.yaw -= car.rotation.y - rot;
        /* [230ª] em pé no piso ou no teto: a altura acompanha o carro (rampas, viadutos, balanço) sem pular — gravidade zerada no quadro */
        if (view._grounded !== false || carona.teto) { view._camera.y = w.y; if (view._vel) view._vel.y = 0; } }
      R.abordo = !!carona; R.carona = carona ? carona.car : null;
      escalada(R, view, dt);   /* [231ª] subir/descer pelas escadas do teto */
    });
  }
  /* ─────────── [231ª] subir no trem pelas escadas laterais ───────────
     Estado único (só há um jogador): _esc = { R, car, e (escada), hy (altura dos pés sobre a base do carro) }.
     • No chão/plataforma, encostado numa escada (até 0,9 m da lateral, ±0,45 m do eixo da escada), W/↑ começa a subir (1,6 m/s).
     • Subindo: a posição fica presa na escada (anda junto com o trem); W sobe, S/↓ desce, nada = fica parado; Espaço solta (cai).
     • Chegou ao teto segurando W: passa para cima do carro (0,6 m para dentro) — daí o piso do teto e a carona no teto já existentes.
     • No teto, na borda da escada, S/↓ começa a descer; ao chegar ao chão/plataforma a escada solta.
     O piso (pisoFerrovia) devolve hy enquanto a escalada está ativa, para a gravidade do View3D não puxar para baixo. */
  let _esc = null;
  const tecla = (v, ...cs) => !!(v && v._keys && cs.some((c) => v._keys[c]));
  function escadaPerto(R, car, x, z, folga) {
    const l = carLocal(R, car, x, z), W = R.tt.W;
    for (const e of escadasDe(R.tt.Lc)) if (Math.abs(l.x - e.lx) < 0.45 + (folga || 0) && l.z * e.sz > W / 2 - 0.9 && l.z * e.sz < W / 2 + 0.9) return e;
    return null;
  }
  function chaoSobEscada(R, car, e) {
    const [wx, wz] = carMundo(R, car, e.lx, e.sz * (R.tt.W / 2 + 0.45)), M = window.Mapping, m = window.View3D && View3D._map;
    let y = 0; try { _semEscada = true; y = M && m ? M.alturaDoPiso(m, wx, wz, { limite: (R.g.position.y || 0) + (car.position.y || 0) + 1.3 }) : 0; } catch (er) { y = 0; } finally { _semEscada = false; }
    return (Number.isFinite(y) ? y : 0) - (R.g.position.y || 0) - (car.position.y || 0);
  }
  let _semEscada = false;
  function escalada(R, view, dt) {
    const cam = view && view._camera; if (!cam || view._carroControlado || view._gravityEnabled === false) { if (_esc && _esc.R === R) _esc = null; return; }
    const eye = view.EYE_HEIGHT || 1.65, base = (R.g.position.y || 0), topo = tetoCarro(R), sobe = tecla(view, 'KeyW', 'ArrowUp'), desce = tecla(view, 'KeyS', 'ArrowDown');
    if (_esc && _esc.R !== R) return;
    if (!_esc) {
      for (const tr of R.trens) for (const car of tr.carros) {
        const e = escadaPerto(R, car, cam.x, cam.z); if (!e) continue;
        const hy = cam.y - eye - base - (car.position.y || 0);
        if (sobe && hy < topo - 0.3 && hy > -1.5) { _esc = { R, car, e, hy }; legenda('🪜 Escada do trem — W sobe · S desce · Espaço solta'); break; }
        if (desce && hy > topo - 0.4 && hy < topo + 0.6) { _esc = { R, car, e, hy: topo }; legenda('🪜 Descendo pela escada — S desce · W sobe · Espaço solta'); break; }
      }
      if (!_esc) return;
    }
    const E = _esc, car = E.car, W = R.tt.W, fundo = chaoSobEscada(R, car, E.e);
    if (tecla(view, 'Space')) { _esc = null; return; }
    E.hy = cl(E.hy + ((sobe ? 1.6 : 0) - (desce ? 1.6 : 0)) * dt, fundo, topo);
    car.updateMatrixWorld(true);
    if (E.hy >= topo - 1e-3 && sobe) {   /* passa para o teto */
      const [wx, wz] = carMundo(R, car, E.e.lx, E.e.sz * (W / 2 - 0.6)); cam.x = wx; cam.z = wz; cam.y = base + (car.position.y || 0) + topo + eye; if (view._vel) view._vel.y = 0; view._grounded = true; _esc = null; return;
    }
    if (E.hy <= fundo + 1e-3 && desce) { _esc = null; return; }   /* chegou embaixo */
    const [wx, wz] = carMundo(R, car, E.e.lx, E.e.sz * (W / 2 + 0.45)); cam.x = wx; cam.z = wz; cam.y = base + (car.position.y || 0) + E.hy + eye; if (view._vel) view._vel.y = 0; view._grounded = true;
  }
  /** [207ª] Carro (de trem) onde a câmera está, com a posição local dela; null se não estiver dentro de nenhum. */
  function acharCarona(R, view) {
    const cam = view && view._camera; if (!cam || view._carroControlado || (_esc && _esc.R === R)) return null; const eye = view.EYE_HEIGHT || 1.65;
    for (const tr of R.trens) for (const car of tr.carros) {
      const lc = carLocal(R, car, cam.x, cam.z), fy = cam.y - eye - (R.g.position.y || 0) - (car.position.y || 0), topo = tetoCarro(R);
      const dentro = Math.abs(lc.x) < R.tt.Lc / 2 + 0.4 && Math.abs(lc.z) < R.tt.W / 2 - 0.05 && fy > PISO_CARRO - 0.45 && fy < PISO_CARRO + 1.2;
      const noTeto = Math.abs(lc.x) < R.tt.Lc / 2 && Math.abs(lc.z) < R.tt.W / 2 + 0.1 && fy > topo - 0.45 && fy < topo + 2.5;   /* [211ª] em cima do carro: vai junto */
      if (dentro || noTeto) { car.updateMatrixWorld(true); return { car, tr, l: car.worldToLocal(new R.T.Vector3(cam.x, cam.y, cam.z)), rot: car.rotation.y, teto: noTeto }; }
    }
    return null;
  }
  /** Ponto do mundo (x, z) no referencial do carro (x = comprimento, z = largura). */
  function carLocal(R, car, x, z) { const [lx, lz] = paraLocal(R.obj, x, z), dx = lx - car.position.x, dz = lz - car.position.z, h = -car.rotation.y, c = Math.cos(h), s = Math.sin(h); return { x: dx * c + dz * s, z: -dx * s + dz * c }; }
  function carMundo(R, car, x, z) { const h = -car.rotation.y, c = Math.cos(h), s = Math.sin(h), lx = car.position.x + x * c - z * s, lz = car.position.z + x * s + z * c; return paraMundo(R.obj, lx, lz); }
  /** [207ª] Paredes do carro para quem anda dentro (ou na plataforma): laterais com os vãos das portas (abertas), testas com a
   *  passagem entre carros (sanfona) — a cabine do maquinista é fechada. */
  function colisaoTrens(x, z, feetY, raio) {
    let px = x, pz = z;
    _vias.forEach((R) => {
      if (R.hibernando) return; const fy0 = feetY - (R.g.position.y || 0);
      const L = R.tt.Lc, W = R.tt.W, nP = L > 15 ? 4 : 2, xs = []; for (let i = 0; i < nP; i++) xs.push(-L / 2 + L * (i + 0.5) / nP);
      R.trens.forEach((tr) => tr.carros.forEach((car, i) => {
        const l = carLocal(R, car, px, pz); if (Math.abs(l.x) > L / 2 + 2 || Math.abs(l.z) > W / 2 + 2) return; const fy = fy0 - (car.position.y || 0); if (fy < PISO_CARRO - 0.5 || fy > PISO_CARRO + 1.2) return;
        const aberto = tr.portas > 0.6 && tr.fase !== 'rodando', segs = [], zl = W / 2 - 0.12;
        [-1, 1].forEach((sz) => { let a = -L / 2 + 0.3; (aberto ? xs : []).forEach((xd) => { segs.push([a, sz * zl, xd - 0.68, sz * zl]); a = xd + 0.68; }); segs.push([a, sz * zl, L / 2 - 0.3, sz * zl]); });
        /* [246ª] a parede da cabine fica na testa do salão (inox: L/2 − 1,9 m; demais: caixa da cabine a L/2 − 0,8 m) — antes ficava a
           L/2 − 0,3 m e dava para entrar DENTRO da casca maciça da cabine */
        const xCab = R.tt.estilo === 'inox_metropolitano' ? L / 2 - 1.96 : L / 2 - 0.8;
        [[1, i === 0], [-1, i === tr.carros.length - 1]].forEach(([sx, cab]) => { const xe = sx * (cab ? xCab : L / 2 - 0.3); if (cab) segs.push([xe, -zl, xe, zl]); else { segs.push([xe, -zl, xe, -0.6]); segs.push([xe, 0.6, xe, zl]); } });
        let q = { x: l.x, z: l.z }, mexeu = false;
        segs.forEach(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = cl(((q.x - ax) * dx + (q.z - az) * dz) / l2, 0, 1), ex = q.x - ax - t * dx, ez = q.z - az - t * dz, d = Math.hypot(ex, ez), r = raio + 0.05; if (d < r && d > 1e-6) { q.x += ex / d * (r - d); q.z += ez / d * (r - d); mexeu = true; } });
        if (mexeu) { const [wx, wz] = carMundo(R, car, q.x, q.z); px = wx; pz = wz; }
      }));
    });
    return { x: px, z: pz };
  }
  const distCamEst = (R, e, cp) => { if (!cp || !e) return 1e9; return Math.hypot(cp.x - e.obj.x, cp.z - e.obj.y); };
  /* [207ª] piso dos carros (com a passagem entre eles), da plataforma das estações e da rampa de acesso (Mapping.alturaDoPiso);
   *  e as paredes dos carros na colisão de quem anda (View3D._resolveCollision) */
  /** [211ª] Altura do teto do carro (topo da cobertura, onde se pode ficar de pé). */
  const tetoCarro = (R) => PISO_CARRO + R.tt.H - 0.195;
  /** [211ª] x (no referencial do carro) está no vão de uma porta? */
  const naPorta = (R, lx) => { const L = R.tt.Lc, nP = L > 15 ? 4 : 2; for (let i = 0; i < nP; i++) if (Math.abs(lx - (-L / 2 + L * (i + 0.5) / nP)) < 0.62) return true; return false; };
  function pisoFerrovia(x, z, lim) {
    let y = null;
    if (_esc && !_semEscada && !_esc.R.hibernando) { const R = _esc.R, car = _esc.car, [wx, wz] = carMundo(R, car, _esc.e.lx, _esc.e.sz * (R.tt.W / 2 + 0.45)); if (Math.hypot(x - wx, z - wz) < 1.0) return (R.g.position.y || 0) + (car.position.y || 0) + _esc.hy; }   /* [231ª] na escada */
    _vias.forEach((R) => { if (R.hibernando || y != null) return; const L = R.tt.Lc, W = R.tt.W, base = R.g.position.y || 0; R.trens.forEach((tr) => tr.carros.forEach((car) => {
      if (y != null) return; const l = carLocal(R, car, x, z);
      if (Math.abs(l.x) < L / 2 + 0.45 && Math.abs(l.z) < W / 2 - 0.05) {
        /* [211ª] quem está à altura do teto (limite de alcance ≥ teto) pisa no TETO — dá para ficar em cima do trem e ir junto */
        const bc = base + (car.position.y || 0) + Math.sin(car.rotation.z || 0) * l.x;   /* [230ª] carro no greide (altura + arfagem) */
        y = bc + (lim != null && lim >= bc + tetoCarro(R) - 0.05 && Math.abs(l.x) < L / 2 - 0.15 ? tetoCarro(R) : PISO_CARRO); return;
      }
      /* [211ª] SOLEIRA: com as portas abertas na estação, o piso do carro continua para fora do vão da porta até 2,5 m (cobre o vão
         entre o trem e a plataforma — antes quem saía da plataforma caía nesse vão, no chão, e passava por baixo do carro) */
      if (tr.portas > 0.3 && tr.fase !== 'rodando' && Math.abs(l.z) < W / 2 + 2.5 && Math.abs(l.z) >= W / 2 - 0.05 && naPorta(R, l.x) && (lim == null || lim >= base + (car.position.y || 0) + PISO_CARRO - 0.05)) y = base + (car.position.y || 0) + PISO_CARRO;
    })); });
    if (y != null) return y; const m = window.View3D && View3D._map;
    for (const o of m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'estacao-ferroviaria') : (m.objects || [])) : []) {
      if (o.tipo !== 'estacao-ferroviaria') continue; const W = +o.largura || 130, D = +o.profundidade || 6, [lx, lz] = paraLocal(o, x, z), h = 1.15, e = +o.elevacao || 0;
      if (Math.abs(lx) <= W / 2 && Math.abs(lz) <= D / 2) return e + h;
      if (lx > W / 2 && lx < W / 2 + 6 && lz > D / 2 - 3 && lz < D / 2) return e + h * (1 - (lx - W / 2) / 6);   /* rampa de acesso */
    }
    return null;
  }
  function ganchoPiso() {
    const M = window.Mapping; if (M && M.alturaDoPiso && !M._odTremPiso) { M._odTremPiso = true; const orig = M.alturaDoPiso;
      M.alturaDoPiso = function (map, x, z, opc) {
        /* [211ª] a caixa da via (4,8 m de altura) e a da plataforma (cobertura a 5,1 m) não são piso: quem pisa nelas é o pisoFerrovia (teto dos carros, soleira, plataforma) */
        const o2 = Object.assign({}, opc || {}, { ignorarTipos: ((opc && opc.ignorarTipos) || []).concat(['ferrovia', 'estacao-ferroviaria']) });
        const r = orig.call(this, map, x, z, o2); if (!_vias.size && !(map && (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'estacao-ferroviaria') : (map.objects || [])).some((q) => q.tipo === 'estacao-ferroviaria'))) return r; const lim = opc && opc.limite; const y = pisoFerrovia(x, z, lim); if (y == null) return r; return lim == null || y <= lim + 0.05 ? Math.max(r, y) : r; }; }
    const V = window.View3D; if (V && typeof V._resolveCollision === 'function' && !V._odTremCol) { V._odTremCol = true; const o2 = V._resolveCollision;
      V._resolveCollision = function (nx, nz, feetY) { const r = o2.apply(this, arguments); if (!_vias.size || !r) return r; try { const q = colisaoTrens(r.x, r.z, feetY == null ? 0 : feetY, this.PLAYER_RADIUS || 0.32); r.x = q.x; r.z = q.z; } catch (e) { /* ignora */ } return r; }; }
  }
  function embarcar(R, sim) {
    const v = window.View3D; ganchoPiso();
    if (!sim && v && v._camera && R.carona) { const [wx, wz] = carMundo(R, R.carona, 0, R.tt.W / 2 + 2.5); v._camera.x = wx; v._camera.z = wz; v._camera.y = (R.g.position.y || 0) + (v.EYE_HEIGHT || 1.65); R.abordo = false; return; }   /* desembarcar: ao lado do carro */
    R.abordo = !!sim;
    if (sim && v && v._camera) { const tr = R.trens[0], car = tr.carros[0], p = new R.T.Vector3(R.tt.Lc / 2 - 3.2, 0, 0.4); car.localToWorld(p); const q = new R.T.Vector3(R.tt.Lc / 2, 0, 0.4); car.localToWorld(q); v._camera.x = p.x; v._camera.z = p.z; v._camera.y = (R.g.position.y || 0) + (car.position.y || 0) + PISO_CARRO + (v.EYE_HEIGHT || 1.65); v._camera.yaw = Math.atan2(-(q.x - p.x), q.z - p.z); v._camera.pitch = 0; if (v._vel) v._vel.y = 0; v._grounded = true; }
  }

  // ─────────────────────────── painel ───────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function painelVia(obj) {
    const t = cfgTrem(obj), R = _vias.get(obj.id), ops = Object.keys(TIPOS_TREM).map((k) => '<option value="' + k + '"' + (k === t.tipo ? ' selected' : '') + '>' + TIPOS_TREM[k].rotulo + '</option>').join('');
    const st = R ? R.trens.map((tr) => '🚆 ' + tr.id + ': ' + ({ rodando: Math.round(tr.v * 3.6) + ' km/h', abrindo: 'abrindo portas', embarque: 'embarque em ' + (tr.est && tr.est.nome), fechando: 'fechando portas' }[tr.fase] || tr.fase)).join(' · ') + '<br>Estações ligadas: ' + (R.estacoes.map((e) => esc(e.nome)).join(', ') || 'nenhuma (ponha uma Estação ferroviária a até 10 m da via)') + ' · via de ' + Math.round(R.C.L) + ' m' + (R.hibernando ? ' · hibernando (câmera longe)' : '') : 'Abra o 3D para ver os trens.';
    const inp = (id, rot, v, ex) => '<label class="map-panel-field"><span>' + rot + '</span><input id="' + id + '" type="number" value="' + v + '" ' + (ex || '') + '></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚆 Trens</div><label class="map-panel-field"><span>Composição</span><select id="obj-fer-tipo">' + ops + '</select></label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + inp('obj-fer-vag', 'Carros', t.vagoes, 'min="1" max="10"') + inp('obj-fer-comp', 'Composições na via', t.composicoes, 'min="1" max="3"') + inp('obj-fer-vmax', 'Velocidade máx. (km/h)', t.vmax, 'min="10" max="160"') + inp('obj-fer-par', 'Parada na estação (s)', t.parada, 'min="5" max="120"') + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-fer-anu"' + (t.anuncios ? ' checked' : '') + ' style="width:auto"> <span>Anúncios nas estações (sinal sonoro + voz)</span></label>'
      + '<div style="display:flex;gap:4px"><button type="button" class="btn btn-primary btn-sm" id="obj-fer-ok">Aplicar</button><button type="button" class="btn btn-sm" id="obj-fer-bordo">' + (R && R.abordo ? 'Desembarcar' : 'Embarcar (câmera no trem 1)') + '</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">' + st + '</div></div>'
      + (window.ODTransporte && ODTransporte.painel ? ODTransporte.painel(obj, R) : '')   /* [209ª] VilaTrilhos Engenharia */
      + (OD.modeloDe(obj) === 'livre' && window.Tracado ? Tracado.painelHtml(obj) : '');   /* [230ª] traçado livre */
  }
  function wireVia(panel, obj, ctx, salvarCampo) {
    const q = (s) => panel.querySelector(s), ok = q('#obj-fer-ok'); if (ok) ok.addEventListener('click', () => salvarCampo({ trem: Object.assign({}, obj.trem || {}, { tipo: q('#obj-fer-tipo').value, vagoes: +q('#obj-fer-vag').value, composicoes: +q('#obj-fer-comp').value, vmax: +q('#obj-fer-vmax').value, parada: +q('#obj-fer-par').value, anuncios: q('#obj-fer-anu').checked }) }));
    const bb = q('#obj-fer-bordo'); if (bb) bb.addEventListener('click', () => { const R = _vias.get(obj.id); if (!R) return; embarcar(R, !R.abordo); bb.textContent = R.abordo ? 'Desembarcar' : 'Embarcar (câmera no trem 1)'; });
    if (window.ODTransporte && ODTransporte.wire) ODTransporte.wire(panel, obj, () => _vias.get(obj.id));   /* [209ª] */
    if (OD.modeloDe(obj) === 'livre' && window.Tracado) Tracado.ligarPainel(panel, obj, salvarCampo);   /* [230ª] */
  }
  function painelEst(obj) { return '<div class="map-panel-section"><div class="map-panel-section-title">🚉 Estação</div><label class="map-panel-field"><span>Nome anunciado</span><input id="obj-est-nome" type="text" value="' + esc((obj.estacao && obj.estacao.nome) || obj.nome || '') + '"></label><div style="font-size:11px;opacity:.75">Ponha a plataforma a até 10 m da via (lado −z da plataforma virado para os trilhos); os trens param alinhados com o centro dela.</div></div>'; }
  function wireEst(panel, obj, ctx, salvarCampo) { const i = panel.querySelector('#obj-est-nome'); if (i) i.addEventListener('change', () => salvarCampo({ estacao: Object.assign({}, obj.estacao || {}, { nome: i.value }) })); }

  // ─────────────────────────── registro ───────────────────────────
  const ICONES = { ferrovia: '<path d="M7 3L5 21M17 3l2 18M6 7h12M5.5 12h13M5 17h14"/>', 'estacao-ferroviaria': '<path d="M3 10h18M5 10v10M19 10v10M2 20h20M4 10l8-6 8 6"/><rect x="8" y="13" width="8" height="4"/>' };
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  function reg(tipo, rotulo, cor, def) { garantirCategoria(); const m0 = def.modelos[def.padrao]; if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone: ICONES[tipo], build: () => true }); if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade'); registrar(tipo, Object.assign({ rotulo, naoApoio: true, semEmpilhar: true }, def)); }
  const colVia = () => [];   /* os carros da rua não batem na via (passagem em nível) */
  reg('ferrovia', 'Ferrovia (via + trens)', 0x6b7280, { padrao: 'oval', painelExtra: painelVia, wireExtra: wireVia, modelos: {
    oval: { rotulo: 'Circuito oval (estádio) 300 × 120 m — via dupla de lastro, bitola 1,60 m', info: 'Tamanho = largura × profundidade do objeto', w: 300, d: 120, h: 4.8, build: via, depois: depoisVia, colisores: colVia },
    retangular: { rotulo: 'Circuito retangular de cantos arredondados 400 × 200 m', w: 400, d: 200, h: 4.8, build: via, depois: depoisVia, colisores: colVia },
    reta: { rotulo: 'Linha reta 400 m (vai e volta, para-choques nas pontas)', w: 400, d: 8, h: 4.8, build: via, depois: depoisVia, colisores: colVia },
    /* [230ª] traçado desenhado: Bézier + arcos (Shift), greide com curvas verticais, viadutos com pilares e túneis */
    livre: { rotulo: 'Traçado livre — curvas (Bézier/arcos), greide, viadutos, pilares e túneis', info: 'Desenhe no painel (✏️ Desenhar traçado); Shift = arco tangente', w: 200, d: 10, h: 4.8, build: via, depois: depoisVia, colisores: colVia },
  } });
  /* [230ª] 2D: o desenho da via segue a curva de verdade (todos os modelos), com os trechos elevados/túneis e os pilares do traçado livre */
  const _c2d = new Map();
  function pontos2D(o) {
    const mo = OD.modeloDe(o), W = +o.largura || 300, D = +o.profundidade || 120, k = mo + W + 'x' + D + (window.THREE ? '' : '-sem3'); let c = _c2d.get(o.id);
    if (!c || c.k !== k) {
      const pts = [];
      if (window.THREE) { const C = curvaDe(window.THREE, mo, W, D, null), n = Math.max(40, Math.ceil(C.L / 3)); for (let i = 0; i <= n; i++) { const u = i / n, p = C.curva.getPointAt(u), t = C.curva.getTangentAt(u); pts.push({ x: p.x, z: p.z, y: 0, tx: t.x, tz: t.z, s: u * C.L }); } }
      else {   /* sem o Three carregado (só o 2D aberto): Catmull-Rom uniforme direto nos pontos do modelo */
        const { P, fechada } = pontosDe(mo, W, D), Q = P.filter((p, i) => i === 0 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05); if (fechada && Q.length > 2 && Math.hypot(Q[0][0] - Q[Q.length - 1][0], Q[0][1] - Q[Q.length - 1][1]) < 0.1) Q.pop();
        const n = Q.length, at = (i) => (fechada ? Q[((i % n) + n) % n] : Q[cl(i, 0, n - 1)]), segs = fechada ? n : n - 1; let sAc = 0, ant = null;
        for (let i = 0; i < segs; i++) for (let k2 = 0; k2 < 8; k2++) { const u = k2 / 8, a = at(i - 1), b = at(i), c2 = at(i + 1), d = at(i + 2), f = (j) => 0.5 * ((2 * b[j]) + (-a[j] + c2[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c2[j] - d[j]) * u * u + (-a[j] + 3 * b[j] - 3 * c2[j] + d[j]) * u * u * u); const q = { x: f(0), z: f(1), y: 0 }; if (ant) sAc += Math.hypot(q.x - ant.x, q.z - ant.z); q.s = sAc; pts.push(q); ant = q; }
        if (fechada && pts.length) pts.push(Object.assign({}, pts[0], { s: sAc + Math.hypot(pts[0].x - ant.x, pts[0].z - ant.z) })); else if (!fechada) pts.push({ x: Q[n - 1][0], z: Q[n - 1][1], y: 0, s: sAc });
        pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; });
      }
      c = { k: window.THREE ? k : k + '-sem3', pts }; _c2d.set(o.id, c);
    }
    return c.pts;
  }
  function draw2DVia(renderer, ctx, o) {
    const z = renderer.view.zoom, trilhos = (pts) => { [-BITOLA / 2, BITOLA / 2].forEach((off) => { ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * off) * z, y = (p.z + p.tx * off) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = Math.max(1, 0.08 * z); ctx.stroke(); }); };
    if (OD.modeloDe(o) === 'livre' && window.Tracado) { Tracado.desenharBanda2D(renderer, ctx, o, 3.4, '#7d7a75', trilhos); return; }
    const pts = pontos2D(o), meia = 1.7; ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * meia) * z, y = (p.z + p.tx * meia) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; ctx.lineTo((p.x + p.tz * meia) * z, (p.z - p.tx * meia) * z); } ctx.closePath(); ctx.fillStyle = '#7d7a75'; ctx.fill(); trilhos(pts);
  }
  if (window.ObjectTypes && ObjectTypes.register) ObjectTypes.register('ferrovia', Object.assign({}, ObjectTypes.get('ferrovia') || {}, { semCaixa2D: true, matchesDraw2D: (o) => o.tipo === 'ferrovia', draw2D: draw2DVia }));   /* [230ª] MESCLA com o registro do ObjDet (register substitui) */
  reg('estacao-ferroviaria', 'Estação ferroviária (plataforma)', 0x475569, { padrao: 'plataforma', painelExtra: painelEst, wireExtra: wireEst, modelos: {
    plataforma: { rotulo: 'Plataforma lateral 130 × 6 m (altura 1,15 m), cobertura, bancos, placas, painel de LED', w: 130, d: 6, h: 5.1, build: estacao, depois: depoisEstacao },
    curta: { rotulo: 'Plataforma de VLT 45 × 4 m', w: 45, d: 4, h: 5.1, build: estacao, depois: depoisEstacao },
  } });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroFerrovias);
  window.ODFerrovia = { escadasDe, escadaPerto, estadoEscada: () => _esc, tetoCarro, pontos2D, pisoFerrovia, colisaoTrens, acharCarona, carLocal, carMundo, TIPOS_TREM, curvaDe, cfgTrem, vias: _vias, embarcar, anunciar, quadroFerrovias, paraMundo, paraLocal,
    /* [209ª] usados pelo od-transporte.js */ sinal, corSinal, wrap, ponto, adiante, ocupa, amostras, construirCarro, PISO_CARRO, BITOLA };
})();
