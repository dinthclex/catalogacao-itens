/* js/hit-formato-361.js — [361ª, lote A] HIT TEST CONFORME O FORMATO (paredes e objetos) no Ver em 3D (window.HitFormato361)
 *
 * Pedido (verbatim): "Deve haver uma opção para que a caixa de hit test dos objetos seja conforme seu formato, não apenas uma caixa. Por exemplo,
 * ao definir um formato de paralelogramo para uma parede, o raycaster deve bater só na parede, não em toda a caixa da parede. Por padrão, deve
 * ficar habilitado. Verifique quanto a otimização relacionado a isso."
 *
 * Como funciona (Configurações 3D › "🎯 Hit test conforme o formato", ligado por padrão — MapConfig.hitFormato361):
 *  • PAREDE: o raio continua testando a caixa da parede (barato) e, só nas paredes com FORMA (topo inclinado, base das pontas — os 4 pontos —
 *    ou aberturas), confere o ponto de entrada contra o PERFIL de verdade (o quadrilátero entre a base e o topo naquela posição, menos as
 *    aberturas). Fora do perfil, a parede é ignorada e o raio segue para o que está atrás. Paredes retangulares (a maioria) não pagam nada a mais.
 *  • OBJETO (modo de precisão "caixa" — o padrão): a caixa continua escolhendo o candidato; depois, as malhas DAQUELE objeto confirmam (um raio
 *    contra poucas malhas, não contra a cena). Se o raio passou pelo vazio da caixa (entre as pernas da mesa, pelo vão da escada, ao lado de uma
 *    peça em L), o objeto é ignorado e o próximo da fila responde. Peças "assadas" (sem malha própria) ficam com a caixa.
 *  • Otimização: nada muda no modo "pixel perfect" (que já usa as malhas); no modo caixa o custo extra é 1 raio contra as malhas de 1 objeto por
 *    tentativa (até 6 tentativas), só no clique e no destaque da mira.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const ativo = () => !(window.MapConfig && MapConfig._cache && MapConfig._cache.hitFormato361 === false);
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const est = { paredesIgnoradas: 0, objetosIgnorados: 0, testes: 0 };
  function comForma(w) { return w && ((w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359)) || num(w.baseIni360, 0) !== 0 || num(w.baseFim360, 0) !== 0 || (Array.isArray(w.aberturas359) && w.aberturas359.length)); }
  /** o ponto (mundo) cai no perfil da parede? */
  function dentroDoPerfil(eng, w, px, py, pz) {
    const md = eng.mapData || {}, aP = md.alturaPiso || 2.8, base = (w.piso || 0) * aP + (+w.elevacaoBase || 0), dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz) || 1;
    const u = ((px - w.x1) * dx + (pz - w.y1) * dz) / len, y = py - base, f = Math.max(0, Math.min(1, u / len));
    const h0 = +w.height || 2.6, h1 = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359) ? Math.max(0, +w.alturaFim359) : h0;
    const b0 = num(w.baseIni360, 0), b1 = num(w.baseFim360, 0), baixo = b0 + (b1 - b0) * f, topo = h0 + (h1 - h0) * f;
    if (y < baixo - 0.01 || y > topo + 0.01) return false;
    for (const a of (Array.isArray(w.aberturas359) ? w.aberturas359 : [])) { const t = num(a.t, 0), l = num(a.l, 0), ay = num(a.y, 0), ah = num(a.h, 0); if (Math.abs(u - t) <= l / 2 && y >= ay && y <= ay + ah) return false; }
    return true;
  }
  /** tenta de novo excluindo quem foi descartado (sem mexer na exclusão do próprio motor) */
  function comExclusoes(eng, fn) {
    const rej = new Set(), iso = eng._isPickExcluded, propria = Object.prototype.hasOwnProperty.call(eng, '_isPickExcluded');
    eng._isPickExcluded = function (t, id) { return rej.has(t + ':' + id) || iso.call(this, t, id); };
    try { return fn(rej); } finally { if (propria) eng._isPickExcluded = iso; else delete eng._isPickExcluded; }
  }
  function confereObjeto(eng, r, o, d) {
    const T = eng.THREE; if (!T || !eng._pickMeshes) return true; const id = r.id != null ? r.id : r.ref && r.ref.id;
    const ms = eng._pickMeshes.filter((m) => { const pk = m && m.userData && m.userData.pick; return m.isMesh && m.geometry && pk && (pk === r || (pk.ref && r.ref && pk.ref === r.ref) || (id != null && (pk.id === id || (pk.ref && pk.ref.id === id)))) && (m.visible !== false || (eng._foraDoDesenho && eng._foraDoDesenho(m))); });   /* peça assada: a malha (matriz congelada) ainda responde ao raio */
    if (!ms.length) return true;   /* sem malha própria: fica a caixa */
    const rc = confereObjeto._rc || (confereObjeto._rc = new T.Raycaster()); rc.near = 0; rc.far = 1e5;
    rc.set(new T.Vector3(o.x, o.y, o.z), new T.Vector3(d.x, d.y, d.z).normalize()); est.testes++;
    try { return rc.intersectObjects(ms, false).length > 0; } catch (e) { return true; }
  }
  function instalar() {
    const E = window.Engine3D && Engine3D.prototype; if (!E || !E.pickFromRay || !E.pickParedeDoRaio) return false; if (E._hf361) return true; E._hf361 = true;
    const pp0 = E.pickParedeDoRaio;
    E.pickParedeDoRaio = function (o, d) {
      if (!ativo()) return pp0.call(this, o, d);
      return comExclusoes(this, (rej) => { for (let k = 0; k < 8; k++) { const r = pp0.call(this, o, d); if (!r || !r.hit || !comForma(r.hit.ref)) return r; const t = r.t, px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; if (dentroDoPerfil(this, r.hit.ref, px, py, pz)) return r; est.paredesIgnoradas++; rej.add('wall:' + r.hit.ref.id); } return null; });
    };
    const pf0 = E.pickFromRay;
    E.pickFromRay = function (o, d) {
      if (!ativo() || (this._config && this._config.raycastPrecision === 'pixelperfect')) return pf0.call(this, o, d);
      return comExclusoes(this, (rej) => { for (let k = 0; k < 6; k++) { const r = pf0.call(this, o, d); if (!r || r.type !== 'object') return r; if (confereObjeto(this, r, o, d)) return r; est.objetosIgnorados++; rej.add(r.type + ':' + r.id); } return null; });
    };
    if (E.hoverPick) {
      const hp0 = E.hoverPick;
      E.hoverPick = function (camera, ray0) {
        if (!ativo() || (this._config && this._config.raycastPrecision === 'pixelperfect')) return hp0.call(this, camera, ray0);
        const ray = ray0 || (this.centerRay ? this.centerRay(camera) : null); if (!ray) return hp0.call(this, camera, ray0);
        return comExclusoes(this, (rej) => { for (let k = 0; k < 4; k++) { const r = hp0.call(this, camera, ray); if (!r || r.type !== 'object') return r; if (confereObjeto(this, r, ray.origin, ray.dir)) return r; rej.add(r.type + ':' + r.id); } return null; });
      };
    }
    return true;
  }
  /* opção nas Configurações 3D */
  function opcao() {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.closest('.docapp-root') || sh.querySelector('#mc-hf361')) return; const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[0]; if (!ref) return;
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-hf361';
      d.innerHTML = '<h4>🎯 Hit test conforme o formato</h4><label class="radio-opt"><input type="checkbox"' + (ativo() ? ' checked' : '') + '><span><span class="t">O raio (mira, clique) bate só no formato de verdade</span><span class="d">Parede com topo inclinado, pontas rebaixadas ou aberturas: o vazio da caixa deixa passar. Objetos: a caixa escolhe e as malhas confirmam (entre as pernas da mesa o clique passa). Custo pequeno: só no clique e no destaque da mira, contra as malhas de um objeto por vez.</span></span></label>';
      d.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ hitFormato361: !!e.target.checked }); } catch (er) { /* ignora */ } });
      ref.parentNode.insertBefore(d, ref);
    });
  }
  (function tentar(n) { if (!instalar() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(opcao, 800);
  window.HitFormato361 = { comForma, dentroDoPerfil, est, ativo };
})();
