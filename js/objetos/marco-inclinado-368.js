/* =====================================================================================================================
 * js/objetos/marco-inclinado-368.js — [368ª rodada, lote 2] MARCO COMEMORATIVO INCLINADO (prisma de seção quadrada "deitado", oco por dentro,
 * placa em tronco de pirâmide na ponta, contorno em relevo com cantos arredondados) — novo modelo do objeto 'marco-comemorativo364'.
 *
 * Pedido (verbatim, resumido): "É um marco inclinado. A medida visível acima do chão da parte de trás (maior das medidas visíveis da pedra) é de
 * 235cm. A seção transversal é de 60,2cm x 60,2cm. A chapa metálica é um tronco de pirâmide com as medidas da base maior (em baixo) são de
 * 57,5cm x 57,5cm e as medidas da base menor (em cima) são de 57,1cm x 57,1cm. A inscrição de 14 linhas com a medida [...] vertical sendo
 * 17,3cm. [...] Os textos das placas desses objetos ('marco comemorativo') devem poder ser editados. [...] a estrutura é oca por dentro da pedra
 * [...] Pesquise [...] qual a espessura que geralmente é aplicada aos 4 lados dessa pedra, aplique de modo que seja possível ver por dentro
 * quando o personagem está com a gravidade desligada [...] Coloque também o contorno em relevo que tem próximo das bordas da placa. Perceba que
 * os cantos são arredondados." Fotos: /mnt/project-files/rodada-368/anexos/marco comemorativo/.
 *
 * Como ficou (pelas fotos): o prisma está girado 45° no próprio eixo (uma aresta em cima, outra embaixo — a placa aparece como um losango) e o
 * eixo sobe para a frente com a inclinação escolhida (padrão 35°); a ponta de cima é cortada em esquadro com o eixo e leva a placa. A aresta
 * de cima mede 235 cm do chão até a ponta (a "maior medida visível"); o resto do prisma continua enterrado (20 cm abaixo do chão na aresta
 * mais alta). Oco: 4 paredes de concreto (padrão 8 cm — ver a nota de pesquisa 247) e as duas pontas fechadas; as paredes são sólidos com as
 * faces dos dois lados, então, voando por dentro (gravidade desligada), vê-se o interior.
 * Placa: tronco de pirâmide 57,5 → 57,1 cm (altura 1,2 cm), contorno em relevo de cantos arredondados (geometria de verdade, 2 mm), brasão e a
 * inscrição em relevo (textura + bump). O texto é o do próprio objeto (obj.marco364.corpo / título / data — os mesmos campos da janela de
 * propriedades, "✍️ Inscrição"); as quebras de linha digitadas são respeitadas e o bloco ocupa a altura escolhida (padrão 17,3 cm para 14 linhas).
 * Campos novos em obj.marco364: ladoVis (cm, 235), secao (cm, 60,2), parede (cm, 8), alturaTexto (cm, 17,3), oco (true).
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPO = 'marco-comemorativo364', MOD = 'inclinado368';
  const TEXTO_UFRGS = 'Aos vinte e sete dias do mês de setembro de mil novecentos\ne oitenta e cinco, no Governo do Presidente José Sarney, tendo por\nMinistro da Educação o Senador Marco Maciel, foram inaugurados, no\nCampus do Vale da Universidade Federal do Rio Grande do Sul, os prédios do\nInstituto de Física e do Instituto de Matemática. As fundações foram lançadas na\nadministração do Professor Homero Só Jobim, Implementando-se as edificações na\ngestão do Professor Earle Diniz Macarthy Moreira: O desenvolvimento\ne conclusão das obras transcorreram sob o reitorado do Professor Francisco\nLuis dos Santos Ferraz, no qual exercem a Pró-Reitoria de\nAdministração o Engenheiro Luiz Carlos Ribeiro Bortolini, sendo\nCoordenador do Escritório Técnico do Campus o Arquiteto Cyrillo\nSevero Crestani; Diretor do Instituto de Física o Professor\nEdemundo da Rocha Vieira e Diretor do Instituto de\nMatemática o Professor Luiz Severo Dantas.';
  const PAD = { inc: 35, ladoVis: 235, secao: 60.2, parede: 8, alturaTexto: 17.3, oco: true, metal: 'bronze', tempoMetal: 0.55, tempoPedra: 0.6, pedra: 'concreto', brasao: 'brasao', titulo: '', corpo: TEXTO_UFRGS, data: '' };
  const num = (v, d, a, b) => { const n = +String(v == null ? '' : v).replace(',', '.'); return Number.isFinite(n) && v !== '' ? Math.max(a, Math.min(b, n)) : d; };
  function cfg(o) {
    const base = window.Marco364 ? Marco364.cfg(o) : {}, m = (o && o.marco364) || {};
    const c = Object.assign({}, base);
    Object.keys(PAD).forEach((k) => { if (m[k] === undefined) c[k] = PAD[k]; });
    /* [371ª] "no campo 'Inclinação do eixo', deve poder variar de 0 a 180 e ir para valores negativos 0 a -180. Deve haver apenas uma configuração
       para a inclinação. O outro campo ('Inclinação do topo (20-60°)') parece ser ambíguo." — CAUSA: os dois campos gravavam a MESMA chave
       (marco364.inc), mas o valor passava antes pelo cfg do marco antigo, que o prendia em 20–60°: o "eixo" (10–80°) nunca saía de 20–60.
       Agora a inclinação vem crua de obj.marco364.inc e vai de −180° a 180°; o campo do topo some neste modelo. */
    c.inc = num(m.inc === undefined ? PAD.inc : m.inc, 35, -180, 180); c.ladoVis = num(c.ladoVis, 235, 30, 2000); c.secao = num(c.secao, 60.2, 10, 400); c.parede = num(c.parede, 8, 1, c.secao / 2 - 0.5);
    c.alturaTexto = num(c.alturaTexto, 17.3, 1, 200); c.oco = c.oco !== false;
    return c;
  }
  /* medidas derivadas (em metros), no quadro do eixo: Y = eixo (0 = face da placa), z local −  = aresta de cima
     [371ª] geral para −180° a 180°: o eixo gira em torno do X (rx = 90° − inc). Com o eixo subindo (seno ≥ sen 10°) a aresta mais alta corta o
     chão a "ladoVis" da ponta e o prisma continua 20 cm abaixo do chão (como antes); deitado (perto de 0°/180°) ou com a placa para baixo
     (negativos), o prisma fica APOIADO no chão pelo ponto mais baixo, sem parte enterrada. Largura/profundidade/altura = a parte acima do chão. */
  function geom(c) {
    const th = c.inc * Math.PI / 180, s = c.secao / 100, h = s / Math.SQRT2, Lv = c.ladoVis / 100, sn = Math.sin(th), cs = Math.cos(th);
    const sobe = sn >= Math.sin(10 * Math.PI / 180), L = sobe ? Lv + 0.2 / sn : Lv, rx = Math.PI / 2 - th, sr = Math.sin(rx), cr = Math.cos(rx);
    const rot = (x, y, z) => [x, y * cr - z * sr, y * sr + z * cr];
    const sec = [[h, 0], [-h, 0], [0, h], [0, -h]], P0 = sec.map(([x, z]) => rot(x, 0, z)), P1 = sec.map(([x, z]) => rot(x, -L, z));
    const Ey = sobe ? Lv * sn - h * Math.abs(cs) : -Math.min(...P0.concat(P1).map((p) => p[1]));
    /* contorno da parte acima do chão: arestas longas cortadas em y = 0 */
    const pts = []; for (let i = 0; i < 4; i++) { const a = P0[i], b = P1[i], ya = a[1] + Ey, yb = b[1] + Ey; if (ya >= -1e-6) pts.push([a[0], ya, a[2]]); if (yb >= -1e-6) pts.push([b[0], yb, b[2]]); if ((ya > 0) !== (yb > 0) && Math.abs(ya - yb) > 1e-9) { const k = ya / (ya - yb); pts.push([a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k]); } }
    const zs = pts.map((p) => p[2]), ys = pts.map((p) => p[1]), zmin = Math.min(...zs), zmax = Math.max(...zs);
    return { th, s, h, Lv, Ey, L, rx, Ez: -(zmin + zmax) / 2, larg: s * Math.SQRT2, prof: Math.max(0.01, zmax - zmin), alt: Math.max(0.01, Math.max(...ys)), nrm: [0, sn, cs] };
  }

  /* ─────────────── textura da placa (losango inscrito no quadrado; v = 1 é a ponta de cima) ─────────────── */
  const CACHE = new Map();
  function placaTex(T, c, r) {
    const P = window.Marco364 ? Marco364.pbr(c) : { fundo: '#3b2818', rel: '#d68a47', rugF: 0.7, rugR: 0.25 };
    const k = [c.metal, c.tempoMetal, c.brasao, c.titulo, c.corpo, c.data, c.alturaTexto, r.toFixed(4)].join('|'); if (CACHE.has(k)) return CACHE.get(k);
    const N = 2048, pxm = N / (2 * r), mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = N; return cv; };
    const cor = mk(), bump = mk(), gC = cor.getContext('2d'), gB = bump.getContext('2d');
    gC.fillStyle = P.fundo; gC.fillRect(0, 0, N, N); gB.fillStyle = '#000'; gB.fillRect(0, 0, N, N);
    let sd = 7; const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return ((sd >>> 0) % 10000) / 10000; };
    for (let i = 0; i < 5000; i++) { gC.fillStyle = 'rgba(0,0,0,' + (0.03 + rnd() * 0.05) + ')'; gC.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 6, 2 + rnd() * 6); }   /* fundição (areia) */
    const ambos = (fn) => [[gC, P.rel], [gB, '#fff']].forEach(([g, col]) => { g.save(); g.fillStyle = g.strokeStyle = col; fn(g); g.restore(); });
    /* brasão (escudo com "AΩ" e a tocha em cima), acima do texto */
    const cx = N / 2, ic = 0.095 * pxm, yTxt = N * 0.5 - (c.alturaTexto / 100) * pxm * 0.42, yb = yTxt - ic * 1.25;
    if (c.brasao && c.brasao !== 'nenhum') ambos((g) => {
      const w = ic * 0.78, y0 = yb - ic * 0.5; g.lineWidth = Math.max(3, ic * 0.045);
      g.beginPath(); g.moveTo(cx - w / 2, y0); g.lineTo(cx + w / 2, y0); g.lineTo(cx + w / 2, y0 + ic * 0.55); g.quadraticCurveTo(cx + w / 2, y0 + ic * 0.9, cx, y0 + ic); g.quadraticCurveTo(cx - w / 2, y0 + ic * 0.9, cx - w / 2, y0 + ic * 0.55); g.closePath(); g.stroke();
      g.strokeRect(cx - w * 0.36, y0 + ic * 0.08, w * 0.72, ic * 0.26); g.font = 'bold ' + Math.round(ic * 0.22) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Α Ω', cx, y0 + ic * 0.21);
      g.beginPath(); g.moveTo(cx - w * 0.3, y0 + ic * 0.55); g.lineTo(cx, y0 + ic * 0.42); g.lineTo(cx + w * 0.3, y0 + ic * 0.55); g.lineTo(cx, y0 + ic * 0.8); g.closePath(); g.stroke();   /* losango (livro aberto) */
      g.fillRect(cx - ic * 0.03, y0 - ic * 0.2, ic * 0.06, ic * 0.2); g.beginPath(); g.ellipse(cx, y0 - ic * 0.27, ic * 0.07, ic * 0.11, 0, 0, 6.283); g.fill();   /* tocha */
    });
    /* inscrição: linhas como digitadas; o bloco (topo da 1ª linha → pé da última) mede alturaTexto */
    const linhas = [c.titulo].filter(Boolean).concat(String(c.corpo || '').split('\n')).concat([c.data].filter(Boolean));
    const n = Math.max(1, linhas.length), hb = (c.alturaTexto / 100) * pxm, passo = hb / (n - 0.18 + 0.0001), fs = passo / 1.2;
    ambos((g) => { g.font = 'bold ' + fs.toFixed(1) + 'px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      linhas.forEach((l, i) => { const wMax = 2 * r * pxm * 0.7; let f = fs; g.font = 'bold ' + f.toFixed(1) + 'px "Arial Narrow", Arial, sans-serif'; while (g.measureText(l).width > wMax && f > 6) { f *= 0.95; g.font = 'bold ' + f.toFixed(1) + 'px "Arial Narrow", Arial, sans-serif'; } g.fillText(l, cx, yTxt + i * passo); }); });
    /* tempo: pátina nos fundos */
    const t = +c.tempoMetal || 0, pat = window.Marco364 && Marco364.METAIS[c.metal] ? Marco364.METAIS[c.metal].patina : '#4f9a86';
    if (t > 0.01) { gC.save(); for (let i = 0; i < 14000 * t; i++) { gC.fillStyle = pat; gC.globalAlpha = (0.08 + rnd() * 0.25) * t; gC.beginPath(); gC.arc(rnd() * N, rnd() * N, 1 + rnd() * 6, 0, 6.283); gC.fill(); } gC.restore(); }
    const tx = (cv) => { const x = new T.CanvasTexture(cv); x.anisotropy = 8; if ('colorSpace' in x && T.SRGBColorSpace) x.colorSpace = T.SRGBColorSpace; return x; };
    const out = { cor: tx(cor), bump: new T.CanvasTexture(bump), P };
    if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value); CACHE.set(k, out); return out;
  }
  function matConcreto(engine, c) {
    const T = engine.THREE, k = 'mc368|' + c.tempoPedra; if (CACHE.has(k)) return CACHE.get(k);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#8f8b84'; g.fillRect(0, 0, 512, 512);
    let sd = 3; const r = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return ((sd >>> 0) % 10000) / 10000; };
    for (let i = 0; i < 9000; i++) { const v = 100 + r() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',0.5)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
    for (let i = 0; i < 260 * (+c.tempoPedra || 0); i++) { g.fillStyle = 'rgba(40,45,35,' + (0.05 + r() * 0.12) + ')'; g.beginPath(); g.arc(r() * 512, r() * 512, 3 + r() * 22, 0, 6.283); g.fill(); }   /* limo / manchas do tempo */
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshStandardMaterial({ map: t, roughness: 0.92, metalness: 0 }); m.userData.uvMetros = 0.8; m.userData.odCompartilhado = true;
    CACHE.set(k, m); return m;
  }
  /* contorno em relevo de cantos arredondados (anel extrudado) — no plano XZ do quadro da placa, girado 45° (losango) */
  function contorno(T, lado, larg, raio, alt) {
    const ret = (a, rr) => { const s = new T.Shape(), h = a / 2; s.moveTo(-h + rr, -h); s.lineTo(h - rr, -h); s.quadraticCurveTo(h, -h, h, -h + rr); s.lineTo(h, h - rr); s.quadraticCurveTo(h, h, h - rr, h); s.lineTo(-h + rr, h); s.quadraticCurveTo(-h, h, -h, h - rr); s.lineTo(-h, -h + rr); s.quadraticCurveTo(-h, -h, -h + rr, -h); return s; };
    const fora = ret(lado, raio), dentro = ret(lado - 2 * larg, Math.max(0.002, raio - larg)); fora.holes.push(dentro);
    const g = new T.ExtrudeGeometry(fora, { depth: alt, bevelEnabled: false, curveSegments: 6 });
    g.rotateZ(Math.PI / 4); g.rotateX(-Math.PI / 2);   /* plano XY → XZ (extrusão para +Y), em losango */
    return g;
  }

  function build(P, ctx) {
    const { T, obj, engine, K } = ctx, c = cfg(obj), G = geom(c), s = G.s, e = c.parede / 100;
    const mC = engine ? matConcreto(engine, c) : K.plastico(0x8f8b84, 0.9);
    /* quadro do eixo: origem no centro da face da placa; Y = eixo (sobe para a frente); a aresta de cima fica em z local − */
    P.sub(0, G.Ey, G.Ez, { rx: G.rx }, (Q) => {
      const L = G.L;
      if (c.oco) {
        /* 4 paredes (sólidos): 2 com a largura inteira e 2 entre elas — por dentro aparece o vão */
        [0, 1, 2, 3].forEach((i) => {
          const ang = Math.PI / 4 + i * Math.PI / 2, w = i % 2 ? s - 2 * e : s, d = s / 2 - e / 2;
          Q.caixa(w, L, e, Math.sin(ang) * d, -L / 2, Math.cos(ang) * d, mC, { ry: ang, semArred: true });
        });
        Q.caixa(s - 2 * e, e, s - 2 * e, 0, -e / 2, 0, mC, { ry: Math.PI / 4, semArred: true });          /* ponta de cima (sob a placa) */
        Q.caixa(s - 2 * e, e, s - 2 * e, 0, -L + e / 2, 0, mC, { ry: Math.PI / 4, semArred: true });      /* ponta enterrada */
      } else Q.caixa(s, L, s, 0, -L / 2, 0, mC, { ry: Math.PI / 4, semArred: true });
      /* placa: tronco de pirâmide (57,5 → 57,1 cm, 1,2 cm) */
      const rB = 0.575 / Math.SQRT2 * (s / 0.602), rT = 0.571 / Math.SQRT2 * (s / 0.602), hp = 0.012;
      if (engine) {
        const tx = placaTex(T, c, rT), p = tx.P;
        const mLado = new T.MeshStandardMaterial({ color: new T.Color(p.fundo), metalness: p.metF, roughness: p.rugF });
        const mTopo = new T.MeshStandardMaterial({ map: tx.cor, bumpMap: tx.bump, bumpScale: 1.2 * (p.bump || 1), metalness: (p.metF + p.metR) / 2, roughness: (p.rugF + p.rugR) / 2, envMapIntensity: p.env || 1 });
        try { const ML = window.MaterialLibrary; const env = ML && ML.envMap ? ML.envMap(engine) : null; if (env) { mTopo.envMap = env; mLado.envMap = env; } } catch (er) { /* ignora */ }
        Q.add(new T.CylinderGeometry(rT, rB, hp, 4, 1, true), mLado, 0, hp / 2, 0);
        const topo = new T.CircleGeometry(rT, 4); topo.rotateX(-Math.PI / 2); Q.add(topo, mTopo, 0, hp + 0.0002, 0);
        /* contorno em relevo, perto das bordas, cantos arredondados */
        const mRel = new T.MeshStandardMaterial({ color: new T.Color(p.rel), metalness: p.metR, roughness: p.rugR, envMapIntensity: p.env || 1 });
        Q.add(contorno(T, rT * Math.SQRT2 - 0.05, 0.008, 0.03, 0.002), mRel, 0, hp, 0);
      } else Q.cil(rT, rB, hp, 0, hp / 2, 0, K.metal(0xb08040, 0.4), { seg: 4 });
    });
    ctx.g.userData.marco364 = { yc: G.Ey, zc: G.Ez, nrm: G.nrm, a: G.rx };
  }

  /* campos a mais na janela de propriedades (só neste modelo) */
  function extraHtml(o) {
    const c = cfg(o), nm = (k, v, a, b, st, rot) => '<label class="map-panel-field"><span>' + rot + '</span><input type="number" data-m368="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '"></label>';
    return '<div class="map-panel-section" id="marco368"><div class="map-panel-section-title">🪨 Marco inclinado (prisma oco)</div>'
      + nm('inc', c.inc, -180, 180, 1, 'Inclinação do eixo (°, −180 a 180)')
      + '<div style="font-size:11px;opacity:.75;margin:-2px 0 4px">0° = deitado com a placa para a frente · 35° = como o do Campus do Vale · 90° = em pé, placa para cima · 180° = deitado com a placa para trás · negativos = a placa virada para baixo (o marco fica apoiado no chão).</div>'
      + nm('ladoVis', c.ladoVis, 30, 2000, 0.1, 'Aresta de cima visível acima do chão (cm)')
      + nm('secao', c.secao, 10, 400, 0.1, 'Seção transversal (cm × cm)') + nm('parede', c.parede, 1, 50, 0.5, 'Espessura das paredes (cm)')
      + nm('alturaTexto', c.alturaTexto, 1, 200, 0.1, 'Altura do bloco de texto (cm)')
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-m368="oco"' + (c.oco ? ' checked' : '') + '> Oco por dentro (paredes de concreto)</label>'
      + '<div style="font-size:11px;opacity:.75">A inscrição é editada em "✍️ Inscrição" logo abaixo (Título, Texto e Data); cada Enter é uma linha da placa.</div></div>';
  }
  function instalar() {
    const O = window.ObjDet, M = window.Marco364; if (!O || !M || !O.REG || !O.REG[TIPO]) return false;
    const R = O.REG[TIPO]; if (R.modelos[MOD]) return true;
    const G = geom(cfg({}));
    R.modelos[MOD] = { rotulo: 'Marco inclinado oco 60,2 × 60,2 cm — aresta de 2,35 m, placa em tronco de pirâmide (Campus do Vale, 1985)', w: +G.larg.toFixed(3), d: +G.prof.toFixed(3), h: +G.alt.toFixed(3), semProto353: true, build, depois() {} };
    const ph = R.painelExtra, wx = R.wireExtra;
    R.painelExtra = function (o) { let h = ph ? ph.apply(this, arguments) : ''; if (o && o.modelo === MOD) {
      h = h.replace(/<label class="map-panel-field"><span>Inclinação do topo[^<]*<\/span><input[^>]*data-m="inc"[^>]*><\/label>/, '');   /* [371ª] uma só inclinação neste modelo */ if (!(o.marco364 && o.marco364.corpo != null)) h = h.replace(/(<textarea data-m="corpo"[^>]*>)[^<]*(<\/textarea>)/, '$1' + TEXTO_UFRGS.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '$2').replace(/(data-m="titulo" value=")[^"]*"/, '$1"'); h = extraHtml(o) + h; } return h; };
    R.wireExtra = function (panel, o, ctx, salvar) {
      if (wx) wx.apply(this, arguments);
      const box = panel.querySelector('#marco368'); if (!box) return;
      box.addEventListener('change', (e) => { const k = e.target.dataset.m368; if (!k) return; const v = e.target.type === 'checkbox' ? e.target.checked : +String(e.target.value).replace(',', '.');
        const m = Object.assign({}, o.marco364 || {}, { [k]: v }), mud = { marco364: m };
        /* [371ª] inclinação/aresta/seção mudam o tamanho de verdade: a caixa do 2D (e a colisão) acompanham a parte acima do chão */
        if (k === 'inc' || k === 'ladoVis' || k === 'secao') { const G = geom(cfg(Object.assign({}, o, { marco364: m }))); mud.largura = +G.larg.toFixed(3); mud.profundidade = +G.prof.toFixed(3); mud.altura = +G.alt.toFixed(3); }
        salvar(mud); });
    };
    return true;
  }
  let n = 0; const tm = setInterval(() => { let ok = false; try { ok = instalar(); } catch (e) { console.warn('[368] marco inclinado', e); ok = true; } if (ok || ++n > 160) clearInterval(tm); }, 250);
  window.MarcoInclinado368 = { TIPO, MOD, cfg, geom, TEXTO_UFRGS };
})();
