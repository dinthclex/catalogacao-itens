/* =====================================================================================================================
 * js/mapa-simples-janela.js — [342ª rodada, 12/11/2026] JANELA "🧊 MAPA SIMPLES" (exportar para o Znuny) — window.MapaSimplesJanela342
 *
 * Pedido: "O projeto 'catalogacao-itens' deve servir para fazer o mapa que será usado nesse sistema de chamados." (…) "Faça duas
 * versões: uma com otimizações o suficiente para poder navegar no mapa ficando detalhado só o que está a alguns metros (20m) da câmera;
 * outra versão com extremo lowpoly."
 *
 * Causa: o gerador do mapa simples (extensoes/extensao-znuny/js/mapa-simples-exportar.js, window.MapaSimples342) não tinha entrada no app.
 *
 * O que faz: botão 🧊 na janela 🧰 Ferramentas do mapa 2D [343ª: antes na janela Camadas] (ou MapaSimplesJanela342.abrir()) que abre uma janela com
 *   • o quadro "quanto ficou": peças do mapa aberto × caixas e triângulos de cada versão (navegável perto/longe e lowpoly extremo),
 *     por prédio (aba de camadas), e os dispositivos achados (PCs, impressoras, projetores, racks, switches…) com e sem IP;
 *   • ⬇️ baixar cada versão em .json (é o arquivo que a extensão do Znuny importa em Mapa › Importar mapa…);
 *   • 👁️ ver cada versão no visualizador leve (extensoes/extensao-znuny/visualizador.html), numa janela à parte, sem gravar nada.
 * Não altera o mapa. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = () => window.MapView, MS = () => window.MapaSimples342;
  const toast = (t, ty, d) => { try { Utils.toast(t, { type: ty || 'ok', duration: d || 3500 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fm = (n) => Math.round(n).toLocaleString('pt-BR');
  let jan = null, raio = 20, itens = [], visor = null, pendente = null;

  function css() {
    if (document.getElementById('msj342-css')) return;
    const s = document.createElement('style'); s.id = 'msj342-css';
    s.textContent = '.msj342{position:fixed;left:50%;top:9%;transform:translateX(-50%);z-index:10050;width:min(760px,94vw);max-height:84vh;display:flex;flex-direction:column;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.5);font-size:13px}'
      + '.msj342 .mCab{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move}.msj342 .mSub{font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.msj342 .mCorpo{padding:10px 12px;overflow:auto}.msj342 p{margin:4px 0 8px}.msj342 table{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0 10px}.msj342 th,.msj342 td{border-bottom:1px solid var(--border,#3a4250);padding:3px 6px;text-align:right;font-variant-numeric:tabular-nums}.msj342 th:first-child,.msj342 td:first-child{text-align:left}.msj342 tr.mTot td{font-weight:700}'
      + '.msj342 .mLinha{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}.msj342 .mDica{font-size:12px;color:var(--text-dim,#9aa4b2)}.msj342 input[type=number]{width:64px}'
      + '.msj342 .mRod{display:flex;gap:8px;flex-wrap:wrap;padding:8px 12px;border-top:1px solid var(--border,#3a4250)}';
    document.head.appendChild(s);
  }
  function gerar(modo) { const m = MV() && MV()._map; if (!m || !MS()) return null; return MS().gerar(m, { modo: modo, raioDetalhe: raio, itens: itens }); }
  function quadro() {
    const corpo = jan && jan.querySelector('.mCorpo'); if (!corpo) return;
    const m = MV() && MV()._map;
    if (!m) { corpo.innerHTML = '<p>Abra um mapa na Planta baixa para gerar o mapa simples.</p>'; return; }
    if (!MS()) { corpo.innerHTML = '<p>O gerador (extensoes/extensao-znuny/js/mapa-simples-exportar.js) não foi carregado.</p>'; return; }
    let nav, ext; try { nav = gerar('navegavel'); ext = gerar('extremo'); } catch (e) { corpo.innerHTML = '<p>Não deu para gerar o mapa simples: ' + esc(e.message) + '</p>'; return; }
    const pe = {}; ext.estatisticas.porPredio.forEach((p) => { pe[p.nome] = p; });
    const linhas = nav.estatisticas.porPredio.map((p) => '<tr><td>' + esc(p.nome) + '</td><td>' + fm(p.pecasDoMapa) + '</td><td>' + fm(p.caixasPerto) + '</td><td>' + fm(p.caixasLonge) + '</td><td>' + fm((pe[p.nome] || {}).caixasLonge || 0) + '</td><td>' + fm(((pe[p.nome] || {}).caixasLonge || 0) * 12) + '</td></tr>').join('');
    const E = nav.estatisticas, X = ext.estatisticas, porTipo = {}; let comIp = 0;
    nav.dispositivos.forEach((d) => { porTipo[d.tipo] = (porTipo[d.tipo] || 0) + 1; if (d.rede && d.rede.ip) comIp++; });
    const tipos = Object.keys(porTipo).sort().map((t) => porTipo[t] + ' ' + t).join(', ');
    corpo.innerHTML = '<p>O mapa simples troca cada peça por <b>caixas</b> (12 triângulos), agrupadas por prédio (aba de camadas). É o que o visualizador leve e a extensão do Znuny desenham.</p>'
      + '<div class="mLinha"><label>Detalhe até <input type="number" min="5" max="60" step="5" value="' + raio + '" data-raio> m da câmera (versão navegável)</label><span class="mDica">além disso cada prédio usa o nível “longe”</span></div>'
      + '<table><tr><th>Prédio (aba)</th><th>Peças no mapa</th><th>Navegável: perto</th><th>Navegável: longe</th><th>Extremo: caixas</th><th>Extremo: triângulos</th></tr>' + linhas
      + '<tr class="mTot"><td>Total</td><td>' + fm(E.pecasDoMapa) + '</td><td>' + fm(E.caixasPerto) + '</td><td>' + fm(E.caixasLonge) + '</td><td>' + fm(X.caixasLonge) + '</td><td>' + fm(X.triangulosLonge) + '</td></tr></table>'
      + (function () { const zn = E.zFighting, zx = X.zFighting; if (!zn) return ''; return '<p title="[350ª] Duas caixas com faces do mesmo sentido no mesmo plano piscam no visualizador (z-fighting). Ao gerar, a face da caixa menor recua 2 mm para dentro dela; restantes = conferência depois da correção."><b>Z-fighting (teste na geração):</b> navegável ' + fm(zn.achados) + ' pares achados, ' + fm(zn.corrigidos) + ' corrigidos, ' + fm(zn.restantes) + ' restantes' + (zx ? ' · extremo ' + fm(zx.achados) + ' / ' + fm(zx.corrigidos) + ' / ' + fm(zx.restantes) : '') + '.</p>'; })()
      + '<p><b>Dispositivos no mapa:</b> ' + (nav.dispositivos.length ? nav.dispositivos.length + ' (' + esc(tipos) + '), ' + comIp + ' com IP — vão no arquivo com nome, prédio, andar, IP, máscara, gateway, MAC e patrimônio.' : 'nenhum PC, impressora, projetor, rack ou switch neste mapa; dá para cadastrá-los depois, direto na extensão.') + '</p>'
      + '<p class="mDica">Saem do mapa simples: emendas de calha, pingadeiras, medidas, luminárias, tomadas, interruptores, eletrodutos e peças com menos de 6 cm. Telhado, abóbadas e cúpulas viram lajes; escadas e rampas, uma laje inclinada. O mapa aberto não é alterado.</p>';
    const r = corpo.querySelector('[data-raio]'); r.addEventListener('change', () => { raio = Math.max(5, Math.min(60, Number(r.value) || 20)); quadro(); });
  }
  /* [343ª] "os botões de 'Baixar navegável' e 'Baixar lowpoly extremo' devem fornecer os .js também para colocar na pasta 'extensao-znuny\mapas', não
   * somente o .json": cada botão baixa DOIS arquivos — o .json (para Mapa › Importar mapa…) e o if-navegavel.js / if-extremo.js (para copiar por
   * cima do que está em extensoes\extensao-znuny\mapas; aí o mapa já vem embutido na extensão e na versão do servidor) */
  function salvarArquivo(nome, texto, tipo) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2500);
  }
  function baixar(modo) {
    const ms = gerar(modo); if (!ms) { toast('Abra um mapa na Planta baixa antes.', 'warn'); return; }
    const nome = String(ms.nome || 'mapa').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'mapa';
    const arqJson = nome + '-simples-' + modo + '.json', js = MS().comoJs(ms);
    salvarArquivo(arqJson, JSON.stringify(ms), 'application/json');
    setTimeout(() => salvarArquivo(js.nome, js.texto, 'text/javascript'), 600);   /* o 2º um instante depois: o navegador pode pedir para liberar vários downloads */
    toast('🧊 Baixados ' + arqJson + ' e ' + js.nome + ' (' + fm(ms.estatisticas.caixasLonge + ms.estatisticas.caixasPerto) + ' caixas em ' + ms.predios.length + ' prédio(s)). O .js vai na pasta extensoes\extensao-znuny\\mapas (no lugar do que está lá); o .json entra por Mapa › Importar mapa…', 'ok', 9000);
    return { json: arqJson, js: js.nome };
  }
  function ver(modo) {
    const ms = gerar(modo); if (!ms) { toast('Abra um mapa na Planta baixa antes.', 'warn'); return; }
    pendente = ms;
    if (visor && !visor.closed) { try { visor.postMessage({ cz342: 'mapa', mapa: ms }, '*'); visor.focus(); pendente = null; return; } catch (e) { /* abre de novo */ } }
    visor = window.open('extensoes/extensao-znuny/visualizador.html#app', 'mapaSimples342', 'width=1180,height=760');
    if (!visor) { pendente = null; toast('O navegador bloqueou a janela do visualizador. Libere as janelas deste endereço ou baixe o .json e abra extensoes/extensao-znuny/visualizador.html.', 'warn', 8000); }
  }
  window.addEventListener('message', (ev) => { /* o visualizador avisa quando terminou de abrir; aí recebe o mapa */
    if (!visor || ev.source !== visor || !ev.data || ev.data.cz342 !== 'pronto' || !pendente) return;
    try { visor.postMessage({ cz342: 'mapa', mapa: pendente }, '*'); } catch (e) { /* janela fechada */ } pendente = null;
  });

  function abrir() {
    if (jan && jan.isConnected) { jan.remove(); jan = null; return; }
    css();
    jan = document.createElement('div'); jan.className = 'msj342'; jan.setAttribute('role', 'dialog');
    jan.innerHTML = '<div class="mCab"><b>🧊 Mapa simples</b><span class="mSub">para o visualizador leve e a extensão do Znuny</span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="mCorpo"></div>'
      + '<div class="mRod"><button type="button" class="btn sm" data-a="baixar-navegavel" title="Versão navegável (níveis de detalhe 0 a 5 no visualizador): baixa o .json e o if-navegavel.js da pasta extensoes\extensao-znuny\\mapas">⬇️ Baixar navegável</button><button type="button" class="btn sm" data-a="baixar-extremo" title="Versão lowpoly extremo (só paredes de fora, lajes e telhado): baixa o .json e o if-extremo.js da pasta extensoes\extensao-znuny\\mapas">⬇️ Baixar lowpoly extremo</button><span style="flex:1"></span>'
      + '<button type="button" class="btn sm" data-a="baixar-completo" title="[346ª] Versão completa: todos os objetos do mapa (luminárias, tomadas, detalhes até 2 cm), tudo no nível de perto — mais pesada. Baixa o .json e o if-completo.js da pasta extensoes\\extensao-znuny\\mapas (a extensão só lê este arquivo quando o botão Completo é clicado)">⬇️ Baixar completo</button>'
      + '<button type="button" class="btn secondary sm" data-a="ver-navegavel">👁️ Ver navegável</button><button type="button" class="btn secondary sm" data-a="ver-extremo">👁️ Ver extremo</button><button type="button" class="btn secondary sm" data-a="ver-completo">👁️ Ver completo</button></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'mousedown', 'click', 'wheel', 'keydown', 'keyup'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.mCab'), {}); } catch (e) { /* ignora */ }
    jan.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'fechar') { jan.remove(); jan = null; } else if (a.indexOf('baixar-') === 0) (window.MapaSimplesJanela342 && MapaSimplesJanela342.baixar || baixar)(a.slice(7));   /* [350ª] a janela de escolha (.json ou .js) — antes o clique chamava a função interna e baixava os dois direto */ else if (a.indexOf('ver-') === 0) ver(a.slice(4));
    });
    quadro();
    /* patrimônios dos itens ligados aos objetos (para o campo "patrimônio" dos dispositivos) */
    try { if (window.DB && DB.getAllItems) DB.getAllItems().then((l) => { itens = Array.isArray(l) ? l : []; if (jan) quadro(); }).catch(() => { /* segue sem os patrimônios */ }); } catch (e) { /* idem */ }
  }

  /* botão 🧊 na janela 🧰 Ferramentas (ao lado do 🏢) */
  setInterval(() => {
    /* [343ª] "No mapa 2D, na janela 'Camadas', os botões 'Editor de prédios' e 'Mapa simples' devem ir para a janela 'Ferramentas'." */
    const cont = MV() && MV()._container, tb = cont && cont.querySelector('#map-toolsidebar .map2d-toolsidebar-grid'); if (!tb || tb.querySelector('[data-act="mapasimples342"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn map2d-ptool-btn'; b.dataset.act = 'mapasimples342'; b.innerHTML = '🧊<span>Mapa simples</span>';
    b.title = '🧊 Mapa simples: gera a versão leve do mapa (só caixas) para o visualizador leve e a extensão do Znuny — navegável (detalhe perto da câmera) ou lowpoly extremo; mostra quantas caixas e triângulos ficaram por prédio';
    b.addEventListener('click', (e) => { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); abrir(); }, true);
    tb.appendChild(b);
  }, 800);

  window.MapaSimplesJanela342 = { abrir, baixar, ver, _gerar: gerar, _raio: (r) => { if (r) raio = r; return raio; } };
})();
