/* ruidario/ruidario-ui.js — [222ª] Ruidário: estúdio de efeitos sonoros (window.Ruidario).
 *
 * Pedido: "Faça um sintetizador semelhante ao Bfxr para que se possa gerar sons também. Coloque mais recursos baseados em tone.js e howler.js.
 * Coloque como um dos apps/sites dos pcs com um nome criativo. E faça como um projetinho a parte para ter disponível separado do app também."
 * Nome: RUIDÁRIO (um "viveiro" de ruídos). A mesma interface roda em 3 lugares:
 *   1. no app (botão 🎛️ Ruidário do painel 🔊 Som e da documentação do som) — janela modal;
 *   2. como programa dos PCs simulados (Vitral, Raiz e Pomar OS) — OSComum.registrarApp('ruidario');
 *   3. sozinha, em ruidario/index.html (projeto à parte: a pasta ruidario/ funciona copiada para qualquer lugar).
 * Abas: 🎛️ Gerador (estilo Bfxr: presets, mutar, formas de onda, ~28 parâmetros, forma de onda desenhada, WAV), 🎹 Sintetizador (estilo Tone.js:
 * osciladores, ADSR, filtro com envelope, portamento, 10 efeitos encadeáveis, teclado na tela e no computador), 🥁 Sequenciador (16 passos ×
 * 6 trilhas, BPM, Transport com agendamento antecipado, render em WAV), 📦 Banco (estilo howler.js: sons salvos, sprite, pool, fade, rate,
 * pan, loop) e 📖 Documentação. Os sons salvos ficam neste navegador (localStorage 'ruidario.banco').
 * Uso: Ruidario.montar(elemento, { compacto }) → { destruir() }; Ruidario.abrirJanela() abre a janela modal no app.
 */
