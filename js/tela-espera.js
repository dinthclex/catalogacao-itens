/* =====================================================================================================================
 * js/tela-espera.js — [285ª rodada, 24/10/2026] TELA DE ESPERA CINEMATOGRÁFICA (diretor de câmera com takes em órbita).
 *
 * Pedido: "Sobre uma nova tela de espera do app: 'prompt-IA cinematográfico de fundo'. Deve ser possível ter o jeito atual e este novo método de
 * tela de espera. Deve ser possível ativar/desativar que, depois de passado algum tempo configurável, comece a exibir takes do cenário atual ou
 * dos mapas de exemplo." O prompt pede: cenário 3D vivo ao fundo, câmera em órbita (sin/cos no tempo, lookAt travado no alvo), pontos de
 * interesse (takes: alvo, raio, altura, velocidade) com troca suave por tween depois de X segundos, troca de mapas com fade para preto
 * (descarregando o anterior), botão "Iniciar" centralizado por cima do canvas que faz um fly-in e some com fade, métodos claros de iniciar/
 * parar o laço e flags autoSwitchMaps / autoSwitchTakes / takeDuration nas Configurações 3D.
 *
 * Como ficou:
 *   • Configurações 3D › 🎬 Tela de espera: "Tela de abertura" = Atual (a janela "Modo de operação" de sempre) ou Cinematográfica (o cenário em
 *     órbita com o botão "▶ Iniciar"; ao iniciar, o fly-in termina e a janela de sempre aparece, se estiver ligada); "Depois de um tempo
 *     parado" (liga/desliga + minutos) mostra os takes como protetor de tela — qualquer tecla/clique volta ao app; fonte dos takes = o cenário
 *     atual, os mapas de exemplo (mapas do aparelho com "Exemplo" no nome) ou os dois; duração do take; trocar takes; trocar mapas.
 *   • CinematicDirector: um Engine3D próprio (o mesmo estúdio da documentação dos objetos, com o chão do mapa), takes gerados dos objetos maiores
 *     do mapa (e uma vista geral), órbita contínua, transição por tween (easing) entre takes, fade para preto entre mapas (setScene troca e
 *     descarta a cena anterior), fly-in no fim. iniciar()/parar() ligam e desligam o laço (nada roda quando a tela de espera não está aberta).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const C = (k, pad) => { const v = cfg()['telaEspera285' + k]; return v == null ? pad : v; };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   /* easeInOutCubic (o Tween.Easing.Cubic.InOut) */

  /* ─────────────── takes (pontos de interesse) de um mapa ─────────────── */
  function takesDe(mapa) {
    const objs = (mapa.objects || []).filter((o) => o && o.visibility !== false && (o.largura || 0) * (o.profundidade || 0) * (o.altura || 0) > 0.05);
    const aP = mapa.alturaPiso || 2.8, out = [];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    objs.concat((mapa.walls || []).map((w) => ({ x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 }))).forEach((o) => { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); z0 = Math.min(z0, o.y); z1 = Math.max(z1, o.y); });
    if (!Number.isFinite(x0)) { x0 = -5; x1 = 5; z0 = -5; z1 = 5; }
    const ext = Math.max(6, Math.hypot(x1 - x0, z1 - z0) / 2);
    out.push({ nome: 'Vista geral', alvo: [(x0 + x1) / 2, 1, (z0 + z1) / 2], raio: Math.min(80, ext * 1.15), altura: Math.min(45, ext * 0.55), vel: 0.05 });
    objs.map((o) => ({ o, v: o.largura * o.profundidade * o.altura })).sort((a, b) => b.v - a.v).slice(0, 7).forEach(({ o }) => {
      const tam = Math.max(o.largura, o.profundidade, o.altura), y = (o.piso || 0) * aP + (+o.elevacao || 0) + o.altura / 2;
      out.push({ nome: o.nome || o.tipo, alvo: [o.x, y, o.y], raio: Math.max(2.2, tam * 1.5), altura: Math.max(0.8, tam * 0.45), vel: 0.12 + Math.random() * 0.06 });
    });
    return out;
  }

  /** cenário de demonstração (só quando o aparelho ainda não tem nenhum mapa): uma pequena garagem com veículos e uma bancada */
  function demoMapa() {
    try {
      const M = window.Mapping, R = (window.ObjDet && ObjDet.REG) || {}; if (!M || !M.newMap) return null;
      const m = M.newMap({ nome: 'Demonstração' });
      const add = (x, y, t, p) => { if (!R[t] && !/^(pilar|mesa|piso)$/.test(t)) return; try { const o = M.addObject(m, x, y, t, p || {}); Object.assign(o, p || {}); } catch (e) { /* ignora */ } };
      add(0, 0, 'piso', { largura: 24, profundidade: 16, altura: 0.12, elevacao: 0 });
      add(-5, -2, 'caminhao-lixo', {}); add(3, -2.5, 'carro', {}); add(7, 3, 'bancada', {}); add(-1, 4, 'mesa', {});
      [-10, -4, 2, 8].forEach((x) => { add(x, -7, 'pilar', {}); add(x, 7, 'pilar', {}); });
      return m;
    } catch (e) { return null; }
  }

  /** [286ª] "Deve ter uma opção para, em vez de ficar circundando um ponto fixo, ir deslizando em um carrossel por curvas Bézier suaves ao longo de
   *  regiões do mapa, como se fosse uma viagem olhando de frente. Algumas vezes, olhando de lado." — os pontos de interesse (takes) viram uma
   *  volta fechada (vizinho mais próximo); cada passagem fica do lado de fora do objeto, numa altura de olhos; entre dois pontos, um trecho de
   *  Bézier cúbica com as alças tiradas dos vizinhos (Catmull-Rom → Bézier: B1 = P1 + (P2 − P0)/6, B2 = P2 − (P3 − P1)/6) — curva contínua e
   *  suave na emenda. Um trecho a cada três olha de lado, para o ponto de interesse. */
  function carrossel(mapa, takes) {
    const T = window.THREE; if (!T || !T.CubicBezierCurve3) return null;
    const geral = takes[0], c = geral.alvo, ext = Math.max(4, geral.raio / 1.15);
    let pois = takes.slice(1).map((t) => ({ alvo: t.alvo, r: t.raio }));
    if (pois.length < 3) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pois.push({ alvo: [c[0] + Math.cos(a) * ext * 0.5, 1, c[2] + Math.sin(a) * ext * 0.5], r: ext * 0.3 }); }
    /* volta pelo vizinho mais próximo */
    const ord = [pois.shift()]; while (pois.length) { const u = ord[ord.length - 1].alvo; let k = 0, dm = Infinity; pois.forEach((q, i) => { const d = Math.hypot(q.alvo[0] - u[0], q.alvo[2] - u[2]); if (d < dm) { dm = d; k = i; } }); ord.push(pois.splice(k, 1)[0]); }
    const P = ord.map((q) => { const dx = q.alvo[0] - c[0], dz = q.alvo[2] - c[2], L = Math.hypot(dx, dz) || 1, off = Math.max(1.5, q.r * 0.75); return new T.Vector3(q.alvo[0] + dx / L * off, Math.max(1.6, Math.min(6, q.alvo[1] * 0.8 + 1.2)), q.alvo[2] + dz / L * off); });
    const n = P.length, curva = new T.CurvePath(), at = (i) => P[(i + n) % n];
    for (let i = 0; i < n; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2); curva.add(new T.CubicBezierCurve3(p1.clone(), p1.clone().add(p2.clone().sub(p0).multiplyScalar(1 / 6)), p2.clone().sub(p3.clone().sub(p1).multiplyScalar(1 / 6)), p2.clone())); }
    const modos = P.map((_, i) => (i % 3 === 2 ? 'lado' : 'frente'));
    return { curva, L: Math.max(1, curva.getLength()), n, modos, pois: ord.map((q) => q.alvo) };
  }
  /** [286ª] a cópia do mapa da tela de espera (id 'te286:…') nunca é gravada no aparelho, mesmo se algum gancho de animação pedir */
  (function bloquearGravacao() {
    const D = window.DB; if (!D || !D.saveMap || D.saveMap._te286) { if (!D) setTimeout(bloquearGravacao, 500); return; }
    const s0 = D.saveMap; D.saveMap = function (m) { if (m && typeof m.id === 'string' && m.id.indexOf('te286:') === 0) return Promise.resolve(m); return s0.apply(this, arguments); }; D.saveMap._te286 = true;
  })();

  /** [336ª] salas (cômodos fechados por paredes) do mapa, as maiores primeiro: usa a grade de setores do próprio motor (a mesma da oclusão
   *  por cômodos) — cada região conectada que não toca a borda da grade é um lugar "dentro" de uma construção. Prédios feitos de objetos
   *  (edifício modular etc.) entram pelo maior objeto com altura de andar. */
  function salasDe(E, mapa, max) {
    const out = [], aP = mapa.alturaPiso || 2.8;
    try {
      const occ = E && E._occ; if (occ && occ.byFloor) {
        occ.byFloor.forEach((fl, piso) => {
          const n = fl.nextSector, cont = new Map(), cols = occ.cols, rows = occ.rows, borda = new Set();
          for (let i = 0; i < fl.sectorId.length; i++) { const id = fl.sectorId[i]; if (id < 0) continue; const cx = i % cols, cz = (i / cols) | 0; if (cx === 0 || cz === 0 || cx === cols - 1 || cz === rows - 1) borda.add(id);
            let c = cont.get(id); if (!c) { c = { n: 0, sx: 0, sz: 0 }; cont.set(id, c); } c.n++; c.sx += cx; c.sz += cz; }
          cont.forEach((c, id) => { if (borda.has(id) || c.n < 8) return; const area = c.n * occ.cellSize * occ.cellSize; if (area < 4) return;
            const x = occ.minX + (c.sx / c.n + 0.5) * occ.cellSize, z = occ.minZ + (c.sz / c.n + 0.5) * occ.cellSize;
            if (E._sectorIdAt && E._sectorIdAt(piso, x, z) !== id) return;   /* sala em L: o centro caiu fora dela — pula */
            out.push({ nome: 'Dentro (' + Math.round(area) + ' m²' + (piso ? ', ' + (piso + 1) + 'º andar' : '') + ')', alvo: [x, piso * aP + 1.6, z], raio: Math.max(0.4, Math.min(1.6, Math.sqrt(area) / 6)), altura: 0, vel: 0.09, dentro: true, area });
          });
          void n;
        });
      }
    } catch (e) { /* ignora */ }
    out.sort((a, b) => b.area - a.area);
    return out.slice(0, max);
  }

  class CinematicDirector {
    constructor() { this.ativo = false; this.est = null; this.mapas = []; this.iMapa = 0; this.takes = []; this.iTake = 0; this.ang = 0; this.trans = null; this.raf = 0; }
    async iniciar(modo) {
      if (this.ativo) return; this.ativo = true; this.modo = modo;
      this._ui();
      try {
        if (!window.ObjDocs || !ObjDocs._criarEstudio) throw new Error('estúdio 3D indisponível');
        this.est = await ObjDocs._criarEstudio(Math.max(320, innerWidth), Math.max(240, innerHeight), { chaoDoMapa: true });
        if (!this.ativo) { this.est.dispose(); this.est = null; return; }
        const w = this.est.wrap; w.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden'; w.querySelector('canvas').style.cssText = 'display:block;width:100%;height:100%';
        this.el.insertBefore(w, this.el.firstChild);
        /* [336ª] "deve ter uma opção para usar as configurações de desempenho atuais. Por padrão, ativado. Se não estiver ativada, então usa as
           configurações que já estava usando" — ligada: distância de renderização, Fim (far), neblina e limite de FPS do Ver em 3D (o resto
           — resolução, sombras, LOD, texturas… — o estúdio já herda das Configurações 3D); desligada: como antes (dia fixo, 800 m, sem neblina,
           sem limite de FPS) */
        this.desemp = C('Desempenho336', true) !== false;
        if (this.desemp) { const b = cfg(); try { this.est.engine.setConfig({ renderDistance: b.renderDistance || 42, cameraZFar: b.cameraZFar, neblina3DAtiva: b.neblina3DAtiva !== false }); } catch (e) { /* ignora */ } }
        /* [339ª] Pedido (verbatim): "Verifique se a tela de espera está seguindo as configurações de desempenho selecionadas. Se definiu uma
           resolução de 550 x 350, por exemplo para o 'Ver em 3D', então, a 'Tela de espera' deve ficar com esta resolução se a opção para isso
           estiver marcada." — não seguia: o estúdio herdava só o teto de pixels (Alta/Média/Baixa), não a resolução personalizada. Agora, com
           "Usar as configurações de desempenho atuais", a resolução personalizada (L × A e o encaixe: caber/esticar/original) vale aqui também. */
        if (this.desemp) { const rc = cfg().resolucaoCustom3D, cv = w.querySelector('canvas'); if (rc && rc.w > 0 && rc.h > 0) { try { this.est.engine.setCustomRes3D(Object.assign({}, rc)); } catch (e) { /* ignora */ } if (cv) { cv.style.objectFit = rc.fit === 'caber' ? 'contain' : rc.fit === 'original' ? 'none' : ''; cv.style.objectPosition = rc.fit === 'original' ? 'center' : ''; cv.style.backgroundColor = rc.fit === 'caber' || rc.fit === 'original' ? '#000' : ''; } this.resolucao339 = rc.w + '×' + rc.h; } }
        this.mapas = await this._mapas(); this.iMapa = 0;
        if (!this.mapas.length) throw new Error('nenhum mapa para mostrar');
        await this._carregar(this.mapas[0]);
        this.t0 = performance.now(); this.tTake = this.t0;
        const passo = (t) => { if (!this.ativo) return; this.raf = requestAnimationFrame(passo); const lim = this.desemp ? +cfg().fpsLimite || 0 : 0; if (lim > 0 && t - (this._tq336 || 0) < 1000 / lim - 1) return; this._tq336 = t; try { this._quadro(t); } catch (e) { console.warn('[TelaEspera]', e); } };   /* [336ª] limite de FPS */
        this.raf = requestAnimationFrame(passo);
      } catch (e) { console.warn('[TelaEspera] cinematográfica indisponível:', e); this.legenda.textContent = '(cenário 3D indisponível agora)'; }
    }
    async _mapas() {
      const fonte = C('Fonte', 'ambos'), out = [], atual = window.MapView && MapView._map;
      if (fonte !== 'exemplos' && atual) out.push(atual);
      if (fonte !== 'atual') { try { const todos = (window.DB && DB.getAllMaps) ? await DB.getAllMaps() : []; todos.filter((m) => m && /exemplo/i.test(m.nome || '') && (!atual || m.id !== atual.id)).slice(0, 12).forEach((m) => out.push(m)); } catch (e) { /* ignora */ } }
      if (!out.length && atual) out.push(atual);
      /* na abertura ainda não há mapa aberto: usa os mapas do aparelho e, se não houver nenhum, um cenário de demonstração montado na hora */
      if (!out.length) { try { const todos = (window.DB && DB.getAllMaps) ? await DB.getAllMaps() : []; todos.filter((m) => m && (m.objects || []).length).slice(0, 4).forEach((m) => out.push(m)); } catch (e) { /* ignora */ } }
      if (!out.length) { const demo = demoMapa(); if (demo) out.push(demo); }
      return out;
    }
    async _carregar(mapa) {
      const E = this.est.engine;
      /* [286ª] as animações próprias rodam numa CÓPIA do mapa (id 'te286:…', que nunca é gravada — ver bloquearGravacao): veículos andando,
         coletas, robôs etc. não mexem no mapa de verdade */
      let copia = mapa; try { copia = JSON.parse(JSON.stringify(mapa)); copia.id = 'te286:' + (mapa.id || 'mapa'); } catch (e) { copia = mapa; }
      E.setScene(copia);   /* setScene descarta a cena anterior (geometrias/materiais) antes de montar a nova — sem vazamento ao trocar de mapa */
      if (E.scene.fog && !this.desemp) { E.scene.fog.near = 60; E.scene.fog.far = 400; }
      /* [336ª] "Tendo estruturas, prédios, construções no cenário, deve ter passadas da câmera dentro desses lugares, deve ter opções para isso." */
      this._salas336 = C('Dentro336', true) !== false ? salasDe(E, copia, Math.max(1, Math.min(12, +C('Salas336', 3) || 3))) : [];
      this.mapaAtual = copia; this.takes = takesDe(copia).concat(this._salas336 || []); this.iTake = 0; this.ang = Math.random() * Math.PI * 2; this.trans = null;
      this.view = { _engine: E, _map: copia, _camera: { x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0 }, _telaEspera286: true };
      this.car = C('Movimento', 'orbita') === 'carrossel' ? carrossel(copia, this.takes) : null; this.sCar = 0; this.voltas = 0;
      this.legenda.textContent = '🗺️ ' + (copia.nome || 'Mapa') + ' · ' + (this.car ? '🎠 carrossel' : this.takes[0].nome);
    }
    _pose(take, ang) {
      const a = take.alvo;
      /* [336ª] passada por dentro: a câmera anda devagar num círculo pequeno dentro da sala, na altura dos olhos, olhando para fora (para as paredes) */
      if (take.dentro) { const p = [a[0] + Math.cos(ang) * take.raio, a[1], a[2] + Math.sin(ang) * take.raio]; return { p, alvo: [a[0] + Math.cos(ang + 0.9) * take.raio * 4, a[1] - 0.15, a[2] + Math.sin(ang + 0.9) * take.raio * 4] }; }
      return { p: [a[0] + Math.cos(ang) * take.raio, a[1] + take.altura, a[2] + Math.sin(ang) * take.raio], alvo: a };
    }
    _quadro(t) {
      const E = this.est && this.est.engine; if (!E || !E.renderer) return;
      const dt = Math.min(0.1, (t - (this.tUlt || t)) / 1000); this.tUlt = t;
      const take = this.takes[this.iTake]; this.ang += take.vel * dt;
      let pose = this.car ? this._poseCarrossel(dt) : this._pose(take, this.ang);
      /* troca de take (tween de posição e da mira) ou de mapa (fade); no carrossel, troca de mapa a cada volta completa */
      const dur = Math.max(4, +C('Take', 10)) * 1000;
      if (this.car) { if (!this.fade && !this.flyin && this.voltas >= 1) { this.voltas = 0; if (C('TrocaMapas', true) !== false && this.mapas.length > 1) this._proxMapa(); } }
      else if (!this.trans && !this.fade && t - this.tTake > dur) {
        if (C('TrocaTakes', true) !== false && this.iTake < this.takes.length - 1) this._proxTake(pose, t);
        else if (C('TrocaMapas', true) !== false && this.mapas.length > 1) this._proxMapa();
        else if (C('TrocaTakes', true) !== false && this.takes.length > 1) { this.iTake = -1; this._proxTake(pose, t); }
        else this.tTake = t;
      }
      if (this.trans) {
        const k = Math.min(1, (t - this.trans.t0) / this.trans.dur), e = ease(k), de = this.trans.de, para = this._pose(this.takes[this.iTake], this.ang);
        pose = { p: de.p.map((v, i) => v + (para.p[i] - v) * e), alvo: de.alvo.map((v, i) => v + (para.alvo[i] - v) * e) };
        if (k >= 1) this.trans = null;
      }
      if (this.flyin) {   /* take final: aproximação rápida em direção ao ponto de entrada */
        const k = Math.min(1, (t - this.flyin.t0) / this.flyin.dur), e = ease(k), de = this.flyin.de, a = de.alvo;
        const dir = de.p.map((v, i) => a[i] - v), para = de.p.map((v, i) => v + dir[i] * 0.85);
        pose = { p: de.p.map((v, i) => v + (para[i] - v) * e), alvo: a };
        if (k >= 1 && !this.flyin.fim) { this.flyin.fim = true; this.flyin.cb(); }
      }
      this.poseAtual = pose;
      /* [286ª] "As animações próprias dos objetos devem rodar ao fundo da tela de espera. Isto deve ser uma opção: 'mostrar o cenário parado
         enquanto a câmera se move'." — os ganchos por quadro do 3D (EnvironmentTimeSystem.porQuadro: pás girando, veículos, bandeiras, robôs…)
         rodam também neste motor, com a cópia do mapa; com a opção ligada, nada se mexe além da câmera. */
      if (C('Parado', false) !== true && this.view) {
        const v = this.view; v._camera.x = pose.p[0]; v._camera.y = pose.p[1]; v._camera.z = pose.p[2];
        const ETS = window.EnvironmentTimeSystem; if (ETS && Array.isArray(ETS.porQuadro)) ETS.porQuadro.forEach((fn) => { try { fn(dt, v, E); } catch (e) { /* um gancho que dependa do Ver em 3D não derruba a tela */ } });
      }
      const cam = E.camera3; cam.position.set(pose.p[0], Math.max(0.4, pose.p[1]), pose.p[2]); cam.lookAt(pose.alvo[0], pose.alvo[1], pose.alvo[2]);
      cam.aspect = this.est.canvas.clientWidth / Math.max(1, this.est.canvas.clientHeight); cam.fov = 42; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix();
      E._presentFrame();
    }
    /** [286ª] carrossel: a câmera desliza pela curva Bézier fechada; olha para a frente e, em alguns trechos, de lado (para o ponto de interesse) */
    _poseCarrossel(dt) {
      const K = this.car, vel = Math.max(0.3, +C('Vel', 2.5) || 2.5);
      this.sCar += vel * dt; if (this.sCar >= K.L) { this.sCar -= K.L; this.voltas++; }
      const u = this.sCar / K.L, p = K.curva.getPointAt(u), tg = K.curva.getTangentAt(u);
      const fs = u * K.n, seg = Math.min(K.n - 1, Math.floor(fs)), fr = fs - seg;
      /* peso do "olhar de lado" no trecho: sobe e desce suave (0 nas pontas do trecho) */
      const lado = K.modos[seg] === 'lado' ? Math.sin(Math.PI * Math.min(1, Math.max(0, fr))) : 0, w = ease(Math.min(1, lado * 1.4));
      const frente = [p.x + tg.x * 6, p.y + tg.y * 6 - 0.6, p.z + tg.z * 6], poi = K.pois[(seg + 1) % K.n];
      const alvo = frente.map((v, i) => v + (poi[i] - v) * w);
      return { p: [p.x, p.y, p.z], alvo };
    }
    _proxTake(pose, t) { this.trans = { de: pose, t0: t, dur: 2600 }; this.iTake++; this.tTake = t; this.legenda.textContent = '🗺️ ' + (this.mapaAtual.nome || 'Mapa') + ' · ' + this.takes[this.iTake].nome; }
    async _proxMapa() {
      this.fade = true; this.preto.style.opacity = '1';
      await new Promise((r) => setTimeout(r, 900));
      if (!this.ativo) return;
      this.iMapa = (this.iMapa + 1) % this.mapas.length;
      try { await this._carregar(this.mapas[this.iMapa]); } catch (e) { console.warn('[TelaEspera] mapa', e); }
      this.tTake = performance.now(); this.preto.style.opacity = '0'; setTimeout(() => { this.fade = false; }, 900);
    }
    /** botão Iniciar / Voltar: fly-in + fade da interface; depois para o laço e libera tudo */
    iniciarApp() {
      if (!this.ativo || this.saindo) return; this.saindo = true; this.btn.disabled = true;
      const fim = () => { this.el.style.opacity = '0'; setTimeout(() => this.parar(), 650); };
      if (this.est && this.poseAtual) { this.flyin = { de: this.poseAtual, t0: performance.now(), dur: 1200, cb: fim }; this.ui.style.opacity = '0'; }
      else fim();
    }
    parar() {
      this.ativo = false; cancelAnimationFrame(this.raf); this.raf = 0;
      try { if (this.est) this.est.dispose(); } catch (e) { /* ignora */ } this.est = null;
      if (this.el) this.el.remove(); this.el = null; this.flyin = null; this.trans = null; this.fade = false; this.saindo = false;
      document.removeEventListener('keydown', this._tecla, true); window.removeEventListener('keydown', this._tecla, true);
      const cb = this._aoSair; this._aoSair = null; if (cb) try { cb(); } catch (e) { /* ignora */ }
    }
    _ui() {
      const el = document.createElement('div'); el.id = 'tela-espera285';
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#05070a;transition:opacity .6s ease;overflow:hidden';
      const ocioso = this.modo === 'ocioso';
      el.innerHTML = '<div class="te285-preto" style="position:absolute;inset:0;background:#000;opacity:0;transition:opacity .9s ease;pointer-events:none"></div>'
        + '<div class="te285-ui" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;transition:opacity .5s ease;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)">'
        + '<div style="font:600 13px system-ui,sans-serif;letter-spacing:.18em;color:rgba(255,255,255,.75);text-transform:uppercase;text-shadow:0 1px 6px #000">Catalogação de Itens</div>'
        + '<button type="button" class="te285-btn" style="font:700 20px system-ui,sans-serif;padding:16px 38px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:rgba(20,24,32,.55);color:#fff;cursor:pointer;backdrop-filter:blur(6px);box-shadow:0 6px 30px rgba(0,0,0,.5)">' + (ocioso ? '↩ Voltar ao app' : '▶ Iniciar aplicativo') + '</button>'
        + '<div class="te285-leg" style="position:absolute;left:18px;bottom:16px;font:500 12px system-ui,sans-serif;color:rgba(255,255,255,.8);text-shadow:0 1px 4px #000"></div>'
        + (ocioso ? '<div style="position:absolute;right:18px;bottom:16px;font:500 11px system-ui,sans-serif;color:rgba(255,255,255,.6)">Qualquer tecla ou clique volta ao app</div>' : '')
        + '</div>';
      document.body.appendChild(el); this.el = el; this.ui = el.querySelector('.te285-ui'); this.preto = el.querySelector('.te285-preto'); this.legenda = el.querySelector('.te285-leg'); this.btn = el.querySelector('.te285-btn');
      this.btn.addEventListener('click', () => this.iniciarApp());
      if (ocioso) { const t0 = performance.now(); this._tecla = (e) => { if (performance.now() - t0 < 800 || this.saindo) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.iniciarApp(); }; document.addEventListener('keydown', this._tecla, true); window.addEventListener('keydown', this._tecla, true); /* [337ª] também na janela: com janelas abertas, o atalho delas (Esc…) pegava a tecla antes */ el.addEventListener('pointerdown', (e) => { if (e.target !== this.btn && performance.now() - t0 > 800) this.iniciarApp(); }); }
    }
  }
  const D = new CinematicDirector();

  /* ─────────────── tela de abertura: atual × cinematográfica ─────────────── */
  function instalarAbertura() {
    const CM = window.ClassicMode; if (!CM || !CM.openSplashScreen || CM.openSplashScreen._te285) return !!(CM && CM.openSplashScreen && CM.openSplashScreen._te285);
    const o0 = CM.openSplashScreen.bind(CM);
    let pAbertura = null;
    CM.openSplashScreen = function (opts) {
      const force = !!(opts && opts.force);
      if (pAbertura && !force) return pAbertura;   /* outra chamada automática durante a abertura cinematográfica: espera a mesma */
      /* só a 1ª abertura automática da carga da página vira cinematográfica; Ajuda → "Tela de Abertura" (force) abre a janela de sempre */
      if (D.ativo || force || CM._splashAutoTentadaNesteBoot || CM._te285Mostrada) return o0.apply(this, arguments);
      CM._te285Mostrada = true; const args = arguments;
      pAbertura = (async () => {
        /* no boot as Configurações podem ainda não estar carregadas: espera o MapConfig antes de decidir */
        let modo = 'atual'; try { const c = (window.MapConfig && MapConfig.get) ? await MapConfig.get() : cfg(); modo = (c && c.telaEspera285Modo) || 'atual'; } catch (e) { /* ignora */ }
        if (modo !== 'cinematica') return o0.apply(CM, args);
        return new Promise((res) => { D._aoSair = () => { Promise.resolve(o0.apply(CM, args)).then(res, res); }; D.iniciar('abertura'); });
      })();
      pAbertura.then(() => { pAbertura = null; }, () => { pAbertura = null; });
      return pAbertura;
    };
    CM.openSplashScreen._te285 = true; return true;
  }
  if (!instalarAbertura()) { const t = setInterval(() => { if (instalarAbertura()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 30000); }

  /* ─────────────── depois de um tempo parado: takes como protetor de tela ─────────────── */
  let ultimaAtividade = performance.now();
  /* [337ª] "A tela de espera deve funcionar em qualquer tela ativa do app, depois de o teclado e o mouse ficarem parados pelo tempo configurado. Isso deve
   *  ser opcional." — a atividade é vista no documento inteiro (também rolagem e digitação em campos); com "Em qualquer tela do app" (padrão: ligado) ela
   *  começa mesmo com janelas e configurações abertas, no Ver em 3D, nas Configurações, na lista…; desligado, como antes (só sem janela aberta). */
  const marcarAtividade = () => { if (!D.ativo) ultimaAtividade = performance.now(); };
  ['pointerdown', 'pointermove', 'mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'input'].forEach((ev) => window.addEventListener(ev, marcarAtividade, { capture: true, passive: true }));
  document.addEventListener('scroll', marcarAtividade, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) marcarAtividade(); });
  setInterval(() => {
    if (D.ativo || C('Ocioso', false) !== true || document.hidden) return;
    const min = Math.max(0.25, +C('Minutos', 5) || 5);
    if (performance.now() - ultimaAtividade < min * 60000) return;
    if (document.querySelector('#classicmode-splash-backdrop')) return;   /* a tela de abertura já está na frente */
    if (C('QualquerTela337', true) === false && document.querySelector('.modal-backdrop:not(.mc365-oculto)')) return;   /* [365ª] a folha 3D oculta não conta · [337ª] opção desligada: não interrompe janelas abertas (como antes) */
    D.iniciar('ocioso'); D._aoSair = () => { ultimaAtividade = performance.now(); };
  }, 5000);

  /* seção das Configurações 3D */
  function secaoHtml() {
    const c = cfg(), v = (k, p) => (c['telaEspera285' + k] == null ? p : c['telaEspera285' + k]);
    return '<div class="mapconfig-section" id="mc-sec-telaespera285"><h4>🎬 Tela de espera</h4>'
      /* [288ª] opção "Atual (janela Modo de operação)" → "janela Modo de operação" (pedido) */
      + '<label class="field"><span class="lbl">Tela de abertura</span><select id="mc-te285-modo" title="Janela Modo de operação: a janela de sempre (Modo de operação). Cinematográfica: o cenário 3D em órbita com o botão ▶ Iniciar; ao iniciar, a janela de sempre aparece (se estiver ligada)."><option value="atual"' + (v('Modo', 'atual') !== 'cinematica' ? ' selected' : '') + '>janela Modo de operação</option><option value="cinematica"' + (v('Modo', 'atual') === 'cinematica' ? ' selected' : '') + '>Cinematográfica (cenário 3D em órbita + ▶ Iniciar)</option></select></label>'
      /* [336ª] desempenho atual, passadas por dentro e por que há duas telas de abertura */
      + '<div class="d" style="font-size:12px;opacity:.85;margin:4px 0 2px">A diferença entre as duas aparece <b>ao recarregar a página</b> (é a tela da abertura do app): <b>janela Modo de operação</b> = a janela de escolha de sempre; <b>Cinematográfica</b> = o cenário em 3D girando atrás do botão ▶ Iniciar e, ao iniciar, a mesma janela. Para ver sem recarregar, use "▶ Ver agora".</div>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-te336-desempenho"' + (v('Desempenho336', true) !== false ? ' checked' : '') + '><span><span class="t">Usar as configurações de desempenho atuais</span><br><span class="d">Padrão: ligado. A tela de espera usa a mesma resolução (inclusive a personalizada, ex.: 550 × 350), distância de renderização, Fim (far), neblina e limite de FPS do Ver em 3D. Desligado: como antes (800 m, sem neblina, sem limite de FPS — mais bonito e mais pesado).</span></span></label>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-te336-dentro"' + (v('Dentro336', true) !== false ? ' checked' : '') + '><span><span class="t">Passadas por dentro das construções</span><br><span class="d">Padrão: ligado. Além das vistas de fora, a câmera entra nas salas (cômodos fechados por paredes), na altura dos olhos, e passeia olhando em volta.</span></span></label>'
      + '<label style="display:flex;align-items:center;gap:6px;font-size:12.5px;margin:4px 0 0 26px">Salas por mapa (as maiores) <input type="number" id="mc-te336-salas" min="1" max="12" step="1" style="width:60px" value="' + v('Salas336', 3) + '"></label>'
      + '<label class="radio-opt" style="margin-top:8px"><input type="checkbox" id="mc-te285-ocioso"' + (v('Ocioso', false) === true ? ' checked' : '') + '><span><span class="t">Depois de um tempo parado, mostrar takes do cenário</span><br><span class="d">Como um protetor de tela: qualquer tecla ou clique volta ao app.</span></span></label>'
      + '<label class="radio-opt" style="margin:4px 0 0 26px"><input type="checkbox" id="mc-te337-qualquer"' + (v('QualquerTela337', true) !== false ? ' checked' : '') + '><span><span class="t">Em qualquer tela do app</span><br><span class="d">Padrão: ligado. Vale em todas as telas (mapa 2D, Ver em 3D, lista, Configurações…), mesmo com janelas abertas: o que conta é o teclado e o mouse parados pelo tempo escolhido. Desligado: só começa quando não há nenhuma janela aberta.</span></span></label>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:12.5px">'
      + '<label style="display:flex;align-items:center;gap:6px">Depois de (min) <input type="number" id="mc-te285-min" min="0.25" max="240" step="0.25" style="width:70px" value="' + v('Minutos', 5) + '"></label>'
      + '<label style="display:flex;align-items:center;gap:6px">Takes de <select id="mc-te285-fonte"><option value="ambos"' + (v('Fonte', 'ambos') === 'ambos' ? ' selected' : '') + '>Cenário atual + mapas de exemplo</option><option value="atual"' + (v('Fonte', 'ambos') === 'atual' ? ' selected' : '') + '>Só o cenário atual</option><option value="exemplos"' + (v('Fonte', 'ambos') === 'exemplos' ? ' selected' : '') + '>Só os mapas de exemplo</option></select></label>'
      + '<label style="display:flex;align-items:center;gap:6px" title="Tempo que a câmera passa em cada ponto de interesse antes de mudar (takeDuration)">Cada take (s) <input type="number" id="mc-te285-take" min="4" max="120" step="1" style="width:60px" value="' + v('Take', 10) + '"></label></div>'
      /* [286ª] movimento da câmera (órbita × carrossel Bézier), velocidade do carrossel e cenário parado × animado */
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:12.5px"><label style="display:flex;align-items:center;gap:6px" title="Órbita: a câmera circunda cada ponto de interesse. Carrossel: desliza por curvas Bézier suaves passando pelas regiões do mapa, como uma viagem olhando para a frente (alguns trechos olham de lado)">Movimento <select id="mc-te286-mov"><option value="orbita"' + (v('Movimento', 'orbita') !== 'carrossel' ? ' selected' : '') + '>Órbita em volta dos pontos de interesse</option><option value="carrossel"' + (v('Movimento', 'orbita') === 'carrossel' ? ' selected' : '') + '>Carrossel por curvas Bézier (viagem)</option></select></label>'
      + '<label style="display:flex;align-items:center;gap:6px" title="Velocidade da câmera no carrossel">Velocidade do carrossel (m/s) <input type="number" id="mc-te286-vel" min="0.3" max="30" step="0.1" style="width:64px" value="' + v('Vel', 2.5) + '"></label></div>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-te286-parado"' + (v('Parado', false) === true ? ' checked' : '') + '><span><span class="t">Mostrar o cenário parado enquanto a câmera se move</span><br><span class="d">Desmarcado: as animações próprias dos objetos (pás girando, veículos, robôs, bandeiras…) rodam ao fundo — numa cópia do mapa, sem alterar o mapa de verdade.</span></span></label>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-te285-takes"' + (v('TrocaTakes', true) !== false ? ' checked' : '') + '><span><span class="t">Trocar de ponto de interesse no mesmo mapa (autoSwitchTakes)</span></span></label>'
      + '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" id="mc-te285-mapas"' + (v('TrocaMapas', true) !== false ? ' checked' : '') + '><span><span class="t">Trocar de mapa com fade para preto (autoSwitchMaps)</span><br><span class="d">"Mapas de exemplo" = mapas deste aparelho com "Exemplo" no nome (importe os de assets/exemplos).</span></span></label>'
      + '<button type="button" class="btn secondary sm" id="mc-te285-ver" style="margin-top:8px">▶ Ver agora</button></div>';
  }
  function ligarSecao(modal) {
    const MC = window.MapConfig, q = (id) => modal.querySelector('#' + id); if (!q('mc-sec-telaespera285')) return;
    const s = (k, val) => MC.set({ ['telaEspera285' + k]: val });
    q('mc-te285-modo').addEventListener('change', (e) => s('Modo', e.target.value));
    q('mc-te285-ocioso').addEventListener('change', (e) => s('Ocioso', e.target.checked));
    q('mc-te337-qualquer')?.addEventListener('change', (e) => s('QualquerTela337', e.target.checked));
    q('mc-te285-min').addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (v > 0) s('Minutos', v); });
    q('mc-te285-fonte').addEventListener('change', (e) => s('Fonte', e.target.value));
    q('mc-te285-take').addEventListener('change', (e) => { const v = parseFloat(e.target.value); if (v >= 4) s('Take', v); });
    q('mc-te285-takes').addEventListener('change', (e) => s('TrocaTakes', e.target.checked));
    q('mc-te286-mov')?.addEventListener('change', (e) => s('Movimento', e.target.value));
    q('mc-te286-vel')?.addEventListener('change', (e) => { const x = parseFloat(e.target.value); if (x > 0) s('Vel', x); });
    q('mc-te286-parado')?.addEventListener('change', (e) => s('Parado', e.target.checked));
    q('mc-te285-mapas').addEventListener('change', (e) => s('TrocaMapas', e.target.checked));
    q('mc-te336-desempenho')?.addEventListener('change', (e) => s('Desempenho336', e.target.checked));
    q('mc-te336-dentro')?.addEventListener('change', (e) => s('Dentro336', e.target.checked));
    q('mc-te336-salas')?.addEventListener('change', (e) => { const x = Math.round(+e.target.value); if (x >= 1) s('Salas336', Math.min(12, x)); });
    q('mc-te285-ver').addEventListener('click', () => { D.iniciar('ocioso'); });
  }
  window.TelaEspera285 = { D, takesDe, secaoHtml, ligarSecao, CinematicDirector, carrossel, _ociosoHa: () => performance.now() - ultimaAtividade, _zerar337: (ms) => { ultimaAtividade = performance.now() - (ms || 0); } };
})();
