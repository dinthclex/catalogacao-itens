/* js/interacao.js — [222ª] Interação geral no "Ver em 3D" (window.Interacao): gavetas, portas de armário, bancada com tomadas, cadeiras.
 *
 * Pedidos desta rodada:
 *  • "Os botões [da Infraestrutura de rede] devem se tornar gerais, ou seja, devem servir como botões de interação. Os modos devem ser
 *    preservados, mas funcionam quando for aquele objeto que tem como inerência aquela função." → a tecla E passa primeiro por esta lista de
 *    interações; cada uma só reage ao objeto MIRADO que tem aquela função (gaveta, porta de armário, botão da bancada, cadeira). Sem alvo
 *    próprio, a tecla segue para os sistemas antigos (PC, rede) — que agora também só agem quando o alvo é deles (js/view3d-rede.js).
 *  • "Deve ser possível abrir/fechar todas as gavetas, armários e colocar objetos dentro deles." → partes móveis do ObjDet (P.sub com
 *    `movel`): E (ou duplo clique) abre/fecha UMA gaveta/porta, com animação; um objeto colocado dentro de uma gaveta aberta (pelo 2D ou pelo
 *    3D) fica "guardado" nela (obj.dentroDe = { mov, comp }) e anda junto quando a gaveta abre/fecha.
 *  • "Deve ser possível ajeitar a cadeira que estiver caída e sentar-se nela." → E numa cadeira tombada (física leve) a levanta; E numa cadeira
 *    em pé senta (a câmera desce para a altura dos olhos de quem está sentado); E de novo ou andar (W A S D / espaço) levanta.
 *  • Bancada de laboratório (Mesa 3): as 4 caixas de tomadas são uma RÉGUA de energia no simulador de PC (PCSim.registrarRegua): a bancada
 *    recebe um cabo de força numa tomada da parede e cada caixa só energiza as suas 8 tomadas com o botão verde (liga); o vermelho desliga.
 *    A lâmpada-piloto de cada caixa acende quando as tomadas dela têm energia.
 * Dica na tela: mirando algo que tem interação aparece "E — abrir gaveta" (etc.) no rodapé do 3D.
 */
