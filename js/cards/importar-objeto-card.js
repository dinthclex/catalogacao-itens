/* js/cards/importar-objeto-card.js
 * Janela "Importar objeto" (Ferramentas > Objetos > Acessar modelos). Junta:
 *   1) o CONVERSOR .obj(+.mtl) -> .malha.js/.config.js (antes uma página à parte,
 *      js/gerador-glb/conversor-obj-js.html), e
 *   2) o PASSO A PASSO de como colocar um objeto novo no app (texto longo escondido
 *      atrás do botão "Passo a passo e detalhes").
 * Uso: ImportarObjetoCard.open({ onTestar(files) -> Promise, onFechar() }).
 * Tudo roda no navegador; nenhum arquivo sai do computador.
 */
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- conversão (mesma lógica do conversor original) ----------
  function parseMtlText(texto) {
    const materiais = {}; let atual = null;
    String(texto || '').split('\n').forEach((crua) => {
      const linha = crua.trim();
      if (!linha || linha[0] === '#') return;
      const p = linha.split(/\s+/);
      if (p[0] === 'newmtl') { atual = p[1]; if (atual) materiais[atual] = {}; }
      else if (p[0] === 'Kd' && atual) {
        const rgb = [1, 2, 3].map((i) => parseFloat(p[i]));
        if (!rgb.some(Number.isNaN)) materiais[atual].corHex = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * 255))).toString(16).padStart(2, '0')).join('');
      } else if (p[0] === 'd' && atual) {
        const d = parseFloat(p[1]); if (!Number.isNaN(d)) materiais[atual].opacidade = d;
      }
    });
    return materiais;
  }
  function lerMateriaisDoObj(textoObj, porNome) {
    const m = /^\s*mtllib\s+(\S+)/m.exec(textoObj);
    if (!m) return { materiais: null, aviso: 'sem .mtl (usa a cor padrão do tipo)' };
    const txt = porNome.get(m[1].trim().toLowerCase());
    if (txt === undefined) return { materiais: null, aviso: `faltou arrastar "${m[1]}" junto (materiais/cores não incluídos)` };
    const mats = parseMtlText(txt);
    return Object.keys(mats).length ? { materiais: mats, aviso: null } : { materiais: null, aviso: `"${m[1]}" sem cores reconhecíveis` };
  }
  function gerarMalhaJs(tipo, nomeObj, textoObj, mats) {
    let opts = '';
    if (mats) {
      const linhas = Object.entries(mats).filter(([, i]) => i.corHex).map(([n, i]) => `    ${JSON.stringify(n)}: { cor: 0x${i.corHex}${typeof i.opacidade === 'number' && i.opacidade < 1 ? `, opacidade: ${i.opacidade}` : ''} }`);
      if (linhas.length) opts = `, {\n  materiais: {\n${linhas.join(',\n')}\n  }\n}`;
    }
    return `/* assets/modelos/js/${tipo}.malha.js
 * GERADO pela janela "Importar objeto" a partir de "${nomeObj}".
 * NÃO É CÓDIGO DE VERDADE: é o texto do .obj embrulhado numa chamada JS, porque o
 * app abre por file:/// (dois cliques) e o navegador não deixa ler arquivos locais
 * com fetch(); um <script> comum é permitido. Ver js/objmeshsource.js.
 */
window.ObjMeshSource.register(${JSON.stringify(tipo)}, ${JSON.stringify(textoObj)}${opts});
`;
  }
  function gerarConfigJs(tipo, nome) {
    return `/* assets/modelos/js/${tipo}.config.js -- GERADO pela janela "Importar objeto".
 * Liga o tipo "${tipo}" à malha estática ${tipo}.malha.js. Edite os eventos abaixo
 * (onModelClick etc.) se o objeto precisar de comportamento próprio. */
window.ObjectAssets.registerModel(${JSON.stringify(tipo)}, {
  malhaEstatica: true,
  id: ${JSON.stringify(tipo)},
  nome: ${JSON.stringify(nome)},
  propriedades: { interativo: true },
  onModelClick(entity, ctx) { ctx.view3d._showObjectCard3D(entity); },
});
`;
  }
  function medir(textoObj) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], n = 0;
    textoObj.split('\n').forEach((l) => {
      if (l.charCodeAt(0) !== 118 || l[1] !== ' ') return; // "v "
      const p = l.trim().split(/\s+/); const v = [1, 2, 3].map((i) => parseFloat(p[i]));
      if (v.some(Number.isNaN)) return;
      n++; for (let i = 0; i < 3; i++) { if (v[i] < mn[i]) mn[i] = v[i]; if (v[i] > mx[i]) mx[i] = v[i]; }
    });
    if (!n) return null;
    const r = (x) => Math.round(x * 100) / 100;
    return { w: r(mx[0] - mn[0]) || 0.1, d: r(mx[2] - mn[2]) || 0.1, h: r(mx[1] - mn[1]) || 0.1, y0: r(mn[1]) };
  }
  function nomeDoTipo(arq) {
    return arq.replace(/\.[^./\\]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'objeto';
  }
  const qs = (v) => "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  function linhaManifesto(it) {
    const m = it.medidas || { w: 0.5, d: 0.5, h: 0.5, y0: 0 };
    return `NovosObjetos.registrar({ tipo: ${qs(it.tipo)}, nome: ${qs(it.nome || it.tipo)}, categoria: ${qs(it.categoria || 'outros')}, criadoEm: ${qs(it.criadoEm || new Date().toISOString())}, w: ${m.w}, d: ${m.d}, h: ${m.h}, y0: ${m.y0}, cor: 0x8a92a3 });`;
  }
  function baixar(nome, texto, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: mime || 'text/javascript;charset=utf-8' }));
    a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- geração do .bat ----------
  // O .bat leva os arquivos DENTRO dele (texto em base64 nas linhas ":::chave|dados", depois do "exit /b") e um
  // PowerShell curto os extrai para assets\\modelos\\js\\. Só aspas simples dentro do comando do PowerShell.
  function b64(texto) {
    const bytes = new TextEncoder().encode(texto);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  const CRLF = '\r\n';
  function cabecalhoBat(titulo) {
    return [
      '@echo off', 'chcp 65001 >nul', 'setlocal', 'cd /d "%~dp0"', `title ${titulo}`,
      'echo ============================================================',
      `echo  ${titulo}`,
      'echo ============================================================',
      'if not exist "index.html" goto :pasta_errada',
      'if not exist "assets\\modelos\\js" mkdir "assets\\modelos\\js"',
      'echo Pasta do app encontrada: %cd%', 'echo.',
    ];
  }
  function rodapeBat() {
    return [
      'echo.', 'echo Pronto! Agora abra/recarregue o app com Ctrl+F5.', 'echo.', 'pause', 'exit /b 0',
      ':pasta_errada', 'echo.',
      'echo [ERRO] Este arquivo NAO esta na pasta do app: nao encontrei o index.html aqui.',
      'echo        Pasta atual: %cd%', 'echo.',
      'echo O QUE FAZER: mova este .bat para a MESMA pasta que contem o index.html',
      'echo e de dois cliques nele novamente.', 'echo.', 'pause', 'exit /b 1',
    ];
  }
  function gerarBatImportar(itens) {
    const L = cabecalhoBat(`Importar objeto${itens.length > 1 ? 's' : ''} para o app`);
    const carga = [];
    const ps = (chave, destino) => `powershell -NoProfile -ExecutionPolicy Bypass -Command "$k='${chave}'; $s=New-Object Text.StringBuilder; foreach($l in [IO.File]::ReadLines('%~f0')){ if($l.StartsWith(':::'+$k+'|')){ [void]$s.Append($l.Substring($k.Length+4)) } }; [IO.File]::WriteAllBytes((Join-Path $PWD.Path '${destino}'),[Convert]::FromBase64String($s.ToString()))"`;
    itens.forEach((it, n) => {
      const t = it.tipo;
      const malha = gerarMalhaJs(t, it.arquivo, it.texto, it.materiais);
      const cfg = gerarConfigJs(t, it.nome || t);
      const linha = linhaManifesto(it);
      const dM = `assets\\modelos\\js\\${t}.malha.js`, dC = `assets\\modelos\\js\\${t}.config.js`, dN = 'assets\\modelos\\js\\_novos-objetos.js';
      L.push(`echo --- Objeto ${n + 1}/${itens.length}: ${t} ---`);
      L.push(`echo [1/3] Criando ${dM}`); L.push(ps(`m${n}`, dM)); L.push('if errorlevel 1 goto :falhou');
      L.push(`echo [2/3] Criando ${dC}`); L.push(ps(`c${n}`, dC)); L.push('if errorlevel 1 goto :falhou');
      L.push(`echo [3/3] Registrando no manifesto ${dN}`);
      L.push('echo       ' + linha.replace(/%/g, '%%').replace(/[<>&|^]/g, '^$&'));
      L.push(`powershell -NoProfile -ExecutionPolicy Bypass -Command "$k='x${n}'; $s=New-Object Text.StringBuilder; foreach($l in [IO.File]::ReadLines('%~f0')){ if($l.StartsWith(':::'+$k+'|')){ [void]$s.Append($l.Substring($k.Length+4)) } }; $novo=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($s.ToString())); $f=Join-Path $PWD.Path '${dN}'; $q=[string][char]39; $m='tipo: '+$q+'${t}'+$q; $ant=@(); if(Test-Path $f){ $ant=@(Get-Content -LiteralPath $f -Encoding UTF8 | Where-Object { -not $_.Contains($m) }) }; [IO.File]::WriteAllLines($f, [string[]]($ant+$novo), (New-Object Text.UTF8Encoding $false))"`);
      L.push('if errorlevel 1 goto :falhou'); L.push('echo.');
      carga.push([`m${n}`, malha], [`c${n}`, cfg], [`x${n}`, linha]);
    });
    L.push('goto :fim', ':falhou', 'echo.', 'echo [ERRO] Algo deu errado ao gravar os arquivos. Confira se o PowerShell esta disponivel e se a pasta nao e somente-leitura.', 'pause', 'exit /b 2', ':fim');
    const corpo = L.concat(rodapeBat());
    // A linha do manifesto usa aspas simples (nada de aspas duplas dentro do comando).
    const payload = [];
    carga.forEach(([k, txt]) => { const d = b64(txt); for (let i = 0; i < d.length; i += 6000) payload.push(`:::${k}|${d.slice(i, i + 6000)}`); });
    return corpo.join(CRLF) + CRLF + payload.join(CRLF) + CRLF;
  }
  function gerarBatExcluir(tipo) {
    const L = cabecalhoBat(`Excluir objeto ${tipo} do app`);
    const dN = 'assets\\modelos\\js\\_novos-objetos.js';
    ['malha', 'config', 'glb'].forEach((ext, n) => {
      const d = `assets\\modelos\\js\\${tipo}.${ext}.js`;
      L.push(`echo [${n + 1}/4] Removendo ${d}`);
      L.push(`if exist "${d}" (del /q "${d}" & echo       removido) else (echo       nao existe - ok)`);
    });
    L.push(`echo [4/4] Removendo a linha do objeto em ${dN}`);
    L.push(`powershell -NoProfile -ExecutionPolicy Bypass -Command "$f=Join-Path $PWD.Path '${dN}'; $q=[string][char]39; $m='tipo: '+$q+'${tipo}'+$q; if(Test-Path $f){ $ant=@(Get-Content -LiteralPath $f -Encoding UTF8); $novo=@($ant | Where-Object { -not $_.Contains($m) }); [IO.File]::WriteAllLines($f, [string[]]$novo, (New-Object Text.UTF8Encoding $false)); Write-Host ('      linhas removidas: ' + ($ant.Count-$novo.Count)) } else { Write-Host '      manifesto nao existe - ok' }"`);
    return L.concat(rodapeBat()).join(CRLF) + CRLF;
  }
  const AVISO_FILE = 'O app abre direto pelo arquivo index.html (endereço file:///…). Nesse modo o navegador não deixa uma página gravar, apagar ou ler arquivos das pastas do computador. Por isso o app gera um .bat: você baixa e dá dois cliques nele, e é o Windows (não o navegador) que grava os arquivos na pasta do app.';
  const lerTexto = (f) => new Promise((ok, err) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => err(r.error); r.readAsText(f); });

  // ---------- estilo ----------
  function garantirCss() {
    if (document.getElementById('imp-obj-css')) return;
    const st = document.createElement('style'); st.id = 'imp-obj-css';
    st.textContent = `
.imp-obj-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;color-scheme:dark}
.imp-obj-box{background:#1c2230;color:#e6ebf5;border:1px solid #39425a;border-radius:12px;width:min(720px,100%);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.5);font-size:13px}
.imp-obj-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #39425a}
.imp-obj-head h2{margin:0;font-size:16px}
.imp-obj-body{padding:14px 16px;overflow:auto;display:flex;flex-direction:column;gap:12px}
.imp-obj-drop{border:2px dashed #4a5573;border-radius:10px;padding:26px 12px;text-align:center;color:#9aa6bf;transition:.15s}
.imp-obj-drop.over{border-color:#ffd166;background:rgba(255,209,102,.08);color:#fff}
.imp-obj-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.imp-obj-actions button[disabled]{opacity:.35;cursor:not-allowed}
.imp-obj-hint{font-size:11.5px;color:#9aa6bf}
.imp-obj-list{display:flex;flex-direction:column;gap:6px}
.imp-obj-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #39425a;border-radius:8px;font-size:12.5px;flex-wrap:wrap}
.imp-obj-row .nm{flex:1;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.imp-obj-row input,.imp-obj-row select{font-size:12px;max-width:170px;background:#0f1420;color:#e6ebf5;border:1px solid #4a5573;border-radius:6px;padding:4px 6px}
.imp-obj-row input::placeholder{color:#7d88a3}
.imp-obj-warn{color:#ffb454;font-size:11px}
.imp-obj-term{background:#0a0d14;color:#7CFC98;border:1px solid #2b3a2f;border-radius:8px;padding:10px 12px;font:12px/1.5 Consolas,'Courier New',monospace;white-space:pre-wrap;word-break:break-all;position:relative}
.imp-obj-term .dim{color:#8fa39a}
.imp-obj-mf h4{margin:0 0 4px;font-size:13px}
.imp-obj-editor{background:#fff;color:#1b1f2a;border:1px solid #b9c0cf;border-radius:6px;padding:8px 10px;font:12px/1.5 Consolas,'Courier New',monospace;white-space:pre-wrap;word-break:break-all;margin:0;position:relative;user-select:all}
.imp-obj-term button{position:absolute;top:6px;right:6px}
.imp-obj-det{border-top:1px solid #39425a;padding-top:10px;line-height:1.5}
.imp-obj-det h3{font-size:14px;margin:14px 0 4px}
.imp-obj-det code,.imp-obj-det pre{background:rgba(255,255,255,.07);border-radius:4px;font-size:12px}
.imp-obj-det code{padding:1px 4px}.imp-obj-det pre{padding:8px;overflow:auto;white-space:pre-wrap}
.imp-obj-det .aviso,.imp-obj-aviso{background:rgba(255,209,102,.12);border-left:3px solid #ffd166;padding:8px 10px;border-radius:4px}
.imp-obj-btn{cursor:pointer}
`;
    document.head.appendChild(st);
  }

  /* [322ª] passo a passo quando o app roda por um servidor (vem ANTES do texto do file:///, que continua valendo para quem abre pelo arquivo) */
  const PASSO_SERVIDOR = `
<h3>Rodando por um servidor (o seu caso agora)</h3>
<p><b>1.</b> No programa de modelagem (Blender etc.), exporte em <b>OBJ</b> marcando "materiais" (gera <code>.obj</code> + <code>.mtl</code>). Use <b>metros</b>, eixo <b>Y para cima</b>, origem no centro da base.<br>
<b>2.</b> Arraste o <code>.obj</code> <b>junto com o .mtl</b> para esta janela (ou "📂 Selecionar arquivos"). Aparece o que foi recebido e a linha do objeto.<br>
<b>3.</b> Se quiser, <b>⚡ Testar</b> (vira <b>✅ Testado</b> quando o modelo carregou).<br>
<b>4.</b> <b>✔ Concluir importação</b>: o servidor grava <code>assets/modelos/js/&lt;tipo&gt;.malha.js</code>, <code>&lt;tipo&gt;.config.js</code> e a linha em <code>_novos-objetos.js</code>; os arquivos originais ficam em <code>storage/3d/importados/&lt;tipo&gt;/</code>. O objeto já aparece em <b>Ferramentas › Objetos</b> (selo "novo"), sem .bat e sem recarregar — e continua lá quando o app for aberto pelo arquivo (file:///).</p>
<p>O <b>.json</b> de um objeto exportado pelo app (📤 Exportar) também entra aqui: a malha que vier nele é instalada e o objeto é colado no mapa aberto.</p>
<h3 style="opacity:.75">Aberto pelo arquivo (file:///) — para referência</h3>
`;
  const PASSO_A_PASSO = `
<div class="aviso"><b>Por que é assim?</b> ${esc(AVISO_FILE)} Também não é possível ler um .obj/.glb direto da pasta com <code>fetch()</code> (bloqueio CORS de <code>file:///</code>); já uma tag <code>&lt;script src&gt;</code> é permitida — por isso o modelo vira um arquivo <code>.js</code> que se registra sozinho.</div>

<h3>Método rápido (recomendado): o .bat</h3>
<p><b>1.</b> No programa de modelagem (Blender etc.), exporte em <b>OBJ</b> marcando "materiais" (gera <code>.obj</code> + <code>.mtl</code>). Use <b>metros</b>, eixo <b>Y para cima</b>, origem no centro da base. Cada material precisa de cor difusa (<code>Kd</code>); transparência (<code>d</code>) é aceita; texturas de imagem não são usadas no OBJ.<br>
<b>2.</b> Arraste o <code>.obj</code> <b>junto com o .mtl</b> para a área da janela (ou use "Selecionar arquivos"). Ajuste o nome do tipo e a categoria.<br>
<b>3.</b> O botão <b>⬇ Baixar .bat</b> fica ativo. Baixe e <b>dê dois cliques</b> nele, <b>na mesma pasta que contém o index.html</b> (o .bat confere isso e avisa se estiver na pasta errada).<br>
<b>4.</b> O prompt mostra o que está fazendo: cria <code>assets/modelos/js/&lt;tipo&gt;.malha.js</code>, cria <code>assets/modelos/js/&lt;tipo&gt;.config.js</code> e anexa a linha do objeto em <code>assets/modelos/js/_novos-objetos.js</code> (o "manifesto"; o texto dela aparece também no quadro escuro da janela).<br>
<b>5.</b> Recarregue o app com <b>Ctrl+F5</b>. O objeto aparece em Ferramentas → Objetos com o selo "novo".</p>

<h3>Método manual (sem o .bat)</h3>
<ol>
<li>Clique em "⬇ .js soltos" na linha do objeto (baixa dois arquivos).</li>
<li>Copie <code>&lt;tipo&gt;.malha.js</code> para <code>assets/modelos/js/</code>.</li>
<li>Copie <code>&lt;tipo&gt;.config.js</code> para <code>assets/modelos/js/</code>.</li>
<li>Copie a linha do quadro "Manifesto" (botão 📋 Copiar).</li>
<li>Cole essa linha no fim de <code>assets/modelos/js/_novos-objetos.js</code>.</li>
<li>Recarregue o app com Ctrl+F5.</li>
</ol>
<p>Categorias válidas: <code>escritorio, redes, eletrica, estrutura, mobiliario, copa, externa, robotica, formas, outros</code>. Para ícone 2D próprio, acrescente <code>svg: '&lt;svg …&gt;…&lt;/svg&gt;'</code> na linha do manifesto.</p>

<h3>Excluir um objeto</h3>
<p>Em Ferramentas → Objetos → Acessar modelos, use "🗑 Excluir" no objeto. Ele some do catálogo na hora (isso é reversível com "♻️ Restaurar objetos"); a janela de exclusão oferece um .bat que apaga de vez os arquivos do objeto e a linha dele no manifesto.</p>

<h3>Outras situações</h3>
<p><b>Só uma caixa (sem modelo):</b> basta a linha do manifesto — o app desenha uma caixa com as medidas.<br>
<b>Textura de imagem / material "sempre aceso":</b> use um modelo <b>.glb</b> importado pelo usuário (o leitor de <code>.glb.js</code> embutido saiu na 343ª rodada: nenhum objeto do catálogo usava); o OBJ só guarda cor sólida.<br>
<b>Objeto paramétrico (tamanho muda por objeto, como a Escada):</b> é sempre código: perfil em <code>js/engine3d-profiles.js</code>, ícone em <code>js/icons.js</code>, construtor em <code>js/objecttypes/&lt;tipo&gt;.js</code> (+ tag no <code>index.html</code>) e categoria em <code>js/objcategorias.js</code>.<br>
<b>Testar sem gravar nada:</b> "⚡ Testar agora" carrega o .obj só nesta sessão (some ao recarregar).</p>
`;

  function criarOverlay(id, titulo, standalone, onFechar) {
    garantirCss();
    document.getElementById(id)?.remove();
    const ov = document.createElement('div');
    ov.id = id; ov.className = 'imp-obj-ov';
    ov.innerHTML = `<div class="imp-obj-box" role="dialog" aria-label="${esc(titulo)}">
      <div class="imp-obj-head"><h2>${titulo}</h2>${standalone ? '' : '<button type="button" class="btn secondary sm" data-x title="Fechar esta janela">✕</button>'}</div>
      <div class="imp-obj-body"></div></div>`;
    document.body.appendChild(ov);
    try { window.WindowManager?.register?.(id, { el: ov, kind: 'modal', label: titulo }); window.WindowManager?.focus?.(ov); } catch (e) { /* ok */ }
    if (!ov.style.zIndex) ov.style.zIndex = '2147483600';
    const fechar = () => { ov.remove(); try { window.WindowManager?.unregister?.(id); } catch (e) { /* ok */ } if (onFechar) onFechar(); };
    ov.querySelector('[data-x]')?.addEventListener('click', fechar);
    if (!standalone) ov.addEventListener('mousedown', (e) => { if (e.target === ov) fechar(); });
    return { ov, body: ov.querySelector('.imp-obj-body'), fechar };
  }
  const mkBtn = (cls, txt, title) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${cls} sm imp-obj-btn`; b.textContent = txt; b.title = title; return b; };

  /* ===================================================================================================================
   * [322ª] IMPORTAÇÃO SIMPLES, COM RETORNO VISUAL E BOTÃO DE CONCLUIR — pedido verbatim: "Sobre a importação de objetos no app,
   * quando estiver rodando por um servidor, isso deve ser identificado e o importador deve ser ajustado para tornar as coisas mais
   * simples, ou seja, sem todos os avisos que tem quando está rodando por 'file:///'. Deve gravar na pasta, pois tem este recurso
   * quando roda por servidor. O botão testar que tem na janela de importação deve mostrar algum indicador visual de que o teste foi
   * bem sucedido (um visto verde ou algo assim). Deve ter algum botão de concluir a importação, enquanto não tiver nenhum arquivo
   * importado, deve ficar esmaecido e desativado esse botão. Atualmente, arrasta-se os arquivos e fica-se sem saber o que aconteceu."
   *  • Ao soltar/escolher arquivos: a caixa pisca, aparece "Recebido: …" com o que foi entendido de cada arquivo (✓/✗) e a lista.
   *  • ⚡ Testar → "✅ Testado" (verde) quando o objeto carregou; "⚠️ Falhou" com o motivo, se não.
   *  • ✔ Concluir importação: esmaecido/desativado até haver um arquivo válido.
   *      Por servidor: grava direto na pasta do app (assets/modelos/js/ + o manifesto; os originais em storage/3d/importados/) e o
   *      objeto JÁ aparece em Ferramentas › Objetos (selo "novo"), sem .bat e sem recarregar.
   *      Por file:///: baixa o .bat (como antes) e explica o passo seguinte.
   *  • Aceita também o .json de objeto exportado pelo app ("📤 Exportar" — ExportarObjeto): instala a malha que vier nele e cola o
   *    objeto no mapa aberto (ou deixa pronto para Ctrl+V).
   * =================================================================================================================== */
  const porServidor = () => !!(window.ServidorApp && ServidorApp.podeInstalarObjetos && ServidorApp.podeInstalarObjetos());
  function materiaisParaRegistro(mats) {   // { nome: {corHex, opacidade} } (conversor) → { nome: {cor: 0xRRGGBB, opacidade} } (ObjMeshSource)
    if (!mats) return null; const r = {};
    Object.entries(mats).forEach(([n, i]) => { if (i && i.corHex) r[n] = Object.assign({ cor: parseInt(i.corHex, 16) }, typeof i.opacidade === 'number' && i.opacidade < 1 ? { opacidade: i.opacidade } : {}); });
    return Object.keys(r).length ? r : null;
  }
  /** Liga o objeto ao app AGORA (o mesmo que o .malha.js/.config.js/manifesto fariam ao recarregar). */
  function registrarAoVivo(def) {
    const tipo = def.tipo, m = def.medidas || {};
    try { window.ObjMeshSource?.esquecer?.(tipo); window.ObjMeshSource?.register?.(tipo, def.texto, { materiais: materiaisParaRegistro(def.materiais) }); } catch (e) { /* ignora */ }
    try { if (window.OBJECT3D_PROFILES) delete window.OBJECT3D_PROFILES[tipo]; } catch (e) { /* ignora */ }
    try { window.NovosObjetos?.registrar?.({ tipo, nome: def.nome || tipo, categoria: def.categoria || 'outros', criadoEm: def.criadoEm || new Date().toISOString(), w: m.w || 0.5, d: m.d || 0.5, h: m.h || 0.5, y0: m.y0 || 0 }); } catch (e) { /* ignora */ }
    try {
      const OA = window.ObjectAssets;
      if (OA) {
        OA.CONFIGS_EXISTENTES?.add?.(tipo); OA._cfgLista?.add?.(tipo); if (OA._modelAttempted) OA._modelAttempted[tipo] = true;
        OA.registerModel?.(tipo, { malhaEstatica: true, id: tipo, nome: def.nome || tipo, propriedades: { interativo: true }, onModelClick(entity, ctx) { ctx.view3d._showObjectCard3D(entity); } });
      }
    } catch (e) { /* ignora */ }
    atualizarCatalogos();
  }
  function atualizarCatalogos() {
    try { window.dispatchEvent(new CustomEvent('catalogo-objetos-mudou')); } catch (e) { /* ignora */ }
    try { const MV = window.MapView; if (MV && MV._objectPickerEl && typeof MV._objectPickerEl._recarregar === 'function') { MV._objectPickerEl.remove(); MV._objectPickerEl = null; MV._openObjectPickerPanel(); } } catch (e) { /* ignora */ }
    try { if (window.View3D && View3D._objCatalogPanelEl && typeof View3D._renderObjectCatalogPanel === 'function') View3D._renderObjectCatalogPanel(); } catch (e) { /* ignora */ }
  }
  /** Instala no servidor (grava em assets/modelos/js/). Devolve a resposta do servidor. */
  async function instalarNoServidor(it) {
    const objeto = { tipo: it.tipo, nome: it.nome || it.tipo, categoria: it.categoria || 'outros', criadoEm: it.criadoEm || new Date().toISOString(), medidas: it.medidas, obj: it.texto, materiais: it.materiais || null, nomeObj: it.arquivo, mtl: it.mtlTexto || null, nomeMtl: it.mtlFile ? it.mtlFile.name : null };
    const r = await ServidorApp.post({ acao: 'instalar-objeto', objeto }, { prazo: 180000 });
    if (!r || !r.ok) throw new Error((r && r.erro) || 'o servidor não confirmou');
    registrarAoVivo(Object.assign({}, it, { criadoEm: objeto.criadoEm }));
    return r;
  }
  /** Cola objetos (do .json do app) no mapa 2D aberto, centrados na tela; sem mapa aberto, deixa prontos para Ctrl+V. */
  function colarObjetos(objetos) {
    const lista = (objetos || []).filter((o) => o && o.tipo).map((o) => JSON.parse(JSON.stringify(o)));
    if (!lista.length) return 'nada';
    const MV = window.MapView, v = MV && MV._renderer && MV._renderer.view;
    if (v && Number.isFinite(v.cx)) {
      let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
      lista.forEach((o) => { const x = +o.x || 0, y = +o.y || 0; mnx = Math.min(mnx, x); mny = Math.min(mny, y); mxx = Math.max(mxx, x); mxy = Math.max(mxy, y); });
      const dx = v.cx - (mnx + mxx) / 2, dy = v.cy - (mny + mxy) / 2;
      lista.forEach((o) => { o.x = (+o.x || 0) + dx; o.y = (+o.y || 0) + dy; });
    }
    const entradas = lista.map((o, i) => ({ kind: 'object', id: o.id || ('imp322_' + i), ordem: i, fromCut: false, data: o }));
    try { localStorage.setItem('clipboardMapa288', JSON.stringify({ tipo: 'catalogacao-clipboard-288', versao: 1, t: Date.now(), aba: 'importar-objeto', entradas })); } catch (e) { /* ignora */ }
    if (MV) { MV._clipboard = entradas; MV._clipboardT288 = Date.now(); MV._clipboardVista = null; }
    if (MV && MV._map && MV._screen === 'planta' && typeof MV._clipboardPaste === 'function') { try { MV._clipboardPaste(); return 'colado'; } catch (e) { return 'pronto'; } }
    return 'pronto';
  }

  function open(opts) {
    opts = opts || {};
    const srv = porServidor();
    const { ov, body, fechar } = criarOverlay('imp-obj-ov', '📥 Importar objeto' + (srv ? ' <span class="imp-obj-srv" title="O app está rodando por um servidor: o objeto é gravado direto na pasta do app">🖥️ servidor</span>' : ''), !!opts.standalone, opts.onFechar);
    garantirCss322();
    const cats = window.ObjCategorias?.CATEGORIAS || [{ id: 'outros', label: 'Outros' }];
    const onTestar = opts.onTestar || (async (files) => { const n = await window.ObjImport?.importFiles?.(files); return n; });
    body.innerHTML = `
      <div class="imp-obj-drop" id="imp-drop" title="Solte aqui o .obj e o .mtl (cores) do seu modelo 3D, ou o .json de um objeto exportado pelo app">📥 Arraste aqui o <b>.obj</b> (e o <b>.mtl</b>) — ou o <b>.json</b> de um objeto exportado pelo app</div>
      <div class="imp-obj-status" id="imp-status" hidden></div>
      <div class="imp-obj-actions">
        <label class="btn secondary sm imp-obj-btn" title="Escolher, no computador, o .obj e o .mtl do modelo (ou o .json de um objeto exportado pelo app)"><span>📂 Selecionar arquivos</span><input type="file" id="imp-input" accept=".obj,.mtl,.json" multiple style="display:none"></label>
        <button type="button" class="btn secondary sm imp-obj-btn" id="imp-toggle" title="Mostrar/ocultar o passo a passo completo e os detalhes">📖 Passo a passo e detalhes</button>
      </div>
      <div class="imp-obj-hint" id="imp-hint"></div>
      <div class="imp-obj-list" id="imp-list"></div>
      <div class="imp-obj-mf" id="imp-term" hidden></div>
      <div class="imp-obj-res" id="imp-res" hidden></div>
      <div class="imp-obj-fim">
        <button type="button" class="btn secondary sm imp-obj-btn" id="imp-cancelar" title="Fechar sem importar">Fechar</button>
        <button type="button" class="btn primary imp-obj-btn imp-obj-concluir" id="imp-concluir" disabled title="Escolha ou arraste um arquivo válido primeiro">✔ ${srv ? 'Concluir importação' : 'Concluir (baixar o .bat)'}</button>
      </div>
      <div class="imp-obj-det" id="imp-det" hidden>${srv ? PASSO_SERVIDOR : ''}${PASSO_A_PASSO}</div>`;
    const det = body.querySelector('#imp-det');
    body.querySelector('#imp-toggle').onclick = () => { det.hidden = !det.hidden; if (!det.hidden) det.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    body.querySelector('#imp-cancelar').onclick = () => fechar();
    const lista = body.querySelector('#imp-list'), term = body.querySelector('#imp-term'), btnFim = body.querySelector('#imp-concluir'), hint = body.querySelector('#imp-hint');
    const status = body.querySelector('#imp-status'), res = body.querySelector('#imp-res'), drop = body.querySelector('#imp-drop');
    const itens = [];
    const validos = () => itens.filter((i) => !i.erro && !i.feito);
    const dicaPadrao = () => (srv
      ? 'Rodando pelo servidor: ao concluir, o objeto é gravado direto na pasta do app e já aparece em Ferramentas › Objetos — sem .bat e sem recarregar.'
      : 'Aberto pelo arquivo (file:///): ao concluir, o app baixa um .bat — dê dois cliques nele, na pasta do index.html, e recarregue com Ctrl+F5.');
    hint.textContent = dicaPadrao();

    const desenharTerm = () => {
      const v = validos().filter((i) => i.tipoArq === 'obj');
      term.hidden = srv || !v.length;   // por servidor o manifesto é gravado sozinho: não precisa aparecer
      if (term.hidden) return;
      v.forEach((it) => { it.criadoEm = it.criadoEm || new Date().toISOString(); });
      term.innerHTML = '<h4>Manifesto</h4>';
      const ed = document.createElement('pre'); ed.className = 'imp-obj-editor';
      ed.textContent = v.map(linhaManifesto).join('\n');
      term.appendChild(ed);
      const c = mkBtn('secondary', '📋 Copiar', 'Copiar a(s) linha(s) do manifesto');
      c.style.marginTop = '6px';
      c.onclick = async () => { const t = v.map(linhaManifesto).join('\n'); try { await navigator.clipboard.writeText(t); window.Utils?.toast?.('Manifesto copiado', { type: 'ok' }); } catch (e) { window.prompt('Copie:', t); } };
      term.appendChild(c);
    };
    const atualizarFim = () => {
      const n = validos().length;
      btnFim.disabled = !n;
      btnFim.title = n ? (srv ? `Grava ${n} objeto(s) na pasta do app e já deixa disponível em Ferramentas › Objetos` : `Baixa o .bat que instala ${n} objeto(s); depois é só dar dois cliques nele na pasta do index.html`) : 'Escolha ou arraste um arquivo válido primeiro';
    };
    const mostrarStatus = (linhas, tipo) => {
      status.hidden = false; status.className = 'imp-obj-status ' + (tipo || '');
      status.innerHTML = linhas.join('<br>');
      drop.classList.remove('flash'); void drop.offsetWidth; drop.classList.add('flash');
    };

    const desenhar = () => {
      lista.innerHTML = '';
      itens.forEach((it) => {
        const row = document.createElement('div'); row.className = 'imp-obj-row' + (it.feito ? ' feito' : '');
        if (it.tipoArq === 'json') {
          row.innerHTML = `<span class="nm" title="${esc(it.arquivo)}">${it.erro ? '⚠️' : (it.feito ? '✅' : '🧩')} ${esc(it.arquivo)}<br><span class="imp-obj-ok">${esc(it.descricao || '')}</span></span>`;
          if (it.erro) row.insertAdjacentHTML('beforeend', `<span class="imp-obj-warn">${esc(it.erro)}</span>`);
          lista.appendChild(row); return;
        }
        row.innerHTML = `<span class="nm" title="${esc(it.arquivo)}">${it.erro ? '⚠️' : (it.feito ? '✅' : '✓')} ${esc(it.arquivo)}${it.aviso ? `<br><span class="imp-obj-warn">${esc(it.aviso)}</span>` : (it.materiais ? '<br><span class="imp-obj-ok">com as cores do .mtl</span>' : '')}</span>`;
        if (it.erro) { row.insertAdjacentHTML('beforeend', `<span class="imp-obj-warn">${esc(it.erro)}</span>`); lista.appendChild(row); return; }
        const inp = document.createElement('input'); inp.value = it.tipo; inp.title = 'Nome do tipo (minúsculas, sem espaços) — vira o nome dos arquivos';
        inp.oninput = () => { it.tipo = nomeDoTipo(inp.value); desenharTerm(); };
        const nome = document.createElement('input'); nome.value = it.nome; nome.placeholder = 'Nome exibido'; nome.title = 'Nome que aparece na lista de objetos';
        nome.oninput = () => { it.nome = nome.value.trim() || it.tipo; desenharTerm(); };
        const sel = document.createElement('select'); sel.title = 'Categoria em que o objeto aparece em "Por categoria"';
        sel.innerHTML = cats.map((c) => `<option value="${c.id}"${c.id === it.categoria ? ' selected' : ''}>${esc(c.label.replace(/ \(.*/, ''))}</option>`).join('');
        sel.onchange = () => { it.categoria = sel.value; desenharTerm(); };
        if (it.feito) { inp.disabled = nome.disabled = sel.disabled = true; }
        row.append(nome, inp, sel);
        const bT = mkBtn('secondary', it.testado === true ? '✅ Testado' : (it.testado === false ? '⚠️ Falhou' : '⚡ Testar'), 'Carrega este objeto só nesta sessão (some ao recarregar) para conferir o modelo antes de concluir');
        if (it.testado === true) bT.classList.add('imp-obj-testado'); if (it.testado === false) bT.classList.add('imp-obj-falhou');
        bT.onclick = async () => {
          bT.disabled = true; bT.textContent = '⏳ Testando…';
          try {
            const n = await onTestar([it.file]);   // o teste usa só o .obj (o .mtl entra ao concluir)
            it.testado = n === undefined ? true : n > 0;
            if (!it.testado) it.motivoTeste = 'nenhuma face válida no .obj';
          } catch (e) { it.testado = false; it.motivoTeste = (e && e.message) || String(e); }
          desenhar();
          window.Utils?.toast?.(it.testado ? `✅ "${it.nome}" carregou — já dá para ver em Ferramentas › Objetos (só nesta sessão).` : `⚠️ O teste de "${it.nome}" falhou: ${it.motivoTeste}`, { type: it.testado ? 'ok' : 'warn' });
        };
        row.appendChild(bT);
        if (!srv) {
          const bS = mkBtn('secondary', '⬇ .js soltos', 'Método manual: baixa só os arquivos .malha.js e .config.js deste objeto');
          bS.onclick = () => { baixar(`${it.tipo}.malha.js`, gerarMalhaJs(it.tipo, it.arquivo, it.texto, it.materiais)); setTimeout(() => baixar(`${it.tipo}.config.js`, gerarConfigJs(it.tipo, it.nome || it.tipo)), 350); };
          row.appendChild(bS);
        }
        lista.appendChild(row);
      });
      desenharTerm(); atualizarFim();
    };

    const processar = async (files) => {
      const arr = Array.from(files || []);
      if (!arr.length) return;
      res.hidden = true;
      const porNome = new Map(), linhas = [];
      const mtls = arr.filter((f) => /\.mtl$/i.test(f.name));
      for (const f of mtls) porNome.set(f.name.toLowerCase(), await lerTexto(f));
      const objs = arr.filter((x) => /\.obj$/i.test(x.name)), jsons = arr.filter((x) => /\.json$/i.test(x.name));
      for (const f of objs) {
        try {
          const texto = await lerTexto(f);
          const { materiais, aviso } = lerMateriaisDoObj(texto, porNome);
          const mm = /^\s*mtllib\s+(\S+)/m.exec(texto);
          const mtlFile = mm ? mtls.find((x) => x.name.toLowerCase() === mm[1].trim().toLowerCase()) : null;
          const medidas = medir(texto);
          if (!medidas) { itens.push({ arquivo: f.name, erro: 'o .obj não tem vértices (v x y z)' }); linhas.push(`✗ <b>${esc(f.name)}</b> — sem vértices`); continue; }
          const ant = itens.findIndex((i) => i.arquivo === f.name && !i.feito); if (ant >= 0) itens.splice(ant, 1);   // o mesmo arquivo de novo: substitui
          itens.push({ tipoArq: 'obj', arquivo: f.name, file: f, mtlFile, mtlTexto: mtlFile ? porNome.get(mtlFile.name.toLowerCase()) : null, texto, materiais, aviso, tipo: nomeDoTipo(f.name), nome: f.name.replace(/\.[^.]+$/, ''), categoria: 'outros', medidas });
          linhas.push(`✓ <b>${esc(f.name)}</b> — modelo 3D, ${medidas.w} × ${medidas.d} × ${medidas.h} m${materiais ? ', com as cores do .mtl' : ''}${aviso ? ` <span class="imp-obj-warn">(${esc(aviso)})</span>` : ''}`);
        } catch (e) { itens.push({ arquivo: f.name, erro: 'não consegui ler o arquivo' }); linhas.push(`✗ <b>${esc(f.name)}</b> — não deu para ler`); }
      }
      for (const f of jsons) {
        try {
          const j = JSON.parse(await lerTexto(f));
          if (!(window.ExportarObjeto && ExportarObjeto.ehJSONDoApp(j))) { itens.push({ tipoArq: 'json', arquivo: f.name, erro: 'não é um objeto exportado pelo app (mapas e backups: arraste na tela do app)' }); linhas.push(`✗ <b>${esc(f.name)}</b> — .json que não é de objeto`); continue; }
          const nO = j.objetos.length, nM = (j.malhas || []).length;
          itens.push({ tipoArq: 'json', arquivo: f.name, json: j, descricao: `objeto do app: ${nO} objeto(s)${nM ? `, ${nM} malha(s) importada(s) junto` : ''} — ao concluir, ${nM ? 'a malha é instalada e ' : ''}o objeto é colado no mapa` });
          linhas.push(`✓ <b>${esc(f.name)}</b> — objeto exportado pelo app (${nO} objeto(s)${nM ? `, ${nM} malha(s)` : ''})`);
        } catch (e) { itens.push({ tipoArq: 'json', arquivo: f.name, erro: 'JSON inválido' }); linhas.push(`✗ <b>${esc(f.name)}</b> — JSON inválido`); }
      }
      mtls.filter((m) => !objs.some((o) => itens.some((i) => i.mtlFile === m))).forEach((m) => linhas.push(`• <b>${esc(m.name)}</b> — cores (.mtl)${objs.length ? ', mas nenhum .obj aponta para ele (mtllib)' : '; falta o .obj junto'}`));
      arr.filter((f) => !/\.(obj|mtl|json)$/i.test(f.name)).forEach((f) => linhas.push(`✗ <b>${esc(f.name)}</b> — formato não aceito aqui (use .obj + .mtl, ou o .json do app)`));
      const ok = validos().length;
      mostrarStatus([`📥 Recebido${arr.length > 1 ? 's' : ''} ${arr.length} arquivo(s):`].concat(linhas, [ok ? `<b>Pronto: ${ok} objeto(s) para importar.</b> Confira o nome e a categoria, teste se quiser, e clique em <b>✔ ${srv ? 'Concluir importação' : 'Concluir'}</b>.` : '<b>Nada para importar ainda.</b>']), ok ? 'ok' : 'aviso');
      desenhar();
    };

    btnFim.onclick = async () => {
      const v = validos(); if (!v.length) return;
      btnFim.disabled = true; const txt0 = btnFim.textContent; btnFim.textContent = '⏳ Concluindo…';
      const feitos = [], falhas = [];
      try {
        const objs = v.filter((i) => i.tipoArq === 'obj'), jsons = v.filter((i) => i.tipoArq === 'json');
        if (srv) {
          for (const it of objs) {
            try { it.criadoEm = new Date().toISOString(); const r = await instalarNoServidor(it); it.feito = true; feitos.push(`✅ <b>${esc(it.nome)}</b> instalado — ${(r.arquivos || []).map((a) => '<code>' + esc(a) + '</code>').join(', ')}${r.substituiu ? ' (substituiu o anterior)' : ''}`); }
            catch (e) { falhas.push(`⚠️ <b>${esc(it.nome)}</b>: ${esc((e && e.message) || e)}`); }
          }
        } else if (objs.length) {
          objs.forEach((it) => { it.criadoEm = new Date().toISOString(); registrarAoVivo(it); it.feito = true; });
          baixar(objs.length === 1 ? `importar-${objs[0].tipo}.bat` : 'importar-objetos.bat', gerarBatImportar(objs), 'application/x-bat;charset=utf-8');
          feitos.push(`✅ ${objs.length} objeto(s) já disponível(is) nesta sessão em Ferramentas › Objetos.`);
          feitos.push('⬇ <b>.bat baixado</b> — para ficar no app de vez: dê dois cliques nele <b>na mesma pasta do index.html</b> e recarregue com Ctrl+F5.');
        }
        for (const it of jsons) {
          try {
            const j = it.json; const malhas = j.malhas || [];
            for (const m of malhas) {
              const def = { tipo: m.tipo, nome: m.nome, categoria: m.categoria, criadoEm: m.criadoEm || new Date().toISOString(), medidas: m.medidas, texto: m.obj, arquivo: m.tipo + '.obj', materiais: m.materiais, tipoArq: 'obj' };
              if (srv) await instalarNoServidor(def); else registrarAoVivo(def);
            }
            if (!srv && malhas.length) baixar(`importar-${malhas[0].tipo}.bat`, gerarBatImportar(malhas.map((m) => ({ tipo: m.tipo, nome: m.nome, categoria: m.categoria, criadoEm: m.criadoEm, medidas: m.medidas, texto: m.obj, arquivo: m.tipo + '.obj', materiais: m.materiais }))), 'application/x-bat;charset=utf-8');
            const onde = colarObjetos(j.objetos);
            it.feito = true;
            feitos.push(`✅ <b>${esc(it.arquivo)}</b> — ${malhas.length ? malhas.length + ' malha(s) instalada(s); ' : ''}${onde === 'colado' ? 'objeto(s) colado(s) no centro do mapa aberto' : 'objeto(s) prontos para colar: abra a Planta baixa e aperte Ctrl+V'}.`);
          } catch (e) { falhas.push(`⚠️ <b>${esc(it.arquivo)}</b>: ${esc((e && e.message) || e)}`); }
        }
      } finally {
        btnFim.textContent = txt0; desenhar();
        res.hidden = false; res.className = 'imp-obj-res ' + (falhas.length ? 'aviso' : 'ok');
        res.innerHTML = feitos.concat(falhas).join('<br>') + (feitos.length && srv ? '<br><span class="imp-obj-hint">Os objetos já estão em <b>Ferramentas › Objetos</b> (2D) e no catálogo do 3D, com o selo "novo".</span>' : '');
        res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (feitos.length) window.Utils?.toast?.(srv ? `✅ Importação concluída — ${feitos.length} item(ns) gravado(s) na pasta do app.` : '✅ Importação concluída — veja o próximo passo na janela.', { type: 'ok', duration: 4500 });
        if (opts.onConcluir) { try { opts.onConcluir({ feitos: feitos.length, falhas: falhas.length }); } catch (e) { /* ignora */ } }
      }
    };

    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => { e.stopPropagation(); processar(e.dataTransfer.files); });
    /* soltar em qualquer lugar da janela também vale (não só na caixa tracejada) */
    ov.addEventListener('dragover', (e) => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); drop.classList.add('over'); } });
    ov.addEventListener('drop', (e) => { if (e.target.closest && e.target.closest('#imp-drop')) return; if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); processar(e.dataTransfer.files); } });
    body.querySelector('#imp-input').onchange = (e) => { processar(e.target.files); e.target.value = ''; };
    if (opts.arquivos && opts.arquivos.length) processar(opts.arquivos);   // vindo do "arrastar para o app" (importar-arrastando.js)
    return { close: fechar, processar };
  }
  function garantirCss322() {
    if (document.getElementById('imp-obj-css322')) return;
    const st = document.createElement('style'); st.id = 'imp-obj-css322';
    st.textContent = `
.imp-obj-srv{font-size:11px;font-weight:500;background:rgba(76,175,80,.18);color:#9fe3a6;border:1px solid rgba(124,227,154,.4);border-radius:10px;padding:1px 8px;margin-left:6px;vertical-align:middle}
.imp-obj-drop.flash{animation:impflash322 .9s ease-out}
@keyframes impflash322{0%{background:rgba(124,227,154,.35);border-color:#7ce39a}100%{background:transparent}}
.imp-obj-status{font-size:12.5px;line-height:1.55;padding:8px 10px;border-radius:8px;border:1px solid #39425a;background:rgba(255,255,255,.03)}
.imp-obj-status.ok{border-color:rgba(124,227,154,.5);background:rgba(124,227,154,.07)}.imp-obj-status.aviso{border-color:rgba(255,180,84,.5);background:rgba(255,180,84,.07)}
.imp-obj-ok{color:#9fe3a6;font-size:11px}
.imp-obj-btn.imp-obj-testado{background:rgba(76,175,80,.22)!important;border-color:#4caf50!important;color:#c8f7cf!important;font-weight:600}
.imp-obj-btn.imp-obj-falhou{background:rgba(255,138,128,.15)!important;border-color:#ff8a80!important;color:#ffd0cb!important}
.imp-obj-row.feito{opacity:.7;border-color:rgba(124,227,154,.5)}
.imp-obj-fim{display:flex;justify-content:flex-end;gap:8px;align-items:center;border-top:1px solid #39425a;padding-top:10px}
.imp-obj-concluir{font-size:14px;padding:7px 16px}
.imp-obj-concluir[disabled]{opacity:.35;filter:grayscale(1);cursor:not-allowed}
.imp-obj-res{font-size:12.5px;line-height:1.6;padding:8px 10px;border-radius:8px}
.imp-obj-res.ok{background:rgba(124,227,154,.09);border:1px solid rgba(124,227,154,.45)}.imp-obj-res.aviso{background:rgba(255,180,84,.08);border:1px solid rgba(255,180,84,.45)}
.imp-obj-res code{font-size:11px}`;
    document.head.appendChild(st);
  }

  /** Janela mostrada DEPOIS de confirmar a exclusão de um objeto: lista o que precisa ser apagado/alterado e
   *  oferece o .bat que faz isso. `info`: { tipo, nome, codigo (objeto padrão definido em código?) }. */
  function abrirExclusao(info) {
    const tipo = info.tipo;
    const { body, fechar } = criarOverlay('imp-obj-excl', '🗑 Excluir objeto — arquivos e alterações', false);
    const arquivos = [`assets\\modelos\\js\\${tipo}.malha.js`, `assets\\modelos\\js\\${tipo}.config.js`, `assets\\modelos\\js\\${tipo}.glb.js (se existir)`];
    const nav = info.soNavegador
      ? '<div class="imp-obj-aviso">Este objeto foi criado/carregado dentro do app (fica guardado no navegador, não em arquivos do projeto). Ele já foi ocultado do catálogo e pode voltar com "♻️ Restaurar objetos". O .bat abaixo só é necessário se você também instalou arquivos com este mesmo nome.</div>'
      : '';
    const codigo = info.codigo
      ? `<div class="imp-obj-aviso">"${esc(info.nome || tipo)}" é um objeto <b>padrão do app</b> (definido em código). Ele já foi <b>ocultado do catálogo</b> e pode voltar com "♻️ Restaurar objetos". Para removê-lo de vez do código seria preciso editar à mão: <code>js/engine3d-profiles.js</code> (perfil), <code>js/icons.js</code> (ícone), <code>js/objcategorias.js</code> (categoria) e, se existir, <code>js/objecttypes/${esc(tipo)}.js</code> (+ a tag no <code>index.html</code>). O .bat abaixo só apaga os arquivos de modelo.</div>`
      : '';
    body.innerHTML = `
      <div>O objeto <b>${esc(info.nome || tipo)}</b> foi removido do catálogo. Para apagar também os arquivos dele do projeto:</div>
      ${info.soNavegador
        ? `<div class="imp-obj-term"><span class="dim">Objeto:</span>\n  ${esc(info.nome || tipo)}\n<span class="dim">Guardado só no navegador — não há arquivos do projeto para apagar.</span></div>`
        : `<div class="imp-obj-term"><span class="dim">apague:</span>\n${arquivos.map((a) => '  ' + esc(a)).join('\n')}\n<span class="dim">altere:</span>\n  assets\\modelos\\js\\_novos-objetos.js  <span class="dim">(remova a linha  tipo: '${esc(tipo)}')</span></div>`}
      ${codigo}${nav}
      <div class="imp-obj-actions"><button type="button" class="btn primary sm imp-obj-btn" id="exc-bat" title="Baixa o .bat que apaga os arquivos acima. Dê dois cliques nele, na pasta do index.html.">⬇ Baixar .bat de exclusão</button></div>
      <div class="imp-obj-hint">Baixe o .bat e dê dois cliques nele, <b>na mesma pasta que contém o index.html</b> (ele confere e avisa se estiver na pasta errada). Depois recarregue o app com Ctrl+F5.</div>
      <div class="imp-obj-aviso"><b>Por que um .bat?</b> ${esc(AVISO_FILE)}</div>`;
    body.querySelector('#exc-bat').onclick = () => baixar(`excluir-${tipo}.bat`, gerarBatExcluir(tipo), 'application/x-bat;charset=utf-8');
    /* [322ª] por servidor: apaga direto (só objetos importados; os originais ficam em storage/3d/importados/) */
    if (porServidor() && !info.codigo && !info.soNavegador) {
      const bS = mkBtn('primary', '🗑 Apagar os arquivos agora (servidor)', 'O servidor apaga os arquivos do objeto e tira a linha do manifesto — sem .bat');
      body.querySelector('.imp-obj-actions').prepend(bS);
      bS.onclick = async () => {
        bS.disabled = true;
        try { const r = await ServidorApp.post({ acao: 'excluir-objeto', tipo }); if (!r.ok) throw new Error(r.erro || 'falhou'); bS.textContent = '✅ Apagado: ' + (r.apagados || []).length + ' arquivo(s)'; window.Utils?.toast?.(`✅ Arquivos de "${info.nome || tipo}" apagados. Os originais ficaram em ${r.originaisMantidos}.`, { type: 'ok', duration: 5000 }); }
        catch (e) { bS.disabled = false; window.Utils?.toast?.('⚠️ ' + ((e && e.message) || e), { type: 'warn' }); }
      };
    }
    return { close: fechar };
  }

  window.ImportarObjetoCard = { open, abrirExclusao, registrarAoVivo, colarObjetos, porServidor };
})();
