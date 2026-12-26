/* js/aviso-graficos-375.js — [375ª rodada, lote 4] AVISO "ONDE FICAM OS CONTROLES DOS GRÁFICOS" AO ENTRAR NO 3D (window.AvisoGraficos375).
 *
 * Pedido (verbatim): "na seção 'Desempenho 3D', em alguma parte, deve ter um controle para exibir uma notificação sobre os controles dos gráficos
 * do app. Também, um contador, por carregamento da página [...] Dentre as opções deve estar: sempre exibir, não exibir ou exibir por uma
 * quantidade de vezes (configurável). Por padrão, deve ficar por quantidade (7x) [...] (até retornar às configurações de fábrica ou reiniciar o
 * contador nas 'configurações 3D'). A notificação deve ter um botão que leva para as configurações 3D, na parte de configurações dos gráficos do
 * app ou ter um botão que leva para a janela do botão '⚡ Desempenho'."
 *
 * O que faz: na primeira entrada no Ver em 3D de cada carregamento da página mostra um cartão com os dois botões; conta 1 por carregamento.
 * Fica em MapConfig.avisoGraficos375 { modo: 'vezes'|'sempre'|'nunca', n: 7, vistos } — voltar à fábrica zera o contador.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.AvisoGraficos375) return;
  const C = () => (window.MapConfig && MapConfig._cache) || {}, cfg = () => Object.assign({ modo: 'vezes', n: 7, vistos: 0 }, C().avisoGraficos375 || {});
  const gravar = (p) => MapConfig.set({ avisoGraficos375: Object.assign(cfg(), p) });
  let feito = false, el = null, POS = null, preso = false;
  const deve = () => { const c = cfg(); return c.modo === 'sempre' || (c.modo === 'vezes' && c.vistos < c.n); };
  function css() {
    if (document.getElementById('avg375-css')) return; const s = document.createElement('style'); s.id = 'avg375-css';
    s.textContent = '#aviso-graf375{position:fixed;left:50%;bottom:190px;transform:translateX(-50%);z-index:10080;width:min(430px,calc(100vw - 24px));background:rgba(20,22,26,.96);color:#e8ecf2;border:1px solid rgba(96,165,250,.6);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px;font-size:13px;line-height:1.4}'
      + '#aviso-graf375 [data-pega]{cursor:move;touch-action:none;user-select:none;display:block;padding-right:26px}#aviso-graf375.movida{transform:none;bottom:auto}#aviso-graf375 .bt{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#aviso-graf375 .x{position:absolute;right:6px;top:6px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:14px;line-height:1;padding:4px}#aviso-graf375 small{opacity:.75}';
    document.head.appendChild(s);
  }
  const fechar = () => { if (el) { el.remove(); el = null; } };
  const cartaoFps = () => { const q = document.querySelector('.otf-card'); return !!(q && q.offsetParent !== null || q && getComputedStyle(q).position === 'fixed' && getComputedStyle(q).display !== 'none'); };
  async function irConfig() {
    fechar(); const V = window.View3D; try { if (!document.querySelector('.mapconfig-sheet')) await MapConfig.open(V && V._map, { context: '3d' }); } catch (e) { return; }
    setTimeout(() => { const s = document.getElementById('mc-res-mode'); if (s) (s.closest('.mapconfig-section') || s).scrollIntoView({ block: 'start' }); }, 600);
  }
  function mostrar() {
    css(); fechar(); const c = cfg(); el = document.createElement('div'); el.id = 'aviso-graf375'; el.setAttribute('role', 'status');
    const resta = c.modo === 'vezes' ? 'Aviso ' + Math.min(c.n, c.vistos) + ' de ' + c.n + '.' : '';
    el.innerHTML = '<button type="button" class="x" title="Fechar" aria-label="Fechar">✕</button><b data-pega title="Arraste para mover">🎮 Gráficos do Ver em 3D</b><div>Se o cenário estiver lento ou com pouca nitidez, ajuste resolução, limites por quadro, neblina e texturas.</div>'
      + '<div class="bt"><button type="button" class="btn sm" data-a="d">⚡ Desempenho</button><button type="button" class="btn sm secondary" data-a="c">⚙️ Configurações 3D</button><button type="button" class="btn sm secondary" data-a="n" title="Pode ser religado em Configurações 3D › Desempenho 3D">Não mostrar mais</button></div><small>' + resta + '</small>';
    ['pointerdown', 'mousedown', 'dblclick', 'wheel'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'd') { fechar(); if (window.DesempenhoRapido354) DesempenhoRapido354.abrir(); } else if (b.dataset.a === 'c') irConfig(); else { if (b.dataset.a === 'n') gravar({ modo: 'nunca' }); fechar(); } });
    document.body.appendChild(el);
    /* [376ª] "Sobre a janela '🎮 Gráficos do Ver em 3D' [...], deve ser possível movê-la." — arrasta pelo título, sem sair da tela; a posição vale até recarregar */
    { const j = el, pega = j.querySelector('[data-pega]'); let d = null; const por = (x, y) => { POS = { x: Math.max(0, Math.min(innerWidth - j.offsetWidth, x)), y: Math.max(0, Math.min(innerHeight - j.offsetHeight, y)) }; j.classList.add('movida'); j.style.left = POS.x + 'px'; j.style.top = POS.y + 'px'; }; if (POS) por(POS.x, POS.y);
      pega.addEventListener('pointerdown', (e) => { if (e.button) return; const r = j.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; pega.setPointerCapture(e.pointerId); e.preventDefault(); });
      pega.addEventListener('pointermove', (e) => { if (d) { por(e.clientX - d.x, e.clientY - d.y); preso = true; } }); ['pointerup', 'pointercancel'].forEach((t) => pega.addEventListener(t, () => { d = null; preso = false; })); }
    const meu = el; let t = 14000; const iv = setInterval(() => { if (el !== meu || !meu.isConnected) { clearInterval(iv); return; } if (!document.body.classList.contains('view3d-aberto') || document.querySelector('.modal-backdrop')) { fechar(); return; }
      /* [378ª] em janela pequena os dois cartões ficavam um em cima do outro no meio da cena: com o de FPS baixo aberto, este espera (sem gastar o tempo dele) */
      const outro = cartaoFps(); meu.style.display = outro ? 'none' : ''; if (outro) return; if (!preso && !meu.matches(':hover') && !document.hidden) t -= 500; if (t <= 0) fechar(); }, 500);
  }
  /* na primeira entrada no 3D deste carregamento, quando a cena já está desenhada e sem outra janela na frente */
  setInterval(() => {
    if (feito || !window.MapConfig || !MapConfig._cache || !document.body.classList.contains('view3d-aberto')) return; const V = window.View3D, E = V && V._engine; if (!E || !E._ready) return;
    if (document.querySelector('.modal-backdrop,.mapconfig-sheet,#prep-3d-375,.prep3d') || document.hidden || cartaoFps()) return;
    if (window.RenderSoft378 && RenderSoft378.avisou) { feito = true; return; }   /* [378ª] um aviso por vez: o das opções para PC sem placa de vídeo já saiu agora */
    feito = true; if (!deve()) return; const c = cfg(); gravar({ vistos: c.vistos + 1 }).then(() => mostrar());
  }, 700);
  function secao() {
    const ref = document.getElementById('mc-selo-sem-adapt346'); if (!ref || document.getElementById('mc-avisograf375')) return; const lb = ref.closest('label') || ref, c = cfg();
    const d = document.createElement('div'); d.id = 'mc-avisograf375'; d.className = 'field'; d.style.marginTop = '10px';
    d.innerHTML = '<label class="field" title="Um cartão com dois botões (⚡ Desempenho e Configurações 3D) na primeira entrada no Ver em 3D de cada carregamento da página."><span class="lbl">Aviso dos controles gráficos ao entrar no 3D</span><select data-a375="modo"><option value="vezes">Mostrar por uma quantidade de vezes</option><option value="sempre">Mostrar sempre</option><option value="nunca">Não mostrar</option></select></label>'
      + '<div data-w style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px;font-size:12.5px"><label>Vezes <input type="number" data-a375="n" min="1" max="999" step="1" style="width:70px"></label><span data-cont></span><button type="button" class="btn sm secondary" data-zerar>↺ Reiniciar o contador</button></div>';
    lb.after(d); const q = (s) => d.querySelector(s);
    const pinta = () => { const k = cfg(), on = k.modo === 'vezes'; if (document.activeElement !== q('select')) q('select').value = k.modo; if (document.activeElement !== q('input')) q('input').value = k.n; q('[data-cont]').textContent = 'mostrado em ' + Math.min(k.vistos, k.n) + ' de ' + k.n + ' carregamentos'; const w = q('[data-w]'); w.classList.toggle('mc-desabilitado', !on); q('input').disabled = !on; q('[data-zerar]').disabled = !on || !k.vistos; };
    void c; pinta(); const iv = setInterval(() => { if (!d.isConnected) { clearInterval(iv); return; } pinta(); }, 800);
    d.addEventListener('change', async (e) => { const k = e.target.dataset.a375; if (!k) return; await gravar({ [k]: k === 'n' ? Math.max(1, Math.min(999, Math.round(+e.target.value) || 7)) : e.target.value }); e.target.blur(); pinta(); });
    q('[data-zerar]').addEventListener('click', async (e) => { e.preventDefault(); await gravar({ vistos: 0 }); pinta(); });
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 600);
  window.AvisoGraficos375 = { cfg, mostrar, irConfig, deve };
})();
