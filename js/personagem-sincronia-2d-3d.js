/* js/personagem-sincronia-2d-3d.js — [333ª] posição do personagem: 2D → 3D e 3D → 2D com controles claros (window.PersonagemSinc333).
 *
 * Pedido (332ª, resumo do item): a posição do personagem entre o mapa 2D e o "Ver em 3D" deve ter controles claros — "2D → 3D" e "3D → 2D" —
 * e, por padrão, os dois ficam independentes.
 *
 *   • Botão "🧍 2D⇄3D" no cabeçalho do mapa 2D (ao lado do "Ver em 3D"): abre um quadrinho com
 *       – [ ] "2D → 3D ao abrir o Ver em 3D": o personagem do 3D começa onde está o do 2D (posição e direção);
 *       – [ ] "3D → 2D ao sair do Ver em 3D": o personagem do 2D vai para onde o do 3D parou;
 *       – botões de uma vez só: "Levar agora o do 2D para o 3D" e "Trazer agora o do 3D para o 2D".
 *     As duas caixas ficam gravadas nas configurações (personagem2Dpara3D333 / personagem3Dpara2D333) e vêm DESLIGADAS: cada vista guarda
 *     o seu próprio personagem (o 3D volta para onde parou; o 2D fica onde estava). Na primeira vez que o 3D abre, sem posição própria,
 *     ele ainda começa do 2D (não há outro ponto de partida).
 * JavaScript global puro; sem dependências; funciona em file:///.
 */
