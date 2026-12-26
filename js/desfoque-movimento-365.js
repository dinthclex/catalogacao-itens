/* js/desfoque-movimento-365.js — [365ª, lote 2] DESFOQUE DE MOVIMENTO EM PEÇAS QUE GIRAM RÁPIDO (window.Desfoque365).
 *
 * Pedido (verbatim, resumido): "Serra circular de bancada […] pesquise sobre motion blur para a rotação rápida e aplique aos motores e
 * minimotores." Pesquisa (nota assets/pesquisas/236-desfoque-de-movimento-rotacao.md): o motion blur "de verdade" (por pixel, com buffer de
 * velocidade e várias amostras ao longo do vetor de movimento) custa uma passada de pós-processamento na tela inteira a cada quadro — caro
 * para o Ver em 3D, que já roda com sombra, névoa e milhares de peças. Para ROTAÇÃO, jogos e simuladores usam dois atalhos baratos:
 *  1) "cópias fantasma" (accumulation/temporal smear): a peça é desenhada mais 2–3 vezes, transparente, nos ângulos que ela ocupou durante o
 *     quadro (θ − Δθ/3, θ − 2Δθ/3…) — o olho vê o rastro como o de uma foto com obturador aberto;
 *  2) "disco de desfoque" (blur disc), como nas hélices e rotores de helicóptero: acima de uma certa velocidade, um disco translúcido com
 *     faixas radiais ocupa o círculo varrido.
 * O QUE FAZ: 4×/s acha as partes que giram (userData.parte / odGira / giro282 / giro363 / rot361); a cada quadro mede quanto cada uma girou
 * (Δθ por quadro, no eixo que mais mudou). Com Δθ > 0,35 rad (≈ 20° por quadro: o "efeito estroboscópico" começa) cria 3 cópias fantasma que
 * dividem o arco do quadro, com opacidade crescente com a velocidade; com Δθ > 1,2 rad soma o disco de desfoque. Abaixo disso, some. Vale
 * para a serra circular, volantes da serra de fita, motores 361, minimotores, hélices, discos da Wimshurst, roda do dínamo, ventiladores…
 * Desliga em Configurações › ⚡ Mapas com milhares de objetos › Ver em 3D (caixa "🌀 Desfoque de movimento…"; padrão ligado). Fantasmas não recebem clique
 * nem colisão e não são assados.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const LIM = 0.35, LIM_DISCO = 1.2, N = 3;
  const est = { partes: 0, ativas: 0 };
  let lista = [], tScan = 0, ultT = 0;
  const ligado = () => { try { return localStorage.getItem('desfoque365') !== '0'; } catch (e) { return true; } };
  const ehGiro = (u) => u && (u.odGira || u.giro282 || u.giro363 || u.rot361 || (u.parte && /disco|volante|roda|polia|helice|hélice|pas|rotor|induzido|ventoinha|cooler|giro|manivela|motor|engren/i.test(String(u.parte))));
  function scan(eng) {
    const novo = [], vistos = new Set(lista.map((r) => r.no));
    eng._group.children.forEach((top) => { if (!top.visible) return; top.traverse((n) => { if (n === top || n.isMesh || !n.children || !n.children.length || n.userData.fantasma365) return; if (!ehGiro(n.userData)) return; novo.push(n); }); });
    const mant = lista.filter((r) => novo.indexOf(r.no) >= 0 && r.no.parent);
    lista.filter((r) => mant.indexOf(r) < 0).forEach(limpar);
    novo.forEach((n) => { if (!vistos.has(n)) mant.push({ no: n, r0: n.rotation.clone(), fant: null, disco: null, eixo: null }); });
    lista = mant; est.partes = lista.length;
  }
  function limpar(r) { (r.fant || []).forEach((f) => { if (f.parent) f.parent.remove(f); }); r.fant = null; if (r.disco && r.disco.parent) r.disco.parent.remove(r.disco); r.disco = null; }
  const _mats = new Map();
  function matFantasma(m, op) { const k = m.uuid + '|' + op; let f = _mats.get(k); if (!f) { f = m.clone(); f.transparent = true; f.opacity = op; f.depthWrite = false; f.userData = { fantasma365: true, asFantasma: true }; _mats.set(k, f); } return f; }
  function criarFantasmas(r) {
    const no = r.no; r.fant = [];
    for (let i = 1; i <= N; i++) {
      const f = no.clone(true), op = [0.42, 0.28, 0.16][i - 1];
      f.traverse((x) => { x.userData = { fantasma365: true, semAssar: true, semColisao: true }; x.raycast = () => {}; if (x.isMesh) { x.material = Array.isArray(x.material) ? x.material.map((m) => matFantasma(m, op)) : matFantasma(x.material, op); x.castShadow = false; x.receiveShadow = false; } });
      f.visible = false; no.parent.add(f); r.fant.push(f);
    }
  }
  function criarDisco(r, T) {
    const no = r.no; let raio = 0; const b = new T.Box3().setFromObject(no); const t = new T.Vector3(); b.getSize(t); raio = Math.max(t.x, t.y, t.z) / 2; if (!(raio > 0.002)) return;
    const s = no.parent ? new T.Vector3().setFromMatrixScale(no.parent.matrixWorld) : new T.Vector3(1, 1, 1); raio /= Math.max(1e-6, (s.x + s.y + s.z) / 3);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; g.strokeStyle = 'rgba(200,205,210,' + (0.15 + 0.25 * Math.abs(Math.sin(a * 2))) + ')'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); }
    const rg = g.createRadialGradient(64, 64, 4, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,0.15)'); rg.addColorStop(0.85, 'rgba(255,255,255,0.05)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv), m = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide });
    const d = new T.Mesh(new T.CircleGeometry(raio, 40), m); d.userData = { fantasma365: true, semAssar: true, semColisao: true }; d.raycast = () => {};
    no.add(d); r.disco = d; r.discoEixo = null;
  }
  const ang = (a) => { a = a % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return a; };
  function quadro() {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group || !V._container || !V._container.isConnected) { if (lista.length) { lista.forEach(limpar); lista = []; } return; }
    const agora = performance.now(), dtR = Math.max(4, agora - ultT); ultT = agora;
    if (agora - tScan > 1000) { tScan = agora; try { scan(E); } catch (e) { /* ignora */ } }
    if (!ligado()) { lista.forEach((r) => { (r.fant || []).forEach((f) => { f.visible = false; }); if (r.disco) r.disco.visible = false; }); return; }
    let at = 0; const T = E.THREE || window.THREE;
    lista.forEach((r) => {
      const no = r.no, rr = no.rotation, d = [ang(rr.x - r.r0.x), ang(rr.y - r.r0.y), ang(rr.z - r.r0.z)]; r.r0.copy(rr);
      const k = Math.abs(d[0]) >= Math.abs(d[1]) && Math.abs(d[0]) >= Math.abs(d[2]) ? 0 : Math.abs(d[1]) >= Math.abs(d[2]) ? 1 : 2, da = d[k], v = Math.abs(da);
      /* [375ª F] a medida era o giro POR QUADRO: com 5 quadros/s uma manivela, um volante ou uma alavanca lenta passava do limite e ganhava 3 cópias.
         Agora é a velocidade de verdade (rad/s), convertida para o arco de 1/60 s — a mesma régua em qualquer PC. */
      const v60 = v / dtR * 16.67;
      r.v = (r.v || 0) * 0.6 + v60 * 0.4;   /* suaviza (a velocidade não pisca entre quadros) */
      const on = r.v > LIM && no.visible;
      if (!on) { if (r.fant) r.fant.forEach((f) => { f.visible = false; }); if (r.disco) r.disco.visible = false; return; }
      at++; if (!r.fant && no.parent) criarFantasmas(r);
      const eixo = ['x', 'y', 'z'][k], forca = Math.min(1, (r.v - LIM) / 0.8);
      (r.fant || []).forEach((f, i) => { f.visible = true; f.position.copy(no.position); f.scale.copy(no.scale); f.quaternion.copy(no.quaternion); f.rotation[eixo] = rr[eixo] - (i + 1) / (N + 1) * (Math.sign(da) * Math.min(r.v, 2.4)); f.traverse((x) => { if (x.isMesh && x.material && !Array.isArray(x.material)) x.material.opacity = [0.42, 0.28, 0.16][i] * forca; }); });
      if (r.v > LIM_DISCO && T) { if (!r.disco) criarDisco(r, T); if (r.disco) { r.disco.visible = true; if (r.discoEixo !== eixo) { r.disco.rotation.set(0, 0, 0); if (eixo === 'x') r.disco.rotation.y = Math.PI / 2; else if (eixo === 'y') r.disco.rotation.x = -Math.PI / 2; r.discoEixo = eixo; } r.disco.material.opacity = 0.35 * Math.min(1, (r.v - LIM_DISCO) / 1.0); } }
      else if (r.disco) r.disco.visible = false;
    });
    est.ativas = at;
  }
  function instalar() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; E.porQuadro.push(() => { try { quadro(); } catch (e) { /* ignora */ } }); return true; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); }
  /* caixa nas Configurações 3D (seção ⚡ Mapas com milhares de objetos › Ver em 3D), quando a janela abrir */
  setInterval(() => {
    const sec = document.getElementById('mc-sec-milhares340'); if (!sec || sec.querySelector('.df365')) return;
    const h5 = sec.querySelector('h5'), d = document.createElement('label'); d.className = 'radio-opt df365'; d.title = 'Peças que giram rápido (serra circular, volantes, motores, minimotores, hélices, discos) ganham um rastro: 3 cópias transparentes nos ângulos do quadro e, muito rápido, um disco translúcido — como uma foto com obturador aberto. Custa poucas chamadas de desenho e só enquanto a peça gira rápido.';
    d.innerHTML = '<input type="checkbox"' + (ligado() ? ' checked' : '') + '> 🌀 Desfoque de movimento nas peças que giram rápido';
    d.querySelector('input').addEventListener('change', (e) => { try { localStorage.setItem('desfoque365', e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } });
    if (h5 && h5.nextSibling) sec.insertBefore(d, h5.nextSibling); else sec.appendChild(d);
  }, 1200);
  window.Desfoque365 = { est, ligado, get lista() { return lista; } };
})();
