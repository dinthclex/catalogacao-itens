/* =====================================================================================================================
 * js/os-simulators/os-375.js — [375ª J] COMPORTAMENTOS DE JANELA, BARRA DE TAREFAS E ÁREA DE TRABALHO DOS PCs SIMULADOS
 *
 * Pedido (trechos literais):
 *  • "Ao se clicar e arrastar uma das janela do sistema simulado, pela barra de títulos, ela deve voltar a ficar no tamanho não maximizado e
 *    continuar sendo arrastada. Quando não maximizada, ao se clicar e arrastar a janela, pela barra de títulos até encostar no topo da tela, se
 *    soltar, ela deve ficar maximizada. […] deve ser feita uma animação indicando que a janela ficará maximizada […] Se […] desencostar do
 *    topo da janela, então, o destaque é desfeito e a janela não é maximizada, apenas reposicionada."
 *  • "Sobre a janela do explorador de arquivo, mesmo ao ser fechada, quando for ativada novamente, deve ficar com as dimensões e posição
 *    definidas, quando foi fechada."
 *  • "Os botões do canto inferior direito (da barra de tarefas) devem ser funcionais. Os botões de rede, som e hora e data (aparecendo a hora
 *    e data e um calendário interativo)."
 *  • "Na área de trabalho, assim como nas janelas, deve ser possível fazer a seleção por meio do retângulo de seleção."
 *  • "deve ser possível se ligar dispositivos (como PENDRIVEs e dispositivos de armazenamento como HD e SSD)."
 *
 * Causas: o arraste da barra de títulos saía na primeira linha quando a janela estava maximizada; o fechamento não guardava a geometria; rede,
 * som e relógio eram só texto (sem clique); a área vazia não tratava o mousedown; e só um pendrive do cenário 3D virava unidade.
 *
 * O que faz: OS375.criar(A) devolve, para cada sistema aberto, { arrastar(e, j), guardar(j), geometria(app), semJanela(), piscar(el), … }.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.OS375) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const CSS = `
.prev375{position:absolute;z-index:99;border-radius:8px;background:rgba(120,180,255,.28);border:2px solid rgba(190,220,255,.9);box-shadow:0 0 30px rgba(120,180,255,.45);pointer-events:none;transition:left .2s ease-out,top .2s ease-out,width .2s ease-out,height .2s ease-out,opacity .16s}
.jan.voa375{transition:left .16s ease-out,top .16s ease-out,width .16s ease-out,height .16s ease-out}
.ret375{position:absolute;z-index:3000;border:1px solid #2f7fd8;background:rgba(80,150,235,.25);pointer-events:none}
.ico.sel{outline:1px solid rgba(190,220,255,.8)}#icones.inativo375 .ico.sel{background:transparent!important}
.pisca375{opacity:0!important}
#barra .tray span#tray-rede,#barra .tray span#tray-som,#barra .tray span#tray-usb:not(:empty),#barra #tray-hora{cursor:pointer;padding:3px 6px;border-radius:5px}
#barra .tray span#tray-rede:hover,#barra .tray span#tray-som:hover,#barra .tray span#tray-usb:not(:empty):hover,#barra #tray-hora:hover,#barra .on375{background:rgba(255,255,255,.2)}
.pop375{position:absolute;z-index:6500;width:340px;max-height:600px;overflow:auto;padding:14px 16px;border-radius:9px;background:#f7f9fc;color:#1d2330;border:1px solid #c4ccd8;box-shadow:0 12px 36px rgba(0,0,0,.45);font-size:13px;animation:sobe375 .14s ease-out}
@keyframes sobe375{from{opacity:0;transform:translateY(10px)}}
#raiz.so-unix .pop375{background:#2d2d2d;color:#f2f2f2;border-color:#1b1b1b}#raiz.so-unix .pop375 .mut{color:#b9b9b9}#raiz.so-unix .pop375 .btn{background:#444;color:#fff;border-color:#555}#raiz.so-unix .pop375 input[type=text]{background:#444;color:#fff;border-color:#555}
.pop375 h4{margin:0 0 8px;font-size:14px}.pop375 .par{display:flex;justify-content:space-between;gap:12px;padding:3px 0;border-bottom:1px solid rgba(127,127,127,.22)}.pop375 .par b{text-align:right;word-break:break-word}
.pop375 .disp{display:flex;gap:9px;align-items:center;padding:7px 4px;border-bottom:1px solid rgba(127,127,127,.22)}.pop375 .disp>span:first-child{font-size:21px}.pop375 .disp div{flex:1;min-width:0}
.pop375 .rel{font-size:40px;font-weight:300;line-height:1.1;font-variant-numeric:tabular-nums}.pop375 .dat{margin-bottom:10px;color:#1a63b8;cursor:pointer}#raiz.so-unix .pop375 .dat{color:#ff9a6b}
.cal375 .cab{display:flex;align-items:center;gap:4px;margin:4px 0}.cal375 .cab b{flex:1;display:block;cursor:pointer;padding:4px 5px;border-radius:5px}.cal375 .cab b::first-letter{text-transform:uppercase}.cal375 .cab b:hover,.cal375 .cab button:hover{background:rgba(127,127,127,.2)}.cal375 .cab button{border:0;background:none;color:inherit;font-size:15px;width:30px;height:28px;border-radius:5px;cursor:pointer}
.cal375 .g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}.cal375 .g.m{grid-template-columns:repeat(4,1fr)}.cal375 .g i{font-style:normal;opacity:.65;font-size:11px;padding:4px 0}
.cal375 .d{position:relative;padding:7px 0;border-radius:5px;border:2px solid transparent;cursor:pointer}.cal375 .g.m .d{padding:14px 0}.cal375 .d:hover{border-color:rgba(127,127,127,.5)}.cal375 .d.fora{opacity:.4}.cal375 .d.hoje{background:#1a6fd0;color:#fff}.cal375 .d.sel{border-color:#1a6fd0}.cal375 .d.hoje.sel{box-shadow:inset 0 0 0 1.5px #fff}
.cal375 .d.lem::after{content:'';position:absolute;left:50%;bottom:2px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#e8590c}
.ins375{display:flex;gap:16px;align-items:center;padding:8px 6px 4px}.ins375 svg{width:48px;height:48px}.dlg375 .mn,.dlg375 .mx{display:none!important}
`;
  const TIPOS = {
    pendrive: { rot: 'Pendrive', ic: '💾', gb: [16, 32, 64, 128, 256] },
    hd: { rot: 'HD externo', ic: '🖴', gb: [500, 1000, 2000, 4000] },
    ssd: { rot: 'SSD externo', ic: '▰', gb: [250, 500, 1000, 2000] },
  };
  const gbTxt = (g) => (g >= 1000 ? (g / 1000).toLocaleString('pt-BR') + ' TB' : g + ' GB');

  /** Retângulo de seleção: arrasta numa área `cx` e chama `aoMudar(elementos, somar)` com os itens de `seletor` tocados. */
  function retangulo(e, cx, seletor, k, aoMudar, aoFim) {
    const r0 = cx.getBoundingClientRect(), x0 = (e.clientX - r0.left) / k + cx.scrollLeft, y0 = (e.clientY - r0.top) / k + cx.scrollTop; let q = null, ult = e, t = 0;
    const passo = () => {
      const r = cx.getBoundingClientRect(), xm = lim((ult.clientX - r.left) / k, 0, cx.clientWidth) + cx.scrollLeft, ym = lim((ult.clientY - r.top) / k, 0, cx.clientHeight) + cx.scrollTop;
      if (!q) { if (Math.hypot(xm - x0, ym - y0) < 4) return; q = document.createElement('div'); q.className = 'ret375'; cx.appendChild(q); }
      const a = Math.min(x0, xm), b = Math.min(y0, ym), w = Math.abs(xm - x0), h = Math.abs(ym - y0); q.style.cssText = 'left:' + a + 'px;top:' + b + 'px;width:' + w + 'px;height:' + h + 'px';
      const rq = q.getBoundingClientRect(); aoMudar([...cx.querySelectorAll(seletor)].filter((i) => { const ri = i.getBoundingClientRect(); return ri.right > rq.left && ri.left < rq.right && ri.bottom > rq.top && ri.top < rq.bottom; }));
    };
    const rolar = () => { const r = cx.getBoundingClientRect(), d = ult.clientY > r.bottom - 12 ? 14 : ult.clientY < r.top + 12 ? -14 : 0; if (q && d) { const s0 = cx.scrollTop; cx.scrollTop += d; if (cx.scrollTop !== s0) passo(); } };
    const mv = (ev) => { ult = ev; ev.preventDefault(); passo(); };
    const up = () => { clearInterval(t); document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); const houve = !!q; if (q) q.remove(); if (aoFim) aoFim(houve); };
    t = cx.scrollHeight > cx.clientHeight + 2 && getComputedStyle(cx).overflowY !== 'hidden' ? setInterval(rolar, 40) : 0;
    document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
  }

  function criar(A) {
    const { P, PC, CONF, raiz, $, H } = A, so = CONF.so, est = {};
    const sty = document.createElement('style'); sty.textContent = CSS
      /* a janela maximizada ocupava a tela inteira, por baixo da barra: no Raiz OS e no Pomar OS a barra de cima cobria o título (não dava para
         arrastar, restaurar nem fechar) e, no Vitral OS, a de baixo cobria o rodapé. Agora ocupa a área livre entre as barras. */
      + '.jan.max{left:' + (CONF.so === 'unix' ? 52 : 0) + 'px!important;top:' + (CONF.topo || 0) + 'px!important;width:calc(100% - ' + (CONF.so === 'unix' ? 52 : 0) + 'px)!important;height:calc(100% - ' + ((CONF.topo || 0) + (CONF.baixo || 0)) + 'px)!important}'; raiz.appendChild(sty);
    const desk = $('#desk'), dados = (k) => ((A.pcDados()[k] || {})[so]);

    /* ───────── janela: arrastar pela barra de títulos ───────── */
    let prev = null;
    function previa(j) {
      if (prev) return; const el = j.el; prev = document.createElement('div'); prev.className = 'prev375';
      prev.style.cssText = 'left:' + el.offsetLeft + 'px;top:' + el.offsetTop + 'px;width:' + el.offsetWidth + 'px;height:' + el.offsetHeight + 'px;opacity:.25;z-index:' + (+el.style.zIndex || 100); desk.insertBefore(prev, el);
      void prev.offsetWidth; const w = A.W, tp = CONF.topo || 0; Object.assign(prev.style, { left: '5px', top: (tp + 5) + 'px', width: (w - 14) + 'px', height: (H - tp - (CONF.baixo || 0) - 14) + 'px', opacity: '1' });
    }
    function semPrevia() { if (!prev) return; const p = prev; prev = null; p.style.opacity = '0'; setTimeout(() => p.remove(), 180); }
    function maximizar(j) { j.el.classList.add('max'); }
    function arrastar(e, j) {
      if (e.button !== 0 || e.target.closest('button')) return; const el = j.el, k = A.escala(), R = raiz.getBoundingClientRect(), topo = CONF.topo || 0;
      const px = (ev) => (ev.clientX - R.left) / k, py = (ev) => (ev.clientY - R.top) / k, x0 = px(e), y0 = py(e);
      let l0 = parseFloat(el.style.left) || 0, t0 = parseFloat(el.style.top) || 0, dx = x0 - l0, dy = y0 - t0, mexeu = false, saiu = !el.classList.contains('max') && t0 > topo + 2;
      const l1 = l0, t1 = t0;
      const mv = (ev) => {
        const x = px(ev), y = py(ev); if (!mexeu) { if (Math.hypot(x - x0, y - y0) < 4) return; mexeu = true;
          if (el.classList.contains('max')) {   /* volta ao tamanho não maximizado debaixo do ponteiro, na mesma fração da barra */
            const f = lim(x0 / A.W, 0, 1); el.classList.remove('max'); const w = el.offsetWidth; dx = lim(w * f, 40, w - 40); dy = lim(y0 - topo, 4, 30); saiu = false; } }
        const t = y - dy, w = el.offsetWidth; el.style.left = lim(x - dx, 80 - w, A.W - 60) + 'px'; el.style.top = lim(t, topo, H - 40) + 'px';
        if (t > topo + 6) saiu = true;
        if (y <= topo + 3 || (saiu && t <= topo)) previa(j); else semPrevia();
      };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); if (!mexeu) return;
        if (prev) { semPrevia(); if (t1 > topo) { el.style.left = l1 + 'px'; el.style.top = t1 + 'px'; } else el.style.top = (topo + 24) + 'px'; maximizar(j); } };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    }
    /* ───────── janela: tamanho e posição de quando foi fechada ───────── */
    function guardar(j) { if (!j.k || !j.el.style.width) return; const g = Object.assign({}, dados('janelas375')); g[j.k] = { l: Math.round(parseFloat(j.el.style.left)), t: Math.round(parseFloat(j.el.style.top)), w: Math.round(parseFloat(j.el.style.width)), h: Math.round(parseFloat(j.el.style.height)), max: j.el.classList.contains('max') }; A.gravarPC('janelas375', g); }
    function geometria(app, abertas) {
      const g = app._k && (dados('janelas375') || {})[app._k]; if (!g || !(g.w > 0)) return null; const d = abertas * 26, w = Math.min(g.w, A.W), h = Math.min(g.h, H - CONF.topo);
      return { l: lim(g.l + d, 80 - w, A.W - 80), t: lim(g.t + d, CONF.topo, H - 80), w, h, max: g.max && !abertas };
    }

    /* ───────── área de trabalho: retângulo de seleção e recarregar ───────── */
    desk.addEventListener('mousedown', (e) => {
      if (e.target.closest('.jan')) return; A.semJanela(); if (e.button !== 0 || e.target.closest('.ico')) return; e.preventDefault(); try { raiz.focus({ preventScroll: true }); } catch (er) { /* ignora */ }
      const box = $('#icones'), soma = e.ctrlKey || e.metaKey || e.shiftKey, antes = new Set(soma ? [...box.querySelectorAll('.ico.sel')] : []); if (!soma) box.querySelectorAll('.ico.sel').forEach((d) => d.classList.remove('sel'));
      retangulo(e, desk, '#icones .ico', A.escala(), (l) => { box.querySelectorAll('.ico').forEach((d) => d.classList.toggle('sel', antes.has(d) !== l.includes(d))); });
    });
    /** some e volta com os itens (é o "piscar" do Atualizar): `fazer` redesenha no meio */
    function piscar(el, fazer) { el.style.transition = 'none'; el.classList.add('pisca375'); setTimeout(() => { fazer(); setTimeout(() => { el.classList.remove('pisca375'); el.style.transition = ''; }, 60); }, 90); }

    /* ───────── bandeja: rede, som, USB, hora e data ───────── */
    let pop = null, tPop = 0;
    function fecharPop() { if (!pop) return false; pop.remove(); pop = null; clearInterval(tPop); raiz.querySelectorAll('.on375').forEach((x) => x.classList.remove('on375')); return true; }
    function abrirPop(id, montar) {
      const igual = pop && pop.dataset.p === id; fecharPop(); if (igual) return; const b = $('#' + id), r = b.getBoundingClientRect(), R = raiz.getBoundingClientRect(), k = A.escala();
      pop = document.createElement('div'); pop.className = 'pop375'; pop.dataset.p = id; ['mousedown', 'contextmenu'].forEach((ev) => pop.addEventListener(ev, (e) => { e.stopPropagation(); })); raiz.appendChild(pop); b.classList.add('on375');
      montar(pop); const meio = ((r.left + r.right) / 2 - R.left) / k, emb = (r.top - R.top) / k > H / 2; pop.style.left = lim(meio - 170, 8, A.W - pop.offsetWidth - 8) + 'px'; if (emb) pop.style.bottom = (H - (r.top - R.top) / k + 12) + 'px'; else pop.style.top = ((r.bottom - R.top) / k + 8) + 'px';
    }
    const volume = () => { const o = A.pcDados().som375 || {}; return { v: o.v == null ? 70 : o.v, mudo: !!o.mudo }; };
    const gravarSom = (p) => { window.PCSim.gravarPC(PC, { som375: Object.assign(volume(), p) }, { rebuild: false }); mestre(); A.bandeja(); };
    const mestre = () => { if (window.Musica361) Musica361.mestre = Math.min(1.6, P.volume375(PC) / 0.7); }; if (P.volume375) mestre();
    function popRede(d) {
      const des = () => {
        const e = P.rede(PC) || {}, cfg = P.configRede(PC) || {}, off = !!cfg.desativada, sem = !window.PCSim.mapaAtivo();
        d.innerHTML = '<h4>' + (off ? '✈️ Rede desativada' : e.link ? (e.wifi ? '📶 ' : '🖧 ') + 'Rede conectada' : '⛔ Sem rede') + '</h4><div class="mut" style="margin-bottom:6px">' + esc(off ? 'O adaptador de rede deste computador está desligado.' : sem ? 'Nenhum mapa aberto: este PC usa um ponto de rede virtual.' : e.status || 'Cabo de rede desconectado.') + '</div>'
          + (e.link && !off ? [['Conexão', e.wifi ? 'Wi-Fi' : 'Ethernet (cabo)'], ['Ligado em', e.via || '—'], ['Endereço IPv4', e.ip || '—'], ['Gateway', e.gateway || '—'], ['DNS', e.dns || '—'], ['Velocidade', window.NetworkManager ? NetworkManager.velTexto(e.mbps) : '—']].map(([a, b]) => '<div class="par"><span class="mut">' + a + '</span><b>' + esc(b) + '</b></div>').join('') : '')
          + '<div class="lin" style="margin-top:10px"><button class="btn' + (off ? ' p' : '') + '" data-r="liga">' + (off ? 'Ativar rede' : 'Desativar rede') + '</button><button class="btn" data-r="teste"' + (e.link && !off ? '' : ' disabled') + '>Testar</button><button class="btn" data-r="conf">Configurações de rede</button></div><div class="mut" data-r="msg"></div>';
        d.querySelector('[data-r=liga]').onclick = () => { P.definirRede(PC, { desativada: !off }); A.bandeja(); setTimeout(des, 60); };
        d.querySelector('[data-r=conf]').onclick = () => { fecharPop(); A.abrirJanela(A.APPS.rede); };
        d.querySelector('[data-r=teste]').onclick = () => { const m = d.querySelector('[data-r=msg]'), S = window.PCSim, r = window.NetworkManager && NetworkManager.ping(S.mapaAtivo(), S.obj(PC), e.gateway); m.innerHTML = r && r.ok ? '<span class="ok">Gateway respondeu em ' + r.tempos[0] + ' ms.</span>' : '<span class="err">' + esc((r && r.motivo) || 'Sem resposta.') + '</span>'; };
      };
      des();
    }
    function popSom(d) {
      const s = volume(), tem = P.perifericos(PC).som;
      d.innerHTML = '<h4>🔊 Som</h4>' + (tem ? '' : '<div class="warn" style="margin-bottom:8px">Sem saída de áudio: ligue as caixas de som no computador (USB e P2). O volume fica guardado.</div>') + '<div style="display:flex;align-items:center;gap:10px"><button class="btn" data-s="mudo" title="Ligar/desligar o som">' + (s.mudo ? '🔇' : '🔊') + '</button><input type="range" min="0" max="100" value="' + s.v + '" style="flex:1" aria-label="Volume"><b style="width:36px;text-align:right">' + s.v + '</b></div><div class="lin" style="margin-top:10px"><button class="btn" data-s="teste"' + (tem ? '' : ' disabled') + '>Tocar som de teste</button>' + (A.APPS.midia ? '<button class="btn" data-s="midia">Abrir o tocador</button>' : '') + '</div>';
      const f = d.querySelector('input'), n = d.querySelector('b'), mb = d.querySelector('[data-s=mudo]');
      f.oninput = () => { n.textContent = f.value; }; f.onchange = () => { gravarSom({ v: +f.value, mudo: false }); mb.textContent = '🔊'; if (tem) P.som(PC, 'aviso'); };
      mb.onclick = () => { const m = !volume().mudo; gravarSom({ mudo: m }); mb.textContent = m ? '🔇' : '🔊'; };
      d.querySelector('[data-s=teste]').onclick = () => P.som(PC, 'inicio'); const md = d.querySelector('[data-s=midia]'); if (md) md.onclick = () => { fecharPop(); A.abrirJanela(A.APPS.midia); };
    }
    function popHora(d) {
      const hoje = () => { const x = new Date(); return new Date(x.getFullYear(), x.getMonth(), x.getDate()); }; let sel = hoje(), ref = new Date(sel.getFullYear(), sel.getMonth(), 1), modo = 'd';
      const ch = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'), lembs = () => A.pcDados().lembretes375 || {};
      d.innerHTML = '<div class="rel"></div><div class="dat" title="Voltar para hoje"></div><div class="cal375"></div><div class="lb"></div>'; const cal = d.querySelector('.cal375'), rel = d.querySelector('.rel'), dat = d.querySelector('.dat');
      const tique = () => { const a = new Date(); rel.textContent = a.toLocaleTimeString('pt-BR'); dat.textContent = a.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }; tique(); tPop = setInterval(tique, 500);
      const mes = (n) => { ref = modo === 'd' ? new Date(ref.getFullYear(), ref.getMonth() + n, 1) : new Date(ref.getFullYear() + n, ref.getMonth(), 1); des(); };
      function des() {
        const L = lembs(), H0 = +hoje(); let h = '<div class="cab"><b title="' + (modo === 'd' ? 'Escolher o mês' : 'Voltar aos dias') + '">' + (modo === 'd' ? ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : ref.getFullYear()) + '</b><button data-n="-1" title="Anterior">▲</button><button data-n="1" title="Próximo">▼</button></div>';
        if (modo === 'd') { h += '<div class="g">' + ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((x) => '<i>' + x + '</i>').join(''); const i0 = new Date(ref.getFullYear(), ref.getMonth(), 1 - ref.getDay()); for (let i = 0; i < 42; i++) { const x = new Date(i0.getFullYear(), i0.getMonth(), i0.getDate() + i); h += '<div class="d' + (x.getMonth() !== ref.getMonth() ? ' fora' : '') + (+x === H0 ? ' hoje' : '') + (+x === +sel ? ' sel' : '') + (L[ch(x)] ? ' lem' : '') + '" data-d="' + ch(x) + '"' + (L[ch(x)] ? ' title="' + esc(L[ch(x)]) + '"' : '') + '>' + x.getDate() + '</div>'; } h += '</div>'; }
        else { h += '<div class="g m">'; for (let m = 0; m < 12; m++) h += '<div class="d' + (m === new Date().getMonth() && ref.getFullYear() === new Date().getFullYear() ? ' hoje' : '') + '" data-m="' + m + '">' + new Date(2020, m, 1).toLocaleDateString('pt-BR', { month: 'short' }) + '</div>'; h += '</div>'; }
        cal.innerHTML = h; cal.querySelector('.cab b').onclick = () => { modo = modo === 'd' ? 'm' : 'd'; des(); }; cal.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => mes(+b.dataset.n); });
        cal.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { ref = new Date(ref.getFullYear(), +b.dataset.m, 1); modo = 'd'; des(); }; });
        cal.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { const p = b.dataset.d.split('-'); sel = new Date(+p[0], +p[1] - 1, +p[2]); ref = new Date(+p[0], +p[1] - 1, 1); des(); }; });
        const lb = d.querySelector('.lb'), dias = Math.round((+sel - H0) / 864e5); lb.innerHTML = '<div style="margin-top:8px"><b>' + sel.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</b> <span class="mut">' + (dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : dias === -1 ? 'ontem' : dias > 0 ? 'daqui a ' + dias + ' dias' : 'há ' + -dias + ' dias') + '</span></div><div class="lin"><input type="text" maxlength="80" style="flex:1" placeholder="Lembrete deste dia" value="' + esc(L[ch(sel)] || '') + '"><button class="btn">Salvar</button></div>';
        const inp = lb.querySelector('input'), sal = () => { const N = Object.assign({}, lembs()); if (inp.value.trim()) N[ch(sel)] = inp.value.trim(); else delete N[ch(sel)]; window.PCSim.gravarPC(PC, { lembretes375: N }, { rebuild: false }); des(); }; lb.querySelector('button').onclick = sal; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') sal(); };
      }
      dat.onclick = () => { sel = hoje(); ref = new Date(sel.getFullYear(), sel.getMonth(), 1); modo = 'd'; des(); }; cal.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); mes(e.deltaY > 0 ? 1 : -1); }, { passive: false }); des();
    }
    function popUsb(d) {
      const des = () => { const l = P.unidades(PC).filter((u) => u.tipo === 'pendrive'); d.innerHTML = '<h4>💾 Dispositivos USB</h4>' + (l.map((u) => '<div class="disp"><span>' + (TIPOS[u.disp] || TIPOS.pendrive).ic + '</span><div><b>' + esc(u.rotulo + ' (' + u.letra + ')') + '</b><br><span class="mut">' + gbTxt(u.gb) + '</span></div><button class="btn" data-a="' + esc(u.id) + '">Abrir</button><button class="btn" data-e="' + esc(u.id) + '" title="Remover com segurança">⏏</button></div>').join('') || '<div class="mut">Nenhum dispositivo ligado.</div>') + '<div class="lin" style="margin-top:10px"><button class="btn p" data-c="1">Conectar dispositivo…</button></div>';
        d.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { fecharPop(); A.abrirJanela(A.APPS.computador, { unidade: b.dataset.a, pasta: '' }); }; }); d.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { ejetar(b.dataset.e); setTimeout(() => { A.bandeja(); if (d.isConnected) des(); }, 80); }; }); d.querySelector('[data-c]').onclick = () => { fecharPop(); janelaConectar(); }; };
      des();
    }
    const POPS = { 'tray-rede': popRede, 'tray-som': popSom, 'tray-hora': popHora, 'tray-usb': popUsb };
    $('#barra').addEventListener('click', (e) => { const id = Object.keys(POPS).find((k) => e.target.closest('#' + k)); if (!id) return; e.stopPropagation(); abrirPop(id, POPS[id]); });
    raiz.addEventListener('mousedown', (e) => { if (pop && !Object.keys(POPS).some((k) => e.target.closest('#' + k))) fecharPop(); });

    /* ───────── dispositivos de armazenamento ───────── */
    function ejetar(id) { const r = P.ejetar375(PC, id); A.aviso(r.ok ? 'Já é seguro remover "' + r.nome + '".' : r.motivo); A.bandeja(); return r; }
    function janelaConectar(feito) {
      const j = A.abrirJanela({ titulo: 'Conectar dispositivo', icone: '🔌', w: 430, h: 390, multi: true, render(c) {
        const soltos = P.dispositivosSoltos375(PC); let t = 'pendrive';
        const des = () => { c.innerHTML = '<div><b>Ligar um dispositivo novo na porta USB</b></div><div class="lin">' + Object.keys(TIPOS).map((k) => '<button class="btn' + (k === t ? ' p' : '') + '" data-t="' + k + '">' + TIPOS[k].ic + ' ' + TIPOS[k].rot + '</button>').join('') + '</div><div class="lin"><label>Capacidade <select id="gb">' + TIPOS[t].gb.map((g, i) => '<option value="' + g + '"' + (i === 2 ? ' selected' : '') + '>' + gbTxt(g) + '</option>').join('') + '</select></label><label>Nome <input type="text" id="nm" style="width:130px" maxlength="24" value="' + TIPOS[t].rot + '"></label><button class="btn p" id="ok">Conectar</button></div>'
          + '<div style="margin-top:12px"><b>Já existentes</b></div>' + (soltos.map((s) => '<div class="lin">' + (TIPOS[s.disp] || TIPOS.pendrive).ic + ' ' + esc(s.nome) + ' <span class="mut">' + gbTxt(s.gb) + ' · ' + esc(s.onde) + '</span><button class="btn" style="margin-left:auto" data-l="' + esc(s.id) + '">Conectar</button></div>').join('') || '<div class="mut">Nenhum dispositivo solto por perto.</div>') + '<div id="msg" class="err"></div>';
          const fim = (r) => { if (!r.ok) { c.querySelector('#msg').textContent = r.motivo; return; } A.fecharJanela(j); A.bandeja(); A.aviso('Dispositivo conectado: ' + r.nome + '.'); if (feito) feito(r); };
          c.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { t = b.dataset.t; des(); }; }); c.querySelector('#ok').onclick = () => fim(P.conectar375(PC, { disp: t, gb: +c.querySelector('#gb').value, nome: c.querySelector('#nm').value.trim() || TIPOS[t].rot })); c.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => fim(P.conectar375(PC, { id: b.dataset.l })); }); };
        des();
      } }); j.el.classList.add('dlg375'); return j;
    }
    /** "deve aparecer uma janela com o título 'Inserir disco', botão 'fechar'": fecha sozinha e abre a unidade quando um dispositivo é ligado */
    function inserirDisco(letra, icone, aoLigar) {
      const j = A.abrirJanela({ titulo: 'Inserir disco', w: 400, h: 172, multi: true, render(c, jj) {
        c.innerHTML = '<div class="ins375">' + icone + '<div>Insira um disco na Unidade de USB (' + esc(letra) + ').</div></div><div style="position:absolute;right:14px;bottom:12px"><button class="btn">Cancelar</button></div>'; c.querySelector('button').onclick = () => A.fecharJanela(j);
        A.loop(jj, () => { const u = P.unidades(PC).find((x) => x.tipo === 'pendrive'); if (u) setTimeout(() => { A.fecharJanela(j); if (aoLigar) aoLigar(u); }, 0); }, 700);
      } }); j.el.classList.add('dlg375'); return j;
    }
    return Object.assign(est, { arrastar, guardar, geometria, piscar, volume, inserirDisco, janelaConectar, ejetar, fecharPop, destruir() { clearInterval(tPop); } });
  }

  /* ───────── ponte com o PC (window.PCOS): unidades virtuais, ligar e ejetar ───────── */
  function ponte() {
    const P = window.PCOS, S = () => window.PCSim; if (!P || P._j375) return; P._j375 = true;
    const pc = (id) => S().obj(id), virt = (id) => ((pc(id) || {}).pc || {}).usb375 || [], CL = (o) => S().classeDe(o.tipo), dispDe = (o) => (o.tipo === 'pc_hd_externo' ? 'hd' : o.tipo === 'pc_ssd_externo' ? 'ssd' : 'pendrive');
    const p0 = P.perifericos; P.perifericos = function (id) { const r = p0.call(this, id), v = virt(id).filter((d) => d.ligado); return v.length ? Object.assign({}, r, { pendrives: (r.pendrives || []).concat(v.map((d) => ({ id: id + '::u' + d.id, nome: d.nome, virtual375: true, pc: { gb: d.gb }, disp: d.disp }))) }) : r; };
    const u0 = P.unidades; P.unidades = function (id) { const l = u0.call(this, id), pd = this.perifericos(id).pendrives; l.forEach((u) => { if (u.tipo !== 'pendrive') return; const o = pd.find((x) => x.id === u.id); if (o) u.disp = o.disp || dispDe(o); }); return l; };
    const l0 = P._loc; P._loc = function (un) { const m = String(un).match(/^(.*)::u(\w+)$/); return m ? { id: m[1], campo: 'arquivosU' + m[2] } : l0.call(this, un); };
    const s0 = P.som; P.som = function (id) { const s = ((pc(id) || {}).pc || {}).som375; if (s && (s.mudo || s.v === 0) && this.perifericos(id).som) return true; return s0.apply(this, arguments); };
    P.volume375 = (id) => { const s = ((pc(id) || {}).pc || {}).som375; return !s ? 0.7 : s.mudo ? 0 : (s.v == null ? 70 : s.v) / 100; };
    P.dispositivosSoltos375 = function (id) {
      const o = pc(id), m = S().mapaAtivo(), out = virt(id).filter((d) => !d.ligado).map((d) => ({ id: id + '::u' + d.id, nome: d.nome, gb: d.gb, disp: d.disp, onde: 'ejetado deste PC' })); if (!m || !(m.objects || []).includes(o)) return out;
      return out.concat(m.objects.filter((x) => CL(x) === 'pendrive' && !S().cabos(m).some((c) => c.a.obj === x.id || c.b.obj === x.id)).map((x) => ({ x, d: Math.hypot(x.x - o.x, x.y - o.y) })).filter((q) => q.d < 6).sort((a, b) => a.d - b.d).slice(0, 8).map(({ x, d }) => ({ id: x.id, nome: x.nome || 'Pendrive', gb: (x.pc && x.pc.gb) || (dispDe(x) === 'pendrive' ? 64 : 1000), disp: dispDe(x), onde: 'a ' + d.toFixed(1).replace('.', ',') + ' m, no cenário' })));
    };
    const portaLivre = (m, o) => S().portas(o).filter((q) => q.tipo === 'usb' && q.ativa !== false && !S().caboNaPorta(m, o.id, q.id)).sort((a, b) => (/^f/.test(b.id) ? 1 : 0) - (/^f/.test(a.id) ? 1 : 0))[0];
    P.conectar375 = function (id, d) {
      const o = pc(id), m = S().mapaAtivo(); if (!o) return { ok: false, motivo: 'PC não encontrado.' }; const L = virt(id).map((x) => Object.assign({}, x)), mv = d.id && String(d.id).match(/^(.*)::u(\w+)$/);
      if (mv) { const x = L.find((q) => q.id === mv[2]); if (!x) return { ok: false, motivo: 'Dispositivo não encontrado.' }; x.ligado = true; S().gravarPC(id, { usb375: L }, { rebuild: false }); return { ok: true, id: d.id, nome: x.nome }; }
      if (d.id) {   /* aparelho que já está no cenário: espeta (pendrive) ou liga o cabo (HD/SSD) numa porta USB livre */
        const x = S().obj(d.id, m), q = portaLivre(m, o); if (!x) return { ok: false, motivo: 'Dispositivo não encontrado.' }; if (!q) return { ok: false, motivo: 'Todas as portas USB deste computador estão ocupadas.' };
        if (x.tipo === 'pc_pendrive' && S().posPorta(m, o, q.id)) window.PCPerifericos.plugarEm(window.View3D && View3D._engine ? View3D : null, x, o, q); else { const r = S().conectar({ obj: x.id, porta: 'usb' }, { obj: o.id, porta: q.id }, { avisar: false }); if (!r.ok) return r; }
        return { ok: true, id: x.id, nome: x.nome || 'Dispositivo' };
      }
      const nid = Math.random().toString(36).slice(2, 7); L.push({ id: nid, disp: d.disp, nome: d.nome, gb: d.gb, ligado: true }); S().gravarPC(id, { usb375: L }, { rebuild: false }); return { ok: true, id: id + '::u' + nid, nome: d.nome };
    };
    P.ejetar375 = function (id, un) {
      const m = String(un).match(/^(.*)::u(\w+)$/), map = S().mapaAtivo();
      if (m) { const L = virt(id).map((x) => Object.assign({}, x)), x = L.find((q) => q.id === m[2]); if (!x) return { ok: false, motivo: 'Dispositivo não encontrado.' }; x.ligado = false; S().gravarPC(id, { usb375: L }, { rebuild: false }); return { ok: true, nome: x.nome }; }
      const x = map && S().obj(un, map); if (!x) return { ok: false, motivo: 'Dispositivo não encontrado.' };
      if (x.pc && x.pc.plugadoEm && window.PCPerifericos) PCPerifericos.alternarPendrive(null, x); else { const c = S().cabos(map).find((k) => k.a.obj === un || k.b.obj === un); if (c) S().desconectar(c.id); } return { ok: true, nome: x.nome || 'Dispositivo' };
    };
  }
  window.OS375 = { criar, retangulo, TIPOS, gbTxt, ponte };
  ponte(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ponte);
})();
