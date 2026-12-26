/* js/qa-378.js — [378ª rodada] 🩺 DIAGNÓSTICO & TESTES (QA) (window.AppQualityAssurance)
 *
 * Pedido (verbatim): "Faça múltiplos testes no app, abra janelas, clique nos botões, meça gargalos, rolagem de página, dificuldade na rolagem de
 * página, por conta de outras coisas sendo processadas desnecessariamente. Prompts para isso [...]: '2.prompt-intermediário testes no app.md' e
 * '3.prompt-IA testes no app.txt'." O segundo prompt pede este painel: "acessível via uma aba discreta 'Diagnóstico & Testes (QA)' nas configurações
 * (ou atalho Ctrl + Shift + D), capaz de identificar gargalos ocultos, validar a interface e blindar o app contra travamentos e perda de dados".
 *
 * Rotinas (cada uma com o seu botão; "Executar Bateria Completa" roda todas):
 *   A abertura (tempos, arquivos mais lentos, falhas) · B segundo plano (Tabela e Cartões por 3 s: quadros 3D, temporizadores, laços, animações)
 *   C memória (criar → editar → excluir objetos com textura própria e apontar qual deixa sobra) · D câmera de 10 s (FPS médio, 1 % mais baixo, pior
 *   quadro, picos) · E interface (abre e fecha as janelas, Esc, painéis fixos) e troca rápida de telas · F dados (guardar → ler → guardar e entradas
 *   estranhas) · G números extremos (tamanho zero, longe da origem) · H perda do contexto de vídeo · I rolagem das telas.
 * Tudo que cria ou apaga acontece num MAPA TEMPORÁRIO, apagado no fim (e na abertura seguinte, se a página for fechada no meio); o mapa aberto antes
 * volta a ser o atual. Nenhum mapa da pessoa é alterado. Enquanto uma rotina roda, o painel mostra o que ela faz, o tempo e o botão ⏹ Parar.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.AppQualityAssurance) return;
  const agora = () => performance.now(), dorme = (ms) => new Promise((r) => setTimeout(r, ms)), quadro = () => new Promise((r) => { let f = false; const ok = () => { if (!f) { f = true; r(); } }; requestAnimationFrame(ok); setTimeout(ok, 1000); });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nn = (v, d) => (Number.isFinite(v) ? v.toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d }) : '–');
  const NOME_TEMP = '🩺 Mapa temporário dos testes (QA)', LS_TEMP = 'qa378Temp', LS_REL = 'qa378Relatorio';
  const visivel = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; };
  const ate = async (f, ms, passo) => { const t = agora(); for (;;) { let v = false; try { v = f(); } catch (e) { v = false; } if (v) return v; if (agora() - t > ms) return false; conferirParada(); await dorme(passo || 60); } };
  const S = { rodando: null, parar: false, res: {}, painel: null, fase: '', t0: 0, min: false };
  class Parou extends Error {}
  const conferirParada = () => { if (S.parar) throw new Parou('parado'); };
  const fase = (t) => { S.fase = t; pintarFase(); };
  const linha = (s, t, v, sug) => ({ s, t, v: v == null ? '' : String(v), sug: sug || '' });
  const OK = (t, v) => linha('ok', t, v), AL = (t, v, g) => linha('alerta', t, v, g), FA = (t, v, g) => linha('falha', t, v, g), IN = (t, v) => linha('info', t, v);
  const erros = () => (window.Blindagem378 ? Blindagem378.est.erros : []);
  const errosDesde = (n) => erros().slice(n).filter((e) => !/ServiceWorker|ResizeObserver loop/.test(e.msg));

  /* ───────── andar pelas telas ───────── */
  const em3D = () => !!(window.View3D && View3D._running && View3D._engine), R3 = () => { try { return View3D._engine.renderer; } catch (e) { return null; } };
  const RC = () => (window.Engine3D && Engine3D._sharedRenderer) || R3();
  async function sair3D() { if (em3D()) { await App.closeView3D(); await ate(() => !em3D(), 6000); await dorme(200); } }
  async function irPlanta() {
    await sair3D(); if (visivel(document.querySelector('#tbm-view3d-btn'))) return true;
    await App.navigate('mapa'); const b = await ate(() => { const e = document.querySelector('#mapa-entry-planta'); return visivel(document.querySelector('#tbm-view3d-btn')) ? true : visivel(e) && e; }, 12000);
    if (b && b.click) b.click(); return !!(await ate(() => visivel(document.querySelector('#tbm-view3d-btn')), 15000));
  }
  async function ir3D(ms) {
    if (em3D()) return true; if (!(await irPlanta())) throw Error('a Planta baixa não abriu'); document.querySelector('#tbm-view3d-btn').click();
    if (!(await ate(em3D, ms || 60000, 120))) throw Error('o Ver em 3D não abriu em ' + Math.round((ms || 60000) / 1000) + ' s');
    await ate(() => R3().info.render.frame > 3 && !document.querySelector('#preparo375'), 25000, 150); return true;
  }
  async function abrirTela(v) { const p = v === 'planta' ? irPlanta() : v === '3d' ? ir3D() : (await sair3D(), App.navigate(v)); await p; await dorme(250); }

  /* ───────── mapa temporário ───────── */
  const T = { id: null, antes: null };
  async function criarTemp(conteudo) {
    await sair3D(); T.antes = await DB.getSetting('ambienteAtualId', null); const m = await DB.addMap(Object.assign({ nome: NOME_TEMP }, conteudo || {})); T.id = m.id;
    try { localStorage.setItem(LS_TEMP, JSON.stringify({ id: m.id, antes: T.antes })); } catch (e) { /* ignora */ }
    await DB.setCurrentMap(m.id); await App.navigate('caixa').catch(() => {}); await dorme(150); return m;
  }
  async function apagarTemp() {
    if (!T.id) return; const id = T.id, antes = T.antes; T.id = null; try { await sair3D(); } catch (e) { /* segue */ }
    try { await App.navigate('caixa'); } catch (e) { /* segue */ }
    try { if (antes) await DB.setCurrentMap(antes); if (DB.aguardarGravacoes) await DB.aguardarGravacoes(); await DB.deleteMap(id); } catch (e) { console.warn('[QA] apagar o mapa temporário:', e); }
    try { localStorage.removeItem(LS_TEMP); } catch (e) { /* ignora */ }
  }
  /** a página foi fechada no meio de um teste: apaga a sobra e devolve o mapa de antes */
  async function limparSobra() {
    let d = null; try { d = JSON.parse(localStorage.getItem(LS_TEMP) || 'null'); } catch (e) { d = null; } if (!d || !d.id || S.rodando) return;
    const m = await DB.getMap(d.id).catch(() => null); if (m && m.nome === NOME_TEMP) { if ((await DB.getSetting('ambienteAtualId', null)) === d.id && d.antes) await DB.setCurrentMap(d.antes); await DB.deleteMap(d.id); }
    localStorage.removeItem(LS_TEMP);
  }

  /* ───────── medir o que roda ───────── */
  /** liga contadores por ms: quem pediu quadros (arquivo), quantos temporizadores rodaram, quanto tempo a página ficou ocupada */
  async function medirFundo(ms) {
    const raf0 = window.requestAnimationFrame, quem = new Map(); let nRaf = 0, msRaf = 0;
    const arq = (st) => { const L = String(st || '').split('\n').slice(2); for (const l of L) { const m = l.match(/\/js\/([^:?)]+)[^:]*:(\d+)/); if (m && !/qa-378|segundo-plano|perfil-tarefas|rastro-travamento|repouso-378/.test(m[1])) return m[1] + ':' + m[2]; } return 'navegador ou base'; };
    window.requestAnimationFrame = function (f) { const k = arq(new Error().stack); return raf0.call(window, (t) => { const a = agora(); nRaf++; try { f(t); } finally { const d = agora() - a; msRaf += d; const q = quem.get(k) || { n: 0, ms: 0 }; q.n++; q.ms += d; quem.set(k, q); } }); };
    const L0 = new Map(((window.SegundoPlano349 && SegundoPlano349.lista()) || []).map((f) => [f.arq, f.disparos])), g0 = window.Repouso378 ? Repouso378.est.msGastos : 0, f0 = RC() ? RC().info.render.frame : 0;
    let longas = 0, msLongas = 0, po = null; try { po = new PerformanceObserver((l) => l.getEntries().forEach((e) => { longas++; msLongas += e.duration; })); po.observe({ entryTypes: ['longtask'] }); } catch (e) { po = null; }
    const t0 = agora(); await dorme(ms); const dt = agora() - t0; window.requestAnimationFrame = raf0; if (po) po.disconnect();
    const disp = ((window.SegundoPlano349 && SegundoPlano349.lista()) || []).map((f) => ({ arq: f.arq, n: f.disparos - (L0.get(f.arq) || 0), ms: f.msMedio || 0 })).filter((f) => f.n > 0).sort((a, b) => b.n * b.ms - a.n * a.ms);
    const msTemp = window.Repouso378 ? Repouso378.est.msGastos - g0 : 0;
    return { dt, nRaf, msRaf, quem: [...quem.entries()].sort((a, b) => b[1].n - a[1].n), disp, nDisp: disp.reduce((s, f) => s + f.n, 0), msTemp, quadros3D: (RC() ? RC().info.render.frame : 0) - f0, longas, msLongas, ocup: ((msRaf + msTemp) / dt) * 100, tweens: window.TWEEN && TWEEN.getAll ? TWEEN.getAll().length : 0 };
  }

  /* ═════════ A. abertura ═════════ */
  async function tAbertura() {
    const L = [], B = window.Blindagem378 ? Blindagem378.est : {}, nav = performance.getEntriesByType('navigation')[0] || {}, R = performance.getEntriesByType('resource'), arqs = R.filter((r) => /\.(js|css)(\?|$)/.test(r.name));
    fase('lendo os tempos da abertura');
    const sp = B.splashMs || nav.domInteractive || 0; L.push((sp > 9000 ? AL : OK)('Tela de abertura pronta para clicar', nn(sp / 1000) + ' s', sp > 9000 ? 'A maior parte costuma ser ler e compilar os arquivos. Deixe a abertura rápida ligada (Configurações do app) e feche outras abas pesadas.' : ''));
    L.push(IN('Página inteira carregada (load)', nn((B.prontoMs || nav.loadEventEnd || 0) / 1000) + ' s'));
    const nS = document.scripts.length, comSrc = [...document.scripts].filter((s) => s.src).length; L.push(IN('Arquivos de script', comSrc + ' com arquivo próprio, ' + (nS - comSrc) + ' embutidos'));
    const as = [...document.scripts].filter((s) => s.src && (s.async || s.type === 'module') && !s.dataset.lazy && s.getAttribute('async') !== null); L.push(as.length ? AL('Scripts fora da ordem da página', as.length, 'Estes podem terminar antes dos que eles usam: ' + as.slice(0, 5).map((s) => s.src.split('/').pop()).join(', ')) : OK('Ordem dos scripts', 'todos na ordem escrita na página'));
    const lentos = arqs.slice().sort((a, b) => b.duration - a.duration).slice(0, 6); if (lentos.length) L.push(IN('Mais lentos para chegar', lentos.map((r) => decodeURIComponent(r.name.split('/').pop().split('?')[0]) + ' ' + Math.round(r.duration) + ' ms').join(' · ')));
    const falhas = (B.falhasDeArquivo || []).filter((f) => !/favicon|sw\.js|\/api\//.test(f.arq)); L.push(falhas.length ? FA('Arquivos que não carregaram', falhas.length, falhas.slice(0, 5).map((f) => f.arq.split('/').slice(-2).join('/')).join(', ') + '. Confira se a pasta do app está completa.') : OK('Arquivos que não carregaram', 'nenhum'));
    const er = erros().filter((e) => e.t < (B.prontoMs || 0) + 15000 && !/ServiceWorker|ResizeObserver loop/.test(e.msg)); L.push(er.length ? FA('Erros durante a abertura', er.length, er.slice(0, 4).map((e) => e.msg.slice(0, 120) + ' (' + e.onde + ')').join(' | ')) : OK('Erros durante a abertura', 'nenhum'));
    const f = location.protocol === 'file:'; L.push(IN('Endereço', f ? 'arquivo local (file:///): o navegador bloqueia módulos e buscas por rede; o app usa só scripts comuns' : location.protocol + '//' + location.host));
    if (window.Repouso378) L.push(OK('Relógio único dos temporizadores', Repouso378.quantos() + ' juntos, ' + nn((Repouso378.est.msGastos / Math.max(1, agora())) * 100) + ' % do tempo desde a abertura'));
    return L;
  }

  /* ═════════ B. segundo plano ═════════ */
  async function tFundo() {
    const L = [];
    if (window.View3D && window.MapView) { fase('abrindo o 3D para depois sair dele'); try { await ir3D(); await dorme(1200); } catch (e) { L.push(AL('Ver em 3D', 'não abriu', e.message)); } }
    for (const [v, nome] of [['tabela', 'Tabela'], ['flashcards', 'Cartões']]) {
      conferirParada(); fase('parado na tela ' + nome); await abrirTela(v); await dorme(1500); const m = await medirFundo(3000);
      L.push(m.quadros3D > 0 ? FA(nome + ': quadros 3D desenhados', m.quadros3D + ' em 3 s', 'O 3D continua desenhando fora da tela.') : OK(nome + ': quadros 3D desenhados', '0'));
      const ps = m.nRaf / (m.dt / 1000); L.push((ps > 20 ? AL : OK)(nome + ': laços de quadro', nn(ps) + ' por segundo', ps > 20 ? 'Quem mais pede: ' + m.quem.slice(0, 4).map(([k, q]) => k + ' (' + q.n + ')').join(', ') : ''));
      L.push((m.ocup > 5 ? AL : OK)(nome + ': tempo gasto por temporizadores e laços', nn(m.ocup) + ' % (' + m.nDisp + ' disparos)', m.ocup > 5 ? 'Os mais caros: ' + m.disp.slice(0, 4).map((f) => f.arq + ' ' + nn(f.n * f.ms) + ' ms').join(', ') + '. Ligue "🌙 Relógio único e repouso" em Sistemas em segundo plano.' : ''));
      if (m.longas) L.push(AL(nome + ': travadas acima de 50 ms', m.longas + ' (' + Math.round(m.msLongas) + ' ms)', 'Aconteceram sem ninguém mexer; veja o 📊 HUD de performance › tarefas longas.'));
      if (m.tweens) L.push(AL(nome + ': animações (Tween) ainda vivas', m.tweens, 'Animações do 3D que não terminaram quando a tela saiu.'));
    }
    const ac = window.AudioCompartilhado354 && AudioCompartilhado354.contexto(); L.push(IN('Som do app', ac ? 'um contexto só, estado: ' + ac.state : 'nenhum contexto criado'));
    return L;
  }

  /* ═════════ C. memória ═════════ */
  const PESADOS = ['biblia', 'placa369', 'marco364', 'radio-estudo', 'computador', 'placa-mapa368', 'cinema375', 'piano', 'quadro-forca', 'relogio-parede', 'televisao', 'impressora'];
  const tiposVivos = () => { const P = window.OBJECT3D_PROFILES || {}, fora = (window.Icons && Icons._objetosExcluidos) || new Set(); return Object.keys(P).filter((k) => !fora.has(k)); };
  async function por(tipo, x, y) { const m = View3D._map, o = Mapping.addObject(m, x, y, tipo, {}); await View3D._afterObjectAddedIncremental(o); return o; }
  async function tirar(o) { Mapping.removeObject(View3D._map, o.id); await View3D._afterMapMutated(); }
  const memoria = () => { const i = RC().info.memory; return { g: i.geometries, t: i.textures }; };
  async function assentar(n) { for (let i = 0; i < (n || 8); i++) await quadro(); await dorme(120); }
  async function tMemoria() {
    const L = [], vivos = new Set(tiposVivos()), T5 = PESADOS.filter((t) => vivos.has(t)).slice(0, 5); if (T5.length < 5) tiposVivos().slice(0, 40).forEach((t) => { if (T5.length < 5 && T5.indexOf(t) < 0) T5.push(t); });
    fase('criando o mapa temporário'); await criarTemp(); await ir3D(); await assentar(12); let sobra = 0;
    for (const tipo of T5) {
      conferirParada(); const nome = (OBJECT3D_PROFILES[tipo] && OBJECT3D_PROFILES[tipo].label) || tipo; const hist = [];
      /* [379ª] alarme falso: a placa com o mapa guarda até 16 desenhos, um por nome, e cada volta usava um nome novo; a Bíblia, às vezes, ainda estava trocando de nível de detalhe na
         hora da conta. O nome agora se repete (as duas primeiras voltas já enchem o depósito) e quem parecer crescer dá mais duas voltas: só é sobra se crescer de novo. */
      const cresce = (i) => hist[i].g > hist[i - 2].g || hist[i].t > hist[i - 2].t;
      for (let v = 0; v < 4 || (v < 6 && cresce(3)); v++) {
        fase('memória: ' + nome + ' (volta ' + (v + 1) + ' de ' + (v < 4 ? 4 : 6) + ')'); const o = await por(tipo, 3, 3); await assentar(8);
        try { o.angulo = 0.6; o.nome = 'Teste ' + (v % 2); if (View3D._engine.rebuildObjectIncremental) View3D._engine.rebuildObjectIncremental(o); await assentar(4); } catch (e) { L.push(AL(nome + ': editar', 'erro', e.message)); }
        await tirar(o); await assentar(8); hist.push(memoria()); conferirParada();
      }
      /* as duas primeiras voltas enchem os caches compartilhados; crescer da 2ª para a 4ª é sobra de verdade */
      const u = hist.length - 1, dg = hist[u].g - hist[u - 2].g, dt = hist[u].t - hist[u - 2].t; if (dg > 0 || dt > 0) sobra++;
      L.push(dg > 0 || dt > 0 ? AL(nome + ' (' + tipo + ')', 'sobraram ' + dg + ' geometria(s) e ' + dt + ' textura(s) em 2 voltas', 'Ao excluir este tipo falta liberar com dispose().') : OK(nome + ' (' + tipo + ')', 'nada sobrou (' + hist[u].g + ' geometrias, ' + hist[u].t + ' texturas)'));
    }
    if (performance.memory) L.push(IN('Memória do JavaScript', nn(performance.memory.usedJSHeapSize / 1048576, 0) + ' MB'));
    return L;
  }

  /* ═════════ D. câmera ═════════ */
  async function tCamera(ms) {
    const L = [], dur = ms || 10000; fase('abrindo o 3D'); await ir3D(); await assentar(10);
    const V = View3D, c = V._camera, g0 = Object.assign({}, c), m = V._map, b = m.bounds || { minX: -5, minY: -5, maxX: 5, maxY: 5 }, cx = (b.minX + b.maxX) / 2 || 0, cz = (b.minY + b.maxY) / 2 || 0, far = (V._engine.camera && V._engine.camera.far) || 60;
    const raio = Math.min(40, Math.max(6, Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2 || 6)), fr = []; let ptri = 0, pcalls = 0, vivo = true;
    /* percurso fixo: perto e girando 360°, subindo em volta, vista de cima até o limite de distância. TWEEN dá a curva de cada trecho */
    const est = { a: 0 }, E = window.TWEEN && TWEEN.Easing ? TWEEN.Easing : null, tw = window.TWEEN && TWEEN.Tween ? new TWEEN.Tween(est).to({ a: 1 }, dur) : null; if (tw) { if (E && tw.easing) tw.easing(E.Linear ? E.Linear.None : (k) => k); tw.start(agora()); }
    const t0 = agora(); let ult = t0; const mem0 = memoria();
    try {
      await new Promise((fim, falha) => {
        const passo = (t) => {
          if (!vivo) return; if (S.parar) { vivo = false; falha(new Parou('parado')); return; }
          const k = Math.min(1, (agora() - t0) / dur), a = k * Math.PI * 4; est.a = tw ? est.a : k;
          if (k < 0.35) { const q = k / 0.35; c.x = cx + 2.5 * Math.sin(q * 6.283); c.z = cz + 2.5 * Math.cos(q * 6.283); c.y = 1.65; c.yaw = Math.atan2(cx - c.x, cz - c.z); c.pitch = 0; }
          else if (k < 0.7) { const q = (k - 0.35) / 0.35; const r = 2.5 + (raio - 2.5) * q; c.x = cx + r * Math.sin(a); c.z = cz + r * Math.cos(a); c.y = 1.65 + 7 * q; c.yaw = Math.atan2(cx - c.x, cz - c.z); c.pitch = Math.atan2(c.y - 1, r); }
          else { const q = (k - 0.7) / 0.3; c.x = cx; c.z = cz - 0.1; c.y = 8.65 + (Math.min(far * 0.8, 60) - 8.65) * q; c.yaw = 0; c.pitch = 1.5; }
          const i = RC().info.render; if (i.triangles > ptri) ptri = i.triangles; if (i.calls > pcalls) pcalls = i.calls; fr.push(t - ult); ult = t; S.fase = 'câmera: ' + Math.round(k * 100) + ' %'; if (fr.length % 10 === 0) pintarFase();
          if (k >= 1) { vivo = false; fim(); } else requestAnimationFrame(passo);
        }; requestAnimationFrame(passo); setTimeout(() => { if (vivo) { vivo = false; fim(); } }, dur + 8000);
      });
    } finally { Object.assign(c, g0); if (tw && tw.stop) { try { tw.stop(); } catch (e) { /* ignora */ } } }
    const q = fr.slice(2).sort((x, y) => x - y), soma = q.reduce((s, v) => s + v, 0), med = (q.length / soma) * 1000, pior = q[q.length - 1] || 0, um = q.slice(Math.floor(q.length * 0.99)), low = 1000 / (um.reduce((s, v) => s + v, 0) / Math.max(1, um.length)), mem1 = memoria();
    const leve = 'Configurações 3D: ligue o Modo leve, reduza a resolução (🖥️ Resolução) ou o alcance da visão (Distância).';
    L.push((med < 20 ? AL : OK)('FPS médio', nn(med), med < 20 ? leve : ''), (low < 10 ? AL : OK)('FPS mínimo (1 % mais baixo)', nn(low), low < 10 ? 'Há travadas isoladas; o pior quadro está abaixo.' : ''), (pior > 250 ? AL : OK)('Pior tempo de quadro', Math.round(pior) + ' ms', pior > 250 ? 'Uma tarefa longa entrou no meio: em geral, objeto sendo montado ou textura sendo desenhada pela primeira vez.' : ''));
    L.push((pcalls > 600 ? AL : OK)('Pico de chamadas de desenho', nn(pcalls, 0), pcalls > 600 ? 'Acima de 600: use 🏗️ Compilar o cenário no Ver em 3D para fundir as peças paradas.' : ''), IN('Pico de triângulos', nn(ptri, 0)), IN('Resolução desenhada', RC().domElement.width + ' × ' + RC().domElement.height), IN('Geometrias e texturas', mem0.g + ' → ' + mem1.g + ' e ' + mem0.t + ' → ' + mem1.t));
    return L;
  }

  /* ═════════ E. interface ═════════ */
  const tecla = (code, alvo) => { const o = { key: code === 'Escape' ? 'Escape' : code, code, bubbles: true, cancelable: true }; (alvo || document.body).dispatchEvent(new KeyboardEvent('keydown', o)); (alvo || document.body).dispatchEvent(new KeyboardEvent('keyup', o)); };
  const clica = (s) => { const e = [...document.querySelectorAll(s)].find(visivel); if (!e) return false; e.click(); return true; };
  /** janela que o Esc fecharia agora (a de cima), fora o próprio painel */
  const deCima = () => { const c = window.JanelasEsc374 && JanelasEsc374.topo(); return c && !(S.painel && S.painel.contains(c.el)) ? c.el : null; };
  const JANELAS = [
    { tela: 'planta', n: 'Notificações', abre: () => clica('.notif374-sino, #btn-notif361') },
    { tela: 'planta', n: 'Configurações do app', abre: () => clica('#cab366-btn-settings-top, #btn-settings-top') },
    { tela: 'planta', n: 'Configurações do mapa 2D', abre: () => clica('#map-config') },
    { tela: 'planta', n: 'Propriedades de um objeto (2D)', abre: () => { const m = MapView._map, o = (m.objects || [])[0]; if (!o) return false; MapView._openObjectPanel(o); return true; } },
    { tela: '3d', n: 'Configurações 3D', abre: () => clica('#v3d-config') },
    { tela: '3d', n: 'Buscar no 3D', abre: () => clica('#v3d-search') },
  ];
  const FIXOS = [['#map-toolsidebar', 'Ferramentas'], ['.map-layers-panel', 'Camadas']];
  function foraDaTela(el) {   /* o ✕ (ou Fechar) da janela está ao alcance? */
    const L = [...el.querySelectorAll('button')].filter((b) => /^(✕|×|✖|Fechar)/i.test((b.textContent || '').trim()) || /^fechar/i.test(b.title || b.getAttribute('aria-label') || '')).filter((b) => b.getClientRects().length);
    if (!L.length) return null; return L.every((b) => { const r = b.getBoundingClientRect(); return r.right < 4 || r.bottom < 4 || r.left > innerWidth - 4 || r.top > innerHeight - 4; });
  }
  async function tInterface() {
    const L = [], n0 = erros().length; fase('preparando o mapa temporário'); const m = await criarTemp(); Mapping.addObject(m, 2, 2, 'mesa', {}); await DB.saveMap(m, { immediate: true }); await irPlanta();
    /* painéis fixos: liga o Modo Desenho, em que Ferramentas e Camadas existem */
    if (!visivel(document.querySelector('#map-toolsidebar'))) { clica('#map-navtoggle'); await dorme(900); } if (!visivel(document.querySelector('.map-layers-panel'))) { clica('#map-layers'); await dorme(500); } if (!visivel(document.querySelector('#map-toolsidebar'))) { clica('#tbm-toolsidebar'); await dorme(400); }
    let fixos = FIXOS.filter(([s]) => visivel(document.querySelector(s)));
    for (const J of JANELAS) {
      conferirParada(); if (J.tela === '3d') { if (!em3D()) { fase('abrindo o 3D'); await ir3D(); fixos = []; } } fase('janela: ' + J.n);
      for (let i = 0; i < 4 && deCima(); i++) { tecla('Escape'); await dorme(250); }
      const e0 = erros().length; let abriu = false; try { abriu = J.abre(); } catch (e) { L.push(FA(J.n, 'erro ao abrir', e.message)); continue; } if (!abriu) { L.push(IN(J.n, 'botão não está nesta tela')); continue; }
      const el = await ate(deCima, 9000, 80); if (!el) { L.push(FA(J.n, 'não abriu', 'O botão não abriu nenhuma janela em 9 s.')); continue; } await dorme(700);
      const topo = deCima() || el, fora = foraDaTela(topo), t0 = agora(); tecla('Escape'); let fechou = await ate(() => !topo.isConnected || !visivel(topo), 1600, 60);
      if (!fechou) { tecla('Escape'); fechou = await ate(() => !topo.isConnected || !visivel(topo), 1600, 60); }
      const er = errosDesde(e0), pf = fixos.filter(([s]) => !visivel(document.querySelector(s)));
      if (er.length) L.push(FA(J.n, er.length + ' erro(s)', er[0].msg + ' (' + er[0].onde + ')')); if (fora) L.push(FA(J.n, 'o ✕ ficou fora da tela', 'Janela maior que a tela (' + innerWidth + ' × ' + innerHeight + ').')); if (pf.length) L.push(FA(J.n, 'fechou um painel fixo: ' + pf.map((x) => x[1]).join(', '), 'O Esc não deve fechar painéis fixos.'));
      if (!fechou) { L.push(FA(J.n, 'o Esc não fechou', 'Confira "⎋ Esc fecha a janela de cima" em Configurações do app › Layout.')); const x = [...topo.querySelectorAll('button')].find((b) => /^(✕|×|✖|Fechar)/i.test((b.textContent || '').trim())); if (x) x.click(); await dorme(300); } else if (!er.length && !fora && !pf.length) L.push(OK(J.n, 'abriu e fechou com Esc em ' + Math.round(agora() - t0) + ' ms'));
    }
    if (FIXOS.length) L.push(IN('Painéis fixos conferidos', FIXOS.map((x) => x[1]).join(' e ')));
    /* troca rápida de telas: 150 ms cada, 5 s */
    fase('troca rápida de telas (5 s)'); await sair3D(); const e1 = erros().length, seq = ['ver3d', 'mapa', 'tabela', 'flashcards'], fim = agora() + 5000; let i = 0, trocas = 0;
    while (agora() < fim) { conferirParada(); try { const r = App.navigate(seq[i++ % 4]); if (r && r.catch) r.catch(() => {}); trocas++; } catch (e) { /* fica no registro de erros */ } await dorme(150); }
    await dorme(1500); await App.navigate('caixa').catch(() => {}); await dorme(1200); await sair3D(); const er = errosDesde(e1), cv = document.querySelectorAll('#v3d-canvas').length;
    L.push(er.length ? FA('Troca rápida de telas', er.length + ' erro(s) em ' + trocas + ' trocas', er.slice(0, 3).map((e) => e.msg.slice(0, 110) + ' (' + e.onde + ')').join(' | ')) : OK('Troca rápida de telas', trocas + ' trocas sem erro')); if (cv > 1) L.push(FA('Telas 3D repetidas', cv, 'O 3D foi montado mais de uma vez.'));
    await ir3D(); const nos = View3D._engine.scene.children.length; await sair3D(); await ir3D(); const nos2 = View3D._engine.scene.children.length; L.push(nos2 > nos + 3 ? AL('Elementos na cena ao reabrir o 3D', nos + ' → ' + nos2, 'A cena cresce a cada abertura.') : OK('Elementos na cena ao reabrir o 3D', nos + ' → ' + nos2)); void n0; return L;
  }

  /* ═════════ F. dados ═════════ */
  const ESTRANHO = 'Aspas " e \\ barra <script>window.__qa378=1</script>\n2ª linha 🧊 & fim';
  const limpo = (m) => { const c = JSON.parse(JSON.stringify(m)); ['id', 'nome', 'atualizadoEm', 'criadoEm', 'modificadoEm', 'personagem', 'origem', 'rev'].forEach((k) => delete c[k]); return c; };
  function diferencas(a, b, cam, out) { if (out.length > 12) return out; if (typeof a !== typeof b || (a === null) !== (b === null)) { out.push(cam + ': ' + JSON.stringify(a) + ' → ' + JSON.stringify(b)); return out; } if (a && typeof a === 'object') { new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => { if (!(k in a) && b[k] === undefined) return; if (!(k in b) && a[k] === undefined) return; diferencas(a[k], b[k], cam + '.' + k, out); }); return out; } if (a !== b) out.push(cam + ': ' + JSON.stringify(a) + ' → ' + JSON.stringify(b)); return out; }
  async function tDados() {
    const L = [], orig = await DB.getOrCreateSingleMap(); fase('guardar → ler → guardar');
    const base = JSON.parse(JSON.stringify(orig)); delete base.id; base.nome = NOME_TEMP; base.objects = (base.objects || []).slice(0, 1500);
    const m = await criarTemp(base); const extra = Mapping.addObject(m, 1.2345678, -2.7654321, 'mesa', { angulo: 0.7853981633974483 }); extra.nome = ESTRANHO; extra.rotX = 0.1; extra.rotZ = -0.2; m.textos = m.textos || []; m.walls = m.walls || [];
    await DB.saveMap(m, { immediate: true }); if (DB.aguardarGravacoes) await DB.aguardarGravacoes();
    const v1 = JSON.stringify(limpo(await DB.getMap(m.id))); const lido = JSON.parse(v1); const imp = await DB.importMaps([Object.assign({}, lido, { id: 'qa378-ida-' + Date.now(), nome: NOME_TEMP + ' 2' })], 'ambos'), copia = imp.criadosMaps[0];
    if (DB.aguardarGravacoes) await DB.aguardarGravacoes(); const dif = diferencas(lido, limpo(await DB.getMap(copia.id)), 'mapa', []).filter((d) => !/\.bounds\b/.test(d));
    /* passa também por abrir na Planta baixa: o app pode "arrumar" o mapa ao abrir */
    await irPlanta(); await dorme(900); const dif2 = diferencas(lido, limpo(MapView._map), 'mapa', []).filter((d) => !/undefined → |\.bounds\b/.test(d)); await App.navigate('caixa').catch(() => {}); await DB.deleteMap(copia.id);
    L.push(dif.length ? FA('Guardar, ler e guardar de novo', dif.length + ' diferença(s)', dif.slice(0, 3).join(' | ')) : OK('Guardar, ler e guardar de novo', nn(v1.length / 1024, 0) + ' KB, ' + lido.objects.length + ' objetos, idêntico'));
    L.push(dif2.length ? AL('Abrir o mapa sem mexer', dif2.length + ' campo(s) mudaram', dif2.slice(0, 3).join(' | ')) : OK('Abrir o mapa sem mexer', 'nenhum valor mudou'));
    const e = (await DB.getMap(m.id)).objects.find((o) => o.id === extra.id); L.push(e && e.nome === ESTRANHO && e.x === extra.x && e.angulo === extra.angulo ? OK('Aspas, barras, <script>, emoji e quebra de linha', 'guardados sem alteração') : FA('Texto com caracteres especiais', 'mudou ao guardar', JSON.stringify(e && e.nome)));
    L.push(window.__qa378 ? FA('Texto com <script>', 'foi executado', 'Falta escapar o texto em alguma lista.') : OK('Texto com <script>', 'não foi executado'));
    /* entradas incompletas, antigas e quebradas */
    fase('arquivos incompletos e antigos'); const e0 = erros().length, casos = [['mapa só com id e nome', { id: 'qa1' }], ['sem camadas nem limites', { id: 'qa2', objects: [{ id: 'o1', tipo: 'mesa', x: 1, y: 1 }], walls: [{ id: 'w1', x1: 0, y1: 0, x2: 3, y2: 0 }] }], ['objeto de tipo desconhecido', { id: 'qa3', objects: [{ id: 'o2', tipo: 'tipo-que-nao-existe', x: 0, y: 0, largura: 1, profundidade: 1, altura: 1 }] }], ['listas nulas', { id: 'qa4', objects: null, walls: null, layers: null, textos: null }], ['números como texto e nulos', { id: 'qa5', objects: [{ id: 'o3', tipo: 'mesa', x: '2', y: null, angulo: 'abc' }], walls: [{ id: 'w2', x1: 0, y1: 0, x2: 0, y2: 0 }] }]];
    for (const [nome, dado] of casos) {
      conferirParada(); fase('arquivo: ' + nome); let id = null; const e1 = erros().length;
      try { const r = await DB.importMaps([Object.assign({ nome: NOME_TEMP + ' ' + dado.id }, JSON.parse(JSON.stringify(dado)), { id: 'qa378-' + dado.id + '-' + Date.now() })], 'ambos'); id = r.criadosMaps[0] && r.criadosMaps[0].id; await DB.setCurrentMap(id); await App.navigate('caixa').catch(() => {}); const ok = await irPlanta(); await dorme(500); let d3 = true; try { await ir3D(20000); await assentar(4); } catch (er) { d3 = er.message; } await sair3D(); const er = errosDesde(e1);
        L.push(ok && d3 === true && !er.length ? OK('Importar ' + nome, 'abriu no 2D e no 3D') : FA('Importar ' + nome, !ok ? 'a Planta não abriu' : d3 !== true ? String(d3) : er.length + ' erro(s)', er.slice(0, 2).map((x) => x.msg.slice(0, 120) + ' (' + x.onde + ')').join(' | '))); } catch (er) { if (er instanceof Parou) throw er; L.push(FA('Importar ' + nome, 'erro', er.message)); }
      try { await App.navigate('caixa'); await DB.setCurrentMap(T.id); if (id) await DB.deleteMap(id); } catch (er) { /* segue */ }
    } void e0;
    let quebrado = false; try { JSON.parse('{"maps":[{"id":"x","objects":['); } catch (er) { quebrado = true; } L.push(quebrado ? OK('Arquivo cortado no meio', 'recusado pelo leitor antes de tocar nos mapas') : FA('Arquivo cortado no meio', 'aceito'));
    return L;
  }

  /* ═════════ G. números extremos ═════════ */
  async function tNumeros() {
    const L = []; fase('números extremos'); const m = await criarTemp(); m.walls = m.walls || []; const n0 = window.Blindagem378 ? Blindagem378.est.numeros.length : 0, e0 = erros().length;
    const mk = (tipo, x, y, p) => Object.assign(Mapping.addObject(m, x, y, tipo, {}), p); [['mesa', 5000, 5000, {}], ['mesa', 1, 1, { largura: 0, profundidade: 0, altura: 0 }], ['mesa', 3, 1, { altura: Infinity }], ['mesa', 4, 1, { largura: -1 }], ['cadeira', 2, 1, { x: NaN, angulo: NaN }]].forEach((q) => mk(q[0], q[1], q[2], q[3]));
    const base = { height: 2.6, espessura: 0.12, piso: 0 }; m.walls.push(Object.assign({ id: 'qa-w0', x1: 0, y1: 0, x2: 0, y2: 0 }, base), Object.assign({ id: 'qa-w1', x1: 0, y1: 3, x2: 4, y2: 3 }, base, { height: 0, espessura: 0 }));
    await DB.saveMap(m, { immediate: true }); await irPlanta(); await dorme(600); fase('desenhando os números extremos no 3D'); await ir3D(30000); await assentar(10);
    let ruins = [], n = 0; View3D._engine.scene.updateMatrixWorld(true); View3D._engine.scene.traverse((x) => { n++; if (x.matrixWorld.elements.some((v) => !Number.isFinite(v))) ruins.push(x.name || x.type); });
    L.push(ruins.length ? FA('Peças com posição inválida na cena', ruins.length + ' de ' + n, ruins.slice(0, 5).join(', ')) : OK('Peças com posição inválida na cena', 'nenhuma (' + n + ' conferidas)')); const er = errosDesde(e0); L.push(er.length ? FA('Erros ao desenhar tamanhos 0, NaN, infinito e negativo', er.length, er.slice(0, 3).map((x) => x.msg.slice(0, 120) + ' (' + x.onde + ')').join(' | ')) : OK('Tamanho 0, NaN, infinito e negativo; parede de comprimento 0', 'sem erro'));
    if (window.Blindagem378) L.push(IN('Números corrigidos pela blindagem', Blindagem378.est.numeros.length - n0));
    /* longe da origem: a câmera vai até lá e a mira precisa acertar a mesa */
    fase('longe da origem (5.000 m)'); const c = View3D._camera, g = Object.assign({}, c); Object.assign(c, { x: 5000, y: 1.65, z: 4997.5, yaw: 0, pitch: 0.35 }); await assentar(20); let h = null; await ate(() => { try { h = View3D._engine.hoverPick(c); } catch (e) { h = { erro: e.message }; } return h && h.type === 'object'; }, 5000, 200); Object.assign(c, g);
    L.push(h && h.type === 'object' ? OK('A 5.000 m da origem', 'a mira acerta o objeto') : AL('A 5.000 m da origem', h && h.erro ? h.erro : 'a mira não achou a mesa', 'Perto da origem as contas têm mais casas decimais: mantenha o desenho a menos de 5 km do ponto 0,0.')); return L;
  }

  /* ═════════ H. contexto de vídeo ═════════ */
  async function tContexto() {
    const L = []; fase('abrindo o 3D'); await ir3D(); await assentar(6); const r = RC(), gl = r.getContext(), x = gl.getExtension('WEBGL_lose_context'); if (!x) return [IN('Perda do contexto de vídeo', 'este navegador não deixa simular')];
    let perdeu = 0, voltou = 0; const cv = r.domElement, a = () => perdeu++, b = () => voltou++; cv.addEventListener('webglcontextlost', a); cv.addEventListener('webglcontextrestored', b); const e0 = erros().length;
    fase('simulando a queda da placa de vídeo'); x.loseContext(); await dorme(1500); const avisou = /contexto|placa de v[ií]deo|v[ií]deo caiu|WebGL/i.test(document.body.innerText || ''); fase('devolvendo a placa de vídeo'); try { x.restoreContext(); } catch (e) { /* ignora */ }
    await ate(() => voltou > 0, 8000, 100); await dorme(1500); const f0 = r.info.render.frame; await assentar(6); const f1 = RC().info.render.frame; cv.removeEventListener('webglcontextlost', a); cv.removeEventListener('webglcontextrestored', b);
    L.push(perdeu ? OK('Queda simulada', 'o app percebeu') : AL('Queda simulada', 'não aconteceu')); L.push(avisou ? OK('Aviso na tela', 'apareceu') : AL('Aviso na tela', 'não apareceu', 'Sem aviso a pessoa vê a tela preta sem saber por quê.')); const er = errosDesde(e0); L.push(voltou && f1 > f0 && !er.length ? OK('Volta do desenho', 'continuou sozinho') : FA('Volta do desenho', !voltou ? 'o contexto não voltou' : f1 <= f0 ? 'nenhum quadro novo' : er.length + ' erro(s)', er.slice(0, 2).map((e) => e.msg).join(' | ') || 'Saia do 3D e entre de novo.')); return L;
  }

  /* ═════════ I. rolagem ═════════ */
  function rolavel() { const C = [...document.querySelectorAll('#view *, #view, .mapconfig-sheet, main, .modal-sheet')].filter((e) => e.scrollHeight > e.clientHeight + 200 && e.clientHeight > 150 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); C.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth); if (C[0]) return C[0]; const d = document.scrollingElement; return d && d.scrollHeight > d.clientHeight + 200 ? d : null; }
  async function rolar(nome, L) {
    const el = rolavel(); if (!el) { L.push(IN(nome, 'nada para rolar agora')); return; } el.scrollTop = 0; await dorme(900); const fr = []; let ult = 0; const passo = Math.max(60, Math.min(160, (el.scrollHeight - el.clientHeight) / 60));
    await new Promise((ok) => { let i = 0; const f = (t) => { if (ult) fr.push(t - ult); ult = t; el.scrollTop += passo; el.dispatchEvent(new WheelEvent('wheel', { deltaY: passo, bubbles: true })); if (++i < 60) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); setTimeout(ok, 15000); });
    const q = fr.slice().sort((a, b) => a - b), med = q[Math.floor(q.length / 2)] || 0, p95 = q[Math.floor(q.length * 0.95)] || 0, pior = q[q.length - 1] || 0; el.scrollTop = 0;
    L.push((p95 > 60 || pior > 300 ? AL : OK)(nome, 'quadro mediano ' + Math.round(med) + ' ms, 95 % até ' + Math.round(p95) + ' ms, pior ' + Math.round(pior) + ' ms', p95 > 60 || pior > 300 ? 'A tela refaz conteúdo enquanto rola, ou outra tarefa entra no meio.' : ''));
  }
  async function tRolagem() {
    const L = []; for (const [v, n] of [['configuracoes', 'Configurações do app'], ['tabela', 'Tabela'], ['flashcards', 'Cartões'], ['modelos3d', 'Acessar modelos']]) { conferirParada(); fase('rolando: ' + n); await abrirTela(v); await dorme(1600); await rolar(n, L); }
    if (window.MapView) { await abrirTela('planta'); clica('#map-config'); await ate(() => document.querySelector('.mapconfig-sheet'), 8000); await dorme(2200); fase('rolando: Configurações 2D'); await rolar('Configurações 2D', L); tecla('Escape'); await dorme(400); } return L;
  }

  /* ═════════ resistência (só pelo botão próprio) ═════════ */
  async function tResistencia() {
    const L = [], min = 10; await ir3D(); const a = []; const t0 = agora(), c = View3D._camera, g = Object.assign({}, c); try { while (agora() - t0 < min * 60000) { conferirParada(); c.yaw += 0.01; const s = (agora() - t0) / 1000; if (!a.length || s - a[a.length - 1].s >= 15) { const m = memoria(); a.push({ s, g: m.g, t: m.t, mb: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0 }); fase('resistência: ' + Math.floor(s / 60) + ' min ' + Math.floor(s % 60) + ' s de ' + min + ' min'); } await quadro(); } } finally { Object.assign(c, { yaw: g.yaw }); }
    const p = a[Math.min(3, a.length - 1)], u = a[a.length - 1]; L.push((u.g > p.g + 20 || u.t > p.t + 5 ? AL : OK)('Geometrias e texturas', p.g + ' → ' + u.g + ' e ' + p.t + ' → ' + u.t)); if (p.mb) L.push((u.mb > p.mb * 1.6 + 60 ? AL : OK)('Memória do JavaScript', nn(p.mb, 0) + ' → ' + nn(u.mb, 0) + ' MB', 'O navegador recolhe aos poucos; crescer sem parar indica sobra.')); return L;
  }

  const ROT = [
    { id: 'abertura', n: 'A. Abertura e carregamento', d: 'Tempo até a tela de abertura, arquivos mais lentos, falhas e erros.', f: tAbertura, s: 1 },
    { id: 'fundo', n: 'B. Segundo plano', d: 'Sai do 3D, fica parado na Tabela e nos Cartões e conta o que continua rodando.', f: tFundo, s: 20 },
    { id: 'memoria', n: 'C. Memória', d: 'Cria, edita e exclui 5 objetos num mapa temporário e aponta quem deixa sobra.', f: tMemoria, s: 40, temp: true },
    { id: 'camera', n: 'D. Fluidez da câmera (10 s)', d: 'Percurso fixo no mapa aberto: FPS médio e mínimo, pior quadro, picos.', f: () => tCamera(), s: 16 },
    { id: 'interface', n: 'E. Janelas, Esc e troca rápida', d: 'Abre e fecha as janelas, confere os painéis fixos e troca de tela a cada 150 ms.', f: tInterface, s: 40, temp: true },
    { id: 'dados', n: 'F. Dados (ida e volta do JSON)', d: 'Guarda, lê e guarda de novo; importa arquivos incompletos, antigos e com caracteres estranhos.', f: tDados, s: 40, temp: true },
    { id: 'numeros', n: 'G. Números extremos', d: 'Tamanho zero, NaN, infinito, parede sem comprimento e objeto a 5 km.', f: tNumeros, s: 15, temp: true },
    { id: 'rolagem', n: 'H. Rolagem das telas', d: 'Mede a fluidez da rolagem nas telas mais compridas.', f: tRolagem, s: 25 },
    { id: 'contexto', n: 'I. Queda da placa de vídeo', d: 'Simula a perda do contexto de vídeo e confere se o 3D volta.', f: tContexto, s: 12 },
    { id: 'resistencia', n: 'J. Resistência (10 min)', d: 'Gira devagar no 3D e acompanha a memória. Fica fora da bateria completa.', f: tResistencia, s: 600, fora: true },
  ];
  const ICO = { ok: '✅', alerta: '⚠️', falha: '❌', info: 'ℹ️' }, STA = { ok: 'PASSOU', alerta: 'ALERTA', falha: 'FALHOU' };
  const statusDe = (L) => (L.some((x) => x.s === 'falha') ? 'falha' : L.some((x) => x.s === 'alerta') ? 'alerta' : 'ok');

  /* ───────── rodar ───────── */
  const lugar = () => ({ v: window.App && App.currentView, d3: em3D(), planta: visivel(document.querySelector('#tbm-view3d-btn')) });
  async function voltarA(l) { try { if (l.d3) await ir3D(); else if (l.planta) await irPlanta(); else { await sair3D(); if (l.v && App.currentView !== l.v) await App.navigate(l.v); } } catch (e) { /* fica onde está */ } }
  async function executar(ids) {
    if (S.rodando) return; const L0 = lugar(); S.parar = false; S.rodando = ids; S.t0 = agora(); S.min = false; pintar();
    try {
      for (const id of ids) {
        const r = ROT.find((x) => x.id === id); if (!r) continue; const t = agora(); S.atual = id; pintar(); let L;
        try { L = await r.f(); } catch (e) { if (e instanceof Parou) { L = [IN('Parado', 'a rotina foi interrompida')]; } else L = [FA('A rotina parou com erro', e.message, String(e.stack || '').split('\n').slice(1, 3).join(' ').replace(/https?:\/\/[^/]+\//g, ''))]; }
        finally { if (r.temp) await apagarTemp(); }
        S.res[id] = { L, st: S.parar ? 'info' : statusDe(L), ms: Math.round(agora() - t), em: new Date().toISOString() }; pintar(); if (S.parar) break;
      }
    } finally { S.atual = null; S.fase = 'voltando para a tela de antes'; pintarFase(); await apagarTemp(); await voltarA(L0); S.rodando = null; S.fase = ''; guardar(); pintar(); }
    return S.res;
  }
  const parar = () => { if (S.rodando) { S.parar = true; S.fase = 'parando…'; pintarFase(); } };
  function guardar() { try { localStorage.setItem(LS_REL, JSON.stringify(S.res)); } catch (e) { /* ignora */ } }
  function relatorio() {
    const U = window.Utils || {}, r = RC(), gl = r && r.getContext && r.getContext(); let placa = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); placa = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { placa = ''; }
    const T = ['# Relatório de Diagnóstico — catalogação de itens ' + (U.APP_VERSION || ''), new Date().toLocaleString('pt-BR') + ' · ' + navigator.userAgent, 'Tela ' + innerWidth + ' × ' + innerHeight + ' (escala ' + devicePixelRatio + ') · ' + (navigator.hardwareConcurrency || '?') + ' núcleos · ' + (navigator.deviceMemory || '?') + ' GB' + (placa ? ' · vídeo: ' + placa : ''), ''];
    ROT.forEach((x) => { const y = S.res[x.id]; if (!y) return; T.push('## ' + x.n + ': ' + (STA[y.st] || 'INTERROMPIDO') + ' (' + nn(y.ms / 1000) + ' s)'); y.L.forEach((l) => T.push('- [' + (STA[l.s] || 'INFO') + '] ' + l.t + (l.v ? ': ' + l.v : '') + (l.sug ? '\n  → ' + l.sug : ''))); T.push(''); }); return T.join('\n');
  }

  /* ───────── painel ───────── */
  const CSS = '#qa378{position:fixed;right:14px;bottom:70px;z-index:100070;width:min(470px,calc(100vw - 20px));max-height:min(78vh,680px);display:flex;flex-direction:column;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.55);font-size:13px}'
    + '#qa378 .qh{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#3a3f4a);cursor:move;touch-action:none;user-select:none}#qa378 .qh b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#qa378 button{cursor:pointer}'
    + '#qa378 .qb{padding:8px 10px;overflow:auto}#qa378 .qa{display:flex;gap:6px;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid var(--border,#3a3f4a)}#qa378 .qf{padding:7px 10px;font-size:12px;background:rgba(79,140,255,.14);border-bottom:1px solid var(--border,#3a3f4a)}#qa378 .qf progress{width:100%;height:6px;display:block;margin-top:4px}'
    + '#qa378 details{border:1px solid var(--border,#3a3f4a);border-radius:8px;margin:0 0 6px;padding:0}#qa378 summary{display:flex;align-items:center;gap:6px;padding:7px 8px;cursor:pointer;list-style:none}#qa378 summary::-webkit-details-marker{display:none}#qa378 summary span.n{flex:1}#qa378 summary small{display:block;opacity:.72;font-size:11.5px}'
    + '#qa378 .st{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}#qa378 .st.ok{color:#34c77b}#qa378 .st.alerta{color:#e8a317}#qa378 .st.falha{color:#ff6b6b}#qa378 .st.info{opacity:.7}#qa378 .ln{padding:4px 8px;border-top:1px solid rgba(128,128,128,.22);line-height:1.4;overflow-wrap:anywhere}#qa378 .ln i{display:block;opacity:.8;font-size:12px}'
    + '#qa378.min .qb,#qa378.min .qa{display:none}#qa378 .bl{margin-top:4px;padding-top:6px;border-top:1px solid var(--border,#3a3f4a)}#qa378 .bl label{display:flex;gap:6px;align-items:flex-start;margin:4px 0}#qa378 .bl small{display:block;opacity:.72}';
  function criarPainel() {
    if (S.painel && S.painel.isConnected) return S.painel; if (!document.getElementById('qa378-css')) { const st = document.createElement('style'); st.id = 'qa378-css'; st.textContent = CSS; document.head.appendChild(st); }
    const p = document.createElement('div'); p.id = 'qa378'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', 'Diagnóstico e testes'); S.painel = p; document.body.appendChild(p);
    p.addEventListener('click', (e) => { const b = e.target.closest('[data-qa]'); if (!b) return; const a = b.dataset.qa; e.stopPropagation(); if (a !== 'abrir') e.preventDefault();
      if (a === 'x') fechar(); else if (a === 'min') { S.min = !S.min; pintar(); } else if (a === 'tudo') executar(ROT.filter((r) => !r.fora).map((r) => r.id)); else if (a === 'parar') parar(); else if (a === 'copiar') copiar(b); else if (a === 'baixar') baixar(); else if (a === 'rodar') executar([b.dataset.id]); });
    p.addEventListener('change', (e) => { const i = e.target; if (i.dataset.bl) Blindagem378.definir(i.dataset.bl, i.checked); });
    /* arrastar pelo cabeçalho, sem deixar sair da tela */
    let d = null; p.addEventListener('pointerdown', (e) => { if (!e.target.closest('.qh') || e.target.closest('button')) return; const r = p.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; p.setPointerCapture(e.pointerId); }); p.addEventListener('pointermove', (e) => { if (!d) return; p.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - d.x)) + 'px'; p.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - d.y)) + 'px'; p.style.right = p.style.bottom = 'auto'; }); ['pointerup', 'pointercancel'].forEach((v) => p.addEventListener(v, () => { d = null; })); return p;
  }
  const btn = (a, t, title, extra) => '<button type="button" class="btn secondary sm" data-qa="' + a + '"' + (extra || '') + ' title="' + esc(title) + '">' + t + '</button>';
  function pintarFase() { const f = S.painel && S.painel.querySelector('.qf'); if (!f) return; if (!S.rodando) { f.style.display = 'none'; return; } f.style.display = ''; const i = Math.max(0, S.rodando.indexOf(S.atual)), r = ROT.find((x) => x.id === S.atual); f.innerHTML = '⏳ <b>' + esc(r ? r.n : 'Terminando') + '</b> · ' + esc(S.fase) + ' · ' + Math.round((agora() - S.t0) / 1000) + ' s <button type="button" class="btn danger sm" data-qa="parar" title="Interrompe os testes, apaga o mapa temporário e volta para a tela de antes" style="float:right">⏹ Parar</button><progress max="' + S.rodando.length + '" value="' + i + '"></progress>'; }
  function pintar() {
    const p = S.painel; if (!p || !p.isConnected) return; const ab = new Set([...p.querySelectorAll('details[open]')].map((d) => d.dataset.id)), rol = p.querySelector('.qb') ? p.querySelector('.qb').scrollTop : 0, dis = S.rodando ? ' disabled' : ''; p.classList.toggle('min', S.min);
    const tem = Object.keys(S.res).length, seg = ROT.filter((r) => !r.fora).reduce((s, r) => s + r.s, 0);
    p.innerHTML = '<div class="qh"><b>🩺 Diagnóstico & Testes (QA)</b>' + btn('min', S.min ? '▢' : '—', S.min ? 'Mostrar o painel inteiro' : 'Recolher: deixa só o andamento') + btn('x', '✕', 'Fechar o painel (Esc ou Ctrl+Shift+D)') + '</div><div class="qf" style="display:none"></div><div class="qa">' + btn('tudo', '▶ Executar Bateria Completa', 'Roda as rotinas A a I, uma depois da outra (cerca de ' + Math.round(seg / 60) + ' min). O app troca de tela sozinho; ⏹ Parar interrompe.', dis) + btn('copiar', '📋 Copiar Relatório de Diagnóstico', 'Copia o resultado de todas as rotinas em texto', tem ? '' : ' disabled') + btn('baixar', '💾 Baixar', 'Baixa o relatório em .md', tem ? '' : ' disabled') + '</div><div class="qb">'
      + ROT.map((r) => { const y = S.res[r.id], at = S.atual === r.id; return '<details data-id="' + r.id + '"' + (ab.has(r.id) || (y && y.st !== 'ok' && !S.rodando && y.st !== 'info') ? ' open' : '') + '><summary><span class="n">' + esc(r.n) + '<small>' + esc(r.d) + '</small></span>' + (at ? '<span class="st info">RODANDO</span>' : y ? '<span class="st ' + y.st + '">' + (STA[y.st] || 'PARADO') + '</span>' : '') + btn('rodar', '▶', 'Executar só esta rotina (cerca de ' + (r.s >= 60 ? Math.round(r.s / 60) + ' min' : r.s + ' s') + ')', ' data-id="' + r.id + '"' + dis) + '</summary>' + (y ? y.L.map((l) => '<div class="ln">' + ICO[l.s] + ' <b>' + esc(l.t) + '</b>' + (l.v ? ': ' + esc(l.v) : '') + (l.sug ? '<i>→ ' + esc(l.sug) + '</i>' : '') + '</div>').join('') : '<div class="ln" style="opacity:.7">Ainda não rodou nesta sessão.</div>') + '</details>'; }).join('')
      + (window.Blindagem378 ? '<div class="bl"><b>🛡️ Proteções sempre ligadas</b>' + Blindagem378.OPCOES.map(([k, t, d]) => '<label><input type="checkbox" data-bl="' + k + '"' + (Blindagem378.ligada(k) ? ' checked' : '') + '><span>' + esc(t) + '<small>' + esc(d) + '</small></span></label>').join('') + '</div>' : '') + '<div style="opacity:.7;font-size:12px;margin-top:6px">O que cria ou apaga acontece num mapa temporário, apagado no fim. Seus mapas não são alterados. Sair: Esc, ✕ ou Ctrl+Shift+D.</div></div>';
    const q = p.querySelector('.qb'); if (q) q.scrollTop = rol; pintarFase();
  }
  async function copiar(b) { const t = relatorio(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (er) { ok = false; } a.remove(); } try { Utils.toast(ok ? 'Relatório copiado ✓' : 'O navegador não deixou copiar. Use 💾 Baixar.', { type: ok ? 'ok' : 'warn' }); } catch (e) { /* ignora */ } void b; }
  function baixar() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([relatorio()], { type: 'text/markdown' })); a.download = 'diagnostico-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.md'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function abrir() { if (!Object.keys(S.res).length) { try { S.res = JSON.parse(localStorage.getItem(LS_REL) || '{}') || {}; } catch (e) { S.res = {}; } } criarPainel(); pintar(); return S.painel; }
  function fechar() { if (S.rodando) { S.min = true; pintar(); return; } if (S.painel) { S.painel.remove(); S.painel = null; } }
  const aberto = () => !!(S.painel && S.painel.isConnected);
  setInterval(() => { if (S.rodando) pintarFase(); }, 1000);

  /* atalho Ctrl+Shift+D e Esc (só o Esc de verdade: o que os testes disparam não fecha o painel) */
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === 'KeyD') { e.preventDefault(); e.stopPropagation(); if (aberto()) fechar(); else abrir(); return; }
    if (e.key === 'Escape' && e.isTrusted && aberto() && !deCima()) { e.preventDefault(); e.stopPropagation(); if (S.rodando) parar(); else fechar(); }
  }, true);

  /* seção discreta nas configurações (do app, 2D e 3D) */
  function montarSecao() {
    if (!document.getElementById('st-qa378')) { const h = [...document.querySelectorAll('.settings-section h3')].find((x) => /Layout do app/.test(x.textContent || '')); if (h) { const ref = h.closest('.settings-section'), s = document.createElement('div'); s.className = 'settings-section' + (ref.classList.contains('hidden') ? ' hidden' : ''); s.dataset.cat = 'catalogo'; s.id = 'st-qa378'; s.innerHTML = '<h3>🩺 Diagnóstico & Testes (QA)</h3><p style="font-size:12.5px;color:var(--text-dim);margin:0 0 8px">Mede a abertura, o que roda em segundo plano, a memória, a fluidez e a rolagem, e testa janelas e dados num mapa temporário. Atalho: Ctrl+Shift+D.</p><button type="button" class="btn secondary sm" data-qa-abre title="Abre o painel de testes por cima do app">🩺 Abrir o painel</button>'; const irmao = document.getElementById('st-tour375') || ref; irmao.parentNode.insertBefore(s, irmao.nextSibling); } }
    const sheet = document.querySelector('.mapconfig-sheet'); if (sheet && !document.getElementById('mc-qa378')) { const ref = document.getElementById('mc-sp349') || sheet.querySelector(':scope > .mapconfig-section'); if (ref) { const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-qa378'; s.innerHTML = '<h4>🩺 Diagnóstico & Testes (QA)</h4><span class="d" style="display:block;margin-bottom:6px">Mede gargalos, memória, fluidez e rolagem, e testa janelas e dados num mapa temporário. Atalho: Ctrl+Shift+D.</span><button type="button" class="btn secondary sm" data-qa-abre title="Abre o painel de testes por cima do app">🩺 Abrir o painel</button>'; ref.parentNode.insertBefore(s, ref.nextSibling); } }
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-qa-abre]')) { e.preventDefault(); const c = document.querySelector('#settings-fullscreen-close, #mc-close-top'); if (c && visivel(c)) c.click(); abrir(); } });
  setInterval(() => { try { montarSecao(); } catch (e) { /* ignora */ } }, 1000);
  setTimeout(() => { limparSobra().catch(() => {}); }, 9000);
  window.AppQualityAssurance = { abrir, fechar, aberto, executar, parar, relatorio, rotinas: ROT, resultados: () => S.res, medirFundo, _S: S };
})();
