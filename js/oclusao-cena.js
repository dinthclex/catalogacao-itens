/* =====================================================================================================================
 * js/oclusao-cena.js — [293ª rodada, 26/10/2026] CORTE POR OCLUSÃO DAS PAREDES ("o que está escondido atrás de uma parede não é desenhado")
 *
 * Pedido (verbatim): "Sobre as faces, deve deixar de desenhar o que está escondido atrás de uma parede. Sendo o motivo de o a distância de
 * renderização, a neblina e os chunks pesar tanto."
 *
 * O three.js só corta o que está FORA do frustum; o corte por setor (13/09) só esconde objetos de um cômodo FECHADO diferente do da câmera —
 * com uma porta aberta (ou um vão) os cômodos viram um setor só e nada é cortado, e as próprias paredes nunca eram cortadas. Aqui:
 *   1. GRADE DE OCLUSORES (0,5 m) do andar da câmera, só com as paredes do mapa que de fato tapam a visão: altas o bastante (topo acima do
 *      olho + 25 cm), apoiadas no chão do andar, opacas (vidro / opacidade < 1 não tapam); portas FECHADAS tapam, abertas e janelas não.
 *      Refeita só quando as paredes/portas mudam (assinatura conferida a cada 0,5 s).
 *   2. VISIBILIDADE 2D a partir do olho: raios em 360° percorrendo a grade célula a célula (DDA, sem pular célula), parando na 1ª parede
 *      (a célula da parede também conta como vista — é a face dela). Número de raios pelo alcance (arco entre raios ≤ 35 cm no fim do alcance).
 *      Refeita quando a câmera muda de célula (0,5 m), quando a grade muda ou a cada 1 s.
 *   3. CORTE: cada nó de topo da cena (objeto, parede, peça fundida) cuja caixa (com folga de 0,5 m) não toca nenhuma célula vista sai do
 *      desenho pela CAMADA do three.js (bit 0 desligado — não mexe em .visible, que é dos outros cortes: distância, chunks, orçamento).
 *      Fica de fora (nunca cortado, conservador): o que é mais alto que a parede mais baixa que tapa (pode aparecer por cima dela), o que está
 *      em outro andar, o que é enorme (chão, terreno, malhas instanciadas do mapa todo), o que não participa do frustum (partículas).
 *   Câmera acima das paredes (vista de cima / voando) → corte desligado (tudo volta).
 * Configurações 3D › Desempenho › "Não desenhar o que está atrás das paredes (oclusão)" (padrão: ligado). Painel do quadro: seção 🧱.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E3 = window.Engine3D;
  if (!E3 || !E3.prototype || E3.prototype._oclusaoParedes) return;
  E3.prototype._oclusaoParedes = true;

  const CEL = 0.5, FOLGA = 0.5, BLOCO = 8;   /* célula fina 0,5 m; bloco grosso 8 × 8 células (4 m) para caixas grandes */
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().oclusaoParedes !== false;
  const estat = { ligado: false, cortados: 0, candidatos: 0, raios: 0, passos: 0, msVis: 0, msNos: 0, paredes: 0, motivo: '' };

  /* [345ª] "No IF-mapa, a parede some ao olhar pelo vidro da 'Porta.034'" (e "fica até piscando"): a porta FECHADA tapava a visão aqui mesmo
     sendo de visor/vidro (Porta.034 = azul com visor retangular) — o que estava atrás dela saía do desenho pela camada (bit 0), inclusive as
     malhas fundidas do assador (a célula inteira do outro lado da porta), e a decisão mudava conforme o raio de visibilidade passava ou não
     pela fresta da porta: some e pisca. Porta que deixa ver o outro lado (vidro, visor, postigo — a mesma regra do corte por setores,
     VidrosRenderizacao336.portaVeAtraves) agora conta como vão, igual à janela. Com "Vidros e transparência › vidro não é oclusor" desligado,
     volta ao de antes. */
  function veAtraves345(d) { try { const V = window.VidrosRenderizacao336; return !!(V && V.portaVeAtraves && cfg().vidroOclusao336 !== false && V.portaVeAtraves(d)); } catch (e) { return false; } }
  function estado(eng) { return eng._oclusao || (eng._oclusao = { grade: null, sig: '', tSig: 0, vis: null, carimbo: 1, camCel: '', tVis: 0, tNos: 0, cortados: new Set(), info: new WeakMap() }); }

  /* ─────────────── 1. grade de oclusores ─────────────── */
  function assinatura(eng, piso, camY) {
    const m = eng.mapData || {}, ws = m.walls || [], ps = m.portas || [];
    let h = ws.length + '|' + ps.length + '|' + piso + '|' + Math.round(camY * 4) + (cfg().vidroOclusao336 !== false ? 'v' : 'o');   /* [345ª] porta de vidro/visor conta como vão */
    for (let i = 0; i < ps.length; i++) { const d = ps[i]; h += (d.aberta || (+d.anguloAbertura || 0) > 25 || (+d._anguloAtualAnim || 0) > 25) ? '1' : '0'; }
    for (let i = 0; i < ws.length; i += Math.max(1, (ws.length / 64) | 0)) { const w = ws[i]; h += ',' + (+w.x1).toFixed(2) + (+w.y2).toFixed(2) + (w.height || 0); }
    return h;
  }
  /* [341ª] "Quando estiver no interior de um prédio, não renderizar desnecessariamente os objetos que estão fora da vista ou atrás das paredes que cobrem objetos que estão atrás." — a grade pegava só as paredes com `piso` igual ao andar da câmera; nos prédios desenhados com elevação (IF-mapa: o 2º andar é piso 0 com elevação de 3,66 m) e nos do editor de prédios (todos no nível 0) nada tapava a visão nos andares de cima. Agora vale a ALTURA: entram as paredes que nascem no chão sob a câmera (olho − 1,6 m, com folga) e passam acima do olho. */
  function montarGrade(eng, base, camY) {
    const m = eng.mapData || {}, alt = m.alturaPiso || 2.8, portas = m.portas || [];
    const ws = (m.walls || []).filter((w) => { const b = (w.piso || 0) * alt + (+w.elevacaoBase || 0); return b >= base - 0.7 && b <= base + 0.4; });
    const tapam = [];
    let tLim = Infinity;
    ws.forEach((w) => {
      if (w.visibility === false || (w.opacidade != null && +w.opacidade < 1) || String(w.material || '') === 'vidro') return;
      const b = (w.piso || 0) * alt + (+w.elevacaoBase || 0), t = b + (w.height ?? 2.6);
      if (t < camY + 0.25) return;   /* parede baixa (mureta, peitoril): não tapa */
      tapam.push(w); tLim = Math.min(tLim, t - base);
    });
    if (!tapam.length) return { vazia: true, tLim: 0, base };
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    tapam.forEach((w) => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); z0 = Math.min(z0, w.y1, w.y2); z1 = Math.max(z1, w.y1, w.y2); });
    x0 -= 1; z0 -= 1; x1 += 1; z1 += 1;
    let cols = Math.ceil((x1 - x0) / CEL), rows = Math.ceil((z1 - z0) / CEL);
    if (cols * rows > 6e6) return { vazia: true, tLim: 0, base, motivo: 'grade grande demais' };
    const bl = new Uint8Array(cols * rows);
    const marca = (x, z) => { const cx = Math.floor((x - x0) / CEL), cz = Math.floor((z - z0) / CEL); if (cx >= 0 && cz >= 0 && cx < cols && cz < rows) bl[cz * cols + cx] = 1; };
    /* [378ª] "Busque por […] faces invisíveis": a parede do fundo de uma sala sumia quando vista pela porta ABERTA. CAUSA: a célula tem 0,5 m e bastava a
       parede entrar um pouco nela para a célula inteira tapar; numa porta de 0,9 m, as duas células da ponta (uma de cada batente) fechavam o vão. Agora a
       ponta SOLTA de uma parede (batente, fim de divisória) não tapa a célula em que ela termina; ponta que encosta em outra parede (canto) continua tapando. */
    const SG = [], seg = (ax, az, bx, bz, esp) => { SG.push([ax, az, bx, bz, esp]); };
    const marcarSegs = () => {
      const B = new Map(), q = (v) => Math.floor(v / 2), poe = (k, i) => { const l = B.get(k); if (!l) B.set(k, [i]); else if (l[l.length - 1] !== i) l.push(i); };
      SG.forEach((s, i) => { const L = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.ceil(L)); for (let k = 0; k <= n; k++) poe(q(s[0] + (s[2] - s[0]) * k / n) + ':' + q(s[1] + (s[3] - s[1]) * k / n), i); });
      const solta = (x, z, eu) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = B.get((q(x) + a) + ':' + (q(z) + b)); if (l) for (const j of l) { if (j === eu) continue; const s = SG[j], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < 0.2 + s[4] / 2) return false; } } return true; };
      const cel = (v, o) => Math.floor((v - o) / CEL);
      SG.forEach(([ax, az, bx, bz, esp], i) => {
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), emX = Math.abs(dx) >= Math.abs(dz), eixo = (x, z) => (emX ? cel(x, x0) : cel(z, z0));
        const pa = solta(ax, az, i) ? eixo(ax, az) : null, pb = solta(bx, bz, i) ? eixo(bx, bz) : null; if (L < 1e-4) { if (pa == null) marca(ax, az); return; }
        const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, meia = Math.max(0.03, esp / 2 - 0.02), passo = CEL / 3;
        /* só o miolo da parede: a grade não "engorda" a parede (senão um corredor estreito fecharia e tudo atrás de uma fresta sumiria) */
        for (let t = 0; t <= L + 1e-6; t += passo) { const px = ax + ux * t, pz = az + uz * t, e = eixo(px, pz); if (e === pa || e === pb) continue; marca(px, pz); marca(px + nx * meia, pz + nz * meia); marca(px - nx * meia, pz - nz * meia); }
      });
    };
    tapam.forEach((w) => {
      const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L = Math.hypot(dx, dz); if (L < 1e-4) return;
      const ux = dx / L, uz = dz / L, esp = +w.espessura || +w.thickness || 0.12, cl = (v) => Math.max(0, Math.min(L, v));
      const vaos = [];
      portas.forEach((d) => { if (d.parentWallId !== w.id) return; const ab = d.aberta || (+d.anguloAbertura || 0) > 25 || (+d._anguloAtualAnim || 0) > 25 || veAtraves345(d); if (ab) vaos.push([cl((d.posAoLongoDaParede || 0) - (d.largura || 0.8) / 2), cl((d.posAoLongoDaParede || 0) + (d.largura || 0.8) / 2)]); });
      (m.janelas || []).forEach((j) => { if (j.parentWallId !== w.id) return; const peit = +(j.alturaPeitoril ?? j.peitoril ?? 1.0), hj = +j.altura || 1.2; if (peit < camY - base + 0.2 && peit + hj > camY - base - 0.2) vaos.push([cl((j.posAoLongoDaParede || 0) - (j.largura || 1.2) / 2), cl((j.posAoLongoDaParede || 0) + (j.largura || 1.2) / 2)]); });
      vaos.sort((a, b) => a[0] - b[0]);
      let c = 0;
      vaos.forEach(([a, b]) => { if (a - c > 0.05) seg(w.x1 + ux * c, w.y1 + uz * c, w.x1 + ux * (a - 0.02), w.y1 + uz * (a - 0.02), esp); c = Math.max(c, b + 0.02); });
      if (L - c > 0.02) seg(w.x1 + ux * c, w.y1 + uz * c, w.x2, w.y2, esp);
    });
    marcarSegs();
    const bc = Math.ceil(cols / BLOCO), br = Math.ceil(rows / BLOCO);
    return { vazia: false, x0, z0, cols, rows, bl, bc, br, base, tLim, n: tapam.length };
  }

  /* ─────────────── 2. visibilidade a partir do olho ─────────────── */
  function visibilidade(S, G, cx, cz, R) {
    const t0 = performance.now();
    if (!S.vis || S.vis.length !== G.cols * G.rows) { S.vis = new Uint32Array(G.cols * G.rows); S.visB = new Uint32Array(G.bc * G.br); S.carimbo = 1; }
    const st = ++S.carimbo, vis = S.vis, visB = S.visB, cols = G.cols, rows = G.rows, bl = G.bl, bc = G.bc;
    const N = Math.max(360, Math.min(4096, Math.ceil(2 * Math.PI * R / 0.35)));
    const gx = (cx - G.x0) / CEL, gz = (cz - G.z0) / CEL, Rc = R / CEL, livre0 = 0.7 / CEL;   /* paredes a menos de 70 cm do olho não tapam (o olho "encostado" nela) */
    let passos = 0;
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      let ix = Math.floor(gx), iz = Math.floor(gz);
      const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = Math.abs(1 / (dx || 1e-9)), tdz = Math.abs(1 / (dz || 1e-9));
      let tmx = (dx > 0 ? (ix + 1 - gx) : (gx - ix)) * tdx, tmz = (dz > 0 ? (iz + 1 - gz) : (gz - iz)) * tdz, t = 0;
      while (t <= Rc) {
        if (ix >= 0 && iz >= 0 && ix < cols && iz < rows) {
          const i = iz * cols + ix; vis[i] = st; visB[((iz / BLOCO) | 0) * bc + ((ix / BLOCO) | 0)] = st;
          if (bl[i] && t > livre0) break;
        } else if ((ix < 0 && sx < 0) || (iz < 0 && sz < 0) || (ix >= cols && sx > 0) || (iz >= rows && sz > 0)) break;   /* saindo da grade: não volta */
        if (tmx < tmz) { t = tmx; tmx += tdx; ix += sx; } else { t = tmz; tmz += tdz; iz += sz; }
        passos++;
      }
    }
    estat.raios = N; estat.passos = passos; estat.msVis = performance.now() - t0;
  }
  /** a caixa (x0, z0, x1, z1) toca alguma célula vista? (fora da grade = vista: não há parede lá) */
  function caixaVista(S, G, a0, b0, a1, b1) {
    const st = S.carimbo, cols = G.cols;
    let i0 = Math.floor((a0 - FOLGA - G.x0) / CEL), i1 = Math.floor((a1 + FOLGA - G.x0) / CEL), k0 = Math.floor((b0 - FOLGA - G.z0) / CEL), k1 = Math.floor((b1 + FOLGA - G.z0) / CEL);
    if (i0 < 0 || k0 < 0 || i1 >= cols || k1 >= G.rows) return true;
    if ((i1 - i0 + 1) * (k1 - k0 + 1) > 256) {   /* caixa grande: blocos de 4 m */
      const I0 = (i0 / BLOCO) | 0, I1 = (i1 / BLOCO) | 0, K0 = (k0 / BLOCO) | 0, K1 = (k1 / BLOCO) | 0;
      for (let K = K0; K <= K1; K++) for (let I = I0; I <= I1; I++) if (S.visB[K * G.bc + I] === st) return true;
      return false;
    }
    for (let k = k0; k <= k1; k++) { const o = k * cols; for (let i = i0; i <= i1; i++) if (S.vis[o + i] === st) return true; }
    return false;
  }

  /* ─────────────── 3. corte dos nós de topo ─────────────── */
  function infoNo(S, T, n) {
    let f = S.info.get(n);
    if (f && f.px === n.position.x && f.pz === n.position.z && f.py === n.position.y) return f;
    if (f && !f.vazio && f.malhas) { const dx = n.position.x - f.px, dy = n.position.y - f.py, dz = n.position.z - f.pz; f.a0 += dx; f.a1 += dx; f.b0 += dz; f.b1 += dz; f.y0 += dy; f.y1 += dy; f.px = n.position.x; f.py = n.position.y; f.pz = n.position.z; return f; }
    const bx = S._bx || (S._bx = new T.Box3());
    f = { px: n.position.x, py: n.position.y, pz: n.position.z, vazio: true };
    try {
      n.updateWorldMatrix(false, true); bx.makeEmpty(); bx.expandByObject(n);
      if (!bx.isEmpty() && Number.isFinite(bx.min.x)) {
        f = Object.assign(f, { vazio: false, a0: bx.min.x, a1: bx.max.x, b0: bx.min.z, b1: bx.max.z, y0: bx.min.y, y1: bx.max.y, malhas: [] });
        n.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.frustumCulled !== false) f.malhas.push(o); });
      }
    } catch (e) { /* ignora */ }
    S.info.set(n, f); return f;
  }
  function esconder(S, f) { if (f.oc) return; f.oc = true; f.malhas.forEach((o) => { if (o.layers.mask & 1) { o.layers.mask &= ~1; o.userData._oclusao = 1; } }); S.cortados.add(f); }
  function mostrar(S, f) { if (!f.oc) return; f.oc = false; f.malhas.forEach((o) => { if (o.userData._oclusao) { delete o.userData._oclusao; if (!o.userData._oclGPU) o.layers.mask |= 1; } }); S.cortados.delete(f); }
  function mostrarTudo(S) { [...S.cortados].forEach((f) => mostrar(S, f)); estat.cortados = 0; }

  function aplicar(eng, S, G) {
    const t0 = performance.now(), T = eng.THREE, gr = eng._group; if (!gr) return;
    const yMax = G.base + G.tLim + 0.05, yMin = G.base - 0.3, ch = gr.children;
    /* [341ª] com laje/teto sobre a câmera (interior), o que fica fora das células vistas não aparece nem "por cima" das paredes nem nos andares de baixo: as regras de altura deixam de proteger; e as malhas FUNDIDAS (células do Assador e do HLOD, que reúnem muitas peças) também entram no corte — antes eram sempre desenhadas */
    const teto = !!S.teto;
    const lista = S._lista341 || (S._lista341 = []); lista.length = 0; const CU = window.CelulaUnica378, cel1 = !!(CU && CU.est && CU.est.ativa);
    for (let i = 0; i < ch.length; i++) { const n = ch[i], u = n.userData || {}; if (u.assadorRaiz || u.hlodRaiz) { for (let j = 0; j < n.children.length; j++) { const c = n.children[j]; if (c.isMesh && c.userData && (c.userData.assadorMesh || c.userData.celula != null || u.hlodRaiz)) lista.push(c); } } else lista.push(n); }
    let cand = 0;
    for (let i = 0; i < lista.length; i++) {
      const n = lista[i], u = n.userData || {}, fundida = !!(u.assadorMesh || (n.parent && n.parent.userData && (n.parent.userData.assadorRaiz || n.parent.userData.hlodRaiz)));
      if (u.celula378 && cel1) { const f0 = S.info.get(n); if (f0 && f0.oc) mostrar(S, f0); continue; }   /* [378ª] a malha da célula é cortada por bloco, a cada quadro (js/celula-unica-378.js); aqui era a célula inteira, conferida de meio em meio segundo */
      if (u.assadorUiFora && n.visible === false) { const f0 = S.info.get(n); if (f0 && f0.oc) mostrar(S, f0); continue; }   /* [378ª] já está fora do desenho (na malha fundida, que tem o seu próprio corte por bloco): não há o que cortar */
      if (n.isLight || n.isCamera || u.semOclusao || u.fx281 || (!fundida && u.semPick && !u.pick)) continue;
      if (fundida && !teto) { const f0 = S.info.get(n); if (f0 && f0.oc) mostrar(S, f0); continue; }   /* sem teto, a malha fundida (alta) pode aparecer por cima das paredes */
      const f = infoNo(S, T, n); if (f.vazio || !f.malhas.length) continue;
      if ((!teto && (f.y1 > yMax || f.y0 < yMin)) || (teto && f.y0 > G.base + 40) || f.a1 - f.a0 > (fundida ? 140 : 80) || f.b1 - f.b0 > (fundida ? 140 : 80)) { if (f.oc) mostrar(S, f); continue; }
      cand++;
      if (caixaVista(S, G, f.a0, f.b0, f.a1, f.b1)) { if (f.oc) mostrar(S, f); } else esconder(S, f);
    }
    /* o que saiu da cena continua no conjunto: limpa */
    S.cortados.forEach((f) => { if (!f.malhas.length || !f.malhas[0].parent) S.cortados.delete(f); });
    estat.candidatos = cand; estat.cortados = S.cortados.size; estat.msNos = performance.now() - t0;
  }

  /** [341ª] há laje, forro, piso de andar de cima, telhado ou cobertura sobre a câmera (até 12 m acima do olho)? Pelos dados do mapa: objetos
   *  desses tipos cuja planta (retângulo girado ou polígono) contém o ponto da câmera. Lista dos candidatos guardada por nº de objetos. */
  const RE_TETO = /^(piso|laje|forro|forro-modular|telhado|cobertura|abobada|cupula|telha|laje-|piso-custom|placa-forro)/i;
  function temTeto341(eng, x, z, camY) {
    const V = window.View3D, m = (V && V._engine === eng && V._map) || eng.mapData || {}, objs = m.objects || [], S = estado(eng), alt = m.alturaPiso || 2.8;   /* o mapa completo (o do motor pode estar em montagem por partes) */
    if (!S._tetos || S._tetosN !== objs.length) { S._tetosN = objs.length; S._tetos = objs.filter((o) => o && RE_TETO.test(String(o.tipo || '')) && o.visibility !== false); }
    for (const o of S._tetos) {
      const y = (o.piso || 0) * alt + (+o.elevacao || 0); if (y < camY + 0.15 || y > camY + 12) continue;
      if (Array.isArray(o.pontos) && o.pontos.length > 2) { const P = o.pontos.map((p) => Array.isArray(p) ? p : [p.x, p.y]); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = +P[i][0] + (o.pontosRelativos ? o.x : 0), yi = +P[i][1] + (o.pontosRelativos ? o.y : 0), xj = +P[j][0] + (o.pontosRelativos ? o.x : 0), yj = +P[j][1] + (o.pontosRelativos ? o.y : 0); if (((yi > z) !== (yj > z)) && (x < (xj - xi) * (z - yi) / ((yj - yi) || 1e-12) + xi)) c = !c; } if (c) return true; continue; }
      const w = +o.largura || 0, d = +o.profundidade || 0; if (w < 1 || d < 1) continue;
      const a = -(+o.angulo || 0), dx = x - o.x, dz = z - o.y, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
      if (Math.abs(lx) <= w / 2 && Math.abs(lz) <= d / 2) return true;
    }
    return false;
  }
  window.OclusaoTeto341 = temTeto341;
  function quadro(eng, camera) {
    const S = estado(eng);
    if (!ligado() || !camera || !eng._group) { if (S.cortados.size) mostrarTudo(S); estat.ligado = false; estat.motivo = 'desligado'; return; }
    const m = eng.mapData || {}, alt = m.alturaPiso || 2.8, camY = camera.y || 0, piso = Math.round((camY - 1.6) * 2) / 2, agora = performance.now();   /* [341ª] chão sob a câmera (olho − 1,6 m), de meio em meio metro */
    let novo = false;
    if (agora - S.tSig > 500) { S.tSig = agora; const sg = assinatura(eng, piso, camY); if (sg !== S.sig) { S.sig = sg; S.grade = montarGrade(eng, piso, camY); novo = true; } }
    if (agora - (S.tTeto || 0) > 500) { S.tTeto = agora; S.teto = temTeto341(eng, camera.x, camera.z, camY); }
    const G = S.grade;
    if (!G || G.vazia) { if (S.cortados.size) mostrarTudo(S); estat.ligado = false; estat.motivo = (G && G.motivo) || 'sem paredes que tapem a visão neste andar'; return; }
    if (camY >= G.base + G.tLim - 0.05) { if (S.cortados.size) mostrarTudo(S); estat.ligado = false; estat.motivo = 'câmera acima das paredes'; return; }
    estat.ligado = true; estat.motivo = ''; estat.paredes = G.n;
    const rd = Math.min(eng._renderDistance ? eng._renderDistance() : 150, (eng.camera3 && eng.camera3.far) || 150, 200);
    const cel = Math.floor(camera.x / CEL) + ',' + Math.floor(camera.z / CEL);
    let refez = false;
    if (novo || cel !== S.camCel || agora - S.tVis > 1000) { S.camCel = cel; S.tVis = agora; visibilidade(S, G, camera.x, camera.z, Math.max(10, rd)); refez = true; }
    if (refez || agora - S.tNos > (eng._ms378 > 45 ? 500 : 250)) { S.tNos = agora; aplicar(eng, S, G); }
  }

  /** [378ª] para a célula única (js/celula-unica-378.js): função (x0, z0, x1, z1) → a caixa toca alguma célula vista do olho?; null = sem corte agora
   *  (câmera acima das paredes, sem paredes, desligado). Só vale com teto sobre a câmera: sem teto, o que é alto aparece por cima das paredes. */
  window.OclusaoParedes293 = { vista(eng) { const S = eng._oclusao; if (!S || !S.grade || S.grade.vazia || !estat.ligado || !S.teto || !S.vis) return null; const G = S.grade; return (a0, b0, a1, b1) => caixaVista(S, G, a0, b0, a1, b1); } };
  const u0 = E3.prototype._updateSectorOcclusionCulling;
  E3.prototype._updateSectorOcclusionCulling = function (camera) {
    const r = u0 ? u0.apply(this, arguments) : undefined;
    try { quadro(this, camera); } catch (e) { if (!estat._err) { estat._err = true; console.warn('[293ª] oclusão', e); } }
    try { quadroG(this, camera); } catch (e) { if (!estG._err) { estG._err = true; console.warn('[293ª] oclusão GPU', e); } }
    return r;
  };

  /* ══════════════════════════ 2ª forma: CONSULTA DE OCLUSÃO NA GPU (qualquer coisa que tape: lajes, abóbadas, vigas, paredes, objetos) ══════════════════════════
   * O mapa do IF quase não tem paredes do mapa (16, quase todas baixas ou levitando): o que tapa a visão lá são lajes (pisos), abóbadas,
   * vigas e pilares. Para esses, a técnica dos motores de jogo é a CONSULTA DE OCLUSÃO por hardware (WebGL2: ANY_SAMPLES_PASSED_CONSERVATIVE):
   *   • a cena é dividida em BLOCOS (8 × 8 m no chão × 1 andar na altura) com os nós de topo que não se mexem;
   *   • logo depois do desenho principal (com o buffer de profundidade do quadro pronto), para cada bloco no frustum desenha-se só a CAIXA dele
   *     (sem cor, sem escrever profundidade) dentro de uma consulta: a GPU conta se algum pixel da caixa passou no teste de profundidade;
   *   • o resultado chega 1–3 quadros depois (sem esperar a GPU): caixa sem nenhum pixel visível em 2 resultados seguidos → o bloco sai do
   *     desenho (camada 0 desligada); 1 resultado visível → volta. Blocos escondidos são consultados a cada 2 quadros; os visíveis, 1 a cada 8.
   *   • câmera dentro (ou a 0,5 m) da caixa do bloco → sempre visível; bloco que sai do frustum volta a "visível" (otimista: ao reentrar
   *     aparece na hora e é testado de novo); nó que se move (carro, pessoa) sai dos blocos e nunca é cortado.
   * Custo: 1 chamada de desenho minúscula (12 triângulos, mesmo programa) por consulta. Limitação: com a câmera girando rápido, um bloco que
   * estava escondido atrás de algo pode aparecer 1–2 quadros depois (latência da consulta). */
  const ligadoGPU = () => cfg().oclusaoGPU === true;   /* [295ª] desligada por padrão: ganho pequeno nos mapas de estrutura e risco de sumiços com latência */
  const estG = { ligado: false, blocos: 0, escondidos: 0, consultas: 0, nos: 0, motivo: '' };
  const TAM_B = 8;
  function estadoG(eng) { return eng._oclG || (eng._oclG = { blocos: [], sig: '', tSig: 0, quadro: 0, pool: [], cena: null, mat: null, geo: null, frustum: null, m4: null, feito: -1, moveis: new WeakSet() }); }
  function montarBlocos(eng, SG) {
    const S = estado(eng), T = eng.THREE, gr = eng._group, alt = (eng.mapData && eng.mapData.alturaPiso) || 2.8, mapa = new Map();
    /* devolve o que estava escondido antes de refazer */
    SG.blocos.forEach((b) => mostrarB(b));
    let nos = 0;
    gr.children.forEach((n) => {
      const u = n.userData || {}; if (n.isLight || n.isCamera || u.semOclusao || u.fx281 || !n.visible && !u.pick) return;
      const f = infoNo(S, T, n); if (f.vazio || !f.malhas.length || SG.moveis.has(n)) return;
      if (f.a1 - f.a0 > 60 || f.b1 - f.b0 > 60) return;   /* chão, terreno, instanciados do mapa todo */
      const cx = (f.a0 + f.a1) / 2, cz = (f.b0 + f.b1) / 2, cy = (f.y0 + f.y1) / 2, k = Math.floor(cx / TAM_B) + ',' + Math.floor(cz / TAM_B) + ',' + Math.floor(cy / alt);
      let b = mapa.get(k); if (!b) { b = { k, nos: [], infos: [], box: new T.Box3(), vis: true, neg: 0, q: null, pend: false, oculto: false, idx: mapa.size }; mapa.set(k, b); }
      b.nos.push(n); b.infos.push(f); b.box.expandByPoint(new T.Vector3(f.a0, f.y0, f.b0)); b.box.expandByPoint(new T.Vector3(f.a1, f.y1, f.b1)); nos++;
    });
    SG.blocos = [...mapa.values()]; SG.blocos.forEach((b) => b.box.expandByScalar(0.05)); estG.blocos = SG.blocos.length; estG.nos = nos;
  }
  function esconderB(b) { if (b.oculto) return; b.oculto = true; b.infos.forEach((f) => f.malhas.forEach((o) => { if (!o.userData._oclGPU) { o.userData._oclGPU = 1; o.layers.mask &= ~1; } })); }
  function mostrarB(b) { if (!b.oculto) return; b.oculto = false; b.infos.forEach((f) => f.malhas.forEach((o) => { if (o.userData._oclGPU) { delete o.userData._oclGPU; if (!o.userData._oclusao) o.layers.mask |= 1; } })); }
  function liberar(eng, SG) { const gl = eng.renderer && eng.renderer.getContext(); SG.blocos.forEach((b) => { mostrarB(b); if (b.q && gl) try { gl.deleteQuery(b.q); } catch (e) { /* ignora */ } b.q = null; }); estG.escondidos = 0; }

  /** depois do desenho principal do quadro: lê os resultados prontos e manda as consultas novas */
  function consultar(eng, R) {
    const SG = estadoG(eng), gl = R.getContext(), T = eng.THREE, cam = eng.camera3;
    if (!gl || typeof gl.createQuery !== 'function' || !cam) { estG.motivo = 'sem WebGL2'; return; }
    SG.quadro++;
    /* moveis: nó que mudou de lugar sai dos blocos */
    const ag = performance.now();
    if (ag - SG.tSig > 1000) {
      SG.tSig = ag; const gr = eng._group, sg = gr.children.length + '|' + (gr.children[0] && gr.children[0].id) + '|' + (gr.children[gr.children.length - 1] && gr.children[gr.children.length - 1].id);
      let mudouMovel = false; SG.blocos.forEach((b) => b.nos.forEach((n, i) => { const f = b.infos[i]; if (Math.abs(n.position.x - f.px) > 1e-3 || Math.abs(n.position.z - f.pz) > 1e-3 || Math.abs(n.position.y - f.py) > 1e-3) { SG.moveis.add(n); mudouMovel = true; } }));
      if (sg !== SG.sig || mudouMovel) { SG.sig = sg; montarBlocos(eng, SG); }
    }
    if (!SG.cena) {
      SG.cena = new T.Scene(); SG.cena.matrixWorldAutoUpdate = true; SG.geo = new T.BoxGeometry(1, 1, 1);
      SG.mat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: true, side: T.DoubleSide }); SG.mat.userData = { semShader: true };
      SG.frustum = new T.Frustum(); SG.m4 = new T.Matrix4();
    }
    const ANY = gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
    /* 1. resultados */
    let esc = 0;
    /* [295ª] resultados lidos primeiro; se, num mesmo quadro, quase todos os blocos que estavam à vista dizem "nada visível", o resultado é
       suspeito (profundidade de outra passada, viewport/scissor de outro desenho) e os "não visíveis" desse quadro são ignorados — um bloco só
       sai do desenho depois de 3 resultados negativos seguidos. Antes, uma leva de resultados errados escondia a cena inteira ("os objetos
       somem ficando um vazio e reaparecem"). */
    const res = [];
    SG.blocos.forEach((b) => { if (b.pend && b.q && gl.getQueryParameter(b.q, gl.QUERY_RESULT_AVAILABLE)) { b.pend = false; res.push([b, gl.getQueryParameter(b.q, gl.QUERY_RESULT) > 0]); } });
    const eramVis = res.filter(([b]) => !b.oculto), negVis = eramVis.filter(([, v]) => !v).length, suspeito = eramVis.length >= 4 && negVis / eramVis.length > 0.7;
    if (suspeito) estG.suspeitos = (estG.suspeitos || 0) + 1;
    res.forEach(([b, vis]) => { if (vis) { b.neg = 0; mostrarB(b); } else if (!suspeito && ++b.neg >= 3) esconderB(b); });
    SG.blocos.forEach((b) => { if (b.oculto) esc++; });
    estG.escondidos = esc;
    /* 2. novas consultas */
    cam.updateMatrixWorld(); SG.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); SG.frustum.setFromProjectionMatrix(SG.m4);
    const cp = cam.position, perto = SG._v || (SG._v = new T.Box3()), rd = Math.min(eng._renderDistance ? eng._renderDistance() : 150, cam.far || 150);
    const cena = SG.cena; cena.children.length = 0; let n = 0;
    SG.blocos.forEach((b) => {
      perto.copy(b.box).expandByScalar(0.5);
      if (perto.containsPoint(cp)) { b.neg = 0; mostrarB(b); return; }
      if (!SG.frustum.intersectsBox(b.box) || b.box.distanceToPoint(cp) > rd) { b.neg = 0; mostrarB(b); return; }
      if (b.pend) return;
      if (((b.idx + SG.quadro) % (b.oculto ? 2 : 8)) !== 0) return;   /* escondidos: a cada 2 quadros; visíveis: a cada 8 (espalhados) */
      let m = SG.pool[n]; if (!m) { m = SG.pool[n] = new T.Mesh(SG.geo, SG.mat); m.frustumCulled = false; m.matrixAutoUpdate = true; m.onBeforeRender = function () { gl.beginQuery(ANY, this.userData.b.q); }; m.onAfterRender = function () { gl.endQuery(ANY); this.userData.b.pend = true; }; }
      if (!b.q) b.q = gl.createQuery();
      m.userData.b = b; b.box.getCenter(m.position); b.box.getSize(m.scale); cena.children.push(m); m.parent = cena; n++;
    });
    estG.consultas = n;
    if (!n) return;
    /* [295ª] desenho das caixas com a viewport inteira do alvo atual e sem scissor (estado de outro desenho não pode cortar as consultas) */
    const rt = R.getRenderTarget(); if (rt && rt.depthBuffer === false) return;
    const ac = R.autoClear, sm = R.shadowMap.autoUpdate, ov = cena.overrideMaterial, vp = new T.Vector4(), sc = new T.Vector4(); R.getViewport(vp); R.getScissor(sc); const st = R.getScissorTest();
    R.autoClear = false; R.shadowMap.autoUpdate = false; R.setScissorTest(false);
    try { R.render(cena, cam); } finally { R.autoClear = ac; R.shadowMap.autoUpdate = sm; cena.overrideMaterial = ov; R.setViewport(vp); R.setScissor(sc); R.setScissorTest(st); }
  }
  function ligarRender(eng) {
    const R = eng.renderer; if (!R || R._oclGPU) return; R._oclGPU = true;
    const r0 = R.render;
    R.render = function (scene, camera) {
      const out = r0.apply(this, arguments);
      try {
        const SG = eng._oclG;
        if (SG && SG.ativo && scene === eng.scene && camera === eng.camera3 && SG.feito !== SG.quadroMotor) { SG.feito = SG.quadroMotor; consultar(eng, this); }
      } catch (e) { if (!estG._err) { estG._err = true; console.warn('[293ª] oclusão GPU', e); } }
      return out;
    };
  }
  /** por quadro (antes do desenho): liga/desliga e marca o quadro */
  function quadroG(eng, camera) {
    const SG = estadoG(eng);
    const on = ligadoGPU() && !!eng.renderer && !!eng._group;
    if (!on) { if (SG.ativo) { SG.ativo = false; liberar(eng, SG); } estG.ligado = false; estG.motivo = 'desligado'; return; }
    if (!SG.ativo) { SG.ativo = true; SG.sig = ''; SG.tSig = 0; }
    ligarRender(eng); SG.quadroMotor = (SG.quadroMotor || 0) + 1; estG.ligado = true; estG.motivo = '';
    /* teleporte (Buscar, trocar de câmera): tudo volta a visível e é testado de novo */
    const p = camera || {}, u = SG._ult; if (u && Math.hypot((p.x || 0) - u.x, (p.z || 0) - u.z, (p.y || 0) - u.y) > 6) SG.blocos.forEach((b) => { b.neg = 0; mostrarB(b); });
    SG._ult = { x: p.x || 0, y: p.y || 0, z: p.z || 0 };
  }

  window.OclusaoCena = {
    estat, estatGPU: estG,
    /** força refazer grade/visibilidade (ex.: depois de mudar uma porta por Script) */
    refazer(eng) { const S = eng && eng._oclusao; if (S) { S.sig = ''; S.tSig = 0; } },
    mostrarTudo(eng) { const S = eng && eng._oclusao; if (S) mostrarTudo(S); },
    /* [350ª] a Planta (vista de cima) desliga os dois cortes: o que eles tinham tirado do desenho volta */
    mostrarTudoGPU(eng) { const SG = eng && eng._oclG; if (SG) { SG.blocos.forEach((b) => { b.neg = 0; mostrarB(b); }); estG.escondidos = 0; } },
    _montarGrade: montarGrade, _caixaVista: caixaVista,
  };
})();
