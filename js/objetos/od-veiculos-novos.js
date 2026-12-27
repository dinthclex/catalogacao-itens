/* =====================================================================================================================
 * js/objetos/od-veiculos-novos.js — [314ª rodada, 31/10/2026] VEÍCULOS NOVOS E LIMPADOR DE PARA-BRISA
 *
 * Pedido verbatim: "Novos veículos: caminhonete; VAN; fiorino (um veículo que a metade de trás do veículo é como uma van e a metade da frente do
 * veículo é como uma caminhonete); motocicleta; fusca (faça uma busca mais minuciosa sobre este veículo); guindaste, navio (deve ser um
 * transatlântico); barco; canoa; trator. Todos os veículos devem ter motor em baixo do capô, porta malas, portas que se abrem, interior sem peças
 * voando, sem z-fighting, faróis, limpador de para-brisas e buzina funcionais, sistemática de destruição."
 *
 * 1. CARROS NOVOS no tipo 'carro' (usam o sistema completo dos carros — js/objetos/od-veiculos.js e od-carro-sistema.js: motor sob o capô,
 *    portas que abrem, interior, faróis (L), buzina (B), danos/fogo/explosão): "Besouro 1300" (inspirado no sedã de motor traseiro a ar dos anos
 *    60–80: 4,06 × 1,54 × 1,50 m, entre-eixos 2,40 m, boxer 1285 cm³ a ar atrás e porta-malas na frente — nome fictício), furgoneta (frente de
 *    carro + baú de van, 4,38 × 1,64 × 1,90 m), caminhonete compacta (4,47 × 1,73 × 1,60 m) e van executiva (5,10 × 1,93 × 2,05 m).
 * 2. LIMPADOR DE PARA-BRISA em TODOS os carros: duas palhetas na base do para-brisa (inclinadas no plano do vidro). Dirigindo, J liga/desliga;
 *    a pé, E na palheta; no painel, "Limpador ligado". Varre a 45 ciclos/min.
 * 3. TIPOS NOVOS DIRIGÍVEIS (E entra/sai, W/A/S/D, B buzina — pelo sistema dos carros, como os ônibus e as máquinas): motocicleta (street,
 *    scooter, trail), trator agrícola (com capô que abre sobre o motor), barco (lancha com motor de popa e cabine com porta; barco de alumínio),
 *    canoa (canadense e de madeira, com remos) e navio transatlântico (casco, conveses, ponte de comando, chaminés, botes salva-vidas).
 *    Faróis/luzes de navegação acesas. O guindaste já existe (Máquina de obra › guindaste).
 * Pesquisa: assets/pesquisas/cinematografo-lumiere-xadrez-radio-grua-veiculos.md. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };

  /* ═════════ 1. CARROS NOVOS ═════════ */
  const NOVOS = {
    besouro: { nome: 'Capivara Besouro 1300', rotulo: 'Sedã de motor traseiro a ar (inspirado no "Fusca" 1300) — 4,06 × 1,54 × 1,50 m', curvo: true, base: 'hatch', estilo: 'hatch', motorTraseiro: true,
      forma: { estufa: 'fastback', bico: 0.38, cauda: 0.42, cintura: 0.5, capo: 0.62, capoBaixa: 0.2, cinturaSobe: 0.02 }, L: 4.06, W: 1.54, H: 1.5, wb: 2.4, solo: 0.15, massa: 780, cv: 46, t100: 22, vmax: 125, pneu: '165/80 R15', cor: 0x7dd3fc, corAro: 0xe5e7eb, placa: 'BES1300',
      motor: { cil: 4, layout: 'boxer', comb: 'Gasolina', desc: 'boxer 1285 cm³ arrefecido a ar, 4 cilindros opostos, traseiro (46 cv SAE)' } },
    furgoneta: { nome: 'Garça Furgoneta', rotulo: 'Furgoneta (frente de carro + baú de van) 1.4 — 4,38 × 1,64 × 1,90 m', estilo: 'van', fo: 0.85, L: 4.38, W: 1.64, H: 1.9, wb: 2.72, solo: 0.16, massa: 1110, cv: 88, t100: 14, vmax: 160, pneu: '175/70 R14', cor: 0xf5f5f4, placa: 'FUR6N14', motor: { cil: 4, comb: 'Flex', desc: '1.4 flex 8 válvulas' } },
    caminhonete: { nome: 'Siriema Lida', rotulo: 'Caminhonete compacta 1.3 (caçamba) — 4,47 × 1,73 × 1,60 m', estilo: 'picape', L: 4.47, W: 1.73, H: 1.6, wb: 2.74, solo: 0.21, massa: 1150, cv: 109, t100: 11.5, vmax: 170, pneu: '205/60 R15', cor: 0xb91c1c, corAro: 0x9ca3af, placa: 'CAM1N13', motor: { cil: 4, comb: 'Flex', desc: '1.3 flex 4 cilindros' } },
    van_executiva: { nome: 'Garça Executiva', rotulo: 'Van executiva 12 lugares (porta corrediça) — 5,10 × 1,93 × 2,05 m', estilo: 'van', janelas: true, L: 5.1, W: 1.93, H: 2.05, wb: 3.2, solo: 0.18, massa: 2050, cv: 150, t100: 13, vmax: 165, pneu: '215/65 R16', cor: 0x111827, placa: 'VAN1E12', motor: { cil: 4, turbo: true, comb: 'Diesel', desc: '2.2 turbodiesel' } },
  };
  (function carros() {
    const d = OD.REG.carro; if (!d || !d.modelos.hatch || !d.modelos.hatch_moderno) { setTimeout(carros, 600); return; } if (d.modelos.besouro) return;
    const bReta = d.modelos.hatch.build, bCurva = d.modelos.hatch_moderno.build, dep = d.modelos.hatch.depois;
    Object.keys(NOVOS).forEach((k) => { const o = NOVOS[k]; d.modelos[k] = Object.assign({ w: o.L, d: o.W, h: o.H, build: o.curvo ? bCurva : bReta, depois: dep }, o, { rotulo: o.nome + ' · ' + o.rotulo }); });
    limpadores(d);
  })();

  /* ═════════ 2. LIMPADOR DE PARA-BRISA (todos os carros) ═════════ */
  const LIMP = new Set();   /* grupos dos braços dos limpadores na cena */
  window.addEventListener('od:motor-fechado', () => LIMP.forEach((pl) => { let p = pl; while (p.parent) p = p.parent; if (!p.isScene) LIMP.delete(pl); }));   /* [379ª] os da cena que fechou */
  function limpadores(d) {
    Object.values(d.modelos).forEach((md) => {
      if (md._limp314) return; md._limp314 = true; const d0 = md.depois;
      md.depois = function (g, c) {
        if (d0) d0.apply(this, arguments);
        try {
          const G = c.G, T = c.T; if (!G || c.wf || (c.est && c.est.queimado)) return;
          const dx = G.xw - G.xrf, dy = G.hR - G.hb; if (!(dx > 0.05) || !(dy > 0.05)) return;
          const W = G.W, mat = new T.MeshStandardMaterial({ color: 0x111111, roughness: 0.6, metalness: 0.3 });
          const plano = new T.Group(); plano.position.set(G.xw - 0.035, G.hb + 0.02, 0); plano.rotation.z = Math.atan2(dx, dy); plano.userData.parte = 'limpador';
          const arm = (z, comp) => {
            const piv = new T.Group(); piv.position.set(0.012, 0, z); piv.userData.parte = 'limpador';
            const braco = new T.Mesh(new T.BoxGeometry(0.012, 0.012, comp), mat); braco.position.set(0.006, 0.0, -comp / 2); braco.userData.parte = 'limpador';
            const palheta = new T.Mesh(new T.BoxGeometry(0.01, 0.02, comp * 0.92), mat); palheta.position.set(0.0, 0.025, -comp / 2); palheta.userData.parte = 'limpador';
            piv.add(braco); piv.add(palheta); plano.add(piv); return piv;
          };
          const comp = Math.min(0.62, W * 0.38), p1 = arm(W * 0.36, comp), p2 = arm(W * 0.0 - 0.02, comp * 0.92);
          g.add(plano);
          plano.userData.limp314 = { obj: c.obj, bracos: [p1, p2], fase: 0 };
          LIMP.add(plano);
        } catch (e) { /* ignora */ }
      };
    });
    /* painel */
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section"><label class="map-panel-field"><span>🌧️ Limpador de para-brisa</span><input type="checkbox" id="lp314"' + (obj.limpador314 ? ' checked' : '') + '></label><div style="font-size:11px;opacity:.75">Dirigindo: J liga/desliga · a pé: E na palheta.</div></div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const c = panel.querySelector('#lp314'); if (c) c.addEventListener('change', () => salvar({ limpador314: !!c.checked })); };
  }
  function gravarObj(o, patch) { if (CC.gravarObj) CC.gravarObj(o, patch); else Object.assign(o, patch); }
  (function ganchos() {
    const E = window.EnvironmentTimeSystem, I = window.Interacao; if (!E || !E.porQuadro || !I || !I.registrar) { setTimeout(ganchos, 500); return; } if (E._limp314) return; E._limp314 = true;
    E.porQuadro.push((dt, view) => {
      try {
        /* [379ª] o teste "sem pai" nunca soltava ninguém (o braço continua preso ao carro que saiu da cena): todo carro que já existiu ficava na lista, percorrido a cada quadro e segurando a
           cena inteira dele na memória (30 MB por visita na cidade de exemplo). Agora, a cada 2 s, sai quem está há mais de duas olhadas fora de uma cena */
        const ag = performance.now(); if (ag - (LIMP.t || 0) > 2000) { LIMP.t = ag; LIMP.forEach((pl) => { let p = pl; while (p.parent) p = p.parent; const L = pl.userData.limp314; if (p.isScene) L.fora = 0; else if ((L.fora = (L.fora || 0) + 1) > 2) LIMP.delete(pl); }); }
        LIMP.forEach((pl) => {
          const L = pl.userData.limp314, on = !!(L.obj && L.obj.limpador314); if (!on && L.pronto === L.fase) return;
          if (on) L.fase += (dt || 0.016) * 0.75; else if (L.fase % 1 > 0.002) L.fase = Math.min(Math.ceil(L.fase), L.fase + (dt || 0.016) * 0.75); else L.fase = Math.round(L.fase);
          const a = (1 - Math.cos(L.fase * TAU)) / 2 * 1.65; L.bracos.forEach((b) => { b.rotation.x = a; }); L.pronto = on || L.fase % 1 > 0.002 ? NaN : L.fase;
        });
        const o = view && view._carroControlado; if (o && o.tipo !== 'carro' && TIPOS.has(o.tipo)) sincronizar(view, o);
      } catch (er) { /* ignora */ }
    });
    I.registrar({ id: 'limpador-314', prioridade: 33, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'carro' || m.parte !== 'limpador' || m.dist > 3) return null; return { rotulo: o.limpador314 ? 'desligar o limpador' : 'ligar o limpador de para-brisa', executar: () => gravarObj(o, { limpador314: !o.limpador314 }) }; } });
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyJ' || e.repeat) return; const V = window.View3D, o = V && V._carroControlado; if (!o) return;
      if (o.tipo === 'carro') { gravarObj(o, { limpador314: !o.limpador314 }); toast(o.limpador314 ? '🌧️ Limpador ligado (J desliga)' : 'Limpador desligado'); }
    }, true);
  })();

  /* ═════════ 3. TIPOS NOVOS DIRIGÍVEIS ═════════ */
  const ESP = {};   /* tipo:modelo → espec para o sistema dos carros */
  const GRP = new Map();
  const TIPOS = new Set(['motocicleta', 'trator', 'barco', 'canoa', 'navio']);
  function depoisDirigivel(g, c) { if (!c.wf && c.obj && !(c.engine && c.engine._estudio3d)) GRP.set(c.obj.id, { g, eng: c.engine, pick: null }); }
  function sincronizar(view, o) {
    const R = GRP.get(o.id); if (!R || !R.g.parent) return; const H = (view._map && view._map.alturaPiso) || 2.8;
    R.g.position.set(o.x, (o.piso || 0) * H + (o.elevacao || 0), o.y); R.g.rotation.y = -(o.angulo || 0);
    if (!R.pick) R.pick = ((R.eng && R.eng.pickables) || []).find((k) => k.ref === o) || null;
    if (R.pick) { R.pick.pos.x = o.x; R.pick.pos.z = o.y; if (R.pick.center && R.pick.center !== R.pick.pos) { R.pick.center.x = o.x; R.pick.center.z = o.y; } if (R.pick.obb) R.pick.obb.rotY = -(o.angulo || 0); }
    /* [316ª] rodas, esterço, suspensão e inclinação da moto: js/objetos/veiculos-rodas.js */
  }
  const farol = (P, K, x, y, z, r, rot) => P.cil(r, r, 0.02, x, y, z, K.emissor(0xfff7d6, 1.8), Object.assign({ seg: 16 }, rot || { rz: Math.PI / 2 }));
  const lanterna = (P, K, x, y, z, w, h) => P.caixa(0.02, h, w, x, y, z, K.emissor(0xdc2626, 1.2), { semArred: true });
  const roda = (P, K, x, y, z, R, larg, eixo) => P.sub(x, y, z, { rx: eixo === 'z' ? Math.PI / 2 : 0, parte: 'roda' }, (Q) => { Q.cil(R, R, larg, 0, 0, 0, K.borracha(0x111111), { seg: 24 }); Q.cil(R * 0.6, R * 0.6, larg + 0.004, 0, 0, 0, K.metal(0x9ca3af, 0.35), { seg: 18 }); });

  /* motocicleta (x = frente) */
  function moto(P, c, s) {
    const { K } = c, tinta = K.pintado(s.cor), preto = K.plastico(0x111111, 0.5), cromo = K.cromo(), R = s.R, wb = s.wb, y = R;
    /* [316ª] "A motocicleta deve girar a roda e se inclinar levemente nas curvas. Os pneus devem girar." A frente (roda, garfo, guidão, farol
       e painel) fica num conjunto próprio ('guidao316', eixo vertical sobre o eixo dianteiro) que o js/objetos/veiculos-rodas.js esterça;
       os dois pneus giram pela distância percorrida e a moto inclina para dentro da curva (tg φ = v·ω / g). */
    roda(P, K, -wb / 2, y, 0, R, s.larg, 'z');
    const frente = (fn) => P.sub(wb / 2, 0, 0, { parte: 'guidao316' }, (Q) => fn(Q, -wb / 2));
    if (s.scooter) {
      P.caixa(wb * 0.75, 0.08, 0.3, -0.02, R * 0.9, 0, tinta, { r: 0.03 });   /* assoalho */
      /* carenagem traseira — [378ª] oca: o banco abria sobre um bloco maciço; agora há o porta-capacete, com o capacete dentro */
      { const xc = -wb * 0.25; [-1, 1].forEach((s2) => { P.caixa(0.5, 0.35, 0.03, xc, R + 0.33, s2 * 0.165, tinta, { r: 0.012 }); P.caixa(0.03, 0.35, 0.31, xc + s2 * 0.235, R + 0.33, 0, tinta, { r: 0.012 }); }); P.caixa(0.5, 0.05, 0.36, xc, R + 0.175, 0, tinta, { r: 0.02 }); P.caixa(0.24, 0.2, 0.28, xc + 0.12, R + 0.07, 0, tinta, { r: 0.02 }); P.caixa(0.44, 0.012, 0.3, xc, R + 0.215, 0, preto, { semArred: true }); P.esfera(0.12, xc + 0.06, R + 0.33, 0, K.pintado(0xdc2626), { seg: 16, segV: 10, sx: 1.1 }); P.caixa(0.1, 0.07, 0.17, xc + 0.14, R + 0.34, 0, K.vidro ? K.plastico(0x0b1220, 0.2) : preto, { r: 0.02 }); }
      P.sub(-wb * 0.25 + 0.26, R + 0.51, 0, { parte: 'banco', movel: { chave: 'banco', tipo: 'porta', eixo: 'z', angulo: -1.1, rotulos: ['abrir o banco (porta-capacete)', 'fechar o banco'] } }, (Q) => Q.caixa(0.6, 0.08, 0.35, -0.28, 0.035, 0, preto, { r: 0.03 }));
      P.caixa(0.12, 0.7, 0.36, wb * 0.38, R + 0.4, 0, tinta, { r: 0.05, rz: -0.25 });   /* escudo frontal */
      frente((Q, dx) => { roda(Q, K, 0, y, 0, R, s.larg, 'z'); Q.cil(0.015, 0.015, 0.6, wb * 0.43 + dx, R + 0.75, 0, cromo, { rx: Math.PI / 2, seg: 8 }); /* guidão */ Q.cil(0.02, 0.02, R + 0.6, -0.04, (R + 0.6) / 2 + 0.05, 0, cromo, { rz: 0.3, seg: 8 }); /* coluna */ farol(Q, K, wb * 0.5 + dx, R + 0.7, 0, 0.06); });
    } else {
      /* quadro, tanque, banco, motor (monocilíndrico), escapamento, garfo e guidão */
      P.tubo([[-wb / 2, y, 0], [-0.05, R + 0.25, 0], [wb * 0.3, R + 0.55, 0]], 0.025, preto);
      P.caixa(0.42, 0.22, 0.28, wb * 0.1, R + 0.52, 0, tinta, { r: 0.08 });   /* tanque */
      P.caixa(0.55, 0.08, 0.26, -wb * 0.22, R + 0.46, 0, preto, { r: 0.03 });   /* banco */
      P.sub(0, R + 0.08, 0, { parte: 'motor' }, (Q) => { Q.caixa(0.32, 0.28, 0.22, 0, 0, 0, K.metal(0x6b7280, 0.4), { r: 0.03 }); for (let i = 0; i < 5; i++) Q.caixa(0.2, 0.012, 0.26, 0.02, 0.06 + i * 0.03, 0, K.metal(0x9ca3af, 0.4)); });
      P.tubo([[0.05, R + 0.05, 0.1], [-0.2, R - 0.05, 0.16], [-wb * 0.55, R + 0.12, 0.16]], 0.025, cromo);   /* escapamento */
      frente((Q, dx) => {
        roda(Q, K, 0, y, 0, R, s.larg, 'z');
        /* [378ª] o garfo vai do eixo até o guidão, com as duas mesas; farol e painel presos nele (guidão, farol e painel estavam no ar) */
        [-0.06, 0.06].forEach((z) => Q.cil(0.018, 0.018, 0.81, wb / 2 - 0.0922 + dx, R + 0.3474, z, cromo, { rz: 0.42, seg: 8 }));   /* garfo */
        [[0.69, 0.245], [0.52, 0.17]].forEach(([y1, x1]) => Q.caixa(0.05, 0.024, 0.16, wb / 2 - x1 + dx, R + y1, 0, preto, { rz: 0.42 }));   /* mesas */
        Q.caixa(0.13, 0.02, 0.05, wb / 2 - 0.145 + dx, R + 0.6, 0, preto); Q.caixa(0.05, 0.03, 0.03, wb / 2 - 0.225 + dx, R + 0.735, 0, preto);
        Q.cil(0.014, 0.014, 0.72, wb / 2 - 0.252 + dx, R + 0.712, 0, preto, { rx: Math.PI / 2, seg: 8 });   /* guidão */
        farol(Q, K, wb / 2 - 0.08 + dx, R + 0.6, 0, 0.07);
        Q.caixa(0.03, 0.06, 0.1, wb / 2 - 0.2 + dx, R + 0.765, 0, K.plastico(0x0b1215, 0.3), { rz: 0.5 });   /* painel */
        if (s.trail) { Q.caixa(0.5, 0.02, 0.14, 0, R + 0.12, 0, tinta, { rz: -0.2 }); }   /* para-lama alto */
      });
    }
    /* [378ª] lanterna e placa presas: no scooter, na carenagem de trás; nas outras, na rabeta que sai do banco. A placa estava virada para o lado. */
    const xL = s.scooter ? -wb * 0.25 - 0.256 : -wb / 2 - 0.12; if (!s.scooter) { P.caixa(0.34, 0.035, 0.1, -wb / 2 - 0.03 + 0.09, R + 0.455, 0, tinta, { r: 0.012 }); P.caixa(0.012, 0.16, 0.05, xL + 0.012, R + 0.38, 0, preto); }
    lanterna(P, K, xL, R + 0.45, 0, 0.1, 0.04);
    P.caixa(0.012, 0.12, 0.18, xL - 0.004, R + 0.32, 0, K.textura('placaMoto314', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h * 0.22); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.42) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('MOT0A14', w / 2, h * 0.75); }, 128, 96), { semArred: true });
  }
  /* trator agrícola */
  function trator(P, c, s) {
    const { K } = c, tinta = K.pintado(s.cor), preto = K.plastico(0x111111, 0.5);
    roda(P, K, -0.8, 0.8, 0.85, 0.765, 0.42, 'z'); roda(P, K, -0.8, 0.8, -0.85, 0.765, 0.42, 'z');   /* traseiras grandes; [378ª] o raio de 80 cm inclui as garras (antes elas passavam 5 cm do pneu e entravam no piso) */
    roda(P, K, 1.05, 0.45, 0.72, 0.45, 0.25, 'z'); roda(P, K, 1.05, 0.45, -0.72, 0.45, 0.25, 'z');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; [0.85, -0.85].forEach((z) => P.caixa(0.08, 0.06, 0.4, -0.8 + Math.cos(a) * 0.75, 0.8 + Math.sin(a) * 0.75, z, K.borracha(0x111111), { rz: a + Math.PI / 4, semArred: true })); }   /* garras dos pneus */
    P.caixa(2.2, 0.35, 0.7, 0.25, 0.75, 0, tinta, { r: 0.05 });   /* chassi/bloco */
    /* [378ª] "partes voando": as rodas da frente, o banco, o volante, os para-lamas, o arco e a barra de tração não encostavam em nada. Eixo
       dianteiro oscilante com mangas, transmissão e trombetas do eixo traseiro, plataforma do operador e coluna de direção. */
    P.caixa(0.22, 0.2, 1.1, 1.05, 0.48, 0, tinta, { r: 0.03 }); P.caixa(0.3, 0.16, 0.3, 1.05, 0.6, 0, preto); P.cilDeitado(0.06, 1.5, 'z', 1.05, 0.45, 0, K.metal(0x4b5563, 0.45), { seg: 12 });
    P.caixa(1.0, 0.62, 0.6, -0.86, 0.9, 0, tinta, { r: 0.05 }); P.cilDeitado(0.13, 1.5, 'z', -0.8, 0.8, 0, tinta, { seg: 14 });
    P.caixa(0.95, 0.05, 1.24, -0.42, 1.06, 0, preto); P.caixa(0.34, 0.34, 0.34, -0.78, 1.26, 0, preto, { r: 0.03 }); P.caixa(0.34, 0.4, 0.5, -0.02, 1.24, 0, preto, { r: 0.04 });
    [-1, 1].forEach((k) => { P.caixa(0.9, 0.5, 0.04, -0.8, 1.38, k * 0.63, tinta); P.caixa(0.06, 0.32, 0.06, -1.1, 1.5, k * 0.6, preto); });
    /* motor sob o capô (diesel 4 cil.) */
    P.sub(0.75, 1.0, 0, { parte: 'motor' }, (Q) => { Q.caixa(0.9, 0.42, 0.5, 0, 0, 0, K.metal(0x4b5563, 0.45), { r: 0.03 }); for (let i = 0; i < 4; i++) Q.cil(0.05, 0.05, 0.08, -0.3 + i * 0.2, 0.25, 0.1, K.metal(0x9ca3af, 0.35), { seg: 10 }); Q.caixa(0.08, 0.4, 0.5, 0.48, 0, 0, K.metal(0x374151, 0.5)); });   /* radiador */
    P.sub(0.25, 1.32, 0, { parte: 'capo', movel: { chave: 'capo', tipo: 'porta', eixo: 'z', angulo: 1.05, rotulos: ['abrir o capô', 'fechar o capô'] } }, (Q) => { Q.caixa(1.45, 0.06, 0.72, 0.72, 0, 0, tinta, { r: 0.03 }); [-1, 1].forEach((k) => Q.caixa(1.45, 0.4, 0.02, 0.72, -0.2, k * 0.36, tinta)); Q.caixa(0.04, 0.4, 0.7, 1.44, -0.2, 0, K.metal(0x1f2937, 0.5)); farol(Q, K, 1.468, -0.2, 0.25, 0.06); farol(Q, K, 1.468, -0.2, -0.25, 0.06); });   /* [378ª] os faróis ficam na grade e sobem com o capô (estavam soltos, escondidos dentro dele) */
    P.tubo([[0.5, 1.12, 0.24], [0.32, 1.14, 0.42], [0.12, 1.24, 0.42]], 0.035, K.metal(0x374151, 0.4), { curvo: true, seg: 8 }); P.cil(0.05, 0.05, 1.05, 0.12, 1.75, 0.42, K.metal(0x374151, 0.4), { seg: 10 });   /* escapamento vertical ao lado do capô (atravessava a chapa dele ao abrir) */
    /* posto do operador: banco, volante, para-lamas e arco de proteção (ROPS) ou cabine */
    P.caixa(0.45, 0.1, 0.45, -0.75, 1.45, 0, preto, { r: 0.04 }); P.caixa(0.08, 0.45, 0.45, -0.98, 1.68, 0, preto, { r: 0.03 });
    P.cil(0.18, 0.18, 0.03, -0.25, 1.75, 0, preto, { rz: -0.9, seg: 20 }); P.cil(0.025, 0.025, 0.5, -0.08, 1.58, 0, preto, { rz: -0.9 + Math.PI / 2 - 0.05, seg: 8 });
    [0.85, -0.85].forEach((z) => P.caixa(1.0, 0.04, 0.48, -0.8, 1.62, z, tinta, { r: 0.02 }));
    if (s.cabine) {
      P.sub(-0.7, 1.62, 0, {}, (Q) => { [[0.6, 0.62], [0.6, -0.62], [-0.6, 0.62], [-0.6, -0.62]].forEach(([x, z]) => Q.caixa(0.05, 1.3, 0.05, x, 0.65, z, preto)); Q.caixa(1.3, 0.08, 1.4, 0, 1.32, 0, tinta, { r: 0.03 }); Q.caixa(0.02, 1.0, 1.2, 0.6, 0.62, 0, K.vidro(0xbfdbfe, 0.3), { semArred: true }); Q.caixa(1.15, 1.0, 0.02, 0, 0.62, -0.62, K.vidro(0xbfdbfe, 0.3), { semArred: true }); });
      P.sub(-1.3, 1.62, 0.62, { parte: 'porta', movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.2, rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (Q) => Q.caixa(1.15, 1.0, 0.02, 0.6, 0.62, 0, K.vidro(0xbfdbfe, 0.3), { semArred: true }));
      [0.62, -0.62].forEach((z) => farol(P, K, -0.1, 2.9, z, 0.05));
    } else { P.tubo([[-1.1, 1.62, 0.55], [-1.1, 2.75, 0.55], [-1.1, 2.75, -0.55], [-1.1, 1.62, -0.55]], 0.04, preto); }
    lanterna(P, K, -1.25, 1.55, 0.6, 0.08, 0.05); lanterna(P, K, -1.25, 1.55, -0.6, 0.08, 0.05);
    P.caixa(0.2, 0.15, 0.6, -1.4, 0.7, 0, K.metal(0x374151, 0.45)); [-0.2, 0.2].forEach((z) => P.tubo([[-1.3, 1.05, z], [-1.62, 0.55, z * 1.3]], 0.028, K.metal(0x374151, 0.45)));   /* engate de 3 pontos / barra de tração */
  }
  /* lancha (x = proa) */
  function casco(T, L, W, Hc, proaK, popa) {   /* popa [x, y]: recorte embaixo da popa, para as hélices e o leme */
    const s = new T.Shape(); if (popa) { s.moveTo(-L / 2, popa[1] * 1.15); s.lineTo(-L / 2 + popa[0] * 0.75, popa[1]); s.lineTo(-L / 2 + popa[0], 0.0); } else s.moveTo(-L / 2, 0.0); s.lineTo(L / 2 - L * proaK, 0.0); s.quadraticCurveTo(L / 2, 0.0, L / 2, Hc * 0.9); s.lineTo(L / 2 - 0.05, Hc); s.lineTo(-L / 2, Hc); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelThickness: W * 0.12, bevelSize: Hc * 0.15, bevelSegments: 4, curveSegments: 12 }); g.translate(0, 0, -W / 2); return g;
  }
  /** [379ª] corta uma malha na altura y: [a parte de baixo, a de cima], com a mesma linha de corte nas duas */
  function cortarY(T, g0, y) {
    const g = g0.index ? g0.toNonIndexed() : g0, A = ['position', 'normal', 'uv'].filter((k) => g.attributes[k]).map((k) => g.attributes[k]), nomes = ['position', 'normal', 'uv'].filter((k) => g.attributes[k]), S = [A.map(() => []), A.map(() => [])];
    const vt = (i) => A.map((a) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]));
    for (let t = 0; t < A[0].count; t += 3) { const q = [vt(t), vt(t + 1), vt(t + 2)]; [0, 1].forEach((lado) => { const f = (v) => (lado ? v[0][1] - y : y - v[0][1]), o = []; for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3], da = f(a), db = f(b); if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { const w = da / (da - db); o.push(a.map((c, k) => c.map((x, j) => x + (b[k][j] - x) * w))); } } for (let i = 1; i + 1 < o.length; i++) [o[0], o[i], o[i + 1]].forEach((v) => v.forEach((c, k) => S[lado][k].push(...c))); }); }
    return S.map((L) => { if (!L[0].length) return null; const r = new T.BufferGeometry(); L.forEach((l, k) => r.setAttribute(nomes[k], new T.Float32BufferAttribute(l, A[k].itemSize))); return r; });
  }
  /** [378ª] LANCHA DE CABINE. "partes incoerentes": era um bloco fechado, de proa reta, com outra caixa maciça em cima — a porta da cabine abria sobre a parede
      e o timão ficava dentro do bloco. Agora: casco em V que afina e sobe na proa, convés de proa, borda, poço (cockpit) aberto com banco, cabine oca com
      janelas e para-brisa, painel, timão e banco do piloto, porta que abre para o poço, guarda-mancebo e o cabeçote do motor debaixo da carenagem. */
  function lancha(P, c, s) {
    const { K, T } = c, L = s.L, W = s.W, Hc = s.Hc, branco = K.pintado(s.cor || 0xf8fafc), azul = K.pintado(0x1d4ed8), teca = K.madeira(0xb08350), preto = K.plastico(0x111827, 0.5), inox = K.metal(0xc9ced3, 0.25), vid = K.vidro(0x60a5fa, 0.35), est = K.tecido(0x1e3a8a), yP = 0.27, nX = 16;
    const sec = [[1, 1], [0.97, 0.6], [0.89, 0.3], [0.56, 0.12], [0, 0]], larg = (u) => W / 2 * (u < 0.5 ? 0.94 + 0.12 * u : Math.pow(Math.max(0.004, 1 - Math.pow((u - 0.5) / 0.5, 2.3)), 0.8)), quilha = (u) => Hc * (u < 0.55 ? 0 : 0.8 * Math.pow((u - 0.55) / 0.45, 2)), borda = (u) => Hc * (1 + 0.25 * Math.max(0, u - 0.35)), X = (u) => -L / 2 + L * u;
    const malha = (tris) => { const g = new T.BufferGeometry(), v = []; tris.forEach(([a, b, d, e]) => { v.push(...a, ...b, ...d); if (e) v.push(...a, ...d, ...e); }); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
    { const pos = [], idx = []; for (let i = 0; i <= nX; i++) { const u = i / nX, w = larg(u), y0 = quilha(u), y1 = borda(u); for (let j = 0; j < 9; j++) { const k = j < 5 ? sec[j] : sec[8 - j], sg = j < 4 ? 1 : j === 4 ? 0 : -1; pos.push(X(u), y0 + (y1 - y0) * k[1], sg * w * k[0]); } } for (let i = 0; i < nX; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; idx.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); P.add(g, branco, 0, 0, 0); }
    { const pp = new T.Shape(); for (let j = 0; j < 9; j++) { const k = j < 5 ? sec[j] : sec[8 - j], sg = j < 4 ? 1 : j === 4 ? 0 : -1, z = sg * larg(0) * k[0], y = Hc * k[1]; if (j) pp.lineTo(z, y); else pp.moveTo(z, y); } pp.closePath(); P.extrudar(pp, 0.05, -L / 2 + 0.02, 0, 0, branco, { ry: Math.PI / 2 }); }   /* painel de popa */
    /* convés de proa (abaulado), convés lateral e forro do poço */
    const uA = 0.47, uB = 0.655, uP = 0.63, bl = 0.2, q = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * uP, b = (i + 1) / 10 * uP; [-1, 1].forEach((sg) => { const A = [X(a), borda(a), sg * larg(a)], B = [X(b), borda(b), sg * larg(b)], Ai = [X(a), borda(a), sg * (larg(a) - bl)], Bi = [X(b), borda(b), sg * (larg(b) - bl)], Af = [X(a), yP, sg * (larg(a) - bl)], Bf = [X(b), yP, sg * (larg(b) - bl)]; if (sg > 0) q.push([A, B, Bi, Ai], [Ai, Bi, Bf, Af]); else q.push([A, Ai, Bi, B], [Ai, Af, Bf, Bi]); }); }
    for (let i = 0; i < 10; i++) { const a = uP + (1 - uP) * i / 10, b = uP + (1 - uP) * (i + 1) / 10, h = (u) => borda(u) + 0.05 * Math.min(1, larg(u) / (W * 0.3)); [-1, 1].forEach((sg) => { const A = [X(a), borda(a), sg * larg(a)], B = [X(b), borda(b), sg * larg(b)], C = [X(b), h(b), 0], D = [X(a), h(a), 0]; q.push(sg > 0 ? [A, B, C, D] : [A, D, C, B]); }); }
    P.add(malha(q), branco, 0, 0, 0); P.caixa(L * uB + 0.02, 0.03, W * 0.8, X(uB / 2), yP - 0.015, 0, teca, { semArred: true });
    [-1, 1].forEach((k) => P.tubo(Array.from({ length: 17 }, (_, i) => { const u = i / 16; return [X(u), borda(u) - 0.03, k * (larg(u) + 0.008)]; }), 0.03, azul, { curvo: true, seg: 6 }));   /* verdugo (borracha da borda) */
    /* cabine oca */
    const xa = X(uA), xb = X(uB), lc = xb - xa, xc = (xa + xb) / 2, zc = 0.92, yT = 2.02, yB = borda(uB) + 0.03;
    [-1, 1].forEach((k) => { P.caixa(lc, 0.36, 0.04, xc, Hc + 0.14, k * zc, branco, { r: 0.012 }); P.caixa(lc - 0.3, 0.09, 0.04, xc - 0.15, yT - 0.06, k * zc, branco, { semArred: true }); [xa + 0.03, xc - 0.1].forEach((x) => P.caixa(0.06, yT - Hc - 0.3, 0.038, x, (yT + Hc + 0.3) / 2, k * zc, branco, { semArred: true })); P.caixa(lc - 0.35, yT - Hc - 0.38, 0.008, xc - 0.14, (yT + Hc + 0.26) / 2, k * zc, vid, { semArred: true }); P.tubo([[xb, yB, k * zc], [xb - 0.38, yT, k * zc]], 0.028, branco, { seg: 6 }); });
    { const dx = 0.38, dy = yT - yB, l = Math.hypot(dx, dy); P.caixa(0.01, l, zc * 2 - 0.05, xb - dx / 2, (yB + yT) / 2, 0, vid, { rz: Math.atan2(dx, dy), semArred: true }); }   /* para-brisa */
    P.caixa(lc + 0.22, 0.05, zc * 2 + 0.16, xc - 0.12, yT + 0.02, 0, branco, { r: 0.02 }); P.caixa(0.04, yB - yP, zc * 2, xb, (yB + yP) / 2, 0, branco, { semArred: true });
    [-1, 1].forEach((k) => P.caixa(0.04, yT - yP, zc - 0.29, xa, (yT + yP) / 2, k * (zc + 0.29) / 2, branco, { semArred: true })); P.caixa(0.04, yT - yP - 1.62, 0.6, xa, (yT + yP + 1.62) / 2, 0, branco, { semArred: true });
    P.sub(xa - 0.005, yP, -0.29, { parte: 'porta', movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.5, rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (Q) => { const mad = K.madeira(0x7a4b26); Q.caixa(0.03, 0.8, 0.57, 0, 0.42, 0.29, mad, { semArred: true }); [0.045, 0.535].forEach((z) => Q.caixa(0.03, 0.78, 0.08, 0, 1.21, z, mad, { semArred: true })); Q.caixa(0.03, 0.09, 0.42, 0, 1.555, 0.29, mad, { semArred: true }); Q.caixa(0.008, 0.7, 0.42, 0, 1.17, 0.29, vid, { semArred: true }); Q.caixa(0.07, 0.02, 0.1, 0, 0.86, 0.5, inox, { r: 0.006 }); });
    /* posto do piloto (boreste) */
    const xt = xb - 0.36; P.caixa(0.26, yB - yP - 0.02, 0.78, xb - 0.15, (yB + yP) / 2, 0.46, branco, { r: 0.02 }); P.caixa(0.02, 0.2, 0.7, xb - 0.285, yB - 0.13, 0.46, preto, { semArred: true }); [0.28, 0.46, 0.64].forEach((z) => P.cilDeitado(0.05, 0.012, 'x', xb - 0.297, yB - 0.12, z, K.emissor(0xe5f4ff, 0.7), { seg: 16 }));
    P.toro(0.17, 0.016, xt - 0.02, yB - 0.1, 0.46, preto, { ry: Math.PI / 2, seg: 24, segT: 6 }); P.cilDeitado(0.014, 0.1, 'x', xt + 0.03, yB - 0.1, 0.46, inox, { seg: 8 }); [0, 2.094, 4.189].forEach((a) => P.caixa(0.014, 0.17, 0.02, xt - 0.02, yB - 0.1 + Math.cos(a) * 0.085, 0.46 + Math.sin(a) * 0.085, inox, { rx: a, semArred: true })); P.tubo([[xb - 0.2, yB - 0.01, 0.76], [xb - 0.3, yB + 0.12, 0.76]], 0.012, inox, { seg: 6 }); P.esfera(0.025, xb - 0.3, yB + 0.13, 0.76, preto, { seg: 8, segV: 6 });   /* timão e acelerador */
    P.cil(0.03, 0.05, 0.48, xa + 0.4, yP + 0.24, 0.46, inox, { seg: 10 }); P.caixa(0.4, 0.09, 0.44, xa + 0.4, yP + 0.52, 0.46, est, { r: 0.03 }); P.caixa(0.08, 0.42, 0.42, xa + 0.2, yP + 0.78, 0.46, est, { r: 0.03 });
    /* poço: banco de popa e paiol */
    P.caixa(0.48, 0.36, W * 0.66, X(0) + 0.4, yP + 0.18, 0, branco, { r: 0.015 }); P.caixa(0.46, 0.08, W * 0.65, X(0) + 0.4, yP + 0.4, 0, est, { r: 0.025 }); P.caixa(0.09, 0.3, W * 0.65, X(0) + 0.15, yP + 0.56, 0, est, { r: 0.025 });
    /* guarda-mancebo, cunho e âncora */
    [-1, 1].forEach((k) => { P.tubo([0.67, 0.74, 0.82, 0.9, 0.96, 0.985].map((u, i) => [X(u), borda(u) + (i === 0 ? 0.03 : 0.3), i === 5 ? 0 : k * Math.max(0.03, larg(u) - 0.07)]), 0.012, inox, { curvo: true, seg: 6 }); [0.74, 0.82, 0.9, 0.96].forEach((u) => P.cil(0.009, 0.009, 0.3, X(u), borda(u) + 0.15, k * Math.max(0.03, larg(u) - 0.07), inox, { seg: 6 })); });
    [0.8, -0.8].forEach((k, i) => P.esfera(0.035, X(0.7), borda(0.7) + 0.04, k * (larg(0.7) - 0.09) / 0.8, K.emissor(i ? 0xef4444 : 0x22c55e, 1.6), { seg: 10, segV: 8 }));   /* bombordo (−z) vermelha, boreste (+z) verde */
    P.cil(0.016, 0.02, 0.5, xc - 0.2, yT + 0.29, 0, inox, { seg: 6 }); P.esfera(0.045, xc - 0.2, yT + 0.57, 0, K.emissor(0xffffff, 1.5), { seg: 10, segV: 8 }); P.cilDeitado(0.07, 0.05, 'x', xb - 0.42, yT + 0.12, 0, K.emissor(0xfff7d6, 1.8), { seg: 14 }); P.cil(0.02, 0.03, 0.08, xb - 0.42, yT + 0.06, 0, preto, { seg: 8 });   /* luz de tope e holofote */
    /* motor de popa: cabeçote debaixo da carenagem, perna, placa anticavitação e hélice */
    P.sub(-L / 2 - 0.17, Hc + 0.12, 0, { parte: 'motor' }, (Q) => {
      Q.caixa(0.34, 0.24, 0.3, 0, 0, 0, preto, { r: 0.04 }); Q.caixa(0.18, 0.12, 0.09, 0.14, -0.05, 0, preto); Q.caixa(0.22, 0.18, 0.2, 0, 0.2, 0, K.metal(0x6b7280, 0.4), { r: 0.01 }); Q.cil(0.08, 0.08, 0.03, 0, 0.305, 0, K.metal(0x9ca3af, 0.3), { seg: 18 }); [-1, 1].forEach((k) => { Q.caixa(0.1, 0.14, 0.05, 0.02, 0.2, k * 0.115, K.metal(0x4b5563, 0.4)); [0.15, 0.25].forEach((y) => Q.cilDeitado(0.009, 0.05, 'z', 0.02, y, k * 0.15, K.plastico(0xf5f5f4, 0.3), { seg: 8 })); });
      Q.caixa(0.1, Hc + 0.35, 0.07, 0.0, -(Hc + 0.35) / 2 - 0.08, 0, K.plastico(0x1f2937, 0.4)); Q.caixa(0.3, 0.012, 0.16, -0.05, -Hc + 0.02, 0, preto, { semArred: true }); Q.cilDeitado(0.05, 0.3, 'x', 0, -Hc - 0.2, 0, preto, { seg: 12 });
      Q.sub(-0.17, -Hc - 0.2, 0, { gira: { eixo: 'x', vel: 6 } }, (R) => { R.cilDeitado(0.045, 0.06, 'x', 0, 0, 0, inox, { seg: 10 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; R.caixa(0.012, 0.15, 0.09, 0, Math.cos(a) * 0.1, Math.sin(a) * 0.1, inox, { rx: a, ry: 0.5, semArred: true }); } });
    });
    P.sub(-L / 2 - 0.17, Hc + 0.42, 0, { parte: 'capo', movel: { chave: 'capo', curso: [0, 0.4, 0], rotulos: ['tirar a carenagem do motor', 'pôr a carenagem'] } }, (Q) => { Q.caixa(0.36, 0.05, 0.32, 0, 0.055, 0, K.plastico(0xf8fafc, 0.3), { r: 0.02 }); [-1, 1].forEach((k) => { Q.caixa(0.36, 0.23, 0.012, 0, -0.06, k * 0.154, K.plastico(0xf8fafc, 0.3), { semArred: true }); Q.caixa(0.012, 0.23, 0.3, k * 0.174, -0.06, 0, K.plastico(0xf8fafc, 0.3), { semArred: true }); }); Q.caixa(0.2, 0.05, 0.002, 0, -0.06, 0.1612, azul, { semArred: true }); });
  }
  function barco(P, c, s) {
    if (s.cabine) return lancha(P, c, s);
    const { K, T } = c, branco = K.pintado(s.cor || 0xf8fafc), L = s.L, W = s.W, Hc = s.Hc;
    if (s.aluminio) {
      /* [378ª] "faces invisíveis": o barco era um bloco fechado com um convés por cima — os 3 bancos ficavam ESCONDIDOS dentro dele. Agora o casco é
         uma chapa aberta (seções em V que levantam na proa), com painel de popa, borda, cavernas, piso e bancos à vista. */
      const nX = 14, sec = [[1, 1], [0.97, 0.62], [0.86, 0.3], [0.6, 0.09], [0, 0]], pos = [], idx = [], al = K.metal(0xc0c5cb, 0.35), chapa = al.clone(); chapa.side = T.DoubleSide;
      const larg = (u) => W / 2 * (u < 0.55 ? 0.9 + 0.1 * u / 0.55 : Math.sqrt(Math.max(0.0004, 1 - Math.pow((u - 0.55) / 0.45, 2.4)))), quilha = (u) => Hc * (u < 0.6 ? 0 : 0.75 * Math.pow((u - 0.6) / 0.4, 2)), borda = (u) => Hc * (1 + 0.22 * Math.max(0, u - 0.4));
      for (let i = 0; i <= nX; i++) { const u = i / nX, x = -L / 2 + L * u, w = larg(u), y0 = quilha(u), y1 = borda(u); for (let j = 0; j < 9; j++) { const k = j < 5 ? sec[j] : sec[8 - j], sg = j < 4 ? 1 : j === 4 ? 0 : -1; pos.push(x, y0 + (y1 - y0) * k[1], sg * w * k[0]); } }
      for (let i = 0; i < nX; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; idx.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); P.add(g, chapa, 0, 0, 0);
      const pp = new T.Shape(); for (let j = 0; j < 9; j++) { const k = j < 5 ? sec[j] : sec[8 - j], sg = j < 4 ? 1 : j === 4 ? 0 : -1, z = sg * larg(0) * k[0], y = Hc * k[1]; if (j) pp.lineTo(z, y); else pp.moveTo(z, y); } pp.closePath(); P.extrudar(pp, 0.03, -L / 2 + 0.012, 0, 0, al, { ry: Math.PI / 2 });
      [-1, 1].forEach((k) => P.tubo(Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [-L / 2 + L * u, borda(u), k * larg(u)]; }), 0.02, al, { curvo: true, seg: 6 }));
      P.caixa(L * 0.62, 0.02, W * 0.62, -L * 0.16, 0.085, 0, K.madeira(0x9a6a3e), { semArred: true }); [0.18, -0.02, -0.22, -0.4].forEach((x) => P.caixa(0.04, 0.07, W * 0.5, x * L, 0.045, 0, al, { semArred: true }));
    } else {
      P.add(casco(T, L, W * 0.76, Hc, 0.32), branco, 0, 0.0, 0);
      P.caixa(L * 0.96, 0.03, W * 0.94, -L * 0.01, Hc + 0.015, 0, K.madeira(0xb08350), { semArred: true });   /* convés */
    }
    if (s.cabine) {
      P.caixa(L * 0.3, 0.9, W * 0.7, L * 0.05, Hc + 0.47, 0, branco, { r: 0.08 }); P.caixa(L * 0.02, 0.45, W * 0.66, L * 0.205, Hc + 0.6, 0, K.vidro(0x60a5fa, 0.4), { rz: 0.5, semArred: true });   /* cabine e para-brisa */
      P.sub(L * 0.05 - L * 0.15, Hc + 0.47, 0, { parte: 'porta', movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: 1.4, rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (Q) => Q.caixa(0.03, 0.8, 0.55, 0, 0, 0.27, K.madeira(0x7a4b26)));
      P.cil(0.2, 0.2, 0.03, L * 0.12, Hc + 0.8, 0, K.plastico(0x111111, 0.5), { rz: 1.2, seg: 18 });   /* timão */
      [0.4, -0.4].forEach((z, i) => P.esfera(0.04, L * 0.45, Hc + 0.2, z * W / 1.5, K.emissor(i ? 0x22c55e : 0xef4444, 1.6)));   /* luzes de navegação: bombordo vermelha, boreste verde */
      P.cil(0.02, 0.02, 1.0, -L * 0.1, Hc + 1.4, 0, K.metal(0x9ca3af, 0.3), { seg: 6 }); P.esfera(0.05, -L * 0.1, Hc + 1.92, 0, K.emissor(0xffffff, 1.5));   /* mastro com luz de tope */
    } else { [[0.2, 0.93], [-0.08, 0.95], [-0.36, 0.92]].forEach(([x, f]) => { P.caixa(0.25, 0.04, W * f, x * L, Hc * 0.72, 0, K.madeira(0x9a6a3e)); P.caixa(0.03, Hc * 0.72 - 0.1, 0.06, x * L, (Hc * 0.72 + 0.08) / 2, 0, K.metal(0xc0c5cb, 0.35)); }); }   /* bancos, de borda a borda, com pé no piso */
    /* motor de popa: carenagem (abre), perna e hélice */
    P.sub(-L / 2 - 0.15, Hc + 0.15, 0, { parte: 'motor' }, (Q) => {
      Q.caixa(0.35, 0.5, 0.3, 0, 0.1, 0, K.plastico(0x111827, 0.4), { r: 0.06 });
      Q.caixa(0.1, Hc + 0.45, 0.08, 0.02, -(Hc + 0.25) / 2 - 0.1, 0, K.plastico(0x1f2937, 0.4));
      Q.sub(0.0, -Hc - 0.35, 0, { gira: { eixo: 'x', vel: 6 } }, (R) => { for (let i = 0; i < 3; i++) R.caixa(0.03, 0.18, 0.06, 0, 0, 0, K.metal(0x9ca3af, 0.3), { rx: i / 3 * TAU }); });
    });
    P.sub(-L / 2 - 0.15, Hc + 0.42, 0, { parte: 'capo', movel: { chave: 'capo', curso: [0, 0.35, 0], rotulos: ['tirar a carenagem do motor', 'pôr a carenagem'] } }, (Q) => Q.caixa(0.37, 0.12, 0.32, 0, 0, 0, K.plastico(0xf8fafc, 0.3), { r: 0.05 }));
    if (s.cabine) { P.cil(0.02, 0.03, 0.34, L / 2 - 0.24, Hc + 0.18, 0, K.cromo(), { seg: 8 }); farol(P, K, L / 2 - 0.2, Hc + 0.35, 0, 0.06); }   /* [378ª] pedestal do farol de proa */
  }
  function canoa(P, c, s) {
    const { K, T } = c, L = s.L, W = s.W, m0 = s.madeira ? K.madeira(0x9a6a3e) : K.pintado(s.cor || 0xdc2626), mat = m0.clone();
    mat.side = T.DoubleSide;   /* casco aberto: o lado de dentro também aparece */
    /* casco simétrico por torno achatado (seção em U), pontas levantadas */
    const g = new T.SphereGeometry(1, 32, 12, 0, TAU, Math.PI / 2, Math.PI / 2); g.scale(L / 2, s.H, W / 2); g.translate(0, s.H, 0);   /* meia esfera de baixo, achatada */
    P.add(g, mat, 0, 0, 0);
    P.toro(1, 0.02, 0, s.H, 0, K.madeira(0x7a4b26), { rx: Math.PI / 2, sx: L / 2, sy: W / 2, seg: 48 });   /* borda (amurada) */
    [0.28, -0.28].forEach((x) => P.caixa(0.18, 0.02, W * 0.9, x * L, s.H * 0.7, 0, K.madeira(0x7a4b26)));   /* bancos */
    /* remos (o "motor" da canoa) */
    /* [378ª] deitados no fundo do casco (estavam no ar, ao lado da borda) */
    [[1, 0.1], [-1, -0.1]].forEach(([k, z]) => { P.cil(0.016, 0.016, 1.4, k * 0.25, s.H * 0.155, z, K.madeira(0xc8a06a), { rz: Math.PI / 2, seg: 8 }); P.caixa(0.45, 0.012, 0.16, -k * 0.65, s.H * 0.155, z, K.madeira(0xc8a06a), { r: 0.005 }); P.caixa(0.03, 0.02, 0.11, k * 0.95, s.H * 0.155, z, K.madeira(0xc8a06a), { r: 0.006 }); });
  }
  function navio(P, c, s) {
    const { K, T } = c, L = s.L, W = s.W, preto = K.pintado(0x111827), branco = K.pintado(0xf8fafc), verm = K.pintado(0x991b1b);
    /* [378ª] a popa era um bloco até o fundo e as hélices ficavam DENTRO do casco, sem aparecer: agora há o recorte da popa, com eixos, hélices e leme */
    /* [379ª] as obras vivas (pintura antivegetativa) eram uma caixa vermelha DENTRO do casco: quase não apareciam de perto e, de longe, furavam o casco em manchas. Agora o casco é cortado na
       linha d'água: a parte de baixo é a vermelha */
    const pX = 16, pY = 7.5; cortarY(T, casco(T, L, W * 0.8, s.Hc, 0.12, [pX, pY]), s.Hc * 0.22).forEach((g, i) => { if (g) P.add(g, i ? preto : verm, 0, 0, 0); });
    /* conveses com fileiras de janelas */
    const jan = K.textura('janNavio314', (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e3a5f'; for (let i = 0; i < 32; i++) g.fillRect(i * w / 32 + 3, h * 0.3, w / 32 - 6, h * 0.4); }, 512, 64);
    for (let k = 0; k < 4; k++) P.caixa(L * (0.7 - k * 0.1), 2.8, W * 0.9, -L * 0.04, s.Hc + 1.4 + k * 2.8, 0, jan, { semArred: true });
    /* ponte de comando (com porta) e asas */
    P.caixa(L * 0.06, 8.42, W * 0.88, L * 0.25, s.Hc + 7.0, 0, jan, { semArred: true });   /* [378ª] casario que sustenta a ponte (ela pairava 1,5 m acima do convés) */
    P.caixa(L * 0.06, 3.0, W * 1.02, L * 0.25, s.Hc + 12.7, 0, branco, { semArred: true });
    P.caixa(L * 0.005, 1.4, W * 0.9, L * 0.28, s.Hc + 13.0, 0, K.vidro(0x60a5fa, 0.4), { semArred: true });
    P.sub(L * 0.22, s.Hc + 12.1, W * 0.51, { parte: 'porta', movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.4, rotulos: ['abrir a porta da ponte de comando', 'fechar a porta'] } }, (Q) => Q.caixa(1.0, 2.0, 0.06, 0.5, 0, 0, branco));
    /* chaminés */
    [-0.05, -0.2].forEach((x) => { P.cil(2.2, 2.6, 9, x * L, s.Hc + 15, 0, K.pintado(0xb45309), { seg: 20 }); P.cil(2.25, 2.25, 2, x * L, s.Hc + 19, 0, preto, { seg: 20 }); });
    /* botes salva-vidas nos turcos */
    for (let i = 0; i < 8; i++) [1, -1].forEach((k) => { const xB = -L * 0.2 + i * 9; P.caixa(7, 1.4, 2.4, xB, s.Hc + 10.4, k * (W / 2 + 0.6), K.pintado(0xf97316), { r: 0.4 }); [-2.4, 2.4].forEach((dx) => P.caixa(0.25, 0.3, 2.9, xB + dx, s.Hc + 11.2, k * (W * 0.45 + 0.95), branco, { semArred: true })); });   /* [378ª] turcos: braços presos no convés que seguram o bote */
    /* mastros e luzes */
    P.cil(0.25, 0.25, 14, L * 0.38, s.Hc + 7, 0, branco, { seg: 8 }); P.esfera(0.5, L * 0.38, s.Hc + 14.2, 0, K.emissor(0xffffff, 2));
    [1, -1].forEach((k, i) => P.esfera(0.5, L * 0.25, s.Hc + 13.5, k * (W / 2 + 0.6), K.emissor(i ? 0x22c55e : 0xef4444, 2)));
    /* hélices (sala de máquinas: 4 motores diesel-elétricos — representados pelas hélices) */
    const bronze = K.metal(0xc9a24a, 0.3); [5, -5].forEach((z) => {
      P.cilDeitado(0.4, pX - 8.5, 'x', -L / 2 + 8.5 + (pX - 8.5) / 2, 2.6, z, preto, { seg: 10 }); P.caixa(0.8, 4.6, 0.5, -L / 2 + 10.4, 4.9, z, preto, { semArred: true });   /* eixo e pé de galinha até a popa */
      P.sub(-L / 2 + 8.2, 2.6, z, { gira: { eixo: 'x', vel: 2 } }, (Q) => { Q.cil(0.2, 0.55, 1.4, -0.1, 0, 0, bronze, { rz: Math.PI / 2, seg: 12 }); for (let i = 0; i < 4; i++) Q.sub(0, 0, 0, { rx: i / 4 * TAU }, (R) => R.caixa(0.14, 1.9, 1.1, 0, 1.15, 0, bronze, { ry: 0.6, r: 0.05 })); }); });
    P.caixa(3.4, 7, 0.6, -L / 2 + 4, 4.6, 0, preto, { semArred: true });   /* leme, pendurado na popa e no sentido do navio */
  }
  const DIR = {
    motocicleta: { rotulo: 'Motocicleta (street, scooter, trail) — dirigível', icone: '🏍️', modelos: {
      street_160: { rotulo: 'Moto street 160 cc — 2,02 × 0,74 × 1,08 m (monocilíndrica, 15 cv)', w: 2.02, d: 0.74, h: 1.08, esp: { massa: 130, cv: 15, t100: 11, vmax: 120, wb: 1.32, pneu: '100/80-17' }, build: (P, c) => moto(P, c, { cor: 0xdc2626, R: 0.31, wb: 1.32, larg: 0.1 }) },
      scooter_125: { rotulo: 'Scooter 125 cc — 1,85 × 0,7 × 1,12 m (porta-capacete sob o banco)', w: 1.85, d: 0.7, h: 1.12, esp: { massa: 110, cv: 9, t100: 15, vmax: 95, wb: 1.27, pneu: '90/90-12' }, build: (P, c) => moto(P, c, { cor: 0x0ea5e9, R: 0.24, wb: 1.27, larg: 0.1, scooter: true }) },
      trail_300: { rotulo: 'Moto trail 300 cc — 2,15 × 0,82 × 1,25 m', w: 2.15, d: 0.82, h: 1.25, esp: { massa: 150, cv: 25, t100: 8, vmax: 140, wb: 1.42, pneu: '90/90-21' }, build: (P, c) => moto(P, c, { cor: 0x16a34a, R: 0.36, wb: 1.42, larg: 0.1, trail: true }) },
    } },
    trator: { rotulo: 'Trator agrícola (com arco de proteção ou cabine) — dirigível', icone: '🚜', modelos: {
      rops_75: { rotulo: 'Trator 4×2 de 75 cv com arco de proteção — 3,6 × 2,0 × 2,8 m', w: 3.6, d: 2.0, h: 2.8, esp: { massa: 3400, cv: 75, t100: 40, vmax: 32, wb: 1.85, pneu: '18.4-30' }, build: (P, c) => trator(P, c, { cor: 0x15803d }) },
      cabine_110: { rotulo: 'Trator 4×4 de 110 cv com cabine — 3,9 × 2,1 × 3,0 m', w: 3.9, d: 2.1, h: 3.0, esp: { massa: 4800, cv: 110, t100: 35, vmax: 40, wb: 1.85, pneu: '18.4-34' }, build: (P, c) => trator(P, c, { cor: 0xdc2626, cabine: true }) },
    } },
    barco: { rotulo: 'Barco (lancha com cabine, barco de alumínio) — dirigível', icone: '🚤', modelos: {
      lancha_21: { rotulo: 'Lancha de 21 pés com cabine e motor de popa 150 hp — 6,4 × 2,4 m', w: 6.6, d: 2.4, h: 2.4, esp: { massa: 1300, cv: 150, t100: 9, vmax: 75, wb: 3.5, pneu: '' }, build: (P, c) => barco(P, c, { L: 6.4, W: 2.4, Hc: 0.85, cabine: true }) },
      aluminio_5: { rotulo: 'Barco de alumínio de 5 m com motor de popa 15 hp', w: 5.3, d: 1.7, h: 1.2, esp: { massa: 180, cv: 15, t100: 18, vmax: 35, wb: 2.5, pneu: '' }, build: (P, c) => barco(P, c, { L: 5, W: 1.7, Hc: 0.55, aluminio: true }) },
    } },
    canoa: { rotulo: 'Canoa (canadense de fibra, de madeira) com remos — dirigível (a remo)', icone: '🛶', modelos: {
      canadense: { rotulo: 'Canoa canadense de 4,9 m (fibra), 2 remos', w: 4.9, d: 0.9, h: 0.4, esp: { massa: 30, cv: 1, t100: 99, vmax: 8, wb: 2.5, pneu: '' }, build: (P, c) => canoa(P, c, { L: 4.9, W: 0.9, H: 0.36 }) },
      madeira: { rotulo: 'Canoa de madeira de 6 m (pescador)', w: 6, d: 0.85, h: 0.45, esp: { massa: 90, cv: 1, t100: 99, vmax: 7, wb: 3, pneu: '' }, build: (P, c) => canoa(P, c, { L: 6, W: 0.85, H: 0.4, madeira: true }) },
    } },
    navio: { rotulo: 'Navio transatlântico (de passageiros) — dirigível', icone: '🚢', modelos: {
      transatlantico: { rotulo: 'Transatlântico de 270 m (casco preto, 4 conveses de cabines, 2 chaminés, 16 botes)', w: 270, d: 32, h: 45, esp: { massa: 45000000, cv: 60000, t100: 600, vmax: 45, wb: 160, pneu: '' }, build: (P, c) => navio(P, c, { L: 270, W: 32, Hc: 18 }) },
    } },
  };
  Object.keys(DIR).forEach((t) => {
    const def = DIR[t]; Object.values(def.modelos).forEach((m) => { m.depois = depoisDirigivel; });
    CC.reg(t, { rotulo: def.rotulo, icone: def.icone, cat: 'cidade', semEmpilhar: true, naoApoio: t === 'navio', modelos: def.modelos });
  });
  /* dirigíveis pelo sistema dos carros */
  (function dirigir() {
    const D = window.ODDirigir; if (!D || !D.espec) { setTimeout(dirigir, 600); return; } if (D._novos314) return; D._novos314 = true;
    Object.keys(DIR).forEach((t) => { D.DIRIGIVEIS[t] = 1; });
    const e0 = D.espec, p0 = D.posMotorista;
    D.espec = function (o) {
      if (!o || !DIR[o.tipo]) return e0.apply(this, arguments);
      const mo = OD.modeloDe(o), m = DIR[o.tipo].modelos[mo]; if (!m) return null; const k = o.tipo + ':' + mo;
      return ESP[k] || (ESP[k] = Object.assign({ L: m.w, W: m.d, H: m.h, estilo: 'maquina', nome: m.rotulo, motor: { cil: 1, comb: o.tipo === 'canoa' ? 'remo' : 'Gasolina', desc: m.rotulo } }, m.esp));
    };
    D.posMotorista = function (o) {
      if (!o || !DIR[o.tipo]) return p0.apply(this, arguments);
      const m = DIR[o.tipo].modelos[OD.modeloDe(o)] || {};
      if (o.tipo === 'motocicleta') return { x: -0.15, z: 0, y: 1.55 };
      if (o.tipo === 'trator') return { x: -0.75, z: 0, y: 2.35 };
      if (o.tipo === 'canoa') return { x: -m.w * 0.25, z: 0, y: 0.95 };
      if (o.tipo === 'navio') return { x: 270 * 0.25, z: 0, y: 18 + 13.2 };
      return { x: m.w * 0.1, z: 0, y: o.modelo === 'aluminio_5' ? 1.7 : 1.62, ...(o.modelo === 'aluminio_5' ? {} : { x: -6.4 / 2 + 6.4 * 0.47 + 0.42, z: 0.46 }) };
    };
  })();
  const DOCS = {
    motocicleta: { r: 'Motocicletas: street 160 cc, scooter 125 cc (porta-capacete sob o banco) e trail 300 cc.', u: 'Dirigível: E monta/desce, W/A/S/D, B buzina. Na scooter, E no banco abre o porta-capacete.', m: 'Street 160: ~2,02 m, entre-eixos 1,32 m, ~130 kg, monocilíndrico de ~15 cv. Scooter 125: rodas aro 12, motor sob o banco (CVT). Trail 300: roda dianteira aro 21, suspensão de curso longo.', fontes: ['Abraciclo — dados do setor de motocicletas: https://www.abraciclo.com.br'] },
    trator: { r: 'Trator agrícola 4×2 com arco de proteção (ROPS) e 4×4 com cabine.', u: 'Dirigível. E no capô abre e mostra o motor diesel; na versão com cabine, E na porta.', m: 'Rodas traseiras grandes (18.4-30/34) com garras; motor diesel de 4 cilindros sob o capô; engate de 3 pontos e tomada de força (TDP) atrás; NR-31 exige estrutura de proteção na capotagem (EPC/ROPS) e cinto.', fontes: ['NR-31 — Segurança e saúde no trabalho na agricultura (máquinas, item 31.12)'] },
    barco: { r: 'Barcos: lancha de 21 pés com cabine e motor de popa de 150 hp; barco de alumínio de 5 m com motor de popa de 15 hp.', u: 'Dirigível (no app anda também sobre o chão). E na carenagem do motor; na lancha, E na porta da cabine.', m: 'Luzes de navegação (RIPEAM/COLREG): bombordo (esquerda) vermelha, boreste (direita) verde, tope branca. Motor de popa: carenagem, cabeçote, perna (rabeta) e hélice.', fontes: ['NORMAM-211/DPC (amadores e embarcações de esporte e recreio) — Marinha do Brasil', 'COLREG/RIPEAM — Regulamento Internacional para Evitar Abalroamentos no Mar'] },
    canoa: { r: 'Canoas: canadense de fibra (4,9 m) e de madeira (6 m), com remos.', u: 'Dirigível a remo (bem devagar).', m: 'Canoa canadense: 2 tripulantes ajoelhados ou em bancos, remo de pá única.' },
    navio: { r: 'Navio transatlântico de passageiros de 270 m: casco preto com obras vivas vermelhas, 4 conveses de cabines, ponte de comando, 2 chaminés, 16 botes salva-vidas, mastros e luzes de navegação.', u: 'Dirigível (muito lento); E na porta da ponte de comando.', m: 'Proporções dos grandes transatlânticos (≈ 270 × 32 m, calado ~10 m, 20–30 nós). Botes salva-vidas para todos a bordo (SOLAS, desde o naufrágio de 1912).', fontes: ['SOLAS — Convenção Internacional para a Salvaguarda da Vida Humana no Mar (IMO): https://www.imo.org'] },
  };
  (function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { setTimeout(docs, 600); return; }
    Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; });
    const c = D.carro; if (c && !c._v314) { c._v314 = true; c.u = (c.u || '') + ' Limpador de para-brisa em todos os carros: dirigindo, J liga/desliga; a pé, E na palheta; no painel. Modelos novos: sedã de motor traseiro a ar (inspirado no Fusca 1300), furgoneta, caminhonete compacta e van executiva.'; c.m = (c.m || '') + ' Sedã de motor traseiro (inspirado no VW Fusca 1300 nacional, 1967–1986 e 1993–1996): 4,06 × 1,54 × 1,50 m, entre-eixos 2,40 m, ~780 kg, boxer 1285 cm³ arrefecido a ar com 46 cv SAE, câmbio de 4 marchas, porta-malas dianteiro, suspensão por barras de torção, ~125 km/h.'; c.fontes = (Array.isArray(c.fontes) ? c.fontes : c.fontes ? [c.fontes] : []).concat(['Ficha completa — Fusca 1300 L 1979: https://www.fichacompleta.com.br/carros/volkswagen/fusca-1300-l-1979']); }
  })();
  window.VeiculosNovos = { NOVOS, DIR, LIMP, GRP };
})();
