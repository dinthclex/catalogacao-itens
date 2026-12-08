/* js/exportar-mapa-inteiro.js — [347ª rodada] EXPORTAR O MAPA INTEIRO (ou abas, pastas, camadas, a seleção) PARA O BLENDER E OUTROS PROGRAMAS
 * DE MODELAGEM E CONSTRUÇÃO 3D (window.ExportarMapa347).
 *
 * Pedidos (verbatim):
 *  • "'Exportar cenário 3D', há apenas as opções 'Tudo o que está montado no 3D' e 'Só o que está à mostra agora'. Porém, deve haver outra opção
 *    para baixar o mapa inteiro. Por exemplo, no mapa 'IF-mapa.json', tinha '11078 objetos' no teste que fiz. Porém, acaba sendo limitado pela
 *    distância de renderização. Não deve ser exclusivo do 3D e suas restrições, deve ser para o mapa carregado no app."
 *  • "Sobre exportar o mapa inteiro (uma aba/pasta, abas/pastas, camada, camadas, selecionáveis ou tudo), deve ser possível exportar o mapa
 *    inteiro para formatos lidos pelo Blender e outros programas de modelagem e construção 3D."
 *
 * Causa: o exportador (344ª) só levava o que estava MONTADO no Ver em 3D — o carregamento por distância (SceneStreamer) deixa o que está longe na
 * fila, e o IF-mapa tem milhares de peças fora do raio. Só havia "aba" (uma) e os formatos .glb e .obj.
 *
 * O que faz (janela "📦 Exportar o mapa em 3D", aberta por ➕ › Ferramentas › 📦 e pelo botão 📦 do cabeçalho da grade do 2D):
 *  • O QUE: "O mapa inteiro" (padrão — antes de exportar, MONTA tudo o que falta, em lotes com barra de progresso, sem limite de distância; depois
 *    o carregamento por distância volta e descarrega o que ficou longe) · "Abas, pastas e camadas escolhidas" (árvore com caixas: marcar uma
 *    aba/pasta marca tudo o que há dentro) · "A seleção do 2D" · "Só o que está montado" · "Só o que está à mostra".
 *  • FORMATOS (todos abrem no Blender — Arquivo › Importar): glTF binário .glb (cores e nomes; Blender, SketchUp com plugin, three.js,
 *    visualizadores) · OBJ + MTL (quase todo programa de 3D) · STL binário (impressão 3D, CAD; sem cor) · PLY binário com cor por vértice
 *    (Blender, MeshLab, CloudCompare) · DXF com 3DFACE por camada de material (AutoCAD, BricsCAD, LibreCAD 3D, SketchUp, Revit — construção).
 *  • Em metros; Y para cima no .glb/.obj/.ply (padrão do glTF); Z para cima no .stl/.dxf (padrão de CAD).
 *  • Fora do Ver em 3D (no 2D), o botão abre o Ver em 3D para montar a geometria e já mostra a janela.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 */
