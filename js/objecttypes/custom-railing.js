/* js/objecttypes/custom-railing.js — [94ª rodada] CustomRailing: objeto "Guarda-Corpo/Corrimão" (tipo 'guarda-corpo').
 *
 * Mesmo padrão de CustomFloor / CustomCeiling / CustomRoof: a classe geradora (AutomatedRailing, js/objecttypes/automated-railing.js) cuida só da geometria 3D; este módulo liga o
 * tipo ao catálogo (ícone + categoria), ao desenho 2D, ao 3D (registro ObjectTypes) e ao banco (JSON). Nada de malha pré-modelada: postes e barras nascem de um trajeto.
 *
 * JSON (obj.guardaCorpo — só o que difere do objeto comum; a caixa x/y/largura/profundidade/angulo/altura/elevacao/cor/piso é a do objeto):
 *   { formato: 'reto'|'L'|'U'|'perimetro', desnivel (m, subida do início ao fim do trajeto; 0 = passarela plana, >0 = corrimão de escada),
 *     espacamentoPostes (m), perfil: 'redondo'|'quadrado', espessura (m), barras (nº de barras intermediárias), material: 'inox'|'aluminio' }
 *   obj.altura = altura total do guarda-corpo (chão → topo do corrimão), obj.elevacao = altura da base (Y local), como em qualquer objeto.
 *
 * TRAJETO (coordenadas locais em metros; x = largura, z = profundidade do mapa 2D; centro = origem do objeto). A caixa (largura × profundidade) escala o trajeto, então o
 * gizmo/escala do objeto continuam valendo:   reto: (−L/2,0)→(L/2,0)   L: (−L/2,−D/2)→(−L/2,D/2)→(L/2,D/2)   U: + (L/2,−D/2)   perimetro: retângulo fechado.
 *   Desnível: a altura de cada ponto é  h = desnivel · (comprimento horizontal acumulado ÷ comprimento total)  — interpolação linear (rampa/escada); o perímetro não sobe. */
