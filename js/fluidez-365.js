/* js/fluidez-365.js — [365ª, lote 10] TRAVADAS CÍCLICAS DO VER EM 3D (window.Fluidez365)
 *
 * Pedido (verbatim): "O que há de diferente entre o que o renderizador faz entre o 'Modo simples' (da janela 'Ferramentas' do mapa 2D) e o
 * 'Ver em 3D'? No que é apresentado no 'Modo simples', é fluido e sem travar, algo deve ser feito para exibir os objetos no cenário 3D, só que
 * no 'Ver em 3D', sem travar, também. Parace ser fluido por alguns quadros, dá uma travada, depois, fluido por alguns quadros e assim por
 * diante. Alguma coisa cíclica deve estar causando esses travamentos."
 *
 * O QUE FOI MEDIDO (testes/t_trav*.js; nota de pesquisa 241): no Modo simples o desenho é um laço mínimo (caixas, sem lógica por quadro) e
 * quase não cria memória nova. No Ver em 3D, com a câmera andando, o app criava ~4,8 MB de lixo por segundo (~320 KB por quadro); o navegador
 * coletava esse lixo a cada 2–3 s — o padrão "fluido, trava, fluido". Os maiores produtores eram:
 *   1. three.js reavaliando o programa (shader) de cada vidro/transparente de DOIS LADOS duas vezes por quadro: para desenhar esses materiais
 *      em duas passadas o three.js troca material.side e marca needsUpdate = true em todo desenho (getParameters + chave do programa: ~7 MB em
 *      10 s). → aqui: esses materiais passam a ser desenhados numa passada só (material.forceSinglePass), sem reavaliar nada.
 *   2. a colisão da cápsula com as malhas (js/colisao-global.js) criava ~12 vetores por triângulo testado (~14 MB em 10 s) → reescrita sem alocar.
 *   3. o controle dos laços de segundo plano (js/segundo-plano.js) montava uma pilha de chamadas (new Error().stack) a cada quadro de cada laço
 *      → agora por amostragem quando nenhum sistema está desligado.
 *   4. o orçamento de objetos por quadro refazia e ordenava toda a lista a cada 1 s mesmo com a câmera parada (pico periódico) → a decisão
 *      vale até 5 s se a câmera e a lista não mudaram; a cadência do mapa de sombra (1/2/4 quadros) deixou de trocar a cada quadro (histerese).
 *  • 🩺 Configurações 3D › "Fluidez (travadas cíclicas)": medir 10 s no aparelho (quadros, picos, memória criada por segundo, shaders
 *    novos) e a opção "Transparentes de dois lados numa passada só" (padrão ligada; desligada volta ao jeito antigo).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LS = 'fluidez365';
  const cfg = (() => { let c = {}; try { c = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { c = {}; } return Object.assign({ umaPassada: true }, c); })();
  const salvar = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) { /* ignora */ } };

  /* ── 1. transparentes de dois lados numa passada só ── */
  function instalarMaterial() {
    const T = window.THREE; if (!T || !T.Material || T.Material.prototype.__fl365) return !!(T && T.Material && T.Material.prototype.__fl365);
    const P = T.Material.prototype, ob0 = P.onBeforeRender; P.__fl365 = true;
    P.onBeforeRender = function () {
      if (cfg.umaPassada && this.transparent === true && this.side === T.DoubleSide && this.forceSinglePass === false) { this.forceSinglePass = true; this.userData.fl365 = true; }
      else if (!cfg.umaPassada && this.userData && this.userData.fl365) { this.forceSinglePass = false; delete this.userData.fl365; }
      return ob0 ? ob0.apply(this, arguments) : undefined;
    };
    return true;
  }
  if (!instalarMaterial()) { const t = setInterval(() => { if (instalarMaterial()) clearInterval(t); }, 500); }

  /* ── 2. medidor (10 s no aparelho) ── */
  /* [371ª] "além do 'Medir 10 s', deve ter um outro botão 'Medir mais'. Por meio deste botão, deve ser possível fazer um teste com um tempo
     personalizado." — medir(ms, ctl): ctl = { parar:false, progresso(seg) } permite parar antes (o resultado usa o tempo que de fato passou). */
  async function medir(ms, ctl) {
    ms = ms || 10000; const V = window.View3D, E = V && V._engine; if (!E || !E.renderer) return { erro: 'Abra o Ver em 3D para medir.' };
    const fr = [], mem = [], t0 = performance.now(), pr0 = (E.renderer.info.programs || []).length, temMem = !!(performance.memory && performance.memory.usedJSHeapSize);
    let ult = t0, seg = -1; await new Promise((res) => { const loop = (t) => { fr.push(t - ult); ult = t; if (temMem) mem.push(performance.memory.usedJSHeapSize); const dt = performance.now() - t0;
      if (ctl && ctl.progresso && Math.floor(dt / 1000) !== seg) { seg = Math.floor(dt / 1000); try { ctl.progresso(seg); } catch (e) { /* ignora */ } }
      if (dt < ms && !(ctl && ctl.parar)) requestAnimationFrame(loop); else res(); }; requestAnimationFrame(loop); });
    if (ctl && ctl.parar) ms = Math.max(1, performance.now() - t0);
    const s = fr.slice(2).sort((a, b) => a - b), med = s[s.length >> 1] || 0, picos = fr.filter((d) => d > Math.max(med * 2, med + 12)).length;
    let aloc = 0, gcs = 0; for (let i = 1; i < mem.length; i++) { const d = mem[i] - mem[i - 1]; if (d > 0) aloc += d; else if (d < -1048576) gcs++; }
    return { segundos: +(ms / 1000).toFixed(1), quadros: fr.length, fps: Math.round(fr.length * 1000 / ms), p50: Math.round(med), p95: Math.round(s[Math.floor(s.length * 0.95)] || 0), max: Math.round(s[s.length - 1] || 0), picos,
      memoriaMBs: temMem ? +(aloc / 1048576 / (ms / 1000)).toFixed(2) : null, coletas: temMem ? gcs : null, shadersNovos: (E.renderer.info.programs || []).length - pr0, umaPassada: cfg.umaPassada };
  }
  function texto(r) {
    if (r.erro) return r.erro;
    return r.fps + ' fps · quadro típico ' + r.p50 + ' ms · 95 % até ' + r.p95 + ' ms · pior ' + r.max + ' ms · ' + r.picos + ' picos (quadro > 2× o típico)'
      + (r.memoriaMBs != null ? ' · memória nova ' + String(r.memoriaMBs).replace('.', ',') + ' MB/s · ' + r.coletas + ' coletas de lixo' : '') + ' · shaders novos: ' + r.shadersNovos
      + (r.picos > r.segundos * 2 ? ' — há travadas cíclicas: experimente baixar sombras/limite de objetos ou desligar a resolução adaptativa.' : ' — ritmo estável.');
  }

  /* ── 3. seção nas Configurações 3D ── */
  function secao() {
    const sh = [...document.querySelectorAll('.mapconfig-sheet')].filter((x) => x.isConnected && !x.classList.contains('mapconfig-sheet--2d')).pop(); if (!sh || sh.querySelector('#mc-flu365')) return;
    const alvo = sh.querySelector('#mc-sec-shaders-oclusao') || sh.querySelector('#mc-ui363 > div'); if (!alvo) return;
    const d = document.createElement('div'); d.id = 'mc-flu365'; d.style.cssText = 'margin-top:8px';
    d.innerHTML = '<div class="t" style="font-weight:700">🩺 Fluidez (travadas cíclicas)</div><span class="d" style="display:block;margin:2px 0 4px;font-size:12px;opacity:.85">"Fluido por alguns quadros, trava, fluido de novo": quase sempre é memória jogada fora a cada quadro (o navegador para para recolher) ou uma tarefa que se repete. Meça aqui no seu aparelho.</span>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-flu365="uma"' + (cfg.umaPassada ? ' checked' : '') + '> Transparentes de dois lados (vidros) numa passada só — mais fluido (padrão)</label>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn secondary sm" data-flu365="medir">⏱ Medir 10 s</button><button type="button" class="btn secondary sm" data-flu371="mais" title="Escolher quanto tempo medir (de 1 s a 60 min) e poder parar antes">⏱ Medir mais…</button><span data-flu365r style="font-size:12px;opacity:.9;flex:1 1 100%"></span></div>'
      + '<div data-flu371-box style="display:none;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px;font-size:12.5px">Medir por <input type="number" data-flu371="v" min="1" max="3600" step="1" value="' + mais.v + '" style="width:76px"> <select data-flu371="un"><option value="s"' + (mais.un === 's' ? ' selected' : '') + '>segundos</option><option value="min"' + (mais.un === 'min' ? ' selected' : '') + '>minutos</option></select>'
      + '<button type="button" class="btn sm" data-flu371="ir">▶ Medir</button><button type="button" class="btn secondary sm" data-flu371="parar" disabled title="Para agora; o resultado vale para o tempo medido até aqui">⏹ Parar</button></div>';
    alvo.appendChild(d);
  }
  document.addEventListener('change', (e) => { const t = e.target; if (!t || !t.dataset || t.dataset.flu365 !== 'uma') return; e.stopPropagation(); cfg.umaPassada = t.checked; salvar(); }, true);
  document.addEventListener('click', async (e) => { const b = e.target.closest && e.target.closest('[data-flu365="medir"]'); if (!b) return; e.stopPropagation(); const out = b.parentElement.querySelector('[data-flu365r]'); b.disabled = true; out.textContent = 'medindo 10 s… (não mexa nas configurações; ande ou olhe em volta se quiser)'; const r = await medir(10000); out.textContent = texto(r); b.disabled = false; }, true);
  /* [371ª] ⏱ Medir mais…: tempo personalizado (guardado em localStorage medirMais371), com contagem e ⏹ Parar */
  const mais = (() => { try { const j = JSON.parse(localStorage.getItem('medirMais371') || 'null'); if (j && +j.v > 0) return { v: +j.v, un: j.un === 'min' ? 'min' : 's' }; } catch (e) { /* ignora */ } return { v: 30, un: 's' }; })();
  let ctl371 = null;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('[data-flu371]'); if (!b || b.tagName !== 'BUTTON') return; e.stopPropagation();
    const raiz = b.closest('#mc-flu365'); if (!raiz) return; const box = raiz.querySelector('[data-flu371-box]'), out = raiz.querySelector('[data-flu365r]');
    if (b.dataset.flu371 === 'mais') { const ab = box.style.display === 'none'; box.style.display = ab ? 'flex' : 'none'; if (ab) { const i = box.querySelector('[data-flu371="v"]'); i && i.focus(); } return; }
    if (b.dataset.flu371 === 'parar') { if (ctl371) ctl371.parar = true; return; }
    if (b.dataset.flu371 === 'ir') {
      if (ctl371) return; const un = box.querySelector('[data-flu371="un"]').value === 'min' ? 'min' : 's'; let v = +String(box.querySelector('[data-flu371="v"]').value).replace(',', '.');
      if (!(v > 0)) v = 30; const ms = Math.max(1000, Math.min(3600000, v * (un === 'min' ? 60000 : 1000))); mais.v = v; mais.un = un; try { localStorage.setItem('medirMais371', JSON.stringify(mais)); } catch (er) { /* ignora */ }
      const tot = Math.round(ms / 1000), bts = raiz.querySelectorAll('[data-flu365="medir"],[data-flu371="ir"],[data-flu371="mais"]'), par = box.querySelector('[data-flu371="parar"]');
      bts.forEach((x) => { x.disabled = true; }); par.disabled = false;
      const fmt = (s) => (s >= 60 ? Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s' : s + ' s');
      ctl371 = { parar: false, progresso: (s) => { const t = 'medindo… ' + fmt(s) + ' de ' + fmt(tot) + ' (⏹ Parar encerra e mostra o resultado até aqui)'; if (out.textContent !== t) out.textContent = t; } };
      let r; try { r = await medir(ms, ctl371); } finally { const parou = ctl371 && ctl371.parar; ctl371 = null; bts.forEach((x) => { x.disabled = false; }); par.disabled = true; if (r) out.textContent = (parou ? '⏹ parado em ' + fmt(Math.round(r.segundos)) + ': ' : '') + texto(r); }
    }
  }, true);
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
  window.Fluidez365 = { medir, texto, cfg, instalarMaterial };
})();
