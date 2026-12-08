/* =====================================================================================================================
 * js/escritorio-sozinho.js — [314ª rodada, 31/10/2026] TELA INICIAL DOS PROGRAMAS DE ESCRITÓRIO "SÓ ELES" (window.EscritorioSozinho).
 *
 * Pedido verbatim: "Na exportação de uma versão do app (acessível pelo cabeçalho em '❓', pelo botão 'Exportar versão do app'), todos os
 * programas de escritório devem poder ser exportados fazendo parte do app ou individualmente (separado do restante do app) a suíte de
 * programas pode ser feita com qualquer agrupamento deles."
 *
 * Usada pela versão "🪟 Só os programas de escritório" gerada pelo exportador (js/exportar-app.js › _gerarEscritorio): um index.html próprio,
 * sem o cabeçalho nem nada do app, que carrega só os programas escolhidos (window.ESCRITORIO_PROGRAMAS = ['documento', 'planilha', 'placa',
 * 'imagem', 'anotador'] em qualquer combinação) e esta tela inicial com um botão para cada um.
 *  • 📝 Documento / 📊 Planilha / 🪧 Placa / 🖼️ Imagem — o editor de conteúdo (EditorConteudo) só com as abas escolhidas; 💾 Salvar e 📂 Abrir
 *    numa biblioteca deste navegador (localStorage 'escritorioDocs314'), ⬇ PNG, ⬇ .json (o documento inteiro, para reabrir) e 🖨️ Imprimir.
 *  • 🗒️ Anotador — o bloco de notas (os-anotador.js), em janela própria, com os documentos neste navegador.
 * Funciona sozinho, em file:/// e offline, sem o resto do app.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LS = 'escritorioDocs314';
  const PROG = {
    documento: { icone: '📝', nome: 'Documento', d: 'Processador de texto: estilos, listas, tabelas, imagens e formas.' },
    planilha: { icone: '📊', nome: 'Planilha', d: 'Células com fórmulas, mesclagem e impressão.' },
    placa: { icone: '✏️', nome: 'Desenho', d: 'Como o Draw: formas, setas e textos clicando na folha, células com mesclagem e placas prontas.' },   /* [350ª] o antigo "Placa" */
    imagem: { icone: '🖼️', nome: 'Imagem', d: 'Uma imagem do dispositivo ocupando a folha.' },
    anotador: { icone: '🗒️', nome: 'Anotador', d: 'Texto simples, como o bloco de notas.' },
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lista = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]') || []; } catch (e) { return []; } };
  const gravar = (l) => { try { localStorage.setItem(LS, JSON.stringify(l)); return true; } catch (e) { alert('Não foi possível guardar (espaço do navegador cheio?).'); return false; } };
  function baixar(nome, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
  const programas = () => { const p = Array.isArray(window.ESCRITORIO_PROGRAMAS) ? window.ESCRITORIO_PROGRAMAS : Object.keys(PROG); return p.filter((k) => PROG[k] && (k !== 'anotador' || (window.Anotador && Anotador.abrir)) && (k === 'anotador' || window.EditorConteudo)); };

  function abrirEditor(modo, doc) {
    /* [350ª] programas separados com a janela de arquivos do SO (js/os-simulators/app-office-core/escritorio-apps-350.js) */
    if (window.EscritorioApps350 && !doc) { EscritorioApps350.abrirApp(modo === 'placa' ? 'desenho' : modo); return; }
    const EC = window.EditorConteudo; if (!EC) return;
    const abas = programas().filter((k) => k !== 'anotador'); let atual = doc ? { id: doc.id, nome: doc.nome } : { id: null, nome: PROG[modo] ? PROG[modo].nome : 'Documento' };
    EC.abrir({ titulo: atual.nome, envelope: doc ? doc.env : null, modo, abas, largura: 0.21, altura: 0.297, acoes: [
      { rotulo: '💾 Salvar', titulo: 'Guardar neste navegador', fn: (env, gerar, ui) => { const n = window.prompt('Nome do documento:', atual.nome); if (!n) return; const l = lista(); atual.nome = n; if (!atual.id) atual.id = 'd' + Date.now().toString(36); const i = l.findIndex((x) => x.id === atual.id); const reg = { id: atual.id, nome: n, env, em: new Date().toISOString() }; if (i >= 0) l[i] = reg; else l.push(reg); if (gravar(l)) ui.msg('Guardado: ' + n, true); } },
      { rotulo: '📂 Abrir', titulo: 'Abrir um documento guardado neste navegador', fn: (env, gerar, ui) => { escolher((d) => { ui.fechar(); abrirEditor(d.env && d.env.modo || modo, d); }); } },
      { rotulo: '⬇ PNG', titulo: 'Baixar a folha como imagem', fn: async (env, gerar) => { const R = await gerar(env.folha.resolucao); const b = await (await fetch(R.dataUrl || R)).blob(); baixar((atual.nome || 'documento') + '.png', b); } },
      { rotulo: '⬇ .json', titulo: 'Baixar o documento inteiro (reabre igual pelo 📂 → arquivo)', fn: (env) => baixar((atual.nome || 'documento') + '.escritorio.json', new Blob([JSON.stringify({ formato: 'escritorio-catalogacao', nome: atual.nome, env })], { type: 'application/json' })) },
      { rotulo: '🖨️', titulo: 'Imprimir (pelo navegador)', fn: async (env, gerar) => { const R = await gerar(env.folha.resolucao); const url = R.dataUrl || R; const w = window.open('', '_blank'); if (!w) return; w.document.write('<img src="' + url + '" style="width:100%" onload="setTimeout(function(){print()},200)">'); w.document.close(); } },
    ] });
  }
  function escolher(cb) {
    const l = lista(), f = document.createElement('div'); f.className = 'esz-fundo';
    f.innerHTML = '<div class="esz-dlg"><h3>📂 Abrir</h3>' + (l.length ? l.map((d) => '<div class="esz-lin"><button data-ab="' + esc(d.id) + '">' + esc(d.nome) + '</button><small>' + esc((d.em || '').slice(0, 16).replace('T', ' ')) + '</small><button data-ex="' + esc(d.id) + '" title="Excluir">🗑️</button></div>').join('') : '<p>Nada guardado neste navegador.</p>')
      + '<p><button data-arq>📁 Abrir um arquivo .json…</button> <button data-x>Fechar</button></p></div>';
    document.body.appendChild(f);
    f.querySelector('[data-x]').onclick = () => f.remove();
    f.querySelectorAll('[data-ab]').forEach((b) => { b.onclick = () => { const d = l.find((x) => x.id === b.dataset.ab); f.remove(); if (d) cb(d); }; });
    f.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => { if (!confirm('Excluir este documento?')) return; gravar(l.filter((x) => x.id !== b.dataset.ex)); f.remove(); escolher(cb); }; });
    f.querySelector('[data-arq]').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const a = i.files && i.files[0]; if (!a) return; try { const j = JSON.parse(await a.text()); if (!j.env) throw new Error('não é um documento do Escritório'); f.remove(); cb({ id: null, nome: j.nome || a.name, env: j.env }); } catch (e) { alert('Não consegui abrir: ' + e.message); } }; i.click(); };
  }
  function css() {
    if (document.getElementById('esz-css')) return; const s = document.createElement('style'); s.id = 'esz-css';
    s.textContent = 'body.esz{margin:0;min-height:100vh;background:#eef2f7;font:14px "Segoe UI",system-ui,sans-serif;color:#1d2330}.esz-topo{padding:22px 24px 8px}.esz-topo h1{margin:0;font-size:22px}.esz-topo p{margin:4px 0 0;color:#475569}'
      + '.esz-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;padding:14px 24px 24px}.esz-prog{display:flex;flex-direction:column;gap:6px;align-items:flex-start;text-align:left;padding:16px;border:1px solid #cdd6e3;border-radius:12px;background:#fff;cursor:pointer;font:inherit;color:inherit;box-shadow:0 2px 6px rgba(15,23,42,.06)}'
      + '.esz-prog:hover{border-color:#2563eb;box-shadow:0 4px 14px rgba(37,99,235,.18)}.esz-prog .i{font-size:30px}.esz-prog b{font-size:16px}.esz-prog small{color:#64748b}'
      + '.esz-fundo{position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:100100}.esz-dlg{background:#fff;border-radius:12px;padding:16px 18px;min-width:min(420px,92vw);max-height:80vh;overflow:auto}.esz-lin{display:flex;gap:8px;align-items:center;margin:4px 0}.esz-lin button[data-ab]{flex:1;text-align:left}'
      + '@media (max-width:520px){.esz-grade{padding:12px 16px}.esz-topo{padding:16px 16px 4px}}';
    document.head.appendChild(s);
  }
  function montar(raiz) {
    css(); document.body.classList.add('esz');
    const ps = programas();
    raiz.innerHTML = '<div class="esz-topo"><h1>🏢 Escritório</h1><p>Programas desta versão: ' + ps.map((k) => PROG[k].icone + ' ' + PROG[k].nome).join(' · ') + '. Os documentos ficam guardados neste navegador (💾 Salvar) ou em arquivos (⬇ .json).</p></div>'
      + '<div class="esz-grade">' + (window.EscritorioApps350 ? '<button type="button" class="esz-prog" data-p="__abrir"><span class="i">📂</span><b>Abrir um arquivo…</b><small>Todos os documentos guardados neste navegador, com pastas e tipos.</small></button>' : '') + ps.map((k) => '<button type="button" class="esz-prog" data-p="' + k + '"><span class="i">' + PROG[k].icone + '</span><b>' + PROG[k].nome + '</b><small>' + PROG[k].d + '</small></button>').join('') + '</div>';
    raiz.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { const k = b.dataset.p; if (k === '__abrir') EscritorioApps350.escolherEAbrir(); else if (k === 'anotador') window.Anotador.abrir({}); else abrirEditor(k); }; });
  }
  window.EscritorioSozinho = { montar, abrirEditor, PROG, programas };
  if (window.ESCRITORIO_SOZINHO) { const go = () => montar(document.getElementById('escritorio') || document.body); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); }
})();