(function () {
  'use strict';
  const FORMATOS = { reto: 'Reto (passarela / escada)', L: 'Em L', U: 'Em U', perimetro: 'Perímetro fechado', livre: 'Desenho livre (polilinha)' };
  const MATERIAIS = { inox: 'Inox cromado', aluminio: 'Alumínio pintado' };
  const PERFIS = { redondo: 'Tubo redondo', quadrado: 'Perfil quadrado' };
  /** [105ª] 3 modelos do Guarda-Corpo/Corrimão. `gc` = campos aplicados ao escolher o modelo; `cor`/`altura` = do objeto. */
  const MODELOS = {
    tubular: { rotulo: 'Tubular (postes + barras)', gc: { modelo: 'tubular', espacamentoPostes: 1.0, material: 'inox' }, cor: '#cfd4da', altura: 1.1 },
    amarelo: { rotulo: 'Alumínio (conexões roscadas)', gc: { modelo: 'amarelo', espacamentoPostes: 1.31, espessura: 0.06, barras: 1, perfil: 'redondo', material: 'aluminio', entradaPiso: true, entradaPisoCm: 10, chapaSolda: false, chapaCurva: false, projecaoMinCm: 0 }, cor: '#f2c200', altura: 0.86 },
    inox: { rotulo: 'Inox com balaústres e corrimão duplo', gc: { modelo: 'inox', espacamentoPostes: 1.485, espessura: 0.06, barras: 0, perfil: 'redondo', material: 'inox', entradaPiso: true, entradaPisoCm: 10, prato: true, secundarios: 8, lado: 1 }, cor: '#cfd4da', altura: 1.1 },
    /* [223ª] "deve ter mais uma variação. Ficando os postes verticais e apenas o corrimão que vai e volta com a extremidade de semicírculo" — corrimão
       de dois tubos (0,92 m e 0,70 m, NBR 9050) presos no alto e no meio dos postes, que SEGUE o trajeto dos postes (desce junto em escada/rampa) e
       fecha em semicírculo nas pontas, 30 cm além do último poste. */
    inox_corrimao: { rotulo: 'Inox — postes e corrimão duplo com semicírculo nas pontas', gc: { modelo: 'inox_corrimao', espacamentoPostes: 1.485, espessura: 0.05, barras: 0, perfil: 'redondo', material: 'inox', entradaPiso: true, entradaPisoCm: 10, prato: true, separacaoCm: 22, projecaoCm: 30 }, cor: '#cfd4da', altura: 0.92 },
    /* [271ª] "corrimão fixado na parede — outra opção de corrimão": sem postes; tubo de aço pintado (Ø 4,5 cm) preso por suportes de chapa
       quadrada e braço dobrado, a 4 cm livres da parede (NBR 9050), pontas curvadas para baixo */
    parede: { rotulo: 'Corrimão fixado na parede (suportes de chapa, pontas curvadas)', gc: { modelo: 'parede', espacamentoPostes: 1.2, espessura: 0.045, barras: 0, perfil: 'redondo', material: 'aluminio', lado: 1, afastamentoCm: 4, pontas: 'baixo', pontaCm: 10 }, cor: '#1f74c4', altura: 0.92 },
  };
  /** Campos a gravar no objeto ao escolher/criar com um modelo: { guardaCorpo (parcial), cor, altura }. */
  function aplicarModelo(modelo) { const m = MODELOS[modelo] || MODELOS.tubular; return { gc: { ...m.gc }, cor: m.cor, altura: m.altura }; }
  const PADRAO = { formato: 'reto', desnivel: 0, espacamentoPostes: 1.0, perfil: 'redondo', espessura: 0.05, barras: 2, material: 'inox' };

  /** Espaçamento efetivo: com 'postes intermediários automáticos' desligado (postesAuto === false) só há postes nos vértices. */
  const espEf = (c) => (c.postesAuto === false ? 1e6 : c.espacamentoPostes);

  function cfgDe(obj) {
    const g = Object.assign({}, PADRAO, (obj && obj.guardaCorpo) || {});
    g.modelo = MODELOS[g.modelo] ? g.modelo : 'tubular'; g.formato = FORMATOS[g.formato] ? g.formato : 'reto'; g.perfil = PERFIS[g.perfil] ? g.perfil : 'redondo'; g.material = MATERIAIS[g.material] ? g.material : 'inox';
    g.espacamentoPostes = Math.max(0.1, +g.espacamentoPostes || 1); g.espessura = Math.min(0.3, Math.max(0.01, +g.espessura || 0.05));
    // [116ª] amarelo/inox: espessura e barras só valem o que o usuário editou; antes disso usam o padrão do tipo (objetos antigos guardavam o padrão do tubular)
    if (g.modelo !== 'tubular') { const u = g.editado || {}, d = MODELOS[g.modelo].gc; if (!u.espessura) g.espessura = d.espessura; if (!u.barras) g.barras = d.barras; }
    g.barras = Math.max(0, Math.min(8, Math.round(+g.barras || 0))); g.desnivel = +g.desnivel || 0;
    return g;
  }

  /** Trajeto local [[x, z, h]] (m). */
  function caminho(obj) {
    const c = cfgDe(obj);
    // [100ª] 'livre': trajeto desenhado ponto a ponto (RailingDraw) — c.pontos = [[x, z, h]] em metros relativos ao centro; escala junto com a caixa (largura/profundidade ÷ c.ref).
    if (c.formato === 'livre' && Array.isArray(c.pontos) && c.pontos.length >= 2) {
      const ref = c.ref || {}, sx = (obj.largura || 1) / Math.max(0.01, +ref.l || obj.largura || 1), sz = (obj.profundidade || 1) / Math.max(0.01, +ref.d || obj.profundidade || 1);
      return c.pontos.map((p) => [(+p[0] || 0) * sx, (+p[1] || 0) * sz, +p[2] || 0]);
    }
    const L = Math.max(0.1, obj.largura || 3), D = Math.max(0.1, obj.profundidade || 0.3), hx = L / 2, hz = D / 2;
    const base = c.formato === 'L' ? [[-hx, -hz], [-hx, hz], [hx, hz]]
      : c.formato === 'U' ? [[-hx, -hz], [-hx, hz], [hx, hz], [hx, -hz]]
        : c.formato === 'perimetro' ? [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]]
          : [[-hx, 0], [hx, 0]];
    let total = 0; for (let i = 1; i < base.length; i++) total += Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]);
    let acc = 0;
    return base.map((p, i) => { if (i) acc += Math.hypot(p[0] - base[i - 1][0], p[1] - base[i - 1][1]); return [p[0], p[1], c.formato === 'perimetro' || !total ? 0 : c.desnivel * acc / total]; });
  }

  /** [307ª] trajeto fechado: o perímetro e o desenho livre que veio de um perímetro (guardaCorpo.fechado) — o último ponto repete o primeiro */
  function fechadoDe(c) { return !!c && (c.formato === 'perimetro' || (c.formato === 'livre' && !!c.fechado)); }
  /** Posições dos postes no plano (mesma regra do AutomatedRailing: n = ceil(L/esp) vãos iguais por segmento). */
  function postes(pts, esp) {
    const out = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / esp - 1e-9));
      for (let i = k === 0 ? 0 : 1; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * i / n]);
    }
    /* [307ª] pedido verbatim: "Sobre a limitação do Corrimão de 'No corrimão de perímetro fechado, o último poste aparece repetido na lista.',
       resolva para que seja apenas um e não seja repetido, assim não haverá inconsistências." — trajeto fechado (o último ponto = o primeiro):
       o poste do fim é o MESMO do começo, sai da lista */
    if (out.length > 2) { const f = out[0], l = out[out.length - 1]; if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) out.pop(); }
    return out;
  }

  /** Desenho 2D (ctx no centro do objeto, px; iconBoxPx = largura×profundidade em px): trajeto, postes e, se houver desnível, a seta de subida. */
  function draw2D(renderer, ctx, obj, iconBoxPx) {
    /* [307ª] pedido verbatim: "no campo 'Formato do trajeto', selecionado 'Desenho livre', em algum nível de zoom mais afastado, um corrimão acabou
       ficando com a mesma medida, sem variar conforme o zoom." — a escala vinha da caixa do ícone (iconBoxPx), que tem no mínimo 6 px: com o zoom
       afastado a caixa parava de encolher e o trajeto ficava do mesmo tamanho. Agora é a escala real do mapa (px por metro). */
    const c = cfgDe(obj), z = (renderer && renderer.view && renderer.view.zoom) || iconBoxPx.w / Math.max(0.1, obj.largura || 3), pts = caminho(obj);
    ctx.save();
    // [102ª] sem caixa cinza: só hastes (trajeto) e vértices (postes)
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach((p, i) => { if (i) ctx.lineTo(p[0] * z, p[1] * z); else ctx.moveTo(p[0] * z, p[1] * z); });
    const w = Math.max(2, c.espessura * z);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = w + 2.5; ctx.stroke();
    ctx.strokeStyle = obj.cor && c.material === 'aluminio' ? obj.cor : '#dfe4ea'; ctx.lineWidth = w; ctx.stroke();
    const r = Math.max(2, Math.min(5, 0.05 * z));
    const omit = (Array.isArray(c.semPostes) ? c.semPostes : []).map((i) => pts[i]).filter(Boolean);   // [104ª] vértice cujo poste já existe em outro objeto: sem 2º ponto
    if (c.modelo === 'parede') postes(pts, espEf(c)).forEach((p) => { const q = Math.max(2, 0.04 * z); ctx.fillStyle = '#1f74c4'; ctx.fillRect(p[0] * z - q, p[1] * z - q, 2 * q, 2 * q); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(p[0] * z - q, p[1] * z - q, 2 * q, 2 * q); });   /* [271ª] suportes de parede */
    else postes(pts, espEf(c)).forEach((p) => { ctx.beginPath(); ctx.arc(p[0] * z, p[1] * z, r, 0, Math.PI * 2); ctx.fillStyle = '#5b6573'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); });
    if (Math.abs(c.desnivel) > 1e-6 && pts.length > 1) {   // seta no sentido da SUBIDA (desnível > 0 sobe do primeiro ao último ponto)
      const s = c.desnivel > 0 ? 1 : -1, a = pts[s > 0 ? pts.length - 2 : 1], b = pts[s > 0 ? pts.length - 1 : 0], ang = Math.atan2((b[1] - a[1]), (b[0] - a[0])), X = b[0] * z, Y = b[1] * z;
      ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - 11 * Math.cos(ang - 0.45), Y - 11 * Math.sin(ang - 0.45)); ctx.lineTo(X - 11 * Math.cos(ang + 0.45), Y - 11 * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /** Malha 3D: grupo gerado por AutomatedRailing (postes + corrimão + barras), posicionado como qualquer objeto (x, baseY, y; rotação −ângulo). */
  function buildMesh3D(engine, obj, perfil, baseY, wireframe, colWireframe) {
    const THREE = engine.THREE, c = cfgDe(obj); let pts = caminho(obj).map((p) => new THREE.Vector3(p[0], p[2], p[1])), semPostes = Array.isArray(c.semPostes) ? c.semPostes : [];
    // [113ª] modelo tubular desenhado livremente: cada poste assenta na superfície REAL (degrau) sob ele — o trajeto ganha um ponto em cada poste
    if (c.formato === 'livre' && c.modelo === 'tubular' && window.RailingModels && window.RailingModels.posicoesAjustadas && engine.mapData) {
      const r = window.RailingModels.posicoesAjustadas(THREE, pts, espEf(c), false, engine, obj); pts = r.pts; semPostes = semPostes.map((i) => r.mapa[i]).filter((i) => i != null);
    }
    const cor = c.material === 'aluminio' && /^#[0-9a-f]{6}$/i.test(obj.cor || '') ? parseInt(obj.cor.slice(1), 16) : undefined;
    const modeloExtra = (c.modelo === 'amarelo' || c.modelo === 'inox' || c.modelo === 'inox_corrimao' || c.modelo === 'parede') && window.RailingModels;   /* [271ª] + parede */
    const rail = modeloExtra ? window.RailingModels.build(THREE, engine, obj, c, pts, fechadoDe(c)) : new AutomatedRailing(pts, {
      alturaRailing: Math.max(0.3, obj.altura || 1.1), espacamentoPostes: espEf(c), perfilBarras: c.perfil, espessuraCorrimao: c.espessura,
      quantidadeBarrasIntermediarias: c.barras, material: c.material, cor, fechado: fechadoDe(c), postesOmitidos: semPostes, suavizarCantos: !!(engine._config && engine._config.guardaCorpoSuavizarCantos),
    }, THREE);
    const g = rail.group;
    if (wireframe && rail.material) { rail.material.wireframe = true; rail.material.color.setHex(colWireframe); }
    g.position.set(obj.x, baseY, obj.y); g.rotation.y = -(obj.angulo || 0);
    engine._group.add(g); g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const pos = { x: ctr.x, y: ctr.y, z: ctr.z }, hx = Math.max(0.05, sz.x / 2), hy = Math.max(0.05, sz.y / 2), hz = Math.max(0.05, sz.z / 2);
    const pick = { id: obj.id, type: 'object', ref: obj, pos, center: pos, radius: Math.max(hx, hz) * 1.2, obb: { half: { x: hx, y: hy, z: hz }, rotY: 0, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.userData.pick = pick; g.userData.railing = rail;
    g.children.forEach((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
  }

  /** [104ª] Postes de um objeto no MUNDO do mapa 2D: [[x, z, 0, id, vertice|-1, nVertices]] (rotação/posição do objeto; omite os postes compartilhados). */
  /** [125ª/127ª] Diâmetro (m) da base do poste — usado no teste de colisão/encaixe de postes, sem folga extra. amarelo = colar da conexão (7 cm). */
  function diamPoste(c) {
    if (c && c.modelo === 'parede') return 0;   // [271ª] sem postes
    if (c && c.modelo === 'amarelo') return 0.07;                    // colar da conexão
    if (c && (c.modelo === 'inox' || c.modelo === 'inox_corrimao') && c.prato !== false) return 0.17;   // prato do pé do poste (raio 8,5 cm)
    return Math.max(0.03, +(c && c.espessura) || 0.06);              // tubular (poste = espessura) / inox sem prato
  }

  function postesMundo(obj) {
    const c = cfgDe(obj), pts = caminho(obj), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), omit = (c.semPostes || []).map((i) => pts[i]).filter(Boolean);
    return postes(pts, espEf(c)).filter((p) => !omit.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6))
      .map((p) => [obj.x + p[0] * co - p[1] * si, obj.y + p[0] * si + p[1] * co, (obj.elevacao || 0) + (p[2] || 0), obj.id, pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6), pts.length]);
  }

  /** Posição (mundo) → distância ao trajeto; insere um vértice no ponto (poste intermediário vira vértice). Retorna o índice do vértice. */
  function inserirVertice(obj, wx, wz) {
    const g = obj.guardaCorpo, pts = caminho(obj), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), dx = wx - obj.x, dz = wz - obj.y, lx = dx * co + dz * si, lz = -dx * si + dz * co;
    const ref = g.ref || {}, sx = (obj.largura || 1) / Math.max(0.01, +ref.l || obj.largura || 1), sz = (obj.profundidade || 1) / Math.max(0.01, +ref.d || obj.profundidade || 1);
    let best = 0, bd = Infinity, bt = 0;
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], vx = B[0] - A[0], vz = B[1] - A[1], L2 = vx * vx + vz * vz || 1e-9, t = Math.max(0, Math.min(1, ((lx - A[0]) * vx + (lz - A[1]) * vz) / L2)), d = Math.hypot(A[0] + vx * t - lx, A[1] + vz * t - lz); if (d < bd) { bd = d; best = i; bt = t; } }
    const A = pts[best], B = pts[best + 1], q = [(A[0] + (B[0] - A[0]) * bt) / sx, (A[1] + (B[1] - A[1]) * bt) / sz, (A[2] || 0) + ((B[2] || 0) - (A[2] || 0)) * bt];
    g.pontos.splice(best + 1, 0, q); g.semPostes = (g.semPostes || []).map((i) => (i >= best + 1 ? i + 1 : i));
    return best + 1;
  }
  /** Reposiciona o vértice `idx` (poste) do guarda-corpo livre para (wx, wz) no mundo; recalcula caixa/centro. */
  function reposicionarVertice(obj, idx, wx, wz) {
    const g = obj.guardaCorpo, pts = caminho(obj), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a);
    const W = pts.map((p) => [obj.x + p[0] * co - p[1] * si, obj.y + p[0] * si + p[1] * co, p[2] || 0]); if (!W[idx]) return false;
    W[idx][0] = wx; W[idx][1] = wz;
    if (fechadoDe(cfgDe(obj)) && W.length > 2) { if (idx === 0) { W[W.length - 1][0] = wx; W[W.length - 1][1] = wz; } else if (idx === W.length - 1) { W[0][0] = wx; W[0][1] = wz; } }   /* [307ª] fechado: o 1º e o último ponto são o mesmo */
    const xs = W.map((p) => p[0]), zs = W.map((p) => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mnz = Math.min(...zs), mxz = Math.max(...zs), cx = (mnx + mxx) / 2, cz = (mnz + mxz) / 2, l = Math.max(0.3, mxx - mnx), d = Math.max(0.3, mxz - mnz), r = (v) => Math.round(v * 1000) / 1000;
    g.pontos = W.map((p) => [r(p[0] - cx), r(p[1] - cz), p[2]]); g.ref = { l: r(l), d: r(d) };
    obj.x = r(cx); obj.y = r(cz); obj.largura = r(l); obj.profundidade = r(d); obj.angulo = 0; return true;
  }

  window.CustomRailing = { fechadoDe, diamPoste, inserirVertice, reposicionarVertice, espEf, postesMundo, MODELOS, aplicarModelo, PADRAO, FORMATOS, MATERIAIS, PERFIS, cfgDe, caminho, postes, draw2D, buildMesh3D, AutomatedRailing: window.AutomatedRailing };
  window.ObjectTypes.register('guarda-corpo', {
    matchesMesh3D(obj) { return !!(obj && obj.tipo === 'guarda-corpo'); },
    malhaPropria(obj) { return !!(obj && obj.tipo === 'guarda-corpo'); },
    buildMesh3D,
    matchesDraw2D(obj) { return !!(obj && obj.tipo === 'guarda-corpo'); },
    draw2D,
  });
})();
