/* =====================================================================================================================
 * js/objetos/estudo-base.js — [320ª rodada] base comum dos MODOS ESTUDO novos (livro e papel, Bíblia, farol) — window.Estudo320.
 *
 * Pedido: "semelhante ao que tem no objeto carro e cinematógrafo, no modo estudo, deve ser feita uma explicação [...] com desenhos 2D e 3D tão
 * detalhado e explicativo quanto a sistemática da geometria de Ackermann do objeto carro."
 * O que este arquivo dá a cada estudo (sem dependências novas):
 *   • janela(opc)   — janela arrastável com abas, corpo, barra de controles e texto de apoio; Esc fecha; a voz (opcional) lê o texto da aba.
 *   • tela2D(host)  — canvas 2D nítido (DPR), laço de quadros com dt, ponteiro (arrastar alças, clique), roda; desenha via função própria.
 *   • cena3D(host)  — um Engine3D próprio (o MESMO 3D do cenário: monta o objeto do catálogo com ObjDocs._cenaDe), órbita (esquerdo gira,
 *                     direito/meio movem, roda aproxima — o botão do meio não rola a página), "ver de perto" de uma parte, câmera lenta,
 *                     raio-X (casca translúcida) e rótulos das partes (userData.parte → nome); a cena anda com o mesmo animador do cenário.
 *   • falar(txt)    — voz em português (speechSynthesis), com a duração estimada (para sincronizar animações com a fala).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function css() {
    if (document.getElementById('e320-css')) return;
    const s = document.createElement('style'); s.id = 'e320-css';
    s.textContent = '.e320{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10500;width:min(1040px,97vw);max-height:95vh;overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif;display:flex;flex-direction:column}'
      + '.e320 .cab{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #334155;cursor:move;user-select:none}.e320 .cab b{flex:1}'
      + '.e320 button,.e320 select{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px 9px;font:12px system-ui;cursor:default}.e320 button:hover,.e320 select:hover{border-color:#38bdf8;background:#22324a}.e320 button.on{background:#0369a1;border-color:#38bdf8}'
      + '.e320 .abas{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;border-bottom:1px solid #1e293b}.e320 .abas button{border-radius:6px 6px 0 0}'
      + '.e320 .palco{position:relative;width:100%;aspect-ratio:16/8.4;background:#020617;overflow:hidden;touch-action:none}.e320 .palco canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
      + '.e320 .rot3{position:absolute;inset:0;pointer-events:none}.e320 .rot3 div{position:absolute;transform:translate(-50%,-130%);background:rgba(250,204,21,.92);color:#0f172a;font:11px system-ui;padding:1px 6px;border-radius:9px;white-space:nowrap}'
      + '.e320 .ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 10px}.e320 .ctl label{display:inline-flex;gap:4px;align-items:center}.e320 .ctl input[type=range]{width:150px}'
      + '.e320 .txt{min-height:5.2em;padding:6px 12px 10px;line-height:1.5;font-size:12.5px;color:#cbd5e1}.e320 .txt b{color:#f8fafc}.e320 .info{position:absolute;left:10px;bottom:10px;max-width:52%;background:rgba(15,23,42,.9);border:1px solid #334155;border-radius:8px;padding:6px 9px;font-size:12px;line-height:1.45;display:none}';
    /* [378ª] celular: com muitas abas e botões, a coluna espremia o palco até 51 px de altura (o 3D virava uma faixa). Ali ele não encolhe: a janela rola */
    s.textContent += '@media (max-width:700px){.e320 .palco{flex-shrink:0}.e320 .cab{flex-wrap:wrap}.e320 .cab b{flex:1 1 70%}.e320 .cab [data-x]{order:1}.e320 .cab label,.e320 .cab button:not([data-x]){order:2}}';   /* [376ª] celular: o ✕ e o Exportar saíam da tela */
    document.head.appendChild(s);
  }

  /* ─────────────────────────── voz ─────────────────────────── */
  /* [378ª] "se a narração inicia no momento certo" — voz: a primeira "pt" da lista podia ser a de Portugal, e a lista vem vazia na primeira vez que é
     pedida (por isso é pedida já ao abrir a janela). Ordem: brasileira do próprio computador (avisa cada palavra), brasileira pela internet, outra pt. */
  function vozPt() { try { const L = speechSynthesis.getVoices(), br = L.filter((x) => /^pt[-_]br/i.test(x.lang)); return br.find((x) => x.localService) || br[0] || L.find((x) => /^pt/i.test(x.lang)) || null; } catch (e) { return null; } }
  /* [378ª] "teste tudo, seu modo estudo em todo o lugar que aparece" — na TV (Canal Saber, "Como Funciona") o estudo roda fora da tela e quem fala é o
     narrador do canal. A narração da Bíblia ligava a própria voz por cima e cada troca de aba calava o narrador no meio da frase: agora, quando o único
     estudo aberto é o da TV, o estudo não fala nem cala ninguém (a animação segue pelo tempo). */
  const naTv = () => { if (window.__canalSaberAbrindo) return true; const J = document.querySelectorAll('.e320'); return J.length > 0 && [...J].every((x) => x.dataset.canalSaber322 === '1'); };
  function falar(txt, opc) {
    const o = opc || {}, dur = Math.max(1.2, String(txt || '').split(/\s+/).length / (o.ppm || 150) * 60);   /* ~150 palavras/min */
    try { if (window.speechSynthesis && o.voz !== false && !naTv()) { if (!o.fila) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = o.rate || 1; const v = vozPt(); if (v) u.voice = v; if (o.fim) u.onend = o.fim; speechSynthesis.speak(u); return { dur, u }; } } catch (e) { /* sem voz */ }
    if (o.fim) setTimeout(o.fim, dur * 1000);
    return { dur, u: null };
  }
  function calar() { try { if (window.speechSynthesis && !naTv()) speechSynthesis.cancel(); } catch (e) { /* ignora */ } }

  /* ─────────────────────────── janela ─────────────────────────── */
  /** opc: { titulo, abas: [{ id, rotulo }], aba, largura, aoTrocar(id, api), voz } → api { el, palco, ctl, txt, aba, fechar, texto(html), trocar(id) } */
  function janela(opc) {
    css(); const o = opc || {}; vozPt();
    const el = document.createElement('div'); el.className = 'e320'; if (o.largura) el.style.width = o.largura;
    el.innerHTML = '<div class="cab"><b>' + esc(o.titulo || 'Estudo') + '</b><label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" data-voz' + (o.voz ? ' checked' : '') + '> voz</label>' + (o.velGlobal ? '<label title="Velocidade de todas as abas (a animação, o desenho passo a passo e o 3D)" style="display:inline-flex;gap:4px;align-items:center">Velocidade <input type="range" data-velg min="-2" max="1" step="0.05" value="0" style="width:120px"> <span data-velgv>1×</span></label>' : '') + '<button data-x title="Fechar (Esc)">✕</button></div>'
      + '<div class="abas">' + (o.abas || []).map((a) => '<button data-aba="' + esc(a.id) + '" title="' + esc(a.titulo || a.rotulo) + '">' + esc(a.rotulo) + '</button>').join('') + '</div>'
      + '<div class="painel375" style="display:contents"><div class="palco"></div><div class="ctl"></div><div class="txt"></div></div>';
    document.body.appendChild(el);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    /* [375ª H] "ao se clicar em uma aba, acaba sendo reconstruída. Enquanto a janela do modo estudo estiver aberta, ao se clicar em uma aba, ela
       deve ficar com as modificações feitas." — causa: a janela tinha UM palco, uma barra de controles e um texto; trocar de aba apagava os
       três e montava a outra do zero (controles, câmera 3D e desenho voltavam ao início). Agora cada aba tem o seu painel, que só é escondido:
       ao voltar, está como ficou (os laços de desenho da aba escondida ficam parados). Clicar na aba já aberta não refaz nada. api.trocar(id),
       chamado pelo próprio estudo, continua montando de novo (é o "refazer com o estado novo"); api.mostrar(id) é o do clique. A aba "Roteiro
       guiado" sempre recomeça. Com mais de 8 abas em 3D vivas, a usada há mais tempo é desmontada (limite de contextos WebGL do navegador). */
    const vazio = el.querySelector('.painel375'), paineis = new Map(); let atual = null;
    const api = { el, aba: null, vivo: true, velG: 1 };
    const DO_PAINEL = ['palco', 'ctl', 'txtEl', 'limpezas', '_st', 'oculta', 'tem3D'];
    DO_PAINEL.forEach((k) => Object.defineProperty(api, k, { get: () => (atual ? atual[k] : undefined), set: (v) => { if (atual) atual[k] = v; }, enumerable: true }));
    function novoPainel(id) {
      const dv = atual || paineis.size ? vazio.cloneNode(false) : vazio; if (dv === vazio && !dv.isConnected) el.appendChild(dv); if (dv !== vazio) { dv.innerHTML = '<div class="palco"></div><div class="ctl"></div><div class="txt"></div>'; (paineis.size ? [...paineis.values()].pop().dv : vazio).after(dv); }
      dv.dataset.painel = id;
      const p = { id, dv, palco: dv.querySelector('.palco'), ctl: dv.querySelector('.ctl'), txtEl: dv.querySelector('.txt'), limpezas: [], vivo: true, oculta: false, tem3D: false, uso: 0 };
      p.texto = (html, falado) => { p.txtEl.innerHTML = html || ''; if (falado && !p.oculta && api.voz()) falar(falado); };
      p.limpar = () => { p.limpezas.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); p.palco.innerHTML = ''; p.ctl.innerHTML = ''; p.txtEl.innerHTML = ''; if (!p.oculta) calar(); };
      /* o estudo recebe a api vista do painel dele: palco/controles/texto são os DESTA aba, mesmo que uma carga termine com outra aberta */
      p.api = new Proxy(api, { get: (t, k) => (k === 'vivo' ? api.vivo && p.vivo : k in p && k !== 'api' && k !== 'id' && k !== 'dv' && k !== 'uso' ? p[k] : t[k]), set: (t, k, v) => { if (DO_PAINEL.indexOf(k) >= 0) p[k] = v; else t[k] = v; return true; } });
      return p;
    }
    function desmontar(p) { p.vivo = false; p.limpar(); paineis.delete(p.id); if (paineis.size || p.dv !== vazio) p.dv.remove(); }
    function mostrarPainel(p) {
      paineis.forEach((q) => { const oc = q !== p; if (oc && !q.oculta) q.dv.querySelectorAll('video,audio').forEach((m) => { try { m.pause(); } catch (e) { /* ignora */ } }); q.oculta = oc; q.dv.style.display = oc ? 'none' : 'contents'; });
      atual = p; api.aba = p.id; p.uso = performance.now();
      el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === p.id));
    }
    /* [325ª] "Deve haver um controle de velocidade que atue em todas as abas." — api.velG multiplica o tempo do 2D (tela2D) e do 3D (cena3D) */
    { const vg = el.querySelector('[data-velg]'); if (vg) vg.oninput = () => { api.velG = Math.pow(10, +vg.value); const v = api.velG; el.querySelector('[data-velgv]').textContent = v >= 0.995 ? (Math.round(v * 10) / 10).toString().replace('.', ',') + '×' : '1/' + Math.round(1 / v) + '×'; }; }
    api.voz = () => !!el.querySelector('[data-voz]').checked && el.dataset.canalSaber322 !== '1';
    api.texto = (html, falado) => { if (atual) atual.texto(html, falado); };
    api.limpar = () => { if (atual) atual.limpar(); };
    api.trocar = (id) => {
      calar(); const velho = paineis.get(id); if (velho) { if (atual === velho) atual = null; desmontar(velho); }
      const com3D = [...paineis.values()].filter((q) => q.tem3D).sort((a, b) => a.uso - b.uso); if (com3D.length >= 8) desmontar(com3D[0]);
      const p = novoPainel(id); paineis.set(id, p); mostrarPainel(p);
      const erro = (e) => { console.warn('[Estudo320]', e); p.texto('Erro: ' + esc(e.message)); };
      if (o.aoTrocar) try { const r = o.aoTrocar(id, p.api); if (r && r.catch) r.catch(erro); } catch (e) { erro(e); }
    };
    api.mostrar = (id) => {
      const p = paineis.get(id); if (p && p === atual) return; if (api._rot) { clearTimeout(api._rot); api._rot = 0; }
      if (!p || /roteiro/i.test(id)) { api.trocar(id); return; } calar(); mostrarPainel(p);
    };
    /* [378ª] com uma janelinha aberta por cima (Exemplos, Livros com esse final, Exportar página), o Esc fechava ela E o estudo inteiro */
    const tecla = (e) => { if (e.key !== 'Escape') return; const x = document.querySelector('.x349-esc'); if (x) { e.stopPropagation(); x.remove(); return; } if ([...document.querySelectorAll('.ex376, .fl376, [data-sobre-estudo]')].some((j) => j.getClientRects().length)) return; e.stopPropagation(); api.fechar(); };
    api.fechar = () => { if (!api.vivo) return; api.vivo = false; [...paineis.values()].forEach((p) => { p.vivo = false; p.limpar(); }); calar(); document.removeEventListener('keydown', tecla, true); el.remove(); if (o.aoFechar) o.aoFechar(); };
    document.addEventListener('keydown', tecla, true);
    el.querySelector('[data-x]').onclick = api.fechar;
    el.querySelector('[data-voz]').onchange = (e) => { if (!e.target.checked) calar(); };
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => api.mostrar(b.dataset.aba); });
    ['keydown', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    api.trocar(o.aba || ((o.abas || [])[0] || {}).id);
    /* [365ª] "Ao avançar ou retroceder entre as datas, mantenham a altura da parte em que a renderização é feita fixa [...] senão os botões
       acabam se deslocando para cima ou para baixo": a janela ficava centrada na VERTICAL (translate −50 %) — quando o texto da etapa crescia
       ou encolhia, a janela inteira (palco e botões) subia ou descia. Agora ela fica presa pelo topo (cresce só para baixo) e o texto tem uma
       altura mínima. */
    requestAnimationFrame(() => { try { if (!el.isConnected || el.style.top) return; const r = el.getBoundingClientRect(); el.style.top = Math.max(6, Math.min(r.top, window.innerHeight * 0.04 + 6)) + 'px'; el.style.transform = 'translateX(-50%)'; } catch (e) { /* ignora */ } });
    return api;
  }
  /** botões/campos na barra de controles: itens = [['botao', rotulo, fn, titulo] | ['range', rotulo, min, max, passo, valor, fn] | ['select', rotulo, [[v, t]], valor, fn] | ['check', rotulo, valor, fn] | ['span', html]] */
  const TITULOS365 = { '◀': 'Anterior (volta uma etapa / data)', '▶': 'Próximo (avança uma etapa / data)', '⏮': 'Primeira etapa', '⏭': 'Última etapa', '⏯': 'Pausar/continuar', '⏹': 'Parar', '⟲': 'Recomeçar' };
  function controles(api, itens) {
    itens.forEach((it) => {
      const k = it[0]; let n;
      if (k === 'botao') { n = document.createElement('button'); n.textContent = it[1]; n.onclick = it[2]; if (it[3]) n.title = it[3]; else { const tt = TITULOS365[String(it[1]).trim()]; if (tt) n.title = tt; } }   /* [365ª] "os botões de avançar e de retroceder devem ter titles" (todas as telas de eras/linhas do tempo) */
      else if (k === 'range') { n = document.createElement('label'); n.innerHTML = esc(it[1]) + ' <input type="range" min="' + it[2] + '" max="' + it[3] + '" step="' + it[4] + '" value="' + it[5] + '"> <span></span>'; const i = n.querySelector('input'), sp = n.querySelector('span'); const f = () => { sp.textContent = it[7] ? it[7](+i.value) : i.value; it[6](+i.value); }; i.oninput = f; sp.textContent = it[7] ? it[7](+it[5]) : it[5]; n._set = (v) => { i.value = v; sp.textContent = it[7] ? it[7](+v) : v; }; }
      else if (k === 'select') { n = document.createElement('label'); n.innerHTML = esc(it[1]) + ' <select>' + it[2].map(([v, t]) => '<option value="' + esc(v) + '"' + (String(v) === String(it[3]) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>'; n.querySelector('select').onchange = (e) => it[4](e.target.value); }
      else if (k === 'check') { n = document.createElement('label'); n.innerHTML = '<input type="checkbox"' + (it[2] ? ' checked' : '') + '> ' + esc(it[1]); n.querySelector('input').onchange = (e) => it[3](e.target.checked); }
      else { n = document.createElement('span'); n.innerHTML = it[1]; }
      api.ctl.appendChild(n); it._n = n;
    });
    return itens.map((it) => it._n);
  }

  /* ─────────────────────────── 2D ─────────────────────────── */
  /** tela2D(api, desenhar(g, W, H, t, dt, st), opc { aoArrastar(x, y, st, ini), aoClicar(x, y, st), aoRoda(dy, x, y, st) }) — coordenadas em px de CSS */
  function tela2D(api, desenhar, opc) {
    const o = opc || {}, cv = document.createElement('canvas'); api.palco.appendChild(cv);
    const st = { t: 0, pausa: false, lento: 1, mouse: null };
    let raf = 0, t0 = performance.now(), arr = null;
    const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left), (e.clientY - r.top)]; };
    ['mousedown', 'auxclick'].forEach((tp) => cv.addEventListener(tp, (e) => { if (e.button === 1) e.preventDefault(); }));
    cv.addEventListener('pointerdown', (e) => { const [x, y] = xy(e); arr = { x0: x, y0: y, mx: false, b: e.button }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } if (o.aoArrastar) o.aoArrastar(x, y, st, true, e); });
    cv.addEventListener('pointermove', (e) => { const [x, y] = xy(e); st.mouse = [x, y]; if (!arr) return; if (Math.hypot(x - arr.x0, y - arr.y0) > 3) arr.mx = true; if (o.aoArrastar) o.aoArrastar(x, y, st, false, e); });
    cv.addEventListener('pointerup', (e) => { const [x, y] = xy(e); const a = arr; arr = null; if (a && !a.mx && o.aoClicar) o.aoClicar(x, y, st, e); if (o.aoSoltar) o.aoSoltar(x, y, st); });
    cv.addEventListener('pointerleave', () => { st.mouse = null; });
    cv.addEventListener('wheel', (e) => { if (!o.aoRoda) return; e.preventDefault(); const [x, y] = xy(e); o.aoRoda(e.deltaY, x, y, st); }, { passive: false });
    const quadro = () => {
      if (!api.vivo) return; if (api.oculta) { t0 = performance.now(); raf = requestAnimationFrame(quadro); return; }   /* [375ª H] aba escondida: parada */
      const ag = performance.now(), dt = Math.min(0.1, (ag - t0) / 1000) / (st.lento || 1) * (api.velG || 1); t0 = ag; if (!st.pausa) st.t += dt;
      const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (W > 0 && (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr))) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      try { desenhar(g, W, H, st.t, st.pausa ? 0 : dt, st); } catch (e) { if (!st._erro) { st._erro = true; console.warn('[Estudo320] 2D', e); } }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    api.limpezas.push(() => cancelAnimationFrame(raf));
    st.cv = cv; return st;
  }

  /* ─────────────────────────── 3D (o mesmo do cenário) ─────────────────────────── */
  /** cena3D(api, { tipo, modelo, campos, nomes: {parte: rótulo}, textos: {parte: explicação}, hora, porQuadro(dt, E, raiz, st), mapa(m) }) */
  async function cena3D(api, opc) {
    api.tem3D = true; const o = opc || {}, cv = document.createElement('canvas'), rot3 = document.createElement('div'), info = document.createElement('div');
    rot3.className = 'rot3'; info.className = 'info'; api.palco.appendChild(cv); api.palco.appendChild(rot3); api.palco.appendChild(info);
    const st = { E: null, T: null, raiz: null, obj: null, orb: { alvo: null, yaw: 0.8, pitch: 0.42, d: 3 }, alvoTo: null, dTo: null, lento: 1, nomes: o.nomesOn !== false, rotulos: [], vivo: true, pausa: false, info };
    api.limpezas.push(() => { st.vivo = false; cancelAnimationFrame(st.raf); try { if (st.E) st.E.dispose(); } catch (e) { /* ignora */ } });
    if (typeof Engine3D === 'undefined') { info.style.display = 'block'; info.textContent = '3D indisponível.'; return st; }
    let base = {}; try { base = (typeof MapConfig !== 'undefined') ? await MapConfig.get() : {}; } catch (e) { base = {}; }
    const hora = o.hora != null ? o.hora : 11;
    const cfgE = Object.assign({}, base, { tipoChao3D: 'quadriculado30', chaoMundo3D: 'referencia', neblina3DAtiva: false, horaDoDiaManual: hora, renderDistance: 600, cameraZFar: 3000 });
    try { st.E = new Engine3D(cv, cfgE, { eye: true }); st.E._estudio3d = true; st.E._horaAtualConfigurada = () => hora; await st.E._loadPromise; } catch (e) { info.style.display = 'block'; info.textContent = '3D indisponível: ' + e.message; return st; }
    if (!st.vivo) { try { st.E.dispose(); } catch (e) { /* ignora */ } return st; }
    const E = st.E, T = st.T = E.THREE;
    st.montar = (campos, modelo) => {
      if (modelo) o.modelo = modelo; if (campos) o.campos = Object.assign({}, o.campos || {}, campos);
      const { mapa, obj } = ObjDocs._cenaDe(o.tipo, o.modelo, false, o.campos || null);
      if (o.mapa) try { o.mapa(mapa, obj); } catch (e) { /* ignora */ }
      E.setScene(mapa); st.obj = obj; st.raiz = null;
      (E._group ? E._group.children : []).forEach((g) => { if (!st.raiz && g.userData && (g.userData.odObjId === obj.id || (g.userData.objRef && g.userData.objRef.id === obj.id))) st.raiz = g; });
      if (st.raiz && !st.orb.alvo) { const bx = new T.Box3().setFromObject(st.raiz); st.orb.alvo = bx.getCenter(new T.Vector3()); st.orb.d = Math.max(o.minD || 0.4, bx.getSize(new T.Vector3()).length() * (o.afastar || 1.2)); }
      rotulos(); if (o.aoMontar) try { o.aoMontar(st); } catch (e) { console.warn('[Estudo320] aoMontar', e); }
      return st;
    };
    const rotulos = () => {
      rot3.innerHTML = ''; st.rotulos = []; if (!st.raiz || !o.nomes) return; const vistos = new Set();
      st.raiz.traverse((x) => { const k = o.parteDe ? o.parteDe(x) : x.userData && x.userData.parte; if (!k || !o.nomes[k] || vistos.has(k)) return; vistos.add(k); const r = document.createElement('div'); r.textContent = o.nomes[k]; rot3.appendChild(r); st.rotulos.push({ r, obj: x, k }); });
    };
    st.partes = () => st.rotulos.map((x) => ({ k: x.k, nome: o.nomes[x.k], obj: x.obj }));
    st.focar = (k, dist) => {
      const it = st.rotulos.find((x) => x.k === k); const alvo = it ? it.obj : (k && k.isObject3D ? k : null); if (!alvo) return;
      const bx = new T.Box3().setFromObject(alvo), c = bx.getCenter(new T.Vector3()), rr = Math.max(0.03, bx.getSize(new T.Vector3()).length() / 2);
      st.alvoTo = c; st.dTo = dist || Math.max(0.15, rr * 3.2);
      if (it && o.textos && o.textos[it.k]) { info.style.display = 'block'; info.innerHTML = '<b>' + esc(o.nomes[it.k]) + '</b><br>' + esc(o.textos[it.k]); if (api.voz()) falar(o.nomes[it.k] + '. ' + o.textos[it.k]); } else info.style.display = 'none';
    };
    st.geral = () => { if (!st.raiz) return; const bx = new T.Box3().setFromObject(st.raiz); st.alvoTo = bx.getCenter(new T.Vector3()); st.dTo = Math.max(o.minD || 0.4, bx.getSize(new T.Vector3()).length() * (o.afastar || 1.2)); info.style.display = 'none'; };
    st.raioX = (on) => { if (!st.raiz) return; st.raiz.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; if (!x.userData.casca320) return; if (on) { if (!x.userData._m0) { x.userData._m0 = x.material; const m = x.material.clone(); m.transparent = true; m.opacity = 0.18; m.depthWrite = false; x.material = m; } } else if (x.userData._m0) { x.material.dispose(); x.material = x.userData._m0; delete x.userData._m0; } }); };
    /* órbita: esquerdo gira, direito/meio movem, roda aproxima; o meio não liga a rolagem automática */
    let arr = null; cv.addEventListener('contextmenu', (e) => e.preventDefault());
    /* [378ª] dois dedos aproximam. Sem isto o segundo dedo recomeçava o giro a partir dele, e a câmera pulava entre os dois */
    const dedos = new Map(); let abre = 0; const vao = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, solta = (e) => { dedos.delete(e.pointerId); abre = 0; };
    cv.addEventListener('pointercancel', (e) => { solta(e); arr = null; st._clique = null; });
    ['mousedown', 'auxclick'].forEach((tp) => cv.addEventListener(tp, (e) => { if (e.button === 1) e.preventDefault(); }));
    cv.addEventListener('pointerdown', (e) => { if (e.button === 1) e.preventDefault(); if (e.pointerType === 'touch') { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size > 1) { arr = null; st._clique = null; abre = vao(); return; } } if (o.aoClicar3D && e.button === 0) st._clique = { x: e.clientX, y: e.clientY }; arr = { x: e.clientX, y: e.clientY, yaw: st.orb.yaw, pitch: st.orb.pitch, pan: e.button !== 0 || e.shiftKey, alvo: st.orb.alvo && st.orb.alvo.clone() }; st.alvoTo = null; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    cv.addEventListener('pointermove', (e) => { if (dedos.has(e.pointerId)) { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size > 1) { const v = vao(); if (abre > 0 && v > 0) { st.dTo = null; st.orb.d = Math.max(0.05, Math.min(800, st.orb.d * abre / v)); } abre = v; return; } } if (!arr || !st.orb.alvo) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (arr.pan) { /* [375ª E] "ao segurar o shift e mover verticalmente, acaba dando zoom em vez de deslocar" — o deslocamento vertical era somado na
         ALTURA do mundo: olhando de cima (o caso da Bíblia), subir o alvo é chegar perto ou longe dele. Agora o arraste move no plano da tela
         (eixos direita/cima da câmera), na medida exata: o ponto agarrado acompanha o cursor. */
      const cam = E.camera3, e4 = cam.matrixWorld.elements, k = 2 * st.orb.d * Math.tan((cam.fov || 40) * Math.PI / 360) / Math.max(1, cv.clientHeight); st.orb.alvo.copy(arr.alvo).addScaledVector(new T.Vector3(e4[0], e4[1], e4[2]), -dx * k).addScaledVector(new T.Vector3(e4[4], e4[5], e4[6]), dy * k); } else { st.orb.yaw = arr.yaw - dx * 0.008; st.orb.pitch = Math.max(-0.4, Math.min(1.52, arr.pitch + dy * 0.006)); } });
    cv.addEventListener('pointerup', (e) => { solta(e); const c = st._clique; st._clique = null; arr = null; if (c && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 4 && o.aoClicar3D) { const r = cv.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), E.camera3); const h = ray.intersectObjects(E.scene.children, true).find((x) => x.object.visible !== false); o.aoClicar3D(h || null, st); } });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); st.dTo = null; st.orb.d = Math.max(0.05, Math.min(800, st.orb.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); }, { passive: false });
    st.montar();
    let t0 = performance.now();
    const quadro = () => {
      if (!st.vivo) return; if (api.oculta) { t0 = performance.now(); st.raf = requestAnimationFrame(quadro); return; }   /* [375ª H] aba escondida: parada */
      const ag = performance.now(), dt0 = Math.min(0.1, (ag - t0) / 1000), dt = st.pausa ? 0 : dt0 / (st.lento || 1) * (api.velG || 1); t0 = ag;
      const w = cv.clientWidth, h = cv.clientHeight; try { if (h > 0 && Math.abs(E.camera3.aspect - w / h) > 1e-3) { E.camera3.aspect = w / h; E.camera3.updateProjectionMatrix(); } } catch (e) { /* ignora */ }
      if (st.raiz) { try { if (window.Animador320) Animador320.passo(st.raiz, dt, st.E); } catch (e) { /* ignora */ } st.raiz.traverse((x) => { const gi = x.userData && x.userData.odGira; if (gi && !st.pausa) x.rotation[gi.eixo || 'y'] += (gi.vel || 1) * dt; }); }
      if (o.porQuadro) try { o.porQuadro(dt, E, st.raiz, st); } catch (e) { if (!st._e) { st._e = true; console.warn('[Estudo320] porQuadro', e); } }
      const O = st.orb; if (O.alvo && !st.camLivre) { if (st.alvoTo) O.alvo.lerp(st.alvoTo, 0.12); if (st.dTo) O.d += (st.dTo - O.d) * 0.12; const cam = E.camera3; cam.fov = o.fov || 40; cam.near = Math.max(0.003, O.d * 0.01); cam.far = Math.max(400, O.d * 60); cam.position.set(O.alvo.x + Math.sin(O.yaw) * Math.cos(O.pitch) * O.d, O.alvo.y + Math.sin(O.pitch) * O.d, O.alvo.z + Math.cos(O.yaw) * Math.cos(O.pitch) * O.d); cam.lookAt(O.alvo); cam.updateProjectionMatrix(); }
      try { E._presentFrame(); } catch (e) { /* ignora */ }
      st.rotulos.forEach(({ r, obj }) => { if (!st.nomes || !obj.visible) { r.style.display = 'none'; return; } const v = new T.Box3().setFromObject(obj).getCenter(new T.Vector3()).project(E.camera3); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) { r.style.display = 'none'; return; } r.style.display = 'block'; r.style.left = ((v.x + 1) / 2 * w) + 'px'; r.style.top = ((1 - v.y) / 2 * h) + 'px'; });
      if (o.separar) separar(st, rot3, w, h, dt0);
      st.raf = requestAnimationFrame(quadro);
    };
    st.raf = requestAnimationFrame(quadro);
    return st;
  }
  /* [378ª] "aprimore-o. Tanto nos desenhos, interações e explicações no 2D, quanto no 3D." — causa: cada nome ficava preso ao centro da peça, e num
     mecanismo com quinze peças juntas os nomes se cobriam até não dar para ler nenhum. Com opc.separar, quem bate em outro nome vai para uma coluna
     ao lado, na mesma ordem de altura, com um fio até a peça. st.margem = [px à esquerda, px à direita] que outra coisa já ocupa. */
  function separar(st, rot3, w, h, dt) {
    const L = st.rotulos.filter((q) => q.r.style.display !== 'none' && q.r.isConnected), mg = st.margem || [0, 0]; let s = rot3.querySelector('svg');
    L.forEach((q) => { if (q._t !== q.r.textContent) { q._t = q.r.textContent; q.lw = q.r.offsetWidth || 60; q.la = q.r.offsetHeight || 16; } q.ax = parseFloat(q.r.style.left); q.ay = parseFloat(q.r.style.top); q.fo = q.col ? 8 : 0; });
    let G = L.filter((a) => L.some((b) => a !== b && Math.abs(a.ax - b.ax) < (a.lw + b.lw) / 2 + 3 + a.fo && Math.abs(a.ay - b.ay) < (a.la + b.la) / 2 + 2 + a.fo)); L.forEach((q) => { q.col = false; });
    /* quem ficou solto pode estar no lugar aonde uma coluna foi parar: entra nela também, e as colunas são refeitas */
    for (let volta = 0; volta < 5 && G.length; volta++) {
      G.sort((a, b) => a.ax - b.ax); const meio = Math.ceil(G.length / 2), x0 = G[0].ax, x1 = G[G.length - 1].ax;
      [G.slice(0, meio), G.slice(meio)].forEach((C, k) => {
        if (!C.length) return; const mw = Math.max(...C.map((q) => q.lw)), pa = C[0].la + 5, x = k ? Math.min(w - mg[1] - mw / 2 - 6, x1 + 52 + mw / 2) : Math.max(mg[0] + mw / 2 + 6, x0 - 52 - mw / 2); C.sort((a, b) => a.ay - b.ay);
        let y = C.reduce((t, q) => t + q.ay, 0) / C.length - (C.length - 1) * pa / 2; y = Math.max(pa * 1.4, Math.min(h - 6 - (C.length - 1) * pa, y)); C.forEach((q, i) => { q.col = true; q.lado = k; q.tx = x; q.ty = y + i * pa; });
      });
      const mais = L.filter((a) => !a.col && G.some((b) => Math.abs(a.ax - b.tx) < (a.lw + b.lw) / 2 + 3 + a.fo && Math.abs(a.ay - b.ty) < (a.la + b.la) / 2 + 2 + a.fo)); if (!mais.length) break; G = G.concat(mais);
    }
    const v = 1 - Math.exp(-(dt || 0.016) * 14); let fio = '', pt = '';
    L.forEach((q) => { const ox = q.col ? q.tx - q.ax : 0, oy = q.col ? q.ty - q.ay : 0; q.ox = q.ox == null ? ox : q.ox + (ox - q.ox) * v; q.oy = q.oy == null ? oy : q.oy + (oy - q.oy) * v; if (Math.abs(q.ox) + Math.abs(q.oy) < 0.6) return; const x = q.ax + q.ox, y = q.ay + q.oy, bx = x + (q.ox > 0 ? -1 : 1) * Math.min(q.lw / 2, Math.abs(q.ox)); q.r.style.left = x + 'px'; q.r.style.top = y + 'px'; fio += 'M' + bx.toFixed(1) + ' ' + (y - q.la * 0.8).toFixed(1) + 'L' + q.ax.toFixed(1) + ' ' + q.ay.toFixed(1); pt += 'M' + q.ax.toFixed(1) + ' ' + q.ay.toFixed(1) + 'h.01'; });
    if (!s) { if (!fio) return; rot3.insertAdjacentHTML('afterbegin', '<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path fill="none" stroke="#facc15" stroke-width="1" stroke-opacity=".75"/><path fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round"/></svg>'); s = rot3.querySelector('svg'); }
    if (s._d !== fio) { s._d = fio; s.children[0].setAttribute('d', fio); s.children[1].setAttribute('d', pt); }
  }
  /** botões "🔍 parte" + visão geral + raio-X + nomes + câmera lenta para uma cena3D */
  function controles3D(api, st, opc) {
    const o = opc || {};
    const itens = [['botao', '⤢ visão geral', () => st.geral()], ['check', 'nomes', st.nomes, (v) => { st.nomes = v; }]];
    if (o.raioX) itens.push(['check', 'raio-X', false, (v) => st.raioX(v)]);
    itens.push(['select', 'velocidade', [['1', 'tempo real'], ['4', '×1/4'], ['16', '×1/16']], '1', (v) => { st.lento = +v || 1; }]);
    itens.push(['botao', '⏯', () => { st.pausa = !st.pausa; }, 'Pausar/continuar o movimento']);
    controles(api, itens);
    const box = document.createElement('div'); box.className = 'ctl'; box.style.paddingTop = '0'; api.ctl.after(box);
    api.limpezas.push(() => box.remove());
    const refazer = () => { box.innerHTML = ''; (st.partes ? st.partes() : []).forEach(({ k, nome }) => { const b = document.createElement('button'); b.textContent = '🔍 ' + nome; b.onclick = () => st.focar(k); box.appendChild(b); }); };
    setTimeout(refazer, 400); st._refazerBotoes = refazer;
    return box;
  }

  /* ─────────────────────────── desenho 2D: utilidades ─────────────────────────── */
  const D = {
    seta(g, x0, y0, x1, y1, cor, larg) { const a = Math.atan2(y1 - y0, x1 - x0), L = 8 + (larg || 1.5) * 2; g.strokeStyle = g.fillStyle = cor || '#e2e8f0'; g.lineWidth = larg || 1.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - L * Math.cos(a - 0.4), y1 - L * Math.sin(a - 0.4)); g.lineTo(x1 - L * Math.cos(a + 0.4), y1 - L * Math.sin(a + 0.4)); g.closePath(); g.fill(); },
    rot(g, txt, x, y, opc) { const o = opc || {}; g.font = (o.peso || '') + ' ' + (o.tam || 12) + 'px ' + (o.fonte || 'system-ui'); g.textAlign = o.al || 'center'; g.textBaseline = o.base || 'middle'; if (o.fundo) { const w = g.measureText(txt).width + 8, h = (o.tam || 12) + 6; g.fillStyle = o.fundo; const xx = o.al === 'left' ? x - 4 : o.al === 'right' ? x - w + 4 : x - w / 2; g.fillRect(xx, y - h / 2, w, h); } g.fillStyle = o.cor || '#e2e8f0'; g.fillText(txt, x, y); },
    caixa(g, x, y, w, h, cor, borda, raio) { g.beginPath(); const r = raio || 6; g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); if (cor) { g.fillStyle = cor; g.fill(); } if (borda) { g.strokeStyle = borda; g.lineWidth = 1.2; g.stroke(); } },
    quebrar(g, txt, x, y, larg, alt, opc) { const o = opc || {}; g.font = (o.peso || '') + ' ' + (o.tam || 12) + 'px ' + (o.fonte || 'system-ui'); g.fillStyle = o.cor || '#cbd5e1'; g.textAlign = 'left'; g.textBaseline = 'top'; let linha = '', yy = y; String(txt).split(/\s+/).forEach((p) => { const t = linha ? linha + ' ' + p : p; if (g.measureText(t).width > larg && linha) { g.fillText(linha, x, yy); yy += alt; linha = p; } else linha = t; }); if (linha) g.fillText(linha, x, yy); return yy + alt; },
    regua(g, x0, y0, x1, y1, txt, cor) { g.strokeStyle = cor || '#94a3b8'; g.lineWidth = 1; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); D.rot(g, txt, (x0 + x1) / 2, (y0 + y1) / 2 - 9, { tam: 11, cor: cor || '#94a3b8', fundo: 'rgba(2,6,23,.75)' }); },
  };


  /* ─────────────────────────── animador genérico (cenário e estudos) ───────────────────────────
     Peças com userData.anim320 = { k, ... } se mexem sozinhas (fábricas de papel e de livros, farol):
       osc   { eixo, amp, per, fase }            vai e volta (translação senoidal)
       oscR  { eixo, amp, per, fase }            balança (rotação senoidal)
       rot   { eixo, vel }                       gira (rad/s)
       pulso { eixo, amp, per, fase, desce }     desce rápido e volta devagar (guilhotina, prensa, agulha)
       fila  { d: [dx,dy,dz], per }              os FILHOS correm ao longo de d, espaçados, e recomeçam (folhas, cadernos, livros na esteira)
       cresce{ eixos: 'xy', min, max, per }      cresce e recomeça (bobina de papel enchendo)
       uv    { vu, vv }                          textura correndo (tela formadora, feltros, esteiras) — material próprio
     registrar(g) no `depois` do modelo; o laço do cenário anima as peças registradas que estão na cena; o estudo anima pela raiz. */
  const Animador320 = {
    nos: new Set(),
    registrar(g) { g.traverse((x) => { const a = x.userData && x.userData.anim320; if (!a) return; if (a.k === 'uv' && x.isMesh && x.material && x.material.map && !x.userData._uvProprio) { x.material = x.material.clone(); x.material.map = x.material.map.clone(); x.material.map.needsUpdate = true; x.userData._uvProprio = true; } Animador320.nos.add(x); }); },
    um(x, dt) {
      const a = x.userData.anim320; if (!a) return; const u = x.userData; u._t = (u._t || 0) + dt; const t = u._t;
      if (!u._b) u._b = { p: x.position.clone(), r: x.rotation.clone(), s: x.scale.clone() };
      const b = u._b, e = a.eixo || 'y', fase = a.fase || 0;
      if (a.k === 'osc') x.position[e] = b.p[e] + a.amp * Math.sin(2 * Math.PI * (t / a.per + fase));
      else if (a.k === 'oscR') x.rotation[e] = b.r[e] + a.amp * Math.sin(2 * Math.PI * (t / a.per + fase));
      else if (a.k === 'rot') x.rotation[e] += (a.vel || 1) * dt * (a.mult || 1);
      else if (a.k === 'pulso') { const p = ((t / a.per + fase) % 1 + 1) % 1, d = a.desce || 0.18, v = p < d ? p / d : p < d + 0.12 ? 1 : Math.max(0, 1 - (p - d - 0.12) / (1 - d - 0.12)); x.position[e] = b.p[e] + a.amp * v; }
      else if (a.k === 'fila') { const n = x.children.length || 1; x.children.forEach((c, i) => { if (!c.userData._b0) c.userData._b0 = c.position.clone(); const f = ((t / a.per + i / n) % 1 + 1) % 1; c.position.set(c.userData._b0.x + a.d[0] * f, c.userData._b0.y + a.d[1] * f, c.userData._b0.z + a.d[2] * f); c.visible = !(a.some && (f < 0.02 || f > 0.98)); }); }
      else if (a.k === 'cresce') { const f = ((t / a.per + fase) % 1 + 1) % 1, k = a.min + (a.max - a.min) * f; (a.eixos || 'xy').split('').forEach((c) => { x.scale[c] = b.s[c] * k; }); }
      else if (a.k === 'uv' && x.material && x.material.map) { x.material.map.offset.x = (x.material.map.offset.x + (a.vu || 0) * dt) % 1; x.material.map.offset.y = (x.material.map.offset.y + (a.vv || 0) * dt) % 1; }
    },
    /** estudo: anima tudo dentro da raiz */
    passo(raiz, dt) { if (!raiz || !dt) return; raiz.traverse((x) => { if (x.userData && x.userData.anim320) Animador320.um(x, dt); }); },
    quadro(dt, view) { const eng = view && view._engine; if (!eng || !eng.scene || !Animador320.nos.size) return; Animador320.nos.forEach((x) => { let p = x, ok = false; while (p) { if (p === eng.scene) { ok = true; break; } p = p.parent; } if (!ok) { Animador320.nos.delete(x); return; } Animador320.um(x, dt); }); },
  };
  (function ligar() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligar, 600); return; } if (E._anim320) return; E._anim320 = true; E.porQuadro.push((dt, view) => { try { Animador320.quadro(Math.min(0.1, dt || 0.016), view); } catch (e) { /* nunca derruba o laço */ } }); })();
  window.Animador320 = Animador320;
  /** [375ª H] guardarAba(host, aba, montar): para as janelas de estudo que têm um só recipiente por aba (rádio, cinematógrafo, placa, direção) —
   *  guarda os nós da aba que sai (com o que foi mexido e a rolagem) e devolve os da que volta; montar() só na 1ª vez. */
  function guardarAba(host, aba, montar) {
    const G = host._abas375 || (host._abas375 = { m: {}, k: null }); if (G.k === aba) return false;
    if (G.k != null) G.m[G.k] = { nos: [...host.childNodes], rol: host.scrollTop, hid: host.hidden };
    G.k = aba; const v = G.m[aba]; if (v) { host.replaceChildren(...v.nos); host.hidden = v.hid; host.scrollTop = v.rol; return false; }
    host.replaceChildren(); montar(); host.scrollTop = 0; return true;
  }
  window.Estudo320 = { guardarAba, css, janela, controles, tela2D, cena3D, controles3D, falar, calar, vozPt, D, esc };
})();