(function () {
  'use strict';
  /* [348ª] "há um botão '🧍 Personagem: 2D ⇄ 3D'. As duas opções que tem ali devem vir marcadas, por padrão no app." — sem escolha gravada = ligadas */
  const cfg = (k) => { try { return !(window.MapConfig && MapConfig._cache && MapConfig._cache[k] === false); } catch (e) { return true; } };
  const gravar = (patch) => { try { if (window.MapConfig && MapConfig.set) MapConfig.set(patch); } catch (e) { /* ignora */ } };
  const toast = (t) => { try { Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };
  const v3dAtivo = () => { const V = window.View3D; return !!(V && V._container && V._container.isConnected && V._camera && V._map); };

  function instalar() {
    const V = window.View3D; if (!V || typeof V.mount !== 'function' || typeof V.unmount !== 'function') return false; if (V._sinc333) return true; V._sinc333 = true;
    const m0 = V.mount;
    V.mount = async function () {
      const s = this._v3dEstadoSalvo ? Object.assign({}, this._v3dEstadoSalvo) : null;
      const r = await m0.apply(this, arguments);
      try {
        if (!cfg('personagem2Dpara3D333') && s && this._camera && [s.x, s.y, s.z, s.yaw, s.pitch].every(Number.isFinite)) {
          Object.assign(this._camera, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch });   /* independente: o 3D volta para onde ele mesmo parou */
          if (typeof s.gravityEnabled === 'boolean') this._gravityEnabled = s.gravityEnabled;
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    const u0 = V.unmount;
    V.unmount = function () {
      const MV = window.MapView, ant = MV ? (MV._personagem2D ? Object.assign({}, MV._personagem2D) : null) : undefined;
      const r = u0.apply(this, arguments);
      try { if (MV && !cfg('personagem3Dpara2D333') && ant !== undefined) { MV._personagem2D = ant; MV._redrawDirty = true; } } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }

  /** agora: 2D → 3D */
  function levar2Dpara3D() {
    const MV = window.MapView, p = MV && MV._personagem2D, V = window.View3D;
    if (!p || !Number.isFinite(p.x)) { toast('🧍 O personagem do 2D ainda não foi posicionado (use o 🧭 Modo Navegação).'); return false; }
    const yaw = (p.angulo || 0) - Math.PI / 2;
    if (v3dAtivo()) { Object.assign(V._camera, { x: p.x, z: p.y, yaw }); toast('🧍 Personagem do 3D levado para a posição do 2D.'); return true; }
    const eh = (V && V.EYE_HEIGHT) || 1.65, s = (V && V._v3dEstadoSalvo) || { y: eh, pitch: 0, gravityEnabled: true };
    if (V) V._v3dEstadoSalvo = Object.assign({}, s, { x: p.x, z: p.y, yaw, y: Number.isFinite(s.y) ? s.y : eh, pitch: Number.isFinite(s.pitch) ? s.pitch : 0, p2d: { x: p.x, y: p.y, angulo: p.angulo || 0 } });
    toast('🧍 O "Ver em 3D" vai abrir com o personagem na posição do 2D.'); return true;
  }
  /** agora: 3D → 2D */
  function trazer3Dpara2D() {
    const MV = window.MapView, V = window.View3D; if (!MV) return false;
    const c = v3dAtivo() ? V._camera : (V && V._v3dEstadoSalvo);
    if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.z)) { toast('🧍 O personagem do 3D ainda não tem posição (abra o "Ver em 3D" uma vez).'); return false; }
    MV._personagem2D = { x: c.x, y: c.z, angulo: (c.yaw || 0) + Math.PI / 2 }; MV._redrawDirty = true;
    try { MV._requestRender && MV._requestRender(); } catch (e) { /* ignora */ }
    toast('🧍 Personagem do 2D trazido para a posição do 3D.'); return true;
  }

  /* ─────────── botão e quadrinho no cabeçalho do 2D ─────────── */
  let pop = null;
  function fecharPop() { if (pop) { pop.remove(); pop = null; document.removeEventListener('pointerdown', foraPop, true); } }
  function foraPop(e) { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest('#tbm-sinc333'))) fecharPop(); }
  function abrirPop(bt) {
    if (pop) { fecharPop(); return; }
    pop = document.createElement('div'); pop.className = 'sinc333-pop';
    pop.style.cssText = 'position:fixed;z-index:100001;width:330px;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.5);padding:10px 12px;font:13px system-ui,sans-serif';
    pop.innerHTML = '<div style="font-weight:700;margin-bottom:6px">🧍 Personagem: 2D ⇄ 3D</div>'
      + '<label style="display:flex;gap:8px;align-items:flex-start;margin:4px 0;cursor:pointer"><input type="checkbox" id="sinc333-a"' + (cfg('personagem2Dpara3D333') ? ' checked' : '') + '><span><b>2D → 3D</b> ao abrir o "Ver em 3D"<br><span style="opacity:.75;font-size:12px">O personagem do 3D começa onde está o do 2D (posição e direção).</span></span></label>'
      + '<label style="display:flex;gap:8px;align-items:flex-start;margin:4px 0;cursor:pointer"><input type="checkbox" id="sinc333-b"' + (cfg('personagem3Dpara2D333') ? ' checked' : '') + '><span><b>3D → 2D</b> ao sair do "Ver em 3D"<br><span style="opacity:.75;font-size:12px">O personagem do 2D vai para onde o do 3D parou.</span></span></label>'
      + '<div style="font-size:12px;opacity:.75;margin:4px 0 8px">Desligadas (padrão): cada vista guarda o seu próprio personagem.</div>'
      + '<div style="display:flex;gap:6px"><button type="button" class="btn secondary sm" id="sinc333-ja-a" style="flex:1" title="Uma vez só, sem mudar as caixas acima">Levar agora<br>2D → 3D</button><button type="button" class="btn secondary sm" id="sinc333-ja-b" style="flex:1" title="Uma vez só, sem mudar as caixas acima">Trazer agora<br>3D → 2D</button></div>';
    document.body.appendChild(pop);
    const r = bt.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.style.left = Math.max(6, Math.min(window.innerWidth - 342, r.left)) + 'px';
    pop.addEventListener('pointerdown', (e) => e.stopPropagation());
    pop.querySelector('#sinc333-a').addEventListener('change', (e) => gravar({ personagem2Dpara3D333: e.target.checked }));
    pop.querySelector('#sinc333-b').addEventListener('change', (e) => gravar({ personagem3Dpara2D333: e.target.checked }));
    pop.querySelector('#sinc333-ja-a').addEventListener('click', levar2Dpara3D);
    pop.querySelector('#sinc333-ja-b').addEventListener('click', trazer3Dpara2D);
    setTimeout(() => document.addEventListener('pointerdown', foraPop, true), 0);
  }
  function botao() {
    const ref = document.getElementById('tbm-view3d-btn'); if (!ref) return;
    const ja = document.getElementById('tbm-sinc333'); if (ja) { if (!ja._sinc333) { ja._sinc333 = true; ja.addEventListener('click', (e) => { e.stopPropagation(); abrirPop(ja); }); } return; }   /* [363ª] já vem no modelo do cabeçalho (ordem fixa) */
    const b = document.createElement('button'); b.type = 'button'; b.id = 'tbm-sinc333'; b.className = 'icon-btn'; b.textContent = '🧍 2D⇄3D';
    b.title = 'Posição do personagem entre o mapa 2D e o "Ver em 3D": 2D → 3D, 3D → 2D (ligar/desligar) ou levar/trazer agora';
    b.addEventListener('click', (e) => { e.stopPropagation(); abrirPop(b); });
    b._sinc333 = true; ref.insertAdjacentElement('beforebegin', b);   /* [363ª] antes do Ver em 3D */
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { botao(); if (pop && !document.getElementById('tbm-sinc333')) fecharPop(); } catch (e) { /* ignora */ } }, 600);
  window.PersonagemSinc333 = { levar2Dpara3D, trazer3Dpara2D, instalar };
})();
