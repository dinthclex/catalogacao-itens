/* ============================================================================================================================================
 * js/preparo-375.js — [375ª rodada, lote A] "🧊 PREPARANDO O 3D…" (window.Preparo375) — substitui o cartão da 374ª A
 *
 * Pedidos (verbatim):
 *  • "Até que a tela deixe de ficar preta, deve aparecer alguma informação sobre o que está acontecendo. Apenas, enquanto a tela estiver preta.
 *    Deve ser configurável, aparecer isso nas 'configurações 3D'."
 *  • "Certifique-se de que os valores [...] estão sendo atualizados corretamente e coerentemente e não ficam parados. Também verifique se [...]
 *    não fica ativa 'para sempre', ou seja, não tem uma conclusão e, então, ela é fechada automaticamente."
 *  • "Deve ser possível, definir se fica o fundo escurecido e a posição da janelinha."
 *  • "[...] deve aparecer logo de imediato, sem esperar algum tempo. Certifique-se de que ela não fica travada em alguma parte e vai até o final."
 *
 * Causa do cartão preso (reproduzida no IF-mapa: "22 %, 0 de 2.050 peças" sem fim): a conta usava a fila INTEIRA do carregamento do cenário.
 * Num mapa grande essa fila nunca esvazia, porque guarda também as peças além do raio de carga, que só são montadas quando a câmera chega perto.
 * Agora só conta o que falta dentro do raio (SceneStreamer.info().perto).
 * Causa do atraso: o cartão só era criado por um temporizador, depois de o 3D já ter sido montado (a parte que congela a página) + 0,6 s.
 *
 * O que faz: App.openView3D chama Preparo375.abrir() e espera UM quadro ser pintado antes do trabalho pesado. A faixa que corre dentro da barra
 * é uma animação só de `transform`: continua andando mesmo com a página ocupada. Fecha quando a tela deixa de ser preta (padrão), ou quando
 * tudo foi montado e assado; e SEMPRE fecha se nada avançar por 8 s ou depois de 2 min.
 * Configuração: preparo375 = { quando: 'preto' | 'tudo' | 'nunca', fundo: true|false, pos: 'centro' | 'topo' | 'baixo' | 'dir' | 'esq' }.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Preparo375) return;
  const PAD = { quando: 'preto', fundo: true, pos: 'centro' };
  const cfg = () => { let c = Object.assign({}, PAD, ((window.MapConfig && MapConfig._cache) || {}).preparo375 || {}); try { if (localStorage.getItem('preparo374') === '0') c.quando = 'nunca'; } catch (e) { /* ignora */ } return c; };
  const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
  const POS = { centro: ['center', 'center'], topo: ['flex-start', 'center'], baixo: ['flex-end', 'center'], dir: ['flex-end', 'flex-end'], esq: ['flex-end', 'flex-start'] };
  let el = null, t0 = 0, maxPct = 0, ultTxt = '', ultPct = -1, tempo = 0, marca = '', tMarca = 0, prontoDesde = 0, motor = null;

  function estilo() {
    if (document.getElementById('preparo375-css')) return; const s = document.createElement('style'); s.id = 'preparo375-css';
    s.textContent = '#preparo375{position:fixed;z-index:55;display:flex;pointer-events:none;box-sizing:border-box;padding:14px;transition:opacity .3s}'
      + '#preparo375.fundo{background:rgba(2,6,23,.88)}'
      + '#preparo375 .cx{pointer-events:auto;min-width:280px;max-width:min(440px,90%);background:rgba(15,23,42,.96);border:1px solid rgba(96,165,250,.5);border-radius:12px;padding:16px 18px;color:#e2e8f0;font:13px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45)}'
      + '#preparo375 .tr{position:relative;height:10px;background:#1e293b;border-radius:6px;overflow:hidden}'
      + '#preparo375 .ba{height:100%;width:100%;transform-origin:0 0;transform:scaleX(0);background:linear-gradient(90deg,#2563eb,#60a5fa);transition:transform .3s}'
      + '#preparo375 .fx{position:absolute;inset:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:preparo375 1.4s linear infinite;will-change:transform}'
      + '@keyframes preparo375{from{transform:translateX(-100%)}to{transform:translateX(340%)}}';
    document.head.appendChild(s);
  }
  function criar() {
    estilo(); const c = cfg(), p = POS[c.pos] || POS.centro;
    el = document.createElement('div'); el.id = 'preparo375'; el.classList.toggle('fundo', c.fundo !== false); el.style.alignItems = p[0]; el.style.justifyContent = p[1];
    if (c.pos === 'topo') el.style.paddingTop = '64px'; if (c.pos === 'baixo' || c.pos === 'dir' || c.pos === 'esq') el.style.paddingBottom = '84px';
    el.innerHTML = '<div class="cx" role="status" aria-live="off"><div style="font-weight:600;font-size:14px;margin-bottom:10px">🧊 Preparando o 3D…</div>'
      + '<div class="tr"><div class="ba"></div><div class="fx"></div></div>'
      + '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:6px"><span data-t style="opacity:.9">Abrindo o 3D…</span><b data-p>0 %</b></div>'
      + '<div data-d style="margin-top:6px;font-size:11.5px;opacity:.7;min-height:1.2em">lendo o mapa e ligando a placa de vídeo</div>'
      + '<button type="button" data-v class="btn secondary sm" style="margin-top:10px">👁 Ver o cenário enquanto prepara</button></div>';
    el.querySelector('[data-v]').addEventListener('click', (e) => { e.stopPropagation(); fechar(); });
    document.body.appendChild(el); encaixar();
  }
  /** cobre só a área da tela do 3D (o cabeçalho e o rodapé continuam à mostra) */
  function encaixar() {
    if (!el) return; const v = (window.View3D && View3D._container) || document.getElementById('view'); const r = v && v.getBoundingClientRect();
    const k = r && r.width > 40 && r.height > 40 ? [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.width), Math.min(innerHeight - Math.max(0, r.top), r.height)] : [0, 0, innerWidth, innerHeight];
    const t = k.map(Math.round).join(); if (el._k === t) return; el._k = t; el.style.left = k[0] + 'px'; el.style.top = k[1] + 'px'; el.style.width = k[2] + 'px'; el.style.height = k[3] + 'px';
  }
  function fechar() { clearInterval(tempo); tempo = 0; if (!el) return; const x = el; el = null; x.style.opacity = '0'; setTimeout(() => x.remove(), 320); }

  /** o que falta: { pct, txt, det, acabou, visivel } — visivel = o 3D já desenhou alguma coisa (a tela não está mais preta) */
  function estado(E) {
    let tot = 0, feitos = 0, perto = 0;
    try { const i = window.SceneStreamer && SceneStreamer.info ? SceneStreamer.info(E) : null; if (i && i.usar) { feitos = i.feitos || 0; perto = i.perto || 0; tot = feitos + perto; } } catch (e) { /* ignora */ }
    /* [378ª] os prédios de peças têm fila própria (o andar da câmera entra aos poucos) */
    try { const a = window.CullingPredial && CullingPredial.andamento ? CullingPredial.andamento(E) : null; if (a && a.faltam) { feitos += a.montadas; perto += a.faltam; tot = feitos + perto; } } catch (e) { /* ignora */ }
    const AS = window.Assador, cel = (AS && AS.estat && AS.estat.celulas) || 0, pend = AS ? (AS._pend372 || 0) : 0, folhas = (AS && AS.estat && AS.estat.folhas) || 0, ass = (AS && AS.estat && AS.estat.assados) || 0;
    const agora = performance.now(), R = E.renderer && E.renderer.info && E.renderer.info.render, quadros = R ? R.frame : 0;
    const visivel = !!E._ready && quadros >= 2 && (!perto || R.triangles > 1500 || (quadros >= 4 && feitos > 40));   /* [378ª] com a resolução reduzida a última passada é só a cópia para a tela (2 triângulos) */
    /* células que o 🔥 Assar não consegue fundir ficam "pendentes" sem fim: a etapa acaba quando nenhuma célula nova foi fundida há 1,5 s */
    if (ass !== estado._a) { estado._a = ass; estado._t = agora; }
    const parado = !pend || agora - (estado._t || 0) > 1500, acabou = !!E._ready && quadros >= 2 && !perto && parado;
    const pM = tot ? feitos / tot : (E._ready ? 1 : 0), pA = perto ? 0 : (pend && !parado ? cel / Math.max(1, cel + pend) : 1);
    let txt = '✔ Pronto', det = '';
    if (!E._ready) { txt = 'Iniciando o 3D…'; det = 'criando a cena'; }
    else if (perto) { txt = '🧱 Montando o cenário'; det = fmt(feitos) + ' de ' + fmt(tot) + ' peças em volta da câmera'; }
    else if (!parado) { txt = '🔥 Assando (fundindo as peças paradas)'; det = 'célula ' + fmt(cel + 1) + ' de ' + fmt(cel + pend) + ' · ' + fmt(folhas) + ' peças fundidas'; }
    else if (quadros < 2) { txt = 'Desenhando o primeiro quadro…'; }
    return { pct: acabou ? 100 : !E._ready ? 10 : quadros < 2 && !perto ? 20 : Math.round(20 + 79 * (pM * 0.6 + pA * 0.4)), txt, det, acabou, visivel, chave: feitos + '|' + perto + '|' + cel + '|' + ass + '|' + quadros };
  }
  function passo() {
    try {
      if (!el) { clearInterval(tempo); tempo = 0; return; }
      encaixar(); const c = cfg(), V = window.View3D, E = V && V._engine, agora = performance.now();
      if (!E || E === motor) { if (agora - t0 > 60000) fechar(); return; }   /* o 3D ainda está sendo criado */
      if (!document.body.classList.contains('view3d-aberto')) { fechar(); return; }
      const s = estado(E); if (s.chave !== marca) { marca = s.chave; tMarca = agora; }
      if (s.acabou) { if (!prontoDesde) prontoDesde = agora; } else prontoDesde = 0;
      maxPct = Math.max(maxPct, s.acabou ? 100 : Math.min(99, s.pct));   /* a barra não volta para trás */
      if (maxPct !== ultPct) { ultPct = maxPct; el.querySelector('.ba').style.transform = 'scaleX(' + maxPct / 100 + ')'; el.querySelector('[data-p]').textContent = maxPct + ' %'; }
      const t = s.txt + '|' + s.det; if (t !== ultTxt) { ultTxt = t; el.querySelector('[data-t]').textContent = s.txt; el.querySelector('[data-d]').textContent = s.det; }
      if ((c.quando === 'preto' && s.visivel) || (prontoDesde && agora - prontoDesde > 500) || agora - tMarca > 8000 || agora - t0 > 120000) fechar();
    } catch (e) { fechar(); }
  }
  /** chamado por App.openView3D antes do trabalho pesado; resolve depois que o cartão foi PINTADO (ou em 120 ms, com a aba escondida) */
  function abrir() {
    if (cfg().quando === 'nunca') return Promise.resolve();
    if (el) el.remove(); el = null; t0 = tMarca = performance.now(); maxPct = 0; ultPct = -1; ultTxt = ''; marca = ''; prontoDesde = 0; motor = (window.View3D && View3D._engine) || null;
    criar(); clearInterval(tempo); tempo = setInterval(passo, 150);
    return new Promise((ok) => { const f = setTimeout(ok, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(f); ok(); }, 0)); });
  }

  /* ───────── Configurações 3D › 🧊 Preparando o 3D ───────── */
  function secao(sh) {
    if (sh.querySelector('#mc-preparo375')) return; const c = cfg(), s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-preparo375';
    const op = (v, t, a) => '<option value="' + v + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>';
    s.innerHTML = '<h4>🧊 Preparando o 3D</h4><span class="d" style="display:block;margin-bottom:6px">Janelinha com a barra e a etapa (montar, assar) que aparece no clique de "Ver em 3D". Fecha sozinha; se nada avançar por 8 segundos, também fecha.</span>'
      + '<div style="display:grid;grid-template-columns:1fr minmax(150px,220px);gap:6px 10px;align-items:center;font-size:13px">'
      + '<label for="mc-prep375-q">Quando mostrar</label><select id="mc-prep375-q">' + op('preto', 'Só enquanto a tela está preta (padrão)', c.quando) + op('tudo', 'Até terminar de montar e assar', c.quando) + op('nunca', 'Não mostrar', c.quando) + '</select>'
      + '<label for="mc-prep375-p">Posição</label><select id="mc-prep375-p">' + op('centro', 'No centro (padrão)', c.pos) + op('topo', 'Em cima', c.pos) + op('baixo', 'Embaixo', c.pos) + op('dir', 'Canto inferior direito', c.pos) + op('esq', 'Canto inferior esquerdo', c.pos) + '</select></div>'
      + '<label style="display:block;margin-top:8px;font-size:13px"><input type="checkbox" id="mc-prep375-f"' + (c.fundo !== false ? ' checked' : '') + '> Fundo escurecido (padrão: ligado)</label>'
      + '<button type="button" class="btn secondary sm" data-ver style="margin-top:8px">👁 Ver como fica (3 s)</button>';
    const ref = sh.querySelector('#mc-fov374'); if (ref) ref.parentNode.insertBefore(s, ref); else sh.appendChild(s);
    const q = s.querySelector('#mc-prep375-q'), p = s.querySelector('#mc-prep375-p'), f = s.querySelector('#mc-prep375-f'), ver = s.querySelector('[data-ver]');
    const apagar = () => { const n = q.value === 'nunca';[p, f, ver].forEach((x) => { x.disabled = n; }); p.previousElementSibling.style.opacity = f.parentNode.style.opacity = n ? .45 : 1; };
    const gravar = () => { try { localStorage.removeItem('preparo374'); } catch (e) { /* ignora */ } MapConfig.set({ preparo375: { quando: q.value, pos: p.value, fundo: f.checked } }); apagar(); };
    [q, p, f].forEach((x) => x.addEventListener('change', gravar)); apagar();
    ver.addEventListener('click', () => { if (el) el.remove(); criar(); const e0 = el; e0.style.zIndex = 100000; e0.querySelector('.ba').style.transform = 'scaleX(.4)'; e0.querySelector('[data-p]').textContent = '40 %'; e0.querySelector('[data-t]').textContent = '🧱 Montando o cenário'; e0.querySelector('[data-d]').textContent = 'exemplo'; setTimeout(() => { if (el === e0) fechar(); }, 3000); });
  }
  (function gancho(k) { if (!document.body) { setTimeout(() => gancho(k + 1), 50); return; }
    new MutationObserver((ms) => { if (!ms.some((m) => m.addedNodes.length)) return; document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => { let n = 0; const tentar = () => { if (sh.querySelector('#mc-fov374') || n++ > 20) secao(sh); else setTimeout(tentar, 150); }; if (!sh.querySelector('#mc-preparo375')) tentar(); }); }).observe(document.body, { childList: true });
  })(0);

  window.Preparo375 = { abrir, fechar, cfg };
  if (window.App374) App374.preparo = { estado: () => { const E = window.View3D && View3D._engine; return E ? estado(E) : null; }, visivel: () => !!el,
    /* [375ª A] ainda preparando? (o cartão pode ter fechado antes: ele some quando a tela deixa de ser preta) — usado pelo aviso de fps baixo */
    preparando: () => { const E = window.View3D && View3D._engine; if (!E) return false; if (E._prep375 === undefined) E._prep375 = performance.now(); if (E._prep375 === 0) return false; const s = estado(E); if (s.acabou || performance.now() - E._prep375 > 120000) { E._prep375 = 0; return false; } return true; } };
})();
