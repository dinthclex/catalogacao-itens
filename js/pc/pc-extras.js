/* =====================================================================================================================
 * js/pc/pc-extras.js — [281ª rodada, 23/10/2026] ANTENA DA PLACA DE REDE SEM FIO COMO OBJETO (pega, leva, solta, rosqueia de volta)
 *
 * Pedido: "a antena da placa de rede sem fio, deve poder ser pega e solta em outro lugar, assim como os demais objetos. Não desaparecer."
 *  • Tipo novo do catálogo 'antena-wifi' (dipolo 2 dBi com conector RP-SMA, articulação e capa de borracha preta; 5 dBi mais comprida).
 *  • E na base recartilhada da antena (placa Wi-Fi instalada) → ela é desrosqueada e vai PARA A MÃO (antes sumia);
 *  • com a antena na mão: mirando o conector RP-SMA dourado de uma placa Wi-Fi sem antena (≤ 4 cm, encaixe verde) → E rosqueia;
 *    longe de um conector, E deixa a antena no cenário (mesa, chão…) como objeto; E nela pega de novo; Esc devolve para a placa.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet; if (!OD) return;
  function antena(P, c, s) {
    const { K } = c, bor = K.borracha(0x141414), dour = K.metal(0xd4af37, 0.22), L = s.L;
    /* deitada no chão: o eixo da antena fica em +x; conector RP-SMA (porca sextavada dourada) na ponta −x */
    P.cil(0.0045, 0.0045, 0.008, -L / 2 + 0.004, 0.0045, 0, dour, { rz: Math.PI / 2, seg: 6 });   /* porca 1/4"-36 */
    P.cil(0.0032, 0.0032, 0.006, -L / 2 + 0.011, 0.0045, 0, dour, { rz: Math.PI / 2, seg: 16 });
    P.cil(0.005, 0.005, 0.012, -L / 2 + 0.02, 0.0052, 0, bor, { rz: Math.PI / 2, seg: 16 });   /* articulação (cotovelo) */
    P.esfera(0.0052, -L / 2 + 0.026, 0.0052, 0, bor, { seg: 14 });
    P.torno([[0, 0], [0.0052, 0.002], [0.0058, 0.02], [0.0055, L * 0.6], [0.0048, L - 0.05], [0.004, L - 0.036], [0, L - 0.032]], -L / 2 + 0.03, 0.0058, 0, bor, { rz: -Math.PI / 2, seg: 16 });
    for (let i = 0; i < 3; i++) P.toro(0.0057, 0.0005, -L / 2 + 0.05 + i * 0.008, 0.0058, 0, K.plastico(0x2a2a2a, 0.6), { ry: Math.PI / 2, seg: 16, segT: 4 });
  }
  const MOD = { dbi2: { rot: 'Antena Wi-Fi 2 dBi (RP-SMA, dipolo articulado, 10,8 cm)', L: 0.108 }, dbi5: { rot: 'Antena Wi-Fi 5 dBi (RP-SMA, 19,5 cm)', L: 0.195 } };
  const reg = window.CatalogoCasa ? window.CatalogoCasa.reg : (t, d) => OD.registrar(t, d);
  reg('antena-wifi', { rotulo: 'Antena Wi-Fi (RP-SMA) da placa de rede sem fio', icone: '📶', cat: 'eletronica', mao: true, nomeMao: 'a antena Wi-Fi',
    modelos: Object.fromEntries(Object.entries(MOD).map(([k, s]) => [k, { rotulo: s.rot, info: 'E pega; mire o conector dourado de uma placa Wi-Fi sem antena e aperte E para rosquear.', w: s.L, d: 0.012, h: 0.012, build: (P, c) => antena(P, c, s) }])) });

  const S = () => window.PCSim, toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  /** a antena desrosqueada vai para a mão; Esc a devolve (rosqueia de novo na mesma placa) */
  function antenaParaMao(view, pc, slot) {
    const M = window.MaoItens; if (!M || !view) { toast('📶 Antena desrosqueada.'); return; }
    M.segurar(view, 'antena-wifi', { modelo: 'dbi2' }, { desfazer: () => { const o = S().obj(pc.id); if (!o) return; const fo = Object.assign({}, (o.pc && o.pc.antenasFora) || {}); delete fo[slot]; S().gravarPC(pc.id, { antenasFora: fo }); } });
    toast('📶 Antena desrosqueada — está na mão: E num conector RP-SMA livre rosqueia; E numa superfície deixa no cenário.');
  }
  /* encaixes: conectores RP-SMA sem antena das placas Wi-Fi dos PCs por perto */
  (function alvos() {
    const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(alvos, 500); return; } if (M._ant281) return; M._ant281 = true;
    M.registrarAlvos((view, tipo) => {
      if (tipo !== 'antena-wifi') return [];
      const eng = view._engine, T = eng.THREE, out = [], cam = view._camera; if (!eng._pcRuntime) return out;
      eng._pcRuntime.forEach((rt) => {
        if (rt.tipo !== 'desktop' || !rt.grupo || (cam && Math.hypot(rt.grupo.position.x - cam.x, rt.grupo.position.z - cam.z) > 4)) return;
        rt.grupo.traverse((m) => { const sl = m.userData && m.userData.pcAntenaConector; if (typeof sl !== 'number') return;
          const w = m.getWorldPosition(new T.Vector3()); if (out.some((a) => a.w.distanceTo(w) < 0.005)) return;
          out.push({ w, q: m.getWorldQuaternion(new T.Quaternion()), livre: true, rotulo: 'conector RP-SMA da placa Wi-Fi', acao: 'Rosquear a antena no conector RP-SMA', encaixar: () => { const o = rt.obj, fo = Object.assign({}, (o.pc && o.pc.antenasFora) || {}); delete fo[sl]; S().gravarPC(o.id, { antenasFora: fo }); toast('📶 Antena rosqueada no conector RP-SMA.'); } }); });
      });
      return out;
    });
  })();
  window.PCExtras281 = { antenaParaMao, antena };
})();
