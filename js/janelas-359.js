/* js/janelas-359.js — [359ª, lote D] JANELAS NOVAS: VENEZIANA DE ALUMÍNIO, VIDRO CANELADO, VIDRO LISO FOSCO E ALUMÍNIO COM VIDRO DE
 * FOLHAS EMPILHADAS NA VERTICAL (1, 2 OU 3) (window.Janelas359).
 *
 * Pedidos (verbatim, trechos): "deve haver mais três tipos (uma janela que fica só veneziana de alumínio, outra de apenas um vidro fosco e liso
 * e outra canelado). Dimensões totais: 86,1cm (largura) x 89,2cm (altura). Há dois contornos. Um contorno é 2,7cm (mais externo) e 2,1cm (mais
 * interno). O interno, entra para dentro 1,5cm em relação ao externo. A borracha não fica aparente. [...] vidro canelado [...] O Outro contorno
 * é 2,7cm (mais externo), 1,3cm (mais interno, entrando 1,5cm na janela e se afastando do externo) e 2,2cm (mais interno ainda, coplanar e rente
 * ao de 1,3cm). Após isso, mais internamente, fica aparecendo a borracha, aparece 4mm. [...] vidro liso [...] a veneziana, dimensões totais:
 * 86,1cm (largura) x 88,2cm (altura). Contorno de 2,1cm (mais externo) e 1,5cm (mais interno, distanciando-se 1cm para dentro em relação ao
 * contorno externo). Entrando mais 0,8cm a partir do contorno mais interno, começa as venezianas. Contei 15 aletas" · "Outra janela é a de
 * alumínio com vidro [...] uma armação de alumínio e uma folha de vidro, outra com duas folhas de vidro uma em cima da outra e outra versão com
 * a possibilidade de se colocar 3 folhas de vidro. [...] a folha de vidro mais em cima tem uma segunda armação de alumínio mais interna. Deve
 * ser opcional. Veja o porquê disso e informe-me. Deve ser possível controlar as alturas das folhas de vidro, se vai ser fosca ou não se vai
 * ter uma papel cobrindo ou não. [...] Deve ter essas novas que se estendem pela vertical."
 *
 * Tipos (Janela › Tipo; frente = lado de fora = +z do grupo):
 *  • aluminio_veneziana359 — 86,1 × 88,2 cm: contorno de fora 2,1 cm; contorno de dentro 1,5 cm, 1 cm mais para dentro; as aletas começam 0,8 cm
 *    mais para dentro; 15 aletas inclinadas (≈ 45°). Fixa (ventilação permanente).
 *  • aluminio_canelado359 — 86,1 × 89,2 cm: contornos de 2,7 cm e de 2,1 cm (1,5 cm mais para dentro); vidro canelado (frisos verticais,
 *    translúcido); borracha escondida. Fixa.
 *  • aluminio_liso359 — 86,1 × 89,2 cm: contorno de 2,7 cm; mais 1,5 cm para dentro, o de 1,3 cm e, rente e no mesmo plano, o de 2,2 cm; a
 *    borracha aparece (4 mm, escura) e o vidro liso fosco. Fixa.
 *  • aluminio_vertical359 — alumínio com vidro de folhas EMPILHADAS (1, 2 ou 3, uma em cima da outra, el.vert359): altura de cada folha,
 *    fosca ou não, com papel cobrindo ou não; ARMAÇÃO INTERNA opcional na folha de cima. O porquê da 2ª armação (pesquisa): ela é o caixilho da
 *    FOLHA MÓVEL — a de cima é a que abre (maxim-ar: gira no eixo de cima, a parte de baixo vai para fora; ventila mesmo com chuva fraca) e por
 *    isso tem quadro próprio com a borracha de vedação; as folhas fixas vão direto no marco (só o baguete prende o vidro). Com a armação, a
 *    folha de cima abre e fecha (E / duplo clique e o controle "Folha de cima" na janela); sem ela, é vidro fixo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const TIPOS = {
    aluminio_veneziana359: { label: 'Alumínio — só veneziana (aletas fixas, ventilação), 86,1 × 88,2 cm', frameColor: '#e2ddcf', preset: { largura: 0.861, altura: 0.882 } },
    aluminio_canelado359: { label: 'Alumínio — vidro canelado fixo, 86,1 × 89,2 cm (2 contornos, borracha escondida)', frameColor: '#ecebe6', preset: { largura: 0.861, altura: 0.892 } },
    aluminio_liso359: { label: 'Alumínio — vidro liso fosco fixo, 86,1 × 89,2 cm (3 contornos, borracha aparente de 4 mm)', frameColor: '#ecebe6', preset: { largura: 0.861, altura: 0.892 } },
    aluminio_vertical359: { label: 'Alumínio com vidro — folhas empilhadas na vertical (1, 2 ou 3; a de cima pode abrir), 100 × 160 cm', frameColor: '#eef0f0', preset: { largura: 1.0, altura: 1.6 } },
    /* [361ª] "Sobre o objeto janela 15, deve ter uma versão dela com vidro normal." */
    aluminio_transp361: { label: 'Alumínio — vidro liso transparente (comum), 86,1 × 89,2 cm (3 contornos, borracha aparente de 4 mm — a Janela 15 com vidro normal)', frameColor: '#ecebe6', preset: { largura: 0.861, altura: 0.892 } },
  };
  const VPAD = { folhas: 2, alturas: [0.5, 0.5, 0.33], fosco: [false, false, false], papel: [false, false, false], armacao: true };
  /* [361ª] c.abre[i]: cada folha pode ser fixa ou abrir (maxim-ar); sem a lista, só a de cima abre (com a armação) — o de antes */
  function cfgV(j) { const c = Object.assign({}, VPAD, (j && j.vert359) || {}); c.folhas = cl(Math.round(num(c.folhas, 2)), 1, 3); ['alturas', 'fosco', 'papel'].forEach((k) => { c[k] = Array.from({ length: 3 }, (_, i) => (Array.isArray(c[k]) && c[k][i] != null ? c[k][i] : VPAD[k][i])); }); c.abre = Array.from({ length: 3 }, (_, i) => (Array.isArray(c.abre) && c.abre[i] != null ? !!c.abre[i] : (i === c.folhas - 1 && !!c.armacao))); return c; }
  /** [361ª] aletas da veneziana (Janela 13): quantidade, ângulo, largura (profundidade), espessura e formato */
  function cfgAletas(j) { const a = (j && j.aletas361) || {}; return { n: cl(Math.round(num(a.n, 15)), 3, 60), ang: cl(num(a.ang, 45), -89, 89), larg: a.larg != null && a.larg !== '' ? cl(num(a.larg, 0.03), 0.008, 0.2) : null, esp: cl(num(a.esp, 0.0015), 0.0008, 0.02), formato: a.formato || 'reta',
    /* [363ª D] "deve se ter um controle mais detalhado delas como inclinação, formato, dobras para um lado ou para o outro, posição de deslocamento
     * (mais para frente ou mais para trás) e outros controles" — dobra (nenhuma | frente | tras | ambas), dobraLado (baixo | cima), dobraLarg,
     * dobraAng (0° = reta na mesma direção da aleta … 90° = em ângulo reto), desloc (−10…+10 cm; + = para dentro), margem em cima/embaixo, cor própria */
    dobra: a.dobra || 'nenhuma', dobraLado: a.dobraLado === 'cima' ? 'cima' : 'baixo', dobraLarg: cl(num(a.dobraLarg, 0.006), 0.001, 0.05), dobraAng: cl(num(a.dobraAng, 90), 0, 180), desloc: cl(num(a.desloc, 0), -0.1, 0.1), margem: cl(num(a.margem, 0), 0, 0.2), cor: a.cor || null }; }
  /** frações das alturas das folhas (de baixo para cima), somando 1 */
  function fracoes(c) { const n = c.folhas; if (n === 1) return [1]; const a = c.alturas.slice(0, n).map((v) => Math.max(0.05, num(v, 1 / n))); const s = a.reduce((x, y) => x + y, 0); return a.map((v) => v / s); }

  /* ─────────── vidros ─────────── */
  const _tex = {};
  function texCanelado(T) {
    if (_tex.can) return _tex.can; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const g = cv.getContext('2d');
    for (let x = 0; x < 64; x++) { const v = Math.round(200 + 55 * Math.cos((x / 64) * Math.PI * 2 * 4)); g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.min(255, v + 6) + ')'; g.fillRect(x, 0, 1, 8); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; _tex.can = t; return t;
  }
  function vidroCanelado(T, w, h) { const tx = texCanelado(T).clone(); tx.needsUpdate = true; tx.repeat.set(w / 0.08, 1); return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0xdfe9ee, map: tx, transparent: true, opacity: 0.78, roughness: 0.25, metalness: 0.05, side: T.DoubleSide, depthWrite: false })); }
  function vidroFosco(T, w, h) { return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0xe6edf0, transparent: true, opacity: 0.86, roughness: 1, metalness: 0, side: T.DoubleSide, depthWrite: false })); }
  function vidroLiso(T, w, h) { return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: T.DoubleSide, depthWrite: false })); }
  function papel(T, w, h) { return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ color: 0xf2ede0, transparent: true, opacity: 0.96, side: T.DoubleSide })); }

  /* ─────────── construtores ─────────── */
  function construir(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe', tp = TIPOS[el.tipo];
    const { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1);
    const W = Math.max(0.3, +el.largura || tp.preset.largura), H = Math.max(0.3, +el.altura || tp.preset.altura);
    const cor = JF.corEsquadria(el), mat = JF.materialDe(T, wf, cor, 'aluminio'), matE = wf ? mat : new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(0.86), roughness: 0.5, metalness: 0.45 }), borr = wf ? mat : new T.MeshStandardMaterial({ color: 0x151617, roughness: 0.9, metalness: 0 });
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const F = JF.fabrica(engine, T, mat), folhas = [];
    const d0 = Math.min(esp, 0.05), zF = d0 / 2;   /* face da frente do contorno de fora */
    const anel = (w, h, b, d, zFrente, m) => F.anel(raiz, w, h, d, b, 0, H / 2, zFrente - d / 2, m);
    const vidro = (mesh, z) => { mesh.position.set(0, H / 2, z); raiz.add(mesh); return mesh; };
    /* [361ª] "Deve ser possível transformar uma folha que não abre em uma folha que abre e vice versa." — vidro fixo (Janelas 14, 15 e a nova)
       com el.abre361: o vidro vira uma folha maxim-ar (caixilho próprio, eixo em cima, a parte de baixo vai para fora) */
    const vidroOuFolha = (mesh, z, hv) => {
      if (!el.abre361) return vidro(mesh, z);
      const g = new T.Group(); g.position.set(0, H / 2 + hv / 2, z); raiz.add(g); mesh.position.set(0, -hv / 2, 0); g.add(mesh);
      const bb = (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox), wv = bb.max.x - bb.min.x;
      F.anel(g, wv, hv, 0.018, 0.016, 0, -hv / 2, 0.006, matE); F.caixa(g, 0.05, 0.012, 0.016, 0, -hv + 0.025, -0.016, mat);
      folhas.push({ grupo: g, modo: 'giroX', sinal: 1, max: 35 * Math.PI / 180, nome: 'Vidro (maxim-ar)', saida: { fora: hv * Math.sin(35 * Math.PI / 180), dentro: 0 } });
      return mesh;
    };
    if (el.tipo === 'aluminio_veneziana359') {
      const b1 = 0.021, b2 = 0.015, w2 = W - 2 * b1, h2 = H - 2 * b1, z2 = zF - 0.01, z3 = z2 - 0.008;
      anel(W, H, b1, d0, zF);
      anel(w2, h2, b2, d0 - 0.012, z2, matE);
      /* [361ª] "a folha preta atrás deve ser opcional, por padrão desativada. Deve se ter um controle das aletas da veneziana, o seu ângulo,
         dimensões e formatos." — el.fundo361 (folha escura atrás) e el.aletas361 { n, ang (°), larg, esp, formato: reta | z | curva } */
      const A = cfgAletas(el), wl = w2 - 2 * b2, hl = h2 - 2 * b2 - 2 * A.margem, n = A.n, passo = hl / n, larg = A.larg != null ? A.larg : Math.min(d0 * 0.8, passo * 1.45), rx = -A.ang * Math.PI / 180;
      const matA = A.cor && !wf ? new T.MeshStandardMaterial({ color: parseInt(String(A.cor).replace('#', ''), 16) || 0xe2ddcf, roughness: 0.45, metalness: 0.4 }) : null;
      const dobras = (g, mm) => {   /* [363ª D] abas dobradas ao longo da borda da aleta (frente = lado de fora, −z) */
        if (A.dobra === 'nenhuma') return; const s0 = A.dobraLado === 'cima' ? 1 : -1, ang = A.dobraAng * Math.PI / 180;
        (A.dobra === 'ambas' ? [-1, 1] : [A.dobra === 'tras' ? 1 : -1]).forEach((zs) => {
          const p = new T.Group(); p.position.set(0, 0, zs * larg / 2); p.rotation.x = -zs * s0 * ang; g.add(p);
          F.caixa(p, wl + 0.002, A.esp, A.dobraLarg, 0, 0, zs * A.dobraLarg / 2, mm);
        });
      };
      /* [366ª] perfis novos de aleta (dobrada em Z, pingadeira, calha, V, curva) com inclinação, espaçamento e dobras — js/aletas-366.js */
      const al366 = window.Aletas366 && Aletas366.ativo(el);
      if (al366) { const h0 = h2 - 2 * b2; Aletas366.montar(T, raiz, el, wf ? mat : (matA || mat), { w: wl + 0.002, hl: h0, yBase: H / 2 - h0 / 2, zc: z3 - larg * 0.35, prof: larg, sinalFora: -1, base: { n: A.n, ang: A.ang, larg: A.larg, esp: A.esp, desloc: A.desloc, margem: A.margem } }); }
      for (let i = 0; i < (al366 ? 0 : n); i++) {
        const yc = H / 2 - hl / 2 + passo * (i + 0.5), mm = matA || (i % 2 ? mat : matE);
        if (A.formato === 'reta' || A.formato === 'v') {
          const g = new T.Group(); g.position.set(0, yc, z3 - larg * 0.35 + A.desloc); g.rotation.x = rx; raiz.add(g);
          if (A.formato === 'v') { [-1, 1].forEach((k) => { const q = new T.Group(); q.rotation.x = k * 0.35; g.add(q); F.caixa(q, wl + 0.002, A.esp, larg / 2 + A.esp, 0, 0, k * larg / 4, mm); }); }
          else F.caixa(g, wl + 0.002, A.esp, larg, 0, 0, 0, mm);
          dobras(g, mm); continue;
        }
        if (A.formato === 'curva') { const g = new T.Group(); g.position.set(0, yc, z3 - larg * 0.35 + A.desloc); g.rotation.x = rx; raiz.add(g); const R0 = larg * 0.9, geo = new T.CylinderGeometry(R0, R0, wl + 0.002, 16, 1, true, -0.55, 1.1); const m = new T.Mesh(geo, mm); m.rotation.z = Math.PI / 2; m.position.y = -R0 * 0.85; m.scale.set(1, 1, 1); g.add(m); if (m.material && m.material.side != null) { m.material = m.material.clone(); m.material.side = T.DoubleSide; } }
        else if (A.formato === 'z') { const g = new T.Group(); g.position.set(0, yc, z3 - larg * 0.35 + A.desloc); g.rotation.x = rx; raiz.add(g); F.caixa(g, wl + 0.002, A.esp, larg * 0.7, 0, 0, 0, mm); F.caixa(g, wl + 0.002, larg * 0.22, A.esp, 0, larg * 0.11, larg * 0.35, mm); F.caixa(g, wl + 0.002, larg * 0.22, A.esp, 0, -larg * 0.11, -larg * 0.35, mm); }
      }
      if (el.fundo361) F.caixa(raiz, wl, hl, 0.002, 0, H / 2, z3 - d0 * 0.75, borr).material = wf ? mat : new T.MeshBasicMaterial({ color: 0x0b0c0d });   /* o escuro de trás das aletas (opcional) */
    } else if (el.tipo === 'aluminio_canelado359') {
      const b1 = 0.027, b2 = 0.021, w2 = W - 2 * b1, h2 = H - 2 * b1, z2 = zF - 0.015;
      anel(W, H, b1, d0, zF);
      anel(w2, h2, b2, d0 - 0.02, z2, matE);
      vidroOuFolha(vidroCanelado(T, w2 - 2 * b2 + 0.004, h2 - 2 * b2 + 0.004), z2 - 0.012, h2 - 2 * b2);   /* borracha escondida atrás do contorno */
    } else if (el.tipo === 'aluminio_liso359' || el.tipo === 'aluminio_transp361') {
      const b1 = 0.027, b2 = 0.013, b3 = 0.022, bo = 0.004, z2 = zF - 0.015;
      anel(W, H, b1, d0, zF);
      const w2 = W - 2 * b1, h2 = H - 2 * b1; anel(w2, h2, b2, d0 - 0.02, z2, matE);
      const w3 = w2 - 2 * b2, h3 = h2 - 2 * b2; anel(w3, h3, b3, d0 - 0.02, z2, mat);                 /* coplanar e rente ao de 1,3 cm */
      const w4 = w3 - 2 * b3, h4 = h3 - 2 * b3; anel(w4, h4, bo, 0.008, z2 - 0.001, borr);          /* borracha aparente (4 mm) */
      vidroOuFolha(el.tipo === 'aluminio_transp361' ? vidroLiso(T, w4 - 2 * bo + 0.002, h4 - 2 * bo + 0.002) : vidroFosco(T, w4 - 2 * bo + 0.002, h4 - 2 * bo + 0.002), z2 - 0.005, h4 - 2 * bo);
    } else {
      /* folhas empilhadas na vertical */
      const c = cfgV(el), b = 0.04, tr = 0.03, d = d0, wi = W - 2 * b, hi = H - 2 * b, fr = fracoes(c), n = c.folhas;
      anel(W, H, b, d, zF);
      const hUtil = hi - (n - 1) * tr; let y = b;
      for (let i = 0; i < n; i++) {
        const h = hUtil * fr[i], yc = y + h / 2, cima = i === n - 1, movel = !!c.abre[i];
        if (movel) {
          /* caixilho da folha móvel (maxim-ar): grupo com o eixo em cima */
          const g = new T.Group(); g.position.set(0, y + h - 0.003, zF - d / 2 + 0.012); raiz.add(g);
          const bf = 0.03, hf = h - 0.006, wfL = wi - 0.006;
          F.anel(g, wfL, hf, 0.03, bf, 0, -hf / 2, 0, matE);
          const vw = wfL - 2 * bf, vh = hf - 2 * bf;
          const gv = c.fosco[i] ? vidroFosco(T, vw, vh) : null; if (gv) { gv.position.set(0, -hf / 2, 0); g.add(gv); } else F.vidro(g, vw, vh, 0, -hf / 2, 0);
          if (c.papel[i]) { const pp = papel(T, vw, vh); pp.position.set(0, -hf / 2, -0.008); g.add(pp); }
          F.caixa(g, 0.06, 0.014, 0.02, 0, -hf + 0.03, -0.022, mat);   /* fecho (alavanca) no lado de dentro */
          folhas.push({ grupo: g, modo: 'giroX', sinal: 1, max: 35 * Math.PI / 180, nome: nomeFolhaV(n, i) + ' (maxim-ar)', saida: { fora: hf * Math.sin(35 * Math.PI / 180), dentro: 0 } });
        } else {
          F.anel(raiz, wi, h, 0.02, 0.012, 0, yc, zF - d / 2, matE);   /* baguete da folha fixa */
          const vw = wi - 0.024, vh = h - 0.024;
          if (c.fosco[i]) vidro(vidroFosco(T, vw, vh), zF - d / 2).position.y = yc; else F.vidro(raiz, vw, vh, 0, yc, zF - d / 2);
          if (c.papel[i]) { const pp = papel(T, vw, vh); pp.position.set(0, yc, zF - d / 2 - 0.008); raiz.add(pp); }
        }
        y += h;
        if (!cima) { F.caixa(raiz, wi, tr, d, 0, y + tr / 2, zF - d / 2); y += tr; }   /* travessa entre as folhas */
      }
    }
    if (el.grade) { try { JF.grade(engine, el, raiz, W, H, esp, folhas, 0); } catch (e) { console.warn('[Janelas 359] grade', e); } }   /* [361ª] "Ao ativar a opção 'Grade de proteção' [...] a grade não apareceu" — estes tipos não desenhavam a grade */
    engine._group.add(raiz);
    raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    JF.registrarPick(engine, el, raiz, W, H, baseY, pos);
    if (folhas.length) JF.registrarRuntime(engine, el, raiz, folhas);
    try { JF.desviarEntreFaces && JF.desviarEntreFaces(engine, el, mapData, [raiz]); } catch (e) { /* ignora */ }
    return raiz;
  }
  /** nomes das folhas que abrem (para a seção "Folhas — abrir / fechar no 3D") */
  function nomeFolhaV(n, i) { return n === 1 ? 'Folha' : i === n - 1 ? 'Folha de cima' : i === 0 ? 'Folha de baixo' : 'Folha do meio'; }
  function nomes(j) { if (!j || !TIPOS[j.tipo]) return undefined; if (j.tipo !== 'aluminio_vertical359') return j.abre361 && j.tipo !== 'aluminio_veneziana359' ? ['Vidro (maxim-ar)'] : []; const c = cfgV(j); const out = []; for (let i = 0; i < c.folhas; i++) if (c.abre[i]) out.push(nomeFolhaV(c.folhas, i) + ' (maxim-ar)'); return out; }

  /* ─────────── janela de propriedades (tipo vertical) ─────────── */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const j = m && (m.janelas || []).find((x) => x && x.id === id); if (j) out.add(j); }); return [...out]; }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return;
      let box = pn.querySelector('.jv359'); if (j.tipo !== 'aluminio_vertical359') { if (box) box.remove(); return; }
      const c = cfgV(j), assin = JSON.stringify([j.id, c]); if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement)) return; { const ed = box && box.querySelector('.j16'); if (ed && ed._drag) return; }   /* [361ª] arrastando a haste no editor */ if (box) box.remove();
      const fr = fracoes(c), Hi = Math.max(0.3, +j.altura || 1.6) - 0.08 - (c.folhas - 1) * 0.03;
      box = document.createElement('div'); box.className = 'map-panel-section jv359'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      let h = '<div class="map-panel-section-title">🪟 Folhas empilhadas (de baixo para cima)</div>'
        + '<label class="map-panel-field"><span>Folhas</span><select class="jv359-n"><option value="1"' + (c.folhas === 1 ? ' selected' : '') + '>1 folha</option><option value="2"' + (c.folhas === 2 ? ' selected' : '') + '>2 folhas (uma em cima da outra)</option><option value="3"' + (c.folhas === 3 ? ' selected' : '') + '>3 folhas</option></select></label>';
      for (let i = 0; i < c.folhas; i++) {
        const nome = c.folhas === 1 ? 'Folha' : i === c.folhas - 1 ? 'Folha de cima' : i === 0 ? 'Folha de baixo' : 'Folha do meio';
        h += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:2px 0;padding:3px 0;border-top:1px dashed rgba(148,163,184,.25)"><b style="min-width:90px;font-size:12px">' + nome + '</b>'
          + (c.folhas > 1 ? '<label style="display:flex;gap:4px;align-items:center;font-size:12px">altura (cm) <input type="text" inputmode="decimal" class="jv359-h" data-i="' + i + '" value="' + (+(fr[i] * Hi * 100).toFixed(1)) + '" style="width:64px"></label>' : '')
          + '<label style="font-size:12px"><input type="checkbox" class="jv359-f" data-i="' + i + '"' + (c.fosco[i] ? ' checked' : '') + '> fosco</label>'
          + '<label style="font-size:12px"><input type="checkbox" class="jv359-p" data-i="' + i + '"' + (c.papel[i] ? ' checked' : '') + '> papel cobrindo</label></div>';
      }
      h += '<label style="display:flex;gap:6px;align-items:flex-start;margin-top:4px;font-size:12px"><input type="checkbox" class="jv359-a"' + (c.armacao ? ' checked' : '') + '><span><b>Armação interna na folha de cima</b> — é o caixilho da folha que ABRE (maxim-ar: gira no eixo de cima e a parte de baixo vai para fora, ventilando mesmo com chuva fraca). As folhas fixas vão direto no marco, só com o baguete; a móvel precisa de quadro próprio com a borracha de vedação. Com ela, a folha de cima abre e fecha (E / duplo clique e o controle abaixo).</span></label>';
      box.innerHTML = h;
      const ref = pn.querySelector('#janela-cor'), lr = ref && ref.closest('label'); if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch) => { const v = Object.assign({}, cfgV(j), patch); copias(j.id).concat([j]).forEach((x) => { x.vert359 = JSON.parse(JSON.stringify(v)); x.folhas333 = null; }); try { ctx._saveMap && ctx._saveMap('🪟 Folhas da janela'); } catch (e) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true;
        try { const E = window.View3D && View3D._engine; const je = E && ((E.mapData && E.mapData.janelas) || []).find((x) => x.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (e) { /* ignora */ } queueMicrotask(painel); };
      box.querySelector('.jv359-n').addEventListener('change', (e) => { const n = +e.target.value; salvar({ folhas: n, alturas: Array.from({ length: 3 }, (_, i) => (i < n ? 1 / n : c.alturas[i])) }); });
      box.querySelectorAll('.jv359-h').forEach((inp) => inp.addEventListener('change', () => { const v = parseFloat(String(inp.value).replace(',', '.')); if (!Number.isFinite(v) || v <= 0) return; const i = +inp.dataset.i, cm = fr.map((f) => f * Hi * 100); cm[i] = Math.min(v, Hi * 100 - 5 * (c.folhas - 1)); const resto = Hi * 100 - cm[i], outros = cm.filter((_, k) => k !== i).reduce((a, b2) => a + b2, 0) || 1; const nv = cm.map((x, k) => (k === i ? x : x * resto / outros)); salvar({ alturas: nv.map((x) => +(x / (Hi * 100)).toFixed(4)).concat(c.alturas.slice(c.folhas)).slice(0, 3) }); }));
      box.querySelectorAll('.jv359-f').forEach((cb) => cb.addEventListener('change', () => { const a = c.fosco.slice(); a[+cb.dataset.i] = cb.checked; salvar({ fosco: a }); }));
      box.querySelectorAll('.jv359-p').forEach((cb) => cb.addEventListener('change', () => { const a = c.papel.slice(); a[+cb.dataset.i] = cb.checked; salvar({ papel: a }); }));
      box.querySelector('.jv359-a').addEventListener('change', (e) => salvar({ armacao: e.target.checked, abre: c.abre.map((v, i) => (i === c.folhas - 1 ? e.target.checked : v)) }));
    });
  }

  function instalar() {
    const W = window.WINDOW_TYPES, E = window.Engine3D, JF = window.JanelasFolhas333; if (!W || !E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF || !JF.registrarPick) return false; if (E.prototype._j359) return true; E.prototype._j359 = true;
    Object.keys(TIPOS).forEach((k) => { if (!W[k]) W[k] = { label: TIPOS[k].label, color: '#bfe3ff', frameColor: TIPOS[k].frameColor, material: 'correr', preset: TIPOS[k].preset }; });
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || !TIPOS[el.tipo] || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0;
      if (this._jf333) this._jf333.delete(el.id);
      try { construir(this, el, mapData); } catch (e) { console.warn('[Janelas 359]', e); return b0.apply(this, arguments); }
      try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Janelas359 = { TIPOS, cfgV, fracoes, nomes, construir, cfgAletas, vidroLiso, vidroFosco, vidroCanelado, nomeFolhaV };
})();
