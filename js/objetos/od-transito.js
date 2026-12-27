/* =====================================================================================================================
 * [199ª] TRÂNSITO DA CIDADE (prompt 5, item 2) — carros que dirigem sozinhos e pedestres, lendo os semáforos antes de cruzar.
 *
 * GRAFO VIÁRIO: montado a partir dos objetos 'via-urbana' do mapa. Rua e avenida = ARESTAS (eixo = x local do objeto, pontas A e B);
 *   cruzamento = NÓ. Uma ponta de aresta a até 1,5 m da borda de um cruzamento fica ligada a ele, no eixo 'x' ou 'z' do cruzamento.
 *   Faixas (mão direita): rua 1 por sentido (centro a 1,75 m do eixo), avenida 2 por sentido (2,75 e 6,25 m). Lado da faixa: n = (−u_z, u_x)
 *   para o sentido A→B, −n para B→A. Limite: 40 km/h na rua, 60 km/h na avenida.
 * CONTROLADOR POR CRUZAMENTO: cada cruzamento com semáforos a até 20 m tem um ciclo único (58 s: verde 25, amarelo 4, vermelho 29); o eixo
 *   'z' roda defasado de 29 s, então os dois eixos alternam (quando um fecha, o outro abre). Os semáforos do mapa passam a seguir esse
 *   controlador: o veicular controla o eixo perpendicular ao braço (de coluna: o eixo para onde está virado) e o de pedestre fica verde
 *   quando os carros da rua que ele atravessa estão no vermelho. Cruzamento sem semáforo: quem chega espera o cruzamento esvaziar.
 * CARRO AUTÔNOMO (obj.veiculo.autonomo, caixa "Dirigir sozinho" no painel do carro): segue a faixa, freia pela curva v = √(2·b·d) até a
 *   linha de retenção quando o sinal está vermelho (ou amarelo sem distância para frear), mantém distância do carro da frente (mesma faixa,
 *   até 25 m) e para para pedestre na frente; no cruzamento segue reto (70 %) ou vira à direita (curva de Bézier quadrática entre as
 *   faixas); em rua sem saída faz o retorno. Quem você estiver dirigindo não é controlado pela IA.
 * PEDESTRE ('pedestre'): anda pela calçada a 1,3 m/s; na esquina espera o boneco verde (carros da rua a atravessar no vermelho), atravessa
 *   pela faixa zebrada e segue na calçada seguinte (ou volta, se não houver). Braços e pernas balançam ao andar.
 * HIBERNAÇÃO: carros e pedestres a mais de 400 m da câmera ficam parados.
 * [210ª] ÔNIBUS ('onibus', js/objetos/od-onibus.js) entram no mesmo laço: distância de seguimento pelo COMPRIMENTO de cada veículo —
 *   folga = L₁/2 + L₂/2 + 2 m (frente de quem segue + traseira de quem vai à frente; carro = 2,25 m de cada lado → 6,5 m entre centros,
 *   como antes); lateral = (W₁ + W₂)/2; a linha de retenção recua pela frente do veículo; o ônibus usa sempre a faixa da direita e escolhe
 *   a manobra no cruzamento pela ROTA da linha (ia.manobra: 'reto' | 'direita' | 'retorno', ver ODOnibus.manobra) em vez do sorteio;
 *   ODOnibus.limite(o, ia, dt) acrescenta a parada nos pontos de ônibus (aproximação, portas, embarque).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const CICLO = 58, DESLOC_Z = 29, SW = { rua: 3, avenida: 3.5, cruzamento: 3 };
  const agoraS = () => performance.now() / 1000;
  const estadoSem = (t) => (window.ODVias ? ODVias.estadoSemaforo(t) : 'verde');
  const mapa = () => (window.View3D && View3D._map) || null;
  const eixoX = (o) => { const a = o.angulo || 0; return { x: Math.cos(a), z: Math.sin(a) }; };   /* x local → mundo (rotation.y = −ângulo) */
  const hashId = (s) => { let h = 7; String(s || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 100003; }); return h; };

  // ─────────────────────────── grafo viário ───────────────────────────
  let G = null;
  function grafo() {
    const m = mapa(); if (!m) return null; const agora = performance.now(); if (G && G.mapa === m && agora - G.t < 1000) return G;   /* assinatura conferida 1× por segundo */
    const vias = (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'via-urbana') : (m.objects || [])).filter((o) => o.tipo === 'via-urbana');
    const sig = vias.map((o) => [o.id, o.modelo, o.x, o.y, o.angulo, o.largura, o.profundidade].join(':')).join('|') + '#' + (window.ODVias ? ODVias.semaforos.size : 0);
    if (G && G.sig === sig && G.mapa === m) { G.t = agora; return G; }
    const segs = [], cruz = [], emendas = [];
    vias.forEach((o) => {
      const mo = OD.modeloDe(o), d = OD.REG['via-urbana'].modelos[mo], W = +o.largura || d.w, D = +o.profundidade || d.d, u = eixoX(o);
      if (mo === 'cruzamento') cruz.push({ o, c: { x: o.x, z: o.y }, ex: u, ez: { x: -u.z, z: u.x }, W, D, segs: [], base: hashId(o.id) % CICLO, sem: false });
      else segs.push({ o, tipo: mo, A: { x: o.x - u.x * W / 2, z: o.y - u.z * W / 2 }, B: { x: o.x + u.x * W / 2, z: o.y + u.z * W / 2 }, u, n: { x: -u.z, z: u.x }, len: W, D, faixas: mo === 'avenida' ? [2.75, 6.25] : [1.75], sw: Math.min(SW[mo], D * 0.3), vmax: mo === 'avenida' ? 16.7 : 11.1, fim: { A: null, B: null } });
    });
    /* [379ª] "Sobre as coisas que você identificar nos testes, já use para aplicar correções". RUAS EM SEQUÊNCIA. CAUSA: só cruzamento ligava uma rua à outra; numa
       quadra feita de dois trechos todo carro fazia o retorno no meio dela, e o táxi chamado rodava para sempre, sem rota até quem chamou. Dois trechos iguais e
       em linha reta viram uma rua só (o ponto de ônibus que fica bem na emenda continua valendo dos dois lados). */
    { const idx = new Map(), fora = new Set(), ch = (x, z) => x + ',' + z, r = (v) => Math.round(v / 2);
      segs.forEach((s) => [s.A, s.B].forEach((p) => { const k = ch(r(p.x), r(p.z)), L = idx.get(k); if (L) L.push(s); else idx.set(k, [s]); }));
      const seguinte = (a, e) => { const P = a[e]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of idx.get(ch(r(P.x) + i, r(P.z) + j)) || []) {
        if (b === a || fora.has(b) || a.tipo !== b.tipo || Math.abs(a.D - b.D) > 0.3 || Math.abs(a.u.x * b.u.x + a.u.z * b.u.z) < 0.9995) continue;
        for (const [q, longe] of [[b.A, b.B], [b.B, b.A]]) { const dx = q.x - P.x, dz = q.z - P.z, ao = (longe.x - P.x) * a.u.x + (longe.z - P.z) * a.u.z; if (Math.abs(dx * a.u.x + dz * a.u.z) <= 1.5 && Math.abs(dx * a.n.x + dz * a.n.z) <= 0.3 && (e === 'B' ? ao > 1 : ao < -1)) return { b, ao: Math.abs(ao) }; }
      } return null; };
      segs.forEach((a) => { if (fora.has(a)) return; ['B', 'A'].forEach((e) => { for (let q; (q = seguinte(a, e));) { fora.add(q.b); a.len += q.ao; if (e === 'B') a.B = { x: a.A.x + a.u.x * a.len, z: a.A.z + a.u.z * a.len }; else a.A = { x: a.B.x - a.u.x * a.len, z: a.B.z - a.u.z * a.len }; } }); });
      if (fora.size) { const v = segs.filter((s) => !fora.has(s)); segs.length = 0; v.forEach((s) => segs.push(s)); }
    }
    const local = (C, p) => { const dx = p.x - C.c.x, dz = p.z - C.c.z; return { x: dx * C.ex.x + dz * C.ex.z, z: dx * C.ez.x + dz * C.ez.z }; };
    segs.forEach((s) => ['A', 'B'].forEach((ponta) => {
      const P = s[ponta]; cruz.forEach((C) => { const l = local(C, P); if (Math.abs(l.x) <= C.W / 2 + 1.5 && Math.abs(l.z) <= C.D / 2 + 1.5) { const eixo = Math.abs(s.u.x * C.ex.x + s.u.z * C.ex.z) > 0.7 ? 'x' : 'z', lado = eixo === 'x' ? Math.sign(l.x) || 1 : Math.sign(l.z) || 1; s.fim[ponta] = { C, eixo, lado }; C.segs.push({ s, ponta, eixo, lado }); } });
    }));
    /* [379ª] ruas encostadas pela ponta que não são iguais ou fazem uma curva (rua que vira avenida, dois trechos em ângulo): a emenda é um cruzamento de tamanho
       zero, sem sinal e sem preferência */
    const pontas = []; segs.forEach((s) => ['A', 'B'].forEach((ponta) => { if (!s.fim[ponta]) pontas.push({ s, ponta, P: s[ponta], h: ponta === 'B' ? s.u : { x: -s.u.x, z: -s.u.z } }); }));
    pontas.forEach((a) => {
      if (a.s.fim[a.ponta]) return; let mel = null, bd = 2.5; pontas.forEach((b) => { if (b.s === a.s || b.s.fim[b.ponta]) return; const d = Math.hypot(a.P.x - b.P.x, a.P.z - b.P.z); if (d < bd && a.h.x * b.h.x + a.h.z * b.h.z < 0.2) { bd = d; mel = b; } }); if (!mel) return;
      const C = { o: { id: 'emenda' }, c: { x: (a.P.x + mel.P.x) / 2, z: (a.P.z + mel.P.z) / 2 }, ex: a.h, ez: { x: -a.h.z, z: a.h.x }, W: 0.1, D: 0.1, segs: [], base: 0, sem: false, emenda: true };
      [[a, -1], [mel, 1]].forEach(([q, lado]) => { q.s.fim[q.ponta] = { C, eixo: 'x', lado }; C.segs.push({ s: q.s, ponta: q.ponta, eixo: 'x', lado }); }); emendas.push(C);
    });
    /* semáforos → controlador do cruzamento mais próximo */
    const S = window.ODVias ? [...ODVias.semaforos] : [];
    S.forEach((sm) => {
      const o = sm.obj; let melhor = null, bd = 20; cruz.forEach((C) => { const d = Math.hypot(o.x - C.c.x, o.y - C.c.z); if (d < bd) { bd = d; melhor = C; } }); if (!melhor) return;
      const C = melhor, a = o.angulo || 0, mo = OD.modeloDe(o), braco = { x: Math.cos(a), z: Math.sin(a) }, frente = { x: -Math.sin(a), z: Math.cos(a) };
      const par = (v) => (Math.abs(v.x * C.ex.x + v.z * C.ex.z) > 0.7 ? 'x' : 'z'), outro = (e) => (e === 'x' ? 'z' : 'x');
      const eixo = mo === 'veicular' ? outro(par(braco)) : mo === 'coluna' ? par(frente) : outro(par(frente));
      sm.fase = C.base + (eixo === 'z' ? DESLOC_Z : 0); sm.cruz = C; C.sem = true;
    });
    G = { sig, segs, cruz, emendas, mapa: m, t: agora }; return G;
  }
  /** Estado do sinal para quem anda no eixo 'x' ou 'z' do cruzamento. */
  const estadoEixo = (C, eixo) => (C.sem ? estadoSem(agoraS() + C.base + (eixo === 'z' ? DESLOC_Z : 0)) : 'verde');
  const pontoFaixa = (s, dir, k, t) => { const off = s.faixas[Math.min(k, s.faixas.length - 1)] * dir; return { x: s.A.x + s.u.x * t + s.n.x * off, z: s.A.z + s.u.z * t + s.n.z * off }; };
  function projetar(s, x, z) { const dx = x - s.A.x, dz = z - s.A.z; return { t: dx * s.u.x + dz * s.u.z, l: dx * s.n.x + dz * s.n.z }; }
  function segDe(Gr, x, z) { let melhor = null, bd = 1e9; Gr.segs.forEach((s) => { const p = projetar(s, x, z); if (p.t < -1 || p.t > s.len + 1 || Math.abs(p.l) > s.D / 2 + 1) return; const d = Math.abs(p.l); if (d < bd) { bd = d; melhor = { s, p }; } }); return melhor; }
  /** Curva de Bézier quadrática amostrada (comprimento acumulado) para atravessar o cruzamento. */
  function bezier(p0, c, p1) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t; pts.push({ x: a * p0.x + b * c.x + d * p1.x, z: a * p0.z + b * c.z + d * p1.z }); } return polilinha(pts); }
  function polilinha(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return { pts, L, total: L[L.length - 1] }; }
  function noCaminho(C, d) { const { pts, L } = C; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = cl((d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), 0, 1); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * f, hx: pts[i].x - pts[i - 1].x, hz: pts[i].z - pts[i - 1].z }; }
  /** [251ª] Velocidade da curva pelo menor raio do caminho: v = √(a_lat · R), a_lat = 3,2 m/s² (curva confortável em cruzamento). */
  function velCurva(C) {
    const p = C.pts; let R = 1e9;
    for (let i = 1; i < p.length - 1; i++) { const a = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z), b = Math.hypot(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z), c = Math.hypot(p[i + 1].x - p[i - 1].x, p[i + 1].z - p[i - 1].z), ar = Math.abs((p[i].x - p[i - 1].x) * (p[i + 1].z - p[i - 1].z) - (p[i].z - p[i - 1].z) * (p[i + 1].x - p[i - 1].x)) / 2; if (ar > 1e-6) R = Math.min(R, a * b * c / (4 * ar)); }
    return R > 1e8 ? 99 : cl(Math.sqrt(3.2 * R), 2.5, 14);
  }
  /** [251ª] Lado da curva para a seta: +1 direita, −1 esquerda, 0 reto (soma dos produtos vetoriais ao longo do caminho). */
  function ladoCurva(C) { const p = C.pts; let s = 0; for (let i = 1; i < p.length - 1; i++) s += (p[i].x - p[i - 1].x) * (p[i + 1].z - p[i].z) - (p[i].z - p[i - 1].z) * (p[i + 1].x - p[i].x); return Math.abs(s) < 0.5 ? 0 : Math.sign(s); }
  function interseccao(p, h, q, k) { const den = h.x * k.z - h.z * k.x; if (Math.abs(den) < 1e-6) return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }; const t = ((q.x - p.x) * k.z - (q.z - p.z) * k.x) / den; return { x: p.x + h.x * t, z: p.z + h.z * t }; }

  // ─────────────────────────── carros autônomos ───────────────────────────
  const autonomo = (o) => (o.tipo === 'caminhao-lixo' ? !!(window.CaminhaoLixo && CaminhaoLixo.naRua(o)) /* [281ª] caminhão de lixo pelas ruas (robô motorista) */ : o.tipo === 'onibus' ? !(o.onibus && o.onibus.ativo === false) : !!(o.veiculo && o.veiculo.autonomo) || !!o._taxiCorrida || !!o._rodandoSozinho || !!o._rotaDest);   /* [260ª] _rotaDest: veículo com destino (ODRota — unidades móveis de jornalismo) */   /* [210ª] ônibus: dirige sozinho por padrão; [258ª] táxi chamado (ODTaxi) */
  const EXT_CARRO = { f: 2.25, t: 2.25, w: 1.8 };   /* [210ª] meia-frente, meia-traseira e largura (m) de um carro */
  const extensao = (o) => (o.tipo === 'onibus' && window.ODOnibus ? ODOnibus.extensao(o) : o.tipo === 'caminhao-lixo' && window.CaminhaoLixo ? CaminhaoLixo.extensao(o) /* [281ª] */ : EXT_CARRO);
  function iniciarCarro(Gr, o) {
    const r = segDe(Gr, o.x, o.y); if (!r) return null; const a = o.angulo || 0, h = { x: Math.cos(a), z: Math.sin(a) }, dir = h.x * r.s.u.x + h.z * r.s.u.z >= 0 ? 1 : -1;
    let k = 0, bd = 1e9; r.s.faixas.forEach((f, i) => { const d = Math.abs(r.p.l - f * dir); if (d < bd) { bd = d; k = i; } });
    return { s: r.s, dir, k, t: cl(r.p.t, 0, r.s.len), modo: 'via', v: 0 };
  }
  function escolherSaida(Gr, ia) {
    const fim = ia.s.fim[ia.dir > 0 ? 'B' : 'A']; if (!fim) return null; const C = fim.C, entra = fim;
    const ops = C.segs.filter((x) => x.s !== ia.s), reto = ops.find((x) => x.eixo === entra.eixo && x.lado === -entra.lado);
    const hin = { x: ia.s.u.x * ia.dir, z: ia.s.u.z * ia.dir }, direita = ops.find((x) => { if (x.eixo === entra.eixo) return false; const hout = { x: x.s.u.x * (x.ponta === 'A' ? 1 : -1), z: x.s.u.z * (x.ponta === 'A' ? 1 : -1) }; return hin.x * hout.z - hin.z * hout.x > 0; });   /* produto vetorial > 0 = vira para a direita (y para cima, z para baixo na tela) */
    const podeVirar = direita && ia.k === ia.s.faixas.length - 1;   /* só a faixa da direita converge à direita */
    /* [210ª] linha de ônibus: manobra da rota (determinística), com reserva fixa reto → direita → retorno */
    const pref = C.emenda ? 'reto' : ia.manobra ? ia.manobra(C) : null;   /* [379ª] na emenda só se segue em frente (não gasta manobra da linha do ônibus) */
    if (pref) { const ordem = pref === 'direita' ? ['direita', 'reto', 'retorno'] : pref === 'retorno' ? ['retorno'] : ['reto', 'direita', 'retorno']; for (const mn of ordem) { if (mn === 'reto' && reto) return { C, saida: reto }; if (mn === 'direita' && podeVirar) return { C, saida: direita }; if (mn === 'retorno') return { C, saida: null }; } }
    let saida = Math.random() < 0.7 || !podeVirar ? (reto || (podeVirar ? direita : null)) : direita; if (!saida) return { C, saida: null };
    return { C, saida };
  }
  function planejarTravessia(Gr, ia) {
    const pin = pontoFaixa(ia.s, ia.dir, ia.k, ia.dir > 0 ? ia.s.len : 0), hin = { x: ia.s.u.x * ia.dir, z: ia.s.u.z * ia.dir }, esc = escolherSaida(Gr, ia);
    if (!esc || !esc.saida) {   /* sem saída (ou cruzamento sem continuação): retorno */
      const nd = -ia.dir, pout = pontoFaixa(ia.s, nd, ia.k, ia.dir > 0 ? ia.s.len : 0), r = 2 + ia.s.faixas[Math.min(ia.k, ia.s.faixas.length - 1)] * 0.9, c = { x: (pin.x + pout.x) / 2 + hin.x * r, z: (pin.z + pout.z) / 2 + hin.z * r };   /* faixa de fora faz o arco maior (os retornos não se cruzam) */
      return { cam: bezier(pin, c, pout), prox: { s: ia.s, dir: nd, k: ia.k, t: ia.dir > 0 ? ia.s.len : 0 }, C: esc && esc.C };
    }
    const x = esc.saida, nd = x.ponta === 'A' ? 1 : -1, k = (ia.direita || x.eixo !== esc.C.segs.find((q) => q.s === ia.s).eixo) ? x.s.faixas.length - 1 : Math.min(ia.k, x.s.faixas.length - 1),   /* [210ª] ia.direita (ônibus): sempre a faixa da direita */ t0 = x.ponta === 'A' ? 0 : x.s.len, pout = pontoFaixa(x.s, nd, k, t0), hout = { x: x.s.u.x * nd, z: x.s.u.z * nd };
    const cam = Math.abs(hin.x * hout.x + hin.z * hout.z) > 0.9 ? polilinha([pin, pout]) : bezier(pin, interseccao(pin, hin, pout, { x: -hout.x, z: -hout.z }), pout);
    return { cam, prox: { s: x.s, dir: nd, k, t: t0 }, C: esc.C };
  }
  const lerpV = (a, b, t) => a + (b - a) * t;   /* [239ª] */
  /** parado de vez: não anda sozinho nem está sendo dirigido (ou é o táxi esperando o passageiro) */
  const estacionado = (q, ctrl) => q !== ctrl && Math.abs(q._velocidade || 0) < 0.15 && (!autonomo(q) || !!(q._taxiCorrida && /esperando|chegou/.test(q._taxiCorrida.fase || '')));
  /**
   * [379ª] CONTORNAR QUEM ESTÁ ESTACIONADO na faixa. CAUSA de o ônibus da linha parar para sempre: um carro que não anda sozinho (o táxi livre, um carro deixado
   * pela pessoa), parado na faixa, valia como fila, e quem vinha atrás esperava uma fila que nunca anda. Agora sai para a esquerda, passa a 40 cm dele e volta
   * para a faixa, se ninguém vier de frente. Fila de semáforo, ônibus no ponto e carro que anda sozinho continuam sendo esperados.
   * O lugar do estacionado é medido na linha da faixa: a de agora ou, no cruzamento, a da rua em que se vai entrar.
   * ia.dv = deslocamento para a esquerda (m). Devolve { q: o estacionado, v: velocidade máxima } ou null.
   */
  function contornar(o, ia, eo, carros, ctrl, dt) {
    const x = ia.modo === 'cruz' ? ia.prox : ia, dv = ia.dv || 0; if (!x || !x.s) return null; const b = pontoFaixa(x.s, x.dir, x.k, x.t), ux = x.s.u.x * x.dir, uz = x.s.u.z * x.dir, falta0 = ia.modo === 'cruz' ? Math.max(0, ia.cam.total - ia.d) : 0;
    const em = (q) => { const dx = q.x - b.x, dz = q.y - b.z; return { f: dx * ux + dz * uz + falta0, l: -dx * uz + dz * ux }; }; let alvo = null, bf = 1e9;
    carros.forEach((q) => {
      if (q === o || !estacionado(q, ctrl)) return; const p = em(q), eq = extensao(q), lat = (eo.w + eq.w) / 2;
      if (p.f < -(eo.t + eq.f + 1) || p.f > eo.f + eq.t + 16 || p.l > lat + 0.4 || p.l < -lat || p.f > bf) return; bf = p.f; alvo = { q, f: p.f, quer: lat + 0.4 - p.l, folga: eo.f + eq.t + 1 };
    });
    let quer = 0; if (alvo) {
      quer = Math.min(5, alvo.quer); const vem = carros.some((q) => { if (q === o || q === alvo.q || Math.abs(q._velocidade || 0) < 0.15) return false; const p = em(q), c = ux * Math.cos(q.angulo || 0) + uz * Math.sin(q.angulo || 0); return c < -0.5 && p.f > -3 && p.f < 45 && Math.abs(p.l + quer) < (eo.w + extensao(q).w) / 2 + 0.4; });
      if (vem && dv < quer * 0.5) { ia.dvv = 0; return { q: alvo.q, v: alvo.f < alvo.folga + 1 ? -1 : Math.sqrt(2 * 3 * Math.max(0, alvo.f - alvo.folga - 1)) }; }   /* vem alguém: espera atrás dele */
    }
    const v = Math.abs(ia.v || 0), passo = Math.min(1.6, Math.max(0.5, v * 0.55)) * dt, travado = (ia.tPar = v > 0.05 ? 0 : (ia.tPar || 0) + dt) > 2, d = v > 0.05 || (alvo && alvo.f < alvo.folga + 2) || (travado && !alvo) ? cl(quer - dv, -passo, passo) : 0;   /* travado de frente com alguém no meio da ultrapassagem: volta para a faixa e libera a passagem */
    ia.dv = Math.max(0, dv + d); ia.dvv = d / Math.max(dt, 1e-3);
    if (!alvo) return null; const falta = quer - ia.dv; return { q: alvo.q, v: falta <= 0.35 || alvo.f <= 0 ? 6 : alvo.f < alvo.folga + 1.5 ? 0.9 : Math.max(1.5, Math.min(6, (alvo.f - alvo.folga) * 0.8)) };
  }
  const _ia = new Map();   /* id do carro → estado da IA */
  function quadroCarros(Gr, dt, cp, eng) {
    const m = mapa(), carros = (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro', 'onibus', 'caminhao-lixo') : (m.objects || [])).filter((o) => o.tipo === 'carro' || o.tipo === 'onibus' || o.tipo === 'caminhao-lixo'),   /* [281ª] + caminhão de lixo */   /* [210ª] ônibus no mesmo trânsito */ peds = [..._peds.values()].concat(window.ODServicos && ODServicos.obstaculos ? ODServicos.obstaculos() : [], window.ODPassagem && ODPassagem.obstaculos ? ODPassagem.obstaculos() : []);   /* [205ª] cancela da passagem de nível */   /* [201ª] robôs de serviço também são "pedestres" para os carros */
    const ctrl = window.View3D && View3D._carroControlado;
    carros.forEach((o) => {
      if (!autonomo(o) || o === ctrl) { _ia.delete(o.id); return; }
      const est = window.ObjDetVeiculos && ObjDetVeiculos.estadoDe(o); if (est && (est.nivel >= 3 || est.queimado)) { o._velocidade = 0; return; }   /* motor inutilizado */
      if (cp && Math.hypot(o.x - cp.x, o.y - cp.z) > 400) return;   /* hibernando */
      let ia = _ia.get(o.id); if (!ia || ia.sig !== Gr.sig) { ia = iniciarCarro(Gr, o); if (!ia) return; ia.sig = Gr.sig; _ia.set(o.id, ia);
        if (o.tipo === 'onibus') { ia.direita = true; ia.k = ia.s.faixas.length - 1; ia.manobra = (C) => (window.ODOnibus ? ODOnibus.manobra(o, C) : null); } }   /* [210ª] ônibus: faixa da direita + rota */
      if (o.tipo !== 'onibus') { const T_ = o._taxiCorrida && window.ODTaxi ? ODTaxi : null, RD_ = !T_ && o._rotaDest && window.ODRota ? ODRota : null; ia.manobra = T_ ? (C) => T_.manobra(o, C, ia) : RD_ ? (C) => RD_.manobra(o, C, ia) : null; ia.direita = !!(T_ || RD_); }   /* [260ª] + rota até um destino (ODRota) */   /* [258ª] táxi: manobras da rota planejada (Dijkstra no grafo) e faixa da direita */
      let vmax = ia.s.vmax, x, z, hx, hz; const eo = extensao(o);
      /* carro da frente (mesma direção, até 25 m, menos de 1,6 m de lado) e pedestre na frente */
      const h0 = { x: Math.cos(o.angulo || 0), z: Math.sin(o.angulo || 0) }, volta = contornar(o, ia, eo, carros, ctrl, dt); if (volta) vmax = volta.v < 0 ? -1 : Math.min(vmax, volta.v);
      carros.forEach((q) => { if (q === o) return; const est = estacionado(q, ctrl); if (est && (ia.modo === 'cruz' || (volta && q === volta.q))) return; if (ia.modo === 'cruz' && !est && Math.abs(q._velocidade || 0) < 0.15) { const qi = _ia.get(q.id); if (qi && qi.modo === 'via' && !(ia.prox && qi.s === ia.prox.s && qi.dir === ia.prox.dir)) return; }   /* [379ª] quem já está no cruzamento termina a manobra: o outro, parado na faixa dele, está esperando. Antes os dois se esperavam para sempre */ const eq = extensao(q), folga = eo.f + eq.t + 2, lat = (eo.w + eq.w) / 2;   /* [210ª] folga = L₁/2 + L₂/2 + 2 m (carro × carro = 6,5 m) */
        const dx = q.x - o.x, dz = q.y - o.y, fr = dx * h0.x + dz * h0.z, la = Math.abs(-dx * h0.z + dz * h0.x); if (fr > 0 && fr < folga + 18.5 && la < lat) { vmax = Math.min(vmax, Math.sqrt(2 * 5 * Math.max(0, fr - folga))); if (fr < folga - 0.3) vmax = -1; } if (est) return; const dd = Math.hypot(dx, dz), contra /* [205ª] mão contrária passando ao lado não trava os dois */ = h0.x * Math.cos(q.angulo || 0) + h0.z * Math.sin(q.angulo || 0) < -0.7 && la > lat + 0.4; if (dd < folga + 1 && fr > dd * 0.35 && !contra) vmax = dd < folga - 0.7 ? -1 : Math.min(vmax, 2); });   /* raio de segurança (curvas e retornos: o da frente pode não estar na mesma reta) */   /* curva de frenagem até 6,5 m entre centros; colado: não avança */
      peds.forEach((P) => { const dx = P.o.x - o.x, dz = P.o.y - o.y, fr = dx * h0.x + dz * h0.z, la = Math.abs(-dx * h0.z + dz * h0.x); if (fr > 0 && fr < eo.f + 6.75 && la < eo.w / 2 + 1.1) vmax = 0; });
      if (o._taxiCorrida && window.ODTaxi) { const lt = ODTaxi.limite(o, ia, dt); if (lt != null) vmax = lt < 0 ? -1 : (vmax < 0 ? vmax : Math.min(vmax, lt)); }   /* [258ª] táxi: para no passageiro e no destino */
      if (o._rotaDest && !o._taxiCorrida && window.ODRota) { const lr = ODRota.limite(o, ia, dt); if (lr != null) vmax = lr < 0 ? -1 : (vmax < 0 ? vmax : Math.min(vmax, lr)); }   /* [260ª] para no destino */
      if (o.tipo === 'caminhao-lixo' && window.CaminhaoLixo) { const lc = CaminhaoLixo.limite(o, ia, dt); if (lc != null) vmax = lc < 0 ? -1 : (vmax < 0 ? vmax : Math.min(vmax, lc)); }   /* [281ª] coleta, pedestre/você na frente */
      if (o.tipo === 'onibus' && window.ODOnibus) { const lb = ODOnibus.limite(o, ia, dt); if (lb != null) vmax = lb < 0 ? -1 : (vmax < 0 ? vmax : Math.min(vmax, lb)); }   /* [210ª] pontos de ônibus */
      if (ia.modo === 'via') {
        const d = ia.dir > 0 ? ia.s.len - ia.t : ia.t, fim = ia.s.fim[ia.dir > 0 ? 'B' : 'A'];
        if (fim && !fim.C.emenda) { const e = estadoEixo(fim.C, fim.eixo), parar = e === 'vermelho' || (e === 'amarelo' && d > ia.v * ia.v / (2 * 4) + 1); const eixoQ = (q) => (q.s && Math.abs(q.s.u.x * fim.C.ex.x + q.s.u.z * fim.C.ex.z) > 0.7 ? 'x' : 'z'), ocupado = [..._ia.values()].some((q) => q !== ia && q.modo === 'cruz' && q.C === fim.C && (!fim.C.sem || eixoQ(q) !== fim.eixo));   /* cruzamento ainda com carro do outro eixo: espera esvaziar */ if ((parar || ocupado) && d > eo.f - 0.6) vmax = Math.min(vmax, Math.sqrt(2 * 3 * Math.max(0, d - 0.8 - eo.f)));   /* [210ª] a frente do ônibus fica atrás da linha de retenção; [379ª] 80 cm antes da faixa de pedestre (quem já passou da linha termina de atravessar) */ ia.sinal = e; }
        /* [251ª] a manobra do cruzamento é escolhida 40 m antes: o carro freia até a velocidade da curva (√(a·R)) e liga a seta a 30 m */
        if (d < 40 && !ia.plano) {   /* [258ª] também ônibus e rua sem saída: freia antes do retorno (antes fazia o retorno a 40 km/h e o ônibus não conseguia parar no ponto logo depois) */ ia.plano = planejarTravessia(Gr, ia); ia.plano.vc = velCurva(ia.plano.cam); ia.plano.seta = ladoCurva(ia.plano.cam); }
        if (ia.plano && vmax >= 0) vmax = Math.min(vmax, Math.sqrt(ia.plano.vc * ia.plano.vc + 2 * 2.8 * Math.max(0, d - 1.5)));
        o._seta = ia.plano && d < 30 ? ia.plano.seta : 0;
        ia.v = vmax < 0 ? 0 : ia.v < vmax ? Math.min(vmax, ia.v + 2.5 * dt) : Math.max(vmax, ia.v - 9 * dt);
        ia.t += ia.dir * ia.v * dt;
        if ((ia.dir > 0 && ia.t >= ia.s.len) || (ia.dir < 0 && ia.t <= 0)) { ia.t = ia.dir > 0 ? ia.s.len : 0; const pl = ia.plano || planejarTravessia(Gr, ia); ia.plano = null; ia.vc = pl.vc != null ? pl.vc : velCurva(pl.cam); ia.seta = pl.seta != null ? pl.seta : ladoCurva(pl.cam); ia.modo = 'cruz'; ia.cam = pl.cam; ia.prox = pl.prox; ia.C = pl.C; ia.d = 0; }
        const p = pontoFaixa(ia.s, ia.dir, ia.k, ia.t); x = p.x; z = p.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir;
      }
      if (ia.modo === 'cruz') {
        const curva = ia.cam.total > 0 && Math.abs(ia.cam.pts[0].x - ia.cam.pts[ia.cam.pts.length - 1].x) > 0.5 && Math.abs(ia.cam.pts[0].z - ia.cam.pts[ia.cam.pts.length - 1].z) > 0.5;
        const lim = Math.min(vmax, curva ? (ia.vc || 6) : Math.min(ia.s.vmax, ia.vc || 99));   /* [258ª] retorno (começo e fim no mesmo x ou z) também respeita a velocidade da curva */ o._seta = ia.seta || 0; ia.v = lim < 0 ? 0 : ia.v < lim ? Math.min(lim, ia.v + 2.5 * dt) : Math.max(lim, ia.v - 9 * dt); ia.d += ia.v * dt;
        if (ia.d >= ia.cam.total) { Object.assign(ia, ia.prox, { modo: 'via' }); ia.C = null; const p = pontoFaixa(ia.s, ia.dir, ia.k, ia.t); x = p.x; z = p.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir; }
        else { const p = noCaminho(ia.cam, ia.d), pa = noCaminho(ia.cam, Math.max(0, ia.d - 1.2)), pb = noCaminho(ia.cam, Math.min(ia.cam.total, ia.d + 1.2)); x = p.x; z = p.z; hx = pb.x - pa.x; hz = pb.z - pa.z; if (Math.hypot(hx, hz) < 1e-3) { hx = p.hx; hz = p.hz; } }   /* [251ª] direção pela diferença central: o carro gira suave na curva (sem degraus a cada vértice) */
      }
      if (ia.dv > 0.001 && Math.hypot(hx, hz) > 1e-6) { const n = Math.hypot(hx, hz), ux = hx / n, uz = hz / n, g = cl((ia.dvv || 0) / Math.max(ia.v, 0.8), -0.5, 0.5); x += uz * ia.dv; z -= ux * ia.dv; hx = ux + uz * g; hz = uz - ux * g; }   /* [379ª] contornando um carro estacionado: sai para a esquerda e volta, com o carro virado para onde vai */
      if (window.PerseguicaoPolicial && PerseguicaoPolicial.ativo) { const f = PerseguicaoPolicial.encostar(o) || 0; ia.enc = (ia.enc || 0) + (f - (ia.enc || 0)) * Math.min(1, dt * 1.5); }   /* [239ª] sirene da viatura: encosta à direita e reduz */
      else if (ia.enc) ia.enc = Math.max(0, ia.enc - dt);
      if (ia.enc > 0.01) { if (ia.modo === 'via') { const lim = lerpV(ia.s.vmax, 1.5, ia.enc); if (ia.v > lim) { ia.t -= ia.dir * (ia.v - lim) * dt; ia.v = lim; const p = pontoFaixa(ia.s, ia.dir, ia.k, ia.t); x = p.x; z = p.z; } } x += -hz * ia.enc * 1.4; z += hx * ia.enc * 1.4; }
      const ang = Math.atan2(hz, hx), dAng = ((ang - (o.angulo || 0) + Math.PI * 3) % TAU) - Math.PI;
      o.x = x; o.y = z; o.angulo = (o.angulo || 0) + dAng; o._velocidade = ia.v; o._direcao = cl(dAng / Math.max(dt, 1e-3) * 0.25, -0.5, 0.5);
      /* [251ª] dinâmica para a carroceria: aceleração longitudinal (arfagem) e centrípeta v·ω (rolagem) */
      o._acel = cl((ia.v - (ia.vAnt != null ? ia.vAnt : ia.v)) / Math.max(dt, 1e-3), -10, 6); ia.vAnt = ia.v; ia.lat = (ia.lat || 0) + (cl(ia.v * dAng / Math.max(dt, 1e-3), -12, 12) - (ia.lat || 0)) * Math.min(1, dt * 6); o._lateral = ia.lat; o._freando = vmax < ia.v + 0.1 && ia.v < (ia.s.vmax - 0.5);
    });
  }

  // ─────────────────────────── pedestres ───────────────────────────
  const _peds = new Map();   /* id → { o, g, pernas, bracos, fase, ia } */
  const ROUPAS = { azul: [0x2563eb, 0x1f2937], vermelha: [0xdc2626, 0x374151], verde: [0x16a34a, 0x1e3a8a], amarela: [0xeab308, 0x334155], branca: [0xf1f5f9, 0x0f172a] };
  function boneco(P, c, roupa) {
    const { K } = c, [cam, cal] = ROUPAS[roupa] || ROUPAS.azul, pele = K.pintado([0xe0b48f, 0x8d5a3b, 0xc68b62][hashId(c.obj.id) % 3]);
    const pernas = [-1, 1].map((s) => P.sub(0, 0.92, s * 0.1, { parte: 'perna' }, (Q) => { Q.caixa(0.13, 0.86, 0.14, 0, -0.43, 0, Q.K.pintado(cal)); Q.caixa(0.24, 0.08, 0.12, 0.05, -0.88, 0, Q.K.plastico(0x111111)); }));
    P.caixa(0.24, 0.6, 0.38, 0, 1.24, 0, K.pintado(cam)); P.caixa(0.22, 0.14, 0.36, 0, 0.95, 0, K.pintado(cal));
    const bracos = [-1, 1].map((s) => P.sub(0, 1.5, s * 0.24, { parte: 'braco' }, (Q) => { Q.caixa(0.1, 0.58, 0.1, 0, -0.29, 0, Q.K.pintado(cam)); Q.caixa(0.09, 0.09, 0.09, 0, -0.6, 0, pele); }));
    P.caixa(0.08, 0.08, 0.08, 0, 1.58, 0, pele); P.esfera(0.12, 0, 1.74, 0, pele, { seg: 12, segV: 8 }); P.esfera(0.125, -0.01, 1.78, 0, K.plastico(hashId(c.obj.id) % 2 ? 0x1f1308 : 0x3b2414), { seg: 12, segV: 8, thetaL: Math.PI / 2 });
    return { pernas, bracos };
  }
  function iniciarPed(Gr, o) {
    const r = segDe(Gr, o.x, o.y); if (!r) return null; const s = r.s, lado = Math.sign(r.p.l) || 1, a = o.angulo || 0, dir = Math.cos(a) * s.u.x + Math.sin(a) * s.u.z >= 0 ? 1 : -1;
    return { s, lado, dir, t: cl(r.p.t, 0, s.len), modo: 'calcada', off: lado * (s.D / 2 - s.sw / 2) };
  }
  const pontoCalcada = (ia) => ({ x: ia.s.A.x + ia.s.u.x * ia.t + ia.s.n.x * ia.off, z: ia.s.A.z + ia.s.u.z * ia.t + ia.s.n.z * ia.off });
  function planejarPed(ia) {
    const fim = ia.s.fim[ia.dir > 0 ? 'B' : 'A']; if (!fim) return null; const C = fim.C, entra = fim;
    const reto = C.segs.find((x) => x.s !== ia.s && x.eixo === entra.eixo && x.lado === -entra.lado); if (!reto) return null;
    if (C.emenda) {   /* [379ª] a calçada continua na rua seguinte, do mesmo lado */
      const p0 = pontoCalcada(ia), s = reto.s, l = Math.sign((p0.x - s.A.x) * s.n.x + (p0.z - s.A.z) * s.n.z) || 1, pr = { s, dir: reto.ponta === 'A' ? 1 : -1, t: reto.ponta === 'A' ? 0 : s.len, off: l * (s.D / 2 - s.sw / 2), lado: l }; return { C, direto: true, cam: polilinha([p0, pontoCalcada(pr)]), prox: pr };
    }
    /* coordenadas locais do cruzamento: anda no eixo e (x ou z), de −lado para +lado; lateral = sinal do lado da calçada */
    const p0 = pontoCalcada(ia), l0 = { x: (p0.x - C.c.x) * C.ex.x + (p0.z - C.c.z) * C.ex.z, z: (p0.x - C.c.x) * C.ez.x + (p0.z - C.c.z) * C.ez.z };
    const ehX = entra.eixo === 'x', Wl = ehX ? C.W : C.D, Dl = ehX ? C.D : C.W, sw = SW.cruzamento, sg = -entra.lado, lat = ehX ? l0.z : l0.x, sl = Math.sign(lat) || 1;
    const canto = sl * (Dl / 2 - sw / 2), zz = canto;   /* [379ª] a faixa fica entre as calçadas das esquinas: atravessa em linha reta */
    const loc = [[-sg * (Wl / 2 - sw / 2), canto], [-sg * (Wl / 2 - sw), zz], [sg * (Wl / 2 - sw), zz], [sg * (Wl / 2 - sw / 2), canto]];
    const mundo = (a, b) => { const lx = ehX ? a : b, lz = ehX ? b : a; return { x: C.c.x + C.ex.x * lx + C.ez.x * lz, z: C.c.z + C.ex.z * lx + C.ez.z * lz }; };
    const outraVia = ehX ? 'z' : 'x';   /* a rua atravessada anda no outro eixo */
    const nd = reto.ponta === 'A' ? 1 : -1, pr = { s: reto.s, dir: nd, t: reto.ponta === 'A' ? 0 : reto.s.len };
    const offN = (() => { const q = mundo(sg * (Wl / 2 - sw / 2), canto), dx = q.x - reto.s.A.x, dz = q.z - reto.s.A.z, l = dx * reto.s.n.x + dz * reto.s.n.z; return Math.sign(l) * (reto.s.D / 2 - reto.s.sw / 2); })();
    pr.off = offN; pr.lado = Math.sign(offN);
    return { C, eixoCarros: outraVia, cam: polilinha([p0].concat(loc.map(([a, b]) => mundo(a, b)))), prox: pr };
  }
  /** [378ª] corpo com ossos: o ator anda num espaço próprio (em medidas do corpo) e o objeto o carrega; o pé fica plantado no chão enquanto apoia */
  function moverGente(P, v, dt, cp) {
    if (!P.gente) return; const { g, A } = P.gente, o = P.o, e = g.userData.esc || 1, dx = cp ? cp.x - o.x : 0, dz = cp ? cp.z - o.y : 0, d = Math.hypot(dx, dz), r = Gente378.ritmo(A, cp ? d : 5, dt); if (!r) return;
    const va = v / e; A.a += ((va - A.v) / Math.max(r, 0.02) - A.a) * Math.min(1, r * 6); A.v += (va - A.v) * Math.min(1, r * 5); if (va === 0 && A.v < 0.05) A.v = 0; const nx = (+o.x || 0) / e, nz = (+o.y || 0) / e, salto = Math.hypot(nx - A.pos.x, nz - A.pos.z) > 0.7; A.pos.set(nx, 0, nz); const a = +o.angulo || 0; A.ry = Math.PI / 2 - a; if (salto) A.plantar(); A.olhar = d < 5 && cp ? [cp.x / e, ((cp.y || 1.6) - ((+o.elevacao || 0) + (o.piso || 0) * 2.8)) / e, cp.z / e] : null;
    const G = P.gesto; A.quadro(r, G ? { est: G.est, t: G.t, dur: G.dur, abre: 0.088, boca: G.fala ? 0.35 + 0.35 * Math.sin(G.t * 13) : 0 } : { est: 'parado', t: 0, abre: 0.088 }); A.h.position.set(0, 0, 0); A.h.rotation.y = 0;
  }
  function quadroPedestres(Gr, dt, cp) {
    const t = agoraS();
    _peds.forEach((P) => {
      const o = P.o; let p = P.g; while (p && p.parent) p = p.parent; if (!P.g.parent) { _peds.delete(o.id); return; }
      if (cp && Math.hypot(o.x - cp.x, o.y - cp.z) > 400) return; if (P.gesto) { P.gesto.t += dt; if (P.gesto.t > P.gesto.dur) P.gesto = null; }
      if (!Gr || o.pedestre && o.pedestre.autonomo === false || P.gesto) { moverGente(P, 0, dt, cp); return; }   /* [378ª] parado também respira, pisca e olha para quem chega */
      let ia = P.ia; if (!ia || ia.sig !== Gr.sig) { ia = iniciarPed(Gr, o); if (!ia) { moverGente(P, 0, dt, cp); return; } ia.sig = Gr.sig; P.ia = ia; }
      let v = 1.3, x, z, hx, hz;
      if (ia.modo === 'calcada') {
        ia.t += ia.dir * v * dt;
        if ((ia.dir > 0 && ia.t >= ia.s.len) || (ia.dir < 0 && ia.t <= 0)) { ia.t = ia.dir > 0 ? ia.s.len : 0; const pl = planejarPed(ia); if (pl) { Object.assign(ia, { modo: pl.direto ? 'atravessando' : 'esperando', pl, d: 0 }); } else ia.dir = -ia.dir; }
        const q = pontoCalcada(ia); x = q.x; z = q.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir;
      }
      if (ia.modo === 'esperando') {
        const e = estadoEixo(ia.pl.C, ia.pl.eixoCarros), s = ((t + ia.pl.C.base + (ia.pl.eixoCarros === 'z' ? DESLOC_Z : 0)) % CICLO + CICLO) % CICLO;
        v = 0; const q = noCaminho(ia.pl.cam, 0); x = q.x; z = q.z; hx = q.hx; hz = q.hz;
        if (e === 'vermelho' && s < CICLO - 8) ia.modo = 'atravessando';   /* boneco verde (e tempo para atravessar) */
      }
      if (ia.modo === 'atravessando') {
        ia.d += v * dt; if (ia.d >= ia.pl.cam.total) { const pr = ia.pl.prox; Object.assign(ia, { s: pr.s, dir: pr.dir, t: pr.t, off: pr.off, lado: pr.lado, modo: 'calcada', pl: null }); const q = pontoCalcada(ia); x = q.x; z = q.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir; }
        else { const q = noCaminho(ia.pl.cam, ia.d); x = q.x; z = q.z; hx = q.hx; hz = q.hz; }
      }
      o.x = x; o.y = z; if (Math.hypot(hx, hz) > 1e-6) o.angulo = Math.atan2(hz, hx);
      P.g.position.x = x; P.g.position.z = z; P.g.rotation.y = -(o.angulo || 0);
      if (P.gente) moverGente(P, v, dt, cp);
      P.fase += dt * (v > 0 ? 6.5 : 0); const amp = v > 0 ? 0.45 : 0; P.pernas.forEach((pp, i) => { pp.rotation.z = Math.sin(P.fase + i * Math.PI) * amp; }); P.bracos.forEach((pp, i) => { pp.rotation.z = Math.sin(P.fase + i * Math.PI + Math.PI) * amp * 0.8; });
      if (!P.pick && P.eng) P.pick = (P.eng.pickables || []).find((k) => k.ref === o) || null;
      if (P.pick) { P.pick.pos.x = x; P.pick.pos.z = z; if (P.pick.center && P.pick.center !== P.pick.pos) { P.pick.center.x = x; P.pick.center.z = z; } }
    });
  }

  function quadroTransito(dt, view, eng) {
    if (!eng) return; const m = mapa(); if (!m) return; dt = Math.min(dt || 0.016, 0.1);
    if (!_peds.size && !(window.ODVias && ODVias.semaforos.size) && window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(m, /^(carro|onibus|caminhao|pedestre|via|estrada|rua|avenida|semaforo)/)) return;
    const temSem = window.ODVias && ODVias.semaforos.size, temCarro = (window.Desempenho ? Desempenho.porTipo(m, 'carro').concat(Desempenho.porTipo(m, 'onibus')) : (m.objects || [])).some((o) => (o.tipo === 'carro' || o.tipo === 'onibus') && autonomo(o)) || (window.CaminhaoLixo && (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'caminhao-lixo') : (m.objects || [])).some((o) => o.tipo === 'caminhao-lixo' && autonomo(o)));   /* [281ª] caminhão de lixo pelas ruas */   /* [241ª] índice por tipo */ if (!temCarro && !_peds.size && !temSem) return;
    const Gr = grafo(); if (!Gr || !Gr.segs.length) { if (_peds.size && eng.camera3) quadroPedestres(null, dt, eng.camera3.getWorldPosition(new eng.THREE.Vector3())); return; }   /* [378ª] sem rua no mapa a pessoa fica parada, mas viva */
    if (!temCarro && !_peds.size) return;   /* só semáforos: o grafo já sincronizou as fases com o controlador do cruzamento */
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null;
    quadroCarros(Gr, dt, cp, eng); quadroPedestres(Gr, dt, cp);
  }

  // ─────────────────────────── registro ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  const modelosPed = {}; Object.keys(ROUPAS).forEach((k) => { modelosPed[k] = { rotulo: 'Pedestre (camisa ' + k + ')', w: 0.5, d: 0.5, h: 1.86, build: (P, c) => { const G = window.Gente378 && Gente378.montar(P, c, k, 1.72, { giro: Math.PI / 2 }); c._bon = G ? { pernas: [], bracos: [], gente: G } : boneco(P, c, k); /* [378ª] corpo com ossos (js/objetos/gente-378.js); as caixas ficam de reserva */ }, depois: (g, c) => { if (c.wf) return; _peds.set(c.obj.id, { gente: c._bon.gente, o: c.obj, g, pernas: c._bon.pernas, bracos: c._bon.bracos, fase: hashId(c.obj.id), eng: c.engine, ia: null }); } }; });
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('pedestre', { rotulo: 'Pedestre (anda pela calçada e atravessa no verde)', categoria: 'cidade', especial: true, perfil: { w: 0.5, d: 0.5, h: 1.86, y0: 0, color: 0x2563eb }, icone: '<circle cx="12" cy="4" r="2"/><path d="M12 7v7M9 22l3-8 3 8M8 11h8"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('pedestre', 'cidade');
  OD.registrar('pedestre', { rotulo: 'Pedestre', padrao: 'azul', modelos: modelosPed, semEmpilhar: true, naoApoio: true, manterForma: false,
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🚶 Pedestre</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-ped-auto"' + (obj.pedestre && obj.pedestre.autonomo === false ? '' : ' checked') + ' style="width:auto"> <span>Andar sozinho pela calçada (atravessa no boneco verde)</span></label><div style="font-size:11px;opacity:.75">Ponha o pedestre sobre a calçada de uma rua ou avenida.</div></div>',
    wireExtra: (panel, obj, ctx, salvar) => { const c = panel.querySelector('#obj-ped-auto'); if (c) c.addEventListener('change', () => salvar({ pedestre: Object.assign({}, obj.pedestre || {}, { autonomo: c.checked }) })); } });
  /* painel do carro: "Dirigir sozinho" */
  const dC = OD.REG.carro; if (dC && !dC._odTransito) { dC._odTransito = true; const pe = dC.painelExtra, we = dC.wireExtra;
    dC.painelExtra = (obj) => (pe ? pe(obj) || '' : '') + '<div class="map-panel-section"><div class="map-panel-section-title">🚦 Trânsito</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-car-auto"' + (autonomo(obj) ? ' checked' : '') + ' style="width:auto"> <span>Dirigir sozinho (segue a faixa, respeita semáforos e o carro da frente)</span></label><div style="font-size:11px;opacity:.75">Ponha o carro numa faixa de rua ou avenida, virado no sentido da mão.</div></div>';
    dC.wireExtra = (panel, obj, ctx, salvar) => { if (we) we(panel, obj, ctx, salvar); const c = panel.querySelector('#obj-car-auto'); if (c) c.addEventListener('change', () => { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(obj.id, 'veiculo', { autonomo: c.checked }, { refazer: false }); else obj.veiculo = Object.assign({}, obj.veiculo || {}, { autonomo: c.checked }); _ia.delete(obj.id); }); }; }
  /* [378ª] conversar com o pedestre: ele para, olha para você, acena ou consulta o relógio */
  (function falar(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 200) setTimeout(() => falar(n + 1), 400); return; } const de = (m) => { const o = m && m.obj; return o && o.tipo === 'pedestre' && m.dist < 4 ? _peds.get(o.id) : null; }, diz = (t) => { try { Utils.toast('🗨️ ' + t, { duration: 2600 }); } catch (e) { /* ignora */ } };
    I.registrar({ id: 'pedestre378', prioridade: 25, alvo(m) { const P = de(m); if (!P || !P.gente || P.gesto) return null; return { rotulo: 'cumprimentar', executar: () => { P.gesto = { est: 'acenar', t: 0, dur: 2.4, fala: true }; diz(['Olá!', 'Oi, tudo bem?', 'Bom te ver por aqui!', 'Opa!'][Math.floor(Math.random() * 4)]); } }; } });
    I.registrar({ id: 'pedestre378-horas', prioridade: 24, alvo(m) { const P = de(m); if (!P || !P.gente || P.gesto) return null; return { rotulo: 'perguntar as horas', executar: () => { P.gesto = { est: 'relogio', t: 0, dur: 2.8 }; setTimeout(() => { let h = null; try { h = TimeManager.horaTexto(); } catch (e) { h = new Date().toTimeString().slice(0, 5); } diz('São ' + h + '.'); }, 900); } }; } });
  })(0);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroTransito);
  window.ODTransito = { iniciarCarro, projetar, polilinha, noCaminho, grafo, estadoEixo, segDe, pontoFaixa, extensao, autonomo, ia: _ia, pedestres: _peds, quadroTransito, CICLO, DESLOC_Z, _reset: () => { G = null; } };
})();
