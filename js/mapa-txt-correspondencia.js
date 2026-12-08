/**
 * [315ª] Janela de correspondência "mapa em texto ↔ planta 2D / 3D" (window.MapaTxtCorrespondencia).
 *
 * Pedido: "Sobre o mapa txt, deve ter uma janela de correspondência no estilo do exportar uma versão do app no modo detalhado. De um
 * lado fica o mapa txt (editável) e do outro lado da janela fica o 2D ou 3D (selecionável). No lado do txt, ao posicionar o cursor em
 * uma parte do texto, há um destaque no objeto correspondente no lado do mapa 2D/3D. Deve ser possível configurar qual a ação quando um
 * mapa sem legenda deve tomar, se ignora tudo e um modo de ir perguntado ou poder definir o que significa cada caractere não reconhecido."
 *
 * Como funciona:
 *  - o texto é lido pelo mesmo ASCIIMapParser da importação, com opc.manterTxt — cada parede, porta, janela e objeto lido guarda a
 *    origem no texto (_txt = { l0, l1, c0, c1, chave }: linhas 1‥n, colunas em caracteres a partir de 0);
 *  - cursor no texto → destaca no 2D/3D tudo que nasceu daquele caractere (a chave "g" da estação de trabalho cria mesa, PC, monitor…);
 *    cursor numa linha da legenda ("g = estacao_trabalho") → destaca todos os objetos daquela chave;
 *  - clique no 2D/3D → seleciona o trecho correspondente no texto (e marca as células no fundo do texto, inclusive paredes verticais);
 *  - opções (guardadas neste aparelho, localStorage 'mapaTxt315'): tamanho da célula de grade automática (arquivos sem a linha
 *    "grade [C x L] = [Wm x Cm]"), legenda padrão para arquivos sem legenda e o que fazer com caracteres sem legenda:
 *    'ignorar' (pula), 'perguntar' (uma janela pergunta na importação) ou 'definir' (tabela caractere → modelo);
 *  - MapaTxtCorrespondencia.opcoesImport() é usado pela importação normal (TextMapas.ler), então as mesmas escolhas valem lá.
 */
