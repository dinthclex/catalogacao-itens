/* =====================================================================================================================
 * js/minimapa-3d.js — [239ª rodada, 13/10/2026] MINIMAPA 2D NO "VER EM 3D" (window.Minimapa3D).
 *
 * Pedido: "Minimapa 2D no cenário 3D. Uma instância do mapa 2D projetada em uma textura (sem interação, apenas a textura para referência
 * visual), para não ficar renderizando o mapa 2D a todo momento naquele minimapa. Deve ser opcional e configurável (nível de zoom, dimensões
 * da janela, posição na tela, formato) em uma seção nas 'configurações 3D'."
 *
 * COMO FUNCIONA
 *   • Uma instância PRÓPRIA do Map2DRenderer (o mesmo desenhista do mapa 2D), num canvas fora da tela de 1024 × 1024 px, desenha UMA vez a
 *     região quadrada em volta da câmera com lado = 6 × o raio do zoom (paredes, objetos, textos — tudo como no 2D).
 *   • Essa textura só é refeita quando: o mapa muda (assinatura conferida a cada 1 s), o zoom muda, ou a câmera chega perto da borda da
 *     região desenhada. Fora isso, a janela do minimapa (canvas no canto) só RECORTA a textura (drawImage) ~12×/s, girando com a câmera
 *     se "Girar com a câmera" estiver marcado, e desenha por cima a seta da posição/direção e o "N".
 *   • Sem interação: cliques passam direto (pointer-events: none).
 *   • Outros módulos podem pôr marcadores: Minimapa3D.marcadores.push(fn) — fn() → [{ x, z, cor, rot?, rotulo? }] (ex.: a perseguição
 *     policial marca o carro do suspeito).
 * Configurações 3D › 🗺️ Minimapa: ligar, zoom (raio de 10 a 300 m), tamanho (100–420 px), posição (4 cantos), formato (redondo, quadrado,
 * cantos arredondados), girar com a câmera.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TEX = 1024, MOVEIS = { carro: 1, onibus: 1, pedestre: 1, humanoide: 1, trem: 1, 'npc-companheiro': 1, 'robo-limpeza': 1, 'robo-copa': 1, 'robo-recepcionista': 1, 'robo-secretaria': 1, robo: 1, 'robo-operario': 1 };   /* [240ª] + robôs */
  const MM = { marcadores: [], estat: { texturas: 0, quadros: 0 }, _forcar: null };
  const cfg = () => { const c = (window.MapConfig && MapConfig._cache) || {}; const f = MM._forcar || {}; return { ativo: f.ativo != null ? f.ativo : !!c.minimapa3DAtivo, raio: +(f.raio || c.minimapa3DRaio) || 40, tam: +(f.tam || c.minimapa3DTamanho) || 200, pos: f.pos || c.minimapa3DPosicao || 'inf-esq', formato: f.formato || c.minimapa3DFormato || 'circulo', girar: f.girar != null ? f.girar : c.minimapa3DGirar !== false }; };
  function assinatura(m) { const o = m.objects || [], w = m.walls || []; let s = o.length * 131 + w.length * 7 + ((m.portas || []).length) * 3; for (let i = 0; i < Math.min(o.length, 400); i += 7) { if (MOVEIS[o[i].tipo]) continue; s += (+o[i].x || 0) * 13 + (+o[i].y || 0) * 17; }   /* carros, ônibus e pessoas andam o tempo todo: não refazem a textura */ return s + '|' + (m.atualizadoEm || ''); }
  /** Desenha a região (cx, cz, lado em metros) do mapa numa textura (canvas 1024²) com um Map2DRenderer próprio. */
  function desenharTextura(m, cx, cz, lado) {
    const R2D = window.Map2DRenderer; if (!R2D) return null;
    const cv = MM._tex || (MM._tex = document.createElement('canvas')); cv.width = TEX; cv.height = TEX;
    let r = MM._ren; if (!r) { r = MM._ren = new R2D(cv); r.resize = function () { this.dpr = 1; }; }
    r.canvas = cv; r.ctx = cv.getContext('2d'); r.bufferSecundario = false; r.dpr = 1; r.setMapData(Object.assign({}, m, { objects: (m.objects || []).filter((o) => !MOVEIS[o.tipo]) }));   /* [240ª] carros e pessoas não entram na foto da textura */ r.view = { cx, cy: cz, zoom: TEX / lado, rot: 0 }; r.selectedObjectId = null;
    try { r._renderFrame({}); } catch (e) { console.warn('[Minimapa] 2D:', e); const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0d11'; g.fillRect(0, 0, TEX, TEX); }
    MM.estat.texturas++; MM.regiao = { cx, cz, lado, sig: assinatura(m) }; return cv;
  }
  function el(view) {
    const wrap = view && view._container && (view._container.querySelector('.view3d-wrap') || view._container); if (!wrap) return null;
    let d = wrap.querySelector('#v3d-minimapa'); if (!d) { d = document.createElement('canvas'); d.id = 'v3d-minimapa'; d.className = 'v3d-minimapa'; wrap.appendChild(d); }
    return d;
  }
  function remover(view) { const wrap = view && view._container; const d = wrap && wrap.querySelector('#v3d-minimapa'); if (d) d.remove(); }
  function quadro(dt, view, eng) {
    const c = cfg(), V = view || window.View3D;
    if (!c.ativo || !V || !V._camera || !V._map) { if (MM._vis) { remover(V); MM._vis = false; } return; }
    const agora = performance.now(); if (MM._vis && agora - (MM._t || 0) < 80) return; MM._t = agora; MM._vis = true;
    const cam = (V._v3dRenderPose && (V._flyToActive || V._camTransition)) ? V._v3dRenderPose : V._camera, m = V._map, lado = c.raio * 6;
    const R = MM.regiao, sigOk = R && (agora - (MM._tSig || 0) < 1000 || R.sig === assinatura(m)); if (agora - (MM._tSig || 0) >= 1000) MM._tSig = agora;
    const longe = !R || Math.abs(cam.x - R.cx) > lado / 2 - c.raio * 1.5 || Math.abs(cam.z - R.cz) > lado / 2 - c.raio * 1.5;
    if (!R || !sigOk || longe || Math.abs(R.lado - lado) > 1e-6 || MM._refazer) { MM._refazer = false; desenharTextura(m, cam.x, cam.z, lado); if (!MM._segunda) { MM._segunda = true; setTimeout(() => { MM._refazer = true; }, 1500); } }   /* 2ª passada: ícones/imagens que carregam depois */
    const cv = el(V); if (!cv || !MM._tex) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(c.tam * dpr); if (cv.width !== px) { cv.width = px; cv.height = px; }
    cv.style.width = c.tam + 'px'; cv.style.height = c.tam + 'px'; cv.dataset.pos = c.pos; cv.dataset.formato = c.formato;
    const g = cv.getContext('2d'), Rg = MM.regiao, s = px / (2 * c.raio), k = TEX / Rg.lado;   /* s = px por metro na janela; k = px por metro na textura */
    const yaw = cam.yaw || 0, fx = -Math.sin(yaw), fz = Math.cos(yaw)   /* frente da câmera = (−sen yaw, cos yaw) — Cam3DMath.cameraForwardFlat */, alfa = Math.atan2(fz, fx), rot = c.girar ? -Math.PI / 2 - alfa : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
    g.save(); g.beginPath(); if (c.formato === 'circulo') g.arc(px / 2, px / 2, px / 2 - 1, 0, Math.PI * 2); else if (c.formato === 'arredondado') { const r = px * 0.12; g.moveTo(r, 0); g.arcTo(px, 0, px, px, r); g.arcTo(px, px, 0, px, r); g.arcTo(0, px, 0, 0, r); g.arcTo(0, 0, px, 0, r); } else g.rect(0, 0, px, px); g.clip();
    g.fillStyle = '#0a0d11'; g.fillRect(0, 0, px, px);
    g.translate(px / 2, px / 2); g.rotate(rot); g.scale(s / k, s / k);
    g.drawImage(MM._tex, -((cam.x - Rg.cx) * k + TEX / 2), -((cam.z - Rg.cz) * k + TEX / 2));
    /* marcadores de outros módulos (coordenadas do mundo) */
    g.setTransform(1, 0, 0, 1, 0, 0); g.translate(px / 2, px / 2); g.rotate(rot);
    MM.marcadores.forEach((fn) => { let lista = []; try { lista = fn() || []; } catch (e) { lista = []; } lista.forEach((mk) => { let x = (mk.x - cam.x) * s, y = (mk.z - cam.z) * s; const lim = px / 2 - 8, d = Math.hypot(x, y); if (d > lim) { x *= lim / d; y *= lim / d; } g.fillStyle = mk.cor || '#ef4444'; g.strokeStyle = '#000'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(x, y, 5 * dpr, 0, Math.PI * 2); g.fill(); g.stroke(); if (mk.rotulo) { g.save(); g.rotate(-rot); g.font = 'bold ' + (10 * dpr) + 'px system-ui'; g.fillStyle = '#fff'; g.fillText(mk.rotulo, 0, -8 * dpr); g.restore(); } }); });
    /* "N" na borda e a seta da câmera no centro */
    g.save(); g.translate(0, 0); g.fillStyle = '#facc15'; g.font = 'bold ' + (11 * dpr) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; const rn = px / 2 - 10 * dpr; g.save(); g.translate(0, -rn); g.rotate(-rot); g.fillText('N', 0, 0); g.restore(); g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0); g.translate(px / 2, px / 2); g.rotate(c.girar ? 0 : alfa + Math.PI / 2);
    g.fillStyle = '#22d3ee'; g.strokeStyle = '#0b1220'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(0, -9 * dpr); g.lineTo(6 * dpr, 7 * dpr); g.lineTo(0, 3 * dpr); g.lineTo(-6 * dpr, 7 * dpr); g.closePath(); g.fill(); g.stroke();
    g.restore();
    MM.estat.quadros++; void dt; void eng;
  }
  /* [339ª] Pedido (verbatim): "No 'Ver em 3D', assim como tem o botão de debug na tela (no canto de baixo à esquerda), deve ter um botão de
     toggle para exibir/ocultar o minimapa." — 🗺️ redondo ao lado do 🐞 (mesmo tamanho), aceso com o minimapa ligado; é a mesma opção das
     Configurações 3D › 🗺️ Minimapa (fica gravada). */
  function botao() {
    const V = window.View3D, c = V && V._container; if (!c || !c.isConnected || !V._engine) return;
    let b = c.querySelector('#v3d-minimapa-botao339'); const on = cfg().ativo;
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'v3d-minimapa-botao339'; b.textContent = '🗺️';
      Object.assign(b.style, { position: 'absolute', bottom: '14px', left: '54px', zIndex: '2147483000', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.15)', fontSize: '15px', boxShadow: '0 4px 14px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0' });
      b.addEventListener('click', async (e) => { e.stopPropagation(); const novo = !cfg().ativo; try { if (window.MapConfig && MapConfig.set) await MapConfig.set({ minimapa3DAtivo: novo }); } catch (er) { /* ignora */ } botao(); });
      c.appendChild(b);
    }
    if (b._on !== on) { b._on = on; b.style.background = on ? 'rgba(34,211,238,0.85)' : 'rgba(20,22,28,0.92)'; b.style.color = on ? '#0b1220' : '#c7cbd4'; b.title = (on ? 'Ocultar' : 'Exibir') + ' o minimapa (Configurações 3D › 🗺️ Minimapa)'; }
  }
  setInterval(() => { try { botao(); } catch (e) { /* ignora */ } }, 700);
  MM.botao = botao;
  function instalar() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; if (!MM._pq) { MM._pq = true; E.porQuadro.push(quadro); } return true; }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); }
  MM.quadro = quadro; MM.desenharTextura = desenharTextura; MM.cfg = cfg; MM.refazer = () => { MM._refazer = true; };
  window.Minimapa3D = MM;
})();
