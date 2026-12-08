/* js/janelas-bascula-mecanismo.js — [335ª] mecanismo de BÁSCULA (alavanca + biela + haste + braço) e a janela "Alumínio — basculante alta"
 * refeita, com o lado escolhido; modo estudo do mecanismo na documentação da Janela (window.JanelasBascula335).
 *
 * Pedidos (verbatim, 334ª):
 *   • "A janela 'Alumínio -- basculante alta, 2 folhas, alavanca à esquerda' deve ter mais opções. Por exemplo, ser na direita ou as duas. A
 *     parte que não é basculante (observe na foto) não tem um segundo contorno mais interno de perfil de alumínio. Esse segundo contorno mais
 *     interno é por causa da janela basculante."
 *   • "Pesquise sobre o sistema mecânico de báscula e tudo que se aplica a movimentação da janela que usa esse sistema. Na documentação, no
 *     modo estudo do objeto janela, coloque informações e desenhos esquemáticos em 2D e 3D podendo interagir sobre o sistema mecânico de
 *     báscula. Use a sistemática feita com os objetos TV, CD e cinematógrafo."
 *   • "Refaça a mecânica do sistema mecânico de báscula usado na janela. A haste deve acompanhar a alavanca e a janela, sem deslizar.
 *     Transmitindo o movimento mecânico giratório de modo preciso. Atualmente, não está funcionando."
 *
 * O MECANISMO (um por folha que abre; tudo no referencial da janela; nada é animado "à parte" — cada peça é calculada a partir do ângulo θ da
 * folha, então a haste nunca descola nem desliza da alavanca, da biela ou do braço):
 *   folha (eixo em cima, a borda de baixo vai para fora) ← BRAÇO (comprimento fixo, articulado na folha e no topo da haste) ← HASTE (vertical,
 *   presa em guias rente ao marco/parede) ← BIELA (curta, articulada no pé da haste e no pino da alavanca) ← ALAVANCA (gira no eixo do suporte).
 *   Dado θ: o ponto Q da folha → o topo H da haste (|H−Q| = braço) → o pé B da haste (B = H − comprimento da haste) → o ângulo φ da alavanca
 *   tal que a biela (|B−C(φ)| = biela) feche a cadeia (resolvido por bisseção). Alavanca para baixo = fechada; para cima = aberta.
 * JANELA BASCULANTE ALTA (tipo aluminio_basculante): lado da parte que abre = esquerda | direita | ambas (el.ladoBasc335). A parte fixa tem
 *   só o vidro com o baguete (sem o caixilho interno). A alavanca fica 50 cm abaixo do pé da janela, na parede, como na foto.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const V3 = (T, x, y, z) => new T.Vector3(x, y, z), Z = (T) => V3(T, 0, 0, 1);
  function barra(T, mat, esp) { const m = new T.Mesh(new T.BoxGeometry(esp, esp, 1), mat); m.userData.mecBascula = true; return m; }
  function ligar(T, m, A, B) { const d = new T.Vector3().subVectors(B, A), L = Math.max(1e-4, d.length()); m.position.copy(A).addScaledVector(d, 0.5); m.scale.set(1, 1, L); m.quaternion.setFromUnitVectors(Z(T), d.multiplyScalar(1 / L)); }

  /** [348ª] "A sistemática de haste e alavanca para abrir e fechar as bandeiras e janelas basculantes é como na imagem 'haste e alavanca da
   *  janela basculante.png'. É um desenho lateral. Os dois eixos em vermelho nas duas extremidades da haste são os eixos que se movem junto com
   *  a haste. Os outros dois eixos são fixos em relação à parede."
   *  QUADRILÁTERO ARTICULADO (4 barras), visto de lado (y para cima, z para dentro da sala):
   *    • EIXO DE GIRO DA JANELA (fixo, W0): a folha gira nele (ângulo θ; a borda de baixo vai para fora).
   *    • EIXO HASTE-JANELA (móvel, A): preso NA FOLHA, um pouco acima do eixo de giro e para o lado de dentro (u = 5 cm ao longo da folha,
   *      v = 2,5 cm para dentro) — gira junto com a folha.
   *    • HASTE (comprimento fixo L): de A até B; desce rente à parede.
   *    • EIXO HASTE-ALAVANCA (móvel, B): na alavanca, a rB = 5,5 cm do eixo dela.
   *    • EIXO ALAVANCA-PAREDE (fixo, L0): a alavanca gira nele; o punho continua na mesma reta, depois de B (a alavanca é uma barra só).
   *  Dado θ: A(θ) sai da rotação da folha; B é a interseção do círculo de raio L em volta de A com o círculo de raio rB em volta de L0 (a
   *  solução mais perto da anterior: o movimento é contínuo, sem pulos); daí o ângulo φ da alavanca. Fechada: alavanca inclinada para cima
   *  (como no desenho); abrindo a folha, a haste desce e a alavanca gira para baixo. Nada desliza: cada pino é uma articulação.
   *  cfg: { xLado, ladoX (−1 esquerda / +1 direita), yEixo, zEixo, alturaFolha, xFolha, zTrilho, yAlavanca, max, cor, wf } */
  function mecanismo(engine, raiz, cfg) {
    const T = engine.THREE, c = cfg;
    const mat = c.wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshStandardMaterial({ color: c.cor != null ? c.cor : 0xd4d7da, roughness: 0.4, metalness: 0.55 });
    const aco = c.wf ? mat : new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.85 });
    const u = 0.05, v = 0.025, rB = 0.055, Lh = 0.17, fi0 = 40 * Math.PI / 180, xl = c.xLado, zr = c.zTrilho;
    const W0 = V3(T, xl, c.yEixo, c.zEixo);
    const A = (th) => V3(T, xl, c.yEixo + u * Math.cos(th) - v * Math.sin(th), c.zEixo + u * Math.sin(th) + v * Math.cos(th));
    const L0 = V3(T, xl, c.yAlavanca, zr + 0.01);
    const Bde = (fi) => V3(T, xl, L0.y + rB * Math.sin(fi), L0.z + rB * Math.cos(fi));
    const Lhaste = A(0).distanceTo(Bde(fi0));
    /* B: interseção dos círculos (A, L) e (L0, rB) no plano y-z, a mais perto de "perto" */
    function resolverB(Ap, perto) {
      const dy = Ap.y - L0.y, dz = Ap.z - L0.z, d = Math.max(1e-6, Math.hypot(dy, dz));
      const a = (rB * rB - Lhaste * Lhaste + d * d) / (2 * d), h = Math.sqrt(Math.max(0, rB * rB - a * a));
      const py = L0.y + a * dy / d, pz = L0.z + a * dz / d, s1 = V3(T, xl, py + h * dz / d, pz - h * dy / d), s2 = V3(T, xl, py - h * dz / d, pz + h * dy / d);
      return s1.distanceTo(perto) <= s2.distanceTo(perto) ? s1 : s2;
    }
    const add = (m) => { raiz.add(m); return m; };
    /* fixos: chapa do eixo da alavanca (na parede) e o mancal do eixo de giro da janela */
    const shp = new T.Shape(); shp.moveTo(-0.03, -0.04); shp.lineTo(0.03, -0.04); shp.lineTo(0.012, 0.045); shp.lineTo(-0.012, 0.045); shp.closePath();
    const sup = add(new T.Mesh(new T.ExtrudeGeometry(shp, { depth: 0.004, bevelEnabled: false }), mat)); sup.position.set(L0.x, L0.y, zr + 0.002);
    [[-0.016, -0.026], [0.016, -0.026]].forEach(([dx, dy]) => { const pf = add(new T.Mesh(new T.CylinderGeometry(0.0055, 0.0055, 0.004, 10), aco)); pf.rotation.x = Math.PI / 2; pf.position.set(L0.x + dx, L0.y + dy, zr + 0.008); });
    const hub = add(new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.014, 14), aco)); hub.rotation.z = Math.PI / 2; hub.position.copy(L0);   /* eixo alavanca-parede (fixo) */
    /* móveis */
    const alav = add(barra(T, aco, 0.011)), punho = add(new T.Group());
    { const col = new T.Mesh(new T.SphereGeometry(0.02, 14, 10), aco); col.scale.set(0.32, 0.75, 1.25); col.position.set(0, 0, 0.02); punho.add(col); }   /* ponta achatada (colher) */
    const hasteM = add(barra(T, mat, 0.009)), manivela = add(barra(T, aco, 0.008));
    const pino = () => { const p = add(new T.Mesh(new T.CylinderGeometry(0.0062, 0.0062, 0.022, 8), aco)); p.rotation.z = Math.PI / 2; return p; };
    const pA = pino(), pB = pino();
    const st = { th: 0, fi: fi0, B: Bde(fi0) };
    function atualizar(th) {
      th = Math.max(0, Math.min(c.max, +th || 0));
      const Ap = A(th), B = resolverB(Ap, st.B), fi = Math.atan2(B.y - L0.y, B.z - L0.z);
      const E = V3(T, xl, L0.y + Lh * Math.sin(fi), L0.z + Lh * Math.cos(fi));
      ligar(T, alav, L0, E); punho.position.copy(E); punho.rotation.set(-fi, 0, 0);
      ligar(T, hasteM, Ap, B);
      const Wc = V3(T, c.xFolha, c.yEixo - v * Math.sin(th) * 0.2, c.zEixo + v * Math.cos(th) * 0.4); ligar(T, manivela, Wc, Ap);   /* braço curto preso à folha até o eixo haste-janela */
      pA.position.copy(Ap); pB.position.copy(B);
      st.th = th; st.fi = fi; st.A = Ap; st.B = B; st.E = E; st.W0 = W0; st.L0 = L0;
      /* nomes antigos (compatibilidade com quem lia o mecanismo de 5 barras) */
      st.H = Ap; st.Q = Ap; st.C = B;
    }
    atualizar(0);
    return { atualizar, st, geo: { L0, P: L0, W0, rB, Lhaste, Lh, u, v, zr, xl, A0: A(0), H0: A(0).y } };
  }

  /* ─────────── janela basculante alta (aluminio_basculante) ─────────── */
  const lado = (el) => (el.ladoBasc335 === 'direita' || el.ladoBasc335 === 'ambas') ? el.ladoBasc335 : 'esquerda';
  function nomes(el) { const l = lado(el); return l === 'ambas' ? ['Folha esquerda (basculante, eixo em cima)', 'Folha direita (basculante, eixo em cima)'] : ['Folha ' + l + ' (basculante, eixo em cima)']; }
  function construir(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe';
    const { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1);
    const W = Math.max(0.4, +el.largura || 2.155), H = Math.max(0.2, +el.altura || 0.46), cor = JF.corEsquadria(el);
    const mat = JF.materialDe(T, wf, cor, 'aluminio'), F = JF.fabrica(engine, T, mat);
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const b = 0.03, d = 0.06, mont = 0.035, wi = W - 2 * b, hi = H - 2 * b, l = lado(el);
    F.anel(raiz, W, H, d, b, 0, H / 2, 0);
    let partes;   /* [x0, x1, abre] */
    if (l === 'ambas') { const w = (wi - mont) / 2; partes = [[-wi / 2, -wi / 2 + w, true], [wi / 2 - w, wi / 2, true]]; }
    else { const b348 = el.basc348 || {}, wl = b348.abreLarg > 0 ? Math.max(0.1, Math.min(wi - mont - 0.1, +b348.abreLarg)) : (wi - mont) * 0.52, wr = wi - mont - wl;   /* [348ª] largura da parte que abre ("a parte que se pode abrir é maior que a parte que não pode se abrir") */ partes = l === 'esquerda' ? [[-wi / 2, -wi / 2 + wl, true], [wi / 2 - wr, wi / 2, false]] : [[-wi / 2, -wi / 2 + wr, false], [wi / 2 - wl, wi / 2, true]]; }
    F.caixa(raiz, mont, hi, d, (partes[0][1] + partes[1][0]) / 2, H / 2, 0);   /* montante central */
    const folhas = [];
    partes.forEach(([x0, x1, abre]) => {
      const w = x1 - x0, cx = (x0 + x1) / 2;
      const b348 = el.basc348 || {}, papelM = () => (wf ? mat : new T.MeshLambertMaterial({ color: 0xf3f0e6, transparent: true, opacity: 0.94, side: T.DoubleSide }));   /* [348ª] parte coberta com papel */
      if (!abre) { F.anel(raiz, w, hi, 0.018, 0.012, cx, H / 2, 0); F.vidro(raiz, w - 0.024, hi - 0.024, cx, H / 2, 0); if (b348.papelFixa) F.caixa(raiz, w - 0.03, hi - 0.03, 0.0008, cx, H / 2, 0.004, papelM()); return; }   /* parte fixa: só o baguete */
      const g = new T.Group(), yE = H - b - 0.002, zE = -d / 2 + 0.014; g.position.set(cx, yE, zE); raiz.add(g);
      JF.folha(F, g, w - 0.004, hi - 0.004, 0.025, 0.025, 0, -(hi - 0.004) / 2, 0, 0, null);   /* caixilho interno (só na que abre) + vidro */
      if (b348.papelAbre) F.caixa(g, w - 0.06, hi - 0.06, 0.0008, 0, -(hi - 0.004) / 2, 0.006, papelM());
      const ladoX = cx < 0 ? -1 : 1, mec = mecanismo(engine, raiz, { xLado: ladoX * (W / 2 - 0.015), ladoX, yEixo: yE, zEixo: zE, alturaFolha: hi, xFolha: cx + ladoX * (w / 2 - 0.03), zTrilho: esp / 2 + 0.012, yAlavanca: -0.5, max: 35 * Math.PI / 180, cor, wf });
      folhas.push({ grupo: g, modo: 'giroX', sinal: 1, max: 35 * Math.PI / 180, nome: 'Folha ' + (ladoX < 0 ? 'esquerda' : 'direita') + ' (basculante, eixo em cima)', saida: { fora: hi * Math.sin(35 * Math.PI / 180), dentro: 0 }, mec });
    });
    if (el.grade) JF.grade(engine, el, raiz, W, H, esp, folhas);
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id };
    JF.registrarPick(engine, el, raiz, W, H, baseY, pos);
    JF.registrarRuntime(engine, el, raiz, folhas);
    return raiz;
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !window.JanelasFolhas333 || !JanelasFolhas333.registrarRuntime) return false; if (E.prototype._bs335) return true; E.prototype._bs335 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind !== 'janela' || !el || el.tipo !== 'aluminio_basculante' || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments);
      const g = this._group, antes = g ? g.children.length : 0; if (this._jf333) this._jf333.delete(el.id);
      try { construir(this, el, mapData); } catch (e) { console.warn('[Basculante 335]', e); return b0.apply(this, arguments); }
      try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
      try { JanelasFolhas333.desviarEntreFaces(this, el, mapData, g.children.slice(antes)); } catch (e) { /* ignora */ }
    };
    return true;
  }

  /* ─────────── modo estudo (documentação da Janela) ─────────── */
  const TXT = {
    oque: '<b>Báscula</b> é a folha que gira num eixo horizontal. Na <b>maxim-ar</b> (e na "basculante alta" do app) o eixo fica <b>em cima</b> e a borda de baixo vai para fora; na basculante clássica o eixo fica no meio da altura. Como a folha fica no alto, longe da mão, ela é movida por um <b>comando a distância</b>: uma <b>alavanca</b> na altura da mão, uma <b>biela</b> curta, uma <b>haste</b> vertical presa em guias rente ao marco e um <b>braço</b> articulado que empurra a folha. Girar a alavanca para cima sobe a haste; a haste empurra o braço; o braço gira a folha.',
    cadeia: 'É um <b>quadrilátero articulado</b> (4 barras): dois eixos <b>fixos</b> em relação à parede — o <b>eixo de giro da janela</b> e o <b>eixo alavanca-parede</b> — e dois eixos <b>móveis</b>, nas pontas da haste — o <b>eixo haste-janela</b> (preso na folha, um pouco acima do eixo de giro e para o lado de dentro) e o <b>eixo haste-alavanca</b>. Cada barra tem comprimento fixo; para cada ângulo da folha existe uma única posição da haste e da alavanca (o app calcula a interseção dos dois círculos: o da haste em volta do eixo haste-janela e o do eixo haste-alavanca em volta do eixo da alavanca).',
    limites: 'A abertura é limitada (35° no app). Com a folha fechada a alavanca fica inclinada para cima (como no desenho); abrindo, a folha gira, o eixo haste-janela desce e vai para dentro, a haste desce e a alavanca gira para baixo. Fechando, o contrário. Como a haste é presa nas duas pontas, ela não desliza: transmite o giro da alavanca para a folha.',
  };
  function estudo(opc) {
    const E3 = window.Estudo320; if (!E3) { try { Utils.toast('Modo estudo indisponível nesta versão.'); } catch (e) { /* ignora */ } return; }
    const o = opc || {}; let th = 0.3;
    E3.janela({ titulo: '🔬 Janela basculante — o mecanismo de báscula', voz: !!o.voz, aba: o.aba || 'esq2d', velGlobal: true,
      abas: [{ id: 'esq2d', rotulo: '📐 Esquema 2D (de lado)' }, { id: 'cena3d', rotulo: '🧊 3D — a janela' }, { id: 'oque', rotulo: '📖 O que é' }],
      aoTrocar(id, api) {
        if (id === 'oque') { api.texto('<p>' + TXT.oque + '</p><p>' + TXT.cadeia + '</p><p>' + TXT.limites + '</p>', 'A báscula é a folha que gira num eixo horizontal, movida por uma haste e uma alavanca: um quadrilátero articulado.'); return; }
        if (id === 'esq2d') {
          if (!window.THREE && window.Engine3D) { const pr = Engine3D._threePromise || (Engine3D._loadThreeViaScriptTag && Engine3D._loadThreeViaScriptTag()); if (pr && pr.then) { api.texto('<p>carregando o 3D do esquema…</p>'); pr.then(() => { if (api.vivo && api.aba === 'esq2d') api.trocar('esq2d'); }); return; } }
          /* vista lateral (corte): parede à esquerda? não — a janela de lado: z (fora ←→ dentro) na horizontal, y na vertical */
          const geo = { hb: 0.5, a: 0.41, zE: -0.016, zr: 0.087, yE: 0.47, yAl: -0.35 };
          const fake = { THREE: window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE) };
          let mec = null; const T = fake.THREE;
          if (T) { const raiz = new T.Group(); mec = mecanismo({ THREE: T }, raiz, { xLado: 0, ladoX: -1, yEixo: geo.yE, zEixo: geo.zE, alturaFolha: geo.hb, xFolha: 0, zTrilho: geo.zr, yAlavanca: geo.yAl, max: 35 * Math.PI / 180, cor: 0xd4d7da }); }
          const [rg] = E3.controles(api, [['range', 'Abertura da folha', 0, 35, 1, Math.round(th * 180 / Math.PI), (v) => { th = v * Math.PI / 180; }, (v) => v + '°'], ['check', 'animar (abre e fecha)', !!o.animar, (v) => { anim = v; }]]);
          let anim = !!o.animar;
          E3.tela2D(api, (g, W, H, t) => {
            if (anim) th = (0.5 - 0.5 * Math.cos(t * 1.2)) * 35 * Math.PI / 180;
            if (!mec) { g.fillStyle = '#e2e8f0'; g.fillText('3D indisponível para o esquema.', 20, 30); return; }
            mec.atualizar(th); const s = mec.st, k = Math.min(W / 0.9, H / 1.35), ox = W * 0.55, oy = H * 0.12 + 0.55 * k, X = (z) => ox + z * k, Y = (y) => oy - y * k;
            g.fillStyle = '#334155'; g.fillRect(X(geo.zr), Y(0.05), 0.06 * k, (0.05 - geo.yAl + 0.12) * k);   /* parede (de lado), onde a alavanca é presa */
            g.fillStyle = '#94a3b8'; g.fillText('fora ←', X(-0.42), Y(0.66)); g.fillText('→ dentro', X(0.16), Y(0.66)); g.fillText('PAREDE', X(geo.zr) + 0.07 * k, Y(geo.yAl + 0.25));
            const L = (P1, P2, cor, w) => { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(X(P1.z), Y(P1.y)); g.lineTo(X(P2.z), Y(P2.y)); g.stroke(); };
            const Pn = (P1, cor, r) => { g.fillStyle = cor; g.beginPath(); g.arc(X(P1.z), Y(P1.y), r || 4, 0, Math.PI * 2); g.fill(); };
            const eixo = { z: geo.zE, y: geo.yE }, pe = { z: geo.zE - geo.hb * Math.sin(s.th), y: geo.yE - geo.hb * Math.cos(s.th) }, topo = { z: geo.zE + 0.07 * Math.sin(s.th), y: geo.yE + 0.07 * Math.cos(s.th) };
            L(topo, pe, '#7dd3fc', 7); L(eixo, s.A, '#cbd5e1', 3);   /* janela e o braço curto até o eixo haste-janela */
            L(s.A, s.B, '#e2e8f0', 4); L(mec.geo.L0, s.E, '#22c55e', 6);   /* haste; alavanca (verde, como no desenho) */
            Pn(eixo, '#111827', 6); Pn(mec.geo.L0, '#111827', 6); Pn(s.A, '#ef4444', 5); Pn(s.B, '#ef4444', 5);   /* fixos em preto, móveis em vermelho */
            g.fillStyle = '#e2e8f0'; g.fillText('JANELA', X(pe.z) - 50, Y(pe.y) + 4); g.fillText('eixo de giro da janela (fixo)', X(eixo.z) + 10, Y(eixo.y) - 6);
            g.fillStyle = '#fca5a5'; g.fillText('eixo haste-janela (móvel)', X(s.A.z) - 150, Y(s.A.y) - 8); g.fillText('eixo haste-alavanca (móvel)', X(s.B.z) - 165, Y(s.B.y) + 4);
            g.fillStyle = '#e2e8f0'; g.fillText('HASTE', X((s.A.z + s.B.z) / 2) + 8, Y((s.A.y + s.B.y) / 2)); g.fillText('eixo alavanca-parede (fixo)', X(mec.geo.L0.z) + 10, Y(mec.geo.L0.y) + 16); g.fillStyle = '#86efac'; g.fillText('ALAVANCA', X(s.E.z) - 70, Y(s.E.y) - 6);
            g.fillStyle = '#facc15'; g.fillText('θ folha = ' + (s.th * 180 / Math.PI).toFixed(1) + '°   ·   φ alavanca = ' + (s.fi * 180 / Math.PI).toFixed(1) + '°   ·   a haste desceu ' + ((mec.geo.H0 - s.A.y) * 100).toFixed(1) + ' cm', 12, H - 12);
            if (rg && rg.querySelector && !anim) { /* ok */ }
          });
          api.texto('<p>' + TXT.cadeia + '</p>', 'Arraste o controle para abrir a folha: a haste e a alavanca acompanham (eixos fixos em preto, móveis em vermelho).');
          return;
        }
        if (id === 'cena3d') {
          let fr = 0.5;
          E3.cena3D(api, { tipo: 'vazio', afastar: 1.4, mapa: (m) => { m.walls = m.walls || []; m.walls.push({ id: 'w-est', x1: -1.6, y1: 0, x2: 1.6, y2: 0, height: 1.6, espessura: 0.15, piso: 0 }); m.janelas = [{ id: 'j-est', tipo: 'aluminio_basculante', parentWallId: 'w-est', posAoLongoDaParede: 1.6, largura: 2.155, altura: 0.46, alturaPeitoril: 1.0, folhas333: [fr], ladoBasc335: o.lado || 'esquerda', anguloExtra: 0 }]; } }).then((st) => {
            if (!st || !st.E) return; st.orb.alvo = new st.T.Vector3(0, 1.0, 0); st.orb.d = 3.2; st.orb.yaw = 2.6; st.orb.pitch = 0.15;
            const j = () => st.E.mapData && st.E.mapData.janelas && st.E.mapData.janelas[0];
            E3.controles(api, [['range', 'Abertura (%)', 0, 100, 5, 50, (v) => { fr = v / 100; const x = j(); if (x) x.folhas333 = [fr, fr]; }, (v) => v + '%'],
              ['select', 'Parte que abre', [['esquerda', 'esquerda'], ['direita', 'direita'], ['ambas', 'as duas']], o.lado || 'esquerda', (v) => { o.lado = v; api.trocar('cena3d'); }]]);
            const tick = () => { if (!st.vivo) return; try { if (st.E && st.E._updateDoorAnimations) st.E._updateDoorAnimations(1 / 60); } catch (e) { /* ignora */ } requestAnimationFrame(tick); }; tick();
          });
          api.texto('<p>A mesma janela do cenário (a mesma montagem e a mesma animação). Gire com o botão esquerdo, aproxime com a roda. A alavanca fica 50 cm abaixo da janela, na parede; a haste sobe rente à parede até o eixo haste-janela, preso na folha.</p>');
        }
      } });
  }
  function registrarEstudo() {
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    if (!window.ObjDocsEstudos.janela) window.ObjDocsEstudos.janela = [];
    if (!window.ObjDocsEstudos.janela.some((x) => x && x.id === 'bascula335')) window.ObjDocsEstudos.janela.push({ id: 'bascula335', rotulo: '⚙️ Mecanismo de báscula (haste e alavanca)', abrir: () => estudo({ aba: 'esq2d', animar: true }) });
  }
  registrarEstudo(); window.addEventListener('load', registrarEstudo);
  (function tentar(n) { if (!instalarMotor() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  window.JanelasBascula335 = { mecanismo, construir, nomes, estudo };
})();
