/* js/lista-objetos-modelos.js — [336ª] "📊 Objetos e modelos": a lista de objetos do app com a quantidade de tipos/modelos de cada um,
 * DENTRO do app e sempre atualizada (window.ListaObjetosModelos).
 *
 * Pedido (verbatim): "A lista que você apresentou na rodada 334 deve ficar acessível em algum lugar do app que fale sobre os objetos. Deve
 * ser dinâmica para ir se atualizando conforme vai se criando novos objetos ou tipos."
 *
 *   • ONDE: botão "📊 Objetos e modelos" na barra de "Acessar modelos" (a tela que lista os objetos e os modelos) e na Documentação do app
 *     (área 🪑 Objetos, item "📊 Lista de objetos e quantidade de modelos", com o botão para abrir). API: ListaObjetosModelos.abrir().
 *   • DINÂMICA: a lista é montada na hora a partir dos registros do próprio app — os objetos detalhados (cada modelo do campo "Modelo"),
 *     Porta e Janela (cada tipo do campo "Tipo") e os demais objetos do catálogo (1 modelo cada). Objeto ou modelo novo (de uma rodada nova,
 *     de um script ou importado) entra sozinho; com a janela aberta, ela se refaz quando os registros mudam.
 *   • Busca, ordem (mais modelos / nome), filtro (todos / só os que têm modelos), clique numa linha mostra os nomes dos modelos, 📖 abre a
 *     documentação do objeto e "⬇️ Baixar .md" baixa a lista no mesmo formato da 334ª.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function nomeDe(t) {
    try { const d = window.ObjDocs && ObjDocs.dados(t); if (d && d.nome) return d.nome; } catch (e) { /* ignora */ }
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG[t]; if (R && R.rotulo) return R.rotulo;
    const X = window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t]; if (X && X.label) return X.label;
    try { if (window.Mapping && Mapping._labelForObjectType) return Mapping._labelForObjectType(t) || t; } catch (e) { /* ignora */ }
    return t;
  }
  /** a lista, na hora: [{ chave, nome, n, modelos:[rótulos], origem }] */
  function montar() {
    const out = [], vistos = new Set(), REG = (window.ObjDet && ObjDet.REG) || {};
    Object.keys(REG).forEach((t) => { const ms = REG[t].modelos || {}; const k = Object.keys(ms); out.push({ chave: t, nome: nomeDe(t), n: Math.max(1, k.length), modelos: k.map((x) => (ms[x] && ms[x].rotulo) || x), origem: 'modelos' }); vistos.add(t); });
    const tipos = (o) => Object.keys(o || {}).filter((k) => !/^__/.test(k) && o[k] && typeof o[k] === 'object');
    if (window.DOOR_TYPES) { const k = tipos(DOOR_TYPES); out.push({ chave: 'porta', nome: 'Porta', n: k.length, modelos: k.map((x) => DOOR_TYPES[x].label || x), origem: 'tipos' }); vistos.add('porta'); }
    if (window.WINDOW_TYPES) { const k = tipos(WINDOW_TYPES); out.push({ chave: 'janela', nome: 'Janela', n: k.length, modelos: k.map((x) => WINDOW_TYPES[x].label || x), origem: 'tipos' }); vistos.add('janela'); }
    Object.keys(window.OBJECT3D_PROFILES || {}).forEach((t) => { if (vistos.has(t) || /^_/.test(t)) return; vistos.add(t); out.push({ chave: t, nome: nomeDe(t), n: 1, modelos: [], origem: 'catalogo' }); });
    return out;
  }
  const assinatura = () => { const R = (window.ObjDet && ObjDet.REG) || {}; let n = 0; Object.keys(R).forEach((t) => { n += Object.keys(R[t].modelos || {}).length; }); return Object.keys(R).length + ':' + n + ':' + Object.keys(window.OBJECT3D_PROFILES || {}).length + ':' + Object.keys(window.DOOR_TYPES || {}).length + ':' + Object.keys(window.WINDOW_TYPES || {}).length; };

  function markdown(lista) {
    const L = lista.slice().sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt')), tot = L.reduce((s, x) => s + x.n, 0), d = new Date();
    const v = (window.Utils && Utils.APP_VERSION) || '';
    return '# Objetos do app e quantidade de tipos/modelos\n\nContagem feita no app' + (v ? ' na versão ' + v : '') + ' (' + d.toLocaleDateString('pt-BR') + '): **' + L.length + ' objetos** e **' + tot + ' tipos/modelos** no total.\n\n'
      + '- Com 2 ou mais tipos/modelos: ' + L.filter((x) => x.n >= 2).length + ' objetos.\n- Com 1 modelo só: ' + L.filter((x) => x.n < 2).length + ' objetos.\n\nPorta e Janela contam os tipos do campo "Tipo"; os demais, os modelos do campo "Modelo".\n\n'
      + '| # | Objeto | Chave | Tipos/modelos |\n|---:|---|---|---:|\n' + L.map((x, i) => '| ' + (i + 1) + ' | ' + x.nome.replace(/\|/g, '/') + ' | `' + x.chave + '` | ' + x.n + ' |').join('\n') + '\n';
  }

  let jan = null, ass = '';
  function abrir() {
    if (jan) { jan.remove(); jan = null; }
    jan = document.createElement('div'); jan.className = 'lom336';
    jan.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:2147483100;width:min(760px,96vw);height:min(80vh,760px);display:flex;flex-direction:column;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.6);font:13px system-ui';
    jan.innerHTML = '<div class="lom-cab" style="display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move"><b style="flex:1">📊 Objetos e modelos</b><button type="button" class="btn secondary sm lom-md" title="Baixa a lista em Markdown (.md)">⬇️ Baixar .md</button><button type="button" class="icon-btn sm lom-x" title="Fechar">✕</button></div>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 12px"><input type="search" class="lom-busca" placeholder="Buscar objeto, chave ou modelo…" style="flex:1 1 220px;min-width:160px;padding:6px 9px;border-radius:8px;border:1px solid var(--border,#3a4250);background:var(--bg,#11141a);color:inherit">'
      + '<select class="lom-ordem" title="Ordem" style="flex:0 0 190px;width:190px"><option value="n">Mais modelos primeiro</option><option value="nome">Nome (A–Z)</option></select>'
      + '<select class="lom-filtro" title="Quais objetos" style="flex:0 0 210px;width:210px"><option value="todos">Todos do catálogo</option><option value="varios">Só com 2 ou mais modelos</option><option value="um">Só com 1 modelo</option></select></div>'
      + '<div class="lom-tot" style="padding:0 12px 6px;font-size:12.5px;opacity:.85"></div><div class="lom-lista" style="flex:1;overflow:auto;padding:0 12px 10px"></div>';
    document.body.appendChild(jan);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.lom-cab')); } catch (e) { /* ignora */ }
    jan.addEventListener('pointerdown', (e) => e.stopPropagation()); jan.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fechar(); } e.stopPropagation(); });
    jan.querySelector('.lom-x').onclick = fechar;
    jan.querySelector('.lom-md').onclick = () => { const txt = markdown(montar()), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/markdown' })); a.download = 'objetos-quantidade-de-modelos.md'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
    ['.lom-busca', '.lom-ordem', '.lom-filtro'].forEach((s) => jan.querySelector(s).addEventListener('input', render));
    ass = ''; render();
    const iv = setInterval(() => { if (!jan || !jan.isConnected) { clearInterval(iv); return; } if (assinatura() !== ass) render(); }, 2000);   /* objetos/modelos novos entram sozinhos */
  }
  function fechar() { if (jan) { jan.remove(); jan = null; } }
  function render() {
    if (!jan) return; ass = assinatura();
    const todos = montar(), q = norm(jan.querySelector('.lom-busca').value), ord = jan.querySelector('.lom-ordem').value, fil = jan.querySelector('.lom-filtro').value;
    let L = todos.filter((x) => (fil === 'varios' ? x.n >= 2 : fil === 'um' ? x.n < 2 : true));
    if (q) L = L.filter((x) => norm(x.nome + ' ' + x.chave + ' ' + x.modelos.join(' ')).indexOf(q) >= 0);
    L.sort(ord === 'nome' ? (a, b) => a.nome.localeCompare(b.nome, 'pt') : (a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt'));
    const tot = todos.reduce((s, x) => s + x.n, 0);
    jan.querySelector('.lom-tot').innerHTML = '<b>' + todos.length + ' objetos</b> e <b>' + tot + ' tipos/modelos</b> no total · ' + todos.filter((x) => x.n >= 2).length + ' com 2 ou mais · ' + todos.filter((x) => x.n < 2).length + ' com 1 só' + (L.length !== todos.length ? ' · mostrando ' + L.length : '') + '<br><span style="opacity:.75">Porta e Janela contam os tipos do campo "Tipo"; os demais, os modelos do campo "Modelo". A lista se atualiza sozinha quando entram objetos ou modelos novos.</span>';
    const temDoc = (t) => { try { return !!(window.ObjDocs && ObjDocs.dados(t)); } catch (e) { return false; } };
    jan.querySelector('.lom-lista').innerHTML = '<table style="width:100%;border-collapse:collapse"><thead><tr style="text-align:left;opacity:.75;font-size:12px"><th style="width:42px;text-align:right;padding:4px 6px">#</th><th style="padding:4px 6px">Objeto</th><th style="padding:4px 6px">Chave</th><th style="width:70px;text-align:right;padding:4px 6px">Modelos</th><th style="width:34px"></th></tr></thead><tbody>'
      + L.map((x, i) => '<tr class="lom-l" data-k="' + esc(x.chave) + '" style="border-top:1px solid rgba(127,127,127,.18);cursor:' + (x.modelos.length ? 'pointer' : 'default') + '"><td style="text-align:right;padding:4px 6px;opacity:.7">' + (i + 1) + '</td><td style="padding:4px 6px">' + esc(x.nome) + (x.modelos.length ? ' <span style="opacity:.5">▸</span>' : '') + '</td><td style="padding:4px 6px"><code style="font-size:11.5px">' + esc(x.chave) + '</code></td><td style="text-align:right;padding:4px 6px;font-weight:700">' + x.n + '</td><td>' + (temDoc(x.chave) ? '<button type="button" class="icon-btn sm lom-doc" title="Documentação deste objeto">📖</button>' : '') + '</td></tr>'
        + '<tr class="lom-mods" data-k="' + esc(x.chave) + '" style="display:none"><td></td><td colspan="4" style="padding:2px 6px 8px;font-size:12px;opacity:.85">' + x.modelos.map((m) => '• ' + esc(m)).join('<br>') + '</td></tr>').join('')
      + '</tbody></table>';
    jan.querySelectorAll('.lom-l').forEach((tr) => tr.addEventListener('click', (e) => {
      const k = tr.dataset.k;
      if (e.target.closest('.lom-doc')) { try { window.ObjDocs && ObjDocs.abrir(k); } catch (er) { /* ignora */ } return; }
      const m = jan.querySelector('.lom-mods[data-k="' + CSS.escape(k) + '"]'); if (m && m.textContent.trim()) m.style.display = m.style.display === 'none' ? '' : 'none';
    }));
  }

  /* botão em "Acessar modelos" (a barra da lista/galeria de objetos) */
  setInterval(() => {
    document.querySelectorAll('.modelos3d-toolbar').forEach((bar) => {
      if (bar.querySelector('.lom336-btn')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm lom336-btn'; b.textContent = '📊 Objetos e modelos'; b.title = 'Lista de todos os objetos do app com a quantidade de tipos/modelos de cada um (sempre atualizada)';
      b.onclick = abrir; const sw = bar.querySelector('.gm-modo'); if (sw) bar.insertBefore(b, sw); else bar.appendChild(b);
    });
  }, 900);
  /* item na Documentação do app (área Objetos), com botão que abre a lista */
  (function doc() {
    const INV = window.DOC_APP_INVENTARIO; if (!INV || !Array.isArray(INV.itens)) return;
    INV.itens.unshift({ k: 'objetos:lista-336', area: 'objetos', grupo: '📊 Visão geral', sub: '', tipo: 'secao', id: 'lista-objetos-336', rotulo: '📊 Lista de objetos e quantidade de modelos',
      desc: 'Todos os objetos do app com a quantidade de tipos/modelos de cada um (Porta e Janela contam os tipos; os demais, os modelos). A lista é montada na hora, então objetos e modelos novos aparecem sozinhos. Abra pelo botão abaixo ou em "Acessar modelos" › 📊 Objetos e modelos; dá para buscar, ordenar, ver os nomes dos modelos e baixar em .md.',
      render: '<button type="button" class="btn sm lom336-doc" style="pointer-events:auto" onclick="window.ListaObjetosModelos && ListaObjetosModelos.abrir()">📊 Abrir a lista</button>' });   /* a área de render da documentação não recebe cliques; este botão sim */
  })();
  window.ListaObjetosModelos = { abrir, fechar, montar, markdown };
})();
