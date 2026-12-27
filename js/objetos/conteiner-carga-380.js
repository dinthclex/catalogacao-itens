/* js/objetos/conteiner-carga-380.js — [380ª rodada, 27/12/2026] Contêiner de carga (tipo 'conteiner-carga'), para a grua pegar e soltar.
 *
 * Pedido literal (gruas): "Deve ser possível pegar contêiners e soltá-los em outra posição."
 * O catálogo só tinha contêiner de lixo e reservatório; não havia o de carga. Medidas da norma ISO 668 (séries 1CC, 1AA e 1AAA):
 *   20 pés 6,058 × 2,438 × 2,591 m; 40 pés 12,192 × 2,438 × 2,591 m; 40 pés alto (HC) 12,192 × 2,438 × 2,896 m.
 * Como é feito: 8 cantoneiras de canto (ISO 1161) com os furos onde as lingas engatam, longarinas, chapas onduladas de 36 mm (geometria, com face
 * por dentro e por fora), piso de compensado naval sobre travessas, porta de duas folhas atrás (+x) com barras de travamento e borracha.
 * Funciona: E abre e fecha cada folha (270° como nas de verdade, encostando na lateral); dá para entrar, com o piso a 15 cm; empilha.
 * JavaScript global puro; file:///. Carregar depois de js/objetos/od-grua-torre.js.
 */
