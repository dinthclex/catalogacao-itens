/* =====================================================================================================================
 * js/objetos/od-transformador-poste.js — [262ª rodada, 20/10/2026] TRANSFORMADOR DE POSTE (tipo 'transformador-poste', window.TransformadorPoste)
 *
 * Pedido (verbatim): "Deve ter o objeto transformador do poste de luz da rua."
 *
 *   • MODELOS (Romagnole, 15 kV, óleo mineral, NBR 5440): monofásico 15 e 25 kVA (tanque cilíndrico, 13,8 kV/√3 → 254/127 V) e trifásico 45,
 *     75 e 112,5 kVA (tanque oval; radiadores a partir de 75 kVA; 13,8 kV → 220/127 V). Medidas e massas da tabela do fabricante (ex.: 45 kVA
 *     920 mm de altura, 320 kg; 75 kVA 1150 mm, 440 kg; 112,5 kVA 1190 mm, 560 kg).
 *   • ESTRUTURA: "completa" (poste de concreto duplo T de 11 m + cruzeta de média tensão com 3 isoladores + cruzeta das chaves fusíveis com
 *     3 CHAVES FUSÍVEIS (cartucho com elo) e 3 PARA-RAIOS + suporte do transformador + armação secundária com 4 roldanas + aterramento) ou
 *     "só o transformador" — encaixa sozinho no POSTE mais perto (objeto Poste ou os postes da rede da cidade) a até 3 m, na altura certa.
 *     Buchas de média (H1–H3, porcelana) na tampa e de baixa (X0–X3) na frente, placa de identificação, alças de içamento, jumpers e cabos.
 *   • FUNCIONA (rede da cidade — GlobalPowerGridEngine):
 *     – atende os consumidores a até "raio" (padrão 150 m; o mais perto atende), somando a demanda deles (mesma conta do balanço da rede:
 *       prédios, lavanderia, lan house, empresas…) + iluminação pública dos postes no raio à noite + "carga extra" (teste);
 *     – TEMPERATURA do óleo (IEC 60076-7 / IEEE C57.91): Δθóleo,∞ = 55 K × ((1 + R·K²)/(1 + R))^0,8, R = 5; constante de tempo de 180 min
 *       (acelerada pelo relógio do transformador, 60× por padrão); ponto quente = topo do óleo + 25 K × K^1,6;
 *     – PROTEÇÃO: ELO FUSÍVEL dimensionado pela corrente nominal do primário (tipo H até 5 A, K acima) — sobrecarga ≥ 3× queima em ~2 s,
 *       ≥ 2× em ~20 s, ≥ 1,5× em ~2 min: o CARTUCHO da chave fusível cai (abre pendurado), faísca e estalo; todos os consumidores do raio
 *       (prédios, postes) ficam sem energia; ponto quente acima de 150 °C por 30 min (sobrecarga de 1,4× por horas, abaixo do elo) → transformador QUEIMADO (fumaça);
 *     – manobra: E no pé do poste abre/fecha as chaves (vara de manobra); o painel troca o elo e o transformador queimado.
 *   • 2D: círculo do raio de atendimento e linhas de baixa tensão até os consumidores atendidos.
 * API: TransformadorPoste.estado(id), .chaves(id, fechadas?), .trocarElo(id), .trocar(id), .cargaExtra(id, kW), .velocidade(x), .MODELOS.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TIPO = 'transformador-poste', TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const V3 = () => window.View3D, MV = () => window.MapView, GPE = () => window.GlobalPowerGridEngine;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 3200 }); } catch (e) { /* ignora */ } };
  const TR = { vel: 60 };
  /* tabela (Romagnole, classe 15 kV): A = altura, C = largura, L = profundidade (mm), massa (kg) */
  const MODELOS = {
    mono_15: { kva: 15, fases: 1, rot: 'Monofásico 15 kVA — 13,8 kV/√3 → 254/127 V', A: 970, C: 580, L: 630, kg: 140 },
    mono_25: { kva: 25, fases: 1, rot: 'Monofásico 25 kVA — 13,8 kV/√3 → 254/127 V', A: 970, C: 630, L: 770, kg: 200 },
    tri_45: { kva: 45, fases: 3, rot: 'Trifásico 45 kVA — 13,8 kV → 220/127 V', A: 920, C: 920, L: 730, kg: 320 },
    tri_75: { kva: 75, fases: 3, rot: 'Trifásico 75 kVA — 13,8 kV → 220/127 V (radiadores)', A: 1150, C: 930, L: 790, kg: 440 },
    tri_112: { kva: 112.5, fases: 3, rot: 'Trifásico 112,5 kVA — 13,8 kV → 220/127 V (radiadores)', A: 1190, C: 1180, L: 800, kg: 560 },
  };
  const ELOS = [[1, '1H'], [2, '2H'], [3, '3H'], [5, '5H'], [6, '6K'], [8, '8K'], [10, '10K'], [12, '12K'], [15, '15K']];
  const md = (o) => MODELOS[OD.modeloDe ? OD.modeloDe(o) : o.modelo] || MODELOS.tri_45;
  function iNom(M) { return M.fases === 3 ? M.kva / (Math.sqrt(3) * 13.8) : M.kva / (13.8 / Math.sqrt(3)); }
  function elo(M) { const i = iNom(M) * 1.4; return (ELOS.find(([a]) => a >= i) || ELOS[ELOS.length - 1])[1]; }
  function cfgDe(o) { const c = Object.assign({ estrutura: 'completa', raio: 150, cargaExtraKW: 0, ligado: true }, (o && o.trafo) || {}); c.estado = Object.assign({ fus: [true, true, true], abertas: false, queimado: false }, c.estado || {}); return c; }
  function gravar(o, patch) {
    const c = Object.assign({}, o.trafo || {}, patch); if (patch.estado) c.estado = Object.assign({}, cfgDe(o).estado, patch.estado);
    try { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => { x.trafo = JSON.parse(JSON.stringify(c)); }); InfraTipos.salvar(null, { simulacao: true }); } else o.trafo = c; } catch (e) { o.trafo = c; }
    [V3() && V3()._map, MV() && MV()._map].forEach((m) => { const q = m && (m.objects || []).find((x) => x.id === o.id); if (q && q !== o) q.trafo = JSON.parse(JSON.stringify(c)); }); o.trafo = c;
    try { if (GPE()) GPE().invalidar(); } catch (e) { /* ignora */ }
  }

  // ═════════════════════════════════════ 3D ═════════════════════════════════════
  /* referencial: eixo do poste em (0, 0); transformador pendurado no lado +z; cruzetas ao longo de z; a linha de média tensão corre em x */
  const Y_TQ = 6.75;   /* base do tanque na estrutura completa */
  function tanque(P, K, M, y0, zc) {
    const A = M.A / 1000, C = M.C / 1000, L = M.L / 1000, cinza = K.pintado(0x8b939c), escuro = K.pintado(0x5b6470), porc = K.pintado(0x7c2d12), hT = A * 0.72, prof = Math.min(L * 0.62, 0.55);
    if (M.fases === 1) { const r = Math.min(C, L) * 0.36; P.cil(r, r, hT, 0, y0 + hT / 2, zc, cinza, { seg: 24 }); P.cil(r + 0.02, r + 0.02, 0.04, 0, y0 + hT + 0.02, zc, escuro, { seg: 24 }); P.cil(r * 0.9, r * 0.95, 0.03, 0, y0 + 0.015, zc, escuro, { seg: 20 }); }
    else {
      const w = C * 0.6; P.caixa(w, hT, prof, 0, y0 + hT / 2, zc, cinza, { r: 0.06 }); P.caixa(w + 0.05, 0.04, prof + 0.05, 0, y0 + hT + 0.02, zc, escuro, { r: 0.02 });
      if (M.kva >= 75) [-1, 1].forEach((s) => { for (let i = 0; i < 7; i++) P.caixa(0.11, hT * 0.78, 0.012, s * (w / 2 + 0.055), y0 + hT * 0.48, zc - prof / 2 + 0.06 + i * (prof - 0.12) / 6, cinza); P.caixa(0.03, 0.05, prof - 0.06, s * (w / 2 + 0.02), y0 + hT * 0.86, zc, escuro); P.caixa(0.03, 0.05, prof - 0.06, s * (w / 2 + 0.02), y0 + hT * 0.12, zc, escuro); });
    }
    const top = y0 + hT + 0.04, nH = M.fases === 3 ? 3 : 1, sp = M.fases === 3 ? Math.min(0.17, C * 0.17) : 0;
    const buchasH = []; for (let i = 0; i < nH; i++) { const x = (i - (nH - 1) / 2) * sp * 1.4; for (let k = 0; k < 4; k++) P.cil(0.05 - k * 0.006, 0.05 - k * 0.006, 0.05, x, top + 0.03 + k * 0.06, zc - 0.03, porc, { seg: 14 }); P.cil(0.012, 0.012, 0.08, x, top + 0.3, zc - 0.03, K.metal(0xb45309, 0.3), { seg: 8 }); buchasH.push([x, top + 0.34, zc - 0.03]); }
    const zf = M.fases === 3 ? zc + prof / 2 : zc + Math.min(C, L) * 0.36, buchasX = []; for (let i = 0; i < (M.fases === 3 ? 4 : 3); i++) { const x = (i - (M.fases === 3 ? 1.5 : 1)) * 0.13; P.cil(0.028, 0.032, 0.09, x, y0 + hT - 0.12, zf + 0.045, K.pintado(0x3f3f46), { rx: Math.PI / 2, seg: 12 }); P.cil(0.01, 0.01, 0.05, x, y0 + hT - 0.12, zf + 0.11, K.metal(0xd4d4d8, 0.3), { rx: Math.PI / 2, seg: 8 }); buchasX.push([x, y0 + hT - 0.12, zf + 0.13]); }
    P.caixa(0.22, 0.14, 0.006, 0.12, y0 + hT * 0.45, zf + 0.004, K.textura('trafo_placa_' + M.kva, (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#111'; g.font = 'bold 15px system-ui'; g.fillText('TRANSFORMADOR', 10, 20); g.font = '12px system-ui'; [M.kva + ' kVA  ' + (M.fases === 3 ? '3Φ' : '1Φ') + '  60 Hz', 'AT 13800 V   BT ' + (M.fases === 3 ? '220/127' : '254/127') + ' V', 'Z 3,5 %   óleo mineral   ' + M.kg + ' kg', 'Elev. temp. óleo 55 K   NBR 5440'].forEach((t, i) => g.fillText(t, 10, 40 + i * 16)); }, 256, 112));
    [-1, 1].forEach((s) => P.caixa(0.03, 0.08, 0.06, s * (M.fases === 3 ? C * 0.3 + 0.02 : Math.min(C, L) * 0.36 + 0.02), y0 + hT - 0.05, zc, escuro));   /* alças de içamento */
    P.caixa(0.04, 0.05, 0.03, -0.1, y0 + hT * 0.25, zf + 0.015, K.metal(0xb45309, 0.3));   /* terminal de aterramento */
    return { hT, buchasH, buchasX, zf, top };
  }
  function construir(P, c) {
    const { K, obj, T } = c, M = md(obj), cf = cfgDe(obj), comp = cf.estrutura !== 'so', y0 = comp ? Y_TQ : 0.05, L = M.L / 1000, prof = Math.min(L * 0.62, 0.55);
    const rPoste = comp ? 0.13 : 0.12, zc = rPoste + 0.07 + (M.fases === 3 ? prof / 2 : Math.min(M.C, M.L) / 1000 * 0.36), aco = K.metal(0x6b7280, 0.45), preto = K.pintado(0x111827), cobre = K.metal(0xb45309, 0.35);
    const Tq = tanque(P, K, M, y0, zc);
    /* suporte (2 cintas no poste + mão-francesa) */
    [y0 + 0.15, y0 + Tq.hT - 0.15].forEach((y) => { P.caixa(0.32, 0.06, 0.32, 0, y, 0, aco); P.caixa(0.08, 0.06, zc - (M.fases === 3 ? prof / 2 : 0.1), 0, y, (zc - (M.fases === 3 ? prof / 2 : 0.1)) / 2 + 0.1, aco); });
    if (comp) {
      /* poste duplo T de concreto 11 m (tronco de pirâmide de 4 faces) + topo */
      P.cil(0.14, 0.27, 11, 0, 5.5, 0, K.pintado(0xa8a49b), { seg: 4, ry: Math.PI / 4 }); [-1, 1].forEach((s) => P.caixa(0.02, 10.6, 0.05, s * 0.0, 5.4, s * 0.13, K.pintado(0x8b877f), { rx: s * 0.012 }));
      P.caixa(0.12, 0.012, 0.15, 0, 2.2, 0.16, K.textura('trafo_placaPoste', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 28px system-ui'; g.textAlign = 'center'; g.fillText('PERIGO', w / 2, 34); g.font = 'bold 18px system-ui'; g.fillText('ALTA TENSÃO', w / 2, 60); }, 128, 72), { rx: -Math.PI / 2 });
      /* cruzeta de média tensão (ao longo de z) com 3 isoladores de pino; linha (média) correndo em x */
      const yMT = 10.35; P.caixa(0.09, 0.11, 2.4, 0, yMT, 0, K.pintado(0x9ca3af)); [-1, 1].forEach((s) => P.tubo([[0, yMT - 0.05, s * 0.9], [0, yMT - 0.75, s * 0.1]], 0.015, aco));
      const zMT = [-1.0, 0.12, 1.0]; zMT.forEach((z) => { P.cil(0.012, 0.012, 0.12, 0, yMT + 0.11, z, aco, { seg: 6 }); for (let k = 0; k < 3; k++) P.cil(0.07 - k * 0.012, 0.075 - k * 0.012, 0.05, 0, yMT + 0.13 + k * 0.05, z, K.pintado(0x92400e), { seg: 14 }); P.tubo([[-2.4, yMT + 0.3, z], [0, yMT + 0.29, z], [2.4, yMT + 0.3, z]], 0.006, K.metal(0x9ca3af, 0.3), { cabo: 1 }); });
      /* cruzeta das chaves fusíveis e para-raios */
      const yCF = 9.2; P.caixa(0.09, 0.09, 2.0, 0, yCF, 0.15, K.pintado(0x9ca3af));
      CF_Z.forEach((z, i) => {
        P.caixa(0.05, 0.06, 0.05, 0.08, yCF, z, aco); P.cil(0.045, 0.045, 0.32, 0.12, yCF + 0.05, z, K.pintado(0xd6d3d1), { rz: 0.35, seg: 10 });   /* isolador da chave */
        P.caixa(0.03, 0.04, 0.04, 0.2, yCF + 0.3, z, cobre); P.caixa(0.03, 0.04, 0.04, 0.05, yCF - 0.2, z, cobre);   /* contatos superior e inferior */
        P.sub(0.06, yCF - 0.18, z, { parte: 'cartucho' + i, rz: -0.32 }, (Q) => { Q.cil(0.022, 0.022, 0.46, 0, 0.23, 0, K.pintado(0xa16207), { seg: 10 }); Q.cil(0.028, 0.028, 0.04, 0, 0.46, 0, cobre, { seg: 10 }); Q.toro(0.03, 0.007, 0, 0.5, 0, cobre, { seg: 10 }); Q.cil(0.026, 0.026, 0.05, 0, 0.02, 0, cobre, { seg: 10 }); });
        const zPR = z - 0.28; for (let k = 0; k < 5; k++) P.cil(0.045, 0.045, 0.03, -0.12, yCF + 0.08 + k * 0.05, zPR, K.pintado(0x6b7280), { seg: 12 }); P.cil(0.025, 0.025, 0.3, -0.12, yCF + 0.15, zPR, K.pintado(0x52525b), { seg: 10 });   /* para-raios polimérico */
        P.tubo([[0, 10.35 + 0.3, zMT[i]], [0.25, 10.1, z], [0.2, yCF + 0.33, z]], 0.006, cobre, { cabo: 1, curvo: true });   /* jumper linha → chave */
        const b = Tq.buchasH[Math.min(i, Tq.buchasH.length - 1)]; P.tubo([[0.05, yCF - 0.22, z], [0.15, (yCF + b[1]) / 2, (z + b[2]) / 2], [b[0], b[1], b[2]]], 0.006, cobre, { cabo: 1, curvo: true });   /* chave → bucha H */
        P.tubo([[0.05, yCF - 0.22, z], [-0.12, yCF + 0.42, zPR]], 0.004, cobre, { cabo: 1, curvo: true });
      });
      /* aterramento: descida de cobre até o pé do poste + eletroduto */
      P.tubo([[-0.12, 9.1, -0.1], [-0.15, 7.0, -0.15], [-0.15, 0.2, -0.15]], 0.006, cobre, { cabo: 1 }); P.cil(0.025, 0.025, 3, -0.15, 1.5, -0.15, K.pintado(0x9ca3af), { seg: 8 }); P.tubo([[-0.1, Y_TQ + 0.2, zc - 0.15], [-0.15, Y_TQ - 0.2, -0.15]], 0.005, cobre, { cabo: 1 });
      /* armação secundária (4 roldanas) e saída da baixa tensão */
      const ySec = Y_TQ - 0.55; P.caixa(0.06, 0.9, 0.05, 0, ySec - 0.35, -0.16, aco); for (let k = 0; k < 4; k++) { P.cil(0.04, 0.04, 0.07, 0, ySec - k * 0.22, -0.24, K.pintado(0xf5f5f4), { rz: Math.PI / 2, seg: 12 }); P.tubo([[-3, ySec - k * 0.22 + 0.04, -0.24], [0, ySec - k * 0.22 + 0.04, -0.24], [3, ySec - k * 0.22 + 0.04, -0.24]], 0.008, preto, { cabo: 1 }); }
      Tq.buchasX.forEach((b, k) => P.tubo([[b[0], b[1], b[2]], [b[0] * 0.5, b[1] - 0.25, b[2] + 0.05], [0.12, ySec - Math.min(3, k) * 0.22 + 0.1, 0.05], [0.04, ySec - Math.min(3, k) * 0.22 + 0.04, -0.2]], 0.009, preto, { curvo: true }));
    } else {
      /* só o transformador: cabos saindo da baixa para baixo e jumpers de média para cima (até as chaves do poste existente) */
      Tq.buchasX.forEach((b) => P.tubo([[b[0], b[1], b[2]], [b[0], b[1] - 0.6, b[2] + 0.06], [0.05, -0.4, 0.15]], 0.009, preto, { curvo: true }));
      Tq.buchasH.forEach((b, i) => P.tubo([[b[0], b[1], b[2]], [b[0] * 1.3, b[1] + 0.8, b[2] - 0.05], [0.1 + i * 0.05, b[1] + 1.6, 0.12]], 0.006, cobre, { cabo: 1, curvo: true }));
      P.cil(0.13, 0.13, Tq.hT + 0.6, 0, Tq.hT / 2, 0, K.pintado(0xa8a49b), { seg: 4, ry: Math.PI / 4 });   /* trecho do poste (encaixa no poste existente) */
    }
    /* fumaça (transformador queimado) — partes animadas */
    P.sub(0, y0 + Tq.hT + 0.1, zc, { parte: 'fumaca' }, (Q) => { for (let i = 0; i < 6; i++) Q.esfera(0.12 + i * 0.03, (i % 2 ? 0.05 : -0.05), i * 0.18, 0, K.vidro ? K.vidro(0x3f3f46, 0.45) : K.pintado(0x3f3f46), { seg: 8, segV: 6 }); });
    c._tq = { y0, hT: Tq.hT, zc, comp };
  }
  const CF_Z = [0.42, 0.78, 1.14];
  const RT = new Map();
  function depois(g, c) {
    if (c.wf || !c.engine) return; const o = c.obj, P = {}; g.traverse((x) => { if (x.userData && x.userData.parte) P[x.userData.parte] = x; });
    const R = { g, o, P, T: c.T, base: {}, flash: 0, t: 0, tq: c._tq };
    ['cartucho0', 'cartucho1', 'cartucho2'].forEach((k) => { if (P[k]) R.base[k] = P[k].rotation.z; });
    if (P.fumaca) { P.fumaca.visible = false; P.fumaca.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.transparent = true; x.material.depthWrite = false; } }); }
    if (c._tq && c._tq.comp) { const L = new c.T.PointLight(0x93c5fd, 0, 6, 2); L.position.set(0.1, 9.1, 0.78); g.add(L); R.luz = L; }
    RT.set(o.id, R);
  }
  /* animação (por quadro): cartuchos caem/sobem, faísca, fumaça */
  function quadro(dt, view, eng) {
    if (!RT.size) return; dt = Math.min(0.1, dt || 0.016);
    RT.forEach((R, id) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || (eng && p !== eng.scene)) { RT.delete(id); return; }
      const cf = cfgDe(R.o), E = cf.estado; R.t += dt;
      [0, 1, 2].forEach((i) => { const c = R.P['cartucho' + i]; if (!c) return; const aberto = !E.fus[i] || E.abertas, alvo = R.base['cartucho' + i] + (aberto ? -2.5 : 0); c.rotation.z += (alvo - c.rotation.z) * Math.min(1, dt * (aberto ? 7 : 3)); });
      if (R.luz) { R.flash = Math.max(0, R.flash - dt * 4); R.luz.intensity = R.flash * 8; }
      if (R.P.fumaca) { const on = !!E.queimado; R.P.fumaca.visible = on; if (on) R.P.fumaca.children.forEach((ch) => { ch.traverse((m) => { if (m.isMesh) { m.position.y = (m.userData.y0 == null ? (m.userData.y0 = m.position.y) : m.userData.y0) + ((R.t * 0.4) % 1.2); m.material.opacity = 0.45 * (1 - ((R.t * 0.4) % 1.2) / 1.2); } }); }); }
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  // ═════════════════════════════════════ ELÉTRICA ═════════════════════════════════════
  const ESTADO = new Map();   /* id → { kw, K, oleo, quente, acc, tQ, consumidores: [{x,z,nome,kw}] } */
  const est = (id) => { let S = ESTADO.get(id); if (!S) { S = { kw: 0, K: 0, oleo: null, quente: null, acc: 0, tQ: 0, cons: [] }; ESTADO.set(id, S); } return S; };
  let _lista = { t: 0, m: null, v: [] };
  function trafos(m) { const ag = performance.now(); if (_lista.m === m && ag - _lista.t < 1000) return _lista.v; _lista = { t: ag, m, v: (m.objects || []).filter((o) => o.tipo === TIPO) }; return _lista.v; }
  const ok = (o, srv0, m) => { const cf = cfgDe(o); return cf.ligado !== false && o.ligado !== false && !cf.estado.queimado && !cf.estado.abertas && cf.estado.fus.every(Boolean) && (srv0 ? srv0(o.x, o.y, m) : true); };
  /* quem atende cada consumidor: o transformador mais perto dentro do raio */
  function atribuir(m) {
    const L = trafos(m); if (!L.length) return; const G = GPE(), hora = (window.TimeManager && TimeManager.estado && TimeManager.estado.hora != null) ? +TimeManager.estado.hora : 14, noite = !!(window.TimeManager && TimeManager.estado && TimeManager.estado.noite);
    const cons = []; (m.objects || []).forEach((o) => { if (o.tipo === TIPO) return; let W = 0; try { if (G && G.demandaW && G.ehConsumidor && G.ehConsumidor(o)) W = G.demandaW(o, hora); } catch (e) { W = 0; } if (o.tipo === 'poste' && noite) W = 150; if (W > 0) cons.push({ o, W }); });
    L.forEach((t) => { const S = est(t.id); S.kw = 0; S.cons = []; });
    cons.forEach((c) => { let best = null; L.forEach((t) => { const d = Math.hypot(t.x - c.o.x, t.y - c.o.y); if (d <= cfgDe(t).raio && (!best || d < best.d)) best = { t, d }; }); if (best) { const S = est(best.t.id); S.kw += c.W / 1000; S.cons.push({ x: c.o.x, z: c.o.y, nome: c.o.nome || c.o.tipo, kw: c.W / 1000 }); } });
    L.forEach((t) => { const S = est(t.id); S.kw += Math.max(0, +cfgDe(t).cargaExtraKW || 0); });
  }
  let _tA = 0, _tL = 0;
  function logica() {
    const m = mapa(); if (!m) return; const L = trafos(m); if (!L.length) return; const ag = performance.now(), dtR = _tL ? Math.min(5, (ag - _tL) / 1000) : 1; _tL = ag; const dtS = dtR * TR.vel;   /* segundos simulados */
    if (ag - _tA > 2000) { _tA = ag; try { atribuir(m); } catch (e) { /* ignora */ } }
    const amb = (() => { try { const T = window.TimeManager; return T && T.temperaturaExterna ? +T.temperaturaExterna() || 25 : 25; } catch (e) { return 25; } })();
    L.forEach((o) => {
      const S = est(o.id), M = md(o), cf = cfgDe(o), E = cf.estado, servindo = ok(o, null, m); if (S.oleo == null) { S.oleo = amb + 10; S.quente = S.oleo + 5; }
      if (S.grad == null) S.grad = 0;
      /* passos de no máximo 5 s simulados (com o relógio acelerado, o elo tem que agir antes do ponto quente subir) */
      const nP = Math.max(1, Math.min(400, Math.ceil(dtS / 5))), h = dtS / nP;
      for (let k = 0; k < nP; k++) {
        const vivo = ok(o, null, m), K = vivo ? (S.kw / 0.92) / M.kva : 0; S.K = K;
        const alvo = amb + 55 * Math.pow((1 + 5 * K * K) / 6, 0.8); S.oleo += (alvo - S.oleo) * (1 - Math.exp(-h / (180 * 60)));   /* topo do óleo: τ = 180 min */
        S.grad += (25 * Math.pow(K, 1.6) - S.grad) * (1 - Math.exp(-h / 420)); S.quente = S.oleo + S.grad;                         /* enrolamento: τ = 7 min */
        if (!vivo) continue;
        /* elo fusível: curva tempo × corrente simplificada (≥ 3× ~2 s, ≥ 2× ~20 s, ≥ 1,5× ~2 min) */
        const lim = K >= 3 ? 2 : K >= 2 ? 20 : K >= 1.5 ? 120 : 0; if (lim) { S.acc += h / lim; if (S.acc >= 1) { S.acc = 0; queimarElo(o, K); continue; } } else S.acc = Math.max(0, S.acc - h / 300);
        if (S.quente > 150) { S.tQ += h; if (S.tQ > 1800) { S.tQ = 0; gravar(o, { estado: { queimado: true } }); toast('🔥 Transformador ' + (o.nome || '') + ' QUEIMOU (ponto quente acima de 150 °C por 30 min — isolamento carbonizado) — sem energia no raio de ' + cf.raio + ' m. Troque-o pelo painel.', 'error'); estalo(); } } else S.tQ = 0;
      }
      void servindo;
    });
  }
  function queimarElo(o, K) {
    const cf = cfgDe(o), fus = cf.estado.fus.slice(), i = fus.findIndex(Boolean); if (i < 0) return; fus[i] = false; if (K >= 2) fus.forEach((_, k) => { fus[k] = false; });
    gravar(o, { estado: { fus } }); const R = RT.get(o.id); if (R) R.flash = 1; if (window.Acess376) Acess376.som(o, { rotulo: 'estouro no transformador', cat: 'impacto' }); estalo();
    const S = est(o.id); toast('⚡ Elo fusível ' + elo(md(o)) + ' do transformador ' + (o.nome || md(o).kva + ' kVA') + ' queimou (carga ' + Math.round(K * 100) + ' %) — ' + S.cons.length + ' consumidor(es) sem energia no raio de ' + cf.raio + ' m.', 'error');
  }
  function estalo() { try { const A = window.__kitPredioCtx || (window.__kitPredioCtx = new (window.AudioContext || window.webkitAudioContext)()), t = A.currentTime, n = A.sampleRate * 0.25, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12)); const s = A.createBufferSource(), g = A.createGain(); g.gain.value = 0.5; s.buffer = b; s.connect(g).connect(A.destination); s.start(t); } catch (e) { /* ignora */ } }
  setInterval(logica, 500);

  /* gancho na rede: um ponto dentro do raio de algum transformador só tem energia se um deles estiver bom (chaves fechadas, elo inteiro,
     não queimado e com média tensão chegando); pontos fora de todos os raios seguem a regra antiga (subestação) */
  function ganchoRede() {
    const G = GPE(); if (!G || !G.servido || G._trafoPoste) return !!(G && G._trafoPoste); G._trafoPoste = true; const s0 = G.servido;
    G.servido = function (x, z, m) { const r = s0.apply(this, arguments); if (!r) return false; m = m || mapa(); if (!m) return r; const L = trafos(m); if (!L.length) return r; let cobre = false; for (const t of L) { if (Math.hypot(t.x - x, t.y - z) > cfgDe(t).raio) continue; cobre = true; if (ok(t, s0, m)) return true; } return !cobre; };
    G.transformadores = (m) => trafos(m || mapa());
    return true;
  }
  if (!ganchoRede()) { const tt = setInterval(() => { if (ganchoRede()) clearInterval(tt); }, 300); setTimeout(() => clearInterval(tt), 20000); }

  /* encaixe no poste mais perto ("só o transformador") */
  function encaixar() {
    const m = mapa(); if (!m) return; trafos(m).forEach((o) => {
      const cf = cfgDe(o); if (cf.estrutura !== 'so') return; let best = null;
      (m.objects || []).forEach((q) => { if (q.tipo !== 'poste') return; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < 3 && (!best || d < best.d)) { const h = +q.altura || ((OD.REG.poste && OD.REG.poste.modelos[OD.modeloDe(q)] || {}).h) || 9; best = { x: q.x, y: q.y, h, d, piso: q.piso || 0, el: +q.elevacao || 0 }; } });
      const G = GPE(); if (G && G.postes) G.postes.forEach((p) => { const d = Math.hypot(p.x - o.x, p.z - o.y); if (d < 3 && (!best || d < best.d)) best = { x: p.x, y: p.z, h: 11, d, piso: 0, el: p.y || 0 }; });
      if (!best) return; const hT = md(o).A / 1000 * 0.72, el = +(best.el + Math.max(3.0, best.h - 2.4 - hT)).toFixed(3);   /* tanque ~1,6 m abaixo do topo do poste (jumpers até as chaves) */
      if (Math.abs(o.x - best.x) > 0.01 || Math.abs(o.y - best.y) > 0.01 || Math.abs((+o.elevacao || 0) - el) > 0.01) {
        Object.assign(o, { x: +best.x.toFixed(3), y: +best.y.toFixed(3), elevacao: el, piso: best.piso });
        const E = V3() && V3()._engine; if (E && V3()._map === m) { try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } try { if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ } } else if (MV() && MV()._map === m) { try { MV()._saveMap && MV()._saveMap(); MV()._redrawDirty = true; } catch (e) { /* ignora */ } }
      }
    });
  }
  setInterval(encaixar, 2000);

  // ═════════════════════════════════════ E, painel, 2D ═════════════════════════════════════
  function chaves(o, fechar) {
    const cf = cfgDe(o), E = cf.estado, quer = fechar == null ? E.abertas || !E.fus.every(Boolean) : !!fechar;
    if (quer) { gravar(o, { estado: { abertas: false, fus: [true, true, true] } }); est(o.id).acc = 0; toast('🔌 Chaves fusíveis fechadas' + (!E.fus.every(Boolean) ? ' (elos trocados)' : '') + ' — transformador energizado.'); }
    else { gravar(o, { estado: { abertas: true } }); toast('🪝 Chaves fusíveis abertas com a vara de manobra — transformador desenergizado.', 'aviso'); }
    const R = RT.get(o.id); if (R) R.flash = 0.4; return quer;
  }
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return !!registrarE.feito; registrarE.feito = true;
    I.registrar({ id: 'transformador-poste', prioridade: 23, alvo(mm, view) {
      const c = view && view._camera, m = mapa(); if (!c || !m) return null; let best = null; trafos(m).forEach((o) => { const d = Math.hypot(c.x - o.x, c.z - o.y); if (d < 3.2 && (!best || d < best.d)) best = { o, d }; }); if (!best) return null;
      const o = best.o, cf = cfgDe(o), E = cf.estado; if (E.queimado) return { rotulo: 'transformador queimado — troque pelo painel', executar: () => toast('🔥 Transformador queimado: use "Trocar transformador" no painel de propriedades.', 'aviso') };
      const fechar = E.abertas || !E.fus.every(Boolean); return { rotulo: (fechar ? 'fechar' : 'abrir') + ' as chaves fusíveis (vara de manobra)' + (!E.fus.every(Boolean) ? ' — troca o elo queimado' : ''), executar: () => chaves(o, fechar) };
    } });
    return true;
  }
  if (!registrarE()) { const t = setInterval(() => { if (registrarE()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 20000); }
  function resumo(o) {
    const M = md(o), cf = cfgDe(o), S = est(o.id), E = cf.estado, srv = ok(o, GPE() && GPE()._trafoPoste ? null : null, mapa());
    return { kva: M.kva, fases: M.fases, elo: elo(M), iNomA: +iNom(M).toFixed(2), cargaKW: +S.kw.toFixed(1), carregamento: +(S.K * 100).toFixed(0), oleoC: S.oleo == null ? null : +S.oleo.toFixed(1), pontoQuenteC: S.quente == null ? null : +S.quente.toFixed(1), consumidores: S.cons.length, chavesAbertas: E.abertas, elos: E.fus.slice(), queimado: E.queimado, energizado: srv, raio: cf.raio };
  }
  function painel(o) {
    const M = md(o), cf = cfgDe(o), r = resumo(o), E = cf.estado, barra = (v, c) => '<span style="display:inline-block;width:90px;height:9px;background:#1e293b;border-radius:5px;vertical-align:middle"><span style="display:block;width:' + cl(v, 0, 100) + '%;height:100%;background:' + c + ';border-radius:5px"></span></span>';
    const corK = r.carregamento > 150 ? '#ef4444' : r.carregamento > 100 ? '#f59e0b' : '#22c55e';
    return '<div class="map-panel-section trafoP"><div class="map-panel-section-title">⚡ Transformador de poste — ' + esc(M.rot) + '</div>'
      + '<label class="map-panel-field"><span>Estrutura</span><select data-t="estrutura"><option value="completa"' + (cf.estrutura !== 'so' ? ' selected' : '') + '>Completa (poste 11 m, cruzetas, chaves fusíveis, para-raios)</option><option value="so"' + (cf.estrutura === 'so' ? ' selected' : '') + '>Só o transformador (encaixa no poste mais perto)</option></select></label>'
      + '<label class="map-panel-field"><span>Raio de atendimento (m)</span><input data-t="raio" type="number" min="20" max="600" step="10" value="' + cf.raio + '"></label>'
      + '<label class="map-panel-field"><span>Carga extra de teste (kW)</span><input data-t="cargaExtraKW" type="number" min="0" max="1000" step="5" value="' + (+cf.cargaExtraKW || 0) + '"></label>'
      + '<div style="font-size:11px;line-height:1.55">' + (E.queimado ? '<b style="color:#ef4444">🔥 QUEIMADO</b> · ' : '') + (E.abertas ? '<b style="color:#f59e0b">chaves abertas</b> · ' : '') + (!E.fus.every(Boolean) ? '<b style="color:#ef4444">elo queimado (' + E.fus.filter((f) => !f).length + ' fase/s)</b> · ' : '') + 'Elo fusível <b>' + r.elo + '</b> (I nominal no primário ' + r.iNomA + ' A)'
      + '<br>Carga: <b>' + r.cargaKW + ' kW</b> ' + barra(r.carregamento / 1.5, corK) + ' <b style="color:' + corK + '">' + r.carregamento + ' %</b> de ' + M.kva + ' kVA · ' + r.consumidores + ' consumidor(es) no raio'
      + '<br>🌡️ Topo do óleo: <b>' + (r.oleoC == null ? '—' : r.oleoC + ' °C') + '</b> · ponto quente: <b>' + (r.pontoQuenteC == null ? '—' : r.pontoQuenteC + ' °C') + '</b> (normal ≤ 110 °C; acima de 150 °C por 30 min queima)'
      + '<br>Relógio térmico ' + TR.vel + '× (1 s real = ' + TR.vel + ' s) · ' + (r.energizado ? '✅ energizado' : '⛔ sem energia na saída') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button class="btn sm primary" data-t-ok>Aplicar</button><button class="btn sm" data-t-ch>' + (E.abertas || !E.fus.every(Boolean) ? '🔌 Fechar chaves / trocar elo' : '🪝 Abrir chaves') + '</button>' + (E.queimado ? '<button class="btn sm" data-t-tr>🔧 Trocar transformador</button>' : '') + '</div></div>';
  }
  function wire(panel, o, ctx, salvar) {
    const q = (s) => panel.querySelector('.trafoP ' + s); if (!q('[data-t-ok]')) return;
    q('[data-t-ok]').addEventListener('click', () => { const tr = Object.assign({}, o.trafo || {}, { estrutura: q('[data-t="estrutura"]').value, raio: cl(+q('[data-t="raio"]').value || 150, 20, 600), cargaExtraKW: cl(+q('[data-t="cargaExtraKW"]').value || 0, 0, 1000) }); salvar({ trafo: tr }); try { GPE() && GPE().invalidar(); } catch (e) { /* ignora */ } _tA = 0; });
    q('[data-t-ch]').addEventListener('click', () => chaves(o));
    if (q('[data-t-tr]')) q('[data-t-tr]').addEventListener('click', () => { gravar(o, { estado: { queimado: false, fus: [true, true, true], abertas: false } }); const S = est(o.id); S.oleo = null; S.acc = 0; toast('🔧 Transformador trocado pela concessionária.'); });
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const m = R.mapData || mapa(); if (!m || !R.worldToScreen) return; const L = trafos(m); if (!L.length) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    L.forEach((o) => { const c = R.worldToScreen(o.x, o.y), e = R.worldToScreen(o.x + cfgDe(o).raio, o.y), rr = Math.hypot(e.x - c.x, e.y - c.y), bom = ok(o, null, m), S = est(o.id);
      ctx.setLineDash([6, 6]); ctx.lineWidth = 1.2; ctx.strokeStyle = bom ? 'rgba(234,179,8,.45)' : 'rgba(239,68,68,.55)'; ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = bom ? 'rgba(250,204,21,.6)' : 'rgba(239,68,68,.5)'; S.cons.slice(0, 200).forEach((k) => { const p = R.worldToScreen(k.x, k.z); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(p.x, p.y); ctx.stroke(); });
      ctx.fillStyle = bom ? '#eab308' : '#ef4444'; ctx.font = 'bold 11px system-ui'; ctx.fillText('⚡ ' + md(o).kva + ' kVA · ' + Math.round(S.K * 100) + ' %', c.x + 8, c.y - 8); });
    ctx.restore();
  });

  // ═════════════════════════════════════ registro ═════════════════════════════════════
  const ICONE = '<path d="M12 2v20"/><path d="M6 5h12"/><rect x="13" y="10" width="7" height="7" rx="1"/><path d="M15 10V8M18 10V8"/>';
  try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(TIPO, { rotulo: 'Transformador de poste (rede de distribuição)', categoria: 'energia', especial: true, perfil: { w: 1.2, d: 2.4, h: 11, y0: 0, color: 0x8b939c }, icone: ICONE, build: () => true }); } catch (e) { /* ignora */ }
  try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'energia'); } catch (e) { /* ignora */ }
  const mods = {}; Object.keys(MODELOS).forEach((k) => { const M = MODELOS[k]; mods[k] = { rotulo: M.rot + ' (' + M.A + ' mm, ' + M.kg + ' kg)', w: 1.2, d: 2.4, h: 11, build: construir, depois, colisores: () => [[0, 0, 0.3, 0.3, 11]] }; });
  OD.registrar(TIPO, { rotulo: 'Transformador de poste', padrao: 'tri_45', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: mods });
  const docs = { r: 'Transformador de distribuição de poste (rede aérea de 13,8 kV → baixa tensão 220/127 V), com a estrutura completa (poste de concreto de 11 m, cruzeta de média tensão, chaves fusíveis, para-raios, suporte, armação secundária e aterramento) ou só o transformador encaixado num poste existente.', u: 'Catálogo › Energia › Transformador de poste. Escolha o modelo (15 a 112,5 kVA). No painel: estrutura, raio de atendimento, carga extra de teste, abrir/fechar chaves, trocar elo e trocar o transformador queimado. No 3D, E no pé do poste opera as chaves com a vara de manobra.', m: '45 kVA: 920 mm de altura, 320 kg; 75 kVA: 1150 mm, 440 kg; 112,5 kVA: 1190 mm, 560 kg (Romagnole, 15 kV). Poste duplo T de 11 m; transformador a 6,75 m; chaves a 9,2 m; média tensão a 10,35 m.', faz: ['Atende os consumidores do raio (o mais perto atende) e soma a demanda deles.', 'Aquece o óleo conforme o carregamento (IEC 60076-7) e mostra o ponto quente.', 'Sobrecarga queima o elo fusível: o cartucho cai, faísca, e o raio fica sem energia; superaquecimento queima o transformador (fumaça).'], pode: ['TransformadorPoste.estado(id), .chaves(id, fechadas), .trocarElo(id), .trocar(id), .cargaExtra(id, kW), .velocidade(x).'], teclas: ['E no pé do poste: abrir/fechar as chaves fusíveis'], f: 'Arquivo js/objetos/od-transformador-poste.js; o gancho em GlobalPowerGridEngine.servido faz prédios, lojas e postes dentro do raio dependerem do transformador.' };
  try { if (window.Kit && Kit.docs) Kit.docs(TIPO, docs); } catch (e) { /* ignora */ }
  const objDe = (id) => { if (id && typeof id === 'object') return id; const m = mapa(); return m && (m.objects || []).find((o) => o.id === id); };
  window.TransformadorPoste = {
    MODELOS, TR, RT, cfgDe, elo, iNom, ok: (id) => { const o = objDe(id); return o ? ok(o, null, mapa()) : null; },
    estado: (id) => { const o = objDe(id); return o ? resumo(o) : null; },
    chaves: (id, fechar) => { const o = objDe(id); return o ? chaves(o, fechar) : null; },
    trocarElo: (id) => { const o = objDe(id); return o ? chaves(o, true) : null; },
    trocar: (id) => { const o = objDe(id); if (!o) return false; gravar(o, { estado: { queimado: false, fus: [true, true, true], abertas: false } }); est(o.id).oleo = null; return true; },
    cargaExtra: (id, kw) => { const o = objDe(id); if (!o) return false; gravar(o, { cargaExtraKW: Math.max(0, +kw || 0) }); _tA = 0; return true; },
    velocidade: (x) => { if (x != null) TR.vel = cl(+x || 60, 1, 3600); return TR.vel; },
    atualizarAgora: () => { _tA = 0; logica(); },
  };
})();
