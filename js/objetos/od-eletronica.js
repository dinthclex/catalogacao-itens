/* =====================================================================================================================
 * js/objetos/od-eletronica.js — [280ª rodada, 23/10/2026] ELETRÔNICA: matriz de contatos (protoboard) funcional no cenário, componentes
 * avulsos, fonte de bancada, multímetro, transformadores, placas de circuito, servo/motor de passo, relé, cabos e jumpers.
 *
 *   • PROTOBOARD (830, 400 e 170 pontos): o 3D mostra a placa com os furos (passo 2,54 mm, trilhos vermelho/azul, letras e números), os
 *     componentes ESPETADOS nos furos (resistor com as faixas de cores do valor, LED com a cúpula que ACENDE conforme a corrente simulada,
 *     CI DIP atravessando o canal, transistor TO-92, capacitores, botões, relé, potenciômetro…), os fios rígidos (dobrados a 90°, rentes à
 *     placa) e flexíveis (arcos) e o borne de entrada da fonte com os cabos banana. O circuito (obj.circuito) é SIMULADO quadro a quadro
 *     enquanto você está por perto: o 555 pisca o LED de verdade no 3D. E na placa abre o MODO PROTOBOARD (js/eletronica/protoboard-modo.js):
 *     colocar/retirar componentes, fios, fonte, multímetro, esquemático, PCB e PCB 3D.
 *   • COMPONENTES avulsos (vão para a mão; também ficam no catálogo como objetos independentes): resistor, LED, capacitores, diodo, transistor,
 *     CI DIP-8/14, indutor, botão, potenciômetro, jumpers (kit), fio rígido (rolo), conectores (borne KF301, barra de pinos, jack P4),
 *     cabos com bornes (banana–jacaré, banana–banana).
 *   • FONTE de bancada LINEAR (2 displays V/A, knobs, bornes banana) e CHAVEADA (colmeia 12 V 5 A); MULTÍMETRO digital (chave seletora gira
 *     com E: V⎓, V~, Ω, A, continuidade; display com a leitura da protoboard mais próxima); TRANSFORMADORES (trafo de núcleo de ferro 127/220 →
 *     12 V, toroidal de ferrite, bobina de núcleo de ar); PLACAS (fenolite face simples, fibra de vidro dupla face, perfurada ilhada);
 *     SERVO SG90, MOTOR DE PASSO 28BYJ-48 (com driver ULN2003) e NEMA 17; RELÉ 5 V (módulo e avulso).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa || !window.CircuitoCore) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, CK = window.CircuitoCore, TAU = Math.PI * 2;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2200 }); } catch (e) { /* ignora */ } };
  const MM = 0.001;
  const novoCircuito = (pl) => ({ placa: pl || 'p830', fonte: { v: 5, ilim: 0.5, ligada: true }, comps: [], fios: [] });
  const circDe = (o, pl) => (o && o.circuito && o.circuito.comps ? o.circuito : novoCircuito(pl || (o && o.modelo) || 'p830'));

  // ═════════════════════════════════════ peças 3D (usadas na placa e avulsas) ═════════════════════════════════════
  const perna = (K) => K.metal(0xc8ccd0, 0.25);
  /** resistor axial entre dois pontos (x0,z0)→(x1,z1) na altura da placa yb; faixas = código de cores */
  function resistor3D(P, K, x0, z0, x1, z1, yb, ohm, deitado) {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, hy = yb + 0.004, bl = Math.min(0.0065, L * 0.7);
    P.sub(xm, 0, zm, { ry: -ang }, (Q) => {
      /* [377ª] "deixe a curva e a haste na vertical com seções circulares, não achatada" — causa: o tubo antigo tinha 4 lados e uma quina seca de 90°, que
         espreme a seção. tuboDobrado faz a dobra com raio e mantém o fio redondo do começo ao fim. */
      [-1, 1].forEach((k) => Q.tuboDobrado([[k * L / 2, yb - 0.004, 0], [k * L / 2, hy, 0], [k * (bl / 2 - 0.0004), hy, 0]], 0.0003, perna(K), { raio: Math.min(0.0009, Math.max(0.0004, (L - bl) * 0.35)), seg: 8 }));
      Q.torno([[0.0002, -bl / 2], [0.0011, -bl / 2], [0.0012, -bl * 0.35], [0.001, -bl * 0.2], [0.001, bl * 0.2], [0.0012, bl * 0.35], [0.0011, bl / 2], [0.0002, bl / 2]], 0, hy, 0, K.plastico(0xd9c7a0, 0.6), { rz: -Math.PI / 2, seg: 16 });
      /* [377ª] as faixas seguem o contorno do corpo (antes tinham um raio só e a primeira e a última sumiam dentro das pontas mais grossas) */
      const rCorpo = (x) => { const u = Math.abs(x) / bl; return u <= 0.2 ? 0.001 : u <= 0.35 ? 0.001 + (u - 0.2) / 0.15 * 0.0002 : 0.0012 - (u - 0.35) / 0.15 * 0.0001; };
      const cs = CK.codigoCores(ohm).concat(['#c9a24a']); cs.forEach((cor, i) => { const xf = -bl * 0.34 + i * bl * (i === 3 ? 0.226 : 0.17), a = xf - 0.00025, b = xf + 0.00025, e = 0.0001; Q.torno([[rCorpo(a) - e, a], [rCorpo(a) + e, a], [rCorpo(xf) + e, xf], [rCorpo(b) + e, b], [rCorpo(b) - e, b]], 0, hy, 0, K.plastico(cor, 0.5), { rz: -Math.PI / 2, seg: 16 }); });
    });
  }
  /** LED 5 mm de pé nos pinos (A em x0, K em x1); devolve a malha da cúpula (material próprio para acender) */
  function led3D(P, K, T, x0, z0, x1, z1, yb, cor, raio) {
    const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, R = raio || 0.0025, h = yb + 0.004;
    P.cil(0.00025, 0.00025, 0.006, x0, yb + 0.001, z0, perna(K), { seg: 4 }); P.cil(0.00025, 0.00025, 0.006, x1, yb + 0.001, z1, perna(K), { seg: 4 });
    const c = new T.Color(cor), mat = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.25, transparent: true, opacity: 0.88 });
    P.cil(R * 1.1, R * 1.1, 0.001, xm, h, zm, K.plastico(cor, 0.3), { seg: 16 });   /* aba */
    const m = P.add(new T.CylinderGeometry(R, R, R * 1.6, 16), mat, xm, h + R * 0.8, zm, { solta: true }); const d = P.add(new T.SphereGeometry(R, 16, 8, 0, TAU, 0, Math.PI / 2), mat, xm, h + R * 1.6, zm, { solta: true });
    return [m, d];
  }
  function dip3D(P, K, pinos, yb, nome) {   /* pinos: [[x,z]...] na ordem do CI */
    const xs = pinos.map((p) => p[0]), zs = pinos.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = x1 - x0 + 0.0018, d = z1 - z0 - 0.0012;
    P.caixa(w, 0.0033, d, (x0 + x1) / 2, yb + 0.0025, (z0 + z1) / 2, K.plastico(0x1b1b1b, 0.5), { r: 0.0004 });
    pinos.forEach(([x, z]) => { const s = z < (z0 + z1) / 2 ? -1 : 1; P.caixa(0.0005, 0.004, 0.0003, x, yb + 0.0005, z, perna(K)); P.caixa(0.0006, 0.0003, 0.0009, x, yb + 0.0018, z - s * 0.0005, perna(K)); });
    const p1 = pinos[0]; P.cil(0.0005, 0.0005, 0.0002, p1[0] + 0.0004, yb + 0.0042, p1[1] - 0.0012 * Math.sign(p1[1] - (z0 + z1) / 2 || 1), K.plastico(0x333333, 0.4), { seg: 10 });   /* marca do pino 1 */
    if (nome) P.plano(w * 0.8, d * 0.5, (x0 + x1) / 2, yb + 0.00432, (z0 + z1) / 2, CC.rotulo(K, 'dip_' + nome, { fundo: '#1b1b1b', nome, cor: '#e5e7eb', tam: 0.5, nomeY: 0.5, w: 128, h: 48 }), { rx: -Math.PI / 2 });
  }
  function to92(P, K, pinos, yb, nome) { const xm = (pinos[0][0] + pinos[2][0]) / 2, zm = (pinos[0][1] + pinos[2][1]) / 2, ang = Math.atan2(pinos[2][1] - pinos[0][1], pinos[2][0] - pinos[0][0]); pinos.forEach(([x, z]) => P.cil(0.00022, 0.00022, 0.008, x, yb + 0.003, z, perna(K), { seg: 4 })); P.sub(xm, yb + 0.009, zm, { ry: -ang }, (Q) => { Q.cil(0.0024, 0.0024, 0.005, 0, 0, 0, K.plastico(0x1b1b1b, 0.5), { seg: 16, theta0: 0 }); Q.caixa(0.0046, 0.005, 0.0012, 0, 0, -0.0012, K.plastico(0x1b1b1b, 0.5)); }); }
  function capEletro3D(P, K, x0, z0, x1, z1, yb, uf) { const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, R = Math.min(0.004, 0.0025 + Math.log10(Math.max(1, uf)) * 0.0008), H = R * 2.4; [[x0, z0], [x1, z1]].forEach(([x, z]) => P.cil(0.0002, 0.0002, 0.003, x, yb + 0.001, z, perna(K), { seg: 4 })); P.cil(R, R, H, xm, yb + 0.002 + H / 2, zm, K.plastico(0x1e3a8a, 0.35), { seg: 18 }); P.cil(R * 1.003, R * 1.003, H * 0.9, xm, yb + 0.002 + H / 2, zm, K.textura('capfaixa', (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#cfd8e3'; g.fillRect(w * 0.7, 0, w * 0.12, h); g.fillStyle = '#1e3a8a'; g.font = 'bold 9px Arial'; for (let y = 6; y < h; y += 12) g.fillText('−', w * 0.72, y); }, 64, 64, { transparent: true }), { seg: 18, aberto: true }); P.cil(R * 0.9, R * 0.9, 0.0003, xm, yb + 0.002 + H, zm, K.metal(0xb8bec4, 0.3), { seg: 18 }); }
  function capCer3D(P, K, x0, z0, x1, z1, yb) { const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, ang = Math.atan2(z1 - z0, x1 - x0); [[x0, z0], [x1, z1]].forEach(([x, z]) => P.cil(0.0002, 0.0002, 0.005, x, yb + 0.002, z, perna(K), { seg: 4 })); P.sub(xm, yb + 0.0065, zm, { ry: -ang }, (Q) => Q.cil(0.0025, 0.0025, 0.0014, 0, 0, 0, K.plastico(0xe07a1a, 0.5), { rx: Math.PI / 2, seg: 16 })); }
  /** fio entre dois furos: rígido (L a 90°, rente) ou flexível (arco) */
  function fio3D(P, K, a, b, yb, cor, flex) {
    const mat = K.plastico(cor || '#1565c0', 0.45);
    if (flex) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), hgt = 0.01 + d * 0.35; P.tubo([[a[0], yb - 0.003, a[1]], [a[0], yb + hgt * 0.5, a[1]], [(a[0] + b[0]) / 2, yb + hgt, (a[1] + b[1]) / 2], [b[0], yb + hgt * 0.5, b[1]], [b[0], yb - 0.003, b[1]]], 0.0006, mat, { cabo: 1, curvo: true, seg: 6 }); [a, b].forEach((p) => P.cil(0.0006, 0.0006, 0.004, p[0], yb + 0.002, p[1], K.plastico(0x111111, 0.4), { seg: 8 })); return; }
    const y = yb + 0.0006, pts = [[a[0], yb - 0.003, a[1]], [a[0], y, a[1]]]; if (Math.abs(a[0] - b[0]) > 1e-5 && Math.abs(a[1] - b[1]) > 1e-5) pts.push([b[0], y, a[1]]); pts.push([b[0], y, b[1]], [b[0], yb - 0.003, b[1]]);
    P.tubo(pts, 0.0004, mat, { seg: 5 });
  }

  // ═════════════════════════════════════ PROTOBOARD (3D) ═════════════════════════════════════
  function texPlaca(K, pl) {
    const PL = CK.PLACAS[pl] || CK.PLACAS.p830, ppm = 12;
    return K.textura('pb280_' + pl, (g, w, h) => {
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); const sx = w / PL.w, sy = h / PL.h;
      if (PL.trilhos) { [[-3, '#1565c0'], [-2, '#d32f2f'], [13, '#d32f2f'], [14, '#1565c0']].forEach(([r, cor]) => { const p = CK.posFuro(pl, 1, r); g.fillStyle = cor; g.fillRect(4 * sx, (p.y + (r === -3 || r === 13 ? -1.5 : 1.5)) * sy - 1, (PL.w - 8) * sx, 2); }); }
      g.fillStyle = '#d8d8d2'; const pe = CK.posFuro(pl, 1, 4), pf = CK.posFuro(pl, 1, 7); g.fillRect(0, (pe.y + 1.6) * sy, w, (pf.y - pe.y - 3.2) * sy);   /* canal central */
      CK.furos(pl).forEach(([c, r]) => { const p = CK.posFuro(pl, c, r); g.fillStyle = '#2a2a2a'; g.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6); });
      g.fillStyle = '#555'; g.font = '8px Arial'; g.textAlign = 'center'; for (let c = 1; c <= PL.cols; c += (c === 1 ? 4 : 5)) { const p = CK.posFuro(pl, c, 0); g.fillText(String(c), p.x * sx, (p.y - 2.2) * sy); }
      for (let r = 0; r <= 11; r++) { if (r === 5 || r === 6) continue; const p = CK.posFuro(pl, 1, r); g.fillText(CK.linhaRotulo(r), (p.x - 2.6) * sx, p.y * sy + 3); }
    }, Math.round(PL.w * ppm), Math.round(PL.h * ppm), { roughness: 0.7 });
  }
  /** furo (c, r) → coordenadas locais (m) com a placa centrada na origem */
  const furoXZ = (pl, c, r) => { const PL = CK.PLACAS[pl] || CK.PLACAS.p830, p = CK.posFuro(pl, c, r); return [(p.x - PL.w / 2) * MM, (p.y - PL.h / 2) * MM]; };
  /* [281ª] VÁRIAS PROTOBOARDS no mesmo objeto (circ.placas, em mm a partir do canto da 1ª): cada placa é desenhada no deslocamento dela e os
     furos/componentes/fios usam a placa de cada um (k.pb, p.pb) */
  function furoXZpb(circ, pb, c, r) { const pls = CK.placasDe(circ), p0 = pls[0], P0 = CK.PLACAS[p0.placa] || CK.PLACAS.p830, pp = CK.placaPorId(circ, pb), q = CK.posFuro(pp.placa, c, r); return [((+pp.x || 0) + q.x - P0.w / 2) * MM, ((+pp.y || 0) + q.y - P0.h / 2) * MM]; }
  function protoboard(P, c) {
    const { K, T } = c, o = c.obj || {}, circ = circDe(o, (o.modelo in CK.PLACAS) ? o.modelo : 'p830'), pls = CK.placasDe(circ), pl = pls[0].placa || 'p830', PL = CK.PLACAS[pl], yb = 0.0085;
    pls.forEach((pp) => { const PLx = CK.PLACAS[pp.placa] || CK.PLACAS.p830, cx = ((+pp.x || 0) + PLx.w / 2 - PL.w / 2) * MM, cz = ((+pp.y || 0) + PLx.h / 2 - PL.h / 2) * MM;
      P.caixa(PLx.w * MM, yb - 0.0006, PLx.h * MM, cx, yb / 2 + 0.0003, cz, K.plastico(0xf4f4f0, 0.6), { r: 0.0008 }); P.plano(PLx.w * MM, PLx.h * MM, cx, yb + 0.00012, cz, texPlaca(K, pp.placa), { rx: -Math.PI / 2 });
      P.caixa(PLx.w * MM - 0.0008, 0.0008, PLx.h * MM - 0.0008, cx, 0.0004, cz, K.plastico(0xf2b705, 0.6)); });   /* fita dupla face embaixo */
    /* resultado DC para o estado inicial dos LEDs (o laço por quadro anima depois) */
    let res = null; try { res = (circ.comps || []).length ? CK.simular(circ, {}, 0) : null; } catch (e) { res = null; }
    const leds = [];
    (circ.comps || []).forEach((k) => {
      const L = CK.LIB[k.tipo]; if (!L) return; const pbk = CK.pbDe(circ, k), pins = CK.pinosDe(k).map(([cc, r]) => furoXZpb(circ, pbk, cc, r));   /* [281ª] placa do componente */
      if (k.tipo === 'resistor') resistor3D(P, K, pins[0][0], pins[0][1], pins[1][0], pins[1][1], yb, +k.valor || L.valor);
      else if (k.tipo === 'diodo' || k.tipo === 'indutor' || k.tipo === 'diodo_ge') { const xm = (pins[0][0] + pins[1][0]) / 2, zm = (pins[0][1] + pins[1][1]) / 2, ang = Math.atan2(pins[1][1] - pins[0][1], pins[1][0] - pins[0][0]), Lb = Math.hypot(pins[1][0] - pins[0][0], pins[1][1] - pins[0][1]); P.tubo([[pins[0][0], yb - 0.003, pins[0][1]], [pins[0][0], yb + 0.003, pins[0][1]], [pins[1][0], yb + 0.003, pins[1][1]], [pins[1][0], yb - 0.003, pins[1][1]]], 0.0003, perna(K), { seg: 4 }); P.sub(xm, yb + 0.003, zm, { ry: -ang }, (Q) => { Q.cil(k.tipo === 'diodo' ? 0.0013 : 0.0018, k.tipo === 'diodo' ? 0.0013 : 0.0018, Math.min(0.006, Lb * 0.6), 0, 0, 0, k.tipo === 'diodo' ? K.plastico(0x1b1b1b, 0.4) : K.plastico(0x2e7d32, 0.5), { rz: Math.PI / 2, seg: 12 }); if (k.tipo === 'diodo') Q.cil(0.00135, 0.00135, 0.0007, Math.min(0.006, Lb * 0.6) * 0.38, 0, 0, K.plastico(0xd0d4d8, 0.4), { rz: Math.PI / 2, seg: 12 }); }); }
      else if (k.tipo === 'led') { const cor = (CK.LEDS[k.cor || 'vermelho'] || CK.LEDS.vermelho).cor, ms = led3D(P, K, T, pins[0][0], pins[0][1], pins[1][0], pins[1][1], yb, cor); const b = res && res.comp[k.id] ? res.comp[k.id].brilho || 0 : 0; ms.forEach((m) => { if (m) { m.userData.led280 = k.id; m.material.emissiveIntensity = b * 2.2; } }); leds.push(k.id); }
      else if (k.tipo === 'cap_eletrolitico') capEletro3D(P, K, pins[0][0], pins[0][1], pins[1][0], pins[1][1], yb, (+k.valor || L.valor) * 1e6);
      else if (k.tipo === 'cap_ceramico' || k.tipo === 'cap_poliester') { if (k.tipo === 'cap_ceramico') capCer3D(P, K, pins[0][0], pins[0][1], pins[1][0], pins[1][1], yb); else { const xm = (pins[0][0] + pins[1][0]) / 2, zm = (pins[0][1] + pins[1][1]) / 2; pins.forEach(([x, z]) => P.cil(0.0002, 0.0002, 0.004, x, yb + 0.001, z, perna(K), { seg: 4 })); P.caixa(0.0072, 0.006, 0.003, xm, yb + 0.006, zm, K.plastico(0xc62828, 0.4), { r: 0.0008 }); } }
      else if (L.dip) dip3D(P, K, pins, yb, k.tipo === 'ci555' ? 'NE555' : '74HC00');
      else if (k.tipo === 'npn' || k.tipo === 'pnp' || k.tipo === 'npn_ge' || k.tipo === 'pnp_ge' || k.tipo === 'reg7805') { if (k.tipo === 'reg7805') { const xm = (pins[0][0] + pins[2][0]) / 2, zm = pins[0][1]; pins.forEach(([x, z]) => P.cil(0.0003, 0.0003, 0.008, x, yb + 0.002, z, perna(K), { seg: 4 })); P.caixa(0.01, 0.009, 0.0045, xm, yb + 0.01, zm, K.plastico(0x1b1b1b, 0.5)); P.caixa(0.01, 0.006, 0.0013, xm, yb + 0.0175, zm - 0.0016, K.metal(0xc8ccd0, 0.25)); } else to92(P, K, pins, yb); }
      else if (k.tipo === 'botao') { const xm = (pins[0][0] + pins[1][0]) / 2, zm = (pins[0][1] + pins[1][1]) / 2; P.caixa(0.006, 0.0035, 0.006, xm, yb + 0.00175, zm, K.plastico(0x1b1b1b, 0.5)); P.cil(0.0018, 0.0018, k.fechado ? 0.0008 : 0.0016, xm, yb + 0.004, zm, K.plastico(0x111111, 0.4), { seg: 14 }); }
      else if (k.tipo === 'chave_hh') { const xm = pins[1][0], zm = pins[1][1]; P.caixa(0.0086, 0.0045, 0.0035, xm, yb + 0.0025, zm, K.metal(0xb8bec4, 0.3)); P.caixa(0.0015, 0.004, 0.0015, xm + (k.pos ? 0.0015 : -0.0015), yb + 0.0065, zm, K.plastico(0x1b1b1b, 0.5)); }
      else if (k.tipo === 'pot') { const xm = pins[1][0], zm = pins[1][1]; P.cil(0.0045, 0.0045, 0.006, xm, yb + 0.004, zm - 0.004, K.plastico(0x1565c0, 0.4), { seg: 18 }); P.cil(0.002, 0.002, 0.004, xm, yb + 0.009, zm - 0.004, K.plastico(0xf4f4f2, 0.4), { seg: 12 }); }
      else if (k.tipo === 'rele') { const xs = pins.map((p) => p[0]), zs = pins.map((p) => p[1]); P.caixa(Math.max(...xs) - Math.min(...xs) + 0.004, 0.015, Math.max(...zs) - Math.min(...zs) + 0.004, (Math.max(...xs) + Math.min(...xs)) / 2, yb + 0.0075, (Math.max(...zs) + Math.min(...zs)) / 2, K.plastico(0x1565c0, 0.35), { r: 0.0006 }); }
      else if (k.tipo === 'bateria9v') { pins.forEach(([x, z], i) => P.tubo([[x, yb - 0.003, z], [x, yb + 0.006, z], [x - 0.02, yb + 0.01, z + 0.02 + i * 0.004], [x - 0.04, yb, z + 0.04]], 0.0007, K.plastico(i ? 0x111111 : 0xd32f2f, 0.4), { cabo: 1, curvo: true, seg: 6 })); P.caixa(0.026, 0.017, 0.048, pins[0][0] - 0.05, 0.0085, pins[0][1] + 0.06, K.plastico(0x1b1b1b, 0.4), { r: 0.002 }); }
      else { const xm = pins.reduce((s, p) => s + p[0], 0) / pins.length, zm = pins.reduce((s, p) => s + p[1], 0) / pins.length; pins.forEach(([x, z]) => P.cil(0.00025, 0.00025, 0.004, x, yb + 0.001, z, perna(K), { seg: 4 })); P.cil(0.005, 0.005, 0.008, xm, yb + 0.005, zm, K.plastico(k.tipo === 'buzzer' ? 0x111111 : k.tipo === 'motor' ? 0xc8ccd0 : 0x1565c0, 0.4), { seg: 16 }); }
    });
    /* fios + borne de entrada da fonte (F+ / F−) na borda esquerda */
    const bx = -PL.w / 2 * MM - 0.012, bz = { 'F+': -0.006, 'F-': 0.006 };
    if ((circ.fios || []).some((f) => f.a.term || f.b.term)) { P.caixa(0.01, 0.01, 0.022, bx, 0.005, 0, K.plastico(0x1d4ed8, 0.4), { r: 0.001 }); [['F+', 0xd32f2f], ['F-', 0x111111]].forEach(([t, cor]) => { P.cil(0.0018, 0.0018, 0.004, bx, 0.012, bz[t], K.metal(0xc8ccd0, 0.25), { seg: 10 }); P.tubo([[bx - 0.004, 0.006, bz[t]], [bx - 0.05, 0.01, bz[t] * 3], [bx - 0.12, 0.004, bz[t] * 6]], 0.0015, K.plastico(cor, 0.4), { cabo: 1, curvo: true, seg: 6 }); P.cil(0.003, 0.003, 0.02, bx - 0.13, 0.004, bz[t] * 6, K.plastico(cor, 0.4), { rz: Math.PI / 2, seg: 10 }); }); }
    (circ.fios || []).forEach((f) => { if (f.a.ext || f.b.ext) return; /* [281ª] fio para outra protoboard: desenhado no mundo (cabosExternos) */ const pt = (p) => (p.term ? [bx, bz[p.term] || 0] : furoXZpb(circ, CK.pbDe(circ, p), p.c, p.r)); fio3D(P, K, pt(f.a), pt(f.b), yb, f.cor, f.flex || !!(f.a.term || f.b.term)); });
    if (c.g) c.g.userData.pb280 = { leds };
  }
  CC.reg('protoboard', { rotulo: 'Protoboard / matriz de contatos (830, 400, 170 pontos)', icone: '🔌', cat: 'eletronica', modelos: {
    p830: { rotulo: 'Protoboard 830 pontos (165 × 55 mm)', info: 'E abre o MODO PROTOBOARD (componentes, fios, fonte, multímetro, esquemático, PCB)', w: 0.1651, d: 0.0546, h: 0.03, build: protoboard },
    p400: { rotulo: 'Protoboard 400 pontos (83 × 55 mm)', w: 0.083, d: 0.0546, h: 0.03, build: protoboard },
    p170: { rotulo: 'Mini protoboard 170 pontos (46 × 35 mm)', w: 0.046, d: 0.035, h: 0.03, build: protoboard },
    exemplo_led: { rotulo: 'Protoboard 830 com exemplo: LED + resistor', w: 0.1651, d: 0.0546, h: 0.03, build: (P, c) => { if (c.obj && !c.obj.circuito) c.obj.circuito = JSON.parse(JSON.stringify(CK.EXEMPLOS.led)); protoboard(P, c); } },
    exemplo_555: { rotulo: 'Protoboard 830 com exemplo: 555 piscando um LED', w: 0.1651, d: 0.0546, h: 0.03, build: (P, c) => { if (c.obj && !c.obj.circuito) c.obj.circuito = JSON.parse(JSON.stringify(CK.EXEMPLOS.pisca555)); protoboard(P, c); } },
  },
  painelExtra: (o) => { const ci = circDe(o); return '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Circuito</div><div style="font-size:12px">' + (ci.comps || []).length + ' componentes · ' + (ci.fios || []).length + ' fios · fonte ' + CK.fmt(ci.fonte ? ci.fonte.v : 5, 'V') + '</div><button type="button" class="btn btn-sm" data-pbmodo>🔧 Abrir o modo protoboard</button></div>'; },
  wireExtra: (panel, obj) => { const b = panel.querySelector('[data-pbmodo]'); if (b) b.addEventListener('click', () => abrirModo(obj)); } });
  function abrirModo(o) { if (window.ProtoboardModo) ProtoboardModo.abrir(o, { gravar: (circ) => CC.gravarObj(o, { circuito: circ }) }); else toast('Modo protoboard indisponível.'); }

  /* simulação quadro a quadro (transitório) das protoboards perto da câmera → LEDs acendem/apagam no 3D */
  const EST = new Map();   /* id → { estado, res } */
  /* [281ª] simulação por GRUPO: protoboards do cenário ligadas por fios externos são simuladas juntas (CircuitoCore.mesclar); os resultados
     voltam para cada uma (ids 'objeto/componente'). "Configurações 3D › Elementos simulados" desligado = tudo parado. */
  const simLigada = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.simulados3D !== false; };
  (function ganchoQ() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoQ, 400); return; } if (E._pb280) return; E._pb280 = true;
    E.porQuadro.push((dt, view, eng) => { try {
      eng = eng || (view && view._engine); if (!eng || !eng._group || !view || !view._map || !view._camera) return; if (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'protoboard')) return; dt = Math.min(0.1, dt || 0.016); const cam = view._camera;
      try { cabosExternos(eng, view); } catch (er) { /* ignora */ }
      if (!simLigada()) return;
      const grupos3D = new Map(), objs = [];
      eng._group.children.forEach((g) => { const o = g.userData && g.userData.objRef; if (!o || o.tipo !== 'protoboard' || !o.circuito || !(o.circuito.comps || []).length) return; if (Math.hypot(o.x - cam.x, o.y - cam.z) > 8) return; grupos3D.set(o.id, g); objs.push(o); });
      if (!objs.length) return;
      /* objetos ligados por fio externo entram no grupo mesmo longe (o circuito é um só) */
      const todos = (view._map.objects || []).filter((o) => o.tipo === 'protoboard' && o.circuito), porId = new Map(todos.map((o) => [o.id, o]));
      const G = CK.gruposLigados(todos).filter((gr) => gr.some((o) => grupos3D.has(o.id)));
      G.forEach((gr) => {
        const chave = gr.map((o) => o.id).sort().join('+'); let st = EST.get(chave);
        const ver = gr.map((o) => o.circuito);
        if (!st || st.ver.length !== ver.length || st.ver.some((v, i) => v !== ver[i])) { st = { estado: {}, ver, res: null, m: gr.length > 1 ? CK.mesclar(gr) : null }; EST.set(chave, st); gr.forEach((o) => EST.set(o.id, st)); }
        st.res = CK.avancar(st.m ? st.m.circ : gr[0].circuito, st.estado, dt, 1e-3);
        gr.forEach((o) => { const g = grupos3D.get(o.id); if (!g) return; g.traverse((m) => { const id = m.userData && m.userData.led280; if (id && m.material) { const r = st.res.comp[st.m ? o.id + '/' + id : id]; m.material.emissiveIntensity = r ? Math.min(3, (r.brilho || 0) * 2.2) : 0; } }); });
        void porId;
      });
    } catch (er) { /* ignora */ } }); })();
  /* [281ª] FIOS ENTRE PROTOBOARDS DO CENÁRIO: tubos no mundo, do furo de uma ao furo da outra (refeitos quando algo muda) */
  const CAB = { malhas: new Map(), t: 0 };
  function cabosExternos(eng, view) {
    const agora = performance.now(); if (agora - CAB.t < 500) return; CAB.t = agora;
    const T = eng.THREE, objs = (view._map.objects || []).filter((o) => o.tipo === 'protoboard' && o.circuito), porId = new Map(objs.map((o) => [o.id, o])), vistos = new Set();
    const grupoDe = (id) => { let g = null; eng._group.children.forEach((x) => { if (!g && x.userData && x.userData.objRef && x.userData.objRef.id === id) g = x; }); return g; };
    objs.forEach((o) => (o.circuito.fios || []).forEach((f) => {
      const ext = f.a.ext ? f.a : f.b.ext ? f.b : null; if (!ext) return; const loc = ext === f.a ? f.b : f.a, alvo = porId.get(ext.ext); if (!alvo || loc.term) return;
      const k = o.id + '/' + f.id, ga = grupoDe(o.id), gb = grupoDe(alvo.id); if (!ga || !gb) return; vistos.add(k);
      const [ax, az] = furoXZpb(o.circuito, CK.pbDe(o.circuito, loc), loc.c, loc.r), [bx, bz] = furoXZpb(alvo.circuito, ext.pb || CK.placasDe(alvo.circuito)[0].id, ext.c, ext.r);
      ga.updateMatrixWorld(true); gb.updateMatrixWorld(true);
      const A = ga.localToWorld(new T.Vector3(ax, 0.0085, az)), B = gb.localToWorld(new T.Vector3(bx, 0.0085, bz)), sig = [A.x, A.y, A.z, B.x, B.y, B.z].map((v) => v.toFixed(4)).join(',') + (f.cor || '');
      const atual = CAB.malhas.get(k); if (atual && atual.sig === sig && atual.mesh.parent) return;
      if (atual) { atual.mesh.parent && atual.mesh.parent.remove(atual.mesh); atual.mesh.geometry.dispose(); }
      const d = A.distanceTo(B), alto = 0.02 + d * 0.25, pts = [A.clone().add(new T.Vector3(0, -0.003, 0)), A.clone().add(new T.Vector3(0, alto * 0.6, 0)), A.clone().lerp(B, 0.5).add(new T.Vector3(0, alto, 0)), B.clone().add(new T.Vector3(0, alto * 0.6, 0)), B.clone().add(new T.Vector3(0, -0.003, 0))];
      const cvJ = new T.CatmullRomCurve3(pts), mesh = new T.Mesh((window.Cabos378 ? Cabos378.tubo(T, cvJ, 40, 0.0007, 6) : new T.TubeGeometry(cvJ, 40, 0.0007, 6, false)), new T.MeshStandardMaterial({ color: f.cor || '#f57c00', roughness: 0.45 })); mesh.userData = { semPick: true, naoSalvar: true, caboPb281: k };
      (eng.scene || eng._group).add(mesh); CAB.malhas.set(k, { sig, mesh });
    }));
    CAB.malhas.forEach((v, k) => { if (!vistos.has(k)) { v.mesh.parent && v.mesh.parent.remove(v.mesh); v.mesh.geometry.dispose(); v.mesh.material.dispose(); CAB.malhas.delete(k); } });
  }
  /* 2D: linha tracejada entre as protoboards ligadas */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const m = R && (R.mapData || R._map); if (!m || !m.objects) return; const pbs = m.objects.filter((o) => o.tipo === 'protoboard' && o.circuito && (o.circuito.fios || []).some((f) => f.a.ext || f.b.ext)); if (!pbs.length) return;
    const porId = new Map(m.objects.map((o) => [o.id, o])); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
    pbs.forEach((o) => (o.circuito.fios || []).forEach((f) => { const e = f.a.ext ? f.a : f.b.ext ? f.b : null; const b = e && porId.get(e.ext); if (!b) return; const p = R.worldToScreen(o.x, o.y), q = R.worldToScreen(b.x, b.y); ctx.strokeStyle = f.cor || '#f57c00'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }));
    ctx.restore();
  });
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 400); return; } if (I._pb280) return; I._pb280 = true;
    I.registrar({ id: 'protoboard-280', prioridade: 29, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'protoboard' || mi.dist > 2.2) return null; return { rotulo: 'abrir o modo protoboard', executar: () => { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrirModo(o); } }; } }); })();
  window.Protoboard3D = { estado: (id) => EST.get(id), furoXZ, furoXZpb, abrirModo, simLigada };

  // ═════════════════════════════════════ COMPONENTES AVULSOS ═════════════════════════════════════
  function avulso(P, c, tipo, s) {
    const { K, T } = c, y = 0.0, L = 0.026;
    if (tipo === 'resistor') { resistor3D(P, K, -L / 2, 0, L / 2, 0, 0.0004, s.ohm || 1000); return; }
    if (tipo === 'led') { const ms = led3D(P, K, T, -0.00127, 0, 0.00127, 0, 0.002, (CK.LEDS[s.cor] || CK.LEDS.vermelho).cor, s.r); P.cil(0.00025, 0.00025, 0.026, -0.00127, 0.0, 0, perna(K), { rz: Math.PI / 2 }); return; }
    if (tipo === 'eletrolitico') { capEletro3D(P, K, -0.001, 0, 0.001, 0, 0.0, s.uf || 100); return; }
    if (tipo === 'ceramico') { capCer3D(P, K, -0.00254, 0, 0.00254, 0, 0); return; }
    if (tipo === 'dip') { const n = s.n || 8, pins = []; for (let i = 0; i < n / 2; i++) pins.push([i * 0.00254, 0.0038]); for (let i = n / 2 - 1; i >= 0; i--) pins.push([i * 0.00254, -0.0038]); dip3D(P, K, pins.map(([x, z]) => [x - (n / 2 - 1) * 0.00127, z]), 0.004, s.nome); return; }
    if (tipo === 'to92') { to92(P, K, [[-0.00254, 0], [0, 0], [0.00254, 0]], 0.004); return; }
    if (tipo === 'diodo') { P.cil(0.0003, 0.0003, 0.05, 0, 0.0013, 0, perna(K), { rz: Math.PI / 2, seg: 6 }); P.cil(0.0013, 0.0013, 0.0052, 0, 0.0013, 0, K.plastico(0x1b1b1b, 0.4), { rz: Math.PI / 2, seg: 12 }); P.cil(0.00135, 0.00135, 0.0008, 0.0019, 0.0013, 0, K.plastico(0xd0d4d8, 0.4), { rz: Math.PI / 2, seg: 12 }); return; }
    if (tipo === 'botao') { P.caixa(0.006, 0.0035, 0.006, 0, 0.00175, 0, K.plastico(0x1b1b1b, 0.5)); P.cil(0.0018, 0.0018, 0.0016, 0, 0.0043, 0, K.plastico(0x111111, 0.4), { seg: 14 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.0006, 0.0025, 0.0003, a * 0.0032, 0.0005, b * 0.0022, perna(K))); return; }
    if (tipo === 'pot') { P.cil(0.0085, 0.0085, 0.006, 0, 0.003, 0, K.metal(0xb8bec4, 0.3), { seg: 22 }); P.cil(0.0035, 0.0035, 0.007, 0, 0.0095, 0, K.metal(0xc8ccd0, 0.25), { seg: 14 }); P.cil(0.003, 0.003, 0.015, 0, 0.02, 0, K.metal(0xc8ccd0, 0.2), { seg: 12 }); [-1, 0, 1].forEach((k) => P.caixa(0.001, 0.005, 0.0004, k * 0.005, 0.0, 0.009, perna(K))); return; }
    if (tipo === 'indutor') { P.cil(0.0003, 0.0003, 0.04, 0, 0.002, 0, perna(K), { rz: Math.PI / 2, seg: 6 }); P.cil(0.002, 0.002, 0.008, 0, 0.002, 0, K.plastico(0x2e7d32, 0.5), { rz: Math.PI / 2, seg: 12 }); return; }
    if (tipo === 'jumpers') { const cores = [0xd32f2f, 0x111111, 0x1565c0, 0x2e7d32, 0xf2b705, 0xf57c00, 0x7b1fa2, 0xf4f4f4]; for (let i = 0; i < 16; i++) { const z = -0.02 + i * 0.0026; P.tubo([[-0.08, 0.001, z], [-0.02, 0.003, z + Math.sin(i) * 0.004], [0.04, 0.002, z], [0.08, 0.001, z]], 0.0006, K.plastico(cores[i % 8], 0.45), { cabo: 1, curvo: true, seg: 5 }); [-0.085, 0.085].forEach((x) => P.caixa(0.012, 0.0024, 0.0024, x, 0.0013, z, K.plastico(0x111111, 0.4))); } return; }
    if (tipo === 'fio_rolo') { P.cil(0.025, 0.025, 0.02, 0, 0.012, 0, K.plastico(0xf2f2f2, 0.5), { seg: 24, aberto: true }); for (let i = 0; i < 6; i++) P.toro(0.022, 0.0009, 0, 0.004 + i * 0.0018, 0, K.plastico(s.cor || 0x1565c0, 0.45), { rx: Math.PI / 2, seg: 30, segT: 5 }); [0, 0.022].forEach((yy) => P.cil(0.032, 0.032, 0.002, 0, 0.002 + yy, 0, K.plastico(0x1b1b1b, 0.5), { seg: 24 })); return; }
    if (tipo === 'borne') { P.caixa(0.01, 0.01, 0.0076, 0, 0.005, 0, K.plastico(0x1d4ed8, 0.4), { r: 0.0005 }); [-1, 1].forEach((k) => { P.cil(0.0012, 0.0012, 0.003, k * 0.0025, 0.0105, 0, K.metal(0xc8ccd0, 0.25), { seg: 10 }); P.caixa(0.0005, 0.004, 0.0005, k * 0.0025, -0.0015, 0, perna(K)); P.caixa(0.0019, 0.0002, 0.0004, k * 0.0025, 0.01205, 0, K.plastico(0x111111, 0.6), { ry: 0.5, semArred: true }); P.caixa(0.0034, 0.0036, 0.0006, k * 0.0025, 0.0034, 0.0038, K.plastico(0x0b0b0c, 0.7), { semArred: true }); P.caixa(0.0026, 0.0009, 0.0011, k * 0.0025, 0.0022, 0.0038, K.metal(0xc8ccd0, 0.25), { semArred: true }); }); return; }   /* [378ª] bocas dos fios com o grampo e a fenda dos parafusos */
    if (tipo === 'header') { for (let i = 0; i < 20; i++) { const x = -0.0254 + i * 0.00254; P.caixa(0.00254, 0.0025, 0.00254, x, 0.00125, 0, K.plastico(0x111111, 0.4)); P.caixa(0.00064, 0.0115, 0.00064, x, 0.0035, 0, K.metal(0xc9a24a, 0.2)); } return; }
    if (tipo === 'p4') { P.caixa(0.009, 0.011, 0.014, 0, 0.0055, 0, K.plastico(0x111111, 0.4)); P.cil(0.0032, 0.0032, 0.001, 0, 0.0055, 0.0071, K.plastico(0x2a2a2a, 0.5), { rx: Math.PI / 2, seg: 14 }); P.cil(0.001, 0.001, 0.0012, 0, 0.0055, 0.0072, K.metal(0xc8ccd0, 0.25), { rx: Math.PI / 2, seg: 10 }); return; }
    if (tipo === 'cabo_banana') { [0xd32f2f, 0x111111].forEach((cor, i) => { const z = i * 0.03 - 0.015; P.tubo([[-0.25, 0.004, z], [-0.1, 0.02, z + 0.02], [0.05, 0.006, z - 0.01], [0.22, 0.004, z]], 0.0018, K.plastico(cor, 0.45), { cabo: 1, curvo: true, seg: 8 }); P.cil(0.0035, 0.004, 0.025, -0.265, 0.004, z, K.plastico(cor, 0.4), { rz: Math.PI / 2, seg: 12 }); P.cil(0.002, 0.002, 0.018, -0.287, 0.004, z, K.metal(0xc8a24a, 0.2), { rz: Math.PI / 2, seg: 8 }); if (s.jacare) { P.caixa(0.035, 0.008, 0.009, 0.24, 0.005, z, K.plastico(cor, 0.4), { r: 0.002 }); P.caixa(0.016, 0.003, 0.007, 0.262, 0.009, z, K.metal(0xc8ccd0, 0.25), { rz: 0.15 }); P.caixa(0.016, 0.003, 0.007, 0.262, 0.002, z, K.metal(0xc8ccd0, 0.25), { rz: -0.15 }); } else { P.cil(0.0035, 0.004, 0.025, 0.235, 0.004, z, K.plastico(cor, 0.4), { rz: Math.PI / 2, seg: 12 }); P.cil(0.002, 0.002, 0.018, 0.257, 0.004, z, K.metal(0xc8a24a, 0.2), { rz: Math.PI / 2, seg: 8 }); } }); return; }
  }
  const COMP = {
    resistor_1k: ['Resistor 1 kΩ ¼ W (marrom, preto, vermelho, ouro)', 'resistor', { ohm: 1000 }, 0.028, 0.003, 0.004], resistor_330: ['Resistor 330 Ω ¼ W', 'resistor', { ohm: 330 }, 0.028, 0.003, 0.004], resistor_10k: ['Resistor 10 kΩ ¼ W', 'resistor', { ohm: 10000 }, 0.028, 0.003, 0.004],
    led_vermelho: ['LED 5 mm vermelho', 'led', { cor: 'vermelho' }, 0.03, 0.006, 0.01], led_verde: ['LED 5 mm verde', 'led', { cor: 'verde' }, 0.03, 0.006, 0.01], led_azul: ['LED 5 mm azul', 'led', { cor: 'azul' }, 0.03, 0.006, 0.01], led_3mm: ['LED 3 mm amarelo', 'led', { cor: 'amarelo', r: 0.0015 }, 0.03, 0.004, 0.008],
    eletrolitico_100u: ['Capacitor eletrolítico 100 µF 25 V', 'eletrolitico', { uf: 100 }, 0.008, 0.008, 0.014], ceramico_100n: ['Capacitor cerâmico 100 nF (104)', 'ceramico', {}, 0.007, 0.003, 0.009],
    diodo_1n4007: ['Diodo 1N4007', 'diodo', {}, 0.05, 0.003, 0.003], indutor_100u: ['Indutor 100 µH (choque axial)', 'indutor', {}, 0.04, 0.004, 0.004],
    bc548: ['Transistor NPN BC548 (TO-92)', 'to92', {}, 0.006, 0.005, 0.018], ne555: ['CI NE555 (DIP-8)', 'dip', { n: 8, nome: 'NE555' }, 0.011, 0.01, 0.006], hc00: ['CI 74HC00 (DIP-14)', 'dip', { n: 14, nome: '74HC00' }, 0.019, 0.01, 0.006],
    botao: ['Botão tátil 6 × 6 mm', 'botao', {}, 0.007, 0.006, 0.005], pot_10k: ['Potenciômetro 10 kΩ (eixo 15 mm)', 'pot', {}, 0.017, 0.02, 0.028],
    jumpers: ['Kit de jumpers macho-macho 20 cm (16 un.)', 'jumpers', {}, 0.18, 0.045, 0.005], fio_rolo: ['Fio rígido 22 AWG para protoboard (rolo)', 'fio_rolo', { cor: 0x1565c0 }, 0.064, 0.064, 0.025],
    borne_kf301: ['Conector borne KF301 2 vias', 'borne', {}, 0.01, 0.008, 0.012], header: ['Barra de pinos macho 1×20 (180°)', 'header', {}, 0.052, 0.003, 0.009], jack_p4: ['Jack P4 fêmea (DC 5,5 × 2,1 mm)', 'p4', {}, 0.009, 0.015, 0.011],
    cabo_banana_jacare: ['Cabos de teste banana–jacaré (par)', 'cabo_banana', { jacare: true }, 0.56, 0.08, 0.012], cabo_banana: ['Cabos banana–banana (par)', 'cabo_banana', {}, 0.56, 0.08, 0.01],
  };
  CC.reg('componente-eletronico', { rotulo: 'Componente eletrônico (resistor, LED, capacitor, transistor, CI, jumpers, conectores, cabos)', icone: '🔩', cat: 'eletronica', mao: true, nomeMao: 'o componente',
    modelos: Object.fromEntries(Object.entries(COMP).map(([k, [rot, tipo, s, w, d, h]]) => [k, { rotulo: rot, info: 'No modo protoboard (E na placa) o mesmo componente é colocado nos furos e funciona.', w, d, h, build: (P, c) => avulso(P, c, tipo, s) }])) });

  // ═════════════════════════════════════ FONTE / MULTÍMETRO / TRAFOS / PLACAS / MOTORES / RELÉ ═════════════════════════════════════
  function texDisplay(K, chave, txt, cor) { return K.textura('disp_' + chave, (g, w, h) => { g.fillStyle = '#06110a'; g.fillRect(0, 0, w, h); g.fillStyle = cor || '#ff3b2f'; g.font = 'bold ' + Math.round(h * 0.75) + 'px "Courier New", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(txt, w - 6, h / 2 + 2); }, 160, 56, { emissive: 0xffffff, emissiveIntensity: 0.5 }); }
  function fonteBancada(P, c, s) {
    const { K } = c, o = c.obj || {}, lig = o.ligado !== false;
    if (s.chaveada) { P.caixa(0.199, 0.05, 0.098, 0, 0.025, 0, K.metal(0xb8bec4, 0.35)); P.textura; P.plano(0.18, 0.085, 0, 0.0502, 0, K.textura('colmeia', (g, w, h) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2d31'; for (let y = 6; y < h; y += 10) for (let x = 6 + ((y / 10) % 2) * 5; x < w; x += 10) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); } }, 256, 128), { rx: -Math.PI / 2 }); P.caixa(0.04, 0.012, 0.012, -0.08, 0.012, 0.055, K.plastico(0x111111, 0.4)); for (let i = 0; i < 9; i++) P.cil(0.0015, 0.0015, 0.004, -0.095 + i * 0.0095, 0.02, 0.05, K.metal(0xc8ccd0, 0.3), { rx: Math.PI / 2, seg: 8 }); P.caixa(0.004, 0.004, 0.002, 0.08, 0.04, 0.05, lig ? K.led(0x22c55e) : K.plastico(0x0a3a1a, 0.5)); return; }
    const v = +o.tensao || 5, i = (() => { const near = (window.View3D && View3D._map && (View3D._map.objects || []).filter((q) => q.tipo === 'protoboard')) || []; let best = null; near.forEach((q) => { if (Math.hypot(q.x - o.x, q.y - o.y) < 1.5) best = q; }); const st = best && EST.get(best.id); return st && st.res && st.res.fonteI ? Math.abs(st.res.fonteI) : 0; })();
    P.caixa(0.13, 0.15, 0.26, 0, 0.075, 0, K.pintado(0xd8dce0), { r: 0.006 }); P.caixa(0.13, 0.15, 0.004, 0, 0.075, 0.13, K.plastico(0x1d4ed8, 0.45));
    P.plano(0.055, 0.019, -0.03, 0.12, 0.1325, lig ? texDisplay(K, 'v' + v.toFixed(2), v.toFixed(2)) : K.plastico(0x06110a, 0.4)); P.plano(0.055, 0.019, 0.032, 0.12, 0.1325, lig ? texDisplay(K, 'a' + i.toFixed(3), i.toFixed(3), '#2bff6a') : K.plastico(0x06110a, 0.4));
    [[-0.03, 'V'], [0.032, 'A']].forEach(([x]) => P.cil(0.011, 0.012, 0.012, x, 0.08, 0.137, K.plastico(0x1b1b1b, 0.4), { rx: Math.PI / 2, seg: 18 }));
    [[-0.04, 0xd32f2f], [-0.012, 0x111111], [0.016, 0x2e7d32]].forEach(([x, cor]) => { P.cil(0.0065, 0.0065, 0.012, x, 0.035, 0.137, K.plastico(cor, 0.4), { rx: Math.PI / 2, seg: 14 }); P.cil(0.002, 0.002, 0.013, x, 0.035, 0.138, K.metal(0xc8a24a, 0.2), { rx: Math.PI / 2, seg: 8 }); });   /* bornes banana */
    P.caixa(0.02, 0.012, 0.008, 0.045, 0.035, 0.135, lig ? K.plastico(0xd32f2f, 0.4) : K.plastico(0x5a1010, 0.4), { r: 0.002, parte: 'ligar' });
  }
  CC.reg('fonte-bancada', { rotulo: 'Fonte de alimentação (bancada linear, chaveada)', icone: '🔋', cat: 'eletronica', ligarSemParte: false, modelos: {
    linear: { rotulo: 'Fonte de bancada linear 0–30 V / 0–5 A (displays V e A)', info: 'Mostra a corrente da protoboard ao lado (a até 1,5 m). Tensão: campo "tensao". E no botão liga.', w: 0.13, d: 0.27, h: 0.15, build: (P, c) => fonteBancada(P, c, {}) },
    chaveada: { rotulo: 'Fonte chaveada colmeia 12 V 5 A (60 W)', w: 0.2, d: 0.1, h: 0.05, build: (P, c) => fonteBancada(P, c, { chaveada: true }) },
  } });
  CC.ligavel('fonte-bancada', ['ligar a fonte', 'desligar a fonte']);
  const MODOS_MM = ['OFF', 'V⎓', 'V~', 'Ω', 'A', '🔊'];
  function multimetro(P, c) {
    const { K } = c, o = c.obj || {}, m = (o.mmModo | 0) % MODOS_MM.length;
    let leitura = '', near = null; (window.View3D && View3D._map && (View3D._map.objects || []) || []).forEach((q) => { if (q.tipo === 'protoboard' && Math.hypot(q.x - o.x, q.y - o.y) < 1.5) near = q; });
    const st = near && EST.get(near.id); if (m === 1) leitura = st && st.res ? (near.circuito.fonte.v).toFixed(2) : '0.00'; else if (m === 4) leitura = st && st.res ? Math.abs(st.res.fonteI || 0).toFixed(3) : '0.000'; else if (m === 3) leitura = 'O.L'; else if (m === 2) leitura = '0.0'; else if (m === 5) leitura = '----';
    P.caixa(0.09, 0.035, 0.18, 0, 0.0175, 0, K.plastico(0xf2b705, 0.45), { r: 0.012 }); P.caixa(0.078, 0.036, 0.168, 0, 0.018, 0, K.plastico(0x1b1b1b, 0.45), { r: 0.008 });
    P.plano(0.06, 0.03, 0, 0.0363, -0.05, m ? K.textura('mm_' + m + leitura, (g, w, h) => { g.fillStyle = '#b7c4a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.6) + 'px "Courier New", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(leitura, w - 8, h * 0.55); g.font = Math.round(h * 0.22) + 'px Arial'; g.textAlign = 'left'; g.fillText(MODOS_MM[m], 6, h * 0.2); }, 160, 80) : K.plastico(0x9aa890, 0.6), { rx: -Math.PI / 2 });
    P.sub(0, 0.037, 0.02, { parte: 'seletor', ry: -m * 0.7 + 1.4 }, (Q) => { Q.cil(0.022, 0.022, 0.006, 0, 0, 0, K.plastico(0x2a2a2a, 0.4), { seg: 24 }); Q.caixa(0.04, 0.006, 0.008, 0, 0.004, 0, K.plastico(0x111111, 0.4), { r: 0.003 }); Q.caixa(0.004, 0.002, 0.014, 0, 0.0075, -0.012, K.plastico(0xffffff, 0.4)); });
    [[-0.025, 0x111111], [0, 0xd32f2f], [0.025, 0xd32f2f]].forEach(([x, cor]) => P.cil(0.004, 0.004, 0.004, x, 0.036, 0.07, K.plastico(cor, 0.4), { seg: 14 }));
    [[-0.025, 0x111111, -1], [0, 0xd32f2f, 1]].forEach(([x, cor, k]) => P.tubo([[x, 0.038, 0.07], [x + k * 0.02, 0.03, 0.12], [x + k * 0.08, 0.004, 0.16], [x + k * 0.12, 0.004, 0.1]], 0.0015, K.plastico(cor, 0.45), { cabo: 1, curvo: true, seg: 6 }));   /* pontas de prova */
  }
  CC.reg('multimetro', { rotulo: 'Multímetro digital (V, A, Ω, continuidade)', icone: '🧮', cat: 'eletronica', mao: true, nomeMao: 'o multímetro', modelos: { digital: { rotulo: 'Multímetro digital 3½ dígitos', info: 'E gira a chave seletora; perto de uma protoboard (1,5 m) mostra a tensão da fonte (V⎓) e a corrente (A). No modo protoboard há o multímetro de pontas.', w: 0.09, d: 0.18, h: 0.04, build: multimetro } } });
  (function ganchoMM() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoMM, 400); return; } if (I._mm280) return; I._mm280 = true; I.registrar({ id: 'multimetro-280', prioridade: 28.5, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'multimetro' || mi.parte !== 'seletor') return null; const m = ((o.mmModo | 0) + 1) % MODOS_MM.length; return { rotulo: 'girar a chave para ' + MODOS_MM[m], executar: () => CC.gravarObj(o, { mmModo: m }) }; } }); })();
  function trafo(P, c, s) {
    const { K } = c, ferro = K.metal(0x5a5f64, 0.45), cobre = K.metal(0xb8733a, 0.3);
    if (s.tipo === 'ferro') { for (let i = 0; i < 12; i++) P.caixa(0.057, 0.048, 0.0016, 0, 0.024, -0.009 + i * 0.0017, ferro); P.caixa(0.034, 0.03, 0.03, 0, 0.024, 0.0, K.papel(0xf2e3b8)); [-1, 1].forEach((k) => P.caixa(0.064, 0.006, 0.026, 0, 0.024 + k * 0.022, 0, ferro)); ['#d32f2f', '#111111', '#111111', '#f2b705', '#f2b705'].forEach((cor, i) => P.tubo([[-0.012 + i * 0.006, 0.04, 0.014], [-0.012 + i * 0.006, 0.06, 0.03], [-0.02 + i * 0.01, 0.005, 0.12]], 0.0009, K.plastico(cor, 0.45), { cabo: 1, curvo: true, seg: 5 })); P.plano(0.03, 0.02, 0, 0.024, 0.0151, CC.rotulo(K, 'trafo', { fundo: '#f2e3b8', nome: '127/220 V', sub: '12+12 V · 1 A', cor: '#333', corSub: '#333', w: 128, h: 96, tam: 0.22, nomeY: 0.35, subY: 0.75, tamSub: 0.16 })); return; }
    if (s.tipo === 'toroide') { P.toro(0.02, 0.008, 0, 0.008, 0, K.plastico(0x2a2a2a, 0.5), { rx: Math.PI / 2, seg: 32, segT: 12 }); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; P.toro(0.0085, 0.0007, Math.cos(a) * 0.02, 0.008, Math.sin(a) * 0.02, cobre, { ry: -a, seg: 12, segT: 4 }); } return; }
    /* núcleo de ar */ P.cil(0.0006, 0.0006, 0.06, 0, 0.008, 0, cobre, { rz: Math.PI / 2, seg: 6 }); for (let i = 0; i < 14; i++) P.toro(0.007, 0.0007, -0.012 + i * 0.0018, 0.008, 0, cobre, { ry: Math.PI / 2, seg: 18, segT: 4 });
  }
  CC.reg('transformador', { rotulo: 'Transformador / bobina (ferro, ferrite, núcleo de ar)', icone: '🧲', cat: 'eletronica', mao: true, nomeMao: 'o transformador', modelos: {
    ferro: { rotulo: 'Trafo de núcleo de ferro (lâminas EI) 127/220 → 12+12 V 1 A', w: 0.065, d: 0.13, h: 0.06, build: (P, c) => trafo(P, c, { tipo: 'ferro' }) },
    toroide: { rotulo: 'Indutor toroidal de ferrite (enrolado)', w: 0.06, d: 0.06, h: 0.017, build: (P, c) => trafo(P, c, { tipo: 'toroide' }) },
    ar: { rotulo: 'Bobina de núcleo de ar (14 espiras)', w: 0.06, d: 0.016, h: 0.016, build: (P, c) => trafo(P, c, { tipo: 'ar' }) },
  } });
  function placa(P, c, s) {
    const { K } = c, W = s.W, D = s.D, e = 0.0016, base = s.fibra ? K.plastico(0x2f6b3a, 0.45) : K.plastico(0xb07a3a, 0.6), cobre = K.metal(0xd88a4a, 0.22);
    P.caixa(W, e, D, 0, e / 2, 0, base); if (s.perfurada) { P.plano(W, D, 0, e + 0.0002, 0, K.textura('perf', (g, w, h) => { g.fillStyle = '#b07a3a'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 10) for (let x = 6; x < w; x += 10) { g.fillStyle = '#d88a4a'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } }, 512, 380), { rx: -Math.PI / 2 }); return; }
    P.caixa(W - 0.0004, 0.00004, D - 0.0004, 0, e + 0.00002, 0, cobre); if (s.dupla) P.caixa(W - 0.0004, 0.00004, D - 0.0004, 0, -0.00002, 0, cobre);
  }
  CC.reg('placa-circuito', { rotulo: 'Placa de circuito (fenolite, fibra de vidro, perfurada)', icone: '🟫', cat: 'eletronica', mao: true, nomeMao: 'a placa', modelos: {
    fenolite_simples: { rotulo: 'Placa de fenolite cobreada face simples 10 × 15 cm', w: 0.15, d: 0.1, h: 0.002, build: (P, c) => placa(P, c, { W: 0.15, D: 0.1 }) },
    fibra_dupla: { rotulo: 'Placa de fibra de vidro (FR-4) dupla face 10 × 15 cm', w: 0.15, d: 0.1, h: 0.002, build: (P, c) => placa(P, c, { W: 0.15, D: 0.1, fibra: true, dupla: true }) },
    fibra_simples: { rotulo: 'Placa de fibra de vidro face simples 5 × 10 cm', w: 0.1, d: 0.05, h: 0.002, build: (P, c) => placa(P, c, { W: 0.1, D: 0.05, fibra: true }) },
    perfurada: { rotulo: 'Placa perfurada ilhada (padrão) 10 × 10 cm', w: 0.1, d: 0.1, h: 0.002, build: (P, c) => placa(P, c, { W: 0.1, D: 0.1, perfurada: true }) },
  } });
  function motor(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado);
    if (s.tipo === 'servo') { P.caixa(0.023, 0.022, 0.0122, 0, 0.011, 0, K.plastico(0x1565c0, 0.35)); P.caixa(0.032, 0.0025, 0.0122, 0, 0.0165, 0, K.plastico(0x1565c0, 0.35)); P.cil(0.006, 0.006, 0.005, 0.006, 0.0245, 0, K.plastico(0x1565c0, 0.35), { seg: 16 }); P.sub(0.006, 0.028, 0, { gira: lig ? { eixo: 'y', vel: 2 } : null }, (Q) => Q.caixa(0.032, 0.002, 0.005, 0.01, 0, 0, K.plastico(0xf4f4f2, 0.4), { r: 0.002 })); ['#6d4c41', '#d32f2f', '#f57c00'].forEach((cor, i) => P.tubo([[-0.0115, 0.006, -0.002 + i * 0.002], [-0.04, 0.004, -0.002 + i * 0.002], [-0.11, 0.001, 0.01 + i * 0.002]], 0.0005, K.plastico(cor, 0.45), { cabo: 1, curvo: true, seg: 5 })); return; }
    if (s.tipo === '28byj') { P.cil(0.014, 0.014, 0.019, 0, 0.0095, 0, K.metal(0xc8ccd0, 0.3), { seg: 24 }); P.caixa(0.042, 0.001, 0.007, 0, 0.019, 0, K.metal(0xc8ccd0, 0.3), { r: 0.003 }); P.sub(0, 0.019, 0.008, { gira: lig ? { eixo: 'y', vel: 1.2 } : null }, (Q) => { Q.cil(0.0025, 0.0025, 0.009, 0, 0.0045, 0, K.metal(0xd4af37, 0.2), { seg: 12 }); Q.caixa(0.0015, 0.006, 0.005, 0, 0.006, 0, K.metal(0xd4af37, 0.2)); }); P.caixa(0.016, 0.008, 0.01, 0, 0.004, -0.017, K.plastico(0x1565c0, 0.35)); P.caixa(0.035, 0.0016, 0.032, 0.06, 0.0008, 0, K.plastico(0x2f6b3a, 0.45)); P.caixa(0.019, 0.004, 0.007, 0.06, 0.003, 0.005, K.plastico(0x1b1b1b, 0.5)); for (let i = 0; i < 4; i++) P.caixa(0.003, 0.002, 0.003, 0.05 + i * 0.006, 0.0025, -0.01, i % 2 ? K.led(0xef4444) : K.plastico(0x5a1010, 0.4)); return; }
    /* NEMA 17 */ P.caixa(0.042, 0.04, 0.042, 0, 0.021, 0, K.metal(0x2a2d31, 0.4), { r: 0.003 }); P.caixa(0.0425, 0.008, 0.0425, 0, 0.004, 0, K.metal(0xc8ccd0, 0.3)); P.caixa(0.0425, 0.008, 0.0425, 0, 0.038, 0, K.metal(0xc8ccd0, 0.3)); P.cil(0.011, 0.011, 0.002, 0, 0.043, 0, K.metal(0xc8ccd0, 0.3), { seg: 20 }); P.sub(0, 0.044, 0, { gira: lig ? { eixo: 'y', vel: 3 } : null }, (Q) => { Q.cil(0.0025, 0.0025, 0.024, 0, 0.012, 0, K.metal(0xd8dde2, 0.15), { seg: 12 }); Q.caixa(0.0005, 0.02, 0.003, 0.0022, 0.012, 0, K.metal(0xd8dde2, 0.15)); });
  }
  CC.reg('motor-eletronica', { rotulo: 'Servo e motores de passo pequenos', icone: '⚙️', cat: 'eletronica', mao: true, nomeMao: 'o motor', ligarSemParte: true, modelos: {
    sg90: { rotulo: 'Servo SG90 9 g (com braço)', info: 'E aciona (o braço gira)', w: 0.033, d: 0.0125, h: 0.03, build: (P, c) => motor(P, c, { tipo: 'servo' }) },
    byj48: { rotulo: 'Motor de passo 28BYJ-48 5 V + driver ULN2003', w: 0.1, d: 0.04, h: 0.03, build: (P, c) => motor(P, c, { tipo: '28byj' }) },
    nema17: { rotulo: 'Motor de passo NEMA 17 (42 mm, 1,8°/passo)', w: 0.0425, d: 0.0425, h: 0.068, build: (P, c) => motor(P, c, { tipo: 'nema17' }) },
  } });
  CC.ligavel('motor-eletronica', ['acionar o motor', 'parar o motor']);
  function rele(P, c, s) {
    const { K } = c, lig = !!(c.obj && c.obj.ligado);
    if (s.modulo) { P.caixa(0.05, 0.0016, 0.026, 0, 0.0008, 0, K.plastico(0x1d4ed8, 0.45)); P.caixa(0.019, 0.015, 0.0155, 0.003, 0.009, 0, K.plastico(0x1565c0, 0.35)); P.caixa(0.015, 0.01, 0.008, -0.019, 0.0066, 0, K.plastico(0x1d4ed8, 0.4)); [-1, 0, 1].forEach((k) => P.cil(0.0015, 0.0015, 0.004, -0.019, 0.013, k * 0.0025, K.metal(0xc8ccd0, 0.3), { seg: 8 })); P.caixa(0.0025, 0.001, 0.0016, 0.02, 0.002, 0.008, lig ? K.led(0xef4444) : K.plastico(0x5a1010, 0.4)); for (let i = 0; i < 3; i++) P.caixa(0.0006, 0.006, 0.0006, 0.023, 0.003, -0.0025 + i * 0.0025, K.metal(0xc9a24a, 0.2)); P.plano(0.016, 0.01, 0.003, 0.01651, 0, CC.rotulo(K, 'rele', { fundo: '#1565c0', nome: 'SRD-05VDC', sub: '10 A 250 VAC', cor: '#fff', corSub: '#fff', w: 128, h: 80, tam: 0.22, nomeY: 0.35, subY: 0.75, tamSub: 0.16 }), { rx: -Math.PI / 2 }); return; }
    P.caixa(0.019, 0.015, 0.0155, 0, 0.0075, 0, K.plastico(0x1565c0, 0.35)); for (let i = 0; i < 5; i++) P.caixa(0.0006, 0.004, 0.0006, -0.007 + (i % 3) * 0.007, -0.002, i < 3 ? -0.006 : 0.006, perna(K));
  }
  CC.reg('rele', { rotulo: 'Relé 5 V (avulso e módulo)', icone: '🔁', cat: 'eletronica', mao: true, nomeMao: 'o relé', ligarSemParte: true, modelos: {
    avulso: { rotulo: 'Relé SRD-05VDC-SL-C (bobina 5 V, 10 A)', w: 0.019, d: 0.016, h: 0.015, build: (P, c) => rele(P, c, {}) },
    modulo: { rotulo: 'Módulo relé 1 canal 5 V (LED, borne)', info: 'E liga (LED acende)', w: 0.05, d: 0.026, h: 0.017, build: (P, c) => rele(P, c, { modulo: true }) },
  } });
  CC.ligavel('rele', ['energizar a bobina', 'desenergizar a bobina']);

  window.Eletronica3D = { resistor3D, led3D, dip3D, to92, capEletro3D, capCer3D, fio3D, protoboard, texPlaca, furoXZ, avulso, COMP, MODOS_MM, circDe, novoCircuito };
})();