(function () {
  'use strict';
  const OD = window.ObjDet, CC = window.CatalogoCasa; if (!OD || !CC) return;
  const MOD = {
    seco20: { rotulo: 'Contêiner de carga de 20 pés (6,06 × 2,44 × 2,59 m)', w: 6.058, h: 2.591, cor: 0x1d5f9e },
    seco40: { rotulo: 'Contêiner de carga de 40 pés (12,19 × 2,44 × 2,59 m)', w: 12.192, h: 2.591, cor: 0xa63a2b },
    hc40: { rotulo: 'Contêiner de carga de 40 pés alto (HC, 2,90 m de altura)', w: 12.192, h: 2.896, cor: 0x2f7d4f },
    aberto20: { rotulo: 'Contêiner de 20 pés sem teto (open top, com lona enrolada)', w: 6.058, h: 2.591, cor: 0xd08a1e, aberto: true },
  };
  const PISO = 0.15, C = 0.16;
  /** Chapa ondulada no plano xy (L × H), onda de 36 mm em z, ondas verticais; dos dois lados. */
  function ondulada(T, L, H, passo, rampas) {   /* rampas: só as faces inclinadas (vão num tom mais escuro: a onda aparece também na sombra) */
    const n = Math.max(2, Math.round(L / passo)), p = L / n, X = [], e = 0.018, prof = [[0, -e], [0.25, -e], [0.5, e], [0.75, e]];
    for (let i = 0; i < n; i++) prof.forEach(([f, z]) => X.push([-L / 2 + (i + f) * p, z])); X.push([L / 2, -e]);
    const pos = [], idx = []; const quad = (a, b) => { [1, -1].forEach((lado) => { const k = pos.length / 3; [[a, 0], [b, 0], [b, 1], [a, 1]].forEach(([q, y]) => pos.push(q[0], (y - 0.5) * H, q[1] + lado * 0.001)); if (lado > 0) idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }); };
    for (let i = 0; i < X.length - 1; i++) if ((X[i][1] !== X[i + 1][1]) === !!rampas) quad(X[i], X[i + 1]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const uv = new Float32Array(pos.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = pos[i * 3]; uv[i * 2 + 1] = pos[i * 3 + 1]; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  function montar(P, c, s) {
    const { K, T, W: L, H, D: W, obj } = c, cor = K.pintado(c.cor || s.cor), ins = { tinta: true, semArred: true }, base = typeof c.cor === 'number' ? c.cor : s.cor, escuro = K.pintado([16, 8, 0].reduce((a, q) => a | (Math.round(((base >> q) & 255) * 0.74) << q), 0)), onda = (l, h, p, X, Y, Z, o) => { P.add(ondulada(T, l, h, p), cor, X, Y, Z, Object.assign({}, ins, o)); P.add(ondulada(T, l, h, p, true), escuro, X, Y, Z, Object.assign({ semArred: true }, o)); }, aco = K.metal(0x9ca3af, 0.4), x = L / 2, z = W / 2;
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => {   /* cantoneiras, colunas de canto */
      [0.059, H - 0.059].forEach((y) => { P.caixa(0.178, 0.118, C, a * (x - 0.089), y, b * (z - C / 2), aco, { semArred: true }); P.caixa(0.08, 0.05, 0.004, a * (x - 0.089), y, b * (z + 0.001), K.plastico(0x111111), { semArred: true }); P.caixa(0.004, 0.05, 0.06, a * (x + 0.001), y, b * (z - 0.08), K.plastico(0x111111), { semArred: true }); });
      P.caixa(0.1, H - 0.236, 0.11, a * (x - 0.054), H / 2, b * (z - 0.059), cor, ins);
    }));
    [-1, 1].forEach((b) => { P.caixa(L - 0.356, 0.12, 0.05, 0, 0.075, b * (z - 0.029), cor, ins); P.caixa(L - 0.356, 0.07, 0.07, 0, H - 0.041, b * (z - 0.039), cor, ins); onda(L - 0.216, H - 0.21, 0.278, 0, H / 2 + 0.03, b * (z - 0.045), { ry: b < 0 ? Math.PI : 0 }); });
    onda(W - 0.236, H - 0.21, 0.25, -x + 0.045, H / 2 + 0.03, 0, { ry: -Math.PI / 2 });
    [-1, 1].forEach((a) => { P.caixa(0.06, 0.12, W - 2 * C, a * (x - 0.035), 0.075, 0, cor, ins); P.caixa(0.06, 0.09, W - 2 * C, a * (x - 0.035), H - 0.052, 0, cor, ins); });
    for (let q = -x + 0.6; q < x - 0.3; q += 0.6) P.caixa(0.06, 0.1, W - 0.12, q, 0.066, 0, cor, ins);   /* travessas do piso */
    P.caixa(L - 0.14, 0.028, W - 0.125, 0, PISO - 0.014, 0, K.madeira ? K.madeira(0x8a6a45) : K.plastico(0x8a6a45), { semArred: true });
    if (s.aberto) { for (let q = -x + 0.8; q < x - 0.4; q += (L - 1.6) / 4) P.cil(0.02, 0.02, W - 0.12, q, H - 0.05, 0, aco, { rx: Math.PI / 2, seg: 8 }); P.cil(0.09, 0.09, L - 0.7, 0, H + 0.085, -z + 0.09, K.plastico(0x2f6f8f), { rz: Math.PI / 2, seg: 14 }); }
    else onda(L - 0.13, W - 0.13, 0.3, 0, H - 0.045, 0, { rx: -Math.PI / 2 });
    const cod = 'CARU ' + String(100000 + (Math.abs(String((obj && obj.id) || 'x').split('').reduce((a, q) => (a * 31 + q.charCodeAt(0)) | 0, 7)) % 899999));
    const rot = K.textura('conteiner_' + cod + (c.cor || s.cor), (g, w, h) => { g.fillStyle = '#' + base.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); g.fillStyle = '#f5f5f0'; g.font = 'bold 40px sans-serif'; g.textBaseline = 'middle'; g.fillText(cod, 12, 34); g.font = '24px sans-serif'; g.fillText(L > 8 ? (H > 2.7 ? '45G1' : '42G1') : '22G1', 12, 76); g.fillText('MÁX. 30 480 kg', 110, 76); }, 340, 100);
    /* portas: dobradiça na coluna, folha com barras, cames, punhos e borracha em volta */
    const lf = (W - 0.236) / 2, hf = H - 0.24, xp = x - 0.03;
    [-1, 1].forEach((b) => P.sub(xp, 0.135, b * (z - 0.118), { movel: { chave: b > 0 ? 'porta-dir' : 'porta-esq', tipo: 'porta', eixo: 'y', angulo: b * -4.45, dur: 2.4, rotulos: ['abrir a folha do contêiner', 'fechar a folha do contêiner'] } }, (Q) => {
      const m = -b * lf / 2; Q.caixa(0.036, hf, lf - 0.012, 0, hf / 2, m, cor, ins); Q.caixa(0.014, hf + 0.012, lf - 0.004, 0, hf / 2, m, K.borracha(0x1c1c1c), { semArred: true });
      [0.3, 0.72].forEach((f) => { const zz = -b * lf * f; Q.cil(0.014, 0.014, hf - 0.04, 0.05, hf / 2, zz, aco, { seg: 8 }); [0.05, hf - 0.05].forEach((y) => Q.caixa(0.05, 0.05, 0.08, 0.04, y, zz, aco, { semArred: true })); [0.55, hf * 0.66].forEach((y) => Q.caixa(0.034, 0.05, 0.06, 0.034, y, zz, aco, { semArred: true })); Q.caixa(0.012, 0.03, 0.3, 0.068, 1.0 + (f > 0.5 ? 0.08 : 0), zz - b * 0.13, aco, { semArred: true }); });
      [0.2, 0.5, 0.8].forEach((f) => Q.cil(0.016, 0.016, 0.12, 0.022, hf * f, -b * 0.002, aco, { seg: 8 }));
      if (b > 0) Q.add(new T.PlaneGeometry(lf * 0.86, lf * 0.86 * 100 / 340), rot, 0.02, hf - 0.38, m, { ry: Math.PI / 2 });
    }));
    if (!s.semRot) [-1, 1].forEach((b) => { P.caixa(1.46, 0.45, 0.004, x - 1.15, H - 0.5, b * (z - 0.0235), cor, ins); P.add(new T.PlaneGeometry(1.4, 0.41), rot, x - 1.15, H - 0.5, b * (z - 0.02), { ry: b > 0 ? 0 : Math.PI }); });
  }
  const modelos = {}; Object.keys(MOD).forEach((k) => { const m = MOD[k]; modelos[k] = { rotulo: m.rotulo, info: 'E abre cada folha da porta; a grua de torre pega e solta (comando 🕹️, tecla P)', w: m.w, d: 2.438, h: m.h, build: (P, c) => montar(P, c, m) }; });
  CC.reg('conteiner-carga', { rotulo: 'Contêiner de carga (20 e 40 pés) — abre, empilha e a grua carrega', icone: '📦', cat: 'cidade', padrao: 'seco20', modelos });

  /* piso de dentro: 15 cm acima do apoio (o topo do objeto continua sendo o teto) */
  (function piso() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso) { setTimeout(piso, 600); return; } if (M._conteiner380) return; M._conteiner380 = true; const a0 = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) {
      let r = a0.call(this, map, x, z, opc); if (opc && opc.ignorarTipos && opc.ignorarTipos.indexOf('conteiner-carga') >= 0) return r; const lim = opc && opc.limite != null ? opc.limite : null, L = map ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'conteiner-carga') : (map.objects || [])) : [];
      for (const o of L) { if (o.tipo !== 'conteiner-carga') continue; const dx = x - o.x, dz = z - o.y; if (dx * dx + dz * dz > 42) continue; const a = -(o.angulo || 0), c = Math.cos(a), s = Math.sin(a); if (Math.abs(dx * c - dz * s) > (+o.largura || 6.06) / 2 || Math.abs(dx * s + dz * c) > (+o.profundidade || 2.44) / 2) continue; const y = (o.piso || 0) * ((map && map.alturaPiso) || 2.8) + (+o.elevacao || 0) + PISO; if ((lim == null || y <= lim + 0.01) && y > r) r = y; }
      return r;
    };
  })();
  (function docs(n) { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { if (n < 20) setTimeout(() => docs(n + 1), 600); return; } if (!D['conteiner-carga']) D['conteiner-carga'] = { r: 'Contêiner marítimo de carga, seco de 20 e 40 pés, alto (HC) e sem teto (open top).', u: 'E abre cada folha da porta; o piso de dentro é firme. A grua de torre pega e solta: perto dela, no comando 🕹️, tecla P.', m: 'ISO 668: 6,058 ou 12,192 m de comprimento, 2,438 m de largura, 2,591 m de altura (HC: 2,896 m). Cantoneiras ISO 1161 nos 8 cantos. Massa bruta máxima de 30 480 kg.' }; })(0);
  window.ConteinerCarga380 = { MOD, ondulada };
})();
