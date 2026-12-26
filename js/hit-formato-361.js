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
  const extra375 = (w) => !!(w && w.perfil375 && window.Paredes359 && Paredes359.temExtras375 && Paredes359.temExtras375(w));   /* [375ª] vértices a mais no topo/base */
  function comForma(w) { return w && (extra375(w) || (w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359)) || num(w.baseIni360, 0) !== 0 || num(w.baseFim360, 0) !== 0 || (Array.isArray(w.aberturas359) && w.aberturas359.length)); }
  /** o ponto (mundo) cai no perfil da parede? */
  function dentroDoPerfil(eng, w, px, py, pz) {
    const md = eng.mapData || {}, aP = md.alturaPiso || 2.8, base = (w.piso || 0) * aP + (+w.elevacaoBase || 0), dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz) || 1;
    const u = ((px - w.x1) * dx + (pz - w.y1) * dz) / len, y = py - base, f = Math.max(0, Math.min(1, u / len));
    const h0 = +w.height || 2.6, h1 = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359) ? Math.max(0, +w.alturaFim359) : h0;
    const b0 = num(w.baseIni360, 0), b1 = num(w.baseFim360, 0), ex = extra375(w), baixo = ex ? Paredes359.em375(Paredes359.linha375(w, 'base'), f * len) : b0 + (b1 - b0) * f, topo = ex ? Paredes359.em375(Paredes359.linha375(w, 'topo'), f * len) : h0 + (h1 - h0) * f;
    if (y < baixo - 0.01 || y > topo + 0.01) return false;
    for (const a of (Array.isArray(w.aberturas359) ? w.aberturas359 : [])) { const t = num(a.t, 0), l = num(a.l, 0), ay = num(a.y, 0), ah = num(a.h, 0); if (Math.abs(u - t) <= l / 2 && y >= ay && y <= ay + ah) return false; }
    return true;
  }
  /** [367ª] a caixa de mira da parede usava a Altura da ponta 1: numa parede que SOBE até a ponta 2, a parte acima dessa altura (até a Altura no
   *  fim) não era acertada. Durante a busca, as paredes que sobem ficam com a maior altura (a caixa cobre a parede inteira); o perfil (abaixo)
   *  descarta o que fica acima do topo inclinado. */
  function alto(eng, fn, rej) {
    const walls = (eng && eng.mapData && eng.mapData.walls) || [];
    const maior = (w) => Math.max(w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359) ? +w.alturaFim359 : 0, extra375(w) ? Math.max(0, ...Paredes359.linha375(w, 'topo').map((q) => q[1])) : 0);
    const L = walls.filter((w) => w && (w.alturaFim359 != null || w.perfil375) && maior(w) > (+w.height || 2.6) + 1e-4);
    /* paredes já descartadas nesta busca: fora também da mira das paredes ASSADAS (que não consulta a exclusão) */
    const F = rej && rej.size ? walls.filter((w) => w && rej.has('wall:' + w.id)) : [];
    if (!L.length && !F.length) return fn();
    const ant = L.map((w) => w.height); const alt375 = L.map(maior); L.forEach((w, i) => { w.height = alt375[i]; });
    const antF = F.map((w) => [w.assado, w.visibility]); F.forEach((w) => { w.assado = undefined; w.visibility = false; });
    try { return fn(); } finally { L.forEach((w, i) => { w.height = ant[i]; }); F.forEach((w, i) => { w.assado = antF[i][0]; w.visibility = antF[i][1]; if (w.assado === undefined) delete w.assado; if (w.visibility === undefined) delete w.visibility; }); }
  }
  /** [367ª] "o raycaster deve atingir apenas a malha do objeto, não sua hit box [...] quando passo o cursor acima de uma parede inclinada, a parede é
   *  destacada. Não deveria" — o destaque da mira (hoverPick) e o clique (pickFromRay) aceitavam a CAIXA da parede: só pickParedeDoRaio conferia o
   *  perfil. Agora os três conferem: o raio atravessa a caixa (entra e sai) e só vale se algum ponto desse trecho cai dentro do perfil
   *  (topo inclinado, base das pontas, aberturas); assim a parede vista de cima, pelo topo inclinado, também é acertada onde ela existe. */
  function paredeConfere(eng, r, o, d) {
    const w = r.ref; if (!w || !comForma(w)) return true;
    const t0 = Number.isFinite(+r.t) ? +r.t : null; if (t0 == null) return true;
    const e = Math.max(0.02, +w.espessura || 0.12) * 2.5;   /* o raio percorre no máximo ~a espessura dentro da caixa (ou mais, se rasante) */
    for (let i = 0; i <= 8; i++) { const t = t0 + e * i / 8; if (dentroDoPerfil(eng, w, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) && dentroDaEspessura(eng, w, o.x + d.x * t, o.z + d.z * t)) return true; }
    return false;
  }
  function dentroDaEspessura(eng, w, px, pz) { const dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz) || 1; const n = Math.abs(((px - w.x1) * dz - (pz - w.y1) * dx) / len); return n <= Math.max(0.02, +w.espessura || 0.12) / 2 + 0.01; }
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
      return comExclusoes(this, (rej) => { for (let k = 0; k < 8; k++) { const r = alto(this, () => pp0.call(this, o, d), rej); if (!r || !r.hit || !comForma(r.hit.ref)) return r; if (paredeConfere(this, { ref: r.hit.ref, t: r.t }, o, d)) return r; est.paredesIgnoradas++; rej.add('wall:' + r.hit.ref.id); } return null; });
    };
    const pf0 = E.pickFromRay;
    E.pickFromRay = function (o, d) {
      if (!ativo()) return pf0.call(this, o, d);
      const pp = this._config && this._config.raycastPrecision === 'pixelperfect';   /* [367ª] pixel perfect: as paredes ASSADAS são caixas (_pickParedesAssadas) — conferidas também */
      return comExclusoes(this, (rej) => { for (let k = 0; k < 6; k++) { const r = alto(this, () => pf0.call(this, o, d), rej); if (!r) return r; if (r.type === 'wall') { if (paredeConfere(this, r, o, d)) return r; est.paredesIgnoradas++; rej.add('wall:' + (r.id != null ? r.id : r.ref && r.ref.id)); continue; } if (r.type !== 'object' || pp) return r; if (confereObjeto(this, r, o, d)) return r; est.objetosIgnorados++; rej.add(r.type + ':' + r.id); } return null; });
    };
    if (E.hoverPick) {
      const hp0 = E.hoverPick;
      E.hoverPick = function (camera, ray0) {
        if (!ativo()) return hp0.call(this, camera, ray0);
        const pp = this._config && this._config.raycastPrecision === 'pixelperfect';
        const ray = ray0 || (this.centerRay ? this.centerRay(camera) : null); if (!ray) return hp0.call(this, camera, ray0);
        return comExclusoes(this, (rej) => { for (let k = 0; k < 6; k++) { const r = alto(this, () => hp0.call(this, camera, ray), rej); if (!r) return r; if (r.type === 'wall') { if (paredeConfere(this, r, ray.origin, ray.dir)) return r; est.paredesIgnoradas++; rej.add('wall:' + (r.id != null ? r.id : r.ref && r.ref.id)); continue; } if (r.type !== 'object' || pp) return r; if (confereObjeto(this, r, ray.origin, ray.dir)) return r; rej.add(r.type + ':' + r.id); } return null; });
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
  window.HitFormato361 = { comForma, dentroDoPerfil, paredeConfere, alto, est, ativo };
})();
