/* =====================================================================================================================
 * js/core/AppRuntimeAPI.js — [253ª] API DE SCRIPTS UNIVERSAL DO APP (window.app), NO ESTILO bpy DO BLENDER.
 *
 * Pedido (verbatim): "deve ser possível interagir com o app, por scripts. Não só nos botões do app, como também na cena. Já há algo para
 * isto, por exemplo, nos titles do app, que dão o caminho de acesso por script para aquele botão ou propriedade, assim como no programa
 * Blender. Deve ser possível criar todo o cenário, adicionando objetos à cena, modificando suas propriedades, adicionar/remover animações,
 * tudo por script. O app, os botões, o mapa, o cenário, os objetos, tudo deve ser scriptável."
 *
 * REAPROVEITA (não duplica): js/cena-api.js (Cena — achar entidades por nome/id, eventos de clique 2D/3D, teclado, 'quadro', scripts e
 * gatilhos dos Componentes), js/titulo-script.js (linha de script dos titles — agora no formato desta API), js/script-sandbox.js +
 * js/core/ScriptSandboxEngine.js (execução protegida), Mapping.addObject/addWall/addDoor/addWindow/removeObject (o mesmo caminho da paleta),
 * as primitivas do Modelador (PRIMITIVE_CATALOG, "Criar ▸ Malha"), Engine3D.addObjectIncremental/syncObjectLive/rebuildObjectIncremental/
 * descarregarObjetos (o mesmo refazer incremental do painel do objeto), MapView._saveMap/DB.saveMap (gravação), History.push (Ctrl+Z),
 * Interacao (gavetas/portas do ObjDet), Eletrica (interruptores, quadros, disjuntores).
 *
 * ─────────────────────────────────────────── CONVENÇÃO DE EIXOS (igual ao Blender) ───────────────────────────────────────────
 *   location = [x, y, z] em METROS, z PARA CIMA (como no Blender):
 *     x  = x do mapa 2D (para a direita / leste)
 *     y  = −y do mapa 2D (o y do mapa cresce para BAIXO na tela; o y do Blender cresce para CIMA = norte)
 *     z  = altura da BASE do objeto acima do chão do térreo = andar × pé-direito + "Elevação" do painel.
 *     DIFERENÇA DO BLENDER: a origem do objeto é o "pé" (base), não o centro — um cubo em z = 0 fica APOIADO no chão.
 *   rotation_euler = [rx, ry, rz] em RADIANOS, ordem XYZ do Blender (rz = giro em torno do eixo vertical; positivo = anti-horário visto de
 *     cima, como no Blender). No mapa: obj.angulo = −rz; inclinações X/Y vão para customMeshXform.rotX/rotZ (as mesmas do painel
 *     "Transformação"). A conversão é exata (quatérnios do three.js), inclusive com as três rotações juntas.
 *   scale = [sx, sy, sz] (sx = largura, sy = profundidade, sz = altura). dimensions = tamanho final em metros [largura, profundidade, altura].
 *   Cores: '#rrggbb', nomes CSS ('red') ou [r, g, b, a] de 0 a 1 (como o 'Base Color' do Blender; a = opacidade).
 *
 * ─────────────────────────────────────────────── EXEMPLOS ───────────────────────────────────────────────
 *   // o equivalente ao script do Blender (Console de scripts › Exemplos › "Igual ao exemplo do Blender"):
 *   app.ops.mesh.primitive_cube_add({ size: 2.0, location: [0, 0, 0] });
 *   const cube = app.context.active_object;
 *   cube.name = "MeuCuboCustomizado";
 *   cube.location.x = 4.0;
 *   cube.rotation_euler = [0.5, 0.7, 0.0];        // (em JavaScript use colchetes: (a, b, c) é o operador vírgula)
 *   cube.scale = [1.5, 0.8, 2.0];                // ou cube.scale.set(1.5, 0.8, 2.0)
 *   const mat = app.data.materials.new("MaterialVermelhoVibrante");
 *   mat.node_tree.nodes.get("Principled BSDF").inputs['Base Color'].default_value = [0.9, 0.1, 0.1, 1.0];
 *   mat.roughness = 0.2;                           // atalho (o mesmo que inputs['Roughness'].default_value = 0.2)
 *   cube.data.materials.append(mat);               // ou cube.setMaterial(mat)
 *   print("Pronto!");
 *
 *   // qualquer objeto do catálogo (mesmo tipo/modelo da paleta):
 *   const m = app.ops.object.add('mesa', { modelo: 'real_mesa20', location: [2, -1, 0], rotation: [0, 0, Math.PI / 2] });
 *   app.ops.object.tipos('cadeira')               // → tipos do catálogo que contêm "cadeira"
 *   app.ops.wall.add({ de: [0, 0], para: [5, 0], altura: 2.8 });
 *   app.data.objects["Mesa.001"].setProperty('cor', '#8a6a4a');
 *   app.data.objects["Armário 1"].abrir('gaveta:0');   // partes móveis (gavetas, portas de armário)
 *   app.data.objects["QD-01"].circuits[2].trip();      // disjuntor do quadro (simulação elétrica)
 *   app.data.objects["Interruptor 1"].desligar();
 *
 *   // eventos (clique 2D/3D, seleção, mudança) e animação:
 *   cube.on('click', (ev, obj) => obj.animate('rotation_euler.z', obj.rotation_euler.z + Math.PI, 600));
 *   cube.on('select', () => print('selecionado!'));
 *   cube.animate('location', [4, 0, 1], 1500, { easing: 'suave', vaiVolta: true, repetir: true });   // tween (ms)
 *   cube.location = [0, 0, 0]; cube.keyframe_insert('location', 1);
 *   cube.location = [0, 0, 2]; cube.keyframe_insert('location', 48);   // ação com quadros-chave, toca em laço (24 qps), grava no mapa
 *   cube.animation.stop(); cube.animation_data_clear();                 // para / remove a animação
 *
 *   // interface (o mesmo caminho que aparece no title de cada botão):
 *   app.ui.buttons["v3d-scripts"].click();
 *   app.ui.buttons["map-scripts"].title
 *   app.ui.get('app.ui.buttons["v3d-config"]')     // caminho como texto
 *   app.context.camera.location = [0, -6, 1.7]; app.context.camera.olhar_para([0, 0, 1]);
 *
 *   // ponto de extensão da suíte de escritório (preenchido por ela quando carregada): app.office
 *
 *   Tudo o que muda passa pelo mesmo caminho do app: o 2D redesenha, o 3D refaz só a malha do objeto (em lote: muitas mudanças = 1 quadro),
 *   o mapa é gravado ~0,6 s depois da última mudança e o script inteiro vira UM passo do Desfazer (Ctrl+Z).
 *   Nada de dependências; JavaScript global; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const SSE = () => window.ScriptSandboxEngine;
  const V3 = () => window.View3D, MV = () => window.MapView;
  const VETORES = { location: 1, rotation_euler: 1, rotation: 1, scale: 1, dimensions: 1 };
  const POSICAO = { x: 1, y: 1, elevacao: 1, piso: 1, x1: 1, y1: 1, x2: 1, y2: 1 };
  const COLS_CONHECIDAS = ['objects', 'walls', 'portas', 'janelas', 'textos'];

  /* ------------------------------------------------------------------ mapa / motor ------------------------------------------------------------------ */
  function v3dVivo() { const V = V3(); return !!(V && V._map && V._engine && V._container && V._container.isConnected); }
  function mapaAtual() {
    if (window.Cena) { const m = Cena.mapa; if (m) return m; }
    const V = V3(), M = MV(); return (v3dVivo() && V._map) || (M && M._map) || null;
  }
  function exigirMapa() { const m = mapaAtual(); if (!m) throw new Error('Nenhum mapa aberto: abra um mapa (2D ou Ver em 3D) antes de rodar o script.'); return m; }
  const alturaPiso = (m) => (m && +m.alturaPiso) || 2.8;
  function motorDe(map) {
    if (!map || !v3dVivo()) return null;
    const V = V3(), eng = V._engine;
    if (!eng || !eng._ready) return null;
    return (V._map === map || (V._map && V._map.id === map.id)) ? eng : null;
  }
  const ehEntidade = (x) => x && typeof x === 'object' && !Array.isArray(x) && x.id != null;
  function colecoesDe(map) { const s = new Set(COLS_CONHECIDAS.filter((k) => Array.isArray(map && map[k]))); if (window.Cena) Cena.colecoes().forEach((k) => s.add(k)); return [...s]; }
  function colecaoDe(map, ref) {
    if (!map || !ref) return null;
    for (const k of colecoesDe(map)) { const a = map[k]; if (Array.isArray(a) && (a.indexOf(ref) >= 0 || a.some((x) => x && x.id === ref.id))) return k; }
    return null;
  }
  function perfis() { try { return typeof OBJECT3D_PROFILES !== 'undefined' ? OBJECT3D_PROFILES : window.OBJECT3D_PROFILES; } catch (e) { return window.OBJECT3D_PROFILES; } }
  function camadaNovos(map) {
    const V = V3(), M = MV();
    try { if (v3dVivo() && V._map === map && V._layerIdParaNovosItens) return V._layerIdParaNovosItens(); } catch (e) { /* ignora */ }
    return (M && M._map === map && M._activeLayerId) || undefined;
  }
  function nomeUnico(map, col, nome, ignorar) {
    nome = String(nome == null ? '' : nome).trim() || 'Objeto';
    const usados = new Set(); colecoesDe(map).forEach((k) => (map[k] || []).forEach((x) => { if (x && x !== ignorar && (x.nome || x.name)) usados.add(x.nome || x.name); }));
    if (!usados.has(nome)) return nome;
    const base = nome.replace(/\.\d{3}$/, ''); let i = 1, n;
    do { n = base + '.' + String(i++).padStart(3, '0'); } while (usados.has(n));
    return n;
  }
  const clonar = (o) => { try { return JSON.parse(JSON.stringify(o, (k, v) => (k && k[0] === '_' ? undefined : v))); } catch (e) { return null; } };
  const arr3 = (v, pad) => {
    if (v == null) return (pad || [0, 0, 0]).slice();
    if (typeof v === 'number') return [v, v, v];
    if (typeof v.toArray === 'function') v = v.toArray();
    if (!Array.isArray(v) && typeof v === 'object') v = [v.x, v.y, v.z];
    const p = pad || [0, 0, 0];
    return [0, 1, 2].map((i) => (Number.isFinite(+v[i]) && v[i] !== null && v[i] !== '' ? +v[i] : p[i]));
  };

  /* ------------------------------------------------------------------ lote: 2D, 3D e gravação ------------------------------------------------------------------ */
  const fila = new Map();       /* ref -> { map, col, rebuild, novo, removido, props:Set } */
  const salvarMapas = new Set();
  let agendado = false, tSalvar = 0, silencioso = 0;
  function sujar(ref, col, opc) {
    opc = opc || {};
    const map = opc.map || mapaAtual(); if (!ref || !map) return;
    let f = fila.get(ref);
    if (!f) { f = { map, col: col || colecaoDe(map, ref) || 'objects', rebuild: false, novo: false, removido: false, props: new Set() }; fila.set(ref, f); }
    if (opc.rebuild) f.rebuild = true;
    if (opc.novo) f.novo = true;
    if (opc.removido) f.removido = true;
    if (opc.prop) f.props.add(opc.prop);
    if (!silencioso && !opc.semSalvar) salvarMapas.add(map);
    agendar();
  }
  function marcarMapa(map) { if (map) { salvarMapas.add(map); agendar(); } }
  function agendar() {
    if (agendado) return; agendado = true;
    const f = () => { if (agendado) flush(); };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(f);
    setTimeout(f, 120);   /* aba em segundo plano: requestAnimationFrame não roda */
  }
  function dedup(eng, map, o) { const a = eng.mapData && eng.mapData.objects; if (a && a === map.objects) { const i = a.lastIndexOf(o); if (i >= 0 && a.indexOf(o) !== i) a.splice(i, 1); } }
  function flush() {
    agendado = false;
    const itens = [...fila]; fila.clear();
    const completos = new Set(), novos = new Map();
    itens.forEach(([ref, f]) => {
      const eng = motorDe(f.map);
      if (eng) {
        try {
          if (f.col === 'objects') {
            if (f.removido) {
              if (eng.descarregarObjetos) eng.descarregarObjetos([ref]); else completos.add(f.map);
              const a = eng.mapData && eng.mapData.objects; if (a && a !== f.map.objects) { const i = a.indexOf(ref); if (i >= 0) a.splice(i, 1); }
            } else if (f.novo) { if (!novos.has(f.map)) novos.set(f.map, []); novos.get(f.map).push(ref); }
            else {
              let r = f.rebuild ? eng.rebuildObjectIncremental(ref) : eng.syncObjectLive(ref);
              if (r === false) r = eng.rebuildObjectIncremental(ref);
              if (!r) completos.add(f.map);
            }
          } else if ((f.col === 'portas' || f.col === 'janelas') && !f.removido && !f.novo && eng.rebuildAberturaIncremental) eng.rebuildAberturaIncremental(f.col === 'portas' ? 'porta' : 'janela', ref);
          else completos.add(f.map);
        } catch (e) { console.warn('[app] refazer 3D:', e); completos.add(f.map); }
      }
      if (!f.removido && window.Cena && Cena._temOuvintes && Cena._temOuvintes('mudou')) { try { Cena._disparar(ref, 'mudou', { prop: [...f.props].join(',') || '*', origem: 'script' }); } catch (e) { /* ignora */ } }
    });
    novos.forEach((lista, map) => {
      const eng = motorDe(map); if (!eng) return;
      if (completos.has(map) || lista.length > 25) { completos.add(map); return; }   /* muitos de uma vez: uma reconstrução só */
      lista.forEach((o) => { let ok = false; try { ok = eng.addObjectIncremental(o); dedup(eng, map, o); } catch (e) { console.warn('[app] objeto novo no 3D:', e); } if (!ok) completos.add(map); });
    });
    completos.forEach(() => { const V = V3(); if (V && V._rebuildScene) { try { V._rebuildScene({ liveSync: true }); } catch (e) { console.warn('[app] reconstruir cena:', e); } } });
    const M = MV(); if (M) { M._redrawDirty = true; try { if (M._externoMudou) M._externoMudou(); } catch (e) { /* ignora */ } }
    if (salvarMapas.size) { clearTimeout(tSalvar); tSalvar = setTimeout(salvarPendentes, 600); }
  }
  function salvarPendentes() {
    const mapas = [...salvarMapas]; salvarMapas.clear();
    mapas.forEach((m) => {
      try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
      try { const M = MV(); if (M && M._map === m && M._saveMap) M._saveMap('script', { silencioso: true }); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[app] gravar mapa:', e); }
    });
  }
  function refazerTudo(map) {
    const V = V3(); if (motorDe(map) && V._rebuildScene) { try { V._rebuildScene({ liveSync: true }); } catch (e) { /* ignora */ } }
    const M = MV(); if (M) { M._redrawDirty = true; try { if (M._externoMudou) M._externoMudou(); } catch (e) { /* ignora */ } }
    marcarMapa(map);
  }

  /* ------------------------------------------------------------------ desfazer: um script = um passo ------------------------------------------------------------------ */
  let rastro = null;
  function antesDeMudar(ref, col, map) {
    if (!rastro || silencioso || !ref || rastro.criados.has(ref) || rastro.antes.has(ref)) return;
    const s = clonar(ref); if (s) rastro.antes.set(ref, { col, map, snap: s });
  }
  const registrarCriado = (ref, col, map) => { if (rastro) rastro.criados.set(ref, { col, map }); };
  function registrarRemovido(ref, col, map, idx) {
    if (!rastro) return;
    if (rastro.criados.has(ref)) { rastro.criados.delete(ref); return; }
    const a = rastro.antes.get(ref); rastro.removidos.push({ ref, col, map, idx, snap: a ? a.snap : clonar(ref) }); rastro.antes.delete(ref);
  }
  function aplicarSnap(ref, snap) { if (!snap) return; Object.keys(ref).forEach((k) => { if (k[0] !== '_' && !(k in snap)) delete ref[k]; }); Object.assign(ref, clonar(snap)); }
  function tirar(map, col, ref) { const a = map[col]; if (!a) return; const i = a.findIndex((x) => x === ref || (x && x.id === ref.id)); if (i >= 0) a.splice(i, 1); }
  function inserir(map, col, ref, idx) { if (!map[col]) map[col] = []; const a = map[col]; if (a.some((x) => x === ref || (x && x.id === ref.id))) return; if (Number.isFinite(idx) && idx >= 0 && idx <= a.length) a.splice(idx, 0, ref); else a.push(ref); }
  function fecharRastro(R) {
    if (!R || (!R.criados.size && !R.antes.size && !R.removidos.length)) return;
    if (!window.History || typeof History.push !== 'function') return;
    const criados = [...R.criados].map(([ref, v]) => ({ ref, col: v.col, map: v.map, snap: clonar(ref) }));
    const depois = [...R.antes].map(([ref, v]) => ({ ref, snapAntes: v.snap, snapDepois: clonar(ref), map: v.map }));
    const mapa = (m) => { const a = mapaAtual(); return a && m && a.id === m.id ? a : m; };
    const todos = () => new Set([...criados, ...depois, ...R.removidos].map((x) => mapa(x.map)));
    try {
      History.push({
        label: 'Script: ' + R.nome,
        undo: async () => {
          criados.forEach((c) => tirar(mapa(c.map), c.col, c.ref));
          R.removidos.slice().reverse().forEach((r) => { aplicarSnap(r.ref, r.snap); inserir(mapa(r.map), r.col, r.ref, r.idx); });
          depois.forEach((d) => aplicarSnap(d.ref, d.snapAntes));
          todos().forEach(refazerTudo);
        },
        redo: async () => {
          criados.forEach((c) => { aplicarSnap(c.ref, c.snap); inserir(mapa(c.map), c.col, c.ref); });
          R.removidos.forEach((r) => tirar(mapa(r.map), r.col, r.ref));
          depois.forEach((d) => aplicarSnap(d.ref, d.snapDepois));
          todos().forEach(refazerTudo);
        },
      });
    } catch (e) { console.warn('[app] histórico:', e); }
  }

  /* ------------------------------------------------------------------ cores ------------------------------------------------------------------ */
  const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  function normalizarCor(v) {
    if (v == null) return { hex: null };
    if (typeof v === 'number') return { hex: '#' + (v >>> 0 & 0xffffff).toString(16).padStart(6, '0') };
    if (typeof v.toArray === 'function' && !(typeof v === 'string')) v = v.toArray();
    if (Array.isArray(v)) { const a = v.map(Number); const k = a.slice(0, 3).some((x) => x > 1) ? 1 : 255; return { hex: '#' + hex2(a[0] * k) + hex2(a[1] * k) + hex2(a[2] * k), alfa: a.length > 3 && Number.isFinite(a[3]) ? Math.max(0, Math.min(1, a[3])) : undefined }; }
    const s = String(v).trim();
    if (/^#?[0-9a-f]{6}$/i.test(s)) return { hex: '#' + s.replace('#', '').toLowerCase() };
    if (/^#?[0-9a-f]{3}$/i.test(s)) { const h = s.replace('#', ''); return { hex: '#' + h.split('').map((c) => c + c).join('').toLowerCase() }; }
    try { if (window.THREE && THREE.Color) { const c = new THREE.Color(s); return { hex: '#' + c.getHexString() }; } } catch (e) { /* segue */ }
    throw new Error('Cor inválida: ' + s + ' (use "#rrggbb", um nome CSS ou [r, g, b, a] de 0 a 1).');
  }
  function corParaRGB(hex) { const h = String(hex || '#cccccc').replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  /* ------------------------------------------------------------------ rotação Blender <-> app ------------------------------------------------------------------ */
  const ehCustom = (r) => !!(r && r.customMesh);
  function eulerParaApp(a, custom) {
    const T = window.THREE;
    if (!T || !T.Quaternion) return { angulo: -a[2], rotX: a[0], rotZ: -a[1] };
    const q = new T.Quaternion().setFromEuler(new T.Euler(a[0], a[2], -a[1], 'YZX'));   /* Blender R = Rz·Ry·Rx (z para cima) = three Ry·R(−z)·Rx */
    const e = new T.Euler().setFromQuaternion(q, custom ? 'XYZ' : 'XZY');              /* malha modelada: rotation.set(x, y, z); demais: Rx·Rz por cima do giro Y */
    return { angulo: -e.y, rotX: e.x, rotZ: e.z };
  }
  function appParaEuler(r) {
    const T = window.THREE, xf = r.customMeshXform || {}, custom = ehCustom(r);
    const ang = -(+r.angulo || 0) + (custom ? (+xf.rotY || 0) : 0);
    if (!T || !T.Quaternion) return [+xf.rotX || 0, -(+xf.rotZ || 0), ang];
    const q = new T.Quaternion().setFromEuler(new T.Euler(+xf.rotX || 0, ang, +xf.rotZ || 0, custom ? 'XYZ' : 'XZY'));
    const e = new T.Euler().setFromQuaternion(q, 'YZX');
    return [e.x, -e.z, e.y];
  }
  const difAng = (a, b) => { const d = ((a - b) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return Math.abs(d); };
  function xformDe(r) { r.customMeshXform = Object.assign({ rotX: 0, rotY: 0, rotZ: 0, scaleX: 1, scaleY: 1, scaleZ: 1 }, r.customMeshXform || {}); return r.customMeshXform; }

  /* ------------------------------------------------------------------ vetores (location.x etc.) ------------------------------------------------------------------ */
  function vetor(ler, gravar, rotulo) {
    const v = {
      get x() { return ler()[0]; }, set x(n) { const a = ler(); a[0] = +n; gravar(a); },
      get y() { return ler()[1]; }, set y(n) { const a = ler(); a[1] = +n; gravar(a); },
      get z() { return ler()[2]; }, set z(n) { const a = ler(); a[2] = +n; gravar(a); },
      get 0() { return ler()[0]; }, set 0(n) { this.x = n; },
      get 1() { return ler()[1]; }, set 1(n) { this.y = n; },
      get 2() { return ler()[2]; }, set 2(n) { this.z = n; },
      length: 3,
      set(x, y, z) { gravar(Array.isArray(x) || (x && typeof x === 'object') ? arr3(x, ler()) : arr3([x, y, z], ler())); return v; },
      toArray() { return ler().slice(); },
      copy() { return ler().slice(); },
      toJSON() { return ler(); },
      toString() { return v.__repr(); },
      __repr() { return rotulo + '(' + ler().map((n) => +(+n).toFixed(4)).join(', ') + ')'; },
      [Symbol.iterator]() { return ler()[Symbol.iterator](); },
    };
    return v;
  }

  /* ------------------------------------------------------------------ seleção / objeto ativo ------------------------------------------------------------------ */
  let ativo = null;                 /* { id, origem, t } */
  const selecaoScript = new Set();   /* ids marcados por select_set / select_all */
  let ultimoSel2D = null;
  function definirAtivo(ref, origem) {
    if (!ref || ref.id == null) { ativo = null; return; }
    const mudou = !ativo || ativo.id !== ref.id;
    ativo = { id: ref.id, origem: origem || 'script', t: Date.now() };
    if (mudou && origem !== 'script' && window.Cena && Cena._temOuvintes && Cena._temOuvintes('select')) { try { Cena._disparar(ref, 'select', { origem }); } catch (e) { /* ignora */ } }
  }
  function pollSel2D() {
    const M = MV(); const id = M && M._map ? M._selectedObjectId : null;
    if (id != null && id !== ultimoSel2D) { ultimoSel2D = id; const o = (M._map.objects || []).find((x) => x.id === id); if (o) definirAtivo(o, '2d'); }
    else if (id == null) ultimoSel2D = null;
  }

  /* ------------------------------------------------------------------ materiais ------------------------------------------------------------------ */
  function listaMateriais(map) { if (!map) return []; if (!Array.isArray(map.materiaisScript)) map.materiaisScript = []; return map.materiaisScript; }
  const cacheMat = new WeakMap();
  function materialAPI(d, map) {
    if (!d) return null;
    const c = cacheMat.get(d); if (c) return c;
    const propagar = () => {
      marcarMapa(map);
      (map.objects || []).forEach((o) => { if (o.materialScript === d.nome) { antesDeMudar(o, 'objects', map); gravarMaterialEm(o, d); sujar(o, 'objects', { map, rebuild: true, prop: 'material' }); } });
    };
    const entrada = (ler, gravar) => ({ get default_value() { return ler(); }, set default_value(v) { gravar(v); } });
    const m = {
      get name() { return d.nome; }, set name(v) { const novo = String(v); (map.objects || []).forEach((o) => { if (o.materialScript === d.nome) o.materialScript = novo; }); d.nome = novo; marcarMapa(map); },
      get cor() { return d.cor; }, set cor(v) { const c = normalizarCor(v); d.cor = c.hex; if (c.alfa !== undefined) d.opacidade = c.alfa; propagar(); },
      get color() { return m.cor; }, set color(v) { m.cor = v; },
      get diffuse_color() { return corParaRGB(d.cor).concat([d.opacidade == null ? 1 : d.opacidade]); }, set diffuse_color(v) { m.cor = v; },
      get metalness() { return d.metalness; }, set metalness(v) { d.metalness = Math.max(0, Math.min(1, +v || 0)); propagar(); },
      get metallic() { return m.metalness; }, set metallic(v) { m.metalness = v; },
      get roughness() { return d.roughness; }, set roughness(v) { d.roughness = Math.max(0, Math.min(1, +v || 0)); propagar(); },
      get opacidade() { return d.opacidade == null ? 1 : d.opacidade; }, set opacidade(v) { d.opacidade = Math.max(0, Math.min(1, +v)); propagar(); },
      get alpha() { return m.opacidade; }, set alpha(v) { m.opacidade = v; },
      use_nodes: true,
      get users() { return (map.objects || []).filter((o) => o.materialScript === d.nome).length; },
      aplicar(obj) { const o = resolverAPI(obj); if (!o) throw new Error('aplicar(): objeto não encontrado'); o.setMaterial(m); return m; },
      toJSON() { return Object.assign({}, d); },
      __repr() { return '<Material "' + d.nome + '" cor=' + d.cor + ' rugosidade=' + d.roughness + ' metal=' + d.metalness + '>'; },
    };
    /* compatível com o Blender: material.node_tree.nodes.get("Principled BSDF").inputs['Base Color'].default_value = (r, g, b, a) */
    const inputs = {
      'Base Color': entrada(() => corParaRGB(d.cor).concat([d.opacidade == null ? 1 : d.opacidade]), (v) => { m.cor = v; }),
      Roughness: entrada(() => d.roughness, (v) => { m.roughness = v; }),
      Metallic: entrada(() => d.metalness, (v) => { m.metalness = v; }),
      Alpha: entrada(() => (d.opacidade == null ? 1 : d.opacidade), (v) => { m.opacidade = v; }),
    };
    inputs[0] = inputs['Base Color']; inputs.get = (k) => inputs[k] || null;
    const bsdf = { name: 'Principled BSDF', type: 'BSDF_PRINCIPLED', inputs };
    m.node_tree = { nodes: { get: (n) => (/principled|bsdf/i.test(String(n)) ? bsdf : null), 'Principled BSDF': bsdf, [Symbol.iterator]: function* () { yield bsdf; } } };
    cacheMat.set(d, m);
    return m;
  }
  function gravarMaterialEm(o, d) {
    o.cor = d.cor; o.rugosidade = d.roughness; o.metalico = d.metalness;
    if (d.opacidade != null && d.opacidade < 1) o.opacidade = d.opacidade; else delete o.opacidade;
    o.materialScript = d.nome;
  }

  /* ------------------------------------------------------------------ objeto da API ------------------------------------------------------------------ */
  /* [256ª] EXTENSÕES POR TIPO — um módulo de objeto acrescenta métodos/propriedades próprios ao objeto da API (ex.: robôs: rotinas, ir_para,
   * falar, ver_pelo_robo, ossos…): app.extender('robo-policial', { ligar_rotina(nome) { … }, get estado() { … } }). Dentro das funções,
   * `this` é o próprio objeto da API (this.ref = o objeto do mapa). Quem carregar antes deste arquivo deixa em window.AppExtensoesPendentes. */
  const EXTENSOES = Object.assign({}, window.AppExtensoesPendentes || {});
  try { delete window.AppExtensoesPendentes; } catch (e) { window.AppExtensoesPendentes = undefined; }
  function extensaoDe(r) { return r && r.tipo ? EXTENSOES[r.tipo] || null : null; }
  const cacheAPI = new WeakMap();
  const fnsUsuario = new WeakMap();   /* fn do usuário -> embrulhada (para off) */
  function apiDe(ref, map, col) {
    if (!ehEntidade(ref)) return null;
    const c = cacheAPI.get(ref); if (c) return c;
    map = map || mapaAtual(); col = col || colecaoDe(map, ref) || 'objects';
    const t = new ObjetoAPI(ref, map, col);
    const px = new Proxy(t, {
      get(tt, p) {
        if (typeof p === 'symbol' || p in tt) { const v = Reflect.get(tt, p); return typeof v === 'function' && p !== 'constructor' ? v.bind(px) : v; }
        if (p === 'then') return undefined;   /* não é uma Promise */
        { const ext = extensaoDe(tt._r), d = ext && Object.getOwnPropertyDescriptor(ext, p);   /* [256ª] métodos próprios do tipo (robôs, drones…) */
          if (d) { if (d.get) return d.get.call(px); return typeof d.value === 'function' ? d.value.bind(px) : d.value; } }
        return tt._r[p];
      },
      set(tt, p, v) {
        if (typeof p === 'string' && p[0] === '_') { tt[p] = v; return true; }
        if (p in tt) { return Reflect.set(tt, p, v); }
        { const ext = extensaoDe(tt._r), d = ext && Object.getOwnPropertyDescriptor(ext, p); if (d && d.set) { d.set.call(px, v); return true; } }   /* [256ª] */
        tt.setProperty(p, v); return true;
      },
      has(tt, p) { return p in tt || p in tt._r; },
      ownKeys(tt) { return Reflect.ownKeys(tt._r); },
      getOwnPropertyDescriptor(tt, p) { const d = Reflect.getOwnPropertyDescriptor(tt._r, p); if (d) d.configurable = true; return d; },
    });
    t._px = px;
    cacheAPI.set(ref, px);
    return px;
  }
  function resolverAPI(x) {
    if (x == null) return null;
    if (x instanceof ObjetoAPI || (x && x._ehObjetoAPI)) return x;
    if (typeof x === 'object' && x.id != null) return apiDe(x);
    const map = mapaAtual(); if (!map) return null;
    const e = window.Cena ? Cena.objeto(x) : null;
    return e ? apiDe(e.ref, map) : null;
  }

  class ObjetoAPI {
    constructor(ref, map, col) {
      this._ref0 = ref; this._col = col; this._m0 = map;
      this._e = window.Cena && Cena._envolver ? Cena._envolver(ref, map, col) : null;
    }
    get _ehObjetoAPI() { return true; }
    get _r() { const r = this._e && this._e.ref; return r || this._ref0; }
    get _m() { const m = mapaAtual(); return m && this._m0 && m.id === this._m0.id ? m : this._m0; }
    _mudar(fn, opc) { const r = this._r, m = this._m; antesDeMudar(r, this._col, m); fn(r, m); sujar(r, this._col, Object.assign({ map: m }, opc || {})); return this._px; }
    /* identidade */
    get id() { return this._r.id; }
    get name() { return this._r.nome || this._r.name || ''; }
    set name(v) { this._mudar((r, m) => { r.nome = nomeUnico(m, this._col, v, r); }, { prop: 'nome' }); }
    get nome() { return this.name; } set nome(v) { this.name = v; }
    get type() { return this._r.tipo || (this._r.customMesh ? 'MESH' : this.kind); }
    get tipo() { return this._r.tipo || null; }
    get kind() { return { objects: 'objeto', walls: 'parede', portas: 'porta', janelas: 'janela', textos: 'texto' }[this._col] || this._col; }
    get colecao() { return this._col; }
    get modelo() { return this._r.modelo || (window.ObjDet && ObjDet.modeloDe ? ObjDet.modeloDe(this._r) : null); }
    set modelo(v) {
      const r = this._r, D = window.ObjDet && ObjDet.REG[r.tipo];
      if (D && !D.modelos[v]) throw new Error('Modelo "' + v + '" não existe para o tipo "' + r.tipo + '". Modelos: ' + Object.keys(D.modelos).join(', '));
      this._mudar((o) => { o.modelo = v; }, { rebuild: true, prop: 'modelo' });
    }
    get ref() { return this._r; }
    /* camada (nome ou id) — a mesma do painel/janela Camadas */
    get camada() { return this._e ? this._e.camada : null; }
    set camada(v) { if (!this._e) return; antesDeMudar(this._r, this._col, this._m); this._e.camada = v; sujar(this._r, this._col, { map: this._m, rebuild: true, prop: 'layerId' }); }
    /* posição / rotação / escala / dimensões */
    _lerLoc() {
      const r = this._r, H = alturaPiso(this._m), z = (+r.piso || 0) * H + (+r.elevacao || 0);
      if (this._col === 'walls') return [(r.x1 + r.x2) / 2, -(r.y1 + r.y2) / 2, z];
      if ((this._col === 'portas' || this._col === 'janelas') && r.parentWallId && window.Mapping && Mapping.resolveDoorWindowPos) { const p = Mapping.resolveDoorWindowPos(this._m, r); return [p.x, -p.y, z]; }
      return [+r.x || 0, -(+r.y || 0), z];
    }
    _gravarLoc(a) {
      a = arr3(a, this._lerLoc());
      this._mudar((r, m) => {
        const H = alturaPiso(m), elev = +(a[2] - (+r.piso || 0) * H).toFixed(6);
        if (this._col === 'walls') { const dx = a[0] - (r.x1 + r.x2) / 2, dy = -a[1] - (r.y1 + r.y2) / 2; r.x1 += dx; r.x2 += dx; r.y1 += dy; r.y2 += dy; if (elev || r.elevacao) r.elevacao = elev; return; }
        if ((this._col === 'portas' || this._col === 'janelas') && r.parentWallId) { const w = (m.walls || []).find((x) => x.id === r.parentWallId); if (w) { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1; r.posAoLongoDaParede = Math.max(0, Math.min(L, ((a[0] - w.x1) * dx + (-a[1] - w.y1) * dy) / L)); } return; }
        r.x = a[0]; r.y = -a[1]; if (elev || r.elevacao != null) r.elevacao = elev;
      }, { prop: 'location' });
    }
    get location() { return vetor(() => this._lerLoc(), (a) => this._gravarLoc(a), 'Localizacao'); }
    set location(v) { this._gravarLoc(v); }
    _lerRot() {
      const r = this._r;
      if (this._col === 'walls') return [0, 0, Math.atan2(-(r.y2 - r.y1), r.x2 - r.x1)];
      if (this._col !== 'objects') return [0, 0, -(+r.angulo || 0)];
      const calc = appParaEuler(r), s = r.rotacaoEuler;
      if (Array.isArray(s) && s.length === 3) { const k = eulerParaApp(s, ehCustom(r)), xf = r.customMeshXform || {}; if (difAng(k.angulo, +r.angulo || 0) < 1e-5 && difAng(k.rotX, +xf.rotX || 0) < 1e-5 && difAng(k.rotZ, +xf.rotZ || 0) < 1e-5) return s.slice(); }
      return calc;
    }
    _gravarRot(a) {
      a = arr3(a, this._lerRot());
      this._mudar((r) => {
        if (this._col === 'walls') { const cx = (r.x1 + r.x2) / 2, cy = (r.y1 + r.y2) / 2, L = Math.hypot(r.x2 - r.x1, r.y2 - r.y1) / 2, ang = -a[2]; r.x1 = cx - Math.cos(ang) * L; r.y1 = cy - Math.sin(ang) * L; r.x2 = cx + Math.cos(ang) * L; r.y2 = cy + Math.sin(ang) * L; return; }
        if (this._col !== 'objects') { r.angulo = -a[2]; return; }
        const k = eulerParaApp(a, ehCustom(r)), xf = xformDe(r);
        r.angulo = k.angulo; xf.rotX = k.rotX; xf.rotZ = k.rotZ; if (ehCustom(r)) xf.rotY = 0;
        r.rotacaoEuler = a.slice(0, 3);
      }, { rebuild: true, prop: 'rotation_euler' });
    }
    get rotation_euler() { return vetor(() => this._lerRot(), (a) => this._gravarRot(a), 'Euler'); }
    set rotation_euler(v) { this._gravarRot(v); }
    get rotation() { return this.rotation_euler; } set rotation(v) { this._gravarRot(v); }
    _lerEscala() { const xf = this._r.customMeshXform || {}; return [xf.scaleX ?? 1, xf.scaleZ ?? 1, xf.scaleY ?? 1].map(Number); }
    _bbox() { const cm = this._r.customMesh; if (!cm || !window.ModelerMesh || !ModelerMesh.localBBox) return null; const b = ModelerMesh.localBBox(cm.vertices || []); return [Math.max(1e-4, b.maxX - b.minX), Math.max(1e-4, b.maxZ - b.minZ), Math.max(1e-4, b.maxY - b.minY)]; }
    _gravarEscala(s) {
      s = arr3(s, this._lerEscala()).map((n) => (Math.abs(n) < 1e-4 ? 1e-4 : n));
      if (this._col !== 'objects') throw new Error('scale só existe para objetos (use dimensions em paredes).');
      this._mudar((r) => {
        const xf = xformDe(r); xf.scaleX = s[0]; xf.scaleZ = s[1]; xf.scaleY = s[2];
        const bb = this._bbox(); if (bb) { r.largura = +(bb[0] * Math.abs(s[0])).toFixed(4); r.profundidade = +(bb[1] * Math.abs(s[1])).toFixed(4); r.altura = +(bb[2] * Math.abs(s[2])).toFixed(4); }
      }, { rebuild: true, prop: 'scale' });
    }
    get scale() { return vetor(() => this._lerEscala(), (a) => this._gravarEscala(a), 'Escala'); }
    set scale(v) { this._gravarEscala(v); }
    _dimsBase() {
      const r = this._r;
      if (this._col === 'walls') return [Math.hypot(r.x2 - r.x1, r.y2 - r.y1), +r.espessura || 0.12, +r.height || 2.6];
      const bb = this._bbox(); if (bb) return bb;
      const num = (v) => (typeof v === 'number' && v > 0.001 ? v : null);
      let m = null; try { const D = window.ObjDet && ObjDet.REG[r.tipo]; if (D) m = D.modelos[ObjDet.modeloDe(r)]; } catch (e) { /* ignora */ }
      const P = perfis(), pf = (P && P[r.tipo]) || {};
      return [num(r.largura) || (num(r.raio) ? r.raio * 2 : null) || (m && m.w) || pf.w || 0.5, num(r.profundidade) || (num(r.raio) ? r.raio * 2 : null) || (m && m.d) || pf.d || 0.5, num(r.altura) || (m && m.h) || pf.h || 0.5];
    }
    _lerDims() { const b = this._dimsBase(); if (this._col !== 'objects') return b; if (this._bbox()) return b.map((v, i) => v * Math.abs(this._lerEscala()[i])); return b.map((v, i) => v * Math.abs(this._lerEscala()[i])); }
    _gravarDims(d) {
      d = arr3(d, this._lerDims()).map((n) => Math.max(0.001, n));
      if (this._col === 'walls') { this._mudar((r) => { const cx = (r.x1 + r.x2) / 2, cy = (r.y1 + r.y2) / 2, L0 = Math.hypot(r.x2 - r.x1, r.y2 - r.y1) || 1, ux = (r.x2 - r.x1) / L0, uy = (r.y2 - r.y1) / L0; r.x1 = cx - ux * d[0] / 2; r.y1 = cy - uy * d[0] / 2; r.x2 = cx + ux * d[0] / 2; r.y2 = cy + uy * d[0] / 2; r.espessura = d[1]; r.height = d[2]; }, { prop: 'dimensions' }); return; }
      const bb = this._bbox();
      if (bb) { this._gravarEscala([d[0] / bb[0], d[1] / bb[1], d[2] / bb[2]]); return; }
      const s = this._lerEscala();
      this._mudar((r) => { r.largura = +(d[0] / Math.abs(s[0])).toFixed(4); r.profundidade = +(d[1] / Math.abs(s[1])).toFixed(4); r.altura = +(d[2] / Math.abs(s[2])).toFixed(4); if (r.forma == null || r.forma === 'icone') r.forma = r.forma || undefined; }, { rebuild: true, prop: 'dimensions' });
    }
    get dimensions() { return vetor(() => this._lerDims(), (a) => this._gravarDims(a), 'Dimensoes'); }
    set dimensions(v) { this._gravarDims(v); }
    /* aparência */
    get cor() { return this._col === 'walls' ? (this._r.colorRGB || null) : (this._r.cor || null); }
    set cor(v) { const c = normalizarCor(v); this._mudar((r) => { if (this._col === 'walls' || this._col === 'portas' || this._col === 'janelas') r.colorRGB = c.hex; else r.cor = c.hex; if (c.alfa !== undefined) { if (c.alfa < 1) r.opacidade = c.alfa; else delete r.opacidade; } }, { rebuild: true, prop: 'cor' }); }
    get color() { return this.cor; } set color(v) { this.cor = v; }
    get visible() { return this._r.visibility !== false; }
    set visible(v) { this._mudar((r) => { r.visibility = !!v; }, { rebuild: true, prop: 'visibility' }); }
    get hide_viewport() { return !this.visible; } set hide_viewport(v) { this.visible = !v; }
    hide_set(b) { this.visible = !b; return this._px; }
    get material() { const r = this._r, m = this._m; const d = listaMateriais(m).find((x) => x.nome === r.materialScript); return d ? materialAPI(d, m) : null; }
    set material(v) { this.setMaterial(v); }
    setMaterial(mat) {
      if (mat == null) { this._mudar((r) => { delete r.materialScript; }, { rebuild: true, prop: 'material' }); return this._px; }
      let d;
      if (typeof mat === 'string') { d = listaMateriais(this._m).find((x) => x.nome === mat); if (!d) throw new Error('Material "' + mat + '" não existe (crie com app.data.materials.new("' + mat + '")).'); }
      else if (mat && typeof mat.toJSON === 'function' && mat.node_tree) d = listaMateriais(this._m).find((x) => x.nome === mat.name) || mat.toJSON();
      else d = { nome: (mat && (mat.name || mat.nome)) || 'Material', cor: normalizarCor(mat.cor || mat.color || '#cccccc').hex, roughness: mat.roughness ?? 0.5, metalness: mat.metalness ?? 0, opacidade: mat.opacidade ?? 1 };
      this._mudar((r) => { gravarMaterialEm(r, d); }, { rebuild: true, prop: 'material' });
      return this._px;
    }
    get data() {
      const self = this;
      const alvo = { append(m) { self.setMaterial(m); }, clear() { self.setMaterial(null); }, pop() { const m = self.material; self.setMaterial(null); return m; } };
      const mats = new Proxy(alvo, {
        get(t, p) { if (p === 'length') return self._r.materialScript ? 1 : 0; if (p === '0') return self.material; if (p === Symbol.iterator) return function* () { const m = self.material; if (m) yield m; }; return t[p]; },
        set(t, p, v) { if (p === '0') { self.setMaterial(v); return true; } t[p] = v; return true; },
      });
      return { materials: mats, name: this.name };
    }
    /* propriedades genéricas (qualquer campo do painel) */
    getProperty(caminho) {
      const k = String(caminho);
      if (k === 'cor' || k === 'color') return this.cor;   /* "#rrggbb" (a lista [r, g, b] é 'cor.r'/'diffuse_color') */
      if (VETORES[k.split('.')[0]] || k.indexOf('cor.') === 0 || k === 'name' || k === 'visible') return lerValor(this._px, k);
      return String(k).split('.').reduce((a, p) => (a == null ? undefined : a[p]), this._r);
    }
    setProperty(caminho, valor) {
      if (caminho && typeof caminho === 'object') { Object.keys(caminho).forEach((k) => this.setProperty(k, caminho[k])); return this._px; }
      const k = String(caminho), base = k.split('.')[0];
      if (VETORES[base] || k === 'cor' || k === 'color' || k === 'name' || k === 'nome' || k === 'visible' || k === 'modelo') { escreverValor(this._px, k, valor); return this._px; }
      this._mudar((r) => {
        const ps = k.split('.'); let a = r;
        for (let i = 0; i < ps.length - 1; i++) { if (a[ps[i]] == null || typeof a[ps[i]] !== 'object') a[ps[i]] = {}; a = a[ps[i]]; }
        if (valor === undefined) delete a[ps[ps.length - 1]]; else a[ps[ps.length - 1]] = valor;
      }, { rebuild: !POSICAO[base], prop: k });
      return this._px;
    }
    get(caminho) { return this.getProperty(caminho); }
    set(caminho, valor) { return this.setProperty(caminho, valor); }
    props() { return Object.keys(this._r).filter((k) => k[0] !== '_'); }
    toJSON() { return clonar(this._r); }
    toString() { return this.__repr(); }
    __repr() { return '<' + (this.kind === 'objeto' ? 'Objeto' : this.kind) + ' "' + this.name + '"' + (this._r.tipo ? ' tipo=' + this._r.tipo : (this._r.customMesh ? ' malha' : '')) + '>'; }
    /* seleção */
    select_set(b) { if (b === false) selecaoScript.delete(this._r.id); else { selecaoScript.add(this._r.id); definirAtivo(this._r, 'script'); } return this._px; }
    select_get() { return selecaoScript.has(this._r.id) || (MV() && MV()._selectedObjectId === this._r.id); }
    /* eventos: click (2D e 3D), dblclick, select, change, mouseenter/mouseleave, tecla, quadro, aproximar/afastar (js/cena-api.js) */
    on(evento, fn, opc) {
      if (typeof fn !== 'function') throw new TypeError('on(evento, função): falta a função');
      if (!this._e) throw new Error('Eventos indisponíveis (js/cena-api.js não carregado).');
      const px = this._px, S = SSE(), prot = S && S.proteger ? S.proteger(fn, 'evento "' + evento + '" de ' + this.name) : fn;
      const w = function (dados) { return prot.call(px, dados, px); };
      let m = fnsUsuario.get(fn); if (!m) { m = new Map(); fnsUsuario.set(fn, m); } m.set(String(evento), w);
      this._e.on(evento, w, opc);
      return () => this.off(evento, fn);
    }
    off(evento, fn) {
      if (!this._e) return false;
      if (!fn) return this._e.off(evento);
      const m = fnsUsuario.get(fn), w = m && m.get(String(evento)); if (!w) return false;
      m.delete(String(evento)); return this._e.off(evento, w);
    }
    once(evento, fn, opc) { const self = this; const off = this.on(evento, function (d, o) { off(); return fn.call(this, d, o); }, opc); return off; }
    emit(evento, dados) { return this._e ? this._e.emitir(evento, dados) : false; }
    get eventos() { return this._e ? this._e.eventos() : {}; }
    /* animação: tween e quadros-chave */
    animate(caminho, alvo, ms, opc) { return Anim.tween(this._px, caminho, alvo, ms, opc); }
    keyframe_insert(caminho, quadro, opc) { return Anim.inserir(this._px, caminho || 'location', quadro, opc); }
    keyframe_delete(caminho, quadro) { return Anim.apagar(this._px, caminho || 'location', quadro); }
    /** para os tweens (animate) deste objeto, deixando cada propriedade onde está; devolve quantos parou */
    stop_animations() { const id = this._r.id; let n = 0; [...Anim.tweens.values()].forEach((tw) => { if (tw.chave.indexOf(id + '|') === 0) { tw.parar(); n++; } }); return n; }
    pararAnimacoes() { return this.stop_animations(); }
    /** remove TODA a animação do objeto: tweens em andamento e a ação com quadros-chave gravada no mapa */
    animation_data_clear() { this.stop_animations(); Anim.parar(this._r.id); this._mudar((r) => { delete r.animacaoScript; }, { prop: 'animacao' }); return this._px; }
    get animation() { return Anim.api(this._px); }
    get animation_data() { const a = this._r.animacaoScript; if (!a) return null; return { action: { name: this.name + 'Ação', fcurves: Object.keys(a.canais || {}).map((k) => ({ data_path: k, keyframe_points: (a.canais[k] || []).map((q) => ({ co: [q[0], q[1]] })) })) }, tocando: !!a.tocando }; }
    /* scripts e gatilhos dos Componentes (gravados com o mapa) */
    get scripts() { return this._e ? this._e.scripts() : []; }
    add_script(codigo) { const c = this._e && this._e.adicionarScript(codigo); marcarMapa(this._m); return c; }
    remove_script(id) { const ok = this._e && this._e.removerScript(id); marcarMapa(this._m); return ok; }
    /* hierarquia */
    get parent() { const p = this._r.paiId; return p ? resolverAPI(p) : null; }
    set parent(o) { const a = o ? resolverAPI(o) : null; this._mudar((r) => { if (a) r.paiId = a.id; else delete r.paiId; }, { prop: 'paiId' }); }
    get children() { const id = this._r.id; return (this._m.objects || []).filter((o) => o.paiId === id).map((o) => apiDe(o, this._m, 'objects')); }
    /* interação: partes móveis (gavetas, portas), portas do mapa, energia, disjuntores */
    partes() {
      const r = this._r, out = [], vistos = new Set(), V = V3(), eng = V && V._engine;
      if (eng && eng._odMoveis) eng._odMoveis.forEach((g) => { const mv = g.userData && g.userData.odMovel; if (mv && mv.obj && mv.obj.id === r.id && !vistos.has(mv.chave)) { vistos.add(mv.chave); out.push({ chave: mv.chave, tipo: mv.tipo, aberta: window.ObjDet ? ObjDet.poseAberta(r, mv) : !!(r.abertos || {})[mv.chave] }); } });
      Object.keys(r.abertos || {}).forEach((k) => { if (!vistos.has(k)) out.push({ chave: k, tipo: k.split(':')[0], aberta: !!r.abertos[k] }); });
      return out;
    }
    _abrirFechar(chave, quer) {
      const r = this._r, m = this._m;
      if (this._col === 'portas' || this._col === 'janelas') {
        const ab = quer == null ? !(r.aberta || +r.anguloAbertura > 0) : !!quer;
        antesDeMudar(r, this._col, m);
        [m, V3() && V3()._engine && V3()._engine.mapData, MV() && MV()._map].forEach((mm) => { const o = mm && (mm[this._col] || []).find((x) => x.id === r.id); if (o) { o.aberta = ab; o.anguloAbertura = ab ? 90 : 0; } });
        marcarMapa(m); return this._px;
      }
      const ps = this.partes();
      const alvos = chave == null ? ps : ps.filter((p) => p.chave === chave || p.tipo === chave || p.chave.indexOf(chave + ':') === 0);
      if (!alvos.length) {
        if (('aberta' in r) || ('aberto' in r)) { const k = 'aberta' in r ? 'aberta' : 'aberto'; return this.setProperty(k, quer == null ? !r[k] : !!quer); }
        throw new Error('"' + this.name + '" não tem partes móveis' + (chave ? ' "' + chave + '"' : '') + ' (as partes são listadas com o Ver em 3D aberto: obj.partes()).');
      }
      const ab = Object.assign({}, r.abertos || {}); alvos.forEach((p) => { ab[p.chave] = quer == null ? !p.aberta : !!quer; });
      antesDeMudar(r, this._col, m);
      if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(r.id, { abertos: ab }); else r.abertos = ab;
      marcarMapa(m); return this._px;
    }
    abrir(chave) { return this._abrirFechar(chave, true); }
    fechar(chave) { return this._abrirFechar(chave, false); }
    alternar(chave) { return this._abrirFechar(chave, null); }
    open(chave) { return this.abrir(chave); }
    close(chave) { return this.fechar(chave); }
    _classeEletrica() { return window.Eletrica && Eletrica.classeDe ? Eletrica.classeDe(this._r.tipo) : null; }
    get ligado() {
      const r = this._r, cl = this._classeEletrica();
      if (cl) { const e = Eletrica.eDe(r); return cl === 'tomada' ? !!e.aparelhoLigado : (e.ligado !== false && !(cl === 'quadro' && e.geralDesarmado)); }
      return 'ligado' in r ? !!r.ligado : undefined;
    }
    set ligado(v) { this._energia(!!v); }
    _energia(on) {
      const r = this._r, cl = this._classeEletrica(), E = window.Eletrica;
      if (cl) {
        antesDeMudar(r, this._col, this._m);
        if (cl === 'quadro') E.alternarGeral(r.id, on);
        else if (this.ligado !== on) { if (cl === 'interruptor') E.alternarInterruptor(r.id); else E.alternarAparelho(r.id); }
        sujar(r, 'objects', { map: this._m, rebuild: true, prop: 'eletrica' }); return this._px;
      }
      return this.setProperty('ligado', on);
    }
    ligar() { return this._energia(true); }
    desligar() { return this._energia(false); }
    alternar_energia() { return this._energia(!this.ligado); }
    get circuits() {
      const r = this._r, E = window.Eletrica; if (!E || this._classeEletrica() !== 'quadro') return [];
      const d = E.dados(this._m); return ((d && d.circuitos) || []).filter((c) => c.quadroId === r.id).map((c) => circuitoAPI(c, this._m));
    }
    get circuitos() { return this.circuits; }
    trip() {
      const r = this._r, E = window.Eletrica, cl = this._classeEletrica();
      if (cl === 'quadro') { antesDeMudar(r, this._col, this._m); E.paraTodos(r.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { ligado: false, geralDesarmado: true }); }); E.atualizar(); marcarMapa(this._m); return this._px; }
      const cid = r.eletrica && r.eletrica.circuitoId;
      if (E && cid) { const c = ((E.dados(this._m) || {}).circuitos || []).find((x) => x.id === cid); if (c) { circuitoAPI(c, this._m).trip(); return this._px; } }
      throw new Error('"' + this.name + '" não tem disjuntor (trip() vale para quadros e dispositivos ligados a um circuito).');
    }
    rearmar() { const cl = this._classeEletrica(); if (cl === 'quadro') { window.Eletrica.alternarGeral(this._r.id, true); marcarMapa(this._m); return this._px; } return this.ligar(); }
    acoes() {
      const out = [], cl = this._classeEletrica();
      if (this._col === 'portas' || this._col === 'janelas') out.push('abrir()', 'fechar()', 'alternar()');
      const ps = this.partes(); if (ps.length) out.push(...ps.map((p) => 'abrir("' + p.chave + '")'), 'fechar()', 'alternar()');
      if (cl) out.push('ligar()', 'desligar()', 'alternar_energia()');
      if (cl === 'quadro') out.push('trip()', 'rearmar()', 'circuits[i].trip()');
      { const ext = extensaoDe(this._r); if (ext) Object.keys(ext).forEach((k) => { const d = Object.getOwnPropertyDescriptor(ext, k); out.push(d && typeof d.value === 'function' ? k + '()' : k); }); }   /* [256ª] */
      return out;
    }
    /* remover / duplicar */
    remove() { return API.ops.object.delete(this._px); }
    delete() { return this.remove(); }
    duplicate(opc) { return API.ops.object.duplicate(this._px, opc); }
  }

  function circuitoAPI(c, map) {
    const E = window.Eletrica;
    return {
      get id() { return c.id; }, get name() { return c.nome; }, get nome() { return c.nome; }, get amperagem() { return c.disjuntorA; },
      get ligado() { return !!c.ligado && !c.desarmado; }, get desarmado() { return !!c.desarmado; },
      trip() { c.ligado = false; c.desarmado = true; E.atualizar(); marcarMapa(map); return this; },
      rearmar() { E.alternarCircuito(c.id, true); marcarMapa(map); return this; },
      ligar() { E.alternarCircuito(c.id, true); marcarMapa(map); return this; },
      desligar() { E.alternarCircuito(c.id, false); marcarMapa(map); return this; },
      __repr() { return '<Circuito "' + c.nome + '" ' + (c.desarmado ? 'desarmado' : c.ligado ? 'ligado' : 'desligado') + ' ' + c.disjuntorA + ' A>'; },
    };
  }

  /* ------------------------------------------------------------------ ler/escrever por caminho (animate, keyframes, setProperty) ------------------------------------------------------------------ */
  const IDX = { x: 0, y: 1, z: 2, 0: 0, 1: 1, 2: 2, r: 0, g: 1, b: 2 };
  function normCaminho(c) { c = String(c || ''); return c.replace(/^rotation(\.|$)/, 'rotation_euler$1').replace(/^color(\.|$)/, 'cor$1').replace(/^nome$/, 'name'); }
  function lerValor(api, caminho) {
    const c = normCaminho(caminho), ps = c.split('.');
    if (ps[0] === 'cor') { const rgb = corParaRGB(api.cor); return ps[1] != null ? rgb[IDX[ps[1]]] : rgb; }
    if (ps[0] === 'name') return api.name;
    if (ps[0] === 'visible') return api.visible;
    if (VETORES[ps[0]]) { const a = api[ps[0]].toArray(); return ps[1] != null ? a[IDX[ps[1]]] : a; }
    return c.split('.').reduce((a, p) => (a == null ? undefined : a[p]), api._r);
  }
  function escreverValor(api, caminho, v) {
    const c = normCaminho(caminho), ps = c.split('.');
    if (ps[0] === 'cor') { if (ps[1] != null) { const rgb = corParaRGB(api.cor); rgb[IDX[ps[1]]] = +v; api.cor = rgb; } else api.cor = v; return; }
    if (ps[0] === 'name') { api.name = v; return; }
    if (ps[0] === 'visible') { api.visible = v; return; }
    if (ps[0] === 'modelo') { api.modelo = v; return; }
    if (VETORES[ps[0]]) { if (ps[1] != null) { const a = api[ps[0]].toArray(); a[IDX[ps[1]]] = +v; api[ps[0]] = a; } else api[ps[0]] = v; return; }
    api.setProperty(c, v);
  }

  /* ------------------------------------------------------------------ animação ------------------------------------------------------------------ */
  const EASING = {
    linear: (k) => k, suave: (k) => k * k * (3 - 2 * k), entrada: (k) => k * k, saida: (k) => 1 - (1 - k) * (1 - k),
    LINEAR: (k) => k, BEZIER: (k) => k * k * (3 - 2 * k), EASE_IN: (k) => k * k * k, EASE_OUT: (k) => 1 - Math.pow(1 - k, 3), EASE_IN_OUT: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    elastico: (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
    quicar: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; },
  };
  const interp = (a, b, e) => (Array.isArray(a) ? a.map((x, i) => x + ((Array.isArray(b) ? b[i] : b) - x) * e) : a + (b - a) * e);
  const Anim = {
    tweens: new Map(),      /* chave id|caminho -> tween */
    tocando: new Map(),     /* id -> { api, t0 } */
    laco: false,
    garantir() { if (this.laco) return; this.laco = true; requestAnimationFrame((t) => this.passo(t)); },
    passo(t) {
      this.tweens.forEach((tw) => { try { tw.passo(t); } catch (e) { console.warn('[app] animação:', e); this.tweens.delete(tw.chave); } });
      this.passoAcoes(performance.now());
      if (this.tweens.size || this.tocando.size) requestAnimationFrame((t2) => this.passo(t2)); else this.laco = false;
    },
    tween(api, caminho, alvo, ms, opc) {
      opc = opc || {};
      const c = normCaminho(caminho), dur = Math.max(1, +ms || 1000);
      const ehCor = c.split('.')[0] === 'cor' && c.indexOf('.') < 0;
      let ini = lerValor(api, c);
      if (ini === undefined || ini === null) ini = 0;
      let fim = ehCor ? corParaRGB(normalizarCor(alvo).hex) : (Array.isArray(ini) ? arr3(alvo, ini) : +alvo);
      if (!Array.isArray(ini) && !Number.isFinite(+ini)) throw new Error('animate(): "' + caminho + '" não é numérico (valor atual: ' + ini + ').');
      if (!Array.isArray(ini)) ini = +ini;
      if (!Array.isArray(ini) && !Number.isFinite(fim)) throw new Error('animate(): alvo inválido para "' + caminho + '".');
      const ease = typeof opc.easing === 'function' ? opc.easing : (EASING[opc.easing] || EASING.suave);
      const rep = opc.repetir === true ? Infinity : (+opc.repetir || 0), vaiVolta = !!(opc.vaiVolta || opc.yoyo);
      const S = SSE(), aoAtualizar = opc.aoAtualizar && S ? S.proteger(opc.aoAtualizar, 'aoAtualizar') : opc.aoAtualizar, aoTerminar = (opc.aoTerminar || opc.fim) && S ? S.proteger(opc.aoTerminar || opc.fim, 'aoTerminar') : (opc.aoTerminar || opc.fim);
      const chave = api.id + '|' + c;
      const ant = this.tweens.get(chave); if (ant) ant.parar();
      let ok; const prom = new Promise((res) => { ok = res; });
      let t0 = null, volta = 0;
      const tw = {
        chave, ativo: true,
        passo: (t) => {
          if (t0 == null) t0 = t + Math.max(0, +opc.atraso || 0);
          if (t < t0) return;
          const k = Math.min(1, (t - t0) / dur), ida = !vaiVolta || volta % 2 === 0, e = ease(ida ? k : 1 - k);
          const v = interp(ini, fim, e);
          const ultimo = k >= 1 && volta + 1 >= (rep + 1) * (vaiVolta ? 2 : 1);
          if (!ultimo) silencioso++;
          try { escreverValor(api, c, v); } finally { if (!ultimo) silencioso--; }
          if (aoAtualizar) aoAtualizar(v, k);
          if (k >= 1) { volta++; if (!ultimo) { t0 = t; return; } this.tweens.delete(chave); tw.ativo = false; ok(true); if (aoTerminar) aoTerminar(api); }
        },
        parar: () => { if (!tw.ativo) return; tw.ativo = false; this.tweens.delete(chave); marcarMapa(api._m); ok(false); },
        stop() { tw.parar(); }, then: (a, b) => prom.then(a, b), promessa: prom,
      };
      this.tweens.set(chave, tw); this.garantir();
      return tw;
    },
    /* quadros-chave: obj.animacaoScript = { fps, inicio, fim, laco, tocando, interpolacao, canais: { 'location.x': [[quadro, valor], ...] } } */
    canaisDe(caminho) {
      const c = normCaminho(caminho), ps = c.split('.');
      if (VETORES[ps[0]] && ps[1] == null) return ['x', 'y', 'z'].map((k) => ps[0] + '.' + k);
      if (VETORES[ps[0]]) return [ps[0] + '.' + (['x', 'y', 'z'][IDX[ps[1]]] || ps[1])];
      return [c];
    },
    inserir(api, caminho, quadro, opc) {
      opc = opc || {};
      const f = Number.isFinite(+quadro) && quadro !== null ? +quadro : API.context.scene.frame_current;
      const canais = this.canaisDe(caminho), r = api._r;
      const vals = canais.map((cn) => { const v = lerValor(api, cn); if (cn === 'cor') return api.cor; if (typeof v !== 'number' && typeof v !== 'boolean') throw new Error('keyframe_insert(): "' + cn + '" não é numérico.'); return +v; });
      api._mudar((o) => {
        const a = o.animacaoScript = Object.assign({ fps: 24, inicio: 1, fim: null, laco: true, tocando: true, interpolacao: 'BEZIER', canais: {} }, o.animacaoScript || {});
        if (opc.fps) a.fps = +opc.fps; if (opc.laco != null) a.laco = !!opc.laco; if (opc.interpolacao) a.interpolacao = String(opc.interpolacao).toUpperCase();
        canais.forEach((cn, i) => { const L = (a.canais[cn] || []).filter((q) => Math.abs(q[0] - f) > 1e-6); L.push([f, vals[i]]); L.sort((p, q) => p[0] - q[0]); a.canais[cn] = L; });
      }, { prop: 'animacao' });
      const a = r.animacaoScript || api._r.animacaoScript;
      if (a && a.tocando !== false && this.temQuadros(a)) this.tocar(api);
      return true;
    },
    apagar(api, caminho, quadro) {
      const canais = this.canaisDe(caminho); let n = 0;
      api._mudar((o) => { const a = o.animacaoScript; if (!a) return; canais.forEach((cn) => { const L = a.canais[cn]; if (!L) return; const antes = L.length; a.canais[cn] = quadro == null ? [] : L.filter((q) => Math.abs(q[0] - quadro) > 1e-6); n += antes - a.canais[cn].length; if (!a.canais[cn].length) delete a.canais[cn]; }); }, { prop: 'animacao' });
      return n;
    },
    temQuadros(a) { return !!(a && a.canais && Object.keys(a.canais).some((k) => (a.canais[k] || []).length > 1)); },
    tocar(api, opc) { const a = api._r.animacaoScript; if (!a) return false; if (a.tocando === false) api._mudar((o) => { o.animacaoScript.tocando = true; }, { prop: 'animacao' }); this.tocando.set(api.id, { api, t0: performance.now() - (opc && opc.desdeQuadro ? (opc.desdeQuadro - (a.inicio || 1)) / (a.fps || 24) * 1000 : 0) }); this.garantir(); return true; },
    parar(id, persistir) { this.tocando.delete(id); if (persistir) { const api = resolverAPI(id); if (api && api._r.animacaoScript) api._mudar((o) => { o.animacaoScript.tocando = false; }, { prop: 'animacao' }); } },
    limites(a) { let ini = Infinity, fim = -Infinity; Object.keys(a.canais || {}).forEach((k) => (a.canais[k] || []).forEach((q) => { if (q[0] < ini) ini = q[0]; if (q[0] > fim) fim = q[0]; })); return { ini: Number.isFinite(+a.inicio) && a.inicio !== null && a.fixarInicio ? +a.inicio : ini, fim: Number.isFinite(+a.fim) && a.fim !== null ? +a.fim : fim }; },
    avaliarCanal(L, f, interpolacao) {
      if (!L || !L.length) return undefined;
      if (f <= L[0][0]) return L[0][1];
      if (f >= L[L.length - 1][0]) return L[L.length - 1][1];
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], b = L[i + 1];
        if (f >= a[0] && f <= b[0]) {
          if (typeof a[1] === 'string' || typeof b[1] === 'string') { const ca = corParaRGB(a[1]), cb = corParaRGB(b[1]), k = (f - a[0]) / ((b[0] - a[0]) || 1); return interp(ca, cb, k); }
          if (interpolacao === 'CONSTANT') return a[1];
          const k = (f - a[0]) / ((b[0] - a[0]) || 1), e = interpolacao === 'LINEAR' ? k : k * k * (3 - 2 * k);
          return a[1] + (b[1] - a[1]) * e;
        }
      }
      return L[L.length - 1][1];
    },
    aplicarQuadro(api, f) {
      const a = api._r.animacaoScript; if (!a || !a.canais) return;
      const grupos = {};
      Object.keys(a.canais).forEach((cn) => {
        const v = this.avaliarCanal(a.canais[cn], f, a.interpolacao); if (v === undefined) return;
        const ps = cn.split('.');
        if (VETORES[ps[0]] && ps[1] != null) { (grupos[ps[0]] = grupos[ps[0]] || {})[IDX[ps[1]]] = v; } else escreverValor(api, cn, v);
      });
      Object.keys(grupos).forEach((g) => { const atual = api[g].toArray(), G = grupos[g]; escreverValor(api, g, [0, 1, 2].map((i) => (G[i] !== undefined ? G[i] : atual[i]))); });
    },
    passoAcoes(agora) {
      if (!this.tocando.size) return;
      this.tocando.forEach((st, id) => {
        const r = st.api._r, a = r && r.animacaoScript;
        if (!a || a.tocando === false || !this.temQuadros(a) || (st.api._m && !(st.api._m.objects || []).includes(r))) { this.tocando.delete(id); return; }
        const L = this.limites(a), fps = +a.fps || 24, dur = Math.max(1e-6, L.fim - L.ini);
        let f = L.ini + ((agora - st.t0) / 1000) * fps;
        if (a.laco !== false) f = L.ini + ((f - L.ini) % dur + dur) % dur; else if (f > L.fim) { f = L.fim; }
        silencioso++;
        try { this.aplicarQuadro(st.api, f); } catch (e) { console.warn('[app] quadros-chave:', e); this.tocando.delete(id); } finally { silencioso--; }
        st.quadro = f;
        if (a.laco === false && f >= L.fim) this.tocando.delete(id);
      });
    },
    api(px) {
      const self = this;
      return {
        get tocando() { return self.tocando.has(px.id); }, get playing() { return self.tocando.has(px.id); },
        get quadro() { const s = self.tocando.get(px.id); return s ? s.quadro : null; },
        play(opc) { return self.tocar(px, opc); }, tocar(opc) { return self.tocar(px, opc); },
        stop() { self.parar(px.id, true); return true; }, parar() { self.parar(px.id, true); return true; },
        remove() { px.animation_data_clear(); return true; }, remover() { px.animation_data_clear(); return true; },
        get fps() { return (px._r.animacaoScript || {}).fps || 24; }, set fps(v) { px._mudar((o) => { if (o.animacaoScript) o.animacaoScript.fps = Math.max(1, +v || 24); }, { prop: 'animacao' }); },
        get loop() { return (px._r.animacaoScript || {}).laco !== false; }, set loop(v) { px._mudar((o) => { if (o.animacaoScript) o.animacaoScript.laco = !!v; }, { prop: 'animacao' }); },
        get interpolation() { return (px._r.animacaoScript || {}).interpolacao || 'BEZIER'; }, set interpolation(v) { px._mudar((o) => { if (o.animacaoScript) o.animacaoScript.interpolacao = String(v).toUpperCase(); }, { prop: 'animacao' }); },
        get frame_end() { const a = px._r.animacaoScript; return a ? self.limites(a).fim : null; }, set frame_end(v) { px._mudar((o) => { if (o.animacaoScript) o.animacaoScript.fim = v == null ? null : +v; }, { prop: 'animacao' }); },
        get frame_start() { const a = px._r.animacaoScript; return a ? self.limites(a).ini : null; },
        keyframes(caminho) { const a = px._r.animacaoScript || { canais: {} }; if (caminho) { const out = {}; self.canaisDe(caminho).forEach((cn) => { out[cn] = (a.canais[cn] || []).map((q) => q.slice()); }); return out; } return clonar(a.canais); },
        __repr() { const a = px._r.animacaoScript; return a ? '<Animação de "' + px.name + '": ' + Object.keys(a.canais || {}).length + ' canais, ' + (self.tocando.has(px.id) ? 'tocando' : 'parada') + '>' : '<sem animação>'; },
      };
    },
  };
  /* animações gravadas no mapa voltam a tocar ao abrir o mapa (2D ou 3D) */
  let ultimaVarredura = null;
  setInterval(() => {
    try {
      const m = mapaAtual(); if (!m || !Array.isArray(m.objects)) return;
      const objs = m.objects;
      if (ultimaVarredura && ultimaVarredura.m === m && ultimaVarredura.n === objs.length && Date.now() - ultimaVarredura.t < 4000) return;
      ultimaVarredura = { m, n: objs.length, t: Date.now() };
      for (let i = 0; i < objs.length; i++) { const o = objs[i]; const a = o && o.animacaoScript; if (a && a.tocando !== false && !Anim.tocando.has(o.id) && Anim.temQuadros(a)) Anim.tocar(apiDe(o, m, 'objects')); }
    } catch (e) { /* ignora */ }
  }, 1000);

  /* ------------------------------------------------------------------ coleções ------------------------------------------------------------------ */
  class ColecaoAPI {
    constructor(col, rotulo) { this._col = col; this._rot = rotulo; }
    _lista() { const m = mapaAtual(); return m ? (m[this._col] || []).filter(ehEntidade) : []; }
    get length() { return this._lista().length; }
    get(chave, padrao) {
      const m = mapaAtual(); if (!m || chave == null) return padrao === undefined ? null : padrao;
      if (typeof chave === 'object' && chave.id != null) chave = chave.id;
      const a = this._lista().find((x) => String(x.id) === String(chave) || x.nome === chave || x.name === chave);
      if (a) return apiDe(a, m, this._col);
      if (this._col === 'objects' && window.Cena) { const e = Cena.objeto(chave); if (e && e.ref) return apiDe(e.ref, m); }   /* bpy.data.objects inclui tudo (paredes, portas...) */
      return padrao === undefined ? null : padrao;
    }
    toArray() { const m = mapaAtual(); return this._lista().map((x) => apiDe(x, m, this._col)); }
    values() { return this.toArray(); }
    keys() { return this._lista().map((x) => x.nome || x.name || String(x.id)); }
    items() { return this.toArray().map((o) => [o.name || String(o.id), o]); }
    [Symbol.iterator]() { return this.toArray()[Symbol.iterator](); }
    forEach(fn) { this.toArray().forEach(fn); }
    map(fn) { return this.toArray().map(fn); }
    filter(fn) { return this.toArray().filter(fn); }
    find(fn) { return this.toArray().find(fn) || null; }
    some(fn) { return this.toArray().some(fn); }
    por_tipo(tipo) { return this.filter((o) => o.tipo === tipo); }
    porTipo(tipo) { return this.por_tipo(tipo); }
    new(nome, tipo, opc) {
      opc = Object.assign({}, opc || {}, { name: nome });
      if (this._col === 'walls') return API.ops.wall.add(opc);
      if (this._col === 'portas') return API.ops.door.add(opc);
      if (this._col === 'janelas') return API.ops.window.add(opc);
      if (tipo && typeof tipo === 'object' && (tipo._ehObjetoAPI || tipo.id != null)) return API.ops.object.duplicate(tipo, opc);
      const t = tipo || 'cubo';
      if (PRIMITIVAS[t]) return PRIMITIVAS[t].criar(opc);
      return API.ops.object.add(t, opc);
    }
    remove(obj) { return API.ops.object.delete(obj); }
    __repr() { return '<Coleção ' + this._rot + ': ' + this.length + ' itens>'; }
    toString() { return this.__repr(); }
  }
  function colecao(col, rotulo) {
    const c = new ColecaoAPI(col, rotulo);
    return new Proxy(c, {
      get(t, p) {
        if (typeof p === 'symbol' || p in t) { const v = Reflect.get(t, p); return typeof v === 'function' ? v.bind(t) : v; }
        if (p === 'then') return undefined;
        if (/^\d+$/.test(p) && !t.get(p)) return t.toArray()[+p] || undefined;
        return t.get(p) || undefined;
      },
      has(t, p) { return p in t || !!t.get(p); },
    });
  }

  /* ------------------------------------------------------------------ operadores (ops) ------------------------------------------------------------------ */
  function mapear(o, tabela) { const p = {}; Object.keys(tabela).forEach((k) => { if (o[k] != null) tabela[k].forEach((alvo) => { p[alvo] = +o[k]; }); }); return p; }
  const RESERVADAS = new Set(['location', 'rotation', 'rotation_euler', 'scale', 'dimensions', 'name', 'nome', 'cor', 'color', 'modelo', 'props', 'piso', 'material', 'size', 'radius', 'depth', 'vertices', 'segments', 'ring_count', 'subdivisions', 'radius1', 'radius2', 'major_radius', 'minor_radius', 'major_segments', 'minor_segments', 'x_subdivisions', 'y_subdivisions', 'calc_uvs', 'enter_editmode', 'align', 'selecionar']);
  function aplicarComuns(px, o, padraoNome) {
    if (o.rotation || o.rotation_euler) px.rotation_euler = o.rotation || o.rotation_euler;
    if (o.scale != null) px.scale = o.scale;
    if (o.dimensions != null) px.dimensions = o.dimensions;
    if (o.cor || o.color) px.cor = o.cor || o.color;
    if (o.material) px.setMaterial(o.material);
    void padraoNome;
  }
  function criarPrimitiva(chave, rotulo, o, tabela) {
    o = o || {};
    const P = window.PRIMITIVE_CATALOG; const entry = P && P.mesh && P.mesh.find((e) => e.key === chave);
    if (!entry) throw new Error('Primitiva "' + chave + '" indisponível (o Modelador não carregou).');
    if (!window.Mapping) throw new Error('Mapping não carregado.');
    const map = exigirMapa();
    const params = Object.assign({}, entry.defaultParams);
    Object.keys(o).forEach((k) => { if (k in entry.defaultParams) params[k] = +o[k]; });
    Object.assign(params, mapear(o, tabela));
    const malha = entry.gerar(params);
    const loc = arr3(o.location, [0, 0, 0]);
    const nome = o.name || o.nome ? nomeUnico(map, 'objects', o.name || o.nome) : (Mapping._nextObjectName ? Mapping._nextObjectName(map, rotulo) : nomeUnico(map, 'objects', rotulo));
    const novo = Mapping.addObject(map, loc[0], -loc[1], null, { layerId: camadaNovos(map), nome });
    const cm = { vertices: malha.vertices.map((v) => v.slice()), edges: (malha.edges || []).map((e) => e.slice()), faces: malha.faces.map((f) => f.slice()) };
    const bb = window.ModelerMesh && ModelerMesh.localBBox ? ModelerMesh.localBBox(cm.vertices) : { minX: -0.5, maxX: 0.5, minY: -0.5, maxY: 0.5, minZ: -0.5, maxZ: 0.5 };
    Object.assign(novo, {
      customMesh: cm, customMeshXform: { rotX: 0, rotY: 0, rotZ: 0, scaleX: 1, scaleY: 1, scaleZ: 1 }, forma: 'retangulo',
      largura: Math.max(0.05, bb.maxX - bb.minX), profundidade: Math.max(0.05, bb.maxZ - bb.minZ), altura: Math.max(0.05, bb.maxY - bb.minY),
      cor: novo.cor || '#8a92a3', primitivaScript: chave,
    });
    const H = alturaPiso(map); novo.elevacao = +(loc[2] - (+novo.piso || 0) * H).toFixed(6);
    if (bb.maxY - bb.minY < 0.005 && Math.abs(novo.elevacao) < 0.005) novo.elevacao = 0.01;   /* plano/círculo/grade: 1 cm acima do chão (sem z-fighting), como o "Criar" do 3D */
    registrarCriado(novo, 'objects', map);
    sujar(novo, 'objects', { map, novo: true, prop: 'criado' });
    const px = apiDe(novo, map, 'objects');
    aplicarComuns(px, o);
    definirAtivo(novo, 'script'); selecaoScript.clear(); selecaoScript.add(novo.id);
    return px;
  }
  const PRIMITIVAS = {
    cubo: { criar: (o) => criarPrimitiva('cubo', 'Cubo', o, { size: ['tamanho'] }) },
    esferaUV: { criar: (o) => criarPrimitiva('esferaUV', 'Esfera', o, { radius: ['raio'], segments: ['segmentos'], ring_count: ['aneis'] }) },
    icoesfera: { criar: (o) => criarPrimitiva('icoesfera', 'Icoesfera', o, { radius: ['raio'], subdivisions: ['subdivisoes'] }) },
    cilindro: { criar: (o) => criarPrimitiva('cilindro', 'Cilindro', o, { radius: ['raio'], depth: ['profundidade'], vertices: ['vertices'] }) },
    cone: { criar: (o) => criarPrimitiva('cone', 'Cone', o, { radius1: ['raio1'], radius2: ['raio2'], depth: ['profundidade'], vertices: ['vertices'] }) },
    plano: { criar: (o) => criarPrimitiva('plano', 'Plano', o, { size: ['largura', 'profundidade'] }) },
    circulo: { criar: (o) => criarPrimitiva('circulo', 'Círculo', o, { radius: ['raio'], vertices: ['vertices'] }) },
    torus: { criar: (o) => criarPrimitiva('torus', 'Toro', o, { major_radius: ['raioMaior'], minor_radius: ['raioMenor'], major_segments: ['segMaior'], minor_segments: ['segMenor'] }) },
    grade: { criar: (o) => criarPrimitiva('grade', 'Grade', o, { size: ['tamanho'], x_subdivisions: ['subdivX'], y_subdivisions: ['subdivY'] }) },
  };
  PRIMITIVAS.cube = PRIMITIVAS.cubo; PRIMITIVAS.sphere = PRIMITIVAS.esfera = PRIMITIVAS.uv_sphere = PRIMITIVAS.esferaUV; PRIMITIVAS.ico_sphere = PRIMITIVAS.icoesfera;
  PRIMITIVAS.cylinder = PRIMITIVAS.cilindro; PRIMITIVAS.plane = PRIMITIVAS.plano; PRIMITIVAS.circle = PRIMITIVAS.circulo; PRIMITIVAS.grid = PRIMITIVAS.grade; PRIMITIVAS.toro = PRIMITIVAS.torus;

  function tiposCatalogo() {
    const s = new Set(), P = perfis();
    if (P) Object.keys(P).forEach((k) => s.add(k));
    if (window.ObjDet && ObjDet.REG) Object.keys(ObjDet.REG).forEach((k) => s.add(k));
    if (window.ObjectTypes && ObjectTypes._defs) Object.keys(ObjectTypes._defs).forEach((k) => s.add(k));
    return [...s].sort();
  }
  function validarTipo(tipo) {
    const lista = tiposCatalogo();
    if (lista.indexOf(tipo) >= 0) return;
    const q = String(tipo).toLowerCase(), parecidos = lista.filter((t) => t.toLowerCase().indexOf(q) >= 0 || q.indexOf(t.toLowerCase()) >= 0).slice(0, 10);
    throw new Error('Tipo de objeto desconhecido: "' + tipo + '".' + (parecidos.length ? ' Parecidos: ' + parecidos.join(', ') + '.' : '') + ' Veja app.ops.object.tipos().');
  }
  function alvosDe(alvo) {
    if (alvo == null) return API.context.selected_objects;
    if (Array.isArray(alvo) || (alvo && typeof alvo[Symbol.iterator] === 'function' && typeof alvo !== 'string' && !alvo._ehObjetoAPI)) return [...alvo].map(resolverAPI).filter(Boolean);
    const a = resolverAPI(alvo); if (!a) throw new Error('Objeto não encontrado: ' + (typeof alvo === 'string' ? '"' + alvo + '"' : String(alvo)));
    return [a];
  }

  const ops = {
    mesh: {
      primitive_cube_add: (o) => PRIMITIVAS.cubo.criar(o), primitive_uv_sphere_add: (o) => PRIMITIVAS.esferaUV.criar(o), primitive_ico_sphere_add: (o) => PRIMITIVAS.icoesfera.criar(o),
      primitive_cylinder_add: (o) => PRIMITIVAS.cilindro.criar(o), primitive_cone_add: (o) => PRIMITIVAS.cone.criar(o), primitive_plane_add: (o) => PRIMITIVAS.plano.criar(o),
      primitive_circle_add: (o) => PRIMITIVAS.circulo.criar(o), primitive_torus_add: (o) => PRIMITIVAS.torus.criar(o), primitive_grid_add: (o) => PRIMITIVAS.grade.criar(o),
    },
    object: {
      /** Qualquer tipo do catálogo (ObjDet, perfis 3D, tipos de infraestrutura): app.ops.object.add('mesa', { modelo, location, rotation, scale, dimensions, cor, name, ...campos }) */
      add(tipo, o) {
        o = o || {};
        if (tipo && typeof tipo === 'object') { o = tipo; tipo = o.tipo || o.type; }
        if (!tipo) throw new Error('app.ops.object.add(tipo, {...}): falta o tipo (veja app.ops.object.tipos()).');
        if (PRIMITIVAS[tipo] && !tiposCatalogo().includes(tipo)) return PRIMITIVAS[tipo].criar(o);
        validarTipo(tipo);
        const D = window.ObjDet && ObjDet.REG[tipo];
        if (o.modelo && D && !D.modelos[o.modelo]) throw new Error('Modelo "' + o.modelo + '" não existe para "' + tipo + '". Modelos: ' + Object.keys(D.modelos).join(', '));
        const map = exigirMapa(), loc = arr3(o.location, [0, 0, 0]);
        const extra = Object.assign({}, o.props || {}, { layerId: camadaNovos(map), angulo: 0 });
        Object.keys(o).forEach((k) => { if (!RESERVADAS.has(k) && k !== 'tipo' && k !== 'type') extra[k] = o[k]; });
        if (o.modelo) extra.modelo = o.modelo;
        if (o.piso != null) extra.piso = +o.piso;
        if (o.name || o.nome) extra.nome = nomeUnico(map, 'objects', o.name || o.nome);
        const novo = Mapping.addObject(map, loc[0], -loc[1], tipo, extra);
        /* z só quando foi dado: [x, y] mantém a altura de instalação do catálogo (câmera, sensor, quadro…) */
        const temZ = o.location != null && (Array.isArray(o.location) ? o.location.length > 2 : (typeof o.location === 'object' && o.location.z != null) || typeof o.location === 'number');
        const H = alturaPiso(map); if (temZ) novo.elevacao = +(loc[2] - (+novo.piso || 0) * H).toFixed(6);
        registrarCriado(novo, 'objects', map);
        sujar(novo, 'objects', { map, novo: true, prop: 'criado' });
        const px = apiDe(novo, map, 'objects');
        aplicarComuns(px, o);
        definirAtivo(novo, 'script'); selecaoScript.clear(); selecaoScript.add(novo.id);
        return px;
      },
      /** Remove (sem argumento: os selecionados — como o bpy.ops.object.delete()). Devolve quantos saíram. Desfaz com Ctrl+Z. */
      delete(alvo) {
        const lista = alvosDe(alvo); let n = 0;
        lista.forEach((a) => {
          const r = a._r, col = a._col, map = a._m; if (!map || !map[col]) return;
          const idx = map[col].indexOf(r); if (idx < 0) return;
          try { if (a._e) a._e.off(); } catch (e) { /* ignora */ }
          Anim.tocando.delete(r.id); [...Anim.tweens.keys()].forEach((k) => { if (k.indexOf(r.id + '|') === 0) Anim.tweens.delete(k); });
          if (col === 'objects' && Mapping.removeObject) Mapping.removeObject(map, r.id);
          else if (col === 'walls' && Mapping.removeWall) Mapping.removeWall(map, r.id);
          else map[col].splice(idx, 1);
          registrarRemovido(r, col, map, idx);
          selecaoScript.delete(r.id); if (ativo && ativo.id === r.id) ativo = null;
          sujar(r, col, { map, removido: true, prop: 'removido' }); n++;
        });
        return n;
      },
      /** Duplica ao lado (deslocado pela largura + 10 cm, para não sobrepor) — ou em { location } / { offset: [dx, dy, dz] }. */
      duplicate(alvo, o) {
        o = o || {};
        const a = resolverAPI(alvo || API.context.active_object); if (!a) throw new Error('duplicate(): nada para duplicar.');
        const r = a._r, map = a._m, col = a._col, copia = clonar(r);
        const pref = { objects: 'obj', walls: 'wall', portas: 'porta', janelas: 'janela', textos: 'txt' }[col] || 'id';
        copia.id = window.Utils && Utils.uid ? Utils.uid(pref) : pref + '_' + Math.random().toString(36).slice(2, 10);
        copia.nome = nomeUnico(map, col, o.name || o.nome || r.nome || r.name || 'Objeto');
        delete copia.criadoEm; if (window.DB && DB.nowISO) copia.criadoEm = DB.nowISO();
        map[col].push(copia);
        registrarCriado(copia, col, map);
        sujar(copia, col, { map, novo: true, prop: 'criado' });
        const px = apiDe(copia, map, col);
        if (o.location) px.location = o.location;
        else { const d = o.offset ? arr3(o.offset) : [a.dimensions.x + 0.1, 0, 0]; const l = a.location.toArray(); px.location = [l[0] + d[0], l[1] + d[1], l[2] + d[2]]; }
        aplicarComuns(px, o);
        definirAtivo(copia, 'script');
        return px;
      },
      /** select_all({ action: 'SELECT' | 'DESELECT' | 'TOGGLE' }) — seleção dos scripts (usada por delete() sem argumento). */
      select_all(o) {
        const acao = String((o && o.action) || o || 'SELECT').toUpperCase(), m = mapaAtual(); if (!m) return 0;
        if (acao === 'DESELECT') { selecaoScript.clear(); return 0; }
        const ids = (m.objects || []).filter(ehEntidade).map((x) => x.id);
        if (acao === 'TOGGLE' && selecaoScript.size) { selecaoScript.clear(); return 0; }
        ids.forEach((id) => selecaoScript.add(id)); return ids.length;
      },
      tipos(filtro) { const l = tiposCatalogo(); if (!filtro) return l; const q = String(filtro).toLowerCase(); return l.filter((t) => t.toLowerCase().indexOf(q) >= 0); },
      modelos(tipo) { const D = window.ObjDet && ObjDet.REG[tipo]; return D ? Object.keys(D.modelos).map((k) => ({ id: k, rotulo: D.modelos[k].rotulo || k, padrao: D.padrao === k })) : []; },
    },
    wall: {
      /** app.ops.wall.add({ de: [x, y], para: [x, y], altura: 2.6, espessura: 0.12, piso: 0, name }) — coordenadas do Blender (y para cima). */
      add(o) {
        o = o || {}; const map = exigirMapa();
        const de = arr3(o.de || o.inicio || o.start, [0, 0, 0]), para = arr3(o.para || o.fim || o.end, [de[0] + 1, de[1], 0]);
        const extra = { layerId: camadaNovos(map) };
        if (o.altura != null || o.height != null) extra.height = +(o.altura ?? o.height);
        if (o.espessura != null || o.thickness != null) extra.espessura = +(o.espessura ?? o.thickness);
        if (o.piso != null) extra.piso = +o.piso;
        if (o.name || o.nome) extra.nome = nomeUnico(map, 'walls', o.name || o.nome);
        if (o.cor || o.color) extra.colorRGB = normalizarCor(o.cor || o.color).hex;
        const w = Mapping.addWall(map, de[0], -de[1], para[0], -para[1], extra);
        registrarCriado(w, 'walls', map); sujar(w, 'walls', { map, novo: true, prop: 'criado' });
        return apiDe(w, map, 'walls');
      },
    },
    door: { add: (o) => abertura('portas', o) },
    window: { add: (o) => abertura('janelas', o) },
    text: {
      add(o) {
        o = o || {}; const map = exigirMapa(), loc = arr3(o.location, [0, 0, 0]);
        const t = Mapping.addText(map, loc[0], -loc[1], String(o.texto ?? o.text ?? 'Texto'), { layerId: camadaNovos(map) });
        registrarCriado(t, 'textos', map); sujar(t, 'textos', { map, novo: true });
        return apiDe(t, map, 'textos');
      },
    },
  };
  ops.porta = ops.door; ops.janela = ops.window; ops.parede = ops.wall; ops.texto = ops.text;
  function abertura(col, o) {
    o = o || {}; const map = exigirMapa();
    let parede = o.parede || o.wall ? resolverAPI(o.parede || o.wall) : null;
    let pos = o.posicao != null ? +o.posicao : null;
    const loc = o.location ? arr3(o.location) : null;
    if (!parede && loc) {   /* parede mais perto do ponto (até 1 m) */
      let melhor = null;
      (map.walls || []).forEach((w) => { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((loc[0] - w.x1) * dx + (-loc[1] - w.y1) * dy) / L2)), px = w.x1 + dx * t, py = w.y1 + dy * t, d = Math.hypot(loc[0] - px, -loc[1] - py); if (d < 1 && (!melhor || d < melhor.d)) melhor = { w, d, s: t * Math.sqrt(L2) }; });
      if (melhor) { parede = apiDe(melhor.w, map, 'walls'); if (pos == null) pos = melhor.s; }
    }
    const extra = { layerId: camadaNovos(map) };
    ['largura', 'altura', 'alturaPeitoril', 'tipo', 'abertura', 'modelo'].forEach((k) => { if (o[k] != null) extra[k] = o[k]; });
    if (o.name || o.nome) extra.nome = nomeUnico(map, col, o.name || o.nome);
    if (parede) { const w = parede._r; extra.parentWallId = w.id; extra.posAoLongoDaParede = pos != null ? pos : Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / 2; extra.piso = w.piso || 0; }
    const x = loc ? loc[0] : 0, y = loc ? -loc[1] : 0;
    const el = col === 'portas' ? Mapping.addDoor(map, x, y, extra) : Mapping.addWindow(map, x, y, extra);
    registrarCriado(el, col, map); sujar(el, col, { map, novo: true, prop: 'criado' });
    return apiDe(el, map, col);
  }

  /* ------------------------------------------------------------------ contexto ------------------------------------------------------------------ */
  let quadroAtual = 1;
  const camera = {
    get _c() { const V = V3(); return v3dVivo() ? V._camera : null; },
    get location() { const c = this._c; return vetor(() => (c ? [c.x, -c.z, c.y] : [0, 0, 0]), (a) => { if (c) { c.x = a[0]; c.z = -a[1]; c.y = a[2]; } }, 'Camera'); },
    set location(v) { const c = this._c; if (!c) throw new Error('A câmera só existe com o Ver em 3D aberto.'); const a = arr3(v, [c.x, -c.z, c.y]); c.x = a[0]; c.z = -a[1]; c.y = a[2]; },
    get yaw() { const c = this._c; return c ? c.yaw : null; }, set yaw(v) { const c = this._c; if (c) c.yaw = +v; },
    get pitch() { const c = this._c; return c ? c.pitch : null; }, set pitch(v) { const c = this._c; if (c) c.pitch = +v; },
    /** aponta a câmera do Ver em 3D para um ponto [x, y, z] (coordenadas do Blender) */
    olhar_para(p) { const c = this._c; if (!c) throw new Error('A câmera só existe com o Ver em 3D aberto.'); const a = arr3(p && p._ehObjetoAPI ? p.location.toArray() : p); const dx = a[0] - c.x, dz = -a[1] - c.z, dy = a[2] - c.y; c.yaw = Math.atan2(-dx, dz); c.pitch = -Math.atan2(dy, Math.hypot(dx, dz)); return this; },
    look_at(p) { return this.olhar_para(p); },
    __repr() { const c = this._c; return c ? '<Câmera [' + [c.x, -c.z, c.y].map((n) => +n.toFixed(2)).join(', ') + '] yaw=' + (+c.yaw).toFixed(3) + ' pitch=' + (+c.pitch).toFixed(3) + '>' : '<Câmera (Ver em 3D fechado)>'; },
  };
  const context = {
    get active_object() { pollSel2D(); if (!ativo) return null; const m = mapaAtual(); if (!m) return null; const e = window.Cena ? Cena.objeto(ativo.id) : null; return e && e.ref ? apiDe(e.ref, m) : null; },
    set active_object(o) { const a = resolverAPI(o); definirAtivo(a ? a._r : null, 'script'); },
    get object() { return this.active_object; },
    get selected_objects() {
      pollSel2D(); const m = mapaAtual(); if (!m) return [];
      const ids = new Set(selecaoScript), M = MV();
      if (M && M._map && M._map.id === m.id) { if (M._selectedObjectId != null) ids.add(M._selectedObjectId); if (M._toolSelection) M._toolSelection.forEach((k) => { const s = String(k); if (s.indexOf('object:') === 0) ids.add(s.slice(7)); }); }
      return (m.objects || []).filter((o) => ids.has(o.id) || ids.has(String(o.id))).map((o) => apiDe(o, m, 'objects'));
    },
    get view_layer() { const self = this; return { objects: { get active() { return self.active_object; }, set active(o) { self.active_object = o; } } }; },
    get scene() {
      const m = mapaAtual();
      return {
        get name() { return m ? (m.nome || m.name || m.id) : null; }, get id() { return m ? m.id : null; },
        get objects() { return API.data.objects; }, get alturaPiso() { return alturaPiso(m); },
        get frame_current() { return quadroAtual; }, set frame_current(v) { quadroAtual = +v || 1; },
        get frame_start() { return 1; }, get fps() { return 24; },
        frame_set(f) { quadroAtual = +f || 1; if (!m) return; silencioso++; try { (m.objects || []).forEach((o) => { if (o.animacaoScript && Anim.temQuadros(o.animacaoScript)) Anim.aplicarQuadro(apiDe(o, m, 'objects'), quadroAtual); }); } finally { silencioso--; } marcarMapa(m); },
        __repr() { return '<Cena "' + (m ? (m.nome || m.id) : '—') + '">'; },
      };
    },
    get map() { return mapaAtual(); },
    get mode() { return v3dVivo() ? '3D' : (MV() && MV()._map ? '2D' : null); },
    get camera() { return camera; },
  };

  /* ------------------------------------------------------------------ interface (app.ui) ------------------------------------------------------------------ */
  const ehIdSimples = (s) => /^[A-Za-z][\w-]*$/.test(s);
  function elDe(chave) {
    if (chave == null) return null;
    if (typeof Element !== 'undefined' && chave instanceof Element) return chave;
    const k = String(chave);
    let el = ehIdSimples(k) ? document.getElementById(k) : (k[0] === '#' && ehIdSimples(k.slice(1)) ? document.getElementById(k.slice(1)) : null);
    if (!el) { try { el = document.querySelector(k); } catch (e) { el = null; } }
    return el;
  }
  function botaoAPI(el, chave) {
    const disparar = (tipo) => el.dispatchEvent(new Event(tipo, { bubbles: true }));
    return {
      get el() { return el; }, get chave() { return chave; }, get id() { return el.id || null; },
      get text() { return (el.textContent || '').trim(); }, get texto() { return this.text; },
      get title() { return el.getAttribute('title') || el.getAttribute('data-titulo-orig') || ''; },
      get caminho() { return window.TituloScript ? TituloScript.scriptPara(el) : null; },
      click() { el.click(); return this; }, clicar() { return this.click(); },
      get value() { return el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value; },
      set value(v) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!v; else el.value = v; disparar('input'); disparar('change'); },
      get valor() { return this.value; }, set valor(v) { this.value = v; },
      get checked() { return !!el.checked; }, set checked(v) { el.checked = !!v; disparar('input'); disparar('change'); },
      get disabled() { return !!el.disabled; }, get visible() { return !!(el.offsetParent || el.getClientRects().length); },
      focus() { el.focus(); return this; },
      __repr() { return '<Botão ' + JSON.stringify(chave) + ' "' + ((el.textContent || '').trim().slice(0, 40) || el.getAttribute('title') || el.tagName) + '">'; },
    };
  }
  function listaIds() {
    const out = [];
    document.querySelectorAll('[id]').forEach((e) => { if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(e.tagName) || e.hasAttribute('title') || e.hasAttribute('data-titulo-orig')) out.push(e.id); });
    return out;
  }
  const buttons = new Proxy({}, {
    get(t, p) {
      if (typeof p !== 'string') return undefined;
      if (p === 'then' || p === 'toJSON') return undefined;
      if (p === '__repr') return () => '<app.ui.buttons: ' + listaIds().length + ' elementos com id>';
      const el = elDe(p); return el ? botaoAPI(el, p) : undefined;
    },
    has(t, p) { return typeof p === 'string' && !!elDe(p); },
    ownKeys() { return listaIds(); },
    getOwnPropertyDescriptor(t, p) { const el = elDe(p); return el ? { enumerable: true, configurable: true, value: botaoAPI(el, p) } : undefined; },
  });
  const RE_CAMINHO = /^app(\.[A-Za-z_$][\w$]*|\[\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\d+)\s*\])*$/;
  const ui = {
    buttons,
    get botoes() { return buttons; },
    el(chave) { return elDe(chave); },
    botao(chave) { const el = elDe(chave); return el ? botaoAPI(el, chave) : null; },
    /** primeiro elemento cujo title, texto ou aria-label contém o texto (prefere os visíveis) */
    find(texto) {
      const q = String(texto).toLowerCase(); let achado = null;
      for (const e of document.querySelectorAll('button,[title],[data-titulo-orig],a,input,select,label')) {
        const s = ((e.getAttribute('title') || e.getAttribute('data-titulo-orig') || '') + ' ' + (e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '')).toLowerCase();
        if (s.indexOf(q) >= 0) { const vis = !!(e.offsetParent || e.getClientRects().length); if (vis) return botaoAPI(e, e.id || texto); if (!achado) achado = e; }
      }
      return achado ? botaoAPI(achado, achado.id || texto) : null;
    },
    list(filtro) { const q = filtro ? String(filtro).toLowerCase() : ''; return listaIds().map((id) => { const e = document.getElementById(id); return { chave: id, title: (e && (e.getAttribute('title') || e.getAttribute('data-titulo-orig'))) || '', texto: e ? (e.textContent || '').trim().slice(0, 60) : '' }; }).filter((x) => !q || (x.chave + ' ' + x.title + ' ' + x.texto).toLowerCase().indexOf(q) >= 0); },
    /** caminho de script de um elemento — o MESMO texto mostrado no title */
    caminho(el) { const e = elDe(el); return e && window.TituloScript ? TituloScript.scriptPara(e) : null; },
    /** avalia um caminho mostrado no title: app.ui.get('app.data.objects["Mesa 1"].largura') */
    get(caminho) {
      const s = String(caminho).trim().replace(/\s*=.*$/, '').replace(/\.(click|clicar)\(\)$/, '');
      if (!RE_CAMINHO.test(s)) throw new Error('Caminho inválido: ' + caminho + ' (esperado app.ui.buttons["..."] ou app.data.objects["..."].campo).');
      return new Function('app', '"use strict"; return (' + s + ');')(API);
    },
    toast(msg, opc) { try { if (window.Utils && Utils.toast) Utils.toast(String(msg), opc || {}); } catch (e) { /* ignora */ } },
    /** abre/fecha a janela "Console de scripts" (js/console-scripts.js); { abrir: true } só abre; { codigo } já põe um texto no editor */
    console(opc) { const C = window.ConsoleScripts; if (!C) return false; if (opc && opc.codigo != null) C.definirCodigo(String(opc.codigo)); return opc && (opc.abrir || opc.codigo != null) ? C.abrir() : C.alternar(); },
  };

  /* ------------------------------------------------------------------ mapas e scripts gravados ------------------------------------------------------------------ */
  const maps = {
    get current() { const m = mapaAtual(); return m ? { id: m.id, nome: m.nome || m.name || m.id } : null; },
    async list() { if (!window.DB || !DB.getAllMaps) return []; const l = await DB.getAllMaps(); return (l || []).map((m) => ({ id: m.id, nome: m.nome || m.name || m.id, objetos: (m.objects || []).length })); },
    /** abre um mapa por nome ou id; { modo: '3D' } abre direto no Ver em 3D */
    async open(nomeOuId, opc) {
      const l = await DB.getAllMaps(); const m = (l || []).find((x) => x.id === nomeOuId || x.nome === nomeOuId || x.name === nomeOuId);
      if (!m) throw new Error('Mapa não encontrado: ' + nomeOuId);
      await DB.setCurrentMap(m.id);
      if (opc && String(opc.modo || opc.mode).toUpperCase() === '3D' && window.App && App.openView3D) await App.openView3D(m.id);
      else if (window.App && App.navigate) await App.navigate('mapa');
      return { id: m.id, nome: m.nome || m.id };
    },
    __repr() { const c = maps.current; return '<Mapas — atual: ' + (c ? '"' + c.nome + '"' : 'nenhum') + ' (use await app.data.maps.list())>'; },
  };
  const materials = {
    new(nome, opc) {
      const map = exigirMapa(); if (nome && typeof nome === 'object') { opc = nome; nome = opc.name || opc.nome; }
      const lista = listaMateriais(map); let n = String(nome || 'Material'); if (lista.some((x) => x.nome === n)) { const base = n.replace(/\.\d{3}$/, ''); let i = 1; while (lista.some((x) => x.nome === base + '.' + String(i).padStart(3, '0'))) i++; n = base + '.' + String(i).padStart(3, '0'); }
      const d = { nome: n, cor: '#cccccc', metalness: 0, roughness: 0.5, opacidade: 1 };
      lista.push(d); marcarMapa(map);
      const m = materialAPI(d, map);
      if (opc) ['cor', 'color', 'metalness', 'metallic', 'roughness', 'opacidade', 'alpha'].forEach((k) => { if (opc[k] != null) m[k] = opc[k]; });
      return m;
    },
    get(nome) { const map = mapaAtual(); const d = listaMateriais(map).find((x) => x.nome === nome); return d ? materialAPI(d, map) : null; },
    remove(m) { const map = exigirMapa(), nome = typeof m === 'string' ? m : m && m.name, L = listaMateriais(map), i = L.findIndex((x) => x.nome === nome); if (i < 0) return false; L.splice(i, 1); (map.objects || []).forEach((o) => { if (o.materialScript === nome) delete o.materialScript; }); marcarMapa(map); return true; },
    get length() { return listaMateriais(mapaAtual()).length; },
    toArray() { const map = mapaAtual(); return listaMateriais(map).map((d) => materialAPI(d, map)); },
    [Symbol.iterator]() { return this.toArray()[Symbol.iterator](); },
    keys() { return listaMateriais(mapaAtual()).map((d) => d.nome); },
    __repr() { return '<Materiais: ' + this.length + '>'; },
  };
  const materialsPx = new Proxy(materials, { get(t, p) { if (typeof p === 'symbol' || p in t) { const v = Reflect.get(t, p); return typeof v === 'function' ? v.bind(t) : v; } if (p === 'then') return undefined; return t.get(p) || undefined; } });
  const scripts = {
    _lista(map) { if (!map) return []; if (!Array.isArray(map.scriptsApp)) map.scriptsApp = []; return map.scriptsApp; },
    list() { return this._lista(mapaAtual()).map((s) => ({ nome: s.nome, linhas: String(s.codigo || '').split('\n').length, atualizadoEm: s.atualizadoEm })); },
    get(nome) { const s = this._lista(mapaAtual()).find((x) => x.nome === nome); return s ? s.codigo : null; },
    salvar(nome, codigo) { const map = exigirMapa(), L = this._lista(map); nome = String(nome || '').trim(); if (!nome) throw new Error('Dê um nome ao script.'); const s = L.find((x) => x.nome === nome); const agora = new Date().toISOString(); if (s) { s.codigo = String(codigo); s.atualizadoEm = agora; } else L.push({ nome, codigo: String(codigo), atualizadoEm: agora }); marcarMapa(map); return true; },
    remover(nome) { const map = exigirMapa(), L = this._lista(map), i = L.findIndex((x) => x.nome === nome); if (i < 0) return false; L.splice(i, 1); marcarMapa(map); return true; },
    executar(nome, opc) { const c = this.get(nome); if (c == null) throw new Error('Script não encontrado no mapa: ' + nome); return API.run(c, Object.assign({ nome }, opc || {})); },
  };

  /* ------------------------------------------------------------------ API pública ------------------------------------------------------------------ */
  const API = {
    data: {
      objects: colecao('objects', 'objetos'),
      walls: colecao('walls', 'paredes'),
      portas: colecao('portas', 'portas'),
      janelas: colecao('janelas', 'janelas'),
      textos: colecao('textos', 'textos'),
      materials: materialsPx,
      maps,
      __repr() { return '<app.data: objects, walls, portas, janelas, textos, materials, maps>'; },
    },
    context,
    ops,
    ui,
    scripts,
    EASING,
    /** Roda um script com `app` no escopo (o mesmo do Console de scripts). Um script = um passo do Desfazer. Devolve { ok, saida, erro, valor, ms }. */
    async run(codigo, opc) {
      opc = opc || {};
      const S = SSE(); if (!S || !S.executarScriptApp) throw new Error('Executor de scripts não carregado.');
      const nome = opc.nome || 'console', meu = !rastro;
      if (meu) rastro = { nome, criados: new Map(), antes: new Map(), removidos: [] };
      const escopo = Object.assign({ app: API, bpy: API, C: API.context, D: API.data }, opc.escopo || {});
      let r;
      try { r = await S.executarScriptApp(codigo, { escopo, nome, limiteMs: opc.limiteMs, aoImprimir: opc.aoImprimir }); }
      finally { if (meu) { const R = rastro; rastro = null; fecharRastro(R); } }
      return r;
    },
    /** Para animações (tweens) e temporizadores dos scripts; { quadrosChave: true } também para (e grava parado) as ações com quadros-chave. */
    parar(opc) {
      const n = Anim.tweens.size; [...Anim.tweens.values()].forEach((tw) => tw.parar());
      const S = SSE(); const t = S && S.pararTemporizadoresApp ? S.pararTemporizadoresApp() : 0;
      let q = 0; if (opc && (opc.quadrosChave || opc.tudo)) { [...Anim.tocando.keys()].forEach((id) => { Anim.parar(id, true); q++; }); }
      return { animacoes: n, temporizadores: t, quadrosChave: q };
    },
    get mode() { return context.mode; },
    /** [256ª] Acrescenta métodos/propriedades a todos os objetos de um tipo (ver EXTENSOES acima). */
    extender(tipo, def) { if (!tipo || !def) return false; EXTENSOES[tipo] = Object.assign(EXTENSOES[tipo] || {}, {}); Object.defineProperties(EXTENSOES[tipo], Object.getOwnPropertyDescriptors(def)); return true; },
    get extensoes() { return EXTENSOES; },
    get version() { return '1.0'; },
    help() {
      return ['app.data.objects["Nome"] / .get(nome) / .new(nome, tipo) / .remove(obj) · app.data.walls · portas · janelas · materials.new(nome) · maps.list()/open()',
        'app.context.active_object · selected_objects · scene (frame_current, frame_set) · mode · camera (location, yaw, pitch, olhar_para)',
        'app.ops.mesh.primitive_cube_add({size, location}) · uv_sphere · ico_sphere · cylinder · cone · plane · circle · torus · grid',
        'app.ops.object.add(tipo, {modelo, location, rotation, scale, dimensions, cor}) · delete(obj) · duplicate(obj) · select_all({action}) · tipos(filtro) · modelos(tipo)',
        'app.ops.wall.add({de, para, altura}) · app.ops.door.add({parede, posicao}) · app.ops.window.add(...) · app.ops.text.add({texto, location})',
        'obj.name · location · rotation_euler · scale · dimensions · cor · visible · modelo · setMaterial(mat) · setProperty(k, v) · getProperty(k) · props()',
        'obj.on("click"|"select"|"change"|"dblclick"|"tecla"|"quadro", fn) · off · animate(caminho, alvo, ms, {easing, vaiVolta, repetir}) · keyframe_insert(caminho, quadro) · animation.stop() · animation_data_clear()',
        'obj.abrir(parte) · fechar() · alternar() · ligar() · desligar() · trip() · circuits[i].trip() · acoes() · partes()',
        'robôs e drones: obj.rotinas · ligar_rotina(nome) · desligar_rotina(nome) · ir_para([x, y]) · voltar_base() · falar(texto) · gesto(nome) · ver_pelo_robo() · ossos · osso(nome, [rx, ry, rz]) · estado · bateria (obj.acoes() lista tudo)',
        'app.ui.buttons["id"].click() / .value / .checked · app.ui.find("texto") · app.ui.list(filtro) · app.ui.get(caminho) · app.scripts.salvar(nome, código) · app.run(código) · app.parar()',
        'app.office: ponto de extensão da suíte de escritório (documento/planilha) — ' + (Object.keys(API.office || {}).length ? Object.keys(API.office).join(', ') : 'vazio até a suíte carregar'),
        'Console de scripts: botão 📜 no Mapa 2D e no Ver em 3D (Ctrl+Enter executa) · app.ui.console() abre/fecha'].join('\n');
    },
    __repr() { return '<app — API de scripts do app (estilo bpy). app.help() para a lista>'; },
    _interno: { sujar, flush, mapaAtual, apiDe, eulerParaApp, appParaEuler, Anim, definirAtivo, PRIMITIVAS, tiposCatalogo },
  };

  /* ------------------------------------------------------------------ ganchos de seleção (clique 2D/3D e painel do objeto) ------------------------------------------------------------------ */
  function ganchos() {
    const C = window.Cena, M = MV();
    if (C && !C._appGancho) {
      C._appGancho = true;
      const d0 = C._disparar, d1 = C._dispararPorId;
      C._disparar = function (ref, ev, dados) { try { if (ref && String(ev).toLowerCase() === 'click') definirAtivo(ref, (dados && dados.origem) || 'clique'); } catch (e) { /* ignora */ } return d0.apply(this, arguments); };
      C._dispararPorId = function (map, id, ev, dados) { try { if (String(ev).toLowerCase() === 'click' && map) { const o = (map.objects || []).find((x) => x.id === id); if (o) definirAtivo(o, (dados && dados.origem) || 'clique'); } } catch (e) { /* ignora */ } return d1.apply(this, arguments); };
    }
    if (M && typeof M._openObjectPanel === 'function' && !M._openObjectPanel._appGancho) {
      const o0 = M._openObjectPanel;
      const novo = function (obj) { try { if (obj && obj.id != null) definirAtivo(obj, 'painel'); } catch (e) { /* ignora */ } return o0.apply(this, arguments); };
      novo._appGancho = true; M._openObjectPanel = novo;
    }
  }
  ganchos();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ganchos);
  setInterval(() => { try { pollSel2D(); } catch (e) { /* ignora */ } }, 300);

  /* [253ª] PONTO DE EXTENSÃO app.office — a suíte de escritório (js/os-simulators/app-office-core/…) acrescenta aqui o que expõe por script
   * (ex.: app.office.documento, app.office.planilha, app.office.editorConteudo). Contrato: quem carregar depois faz
   *   (window.app && window.app.office) ? Object.assign(app.office, { … }) : (window.AppOfficePendente = { … })
   * e quem carregou ANTES deste arquivo pode deixar o objeto em window.app.office (se window.app já for um objeto comum) ou em
   * window.AppOfficePendente: os dois são incorporados aqui. */
  /* `window.app` já "existia" antes: era o <div id="app"> do index.html (o navegador expõe elementos com id como variáveis globais).
   * A atribuição abaixo faz `app` ser SEMPRE esta API; o elemento continua em document.getElementById('app'). */
  const anterior = window.app;
  const officeAnterior = anterior && typeof anterior === 'object' && !(typeof Element !== 'undefined' && anterior instanceof Element) && anterior.office;
  API.office = Object.assign({}, officeAnterior || {}, window.AppOfficePendente || {});
  try { delete window.AppOfficePendente; } catch (e) { window.AppOfficePendente = undefined; }
  window.app = API;
  window.AppRuntimeAPI = API;
})();
