/* =====================================================================================================================
 * js/bancada-desempenho-372.js — [372ª rodada] 🧪 BANCADA DE DESEMPENHO DO VER EM 3D (window.Bancada372)
 *
 * Pedido (literal): "Use resoluções variadas: total; 800 x 500; 500 x 300. Use distancias de renderização e plano de corte variados (ambos
 * com o mesmo valor): 5000m [...]; 2000m; 1000m; 500m; 300m; 200m; 100m; e menor. [...] Um dos tipos de testes deve ser ficar em pontos
 * específicos e apenas olhar em volta. [...] Faça testes com FrontSide apenas e, depois, com o DoubleSide ativado. [...] Faça testes com a
 * textura/sombra/vidro/etc ligada/desligada/níveis."
 *
 * Os mesmos testes que a 372ª rodou no navegador de teste (sem placa de vídeo, desenho por software) agora rodam no PC de quem usa o app,
 * com a placa de vídeo de verdade: Configurações 3D › "🧪 Bancada de desempenho (372ª)". Cada teste fica no ponto onde a câmera está e
 * gira 360° (olhar em volta) medindo: fps (médio e pior 10 %), maior quadro, quadros longos (> 50 ms), chamadas de desenho, triângulos,
 * tempo de JavaScript do desenho e os scripts que mais pesaram nos quadros longos (Long Animation Frames, quando o navegador tem).
 * As configurações são devolvidas como estavam ao fim (ou no ⏹ Parar). Resultados: tabela, 📋 copiar e 💾 baixar (JSON), e a comparação
 * com a rodada anterior da bancada (guardada neste navegador).
 * Mapas de teste prontos: assets/testes-desempenho/ (cidade de 3 km, prédios repetidos, salão denso, fauna e flora, vários cenários,
 * mundo de blocos com água).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Bancada372) return;
  const MC = () => window.MapConfig;
  const LS = 'bancada372';
  const est = { rodando: false, parar: false, linhas: [], anterior: null };
  try { est.anterior = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { est.anterior = null; }
  const API = window.Bancada372 = { est };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const V3 = () => window.View3D;

  /** olha em volta (360° em `dur` ms) e mede */
  async function medir(dur) {
    const V = V3(), E = V && V._engine, c = V && V._camera; if (!E || !E.renderer || !c) throw new Error('Abra o Ver em 3D antes de rodar a bancada.');
    const R = E.renderer; let rend = 0, rendN = 0, grav = true;
    const f0 = R.render; R.render = function () { const t = performance.now(); const o = f0.apply(this, arguments); if (grav) { rend += performance.now() - t; rendN++; } return o; };
    const loaf = []; let po = null; try { po = new PerformanceObserver((l) => { for (const e of l.getEntries()) loaf.push(e); }); po.observe({ type: 'long-animation-frame', buffered: false }); } catch (e) { po = null; }
    const T = [], CALLS = [], TRI = [], yaw0 = c.yaw;
    try {
      await new Promise((ok) => { let ult = performance.now(); const t0 = ult; const f = (t) => { T.push(t - ult); ult = t; c.yaw = yaw0 + Math.min(1, (t - t0) / dur) * Math.PI * 2; try { CALLS.push(R.info.render.calls); TRI.push(R.info.render.triangles); } catch (e) { /* ignora */ } if (t - t0 < dur && !est.parar) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    } finally { grav = false; R.render = f0; c.yaw = yaw0; if (po) try { po.disconnect(); } catch (e) { /* ignora */ } }
    T.shift(); const ord = T.slice().sort((a, b) => a - b), q = (p) => ord[Math.min(ord.length - 1, Math.floor(ord.length * p))] || 0, med = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
    const scr = {}; loaf.forEach((l) => (l.scripts || []).forEach((s) => { const k = (s.sourceFunctionName || '') + ' @' + String(s.sourceURL || '').split('/').pop(); scr[k] = (scr[k] || 0) + s.duration; }));
    return { fps: +(T.length / (dur / 1000)).toFixed(1), fpsPior10: +(1000 / (q(0.9) || 1)).toFixed(1), maxMs: Math.round(ord[ord.length - 1] || 0), quadrosLongos: T.filter((x) => x > 50).length, chamadas: med(CALLS), triangulos: med(TRI), jsDesenhoMs: +(rend / Math.max(1, rendN)).toFixed(1), largura: R.domElement.width, altura: R.domElement.height, scripts: Object.entries(scr).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + Math.round(v) + ' ms') };
  }
  async function aplicar(patch) { await MC().set(patch); try { const E = V3()._engine; if (E && E.setConfig) E.setConfig(Object.assign({}, MC()._cache)); } catch (e) { /* ignora */ } }

  const CONJ = {
    olhar: () => [['olhar em volta', {}]],
    dist: () => [5000, 2000, 1000, 500, 300, 200, 100, 50, 20].map((d) => ['distância e corte ' + d + ' m', { renderDistance: d, cameraZFar: d }]),
    res: () => [['resolução total', { resolucaoCustom3D: null, pixelRatio350: 1 }], ['resolução 800 × 500', { resolucaoCustom3D: { w: 800, h: 500, fit: 'esticar' } }], ['resolução 500 × 300', { resolucaoCustom3D: { w: 500, h: 300, fit: 'esticar' } }]],
    qual: () => [['sem texturas', { semTexturas3D: true }], ['com texturas', { semTexturas3D: false }], ['sombras desligadas', { sombras3D: 'desligadas' }], ['sombras médias', { sombras3D: 'media' }], ['sombras altas', { sombras3D: 'alta' }], ['vidro simples', { vidroJanela3D: 'simples', refracaoVidros3D: false }], ['vidro atual', { vidroJanela3D: 'atual' }], ['low poly', { lowPoly3D: true }], ['sem low poly', { lowPoly3D: false }], ['só a frente (FrontSide)', { duasFaces368: false }], ['os dois lados (DoubleSide)', { duasFaces368: true }]],
  };
  CONJ.tudo = () => [...CONJ.olhar(), ...CONJ.dist(), ...CONJ.res(), ...CONJ.qual()];

  API.rodar = async function (nome, aoAtualizar) {
    if (est.rodando) return null; const lista = (CONJ[nome] || CONJ.olhar)(); est.rodando = true; est.parar = false; est.linhas = [];
    const guardar = Object.assign({}, MC()._cache), chaves = new Set(); lista.forEach(([, p]) => Object.keys(p).forEach((k) => chaves.add(k)));
    const antes = {}; chaves.forEach((k) => { antes[k] = guardar[k] === undefined ? null : guardar[k]; });
    try {
      for (const [rot, patch] of lista) {
        if (est.parar) break; if (Object.keys(patch).length) { await aplicar(patch); await espera(/distância/.test(rot) && (patch.renderDistance || 0) >= 1000 ? 5000 : 1800); }
        const r = await medir(8000); const lin = Object.assign({ teste: rot }, r); est.linhas.push(lin); if (aoAtualizar) aoAtualizar();
        if (/distância|resolução/.test(rot)) await aplicar(Object.fromEntries(Object.keys(patch).map((k) => [k, antes[k]])));
      }
    } finally {
      await aplicar(antes); est.rodando = false;
      const pacote = { quando: new Date().toISOString(), mapa: (V3() && V3()._map && V3()._map.nome) || '', camera: V3() && V3()._camera ? ['x', 'y', 'z'].map((k) => +(+V3()._camera[k]).toFixed(1)) : null, linhas: est.linhas, navegador: navigator.userAgent };
      try { const ant = localStorage.getItem(LS); if (ant) localStorage.setItem(LS + '-anterior', ant); localStorage.setItem(LS, JSON.stringify(pacote)); } catch (e) { /* ignora */ }
      try { est.anterior = JSON.parse(localStorage.getItem(LS + '-anterior') || 'null'); } catch (e) { est.anterior = null; }
      if (aoAtualizar) aoAtualizar();
    }
    return est.linhas;
  };
  API.parar = () => { est.parar = true; };
  API.medir = medir;

  // ───────────────────────── seção nas Configurações 3D ─────────────────────────
  function tabela() {
    const ant = new Map(((est.anterior && est.anterior.linhas) || []).map((l) => [l.teste, l]));
    if (!est.linhas.length) return '<div style="opacity:.75">Nenhum teste nesta sessão. Posicione a câmera (por exemplo no alto, sem gravidade) e escolha um conjunto.</div>';
    const dif = (a, b) => (b == null ? '' : ' <span style="opacity:.65">(' + (a >= b ? '+' : '') + (a - b).toFixed(1) + ')</span>');
    return '<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="text-align:left;opacity:.8"><th>Teste</th><th>fps</th><th>pior 10 %</th><th>maior quadro</th><th>chamadas</th><th>triângulos</th><th>JS do desenho</th></tr>'
      + est.linhas.map((l) => { const a = ant.get(l.teste); return '<tr style="border-top:1px solid rgba(128,128,128,.25)" title="' + (l.scripts || []).join(' · ').replace(/"/g, '') + '"><td>' + l.teste + '</td><td><b>' + l.fps + '</b>' + dif(l.fps, a && a.fps) + '</td><td>' + l.fpsPior10 + '</td><td>' + l.maxMs + ' ms</td><td>' + l.chamadas + '</td><td>' + l.triangulos.toLocaleString('pt-BR') + '</td><td>' + l.jsDesenhoMs + ' ms</td></tr>'; }).join('') + '</table>';
  }
  function secao() {
    const ref = document.getElementById('mc-mundo372') || document.getElementById('mc-leve353') || document.getElementById('mc-lod351'); if (!ref || document.getElementById('mc-bancada372')) return;
    const d = document.createElement('details'); d.id = 'mc-bancada372'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(34,197,94,.55);border-radius:8px';
    const bt = (k, t, tit) => '<button type="button" class="btn btn-secondary btn-sm" data-b372="' + k + '" title="' + tit + '">' + t + '</button>';
    d.innerHTML = '<summary title="Mede o Ver em 3D no ponto onde a câmera está, girando 360°: fps, pior 10 %, maior quadro, chamadas de desenho, triângulos e o JavaScript do desenho. As configurações voltam como estavam no fim."><b>🧪 Bancada de desempenho</b></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px"><div style="display:flex;flex-wrap:wrap;gap:6px">'
      + bt('olhar', '👀 Olhar em volta (8 s)', 'Gira a câmera 360° neste ponto e mede.') + bt('dist', '📏 Distâncias (5 km → 20 m)', 'Distância de renderização = plano de corte: 5000, 2000, 1000, 500, 300, 200, 100, 50 e 20 m.')
      + bt('res', '🖥️ Resoluções', 'Total, 800 × 500 e 500 × 300.') + bt('qual', '🎨 Qualidade', 'Texturas, sombras (desligadas/médias/altas), vidro, low poly, FrontSide × DoubleSide.')
      + bt('tudo', '▶ Tudo', 'Todos os conjuntos em sequência (~4 min).') + bt('parar', '⏹ Parar', 'Interrompe e devolve as configurações.') + bt('copiar', '📋 Copiar', 'Copia os resultados (JSON).') + bt('baixar', '💾 Baixar', 'Baixa os resultados (JSON).')
      + '</div><div data-b372-est style="font-size:12px;opacity:.85"></div><div data-b372-tab></div></div>';
    const atualizar = () => { const t = d.querySelector('[data-b372-tab]'), e = d.querySelector('[data-b372-est]'); if (t) t.innerHTML = tabela(); if (e) e.textContent = est.rodando ? '⏳ Medindo… (' + est.linhas.length + ' feito(s)) — não mexa na câmera.' : (est.anterior ? 'Comparação entre parênteses: rodada anterior da bancada (' + new Date(est.anterior.quando).toLocaleString('pt-BR') + ').' : ''); };
    d.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-b372]'); if (!b) return; const k = b.dataset.b372;
      if (k === 'parar') { API.parar(); return; }
      const json = () => JSON.stringify({ quando: new Date().toISOString(), mapa: (V3() && V3()._map && V3()._map.nome) || '', linhas: est.linhas }, null, 1);
      if (k === 'copiar') { try { await navigator.clipboard.writeText(json()); Utils.toast('📋 Resultados copiados.', { duration: 1800 }); } catch (e) { /* ignora */ } return; }
      if (k === 'baixar') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'bancada-desempenho-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return; }
      try { atualizar(); await API.rodar(k, atualizar); } catch (e) { try { Utils.toast('🧪 ' + e.message, { type: 'aviso', duration: 3000 }); } catch (er) { /* ignora */ } }
      atualizar();
    });
    ref.parentNode.insertBefore(d, ref.nextSibling); atualizar();
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 800);
})();