(function () {
  'use strict';

  const CHAVE = 'mapaTxt315';
  const PADRAO = { celulaX: 0.35, celulaZ: 0.7, desconhecidos: 'perguntar', mapaChars: {}, legendaPadrao: true, vista: '2d', textoModo: 'simples', qualidade3D: 'simples' };   /* [321ª] textoModo 'simples' | 'exato'; qualidade3D 'simples' | 'ver3d' */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'ok', duration: d || 3500 }); } catch (e) { /* sem UI */ } };

  function opcoes() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { o = {}; }
    const r = Object.assign({}, PADRAO, o); r.mapaChars = Object.assign({}, (o && o.mapaChars) || {}); return r;
  }
  function salvar(o) { try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch (e) { /* armazenamento bloqueado: vale só nesta sessão */ } }

  /** Opções para o ASCIIMapParser na importação normal (Configurações › Importar backup). */
  function opcoesImport() {
    const o = opcoes();
    return { celulaX: o.celulaX, celulaZ: o.celulaZ, desconhecidos: o.desconhecidos, legendaPadrao: o.legendaPadrao !== false,
      mapaChars: o.desconhecidos === 'ignorar' ? {} : o.mapaChars, perguntar: perguntar };
  }

  /** Lista de modelos aceitos na legenda (tipos de objeto + conjuntos prontos como "estacao_trabalho"). */
  function modelos() {
    const T = window.TextMapas || {}; let l = [];
    try { l = l.concat(T.tipos ? T.tipos() : []); } catch (e) { /* idem */ }
    try { l = l.concat(Object.keys(T.COMPOSTOS || {})); } catch (e) { /* idem */ }
    return Array.from(new Set(l)).sort();
  }
  const datalist = (id) => '<datalist id="' + id + '">' + modelos().map((m) => '<option value="' + esc(m) + '">').join('') + '</datalist>';

  // ───────────────────────── "ir perguntando": caracteres sem legenda na importação ─────────────────────────
  /** lista: [{ char, n, ln }] → Promise<{ char: "modelo [modificadores]" }> (vazio = ignorar). */
  function perguntar(lista) {
    return new Promise((resolve) => {
      const o = opcoes(), dl = 'mtc-dl-' + Date.now();
      const m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'mtc-perguntar'; m.style.zIndex = 100060;
      m.innerHTML = '<div class="modal-sheet" style="max-width:560px;text-align:left"><div class="handle"></div>'
        + '<h3 style="margin-top:0">❓ Caracteres sem legenda</h3>'
        + '<p class="d" style="font-size:12.5px;margin:0 0 8px">O desenho tem caracteres que não são parede, vão nem chave da legenda. Diga o que cada um é '
        + '(modelo e, se quiser, modificadores: <code>cadeira virada para o norte</code>, <code>extintor na parede</code>, <code>projetor no teto haste 0.3</code>) ou deixe vazio para ignorar.</p>'
        + '<div style="max-height:46vh;overflow:auto">' + lista.map((x) => '<div style="display:flex;gap:8px;align-items:center;margin:4px 0">'
          + '<code style="font-size:16px;min-width:2.2em;text-align:center;background:rgba(255,255,255,.08);border-radius:4px">' + esc(x.char) + '</code>'
          + '<span class="d" style="font-size:11.5px;min-width:9.5em">' + x.n + '× (1ª na linha ' + x.ln + ')</span>'
          + '<input type="text" list="' + dl + '" data-ch="' + esc(x.char) + '" value="' + esc(o.mapaChars[x.char] || '') + '" placeholder="ignorar" style="flex:1;min-width:0"></div>').join('') + '</div>'
        + datalist(dl)
        + '<label style="display:block;font-size:12.5px;margin:8px 0"><input type="checkbox" data-lembrar checked> Lembrar estas definições (ficam na tabela "Definir cada caractere" da janela de correspondência)</label>'
        + '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="btn secondary sm" data-a="ignorar">Ignorar todos</button><button class="btn sm" data-a="ok">Aplicar</button></div></div>';
      document.body.appendChild(m);
      const fim = (v) => { m.remove(); resolve(v); };
      m.querySelector('[data-a="ignorar"]').onclick = () => fim({});
      m.querySelector('[data-a="ok"]').onclick = () => {
        const r = {}; m.querySelectorAll('input[data-ch]').forEach((i) => { const v = i.value.trim(); if (v) r[i.dataset.ch] = v; });
        if (m.querySelector('[data-lembrar]').checked && Object.keys(r).length) { const oo = opcoes(); Object.assign(oo.mapaChars, r); salvar(oo); }
        fim(r);
      };
    });
  }

  // ───────────────────────── utilidades de texto (linha/coluna ↔ posição) ─────────────────────────
  /** posição UTF-16 do textarea → { ln (1‥n), col (em caracteres, 0‥) } */
  function lnCol(txt, pos) {
    const antes = txt.slice(0, pos), ln = antes.split('\n').length, ini = antes.lastIndexOf('\n') + 1;
    return { ln, col: Array.from(antes.slice(ini)).length };
  }
  /** { ln, col } → posição UTF-16 */
  function posDe(linhas, ln, col) {
    let p = 0; for (let i = 0; i < ln - 1 && i < linhas.length; i++) p += linhas[i].length + 1;
    return p + Array.from(linhas[ln - 1] || '').slice(0, col).join('').length;
  }
  const cobre = (t, ln, col) => t && ln >= t.l0 && ln <= t.l1 && col >= t.c0 && col <= t.c1;
  /** células (ln, col) de um _txt (parede vertical = uma coluna em várias linhas) */
  function celulas(t) { const r = []; if (!t) return r; for (let l = t.l0; l <= t.l1; l++) for (let c = t.c0; c <= t.c1; c++) r.push(l + ':' + c); return r; }

  // ───────────────────────── estilo (injetado uma vez) ─────────────────────────
  function css() {
    if (document.getElementById('mtc-css')) return;
    const s = document.createElement('style'); s.id = 'mtc-css';
    s.textContent = `
      .mtc-sheet { max-width: min(1500px, 97vw); width: 97vw; text-align: left; position: relative; }
      .mtc-x { position: absolute; top: 8px; right: 10px; z-index: 3; width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--border, #444); background: var(--surface-2, #1b2130); color: var(--text, #eee); font-size: 16px; line-height: 1; cursor: default; }
      .mtc-x:hover { border-color: #38bdf8; background: #22324a; }
      .mtc-nav3d { position: absolute; right: 8px; top: 8px; display: flex; flex-direction: column; gap: 4px; z-index: 2; }
      .mtc-nav3d button { width: 34px; height: 30px; padding: 0; font-size: 14px; }
      .mtc-dica3d { position: absolute; left: 8px; bottom: 6px; font-size: 11px; color: rgba(255,255,255,.55); pointer-events: none; z-index: 2; }
      .mtc-corpo { display: grid; grid-template-columns: minmax(300px, 1fr) minmax(300px, 1fr); gap: 12px; align-items: stretch; }
      @media (max-width: 900px) { .mtc-corpo { grid-template-columns: 1fr; } }
      .mtc-col { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .mtc-barra { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; }
      .mtc-ed { position: relative; height: 58vh; min-height: 260px; border: 1px solid var(--border, #333); border-radius: 8px; overflow: hidden; background: #0b0e13; }
      .mtc-ed pre, .mtc-ed textarea { position: absolute; inset: 0; margin: 0; padding: 8px 10px; font: 13px/1.35 ui-monospace, Consolas, "Cascadia Mono", "DejaVu Sans Mono", monospace;
        white-space: pre; tab-size: 4; letter-spacing: 0; border: 0; box-sizing: border-box; }
      .mtc-ed pre { color: transparent; overflow: hidden; pointer-events: none; }
      .mtc-ed pre mark { background: rgba(255, 196, 0, .38); color: transparent; border-radius: 2px; }
      .mtc-ed pre mark.leg { background: rgba(80, 170, 255, .30); }
      .mtc-ed textarea { background: transparent; color: #e8e8e8; caret-color: #ffd54f; resize: none; overflow: auto; outline: none; }
      .mtc-vista { position: relative; height: 58vh; min-height: 260px; border: 1px solid var(--border, #333); border-radius: 8px; overflow: hidden; background: #0b0e13; }
      .mtc-vista canvas { display: block; width: 100%; height: 100%; touch-action: none; }
      .mtc-info { font-size: 12px; min-height: 2.6em; color: var(--text-dim, #aaa); }
      .mtc-info b { color: var(--text, #eee); }
      .mtc-opc { font-size: 12px; border: 1px solid var(--border, #333); border-radius: 8px; padding: 6px 8px; }
      .mtc-opc summary { cursor: pointer; font-weight: 600; }
      .mtc-opc input[type=number] { width: 5.2em; }
      .mtc-tab { width: 100%; border-collapse: collapse; margin-top: 4px; }
      .mtc-tab td { padding: 2px 4px; border-bottom: 1px solid var(--border, #333); }
      .mtc-tab code { font-size: 14px; }
      .mtc-av { max-height: 110px; overflow: auto; font-size: 11.5px; }
      .mtc-av div { padding: 1px 0; cursor: pointer; } .mtc-av div:hover { text-decoration: underline; }
    `;
    document.head.appendChild(s);
  }

  // ═════════════════════════════ a janela ═════════════════════════════
  const J = {
    _m: null, _texto: '', _r: null, _sel: [], _selTxt: null, _vista: '2d', _andar: 'todos', _eng: null, _t: 0,

    /** opc: { texto, nome } — sem texto, começa com o mapa atual convertido em planta ASCII. */
    async abrir(opc) {
      opc = opc || {}; css(); this.fechar();
      /* [319ª] "Esta janela deve estar acessível na janela 'Ferramentas' do mapa 2D para poder se fazer um mapa diretamente com texto [...] o mapa
         feito será o próprio mapa atual, deste modo o botão 'Mapa atual' será redundante." — modo 'mapaAtual' (aberta pela ferramenta 🔤 Mapa em
         texto): o texto é o mapa atual, o botão principal aplica nele mesmo; o botão "🗺️ Mapa atual" saiu (era redundante). */
      this._modo = opc.modo === 'mapaAtual' ? 'mapaAtual' : 'importar';
      const o = opcoes(); this._vista = o.vista === '3d' ? '3d' : '2d';
      let texto = opc.texto;
      this._doMapa = texto == null;
      if (texto == null) { try { const m = (window.MapView && MapView._map) || (window.DB && await DB.getOrCreateSingleMap()); texto = m ? new ASCIIMapParser().toText(m, { exato: o.textoModo === 'exato' }) : ''; } catch (e) { texto = ''; } }   /* [321ª] simplificado (padrão) ou exato */
      if (!texto) { try { texto = ASCIIMapParser.exemplo(); } catch (e) { texto = ''; } }
      this._nome = opc.nome || '';
      const dl = 'mtc-dl-j';
      const m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'mapa-txt-corresp';
      m.innerHTML = `<div class="modal-sheet mtc-sheet"><div class="handle"></div><button type="button" class="mtc-x" data-a="x" title="Fechar (Esc)">✕</button>
        <h3 style="margin-top:0">${this._modo === 'mapaAtual' ? '🔤 Mapa em texto — o mapa atual' : '🔍 Correspondência: mapa em texto ↔ planta'}${this._nome ? ' — ' + esc(this._nome) : ''}</h3>
        <div class="mtc-corpo">
          <div class="mtc-col">
            <div class="mtc-barra">
              <b>📄 Texto (editável)</b>
              <label class="btn secondary sm" style="cursor:pointer" title="Abrir um .txt (planta ASCII)">📂 Abrir .txt<input type="file" accept=".txt,text/plain" data-a="arq" hidden></label>
              <button class="btn secondary sm" data-a="exemplo" title="Troca o texto pelo exemplo comentado (pede confirmação)">🔤 Exemplo</button>
              <button class="btn secondary sm" data-a="baixar" title="Baixar o texto como .txt">⬇️ .txt</button>
              <label title="Simplificado (padrão): uma linha de legenda por tipo de item (tipo, tamanho, elevação e direção), posições na grade. Exato: além disso, uma seção 'exato:' com os valores de cada objeto (posição, elevação, ângulo, tamanho…) — o 3D sai igual ao do Ver em 3D para os objetos.">Texto do mapa <select data-a="textoModo" style="width:auto;min-width:0;height:auto;padding:2px 6px;font-size:12px"><option value="simples">simplificado</option><option value="exato">exato (cada item)</option></select></label>
            </div>
            <div class="mtc-ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" wrap="off" autocomplete="off" autocapitalize="off"></textarea></div>
            <div class="mtc-info" data-info>Posicione o cursor no texto para ver a correspondência.</div>
          </div>
          <div class="mtc-col">
            <div class="mtc-barra">
              <b>🗺️ Planta</b>
              <span class="exp-abas" style="display:inline-flex;gap:4px">
                <button type="button" class="btn sm ${this._vista === '2d' ? '' : 'secondary'}" data-vista="2d">2D</button>
                <button type="button" class="btn sm ${this._vista === '3d' ? '' : 'secondary'}" data-vista="3d">3D</button>
              </span>
              <label style="display:inline-flex;gap:4px;align-items:center">Andar <select data-a="andar" style="width:auto;min-width:0;height:auto;padding:2px 6px;font-size:12px"><option value="todos">todos</option></select></label>
              <label class="mtc-q3d" style="display:none;gap:4px;align-items:center" title="Simples (padrão): sem sombras, resolução média — leve. Como o Ver em 3D: as mesmas configurações do Ver em 3D (para PCs mais potentes).">3D <select data-a="q3d" style="width:auto;min-width:0;height:auto;padding:2px 6px;font-size:12px"><option value="simples">simples</option><option value="ver3d">como o Ver em 3D</option></select></label>
              <span data-resumo class="d"></span>
            </div>
            <div class="mtc-vista"><canvas data-c2></canvas></div>
            <details class="mtc-opc" data-avisos-box><summary>⚠️ Avisos da leitura <span data-navisos></span></summary><div class="mtc-av" data-avisos></div></details>
          </div>
        </div>
        <details class="mtc-opc" style="margin-top:8px" ${o.desconhecidos === 'definir' ? 'open' : ''}><summary>⚙️ Leitura de arquivos sem configuração / sem legenda (vale também para "⬆️ Importar backup")</summary>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:6px">
            <label title="Arquivos sem a linha 'grade [C x L] = [Wm x Cm]': cada caractere vale esta largura (colunas) e esta profundidade (linhas)">Célula da grade automática:
              <input type="number" step="0.05" min="0.05" data-o="celulaX" value="${o.celulaX}"> m (coluna) ×
              <input type="number" step="0.05" min="0.05" data-o="celulaZ" value="${o.celulaZ}"> m (linha)</label>
            <label title="Para arquivos sem 'legenda:' — g = estação de trabalho, c = cadeira, m = mesa, a = armário, r = rack, pr = projetor, eee = escada, re/rd = relógios, x = extintor"><input type="checkbox" data-o="legendaPadrao" ${o.legendaPadrao !== false ? 'checked' : ''}> Usar a legenda padrão quando o arquivo não define a chave</label>
          </div>
          <div style="margin-top:6px">Caracteres sem legenda:
            <label><input type="radio" name="mtc-desc" value="ignorar" ${o.desconhecidos === 'ignorar' ? 'checked' : ''}> ignorar todos</label>
            <label><input type="radio" name="mtc-desc" value="perguntar" ${o.desconhecidos === 'perguntar' ? 'checked' : ''}> ir perguntando (na importação)</label>
            <label><input type="radio" name="mtc-desc" value="definir" ${o.desconhecidos === 'definir' ? 'checked' : ''}> definir cada caractere</label>
          </div>
          <table class="mtc-tab" data-tab></table>
          <div class="mtc-barra" style="margin-top:4px"><input type="text" data-novo-ch maxlength="4" placeholder="caractere" style="width:6em">
            <input type="text" data-novo-mod list="${dl}" placeholder="modelo (ex.: mesa_escritorio virada para o sul)" style="flex:1;min-width:12em">
            <button class="btn secondary sm" data-a="def-add">➕ Definir</button></div>
          ${datalist(dl)}
        </details>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:10px">
          <button class="btn secondary sm" data-a="fechar">Fechar</button>
          ${this._modo === 'mapaAtual'
            ? `<button class="btn secondary sm" data-a="novo" title="Cria um mapa novo com este conteúdo e passa a usá-lo (o mapa atual não muda)">➕ Salvar como novo mapa</button>
          <button class="btn sm" data-a="substituir" title="Grava o texto no mapa atual: o conteúdo dele passa a ser o deste texto (pede confirmação; itens e fotos vinculados não são apagados)">✅ Aplicar ao mapa atual</button>`
            : `<button class="btn secondary sm" data-a="substituir" title="Apaga o conteúdo do mapa atual e coloca este no lugar (mesmo mapa)">♻️ Substituir o mapa atual</button>
          <button class="btn sm" data-a="novo" title="Cria um mapa novo com este conteúdo e passa a usá-lo">➕ Abrir como novo mapa</button>`}
        </div></div>`;
      document.body.appendChild(m); this._m = m;
      const ta = this._ta = m.querySelector('textarea'), bk = this._bk = m.querySelector('.mtc-ed pre');
      ta.value = texto;
      this._cv = m.querySelector('[data-c2]');
      /* texto: reler com pausa; cursor → destaque; rolagem do fundo junto com o texto */
      ta.addEventListener('input', () => { clearTimeout(this._t); this._t = setTimeout(() => this._ler(), 350); });
      ['keyup', 'click', 'select', 'focus'].forEach((ev) => ta.addEventListener(ev, () => this._doCursor()));
      document.addEventListener('selectionchange', this._sc = () => { if (document.activeElement === ta) this._doCursor(); });
      ta.addEventListener('scroll', () => { bk.scrollTop = ta.scrollTop; bk.scrollLeft = ta.scrollLeft; });
      /* [315ª] barras de rolagem com a seta normal (o mesmo do Anotador) */
      ta.addEventListener('mousemove', (e) => { ta.style.cursor = (e.offsetX >= ta.clientWidth || e.offsetY >= ta.clientHeight) ? 'default' : ''; });
      ta.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); document.execCommand ? document.execCommand('insertText', false, '    ') : null; } });
      /* botões */
      m.addEventListener('mousedown', (e) => { if (e.target === m) this.fechar(); });
      m.querySelector('[data-a="fechar"]').onclick = () => this.fechar();
      m.querySelector('[data-a="x"]').onclick = () => this.fechar();
      this._tecla = (e) => { if (e.key === 'Escape' && this._m && !document.querySelector('.modal-backdrop[style*="100050"]')) { e.stopPropagation(); this.fechar(); } };
      document.addEventListener('keydown', this._tecla, true);
      { const st = m.querySelector('[data-a="textoModo"]'); st.value = o.textoModo === 'exato' ? 'exato' : 'simples'; if (!this._doMapa) st.disabled = true;
        st.onchange = async () => { const oo = opcoes(); oo.textoModo = st.value; salvar(oo); try { const mm = (window.MapView && MapView._map) || (window.DB && await DB.getOrCreateSingleMap()); if (mm) { ta.value = new ASCIIMapParser().toText(mm, { exato: st.value === 'exato' }); this._ler(); } } catch (e) { toast('Não foi possível gerar o texto: ' + e.message, 'warn'); } }; }
      { const sq = m.querySelector('[data-a="q3d"]'); sq.value = o.qualidade3D === 'ver3d' ? 'ver3d' : 'simples'; sq.onchange = () => { const oo = opcoes(); oo.qualidade3D = sq.value; salvar(oo); if (this._vista === '3d') { this._fim3D(); this._trocarVista('3d'); } }; }
      m.querySelector('[data-a="arq"]').onchange = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; ta.value = await f.text(); this._nome = f.name; this._ler(); e.target.value = ''; };
      /* [319ª] "Ao clicar nos botões 'Mapa atual' e 'Exemplo', deve aparecer uma janela de confirmação informando se deseja substituir o mapa atual." */
      m.querySelector('[data-a="exemplo"]').onclick = async () => {
        const ok = await this._confirmar(this._modo === 'mapaAtual' ? 'Substituir o mapa atual pelo exemplo?' : 'Substituir o texto pelo exemplo?',
          this._modo === 'mapaAtual' ? 'O texto do mapa atual, no editor, é trocado pelo exemplo comentado. O mapa só muda de verdade quando você clicar em ✅ Aplicar ao mapa atual (antes disso, Fechar descarta).' : 'O texto que está no editor é trocado pelo exemplo comentado (o que você escreveu ou importou se perde, se não tiver sido baixado).', 'Substituir');
        if (!ok) return; ta.value = ASCIIMapParser.exemplo(); this._ler();
      };
      m.querySelector('[data-a="baixar"]').onclick = () => { if (window.TextMapas) TextMapas.baixar(ta.value, (this._nome || 'planta-ascii').replace(/\.txt$/i, '') + '.txt'); };
      m.querySelector('[data-a="novo"]').onclick = () => this._aplicar('novo');
      m.querySelector('[data-a="substituir"]').onclick = () => this._aplicar('substituir');
      m.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => this._trocarVista(b.dataset.vista); });
      m.querySelector('[data-a="andar"]').onchange = (e) => { this._andar = e.target.value; this._desenhar(); };
      /* opções */
      m.querySelectorAll('[data-o]').forEach((i) => { i.onchange = () => { const oo = opcoes(); oo[i.dataset.o] = i.type === 'checkbox' ? i.checked : Math.max(0.05, +i.value || PADRAO[i.dataset.o]); salvar(oo); this._ler(); }; });
      m.querySelectorAll('input[name="mtc-desc"]').forEach((i) => { i.onchange = () => { const oo = opcoes(); oo.desconhecidos = i.value; salvar(oo); this._ler(); }; });
      m.querySelector('[data-a="def-add"]').onclick = () => {
        const ch = m.querySelector('[data-novo-ch]').value.trim(), mod = m.querySelector('[data-novo-mod]').value.trim(); if (!ch) return;
        const oo = opcoes(); if (mod) oo.mapaChars[ch] = mod; else delete oo.mapaChars[ch]; if (oo.desconhecidos === 'ignorar') oo.desconhecidos = 'definir'; salvar(oo);
        m.querySelector('[data-novo-ch]').value = ''; m.querySelector('[data-novo-mod]').value = '';
        const rd = m.querySelector('input[name="mtc-desc"][value="' + oo.desconhecidos + '"]'); if (rd) rd.checked = true; this._ler();
      };
      /* 2D: clique seleciona no texto; arrastar desloca, roda amplia */
      this._lig2D();
      this._ro = new ResizeObserver(() => this._desenhar()); this._ro.observe(m.querySelector('.mtc-vista'));
      await this._ler();
      if (this._vista === '3d') this._trocarVista('3d');
      setTimeout(() => { try { ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; ta.scrollLeft = 0; } catch (e) { /* idem */ } }, 30);
      return this;
    },

    /** [319ª] confirmação no estilo do app (sobre a janela) → Promise<boolean> */
    _confirmar(titulo, texto, sim) {
      return new Promise((res) => {
        const b = document.createElement('div'); b.className = 'modal-backdrop'; b.style.zIndex = '100050';
        b.innerHTML = '<div class="modal-sheet" style="max-width:440px"><h3 style="margin-top:0">' + esc(titulo) + '</h3><p style="font-size:13px;line-height:1.5;opacity:.9">' + esc(texto) + '</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn secondary sm" data-r="0">Cancelar</button><button class="btn sm" data-r="1">' + esc(sim || 'OK') + '</button></div></div>';
        const fim = (v) => { document.removeEventListener('keydown', tecla, true); b.remove(); res(v); };
        const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fim(false); } else if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); fim(true); } };
        document.addEventListener('keydown', tecla, true);
        b.addEventListener('mousedown', (e) => { if (e.target === b) fim(false); });
        b.querySelectorAll('[data-r]').forEach((x) => { x.onclick = () => fim(x.dataset.r === '1'); });
        document.body.appendChild(b); setTimeout(() => { const ok = b.querySelector('[data-r="1"]'); if (ok) ok.focus(); }, 0);
      });
    },
    /** [319ª] "O botão do meio do mouse acaba sendo usado para dar scroll e mover o 3D, deve ser só para mover o 3D e 2D, quando o cursor estiver
     *  sobre o mapa." — no canvas, o botão do meio não liga a rolagem automática do navegador (mousedown/auxclick sem ação padrão). */
    _semRolagemMeio(cv) {
      ['mousedown', 'auxclick'].forEach((tp) => cv.addEventListener(tp, (e) => { if (e.button === 1) { e.preventDefault(); e.stopPropagation(); } }));
    },
    fechar() {
      if (this._sc) document.removeEventListener('selectionchange', this._sc); this._sc = null;
      if (this._tecla) document.removeEventListener('keydown', this._tecla, true); this._tecla = null;
      try { if (this._ro) this._ro.disconnect(); } catch (e) { /* idem */ }
      this._fim3D();
      if (this._m) this._m.remove(); this._m = null; this._r = null; this._sel = [];
    },

    /** opções da leitura dentro da janela: nunca pergunta (os caracteres sem legenda aparecem na tabela para definir) */
    _opcLer() {
      const o = opcoes();
      return { manterTxt: true, celulaX: o.celulaX, celulaZ: o.celulaZ, legendaPadrao: o.legendaPadrao !== false, desconhecidos: 'ignorar', mapaChars: o.desconhecidos === 'ignorar' ? {} : o.mapaChars };
    },

    async _ler() {
      if (!this._m) return; const txt = this._ta.value; this._texto = txt; this._linhas = txt.split('\n');
      let r = null, erro = null;
      try { r = await new ASCIIMapParser(this._opcLer()).parse(txt); } catch (e) { erro = e; }
      if (!this._m) return;
      this._r = r; this._sel = [];
      const res = this._m.querySelector('[data-resumo]');
      if (!r) { res.textContent = '— erro: ' + (erro && erro.message); this._desenhar(); return; }
      const s = r.resumo || {}; res.textContent = '— ' + (s.paredes || 0) + ' parede(s), ' + (s.portas || 0) + ' porta(s), ' + (s.janelas || 0) + ' janela(s), ' + (s.objetos || 0) + ' objeto(s)';
      /* andares */
      const pisos = new Set(); ['walls', 'objects', 'portas', 'janelas'].forEach((k) => (r.map[k] || []).forEach((e) => pisos.add(e.piso || 0)));
      const sel = this._m.querySelector('[data-a="andar"]'), lst = Array.from(pisos).sort((a, b) => a - b);
      sel.innerHTML = '<option value="todos">todos</option>' + lst.map((p) => '<option value="' + p + '">' + (p === 0 ? 'térreo' : p + 'º') + '</option>').join('');
      if (this._andar !== 'todos' && !pisos.has(+this._andar)) this._andar = 'todos'; sel.value = String(this._andar);
      /* avisos */
      const av = (r.avisos || []).filter((a) => a.nivel !== 'info');
      this._m.querySelector('[data-navisos]').textContent = '(' + av.length + ')';
      const box = this._m.querySelector('[data-avisos]');
      box.innerHTML = av.length ? av.map((a) => '<div data-ln="' + a.linha + '"><code>linha ' + a.linha + '</code> <b>' + esc(a.codigo) + '</b> — ' + esc(a.msg) + '</div>').join('') : '<i>Nenhum aviso.</i>';
      box.querySelectorAll('[data-ln]').forEach((d) => { d.onclick = () => { const ln = +d.dataset.ln; if (ln > 0) this._selecionarTexto({ l0: ln, l1: ln, c0: 0, c1: Math.max(0, Array.from(this._linhas[ln - 1] || '').length - 1) }); }; });
      this._tabela(r);
      this._b = null;   /* enquadramento recalculado */
      this._doCursor(true);
      if (this._vista === '3d') this._cena3D();
    },

    /** tabela "definir cada caractere": definidos + os sem legenda deste texto */
    _tabela(r) {
      const o = opcoes(), tab = this._m.querySelector('[data-tab]'), desc = (r && r.desconhecidos) || [];
      const chars = Array.from(new Set(Object.keys(o.mapaChars).concat(desc.map((d) => d.char))));
      if (!chars.length) { tab.innerHTML = '<tr><td class="d">Nenhum caractere sem legenda neste texto e nenhuma definição guardada.</td></tr>'; return; }
      tab.innerHTML = '<tr><td><b>Caractere</b></td><td><b>Significa</b></td><td><b>Neste texto</b></td><td></td></tr>' + chars.map((c) => {
        const d = desc.find((x) => x.char === c);
        return '<tr><td><code>' + esc(c) + '</code></td><td><input type="text" list="mtc-dl-j" data-def="' + esc(c) + '" value="' + esc(o.mapaChars[c] || '') + '" placeholder="' + (o.desconhecidos === 'ignorar' ? 'ignorado' : 'sem definição (ignorado)') + '" style="width:100%"></td>'
          + '<td class="d">' + (d ? d.n + '× sem legenda (linha ' + d.ln + ')' : (o.mapaChars[c] ? 'definido' : '—')) + '</td>'
          + '<td>' + (o.mapaChars[c] ? '<button class="btn secondary sm" data-del="' + esc(c) + '" title="Apagar a definição">✕</button>' : '') + '</td></tr>';
      }).join('');
      tab.querySelectorAll('input[data-def]').forEach((i) => { i.onchange = () => { const oo = opcoes(), v = i.value.trim(); if (v) oo.mapaChars[i.dataset.def] = v; else delete oo.mapaChars[i.dataset.def];
        if (v && oo.desconhecidos === 'ignorar') { oo.desconhecidos = 'definir'; const rd = this._m.querySelector('input[name="mtc-desc"][value="definir"]'); if (rd) rd.checked = true; }
        salvar(oo); this._ler(); }; });
      tab.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { const oo = opcoes(); delete oo.mapaChars[b.dataset.del]; salvar(oo); this._ler(); }; });
    },

    /** todas as entidades com origem no texto: [{ tipo, e }] */
    _entidades() {
      const r = this._r; if (!r) return [];
      const l = []; [['walls', 'parede'], ['portas', 'porta'], ['janelas', 'janela'], ['objects', 'objeto']].forEach(([k, t]) => (r.map[k] || []).forEach((e) => { if (e._txt) l.push({ tipo: t, e }); }));
      return l;
    },

    /** cursor no texto → seleção no mapa */
    _doCursor(forcar) {
      if (!this._m || !this._r) { this._desenhar(); return; }
      const ta = this._ta, p = ta.selectionStart, { ln, col } = lnCol(ta.value, p);
      if (!forcar && this._ult === ln + ':' + col + ':' + this._texto.length) return; this._ult = ln + ':' + col + ':' + this._texto.length;
      const ents = this._entidades();
      let sel = ents.filter((x) => cobre(x.e._txt, ln, col)), leg = null;
      if (!sel.length) {
        /* linha da legenda: "g = …" → todos os objetos da chave g (porta = todas as portas; j = todas as janelas) */
        const s = (this._linhas[ln - 1] || '').trim(), mm = /^(\S+)\s*[=:]\s*\S/.exec(s);
        if (mm && !/^grade\b/i.test(s)) {
          leg = mm[1];
          sel = ents.filter((x) => (x.tipo === 'objeto' && x.e._txt.chave === leg) || (leg === 'porta' && x.tipo === 'porta') || (leg === 'j' && x.tipo === 'janela'));
        }
      }
      /* uma parede começa onde a anterior termina: no canto, mostra só as duas, não um vão por cima */
      this._sel = sel; this._selLeg = leg;
      this._info(ln, col, sel, leg);
      this._marcarTexto(sel, leg);
      this._desenhar();
    },

    _info(ln, col, sel, leg) {
      const el = this._m.querySelector('[data-info]'), r = this._r;
      const ch = Array.from(this._linhas[ln - 1] || '')[col];
      let h = 'Linha <b>' + ln + '</b>, coluna <b>' + (col + 1) + '</b>' + (ch && ch.trim() ? ' — caractere <code>' + esc(ch) + '</code>' : '') + '. ';
      if (!sel.length) {
        const d = r && (r.desconhecidos || []).find((x) => x.char === ch);
        h += d ? '⚠️ <b>Sem legenda</b> (' + d.n + '× no texto) — defina em ⚙️ abaixo.' : (leg ? 'Chave <b>' + esc(leg) + '</b> — nada criado com ela.' : '<span class="d">Nada correspondente aqui (piso, vazio ou comentário).</span>');
      } else {
        const nomes = sel.slice(0, 8).map((x) => (x.tipo === 'objeto' ? '🧩 ' : x.tipo === 'parede' ? '🧱 ' : x.tipo === 'porta' ? '🚪 ' : '🪟 ') + esc(x.e.nome || x.e.tipo || x.tipo));
        const k = leg || (sel[0].e._txt && sel[0].e._txt.chave);
        h += (k && r.map ? 'Chave <b>' + esc(k) + '</b>: ' : '') + nomes.join(', ') + (sel.length > 8 ? ' e mais ' + (sel.length - 8) : '') + '.';
      }
      el.innerHTML = h;
    },

    /** fundo do texto: marca as células das entidades selecionadas */
    _marcarTexto(sel, leg) {
      const cel = new Set(); sel.forEach((x) => celulas(x.e._txt).forEach((c) => cel.add(c)));
      const L = this._linhas, ln0 = leg ? (this._ta && lnCol(this._ta.value, this._ta.selectionStart).ln) : 0;
      let h = '';
      for (let i = 0; i < L.length; i++) {
        const ch = Array.from(L[i]); let lin = '';
        if (leg && i + 1 === ln0) lin = '<mark class="leg">' + esc(L[i]) + '</mark>';
        else for (let c = 0; c < ch.length; c++) lin += cel.has((i + 1) + ':' + c) ? '<mark>' + esc(ch[c]) + '</mark>' : esc(ch[c]);
        h += lin + '\n';
      }
      this._bk.innerHTML = h + ' ';
      this._bk.scrollTop = this._ta.scrollTop; this._bk.scrollLeft = this._ta.scrollLeft;
    },

    /** seleciona no texto o trecho de um _txt e rola até ele */
    _selecionarTexto(t) {
      const ta = this._ta, L = this._linhas, a = posDe(L, t.l0, t.c0), b = posDe(L, t.l0, t.l0 === t.l1 ? t.c1 + 1 : t.c0 + 1);
      ta.focus(); ta.setSelectionRange(a, b);
      /* rola até a linha (13px × 1,35) */
      const lh = 13 * 1.35, y = (t.l0 - 1) * lh; if (y < ta.scrollTop || y > ta.scrollTop + ta.clientHeight - lh * 2) ta.scrollTop = Math.max(0, y - ta.clientHeight / 3);
      this._doCursor(true);
    },

    // ───────────────────────── 2D ─────────────────────────
    _visivel(e) { return this._andar === 'todos' || (e.piso || 0) === +this._andar; },
    _enquadrar() {
      const r = this._r, cv = this._cv; if (!r) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const ad = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
      (r.map.walls || []).forEach((w) => { ad(w.x1, w.y1); ad(w.x2, w.y2); });
      (r.map.objects || []).forEach((o) => { if (o.tipo !== 'laje') ad(o.x, o.y); });
      if (!isFinite(x0)) { x0 = -2; y0 = -2; x1 = 2; y1 = 2; }
      const W = cv.clientWidth || 400, H = cv.clientHeight || 300, pad = 24, s = Math.min((W - pad * 2) / Math.max(0.5, x1 - x0), (H - pad * 2) / Math.max(0.5, y1 - y0));
      return { s, ox: W / 2 - (x0 + x1) / 2 * s, oy: H / 2 - (y0 + y1) / 2 * s };
    },
    _desenhar() {
      if (!this._m || this._vista !== '2d') { if (this._vista === '3d') this._destacar3D(); return; }
      const cv = this._cv, W = cv.clientWidth || 400, H = cv.clientHeight || 300, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); this._b = null; }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#0b0e13'; g.fillRect(0, 0, W, H);
      const r = this._r; if (!r) { g.fillStyle = '#aaa'; g.font = '13px sans-serif'; g.fillText('Texto sem planta reconhecida.', 16, 24); return; }
      if (!this._b) this._b = this._enquadrar();
      const B = this._b, v = this._v || (this._v = { z: 1, dx: 0, dy: 0 }), s = B.s * v.z;
      const P = (x, y) => [W / 2 + (B.ox + x * B.s - W / 2) * v.z + v.dx, H / 2 + (B.oy + y * B.s - H / 2) * v.z + v.dy];
      this._P = P; this._s = s;
      /* grade de 1 m */
      g.fillStyle = 'rgba(255,255,255,.14)';
      if (s > 6) { const inv = (px, py) => [((px - v.dx - W / 2) / v.z + W / 2 - B.ox) / B.s, ((py - v.dy - H / 2) / v.z + H / 2 - B.oy) / B.s];
        const [ax, ay] = inv(0, 0), [bx, by] = inv(W, H); for (let x = Math.floor(ax); x <= bx; x++) for (let y = Math.floor(ay); y <= by; y++) { const [px, py] = P(x, y); g.fillRect(px - 0.75, py - 0.75, 1.5, 1.5); } }
      const selS = new Set(this._sel.map((x) => x.e));
      const andarSel = this._sel.length ? (this._sel[0].e.piso || 0) : null;
      const tom = (e) => (this._andar === 'todos' && andarSel != null && (e.piso || 0) !== andarSel) ? 0.35 : 1;
      /* lajes e objetos por baixo das paredes */
      (r.map.objects || []).forEach((o) => {
        if (!this._visivel(o)) return; const sel = selS.has(o);
        const w = Math.max(0.12, +o.largura || 0.4) * s, d = Math.max(0.12, +o.profundidade || 0.4) * s, [px, py] = P(o.x, o.y);
        g.save(); g.globalAlpha = tom(o); g.translate(px, py); g.rotate(-(o.angulo || 0));
        if (o.tipo === 'laje') { g.restore(); return; }
        g.fillStyle = sel ? 'rgba(255,196,0,.55)' : 'rgba(120,170,255,.22)'; g.strokeStyle = sel ? '#ffd54f' : 'rgba(150,190,255,.75)'; g.lineWidth = sel ? 2.5 : 1;
        g.fillRect(-w / 2, -d / 2, w, d); g.strokeRect(-w / 2, -d / 2, w, d);
        g.restore();
      });
      (r.map.walls || []).forEach((w) => {
        if (!this._visivel(w)) return; const sel = selS.has(w), [ax, ay] = P(w.x1, w.y1), [bx, by] = P(w.x2, w.y2);
        g.globalAlpha = tom(w); g.strokeStyle = sel ? '#ffd54f' : '#d8dde6'; g.lineCap = 'square'; g.lineWidth = Math.max(2, (w.espessura || 0.15) * s) + (sel ? 3 : 0);
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.globalAlpha = 1;
      });
      const vao = (lst, cor) => (lst || []).forEach((e) => {
        if (!this._visivel(e)) return; const sel = selS.has(e), wall = (r.map.walls || []).find((w) => w.id === e.parentWallId);
        let ux = Math.cos(e.angulo || 0), uy = Math.sin(e.angulo || 0);
        if (wall) { const L = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1) || 1; ux = (wall.x2 - wall.x1) / L; uy = (wall.y2 - wall.y1) / L; }
        const h = (e.largura || 0.9) / 2, [ax, ay] = P(e.x - ux * h, e.y - uy * h), [bx, by] = P(e.x + ux * h, e.y + uy * h);
        g.globalAlpha = tom(e); g.strokeStyle = sel ? '#ffd54f' : cor; g.lineWidth = Math.max(3, 0.12 * s) + (sel ? 3 : 0); g.lineCap = 'butt';
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.globalAlpha = 1;
      });
      vao(r.map.portas, '#ff9e40'); vao(r.map.janelas, '#4fc3f7');
      /* legenda de cores */
      g.font = '11px sans-serif'; g.fillStyle = 'rgba(255,255,255,.55)';
      g.fillText('▬ parede   ', 8, H - 10); g.fillStyle = '#ff9e40'; g.fillText('▬ porta', 70, H - 10); g.fillStyle = '#4fc3f7'; g.fillText('▬ janela', 122, H - 10); g.fillStyle = 'rgba(150,190,255,.9)'; g.fillText('▢ objeto', 180, H - 10);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillText('arraste: mover · roda: zoom · clique: achar no texto', W - 290, H - 10);
    },

    /** entidade sob o ponto (px, py) do canvas 2D */
    _achar2D(px, py) {
      const r = this._r, P = this._P, s = this._s || 1; if (!r || !P) return null;
      let melhor = null, dm = Infinity;
      const segDist = (ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / L2)); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };
      const ver = (e, d, bonus) => { if (d - bonus < dm) { dm = d - bonus; melhor = e; } };
      [...(r.map.portas || []), ...(r.map.janelas || [])].forEach((e) => { if (!this._visivel(e) || !e._txt) return; const [x, y] = P(e.x, e.y); const d = Math.hypot(px - x, py - y); if (d < Math.max(10, (e.largura || 0.9) * s / 2)) ver(e, d, 6); });
      (r.map.objects || []).forEach((o) => { if (!this._visivel(o) || !o._txt || o.tipo === 'laje') return; const [x, y] = P(o.x, o.y), c = Math.cos(o.angulo || 0), sn = Math.sin(o.angulo || 0), dx = px - x, dy = py - y;
        const lx = dx * c - dy * sn, ly = dx * sn + dy * c, w = Math.max(0.12, +o.largura || 0.4) * s / 2 + 3, d = Math.max(0.12, +o.profundidade || 0.4) * s / 2 + 3;
        if (Math.abs(lx) <= w && Math.abs(ly) <= d) ver(o, Math.hypot(dx, dy), 4); });
      (r.map.walls || []).forEach((w) => { if (!this._visivel(w) || !w._txt) return; const [ax, ay] = P(w.x1, w.y1), [bx, by] = P(w.x2, w.y2), d = segDist(ax, ay, bx, by); if (d < 8) ver(w, d, 0); });
      return melhor;
    },
    _lig2D() {
      const cv = this._cv; let arr = null; this._semRolagemMeio(cv);
      cv.addEventListener('pointerdown', (e) => { if (this._vista !== '2d') return; arr = { x: e.clientX, y: e.clientY, mx: false }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* idem */ } });
      cv.addEventListener('pointermove', (e) => {
        if (this._vista !== '2d') return;
        if (arr) { const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (arr.mx || Math.hypot(dx, dy) > 4) { arr.mx = true; this._v.dx += dx; this._v.dy += dy; arr.x = e.clientX; arr.y = e.clientY; this._desenhar(); } return; }
        const rc = cv.getBoundingClientRect(), en = this._achar2D(e.clientX - rc.left, e.clientY - rc.top); cv.style.cursor = en ? 'pointer' : 'grab'; cv.title = en ? (en.nome || en.tipo || '') : '';
      });
      cv.addEventListener('pointerup', (e) => {
        if (this._vista !== '2d' || !arr) return; const mx = arr.mx; arr = null; if (mx || e.button === 1) return;   /* [319ª] botão do meio só move */
        const rc = cv.getBoundingClientRect(), en = this._achar2D(e.clientX - rc.left, e.clientY - rc.top);
        if (en && en._txt) this._selecionarTexto(en._txt);
      });
      cv.addEventListener('wheel', (e) => { if (this._vista !== '2d') return; e.preventDefault(); const v = this._v || (this._v = { z: 1, dx: 0, dy: 0 }), f = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        const rc = cv.getBoundingClientRect(), mx = e.clientX - rc.left - rc.width / 2, my = e.clientY - rc.top - rc.height / 2; v.dx = mx - (mx - v.dx) * f; v.dy = my - (my - v.dy) * f; v.z *= f; this._desenhar(); }, { passive: false });
      cv.addEventListener('dblclick', () => { if (this._vista === '2d') { this._v = { z: 1, dx: 0, dy: 0 }; this._desenhar(); } });
    },

    // ───────────────────────── 3D (Engine3D próprio, desenhado sob demanda) ─────────────────────────
    async _trocarVista(v) {
      this._vista = v === '3d' ? '3d' : '2d'; const oo = opcoes(); oo.vista = this._vista; salvar(oo);
      this._m.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('secondary', b.dataset.vista !== this._vista));
      const box = this._m.querySelector('.mtc-vista');
      if (this._vista === '2d') { this._fim3D(); this._cv.style.display = ''; { const lq = this._m.querySelector('.mtc-q3d'); if (lq) lq.style.display = 'none'; } this._desenhar(); return; }
      this._cv.style.display = 'none';
      if (typeof Engine3D === 'undefined') { box.insertAdjacentHTML('beforeend', '<div data-c3 style="padding:16px">3D indisponível neste aparelho.</div>'); return; }
      const c3 = document.createElement('canvas'); c3.setAttribute('data-c3', ''); box.appendChild(c3); this._c3 = c3;
      let base = {}; try { base = (typeof MapConfig !== 'undefined') ? await MapConfig.get() : {}; } catch (e) { base = {}; }
      /* [321ª] "Deve ter a opção de mostrar como as configurações do 'Ver em 3D' para PCs mais potentes. Por padrão, fica o mais simples que der." */
      const q3 = opcoes().qualidade3D === 'ver3d' ? 'ver3d' : 'simples', leve = q3 === 'simples' ? { sombras3D: 'desligadas', resolucao3D: 'media', anisotropia3D: 1, antialiasing3D: false, refracaoVidros3D: false, shadersCenario: 'simples' } : {};
      const cfg = Object.assign({}, base, leve, { tipoChao3D: 'quadriculado30', chaoMundo3D: 'referencia', neblina3DAtiva: false, horaDoDiaManual: 10.5, renderDistance: 800, cameraZFar: 2000 });
      { const lq = this._m.querySelector('.mtc-q3d'); if (lq) lq.style.display = 'inline-flex'; }
      try {
        const E = this._eng = new Engine3D(c3, cfg, { eye: true }); E._estudio3d = true; E._horaAtualConfigurada = () => 10.5;
        await E._loadPromise;
      } catch (e) { console.warn('[MapaTxtCorrespondencia] 3D:', e); toast('Não foi possível abrir o 3D: ' + e.message, 'warn'); return this._trocarVista('2d'); }
      if (this._vista !== '3d' || !this._m) { this._fim3D(); return; }
      this._lig3D(c3); this._cena3D(); this._nav3D(box, c3);
    },
    /** [321ª] "Melhore a navegação no 3D do visualizador": botões (enquadrar, de cima, de frente, aproximar/afastar), teclado (W A S D / setas
     *  movem, Q E sobem/descem, + − aproximam) com o cursor sobre o 3D e duplo clique centraliza no ponto. */
    _nav3D(box, c3) {
      const nav = document.createElement('div'); nav.className = 'mtc-nav3d'; nav.setAttribute('data-c3', '');
      nav.innerHTML = '<button class="btn secondary sm" data-n="fit" title="Enquadrar tudo">⤢</button><button class="btn secondary sm" data-n="cima" title="Vista de cima">⬇</button><button class="btn secondary sm" data-n="frente" title="Vista de frente">⇥</button><button class="btn secondary sm" data-n="mais" title="Aproximar">＋</button><button class="btn secondary sm" data-n="menos" title="Afastar">－</button>';
      const dica = document.createElement('div'); dica.className = 'mtc-dica3d'; dica.setAttribute('data-c3', ''); dica.textContent = 'esquerdo: girar · direito/meio: mover · roda: zoom · duplo clique: centralizar · W A S D / setas: andar · Q E: subir/descer';
      box.appendChild(nav); box.appendChild(dica);
      const o = () => this._orb;
      nav.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { const k = b.dataset.n, O = o(); if (!O) return;
        if (k === 'fit') { if (O) O.novo = true; this._cena3D(); }
        else if (k === 'cima') O.pitch = 1.52; else if (k === 'frente') { O.pitch = 0.12; O.yaw = 0; }
        else if (k === 'mais') O.raio = Math.max(0.8, O.raio * 0.8); else if (k === 'menos') O.raio = Math.min(800, O.raio * 1.25);
        this._quadro3D(); }; });
      let sobre = false; c3.addEventListener('pointerenter', () => { sobre = true; }); c3.addEventListener('pointerleave', () => { sobre = false; });
      const teclas = new Set();
      const kd = (e) => { if (!sobre || !this._eng) return; const k = e.key.toLowerCase(); if (/^(w|a|s|d|q|e|arrowup|arrowdown|arrowleft|arrowright|\+|-|=)$/.test(k)) { teclas.add(k); e.preventDefault(); e.stopPropagation(); passo(); } };
      const ku = (e) => teclas.delete(e.key.toLowerCase());
      let raf = 0;
      const passo = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const O = o(); if (!O || !teclas.size) return; const v = O.raio * 0.02, cy = Math.cos(O.yaw), sy = Math.sin(O.yaw);
        let fx = 0, fz = 0, fy = 0; teclas.forEach((k) => { if (k === 'w' || k === 'arrowup') { fx -= sy; fz -= cy; } if (k === 's' || k === 'arrowdown') { fx += sy; fz += cy; } if (k === 'a' || k === 'arrowleft') { fx -= cy; fz += sy; } if (k === 'd' || k === 'arrowright') { fx += cy; fz -= sy; } if (k === 'q') fy -= 1; if (k === 'e') fy += 1; if (k === '+' || k === '=') O.raio = Math.max(0.8, O.raio * 0.97); if (k === '-') O.raio = Math.min(800, O.raio * 1.03); });
        O.alvo = { x: O.alvo.x + fx * v, y: O.alvo.y + fy * v, z: O.alvo.z + fz * v }; this._quadro3D(); if (teclas.size) passo(); }); };
      document.addEventListener('keydown', kd, true); document.addEventListener('keyup', ku, true);
      this._limpaNav = () => { document.removeEventListener('keydown', kd, true); document.removeEventListener('keyup', ku, true); cancelAnimationFrame(raf); };
      c3.addEventListener('dblclick', (e) => { const E = this._eng, O = o(); if (!E || !O) return; const T = E.THREE, rc = c3.getBoundingClientRect(), ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), E.camera3);
        const h = ray.intersectObjects(E.scene.children, true).find((x) => x.object.visible !== false && x.object.isMesh); if (h) { O.alvo = { x: h.point.x, y: h.point.y, z: h.point.z }; O.raio = Math.max(2, O.raio * 0.6); this._quadro3D(); } });
    },
    _fim3D() {
      if (this._limpaNav) { try { this._limpaNav(); } catch (e) { /* idem */ } this._limpaNav = null; }
      try { if (this._eng) this._eng.dispose(); } catch (e) { /* idem */ }
      this._eng = null; this._hl = [];
      if (this._m) this._m.querySelectorAll('[data-c3]').forEach((c) => c.remove()); this._c3 = null;
    },
    _cena3D() {
      const E = this._eng, r = this._r; if (!E || !r) return;
      /* cópia do mapa (o engine guarda referências): as entidades de origem continuam ligadas pelo _txt */
      const mapa = Object.assign({}, r.map, { id: 'mapa-txt-corresp' });
      try { E.setScene(mapa); } catch (e) { console.warn('[MapaTxtCorrespondencia] setScene:', e); }
      if (E.scene.fog) { E.scene.fog.near = 1e6; E.scene.fog.far = 1e7; }
      const T = E.THREE, bx = new T.Box3(); (r.map.walls || []).forEach((w) => { bx.expandByPoint(new T.Vector3(w.x1, (w.piso || 0) * (r.map.alturaPiso || 2.8), w.y1)); bx.expandByPoint(new T.Vector3(w.x2, ((w.piso || 0) + 1) * (r.map.alturaPiso || 2.8), w.y2)); });
      /* [321ª] mapas só com objetos (estruturas, vigas) também enquadram — pelos quantis de 3 % a 97 % (um objeto isolado longe não afasta a câmera) */
      { const os = r.map.objects || []; if (os.length) { const q = (arr, f) => { const v = arr.slice().sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.max(0, Math.round(f * (v.length - 1))))]; }, xs = os.map((o) => +o.x || 0), zs = os.map((o) => +o.y || 0), ys = os.map((o) => (+o.elevacao || 0) + (o.piso || 0) * (r.map.alturaPiso || 2.8));
        bx.expandByPoint(new T.Vector3(q(xs, 0.03), q(ys, 0.03), q(zs, 0.03))); bx.expandByPoint(new T.Vector3(q(xs, 0.97), q(ys, 0.97) + 2, q(zs, 0.97))); } }
      if (bx.isEmpty()) bx.setFromCenterAndSize(new T.Vector3(), new T.Vector3(4, 2, 4));
      const c = bx.getCenter(new T.Vector3()), raio = Math.max(2, bx.getSize(new T.Vector3()).length() / 2);
      if (!this._orb || this._orb.novo) this._orb = { alvo: c, raio: raio * 1.9, yaw: 0.6, pitch: 0.85 };
      else this._orb.alvo = c;
      this._hl = []; this._destacar3D();
    },
    _cam3D() {
      const E = this._eng, o = this._orb; if (!E || !o) return; const cam = E.camera3, T = E.THREE;
      cam.fov = 45; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
      cam.position.set(o.alvo.x + o.raio * Math.cos(o.pitch) * Math.sin(o.yaw), o.alvo.y + o.raio * Math.sin(o.pitch), o.alvo.z + o.raio * Math.cos(o.pitch) * Math.cos(o.yaw));
      cam.lookAt(new T.Vector3(o.alvo.x, o.alvo.y, o.alvo.z));
    },
    _quadro3D() { if (this._q3) return; this._q3 = requestAnimationFrame(() => { this._q3 = 0; const E = this._eng; if (!E || !E.renderer) return; this._cam3D(); try { E._presentFrame(); } catch (e) { /* idem */ } }); },
    /** caixas amarelas em volta das malhas de cada entidade selecionada */
    _destacar3D() {
      const E = this._eng; if (!E || !E.scene) return; const T = E.THREE;
      (this._hl || []).forEach((h) => { E.scene.remove(h); try { h.geometry.dispose(); h.material.dispose(); } catch (e) { /* idem */ } }); this._hl = [];
      const alvos = new Set(this._sel.map((x) => x.e)), ids = new Set(this._sel.map((x) => x.e.id)); if (!alvos.size) { this._quadro3D(); return; }
      const caixas = new Map();
      E.scene.traverse((ob) => { const p = ob.userData && ob.userData.pick; if (!ob.isMesh || !p) return; const ref = p.ref || (p.objRef);
        const id = (ref && ref.id) || p.id; if (!(alvos.has(ref) || ids.has(id))) return;
        const b = caixas.get(id) || new T.Box3(); b.expandByObject(ob); caixas.set(id, b); });
      caixas.forEach((b) => { const h = new T.Box3Helper(b.expandByScalar(0.03), 0xffd54f); h.material.depthTest = false; h.renderOrder = 999; E.scene.add(h); this._hl.push(h); });
      this._quadro3D();
    },
    _lig3D(c3) {
      let arr = null; this._semRolagemMeio(c3);
      c3.style.touchAction = 'none';
      c3.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY, mx: false, b: e.button, sh: e.shiftKey }; try { c3.setPointerCapture(e.pointerId); } catch (er) { /* idem */ } });
      c3.addEventListener('pointermove', (e) => { if (!arr || !this._orb) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (!arr.mx && Math.hypot(dx, dy) < 4) return; arr.mx = true; arr.x = e.clientX; arr.y = e.clientY;
        const o = this._orb;
        if (arr.b === 2 || arr.b === 1 || arr.sh) {   /* [319ª] botão do meio (como o direito): move o 3D */ const k = o.raio * 0.0018, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw); o.alvo = { x: o.alvo.x - (dx * cy) * k, y: o.alvo.y + dy * k, z: o.alvo.z + (dx * sy) * k }; }
        else { o.yaw -= dx * 0.008; o.pitch = Math.max(0.08, Math.min(1.55, o.pitch + dy * 0.008)); }
        this._quadro3D(); });
      c3.addEventListener('pointerup', (e) => { const a = arr; arr = null; if (!a || a.mx || a.b === 1 || !this._eng) return;
        const E = this._eng, T = E.THREE, rc = c3.getBoundingClientRect(), ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), E.camera3);
        const hits = ray.intersectObjects(E.scene.children, true);
        for (const h of hits) { const p = h.object.userData && h.object.userData.pick; if (!p || p.type === 'floor') continue; const ref = p.ref; if (ref && ref._txt) { this._selecionarTexto(ref._txt); return; } }
      });
      c3.addEventListener('contextmenu', (e) => e.preventDefault());
      c3.addEventListener('wheel', (e) => { e.preventDefault(); if (!this._orb) return; this._orb.raio = Math.max(0.8, Math.min(800, this._orb.raio * (e.deltaY < 0 ? 0.88 : 1.14))); this._quadro3D(); }, { passive: false });
    },

    // ───────────────────────── aplicar ─────────────────────────
    async _aplicar(modo) {
      if (!window.TextMapas) return;
      let atual = null; try { atual = (this._modo === 'mapaAtual' && window.MapView && MapView._map) || await DB.getOrCreateSingleMap(); } catch (e) { /* sem mapa */ }   /* [319ª] pela ferramenta: o mapa aberto no 2D */
      if (modo === 'substituir' && !(atual && await this._confirmar('Substituir o mapa atual?', 'Todo o conteúdo do mapa "' + (atual && atual.nome) + '" (paredes, objetos, camadas…) passa a ser o deste texto. Itens e fotos vinculados não são apagados.', 'Substituir'))) return;   /* [319ª] confirmação no estilo do app */
      try {
        /* lê de novo SEM o _txt (o mapa gravado não leva a origem no texto); com "ir perguntando", pergunta agora */
        const o = opcoesImport(), r = await new ASCIIMapParser(o).parse(this._ta.value);
        const s = TextMapas.resumo(r.map); if (!s.paredes && !s.objetos) { toast('Nada para gravar: o texto não tem paredes nem objetos reconhecidos.', 'warn', 5000); return; }
        const map = await TextMapas.aplicar(r.map, { modo, alvoId: atual && atual.id });
        toast('Mapa "' + map.nome + '" gravado ✓ — abra Mapa › Planta baixa ou 🧊 Ver em 3D.', 'ok', 6000);
        this.fechar();
        /* [319ª] com o 2D aberto (ferramenta 🔤 Mapa em texto), a planta passa a mostrar o mapa gravado na hora */
        try { if (window.MapView && MapView._map && typeof MapView._loadMap === 'function') await MapView._loadMap(map.id); } catch (e) { /* abre na próxima vez */ }
      } catch (e) { console.error('[MapaTxtCorrespondencia] gravar:', e); toast('Erro ao gravar: ' + e.message, 'danger', 7000); }
    },
  };

  /* [319ª] ferramenta "🔤 Mapa em texto" na janela Ferramentas do 2D: abre esta janela com o MAPA ATUAL em texto (fazer/editar o mapa direto com texto) */
  (function ferramenta() {
    const MV = window.MapView; if (!MV || !Array.isArray(MV.PTOOLS) || typeof MV._setPTool !== 'function') { setTimeout(ferramenta, 600); return; }
    if (!MV.PTOOLS.some((t) => t.id === 'mapa-texto')) MV.PTOOLS.push({ id: 'mapa-texto', icon: '🔤', label: 'Mapa em texto', title: 'Mapa em texto: o mapa atual como planta ASCII, com a correspondência texto ↔ planta 2D/3D — edite o texto (ou faça um mapa do zero) e aplique no próprio mapa atual' });
    if (!MV._mapaTexto319) { MV._mapaTexto319 = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'mapa-texto') { J.abrir({ modo: 'mapaAtual' }); return; } return s0.apply(this, arguments); }; }
  })();
  window.MapaTxtCorrespondencia = { abrir: (o) => J.abrir(o), fechar: () => J.fechar(), opcoes, opcoesImport, perguntar, _j: J, _lnCol: lnCol, _posDe: posDe };
})();
