/* =====================================================================================================================
 * js/render-soft-378.js — [378ª] OPÇÕES IDEAIS PARA O DESENHO POR SOFTWARE + PAINEL DA CÉLULA ÚNICA (window.RenderSoft378)
 *
 * Pedido (literal): "Assim como você, faço testes em um PC que renderiza por software no navegador. […] Pesquise sobre as melhores técnicas para
 * otimizar e tornar fluido (sem travadinhas) a experiência. […] A meta é deixar em torno de 10 a 15 fps. Mexa em diversas configurações, até achar o
 * ponto ideal. Planos de corte, LOD, novas técnicas, refinar recursos existentes. Deixe como padrão para a otimização."
 *
 * O que foi medido (mapa de 7.436 objetos, sem placa de vídeo; tabela completa no relatório da 378ª em assets/docs):
 *   • quem manda no quadro é o NÚMERO DE PIXELS. Girando a câmera no mapa grande, com 2 núcleos: 500 × 300 = 24 a 25 fps; 640 × 384 = 21 a 23; 800 × 480 = 17 a 19;
 *     1000 × 600 = 14 a 15. No prédio médio: 42 a 55; 32 a 46; 28 a 37; 19 a 26;
 *   • com a célula única (js/celula-unica-378.js) a DISTÂNCIA quase não pesa mais: 42 → 80 m custa ~5 %;
 *   • a sombra em tempo real custa ~25 ms por quadro; sem ela (ou pintada no chão) o quadro cabe na meta;
 *   • as consultas de oclusão e o contorno por silhueta são desenhos a mais: com o processador desenhando, não compensam.
 *
 * O QUE FAZ
 *   1. A 1ª vez que o Ver em 3D abre sem placa de vídeo, aplica essas opções UMA vez (só as que ainda estão no valor de fábrica: o que a pessoa já
 *      escolheu fica) e avisa numa notificação, com "↩️ Desfazer este ajuste". Depois disso nada muda sozinho.
 *   2. Com a célula única ligada, o "Modo leve" (móveis em caixas fora de 6 m, distância de 10 m, sem texturas) não se liga mais sozinho nos mapas
 *      grandes: o mapa inteiro com texturas ficou mais rápido do que ele.
 *   3. Configurações 3D › 🚀 Renderização do cenário › "🧱 Célula única": ligar/desligar, detalhe, simplificar ao mover, textura, manutenção em
 *      segundo plano — com os números do último quadro.
 *   4. "📏 Achar a melhor resolução neste computador": os números acima são de um navegador de teste, e cada processador é um caso. O botão repete a
 *      medição no mapa aberto (gira 360° em cada resolução e conta os quadros) e fica com a maior que segura a meta. Só a pedido; Esc para.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.RenderSoft378) return;
  const MC = () => window.MapConfig, C = () => (MC() && MC()._cache) || {};
  const nucleos = () => navigator.hardwareConcurrency || 4;
  /** chave → [valor ideal, "está no valor de fábrica?", texto] */
  function ideal(c) {
    c = c || C(); const n = nucleos(), g = n >= 12 ? { w: 800, h: 480 } : n >= 8 ? { w: 640, h: 384 } : { w: 500, h: 300 };   /* a meta é 10 a 15 fps no mapa grande; processador antigo de 4 núcleos fica no menor */
    return [
      ['resolucaoCustom3D', { w: g.w, h: g.h, fit: 'caber' }, !c.resolucaoCustom3D, 'resolução ' + g.w + ' × ' + g.h],
      ['sombras3D', 'desligadas', (c.sombras3D == null || c.sombras3D === 'media'), 'sombras em tempo real desligadas'],
      ['raycastHighlightStyle', 'outline2d', (c.raycastHighlightStyle == null || c.raycastHighlightStyle === 'silhueta'), 'contorno da mira simples'],
      ['pixelRatio350', 1, c.pixelRatio350 == null, 'pixel ratio 1'],
      ['oclusaoGPU', false, c.oclusaoGPU === true, 'consultas de oclusão desligadas'],
      ['anisotropia3D', 1, c.anisotropia3D == null || c.anisotropia3D > 1, 'texturas sem anisotropia'],
      ['renderDistance', 80, c.renderDistance == null || c.renderDistance === 42, 'distância de 80 m'],
    ];
  }
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  async function aplicar(tudo) {
    const c = C(), antes = {}, p = {}, txt = [];
    /* o Modo leve que se ligou SOZINHO num mapa grande (10 m, sem texturas) sai: com a célula única o mapa inteiro é mais rápido do que ele. O que a pessoa ligou à mão fica */
    const L = window.Leve353, l = L && L.cfg ? L.cfg() : null; if (!tudo && l && l.ativo && l.porMapa && l.backup) { L.CHAVES.forEach((k) => { if (!(k in l.backup)) return; antes[k] = c[k] === undefined ? null : c[k]; p[k] = l.backup[k] === null ? undefined : l.backup[k]; }); antes.leve353 = c.leve353; p.leve353 = Object.assign({}, l, { ativo: false, backup: null }); txt.push('Modo leve desligado, porque o mapa inteiro com texturas ficou mais rápido'); }
    const cc = Object.assign({}, c, p); ideal(cc).forEach(([k, v, fabrica, t]) => { if (!(tudo || fabrica) || igual(cc[k], v)) return; if (!(k in antes)) antes[k] = c[k] === undefined ? null : c[k]; p[k] = v; txt.push(t); });
    p.soft378 = Object.assign({}, c.soft378 || {}, { feito: 1, em: new Date().toISOString().slice(0, 10) }, Object.keys(antes).length ? { antes: Object.assign({}, antes, (c.soft378 || {}).antes || {}) } : {});
    await MC().set(p); return txt;
  }
  async function voltar() { const s = C().soft378 || {}, a = s.antes || {}, p = {}; Object.keys(a).forEach((k) => { p[k] = a[k] === null ? undefined : a[k]; }); p.soft378 = { feito: 1, em: s.em, recusado: true }; await MC().set(p); return Object.keys(a).length; }
  const refazer = () => { try { const V = window.View3D; if (V && V._engine && V._engine.setConfig) V._engine.setConfig(Object.assign({}, C())); } catch (e) { /* 3D fechado */ } };
  function avisar(txt) {
    const A = window.App369; if (!A || !A.toastBotoes) { setTimeout(() => { if (window.App369 && App369.toastBotoes) avisar(txt); }, 1500); return; } let f = false;
    A.toastBotoes('⚡ Sem placa de vídeo neste navegador: o Ver em 3D foi ajustado para ficar fluido (' + txt.join(', ') + ').', [
      ['↩️ Desfazer este ajuste', async (b, en) => { if (f) return; f = true; const x = en && en.el && en.el.querySelector('.toast-fechar'); if (x) x.click(); await voltar(); refazer(); try { Utils.toast('↩️ Ajuste desfeito: as suas opções voltaram.', { type: 'ok' }); } catch (e) { /* ignora */ } }, 'Desfaz só o que este ajuste mudou'],
      ['📏 Medir neste computador', (b, en) => { if (f) return; f = true; const x = en && en.el && en.el.querySelector('.toast-fechar'); if (x) x.click(); medir(); }, 'Gira a câmera em cada resolução, conta os quadros e fica com a maior que segura 15 fps (uns 15 segundos)'],
      ['⚙️ Ver as opções', () => { try { const V = window.View3D, M = window.MapView; if (V && V._openMapConfig) V._openMapConfig(); else if (M && M._openMapConfig) M._openMapConfig(); setTimeout(() => { const d = document.getElementById('mc-cel378'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }, 1500); } catch (e) { /* ignora */ } }, 'Configurações 3D › 🚀 Renderização do cenário › 🧱 Célula única'],
    ], 16000);
  }
  /* 4: a melhor resolução DESTE computador, medida no mapa aberto */
  const GRADES = [[500, 300], [640, 384], [800, 480], [1000, 600]], METAS = [10, 12, 15, 20, 25, 30], ESPERA = (ms) => new Promise((r) => setTimeout(r, ms)), nomeRes = (r) => r.w + ' × ' + r.h, fps1 = (n) => (n < 10 ? n.toFixed(1).replace('.', ',') : Math.round(n));
  const textoMedida = (m) => m.R.map((r) => nomeRes(r) + ' = ' + fps1(r.fps) + ' fps').join(' · ');
  let medindo = false;
  async function medir(alvo) {
    const V = window.View3D, eng = V && V._engine, cam = V && V._camera, meta = +alvo || +((C().soft378 || {}).meta) || 15;
    if (!eng || !eng.renderer || !cam || !V._running) { Utils.toast('📏 Abra o "Ver em 3D" no mapa que quer medir e use o botão de novo.', { duration: 6000 }); return null; }
    if (medindo) return null; medindo = true; let parar = false;
    /* a janela de configurações para o 3D atrás dela: some durante a medição e volta com o resultado */
    const janelas = [...document.querySelectorAll('.mapconfig-sheet')].map((s) => s.closest('.modal-backdrop') || s).filter((b) => b.getClientRects().length).map((b) => [b, b.style.display]); janelas.forEach(([b]) => { b.style.display = 'none'; });
    const aviso = document.createElement('div'); aviso.id = 'medir378'; aviso.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:2147483000;pointer-events:none;background:rgba(15,23,42,.92);color:#fff;border:1px solid rgba(52,211,153,.7);border-radius:8px;padding:7px 12px;font-size:14px'; document.body.appendChild(aviso);
    const esc = (e) => { if (e.key === 'Escape') { parar = true; e.preventDefault(); e.stopImmediatePropagation(); } }, some = () => { if (document.hidden) parar = true; }; window.addEventListener('keydown', esc, true); document.addEventListener('visibilitychange', some);
    const r0 = C().resolucaoCustom3D, yaw0 = cam.yaw, R = [];
    const por = async (v) => { await MC().set({ resolucaoCustom3D: v }); refazer(); };
    /* uma volta inteira em 3 s; conta os quadros que a tela mostrou */
    const girar = (ms) => new Promise((ok) => { let n = -1, t0 = 0, fim = false; const acaba = (t) => { if (fim) return; fim = true; cam.yaw = yaw0; V._dirty = true; ok(n > 0 && t > t0 ? n * 1000 / (t - t0) : 0); }; const f = (t) => { if (fim) return; if (n < 0) t0 = t; n++; const k = (t - t0) / ms; if (k >= 1 || parar) return acaba(t); cam.yaw = yaw0 + k * Math.PI * 2; V._dirty = true; requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => acaba(performance.now()), ms + 9000); });
    let melhor = null;
    try {
      aviso.textContent = '📏 Esperando o cenário ficar pronto… (Esc para)';
      const estado = () => { const A = (window.Assador && Assador.estat) || {}, e = CelulaUnica378.est; return [eng.renderer.info.memory.geometries, A.assados, A.celulas, e.simplificadas].join(); };
      for (let i = 0, ig = 0, a = ''; i < 45 && ig < 3 && !parar; i++) { V._dirty = true; await ESPERA(1000); const b = estado(); ig = a === b ? ig + 1 : 0; a = b; }
      for (const [w, h] of GRADES) {
        if (parar) break; aviso.textContent = '📏 Medindo ' + w + ' × ' + h + ' (meta: ' + meta + ' fps)… Esc para'; await por({ w, h, fit: 'caber' }); await ESPERA(900); const fps = await girar(3000); if (parar) break;
        R.push({ w, h, fps: +fps.toFixed(1) }); if (fps >= meta) melhor = { w, h }; else break;
      }
    } catch (e) { console.warn('[378] medir', e); } finally { cam.yaw = yaw0; V._dirty = true; window.removeEventListener('keydown', esc, true); document.removeEventListener('visibilitychange', some); aviso.remove(); }
    const s = C().soft378 || {};
    if (parar || !R.length) { await por(r0); janelas.forEach(([b, d]) => { b.style.display = d; }); medindo = false; Utils.toast('📏 Medição interrompida: nada mudou.'); return null; }
    const fica = melhor || { w: R[0].w, h: R[0].h }, medida = { em: new Date().toISOString().slice(0, 10), meta, R, fica }, antes = Object.assign({ resolucaoCustom3D: r0 === undefined ? null : r0 }, s.antes || {});
    await MC().set({ resolucaoCustom3D: { w: fica.w, h: fica.h, fit: 'caber' }, soft378: Object.assign({}, s, { feito: 1, antes, medida, meta }) }); refazer(); janelas.forEach(([b, d]) => { b.style.display = d; }); medindo = false;
    let f = false; const txt = '📏 Neste mapa e neste computador: ' + textoMedida(medida) + '. ' + (melhor ? 'Ficou em ' + nomeRes(fica) + ', a maior que segura ' + meta + ' fps.' : 'Nenhuma chegou a ' + meta + ' fps, e ficou a menor. O que mais ajuda agora é Detalhe: Leve, em 🧱 Célula única.'), bt = ['↩️ Desfazer', async (b, en) => { if (f) return; f = true; const x = en && en.el && en.el.querySelector('.toast-fechar'); if (x) x.click(); await por(r0); }, 'Volta para a resolução que estava em uso'];
    if (window.App369 && App369.toastBotoes) App369.toastBotoes(txt, [bt], 16000); else Utils.toast(txt, { duration: 12000 });
    return medida;
  }
  const soft = (eng) => !!(window.CelulaUnica378 && CelulaUnica378.porSoftware(eng));
  /* 1 e 2: antes de a cena ser montada */
  function gancho() {
    const V = window.View3D; if (!V || V._soft378 || typeof V._rebuildScene !== 'function' || !V._leve353) return !!(V && V._soft378); V._soft378 = true; const r0 = V._rebuildScene;
    V._rebuildScene = function () {
      const c = C(), eng = this._engine; if (!MC() || !eng || (c.soft378 && c.soft378.feito) || !soft(eng)) return r0.apply(this, arguments);   /* na 1ª abertura o desenhista ainda não existe: porSoftware pergunta a um canvas de um ponto */
      const self = this, args = arguments; return aplicar(false).then((txt) => { if (!self._engine) return undefined; refazer(); if (txt.length) { window.RenderSoft378.avisou = true; setTimeout(() => avisar(txt), 2500); } return r0.apply(self, args); }, () => r0.apply(self, args));
    }; return true;
  }
  let n0 = 0; const iv = setInterval(() => { if (gancho() || ++n0 > 240) clearInterval(iv); }, 250); gancho();

  /* 3: painel */
  const op = (L, v) => L.map(([a, t, d]) => '<option value="' + a + '"' + (String(a) === String(v) ? ' selected' : '') + (d ? ' title="' + d + '"' : '') + '>' + t + '</option>').join('');
  const lin = 'display:flex;gap:8px;align-items:center;justify-content:space-between;margin-top:6px';
  function html() {
    const c = CelulaUnica378.cfg(), e = CelulaUnica378.est, w = window.OrcamentoTotal378, on = e.ativa;
    return '<style>#mc-cel378 label>span{flex:0 0 auto;max-width:60%}#mc-cel378 select{flex:1 1 0;min-width:0;width:auto;max-width:270px;font-size:13px;padding:5px 8px;min-height:0}</style><summary><b>🧱 Célula única</b> <span style="font-size:12px;opacity:.75">' + (on ? 'ligada' : 'desligada') + '</span></summary>'
      + '<div style="font-size:12px;opacity:.75;line-height:1.4;margin-top:4px">O que está parado em cada quadrado de 12 m vira uma malha só, com todas as texturas numa pilha e a luz calculada nos cantos: poucas chamadas de desenho e cada parte com o detalhe da distância dela. O que se mexe, abre ou é editado sai da malha na hora e volta quando para.</div>'
      + '<label style="' + lin + '"><span>Usar</span><select data-c="modo">' + op([['auto', 'Automático: sem placa de vídeo'], ['ligada', 'Sempre'], ['desligada', 'Nunca (cada material separado)']], c.modo) + '</select></label>'
      + '<div data-dep><label style="' + lin + '" title="Quanto a silhueta de uma peça pode mudar, em pixels da imagem, antes de trocar para a versão mais simples."><span>Detalhe</span><select data-c="erro">' + op([[0.75, 'Alto (0,75 pixel)'], [1.25, 'Normal (1,25 pixel)'], [2, 'Leve (2 pixels)'], [3, 'Mais leve (3 pixels)']], c.erro) + '</select></label>'
      + '<label style="' + lin + '" title="Com a câmera andando e o quadro lento, aceita mais diferença; parou, o detalhe volta em poucos quadros."><span>Simplificar ao mover</span><select data-c="mover">' + op([[1, 'Não'], [1.8, 'Um pouco'], [3, 'Bastante']], c.mover) + '</select></label>'
      + '<label style="' + lin + '" title="Tamanho de cada textura na pilha. Cartazes e placas grandes usam sempre 512."><span>Textura</span><select data-c="lado">' + op([[128, '128 pixels (menos memória)'], [256, '256 pixels'], [512, '512 pixels']], c.lado) + '</select></label>'
      /* [379ª] js/celulas-juntas-379.js e js/fundo-379.js */
      + '<label style="' + lin + ';justify-content:flex-start" title="As células com o mesmo material saem numa chamada de desenho só, da mais perto para a mais longe: o que fica atrás nem é pintado. Desmarque se alguma peça aparecer piscando ou fora do lugar."><input type="checkbox" data-c="juntar"' + (c.juntar !== false ? ' checked' : '') + '> Juntar as células do mesmo material num desenho só</label></div>'
      + '<label style="' + lin + ';justify-content:flex-start" title="O céu e o chão são pintados no fim do quadro, só onde sobrou espaço vazio. Desmarcado, eles vêm primeiro e são cobertos em seguida (mais lento sem placa de vídeo)."><input type="checkbox" data-c="fundo"' + (C().fundoPrimeiro379 !== true ? ' checked' : '') + '> Desenhar o céu e o chão por último</label>'
      + '<label style="' + lin + ';justify-content:flex-start" title="Os vigias da interface (posição de botões, listas, painéis) dividem 45 ms por segundo com o quadro lento, 15 ms enquanto a câmera se move."><input type="checkbox" data-c="tot"' + (!w || w.lig ? ' checked' : '') + '> Manutenção em segundo plano espera o desenho</label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm secondary" data-c="ideal" title="Aplica as opções medidas para quem não tem placa de vídeo: resolução conforme os núcleos do processador (500 × 300, 640 × 384 ou 800 × 480), sem sombra em tempo real, distância de 80 m…">⚡ Aplicar as opções para PC sem placa de vídeo</button><button type="button" class="btn sm secondary" data-c="volta"' + ((C().soft378 || {}).antes ? '' : ' disabled style="opacity:.45"') + '>↩️ Desfazer este ajuste</button></div>'
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm secondary" data-c="medir" title="Gira a câmera uma volta em 500 × 300, 640 × 384, 800 × 480 e 1000 × 600, conta os quadros e fica com a maior resolução que segura a meta. Leva uns 15 segundos; Esc para.">📏 Achar a melhor resolução neste computador</button><label style="display:flex;gap:6px;align-items:center"><span>Meta</span><select data-meta style="flex:0 0 auto">' + op(METAS.map((m) => [m, m + ' fps']), (C().soft378 || {}).meta || 15) + '</select></label></div>'
      + ((C().soft378 || {}).medida ? '<div style="font-size:12px;opacity:.8;margin-top:4px">Última medição (' + C().soft378.medida.em.split('-').reverse().join('/') + '): ' + textoMedida(C().soft378.medida) + '. Ficou em ' + nomeRes(C().soft378.medida.fica) + '.</div>' : '')
      + '<div data-num style="margin-top:8px;font-family:ui-monospace,monospace;font-size:12px;white-space:pre-wrap;opacity:.9"></div>';
  }
  const mil = (n) => Math.round(n || 0).toLocaleString('pt-BR');
  function numeros(d) {
    const n = d.querySelector('[data-num]'), e = CelulaUnica378.est; if (!n || !d.offsetParent) return; if (!e.ativa) { n.textContent = 'Fora de uso agora.'; return; } const A = (window.Assador && Assador.estat) || {};
    const t = e.malhas + ' malhas à vista (' + mil(e.triQuadro) + ' triângulos), ' + mil(A.celulas) + ' células montadas com ' + mil(A.folhas) + ' peças\nTexturas na pilha: ' + e.camadasA + ' + ' + e.camadasD + ' grandes\nPeças paradas vigiadas: ' + mil(e.vigiadas) + '\nSimplificação: ' + mil(e.simplificadas) + ' feitas, ' + mil(e.reusadas) + ' reaproveitadas' + (e.trabalhador === 'ligado' ? ' (em outra thread)' : ''); if (n.textContent !== t) n.textContent = t;
  }
  function dim(d) { const on = d.querySelector('[data-c="modo"]').value !== 'desligada', b = d.querySelector('[data-dep]'); b.style.opacity = on ? '' : '.45'; b.querySelectorAll('select,input').forEach((s) => { s.disabled = !on; }); }
  function pintar(d) { const f = document.activeElement; if (f && d.contains(f) && /INPUT|SELECT/.test(f.tagName)) return; const k = JSON.stringify([C().celula378, C().fundoPrimeiro379, C().soft378, CelulaUnica378.est.ativa, window.OrcamentoTotal378 && OrcamentoTotal378.lig]); if (d._k === k) return; d._k = k; const o = d.open; d.innerHTML = html(); d.open = o; dim(d); }
  function secao() {
    const pai = document.getElementById('mc-render375'); if (!pai || !window.CelulaUnica378) return; let d = document.getElementById('mc-cel378'); if (d) { pintar(d); numeros(d); return; }
    d = document.createElement('details'); d.id = 'mc-cel378'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(52,211,153,.55);border-radius:8px;font-size:13px'; pai.parentNode.insertBefore(d, pai.nextSibling); pintar(d);
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.addEventListener('change', async (e) => {
      if (e.target.dataset.meta != null) { await MC().set({ soft378: Object.assign({}, C().soft378 || {}, { meta: +e.target.value }) }); return; }
      const k = e.target.dataset.c; if (!k) return; if (k === 'tot') { const on = e.target.checked; if (window.OrcamentoTotal378) OrcamentoTotal378.lig = on; try { localStorage.setItem('orcamentoTotal378', on ? '1' : '0'); } catch (er) { /* ignora */ } return; }
      if (k === 'fundo') { await MC().set({ fundoPrimeiro379: !e.target.checked }); return; } if (k === 'juntar') { await MC().set({ celula378: Object.assign({}, C().celula378 || {}, { juntar: e.target.checked }) }); return; }   /* valem no quadro seguinte, sem refazer as células */
      const v = k === 'modo' ? e.target.value : +e.target.value; await MC().set({ celula378: Object.assign({}, C().celula378 || {}, { [k]: v }) }); refazer(); dim(d);
    });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-c="ideal"],[data-c="volta"],[data-c="medir"]'); if (!b) return; e.preventDefault(); if (b.dataset.c === 'medir') { b.blur(); await medir(); } else if (b.dataset.c === 'ideal') { const t = await aplicar(true); refazer(); Utils.toast(t.length ? '⚡ Aplicado: ' + t.join(', ') + '.' : '⚡ As opções já eram estas.', { duration: 5000 }); } else { const n = await voltar(); refazer(); Utils.toast(n ? '↩️ Ajuste desfeito: as suas opções voltaram.' : 'Não há o que desfazer.'); }
      try { const modal = d.closest('.mapconfig-modal') || d.closest('.modal-backdrop') || d.closest('.modal-sheet') || document; if (MC()._presetSincronizarUI) MC()._presetSincronizarUI(modal, C()); } catch (er) { /* ignora */ } d._k = null; b.blur(); pintar(d);
    });
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
  window.RenderSoft378 = { ideal, aplicar, voltar, secao, soft, medir };
})();
