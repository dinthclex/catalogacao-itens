/* =====================================================================================================================
 * js/objetos/fogo-fosforo.js — [293ª rodada, 26/10/2026] FÓSFORO + FOGO NO BOTIJÃO
 *
 * Pedido (verbatim): "Caixa de fósforos, fósforo. Deve ser possível colocar fogo no botijão, fazendo parar de pegar fogo ao desligar a válvula."
 *
 *  • FÓSFORO (objeto novo 'fosforo', item de mão): palito de segurança de 47 mm (pinus, 2 × 2 mm) com cabeça vermelha; aceso (chama) ou
 *    queimado (cabeça preta, ponta carbonizada). Um fósforo de 47 mm queima ~20 s.
 *  • CAIXA DE FÓSFOROS (a de sempre, 'fosforos'): agora conta os palitos (40). Com a caixa na mão, R tira um fósforo e RISCA na lixa: a
 *    caixa volta para onde estava (com um palito a menos) e o fósforo aceso fica na mão. Com a gaveta aberta, E na gaveta pega um fósforo.
 *    Fósforo apagado na mão: R risca (precisa de uma caixa a até 3 m — o fósforo de segurança só acende na lixa da caixa); aceso: R apaga.
 *  • FOGO NO BOTIJÃO: com o fósforo aceso na mão, mire o regulador de um botijão com o REGISTRO ABERTO e aperte E — o gás pega fogo
 *    (sem mangueira: jato de chama no bico de saída; ligado ao fogão: chama na rosca do regulador, como num vazamento). A chama gasta o gás
 *    (vazão máxima do regulador de baixa pressão, 2 kg/h). FECHAR O REGISTRO (E no botijão, ou o botão do painel) corta o gás e a chama
 *    APAGA; o gás acabando também apaga. O estado fica gravado no botijão (gas.fogo).
 *  • A chama é feita de partículas aditivas (window.ParticleEmitter, 1 chamada de desenho para todas as chamas) + fumaça leve — sem luz
 *    nova na cena (uma luz a mais mudaria o nº de luzes e recompilaria todos os shaders).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet, CC = window.CatalogoCasa;
  if (!OD || !CC) return;
  const DUR = 20000, KG_H_FOGO = 2.0;
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2400 }); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;
  const ElG = () => window.Eletrodomesticos;
  const baseDe = (map, o) => (window.Mapping && Mapping.yGlobalObjeto ? Mapping.yGlobalObjeto(map, o) : (o.piso || 0) * ((map && map.alturaPiso) || 2.8) + (o.elevacao || 0));
  const aMundo = (o, lx, lz) => { const a = o.angulo || 0; return { x: o.x + lx * Math.cos(a) - lz * Math.sin(a), z: o.y + lx * Math.sin(a) + lz * Math.cos(a) }; };
  const gravar = (o, patch) => { try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); } };

  /* ─────────────── o fósforo ─────────────── */
  function fosforo(P, c) {
    const { K } = c, o = c.obj || {}, queimado = !!o.queimado && !o.aceso, mad = K.madeira(0xe2c38c), cab = K.plastico(queimado ? 0x1c1917 : 0xb91c1c, 0.7);
    if (queimado) { P.caixa(0.03, 0.002, 0.002, -0.0085, 0.001, 0, mad); P.caixa(0.014, 0.0017, 0.0017, 0.0135, 0.001, 0, K.plastico(0x292524, 0.9)); }   /* o terço da ponta carbonizado */
    else P.caixa(0.044, 0.002, 0.002, -0.0015, 0.001, 0, mad);
    P.esfera(0.0021, 0.0215, 0.0011, 0, cab, { sx: 1.5, seg: 10, segV: 6 });
    if (o.aceso) P.esfera(0.0016, 0.0222, 0.0016, 0, K.led(0xffb020), { seg: 8, segV: 6 });   /* brasa da cabeça (a chama são partículas) */
  }
  CC.reg('fosforo', { rotulo: 'Fósforo (palito de segurança)', icone: '🔥', cat: 'casa', mao: true, nomeMao: 'o fósforo', modelos: {
    palito: { rotulo: 'Palito de fósforo de segurança 47 mm', info: 'Na mão: R risca/apaga · aceso, E no regulador de um botijão aberto põe fogo no gás', w: 0.047, d: 0.004, h: 0.004, build: fosforo },
  } });

  /* ─────────────── partículas (chamas e fumaça) ─────────────── */
  function fx(E) {
    const T = E.THREE || window.THREE; if (!T || !window.ParticleEmitter || !E.scene) return null;
    let F = E._fogoFosforo;
    if (!F) {
      F = E._fogoFosforo = {
        chama: new ParticleEmitter(T, { max: 1400, gravidade: 2.6, arrasto: 3, tam: 0.035, cresce: -0.65, corA: 0xffd27a, corB: 0xff4a10, vida: 0.45, aditivo: true, alfa: 0.9, nome: 'chamas-fogo' }),
        fumaca: new ParticleEmitter(T, { max: 500, gravidade: 0.5, arrasto: 0.8, tam: 0.07, cresce: 2.2, corA: 0x4b4b4b, corB: 0x6b6b6b, vida: 2.4, alfa: 0.22, nome: 'fumaca-fogo' }),
        resto: { chama: 0, fumaca: 0 }, cor: { azul: new T.Color(0x6aa8ff), brasa: new T.Color(0xffa040) },
      };
      F.chama.pontos.renderOrder = 6; F.fumaca.pontos.renderOrder = 5;
    }
    [F.fumaca.pontos, F.chama.pontos].forEach((p) => { if (p.parent !== E.scene) E.scene.add(p); });
    return F;
  }
  function emitir(F, qual, taxa, dt, pos, vel, esp, opc) { F.resto[qual] += taxa * dt; const n = Math.floor(F.resto[qual]); if (n <= 0) return; F.resto[qual] -= n; F[qual].emitir(n, pos, vel, esp, opc); }

  /* ─────────────── botijão: onde sai o gás ─────────────── */
  const MODS = { p13: { r: 0.18, h: 0.47, hs: 0.07 }, p13_leve: { r: 0.18, h: 0.47, hs: 0.07 }, p45: { r: 0.185, h: 1.29, hs: 0.1 } };
  function pontoGas(map, b) {
    const md = MODS[(OD.modeloDe && OD.modeloDe(b)) || 'p13'] || MODS.p13, yT = md.hs * 0.6 + (md.h - md.hs - md.r * 0.9) + md.r * 0.55, base = baseDe(map, b);
    let ligado = false; try { const L = ElG() && ElG().ligacoes ? ElG().ligacoes(map) : null; if (L) L.forEach((lg) => { if (lg.b && lg.b.id === b.id) ligado = true; }); } catch (e) { /* ignora */ }
    if (ligado) { const p = aMundo(b, 0, 0); return { x: p.x, y: base + yT + 0.03, z: p.z, jato: null, ligado }; }   /* vazamento na rosca válvula/regulador */
    const p = aMundo(b, 0.083, 0), a = b.angulo || 0;
    return { x: p.x, y: base + yT + 0.055, z: p.z, jato: { x: Math.cos(a), z: Math.sin(a) }, ligado };
  }
  const estGas = (b) => (ElG() && ElG().estGas ? ElG().estGas(b) : Object.assign({ nivel: 13, valvula: 'aberta' }, b.gas || {}));

  /* ─────────────── por quadro ─────────────── */
  const Q = { lista: [], t: 0, salvar: 0 };
  function quadro(dt, view, E) {
    if (!E || !E.scene || !view || !view._map) return;
    const map = view._map, agora = performance.now(), cam = view._camera;
    if (agora - Q.t > 500) { Q.t = agora; Q.lista = (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'botijao-gas', 'fosforo') : (map.objects || [])).filter((o) => (o.tipo === 'botijao-gas' && o.gas && o.gas.fogo) || (o.tipo === 'fosforo' && o.aceso)); }
    const M = window.MaoItens, mao = M && M._m && M._m.tipo === 'fosforo' && M._m.dados && M._m.dados.aceso ? M._m : null;
    if (!Q.lista.length && !mao) { const F0 = E._fogoFosforo; if (F0 && (F0.chama.vivos || F0.fumaca.vivos)) { F0.chama.update(dt); F0.fumaca.update(dt); } return; }
    const F = fx(E); if (!F) return;
    try { const cv = E.renderer && E.renderer.domElement, fov = E.camera3 && E.camera3.fov; if (cv) { F.chama.ajustarTela(cv.height, fov); F.fumaca.ajustarTela(cv.height, fov); } } catch (e) { /* ignora */ }
    const perto = (x, z) => !cam || Math.hypot(x - cam.x, z - cam.z) < 60;
    Q.salvar += dt;
    Q.lista.forEach((o) => {
      if (o.tipo === 'botijao-gas') {
        const g = estGas(o);
        if (g.valvula === 'fechada' || !(g.nivel > 0)) { const vazio = !(g.nivel > 0); gravar(o, { gas: Object.assign({}, g, { fogo: false }) }); Q.t = 0; if (vazio) toast('🛢️ O gás acabou — o fogo do botijão apagou.'); return; }
        g.nivel = Math.max(0, g.nivel - KG_H_FOGO * dt * ((ElG() && ElG().GAS && ElG().GAS.vel) || 1) / 3600); o.gas = g;
        if (Q.salvar > 5) gravar(o, { gas: Object.assign({}, g, { nivel: +g.nivel.toFixed(4) }) });
        const p = pontoGas(map, o); if (!perto(p.x, p.z)) return;
        const fl = 0.75 + 0.25 * Math.sin(agora / 70 + o.x * 3) * Math.sin(agora / 113);
        if (p.jato) { emitir(F, 'chama', 520 * fl, dt, p, { x: p.jato.x * 1.6, y: 0.9, z: p.jato.z * 1.6 }, 0.35, { jit: 0.012, tam: 0.05 }); emitir(F, 'chama', 60, dt, p, { x: p.jato.x * 0.6, y: 0.1, z: p.jato.z * 0.6 }, 0.05, { tam: 0.018, cor: F.cor.azul, vida: 0.12 }); }
        else emitir(F, 'chama', 420 * fl, dt, p, { x: 0, y: 1.1, z: 0 }, 0.45, { jit: 0.05, tam: 0.05 });
        emitir(F, 'fumaca', 14, dt, { x: p.x, y: p.y + 0.45, z: p.z }, { x: 0, y: 0.5, z: 0 }, 0.15, { jit: 0.1 });
      } else if (o.tipo === 'fosforo') {
        if (Date.now() > (+o.acesoAte || 0)) { CC.gravarObj(o, { aceso: false, queimado: true, acesoAte: undefined }); Q.t = 0; return; }
        const p = aMundo(o, 0.0225, 0), y = baseDe(map, o) + 0.003; if (!perto(p.x, p.z)) return;
        emitir(F, 'chama', 70, dt, { x: p.x, y: y + 0.004, z: p.z }, { x: 0, y: 0.22, z: 0 }, 0.04, { tam: 0.012, vida: 0.22 });
      }
    });
    if (Q.salvar > 5) Q.salvar = 0;
    if (mao) {
      if (Date.now() > (+mao.dados.acesoAte || 0)) { mao.dados = Object.assign({}, mao.dados, { aceso: false, queimado: true, acesoAte: undefined }); try { M.atualizarFantasma(); } catch (e) { /* ignora */ } toast('🔥 O fósforo queimou até o fim e apagou.'); }
      else if (mao.piv && E.THREE) { const w = mao.piv.localToWorld(new E.THREE.Vector3(0.0225, 0.0035, 0)); emitir(F, 'chama', 80, dt, w, { x: 0, y: 0.22, z: 0 }, 0.04, { tam: 0.013, vida: 0.22 }); }
    }
    F.chama.update(dt); F.fumaca.update(dt);
  }

  /* ─────────────── mão: riscar, apagar, acender o gás ─────────────── */
  function segurarAceso(view) { window.MaoItens.segurar(view, 'fosforo', { modelo: 'palito', aceso: true, acesoAte: Date.now() + DUR }, null); toast('🔥 Fósforo aceso (~20 s): mire o regulador de um botijão com o registro aberto e aperte E · R apaga · Esc joga fora.', 3400); }
  function caixaPerto(view) { const c = view && view._camera, map = view && view._map; if (!c || !map) return false; return (map.objects || []).some((o) => o.tipo === 'fosforos' && Math.hypot(o.x - c.x, o.y - c.z) < 3); }
  function instalarMao() {
    const M = window.MaoItens; if (!M || !M.registrarTeclaR || !M.registrarAlvos) return false; if (M._fogoFosforo) return true; M._fogoFosforo = true;
    /* caixa na mão: R tira um fósforo e risca na lixa */
    M.registrarTeclaR('fosforos', (dados, m) => {
      const n = dados.palitos == null ? 40 : +dados.palitos; if (n <= 0) { toast('📦 A caixa de fósforos está vazia.'); return null; }
      const view = m.view, orig = m.origem; m.origem = null; M.soltar(false);
      try {
        if (orig && orig.objeto) M.criarObjeto(view, Object.assign({}, orig.objeto, dados, { palitos: n - 1 }));
        else if (orig && orig.desfazer) orig.desfazer();
        else { const c = view._camera, alt = (view._map && view._map.alturaPiso) || 2.8, piso = Math.max(0, Math.floor((c.y - 1) / alt)); M.criarObjeto(view, Object.assign({}, dados, { tipo: 'fosforos', x: c.x, y: c.z, piso, elevacao: 0, palitos: n - 1, largura: 0.06, profundidade: 0.037, altura: 0.017 })); }
      } catch (e) { console.warn('[293ª] caixa de fósforos', e); }
      segurarAceso(view); return null;
    });
    /* fósforo na mão: R risca (apagado, novo) ou apaga (aceso) */
    M.registrarTeclaR('fosforo', (dados, m) => {
      if (dados.aceso) { toast('💨 Fósforo apagado.'); return Object.assign({}, dados, { aceso: false, queimado: true, acesoAte: undefined }); }
      if (dados.queimado) { toast('Este fósforo já queimou — pegue outro na caixa.'); return null; }
      if (!caixaPerto(m.view)) { toast('O fósforo de segurança só acende riscando na lixa da caixa — chegue perto de uma caixa de fósforos (até 3 m).', 3000); return null; }
      toast('🔥 Fósforo aceso (~20 s).'); return Object.assign({}, dados, { aceso: true, acesoAte: Date.now() + DUR });
    });
    /* fósforo aceso → regulador de um botijão */
    M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'fosforo' || !mao || !mao.dados || !mao.dados.aceso) return [];
      const eng = view._engine, T = eng && eng.THREE, map = view._map, c = view._camera; if (!T || !map || !c) return [];
      const out = [];
      (map.objects || []).forEach((b) => {
        if (b.tipo !== 'botijao-gas' || Math.hypot(b.x - c.x, b.y - c.z) > 4) return;
        const g = estGas(b); if (g.fogo && g.valvula !== 'fechada') return;
        const p = pontoGas(map, b), aberto = g.valvula !== 'fechada' && g.nivel > 0;
        out.push({ w: new T.Vector3(p.x, p.y, p.z), q: new T.Quaternion(), livre: true, manter: true, rotulo: 'regulador do botijão',
          acao: aberto ? 'Pôr fogo no gás que sai do ' + (p.ligado ? 'regulador (vazamento na rosca)' : 'bico do regulador') : (g.nivel > 0 ? 'Registro fechado: não sai gás (abra com E no botijão)' : 'Botijão vazio'),
          encaixar: () => {
            const g2 = estGas(b);
            if (g2.valvula === 'fechada') { toast('🛢️ O registro está fechado — não sai gás. Abra o registro (E no botijão).'); return null; }
            if (!(g2.nivel > 0)) { toast('🛢️ Botijão vazio.'); return null; }
            gravar(b, { gas: Object.assign({}, g2, { fogo: true }) }); Q.t = 0;
            toast('🔥 O gás pegou fogo! Feche o registro (E no botijão) para cortar o gás e apagar.', 3600); return null;
          } });
      });
      return out;
    });
    return true;
  }
  /* gaveta da caixa aberta: E pega um fósforo */
  function instalarE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._fogoFosforo) return true; I._fogoFosforo = true;
    I.registrar({ id: 'fosforo-caixa', prioridade: 31, alvo(mi, view) {
      const o = mi.obj; if (!o || o.tipo !== 'fosforos' || !mi.movel || mi.dist > 2.6 || !window.MaoItens || MaoItens.segurando()) return null;
      const mv = mi.movel.userData.odMovel; if (!mv || !OD.poseAberta || !OD.poseAberta(o, mv)) return null;
      const n = o.palitos == null ? 40 : +o.palitos; if (n <= 0) return { rotulo: 'caixa vazia', executar: () => toast('📦 Acabaram os fósforos.') };
      return { rotulo: 'pegar um fósforo (' + n + ' na caixa)', executar: () => {
        CC.gravarObj(o, { palitos: n - 1 });
        MaoItens.segurar(view || V3(), 'fosforo', { modelo: 'palito' }, { desfazer: () => CC.gravarObj(o, { palitos: (o.palitos == null ? 39 : +o.palitos) + 1 }) });
        toast('Fósforo na mão — R risca na lixa da caixa.');
      } };
    } });
    return true;
  }
  function instalar() {
    const a = instalarMao(), b = instalarE();
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !instalar._q) { instalar._q = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    return a && b && instalar._q;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 30000); }

  /* a caixa mostra quantos palitos tem */
  { const d = OD.REG.fosforos; if (d && d.modelos.cx40 && !/R tira/.test(d.modelos.cx40.info || '')) d.modelos.cx40.info = (d.modelos.cx40.info || '') + ' · na mão, R tira um fósforo e risca; gaveta aberta: E pega um fósforo'; }

  const DOCS = {
    fosforo: { r: 'Palito de fósforo de segurança (47 mm) que acende, queima ~20 s e põe fogo no gás de um botijão.', u: 'Pegue a caixa de fósforos (E) e aperte R: um fósforo sai riscado e aceso na mão (a caixa volta ao lugar com um palito a menos). Com a gaveta da caixa aberta, E na gaveta pega um fósforo apagado (R risca perto da caixa). Aceso: mire o regulador de um botijão com o registro aberto e aperte E para pôr fogo no gás; R apaga; Esc joga fora; E numa superfície deixa o fósforo (continua queimando até o fim).', m: '47 × 2 × 2 mm (cabeça Ø 4 mm)', faz: 'Chama de partículas na cabeça; queima ~20 s e fica preto (queimado).' },
  };
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; Object.keys(DOCS).forEach((k) => { D_[k] = Object.assign({}, D_[k] || {}, DOCS[k]); }); return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }

  window.FogoFosforo = { pontoGas, quadro, segurarAceso, DUR };
})();
