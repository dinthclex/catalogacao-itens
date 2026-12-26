/* js/construtor-arvore-365.js — [365ª rodada, lote 9] 🧩 CONSTRUTOR DE EXTENSÕES: ÁRVORE DE ESCOLHAS VISUAL E LINKS DO BOTÃO "SOLICITAR SERVIÇO"
 * (window.ArvoreEscolhas365)
 *
 * Pedidos literais (365ª):
 *  • "na última etapa da prévia, no botão 'Solicitar serviço', ao se clicar nele, vai para o link 'https://exemplo.invalid/servico-1'. Deve
 *    ser possível editar esses link, colocar um link direto ou relativo, apenas poder editar o link que serve de direcionamento ao se clicar
 *    nesses botão (o botão 'Solicitar serviço')."
 *  • "Na aba 'Passos', no campo 'Modelo', quando está selecionado 'Dois eixos', verifique se as listas (na aba 'Listas') podem ser editadas
 *    de acordo com essa sistemática de dois eixos. [...] Deve ter algum jeito simples de manipular toda a árvore de escolhas. Pesquise sobre
 *    isso e faça algum jeito visual, intuitivo e interativo para poder definir na janela 'Construtor de extensões'. Assim, não haverá
 *    problema de ordem e de opções."
 *
 * O que faz:
 *  • Aba 🌳 Árvore no construtor: a árvore inteira do que a pessoa escolhe no assistente, no modelo escolhido.
 *      – 📍 Onde (vem do mapa): resumo só de leitura (prédios, ambientes, postos) — os nomes se trocam em 🚪 Ambientes / ✏️ Nomes.
 *      – 🧾 O quê: no modelo DOIS EIXOS é o catálogo de serviços (Área › Categoria › Serviço); no CLÁSSICO são as listas da
 *        Especificação (Lista › Problema, com os tipos de equipamento que usam cada lista).
 *      – ➕ Passos a mais (Passo › Opção).
 *    Cada ramo: ▸ recolher, ⠿ arrastar (antes / depois / para dentro — só no mesmo nível, para a árvore não ficar torta), nome editável na
 *    própria linha, ＋ filho, ⧉ duplicar, ↑ ↓ e 🗑. Enter cria o irmão de baixo; Backspace num nome vazio apaga; Ctrl+↑/↓ move; Ctrl+Z
 *    desfaz. Filtro, expandir/recolher tudo, nomes repetidos em amarelo e vazios em vermelho, e o caminho do que está em foco
 *    ("o assistente mostra: TI › Hardware › Computador não liga").
 *    A árvore é a fonte enquanto se edita (um ramo novo ainda sem filhos não some); o catálogo/listas do construtor são refeitos dela.
 *  • Aba 🔘 Botões: "🔗 Link do botão 'Solicitar serviço'" — um link para todos (opcional) e um por serviço (pelo nome do serviço), direto
 *    (https://…) ou relativo (/index.pl?Action=…, ../servico/1, ?id=3), resolvido a partir da página onde o assistente está aberto;
 *    {titulo} no link vira o nome do serviço. Na prévia, o ✏️ ao lado do botão edita o link daquele serviço na hora.
 */
