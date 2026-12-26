/* =====================================================================================================================
 * js/camadas/GroupLayerSettings.js — [227ª] JANELA À PARTE DE CONFIGURAÇÃO DO GRUPO / ABA / PASTA (window.GroupLayerSettings).
 *
 * Pedido (prompt 1, item 3): "uma Janela/Painel à Parte exclusiva para o Grupo [...] ao clicar na engrenagem da linha de grupo":
 *   • lista em árvore das sub-camadas do grupo;
 *   • edição individual isolada (nome, rótulo curto, opacidade, visível, bloqueada, ordem e script em sandbox — ScriptableEntity),
 *     atualizando o desenho na hora, como se estivessem separadas no painel principal;
 *   • matriz da tabela: colunas × linhas, selecionar um retângulo de células e MESCLAR (colspan/rowspan) ou SEPARAR, e pôr cada
 *     sub-camada numa célula (clique na célula e depois na camada, ou arraste a camada até a célula).
 * Também: formato do grupo (árvore / uma linha só em grade / pasta-diretório), apresentação da linha compacta (só células, ou nome ·
 * células com rótulos curtos · olho) e como a visibilidade alterna nas células (segurar 2 s ou clique direto).
 * Tudo grava no mapa em memória via MapView._camadasAplicar (histórico + gravação com espera no IndexedDB).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const T = () => window.LayerTree, G = () => window.GridMatrixParser;
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s == null ? '' : s)) : String(s));
  const SCRIPT_PADRAO = '"use sandbox";\n// entidade = esta camada (entidade.nome, entidade.set(\'opacidade\', 128)…); cena.encontrar(\'mesa\') = objetos do 3D.\nfunction executar() {\n  console.log(\'Camada\', entidade.nome);\n}\n';

  const GroupLayerSettings = {
    _el: null, _st: null,
    abrir(mv, noId) {
      const m = mv && mv._map, n = m && T().no(m, noId); if (!n) return null;
      this.fechar();
      const el = document.createElement('div');
      el.className = 'map2d-props-panel grupoConfig';
      el.style.cssText = 'position:fixed;top:64px;left:calc(50% - 200px);right:auto;bottom:auto;margin:0;width:400px;max-width:94vw;max-height:84vh;overflow:auto;z-index:99990;';   /* [228ª] right/margin da classe base centralizavam a janela entre left e right: arrastar movia só metade (o "salto") */
      document.body.appendChild(el);
      this._el = el; this._st = { mv, id: noId, sel: null, bloco: null, ret: null };
      ['pointerdown', 'click', 'dblclick', 'keydown', 'wheel', 'contextmenu'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      this.desenhar();
      /* [368ª] "duplo clique numa aba ou pasta deve selecionar o nome automaticamente na janela de propriedades (como nas camadas)" —
       *  foca e seleciona o campo Nome ao abrir; Enter confirma (sai do campo, o onchange renomeia). */
      const ne = el.querySelector('#gls-nome'); if (ne) { try { ne.focus({ preventScroll: true }); ne.select(); } catch (e) { /* ignora */ } }
      return el;
    },
    fechar() { if (this._el) this._el.remove(); this._el = null; this._st = null; },
    /** [235ª] "Os campos nas configurações das camadas devem atualizar imediatamente" — chamada a cada redesenho da janela Camadas. Se o
     *  usuário está digitando num campo desta janela, a atualização espera ele sair do campo (para não perder o que digita). */
    atualizarAoVivo() {
      const el = this._el; if (!el || !this._st) return;
      const foco = document.activeElement;
      if (foco && el.contains(foco) && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName)) { if (!this._pendente) { this._pendente = true; foco.addEventListener('blur', () => { this._pendente = false; setTimeout(() => this.atualizarAoVivo(), 0); }, { once: true }); } return; }
      const sc = el.scrollTop; this.desenhar(); el.scrollTop = sc;
    },
    _aplicar(rotulo, fn) { const st = this._st; if (!st) return; st.mv._camadasAplicar(rotulo, fn); this.desenhar(); },
    desenhar() {
      const st = this._st, el = this._el; if (!st || !el) return;
      const mv = st.mv, m = mv._map, n = T().no(m, st.id); if (!n) { this.fechar(); return; }
      const aba = n.tipo === 'aba', comp = n.formato === 'compacto';
      const membros = T().filhos(m, n.id).filter((f) => f.tipo === 'camada').map((f) => f.ref);
      const todas = T().camadasDe(m, n.id);
      if (st.sel && !todas.some((l) => l.id === st.sel)) st.sel = null;
      if (!st.sel && todas.length) st.sel = todas[0].id;
      const g = comp ? (n.grade = G().normalizar(n.grade || G().padrao(membros.length), membros.length)) : null;
      if (g) G().distribuir(g, membros.map((l) => l.id));
      const sel = st.sel ? T().camada(m, st.sel) : null;
      const arvore = (paiId, nivel) => T().filhos(m, paiId).map((f) => f.tipo === 'camada'
        ? `<div class="grupoConfig-item ${f.id === st.sel ? 'sel' : ''}" data-cam="${esc(f.id)}" style="padding-left:${6 + nivel * 14}px" draggable="true" title="Clique para editar esta sub-camada; arraste até uma célula da tabela">${f.ref.visivel === false ? '🚫' : '👁️'} ${f.ref.bloqueada ? '🔒 ' : ''}${esc(f.ref.nome)}</div>`
        : `<div class="grupoConfig-item grupoConfig-sub" style="padding-left:${6 + nivel * 14}px">📂 ${esc(f.ref.nome)}</div>${arvore(f.id, nivel + 1)}`).join('');
      const R = st.ret, naSel = (b) => R && b.r <= Math.max(R.r0, R.r1) && b.r + b.rs - 1 >= Math.min(R.r0, R.r1) && b.c <= Math.max(R.c0, R.c1) && b.c + b.cs - 1 >= Math.min(R.c0, R.c1);
      el.innerHTML = `
        <div class="map-panel-head grupoConfig-head"><b>⚙️ ${aba ? 'Aba' : comp ? 'Camadas fundidas' : 'Pasta'}: ${esc(n.nome)}</b><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>
        <label class="map-panel-field" title="Nome mostrado na lista (e na aba)"><span>Nome</span><input type="text" id="gls-nome" value="${esc(n.nome)}"></label>
        <label class="map-panel-field" title="Desmarcado: tudo o que está dentro fica oculto no 2D e no 3D (cada camada guarda a sua escolha própria)"><span>Visível</span><input type="checkbox" id="gls-vis" ${n.visivel !== false ? 'checked' : ''}></label>
        ${aba ? `<label class="map-panel-field" title="Como a aba aparece dentro de &quot;Todas&quot; — Árvore: o conteúdo da aba aparece logo abaixo dela, uma camada por linha, com recuo. Pasta: aparece como diretório (duplo clique entra)."><span>Formato (em Todas)</span><select id="gls-formato">
            <option value="arvore" ${n.formato !== 'pasta' ? 'selected' : ''}>Árvore (uma camada por linha)</option>
            <option value="pasta" ${n.formato === 'pasta' ? 'selected' : ''}>Pasta (diretório: duplo clique entra)</option></select></label>`
          : comp ? ''
          /* [319ª] pasta (e subpasta, em qualquer aba): formato de exibição — Árvore (conteúdo logo abaixo, com recuo) ou Pasta-diretório */
          : `<label class="map-panel-field" title="Como esta pasta aparece na lista, em qualquer aba (e dentro de outras pastas) — Árvore: o conteúdo aparece logo abaixo dela, uma camada por linha, com recuo (▾ recolhe). Pasta-diretório: aparece como diretório (duplo clique ou › entra)."><span>Formato de exibição</span><select id="gls-exibicao">
            <option value="pasta" ${n.exibicao !== 'arvore' ? 'selected' : ''}>Pasta-diretório (duplo clique entra)</option>
            <option value="arvore" ${n.exibicao === 'arvore' ? 'selected' : ''}>Árvore (uma camada por linha, com recuo)</option></select></label>`}
        ${comp ? `
        <label class="map-panel-field" title="Só células: a grade ocupa a linha inteira. Nome · células · olho: nome à esquerda, células com rótulos curtos (C, B, V, H…) no meio e o olho à direita."><span>Apresentação</span><select id="gls-estilo">
            <option value="grade" ${n.estilo !== 'nome' ? 'selected' : ''}>Só células (nomes inteiros)</option>
            <option value="nome" ${n.estilo === 'nome' ? 'selected' : ''}>Nome · células (rótulos curtos) · olho</option></select></label>
        <label class="map-panel-field" title="Segurar: clique seleciona, segurar (pelo tempo escolhido, padrão 1 s) alterna a visibilidade. Clique direto: o clique alterna a visibilidade e o botão direito seleciona."><span>Visibilidade na célula</span><select id="gls-alternar">
            <option value="segurar" ${n.alternar !== 'clique' ? 'selected' : ''}>Segurar para ocultar/exibir (tempo abaixo)</option>
            <option value="clique" ${n.alternar === 'clique' ? 'selected' : ''}>Clique direto oculta/exibe</option></select></label>
        ${n.alternar !== 'clique' ? `<label class="map-panel-field" title="Quanto tempo segurar a célula para ocultar/exibir a camada"><span>Tempo de segurar (s)</span><input type="number" id="gls-tempo" min="0.2" max="5" step="0.1" value="${+n.tempoSegurar || 1}" style="width:5em"></label>` : ''}
        <div class="grupoConfig-sec">Tabela da linha <small>(arraste sobre as células para selecionar um retângulo)</small></div>
        <div class="grupoConfig-dim"><label>Colunas <input type="number" id="gls-cols" min="1" max="16" value="${g.cols}"></label><label>Linhas <input type="number" id="gls-rows" min="1" max="16" value="${g.rows}"></label>
          <button type="button" class="btn sm" data-a="mesclar" ${R ? '' : 'disabled'} title="Junta as células selecionadas num bloco só (colspan/rowspan)">🔗 Mesclar</button>
          <button type="button" class="btn sm secondary" data-a="separar" ${R ? '' : 'disabled'} title="Desfaz as mesclas dentro da seleção">✂️ Separar</button></div>
        <div class="grupoConfig-grade" style="grid-template-columns:repeat(${g.cols},minmax(0,1fr));grid-template-rows:repeat(${g.rows},30px)">
          ${G().blocos(g).map((b) => { const l = b.layerId && T().camada(m, b.layerId); return `<div class="grupoConfig-bloco ${naSel(b) ? 'sel' : ''} ${b.key === st.bloco ? 'alvo' : ''} ${l && l.bloqueada ? 'camadaBloq' : ''}" data-key="${b.key}" style="${G().estilo(b)}" title="${l ? esc(l.nome) : 'Célula livre'} — clique para escolher esta célula; depois clique numa sub-camada abaixo para pô-la aqui">${l ? esc(n.estilo === 'nome' ? T().rotuloCurto(l) : l.nome) : '—'}</div>`; }).join('')}
        </div>` : ''}
        <div class="grupoConfig-sec">Sub-camadas (${todas.length})</div>
        <div class="grupoConfig-lista">${arvore(n.id, 0) || '<div class="grupoConfig-item" style="opacity:.6">Vazio — arraste camadas para dentro na janela Camadas.</div>'}</div>
        ${sel ? `
        <div class="grupoConfig-edit">
          <div class="grupoConfig-sec">Editar: ${esc(sel.nome)}</div>
          <label class="map-panel-field"><span>Nome</span><input type="text" id="gls-c-nome" value="${esc(sel.nome)}"></label>
          <label class="map-panel-field" title="Texto curto mostrado na célula na apresentação 'Nome · células · olho' (vazio = iniciais automáticas)"><span>Rótulo curto</span><input type="text" id="gls-c-abrev" maxlength="4" placeholder="${esc(T().rotuloCurto(Object.assign({}, sel, { abrevCamada: '' })))}" value="${esc(sel.abrevCamada || '')}" style="width:5em"></label>
          <label class="map-panel-field"><span>Opacidade</span><input type="range" id="gls-c-op" min="0" max="255" value="${sel.opacidade ?? 255}" style="flex:1"><input type="number" id="gls-c-opn" min="0" max="255" value="${sel.opacidade ?? 255}" style="width:4.4em"></label>
          <label class="map-panel-field"><span>Visível</span><input type="checkbox" id="gls-c-vis" ${T().visivelProprio(sel) ? 'checked' : ''}></label>
          <label class="map-panel-field" title="Bloqueada: visível, mas não pode ser alvo de edição nem de destaque (2D e 3D)"><span>Bloqueada</span><input type="checkbox" id="gls-c-bloq" ${sel.bloqueada ? 'checked' : ''}></label>
          <div class="grupoConfig-dim" title="Posição desta sub-camada na lista da pasta (só organização: a ordem não muda o que fica por cima no desenho)"><span>Ordem</span><button type="button" class="btn sm secondary" data-a="sobe" title="Para cima: troca esta sub-camada de lugar com a que está logo acima dela na lista da pasta (na linha em grade, com a célula anterior). Só muda a organização da lista — não muda o que é desenhado por cima.">↑</button><button type="button" class="btn sm secondary" data-a="desce" title="Para baixo: troca esta sub-camada de lugar com a que está logo abaixo dela na lista da pasta (na linha em grade, com a célula seguinte). Só muda a organização da lista — não muda o que é desenhado por cima.">↓</button>
            <button type="button" class="btn sm secondary" data-a="ativa" title="${mv._activeLayerId === sel.id ? 'Esta já é a camada ativa: tudo o que você criar agora (paredes, objetos, medidas…) entra nela.' : 'Ativar: torna esta a camada ativa (a mesma que fica destacada na janela Camadas). Tudo o que você criar depois (paredes, objetos, medidas…) passa a entrar nela.'}">🎯 ${mv._activeLayerId === sel.id ? 'Ativa' : 'Ativar'}</button></div>
          <div class="grupoConfig-sec" title="Um pequeno programa em JavaScript guardado nesta camada. Ele roda isolado (sandbox): só enxerga 'entidade' (esta camada), 'cena' (os objetos do mapa), 'tempo', 'console', 'aguardar', 'depois' e 'aCada' — não alcança o resto do app, e um laço sem fim é interrompido. Serve para automatizar mudanças na camada (ex.: piscar, mudar a opacidade, achar objetos pelo nome).">Script da camada <small>(sandbox — SDK ScriptableEntity)</small></div>
          <textarea id="gls-c-script" rows="5" spellcheck="false" style="width:100%;font-family:monospace;font-size:12px" title="Código do script desta camada. Escreva uma função executar() — ela roda quando você clica em ▶ Executar. Exemplos: entidade.set('opacidade', 128) deixa a camada meio transparente; cena.encontrar('Mesa') devolve os objetos com esse nome ou tipo; aCada(1000, () => …) repete a cada segundo. O texto fica guardado no mapa ao sair do campo.">${esc(sel.scriptCamada || SCRIPT_PADRAO)}</textarea>
          <div class="grupoConfig-dim"><button type="button" class="btn sm" data-a="script" title="Executar: guarda o texto e roda a função executar() do script, nesta camada. O resultado (ou o erro, em português) aparece ao lado; erros não quebram o app. As mensagens de console.log vão para o console do navegador (F12).">▶ Executar</button><span class="grupoConfig-status" id="gls-status"></span></div>
        </div>` : ''}
        <div class="map-panel-actions" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-top:12px">
          ${/* [319ª] botões de acordo com o tipo — aba: desfazer aba / excluir aba inteira / transformar em pasta; pasta: desfazer pasta / excluir
              pasta inteira / transformar em aba; camadas fundidas (não são pasta): 🔓 desfundir / 📁 transformar em pasta / excluir as camadas fundidas */ ''}
          ${comp && !aba ? `<button type="button" class="btn sm secondary" data-a="dissolver" title="Desfundir: as camadas saem do retângulo e voltam a ser linhas separadas, no mesmo lugar da lista (nada é apagado; o conteúdo de cada camada não muda)">🔓 Desfundir</button>`
          : `<button type="button" class="btn sm secondary" data-a="dissolver" title="${aba ? 'Desfaz a aba' : 'Desfaz a pasta'}: o que está dentro sobe um nível, no mesmo lugar (nada é apagado)">${aba ? '📤 Desfazer aba' : '📤 Desfazer pasta'}</button>`}
          ${aba ? `<button type="button" class="btn sm secondary" data-a="converter" title="Transforma esta aba numa PASTA (diretório: duplo clique entra), no mesmo lugar da lista; o conteúdo continua dentro dela">📁 Transformar em pasta</button>`
          : comp ? `<button type="button" class="btn sm secondary" data-a="em-pasta" title="Transforma estas camadas fundidas numa PASTA comum, no mesmo lugar: as camadas ficam juntas, dentro dela, cada uma na sua linha">📁 Transformar em pasta</button>`
          : `<button type="button" class="btn sm secondary" data-a="converter" title="Transforma esta pasta numa ABA (as abas ficam no 1º nível: ela sobe para o topo da lista; o conteúdo continua dentro dela; em &quot;Todas&quot;, a aba aparece no formato Árvore)">🗂️ Transformar em aba</button>`}
          <button type="button" class="btn sm" data-a="fechar">Fechar</button>
        </div>`;
      this._ligar(n, g, sel);
    },
    _ligar(n, g, sel) {
      const st = this._st, el = this._el, mv = st.mv, m = mv._map, q = (s) => el.querySelector(s);
      el.querySelectorAll('[data-a="fechar"]').forEach((b) => { b.onclick = () => this.fechar(); });
      this._arrastarJanela(q('.grupoConfig-head'));
      q('#gls-nome').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };   /* [368ª] */
      q('#gls-nome').onchange = (e) => this._aplicar(n.tipo === 'aba' ? 'Aba renomeada' : n.formato === 'compacto' ? 'Camadas fundidas renomeadas' : 'Pasta renomeada', () => { n.nome = e.target.value || n.nome; });
      const ex = q('#gls-exibicao'); if (ex) ex.onchange = (e) => this._aplicar('Formato de exibição da pasta', () => { if (e.target.value === 'arvore') { n.exibicao = 'arvore'; n.expandido = true; if (st.mv._camadasPasta === n.id) st.mv._camadasPasta = n.pai && T().no(m, n.pai) && T().no(m, n.pai).tipo !== 'aba' ? n.pai : null; } else delete n.exibicao; });   /* [319ª] */
      const ep = q('[data-a="em-pasta"]'); if (ep) ep.onclick = () => this._aplicar('Camadas fundidas transformadas em pasta', () => { n.formato = 'pasta'; n.expandido = true; });   /* [319ª] */
      q('#gls-vis').onchange = (e) => this._aplicar(`"${n.nome}" ${e.target.checked ? 'exibido' : 'ocultado'}`, () => T().definirVisivelNo(m, n.id, e.target.checked));
      const fm = q('#gls-formato');
      if (fm) fm.onchange = (e) => this._aplicar(n.tipo === 'aba' ? 'Formato da aba' : 'Formato da pasta', () => { n.formato = e.target.value; if (n.formato === 'compacto' && !n.grade) n.grade = G().padrao(T().filhos(m, n.id).filter((f) => f.tipo === 'camada').length); });
      const es = q('#gls-estilo'); if (es) es.onchange = (e) => this._aplicar('Apresentação das camadas fundidas', () => { n.estilo = e.target.value; });
      const al = q('#gls-alternar'); if (al) al.onchange = (e) => this._aplicar('Visibilidade na célula', () => { n.alternar = e.target.value; });
      const tp = q('#gls-tempo'); if (tp) tp.onchange = (e) => this._aplicar('Tempo de segurar', () => { n.tempoSegurar = Math.max(0.2, Math.min(5, +e.target.value || 1)); });   /* [228ª] */
      if (g) {
        const dim = () => this._aplicar('Tabela das camadas fundidas redimensionada', () => { G().redimensionar(n.grade, +q('#gls-cols').value || 1, +q('#gls-rows').value || 1); st.ret = null; });
        q('#gls-cols').onchange = dim; q('#gls-rows').onchange = dim;
        const R = () => st.ret;
        q('[data-a="mesclar"]').onclick = () => { const r = R(); if (!r) return; this._aplicar('Células mescladas', () => { G().mesclar(n.grade, r.r0, r.c0, r.r1, r.c1); st.ret = null; mv._camadasOrdenarPelaGrade(n); }); };
        q('[data-a="separar"]').onclick = () => { const r = R(); if (!r) return; this._aplicar('Células separadas', () => { G().separar(n.grade, r.r0, r.c0, r.r1, r.c1); st.ret = null; }); };
        let arr = null;
        el.querySelectorAll('.grupoConfig-bloco').forEach((b) => {
          const k = G().lerChave(b.dataset.key), bl = G().blocoEm(n.grade, k.r, k.c);
          b.addEventListener('pointerdown', (e) => { e.preventDefault(); arr = { r0: bl.r, c0: bl.c, r1: bl.r + bl.rs - 1, c1: bl.c + bl.cs - 1, moveu: false }; });
          b.addEventListener('pointerenter', () => {
            if (!arr) return; arr.moveu = true;
            arr.r0 = Math.min(arr.r0, bl.r); arr.c0 = Math.min(arr.c0, bl.c); arr.r1 = Math.max(arr.r1, bl.r + bl.rs - 1); arr.c1 = Math.max(arr.c1, bl.c + bl.cs - 1);
            el.querySelectorAll('.grupoConfig-bloco').forEach((x) => { const kk = G().lerChave(x.dataset.key); x.classList.toggle('sel', kk.r >= arr.r0 && kk.r <= arr.r1 && kk.c >= arr.c0 && kk.c <= arr.c1); });
          });
          b.addEventListener('pointerup', () => {
            if (!arr) return; const a = arr; arr = null;
            if (a.moveu) { st.ret = { r0: a.r0, c0: a.c0, r1: a.r1, c1: a.c1 }; st.bloco = null; }
            else { st.bloco = b.dataset.key; st.ret = { r0: bl.r, c0: bl.c, r1: bl.r + bl.rs - 1, c1: bl.c + bl.cs - 1 }; if (bl.layerId) st.sel = bl.layerId; }
            this.desenhar();
          });
          b.addEventListener('dragover', (e) => e.preventDefault());
          b.addEventListener('drop', (e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/x-camada'); if (id) this.porNaCelula(id, b.dataset.key); });
        });
      }
      el.querySelectorAll('.grupoConfig-item[data-cam]').forEach((it) => {
        it.onclick = () => { if (g && st.bloco) { this.porNaCelula(it.dataset.cam, st.bloco); st.bloco = null; return; } st.sel = it.dataset.cam; this.desenhar(); };
        it.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-camada', it.dataset.cam); });
      });
      el.querySelector('[data-a="dissolver"]').onclick = () => { st.mv._camadasAplicar(n.tipo === 'aba' ? 'Aba desfeita' : n.formato === 'compacto' ? 'Camadas desfundidas' : 'Pasta desfeita', () => T().dissolver(m, n.id)); this.fechar(); };
      /* [235ª] "Deve ser possível transformar uma aba em um grupo e vice versa." */
      const cv = el.querySelector('[data-a="converter"]'); if (cv) cv.onclick = () => this._aplicar(n.tipo === 'aba' ? 'Aba transformada em pasta' : 'Pasta transformada em aba', () => T().converter(m, n.id));
      const cp = el.querySelector('[data-a="converter-pasta"]'); if (cp) cp.onclick = () => this._aplicar('Aba transformada em pasta', () => T().converter(m, n.id, 'pasta'));   /* [245ª] */
      if (!sel) return;
      q('#gls-c-nome').onchange = (e) => this._aplicar('Sub-camada renomeada', () => Mapping.renameLayer(m, sel.id, e.target.value));
      q('#gls-c-abrev').onchange = (e) => this._aplicar('Rótulo curto', () => { const v = e.target.value.trim(); if (v) sel.abrevCamada = v; else delete sel.abrevCamada; });
      const op = (v, final) => { v = Math.max(0, Math.min(255, parseInt(v, 10) || 0)); q('#gls-c-op').value = v; q('#gls-c-opn').value = v; if (final) this._aplicar('Opacidade da sub-camada', () => Mapping.setLayerOpacity(m, sel.id, v)); else { Mapping.setLayerOpacity(m, sel.id, v); mv._renderer?.setMapData(m); mv._redrawDirty = true; } };
      q('#gls-c-op').oninput = (e) => op(e.target.value, false); q('#gls-c-op').onchange = (e) => op(e.target.value, true); q('#gls-c-opn').onchange = (e) => op(e.target.value, true);
      q('#gls-c-vis').onchange = (e) => this._aplicar('Visibilidade da sub-camada', () => T().definirVisivelCamada(m, sel.id, e.target.checked));
      q('#gls-c-bloq').onchange = (e) => this._aplicar('Bloqueio da sub-camada', () => Mapping.setLayerLocked(m, sel.id, e.target.checked));
      const passo = (dir) => () => this._aplicar('Ordem da sub-camada', () => {
        const pai = sel.grupoPai || null, gp = T().no(m, pai);
        if (gp && gp.formato === 'compacto') {
          const bl = G().blocos(gp.grade).filter((b) => b.layerId), i = bl.findIndex((b) => b.layerId === sel.id), j = i + dir;
          if (i < 0 || j < 0 || j >= bl.length) return false;
          gp.grade.celulas[bl[i].key] = bl[j].layerId; gp.grade.celulas[bl[j].key] = sel.id; mv._camadasOrdenarPelaGrade(gp); return true;
        }
        const ir = T().filhos(m, pai), i = ir.findIndex((f) => f.tipo === 'camada' && f.id === sel.id), v = ir[i + dir];
        return v ? T().mover(m, { tipo: 'camada', id: sel.id }, dir < 0 ? 'antes' : 'depois', { tipo: v.tipo === 'camada' ? 'camada' : 'grupo', id: v.id }) : false;
      });
      q('[data-a="sobe"]').onclick = passo(-1); q('[data-a="desce"]').onclick = passo(1);
      q('[data-a="ativa"]').onclick = () => { mv._activeLayerId = sel.id; mv._saveMap(); mv._renderLayersPanel(); this.desenhar(); };
      q('#gls-c-script').onchange = (e) => { sel.scriptCamada = e.target.value; mv._saveMap(); };
      /* [253ª] as teclas digitadas no script não podem virar atalhos do mapa (Delete, letras, Ctrl+Z…) */
      q('#gls-c-script').addEventListener('keydown', (e) => e.stopPropagation());
      q('[data-a="script"]').onclick = () => this.rodarScript(sel.id);
    },
    porNaCelula(layerId, key) {
      const st = this._st; if (!st) return;
      const m = st.mv._map, n = T().no(m, st.id); if (!n || !n.grade) return;
      this._aplicar('Sub-camada posta na célula', () => {
        const l = T().camada(m, layerId); if (!l) return false;
        if ((l.grupoPai || null) !== n.id) T().mover(m, { tipo: 'camada', id: layerId }, 'dentro', { id: n.id });
        G().atribuir(n.grade, key, layerId); st.mv._camadasOrdenarPelaGrade(n);
      });
    },
    rodarScript(layerId) {
      const st = this._st; if (!st) return null;
      const mv = st.mv, m = mv._map, l = T().camada(m, layerId), out = this._el && this._el.querySelector('#gls-status');
      const ta = this._el && this._el.querySelector('#gls-c-script'); if (ta) l.scriptCamada = ta.value;
      const SB = window.ScriptSandboxEngine;
      if (!SB) { if (out) out.textContent = 'Sandbox indisponível.'; return null; }
      try {
        const mod = SB.executar(l.scriptCamada || SCRIPT_PADRAO, l, { map: m });
        const r = mod && typeof mod.executar === 'function' ? mod.executar() : undefined;
        mv._renderer?.setMapData(m); mv._redrawDirty = true; mv._saveMap(); mv._renderLayersPanel();
        /* [253ª] redesenha a janela (os campos mostravam o valor antigo — ex.: opacidade mudada pelo script) e mantém o resultado à vista */
        if (this._el && document.activeElement && this._el.contains(document.activeElement)) document.activeElement.blur();
        this.desenhar(); const out2 = this._el && this._el.querySelector('#gls-status');
        if (out2) out2.textContent = '✔ executado' + (r !== undefined ? ' → ' + String(r).slice(0, 60) : '');
        return { ok: true, r };
      } catch (e) { if (out) out.textContent = '✖ ' + String(e && e.message || e).slice(0, 120); return { ok: false, erro: String(e && e.message || e) }; }
    },
    _arrastarJanela(h) {
      if (!h) return; const el = this._el;
      h.style.cursor = 'move';
      h.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        /* [228ª] sem "salto": parte da posição atual (em px de CSS, do estilo computado) e soma só o deslocamento do ponteiro, convertido pela
           escala da página (zoom/transform do app fazem 1 px de tela ≠ 1 px de CSS) */
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el), k = el.offsetWidth / Math.max(1, r.width);
        const l0 = parseFloat(cs.left) || 0, t0 = parseFloat(cs.top) || 0, x0 = e.clientX, y0 = e.clientY;
        el.style.left = l0 + 'px'; el.style.top = t0 + 'px';
        const mv = (ev) => { el.style.left = Math.max(-el.offsetWidth + 60, l0 + (ev.clientX - x0) * k) + 'px'; el.style.top = Math.max(0, t0 + (ev.clientY - y0) * k) + 'px'; };
        const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      });
    },
  };
  window.GroupLayerSettings = GroupLayerSettings;
})();
