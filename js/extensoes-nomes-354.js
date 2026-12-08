/* js/extensoes-nomes-354.js — [354ª] lote H: NOMES DOS PRÉDIOS E DAS SALAS nas extensões (window.ExtNomes354).
 *
 * Pedido (verbatim): "Na janela que aparece [Ferramentas › Extensões], no mapa clicável, atualmente, os nomes dos prédios e salas são definidos
 * automáticamente e não se pode mudá-los. Por exemplo, os prédios acabam recebendo os nomes das abas e as salas são numeradas por alguma ordem
 * ficando: 'Sala 1', 'Sala 2', etc. Deve ser possível mudar esses nomes (dos prédios e das salas)."
 *
 * O QUE FAZ: na aba "🚪 Salas" do 🧩 Construtor de extensões, a seção "✏️ Nomes" lista cada prédio e cada sala (agrupadas por prédio e andar)
 * com um campo para o nome que vai aparecer no mapa clicável (vazio = o automático). Os nomes ficam guardados por mapa
 * (Configurações › renomearExt354[id do mapa]) e valem em tudo que o gerador do mapa simples (MapaSimples342.gerar) produz: a prévia, os mapas
 * gravados nas extensões, a lista de salas e o modo simples. A chave de cada sala é prédio|andar|nome automático (a mesma de "ocultar" e
 * "só desenho"), então os nomes continuam valendo enquanto a planta da sala não mudar.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cfg = () => ((window.MapConfig && MapConfig._cache) || {});
  const nomesDe = (id) => { const t = cfg().renomearExt354 || {}; return t[id] || { predios: {}, salas: {} }; };
  const assinatura = (id) => { try { return JSON.stringify(nomesDe(id)); } catch (e) { return ''; } };
  let g0 = null;
  function aplicar(ms, id) {
    const R = nomesDe(id), P = R.predios || {}, S = R.salas || {}; if (!ms || (!Object.keys(P).length && !Object.keys(S).length)) return ms;
    (ms.salas || []).forEach((s) => { const k = s.predio + '|' + s.andar + '|' + s.nome; if (S[k]) { s.nomeAuto354 = s.nome; s.nome = S[k]; } });
    const troca = new Map(); (ms.predios || []).forEach((p) => { if (P[p.nome]) { troca.set(p.nome, P[p.nome]); p.nomeAuto354 = p.nome; p.nome = P[p.nome]; } });
    if (troca.size) {
      (ms.salas || []).forEach((s) => { if (troca.has(s.predio)) s.predio = troca.get(s.predio); });
      (ms.dispositivos || []).forEach((d) => { if (troca.has(d.predio)) d.predio = troca.get(d.predio); });
      (ms.rotulos || []).forEach((r) => { if (r && troca.has(r.texto)) r.texto = troca.get(r.texto); if (r && troca.has(r.predio)) r.predio = troca.get(r.predio); });
      ((ms.estatisticas || {}).porPredio || []).forEach((e) => { if (troca.has(e.nome)) e.nome = troca.get(e.nome); });
    }
    return ms;
  }
  function instalar() {
    const MS = window.MapaSimples342; if (!MS || typeof MS.gerar !== 'function') return false; if (MS._nomes354) return true; MS._nomes354 = true;
    g0 = MS.gerar; MS.gerar = function (mapa, opc) { const r = g0.apply(this, arguments); if (opc && opc.semNomes354) return r; try { return aplicar(r, mapa && mapa.id); } catch (e) { return r; } };
    return true;
  }
  async function gravar(id, R) {
    const t = Object.assign({}, cfg().renomearExt354 || {}); t[id] = R; await MapConfig.set({ renomearExt354: t });
    try { const CE = window.ConstrutorExtensoes349; if (CE && CE.previa) CE.previa(true); } catch (e) { /* ignora */ }
  }
  let cache = null;
  function secao() {
    const corpo = [...document.querySelectorAll('.cCorpo')].find((el) => /Salas do mapa|Nenhuma sala fechada/.test(el.textContent || '')); if (!corpo || corpo.querySelector('.nomes354')) return;
    const m = (window.MapView && MapView._map) || null; if (!m || !g0) return;
    const ch = m.id + '|' + (m.atualizadoEm || ''); if (!cache || cache.ch !== ch) { let L = [], Pr = []; try { const ms = g0(m, { modo: 'extremo' }); L = ms.salas || []; Pr = (ms.predios || []).map((p) => p.nome); } catch (e) { /* ignora */ } cache = { ch, L, Pr: [...new Set(Pr.concat(L.map((s) => s.predio)))] }; }
    const R = nomesDe(m.id), P = R.predios || {}, S = R.salas || {};
    const grupos = {}; cache.L.forEach((q) => { const k = q.predio + ' — ' + q.andar; (grupos[k] = grupos[k] || []).push(q); });
    const box = document.createElement('div'); box.className = 'nomes354';
    box.innerHTML = '<h4>✏️ Nomes no mapa clicável</h4><p class="dica">O nome que aparece para quem usa a extensão. Vazio = o automático (o nome da aba para o prédio; "Sala 1, 2…" para as salas).</p>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:4px 10px;margin-bottom:6px">' + cache.Pr.map((pn) => '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px">🏢 <span style="min-width:70px;opacity:.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(pn) + '">' + esc(pn) + '</span><input type="text" data-np="' + esc(pn) + '" value="' + esc(P[pn] || '') + '" placeholder="' + esc(pn) + '" style="flex:1;min-width:0"></label>').join('') + '</div>'
      + (cache.L.length ? '<details' + (Object.keys(S).length ? ' open' : '') + '><summary style="cursor:pointer;font-size:12.5px">🚪 Nomes das salas (' + cache.L.length + ')</summary><div style="max-height:260px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px;margin-top:4px">'
        + Object.keys(grupos).map((g) => '<div style="margin:4px 0"><b style="font-size:12px;opacity:.8">' + esc(g) + '</b><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:2px 8px">' + grupos[g].map((q) => { const k = q.predio + '|' + q.andar + '|' + q.nome; return '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px" title="' + esc(q.area || '') + ' m²"><span style="min-width:52px;opacity:.75">' + esc(q.nome) + '</span><input type="text" data-ns="' + esc(k) + '" value="' + esc(S[k] || '') + '" placeholder="' + esc(q.nome) + '" style="flex:1;min-width:0"></label>'; }).join('') + '</div></div>').join('')
        + '</div></details>' : '')
      + '<div class="linha" style="margin:4px 0 10px"><button type="button" class="btn secondary sm" data-n0="1">↺ Voltar todos ao automático</button></div>';
    corpo.insertBefore(box, corpo.firstChild);
    box.addEventListener('change', (e) => {
      const el = e.target; if (!el.dataset) return; const R2 = JSON.parse(JSON.stringify(nomesDe(m.id))); R2.predios = R2.predios || {}; R2.salas = R2.salas || {};
      const v = String(el.value || '').trim();
      if (el.dataset.np != null) { if (v && v !== el.dataset.np) R2.predios[el.dataset.np] = v; else delete R2.predios[el.dataset.np]; }
      else if (el.dataset.ns != null) { if (v) R2.salas[el.dataset.ns] = v; else delete R2.salas[el.dataset.ns]; }
      else return;
      gravar(m.id, R2);
    });
    box.querySelector('[data-n0]').addEventListener('click', () => { gravar(m.id, { predios: {}, salas: {} }).then(() => { box.remove(); }); });
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 600);
  window.ExtNomes354 = { assinatura, aplicar, nomesDe };
})();