(function () {
  'use strict';
  const ALCANCE = 3.2, ANIM_S = 0.35;
  const OD = () => window.ObjDet, V3 = () => window.View3D, PC = () => window.PCSim;
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, Object.assign({ duration: 1800 }, o || {})); } catch (e) { /* ignora */ } };

  // ─────────────────────────── gravação (todas as cópias do mapa) ───────────────────────────
  function copias(id) {
    const V = V3(), mapas = [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean), out = [], vistos = new Set();
    mapas.forEach((m) => (m.objects || []).forEach((o) => { if (o.id === id && !vistos.has(o)) { vistos.add(o); out.push(o); } })); return out;
  }
  const gravarPub = (id, patch) => ((window.Interacao && window.Interacao.gravarObj) || gravarObj)(id, patch);   /* [222ª] passa por ganchos externos (captura de sessão) */
  function gravarObj(id, patch) {
    copias(id).forEach((o) => Object.keys(patch).forEach((k) => { const v = patch[k]; if (v === undefined) delete o[k]; else o[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? JSON.parse(JSON.stringify(v)) : Array.isArray(v) ? v.slice() : v; }));
    clearTimeout(gravarObj._t); gravarObj._t = setTimeout(() => { try { const V = V3(); if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 400);
  }

  // ─────────────────────────── mira ───────────────────────────
  /* [341ª] peça ASSADA (Assar automático): o original fica escondido (quem desenha é a malha fundida), mas continua sendo o alvo da mira —
     sem isto as partes interativas (tomadas da bancada, gavetas…) deixavam de responder ao ser assadas */
  const assada341 = (p) => !!(p.userData && (p.userData.assadorUiFora || p.userData.assadorUiFolha));
  function naCena(n, cena) { let p = n; while (p) { if (p === cena) return true; if (p.visible === false && !assada341(p)) return false; p = p.parent; } return false; }
  let cursor350 = null; document.addEventListener('mousemove', (e) => { if (!document.pointerLockElement) cursor350 = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  /** [377ª] caixa embutida com a porta aberta (DG, hidrante): distância até o vão que a mira atravessa. CAUSA de "o E não pega nada lá dentro": a
      parede não tem furo de verdade (o interior aparece por ordem de desenho), então o raio parava na face da parede. */
  function vaoAberto(T, eng, ray) {
    const S = window.VaosEmbutidos377; if (!S || !S.size) return null; let d = null; const A = vaoAberto._a || (vaoAberto._a = { o: new T.Vector3(), v: new T.Vector3(), m: new T.Matrix4() });
    S.forEach((er) => { if (!naCena(er, eng.scene)) { let n = er; while (n.parent) n = n.parent; if (n !== eng.scene && performance.now() - (er.userData.t377 || (er.userData.t377 = performance.now())) > 20000) S.delete(er); return; }
      const V = er.userData.vao377, mv = V.porta && V.porta.userData.odMovel; if (!mv || !(mv.k > 0.3)) return; A.m.copy(er.matrixWorld).invert(); A.o.copy(ray.origin).applyMatrix4(A.m); A.v.copy(ray.direction).transformDirection(A.m); if (A.v.z >= -1e-4 || A.o.z <= 0) return;
      const t = -A.o.z / A.v.z; if (Math.abs(A.o.x + A.v.x * t) <= V.w / 2 && Math.abs(A.o.y + A.v.y * t) <= V.h / 2 && (d == null || t < d)) d = t; });
    return d;
  }
  /** O que está na mira (até `alcance` m): { malha, ponto, dist, obj, movel (grupo da gaveta/porta), parte, raiz }. */
  function mira(view, alcance) {
    const eng = view && view._engine; if (!eng || !eng.THREE || !eng.scene || !view._camera) return null;
    const T = eng.THREE, ray = eng.centerRay(view._camera), rc = mira._rc || (mira._rc = new T.Raycaster());
    rc.set(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize());
    const cur = cursor350; if (!document.pointerLockElement && cur && performance.now() - cur.t < 30000 && eng.camera3) { const cv = eng.canvas && eng.canvas.isConnected ? eng.canvas : eng.renderer.domElement, q = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329()) || cv.getBoundingClientRect());   /* [375ª J] caixa real da imagem */ if (cur.x >= q.left && cur.x <= q.right && cur.y >= q.top && cur.y <= q.bottom) rc.setFromCamera(new T.Vector2((cur.x - q.left) / q.width * 2 - 1, -((cur.y - q.top) / q.height * 2 - 1)), eng.camera3); }
    rc.near = 0.01;   /* [375ª E] era 5 cm: com o rosto colado na página da Bíblia o E não achava nada */ rc.far = alcance || ALCANCE;
    const ms = (eng._pickMeshes || []).filter((m) => m && m.isMesh && (m.visible !== false || assada341(m)));
    const hits = rc.intersectObjects(ms, false), vao = vaoAberto(T, eng, rc.ray);
    for (const h of hits) {
      if (!naCena(h.object, eng.scene)) continue;
      const pk = h.object.userData && h.object.userData.pick, obj = pk && pk.type === 'object' ? pk.ref : null;
      if (vao != null && !obj && h.distance > vao - 0.03 && h.distance < vao + 0.03) continue;
      let movel = null, parte = null, raiz = null, p = h.object;
      while (p && p !== eng.scene) { if (!movel && p.userData && p.userData.odMovel) movel = p; if (!parte && p.userData && p.userData.parte) parte = p.userData.parte; if (p.userData && p.userData.odTipo) { raiz = p; break; } p = p.parent; }
      return { malha: h.object, face: h.face /* [378ª] normal da superfície: os nós do cabo encostam nela */, ponto: h.point, dist: h.distance, obj, movel, parte, raiz };
    }
    return null;
  }
  /* [378ª] "Faça diversos testes nos objetos, veja se está tudo funcionando": em objetos vazados (ventilador, polia, grade, armação) o raio da mira
     passava entre as peças, batia no chão lá atrás e o E não oferecia nada. Se o raio não acertou objeto nenhum mas atravessa o entorno de um que está
     perto, 8 raios num cone estreito (1,3° e 2,8°) procuram a peça vizinha — só contra as malhas desse(s) objeto(s). */
  function miraVazada(view) {
    const m = mira(view); if (m && (m.obj || m.movel || m.parte)) return m; const eng = view && view._engine; if (!eng || !eng.THREE || !view._map) return m;
    const rc0 = mira._rc, R = rc0.ray, dir = R.direction, dh = Math.hypot(dir.x, dir.z); if (dh < 0.05) return m; const ux = dir.x / dh, uz = dir.z / dh, lim = Math.min(3.2, m ? m.dist + 0.1 : 3.2) * dh; let cand = null;
    (view._map.objects || []).forEach((o) => { const dx = o.x - R.origin.x, dz = o.y - R.origin.z, r = Math.min(1.2, 0.08 + Math.max(+o.largura || 0.6, +o.profundidade || 0.6) * 0.6), t = dx * ux + dz * uz; if (t < -r || t > lim + r || Math.abs(dx * uz - dz * ux) > r) return; (cand || (cand = new Set())).add(o.id); });
    if (!cand) return m; const ms = (eng._pickMeshes || []).filter((x) => { const pk = x && x.isMesh && x.userData.pick, o = pk && pk.type === 'object' && pk.ref; return o && cand.has(o.id) && (x.visible !== false || assada341(x)); }); if (!ms.length) return m;
    const T = eng.THREE, rc = miraVazada._rc || (miraVazada._rc = new T.Raycaster()), a = new T.Vector3(-uz, 0, ux), b = new T.Vector3().crossVectors(a, dir).normalize(), d = new T.Vector3(); rc.near = 0.01; rc.far = Math.min(ALCANCE, m ? m.dist + 0.05 : ALCANCE);
    for (let i = 0; i < 8; i++) {
      const k = i < 4 ? 0.0227 : 0.0489, an = i * Math.PI / 2 + (i < 4 ? 0 : Math.PI / 4); d.copy(dir).addScaledVector(a, Math.cos(an) * k).addScaledVector(b, Math.sin(an) * k).normalize(); rc.set(R.origin, d);
      for (const h of rc.intersectObjects(ms, false)) { if (!naCena(h.object, eng.scene)) continue; let movel = null, parte = null, raiz = null, p = h.object; while (p && p !== eng.scene) { if (!movel && p.userData && p.userData.odMovel) movel = p; if (!parte && p.userData && p.userData.parte) parte = p.userData.parte; if (p.userData && p.userData.odTipo) { raiz = p; break; } p = p.parent; } return { malha: h.object, ponto: h.point, dist: h.distance, obj: h.object.userData.pick.ref, movel, parte, raiz, vazada: true }; }
    }
    return m;
  }

  // ─────────────────────────── partes móveis (gavetas, portas) ───────────────────────────
  const rotuloMovel = (mv, k) => (Array.isArray(mv.rotulos) ? mv.rotulos[k >= 0.5 ? 1 : 0] : mv.tipo === 'porta' || /^porta/.test(String(mv.chave || '')) ? /* [378ª] porta de correr também é porta (dizia "abrir a gaveta") */   /* [253ª] mv.rotulos = ['abrir a tampa', 'fechar a tampa'] (lixeira, barra articulada) */ (k >= 0.5 ? 'fechar a porta' : 'abrir a porta') : (k >= 0.5 ? 'fechar a gaveta' : 'abrir a gaveta'));
  function alternarMovel(g) {
    const mv = g.userData.odMovel, o = mv.obj; if (!o) return false;
    /* [278ª] "se a caixa estiver trancada, ao tentar abrir, não deve abrir — tem que destrancar a caixa para abrir": mv.trava = nome do campo
       do objeto que tranca esta parte (ex.: caixa de chaves, trava: 'trancada'); trancada e fechada → não abre (fechar continua possível) */
    if (mv.trava && o[mv.trava] && !OD().poseAberta(o, mv)) { try { if (window.Utils && Utils.toast) Utils.toast('🔒 Trancada — destranque primeiro (E na fechadura).', { type: 'error', duration: 2000 }); } catch (e) { /* ignora */ } return true; }
    const novo = !OD().poseAberta(o, mv), ab = Object.assign({}, o.abertos || {}); ab[mv.chave] = novo;
    gravarPub(o.id, { abertos: ab }); if (window.AguaPorque380 && /^(registro364|torneira)/.test(mv.chave)) AguaPorque380.mexeu(o, novo);   /* [380ª V8] aberto e sem água: diz o porquê */
    return true;
  }
  /** Animação das partes móveis (chamada a cada quadro): a pose persegue o estado gravado; o que está guardado na gaveta anda junto. */
  function animarMoveis(eng, dt) {
    const set = eng && eng._odMoveis; if (!set || !set.size || !OD()) return;
    set.forEach((g) => {
      if (!naCenaSemVis(g, eng.scene)) { set.delete(g); return; }
      const mv = g.userData.odMovel, alvo = OD().poseAberta(mv.obj, mv) ? 1 : 0; if (mv.k === alvo) return;
      /* [354ª] parte assada (fundida na malha da célula): sai da fusão ANTES do 1º passo — sem isto a pose antiga continuava desenhada junto
         ("porta dupla") até a célula ser refeita */
      if (!g.userData._solta354 && window.Assador && Assador.soltarNo354) { g.userData._solta354 = true; try { Assador.soltarNo354(eng, g, mv.obj); } catch (e) { /* ignora */ } }
      const dur = mv.dur || ANIM_S, k0 = mv.k, k1 = alvo > k0 ? Math.min(alvo, k0 + dt / dur) : Math.max(alvo, k0 - dt / dur);   /* [293ª] parte com duração própria (porta de enrolar: alguns segundos) */
      OD().aplicarPose(g, k1);
      /* [297ª] fração viva: se o objeto for reconstruído no meio (andando perto), a animação continua daqui em vez de pular para o fim */
      if (OD().K_VIVO) { const ch = OD().chaveViva(mv.obj, mv); if (k1 === alvo) OD().K_VIVO.delete(ch); else OD().K_VIVO.set(ch, k1); }
      if (mv.tipo === 'gaveta' && mv.curso) moverGuardados(eng, g, mv, k1 - k0);
    });
  }
  function naCenaSemVis(n, cena) { let p = n; while (p) { if (p === cena) return true; p = p.parent; } return false; }
  function raizDe(g) { let p = g; while (p && !(p.userData && p.userData.odTipo)) p = p.parent; return p; }
  /** Desloca (mundo) os objetos guardados nesta gaveta pela fração dk do curso. */
  function moverGuardados(eng, g, mv, dk) {
    const V = V3(), map = V && V._map; if (!map || !dk) return;
    const r = raizDe(g); if (!r) return;
    const ry = r.rotation.y, c = mv.curso, lx = c[0] * dk, lz = c[2] * dk, dx = lx * Math.cos(ry) + lz * Math.sin(ry), dz = -lx * Math.sin(ry) + lz * Math.cos(ry);
    (map.objects || []).forEach((o) => {
      const d = o.dentroDe; if (!d || d.mov !== mv.obj.id || d.comp !== mv.chave) return;
      nosDe(eng, o).forEach((n) => { n.position.x += dx; n.position.z += dz; });
      copias(o.id).forEach((x) => { x.x += dx; x.y += dz; });
    });
    clearTimeout(moverGuardados._t); moverGuardados._t = setTimeout(() => { try { if (window.DB && V._map) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 600);
  }
  function nosDe(eng, o) { const out = []; (eng._group ? eng._group.children : []).forEach((n) => { let ok = n.userData && n.userData.pick && n.userData.pick.ref === o; if (!ok && n.traverse) n.traverse((x) => { if (!ok && x.userData && x.userData.pick && x.userData.pick.ref === o) ok = true; }); if (ok) out.push(n); }); return out; }
  /** O objeto `o` está dentro do volume de alguma gaveta ABERTA? Grava/limpa obj.dentroDe e assenta no fundo da gaveta. */
  function avaliarGuardado(o) {
    const V = V3(), eng = V && V._engine; if (!eng || !eng._odMoveis || !o || !eng.THREE) return;
    if (o.tipo === 'mesa' || /^armario/.test(o.tipo || '')) return;
    const T = eng.THREE, alt = (V._map && V._map.alturaPiso) || 2.8, yBase = (o.piso || 0) * alt + (+o.elevacao || 0);
    let achou = null;
    eng._odMoveis.forEach((g) => {
      const mv = g.userData.odMovel; if (achou || mv.tipo !== 'gaveta' || !mv.interior || !mv.obj || mv.obj.id === o.id) return;
      const r = raizDe(g); if (!r) return; r.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(r.matrixWorld).invert(), p = new T.Vector3(o.x, yBase + 0.01, o.y).applyMatrix4(inv);
      const b = mv.interior, c = mv.curso || [0, 0, 0], k = mv.k || 0, x0 = b[0] + c[0] * k, x1 = b[1] + c[0] * k, z0 = b[4] + c[2] * k, z1 = b[5] + c[2] * k;
      if (p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1 && p.y >= b[2] - 0.08 && p.y <= b[3] + 0.05) {
        const fundo = new T.Vector3(p.x, b[2], p.z).applyMatrix4(r.matrixWorld).y;
        achou = { mov: mv.obj.id, comp: mv.chave, elev: +(fundo - (o.piso || 0) * alt).toFixed(4) };
      }
    });
    if (achou) {
      const ant = o.dentroDe; if (!ant || ant.mov !== achou.mov || ant.comp !== achou.comp || Math.abs((+o.elevacao || 0) - achou.elev) > 0.002) { gravarPub(o.id, { dentroDe: { mov: achou.mov, comp: achou.comp }, elevacao: achou.elev, _naoEmpilhar: true }); try { eng.rebuildObjectIncremental && eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
    } else if (o.dentroDe) gravarPub(o.id, { dentroDe: undefined });
  }

  // ─────────────────────────── bancada (régua de energia) ───────────────────────────
  const ehBancada = (o) => !!(o && o.tipo === 'mesa' && OD() && OD().modeloDe(o) === 'real_mesa3' && window.ODBancada);
  const caixaLigada = (o, k) => { const c = o && o.bancada && o.bancada.caixas; return !(c && c[k] === false); };   /* padrão: ligada (precisa da bancada na energia) */
  function portasBancada(o) {
    const B = window.ODBancada, Bc = B.BANC, sx = (+o.largura || Bc.w) / Bc.w, sy = (+o.altura || Bc.h) / Bc.h, sz = (+o.profundidade || Bc.d) / Bc.d, out = [];
    out.push({ id: 'ac', tipo: 'ac', rotulo: 'Entrada de energia da bancada (cabo de força)', local: [Bc.entrada[0] * sx + 0.006, Bc.entrada[1] * sy, Bc.entrada[2] * sz], normal: [1, 0, 0], ativa: true });
    B.caixas().forEach((cx) => cx.tomadas.forEach((t) => out.push({ id: 't' + cx.k + '_' + t.n, tipo: 'ac', saida: true, caixa: cx.k, rotulo: 'Bancada — caixa ' + (cx.k + 1) + ', tomada ' + (t.n + 1) + ' (tipo ' + t.tipo + ')', local: [t.x * sx, t.y * sy, (cx.zFace + cx.lado * 0.006) * sz], normal: [0, 0, cx.lado], ativa: true })));
    return out;
  }
  function registrarRegua() {
    if (!PC() || !PC().registrarRegua || registrarRegua.feito) return; registrarRegua.feito = true;
    PC().registrarRegua({ eh: ehBancada, portas: portasBancada, ligada: (o, pt) => caixaLigada(o, pt.caixa != null ? pt.caixa : +String(pt.id).replace(/^t(\d+)_.*/, '$1')) });
  }
  function bancadaEnergia(map, o) { try { return PC() && PC().fonteDeEnergia ? PC().fonteDeEnergia(map, o) : { ok: false, motivo: 'Simulador de energia indisponível.' }; } catch (e) { return { ok: false, motivo: String(e.message || e) }; } }
  function definirCaixa(o, k, ligar) {
    const c = ((o.bancada && o.bancada.caixas) || [true, true, true, true]).slice(); while (c.length < 4) c.push(true); c[k] = ligar;
    gravarPub(o.id, { bancada: Object.assign({}, o.bancada || {}, { caixas: c }) });
    const V = V3(), map = V && V._map, e = map ? bancadaEnergia(map, o) : { ok: false };
    toast((ligar ? '🟢 Caixa ' + (k + 1) + ' ligada' : '🔴 Caixa ' + (k + 1) + ' desligada') + (ligar ? (e.ok ? ' — 8 tomadas com energia.' : ' — mas a bancada está sem energia: ' + (e.motivo || '') ) : ' — tomadas sem energia.'), { duration: 2600 });
    try { if (PC() && map) PC().atualizar(map, { forcar: true }); } catch (er) { /* ignora */ }
    atualizarLampadas(true);
  }
  /** Lâmpadas-piloto: acesas quando a caixa está ligada E a bancada tem energia. */
  function atualizarLampadas(forcar) {
    const V = V3(), eng = V && V._engine, map = V && V._map; if (!eng || !eng.scene || !map) return;
    const agora = performance.now(); if (!forcar && agora - (atualizarLampadas._t || 0) < 400) return; atualizarLampadas._t = agora;
    const bancadas = (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'mesa') : (map.objects || [])).filter(ehBancada); if (!bancadas.length) return;   /* [379ª] do índice por tipo */
    const energia = new Map(bancadas.map((o) => [o.id, bancadaEnergia(map, o).ok]));
    /* [372ª] a cena inteira era percorrida a cada 0,4 s (172 ms a cada 8 s no IF-mapa); agora só os nós de lâmpada-piloto, cacheados pelo índice */
    const IC = window.IndiceCena372, lamp = (n) => { const pt = n.userData && n.userData.parte; return !!pt && typeof pt === 'string' && pt.indexOf('bancada-lampada:') === 0; };
    (IC ? IC.filtrar(eng.scene, 'lampadaBancada', lamp) : (() => { const l = []; eng.scene.traverse((n) => { if (lamp(n)) l.push(n); }); return l; })()).forEach((n) => {
      const pt = n.userData && n.userData.parte; if (!pt || pt.indexOf('bancada-lampada:') !== 0) return;
      const r = raizDe(n); let o = null;
      r && r.traverse((x) => { if (!o && x.userData && x.userData.pick && x.userData.pick.ref) o = x.userData.pick.ref; }); if (!o || !ehBancada(o)) return;
      const k = +pt.split(':')[1], aceso = energia.get(o.id) && caixaLigada(o, k);
      n.traverse((m) => { if (!m.isMesh || !m.material || !m.material.emissive) return; m.material.color.setHex(aceso ? 0xffc93c : 0x5a3d00); m.material.emissive.setHex(aceso ? 0xffa500 : 0x000000); m.material.emissiveIntensity = aceso ? 1.6 : 0; });
    });
  }

  // ─────────────────────────── cadeiras: levantar a tombada e sentar ───────────────────────────
  const ehAssento = (o) => !!o && /^(cadeira|poltrona|sofa|banco|banco_praca|banqueta)/.test(o.tipo || '') && !/mesa|capacitor/.test(o.tipo || '');   /* [379ª] o banco de capacitores do quadro de força oferecia "sentar" */
  function alturaAssento(o) {
    const m = OD() && OD().REG[o.tipo] && OD().REG[o.tipo].modelos[OD().modeloDe(o)];
    if (m && m.assento) return m.assento;
    return o.tipo === 'sofa' || o.tipo === 'poltrona' ? 0.42 : /banco/.test(o.tipo) ? 0.45 : 0.46;
  }
  function levantarCadeira(o) {
    const F = window.ODFisica, c = F && F.corpos && F.corpos.get(o.id);
    copias(o.id).forEach((x) => { delete x.tombado; });
    if (c && c.tomb) {
      const tomb = c.tomb, t0 = performance.now(), dur = 450;
      const passo = () => {
        const k = Math.max(0, 1 - (performance.now() - t0) / dur), rel = tomb.dir - (o.angulo || 0);
        c.nos.forEach((n, i) => { const b = c.base[i]; n.rotation.order = 'YXZ'; n.rotation.x = (Math.PI / 2) * k * Math.sin(rel); n.rotation.z = -(Math.PI / 2) * k * Math.cos(rel); n.position.y = b.y + c.r * k * 0.9; });
        c.tt = k; if (k > 0) requestAnimationFrame(passo); else { c.tomb = null; c.tt = 0; }
      };
      c.tomb = tomb; passo();
    }
    gravarPub(o.id, { tombado: undefined });
    toast('🪑 Cadeira levantada.');
  }
  function sentar(view, o) {
    const alt = (view._map && view._map.alturaPiso) || 2.8, piso = (o.piso || 0) * alt + (+o.elevacao || 0), yOlho = piso + alturaAssento(o) + 0.74;
    const a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), fx = Math.sin(a), fz = Math.cos(a);   /* frente da cadeira (+z local) */
    view._sentado = { o, x: o.x - fx * 0.05, z: o.y - fz * 0.05, y: yOlho, chao: piso, fx, fz };
    Object.assign(view._camera, { x: view._sentado.x, z: view._sentado.z, y: yOlho, yaw: Math.atan2(-fx, fz) });   /* olhar = (−sen yaw, cos yaw) = frente da cadeira */
    toast('🪑 Sentado. E (ou andar) para levantar.', { duration: 2200 });
  }
  function levantar(view) {
    const s = view._sentado; if (!s) return; view._sentado = null;
    const eh = view.EYE_HEIGHT || 1.65; const sai = s.saida || 0.6; Object.assign(view._camera, { x: s.x + s.fx * sai, z: s.z + s.fz * sai, y: s.chao + eh });   /* [375ª K] saida: quem está dentro de algo sai mais longe (barraca) */
    if (view._vel) { view._vel.x = view._vel.y = view._vel.z = 0; }
  }

  /** [379ª] até onde o que está na mão pode ir na direção da mira sem entrar na parede. DEFEITO conhecido da 378ª: "Peça de computador ou móvel na mão ainda
   *  atravessa parede". CAUSA: a distância da mão era fixa (30 a 90 cm na peça; 60 cm ou mais no móvel) e ninguém perguntava pela parede da frente.
   *  meia = { x, z }: metade da largura do que está na mão, nos eixos do mundo. Devolve a distância permitida (nunca menos de 12 cm da vista, ou de `minimo`). */
  function limiteParede(eng, O, D, dist, meia, minimo) {
    const p = eng && eng.raycastWall ? eng.raycastWall(O, D) : null; if (!p || !(p.distance < dist + 3)) return dist;
    const w = p.wall || {}, dx = (w.x2 - w.x1) || 0, dz = (w.y2 - w.y1) || 0, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, dl = Math.hypot(D.x, D.y, D.z) || 1;
    const k = Math.max(0.2, Math.abs(D.x * nx + D.z * nz) / dl), s = ((meia && meia.x) || 0.03) * Math.abs(nx) + ((meia && meia.z) || 0.03) * Math.abs(nz) + 0.01;
    return Math.max(minimo != null ? minimo : 0.12, Math.min(dist, p.distance - s / k));
  }
  /** metade da largura de uma malha na mão, nos eixos do mundo (medida uma vez por giro) */
  function meiaDe(T, n, giro) { const k = (+giro || 0).toFixed(2), c = n.userData.meia379; if (c && c.k === k) return c; n.updateMatrixWorld(true); const b = new T.Box3().setFromObject(n), q = { k, x: b.isEmpty() ? 0.03 : Math.max(Math.abs(b.max.x - n.position.x), Math.abs(b.min.x - n.position.x)), z: b.isEmpty() ? 0.03 : Math.max(Math.abs(b.max.z - n.position.z), Math.abs(b.min.z - n.position.z)) }; n.userData.meia379 = q; return q; }

  // ─────────────────────────── registro de interações ───────────────────────────
  const handlers = [];
  const Interacao = {
    mira, limiteParede, meiaDe, gravarObj, avaliarGuardado, ehBancada, caixaLigada, definirCaixa, portasBancada, atualizarLampadas, sentar, levantar, levantarCadeira, alternarMovel, animarMoveis, handlers,
    /** def: { id, prioridade, alvo(m, view) → null | { rotulo, executar() } } — o primeiro que devolver alvo leva a tecla. */
    registrar(def) { handlers.push(def); handlers.sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0)); },
    /** Primeira interação que se aplica ao que está na mira (ou null). */
    resolver(view) { if (this.filtro375) return this.resolverTodos(view)[0] || null;   /* [375ª K] o que foi escondido no menu do objeto também não vale na tecla */
      const cr = window.Carrinhos376 && Carrinhos376.acaoSoltar(); if (cr) return Object.assign({ id: 'carrinho-solta376', m: mira(view) || {} }, cr);   /* [376ª] com o carrinho nas mãos, E solta (mesmo sem nada na mira) */
      const dg = window.Dirigiveis377 && (Dirigiveis377.emb ? Dirigiveis377.acoes(view) : null); if (dg) return dg[0] ? Object.assign({ id: 'dirigivel377', m: {} }, dg[0]) : null;   /* [377ª] a bordo: as ações são as de dentro da aeronave */
      const m = miraVazada(view); if (!m) { const sm = window.Dirigiveis377 && Dirigiveis377.acaoSemMira(view); return sm ? Object.assign({ id: 'dirigivel377', m: {} }, sm[0]) : null; } for (const h of handlers) { let r = null; try { r = h.alvo(m, view); } catch (e) { r = null; } if (r) return Object.assign({ id: h.id, m }, r); } return null; },
    tentar(view) { const r = this.resolver(view); if (!r) return false; try { r.executar(); } catch (e) { console.warn('[Interacao]', e); } return true; },
    /** [339ª] TODAS as interações que valem para o que está na mira (em ordem de prioridade, sem repetir o rótulo) */
    resolverTodos(view) { const cr = window.Carrinhos376 && Carrinhos376.acaoSoltar(); if (cr) return [Object.assign({ id: 'carrinho-solta376', m: mira(view) || {} }, cr)]; const dg = window.Dirigiveis377 && (Dirigiveis377.emb ? Dirigiveis377.acoes(view) : null); if (dg) return dg.map((r) => Object.assign({ id: 'dirigivel377', m: {} }, r));   /* [377ª] a bordo de um dirigível */
      const m = miraVazada(view); if (!m) { const sm = window.Dirigiveis377 && Dirigiveis377.acaoSemMira(view); return sm ? sm.map((r) => Object.assign({ id: 'dirigivel377', m: {} }, r)) : []; } const out = [], vistos = new Set(); for (const h of handlers) { if (h.reserva379 && out.length) continue;   /* [379ª] ação de reserva (js/usar-aparelho-379.js): só quando a peça não tem outra */ let r = null; try { r = h.alvo(m, view); } catch (e) { r = null; } if (r && !vistos.has(r.rotulo)) { vistos.add(r.rotulo); out.push(Object.assign({ id: h.id, m }, r)); if (r.unica377 && !this.filtro375) return [out[out.length - 1]]; /* [377ª] mira numa tecla de controle: E aperta na hora, sem lista de escolha */ } } if (this.filtro375) { const f = this.filtro375(out, m, view), u = f.find((r) => r.unica377); if (u) return [u]; return f; } return out; },   /* [375ª K] menu do E configurável por objeto e por modelo (js/interacoes-375.js) */
  };
  /* [339ª] Pedido (verbatim): "O botão 'E' deve ser o botão de interação geral." — o E reúne as ações do que está na mira: com uma só, faz
     direto; com mais de uma, abre a lista (1–9 escolhem, E faz a primeira, Esc fecha). As ações que tinham tecla própria (L = ligar cabo
     de rede) também entram na lista do E; a tecla antiga continua valendo. No celular/tablet, o botão "E" na tela faz o mesmo. */
  /* [376ª] Pedido: por meio da interação deve ser possível acessar a janela de configurações do AP, além da sistemática para se ligar um cabo. */
  Interacao.registrar({ id: 'ap-config376', prioridade: 3, alvo(m, view) { const o = m && m.obj, RE = window.RedeEquip; if (!o || !RE || !RE.ehAP || !RE.ehAP(o.tipo) || !view || !view.abrirPainelEquipamento) return null; return { rotulo: 'configurações do Access Point', executar: () => { if (document.exitPointerLock) document.exitPointerLock(); view._openRedeMenu(o, null); } }; } });
  Interacao.registrar({ id: 'rede-ligar-cabo', prioridade: 2, alvo(m, view) { if (!view || typeof view._redeEquipMirado !== 'function' || typeof view._caboLigIniciar !== 'function' || !view._redeEquipMirado()) return null; return { rotulo: 'ligar um cabo de rede (também L)', executar: () => view._caboLigIniciar() }; } });
  const ESC339 = { el: null, lista: null, t: 0 };
  function fecharEscolha() { if (ESC339.el) ESC339.el.remove(); ESC339.el = null; ESC339.lista = null; clearTimeout(ESC339.t); }
  function abrirEscolha(view, lista) {
    fecharEscolha(); const c = view._container; if (!c) return;
    const d = document.createElement('div'); d.className = 'v3d-interacao-escolha';
    d.style.cssText = 'position:absolute;left:50%;bottom:120px;transform:translateX(-50%);z-index:70;background:rgba(15,23,42,.92);color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:8px 10px;font:13px system-ui;min-width:240px;box-shadow:0 8px 24px rgba(0,0,0,.45)';
    d.innerHTML = '<div style="font-size:11.5px;color:#94a3b8;margin-bottom:4px">Interagir — escolha (1–' + Math.min(9, lista.length) + ', E = a primeira, Esc fecha)</div>' + lista.slice(0, 9).map((r, i) => '<div data-i="' + i + '" style="padding:3px 6px;border-radius:6px;cursor:pointer"><kbd style="background:#1e293b;border:1px solid #475569;border-radius:4px;padding:0 5px;margin-right:6px">' + (i + 1) + '</kbd>' + String(r.rotulo).replace(/[<>&]/g, '') + '</div>').join('');
    d.addEventListener('click', (e) => { const it = e.target.closest('[data-i]'); if (it) escolher(+it.dataset.i); });
    (c.querySelector('.view3d-wrap') || c).appendChild(d); ESC339.el = d; ESC339.lista = lista; ESC339.t = setTimeout(fecharEscolha, 8000);
  }
  function escolher(i) { const l = ESC339.lista; fecharEscolha(); const r = l && l[i]; if (r) { try { r.executar(); } catch (e) { console.warn('[Interacao]', e); } } }
  Interacao.abrirEscolha = abrirEscolha; Interacao.fecharEscolha = fecharEscolha;
  Interacao.registrar({ id: 'bancada', prioridade: 30, alvo(m) {
    if (!m.parte || !ehBancada(m.obj)) return null; const [tp, ks] = m.parte.split(':'), k = +ks; if (!/^bancada-(liga|desliga|chave|lampada)$/.test(tp)) return null;
    const lig = caixaLigada(m.obj, k), quer = tp === 'bancada-liga' ? true : tp === 'bancada-desliga' ? false : !lig;
    return { rotulo: (quer ? 'ligar' : 'desligar') + ' as tomadas da caixa ' + (k + 1), executar: () => definirCaixa(m.obj, k, quer) };
  } });
  Interacao.registrar({ id: 'movel', prioridade: 20, alvo(m) { if (!m.movel || m.movel.userData.odMovel.semInteracao) return null; const mv = m.movel.userData.odMovel;   /* [297ª] semInteracao: parte movida por outra interação (escada de descida) */ return { rotulo: rotuloMovel(mv, mv.k || 0) + (mv.trava && mv.obj && mv.obj[mv.trava] && (mv.k || 0) < 0.5 ? ' (🔒 trancada)' : ''), executar: () => alternarMovel(m.movel) }; } });
  /* [375ª F] "deve funcionar de verdade (por interação com o 'E')": alavancas e manípulos têm poucos milímetros e o raio da mira passava rente a
     eles, sem oferecer nada. Se a mira bate no objeto e passa a até 3,5 cm de uma parte móvel pequena dele (até 30 cm), vale essa parte. */
  Interacao.registrar({ id: 'movel-perto375', prioridade: 8, alvo(m, view) {
    if (m.movel || !m.obj || !m.raiz || m.dist > 2.6) return null; const eng = view._engine, T = eng.THREE, r = eng.centerRay(view._camera), S = Interacao._mp375 || (Interacao._mp375 = { ray: new T.Ray(), bx: new T.Box3(), v: new T.Vector3() });
    S.ray.origin.set(r.origin.x, r.origin.y, r.origin.z); S.ray.direction.set(r.dir.x, r.dir.y, r.dir.z).normalize(); let b = null, bd = 1e9;
    m.raiz.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (!mv || mv.semInteracao || !mv.obj || mv.obj.id !== m.obj.id) return; S.bx.setFromObject(x); if (S.bx.isEmpty() || S.bx.getSize(S.v).length() > 0.3) return; S.bx.expandByScalar(0.035); const p = S.ray.intersectBox(S.bx, S.v); if (!p) return; const c = S.bx.getCenter(new T.Vector3()), d = S.ray.distanceToPoint(c); if (d < bd) { bd = d; b = x; } });
    if (!b) return null; const mv = b.userData.odMovel; return { rotulo: rotuloMovel(mv, mv.k || 0), executar: () => alternarMovel(b) }; } });
  Interacao.registrar({ id: 'cadeira-caida', prioridade: 15, alvo(m) { if (!m.obj || !ehAssento(m.obj) || !m.obj.tombado) return null; return { rotulo: 'levantar a cadeira', executar: () => levantarCadeira(m.obj) }; } });
  Interacao.registrar({ id: 'sentar', prioridade: 10, alvo(m, view) { if (!m.obj || !ehAssento(m.obj) || m.obj.tombado || m.dist > 2.2) return null; return { rotulo: 'sentar', executar: () => sentar(view, m.obj) }; } });

  // ─────────────────────────── ganchos no View3D ───────────────────────────
  /* [350ª] "as portas devem poder ser abertas e fechadas com o botão 'E', independente de ser 'Modo Navegação' ou 'Modo Edição'." — a tecla E não
   * exige mais o cursor preso: com o cursor solto (Modo Edição) vale o que está sob o cursor no 3D (ou o centro da tela, se o cursor saiu dele) */
  function livre(v, semTrava) { return (semTrava || document.pointerLockElement) && !(window.Medir375 && Medir375.S) && !v._redeCargaSt && !v._caboLigSt && !v._caboMoldarSt && !v._maoPonta375 && !v._buildTool && !v._carroControlado && !(window.PCSim3D && PCSim3D._mao) && !(window.MaoItens && MaoItens._m); }   /* [278ª] + item pequeno na mão (chave, tampa) */
  function dica(v, txt) {
    const c = v._container; if (!c) return; let d = c.querySelector('.v3d-interacao-dica');
    if (!txt) { if (d) d.style.display = 'none'; return; }
    if (!d) { d = document.createElement('div'); d.className = 'v3d-interacao-dica'; (c.querySelector('.view3d-wrap') || c).appendChild(d); }
    d.innerHTML = '<kbd>E</kbd> ' + txt; d.style.display = '';
  }
  function ganchos() {
    const V = V3(); if (!V || typeof V._redeTeclas !== 'function' || !V._update) return false;
    if (V._interacao) return true; V._interacao = true;
    const origT = V._redeTeclas;
    V._redeTeclas = function (e) {
      if (this._sentado && this._sentado.acoes && !ESC339.lista && !e.repeat) {   /* [375ª K] dentro de algo com ações próprias (barraca): o E mostra a lista em vez de só levantar */
        if (e.code === 'KeyE') { e.preventDefault(); abrirEscolha(this, this._sentado.acoes()); return true; } if (/^Key[WASD]$/.test(e.code) || e.code === 'Space') return true;
      }
      if (this._sentado && !this._sentado.acoes && (e.code === 'KeyE' || /^Key[WASD]$/.test(e.code) || e.code === 'Space') && !e.repeat) { levantar(this); if (e.code === 'KeyE') { e.preventDefault(); return true; } }
      if (ESC339.lista && !e.repeat) {
        const n = /^Digit([1-9])$/.exec(e.code) || /^Numpad([1-9])$/.exec(e.code);
        if (n) { e.preventDefault(); escolher(+n[1] - 1); return true; }
        if (e.code === 'KeyE') { e.preventDefault(); escolher(0); return true; }
        if (e.code === 'Escape' || /^Key[WASD]$/.test(e.code)) fecharEscolha();
      }
      if (e.code === 'KeyE' && !e.repeat && livre(this, true) && this._container && this._container.isConnected) {
        const todos = Interacao.resolverTodos(this);
        if (todos.length > 1 || (todos[0] && todos[0].lista375)) { e.preventDefault(); abrirEscolha(this, todos); return true; }
        if (todos.length === 1) { e.preventDefault(); try { todos[0].executar(); } catch (er) { console.warn('[Interacao]', er); } return true; }
      }
      return origT.call(this, e);
    };
    const origU = V._update;
    V._update = function (delta) {
      const r = origU.apply(this, arguments);
      try {
        const eng = this._engine, dt = Math.min(0.1, +delta || 0.016);
        animarMoveis(eng, dt);
        if (this._sentado) { const s = this._sentado; this._camera.x = s.x; this._camera.z = s.z; this._camera.y = s.y; if (this._vel) { this._vel.x = 0; this._vel.y = 0; this._vel.z = 0; } this._grounded = true; }
        const ag = performance.now();
        if (ag - (this._tDica || 0) > 200) { this._tDica = ag; const tt = livre(this) && !this._sentado ? Interacao.resolverTodos(this) : [], rr = tt[0] || null; this._dicaE318 = rr || this._sentado ? 'interacao' : null; dica(this, this._sentado ? (this._sentado.acoes ? 'ações aqui dentro' : 'levantar') : rr ? rr.rotulo + (tt.length > 1 ? ' <small style="opacity:.75">(+' + (tt.length - 1) + ' — E mostra todas)</small>' : '') : null); }   /* [318ª] quem está na mira manda no E (os outros sistemas escondem a dica) */
        atualizarLampadas(false);
      } catch (e) { /* nunca derruba o laço do 3D */ }
      return r;
    };
    return true;
  }
  /* duplo clique numa gaveta/porta/botão da bancada (com ou sem o ponteiro travado) */
  document.addEventListener('dblclick', (e) => {
    const V = V3(); if (!V || !V._engine || !V._container || !V._container.contains(e.target)) return;
    const r = Interacao.resolver(V); if (!r || (r.id !== 'movel' && r.id !== 'bancada' && r.id !== 'bandeira270')) return;   /* [355ª] 2 cliques na bandeira abrem a BANDEIRA, não a porta */
    e.stopPropagation(); e.preventDefault(); r.executar();
  }, true);
  /* objeto colocado/movido: confere se entrou numa gaveta aberta */
  function ganchoMapping() {
    const M = window.Mapping; if (!M || M._guardarPatch) return !!M; M._guardarPatch = true;
    ['addObject', 'updateObject', 'moveObject'].forEach((fn) => { const o = M[fn]; if (typeof o !== 'function') return; M[fn] = function () { const r = o.apply(this, arguments); try { const id = fn === 'addObject' ? (r && r.id) : arguments[1]; const mp = arguments[0], feito = fn === 'addObject' ? r : null; if (id) setTimeout(() => { const V = V3(), x = V && V._map && (feito && V._map === mp ? feito : (V._map.objects || []).find((q) => q.id === (typeof id === 'object' ? id.id : id))); if (x) avaliarGuardado(x); }, 0); } catch (e) { /* ignora */ } return r; }; });
    return true;
  }
  /* [339ª] botão "E" na tela (aparece junto dos botões de toque Pular/Correr): manda a tecla E */
  setInterval(() => {
    const V = V3(), c = V && V._container; if (!c || !c.isConnected) return; const pul = c.querySelector('#v3d-jumpbtn'); if (!pul) return;
    let b = c.querySelector('#v3d-ebtn339');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'v3d-ebtn339'; b.className = 'mobile-jumpbtn'; b.textContent = 'E'; b.title = 'Interagir (a tecla E): abrir, fechar, ligar, sentar, pegar… o que estiver na mira'; b.style.cssText = 'right:96px;bottom:34px;font-size:20px;font-weight:700'; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (V._sentado) { if (V._sentado.acoes) abrirEscolha(V, V._sentado.acoes()); else levantar(V); return; } const todos = Interacao.resolverTodos(V); if (todos.length > 1 || (todos[0] && todos[0].lista375)) abrirEscolha(V, todos); else if (todos.length === 1) { try { todos[0].executar(); } catch (er) { console.warn('[Interacao]', er); } } else (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); }); pul.parentNode.insertBefore(b, pul); }
    b.classList.toggle('hidden', pul.classList.contains('hidden'));
  }, 1000);
  function iniciar() { ganchos(); ganchoMapping(); registrarRegua(); }
  iniciar(); document.addEventListener('DOMContentLoaded', iniciar); setTimeout(iniciar, 1500);
  window.Interacao = Interacao;
})();
