/* js/objetos/leitura-placa-371.js — [371ª rodada] LER A PLACA DE PERTO: depois do "E — ler a placa" (ou 🔍 Focar na placa), a distância
 * até a placa se ajusta (window.LeituraPlaca371).
 *
 * Pedido (verbatim): "Ao pressionar o 'E' para 'ler a placa', deve ser possível variar a proximidade de algum jeito, podendo olhar bem de perto."
 *
 * Antes: o foco levava a câmera a 65 cm da placa, fixo; chegar mais perto só andando (e a gravidade/colisão empurravam a câmera).
 * Agora, ao terminar o foco entra o modo de leitura:
 *  • roda do mouse, + / − (ou PageUp / PageDown) e a barra do painel: de 3 cm a 4 m da placa, sempre de frente para ela;
 *  • setas ↑ ↓ ← →: deslizam a câmera sobre a placa (para ler linha por linha bem de perto);
 *  • o mouse continua girando o olhar; Esc, ✕ Sair ou andar (WASD, espaço) saem do modo.
 *  • Bem de perto o plano de corte da câmera (near) desce para 5 mm enquanto o modo durar (senão a placa sumiria cortada) e volta ao sair.
 * Painel pequeno no pé da tela com a distância, − / barra / +, "⟲ 65 cm" e ✕ Sair (funciona no toque também).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MIN = 0.03, MAX = 4, PAD = 0.65;
  const S = { vpd: undefined, ativo: false, alvo: null, n: null, dir: null, cima: null, d: PAD, ox: 0, oy: 0, pos: null, raf: 0, ui: null, nearAnt: undefined, tw: null };
  const V = () => window.View3D, E = () => V() && V()._engine;
  const req = () => { try { const e = E(); e && e.requestRender && e.requestRender(); } catch (er) { /* ignora */ } };

  function base(T) {
    /* direita e "cima" no plano da placa, do ponto de vista de quem olha para ela (olhar = −n) */
    const f = S.n.clone().negate(), Y = new T.Vector3(0, 1, 0); let r = new T.Vector3().crossVectors(f, Y);
    if (r.lengthSq() < 1e-6) { const yaw = (V()._camera && V()._camera.yaw) || 0; r = new T.Vector3().crossVectors(new T.Vector3(-Math.sin(yaw), 0, Math.cos(yaw)), Y); }
    r.normalize(); S.dir = r; S.cima = new T.Vector3().crossVectors(r, f).normalize();
  }
  const posAlvo = () => S.alvo.clone().addScaledVector(S.dir, S.ox).addScaledVector(S.cima, S.oy).addScaledVector(S.n, S.d);

  function near() {
    const e = E(); if (!e || !e.camera3) return;
    const quer = S.ativo && S.d < 0.3 ? 0.005 : undefined;
    if (quer != null) { if (S.nearAnt === undefined) S.nearAnt = e._clipNearOverride == null ? null : e._clipNearOverride; if (e._clipNearOverride !== quer) { e._clipNearOverride = quer; e.camera3.near = quer; e.camera3.updateProjectionMatrix(); } }
    else if (S.nearAnt !== undefined) { e._clipNearOverride = S.nearAnt; S.nearAnt = undefined; const c = e._config || {}; e.camera3.near = e._clipNearOverride != null ? e._clipNearOverride : (+c.cameraZNear > 0 ? +c.cameraZNear : 0.01); e.camera3.updateProjectionMatrix(); }
  }

  /* leva a câmera (suave, 180 ms) para a posição pedida */
  function ir() {
    const c = V() && V()._camera; if (!c || !S.ativo) return; const p = posAlvo(); near();
    S.tw = { de: { x: c.x, y: c.y, z: c.z }, para: { x: p.x, y: p.y, z: p.z }, t0: performance.now() };
    atualizarUI();
  }
  function quadro() {
    S.raf = 0; if (!S.ativo) return; const c = V() && V()._camera; if (!c || !document.body.classList.contains('view3d-aberto')) { sair(); return; }
    /* andou por conta própria (WASD/física)? sai do modo */
    if (S.pos && Math.hypot(c.x - S.pos.x, c.y - S.pos.y, c.z - S.pos.z) > 0.004) { sair(); return; }
    if (S.tw) { const k = Math.min(1, (performance.now() - S.tw.t0) / 180), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      c.x = S.tw.de.x + (S.tw.para.x - S.tw.de.x) * e; c.y = S.tw.de.y + (S.tw.para.y - S.tw.de.y) * e; c.z = S.tw.de.z + (S.tw.para.z - S.tw.de.z) * e; req(); if (k >= 1) S.tw = null; }
    S.pos = { x: c.x, y: c.y, z: c.z };
    S.raf = requestAnimationFrame(quadro);
  }

  const fmt = (d) => (d < 1 ? Math.round(d * 100) + ' cm' : d.toFixed(2).replace('.', ',') + ' m');
  const paraBarra = (d) => Math.round(1000 * Math.log(d / MIN) / Math.log(MAX / MIN)), daBarra = (v) => MIN * Math.pow(MAX / MIN, v / 1000);
  function montarUI() {
    if (S.ui && S.ui.isConnected) return S.ui;
    const d = document.createElement('div'); d.id = 'leitura-placa371';
    d.style.cssText = 'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:9000;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);box-sizing:border-box;padding:6px 10px;border-radius:12px;background:rgba(15,23,42,.88);color:#e5e7eb;font:13px system-ui,sans-serif;border:1px solid rgba(214,138,71,.6);box-shadow:0 4px 18px rgba(0,0,0,.45)';
    d.innerHTML = '<b>📖 Lendo a placa</b><span data-l="d" style="min-width:52px;text-align:right"></span>'
      + '<button type="button" data-l="longe" class="btn sm secondary" title="Afastar (roda do mouse para trás, − ou PageDown)">−</button>'
      + '<input type="range" data-l="barra" min="0" max="1000" step="1" style="width:150px" title="Distância até a placa: 3 cm a 4 m">'
      + '<button type="button" data-l="perto" class="btn sm secondary" title="Aproximar (roda do mouse para a frente, + ou PageUp)">+</button>'
      + '<button type="button" data-l="padrao" class="btn sm secondary" title="Voltar a 65 cm, no centro da placa">⟲ 65 cm</button>'
      + '<button type="button" data-l="sair" class="btn sm" title="Sair do modo de leitura (Esc)">✕ Sair</button>'
      + '<span style="flex:1 1 100%;text-align:center;font-size:11.5px;opacity:.8">Roda do mouse ou + / − aproxima e afasta · setas deslizam sobre a placa · mouse olha em volta · WASD ou Esc sai</span>';
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b || b.tagName !== 'BUTTON') return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.l;
      if (k === 'sair') sair(); else if (k === 'perto') zoom(-1); else if (k === 'longe') zoom(1); else if (k === 'padrao') { S.d = PAD; S.ox = S.oy = 0; ir(); } });
    d.addEventListener('input', (e) => { if (e.target.dataset.l !== 'barra') return; S.d = daBarra(+e.target.value); ir(); });
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    document.body.appendChild(d); S.ui = d; return d;
  }
  function atualizarUI() {
    const d = S.ui; if (!d) return; const t = fmt(S.d), sp = d.querySelector('[data-l="d"]'), br = d.querySelector('[data-l="barra"]');
    if (sp.textContent !== t) sp.textContent = t; const v = String(paraBarra(S.d)); if (br.value !== v && document.activeElement !== br) br.value = v;
  }
  function zoom(sinal, fator) { S.d = Math.max(MIN, Math.min(MAX, S.d * Math.pow(fator || 1.18, sinal))); ir(); }

  function onWheel(e) {
    if (!S.ativo) return; const cv = E() && E().renderer && E().renderer.domElement;
    const sobre3D = document.pointerLockElement || (cv && (e.target === cv || (e.target && e.target.tagName === 'CANVAS' && e.target.closest && !e.target.closest('.mapconfig-sheet'))));
    if (!sobre3D) return; e.preventDefault(); e.stopImmediatePropagation(); zoom(e.deltaY > 0 ? 1 : -1, 1 + Math.min(0.5, Math.abs(e.deltaY) / 400));
  }
  function onKey(e) {
    if (!S.ativo) return; const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && !(S.ui && S.ui.contains(t))) return;
    const k = e.key; let usado = true; const passo = Math.max(0.01, S.d * 0.25);
    if (k === '+' || k === '=' || k === 'PageUp') zoom(-1); else if (k === '-' || k === '_' || k === 'PageDown') zoom(1);
    else if (k === 'ArrowUp') { S.oy += passo; ir(); } else if (k === 'ArrowDown') { S.oy -= passo; ir(); } else if (k === 'ArrowLeft') { S.ox -= passo; ir(); } else if (k === 'ArrowRight') { S.ox += passo; ir(); }
    else if (k === 'Escape') sair(); else usado = false;
    if (usado) { e.preventDefault(); e.stopImmediatePropagation(); }
    /* WASD / espaço seguem para o 3D e o quadro seguinte vê a câmera andar e sai do modo */
  }
  window.addEventListener('wheel', onWheel, { capture: true, passive: false });
  window.addEventListener('keydown', onKey, true);

  /** chamado pelo foco do marco (js/objetos/marco-comemorativo-364h.js) quando a câmera chega na frente da placa */
  function iniciar(alvo, n, d) {
    const e = E(), c = V() && V()._camera; if (!e || !c || !alvo || !n) return false; const T = e.THREE;
    S.alvo = alvo.clone(); S.n = n.clone().normalize(); S.d = Math.max(MIN, Math.min(MAX, d || PAD)); S.ox = S.oy = 0; base(T);
    /* o "👁 Olhar por dentro" (js/objetos/ver-por-dentro.js) entrava no marco ao chegar perto da placa (a câmera fica dentro da caixa inclinada
       do objeto) e deixava tudo transparente: fica desligado enquanto se lê */
    const VP = window.VerPorDentro; if (VP && VP.S) { if (S.vpd === undefined) S.vpd = !!VP.S.desligado; VP.desligar(true); if (VP.S.o) { try { VP.sair(e); } catch (er) { /* ignora */ } } }
    S.ativo = true; S.pos = { x: c.x, y: c.y, z: c.z }; S.tw = null; montarUI(); atualizarUI(); near();
    if (!S.raf) S.raf = requestAnimationFrame(quadro);
    return true;
  }
  function sair() {
    if (!S.ativo) return; S.ativo = false; if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; S.tw = null; near();
    if (S.ui) { S.ui.remove(); S.ui = null; } if (S.vpd !== undefined) { try { window.VerPorDentro.desligar(S.vpd); } catch (e) { /* ignora */ } S.vpd = undefined; } req();
  }
  window.LeituraPlaca371 = { iniciar, sair, zoom, estado: S };
})();
