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

  /* [364ª C] "No arquivo .md, não deve ser '…' (indicando continuidade da lista), mas sim listar todos os tipos, para que se saiba quais são." —
     além da tabela de objetos, cada objeto ganha a lista de TODOS os seus tipos/modelos (os de modelo único aparecem com o próprio nome). */
  const ordenar = (lista) => lista.slice().sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt'));
  const semReticencias = (t) => String(t).replace(/\s*…\s*/g, ' etc. ').replace(/ etc\. ([—)])/g, ' etc. $1').replace(/\s+/g, ' ').trim();
  const tiposDe = (x) => (x.modelos.length ? x.modelos : [x.nome + ' (modelo único)']);
  function markdownCompleto(lista, soObjetos) {
    const L = ordenar(lista); let md = markdown(lista);
    if (soObjetos) return md;
    md += '\n## Todos os tipos/modelos, objeto por objeto\n\n';
    L.forEach((x, i) => { md += '### ' + (i + 1) + '. ' + x.nome.replace(/\|/g, '/') + ' (`' + x.chave + '`) — ' + x.n + (x.n === 1 ? ' tipo/modelo' : ' tipos/modelos') + '\n\n' + tiposDe(x).map((m, j) => (j + 1) + '. ' + m).join('\n') + '\n\n'; });
    return md;
  }
  function textoCompleto(lista, soObjetos) {
    const L = ordenar(lista), tot = L.reduce((s, x) => s + x.n, 0), v = (window.Utils && Utils.APP_VERSION) || '';
    let t = 'OBJETOS DO APP E QUANTIDADE DE TIPOS/MODELOS\n' + 'Contagem feita no app' + (v ? ' na versão ' + v : '') + ' (' + new Date().toLocaleDateString('pt-BR') + '): ' + L.length + ' objetos e ' + tot + ' tipos/modelos no total.\n'
      + 'Porta e Janela contam os tipos do campo "Tipo"; os demais, os modelos do campo "Modelo".\n\n';
    L.forEach((x, i) => { t += (i + 1) + '. ' + x.nome + ' [' + x.chave + '] — ' + x.n + (x.n === 1 ? ' tipo/modelo' : ' tipos/modelos') + '\n'; if (!soObjetos) t += tiposDe(x).map((m, j) => '     ' + (j + 1) + ') ' + m).join('\n') + '\n'; });
    return t;
  }
  /* janelinha "⬇️ Baixar": .md | .txt (alternam, como no 👁️ Ver lista simples), o que entra, prévia e baixar/copiar */
  let jb = null;
  function abrirBaixar() {
    if (jb) { jb.remove(); jb = null; return; }
    const st = { fmt: 'md', so: false };
    jb = document.createElement('div'); jb.className = 'lom364-baixar';
    jb.style.cssText = 'position:fixed;left:50%;top:110px;transform:translateX(-50%);z-index:2147483150;width:min(560px,94vw);max-height:72vh;display:flex;flex-direction:column;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid #60a5fa;border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.6);font:13px system-ui';
    jb.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250)"><b style="flex:1">⬇️ Baixar a lista</b><button type="button" class="icon-btn sm" data-x title="Fechar">✕</button></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 12px"><span>Formato:</span><span style="display:inline-flex"><button type="button" class="btn sm" data-f="md" style="border-radius:8px 0 0 8px">.md</button><button type="button" class="btn secondary sm" data-f="txt" style="border-radius:0 8px 8px 0">.txt</button></span>'
      + '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-so> só a lista de objetos (sem os tipos)</label></div>'
      + '<pre data-prev style="flex:1;min-height:160px;margin:0 12px;padding:8px;overflow:auto;background:var(--bg,#11141a);border:1px solid var(--border,#3a4250);border-radius:8px;font:11.5px ui-monospace,Consolas,monospace;white-space:pre-wrap"></pre>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;padding:10px 12px"><span data-info style="flex:1;opacity:.75;font-size:12px;align-self:center"></span><button type="button" class="btn secondary sm" data-cp>📋 Copiar</button><button type="button" class="btn sm" data-dl>⬇️ Baixar</button></div>';
    document.body.appendChild(jb);
    jb.addEventListener('pointerdown', (e) => e.stopPropagation()); jb.addEventListener('keydown', (e) => { if (e.key === 'Escape') { jb.remove(); jb = null; } e.stopPropagation(); });
    const texto = () => { const L = montar().map((x) => Object.assign({}, x, { nome: semReticencias(x.nome), modelos: x.modelos.map(semReticencias) })); return st.fmt === 'md' ? markdownCompleto(L, st.so) : textoCompleto(L, st.so); };
    const pintar = () => { jb.querySelectorAll('[data-f]').forEach((b) => b.className = 'btn ' + (b.dataset.f === st.fmt ? '' : 'secondary ') + 'sm'); const t = texto(); jb.querySelector('[data-prev]').textContent = t; jb.querySelector('[data-info]').textContent = t.split('\n').length + ' linhas · ' + Math.round(t.length / 1024) + ' KB'; };
    jb.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) { jb.remove(); jb = null; return; }
      const f = e.target.closest('[data-f]'); if (f) { st.fmt = f.dataset.f; pintar(); return; }
      if (e.target.closest('[data-cp]')) { try { navigator.clipboard.writeText(texto()); Utils.toast('📋 Lista copiada.'); } catch (er) { /* ignora */ } return; }
      if (e.target.closest('[data-dl]')) { const t = texto(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: st.fmt === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' })); a.download = 'objetos-e-tipos-do-app.' + st.fmt; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    });
    jb.querySelector('[data-so]').addEventListener('change', (e) => { st.so = e.target.checked; pintar(); });
    pintar();
  }

  let jan = null, ass = '';
  function abrir() {
    if (jan) { jan.remove(); jan = null; }
    jan = document.createElement('div'); jan.className = 'lom336';
    jan.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:2147483100;width:min(760px,96vw);height:min(80vh,760px);display:flex;flex-direction:column;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.6);font:13px system-ui';
    jan.innerHTML = '<div class="lom-cab" style="display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move"><b style="flex:1">📊 Objetos e modelos</b><button type="button" class="btn secondary sm lom-md" title="Baixar a lista (.md ou .txt), com todos os tipos de cada objeto">⬇️ Baixar</button><button type="button" class="icon-btn sm lom-x" title="Fechar">✕</button></div>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 12px"><input type="search" class="lom-busca" placeholder="Buscar objeto, chave ou modelo…" style="flex:1 1 220px;min-width:160px;padding:6px 9px;border-radius:8px;border:1px solid var(--border,#3a4250);background:var(--bg,#11141a);color:inherit">'
      + '<select class="lom-vista" title="Uma linha por objeto ou uma linha por tipo/modelo" style="flex:0 0 200px;width:200px"><option value="obj">Por objeto</option><option value="tipos">Tipo a tipo (todos, um por linha)</option></select><select class="lom-ordem" title="Ordem" style="flex:0 0 190px;width:190px"><option value="n">Mais modelos primeiro</option><option value="nome">Nome (A–Z)</option></select>'
      + '<select class="lom-filtro" title="Quais objetos" style="flex:0 0 210px;width:210px"><option value="todos">Todos do catálogo</option><option value="varios">Só com 2 ou mais modelos</option><option value="um">Só com 1 modelo</option></select></div>'
      + '<div class="lom-tot" style="padding:0 12px 6px;font-size:12.5px;opacity:.85"></div><div class="lom-lista" style="flex:1;overflow:auto;padding:0 12px 10px"></div>';
    document.body.appendChild(jan);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.lom-cab')); } catch (e) { /* ignora */ }
    jan.addEventListener('pointerdown', (e) => e.stopPropagation()); jan.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fechar(); } e.stopPropagation(); });
    jan.querySelector('.lom-x').onclick = fechar;
    jan.querySelector('.lom-md').onclick = abrirBaixar;
    ['.lom-busca', '.lom-vista', '.lom-ordem', '.lom-filtro'].forEach((s) => jan.querySelector(s).addEventListener('input', render));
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
    /* [364ª C] "deve ser possível listar os tipos um a um não simplesmente, por exemplo, o objeto 'Animal' (que tem 42 tipos/modelos), mas sim os 42 tipos" */
    if (jan.querySelector('.lom-vista').value === 'tipos') {
      const linhas = []; L.forEach((x) => tiposDe(x).forEach((m, j) => { if (!q || norm(x.nome + ' ' + x.chave + ' ' + m).indexOf(q) >= 0) linhas.push({ x, m, j }); }));
      jan.querySelector('.lom-tot').insertAdjacentHTML('beforeend', '<br><b>' + linhas.length + '</b> tipos/modelos listados um a um.');
      jan.querySelector('.lom-lista').innerHTML = '<table style="width:100%;border-collapse:collapse"><thead><tr style="text-align:left;opacity:.75;font-size:12px"><th style="width:52px;text-align:right;padding:4px 6px">#</th><th style="padding:4px 6px">Tipo/modelo</th><th style="padding:4px 6px">Objeto</th><th style="padding:4px 6px">Chave</th></tr></thead><tbody>'
        + linhas.map((l, i) => '<tr style="border-top:1px solid rgba(127,127,127,.18)"><td style="text-align:right;padding:3px 6px;opacity:.7">' + (i + 1) + '</td><td style="padding:3px 6px">' + esc(l.m) + '</td><td style="padding:3px 6px;opacity:.85">' + esc(l.x.nome) + ' <span style="opacity:.55">(' + (l.j + 1) + '/' + l.x.n + ')</span></td><td style="padding:3px 6px"><code style="font-size:11px">' + esc(l.x.chave) + '</code></td></tr>').join('') + '</tbody></table>';
      return;
    }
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
  window.ListaObjetosModelos = { abrir, fechar, montar, markdown, markdownCompleto, textoCompleto, abrirBaixar, contagem: () => { const L = montar(); return { objetos: L.length, tipos: L.reduce((s, x) => s + x.n, 0), lista: L, versao: (window.Utils && Utils.APP_VERSION) || '', quando: new Date() }; } };
})();
