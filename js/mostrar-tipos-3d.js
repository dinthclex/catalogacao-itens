/* ============================================================================================================================================
 * js/mostrar-tipos-3d.js — [348ª rodada] "👁️ Mostrar" NO "VER EM 3D": CAIXAS PARA EXIBIR/OCULTAR TIPOS DE PEÇAS NO MAPA TODO (window.MostrarTipos348)
 *
 * Pedido literal: "No 'Ver em 3D', deve ter um controle simples como tem na extensão para o navegador. Na aba 'Mapa', na seção 'Mostrar', em
 * que tem checkboxes para exibir/ocultar certos tipos de objetos no mapa todo."
 *
 * O que faz: botão "👁️ Mostrar" nas Ferramentas (➕ › Ferramentas) abre uma janela pequena com as mesmas categorias da extensão — paredes,
 *   pisos e lajes, telhado, forro, pilares, vigas, portas, janelas, móveis e objetos, rampas e escadas, dispositivos de rede, blocos/tijolos e o
 *   chão — mais "Tudo"/"Nada". Esconder não apaga nada nem muda o mapa: a malha vai para uma CAMADA do three.js que a câmera não desenha
 *   (camada 29) — por isso continua valendo a distância, a oclusão e o carregamento por distância, e o raio do clique também não a acerta.
 *   Peças que o carregamento por distância trouxer depois seguem a escolha (conferido a cada 0,8 s, só enquanto houver algo escondido).
 *   A escolha fica gravada (mostrarTipos348) e vale de novo ao reabrir o 3D.
 *
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MostrarTipos348) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const CAMADA = 29;
  const CATS = [
    ['parede', '🧱 Paredes'], ['piso', '⬜ Pisos e lajes'], ['telhado', '🏠 Telhado'], ['forro', '▦ Forro'], ['pilar', '🏛️ Pilares'], ['viga', '➖ Vigas'],
    ['porta', '🚪 Portas'], ['janela', '🪟 Janelas'], ['movel', '🪑 Móveis e objetos'], ['rampa', '📐 Rampas e escadas'], ['disp', '🖥️ Dispositivos de rede'],
    ['bloco', '🟫 Blocos e tijolos'], ['chao', '🌱 Chão'],
  ];
  const ocultos = () => { const o = cfg().mostrarTipos348; return o && typeof o === 'object' ? o : {}; };
  const algumOculto = () => Object.keys(ocultos()).some((k) => ocultos()[k] === false);
  const semAc = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const RE_DISP = /^(computador|notebook|monitor|impressora|switch|roteador|access.?point|ap|rack|nobreak|servidor|projetor|camera|telefone|teclado|mouse|scanner)/;
  function catObjeto(o) {
    const t = semAc(o && o.tipo);
    if (/^(piso|laje|calcada|patamar)/.test(t)) return 'piso';
    if (/^forro/.test(t)) return 'forro';
    if (/^(viga-calha|abobada|cupula|cobertura|telha|telhado|laje-cobertura|platibanda|claraboia|domo)/.test(t)) return 'telhado';
    if (t === 'pilar' || t === 'coluna') return 'pilar';
    if (/^viga/.test(t)) return 'viga';
    if (t === 'rampa' || /^escada/.test(t)) return 'rampa';
    if (RE_DISP.test(t)) return 'disp';
    return 'movel';
  }
  function categoria(m) {
    const pk = m.userData && m.userData.pick; const t = pk && pk.type;
    if (t === 'wall') return 'parede';
    if (t === 'porta' || t === 'door') return 'porta';
    if (t === 'janela') return 'janela';
    if (t === 'floor') return 'chao';
    if (t === 'tijolo') return 'bloco';
    if (t === 'object' && pk.ref) return catObjeto(pk.ref);
    if (m.name && /^chao:/.test(m.name)) return 'chao';
    return null;
  }
  const guardado = new WeakMap();
  function esconder(m) { if (!guardado.has(m)) guardado.set(m, m.layers.mask); m.layers.set(CAMADA); }
  function mostrar(m) { if (guardado.has(m)) { m.layers.mask = guardado.get(m); guardado.delete(m); } }
  function aplicar() {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group) return 0;
    const oc = ocultos(); let n = 0;
    E._group.traverse((m) => {
      if (!m.isMesh && !m.isLine && !m.isSprite) return;
      const c = categoria(m); if (!c) return;
      if (oc[c] === false) { esconder(m); n++; } else mostrar(m);
    });
    /* instâncias (vários objetos iguais desenhados juntos): a categoria vem do tipo do grupo */
    const P = E._instancedPools || {};
    Object.keys(P).forEach((k) => { const p = P[k]; if (!p || !p.mesh) return; const c = catObjeto({ tipo: p.tipo }); if (oc[c] === false) { esconder(p.mesh); n++; } else mostrar(p.mesh); });
    if (E._floorMesh) { if (oc.chao === false) esconder(E._floorMesh); else mostrar(E._floorMesh); }
    try { E._needsRender = true; E.requestRender && E.requestRender(); } catch (e) { /* ignora */ }
    return n;
  }
  let antes = false;
  setInterval(() => { const a = algumOculto(); if (a || antes) { try { aplicar(); } catch (e) { /* ignora */ } } antes = a; }, 800);

  function abrir() {
    const F = window.Ferr344; if (!F || !F.janela) return;
    const j = F.janela({ classe: 'mostrar348', titulo: '👁️ Mostrar', sub: 'Exibir ou ocultar tipos de peças no mapa todo (como na extensão)', largura: 300 });
    const oc = ocultos();
    j.corpo.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px">' + CATS.map(([k, n]) => '<label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-k="' + k + '"' + (oc[k] === false ? '' : ' checked') + '> ' + n + '</label>').join('') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn secondary sm" data-a="tudo">Tudo</button><button type="button" class="btn secondary sm" data-a="nada">Nada</button></div>';
    const gravar = () => { const o = {}; j.corpo.querySelectorAll('[data-k]').forEach((i) => { if (!i.checked) o[i.dataset.k] = false; }); Promise.resolve(MapConfig.set({ mostrarTipos348: o })).then(aplicar); };
    j.corpo.addEventListener('change', gravar);
    j.corpo.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; j.corpo.querySelectorAll('[data-k]').forEach((i) => { i.checked = b.dataset.a === 'tudo'; }); gravar(); });
  }
  (function reg(n) { const F = window.Ferr344; if (F && F.botao) { F.botao({ id: 'mostrar-tipos', html: '👁️ Mostrar', titulo: '👁️ Mostrar: exibir ou ocultar paredes, pisos, telhado, forro, pilares, vigas, portas, janelas, móveis, rampas, dispositivos, blocos e o chão no mapa todo (como a seção "Mostrar" da extensão)', aoClicar: abrir }); return; } if (n < 200) setTimeout(() => reg(n + 1), 200); })(0);
  window.MostrarTipos348 = { aplicar, abrir, categoria, CATS };
})();
