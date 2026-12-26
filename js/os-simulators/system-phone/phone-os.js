/* =====================================================================================================================
 * js/os-simulators/system-phone/phone-os.js — [233ª rodada, 12/10/2026] SISTEMA OPERACIONAL DO CELULAR (window.PhoneOS). Refeito na [376ª].
 *
 * Pedido da 376ª (literal): "Sobre os objetos celular, torne sua sistemática mais robusta. Deve apresentar a hora, trocar o fuso, acessar a
 * internet de verdade e do sistema simulado de PCs, se tiver alguma rede disponível por um objeto AP no cenário, deve ser possível conectar nela.
 * Poder acessar o AP, pelo endereço IP dele. [...] Faças as transições que há nas telas do celular Android e Smartfone. [...] Os apps do sistema
 * simulado de PCs devem funcionar no celular. Atualmente, a tela do celular fica imóvel na tela, deve ser possível manipular o aparelhor e
 * movimentá-lo. Ao acessar o objeto celular [...] pelo 'Interagir' (na 'Galeria'), se sair do 'Ver em 3D' dali, a tela fixa acaba por ficar ainda
 * sendo mostrada."
 *
 * Causas: a tela era um <div> preso na página, colado por homografia sobre o vidro do aparelho com a câmera travada (por isso "imóvel"); nada
 * avisava o celular quando o 3D era desmontado; havia um único app aberto por vez, sem transição; a rede só existia pela torre de celular.
 *
 * Como funciona:
 *   • NA MÃO (padrão): js/os-simulators/system-phone/celular-corpo-376.js desenha o aparelho inteiro (frente, costas, lados, botões) e deixa
 *     arrastar, girar, ampliar e deitar. NO LUGAR (📍): a câmera vai até a tela do aparelho na cena, com a projeção exata sobre o vidro.
 *   • Camadas: papel de parede, tela inicial, gaveta de apps, apps abertos (ficam vivos nos Recentes), painel de ajustes rápidos, tela de
 *     bloqueio, barra de estado e navegação (3 botões ou gestos).
 *   • Hora: a do cenário (TimeManager) ou a deste computador, em qualquer fuso (regras de cada cidade pelo Intl do navegador).
 *   • Apps de sistema e Ajustes: celular-apps-376.js. Rede Wi-Fi e IP: js/core/rede-376.js. Dados móveis: torre (ERB) da telefonia.
 *   • Fecha sozinho quando a tela que o abriu (3D, Interagir da Galeria, visualizador) sai da página.
 * Estado gravado no objeto: obj.celular = { apps, ordem, fundo, aviao, dados, wifi:{ligado,ap,senhas}, fuso, relogio, h24, nav, rotacao, brilho,
 *   volume, bat, alarmes, cidades, notas, recorde }. JavaScript global puro, sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const GT = () => window.GlobalTelecomAndRFGridEngine, R3 = () => window.Rede376;
  const mapa = () => (window.PCSim && PCSim.mapaAtivo && PCSim.mapaAtivo()) || (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d2 = (n) => String(n).padStart(2, '0');

  /* catálogo de apps: sis = do sistema (não sai); padrao = vem instalado; mb = tamanho do download */
  const APPS = {
    telefone: { nome: 'Telefone', ic: '📞', cor: '#16a34a', sis: true },
    navegador: { nome: 'Navegador', ic: '🌐', cor: '#2563eb', sis: true },
    loja: { nome: 'Loja', ic: '🛍️', cor: '#0ea5e9', sis: true, dados: true },
    config: { nome: 'Ajustes', ic: '⚙️', cor: '#6b7280', sis: true },
    relogio: { nome: 'Relógio', ic: '⏰', cor: '#0f766e', sis: true },
    radio: { nome: 'Rádio', ic: '📻', cor: '#f59e0b', padrao: true, mb: 6, desc: 'Sintoniza as emissoras FM/AM que alcançam o aparelho.' },
    noticias: { nome: 'Notícias', ic: '📰', cor: '#dc2626', padrao: true, mb: 9, desc: 'Manchetes ao vivo das emissoras da cidade.', dados: true },
    clima: { nome: 'Clima', ic: '⛅', cor: '#0284c7', padrao: true, mb: 4, desc: 'Tempo e temperatura agora.', dados: true },
    rede: { nome: 'Rede', ic: '📶', cor: '#7c3aed', padrao: true, mb: 2, desc: 'Torre e Wi-Fi: potência, IP, MAC, teste de velocidade e ping.' },
    calculadora: { nome: 'Calculadora', ic: '🧮', cor: '#475569', padrao: true, mb: 3, desc: 'Quatro operações com precedência.' },
    lanterna: { nome: 'Lanterna', ic: '🔦', cor: '#ca8a04', padrao: true, mb: 1, desc: 'Acende o flash: ilumina a cena 3D de verdade.' },
    notas: { nome: 'Notas', ic: '📝', cor: '#eab308', padrao: true, mb: 2, desc: 'Bloco de notas gravado no celular.' },
    jogo: { nome: 'Toque Rápido', ic: '🎯', cor: '#db2777', mb: 12, desc: 'Toque nos alvos em 20 s; o recorde fica gravado.' },
  };
  const SIS = Object.keys(APPS).filter((k) => APPS[k].sis);
  const CLASSICO = ['telefone', 'relogio', 'radio', 'calculadora', 'jogo', 'config'];
  const FUNDOS = ['linear-gradient(160deg,#1e3a8a,#7c3aed)', 'linear-gradient(160deg,#064e3b,#0ea5e9)', 'linear-gradient(160deg,#7c2d12,#f59e0b)', 'linear-gradient(160deg,#111827,#374151)', 'radial-gradient(circle at 70% 20%,#fda4af,#be185d 45%,#3b0764)', 'radial-gradient(circle at 20% 80%,#a7f3d0,#0f766e 50%,#042f2e)'];

  function estado(o) {
    const c = Object.assign({}, o.celular || {}), cl = o.modelo === 'classico';
    if (!Array.isArray(c.apps)) c.apps = cl ? CLASSICO.filter((k) => !APPS[k].sis) : Object.keys(APPS).filter((k) => APPS[k].padrao);
    const vis = (cl ? CLASSICO.filter((k) => APPS[k].sis) : SIS).concat(c.apps.filter((k) => !APPS[k] || !APPS[k].sis));
    if (!Array.isArray(c.ordem)) c.ordem = vis.slice(); c.ordem = c.ordem.filter((k, i, a) => vis.includes(k) && a.indexOf(k) === i); vis.forEach((k) => { if (!c.ordem.includes(k)) c.ordem.push(k); });
    c.wifi = Object.assign({ ligado: true, senhas: {} }, c.wifi || {}); c.fuso = c.fuso || 'auto'; c.relogio = c.relogio || 'cenario'; if (c.h24 == null) c.h24 = true; if (c.dados == null) c.dados = true; if (c.brilho == null) c.brilho = 1; if (c.volume == null) c.volume = 0.7; if (c.rotacao == null) c.rotacao = true; c.nav = c.nav || 'botoes';
    return c;
  }
  function gravar(o, c) { o.celular = c; if (GT() && GT()._gravar) GT()._gravar(o.id, { celular: c }); else if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { celular: c }); if (window.NetworkManager) NetworkManager._memo = null; }

  /* ─────────────── hora e fuso ─────────────── */
  const _fmt = {};
  /** diferença (min) do fuso `tz` para o UTC no instante t */
  function desvio(tz, t) { try { const f = _fmt[tz] || (_fmt[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })), p = {}; f.formatToParts(new Date(t)).forEach((x) => { p[x.type] = +x.value; }); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000) / 60000); } catch (e) { return -new Date(t).getTimezoneOffset(); } }
  /** instante atual como Date cujos campos getUTC* são a hora local do fuso escolhido */
  function agora(c, tz) {
    const T = window.TimeManager, real = Date.now(), aqui = -new Date(real).getTimezoneOffset(); let loc;
    if (c.relogio === 'cenario' && T && T.hora) { const b = T.fonte === 'cenario' ? new Date(2026, 0, T.dia || 1) : new Date(real); loc = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) + (T.horaExata ? T.horaExata() : T.hora()) * 3600000; } else loc = real + aqui * 60000;
    tz = tz || c.fuso; if (tz && tz !== 'auto') { const u = loc - aqui * 60000; loc = u + desvio(tz, u) * 60000; }
    return new Date(loc);
  }
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const horaTxt = (d, c) => { const h = d.getUTCHours(), m = d2(d.getUTCMinutes()); return c.h24 ? d2(h) + ':' + m : (h % 12 || 12) + ':' + m; };
  const dataTxt = (d) => DIAS[d.getUTCDay()].replace('-feira', '') + ', ' + d.getUTCDate() + ' de ' + MES[d.getUTCMonth()];

  /* ─────────────── homografia (CSS3D): retângulo W×H → quadrilátero projetado ─────────────── */
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
  const mulv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const base = (p) => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1], v = mulv(adj(m), [p[6], p[7], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
  function matriz3d(W, H, d) { const t = mul(base(d), adj(base([0, 0, W, 0, 0, H, W, H]))), n = t[8] || 1; for (let i = 0; i < 9; i++) t[i] /= n; return 'matrix3d(' + [t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(',') + ')'; }

  function refDe(g) { let r = null; g.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; }); return r; }
  function grupoDe(eng, id) { if (!eng || !eng._group) return null; return eng._group.children.find((g) => g.userData && g.userData.odTipo === 'smartphone' && (g.userData.odObjId === id || (refDe(g) || {}).id === id)) || null; }
  /* o grupo da parte 'tela' (a malha pode ter sido fundida com outras pelo ObjDet; os cantos saem das medidas da tela no referencial do grupo) */
  function telaDe(g) { let s = null; g.traverse((x) => { if (!s && x.userData && x.userData.parte === 'tela') s = x; }); return s; }

  /* ─────────────── movimento ─────────────── */
  const calmo = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const EMP = 'cubic-bezier(.2,0,0,1)', ACE = 'cubic-bezier(.3,0,.8,.15)';
  function animar(el, q, ms, ease, fim) { const f = () => { if (fim) fim(); }; if (!el || !el.animate || calmo()) { f(); return null; } const a = el.animate(q, { duration: ms, easing: ease || EMP, fill: 'none' }); let feito = false; const u = () => { if (!feito) { feito = true; f(); } }; a.onfinish = u; a.oncancel = u; return a; }
  const wifiSvg = (n, sem) => '<svg viewBox="0 0 24 18" width="17" height="13" style="vertical-align:-2px">' + [[12, 15.5, 2.2], [0, 6, 1], [0, 10, 2], [0, 14, 3]].map((a, i) => i === 0 ? '<circle cx="12" cy="15.4" r="1.9" fill="currentColor" opacity="' + (n > 0 ? 1 : 0.3) + '"/>' : '<path d="M' + (12 - a[1] * 0.72) + ' ' + (15.4 - a[1] * 0.72) + 'a' + a[1] + ' ' + a[1] + ' 0 0 1 ' + a[1] * 1.44 + ' 0" fill="none" stroke="currentColor" stroke-width="2.4" opacity="' + (n > i ? 1 : 0.3) + '"/>').join('') + (sem ? '<path d="M20 8v5" stroke="currentColor" stroke-width="2.2"/><circle cx="20" cy="16" r="1.3" fill="currentColor"/>' : '') + '</svg>';
  const barSvg = (n) => '<svg viewBox="0 0 16 13" width="16" height="13" style="vertical-align:-2px">' + [1, 2, 3, 4].map((b) => '<rect x="' + (b * 4 - 4) + '" y="' + (12 - b * 3) + '" width="3" height="' + b * 3 + '" rx=".6" fill="currentColor" opacity="' + (b <= n ? 1 : 0.3) + '"/>').join('') + '</svg>';
  const batSvg = (p) => '<svg viewBox="0 0 25 12" width="25" height="12" style="vertical-align:-2px"><rect x=".7" y=".7" width="20.6" height="10.6" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".75"/><rect x="22.6" y="3.8" width="1.8" height="4.4" rx=".9" fill="currentColor" opacity=".75"/><rect x="2.3" y="2.3" width="' + (17.4 * p / 100).toFixed(1) + '" height="7.4" rx="1.7" fill="' + (p <= 15 ? '#ef4444' : 'currentColor') + '"/></svg>';

  const OS = {
    atual: null, APPS, FUNDOS, APPS_UI: null, animar, esc, agora, horaTxt, dataTxt, desvio, wifiSvg, barSvg, mapa, grupoDe, telaDe, EMP,
    /** Abre o celular `id`: na mão (manipulável, dentro ou fora do 3D). opc.noLugar = câmera até a tela do aparelho na cena. */
    abrir(id, opc) {
      const m = mapa(), o = m && (m.objects || []).find((q) => q.id === id); if (!o) return null; if (OS.atual) OS.fechar(true);
      const c = estado(o), cl = o.modelo === 'classico', V = window.View3D, eng = V && V._container && V._container.isConnected ? V._engine : null;
      const tela = (window.ODTelecom && ODTelecom.SMART[o.modelo || 'padrao'] || { tela: [0.066, 0.14] }).tela, W = tela[0] > 0.1 ? 620 : cl ? 300 : 360, H = Math.round(W * tela[1] / tela[0]);
      const raiz = document.createElement('div'); raiz.id = 'celularTela'; raiz.className = 'celularUi' + (cl ? ' cl' : '') + (W > 500 ? ' larga' : ''); raiz.dataset.nav = cl ? 'botoes' : c.nav;
      raiz.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;transform-origin:0 0;border-radius:' + (cl ? 5 : 30) + 'px';
      raiz.innerHTML = '<style>' + CSS + '</style><div class="fundo"></div><div class="casa" data-casa></div><div class="gaveta" data-gav></div><div class="camadas" data-cam></div><div class="rec" data-rec></div><div class="qs" data-qs></div><div class="bloq" data-bloq></div>'
        + '<div class="sb" data-sb><span class="e"><b data-hora></b> <span data-nt></span></span><span class="d"><span data-op></span><span data-sig></span><span data-wf></span><span data-bat></span></span></div>'
        + '<div class="nav"><button data-volta title="Voltar" aria-label="Voltar"><i class="tri"></i></button><button data-home title="Início" aria-label="Início"><i class="bola"></i></button><button data-rectes title="Apps abertos" aria-label="Apps abertos"><i class="quad"></i></button><div class="pil" data-pil></div></div><div class="aviso" data-av></div><div class="escuro" data-esc></div><div class="apag" data-apag></div>';
      const S = OS.atual = { id, o, c, raiz, W, H, W0: W, H0: H, cl, app: null, abertos: [], raf: 0, eng, tela, rad: null, luz: null, chUI: null, timers: [], notas: [], cont: eng ? V._container : null, bloqueado: true };
      if (window.CelularCorpo376) CelularCorpo376.montar(S); else { raiz.style.position = 'fixed'; raiz.style.zIndex = 100010; document.body.appendChild(raiz); }
      ['keydown', 'keyup', 'keypress'].forEach((t) => raiz.addEventListener(t, (e) => { if (e.key !== 'Escape' || e.defaultPrevented) e.stopPropagation(); }));
      ['wheel', 'dblclick'].forEach((t) => raiz.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      raiz.querySelector('[data-home]').onclick = () => OS.home(); raiz.querySelector('[data-volta]').onclick = () => OS.voltar(); raiz.querySelector('[data-rectes]').onclick = () => (S.rec ? OS.recentes(false) : OS.recentes(true));
      gestos(S);
      if (c.bat) { const p = Math.min(100, c.bat.p + Math.max(0, Date.now() - c.bat.t) / 60000 * 1.2); c.bat = { p, t: Date.now() }; } else c.bat = { p: 82, t: Date.now() };
      S.timers.push(setInterval(() => OS._status(S), 500)); OS.fundo(S); casa(S); bloqueio(S, true); OS._status(S);
      if (opc && opc.noLugar) OS.noLugar(true);
      return S;
    },
    /** 📍 câmera até o aparelho na cena (true) ou de volta à mão (false). */
    noLugar(sim) {
      const S = OS.atual, V = window.View3D; if (!S) return false;
      if (!sim) { if (!S.malha) return false; S.trocando = true; cancelAnimationFrame(S.raf); S.malha = null; if (S.clip && S.eng.clearClipPlanes) S.eng.clearClipPlanes(); S.clip = false; if (window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'celular') Foco3D.sair(); S.trocando = false; if (window.CelularCorpo376) CelularCorpo376.montar(S); return true; }
      const eng = S.eng, g = eng && grupoDe(eng, S.o.id), malha = g && telaDe(g); if (!malha || !window.Foco3D) return false; if (window.CelularCorpo376) CelularCorpo376.soltar(S);
      const W = S.W0, H = S.H0; OS.medida(S, W, H); S.raiz.style.position = 'fixed'; S.raiz.style.zIndex = 100010; document.body.appendChild(S.raiz);
      const T = eng.THREE; malha.updateWorldMatrix(true, false); const ctr = new T.Vector3().setFromMatrixPosition(malha.matrixWorld);
      const nrm = new T.Vector3(0, 1, 0).transformDirection(malha.matrixWorld), topo = new T.Vector3(0, 0, -1).transformDirection(malha.matrixWorld);
      const fov = (eng.camera3 && eng.camera3.fov || 72) * Math.PI / 180, dist = (S.tela[1] / 2) / Math.tan(fov / 2) / 0.82;
      const pos = ctr.clone().addScaledVector(nrm, dist * Math.cos(0.12)).addScaledVector(topo, -dist * Math.sin(0.12)), dir = ctr.clone().sub(pos).normalize();
      S.malha = malha; if (eng.setClipPlanes) { S.clip = true; eng.setClipPlanes(0.005, null); }
      Foco3D.entrar({ id: 'celular', pose: { x: pos.x, y: pos.y, z: pos.z, yaw: Math.atan2(-dir.x, dir.z), pitch: Math.asin(Math.max(-1, Math.min(1, -dir.y))) }, dur: 0.9, teclas: () => false, aoSair: () => { if (OS.atual === S && !S.trocando) OS.noLugar(false); } });
      const passo = () => { if (OS.atual !== S || !S.malha) return; OS._projetar(S); S.raf = requestAnimationFrame(passo); }; S.raf = requestAnimationFrame(passo); return true;
    },
    _projetar(S) {
      const eng = S.eng, cam = eng && eng.camera3, cv = (window.View3D && View3D._container && View3D._container.querySelector('#v3d-canvas')) || (eng && eng.renderer && eng.renderer.domElement);   /* o canvas visível (o renderer pode ser compartilhado) */ if (!cam || !cv || !S.malha) return;
      const T = eng.THREE, tw = S.tela[0] / 2, th = S.tela[1] / 2, CANT = [[-tw, -th], [tw, -th], [-tw, th], [tw, th]], r = cv.getBoundingClientRect(), v = new T.Vector3(), d = []; S.malha.updateWorldMatrix(true, false); cam.updateMatrixWorld();
      let atras = false; for (let i = 0; i < 4; i++) { v.set(CANT[i][0], 0.0004, CANT[i][1]).applyMatrix4(S.malha.matrixWorld); const vc = v.clone().applyMatrix4(cam.matrixWorldInverse); if (vc.z > -0.001) atras = true; v.project(cam); d.push(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); }
      /* cantos: 0 = sup. esq., 1 = sup. dir., 2 = inf. esq., 3 = inf. dir. (o topo do aparelho fica em −z local) */
      S.raiz.style.visibility = atras ? 'hidden' : 'visible'; if (!atras) S.raiz.style.transform = matriz3d(S.W, S.H, d); S.cantos = d;
    },
    /** troca as medidas lógicas da tela (aparelho deitado ou em pé) */
    medida(S, W, H) { S.W = W; S.H = H; Object.assign(S.raiz.style, { width: W + 'px', height: H + 'px' }); S.raiz.classList.toggle('deit', W > H && !S.cl); S.abertos.forEach((i) => { if (i.aoMedir) try { i.aoMedir(); } catch (e) { /* ignora */ } }); if (S.rec) OS.recentes(true); },
    fundo(S) { S.raiz.querySelector('.fundo').style.background = FUNDOS[S.c.fundo || 0] || FUNDOS[0]; S.raiz.querySelector('[data-esc]').style.opacity = ((1 - S.c.brilho) * 0.8).toFixed(2); S.raiz.dataset.nav = S.cl ? 'botoes' : S.c.nav; },
    gravar(S) { gravar(S.o, S.c); },

    /* ─────────────── rede ─────────────── */
    _sinal(S) { if (S.c.aviao) return { barras: 0, motivo: 'modo avião ligado.' }; const G = GT(), m = mapa(), p = R3() ? R3().posDe(S.o) : S.o; return G && m ? G.sinal(m, p.x, p.y) : { barras: 0, motivo: 'sem telecom.' }; },
    wifi(S) { const m = mapa(); return m && R3() ? R3().conexao(m, S.o) : null; },
    /** como o aparelho chega à internet agora: { tipo:'wifi'|'movel'|null, internet, motivo } */
    rede(S) {
      const w = OS.wifi(S), m = mapa(); if (w) { const e = NetworkManager.estado(m, S.o); if (e.uplink) return { tipo: 'wifi', internet: true, w, e }; const s = OS._sinal(S); if (s.barras && S.c.dados) return { tipo: 'movel', internet: true, w, e, s }; return { tipo: 'wifi', internet: false, w, e, motivo: 'O Wi-Fi "' + w.ssid + '" está sem acesso à internet: o Access Point não tem cabo até um switch.' }; }
      const s = OS._sinal(S); if (s.barras && S.c.dados) return { tipo: 'movel', internet: true, s }; return { tipo: null, internet: false, s, motivo: S.c.aviao ? 'O modo avião está ligado.' : s.barras ? 'Os dados móveis estão desligados e não há Wi-Fi.' : 'Sem Wi-Fi conectado e sem torre de celular cobrindo este ponto.' };
    },

    _status(S) {
      if (OS.atual !== S) return;
      /* a tela que abriu o celular saiu da página (Ver em 3D fechado, Interagir da Galeria encerrado): o aparelho sai junto */
      if (S.cont && (!S.cont.isConnected || !window.View3D || View3D._container !== S.cont)) { OS.fechar(true); return; }
      const m = mapa(), o1 = m && (m.objects || []).find((q) => q.id === S.id); if (!o1) { OS.fechar(true); return; } if (o1 !== S.o) { o1.celular = S.c; S.o = o1; }
      const q = (s) => S.raiz.querySelector(s), d = agora(S.c), t = horaTxt(d, S.c), si = OS._sinal(S), w = OS.wifi(S), up = w && NetworkManager.estado(m, S.o).uplink;
      const por = (s, h) => { const e = q(s); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
      por('[data-hora]', t); por('[data-op]', S.c.aviao ? '✈' : si.barras ? '<small>' + esc(si.tec || '4G') + '</small>' : ''); por('[data-sig]', S.c.aviao ? '' : barSvg(si.barras)); por('[data-wf]', w ? wifiSvg(w.barras, !up) : ''); por('[data-nt]', S.notas.slice(-3).map((n) => n.ic).join(' '));
      const b = S.c.bat; if (Date.now() - b.t > 240000 && !S.carregando) { b.p = Math.max(1, b.p - 1); b.t = Date.now(); if (Math.round(b.p) === 15) OS.notificar('Bateria fraca', 'Restam 15 %. Guarde o celular para carregar.', '🪫'); } por('[data-bat]', batSvg(b.p) + (S.raiz.classList.contains('deit') ? ' ' + Math.round(b.p) + ' %' : ''));
      S.raiz.querySelectorAll('[data-rel]').forEach((e) => { if (e.textContent !== t) e.textContent = t; }); const dt = dataTxt(d); S.raiz.querySelectorAll('[data-dia]').forEach((e) => { if (e.textContent !== dt) e.textContent = dt; });
      if (S._w376 !== undefined && !S._w376 !== !w && !S.trocaWifi) OS.aviso(w ? 'Wi-Fi conectado: ' + w.ssid : 'O Wi-Fi caiu: fora do alcance ou desligado'); S._w376 = w;
      alarmes(S, d); OS._chamadaRecebida(S);
    },
    aviso(txt) { const S = OS.atual; if (!S) return; const a = S.raiz.querySelector('[data-av]'); a.textContent = txt; a.classList.add('on'); clearTimeout(S._tAv); S._tAv = setTimeout(() => a.classList.remove('on'), 2600); },
    notificar(tit, txt, ic, app) { const S = OS.atual; if (!S) return; S.notas.push({ tit, txt, ic: ic || '🔔', app, h: horaTxt(agora(S.c), S.c), id: Math.random() }); if (S.notas.length > 20) S.notas.shift(); if (!S.qs) { const n = document.createElement('div'); n.className = 'balao'; n.innerHTML = '<b>' + esc(ic || '🔔') + '</b><div><b>' + esc(tit) + '</b><div>' + esc(txt) + '</div></div>'; S.raiz.appendChild(n); animar(n, [{ transform: 'translateY(-120%)' }, { transform: 'none' }], 300); n.onclick = () => { n.remove(); if (app) { desbloquear(S); OS.abrirApp(app); } }; setTimeout(() => animar(n, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-120%)', opacity: 0 }], 220, ACE, () => n.remove()), 4200); } if (S.bloqueado) bloqueio(S); },

    /* ─────────────── chamadas ─────────────── */
    /* chamada para este celular: tela de Atender/Recusar */
    _chamadaRecebida(S) {
      const G = GT(); if (!G || !G.chamadas || S.app === 'entrando' || S.app === 'emChamada') return; const ch = [...G.chamadas.values()].find((x) => x.para === S.o.id && x.fase === 'chamando'); if (!ch) return;
      const m = mapa(), org = (m.objects || []).find((q) => q.id === ch.de), num = org ? G.numeroDe(m, org.id) : ch.de;
      const a = OS._abrirArea(S, 'entrando', 'Chamada', { passageiro: true, nome: 'Chamada', ic: '📲' }); a.innerHTML = '<div class="inc"><div style="font-size:46px">📲</div><div style="font-size:20px;margin:8px 0">' + esc(org && org.nome || 'Desconhecido') + '</div><div class="mut">' + esc(num) + '</div><div class="row"><button class="red" data-rec>Recusar</button><button class="green" data-at>Atender</button></div></div>';
      a.querySelector('[data-at]').onclick = () => { const c2 = G.atender(S.o.id); if (c2) { OS._emChamada(S, c2, 'Em conversa com ' + (org && org.nome || num)); if (G.falar) G.falar('Alô?'); } };
      a.querySelector('[data-rec]').onclick = () => { G.desligar(ch.id); OS.home(); };
    },
    _emChamada(S, ch, rot) {
      const G = GT(), b = OS._abrirArea(S, 'emChamada', '📞 Chamada', { passageiro: true, nome: 'Chamada', ic: '📞' }); b.innerHTML = '<div class="inc"><div style="font-size:40px">📞</div><div data-st style="margin:10px 0">' + esc(rot || '') + '</div><div data-rec style="display:none"><textarea data-txt rows="3" placeholder="Seu recado (após o sinal)…"></textarea><button class="blue" data-env>Enviar recado</button></div><div class="row"><button class="red" data-fim>Desligar</button></div></div>';
      const q = (s) => b.querySelector(s); S.chUI = ch;
      const atual = (c2) => { q('[data-st]').textContent = (FASES[c2.fase] || c2.fase) + (c2.toques && c2.fase === 'chamando' ? ' (' + c2.toques + ')' : '') + (c2.motivo ? ' — ' + c2.motivo : ''); q('[data-rec]').style.display = c2.gravando && /secretaria|robo/.test(c2.fase) ? 'block' : 'none'; if (c2.fase === 'encerrada') S.timers.push(setTimeout(() => { if (OS.atual === S && S.app === 'emChamada') OS.home(); }, 1500)); };
      if (ch.ui) { const ant = ch.ui.aoMudar; ch.ui.aoMudar = (c2) => { if (ant) try { ant(c2); } catch (e) { /* ignora */ } if (OS.atual === S && S.app === 'emChamada') atual(c2); }; } else ch.ui = { aoMudar: (c2) => { if (OS.atual === S && S.app === 'emChamada') atual(c2); } };
      q('[data-fim]').onclick = () => { G.desligar(ch.id); OS.home(); };
      q('[data-env]').onclick = () => { if (G.deixarRecado(ch.id, q('[data-txt]').value)) { q('[data-st]').textContent = '✅ Recado deixado.'; q('[data-rec]').style.display = 'none'; } };
      atual(ch);
    },

    /* ─────────────── telas ─────────────── */
    /** Tela inicial. Sem app aberto, só fecha o que estiver por cima. */
    home() {
      const S = OS.atual; if (!S) return; if (S.bloqueado) desbloquear(S); fecharQS(S); if (S.rec) { S.app = null; OS.recentes(false, true); } gaveta(S, false);
      const i = topo(S); S.app = null; if (!i) { casa(S); S.raiz.classList.remove('claro'); return; } i.el.classList.remove('frente'); S.raiz.classList.remove('claro'); casa(S);
      if (i.passageiro) { fechaInst(S, i); return; }
      const r = S.W && icone(S, i.k), q = r ? { transform: 'translate(' + r.x + 'px,' + r.y + 'px) scale(' + r.w / S.W + ',' + r.h / S.H + ')', borderRadius: '90px', opacity: 0 } : { transform: 'scale(.86)', opacity: 0 };
      i.el.style.display = 'block'; animar(i.el, [{ transform: 'none', opacity: 1 }, q], 300, EMP, () => { if (!i.el.classList.contains('frente')) i.el.style.display = 'none'; }); const cs = S.raiz.querySelector('[data-casa]'); animar(cs, [{ transform: 'scale(1.08)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], 300);
    },
    /** Voltar: fecha o que está por cima, volta uma página dentro do app ou sai dele. true = havia o que voltar. */
    voltar() {
      const S = OS.atual; if (!S) return false; if (S.bloqueado) return false; if (S.qs) { fecharQS(S); return true; } if (S.rec) { OS.recentes(false); return true; }
      const i = topo(S); if (i) { if (i.voltar && i.voltar()) return true; OS.home(); return true; } if (S.gav) { gaveta(S, false); return true; } return false;
    },
    recentes(sim, seco) {
      const S = OS.atual; if (!S) return; const rc = S.raiz.querySelector('[data-rec]'), L = S.abertos.filter((i) => !i.passageiro); if (S.bloqueado) desbloquear(S);
      if (!sim) { S.rec = false; rc.classList.remove('on'); rc.innerHTML = ''; S.raiz.classList.remove('emrec'); L.forEach((i) => { i.el.style.cssText = i.el.classList.contains('frente') ? '' : 'display:none'; if (i.el.parentNode !== S.raiz.querySelector('[data-cam]')) S.raiz.querySelector('[data-cam]').appendChild(i.el); }); if (!seco && S.app) { const i = topo(S); if (i) animar(i.el, [{ transform: 'scale(.62)' }, { transform: 'none' }], 260); } return; }
      fecharQS(S); gaveta(S, false); if (S.rec) OS.recentes(false, true); S.rec = true; S.raiz.classList.add('emrec'); rc.classList.add('on'); const k = S.W > S.H ? 0.55 : 0.6, cw = S.W * k;
      rc.innerHTML = L.length ? '<div class="fila"></div><button class="limpa">Fechar tudo</button>' : '<div class="vazio" style="margin:auto;color:#fff">Nenhum app aberto</div>'; const fila = rc.querySelector('.fila');
      L.slice().reverse().forEach((i, n) => {
        const cx = document.createElement('div'); cx.className = 'cartao'; cx.style.cssText = 'width:' + cw + 'px;height:' + S.H * k + 'px'; cx.innerHTML = '<div class="nm">' + esc(i.ic) + ' ' + esc(i.nome) + '<button title="Fechar" aria-label="Fechar ' + esc(i.nome) + '">✕</button></div><div class="v"></div>'; fila.appendChild(cx);
        i.el.style.cssText = 'display:block;transform-origin:0 0;transform:scale(' + k + ');width:' + S.W + 'px;height:' + S.H + 'px;pointer-events:none;border-radius:' + 26 / k + 'px;right:auto;bottom:auto'; cx.querySelector('.v').appendChild(i.el);
        animar(cx, [{ transform: n ? 'translateX(60px)' : 'scale(' + (1 / k) + ')', opacity: n ? 0 : 1 }, { transform: 'none', opacity: 1 }], 300);
        const fecha = () => animar(cx, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], 200, ACE, () => { S.raiz.querySelector('[data-cam]').appendChild(i.el); fechaInst(S, i); cx.remove(); if (!S.abertos.some((x) => !x.passageiro)) OS.home(); });
        cx.querySelector('button').onclick = (e) => { e.stopPropagation(); fecha(); }; let y0 = null, my = 0;
        cx.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; y0 = e.clientY; my = 0; }); cx.addEventListener('pointermove', (e) => { if (y0 != null) { my = (e.clientY - y0) / escala(S); cx.style.transform = 'translateY(' + Math.min(0, my) + 'px)'; } });
        cx.addEventListener('pointerup', () => { if (y0 == null) return; y0 = null; cx.style.transform = ''; if (my < -70) fecha(); else if (my > -8) { OS.recentes(false, true); OS.trazer(i); } }); cx.addEventListener('pointercancel', () => { y0 = null; cx.style.transform = ''; });
      });
      const lp = rc.querySelector('.limpa'); if (lp) lp.onclick = () => { S.app = null; OS.recentes(false, true); L.forEach((i) => fechaInst(S, i)); OS.home(); };
    },
    trazer(i) { const S = OS.atual; if (!S) return; S.abertos.forEach((x) => { x.el.classList.toggle('frente', x === i); if (x !== i) x.el.style.display = 'none'; }); S.abertos = S.abertos.filter((x) => x !== i).concat(i); i.el.style.cssText = ''; S.app = i.k; S.raiz.classList.toggle('claro', !i.escuro); if (i.aoVoltar) try { i.aoVoltar(); } catch (e) { /* ignora */ } },
    /** instância de tela: devolve a área onde o app desenha */
    _abrirArea(S, app, titulo, opc) {
      opc = opc || {}; const A = APPS[app] || {}, i = Object.assign({ k: app, nome: A.nome || titulo || app, ic: A.ic || '▫️', cor: A.cor || '#334155', timers: [] }, opc);
      const v = S.abertos.find((x) => x.k === app); if (v) fechaInst(S, v); if (S.bloqueado) desbloquear(S, true); if (S.rec) OS.recentes(false, true); fecharQS(S);
      const r = icone(S, app); i.el = document.createElement('div'); i.el.className = 'apl' + (i.cheio ? ' cheio' : ''); i.el.dataset.area = ''; if (i.fundo) i.el.style.setProperty('--ap', i.fundo);
      if (!i.cheio) i.el.innerHTML = '<div class="tit"><button data-vt aria-label="Voltar">←</button><span>' + esc(String(titulo || '').replace(/^\S+\s/, (x) => (/[a-zà-ú0-9]/i.test(x) ? x : ''))) + '</span><span class="ac"></span></div>'; const b = document.createElement('div'); b.className = 'corpo'; i.el.appendChild(b); i.corpo = b;
      const vt = i.el.querySelector('[data-vt]'); if (vt) vt.onclick = () => OS.voltar(); S.raiz.querySelector('[data-cam]').appendChild(i.el); const ant = topo(S); S.abertos.push(i); while (S.abertos.filter((x) => !x.passageiro).length > 6) fechaInst(S, S.abertos.find((x) => !x.passageiro));
      OS.trazer(i); gaveta(S, false, true);
      if (r) { i.el.classList.add('sobe'); const sp = document.createElement('div'); sp.className = 'splash'; sp.style.background = i.cor; sp.innerHTML = '<span>' + esc(i.ic) + '</span>'; i.el.appendChild(sp); animar(i.el, [{ transform: 'translate(' + r.x + 'px,' + r.y + 'px) scale(' + r.w / S.W + ',' + r.h / S.H + ')', borderRadius: '90px' }, { transform: 'none', borderRadius: '0px' }], 340, EMP, () => i.el.classList.remove('sobe')); if (!animar(sp, [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], 460, 'linear', () => sp.remove())) sp.remove(); }
      else if (ant || opc.passageiro) animar(i.el, [{ transform: 'translateX(24%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); else animar(i.el, [{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240);
      return b;
    },
    inst(S) { return topo(S || OS.atual); },
    /** Reordena: põe `app` antes de `antesDe`. */
    mover(app, antesDe) { const S = OS.atual; if (!S) return; const o = S.c.ordem.filter((k) => k !== app), i = antesDe ? o.indexOf(antesDe) : -1; o.splice(i < 0 ? o.length : i, 0, app); S.c.ordem = o; gravar(S.o, S.c); casa(S); },
    instalar(app, pronto) {
      const S = OS.atual; if (!S || !APPS[app] || APPS[app].sis || S.c.apps.includes(app)) return false; if (S.cl && !CLASSICO.includes(app)) return false;
      const fim = () => { if (OS.atual !== S) return; S.c.apps = S.c.apps.concat(app); S.c.ordem = S.c.ordem.concat(app); gravar(S.o, S.c); casa(S); if (pronto !== true) OS.notificar(APPS[app].nome + ' instalado', 'Toque para abrir.', APPS[app].ic, app); if (typeof pronto === 'function') pronto(); };
      if (pronto === true) { fim(); return true; } const r = OS.rede(S); if (!r.internet) return false; const v = r.tipo === 'wifi' ? Math.max(1, r.w.barras) * 1.6 : r.s.barras; S.timers.push(setTimeout(fim, 300 + (APPS[app].mb || 2) * 900 / v)); return true;
    },
    desinstalar(app) { const S = OS.atual; if (!S || !APPS[app] || APPS[app].sis) return false; S.c.apps = S.c.apps.filter((k) => k !== app); S.c.ordem = S.c.ordem.filter((k) => k !== app); gravar(S.o, S.c); const i = S.abertos.find((x) => x.k === app); if (i) { const era = S.app === app; fechaInst(S, i); if (era) OS.home(); } casa(S); return true; },
    abrirApp(app, extra) {
      const S = OS.atual; if (!S) return null; if (/^pc:/.test(app)) return OS.abrirPC ? OS.abrirPC(app.slice(3), extra) : null; if (!APPS[app] || !S.c.ordem.includes(app)) return null;
      const v = S.abertos.find((x) => x.k === app); if (v && !extra) { if (S.bloqueado) desbloquear(S, true); const r = icone(S, app); if (S.rec) OS.recentes(false, true); fecharQS(S); gaveta(S, false, true); const ja = topo(S) === v; OS.trazer(v); if (!ja) animar(v.el, r ? [{ transform: 'translate(' + r.x + 'px,' + r.y + 'px) scale(' + r.w / S.W + ',' + r.h / S.H + ')', borderRadius: '90px', opacity: 0.4 }, { transform: 'none', borderRadius: '0px', opacity: 1 }] : [{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320); return v.corpo; }
      const A = APPS[app], b = OS._abrirArea(S, app, A.ic + ' ' + A.nome, A.tela), i = topo(S);
      if (A.dados && !OS.rede(S).internet) { b.innerHTML = '<div class="vazio"><div style="font-size:40px">📵</div>Sem conexão com a internet.<br><span class="mut">' + esc(OS.rede(S).motivo || '') + '</span><div class="row"><button class="blue" data-aj>Abrir ajustes de Wi-Fi</button><button data-de>Tentar de novo</button></div></div>'; b.querySelector('[data-aj]').onclick = () => OS.abrirApp('config', 'wifi'); b.querySelector('[data-de]').onclick = () => { fechaInst(S, i); OS.abrirApp(app); }; i.erro = true; return b; }
      const f0 = S.appFim; S.appFim = null; try { (APPS_UI[app] || (() => { b.textContent = '…'; }))(S, b, extra, i); } catch (e) { console.warn('[PhoneOS]', e); b.textContent = 'O app parou.'; } i.fim = S.appFim; S.appFim = f0 || null;
      return b;
    },
    /** Liga do celular para `numero` (API usada pelo app Telefone e pelos testes). */
    ligar(numero) { const S = OS.atual, G = GT(); if (!S || !G) return null; const si = OS._sinal(S); if (!si.barras) { const b = OS._abrirArea(S, 'emChamada', '📞 Chamada', { passageiro: true, nome: 'Chamada', ic: '📞' }); b.innerHTML = '<div class="vazio">📵 Sem sinal: ' + esc(si.motivo || '') + '</div>'; return null; } const ch = G.chamar(S.o.id, numero, { aoMudar() { /* trocado em _emChamada */ } }); if (ch) OS._emChamada(S, ch, 'Discando ' + numero + '…'); return ch; },
    fechar(semAnim) {
      const S = OS.atual; if (!S) return; OS.atual = null; cancelAnimationFrame(S.raf); S.timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); S.abertos.slice().forEach((i) => fechaInst(S, i));
      if (S.rad) { try { S.rad.parar(); } catch (e) { /* ignora */ } S.rad = null; } OS._luz(S, false); S.c.bat.t = Date.now(); try { gravar(S.o, S.c); } catch (e) { /* ignora */ }
      if (S.chUI && GT() && S.chUI.fase !== 'encerrada' && S.chUI.de === S.o.id) GT().desligar(S.chUI.id);
      if (S.clip && S.eng && S.eng.clearClipPlanes) S.eng.clearClipPlanes(); S.malha = null;
      if (window.CelularCorpo376) CelularCorpo376.guardar(S, semAnim === true); else S.raiz.remove(); if (S.raiz.parentNode === document.body) S.raiz.remove(); if (window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'celular') Foco3D.sair(semAnim === true);
    },
    bloquear() { const S = OS.atual; if (!S) return; const ap = S.raiz.querySelector('[data-apag]'); if (S.apagada) { S.apagada = false; ap.classList.remove('on'); animar(ap, [{ opacity: 1 }, { opacity: 0 }], 220); bloqueio(S, true); return; } S.apagada = true; fecharQS(S); ap.classList.add('on'); animar(ap, [{ opacity: 0 }, { opacity: 1 }], 180); setTimeout(() => { if (S.apagada) bloqueio(S, true); }, 200); },
    desbloquear() { const S = OS.atual; if (S) { if (S.apagada) OS.bloquear(); desbloquear(S); } },
    ajustesRapidos(sim) { const S = OS.atual; if (S) (sim === false ? fecharQS : abrirQS)(S); }, gaveta(sim) { const S = OS.atual; if (S) gaveta(S, sim !== false); },
    _luz(S, liga) {
      if (!liga) { if (S.luz) { S.luz.parent && S.luz.parent.remove(S.luz); S.luz.dispose && S.luz.dispose(); S.luz = null; } return; }
      const eng = S.eng; if (!eng || !eng.THREE || S.luz) return; const T = eng.THREE, L = new T.SpotLight(0xfff7e0, 6, 14, 0.6, 0.4, 1.4); const g = grupoDe(eng, S.o.id);
      if (g) { g.updateWorldMatrix(true, false); const p = new T.Vector3().setFromMatrixPosition(g.matrixWorld); L.position.set(p.x, p.y + 0.02, p.z); L.target.position.set(p.x, p.y + 3, p.z - 1.5); eng.scene.add(L); eng.scene.add(L.target); S.luz = L; }
    },
  };

  const topo = (S) => { const i = S && S.abertos.find((x) => x.el.classList.contains('frente')); return i || null; };
  function fechaInst(S, i) { if (!i) return; if (i.fim) { try { i.fim(); } catch (e) { /* ignora */ } i.fim = null; } (i.timers || []).forEach((t) => { clearInterval(t); clearTimeout(t); }); i.el.remove(); S.abertos = S.abertos.filter((x) => x !== i); if (S.app === i.k && !topo(S)) { S.app = null; S.raiz.classList.remove('claro'); } }
  /* px da tela por px lógico (para converter arrastos) */
  const escala = (S) => { const r = S.raiz.getBoundingClientRect(); return Math.max(0.05, Math.sqrt(r.width * r.height / (S.W * S.H))) || 1; };
  /* movimento do ponteiro nos eixos da tela do aparelho, mesmo com ele girado */
  const eixo = (S, dx, dy) => { const a = -(S.giro || 0) * Math.PI / 180, k = escala(S); return { x: (dx * Math.cos(a) - dy * Math.sin(a)) / k, y: (dx * Math.sin(a) + dy * Math.cos(a)) / k }; };
  function icone(S, k) { const e = [...S.raiz.querySelectorAll('[data-app="' + String(k).replace(/"/g, '') + '"] b')].filter((x) => x.offsetParent).pop(); if (!e) return null; let x = 0, y = 0, n = e; while (n && n !== S.raiz) { x += n.offsetLeft - (n === e ? 0 : n.scrollLeft); y += n.offsetTop - (n === e ? 0 : n.scrollTop); n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }
  const icHtml = (k) => { const A = APPS[k]; return A ? '<div class="ic" data-app="' + k + '" title="' + esc(A.nome) + '"><b style="background:' + A.cor + '">' + A.ic + '</b><span>' + esc(A.nome) + '</span></div>' : ''; };
  const icPC = (a) => '<div class="ic" data-app="pc:' + esc(a.k) + '" title="' + esc(a.titulo) + '"><b style="background:#fff">' + esc(a.icone) + '</b><span>' + esc(a.titulo) + '</span></div>';
  const appsPC = (S) => { try { return S.cl || !window.OSComum || !OSComum.listaApps376 ? [] : OSComum.listaApps376(S.o.id).filter((a) => a.k !== 'navegador' && a.k !== 'robos'); } catch (e) { return []; } };
  OS.appsPC = appsPC;

  /* tela inicial: toque abre; segurar e arrastar troca de lugar ou desinstala */
  function casa(S) {
    const a = S.raiz.querySelector('[data-casa]'), DOCA = S.cl ? [] : ['telefone', 'navegador', 'loja', 'config'], sig = S.c.ordem.join() + S.c.fundo; if (a._sig === sig) return; a._sig = sig;
    a.innerHTML = '<div class="lixo" data-lixo>🗑 Desinstalar</div>' + (S.cl ? '<div class="wrel mini"><b data-rel></b> <span data-dia></span></div>' : '<div class="wrel" data-app="relogio" title="Relógio"><b style="background:none;box-shadow:none;all:unset" data-rel></b><span data-dia></span></div>') + '<div class="grid" data-grid>' + S.c.ordem.filter((k) => !DOCA.includes(k)).map(icHtml).join('') + '</div>' + (S.cl ? '' : '<div class="seta">⌃</div><div class="doca">' + S.c.ordem.filter((k) => DOCA.includes(k)).map(icHtml).join('') + '</div>');
    const lixo = a.querySelector('[data-lixo]');
    a.querySelectorAll('.ic').forEach((el) => {
      let P = null; const k = el.dataset.app;
      el.addEventListener('pointerdown', (e) => { if (e.button) return; P = { x: e.clientX, y: e.clientY, id: e.pointerId, arr: false }; P.t = setTimeout(() => { if (P) { P.arr = true; el.classList.add('arr'); if (!APPS[k].sis) lixo.classList.add('on'); try { el.setPointerCapture(P.id); } catch (er) { /* ignora */ } } }, 380); });
      el.addEventListener('pointermove', (e) => { if (!P) return; const d = eixo(S, e.clientX - P.x, e.clientY - P.y); if (!P.arr) { if (Math.hypot(d.x, d.y) > 9) { clearTimeout(P.t); P = null; } return; } e.stopPropagation(); el.style.transform = 'translate(' + d.x + 'px,' + d.y + 'px) scale(1.12)'; el.style.pointerEvents = 'none'; P.alvo = document.elementFromPoint(e.clientX, e.clientY); el.style.pointerEvents = ''; });
      const fim = (e) => { if (!P) return; clearTimeout(P.t); const p = P; P = null; el.classList.remove('arr'); el.style.transform = ''; lixo.classList.remove('on'); if (p.arr) { el._pula = true; setTimeout(() => { el._pula = false; }, 60); const t = p.alvo && p.alvo.closest && (p.alvo.closest('[data-lixo]') || p.alvo.closest('.ic')); if (e.type === 'pointerup' && t && t !== el) { if (t === lixo) { if (!APPS[k].sis) OS.desinstalar(k); } else OS.mover(k, t.dataset.app); } } };
      el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
    });
    a.onclick = (e) => { const t = e.target.closest('[data-app]'); if (t && !t._pula) OS.abrirApp(t.dataset.app); else if (e.target.closest('.seta')) gaveta(S, true); };
  }
  function gaveta(S, sim, seco) {
    const g = S.raiz.querySelector('[data-gav]'); if (S.cl) return; if (!sim) { if (!S.gav) return; S.gav = false; if (seco) g.classList.remove('on'); else animar(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(40%)', opacity: 0 }], 200, ACE, () => { if (!S.gav) g.classList.remove('on'); }); return; }
    if (S.gav) return; S.gav = true; const T = Object.keys(APPS).filter((k) => S.c.ordem.includes(k)).sort((a, b) => APPS[a].nome.localeCompare(APPS[b].nome)), pc = appsPC(S), n = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    g.innerHTML = '<input type="search" placeholder="Procurar apps" aria-label="Procurar apps"><div class="rol"><div class="grid">' + T.map(icHtml).join('') + '</div>' + (pc.length ? '<div class="sub">Apps do computador</div><div class="grid">' + pc.map(icPC).join('') + '</div>' : '') + '</div>'; g.classList.add('on'); animar(g, [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280);
    g.querySelector('input').oninput = (e) => { const t = n(e.target.value); g.querySelectorAll('.ic').forEach((x) => { x.style.display = n(x.title).includes(t) ? '' : 'none'; }); }; g.onclick = (e) => { const t = e.target.closest('.ic'); if (t) OS.abrirApp(t.dataset.app); };
  }
  /* tela de bloqueio: arrastar para cima (ou tocar) abre */
  function bloqueio(S, entra) {
    const b = S.raiz.querySelector('[data-bloq]'); if (entra) { S.bloqueado = true; b.classList.add('on'); b.style.background = FUNDOS[S.c.fundo || 0]; }
    b.innerHTML = '<div class="grande" data-rel></div><div data-dia></div><div class="nts">' + S.notas.slice(-3).reverse().map((n) => '<div class="nt"><b>' + n.ic + '</b><div><b>' + esc(n.tit) + '</b><div>' + esc(n.txt) + '</div></div><small>' + n.h + '</small></div>').join('') + '</div><div class="dica">Deslize para cima para abrir</div>'; const d = agora(S.c); b.querySelector('[data-rel]').textContent = horaTxt(d, S.c); b.querySelector('[data-dia]').textContent = dataTxt(d);
  }
  function desbloquear(S, seco) { if (!S.bloqueado) return; S.bloqueado = false; if (S.apagada) { S.apagada = false; S.raiz.querySelector('[data-apag]').classList.remove('on'); } const b = S.raiz.querySelector('[data-bloq]'); b.style.transform = ''; if (seco) b.classList.remove('on'); else { animar(b, [{ transform: b._y || 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], 260, EMP, () => { if (!S.bloqueado) b.classList.remove('on'); }); animar(S.raiz.querySelector('[data-casa]'), [{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320); } casa(S); }

  /* painel de ajustes rápidos e notificações */
  const TILES = [['wifi', 'Wi-Fi', '📶'], ['dados', 'Dados móveis', '📡'], ['aviao', 'Modo avião', '✈️'], ['luz', 'Lanterna', '🔦'], ['rot', 'Girar sozinho', '🔄'], ['som', 'Som', '🔊']];
  function abrirQS(S) { const e = S.raiz.querySelector('[data-qs]'); if (!S.qs) { S.qs = true; e.classList.add('on'); animar(e, [{ transform: 'translateY(-100%)' }, { transform: 'none' }], 280); } pintaQS(S); }
  function fecharQS(S) { if (!S.qs) return; S.qs = false; const e = S.raiz.querySelector('[data-qs]'); animar(e, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 220, ACE, () => { if (!S.qs) e.classList.remove('on'); }); }
  function pintaQS(S) {
    const e = S.raiz.querySelector('[data-qs]'), w = OS.wifi(S), si = OS._sinal(S), on = { wifi: S.c.wifi.ligado && !S.c.aviao, dados: S.c.dados && !S.c.aviao, aviao: S.c.aviao, luz: !!S.luz, rot: S.c.rotacao, som: S.c.volume > 0 }, sub = { wifi: w ? w.ssid : on.wifi ? 'Sem rede' : 'Desligado', dados: S.c.aviao ? 'Modo avião' : si.barras ? (si.operadora || 'Operadora') + ' ' + (si.tec || '') : 'Sem torre', aviao: on.aviao ? 'Ligado' : 'Desligado', luz: on.luz ? 'Acesa' : 'Apagada', rot: on.rot ? 'Ligado' : 'Desligado', som: Math.round(S.c.volume * 100) + ' %' };
    e.innerHTML = '<div class="hd"><b data-rel>' + horaTxt(agora(S.c), S.c) + '</b><span data-dia>' + dataTxt(agora(S.c)) + '</span></div><div class="tls">' + TILES.map((t) => '<button data-t="' + t[0] + '" class="' + (on[t[0]] ? 'on' : '') + '"><i>' + t[2] + '</i><span><b>' + t[1] + '</b><small>' + esc(sub[t[0]]) + '</small></span></button>').join('') + '</div><label class="br">🔆<input type="range" min="0.15" max="1" step="0.01" value="' + S.c.brilho + '" aria-label="Brilho"></label><div class="nts">' + (S.notas.length ? S.notas.slice().reverse().map((n) => '<div class="nt" data-n="' + n.id + '"><b>' + n.ic + '</b><div><b>' + esc(n.tit) + '</b><div>' + esc(n.txt) + '</div></div><small>' + n.h + '</small></div>').join('') + '<button class="limpa" data-lp>Limpar notificações</button>' : '<div class="mut" style="text-align:center;padding:14px">Nenhuma notificação</div>') + '</div>';
    e.querySelector('input').oninput = (x) => { S.c.brilho = +x.target.value; OS.fundo(S); }; e.querySelector('input').onchange = () => gravar(S.o, S.c);
    e.onclick = (x) => { const b = x.target.closest('[data-t]'), n = x.target.closest('[data-n]'); if (b) { const k = b.dataset.t; if (k === 'wifi') { if (x.target.closest('span')) { fecharQS(S); OS.abrirApp('config', 'wifi'); return; } S.c.wifi.ligado = !S.c.wifi.ligado; } else if (k === 'dados') S.c.dados = !S.c.dados; else if (k === 'aviao') S.c.aviao = !S.c.aviao; else if (k === 'luz') OS._luz(S, !S.luz); else if (k === 'rot') S.c.rotacao = !S.c.rotacao; else S.c.volume = S.c.volume > 0 ? 0 : 0.7; S.trocaWifi = true; gravar(S.o, S.c); OS._status(S); S.trocaWifi = false; pintaQS(S); } else if (n) { const v = S.notas.find((q) => String(q.id) === n.dataset.n); S.notas = S.notas.filter((q) => q !== v); fecharQS(S); if (v && v.app) OS.abrirApp(v.app); } else if (x.target.closest('[data-lp]')) { S.notas = []; pintaQS(S); } };
  }

  /* gestos na tela: barra de estado para baixo = ajustes rápidos; tela inicial para cima = gaveta; pílula = início/recentes; borda = voltar */
  function gestos(S) {
    const r = S.raiz; let G = null;
    r.addEventListener('pointerdown', (e) => {
      if (e.button || S.malha === undefined && 0) return; const t = e.target, z = t.closest('[data-bloq]') ? 'bloq' : t.closest('[data-qs]') ? (t.closest('input') ? null : 'qs') : t.closest('[data-sb]') ? 'sb' : t.closest('[data-pil]') ? 'pil' : t.closest('[data-casa]') ? 'casa' : t.closest('[data-gav]') && !t.closest('input') && (r.querySelector('.gaveta .rol') || {}).scrollTop < 2 ? 'gav' : null;
      const b = r.getBoundingClientRect(), dir = !S.giro && S.c.nav === 'gestos' && !z && t.closest('.apl') && (e.clientX - b.left < 14 * escala(S) || b.right - e.clientX < 14 * escala(S)); if (!z && !dir) return; G = { z: dir ? 'borda' : z, x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      if (z === 'pil' || z === 'sb' || z === 'bloq') try { t.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    });
    r.addEventListener('pointermove', (e) => { if (!G || e.pointerId !== G.id) return; const d = eixo(S, e.clientX - G.x, e.clientY - G.y); G.d = d; const b = r.querySelector('[data-bloq]'); if (G.z === 'bloq') { b._y = 'translateY(' + Math.min(0, d.y) + 'px)'; b.style.transform = b._y; } else if (G.z === 'pil' && d.y < -90 && !G.rec) { clearTimeout(G.h); G.h = setTimeout(() => { if (G && G.d.y < -90) { G.rec = true; OS.recentes(true); } }, 260); } });
    const fim = (e) => {
      if (!G || e.pointerId !== G.id) return; const g = G, d = g.d || { x: 0, y: 0 }; G = null; clearTimeout(g.h); const b = r.querySelector('[data-bloq]'), toque = Math.hypot(d.x, d.y) < 6;
      if (g.z === 'bloq') { b.style.transform = ''; if (d.y < -60 || (toque && e.type === 'pointerup')) desbloquear(S); b._y = null; }
      else if (g.z === 'sb') { if (d.y > 30 || toque) { if (S.qs) fecharQS(S); else abrirQS(S); } } else if (g.z === 'qs') { if (d.y < -60) fecharQS(S); } else if (g.z === 'casa') { if (d.y < -60) gaveta(S, true); else if (d.y > 70) abrirQS(S); } else if (g.z === 'gav') { if (d.y > 80) gaveta(S, false); } else if (g.z === 'borda') { if (Math.abs(d.x) > 50) OS.voltar(); } else if (g.z === 'pil' && !g.rec) { if (d.y < -20 || toque) OS.home(); else if (Math.abs(d.x) > 50) { const L = S.abertos.filter((i) => !i.passageiro), n = L.length > 1 && L[L.length - 2]; if (n) { OS.trazer(n); animar(n.el, [{ transform: 'translateX(' + (d.x > 0 ? -100 : 100) + '%)' }, { transform: 'none' }], 260); } } }
    };
    r.addEventListener('pointerup', fim); r.addEventListener('pointercancel', fim);
  }

  function alarmes(S, d) { const k = d2(d.getUTCHours()) + ':' + d2(d.getUTCMinutes()); if (S._minA === k) return; const pri = S._minA === undefined; S._minA = k; if (pri) return; (S.c.alarmes || []).filter((a) => a.on && a.h === k).forEach((a) => { OS.notificar('Alarme ' + k, a.nome || 'Hora marcada', '⏰', 'relogio'); OS.bipe([880, 1175, 880, 1175], 0.16); }); }
  let _ac = null;
  OS.bipe = function (notas, dur) { const S = OS.atual; if (!S || !(S.c.volume > 0)) return; try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); notas.forEach((f, i) => { const o = _ac.createOscillator(), g = _ac.createGain(), t = _ac.currentTime + i * (dur || 0.12); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * S.c.volume, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.12)); o.connect(g); g.connect(_ac.destination); o.start(t); o.stop(t + (dur || 0.12) + 0.02); }); } catch (e) { /* sem áudio */ } };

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
    loja(S, b) {
      const pinta = () => { const l = Object.keys(APPS).filter((k) => !APPS[k].sis && (!S.cl || CLASSICO.includes(k))); b.innerHTML = l.map((k) => { const A = APPS[k], inst = S.c.apps.includes(k); return '<div class="loja"><b style="background:' + A.cor + '">' + A.ic + '</b><div style="flex:1"><div>' + esc(A.nome) + ' <span class="mut">' + (A.mb || 1) + ' MB</span></div><div class="mut" style="font-size:11px">' + esc(A.desc || '') + '</div><div class="prog" data-p="' + k + '"><i></i></div></div><button data-a="' + k + '" class="' + (inst ? 'red' : 'blue') + '">' + (inst ? 'Desinstalar' : 'Instalar') + '</button></div>'; }).join(''); };
      pinta(); b.addEventListener('click', (e) => { const bt = e.target.closest('[data-a]'); if (!bt) return; const k = bt.dataset.a; if (S.c.apps.includes(k)) { OS.desinstalar(k); pinta(); return; } bt.disabled = true; bt.textContent = 'Baixando…'; const p = b.querySelector('[data-p="' + k + '"]'); p.classList.add('on'); if (!OS.instalar(k, () => { if (OS.atual === S && S.app === 'loja') pinta(); })) { bt.textContent = 'Sem sinal'; } });
    },
    radio(S, b) {
      const G = GT(), m = mapa(); const l = G ? G.frequenciasEm(m, S.o.x, S.o.y, null) : [];
      b.innerHTML = l.length ? '<div class="mut">Emissoras que alcançam o aparelho (fone = antena):</div>' + l.map((e) => '<div class="li" data-e="' + esc(e.id) + '">📻 <b>' + esc(e.freq) + ' ' + esc(e.unidade) + '</b> ' + esc(e.nome) + ' <span class="mut">' + (e.dist / 1000).toFixed(1) + ' km</span></div>').join('') + '<button class="red big" data-stop>⏹ Parar</button><div class="mut" data-tocando></div>' : '<div class="vazio">📻 Nenhuma emissora alcança este ponto. Coloque uma Emissora de rádio (FM/AM) na cidade.</div>';
      b.addEventListener('click', (e) => { const it = e.target.closest('[data-e]'); if (it) { if (S.rad) S.rad.parar(); const est = l.find((x) => x.id === it.dataset.e); S.rad = window.BroadcastManager ? BroadcastManager.tocarReceptor(S.o.id, est) : null; S.radEst = est; const t = b.querySelector('[data-tocando]'); if (t) t.textContent = '▶ ' + est.nome; } if (e.target.closest('[data-stop]') && S.rad) { S.rad.parar(); S.rad = null; S.radEst = null; } });
    },
    noticias(S, b) { const BM = window.BroadcastManager, l = BM ? BM.manchetes(8) : []; b.innerHTML = l.length ? l.map((x) => '<div class="news"><b>' + esc(x.titulo) + '</b>' + (x.fonte ? '<div class="mut">' + esc(x.fonte) + '</div>' : '') + '</div>').join('') : '<div class="vazio">Sem notícias.</div>'; },
    clima(S, b) { const r = window.SearchEngineInterpreter ? SearchEngineInterpreter.responder('como está o clima agora', { origem: 'celular' }) : { texto: 'Sem clima.' }; b.innerHTML = '<div class="clima">' + esc(r.texto) + '</div>'; },
    calculadora(S, b) {
      b.innerHTML = '<div class="visor" data-v>0</div><div class="tec calc">' + ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+', 'C'].map((k) => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div>'; let ex = ''; const v = b.querySelector('[data-v]');
      b.addEventListener('click', (e) => { const k = e.target.closest('[data-k]'); if (!k) return; const t = k.dataset.k; if (t === 'C') ex = ''; else if (t === '=') ex = String(calcular(ex)); else ex += t; v.textContent = ex.replace(/\./g, ',') || '0'; });
    },
    lanterna(S, b) { b.innerHTML = '<div class="vazio"><button class="big" data-l style="font-size:56px;background:none">🔦</button><div data-st>Desligada</div></div>'; const st = b.querySelector('[data-st]'); b.querySelector('[data-l]').onclick = () => { const on = !S.luz; OS._luz(S, on); st.textContent = S.luz ? 'Ligada' : 'Desligada'; b.closest('.apl').style.background = S.luz ? '#fffbe6' : ''; }; },
    notas(S, b) { b.innerHTML = '<textarea data-n style="width:100%;height:85%;box-sizing:border-box;border-radius:10px;border:0;padding:10px;font:14px system-ui">' + esc(S.c.notas || '') + '</textarea>'; let t = null; b.querySelector('[data-n]').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { S.c.notas = e.target.value; gravar(S.o, S.c); }, 500); }); S.appFim = () => clearTimeout(t); },
    jogo(S, b) {
      b.innerHTML = '<div class="mut">Toque nos alvos! Recorde: <b data-r>' + (S.c.recorde || 0) + '</b></div><div data-cp style="position:relative;height:78%;background:#0003;border-radius:12px;margin-top:6px"></div><div data-pl class="mut">Pontos: 0 · 20 s</div><button class="blue big" data-ini>Começar</button>';
      const cp = b.querySelector('[data-cp]'); let pts = 0, t0 = 0, tm = null;
      const alvo = () => { cp.innerHTML = '<button data-alvo style="position:absolute;left:' + (5 + Math.random() * 75) + '%;top:' + (5 + Math.random() * 80) + '%;width:44px;height:44px;border-radius:50%;background:#db2777;border:3px solid #fff"></button>'; };
      const fim = () => { clearInterval(tm); tm = null; cp.innerHTML = '<div class="vazio">Fim! ' + pts + ' pontos.</div>'; if (pts > (S.c.recorde || 0)) { S.c.recorde = pts; gravar(S.o, S.c); b.querySelector('[data-r]').textContent = pts; } };
      b.querySelector('[data-ini]').onclick = () => { pts = 0; t0 = performance.now(); alvo(); clearInterval(tm); tm = setInterval(() => { const r = 20 - (performance.now() - t0) / 1000; b.querySelector('[data-pl]').textContent = 'Pontos: ' + pts + ' · ' + Math.max(0, Math.ceil(r)) + ' s'; if (r <= 0) fim(); }, 200); };
      cp.addEventListener('click', (e) => { if (e.target.closest('[data-alvo]') && tm) { pts++; alvo(); } }); S.appFim = () => clearInterval(tm);
    },
  };
  OS.APPS_UI = APPS_UI;
  /* calculadora: × e ÷ antes de + e − (sem eval) */
  function calcular(ex) {
    const tk = String(ex).replace(/,/g, '.').match(/(\d+\.?\d*|[+−×÷])/g) || []; const num = [], op = []; let esperaNum = true, neg = false;
    tk.forEach((t) => { if (/^[\d.]/.test(t)) { num.push((neg ? -1 : 1) * parseFloat(t)); neg = false; esperaNum = false; } else if (esperaNum && t === '−') neg = !neg; else { op.push(t); esperaNum = true; } });
    for (let i = 0; i < op.length;) { if (op[i] === '×' || op[i] === '÷') { const r = op[i] === '×' ? num[i] * num[i + 1] : num[i] / num[i + 1]; num.splice(i, 2, r); op.splice(i, 1); } else i++; }
    let r = num[0] || 0; op.forEach((o, i) => { r = o === '+' ? r + num[i + 1] : r - num[i + 1]; }); return Number.isFinite(r) ? Math.round(r * 1e9) / 1e9 : 'Erro';
  }
  OS.calcular = calcular;
  const CSS = `.celularUi{overflow:hidden;color:#fff;font:14px system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;-webkit-user-select:none;background:#000;touch-action:none}
.celularUi *{box-sizing:border-box}.celularUi button{font:inherit;cursor:pointer;border:0;border-radius:20px;padding:9px 14px;background:#e2e8f0;color:#0f172a}.celularUi button:active{filter:brightness(.92)}.celularUi button:focus-visible{outline:2px solid #38bdf8;outline-offset:1px}
.celularUi .fundo,.celularUi .casa,.celularUi .gaveta,.celularUi .camadas,.celularUi .rec,.celularUi .bloq,.celularUi .escuro,.celularUi .apag{position:absolute;inset:0}.celularUi .escuro{background:#000;pointer-events:none;z-index:60}.celularUi .apag{background:#000;display:none;z-index:70}.celularUi .apag.on{display:block}
.celularUi .sb{position:absolute;top:0;left:0;right:0;height:32px;display:flex;justify-content:space-between;align-items:center;padding:4px 22px 0;font-size:13px;z-index:40;cursor:pointer}.celularUi .sb .d{display:flex;gap:5px;align-items:center}.celularUi.claro .sb{color:#0f172a}
.celularUi .nav{position:absolute;bottom:0;left:0;right:0;height:42px;display:flex;justify-content:space-evenly;align-items:center;z-index:30}.celularUi .nav button{background:none;color:#fff;padding:8px 26px;line-height:0}.celularUi.claro .nav button{color:#334155}.celularUi .nav i{display:inline-block;width:14px;height:14px}.celularUi .nav .tri{width:0;height:0;border:8px solid transparent;border-right:13px solid currentColor;border-left:0}.celularUi .nav .bola{border:2.5px solid currentColor;border-radius:50%;width:16px;height:16px}.celularUi .nav .quad{border:2.5px solid currentColor;border-radius:3px}
.celularUi .nav .pil{display:none}.celularUi[data-nav=gestos] .nav{height:24px}.celularUi[data-nav=gestos] .nav button{display:none}.celularUi[data-nav=gestos] .nav .pil{display:block;width:60%;height:24px;cursor:grab}.celularUi .nav .pil::after{content:"";display:block;width:120px;height:5px;border-radius:3px;background:#fff;margin:9px auto;opacity:.85}.celularUi.claro .nav .pil::after{background:#334155}
.celularUi .camadas{pointer-events:none;z-index:10}.celularUi .apl{pointer-events:auto;position:absolute;inset:0;background:var(--ap,#f8fafc);color:#0f172a;display:none;flex-direction:column;padding:32px 0 42px;overflow:hidden;transform-origin:0 0}.celularUi .apl.frente{display:flex}.celularUi .apl.cheio{padding:0}.celularUi[data-nav=gestos] .apl:not(.cheio){padding-bottom:24px}.celularUi .apl>.corpo{flex:1;overflow:auto;padding:6px 16px 12px;min-height:0;touch-action:pan-y;position:relative}.celularUi .apl.cheio>.corpo{padding:0;overflow:hidden}.celularUi .tit{display:flex;align-items:center;gap:6px;font:600 19px system-ui;padding:6px 14px 6px 6px}.celularUi .tit span:nth-child(2){flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.celularUi .tit button{background:none;font-size:20px;padding:4px 12px;color:inherit}
.celularUi .splash{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:84px;z-index:3;pointer-events:none}
.celularUi .casa{padding:44px 14px 46px;display:flex;flex-direction:column}.celularUi .wrel{padding:10px 8px 4px;cursor:pointer;text-shadow:0 1px 4px #0007}.celularUi .wrel [data-rel]{display:block!important;font:300 58px/1 system-ui!important}.celularUi .wrel.mini [data-rel]{display:inline!important;font:600 24px system-ui!important}.celularUi .seta{text-align:center;opacity:.8;margin-top:auto;cursor:pointer;height:20px}.celularUi .doca{display:grid;grid-template-columns:repeat(4,1fr);background:#ffffff26;border-radius:26px;padding:10px 4px}.celularUi .doca .ic span{display:none}
.celularUi .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 4px;margin-top:16px}.celularUi.larga .grid,.celularUi.larga .doca{grid-template-columns:repeat(6,1fr)}.celularUi.deit .grid{grid-template-columns:repeat(8,1fr)}.celularUi.deit .casa{padding:32px 60px 44px 60px}.celularUi.deit .wrel{display:none}.celularUi.deit .grid{flex:1;min-height:0;overflow:auto;align-content:start}.celularUi.deit .seta{display:none}.celularUi.deit .wrel [data-rel]{font-size:36px!important}.celularUi.deit .grid{gap:8px 4px;margin-top:6px}.celularUi.deit .doca{padding:6px 4px}
.celularUi .ic{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;text-align:center;cursor:pointer;touch-action:none;min-width:0}.celularUi .ic span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 3px #000a}.celularUi .ic b{width:54px;height:54px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:27px;box-shadow:0 2px 6px #0004;color:#0f172a}.celularUi .ic.arr{opacity:.8;z-index:5;position:relative}.celularUi .ic:active b{filter:brightness(.85)}
.celularUi .lixo{display:none;position:absolute;top:36px;left:20px;right:20px;text-align:center;padding:14px;border-radius:16px;background:#b91c1c;z-index:4}.celularUi .lixo.on{display:block}
.celularUi .gaveta{background:#0f172af2;padding:40px 14px 46px;display:none;flex-direction:column;z-index:8}.celularUi .gaveta.on{display:flex}.celularUi .gaveta input{border:0;border-radius:24px;padding:11px 18px;font:inherit;background:#ffffff24;color:#fff;outline:0;user-select:text}.celularUi .gaveta .rol{overflow:auto;flex:1;touch-action:pan-y}.celularUi .gaveta .sub{color:#cbd5e1}
.celularUi .rec{z-index:20;display:none;flex-direction:column;justify-content:center;background:#0b1220b8;padding-bottom:30px}.celularUi .rec.on{display:flex}.celularUi .fila{display:flex;gap:18px;overflow-x:auto;padding:30px 20% 16px;touch-action:pan-x;scroll-snap-type:x proximity}.celularUi .cartao{position:relative;flex:none;cursor:pointer;scroll-snap-align:center;touch-action:pan-x}.celularUi .cartao .v{position:absolute;inset:0;overflow:hidden;border-radius:26px;box-shadow:0 10px 30px #0008}.celularUi .cartao .nm{position:absolute;top:-28px;left:6px;right:0;font-weight:600;display:flex;justify-content:space-between;white-space:nowrap}.celularUi .cartao .nm button{background:#fff3;color:#fff;padding:2px 8px;font-size:12px}.celularUi .limpa{align-self:center;background:#ffffff2b!important;color:inherit!important;margin-top:6px}
.celularUi .bloq{display:none;z-index:25;flex-direction:column;align-items:center;padding-top:22%;cursor:pointer}.celularUi .bloq.on{display:flex}.celularUi .grande{font:200 84px/1 system-ui;margin-bottom:6px}.celularUi.cl .grande{font-size:48px}.celularUi.deit .bloq{padding-top:52px}.celularUi .dica{margin-top:auto;padding-bottom:26px;opacity:.85;font-size:13px}.celularUi .nts{width:100%;padding:12px 16px;display:flex;flex-direction:column;gap:8px;overflow:auto}.celularUi .nt,.celularUi .balao{display:flex;gap:10px;align-items:flex-start;background:#1e293be8;color:#f1f5f9;border-radius:18px;padding:10px 14px;font-size:13px}.celularUi .nt>div,.celularUi .balao>div{flex:1}.celularUi .balao{position:absolute;top:36px;left:10px;right:10px;z-index:45;box-shadow:0 8px 24px #0007;cursor:pointer}
.celularUi .qs{position:absolute;left:0;right:0;top:0;max-height:100%;display:none;flex-direction:column;background:#0f172af7;z-index:35;padding:40px 14px 18px;border-radius:0 0 28px 28px;overflow:auto;color:#f1f5f9}.celularUi .qs.on{display:flex}.celularUi .qs .hd{display:flex;gap:12px;align-items:baseline;padding:0 6px 10px}.celularUi .qs .hd b{font-size:26px;font-weight:400}.celularUi .tls{display:grid;grid-template-columns:1fr 1fr;gap:8px}.celularUi.deit .tls{grid-template-columns:repeat(3,1fr)}.celularUi .tls button{display:flex;gap:10px;align-items:center;text-align:left;background:#ffffff1f;color:#f1f5f9;border-radius:24px;padding:10px 14px;min-width:0}.celularUi .tls button.on{background:#bfdbfe;color:#0f172a}.celularUi .tls i{font-style:normal;font-size:19px}.celularUi .tls span{min-width:0}.celularUi .tls b,.celularUi .tls small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.celularUi .tls small{font-size:11.5px;opacity:.75}.celularUi .br{display:flex;gap:10px;align-items:center;padding:12px 6px 0}.celularUi input[type=range]{flex:1;accent-color:#3b82f6;touch-action:none}
.celularUi .aviso{position:absolute;bottom:64px;left:50%;transform:translate(-50%,20px);background:#1e293b;color:#fff;border-radius:22px;padding:10px 18px;opacity:0;transition:.2s;pointer-events:none;z-index:50;max-width:86%;text-align:center;font-size:13px}.celularUi .aviso.on{opacity:1;transform:translate(-50%,0)}
.celularUi .mut{opacity:.72;font-size:12.5px}.celularUi .num{width:100%;font-size:26px;text-align:center;padding:8px;border-radius:12px;border:0;background:none;color:inherit;outline:0}.celularUi .tec{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.celularUi .tec.calc{grid-template-columns:repeat(4,1fr)}.celularUi .tec button{font-size:21px;padding:13px;border-radius:28px}.celularUi .big{width:100%;padding:13px;margin:6px 0}.celularUi .green{background:#16a34a!important;color:#fff!important}.celularUi .red{background:#dc2626!important;color:#fff!important}.celularUi .blue{background:#2563eb!important;color:#fff!important}
.celularUi .sub{font-weight:600;margin:16px 0 4px;color:#1d4ed8;font-size:13px}.celularUi .li{padding:12px 4px;border-bottom:1px solid #e2e8f0;cursor:pointer;display:block}.celularUi .row{display:flex;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap}.celularUi .inc{text-align:center;padding-top:34px}.celularUi textarea{width:100%;border-radius:12px;border:1px solid #cbd5e1;padding:8px;font:inherit;user-select:text}.celularUi .vazio{text-align:center;padding:36px 10px;line-height:1.5}
.celularUi .loja{display:flex;gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid #e2e8f0}.celularUi .loja>b{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:23px}.celularUi .prog{height:4px;background:#e2e8f0;border-radius:2px;margin-top:4px;display:none}.celularUi .prog.on{display:block}.celularUi .prog.on i{display:block;height:100%;width:100%;background:#2563eb;animation:progressoBarra 3s linear}@keyframes progressoBarra{from{width:0}to{width:100%}}
.celularUi .news{padding:10px 0;border-bottom:1px solid #e2e8f0}.celularUi .clima{font-size:18px;padding:26px 6px;text-align:center}.celularUi .visor{font:400 36px system-ui;text-align:right;padding:14px;min-height:64px;overflow-wrap:anywhere}
.celularUi .aj{display:flex;gap:14px;align-items:center;padding:12px 4px;cursor:pointer;min-height:56px;border-radius:14px}.celularUi .aj:hover{background:#0f172a0d}.celularUi .aj>i{font-style:normal;font-size:20px;width:26px;text-align:center}.celularUi .aj>div{flex:1;min-width:0}.celularUi .aj small{display:block;opacity:.7;font-size:12.5px;overflow-wrap:anywhere}.celularUi .aj.off{opacity:.45;pointer-events:none}.celularUi .lg{appearance:none;-webkit-appearance:none;width:46px;height:26px;border-radius:13px;background:#cbd5e1;position:relative;cursor:pointer;transition:.18s;margin:0;flex:none}.celularUi .lg::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.18s;box-shadow:0 1px 3px #0005}.celularUi .lg:checked{background:#2563eb}.celularUi .lg:checked::after{left:23px}
.celularUi .cp{width:100%;font:inherit;padding:11px 14px;border:1px solid #94a3b8;border-radius:12px;background:#fff;color:#0f172a;user-select:text;outline-color:#2563eb}.celularUi select{font:inherit;padding:8px;border-radius:10px;border:1px solid #94a3b8;background:#fff;color:#0f172a;max-width:100%}.celularUi .dlg{position:absolute;inset:0;background:#0f172a99;display:flex;align-items:center;justify-content:center;padding:22px;z-index:6}.celularUi .dlg>div{background:#fff;border-radius:26px;padding:20px;width:100%;max-width:340px}.celularUi .dlg h4{margin:0 0 12px;font-size:18px}
.celularUi.cl{font-size:12px}.celularUi.cl .sb{height:20px;padding:0 8px;font-size:11px}.celularUi.cl .nav{height:22px}.celularUi.cl .nav button{padding:2px 18px;transform:scale(.7)}.celularUi.cl .casa{padding:22px 8px 24px}.celularUi.cl .grid{grid-template-columns:repeat(6,1fr);gap:4px;margin-top:4px}.celularUi.cl .ic b{width:38px;height:38px;font-size:20px;border-radius:9px}.celularUi.cl .ic span{font-size:9px}.celularUi.cl .apl{padding:20px 0 22px}.celularUi.cl .tit{font-size:14px;padding:2px 6px}.celularUi.cl .corpo{padding:2px 8px}.celularUi.cl .tec button{padding:6px;font-size:14px}.celularUi.cl .bloq{padding-top:40px}`;

  /** [260ª] registro de apps de fora (ex.: "Robôs" — js/objetos/od-robos-programas.js): def = { nome, ic, cor, padrao?, mb?, desc?, dados?, tela? },
   *  ui(S, b, extra, inst) desenha o app na área b (S.timers / S.appFim para limpeza). Aparece na Loja; com padrao:true vem instalado nos celulares novos. */
  OS.registrarApp = function (k, def, ui) { if (!k || !def || typeof ui !== 'function') return false; APPS[k] = Object.assign({}, APPS[k] && APPS[k].sis ? { sis: true } : null, def); APPS_UI[k] = ui; return true; };
  /* sair do 3D fecha o celular na hora */
  (function ganchoSair() { const V = window.View3D; if (!V || typeof V.unmount !== 'function') { if (!ganchoSair.n) ganchoSair.n = 0; if (ganchoSair.n++ < 20) setTimeout(ganchoSair, 500); return; } if (V._cel376) return; V._cel376 = true; const u = V.unmount; V.unmount = function () { try { if (OS.atual && OS.atual.cont) OS.fechar(true); } catch (e) { /* ignora */ } return u.apply(this, arguments); }; })();
  window.PhoneOS = OS;
})();
