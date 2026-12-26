/* js/app-363b.js — [363ª, lote B] AJUSTES DO APP: 📰 Diário nas Configurações 2D e 3D, ↶/↷ por cima de qualquer tela, Configurações do app
 * que nunca abrem vazias (window.App363b).
 *
 * Pedidos (verbatim):
 *  • "O '📰 Diário do Catálogo' deve ter um botão de acesso nas 'configurações 2D', nas 'configurações 3D' e no sistema simulado de PCs como um
 *    site de notícias." — botão "📰 Diário" no topo das Configurações 2D e 3D (abre a janela do Diário, js/app-362.js) e, nos PCs simulados,
 *    o site www.diariodocatalogo.com.br na barra de favoritos do navegador dos 3 sistemas (js/os-simulators/os-apps.js).
 *  • "Na seção '↶ Desfazer/Refazer', ao ativar a opção 'Sempre mostrar os botões ↶/↷ na tela', os botões devem ficar visíveis em todas as
 *    telas e servir em todas as telas. Uma tela que verifiquei que deixam de aparecer é em 'Mapa'->'Fotos'." — com "Sempre mostrar" ligado,
 *    a cada meio segundo o app confere se algo (uma tela cheia, o visualizador de fotos, uma janela fixa) cobre os botões; se cobrir e não for
 *    uma janela de diálogo, os ↶/↷ sobem para a frente dela. Eles também sobem acima do rodapé do Mapa (Fotos) e respeitam a tela cheia do
 *    navegador (ficam dentro do elemento em tela cheia).
 *  • "Por algum motivo, eu estava no 'Ver em 3D' e cliquei no botão das 'configurações do app', nada apareceu, apenas o botão de fechar." —
 *    a tela das Configurações só era montada DEPOIS de ler o banco (DB.getAllSettings, DB.countItems…). Com o 3D ocupando o banco (gravação
 *    do mapa grande, por exemplo), a leitura demora e a tela ficava vazia, só com o ✕ Fechar. Agora: aparece na hora um "Carregando as
 *    configurações…", e se em 6 s nada vier, a tela explica o que está esperando e oferece "↻ Tentar de novo" (e o passo fica no arquivo de
 *    passos). A tela também sobe por cima de qualquer camada fixa do 3D e entra no elemento em tela cheia, se houver.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.App363b) return;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const passo = (t, d) => { try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag(t, d); } catch (e) { /* ignora */ } };

  /* ═════════ 📰 Diário nas Configurações 2D e 3D ═════════ */
  function botaoDiario() {
    document.querySelectorAll('.mapconfig-sheet').forEach((sh) => {
      if (!sh.isConnected || sh.querySelector('.diario363-bt')) return;
      const ref = sh.querySelector('.btn-padroes352') || sh.querySelector('#mc-toggle-selecionavel'); if (!ref || !ref.parentNode) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm diario363-bt'; b.textContent = '📰 Diário'; b.style.cssText = 'white-space:nowrap;flex:none';
      b.title = 'Abrir o 📰 Diário do Catálogo — as notícias do cenário (o que é construído e colocado no mapa vira matéria). Também nos PCs simulados (www.diariodocatalogo.com.br), no celular do app e no canal 2 das TVs.';
      b.addEventListener('click', (e) => { e.stopPropagation(); const D = window.Diario362 || window.App362; if (D && (D.abrir || D.abrirDiario)) (D.abrir || D.abrirDiario)(); else toast('📰 O Diário do Catálogo não está nesta versão do app.', 'warn'); });
      ref.parentNode.insertBefore(b, ref);
    });
  }

  /* ═════════ ↶/↷ por cima de qualquer tela ═════════ */
  const DIALOGO = (el) => !!(el && el.closest && el.closest('.modal-backdrop,.modal-sheet,[role="dialog"],.p363-fundo,#settings-fullscreen-overlay,.mapconfig-sheet,.mapconfig-backdrop'));
  function zEfetivo(el) { let z = 0; for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); const v = parseInt(cs.zIndex, 10); if (Number.isFinite(v) && cs.position !== 'static') z = Math.max(z, v); } return z; }
  function historico() {
    const H = window.History, w = document.getElementById('history-widget'); if (!H || !w) return;
    const fs = document.fullscreenElement; if (fs && fs !== document.documentElement && !fs.contains(w)) { try { fs.appendChild(w); } catch (e) { /* ignora */ } } else if (!fs && w.parentElement !== document.body) { try { document.body.appendChild(w); } catch (e) { /* ignora */ } }
    if (!H._alwaysShow) { if (w.dataset.z363) { w.style.zIndex = ''; delete w.dataset.z363; } return; }
    if (w.classList.contains('na-frente-de-tudo')) return;
    const r = w.getBoundingClientRect(); if (!r.width) return;
    const pts = [[r.left + r.width * 0.25, r.top + r.height / 2], [r.right - r.width * 0.25, r.top + r.height / 2]];
    let zMax = 0;
    pts.forEach(([x, y]) => { const el = document.elementFromPoint(x, y); if (!el || w.contains(el) || DIALOGO(el)) return; zMax = Math.max(zMax, zEfetivo(el)); });
    const zAtual = parseInt(getComputedStyle(w).zIndex, 10) || 0;
    if (zMax >= zAtual) { const nz = Math.min(2147482500, zMax + 1); w.style.zIndex = String(nz); w.dataset.z363 = String(nz); }
    /* rodapé do Mapa (Fotos/Planta) embaixo: sobe para não ficar atrás dele */
    const rod = document.querySelector('#bottombar-mapa:not([hidden])'); if (rod && rod.offsetParent) { const rr = rod.getBoundingClientRect(); if (rr.height && r.bottom > rr.top && r.top < rr.bottom) w.style.bottom = (window.innerHeight - rr.top + 8) + 'px'; }
  }

  /* ═════════ Configurações do app: nunca vazias ═════════ */
  function ganchoConfig() {
    const A = window.App; if (!A || typeof A._openSettingsFullscreen !== 'function' || A._cfg363) return !!(A && A._cfg363); A._cfg363 = true;
    const o0 = A._openSettingsFullscreen;
    A._openSettingsFullscreen = function () {
      const ja = document.getElementById('settings-fullscreen-overlay');
      const p = o0.apply(this, arguments);
      if (ja) return p;
      const ov = document.getElementById('settings-fullscreen-overlay'), body = ov && ov.querySelector('#settings-fullscreen-body'); if (!ov || !body) return p;
      /* acima de qualquer camada fixa (3D, telas cheias) e dentro da tela cheia do navegador */
      try { let zMax = 0; document.querySelectorAll('body > *').forEach((el) => { if (el === ov) return; const cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return; const r = el.getBoundingClientRect(); if (r.width < window.innerWidth * 0.6 || r.height < window.innerHeight * 0.6) return; const z = parseInt(cs.zIndex, 10); if (Number.isFinite(z) && z < 2147480000) zMax = Math.max(zMax, z); }); if (zMax >= 970) ov.style.zIndex = String(zMax + 1); } catch (e) { /* ignora */ }
      try { const fs = document.fullscreenElement; if (fs && fs !== document.documentElement && !fs.contains(ov)) fs.appendChild(ov); } catch (e) { /* ignora */ }
      if (!body.children.length) body.innerHTML = '<div class="cfg363-carregando" style="padding:40px 20px;text-align:center;opacity:.85;font:15px system-ui,sans-serif">⏳ Carregando as configurações…</div>';
      const t0 = performance.now();
      const vigia = setTimeout(() => {
        if (!ov.isConnected) return; const c = body.querySelector('.cfg363-carregando'); if (!c && body.querySelector('.settings-raiz')) return;
        const ms = Math.round(performance.now() - t0); passo('config-app-vazia363', { ms, tela: (window.App363b && App363b.tela()) || '', mapaNoTela: !!(window.View3D && View3D._map), itensTela: body.children.length });
        body.innerHTML = '<div class="cfg363-carregando" style="padding:30px 20px;max-width:620px;margin:0 auto;font:14px system-ui,sans-serif;line-height:1.5">'
          + '<h3 style="margin:0 0 8px">⏳ As configurações ainda não chegaram</h3>'
          + '<p style="margin:0 0 8px">A tela é montada depois de ler as opções gravadas no banco do navegador (IndexedDB). Ele está ocupado — quase sempre com a gravação de um mapa grande ou com o 3D carregando o cenário — e a leitura está demorando (' + (ms / 1000).toFixed(1) + ' s).</p>'
          + '<p style="margin:0 0 12px">Espere alguns segundos ou tente de novo. Se continuar, feche o "Ver em 3D" e abra as configurações pela Planta baixa.</p>'
          + '<button type="button" class="btn" data-c363="de-novo">↻ Tentar de novo</button></div>';
        body.querySelector('[data-c363="de-novo"]').onclick = async () => { body.innerHTML = '<div class="cfg363-carregando" style="padding:40px 20px;text-align:center;opacity:.85">⏳ Carregando as configurações…</div>'; try { window.SettingsView.unmount && SettingsView.unmount(); await SettingsView.mount(body); } catch (e) { body.innerHTML = '<p style="padding:20px;color:#fca5a5">Erro ao montar as configurações: ' + String(e && e.message || e).replace(/[<>&]/g, '') + '</p>'; } };
      }, 6000);
      Promise.resolve(p).then(() => { clearTimeout(vigia); const c = body.querySelector('.cfg363-carregando'); if (c && body.querySelector('.settings-raiz')) c.remove(); }).catch((e) => { clearTimeout(vigia); body.innerHTML = '<p style="padding:20px;color:#fca5a5">Erro ao montar as configurações: ' + String(e && e.message || e).replace(/[<>&]/g, '') + '</p>'; });
      return p;
    };
    return true;
  }
  const tela = () => { try { return window.Padroes363 ? Padroes363.telaAtual() : ''; } catch (e) { return ''; } };

  setInterval(() => { try { botaoDiario(); } catch (e) { /* ignora */ } try { historico(); } catch (e) { /* ignora */ } }, 500);
  let n = 0; const iv = setInterval(() => { if (ganchoConfig() || ++n > 200) clearInterval(iv); }, 100);
  window.App363b = { botaoDiario, historico, tela };
})();
