/* js/caixa-preta-380.js — [380ª rodada] CAIXA-PRETA DOS TRAVAMENTOS (window.CaixaPreta380)
 *
 * Pedidos (verbatim): "Verifique o que aconteceu, aplique a correção e informe-me o que houve. [...] Se precisar, adicione mais informações, ao arquivo de passos,
 * para solucionar situações futuras semelhantes a que foi narrada." e "Esse arquivo de passos estava em torno de 400, cliquei para sair da página e acabou ficando com
 * menos (113/114 passos)."
 *
 * O QUE FALTAVA, visto nos dois arquivos de passos:
 *  1. O último registro antes de cada travamento era sempre "MutationObserver botoes-espelho-362.js:109", que não tinha culpa de nada: o rastro só era gravado de 50 em
 *     50 ms, e o que rodava nos últimos milissegundos (justo o culpado) nunca chegava ao disco, porque a página já não respondia para gravar.
 *  2. Cada passo novo recomeçava a espera de 400 ms para salvar. Com a página pesada os passos chegam a cada 186 ms (mediana do arquivo dele), então o salvamento nunca
 *     acontecia: três minutos de passos se perderam quando a página foi fechada à força.
 *
 * COMO FUNCIONA: uma segunda linha de execução (Worker) recebe cada marca NA HORA (postMessage não espera a página ficar livre) e escuta um batimento a cada meio
 * segundo. Se o batimento some por 3 s com a página à vista, ela grava sozinha, no banco do navegador (catalogo-caixa-preta): desde quando parou, as últimas ações da
 * pessoa e as últimas funções em que o app entrou. A última função é a que não saiu. Quando a página volta, vira o passo "diagnostico-parada-da-pagina"; se ela nunca
 * voltar, a ficha espera a próxima abertura. Os passos do gravador também vão para lá um a um, na hora.
 * Custo: uma mensagem por ação da pessoa e por função marcada (milésimos de milissegundo). JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.CaixaPreta380) return;
  const ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ───────────── a segunda linha de execução (o texto desta função vira o Worker) ───────────── */
  function trabalho() {
    const A = [], F = [], filaP = []; let nF = 0, nR = 0, ult = Date.now(), cab = null, parada = null, id = null, oculta = false, dialogo = 0, fim = false, tP = 0, tick = Date.now(), banco = null;
    const abrir = () => banco || (banco = new Promise((ok, ko) => {
      const q = indexedDB.open('catalogo-caixa-preta', 1);
      q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('paradas')) d.createObjectStore('paradas', { keyPath: 'k' }); if (!d.objectStoreNames.contains('passos')) d.createObjectStore('passos', { keyPath: 'k' }); };
      q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); banco = null; }; d.onclose = () => { banco = null; }; ok(d); }; q.onerror = () => { banco = null; ko(q.error); };
    }));
    const com = (loja, modo, fn) => abrir().then((d) => new Promise((ok, ko) => { const t = d.transaction(loja, modo); let r; try { r = fn(t.objectStore(loja)); } catch (e) { ko(e); return; } t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }));
    const guardar = () => { if (!parada) return; const c = Object.assign({}, parada); com('paradas', 'readwrite', (s) => s.put(c)).catch(() => {}); };
    const descarregar = () => { tP = 0; const L = filaP.splice(0); if (L.length) com('passos', 'readwrite', (s) => { L.forEach((x) => s.put(x)); }).catch(() => {}); };
    self.onmessage = (ev) => {
      const m = ev.data;
      if (m.f) { F.push([Date.now(), m.f, ++nF]); if (F.length > 160) F.shift(); return; }
      if (m.respirou) { nR = nF; return; }   /* tudo o que entrou até aqui já terminou */
      if (m.a) { A.push([Date.now(), m.a]); if (A.length > 40) A.shift(); return; }
      if (m.b) {
        ult = Date.now(); cab = m.b; oculta = !!m.oc;
        if (parada) { parada.fim = ult; parada.durMs = ult - parada.ini; guardar(); self.postMessage({ volta: parada }); parada = null; }
        return;
      }
      if (m.p) { filaP.push({ k: m.s + '|' + String(m.p.n).padStart(7, '0'), s: m.s, e: m.p }); if (!tP) tP = setTimeout(descarregar, 250); return; }
      if (m.id) { id = m.id; return; }
      if ('dialogo' in m) { dialogo = m.dialogo; ult = Date.now(); return; }
      if (m.fechou) { fim = true; descarregar(); return; }
      if (m.reabriu) { fim = false; ult = Date.now(); return; }
      if (m.limparPassos) { filaP.length = 0; com('passos', 'readwrite', (s) => s.clear()).catch(() => {}); return; }
      if (m.ler) {   /* { ler: 'passos'|'paradas', r: número do pedido, s: sessão } */
        const L = m.ler === 'passos' ? com('passos', 'readonly', (s) => s.getAll(IDBKeyRange.bound(m.s + '|', m.s + '|\uffff'))) : com('paradas', 'readonly', (s) => s.getAll());
        L.then((v) => self.postMessage({ r: m.r, v }), () => self.postMessage({ r: m.r, v: [] })); return;
      }
      if (m.enxugar) { com('paradas', 'readwrite', (s) => { const q = s.getAllKeys(); q.onsuccess = () => { const K = q.result; K.slice(0, Math.max(0, K.length - 20)).forEach((k) => s.delete(k)); }; }).catch(() => {}); if (m.s != null) com('passos', 'readwrite', (s) => { const q = s.getAllKeys(); q.onsuccess = () => q.result.forEach((k) => { if (String(k).indexOf(m.s + '|') !== 0) s.delete(k); }); }).catch(() => {}); }
    };
    setInterval(() => {
      const n = Date.now(), d = n - tick; tick = n; if (d > 4000) { ult = n; return; }   /* o computador dormiu: não é travamento */
      if (fim || oculta || dialogo || !cab) return;
      if (!parada && n - ult > 3000) { parada = { k: ult + '|' + id, id, ini: ult, acoes: A.slice(-14).map((x) => [x[0] - ult, x[1]]), funcoes: F.slice(-60).map((x) => [x[0] - ult, x[1]]), presas: F.filter((x) => x[2] > nR).map((x) => x[1]).slice(-25), cab }; parada.durMs = n - ult; guardar(); } else if (parada && n - parada.ini - (parada.durMs || 0) >= 2000) { parada.durMs = n - parada.ini; guardar(); }
    }, 1000);
  }

  let W = null; const pend = new Map(); let nr = 0;
  try { const url = URL.createObjectURL(new Blob(['(' + trabalho.toString() + ')();'], { type: 'text/javascript' })); W = new Worker(url); W.onerror = () => { W = null; pend.forEach((f) => f([])); pend.clear(); }; setTimeout(() => URL.revokeObjectURL(url), 20000); } catch (e) { W = null; }
  const manda = (m) => { if (W) try { W.postMessage(m); } catch (e) { /* ignora */ } };
  manda({ id: ID });

  let folego = false; const canal = new MessageChannel(); canal.port1.onmessage = () => { folego = false; manda({ respirou: 1 }); };

  const curto = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  /** nome curto de quem recebeu a ação (sem ler o texto de painéis inteiros) */
  function nomeDe(t) {
    if (!t || !t.closest) return '?'; const el = t.closest('button,a,input,select,textarea,summary,label,canvas,[data-id],[id]') || t;
    const tx = /^(BUTTON|A|SUMMARY|LABEL)$/.test(el.tagName) ? curto(el.textContent, 40) : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '') + (tx ? ' "' + tx + '"' : '');
  }
  [['click', 'clique'], ['dblclick', 'dois cliques'], ['contextmenu', 'botão direito'], ['change', 'campo']].forEach(([ev, nome]) => window.addEventListener(ev, (e) => manda({ a: nome + ' em ' + nomeDe(e.target) }), { capture: true, passive: true }));
  window.addEventListener('keydown', (e) => { if (!e.repeat && (e.key || '').length > 1 && !/^(Shift|Control|Alt|Meta)$/.test(e.key)) manda({ a: 'tecla ' + (e.ctrlKey ? 'Ctrl+' : '') + e.key }); }, { capture: true, passive: true });

  function batida() {
    let b = null; try { b = Object.assign({ vista: document.visibilityState }, API.cabecalho ? API.cabecalho() : null); } catch (e) { b = {}; }
    manda({ b, oc: document.hidden });
  }
  /* caixas do navegador (confirmar, avisar) param a página de propósito: não contam como travamento */
  ['alert', 'confirm', 'prompt'].forEach((k) => { const f = window[k]; if (typeof f !== 'function') return; window[k] = function () { manda({ dialogo: 1 }); try { return f.apply(window, arguments); } finally { manda({ dialogo: 0 }); } }; });

  const API = window.CaixaPreta380 = {
    ID, ligada: () => !!W, ultimas: [],
    /** o app entrou nesta função. Quando a tarefa em que ela rodou termina, a página "respira" e avisa: o que ficar sem respiro é o que estava rodando na parada */
    marca(nome) { if (!W) return; W.postMessage({ f: nome }); if (!folego) { folego = true; canal.port2.postMessage(0); } },
    acao(nome) { manda({ a: nome }); },
    passo(sessao, p) { if (!W) return false; try { W.postMessage({ p, s: sessao }); return true; } catch (e) { return false; } },
    limparPassos() { manda({ limparPassos: 1 }); },
    ler(oque, sessao) { if (!W) return Promise.resolve([]); return new Promise((ok) => { const r = ++nr; pend.set(r, ok); manda({ ler: oque, r, s: sessao }); setTimeout(() => { if (pend.has(r)) { pend.delete(r); ok([]); } }, 8000); }); },
    enxugar(sessao) { manda({ enxugar: 1, s: sessao }); },
    /** o que entra no arquivo de passos: as paradas guardadas, da mais nova para a mais velha */
    async historico(n) { const L = await API.ler('paradas'); return L.sort((a, b) => b.ini - a.ini).slice(0, n || 10).map(resumo); },
    cabecalho: null,
  };
  function resumo(p) {
    const F = p.funcoes || [], S = p.presas || [];
    return { quando: new Date(p.ini).toISOString(), duracaoS: +((p.durMs || 0) / 1000).toFixed(1), voltou: !!p.fim, ondeParou: S.length ? S[S.length - 1] : '(nenhuma função acompanhada estava rodando)', tarefaQueParou: S, ultimasAcoes: (p.acoes || []).map((x) => x[0] + ' ms: ' + x[1]), ultimasFuncoes: F.slice(-30).map((x) => x[0] + ' ms: ' + x[1]), estado: p.cab || null };
  }
  if (W) W.onmessage = (ev) => {
    const m = ev.data; if (m.r) { const f = pend.get(m.r); pend.delete(m.r); if (f) f(m.v || []); return; }
    if (m.volta) { const r = resumo(m.volta); API.ultimas.push(r); if (API.ultimas.length > 20) API.ultimas.shift(); console.warn('[CaixaPreta380] a página ficou ' + r.duracaoS + ' s sem responder; última função: ' + (r.ondeParou || '?')); try { if (window.StepRecorder) StepRecorder.diag('parada-da-pagina', r); } catch (e) { /* ignora */ } }
  };
  batida(); setInterval(batida, 500);
  document.addEventListener('visibilitychange', batida);
  window.addEventListener('pagehide', () => manda({ fechou: 1 })); window.addEventListener('pageshow', (e) => { if (e.persisted) manda({ reabriu: 1 }); });
  /* paradas da visita anterior que nunca voltaram: entram no gravador assim que ele estiver pronto */
  setTimeout(() => API.ler('paradas').then((L) => {
    const nv = L.filter((p) => p.id !== ID && !p.fim && !p.lida).sort((a, b) => b.ini - a.ini)[0]; let vista = ''; try { vista = localStorage.getItem('caixaPreta380.vista') || ''; } catch (e) { /* ignora */ }
    if (nv && nv.k !== vista) { API.anterior = resumo(nv); try { localStorage.setItem('caixaPreta380.vista', nv.k); } catch (e) { /* ignora */ } try { if (window.StepRecorder) StepRecorder.diag('parada-da-visita-anterior', API.anterior); } catch (e) { /* ignora */ } }
    manda({ enxugar: 1 });
  }), 4000);
})();
