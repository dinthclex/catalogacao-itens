/* =====================================================================================================================
 * js/objetos/mao-itens.js — [278ª rodada, 22/10/2026] ITENS PEQUENOS QUE VÃO PARA A MÃO (window.MaoItens): CHAVES e TAMPAS DE PASSA-FIOS.
 *
 * Pedidos:
 *   • Caixa de chaves: "As chaves devem ser objetos do catálogo."
 *   • Mesa 28: "As aberturas para passagem de cabos têm tampa. Deve ser possível retirá-las e colocá-las de volta. Devem ser objetos do catálogo.
 *     Assim como se pega peças de dentro do PC e se coloca em outro lugar, devem ser essas tampas."
 *
 * Tipos novos do catálogo (ObjDet): 'chave' (modelos yale e tetra; obj.chave = { e: etiqueta, c: 'bege' | 'azul' | 'nenhuma', n: número })
 * e 'tampa-passa-fios'. Funciona como as peças do PC (js/pc/pc-3d.js):
 *   • E numa chave pendurada (caixa aberta) ou numa tampa de passa-fios → ela sai do lugar e fica NA MÃO (fantasma na mira);
 *   • com o item na mão, mirando a ≤ 4 cm de um gancho vazio (caixa aberta) ou de um furo de passa-fios sem tampa → encaixe verde: E (ou
 *     clique) pendura/encaixa;
 *   • longe de um encaixe, E solta o item no cenário, na superfície mirada (mesa, chão…), como objeto do mapa; E nele pega de novo;
 *   • Esc / botão direito → devolve o item para onde estava.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, R7 = () => window.MobiliarioReal7, CC = () => window.CaixaChaves;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };

  /* ─────────────── tipos avulsos do catálogo ─────────────── */
  function buildChave(P, c) {
    const { T, K, obj } = c, cc = CC(); if (!cc) { P.caixa(0.024, 0.004, 0.08, 0, 0.002, 0, K.metal(0xc9ccd1, 0.3)); return; }
    const ch = Object.assign({ e: '', c: 'bege' }, (obj && obj.chave) || {}); ch.t = OD.modeloDe(obj) === 'tetra' ? 'tetra' : 'yale';
    const g = { n: ch.n || 0, id: 'avulsa' };
    if (ch.c === 'bege') { const tx = cc.texEtiquetas(T, [{ n: g.n || '', e: ch.e || '', id: 'avulsa' }]); c._etq = { mat: new T.MeshStandardMaterial({ map: tx, roughness: 0.85 }), uv: () => [0, 0, 1 / 8, 1] }; }
    c._deitada = true;
    /* deitada: o plano da chave (xy na caixa) vira o chão (xz); a argola fica em z = −4,5 cm e a chave vai para +z */
    P.sub(0, 0.004, -0.045, { rx: -Math.PI / 2 }, (Q) => cc.chave(Q, c, 0, 0, 0, 1, g, ch, null));
  }
  function buildTampa(P, c) {
    const { T, K } = c, r7 = R7(), plast = K.plastico(0xd2d0c8, 0.55);
    if (!r7 || !r7.geoTampaPF) { P.cil(0.035, 0.035, 0.002, 0, 0.011, 0, plast); return; }
    const gs = r7.geoTampaPF(T, 1, 1, 1);
    P.add(gs.disco, plast, 0, 0.012, 0); P.add(gs.saia, plast, 0, 0.005, 0); P.add(gs.saiaIn, plast, 0, 0.005, 0); P.add(gs.pino, plast, 0, 0.007, 0);
  }
  OD.registrar('chave', {
    rotulo: 'Chave (com argola e etiqueta)', padrao: 'yale', icone: '🗝️',
    painelExtra: (obj) => { const ch = obj.chave || {}; return '<div class="map-panel-section"><div class="map-panel-section-title">🗝️ Chave</div>'
      + '<label class="map-panel-field"><span>Etiqueta</span><input type="text" id="ch-e" maxlength="24" value="' + String(ch.e || '').replace(/"/g, '&quot;') + '"></label>'
      + '<label class="map-panel-field"><span>Porta-chaves</span><select id="ch-c">' + [['bege', 'bege (com papel)'], ['azul', 'azul'], ['nenhuma', 'sem etiqueta']].map(([v, t]) => '<option value="' + v + '"' + ((ch.c || 'bege') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E pega a chave; com ela na mão, E perto de um gancho vazio de uma caixa de chaves aberta a pendura.</div></div>'; },
    wireExtra: (panel, obj, ctx, salvar) => {
      const e = panel.querySelector('#ch-e'), cc = panel.querySelector('#ch-c');
      if (e) e.addEventListener('change', () => salvar({ chave: Object.assign({}, obj.chave || {}, { e: e.value }) }));
      if (cc) cc.addEventListener('change', () => salvar({ chave: Object.assign({}, obj.chave || {}, { c: cc.value }) }));
    },
    modelos: {
      yale: { rotulo: 'Chave yale (com argola e etiqueta)', info: 'Chave de fechadura comum; pendura nos ganchos da caixa de chaves', w: 0.03, d: 0.1, h: 0.008, build: buildChave },
      tetra: { rotulo: 'Chave tetra (com argola e etiqueta)', info: 'Chave de haste cruzada; pendura nos ganchos da caixa de chaves', w: 0.03, d: 0.1, h: 0.01, build: buildChave },
    },
  });
  OD.registrar('tampa-passa-fios', {
    rotulo: 'Tampa de passa-fios (Ø 7 cm)', padrao: 'padrao', icone: '⚪',
    modelos: { padrao: { rotulo: 'Tampa de passa-fios Ø 7 cm — disco com recorte para os cabos, saia Ø 5,3 cm', info: 'Encaixa nos furos de passa-fios da Mesa 28 (E com ela na mão)', w: 0.07, d: 0.07, h: 0.012, build: buildTampa } },
  });
  const ITENS = { chave: { nome: 'chave' }, 'tampa-passa-fios': { nome: 'tampa do passa-fios' } };
  /* [280ª] QUALQUER objeto pequeno do catálogo pode ir para a mão: basta o tipo do ObjDet ter `mao: true` (talheres, copos, alimentos, ferramentas,
     componentes eletrônicos…). O nome vem de `nomeMao` ou do rótulo do tipo. */
  const ehItem = (tipo) => !!(ITENS[tipo] || (OD.REG[tipo] && OD.REG[tipo].mao));
  const nomeItem = (tipo, dados) => { if (tipo === 'chave') return 'a chave' + (dados && dados.chave && dados.chave.e ? ' “' + dados.chave.e + '”' : ''); if (ITENS[tipo]) return 'a ' + ITENS[tipo].nome; const d = OD.REG[tipo] || {}; const m = d.modelos && dados && d.modelos[dados.modelo]; return (d.nomeMao || ((m && m.rotulo ? m.rotulo : d.rotulo || tipo).split(' — ')[0].split(' (')[0])).toLowerCase(); };

  /* ─────────────── objetos do mapa (criar / tirar) ─────────────── */
  function mapasDe(view) { const out = []; [view && view._map, view && view._engine && view._engine.mapData, window.MapView && MapView._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; }
  function criarObjeto(view, dados) {
    if (!view || !view._map || !window.Mapping) return null;
    const { tipo, x, y, ...ex } = dados; delete ex.id;
    const o = Mapping.addObject(view._map, x, y, tipo, ex); Object.assign(o, { elevacao: dados.elevacao || 0, semY0: true, piso: dados.piso || 0, angulo: dados.angulo || 0 });
    if (view._afterObjectAddedIncremental) view._afterObjectAddedIncremental(o); else if (window.DB) DB.saveMap(view._map);
    try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ }
    return o;
  }
  function tirarObjeto(view, obj) {
    if (window.PCSim3D && PCSim3D.removerObjeto) { try { PCSim3D.removerObjeto(view, obj); return; } catch (e) { /* segue */ } }
    const eng = view._engine;
    if (eng && eng._group) {
      const eDeste = (n) => n && n.userData && n.userData.pick && n.userData.pick.ref === obj;
      eng._group.children.filter((n) => { let a = eDeste(n); if (!a && n.traverse) n.traverse((x) => { if (eDeste(x)) a = true; }); return a; }).forEach((n) => eng._group.remove(n));
      eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !eDeste(x)); eng.pickables = (eng.pickables || []).filter((p) => p.ref !== obj);
    }
    mapasDe(view).forEach((mp) => { const i = (mp.objects || []).findIndex((x) => x.id === obj.id); if (i >= 0) mp.objects.splice(i, 1); });
    if (window.DB) DB.saveMap(view._map);
    try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ }
  }

  /* ─────────────── encaixes (ganchos vazios, furos sem tampa) ─────────────── */
  const PROVEDORES = [];   /* [280ª] outros módulos acrescentam encaixes/ações (ex.: despejar líquido num copo, encher na pia) */
  function alvos(view, tipo, mao) {
    const eng = view._engine, T = eng.THREE, out = [];
    PROVEDORES.forEach((fn) => { try { (fn(view, tipo, mao) || []).forEach((a) => out.push(a)); } catch (e) { /* ignora */ } });
    (eng._group.children || []).forEach((root) => {
      const o = root.userData && root.userData.objRef; if (!o) return;
      if (tipo === 'chave' && root.userData.odTipo === 'caixa-chaves' && CC()) {
        if (!(o.abertos && o.abertos.tampa)) return;   /* tampa fechada: os ganchos estão lá dentro */
        const k = CC().modeloDe(o), chs = CC().chavesDe(o, k), gs = CC().ganchos(k);
        root.traverse((n) => {
          const pt = n.userData && n.userData.parte; if (!pt || pt.indexOf('gancho:') !== 0) return; const id = pt.slice(7); if (chs[id]) return;
          const g = gs.find((x) => x.id === id); if (!g) return; const dir = g.lado === 't' ? -1 : 1;
          n.updateMatrixWorld(true); const w = n.localToWorld(new T.Vector3(0, 0.0125, dir * 0.0025)), q = n.getWorldQuaternion(new T.Quaternion());
          out.push({ w, q, rotulo: 'gancho ' + g.n, encaixar: (d) => { const c2 = Object.assign({}, CC().chavesDe(o, k)); c2[id] = { e: (d.chave && d.chave.e) || '', c: (d.chave && d.chave.c) || 'bege', t: d.modelo === 'tetra' ? 'tetra' : 'yale', cod: (d.chave && d.chave.cod) || undefined };   /* [281ª] o segredo da porta vai junto */ const fora = Object.assign({}, o.chavesFora || {}); delete fora[id]; CC().gravar(o, { chaves: c2, chavesFora: fora }); toast('🔑 Chave pendurada no gancho ' + g.n); } });
        });
      }
      if (tipo === 'tampa-passa-fios' && root.userData.pf28 && R7()) {
        const sem = R7().semDe(o);
        root.updateMatrixWorld(true);
        root.userData.pf28.forEach((p, i) => { if (!sem[i]) return; const w = root.localToWorld(new T.Vector3(p[0], p[1], p[2])), q = root.getWorldQuaternion(new T.Quaternion());
          out.push({ w, q, rotulo: 'passa-fios ' + (i ? 'da direita' : 'da esquerda'), encaixar: () => { const s2 = R7().semDe(o); s2[i] = false; R7().gravar28(o, { passaFiosSem: s2 }); toast('⚪ Tampa encaixada no passa-fios ' + (i ? 'da direita' : 'da esquerda')); } }); });
      }
    });
    return out;
  }

  /* [364ª, lote D] "Ao se pegar um copo, xícara ou outro objeto, deve ser possível colocar em cima de outro objeto. Por exemplo, ao pegar uma
     xícara, deve ser possível colocá-la em cima de um pia. Atualmente, o raycaster (estando com a xícara na mão) não está pegando a pia."
     CAUSA: a mira de "onde deixar" só olhava as malhas clicáveis (eng._pickMeshes). Peças ASSADAS (o 🔥 Assar automático funde a pia, as
     bancadas, os armários… em poucas malhas por célula) e as da cena compilada saem dessa lista — o clique nelas vai pela caixa orientada —,
     então o raio atravessava a pia e caía no chão. Agora o raio também testa as malhas fundidas/compiladas/instanciadas (o desenho real da
     peça), além das clicáveis visíveis; o fantasma na mão e o marcador ficam de fora. A lista é refeita no máximo 2×/s. */
  function malhasDeApoio(eng, m) {
    const ag = performance.now(); if (m._apoio && ag - m._apoioT < 500) return m._apoio;
    const L = [], visto = new Set(), fora = (x) => { for (let p = x; p; p = p.parent) { if (p === m.ext || p === m.mk) return true; } return false; };
    const vis = (x) => { for (let p = x; p && p !== eng.scene; p = p.parent) { if (p.visible === false && !(p.userData && (p.userData.assadorUiFora || p.userData.assadorUiFolha))) return false; } return true; };
    const add = (x) => { if (!x || !x.isMesh || visto.has(x) || fora(x)) return; const mt = Array.isArray(x.material) ? x.material[0] : x.material; if (mt && (mt.isLineBasicMaterial || mt.isPointsMaterial || (mt.transparent && mt.opacity < 0.15))) return; visto.add(x); L.push(x); };
    (eng._pickMeshes || []).forEach((x) => { if (x.visible !== false && vis(x)) add(x); });
    const raizes = []; if (eng._as && eng._as.celulas) eng._as.celulas.forEach((C) => (C.malhas || []).forEach(add));
    (eng._group ? eng._group.children : []).concat(eng.scene ? eng.scene.children : []).forEach((c) => { if (c.userData && (c.userData.comp354 || c.name === 'compilado354' || c.userData.assadorRaiz)) raizes.push(c); });
    raizes.forEach((r) => r.traverse((x) => { if (x.isMesh && x.visible !== false) add(x); }));
    m._apoio = L; m._apoioT = ag; return L;
  }
  const _mI = {};
  function apoioPraCima(T, h) {
    if (!h.face) return false; const n = h.face.normal.clone();
    if (h.instanceId != null && h.object.isInstancedMesh) { const M = _mI.m || (_mI.m = new T.Matrix4()); h.object.getMatrixAt(h.instanceId, M); n.transformDirection(M); }
    return n.transformDirection(h.object.matrixWorld).y > 0.5;
  }

  /* ─────────────── a mão ─────────────── */
  const MaoItens = {
    _m: null, ITENS, criarObjeto, tirarObjeto, alvos, malhasDeApoio,
    segurando() { return !!this._m; },
    /** dados: { modelo, chave?, nome? }; origem: { desfazer() } (volta para o gancho/furo) ou { objeto: cópia do objeto do cenário } */
    segurar(view, tipo, dados, origem) {
      if (this._m) this.soltar(true);
      if (window.PCSim3D && PCSim3D._mao) PCSim3D.cancelar();
      const eng = view && view._engine; if (!eng || !eng.THREE) return false;
      const T = eng.THREE, def = OD.REG[tipo], mid = def && (def.modelos[dados.modelo] ? dados.modelo : def.padrao), md = def && def.modelos[mid];
      const tmp = Object.assign({ id: '_mao278', tipo, x: 0, y: 0, elevacao: 0, semY0: true, angulo: 0, largura: md ? md.w : 0.05, profundidade: md ? md.d : 0.05, altura: md ? md.h : 0.01, modelo: mid }, JSON.parse(JSON.stringify(dados || {})));
      const antes = eng._group.children.length;
      try { const ot = window.ObjectTypes && ObjectTypes.get(tipo); if (ot && ot.buildMesh3D) ot.buildMesh3D(eng, tmp, (window.OBJECT3D_PROFILES || {})[tipo] || {}, 0, false, 0); } catch (e) { console.warn('[278ª] mão', e); }
      const novos = eng._group.children.slice(antes), piv = new T.Group(), ext = new T.Group();
      novos.forEach((n) => { eng._group.remove(n); piv.add(n); });
      const dentro = (x) => { let p = x; while (p) { if (p === piv) return true; p = p.parent; } return false; };
      eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !dentro(x)); eng.pickables = (eng.pickables || []).filter((p) => p.ref !== tmp);
      if (eng._odMoveis) eng._odMoveis.forEach((g) => { if (dentro(g)) eng._odMoveis.delete(g); });
      piv.traverse((x) => { if (!x.isMesh) return; x.userData = Object.assign({}, x.userData, { pick: null }); x.material = Array.isArray(x.material) ? x.material.map((m) => m.clone()) : x.material.clone(); (Array.isArray(x.material) ? x.material : [x.material]).forEach((m) => { m.transparent = true; m.opacity = Math.min(m.opacity, 0.85); }); x.castShadow = false; x.raycast = () => {}; });
      ext.add(piv); eng._group.add(ext);
      const mk = new T.Mesh(new T.SphereGeometry(0.006, 12, 8), new T.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.9, depthTest: false })); mk.renderOrder = 10; mk.visible = false; eng._group.add(mk);
      const cam = view._camera;
      this._m = { view, tipo, dados: Object.assign({}, dados, { modelo: mid }), origem: origem || null, ext, piv, mk, yaw: cam ? -(cam.yaw || 0) : 0, alvo: null, chao: null };
      this._ligar(view);
      { const nm = nomeItem(tipo, dados); this._hud('🖐 ' + nm.charAt(0).toUpperCase() + nm.slice(1) + ' na mão', tipo === 'chave' ? 'aproxime de um gancho vazio (caixa aberta) e aperte E · E longe de um gancho deixa a chave no cenário · Q devolve' : tipo === 'tampa-passa-fios' ? 'aproxime de um furo de passa-fios sem tampa e aperte E · E longe de um furo deixa a tampa no cenário · Q devolve' : 'E deixa na superfície mirada (mesa, prateleira, chão…) · E num encaixe verde usa/encaixa' + (window.Liquido && Liquido.ehRecipiente(tipo) ? ' · R esvazia' : '') + ' · Q devolve'); }
      const laco = () => { if (!this._m) return; try { this._atualizar(); } catch (e) { /* ignora */ } this._raf = requestAnimationFrame(laco); }; laco();
      return true;
    },
    _atualizar() {
      const m = this._m, view = m.view, eng = view._engine; if (!eng || !eng.THREE || !view._camera) { this.soltar(true); return; }
      const T = eng.THREE, r = eng.centerRay(view._camera), O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), D = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize();
      let melhor = null;
      alvos(view, m.tipo, m).forEach((a) => { const t = a.w.clone().sub(O).dot(D); if (t < 0.05 || t > 3) return; const d = O.clone().addScaledVector(D, t).distanceTo(a.w); if (d < 0.04 && (!melhor || d < melhor.d)) melhor = Object.assign({ d }, a); });
      m.alvo = melhor;
      if (melhor) {
        m.ext.position.copy(melhor.pos || melhor.w); m.ext.quaternion.copy(melhor.q);   /* [300ª] pos = onde o fantasma fica (a origem do desenho da peça), w = onde mirar */
        if (m.tipo === 'chave') { m.piv.rotation.set(Math.PI / 2, 0, 0); m.piv.position.set(0, -0.045, -0.004); }   /* de pé, pendurada pela argola */
        else if (m.tipo === 'tampa-passa-fios') { m.piv.rotation.set(0, 0, 0); m.piv.position.set(0, -0.010, 0); }   /* disco sobre a aba */
        else { m.piv.rotation.set(melhor.inclina || 0, 0, 0); m.piv.position.set(0, melhor.dy || 0, 0); if (melhor.livre) m.ext.quaternion.identity(); }   /* [280ª] genérico (ex.: despejando: inclinado sobre o copo) */
        m.mk.visible = true; m.mk.position.copy(melhor.w); m.chao = null;
        m.guarda = null; this._hudDica('🟢 ' + (melhor.acao || ((m.tipo === 'chave' ? 'Pendurar no ' : 'Encaixar no ') + melhor.rotulo)) + ' — aperte E (ou clique)');
      } else {
        m.mk.visible = false; m.piv.rotation.set(0, 0, 0); m.piv.position.set(0, 0, 0);
        const rc = new T.Raycaster(O, D, 0, 4), hs = rc.intersectObjects(malhasDeApoio(eng, m), false), h1 = hs[0]; let hit = hs.find((h) => h1 && h.distance - h1.distance <= 0.35 && apoioPraCima(T, h)) || null;   /* [364ª D] a superfície de cima até 35 cm depois da 1ª batida (passa por uma torneira, uma alça); antes o raio atravessava a frente da pia e caía no chão de trás */
        /* [379ª] parede na frente: o móvel fica deste lado, no que houver embaixo (chão ou tampo). CAUSA de ele ir parar na sala do outro lado: com o cenário numa malha só
           a parede não está na lista das superfícies de apoio, e o raio seguia até o chão de trás */
        const par = eng.raycastWall ? eng.raycastWall(O, D) : null, atras = !!(par && par.distance < 4 && window.Interacao && Interacao.limiteParede && (!hit || par.distance < hit.distance - 0.03)); if (atras) { m.ext.rotation.set(0, window.objAnguloToRotY ? objAnguloToRotY(m.yaw) : -m.yaw, 0); const ds = Interacao.limiteParede(eng, O, D, 99, Interacao.meiaDe(T, m.ext, m.yaw), -1), pt = O.clone().addScaledVector(D, ds); rc.set(new T.Vector3(pt.x, Math.min(O.y, pt.y) + 0.02, pt.z), new T.Vector3(0, -1, 0)); hit = rc.intersectObjects(malhasDeApoio(eng, m), false).find((h) => apoioPraCima(T, h)) || null; }
        m.lado = !hit && !!h1;
        m.chao = hit ? hit.point.clone() : null;
        m.ext.position.copy(hit ? hit.point : O.clone().addScaledVector(D, Math.max(0.6, 1.2 * Math.max(+m.dados.largura || 0, +m.dados.profundidade || 0, +m.dados.altura || 0)))); m.ext.rotation.set(0, window.objAnguloToRotY ? objAnguloToRotY(m.yaw) : -m.yaw, 0);
        if (!hit && window.Interacao && Interacao.limiteParede) { const d0 = O.distanceTo(m.ext.position), d9 = Interacao.limiteParede(eng, O, D, d0, Interacao.meiaDe(T, m.ext, m.yaw)); if (d9 < d0) m.ext.position.copy(O).addScaledVector(D, d9); }   /* [379ª] sem superfície na mira, o que está na mão ficava dentro da parede */
        const gu = this._guardas && this._guardas[m.tipo]; m.guarda = gu ? gu(view, m) : null;   /* [380ª, O5] mirando no quadro: E guarda o giz ou o pincel na calha */
        if (m.guarda) this._hudDica(m.guarda.dica); else { const nm = nomeItem(m.tipo, m.dados), esp = m.tipo === 'chave' ? 'gancho vazio' : m.tipo === 'tampa-passa-fios' ? 'furo sem tampa' : null;
          this._hudDica(m.lado ? 'mire na parte de CIMA (tampo, prateleira, chão) para deixar ' + nm : hit ? 'E deixa ' + nm + ' aqui' + (esp ? ' · aproxime de um ' + esp + ' para encaixar' : '') : 'mire numa superfície (mesa, prateleira, chão…)' + (esp ? ' ou num ' + esp : '')); }
      }
    },
    /** E / clique com o item na mão: encaixa (alvo verde) ou deixa no cenário. */
    _acao() {
      const m = this._m; if (!m) return;
      if (m.alvo && m.alvo.manter) { try { const nd = m.alvo.encaixar(m.dados, m); if (nd) { m.dados = nd; this.atualizarFantasma(); } } catch (e) { console.warn('[280ª] ação na mão', e); } return; }   /* [280ª] ação que mantém o item na mão (despejar, encher) */
      if (m.alvo) { const a = m.alvo, d = m.dados; m.origem = null; this.soltar(false); try { a.encaixar(d); } catch (e) { console.warn('[278ª] encaixar', e); } return; }
      if (m.guarda) { const g = m.guarda; m.origem = null; this.soltar(false); toast(g.feito); return; }   /* [380ª, O5] */
      if (!m.chao) { toast('Mire numa superfície (mesa, chão…) para deixar o item, ou num encaixe. Q (ou o botão direito) guarda sem precisar mirar.', 'error'); return; }
      const view = m.view, alt = (view._map && view._map.alturaPiso) || 2.8, p = m.chao, piso = Math.max(0, Math.floor((p.y + 0.01) / alt)), d = m.dados;
      const nome = m.tipo === 'chave' ? 'Chave' + (d.chave && d.chave.e ? ' — ' + d.chave.e : d.chave && d.chave.n ? ' ' + d.chave.n : '') : m.tipo === 'tampa-passa-fios' ? 'Tampa de passa-fios' : (d.nome || (() => { const n = nomeItem(m.tipo, d); return n.charAt(0).toUpperCase() + n.slice(1); })());
      const md = ((OD.REG[m.tipo] || {}).modelos || {})[d.modelo] || {}, md2 = (k, v) => (d[k] > 0 ? d[k] : v);   /* [375ª K] qualquer tipo pode ir para a mão; a medida própria do objeto fica (antes voltava para a do modelo) */
      const dados = Object.assign({}, JSON.parse(JSON.stringify(d)), { tipo: m.tipo, x: p.x, y: p.z, piso, elevacao: Math.max(0, p.y - piso * alt), angulo: m.yaw, nome: d.nome || nome, largura: md2('largura', md.w), profundidade: md2('profundidade', md.d), altura: md2('altura', md.h), _naoEmpilhar: true });
      m.origem = null; this.soltar(false); criarObjeto(view, dados);
      toast((m.tipo === 'chave' ? '🗝️ Chave deixada' : m.tipo === 'tampa-passa-fios' ? '⚪ Tampa deixada' : '📦 ' + nome + ' deixado(a)') + ' no cenário (E pega de novo).');
    },
    /** Larga o que está na mão; cancelar = devolve para onde estava. */
    soltar(cancelar) {
      const m = this._m; if (!m) return; this._m = null; cancelAnimationFrame(this._raf);
      [m.ext, m.mk].forEach((n) => { if (n && n.parent) n.parent.remove(n); if (n) n.traverse((x) => { if (x.isMesh) { (Array.isArray(x.material) ? x.material : [x.material]).forEach((mm) => mm.dispose && mm.dispose()); } }); });
      this._desligar(); this._hud(null);
      if (cancelar && m.origem) {
        try { if (m.origem.desfazer) m.origem.desfazer(); else if (m.origem.objeto) criarObjeto(m.view, m.origem.objeto); } catch (e) { console.warn('[278ª] devolver', e); }
        toast('↩ Devolvido ao lugar de origem.');
      }
    },
    cancelar() { this.soltar(true); },
    /** [280ª] refaz o fantasma (os dados do item mudaram — ex.: o copo encheu) sem largar o item */
    atualizarFantasma() {
      const m = this._m; if (!m) return; const view = m.view, eng = view._engine; if (!eng) return;
      const pos = m.ext.position.clone(), q = m.ext.quaternion.clone(), orig = m.origem, tipo = m.tipo, dados = m.dados, yaw = m.yaw;
      this._m = null; cancelAnimationFrame(this._raf); [m.ext, m.mk].forEach((n) => { if (n && n.parent) n.parent.remove(n); });
      this._desligar();
      this.segurar(view, tipo, dados, orig); if (this._m) { this._m.yaw = yaw; this._m.ext.position.copy(pos); this._m.ext.quaternion.copy(q); }
    },
    /** [280ª] encaixes/ações extras: fn(view, tipoNaMao, mao) → [{ w, q, rotulo, acao?, manter?, inclina?, dy?, encaixar(dados, mao) → novosDados? }]
     *  [300ª] + pos (opcional): onde fica o fantasma quando é diferente do ponto de mira w (peças do case de HD) */
    registrarAlvos(fn) { PROVEDORES.push(fn); },
    /** [280ª] tecla R com o item na mão: fn(dados, mao) → novosDados? (tipo '*' = qualquer) */
    registrarTeclaR(tipo, fn) { (this._teclaR = this._teclaR || {})[tipo] = fn; if (this._m && this._m.tipo === tipo) this._hudBotoes(); },
    /** [380ª, O5] guardar o item com E mirando num lugar dele: fn(view, mao) → { dica, feito } ou null. Quadro: o giz e o pincel voltam para a calha */
    registrarGuarda(tipo, fn) { (this._guardas = this._guardas || {})[tipo] = fn; },
    ehItem, nomeItem,
    _ligar(view) {
      this._desligar();
      const cv = view._engine && view._engine.renderer && view._engine.renderer.domElement;
      const travado = () => cv && document.pointerLockElement === cv;
      const kd = (e) => { if (!this._m) return; if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
        if (e.code === 'Escape' || e.code === 'KeyQ') { e.preventDefault(); e.stopImmediatePropagation(); this.cancelar(); }
        else if (e.code === 'KeyR' && !e.repeat && this._teclaR) { const f = this._teclaR[this._m.tipo] || this._teclaR['*']; if (f) { e.preventDefault(); e.stopImmediatePropagation(); try { const nd = f(this._m.dados, this._m, e); if (nd) { this._m.dados = nd; this.atualizarFantasma(); } } catch (er) { /* ignora */ } } }   /* [280ª] R: esvaziar o recipiente na mão etc. */
        else if (e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this._acao(); } };
      const md = (e) => { if (!this._m) return; if (e.button === 2) { e.preventDefault(); e.stopImmediatePropagation(); this.cancelar(); } else if (e.button === 0 && travado()) e.stopImmediatePropagation(); };
      const ck = (e) => { if (!this._m || !travado()) return; e.preventDefault(); e.stopImmediatePropagation(); this._acao(); };
      const cm = (e) => { if (this._m) { e.preventDefault(); e.stopImmediatePropagation(); } };
      window.addEventListener('keydown', kd, true); if (cv) { cv.addEventListener('mousedown', md, true); cv.addEventListener('click', ck, true); cv.addEventListener('contextmenu', cm, true); }
      this._ent = { cv, kd, md, ck, cm };
    },
    _desligar() { const e = this._ent; if (!e) return; window.removeEventListener('keydown', e.kd, true); if (e.cv) { e.cv.removeEventListener('mousedown', e.md, true); e.cv.removeEventListener('click', e.ck, true); e.cv.removeEventListener('contextmenu', e.cm, true); } this._ent = null; },
    _hud(tit, dica) {
      const V = window.View3D, c = V && V._container; let el = document.getElementById('mao278-hud');
      if (!tit) { if (el) el.remove(); return; }
      if (!el && c) { el = document.createElement('div'); el.id = 'mao278-hud'; el.style.cssText = 'position:absolute;left:50%;bottom:118px;transform:translateX(-50%);z-index:30;background:rgba(15,23,42,.88);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:6px 12px;font-size:13px;pointer-events:none;text-align:center;max-width:80%'; (c.querySelector('.view3d-wrap') || c).appendChild(el); }
      if (el) { el.innerHTML = '<b>' + tit + '</b><div class="mao278-dica" style="font-size:11.5px;opacity:.85">' + (dica || '') + '</div><div class="mao380-bts" style="display:flex;gap:6px;justify-content:center;margin-top:5px"></div>'; this._hudBotoes(); }
    },
    /** [380ª, O5] "ao pegar o giz ou caneta, deve ser possível soltar depois. Para não ficar eternamente com o giz ou caneta, sem sair desse modo." CAUSA: com o mouse preso na tela, o
     *  navegador fica com o primeiro Esc (só solta o mouse, e o app não fica sabendo), e o E mirando no quadro respondia com um erro. Agora E guarda na calha, Q e o botão direito guardam
     *  de qualquer lugar, e os mesmos comandos ficam em botões (mouse solto, celular). */
    _hudBotoes() {
      const h = document.querySelector('#mao278-hud .mao380-bts'), m = this._m; if (!h) return; const R = m && this._teclaR && (this._teclaR[m.tipo] || this._teclaR['*']);
      const L = [['E', 'Deixar aqui', () => this._acao()], ['Q', m && m.origem && m.origem.objeto ? 'Devolver ao lugar' : 'Guardar', () => this.cancelar()]]; if (R) L.push(['R', 'Trocar', () => { const k = this._m; if (!k) return; const nd = R(k.dados, k, {}); if (nd) { k.dados = nd; this.atualizarFantasma(); } }]);
      h.innerHTML = ''; L.forEach(([k, r, f]) => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'pointer-events:auto;background:#1e293b;color:#fff;border:1px solid #475569;border-radius:7px;padding:3px 9px;font:12px system-ui;cursor:pointer'; b.innerHTML = '<b style="opacity:.75">' + k + '</b> <span>' + r + '</span>'; ['pointerdown', 'mousedown', 'mouseup'].forEach((t) => b.addEventListener(t, (e) => e.stopPropagation())); b.addEventListener('click', (e) => { e.stopPropagation(); try { f(); } catch (er) { console.warn('[380ª] mão', er); } }); h.appendChild(b); });
    },
    _hudDica(t) { const d = document.querySelector('#mao278-hud .mao278-dica'); if (d && d.textContent !== t) d.textContent = t; const m = this._m, r = m && m.guarda ? 'Guardar na calha' : m && m.alvo ? 'Encaixar' : 'Deixar aqui', b = document.querySelector('#mao278-hud .mao380-bts button span'); if (b && b.textContent !== r) b.textContent = r; },
  };
  window.MaoItens = MaoItens;

  /* ─────────────── E num item avulso do cenário → mão ─────────────── */
  function gancho() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._mao278) return true; I._mao278 = true;
    I.registrar({ id: 'mao-itens', prioridade: 28, alvo(mi, view) {
      const o = mi.obj; if (!o || mi.dist > 2.6) return null; const pg = window.Interacoes375 ? Interacoes375.pega(o) : null; if (!(pg == null ? ehItem(o.tipo) : pg)) return null;   /* [375ª K] "Pode ser pegado com o E" (Propriedades → 🎛️ Interações) vale mais que o do catálogo */
      return { rotulo: 'pegar ' + (ehItem(o.tipo) || !o.nome || String(o.nome).toLowerCase().indexOf(o.tipo.toLowerCase()) === 0 ? nomeItem(o.tipo, o) : o.nome.toLowerCase()), executar: () => {
        const v = view || window.View3D, cop = JSON.parse(JSON.stringify(o)); tirarObjeto(v, o);
        const dados = {}; Object.keys(cop).forEach((k) => { if (['id', 'x', 'y', 'piso', 'elevacao', 'angulo', 'semY0', 'layerId', 'criadoEm', '_naoEmpilhar', 'dentroDe'].indexOf(k) < 0) dados[k] = cop[k]; });   /* [280ª] leva TODOS os campos próprios (líquido, cor, configuração…) */
        MaoItens.segurar(v, o.tipo, dados, { objeto: cop });
      } };
    } });
    return true;
  }
  if (!gancho()) { document.addEventListener('DOMContentLoaded', gancho); setTimeout(gancho, 1500); }
})();
