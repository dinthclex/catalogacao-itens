/* js/os-simulators/os-361.js — [361ª, lote I] SISTEMAS SIMULADOS: TERMINAL COM SELEÇÃO/COPIAR/COLAR NO BOTÃO DIREITO E MENU DO SISTEMA (Vitral OS),
 * MÍDIA COM MÚSICAS DE VERDADE (arquivos locais em js/os-simulators/musicas/, tocadas por um sintetizador WebAudio) (window.Terminal361,
 * window.Musica361).
 *
 * Pedido (verbatim): "No ícone 'Terminal', deve ser possível selecionar, copiar e colar usando o botão direito do mouse, como é de verdade. Ao
 * clicar no canto superior esquerdo da janela de prompt, deve aparecer um menu com as opções: 'Restaurar', 'Mover', 'Tamanho', 'Minimizar',
 * 'Maximizar', linha horizontal, 'Fechar' (em negrito), 'Editar', 'Padrões' e 'Propriedades' (algumas opções tem um ícone antes). Na opção
 * 'Editar', deve abrir um submenu com as opções: 'Marcar', 'Copiar', 'Colar', 'Selecionar Tudo', 'Rolar' e 'Localizar' (com atalhos)." —
 * "Nos 3 sistemas (Vitral OS, Raiz OS Pomar OS), no ícone Mídia, deve ter músicas de verdade. Faça alguns ritmos para deixar como arquivos locais."
 *
 * TERMINAL (os 3 sistemas): arrastar seleciona o texto; BOTÃO DIREITO com seleção = copia (e desfaz a seleção), sem seleção = cola na linha de
 * comando — como no console clássico. No Vitral OS, o ícone no canto superior esquerdo abre o MENU DO SISTEMA: Restaurar, Mover (setas,
 * Enter/Esc), Tamanho (setas), Minimizar, Maximizar, ——, **Fechar** (Alt+F4), Editar ▸ (Marcar, Copiar Enter, Colar, Selecionar Tudo, Rolar,
 * Localizar… Ctrl+F), Padrões e Propriedades (fonte, cores, cursor — Padrões vale para os próximos terminais; Propriedades só para este).
 * MÍDIA (os 3 sistemas): lista de 6 músicas (bossa nova, samba, rock, eletrônica, baião, valsa — composições do app, artistas fictícios), cada
 * uma um arquivo .js local com o arranjo (bateria, baixo, acordes, melodia), tocada em tempo real por instrumentos sintetizados; ▶/⏸/⏹,
 * anterior/próxima, repetir, volume, progresso e visualizador. Continua valendo a regra do app: só toca com as caixas de som ligadas no PC.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* ─────────── área de transferência (com fallback interno: file:/// e navegadores sem permissão) ─────────── */
  const CLIP = { txt: '' };
  async function copiar(t) { CLIP.txt = String(t || ''); try { await navigator.clipboard.writeText(CLIP.txt); } catch (e) { try { const ta = document.createElement('textarea'); ta.value = CLIP.txt; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } catch (e2) { /* ignora */ } } }
  async function colar() { try { const t = await navigator.clipboard.readText(); if (t) return t; } catch (e) { /* ignora */ } return CLIP.txt; }
  const PADROES = { fonte: 14, fundo: '#0c0c0c', texto: '#cccccc', cursor: 'sublinhado' };
  const TEMAS = [['Clássico', '#0c0c0c', '#cccccc'], ['Verde', '#001a00', '#33ff66'], ['Âmbar', '#1a0f00', '#ffb000'], ['Azul', '#012456', '#eeedf0'], ['Claro', '#f2f2f2', '#1f1f1f']];

  /** Chamado pelo terminal de os-comum.js: { j, t, inp, SR, win, fechar, escrever, raiz } */
  function ligar(o) {
    const { j, t, inp, SR, win } = o, sel = () => (SR.getSelection ? SR.getSelection() : window.getSelection()), txtSel = () => { try { return String(sel() || ''); } catch (e) { return ''; } };
    const pref = Object.assign({}, PADROES); const aplicar = () => { t.style.fontSize = pref.fonte + 'px'; t.style.background = pref.fundo; t.style.color = pref.texto; inp.style.color = pref.texto; inp.style.caretColor = pref.texto; inp.style.fontSize = pref.fonte + 'px'; }; aplicar();
    let modo = null; const aviso = (m) => { let s = j.el.querySelector('.t361-st'); if (!s) { s = document.createElement('div'); s.className = 't361-st'; s.style.cssText = 'position:absolute;right:8px;bottom:6px;font:11px sans-serif;background:rgba(0,0,0,.7);color:#fff;padding:2px 6px;border-radius:4px;pointer-events:none;z-index:5'; j.el.appendChild(s); } s.textContent = m; s.style.display = m ? '' : 'none'; };
    /* seleção: não roubar o foco enquanto o mouse seleciona */
    t.addEventListener('mouseup', () => { setTimeout(() => { if (!txtSel() && !modo) inp.focus(); }, 0); });
    const colarNaLinha = async () => { const x = (await colar()).replace(/\r?\n/g, ' '); const a = inp.selectionStart || inp.value.length; inp.value = inp.value.slice(0, a) + x + inp.value.slice(inp.selectionEnd || a); inp.focus(); inp.selectionStart = inp.selectionEnd = a + x.length; };
    const copiarSel = async () => { const x = txtSel(); if (!x) return false; await copiar(x); try { sel().removeAllRanges(); } catch (e) { /* ignora */ } aviso('Copiado'); setTimeout(() => aviso(''), 900); inp.focus(); return true; };
    t.addEventListener('contextmenu', async (e) => { e.preventDefault(); e.stopPropagation(); if (!(await copiarSel())) await colarNaLinha(); });
    /* teclas: modos do menu e atalhos */
    inp.addEventListener('keydown', async (e) => {
      if (modo) { const L = parseFloat(j.el.style.left) || 0, T = parseFloat(j.el.style.top) || 0, W = parseFloat(j.el.style.width) || j.el.offsetWidth, H = parseFloat(j.el.style.height) || j.el.offsetHeight, d = 10;
        if (e.key === 'Enter' || e.key === 'Escape') { if (modo === 'marcar' && e.key === 'Enter') await copiarSel(); modo = null; aviso(''); e.preventDefault(); e.stopImmediatePropagation(); return; }
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0; if (!dx && !dy) return;
        if (modo === 'mover') { j.el.style.left = (L + dx) + 'px'; j.el.style.top = (T + dy) + 'px'; } else if (modo === 'tamanho') { j.el.style.width = Math.max(260, W + dx) + 'px'; j.el.style.height = Math.max(140, H + dy) + 'px'; } else if (modo === 'rolar') t.scrollTop += dy * 3;
        e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); e.stopImmediatePropagation(); localizar(); return; }
      if (e.altKey && e.key === 'F4') { e.preventDefault(); o.fechar(); return; }
      if (e.ctrlKey && (e.key === 'v' || e.key === 'V')) { e.preventDefault(); e.stopImmediatePropagation(); colarNaLinha(); return; }
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && txtSel()) { e.preventDefault(); e.stopImmediatePropagation(); copiarSel(); }
    }, true);
    function localizar() {
      let bar = j.el.querySelector('.t361-loc'); if (bar) { bar.querySelector('input').focus(); return; }
      bar = document.createElement('div'); bar.className = 't361-loc'; bar.style.cssText = 'position:absolute;right:10px;top:34px;z-index:6;background:#f3f3f3;color:#111;border:1px solid #999;border-radius:4px;padding:6px;font:12px sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.3)';
      bar.innerHTML = 'Localizar: <input type="text" style="width:150px"> <label><input type="checkbox" class="cs"> Diferenciar maiúsculas</label> <button class="pr">Próxima</button> <button class="fx">✕</button> <span class="n"></span>'; j.el.appendChild(bar);
      const q = bar.querySelector('input[type=text]'); let pos = 0; const achar = () => { const txt = t.textContent, cs = bar.querySelector('.cs').checked, alvo = cs ? q.value : q.value.toLowerCase(), base = cs ? txt : txt.toLowerCase(); if (!alvo) return; let i = base.indexOf(alvo, pos); if (i < 0) i = base.indexOf(alvo); if (i < 0) { bar.querySelector('.n').textContent = 'não encontrado'; return; } pos = i + 1; bar.querySelector('.n').textContent = '';
        let n = 0; const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); let nd; while ((nd = w.nextNode())) { const L = nd.nodeValue.length; if (n + L > i) { const r = document.createRange(); r.setStart(nd, i - n); let fimN = nd, fimO = i - n + alvo.length; if (fimO > L) fimO = L; r.setEnd(fimN, fimO); const s = sel(); s.removeAllRanges(); s.addRange(r); const rc = r.getBoundingClientRect(), tc = t.getBoundingClientRect(); t.scrollTop += rc.top - tc.top - 40; break; } n += L; } };
      bar.querySelector('.pr').onclick = achar; q.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') achar(); if (e.key === 'Escape') { bar.remove(); inp.focus(); } }; bar.querySelector('.fx').onclick = () => { bar.remove(); inp.focus(); }; setTimeout(() => q.focus(), 0);
    }
    function propriedades(global) {
      const old = j.el.querySelector('.t361-prop'); if (old) old.remove(); const d = document.createElement('div'); d.className = 't361-prop';
      d.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;background:#f0f0f0;color:#111;border:1px solid #888;border-radius:6px;padding:10px 12px;font:12px sans-serif;min-width:300px;box-shadow:0 8px 24px rgba(0,0,0,.4)';
      d.innerHTML = '<b>' + (global ? 'Padrões do Terminal' : 'Propriedades de "Terminal"') + '</b><div style="font-size:11px;opacity:.7;margin-bottom:6px">' + (global ? 'Valem para os próximos terminais abertos.' : 'Só para esta janela.') + '</div>'
        + '<label>Tamanho da fonte <input type="number" class="fs" min="10" max="28" value="' + pref.fonte + '" style="width:54px"></label><div style="margin:6px 0">Cores: ' + TEMAS.map((x, i) => '<button data-tm="' + i + '" style="background:' + x[1] + ';color:' + x[2] + ';border:1px solid #777;border-radius:3px;padding:2px 6px;margin:1px">' + x[0] + '</button>').join('') + '</div>'
        + '<label>Cursor <select class="cu"><option value="sublinhado">Sublinhado</option><option value="bloco">Bloco</option><option value="barra">Barra</option></select></label><div style="margin-top:8px;text-align:right"><button class="ok">OK</button> <button class="cc">Cancelar</button></div>';
      j.el.appendChild(d); d.querySelector('.cu').value = pref.cursor; let tema = null;
      d.querySelectorAll('[data-tm]').forEach((b) => { b.onclick = () => { tema = TEMAS[+b.dataset.tm]; d.querySelectorAll('[data-tm]').forEach((x) => { x.style.outline = x === b ? '2px solid #2563eb' : ''; }); }; });
      d.querySelector('.ok').onclick = () => { const p = { fonte: +d.querySelector('.fs').value || 14, cursor: d.querySelector('.cu').value }; if (tema) { p.fundo = tema[1]; p.texto = tema[2]; } Object.assign(pref, p); if (global) Object.assign(PADROES, p); aplicar(); inp.style.caretShape = pref.cursor === 'bloco' ? 'block' : pref.cursor === 'barra' ? 'bar' : 'underscore'; d.remove(); inp.focus(); };
      d.querySelector('.cc').onclick = () => { d.remove(); inp.focus(); }; ['keydown', 'mousedown'].forEach((ev) => d.addEventListener(ev, (e) => e.stopPropagation()));
    }
    if (!win) return;
    /* menu do sistema (canto superior esquerdo) */
    const tt = j.el.querySelector('.tt'); if (!tt) return; const ic = document.createElement('button'); ic.className = 't361-ic'; ic.title = 'Menu do sistema (Alt+Espaço)'; ic.textContent = '▣'; ic.style.cssText = 'border:0;background:transparent;color:inherit;cursor:pointer;font-size:13px;padding:0 4px;margin-right:2px'; tt.parentNode.insertBefore(ic, tt);
    const menu = document.createElement('div'); menu.className = 't361-menu'; menu.style.cssText = 'position:absolute;left:4px;top:28px;z-index:8;background:#f2f2f2;color:#111;border:1px solid #999;box-shadow:2px 3px 10px rgba(0,0,0,.35);font:12px "Segoe UI",sans-serif;min-width:210px;padding:2px 0;display:none';
    const it = (k, rot, at, ic2, neg) => '<div class="it" data-k="' + k + '" style="display:flex;padding:4px 10px 4px 6px;cursor:default;' + (neg ? 'font-weight:700' : '') + '"><span style="width:20px">' + (ic2 || '') + '</span><span style="flex:1">' + rot + '</span><span style="opacity:.7;margin-left:18px">' + (at || '') + '</span></div>';
    menu.innerHTML = it('restaurar', 'Restaurar', '', '🗗') + it('mover', 'Mover') + it('tamanho', 'Tamanho') + it('minimizar', 'Minimizar', '', '🗕') + it('maximizar', 'Maximizar', '', '🗖') + '<hr style="border:0;border-top:1px solid #bbb;margin:2px 0">' + it('fechar', 'Fechar', 'Alt+F4', '✕', true)
      + '<hr style="border:0;border-top:1px solid #bbb;margin:2px 0"><div class="it sub" data-k="editar" style="display:flex;padding:4px 10px 4px 6px;position:relative"><span style="width:20px"></span><span style="flex:1">Editar</span><span>▸</span><div class="t361-sub" style="display:none;position:absolute;left:100%;top:-3px;background:#f2f2f2;border:1px solid #999;box-shadow:2px 3px 10px rgba(0,0,0,.35);min-width:200px;padding:2px 0">'
      + it('marcar', 'Marcar') + it('copiar', 'Copiar', 'Enter') + it('colar', 'Colar', 'Ctrl+V') + it('tudo', 'Selecionar Tudo') + it('rolar', 'Rolar') + it('localizar', 'Localizar...', 'Ctrl+F') + '</div></div>' + it('padroes', 'Padrões') + it('propriedades', 'Propriedades');
    j.el.appendChild(menu); const sub = menu.querySelector('.t361-sub');
    menu.querySelectorAll('.it').forEach((d) => { d.addEventListener('mouseenter', () => { d.style.background = '#cce4f7'; if (d.classList.contains('sub')) sub.style.display = 'block'; else if (!sub.contains(d)) sub.style.display = 'none'; }); d.addEventListener('mouseleave', () => { d.style.background = ''; }); });
    const abrir = (sim) => { menu.style.display = sim ? 'block' : 'none'; sub.style.display = 'none'; };
    ic.addEventListener('mousedown', (e) => e.stopPropagation()); ic.onclick = (e) => { e.stopPropagation(); abrir(menu.style.display === 'none'); };
    ic.addEventListener('dblclick', (e) => { e.stopPropagation(); o.fechar(); });
    inp.addEventListener('keydown', (e) => { if (e.altKey && e.code === 'Space') { e.preventDefault(); abrir(true); } }, true);
    document.addEventListener('mousedown', (e) => { if (!menu.contains(e.composedPath ? e.composedPath()[0] : e.target)) abrir(false); }, true);
    menu.addEventListener('mousedown', (e) => e.stopPropagation());
    menu.addEventListener('click', async (e) => { const d = e.target.closest('.it'); if (!d || d.classList.contains('sub')) return; e.stopPropagation(); const k = d.dataset.k; abrir(false);
      if (k === 'restaurar') { j.el.classList.remove('max'); j.el.classList.remove('min'); }
      else if (k === 'mover' || k === 'tamanho' || k === 'rolar') { modo = k; aviso(k === 'mover' ? 'Mover: use as setas; Enter termina' : k === 'tamanho' ? 'Tamanho: use as setas; Enter termina' : 'Rolar: setas ↑/↓; Esc termina'); inp.focus(); }
      else if (k === 'minimizar') { j.el.classList.add('min'); if (o.barraTarefas) o.barraTarefas(); }
      else if (k === 'maximizar') j.el.classList.add('max');
      else if (k === 'fechar') o.fechar();
      else if (k === 'marcar') { modo = 'marcar'; aviso('Marcar: selecione com o mouse e tecle Enter para copiar'); }
      else if (k === 'copiar') { if (!(await copiarSel())) aviso('Nada selecionado'), setTimeout(() => aviso(''), 900); }
      else if (k === 'colar') colarNaLinha();
      else if (k === 'tudo') { const r = document.createRange(); r.selectNodeContents(t); const s = sel(); s.removeAllRanges(); s.addRange(r); modo = 'marcar'; aviso('Tudo selecionado: Enter copia'); }
      else if (k === 'localizar') localizar();
      else if (k === 'padroes') propriedades(true);
      else if (k === 'propriedades') propriedades(false); });
  }
  window.Terminal361 = { ligar, copiar, colar, PADROES };

  /* ══════════════ SINTETIZADOR DAS MÚSICAS ══════════════ */
  const M = { ctx: null, tocando: null, vol: 0.6, mestre: 1 /* [375ª J] volume do PC (bandeja) */ };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function ctxA() { if (M.ctx) return M.ctx; const A = window.AudioFX && AudioFX._ctx; M.ctx = A || new (window.AudioContext || window.webkitAudioContext)(); return M.ctx; }
  function ruidoBuf(A) { if (M.rb && M.rb.sampleRate === A.sampleRate) return M.rb; const b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (M.rb = b); }
  function env(A, g, t, at, dec, pico, fim) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + at); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, fim || 0.0001), t + at + dec); }
  function tambor(A, out, k, t) {
    const g = A.createGain(); g.connect(out);
    if (/bumbo|surdoGrave|zabumba$/.test(k)) { const o = A.createOscillator(); o.frequency.setValueAtTime(k === 'surdoGrave' ? 90 : k === 'zabumba' ? 110 : 140, t); o.frequency.exponentialRampToValueAtTime(k === 'surdoGrave' ? 45 : 50, t + 0.18); o.connect(g); env(A, g, t, 0.003, k === 'surdoGrave' ? 0.5 : 0.3, 0.9); o.start(t); o.stop(t + 0.6); return; }
    if (k === 'surdo') { const o = A.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.2); o.connect(g); env(A, g, t, 0.003, 0.35, 0.6); o.start(t); o.stop(t + 0.5); return; }
    if (k === 'agogo' || k === 'triangulo') { [k === 'agogo' ? 820 : 1700, k === 'agogo' ? 1230 : 2550].forEach((f) => { const o = A.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + (k === 'triangulo' ? 0.5 : 0.2)); }); env(A, g, t, 0.002, k === 'triangulo' ? 0.4 : 0.15, k === 'triangulo' ? 0.12 : 0.2); return; }
    const n = A.createBufferSource(); n.buffer = ruidoBuf(A); const f = A.createBiquadFilter();
    const P = { caixa: ['bandpass', 1800, 0.18, 0.5], palma: ['bandpass', 1400, 0.12, 0.5], aro: ['bandpass', 2600, 0.05, 0.4], chimbal: ['highpass', 7000, 0.05, 0.25], chimbalFechado: ['highpass', 8000, 0.03, 0.15], prato: ['highpass', 5000, 0.9, 0.25], tamborim: ['bandpass', 3200, 0.06, 0.45], ganza: ['highpass', 6000, 0.04, 0.12], zabumbaBacalhau: ['bandpass', 2400, 0.05, 0.3] }[k] || ['bandpass', 2000, 0.1, 0.3];
    f.type = P[0]; f.frequency.value = P[1]; n.connect(f); f.connect(g); env(A, g, t, 0.002, P[2], P[3]); n.start(t); n.stop(t + P[2] + 0.05);
    if (k === 'caixa' || k === 'tamborim') { const o = A.createOscillator(); o.frequency.value = k === 'caixa' ? 190 : 520; const g2 = A.createGain(); o.connect(g2); g2.connect(out); env(A, g2, t, 0.002, 0.08, 0.3); o.start(t); o.stop(t + 0.12); }
  }
  const TIMBRE = { violao: ['triangle', 0.005, 0.6, 0.12, 2400], cavaco: ['square', 0.003, 0.25, 0.05, 2600], guitarra: ['sawtooth', 0.005, 0.25, 0.08, 1800], pad: ['sawtooth', 0.08, 0.5, 0.05, 1200], sanfona: ['square', 0.03, 0.5, 0.05, 1600], cordas: ['sawtooth', 0.12, 0.8, 0.05, 1400],
    baixo: ['triangle', 0.005, 0.5, 0.35, 900], baixoRock: ['sawtooth', 0.005, 0.25, 0.22, 700], synthBaixo: ['sawtooth', 0.003, 0.18, 0.28, 600], contrabaixo: ['triangle', 0.01, 0.7, 0.35, 700],
    flauta: ['sine', 0.04, 0.6, 0.18, 5000], trompete: ['sawtooth', 0.02, 0.4, 0.09, 2200], lead: ['square', 0.01, 0.4, 0.08, 2400], pluck: ['triangle', 0.002, 0.25, 0.14, 4000], violino: ['sawtooth', 0.08, 0.7, 0.08, 2600] };
  function nota(A, out, tim, n, t, dur) {
    const [tp, at, rel, pico, fc] = TIMBRE[tim] || TIMBRE.violao, o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(); o.type = tp; o.frequency.value = hz(n); if (tim === 'violino' || tim === 'flauta') { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 5.5; lg.gain.value = hz(n) * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + rel); }
    f.type = 'lowpass'; f.frequency.value = fc; o.connect(f); f.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + at); g.gain.setValueAtTime(pico, t + Math.max(at, dur * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    o.start(t); o.stop(t + dur + rel + 0.05);
  }
  function tocar(mus, opc) {
    parar(); const A = ctxA(); if (A.state === 'suspended') A.resume(); const out = A.createGain(); out.gain.value = M.vol * M.mestre; const comp = A.createDynamicsCompressor(); out.connect(comp);
    let dest = A.destination; try { const d = window.AudioFX && AudioFX.destino && AudioFX._ctx === A ? AudioFX.destino('musica') : null; if (d) dest = d; } catch (e) { /* ignora */ } comp.connect(dest);
    const an = A.createAnalyser(); an.fftSize = 128; comp.connect(an);
    const passos = mus.passos || 16, dp = 60 / mus.bpm / 4, dc = dp * passos, total = mus.compassos * dc; const S = { mus, out, an, t0: A.currentTime + 0.08, prox: 0, total, dp, dc, passos, repetir: !!(opc && opc.repetir), fim: opc && opc.fim, pausa: false };
    M.tocando = S; retomar(S); return S;
  }
  function parar() { const S = M.tocando; M.tocando = null; if (S) { clearTimeout(S.h); try { S.out.gain.setTargetAtTime(0, ctxA().currentTime, 0.05); setTimeout(() => { try { S.out.disconnect(); } catch (e) { /* ignora */ } }, 400); } catch (e) { /* ignora */ } } }
  function pausar() { const S = M.tocando; if (!S) return; const A = ctxA(); if (!S.pausa) { S.pausa = true; S.pt = A.currentTime; clearTimeout(S.h); S.out.gain.setTargetAtTime(0, A.currentTime, 0.03); } else { S.pausa = false; S.t0 += A.currentTime - S.pt + 0.05; S.prox = Math.max(0, Math.ceil((A.currentTime + 0.05 - S.t0) / S.dp)); S.out.gain.setTargetAtTime(M.vol, A.currentTime, 0.03); retomar(S); } }
  function retomar(S) { const A = ctxA(); const fn = () => { if (M.tocando !== S || S.pausa) return; tocarPasso(S, A); if (M.tocando === S) S.h = setTimeout(fn, 100); }; fn(); }
  function tocarPasso(S, A) { /* mesmo laço do agendar (após pausa) */ const mus = S.mus, dp = S.dp, passos = S.passos, ag = A.currentTime + 0.35;
    while (S.t0 + S.prox * dp < ag) { const i = S.prox, t = S.t0 + i * dp, c = Math.floor(i / passos) % mus.compassos, p = i % passos, ac = mus.acordes[c % mus.acordes.length];
      if (Math.floor(i / passos) >= mus.compassos) { if (S.repetir) { S.t0 += S.total; S.prox = 0; continue; } M.tocando = null; if (S.fim) setTimeout(S.fim, 400); return; }
      Object.keys(mus.bateria || {}).forEach((k) => { const pd = mus.bateria[k]; if (pd[p % pd.length] === 'x') tambor(A, S.out, k, t); });
      if (mus.ritmoAcorde && mus.ritmoAcorde[p] === 'x' && ac) ac.forEach((n) => nota(A, S.out, mus.timbreAcorde, n, t, dp * 1.6));
      (mus.baixo || []).forEach(([s, n, d]) => { if (s === p) nota(A, S.out, mus.timbreBaixo, mus.baixoPorAcorde && ac ? ac[0] - 24 : n + (ac ? (ac[0] % 12) - (mus.acordes[0][0] % 12) : 0), t, dp * d); });
      if (mus.arpejo && ac && p % 2 === 0) nota(A, S.out, 'pluck', ac[(p / 2) % ac.length] + 12, t, dp * 1.5);
      ((mus.melodia || [])[c] || []).forEach(([s, n, d]) => { if (s === p) nota(A, S.out, mus.timbreMelodia, n, t, dp * d); }); S.prox++; } }
  const posicao = () => { const S = M.tocando; if (!S) return 0; const A = ctxA(); return Math.max(0, Math.min(S.total, ((S.pausa ? S.pt : A.currentTime) - S.t0))); };
  window.Musica361 = { tocar, parar, pausar, posicao, M, lista: () => (window.Musicas361 || []).slice(), set volume(v) { M.vol = v; if (M.tocando) M.tocando.out.gain.value = v * M.mestre; }, set mestre(v) { M.mestre = v; if (M.tocando) M.tocando.out.gain.value = M.vol * v; } };

  /* ══════════════ APP MÍDIA (os 3 sistemas) ══════════════ */
  (function registrar(k) {
    const O = window.OSComum; if (!O || !O.substituirApp) { if (k < 100) setTimeout(() => registrar(k + 1), 200); return; }
    O.substituirApp('midia', { titulo: 'Mídia', icone: '🎵', w: 560, h: 420, render(c, j, extra, ctx) {
      const P = ctx.P, PC = ctx.PC, L = () => (window.Musicas361 || []), mm = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
      let atual = 0, rep = false;
      c.innerHTML = '<div style="display:flex;flex-direction:column;height:100%;gap:6px"><div class="card" style="display:flex;gap:10px;align-items:center"><canvas class="m361-vis" width="120" height="60" style="background:#0b1220;border-radius:6px"></canvas><div style="flex:1;min-width:0"><b class="m361-tit">—</b><div class="mut m361-art"></div><div style="display:flex;align-items:center;gap:6px;margin-top:4px"><span class="m361-t">0:00</span><div style="flex:1;height:6px;background:#d6dbe3;border-radius:3px;overflow:hidden"><i class="m361-bar" style="display:block;height:100%;width:0;background:#2563eb"></i></div><span class="m361-d">0:00</span></div></div></div>'
        + '<div class="lin"><button class="btn" data-m="ant">⏮</button><button class="btn p" data-m="play">▶ Tocar</button><button class="btn" data-m="pausa">⏸</button><button class="btn" data-m="parar">⏹</button><button class="btn" data-m="prox">⏭</button><label class="mut"><input type="checkbox" class="m361-rep"> 🔁 Repetir</label><label class="mut">🔊 <input type="range" class="m361-vol" min="0" max="1" step="0.05" value="' + M.vol + '" style="width:90px"></label></div>'
        + '<div class="m361-st mut"></div><div class="m361-lista" style="flex:1;overflow:auto;border:1px solid #dde3ec;border-radius:6px"></div><div class="mut" style="font-size:11px">Arquivos locais: js/os-simulators/musicas/*.js — arranjos tocados por instrumentos sintetizados. Composições do app; artistas fictícios.</div></div>';
      const q = (s) => c.querySelector(s), lista = () => { const ls = L(); q('.m361-lista').innerHTML = ls.length ? ls.map((m, i) => '<div data-i="' + i + '" style="padding:6px 8px;cursor:pointer;border-bottom:1px solid #eef1f5;' + (i === atual ? 'background:#e3ecfb;font-weight:600' : '') + '">🎵 ' + esc(m.titulo) + ' <span class="mut">— ' + esc(m.artista) + ' · ' + esc(m.genero) + ' · ' + m.bpm + ' bpm</span></div>').join('') : '<div class="mut" style="padding:10px">Nenhuma música carregada.</div>'; };
      const mostrar = () => { const m = L()[atual]; if (!m) return; q('.m361-tit').textContent = m.titulo; q('.m361-art').textContent = m.artista + ' · ' + m.genero; q('.m361-d').textContent = mm(m.compassos * (m.passos || 16) * 60 / m.bpm / 4); lista(); };
      const som = () => { try { return !!P.perifericos(PC).som; } catch (e) { return true; } };
      const play = () => { if (!som()) { q('.m361-st').innerHTML = '<span class="err">🔇 Sem saída de áudio: ligue as caixas de som no PC (USB de alimentação + P2).</span>'; return; } const m = L()[atual]; if (!m) return; tocar(m, { repetir: rep, fim: () => { if (!rep && c.isConnected) { atual = (atual + 1) % L().length; mostrar(); play(); } } }); q('.m361-st').innerHTML = '<span class="ok">🔊 Tocando nas caixas de som.</span>'; mostrar(); };
      c.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'), li = e.target.closest('[data-i]'); if (li) { atual = +li.dataset.i; mostrar(); play(); return; } if (!b) return; const k = b.dataset.m;
        if (k === 'play') play(); else if (k === 'pausa') pausar(); else if (k === 'parar') { parar(); q('.m361-st').textContent = 'Parado.'; } else if (k === 'prox' || k === 'ant') { atual = (atual + (k === 'prox' ? 1 : -1) + L().length) % Math.max(1, L().length); mostrar(); if (M.tocando) play(); } });
      q('.m361-rep').onchange = (e) => { rep = e.target.checked; if (M.tocando) M.tocando.repetir = rep; }; q('.m361-vol').oninput = (e) => { window.Musica361.volume = +e.target.value; };
      mostrar(); const cv = q('.m361-vis'), g = cv.getContext('2d'), buf = new Uint8Array(64);
      ctx.loop(j, () => { const S = M.tocando, m = L()[atual]; const pos = posicao(); q('.m361-t').textContent = mm(pos); q('.m361-bar').style.width = (S ? Math.min(100, pos / S.total * 100) : 0) + '%';
        g.fillStyle = '#0b1220'; g.fillRect(0, 0, 120, 60); if (S && S.an) { S.an.getByteFrequencyData(buf); for (let i = 0; i < 30; i++) { const v = buf[i] / 255 * 56; g.fillStyle = 'hsl(' + (200 + i * 4) + ',80%,60%)'; g.fillRect(i * 4, 58 - v, 3, v); } } void m; }, 120);
      const f0 = j.fim; j.fim = () => { parar(); if (f0) f0(); };
    } });
  })(0);
})();
/* [361ª, lote I] SITE DE EXEMPLO (Arquivos › ＋ Novo arquivo… › 🌐 Site de exemplo): HTML + CSS com @import e url() + JS que lê um JSON com
   fetch + SVG em pasta — para conferir que a página do disco simulado é interpretada pelo próprio navegador, com arquivos em pastas. */
