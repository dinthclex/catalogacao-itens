/* js/objetos/lab-fisica-357.js — [357ª, lote C1] INSTRUMENTOS DE ENSINO DE FÍSICA E ELETRÔNICA, FUNCIONAIS (window.LabFisica357)
 *
 * Pedido (verbatim, trechos):
 *  • "um novo objeto, um gerador de funções ... Dimensões: 26,1cm (lado-lado) x 29,1cm (frente-trás) x 8,6cm (altura). Tem 2mm de espessura o
 *    metal que o envolve. Pesquise sobre o gerador de funções, seu funcionamento, formato de modo que seja funcional."
 *  • "o osciloscópio. Faça um digital e um analógico. Deve ser funcional. Apresentar as informações da tela."
 *  • "cabo com bornes. É para uso em laboratório. Faça cabos com bornes nas pontas. Podendo colocar ponta conhecida como 'banana' e 'jacaré'"
 *  • "Para todos os instrumentos que você identificar dentro do armário marrom, faça objetos para o catálogo ... Eu identifiquei alguns
 *    voltímetros analógicos gigantes."  • "pesquise por outros e implemente no nosso projeto. Todos funcionais."
 *  • "Sobre os objetos de ensino de física, faça o modo estudo deles, no estilo do feito para o monitor de tubo."
 * O que faz (todas as marcas são fictícias):
 *  • SINAIS: cada fonte de sinal (gerador de funções, fonte de alimentação) tem saídas; cada medidor (osciloscópio CH1/CH2, multímetro,
 *    medidor de demonstração) escolhe no painel a saída que está ligada nele — o cabo aparece no 3D, da saída até a entrada.
 *  • Gerador de funções "Frequentix FG-401" (26,1 × 8,6 × 29,1 cm, chapa de 2 mm): seno, quadrada, triangular, rampa e pulso; 0,2 Hz a 2 MHz
 *    em 7 faixas; amplitude até 20 Vpp; offset ±10 V; ciclo de trabalho; mostrador de LED com a frequência; liga/desliga (E).
 *  • Osciloscópio digital "Oscitron OS-62" (2 canais, 60 MHz, 1 GS/s): a tela mostra as ondas, V/div, tempo/div, disparo e as medidas
 *    (frequência, Vpp, Vrms), ao vivo no 3D; AUTOSET no painel. Osciloscópio analógico "Kenvoltec CS-20" (tubo verde, traço com brilho).
 *  • Multímetro digital, medidor de demonstração gigante (galvanômetro de bobina móvel, escalas trocáveis) e fonte de alimentação didática.
 *  • Cabos de laboratório: banana–banana, banana–jacaré, jacaré–jacaré, BNC–banana e BNC–BNC; cor e comprimento; soltos na mesa ou ligados
 *    entre dois instrumentos.
 *  • Modo estudo de cada um (js/objetos/estudo-lab-357.js), no botão do painel e na 📖 Documentação.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa, RAD = Math.PI / 180, TAU = Math.PI * 2;
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtSI = (v, u, c) => { const a = Math.abs(v); const P = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']]; for (const [k, p] of P) if (a >= k * 0.9995 || k === 1e-9) { const d = Math.pow(10, c == null ? 2 : c); return (Math.round(v / k * d) / d).toString().replace('.', ',') + ' ' + p + u; } return v + ' ' + u; };
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const objPorId = (id) => { const m = mapa(); return m && (m.objects || []).find((o) => o.id === id); };
  /* ligado/desligado: o interruptor é a parte móvel 'liga' (E ou 2 cliques); de fábrica, ligado */
  const ligado = (o) => !o || !o.abertos || !Object.prototype.hasOwnProperty.call(o.abertos, 'liga') ? true : !!o.abertos.liga;

  /* ═══════════════════════ SINAIS ═══════════════════════ */
  const FORMAS = [['seno', 'Senoidal'], ['quadrada', 'Quadrada'], ['triangular', 'Triangular'], ['rampa', 'Rampa (dente de serra)'], ['pulso', 'Pulso']];
  /** valor da onda (−1…1) na fase u (0…1) */
  function forma(f, u, duty) {
    u = u - Math.floor(u); const d = cl(duty == null ? 0.5 : duty, 0.05, 0.95);
    if (f === 'quadrada') return u < 0.5 ? 1 : -1; if (f === 'pulso') return u < d ? 1 : -1;
    if (f === 'triangular') return u < 0.5 ? -1 + 4 * u : 3 - 4 * u; if (f === 'rampa') return -1 + 2 * u;
    return Math.sin(TAU * u);
  }
  /** valor instantâneo (V) de um sinal { forma, f, A (pico), off, duty, dc } no tempo t (s) */
  function valor(s, t) { if (!s) return 0; if (s.dc != null && !s.f) return s.dc; return (s.off || 0) + (s.A || 0) * forma(s.forma || 'seno', (s.f || 0) * t + (s.fase || 0), s.duty); }
  function medidas(s) {
    if (!s) return { vpp: 0, vrms: 0, f: 0, vmed: 0 }; if (!s.f) return { vpp: 0, vrms: Math.abs(s.dc || 0), f: 0, vmed: s.dc || 0 };
    const A = s.A || 0, fr = { seno: Math.SQRT1_2, quadrada: 1, triangular: 1 / Math.sqrt(3), rampa: 1 / Math.sqrt(3), pulso: 1 }[s.forma || 'seno'] || Math.SQRT1_2;
    const vmed = (s.off || 0) + (s.forma === 'pulso' ? A * (2 * cl(s.duty || 0.5, 0.05, 0.95) - 1) : 0);
    return { vpp: 2 * A, vrms: Math.sqrt(Math.pow(A * fr, 2) + Math.pow(s.off || 0, 2)), f: s.f, vmed };
  }
  const SAIDAS = {};   /* tipo → (obj) → [{ id, rot, sinal }] */
  function saidasDe(o) { const f = o && SAIDAS[o.tipo]; if (!f) return []; try { return f(o) || []; } catch (e) { return []; } }
  /** sinal que chega numa entrada: liga = { obj: id, saida } */
  function sinalDa(liga) { if (!liga || !liga.obj) return null; const o = objPorId(liga.obj); if (!o || !ligado(o)) return null; const s = saidasDe(o).find((x) => x.id === liga.saida) || saidasDe(o)[0]; return s ? s.sinal : null; }
  function opcoesFontes(valor0) {
    const m = mapa(), L = [['', '— nada ligado —']]; ((m && m.objects) || []).forEach((o) => saidasDe(o).forEach((s) => L.push([o.id + '|' + s.id, (o.nome || o.rotulo || o.tipo) + ' › ' + s.rot])));
    return L.map(([v, r]) => '<option value="' + esc(v) + '"' + (v === valor0 ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  }
  const ligaStr = (l) => (l && l.obj ? l.obj + '|' + (l.saida || '') : '');
  const strLiga = (s) => { if (!s) return undefined; const i = s.indexOf('|'); return { obj: s.slice(0, i), saida: s.slice(i + 1) }; };

  /* ═══════════════════════ BORNES (para os cabos) ═══════════════════════ */
  const BORNES = {};   /* tipo → (obj) → [{ id, rot, local: [x,y,z] }] (local: x largura, y altura, z profundidade; frente = +z) */
  function bornesDe(o) { const f = o && BORNES[o.tipo]; try { return f ? f(o) || [] : []; } catch (e) { return []; } }
  function mundo(o, local) { const a = -(o.angulo || 0), c = Math.cos(a), s = Math.sin(a); return [o.x + local[0] * c + local[2] * s, (o.elevacao || 0) + local[1], o.y - local[0] * s + local[2] * c]; }
  function paraLocal(o, w) { const dx = w[0] - o.x, dz = w[2] - o.y, a = (o.angulo || 0), c = Math.cos(a), s = Math.sin(a); return [dx * c + dz * s, w[1] - (o.elevacao || 0), -dx * s + dz * c]; }

  /* ═══════════════════════ peças comuns ═══════════════════════ */
  function botao(P, K, x, y, z, w, h, cor) { P.caixa(w, h, 0.006, x, y, z + 0.003, K.plastico(cor || 0x2a2b2e, 0.45), { r: Math.min(w, h) * 0.18 }); }
  /* [363ª F] "todos devem poder se mexer em cada um de seus botões [...] os modelos 3D devem animar os botões e telas de acordo" — antes o traço
     branco do botão giratório ficava sempre a 12 h (não dizia nada do ajuste); agora `fr` (0…1) gira o botão de −135° a +135°, como no aparelho real,
     e o eixo (haste de 6 mm) entra no painel: o botão não fica solto na frente da chapa */
  function knob(P, K, x, y, z, r, cor, fr) { const a = (fr == null ? 0.5 : cl(fr, 0, 1)) * 1.5 * Math.PI - 0.75 * Math.PI;
    P.cilDeitado(0.003, 0.012, 'z', x, y, z - 0.004, K.metal(0x9aa0a6, 0.3), { seg: 10 }); P.cilDeitado(r, 0.014, 'z', x, y, z + 0.007, K.plastico(cor || 0x1b1c1f, 0.4), { seg: 20 }); P.cilDeitado(r * 0.82, 0.002, 'z', x, y, z + 0.015, K.metal(0xb8bdc2, 0.35), { seg: 20 });
    P.caixa(r * 0.18, r * 0.8, 0.002, x + Math.sin(a) * r * 0.35, y + Math.cos(a) * r * 0.35, z + 0.0165, K.plastico(0xffffff, 0.4), { rz: -a }); }
  const logFr = (v, a, b) => cl(Math.log(Math.max(a, v) / a) / Math.log(b / a), 0, 1);
  function bnc(P, K, x, y, z) { P.cilDeitado(0.0075, 0.004, 'z', x, y, z + 0.002, K.metal(0xc8ccd0, 0.25), { seg: 6 }); P.cilDeitado(0.0055, 0.012, 'z', x, y, z + 0.008, K.cromo(), { seg: 16 }); P.cilDeitado(0.0025, 0.013, 'z', x, y, z + 0.008, K.plastico(0xf0ece0, 0.5), { seg: 10 }); }
  function borneBanana(P, K, x, y, z, cor) { P.cilDeitado(0.0065, 0.012, 'z', x, y, z + 0.006, K.plastico(cor, 0.4), { seg: 16 }); P.cilDeitado(0.0022, 0.0125, 'z', x, y, z + 0.0065, K.plastico(0x0b0b0b, 0.6), { seg: 10 }); }
  function pezinhos(P, K, W, D, h) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.03, h, 0.02, a * (W / 2 - 0.03), h / 2, b * (D / 2 - 0.03), K.borracha(0x1a1a1a))); }
  const rot = (K, chave, txt, cor, fundo, tam, w, h) => K.textura('lf357_' + chave, (g, ww, hh) => { if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, ww, hh); } else g.clearRect(0, 0, ww, hh); g.fillStyle = cor || '#111'; g.font = '700 ' + Math.round(hh * (tam || 0.6)) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, ww / 2, hh / 2); }, w || 256, h || 64, fundo ? {} : { transparent: true, alphaTest: 0.1 });
  /** interruptor de energia (parte móvel 'liga', E ou 2 cliques; de fábrica ligado) */
  function interruptor(P, K, x, y, z, w, h, cor, nome) { P.sub(x, y, z, { movel: { chave: 'liga', tipo: 'gaveta', curso: [0, 0, -0.003], legado: true, rotulos: ['ligar ' + (nome || 'o aparelho'), 'desligar ' + (nome || 'o aparelho')] } }, (Q) => Q.caixa(w, h, 0.008, 0, 0, 0.006, K.plastico(cor || 0xc62828, 0.4), { r: 0.001 })); }


  /* ═══════════════════════ [363ª F] GABINETE QUE ABRE E PEÇAS INTERNAS ═══════════════════════
     Pedido: "Todos devem ter partes internas, poder se ver por dentro, ser funcionais" / Fonte: "Deve ser possível ver dentro, sem ficar
     invisível" / Osciloscópio: "deve ser possível olhar por dentro com peças dentro e sem ficar invisível por dentro".
     Causa: o corpo era UMA caixa maciça (P.caixa W×H×D) — não havia o que ver dentro e, com a câmera dentro dela, as faces de fora (só a frente
     é desenhada) sumiam. Agora o gabinete é de chapa (base, fundo, laterais e tampa com 1,5 mm, cada uma uma caixa fechada — vista por dentro
     também) e a TAMPA em "U" (tampo + laterais) gira na dobradiça de trás: E ou 2 cliques nela, ou o botão "🔧 Abrir a tampa" na janela de
     controles. Dentro: placas de circuito, transformador, capacitores, dissipador, ventoinha, fios — cada um preso na base ou no painel. */
  function gabinete(P, K, W, H, D, zFrente, mat, matTopo, y0) {
    const e = 0.0015, zt = -D / 2, L = zFrente - zt, zc = (zFrente + zt) / 2, yb = y0 == null ? 0.006 : y0, Hc = H - yb;
    P.caixa(W, e, L, 0, yb + e / 2, zc, mat, { semArred: true });   /* base */
    P.caixa(W - 2 * e - 0.001, Hc - 2 * e - 0.001, e, 0, yb + Hc / 2, zt + e / 2, mat, { semArred: true });   /* fundo */
    P.caixa(0.03, 0.022, 0.006, W * 0.3, yb + Hc * 0.35, zt - 0.003, K.plastico(0x15171a, 0.5));   /* tomada IEC com porta-fusível, presa no fundo */
    P.caixa(0.02, 0.012, 0.002, W * 0.3, yb + Hc * 0.35, zt - 0.0065, K.plastico(0x050505, 0.6));
    const t = P.sub(0, H, zt, { movel: { chave: 'tampa363', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a tampa (ver por dentro)', 'fechar a tampa'] } }, (Q) => {
      Q.caixa(W, e, L, 0, -e / 2, L / 2, matTopo || mat, { semArred: true });
      [-1, 1].forEach((sd) => Q.caixa(e, Hc - e, L, sd * (W / 2 - e / 2), -e - (Hc - e) / 2, L / 2, mat, { semArred: true }));
      for (let i = 0; i < 12; i++) Q.caixa(W * 0.025, 0.0006, L * 0.35, -W * 0.33 + i * W * 0.06, 0.0003, L * 0.4, K.plastico(0x15171a, 0.7));   /* respiros (furos estampados) */
    });
    return t;
  }
  function placaCI(P, K, w, d, x, y, z, n) {   /* placa de fenolite/FR-4 sobre 4 espaçadores, com CIs e capacitores soldados */
    const ver = K.plastico(0x1f6f3f, 0.55), h = 0.0016; P.caixa(w, h, d, x, y + h / 2, z, ver, { semArred: true });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.0025, 0.0025, y - 0.007, x + a * (w / 2 - 0.006), (y + 0.007) / 2, z + b * (d / 2 - 0.006), K.metal(0xc9a54a, 0.3), { seg: 6 }));
    for (let i = 0; i < (n || 4); i++) { const cx = x - w * 0.35 + (i % 4) * w * 0.22, cz = z - d * 0.25 + Math.floor(i / 4) * d * 0.4; P.caixa(0.014, 0.003, 0.008, cx, y + h + 0.0015, cz, K.plastico(0x141414, 0.5)); for (let j = 0; j < 4; j++) [-1, 1].forEach((sd) => P.caixa(0.0012, 0.0015, 0.002, cx - 0.005 + j * 0.0033, y + h + 0.0008, cz + sd * 0.005, K.metal(0xd6d9dc, 0.3))); }
    return y + h;
  }
  function eletrolitico(P, K, x, y, z, r, h) { P.cil(r, r, h, x, y + h / 2, z, K.plastico(0x1c3a8a, 0.4), { seg: 16 }); P.cil(r * 0.98, r * 0.98, 0.0008, x, y + h + 0.0004, z, K.metal(0xc9ced3, 0.3), { seg: 16 }); P.caixa(r * 0.35, h * 0.98, 0.0006, x, y + h / 2, z + r + 0.0001, K.plastico(0xdfe3e6, 0.5)); }
  function transformador(P, K, x, y, z, w, h, d) {   /* núcleo EI laminado + bobina com fita amarela, preso na base por 2 cantoneiras */
    P.caixa(w, h, d * 0.6, x, y + h / 2, z, K.metal(0x4c5458, 0.5)); P.caixa(w * 0.62, h * 0.7, d, x, y + h / 2, z, K.plastico(0xf2c200, 0.5));
    [-1, 1].forEach((sd) => P.caixa(w + 0.012, 0.0015, 0.012, x, y + 0.001, z + sd * d * 0.32, K.metal(0x9aa0a6, 0.35)));
  }
  function fio(P, K, pts, cor) { P.tubo(pts, 0.0011, K.plastico(cor, 0.45), { cabo: 1, curvo: true }); }

  /* ═══════════════════════ GERADOR DE FUNÇÕES ═══════════════════════ */
  const FAIXAS = [1, 10, 100, 1e3, 1e4, 1e5, 1e6];
  function cfgFG(o) { const c = Object.assign({ forma: 'seno', f: 1000, vpp: 4, off: 0, duty: 0.5 }, (o && o.fg357) || {}); c.f = cl(num(c.f, 1000), 0.2, 2e6); c.vpp = cl(num(c.vpp, 4), 0, 20); c.off = cl(num(c.off, 0), -10, 10); c.duty = cl(num(c.duty, 0.5), 0.05, 0.95); return c; }
  const faixaDe = (f) => { for (const F of FAIXAS) if (f <= F * 2) return F; return 1e6; };
  function displayFG(K, c, on) {
    const f = c.f, txt = !on ? '' : f >= 1e6 ? (f / 1e6).toFixed(3) : f >= 1e3 ? (f / 1e3).toFixed(f >= 1e5 ? 1 : f >= 1e4 ? 2 : 3) : f >= 100 ? f.toFixed(1) : f.toFixed(2), un = f >= 1e6 ? 'MHz' : f >= 1e3 ? 'kHz' : 'Hz';
    return K.textura('fg357d_' + txt + un + on, (g, w, h) => { g.fillStyle = '#2a0606'; g.fillRect(0, 0, w, h); if (!on) return; g.fillStyle = '#ff3b2f'; g.shadowColor = '#ff2a1a'; g.shadowBlur = 10; g.font = 'italic 700 ' + Math.round(h * 0.72) + 'px "Courier New", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(txt, w * 0.78, h * 0.55); g.shadowBlur = 0; g.font = '700 ' + Math.round(h * 0.2) + 'px Arial'; g.fillText(un, w * 0.97, h * 0.8); }, 256, 80, { emissive: on ? 0x401010 : 0x000000 });
  }
  function geradorFuncoes(P, c) {
    const { K, W, H, D, obj } = c, o = obj || {}, cf = cfgFG(o), on = ligado(o), creme = K.pintado(c.cor || 0xe9e3cf), azul = K.plastico(0x1c3f8a, 0.5), esp = 0.002, zf = D / 2;
    /* gabinete de chapa de 2 mm (tampa em "U" + base) e o painel da frente recuado com a moldura */
    gabinete(P, K, W, H, D, zf - 0.008, creme, creme, 0.004);   /* [363ª F] tampa em "U" que abre (era fixa e o interior, vazio) */
    { const yb = 0.0055, y1 = placaCI(P, K, W * 0.7, D * 0.55, -W * 0.08, yb + 0.012, -D * 0.05, 8); transformador(P, K, W * 0.36, yb + 0.001, -D * 0.3, 0.045, 0.038, 0.04);
      eletrolitico(P, K, W * 0.12, y1, -D * 0.2, 0.006, 0.02); eletrolitico(P, K, W * 0.18, y1, -D * 0.2, 0.006, 0.02);
      P.caixa(0.02, 0.025, 0.004, W * 0.05, y1 + 0.0125, D * 0.05, K.metal(0xb8bdc2, 0.35));   /* dissipador do amplificador de saída */
      fio(P, K, [[W * 0.36, yb + 0.03, -D * 0.27], [W * 0.3, yb + 0.03, -D * 0.12], [W * 0.2, y1 + 0.004, -D * 0.12]], 0xc62828);
      fio(P, K, [[-W * 0.0, y1 + 0.002, D * 0.2], [0.0, y1 + 0.01, zf - 0.03], [0.0, 0.024, zf - 0.012]], 0x111111); }
    const yP = 0.012, hP = H - 0.018; P.caixa(W - 0.008, hP, 0.004, 0, yP + hP / 2, zf - 0.006, K.plastico(0xf0ead7, 0.6));
    P.caixa(W - 0.016, 0.0015, 0.001, 0, yP + hP - 0.006, zf - 0.0035, azul); P.caixa(W - 0.016, 0.0015, 0.001, 0, yP + 0.006, zf - 0.0035, azul);
    P.plano(0.12, 0.01, -0.05, yP + hP - 0.012, zf - 0.0035, rot(K, 'fgnome', 'Frequentix   2 MHz FUNCTION GENERATOR   FG-401', '#1c3f8a', null, 0.55, 512, 40));
    /* mostrador de LED (frequência) e as teclas de faixa, as formas de onda e os botões giratórios */
    P.caixa(0.068, 0.022, 0.002, -W / 2 + 0.05, yP + hP * 0.62, zf - 0.003, K.plastico(0x220505, 0.3)); P.plano(0.064, 0.02, -W / 2 + 0.05, yP + hP * 0.62, zf - 0.0018, displayFG(K, cf, on));
    const fx0 = faixaDe(cf.f); knob(P, K, -W / 2 + 0.035, yP + hP * 0.24, zf - 0.004, 0.009, null, logFr(cf.f, fx0 / 10, fx0 * 2)); knob(P, K, -W / 2 + 0.065, yP + hP * 0.24, zf - 0.004, 0.009, null, cf.vpp / 20);   /* [363ª F] FREQ. (dentro da faixa) e AMPL. */
    const fx = faixaDe(cf.f); FAIXAS.forEach((F, i) => botao(P, K, -0.01 + i * 0.0105, yP + hP * 0.66, zf - 0.004, 0.007, 0.011, F === fx ? 0x8a8f96 : 0x232428));
    interruptor(P, K, -0.025, yP + hP * 0.66, zf - 0.004, 0.009, 0.012, 0xd62828, 'o gerador');
    FORMAS.slice(0, 3).forEach(([k], i) => botao(P, K, 0.083 + i * 0.012, yP + hP * 0.66, zf - 0.004, 0.009, 0.011, cf.forma === k ? 0x8a8f96 : 0xbfc3c8));
    [0.5 + cf.off / 20, cf.duty, 0.5, 0.5].forEach((fr, i) => knob(P, K, 0.0 + i * 0.026, yP + hP * 0.3, zf - 0.004, 0.0085, null, fr));   /* [363ª F] OFFSET, SIMETRIA (ciclo), ATENUAÇÃO, VARREDURA */
    bnc(P, K, 0.0, yP + 0.012, zf - 0.004); bnc(P, K, 0.03, yP + 0.012, zf - 0.004); borneBanana(P, K, 0.07, yP + 0.012, zf - 0.004, 0xc62828); borneBanana(P, K, 0.088, yP + 0.012, zf - 0.004, 0x111111);
    if (on) P.caixa(0.003, 0.003, 0.002, -0.025, yP + hP * 0.82, zf - 0.003, K.led(0xff2020));
    /* alça/apoio de arame dobrado embaixo da frente */
    P.tubo([[-W / 2 + 0.01, 0.005, zf - 0.05], [-W / 2 + 0.01, 0.004, zf + 0.025], [W / 2 - 0.01, 0.004, zf + 0.025], [W / 2 - 0.01, 0.005, zf - 0.05]], 0.0022, K.cromo());
    pezinhos(P, K, W, D, 0.004);
  }
  SAIDAS['gerador-funcoes-357'] = (o) => { const c = cfgFG(o); return [{ id: 'main', rot: 'Saída principal (BNC / bornes)', sinal: { forma: c.forma, f: c.f, A: c.vpp / 2, off: c.off, duty: c.duty } }, { id: 'ttl', rot: 'Saída TTL (0–5 V quadrada)', sinal: { forma: 'pulso', f: c.f, A: 2.5, off: 2.5, duty: c.duty } }]; };
  BORNES['gerador-funcoes-357'] = (o) => { const D = o.profundidade || 0.291; return [{ id: 'main', rot: 'BNC saída', local: [0, 0.024, D / 2 + 0.01] }, { id: 'ttl', rot: 'BNC TTL', local: [0.03, 0.024, D / 2 + 0.01] }, { id: 'v+', rot: 'Borne vermelho', local: [0.07, 0.024, D / 2 + 0.01] }, { id: 'v-', rot: 'Borne preto', local: [0.088, 0.024, D / 2 + 0.01] }]; };

  /* ═══════════════════════ OSCILOSCÓPIOS ═══════════════════════ */
  const VDIV = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
  const TDIV = [5e-9, 1e-8, 2.5e-8, 5e-8, 1e-7, 2.5e-7, 5e-7, 1e-6, 2.5e-6, 5e-6, 1e-5, 2.5e-5, 5e-5, 1e-4, 2.5e-4, 5e-4, 1e-3, 2.5e-3, 5e-3, 1e-2, 2.5e-2, 5e-2, 0.1, 0.25, 0.5, 1];
  function cfgOS(o) { return Object.assign({ v1: 1, v2: 1, td: 2.5e-4, nivel: 0, fonteTrig: 1, acopl1: 'dc', acopl2: 'dc', pos1: 0, pos2: 0, xy: false, ch1on: true, ch2on: true }, (o && o.os357) || {}); }
  /** desenha a tela do osciloscópio: s1/s2 = sinais (ou null), t = tempo (s), analog = traço verde do tubo */
  function telaOS(g, W, H, c, s1, s2, t, analog) {
    g.fillStyle = analog ? '#041208' : '#05070b'; g.fillRect(0, 0, W, H);
    const top = analog ? 0 : H * 0.07, bot = analog ? H : H * 0.86, Hh = bot - top, nx = 10, ny = 8;
    g.strokeStyle = analog ? 'rgba(120,200,140,.25)' : 'rgba(170,180,190,.28)'; g.lineWidth = 1;
    for (let i = 0; i <= nx; i++) { g.setLineDash(i === 5 ? [] : [2, 4]); g.beginPath(); g.moveTo(W * i / nx, top); g.lineTo(W * i / nx, bot); g.stroke(); }
    for (let j = 0; j <= ny; j++) { g.setLineDash(j === 4 ? [] : [2, 4]); g.beginPath(); g.moveTo(0, top + Hh * j / ny); g.lineTo(W, top + Hh * j / ny); g.stroke(); } g.setLineDash([]);
    const ac = (s, a) => (s && a === 'ac' ? Object.assign({}, s, { off: 0, dc: s.f ? s.dc : 0 }) : s), S1 = c.acopl1 === 'gnd' ? { dc: 0 } : ac(s1, c.acopl1), S2 = c.acopl2 === 'gnd' ? { dc: 0 } : ac(s2, c.acopl2);
    const janela = c.td * nx; let t0 = t - janela * 0.5;
    /* disparo: o 1º cruzamento SUBINDO do nível, no canal escolhido, dentro do último período — a imagem fica parada */
    const St = c.fonteTrig === 2 ? S2 : S1; let travado = false;
    if (St && St.f) { const T = 1 / St.f, base = Math.floor((t - janela) / T) * T, n = 200; for (let i = 0; i < n; i++) { const a = base + T * i / n, b = base + T * (i + 1) / n; if (valor(St, a) < c.nivel && valor(St, b) >= c.nivel) { t0 = a - janela / 2; travado = true; break; } } }
    else if (St) travado = true;
    const traco = (S, vd, pos, cor) => {
      if (!S) return; g.strokeStyle = cor; g.lineWidth = analog ? 1.6 : 1.4; if (analog) { g.shadowColor = cor; g.shadowBlur = 8; } g.beginPath(); const n = Math.min(1200, Math.round(W * 1.5));
      for (let i = 0; i <= n; i++) { const tt = t0 + janela * i / n, v = valor(S, tt) / vd + pos, y = top + Hh / 2 - v * Hh / ny; const yy = cl(y, top - 2, bot + 2); if (i) g.lineTo(W * i / n, yy); else g.moveTo(0, yy); }
      g.stroke(); g.shadowBlur = 0;
    };
    if (c.xy && S1 && S2) { g.strokeStyle = analog ? '#5dff8a' : '#f8e71c'; g.lineWidth = 1.4; g.beginPath(); const T = 1 / Math.min(S1.f || 1, S2.f || 1) * 4, n = 1500; for (let i = 0; i <= n; i++) { const tt = t + T * i / n, x = W / 2 + valor(S1, tt) / c.v1 * W / nx, y = top + Hh / 2 - valor(S2, tt) / c.v2 * Hh / ny; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    else { if (c.ch1on) traco(S1, c.v1, c.pos1, analog ? '#5dff8a' : '#f8e71c'); if (c.ch2on) traco(S2, c.v2, c.pos2, analog ? '#9dffc0' : '#3ec7ff'); }
    if (analog) return;
    /* leituras (como num osciloscópio digital) */
    g.font = '600 ' + Math.round(H * 0.045) + 'px Arial, sans-serif'; g.textBaseline = 'middle';
    g.fillStyle = travado ? '#4ade80' : '#f87171'; g.fillText(travado ? 'Trig\'d' : 'Auto', W * 0.01, H * 0.035); g.fillStyle = '#e5e7eb'; g.fillText('M ' + fmtSI(c.td, 's'), W * 0.38, H * 0.035); g.fillText((c.fonteTrig === 2 ? 'CH2' : 'CH1') + ' ↗ ' + fmtSI(c.nivel, 'V'), W * 0.66, H * 0.035);
    g.fillStyle = '#f8e71c'; g.fillText('CH1 ' + fmtSI(c.v1, 'V'), W * 0.01, H * 0.9); g.fillStyle = '#3ec7ff'; g.fillText('CH2 ' + fmtSI(c.v2, 'V'), W * 0.22, H * 0.9);
    const m1 = medidas(S1 === s1 ? s1 : S1); g.fillStyle = '#f8e71c'; g.fillText(s1 ? 'Freq ' + (m1.f ? fmtSI(m1.f, 'Hz', 3) : '?') + '  Vpp ' + fmtSI(m1.vpp, 'V') + '  RMS ' + fmtSI(m1.vrms, 'V') : 'CH1 sem sinal', W * 0.01, H * 0.96);
    if (s2) { const m2 = medidas(S2); g.fillStyle = '#3ec7ff'; g.fillText('CH2 ' + (m2.f ? fmtSI(m2.f, 'Hz', 3) : 'DC') + '  ' + fmtSI(m2.vpp || m2.vmed, 'V'), W * 0.58, H * 0.96); }
    g.fillStyle = '#f8e71c'; g.fillText('1▸', 1, cl(top + Hh / 2 - c.pos1 * Hh / ny, top + 6, bot - 6));
  }
  function autoset(o) {
    const c = cfgOS(o), s1 = sinalDa(o.liga1_357), s2 = sinalDa(o.liga2_357), escolhe = (L, alvo) => L.find((v) => v >= alvo) || L[L.length - 1];
    const vd = (s) => { const m = medidas(s); const amp = s && s.f ? m.vpp / 2 + Math.abs(s.off || 0) : Math.abs(s ? valor(s, 0) : 1); return escolhe(VDIV, Math.max(0.002, amp / 3)); };
    if (s1) c.v1 = vd(s1); if (s2) c.v2 = vd(s2); const f = (s1 && s1.f) || (s2 && s2.f); if (f) c.td = escolhe(TDIV, 2 / f / 10); c.nivel = s1 ? (s1.off || 0) : 0; return c;
  }
  function osciloscopioDigital(P, c) {
    const { K, W, H, D } = c, cinza = K.plastico(c.cor || 0xe3e5e2, 0.6), topo = K.plastico(0x4d8299, 0.55), zf = D / 2;
    gabinete(P, K, W, H, D, zf - 0.012, cinza, topo);   /* [363ª F] gabinete que abre (era um bloco maciço) */
    { const yb = 0.0075, y1 = placaCI(P, K, W * 0.55, D * 0.6, W * 0.12, yb + 0.01, -D * 0.08, 8), y2 = placaCI(P, K, W * 0.28, D * 0.5, -W * 0.3, yb + 0.01, -D * 0.12, 4);
      P.caixa(W * 0.37, W * 0.28, 0.008, -W / 2 + 0.018 + W * 0.185, 0.012 + H * 0.52, zf - 0.02, K.metal(0x8a9096, 0.45));   /* módulo do LCD (atrás da tela) */
      for (let i = 0; i < 2; i++) eletrolitico(P, K, -W * 0.38 + i * 0.016, y2, -D * 0.2, 0.005, 0.016);
      P.caixa(0.04, 0.04, 0.012, -W * 0.25, H * 0.5, -D / 2 + 0.0085, K.plastico(0x1a1a1a, 0.5)); P.cilDeitado(0.016, 0.002, 'z', -W * 0.25, H * 0.5, -D / 2 + 0.0155, K.plastico(0x333333, 0.5), { seg: 16 });   /* ventoinha no fundo */
      P.caixa(0.02, 0.0005, 0.05, W * 0.05, y1 + 0.004, D * 0.15, K.plastico(0x9aa0a6, 0.6), { rz: 0.4 });   /* cabo flat até o LCD */
      fio(P, K, [[-W * 0.3, y2 + 0.002, -D * 0.3], [-W * 0.3, H * 0.3, -D * 0.43], [W * 0.3, H * 0.35, -D / 2 + 0.003]], 0x222222); }
    P.caixa(W, H * 0.98, 0.012, 0, H * 0.49 + 0.006, zf - 0.006, cinza, { r: 0.004 });
    const sw = W * 0.37, sh = sw * 0.75, sx = -W / 2 + 0.018 + sw / 2, sy = 0.012 + H * 0.52;
    P.caixa(sw + 0.012, sh + 0.012, 0.003, sx, sy, zf + 0.0005, K.plastico(0x6b7278, 0.5)); P.add(new c.T.PlaneGeometry(sw, sh), K.tela(0x05070b), sx, sy, zf + 0.0022, { solta: true, parte: 'tela357' });
    for (let i = 0; i < 5; i++) botao(P, K, sx + sw / 2 + 0.013, sy + sh / 2 - 0.008 - i * sh / 5.2, zf, 0.01, 0.008, 0xd5d8da);
    P.plano(0.06, 0.009, sx - sw * 0.25, sy + sh / 2 + 0.012, zf + 0.001, rot(K, 'osnome', 'Oscitron  OS-62', '#1d4e89', null, 0.7, 256, 40)); P.plano(0.05, 0.008, sx + sw * 0.3, sy + sh / 2 + 0.012, zf + 0.001, rot(K, 'osesp', '60 MHz · 1 GS/s', '#1d4e89', null, 0.6, 256, 40));
    const x0 = sx + sw / 2 + 0.032;   /* área de controles */
    for (let i = 0; i < 6; i++) botao(P, K, x0 + 0.004 + i * 0.016, H * 0.86, zf, 0.012, 0.007, 0xd5d8da);
    const oc = cfgOS(c.obj || {}), iV = (v) => VDIV.indexOf(v) / (VDIV.length - 1), iT = TDIV.indexOf(oc.td) / (TDIV.length - 1);   /* [363ª F] cada botão mostra o ajuste atual */
    knob(P, K, x0 + 0.01, H * 0.62, zf, 0.008, 0xe9ebec, 0.5 + oc.pos1 / 8); knob(P, K, x0 + 0.04, H * 0.62, zf, 0.008, 0xe9ebec, 0.5 + oc.pos2 / 8);
    botao(P, K, x0 + 0.005, H * 0.47, zf, 0.012, 0.008, 0xf5d000); botao(P, K, x0 + 0.025, H * 0.47, zf, 0.012, 0.008, 0xe87aa8); botao(P, K, x0 + 0.045, H * 0.47, zf, 0.012, 0.008, 0x2d9cdb);
    knob(P, K, x0 + 0.01, H * 0.3, zf, 0.011, 0xe9ebec, iV(oc.v1)); knob(P, K, x0 + 0.04, H * 0.3, zf, 0.011, 0xe9ebec, iV(oc.v2)); knob(P, K, x0 + 0.075, H * 0.62, zf, 0.008, 0xe9ebec, 0.5); knob(P, K, x0 + 0.075, H * 0.3, zf, 0.012, 0xe9ebec, iT); knob(P, K, x0 + 0.105, H * 0.62, zf, 0.009, 0xe9ebec, 0.5 + oc.nivel / 20);
    bnc(P, K, x0 + 0.01, 0.022, zf); bnc(P, K, x0 + 0.045, 0.022, zf); bnc(P, K, x0 + 0.105, 0.022, zf);
    P.caixa(0.012, 0.005, 0.002, sx + sw * 0.35, 0.024, zf + 0.001, K.plastico(0x111111, 0.4));   /* USB */
    interruptor(P, K, -W / 2 + 0.03, 0.022, zf, 0.012, 0.007, 0x9aa0a6, 'o osciloscópio');
    [-1, 1].forEach((s) => P.caixa(0.03, 0.016, 0.04, s * (W / 2 - 0.05), 0.008, zf - 0.03, K.plastico(0xc9ccce, 0.5)));   /* pés da frente */
  }
  function osciloscopioAnalogico(P, c) {
    const { K, W, H, D } = c, corpo = K.pintado(c.cor || 0x8e979c), frente = K.plastico(0xd9dcd6, 0.5), zf = D / 2;
    gabinete(P, K, W, H, D, zf - 0.01, corpo, corpo, 0.007); P.caixa(W, H, 0.01, 0, H / 2, zf - 0.005, frente);   /* [363ª F] gabinete que abre (era um bloco maciço) */
    { const sw0 = W * 0.34, sh0 = sw0 * 0.8, sx0 = -W / 2 + 0.02 + sw0 / 2, sy0 = H * 0.55, yb = 0.0085;
      /* tubo de raios catódicos: tela retangular → cone de vidro → pescoço com o canhão, bobina/placas defletoras e soquete atrás */
      P.torno([[sh0 * 0.62, 0], [sh0 * 0.6, 0.01], [sh0 * 0.4, 0.05], [0.016, D * 0.42], [0.012, D * 0.45], [0.012, D * 0.78], [0.014, D * 0.8], [0.014, D * 0.84]], sx0, sy0, zf - 0.011, K.vidro(0x2f3a33, 0.75), { rx: -Math.PI / 2, seg: 20 });
      P.cilDeitado(0.02, 0.05, 'z', sx0, sy0, zf - 0.011 - D * 0.5, K.plastico(0x8a3b12, 0.5), { seg: 16 });   /* blindagem/placas de deflexão */
      P.caixa(0.03, sy0 - yb, 0.006, sx0, (sy0 + yb) / 2, zf - 0.011 - D * 0.62, K.metal(0x9aa0a6, 0.35));   /* suporte do pescoço, preso na base */
      const y1 = placaCI(P, K, W * 0.4, D * 0.7, W * 0.22, yb + 0.012, -D * 0.05, 8); transformador(P, K, -W * 0.25, yb, -D * 0.32, 0.06, 0.05, 0.05);
      P.caixa(0.03, 0.035, 0.03, W * 0.2, y1 + 0.0175, -D * 0.3, K.plastico(0x2a2a2a, 0.4));   /* transformador de alta tensão (≈ 2 kV do tubo) */
      eletrolitico(P, K, W * 0.32, y1, -D * 0.1, 0.008, 0.025); eletrolitico(P, K, W * 0.38, y1, -D * 0.1, 0.008, 0.025);
      fio(P, K, [[W * 0.2, y1 + 0.03, -D * 0.3], [0, sy0 + 0.04, -D * 0.2], [sx0, sy0 + 0.02, zf - 0.03]], 0xc62828);
      fio(P, K, [[sx0, sy0, zf - 0.011 - D * 0.84], [sx0 + 0.04, yb + 0.02, -D * 0.4], [W * 0.1, y1 + 0.003, -D * 0.38]], 0x444444); }
    const sw = W * 0.34, sh = sw * 0.8, sx = -W / 2 + 0.02 + sw / 2, sy = H * 0.55;
    P.caixa(sw + 0.02, sh + 0.02, 0.012, sx, sy, zf + 0.004, K.plastico(0x1a1b1d, 0.5), { r: 0.008 }); P.add(new c.T.PlaneGeometry(sw, sh), K.tela(0x041208), sx, sy, zf + 0.0105, { solta: true, parte: 'tela357' });
    P.plano(0.06, 0.009, sx, sy - sh / 2 - 0.016, zf + 0.001, rot(K, 'osanome', 'Kenvoltec  CS-20', '#222', null, 0.7, 256, 40));
    const oc = cfgOS(c.obj || {}), iV = (v) => VDIV.indexOf(v) / (VDIV.length - 1), iT = TDIV.indexOf(oc.td) / (TDIV.length - 1);   /* [363ª F] cada botão mostra o ajuste atual */
    const x0 = sx + sw / 2 + 0.03; [[0, 0.75, iV(oc.v1)], [0.035, 0.75, iV(oc.v2)], [0.07, 0.75, iT], [0, 0.42, 0.5 + oc.pos1 / 8], [0.035, 0.42, 0.5 + oc.pos2 / 8], [0.07, 0.42, 0.5 + oc.nivel / 20], [0.105, 0.6, 0.5]].forEach(([dx, fy, fr]) => knob(P, K, x0 + dx, H * fy, zf, 0.011, 0x2b2c2e, fr));
    bnc(P, K, x0, H * 0.15, zf); bnc(P, K, x0 + 0.05, H * 0.15, zf); interruptor(P, K, sx - sw / 2 + 0.01, H * 0.12, zf, 0.014, 0.01, 0x9aa0a6, 'o osciloscópio');
    /* [363ª F] a alça lateral virou o cabo de força saindo da tomada do fundo e deitado na mesa (antes era um arco solto ao lado do gabinete) */
    P.tubo([[W * 0.3, 0.007 + (H - 0.007) * 0.35, -D / 2 - 0.006], [W * 0.3, 0.02, -D / 2 - 0.05], [W * 0.1, 0.004, -D / 2 - 0.12], [-W * 0.3, 0.004, -D / 2 - 0.16]], 0.0035, K.plastico(0x222222, 0.5), { cabo: 1 });
    pezinhos(P, K, W, D, 0.006);
  }
  BORNES['osciloscopio-357'] = (o) => { const W = o.largura || 0.326, D = o.profundidade || 0.124, x0 = -W / 2 + 0.018 + W * 0.37 + 0.032; return o.modelo === 'analogico' ? [{ id: 'ch1', rot: 'CH1', local: [-0.31 / 2 + 0.02 + 0.31 * 0.34 + 0.03, 0.021, (o.profundidade || 0.38) / 2 + 0.01] }, { id: 'ch2', rot: 'CH2', local: [-0.31 / 2 + 0.02 + 0.31 * 0.34 + 0.08, 0.021, (o.profundidade || 0.38) / 2 + 0.01] }] : [{ id: 'ch1', rot: 'CH1', local: [x0 + 0.01, 0.022, D / 2 + 0.01] }, { id: 'ch2', rot: 'CH2', local: [x0 + 0.045, 0.022, D / 2 + 0.01] }]; };
  /* tela ao vivo no 3D */
  const TELAS = new Set();
  function depoisTela(g, ctx) {
    const T = (ctx && ctx.T) || window.THREE; let m = null; g.traverse((x) => { if (!m && x.isMesh && x.userData && x.userData.parte === 'tela357') m = x; }); if (!m || !T) return;
    const obj = ctx && ctx.obj; const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    m.material = new T.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.semAssar = true;
    const rec = { g, m, cv, cx: cv.getContext('2d'), tx, obj, analog: obj && (obj.modelo === 'analogico' || obj.tipo === 'multimetro-357'), tipo: obj && obj.tipo, ult: 0 }; TELAS.add(rec); gancho();
    desenharTela(rec, performance.now() / 1000);
  }
  function desenharTela(r, t) {
    const o = objPorId(r.obj && r.obj.id) || r.obj, g = r.cx, W = r.cv.width, H = r.cv.height;
    if (!ligado(o)) { g.fillStyle = r.tipo === 'multimetro-357' ? '#7f8a74' : '#050505'; g.fillRect(0, 0, W, H); r.tx.needsUpdate = true; return; }
    if (r.tipo === 'multimetro-357') telaMultimetro(g, W, H, o); else telaOS(g, W, H, cfgOS(o), sinalDa(o.liga1_357), sinalDa(o.liga2_357), t, r.analog);
    r.tx.needsUpdate = true;
  }
  let _gancho = false;
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (_gancho) return; if (!E || !E.porQuadro) { setTimeout(gancho, 500); return; } _gancho = true;
    E.porQuadro.push(() => {
      if (!TELAS.size && !AGULHAS.size) return; const t = performance.now() / 1000, C = window.View3D && View3D._camera;
      TELAS.forEach((r) => { let p = r.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { TELAS.delete(r); return; } if (t - r.ult < 1 / 12) return; if (C && r.obj && Math.hypot(C.x - r.obj.x, C.z - r.obj.y) > 8) return; r.ult = t; desenharTela(r, t); });
      AGULHAS.forEach((r) => { let p = r.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { AGULHAS.delete(r); return; } const o = objPorId(r.obj.id) || r.obj, alvo = leituraMedidor(o).frac; r.k += (alvo - r.k) * 0.12; r.ag.rotation.z = r.a0 - r.k * r.arco; });
    });
  }

  /* ═══════════════════════ MULTÍMETRO, MEDIDOR DE DEMONSTRAÇÃO, FONTE ═══════════════════════ */
  const FUNCS_MM = [['vdc', 'V ⎓ (tensão contínua)'], ['vac', 'V ~ (tensão alternada, RMS)'], ['hz', 'Hz (frequência)']];
  function leituraMultimetro(o) { const s = sinalDa(o.liga1_357), fn = (o && o.mm357) || 'vdc'; if (!s) return { txt: '0.000', un: fn === 'hz' ? 'Hz' : 'V' }; const m = medidas(s); const v = fn === 'vdc' ? m.vmed : fn === 'vac' ? Math.sqrt(Math.max(0, m.vrms * m.vrms - m.vmed * m.vmed)) : m.f; const a = Math.abs(v); return { txt: (fn === 'hz' && a >= 1000 ? (v / 1000).toFixed(3) : a >= 100 ? v.toFixed(1) : a >= 10 ? v.toFixed(2) : v.toFixed(3)), un: fn === 'hz' ? (a >= 1000 ? 'kHz' : 'Hz') : fn === 'vac' ? 'V~' : 'V⎓' }; }
  function telaMultimetro(g, W, H, o) { g.fillStyle = '#a9b59a'; g.fillRect(0, 0, W, H); const L = leituraMultimetro(o); g.fillStyle = '#1b1f17'; g.font = '700 ' + Math.round(H * 0.5) + 'px "Courier New", monospace'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(L.txt, W * 0.8, H * 0.55); g.font = '700 ' + Math.round(H * 0.18) + 'px Arial'; g.fillText(L.un, W * 0.97, H * 0.78); g.textAlign = 'left'; g.font = '600 ' + Math.round(H * 0.12) + 'px Arial'; g.fillText('AUTO', W * 0.04, H * 0.16); }
  function multimetro(P, c) {
    const { K, W, H, D } = c, cap = K.plastico(c.cor || 0xf2c200, 0.6), corpo = K.plastico(0x2a2c30, 0.5), yT = H;
    P.caixa(W, H * 0.85, D, 0, H * 0.425, 0, cap, { r: 0.01 }); P.caixa(W * 0.86, H * 0.18, D * 0.92, 0, H * 0.91, 0, corpo, { r: 0.006 });   /* [378ª] o tampo ficava 3 mm abaixo dos botões e da tela */
    P.add(new c.T.PlaneGeometry(W * 0.68, D * 0.22), K.tela(0x7f8a74), 0, yT + 0.0005, -D * 0.26, { solta: true, parte: 'tela357', rx: -Math.PI / 2 });
    P.cil(W * 0.22, W * 0.22, 0.008, 0, yT + 0.004, D * 0.08, K.plastico(0x15161a, 0.5), { seg: 24 }); P.caixa(0.006, 0.004, W * 0.36, 0, yT + 0.009, D * 0.08, K.plastico(0xe5e7eb, 0.5));
    [[-0.022, 0xc62828], [0, 0x111111], [0.022, 0xc62828]].forEach(([dx, cor]) => { P.cil(0.005, 0.005, 0.006, dx, yT + 0.003, D * 0.38, K.plastico(cor, 0.4), { seg: 12 }); P.cil(0.002, 0.002, 0.0065, dx, yT + 0.0032, D * 0.38, K.plastico(0x050505, 0.6), { seg: 8 }); });
    P.sub(W * 0.3, yT + 0.004, -D * 0.05, { movel: { chave: 'liga', tipo: 'gaveta', curso: [0, -0.002, 0], legado: true, rotulos: ['ligar o multímetro', 'desligar o multímetro'] } }, (Q) => Q.caixa(0.012, 0.006, 0.01, 0, 0, 0, K.plastico(0x1d4ed8, 0.4)));
  }
  BORNES['multimetro-357'] = (o) => { const D = o.profundidade || 0.18, H = o.altura || 0.045; return [{ id: 'com', rot: 'COM', local: [0, H + 0.004, D * 0.38] }, { id: 'v', rot: 'VΩ', local: [-0.022, H + 0.004, D * 0.38] }]; };
  /* medidor de demonstração (galvanômetro de bobina móvel, escala grande) */
  const ESCALAS = [['v03', '0,3 V', 0.3], ['v1', '1 V', 1], ['v3', '3 V', 3], ['v10', '10 V', 10], ['v30', '30 V', 30], ['v100', '100 V', 100], ['v300', '300 V', 300]];
  function leituraMedidor(o) { const e = ESCALAS.find((x) => x[0] === ((o && o.esc357) || 'v10')) || ESCALAS[3], s = sinalDa(o && o.liga1_357); if (!s) return { v: 0, frac: 0, fim: e[2] }; const m = medidas(s); const v = (o.acdc357 === 'ac') ? m.vrms : m.vmed; return { v, frac: cl(v / e[2], -0.02, 1.08), fim: e[2] }; }
  const AGULHAS = new Set();
  function medidorDemo(P, c) {
    const { K, W, H, D, T } = c, corpo = K.pintado(c.cor || 0xa8b0b4), zf = D / 2;
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { r: 0.01 }); P.caixa(W * 0.9, H * 0.25, 0.004, 0, H * 0.18, zf + 0.001, K.pintado(0xc4cace));
    const dw = W * 0.88, dh = H * 0.56, dy = H * 0.62;
    P.plano(dw, dh, 0, dy, zf + 0.0015, K.textura('demo357esc', (g, w, h) => {
      g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 1.05, R = h * 0.85; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke();
      for (let i = 0; i <= 50; i++) { const a = -Math.PI * 0.78 + (Math.PI * 0.56) * i / 50, L = i % 5 ? 14 : 30; g.lineWidth = i % 5 ? 2 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L)); g.stroke(); if (!(i % 5)) { g.fillStyle = '#111'; g.font = '700 30px Arial'; g.textAlign = 'center'; g.fillText(String(i / 5), cx + Math.cos(a) * (R - 52), cy + Math.sin(a) * (R - 52)); } }
      g.strokeStyle = '#c62828'; g.beginPath(); g.arc(cx, cy, R - 75, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke(); for (let i = 0; i <= 3; i++) { const a = -Math.PI * 0.78 + Math.PI * 0.56 * i / 3; g.fillStyle = '#c62828'; g.font = '700 26px Arial'; g.fillText(String(i), cx + Math.cos(a) * (R - 105), cy + Math.sin(a) * (R - 105)); }
      g.fillStyle = '#444'; g.beginPath(); g.arc(w * 0.82, h * 0.8, h * 0.13, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 20px Arial'; g.fillText('60 mV', w * 0.82, h * 0.77); g.fillText('300 µA', w * 0.82, h * 0.86);
      g.fillStyle = '#555'; g.font = '600 18px Arial'; g.fillText('DIDAKTRON · medidor de demonstração', w * 0.3, h * 0.92);
    }, 512, 384));
    P.caixa(dw + 0.01, 0.006, 0.012, 0, dy + dh / 2 + 0.003, zf + 0.004, corpo); P.caixa(dw + 0.01, 0.006, 0.012, 0, dy - dh / 2 - 0.003, zf + 0.004, corpo);
    P.add(new T.PlaneGeometry(dw, dh), K.vidro(0xffffff, 0.08), 0, dy, zf + 0.009, { solta: true });
    /* ponteiro (agulha) que gira no eixo — parte 'agulha357' */
    const piv = [0, dy - dh / 2 - dh * 0.05 + 0.0, zf + 0.006];
    P.sub(piv[0], piv[1], piv[2], { parte: 'agulha357' }, (Q) => { Q.caixa(0.0025, dh * 0.95, 0.001, 0, dh * 0.475, 0, K.plastico(0x111111, 0.4)); Q.cilDeitado(0.008, 0.004, 'z', 0, 0, 0, K.plastico(0x222222, 0.4)); });
    borneBanana(P, K, -W * 0.25, H * 0.18, zf, 0xc62828); borneBanana(P, K, W * 0.25, H * 0.18, zf, 0x111111); knob(P, K, 0, H * 0.18, zf, 0.014, 0x2b2c2e);
  }
  function depoisAgulha(g, ctx) { let ag = null; g.traverse((x) => { if (!ag && x.userData && x.userData.parte === 'agulha357') ag = x; }); if (!ag) return; const arco = Math.PI * 0.56, a0 = Math.PI * 0.28; ag.rotation.z = a0; AGULHAS.add({ g, ag, obj: ctx && ctx.obj, k: 0, a0, arco }); gancho(); }
  BORNES['medidor-demo-357'] = (o) => { const W = o.largura || 0.3, H = o.altura || 0.3, D = o.profundidade || 0.14; return [{ id: '+', rot: '+', local: [-W * 0.25, H * 0.18, D / 2 + 0.01] }, { id: '-', rot: '−', local: [W * 0.25, H * 0.18, D / 2 + 0.01] }]; };
  /* fonte de alimentação didática: CC ajustável (0–30 V) e CA (2–12 V, 60 Hz) */
  function cfgFonte(o) { return Object.assign({ vcc: 12, vca: 6, ilim: 1 }, (o && o.fonte357) || {}); }
  /* [363ª F] "Os ponteiros (de tensão e corrente) devem ir de acordo também" — corrente puxada da saída CC por quem está ligado nela
     (placa didática, minimotores…: cada módulo registra em LabFisica357.CARGAS[tipo](obj, fonte) → ampères). Com a corrente acima do limite
     (botão CORRENTE), a fonte entra em "CC" (corrente constante): a tensão cai para V = Ilim × R e o LED vermelho acende. */
  const CARGAS = {};
  function cargaFonte(o) { const m = mapa(); let i = 0; ((m && m.objects) || []).forEach((x) => { const f = CARGAS[x.tipo]; if (f) try { i += Math.max(0, +f(x, o) || 0); } catch (e) { /* ignora */ } }); return i; }
  function estadoFonte(o) { const f = cfgFonte(o), on = ligado(o), v0 = on ? cl(num(f.vcc, 12), 0, 30) : 0, il = cl(num(f.ilim, 1), 0.05, 3); let i = on ? cargaFonte(o) : 0, v = v0, cc = false; if (i > il && i > 0) { v = v0 * il / i; i = il; cc = true; } return { v, i, il, cc, on, vca: on ? cl(num(f.vca, 6), 0, 12) : 0 }; }
  function mostradorFonte(K, u, fr, fim) { const k = Math.round(cl(fr, 0, 1.05) * 60); return K.textura('fonte363m' + u + k, (g, w, h) => { g.fillStyle = '#f4f4ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * 0.95, h * 0.7, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke(); g.font = '600 ' + Math.round(h * 0.1) + 'px Arial'; g.fillStyle = '#222'; g.textAlign = 'center'; for (let n = 0; n <= 10; n++) { const a = -Math.PI * 0.8 + Math.PI * 0.6 * n / 10, L = n % 5 ? 0.62 : 0.57; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * h * 0.7, h * 0.95 + Math.sin(a) * h * 0.7); g.lineTo(w / 2 + Math.cos(a) * h * L, h * 0.95 + Math.sin(a) * h * L); g.stroke(); if (!(n % 5)) g.fillText(String(fim * n / 10).replace('.', ','), w / 2 + Math.cos(a) * h * 0.82, h * 0.95 + Math.sin(a) * h * 0.82 + h * 0.04); } const a = -Math.PI * 0.8 + Math.PI * 0.6 * (k / 60); g.strokeStyle = '#c62828'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h * 0.95); g.lineTo(w / 2 + Math.cos(a) * h * 0.72, h * 0.95 + Math.sin(a) * h * 0.72); g.stroke(); g.fillStyle = '#111'; g.font = '700 ' + Math.round(h * 0.2) + 'px Arial'; g.fillText(u, w / 2, h * 0.6); }, 256, 192); }
  function fonte(P, c) {
    const { K, W, H, D, obj } = c, f = cfgFonte(obj), est = estadoFonte(obj || {}), corpo = K.pintado(c.cor || 0xeeeeea), zf = D / 2;
    /* [363ª F] gabinete de chapa com tampa que abre (antes: bloco maciço) e o painel da frente de alumínio */
    gabinete(P, K, W, H, D, zf - 0.004, corpo, corpo, 0.005); P.caixa(W, H - 0.005, 0.004, 0, (H + 0.005) / 2, zf - 0.002, K.plastico(0xdfe3e6, 0.6));
    /* mostradores (V até 30 V; A até 3 A) com o ponteiro no valor da saída */
    [[-W * 0.22, 'V', est.v / 30, 30], [W * 0.22, 'A', est.i / 3, 3]].forEach(([x, u, fr, fim]) => { P.caixa(W * 0.38, H * 0.38, 0.003, x, H * 0.66, zf + 0.0015, K.plastico(0x2a2b2e, 0.5)); P.plano(W * 0.36, H * 0.36, x, H * 0.66, zf + 0.0035, mostradorFonte(K, u, fr, fim)); });
    knob(P, K, -W * 0.3, H * 0.28, zf, 0.012, null, f.vcc / 30); knob(P, K, -W * 0.1, H * 0.28, zf, 0.012, null, (f.ilim - 0.05) / 2.95);   /* TENSÃO e CORRENTE (limite) */
    P.plano(W * 0.34, H * 0.05, -W * 0.2, H * 0.43, zf + 0.0005, rot(K, 'fontebt', 'TENSÃO     CORRENTE', '#333', null, 0.7, 256, 32));
    P.caixa(0.004, 0.004, 0.002, -W * 0.2, H * 0.17, zf + 0.001, est.cc ? K.led(0xff2020) : K.plastico(0x5a1010, 0.5));   /* LED "CC" (limitando corrente) */
    borneBanana(P, K, W * 0.1, H * 0.25, zf, 0xc62828); borneBanana(P, K, W * 0.2, H * 0.25, zf, 0x111111); borneBanana(P, K, W * 0.32, H * 0.25, zf, 0xf2c200); borneBanana(P, K, W * 0.42, H * 0.25, zf, 0xf2c200);
    P.plano(W * 0.4, H * 0.06, W * 0.26, H * 0.12, zf + 0.0005, rot(K, 'fontelab', 'CC 0–30 V      CA 2–12 V', '#333', null, 0.65, 256, 32));
    interruptor(P, K, -W * 0.4, H * 0.1, zf, 0.016, 0.01, 0xc62828, 'a fonte');
    if (est.on) P.caixa(0.004, 0.004, 0.002, -W * 0.4, H * 0.18, zf + 0.001, K.led(0x22ff44));
    /* por dentro: transformador (127/220 V → 2×15 V e taps de 2–12 V), ponte retificadora, 2 eletrolíticos de 4 700 µF, regulador no
       dissipador aletado, chave rotativa dos taps de CA, fusível e os fios até os bornes */
    const yb = 0.0065; transformador(P, K, -W * 0.22, yb, -D * 0.22, 0.075, 0.062, 0.065);
    const y1 = placaCI(P, K, W * 0.5, D * 0.42, W * 0.18, yb + 0.012, -D * 0.18, 2);
    P.caixa(0.012, 0.006, 0.012, W * 0.05, y1 + 0.003, -D * 0.28, K.plastico(0x111111, 0.4));   /* ponte retificadora */
    eletrolitico(P, K, W * 0.14, y1, -D * 0.3, 0.009, 0.035); eletrolitico(P, K, W * 0.24, y1, -D * 0.3, 0.009, 0.035);
    for (let i = 0; i < 6; i++) P.caixa(0.0015, 0.03, 0.035, W * 0.3 + i * 0.006, y1 + 0.015, -D * 0.08, K.metal(0xb8bdc2, 0.35));   /* dissipador aletado */
    P.caixa(0.01, 0.015, 0.0045, W * 0.33, y1 + 0.0075, -D * 0.08 + 0.02, K.plastico(0x111111, 0.4));   /* regulador (TO-220) */
    fio(P, K, [[-W * 0.22, yb + 0.06, -D * 0.2], [-W * 0.05, yb + 0.05, -D * 0.25], [W * 0.05, y1 + 0.006, -D * 0.28]], 0xf2c200);
    fio(P, K, [[W * 0.3, y1 + 0.003, -D * 0.02], [W * 0.2, H * 0.25, zf - 0.03], [W * 0.1, H * 0.25, zf - 0.004]], 0xc62828);
    fio(P, K, [[W * 0.26, y1 + 0.003, 0], [W * 0.22, H * 0.2, zf - 0.03], [W * 0.2, H * 0.25, zf - 0.004]], 0x111111);
    fio(P, K, [[-W * 0.18, yb + 0.06, -D * 0.2], [W * 0.0, H * 0.4, zf - 0.04], [W * 0.32, H * 0.25, zf - 0.004]], 0xf2c200);
    pezinhos(P, K, W, D, 0.005);
  }
  SAIDAS['fonte-lab-357'] = (o) => { const f = cfgFonte(o), e = estadoFonte(o); return [{ id: 'cc', rot: 'Saída CC (bornes vermelho/preto) ' + f.vcc + ' V', sinal: { dc: e.cc ? e.v : cl(num(f.vcc, 12), 0, 30) } }, { id: 'ca', rot: 'Saída CA (bornes amarelos) ' + f.vca + ' V~ 60 Hz', sinal: { forma: 'seno', f: 60, A: cl(num(f.vca, 6), 0, 12) * Math.SQRT2, off: 0 } }]; };
  BORNES['fonte-lab-357'] = (o) => { const W = o.largura || 0.25, H = o.altura || 0.12, D = o.profundidade || 0.22; return [{ id: 'cc+', rot: 'CC +', local: [W * 0.1, H * 0.25, D / 2 + 0.01] }, { id: 'cc-', rot: 'CC −', local: [W * 0.2, H * 0.25, D / 2 + 0.01] }, { id: 'ca1', rot: 'CA', local: [W * 0.32, H * 0.25, D / 2 + 0.01] }, { id: 'ca2', rot: 'CA', local: [W * 0.42, H * 0.25, D / 2 + 0.01] }]; };

  /* ═══════════════════════ CABOS DE LABORATÓRIO ═══════════════════════ */
  const PONTAS = [['banana', 'Banana 4 mm'], ['jacare', 'Jacaré (garra)'], ['bnc', 'BNC (coaxial)']];
  /* [378ª] CAUSA dos pinos voando: a ponta deitada era um cilindro com { rx: 90°, ry: ang } — na ordem XYZ do three.js o ry entra PRIMEIRO, em volta do
     próprio eixo do cilindro, e não muda a direção: a capa e o pino ficavam sempre apontados para z, soltos ao lado do cabo. Agora a capa e o pino
     são postos no eixo do fim do cabo, em qualquer direção (deitada, em pé ou inclinada). */
  function ponta(P, K, tipo, cor, p, dir) {
    const T = K.T, u = new T.Vector3(dir[0], dir[1] || 0, dir[2]); if (u.lengthSq() < 1e-12) u.set(1, 0, 0); u.normalize();
    const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u), 'XYZ'), o = { rx: e.x, ry: e.y, rz: e.z }, lat = new T.Vector3(1, 0, 0).applyEuler(e), m = K.plastico(cor, 0.4), met = K.metal(0xc9ced3, 0.25);
    const at = (d, s) => [p[0] + u.x * d + lat.x * (s || 0), p[1] + u.y * d + lat.y * (s || 0), p[2] + u.z * d + lat.z * (s || 0)];
    if (tipo === 'jacare') { const a = at(0.0175); P.caixa(0.012, 0.035, 0.012, a[0], a[1], a[2], m, o); [0.003, -0.003].forEach((s) => { const b = at(0.047, s); P.caixa(0.004, 0.028, 0.008, b[0], b[1], b[2], met, o); }); return; }
    if (tipo === 'bnc') { const a = at(0.015); P.add(new T.CylinderGeometry(0.007, 0.006, 0.03, 12), m, a[0], a[1], a[2], o); const b = at(0.035); P.add(new T.CylinderGeometry(0.0065, 0.0065, 0.012, 6), met, b[0], b[1], b[2], o); return; }
    const a = at(0.017); P.add(new T.CylinderGeometry(0.0055, 0.0045, 0.034, 12), m, a[0], a[1], a[2], o); const b = at(0.0425); P.add(new T.CylinderGeometry(0.002, 0.002, 0.019, 8), met, b[0], b[1], b[2], o);
  }
  /** [378ª] caminho do cabo (coordenadas do objeto): { pts, dA, dB, ta, tb, r }. Separado do desenho para os orbs do Modo Edição acharem as pontas
   *  e o cabo na mira (js/cabos-orbes-378.js). */
  function caminhoCabo(o, W, D) {
    const md = o.modelo || 'banana_banana', [ta, tb] = md.split('_'), L = cl(num(o.comp357, 1), 0.25, 3), r = ta === 'bnc' || tb === 'bnc' ? 0.0028 : 0.0018;
    /* [363ª F] pedido: "os bornes (pino e revestimento) devem ficar alinhados com os cabos. Atualmente, os cabos, pinos e revestimentos dos
       bornes ficam voando, sem estar unidos. Talvez uma sistemática de esqueleto simples ou curvas de bézier possa resolver isso."
       Causa: a ponta (capa + pino) era desenhada a partir do fim do cabo na direção CONTRÁRIA ao borne (o "para fora" da curva) — o pino ficava
       4 a 9 cm na frente do borne, no ar; e o cabo terminava 4 cm à frente do painel. Agora cada ponta é um "osso" rígido alinhado com a normal
       do painel: o pino entra 9 mm no borne, a capa fica encostada nele e o cabo sai da capa por uma curva de Bézier cúbica (tangente na
       direção da ponta nas duas extremidades), com a barriga do comprimento que sobra e sem passar abaixo do tampo da mesa. */
    const A = o.a357 && objPorId(o.a357.obj), B = o.b357 && objPorId(o.b357.obj), compr = { banana: 0.042, jacare: 0.05, bnc: 0.033 };
    let pts, dA = null, dB = null;
    const ponto = (X, bo, tipo) => { const w = mundo(X, bo.local), wn = bo.cima ? [w[0], w[1] + 1, w[2]] : mundo(X, [bo.local[0], bo.local[1], bo.local[2] + 1]),   /* bo.cima: borne de cima (placa didática) — o pino entra de cima para baixo */ n = [wn[0] - w[0], wn[1] - w[1], wn[2] - w[2]], L = compr[tipo] || 0.042, e = [w[0] + n[0] * L, w[1] + n[1] * L, w[2] + n[2] * L];
      const pl = paraLocal(o, e), p0 = paraLocal(o, w); const nl = [pl[0] - p0[0], pl[1] - p0[1], pl[2] - p0[2]], m = Math.hypot(nl[0], nl[1], nl[2]) || 1; return { p: pl, n: [nl[0] / m, nl[1] / m, nl[2] / m] }; };
    if (A && B) {
      const ba = bornesDe(A).find((x) => x.id === o.a357.borne) || bornesDe(A)[0], bb = bornesDe(B).find((x) => x.id === o.b357.borne) || bornesDe(B)[0];
      if (ba && bb) { const a = ponto(A, ba, ta), b = ponto(B, bb, tb), d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), k = Math.max(0.05, Math.min(0.25, d * 0.35)), queda = Math.max(0.02, (L - d) * 0.3);
        const c1 = [a.p[0] + a.n[0] * k, a.p[1] + a.n[1] * k, a.p[2] + a.n[2] * k], c2 = [b.p[0] + b.n[0] * k, b.p[1] + b.n[1] * k, b.p[2] + b.n[2] * k], N = 24; pts = [];
        for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, s = Math.sin(Math.PI * u) * Math.sin(Math.PI * u);
          pts.push([b0 * a.p[0] + b1 * c1[0] + b2 * c2[0] + b3 * b.p[0], Math.max(r + 0.0005, b0 * a.p[1] + b1 * c1[1] + b2 * c2[1] + b3 * b.p[1] - s * queda), b0 * a.p[2] + b1 * c1[2] + b2 * c2[2] + b3 * b.p[2]]); }
        pts[0] = a.p.slice(); pts[N] = b.p.slice(); dA = [-a.n[0], -a.n[1], -a.n[2]]; dB = [-b.n[0], -b.n[1], -b.n[2]]; }
    }
    if (!pts) { /* solto na mesa: um "S" deitado com o comprimento do cabo; as pontas deitadas, apoiadas no tampo (capa de Ø 11 mm) */ pts = []; const n = 18, Wd = Math.max(0.1, W - 0.12), amp = Math.min(D * 0.4, L * 0.12); for (let i = 0; i <= n; i++) { const u = i / n; pts.push([-Wd / 2 + Wd * u, 0.0056, Math.sin(u * Math.PI * 2) * amp]); } }
    return { pts, dA, dB, ta, tb, r };
  }
  /** [378ª] pontos do cabo ligado nos dois bornes, no mundo (sem a altura do andar): [[x, y, z]…]; null se estiver solto */
  function rotaCabo(o) { if (!o || !(o.a357 && o.b357)) return null; const q = caminhoCabo(o, 0.6, 0.2); return q.dA ? q.pts.map((p) => mundo(o, p)) : null; }
  function cabo(P, c) {
    const { K, W, D, obj } = c, o = obj || {}, cor = c.cor || 0xc62828, { pts, dA, dB, ta, tb, r } = caminhoCabo(o, W, D);
    const m = K.plastico(ta === 'bnc' && tb === 'bnc' ? 0x111111 : cor, 0.45);
    P.tubo(pts, r, m, { cabo: 1, curvo: true });
    const n = pts.length - 1, d0 = dA || [pts[0][0] - pts[1][0], 0, pts[0][2] - pts[1][2]], d1 = dB || [pts[n][0] - pts[n - 1][0], 0, pts[n][2] - pts[n - 1][2]];
    const K2 = Object.assign({}, K, { T: c.T }); ponta(P, K2, ta, cor, pts[0], d0); ponta(P, K2, tb, tb === 'bnc' ? 0x111111 : cor, pts[n], d1);
  }

  /* ═══════════════════════ painéis ═══════════════════════ */
  const sec = (t, h) => '<div class="map-panel-section lf357"><div class="map-panel-section-title">' + t + '</div>' + h + '</div>';
  const campo = (rot, html) => '<label class="map-panel-field"><span>' + rot + '</span>' + html + '</label>';
  const btEstudo = (tipo) => '<button type="button" class="btn secondary sm" data-lf-estudo="' + tipo + '" style="width:100%;margin-top:6px">🔬 Modo estudo</button>';
  const sel = (k, ops, v) => '<select data-lf="' + k + '">' + ops.map(([a, b]) => '<option value="' + esc(a) + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select>';
  const inum = (k, v, a, b, st) => '<input type="number" data-lf="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + (st || 'any') + '">';
  function painelLF(o) {
    if (o.tipo === 'gerador-funcoes-357') { const c = cfgFG(o); return sec('〰️ Gerador de funções', campo('Forma de onda', sel('fg.forma', FORMAS, c.forma)) + campo('Frequência (Hz)', inum('fg.f', c.f, 0.2, 2e6)) + campo('Amplitude (Vpp)', inum('fg.vpp', c.vpp, 0, 20, 0.1)) + campo('Offset CC (V)', inum('fg.off', c.off, -10, 10, 0.1)) + campo('Ciclo de trabalho (%)', inum('fg.duty', Math.round(c.duty * 100), 5, 95, 1)) + '<div style="font-size:11.5px;opacity:.75">Faixa: ' + fmtSI(faixaDe(c.f), 'Hz') + ' (a tecla acesa no 3D). E ou 2 cliques no botão vermelho liga/desliga.</div>' + btEstudo('gerador-funcoes-357')); }
    if (o.tipo === 'osciloscopio-357') { const c = cfgOS(o); const vs = VDIV.map((v) => [v, fmtSI(v, 'V') + '/div']), ts = TDIV.map((v) => [v, fmtSI(v, 's') + '/div']);
      return sec('📈 Osciloscópio', campo('CH1 ligado em', '<select data-lf="liga1">' + opcoesFontes(ligaStr(o.liga1_357)) + '</select>') + campo('CH2 ligado em', '<select data-lf="liga2">' + opcoesFontes(ligaStr(o.liga2_357)) + '</select>') + campo('CH1 V/div', sel('os.v1', vs, c.v1)) + campo('CH2 V/div', sel('os.v2', vs, c.v2)) + campo('Tempo/div', sel('os.td', ts, c.td))
        + campo('Disparo (nível, V)', inum('os.nivel', c.nivel, -50, 50, 0.1)) + campo('Disparo pelo', sel('os.fonteTrig', [[1, 'CH1'], [2, 'CH2']], c.fonteTrig)) + campo('Acoplamento CH1', sel('os.acopl1', [['dc', 'CC'], ['ac', 'CA'], ['gnd', 'GND']], c.acopl1)) + campo('Modo', sel('os.xy', [['', 'Y × tempo'], ['1', 'XY (Lissajous)']], c.xy ? '1' : ''))
        + '<button type="button" class="btn secondary sm" data-lf-auto="1" style="width:100%;margin-top:4px">⚡ AUTOSET</button>' + btEstudo('osciloscopio-357')); }
    if (o.tipo === 'multimetro-357') return sec('🔢 Multímetro', campo('Pontas ligadas em', '<select data-lf="liga1">' + opcoesFontes(ligaStr(o.liga1_357)) + '</select>') + campo('Função', sel('mm', FUNCS_MM, o.mm357 || 'vdc')) + btEstudo('medidor-demo-357'));
    if (o.tipo === 'medidor-demo-357') return sec('🎯 Medidor de demonstração', campo('Ligado em', '<select data-lf="liga1">' + opcoesFontes(ligaStr(o.liga1_357)) + '</select>') + campo('Escala (fim)', sel('esc', ESCALAS.map((e) => [e[0], e[1]]), o.esc357 || 'v10')) + campo('Medir', sel('acdc', [['dc', 'CC (média)'], ['ac', 'CA (RMS)']], o.acdc357 || 'dc')) + btEstudo('medidor-demo-357'));
    if (o.tipo === 'fonte-lab-357') { const f = cfgFonte(o); return sec('🔋 Fonte de alimentação', campo('Saída CC (V)', inum('fonte.vcc', f.vcc, 0, 30, 0.1)) + campo('Saída CA (V RMS, 60 Hz)', sel('fonte.vca', [2, 4, 6, 8, 10, 12].map((v) => [v, v + ' V']), f.vca)) + btEstudo('fonte-lab-357')); }
    if (o.tipo === 'cabo-lab-357') { const opB = (k, l) => { const m = mapa(), L = [['', '— solto na mesa —']]; ((m && m.objects) || []).forEach((x) => bornesDe(x).forEach((b) => L.push([x.id + '|' + b.id, (x.nome || x.tipo) + ' › ' + b.rot]))); return '<select data-lf="' + k + '">' + L.map(([v, r]) => '<option value="' + esc(v) + '"' + (v === (l ? l.obj + '|' + l.borne : '') ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>'; };
      return sec('🔌 Cabo de laboratório', campo('Comprimento (m)', inum('comp', num(o.comp357, 1), 0.25, 3, 0.05)) + campo('Ponta A em', opB('a', o.a357)) + campo('Ponta B em', opB('b', o.b357)) + '<div style="font-size:11.5px;opacity:.75">Ligado nos 2 bornes, o cabo vai de um ao outro (refeito ao mudar os campos). O tipo das pontas é o Modelo.</div>' + btEstudo('cabo-lab-357')); }
    return '';
  }
  function ligarLF(panel, obj, ctx, salvar) {
    const reabre = () => setTimeout(() => { try { const vivo = ((ctx._map && ctx._map.objects) || []).find((x) => x.id === obj.id) || obj, st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); } catch (e) { /* ignora */ } }, 30);
    panel.querySelectorAll('.lf357 [data-lf]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.lf, v = el.value;
      if (k.indexOf('.') > 0) { const [grp, campo2] = k.split('.'), chave = grp + '357', cur = Object.assign({}, obj[chave] || {}); let val = num(v, v); if (campo2 === 'duty') val = cl(num(v, 50), 5, 95) / 100; if (campo2 === 'xy') val = v === '1'; if (grp === 'fg' && campo2 === 'forma' || campo2 === 'acopl1') val = v; cur[campo2] = val; salvar({ [chave]: cur }); return; }
      if (k === 'liga1' || k === 'liga2') { salvar({ [k + '_357']: strLiga(v) }); return; }
      if (k === 'a' || k === 'b') { const l = strLiga(v); salvar({ [k + '357']: l ? { obj: l.obj, borne: l.saida } : undefined }); return; }
      if (k === 'comp') { salvar({ comp357: num(v, 1) }); return; }
      salvar({ [k + '357']: v });
    }));
    const au = panel.querySelector('[data-lf-auto]'); if (au) au.addEventListener('click', () => { salvar({ os357: autoset(obj) }); reabre(); });
    const es = panel.querySelector('[data-lf-estudo]'); if (es) es.addEventListener('click', () => { const E = window.LabEstudos357; if (E && E[es.dataset.lfEstudo]) E[es.dataset.lfEstudo](obj); });
  }

  /* ═══════════════════════ registro ═══════════════════════ */
  function registrar() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['gerador-funcoes-357']) return true;
    const base = { painelExtra: painelLF, wireExtra: ligarLF, cat: 'fisica' };
    R.reg('gerador-funcoes-357', Object.assign({ rotulo: 'Gerador de funções (seno, quadrada, triangular, rampa, pulso — 0,2 Hz a 2 MHz)', icone: '〰️', modelos: {
      fg401: { rotulo: 'Gerador de funções Frequentix FG-401 — 26,1 × 8,6 × 29,1 cm, chapa de 2 mm (marca fictícia)', w: 0.261, d: 0.291, h: 0.086, build: geradorFuncoes, cor: 0xe9e3cf } } }, base));
    R.reg('osciloscopio-357', Object.assign({ rotulo: 'Osciloscópio (digital ou analógico) — tela funcionando com os sinais ligados', icone: '📈', padrao: 'digital', modelos: {
      digital: { rotulo: 'Osciloscópio digital Oscitron OS-62 — 2 canais, 60 MHz, 1 GS/s — 32,6 × 15,8 × 12,4 cm (marca fictícia)', w: 0.326, d: 0.124, h: 0.158, build: osciloscopioDigital, cor: 0xe3e5e2, depois: depoisTela },
      analogico: { rotulo: 'Osciloscópio analógico Kenvoltec CS-20 — tubo de raios catódicos, 2 canais, 20 MHz — 31 × 14 × 38 cm (marca fictícia)', w: 0.31, d: 0.38, h: 0.14, build: osciloscopioAnalogico, cor: 0x8e979c, depois: depoisTela } } }, base));
    R.reg('multimetro-357', Object.assign({ rotulo: 'Multímetro digital (V CC, V CA, Hz) com capa', icone: '🔢', mao: true, modelos: {
      portatil: { rotulo: 'Multímetro digital portátil com capa amarela — 9 × 18 × 4,5 cm', w: 0.09, d: 0.18, h: 0.045, build: multimetro, cor: 0xf2c200, depois: depoisTela } } }, base));
    R.reg('medidor-demo-357', Object.assign({ rotulo: 'Medidor de demonstração gigante (galvanômetro de bobina móvel, escalas trocáveis)', icone: '🎯', modelos: {
      grande: { rotulo: 'Medidor de demonstração Didaktron — escala de 0 a 10 e de 0 a 3, galvanômetro de 60 mV / 300 µA — 30 × 30 × 14 cm (marca fictícia)', w: 0.3, d: 0.14, h: 0.3, build: medidorDemo, cor: 0xa8b0b4, depois: depoisAgulha } } }, base));
    R.reg('fonte-lab-357', Object.assign({ rotulo: 'Fonte de alimentação didática (CC 0–30 V e CA 2–12 V)', icone: '🔋', modelos: {
      didatica: { rotulo: 'Fonte de alimentação didática — 2 medidores, CC ajustável e CA em degraus — 25 × 12 × 22 cm', w: 0.25, d: 0.22, h: 0.12, build: fonte, cor: 0xeeeeea } } }, base));
    R.reg('cabo-lab-357', Object.assign({ rotulo: 'Cabo de laboratório com bornes (banana, jacaré, BNC)', icone: '🔌', mao: true, padrao: 'banana_banana', semProto353: true /* [358ª] a forma depende de onde estão os bornes: sem o protótipo compartilhado (que reaproveitaria a catenária antiga) */, modelos: {
      banana_banana: { rotulo: 'Cabo banana–banana 4 mm', w: 0.6, d: 0.2, h: 0.01, build: cabo, cor: 0xc62828 },
      banana_jacare: { rotulo: 'Cabo banana–jacaré', w: 0.6, d: 0.2, h: 0.01, build: cabo, cor: 0x111111 },
      jacare_jacare: { rotulo: 'Cabo jacaré–jacaré', w: 0.5, d: 0.2, h: 0.01, build: cabo, cor: 0x15803d },
      bnc_banana: { rotulo: 'Cabo BNC–banana (ponta de prova do osciloscópio)', w: 0.7, d: 0.2, h: 0.012, build: cabo, cor: 0xc62828 },
      bnc_bnc: { rotulo: 'Cabo coaxial BNC–BNC', w: 0.7, d: 0.2, h: 0.012, build: cabo, cor: 0x111111 } } }, base));
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  /* [358ª] "Resolva quanto a limitação do cabo." (357ª: o cabo ligado entre dois bornes não acompanhava o objeto movido até a cena ser refeita)
   * — a cada 0,25 s, com o Ver em 3D aberto, cada cabo ligado compara a posição/giro/altura dos dois objetos das pontas (e a dele) com a da
   * última montagem; mudou (arrastou no 3D, mexeu no 2D, Δ com as setas, painel) → só esse cabo é refeito (rebuildObjectIncremental), e a
   * catenária volta a sair de um borne e chegar no outro. */
  const _sigCabo = new Map();
  const sigObj = (x) => x ? [x.x, x.y, x.elevacao, x.angulo, x.piso, x.largura, x.profundidade, x.altura, x.pe357 ? 1 : 0].map((v) => (v == null ? '' : Math.round(+v * 1000))).join(',') : '-';
  setInterval(() => {
    const V = window.View3D, E = V && V._engine, M = V && V._map; if (!E || !M || !V._container || !V._container.isConnected || !E.rebuildObjectIncremental) return;
    const D = window.Desempenho, cabos = D && D.doTipo ? D.doTipo(M, 'cabo-lab-357') : (M.objects || []); if (!cabos.length) return;   /* [379ª] sem cabo de laboratório no mapa, nada a comparar (montava um índice do mapa inteiro 4 vezes por segundo) */
    const porId = new Map((M.objects || []).map((x) => [x.id, x]));
    cabos.forEach((o) => {
      if (o.tipo !== 'cabo-lab-357' || !(o.a357 || o.b357)) { _sigCabo.delete(o.id); return; }
      const sg = [sigObj(o), o.a357 ? o.a357.obj + ':' + o.a357.borne + ':' + sigObj(porId.get(o.a357.obj)) : '', o.b357 ? o.b357.obj + ':' + o.b357.borne + ':' + sigObj(porId.get(o.b357.obj)) : '', o.comp357 || ''].join('|');
      const ant = _sigCabo.get(o.id); _sigCabo.set(o.id, sg); if (ant == null || ant === sg) return;
      try { const oe = ((E.mapData && E.mapData.objects) || []).find((x) => x.id === o.id) || o; E.rebuildObjectIncremental(oe); } catch (e) { /* ignora */ }
    });
  }, 250);
  window.LabFisica357 = { rotaCabo, registrar, FORMAS, forma, valor, medidas, SAIDAS, BORNES, saidasDe, bornesDe, sinalDa, ligado, cfgFG, cfgOS, telaOS, autoset, VDIV, TDIV, leituraMultimetro, leituraMedidor, ESCALAS, cfgFonte, estadoFonte, cargaFonte, CARGAS, knob, gabinete, placaCI, eletrolitico, transformador, fio, borneBanana, bnc, rot, mundo, paraLocal, TELAS, AGULHAS, fmtSI };
})();