(function () {
  'use strict';
  if (window.ArvoreEscolhas365) return;
  const CE = () => window.ConstrutorExtensoes349;
  const C = () => CE() && CE()._C;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const guardar = () => { try { CE().guardar(); } catch (e) { /* ignora */ } };

  /* ---------- modelo: árvore { t, f:[...] } ⇄ configuração do construtor ---------- */
  const st = { aberto: {}, filtro: '', hist: [], foco: null, texto: false };
  function deCatalogo(lin) {
    const raiz = [];
    (lin || []).forEach((l) => { const p = String(l).split('>').map((x) => x.trim()); if (p.length < 3) return; const cam = [p[0], p[1], p.slice(2).join(' > ')]; let nivel = raiz; cam.forEach((t, i) => { let n = nivel.find((x) => x.t === t); if (!n || i === 2) { n = { t, f: [] }; nivel.push(n); } nivel = n.f; }); });
    return raiz;
  }
  const paraCatalogo = (arv) => { const out = []; arv.forEach((a) => a.f.forEach((c) => c.f.forEach((s) => { if (a.t.trim() && c.t.trim() && s.t.trim()) out.push(a.t.trim() + ' > ' + c.t.trim() + ' > ' + s.t.trim()); }))); return out; };
  function arvore() {
    const c = C(); if (!c) return null;
    const A = c.arvore365 = c.arvore365 || {};
    if (!Array.isArray(A.eixos) || paraCatalogo(A.eixos).join('\n') !== (c.catalogo || []).join('\n')) A.eixos = deCatalogo(c.catalogo);   /* editado como texto: refaz da lista */
    return A;
  }
  function listasClassico() {
    const c = C(), G = (CE() && CE().GRUPOS) || [];
    const chaves = G.map((g) => g[0]).concat(Object.keys(c.especificacao || {}).filter((k) => !G.some((g) => g[0] === k)));
    return chaves.map((k) => ({ k, t: c.nomesEspec[k] || (G.find((g) => g[0] === k) || [0, k])[1], fab: G.some((g) => g[0] === k), f: (c.especificacao[k] || []).map((x) => ({ t: x[0], pista: x[1] })) }));
  }
  /* nós da seção (o que a árvore mostra) */
  function secoes() {
    const c = C(), eix = c.modelo === 'eixos', A = arvore();
    const s = [];
    if (eix) s.push({ id: 'oque', titulo: '🧾 O quê — catálogo de serviços', niveis: [c.passos.area || 'Área responsável', c.passos.categoria || 'Categoria', c.passos.item || 'Serviço / Ativo'], raiz: A.eixos, novo: 'Nova área' });
    else s.push({ id: 'espec', titulo: '🧾 O quê — listas da "' + esc(c.passos.espec || 'Categoria') + '" (uma por tipo de equipamento)', niveis: ['Lista', c.passos.espec || 'Problema'], raiz: listasClassico(), novo: 'Nova lista' });
    s.push({ id: 'extras', titulo: '➕ Passos a mais', niveis: ['Passo', 'Opção'], raiz: (c.extras || []).map((x) => ({ t: x.nome, id: x.id, dica: x.dica, f: x.opcoes.map((o) => ({ t: o, f: [] })) })), novo: 'Novo passo' });
    return s;
  }
  /* devolve a seção editada para a configuração */
  function gravarSecao(id, raiz) {
    const c = C(); if (!c) return;
    if (id === 'oque') { c.arvore365.eixos = raiz; c.catalogo = paraCatalogo(raiz); }
    else if (id === 'espec') {
      const pis = (CE() && CE().pistasDe) || (() => ''), velhas = c.especificacao || {}, novo = {}, nomes = {};
      raiz.forEach((L) => { let k = L.k; if (!k) { k = 'lista' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); L.k = k; } const ant = velhas[k] || []; novo[k] = L.f.filter((x) => x.t.trim()).map((x) => { const a = ant.find((y) => y[0] === x.t.trim()); return [x.t.trim(), x.pista || (a ? a[1] : pis(x.t))]; }); if (!L.fab) nomes[k] = L.t; else if (L.t !== ((CE().GRUPOS.find((g) => g[0] === k) || [])[1])) nomes[k] = L.t; });
      Object.keys(c.grupoTipo || {}).forEach((t) => { if (!novo[c.grupoTipo[t]]) delete c.grupoTipo[t]; });
      c.especificacao = novo; c.nomesEspec = nomes;
    } else if (id === 'extras') {
      c.extras = raiz.map((x, i) => ({ id: x.id || 'e' + Date.now().toString(36) + i, nome: x.t || 'Passo', dica: x.dica || '', opcoes: x.f.map((o) => o.t.trim()).filter(Boolean) })).filter((x) => x.opcoes.length || x.nome);
      const ids = c.extras.map((x) => x.id); c.ordemOque = (c.ordemOque || []).filter((k) => !/^e/.test(k) || ids.includes(k) || ['espec', 'servico', 'area', 'categoria', 'item'].includes(k));
    }
    guardar();
  }

  /* o tipo de equipamento → lista de fábrica (o mesmo do assistente, extensao-requisitar-servicos/js/assistente-requisitar.js) */
  const GRUPO_TIPO = { pc: 'pc', notebook: 'pc', servidor: 'pc', monitor: 'monitor', impressora: 'impressora', projetor: 'projetor', switch: 'rede', roteador: 'rede', rack: 'rede', telefone: 'telefone', camera: 'outro', nobreak: 'outro', outro: 'outro' };
  /* ---------- desenho ---------- */
  function contar(n) { return n.f && n.f.length ? n.f.reduce((s, x) => s + 1 + contar(x), 0) : 0; }
  function folhas(n) { return n.f && n.f.length ? n.f.reduce((s, x) => s + folhas(x), 0) : 1; }
  function bate(n) { if (!st.filtro) return true; return norm(n.t).includes(norm(st.filtro)) || (n.f || []).some(bate); }
  function linhaNo(sec, n, cam, irm) {
    const nivel = cam.length - 1, max = sec.niveis.length - 1, chave = sec.id + ':' + cam.join('.'), temF = nivel < max, ab = st.filtro ? true : st.aberto[chave] !== false && (st.aberto[chave] || nivel === 0 && sec.raiz.length <= 3 || nivel > 0);
    if (!bate(n)) return '';
    const rep = irm.filter((x) => norm(x.t) === norm(n.t)).length > 1, vazio = !String(n.t).trim();
    const nf = (n.f || []).length;
    let h = '<div class="av-no' + (rep ? ' av-rep' : '') + (vazio ? ' av-vazio' : '') + '" data-avs="' + sec.id + '" data-avp="' + cam.join('.') + '" draggable="true" style="--n:' + nivel + '">'
      + '<span class="av-seta" data-avx="seta" title="' + (temF ? 'Recolher / expandir' : '') + '">' + (temF ? (ab ? '▾' : '▸') : '•') + '</span>'
      + '<span class="av-alca" title="Arraste para mudar a ordem ou levar para outro ramo do mesmo nível">⠿</span>'
      + '<span class="av-niv">' + esc(sec.niveis[nivel]) + '</span>'
      + '<input class="av-t" data-avx="nome" value="' + esc(n.t) + '" placeholder="(sem nome)" title="' + (rep ? 'Nome repetido neste ramo' : vazio ? 'Sem nome: não vai para o assistente' : 'Clique para renomear. Enter: novo item abaixo') + '">'
      + (temF ? '<span class="av-qt" title="itens dentro">' + nf + (nivel === 0 && max === 2 ? ' · ' + folhas(n) + ' folha(s)' : '') + '</span>' : '')
      + (sec.id === 'espec' && nivel === 0 ? chipsTipos(n) : '')
      + '<span class="av-bts">' + (temF ? '<button type="button" data-avx="filho" title="Acrescentar ' + esc(sec.niveis[nivel + 1]) + ' dentro">＋</button>' : '') + '<button type="button" data-avx="dup" title="Duplicar">⧉</button><button type="button" data-avx="sobe" title="Subir (Ctrl+↑)">↑</button><button type="button" data-avx="desce" title="Descer (Ctrl+↓)">↓</button><button type="button" data-avx="tira" title="Excluir' + (nf ? ' (com ' + contar(n) + ' item(ns) dentro)' : '') + '">🗑</button></span></div>';
    if (temF && ab) h += (n.f || []).map((x, i) => linhaNo(sec, x, cam.concat(i), n.f)).join('');
    return h;
  }
  function chipsTipos(L) {
    const c = C(), T = (window.InventarioRede342 && InventarioRede342.TIPOS) || [], R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {};
    const GT = GRUPO_TIPO;
    const usa = T.filter((t) => (c.grupoTipo[t] || GT[t] || 'outro') === L.k);
    return '<details class="av-tipos" title="Tipos de equipamento que usam esta lista"><summary>' + (usa.length ? usa.length + ' tipo(s)' : 'nenhum tipo') + '</summary><div>' + T.map((t) => '<label><input type="checkbox" data-avtipo="' + esc(t) + '"' + (usa.includes(t) ? ' checked' : '') + '> ' + esc(R[t] || t) + '</label>').join('') + '</div></details>';
  }
  function resumoOnde() {
    const c = C(), m = (window.MapView && MapView._map) || null, U = c.usar || {};
    let pr = 0, sa = 0, me = 0;
    try { const ob = (m && m.objects) || []; pr = new Set(ob.map((o) => o.predio).filter(Boolean)).size || (m && m.predios ? m.predios.length : 0); sa = ob.filter((o) => /^(sala|ambiente|comodo)/.test(o.tipo || '')).length; me = ob.filter((o) => /mesa|bancada|posto/.test(o.tipo || '')).length; } catch (e) { /* ignora */ }
    const P = c.passos, cam = [c.institutos && c.institutos.length > 1 ? P.campus : null, P.instituto || 'Unidade', P.predio, U.posto !== false ? P.sala : null, U.posto !== false && U.mesa !== false ? P.mesa : null].filter(Boolean);
    return '<div class="av-sec"><div class="av-cab">📍 Onde — vem do mapa aberto <span class="dica">(só leitura aqui: os nomes se trocam em 🚪 Ambientes e ✏️ Nomes; os passos em 🧭 Passos)</span></div><div class="av-onde">' + cam.map((x) => '<span>' + esc(x) + '</span>').join('<i>›</i>') + '</div>'
      + '<div class="dica">' + (m ? esc(m.nome || 'mapa') + ': ' + (pr ? pr + ' prédio(s) · ' : '') + (sa ? sa + ' ambiente(s) · ' : '') + (me ? me + ' posto(s)/mesa(s)' : '') : 'abra um mapa') + '</div></div>';
  }
  function html() {
    const c = C(); if (!c) return '';
    const S = secoes(), eix = c.modelo === 'eixos';
    return '<div class="av365"><div class="cartao" style="background:rgba(106,169,255,.08)"><b>🌳 Árvore de escolhas — modelo ' + (eix ? 'dois eixos' : 'clássico') + '</b><div class="dica" style="margin:2px 0 0">Tudo o que a pessoa escolhe no assistente, na ordem em que aparece. Arraste ⠿ para reordenar ou levar a outro ramo do mesmo nível; renomeie na própria linha; ＋ acrescenta dentro; Enter cria o próximo; Ctrl+Z desfaz. A prévia ao lado muda na hora. O modelo se troca em 🧭 Passos.</div></div>'
      + '<div class="linha av-barra"><input type="search" data-avx="filtro" placeholder="🔍 Filtrar" value="' + esc(st.filtro) + '" style="flex:1;min-width:120px"><button type="button" class="btn secondary sm" data-avx="abrir-tudo" title="Expandir tudo">⊞</button><button type="button" class="btn secondary sm" data-avx="fechar-tudo" title="Recolher tudo">⊟</button><button type="button" class="btn secondary sm" data-avx="desfazer" title="Desfazer (Ctrl+Z)"' + (st.hist.length ? '' : ' disabled') + '>↶ Desfazer</button><button type="button" class="btn secondary sm" data-avx="texto" title="Ver/editar o O quê como texto (uma linha por caminho)">📝 Como texto</button></div>'
      + resumoOnde()
      + S.map((s) => '<div class="av-sec" data-avsec="' + s.id + '"><div class="av-cab">' + s.titulo + ' <span class="dica">' + s.niveis.map(esc).join(' › ') + '</span></div>'
        + (st.texto && s.id !== 'extras' ? '<textarea class="av-txt" data-avtxt="' + s.id + '" spellcheck="false" style="min-height:160px">' + esc(s.id === 'oque' ? (c.catalogo || []).join('\n') : s.raiz.map((L) => '# ' + L.t + '\n' + L.f.map((x) => x.t).join('\n')).join('\n')) + '</textarea><div class="dica">' + (s.id === 'oque' ? 'Uma linha por serviço: Área &gt; Categoria &gt; Serviço.' : '"# Nome da lista" abre uma lista; as linhas de baixo são os problemas dela.') + '</div>'
          : '<div class="av-arv" data-avraiz="' + s.id + '">' + (s.raiz.length ? s.raiz.map((n, i) => linhaNo(s, n, [i], s.raiz)).join('') : '<div class="dica">(vazio)</div>') + '<div class="av-fim" data-avs="' + s.id + '" data-avp="fim" title="Solte aqui para mandar para o fim"></div></div>'
          + '<div class="linha"><button type="button" class="btn secondary sm" data-avx="raiz" data-avs="' + s.id + '">＋ ' + esc(s.niveis[0]) + '</button>' + (s.id === 'oque' ? '<button type="button" class="btn secondary sm" data-avx="fabrica" data-avs="oque" title="Volta ao catálogo de fábrica">↺ Catálogo de fábrica</button>' : s.id === 'espec' ? '<button type="button" class="btn secondary sm" data-avx="fabrica" data-avs="espec" title="Volta às listas de fábrica">↺ Listas de fábrica</button>' : '') + '</div>')
        + '</div>').join('')
      + '<div class="av-caminho" data-avcam="1">Clique num item para ver o caminho que a pessoa faz no assistente.</div></div>';
  }

  /* ---------- edição ---------- */
  function noDe(sec, cam) { let n = null, lista = sec.raiz; cam.forEach((i) => { n = lista[i]; lista = n ? n.f : []; }); return n; }
  function paiDe(sec, cam) { return cam.length === 1 ? sec.raiz : noDe(sec, cam.slice(0, -1)).f; }
  function lembrar() { const c = C(); st.hist.push(JSON.stringify({ catalogo: c.catalogo, especificacao: c.especificacao, nomesEspec: c.nomesEspec, grupoTipo: c.grupoTipo, extras: c.extras, eixos: c.arvore365 && c.arvore365.eixos })); if (st.hist.length > 60) st.hist.shift(); }
  function desfazer() { const s = st.hist.pop(); if (!s) return; const o = JSON.parse(s), c = C(); c.catalogo = o.catalogo; c.especificacao = o.especificacao; c.nomesEspec = o.nomesEspec; c.grupoTipo = o.grupoTipo; c.extras = o.extras; c.arvore365 = { eixos: o.eixos }; guardar(); }
  function secPorId(id) { return secoes().find((s) => s.id === id); }
  function redesenhar(cp, foco) {
    const arv = cp.querySelector('.av365'); if (!arv) return; const top = cp.scrollTop;
    const tmp = document.createElement('div'); tmp.innerHTML = html(); arv.replaceWith(tmp.firstChild); cp.scrollTop = top;
    if (foco) { const i = cp.querySelector('.av-no[data-avs="' + foco[0] + '"][data-avp="' + foco[1] + '"] .av-t'); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* ignora */ } mostrarCaminho(cp, i.closest('.av-no')); } }
  }
  function novoNo(sec, nivel) { const max = sec.niveis.length - 1, t = nivel === 0 ? sec.novo : 'Novo ' + String(sec.niveis[nivel]).toLowerCase(); const n = { t, f: [] }; if (sec.id === 'oque' && nivel < max) { let p = n; for (let k = nivel + 1; k <= max; k++) { const q = { t: k === max ? 'Novo serviço' : 'Nova categoria', f: [] }; p.f.push(q); p = q; } } if (sec.id === 'extras' && nivel === 0) n.f = [{ t: 'Opção 1', f: [] }, { t: 'Opção 2', f: [] }]; return n; }
  function acao(cp, x, linha, ev) {
    const sid = linha ? linha.dataset.avs : null, sec = sid ? secPorId(sid) : null, cam = linha && linha.dataset.avp && linha.dataset.avp !== 'fim' ? linha.dataset.avp.split('.').map(Number) : null;
    if (x === 'seta' && cam) { const k = sid + ':' + cam.join('.'); const ab = linha.querySelector('.av-seta').textContent === '▾'; st.aberto[k] = !ab; redesenhar(cp); return; }
    if (x === 'abrir-tudo' || x === 'fechar-tudo') { const v = x === 'abrir-tudo'; secoes().forEach((s) => { const per = (L, c) => L.forEach((n, i) => { const cc = c.concat(i); st.aberto[s.id + ':' + cc.join('.')] = v; per(n.f || [], cc); }); per(s.raiz, []); }); redesenhar(cp); return; }
    if (x === 'desfazer') { desfazer(); redesenhar(cp); return; }
    if (x === 'texto') { st.texto = !st.texto; redesenhar(cp); return; }
    if (x === 'fabrica') { if (!window.confirm(sid === 'oque' ? 'Voltar ao catálogo de serviços de fábrica?' : 'Voltar às listas de fábrica?')) return; lembrar(); const c = C(); if (sid === 'oque') { c.catalogo = (CE().CATALOGO_PAD || []).slice(); c.arvore365 = {}; } else { c.especificacao = JSON.parse(JSON.stringify(CE().ESPEC_PAD || {})); c.nomesEspec = {}; } guardar(); redesenhar(cp); return; }
    if (x === 'raiz') { const s = secPorId(ev.target.dataset.avs); lembrar(); s.raiz.push(novoNo(s, 0)); gravarSecao(s.id, s.raiz); const p = String(s.raiz.length - 1); st.aberto[s.id + ':' + p] = true; redesenhar(cp, [s.id, p]); const i = cp.querySelector('.av-no[data-avs="' + s.id + '"][data-avp="' + p + '"] .av-t'); if (i) i.select(); return; }
    if (!sec || !cam) return;
    const irm = paiDe(sec, cam), i = cam[cam.length - 1], n = irm[i];
    if (x === 'filho') { lembrar(); n.f = n.f || []; n.f.push(novoNo(sec, cam.length)); st.aberto[sid + ':' + cam.join('.')] = true; gravarSecao(sid, sec.raiz); redesenhar(cp, [sid, cam.concat(n.f.length - 1).join('.')]); const e = cp.querySelector('.av-no[data-avs="' + sid + '"][data-avp="' + cam.concat(n.f.length - 1).join('.') + '"] .av-t'); if (e) e.select(); }
    else if (x === 'dup') { lembrar(); const d = JSON.parse(JSON.stringify(n)); d.t = n.t + ' (cópia)'; delete d.k; delete d.id; delete d.fab; irm.splice(i + 1, 0, d); gravarSecao(sid, sec.raiz); redesenhar(cp, [sid, cam.slice(0, -1).concat(i + 1).join('.')]); }
    else if (x === 'sobe' || x === 'desce') { const j = x === 'sobe' ? i - 1 : i + 1; if (j < 0 || j >= irm.length) return; lembrar(); irm.splice(i, 1); irm.splice(j, 0, n); gravarSecao(sid, sec.raiz); redesenhar(cp, [sid, cam.slice(0, -1).concat(j).join('.')]); }
    else if (x === 'tira') { const q = contar(n); if (q && !window.confirm('Excluir "' + n.t + '" e ' + q + ' item(ns) dentro?')) return; if (sid === 'espec' && n.fab && !window.confirm('"' + n.t + '" é uma lista de fábrica (usada por tipos de equipamento). Excluir mesmo assim?')) return; lembrar(); irm.splice(i, 1); gravarSecao(sid, sec.raiz); redesenhar(cp, irm.length ? [sid, cam.slice(0, -1).concat(Math.max(0, i - 1)).join('.')] : null); }
  }
  function mostrarCaminho(cp, linha) {
    const out = cp.querySelector('[data-avcam]'); if (!out || !linha) return; const c = C(), sid = linha.dataset.avs, sec = secPorId(sid); if (!sec || linha.dataset.avp === 'fim') return;
    const cam = linha.dataset.avp.split('.').map(Number), nomes = []; let L = sec.raiz; cam.forEach((i) => { const n = L[i]; if (n) { nomes.push(n.t || '(sem nome)'); L = n.f || []; } });
    const P = c.passos, onde = [P.instituto, P.predio, c.usar.posto !== false ? P.sala : null, c.usar.posto !== false && c.usar.mesa !== false ? P.mesa : null].filter(Boolean);
    out.innerHTML = '<b>No assistente:</b> 📍 ' + onde.map(esc).join(' › ') + ' <i>›</i> ' + (sid === 'espec' ? '<span title="a lista vem do tipo do equipamento escolhido">(' + esc(nomes[0]) + ')</span> › ' + esc(nomes[1] || '…') : sid === 'extras' ? '… › ' + esc(nomes[0]) + ': ' + esc(nomes[1] || '…') : nomes.map((x) => '<b>' + esc(x) + '</b>').join(' › ')) + (c.usar.servico !== false ? ' › ' + esc(P.servico || 'Serviço') : '') + ' › ' + esc(P.descricao || 'Descrição');
  }
  function ligar(cp) {
    if (!C()) return; arvore();
    cp.addEventListener('click', (e) => { const b = e.target.closest('[data-avx]'); if (!b || b.tagName === 'INPUT') { const l = e.target.closest('.av-no'); if (l) mostrarCaminho(cp, l); return; } e.stopPropagation(); acao(cp, b.dataset.avx, b.closest('.av-no'), e); });
    cp.addEventListener('focusin', (e) => { const l = e.target.closest && e.target.closest('.av-no'); if (l) mostrarCaminho(cp, l); });
    cp.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.avx === 'filtro') { e.stopPropagation(); st.filtro = t.value; const pos = t.selectionStart; redesenhar(cp); const f = cp.querySelector('[data-avx="filtro"]'); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (er) { /* ignora */ } } return; }
      if (t.dataset.avx === 'nome') { e.stopPropagation(); const l = t.closest('.av-no'), sec = secPorId(l.dataset.avs), cam = l.dataset.avp.split('.').map(Number), n = noDe(sec, cam); if (!n) return; if (!st._editando || st._editando !== l.dataset.avs + l.dataset.avp) { lembrar(); st._editando = l.dataset.avs + l.dataset.avp; } n.t = t.value; gravarSecao(sec.id, sec.raiz); l.classList.toggle('av-vazio', !t.value.trim()); mostrarCaminho(cp, l); return; }
      if (t.dataset.avtxt) { e.stopPropagation(); const c = C(); if (t.dataset.avtxt === 'oque') { c.catalogo = t.value.split('\n').map((x) => x.trim()).filter((x) => x.split('>').length >= 3); c.arvore365 = {}; arvore(); guardar(); } else { const L = []; t.value.split('\n').forEach((x) => { x = x.trim(); if (!x) return; if (/^#/.test(x)) { const nome = x.replace(/^#\s*/, ''), velho = listasClassico().find((y) => y.t === nome); L.push({ k: velho && velho.k, fab: velho && velho.fab, t: nome, f: [] }); } else if (L.length) L[L.length - 1].f.push({ t: x }); }); gravarSecao('espec', L); } }
    }, true);
    cp.addEventListener('change', (e) => { const t = e.target; if (t.dataset.avtipo) { e.stopPropagation(); const l = t.closest('.av-no'), sec = secPorId('espec'), L = noDe(sec, l.dataset.avp.split('.').map(Number)); lembrar(); const c = C(); const tp = t.dataset.avtipo; if (t.checked) c.grupoTipo[tp] = L.k; else { delete c.grupoTipo[tp]; if ((GRUPO_TIPO[tp] || 'outro') === L.k) c.grupoTipo[tp] = L.k === 'outro' ? 'pc' : 'outro'; } guardar(); const sm = l.querySelector('.av-tipos summary'); if (sm) { const q = l.querySelectorAll('[data-avtipo]:checked').length; sm.textContent = q ? q + ' tipo(s)' : 'nenhum tipo'; } } if (t.dataset.avx === 'nome') st._editando = null; }, true);
    cp.addEventListener('keydown', (e) => {
      const t = e.target;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && t.closest && t.closest('.av365') && !t.dataset.avtxt) { e.preventDefault(); desfazer(); redesenhar(cp); return; }
      if (t.dataset.avx !== 'nome') return; const l = t.closest('.av-no'), sid = l.dataset.avs, cam = l.dataset.avp.split('.').map(Number), sec = secPorId(sid), irm = paiDe(sec, cam), i = cam[cam.length - 1];
      if (e.key === 'Enter') { e.preventDefault(); lembrar(); irm.splice(i + 1, 0, novoNo(sec, cam.length - 1)); gravarSecao(sid, sec.raiz); const p = cam.slice(0, -1).concat(i + 1).join('.'); redesenhar(cp, [sid, p]); const n2 = cp.querySelector('.av-no[data-avs="' + sid + '"][data-avp="' + p + '"] .av-t'); if (n2) n2.select(); }
      else if (e.key === 'Backspace' && !t.value && !(irm[i].f || []).length) { e.preventDefault(); lembrar(); irm.splice(i, 1); gravarSecao(sid, sec.raiz); redesenhar(cp, irm.length ? [sid, cam.slice(0, -1).concat(Math.max(0, i - 1)).join('.')] : null); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); acao(cp, e.key === 'ArrowUp' ? 'sobe' : 'desce', l, e); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const todas = [...cp.querySelectorAll('.av-t')], k = todas.indexOf(t) + (e.key === 'ArrowDown' ? 1 : -1); if (todas[k]) todas[k].focus(); }
      else if (e.key === 'Escape') t.blur();
    }, true);
    /* arrastar: antes / depois / dentro, só no mesmo nível */
    let arr = null;
    cp.addEventListener('dragstart', (e) => { const l = e.target.closest && e.target.closest('.av-no'); if (!l || e.target.tagName === 'INPUT') return; arr = { s: l.dataset.avs, c: l.dataset.avp.split('.').map(Number) }; l.classList.add('av-arrasta'); try { e.dataTransfer.setData('text/plain', l.dataset.avp); e.dataTransfer.effectAllowed = 'move'; } catch (er) { /* ignora */ } });
    cp.addEventListener('dragend', () => { arr = null; cp.querySelectorAll('.av-arrasta,.av-antes,.av-depois,.av-dentro').forEach((x) => x.classList.remove('av-arrasta', 'av-antes', 'av-depois', 'av-dentro')); });
    const alvo = (e) => {
      const l = e.target.closest && e.target.closest('.av-no,.av-fim'); if (!arr || !l || l.dataset.avs !== arr.s) return null;
      if (l.dataset.avp === 'fim') return arr.c.length === 1 ? { l, modo: 'fim' } : null;
      const c = l.dataset.avp.split('.').map(Number), r = l.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
      if (c.length === arr.c.length) { if (c.join('.') === arr.c.join('.')) return null; return { l, c, modo: y < 0.5 ? 'antes' : 'depois' }; }
      if (c.length === arr.c.length - 1) return { l, c, modo: 'dentro' };   /* solta num ramo do nível de cima: vai para dentro dele */
      return null;
    };
    cp.addEventListener('dragover', (e) => { const a = alvo(e); cp.querySelectorAll('.av-antes,.av-depois,.av-dentro').forEach((x) => x.classList.remove('av-antes', 'av-depois', 'av-dentro')); if (!a) return; e.preventDefault(); a.l.classList.add(a.modo === 'fim' ? 'av-depois' : 'av-' + a.modo); });
    cp.addEventListener('drop', (e) => {
      const a = alvo(e); if (!a) return; e.preventDefault(); const sec = secPorId(arr.s), de = paiDe(sec, arr.c), n = de[arr.c[arr.c.length - 1]]; lembrar();
      de.splice(arr.c[arr.c.length - 1], 1, null);   /* marca o lugar velho (os índices do alvo continuam valendo) */
      let para, pos;
      if (a.modo === 'fim') { para = sec.raiz; pos = para.length; }
      else if (a.modo === 'dentro') { const p = noDe(sec, a.c); p.f = p.f || []; para = p.f; pos = para.length; st.aberto[arr.s + ':' + a.c.join('.')] = true; }
      else { para = paiDe(sec, a.c); pos = a.c[a.c.length - 1] + (a.modo === 'depois' ? 1 : 0); }
      para.splice(pos, 0, n); const k = de.indexOf(null); if (k >= 0) de.splice(k, 1);
      gravarSecao(arr.s, sec.raiz); const s0 = arr.s; arr = null; redesenhar(cp); const novo = [...cp.querySelectorAll('.av-no[data-avs="' + s0 + '"] .av-t')].find((x) => x.value === n.t); if (novo) { novo.closest('.av-no').classList.add('av-pisca'); mostrarCaminho(cp, novo.closest('.av-no')); }
    });
  }
  /* aba 📋 Listas: nada a ligar além do botão (o clique em [data-aba] já troca de aba) */
  function ligarListas() { /* reservado */ }

  /* ---------- 🔗 links do botão "Solicitar serviço" (aba 🔘 Botões) ---------- */
  const BASE_EXEMPLO = 'https://chamados.exemplo/otrs/customer.pl?Action=CustomerTicketMessage';
  function resolver(u, titulo) { u = String(u || '').replace(/\{titulo\}/g, encodeURIComponent(titulo || 'Serviço')); if (/^\s*(javascript|data|vbscript):/i.test(u)) return '⚠ link não permitido'; try { return new URL(u, BASE_EXEMPLO).href; } catch (e) { return '⚠ link inválido'; } }
  const links = () => { const c = C(); c.links = c.links && typeof c.links === 'object' ? c.links : {}; c.links.padrao = c.links.padrao || ''; c.links.porServico = Array.isArray(c.links.porServico) ? c.links.porServico : []; return c.links; };
  function htmlLinks() {
    const L = links(), prev = (CE() && CE().SERVICOS_PREVIA) || [];
    const linha = (x, i) => '<div class="lk-l"><input type="text" data-lkt="' + i + '" value="' + esc(x.titulo) + '" placeholder="Nome do serviço (como na página)" style="flex:1 1 180px"><input type="text" data-lku="' + i + '" value="' + esc(x.url) + '" placeholder="https://… ou /caminho ou ../servico/1" style="flex:2 1 220px"><button type="button" class="btn secondary sm" data-lkx="tira" data-i="' + i + '" title="Excluir: volta ao link da página">🗑</button><div class="dica" style="flex-basis:100%;margin:0 0 2px">→ ' + esc(x.url ? resolver(x.url, x.titulo) : '(link do próprio serviço na página)') + '</div></div>';
    return '<div class="lk365"><h4>🔗 Link do botão "Solicitar serviço"</h4><p class="dica">Por padrão, cada botão vai para o link do serviço na própria página do sistema de chamados (na prévia, links de exemplo). Aqui dá para trocar por um link <b>direto</b> (https://…) ou <b>relativo</b> (/otrs/customer.pl?Action=…, ../servico/1, ?id=3), que vale a partir da página onde o assistente está aberto. <b>{titulo}</b> no link vira o nome do serviço. Na prévia, o ✏️ ao lado do botão também edita.</p>'
      + '<label class="c"><span>Link para todos os serviços (vazio = o de cada serviço)</span><input type="text" data-lkp="1" value="' + esc(L.padrao) + '" placeholder="ex.: /otrs/customer.pl?Action=CustomerTicketMessage&amp;Assunto={titulo}"></label>' + (L.padrao ? '<div class="dica">→ ' + esc(resolver(L.padrao, 'Impressão')) + '</div>' : '')
      + '<div class="dica" style="margin-top:6px">Por serviço (vale mais que o de cima):</div>' + L.porServico.map(linha).join('')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-lkx="mais">＋ Link de um serviço</button>' + (prev.length ? '<button type="button" class="btn secondary sm" data-lkx="previa" title="Acrescenta uma linha para cada serviço de exemplo da prévia">＋ Os serviços da prévia</button>' : '') + '<button type="button" class="btn secondary sm" data-lkx="limpa" title="Todos os botões voltam ao link da página">↺ Restaurar os links da página</button></div>'
      + '<div class="dica">Exemplo de página usada para mostrar os relativos: ' + esc(BASE_EXEMPLO) + '</div></div>';
  }
  function ligarLinks(cp) {
    if (!C()) return; const box = document.createElement('div'); box.innerHTML = htmlLinks(); const sec = box.firstChild; cp.appendChild(sec);
    const refaz = () => { const n = document.createElement('div'); n.innerHTML = htmlLinks(); const novo = n.firstChild; const a = document.activeElement, sel = a && sec.contains(a) ? [a.dataset.lkt != null ? 'lkt' : a.dataset.lku != null ? 'lku' : 'lkp', a.dataset.lkt || a.dataset.lku || '1', a.selectionStart] : null; sec.innerHTML = novo.innerHTML; if (sel) { const i = sec.querySelector('[data-' + sel[0] + '="' + sel[1] + '"]'); if (i) { i.focus(); try { i.setSelectionRange(sel[2], sel[2]); } catch (e) { /* ignora */ } } } };
    sec.addEventListener('input', (e) => { const t = e.target, L = links(); e.stopPropagation(); if (t.dataset.lkp) L.padrao = t.value.trim(); else if (t.dataset.lkt != null) L.porServico[+t.dataset.lkt].titulo = t.value; else if (t.dataset.lku != null) L.porServico[+t.dataset.lku].url = t.value.trim(); else return; guardar(); clearTimeout(sec._t); sec._t = setTimeout(refaz, 400); });
    sec.addEventListener('click', (e) => { const b = e.target.closest('[data-lkx]'); if (!b) return; e.stopPropagation(); const L = links(), x = b.dataset.lkx; if (x === 'mais') L.porServico.push({ titulo: '', url: '' }); else if (x === 'tira') L.porServico.splice(+b.dataset.i, 1); else if (x === 'previa') ((CE() && CE().SERVICOS_PREVIA) || []).forEach((s) => { if (!L.porServico.some((y) => norm(y.titulo) === norm(s.titulo))) L.porServico.push({ titulo: s.titulo, url: s.url }); }); else if (x === 'limpa') { if (!window.confirm('Todos os botões "Solicitar serviço" voltam a usar o link da página?')) return; L.padrao = ''; L.porServico = []; } guardar(); refaz(); if (x === 'mais') { const i = sec.querySelector('[data-lkt="' + (L.porServico.length - 1) + '"]'); if (i) i.focus(); } });
  }
  /* ✏️ na prévia: o assistente pede para editar o link de um serviço */
  window.addEventListener('message', (ev) => {
    const m = ev.data; if (!m || m.rs365 !== 'link' || !C()) return;
    const fr = document.querySelector('iframe.ce349-previa'); if (!fr || ev.source !== fr.contentWindow) return;
    const L = links(), x = L.porServico.find((y) => norm(y.titulo) === norm(m.titulo));
    const v = window.prompt('Link do botão "' + (m.botao || 'Solicitar serviço') + '" do serviço "' + m.titulo + '"\n(direto https://… ou relativo /caminho, ../servico/1; vazio = o link da página)', x ? x.url : (L.padrao || m.url || ''));
    if (v == null) return; const u = v.trim();
    if (x) { if (u) x.url = u; else L.porServico.splice(L.porServico.indexOf(x), 1); } else if (u) L.porServico.push({ titulo: m.titulo, url: u });
    guardar(); try { if (CE().aba === 'botoes') CE().desenhar(); } catch (e) { /* ignora */ }
  });

  /* ---------- estilo ---------- */
  const css = document.createElement('style'); css.id = 'av365-css';
  css.textContent = '.av365 .av-sec{border:1px solid var(--border,#3a4250);border-radius:8px;padding:6px 8px;margin:8px 0}.av365 .av-cab{font-weight:700;margin-bottom:4px}.av365 .av-cab .dica{font-weight:400}'
    + '.av365 .av-onde{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.av365 .av-onde span{background:rgba(106,169,255,.14);border:1px solid rgba(106,169,255,.35);border-radius:12px;padding:1px 8px;font-size:12px}.av365 .av-onde i{opacity:.6;font-style:normal}'
    + '.av365 .av-no{display:flex;align-items:center;gap:4px;padding:1px 4px 1px calc(4px + var(--n) * 20px);border-radius:6px;position:relative;min-height:26px}.av365 .av-no:hover{background:rgba(255,255,255,.05)}.av365 .av-no:focus-within{background:rgba(106,169,255,.12)}'
    + '.av365 .av-no::before{content:"";position:absolute;left:calc(var(--n) * 20px - 8px);top:0;bottom:0;border-left:1px dashed rgba(154,164,178,.35)}.av365 .av-no[style*="--n:0"]::before{display:none}'
    + '.av365 .av-seta{width:16px;text-align:center;cursor:pointer;user-select:none;opacity:.85}.av365 .av-alca{cursor:grab;opacity:.55;user-select:none}.av365 .av-niv{font-size:10.5px;color:var(--text-dim,#9aa4b2);min-width:62px;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.av365 .av-t{flex:1;min-width:80px;background:transparent;border:1px solid transparent;border-radius:4px;color:inherit;padding:2px 5px;font:inherit}.av365 .av-t:hover{border-color:var(--border,#3a4250)}.av365 .av-t:focus{border-color:#6aa9ff;background:rgba(0,0,0,.15);outline:none}'
    + '.av365 .av-no[style*="--n:0"] .av-t{font-weight:700}.av365 .av-qt{font-size:11px;color:var(--text-dim,#9aa4b2);white-space:nowrap}'
    + '.av365 .av-bts{display:flex;gap:1px;opacity:.25;transition:opacity .12s}.av365 .av-no:hover .av-bts,.av365 .av-no:focus-within .av-bts{opacity:1}.av365 .av-bts button{background:transparent;border:0;color:inherit;cursor:pointer;padding:1px 4px;border-radius:4px;font-size:12px}.av365 .av-bts button:hover{background:rgba(255,255,255,.12)}'
    + '.av365 .av-rep .av-t{background:rgba(250,204,21,.18)}.av365 .av-vazio .av-t{background:rgba(239,68,68,.18)}'
    + '.av365 .av-arrasta{opacity:.4}.av365 .av-antes{box-shadow:inset 0 2px 0 #6aa9ff}.av365 .av-depois{box-shadow:inset 0 -2px 0 #6aa9ff}.av365 .av-dentro{background:rgba(106,169,255,.22)!important;outline:1px dashed #6aa9ff}.av365 .av-fim{height:8px}'
    + '@keyframes av365p{from{background:rgba(34,197,94,.45)}to{background:transparent}}.av365 .av-pisca{animation:av365p 1.2s ease-out}'
    + '.av365 .av-tipos{font-size:11px;position:relative}.av365 .av-tipos summary{cursor:pointer;color:var(--text-dim,#9aa4b2);white-space:nowrap}.av365 .av-tipos>div{position:absolute;right:0;z-index:5;background:var(--panel,#1e2430);border:1px solid var(--border,#3a4250);border-radius:6px;padding:6px;display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;min-width:260px;box-shadow:0 6px 20px rgba(0,0,0,.4)}.av365 .av-tipos label{display:flex;gap:4px;align-items:center;white-space:nowrap}'
    + '.av365 .av-caminho{position:sticky;bottom:0;background:var(--panel,#1e2430);border:1px solid var(--border,#3a4250);border-radius:8px;padding:6px 8px;font-size:12.5px;margin-top:6px}.av365 .av-caminho i{opacity:.6;font-style:normal}.av365 .av-txt{width:100%;box-sizing:border-box;font-family:monospace;font-size:12px}'
    + '.lk365 .lk-l{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}';
  (document.head || document.documentElement).appendChild(css);

  window.ArvoreEscolhas365 = { html, ligar, ligarLinks, ligarListas, deCatalogo, paraCatalogo, resolver, _st: st };
})();
