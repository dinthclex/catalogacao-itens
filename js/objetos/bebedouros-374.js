/* ============================================================================================================================================
 * js/objetos/bebedouros-374.js — [374ª rodada, lote G] ÁGUA, COPO, ENTRADA/DRENO, ENERGIA E SOM DOS BEBEDOUROS (window.Bebedouros374)
 *
 * Pedido (verbatim): "Sobre os bebedouros (os 3 cinza com serpentina atrás), na parte de cima deles, na parte que entra para dentro (ficando um
 * pouco mais baixo para não escorrer água para os lados) está com as faces invertidas. E, dependendo do ângulo que se olha, parece tudo uma
 * única superfície, sem ter esse desnível para represar a água. Deve ser possível abrir e fechar a água que sai pela bica do bebedouro. Deve ser
 * possível ligar os tubos do bebedouro em canos e conexões de água e esgoto (o tubo que vem a água e o tubo que sai a água que cai da bica). Deve
 * ser possível ligá-lo à energia elétrica. Tudo por meio da interação. Ele deve ter o som de funcionamento do sistema de gelar a água. Todos os
 * bebedouros deve ser possível abrir e fechar a água e com um copo."
 *
 * O que este módulo dá aos construtores dos bebedouros (js/objetos/objetos-369.js e js/objetos/od-copa-clima.js):
 *   • botao(P, K, o): botão/alavanca da água como PARTE MÓVEL do objeto (E ou duplo clique abre/fecha; chave 'torneira:…') — mesmo sistema das
 *     torneiras das pias (js/objetos/pias-363.js: PiaKit363), então a água corre enquanto o botão está apertado/aberto;
 *   • agua(P, o): o fio de água da bica até a cuba/bandeja (ou até a boca do copo), a lâmina no fundo, o redemoinho no ralo — só existe com a
 *     ENTRADA de água ligada;
 *   • copo(P, K, o): um copo de plástico debaixo de uma bica: enche enquanto aquela água corre (até a borda) e E no copo = beber (esvazia);
 *   • estado(obj): { entrada, dreno, energia } em obj.beb374 (padrão: tudo ligado). Pela interação (E mirando o bebedouro): ligar/desligar a
 *     entrada de água no registro, o dreno no esgoto (ralo) e o cabo na tomada — as mangueiras e o cabo aparecem ligados ou soltos;
 *   • depois(g, obj): liga as águas (PiaKit363.ligar), o enchimento do copo e o SOM do compressor (ronco baixo, 3D, só com energia, que liga e
 *     desliga em ciclos como o termostato de verdade: 40 s ligado, 25 s parado).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Bebedouros374) return;
  const TIPOS = { bebedouro369: true, bebedouro: true };
  /* o que cada modelo tem: 'rede' = registro na parede + mangueira; 'galao' = galão de 20 L em cima; dreno = mangueira até o ralo do chão */
  const INFO = {
    bebedouro369: { coluna: { rede: 1, dreno: 1 }, colunaDupla: { rede: 1, dreno: 1 }, garrafao: { galao: 1 }, parede: { rede: 1, dreno: 1 }, bancada: { rede: 1 }, industrial: { rede: 1, dreno: 1 } },
    bebedouro: { garrafao: { galao: 1 }, industrial_inox: { rede: 1, dreno: 1 }, purificador: { rede: 1 } },
  };
  function info(obj) { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[obj.tipo], m = (R && R.modelos && R.modelos[obj.modelo]) ? obj.modelo : (R && R.padrao); return ((INFO[obj.tipo] || {})[m]) || { rede: 1 }; }
  const PK = () => window.PiaKit363;
  function estado(obj) { const s = (obj && obj.beb374) || {}; return { entrada: s.entrada !== false, dreno: s.dreno !== false, energia: s.energia !== false }; }

  /** botão/alavanca móvel da água. o: { x, y, z, chave, cor, forma: 'botao'|'alavanca'|'caixa', dz (frente: +1/−1), curso, rotulos, tam } */
  function botao(P, K, o) {
    const ch = 'torneira:' + (o.chave || 'agua'), dz = o.dz || 1, mat = K.plastico(o.cor == null ? 0x2e6bd8 : o.cor, 0.3);
    const mv = { chave: ch, tipo: 'gaveta', curso: o.curso || [0, 0, -0.004 * dz], rotulos: o.rotulos || ['apertar (abrir a água)', 'soltar (fechar a água)'] };
    P.sub(o.x, o.y, o.z, { movel: mv }, (Q) => {
      if (o.forma === 'alavanca') { Q.caixa(0.012, 0.045, 0.01, 0, -0.018, 0.012 * dz, mat, { r: 0.004 }); Q.cil(0.006, 0.006, 0.02, 0, 0.003, 0, K.cromo(), { seg: 10, rx: Math.PI / 2 }); }
      else if (o.forma === 'caixa') Q.caixa(o.tam || 0.03, o.tam ? o.tam * 1.1 : 0.035, 0.04, 0, 0, 0, mat, { r: 0.008 });
      else Q.cil(o.tam || 0.012, o.tam || 0.012, 0.006, 0, 0, 0, mat, { seg: 16, rx: Math.PI / 2 });
    });
    return ch;
  }
  /** a água de uma bica. o: { chave (a do botão, sem 'torneira:'), boca {x,y,z}, yFundo, cx, cz, rx, rz, rF } */
  function agua(P, o) {
    if (!PK() || !PK().agua) return;
    PK().agua(P, { chave: 'torneira:' + o.chave, boca: o.boca, yFundo: o.yFundo, cx: o.cx == null ? o.boca.x : o.cx, cz: o.cz == null ? o.boca.z : o.cz, rx: o.rx || 0.05, rz: o.rz || 0.05, rF: o.rF || 0.012 });
  }
  /** copo de plástico (parede fina, aberto em cima) com o nível de água; o: { x, y (base), z, chave (a bica que o enche), h, r } */
  function copo(P, K, o) {
    const T = P.T, h = o.h || 0.085, r = o.r || 0.034, CC = window.CatalogoCasa;
    const pf = CC && CC.paredeFina ? CC.paredeFina([[r * 0.78, 0], [r, h]], 0.0012, 0.0015) : [[0, 0], [r * 0.78, 0], [r, h], [r - 0.0012, h], [r * 0.78 - 0.0012, 0.0015], [0, 0.0015]];
    P.torno(pf, o.x, o.y, o.z, K.vidro(0xf2f7fb, 0.35), { seg: 24, parte: 'copo374' });
    /* a água no copo: tronco de cone cujo topo acompanha a parede do copo (o raio cresce com a altura) — os vértices de cima são
       recalculados só quando o nível muda */
    const r0 = r * 0.78 - 0.0016, r1 = r - 0.0016, nv = new T.CylinderGeometry(r1, r0, 1, 20, 1, false); nv.translate(0, 0.5, 0);
    const m = P.add(nv, new T.MeshStandardMaterial({ color: 0xcfe9fb, transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false }), o.x, o.y + 0.0016, o.z, { solta: true, parte: 'copoNivel374' });
    if (m) { m.userData.copo374 = { chave: 'torneira:' + o.chave, chaves: (o.chaves || [o.chave]).map((k) => 'torneira:' + k), hMax: h - 0.006, r0, r1, H: h, orig: nv.attributes.position.array.slice() }; m.visible = false; m.renderOrder = 3; m.userData.semAssar = true;
      /* nasce achatado (1 mm): se algum sistema do 3D religar a visibilidade de todas as malhas, não aparece um cilindro de 1 m saindo do copo */
      nivel(m, m.userData.copo374, 0.001); m.castShadow = false; m.receiveShadow = false; }
  }

  /* nível h (m) da água do copo: anel de cima sobe a h com o raio da parede naquela altura */
  function nivel(m, c, h) {
    const pa = m.geometry.attributes.position, a = pa.array, o = c.orig, f = (c.r0 + (c.r1 - c.r0) * Math.min(1, h / c.H)) / c.r1;
    for (let i = 0; i < a.length; i += 3) { if (o[i + 1] > 0.5) { a[i] = o[i] * f; a[i + 1] = h; a[i + 2] = o[i + 2] * f; } }
    pa.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
  /* ── por quadro: enche o copo enquanto a bica dele corre ── */
  const COPOS = new Set(); const NIV = new Map();   /* obj.id → nível (m), em memória */
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._copo374) return; E._copo374 = true;
    E.porQuadro.push((dt) => {
      if (!COPOS.size) return; dt = Math.min(dt || 0.016, 0.25);
      COPOS.forEach((C) => {
        let p = C.m; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { COPOS.delete(C); return; }
        let k = 0; C.alavs.forEach((a) => { k = Math.max(k, Math.min(1, a.userData.odMovel.k || 0)); }); const id = C.id;
        let h = NIV.get(id) || 0; const h0 = h; if (k > 0.03) h = Math.min(C.cfg.hMax, h + 0.025 * k * dt);   /* ≈ 2,5 cm/s com a água toda aberta */
        if (h !== h0) NIV.set(id, h);
        const vis = h > 0.0008; if (C.m.visible !== vis) C.m.visible = vis;
        if (vis && C.hDes !== h) { C.hDes = h; nivel(C.m, C.cfg, h); }
      });
    });
  }
  /* ── som do compressor (ronco baixo, ciclo do termostato) ── */
  const SONS = new Map();
  function som(obj, liga) {
    const AM = window.AudioManager, SY = window.AudioSynthesizer, id = 'beb374:' + obj.id;
    if (!liga) { if (SONS.has(id)) { try { AM && AM.remover(id); } catch (e) { /* ignora */ } SONS.delete(id); } return; }
    if (SONS.has(id) || !AM || !AM.createSpatialSource || !SY || !SY.maquina) return;
    try {
      const fid = AM.createSpatialSource(obj.id, (ctx, dest) => SY.maquina(ctx, dest, { tipo: 'chiller', vol: 0.5 }), { id, cat: 'maquinas', continuo: true, vol: 0.16, distMax: 9, rotulo: '🚰 compressor do bebedouro' });
      if (fid) SONS.set(id, { t0: performance.now() });
    } catch (e) { /* ignora */ }
  }
  /* o ciclo do termostato: 40 s ligado, 25 s parado (só com energia) */
  setInterval(() => {
    const AM = window.AudioManager; if (!AM || !AM.fontes) return; const t = performance.now();
    SONS.forEach((s, id) => { const f = AM.fontes.get(id); if (!f) { SONS.delete(id); return; } const ciclo = ((t - s.t0) / 1000) % 65, liga = ciclo < 40; try { if (f.audio && f.audio.gain) f.audio.gain.gain.setTargetAtTime(liga ? 1 : 0.0001, f.audio.context.currentTime, 0.8); } catch (e) { /* ignora */ } });
  }, 2000);

  /** chamado no `depois` do modelo: água, copos e som */
  function depois(g, obj) {
    try { if (PK() && PK().ligar) PK().ligar(g); } catch (e) { /* ignora */ }
    const tor = {}; g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (mv && /^torneira/.test(mv.chave)) tor[mv.chave] = x; });
    g.traverse((x) => { const c = x.userData && x.userData.copo374; if (!c) return; COPOS.add({ m: x, cfg: c, alavs: c.chaves.map((k) => tor[k]).filter(Boolean), id: (obj ? obj.id : '?') + '|' + c.chave }); });
    gancho();
    /* o som só para o objeto que está no mapa aberto no Ver em 3D (as miniaturas da Galeria também passam por aqui) */
    if (obj) { const st = estado(obj); setTimeout(() => { const V = window.View3D, noMapa = !!(V && V._engine && V._map && (V._map.objects || []).some((x) => x.id === obj.id)); som(obj, st.energia && noMapa); }, 50); }
  }

  /* ── interação: entrada, dreno, energia, beber ── */
  function gravar(o, patch) {
    const I = window.Interacao, novo = Object.assign({}, o.beb374 || {}, patch);
    const extra = (o.tipo === 'bebedouro369') ? { beb369: Object.assign({}, o.beb369 || {}, { mangueiras: true }) } : {};
    if (I && I.gravarObj) I.gravarObj(o.id, Object.assign({ beb374: novo }, extra)); else { o.beb374 = novo; Object.assign(o, extra); }
    try { const V = window.View3D; if (V && V._engine && V._engine.rebuildObjectIncremental) { const alvo = (V._map && V._map.objects || []).find((x) => x.id === o.id) || o; if (V._engine.rebuildObjectIncremental(alvo) === false && V._rebuildScene) V._rebuildScene(); } } catch (e) { /* ignora */ }
    if ('energia' in patch) som(o, !!patch.energia);
  }
  const toast = (m) => { try { Utils.toast(m, { type: 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  (function reg(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 300) setTimeout(() => reg(n + 1), 300); return; } if (I._beb374) return; I._beb374 = true;
    const alvoBeb = (m) => (m && m.obj && TIPOS[m.obj.tipo] && m.dist < 2.6 && !m.movel && !/^copo/.test(m.parte || '') ? m.obj : null);   /* mirando o botão: só apertar; mirando o copo: beber */
    I.registrar({ id: 'beb374-beber', prioridade: 26, alvo(m) { if (!m || m.parte !== 'copo374' && m.parte !== 'copoNivel374') return null; const o = alvoBeb(m); if (!o) return null;
      return { rotulo: 'beber a água do copo', executar: () => { let n = 0; NIV.forEach((v, k) => { if (k.indexOf(o.id + '|') === 0 && v > 0) { NIV.set(k, 0); n++; } }); toast(n ? '🥤 Copo vazio — aperte o botão da bica para encher de novo.' : '🥤 O copo está vazio: aperte o botão da bica sobre ele.'); } }; } });
    I.registrar({ id: 'beb374-entrada', prioridade: 8, alvo(m) { const o = alvoBeb(m); if (!o) return null; const st = estado(o);
      if (info(o).galao) return { rotulo: st.entrada ? 'tirar o galão (vazio)' : 'pôr um galão cheio de 20 L', executar: () => { gravar(o, { entrada: !st.entrada }); toast(st.entrada ? '🫙 Galão retirado: as torneiras ficam secas.' : '💧 Galão cheio encaixado.'); } };
      return { rotulo: st.entrada ? 'desligar a entrada de água (fechar o registro e soltar a mangueira)' : 'ligar a entrada de água (mangueira no registro e abrir)', executar: () => { gravar(o, { entrada: !st.entrada }); toast(st.entrada ? '🚱 Entrada de água desligada: as bicas ficam secas.' : '🚰 Entrada de água ligada no registro da parede.'); } }; } });
    I.registrar({ id: 'beb374-dreno', prioridade: 7, alvo(m) { const o = alvoBeb(m); if (!o || !info(o).dreno) return null; const st = estado(o);
      return { rotulo: st.dreno ? 'soltar o dreno do esgoto' : 'ligar o dreno no esgoto (ralo do chão)', executar: () => { gravar(o, { dreno: !st.dreno }); toast(st.dreno ? '⚠️ Dreno solto: a água que cai na cuba não tem para onde ir.' : '✅ Dreno ligado ao ralo (esgoto).'); } }; } });
    I.registrar({ id: 'beb374-energia', prioridade: 6, alvo(m) { const o = alvoBeb(m); if (!o) return null; const st = estado(o);
      return { rotulo: st.energia ? 'tirar o plugue da tomada (desliga a refrigeração)' : 'ligar o plugue na tomada (refrigeração)', executar: () => { gravar(o, { energia: !st.energia }); toast(st.energia ? '🔌 Bebedouro desligado da tomada: a água deixa de ser gelada.' : '🔌 Bebedouro ligado: o compressor gela a água (ouve-se o ronco de vez em quando).'); } }; } });
  })(0);
  /* sair do 3D: os sons param (o AudioManager já para as fontes fora do 3D; aqui só esquece) */
  setInterval(() => { if (!(window.View3D && View3D._engine && View3D._container && View3D._container.isConnected) && SONS.size) { SONS.forEach((s, id) => { try { window.AudioManager && AudioManager.remover(id); } catch (e) { /* ignora */ } }); SONS.clear(); } }, 3000);

  window.Bebedouros374 = { estado, info, botao, agua, copo, depois, som, nivel, TIPOS, INFO, _niv: NIV };
})();
