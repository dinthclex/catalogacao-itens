/* ============================================================================================================================================
 * js/ajustes-351.js — [351ª rodada] JANELAS SEMPRE POR CIMA, 📦 EXPORTAR NO 2D E A DOCUMENTAÇÃO PRIMEIRO NAS CONFIGURAÇÕES 2D
 * (window.Janelas351)
 *
 * Pedidos literais:
 *  • "Ao clicar no botão 'Abrir a documentação' [...] 'Dicas personalizadas', ao clicar e arrastar um card [...] durante o arraste ele acaba
 *    ficando atrás da janela [...] ao clicar em 'Minha lista', no cabeçalho, a janela que abre acaba ficando atrás. No app, toda vez que uma
 *    janela surgir, ela deve vir sempre mais acima das outras. Faça uma análise da sistemática de janelas no app e aplique o necessário para
 *    garantir isso em todo o caso, sem gerar conflitos."
 *  • "O botão de exportar o mapa, que tem no 'Ver em 3D' [...] 'Ferramentas', deve ficar também na janela 'Ferramentas' no mapa 2D."
 *  • "Nas 'configurações 2D', o primeiro botão de atalho que deve ter no cabeçalho é o botão da seção 'Documentação'."
 *
 * Análise das janelas (causa): cada módulo escolheu um z-index FIXO na hora em que foi feito — de 10 070 (Anotador) a 2 147 483 602 (a
 * apresentação da documentação). A janela que nasce depois não "sabe" das outras: o fantasma do cartão arrastado nas Dicas personalizadas
 * tem 100 000 e a documentação 2 147 483 000 (o cartão some atrás dela); outras janelas abertas de dentro da documentação ou de uma janela de
 * z alto aparecem atrás da que as abriu.
 *
 * O que faz (uma regra só, para o app inteiro):
 *  • JANELA NOVA POR CIMA: todo elemento novo, posto direto no <body>, com posição fixa/absoluta e z-index ≥ 1000 (janelas, diálogos,
 *    menus, fantasmas de arraste, faixas e avisos) que nasceria ATRÁS de outra janela visível sobe para logo acima da mais alta. Quem nasce
 *    já por cima não é mexido (nada muda para o que funcionava).
 *  • CLIQUE TRAZ PARA A FRENTE: clicar numa janela flutuante (que não cobre a tela inteira) a põe acima das outras. Fundos de tela cheia
 *    (o escurecido atrás de um diálogo) não sobem com o clique — senão cobririam a janela que está por cima deles.
 *  • Sem estourar o limite do navegador (2 147 483 647): acima de 2 147 483 600 as janelas abertas são renumeradas na mesma ordem, a partir
 *    de 2 147 482 000.
 *  • JANELA QUE REAPARECE (a mesma, escondida e mostrada de novo) também sobe.
 *  • Fora da regra: o que está estacionado fora da tela (sessões dos PCs), o que pede data-sem-topo, e o próprio cabeçalho do app.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Janelas351) return;
  const TETO = 2147483600, BASE_RENUM = 2147482000;
  const zDe = (el) => { const z = parseInt(getComputedStyle(el).zIndex, 10); return Number.isFinite(z) ? z : null; };
  const flutua = (el) => { const p = getComputedStyle(el).position; return p === 'fixed' || p === 'absolute'; };
  const fora = (el) => { if (!el || el.nodeType !== 1 || el.hasAttribute('data-sem-topo')) return true; if (el.classList.contains('v3d-trena3d-label') || el.classList.contains('rotulo3d')) return true;   /* [372ª] rótulos das medidas do 3D (milhares no IF-mapa, filhos diretos do body) não são janelas */ if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE)$/.test(el.tagName)) return true; const id = el.id || ''; if (/parque|pcs-parque|telapc350-parque/.test(id)) return true; const r = el.getBoundingClientRect(); return r.right < -1000 || r.left > innerWidth + 1000; };
  const visivel = (el) => { if (!el.isConnected) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const telaCheia = (el) => { const r = el.getBoundingClientRect(); return r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.9; };
  /** janelas visíveis do <body> com z-index ≥ 1000 */
  function janelas(excepto) { const L = []; for (const el of document.body.children) { if (el === excepto || fora(el) || !flutua(el)) continue; const z = zDe(el); if (z == null || z < 1000 || !visivel(el)) continue; L.push({ el, z }); } return L; }
  function topoAtual(excepto) { let m = 0; janelas(excepto).forEach((j) => { if (j.z > m) m = j.z; }); return m; }
  function renumerar() { const L = janelas(null).sort((a, b) => a.z - b.z); let z = BASE_RENUM; L.forEach((j) => { j.el.style.zIndex = String(z); z += 2; }); return z; }
  /** põe `el` acima de todas as janelas visíveis */
  function porCima(el) {
    if (!el || fora(el) || !flutua(el)) return false; let t = topoAtual(el); const z = zDe(el);
    if (z != null && z > t) return false;
    if (t + 1 > TETO) t = renumerar() - 1;
    el.style.zIndex = String(t + 1); return true;
  }
  /* janela nova: sobe se nasceria atrás de outra */
  const VIS = new WeakMap();   /* janela reaproveitada (escondida e mostrada de novo): sobe quando REAPARECE */
  const conferir = (n) => requestAnimationFrame(() => { try { const z = zDe(n); if (z == null || z < 1000 || !flutua(n) || fora(n)) return; const v = visivel(n), antes = VIS.get(n); VIS.set(n, v); if (!v || antes === true) return; const t = topoAtual(n); if (z <= t) porCima(n); } catch (e) { /* ignora */ } });
  const obs = new MutationObserver((ms) => {
    ms.forEach((m) => {
      if (m.type === 'attributes') { const n = m.target; if (n.parentNode === document.body && n.nodeType === 1) conferir(n); return; }
      m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.parentNode === document.body && !fora(n)) { VIS.delete(n); conferir(n); vigiarAttr(n); } });
    });
  });
  /* [372ª] CAUSA MEDIDA de 923 ms de CPU a cada 8 s no IF-mapa: este observador vigiava os atributos de TODA a página (subtree: true) e só
     usava os dos filhos diretos do body — com milhares de rótulos de medida do 3D mudando de posição (style) a cada quadro, recebia dezenas de
     milhares de registros por segundo. Agora vigia só os atributos de cada filho direto do body (o que ele de fato usa). */
  const obsAttr = new MutationObserver((ms) => { const vistos = new Set(); for (const m of ms) { const n = m.target; if (vistos.has(n)) continue; vistos.add(n); if (n.parentNode === document.body && n.nodeType === 1) conferir(n); } });
  const ATTR = { attributes: true, attributeFilter: ['style', 'class', 'hidden', 'open'] };
  function vigiarAttr(n) { try { if (n && n.nodeType === 1 && !fora(n)) obsAttr.observe(n, ATTR); } catch (e) { /* ignora */ } }
  function iniciar() { if (!document.body) return; obs.observe(document.body, { childList: true }); [...document.body.children].forEach((n) => { try { VIS.set(n, visivel(n)); } catch (e) { /* ignora */ } vigiarAttr(n); }); }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  /* clique traz para a frente (janelas flutuantes que não cobrem a tela inteira) */
  document.addEventListener('pointerdown', (e) => {
    let el = e.target; while (el && el.parentNode !== document.body) el = el.parentNode; if (!el || el === document.body || fora(el)) return;
    const z = zDe(el); if (z == null || z < 1000 || !flutua(el) || telaCheia(el)) return;
    const t = topoAtual(el); if (z <= t) porCima(el);
  }, true);

  // ─────────────────────────── 📦 Exportar o mapa em 3D na janela Ferramentas do 2D ───────────────────────────
  function botaoExportar2D() {
    const MV = window.MapView; if (!MV || !Array.isArray(MV.PTOOLS)) return false;
    if (!MV.PTOOLS.some((t) => t.id === 'exportar351')) {
      MV.PTOOLS.push({ id: 'exportar351', icon: '📦', label: 'Exportar o mapa em 3D', title: 'Exportar o mapa em 3D (o mapa inteiro, abas/pastas/camadas ou a seleção) para o Blender e programas de CAD: .glb, .obj, .stl, .ply, .dxf — o mesmo botão da bandeja Ferramentas do Ver em 3D' });
      if (typeof MV._setPTool === 'function' && !MV._exp351) { MV._exp351 = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'exportar351') { if (window.ExportarMapa347) ExportarMapa347.abrir({ escopo: MV._toolSelection && MV._toolSelection.size ? 'selecao' : 'mapa' }); return; } return s0.apply(this, arguments); }; }
    }
    return true;
  }
  // ─────────────────────────── Configurações 2D: 📖 Documentação como 1º atalho ───────────────────────────
  function documentacaoPrimeiro() {
    const toc = document.querySelector('.mapconfig-sheet--2d .mapconfig-toc'); if (!toc) return;
    const w = [...toc.children].find((c) => { const b = c.querySelector('button'); return b && /Documenta/.test(b.textContent) && /📖/.test(b.textContent); });
    if (w && toc.firstElementChild !== w) toc.insertBefore(w, toc.firstElementChild);
  }
  let n = 0; const iv = setInterval(() => { try { botaoExportar2D(); documentacaoPrimeiro(); } catch (e) { /* ignora */ } if (++n > 100000) clearInterval(iv); }, 600);

  window.Janelas351 = { porCima, topoAtual, janelas, renumerar };
})();
