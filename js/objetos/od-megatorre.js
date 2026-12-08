/* =====================================================================================================================
 * js/objetos/od-megatorre.js — [231ª rodada, 12/10/2026] ARRANHA-CÉU DE 1.000 ANDARES COM OCLUSÃO EXTERNA ESTRITA (tipo 'megatorre').
 *
 * Pedido: "Num prédio de 1000 andares, só deve ser renderizado as 4 superfícies de fora e mais alguns detalhes que estejam fora, tudo que está
 * dentro não deve ser considerado. Os vidros ficam com uma textura padrão (sem poder olhar por eles)." + prompt-IA item 3 ("O interior de um
 * andar só é ressuscitado na cena quando o Elevador se posicionar no nível Y correspondente").
 *
 * COMPOSIÇÃO ARQUITETÔNICA (referência: Burj Khalifa — núcleo central contraventado, andares técnicos a cada ~30–35 andares, sky lobbies e
 * elevadores expressos; ver pesquisa, seção 44):
 *   • 1 a 1.000 andares de pé-direito configurável (padrão 4 m → 4 km de altura), planta quadrada/retangular com RECUOS (escalonamento) a cada
 *     100 andares (a seção encolhe 4 % por faixa), pódio/lobby no térreo, ANDAR TÉCNICO a cada 30 (faixa de venezianas escuras na fachada),
 *     SKY LOBBY a cada 100 (faixa clara), coroa e mastro no topo.
 *   • FACHADA = só as 4 superfícies de cada faixa + cobertura, com VIDRO OPACO de textura padrão (montantes e testeiras desenhados; o vidro é
 *     um material opaco de face dupla — não se vê o interior, o raio de clique não entra). ~70 chamadas de desenho para o prédio inteiro.
 *   • INTERIOR: NÃO existe enquanto a câmera está fora. Com a câmera dentro da planta, só o ANDAR da câmera é gerado (laje, forro com
 *     luminárias, núcleo com os elevadores, escritórios/estações de trabalho, salas de reunião — ou sala de máquinas no andar técnico, ou o
 *     hall do sky lobby), fundido por material (poucas chamadas de desenho). Mudou de andar → o andar anterior sai da cena (dispose) e o
 *     novo é gerado.
 *   • ELEVADOR (no núcleo): entre na cabine (área marcada no centro do núcleo) — aparece o painel; digite o andar (0–N−1) e Enter (ou os
 *     botões de sky lobby). A cabine sobe/desce no poço (perfil de velocidade com aceleração, até 10 m/s em trechos longos; viagem limitada a
 *     ~12 s) e, ao parar no andar, o interior daquele andar é montado. Durante a viagem só a cabine existe.
 *   • PISO: quem anda dentro da planta pisa na laje do andar em que está (Mapping.alturaDoPiso).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };
  const cfgDe = (o) => { const c = Object.assign({ andares: 1000, pe: 4, recuos: true }, o.megatorre || {}); c.andares = Math.round(cl(+c.andares || 1, 1, 1000)); c.pe = cl(+c.pe || 4, 3, 6); return c; };
  /** Dimensões da faixa do andar k (recuo de 4 % a cada 100 andares). */
  function secao(o, k) { const c = cfgDe(o), W = +o.largura || 70, D = +o.profundidade || 70, f = c.recuos ? Math.pow(0.96, Math.floor(k / 100)) : 1; return { W: W * f, D: D * f }; }
  const tipoAndar = (k) => (k === 0 ? 'lobby' : k % 100 === 0 ? 'skylobby' : k % 30 === 0 ? 'tecnico' : 'escritorio');
  const ROT = { lobby: 'Térreo (lobby)', skylobby: 'Sky lobby', tecnico: 'Andar técnico', escritorio: 'Escritórios' };

  /* ─────────────────────────── fachada (casca opaca) ─────────────────────────── */
  function texturaFachada(T, tipo) {
    const chave = '_texMT_' + tipo; if (texturaFachada[chave]) return texturaFachada[chave];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d');
    if (tipo === 'veneziana') { g.fillStyle = '#2b3036'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a525b'; for (let y = 0; y < 256; y += 12) g.fillRect(0, y, 256, 5); }
    else if (tipo === 'claro') { g.fillStyle = '#c9d6e2'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e9eef3'; for (let i = 0; i <= 4; i++) g.fillRect(i * 64 - 3, 0, 6, 256); }
    else {
      g.fillStyle = '#1f3a52'; g.fillRect(0, 0, 256, 256); const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, 'rgba(170,205,235,.35)'); gr.addColorStop(0.55, 'rgba(30,60,90,.05)'); gr.addColorStop(1, 'rgba(170,205,235,.22)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#a9b3bd'; for (let i = 0; i <= 4; i++) g.fillRect(i * 64 - 2, 0, 4, 256); g.fillStyle = '#56606b'; g.fillRect(0, 0, 256, 12); g.fillRect(0, 128, 256, 12);
    }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.userData = { odCompartilhado: true }; texturaFachada[chave] = t; return t;
  }
  function construir(P, c) {
    const { T, K, obj } = c, cf = cfgDe(obj), N = cf.andares, pe = cf.pe, Htot = N * pe;
    const matF = (tipo, rep) => { const t = texturaFachada(T, tipo).clone(); t.userData = {}; t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); return new T.MeshStandardMaterial({ map: t, roughness: tipo === 'vidro' ? 0.22 : 0.6, metalness: tipo === 'vidro' ? 0.55 : 0.3, side: T.DoubleSide }); };
    /* faixas de 100 andares (recuo) */
    for (let f = 0; f * 100 < N; f++) {
      const k0 = f * 100, k1 = Math.min(N, k0 + 100), s = secao(obj, k0), h = (k1 - k0) * pe, y0 = k0 * pe, mat = matF('vidro', [Math.max(1, s.W / 6), (k1 - k0) / 2]), matD = matF('vidro', [Math.max(1, s.D / 6), (k1 - k0) / 2]);
      [[s.W, 0, s.D / 2, 0, mat], [s.W, 0, -s.D / 2, Math.PI, mat], [s.D, s.W / 2, 0, Math.PI / 2, matD], [s.D, -s.W / 2, 0, -Math.PI / 2, matD]].forEach(([w, x, z, ry, m]) => P.add(new T.PlaneGeometry(w, h), m, x, y0 + h / 2, z, { ry, solta: true, parte: 'fachada' }));
      if (k1 < N) { const s2 = secao(obj, k1); P.caixa(s.W + 0.4, 1.2, s.D + 0.4, 0, k1 * pe, 0, K.pintado(0x9ca3af)); void s2; }   /* terraço do recuo */
    }
    /* andares técnicos (venezianas) e sky lobbies (faixa clara) — anéis finos por fora da pele */
    const ven = K.textura('megatorreElev_ven', (g, w, h) => { g.fillStyle = '#2b3036'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a525b'; for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 5); }, 128, 64), claro = K.pintado(0xdfe6ec);
    for (let k = 30; k < N; k += 30) { if (k % 100 === 0) continue; const s = secao(obj, k); P.caixa(s.W + 0.3, pe * 0.9, s.D + 0.3, 0, k * pe + pe / 2, 0, ven); }
    for (let k = 100; k < N; k += 100) { const s = secao(obj, k); P.caixa(s.W + 0.35, pe * 0.85, s.D + 0.35, 0, k * pe + pe / 2, 0, claro); }
    /* pódio (lobby) e coroa/mastro */
    const s0 = secao(obj, 0); P.caixa(s0.W + 16, 1.0, s0.D + 16, 0, 0.5, 0, K.pintado(0x8b8f86));
    P.caixa(12, 6, 3, 0, 3, s0.D / 2 + 1.5, K.pintado(0x334155)); P.caixa(10, 4.5, 0.1, 0, 2.4, s0.D / 2 + 3.06, K.textura('megatorreElev_porta', (g, w, h) => { g.fillStyle = '#0f2233'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fb3c4'; for (let i = 0; i <= 4; i++) g.fillRect(i * w / 4 - 2, 0, 4, h); g.fillStyle = '#e2e8f0'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('ENTRADA', w / 2, 22); }, 256, 128));
    const sT = secao(obj, N - 1); P.caixa(sT.W, 0.4, sT.D, 0, Htot - 0.2, 0, K.pintado(0x6b7280)); P.caixa(sT.W * 0.7, pe * 3, sT.D * 0.7, 0, Htot + pe * 1.5, 0, K.pintado(0x94a3b8));   /* [233ª] laje de cobertura (pouso do gancho) */ P.cil(1.2, 2.4, Math.min(240, Htot * 0.08), 0, Htot + pe * 3 + Math.min(240, Htot * 0.08) / 2, 0, K.metal(0xd1d5db, 0.3), { seg: 12 });
    P.sub(0, Htot + pe * 3 + Math.min(240, Htot * 0.08), 0, { parte: 'farol' }, (Q) => Q.esfera(1.2, 0, 0, 0, K.emissor(0xff2020, 2), { seg: 10, segV: 8 }));
  }

  /* ─────────────────────────── interior sob demanda (um andar por vez) ─────────────────────────── */
  function interior(T, K, o, k) {
    const cf = cfgDe(o), pe = cf.pe, s = secao(o, k), W = s.W - 0.6, D = s.D - 0.6, tipo = tipoAndar(k), P = new OD.Pecas(T, K), y = k * pe;
    const piso = K.pintado(tipo === 'tecnico' ? 0x6b7280 : 0xc9c4b8), forro = K.pintado(0xeceae4), parede = K.pintado(0xe7e3da), madeira = K.pintado(0x8b6a4a), preto = K.pintado(0x1f2937), lum = K.emissor(0xfffbeb, 1.1);
    P.caixa(W, 0.3, D, 0, y + 0.15, 0, piso); P.caixa(W, 0.12, D, 0, y + pe - 0.06, 0, forro);
    const cW = W * 0.34, cD = D * 0.34;   /* núcleo: elevadores, escadas, shafts */
    [[cW, 0.25, 0, cD / 2], [cW, 0.25, 0, -cD / 2], [0.25, cD, cW / 2, 0], [0.25, cD, -cW / 2, 0]].forEach(([w, d, x, z]) => P.caixa(w, pe - 0.3, d, x, y + pe / 2, z, K.pintado(0xbdb8ad)));
    for (let i = 0; i < 4; i++) { const x = -cW / 2 + cW * (i + 0.5) / 4; P.caixa(1.4, 2.4, 0.06, x, y + 1.5, cD / 2 + 0.14, K.metal(0xc0c6cc, 0.25)); P.caixa(0.3, 0.12, 0.04, x, y + 2.9, cD / 2 + 0.15, K.emissor(0x22c55e, 1.4)); }
    P.caixa(3.0, 0.02, 3.0, 0, y + 0.31, 0, K.emissor(0xf59e0b, 0.6));   /* área da cabine (marcação) */
    /* luminárias do forro (grade 4 × 4 m) */
    for (let x = -W / 2 + 2; x < W / 2 - 1; x += 4) for (let z = -D / 2 + 2; z < D / 2 - 1; z += 4) { if (Math.abs(x) < cW / 2 + 1 && Math.abs(z) < cD / 2 + 1) continue; P.caixa(1.2, 0.04, 0.6, x, y + pe - 0.14, z, lum); }
    if (tipo === 'escritorio') {
      for (let x = -W / 2 + 3; x < W / 2 - 2; x += 3.2) for (let z = -D / 2 + 3; z < D / 2 - 2; z += 4.2) {
        if (Math.abs(x) < cW / 2 + 2.5 && Math.abs(z) < cD / 2 + 2.5) continue;
        P.caixa(1.6, 0.04, 0.8, x, y + 1.05, z, madeira); P.caixa(0.06, 0.73, 0.7, x - 0.75, y + 0.66, z, preto); P.caixa(0.06, 0.73, 0.7, x + 0.75, y + 0.66, z, preto);
        P.caixa(0.55, 0.34, 0.03, x, y + 1.3, z - 0.25, K.tela ? K.tela() : preto); P.caixa(0.5, 0.06, 0.5, x, y + 0.75, z + 0.6, K.pintado(0x334155)); P.caixa(0.5, 0.5, 0.06, x, y + 1.0, z + 0.85, K.pintado(0x334155));
      }
      [[-W / 2 + 6, -D / 2 + 5], [W / 2 - 6, D / 2 - 5]].forEach(([x, z]) => { P.caixa(8, pe - 0.4, 0.1, x, y + pe / 2, z + 3, K.vidro ? K.vidro(0xbfd8e6, 0.35) : parede); P.caixa(4, 0.05, 1.6, x, y + 0.8, z, madeira); });   /* salas de reunião */
    } else if (tipo === 'tecnico') {
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.cil(1.6, 1.6, 3, Math.cos(a) * W * 0.32, y + 1.8, Math.sin(a) * D * 0.32, K.metal(0x94a3b8, 0.4), { seg: 16 }); }
      for (let i = 0; i < 4; i++) P.caixa(5, 2.2, 2.4, -W / 2 + 6 + i * 7, y + 1.4, D / 2 - 4, K.pintado(0x64748b));
      P.tubo([[-W / 2 + 2, y + pe - 0.6, -D / 2 + 2], [W / 2 - 2, y + pe - 0.6, -D / 2 + 2], [W / 2 - 2, y + pe - 0.6, D / 2 - 2]], 0.25, K.pintado(0xdc2626), { seg: 8 });
    } else {
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; P.caixa(2.2, 0.45, 0.6, Math.cos(a) * W * 0.36, y + 0.55, Math.sin(a) * D * 0.36, K.pintado(0x475569), { ry: -a }); P.cil(0.5, 0.4, 0.8, Math.cos(a + 0.3) * W * 0.4, y + 0.7, Math.sin(a + 0.3) * D * 0.4, K.pintado(0x166534), { seg: 10 }); }
      P.caixa(5, 1.1, 1.2, 0, y + 0.85, cD / 2 + 3, K.pintado(0xd6d3d1));   /* recepção */
    }
    const g = new T.Group(); g.name = 'megatorre:andar:' + k; P.finalizar(g); g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = true; } }); return g;
  }

  /* ─────────────────────────── runtime (por objeto) ─────────────────────────── */
  const _rt = new Map();
  function depois(g, c) {
    const o = c.obj; const ant = _rt.get(o.id); if (ant) descartarRT(ant); if (c.wf) return;
    const R = { o, g, T: c.T, K: c.K, eng: c.engine, andar: null, grupo: null, viagem: null, cabine: null }; _rt.set(o.id, R);
  }
  function descartarRT(R) { if (R.grupo) liberar(R.grupo); if (R.cabine) liberar(R.cabine); R.grupo = null; R.cabine = null; if (R.hud) R.hud.remove(); R.hud = null; _rt.delete(R.o.id); }
  function liberar(g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !Array.isArray(x.material) && !(x.material.userData && x.material.userData.odCompartilhado)) x.material.dispose(); }); }
  /** câmera → referencial do prédio: { lx, lz, dentro, k } */
  function relativo(R, view) {
    const c = view._camera, o = R.o, cf = cfgDe(o), a = o.angulo || 0, dx = c.x - o.x, dz = c.z - o.y, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a);
    const pes = c.y - (view.EYE_HEIGHT || 1.65) - (+o.elevacao || 0), k = cl(Math.floor((pes + 0.25) / cf.pe), 0, cf.andares - 1), s = secao(o, k);
    return { lx, lz, k, pes, dentro: Math.abs(lx) <= s.W / 2 && Math.abs(lz) <= s.D / 2 && pes >= -0.5 && pes <= cf.andares * cf.pe + 1, s, cf };
  }
  function quadro(dt, view, eng) {
    if (!_rt.size || !view || !view._camera) return;
    _rt.forEach((R) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { descartarRT(R); return; }
      const far = R.g.children.find((x) => x.userData && x.userData.parte === 'farol'); if (far) { const on = Math.floor(performance.now() / 700) % 2; far.visible = !!on; }
      if (R.viagem) { viajar(R, view, dt); return; }
      const rel = relativo(R, view);
      if (!rel.dentro) { if (R.grupo) { liberar(R.grupo); R.grupo = null; R.andar = null; } hud(R, null); return; }
      if (R.andar !== rel.k) { if (R.grupo) liberar(R.grupo); R.grupo = interior(R.T, R.K, R.o, rel.k); R.grupo.position.set(R.o.x, +R.o.elevacao || 0, R.o.y); R.grupo.rotation.y = -(R.o.angulo || 0); eng.scene.add(R.grupo); R.andar = rel.k; }
      const naCabine = Math.abs(rel.lx) < 1.6 && Math.abs(rel.lz) < 1.6; hud(R, naCabine ? rel : null);
    });
  }
  /* painel do elevador */
  function hud(R, rel) {
    if (!rel) { if (R.hud) { R.hud.remove(); R.hud = null; } return; }
    if (R.hud) { const s = R.hud.querySelector('.megatorreElev-st'); if (s) s.textContent = 'Andar ' + rel.k + ' — ' + ROT[tipoAndar(rel.k)]; return; }
    const cont = (window.View3D && View3D._container) || document.body, h = R.hud = document.createElement('div');
    h.style.cssText = 'position:absolute;left:50%;top:84px;transform:translateX(-50%);z-index:60;background:rgba(15,23,42,.92);color:#e2e8f0;font:13px system-ui,sans-serif;padding:8px 12px;border-radius:10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:92%';
    const N = cfgDe(R.o).andares, sky = []; for (let k = 100; k < N; k += 100) sky.push(k);
    h.innerHTML = '🛗 <b>Elevador</b> <span class="megatorreElev-st">Andar ' + rel.k + '</span> · ir para <input class="megatorreElev-in" type="number" min="0" max="' + (N - 1) + '" style="width:80px"> <button type="button" class="btn btn-sm btn-primary megatorreElev-ir">Ir</button> <button type="button" class="btn btn-sm" data-k="0">Térreo</button>' + sky.slice(0, 9).map((k) => '<button type="button" class="btn btn-sm" data-k="' + k + '">' + k + '</button>').join('') + '<button type="button" class="btn btn-sm" data-k="' + (N - 1) + '">Topo</button>';
    cont.appendChild(h);
    const inp = h.querySelector('.megatorreElev-in'); inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { chamar(R, +inp.value); } });
    h.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; chamar(R, b.dataset.k != null ? +b.dataset.k : +inp.value); });
  }
  /** Inicia a viagem até o andar `alvo`. */
  function chamar(R, alvo) {
    const V = window.View3D, cf = cfgDe(R.o); if (!V || !V._camera || !Number.isFinite(alvo)) return false; alvo = Math.round(cl(alvo, 0, cf.andares - 1));
    const rel = relativo(R, V); if (alvo === rel.k) return false;
    const dist = Math.abs(alvo - rel.k) * cf.pe, dur = cl(dist / 10, 2.5, 12);
    R.viagem = { de: rel.k * cf.pe, para: alvo * cf.pe, t: 0, t0: performance.now(), dur, alvo };   /* [231ª] relógio real: a viagem dura dur s mesmo com poucos quadros por segundo */
    if (R.grupo) { liberar(R.grupo); R.grupo = null; R.andar = null; }   /* durante a viagem não há andar nenhum na cena — só a cabine */
    const T = R.T, K = R.K, P = new OD.Pecas(T, K); P.caixa(3, 0.1, 3, 0, 0, 0, K.pintado(0x52525b)); P.caixa(3, 0.1, 3, 0, 2.7, 0, K.pintado(0xd4d4d8)); [[3, 0.08, 0, 1.5], [3, 0.08, 0, -1.5], [0.08, 3, 1.5, 0], [0.08, 3, -1.5, 0]].forEach(([w, d, x, z]) => P.caixa(w, 2.6, d, x, 1.35, z, K.metal(0xa1a1aa, 0.3))); P.caixa(1.2, 0.04, 0.6, 0, 2.62, 0, K.emissor(0xfffbeb, 1.4));
    const cab = R.cabine = new T.Group(); P.finalizar(cab); cab.traverse((x) => { if (x.isMesh) x.material = Object.assign(x.material.clone ? x.material.clone() : x.material, {}); if (x.isMesh && x.material) x.material.side = T.DoubleSide; }); R.eng.scene.add(cab);
    if (V._vel) V._vel.y = 0; toast('🛗 Indo para o andar ' + alvo + ' (' + ROT[tipoAndar(alvo)] + ') — ' + dur.toFixed(0) + ' s');
    if (R.hud) { R.hud.remove(); R.hud = null; }
    return true;
  }
  function viajar(R, view, dt) {
    const v = R.viagem; v.t = Math.min(v.dur, Math.max(v.t + (dt || 0), (performance.now() - v.t0) / 1000)); const u = v.t / v.dur, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;   /* acelera e freia */
    const y = v.de + (v.para - v.de) * e, o = R.o, a = o.angulo || 0, c = view._camera;
    const lx = 0, lz = 0, wx = o.x + lx * Math.cos(a) - lz * Math.sin(a), wz = o.y + lx * Math.sin(a) + lz * Math.cos(a);
    c.x = wx; c.z = wz; c.y = (+o.elevacao || 0) + y + 0.3 + (view.EYE_HEIGHT || 1.65); if (view._vel) view._vel.y = 0; view._grounded = true;
    if (R.cabine) { R.cabine.position.set(wx, (+o.elevacao || 0) + y + 0.3, wz); R.cabine.rotation.y = -a; }
    if (v.t >= v.dur) { R.viagem = null; if (R.cabine) { liberar(R.cabine); R.cabine = null; } c.y = (+o.elevacao || 0) + v.para + 0.3 + (view.EYE_HEIGHT || 1.65); toast('🛗 Andar ' + v.alvo + ' — ' + ROT[tipoAndar(v.alvo)]); }
  }

  /* ─────────────────────────── piso ─────────────────────────── */
  function ganchoPiso() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._alturaPisoMt) return; M._alturaPisoMt = true; const orig = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) {
      const ign = ((opc && opc.ignorarTipos) || []).concat(['megatorre']), r = orig.call(this, map, x, z, Object.assign({}, opc || {}, { ignorarTipos: ign }));
      const n0 = (map && map.objects || []).length; let LT = M._memoAltura; if (!LT || LT.m !== map || LT.n !== n0 || performance.now() - LT.t > 2000) LT = M._memoAltura = { m: map, n: n0, t: performance.now(), ts: (map && map.objects || []).filter((o) => o.tipo === 'megatorre') };   /* [241ª] antes: filter nos 23 mil objetos a cada consulta de chão */
      const ts = LT.ts; if (!ts.length) return r;
      for (const o of ts) {
        const cf = cfgDe(o), a = o.angulo || 0, dx = x - o.x, dz = z - o.y, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a), lim = opc && opc.limite != null ? opc.limite : 0.3;
        const k = cl(Math.floor((lim - (+o.elevacao || 0) + 0.05) / cf.pe), 0, cf.andares - 1), s = secao(o, k);
        if (Math.abs(lx) <= s.W / 2 && Math.abs(lz) <= s.D / 2) return Math.max(r || 0, (+o.elevacao || 0) + k * cf.pe + 0.3);
      }
      return r;
    };
  }

  /* ─────────────────────────── painel e registro ─────────────────────────── */
  function painel(obj) {
    const c = cfgDe(obj), R = _rt.get(obj.id), N = c.andares;
    return '<div class="map-panel-section megatorreElev"><div class="map-panel-section-title">🏙️ Megatorre — ' + N + ' andares (' + (N * c.pe / 1000).toFixed(2) + ' km)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Andares (1–1000)</span><input id="megatorreElev-n" type="number" min="1" max="1000" value="' + N + '"></label><label class="map-panel-field"><span>Pé-direito (m)</span><input id="megatorreElev-pe" type="number" min="3" max="6" step="0.1" value="' + c.pe + '"></label></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="megatorreElev-rec"' + (c.recuos ? ' checked' : '') + ' style="width:auto"> <span>Recuos a cada 100 andares (−4 % por faixa)</span></label>'
      + '<div style="font-size:11px;opacity:.8">Andares técnicos a cada 30, sky lobbies a cada 100. De fora: só as 4 fachadas (vidro opaco) e a coroa. Dentro: só o andar da câmera é montado' + (R && R.andar != null ? ' — agora: andar ' + R.andar : '') + '. Elevador: entre na marcação laranja no centro do núcleo.</div>'
      + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="megatorreElev-ok">Aplicar</button><input id="megatorreElev-ir" type="number" min="0" max="' + (N - 1) + '" placeholder="andar" style="width:70px"><button type="button" class="btn btn-sm" id="megatorreElev-ira">🛗 Ir ao andar (3D)</button></div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s);
    q('#megatorreElev-ok') && q('#megatorreElev-ok').addEventListener('click', () => { const c = Object.assign({}, obj.megatorre || {}, { andares: Math.round(cl(+q('#megatorreElev-n').value || 1000, 1, 1000)), pe: cl(+q('#megatorreElev-pe').value || 4, 3, 6), recuos: q('#megatorreElev-rec').checked }); salvar({ megatorre: c, altura: +(c.andares * c.pe + 12).toFixed(1) }); });
    q('#megatorreElev-ira') && q('#megatorreElev-ira').addEventListener('click', () => { const R = _rt.get(obj.id), V = window.View3D; if (!R || !V || !V._camera) { toast('Abra o "Ver em 3D".', 'aviso'); return; } const a = obj.angulo || 0, c = V._camera; c.x = obj.x; c.z = obj.y; c.y = (+obj.elevacao || 0) + 0.3 + (V.EYE_HEIGHT || 1.65); if (!chamar(R, +q('#megatorreElev-ir').value)) toast('Já está nesse andar.'); void a; });
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('megatorre', { rotulo: 'Arranha-céu de até 1.000 andares (megatorre — fachada opaca, interior sob demanda)', categoria: 'cidade', especial: true, perfil: { w: 70, d: 70, h: 4012, y0: 0, color: 0x1f3a52 }, icone: '<path d="M9 22V6l3-4 3 4v16"/><path d="M7 22V10M17 22V10M5 22h14"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('megatorre', 'cidade');
  OD.registrar('megatorre', { rotulo: 'Megatorre (até 1.000 andares)', padrao: 'torre', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    torre: { rotulo: 'Megatorre 70 × 70 m — núcleo central, recuos, andares técnicos, sky lobbies', w: 70, d: 70, h: 4012, build: construir, depois, colisores: (W, D) => [[0, 0, W, D, 6]] },
  } });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  ganchoPiso(); document.addEventListener('DOMContentLoaded', ganchoPiso); setTimeout(ganchoPiso, 1800);
  /* [233ª] estruturas sólidas (window.Estruturas): fachadas por faixa de 100 andares (com a porta do lobby), cobertura, terraços dos recuos e a
     coroa — o gancho pousa no topo e o personagem não atravessa a pele de vidro (com "Colisão lateral com a parede" ligada). */
  function estruturas(o) {
    const cf = cfgDe(o), N = cf.andares, pe = cf.pe, Ht = N * pe, D = { paredes: [], blocos: [], lajes: [], raio: Math.hypot(+o.largura || 70, +o.profundidade || 70) / 2 + 30 };
    for (let f = 0; f * 100 < N; f++) {
      const k0 = f * 100, k1 = Math.min(N, k0 + 100), sc = secao(o, k0), w = sc.W / 2, d = sc.D / 2, y0 = k0 * pe, y1 = k1 * pe;
      D.paredes.push([-w, -d, w, -d, y0, y1, 0.3], [-w, -d, -w, d, y0, y1, 0.3], [w, -d, w, d, y0, y1, 0.3]);
      if (f === 0) D.paredes.push([-w, d, -5, d, y0, y1, 0.3], [5, d, w, d, y0, y1, 0.3], [-5, d, 5, d, pe, y1, 0.3]); else D.paredes.push([-w, d, w, d, y0, y1, 0.3]);
      if (k1 < N) { const s2 = secao(o, k1), w2 = s2.W / 2, d2 = s2.D / 2, y = k1 * pe + 0.6; D.lajes.push({ x: 0, z: (d + 0.2 + d2) / 2, w: sc.W + 0.4, d: d + 0.2 - d2, y }, { x: 0, z: -(d + 0.2 + d2) / 2, w: sc.W + 0.4, d: d + 0.2 - d2, y }, { x: (w + 0.2 + w2) / 2, z: 0, w: w + 0.2 - w2, d: s2.D, y }, { x: -(w + 0.2 + w2) / 2, z: 0, w: w + 0.2 - w2, d: s2.D, y }); }
    }
    const sT = secao(o, N - 1); D.lajes.push({ x: 0, z: 0, w: sT.W, d: sT.D, y: Ht }); D.blocos.push({ x: 0, z: 0, w: sT.W * 0.7, d: sT.D * 0.7, y0: Ht, y1: Ht + pe * 3 });
    return D;
  }
  if (window.Estruturas) Estruturas.registrar('megatorre', estruturas);
  window.MegaTorre = { estruturas, cfgDe, secao, tipoAndar, interior, runtimes: _rt, chamar: (id, k) => { const R = _rt.get(id); return R ? chamar(R, k) : false; }, relativo };
})();