(function (raiz) {
  'use strict';
  const S = () => raiz.Sfxr, K = () => raiz.AudioKit;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CHAVE_BANCO = 'ruidario.banco', CHAVE_ULT = 'ruidario.ultimo';
  const lerJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const gravarJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const CSS = `
.rdo{--rdo-bg:#14161c;--rdo-p:#1d212b;--rdo-p2:#262b37;--rdo-t:#e8ebf2;--rdo-d:#9aa3b5;--rdo-a:#f5b83d;--rdo-a2:#4fc3f7;--rdo-b:#343a48;
  font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--rdo-t);background:var(--rdo-bg);display:flex;flex-direction:column;height:100%;min-height:0;box-sizing:border-box;outline:none}
.rdo *{box-sizing:border-box}
.rdo-hist{max-height:220px;overflow:auto;border:1px solid var(--rdo-b);border-radius:7px;background:var(--rdo-bg)}.rdo-hist-item{padding:4px 8px;cursor:pointer;font-size:12px;border-bottom:1px solid var(--rdo-p2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rdo-hist-item:hover{background:var(--rdo-p2)}.rdo-hist-item.on{background:var(--rdo-a);color:#1b1404;font-weight:700}.rdo-hist-nome{width:100%;font:inherit}
.rdo-topo{display:flex;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid var(--rdo-b);flex:none;flex-wrap:wrap}
.rdo-logo{font-weight:800;letter-spacing:.5px;font-size:15px}.rdo-logo span{color:var(--rdo-a)}
.rdo-abas{display:flex;gap:4px;flex-wrap:wrap}.rdo-aba{background:var(--rdo-p);color:var(--rdo-d);border:1px solid var(--rdo-b);border-radius:7px;padding:5px 10px;cursor:pointer;font:inherit}
.rdo-aba.on{background:var(--rdo-a);color:#1b1404;border-color:var(--rdo-a);font-weight:700}
.rdo-medidor{margin-left:auto;width:90px;height:8px;background:var(--rdo-p2);border-radius:4px;overflow:hidden}.rdo-medidor i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22c55e,#facc15,#ef4444)}
.rdo-corpo{flex:1;min-height:0;overflow:auto;padding:10px}
.rdo-grid{display:grid;grid-template-columns:200px 1fr;gap:10px}.rdo.compacto .rdo-grid{grid-template-columns:1fr}.rdo.compacto .rdo-grid>.rdo-pilha:first-child{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.rdo.compacto .rdo-grid>.rdo-pilha:first-child .rdo-caixa>.rdo-pilha{flex-direction:row;flex-wrap:wrap}
@media (max-width:640px){.rdo-grid{grid-template-columns:1fr}}
.rdo-caixa{background:var(--rdo-p);border:1px solid var(--rdo-b);border-radius:9px;padding:8px}
.rdo-caixa h4{margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:var(--rdo-d)}
.rdo-btn{background:var(--rdo-p2);color:var(--rdo-t);border:1px solid var(--rdo-b);border-radius:7px;padding:5px 9px;cursor:pointer;font:inherit;white-space:nowrap}
.rdo-btn:hover{border-color:var(--rdo-a2)}.rdo-btn.on{background:var(--rdo-a2);color:#04212e;border-color:var(--rdo-a2);font-weight:700}
.rdo-btn.grande{background:var(--rdo-a);color:#1b1404;border-color:var(--rdo-a);font-weight:800;font-size:15px;padding:8px 16px}
.rdo-pilha{display:flex;flex-direction:column;gap:4px}.rdo-linha{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rdo-sl{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(48px,1fr) 38px;gap:6px;align-items:center;margin:2px 0}.rdo-linha .rdo-sl{min-width:260px}.rdo-sl label{color:var(--rdo-d);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rdo-sl input[type=range]{width:100%;accent-color:var(--rdo-a)}.rdo-sl output{font-variant-numeric:tabular-nums;font-size:11px;color:var(--rdo-d);text-align:right}
.rdo-grupos{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px;margin-top:8px}
.rdo canvas{width:100%;height:120px;background:#0d0f14;border-radius:7px;display:block}
.rdo select,.rdo input[type=text],.rdo input[type=number]{background:var(--rdo-p2);color:var(--rdo-t);border:1px solid var(--rdo-b);border-radius:6px;padding:4px 6px;font:inherit}
.rdo-teclado{position:relative;height:120px;user-select:none;touch-action:none;margin-top:8px}
.rdo-tecla{position:absolute;top:0;border:1px solid #111;border-radius:0 0 6px 6px;cursor:pointer}
.rdo-tecla.b{background:#f3f4f6;height:100%;z-index:1}.rdo-tecla.p{background:#1f2430;height:62%;z-index:2}
.rdo-tecla.on{background:var(--rdo-a)!important}.rdo-tecla small{position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:10px;color:#6b7280}.rdo-tecla.p small{color:#9aa3b5}
.rdo-seq{display:grid;grid-template-columns:120px repeat(16,1fr);gap:3px;align-items:center}
.rdo-passo{height:26px;border-radius:5px;background:var(--rdo-p2);border:1px solid var(--rdo-b);cursor:pointer}.rdo-passo:nth-child(4n+2){border-color:#4b5263}
.rdo-passo.on{background:var(--rdo-a2)}.rdo-passo.agora{outline:2px solid var(--rdo-a)}
.rdo-tabela{width:100%;border-collapse:collapse}.rdo-tabela td{padding:4px;border-bottom:1px solid var(--rdo-b);vertical-align:middle}
.rdo-dica{color:var(--rdo-d);font-size:12px;margin:4px 0}
.rdo-doc h3{margin:14px 0 6px;color:var(--rdo-a)}.rdo-doc h4{margin:10px 0 4px}.rdo-doc code{background:var(--rdo-p2);padding:1px 4px;border-radius:4px}
.rdo-doc pre{background:#0d0f14;padding:8px;border-radius:7px;overflow:auto;font-size:12px}.rdo-doc table{border-collapse:collapse;width:100%;font-size:12px}.rdo-doc td,.rdo-doc th{border:1px solid var(--rdo-b);padding:3px 6px;text-align:left;vertical-align:top}
.rdo-fx{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}.rdo-fx .rdo-caixa{padding:6px}
`;
  function injetarCSS(el) {
    const rootNode = el.getRootNode ? el.getRootNode() : document, alvo = rootNode && rootNode.host ? rootNode : document.head;
    if ((rootNode.querySelector ? rootNode : document).querySelector('style[data-ruidario]')) return;
    const st = document.createElement('style'); st.dataset.ruidario = '1'; st.textContent = CSS; alvo.appendChild(st);
  }

  // ─────────────────────────── componentes ───────────────────────────
  /** [227ª] Notas gravadas → arquivo MIDI (formato 0, 480 tiques por semínima, 120 bpm: 1 s = 960 tiques). */
  function midiDe(ev) {
    const TPS = 960, evs = [], vlq = (n) => { n = Math.max(0, Math.round(n)); const o = [n & 0x7f]; while ((n >>= 7)) o.unshift((n & 0x7f) | 0x80); return o; };
    (ev || []).forEach((e) => { const m = Math.max(0, Math.min(127, K().midi(e.n))); evs.push({ t: Math.round(e.t * TPS), b: [0x90, m, 100] }); evs.push({ t: Math.round((e.t + e.d) * TPS), b: [0x80, m, 0] }); });
    evs.sort((a, b) => a.t - b.t || a.b[0] - b.b[0]);
    const tr = [0, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20]; let ult = 0;
    evs.forEach((e) => { tr.push(...vlq(e.t - ult), ...e.b); ult = e.t; });
    tr.push(0, 0xff, 0x2f, 0);
    const out = new Uint8Array(14 + 8 + tr.length), dv = new DataView(out.buffer), str = (o, t) => { for (let i = 0; i < t.length; i++) out[o + i] = t.charCodeAt(i); };
    str(0, 'MThd'); dv.setUint32(4, 6); dv.setUint16(8, 0); dv.setUint16(10, 1); dv.setUint16(12, 480); str(14, 'MTrk'); dv.setUint32(18, tr.length); out.set(tr, 22);
    return out.buffer;
  }
  function slider(id, rot, min, max, val, passo, dica) {
    return `<div class="rdo-sl" title="${esc(dica || '')}"><label for="${id}">${esc(rot)}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${passo || 0.001}" value="${val}"><output>${(+val).toFixed(2)}</output></div>`;
  }
  function desenharOnda(cv, amostras) {
    const w = cv.width = cv.clientWidth * (raiz.devicePixelRatio || 1) || 600, h = cv.height = (cv.clientHeight || 120) * (raiz.devicePixelRatio || 1), g = cv.getContext('2d');
    g.fillStyle = '#0d0f14'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a3040'; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    if (!amostras || !amostras.length) return;
    g.fillStyle = '#f5b83d'; const passo = amostras.length / w;
    for (let x = 0; x < w; x++) { let mn = 1, mx = -1; const i0 = Math.floor(x * passo), i1 = Math.min(amostras.length, Math.floor((x + 1) * passo) + 1); for (let i = i0; i < i1; i++) { const v = amostras[i]; if (v < mn) mn = v; if (v > mx) mx = v; } g.fillRect(x, (1 - mx) * h / 2, 1, Math.max(1, (mx - mn) * h / 2)); }
  }

  // ─────────────────────────── montar ───────────────────────────
  function montar(el, opc) {
    const o = opc || {};
    if (!S() || !K()) { el.innerHTML = '<p style="padding:20px">Ruidário: motor de som não carregado (sfxr.js / audiokit.js).</p>'; return { destruir() {} }; }
    injetarCSS(el);
    const raizEl = document.createElement('div'); raizEl.className = 'rdo' + (o.compacto ? ' compacto' : ''); raizEl.tabIndex = 0; el.innerHTML = ''; el.appendChild(raizEl);
    const ABAS = [['gerador', '🎛️ Gerador'], ['synth', '🎹 Sintetizador'], ['seq', '🥁 Sequenciador'], ['banco', '📦 Banco'], ['doc', '📖 Documentação']];
    raizEl.innerHTML = `<div class="rdo-topo"><div class="rdo-logo">RUID<span>Á</span>RIO</div><div class="rdo-abas">${ABAS.map(([k, r]) => `<button type="button" class="rdo-aba" data-aba="${k}">${r}</button>`).join('')}</div><div class="rdo-medidor" title="Nível da saída"><i></i></div></div><div class="rdo-corpo"></div>`;
    const corpo = raizEl.querySelector('.rdo-corpo'), medidor = raizEl.querySelector('.rdo-medidor i');
    const st = { aba: o.aba || 'gerador', p: lerJSON(CHAVE_ULT, null) || S().presetDe('moeda', 7), auto: true, destruido: false, limpezas: [] };
    st.p = S().limitar(st.p);
    const timerMed = setInterval(() => { if (!raizEl.isConnected) { api.destruir(); return; } medidor.style.width = Math.min(100, K().nivel() * 300) + '%'; }, 120);
    const trocarAba = (k) => { st.limpezas.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); st.aba = k; raizEl.querySelectorAll('.rdo-aba').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); ({ gerador: abaGerador, synth: abaSynth, seq: abaSeq, banco: abaBanco, doc: abaDoc })[k](); };
    raizEl.querySelectorAll('.rdo-aba').forEach((b) => { b.onclick = () => trocarAba(b.dataset.aba); });

    // ───── 🎛️ Gerador (estilo Bfxr) ─────
    function tocarAtual() { K().destravar(); K().tocarSfxr(st.p); }
    function abaGerador() {
      const P = S().PARAMS, grupos = {}; S().CHAVES.forEach((k) => { (grupos[P[k][4]] = grupos[P[k][4]] || []).push(k); });
      corpo.innerHTML = `<div class="rdo-grid"><div class="rdo-pilha">
          <div class="rdo-caixa"><h4>Gerar</h4><div class="rdo-pilha">${S().PRESETS.map((x) => `<button type="button" class="rdo-btn" data-preset="${x.id}" title="${esc(x.dica)}">${x.rot}</button>`).join('')}
          <button type="button" class="rdo-btn" id="rg-mutar" title="Muda um pouco cada parâmetro (como o Mutate do Bfxr)">🧬 Mutar</button></div></div>
          <div class="rdo-caixa"><h4>Onda</h4><div class="rdo-linha">${S().ONDAS.map((w) => `<button type="button" class="rdo-btn" data-onda="${w.id}">${w.rot}</button>`).join('')}</div></div>
          <div class="rdo-caixa"><h4>🕘 Histórico <small style="font-weight:400;opacity:.7">(como no Bfxr)</small></h4><div class="rdo-dica">Cada botão ou mudança vira um item com o nome do que foi feito. Clique para voltar àquele som; duplo clique renomeia.</div>
            <div class="rdo-hist" id="rg-hist"></div><div class="rdo-linha" style="margin-top:6px"><button type="button" class="rdo-btn" id="rg-hist-del" title="Apaga o item selecionado">🗑️ Apagar item</button><button type="button" class="rdo-btn" id="rg-hist-limpar" title="Apaga todo o histórico">🧹 Limpar</button></div></div>
        </div><div class="rdo-pilha">
          <div class="rdo-caixa"><div class="rdo-linha" style="justify-content:space-between"><button type="button" class="rdo-btn grande" id="rg-tocar">▶ Tocar</button>
            <span class="rdo-dica" id="rg-dur"></span><label class="rdo-dica"><input type="checkbox" id="rg-auto" ${st.auto ? 'checked' : ''}> tocar ao mexer</label></div>
            <canvas id="rg-onda" style="margin-top:8px"></canvas>
            <div class="rdo-linha" style="margin-top:8px"><button type="button" class="rdo-btn" id="rg-wav">💾 Baixar WAV</button><button type="button" class="rdo-btn" id="rg-salvar">📦 Salvar no banco</button>
              <button type="button" class="rdo-btn" id="rg-copiar" title="Copia o código do som (rdo1:…) para colar em outro lugar ou num script">📋 Copiar código</button><button type="button" class="rdo-btn" id="rg-colar">📥 Colar código</button></div></div>
          <div class="rdo-grupos">${Object.keys(grupos).map((g) => `<div class="rdo-caixa"><h4>${esc(g)}</h4>${grupos[g].map((k) => slider('rg-' + k, P[k][0], P[k][1], P[k][2], st.p[k], 0.001, P[k][5])).join('')}</div>`).join('')}</div>
        </div></div>`;
      const atualizar = (tocar) => {
        corpo.querySelectorAll('[data-onda]').forEach((b) => b.classList.toggle('on', b.dataset.onda === st.p.onda));
        S().CHAVES.forEach((k) => { const r = corpo.querySelector('#rg-' + k); if (r) { r.value = st.p[k]; r.nextElementSibling.textContent = (+st.p[k]).toFixed(2); } });
        const a = S().gerar(st.p, { taxa: 22050 }); desenharOnda(corpo.querySelector('#rg-onda'), a); corpo.querySelector('#rg-dur').textContent = (a.length / 22050).toFixed(2).replace('.', ',') + ' s';
        gravarJSON(CHAVE_ULT, st.p); if (tocar) tocarAtual();
      };
      /* [228ª] HISTÓRICO estilo Bfxr: "no Gerador, a cada clique ou mudança nas opções deve ir colocando em uma lista aquela configuração com um
         nome de acordo com o botão que clicou ou mudança que fez". Mudanças seguidas no mesmo controle atualizam o mesmo item (não enchem a lista). */
      const CH_H = 'ruidario.historico', hist = lerJSON(CH_H, []), contador = () => (hist.reduce((m, h) => Math.max(m, h.n || 0), 0) + 1);
      let selH = hist.length ? hist[hist.length - 1].id : null;
      const limpaRot = (t) => String(t || '').replace(/^[^A-Za-zÀ-ÿ0-9]+/, '').trim();
      const registrarH = (nome, chaveMudanca) => {
        const ult = hist[hist.length - 1];
        if (chaveMudanca && ult && ult.chave === chaveMudanca && ult.id === selH) { ult.p = JSON.parse(JSON.stringify(st.p)); }
        else { const n = contador(); hist.push({ id: Date.now().toString(36) + n, n, nome: nome + ' ' + n, chave: chaveMudanca || null, p: JSON.parse(JSON.stringify(st.p)) }); while (hist.length > 80) hist.shift(); selH = hist[hist.length - 1].id; }
        gravarJSON(CH_H, hist); desenharH();
      };
      const desenharH = () => {
        const el = corpo.querySelector('#rg-hist'); if (!el) return;
        el.innerHTML = hist.length ? hist.slice().reverse().map((h) => `<div class="rdo-hist-item ${h.id === selH ? 'on' : ''}" data-h="${h.id}" title="${esc(h.nome)} — clique: voltar a este som · duplo clique: renomear">${esc(h.nome)}</div>`).join('') : '<div class="rdo-dica">Vazio — clique num botão de Gerar.</div>';
        el.querySelectorAll('[data-h]').forEach((it) => {
          it.onclick = () => { const h = hist.find((x) => x.id === it.dataset.h); if (!h) return; selH = h.id; st.p = JSON.parse(JSON.stringify(h.p)); atualizar(true); desenharH(); };
          it.ondblclick = () => { const h = hist.find((x) => x.id === it.dataset.h); if (!h) return; const inp = document.createElement('input'); inp.value = h.nome; inp.className = 'rdo-hist-nome'; it.textContent = ''; it.appendChild(inp); inp.focus(); inp.select();
            const fim = () => { h.nome = inp.value.trim() || h.nome; gravarJSON(CH_H, hist); desenharH(); }; inp.onblur = fim; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = h.nome; inp.blur(); } }; };
        });
      };
      corpo.querySelector('#rg-hist-del').onclick = () => { const i = hist.findIndex((x) => x.id === selH); if (i < 0) return; hist.splice(i, 1); selH = hist.length ? hist[Math.min(i, hist.length - 1)].id : null; gravarJSON(CH_H, hist); desenharH(); };
      corpo.querySelector('#rg-hist-limpar').onclick = () => { hist.length = 0; selH = null; gravarJSON(CH_H, hist); desenharH(); };
      corpo.querySelectorAll('[data-preset]').forEach((b) => { b.onclick = () => { st.p = S().presetDe(b.dataset.preset); atualizar(true); registrarH(limpaRot(b.textContent) || b.dataset.preset); }; });
      corpo.querySelector('#rg-mutar').onclick = () => { st.p = S().mutar(st.p); atualizar(true); registrarH('Mutação'); };
      corpo.querySelectorAll('[data-onda]').forEach((b) => { b.onclick = () => { st.p.onda = b.dataset.onda; atualizar(st.auto); registrarH('Onda ' + limpaRot(b.textContent), 'onda'); }; });
      S().CHAVES.forEach((k) => { const r = corpo.querySelector('#rg-' + k); r.oninput = () => { st.p[k] = +r.value; r.nextElementSibling.textContent = (+r.value).toFixed(2); }; r.onchange = () => { atualizar(st.auto); registrarH(P[k][0], 'p:' + k); }; });
      st.hist = { lista: () => hist.slice(), registrar: registrarH };
      setTimeout(desenharH, 0);
      corpo.querySelector('#rg-tocar').onclick = tocarAtual;
      corpo.querySelector('#rg-auto').onchange = (e) => { st.auto = e.target.checked; };
      corpo.querySelector('#rg-wav').onclick = () => K().baixar(S().wav(S().gerar(st.p)), 'ruidario-' + st.p.onda + '.wav');
      corpo.querySelector('#rg-salvar').onclick = () => { const nome = (raiz.prompt ? raiz.prompt('Nome do som:', 'Som ' + (lerJSON(CHAVE_BANCO, []).length + 1)) : null); if (!nome) return; const b = lerJSON(CHAVE_BANCO, []); b.push({ id: Date.now().toString(36), nome, p: st.p, vol: 1, rate: 1, pan: 0, loop: false }); gravarJSON(CHAVE_BANCO, b); aviso('Salvo no 📦 Banco: ' + nome); };
      corpo.querySelector('#rg-copiar').onclick = () => { const c = S().codigo(st.p); try { navigator.clipboard.writeText(c); aviso('Código copiado.'); } catch (e) { raiz.prompt && raiz.prompt('Copie o código:', c); } };
      corpo.querySelector('#rg-colar').onclick = () => { const t = raiz.prompt ? raiz.prompt('Cole o código rdo1:…') : ''; const p = S().deCodigo(t); if (p) { st.p = p; atualizar(true); } else if (t) aviso('Código inválido.'); };
      atualizar(false);
    }

    // ───── 🎹 Sintetizador (estilo Tone.js) ─────
    function abaSynth() {
      const cfg = lerJSON('ruidario.synth', null) || { onda: 'triangle', a: 0.01, d: 0.2, s: 0.5, r: 0.5, filtro: 'lowpass', corte: 2400, q: 2, envF: 1.5, oitava: 4, porta: 0, vol: 0.6, fx: { reverb: 0.3, delay: 0 } };
      const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], TECLAS_PC = 'awsedftgyhujkolp;';
      corpo.innerHTML = `<div class="rdo-grid"><div class="rdo-pilha"><div class="rdo-caixa"><h4>Oscilador</h4><select id="rs-onda">${K().ONDAS_SYNTH.map((w) => `<option value="${w.id}" ${w.id === cfg.onda ? 'selected' : ''}>${w.rot}</option>`).join('')}</select>
            ${slider('rs-oitava', 'Oitava', 1, 7, cfg.oitava, 1)}${slider('rs-porta', 'Portamento (s)', 0, 0.5, cfg.porta)}${slider('rs-vol', 'Volume', 0, 1, cfg.vol)}</div>
          <div class="rdo-caixa"><h4>Envelope (ADSR)</h4>${slider('rs-a', 'Ataque (s)', 0.001, 2, cfg.a)}${slider('rs-d', 'Decaimento (s)', 0.01, 2, cfg.d)}${slider('rs-s', 'Sustentação', 0, 1, cfg.s)}${slider('rs-r', 'Soltura (s)', 0.01, 4, cfg.r)}</div>
          <div class="rdo-caixa"><h4>Filtro</h4><select id="rs-filtro">${['lowpass', 'highpass', 'bandpass', 'notch'].map((t) => `<option ${t === cfg.filtro ? 'selected' : ''}>${t}</option>`).join('')}</select>${slider('rs-corte', 'Corte (Hz)', 80, 12000, cfg.corte, 1)}${slider('rs-q', 'Ressonância', 0.1, 20, cfg.q, 0.1)}${slider('rs-envf', 'Envelope (oitavas)', 0, 5, cfg.envF, 0.1)}</div>
        </div><div class="rdo-pilha"><div class="rdo-caixa"><h4>Efeitos (em série, na ordem)</h4><div class="rdo-fx">${K().EFEITOS.map((f) => `<div class="rdo-caixa" title="${esc(f.dica)}"><label><input type="checkbox" data-fx="${f.id}" ${cfg.fx[f.id] != null ? 'checked' : ''}> ${esc(f.rot)}</label>${slider('rs-fx-' + f.id, 'mistura', 0, 1, cfg.fx[f.id] == null ? 0.4 : cfg.fx[f.id])}</div>`).join('')}</div></div>
          <div class="rdo-caixa"><h4>Teclado</h4><div class="rdo-dica">Clique nas teclas ou use o teclado do computador (A W S E D F T G Y H U J K O L P) com o Ruidário em foco. Z/X mudam a oitava.</div><div class="rdo-teclado" id="rs-tec"></div>
            <div class="rdo-linha" style="margin-top:8px"><button type="button" class="rdo-btn" id="rs-demo">🎵 Tocar arpejo</button><button type="button" class="rdo-btn" id="rs-acorde">🎶 Acorde</button></div></div>
          <div class="rdo-caixa" id="rs-grav"><h4>⏺ Gravação</h4><div class="rdo-dica">Grava as notas tocadas (teclado na tela, teclado do computador, arpejo e acorde) com o tempo de cada uma. Depois dá para ouvir e exportar: WAV (o som renderizado com os ajustes atuais), MIDI (abre em qualquer editor de música) ou JSON.</div>
            <div class="rdo-linha" style="margin-top:6px"><button type="button" class="rdo-btn" id="rs-rec" title="Começa/para a gravação">⏺ Gravar</button><button type="button" class="rdo-btn" id="rs-ouvir" title="Toca a gravação">▶ Ouvir</button><button type="button" class="rdo-btn" id="rs-wav" title="Renderiza a gravação (OfflineAudioContext) e baixa em WAV">💾 WAV</button><button type="button" class="rdo-btn" id="rs-mid" title="Baixa as notas em MIDI (.mid)">🎼 MIDI</button><button type="button" class="rdo-btn" id="rs-json" title="Baixa as notas e os ajustes do sintetizador em JSON">📄 JSON</button><button type="button" class="rdo-btn" id="rs-limpar-grav" title="Apaga a gravação">🧹</button></div>
            <div class="rdo-dica" id="rs-grav-info" style="margin-top:6px"></div></div></div></div>`;
      let poly = null, cad = null;
      const montarCadeia = () => {
        if (poly) poly.dispose(); if (cad) cad.dispose();
        const fx = K().EFEITOS.filter((f) => cfg.fx[f.id] != null).map((f) => { const e = new f.classe({ wet: cfg.fx[f.id] }); return e; });
        cad = K().cadeia(fx, K().saida());
        poly = new (K().PolySynth)({ onda: cfg.onda, env: { a: cfg.a, d: cfg.d, s: cfg.s, r: cfg.r }, filtro: { tipo: cfg.filtro, freq: cfg.corte, q: cfg.q, env: cfg.envF }, portamento: cfg.porta, volume: cfg.vol, vozes: 10 });
        poly.connect(cad.entrada); gravarJSON('ruidario.synth', cfg);
      };
      const lerCfg = () => { cfg.onda = corpo.querySelector('#rs-onda').value; cfg.filtro = corpo.querySelector('#rs-filtro').value; [['a', 'rs-a'], ['d', 'rs-d'], ['s', 'rs-s'], ['r', 'rs-r'], ['corte', 'rs-corte'], ['q', 'rs-q'], ['envF', 'rs-envf'], ['oitava', 'rs-oitava'], ['porta', 'rs-porta'], ['vol', 'rs-vol']].forEach(([k, id]) => { cfg[k] = +corpo.querySelector('#' + id).value; }); cfg.fx = {}; corpo.querySelectorAll('[data-fx]').forEach((c) => { if (c.checked) cfg.fx[c.dataset.fx] = +corpo.querySelector('#rs-fx-' + c.dataset.fx).value; }); };
      corpo.querySelectorAll('input,select').forEach((i) => { i.addEventListener('input', () => { if (i.nextElementSibling && i.nextElementSibling.tagName === 'OUTPUT') i.nextElementSibling.textContent = (+i.value).toFixed(2); }); i.addEventListener('change', () => { lerCfg(); montarCadeia(); }); });
      const tec = corpo.querySelector('#rs-tec'), N = 17, brancas = []; let iB = 0;
      for (let i = 0; i < N; i++) { const nome = NOMES[i % 12], preta = nome.length > 1; if (!preta) brancas.push(i); }
      const wB = 100 / brancas.length;
      for (let i = 0; i < N; i++) { const nome = NOMES[i % 12], preta = nome.length > 1, d = document.createElement('div'); d.className = 'rdo-tecla ' + (preta ? 'p' : 'b'); d.dataset.i = i;
        if (preta) { d.style.left = (iB * wB - wB * 0.3) + '%'; d.style.width = (wB * 0.6) + '%'; } else { d.style.left = (iB * wB) + '%'; d.style.width = wB + '%'; iB++; }
        d.innerHTML = `<small>${(TECLAS_PC[i] || '').toUpperCase()}</small>`; tec.appendChild(d); }
      const nota = (i) => K().nomeNota((cfg.oitava + 1) * 12 + i);
      /* [227ª] GRAVAÇÃO do que é tocado (pedido: "adicione a gravação do que é tocado (piano) e exportação") — notas com início/duração em segundos */
      const grav = lerJSON('ruidario.gravacao', null) || { ev: [] }; grav.ativo = false; grav.abertas = new Map();
      const agoraS = () => performance.now() / 1000 - grav.t0;
      const marcar = (n, tipo) => { if (!grav.ativo) return; if (tipo === 'on') grav.abertas.set(n, agoraS()); else if (grav.abertas.has(n)) { const t = grav.abertas.get(n); grav.abertas.delete(n); grav.ev.push({ n, t: +t.toFixed(4), d: +Math.max(0.05, agoraS() - t).toFixed(4) }); infoGrav(); } };
      const marcarNota = (n, atraso, d) => { if (grav.ativo) { grav.ev.push({ n, t: +(agoraS() + atraso).toFixed(4), d }); infoGrav(); } };
      const duracaoGrav = () => grav.ev.reduce((m, e) => Math.max(m, e.t + e.d), 0);
      const infoGrav = () => { const el = corpo.querySelector('#rs-grav-info'); if (el) el.textContent = (grav.ativo ? '🔴 Gravando… ' : '') + (grav.ev.length ? `${grav.ev.length} nota(s), ${duracaoGrav().toFixed(1)} s` : 'Nada gravado ainda.'); const b = corpo.querySelector('#rs-rec'); if (b) { b.textContent = grav.ativo ? '⏹ Parar' : '⏺ Gravar'; b.classList.toggle('on', grav.ativo); } };
      const ligar = (i) => { K().destravar(); poly.ligar(nota(i)); marcar(nota(i), 'on'); const t = tec.querySelector(`[data-i="${i}"]`); if (t) t.classList.add('on'); };
      const soltar = (i) => { poly.soltar(nota(i)); marcar(nota(i), 'off'); const t = tec.querySelector(`[data-i="${i}"]`); if (t) t.classList.remove('on'); };
      let segurando = null;
      tec.addEventListener('pointerdown', (e) => { const t = e.target.closest('.rdo-tecla'); if (!t) return; segurando = +t.dataset.i; ligar(segurando); tec.setPointerCapture && tec.setPointerCapture(e.pointerId); });
      const fimToque = () => { if (segurando != null) { soltar(segurando); segurando = null; } };
      tec.addEventListener('pointerup', fimToque); tec.addEventListener('pointercancel', fimToque);
      const presos = new Set();
      const kd = (e) => { if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'x') { cfg.oitava = Math.max(1, Math.min(7, cfg.oitava + (k === 'x' ? 1 : -1))); corpo.querySelector('#rs-oitava').value = cfg.oitava; return; } const i = TECLAS_PC.indexOf(k); if (i < 0 || presos.has(i) || e.repeat) return; presos.add(i); ligar(i); e.preventDefault(); e.stopPropagation(); };
      const ku = (e) => { const i = TECLAS_PC.indexOf(e.key.toLowerCase()); if (i < 0 || !presos.has(i)) return; presos.delete(i); soltar(i); e.stopPropagation(); };
      raizEl.addEventListener('keydown', kd); raizEl.addEventListener('keyup', ku);
      corpo.querySelector('#rs-demo').onclick = () => { K().destravar(); const t = K().agora() + 0.05, sc = [0, 4, 7, 12, 7, 4, 0, 12]; sc.forEach((s, i) => { poly.synth.tocar(nota(s), 0.18, t + i * 0.15); marcarNota(nota(s), 0.05 + i * 0.15, 0.18); }); };
      corpo.querySelector('#rs-acorde').onclick = () => { K().destravar(); const ns = [nota(0), nota(4), nota(7), nota(11)]; poly.tocar(ns, 1.2); ns.forEach((n) => marcarNota(n, 0, 1.2)); };
      const salvarGrav = () => gravarJSON('ruidario.gravacao', { ev: grav.ev, cfg });
      corpo.querySelector('#rs-rec').onclick = () => {
        if (!grav.ativo) { grav.ev = []; grav.abertas.clear(); grav.t0 = performance.now() / 1000; grav.ativo = true; raizEl.focus(); }
        else { grav.abertas.forEach((t, n) => grav.ev.push({ n, t, d: Math.max(0.05, agoraS() - t) })); grav.abertas.clear(); grav.ativo = false; grav.ev.sort((a, b) => a.t - b.t); const t0 = grav.ev.length ? Math.min(...grav.ev.map((e) => e.t)) : 0; grav.ev.forEach((e) => { e.t = +(e.t - t0).toFixed(4); }); salvarGrav(); aviso(grav.ev.length ? `Gravação pronta: ${grav.ev.length} nota(s).` : 'Nada foi tocado.'); }
        infoGrav();
      };
      corpo.querySelector('#rs-ouvir').onclick = () => { if (!grav.ev.length) { aviso('Grave algo primeiro.'); return; } K().destravar(); const t = K().agora() + 0.1; grav.ev.forEach((e) => poly.synth.tocar(e.n, e.d, t + e.t)); };
      const renderGrav = () => {
        const dur = duracaoGrav() + cfg.r + 1.6;
        return K().renderizar(dur, (c, dest) => {
          const fx = K().EFEITOS.filter((f) => cfg.fx[f.id] != null).map((f) => new f.classe({ wet: cfg.fx[f.id] }, c));
          const ganho = c.createGain(); ganho.gain.value = 0.45; ganho.connect(dest);   // folga antes do limitador (acordes + reverb não estouram)
          const cc = K().cadeia(fx, ganho, c), p = new (K().PolySynth)({ onda: cfg.onda, env: { a: cfg.a, d: cfg.d, s: cfg.s, r: cfg.r }, filtro: { tipo: cfg.filtro, freq: cfg.corte, q: cfg.q, env: cfg.envF }, portamento: cfg.porta, volume: cfg.vol, vozes: 16 }, c);
          p.connect(cc.entrada); grav.ev.forEach((e) => p.synth.tocar(e.n, e.d, 0.05 + e.t));
        });
      };
      corpo.querySelector('#rs-wav').onclick = () => { if (!grav.ev.length) { aviso('Grave algo primeiro.'); return; } aviso('Renderizando…'); renderGrav().then((b) => K().baixar(K().wav(b), 'ruidario-gravacao.wav')).catch((e) => aviso('Não deu para renderizar: ' + e.message)); };
      corpo.querySelector('#rs-mid').onclick = () => { if (!grav.ev.length) { aviso('Grave algo primeiro.'); return; } const ab = midiDe(grav.ev), b = new Blob([ab], { type: 'audio/midi' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ruidario-gravacao.mid'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
      corpo.querySelector('#rs-json').onclick = () => { if (!grav.ev.length) { aviso('Grave algo primeiro.'); return; } const b = new Blob([JSON.stringify({ formato: 'ruidario-gravacao-1', notas: grav.ev, sintetizador: cfg }, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'ruidario-gravacao.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
      corpo.querySelector('#rs-limpar-grav').onclick = () => { grav.ev = []; grav.ativo = false; grav.abertas.clear(); salvarGrav(); infoGrav(); };
      st.grav = { estado: () => ({ ativo: grav.ativo, notas: grav.ev.length, dur: duracaoGrav() }), render: renderGrav, midi: () => midiDe(grav.ev), ev: () => grav.ev.slice() };
      infoGrav();
      montarCadeia(); raizEl.focus();
      st.limpezas.push(() => { raizEl.removeEventListener('keydown', kd); raizEl.removeEventListener('keyup', ku); if (poly) poly.dispose(); setTimeout(() => cad && cad.dispose(), 2000); });
    }

    // ───── 🥁 Sequenciador (Transport) ─────
    function abaSeq() {
      const TR = [{ id: 'bumbo', rot: '🥁 Bumbo' }, { id: 'caixa', rot: '🪘 Caixa' }, { id: 'chimbal', rot: '🔔 Chimbal' }, { id: 'baixo', rot: '🎸 Baixo' }, { id: 'lead', rot: '🎹 Melodia' }, { id: 'sfx', rot: '✨ Efeito' }];
      const padr = lerJSON('ruidario.seq', null) || { bpm: 110, passos: { bumbo: [0, 4, 8, 12], caixa: [4, 12], chimbal: [0, 2, 4, 6, 8, 10, 12, 14], baixo: [0, 3, 8, 11], lead: [0, 6, 10], sfx: [15] }, notasBaixo: 'C2', escala: [0, 3, 5, 7, 10] };
      corpo.innerHTML = `<div class="rdo-caixa"><div class="rdo-linha"><button type="button" class="rdo-btn grande" id="rq-play">▶ Tocar</button>${slider('rq-bpm', 'BPM', 60, 200, padr.bpm, 1)}
          <button type="button" class="rdo-btn" id="rq-aleatorio">🎲 Padrão aleatório</button><button type="button" class="rdo-btn" id="rq-limpar">🧹 Limpar</button><button type="button" class="rdo-btn" id="rq-wav" title="Renderiza 2 voltas (OfflineAudioContext) e baixa como WAV">💾 Baixar WAV</button></div>
        <div class="rdo-seq" id="rq-grade" style="margin-top:10px"></div>
        <p class="rdo-dica">Agendamento antecipado: um relógio de 25 ms agenda as notas 100 ms à frente no relógio do próprio áudio — o ritmo não "tropeça" mesmo com a página ocupada. A trilha ✨ Efeito toca o último som do 🎛️ Gerador.</p></div>`;
      const grade = corpo.querySelector('#rq-grade');
      const desenhar = () => { grade.innerHTML = TR.map((t) => `<div class="rdo-dica">${t.rot}</div>` + Array.from({ length: 16 }, (_, i) => `<div class="rdo-passo ${padr.passos[t.id].indexOf(i) >= 0 ? 'on' : ''}" data-t="${t.id}" data-i="${i}"></div>`).join('')).join(''); };
      desenhar();
      grade.onclick = (e) => { const p = e.target.closest('.rdo-passo'); if (!p) return; const l = padr.passos[p.dataset.t], i = +p.dataset.i, k = l.indexOf(i); if (k >= 0) l.splice(k, 1); else l.push(i); p.classList.toggle('on'); gravarJSON('ruidario.seq', padr); };
      const instrumentos = (ctx, dest) => {
        const rev = new (K().Reverb)({ decay: 1.4, wet: 0.15 }, ctx); rev.connect(dest);
        const bumbo = new (K().MembraneSynth)({}, ctx), caixa = new (K().NoiseSynth)({ cor: 'branco', env: { a: 0.001, d: 0.14, s: 0, r: 0.05 }, filtro: { tipo: 'bandpass', freq: 1800, q: 0.8 }, volume: 0.45 }, ctx),
          chimbal = new (K().MetalSynth)({ decaimento: 0.07, volume: 0.12 }, ctx), baixo = new (K().Synth)({ onda: 'sawtooth', env: { a: 0.005, d: 0.15, s: 0.3, r: 0.1 }, filtro: { tipo: 'lowpass', freq: 400, q: 6, env: 2 }, volume: 0.5 }, ctx),
          lead = new (K().Synth)({ onda: 'square', env: { a: 0.01, d: 0.1, s: 0.4, r: 0.2 }, filtro: { tipo: 'lowpass', freq: 1800, q: 1 }, volume: 0.22 }, ctx);
        [bumbo, caixa, chimbal, baixo, lead].forEach((x) => x.connect(rev));
        const sfxBuf = S().buffer(ctx, lerJSON(CHAVE_ULT, null) || st.p);
        return (t, passo) => {
          const i = passo % 16, P = padr.passos, nB = K().midi(padr.notasBaixo);
          if (P.bumbo.indexOf(i) >= 0) bumbo.tocar('C1', t); if (P.caixa.indexOf(i) >= 0) caixa.tocar('16n', t); if (P.chimbal.indexOf(i) >= 0) chimbal.tocar(t, i % 4 === 0 ? 1 : 0.6);
          if (P.baixo.indexOf(i) >= 0) baixo.tocar(K().nomeNota(nB + padr.escala[(i / 2 | 0) % padr.escala.length]), '16n', t);
          if (P.lead.indexOf(i) >= 0) lead.tocar(K().nomeNota(nB + 24 + padr.escala[(i * 3) % padr.escala.length]), '8n', t);
          if (P.sfx.indexOf(i) >= 0) { const s = ctx.createBufferSource(); s.buffer = sfxBuf; s.connect(dest); s.start(t); }
        };
      };
      let ev = null, tick = null;
      const parar = () => { if (ev) ev.cancelar(); ev = null; K().Transport.parar(); clearInterval(tick); grade.querySelectorAll('.agora').forEach((x) => x.classList.remove('agora')); const b = corpo.querySelector('#rq-play'); if (b) b.textContent = '▶ Tocar'; };
      corpo.querySelector('#rq-play').onclick = () => {
        if (ev) { parar(); return; } K().destravar(); K().Transport.bpm = padr.bpm;
        const tocarPasso = instrumentos(K().ctx(), K().saida()); const fila = [];
        ev = K().Transport.repetir((t, p) => { tocarPasso(t, p); fila.push([t, p % 16]); }, '16n'); K().Transport.iniciar();
        tick = setInterval(() => { const ag = K().agora(); let ult = null; while (fila.length && fila[0][0] <= ag) ult = fila.shift(); if (ult) { grade.querySelectorAll('.agora').forEach((x) => x.classList.remove('agora')); grade.querySelectorAll(`[data-i="${ult[1]}"]`).forEach((x) => x.classList.add('agora')); } }, 30);
        corpo.querySelector('#rq-play').textContent = '⏹ Parar';
      };
      const bpm = corpo.querySelector('#rq-bpm'); bpm.oninput = () => { padr.bpm = +bpm.value; bpm.nextElementSibling.textContent = padr.bpm; K().Transport.bpm = padr.bpm; gravarJSON('ruidario.seq', padr); };
      corpo.querySelector('#rq-aleatorio').onclick = () => { TR.forEach((t) => { const dens = { bumbo: 0.25, caixa: 0.15, chimbal: 0.55, baixo: 0.3, lead: 0.2, sfx: 0.06 }[t.id]; padr.passos[t.id] = Array.from({ length: 16 }, (_, i) => i).filter((i) => (t.id === 'bumbo' && i % 4 === 0) || Math.random() < dens); }); desenhar(); gravarJSON('ruidario.seq', padr); };
      corpo.querySelector('#rq-limpar').onclick = () => { TR.forEach((t) => { padr.passos[t.id] = []; }); desenhar(); gravarJSON('ruidario.seq', padr); };
      corpo.querySelector('#rq-wav').onclick = () => {
        const passoS = K().dur('16n', padr.bpm), dur = passoS * 32 + 1.5;
        K().renderizar(dur, (c, dest) => { const f = instrumentos(c, dest); for (let p = 0; p < 32; p++) f(0.05 + p * passoS, p); }).then((b) => K().baixar(K().wav(b), 'ruidario-sequencia.wav')).catch((e) => aviso('Não deu para renderizar: ' + e.message));
      };
      st.limpezas.push(parar);
    }

    // ───── 📦 Banco (estilo howler.js) ─────
    function abaBanco() {
      let banco = lerJSON(CHAVE_BANCO, []);
      if (!banco.length) { banco = S().PRESETS.slice(0, 6).map((x, i) => ({ id: 'ex' + i, nome: x.rot.replace(/^\S+\s/, '') + ' (exemplo)', p: S().presetDe(x.id, 100 + i), vol: 1, rate: 1, pan: 0, loop: false })); gravarJSON(CHAVE_BANCO, banco); }
      const sons = new Map();
      const somDe = (it) => { let s = sons.get(it.id); if (!s) { s = new (K().Som)({ fonte: { sfxr: it.p }, volume: it.vol, rate: it.rate, pan: it.pan, loop: it.loop, pool: +corpo.querySelector('#rb-pool').value || 4 }); sons.set(it.id, s); } return s; };
      const salvar = () => gravarJSON(CHAVE_BANCO, banco);
      corpo.innerHTML = `<div class="rdo-caixa"><div class="rdo-linha"><label class="rdo-dica" title="Quantas cópias do mesmo som podem tocar juntas; passou disso, a mais antiga para (pool de vozes)">Vozes por som <input type="number" id="rb-pool" min="1" max="16" value="4" style="width:56px"></label>
          <button type="button" class="rdo-btn" id="rb-sprite" title="Junta todos os sons do banco num único buffer com um mapa de trechos (sprite) e toca cada um pelo nome">🧩 Tocar como sprite</button>
          <button type="button" class="rdo-btn" id="rb-parar">⏹ Parar tudo</button><button type="button" class="rdo-btn" id="rb-exportar">⬇️ Exportar banco (JSON)</button><button type="button" class="rdo-btn" id="rb-importar">⬆️ Importar</button></div>
        <table class="rdo-tabela" id="rb-tab" style="margin-top:8px"></table><p class="rdo-dica">Cada linha é um som do Gerador. ▶ toca uma nova voz (várias podem soar juntas), ⏸ pausa e ▶ retoma do ponto, ↗/↘ fazem fade de 1 s. Volume, velocidade (rate), pan e loop valem para as vozes tocando e para as próximas.</p></div>`;
      const tab = corpo.querySelector('#rb-tab');
      const desenhar = () => {
        tab.innerHTML = banco.map((it, i) => `<tr data-i="${i}"><td style="width:28%"><input type="text" value="${esc(it.nome)}" data-k="nome" style="width:100%"></td>
          <td><button type="button" class="rdo-btn" data-a="play">▶</button> <button type="button" class="rdo-btn" data-a="pause">⏸</button> <button type="button" class="rdo-btn" data-a="stop">⏹</button> <button type="button" class="rdo-btn" data-a="fin" title="Fade in (1 s)">↗</button> <button type="button" class="rdo-btn" data-a="fout" title="Fade out (1 s)">↘</button></td>
          <td title="Volume"><input type="range" min="0" max="1" step="0.01" value="${it.vol}" data-k="vol" style="width:70px"></td><td title="Velocidade (rate)"><input type="range" min="0.25" max="3" step="0.01" value="${it.rate}" data-k="rate" style="width:70px"></td>
          <td title="Pan (esquerda/direita)"><input type="range" min="-1" max="1" step="0.01" value="${it.pan}" data-k="pan" style="width:70px"></td><td><label class="rdo-dica"><input type="checkbox" data-k="loop" ${it.loop ? 'checked' : ''}> loop</label></td>
          <td><button type="button" class="rdo-btn" data-a="editar" title="Abrir no Gerador">✏️</button> <button type="button" class="rdo-btn" data-a="wav" title="Baixar WAV">💾</button> <button type="button" class="rdo-btn" data-a="del" title="Excluir">🗑️</button></td></tr>`).join('') || '<tr><td class="rdo-dica">Banco vazio — salve sons no 🎛️ Gerador.</td></tr>';
      };
      desenhar();
      tab.onclick = (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return; const i = +b.closest('tr').dataset.i, it = banco[i], s = somDe(it); K().destravar();
        const a = b.dataset.a;
        if (a === 'play') { const pausada = [...s.vozes.values()].find((v) => v.pausada); if (pausada) s.play(pausada.id); else s.play(); }
        else if (a === 'pause') s.pause(); else if (a === 'stop') s.stop();
        else if (a === 'fin') { const id = s.play(); s.fade(0, it.vol, 1000, id); } else if (a === 'fout') s.fade(it.vol, 0, 1000);
        else if (a === 'editar') { st.p = S().limitar(it.p); gravarJSON(CHAVE_ULT, st.p); trocarAba('gerador'); }
        else if (a === 'wav') K().baixar(S().wav(S().gerar(it.p)), (it.nome || 'som').replace(/[^\w-]+/g, '_') + '.wav');
        else if (a === 'del') { s.unload(); sons.delete(it.id); banco.splice(i, 1); salvar(); desenhar(); }
      };
      tab.oninput = (e) => { const k = e.target.dataset.k; if (!k) return; const i = +e.target.closest('tr').dataset.i, it = banco[i], s = somDe(it); const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; it[k] = v;
        if (k === 'vol') s.volume(v); else if (k === 'rate') s.rate(v); else if (k === 'pan') s.pan(v); else if (k === 'loop') s.loop(v); salvar(); };
      tab.onchange = tab.oninput;
      corpo.querySelector('#rb-pool').onchange = () => { sons.forEach((s) => { s.o.pool = +corpo.querySelector('#rb-pool').value || 4; }); };
      corpo.querySelector('#rb-parar').onclick = () => sons.forEach((s) => s.stop());
      corpo.querySelector('#rb-sprite').onclick = () => {
        const c = K().ctx(); if (!c || !banco.length) return; K().destravar();
        const bufs = banco.map((it) => S().buffer(c, it.p)), gap = Math.floor(c.sampleRate * 0.1), total = bufs.reduce((a, b) => a + b.length + gap, 0), sb = c.createBuffer(1, total, c.sampleRate), d = sb.getChannelData(0), sprite = {};
        let o = 0; bufs.forEach((b, i) => { d.set(b.getChannelData(0), o); sprite['s' + i] = [o / c.sampleRate * 1000, b.duration * 1000]; o += b.length + gap; });
        const som = new (K().Som)({ fonte: { buffer: sb }, sprite }); Object.keys(sprite).forEach((k, i) => setTimeout(() => som.play(k), i * 450));
        aviso('Sprite com ' + bufs.length + ' trechos num buffer de ' + sb.duration.toFixed(1).replace('.', ',') + ' s.');
      };
      corpo.querySelector('#rb-exportar').onclick = () => { const t = JSON.stringify(banco); try { navigator.clipboard.writeText(t); aviso('Banco copiado (JSON).'); } catch (e) { raiz.prompt && raiz.prompt('Copie:', t); } };
      corpo.querySelector('#rb-importar').onclick = () => { const t = raiz.prompt ? raiz.prompt('Cole o JSON do banco:') : ''; if (!t) return; try { const v = JSON.parse(t); if (Array.isArray(v)) { banco = banco.concat(v.filter((x) => x && x.p)); salvar(); desenhar(); } } catch (e) { aviso('JSON inválido.'); } };
      st.limpezas.push(() => sons.forEach((s) => s.unload()));
    }

    // ───── 📖 Documentação ─────
    function abaDoc() { corpo.innerHTML = '<div class="rdo-doc">' + ((raiz.RuidarioDocs && raiz.RuidarioDocs.html({ embutido: true })) || '<p>Documentação não carregada.</p>') + '</div>'; if (raiz.RuidarioDocs && raiz.RuidarioDocs.ligar) raiz.RuidarioDocs.ligar(corpo); }

    let avisoT = null;
    function aviso(msg) { let a = raizEl.querySelector('.rdo-aviso'); if (!a) { a = document.createElement('div'); a.className = 'rdo-aviso'; a.style.cssText = 'position:sticky;bottom:0;margin:6px 10px;padding:6px 10px;border-radius:7px;background:#4fc3f7;color:#04212e;font-weight:600'; raizEl.appendChild(a); } a.textContent = msg; clearTimeout(avisoT); avisoT = setTimeout(() => a.remove(), 2600); }
    const api = { raiz: raizEl, aba: trocarAba, estado: st, destruir() { if (st.destruido) return; st.destruido = true; clearInterval(timerMed); st.limpezas.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); } };
    trocarAba(st.aba);
    return api;
  }

  /** Janela modal dentro do app. */
  function abrirJanela(aba) {
    document.getElementById('ruidario-modal')?.remove();
    const m = document.createElement('div'); m.id = 'ruidario-modal'; m.className = 'modal-backdrop'; m.style.zIndex = '10003';
    m.innerHTML = '<div class="modal-sheet" style="max-width:1100px;width:96vw;height:88vh;padding:0;display:flex;flex-direction:column;overflow:hidden"><div style="display:flex;justify-content:flex-end;padding:4px 6px;background:#14161c"><button type="button" class="icon-btn sm" id="ruidario-fechar" title="Fechar">✕</button></div><div id="ruidario-host" style="flex:1;min-height:0"></div></div>';
    document.body.appendChild(m);
    const inst = montar(m.querySelector('#ruidario-host'), { aba });
    const fechar = () => { inst.destruir(); m.remove(); };
    m.querySelector('#ruidario-fechar').onclick = fechar; m.addEventListener('pointerdown', (e) => { if (e.target === m) fechar(); });
    return inst;
  }

  /* programa dos PCs simulados (os 3 sistemas) */
  function registrarNoPC() { if (raiz.OSComum && raiz.OSComum.registrarApp && !registrarNoPC.feito) { registrarNoPC.feito = true; raiz.OSComum.registrarApp('ruidario', { titulo: 'Ruidário', icone: '🎛️', w: 900, h: 600, render(c) { c.style.padding = '0'; c.style.height = '100%'; const inst = montar(c, { compacto: true }); return () => inst.destruir(); } }); } }
  registrarNoPC(); if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', registrarNoPC);

  raiz.Ruidario = { montar, abrirJanela, CSS };
})(typeof window !== 'undefined' ? window : globalThis);
