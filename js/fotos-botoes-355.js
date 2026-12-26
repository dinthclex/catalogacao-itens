/* js/fotos-botoes-355.js — [355ª] "Mapa" › "Fotos": os botões de cada fileira (Adicionar, Apagar, Reposicionar, Ocultar, Editar) numa linha só
 * (window.FotosBotoes355).
 *
 * Pedido (verbatim): "Organize os botões ('Adicionar', 'Apagar', 'Reposicionar', 'Ocultar' e 'Editar') de tal modo que fiquem todos numa mesma
 * linha. Se faltar espaço, por exemplo, devem virar só o ícone (ficando o texto ocultado). Isso deve ser uma opção nas 'configurações 2D'. A
 * outra opção para quando não caber tudo na tela (num celular, por exemplo), é usar a mesma sistemática que o app já usa ao deixar um
 * transparente esbranquiçado no lado em que tem 'mais coisas naquele sentido'."
 *
 * Causa: as fileiras (Medidas, Traço guia, Orbs, Texto) eram uma grade de 3 colunas; com o "✏️ Editar" (354ª) passaram de 3 para 4–5 botões e
 * quebravam em duas linhas.
 * O que faz: todas as fileiras de #ambphotos-controls-wrap viram UMA linha. Configurações 2D › "📷 Botões das fotos":
 *   • "Só o ícone quando faltar espaço" (padrão): se a linha não cabe, o texto dos botões some e fica o ícone (o texto continua na dica, ao
 *     passar o mouse); voltou a caber → o texto volta.
 *   • "Rolar para o lado": a linha rola na horizontal, com o degradê esbranquiçado do lado em que há mais botões (js/bordas-rolagem.js).
 * [357ª] o botão 👁️ Ocultar / 🙈 Exibir fica sempre por último (o mais à direita) em cada fileira.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => ((window.MapConfig && MapConfig._cache) || {});
  /* [356ª] "os botões devem ficar só os ícones gradativamente se não cabem na tela. Isso deve ser opcional nas 'configurações 2D'. Deixar tudo de
     uma vez ou ir ocultando o texto para ir cabendo na tela na mesma linha." — modo novo "gradual" (padrão): tira o texto de um botão por vez
     (o de texto mais comprido primeiro) até a linha caber; "icones" = todos de uma vez; "rolar" = como antes. */
  const modo = () => { const v = cfg().fotosBotoes355; return v === 'rolar' || v === 'icones' ? v : 'gradual'; };
  const css = document.createElement('style'); css.id = 'fotos-botoes-355';
  css.textContent = [
    '#ambphotos-controls-wrap .camera-controls:not(.hidden) { display: flex !important; flex-wrap: nowrap !important; gap: 6px; }',
    '#ambphotos-controls-wrap .camera-controls > button { flex: 1 1 0; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#ambphotos-controls-wrap .camera-controls.fb355-icones > button { flex: 1 1 0; }',
    '#ambphotos-controls-wrap .camera-controls.fb355-icones .fb355-txt { display: none; }',
    '#ambphotos-controls-wrap .camera-controls.fb356-grad > button { flex: 1 1 auto; }',
    '#ambphotos-controls-wrap .camera-controls.fb356-medir > button { flex: 0 0 auto !important; overflow: visible; }',
    '#ambphotos-controls-wrap .camera-controls > button.fb356-sem .fb355-txt { display: none; }',
    '#ambphotos-controls-wrap .camera-controls.fb355-rolar { overflow-x: auto; scrollbar-width: none; }',
    '#ambphotos-controls-wrap .camera-controls.fb355-rolar::-webkit-scrollbar { display: none; }',
    '#ambphotos-controls-wrap .camera-controls.fb355-rolar > button { flex: 0 0 auto; overflow: visible; }',
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);
  /* separa o ícone do texto: "📏 Adicionar medida" → 📏 + <span class="fb355-txt"> Adicionar medida</span> */
  function separar(b) {
    if (b.dataset.fb355) return; const t = b.textContent || ''; const m = /^(\s*\S+)(\s+[\s\S]*)$/.exec(t); if (!m || b.children.length) { b.dataset.fb355 = '1'; return; }
    b.dataset.fb355 = '1'; if (!b.title) b.title = t.trim();
    b.textContent = ''; b.appendChild(document.createTextNode(m[1])); const s = document.createElement('span'); s.className = 'fb355-txt'; s.textContent = m[2]; b.appendChild(s);
  }
  /* [366ª] classList.remove() de uma classe que nem está lá ainda conta como mudança no DOM (o navegador recalcula o estilo da fileira):
     era o que fazia a linha "atualizar a todo momento" — só mexe se a classe estiver/faltar de fato */
  const rmC = (el, ...cs) => cs.forEach((c) => { if (el.classList.contains(c)) el.classList.remove(c); });
  const tgC = (el, c, on) => { if (el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); };
  function ajustar() {
    const ov = window.AmbientePhotos && AmbientePhotos._overlayEl; if (!ov || !ov.isConnected) return;
    const md = modo();
    ov.querySelectorAll('#ambphotos-controls-wrap .camera-controls').forEach((row) => {
      /* [357ª] "Os botões de 'Ocultar'/'Exibir' devem ser o que fica mais a direita." — o botão do olho (data-olho, js/ambientephotos-extras.js)
         vai para o fim da fileira, depois do "✏️ Editar" e dos outros */
      /* [366ª] "os botões 'Ocultar' e 'Baixar todas (.zip)' ficam 'brigando' (trocando de posição entre eles rapidamente)" — este laço punha o
         👁 por último e o de js/cabecalho-363.js punha o "⬇️ Baixar todas" por último: um desfazia o outro a cada ~0,4 s (a fileira era
         remontada sem parar, piscava ao passar o mouse e os botões trocavam de lugar). Ordem única agora: …, 👁 Ocultar, ⬇️ Baixar todas. */
      { const olho = row.querySelector(':scope > button[data-olho]'); if (olho) { const bs0 = [...row.querySelectorAll(':scope > button')].filter((b) => b.id !== 'ambphotos-download-all'), dl = row.querySelector(':scope > #ambphotos-download-all');
        if (bs0[bs0.length - 1] !== olho) { if (dl) row.insertBefore(olho, dl); else row.appendChild(olho); row._sig356 = null; }
        if (dl && row.lastElementChild !== dl) { row.appendChild(dl); row._sig356 = null; } } }
      row.querySelectorAll(':scope > button').forEach((b) => { if (!b.dataset.fb355) { const ob = b._fb355obs || (b._fb355obs = new MutationObserver(() => { if (!b.querySelector('.fb355-txt')) { delete b.dataset.fb355; } })); ob.observe(b, { childList: true, characterData: true, subtree: true }); } separar(b); });
      tgC(row, 'fb355-rolar', md === 'rolar'); if (md === 'rolar') { if (!row.hasAttribute('data-bordas-rolagem')) row.setAttribute('data-bordas-rolagem', ''); rmC(row, 'fb355-icones', 'fb356-grad'); row.querySelectorAll('.fb356-sem').forEach((b) => b.classList.remove('fb356-sem')); return; }
      if (row.hasAttribute('data-bordas-rolagem')) row.removeAttribute('data-bordas-rolagem');
      if (row.classList.contains('hidden') || !row.clientWidth) return;
      if (md === 'gradual') {
        rmC(row, 'fb355-icones'); tgC(row, 'fb356-grad', true);
        const bs = [...row.querySelectorAll(':scope > button')], sig = row.clientWidth + '|' + bs.map((b) => b.textContent).join('|'); if (row._sig356 === sig) return; row._sig356 = sig;
        row.classList.add('fb356-medir'); bs.forEach((b) => b.classList.remove('fb356-sem'));
        const cabe = () => row.scrollWidth <= row.clientWidth + 1, tam = (b) => { const t = b.querySelector('.fb355-txt'); return t ? t.offsetWidth : 0; };
        bs.slice().sort((a, b) => tam(b) - tam(a)).forEach((b) => { if (!cabe() && b.querySelector('.fb355-txt')) b.classList.add('fb356-sem'); });
        row.classList.remove('fb356-medir'); return;
      }
      rmC(row, 'fb356-grad'); row.querySelectorAll('.fb356-sem').forEach((b) => b.classList.remove('fb356-sem'));
      /* mede com texto; se não cabe, só ícone */
      const tinhaIc = row.classList.contains('fb355-icones'); if (row._sig366 === row.clientWidth + '|' + tinhaIc) return; rmC(row, 'fb355-icones');
      const precisa = [...row.querySelectorAll(':scope > button')].some((b) => b.scrollWidth > b.clientWidth + 1);
      row.classList.toggle('fb355-icones', precisa); row._sig366 = row.clientWidth + '|' + precisa;
    });
  }
  /* Configurações 2D › "📷 Botões das fotos" (logo depois de "🧱 Piso no 2D") */
  function opcao2D() {
    const ref = document.getElementById('mc-pisocor354') || document.getElementById('mc-colar-modo354'); if (!ref) return; const lb = ref.closest('label'); if (!lb || !lb.parentNode || lb.parentNode.querySelector('#mc-fotosbot355')) return;
    const v = modo(), d = document.createElement('label'); d.className = 'radio-opt';
    d.innerHTML = '<span style="flex:1"><span class="t">📷 Botões das fotos (Mapa › Fotos)</span><br><span class="d">Os botões de cada fileira (Adicionar, Apagar, Reposicionar, Ocultar, Editar) ficam numa linha só. Quando não couberem:</span><select id="mc-fotosbot355" style="margin-top:4px;max-width:100%"><option value="gradual"' + (v === 'gradual' ? ' selected' : '') + '>Ir tirando o texto aos poucos, um botão por vez, até caber — padrão</option><option value="icones"' + (v === 'icones' ? ' selected' : '') + '>Só o ícone em todos de uma vez</option><option value="rolar"' + (v === 'rolar' ? ' selected' : '') + '>Rolar para o lado (degradê do lado em que há mais botões)</option></select></span>';
    lb.after(d); d.querySelector('select').addEventListener('change', async (e) => { await MapConfig.set({ fotosBotoes355: e.target.value }); ajustar(); });
  }
  window.addEventListener('resize', () => { try { ajustar(); } catch (e) { /* ignora */ } });
  setInterval(() => { try { ajustar(); opcao2D(); } catch (e) { /* ignora */ } }, 500);
  window.FotosBotoes355 = { ajustar, modo };
})();
