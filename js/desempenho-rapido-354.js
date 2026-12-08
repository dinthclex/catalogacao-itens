/* js/desempenho-rapido-354.js — [354ª] lote D: janela "⚡ Desempenho" de acesso rápido no "Ver em 3D" (window.DesempenhoRapido354).
 *
 * Pedido (verbatim): "Deve ter um botão de fácil acesso pela tela do 'Ver em 3D' para o acesso a uma janela com as configurações de desempenho.
 * Faça um menu simplificado com as opções de desempenho que são aplicadas, com as opções que tem nas 'configurações 3D', dividido em seções
 * recolhíveis e no topo botões prontos com configurações predefinidas (os cards de desempenho na seção '🧩 Customizado'). Sendo possível
 * configurá-los. Deve ser bem simples de um jeito que seja possível rapidamente retomar ou mudar configurações de desempenho."
 *
 * Como funciona: botão "⚡ Desempenho" na barra de cima do 3D. A janela mostra no topo os MESMOS cartões do "🧩 Customizado" (clicar aplica;
 * "⚙️ Editar os cartões" abre as Configurações 3D na seção deles) e, abaixo, seções recolhíveis com as opções que mais pesam: distância e corte,
 * imagem, objetos, scripts, limites por quadro e Modo leve. Cada mudança grava nas Configurações 3D (MapConfig) — o 3D aplica na hora pelo
 * mesmo caminho de sempre (MapConfig.onChange) e os campos das Configurações 3D mostram o mesmo valor. O rodapé mostra fps, chamadas e
 * triângulos ao vivo. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MC = () => window.MapConfig, V3 = () => window.View3D;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, o) => { try { if (window.Utils && Utils.toast) Utils.toast(m, o); } catch (e) { /* ignora */ } };
  let jan = null;
  const SEC = [
    ['📏 Distância e corte', [['renderDistance', 'n', 'Distância de renderização (m)', 3, 2000, 1], ['cameraZFar', 'n0', 'Plano de corte — Fim/far (m, vazio = automático)', 1, 5000, 1], ['neblina3DAtiva', 'c', 'Neblina no limite'], ['distanciaManda299', 'c', 'A distância de renderização manda (tudo dentro dela é desenhado; os limites por quadro ficam suspensos)']]],
    ['🖼️ Imagem', [['pixelRatio350', 's', 'Pixel ratio', [['', 'automático'], ['0.5', '0,5 (mais fps)'], ['0.75', '0,75'], ['1', '1 (nítido)']]], ['sombras3D', 's', 'Sombras', [['desligadas', 'desligadas'], ['media', 'média'], ['alta', 'alta']]], ['antialiasing3D', 'c', 'Antisserrilhado'], ['semTexturas3D', 'c', 'Sem texturas nos objetos'], ['materiaisSimples353', 'c', 'Materiais simples (Lambert, mais leve sem placa de vídeo)']]],
    ['📦 Objetos', [['objetoRenderModo', 's', 'Corte dos objetos', [['chunk', 'por setores (chunks)'], ['objeto', 'objeto a objeto']]], ['prototipos353', 'c', 'Geometria compartilhada entre objetos iguais (protótipos)'], ['descarregarLonge', 'c', 'Descarregar o que fica longe']]],
    ['🎬 Scripts', [['scriptsModo353', 's', 'Scripts do cenário', [['setor', 'do setor carregado'], ['perto', 'só perto da câmera'], ['desligados', 'desligados']]], ['scriptsRaio353', 'n', 'Raio dos scripts "só perto" (m)', 1, 200, 1]]],
    ['⛔ Limites por quadro', [['objetoLimitePorFrameAtivo', 'c', 'Limitar objetos desenhados por quadro'], ['objetoLimitePorFrame', 'n', 'Limite de objetos', 10, 100000, 10], ['limiteChamadasAtivo', 'c', 'Limitar chamadas de desenho por quadro'], ['limiteChamadas', 'n', 'Limite de chamadas', 10, 100000, 10]]],
  ];
  function campo(c, [k, tipo, rot, a, b, st]) {
    const v = c[k];
    if (tipo === 'c') return '<label style="display:flex;gap:6px;align-items:flex-start"><input type="checkbox" data-k="' + k + '"' + (k === 'distanciaManda299' || k === 'antialiasing3D' || k === 'neblina3DAtiva' || k === 'prototipos353' ? (v !== false ? ' checked' : '') : (v === true ? ' checked' : '')) + '> <span>' + esc(rot) + '</span></label>';
    if (tipo === 's') return '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between"><span>' + esc(rot) + '</span><select data-k="' + k + '">' + a.map(([x, t]) => '<option value="' + x + '"' + (String(v == null ? '' : v) === x ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
    return '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between"><span>' + esc(rot) + '</span><input type="number" data-k="' + k + '" data-t="' + tipo + '" min="' + a + '" max="' + b + '" step="' + st + '" value="' + (v == null || v === '' ? '' : v) + '" style="width:84px"></label>';
  }
  async function abrir() {
    const M = MC(); if (!M) return; const c = await M.get(); if (jan) jan.remove();
    jan = document.createElement('div'); jan.className = 'desemp354';
    jan.style.cssText = 'position:fixed;right:16px;top:70px;z-index:10095;width:min(380px,calc(100vw - 32px));max-height:calc(100vh - 90px);overflow:auto;background:var(--surface,#151a22);color:var(--text,#e5e7eb);border:1px solid var(--border,#334155);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
    const cartoes = (c.presets3D || []).map((x, i) => '<button type="button" class="btn sm secondary" data-cartao="' + i + '" title="' + esc(x.descricao || x.nome || '') + '">' + esc(x.nome || ('Cartão ' + (i + 1))) + '</button>').join('');
    jan.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#334155);cursor:move;position:sticky;top:0;background:inherit;z-index:1"><b style="flex:1">⚡ Desempenho</b><button type="button" data-x style="background:#dc2626;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div style="padding:8px 10px;display:flex;flex-direction:column;gap:8px">'
      + '<div><div style="font-size:11.5px;opacity:.8;margin-bottom:4px">Prontas (os cartões do 🧩 Customizado):</div><div style="display:flex;flex-wrap:wrap;gap:4px">' + (cartoes || '<i style="opacity:.7">nenhum cartão</i>') + '</div><button type="button" class="btn sm secondary" data-editar style="margin-top:6px">⚙️ Editar os cartões (Configurações 3D)</button></div>'
      + '<details' + (window.Leve353 ? ' open' : '') + '><summary><b>⚡ Modo leve</b> <span data-leveest style="font-size:12px;opacity:.8">' + ((c.leve353 || {}).ativo ? '— ligado' : '— desligado') + '</span></summary><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" data-leve="ligar">⚡ Ligar</button><button type="button" class="btn sm secondary" data-leve="parar">⏹ Desligar</button><button type="button" class="btn sm secondary" data-leve="voltar">↩️ Voltar ao que era</button><button type="button" class="btn sm secondary" data-leve="medir">🎥 Medir</button></div></details>'
      + SEC.map(([t, cs]) => '<details><summary><b>' + t + '</b></summary><div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">' + cs.map((x) => campo(c, x)).join('') + '</div></details>').join('')
      + '<div data-info style="font-size:11.5px;opacity:.85;border-top:1px solid var(--border,#334155);padding-top:6px"></div></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'keydown', 'wheel', 'click', 'dblclick'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    if (window.JanelaArrastavel) try { JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
    jan.querySelector('[data-x]').onclick = () => { jan.remove(); jan = null; };
    jan.addEventListener('change', async (e) => {
      const el = e.target, k = el.dataset.k; if (!k) return; let v;
      if (el.type === 'checkbox') v = el.checked; else if (el.type === 'number') { const n = parseFloat(String(el.value).replace(',', '.')); v = Number.isFinite(n) ? n : (el.dataset.t === 'n0' ? null : undefined); if (v === undefined) return; }
      else v = el.value === '' ? null : (k === 'pixelRatio350' ? parseFloat(el.value) : el.value);
      const patch = { [k]: v };
      if ((k === 'objetoLimitePorFrameAtivo' || k === 'limiteChamadasAtivo') && v === true) { patch.distanciaManda299 = false; const cb = jan.querySelector('[data-k="distanciaManda299"]'); if (cb) cb.checked = false; toast('Os limites por quadro passam a valer: "A distância de renderização manda" foi desligada.', { duration: 5000 }); }
      await MC().set(patch);
      if (k === 'objetoRenderModo' || k === 'prototipos353' || k === 'materiaisSimples353' || k === 'semTexturas3D') { try { const V = V3(); if (V && V._rebuildScene) V._rebuildScene(); } catch (er) { /* ignora */ } }
    });
    jan.addEventListener('click', async (e) => {
      const ca = e.target.closest('[data-cartao]'); if (ca) { const x = ((await MC().get()).presets3D || [])[+ca.dataset.cartao]; if (x) { await MC().aplicarPreset3D(x.valores || {}); toast('Cartão aplicado: ' + x.nome, { duration: 2200 }); abrir(); } return; }
      if (e.target.closest('[data-editar]')) { try { const V = V3(); await MC().open(V && V._map, { context: '3d' }); setTimeout(() => { const s = document.querySelector('#mc-presets3d, [data-secao="customizado"], .mc-presets'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'center' }); }, 700); } catch (er) { /* ignora */ } return; }
      const lv = e.target.closest('[data-leve]'); if (!lv || !window.Leve353) return; const L = window.Leve353, V = V3(), refazer = () => { try { if (V && V._rebuildScene) V._rebuildScene(); } catch (er) { /* ignora */ } };
      if (lv.dataset.leve === 'ligar') { await L.aplicar({ manual: true }); refazer(); }
      else if (lv.dataset.leve === 'parar') await L.desligar();
      else if (lv.dataset.leve === 'voltar') { await L.desfazer(); refazer(); }
      else { const r = await L.medir(8000); if (r) toast('🎥 ' + r.fps + ' fps · ' + r.chamadas + ' chamadas · ' + Number(r.triangulos).toLocaleString('pt-BR') + ' triângulos', { duration: 6000 }); return; }
      abrir();
    });
    const iv = setInterval(() => {
      if (!jan || !jan.isConnected) { clearInterval(iv); return; } const V = V3(), E = V && V._engine, ri = E && E.renderer && E.renderer.info, el = jan.querySelector('[data-info]'); if (!el) return;
      const fps = V && (V._fpsAtual || V._fps || (E && E._fps)); el.textContent = (ri ? 'Agora: ' + ri.render.calls + ' chamadas · ' + Number(ri.render.triangles).toLocaleString('pt-BR') + ' triângulos' : 'Abra o Ver em 3D para ver os números.') + (fps ? ' · ' + Math.round(fps) + ' fps' : '');
    }, 700);
  }
  function botao() {
    const V = V3(), c = V && V._container; if (!c || !c.isConnected) return; const bar = c.querySelector('.camera-topbar'); if (!bar || bar.querySelector('#v3d-desemp354')) return;
    const b = document.createElement('button'); b.className = 'icon-btn'; b.id = 'v3d-desemp354'; b.type = 'button'; b.textContent = '⚡ Desempenho'; b.title = 'Configurações de desempenho rápidas: cartões prontos, distância, imagem, objetos, scripts, limites e Modo leve';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (jan && jan.isConnected) { jan.remove(); jan = null; } else abrir(); });
    const ref = bar.querySelector('#v3d-search'); if (ref && ref.nextSibling) bar.insertBefore(b, ref.nextSibling); else bar.appendChild(b);
  }
  /* [354ª] Configurações (2D e 3D) › 🧍 Colisão: "Empilhar objetos sozinho" (ver Mapping._empilhar354) */
  function opcaoEmpilhar() {
    const ref = document.getElementById('mc-ocultos-col'); if (!ref) return; const lb = ref.closest('label') || ref; if (!lb.parentNode || lb.parentNode.querySelector('#mc-empilhar354')) return;
    const v = ((MC() && MC()._cache) || {}).empilhamentoAuto354 || 'ligado';
    const d = document.createElement('label'); d.className = 'field'; d.style.marginTop = '6px';
    d.title = 'Quando um objeto é posto em cima de outro (ou de um piso), o app pode subir a altura dele sozinho para ficar apoiado. "Ao colocar": só ao pôr um objeto novo — mover e abrir o mapa nunca mudam a altura. "Desligado": a altura é só a do campo Y.';
    d.innerHTML = '<span class="lbl">Empilhar objetos sozinho (subir para ficar em cima de outro)</span><select id="mc-empilhar354"><option value="ligado"' + (v === 'ligado' ? ' selected' : '') + '>Ligado — ao colocar, ao mover e ao abrir o mapa (padrão, como antes)</option><option value="aoColocar"' + (v === 'aoColocar' ? ' selected' : '') + '>Só ao colocar um objeto novo</option><option value="desligado"' + (v === 'desligado' ? ' selected' : '') + '>Desligado — nunca muda a altura sozinho</option></select>'
      + '<span style="display:block;font-size:11.5px;opacity:.75;margin-top:2px">No 3D, a "puxada" para cima de quem fica dentro da laje é outra opção: Configurações 2D › 🗺️ Mapa 2D › "Apoio na laje".</span>';
    lb.after(d); d.querySelector('select').addEventListener('change', async (e) => { await MC().set({ empilhamentoAuto354: e.target.value }); toast('Empilhar objetos sozinho: ' + e.target.selectedOptions[0].text, { duration: 3000 }); });
  }
  /* [354ª] Configurações 3D › Desempenho 3D › "Texturas dos objetos": com "Ligadas", a lista dos tipos que ficam com textura (vazia = todos) */
  function opcaoTexturas() {
    const ref = document.getElementById('mc-sem-texturas'); if (!ref) return; const lb = ref.closest('label') || ref; if (!lb.parentNode || lb.parentNode.querySelector('#mc-tex-tipos354')) return;
    const L = ((MC() && MC()._cache) || {}).texturasTipos354 || [];
    const d = document.createElement('label'); d.className = 'field'; d.style.marginTop = '4px';
    d.title = 'Só vale com "Texturas dos objetos: Ligadas". Escreva os tipos separados por vírgula (ex.: piso, armario, mesa). Vazio = todos os tipos com textura. Os de fora da lista ficam com a cor média da textura (mais leve).';
    d.innerHTML = '<span class="lbl">Tipos com textura (vazio = todos)</span><input type="text" id="mc-tex-tipos354" list="mc-tex-tipos354-l" placeholder="todos" value="' + esc(L.join(', ')) + '"><datalist id="mc-tex-tipos354-l"></datalist>';
    lb.after(d);
    try { const dl = d.querySelector('datalist'), S = new Set(); const V = V3(), M = (V && V._map) || (window.MapView && MapView._map); ((M && M.objects) || []).forEach((o) => o && o.tipo && S.add(o.tipo)); dl.innerHTML = [...S].sort().slice(0, 300).map((t) => '<option value="' + esc(t) + '">').join(''); } catch (e) { /* ignora */ }
    const inp = d.querySelector('input'), sinc = () => { const sem = ref.value === 'sem'; d.classList.toggle('mc-desabilitado', sem); inp.disabled = sem; };
    sinc(); ref.addEventListener('change', sinc);
    inp.addEventListener('change', async () => { const arr = inp.value.split(/[,;]+/).map((x) => x.trim()).filter(Boolean); await MC().set({ texturasTipos354: arr }); try { const V = V3(); if (V && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } toast(arr.length ? 'Texturas só em: ' + arr.join(', ') : 'Texturas em todos os tipos.', { duration: 3000 }); });
  }
  setInterval(() => { botao(); try { opcaoEmpilhar(); opcaoTexturas(); } catch (e) { /* ignora */ } }, 800);
  window.DesempenhoRapido354 = { abrir, SEC };
})();
