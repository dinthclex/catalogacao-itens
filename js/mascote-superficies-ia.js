/* js/mascote-superficies-ia.js — [345ª rodada] MASCOTES (Ovelha e Urso) andando nas superfícies de verdade + opções de comportamento
 * (window.MascoteSuperficies345).
 *
 * Pedido (343ª, item 19): o mascote anda no ar; deve andar nas superfícies, escadas e objetos; opções de IA para os dois mascotes (ovelha, urso).
 *
 * Causa (js/core/FriendlyCompanionNPC.js, 169ª/172ª): a altura do mascote era sempre `piso × pé-direito`. Num mapa em que o 2º andar é
 * desenhado com elevação (o IF-mapa: piso 0 com a laje a 3,53 m e as paredes a 3,66 m), em rampas, degraus soltos, palcos, tapetes ou em cima
 * de um objeto baixo, ele ficava no ar ou enterrado; descendo de um degrau, "flutuava" até o fim da tarefa.
 *
 * O que faz:
 *   • ALTURA PELA SUPERFÍCIE: a cada quadro, o pé do mascote vai para a superfície mais alta debaixo dele que ele alcança dando um passo
 *     (Mapping.alturaDoPiso — o mesmo chão do jogador: pisos, lajes, degraus, rampas, tampos de objetos baixos), com degrau máximo de 0,35 m
 *     (Urso) / 0,40 m (Ovelha). Descer é com gravidade (cai até a superfície de baixo); subir um degrau é suave.
 *   • OBSTÁCULO: se o próximo passo exige subir mais que o degrau máximo (mesa, armário, parede sem vão), ele não atravessa nem sobe pelo ar:
 *     volta ao ponto anterior, e a tarefa de caminhar termina ali (a rotina sorteia outra).
 *   • NA ESCADA: a tarefa "usar a escada" (NavegacaoAndares) continua mandando no Y — com o chão real por baixo como piso mínimo.
 *   • COMPORTAMENTO (painel 🐑 Mascote assistente › Comportamento, um para cada mascote):
 *       Autônomo (padrão: patrulha, inspeciona PCs/racks/impressoras e descansa) · Seguir você (fica a ~1,8 m da câmera, no mesmo chão) ·
 *       Ficar parado (só olha e conversa) · Explorar (passeios mais longos, sobe em degraus e objetos baixos, muda de andar mais vezes);
 *     Velocidade (devagar, normal, rápida) e "Pode subir em objetos baixos" (padrão: sim).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const DEGRAU = { ovelha: 0.40, urso: 0.35 }, GRAV = 9.8;
  const VEL = { devagar: 0.6, normal: 1, rapida: 1.6 };
  const COMP = [['autonomo', 'Autônomo (patrulha, inspeciona e descansa)'], ['seguir', 'Seguir você'], ['parado', 'Ficar parado (só olha e conversa)'], ['explorar', 'Explorar (passeios longos, sobe em degraus e objetos baixos)']];
  const M = () => window.FriendlyCompanionNPC;
  const opc = (tipo) => { const c = (M() && M().cfg) || {}; const o = (c.ia345 && c.ia345[tipo]) || {}; return { comp: o.comp || 'autonomo', vel: o.vel || 'normal', objetos: o.objetos !== false }; };

  const _np = new WeakMap();
  function naoPiso(m) { const n = (m.objects || []).length, c = _np.get(m); if (c && c.n === n) return c.l; const l = [...new Set((m.objects || []).map((q) => q.tipo).filter((t) => !/piso|laje|escada|degrau|rampa|palco|plataforma|tablado|tapete/.test(String(t))))]; _np.set(m, { n, l }); return l; }
  function chao(n, x, z, ate) {
    const m = n.mapa && n.mapa(); if (!m || !window.Mapping || !Mapping.alturaDoPiso) return n.piso * n._H();
    const o = opc(n.tipo), ign = o.objetos ? [] : null;
    let h = 0; try { h = Mapping.alturaDoPiso(m, x, z, { limite: ate }); } catch (e) { h = n.piso * n._H(); }
    if (ign === null) { /* sem subir em objetos: só pisos/lajes/escadas/rampas contam acima do chão do andar */
      try { h = Mapping.alturaDoPiso(m, x, z, { limite: ate, ignorarTipos: naoPiso(m) }); } catch (e) { /* mantém */ }
    }
    return isFinite(h) ? h : 0;
  }
  function instalar() {
    const Ma = M(), C = Ma && Ma.FriendlyCompanionNPC; if (!C || !C.prototype || C.prototype._sup345) return !!(C && C.prototype && C.prototype._sup345); C.prototype._sup345 = true;
    const q0 = C.prototype.quadro, ap0 = C.prototype._aplicarPos, sr0 = C.prototype.sortearRotina;
    /* altura real antes de aplicar a posição */
    C.prototype._aplicarPos = function () {
      try {
        const deg = DEGRAU[this.tipo] || 0.38, y0 = this._yReal345 != null ? this._yReal345 : this.pos.y;
        /* [378ª] parado, o chão debaixo dele só é conferido de novo a cada 0,7 s (era a cada quadro: ~1,5 ms percorrendo pisos e lajes do mapa) */
        const ag378 = performance.now(), c378 = this._chao378; let alvo;
        if (c378 && !this._naEscada && ag378 - c378.t < 700 && Math.abs(c378.x - this.pos.x) + Math.abs(c378.z - this.pos.z) < 0.015) alvo = c378.h; else { alvo = chao(this, this.pos.x, this.pos.z, y0 + deg); this._chao378 = { t: ag378, x: this.pos.x, z: this.pos.z, h: alvo }; }
        /* [358ª] "Verifique a colisão do mascote, para evitar que fique voando ou, quando subir uma escada, acabe por subir mais do que deve." —
           na escada valia o MAIOR entre o chão e a altura da reta pé→topo (piso × pé-direito): acima dos degraus ele "voava" e no fim ia até o
           pé-direito cheio, mesmo com a escada chegando mais baixo. Agora, achando o degrau de verdade debaixo dele (até 60 cm da reta), vale o
           degrau; só sem chão nenhum ali (escada sem malha de apoio) é que segue a reta. */
        if (this._naEscada) { const real = chao(this, this.pos.x, this.pos.z, y0 + Math.max(deg, 0.3) + 0.12); alvo = (isFinite(real) && real > this.pos.y - 0.6) ? real : this.pos.y; }
        const dt = Math.min(0.1, this._dt345 || 0.016);
        let y = y0;
        if (alvo > y + 1e-3) y = Math.min(alvo, y + Math.max(0.6, (alvo - y) * 12) * dt);          /* sobe o degrau suave */
        else if (alvo < y - 1e-3) { this._vq345 = (this._vq345 || 0) + GRAV * dt; y = Math.max(alvo, y - this._vq345 * dt); }   /* cai com gravidade */
        if (Math.abs(y - alvo) < 1e-3 || alvo >= y) this._vq345 = 0;
        this._yReal345 = y; this.pos.y = y; this._chao345 = alvo;
      } catch (e) { /* mantém a altura de antes */ }
      return ap0.apply(this, arguments);
    };
    const col0 = C.prototype.colocar;
    C.prototype.colocar = function () { this._yReal345 = null; this._vq345 = 0; const r = col0.apply(this, arguments); try { const m = this.mapa && this.mapa(); if (m && window.Mapping) { const h = chao(this, this.pos.x, this.pos.z, this.piso * this._H() + 2.2); this._yReal345 = h; this.pos.y = h; ap0.call(this); } } catch (e) { /* ignora */ } return r; };
    C.prototype.quadro = function (dt, view, eng) {
      this._dt345 = dt; const o = opc(this.tipo), px = this.pos.x, pz = this.pos.z, y0 = this._yReal345 != null ? this._yReal345 : this.pos.y;
      this.perfil = this.perfil || {}; if (this._vBase345 == null) this._vBase345 = this.perfil.velocidade; this.perfil.velocidade = this._vBase345 * (VEL[o.vel] || 1);
      if (o.comp !== this._comp345) { this._comp345 = o.comp; try { this.tarefas.interromper(); } catch (e) { /* ignora */ } }
      if (o.comp === 'parado' && this.estado !== 'INTERACTING') { if (this.tarefas.vazia()) this.tarefas.adicionar(M().Tarefas.ocioso(6)); }
      if (o.comp === 'seguir' && this.estado !== 'INTERACTING' && eng && eng.camera3) seguir(this, eng);
      const r = q0.apply(this, arguments);
      /* obstáculo: o passo pediu subir mais que o degrau → volta e encerra a caminhada */
      try {
        const deg = DEGRAU[this.tipo] || 0.38, moveu = Math.hypot(this.pos.x - px, this.pos.z - pz) > 1e-4;
        if (moveu && !this._naEscada) { const h = chao(this, this.pos.x, this.pos.z, y0 + deg), hLivre = chao(this, this.pos.x, this.pos.z, y0 + 50);
          const bloqueado = hLivre > y0 + deg + 0.02 && hLivre < y0 + 2.4 && Math.abs(h - hLivre) > 0.02;
          if (bloqueado) { this.pos.x = px; this.pos.z = pz; this.vel = 0; this._bloq345 = (this._bloq345 || 0) + 1; const a = this.tarefas.atual; if (a && (a.tipo === 'ir') && this._bloq345 > 3) { try { this.tarefas.interromper(); } catch (e) { /* ignora */ } this._bloq345 = 0; } ap0.call(this); }
          else this._bloq345 = 0;
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    C.prototype.sortearRotina = function () {
      const o = opc(this.tipo);
      if (o.comp === 'parado' || o.comp === 'seguir') { this.tarefas.adicionar(M().Tarefas.ocioso(3)); return; }
      if (o.comp === 'explorar') { const T = M().Tarefas; const p = this.pontoDoPiso(30) || this.pontoDoPiso(); if (p && Math.random() < 0.8) { this.tarefas.adicionar(T.irPara(p.x, p.z, 'explorando')).adicionar(T.ocioso(1 + Math.random() * 2)); return; } }
      return sr0.apply(this, arguments);
    };
    return true;
  }
  function seguir(n, eng) {
    const c = eng.camera3.position, d = Math.hypot(c.x - n.pos.x, c.z - n.pos.z), a = n.tarefas.atual;
    if (d > 2.6 && !(a && a.tipo === 'ir' && a.seg345 && Math.hypot(a.seg345.x - c.x, a.seg345.z - c.z) < 0.8)) {
      const k = (d - 1.8) / d, x = n.pos.x + (c.x - n.pos.x) * k, z = n.pos.z + (c.z - n.pos.z) * k;
      const t = Object.assign(M().Tarefas.irPara(x, z, 'seguindo você'), { limite: 20, seg345: { x: c.x, z: c.z } }); n.tarefas.interromper(t);
    } else if (d < 2.6 && (!a || a.tipo !== 'ir') && n.tarefas.vazia()) n.tarefas.adicionar(M().Tarefas.olharPara(c.x, c.z));
  }
  /* painel 🐑 Mascote assistente: seção Comportamento (por mascote) */
  function instalarPainel() {
    const Ma = M(), P = Ma && Ma.Painel; if (!P || !P.render || P._r345) return !!(P && P._r345); P._r345 = true;
    const r0 = P.render;
    P.render = function () {
      const r = r0.apply(this, arguments);
      try {
        const c = this._p && this._p.corpo; if (!c || c.querySelector('.ia345')) return r;
        const tipo = Ma.cfg.tipo === 'urso' ? 'urso' : 'ovelha', o = opc(tipo), nome = tipo === 'urso' ? 'do Urso' : 'da Ovelha';
        const box = document.createElement('div'); box.className = 'ia345'; box.style.cssText = 'margin:10px 0 4px;padding:8px;border:1px solid var(--border,#3a4250);border-radius:8px';
        box.innerHTML = '<div style="font-weight:600;margin-bottom:4px">🧠 Comportamento ' + nome + '</div>'
          + '<label style="display:flex;gap:8px;align-items:center;margin:4px 0">Modo <select data-ia="comp" style="flex:1">' + COMP.map(([k, t]) => '<option value="' + k + '"' + (k === o.comp ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
          + '<label style="display:flex;gap:8px;align-items:center;margin:4px 0">Velocidade <select data-ia="vel" style="flex:1">' + [['devagar', 'Devagar'], ['normal', 'Normal'], ['rapida', 'Rápida']].map(([k, t]) => '<option value="' + k + '"' + (k === o.vel ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
          + '<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-ia="objetos"' + (o.objetos ? ' checked' : '') + '> Pode subir em degraus e objetos baixos (até ' + Math.round((DEGRAU[tipo]) * 100) + ' cm por passo)</label>'
          + '<div style="font-size:12px;opacity:.7">Anda sempre no chão de verdade (pisos, lajes, escadas, rampas); não atravessa móveis altos.</div>';
        const ref = c.querySelector('#np-bal'); const lab = ref && ref.closest('label'); if (lab && lab.parentNode) lab.parentNode.insertBefore(box, lab.nextSibling); else c.appendChild(box);
        const salvar = (k, v) => { const cfg = Ma.cfg, ia = Object.assign({}, cfg.ia345 || {}); ia[tipo] = Object.assign({}, ia[tipo] || {}, { [k]: v }); Ma.definir({ ia345: ia }); };
        box.querySelector('[data-ia="comp"]').onchange = (e) => salvar('comp', e.target.value);
        box.querySelector('[data-ia="vel"]').onchange = (e) => salvar('vel', e.target.value);
        box.querySelector('[data-ia="objetos"]').onchange = (e) => salvar('objetos', e.target.checked);
      } catch (e) { console.warn('[Mascote 345]', e); }
      return r;
    };
    return true;
  }
  window.MascoteSuperficies345 = { DEGRAU, COMP, opc, chao };
  let n = 0; const iv = setInterval(() => { const a = instalar(), b = instalarPainel(); if ((a && b) || ++n > 200) clearInterval(iv); }, 250);
})();