(function () {
  'use strict';
  const V = () => window.View3D, EX = () => window.ExportarCena344, F = () => window.Ferr344;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok', duration: 3500 }); } catch (e) { /* ignora */ } };
  const slug = (s) => String(s || 'mapa').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).toLowerCase() || 'mapa';
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ── montar tudo o que falta (sem limite de distância) ── */
  /* O Ver em 3D só monta as camadas À MOSTRA (Mapping.filterByLayerVisibility: abas/camadas ocultas no 2D ficam fora do motor) e, delas, só o
   * que o carregamento por distância já alcançou. Para o mapa inteiro: (1) se o motor não tem todas as peças, a cena é refeita UMA vez com todas
   * as camadas (o olho das camadas é ignorado só durante a exportação); (2) a fila do carregamento é montada inteira, sem limite de distância,
   * em lotes (com progresso); (3) depois, tudo volta: camadas como estavam, carregamento por distância e descarregar o que ficou longe. */
  let filtroInstalado = false;
  function instalarFiltro() {
    if (filtroInstalado || !window.Mapping) return; filtroInstalado = true; const M = window.Mapping;
    ['filterByLayerVisibility', 'filterByPiso'].forEach((k) => { const f = M[k]; if (typeof f !== 'function') return; M[k] = function (map) { const v = window.View3D; if (v && v._exportTudo347) return map; return f.apply(this, arguments); }; });
  }
  async function esperarPronto(E, limite) { for (let i = 0; i < (limite || 600); i++) { await espera(100); if (E._ready && E._ss) return true; } return false; }
  async function montarTudo(aoProgresso) {
    const v = V(), E = v && v._engine; if (!E) return { feitos: 0, restaurar: () => {} };
    const tot = (m) => ((m && m.objects) || []).length + ((m && m.walls) || []).length;
    let refez = false;
    if (tot(E.mapData) < tot(v._map)) {
      instalarFiltro(); v._exportTudo347 = true; refez = true;
      if (aoProgresso) aoProgresso(0, 1, 'Pondo todas as camadas no 3D…');
      try { await v._rebuildScene({ completo: true }); } catch (e) { console.warn('[347ª] refazer com todas as camadas', e); }
      await esperarPronto(E);
    }
    const SS = window.SceneStreamer, ss = E._ss, c = E._config || {}, antes = { cargaPorDistancia: c.cargaPorDistancia, descarregarLonge: c.descarregarLonge };
    const restaurar = async () => {
      c.cargaPorDistancia = antes.cargaPorDistancia; c.descarregarLonge = antes.descarregarLonge;
      if (refez) { v._exportTudo347 = false; try { await v._rebuildScene({ completo: true }); } catch (e) { /* ignora */ } }
    };
    if (!SS || !ss || !ss.fila || !ss.fila.length) return { feitos: 0, restaurar };
    c.cargaPorDistancia = false; c.descarregarLonge = false; ss.raio = Infinity;
    const total = ss.fila.length; let ult = performance.now();
    while (ss.fila.length) {
      ss.tSetup = performance.now();   /* sem o acerto de corte/oclusão a cada lote (é refeito uma vez no fim): monta bem mais depressa */
      ss.raio = Infinity;
      try { SS._montar(E, 60); } catch (e) { console.warn('[347ª] montar tudo', e); break; }
      if (aoProgresso) aoProgresso(total - ss.fila.length, total);
      if (performance.now() - ult > 30) { await espera(0); ult = performance.now(); }
    }
    try { SS._setup(E); } catch (e) { /* ignora */ }
    return { feitos: total, restaurar };
  }

  /* ── formatos novos (a partir do que ExportarCena344.coletar devolve) ── */
  function triangulos(c, cb) { c.pecas.forEach((p) => p.partes.forEach((pt) => { const n = pt.pos.length / 9; for (let i = 0; i < n; i++) cb(pt.pos, i * 9, c.mats[pt.mat], p.nome); })); }
  function contarTri(c) { let n = 0; c.pecas.forEach((p) => p.partes.forEach((pt) => { n += pt.pos.length / 9; })); return n; }
  function gerarSTL(c) {
    const n = contarTri(c), buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf); const cab = 'catalogacao-itens: mapa 3D (metros, Z para cima)';
    for (let i = 0; i < 80; i++) dv.setUint8(i, i < cab.length ? cab.charCodeAt(i) & 127 : 32); dv.setUint32(80, n, true);
    let o = 84;
    triangulos(c, (P, k) => {
      /* Y para cima → Z para cima: (x, y, z) → (x, −z, y) */
      const ax = P[k], ay = -P[k + 2], az = P[k + 1], bx = P[k + 3], by = -P[k + 5], bz = P[k + 4], cx = P[k + 6], cy = -P[k + 8], cz = P[k + 7];
      let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = Math.hypot(nx, ny, nz) || 1;
      [nx / l, ny / l, nz / l, ax, ay, az, bx, by, bz, cx, cy, cz].forEach((v, i) => dv.setFloat32(o + i * 4, v, true)); dv.setUint16(o + 48, 0, true); o += 50;
    });
    return new Blob([buf], { type: 'model/stl' });
  }
  function gerarPLY(c) {
    const n = contarTri(c), cab = 'ply\nformat binary_little_endian 1.0\ncomment catalogacao-itens: mapa 3D (metros, Y para cima)\nelement vertex ' + (n * 3) + '\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ' + n + '\nproperty list uchar int vertex_indices\nend_header\n';
    const ch = new TextEncoder().encode(cab), vb = new ArrayBuffer(n * 3 * 15), fb = new ArrayBuffer(n * 13), dv = new DataView(vb), df = new DataView(fb); let ov = 0, of = 0, vi = 0;
    triangulos(c, (P, k, m) => { const r = (m.cor >> 16) & 255, g = (m.cor >> 8) & 255, b = m.cor & 255;
      for (let q = 0; q < 3; q++) { dv.setFloat32(ov, P[k + q * 3], true); dv.setFloat32(ov + 4, P[k + q * 3 + 1], true); dv.setFloat32(ov + 8, P[k + q * 3 + 2], true); dv.setUint8(ov + 12, r); dv.setUint8(ov + 13, g); dv.setUint8(ov + 14, b); ov += 15; }
      df.setUint8(of, 3); df.setInt32(of + 1, vi, true); df.setInt32(of + 5, vi + 1, true); df.setInt32(of + 9, vi + 2, true); of += 13; vi += 3; });
    return new Blob([ch, vb, fb], { type: 'application/octet-stream' });
  }
  function gerarDXF(c) {
    const L = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1015', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(c.mats.length)];
    const nomeCam = (m) => String(m.nome).replace(/[^A-Za-z0-9_\-]/g, '_').slice(0, 60);
    const aci = (cor) => 7;   /* cor verdadeira vai no código 420 */
    c.mats.forEach((m) => { L.push('0', 'LAYER', '2', nomeCam(m), '70', '0', '62', String(aci(m.cor)), '420', String(m.cor & 0xffffff), '6', 'CONTINUOUS'); });
    L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
    const f = (v) => (Math.round(v * 10000) / 10000).toString();
    triangulos(c, (P, k, m) => {
      const pts = [[P[k], -P[k + 2], P[k + 1]], [P[k + 3], -P[k + 5], P[k + 4]], [P[k + 6], -P[k + 8], P[k + 7]]];
      L.push('0', '3DFACE', '8', nomeCam(m), '420', String(m.cor & 0xffffff));
      [0, 1, 2, 2].forEach((q, i) => { L.push(String(10 + i), f(pts[q][0]), String(20 + i), f(pts[q][1]), String(30 + i), f(pts[q][2])); });
    });
    L.push('0', 'ENDSEC', '0', 'EOF');
    return new Blob([L.join('\n') + '\n'], { type: 'application/dxf' });
  }
  function baixar(nome, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }

  /* ── árvore de abas/pastas/camadas ── */
  function arvore(map) {
    const nos = (map && map.camadasNos) || [], porId = new Map(nos.map((n) => [n.id, n])), filhos = new Map(), camadasDe = new Map();
    nos.forEach((n) => { const p = n.pai && porId.has(n.pai) ? n.pai : ''; if (!filhos.has(p)) filhos.set(p, []); filhos.get(p).push(n); });
    const ordem = (map && map.camadasOrdem) || {};
    (map.layers || []).forEach((l) => { let p = l.grupoPai && porId.has(l.grupoPai) ? l.grupoPai : ''; Object.keys(ordem).forEach((k) => { if (Array.isArray(ordem[k]) && ordem[k].indexOf('c:' + l.id) >= 0 && porId.has(k)) p = k; }); if (!camadasDe.has(p)) camadasDe.set(p, []); camadasDe.get(p).push(l); });
    const html = (pai, nivel) => {
      let h = ''; (filhos.get(pai) || []).forEach((n) => { h += '<div style="margin-left:' + (nivel * 14) + 'px"><label><input type="checkbox" data-no="' + esc(n.id) + '"> ' + (n.tipo === 'aba' || !n.pai ? '🗂️' : '📁') + ' ' + esc(n.nome || n.id) + '</label></div>' + html(n.id, nivel + 1); });
      (camadasDe.get(pai) || []).forEach((l) => { h += '<div style="margin-left:' + (nivel * 14) + 'px"><label><input type="checkbox" data-cam="' + esc(l.id) + '" data-pai="' + esc(pai) + '"> 📄 ' + esc(l.nome || l.id) + '</label></div>'; });
      return h;
    };
    const desc = (id) => { let out = (camadasDe.get(id) || []).map((l) => l.id); (filhos.get(id) || []).forEach((n) => { out = out.concat(desc(n.id)); }); return out; };
    return { html: html('', 0) || '<div class="jDica">Este mapa não tem abas/pastas: só a camada padrão.</div>', desc, porId };
  }

  /* ── a janela ── */
  async function abrir(opc0) {
    const v = V();
    if (!v || !v._engine || !v._engine._group || !v._container || !v._container.isConnected) {
      if (window.App && App.navigate && window.MapView && MapView._map) { toast('📦 Abrindo o Ver em 3D para montar a geometria do mapa…', 'info'); await App.navigate('ver3d'); for (let i = 0; i < 400; i++) { await espera(150); const w = V(); if (w && w._engine && w._engine._floorMesh && w._engine._ready) break; } return abrir(opc0); }
      toast('Abra um mapa primeiro.', 'warn'); return;
    }
    const map = v._map, ar = arvore(map), j = F().janela({ classe: 'exp347', titulo: '📦 Exportar o mapa em 3D', sub: 'para o Blender e outros programas de modelagem e construção 3D', largura: 680 });
    const sel2D = (window.MapView && MapView._toolSelection) ? new Set(MapView._toolSelection) : new Set();
    j.corpo.innerHTML = '<h4>O que exportar</h4><div style="display:flex;flex-direction:column;gap:3px">'
      + '<label><input type="radio" name="x347-esc" value="mapa" checked> <b>O mapa inteiro</b> — tudo o que há no mapa (monta antes o que o carregamento por distância deixou de fora)</label>'
      + '<label><input type="radio" name="x347-esc" value="camadas"> Abas, pastas e camadas escolhidas (o mapa inteiro delas)</label>'
      + '<div data-arv style="max-height:180px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:8px;padding:4px 8px;margin:2px 0 4px 22px;font-size:12.5px;display:none">' + ar.html + '</div>'
      + '<label' + (sel2D.size ? '' : ' style="opacity:.55" title="Selecione no 2D antes"') + '><input type="radio" name="x347-esc" value="selecao"' + (sel2D.size ? '' : ' disabled') + '> A seleção do 2D (' + sel2D.size + ' peça(s))</label>'
      + '<label><input type="radio" name="x347-esc" value="tudo"> Só o que já está montado no 3D</label><label><input type="radio" name="x347-esc" value="visivel"> Só o que está à mostra agora</label></div>'
      + '<h4>Tipos</h4><div class="jLinha">' + [['paredes', 'Paredes', 1], ['aberturas', 'Portas e janelas', 1], ['objetos', 'Objetos', 1], ['outros', 'Itens e outros', 1], ['chao', 'Chão', 0]].map((t) => '<label><input type="checkbox" data-tp="' + t[0] + '"' + (t[2] ? ' checked' : '') + '> ' + t[1] + '</label>').join('') + '</div>'
      + '<h4>Formato (todos abrem no Blender: Arquivo › Importar)</h4><div style="display:flex;flex-direction:column;gap:3px">'
      + [['glb', 'glTF binário (.glb) — um arquivo, com cores e nomes; Blender, three.js, SketchUp (plugin), visualizadores', 1], ['obj', 'OBJ + MTL — quase todo programa de 3D (Blender, 3ds Max, Maya, Cinema 4D, SketchUp)'], ['stl', 'STL binário — impressão 3D e CAD (sem cor)'], ['ply', 'PLY binário com cor por vértice — Blender, MeshLab, CloudCompare'], ['dxf', 'DXF (3DFACE, uma camada por material) — AutoCAD, BricsCAD, SketchUp, Revit (construção)']].map((f) => '<label><input type="radio" name="x347-fmt" value="' + f[0] + '"' + (f[2] ? ' checked' : '') + '> ' + f[1] + '</label>').join('') + '</div>'
      + '<h4>Juntar</h4><div class="jLinha"><label><input type="radio" name="x347-jun" value="peca" checked> Uma malha por peça do mapa (com o nome)</label><label><input type="radio" name="x347-jun" value="material"> Uma por material (arquivo menor)</label><label><input type="checkbox" id="x347-nor" checked> Normais</label></div>'
      + '<div class="jLinha jDica" id="x347-conta"></div><div data-prog style="height:6px;background:rgba(127,127,127,.2);border-radius:3px;overflow:hidden;display:none"><div style="height:100%;width:0;background:#4da3ff"></div></div>';
    j.rod.innerHTML = '<button type="button" class="btn sm" data-a="exportar">⬇️ Exportar</button><button type="button" class="btn secondary sm" data-a="contar">Contar</button><span class="jDica" data-a="msg"></span>';
    const q = (s) => j.corpo.querySelector(s);
    if (opc0 && opc0.escopo) { const r = q('[name="x347-esc"][value="' + opc0.escopo + '"]'); if (r) r.checked = true; }
    const arvEl = q('[data-arv]');
    const marcarArv = () => { arvEl.style.display = q('[name="x347-esc"]:checked').value === 'camadas' ? '' : 'none'; };
    arvEl.addEventListener('change', (e) => { const n = e.target.dataset.no; if (n) ar.desc(n).forEach((id) => { const c = arvEl.querySelector('[data-cam="' + CSS.escape(id) + '"]'); if (c) c.checked = e.target.checked; }); arvEl.querySelectorAll('[data-no]').forEach((cb) => { if (cb === e.target) return; const ids = ar.desc(cb.dataset.no); if (ids.length) cb.checked = ids.every((id) => { const c = arvEl.querySelector('[data-cam="' + CSS.escape(id) + '"]'); return c && c.checked; }); }); });
    const ler = () => { const tipos = {}; j.corpo.querySelectorAll('[data-tp]').forEach((x) => { tipos[x.dataset.tp] = x.checked; });
      const escopo = q('[name="x347-esc"]:checked').value, cams = new Set([...arvEl.querySelectorAll('[data-cam]:checked')].map((x) => x.dataset.cam));
      return { escopo, camadas: cams, ids: sel2D, tipos, formato: q('[name="x347-fmt"]:checked').value, juntar: q('[name="x347-jun"]:checked').value, normais: q('#x347-nor').checked }; };
    const msg = (t) => { j.rod.querySelector('[data-a="msg"]').textContent = t; };
    const msg2 = () => { const m0 = j.rod.querySelector('[data-a="msg"]'); if (m0 && !/Baixado/.test(m0.textContent)) return; };
    const prog = (a, b) => { const p = q('[data-prog]'); p.style.display = b ? '' : 'none'; p.firstChild.style.width = (b ? Math.round(a / b * 100) : 0) + '%'; };
    const contar = () => { const o = ler(); marcarArv(); const c = EX().coletar(o), el = q('#x347-conta'); if (!c) { el.textContent = 'Cenário não disponível.'; return; }
      const falta = (v._engine._ss && v._engine._ss.fila) ? v._engine._ss.fila.length : 0;
      el.innerHTML = '<b>' + c.estat.pecas.toLocaleString('pt-BR') + '</b> peça(s) montadas · <b>' + Math.round(c.estat.triangulos).toLocaleString('pt-BR') + '</b> triângulos · ' + c.mats.length + ' material(is) · no mapa: ' + c.noMapa.toLocaleString('pt-BR') + ' peças'
        + (falta && o.escopo !== 'tudo' && o.escopo !== 'visivel' ? '<br>➕ ' + falta.toLocaleString('pt-BR') + ' objeto(s) ainda não montados no 3D serão montados ao exportar.' : ''); };
    j.corpo.addEventListener('change', contar); j.rod.querySelector('[data-a="contar"]').addEventListener('click', contar);
    j.rod.querySelector('[data-a="exportar"]').addEventListener('click', async () => {
      const o = ler(); if (o.escopo === 'camadas' && !o.camadas.size) { msg('Marque pelo menos uma camada (ou aba/pasta).'); return; }
      const b = j.rod.querySelector('[data-a="exportar"]'); b.disabled = true; let rest = null;
      try {
        if (o.escopo !== 'tudo' && o.escopo !== 'visivel') { msg('Montando o que falta…'); const r = await montarTudo((a, t) => { prog(a, t); msg('Montando o que falta: ' + a.toLocaleString('pt-BR') + ' de ' + t.toLocaleString('pt-BR') + '…'); }); rest = r.restaurar; }
        msg('Gerando o arquivo…'); await espera(30);
        const c = EX().coletar(o); if (!c || !c.estat.triangulos) { msg('Nada para exportar com essas opções.'); return; }
        const base = slug(c.mapaNome) + '-3d' + (o.escopo === 'mapa' ? '-inteiro' : '-' + o.escopo);
        if (o.formato === 'obj') { const r = EX().gerarOBJ(c, base); baixar(base + '.obj', new Blob([r.obj], { type: 'text/plain' })); setTimeout(() => baixar(base + '.mtl', new Blob([r.mtl], { type: 'text/plain' })), 600); }
        else if (o.formato === 'stl') baixar(base + '.stl', gerarSTL(c));
        else if (o.formato === 'ply') baixar(base + '.ply', gerarPLY(c));
        else if (o.formato === 'dxf') baixar(base + '.dxf', gerarDXF(c));
        else baixar(base + '.glb', EX().gerarGLB(c));
        msg('Baixado: ' + c.estat.pecas.toLocaleString('pt-BR') + ' peça(s), ' + Math.round(c.estat.triangulos).toLocaleString('pt-BR') + ' triângulos.');
      } catch (e) { console.error('[347ª] exportar', e); msg('Não deu para exportar: ' + e.message); }
      finally { b.disabled = false; prog(0, 0); if (rest) { msg2(); await rest(); } contar(); }
    });
    contar(); return j;
  }
  /* troca a janela antiga do botão das Ferramentas e põe o 📦 no cabeçalho da grade do 2D */
  setInterval(() => {
    const f = F(); if (f && f._botoes) { const b = f._botoes.find((x) => x.id === 'exportar-cena'); if (b && !b._x347) { b._x347 = true; b.aoClicar = () => abrir(); b.html = '📦 Exportar o mapa em 3D'; b.titulo = '📦 Exportar o mapa em 3D (mapa inteiro, abas/pastas/camadas, seleção) para o Blender e programas de CAD: .glb, .obj, .stl, .ply, .dxf'; } }
    if (EX() && !EX()._x347) { EX()._x347 = true; EX().abrirAntigo = EX().abrir; EX().abrir = abrir; }
    const ref = document.getElementById('tbm-dup-opcoes'); if (ref && !document.getElementById('tbm-exportar347')) {
      const b = document.createElement('button'); b.className = 'icon-btn sm'; b.id = 'tbm-exportar347'; b.textContent = '📦'; b.title = 'Exportar o mapa em 3D (mapa inteiro, abas/pastas/camadas ou a seleção) para o Blender e programas de CAD: .glb, .obj, .stl, .ply, .dxf — abre o Ver em 3D para montar a geometria';
      b.addEventListener('click', (e) => { e.stopPropagation(); abrir({ escopo: window.MapView && MapView._toolSelection && MapView._toolSelection.size ? 'selecao' : 'mapa' }); });
      ref.insertAdjacentElement('afterend', b);
    }
  }, 800);
  window.ExportarMapa347 = { abrir, montarTudo, gerarSTL, gerarPLY, gerarDXF, arvore };
})();
