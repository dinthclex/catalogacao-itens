/* =====================================================================================================================
 * js/objetos/od-instalacoes-predio.js — [253ª] INSTALAÇÕES DO PRÉDIO: DG de telefonia, placa de ligação (cantoneira) e caixa de hidrante.
 *
 * Pedidos (fotos em DG_foto-69, placadeligação_foto-44, caixadehidrante_foto-28):
 *   'dg-telefonia'   "DG (Distribuidor Geral de telefonia predial) — medidas: 46,5cm x 46,5cm. Podendo mudar o tamanho dele, esta é apenas uma
 *                    medida padrão de início. Deve ser modelada toda a caixa. Pesquise sobre este tipo de caixa em sistemas de telefonia
 *                    prediais, buscando por medidas, formatos e modelos para implementar."
 *                    → caixa de embutir com moldura (46,5 × 46,5 cm = caixa nº 3 Telebrás, 40 × 40 × 12 cm, + aba de 3,25 cm), porta com 2
 *                      venezianas e fecho (como na foto), fundo de madeira, bastidor com blocos de engate de 10 pares (BLI / M10), cabo de
 *                      entrada, leque de fios até os blocos e jumpers. Modelos: nº 3, nº 4, nº 5 de embutir; 40 e 60 de sobrepor.
 *   'placa-ligacao'  "largura: 40,3cm. Lados do 'L': 6,4cm. Espessura: 0,8cm. Serve para unir viga e pilar, por exemplo. Tem parafusos. Tanto
 *                    os buracos quanto os parafusos devem ser modelados." → cantoneira de aço em L com FUROS DE VERDADE (holes no Shape) e
 *                      parafusos sextavados com arruela e porca. Largura = Largura do objeto; aba vertical = Altura; aba horizontal = Profundidade.
 *   'caixa-hidrante' "medidas: 60cm de largura, 80cm de altura e 1,5cm de profundidade. A moldura tem 4cm (fazendo parte das medidas). O símbolo
 *                    de mangueira em cima, na foto, tem 20cm x 20cm x 2,5mm. Deve ser opcional." → abrigo de embutir: moldura chanfrada de
 *                      4 cm, porta com visor de vidro "INCÊNDIO / QUEBRE O VIDRO", caixa de 17 cm dentro da parede com registro angular,
 *                      mangueira aduchada, esguicho e chave storz; placa fotoluminescente 20 × 20 cm × 2,5 mm (opcional). Modelos da
 *                      pesquisa: embutir 90 × 60, sobrepor 90 × 60 × 17 e 75 × 45 × 17 (com ventilação na porta).
 *
 * PESQUISA (fontes no relatório da rodada):
 *   - Caixas padrão Telebrás (aço, pintura eletrostática, porta, fundo de madeira opcional): 20×20×12, 30×30×12, 40×40×12, 50×50×12, 60×60×12,
 *     80×80×12, 100×100×12, 120×120×12, 150×150×15, 200×200×15 cm; SINAPI: quadro de distribuição para telefone nº 2 (20×20×12), nº 3
 *     (40×40×12), nº 4 (60×60×12), nº 5 (80×80×12), de embutir, com porta com dobradiça e trinco.
 *   - Bloco de engate rápido M10 / BLI de 10 pares: ≈ 100 × 30 × 30 mm, montado em bastidor (trilhos) sobre o fundo de madeira.
 *   - Abrigo para mangueira (SINAPI 10521/10885/20962/20963): 75 × 45 × 17 e 90 × 60 × 17 cm, de embutir ou de sobrepor, chapa de aço com
 *     pintura vermelha, porta com ventilação e visor com a inscrição "INCÊNDIO", suporte interno para a mangueira. Placa E8 (NBR 13434,
 *     "mangueira de incêndio") fotoluminescente de 20 × 20 cm.
 * ESTIMADO pelas fotos/pesquisa: aba da moldura do DG (3,25 cm), venezianas e fecho do DG, bastidor/fiação, posição dos blocos; furos da
 *   placa de ligação Ø 18 mm para parafuso M16 (cabeça 24 mm, arruela Ø 30 × 3 mm), 2 furos na aba vertical e 2 na horizontal; caixa do
 *   hidrante de 17 cm (SINAPI) atrás da porta, posição do visor (45 % × 33 % da porta) e da placa (10 cm acima), conteúdo do abrigo.
 * INSTALAÇÃO EMBUTIDA: a face da parede fica na face de TRÁS da profundidade do objeto (encoste o objeto na parede, como os outros objetos
 *   de parede). A caixa fica dentro da parede; com a porta aberta, uma "janela de profundidade" (malha invisível que só limpa a profundidade
 *   no vão) deixa ver o interior através da parede.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cm = (v) => +(v * 100).toFixed(2);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ─────────────────────────── auxiliares de geometria ─────────────────────────── */
  /** Retângulo (Shape ou Path) de cantos arredondados centrado em (cx, cy). */
  function ret(T, w, h, r, cx, cy, path) {
    const s = path ? new T.Path() : new T.Shape(), x = (cx || 0) - w / 2, y = (cy || 0) - h / 2; r = Math.max(0, Math.min(r || 0, w / 2 - 1e-4, h / 2 - 1e-4));
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); if (r) s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); if (r) s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); if (r) s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); if (r) s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  /** Caixa de chapa aberta na frente: fundo + 4 laterais. zFundo = face de trás; prof = profundidade; e = chapa. */
  function caixaChapa(P, w, h, prof, cx, cy, zFundo, e, mat, opc) {
    P.caixa(w, h, e, cx, cy, zFundo + e / 2, mat, opc);
    [-1, 1].forEach((s) => { P.caixa(e, h, prof - e, cx + s * (w / 2 - e / 2), cy, zFundo + e + (prof - e) / 2, mat, opc); P.caixa(w - 2 * e, e, prof - e, cx, cy + s * (h / 2 - e / 2), zFundo + e + (prof - e) / 2, mat, opc); });
  }
  /** Moldura (anel) extrudada de wo×ho com vão wi×hi; chanfro = aba inclinada (bevelOffset negativo: a borda da frente fica recuada). */
  function moldura(P, T, wo, ho, wi, hi, cx, cy, z0, esp, mat, chanfro, opc) {
    const s = ret(T, wo, ho, 0.002, 0, 0); s.holes.push(ret(T, wi, hi, 0.001, 0, 0, true));
    /* com chanfro, o bisel de trás (de z0 − bt a z0) fica dentro da parede: a parte visível vai de z0 (face da parede) a z0 + esp */
    const ch = chanfro || 0, bt = ch * 0.5, g = new T.ExtrudeGeometry(s, ch > 0 ? { depth: Math.max(0.0005, esp - bt), bevelEnabled: true, bevelThickness: bt, bevelSize: ch, bevelOffset: -ch, bevelSegments: 1, curveSegments: 4 } : { depth: esp, bevelEnabled: false, curveSegments: 4 });
    P.add(g, mat, cx, cy, z0, opc);
  }
  /** [253ª] "Janela de profundidade" da caixa EMBUTIDA: com a porta aberta, uma malha invisível no vão grava a profundidade máxima (só ali),
   *  depois o interior é desenhado — assim a caixa aparece através da parede (que não é recortada). Ordem: parede (0) → janela (11) →
   *  interior (12) → moldura e porta (13). Porta fechada: a janela não faz nada. LIMITE: um objeto parado bem na frente do vão aberto pode
   *  ser coberto pelo interior. */
  const VS_JANELA = 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS_JANELA = 'void main() { gl_FragDepth = 1.0; gl_FragColor = vec4(0.0); }';
  function janelaEmbutida(g, c, w, h, cx, cy, zw) {
    if (c.wf) return; const T = c.T; let porta = null;
    g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (mv && mv.chave === 'porta') porta = x; });
    g.traverse((x) => { if (x.userData && x.userData.parte === 'interior') x.traverse((m) => { if (m.isMesh) { m.renderOrder = 12; m.userData.semAssar = true; } }); });   /* [377ª] CAUSA do interior sumido (a porta abria e aparecia a parede): o assar juntava estas malhas às do mapa e elas perdiam a ordem de desenho, que é o que as faz aparecer dentro da parede */
    g.traverse((m) => { if (m.isMesh && !m.renderOrder) m.renderOrder = 13; });
    const mat = new T.ShaderMaterial({ vertexShader: VS_JANELA, fragmentShader: FS_JANELA, colorWrite: false, depthWrite: false, depthTest: true, depthFunc: T.AlwaysDepth });
    const er = new T.Mesh(new T.PlaneGeometry(w, h), mat); er.position.set(cx, cy, zw + 0.0005); er.renderOrder = 11; er.raycast = () => {}; er.castShadow = false; er.receiveShadow = false;
    er.onBeforeRender = () => { const mv = porta && porta.userData.odMovel; mat.depthWrite = !!(mv && mv.k > 0.02); };
    er.userData.janelaProfundidade = true; er.userData.vao377 = { w, h, porta }; (window.VaosEmbutidos377 = window.VaosEmbutidos377 || new Set()).add(er); g.add(er); return er;   /* [377ª] a mira do E usa este vão para alcançar o que está dentro da parede */
  }

  /* ══════════════════════════════════════ DG — DISTRIBUIDOR GERAL ══════════════════════════════════════ */
  const DG_CORES = { grafite: { rot: 'Grafite', c: 0x3b3f46 }, bege: { rot: 'Bege RAL 7032 (padrão Telebrás)', c: 0xc8c1a5 }, cinza: { rot: 'Cinza claro RAL 7035', c: 0xc9cdd0 }, branco: { rot: 'Branco', c: 0xeceeee } };
  const PARES = [0x2f6fd8, 0xf08a24, 0x2e9d3a, 0x7b4a24, 0x9aa0a6];   /* código de cores dos pares (azul, laranja, verde, marrom, cinza) */
  const dgCfg = (obj, m) => Object.assign({ blocos: m.blocos || 4, fios: true, jumpers: true, venezianas: true, cor: 'grafite', prof: m.prof || 0.12, aba: m.aba || 0.0325 }, (obj && obj.dg) || {});
  const ABA_DG = 0.0325;   /* (46,5 − 40) / 2: aba da moldura em volta da caixa nº 3 */
  /** [377ª] medidas de dentro do DG e posição de cada bloco: usadas pela peça 3D, pelas ligações (dg-ligacoes-377.js) e pelo painel */
  function layoutDG(W, H, D, s, m) {
    const e = 0.0015, sob = !!m.sobrepor, zw = -D / 2, cy = H / 2, aba = sob ? 0 : cl(num(s.aba, ABA_DG), 0.01, Math.min(W, H) / 4), bw = W - 2 * aba, bh = H - 2 * aba, prof = sob ? D - 0.017 : cl(num(s.prof, 0.12), 0.05, 0.3);
    const zFundo = sob ? zw : zw - prof, iw = bw - 2 * e, ih = bh - 2 * e, zm = zFundo + e + 0.0005, wm = iw - 0.016, hm = ih - 0.016, zb = zm + 0.015, passo = 0.034, porLinha = Math.max(1, Math.floor((wm - 0.07) / passo)), linhasMax = Math.max(1, Math.floor((hm - 0.08) / 0.14)), n = cl(Math.round(num(s.blocos, 4)), 0, porLinha * linhasMax), linhas = Math.max(1, Math.ceil(n / porLinha)), folga = cl(hm - 0.08 - linhas * 0.14, 0, 0.04), topo = cy + hm / 2 - 0.075 - folga, blocos = [];   /* folga: as fileiras descem um pouco quando sobra caixa, para a capa dos cabos aparecer antes do leque */
    for (let li = 0; li < linhas; li++) { const nl = Math.min(porLinha, n - li * porLinha); if (nl <= 0) break; const y = topo - li * 0.14, x0 = 0.02 - ((nl - 1) * passo) / 2; for (let k = 0; k < nl; k++) blocos.push({ x: x0 + k * passo, y, linha: li }); }
    return { W, H, D, e, sob, zw, cy, aba, bw, bh, prof, zFundo, iw, ih, zm, wm, hm, zb, passo, porLinha, linhasMax, n, linhas, folga, topo, blocos, zFace: zb + 0.018 + 0.0125 };
  }
  function construirDG(P, c, m) {
    const { K, W, H, D, obj, T } = c, s = dgCfg(obj, m), sob = !!m.sobrepor, e = 0.0015;
    const chapa = K.pintado(c.cor || (DG_CORES[s.cor] || DG_CORES.grafite).c), interiorM = K.pintado(0xb9bdc2), galv = K.metal(0xb7bcc2, 0.4), madeira = K.madeira(0xc29a6a, 'mdf');
    const zw = -D / 2, cy = H / 2, aba = sob ? 0 : cl(num(s.aba, ABA_DG), 0.01, Math.min(W, H) / 4);
    const bw = W - 2 * aba, bh = H - 2 * aba, prof = sob ? D - 0.017 : cl(num(s.prof, 0.12), 0.05, 0.3);
    const zFundo = sob ? zw : zw - prof, zFrente = zFundo + prof, iw = bw - 2 * e, ih = bh - 2 * e;
    /* caixa de chapa (aberta na frente) — na embutida fica dentro da parede */
    P.sub(0, 0, 0, { parte: 'interior' }, (Q) => {
      caixaChapa(Q, bw, bh, sob ? prof : prof - 0.001, 0, cy, zFundo, e, sob ? chapa : interiorM, sob ? { tinta: true } : undefined);   /* [253ª] embutida: a borda da caixa fica 1 mm atrás da face da parede (antes coplanar: z-fighting) */
      /* furos de passagem (knock-outs) em cima e embaixo: anéis escuros na chapa */
      [[-iw / 2 + 0.05, 1], [iw / 2 - 0.06, -1]].forEach(([x, sy]) => Q.cil(0.0125, 0.0125, e + 0.002, x, cy + sy * (bh / 2 - e / 2), zFundo + prof * 0.5, K.plastico(0x1d1f22), { seg: 16 }));
      /* fundo de madeira (compensado/MDF 15 mm) */
      const L = layoutDG(W, H, D, s, m), { zm, wm, hm, zb, passo, porLinha, n, linhas, topo, blocos } = L;
      Q.caixa(wm, hm, 0.015, 0, cy, zm + 0.0075, madeira);
      /* bastidor(es) + blocos de engate de 10 pares (≈ 30 × 100 × 24 mm) */
      const blocoM = K.plastico(0xd3d5d8, 0.5), fenda = K.plastico(0x2a2c30, 0.6), etiqueta = K.plastico(0xf5f5f0, 0.7), latao = K.metal(0xc8a75a, 0.35);
      for (let li = 0; li < linhas; li++) {
        const nl = Math.min(porLinha, n - li * porLinha); if (nl <= 0) break;
        const y = topo - li * 0.14, x0 = 0.02 - ((nl - 1) * passo) / 2, comp = (nl - 1) * passo + 0.05;
        [-1, 1].forEach((sy) => { Q.caixa(comp, 0.012, 0.006, x0 + (nl - 1) * passo / 2, y + sy * 0.044, zb + 0.003, galv); [-1, 1].forEach((sx) => Q.cil(0.0035, 0.0035, 0.003, x0 + (nl - 1) * passo / 2 + sx * (comp / 2 - 0.008), y + sy * 0.044, zb + 0.0075, galv, { rx: Math.PI / 2, seg: 10 })); });   /* trilhos + parafusos */
        for (let k = 0; k < nl; k++) {
          const x = x0 + k * passo, zc = zb + 0.006 + 0.012;
          Q.caixa(0.03, 0.1, 0.024, x, y, zc, blocoM, { r: 0.0015 });
          for (let p = 0; p < 10; p++) [-1, 1].forEach((sx) => Q.caixa(0.008, 0.0011, 0.002, x + sx * 0.0072, y + 0.038 - p * 0.0076, zc + 0.0115, fenda));   /* 10 pares = 20 fendas de engate */
          Q.caixa(0.024, 0.007, 0.0012, x, y + 0.045, zc + 0.0118, etiqueta);   /* a escrita (B1, B2… e o nome dado no painel) vem de dg-ligacoes-377.js */
          [-1, 1].forEach((sy) => Q.cil(0.0018, 0.0018, 0.002, x, y + sy * 0.0465, zc + 0.012, latao, { rx: Math.PI / 2, seg: 8 }));   /* parafusos de fixação no trilho */
        }
      }
      /* cabo de entrada (CI, Ø 14 mm) pelo furo de cima, descendo pela esquerda até o leque; cabos de saída pelo furo de baixo */
      const reais = window.DG377 && DG377.temLigacao(obj); if (window.DG377) DG377.desenhar(Q, c, obj, L);   /* [377ª] "Liga-se no painel, então, a ligação é feita no 3D": com ligações de verdade, só elas aparecem (os fios de enfeite saem) */
      if (s.fios && blocos.length && !reais) {
        const xe = -iw / 2 + 0.05, ze = zb + 0.02, yTopo = cy + bh / 2 + (sob ? 0.06 : -e), y1 = blocos[0].y + 0.06, cinzaCabo = K.plastico(0x8f9499, 0.6);
        Q.tubo([[xe, yTopo, ze], [xe, y1, ze]], 0.007, cinzaCabo, { cabo: 1, seg: 12 });
        Q.cil(0.0075, 0.0075, 0.012, xe, y1 - 0.006, ze, K.plastico(0x1d1f22), { seg: 12 });   /* fim da capa (fita) */
        blocos.forEach((b, i) => {
          const cor = K.plastico(PARES[i % 5], 0.5), cor2 = K.plastico(i % 2 ? 0xf2f2f2 : 0xc81e1e, 0.5);
          /* [253ª] cada fio sai de um ponto próprio da ponta do cabo e desce num "trilho" próprio (antes os fios dos blocos da mesma fileira
             saíam do mesmo ponto e coincidiam no 1º trecho: z-fighting azul/laranja/verde) */
          const ox = ((i % 4) - 1.5) * 0.0024, oz = ((Math.floor(i / 4) % 3) - 1) * 0.0022;
          [0.03, -0.01].forEach((dy, j) => Q.tubo([[xe + ox + 0.0011 * j, y1 - 0.012, ze + oz], [xe + 0.01 + ox * 1.6 + 0.0021 * j, b.y + dy + 0.02, ze + 0.004 + oz], [b.x - 0.017, b.y + dy, zb + 0.026], [b.x - 0.004, b.y + dy, zb + 0.0295]], 0.0009, j ? cor2 : cor, { cabo: 1, curvo: true, seg: 5 }));
        });
        const xs = iw / 2 - 0.06, yBase = cy - bh / 2 + (sob ? -0.06 : e);
        if (s.jumpers) blocos.forEach((b, i) => {   /* jumpers (fio FDG vermelho/branco) da direita dos blocos até o cabo de saída */
          const yF = cy - ih / 2 + 0.06 + (i % 3) * 0.004;
          const ojx = ((i % 5) - 2) * 0.0017;   /* [253ª] ponta própria por bloco e por fio (antes vermelho e branco chegavam no mesmo ponto) */
          [0, 1].forEach((j) => Q.tubo([[b.x + 0.004, b.y - 0.02 + j * 0.006, zb + 0.0295], [b.x + 0.018, b.y - 0.03, zb + 0.034 + j * 0.002], [xs - 0.01 + ojx, yF + 0.04, zb + 0.03 + j * 0.0016], [xs + ojx, yF, zb + 0.022 + j * 0.0016]], 0.0007, K.plastico(j ? 0xf2f2f2 : 0xc81e1e, 0.5), { cabo: 1, curvo: true, seg: 5 }));
        });
        [0, 1].forEach((j) => Q.tubo([[xs - 0.008 + j * 0.016, cy - ih / 2 + 0.07, zb + 0.022], [xs - 0.008 + j * 0.016, yBase, zb + 0.022]], 0.0045, cinzaCabo, { cabo: 1, seg: 10 }));
      }
    });
    /* moldura (embutida): aba de chapa em volta da caixa, rente à parede */
    if (!sob) moldura(P, T, W, H, bw, bh, 0, cy, zw, 0.005, chapa, 0.0012, { tinta: true });
    /* porta articulada à direita (dobradiças escondidas), venezianas e fecho à esquerda — como na foto */
    const dw = sob ? W - 0.002 : bw - 0.008, dh = sob ? H - 0.002 : bh - 0.008, dt = 0.016, zFp = sob ? zw + D : zw + 0.012;
    const xH = dw / 2 + (sob ? 0.0005 : 0.003);
    P.sub(xH, cy, zFp, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: 1.95 } }, (Q) => {
      const xc = -xH;   /* centro da porta no sistema da dobradiça */
      Q.caixa(dw, dh, dt, xc, 0, -dt / 2, chapa, { tinta: true, r: 0.002 });
      if (s.venezianas) [0.3, -0.3].forEach((fy) => [0, 1].forEach((k) => { const y = fy * dh + (k ? -0.009 : 0.009), x = xc + dw * 0.04;
        Q.cilDeitado(0.0032, Math.min(0.085, dw * 0.2), 'x', x, y, 0, chapa, { seg: 10, tinta: true });   /* capuz da veneziana estampada */
        Q.caixa(Math.min(0.08, dw * 0.19), 0.0016, 0.0016, x, y - 0.0031, 0.0003, K.plastico(0x0e0f11)); }));   /* fenda escura embaixo do capuz */
      Q.cil(0.0075, 0.0075, 0.008, xc - dw / 2 + 0.045, 0, 0.004, K.metal(0x8e939a, 0.4), { rx: Math.PI / 2, seg: 18 });   /* fecho (tambor) */
      Q.caixa(0.0012, 0.0065, 0.0012, xc - dw / 2 + 0.045, 0, 0.0084, K.plastico(0x1d1f22));
      [-1, 1].forEach((sy) => Q.cil(0.004, 0.004, 0.035, 0.0005, sy * (dh / 2 - 0.05), -dt / 2, K.metal(0x5d6168, 0.4), { seg: 10 }));   /* dobradiças */
      if (sob) Q.add(new T.PlaneGeometry(0.06, 0.03), K.textura('dg_etq', (g, w, h) => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('DG', w / 2, 46); }, 128, 64), xc, dh / 2 - 0.05, 0.0012);   /* etiqueta "DG" */
    });
  }
  function depoisDG(g, c) {
    g.traverse((x) => { if (x.userData && x.userData.parte === 'interior') x.traverse((m) => { if (m.isMesh) m.userData.semLod372 = true; }); });   /* [377ª] CAUSA das fendas dos blocos que sumiam com o DG aberto: com o orçamento de triângulos apertado, o LOD trocava estas peças de milímetros pela versão aproximada mesmo de perto */
    const s = dgCfg(c.obj, c.m); if (c.m.sobrepor) return;
    const aba = cl(num(s.aba, ABA_DG), 0.01, Math.min(c.W, c.H) / 4);
    const er = janelaEmbutida(g, c, c.W - 2 * aba - 0.003, c.H - 2 * aba - 0.003, 0, c.H / 2, -c.D / 2);
    /* [377ª] com a porta fechada o interior não aparece: não é desenhado (blocos e fios somam milhares de triângulos) */
    if (er) { const V = er.userData.vao377, dentro = []; g.traverse((x) => { if (x.userData && x.userData.parte === 'interior') dentro.push(x); }); const f0 = er.onBeforeRender; er.onBeforeRender = () => { f0(); const mv = V.porta && V.porta.userData.odMovel, on = !mv || mv.k > 0.001 || !!(mv.obj && mv.obj.abertos && mv.obj.abertos.porta); dentro.forEach((x) => { x.visible = on; }); }; }
  }
  const DG_MODELOS = {
    embutir_n3: { rotulo: 'DG de embutir 46,5 × 46,5 cm — caixa nº 3 Telebrás (40 × 40 × 12 cm), porta com venezianas', info: 'Moldura de 46,5 cm (aba de 3,25 cm); fundo de madeira com blocos de 10 pares', w: 0.465, d: 0.015, h: 0.465, y0: 1.25, blocos: 4 },
    embutir_n4: { rotulo: 'DG de embutir — caixa nº 4 (60 × 60 × 12 cm)', info: 'Até 2 fileiras de blocos', w: 0.665, d: 0.015, h: 0.665, y0: 1.1, blocos: 10 },
    embutir_n5: { rotulo: 'DG de embutir — caixa nº 5 (80 × 80 × 12 cm)', info: 'Até 4 fileiras de blocos', w: 0.865, d: 0.015, h: 0.865, y0: 0.9, blocos: 18 },
    sobrepor_40: { rotulo: 'DG de sobrepor 40 × 40 × 12 cm', info: 'Caixa inteira na face da parede; cabos entram e saem por cima e por baixo', w: 0.4, d: 0.12, h: 0.4, y0: 1.3, blocos: 4, sobrepor: true },
    sobrepor_60: { rotulo: 'DG de sobrepor 60 × 60 × 12 cm', w: 0.6, d: 0.12, h: 0.6, y0: 1.15, blocos: 10, sobrepor: true },
  };
  Object.keys(DG_MODELOS).forEach((k) => { const m = DG_MODELOS[k]; m.build = (P, c) => construirDG(P, c, m); m.depois = depoisDG; });

  /* ══════════════════════════════════════ PLACA DE LIGAÇÃO (cantoneira em L) ══════════════════════════════════════ */
  const PL_ACAB = { oxidado: { rot: 'Aço oxidado / pintura escura', c: 0x2b2826, r: 0.75 }, galvanizado: { rot: 'Galvanizado', c: 0xa9aeb4, r: 0.45 }, zarcao: { rot: 'Fundo zarcão (laranja)', c: 0xb4532a, r: 0.7 }, cinza: { rot: 'Pintura cinza', c: 0x6b7078, r: 0.6 } };
  const PL_BITOLA = { 12: { rot: 'M12 (½")', d: 0.012, furo: 0.014, cab: 0.019, hcab: 0.0075, arr: 0.024 }, 16: { rot: 'M16 (⅝")', d: 0.016, furo: 0.018, cab: 0.024, hcab: 0.01, arr: 0.03 }, 20: { rot: 'M20 (¾")', d: 0.02, furo: 0.022, cab: 0.03, hcab: 0.0125, arr: 0.037 } };
  const plCfg = (obj, m) => Object.assign({ espessura: (m && m.esp) || 0.008, furosV: 2, furosH: 2, parafusos: true, bitola: (m && m.bitola) || 16, acabamento: 'oxidado' }, (obj && obj.placaLig) || {});
  /** Posições x dos furos ao longo da largura (uniformes, com 1/(2n) de margem; os da aba horizontal desencontrados dos da vertical). */
  const posFuros = (n, W) => Array.from({ length: n }, (_, i) => -W / 2 + W * (i + 0.5) / n).map((x) => cl(x, -W / 2 + 0.03, W / 2 - 0.03));
  function construirPlaca(P, c) {
    const { K, W, H, D, obj, T } = c, s = plCfg(obj, c.m), e = cl(num(s.espessura, 0.008), 0.003, Math.min(H, D) * 0.4);
    const ac = PL_ACAB[s.acabamento] || PL_ACAB.oxidado, aco = K.metal(c.cor || ac.c, ac.r), b = PL_BITOLA[s.bitola] || PL_BITOLA[16];
    const rr = Math.min(e, 0.01);   /* raio da raiz (canto interno do L laminado) */
    const fr = Math.min(b.furo / 2, (Math.min(H, D) - e) * 0.32);
    const nV = cl(Math.round(num(s.furosV, 2)), 0, 12), nH = cl(Math.round(num(s.furosH, 2)), 0, 12);
    const xV = posFuros(nV, W), xH = posFuros(nH, W).map((x) => (nH === nV && nV > 0 ? cl(x * 1.45, -W / 2 + 0.03, W / 2 - 0.03) : x));   /* horizontais desencontrados dos verticais */
    const zFace = D / 2, yGV = (H - e) / 2 + 0.0, zGH = D / 2 - e - (D - e) / 2;   /* gramil (linha dos furos) no meio de cada aba livre */
    /* aba vertical (na frente, encostada no pilar) — Shape em x × y com os furos */
    const hV = H - e - rr, sv = ret(T, W, hV, 0, 0, hV / 2);
    xV.forEach((x) => { const h = new T.Path(); h.absarc(x, Math.min(yGV, hV - fr - 0.002), fr, 0, Math.PI * 2, true); sv.holes.push(h); });
    P.add(new T.ExtrudeGeometry(sv, { depth: e, bevelEnabled: false, curveSegments: 20 }), aco, 0, 0, zFace - e, { tinta: true });
    /* aba horizontal (em cima, embaixo da viga) — Shape em x × (−z) com os furos; rx = −90° deita a peça */
    const dH = D - e - rr, sh = ret(T, W, dH, 0, 0, -(-D / 2 + dH / 2));
    xH.forEach((x) => { const h = new T.Path(); h.absarc(x, -Math.max(zGH, -D / 2 + fr + 0.002), fr, 0, Math.PI * 2, true); sh.holes.push(h); });
    P.add(new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 20 }), aco, 0, H - e, 0, { rx: -Math.PI / 2, tinta: true });
    /* canto do L com a raiz arredondada (seção extrudada ao longo de x): u = −z, v = y */
    const k = new T.Shape(), u0 = -zFace, u1 = -(zFace - e - rr);
    k.moveTo(u0, H - e - rr); k.lineTo(u0, H); k.lineTo(u1, H); k.lineTo(u1, H - e); k.quadraticCurveTo(-(zFace - e), H - e, -(zFace - e), H - e - rr); k.closePath();
    const gk = new T.ExtrudeGeometry(k, { depth: W, bevelEnabled: false, curveSegments: 6 }); gk.translate(0, 0, -W / 2);
    P.add(gk, aco, 0, 0, 0, { ry: Math.PI / 2, tinta: true });
    if (!s.parafusos) return;
    /* parafusos sextavados (aba vertical: cabeça + arruela na frente, haste entrando no pilar) */
    const zinc = K.metal(s.acabamento === 'galvanizado' ? 0x9ea3a9 : 0x45413c, 0.55), Rc = b.cab / Math.sqrt(3);
    const arruela = (P2, x, y, z, opc) => P2.torno([[b.d / 2 + 0.0008, 0], [b.arr / 2, 0], [b.arr / 2, 0.003], [b.d / 2 + 0.0008, 0.003], [b.d / 2 + 0.0008, 0]], x, y, z, zinc, Object.assign({ seg: 20 }, opc));
    xV.forEach((x) => {
      const y = Math.min(yGV, hV - fr - 0.002);
      arruela(P, x, y, zFace, { rx: Math.PI / 2 });                                                              /* arruela: de zFace a zFace + 3 mm */
      P.cil(Rc * 0.94, Rc, b.hcab, x, y, zFace + 0.003 + b.hcab / 2, zinc, { rx: Math.PI / 2, seg: 6 });         /* cabeça sextavada (chanfro na face) */
      P.cil(b.d / 2, b.d / 2, 0.09, x, y, zFace - 0.045 + 0.0015, zinc, { rx: Math.PI / 2, seg: 14 });             /* haste (chumbador) dentro do pilar */
    });
    /* aba horizontal: chumbador que sobe do pilar, arruela e porca por cima, ponta roscada aparente */
    xH.forEach((x) => {
      const z = Math.max(zGH, -D / 2 + fr + 0.002);
      P.cil(b.d / 2, b.d / 2, 0.09, x, H + 0.003 + b.hcab * 0.9 + 0.005 - 0.045, z, zinc, { seg: 14 });   /* ponta 5 mm acima da porca */
      arruela(P, x, H, z, {});
      P.cil(Rc, Rc, b.hcab * 0.9, x, H + 0.003 + b.hcab * 0.45, z, zinc, { seg: 6 });
    });
  }

  /* ══════════════════════════════════════ CAIXA DE HIDRANTE (abrigo de mangueira) ══════════════════════════════════════ */
  const hidCfg = (obj, m) => Object.assign({ sinal: true, conteudo: true, venezianas: !!m.sobrepor, moldura: 0.04, prof: 0.17, visor: true }, (obj && obj.hidrante) || {});
  const texSinal = (g, w, h) => {   /* placa E8 (NBR 13434): fundo vermelho, borda e mangueira enrolada em branco fotoluminescente */
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6f3e8'; g.lineWidth = w * 0.035; g.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
    g.lineWidth = w * 0.045; g.lineCap = 'round'; g.beginPath(); const cx = w * 0.5, cy = h * 0.53;
    for (let a = 0; a <= Math.PI * 7; a += 0.08) { const r = w * 0.03 + a * w * 0.0145, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke(); g.beginPath(); g.moveTo(cx + w * 0.33, cy - h * 0.02); g.lineTo(cx + w * 0.36, cy - h * 0.3); g.stroke(); g.fillStyle = '#f6f3e8'; g.fillRect(cx + w * 0.33, cy - h * 0.38, w * 0.06, h * 0.1);   /* ponta com o esguicho */
  };
  const texVisor = (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#d0141c'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(h * 0.24) + 'px Arial, sans-serif'; g.fillText('INCÊNDIO', w / 2, h * 0.86);
    g.font = 'bold ' + Math.round(h * 0.11) + 'px Arial, sans-serif'; g.fillText('EM CASO DE INCÊNDIO', w / 2, h * 0.18); g.fillText('QUEBRE O VIDRO', w / 2, h * 0.32);
  };
  function construirHidrante(P, c, m) {
    const { K, W, H, D, obj, T } = c, s = hidCfg(obj, m), sob = !!m.sobrepor, e = 0.0012;
    const verm = K.pintado(c.cor || 0xc4161c), vermEsc = K.pintado(0x8f1015), interiorM = K.pintado(0xb3141a), latao = K.metal(0xc49a4f, 0.35);
    const zw = -D / 2, cy = H / 2, mol = sob ? 0 : cl(num(s.moldura, 0.04), 0.015, Math.min(W, H) / 4);
    const bw = W - 2 * mol, bh = H - 2 * mol, prof = sob ? D - 0.014 : cl(num(s.prof, 0.17), 0.08, 0.35);
    const zFundo = sob ? zw : zw - prof, iw = bw - 2 * e, ih = bh - 2 * e;
    P.sub(0, 0, 0, { parte: 'interior' }, (Q) => {
      caixaChapa(Q, bw, bh, sob ? prof : prof - 0.001, 0, cy, zFundo, e, sob ? verm : interiorM, sob ? { tinta: true } : undefined);   /* [253ª] embutida: borda 1 mm atrás da face da parede */
      if (!s.conteudo) return;
      const zi = zFundo + e, yb = cy - ih / 2, yt = cy + ih / 2;
      /* registro globo angular 2½" (latão) com volante vermelho, saída a 45° com adaptador storz 2½" × 1½"; cano vermelho vindo de baixo */
      const xr = -iw / 2 + Math.min(0.1, iw * 0.2), zr = zi + Math.min(0.075, prof * 0.45), yr = yb + 0.12;
      Q.cil(0.037, 0.037, yr - yb - 0.03 + (sob ? 0.06 : e + 0.002), xr, (yb - (sob ? 0.06 : e + 0.002) + yr - 0.03) / 2, zr, K.pintado(0xb11218), { seg: 20 });   /* [253ª] o cano passa 2 mm do fundo da caixa (antes a ponta coincidia com a face de baixo da chapa) */
      Q.esfera(0.045, xr, yr, zr, latao, { seg: 18, segV: 12 });
      Q.cil(0.02, 0.024, 0.07, xr - 0.022, yr + 0.045, zr, latao, { rz: 0.6, seg: 14 });
      Q.toro(0.042, 0.006, xr - 0.042, yr + 0.074, zr, K.pintado(0xc81e1e), { rx: -Math.PI / 2, ry: -0.6, seg: 20 });   /* volante perpendicular à castelo (inclinada 0,6 rad) */
      [0, 1].forEach((k) => Q.caixa(0.082, 0.006, 0.005, xr - 0.042, yr + 0.074, zr, K.pintado(0xc81e1e), { rx: -Math.PI / 2, ry: -0.6, rz: k * Math.PI / 2 }));   /* raios do volante */
      Q.cil(0.03, 0.032, 0.05, xr + 0.03, yr + 0.03, zr + 0.02, latao, { rz: -0.785, seg: 16 });
      Q.cil(0.04, 0.04, 0.03, xr + 0.058, yr + 0.058, zr + 0.025, latao, { rz: -0.785, seg: 16 });   /* adaptador storz */
      /* mangueira de 1½" × 15 m aduchada (rolo) no suporte, com a junta storz na ponta */
      const Rm = Math.min(0.19, iw * 0.36, ih * 0.27), rm = Math.min(0.055, Rm * 0.35), espM = Math.min(0.065, prof * 0.42), xm = iw * 0.04, ym = cy + ih * 0.1, zm = zi + 0.012 + espM / 2;
      Q.cilDeitado(0.008, zm + espM / 2 + 0.008 - zi, 'z', xm, ym + rm - 0.0085, zi + (zm + espM / 2 + 0.008 - zi) / 2, K.metal(0x8e939a, 0.4)); Q.caixa(0.016, 0.03, 0.006, xm, ym + rm + 0.004, zm + espM / 2 + 0.006, K.metal(0x8e939a, 0.4));   /* suporte (gancho) — [378ª] o rolo se apoia nele pelo miolo */
      Q.torno([[rm, -espM / 2], [Rm, -espM / 2], [Rm, espM / 2], [rm, espM / 2], [rm, -espM / 2]], xm, ym, zm, K.tecido(0xeeeae0), { rx: Math.PI / 2, seg: 40 });
      for (let i = 1; i <= 4; i++) Q.toro(rm + (Rm - rm) * i / 5, 0.0025, xm, ym, zm + espM / 2, K.plastico(0xd8d3c6, 0.8), { seg: 40, segT: 5 });   /* voltas da mangueira */
      Q.cil(0.03, 0.03, 0.045, xm + Rm * 0.7, ym + Rm * 0.72, zm, latao, { rz: -0.785, seg: 16 });
      /* esguicho regulável (latão) pendurado à direita + chave storz */
      const xe = iw / 2 - Math.min(0.07, iw * 0.14), ze = zi + 0.045; [0.085, 0.175].forEach((dy) => { Q.caixa(0.012, 0.012, 0.03, xe, yb + 0.04 + dy, zi + 0.015, K.metal(0x8e939a, 0.4)); Q.toro(0.0165, 0.0022, xe, yb + 0.04 + dy, ze, K.metal(0x8e939a, 0.4), { rx: Math.PI / 2, seg: 14, segT: 5 }); });   /* [378ª] abraçadeiras do esguicho */
      Q.torno([[0.012, 0], [0.019, 0.01], [0.019, 0.05], [0.015, 0.06], [0.015, 0.16], [0.022, 0.17], [0.022, 0.205], [0.009, 0.215]], xe, yb + 0.04, ze, latao, { seg: 18 });
      Q.caixa(Math.min(0.2, iw * 0.4), 0.018, 0.008, xe - Math.min(0.13, iw * 0.25), yb + 0.05, zi + 0.012, K.metal(0x3f4246, 0.5));
      Q.cil(0.004, 0.004, 0.02, xe, yb + 0.27, zi + 0.01, K.metal(0x8e939a, 0.4), { rx: Math.PI / 2, seg: 8 });
    });
    /* moldura chanfrada de 4 cm (embutida) */
    if (!sob) moldura(P, T, W, H, bw, bh, 0, cy, zw, 0.006, verm, 0.009, { tinta: true });
    /* porta com visor, articulada à direita (dobradiças à direita, fecho embaixo à esquerda, como na foto) */
    const dw = sob ? W - 0.002 : bw - 0.004, dh = sob ? H - 0.002 : bh - 0.004, dt = 0.012, zFp = sob ? zw + D : zw + 0.015, xH = dw / 2 + 0.001;
    const vw = dw * 0.45, vh = Math.min(dh * 0.33, dw * 0.55), vx = dw * 0.025, vy = sob ? dh * 0.12 : -dh * 0.02;
    P.sub(xH, cy, zFp, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: 1.95 } }, (Q) => {
      const xc = -xH, b = 0.0025, sp = ret(T, dw - 2 * b, dh - 2 * b, 0.004, 0, 0);
      if (s.visor) sp.holes.push(ret(T, vw + 2 * b, vh + 2 * b, 0.03, vx, vy, true));
      const gp = new T.ExtrudeGeometry(sp, { depth: dt - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 }); gp.translate(0, 0, -dt + b);
      Q.add(gp, verm, xc, 0, 0, { tinta: true });
      if (s.visor) {
        Q.add(new T.PlaneGeometry(vw + 0.01, vh + 0.01), K.vidro(0xd7e6ee, 0.28), xc + vx, vy, -dt * 0.5);
        Q.add(new T.PlaneGeometry(vw, vh), K.textura('hid_visor', texVisor, 512, 256, { transparent: true, depthWrite: false, roughness: 0.3 }), xc + vx, vy, -dt * 0.5 + 0.0012);
        if (!sob) {   /* fundo escuro atrás do vidro (porta fechada: a caixa está dentro da parede) + etiqueta de instruções, como na foto */
          Q.caixa(vw + 0.03, vh + 0.03, 0.001, xc + vx, vy, -dt - 0.0025, K.plastico(0x18202c, 0.8));
          Q.caixa(Math.min(0.06, vw * 0.3), Math.min(0.06, vh * 0.3), 0.001, xc + vx - vw * 0.12, vy - vh * 0.05, -dt - 0.0013, K.plastico(0xe8e8e2, 0.8));
        }
      }
      if (s.venezianas) for (let k = 0; k < 4; k++) { const y = -dh / 2 + 0.06 + k * 0.022; Q.cilDeitado(0.004, dw * 0.5, 'x', xc, y, 0, verm, { seg: 10, tinta: true }); Q.caixa(dw * 0.48, 0.0018, 0.0018, xc, y - 0.0038, 0.0004, K.plastico(0x1a0607)); }
      Q.caixa(0.022, 0.012, 0.006, xc - dw / 2 + 0.03, -dh / 2 + 0.06, 0.003, K.metal(0xb9bdc2, 0.4));   /* fecho (lingueta) */
      [-1, 1].forEach((sy) => Q.cil(0.0035, 0.0035, 0.04, 0, sy * (dh / 2 - 0.08), -dt / 2, vermEsc, { seg: 10 }));   /* dobradiças */
    });
    /* placa de sinalização E8 20 × 20 cm × 2,5 mm (opcional), 10 cm acima do abrigo, na parede */
    if (s.sinal) {
      const tex = K.textura('hid_sinal_e8', texSinal, 256, 256, { emissive: 0x220000, emissiveIntensity: 0.3 }), base = K.plastico(0xc8102e, 0.5);
      P.add(new T.BoxGeometry(0.2, 0.2, 0.0025), c.wf ? base : [base, base, base, base, tex, base], 0, H + 0.1 + 0.1, zw + 0.00125, { solta: true });
    }
  }
  function depoisHidrante(g, c) {
    if (c.m.sobrepor) return; const s = hidCfg(c.obj, c.m), mol = cl(num(s.moldura, 0.04), 0.015, Math.min(c.W, c.H) / 4);
    janelaEmbutida(g, c, c.W - 2 * mol - 0.002, c.H - 2 * mol - 0.002, 0, c.H / 2, -c.D / 2);
  }
  const HID_MODELOS = {
    embutir_60x80: { rotulo: 'Abrigo de embutir 60 × 80 cm — moldura de 4 cm, 1,5 cm de saliência, visor "INCÊNDIO"', info: 'Caixa de 17 cm dentro da parede com mangueira, esguicho e registro', w: 0.6, d: 0.015, h: 0.8, y0: 0.95 },
    embutir_60x90: { rotulo: 'Abrigo de embutir 60 × 90 cm (porta) — moldura de 4 cm', info: 'Tamanho comercial 90 × 60 × 17 cm (SINAPI 10885)', w: 0.68, d: 0.015, h: 0.98, y0: 0.85 },
    sobrepor_90x60: { rotulo: 'Abrigo de sobrepor 90 × 60 × 17 cm — porta com visor e ventilação', info: 'SINAPI 20963; mangueira aduchada, esguicho e chave storz dentro', w: 0.6, d: 0.17, h: 0.9, y0: 0.85, sobrepor: true },
    sobrepor_75x45: { rotulo: 'Abrigo de sobrepor 75 × 45 × 17 cm — porta com visor e ventilação', info: 'SINAPI 20962 (mangotinho / mangueira de 1½")', w: 0.45, d: 0.17, h: 0.75, y0: 0.95, sobrepor: true },
  };
  Object.keys(HID_MODELOS).forEach((k) => { const m = HID_MODELOS[k]; m.build = (P, c) => construirHidrante(P, c, m); m.depois = depoisHidrante; });

  /* ─────────────────────────── painéis ─────────────────────────── */
  const sel = (id, rot, mapa, v, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + Object.keys(mapa).map((k) => '<option value="' + k + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(mapa[k].rot || mapa[k]) + '</option>').join('') + '</select></label>';
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const caixaSel = (id, rot, v, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (v ? ' checked' : '') + '> <span>' + rot + '</span></label>';
  function ligarNum(panel, id, fn) { const el = panel.querySelector('#' + id); if (!el) return; el.addEventListener('change', () => { const v = parseFloat(String(el.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); }); }
  function ligarChk(panel, id, fn) { const el = panel.querySelector('#' + id); if (el) el.addEventListener('change', () => fn(el.checked)); }
  function ligarSel(panel, id, fn) { const el = panel.querySelector('#' + id); if (el) el.addEventListener('change', () => fn(el.value)); }
  const modeloDe = (obj, def) => def.modelos[obj && obj.modelo] || def.modelos[def.padrao];

  const DEF_DG = {
    rotulo: 'DG — Distribuidor Geral de telefonia (prédio)', padrao: 'embutir_n3', semEmpilhar: true, modelos: DG_MODELOS,
    painelExtra(obj) {
      const m = modeloDe(obj, DEF_DG), s = dgCfg(obj, m);
      return '<div class="map-panel-section"><div class="map-panel-section-title">☎️ DG de telefonia</div>'
        + '<div style="font-size:11px;opacity:.8;margin-bottom:4px">Capacidade montada: <b>' + Math.round(num(s.blocos, 4)) + ' bloco(s) × 10 pares = ' + Math.round(num(s.blocos, 4)) * 10 + ' pares</b>. O tamanho muda pela Largura/Altura (Forma); a caixa acompanha.</div>'
        + campo('Blocos de 10 pares', 'dg-blocos', Math.round(num(s.blocos, 4)), ' min="0" max="60" step="1"', 'Blocos de engate rápido (BLI / M10, ≈ 100 × 30 × 30 mm) no bastidor; o que não couber na caixa é ignorado')
        + sel('dg-cor', 'Cor da caixa', DG_CORES, s.cor, 'Pintura eletrostática da chapa')
        + (m.sobrepor ? '' : campo('Aba da moldura (cm)', 'dg-aba', cm(num(s.aba, ABA_DG)), ' min="1" max="15" step="0.05"', 'Largura da aba em volta da caixa (46,5 cm de moldura = caixa de 40 cm + 2 × 3,25 cm)') + campo('Profundidade da caixa (cm)', 'dg-prof', cm(num(s.prof, 0.12)), ' min="5" max="30" step="0.5"', 'Caixas Telebrás: 12 cm (15 cm nas de 150 e 200 cm)'))
        + caixaSel('dg-ven', 'Venezianas na porta', s.venezianas !== false, 'Ventilação estampada na porta')
        + caixaSel('dg-fios', 'Cabos e fios de enfeite', s.fios !== false, 'Só enquanto não há ligação de verdade: cabo de entrada, leque de fios até os blocos e cabos de saída')
        + caixaSel('dg-jmp', 'Jumpers (fio FDG vermelho/branco)', s.jumpers !== false, 'Fios de ligação entre os blocos e a saída')
        + '<div style="font-size:11px;opacity:.75">Porta: tecla E ou duplo clique no Modo Navegação. Embutido: encoste a face de trás na parede.</div></div>';
    },
    wireExtra(panel, obj, ctx, salvar) {
      const up = (p) => salvar({ dg: Object.assign({}, (obj && obj.dg) || {}, p) });
      ligarNum(panel, 'dg-blocos', (v) => up({ blocos: cl(Math.round(v), 0, 60) }));
      ligarSel(panel, 'dg-cor', (v) => up({ cor: v }));
      ligarNum(panel, 'dg-aba', (v) => up({ aba: cl(v / 100, 0.01, 0.15) }));
      ligarNum(panel, 'dg-prof', (v) => up({ prof: cl(v / 100, 0.05, 0.3) }));
      ligarChk(panel, 'dg-ven', (v) => up({ venezianas: v })); ligarChk(panel, 'dg-fios', (v) => up({ fios: v })); ligarChk(panel, 'dg-jmp', (v) => up({ jumpers: v }));
    },
  };
  const DEF_PLACA = {
    rotulo: 'Placa de ligação (cantoneira em L de aço)', padrao: 'l64', semEmpilhar: true,
    modelos: {
      l64: { rotulo: 'Cantoneira 40,3 cm × L 6,4 × 6,4 cm, 8 mm, com parafusos M16', info: 'Une viga e pilar; furos de verdade e parafusos sextavados com arruela', w: 0.403, d: 0.064, h: 0.064, y0: 0, build: construirPlaca },
      l76: { rotulo: 'Cantoneira 40 cm × L 7,6 × 7,6 cm (3"), 9,5 mm', w: 0.4, d: 0.076, h: 0.076, y0: 0, esp: 0.0095, build: construirPlaca },
      l102: { rotulo: 'Cantoneira 50 cm × L 10,2 × 10,2 cm (4"), 12,7 mm, M20', w: 0.5, d: 0.102, h: 0.102, y0: 0, esp: 0.0127, bitola: 20, build: construirPlaca },
    },
    painelExtra(obj) {
      const m = modeloDe(obj, DEF_PLACA), s = plCfg(obj, m), W = num(obj.largura, m.w), H = num(obj.altura, m.h), D = num(obj.profundidade, m.d);
      return '<div class="map-panel-section"><div class="map-panel-section-title">∟ Placa de ligação</div>'
        + campo('Largura (cm)', 'pl-w', cm(W), ' min="5" max="300" step="0.1"', 'Comprimento da cantoneira (referência: 40,3 cm)')
        + campo('Lado vertical do L (cm)', 'pl-h', cm(H), ' min="2" max="40" step="0.1"', 'Aba que encosta na face do pilar (6,4 cm)')
        + campo('Lado horizontal do L (cm)', 'pl-d', cm(D), ' min="2" max="40" step="0.1"', 'Aba que fica embaixo da viga (6,4 cm)')
        + campo('Espessura (cm)', 'pl-e', cm(num(s.espessura, 0.008)), ' min="0.3" max="3" step="0.05"', 'Espessura da chapa (0,8 cm)')
        + campo('Furos na aba vertical', 'pl-fv', Math.round(num(s.furosV, 2)), ' min="0" max="12" step="1"', 'Furos de verdade na chapa, distribuídos na largura')
        + campo('Furos na aba horizontal', 'pl-fh', Math.round(num(s.furosH, 2)), ' min="0" max="12" step="1"', 'Desencontrados dos da aba vertical')
        + sel('pl-bit', 'Parafuso', PL_BITOLA, s.bitola, 'Bitola do parafuso (furo = bitola + 2 mm)')
        + caixaSel('pl-par', 'Parafusos, arruelas e porcas', s.parafusos !== false, 'Sem eles, só os furos ficam')
        + sel('pl-ac', 'Acabamento', PL_ACAB, s.acabamento, 'Cor/acabamento do aço') + '</div>';
    },
    wireExtra(panel, obj, ctx, salvar) {
      const up = (p) => salvar({ placaLig: Object.assign({}, (obj && obj.placaLig) || {}, p) });
      ligarNum(panel, 'pl-w', (v) => salvar({ largura: cl(v / 100, 0.05, 3) }));
      ligarNum(panel, 'pl-h', (v) => salvar({ altura: cl(v / 100, 0.02, 0.4) }));
      ligarNum(panel, 'pl-d', (v) => salvar({ profundidade: cl(v / 100, 0.02, 0.4) }));
      ligarNum(panel, 'pl-e', (v) => up({ espessura: cl(v / 100, 0.003, 0.03) }));
      ligarNum(panel, 'pl-fv', (v) => up({ furosV: cl(Math.round(v), 0, 12) })); ligarNum(panel, 'pl-fh', (v) => up({ furosH: cl(Math.round(v), 0, 12) }));
      ligarSel(panel, 'pl-bit', (v) => up({ bitola: +v })); ligarSel(panel, 'pl-ac', (v) => up({ acabamento: v })); ligarChk(panel, 'pl-par', (v) => up({ parafusos: v }));
    },
  };
  const DEF_HID = {
    rotulo: 'Caixa de hidrante (abrigo de mangueira)', padrao: 'embutir_60x80', semEmpilhar: true, modelos: HID_MODELOS,
    painelExtra(obj) {
      const m = modeloDe(obj, DEF_HID), s = hidCfg(obj, m);
      return '<div class="map-panel-section"><div class="map-panel-section-title">🧯 Caixa de hidrante</div>'
        + caixaSel('hd-sinal', 'Placa de sinalização (20 × 20 cm × 2,5 mm)', s.sinal !== false, 'Placa E8 fotoluminescente (NBR 13434) 10 cm acima do abrigo')
        + caixaSel('hd-cont', 'Mangueira, esguicho e registro dentro', s.conteudo !== false, 'Registro angular 2½", mangueira de 1½" aduchada, esguicho regulável e chave storz')
        + caixaSel('hd-visor', 'Visor de vidro "INCÊNDIO"', s.visor !== false, 'Vidro com a inscrição INCÊNDIO / QUEBRE O VIDRO')
        + caixaSel('hd-ven', 'Ventilação (venezianas) na porta', !!s.venezianas, 'Comum nos abrigos de sobrepor')
        + (m.sobrepor ? '' : campo('Moldura (cm)', 'hd-mol', cm(num(s.moldura, 0.04)), ' min="1.5" max="15" step="0.1"', 'Faz parte da largura/altura (referência: 4 cm)') + campo('Profundidade da caixa (cm)', 'hd-prof', cm(num(s.prof, 0.17)), ' min="8" max="35" step="0.5"', 'Caixa dentro da parede (17 cm nos abrigos comerciais)'))
        + '<div style="font-size:11px;opacity:.75">Porta: tecla E ou duplo clique no Modo Navegação. Embutido: encoste a face de trás na parede.</div></div>';
    },
    wireExtra(panel, obj, ctx, salvar) {
      const up = (p) => salvar({ hidrante: Object.assign({}, (obj && obj.hidrante) || {}, p) });
      ligarChk(panel, 'hd-sinal', (v) => up({ sinal: v })); ligarChk(panel, 'hd-cont', (v) => up({ conteudo: v })); ligarChk(panel, 'hd-visor', (v) => up({ visor: v })); ligarChk(panel, 'hd-ven', (v) => up({ venezianas: v }));
      ligarNum(panel, 'hd-mol', (v) => up({ moldura: cl(v / 100, 0.015, 0.15) })); ligarNum(panel, 'hd-prof', (v) => up({ prof: cl(v / 100, 0.08, 0.35) }));
    },
  };

  /* ─────────────────────────── registro (ícone, categoria, tipo) ─────────────────────────── */
  const reg = (tipo, def, cat, cor, icone) => {
    registrar(tipo, def);
    const d = window.ObjDet.REG[tipo], m0 = d.modelos[d.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: cat, especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: cor }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, cat);
    registrar(tipo, d);
  };
  reg('dg-telefonia', DEF_DG, 'telecom', 0x3b3f46, '<rect x="3.5" y="3.5" width="17" height="17" rx="1"/><rect x="5.5" y="5.5" width="13" height="13"/><path d="M10 8.5h4M10 9.8h4M10 14.2h4M10 15.5h4"/><circle cx="7.3" cy="12" r="0.8"/>');
  reg('placa-ligacao', DEF_PLACA, 'estrutura', 0x2b2826, '<path d="M3 9h15l3-3H6z"/><path d="M3 9v6h15V9"/><path d="M18 15l3-3V6"/><circle cx="7.5" cy="12" r="1.2"/><circle cx="13.5" cy="12" r="1.2"/>');
  reg('caixa-hidrante', DEF_HID, 'estrutura', 0xc4161c, '<rect x="5" y="7" width="14" height="15" rx="1"/><rect x="9" y="12" width="7" height="5" rx="1"/><rect x="9" y="1.5" width="6" height="4"/><path d="M12 3.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>');
  window.ODInstalacoesPredio = { layoutDG, dgCfg, plCfg, hidCfg, DG_MODELOS, HID_MODELOS };
})();
