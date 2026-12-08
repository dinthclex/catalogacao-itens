/* =====================================================================================================================
 * js/os-simulators/system-phone/phone-os.js — [233ª rodada, 12/10/2026] SISTEMA OPERACIONAL DO CELULAR (window.PhoneOS).
 *
 * "CidadeOS": o celular (objeto 'smartphone' de od-telecom.js) tem um SO próprio, desenhado em HTML de verdade e PROJETADO sobre a tela 3D
 * do aparelho (como o CSS3DRenderer: os 4 cantos da tela são projetados pela câmera e uma homografia matrix3d deforma o <div> para cair
 * exatamente em cima do vidro). Ao abrir, a câmera vai até a tela com um tween (Foco3D); Esc ou o botão ⏻ fazem o caminho de volta.
 *   • Tela inicial: ícones arrastáveis (HTML5 drag-and-drop) para reordenar; arrastar para "🗑 Desinstalar" remove o app.
 *   • Loja: instala/desinstala apps (com barra de download; precisa de sinal de dados de uma ERB).
 *   • Navegador: o buscador local (SearchEngineInterpreter.montar) — perguntas sobre a cidade, comandos e diagnósticos.
 *   • Telefone: teclado, contatos (todos os aparelhos com número), chamadas pela central/ERB (GlobalTelecomAndRFGridEngine.chamar),
 *     recado na secretária; chamada recebida mostra Atender/Recusar.
 *   • Rádio (FM/AM das emissoras que alcançam o aparelho), Notícias (BroadcastManager), Clima, Rede (ERB, dBm, tecnologia),
 *     Ajustes (número, papel de parede, modo avião) e os instaláveis Calculadora, Lanterna (luz de verdade na cena), Notas e Jogo.
 * Estado gravado no objeto: obj.celular = { apps:[instalados], ordem:[ids], fundo, aviao, notas, recorde }.
 * Ao fechar, tudo é descartado (DOM, laço de projeção, rádio, luz da lanterna, plano de corte da câmera).
 * JavaScript global puro, sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const GT = () => window.GlobalTelecomAndRFGridEngine;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* catálogo de apps: sis = do sistema (não sai); padrao = vem instalado; mb = tamanho do download */
  const APPS = {
    telefone: { nome: 'Telefone', ic: '📞', cor: '#16a34a', sis: true },
    navegador: { nome: 'Navegador', ic: '🌐', cor: '#2563eb', sis: true, dados: true },
    loja: { nome: 'Loja', ic: '🛍️', cor: '#0ea5e9', sis: true, dados: true },
    config: { nome: 'Ajustes', ic: '⚙️', cor: '#6b7280', sis: true },
    radio: { nome: 'Rádio', ic: '📻', cor: '#f59e0b', padrao: true, mb: 6, desc: 'Sintoniza as emissoras FM/AM que alcançam o aparelho.' },
    noticias: { nome: 'Notícias', ic: '📰', cor: '#dc2626', padrao: true, mb: 9, desc: 'Manchetes ao vivo das emissoras da cidade.', dados: true },
    clima: { nome: 'Clima', ic: '⛅', cor: '#0284c7', padrao: true, mb: 4, desc: 'Tempo e temperatura agora.', dados: true },
    rede: { nome: 'Rede', ic: '📶', cor: '#7c3aed', padrao: true, mb: 2, desc: 'ERB que atende, potência (dBm), tecnologia e distância.' },
    calculadora: { nome: 'Calculadora', ic: '🧮', cor: '#475569', mb: 3, desc: 'Quatro operações com precedência.' },
    lanterna: { nome: 'Lanterna', ic: '🔦', cor: '#ca8a04', mb: 1, desc: 'Acende o flash: ilumina a cena 3D de verdade.' },
    notas: { nome: 'Notas', ic: '📝', cor: '#eab308', mb: 2, desc: 'Bloco de notas gravado no celular.' },
    jogo: { nome: 'Toque Rápido', ic: '🎯', cor: '#db2777', mb: 12, desc: 'Toque nos alvos em 20 s; o recorde fica gravado.' },
    relogio: { nome: 'Relógio', ic: '⏰', cor: '#0f766e', mb: 2, desc: 'Hora da cidade e cronômetro.' },
  };
  const SIS = Object.keys(APPS).filter((k) => APPS[k].sis);
  const CLASSICO = ['telefone', 'radio', 'calculadora', 'jogo', 'config'];
  const FUNDOS = ['linear-gradient(160deg,#1e3a8a,#7c3aed)', 'linear-gradient(160deg,#064e3b,#0ea5e9)', 'linear-gradient(160deg,#7c2d12,#f59e0b)', 'linear-gradient(160deg,#111827,#374151)'];

  function estado(o) {
    const c = Object.assign({}, o.celular || {}), cl = o.modelo === 'classico';
    if (!Array.isArray(c.apps)) c.apps = cl ? CLASSICO.filter((k) => !APPS[k].sis) : Object.keys(APPS).filter((k) => APPS[k].padrao);
    const vis = (cl ? CLASSICO.filter((k) => APPS[k].sis) : SIS).concat(c.apps);
    if (!Array.isArray(c.ordem)) c.ordem = vis.slice(); c.ordem = c.ordem.filter((k) => vis.includes(k)); vis.forEach((k) => { if (!c.ordem.includes(k)) c.ordem.push(k); });
    return c;
  }
  function gravar(o, c) { o.celular = c; if (GT() && GT()._gravar) GT()._gravar(o.id, { celular: c }); else if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { celular: c }); }

  /* ─────────────── homografia (CSS3D): retângulo W×H → quadrilátero projetado ─────────────── */
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
  const mulv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const base = (p) => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1], v = mulv(adj(m), [p[6], p[7], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
  function matriz3d(W, H, d) { const t = mul(base(d), adj(base([0, 0, W, 0, 0, H, W, H]))), n = t[8] || 1; for (let i = 0; i < 9; i++) t[i] /= n; return 'matrix3d(' + [t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(',') + ')'; }

  function refDe(g) { let r = null; g.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; }); return r; }
  function grupoDe(eng, id) { if (!eng || !eng._group) return null; return eng._group.children.find((g) => g.userData && g.userData.odTipo === 'smartphone' && (refDe(g) || {}).id === id) || null; }
  /* o grupo da parte 'tela' (a malha pode ter sido fundida com outras pelo ObjDet; os cantos saem das medidas da tela no referencial do grupo) */
  function telaDe(g) { let s = null; g.traverse((x) => { if (!s && x.userData && x.userData.parte === 'tela') s = x; }); return s; }

  const OS = {
    atual: null,
    APPS,
    /** Abre o celular `id`: no 3D, foca a câmera na tela e projeta o SO sobre ela; fora do 3D, mostra o aparelho na tela. */
    abrir(id) {
      const m = mapa(), o = m && (m.objects || []).find((q) => q.id === id); if (!o) return null; if (OS.atual) OS.fechar(true);
      const c = estado(o), cl = o.modelo === 'classico', V = window.View3D, eng = V && V._engine;
      const W = 360, tela = (window.ODTelecom && ODTelecom.SMART[o.modelo || 'padrao'] || { tela: [0.066, 0.14] }).tela, H = Math.round(W * tela[1] / tela[0]);
      const raiz = document.createElement('div'); raiz.id = 'celularTela'; raiz.className = 'celularUi' + (cl ? ' cl' : '');
      raiz.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;z-index:9998;overflow:hidden;border-radius:' + (cl ? 6 : 34) + 'px;background:' + FUNDOS[c.fundo || 0] + ';color:#fff;font:14px system-ui,sans-serif;user-select:none;box-shadow:0 0 0 1px rgba(0,0,0,.6)';
      raiz.innerHTML = '<style>' + CSS + '</style><div class="sb"><span data-op></span><span data-hora></span><span data-sig></span></div><div class="area" data-area></div><div class="nav"><button data-volta title="voltar">◀</button><button data-home title="início">●</button><button data-sair title="desligar a tela (Esc)">⏻</button></div>';
      document.body.appendChild(raiz);
      const S = OS.atual = { o, c, raiz, W, H, cl, app: null, raf: 0, eng, rad: null, luz: null, chUI: null, timers: [] };
      raiz.addEventListener('keydown', (e) => e.stopPropagation()); raiz.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
      raiz.querySelector('[data-home]').onclick = () => OS.home();
      raiz.querySelector('[data-volta]').onclick = () => (S.app ? OS.home() : null);
      raiz.querySelector('[data-sair]').onclick = () => OS.fechar();
      /* 3D: tween da câmera até a tela e projeção contínua */
      const g = eng && V._container && grupoDe(eng, id), malha = g && telaDe(g);
      if (malha && window.Foco3D) {
        const T = eng.THREE; malha.updateWorldMatrix(true, false); const ctr = new T.Vector3().setFromMatrixPosition(malha.matrixWorld);
        const nrm = new T.Vector3(0, 1, 0).transformDirection(malha.matrixWorld), topo = new T.Vector3(0, 0, -1).transformDirection(malha.matrixWorld);
        const fov = (eng.camera3 && eng.camera3.fov || 72) * Math.PI / 180, dist = (tela[1] / 2) / Math.tan(fov / 2) / 0.82;
        const pos = ctr.clone().addScaledVector(nrm, dist * Math.cos(0.12)).addScaledVector(topo, -dist * Math.sin(0.12)), dir = ctr.clone().sub(pos).normalize();
        S.malha = malha; S.tela = tela; if (eng.setClipPlanes) { S.clip = true; eng.setClipPlanes(0.005, null); }
        Foco3D.entrar({ id: 'celular', pose: { x: pos.x, y: pos.y, z: pos.z, yaw: Math.atan2(-dir.x, dir.z), pitch: Math.asin(Math.max(-1, Math.min(1, -dir.y))) }, dur: 0.9, aoSair: () => { if (OS.atual === S) OS.fechar(true); } });
        const passo = () => { if (OS.atual !== S) return; OS._projetar(S); S.raf = requestAnimationFrame(passo); }; S.raf = requestAnimationFrame(passo);
      } else {
        const esc1 = Math.min(1, (innerHeight - 60) / H); raiz.style.transform = 'translate(' + Math.round(innerWidth / 2 - W * esc1 / 2) + 'px,' + Math.round(innerHeight / 2 - H * esc1 / 2) + 'px) scale(' + esc1 + ')';
        S.fora3D = true; S.escKey = (e) => { if (e.key === 'Escape') OS.fechar(); }; window.addEventListener('keydown', S.escKey);
      }
      S.timers.push(setInterval(() => OS._status(S), 1000)); OS._status(S); OS.home();
      return S;
    },
    _projetar(S) {
      const eng = S.eng, cam = eng && eng.camera3, cv = (window.View3D && View3D._container && View3D._container.querySelector('#v3d-canvas')) || (eng && eng.renderer && eng.renderer.domElement);   /* o canvas visível (o renderer pode ser compartilhado) */ if (!cam || !cv || !S.malha) return;
      const T = eng.THREE, tw = S.tela[0] / 2, th = S.tela[1] / 2, CANT = [[-tw, -th], [tw, -th], [-tw, th], [tw, th]], r = cv.getBoundingClientRect(), v = new T.Vector3(), d = []; S.malha.updateWorldMatrix(true, false); cam.updateMatrixWorld();
      let atras = false; for (let i = 0; i < 4; i++) { v.set(CANT[i][0], 0.0004, CANT[i][1]).applyMatrix4(S.malha.matrixWorld); const vc = v.clone().applyMatrix4(cam.matrixWorldInverse); if (vc.z > -0.001) atras = true; v.project(cam); d.push(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); }
      /* cantos: 0 = sup. esq., 1 = sup. dir., 2 = inf. esq., 3 = inf. dir. (o topo do aparelho fica em −z local) */
      S.raiz.style.visibility = atras ? 'hidden' : 'visible'; if (!atras) S.raiz.style.transform = matriz3d(S.W, S.H, d); S.cantos = d;
    },
    _sinal(S) { if (S.c.aviao) return { barras: 0, motivo: 'modo avião ligado.' }; const G = GT(), m = mapa(); return G && m ? G.sinal(m, S.o.x, S.o.y) : { barras: 0, motivo: 'sem telecom.' }; },
    _status(S) {
      const q = (s) => S.raiz.querySelector(s), si = OS._sinal(S), TM = window.TimeManager, h = TM && TM.hora ? TM.hora() : new Date().getHours() + new Date().getMinutes() / 60;
      q('[data-hora]').textContent = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
      q('[data-op]').textContent = S.c.aviao ? '✈️' : si.barras ? (si.operadora || 'Operadora') + ' ' + (si.tec || '4G') : 'Sem serviço';
      q('[data-sig]').innerHTML = '<span class="bars">' + [1, 2, 3, 4].map((b) => '<i style="height:' + (3 + b * 2) + 'px;opacity:' + (b <= si.barras ? 1 : 0.25) + '"></i>').join('') + '</span> 🔋';
      OS._chamadaRecebida(S);
    },
    /* chamada para este celular: tela de Atender/Recusar */
    _chamadaRecebida(S) {
      const G = GT(); if (!G || !G.chamadas || S.app === 'entrando' || S.app === 'emChamada') return; const ch = [...G.chamadas.values()].find((x) => x.para === S.o.id && x.fase === 'chamando'); if (!ch) return;
      const m = mapa(), org = (m.objects || []).find((q) => q.id === ch.de), num = org ? G.numeroDe(m, org.id) : ch.de;
      const a = OS._abrirArea(S, 'entrando', 'Chamada'); a.innerHTML = '<div class="inc"><div style="font-size:46px">📲</div><div style="font-size:20px;margin:8px 0">' + esc(org && org.nome || 'Desconhecido') + '</div><div class="mut">' + esc(num) + '</div><div class="row"><button class="red" data-rec>Recusar</button><button class="green" data-at>Atender</button></div></div>';
      a.querySelector('[data-at]').onclick = () => { const c2 = G.atender(S.o.id); if (c2) { OS._emChamada(S, c2, 'Em conversa com ' + (org && org.nome || num)); if (G.falar) G.falar('Alô?'); } };
      a.querySelector('[data-rec]').onclick = () => { G.desligar(ch.id); OS.home(); };
    },
    _abrirArea(S, app, titulo) { S.app = app; const a = S.raiz.querySelector('[data-area]'); OS._limparApp(S); a.innerHTML = ''; a.className = 'area' + (app ? ' app' : ''); if (app && titulo) { const h = document.createElement('div'); h.className = 'tit'; h.textContent = titulo; a.appendChild(h); } const b = document.createElement('div'); b.className = 'corpo'; a.appendChild(b); return b; },
    _limparApp(S) { if (S.appFim) { try { S.appFim(); } catch (e) { /* ignora */ } S.appFim = null; } },
    /** Tela inicial com ícones arrastáveis. */
    home() {
      const S = OS.atual; if (!S) return; const a = OS._abrirArea(S, null); S.app = null; const c = S.c;
      a.innerHTML = '<div class="lixo" data-lixo>🗑 Desinstalar</div><div class="grid" data-grid>' + c.ordem.map((k) => APPS[k] ? '<div class="ic" draggable="true" data-app="' + k + '"><b style="background:' + APPS[k].cor + '">' + APPS[k].ic + '</b><span>' + esc(APPS[k].nome) + '</span></div>' : '').join('') + '</div><div class="dock mut">' + esc(S.o.nome || 'Celular') + ' · Nº ' + esc(GT() ? GT().numeroDe(mapa(), S.o.id) : '') + '</div>';
      let arr = null; const lixo = a.querySelector('[data-lixo]');
      a.querySelectorAll('[data-app]').forEach((el) => {
        el.addEventListener('click', () => OS.abrirApp(el.dataset.app));
        el.addEventListener('dragstart', (e) => { arr = el.dataset.app; el.classList.add('arr'); try { e.dataTransfer.setData('text/plain', arr); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* ignora */ } if (!APPS[arr].sis) lixo.classList.add('on'); });
        el.addEventListener('dragend', () => { el.classList.remove('arr'); lixo.classList.remove('on'); arr = null; });
        el.addEventListener('dragover', (e) => { e.preventDefault(); });
        el.addEventListener('drop', (e) => { e.preventDefault(); const de = arr || (e.dataTransfer && e.dataTransfer.getData('text/plain')); if (de && de !== el.dataset.app) OS.mover(de, el.dataset.app); });
      });
      lixo.addEventListener('dragover', (e) => e.preventDefault());
      lixo.addEventListener('drop', (e) => { e.preventDefault(); const de = arr || (e.dataTransfer && e.dataTransfer.getData('text/plain')); if (de && !APPS[de].sis) OS.desinstalar(de); });
    },
    /** Reordena: põe `app` antes de `antesDe`. */
    mover(app, antesDe) { const S = OS.atual; if (!S) return; const o = S.c.ordem.filter((k) => k !== app), i = antesDe ? o.indexOf(antesDe) : -1; o.splice(i < 0 ? o.length : i, 0, app); S.c.ordem = o; gravar(S.o, S.c); if (!S.app) OS.home(); },
    instalar(app, pronto) {
      const S = OS.atual; if (!S || !APPS[app] || APPS[app].sis || S.c.apps.includes(app)) return false; if (S.cl && !CLASSICO.includes(app)) return false;
      const fim = () => { if (OS.atual !== S) return; S.c.apps = S.c.apps.concat(app); S.c.ordem = S.c.ordem.concat(app); gravar(S.o, S.c); if (OS.atual === S && !S.app) OS.home(); if (typeof pronto === 'function') pronto(); };
      if (pronto === true) { fim(); return true; } const si = OS._sinal(S); if (!si.barras) return false; S.timers.push(setTimeout(fim, 300 + (APPS[app].mb || 2) * 900 / si.barras)); return true;
    },
    desinstalar(app) { const S = OS.atual; if (!S || !APPS[app] || APPS[app].sis) return false; S.c.apps = S.c.apps.filter((k) => k !== app); S.c.ordem = S.c.ordem.filter((k) => k !== app); gravar(S.o, S.c); if (!S.app) OS.home(); else if (S.app === app) OS.home(); return true; },
    abrirApp(app) {
      const S = OS.atual; if (!S || !APPS[app] || !S.c.ordem.includes(app)) return null; const A = APPS[app], b = OS._abrirArea(S, app, A.ic + ' ' + A.nome);
      if (A.dados && !OS._sinal(S).barras) { b.innerHTML = '<div class="vazio">📵 Sem conexão de dados.<br><span class="mut">' + esc(OS._sinal(S).motivo || '') + ' Coloque uma ERB (torre de celular) cobrindo este ponto.</span></div>'; return b; }
      try { (APPS_UI[app] || (() => { b.textContent = '…'; }))(S, b); } catch (e) { console.warn('[PhoneOS]', e); b.textContent = 'Erro no app.'; }
      return b;
    },
    _emChamada(S, ch, rot) {
      const G = GT(), b = OS._abrirArea(S, 'emChamada', '📞 Chamada'); b.innerHTML = '<div class="inc"><div style="font-size:40px">📞</div><div data-st style="margin:10px 0">' + esc(rot || '') + '</div><div data-rec style="display:none"><textarea data-txt rows="3" placeholder="Seu recado (após o sinal)…"></textarea><button class="blue" data-env>Enviar recado</button></div><div class="row"><button class="red" data-fim>Desligar</button></div></div>';
      const q = (s) => b.querySelector(s); S.chUI = ch;
      const atual = (c2) => { q('[data-st]').textContent = (FASES[c2.fase] || c2.fase) + (c2.toques && c2.fase === 'chamando' ? ' (' + c2.toques + ')' : '') + (c2.motivo ? ' — ' + c2.motivo : ''); q('[data-rec]').style.display = c2.gravando && /secretaria|robo/.test(c2.fase) ? 'block' : 'none'; if (c2.fase === 'encerrada') S.timers.push(setTimeout(() => { if (OS.atual === S && S.app === 'emChamada') OS.home(); }, 1500)); };
      if (ch.ui) { const ant = ch.ui.aoMudar; ch.ui.aoMudar = (c2) => { if (ant) try { ant(c2); } catch (e) { /* ignora */ } if (OS.atual === S && S.app === 'emChamada') atual(c2); }; } else ch.ui = { aoMudar: (c2) => { if (OS.atual === S && S.app === 'emChamada') atual(c2); } };
      q('[data-fim]').onclick = () => { G.desligar(ch.id); OS.home(); };
      q('[data-env]').onclick = () => { if (G.deixarRecado(ch.id, q('[data-txt]').value)) { q('[data-st]').textContent = '✅ Recado deixado.'; q('[data-rec]').style.display = 'none'; } };
      atual(ch);
    },
    /** Liga do celular para `numero` (API usada pelo app Telefone e pelos testes). */
    ligar(numero) { const S = OS.atual, G = GT(); if (!S || !G) return null; const si = OS._sinal(S); if (!si.barras) { const b = OS._abrirArea(S, 'emChamada', '📞 Chamada'); b.innerHTML = '<div class="vazio">📵 Sem sinal: ' + esc(si.motivo || '') + '</div>'; return null; } const ch = G.chamar(S.o.id, numero, { aoMudar() { /* trocado em _emChamada */ } }); if (ch) OS._emChamada(S, ch, 'Discando ' + numero + '…'); return ch; },
    fechar(semAnim) {
      const S = OS.atual; if (!S) return; OS.atual = null; cancelAnimationFrame(S.raf); S.timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); OS._limparApp(S);
      if (S.rad) { try { S.rad.parar(); } catch (e) { /* ignora */ } S.rad = null; } OS._luz(S, false);
      if (S.chUI && GT() && S.chUI.fase !== 'encerrada' && S.chUI.de === S.o.id) GT().desligar(S.chUI.id);
      if (S.clip && S.eng && S.eng.clearClipPlanes) S.eng.clearClipPlanes(); if (S.escKey) window.removeEventListener('keydown', S.escKey);
      S.raiz.remove(); if (window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'celular') Foco3D.sair(semAnim === true);
    },
    _luz(S, liga) {
      if (!liga) { if (S.luz) { S.luz.parent && S.luz.parent.remove(S.luz); S.luz.dispose && S.luz.dispose(); S.luz = null; } return; }
      const eng = S.eng; if (!eng || !eng.THREE || S.luz) return; const T = eng.THREE, L = new T.SpotLight(0xfff7e0, 6, 14, 0.6, 0.4, 1.4); const g = grupoDe(eng, S.o.id);
      if (g) { g.updateWorldMatrix(true, false); const p = new T.Vector3().setFromMatrixPosition(g.matrixWorld); L.position.set(p.x, p.y + 0.02, p.z); L.target.position.set(p.x, p.y + 3, p.z - 1.5); eng.scene.add(L); eng.scene.add(L.target); S.luz = L; }
    },
  };
  const FASES = { discando: '🔄 Discando…', chamando: '🔔 Chamando…', conversando: '🗣️ Em conversa', ocupado: '⛔ Ocupado', secretaria: '📼 Secretária eletrônica', robo: '🤖 Robô secretária', muda: '🔇 Linha muda', 'destino-mudo': '🔇 Destino com a linha muda', inexistente: '❓ Número inexistente', 'nao-atende': '😶 Ninguém atende', 'ocupado-fim': '⛔ Ocupado — tente mais tarde', encerrada: '📴 Chamada encerrada', 'sem-sinal': '📵 Sem sinal' };

  /* ─────────────── apps ─────────────── */
  const APPS_UI = {
    telefone(S, b) {
      const G = GT(), m = mapa(); if (!G || !m) { b.textContent = 'Telefonia indisponível.'; return; }
      const cont = (m.objects || []).filter((o) => o.id !== S.o.id && (G.ehAparelhoFixo(o) || G.ehCelular(o))).map((o) => ({ o, n: G.numeroDe(m, o.id) })).filter((x) => x.n).slice(0, 30);
      b.innerHTML = '<input data-num class="num" placeholder="número" inputmode="tel"><div class="tec">' + '123456789*0#'.split('').map((k) => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div><button class="green big" data-lig>📞 Ligar</button><div class="sub">Contatos</div>' + (cont.length ? cont.map((x) => '<div class="li" data-c="' + esc(x.n) + '">' + (G.ehCelular(x.o) ? '📱' : '☎️') + ' ' + esc(x.o.nome || x.o.tipo) + ' <span class="mut">' + esc(x.n) + '</span></div>').join('') : '<div class="mut">Nenhum outro aparelho com número.</div>');
      const n = b.querySelector('[data-num]'); b.addEventListener('click', (e) => { const k = e.target.closest('[data-k]'); if (k) { n.value += k.dataset.k; if (G.tocar && G.SOM) G.tocar((ctx, d) => G.SOM.bipe(ctx, d, 697 + (+k.dataset.k || 0) * 40, 0.12), S.o.id); } const c = e.target.closest('[data-c]'); if (c) n.value = c.dataset.c; });
      b.querySelector('[data-lig]').onclick = () => { if (n.value.trim()) OS.ligar(n.value.trim()); };
    },
    navegador(S, b) { const box = document.createElement('div'); box.style.cssText = 'height:100%;border-radius:10px;overflow:hidden'; b.appendChild(box); if (!window.SearchEngineInterpreter) { box.textContent = 'Buscador indisponível.'; return; } const h = SearchEngineInterpreter.montar(box, { origem: 'celular' }); S.busca = h; S.appFim = () => { S.busca = null; h.destruir && h.destruir(); }; },
    loja(S, b) {
      const pinta = () => { const l = Object.keys(APPS).filter((k) => !APPS[k].sis && (!S.cl || CLASSICO.includes(k))); b.innerHTML = l.map((k) => { const A = APPS[k], inst = S.c.apps.includes(k); return '<div class="loja"><b style="background:' + A.cor + '">' + A.ic + '</b><div style="flex:1"><div>' + esc(A.nome) + ' <span class="mut">' + (A.mb || 1) + ' MB</span></div><div class="mut" style="font-size:11px">' + esc(A.desc || '') + '</div><div class="prog" data-p="' + k + '"><i></i></div></div><button data-a="' + k + '" class="' + (inst ? 'red' : 'blue') + '">' + (inst ? 'Desinstalar' : 'Instalar') + '</button></div>'; }).join(''); };
      pinta(); b.addEventListener('click', (e) => { const bt = e.target.closest('[data-a]'); if (!bt) return; const k = bt.dataset.a; if (S.c.apps.includes(k)) { OS.desinstalar(k); pinta(); return; } bt.disabled = true; bt.textContent = 'Baixando…'; const p = b.querySelector('[data-p="' + k + '"]'); p.classList.add('on'); if (!OS.instalar(k, () => { if (OS.atual === S && S.app === 'loja') pinta(); })) { bt.textContent = 'Sem sinal'; } });
    },
    config(S, b) {
      const G = GT(), m = mapa(), si = OS._sinal(S);
      b.innerHTML = '<div class="li">📱 ' + esc(S.o.nome || 'Celular') + ' — CidadeOS 1.0</div><div class="li">Número: <b>' + esc(G ? G.numeroDe(m, S.o.id) : '') + '</b></div><div class="li">Rede: ' + (si.barras ? esc(si.nome || '') + ' · ' + esc(si.tec || '') : esc(si.motivo || 'sem serviço')) + '</div><label class="li"><input type="checkbox" data-av ' + (S.c.aviao ? 'checked' : '') + '> ✈️ Modo avião</label><div class="sub">Papel de parede</div><div class="row">' + FUNDOS.map((f, i) => '<button data-f="' + i + '" style="width:54px;height:54px;border-radius:12px;background:' + f + ';border:' + ((S.c.fundo || 0) === i ? '3px solid #fff' : '1px solid #0004') + '"></button>').join('') + '</div><div class="sub">Apps instalados: ' + S.c.apps.length + '</div>';
      b.querySelector('[data-av]').onchange = (e) => { S.c.aviao = e.target.checked; gravar(S.o, S.c); OS._status(S); APPS_UI.config(S, b); };
      b.querySelectorAll('[data-f]').forEach((x) => { x.onclick = () => { S.c.fundo = +x.dataset.f; gravar(S.o, S.c); S.raiz.style.background = FUNDOS[S.c.fundo]; APPS_UI.config(S, b); }; });
    },
    radio(S, b) {
      const G = GT(), m = mapa(); const l = G ? G.frequenciasEm(m, S.o.x, S.o.y, null) : [];
      b.innerHTML = l.length ? '<div class="mut">Emissoras que alcançam o aparelho (fone = antena):</div>' + l.map((e) => '<div class="li" data-e="' + esc(e.id) + '">📻 <b>' + esc(e.freq) + ' ' + esc(e.unidade) + '</b> ' + esc(e.nome) + ' <span class="mut">' + (e.dist / 1000).toFixed(1) + ' km</span></div>').join('') + '<button class="red big" data-stop>⏹ Parar</button><div class="mut" data-tocando></div>' : '<div class="vazio">📻 Nenhuma emissora alcança este ponto. Coloque uma Emissora de rádio (FM/AM) na cidade.</div>';
      b.addEventListener('click', (e) => { const it = e.target.closest('[data-e]'); if (it) { if (S.rad) S.rad.parar(); const est = l.find((x) => x.id === it.dataset.e); S.rad = window.BroadcastManager ? BroadcastManager.tocarReceptor(S.o.id, est) : null; S.radEst = est; const t = b.querySelector('[data-tocando]'); if (t) t.textContent = '▶ ' + est.nome; } if (e.target.closest('[data-stop]') && S.rad) { S.rad.parar(); S.rad = null; S.radEst = null; } });
    },
    noticias(S, b) { const BM = window.BroadcastManager, l = BM ? BM.manchetes(8) : []; b.innerHTML = l.length ? l.map((x) => '<div class="news"><b>' + esc(x.titulo) + '</b>' + (x.fonte ? '<div class="mut">' + esc(x.fonte) + '</div>' : '') + '</div>').join('') : '<div class="vazio">Sem notícias.</div>'; },
    clima(S, b) { const r = window.SearchEngineInterpreter ? SearchEngineInterpreter.responder('como está o clima agora', { origem: 'celular' }) : { texto: 'Sem clima.' }; b.innerHTML = '<div class="clima">' + esc(r.texto) + '</div>'; },
    rede(S, b) { const si = OS._sinal(S); b.innerHTML = si.barras ? '<div class="li">Torre: <b>' + esc(si.nome) + '</b></div><div class="li">Tecnologia: ' + esc(si.tec) + '</div><div class="li">Potência recebida: <b>' + si.dBm + ' dBm</b> (' + si.barras + '/4 barras)</div><div class="li">Distância: ' + Math.round(si.dist) + ' m de ' + Math.round(si.raio) + ' m de raio</div>' : '<div class="vazio">📵 ' + esc(si.motivo || 'Sem serviço') + '</div>'; },
    calculadora(S, b) {
      b.innerHTML = '<div class="visor" data-v>0</div><div class="tec calc">' + ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+', 'C'].map((k) => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>'; let ex = ''; const v = b.querySelector('[data-v]');
      b.addEventListener('click', (e) => { const k = e.target.closest('[data-k]'); if (!k) return; const t = k.dataset.k; if (t === 'C') ex = ''; else if (t === '=') ex = String(calcular(ex)); else ex += t; v.textContent = ex.replace(/\./g, ',') || '0'; });
    },
    lanterna(S, b) { b.innerHTML = '<div class="vazio"><button class="big" data-l style="font-size:56px;background:none">🔦</button><div data-st>Desligada</div></div>'; const st = b.querySelector('[data-st]'); b.querySelector('[data-l]').onclick = () => { const on = !S.luz; OS._luz(S, on); st.textContent = S.luz ? 'Ligada' : 'Desligada'; S.raiz.querySelector('[data-area]').style.background = S.luz ? '#fffbe6' : ''; }; },
    notas(S, b) { b.innerHTML = '<textarea data-n style="width:100%;height:85%;box-sizing:border-box;border-radius:10px;border:0;padding:10px;font:14px system-ui">' + esc(S.c.notas || '') + '</textarea>'; let t = null; b.querySelector('[data-n]').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { S.c.notas = e.target.value; gravar(S.o, S.c); }, 500); }); S.appFim = () => clearTimeout(t); },
    jogo(S, b) {
      b.innerHTML = '<div class="mut">Toque nos alvos! Recorde: <b data-r>' + (S.c.recorde || 0) + '</b></div><div data-cp style="position:relative;height:78%;background:#0003;border-radius:12px;margin-top:6px"></div><div data-pl class="mut">Pontos: 0 · 20 s</div><button class="blue big" data-ini>Começar</button>';
      const cp = b.querySelector('[data-cp]'); let pts = 0, t0 = 0, tm = null;
      const alvo = () => { cp.innerHTML = '<button data-alvo style="position:absolute;left:' + (5 + Math.random() * 75) + '%;top:' + (5 + Math.random() * 80) + '%;width:44px;height:44px;border-radius:50%;background:#db2777;border:3px solid #fff"></button>'; };
      const fim = () => { clearInterval(tm); tm = null; cp.innerHTML = '<div class="vazio">Fim! ' + pts + ' pontos.</div>'; if (pts > (S.c.recorde || 0)) { S.c.recorde = pts; gravar(S.o, S.c); b.querySelector('[data-r]').textContent = pts; } };
      b.querySelector('[data-ini]').onclick = () => { pts = 0; t0 = performance.now(); alvo(); clearInterval(tm); tm = setInterval(() => { const r = 20 - (performance.now() - t0) / 1000; b.querySelector('[data-pl]').textContent = 'Pontos: ' + pts + ' · ' + Math.max(0, Math.ceil(r)) + ' s'; if (r <= 0) fim(); }, 200); };
      cp.addEventListener('click', (e) => { if (e.target.closest('[data-alvo]') && tm) { pts++; alvo(); } }); S.appFim = () => clearInterval(tm);
    },
    relogio(S, b) { b.innerHTML = '<div class="visor" data-h style="font-size:44px;text-align:center"></div><div class="visor" data-c style="text-align:center">00:00,0</div><div class="row"><button class="blue" data-ini>Iniciar/Parar</button><button data-z>Zerar</button></div>'; let c0 = 0, acc = 0, rod = false; const tm = setInterval(() => { const TM = window.TimeManager, h = TM && TM.hora ? TM.hora() : 12; b.querySelector('[data-h]').textContent = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); const t = acc + (rod ? (performance.now() - c0) / 1000 : 0); b.querySelector('[data-c]').textContent = String(Math.floor(t / 60)).padStart(2, '0') + ':' + (t % 60).toFixed(1).padStart(4, '0').replace('.', ','); }, 100); b.querySelector('[data-ini]').onclick = () => { if (rod) acc += (performance.now() - c0) / 1000; else c0 = performance.now(); rod = !rod; }; b.querySelector('[data-z]').onclick = () => { acc = 0; c0 = performance.now(); }; S.appFim = () => clearInterval(tm); },
  };
  /* calculadora: × e ÷ antes de + e − (sem eval) */
  function calcular(ex) {
    const tk = String(ex).replace(/,/g, '.').match(/(\d+\.?\d*|[+−×÷])/g) || []; const num = [], op = []; let esperaNum = true, neg = false;
    tk.forEach((t) => { if (/^[\d.]/.test(t)) { num.push((neg ? -1 : 1) * parseFloat(t)); neg = false; esperaNum = false; } else if (esperaNum && t === '−') neg = !neg; else { op.push(t); esperaNum = true; } });
    for (let i = 0; i < op.length;) { if (op[i] === '×' || op[i] === '÷') { const r = op[i] === '×' ? num[i] * num[i + 1] : num[i] / num[i + 1]; num.splice(i, 2, r); op.splice(i, 1); } else i++; }
    let r = num[0] || 0; op.forEach((o, i) => { r = o === '+' ? r + num[i + 1] : r - num[i + 1]; }); return Number.isFinite(r) ? Math.round(r * 1e9) / 1e9 : 'Erro';
  }
  OS.calcular = calcular;

  const CSS = '.celularUi *{box-sizing:border-box}.celularUi button{font:inherit;cursor:pointer;border:0;border-radius:10px;padding:8px 10px;background:#e5e7eb;color:#111}.celularUi .sb{height:34px;display:flex;justify-content:space-between;align-items:center;padding:6px 22px 0;font-size:12px;font-weight:600}.celularUi .bars{display:inline-flex;gap:2px;align-items:flex-end}.celularUi .bars i{display:inline-block;width:3px;background:#fff;border-radius:1px}'
    + '.celularUi .area{position:absolute;top:34px;bottom:44px;left:0;right:0;overflow:auto;padding:10px 14px}.celularUi .area.app{background:#f8fafc;color:#111;border-radius:16px 16px 0 0}.celularUi .tit{font:700 18px system-ui;margin:2px 0 8px}.celularUi .corpo{height:calc(100% - 36px)}'
    + '.celularUi .nav{position:absolute;bottom:0;left:0;right:0;height:44px;display:flex;justify-content:space-around;align-items:center;background:#0006}.celularUi .nav button{background:none;color:#fff;font-size:18px;padding:4px 16px}'
    + '.celularUi .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 6px;margin-top:18px}.celularUi .ic{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;text-shadow:0 1px 2px #0008;cursor:pointer}.celularUi .ic b{width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 3px 8px #0005}.celularUi .ic.arr{opacity:.4}'
    + '.celularUi .lixo{display:none;text-align:center;padding:10px;border:2px dashed #fca5a5;border-radius:12px;background:#7f1d1d99}.celularUi .lixo.on{display:block}.celularUi .dock{position:absolute;bottom:6px;left:0;right:0;text-align:center;font-size:11px}.celularUi .mut{opacity:.7;font-size:12px}'
    + '.celularUi .num{width:100%;font-size:24px;text-align:center;padding:8px;border-radius:10px;border:1px solid #cbd5e1}.celularUi .tec{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.celularUi .tec.calc{grid-template-columns:repeat(4,1fr)}.celularUi .tec button{font-size:20px;padding:12px}.celularUi .big{width:100%;padding:12px;margin:6px 0}'
    + '.celularUi .green{background:#16a34a!important;color:#fff!important}.celularUi .red{background:#dc2626!important;color:#fff!important}.celularUi .blue{background:#2563eb!important;color:#fff!important}.celularUi .sub{font-weight:700;margin:12px 0 4px}.celularUi .li{padding:9px 4px;border-bottom:1px solid #e2e8f0;cursor:pointer;display:block}'
    + '.celularUi .row{display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap}.celularUi .inc{text-align:center;padding-top:40px}.celularUi .inc textarea,.celularUi textarea{width:100%;border-radius:8px;border:1px solid #cbd5e1;padding:6px}.celularUi .vazio{text-align:center;padding:40px 10px}'
    + '.celularUi .loja{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #e2e8f0}.celularUi .loja>b{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px}.celularUi .prog{height:4px;background:#e2e8f0;border-radius:2px;margin-top:4px;display:none}.celularUi .prog.on{display:block}.celularUi .prog.on i{display:block;height:100%;width:100%;background:#2563eb;animation:progressoBarra 3s linear}@keyframes progressoBarra{from{width:0}to{width:100%}}'
    + '.celularUi .news{padding:10px 0;border-bottom:1px solid #e2e8f0}.celularUi .clima{font-size:20px;padding:30px 6px;text-align:center}.celularUi .visor{font:600 30px ui-monospace,monospace;text-align:right;padding:12px;background:#111827;color:#a7f3d0;border-radius:10px;min-height:56px}'
    + '.celularUi.cl{font-size:12px}.celularUi.cl .grid{grid-template-columns:repeat(5,1fr);gap:6px}.celularUi.cl .ic b{width:44px;height:44px;font-size:22px;border-radius:8px}';

  /** [260ª] registro de apps de fora (ex.: "Robôs" — js/objetos/od-robos-programas.js): def = { nome, ic, cor, padrao?, mb?, desc?, dados? },
   *  ui(S, b) desenha o app na área b (S.timers / S.appFim para limpeza). Aparece na Loja; com padrao:true vem instalado nos celulares novos. */
  OS.registrarApp = function (k, def, ui) { if (!k || !def || typeof ui !== 'function') return false; APPS[k] = def; APPS_UI[k] = ui; return true; };
  window.PhoneOS = OS;
})();
