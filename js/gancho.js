/* =====================================================================================================================
 * js/gancho.js — [232ª rodada, 12/10/2026] GANCHO DE ANCORAGEM E DESLOCAMENTO VELOZ (window.GrapplingHookEngine).
 *
 * Pedido: "No 'Ver em 3D', com o 'Mirar' ativo (botão no rodapé), deve ter o gancho. Ao segurar o ctrl e der dois cliques no chão, mesmo em
 * grandes distâncias, por raycaster, um gancho conduz o personagem até aquele ponto clicado. Essa sistemática do gancho deve funcionar no mapa
 * 2D também. Uma animação deve ser feita para isto." + prompt-IA (GrapplingHookEngine).
 *
 * COMO FUNCIONA
 *   1. ENTRADA: ouvinte global de 'dblclick' (fase de captura, antes dos outros). Com Ctrl pressionado (event.ctrlKey):
 *        • 3D: só com a ferramenta "🎯 Mirar" ativa (View3D._buildTool == null). O evento é consumido (os dois cliques não abrem o painel do
 *          objeto) e os controles do jogador ficam suspensos durante a viagem (View3D._update consulta GrapplingHookEngine.emViagem).
 *        • 2D: em qualquer ferramenta, sobre a planta.
 *   2. RAYCASTER DE LONGO ALCANCE: raio da câmera (centro da mira com o mouse travado; posição do mouse sem trava) com far = 10⁷ m contra a
 *      cena inteira (paredes, lajes, telhados, a megatorre de 1.000 andares, usinas, terreno…) — malhas invisíveis, partículas, linhas, céu
 *      (BackSide) e máscaras são ignoradas. Sem nada no caminho, o raio é projetado no plano infinito y = 0 (nível do chão). Superfície
 *      "deitada" (normal.y > 0,5) → os pés pousam nela; parede/fachada → o personagem para 0,6 m à frente dela, no piso mais alto alcançável.
 *   3. ANIMAÇÃO (Tween/relógio real):
 *        FASE 1 — DISPARO: o gancho (3 garras de aço) sai da mão do personagem puxando um cabo neon (núcleo + halo aditivo) até o ponto;
 *                 no impacto as garras abrem, um anel de choque se expande e faíscas saltam.
 *        FASE 2 — TRAÇÃO: a câmera é puxada pelo cabo (Easing Cubic.InOut, 0,5–1,5 s conforme a distância), o olhar acompanha o ponto de
 *                 ancoragem (+1,6 m), o campo de visão "abre" com a velocidade e o cabo encurta; na chegada há um tranco de frenagem.
 *      Posição lógica = posição da câmera em metros (precisão dupla): a Origem Flutuante (LargeMapSystem) recentra a cena sozinha no quadro
 *      seguinte — nada de trepidação mesmo depois de uma viagem de quilômetros.
 *   4. HIGIENE: no fim (onComplete) o cabo, o gancho, o anel e as faíscas saem da cena com geometry.dispose()/material.dispose(); os controles
 *      voltam e o SpatialOcclusionVolumeEngine é atualizado na hora (setor de pouso carregado, o resto continua fora da cena).
 *   5. 2D: o "personagem" (posição da câmera do 3D, mapa.camera3D) é desenhado na planta; o gancho voa até o ponto, o personagem desliza pelo
 *      cabo e a vista ortográfica (centro da planta) acompanha suavemente até centralizar o ponto — navegação rápida sem arrastar. Ao abrir o
 *      3D, o personagem está lá.
 * JavaScript global puro; sem dependências novas (THREE e TWEEN já do projeto); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cubicInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeOutBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  const toast = (t) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t); } catch (e) { /* ignora */ } };
  const NEON = 0x39ff14;
  /** canvas do 3D na tela (o #v3d-canvas do View3D). */
  const canvas3D = (V) => (V && V._container && V._container.querySelector('#v3d-canvas')) || (V && V._engine && V._engine.renderer && V._engine.renderer.domElement) || null;

  /** Duração da tração (s): 0,5 s perto, 1,5 s a partir de ~600 m. */
  const duracao = (d) => 0.5 + 1.0 * cl(d / 600, 0, 1);
  /** Duração do disparo do cabo (s). */
  const durDisparo = (d) => 0.16 + 0.3 * cl(d / 1500, 0, 1);

  /* ═════════════════════════════ 3D ═════════════════════════════ */
  class GrapplingHookEngine {
    constructor() { this.viagem = null; this.v2d = null; this.estat = { disparos3D: 0, disparos2D: 0 }; this.maxDist = 1e7; this.escalaTempo = 1; }

    /** O alvo do raio é uma superfície válida para o gancho? */
    _valida(o) {
      if (!o || !(o.isMesh || o.isInstancedMesh) || o.isPoints || o.isLine || o.isSprite) return false;
      /* [380ª V7] CAUSA do gancho que não ia até a caixa d'água: poucos segundos depois de abrir, o renderizador funde as peças paradas numa malha só ("assadas"),
         apaga as originais e deixa o clique com elas. O gancho recusava toda peça apagada e as malhas fundidas não respondem ao raio: o objeto virava um
         fantasma e o raio seguia até o chão ou o céu. Peça assada conta como a que está na tela, como já era para a tecla E (interacao.js) e a colisão. */
      for (let p = o; p; p = p.parent) { if (p.visible === false && !(p.userData && (p.userData.assadorUiFolha || p.userData.assadorUiFora))) return false; if (p.userData && (p.userData.gancho === false || p.userData.cascaPredio === false)) return false; }
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.visible === false || m.colorWrite === false) return false;
      if (m.side === 1 /* BackSide: céu */) return false; if (m.transparent && m.opacity < 0.15) return false;
      if (o.userData && (o.userData.semPick || o.userData.ganchoGuindaste)) return false;
      return true;
    }
    /** Raio da câmera: { origin, dir } (mundo). Com o mouse travado, o centro da mira; sem trava, o ponto do mouse. */
    _raio(view, ev) {
      const eng = view._engine, T = eng.THREE, cam = eng.camera3, c = view._camera, rc = new T.Raycaster(); let ndc = new T.Vector2(0, 0);
      /* mesma pose que o Engine3D.render usa (o quadro ainda pode não ter sido desenhado com a câmera atual) */
      cam.position.set(c.x, c.y, c.z); cam.lookAt(c.x - Math.sin(c.yaw) * Math.cos(c.pitch), c.y - Math.sin(c.pitch), c.z + Math.cos(c.yaw) * Math.cos(c.pitch)); cam.updateMatrixWorld(true);
      const cv = canvas3D(view);
      /* [380ª V7] o ponto do cursor DENTRO da imagem: com a resolução personalizada em "Caber" há barras pretas dos lados, e dividir pela largura do
         canvas inteiro jogava a mira para longe do que o cursor mostrava */
      if (ev && cv && document.pointerLockElement !== cv && ev.clientX != null) { const q = view._ndcDoCursor380 && view._ndcDoCursor380(ev.clientX, ev.clientY); if (q) ndc = new T.Vector2(q.x, q.y); else { const r = cv.getBoundingClientRect(); ndc = new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); } }
      rc.setFromCamera(ndc, cam); rc.far = this.maxDist; rc.near = 0.05; return rc;
    }
    /** [380ª V7] "apontei para uma caixa d'água, segurei o CTRL e dei dois cliques, porém não foi até o objeto com o gancho. O objeto era o 'Reservatório em
     *  taça de 18.000 L'". O contorno e o nome do objeto aparecem quando a mira entra na CAIXA dele, e a taça é uma coluna de 1,3 m numa caixa de 5,9 m: a tela
     *  dizia "Reservatório em taça" e o raio passava ao lado da coluna, até o chão de trás ou o céu. Agora o gancho vai para o objeto que a tela mostra como
     *  mirado: procura a parte dele mais perto da mira. Se há outra coisa de verdade no centro (o chão visto por dentro de um portal), só desvia até 3°;
     *  se não há nada (céu), vale o objeto inteiro. Sem objeto na mira e sem nada atrás, ainda tenta 2,4° em volta. */
    _alvoComFolga(view, ev, rc0, mira0) {
      const eng = view._engine, T = eng.THREE, rc = rc0 || this._raio(view, ev), a = this._alvo(view, ev, rc), o = rc.ray.origin, d = rc.ray.direction;
      let pk = null; try { const m = mira0 !== undefined ? mira0 : (!ev || document.pointerLockElement ? eng._miraAtual : null); pk = m && m.type === 'object' && m.pos && eng._rayPickableT && eng._rayPickableT(m, o, d) != null ? m : eng.pickFromRay ? eng.pickFromRay(o, d) : null; } catch (e) { pk = null; }   /* o contorno e o nome que estão na tela */
      if (!(pk && pk.type === 'object') && (!a || a.viaPlano)) { const cx = this._alvoDados(view, rc.ray, true), q = cx && cx.ob; if (q) pk = { type: 'object', id: q.id, ref: q, pos: cx.centro, radius: cx.raio }; }   /* nada atrás: a caixa em que a mira entrou */
      if (pk && pk.type === 'object' && pk.pos && !(pk.ref && pk.ref.tipo === 'piso-chao')) {
        const h = pk.obb && pk.obb.half, rr = h ? Math.hypot(h.x, h.y, h.z) : pk.radius || 1, longe = Math.hypot(pk.pos.x - o.x, pk.pos.y - o.y, pk.pos.z - o.z);
        if (a && !a.viaPlano && a.d <= longe + rr + 0.3) return a;   /* acertou o próprio objeto, ou algo na frente dele */
        const b = this._parteMaisPerto(view, rc, pk, a ? 3 : Math.min(30, Math.atan2(rr, Math.max(0.5, longe)) * 57.3 * 1.5)); if (b) return b;
      }
      if (a && !a.viaPlano) return a;
      const anel = (g, i) => this._desviado(rc.ray, g, i / 8), t0 = performance.now(); let melhor = null;
      for (const g of [0.8, 1.6, 2.4]) {
        for (let i = 0; i < 8 && performance.now() - t0 < 160; i++) {
          const ray = anel(g, i), cx = this._alvoDados(view, ray.ray, true); if (!cx || (melhor && cx.distance > melhor.d)) continue; const b = this._alvo(view, null, ray); if (b && !b.viaPlano && b.d < cx.distance + 60 && (!melhor || b.d < melhor.d)) melhor = b;
        }
        if (melhor) { melhor.folga = g; return melhor; }
      }
      return a;
    }
    /** raio igual a `ray` desviado de `g` graus, no rumo k (0 a 1 = volta inteira) */
    _desviado(ray, g, k) {
      const T = window.THREE, d = ray.direction, u = new T.Vector3(0, 1, 0).cross(d); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const w = new T.Vector3().crossVectors(d, u), r = Math.tan(g * Math.PI / 180), f = k * Math.PI * 2;
      return new T.Raycaster(ray.origin.clone(), d.clone().addScaledVector(u, Math.cos(f) * r).addScaledVector(w, Math.sin(f) * r).normalize(), 0.05, this.maxDist);
    }
    /** a parte do objeto mirado (pick) mais perto da mira, até `max` graus dela: anéis de raios só contra as malhas dele, do centro para fora */
    _parteMaisPerto(view, rc, pk, max) {
      const eng = view._engine, T = eng.THREE, id = pk.id, ms = (eng._pickMeshes || []).filter((m) => { const p = m && m.userData && m.userData.pick; return p && (p === pk || (p.id === id && p.type === 'object')) && this._valida(m); }); if (!ms.length) return null; const t0 = performance.now();
      for (let g = 0.5, n = 0; g <= max && performance.now() - t0 < 200; g = g < 3 ? g + 0.5 : g * 1.25, n++) {
        let q = null; for (let i = 0; i < 12; i++) { const h = this._desviado(rc.ray, g, (i + (n % 2) / 2) / 12).intersectObjects(ms, false)[0]; if (h && h.face && (!q || h.distance < q.distance)) q = h; }
        if (!q) continue; const n1 = q.face.normal.clone().transformDirection(q.object.matrixWorld); if (n1.dot(rc.ray.direction) > 0) n1.negate(); return { p: q.point.clone(), n: n1.normalize(), obj: q.object, viaPlano: false, d: q.distance, folga: g, doObjeto: true };
      }
      return null;
    }
    /** Primeira superfície atingida (ou o plano y = 0). → { p: Vector3, n: Vector3, obj, viaPlano } | null. rc0: raio já pronto (o do primeiro clique) */
    _alvo(view, ev, rc0) {
      const eng = view._engine, T = eng.THREE, rc = rc0 || this._raio(view, ev); let hit = null;
      try {
        const lista = rc.intersectObjects(eng.scene.children, true);
        for (const h of lista) { if (!this._valida(h.object)) continue; hit = h; break; }
      } catch (e) { hit = null; }
      const BB = window.BuildingBakingManager; if (BB && BB.intersecoes) { try { const b = BB.intersecoes(eng, rc.ray, 0.05, this.maxDist)[0]; if (b && (!hit || b.distance < hit.distance)) hit = { point: b.point, face: b.face, object: b.object, distance: b.distance }; } catch (e) { /* ignora */ } }
      /* [285ª] "O gancho deve funcionar não só mirando no chão, mas em qualquer superfície (objeto); mirando objetos distantes não funciona — pode
         ser alguma opção das Configurações 3D": com a Distância de renderização / plano de corte / setores, os objetos longe NÃO estão na cena
         (não são montados), então o raio passava por eles e caía no chão — ou, olhando para cima (um prédio ao longe), não achava nada. Agora,
         além da cena, o raio testa as CAIXAS de todos os objetos e paredes do mapa (dados do mapa, montados ou não) e fica com o impacto mais
         perto; o plano do chão só vale se nada for atingido. */
      /* [318ª] "Ele 'bate' na caixa que contem todo o coliseu, em vez de 'bater' em uma de suas superfícies. Refine a sistemática do gancho para que o
         gancho se 'prenda' às superfícies de um objetos grande e único (como o coliseu e um prédio grande)": a malha NATIVA dos objetos montados
         (pela BVH da colisão global — vale mesmo com o nível simplificado ou o LOD de longe na tela) entra no teste, e a CAIXA de dados só vale
         para objetos que não estão montados na cena */
      try { const C = window.ColisaoGlobal; if (C) { const o = rc.ray.origin, d = rc.ray.direction, hm = C.raio(view, [o.x, o.y, o.z], [d.x, d.y, d.z], hit ? hit.distance : this.maxDist); if (hm && (!hit || hm.distance < hit.distance - 0.01)) hit = { point: new T.Vector3(hm.point[0], hm.point[1], hm.point[2]), face: { normal: new T.Vector3(hm.n[0], hm.n[1], hm.n[2]) }, object: null, distance: hm.distance }; } } catch (e) { /* ignora */ }
      try { const hd = this._alvoDados(view, rc.ray); if (hd && (!hit || hd.distance < hit.distance - 0.05)) hit = hd; } catch (e) { /* ignora */ }
      if (hit) {
        let n = new T.Vector3(0, 1, 0); if (hit.face && hit.face.normal) { n = hit.face.normal.clone(); if (hit.object && hit.object.matrixWorld) n.transformDirection(hit.object.matrixWorld); }
        if (n.dot(rc.ray.direction) > 0) n.negate();
        return { p: hit.point.clone(), n: n.normalize(), obj: hit.object, viaPlano: false, d: hit.distance };
      }
      const o = rc.ray.origin, d = rc.ray.direction; if (d.y >= -1e-4) return null;   /* olhando para cima sem nada no caminho: sem ponto */
      const t = -o.y / d.y; if (t > this.maxDist) return null;
      return { p: o.clone().addScaledVector(d, t), n: new T.Vector3(0, 1, 0), obj: null, viaPlano: true, d: t };
    }
    /** [285ª] Raio × caixas (OBB) de todos os objetos e paredes do MAPA (montados ou não na cena). → { point, face: { normal }, distance, object: null } */
    _alvoDados(view, ray, todos) {
      const T = view._engine.THREE, m = view._map || (window.MapView && MapView._map); if (!m) return null;
      const aP = m.alturaPiso || 2.8, o = ray.origin, d = ray.direction; let best = null;
      const testar = (cx, cy, cz, hx, hy, hz, rotY, ob) => {
        if (!(hx > 0.005 && hy > 0.005 && hz > 0.005)) return;
        const c = Math.cos(rotY), sn = Math.sin(rotY), px = o.x - cx, pz = o.z - cz;
        /* para o espaço local da caixa (rotação em torno de y por −rotY) */
        const lo = [px * c - pz * sn, o.y - cy, px * sn + pz * c], ld = [d.x * c - d.z * sn, d.y, d.x * sn + d.z * c], h = [hx, hy, hz];
        let t0 = -Infinity, t1 = Infinity, eixo = -1, sinal = 0;
        for (let k = 0; k < 3; k++) {
          if (Math.abs(ld[k]) < 1e-9) { if (lo[k] < -h[k] || lo[k] > h[k]) return; continue; }
          let a = (-h[k] - lo[k]) / ld[k], b = (h[k] - lo[k]) / ld[k], sg = -1; if (a > b) { const tt = a; a = b; b = tt; sg = 1; }
          if (a > t0) { t0 = a; eixo = k; sinal = sg; } if (b < t1) t1 = b; if (t0 > t1) return;
        }
        if (t1 < 0.05) return; const t = t0 > 0.05 ? t0 : null; if (t == null || (best && t >= best.distance)) return;   /* dentro da caixa: ignora */
        const nl = [0, 0, 0]; nl[eixo] = sinal; const nx = nl[0] * c + nl[2] * sn, nz = -nl[0] * sn + nl[2] * c;
        best = { point: new T.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), face: { normal: new T.Vector3(nx, nl[1], nz) }, distance: t, object: null, ob: ob || null, centro: { x: cx, y: cy, z: cz }, raio: Math.hypot(hx, hy, hz) };
      };
      const rotDe = (a) => (window.objAnguloToRotY ? objAnguloToRotY(a || 0) : -(a || 0));
      const montados = (window.ColisaoGlobal && view._engine) ? ColisaoGlobal._indice(view._engine) : null;   /* [318ª] objeto montado: vale a malha, não a caixa */
      (m.objects || []).forEach((ob) => {
        if (!ob || ob.visibility === false || ob.tipo === 'piso-chao') return;
        /* [380ª] o índice vale 2 s: um objeto que acabou de sair da cena (longe) ainda constava nele e o raio passava pelos dois testes */
        if (!todos && montados) { const g = montados.get(ob.id); if (g && g.parent) return; }
        const w = +ob.largura || 0, dd = +ob.profundidade || 0, hh = +ob.altura || 0; if (!(w && dd && hh)) return;
        const y0 = (ob.piso || 0) * aP + (+ob.elevacao || 0);
        testar(ob.x, y0 + hh / 2, ob.y, w / 2, hh / 2, dd / 2, rotDe(ob.angulo), ob);
      });
      (m.walls || []).forEach((w) => {
        if (!w || w.visibility === false) return; const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L = Math.hypot(dx, dz); if (L < 0.01) return;
        const hh = +w.height || 2.6, y0 = (w.piso || 0) * aP + (+w.elevacaoBase || 0), esp = Math.max(0.02, +w.espessura || 0.12);
        /* caixa da parede: x local = espessura, z local = comprimento (rotY = atan2(dx, dz), como no motor 3D) */
        testar((w.x1 + w.x2) / 2, y0 + hh / 2, (w.y1 + w.y2) / 2, esp / 2, hh / 2, L / 2, Math.atan2(dx, dz));
      });
      return best;
    }
    /** Onde os PÉS pousam para um impacto em p (normal n). */
    _pouso(view, a) {
      const T = view._engine.THREE, p = a.p.clone();
      if (a.n.y > 0.5) return p;   /* chão, laje, telhado */
      const h = new T.Vector3(a.n.x, 0, a.n.z); if (h.lengthSq() < 1e-6) h.set(0, 0, 1); h.normalize(); p.addScaledVector(h, 0.6);
      let y = 0; try { y = view._surfaceHeightAt ? view._surfaceHeightAt(p.x, p.z, p.y) : 0; } catch (e) { y = 0; }
      p.y = Math.min(a.p.y, Number.isFinite(y) ? y : 0); return p;
    }

    /** prompt-IA: dispara o gancho a partir das coordenadas do mouse (evento) — 3D. */
    launchGrapplingHook(mouseCoords, op = {}) {
      const V = window.View3D; if (!V || !V._engine || !V._camera) return this._motivo354('3D não está pronto');
      /* [354ª] "Sobre o gancho (CTRL + dois cliques), algumas vezes, acaba por não funcionar essa sistemática no 'Ver em 3D' [...] Não sei se é
         variável travada em algum estado" — era: uma viagem que não terminou (o 3D fechado ou a aba escondida no meio dela: o passo só roda
         dentro do laço do 3D) deixava this.viagem preenchida para sempre e todo gancho seguinte era recusado em silêncio. Agora uma viagem
         velha (passou do tempo dela + 2,5 s), de outra abertura do 3D ou com o 3D parado é encerrada antes de lançar a nova. */
      if (this.viagem) {
        const v = this.viagem, idade = performance.now() - v.t0;
        if (idade > ((v.d1 || 0) + (v.d2 || 0)) * 1000 + 2500 || v.view !== V || v.eng !== V._engine || !V._running) { try { this._fim(v, true); } catch (e) { this.viagem = null; } }
        else return this._motivo354('uma viagem do gancho ainda está em curso');
      }
      const a = this._alvoComFolga(V, mouseCoords, op.raio, op.mira); if (!a) { toast('🪝 O gancho não achou onde prender: mire no chão ou num objeto.'); return this._motivo354('nenhuma superfície na mira'); }
      const T = V._engine.THREE, c = V._camera, eye = V.EYE_HEIGHT || 1.65;
      /* [318ª] "Se a gravidade estiver desligada e o gancho for usado, então, ao chegar no destino, a altura (Y) deve se manter": sem gravidade não há
         "pouso" no piso de baixo — fica no ponto mirado (em pé sobre ele, se for uma superfície deitada; senão, 0,6 m afastado dela, na mesma altura) */
      let pes; if (V._gravityEnabled === false) { pes = a.n.y > 0.5 ? a.p.clone() : a.p.clone().addScaledVector(a.n, 0.6).add(new T.Vector3(0, -eye, 0)); } else pes = this._pouso(V, a);
      const de = new T.Vector3(c.x, c.y, c.z), para = new T.Vector3(pes.x, pes.y + eye, pes.z), dist = de.distanceTo(para);
      if (dist < 0.8) { toast('🪝 Você já está nesse ponto.'); return this._motivo354('ponto a menos de 0,8 m'); }
      const vis = this._visuais(V._engine, a);
      try { if (window.StepRecorder) StepRecorder.diag('gancho', { lancado: true, dist: +dist.toFixed(1), via: a.viaPlano ? 'plano do chão' : 'superfície', cursor: op.livre ? 'solto' : 'preso', folga: a.folga ? +a.folga.toFixed(1) : undefined }); } catch (e) { /* ignora */ }
      this.viagem = { view: V, eng: V._engine, a, de, para, dist, fase: 1, t0: performance.now(), d1: durDisparo(a.d || dist) * this.escalaTempo, d2: duracao(dist) * this.escalaTempo, vis, yaw0: c.yaw, pitch0: c.pitch, fov0: V._engine.camera3.fov, arrancou: false };
      this.estat.disparos3D++;
      return true;
    }
    /** Cabo (núcleo + halo), gancho de 3 garras, anel de impacto e faíscas. Tudo marcado para não ser alvo do próprio raio. */
    _visuais(eng, a) {
      const T = eng.THREE, g = new T.Group(); g.name = 'ganchoGrupo'; g.userData.ganchoGuindaste = true;
      const nucleo = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1, 6, 1, true), new T.MeshBasicMaterial({ color: NEON }));
      const halo = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 1, 8, 1, true), new T.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false }));
      [nucleo, halo].forEach((m) => { m.geometry.translate(0, 0.5, 0); m.frustumCulled = false; m.raycast = () => {}; m.userData.ganchoGuindaste = true; g.add(m); });
      /* gancho: haste + 3 garras (arcos de toro) que abrem no impacto */
      const aco = new T.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.3 }), ponta = new T.MeshStandardMaterial({ color: 0x111827, emissive: NEON, emissiveIntensity: 0.9 });
      const hook = new T.Group(); const haste = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.34, 8), aco); haste.position.y = -0.17; hook.add(haste);
      const garras = []; for (let i = 0; i < 3; i++) { const piv = new T.Group(); piv.rotation.y = (i / 3) * Math.PI * 2; const gr = new T.Mesh(new T.TorusGeometry(0.12, 0.018, 6, 10, Math.PI * 0.75), aco); gr.position.set(0.12, -0.3, 0); gr.rotation.z = Math.PI * 0.62; piv.add(gr); const pt = new T.Mesh(new T.ConeGeometry(0.025, 0.07, 6), ponta); pt.position.set(0.2, -0.16, 0); piv.add(pt); hook.add(piv); garras.push(piv); }
      const cab = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), ponta); hook.add(cab);
      hook.traverse((x) => { x.raycast = () => {}; x.userData.ganchoGuindaste = true; x.frustumCulled = false; }); g.add(hook);
      /* anel de choque (orientado pela normal) + faíscas */
      const anel = new T.Mesh(new T.RingGeometry(0.15, 0.24, 32), new T.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      anel.position.copy(a.p).addScaledVector(a.n, 0.03); anel.lookAt(a.p.clone().add(a.n)); anel.raycast = () => {}; anel.visible = false; g.add(anel);
      const N = 40, pos = new Float32Array(N * 3), vel = []; for (let i = 0; i < N; i++) { const v = new T.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 4); v.addScaledVector(a.n, 1.5); vel.push(v); }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(pos, 3));
      const fa = new T.Points(fg, new T.PointsMaterial({ color: 0xd9ff8a, size: 0.09, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); fa.frustumCulled = false; fa.raycast = () => {}; fa.visible = false; g.add(fa);
      eng.scene.add(g);
      return { g, nucleo, halo, hook, garras, anel, fa, vel, tImp: null };
    }
    /** Ponto de saída do cabo (mão direita do personagem), mundo. */
    _mao(V, T) {
      const c = V._camera, fx = -Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = Math.sin(c.yaw);
      return new T.Vector3(c.x + fx * 0.9 + rx * 0.3, c.y - 0.38, c.z + fz * 0.9 + rz * 0.3);
    }
    _cabo(vis, A, B) {
      const T = window.THREE, d = new T.Vector3().subVectors(B, A), L = Math.max(0.001, d.length()), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().divideScalar(L));
      [vis.nucleo, vis.halo].forEach((m) => { m.position.copy(A); m.quaternion.copy(q); m.scale.set(1, L, 1); });
      return q;
    }
    /** Chamado por View3D._update a cada quadro: true enquanto a viagem controla a câmera (física e teclado do jogador suspensos). */
    emViagem(view, dt) {
      const v = this.viagem; if (!v || v.view !== view) return false;
      try { this._passo(v, dt); } catch (e) { console.warn('[Gancho]', e); this._fim(v, true); return false; }
      return !!this.viagem || v.recemTerminou === true;
    }
    _passo(v) {
      const V = v.view, T = v.eng.THREE, c = V._camera, agora = performance.now(), vis = v.vis, cam3 = v.eng.camera3;
      if (V._vel) { V._vel.x = 0; V._vel.y = 0; V._vel.z = 0; }
      if (v.fase === 1) {   /* disparo: o gancho voa da mão até o ponto, puxando o cabo */
        const u = cl((agora - v.t0) / 1000 / v.d1, 0, 1), A = this._mao(V, T), P = A.clone().lerp(v.a.p, u);
        const q = this._cabo(vis, A, P); vis.hook.position.copy(P); vis.hook.quaternion.copy(q); vis.hook.rotateX(Math.PI);   /* garras para a frente */
        vis.garras.forEach((g) => { g.children[0].rotation.z = Math.PI * 0.62 + 0.5 * (1 - u); });
        if (u >= 1) { v.fase = 2; v.t1 = agora; vis.tImp = agora; vis.anel.visible = true; vis.fa.visible = true; vis.hook.position.copy(v.a.p); this._som('impacto', v.a.p); }
        return;
      }
      /* tração */
      const u = cl((agora - v.t1) / 1000 / v.d2, 0, 1), e = cubicInOut(u);
      c.x = v.de.x + (v.para.x - v.de.x) * e; c.y = v.de.y + (v.para.y - v.de.y) * e; c.z = v.de.z + (v.para.z - v.de.z) * e;
      /* olhar: na direção do ponto de ancoragem +1,6 m (no fim, olhando para a frente na direção da viagem) */
      const alvo = new T.Vector3(v.a.p.x, v.a.p.y + 1.6, v.a.p.z), dx = alvo.x - c.x, dy = alvo.y - c.y, dz = alvo.z - c.z, dh = Math.hypot(dx, dz);
      if (dh > 0.8) { const yaw = Math.atan2(-dx, dz), pitch = cl(-Math.atan2(dy, dh), -1.2, 1.2), k = Math.min(1, u * 3); c.yaw = v.yaw0 + (((yaw - v.yaw0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; c.pitch = v.pitch0 + (pitch - v.pitch0) * k; v.yawF = c.yaw; v.pitchF = c.pitch; }
      if (cam3) { const kick = Math.sin(Math.PI * u) * cl(v.dist / 40, 0.3, 1) * 14; cam3.fov = v.fov0 + kick; cam3.updateProjectionMatrix(); }
      this._cabo(vis, this._mao(V, T), v.a.p);
      /* anel e faíscas do impacto (primeiros 0,6 s) */
      const ti = (agora - vis.tImp) / 1000;
      if (ti < 0.6) { const s = 1 + ti * 9; vis.anel.scale.set(s, s, s); vis.anel.material.opacity = 0.9 * (1 - ti / 0.6); const pa = vis.fa.geometry.attributes.position.array; vis.vel.forEach((vv, i) => { pa[i * 3] = v.a.p.x + vv.x * ti; pa[i * 3 + 1] = v.a.p.y + vv.y * ti - 4.9 * ti * ti; pa[i * 3 + 2] = v.a.p.z + vv.z * ti; }); vis.fa.geometry.attributes.position.needsUpdate = true; vis.fa.material.opacity = 1 - ti / 0.6; vis.garras.forEach((g) => { g.children[0].rotation.z = Math.PI * 0.62 - 0.35 * easeOutBack(Math.min(1, ti * 4)); }); }
      else { vis.anel.visible = false; vis.fa.visible = false; }
      if (u >= 1) this._fim(v, false);
    }
    _fim(v, erro) {
      const V = v.view, c = V._camera;
      if (!erro) { c.x = v.para.x; c.y = v.para.y; c.z = v.para.z; if (v.pitchF != null) c.pitch = cl(v.pitchF * 0.2, -0.3, 0.3); }
      if (V._vel) { V._vel.x = 0; V._vel.y = 0; V._vel.z = 0; } V._grounded = true;
      const cam3 = v.eng.camera3; if (cam3 && v.fov0) { cam3.fov = v.fov0; cam3.updateProjectionMatrix(); }
      /* higiene: tudo do gancho sai da cena com dispose */
      const g = v.vis && v.vis.g; if (g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m) m.dispose(); }); }); }
      this.viagem = null; v.recemTerminou = true;
      if (!erro) {
        this._tranco(V); this._som('chegada', v.para);
        /* setor de pouso: atualiza já (carrega o setor onde o personagem pousou; o resto continua fora da cena) */
        try { if (window.SpatialOcclusionVolumeEngine && SpatialOcclusionVolumeEngine.quadro) { SpatialOcclusionVolumeEngine._tM = 0; SpatialOcclusionVolumeEngine.quadro(0, V, v.eng); } } catch (e) { /* ignora */ }
        try { if (V._map) V._map.camera3D = Object.assign({}, V._map.camera3D || {}, { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }); } catch (e) { /* ignora */ }
        this.ultimo = { x: +c.x.toFixed(2), y: +(c.y - (V.EYE_HEIGHT || 1.65)).toFixed(2), z: +c.z.toFixed(2), dist: +v.dist.toFixed(1) };
      }
    }
    /** Tranco de frenagem: pequena oscilação do olhar por 0,25 s. */
    _tranco(V) { const c = V._camera, p0 = c.pitch, t0 = performance.now(); const f = () => { const t = (performance.now() - t0) / 250; if (t >= 1 || this.viagem) return; c.pitch = p0 + Math.sin(t * Math.PI * 3) * 0.035 * (1 - t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
    /** Som curto (WebAudio do sistema de som, se houver; senão um "clack" sintetizado). */
    _som(tipo, p) {
      try {
        const AM = window.UnifiedAudioManager || window.AudioManager, ctx = (AM && AM.ctx) || null; if (!ctx || ctx.state !== 'running') return;
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo === 'impacto' ? 'square' : 'triangle'; o.frequency.setValueAtTime(tipo === 'impacto' ? 900 : 220, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(tipo === 'impacto' ? 140 : 90, ctx.currentTime + 0.12);
        g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15); o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.16); void p;
      } catch (e) { /* ignora */ }
    }

    /* ═════════════════════════════ 2D ═════════════════════════════ */
    /** Posição do personagem no 2D: câmera do 3D salva no mapa (ou o centro da vista). */
    personagem2D(MV) {
      /* [255ª] Pedido: "no mapa 2D, no 'Modo Navegação', ao segurar o ctrl e dar dois cliques, o personagem deveria ir para a posição do
         clique, porém, atualmente, não está indo. Apenas a animação acontece." CAUSA: o gancho só lia/gravava a câmera do 3D (map.camera3D);
         o boneco do Modo Navegação é outro (MapView._personagem2D). Agora, em Navegação, o gancho parte do boneco e o leva junto. */
      /* [284ª] "No 'Modo Desenho', a sistemática do gancho não está funcionando. A animação é feita, porém a posição não fica conforme a
         animação [...] Ao ir para o 'Ver em 3D', a nova posição não é atualizada." CAUSA: fora do Modo Navegação o gancho partia de/gravava
         map.camera3D, um campo que o 3D não lê mais. O personagem é UM só (MapView._personagem2D ↔ View3D._v3dEstadoSalvo): agora o gancho
         parte dele e o move em QUALQUER modo do 2D. */
      const P = MV._personagem2D; if (P && Number.isFinite(+P.x) && Number.isFinite(+P.y)) return { x: +P.x, y: +P.y };
      const S = window.View3D && View3D._v3dEstadoSalvo; if (S && Number.isFinite(+S.x) && Number.isFinite(+S.z)) return { x: +S.x, y: +S.z };
      const m = MV._map, c = m && m.camera3D, R = MV._renderer; if (c && Number.isFinite(+c.x) && Number.isFinite(+c.z)) return { x: +c.x, y: +c.z }; return { x: R.view.cx, y: R.view.cy };
    }
    /** [354ª] o gancho não foi lançado: guarda o motivo (rodapé do gravador de passos) e devolve false */
    _motivo354(m) { this.ultimoMotivo354 = m; try { if (window.StepRecorder) StepRecorder.diag('gancho', { lancado: false, motivo: m }); } catch (e) { /* ignora */ } return false; }
    /** 2D: gancho até o ponto de mundo (x, y) do mapa. */
    lancar2D(MV, wx, wy) {
      if (this.v2d && performance.now() - this.v2d.t0 > ((this.v2d.d1 || 0) + (this.v2d.d2 || 0)) * 1000 + 2500) this.v2d = null;   /* [354ª] viagem do 2D que ficou presa */
      if (!MV || !MV._renderer || !MV._map) return this._motivo354('mapa 2D não está pronto'); if (this.v2d) return this._motivo354('uma viagem do gancho ainda está em curso (2D)');
      const R = MV._renderer, de = this.personagem2D(MV), dist = Math.hypot(wx - de.x, wy - de.y); if (dist < 0.3) return this._motivo354('ponto a menos de 0,3 m');
      /* [354ª] pers/gancho já nascem preenchidos: o desenho do 2D podia rodar antes do 1º passo e dava "Cannot read properties of undefined (reading 'x')" */
      this.v2d = { MV, de, para: { x: wx, y: wy }, cx0: R.view.cx, cy0: R.view.cy, t0: performance.now(), d1: durDisparo(dist) * this.escalaTempo, d2: duracao(dist) * this.escalaTempo, dist, fase: 1, pers: { x: de.x, y: de.y }, gancho: { x: de.x, y: de.y }, u: 0 };
      this.estat.disparos2D++; const f = () => { if (!this.v2d) return; this._passo2D(); MV._redrawDirty = true; MV._needsRender = true; if (this.v2d) requestAnimationFrame(f); }; requestAnimationFrame(f);
      return true;
    }
    _passo2D() {
      const v = this.v2d, R = v.MV._renderer, agora = performance.now();
      if (v.fase === 1) { v.u = cl((agora - v.t0) / 1000 / v.d1, 0, 1); v.gancho = { x: v.de.x + (v.para.x - v.de.x) * v.u, y: v.de.y + (v.para.y - v.de.y) * v.u }; v.pers = v.de; if (v.u >= 1) { v.fase = 2; v.t1 = agora; } return; }
      const u = cl((agora - v.t1) / 1000 / v.d2, 0, 1), e = cubicInOut(u); v.u2 = u; v.gancho = v.para;
      v.pers = { x: v.de.x + (v.para.x - v.de.x) * e, y: v.de.y + (v.para.y - v.de.y) * e };
      R.view.cx = v.cx0 + (v.para.x - v.cx0) * e; R.view.cy = v.cy0 + (v.para.y - v.cy0) * e;   /* a vista ortográfica centraliza o ponto */
      /* [255ª] Modo Navegação: o boneco do 2D desliza pelo cabo e fica no ponto (direção = a do voo) */
      const PN = v.MV._personagem2D || (v.MV._personagem2D = { x: v.de.x, y: v.de.y, angulo: 0 }); if (PN) { PN.x = v.pers.x; PN.y = v.pers.y; PN.angulo = Math.atan2(v.para.y - v.de.y, v.para.x - v.de.x); v.MV._redrawDirty = true; }
      if (u >= 1) {
        const m = v.MV._map, c = m.camera3D || {}, eye = (window.View3D && View3D.EYE_HEIGHT) || 1.65, ang = Math.atan2(-(v.para.x - v.de.x), v.para.y - v.de.y);
        m.camera3D = Object.assign({}, c, { x: v.para.x, z: v.para.y, y: (Number.isFinite(+c.y) && c.y > 0 && c.y < 6 ? c.y : eye), yaw: ang, pitch: 0 });
        /* [284ª] o personagem fica no ponto e o 3D abre ali (o estado salvo do 3D também é atualizado, com a mesma direção) */
        const PF = v.MV._personagem2D || (v.MV._personagem2D = {}); PF.x = v.para.x; PF.y = v.para.y; PF.angulo = Math.atan2(v.para.y - v.de.y, v.para.x - v.de.x);
        try { const V3 = window.View3D; if (V3 && !V3._running && V3._v3dEstadoSalvo) { const sv = V3._v3dEstadoSalvo; sv.x = v.para.x; sv.z = v.para.y; sv.yaw = PF.angulo - Math.PI / 2; sv.pitch = 0; if (sv.gravityEnabled !== false) sv.y = Math.max(eye, +sv.y || eye); sv.p2d = { x: PF.x, y: PF.y, angulo: PF.angulo }; } } catch (e) { /* ignora */ }
        try { if (window.PersonagemMapa && PersonagemMapa.capturarAtual && v.MV._map && v.MV._map.id) { const est = PersonagemMapa.capturarAtual(); if (est) PersonagemMapa.guardarParaMapa(v.MV._map.id, est); } } catch (e) { /* ignora */ }
        try { if (v.MV._saveMap) v.MV._saveMap('gancho', { silencioso: true }); } catch (e) { /* ignora */ }
        this.ultimo2D = { x: +v.para.x.toFixed(2), y: +v.para.y.toFixed(2) }; v.fim = agora; this._onda2D = { x: v.para.x, y: v.para.y, t0: agora }; this.v2d = null;
        const MV = v.MV; const f = () => { if (!this._onda2D || performance.now() - this._onda2D.t0 > 700) { this._onda2D = null; MV._redrawDirty = true; return; } MV._redrawDirty = true; requestAnimationFrame(f); }; requestAnimationFrame(f);
      }
    }
    /** Desenho 2D (gancho Desenho2DExtra do mapview): personagem, cabo neon, gancho e a onda do pouso. */
    desenhar2D(ctx, R) {
      const v = this.v2d, o = this._onda2D; if (!v && !o) return; const W = (x, y) => R.worldToScreen(x, y); ctx.save(); ctx.lineCap = 'round';
      if (v && v.pers && v.gancho) {
        const P = W(v.pers.x, v.pers.y), G = W(v.gancho.x, v.gancho.y);
        ctx.strokeStyle = 'rgba(57,255,20,.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(G.x, G.y); ctx.stroke();
        ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(G.x, G.y); ctx.stroke();
        /* gancho: 3 garras */
        const a = Math.atan2(G.y - P.y, G.x - P.x); ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 2.5; [-0.9, 0, 0.9].forEach((da) => { ctx.beginPath(); ctx.arc(G.x - Math.cos(a) * 6, G.y - Math.sin(a) * 6, 8, a + da - 0.9, a + da + 0.9); ctx.stroke(); });
        ctx.fillStyle = '#39ff14'; ctx.beginPath(); ctx.arc(G.x, G.y, 3.5, 0, Math.PI * 2); ctx.fill();
        /* personagem ([255ª] em Navegação o próprio boneco do 2D já é desenhado andando pelo cabo — não duplica) */
        if (!(v.MV && v.MV._personagem2D)) {   /* [284ª] o boneco do 2D já é desenhado (em qualquer modo) */
        ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y - 3, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(P.x - 1.5, P.y, 3, 5);
        }
        ctx.fillStyle = 'rgba(15,23,42,.85)'; ctx.font = 'bold 11px system-ui,sans-serif'; const txt = '🪝 ' + v.dist.toFixed(v.dist < 100 ? 1 : 0) + ' m'; const tw = ctx.measureText(txt).width + 10; ctx.fillRect(P.x + 12, P.y - 24, tw, 17); ctx.fillStyle = '#d9ff8a'; ctx.fillText(txt, P.x + 17, P.y - 11);
      }
      if (o) { const C = W(o.x, o.y), t = (performance.now() - o.t0) / 700; ctx.strokeStyle = 'rgba(57,255,20,' + (1 - t).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(C.x, C.y, 8 + t * 40, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
  }

  const GHE = new GrapplingHookEngine();
  window.GrapplingHookEngine = GHE; window.GrapplingHookEngineClass = GrapplingHookEngine;

  /* ── entrada: Ctrl + duplo clique (captura global) ── */
  function aoDuploClique(e) {
    if (!e.ctrlKey) return;
    const V = window.View3D, cv3 = V && V._engine ? canvas3D(V) : null;
    /* [354ª] o ponteiro pode estar travado em outro elemento do 3D (a moldura do zoom da câmera, por exemplo): vale qualquer um dentro dele */
    const pl = document.pointerLockElement, travado3D = !!(pl && V && V._container && (pl === cv3 || V._container.contains(pl)));
    if (V && V._running && cv3 && cv3.isConnected && (e.target === cv3 || travado3D || (V._container && V._container.contains(e.target) && e.target.tagName === 'CANVAS'))) {
      if (V._buildTool) { recusaFerramenta(V); return; }   /* só com o "🎯 Mirar" */
      e.preventDefault(); e.stopImmediatePropagation(); if (performance.now() - (GHE._viaMouse || -1e4) < 900) return;   /* [380ª] o segundo clique já lançou: este aviso do navegador chega depois e era contado como recusa */
      const p = _pr; _pr = null; GHE.launchGrapplingHook(e, p && performance.now() - p.t < 900 ? { raio: p.raio, livre: p.livre, mira: p.mira } : {}); return;
    }
    const MV = window.MapView, R = MV && MV._renderer;
    if (R && R.canvas && e.target === R.canvas && R.canvas.isConnected) {
      const r = R.canvas.getBoundingClientRect(), sx = (e.clientX - r.left) * (R.canvas.width / r.width), sy = (e.clientY - r.top) * (R.canvas.height / r.height);
      const w = R.screenToWorldBruto ? R.screenToWorldBruto(sx, sy) : R.screenToWorld(sx, sy);
      e.preventDefault(); e.stopImmediatePropagation(); GHE.lancar2D(MV, w.x, w.y);
    }
  }
  window.addEventListener('dblclick', aoDuploClique, true);
  /* Ctrl+clique no 3D: o navegador às vezes não gera 'dblclick' (pointer lock) — dois mousedown com Ctrl em ≤ 500 ms (o tempo do Windows) valem.
     [380ª V7] Com o mouse SOLTO, o primeiro clique prende o mouse no 3D, e o segundo já não tem cursor: a mira virava o centro da tela, e não o ponto
     clicado (o gancho ia para outro lugar, ou para lugar nenhum). Agora vale a mira do PRIMEIRO clique, que é o que a pessoa apontou. Com o mouse
     preso também: o tranco da mão entre os dois cliques não tira a mira do objeto. */
  const recusaFerramenta = (V) => { toast('🪝 O gancho só funciona com o 🎯 Mirar escolhido no rodapé.'); return GHE._motivo354('ferramenta "' + (V._buildTool.tipo || V._buildTool.id || V._buildTool) + '" ativa no rodapé (o gancho só vale com o 🎯 Mirar)'); };
  let _pr = null;   /* primeiro clique: { t, livre, raio } */
  window.addEventListener('mousedown', (e) => {
    if (!e.ctrlKey || e.button !== 0) return; const V = window.View3D, cv3 = V && V._engine ? canvas3D(V) : null;
    const pl = document.pointerLockElement, preso = !!(pl && cv3 && (pl === cv3 || (V._container && V._container.contains(pl))));   /* [354ª] trava em qualquer elemento do 3D */
    if (!cv3 || !(preso || e.target === cv3) || V._buildTool) return; const t = performance.now();
    if (_pr && t - _pr.t < 500) { const p = _pr; _pr = null; GHE._viaMouse = t; GHE.launchGrapplingHook(e, { raio: p.raio, livre: p.livre, mira: p.mira }); return; }
    let raio = null; try { raio = GHE._raio(V, e); } catch (x) { raio = null; } _pr = { t, livre: !preso, raio, mira: preso ? V._engine._miraAtual || null : null };
  }, true);
  /* desenho 2D */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => GHE.desenhar2D(ctx, R));
})();