(function () {
  'use strict';
  const ARQ = {
    'index.html': '<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><title>Catálogo da Sala</title>\n<link rel="stylesheet" href="css/estilo.css">\n<link rel="icon" href="img/logo.svg"></head>\n<body>\n<header><img src="img/logo.svg" alt="logo" width="48"><h1>Catálogo da Sala</h1></header>\n<p id="info">Carregando dados/itens.json…</p>\n<ul id="lista"></ul>\n<p><a href="paginas/sobre.html">Sobre este site</a></p>\n<script src="js/app.js"></script>\n</body></html>',
    'css/estilo.css': '@import "base.css";\nheader { display: flex; gap: 12px; align-items: center; padding: 10px; background: url("../img/fundo.svg") center / cover; color: #fff; border-radius: 8px; }\nli { padding: 4px 0; }\nli.ok::before { content: "✔ "; color: #16a34a; }\nli.falta::before { content: "✘ "; color: #dc2626; }',
    'css/base.css': 'body { font-family: Arial, sans-serif; margin: 16px; background: #f8fafc; color: #0f172a; }\nh1 { margin: 0; font-size: 22px; }',
    'js/app.js': '/* lê o JSON da pasta dados/ (fetch no disco simulado) */\nfetch("dados/itens.json").then((r) => r.json()).then((itens) => {\n  document.getElementById("info").textContent = itens.length + " itens (lidos de dados/itens.json)";\n  const ul = document.getElementById("lista");\n  itens.forEach((it) => { const li = document.createElement("li"); li.className = it.presente ? "ok" : "falta"; li.textContent = it.nome + " — " + it.patrimonio; ul.appendChild(li); });\n  console.log("itens carregados:", itens.length);\n}).catch((e) => { document.getElementById("info").textContent = "Erro: " + e.message; console.error(e); });',
    'dados/itens.json': JSON.stringify([{ nome: 'Mesa de reunião', patrimonio: 'PAT-0001', presente: true }, { nome: 'Projetor', patrimonio: 'PAT-0002', presente: true }, { nome: 'Cadeira giratória', patrimonio: 'PAT-0003', presente: false }, { nome: 'Armário de aço', patrimonio: 'PAT-0004', presente: true }], null, 1),
    'img/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#2563eb"/><path d="M12 14h24v20H12z" fill="#fff"/><path d="M16 20h16M16 26h10" stroke="#2563eb" stroke-width="3"/></svg>',
    'img/fundo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 80"><defs><linearGradient id="g"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs><rect width="400" height="80" fill="url(#g)"/></svg>',
    'paginas/sobre.html': '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../css/base.css"></head><body><h1>Sobre</h1><p>Página em outra pasta, com CSS de <code>../css/base.css</code>.</p><p><a href="../index.html">← Voltar ao catálogo</a></p></body></html>',
  };
  window.Site361 = { ARQ, criar(P, un, pasta) { const base = (pasta ? pasta + '/' : '') + 'site-exemplo'; Object.keys(ARQ).forEach((k) => { try { P.salvarArquivo(un, base + '/' + k, ARQ[k]); } catch (e) { /* ignora */ } }); return base; } };
})();
