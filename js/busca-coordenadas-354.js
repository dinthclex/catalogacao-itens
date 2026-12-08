/* js/busca-coordenadas-354.js — [354ª] lote H: BUSCA DE COORDENADAS tolerante, absoluta ou relativa (window.BuscaCoord354).
 *
 * Pedido: "Prompt para melhorar a busca de coordenadas: 'prompt-IA busca coordenadas (adaptado).txt'" — no prompt: parser robusto (parênteses
 * soltos, espaços/tabulação/vírgula/ponto e vírgula, unidades km/m/cm/mm, negativos e decimais, 2D (X, Z — a altura fica) e 3D (X, Y, Z),
 * sintaxe relativa com @ e com x / y+8 / +0), alternador [ Absoluto | Relativo ] no modal (o relativo também é detectado sozinho), card com o
 * destino já calculado ("Deslocamento (+0, +8, +0) → Ir para (10.2, 40.9, -29.1)") e o voo suave de sempre.
 *
 * Como fica no app:
 *  • Ver em 3D (🔍 Buscar): 2 valores = X e Z (planta; a altura fica a da câmera), 3 valores = X, Y (altura), Z. Relativo = a partir da posição
 *    da câmera (View3D._camera). "Ir" usa o voo em arco de sempre (flyCameraToArc, que já anima com Tween).
 *  • Mapa 2D (🔍): 2 valores = X e Z da planta (o eixo vertical da planta é o Z do 3D); com 3 valores, o do meio (altura) é ignorado.
 *    Relativo = a partir do centro da vista. "Ir" usa flyViewTo.
 *  • Vírgula decimal: "3,5" sozinho continua sendo X = 3 e Z = 5 (como antes); para decimais use ponto (3.5) — ou ponto e vírgula entre os
 *    eixos ("3,5; 2,25" = X 3,5 e Z 2,25: com ";" separando, a vírgula vira decimal).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const UN = { km: 1000, m: 1, cm: 0.01, mm: 0.001 };
  /**
   * parse(texto) → null | { dims: 2|3, rel: bool (algum eixo relativo), eixos: [{ v (m), rel: bool, base?: 'x'|'y'|'z' }], arroba: bool }
   * Casos: "(0, 0, 0" · "0,0,0)" · "0 0 0" · "0,   0,  0" · "10; 20; 30" · "8m -5.5m" · "100cm, 550cm" · "1.2km 30 0" · "@0, 8, 0" · "@ 0 8" ·
   *        "x, y+8, z" · "+0, +8, +0" · "x-2 z+3" · "-3.25, 4" · "3,5" (X=3, Z=5) · "3,5; 2,25" (vírgula decimal com ;).
   */
  function parse(texto) {
    let s = String(texto == null ? '' : texto).trim(); if (!s) return null;
    let arroba = false; if (s[0] === '@') { arroba = true; s = s.slice(1); }
    s = s.replace(/[()[\]{}]/g, ' ').trim();                               /* parênteses/colchetes em qualquer posição (abertos, fechados, soltos) */
    if (!s) return null;
    let partes;
    if (/;/.test(s)) partes = s.split(/\s*;\s*/).map((p) => p.trim().replace(/(\d),(\d)/g, '$1.$2'));   /* ";" separa os eixos → a vírgula é decimal */
    else partes = s.split(/[\s,]+/);
    partes = partes.map((p) => p.trim()).filter(Boolean);
    /* junta sinal solto ao número seguinte ("+ 8" → "+8"; "y + 8" → "y+8") */
    const j = []; for (let i = 0; i < partes.length; i++) { const p = partes[i]; if ((p === '+' || p === '-') && i + 1 < partes.length) { if (j.length && /^[xyz]$/i.test(j[j.length - 1])) j[j.length - 1] += p + partes[++i]; else j.push(p + partes[++i]); } else j.push(p); }
    if (j.length < 2 || j.length > 3) return null;
    const num = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(km|cm|mm|m)?$/i;
    const eixos = [];
    for (const t of j) {
      let m = /^([xyz])\s*(?:([+-])\s*((?:\d+(?:\.\d+)?|\.\d+))\s*(km|cm|mm|m)?)?$/i.exec(t);   /* x · y+8 · z-2.5m */
      if (m) { const d = m[2] ? (m[2] === '-' ? -1 : 1) * parseFloat(m[3]) * (UN[(m[4] || 'm').toLowerCase()]) : 0; eixos.push({ v: d, rel: true, base: m[1].toLowerCase() }); continue; }
      m = num.exec(t); if (!m) return null;
      const v = parseFloat(m[1]) * UN[(m[2] || 'm').toLowerCase()]; if (!Number.isFinite(v)) return null;
      eixos.push({ v, rel: arroba || /^\+/.test(m[1]) });
    }
    /* com algum eixo escrito "+n", os "-n" da mesma busca também são deslocamento ("+2 -3" = 2 para um lado e 3 para o outro);
       sem nenhum "+", "-3.25, 4" continua absoluto */
    if (j.some((t) => /^\+/.test(t))) eixos.forEach((e, i) => { if (/^-/.test(j[i])) e.rel = true; });
    const rel = eixos.some((e) => e.rel);
    if (arroba) eixos.forEach((e) => { e.rel = true; });
    return { dims: eixos.length, rel, eixos, arroba };
  }
  /** destino a partir de `base` {x, y, z} (câmera) — modo: 'abs' | 'rel' (o relativo explícito na digitação vale em qualquer modo) */
  function destino(P, base, modo) {
    if (!P) return null; const rel = modo === 'rel' || P.rel, ax = P.dims === 3 ? ['x', 'y', 'z'] : ['x', 'z'], out = { x: base.x, y: base.y, z: base.z }, delta = {};
    ax.forEach((k, i) => { const e = P.eixos[i], usarRel = modo === 'rel' || e.rel; out[k] = usarRel ? base[e.base || k] + e.v : e.v; delta[k] = usarRel ? e.v : null; });
    return { rel, ax, alvo: out, delta };
  }
  const f = (v) => (Math.round(v * 100) / 100).toString();
  const sinal = (v) => (v >= 0 ? '+' : '') + f(v);
  /* ───────── modais de busca (3D e 2D) ───────── */
  let modo = 'abs'; try { modo = localStorage.getItem('busca354.modo') === 'rel' ? 'rel' : 'abs'; } catch (e) { /* ignora */ }
  function ligar(modal, tipo) {
    if (modal._b354) return; modal._b354 = true;
    const input = modal.querySelector(tipo === '3d' ? '#v3s-input' : '#m2s-input'), res = modal.querySelector(tipo === '3d' ? '#v3s-results' : '#m2s-results'); if (!input || !res) return;
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px;align-items:center;margin:6px 0;font-size:12px';
    bar.innerHTML = '<span style="opacity:.8">Coordenadas:</span><div class="b354-seg" style="display:inline-flex;border:1px solid var(--border,#3a4250);border-radius:999px;overflow:hidden"><button type="button" data-m="abs" style="padding:3px 10px;border:0;cursor:pointer">Absoluto</button><button type="button" data-m="rel" style="padding:3px 10px;border:0;cursor:pointer">Relativo</button></div><span style="opacity:.65" title="Exemplos: 10, 2 · (3.5, 1.6, -8) · 120cm 80cm · @0, 8, 0 · x, y+8, z · +2 -3">ⓘ @ / x+… = relativo</span>';
    input.parentNode.insertBefore(bar, input.nextSibling);
    const pinta = () => bar.querySelectorAll('[data-m]').forEach((b) => { const on = b.dataset.m === modo; b.style.background = on ? 'var(--accent,#2563eb)' : 'transparent'; b.style.color = on ? '#fff' : 'inherit'; });
    pinta();
    const base = () => {
      if (tipo === '3d') { const c = (window.View3D && View3D._camera) || { x: 0, y: 1.6, z: 0 }; return { x: +c.x || 0, y: +c.y || 0, z: +c.z || 0 }; }
      const v = window.MapView && MapView._renderer && MapView._renderer.view; return { x: v ? v.cx : 0, y: 0, z: v ? v.cy : 0 };
    };
    const card = () => {
      res.querySelectorAll('.b354-card').forEach((x) => x.remove());
      const P = parse(input.value); if (!P) return;
      res.querySelectorAll(':scope > div').forEach((row) => { const t = row.textContent || ''; if (/^📐 Coordenada/.test(t.trim())) row.remove(); });   /* o card antigo (só "x,y") sai */
      const D = destino(P, base(), modo); if (!D) return;
      const a = D.alvo, alvoTxt = tipo === '3d' ? '(' + f(a.x) + ', ' + f(a.y) + ', ' + f(a.z) + ')' : '(' + f(a.x) + ', ' + f(a.z) + ')';
      const rot = D.rel ? '🧭 Deslocamento (' + D.ax.map((k) => (D.delta[k] == null ? '=' + f(a[k]) : sinal(D.delta[k]))).join(', ') + ') → Ir para ' + alvoTxt : '📐 Coordenada absoluta ' + alvoTxt;
      const sub = (D.rel ? 'A partir de ' + (tipo === '3d' ? 'onde a câmera está' : 'o centro da vista') + (P.rel && modo === 'abs' ? ' (relativo detectado pela digitação)' : '') : (P.dims === 2 ? (tipo === '3d' ? 'X e Z (a altura fica a de agora)' : 'X e Z da planta') : (tipo === '3d' ? 'X, Y (altura) e Z' : 'X e Z (a altura não vale no 2D)'))) + ' · Enter vai direto';
      const row = document.createElement('div'); row.className = 'b354-card';
      row.style.cssText = 'display:flex;align-items:center;gap:8px;border:1px solid var(--accent,#2563eb);border-radius:8px;padding:6px 8px';
      row.innerHTML = '<div style="flex:1"><div class="b354-t" style="font-weight:600;font-size:13px"></div><div class="b354-s" style="font-size:11px;color:var(--text-dim)"></div></div><button class="btn sm b354-ir">Ir ✈️</button>';
      row.querySelector('.b354-t').textContent = rot; row.querySelector('.b354-s').textContent = sub;
      row.querySelector('.b354-ir').onclick = () => ir(a);
      res.insertBefore(row, res.firstChild);
    };
    const ir = (a) => {
      modal.remove();
      if (tipo === '3d') { const V = window.View3D; if (V && V.flyCameraToArc) V.flyCameraToArc(a.x, a.z, a.y, { suave340: true }); }
      else { const M = window.MapView; if (M && M.flyViewTo) M.flyViewTo(a.x, a.z, { zoomPct: 150 }); }
    };
    bar.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { modo = b.dataset.m; try { localStorage.setItem('busca354.modo', modo); } catch (e) { /* ignora */ } pinta(); card(); input.focus(); }));
    let tm = 0; input.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(card, 230); });   /* depois da busca de sempre (debounce de 150 ms) */
    input.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const P = parse(input.value); if (!P) return; const D = destino(P, base(), modo); if (D) { e.preventDefault(); e.stopPropagation(); ir(D.alvo); } }, true);
    if (input.value) setTimeout(card, 250);
  }
  const obs = new MutationObserver(() => {
    const raiz = (el) => { let m = el; while (m && m.parentNode && m.parentNode !== document.body) m = m.parentNode; return m; };   /* o modal é posto direto no body */
    const i3 = document.getElementById('v3s-input'); if (i3) ligar(raiz(i3), '3d');
    const i2 = document.getElementById('m2s-input'); if (i2) ligar(raiz(i2), '2d');
  });
  const iniciar = () => obs.observe(document.body, { childList: true, subtree: false });
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  window.BuscaCoord354 = { parse, destino };
})();
