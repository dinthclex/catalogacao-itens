/* =====================================================================================================================
 * js/objetos/biblia-leitura-375.js — [375ª E] LEITURA DA BÍBLIA: desfoque do entorno, palavra a palavra, página infinita — window.BibliaLeitura375.
 *
 * Pedido: "O desfoque do entorno deve ser opcional e controlável. Deve ser apenas no entorno do versículo que estiver sendo lido." · "Sobre a
 * leitura indo pelas palavras como no vídeo […] deve ser possível ir avançando assim também como outra opção." · "é um plano infinito com a
 * texto da Bíblia, desfoque do entorno e transição de movimento enquanto se lê." · "Sobre ser como uma página infinita, ter o texto impresso
 * nessa página plana infinita e ir fazendo uma transição de movimento, deve ser uma opção de visualização também."
 *
 * Causa do desfoque que tinha sumido (e das páginas presas no Levítico): o material das páginas era trocado pelo "material do cenário" (Lambert,
 * Basic… do Modo leve/perfil de gráficos); o substituto não tinha o shader do foco nem recebia a página nova. As páginas em foco não são mais
 * trocadas (userData.semShader293 / manterPBR) e o que muda sozinho passou a ser acompanhado (js/shaders-cenario.js).
 *
 * O que faz — duas escolhas que se combinam:
 *   • ONDE se lê (superfície): o livro aberto (as duas páginas, com a curva do papel) ou a PÁGINA INFINITA: um plano de papel sem bordas, com a
 *     referência sublinhada, o trecho em letras grandes, uma coluna, e os versículos vizinhos antes e depois. O texto é desenhado em janelas
 *     de 32 linhas que acompanham a leitura (coordenadas globais: trocar de janela não aparece).
 *   • COMO avança: versículo inteiro (nítido todo ele), linha a linha (a parte nítida cresce com a leitura e a câmera recua devagar) ou
 *     palavra a palavra (bem de perto; só as palavras da vez ficam nítidas e a câmera corre a linha).
 * Sincronia: o navegador avisa cada palavra falada (evento "boundary" da voz) quando a voz é local; sem o aviso, o tempo é estimado pelo tamanho
 * das palavras e pela pontuação, e se ajusta à duração medida nos versículos anteriores.
 * Opções guardadas em localStorage ("biblia.leitura375"). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CH = 'biblia.leitura376', CH0 = 'biblia.leitura375';
  const PAD = { superficie: 'livro', avanco: 'versiculo', desfoque: true, forca: 1, borda: 0.03, escuro: 0.2, realce: 'nao', zoom: 1, giro: true,
    papel: 'auto', luz: 1, sombra: 0.55, longe: 1, tracos: 'apo', fimPlano: true, fimLivro: true, fimLivros: ['Apocalipse'], artes: false, artesLado: 'direita', artesPct: 0.95 };
  let C = null;
  /* [378ª] na página exportada o armazenamento é só da memória: as configurações escolhidas no app vêm no pacote dela */
  const AUT = () => window.ESTUDO_AUTONOMO349, daqui = () => { const A = AUT(); return (A && A.opc && A.opc.cfg) || {}; };
  const cfg = () => { if (!C) { try { C = Object.assign({}, PAD, daqui(), JSON.parse(localStorage.getItem(CH) || localStorage.getItem(CH0) || '{}')); } catch (e) { C = Object.assign({}, PAD); } } return C; };
  const gravar = (p) => { Object.assign(cfg(), p); try { localStorage.setItem(CH, JSON.stringify(C)); } catch (e) { /* ignora */ } };
  const B = () => window.Biblia320, BT = () => window.Biblia320.texto, E3 = () => window.Estudo320;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };

  /* retângulos de um grupo de palavras, um por coluna/página: linhas inteiras (larg = a coluna toda) ou só as palavras */
  function juntar(ws, inteiras) {
    const m = new Map(); ws.forEach((w) => { const k = (w.idx || 0) + ':' + (w.col || 0), x0 = inteiras ? w.cx0 : w.x0, x1 = inteiras ? w.cx1 : w.x1, r = m.get(k); if (r) { r.x0 = Math.min(r.x0, x0); r.x1 = Math.max(r.x1, x1); r.y0 = Math.min(r.y0, w.y0); r.y1 = Math.max(r.y1, w.y1); } else m.set(k, { idx: w.idx, x0, x1, y0: w.y0, y1: w.y1 }); });
    return Array.from(m.values());
  }

  /* ═══════════════════ superfície 1: o livro aberto ═══════════════════ */
  function livro(st, ajuda) {
    const R = () => (st.obj && B().RTS.get(st.obj.id)) || st.rt;
    return {
      tipo: 'livro', preparar() {}, tick() { const r = R(); if (r) { const c = cfg(); r.leitura375 = { pena: c.borda, forca: c.desfoque ? c.forca : 0, escuro: c.escuro, k: c.avanco === 'palavra' ? 9 : 5 }; } },
      async trazer(gi, id) {
        const k = B().aberturaDe(B().idxDe(gi)); if (R().k === k) return true;
        R().focar([], false); R().lidos([]); st.des = this.geral(); if (!await ajuda.espera(0.7, id)) return false; R().irPara(k, { max: 6 });
        if (!await ajuda.ate(() => !R().vira && !R().fila.length && !R()._corr, id, 30)) return false; return ajuda.espera(0.3, id);
      },
      /** o versículo continua na abertura seguinte: vira a folha sem parar a leitura */
      acompanhar(w) { const r = R(); if (r.vira || r._corr) return; const k = B().aberturaDe(w.idx); if (k !== r.k) r.irPara(k, { max: 3 }); },
      palavras: (gi) => B().palavrasDe(gi),
      ponto(w, x, y) { const r = R(); return (w.idx === 2 * r.k - 1 || w.idx === 2 * r.k) ? r.pontoMundo(w.idx, x, y) : null; },
      /* [378ª] versículo que continua na folha seguinte: enquanto ela vira, o foco solta (tudo nítido) e volta quando pousa. Causa: o foco seguia
         ligado e, sem trecho à vista, as duas páginas ficavam borradas e escuras com a folha clara passando por cima. */
      focar(rs, on) { const r = R(); if (on && (r.vira || r._corr)) { r.focar([], false); return; } r.focar(rs, on); }, lidos(rs) { const r = R(); r.lidos(r.vira || r._corr ? [] : rs, cfg().realce === 'nao' ? 0 : 1); },
      dist: (modo, nLin) => R().c.pw * (modo === 'palavra' ? 0.3 : modo === 'linhas' ? cl(0.36 + nLin * 0.028, 0.4, 0.66) : 0.62), yaw: [0, 0], roll: [-0.045, 0.035], tilt: { versiculo: 0.25, linhas: 0.28, palavra: 0.45 },
      geral() { const T = st.T, r = R(); r.grp.updateWorldMatrix(true, false); return { p: r.grp.localToWorld(new T.Vector3(0, r.yb + Math.max(r.hE, r.hD), 0)), d: Math.max(r.c.pw, r.c.ph) * 2.1, roll: 0, tilt: 0.6, yaw: 0 }; },
      dispose() {},
    };
  }

  /* ═══════════════════ superfície 2: a página infinita ═══════════════════ */
  /* unidades: "px" da página (letra de 92 px, linha de 128); 1 px = K metros. y cresce para baixo; a linha n fica em n·LH. */
  const PX = { W: 1480, M: 90, F: 92, LH: 116, NL: 28, K: 0.16 / 1300, SX: 1.17, ESC: 1.4 };   /* SX: letra alargada; ESC: pontos da textura por unidade */
  function infinita(st) {
    const T = st.T, fam = (window.FonteLeitura376 && FonteLeitura376.fam) || 'Georgia, serif', y0m = st.raiz ? st.raiz.position.y : 0; if (st.raiz) st.raiz.visible = false; if (st._mesa365) st._mesa365.visible = false;
    const f0 = PX.F + 'px ' + fam, fi = 'italic ' + PX.F + 'px ' + fam, med = document.createElement('canvas').getContext('2d'); const larg = (t) => med.measureText(t).width * PX.SX;
    let linhas = [], pals = new Map(), jan = null, apoc = false;
    /* [376ª] "Observe a nitidez das imagens vistas de perto. Aprimore a renderização, sem pesar demais no processamento." — três versões do mesmo
       texto: nítida (1,4 ponto por unidade), pouco desfocada e muito desfocada; o ponto da página escolhe entre elas pela distância até o trecho
       lido. Só um canal de cor por ponto (a cor do papel e da tinta sai do shader), então a textura nítida maior ocupa menos memória que antes. */
    const tam = (e) => { const c = document.createElement('canvas'); c.width = Math.round(PX.W * e); c.height = Math.round(PX.NL * PX.LH * e); return c; };
    const texC = (c) => { const t = new T.CanvasTexture(c); t.format = T.RedFormat; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
    const TX = { a: tam(PX.ESC), b: tam(0.5), c: tam(0.16) }; TX.tA = texC(TX.a); TX.tB = texC(TX.b); TX.tC = texC(TX.c);
    /* fibras do papel: ladrilho de 256 pontos calculado uma vez (antes eram três ruídos por ponto da tela, a cada quadro) */
    const FIB = (() => { const n = 256, d = new Uint8Array(n * n), v = new Float32Array(n * n), at = (x, y) => ((y + n) % n) * n + ((x + n) % n); let s = 7; const al = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 1500; i++) { const x = al() * n | 0, y = al() * n | 0, L = 10 + al() * 60 | 0, h = al() < 0.62, k = (al() - 0.5) * 0.5; for (let q = 0; q < L; q++) { const w = k * Math.sin(Math.PI * q / L); v[at(h ? x + q : x, h ? y : y + q)] += w; } }
      for (let i = 0; i < v.length; i++) v[i] += (al() - 0.5) * 0.22; for (let k = 0; k < 90; k++) { const cx = al() * n, cy = al() * n, R = 14 + al() * 34, g = (al() - 0.5) * 0.3; for (let y = -R | 0; y <= R; y++) for (let x = -R | 0; x <= R; x++) { const q = 1 - (x * x + y * y) / (R * R); if (q > 0) v[at(cx + x | 0, cy + y | 0)] += g * q * q; } }
      for (let i = 0; i < v.length; i++) d[i] = cl(128 + v[i] * 110, 0, 255); const t = new T.DataTexture(d, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
    const V4 = (n) => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0)), V3 = () => new T.Vector3();
    const u = { tA: { value: TX.tA }, tB: { value: TX.tB }, tC: { value: TX.tC }, fib: { value: FIB }, jan: { value: new T.Vector4(0, 0, PX.W, PX.NL * PX.LH) }, focos: { value: V4(3) }, lidos: { value: V4(4) }, ativo: { value: 0 }, pena: { value: 90 }, forca: { value: 1 }, longe: { value: 1 }, escuro: { value: 0.5 }, realce: { value: 0 }, cy: { value: 0 }, luz: { value: new T.Vector2(PX.W / 2, 0) }, meiaLuz: { value: 300 }, nivel: { value: 1 }, oval: { value: 0 }, cClaro: { value: V3() }, cSombra: { value: V3() }, cTinta: { value: V3() } };
    const mat = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide,
      vertexShader: 'varying vec2 vP; uniform float cy; void main(){ vP = vec2( position.x / ' + PX.K.toFixed(9) + ' + ' + (PX.W / 2).toFixed(1) + ', -position.y / ' + PX.K.toFixed(9) + ' + cy ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: ['varying vec2 vP; uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC; uniform sampler2D fib; uniform vec4 jan; uniform vec4 focos[3]; uniform vec4 lidos[4]; uniform float ativo, pena, forca, longe, escuro, realce, meiaLuz, nivel, oval; uniform vec2 luz; uniform vec3 cClaro, cSombra, cTinta;',
        'void main(){',
        /* distância até o trecho lido (0 dentro dele), em unidades da página */
        '  float dm = 1e5; for ( int i = 0; i < 3; i ++ ) { vec4 r = focos[ i ]; if ( r.z <= r.x ) continue; vec2 cc = 0.5 * ( r.xy + r.zw ), hh = 0.5 * ( r.zw - r.xy ); dm = min( dm, length( max( abs( vP - cc ) - hh, 0.0 ) ) ); }',
        '  float mk = 1.0 - smoothstep( 0.0, pena, dm ), perto = ativo * forca * ( 1.0 - mk ), muito = ativo * forca * longe * smoothstep( pena * 0.7, pena + 620.0, dm );',
        '  vec2 uv = ( vP - jan.xy ) / jan.zw; uv.y = 1.0 - uv.y; float dentro = step( 0.0, uv.x ) * step( uv.x, 1.0 ) * step( 0.0, uv.y ) * step( uv.y, 1.0 );',
        '  float A = texture2D( tA, uv ).r, Bo = texture2D( tB, uv ).r, Ct = texture2D( tC, uv ).r;',
        '  float L = mix( mix( A, Bo, smoothstep( 0.0, 0.8, perto ) ), Ct, muito ); L = mix( 1.0, L, dentro );',
        '  float li = 0.0; for ( int i = 0; i < 4; i ++ ) { vec4 r = lidos[ i ]; if ( r.z <= r.x ) continue; li = max( li, step( r.x, vP.x ) * smoothstep( r.z + 14.0, r.z - 6.0, vP.x ) * step( r.y, vP.y ) * step( vP.y, r.w ) ); }',
        '  vec3 tinta = mix( cTinta, vec3( 0.60, 0.07, 0.12 ), li * realce );',
        '  float g = texture2D( fib, vP * 0.0021 ).r + 0.6 * texture2D( fib, vP.yx * 0.00071 + 0.37 ).r - 0.8;',
        /* a luz: faixa clara na altura do trecho lido, que cai para a sombra acima e abaixo; "oval" também fecha para os lados */
        '  vec2 q = vP - luz; float fy = smoothstep( meiaLuz + 190.0, meiaLuz - 40.0, abs( q.y ) ), fx = exp( - q.x * q.x / ( 2.0 * 760.0 * 760.0 ) ); float l = fy * mix( mix( 0.86, 1.0, fx ), fx, oval ); l = mix( 1.0, l, ativo );',
        '  vec3 papel = mix( mix( cClaro, cSombra, escuro ), cClaro, l ) * ( 1.0 + 0.11 * g );',
        '  float forcaT = mix( 1.0, 0.86, perto ); vec3 cor = mix( papel, tinta * mix( 1.0, 0.8, escuro * ( 1.0 - l ) ), ( 1.0 - L ) * forcaT ) * nivel;',
        '  gl_FragColor = vec4( pow( clamp( cor, 0.0, 1.0 ), vec3( 2.2 ) ), 1.0 );', '  #include <colorspace_fragment>', '}'].join('\n') });
    /* cores tiradas das imagens de exemplo: papel na luz, papel na sombra e tinta */
    const PAPEIS = { sepia: [[0.86, 0.80, 0.72], [0.20, 0.17, 0.145], [0.14, 0.115, 0.10]], claro: [[0.945, 0.91, 0.855], [0.36, 0.32, 0.28], [0.13, 0.11, 0.10]], verde: [[0.835, 0.86, 0.835], [0.0, 0.16, 0.185], [0.10, 0.14, 0.20]], branco: [[0.97, 0.965, 0.95], [0.33, 0.33, 0.34], [0.09, 0.09, 0.10]] };
    const cores = () => { const c = cfg(), k = c.papel === 'auto' || !PAPEIS[c.papel] ? (apoc ? 'verde' : 'sepia') : c.papel, P = PAPEIS[k]; u.cClaro.value.set(...P[0]); u.cSombra.value.set(...P[1]); u.cTinta.value.set(...P[2]); u.oval.value = k === 'verde' ? 1 : 0; }; cores();
    const malha = new T.Mesh(new T.PlaneGeometry(16, 16), mat); malha.rotation.x = -Math.PI / 2; malha.position.set(0, y0m + 0.002, 0); malha.frustumCulled = false; malha.userData = { semAssar: true, leitura375: true }; st.E.scene.add(malha);
    const alvo = V4(3); let ativoAlvo = 0;

    const comTracos = () => { const t = cfg().tracos; return t === 'sim' || (t !== 'nao' && apoc); };
    function diagramar(L) {
      linhas = []; pals = new Map(); apoc = L[0] >= 100000; cores(); const X = BT(); med.font = f0; const sp = larg(' '); let y = 0;
      const verso = (gi, papel) => {
        const ws = X.tx(gi).trim().split(/\s+/), lista = []; let it = false, x = PX.M, lin = null; const novaL = () => { lin = { y, k: 'v', gi, papel, ws: [] }; linhas.push(lin); y++; x = PX.M; }; novaL();
        ws.forEach((bruto, i) => { const antes = it; for (const ch of bruto) { if (ch === '[') it = true; else if (ch === ']') it = false; } const ital = antes || bruto.indexOf('[') >= 0, t = bruto.replace(/[\[\]]/g, ''); med.font = ital ? fi : f0; const w = larg(t); if (x > PX.M && x + w > PX.W - PX.M) novaL();
          const o = { i, gi, t, ital, x0: x, x1: x + w, y0: lin.y * PX.LH + 8, y1: (lin.y + 1) * PX.LH + 8, cx0: -4000, cx1: 6000, linha: lin.y, col: 0 }; lin.ws.push(o); lista.push(o); x += w + sp; });
        if (papel) pals.set(gi, lista);
      };
      const traco = () => { if (comTracos()) { linhas.push({ y: y + 0.18, k: 'traco' }); y += 0.7; } };
      /* trechos contínuos: cada um com a referência sublinhada, 3 versículos antes e 4 depois; trechos separados ficam mais abaixo na mesma página */
      const tre = []; L.forEach((gi) => { const u0 = tre[tre.length - 1]; if (u0 && u0[u0.length - 1] === gi - 1 && X.lv(gi) === X.lv(gi - 1)) u0.push(gi); else tre.push([gi]); });
      tre.forEach((tr) => {
        const a = tr[0], b = tr[tr.length - 1], l = X.lv(a), viz = (g) => g >= 0 && X.lv(g) === l && X.tx(g);
        for (let g = a - 3; g < a; g++) if (viz(g)) verso(g, false);
        y += 0.85; linhas.push({ y, k: 'ref', t: X.nomeLista(tr) }); y += 1.05; tr.forEach((g) => verso(g, true)); (pals.get(tr[0]) || []).forEach((w) => { w.comRef = true; }); y += 0.6; traco();
        for (let g = b + 1; g <= b + 4; g++) if (viz(g)) verso(g, false);
        y += 16;
      });
    }
    function desenharJanela(l0) {
      const g = TX.a.getContext('2d'), E = PX.ESC; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, TX.a.width, TX.a.height); g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      const letra = (t, x, y) => { g.setTransform(E * PX.SX, 0, 0, E, x * E, y * E); g.fillText(t, 0, 0); g.setTransform(E, 0, 0, E, 0, 0); }; g.setTransform(E, 0, 0, E, 0, 0);
      linhas.forEach((L) => { const yy = (L.y - l0) * PX.LH; if (yy < -PX.LH || yy > PX.NL * PX.LH) return;
        if (L.k === 'traco') { g.fillRect(PX.M - 10, yy, PX.W - 2 * PX.M + 20, 3.2); return; }
        if (L.k === 'ref') { let f = Math.round(PX.F * 0.7); g.font = 'italic ' + f + 'px ' + fam; while (g.measureText(L.t).width * PX.SX > PX.W - 2 * PX.M && f > 24) { f -= 3; g.font = 'italic ' + f + 'px ' + fam; } const w = g.measureText(L.t).width * PX.SX; letra(L.t, PX.M, yy + PX.LH * 0.6); g.fillRect(PX.M - 6, yy + PX.LH * 0.78, comTracos() ? PX.W - 2 * PX.M + 12 : w + 14, 3.6); return; }
        L.ws.forEach((w) => { g.font = w.ital ? fi : f0; letra(w.t, w.x0, yy + PX.LH * 0.8); }); });
      /* as duas versões desfocadas: a segunda nasce da primeira, já pequena */
      const borrar = (c, de, px) => { const h = c.getContext('2d'); h.fillStyle = '#fff'; h.fillRect(0, 0, c.width, c.height); h.imageSmoothingQuality = 'high'; if ('filter' in h) { h.filter = 'blur(' + px + 'px)'; h.drawImage(de, 0, 0, c.width, c.height); h.filter = 'none'; } else { const k = Math.max(2, px * 1.6), p = document.createElement('canvas'); p.width = Math.max(8, c.width / k | 0); p.height = Math.max(8, c.height / k | 0); p.getContext('2d').drawImage(de, 0, 0, p.width, p.height); h.drawImage(p, 0, 0, c.width, c.height); } };
      borrar(TX.b, TX.a, 3.6); borrar(TX.c, TX.b, 3.2);
      TX.tA.needsUpdate = TX.tB.needsUpdate = TX.tC.needsUpdate = true; u.jan.value.set(0, l0 * PX.LH, PX.W, PX.NL * PX.LH); jan = l0; const cy = (l0 + PX.NL / 2) * PX.LH; u.cy.value = cy; malha.position.z = cy * PX.K;
    }
    const mundo = (x, y) => new T.Vector3((x - PX.W / 2) * PX.K, y0m + 0.002, y * PX.K);
    return {
      tipo: 'infinita', malha, linhasDe: () => linhas, u, cores, redesenhar() { const l = st.lista; if (l && l.length) { const j0 = jan; diagramar(l); desenharJanela(j0 == null ? 0 : j0); } },
      preparar(L) { diagramar(L); jan = null; const p = pals.get(L[0]); if (p) desenharJanela(p[0].linha - 9); },
      async trazer(gi) { const p = pals.get(gi); if (!p) return true; const a = p[0].linha, b = p[p.length - 1].linha; if (jan == null || a - 5 < jan || b + 7 > jan + PX.NL) desenharJanela(b - a > 16 ? a - 5 : a - 9); return true; },
      acompanhar(w) { if (w.linha + 6 > jan + PX.NL) desenharJanela(w.linha - 12); },
      palavras: (gi) => pals.get(gi) || [], ponto: (w, x, y) => mundo(x, y),
      focar(rs, on) { ativoAlvo = on ? 1 : 0; if (on) for (let i = 0; i < 3; i++) { const r = rs[i]; if (r) alvo[i].set(r.x0, r.y0, r.x1, r.y1); else alvo[i].set(0, 0, 0, 0); } },
      lidos(rs) { u.realce.value = cfg().realce === 'nao' ? 0 : 1; for (let i = 0; i < 4; i++) { const r = rs[i]; if (r) u.lidos.value[i].set(r.x0, r.y0, r.x1, r.y1); else u.lidos.value[i].set(0, 0, 0, 0); } },
      tick(dt) {
        const c = cfg(), k = 1 - Math.exp(-dt * (c.avanco === 'palavra' ? 8 : 5)); u.ativo.value += (ativoAlvo - u.ativo.value) * k; u.pena.value = (20 + c.borda * 3300) * (c.avanco === 'palavra' ? 0.6 : 1); u.forca.value = c.desfoque ? c.forca : 0; u.longe.value = c.longe; u.escuro.value = c.sombra; u.nivel.value = c.luz;
        u.focos.value.forEach((v, i) => { const a = alvo[i]; if (a.z <= a.x) v.set(0, 0, 0, 0); else if (v.z <= v.x) v.copy(a); else v.lerp(a, k); });
        const f = u.focos.value[0]; if (f.z > f.x) { const xx = f.x < -1000 ? PX.W / 2 : (f.x + f.z) / 2; u.luz.value.x += (xx - u.luz.value.x) * k * 0.5; u.luz.value.y += ((f.y + f.w) / 2 - u.luz.value.y) * k * 0.9; u.meiaLuz.value += (Math.max(150, (f.w - f.y) / 2 + 50) - u.meiaLuz.value) * k; }
      },
      dist: (modo, nLin) => (modo === 'palavra' ? 0.105 : modo === 'linhas' ? cl(0.185 + nLin * 0.0085, 0.2, 0.32) : cl(0.2 + nLin * 0.0065, 0.22, 0.34)), yaw: [0.24, -0.1], roll: [-0.075, 0.03], tilt: { versiculo: 0.42, linhas: 0.4, palavra: 0.72 },
      geral() { const L = st.lista && pals.get(st.lista[0]); const a = L ? L[0].linha : 0; if (u.luz.value.y === 0) u.luz.value.y = a * PX.LH; return { p: mundo(PX.W / 2, (a + 2) * PX.LH), d: 0.36, roll: -0.05, tilt: 0.5, yaw: 0.12 }; },
      dispose() { try { st.E.scene.remove(malha); } catch (e) { /* ignora */ } malha.geometry.dispose(); mat.dispose(); TX.tA.dispose(); TX.tB.dispose(); TX.tC.dispose(); FIB.dispose(); },
    };
  }

  /* ═══════════════════ o palco: monta a cena e narra ═══════════════════ */
  async function palco(api, lista, opc) {
    const o = opc || {}, I = B().interno; await BT().carregar(); if (window.FonteLeitura376) await FonteLeitura376.carregar(); if (!lista || !lista.length) lista = BT().refs('Levítico 10:10');
    const c0 = cfg(), quer = (L) => (L[0] >= 100000 ? 'infinita' : cfg().superficie), inf = quer(lista) === 'infinita';   /* os apócrifos não estão no livro: são lidos na página infinita */
    const div = (css) => { const d = document.createElement('div'); d.style.cssText = css; return d; };
    const vinheta = div('position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 42%,rgba(8,6,4,.45) 78%,rgba(4,3,2,.82) 100%);z-index:2');
    const leg = div('position:absolute;left:14px;top:12px;z-index:3;font:600 14px Georgia,serif;color:#fde68a;text-shadow:0 1px 3px #000;pointer-events:none');
    const sub = div('position:absolute;left:8%;right:8%;bottom:14px;z-index:3;text-align:center;font:16px Georgia,serif;color:#f8fafc;text-shadow:0 1px 4px #000,0 0 8px #000;pointer-events:none;display:none');
    const etq = div('position:absolute;left:12%;bottom:12%;z-index:3;padding:7px 16px;font:600 clamp(13px,1.7vw,22px) "Bahnschrift SemiCondensed","Arial Narrow",system-ui;letter-spacing:.03em;color:#f1f5f4;background:rgba(20,26,28,.62);pointer-events:none;opacity:0;transition:opacity .5s');
    let S = null, quadroCam = () => {};
    const st = await E3().cena3D(api, { tipo: 'biblia', modelo: o.modelo || 'classica', campos: { livroPag: lista[0] >= 100000 ? 2 : B().aberturaDe(B().idxDe(lista[0])), bibliaFoco: true, bibliaPerto: c0.avanco === 'palavra' }, nomesOn: false, hora: 10.5, fov: 34, afastar: 0.9,
      aoMontar: (s) => { const rt = B().RTS.get(s.obj.id); if (rt) { rt.estudo320 = true; s.rt = rt; } I.mesaFoco(s); if (inf && s.raiz) { s.raiz.visible = false; if (s._mesa365) s._mesa365.visible = false; } },
      porQuadro: (dt, E, raiz, s) => { const d = dt || 0.016, r = (s.obj && B().RTS.get(s.obj.id)) || s.rt; if (S) S.tick(d); if (r && !inf) { s.rt = r; r.tick(d); } quadroCam(d, s); } });
    /* [376ª] "como opção de irem aparecendo de acordo com o que está sendo lido no objeto bíblia. Por padrão desabilitado." */
    const arte = div('position:absolute;top:50%;z-index:3;transform:translateY(-50%);pointer-events:none;opacity:0;transition:opacity .9s;background:#efe6d0;padding:9px 9px 7px;box-shadow:0 10px 34px rgba(0,0,0,.6);text-align:center;font:italic 13px Georgia,serif;color:#3f3422;box-sizing:border-box'); let arteN = 0;
    /* [378ª] "Testes todas as configurações": o tamanho era uma parte da largura da tela, cortada pela altura; de 25 % para cima o controle não mudava nada. Agora é uma parte do maior tamanho que cabe. */
    const lugarArte = () => { const c = cfg(), W = api.palco.clientWidth || 800, H = api.palco.clientHeight || 500, im = arte.querySelector('img'), p = im ? im.naturalWidth / im.naturalHeight || 0.8 : 0.8, w = cl(c.artesPct || 0.95, 0.25, 1) * Math.min(W * 0.5, (H * 0.9 - 44) * p + 18); arte.style.width = Math.round(w) + 'px'; arte.style.left = c.artesLado === 'esquerda' ? '2.5%' : 'auto'; arte.style.right = c.artesLado === 'esquerda' ? 'auto' : '2.5%'; };
    const mostrarArte = (gi) => {
      const A = window.ArtesBiblicas376, a = gi != null && cfg().artes && A ? A.doVersiculo(BT(), gi)[0] : null; if (!a) { arteN = 0; arte.style.opacity = 0; return; } if (a.n === arteN) return; arteN = a.n;
      A.imagem(a.n).then((im) => { if (arteN !== a.n || !st0.vivo()) return; const i = new Image(); i.src = im.src; i.style.cssText = 'display:block;width:100%;height:auto;filter:sepia(.25)'; const l = document.createElement('div'); l.style.marginTop = '5px'; l.textContent = a.t + ' (' + a.r + ') · Gustave Doré'; const troca = () => { if (arteN !== a.n) return; arte.replaceChildren(i, l); lugarArte(); arte.style.opacity = 1; }; if (+arte.style.opacity) { arte.style.opacity = 0; setTimeout(troca, 700); } else troca(); }).catch(() => {});
    }; const st0 = { vivo: () => api.vivo };
    [vinheta, leg, sub, etq, arte].forEach((d) => api.palco.appendChild(d));
    api.limpezas.push(() => { B().RTS.forEach((r, id) => { if (r.estudo320 && r.c && r.c.foco) { try { r.dispose(); } catch (e) { /* ignora */ } B().RTS.delete(id); } }); });
    if (!st.rt) { api.texto('3D indisponível.'); return st; }
    st.camLivre = true; st.lista = lista; if (!api._vozPosta375) { api._vozPosta375 = true; try { api.el.querySelector('[data-voz]').checked = true; } catch (e) { /* ignora */ } }
    const T = st.T, cam = st.E.camera3; let sessao = 0, falando = null;
    const ate = (cond, id, max) => new Promise((ok) => { const t0 = performance.now(); const f = () => { if (id !== sessao || !api.vivo || !st.vivo) { ok(false); return; } if (cond() || performance.now() - t0 > (max || 20) * 1000) ok(true); else requestAnimationFrame(f); }; f(); });
    const espera = (s, id) => { const t0 = performance.now(); return ate(() => performance.now() - t0 >= s * 1000, id, s + 1); };
    S = inf ? infinita(st) : livro(st, { ate, espera }); S.preparar(lista); api.limpezas.push(() => S.dispose());
    st.cur = S.geral(); st.des = S.geral(); st.superficie = S;
    quadroCam = (dt, s) => {
      if (!s.cur) return; const D = s.des, k = 1 - Math.exp(-dt * (s.rapida || 2.2)), Q = s.cur, z = 1 / cl(cfg().zoom, 0.4, 3); Q.p.lerp(D.p, k); ['d', 'roll', 'tilt', 'yaw'].forEach((x) => { Q[x] = (Q[x] || 0) + ((D[x] || 0) - (Q[x] || 0)) * k; });
      const d = Q.d * z, e = Q.tilt + 0.55, y = Q.yaw || 0; cam.fov = 34; cam.near = 0.002; cam.far = 50;
      cam.position.set(Q.p.x + Math.sin(y) * Math.cos(e) * d, Q.p.y + Math.sin(e) * d, Q.p.z + Math.cos(y) * Math.cos(e) * d); cam.up.set(0, 1, 0); cam.lookAt(Q.p); cam.rotateZ(cfg().giro ? Q.roll : 0); cam.updateProjectionMatrix();
    };
    const parar = () => { sessao++; E3().calar(); S.focar([], false); S.lidos([]); st.des = S.geral(); leg.textContent = ''; sub.style.display = 'none'; etq.style.opacity = 0; mostrarArte(null); if (st.fim376) { st.fim376.parar(); st.fim376 = null; } };

    /** enquadramento e foco no ponto da leitura: palavra atual (cur), fração dentro dela (f) e do versículo (p) */
    function aplicar(ws, cur, f, p) {
      const c = cfg(), modo = c.avanco, w = ws[cur]; S.acompanhar(w); const lins = [];
      if (modo === 'linhas' && S.tipo === 'infinita') (st._antes375 || []).forEach((q) => { const u0 = lins[lins.length - 1]; if (u0 && u0.linha === q.linha) u0.ws.push(q); else lins.push({ k: 'a' + q.linha, linha: q.linha, ws: [q] }); });   /* as últimas linhas do versículo anterior seguem nítidas até saírem da vista */ ws.forEach((q) => { const k = (q.idx || 0) + ':' + (q.col || 0) + ':' + q.linha; const u0 = lins[lins.length - 1]; if (u0 && u0.k === k) u0.ws.push(q); else lins.push({ k, ws: [q] }); });
      const il = lins.findIndex((l) => l.ws.indexOf(w) >= 0), xAt = lerp(w.x0, w.x1, f), my = (q) => (q.y0 + q.y1) / 2; let rs, alvo, d;
      if (modo === 'palavra') { const L = lins[il].ws, j = L.indexOf(w); rs = juntar(L.slice(Math.max(0, j - 1), j + 2), false); alvo = S.ponto(w, xAt, my(w)); d = S.dist('palavra', 1); }
      else if (modo === 'linhas') { const a = Math.max(0, il - 8), vis = lins.slice(a, il + 1); rs = juntar([].concat(...vis.map((l) => l.ws)), true); if (S.tipo === 'infinita' && rs[0] && lins[a].ws[0].comRef && lins[a].ws[0].i === 0) rs[0].y0 -= PX.LH * 1.25; const m = lins[Math.max(a, Math.round(lerp(a, il, 0.62)))].ws[0]; const mx = (w.cx0 < 0 && S.tipo === 'infinita') ? PX.W / 2 : (w.cx0 + w.cx1) / 2; alvo = S.ponto(m, mx, my(m)); d = S.dist('linhas', vis.length); }
      else { rs = juntar(ws, true); if (S.tipo === 'infinita' && rs[0] && w.comRef) rs[0].y0 -= PX.LH * 1.25;   /* a referência sublinhada também fica nítida */
        /* o versículo pode continuar na outra coluna ou página: a câmera anda dentro do pedaço que está sendo lido, não no vão entre os dois */
        const bl = ws.filter((q) => q.idx === w.idx && q.col === w.col), jb = bl.indexOf(w), pb = bl.length > 1 ? jb / (bl.length - 1) : 0.5, m0 = bl[0], m1 = bl[bl.length - 1], mx = (q) => (S.tipo === 'infinita' ? PX.W / 2 : (q.cx0 + q.cx1) / 2); const a = S.ponto(m0, mx(m0), my(m0)), b = S.ponto(m1, mx(m1), my(m1)); const nb = new Set(bl.map((q) => q.linha)).size; alvo = a && b ? a.clone().lerp(b, nb > 2 ? lerp(0.12, 0.88, pb) : pb) : (a || b); d = S.dist('versiculo', lins.length) * lerp(1.08, 0.92, p); }
      S.focar(rs, true);
      if (c.realce === 'lida') { const ant = [].concat(...lins.slice(0, il).map((l) => l.ws)).filter((q) => q.gi === w.gi), at = lins[il].ws.filter((q) => q.i < w.i), r = juntar(ant, true).slice(-3); r.push({ idx: w.idx, x0: (at[0] || w).x0, x1: xAt, y0: w.y0, y1: w.y1 }); S.lidos(r); } else if (c.realce === 'palavra') S.lidos(ws.filter((q) => q.i === w.i && q.gi === w.gi).map((q) => ({ idx: q.idx, x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }))); else S.lidos([]);
      if (alvo) st.des = { p: alvo, d, roll: lerp(S.roll[0], S.roll[1], p), yaw: c.giro ? lerp(S.yaw[0], S.yaw[1], p) : 0, tilt: S.tilt[modo] || S.tilt.versiculo };
      st.rapida = modo === 'palavra' ? 3.4 : 1.9; st.lendo = { gi: w.gi, cur, modo };
    }

    /* [376ª] "Após terminar a leitura […] Parece ser uma luz de fogo ou de vela. Deve ser opcional esse final após a leitura, por padrão
       habilitado, no modo plano infnito e no modo normal do livro. Deve ser possível configurar quais livros aparece" */
    function finalVela(L, sempre) {
      const c = cfg(); if (!window.BibliaFim376) return Promise.resolve(true); const nl = BT().nomeLivro(L[L.length - 1]);
      if (!sempre && !((S.tipo === 'infinita' ? c.fimPlano : c.fimLivro) !== false && (c.fimLivros || []).indexOf(nl) >= 0)) return Promise.resolve(true);
      if (st.fim376) st.fim376.parar(); const F = st.fim376 = BibliaFim376.tocar(api.palco); return F.fim.then((ok) => { if (st.fim376 === F) st.fim376 = null; return ok; });
    }
    st.arte376 = () => { arteN = 0; if (st.lendo && cfg().artes) mostrarArte(st.lendo.gi); else mostrarArte(null); lugarArte(); };
    st.finalVela = () => finalVela(st.lista, true);
    /* [378ª] "1 Coríntios 13:4" era lido "um Coríntios"; e livro de um capítulo só ("Judas 1:3"), como "Judas um, versículo três" */
    const nomeFalado = (gi) => { const X = BT(), n = X.nome(gi).replace(/^([123]) (\S+)/, (m, d, r) => (/^(Samuel|Reis|Cr[ôó]nicas|Macabeus|Esdras)/.test(r) ? ['Primeiro', 'Segundo', 'Terceiro'] : ['Primeira', 'Segunda', 'Terceira'])[d - 1] + ' ' + r); const um = gi < 100000 && X.dados.livros[X.lv(gi)].c.length === 1; return um ? n.replace(/ 1:(\d+)$/, ', versículo $1') : n.replace(':', ', versículo '); };
    async function narrar(L) {
      parar(); const id = ++sessao; if (!L.length) return; api._listaFoco375 = L; if (quer(L) !== S.tipo) { api._refFoco = BT().nomeLista(L); api.trocar(api.aba); return; } st.lista = L; S.preparar(L); leg.textContent = '📖 ' + BT().nomeLista(L);
      try { const nm = BT().nomeLista(L), cab = api.el.querySelector('.cab > b'), ab = api.el.querySelector('[data-aba="foco"]'); if (cab && /Narração em foco/.test(cab.textContent)) cab.textContent = '🎙️ Narração em foco — ' + nm; if (ab) { ab.textContent = '📖 ' + nm; ab.title = nm; } const inp = api.ctl.querySelector('input[type=text]'); if (inp && document.activeElement !== inp) inp.value = nm; } catch (e) { /* ignora */ }
      st.des = S.geral(); if (!await espera(0.6, id)) return; const X = BT(), V = { t: (g) => X.tx(g), c: (g) => X.cp(g), l: (g) => X.lv(g) }; if (L[0] >= 100000) { etq.textContent = Apocrifos376.tag(L[0]); etq.style.opacity = 1; }
      for (let i = 0; i < L.length; i++) {
        /* [378ª] trocar de aba durante a narração calava só o versículo em curso; no seguinte a voz voltava, com a aba escondida. Agora a leitura para e,
           ao voltar para a aba, recomeça do versículo em que estava. */
        if (api.oculta && !await ate(() => !api.oculta, id, 1e7)) return;
        const gi = L[i]; if (!await S.trazer(gi, id)) return; const ws = S.palavras(gi); if (!ws.length) continue; mostrarArte(gi); st._antes375 = i > 0 && L[i - 1] === gi - 1 ? [].concat(...L.slice(Math.max(0, i - 3), i).map((g) => S.palavras(g))) : [];
        const texto = BT().limpo(V.t(gi)).trim(), pref = i === 0 || V.c(gi) !== V.c(L[i - 1]) || V.l(gi) !== V.l(L[i - 1]) ? nomeFalado(gi) + '. ' : '', fala = pref + texto, n0 = pref ? pref.trim().split(/\s+/).length : 0;
        /* tempo: peso de cada palavra = letras + pausa da pontuação; o começo (referência falada) tem o seu próprio peso */
        const toks = texto.split(/\s+/), peso = toks.map((t) => t.length + 1.6 + (/[.!?]["”']?$/.test(t) ? 7 : /[,;:]$/.test(t) ? 3.5 : 0)), pp = pref.length ? pref.length + 6 : 0; const ac = [pp]; peso.forEach((x) => ac.push(ac[ac.length - 1] + x)); const tot = ac[ac.length - 1];
        const ini = []; { let q = pref.length; toks.forEach((t) => { q = fala.indexOf(t, q); ini.push(q); q += t.length; }); }
        /* [378ª] a velocidade medida de cada voz fica guardada: com voz que não avisa as palavras (as da internet), o 1º versículo andava até 5 palavras fora */
        const nVoz = api.voz() && E3().vozPt ? (E3().vozPt() || { name: 'padrão' }).name : ''; if (nVoz && st.vozCal378 !== nVoz) { st.vozCal378 = nVoz; try { st.cal375 = +(JSON.parse(localStorage.getItem('biblia.voz.ritmo378') || '{}')[nVoz]) || 0; } catch (e) { st.cal375 = 0; } }
        const est = Math.max(2.2, tot / 13.4 / (st.rate || 1)) * (st.cal375 || 1); void n0;
        /* [378ª] palavra dividida no fim da linha: dois pedaços com o mesmo número; a parte já falada da palavra escolhe o pedaço */
        const PD = []; ws.forEach((w, q) => { (PD[w.i] = PD[w.i] || []).push(q); });
        const foco = (n, f, p) => { const l = PD[Math.min(n, PD.length - 1)] || [ws.length - 1]; let q = l[0]; if (l.length > 1) { q = l.find((x) => f <= ws[x].u1); if (q == null) q = l[l.length - 1]; const w = ws[q]; f = cl((f - w.u0) / Math.max(1e-3, w.u1 - w.u0), 0, 1); } aplicar(ws, q, f, p); };
        sub.textContent = texto; sub.style.display = st.legenda ? 'block' : 'none'; foco(0, 0, 0); st.rapida = 2.8; if (!await espera(i === 0 ? 1.4 : 0.55, id)) return;
        /* [378ª] "se a narração inicia no momento certo" — o relógio da animação começava na ORDEM de falar, e a voz do navegador leva de 0,1 s a alguns
           segundos para sair: nesse tempo o foco já corria as palavras (do 2º versículo em diante, sem a referência falada na frente, chegava à 3ª ou
           4ª) e depois ficava parado, esperando a voz alcançar. Passados 1,5 s sem voz, o versículo seguia mudo até o fim. Agora: enquanto a voz não
           começa, o foco espera no começo do versículo; quando ela começa (mesmo atrasada), o relógio parte dali. Sem voz no computador, ou se ela
           falhar, segue pelo tempo estimado. Se o navegador engolir o aviso de "terminou" (acontece com as vozes pela internet), o fim é notado
           pelo próprio sintetizador. */
        let acabou = false, iniciou = 0, fimT = 0, idxB = -1, tB = 0, falhou = false; falando = api.voz() ? E3().falar(fala, { rate: st.rate || 1, voz: true, fim: () => { acabou = true; fimT = performance.now(); } }) : null;
        const u = falando && falando.u; if (u) try { u.onstart = () => { iniciou = performance.now(); }; u.onerror = () => { falhou = true; }; u.onboundary = (e) => { if (e.name && e.name !== 'word') return; const ci = e.charIndex; let k = -1; for (let j = 0; j < ini.length && ini[j] <= ci + 1; j++) k = j; if (k >= 0) { idxB = k; tB = performance.now(); } }; } catch (e) { /* ignora */ }
        const vozes = () => { try { return speechSynthesis.getVoices().length; } catch (e) { return 0; } }, falando378 = () => { try { return speechSynthesis.speaking || speechSynthesis.pending; } catch (e) { return false; } };
        const t0 = performance.now(); let cur = 0, base = u ? 0 : t0, comVoz = false; st.tempo378 = { gi, ordem: t0, inicio: 0, fim: 0 };
        let saiu = false; const okL = await ate(() => {
          const ag = performance.now(); if (api.oculta) { saiu = true; return true; } if (iniciou && !comVoz && !falhou) { comVoz = true; base = iniciou; cur = 0; idxB = tB >= iniciou ? idxB : -1; st.tempo378.inicio = iniciou; }
          if (comVoz && (falhou || !api.voz())) { comVoz = false; iniciou = 0; idxB = -1; base = ag - (ac[cur] / tot) * est * 1000; acabou = false; falhou = true; }   /* a voz foi desligada no meio: continua de onde estava, pelo tempo */
          if (!base) { if (!falhou && api.voz() && ag - t0 < (vozes() ? 6000 : 1500)) { foco(0, 0, 0); return false; } base = ag; }
          const t = (ag - base) / 1000; let x = cl(t / est, 0, 1) * tot;
          if (idxB >= 0) { x = Math.min(ac[idxB] + (ag - tB) / 1000 * tot / est, ac[Math.min(ac.length - 1, idxB + 1)]); }   /* a voz avisou a palavra: segue a voz */
          while (cur < toks.length - 1 && ac[cur + 1] <= x) cur++; if (idxB >= 0) cur = cl(idxB, 0, toks.length - 1); foco(cur, cl((x - ac[cur]) / Math.max(1e-3, ac[cur + 1] - ac[cur]), 0, 1), cl((x - pp) / Math.max(1, tot - pp), 0, 1));
          if (!comVoz) return t >= est; if (!acabou && t > 0.8 && !falando378()) { acabou = true; fimT = ag; } return acabou || t > est * 2.2 + 3;
        }, id, est * 2.4 + 14);
        st.tempo378.fim = performance.now(); if (!okL || id !== sessao) return; if (saiu) { i--; continue; } if (comVoz && fimT - iniciou > 2600) { st.cal375 = cl((st.cal375 || 1) * ((fimT - iniciou) / 1000 / est), 0.6, 1.9); if (nVoz) try { const g = JSON.parse(localStorage.getItem('biblia.voz.ritmo378') || '{}'); g[nVoz] = +st.cal375.toFixed(3); localStorage.setItem('biblia.voz.ritmo378', JSON.stringify(g)); } catch (e) { /* ignora */ } }
        if (!await espera(i === L.length - 1 ? 1.2 : 0.3, id)) return;
      }
      S.focar([], false); S.lidos([]); st.des = S.geral(); st.rapida = 1.6; sub.style.display = 'none'; st.lendo = null; etq.style.opacity = 0; mostrarArte(null); if (await finalVela(L) === false || id !== sessao) return; if (o.aoFim) try { o.aoFim(); } catch (e) { /* ignora */ }
    }
    api.limpezas.push(parar); st.narrar = (L) => narrar(L); st.parar = parar;
    if (!o.semControles) controles(api, st, narrar, parar, sub, lista);
    api.texto(inf ? 'A <b>página infinita</b>: o texto corre numa coluna só, num plano de papel sem bordas, com a referência sublinhada e os versículos vizinhos antes e depois. O que está sendo lido fica nítido; o entorno perde a nitidez aos poucos. A câmera acompanha a leitura.'
      : 'A Bíblia aberta na página do versículo, com as <b>duas páginas inteiras</b> e a curva do papel. O que está sendo lido fica nítido e o entorno, desfocado; a câmera chega perto, acompanha a leitura e se afasta no fim. Em outra abertura, as folhas viram.');
    if (o.auto !== false) setTimeout(() => { if (api.vivo && st.vivo) narrar(lista); }, 500);
    return st;
  }

  function controles(api, st, narrar, parar, sub, lista) {
    const c = cfg(), box = document.createElement('div'); box.style.cssText = 'display:inline-flex;gap:6px;align-items:center';
    box.innerHTML = '<input type="text" value="' + esc(BT().nomeLista(lista)) + '" style="width:170px;background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px 6px" title="Ex.: Levítico 10:10 · Lv 10:8-11 · João 3:16; Sl 23:1-3">'; api.ctl.appendChild(box); const inp = box.querySelector('input');
    const ler = () => { const L = BT().refs(inp.value); if (!L.length) { toast('Referência não encontrada (ex.: Levítico 10:10)', 'warning'); return; } narrar(L); };
    const remontar = () => { const L = BT().refs(inp.value); api._refFoco = inp.value; api._listaFoco375 = L.length ? L : st.lista; api.trocar(api.aba); };
    const ini = E3().controles(api, [
      ['botao', '🎙️ Narrar', ler], ['botao', '⏹', () => parar(), 'Parar'],
      ['botao', 'Exemplos ▾', (e) => window.BibliaRefs376.abrirExemplos(BT(), e.currentTarget, (v) => { inp.value = v; ler(); }), 'Referências prontas, separadas por livro (Bíblia e apócrifos)'],
      ['select', 'Voz', [['1', 'normal'], ['0.85', 'pausada'], ['1.15', 'rápida']], String(api._rate375 || 1), (v) => { st.rate = api._rate375 = +v; }],
      ['check', 'legenda', !!api._leg375, (v) => { st.legenda = api._leg375 = v; sub.style.display = v && sub.textContent ? 'block' : 'none'; }],
      ['botao', '⛶ Tela cheia', () => { const el = api.palco; try { if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); } catch (e) { /* ignora */ } }]]);
    void ini; st.rate = api._rate375 || 1; st.legenda = !!api._leg375;
    const l2 = document.createElement('div'); l2.style.cssText = 'flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid #1e293b;padding-top:6px;white-space:nowrap'; l2.className = 'lt375'; if (!document.getElementById('lt375-css')) { const s = document.createElement('style'); s.id = 'lt375-css'; s.textContent = '.e320 .ctl .lt375 input[type=range]{width:96px}'; document.head.appendChild(s); } api.ctl.appendChild(l2); const A2 = { ctl: l2 };
    const pct = (v) => Math.round(v * 100) + ' %'; let nF, nB;
    const N = E3().controles(A2, [
      ['select', 'Ler em', [['livro', 'livro aberto'], ['infinita', 'página infinita']], c.superficie, (v) => { gravar({ superficie: v }); remontar(); }],
      ['select', 'Avançar por', [['versiculo', 'versículo inteiro'], ['linhas', 'linha a linha'], ['palavra', 'palavra a palavra']], c.avanco, (v) => { const troca = c.superficie === 'livro' && (v === 'palavra') !== (c.avanco === 'palavra'); gravar({ avanco: v }); if (troca) remontar(); }],
      ['check', 'desfocar o entorno', c.desfoque !== false, (v) => { gravar({ desfoque: v }); apagar(); }],
      ['range', 'Desfoque', 0.1, 1, 0.05, c.forca, (v) => gravar({ forca: v }), pct],
      ['range', 'Transição', 0.01, 0.2, 0.005, c.borda, (v) => gravar({ borda: v }), (v) => (v < 0.02 ? 'curta' : v < 0.07 ? 'suave' : 'larga')],
      ['range', 'Escurecer o entorno', 0, 0.7, 0.05, c.escuro, (v) => gravar({ escuro: v }), pct],
      ['select', 'Tinta vermelha', [['nao', 'não'], ['palavra', 'na palavra da vez'], ['lida', 'no que já foi lido']], c.realce, (v) => gravar({ realce: v })],
      ['range', 'Aproximação', 0.5, 2.2, 0.05, c.zoom, (v) => gravar({ zoom: v }), (v) => (Math.round(v * 100) / 100).toLocaleString('pt-BR') + '×'],
      ['check', 'câmera gira de leve', c.giro !== false, (v) => gravar({ giro: v })]]);
    /* [376ª] luz, sombra, papel e traços da página infinita ("Esses níveis devem ser configuráveis") e o final com luz de vela */
    const inf = st.superficie.tipo === 'infinita', S = st.superficie, vz = N[5].querySelector('input'); void vz; if (inf) N[5].style.display = 'none';
    const P = inf ? E3().controles(A2, [
      ['select', 'Papel', [['auto', 'automático (sépia; verde-azulado nos apócrifos)'], ['sepia', 'sépia'], ['claro', 'sépia claro'], ['verde', 'verde-azulado'], ['branco', 'branco']], c.papel, (v) => { gravar({ papel: v }); S.cores(); }],
      ['range', 'Luz', 0.6, 1.3, 0.05, c.luz, (v) => gravar({ luz: v }), pct],
      ['range', 'Sombra do entorno', 0, 1, 0.05, c.sombra, (v) => gravar({ sombra: v }), pct],
      ['range', 'Desfoque ao longe', 0, 1, 0.05, c.longe, (v) => gravar({ longe: v }), pct],
      ['select', 'Traços horizontais', [['apo', 'só nos apócrifos'], ['sim', 'sempre'], ['nao', 'nunca']], c.tracos, (v) => { gravar({ tracos: v }); S.redesenhar(); }]]) : [];
    const campoFim = inf ? 'fimPlano' : 'fimLivro';
    const Fv = E3().controles(A2, [['check', 'final com luz de vela', c[campoFim] !== false, (v) => { gravar({ [campoFim]: v }); fimL(); }], ['botao', 'Livros com esse final ▾', (e) => window.BibliaFim376.escolherLivros(BT(), e.currentTarget, cfg().fimLivros || [], (l) => gravar({ fimLivros: l })), 'Depois da leitura de quais livros o final aparece'], ['botao', '▶ Ver o final', () => { parar(); st.finalVela(); }, 'Mostra o final agora']]);
    const fimL = () => { Fv[1].disabled = cfg()[campoFim] === false; Fv[1].style.opacity = Fv[1].disabled ? 0.45 : 1; }; fimL();
    const Av = E3().controles(A2, [['check', 'gravuras conforme a leitura', !!c.artes, (v) => { gravar({ artes: v }); arteL(); st.arte376(); }], ['select', 'Gravura à', [['direita', 'direita'], ['esquerda', 'esquerda']], c.artesLado || 'direita', (v) => { gravar({ artesLado: v }); st.arte376(); }], ['range', 'Tamanho da gravura', 0.25, 1, 0.01, c.artesPct || 0.95, (v) => { gravar({ artesPct: v }); st.arte376(); }, pct]]);
    Av[0].title = 'Cem gravuras de Gustave Doré (domínio público): cada uma aparece quando a leitura chega à passagem dela'; if (AUT() && !daqui().artes) { const i = Av[0].querySelector('input'); i.disabled = true; Av[0].style.opacity = 0.45; Av[0].title = 'As cem gravuras (13 MB) não vieram nesta página: para trazê-las, ligue esta opção no app antes de exportar'; } const arteL = () => { const on = !!cfg().artes; [Av[1], Av[2]].forEach((n) => { n.style.opacity = on ? 1 : 0.45; const i = n.matches('input,select') ? n : n.querySelector('input,select'); if (i) i.disabled = !on; }); }; arteL();
    nF = N[3]; nB = N[4]; const nZ = N[7];
    nF.title = 'Quanto o entorno perde a nitidez'; nB.title = 'Largura da passagem entre o nítido e o desfocado'; nZ.title = 'Também com a roda do mouse sobre a imagem';
    const apagar = () => { const off = cfg().desfoque === false; [nF, nB].concat(P[3] ? [P[3]] : []).forEach((n) => { n.style.opacity = off ? 0.45 : 1; n.querySelector('input').disabled = off; }); }; apagar();
    const aprox = (f) => { const z = cl(cfg().zoom * f, 0.5, 2.2); gravar({ zoom: z }); nZ._set(z); };
    const cv = api.palco.querySelector('canvas'); if (cv) cv.addEventListener('wheel', (e) => aprox(e.deltaY > 0 ? 1 / 1.08 : 1.08));
    /* [378ª] "Ao entrar em algum modo especial […] sempre deve ficar aparecendo na tela todos os botões e meios de interação […] Além de como sair dele." —
       em tela cheia só a imagem ficava na tela: parar, ler de novo, aproximar e sair dependiam de saber a tecla */
    { const palco = api.palco, b = document.createElement('div'); b.className = 'cheia378'; b.style.cssText = 'position:absolute;right:12px;top:10px;z-index:5;display:none;gap:6px;align-items:center;font:12.5px system-ui;color:#e2e8f0';
      const bt = (t, tit, f) => { const n = document.createElement('button'); n.type = 'button'; n.textContent = t; n.title = tit; n.style.cssText = 'background:rgba(15,23,42,.78);color:inherit;border:1px solid #64748b;border-radius:8px;padding:5px 10px;font:inherit;cursor:pointer'; n.onclick = f; b.appendChild(n); return n; };
      bt('🎙️ Ler do começo', 'Narra o trecho desde o primeiro versículo', () => narrar(st.lista)); bt('⏹ Parar', 'Para a narração', () => parar()); bt('➖', 'Afastar (ou a roda do mouse)', () => aprox(1 / 1.15)); bt('➕', 'Aproximar (ou a roda do mouse)', () => aprox(1.15)); bt('✕ Sair da tela cheia (Esc)', 'Volta para a janela do estudo', () => { try { document.exitFullscreen(); } catch (e) { /* ignora */ } });
      palco.appendChild(b); const ve = () => { b.style.display = document.fullscreenElement === palco ? 'flex' : 'none'; }; document.addEventListener('fullscreenchange', ve); api.limpezas.push(() => document.removeEventListener('fullscreenchange', ve)); }
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ler(); });
  }

  window.BibliaLeitura375 = { palco, cfg, gravar, PAD };
})();
