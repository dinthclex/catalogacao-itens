/* =====================================================================================================================
 * js/objetos/apocrifos-objetos-376.js — [376ª] OS APÓCRIFOS COMO OBJETOS: folha esticada, rolo aberto e códice, com a citação escrita.
 *
 * Pedido: "Faça um livro (pergaminho, papiro em rolo ou folha esticada) à parte com a citação. Encontrando os livros apócrifos em domínio
 * público, implemente todos eles e coloque como objetos independentes no catálogo."
 *
 * O que faz: cada livro de window.Apocrifos376 vira um tipo do catálogo (apocrifo-<livro>), com 3 modelos: folha esticada (24 × 32 cm), rolo aberto
 * entre dois bastões (56 × 27 cm) e códice aberto (34 × 24 cm). O suporte segue a época do manuscrito: papiro (fibras cruzadas, borda desfiada) ou
 * pergaminho (pele clara, borda ondulada). A passagem escrita é escolhida nas propriedades; no 3D, o E lê em foco ou passa para a próxima.
 * Poucos polígonos: folha ≈ 150 triângulos, rolo ≈ 700, códice ≈ 500. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const A = window.Apocrifos376; if (!A) return; const PI = Math.PI;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sorte = (s) => { let x = s || 1; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
  const livroDe = (tipo) => A.LIVROS.findIndex((l) => 'apocrifo-' + l.k === tipo);
  /** passagens oferecidas para o livro: os exemplos dele e, nos demais, cada trecho; [[ref, rótulo]] */
  function passagens(li) {
    const L = A.LIVROS[li], ex = A.EXEMPLOS.map((e) => e.ref).filter((r) => { const s = r.replace(/ *\(?[\d:;, \-]+\)?$/, ''); return s === L.cur || s === L.n || s === L.cur.replace(/^Segundo /, ''); });
    if (L.falta || (L.c && L.inteiro)) { const a = L.cur + ' ' + L.amostra.r; return [a].concat(ex.filter((e) => e !== a)); }
    const t = A.todos(li).map((g) => A.nome(g)); return ex.concat(t.filter((x) => ex.indexOf(x) < 0));
  }
  function textoDe(li, ref) {   /* { ref, linhas: [{ v, t }] } */
    const L = A.LIVROS[li], m = String(ref).match(/(\d+)(?::(\d+))?(?:\s*-\s*(\d+))?\)?\s*$/); if (L.falta) return ref === L.cur + ' ' + L.amostra.r ? [{ t: L.amostra.t }] : null;
    if (!m) return [{ t: '' }]; const n1 = +m[1], n2 = m[2] ? +m[2] : null, n3 = m[3] ? +m[3] : null; const gs = L.sec ? A.faixa(li, null, L.sep && n2 ? n2 : n1, null, n3 || (L.sep && n2 ? n2 : n1)) : A.faixa(li, n1, n2 || 1, n1, n3 || n2 || 999); const it = gs.map((g) => A.item(g));
    return it.map((x) => ({ v: it.length > 1 ? x.v : null, t: x.t }));
  }
  /* ─────────────── suporte e escrita ─────────────── */
  function suporte(g, W, H, sup, sem) {
    const r = sorte(sem), pap = sup === 'papiro'; const b = g.createLinearGradient(0, 0, W, H); if (pap) { b.addColorStop(0, '#cfae74'); b.addColorStop(0.5, '#d9bd86'); b.addColorStop(1, '#c39f63'); } else { b.addColorStop(0, '#e6d6b2'); b.addColorStop(0.5, '#efe2c4'); b.addColorStop(1, '#dcc89c'); } g.fillStyle = b; g.fillRect(0, 0, W, H);
    if (pap) { for (let y = 0; y < H; y += 2 + r() * 5) { g.fillStyle = (r() < 0.5 ? 'rgba(92,60,22,' : 'rgba(250,228,176,') + (0.05 + r() * 0.12) + ')'; g.fillRect(0, y, W, 1 + r() * 3); } for (let x = 0; x < W; x += 9 + r() * 22) { g.fillStyle = 'rgba(96,64,26,' + (0.04 + r() * 0.08) + ')'; g.fillRect(x, 0, 1 + r() * 2.5, H); } }
    else for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,86,44,' + r() * 0.13 + ')'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H, q = 30 + r() * W * 0.2, m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, 'rgba(110,70,26,' + (0.05 + r() * 0.12) + ')'); m.addColorStop(1, 'rgba(110,70,26,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
    const e = Math.min(W, H) * 0.05; [[0, 0, W, e, 0, 1], [0, H - e, W, e, 0, -1], [0, 0, e, H, 1, 0], [W - e, 0, e, H, -1, 0]].forEach(([x, y, w, h, dx, dy]) => { const q = g.createLinearGradient(dx < 0 ? x + w : x, dy < 0 ? y + h : y, dx > 0 ? x + w : x, dy > 0 ? y + h : y); q.addColorStop(0, 'rgba(84,48,14,.42)'); q.addColorStop(1, 'rgba(84,48,14,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); });
  }
  /** escreve a passagem numa área; a letra diminui até caber */
  function escrever(g, x, y, w, h, li, ref) {
    const L = A.LIVROS[li], P = textoDe(li, ref) || [{ t: 'Texto ainda não carregado.' }], fam = (window.FonteLeitura376 ? FonteLeitura376.fam : 'Georgia, serif'); let f = Math.min(h * 0.108, w * 0.092), lins; const min = Math.max(7, w * 0.018);
    const quebrar = () => { lins = []; g.font = f + 'px ' + fam; P.forEach((p) => { let l = '', pri = true; ((p.v ? p.v + '\u00a0' : '') + p.t).split(' ').forEach((q) => { const t = l ? l + ' ' + q : q; if (g.measureText(t).width > w && l) { lins.push([l, pri]); pri = false; l = q; } else l = t; }); if (l) lins.push([l, pri]); }); };
    const cab = h * 0.13; for (;;) { quebrar(); if (lins.length * f * 1.28 <= h - cab || f <= min) break; f *= 0.94; }
    g.fillStyle = '#7c1d14'; g.textAlign = 'center'; let ft = Math.min(h * 0.055, w * 0.062); g.font = 'italic ' + ft + 'px ' + fam; while (g.measureText(ref).width > w && ft > 6) { ft *= 0.95; g.font = 'italic ' + ft + 'px ' + fam; } g.fillText(ref, x + w / 2, y + ft); g.fillRect(x + w * 0.2, y + ft * 1.45, w * 0.6, Math.max(1, h * 0.0022));
    g.textAlign = 'left'; g.font = f + 'px ' + fam; g.fillStyle = '#2d1a0c'; lins.forEach(([l], i) => { if (y + cab + (i + 1) * f * 1.28 <= y + h + f) g.fillText(l, x, y + cab + (i + 0.85) * f * 1.28); }); void L;
  }
  const refDe = (o, li) => { const P = passagens(li); return o && o.apocRef376 && P.indexOf(o.apocRef376) >= 0 ? o.apocRef376 : P[0]; };
  /* contorno gasto (−0,5 a 0,5), sempre o mesmo para o mesmo livro */
  function contorno(T, w, h, sup, sem) {
    const r = sorte(sem * 31 + 7), pts = [], n = 9, amp = sup === 'papiro' ? 0.0035 : 0.0055, bord = (ax, ay, bx, by, nx, ny) => { for (let i = 0; i < n; i++) { const t = i / n, d = (i ? r() : 0.3) * amp + (sup === 'papiro' && r() < 0.16 ? 0.005 : 0); pts.push(new T.Vector2(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d)); } };
    const X = w / 2, Y = h / 2; bord(-X, -Y, X, -Y, 0, 1); bord(X, -Y, X, Y, -1, 0); bord(X, Y, -X, Y, 0, -1); bord(-X, Y, -X, -Y, 1, 0); return new T.Shape(pts);
  }
  function material(c, chave, W, H, fn) { return c.K.textura('apoc376|' + chave, fn, W, H, { roughness: 0.92, side: c.T.DoubleSide }); }
  const soltar = (P, geo, mat, x, y, z) => P.add(geo, mat, x || 0, y || 0, z || 0);

  function folha(P, c, li) {
    const { T, W, D } = c, L = A.LIVROS[li], ref = refDe(c.obj, li), k = li + 1; const g = new T.ShapeGeometry(contorno(T, W, D, L.sup, k), 1);
    /* a face fica numa grade de 8 × 8 com os cantos levantados: recorta-se o contorno pela textura (as bordas do canvas ficam transparentes) */
    g.dispose(); const G = new T.PlaneGeometry(W, D, 8, 8), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / W * 2, v = p.getY(i) / D * 2, e = Math.pow(Math.max(0, Math.abs(u) - 0.55) / 0.45, 2) * Math.pow(Math.max(0, Math.abs(v) - 0.35) / 0.65, 1.4); p.setZ(i, 0.0012 + e * (0.007 + 0.006 * Math.sin(k + u * 2 + v)) + 0.0006 * Math.sin(u * 5 + k) * Math.cos(v * 4)); } G.rotateX(-PI / 2); G.computeVertexNormals();
    const mat = c.K.textura('apoc376f|' + k + '|' + ref + (L.falta ? '|a' : ''), (q, w, h) => { suporte(q, w, h, L.sup, k * 97); escrever(q, w * 0.11, h * 0.09, w * 0.78, h * 0.82, li, ref); q.globalCompositeOperation = 'destination-in'; q.fillStyle = '#000'; q.beginPath(); contorno(T, 1, 1, L.sup, k).getPoints().forEach((a, i) => { const x = (0.5 + a.x * 0.5 / 0.5 * (1 - 0) ) * w, y = (0.5 - a.y) * h; if (i) q.lineTo(x, y); else q.moveTo(x, y); }); q.closePath(); q.fill(); q.globalCompositeOperation = 'source-over'; }, 768, 1024, { roughness: 0.92, side: T.DoubleSide, alphaTest: 0.5 }); soltar(P, G, mat);
  }
  function rolo(P, c, li) {
    const { T, K, W, D } = c, L = A.LIVROS[li], ref = refDe(c.obj, li), k = li + 1, rz = 0.021, h = D - 0.05, x0 = W / 2 - 0.024, n = 26, pap = L.sup === 'papiro';
    /* perfil da folha: sobe nas duas pontas e entra tangente nos rolos */
    const alt = (x) => { const d = x0 - Math.abs(x); return d < 0.05 ? 0.0012 + rz * 0.9 * Math.pow(1 - d / 0.05, 2) : 0.0012 + 0.0005 * Math.sin(x * 60 + k); }; const G = new T.PlaneGeometry(2 * x0, h, n, 1), p = G.attributes.position; G.rotateX(-PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i))); G.computeVertexNormals();
    soltar(P, G, material(c, 'r' + k + '|' + ref + (L.falta ? '|a' : ''), 1536, 768, (q, w, hh) => { suporte(q, w, hh, L.sup, k * 53); escrever(q, w * 0.13, hh * 0.09, w * 0.74, hh * 0.82, li, ref); }));
    const corpo = material(c, 'v' + (pap ? 'p' : 'g'), 256, 128, (q, w, hh) => suporte(q, w, hh, L.sup, 11)), topo = material(c, 'e' + (pap ? 'p' : 'g'), 128, 128, (q, w) => { q.fillStyle = pap ? '#b8955a' : '#d8c496'; q.fillRect(0, 0, w, w); q.strokeStyle = 'rgba(80,48,16,.75)'; q.lineWidth = 1.5; q.beginPath(); for (let a = 0; a < 44; a += 0.12) { const r = 9 + a * 1.18; q.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } q.stroke(); }); const pau = K.madeira(0x5a3a1e);
    [-1, 1].forEach((s) => { const x = s * x0, C = new T.CylinderGeometry(rz, rz, h, 18, 1, true); C.rotateX(PI / 2); soltar(P, C, corpo, x, rz, 0); [-1, 1].forEach((q) => { const d = new T.CircleGeometry(rz, 18); if (q < 0) d.rotateY(PI); soltar(P, d, topo, x, rz, q * h / 2); }); const b = new T.CylinderGeometry(0.0055, 0.0055, D - 0.016, 8); b.rotateX(PI / 2); soltar(P, b, pau, x, rz, 0); [-1, 1].forEach((q) => { const t = new T.SphereGeometry(0.0095, 10, 7); soltar(P, t, pau, x, rz, q * (D / 2 - 0.0095)); }); });
  }
  function codice(P, c, li) {
    const { T, K, W, D } = c, L = A.LIVROS[li], ref = refDe(c.obj, li), k = li + 1, cw = W / 2, pw = cw - 0.007, ph = D - 0.012, hp = 0.017, couro = K.plastico([0x5a2e18, 0x3f2a1c, 0x6b1f1a, 0x4a3a1f][li % 4], 0.62);
    [-1, 1].forEach((s) => P.caixa(cw - 0.006, 0.004, D, s * (cw / 2 + 0.003), 0.002, 0, couro)); P.caixa(0.03, 0.003, D, 0, 0.0015, 0, couro);
    /* cada bloco de folhas: face de cima curva (some na lombada) e laterais com as folhas riscadas */
    const alt = (u) => 0.004 + hp * Math.pow(Math.max(0, Math.min(1, u / 0.16)), 0.55) * (1 - 0.13 * u) * (u < 0.001 ? 0 : 1), n = 12, lado = material(c, 'corte' + (L.sup === 'papiro' ? 'p' : 'g'), 64, 64, (q, w, h) => { q.fillStyle = '#d9c79c'; q.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { q.fillStyle = 'rgba(92,62,26,' + (0.2 + (y % 7) * 0.04) + ')'; q.fillRect(0, y, w, 1); } });
    [-1, 1].forEach((s) => { const G = new T.PlaneGeometry(pw, ph, n, 1); G.rotateX(-PI / 2); const p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + pw / 2, u = s > 0 ? x / pw : 1 - x / pw; p.setY(i, alt(u)); } G.computeVertexNormals();
      soltar(P, G, material(c, 'c' + s + k + '|' + ref + (L.falta ? '|a' : ''), 768, 1024, (q, w, h) => { suporte(q, w, h, L.sup, k * 19 + s); if (s > 0) escrever(q, w * 0.12, h * 0.09, w * 0.76, h * 0.82, li, ref); else { const fam = window.FonteLeitura376 ? FonteLeitura376.fam : 'Georgia, serif'; q.fillStyle = '#7c1d14'; q.textAlign = 'center'; let f = w * 0.092, ls; const parte = () => { q.font = f + 'px ' + fam; ls = ['']; L.n.split(' ').forEach((a) => { const t = (ls[ls.length - 1] + ' ' + a).trim(); if (q.measureText(t).width > w * 0.74) ls.push(a); else ls[ls.length - 1] = t; }); }; parte(); while (ls.length > 4 && f > 20) { f *= 0.92; parte(); } ls.forEach((a, i) => q.fillText(a, w / 2, h * 0.36 + i * f * 1.2)); q.fillStyle = '#4a3018'; q.font = 'italic ' + w * 0.038 + 'px ' + fam; const dt = String(L.data || '').split('; '); dt.forEach((a, i) => q.fillText(a, w / 2, h * 0.36 + ls.length * f * 1.2 + (i + 1) * w * 0.055, w * 0.8)); q.strokeStyle = '#7c1d14'; q.lineWidth = 3; q.strokeRect(w * 0.09, h * 0.07, w * 0.82, h * 0.86); q.lineWidth = 1; q.strokeRect(w * 0.105, h * 0.081, w * 0.79, h * 0.838); } }), s * pw / 2, 0, 0);
      const v = [], uv = [], ix = []; const quad = (a, b, cc, d) => { const i = v.length / 3; v.push(...a, ...b, ...cc, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }; const X = (u) => s * u * pw, y0 = 0.004;
      [-1, 1].forEach((q) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, z = q * ph / 2, A1 = [X(a), y0, z], B1 = [X(b), y0, z], B2 = [X(b), alt(b), z], A2 = [X(a), alt(a), z]; if (q * s > 0) quad(A1, B1, B2, A2); else quad(B1, A1, A2, B2); } }); { const x = X(1), y = alt(1), z = ph / 2; if (s > 0) quad([x, y0, z], [x, y0, -z], [x, y, -z], [x, y, z]); else quad([x, y0, -z], [x, y0, z], [x, y, z], [x, y, -z]); }
      const B = new T.BufferGeometry(); B.setAttribute('position', new T.Float32BufferAttribute(v, 3)); B.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); B.setIndex(ix); B.computeVertexNormals(); soltar(P, B, lado); });
    P.caixa(0.007, 0.0008, ph * 0.5, 0.012, 0.0165, ph * 0.3, K.plastico(0x8c1d22, 0.8));   /* fita */
  }

  const narrar = (ref) => { if (window.Biblia320 && Biblia320.narrar) Biblia320.narrar(ref); };
  function gravar(o, ch, salvar) { Object.assign(o, ch); if (salvar) salvar(ch); else try { window.Interacao.gravarObj(o.id, ch); } catch (e) { /* ignora */ } }
  function refazer(o) { const V = window.View3D; try { if (V && V._engine && V._map) V._engine.rebuildObjectIncremental(V._map.objects.find((x) => x.id === o.id) || o); } catch (e) { /* ignora */ } }
  (function registrar(n) {
    const CC = window.CatalogoCasa, OC = window.ObjCategorias; if (!CC || !CC.reg || !window.ObjDet || !OC || !OC.CATEGORIAS.some((c) => c.id === 'biblicos')) { if (n < 300) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG['apocrifo-tome']) return;
    A.LIVROS.forEach((L, li) => {
      const tipo = 'apocrifo-' + L.k, s = L.sup === 'papiro' ? 'papiro' : 'pergaminho'; if (!L.sup) L.sup = 'papiro';
      CC.reg(tipo, { rotulo: L.n + (L.tag === 'LIVRO DEUTEROCANÔNICO' ? ' (deuterocanônico)' : ' (apócrifo)'), icone: '📜', cat: 'biblicos', padrao: 'folha', mao: true, nomeMao: L.n.split(' (')[0],
        modelos: { folha: { rotulo: L.n + ' — folha de ' + s + ' esticada', w: 0.24, d: 0.32, h: 0.014, semProto353: true, build: (P, c) => folha(P, c, li) }, rolo: { rotulo: L.n + ' — rolo de ' + s + ' aberto', w: 0.56, d: 0.27, h: 0.042, semProto353: true, build: (P, c) => rolo(P, c, li) }, codice: { rotulo: L.n + ' — códice aberto', w: 0.34, d: 0.24, h: 0.024, semProto353: true, build: (P, c) => codice(P, c, li) } },
        painelExtra: (o) => { const P = passagens(li), r = refDe(o, li); return '<div class="map-panel-section"><div class="map-panel-section-title">📜 ' + esc(L.n) + '</div><label class="map-panel-field"><span>Passagem escrita</span><select data-apr376>' + P.slice(0, 400).map((x) => '<option' + (x === r ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label><button type="button" class="btn secondary sm" data-apl376>🎙️ Ler em foco</button><div style="font-size:11px;opacity:.78;margin-top:6px">' + esc([L.data ? L.data[0].toUpperCase() + L.data.slice(1) + '.' : '', L.nota || '', L.fonte ? 'Fonte: ' + L.fonte + (/\.$/.test(L.fonte) ? '' : '.') : ''].filter(Boolean).join(' ')) + (L.falta || (L.inteiro && L.c) ? '' : ' Tradução própria do aplicativo, menos as citações pedidas.') + '</div></div>'; },
        wireExtra: (pn, o, ctx, salvar) => { const s1 = pn.querySelector('[data-apr376]'), b = pn.querySelector('[data-apl376]'); if (s1) s1.onchange = async () => { if (A.LIVROS[li].falta) await A.carregar(); gravar(o, { apocRef376: s1.value }, salvar); refazer(o); }; if (b) b.onclick = () => narrar(refDe(o, li)); } });
    });
    if (window.FonteLeitura376) FonteLeitura376.carregar();
  })(0);
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 700); return; } const alvo = (m) => { const o = m && m.obj; return o && /^apocrifo-/.test(o.tipo) && m.dist < 3 ? o : null; };
    I.registrar({ id: 'apoc376-ler', prioridade: 12, alvo(m) { const o = alvo(m); if (!o) return null; const li = livroDe(o.tipo); return li < 0 ? null : { rotulo: 'ler ' + refDe(o, li), executar: () => narrar(refDe(o, li)) }; } });
    I.registrar({ id: 'apoc376-outra', prioridade: 11, alvo(m) { const o = alvo(m); if (!o) return null; const li = livroDe(o.tipo); if (li < 0) return null; const P = passagens(li); if (P.length < 2) return null; const pr = P[(P.indexOf(refDe(o, li)) + 1) % P.length]; return { rotulo: 'mostrar ' + pr, executar: async () => { if (A.LIVROS[li].falta) await A.carregar(); gravar(o, { apocRef376: pr }); refazer(o); } }; } });
  })();
  /* a letra precisa estar pronta antes da foto da Galeria */
  window.Preparo376 = window.Preparo376 || {}; A.LIVROS.forEach((L) => { window.Preparo376['apocrifo-' + L.k] = () => (window.FonteLeitura376 ? FonteLeitura376.carregar() : null); });
})();
