/* =====================================================================================================================
 * js/os-simulators/app-office-core/office-extras.js — [280ª rodada, 23/10/2026] MAIS RECURSOS NO DOCUMENTO E NA PLANILHA
 *
 * Pedido: "Coloque mais recursos no 'Documento' e na 'Planilha' [...] na 'Planilha', coloque maiores opções para as bordas. Nas funções,
 * implemente uma lógica de destaque e autocompletar (com ghost de texto)."
 *
 *  PLANILHA (SheetCalc) — ao digitar uma fórmula (começa com "="), na barra fx ou na própria célula:
 *   • DESTAQUE: cada referência/intervalo (A1, $B$2, C3:D8) ganha uma cor; as células citadas ficam contornadas na grade com a MESMA cor
 *     (como no Excel/Calc) e uma faixa abaixo da barra fx mostra a fórmula colorida (funções em azul-escuro, números em verde, textos em
 *     laranja, operadores em cinza, parênteses casados) + a ASSINATURA da função em que o cursor está, com o argumento atual em negrito;
 *   • AUTOCOMPLETAR com GHOST: ao digitar o começo de uma função (ex.: "=so"), o resto aparece em cinza claro depois do cursor ("MA(") e uma
 *     lista com as funções que começam assim (e a descrição); Tab (ou Enter com a lista aberta) aceita, ↑/↓ escolhem, Esc fecha.
 *   • Bordas (no SheetCalc.js): superior, esquerda, direita, internas, horizontais/verticais internas, externa grossa, inferior dupla, cor,
 *     espessura (fina/média/grossa) e estilo (contínua, tracejada, pontilhada, dupla) — também na textura gravada.
 *  DOCUMENTO (DocWriter) — 3ª barra "Mais": 🔎 Localizar e substituir (com contagem, maiúsc./minúsc.), Aa (MAIÚSCULAS, minúsculas,
 *   Primeira Letra Maiúscula), ✖ Limpar formatação, x² sobrescrito e x₂ subscrito (caracteres Unicode, ficam na textura), Ω símbolos
 *   (°, ±, µ, Ω, →, ©, ™, ½, ≤, ≥, ≠, ∞, √, π, Σ, €, §, •, ✓), 📅 data/hora e contador de palavras/caracteres/parágrafos.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CORES = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#be185d', '#65a30d'];
  const SIG = {
    SOMA: 'SOMA(núm1; [núm2]; …) — soma os números', MEDIA: 'MÉDIA(núm1; [núm2]; …) — média aritmética', MIN: 'MÍN(núm1; …) — menor valor', MAX: 'MÁX(núm1; …) — maior valor',
    SE: 'SE(teste_lógico; valor_se_verdadeiro; [valor_se_falso])', SEERRO: 'SEERRO(valor; valor_se_erro)', 'CONT.SE': 'CONT.SE(intervalo; critério)', SOMASE: 'SOMASE(intervalo; critério; [intervalo_soma])',
    'CONT.NUM': 'CONT.NÚM(valor1; …) — conta números', 'CONT.VALORES': 'CONT.VALORES(valor1; …) — conta não vazias', 'CONT.VAZIO': 'CONT.VAZIO(intervalo)', E: 'E(lógico1; [lógico2]; …)', OU: 'OU(lógico1; [lógico2]; …)', NAO: 'NÃO(lógico)',
    ARRED: 'ARRED(número; núm_dígitos)', INT: 'INT(número) — arredonda para baixo', MOD: 'MOD(número; divisor)', ABS: 'ABS(número)', RAIZ: 'RAIZ(número)', POTENCIA: 'POTÊNCIA(número; potência)', MULT: 'MULT(núm1; …) — produto',
    PI: 'PI()', HOJE: 'HOJE() — data de hoje', AGORA: 'AGORA() — data e hora', CONCATENAR: 'CONCATENAR(texto1; [texto2]; …)', MAIUSCULA: 'MAIÚSCULA(texto)', MINUSCULA: 'MINÚSCULA(texto)', 'NUM.CARACT': 'NÚM.CARACT(texto)',
  };
  const semAc = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ═════════════════════════════════════ PLANILHA ═════════════════════════════════════
  function nomesFuncoes() { const F = window.SheetCalc && SheetCalc.Formula && SheetCalc.Formula.FUNCOES; return (F || Object.keys(SIG)).slice().sort(); }
  /** tokeniza para colorir: [{t:'fn'|'ref'|'num'|'txt'|'op'|'par'|'esp', s, ref?}] */
  function tokens(f) {
    const out = []; let i = 0; const re = { fn: /^[A-Za-zÀ-ú][A-Za-zÀ-ú0-9.]*(?=\s*\()/, ref: /^\$?[A-Za-z]{1,3}\$?\d{1,6}(:\$?[A-Za-z]{1,3}\$?\d{1,6})?/, num: /^\d+([.,]\d+)?%?/, txt: /^"[^"]*"?/, esp: /^\s+/, par: /^[()]/, op: /^(<>|<=|>=|[-+*/^&=<>;:%,])/ };
    while (i < f.length) { const r = f.slice(i); let m = null, t = null; for (const k of ['txt', 'fn', 'ref', 'num', 'esp', 'par', 'op']) { m = re[k].exec(r); if (m) { t = k; break; } } if (!m) { m = [r[0]]; t = 'op'; } out.push({ t, s: m[0] }); i += m[0].length; }
    return out;
  }
  /** função e argumento atuais no cursor */
  function noCursor(txt, pos) { const antes = txt.slice(0, pos); let prof = 0, arg = 0; for (let i = antes.length - 1; i >= 0; i--) { const ch = antes[i]; if (ch === ')') prof++; else if (ch === '(') { if (prof === 0) { const m = /([A-Za-zÀ-ú][A-Za-zÀ-ú0-9.]*)\s*$/.exec(antes.slice(0, i)); return m ? { fn: semAc(m[1]), arg } : null; } prof--; } else if ((ch === ';') && prof === 0) arg++; } return null; }
  function instalarPlanilha() {
    const SC = window.SheetCalc; if (!SC || !SC.prototype || SC.prototype._ext280) return !!(SC && SC.prototype && SC.prototype._ext280); SC.prototype._ext280 = true;
    const m0 = SC.prototype.montar;
    SC.prototype.montar = function (el) { const r = m0.apply(this, arguments); try { extrasPlanilha(this); } catch (e) { console.warn('[280ª] planilha extras', e); } return r; };
    return true;
  }
  function extrasPlanilha(sc) {
    const U = sc.ui; if (!U || !U.raiz || U._ext280) return; U._ext280 = true; const raiz = U.raiz;
    const css = document.createElement('style'); css.textContent = `.sc280-faixa{font:12px Consolas,"Courier New",monospace;padding:2px 8px;background:#f8fafc;border-bottom:1px solid #e2e8f0;min-height:18px;white-space:pre;overflow:hidden;text-overflow:ellipsis;color:#334155}
.sc280-faixa .fn{color:#1e3a8a;font-weight:700}.sc280-faixa .num{color:#15803d}.sc280-faixa .txt{color:#c2410c}.sc280-faixa .op{color:#64748b}.sc280-faixa .par{color:#475569;font-weight:700}.sc280-faixa .sig{font-family:system-ui;color:#475569;margin-left:12px}.sc280-faixa .sig b{color:#111;text-decoration:underline}
.sc280-ghost{position:absolute;pointer-events:none;color:#94a3b8;white-space:pre;z-index:5}
.sc280-lista{position:absolute;z-index:30;background:#fff;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 6px 20px rgba(0,0,0,.18);max-height:220px;overflow:auto;font:12px system-ui;min-width:260px}
.sc280-lista div{padding:3px 8px;cursor:pointer;display:flex;gap:8px;justify-content:space-between}.sc280-lista div.on{background:#dbeafe}.sc280-lista small{color:#64748b;font-size:10.5px}`;
    raiz.appendChild(css);
    const fxBar = U.fx && U.fx.closest('.ofc-fx'); const faixa = document.createElement('div'); faixa.className = 'sc280-faixa'; if (fxBar) fxBar.after(faixa); else raiz.prepend(faixa);
    const ghost = document.createElement('span'); ghost.className = 'sc280-ghost'; raiz.appendChild(ghost); const lista = document.createElement('div'); lista.className = 'sc280-lista'; lista.style.display = 'none'; raiz.appendChild(lista);
    if (getComputedStyle(raiz).position === 'static') raiz.style.position = 'relative';
    const st = { sug: [], idx: 0, inp: null, prefixo: '' };
    let marcadas = [];
    const limparGrade = () => { marcadas.forEach((td) => { td.style.boxShadow = td._bs280 || ''; }); marcadas = []; };
    function destacar(inp) {
      const v = inp.value || ''; limparGrade();
      if (v[0] !== '=') { faixa.innerHTML = ''; esconder(); return; }
      const tk = tokens(v.slice(1)); let nRef = 0, h = '<span class="op">=</span>'; const refs = [];
      tk.forEach((t) => { if (t.t === 'ref') { const cor = CORES[nRef++ % CORES.length]; refs.push([t.s.replace(/\$/g, ''), cor]); h += '<span style="color:' + cor + ';font-weight:700">' + escH(t.s) + '</span>'; } else h += '<span class="' + t.t + '">' + escH(t.s) + '</span>'; });
      const cur = noCursor(v, inp.selectionStart || v.length); if (cur && SIG[cur.fn]) { const partes = SIG[cur.fn].split(/(\(|;|\))/); let a = -1; h += '<span class="sig">' + partes.map((p) => { if (p === '(') { a = 0; return p; } if (p === ';') { a++; return p; } return a === cur.arg && p !== ')' ? '<b>' + escH(p) + '</b>' : escH(p); }).join('') + '</span>'; }
      faixa.innerHTML = h;
      /* contorna as células citadas na grade com a cor da referência */
      const F = SC().Formula; refs.forEach(([r, cor]) => { const R = F.lerIntervalo(r); if (!R) return; for (let rr = R.r0; rr <= Math.min(R.r1, R.r0 + 200); rr++) for (let cc = R.c0; cc <= Math.min(R.c1, R.c0 + 60); cc++) { const td = U.grade.querySelector('td[data-r="' + rr + '"][data-c="' + cc + '"]'); if (!td) continue; if (td._bs280 == null) td._bs280 = td.style.boxShadow || ''; const sh = []; if (rr === R.r0) sh.push('inset 0 2px 0 ' + cor); if (rr === R.r1) sh.push('inset 0 -2px 0 ' + cor); if (cc === R.c0) sh.push('inset 2px 0 0 ' + cor); if (cc === R.c1) sh.push('inset -2px 0 0 ' + cor); td.style.boxShadow = sh.join(',') + (R.r0 === R.r1 && R.c0 === R.c1 ? '' : ''); if (R.r0 !== R.r1 || R.c0 !== R.c1) td.style.background = td.style.background; marcadas.push(td); } });
      sugerir(inp);
    }
    const SC = () => window.SheetCalc;
    function sugerir(inp) {
      const v = inp.value, pos = inp.selectionStart, m = /([A-Za-zÀ-ú][A-Za-zÀ-ú0-9.]*)$/.exec(v.slice(0, pos));
      if (v[0] !== '=' || !m || pos !== inp.selectionEnd || /\$?[A-Za-z]{1,3}\$?\d+$/.test(m[1]) || (v[pos] && /[A-Za-z0-9.(]/.test(v[pos]))) { esconder(); return; }
      const pre = semAc(m[1]); const sug = nomesFuncoes().filter((n) => n.startsWith(pre) && n !== pre); if (!sug.length) { esconder(); return; }
      st.sug = sug.slice(0, 12); st.idx = Math.min(st.idx, st.sug.length - 1); st.inp = inp; st.prefixo = m[1];
      lista.innerHTML = st.sug.map((n, i) => '<div data-i="' + i + '"' + (i === st.idx ? ' class="on"' : '') + '><b>' + escH(n) + '</b><small>' + escH((SIG[n] || '').split(' — ')[1] || (SIG[n] || '').replace(/^[^(]*/, '')) + '</small></div>').join('');
      posicionar(inp); lista.style.display = '';
    }
    function posicionar(inp) {
      const rr = raiz.getBoundingClientRect(), ri = inp.getBoundingClientRect(), cs = getComputedStyle(inp), cv = posicionar._cv || (posicionar._cv = document.createElement('canvas')), g = cv.getContext('2d'); g.font = cs.font || (cs.fontSize + ' ' + cs.fontFamily);
      const antes = inp.value.slice(0, inp.selectionStart), x = ri.left - rr.left + parseFloat(cs.paddingLeft || 0) + parseFloat(cs.borderLeftWidth || 0) + g.measureText(antes).width - inp.scrollLeft;
      const resto = st.sug[st.idx].slice(semAc(st.prefixo).length) + '(';
      ghost.textContent = resto; ghost.style.font = g.font; ghost.style.left = x + 'px'; ghost.style.top = (ri.top - rr.top + (ri.height - parseFloat(cs.fontSize || 13) * 1.2) / 2) + 'px'; ghost.style.lineHeight = (parseFloat(cs.fontSize || 13) * 1.2) + 'px'; ghost.style.display = '';
      lista.style.left = Math.min(x, rr.width - 280) + 'px'; lista.style.top = (ri.bottom - rr.top + 2) + 'px';
    }
    function esconder() { lista.style.display = 'none'; ghost.style.display = 'none'; st.sug = []; st.idx = 0; }
    function aceitar(i) { const inp = st.inp; if (!inp || !st.sug.length) return false; const n = st.sug[i == null ? st.idx : i], pos = inp.selectionStart, a = inp.value.slice(0, pos - st.prefixo.length), b = inp.value.slice(pos); inp.value = a + n + '(' + b; const np = (a + n + '(').length; inp.setSelectionRange(np, np); inp.dispatchEvent(new Event('input', { bubbles: true })); esconder(); destacar(inp); return true; }
    const ehFx = (t) => t && t.tagName === 'INPUT' && (t === U.fx || t.classList.contains('ofc-sc-ed'));
    raiz.addEventListener('input', (e) => { if (ehFx(e.target)) { st.idx = 0; destacar(e.target); } }, true);
    raiz.addEventListener('keyup', (e) => { if (ehFx(e.target) && /Arrow(Left|Right)|Home|End/.test(e.key)) destacar(e.target); }, true);
    raiz.addEventListener('click', (e) => { if (ehFx(e.target)) destacar(e.target); }, true);
    raiz.addEventListener('keydown', (e) => {
      if (!ehFx(e.target) || !st.sug.length || lista.style.display === 'none') return;
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); aceitar(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); st.idx = (st.idx + (e.key === 'ArrowDown' ? 1 : st.sug.length - 1)) % st.sug.length; sugerir(e.target); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); esconder(); }
    }, true);
    lista.addEventListener('mousedown', (e) => { const d = e.target.closest('[data-i]'); if (d) { e.preventDefault(); aceitar(+d.dataset.i); } });
    raiz.addEventListener('focusout', (e) => { if (ehFx(e.target)) setTimeout(() => { if (!raiz.contains(document.activeElement) || !ehFx(document.activeElement)) { esconder(); limparGrade(); faixa.innerHTML = ''; } }, 120); }, true);
  }

  // ═════════════════════════════════════ DOCUMENTO ═════════════════════════════════════
  const SIMB = ['°', '±', 'µ', 'Ω', '→', '←', '↑', '↓', '©', '®', '™', '½', '¼', '¾', '≤', '≥', '≠', '≈', '∞', '√', 'π', 'Σ', 'Δ', '€', '£', '§', '¶', '•', '✓', '✗', '★', '…', '—', '«', '»'];
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', o: 'ᵒ', x: 'ˣ', y: 'ʸ' };
  const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', i: 'ᵢ', n: 'ₙ', m: 'ₘ' };
  function instalarDoc() {
    const DW = window.DocWriter; if (!DW || !DW.prototype || DW.prototype._ext280) return !!(DW && DW.prototype && DW.prototype._ext280); DW.prototype._ext280 = true;
    const m0 = DW.prototype.montar;
    DW.prototype.montar = function (el) { const r = m0.apply(this, arguments); try { extrasDoc(this); } catch (e) { console.warn('[280ª] documento extras', e); } return r; };
    return true;
  }
  function extrasDoc(dw) {
    const U = dw.ui; if (!U || !U.raiz || U._ext280) return; U._ext280 = true; const raiz = U.raiz, ed = U.ed, raizDoc = raiz.getRootNode ? raiz.getRootNode() : document;
    const sel = () => (raizDoc.getSelection ? raizDoc.getSelection() : document.getSelection());
    const bars = raiz.querySelectorAll('.ofc-bar'), ult = bars[1] || bars[0]; if (!ult) return;
    const bar = document.createElement('div'); bar.className = 'ofc-bar'; const B = (id, r, t) => '<button type="button" data-x="' + id + '" title="' + escH(t) + '">' + r + '</button>';
    bar.innerHTML = '<span class="ofc-rot">Mais</span>' + B('loc', '🔎 Localizar/substituir', 'Localizar e substituir no documento (Ctrl+H)') + B('aa', 'Aa', 'Maiúsculas / minúsculas / Primeira Letra (alterna)') + B('limpa', '✖ Limpar formatação', 'Tira negrito, itálico, cores, fonte e tamanho da seleção')
      + B('sup', 'x²', 'Sobrescrito (expoente) — converte a seleção') + B('sub', 'x₂', 'Subscrito (índice) — converte a seleção')
      + '<select data-x="simb" title="Inserir símbolo"><option value="">Ω Símbolo…</option>' + SIMB.map((s) => '<option>' + s + '</option>').join('') + '</select>' + B('data', '📅 Data', 'Inserir a data de hoje') + B('hora', '🕒 Hora', 'Inserir a hora atual')
      + '<span class="ofc-sep"></span><span class="ofc-rot dw280-cont">—</span>'
      + '<span class="dw280-loc" style="display:none;gap:4px;align-items:center"><input data-x="q" placeholder="localizar" style="width:120px"><input data-x="r" placeholder="substituir por" style="width:120px"><label class="ofc-rot"><input type="checkbox" data-x="mm"> Aa</label>' + B('prox', '↓ Próximo', 'Próxima ocorrência') + B('subst', 'Substituir', 'Substituir a ocorrência selecionada') + B('todos', 'Substituir tudo', 'Substituir todas') + '<span class="ofc-rot dw280-n"></span></span>';
    ult.after(bar);
    const q = (s) => bar.querySelector(s), cont = q('.dw280-cont');
    const contar = () => { const t = (ed.innerText || '').replace(/quebra de página/g, ''); const pal = (t.match(/[\p{L}\p{N}]+/gu) || []).length, car = t.replace(/\s/g, '').length, par = ed.querySelectorAll('p,h1,h2,h3,li,blockquote').length; cont.textContent = pal + ' palavras · ' + car + ' caracteres · ' + par + ' parágrafos'; };
    contar(); ed.addEventListener('input', () => { clearTimeout(contar._t); contar._t = setTimeout(contar, 250); });
    const transformarSel = (fn) => { const s = sel(); if (!s || !s.rangeCount || s.isCollapsed) return false; const rg = s.getRangeAt(0); if (!ed.contains(rg.commonAncestorContainer)) return false; dw._snap && dw._snap(); const txt = rg.toString(), novo = fn(txt); document.execCommand('insertText', false, novo); dw._mudou && dw._mudou(); contar(); return true; };
    let aaModo = 0;
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-x]'); if (!b || b.tagName !== 'BUTTON') return; const id = b.dataset.x;
      if (id === 'aa') { aaModo = (aaModo + 1) % 3; transformarSel((t) => aaModo === 1 ? t.toUpperCase() : aaModo === 2 ? t.toLowerCase() : t.toLowerCase().replace(/(^|[\s(«"'-])(\p{L})/gu, (m, a, l) => a + l.toUpperCase())); }
      else if (id === 'limpa') { try { document.execCommand('removeFormat', false, null); } catch (er) { /* ignora */ } dw._mudou && dw._mudou(); }
      else if (id === 'sup' || id === 'sub') { const T = id === 'sup' ? SUP : SUB; transformarSel((t) => t.split('').map((ch) => T[ch.toLowerCase()] || T[ch] || ch).join('')); }
      else if (id === 'data') { ed.focus(); document.execCommand('insertText', false, new Date().toLocaleDateString('pt-BR')); }
      else if (id === 'hora') { ed.focus(); document.execCommand('insertText', false, new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })); }
      else if (id === 'loc') { const l = q('.dw280-loc'); l.style.display = l.style.display === 'none' ? 'inline-flex' : 'none'; if (l.style.display !== 'none') q('[data-x="q"]').focus(); }
      else if (id === 'prox' || id === 'subst' || id === 'todos') localizar(id);
    });
    q('[data-x="simb"]').addEventListener('change', (e) => { const v = e.target.value; e.target.value = ''; if (!v) return; ed.focus(); if (dw._restaurarSel) try { dw._restaurarSel(); } catch (er) { /* ignora */ } document.execCommand('insertText', false, v); });
    q('[data-x="simb"]').addEventListener('mousedown', () => { try { dw._guardarSel && dw._guardarSel(); } catch (er) { /* ignora */ } });
    raiz.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); const l = q('.dw280-loc'); l.style.display = 'inline-flex'; q('[data-x="q"]').focus(); } }, true);
    /* localizar/substituir: percorre os nós de texto da folha (os espaçadores de página ficam fora) */
    let ultimo = null;
    function nosTexto() { const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest('.ofc-pg,.ofc-dw-quebra') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }); const out = []; let n; while ((n = w.nextNode())) out.push(n); return out; }
    function localizar(acao) {
      const termo = q('[data-x="q"]').value, rep = q('[data-x="r"]').value, mm = q('[data-x="mm"]').checked, nTxt = q('.dw280-n'); if (!termo) { nTxt.textContent = 'digite o termo'; return; }
      const norm = (s) => (mm ? s : s.toLowerCase()), T = norm(termo);
      if (acao === 'todos') { dw._snap && dw._snap(); let n = 0; nosTexto().forEach((no) => { let s = no.nodeValue, i, out = '', k = 0; const ns = norm(s); while ((i = ns.indexOf(T, k)) >= 0) { out += s.slice(k, i) + rep; k = i + termo.length; n++; } if (k) { no.nodeValue = out + s.slice(k); } }); dw._mudou && dw._mudou(); contar(); nTxt.textContent = n + ' substituída(s)'; return; }
      if (acao === 'subst' && ultimo) { const s = sel(); if (s && !s.isCollapsed && norm(s.toString()) === T) { dw._snap && dw._snap(); document.execCommand('insertText', false, rep); dw._mudou && dw._mudou(); } }
      const ns = nosTexto(); let total = 0; ns.forEach((no) => { let k = 0, i; const v = norm(no.nodeValue); while ((i = v.indexOf(T, k)) >= 0) { total++; k = i + T.length; } });
      let ini = ultimo && ns.indexOf(ultimo.no) >= 0 ? { idx: ns.indexOf(ultimo.no), off: ultimo.off + 1 } : { idx: 0, off: 0 };
      for (let pass = 0; pass < 2; pass++) { for (let j = ini.idx; j < ns.length; j++) { const v = norm(ns[j].nodeValue), i = v.indexOf(T, j === ini.idx ? ini.off : 0); if (i >= 0) { const rg = document.createRange(); rg.setStart(ns[j], i); rg.setEnd(ns[j], i + termo.length); const s = sel(); s.removeAllRanges(); s.addRange(rg); ultimo = { no: ns[j], off: i }; try { ns[j].parentElement.scrollIntoView({ block: 'center' }); } catch (er) { /* ignora */ } nTxt.textContent = total + ' ocorrência(s)'; return; } } ini = { idx: 0, off: 0 }; }
      nTxt.textContent = 'não encontrado'; ultimo = null;
    }
  }
  function instalar() { const a = instalarPlanilha(), b = instalarDoc(); return a && b; }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); [800, 2500, 6000].forEach((t) => setTimeout(instalar, t)); }
  window.OfficeExtras280 = { tokens, noCursor, SIG };
})();
