/* =====================================================================================================================
 * js/objetos/od-pilar-projecoes.js — PROJEÇÕES (CONSOLES / SALIÊNCIAS) NAS FACES DO PILAR E DA VIGA: painel e destaque no 3D.
 *
 * Histórico: [239ª] até 2 projeções por face (obj.pilarProj); [243ª] destaque no 3D e "Projeções ligadas"; [253ª] pilar redondo.
 * [255ª] Pedido: "A sistemática de projeção deve ser do mesmo jeito [das aberturas], ou seja, podendo colocar várias projeções na mesma face,
 * não apenas 2 como é atualmente" — e com snap de extremidade/abertura (seguem a altura do pilar e a posição da abertura).
 *   • Dados: obj.pilarProj = { desligadas, sel (face), selId (projeção em edição), lados: { frente|tras|esq|dir: [ projeção… ] } } e
 *     obj.vigaProj (faces frente|tras|baixo|cima) — projeção = { id, nome, on, comp, larg, prof, desl, anc } (ver od-pilar-viga-itens.js).
 *   • Geometria: o sólido único do pilar/viga (od-reentrancias.js) UNE as caixas ao corpo — sem face dupla no encontro, até o fundo da
 *     reentrância, cortadas pelas aberturas. Este módulo cuida só do painel (lista por face) e do destaque.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.PecaItens) return;
  const OD = window.ObjDet, REG = OD.REG, PI = window.PecaItens;
  const ROT = { pilar: { frente: 'Frente', tras: 'Trás', esq: 'Esquerda', dir: 'Direita' }, viga: { frente: 'Frente', tras: 'Trás', baixo: 'Baixo', cima: 'Cima' } };
  const CLS = { pilar: 'projecoesPainel', viga: 'vigaProjPainel' };
  const R = () => window.ODReentrancias;
  const achar = (obj, ctx) => (R() && R().achar ? R().achar(obj, ctx) : obj);

  function linhasPp(obj, face) {
    const tipo = PI.tipoDe(obj), C = PI.projecoes(obj), abs = PI.aberturasRes(obj);
    return (C.lados[face] || []).map((p) => PI.linha('pp', tipo, obj, p, abs, PI.PECA[tipo].prefPp, true)).join('');
  }
  PI.registrarSecao('[data-pvi-host="pp"]', (obj, host) => linhasPp(obj, host.dataset.face || 'frente'));

  /** Painel das projeções (pilar ou viga). */
  function painel(obj) {
    const tipo = PI.tipoDe(obj), C = PI.projecoes(obj), rot = ROT[tipo], pref = PI.PECA[tipo].prefPp, sel = C.sel;
    const btn = (k, x, y, w, h) => { const on = (C.lados[k] || []).some((q) => q.on); return '<button type="button" data-pp-lado="' + k + '" title="' + rot[k] + ' (' + (C.lados[k] || []).length + ' projeç' + ((C.lados[k] || []).length === 1 ? 'ão' : 'ões') + ')" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;border-radius:4px;border:2px solid ' + (k === sel ? '#facc15' : '#64748b') + ';background:' + (on ? '#f97316' : 'transparent') + ';cursor:pointer;padding:0;font-size:10px;color:#e2e8f0">' + rot[k][0] + '</button>'; };
    const grade = tipo === 'pilar'
      ? '<div style="position:relative;width:96px;height:96px;flex:none" title="Vista de cima do pilar: escolha a face (laranja = face com projeção ligada)"><div style="position:absolute;left:28px;top:28px;width:40px;height:40px;background:#9ca3af;border-radius:2px"></div>' + btn('tras', 28, 6, 40, 16) + btn('frente', 28, 74, 40, 16) + btn('esq', 6, 28, 16, 40) + btn('dir', 74, 28, 16, 40) + '</div>'
      : '<div style="position:relative;width:110px;height:76px;flex:none" title="Corte da viga (frente à direita): escolha a face (laranja = face com projeção ligada)"><div style="position:absolute;left:35px;top:22px;width:40px;height:32px;background:#9ca3af;border-radius:2px"></div>' + btn('cima', 35, 2, 40, 16) + btn('baixo', 35, 58, 40, 16) + btn('tras', 13, 22, 18, 32) + btn('frente', 79, 22, 18, 32) + '</div>';
    return '<div class="map-panel-section ' + CLS[tipo] + '" data-pp-tipo="' + tipo + '"><div class="map-panel-section-title">🧱 Projeções' + (tipo === 'viga' ? ' da viga' : '') + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desligado: nenhuma projeção é desenhada; a configuração de cada uma continua guardada e volta ao religar."><input type="checkbox" id="' + pref + '-todas" style="width:auto"' + (C.desligadas ? '' : ' checked') + '> <span>Projeções ligadas</span></label>'
      + '<div class="ppMarca-corpo" style="' + (C.desligadas ? 'opacity:.5' : '') + '">'
      + '<div style="display:flex;gap:10px;align-items:center">' + grade + '<div style="font-size:12px;line-height:1.5">Face: <b>' + rot[sel] + '</b><br><span style="opacity:.75">' + (C.lados[sel] || []).length + ' nesta face</span></div></div>'
      + '<div class="pvi-host" data-pvi-host="pp" data-face="' + sel + '">' + linhasPp(obj, sel)
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px"><button type="button" class="btn secondary sm" data-pvi-add="pp" title="Acrescenta mais uma projeção nesta face">＋ Projeção</button>'
      + '<button type="button" class="btn secondary sm" id="' + pref + '-copiar" title="Copia as projeções desta face para as outras 3 faces">⧉ Copiar esta face para as 4</button></div></div>'
      + (tipo === 'pilar' ? '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D, a face escolhida fica marcada em amarelo e a projeção em edição em laranja enquanto esta janela está aberta.</div>' : '')
      + '</div></div>';
  }
  function wire(panel, obj, ctx, salvarCampo) {
    const tipo = PI.tipoDe(obj), box = panel.querySelector('.' + CLS[tipo]); if (!box) return;
    const pref = PI.PECA[tipo].prefPp, chave = tipo === 'viga' ? 'vigaProj' : 'pilarProj', vivo = () => achar(obj, ctx);
    if (tipo === 'pilar') Destaque.vigiar(panel, obj, ctx);
    const gravar = (fn) => { const C = PI.projecoes(vivo()); fn(C); salvarCampo({ [chave]: { desligadas: C.desligadas, sel: C.sel, selId: C.selId, lados: C.lados } }); };
    const remontar = () => { if (R() && R().remontarSecao) R().remontarSecao(panel, '.' + CLS[tipo], painel(vivo()), () => wire(panel, obj, ctx, salvarCampo), vivo()); };
    box.querySelectorAll('[data-pp-lado]').forEach((b) => b.addEventListener('click', () => { gravar((C) => { C.sel = b.dataset.ppLado; C.selId = null; }); setTimeout(remontar, 0); }));
    box.querySelector('#' + pref + '-todas')?.addEventListener('change', (e) => { gravar((C) => { C.desligadas = !e.target.checked; }); const c = box.querySelector('.ppMarca-corpo'); if (c) c.style.opacity = e.target.checked ? '' : '.5'; });
    box.querySelector('#' + pref + '-copiar')?.addEventListener('click', () => { gravar((C) => { Object.keys(C.lados).forEach((k) => { if (k !== C.sel) C.lados[k] = C.lados[C.sel].map((p) => Object.assign({}, p, { id: PI.novoId('p') })); }); }); setTimeout(remontar, 0); });
    const host = box.querySelector('[data-pvi-host="pp"]');
    if (host) host.addEventListener('focusin', (e) => { const ln = e.target.closest && e.target.closest('.pvi-item'); if (!ln) return; const o = vivo(), cur = (o[chave] && o[chave].selId) || null; if (cur !== ln.dataset.id) { o[chave] = Object.assign({}, o[chave] || {}, { selId: ln.dataset.id }); } });
    PI.ligarLista(host, { k: 'pp', vivo, sel: () => PI.projecoes(vivo()).sel, salvar: salvarCampo, redesenhar: remontar, raiz: () => panel });
  }

  /* ── destaque no 3D enquanto se edita (pilar): face escolhida (amarelo translúcido) e projeção em edição (contorno + volume laranja) ── */
  const Destaque = {
    _t: 0, _alvo: null,
    vigiar(panel, obj, ctx) { if (!ctx || !ctx._engine) return; this._alvo = { panel, id: obj.id, ctx }; if (!this._t) this._t = setInterval(() => this._passo(), 300); this._passo(); },
    _limpar(eng) { const T = eng && eng._group; if (!T) return; const fora = []; T.traverse((o) => { if (o.userData && o.userData.ppMarca) fora.push(o); }); fora.forEach((o) => { o.parent && o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    _passo() {
      const a = this._alvo, eng = a && a.ctx && a.ctx._engine;
      const aberto = a && a.panel.isConnected && a.panel.style.display !== 'none' && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id)) && !!a.panel.querySelector('.projecoesPainel');
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this._t); this._t = 0; this._alvo = null; } return; }
      const obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!obj) return;
      if (window.DestaquePilar && window.DestaquePilar.ativo === 're') { this._limpar(eng); return; }
      const C = PI.projecoes(obj), chave = JSON.stringify([C, obj.largura, obj.profundidade, obj.altura, obj.pilarRe || null, obj.pilarAbertura || null, obj.pilarOrigem || null]);
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      if (!g) return; const ja = g.children.find((x) => x.userData && x.userData.ppMarca);
      if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      const T = eng.THREE, Dm = PI.dims(obj), W = Dm.U, D = Dm.V, H = Dm.L;
      const grp = new T.Group(); grp.userData = { ppMarca: true, chave, semPick: true }; grp.renderOrder = 999;
      const faceM = new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const k = C.sel, E = 0.004, fw = (k === 'frente' || k === 'tras') ? W : D, plano = new T.Mesh(new T.PlaneGeometry(fw, H), faceM);
      if (k === 'frente') plano.position.set(0, H / 2, D / 2 + E); else if (k === 'tras') { plano.position.set(0, H / 2, -D / 2 - E); plano.rotation.y = Math.PI; }
      else if (k === 'dir') { plano.position.set(W / 2 + E, H / 2, 0); plano.rotation.y = Math.PI / 2; } else { plano.position.set(-W / 2 - E, H / 2, 0); plano.rotation.y = -Math.PI / 2; }
      grp.add(plano);
      const linhaF = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(fw, H)), new T.LineBasicMaterial({ color: 0xfacc15, depthTest: false, transparent: true, opacity: 0.9 })); linhaF.position.copy(plano.position); linhaF.rotation.copy(plano.rotation); linhaF.renderOrder = 999; grp.add(linhaF);
      const caixas = !C.desligadas && R() && R().caixasProjObj ? R().caixasProjObj(obj).filter((b) => b.face === k) : [];
      const b = caixas.find((x) => x.id === C.selId) || caixas[0];
      if (b) {
        const vol = new T.Mesh(new T.BoxGeometry(b.h[0] * 2 + 0.01, b.h[1] * 2 + 0.01, b.h[2] * 2 + 0.01), new T.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.28, depthWrite: false })); vol.position.set(b.c[0], b.c[1], b.c[2]); grp.add(vol);
        const ar = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(b.h[0] * 2 + 0.012, b.h[1] * 2 + 0.012, b.h[2] * 2 + 0.012)), new T.LineBasicMaterial({ color: 0xf97316, depthTest: false, transparent: true })); ar.position.copy(vol.position); ar.renderOrder = 1000; grp.add(ar);
      }
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      g.add(grp); if (eng.requestRender) try { eng.requestRender(); } catch (e) { /* ignora */ }
    },
  };

  /** Acrescenta a seção ao painel do tipo (pilar ou viga), uma vez só (os módulos de reentrância trocam o painel antes). */
  function instalarEm(tipo) {
    const d = REG[tipo]; if (!d) return false;
    Object.keys(d.modelos).forEach((k) => { const m = d.modelos[k]; if (m.build) { m.build._proj = true; m.build._vigaExtras = true; } });   /* a geometria é do sólido único */
    if (!d.painelExtra || !d.painelExtra._proj255) {
      const p0 = d.painelExtra, w0 = d.wireExtra;
      d.painelExtra = (obj) => (p0 ? (p0(obj) || '') : '') + painel(obj); d.painelExtra._proj255 = true; d.painelExtra._proj = true; d.painelExtra._vigaExtras = true;
      d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); wire(panel, obj, ctx, salvar); };
    }
    return true;
  }
  function instalar() { instalarEm('pilar'); return true; }
  instalar(); document.addEventListener('DOMContentLoaded', instalar); [1200, 3000, 6000].forEach((t) => setTimeout(instalar, t));
  window.PilarProjecoes = { painel, wire, instalar, instalarEm, Destaque, cfg: (o) => PI.projecoes(o) };
})();
