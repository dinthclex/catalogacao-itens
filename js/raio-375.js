/* =====================================================================================================================
 * js/raio-375.js — [375ª C] RAYCASTER: LIGADO PARA TUDO, SÓ PARA UMA LISTA, OU DESLIGADO (window.Raio375)
 *
 * Pedido (verbatim): "Nas 'configurações 3D', deve ter uma opção para desabilitar o raycaster e, quando estiver habilitado, configurar para tudo
 * ou para apenas alguns objetos em uma lista. Mesma sistemática de lista da seção '📉 Nível de detalhe dos objetos (LOD)'. Quando estiver para
 * tudo, deve haver uma lista invertida, ou seja, uma lista de 'exceto'. Ficando tudo, exceto os objetos da lista. Se não estiver tudo, então,
 * fica a lista 'positiva' (que não é 'exceto')."
 *
 * COMO FUNCIONA: toda a mira do 3D (destaque, clique, duplo clique, E) passa por Engine3D.pickFromRay / hoverPick / pickEdicao, e cada candidato
 * é perguntado a _isPickExcluded(tipo, id) ANTES de o raio ser testado nas malhas dele. A lista entra nesse ponto: quem está fora nem é testado
 * (o ganho é maior quanto menos tipos ficarem). Desligado: nenhum raio é disparado pela mira. A colocação de objetos, a Trena e as ferramentas do
 * Modo Edição usam raios próprios e continuam (com "Manter no Modo Edição" ligado, o clique para editar também).
 * [377ª] "O raycaster deve ter a distância configurável nas 'configurações 3D' ou simplesmente pega tudo." — alcance da mira em metros (raioDist377;
 * 0 = pega tudo). O limite vale antes da conta: a grade espacial só anda até ali e o raio (raycaster.far) termina ali; o que está além nem é testado.
 * Chave: MapConfig.raio375 = { modo: 'tudo' | 'lista' | 'desligado', exceto: [tipos], lista: [tipos], edicao: true, tapa: true }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Raio375) return;
  const PADRAO = { modo: 'tudo', exceto: [], lista: [], edicao: true, tapa: true };
  const cfg = () => Object.assign({}, PADRAO, ((window.MapConfig && MapConfig._cache) || {}).raio375 || {});
  const FIXOS = [['wall', '🧱 Paredes'], ['floor', '⬜ Chão'], ['porta', '🚪 Portas'], ['janela', '🪟 Janelas'], ['item', '📦 Itens'], ['fotoPin', '📷 Fotos no mapa'], ['tijolo', '🧱 Tijolos soltos']];
  const est = { barrados: 0, longe: 0 };
  let c = PADRAO, cS = null, setL = new Set(), sig = '';
  function ler() { const n = ((window.MapConfig && MapConfig._cache) || {}).raio375; if (n === cS) return c; cS = n; c = cfg(); setL = new Set(c.modo === 'lista' ? c.lista : c.exceto); sig = c.modo; return c; }
  /** [377ª] alcance da mira em metros; 0 = pega tudo. Sem escolha feita, o perfil Compatibilidade (sem placa de vídeo) usa 15 m. */
  const distCfg = () => { const C = (window.MapConfig && MapConfig._cache) || {}, d = C.raioDist377; return d == null ? ((C.perfilGrafico375 || {}).real === 'compat' ? 15 : 0) : Math.max(0, +d || 0); };
  const alcance = (eng) => (!principal(eng) || (cfg().edicao !== false && editando()) ? 0 : distCfg());
  const editando = () => !!(window.View3D && View3D._modelarObjetosHabilitado);
  const principal = (eng) => !!(eng && window.View3D && View3D._engine === eng);
  let idx = null, idxM = null, idxN = -1;
  function tipoDe(eng, id) { const M = eng.mapData, O = (M && M.objects) || []; if (idxM !== O || idxN !== O.length) { idx = new Map(); O.forEach((o) => o && idx.set(o.id, o.tipo)); idxM = O; idxN = O.length; } return idx.get(id); }
  const livre = (eng) => c.modo === 'tudo' && !setL.size || (c.edicao !== false && editando()) || !principal(eng);
  const grupo = (t) => { const G = window.GraphicsOptimizationConfig; try { return G ? G.grupoDe(t) : null; } catch (e) { return null; } };   /* "gabinete" na lista vale para todos os modelos de gabinete */
  /** este candidato (tipo da mira + id) responde ao raio? */
  function aceita(eng, tipo, id) {
    ler(); if (livre(eng)) return true; if (c.modo === 'desligado') return false;
    const t = tipo === 'object' ? tipoDe(eng, id) : tipo, dentro = setL.has(tipo) && tipo !== 'object' || (t != null && (setL.has(t) || setL.has(grupo(t))));
    return c.modo === 'lista' ? dentro : !dentro;
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.hoverPick || !E.prototype._isPickExcluded) return false; const P = E.prototype; if (P._raio375) return true; P._raio375 = true;
    const x0 = P._isPickExcluded; P._isPickExcluded = function (tipo, id) { if (x0.call(this, tipo, id)) return true; if (aceita(this, tipo, id)) return false; est.barrados++; return true; };
    const nada = (eng) => { ler(); return c.modo === 'desligado' && !livre(eng); };
    /* o que tapa a mira: com a lista positiva, uma parede fora da lista ainda segura o raio (sem se destacar) */
    const parede = (eng, o, d, r) => { if (!r || c.modo === 'tudo' || c.tapa === false || livre(eng) || r.type === 'wall') return r; try { const w = P.pickParedeDoRaio.call(Object.create(eng, { _isPickExcluded: { value: () => false } }), o, d); if (w && Number.isFinite(r.t) && w.t < r.t - 0.02) return null; } catch (e) { /* ignora */ } return r; };
    const h0 = P.hoverPick; P.hoverPick = function (camera, ray) { if (nada(this)) return null; const r = h0.apply(this, arguments); if (!r) return r; if ((r.type === 'wall' || r.type === 'floor') && !aceita(this, r.type, null)) return null; if (c.modo === 'lista') { const q = ray || this.centerRay(camera); return parede(this, q.origin, q.dir, r); } return r; };
    const p0 = P.pickFromRay; P.pickFromRay = function (o, d) { if (nada(this)) return null; const r = p0.apply(this, arguments); if (r && c.modo === 'lista' && r.t === undefined && c.tapa !== false && !livre(this)) { let t = null; try { t = this._rayPickableT(r, o, d); } catch (e) { t = null; } if (t != null && !parede(this, o, d, { type: r.type, t })) return null; } return r; };
    /* [377ª] alcance: durante a mira, a grade espacial e o raio param em D metros; o que ainda passar (parede, chão, caixa que começa antes) é conferido no fim */
    if (P._rcLivre) { const l0 = P._rcLivre; P._rcLivre = function () { const r = l0.apply(this, arguments); if (this._alc377 > 0 && this._raycaster) this._raycaster.far = this._alc377; return r; }; }
    if (P._candidatosPick) { const k0 = P._candidatosPick; P._candidatosPick = function (ray, maxD) { return this._alc377 > 0 ? k0.call(this, ray, Math.min(maxD || Infinity, this._alc377 + 0.5)) : k0.apply(this, arguments); }; }
    const D = window.Desempenho; if (D && D.malhasDoRaio) { const m0 = D.malhasDoRaio; D.malhasDoRaio = function (eng, meshes, ray, maxD) { return m0.call(this, eng, meshes, ray, eng && eng._alc377 > 0 ? Math.min(maxD, eng._alc377 + 0.5) : maxD); }; }
    const ate = (fn, tDe) => function () { const d = alcance(this); if (!d) return fn.apply(this, arguments); this._alc377 = d; let r; try { r = fn.apply(this, arguments); } finally { this._alc377 = 0; if (this._raycaster) this._raycaster.far = Infinity; } if (!r) return r; const t = tDe(this, r, arguments); if (t != null && t > d) { est.longe++; return null; } return r; };
    P.hoverPick = ate(P.hoverPick, (e, r) => r.t); P.pickFromRay = ate(P.pickFromRay, (e, r, a) => { if (r.t != null) return r.t; try { return r.obb || r.pos ? e._rayPickableT(r, a[0], a[1]) : null; } catch (x) { return null; } });
    return true;
  }
  let nT = 0; const iv = setInterval(() => { if (instalar() || ++nT > 200) clearInterval(iv); }, 200); instalar();

  /* ───────── Configurações 3D › Raycasting ───────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[k]));
  const rot = (t) => { const f = FIXOS.find((x) => x[0] === t); return f ? f[1] : (window.LOD351 && LOD351.rotuloTipo ? LOD351.rotuloTipo(t) : t); };
  const gravar = (p) => MapConfig.set({ raio375: Object.assign({}, cfg(), p) });
  function linhas(k) { const L = cfg()[k]; return L.length ? L.map((t) => '<div class="raio375-lin" style="display:flex;gap:6px;align-items:center;padding:3px 6px;border-radius:6px;background:rgba(148,163,184,.12)"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(rot(t)) + ' (' + esc(t) + ')">' + esc(rot(t)) + '</span><button type="button" data-tirar="' + esc(t) + '" title="Tirar da lista" style="border:0;background:transparent;color:#f87171;cursor:pointer">✕</button></div>').join('') : '<div style="font-size:12px;opacity:.7">' + (k === 'exceto' ? 'Lista vazia: a mira pega tudo.' : 'Lista vazia: a mira não pega nada. Ponha ao menos um tipo.') + '</div>'; }
  function pintar(d) {
    const x = cfg(), k = x.modo === 'lista' ? 'lista' : 'exceto', off = x.modo === 'desligado';
    d.querySelectorAll('input[name="raio375"]').forEach((i) => { i.checked = i.value === x.modo; });
    d.querySelector('[data-tit]').textContent = k === 'lista' ? '✅ Só estes respondem à mira:' : '🚫 Tudo, exceto:'; d.querySelector('[data-linhas]').innerHTML = linhas(k);
    const b = d.querySelector('[data-caixa]'); b.style.opacity = off ? '.45' : ''; b.querySelectorAll('input,button').forEach((e) => { e.disabled = off; });
    const t = d.querySelector('[data-k="tapa"]'); t.checked = x.tapa !== false; t.disabled = x.modo !== 'lista'; t.closest('label').style.opacity = x.modo === 'lista' ? '' : '.45';
    d.querySelector('[data-k="edicao"]').checked = x.edicao !== false;
    const s = d.querySelector('[data-dist]'), v = distCfg(), da = [...s.options].some((o) => o.value === String(v)); if (document.activeElement !== s) s.value = da && !d._outra ? String(v) : 'x'; d.querySelector('[data-distx]').style.display = s.value === 'x' ? '' : 'none'; const n = d.querySelector('[data-distn]'); if (document.activeElement !== n) n.value = v || 20; s.disabled = n.disabled = off; d.querySelector('[data-alc]').style.opacity = off ? '.45' : '';
  }
  function secao() {
    const ref = document.getElementById('mc-raycast-precision'); if (!ref || document.getElementById('mc-raio375')) return; const lb = ref.closest('label') || ref;
    const d = document.createElement('div'); d.id = 'mc-raio375'; d.style.cssText = 'margin-top:12px;padding:8px;border:1px solid rgba(148,163,184,.35);border-radius:8px;font-size:13px;display:flex;flex-direction:column;gap:6px';
    const op = (v, t, tt) => '<label title="' + esc(tt) + '" style="display:flex;gap:6px;align-items:center"><input type="radio" name="raio375" value="' + v + '"> ' + t + '</label>';
    d.innerHTML = '<b>🎯 O que o raycaster testa</b>'
      + op('tudo', 'Tudo (menos os da lista “exceto”)', 'A mira testa todos os objetos, menos os tipos que você puser na lista.')
      + op('lista', 'Só os da lista', 'A mira testa só os tipos da lista: quanto menos tipos, menos contas por quadro.')
      + op('desligado', 'Desligado (nenhum raio)', 'Nada é destacado nem clicado pela mira. É o mais leve. Andar, colisão e as teclas de movimento continuam.')
      + '<div data-caixa style="display:flex;flex-direction:column;gap:5px"><div data-tit style="font-weight:600;font-size:12.5px"></div><div data-linhas style="display:flex;flex-direction:column;gap:3px;max-height:190px;overflow:auto"></div>'
      + '<input type="search" data-busca placeholder="Pôr um tipo na lista (ex.: cadeira, porta, parede)…" style="width:100%;box-sizing:border-box"><div data-res style="display:flex;flex-direction:column;gap:2px;max-height:170px;overflow:auto"></div>'
      + '<label title="Com “Só os da lista”: uma parede entre você e o objeto continua segurando a mira, mesmo fora da lista." style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="tapa"> As paredes continuam tapando a mira</label></div>'
      + '<label data-alc title="Distância máxima, da câmera até o objeto, em que a mira destaca e clica. Quanto menor, menos objetos entram na conta de cada quadro." style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">📏 Alcance da mira <select data-dist>' + [[0, 'Pega tudo'], [5, '5 m'], [10, '10 m'], [15, '15 m'], [25, '25 m'], [50, '50 m'], [100, '100 m'], ['x', 'Outra…']].map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select><span data-distx style="display:none"><input type="number" data-distn min="1" max="2000" step="1" style="width:70px"> m</span></label>'
      + '<label title="No Modo Edição é preciso clicar nos objetos para editá-los; com esta opção, lá a mira pega tudo." style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="edicao"> Manter ligado para tudo no Modo Edição</label>';
    lb.parentNode.insertBefore(d, lb.nextSibling); pintar(d);
    ['keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    const busca = d.querySelector('[data-busca]'), res = d.querySelector('[data-res]');
    const mostrar = () => { const q = busca.value.trim().toLowerCase(); if (!q) { res.innerHTML = ''; return; } const T = FIXOS.map((x) => x[0]).concat(window.LOD351 && LOD351.todosTipos ? LOD351.todosTipos().filter((t) => !FIXOS.some((x) => x[0] === t)) : []).concat(['gabinete', 'monitor', 'teclado', 'mouse', 'impressora']); const u = [...new Set(T)].filter((t) => (t + ' ' + rot(t)).toLowerCase().indexOf(q) >= 0).slice(0, 40); res.innerHTML = u.length ? u.map((t) => '<button type="button" data-add="' + esc(t) + '" style="text-align:left;padding:4px 6px;border-radius:6px;border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;cursor:pointer">➕ ' + esc(rot(t)) + ' <span style="opacity:.6;font-size:11px">' + esc(t) + '</span></button>').join('') : '<div style="opacity:.7;font-size:12px">Nenhum tipo com esse nome.</div>'; };
    busca.addEventListener('input', mostrar);
    d.addEventListener('change', async (e) => { if (e.target.name === 'raio375') await gravar({ modo: e.target.value }); else if (e.target.dataset.dist != null) { d._outra = e.target.value === 'x'; e.target.blur(); await MapConfig.set({ raioDist377: d._outra ? distCfg() || 20 : +e.target.value }); } else if (e.target.dataset.distn != null) { const n = Math.min(2000, Math.max(1, +e.target.value || 20)); await MapConfig.set({ raioDist377: n }); } else if (e.target.dataset.k) await gravar({ [e.target.dataset.k]: e.target.checked }); else return; busca.value = ''; res.innerHTML = ''; pintar(d); limpar(); });
    d.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-add],[data-tirar]'); if (!a) return; e.preventDefault(); const x = cfg(), k = x.modo === 'lista' ? 'lista' : 'exceto', L = x[k].slice(), t = a.dataset.add || a.dataset.tirar, i = L.indexOf(t);
      if (a.dataset.add) { if (i < 0) L.push(t); busca.value = ''; res.innerHTML = ''; } else if (i >= 0) L.splice(i, 1);
      await gravar({ [k]: L }); pintar(d); limpar();
    });
  }
  function limpar() { try { const E = View3D._engine; if (E && E.clearHoverHighlight) E.clearHoverHighlight(); } catch (e) { /* 3D fechado */ } }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 700);
  window.Raio375 = { cfg, aceita, est, FIXOS, distancia: distCfg, alcance };
})();
