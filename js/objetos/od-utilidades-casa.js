/* =====================================================================================================================
 * js/objetos/od-utilidades-casa.js — [280ª rodada, 23/10/2026] BASE DOS OBJETOS NOVOS DE CASA/COZINHA/OFICINA/ELETRÔNICA
 *
 *   • Categorias novas do catálogo (Ferramentas › Objetos › "Por categoria"), mais intuitivas que a lista do pedido: Casa (móveis, enxoval e
 *     limpeza), Cozinha e louças, Alimentos, Vestuário e calçados, Jardinagem, Ferramentas e ferragens, Eletrônica (bancada), Papelaria
 *     (escritório e escola), Farmácia e higiene, Rural, cercas e portões. window.CatalogoCasa.categoria(tipo, id) põe um tipo numa delas.
 *   • window.Liquido — RECIPIENTES COM LÍQUIDO ("os recipientes como copo devem poder ser enchidos e ter dinâmica de fluidos"):
 *       – cada tipo de recipiente informa a capacidade (L) e o perfil interno (raio × altura) — Liquido.registrar(tipo, { cap, perfil });
 *       – obj.liquido = { tipo: 'agua' | 'cafe' | 'leite' | 'cha' | 'suco' | 'refrigerante' | 'alcool' | 'querosene' | …, nivel: 0…1 };
 *       – o líquido é desenhado com o volume seguindo a parede interna até o nível; a SUPERFÍCIE fica sempre na horizontal (mesmo com o
 *         recipiente inclinado) e balança como uma mola amortecida quando o recipiente é movido (aceleração → inclinação da superfície);
 *       – com o recipiente na mão: mirando uma pia/torneira/bebedouro → "encher com água"; mirando outro recipiente → "despejar" (transfere
 *         o volume, respeitando a capacidade de cada um); R → esvazia (derrama); o painel tem o nível e o tipo do líquido.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;

  /* ─────────────── categorias ─────────────── */
  const CATS = [
    { id: 'casa', label: 'Casa — móveis, enxoval e limpeza', cor: '#b07a4a', icone: '🏠' },
    { id: 'cozinha', label: 'Cozinha, louças e eletrodomésticos', cor: '#e07a3a', icone: '🍳' },
    { id: 'alimentos', label: 'Alimentos', cor: '#d4a017', icone: '🍎' },
    { id: 'vestuario', label: 'Vestuário e calçados', cor: '#7a5fc8', icone: '👕' },
    { id: 'jardim', label: 'Jardinagem', cor: '#3f9a4a', icone: '🌱' },
    { id: 'ferramentas', label: 'Ferramentas e ferragens', cor: '#c0392b', icone: '🛠️' },
    { id: 'eletronica', label: 'Eletrônica (bancada, componentes e protoboard)', cor: '#1f9d8a', icone: '🔌' },
    { id: 'papelaria', label: 'Papelaria — escritório e escola', cor: '#3b82c4', icone: '✏️' },
    { id: 'saude', label: 'Farmácia e higiene (banheiro)', cor: '#e05a8a', icone: '🧴' },
    { id: 'rural', label: 'Rural, madeira, cercas e portões', cor: '#7c6a3c', icone: '🚜' },
  ];
  (function instalarCats() {
    const C = window.ObjCategorias; if (!C) { setTimeout(instalarCats, 100); return; }
    const L = C.CATEGORIAS, iOutros = L.findIndex((c) => c.id === 'outros');
    CATS.forEach((c) => { if (!L.some((x) => x.id === c.id)) L.splice(iOutros >= 0 ? L.findIndex((x) => x.id === 'outros') : L.length, 0, c); });
  })();
  const pendCat = [];
  function categoria(tipo, id) { const C = window.ObjCategorias; if (C && C.definir) C.definir(tipo, id); else pendCat.push([tipo, id]); }
  setTimeout(function f() { const C = window.ObjCategorias; if (!C) { setTimeout(f, 200); return; } pendCat.splice(0).forEach(([t, i]) => C.definir(t, i)); }, 0);

  /* ─────────────── líquidos ─────────────── */
  const TIPOS = {
    agua: { rotulo: 'Água', cor: 0x8fc9f2, op: 0.42 },
    cafe: { rotulo: 'Café', cor: 0x2b1408, op: 0.94 },
    leite: { rotulo: 'Leite', cor: 0xf3efe4, op: 0.97 },
    cafe_leite: { rotulo: 'Café com leite', cor: 0x9a6a44, op: 0.96 },
    cha: { rotulo: 'Chá', cor: 0x9a5a1e, op: 0.78 },
    suco: { rotulo: 'Suco de laranja', cor: 0xf59e0b, op: 0.88 },
    refrigerante: { rotulo: 'Refrigerante (cola)', cor: 0x3a1a0a, op: 0.86 },
    alcool: { rotulo: 'Álcool', cor: 0xeef5ff, op: 0.22 },
    isopropilico: { rotulo: 'Álcool isopropílico', cor: 0xf2f7ff, op: 0.2 },
    querosene: { rotulo: 'Querosene', cor: 0xf2e2a0, op: 0.4 },
    agua_sanitaria: { rotulo: 'Água sanitária', cor: 0xe8f0cf, op: 0.5 },
    oleo: { rotulo: 'Óleo de cozinha', cor: 0xe8b830, op: 0.75 },
    tinta: { rotulo: 'Tinta', cor: 0xf2f2f0, op: 1 },
    sopa: { rotulo: 'Sopa/caldo', cor: 0xc8862e, op: 0.95 },
  };
  const REC = {};   /* tipo → { cap(modelo) → L, perfil(modelo, c) → [[r, y]…], nivelPadrao, tipoPadrao } */
  const _matLiq = {};
  function matLiq(T, tipo) {
    const t = TIPOS[tipo] || TIPOS.agua; if (_matLiq[tipo]) return _matLiq[tipo];
    const m = new T.MeshStandardMaterial({ color: t.cor, roughness: tipo === 'leite' || tipo === 'tinta' ? 0.55 : 0.12, metalness: 0, transparent: t.op < 1, opacity: t.op, depthWrite: t.op > 0.8, side: T.DoubleSide });
    m.userData = { odCompartilhado: true, compartilhado: true }; _matLiq[tipo] = m; return m;
  }
  const liqDe = (obj, tipoObj) => { const r = REC[tipoObj] || {}; const l = (obj && obj.liquido) || null; return { tipo: (l && l.tipo) || r.tipoPadrao || 'agua', nivel: l && Number.isFinite(+l.nivel) ? Math.max(0, Math.min(1, +l.nivel)) : (r.nivelPadrao || 0) }; };
  /** raio da parede interna na altura y (perfil [[r, y]…] crescente em y) */
  function raioEm(perfil, y) {
    if (y <= perfil[0][1]) return perfil[0][0];
    for (let i = 1; i < perfil.length; i++) { const a = perfil[i - 1], b = perfil[i]; if (y <= b[1]) { const t = (y - a[1]) / Math.max(1e-9, b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } }
    return perfil[perfil.length - 1][0];
  }
  /** Desenha o líquido (volume + superfície que balança) no recipiente em construção. (x, z) = centro do eixo; perfil interno em coordenadas
   *  locais do objeto. Devolve a altura da superfície (ou null, vazio). */
  function desenhar(P, c, perfil, x, z, opc) {
    opc = opc || {}; const { T } = c, L = liqDe(c.obj, c.obj && c.obj.tipo); if (opc.liq) Object.assign(L, opc.liq);
    if (!(L.nivel > 0.002) || !perfil || perfil.length < 2) return null;
    const y0 = perfil[0][1], y1 = perfil[perfil.length - 1][1], yN = y0 + (y1 - y0) * L.nivel, encolhe = opc.folga == null ? 0.0008 : opc.folga;
    const pts = [[0, y0 + 0.0004]]; perfil.forEach(([r, y]) => { if (y < yN) pts.push([Math.max(0.0005, r - encolhe), Math.max(y, y0 + 0.0004)]); });
    const rN = Math.max(0.0005, raioEm(perfil, yN) - encolhe); pts.push([rN, yN], [0, yN]);
    const mat = matLiq(T, L.tipo);
    P.torno(pts, x || 0, 0, z || 0, mat, { seg: opc.seg || 28, solta: true });
    const sup = P.add(new T.CircleGeometry(rN, opc.seg || 28), mat, x || 0, yN + 0.0002, z || 0, { rx: -Math.PI / 2, solta: true });
    if (sup) { sup.userData.liq280 = { r: rN }; sup.renderOrder = 3; }
    if (opc.espuma && (L.tipo === 'cafe' || L.tipo === 'cafe_leite' || L.tipo === 'refrigerante')) { const e = P.add(new T.RingGeometry(rN * 0.82, rN, opc.seg || 28), matLiq(T, 'leite'), x || 0, yN + 0.0004, z || 0, { rx: -Math.PI / 2, solta: true }); if (e) { e.userData.liq280 = { r: rN }; e.material = new T.MeshStandardMaterial({ color: L.tipo === 'refrigerante' ? 0xd8c4a8 : 0xa8784a, roughness: 0.8, transparent: true, opacity: 0.85 }); } }
    return yN;
  }

  /* dinâmica da superfície: mola amortecida guiada pela aceleração do recipiente (no mundo); sempre horizontal no repouso */
  const DIN = { lista: [], t: 0 };
  function passoDinamica(dt, view, eng) {
    if (!eng || !eng._group || !eng.THREE) return;
    const T = eng.THREE, agora = performance.now();
    if (agora - DIN.t > 900) { DIN.t = agora; const IC = window.IndiceCena372; if (IC) DIN.lista = IC.comMarca(eng._group, 'liq280'); else { const l = []; eng._group.traverse((m) => { if (m.userData && m.userData.liq280) l.push(m); }); DIN.lista = l; } }   /* [372ª] índice da cena */
    if (!DIN.lista.length) return;
    dt = Math.max(0.001, Math.min(0.05, dt || 0.016));
    const v3 = DIN.v3 || (DIN.v3 = new T.Vector3()), qP = DIN.qP || (DIN.qP = new T.Quaternion()), qW = DIN.qW || (DIN.qW = new T.Quaternion()), e = DIN.e || (DIN.e = new T.Euler());
    DIN.lista.forEach((m) => {
      if (!m.parent) return; const st = m.userData.liq280;
      m.parent.updateMatrixWorld(true); m.getWorldPosition(v3);
      if (!st.p) { st.p = v3.clone(); st.v = new T.Vector3(); st.ax = 0; st.az = 0; st.wx = 0; st.wz = 0; }
      const vel = v3.clone().sub(st.p).divideScalar(dt), acc = vel.clone().sub(st.v).divideScalar(dt); st.p.copy(v3); st.v.copy(vel);
      const k = 0.012, alvoX = Math.max(-0.45, Math.min(0.45, acc.z * k)), alvoZ = Math.max(-0.45, Math.min(0.45, -acc.x * k));
      const K = 90, Cm = 6.5;   /* rigidez e amortecimento da "onda" */
      st.wx += ((alvoX - st.ax) * K - st.wx * Cm) * dt; st.wz += ((alvoZ - st.az) * K - st.wz * Cm) * dt; st.ax += st.wx * dt; st.az += st.wz * dt;
      e.set(-Math.PI / 2 + st.ax, 0, st.az); qW.setFromEuler(e); m.parent.getWorldQuaternion(qP); m.quaternion.copy(qP.invert().multiply(qW));
    });
  }
  (function ganchoDin() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoDin, 300); return; } if (E._liq280) return; E._liq280 = true; E.porQuadro.push((dt, view, eng) => { try { passoDinamica(dt, view, eng || (view && view._engine)); } catch (er) { /* ignora */ } }); })();

  /* encher / despejar / esvaziar com o recipiente na mão */
  const FONTES = { pia: 1, bebedouro: 1, lavatorio_suspenso: 1, bancada_cubas: 1, 'chuveiro-eletrico': 1, 'torneira-jardim': 1, mangueira: 1, filtro_agua: 1 };
  const capDe = (tipo, modelo) => { const r = REC[tipo]; if (!r) return 0; return typeof r.cap === 'function' ? r.cap(modelo) : (r.cap || 0.25); };
  const nomeObj = (o) => (o.nome || (OD.REG[o.tipo] && (OD.REG[o.tipo].nomeMao || OD.REG[o.tipo].rotulo)) || o.tipo).split(' — ')[0].split(' (')[0];
  function gravarObj(o, patch) {
    /* [282ª] ligar/desligar: guarda a rotação do momento das partes giratórias (globo, planetário…) para não voltarem à pose inicial */
    try { if (patch && Object.prototype.hasOwnProperty.call(patch, 'ligado') && window.ObjDet && ObjDet.capturarGiros) { const gz = ObjDet.capturarGiros(o); if (gz) patch = Object.assign({}, patch, { giros282: Object.assign({}, o.giros282 || {}, gz) }); } } catch (e) { /* ignora */ }
    try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); }
    try { const V = window.View3D, eng = V && V._engine, oo = V && V._map && (V._map.objects || []).find((x) => x.id === o.id); if (eng && oo) eng.rebuildObjectIncremental(oo); } catch (e) { /* ignora */ }
  }
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 1800 }); } catch (e) { /* ignora */ } };
  function instalarMao() {
    const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(instalarMao, 300); return; } if (M._liq280) return; M._liq280 = true;
    M.registrarAlvos((view, tipo, mao) => {
      if (!REC[tipo] || !mao) return [];
      const eng = view._engine, T = eng.THREE, out = [], dados = mao.dados || {}, cap = capDe(tipo, dados.modelo), L = liqDe(dados, tipo), vol = L.nivel * cap;
      (view._map.objects || []).forEach((o) => {
        const ehFonte = FONTES[o.tipo], ehRec = REC[o.tipo] && !o._naMao; if (!ehFonte && !ehRec) return;
        const dx = (o.x || 0) - view._camera.x, dz = (o.y || 0) - view._camera.z; if (dx * dx + dz * dz > 9) return;
        const alt = (window.Mapping && Mapping.alturaPiso ? 0 : 0) + (+o.elevacao || 0) + (o.piso || 0) * ((view._map && view._map.alturaPiso) || 2.8);
        const h = +o.altura || 0.1, w = new T.Vector3(o.x || 0, alt + h + 0.04, o.y || 0);
        if (ehFonte && L.nivel < 0.999) out.push({ w, q: new T.Quaternion(), livre: true, dy: 0.02, rotulo: nomeObj(o), acao: 'Encher com água (' + nomeObj(o) + ')', manter: true, encaixar: (d) => { toast('💧 Cheio de água.'); return Object.assign({}, d, { liquido: { tipo: 'agua', nivel: 1 } }); } });
        if (ehRec && vol > 1e-5) {
          const capB = capDe(o.tipo, o.modelo), LB = liqDe(o, o.tipo), volB = LB.nivel * capB, cabe = Math.max(0, capB - volB); if (cabe < 1e-5) return;
          out.push({ w, q: new T.Quaternion(), livre: true, inclina: -0.9, dy: 0.06, rotulo: nomeObj(o), acao: 'Despejar ' + (TIPOS[L.tipo] || TIPOS.agua).rotulo.toLowerCase() + ' em ' + nomeObj(o), manter: true, encaixar: (d) => {
            const passa = Math.min(vol, cabe), tipoB = volB > 1e-5 && LB.tipo !== L.tipo ? ((LB.tipo === 'cafe' && L.tipo === 'leite') || (LB.tipo === 'leite' && L.tipo === 'cafe') ? 'cafe_leite' : LB.tipo) : L.tipo;
            gravarObj(o, { liquido: { tipo: tipoB, nivel: Math.min(1, (volB + passa) / capB) } });
            toast('🫗 ' + Math.round(passa * 1000) + ' mL despejados em ' + nomeObj(o) + '.');
            return Object.assign({}, d, { liquido: { tipo: L.tipo, nivel: Math.max(0, (vol - passa) / cap) } });
          } });
        }
      });
      return out;
    });
    M.registrarTeclaR('*', (d, mao) => { if (!REC[mao.tipo]) return null; const L = liqDe(d, mao.tipo); if (!(L.nivel > 0)) { toast('Já está vazio.'); return null; } toast('💦 ' + (TIPOS[L.tipo] || TIPOS.agua).rotulo + ' derramado(a).'); return Object.assign({}, d, { liquido: { tipo: L.tipo, nivel: 0 } }); });
  }
  instalarMao();

  /** campos do painel (nível e tipo do líquido) — para os recipientes */
  function painelLiq(obj) {
    if (!REC[obj.tipo]) return '';
    const L = liqDe(obj, obj.tipo), cap = capDe(obj.tipo, obj.modelo);
    return '<div class="map-panel-section"><div class="map-panel-section-title">💧 Conteúdo (' + (cap >= 1 ? cap.toFixed(1).replace('.', ',') + ' L' : Math.round(cap * 1000) + ' mL') + ')</div>'
      + '<label class="map-panel-field"><span>Líquido</span><select id="liq-tipo">' + Object.keys(TIPOS).map((k) => '<option value="' + k + '"' + (k === L.tipo ? ' selected' : '') + '>' + TIPOS[k].rotulo + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field"><span>Nível (%)</span><input type="number" id="liq-nivel" min="0" max="100" step="5" value="' + Math.round(L.nivel * 100) + '"></label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E pega; com ele na mão, mire uma pia/torneira/bebedouro (encher) ou outro recipiente (despejar); R esvazia.</div></div>';
  }
  function ligarLiq(panel, obj, salvar) {
    if (!REC[obj.tipo]) return;
    const t = panel.querySelector('#liq-tipo'), n = panel.querySelector('#liq-nivel'), up = () => salvar({ liquido: { tipo: t ? t.value : 'agua', nivel: Math.max(0, Math.min(1, (parseFloat(n && n.value) || 0) / 100)) } });
    if (t) t.addEventListener('change', up); if (n) n.addEventListener('change', up);
  }
  /** registra um recipiente: tipo do ObjDet + capacidade + perfil interno (os painéis do tipo ganham os campos do líquido) */
  function registrar(tipo, def) {
    REC[tipo] = def;
    const d = OD.REG[tipo]; if (!d || d._liq280) return; d._liq280 = true;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + painelLiq(obj);
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); ligarLiq(panel, obj, salvar); };
  }
  const ehRecipiente = (tipo) => !!REC[tipo];
  window.Liquido = { TIPOS, REC, registrar, desenhar, liqDe, capDe, raioEm, ehRecipiente, matLiq, passoDinamica };

  /* ─────────────── ajudante comum para registrar os tipos novos ─────────────── */
  /** reg(tipo, { rotulo, icone, cat, mao, padrao, modelos, painelExtra, wireExtra, … }) — registra no ObjDet e na categoria */
  function reg(tipo, def) {
    /* [280ª] o grupo 3D de cada objeto guarda a referência ao objeto do mapa (userData.objRef): a mão, a cafeteira, o soquete, a protoboard
       e o caminhão de lixo acham o grupo do objeto por ela */
    Object.keys(def.modelos).forEach((k) => { const md = def.modelos[k], b = md.build; if (!b || b._ref280) return; md.build = function (P, c) { if (c && c.g && c.obj) c.g.userData.objRef = c.obj; return b.call(this, P, c); }; md.build._ref280 = true; });
    const d = Object.assign({ padrao: Object.keys(def.modelos)[0], semEmpilhar: false }, def);
    OD.registrar(tipo, d);
    if (def.cat) categoria(tipo, def.cat);
    return OD.REG[tipo];
  }
  /** materiais extras comuns */
  const M = {
    porcelana: (K, cor) => K.plastico(cor || 0xf6f4ef, 0.18),
    vidroCopo: (K, cor) => K.vidro(cor || 0xe8f2f6, 0.28),
    inox: (K) => K.metal(0xc9ced3, 0.22),
    aluminio: (K) => K.metal(0xd2d5d8, 0.35),
  };
  /** constrói em medidas fixas (as do modelo) e escala a peça inteira para W × H × D do objeto (painel/2D) */
  function escalado(P, c, w, h, d, fn) {
    const g = P.sub(0, 0, 0, {}, fn);
    if (g && c.W && c.H && c.D) g.scale.set(c.W / w, c.H / h, c.D / d);
    return g;
  }
  /** geometria de torno com faces planas (facetas), ex.: copo americano */
  function tornoFacetado(T, perfil, seg) { const g = new T.LatheGeometry(perfil.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg).toNonIndexed(); g.computeVertexNormals(); return g; }
  /** perfil de parede fina (fundo plano): externo [[r, y]…] de baixo para cima + espessura e → contorno fechado para P.torno */
  function paredeFina(ext, e, eFundo) {
    const pts = [[0, 0]].concat(ext), inn = ext.slice().reverse().map(([r, y]) => [Math.max(0.0005, r - e), Math.max(eFundo == null ? e : eFundo, y)]);
    return pts.concat(inn).concat([[0, eFundo == null ? e : eFundo]]);
  }
  /** perfil interno (para o líquido) a partir do externo */
  function perfilInterno(ext, e, eFundo) { const f = eFundo == null ? e : eFundo, ord = ext.slice().sort((a, b) => a[1] - b[1]); return [[Math.max(0.0005, raioEm(ord, f) - e), f]].concat(ord.filter(([, y]) => y > f + 1e-6).map(([r, y]) => [Math.max(0.0005, r - e), y])); }
  /** material de RÓTULO (embalagens de marcas fictícias): fundo, faixa, nome grande, linha de baixo e um "selo" opcional */
  function rotulo(K, chave, o) {
    return K.textura('rot280_' + chave, (g, w, h) => {
      g.fillStyle = o.fundo || '#ffffff'; g.fillRect(0, 0, w, h);
      if (o.faixa) { g.fillStyle = o.faixa; g.fillRect(0, h * (o.faixaY || 0.62), w, h * (o.faixaH || 0.2)); }
      if (o.desenho) o.desenho(g, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.nome) { g.fillStyle = o.cor || '#1b1b1b'; let fs = Math.round(h * (o.tam || 0.16)); g.font = '900 ' + fs + 'px "Arial Black", Arial, sans-serif'; while (g.measureText(o.nome).width > w * 0.9 && fs > 8) { fs--; g.font = '900 ' + fs + 'px "Arial Black", Arial, sans-serif'; } g.fillText(o.nome, w / 2, h * (o.nomeY || 0.3)); }
      if (o.sub) { g.fillStyle = o.corSub || o.cor || '#333'; let fs = Math.round(h * (o.tamSub || 0.08)); g.font = '700 ' + fs + 'px Arial, sans-serif'; while (g.measureText(o.sub).width > w * 0.92 && fs > 7) { fs--; g.font = '700 ' + fs + 'px Arial, sans-serif'; } g.fillText(o.sub, w / 2, h * (o.subY || 0.5)); }
      if (o.peso) { g.fillStyle = o.corPeso || '#111'; g.font = '700 ' + Math.round(h * 0.07) + 'px Arial, sans-serif'; g.fillText(o.peso, w / 2, h * (o.pesoY || 0.9)); }
    }, o.w || 256, o.h || 256, { roughness: o.rough == null ? 0.55 : o.rough });
  }
  /* animações simples por quadro: userData.odOsc = { eixo, amp, freq } (oscila), odSobe = { dy, vel } (sobe/desce com obj.ligado) */
  const ANIM = { lista: [], t: 0 };
  (function ganchoAnim() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoAnim, 300); return; } if (E._anim280) return; E._anim280 = true; E.porQuadro.push((dt, view, eng) => { try {
    eng = eng || (view && view._engine); if (!eng || !eng._group) return; const agora = performance.now();
    if (agora - ANIM.t > 1000) { ANIM.t = agora; const IC = window.IndiceCena372; if (IC) ANIM.lista = IC.filtrar(eng._group, 'odOscSobe', (m) => !!(m.userData && (m.userData.odOsc || m.userData.odSobe))); else { const l = []; eng._group.traverse((m) => { if (m.userData && (m.userData.odOsc || m.userData.odSobe)) l.push(m); }); ANIM.lista = l; } }   /* [372ª] índice da cena: sem varredura quando nada mudou */
    const t = agora / 1000; ANIM.lista.forEach((m) => { const o = m.userData.odOsc, sb = m.userData.odSobe; if (o) { if (o.base == null) o.base = m.rotation[o.eixo]; m.rotation[o.eixo] = o.base + Math.sin(t * TAUu * (o.freq || 0.25)) * (o.amp || 0.6); } if (sb) { if (sb.base == null) sb.base = m.position.y; const alvo = sb.base + (sb.ativo ? sb.dy : 0); m.position.y += (alvo - m.position.y) * Math.min(1, (dt || 0.016) * (sb.vel || 6)); } });
  } catch (er) { /* ignora */ } }); })();
  const TAUu = Math.PI * 2;
  /** Interação simples de ligar/desligar (E) para tipos com obj.ligado (aspersores, lâmpadas, ventiladores de bancada…) */
  const LIGAVEIS = {};
  function ligavel(tipo, rot) { LIGAVEIS[tipo] = rot || ['ligar', 'desligar']; }
  (function ganchoLig() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoLig, 400); return; } if (I._lig280) return; I._lig280 = true;
    I.registrar({ id: 'ligavel-280', prioridade: 29, alvo(mi) { const o = mi.obj; if (!o || !LIGAVEIS[o.tipo] || (mi.parte && mi.parte !== 'ligar')) return null; if (mi.parte !== 'ligar' && (OD.REG[o.tipo] || {}).mao && !(OD.REG[o.tipo] || {}).ligarSemParte) return null; const r = LIGAVEIS[o.tipo]; return { rotulo: (o.ligado ? r[1] : r[0]), executar: () => { const lig = !o.ligado; gravarObj(o, { ligado: lig }); if (window.AguaPorque380 && /^(torneira-jardim|aspersor)$/.test(o.tipo)) AguaPorque380.mexeu(o, lig); } }; } }); })();   /* [380ª V8] torneira aberta sem água: diz o porquê */
  window.CatalogoCasa = { CATS, categoria, reg, M, TAU: Math.PI * 2, escalado, tornoFacetado, paredeFina, perfilInterno, rotulo, ligavel, gravarObj };
})();
