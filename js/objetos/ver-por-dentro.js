/* =====================================================================================================================
 * js/objetos/ver-por-dentro.js — [323ª rodada, 02/11/2026] OLHAR DENTRO DOS OBJETOS (gravidade desligada) — window.VerPorDentro
 *
 * Pedido verbatim: "Ao desligar a gravidade (apertando seguidamente duas vezes a tecla 'espaço') e ir olhar dentro dos objetos, o que está
 * dentro deve ser renderizado. Por exemplo, na televisão, no rádio e nos outros objetos."
 *
 * Por que não aparecia: (1) as peças são caixas e cascas com material de UM lado só (o de fora) — vistas de dentro, somem e a câmera "vê
 * através" do objeto; (2) o plano de corte perto da câmera (near = 10 cm) cortava tudo num rádio de 25 cm; (3) o interior da TV/monitor de
 * tubo só era montado com a tampa de trás tirada, e o rádio não tinha interior.
 * AGORA, com a gravidade desligada (voo livre) e a câmera DENTRO da caixa de um objeto (conferida ~6 vezes por segundo, só perto dela):
 *   • os materiais daquele objeto passam a ser desenhados dos dois lados (as paredes aparecem por dentro) e voltam ao normal ao sair;
 *   • o plano de corte perto da câmera desce para 1 cm (e volta ao valor de antes);
 *   • TV e monitor de tubo: o tubo, o jugo, o flyback, a placa e o sintonizador aparecem com a tampa no lugar;
 *   • RÁDIO (todos os modelos): chassi/placa, alto-falante com o ímã, capacitor variável de sintonia, bastão de ferrite (antena de AM),
 *     transformadores de FI, e — conforme o modelo — as VÁLVULAS (com o filamento aceso quando ligado), o mecanismo do CD (disco, carrinho
 *     do laser) e o do toca-fitas (cabeçote, cabrestante, rolete).
 * A marca "por dentro" não é gravada no mapa (propriedade não enumerável).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V3 = () => window.View3D;
  const COM_INTERIOR = new Set(['tv-crt', 'monitor-crt', 'radio-receptor']);
  const S = { o: null, mats: new Map(), near: undefined, ult: 0, desligado: false };
  const PCACHE = new WeakMap();   /* [325ª] nó → pick (procurar o pick percorre o nó inteiro: feito uma vez só por nó) */
  const marcar = (o, v) => { try { if (v) Object.defineProperty(o, '_dentro323', { value: true, enumerable: false, configurable: true, writable: true }); else delete o._dentro323; } catch (e) { /* ignora */ } };
  function pickDe(no) { const st = [no]; while (st.length) { const x = st.pop(); const p = x.userData && x.userData.pick; if (p && p.type === 'object' && p.ref) return p; if (x.children) for (let i = x.children.length - 1; i >= 0; i--) st.push(x.children[i]); } return null; }
  /** grupos (nós de primeiro nível) do objeto id */
  function nosDe(eng, id) { const out = []; ((eng._group && eng._group.children) || []).forEach((c) => { const p = pickDe(c); if (p && (p.ref.id === id || p.id === id)) out.push(c); }); return out; }
  function dentroDoPick(p, x, y, z) {
    const ob = p.obb, c = p.center || p.pos; if (!ob || !ob.half || !c) return false;
    const r = -(ob.rotY || 0), dx = x - c.x, dz = z - c.z, lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r), hy = ob.half.y != null ? ob.half.y : 1;
    return Math.abs(lx) < ob.half.x * 0.98 && Math.abs(lz) < (ob.half.z != null ? ob.half.z : ob.half.x) * 0.98 && Math.abs(y - c.y) < hy * 0.98;
  }
  /* [328ª] pedido verbatim: "Quando entra pela primeira vez no modo de enxergar dentro dos objetos (em que uma luz é acesa), acaba dando uma
     travada no cenário. Ao sair do 'Ver em 3D' e voltar novamente, ao entrar dentro de um objeto, acaba ocorrendo o travamento novamente. Deve
     ser feito um pré-carregamento (em segundo plano) dos recursos usados nesse modo, para que não ocorra esse travamento e permaneça até
     recarregar a página para não ficar toda hora carregando e travando."
     O que travava (medido): (1) pôr as luzes na cena muda o número de luzes — o three.js recompila TODOS os materiais da cena; (2) trocar o
     lado dos materiais do objeto (de um lado só para os dois lados) recompila os programas deles na hora de desenhar.
     Agora: (1) as duas luzes entram na cena ANTES do 1º desenho de cada Ver em 3D (setScene), apagadas — os materiais já nascem compilados com
     elas; (2) em segundo plano (tempo ocioso do navegador, ~12 materiais por vez) cada material da cena ganha uma cópia de "dois lados" e o
     programa dela é compilado fora da tela (renderer.compile com a geometria do próprio objeto); ao entrar, a malha só TROCA para a cópia —
     sem recompilar. As cópias ficam guardadas até recarregar a página (DUP); em um novo Ver em 3D (contexto novo), só a compilação em segundo
     plano é refeita, sem travar. */
  const DUP = new Map(), PREPARO = new WeakMap();
  function duplo(T, m) {
    if (!m || m.side === T.DoubleSide) return m; let d = DUP.get(m.uuid); if (d) return d;
    const ud = m.userData; m.userData = {}; try { d = m.clone(); } finally { m.userData = ud; } d.side = T.DoubleSide;   /* userData fora do clone (o clone o copiaria por JSON) */ if (m.onBeforeCompile) d.onBeforeCompile = m.onBeforeCompile; if (m.customProgramCacheKey) d.customProgramCacheKey = m.customProgramCacheKey;
    d.userData = Object.assign({}, ud || {}, { dup328: true }); DUP.set(m.uuid, d);
    /* [379ª] VAZAMENTO: a cópia de dois lados ficava guardada mesmo depois de o objeto sair da cena. Medido no mapa dos objetos animados: ~170 materiais a mais (e 3 a 4 programas de
       shader) a cada cena refeita; andando num mapa grande, o mesmo a cada objeto que sai de perto e volta. A cópia agora sai da placa junto com o material original */
    const solta = () => { m.removeEventListener('dispose', solta); if (DUP.get(m.uuid) === d) { DUP.delete(m.uuid); d.dispose(); } }; m.addEventListener('dispose', solta); return d;
  }
  /* [379ª] ao fechar o 3D, a cópia de material que era só daquela cena não serve mais (na próxima, os materiais são outros); ficam as dos materiais que o app reaproveita entre as visitas */
  window.addEventListener('od:motor-fechado', (e) => { if (e.detail.eng._estudio3d) return; DUP.forEach((d, k) => { const u = d.userData || {}; if (u.compartilhado || u.odCompartilhado) return; DUP.delete(k); try { d.dispose(); } catch (x) { /* ignora */ } }); S.mats.clear(); PREPARO.delete(e.detail.eng); });
  function doisLados(eng, o, on) {
    const T = eng.THREE || window.THREE;
    if (on) nosDe(eng, o.id).forEach((n) => n.traverse((x) => { if (!x.isMesh || S.mats.has(x)) return; const m0 = x.material; if (!m0) return; const m1 = Array.isArray(m0) ? m0.map((m) => duplo(T, m)) : duplo(T, m0); if (m1 !== m0) { S.mats.set(x, m0); x.material = m1; } }));
    else { S.mats.forEach((m0, x) => { try { x.material = m0; } catch (e) { /* ignora */ } }); S.mats.clear(); }
  }
  /** luzes do modo (apagadas) — na cena antes do 1º desenho */
  function luzesDe(eng) {
    const T = eng.THREE || window.THREE; if (!T || !eng.scene) return null;
    let L = eng._vpd328; if (!L) { L = eng._vpd328 = { luz: new T.PointLight(0xfff4e0, 0, 1.6, 1.5), amb: new T.AmbientLight(0xfff8ee, 0) }; L.luz.userData.semPick = true; L.amb.userData.semPick = true; L.luz.castShadow = false; L.luz.userData.poolLuz = true; }   /* poolLuz: o pool de luzes (residencia-chunks.js) não a esconde nem a copia — o número de luzes nunca muda (achado: ao acender, ela virava candidata do pool, saía do desenho e o número caía de 7 para 6, recompilando a cena) */
    if (L.luz.parent !== eng.scene) eng.scene.add(L.luz); if (L.amb.parent !== eng.scene) eng.scene.add(L.amb);
    return L;
  }
  /** pré-compila, em segundo plano, a cópia de dois lados de cada material da cena */
  function preparar(eng) {
    if (!eng || eng._estudio3d || !eng.renderer || !eng._group) return; const T = eng.THREE || window.THREE; let P = PREPARO.get(eng);
    if (!P) { P = { feitos: new Set(), fila: [], t0: performance.now(), cena: new T.Scene() }; PREPARO.set(eng, P); }
    if (P.rodando) return; P.rodando = true;
    const juntar = () => { eng._group.traverse((x) => { if (!x.isMesh || x.isInstancedMesh || x.isSkinnedMesh || !x.geometry || !x.material || (x.userData && x.userData.dup328)) return; (Array.isArray(x.material) ? x.material : [x.material]).forEach((m) => { if (!m || m.side === T.DoubleSide || P.feitos.has(m.uuid)) return; P.feitos.add(m.uuid); P.fila.push({ m, g: x.geometry, x }); }); }); };
    const passo = (dl) => {
      if (!window.View3D || View3D._engine !== eng || !eng.renderer) { P.rodando = false; return; }
      if (!P.fila.length) juntar();
      if (!P.fila.length) { P.rodando = false; setTimeout(() => preparar(eng), 5000); return; }   /* cena nova/lotes novos: olha de novo daqui a pouco */
      const lim = performance.now() + (dl && dl.timeRemaining ? Math.max(2, Math.min(8, dl.timeRemaining() - 1)) : 4), ms = [];
      while (P.fila.length && ms.length < 12 && performance.now() < lim) { const it = P.fila.shift(); let r = it.x; while (r && r !== eng._group) r = r.parent; if (!r) { P.feitos.delete(it.m.uuid); continue; }   /* [379ª] o objeto saiu da cena enquanto esperava na fila: compilar a cópia do material já liberado deixava os dois na placa */ const me = new T.Mesh(it.g, duplo(T, it.m)); me.frustumCulled = false; P.cena.add(me); ms.push(me); }
      try { if (ms.length && eng.camera3) eng.renderer.compile(P.cena, eng.camera3, eng.scene); } catch (e) { /* segue */ }
      ms.forEach((me) => P.cena.remove(me));
      (window.requestIdleCallback || ((f) => setTimeout(f, 40)))(passo, { timeout: 1500 });
    };
    (window.requestIdleCallback || ((f) => setTimeout(f, 40)))(passo, { timeout: 1500 });
  }
  (function ganchoMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.setScene) { setTimeout(ganchoMotor, 400); return; } if (E.prototype._vpd328g) return; E.prototype._vpd328g = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { try { if (!this._estudio3d) luzesDe(this); } catch (e) { /* ignora */ } const r = s0.apply(this, arguments); try { const C = (window.MapConfig && MapConfig._cache) || {}; if (!this._estudio3d && C.verPorDentro325 !== false) setTimeout(() => preparar(this), 3000); } catch (e) { /* ignora */ } return r; };
  })();
  function nearPerto(eng, on) {
    if (on) { if (S.near === undefined) S.near = eng._clipNearOverride; eng._clipNearOverride = 0.01; }
    else if (S.near !== undefined) { eng._clipNearOverride = S.near; S.near = undefined; }
    try { if (eng.camera3) { eng.camera3.near = eng._clipNearOverride != null ? eng._clipNearOverride : 0.1; eng.camera3.updateProjectionMatrix(); } } catch (e) { /* ignora */ }
  }
  function entrar(V, eng, o, tipoPick) {
    S.o = o;
    if (tipoPick !== 'wall' && COM_INTERIOR.has(o.tipo)) { marcar(o, true); try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
    setTimeout(() => { if (S.o === o) doisLados(eng, o, true); }, 60);
    nearPerto(eng, true);
    try { Utils.toast('👁 Por dentro: ' + (tipoPick === 'wall' ? 'parede' : (o.nome || (window.ObjDet && ObjDet.REG[o.tipo] && ObjDet.REG[o.tipo].rotulo) || o.tipo)) + (COM_INTERIOR.has(o.tipo) ? ' — as peças de dentro aparecem' : ''), { duration: 2000 }); } catch (e) { /* ignora */ }
  }
  function sair(eng) {
    const o = S.o; S.o = null; doisLados(eng, o, false); nearPerto(eng, false);
    if (o && o._dentro323) { marcar(o, false); try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
  }
  /* [327ª] pedido verbatim: "Ao ver por dentro, deve ter um controle de luz (de apagado até totalmente aceso), quando estiver dentro do objeto.
     O valor do slider deve ser mantido até restaurar o padrão de fábrica. Deve haver um espelho deste controle em 'Configurações 3D'." —
     nível 0 (apagado: só a pouca luz do cenário que entra) a 1 (totalmente aceso: a lanterna forte e uma luz ambiente que ilumina tudo por igual).
     Guardado em MapConfig.luzDentro327 (o banco de configurações; só a restauração de fábrica, que troca o banco, volta ao padrão 0,35). */
  const nivelLuz = () => { const v = +(((window.MapConfig && MapConfig._cache) || {}).luzDentro327); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.35; };
  /* lanterna: dentro de uma caixa fechada a luz do cenário não entra — uma luz presa à câmera deixa ver as peças (força pelo controle de luz) */
  function lanterna(eng, on, c) {
    /* [328ª] as luzes já estão na cena desde o setScene (luzesDe): aqui só muda a intensidade (nunca o número de luzes) */
    const L = luzesDe(eng); if (!L) return;
    if (on) {
      const v = nivelLuz();
      L.luz.intensity = 4 * v; L.luz.distance = 1.2 + 3.8 * v; L.luz.position.set(c.x, c.y, c.z);
      L.amb.intensity = v > 0.5 ? (v - 0.5) * 2.4 : 0;   /* a metade de cima do controle soma uma luz ambiente: em 100 % tudo fica aceso por igual */
    } else { L.luz.intensity = 0; L.amb.intensity = 0; }
  }
  /* [327ª] o controle (aparece no canto da vista 3D só enquanto a câmera está dentro de um objeto) */
  function controleLuz(on) {
    let el = document.getElementById('vpd327-luz');
    if (!on) { if (el) el.style.display = 'none'; return; }
    const casa = document.querySelector('.view3d-wrap') || document.body;
    if (!el) {
      el = document.createElement('div'); el.id = 'vpd327-luz';
      el.style.cssText = 'position:absolute;left:50%;bottom:86px;transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:12px;background:rgba(15,20,32,.82);color:#e8eefc;font:12px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35);user-select:none';
      el.innerHTML = '<span title="Luz por dentro do objeto">💡 Luz por dentro</span><span style="opacity:.7">apagada</span><input type="range" min="0" max="100" step="1" style="width:150px" aria-label="Luz por dentro do objeto"><span style="opacity:.7">acesa</span><b style="min-width:36px;text-align:right"></b>';
      const r = el.querySelector('input'), b = el.querySelector('b');
      r.addEventListener('input', () => { const v = +r.value / 100; b.textContent = r.value + '%'; try { if (window.MapConfig) { MapConfig._cache = Object.assign(MapConfig._cache || {}, { luzDentro327: v }); clearTimeout(el._t); el._t = setTimeout(() => MapConfig.set({ luzDentro327: v }), 250); } } catch (e) { /* ignora */ } });
      ['pointerdown', 'keydown', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    }
    if (el.parentElement !== casa) casa.appendChild(el);
    if (getComputedStyle(casa).position === 'static') el.style.position = 'fixed';
    const r = el.querySelector('input'), pct = Math.round(nivelLuz() * 100);
    if (document.activeElement !== r && +r.value !== pct) { r.value = pct; }
    el.querySelector('b').textContent = r.value + '%';
    el.style.display = 'flex';
  }
  function quadro() {
    const V = V3(), eng = V && V._engine; if (!eng || !V._map || !V._camera) return;
    if (S.o) lanterna(eng, true, V._camera); else if (eng._vpd328 && (eng._vpd328.luz.intensity || eng._vpd328.amb.intensity)) lanterna(eng, false);
    controleLuz(!!S.o && !!document.querySelector('.view3d-wrap') && document.querySelector('.view3d-wrap').offsetParent !== null);   /* [327ª] */
    const ag = performance.now(); if (ag - S.ult < 160) return; S.ult = ag;
    const c = V._camera, C = (window.MapConfig && MapConfig._cache) || {};
    /* [325ª] opcional (Configurações 3D › 👁 Olhar por dentro dos objetos, padrão ligado); "só voando" também é uma opção (padrão ligada) */
    if (C.verPorDentro325 === false || (C.verPorDentroSoVoando325 !== false && V._gravityEnabled !== false) || S.desligado) { if (S.o) sair(eng); return; }
    if (S.o) {   /* ainda dentro? */
      const n = nosDe(eng, S.o.id), p = n.length ? pickDe(n[0]) : null;
      if (p && dentroDoPick(p, c.x, c.y, c.z)) { if (!S.mats.size) doisLados(eng, S.o, true); return; }
      sair(eng);
    }
    /* [325ª] "quaisquer que sejam, tv, rádio, viga, piso, gabinete, parede (mesmos finas) etc" — qualquer nó da cena com caixa de seleção
       (objeto OU parede) que contenha a câmera; o teste é só nos nós cujo centro está perto */
    const filhos = (eng._group && eng._group.children) || [];
    for (const n of filhos) {
      let p = PCACHE.get(n); if (p === undefined) { p = pickDe(n) || null; PCACHE.set(n, p); } if (!p || !p.ref || (p.type !== 'object' && p.type !== 'wall')) continue;
      /* [378ª] "Faça vários prédios de cinema, salas de cinema.": num prédio em que se anda por dentro, voar no saguão ligava este modo no prédio
         inteiro (os dois lados de cada parede, corte da câmera em 1 cm e a lanterna) e as paredes encostadas umas nas outras piscavam. O tipo que já
         tem o interior feito avisa com interiorProprio e fica de fora. */
      if (p.type === 'object' && window.ObjDet && ObjDet.REG[p.ref.tipo] && ObjDet.REG[p.ref.tipo].interiorProprio) continue;
      const ce = p.center || p.pos, h = p.obb && p.obb.half; if (!ce || !h) continue;
      const raio = Math.hypot(h.x || 0, h.z != null ? h.z : (h.x || 0)) + 0.3; if (Math.abs(ce.x - c.x) > raio || Math.abs(ce.z - c.z) > raio) continue;
      if (dentroDoPick(p, c.x, c.y, c.z)) { entrar(V, eng, p.ref, p.type); return; }
    }
  }

  /* ─────────────── interior do rádio (todos os modelos) ─────────────── */
  function radioInterior(P, c, m, k) {
    const { K } = c, o = c.obj || {}, lig = !!(o.receptor && o.receptor.ligado), w = m.w * 0.86, d = m.d * 0.8, h = m.h, y0 = 0.012;
    const verde = K.plastico(0x1f5a35, 0.75), fenol = K.plastico(0x7a5c3a, 0.8), aco = K.metal(0x9aa0a6, 0.45), preto = K.plastico(0x111214, 0.6), cobre = K.metal(0xb4632e, 0.35);
    const op = { semArred: true };
    const placaH = Math.min(0.0016, h * 0.02);
    if (k === 'valvulado') {
      P.caixa(w, 0.004, d * 0.85, 0, h * 0.08, -d * 0.05, aco, op);   /* chassi de aço */
      [-0.13, -0.06, 0.01, 0.08].forEach((x, i) => { const hh = 0.07 + (i % 2) * 0.015; P.cil(0.012, 0.012, hh, x * w / 0.43, h * 0.08 + hh / 2, -d * 0.18, K.vidro(0xd7e3e8, 0.35), { seg: 14 }); P.cil(0.007, 0.007, hh * 0.6, x * w / 0.43, h * 0.08 + hh * 0.35, -d * 0.18, K.metal(0x6b7280, 0.5), { seg: 10 }); P.cil(0.0025, 0.0025, 0.01, x * w / 0.43, h * 0.08 + hh * 0.7, -d * 0.18, lig ? K.emissor(0xff7a1a, 2.4) : K.plastico(0x3a2a20, 0.6), { seg: 8 }); });   /* válvulas (vidro, placa, filamento) */
      P.caixa(0.06, 0.05, 0.045, w * 0.33, h * 0.08 + 0.027, -d * 0.2, K.metal(0x55595d, 0.5), op);   /* transformador de força */
      P.caixa(0.08, 0.05, 0.05, w * 0.05, h * 0.08 + 0.027, d * 0.15, K.metal(0xc0c5cb, 0.3), op);   /* capacitor variável (as placas) */
      for (let i = 0; i < 6; i++) P.caixa(0.002, 0.04, 0.045, w * 0.05 - 0.03 + i * 0.012, h * 0.08 + 0.025, d * 0.15, K.metal(0xe5e7eb, 0.25), op);
      [-0.18, 0.18].forEach((x) => P.caixa(0.022, 0.035, 0.022, x * w / 0.43, h * 0.08 + 0.02, d * 0.05, K.metal(0xb8bdc4, 0.35), op));   /* transformadores de FI (latas) */
      P.cil(0.075, 0.03, 0.04, -w * 0.2, h * 0.5, d * 0.32, preto, { rx: Math.PI / 2, seg: 22 }); P.cil(0.022, 0.022, 0.02, -w * 0.2, h * 0.5, d * 0.32 - 0.035, K.metal(0x6b7280, 0.5), { rx: Math.PI / 2, seg: 16 });   /* alto-falante + ímã */
      P.cil(0.004, 0.004, w * 0.6, 0, h * 0.85, -d * 0.35, K.plastico(0x2b2b2b, 0.6), { rz: Math.PI / 2, seg: 8 });   /* antena de quadro / fio */
      return;
    }
    /* transistorizados: placa de circuito impresso + componentes */
    P.caixa(w * 0.92, placaH, d * 0.75, 0, h * 0.12, -d * 0.05, verde, op);
    P.cil(Math.min(0.006, d * 0.08), Math.min(0.006, d * 0.08), w * 0.6, 0, h * 0.75, -d * 0.3, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 10 });   /* bastão de ferrite (AM) */
    for (let i = 0; i < 6; i++) P.cil(Math.min(0.0065, d * 0.085) + 0.0005, Math.min(0.0065, d * 0.085) + 0.0005, 0.004, -w * 0.12 + i * 0.006, h * 0.75, -d * 0.3, cobre, { rz: Math.PI / 2, seg: 10 });
    const cv = Math.min(0.03, d * 0.4); P.caixa(cv, cv * 0.8, cv, w * 0.25, h * 0.12 + cv * 0.4, -d * 0.1, K.plastico(0xe5e7eb, 0.3), op);   /* capacitor variável (plástico) */
    [-0.2, -0.1, 0.0].forEach((x) => P.caixa(0.008, 0.01, 0.008, x * w, h * 0.12 + 0.006, d * 0.1, K.metal(0xb8bdc4, 0.35), op));   /* FI */
    [[-0.3, 0.008, 0.016], [0.1, 0.005, 0.012], [0.32, 0.006, 0.014]].forEach(([x, r, hh]) => P.cil(r, r, hh, x * w, h * 0.12 + hh / 2, d * 0.15, K.plastico(0x1d3f8a, 0.4), { seg: 12 }));   /* eletrolíticos */
    P.caixa(0.012, 0.004, 0.008, w * 0.05, h * 0.12 + 0.003, d * 0.18, preto, op);   /* CI do rádio */
    const rf = Math.min(h * 0.32, m.w * 0.18); P.cil(rf, rf * 0.35, rf * 0.5, -w * 0.32, h * 0.5, d * 0.35, preto, { rx: Math.PI / 2, seg: 22 });   /* alto-falante */
    P.cil(rf * 0.32, rf * 0.32, rf * 0.3, -w * 0.32, h * 0.5, d * 0.35 - rf * 0.4, K.metal(0x6b7280, 0.5), { rx: Math.PI / 2, seg: 16 });   /* ímã */
    if (k === 'tres_em_um' || k === 'radio_cd_portatil') {
      /* CD: disco no prato + carrinho do laser no trilho */
      const yc = k === 'tres_em_um' ? h * 0.62 : h * 0.9;
      P.cil(0.06, 0.06, 0.0012, 0, yc, -d * 0.1, K.metal(0xe5e7eb, 0.12), { seg: 40 }); P.cil(0.012, 0.012, 0.006, 0, yc - 0.004, -d * 0.1, preto, { seg: 16 });
      P.caixa(0.004, 0.003, 0.08, 0.035, yc - 0.006, -d * 0.1, aco, op); P.caixa(0.014, 0.006, 0.012, 0.035, yc - 0.004, -d * 0.1 + 0.02, preto, op); P.esfera(0.002, 0.035, yc - 0.0005, -d * 0.1 + 0.02, K.emissor(0xef4444, 1.5), { seg: 8, segV: 6 });   /* laser */
      /* fita: cabeçote, cabrestante e rolete atrás da porta */
      const xf = k === 'radio_cd_portatil' ? -m.w * 0.18 : 0, yf = h * 0.36;
      P.caixa(0.012, 0.012, 0.008, xf, yf, d * 0.3, K.metal(0xd1d5db, 0.2), op); P.cil(0.002, 0.002, 0.018, xf + 0.025, yf, d * 0.3, K.metal(0xe5e7eb, 0.2), { seg: 8 }); P.cil(0.006, 0.006, 0.012, xf + 0.034, yf, d * 0.3 + 0.006, K.borracha(0x111111), { seg: 14 });
      [-1, 1].forEach((s) => P.cil(0.004, 0.004, 0.014, xf + s * 0.021, yf, d * 0.2, K.plastico(0xf3f4f6, 0.4), { seg: 10 }));   /* eixos dos carretéis */
      P.cil(0.012, 0.012, 0.03, w * 0.35, h * 0.3, -d * 0.25, K.metal(0x6b7280, 0.4), { rz: Math.PI / 2, seg: 14 });   /* motor */
    }
  }
  function instalarRadio() {
    const D = window.ObjDet && ObjDet.REG && ObjDet.REG['radio-receptor']; if (!D || !D.modelos) return false;
    Object.keys(D.modelos).forEach((k) => { const m = D.modelos[k]; if (!m || m._dentro323 || typeof m.build !== 'function') return; const b0 = m.build; m._dentro323 = true; m.build = function (P, c) { const r = b0.call(this, P, c); try { if (c && c.obj && c.obj._dentro323) radioInterior(P, c, m, k); } catch (e) { console.warn('[VerPorDentro] rádio', e); } return r; }; });
    return Object.keys(D.modelos).length >= 6;
  }
  (function ligar() {
    const E = window.EnvironmentTimeSystem; let ok = false;
    if (E && E.porQuadro && !E._dentro323) { E._dentro323 = true; E.porQuadro.push(() => { try { quadro(); } catch (e) { /* nunca derruba o laço */ } }); }
    ok = !!(E && E._dentro323) && instalarRadio();
    if (!ok) setTimeout(ligar, 800);
  })();
  window.VerPorDentro = { S, entrar, sair, radioInterior, desligar(v) { S.desligado = !!v; } };
})();
