/* =====================================================================================================================
 * js/objetos/estrutura-itens.js — [282ª] LISTAS DE PEÇAS ESTRUTURAIS no painel (pilares, vigas, recortes) — window.Itens282.
 *
 * Pedidos da 282ª: "A quantidade de pilares, sua posição, seção transversal e altura devem ser configuráveis individualmente, com a mesma
 * sistemática dos 'Volumes' do objeto pilar/viga", "Todos os pilares e vigas devem poder ser configuráveis, também no seu comprimento e da
 * onde iniciam em relação a um lado, podendo deslocá-los", "regiões vazias como um recorte de um pilar [...] configurar a seção transversal
 * e a posição, além da quantidade" (rampa) e "Deve ser possível colocar no patamar nenhum pilar ou a quantidade que se selecionar, podendo
 * posicioná-los e definir a sua seção transversal, altura (podendo ir até o chão ou não)" (escada, patamar).
 *
 * Mesma cara dos volumes do pilar/viga: cada peça é um cartão com ☑ ligado/desligado, nome editável, botões de snap (borda/centro/ponta) e ✕;
 * os campos ficam em cm. "＋" acrescenta uma peça (cópia da última, deslocada), "↺ Padrão" volta à distribuição automática do objeto.
 *   secao(cfg)  → HTML da lista   |   ligar(host, cfg) → liga os eventos (os números gravam ao sair do campo / Enter, sem remontar o painel)
 *   cfg = { id, titulo, dica, pref, lista, campos: [{ f, rot, tit, tipo: 'cm'|'num'|'sel'|'chk', ops, min, max, se(it) }], snaps: [{ rot, tit,
 *           f, v(it) }], novo(lista), gravar(lista|null), redesenhar() }
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cm = (m) => Math.round((+m || 0) * 1000) / 10;
  let seq = 0;
  const uid = (p) => (p || 'it') + Date.now().toString(36).slice(-4) + (++seq).toString(36);

  function campoHtml(c, it, idb) {
    /* [283ª] "Se alguma opção depende de outra opção habilitadora ativa, deve esmaecer e ficar desativada": c.hab(it) = false → o campo continua
       no lugar, esmaecido e desabilitado (antes alguns sumiam com c.se) */
    const off = it.on === false || (c.hab && !c.hab(it)), dis = off ? ' disabled' : '', tit = esc(c.tit || '') + (c.hab && !c.hab(it) ? ' (desativado: depende de outra opção desta peça)' : '');
    if (c.se && !c.se(it)) return '';
    const html = campoHtml0(c, it, idb, dis, tit);
    return off && it.on !== false ? html.replace('class="map-panel-field" style="', 'class="map-panel-field" data-esmaecido="1" style="opacity:.45;') : html;
  }
  function campoHtml0(c, it, idb, dis, tit) {
    if (c.tipo === 'sel') return '<label class="map-panel-field" style="flex:1 1 44%;min-width:110px" title="' + tit + '"><span>' + c.rot + '</span><select data-f="' + c.f + '" id="' + idb + '-' + c.f + '"' + dis + '>'
      + c.ops.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(it[c.f]) === String(v) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
    if (c.tipo === 'chk') return '<label class="map-panel-field" style="flex:0 0 auto;flex-direction:row;gap:6px;align-items:center;margin:0;white-space:nowrap" title="' + tit + '"><input type="checkbox" data-f="' + c.f + '" id="' + idb + '-' + c.f + '" style="width:auto"' + (it[c.f] ? ' checked' : '') + dis + '><span>' + c.rot + '</span></label>';
    const v = c.tipo === 'num' ? (it[c.f] == null ? '' : it[c.f]) : cm(it[c.f]);
    return '<label class="map-panel-field" style="flex:1 1 30%;min-width:84px" title="' + tit + '"><span>' + c.rot + '</span><input type="number" step="any" data-f="' + c.f + '" data-cm="' + (c.tipo === 'num' ? 0 : 1) + '" id="' + idb + '-' + c.f + '"'
      + (c.min != null ? ' min="' + c.min + '"' : '') + (c.max != null ? ' max="' + c.max + '"' : '') + ' value="' + esc(v) + '"' + dis + '></label>';
  }
  function linha(cfg, it) {
    const idb = cfg.pref + '-' + it.id;
    const snaps = (cfg.snaps || []).map((s, k) => '<button type="button" class="btn secondary sm" data-snap="' + k + '" title="' + esc(s.tit || '') + '" style="padding:1px 5px;font-size:11px"' + (it.on === false ? ' disabled' : '') + '>' + s.rot + '</button>').join('');
    return '<div class="it282" data-id="' + esc(it.id) + '" style="border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 6px;margin:4px 0;' + (it.on === false ? 'opacity:.7' : '') + '">'
      + '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap"><input type="checkbox" data-f="on" id="' + idb + '-on" style="width:auto;flex:none" title="Ligado / desligado (a configuração fica guardada)"' + (it.on === false ? '' : ' checked') + '>'
      + '<input type="text" data-f="nome" id="' + idb + '-nome" value="' + esc(it.nome || '') + '" title="Nome desta peça" style="flex:1;min-width:70px;font-weight:600;font-size:12px;padding:2px 4px">'
      + '<span style="display:inline-flex;gap:2px;flex-wrap:wrap">' + snaps + '</span>'
      + '<button type="button" class="btn secondary sm" data-del="1" title="Excluir “' + esc(it.nome || '') + '”" style="padding:2px 6px">✕</button></div>'
      /* [284ª] "Arrumar as checkboxes 'Base no chão' e 'Topo encosta na estrutura' (estão espalhadas)": as caixas de marcar ocupavam 44 % da
         linha cada, entre os números, e quebravam a grade em lugares diferentes em cada cartão. Agora ficam juntas numa linha própria, logo
         abaixo do nome (lado a lado, do tamanho do texto), e os campos numéricos/listas vêm depois, alinhados em grade. */
      + (() => { const chks = cfg.campos.filter((c) => c.tipo === 'chk').map((c) => campoHtml(c, it, idb)).join(''); return chks ? '<div class="it282-chks" style="display:flex;gap:4px 14px;flex-wrap:wrap;margin:3px 0 1px">' + chks + '</div>' : ''; })()
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + cfg.campos.filter((c) => c.tipo !== 'chk').map((c) => campoHtml(c, it, idb)).join('') + '</div></div>';
  }
  function secao(cfg) {
    const lista = cfg.lista || [];
    return '<div class="it282-host" data-it282="' + esc(cfg.id) + '" style="margin:4px 0 8px">'
      + '<div style="font-size:12px;font-weight:600;margin:6px 0 2px">' + cfg.titulo + ' <span style="opacity:.7;font-weight:400">(' + lista.filter((x) => x.on !== false).length + ')</span></div>'
      + (cfg.dica ? '<div style="font-size:11px;opacity:.75;margin-bottom:2px">' + cfg.dica + '</div>' : '')
      + lista.map((it) => linha(cfg, it)).join('')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px"><button type="button" class="btn secondary sm" data-add="1" title="Acrescenta uma peça (cópia da última, deslocada)">＋ ' + esc(cfg.rotNovo || 'Acrescentar') + '</button>'
      + (cfg.padrao !== false ? '<button type="button" class="btn secondary sm" data-padrao="1" title="Descarta a lista e volta à distribuição automática (acompanha as medidas do objeto)">↺ Padrão</button>' : '')
      + (lista.length ? '<button type="button" class="btn secondary sm" data-nenhum="1" title="Remove todas as peças desta lista">⌀ Nenhum</button>' : '') + '</div></div>';
  }
  function ligar(raiz, cfg) {
    const host = raiz && raiz.querySelector('[data-it282="' + cfg.id + '"]'); if (!host) return;
    const copia = () => JSON.parse(JSON.stringify(cfg.lista || []));
    const achar = (lista, el) => { const card = el.closest('.it282'); return card ? lista.find((x) => String(x.id) === card.dataset.id) : null; };
    host.addEventListener('change', (e) => {
      const el = e.target, f = el && el.dataset && el.dataset.f; if (!f) return;
      const lista = copia(), it = achar(lista, el); if (!it) return;
      let estrutural = false;
      if (el.type === 'checkbox') { it[f] = el.checked; estrutural = true; }
      else if (el.tagName === 'SELECT') { const ant = it[f], c = cfg.campos.find((q) => q.f === f) || {}; it[f] = el.value; estrutural = true; if (typeof c.aoMudar === 'function') try { c.aoMudar(it, f, ant); } catch (er) { /* ignora */ } }   /* [288ª] c.aoMudar(it, campo, valorAntigo) */
      else if (el.type === 'number') { const v = parseFloat(String(el.value).replace(',', '.')); if (!Number.isFinite(v)) return; const c = cfg.campos.find((q) => q.f === f) || {}; let vv = el.dataset.cm === '1' ? v / 100 : v; if (c.minV != null) vv = Math.max(c.minV, vv); if (c.maxV != null) vv = Math.min(c.maxV, vv); it[f] = vv; }
      else it[f] = el.value;
      cfg.lista = lista; cfg.gravar(lista);
      if (estrutural && cfg.redesenhar) setTimeout(cfg.redesenhar, 0);
    });
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      /* [284ª] cfg.novo pode devolver { item, pos }: a peça nova entra na lista nessa posição (as novas vigas/pilares surgem NO MEIO das outras) */
      if (b.dataset.add) { const lista = copia(); let it = cfg.novo(lista), pos = lista.length; if (it && it.item) { pos = Math.max(0, Math.min(lista.length, it.pos == null ? lista.length : it.pos)); it = it.item; } if (!it.id) it.id = uid(cfg.pref); lista.splice(pos, 0, it); cfg.lista = lista; cfg.gravar(lista); if (cfg.aoNovo) try { cfg.aoNovo(it); } catch (er) { /* ignora */ } setTimeout(cfg.redesenhar, 0); return; }
      if (b.dataset.padrao) { cfg.gravar(null); setTimeout(cfg.redesenhar, 0); return; }
      if (b.dataset.nenhum) { cfg.lista = []; cfg.gravar([]); setTimeout(cfg.redesenhar, 0); return; }
      const lista = copia(), it = achar(lista, b); if (!it) return;
      if (b.dataset.del) { cfg.lista = lista.filter((x) => x !== it); cfg.gravar(cfg.lista); setTimeout(cfg.redesenhar, 0); return; }
      if (b.dataset.snap != null) {
        const s = (cfg.snaps || [])[+b.dataset.snap]; if (!s) return; it[s.f] = s.v(it); cfg.lista = lista; cfg.gravar(lista);
        const inp = host.querySelector('#' + cfg.pref + '-' + it.id + '-' + s.f); if (inp) inp.value = inp.dataset.cm === '1' ? cm(it[s.f]) : it[s.f];
      }
    });
  }
  window.Itens282 = { secao, ligar, linha, uid, cm, esc };
})();
