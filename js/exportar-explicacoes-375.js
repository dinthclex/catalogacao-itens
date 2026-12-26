/* ============================================================================================================================================
 * js/exportar-explicacoes-375.js — [375ª rodada, lote D] 📤 EXPORTAR PÁGINA DAS EXPLICAÇÕES DO 3D (window.ExportarExplicacoes375)
 *
 * Pedido (verbatim): "Como as janelas 'Como a renderização funciona' e 'Como a otimização funciona' tem um botão que leva para a outra (…). Deve
 * ser possível 'Exportar página' com essas janelas." e "cada uma das 3 janelas que há ali deve ser possível 'Exportar páginas' ou duas ou apenas
 * uma delas."
 *
 * O que faz: uma janelinha com três caixas (🎞️ renderização, 📘 otimização, 🖼️ simulador do corte). Gera UM arquivo .html que abre com dois
 * cliques, sem internet e sem o app: as animações e os controles continuam funcionando (não é gravação). O programa de cada janela é uma função
 * com nome; o texto dela (Function.toString) vai para dentro da página — por isso funciona também em file:///, sem pedir a pasta do app.
 *   • 📘 otimização: o texto e os desenhos com os valores das Configurações 3D do momento, e as duas fotos embutidas;
 *   • 🖼️ simulador: leva os valores do momento e o painel de opções aberto, para experimentar; desenha com js/mini-tres-375.js.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.ExportarExplicacoes375) return;
  const ITENS = [['render', '🎞️ Como a renderização funciona', 'Cada quadro, do fundo ao último pixel, com a animação e todos os controles'], ['otim', '📘 Como a otimização funciona', 'O que é cortado antes de desenhar, com os valores atuais das Configurações 3D'], ['corte', '🖼️ Simulador do corte', 'O desenho dos cortes, com cenários por semente e as opções para experimentar']];
  const carregar = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });
  const seguro = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  const CSS = ':root{--bg-elev:#141a26;--surface:#0f172a;--text:#e2e8f0;--border:#334155}*{box-sizing:border-box}body{margin:0;background:#0b1220;color:#e2e8f0;font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}'
    + 'body>header{padding:20px 24px;border-bottom:1px solid #273349;background:#0f172a}h1{margin:0;font-size:22px}body>header p{margin:4px 0 0;opacity:.7;font-size:13px}body>nav{display:flex;flex-wrap:wrap;gap:8px;padding:10px 24px;position:sticky;top:0;background:#0b1220f2;border-bottom:1px solid #273349;z-index:500}body>nav a{color:#93c5fd;text-decoration:none;border:1px solid #2a3a52;border-radius:999px;padding:4px 12px;font-size:13px}'
    + 'main{max-width:1060px;margin:0 auto;padding:16px 16px 60px;display:flex;flex-direction:column;gap:28px}section{scroll-margin-top:60px}.docOtim{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px 20px 20px}code{background:#1e293b;padding:0 4px;border-radius:4px}'
    + '.btn{background:#2563eb;color:#fff;border:1px solid #3b82f6;border-radius:8px;padding:5px 10px;cursor:pointer;font:inherit}.btn.secondary{background:#1e293b;border-color:#334155;color:#e2e8f0}.btn:hover{filter:brightness(1.15)}.btn:focus-visible,a:focus-visible{outline:2px solid #facc15}select,input[type=number]{background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:3px 6px}';

  async function gerar(quais) {
    const tem = (k) => quais.indexOf(k) >= 0, sec = [], js = ['window.EXPLICACOES375 = true;'], css = [CSS], tit = ITENS.filter(([k]) => tem(k));
    if (tem('render')) { sec.push('<section id="sec-render"></section>'); js.push('(' + ComoRenderiza374.codigo() + ')();'); }
    if (tem('otim')) {
      const ja = document.getElementById('doc-otim'), jz = ja && ja.style.zIndex, w = ja || await DocOtimizacao.abrir(); let h = w.querySelector('.docOtim').innerHTML.replace(/<p[^>]*data-so-app[^>]*>[\s\S]*?<\/p>/g, '');   /* [378ª] o atalho para a página dentro da pasta do app não vale numa página solta */
      css.push(DocOtimizacao.css()); if (!ja) w.remove(); else ja.style.zIndex = jz;
      if (!window.DocOtimFotos375) { try { await carregar('js/doc-otim-fotos-375.js'); } catch (e) { /* sem as fotos: elas somem da página */ } }
      const F = window.DocOtimFotos375 || {}; Object.keys(F).forEach((n) => { h = h.split('assets/docs/' + n).join(F[n]); });
      sec.push('<section id="sec-otim"><div class="docOtim"><h2 style="margin:6px 0">📘 Como a otimização do "Ver em 3D" funciona</h2>' + h + '</div></section>');
    }
    if (tem('corte')) { if (!window.MiniTres375) await carregar('js/mini-tres-375.js'); const s = SimuladorCorte3D.instantaneo(); sec.push('<section id="sec-corte"></section>'); js.push('window.SIM375_CFG = ' + JSON.stringify(s.cfg) + ';', 'window.SIM375_GER = ' + JSON.stringify(s.ger) + ';', '(' + MiniTres375.codigo() + ')();', '(' + SimuladorCorte3D.codigo() + ')();'); }
    if (tem('render')) js.push('ComoRenderiza374.abrir({ dentro: document.getElementById("sec-render") });');
    if (tem('corte')) js.push('SimuladorCorte3D.abrir({ dentro: document.getElementById("sec-corte") });');
    const t = tit.length === 1 ? tit[0][1] : 'Como o "Ver em 3D" desenha';
    return '<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + t.replace(/^\S+\s(?=[A-Z])/, '') + '</title><style>' + css.join('\n') + '</style></head><body><header><h1>' + t + '</h1><p>Página exportada do Catalogação de Itens em ' + new Date().toLocaleString('pt-BR') + '. Funciona sozinha, sem internet.</p></header>'
      + (tit.length > 1 ? '<nav>' + tit.map(([k, n]) => '<a href="#sec-' + k + '">' + n + '</a>').join('') + '</nav>' : '') + '<main>' + sec.join('\n') + '</main>\n<script>\n' + js.map(seguro).join('\n') + '\n</script></body></html>';
  }
  function abrir(marcados) {
    const ja = document.getElementById('expl375'); if (ja) ja.remove(); marcados = marcados || ['render', 'otim', 'corte'];
    const bd = document.createElement('div'); bd.id = 'expl375'; bd.className = 'modal-backdrop'; bd.innerHTML = '<div class="modal-sheet" role="dialog" aria-label="Exportar página" style="max-width:520px;text-align:left"><div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;flex:1">📤 Exportar página</h3><button type="button" class="btn secondary sm" data-fechar title="Fechar sem exportar">✕</button></div>'
      + '<p style="margin:8px 0">Escolha o que vai na página. Ela abre com dois cliques, sem o app e sem internet, e os controles continuam funcionando.</p>'
      + ITENS.map(([k, n, d]) => '<label style="display:flex;gap:8px;align-items:flex-start;padding:6px 0"><input type="checkbox" value="' + k + '"' + (marcados.indexOf(k) >= 0 ? ' checked' : '') + ' style="margin-top:3px"><span><b>' + n + '</b><br><span style="opacity:.75;font-size:12.5px">' + d + '</span></span></label>').join('')
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button type="button" class="btn secondary" data-ver title="Abre a página numa aba nova, sem salvar">👁 Ver antes</button><button type="button" class="btn" data-salvar title="Baixa um arquivo .html">💾 Salvar página</button></div></div>';
    document.body.appendChild(bd); try { if (window.Janelas351) Janelas351.porCima(bd); } catch (e) { /* ignora */ }
    const quais = () => [...bd.querySelectorAll('input:checked')].map((i) => i.value), pinta = () => { const n = quais().length; bd.querySelectorAll('[data-ver],[data-salvar]').forEach((b) => { b.disabled = !n; b.style.opacity = n ? '' : '.45'; }); }; pinta(); bd.addEventListener('change', pinta);
    bd.addEventListener('click', async (e) => {
      if (e.target === bd || e.target.closest('[data-fechar]')) { bd.remove(); return; }
      const ver = e.target.closest('[data-ver]'), sal = e.target.closest('[data-salvar]'); if (!ver && !sal) return; const q = quais(); if (!q.length) return;
      const aba = ver ? window.open('', '_blank') : null;
      try {
        const html = await gerar(q), url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
        if (ver) { if (aba) aba.location.href = url; else Utils.toast('O navegador bloqueou a aba nova: use Salvar página.', { type: 'warn' }); setTimeout(() => URL.revokeObjectURL(url), 60000); }
        else { const a = document.createElement('a'); a.href = url; a.download = (q.length === 1 ? { render: 'como-a-renderizacao-funciona', otim: 'como-a-otimizacao-funciona', corte: 'simulador-do-corte' }[q[0]] : 'como-o-ver-em-3d-desenha') + '.html'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000); bd.remove(); Utils.toast('📤 Página salva: ' + a.download + ' (' + Math.round(html.length / 1024) + ' KB)', { type: 'success' }); }
      } catch (er) { if (aba) aba.close(); Utils.toast('Não foi possível gerar a página: ' + er.message, { type: 'error' }); }
    });
  }
  window.ExportarExplicacoes375 = { abrir, gerar };
})();
