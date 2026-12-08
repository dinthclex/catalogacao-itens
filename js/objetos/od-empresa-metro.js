/* =====================================================================================================================
 * js/objetos/od-empresa-metro.js — [268ª rodada, 21/10/2026] EMPRESA DO METRÔ (tipo 'empresa-metro', categoria "🏙️ Objetos da cidade";
 * window.MetroEmpresa).
 *
 * "na empresa responsável, poder editá-lo em trajeto, nome, tipo de estação" + "a sistemática de construção deve ser colocada na empresa."
 *   • SEDE (46 × 32 m): torre de escritórios de 5 andares com pele de vidro, marquise com o letreiro da empresa (nome fictício SUBTERRA
 *     — Companhia Metropolitana de Trilhos), e o CCO (Centro de Controle Operacional) no térreo com o PAINEL DA MALHA AO VIVO na parede
 *     (canvas redesenhado a cada 1 s: linhas, estações e trens andando), consoles dos controladores e o pátio com um trem de serviço.
 *   • PAINEL DO OBJETO: 🗺️ mapa da malha, ✏️ editor (trajeto, nome, tipo de estação), 🏗️ obras (sistemática de construção: métodos,
 *     fases, fila), 💳 tarifas, 🚦 operação, 📜 história; "🏙️ Gerar cidade metropolitana" (malha completa em tamanho real + Mundo
 *     procedural ligado no estilo cidade grande, quadras de 80 m) e "Malha vazia".
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.MetroRede) return;
  const OD = window.ObjDet, R = window.MetroRede, D = window.MetroDados, TAU = Math.PI * 2;
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 3200 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ─────────────────────────── sede ───────────────────────────
  function sede(P, c) {
    const { K, W, D: Dd, T } = c, azul = K.pintado(0x0f3d6e), cinza = K.pintado(0xcbd5e1), vid = K.vidro ? K.vidro(0x7fb2d6, 0.5) : K.pintado(0x7fb2d6), escuro = K.pintado(0x1f2937);
    const tw = W * 0.55, td = Dd * 0.6, tx = -W * 0.18, tz = -Dd * 0.12, nA = 5, hA = 3.6;
    P.caixa(W, 0.15, Dd, 0, 0.075, 0, K.pintado(0x9ca3af));
    /* torre: lajes, pele de vidro e montantes */
    for (let i = 0; i < nA; i++) { const y = i * hA; P.caixa(tw + 0.4, 0.3, td + 0.4, tx, y + 0.15, tz, cinza); [-1, 1].forEach((s) => P.caixa(tw, hA - 0.3, 0.06, tx, y + 0.3 + (hA - 0.3) / 2, tz + s * td / 2, vid)); [-1, 1].forEach((s) => P.caixa(0.06, hA - 0.3, td, tx + s * tw / 2, y + 0.3 + (hA - 0.3) / 2, tz, vid)); for (let x = -tw / 2; x <= tw / 2 + 1e-3; x += 1.5) [-1, 1].forEach((s) => P.caixa(0.08, hA - 0.3, 0.12, tx + x, y + 0.3 + (hA - 0.3) / 2, tz + s * td / 2, azul)); }
    P.caixa(tw + 0.6, 0.6, td + 0.6, tx, nA * hA + 0.3, tz, azul); P.caixa(tw * 0.4, 2.4, td * 0.4, tx, nA * hA + 1.8, tz, escuro);
    /* letreiro e marquise */
    if (window.ODCidade && ODCidade.placa) { P.caixa(tw * 0.8, 1.4, 0.1, tx, nA * hA - 0.9, tz + td / 2 + 0.3, ODCidade.placa(c, 'subterraPl', 'SUBTERRA  🚇  METRÔ', '#0f3d6e', '#ffffff')); }
    P.caixa(tw * 0.7, 0.25, 4, tx, 3.6, tz + td / 2 + 2, azul); [-1, 1].forEach((s) => P.cil(0.12, 0.12, 3.5, tx + s * tw * 0.3, 1.75, tz + td / 2 + 3.6, K.metal ? K.metal(0x9aa0a6) : cinza, { seg: 10 }));
    /* CCO: bloco anexo de 1 andar com consoles (o painel ao vivo entra no "depois") */
    const cx = W * 0.3, cz = -Dd * 0.1, cw = W * 0.36, cd = Dd * 0.55; P.caixa(cw, 0.2, cd, cx, 0.1, cz, K.pintado(0x334155)); P.caixa(cw, 0.3, cd, cx, 5.2, cz, azul);
    [-1, 1].forEach((s) => P.caixa(cw, 5, 0.12, cx, 2.6, cz + s * cd / 2, s > 0 ? vid : cinza)); P.caixa(0.12, 5, cd, cx + cw / 2, 2.6, cz, cinza); P.caixa(0.12, 5, cd, cx - cw / 2, 2.6, cz, cinza);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = cx - cw / 2 + 3 + j * (cw - 6) / 3, z = cz + cd / 2 - 3 - i * 2.4; P.caixa(1.8, 0.75, 0.8, x, 0.6, z, escuro); P.caixa(1.6, 0.5, 0.05, x, 1.25, z - 0.35, K.emissor ? K.emissor(0x38bdf8, 0.9) : escuro, { rx: -0.2 }); }
    /* pátio com trem de serviço (amarelo) sobre trilhos */
    const pz = Dd / 2 - 3; [-0.8, 0.8].forEach((o) => P.caixa(W * 0.9, 0.12, 0.08, 0, 0.2, pz + o, K.metal ? K.metal(0x9aa0a6, 0.3) : cinza));
    P.caixa(14, 3.2, 2.7, W * 0.15, 1.9, pz, K.pintado(0xf2c230)); P.caixa(14.2, 0.3, 2.8, W * 0.15, 3.6, pz, escuro); for (let x = -5; x <= 5; x += 2.5) P.caixa(1.4, 0.9, 0.04, W * 0.15 + x, 2.4, pz + 1.37, vid);
    void T; void TAU;
  }
  /** Painel da malha ao vivo no CCO (canvas). */
  function depoisSede(g, c) {
    if (c.wf) return; const T = c.T, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const W = c.W, Dd = c.D, cx = W * 0.3, cz = -Dd * 0.1, cw = W * 0.36, cd = Dd * 0.55;
    const m = new T.Mesh(new T.PlaneGeometry(cw - 1.5, 3.4), new T.MeshBasicMaterial({ map: tex })); m.position.set(cx, 2.9, cz - cd / 2 + 0.1); g.add(m);
    const pinta = () => { const map = R.mapaAtual(), M = map && map.metro; const ctx = cv.getContext('2d'); ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, 1024, 512); ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 22px Helvetica'; ctx.fillText('CCO — ' + ((M && M.empresa.nome) || D.EMPRESA.nome), 16, 30);
      if (!M || !M.linhas.length) { ctx.fillStyle = '#94a3b8'; ctx.fillText('Sem malha — abra o painel da empresa e gere a cidade metropolitana.', 16, 260); tex.needsUpdate = true; return; }
      let G; try { G = R.compilar(R.dados(map)); } catch (e) { return; } let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; M.estacoes.forEach((e) => { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); z0 = Math.min(z0, e.z); z1 = Math.max(z1, e.z); });
      const k = Math.min(980 / Math.max(1, x1 - x0), 440 / Math.max(1, z1 - z0)), sx = (x) => 22 + (x - x0) * k, sz = (z) => 50 + (z - z0) * k;
      G.linhas.forEach((LG) => { if (LG.expresso) return; ctx.strokeStyle = LG.L.cor; ctx.lineWidth = 5; ctx.beginPath(); for (let s = 0; s <= LG.ax.L; s += 40) { const q = R.noEixo(LG.ax, s); if (s) ctx.lineTo(sx(q.x), sz(q.z)); else ctx.moveTo(sx(q.x), sz(q.z)); } ctx.stroke(); });
      M.estacoes.forEach((e) => { ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.arc(sx(e.x), sz(e.z), 3, 0, TAU); ctx.fill(); });
      ((window.MetroSim && MetroSim.S.trens) || []).forEach((tr) => { const { q, u } = MetroSim.offsetEm(tr, tr.s), x = q.x + q.nx * u * 4, z = q.z + q.nz * u * 4; ctx.fillStyle = tr.fase === 'rodando' ? '#22c55e' : '#f59e0b'; ctx.fillRect(sx(x) - 3, sz(z) - 3, 6, 6); });
      ctx.fillStyle = '#94a3b8'; ctx.font = '16px Helvetica'; ctx.fillText(((window.MetroSim && MetroSim.S.trens.length) || 0) + ' trens · ' + M.estacoes.length + ' estações · ' + M.obras.filter((o) => !o.concluida).length + ' obras', 16, 500); tex.needsUpdate = true; };
    pinta(); const iv = setInterval(() => { if (!m.parent || !g.parent) { clearInterval(iv); return; } pinta(); }, 1000);
  }

  // ─────────────────────────── cidade metropolitana ───────────────────────────
  /** Gera a malha completa (MetroRede.gerarCidade), liga o Mundo procedural (cidade grande, quadras de 80 m) e põe a sede no lugar. */
  const PAISES = { eua: { rotulo: '🇺🇸 EUA (Nova York)', estilo: 'ny_b' }, franca: { rotulo: '🇫🇷 França (Paris)', estilo: 'paris' }, brasil: { rotulo: '🇧🇷 Brasil (São Paulo)', estilo: 'sp' }, misto: { rotulo: 'Misto dos três (metrô de Nova York)', estilo: 'ny_b' } };
  function gerarCidade(map, opc) {
    opc = opc || {}; if (!map) return null;
    /* [269ª] país da cidade: define a arquitetura das quadras (od-predios-estilo.js) e o estilo do metrô (EUA → Nova York, França → Paris, Brasil → São Paulo) */
    const pais = PAISES[opc.pais] ? opc.pais : (map.metro && map.metro.empresa && map.metro.empresa.pais) || 'eua'; if (!opc.estilo) opc.estilo = PAISES[pais].estilo;
    const M = R.gerarCidade(map, opc); M.empresa.pais = pais; const antigo = map.metro; if (antigo && antigo.jogador) M.jogador = antigo.jogador;
    map.metro = M; if (opc.obras) { M.obras = []; }
    const MP = window.MundoProcedural, c = M.empresa.cidade;
    if (MP && opc.mundo !== false) { const cfg = Object.assign({}, MP.PADRAO || {}, map.mundoProcedural || {}, { ativo: true, avancar: true, semente: c.semente, quadra: c.quadra, estilo: 'cidade', arquitetura: pais, densidade: 0.7, raio: 2, postes: true, arvores: true }); cfg.gerados = (map.mundoProcedural && map.mundoProcedural.gerados) || {}; map.mundoProcedural = cfg; }
    /* sede da empresa na quadra ao lado da Av. Central */
    let sedeObj = (map.objects || []).find((o) => o.tipo === 'empresa-metro');
    if (!sedeObj && opc.sede !== false) { sedeObj = { id: 'metro-sede-' + Date.now().toString(36), tipo: 'empresa-metro', modelo: 'sede', x: M.empresa.hq.x, y: M.empresa.hq.z, angulo: 0, largura: 46, profundidade: 32, altura: 21, nome: 'Sede SUBTERRA (CCO)', piso: 0 }; map.objects = map.objects || []; map.objects.push(sedeObj); }
    R.sincronizar(map); R.alterou(map);
    if (opc.obras && window.MetroMapa) { const O = M.empresa.obras, ao = O.aoEditar; O.aoEditar = true; M.estacoes.forEach((e) => MetroMapa.obraEstacao(M, e, 'Estação')); M.linhas.forEach((L) => { if (L.expressoDe) return; for (let j = 0; j < L.estacoes.length - 1 + (L.circular ? 1 : 0); j++) MetroMapa.obraTrecho(M, L, L.estacoes[j], L.estacoes[(j + 1) % L.estacoes.length]); }); O.aoEditar = ao; }
    return M;
  }

  // ─────────────────────────── painel do objeto ───────────────────────────
  function painel(obj) {
    const m = R.mapaAtual(), M = m && m.metro, n = M ? M.linhas.length : 0;
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚇 ' + esc(D.EMPRESA.nome) + '</div>'
      + (n ? '<div style="font-size:12px;margin-bottom:4px">' + n + ' linhas · ' + M.estacoes.length + ' estações · ' + M.obras.filter((o) => !o.concluida).length + ' obras na fila</div>' : '<div style="font-size:12px;opacity:.8;margin-bottom:4px">Nenhuma malha neste mapa ainda.</div>')
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">'
      + [['mapa', '🗺️ Mapa da malha'], ['editor', '✏️ Editor (trajeto, nome, tipo)'], ['obras', '🏗️ Obras (sistemática)'], ['operacao', '🚦 Operação'], ['tarifas', '💳 Tarifas'], ['historia', '📜 História']].map(([k, t]) => '<button type="button" class="btn btn-sm" data-mt-aba="' + k + '">' + t + '</button>').join('')
      + '</div><div style="margin-top:6px;display:grid;gap:4px"><label style="font-size:12px" title="[269ª] Arquitetura das quadras e estilo do metrô">País da cidade <select data-mt-pais>' + Object.keys(PAISES).map((k) => '<option value="' + k + '"' + (((M && M.empresa && M.empresa.pais) || 'eua') === k ? ' selected' : '') + '>' + PAISES[k].rotulo + '</option>').join('') + '</select></label><button type="button" class="btn btn-primary btn-sm" data-mt-a="cidade">🏙️ Gerar cidade metropolitana (malha completa)</button><button type="button" class="btn btn-sm" data-mt-a="cidadeObra">🏗️ Gerar e construir do zero (obras)</button><button type="button" class="btn btn-sm" data-mt-a="vazia">Malha vazia (desenhar no editor)</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">A cidade usa o Mundo procedural (quadras de 80 m, avenida a cada 465 m) e é gerada em volta de você no "Ver em 3D"; a malha tem as linhas tronco, expresso de 4 vias, linha elevada, profunda (tuneladora) e circular. No 3D: E na catraca paga a passagem; entre no trem pelas portas abertas.</div></div>';
  }
  function wire(panel, obj) {
    panel.querySelectorAll('[data-mt-aba]').forEach((b) => b.addEventListener('click', () => { if (window.MetroMapa) MetroMapa.abrir(b.dataset.mtAba); }));
    panel.querySelectorAll('[data-mt-a]').forEach((b) => b.addEventListener('click', () => {
      const m = R.mapaAtual(); if (!m) return; const a = b.dataset.mtA;
      if ((a === 'cidade' || a === 'cidadeObra') && m.metro && m.metro.linhas.length && !confirm('Substituir a malha atual pela cidade metropolitana gerada?')) return;
      if (a === 'vazia') { m.metro = R.novo(); R.alterou(m); toast('Malha vazia criada — abra o ✏️ Editor.'); if (window.MetroMapa) MetroMapa.abrir('editor'); return; }
      const ps = panel.querySelector('[data-mt-pais]'), M = gerarCidade(m, { obras: a === 'cidadeObra', sede: false, pais: ps ? ps.value : 'eua' }); toast('🏙️ Cidade metropolitana: ' + M.linhas.length + ' linhas, ' + M.estacoes.length + ' estações. Abra o "Ver em 3D" — a cidade é gerada em volta de você.', 5000);
      try { if (window.MapView && MapView._map === m && MapView._render) MapView._render(); } catch (e) { /* ignora */ } if (window.MetroMapa) MetroMapa.abrir('mapa');
    }));
    void obj;
  }
  const ICONE = '<rect x="4" y="3" width="16" height="15" rx="4"/><path d="M4 11h16M8 18l-2 3M16 18l2 3"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('empresa-metro', { rotulo: 'Empresa do metrô (opera, edita e constrói a malha)', categoria: 'cidade', especial: true, perfil: { w: 46, d: 32, h: 21, y0: 0, color: 0x0f3d6e }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('empresa-metro', 'cidade');
  OD.registrar('empresa-metro', { rotulo: 'Empresa do metrô (SUBTERRA)', padrao: 'sede', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    sede: { rotulo: 'Sede 46 × 32 m — torre de 5 andares, CCO com o painel da malha ao vivo e pátio com trem de serviço', w: 46, d: 32, h: 21, build: sede, depois: depoisSede, colisores: (W, Dd) => [[-W * 0.18, -Dd * 0.12, W * 0.55, Dd * 0.6, 19], [W * 0.3, -Dd * 0.1, W * 0.36, Dd * 0.55, 5.3]] },
  } });
  // ─────────────────────────── integração com a cidade (Mundo procedural e vias) ───────────────────────────
  /* As escadas das entradas ficam nas calçadas das avenidas: (1) o Mundo procedural não põe árvore, poste, pedestre nem carro em cima delas;
   * (2) a calçada da via urbana ganha o buraco da escada (window.ViasFuros, usado por js/objetos/od-vias.js). */
  let _zc = null;
  function zonas() {
    const m = R.mapaAtual(), M = m && m.metro; if (!M || !M.linhas || !M.linhas.length) return null; if (_zc && _zc.M === M && _zc.geo === M.geo) return _zc;
    let G; try { G = R.compilar(R.dados(m)); } catch (e) { return null; } const rs = [], bur = [];
    G.niveis.forEach((EL) => { EL.entradas.forEach((en) => rs.push({ fr: EL.frame, a0: en.a0 - 1.4, a1: en.a1 + 1.4, u0: en.u0 - 1.0, u1: en.u1 + 1.0 })); EL.buracos.forEach((b) => bur.push([[b.a0, b.u0], [b.a1, b.u0], [b.a1, b.u1], [b.a0, b.u1]].map(([a, u]) => R.paraMundo(EL.frame, a, u)))); });
    rs.forEach((r) => { const cs = [[r.a0, r.u0], [r.a1, r.u0], [r.a1, r.u1], [r.a0, r.u1]].map(([a, u]) => R.paraMundo(r.fr, a, u)); r.bb = [Math.min(...cs.map((p) => p[0])), Math.min(...cs.map((p) => p[1])), Math.max(...cs.map((p) => p[0])), Math.max(...cs.map((p) => p[1]))]; });
    _zc = { M, geo: M.geo, rs, bur }; return _zc;
  }
  function naZona(x, z, Z) { for (const r of Z.rs) { if (x < r.bb[0] || x > r.bb[2] || z < r.bb[1] || z > r.bb[3]) continue; const [a, u] = R.paraLocal(r.fr, x, z); if (a >= r.a0 && a <= r.a1 && u >= r.u0 && u <= r.u1) return true; } return false; }
  const Mp = window.Mapping;
  if (Mp && Mp.addObject && !Mp._metroAdd) { Mp._metroAdd = true; const a0 = Mp.addObject; Mp.addObject = function (m, x, y, tipo, ex) { if (ex && ex.geradoPor === 'mundo-proc' && m && m.metro && tipo !== 'via-urbana') { const Z = zonas(); if (Z && naZona(x, y, Z)) return null; } return a0.apply(this, arguments); }; }
  /** Buracos das escadas do metrô na calçada de uma via urbana (coordenadas locais da via: x ao longo, z transversal). */
  window.ViasFuros = function (o, W, Dd) {
    if (!o || o.tipo !== 'via-urbana') return null; const Z = zonas(); if (!Z || !Z.bur.length) return null; const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), out = [];
    Z.bur.forEach((pol) => { if (Math.abs(pol[0][0] - o.x) > W / 2 + Dd + 20 || Math.abs(pol[0][1] - o.y) > W / 2 + Dd + 20) return; const pl = pol.map(([x, z]) => { const dx = x - o.x, dz = z - o.y; return [dx * c + dz * s, -dx * s + dz * c]; });
      const x0 = Math.min(...pl.map((p) => p[0])), x1 = Math.max(...pl.map((p) => p[0])), z0 = Math.min(...pl.map((p) => p[1])), z1 = Math.max(...pl.map((p) => p[1])); if (x1 < -W / 2 || x0 > W / 2 || z1 < -Dd / 2 || z0 > Dd / 2) return; out.push({ a0: x0, a1: x1, u0: z0, u1: z1 }); });
    return out;
  };
  window.MetroEmpresa = { gerarCidade, painel, zonas, naZona, PAISES };
})();
