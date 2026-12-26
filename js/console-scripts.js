/* =====================================================================================================================
 * js/console-scripts.js — [253ª] janela "📜 Console de scripts" (API `app`, estilo bpy do Blender).
 *
 * Pedido (verbatim): "deve ser possível interagir com o app, por scripts. Não só nos botões do app, como também na cena. [...] Deve ser
 * possível criar todo o cenário, adicionando objetos à cena, modificando suas propriedades, adicionar/remover animações, tudo por script.
 * O app, os botões, o mapa, o cenário, os objetos, tudo deve ser scriptável."
 *
 * É o "Text Editor + Python Console" do Blender para a API `app` (js/core/AppRuntimeAPI.js):
 *   • editor de várias linhas (CodeMirror 5 já vendorizado, tema 'catalogo-dark'; sem ele, uma textarea) — Ctrl+Enter executa;
 *   • roda com app.run(código) → js/core/ScriptSandboxEngine.js: erro de sintaxe, erro de execução, Promise rejeitada e erro dentro de
 *     eventos/animações aparecem AQUI, em vermelho e com a linha do script (clique na linha para ir até ela no editor); o app não quebra;
 *   • saída de print()/console.* (inclusive o que os scripts imprimem depois, em eventos e temporizadores);
 *   • "Exemplos" prontos — o primeiro é o EQUIVALENTE ao script Python do Blender (cubo, esfera, material vermelho, print);
 *   • ⏹ Parar (animações e temporizadores dos scripts), scripts gravados no mapa (app.scripts.salvar/get), 📖 guia da API.
 * Onde abrir: botão 📜 no cabeçalho do Mapa 2D (#map-console-scripts), "📜 Console" no Ver em 3D (#v3d-console-scripts, também na aba
 * Ferramentas do "+"), Configurações 2D › 🎬 Scripts (#mc-console-scripts-btn) e por script: app.ui.console().
 * O texto do editor fica guardado só neste navegador (localStorage, conveniência); o que deve ficar no mapa vai por "💾 Salvar no mapa".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CH_COD = 'consoleScripts.codigo', CH_POS = 'consoleScripts.pos';
  const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: só não lembra */ } };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ------------------------------------------------------------------ exemplos ------------------------------------------------------------------ */
  const EXEMPLOS = [
    { id: 'blender', nome: 'Igual ao exemplo do Blender (cubo, esfera, material vermelho)', codigo: [
      '// Equivalente ao script Python do Blender de exemplo (bpy → app). Em JavaScript, tuplas viram [colchetes]',
      '// e argumentos nomeados viram um objeto { ... }.',
      '',
      '// 1. Opcional: limpar a cena atual (remover todos os objetos existentes)',
      '// Descomente as duas linhas abaixo se quiser começar com uma cena totalmente limpa',
      "// app.ops.object.select_all({ action: 'SELECT' });",
      '// app.ops.object.delete();',
      '',
      '// 2. Adicionar um Cubo e modificar suas propriedades',
      'app.ops.mesh.primitive_cube_add({ size: 2.0, location: [0, 0, 0] });',
      'const cube = app.context.active_object;   // pega a referência do objeto recém-criado',
      '',
      '// Modificando propriedades do Cubo',
      'cube.name = "MeuCuboCustomizado";',
      'cube.location.x = 4.0;                    // move no eixo X',
      'cube.rotation_euler = [0.5, 0.7, 0.0];    // rotação em radianos (X, Y, Z)',
      'cube.scale = [1.5, 0.8, 2.0];             // altera as dimensões/escala',
      '',
      '// 3. Adicionar uma Esfera UV e modificar propriedades',
      'app.ops.mesh.primitive_uv_sphere_add({ radius: 1.5, location: [-4, 2, 0] });',
      'const sphere = app.context.active_object;',
      'sphere.name = "MinhaEsferaMagica";',
      '',
      '// 4. Criar e aplicar um Material com Cor (Shader Principled BSDF)',
      'const material = app.data.materials.new("MaterialVermelhoVibrante");',
      'material.use_nodes = true;',
      'const bsdf = material.node_tree.nodes.get("Principled BSDF");',
      '',
      'if (bsdf) {',
      '  // Define a cor base como vermelho (RGBA)',
      "  bsdf.inputs['Base Color'].default_value = [0.9, 0.1, 0.1, 1.0];",
      '  // Ajusta a rugosidade (roughness) para deixar mais brilhante ou fosco',
      "  bsdf.inputs['Roughness'].default_value = 0.2;",
      '}',
      '',
      '// Aplicar o material criado ao Cubo (atalho: cube.setMaterial(material))',
      'if (cube.data.materials.length) {',
      '  cube.data.materials[0] = material;',
      '} else {',
      '  cube.data.materials.append(material);',
      '}',
      '',
      'print("Script executado com sucesso: Objetos criados e modificados!");',
    ].join('\n') },
    { id: 'catalogo', nome: 'Objetos do catálogo (mesa, cadeira, luminária…) e propriedades', codigo: [
      '// Qualquer tipo do catálogo (o mesmo da janela Objetos): app.ops.object.tipos("mesa") lista os tipos,',
      '// app.ops.object.modelos("mesa") os modelos de cada um.',
      'const mesa = app.ops.object.add("mesa", { location: [0, 3, 0], name: "Mesa do script" });',
      'const cadeira = app.ops.object.add("cadeira", { location: [0, 2.3, 0], rotation: [0, 0, Math.PI] });',
      'const lixeira = app.ops.object.add("lixeira_pedal", { location: [1.2, 3, 0] });',
      '',
      '// propriedades: as mesmas do painel do objeto (o title de cada campo mostra o caminho)',
      'mesa.setProperty("cor", "#8a6a4a");',
      'mesa.dimensions = [1.6, 0.8, 0.75];       // largura, profundidade, altura (m)',
      'print(mesa, mesa.dimensions, cadeira.getProperty("tipo"), lixeira.name);',
      'print("Ações disponíveis na lixeira:", lixeira.acoes());',
    ].join('\n') },
    { id: 'animacao', nome: 'Animações (tween e quadros-chave) — adicionar e remover', codigo: [
      'app.ops.mesh.primitive_cube_add({ size: 1, location: [0, 4, 0] });',
      'const c = app.context.active_object;',
      'c.name = "CuboAnimado";',
      '',
      '// tween: anima qualquer caminho numérico (ms); vaiVolta + repetir = vai e volta sem parar',
      "c.animate('rotation_euler.z', Math.PI * 2, 3000, { easing: 'linear', repetir: true });",
      "c.animate('location.z', 1.5, 1200, { easing: 'suave', vaiVolta: true, repetir: true });",
      '',
      '// quadros-chave (24 qps), gravados no mapa e tocados em laço',
      'app.ops.mesh.primitive_uv_sphere_add({ radius: 0.4, location: [2, 4, 0] });',
      'const s = app.context.active_object;',
      's.location = [2, 4, 0];  s.keyframe_insert("location", 1);',
      's.location = [2, 4, 2];  s.keyframe_insert("location", 24);',
      's.location = [2, 4, 0];  s.keyframe_insert("location", 48);',
      'print(s.animation);',
      '',
      '// remover depois de 6 s: para os tweens do cubo e apaga a ação da esfera',
      'depois(6000, () => { c.stop_animations(); s.animation_data_clear(); print("animações removidas"); });',
    ].join('\n') },
    { id: 'eventos', nome: 'Eventos (clique no 2D/3D, seleção, teclas)', codigo: [
      'app.ops.mesh.primitive_cylinder_add({ radius: 0.4, depth: 1.2, location: [-2, 4, 0] });',
      'const botao = app.context.active_object;',
      'botao.name = "BotaoDoScript";',
      'botao.cor = "#2e7dd7";',
      '',
      '// clique no objeto (Mapa 2D ou Ver em 3D): gira meia volta',
      "botao.on('click', (ev, obj) => {",
      "  obj.animate('rotation_euler.z', obj.rotation_euler.z + Math.PI, 600);",
      "  print('clicado no', ev.origem);",
      '});',
      "botao.on('select', () => print('selecionado'));",
      '',
      '// remover o evento: botao.off("click")',
      "print('Clique no cilindro azul. Eventos:', botao.eventos);",
    ].join('\n') },
    { id: 'botoes', nome: 'Botões da interface (app.ui.buttons — o caminho do title)', codigo: [
      '// Passe o mouse num botão: a linha 📜 do title mostra o caminho exato.',
      '// Lista dos botões com "script" no title ou no texto:',
      'print(app.ui.list("script").slice(0, 8).map((b) => b.chave));',
      '',
      '// Abre/fecha a janela 🎬 Scripts do modo em que você está (2D ou 3D):',
      'const id = app.context.mode === "3D" ? "v3d-scripts" : "map-scripts";',
      'const b = app.ui.buttons[id];',
      'print(b, "→", b.title);',
      'b.click();',
      'depois(1500, () => b.click());   // e fecha de novo',
    ].join('\n') },
    { id: 'cenario', nome: 'Cenário inteiro (paredes, porta, janela, móveis)', codigo: [
      '// Uma sala de 5 × 4 m com porta, janela e móveis — tudo vira 1 passo do Desfazer (Ctrl+Z).',
      'const H = 2.8;',
      'const p1 = app.ops.wall.add({ de: [0, 0], para: [5, 0], altura: H, name: "Parede sul" });',
      'app.ops.wall.add({ de: [5, 0], para: [5, 4], altura: H });',
      'const p3 = app.ops.wall.add({ de: [5, 4], para: [0, 4], altura: H });',
      'app.ops.wall.add({ de: [0, 4], para: [0, 0], altura: H });',
      'app.ops.door.add({ parede: p1, posicao: 1.0 });',
      'app.ops.window.add({ parede: p3, posicao: 2.5, largura: 1.5 });',
      'app.ops.object.add("mesa", { location: [2.5, 2, 0] });',
      'app.ops.object.add("cadeira", { location: [2.5, 1.4, 0] });',
      'app.ops.object.add("planta", { location: [4.5, 3.5, 0] });',
      'const piso = app.ops.mesh.primitive_plane_add({ size: 5, location: [2.5, 2, 0] });',
      'piso.dimensions = [5, 4, 0.01];',
      'piso.setMaterial(app.data.materials.new({ name: "Piso claro", color: "#d8cfc0", roughness: 0.8 }));',
      'print("Sala criada:", app.data.walls.length, "paredes,", app.data.objects.length, "objetos");',
    ].join('\n') },
    { id: 'erros', nome: 'Erros (o app não quebra: veja as linhas vermelhas)', codigo: [
      '// Cada erro aparece aqui com a linha do script; o app continua funcionando.',
      'print("antes do erro");',
      '',
      '// erro dentro de um temporizador (depois de 0,5 s):',
      'depois(500, () => { null.campo; });',
      '',
      '// Promise rejeitada sem catch:',
      'Promise.reject(new Error("rejeitada de propósito"));',
      '',
      '// erro em tempo de execução (para o script aqui):',
      'app.data.objects["Objeto que não existe"].location.x = 1;',
      'print("esta linha não roda");',
    ].join('\n') },
  ];

  /* ------------------------------------------------------------------ janela ------------------------------------------------------------------ */
  let raiz = null, cm = null, ta = null, saida = null, estado = null, rodando = false, linhaErro = null;
  const BOTOES = ['map-console-scripts', 'v3d-console-scripts'];
  function marcarBotoes() { const ab = !!(raiz && raiz.isConnected && !raiz.hidden); BOTOES.forEach((id) => document.querySelectorAll('#' + id).forEach((b) => b.classList.toggle('active', ab))); }

  function codigo() { return cm ? cm.getValue() : (ta ? ta.value : ''); }
  function definirCodigo(t) { if (!raiz) montar(); if (cm) { cm.setValue(t); cm.refresh(); } else ta.value = t; gravar(CH_COD, t); limparLinhaErro(); }
  function limparLinhaErro() { if (cm && linhaErro != null) { try { cm.removeLineClass(linhaErro, 'background', 'cscr-linha-erro'); } catch (e) { /* ignora */ } } linhaErro = null; }
  function irParaLinha(n) {
    if (!n) return;
    if (cm) { limparLinhaErro(); linhaErro = Math.max(0, n - 1); cm.addLineClass(linhaErro, 'background', 'cscr-linha-erro'); cm.setCursor({ line: linhaErro, ch: 0 }); cm.scrollIntoView({ line: linhaErro, ch: 0 }, 40); cm.focus(); return; }
    const ls = ta.value.split('\n'); let p = 0; for (let i = 0; i < n - 1 && i < ls.length; i++) p += ls[i].length + 1; ta.focus(); ta.setSelectionRange(p, p + (ls[n - 1] || '').length);
  }

  function linha(nivel, texto, script) {
    if (!saida) return;
    const d = document.createElement('div'); d.className = 'cscr-l cscr-' + nivel;
    const m = nivel === 'erro' && /\(linha (\d+)\)/.exec(texto);
    d.textContent = (nivel === 'erro' ? '✖ ' : nivel === 'aviso' ? '⚠ ' : nivel === 'eco' ? '› ' : nivel === 'ok' ? '✔ ' : '') + (script && script !== 'console' ? '[' + script + '] ' : '') + texto;
    if (m) { d.classList.add('cscr-clicavel'); d.title = 'Ir para a linha ' + m[1] + ' no editor'; d.addEventListener('click', () => irParaLinha(+m[1])); }
    const perto = saida.scrollHeight - saida.scrollTop - saida.clientHeight < 40;
    saida.appendChild(d); while (saida.childElementCount > 800) saida.firstElementChild.remove();
    if (perto) saida.scrollTop = saida.scrollHeight;
  }

  async function executar() {
    if (rodando) return; const cod = codigo(); if (!cod.trim()) return;
    if (!window.app || typeof app.run !== 'function') { linha('erro', 'A API de scripts (app) não carregou.'); return; }
    rodando = true; limparLinhaErro(); estado.textContent = '⏳ executando…';
    const primeira = cod.split('\n').find((l) => l.trim() && !/^\s*\/\//.test(l)) || cod.split('\n')[0];
    linha('eco', 'executar (' + cod.split('\n').length + ' linhas): ' + primeira.trim().slice(0, 90));
    let r = null;
    try { r = await app.run(cod, { nome: 'console' }); } catch (e) { linha('erro', String((e && e.message) || e)); }
    rodando = false;
    if (!r) { estado.textContent = '✖ falhou'; return; }
    if (r.ok) { estado.textContent = '✔ concluído em ' + r.ms + ' ms' + (r.valor !== undefined ? ' · valor: ' + fmt(r.valor) : ''); if (r.valor !== undefined) linha('ok', fmt(r.valor)); }
    else { estado.textContent = '✖ ' + (r.erro && r.erro.linha ? 'erro na linha ' + r.erro.linha : 'erro') + ' — o app continua normal'; if (r.erro && r.erro.linha) irParaLinha(r.erro.linha); }
  }
  const fmt = (v) => (window.ScriptSandboxEngine && ScriptSandboxEngine.formatarValor ? ScriptSandboxEngine.formatarValor(v) : String(v));

  function atualizarScriptsDoMapa() {
    const sel = raiz && raiz.querySelector('.cscr-mapa'); if (!sel) return;
    let lista = []; try { lista = window.app && app.scripts ? app.scripts.list() : []; } catch (e) { lista = []; }
    sel.innerHTML = '<option value="">📂 Scripts do mapa…</option>' + (lista.length ? lista.map((s) => '<option value="' + esc(s.nome) + '">' + esc(s.nome) + ' (' + s.linhas + ' linhas)</option>').join('') : '<option value="" disabled>(nenhum gravado neste mapa)</option>');
  }

  function montar() {
    if (raiz) return raiz;
    css();
    raiz = document.createElement('div'); raiz.className = 'cscr'; raiz.id = 'console-scripts'; raiz.hidden = true;
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'Console de scripts');
    raiz.innerHTML = `
      <div class="cscr-cab" title="Arraste para mover">
        <b>📜 Console de scripts</b>
        <select class="cscr-ex" id="cscr-exemplos" title="Exemplos prontos: escolha um para trocar o texto do editor">
          <option value="">💡 Exemplos…</option>${EXEMPLOS.map((e) => '<option value="' + e.id + '">' + esc(e.nome) + '</option>').join('')}
        </select>
        <span class="cscr-esp"></span>
        <button type="button" class="cscr-bt cscr-prim" id="cscr-executar" data-a="executar" title="Executar o script (Ctrl+Enter). O script inteiro vira 1 passo do Desfazer (Ctrl+Z)">▶ Executar</button>
        <button type="button" class="cscr-bt" id="cscr-parar" data-a="parar" title="Parar as animações (animate) e os temporizadores (depois/aCada) criados por scripts">⏹ Parar</button>
        <button type="button" class="cscr-bt" id="cscr-docs" data-a="docs" title="Guia da API de scripts (app.data, app.context, app.ops, app.ui, eventos, animações)">📖</button>
        <button type="button" class="cscr-bt" id="cscr-fechar" data-a="fechar" title="Fechar o Console de scripts (o texto continua guardado)">✕</button>
      </div>
      <div class="cscr-ed"><textarea spellcheck="false" autocomplete="off" wrap="off" aria-label="Código do script"></textarea></div>
      <div class="cscr-barra">
        <span class="cscr-estado">Ctrl+Enter executa · app.help() lista a API</span>
        <span class="cscr-esp"></span>
        <input class="cscr-nome" id="cscr-nome" type="text" placeholder="nome do script" title="Nome para gravar este script dentro do mapa aberto (app.scripts.salvar)">
        <button type="button" class="cscr-bt" id="cscr-salvar" data-a="salvar" title="Gravar este script no mapa aberto (vai junto ao exportar o mapa); rode depois com app.scripts.executar(nome)">💾 Salvar no mapa</button>
        <select class="cscr-mapa" id="cscr-mapa" title="Abrir no editor um script gravado neste mapa"></select>
        <button type="button" class="cscr-bt" id="cscr-limpar" data-a="limpar" title="Limpar a saída">🧹</button>
      </div>
      <div class="cscr-saida" aria-live="polite"></div>`;
    document.body.appendChild(raiz);
    ta = raiz.querySelector('textarea'); saida = raiz.querySelector('.cscr-saida'); estado = raiz.querySelector('.cscr-estado');
    ta.value = ler(CH_COD) || EXEMPLOS[0].codigo;
    if (window.CodeMirror && CodeMirror.fromTextArea) {
      try {
        cm = CodeMirror.fromTextArea(ta, { mode: 'javascript', lineNumbers: true, theme: 'catalogo-dark', indentUnit: 2, tabSize: 2, smartIndent: true, matchBrackets: true });
        cm.setSize('100%', '100%');
        cm.on('change', () => { gravar(CH_COD, cm.getValue()); limparLinhaErro(); });
        cm.setOption('extraKeys', { 'Ctrl-Enter': () => { executar(); }, 'Cmd-Enter': () => { executar(); } });
      } catch (e) { cm = null; }
    }
    if (!cm) ta.addEventListener('input', () => gravar(CH_COD, ta.value));
    /* teclas digitadas aqui não chegam aos atalhos do app (WASD do 3D, Delete, Ctrl+Z do mapa…) */
    ['keydown', 'keyup', 'keypress'].forEach((t) => raiz.addEventListener(t, (e) => {
      if (t === 'keydown' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); executar(); }
      e.stopPropagation();
    }));
    raiz.querySelector('.cscr-ex').addEventListener('change', (e) => {
      const ex = EXEMPLOS.find((x) => x.id === e.target.value); e.target.value = '';
      if (!ex) return;
      const atual = codigo().trim();
      if (atual && atual !== ex.codigo.trim() && !EXEMPLOS.some((x) => x.codigo.trim() === atual) && !window.confirm('Trocar o texto do editor pelo exemplo "' + ex.nome + '"?')) return;
      definirCodigo(ex.codigo); estado.textContent = 'Exemplo carregado: ' + ex.nome + ' — Ctrl+Enter executa';
    });
    raiz.querySelector('.cscr-mapa').addEventListener('change', (e) => {
      const nome = e.target.value; e.target.value = ''; if (!nome) return;
      const c = app.scripts.get(nome); if (c == null) return;
      definirCodigo(c); raiz.querySelector('.cscr-nome').value = nome; estado.textContent = 'Aberto do mapa: ' + nome;
    });
    raiz.querySelector('.cscr-mapa').addEventListener('focus', atualizarScriptsDoMapa);
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'executar') executar();
      else if (a === 'parar') { const r = window.app ? app.parar({ quadrosChave: false }) : null; linha('aviso', 'parado: ' + (r ? r.animacoes + ' animação(ões), ' + r.temporizadores + ' temporizador(es)' : '—')); }
      else if (a === 'limpar') saida.innerHTML = '';
      else if (a === 'fechar') fechar();
      else if (a === 'docs') { if (window.ScriptsDocs) ScriptsDocs.abrir('app-api'); }
      else if (a === 'salvar') {
        const nome = raiz.querySelector('.cscr-nome').value.trim();
        if (!nome) { estado.textContent = 'Dê um nome ao script (campo ao lado) para gravar no mapa.'; raiz.querySelector('.cscr-nome').focus(); return; }
        try { app.scripts.salvar(nome, codigo()); estado.textContent = '💾 "' + nome + '" gravado no mapa'; atualizarScriptsDoMapa(); } catch (er) { linha('erro', er.message || String(er)); }
      }
    });
    arrastavel(raiz, raiz.querySelector('.cscr-cab'));
    atualizarScriptsDoMapa();
    linha('info', 'Console de scripts pronto. Escolha um exemplo em "💡 Exemplos…" ou escreva com a API app (app.help() lista tudo).');
    return raiz;
  }

  function arrastavel(el, alca) {
    let ini = null;
    const pos = (() => { try { return JSON.parse(ler(CH_POS) || 'null'); } catch (e) { return null; } })();
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) { el.style.left = Math.max(0, Math.min(window.innerWidth - 120, pos.x)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 60, pos.y)) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; }
    if (pos && pos.w > 200 && pos.h > 150) { el.style.width = Math.min(window.innerWidth - 8, pos.w) + 'px'; el.style.height = Math.min(window.innerHeight - 8, pos.h) + 'px'; }
    alca.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button,select,input')) return;
      const r = el.getBoundingClientRect(); ini = { x: e.clientX - r.left, y: e.clientY - r.top };
      alca.setPointerCapture(e.pointerId); e.preventDefault();
    });
    alca.addEventListener('pointermove', (e) => {
      if (!ini) return;
      const x = Math.max(0, Math.min(window.innerWidth - 120, e.clientX - ini.x)), y = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - ini.y));
      Object.assign(el.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    });
    const soltar = () => { if (!ini) return; ini = null; lembrar(); };
    alca.addEventListener('pointerup', soltar); alca.addEventListener('pointercancel', soltar);
    /* tamanho (CSS resize) também é lembrado */
    try { new ResizeObserver(() => { if (!el.hidden) { lembrar(); if (cm) cm.refresh(); } }).observe(el); } catch (e) { /* sem ResizeObserver */ }
    function lembrar() { const r = el.getBoundingClientRect(); if (r.width) gravar(CH_POS, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) })); }
  }

  function abrir() { montar(); raiz.hidden = false; atualizarScriptsDoMapa(); marcarBotoes(); setTimeout(() => { if (cm) { cm.refresh(); cm.focus(); } else ta.focus(); }, 30); return true; }
  function fechar() { if (raiz) raiz.hidden = true; marcarBotoes(); return false; }
  function alternar() { return raiz && !raiz.hidden ? fechar() : abrir(); }

  /* tudo que os scripts imprimem (inclusive depois, em eventos/animações/temporizadores) cai na saída */
  function ligarSaida() {
    const S = window.ScriptSandboxEngine; if (!S || !S._ouvintesSaida || S._consoleScriptsLigado) return;
    S._consoleScriptsLigado = true;
    S._ouvintesSaida.push((l) => { if (!raiz) montar(); linha(l.nivel === 'log' || l.nivel === 'info' ? 'log' : l.nivel, l.texto, l.script); });
  }
  ligarSaida();

  /* botões que abrem a janela (2D, 3D, aba Ferramentas do 3D, Configurações 2D) — um ouvinte delegado, sem mexer nos handlers dos módulos */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#map-console-scripts, #v3d-console-scripts, #mc-console-scripts-btn');
    if (!b) return;
    e.preventDefault();
    if (b.id === 'mc-console-scripts-btn') abrir(); else alternar();
  });
  /* o cabeçalho do 2D/3D é redesenhado ao trocar de tela: mantém o estado "ativo" do botão */
  try { new MutationObserver(() => { if (raiz && !raiz.hidden) marcarBotoes(); }).observe(document.body, { childList: true, subtree: false }); } catch (e) { /* ignora */ }
  setInterval(() => { if (raiz && !raiz.hidden) marcarBotoes(); }, 1500);

  function css() {
    if (document.getElementById('console-scripts-css')) return;
    const st = document.createElement('style'); st.id = 'console-scripts-css';
    st.textContent = `
.cscr { position:fixed; right:16px; bottom:70px; width:min(640px, calc(100vw - 16px)); height:min(560px, calc(100vh - 100px)); min-width:300px; min-height:260px;
  z-index:9500; display:flex; flex-direction:column; background:#0d1117; color:#d1d5db; border:1px solid #2a3547; border-radius:10px;
  box-shadow:0 12px 40px rgba(0,0,0,.45); resize:both; overflow:hidden; font:12.5px/1.45 var(--font, system-ui, sans-serif); }
.cscr[hidden] { display:none; }
.cscr-cab, .cscr-barra { display:flex; align-items:center; gap:6px; padding:6px 8px; background:#111723; flex-wrap:wrap; }
.cscr-cab { border-bottom:1px solid #222a35; cursor:move; user-select:none; touch-action:none; }
.cscr-barra { border-top:1px solid #222a35; border-bottom:1px solid #222a35; }
.cscr-esp { flex:1; }
.cscr-bt { width:auto; background:#1b2433; border:1px solid #2a3547; color:#d1d5db; border-radius:6px; padding:3px 9px; cursor:pointer; font-size:12px; }
.cscr-bt:hover { background:#24324a; }
.cscr-prim { background:#1f4f8f; border-color:#2f6cc0; color:#fff; font-weight:600; }
.cscr-prim:hover { background:#2a62ad; }
.cscr select, .cscr input { width:auto; max-width:220px; background:#0b0f15; color:#d1d5db; border:1px solid #2a3547; border-radius:6px; padding:3px 6px; font-size:12px; }
.cscr-nome { width:130px; }
.cscr-ed { flex:1 1 60%; min-height:120px; overflow:hidden; position:relative; }
.cscr-ed textarea { white-space:pre; overflow:auto; overflow-wrap:normal; user-select:text; -webkit-user-select:text; width:100%; height:100%; resize:none; box-sizing:border-box; background:#0b0f15; color:#e5e7eb; border:none; outline:none; padding:8px; font:12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.cscr-ed .CodeMirror { height:100%; font:12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.cscr-linha-erro { background:rgba(239,68,68,.22) !important; }
.cscr-estado { color:#9aa4b2; font-size:12px; }
.cscr-saida { user-select:text; -webkit-user-select:text; flex:0 1 36%; min-height:70px; overflow:auto; padding:5px 8px; font:12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.cscr-l { padding:1px 0; border-bottom:1px solid #161d28; white-space:pre-wrap; word-break:break-word; }
.cscr-eco { color:#7aa2f7; } .cscr-ok { color:#86efac; } .cscr-info { color:#9aa4b2; } .cscr-log { color:#d1d5db; }
.cscr-aviso { color:#facc15; background:rgba(234,179,8,.07); }
.cscr-erro { color:#f87171; background:rgba(239,68,68,.1); }
.cscr-clicavel { cursor:pointer; } .cscr-clicavel:hover { text-decoration:underline; }
.cscr-cab .cscr-ex { max-width:170px; }
@media (max-width: 520px) { .cscr { right:4px; left:4px !important; width:auto; } }
`;
    document.head.appendChild(st);
  }

  window.ConsoleScripts = { abrir, fechar, alternar, executar, definirCodigo, codigo, EXEMPLOS, get aberto() { return !!(raiz && !raiz.hidden); } };
})();
