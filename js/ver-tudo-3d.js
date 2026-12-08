/* js/ver-tudo-3d.js — [346ª rodada] BOTÃO "🔭 Ver tudo" NO CABEÇALHO DO "VER EM 3D", igual ao da extensão (window.VerTudo3D346).
 *
 * Pedido (verbatim): "No 'Ver em 3D' coloque um botão no cabeçalho equivalente ao 'Ver tudo' da extensão, com a visibilidade configurável."
 *
 * Causa: o "Ver tudo" só existia no visualizador leve da extensão (voa para o alto, no meio do mapa, olhando para o conjunto inteiro); no
 * app era preciso desligar a gravidade e voar até lá.
 *
 * O que faz: "🔭 Ver tudo" logo depois de "✕ Sair do 3D". Desliga a gravidade (voo), põe a câmera acima e ao sul do centro de tudo o que há no
 * mapa (paredes, objetos, portas, janelas, blocos), a uma altura proporcional ao tamanho do conjunto, olhando para baixo (≈ 35°), e mostra
 * "↩ Voltar" para devolver a câmera e a gravidade de antes. Se a distância de renderização for menor que o necessário, avisa (sem mudar a
 * configuração). Visibilidade: Configurações 3D › "Botão 🔭 Ver tudo no cabeçalho" (padrão ligado).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const on = () => cfg().verTudo3D346 !== false;
  function limites(map) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, yM = 3; const p = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z)) return; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
    (map.walls || []).forEach((w) => { p(w.x1, w.y1); p(w.x2, w.y2); yM = Math.max(yM, (+w.elevacaoBase || +w.elevacao || 0) + (+w.height || 2.8));   /* [349ª] a base da parede é elevacaoBase */ });
    (map.objects || []).forEach((o) => { p(o.x, o.y); yM = Math.max(yM, (+o.elevacao || 0) + (+o.altura || 1)); });
    ['portas', 'janelas'].forEach((c) => (map[c] || []).forEach((d) => p(d.x, d.y)));
    (map.tijolos || []).forEach((t) => p(t.x, t.z));
    if (!Number.isFinite(x0)) { const b = map.bounds || { minX: -10, minY: -10, maxX: 10, maxY: 10 }; x0 = b.minX; x1 = b.maxX; z0 = b.minY; z1 = b.maxY; }
    return { x0, x1, z0, z1, yM };
  }
  let antes = null;
  function verTudo() {
    const V = window.View3D; if (!V || !V._camera || !V._map) return;
    const c = V._camera;
    if (antes) { Object.assign(c, antes.cam); V._gravityEnabled = antes.grav; antes = null; marcar(); return; }
    try { if (window.Planta3D347 && Planta3D347.ativa) { Planta3D347.alternar(); } } catch (e) { /* ignora */ }   /* [348ª] Ver tudo e Planta são exclusivos (cada um devolve a câmera que guardou) */
    antes = { cam: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, grav: V._gravityEnabled };
    const L = limites(V._map), cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2, t = Math.max(8, L.x1 - L.x0, L.z1 - L.z0);
    V._gravityEnabled = false;
    const alt = Math.max(L.yM + 6, t * 0.55), dz = t * 0.75;
    c.x = cx; c.y = alt; c.z = cz - dz; c.yaw = 0; c.pitch = 0.62;
    marcar();
    try { const E = V._engine, rd = E && E._renderDistance ? E._renderDistance() : 0, prec = Math.hypot(dz + t / 2, alt); if (rd && rd < prec * 0.8) Utils.toast('🔭 Vista de cima. A distância de renderização (' + Math.round(rd) + ' m) é menor que o conjunto (~' + Math.round(prec) + ' m): o mais longe pode não aparecer.', { type: 'warn', duration: 4200 }); } catch (e) { /* ignora */ }
  }
  function marcar() { const b = document.getElementById('v3d-ver-tudo346'); if (!b) return; b.innerHTML = antes ? '🔭 ↩ Voltar' : '🔭 Ver tudo';   /* [349ª] o desenho do botão (🔭) continua à mostra no "Voltar" */ b.title = antes ? 'Volta a câmera e a gravidade para onde estavam antes do "Ver tudo"' : 'Ver o conjunto inteiro: sobe a câmera (voo) acima do meio do mapa, olhando para tudo'; b.classList.toggle('active', !!antes); }
  setInterval(() => {
    const V = window.View3D, c = V && V._container; if (!c) return;
    const bar = c.querySelector('.camera-topbar'), b = document.getElementById('v3d-ver-tudo346');
    if (!on()) { if (b) b.remove(); return; }
    if (!bar || (b && bar.contains(b))) return; if (b) b.remove();
    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'icon-btn'; nb.id = 'v3d-ver-tudo346';
    nb.addEventListener('click', (e) => { e.stopPropagation(); try { document.exitPointerLock && document.exitPointerLock(); } catch (er) { /* ignora */ } verTudo(); });
    const sair = bar.querySelector('#v3d-close'); if (sair && sair.nextSibling) bar.insertBefore(nb, sair.nextSibling); else bar.appendChild(nb);
    marcar();
  }, 700);
  /* sair do 3D esquece o "voltar" */
  setInterval(() => { const V = window.View3D; if (antes && (!V || !V._container || !V._container.isConnected)) antes = null; }, 2000);
  /* opção nas Configurações 3D, logo depois de "Ferramentas no cabeçalho" */
  setInterval(() => {
    const ref = document.getElementById('mc-v3d-ferr-cabecalho'); if (!ref || document.getElementById('mc-ver-tudo346')) return;
    const l = document.createElement('label'); l.className = 'radio-opt'; l.style.marginTop = '6px';
    l.innerHTML = '<input type="checkbox" id="mc-ver-tudo346"' + (on() ? ' checked' : '') + '><span><span class="t">Botão 🔭 Ver tudo no cabeçalho (padrão)</span><br><span class="d">Como o "Ver tudo" da extensão: sobe a câmera acima do meio do mapa olhando para o conjunto inteiro; "↩ Voltar" devolve a câmera.</span></span>';
    const lab = ref.closest('label'); lab.parentNode.insertBefore(l, lab.nextSibling);
    l.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ verTudo3D346: e.target.checked }); } catch (er) { /* ignora */ } });
  }, 900);
  window.VerTudo3D346 = { verTudo, limites, voltar: () => { if (antes) verTudo(); }, ativo: () => !!antes };
})();
