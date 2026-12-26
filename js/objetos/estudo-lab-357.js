/* js/objetos/estudo-lab-357.js — [357ª, lote C] JANELA DO MODO ESTUDO DOS OBJETOS DE ENSINO DE FÍSICA (window.EstudoLab357)
 *
 * Pedido (verbatim): "Sobre os objetos de ensino de física, faça o modo estudo deles, no estilo do feito para o monitor de tubo."
 * O que faz: a mesma organização do modo estudo da TV/monitor de tubo (js/objetos/crt-sistemas-tv.js): janela grande com abas no alto, uma linha
 * de controles (velocidade de 1/1000× a 2×, pausa e os controles da aba), o palco animado à esquerda (canvas) e a explicação à direita, e o
 * "▶ Roteiro guiado" (passo a passo, com voz opcional). Cada objeto descreve o seu estudo:
 *   EstudoLab357.abrir({ titulo, icone, st: {…estado inicial…}, abas: [{ k, rot, ctl: [{ k, rot, tipo: 'range'|'select'|'check'|'botao', min, max,
 *     step, ops: [[valor, rótulo]], tit, acao(st) }], texto(st) → html, desenhar(g, W, H, st, dt) }], roteiro: [{ aba, txt, st: {…} }] }, { aba })
 *   EstudoLab357.registrar(tipo, rótulo, abrirFn) — botão "🔬 Modo estudo" na 📖 Documentação do tipo (window.ObjDocsEstudos).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let J = null;
  function css() {
    if (document.getElementById('estudo-lab-357')) return; const s = document.createElement('style'); s.id = 'estudo-lab-357';
    s.textContent = '.eL357{position:fixed;inset:12px;z-index:200000;background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;font:13px system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}'
      + '.eL357 header{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid #1e293b}.eL357 .abas{display:flex;flex-wrap:wrap;gap:4px}'
      + '.eL357 .abas button,.eL357 .bt{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:7px;padding:4px 9px;cursor:pointer;font:12.5px system-ui,sans-serif}.eL357 .abas button.on{background:#0369a1;border-color:#38bdf8}'
      + '.eL357 .ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:6px 10px;border-bottom:1px solid #1e293b;font-size:12px}.eL357 .ctl label{display:flex;gap:4px;align-items:center}.eL357 .ctl input[type=range]{width:110px}'
      + '.eL357 main{flex:1;display:flex;min-height:0}.eL357 .palco{flex:1.25;position:relative;min-width:0;background:#020617}.eL357 .palco canvas{position:absolute;inset:0;width:100%;height:100%}'
      + '.eL357 .txt{flex:1;overflow:auto;padding:10px 14px;line-height:1.55;border-left:1px solid #1e293b}.eL357 .txt h4{margin:10px 0 4px;color:#7dd3fc}.eL357 .txt b{color:#fde68a}.eL357 .txt p{margin:6px 0}'
      + '.eL357 .rot[hidden]{display:none}.eL357 .rot{display:flex;gap:8px;align-items:center;padding:6px 10px;border-top:1px solid #1e293b;background:#0f172a}.eL357 .rot .passo{flex:1}'
      + '@media (max-width:760px){.eL357{inset:0;border-radius:0}.eL357 main{flex-direction:column}.eL357 .palco{min-height:46vh}.eL357 .txt{border-left:0;border-top:1px solid #1e293b}}';
    document.head.appendChild(s);
  }
  function fechar() { if (!J) return; J.vivo = false; Roteiro375.cancelar(J); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } document.removeEventListener('keydown', J.tecla, true); J.el.remove(); J = null; }
  function abrir(def, opc) {
    fechar(); css(); opc = opc || {};
    const st = Object.assign({ vel: 1, pausa: false, t: 0, voz: false }, def.st || {}), el = document.createElement('div'); el.className = 'eL357';
    el.innerHTML = '<header><b>🔬 Modo estudo — ' + esc(def.icone || '') + ' ' + esc(def.titulo) + '</b><div class="abas">' + def.abas.map((a) => '<button data-aba="' + a.k + '">' + esc(a.rot) + '</button>').join('') + '</div><span style="flex:1"></span>'
      + (def.roteiro && def.roteiro.length ? '<button class="bt" data-a="roteiro" title="Passo a passo explicado">▶ Roteiro guiado</button><label style="font-size:12px"><input type="checkbox" data-a="voz"> 🔊 voz</label>' : '')
      + '<button class="bt" data-a="fechar" title="Fechar (Esc)">✕</button></header>'
      + '<div class="ctl"><label title="1× = tempo real; menos = câmera lenta">Velocidade <input type="range" data-g="vel" min="-3" max="0.3" step="0.05" value="0"> <span data-v="vel">1×</span></label><button class="bt" data-a="pausa">⏸</button><span data-ctl2 style="display:contents"></span></div>'
      + '<main><div class="palco"><canvas></canvas></div><div class="txt"></div></main><div class="rot" hidden><button class="bt" data-a="ant">◀</button><span class="passo"></span><button class="bt" data-a="prox">▶</button></div>';
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), txt = el.querySelector('.txt'), ctl2 = el.querySelector('[data-ctl2]');
    const S = { el, st, def, vivo: true, aba: null };
    const vel = el.querySelector('[data-g="vel"]'), mostrarVel = () => { st.vel = Math.pow(10, +vel.value); const v = st.vel; el.querySelector('[data-v="vel"]').textContent = v >= 0.995 ? (Math.round(v * 10) / 10).toString().replace('.', ',') + '×' : '1/' + Math.round(1 / v) + '×'; };
    vel.oninput = mostrarVel; mostrarVel();
    const textar = () => { const a = S.aba; txt.innerHTML = typeof a.texto === 'function' ? a.texto(st) : (a.texto || ''); };
    function controles(a) {
      ctl2.innerHTML = '';
      (a.ctl || []).forEach((c) => {
        const l = document.createElement('label'); if (c.tit) l.title = c.tit;
        if (c.tipo === 'botao') { const b = document.createElement('button'); b.className = 'bt'; b.textContent = c.rot; b.onclick = () => { c.acao(st); textar(); if (c.k !== false) controles(S.aba); }; /* [366ª] re-desenha os controles (o select acompanha o botão) */ ctl2.appendChild(b); return; }
        if (c.tipo === 'select') { l.innerHTML = esc(c.rot) + ' <select>' + c.ops.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(st[c.k]) === String(v) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>'; l.querySelector('select').onchange = (e) => { const v = e.target.value; st[c.k] = isNaN(+v) || v === '' ? v : +v; if (c.acao) c.acao(st); textar(); }; }
        else if (c.tipo === 'check') { l.innerHTML = '<input type="checkbox"' + (st[c.k] ? ' checked' : '') + '> ' + esc(c.rot); l.querySelector('input').onchange = (e) => { st[c.k] = e.target.checked; if (c.acao) c.acao(st); textar(); }; }
        else { l.innerHTML = esc(c.rot) + ' <input type="range" min="' + c.min + '" max="' + c.max + '" step="' + (c.step || 0.01) + '" value="' + st[c.k] + '"> <span></span>'; const i = l.querySelector('input'), sp = l.querySelector('span'), mo = () => { sp.textContent = c.fmt ? c.fmt(st[c.k], st) : String(Math.round(st[c.k] * 100) / 100).replace('.', ','); }; mo(); i.oninput = () => { st[c.k] = +i.value; mo(); if (c.acao) c.acao(st); if (c.texto) textar(); }; i.onchange = () => textar(); }
        ctl2.appendChild(l);
      });
    }
    /* [375ª H] a aba volta como ficou: os valores já ficam em st; o clique na aba aberta não refaz nada, a rolagem do texto é lembrada e
       entrar(st, volta) diz à aba se é a 1ª vez (só nela os experimentos são iniciados) */
    const rolT = {}, jaFoi = {};
    const aba = (k) => { const a = def.abas.find((x) => x.k === k) || def.abas[0]; if (S.aba) rolT[S.aba.k] = txt.scrollTop; S.aba = a; el.querySelectorAll('.abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === a.k)); controles(a); textar(); txt.scrollTop = rolT[a.k] || 0; const volta = !!jaFoi[a.k]; jaFoi[a.k] = true; if (a.entrar) a.entrar(st, volta); };
    el.querySelectorAll('.abas button').forEach((b) => { b.onclick = () => { if (S.aba && S.aba.k === b.dataset.aba) return; aba(b.dataset.aba); }; });
    const falar = (t) => { if (!st.voz) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/<[^>]+>/g, '')); u.lang = 'pt-BR'; u.rate = 1.02; speechSynthesis.speak(u); } catch (e) { /* ignora */ } };
    const passo = (i) => { const R = def.roteiro || []; if (i < 0 || i >= R.length) { S.rot = -1; el.querySelector('.rot').hidden = true; Roteiro375.cancelar(S); return; } S.rot = i; const p = R[i]; if (p.st) Object.assign(st, p.st); if (p.aba) aba(p.aba); el.querySelector('.rot').hidden = false; el.querySelector('.passo').innerHTML = '<b>' + (i + 1) + '/' + R.length + '</b> ' + p.txt; falar(p.txt);
      /* [375ª I] "Roteiro guiado … deve ser possível pausá-lo": aqui os passos só andavam com ▶; agora seguem sozinhos (tempo de ler ou ouvir), como nos outros estudos, com pausa */
      Roteiro375.agendar(S, () => { if (J === S && S.rot === i) passo(i + 1); }, Math.max(10000, String(p.txt).replace(/<[^>]+>/g, '').length * 80)); };
    Roteiro375.ligar(S, { topo: el.querySelector('[data-a="roteiro"]'), barra: el.querySelector('.rot'), comecar: () => passo(0), encerrar: () => passo(-1) });
    el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'fechar') fechar(); else if (k === 'pausa') { st.pausa = !st.pausa; a.textContent = st.pausa ? '▶' : '⏸'; } else if (k === 'roteiro') passo(0); else if (k === 'prox') passo((S.rot || 0) + 1); else if (k === 'ant') passo(Math.max(0, (S.rot || 0) - 1)); });
    const vz = el.querySelector('[data-a="voz"]'); if (vz) vz.onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    S.tecla = (e) => { if (e.key === 'Escape' && J === S) { e.stopPropagation(); fechar(); } }; document.addEventListener('keydown', S.tecla, true);
    J = S; aba(opc.aba || def.abas[0].k); if (opc.roteiro) passo(0);
    let ult = performance.now();
    const quadro = () => {
      if (!S.vivo) return; const agora = performance.now(), dtR = Math.min(0.1, (agora - ult) / 1000); ult = agora;
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(50, Math.round(r.width)), H = Math.max(50, Math.round(r.height));
      if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); const dt = st.pausa ? 0 : dtR * st.vel; st.t += dt;
      try { g.fillStyle = '#020617'; g.fillRect(0, 0, W, H); S.aba.desenhar(g, W, H, st, dt); } catch (e) { g.fillStyle = '#f87171'; g.fillText('erro: ' + e.message, 10, 20); }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
    return S;
  }
  /* ── ajudas de desenho comuns ── */
  const D = {
    grade(g, x, y, w, h, nx, ny, cor) { g.strokeStyle = cor || 'rgba(148,163,184,.25)'; g.lineWidth = 1; for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(x + w * i / nx, y); g.lineTo(x + w * i / nx, y + h); g.stroke(); } for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(x, y + h * j / ny); g.lineTo(x + w, y + h * j / ny); g.stroke(); } },
    curva(g, x, y, w, h, f, cor, lw, n) { n = n || Math.max(100, Math.round(w)); g.strokeStyle = cor; g.lineWidth = lw || 2; g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, v = f(u); const py = y + h / 2 - v * h / 2; if (i) g.lineTo(x + u * w, py); else g.moveTo(x + u * w, py); } g.stroke(); },
    seta(g, x0, y0, x1, y1, cor, lw) { g.strokeStyle = g.fillStyle = cor; g.lineWidth = lw || 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0), s = 7 + (lw || 2); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - s * Math.cos(a - 0.4), y1 - s * Math.sin(a - 0.4)); g.lineTo(x1 - s * Math.cos(a + 0.4), y1 - s * Math.sin(a + 0.4)); g.fill(); },
    texto(g, t, x, y, cor, tam, al) { g.fillStyle = cor || '#e2e8f0'; g.font = (tam || 13) + 'px system-ui,sans-serif'; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); },
    caixa(g, x, y, w, h, cor, borda, rot, tc) { g.fillStyle = cor; g.fillRect(x, y, w, h); if (borda) { g.strokeStyle = borda; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); } if (rot) D.texto(g, rot, x + w / 2, y + h / 2, tc || '#0f172a', 12, 'center'); },
    pontos(g, pts, cor, r) { g.fillStyle = cor; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, r || 3, 0, 7); g.fill(); }); },
    fmtSI(v, u, c) { const a = Math.abs(v); const P = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']]; for (const [k, p] of P) if (a >= k * 0.9995 || k === 1e-9) return (Math.round(v / k * Math.pow(10, c == null ? 2 : c)) / Math.pow(10, c == null ? 2 : c)).toString().replace('.', ',') + ' ' + p + u; return v + ' ' + u; },
  };
  function registrar(tipo, rotulo, fn) {
    const r = () => { window.ObjDocsEstudos = window.ObjDocsEstudos || {}; const L = window.ObjDocsEstudos[tipo] = window.ObjDocsEstudos[tipo] || []; if (!L.some((x) => x && x.rotulo === rotulo)) L.push({ id: tipo + '357', rotulo, abrir: fn }); };
    r(); window.addEventListener('load', r);
  }
  window.EstudoLab357 = { abrir, fechar, registrar, D, aberto: () => J };
})();
