/* js/roteiro-auto-362.js — [362ª, lote A] PASSOS PRÓPRIOS AUTOMÁTICOS NO ROTEIRO DA APRESENTAÇÃO (window.RoteiroAuto362).
 *
 * Pedido (verbatim): "Sobre a coluna 'Passos próprios' (na tela '🕷 Varredura dos roteiros de apresentação'), se for problema a maioria estar em 0,
 * resolva quanto a isso. Os que dizem 'incompleto' na coluna 'Situação', faça com que fique completo."
 *
 * O que estava acontecendo: "Passos próprios" contava só os passos cadastrados À MÃO (Roteiro361.registrar) — 10 tipos. Os outros objetos com
 * opções próprias na janela de propriedades ficavam com 0 e "⚠ incompleto", mesmo tendo o roteiro automático (medidas, variações, partes…).
 *
 * Agora: a varredura de cada tipo monta, fora da tela, o PAINEL DE PROPRIEDADES PRÓPRIO dele (painelExtra + wireExtra do ObjDet) num objeto de
 * teste e experimenta cada controle (listas, caixas de marcar, controles deslizantes): o que o controle muda no objeto vira um passo do roteiro
 * ("Acabamento: vidro", "Ligado", "Aletas: 15…"). Durante a experiência, o histórico (desfazer), as gravações no banco e os avisos ficam
 * suspensos — nada do mapa é mexido. O resultado fica guardado na memória (uma vez por tipo por sessão).
 *  • Tipos sem controles editáveis no painel (só informações/botões) não têm "opções próprias" — ficam "✔ automático".
 *  • Se um controle não muda nada que o roteiro consiga remontar (ações que dependem do 3D aberto), ele é contado em "sem passo" e o tipo fica
 *    "◐ parcial" (com os passos que deram certo) em vez de "⚠ incompleto".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CACHE = new Map();   /* tipo → { passos: [{rot, campos}], controles, semPasso } */
  const limpa = (s) => String(s || '').replace(/\s+/g, ' ').replace(/[:：]\s*$/, '').trim();
  function rotuloDe(c) {
    const lb = c.closest('label'); let t = '';
    if (lb) { const cl = lb.cloneNode(true); cl.querySelectorAll('select,input,option,button,small,.d').forEach((x) => x.remove()); t = cl.textContent; }
    if (!limpa(t) && c.id) { const l = c.ownerDocument && c.ownerDocument.querySelector && c.closest('div') && c.closest('div').querySelector('label[for="' + c.id + '"]'); if (l) t = l.textContent; }
    if (!limpa(t)) { let p = c.previousElementSibling; while (p && !limpa(p.textContent)) p = p.previousElementSibling; if (p) t = p.textContent; }
    if (!limpa(t)) t = c.title || c.getAttribute('aria-label') || c.name || '';
    return limpa(t).slice(0, 60) || 'Opção';
  }
  const semInternos = (o) => { const r = {}; Object.keys(o).forEach((k) => { if (k.charAt(0) !== '_' && !/^(id|x|y|tipo|layerId|criadoEm|atualizadoEm)$/.test(k)) r[k] = o[k]; }); return r; };
  function diff(a, b) { const r = {}; const A = semInternos(a), B = semInternos(b); Object.keys(B).forEach((k) => { if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) r[k] = B[k]; }); return r; }
  function campoDoAtributo(c) {   /* plano B: data-campo / data-k / name com cara de nome de campo */
    for (const at of c.attributes) { if (!/^data-|^name$/.test(at.name) || /^data-(i|n|a|r|v|f|l)$/.test(at.name)) continue; if (/^[a-zA-Z][\w]{2,40}$/.test(at.value || '')) return at.value; }
    return null;
  }
  /** suspende o que um painel poderia mexer fora do objeto de teste */
  function suspender() {
    const volta = [];
    const troca = (o, k, f) => { if (o && typeof o[k] === 'function') { const v = o[k]; o[k] = f; volta.push(() => { o[k] = v; }); } };
    troca(window.History, 'push', () => {}); troca(window.DB, 'saveMap', (m) => Promise.resolve(m));
    troca(window.Utils, 'toast', () => {}); troca(window.MapView, '_saveMap', () => Promise.resolve());
    troca(window.View3D, '_saveMap', () => Promise.resolve()); troca(window.Interacao, 'gravarObj', () => {});
    return () => volta.reverse().forEach((f) => { try { f(); } catch (e) { /* ignora */ } });
  }
  function sondar(tipo) {
    if (CACHE.has(tipo)) return CACHE.get(tipo);
    const OD = window.ObjDet, d = OD && OD.REG && OD.REG[tipo]; const res = { passos: [], controles: 0, semPasso: 0 };
    if (!d || typeof d.painelExtra !== 'function') { CACHE.set(tipo, res); return res; }
    const m = (d.modelos && (d.modelos[d.padrao] || d.modelos[Object.keys(d.modelos)[0]])) || {};
    const obj = { id: 'rot362-' + tipo, tipo, modelo: d.padrao || Object.keys(d.modelos || {})[0], largura: m.w || 1, profundidade: m.d || 1, altura: m.h || 1, x: 0, y: 0, piso: 0, elevacao: 0, layerId: null };
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:340px;visibility:hidden;pointer-events:none';
    const volta = suspender();
    try {
      document.body.appendChild(box);
      const h = d.painelExtra(obj); if (typeof h === 'string') box.innerHTML = h; else if (h && h.nodeType) box.appendChild(h); else { CACHE.set(tipo, res); return res; }
      const salvar = (p) => { if (p && typeof p === 'object' && !p.nodeType) Object.assign(obj, p); };
      const mapa = { id: 'objdocs-estudio', nome: 'Estúdio', objects: [obj], walls: [], portas: [], janelas: [], layers: [], alturaPiso: 2.8 };
      const ctx = { map: mapa, mapa, obj, salvar, gravar: salvar, rebuild() {}, refazer() {}, redesenhar() {}, engine: null };
      try { if (typeof d.wireExtra === 'function') d.wireExtra(box, obj, ctx, salvar); } catch (e) { /* painel que depende do 3D aberto */ }
      const ctrls = [...box.querySelectorAll('select, input[type="checkbox"], input[type="range"], input[type="number"]')].filter((c) => !c.disabled).slice(0, 14);
      res.controles = ctrls.length;
      const dispara = (c) => { ['input', 'change'].forEach((ev) => { try { c.dispatchEvent(new Event(ev, { bubbles: true })); } catch (e) { /* ignora */ } }); };
      ctrls.forEach((c) => {
        const rot = rotuloDe(c), cands = [];
        if (c.tagName === 'SELECT') [...c.options].filter((o) => !o.disabled && o.value !== c.value).slice(0, 3).forEach((o) => cands.push([o.value, limpa(o.textContent).slice(0, 40)]));
        else if (c.type === 'checkbox') cands.push([!c.checked, c.checked ? 'não' : 'sim']);
        else { const mx = c.max !== '' ? +c.max : null, mn = c.min !== '' ? +c.min : null, v = +c.value; const alvo = mx != null && Number.isFinite(mx) && mx !== v ? mx : (mn != null && Number.isFinite(mn) && mn !== v ? mn : null); if (alvo != null) cands.push([alvo, String(alvo)]); }
        let deu = false;
        cands.forEach(([val, txt]) => {
          const antes = JSON.parse(JSON.stringify(obj)), v0 = c.type === 'checkbox' ? c.checked : c.value;
          if (c.type === 'checkbox') c.checked = val; else c.value = val; dispara(c);
          let campos = diff(antes, obj);
          if (!Object.keys(campos).length) { const k = campoDoAtributo(c); if (k && !/^(id|tipo|x|y)$/.test(k)) campos = { [k]: c.type === 'checkbox' ? !!val : (c.type === 'range' || c.type === 'number' ? +val : val) }; }
          Object.keys(obj).forEach((k) => { if (!(k in antes)) delete obj[k]; }); Object.assign(obj, antes);
          if (c.type === 'checkbox') c.checked = v0; else c.value = v0;
          if (Object.keys(campos).length && res.passos.length < 10) { res.passos.push({ rot: rot + ': ' + txt, campos, auto362: true }); deu = true; }
        });
        if (!deu && cands.length) res.semPasso++;
      });
    } catch (e) { /* tipo cujo painel não monta fora do mapa */ } finally { volta(); box.remove(); }
    CACHE.set(tipo, res); return res;
  }
  /** registra no Roteiro361 os passos achados (só para tipos sem passos cadastrados à mão) */
  function garantir(tipo) {
    const R = window.Roteiro361; if (!R || !R.CAMPOS || !tipo) return null; const s = sondar(tipo);
    if (!(R.CAMPOS[tipo] || []).length && s.passos.length) R.registrar(tipo, s.passos.map((p) => Object.assign({}, p)));
    return s;
  }
  function garantirTodos(lim) {
    const OD = window.ObjDet; if (!OD || !OD.REG) return 0; const t0 = performance.now(); let n = 0;
    for (const t of Object.keys(OD.REG)) { if (lim && performance.now() - t0 > lim) break; if (!CACHE.has(t)) n++; garantir(t); }
    return n;
  }
  /* abrir/trocar na Apresentação → passos próprios do tipo prontos antes do ▶ */
  (function gancho(k) {
    const A = window.ApresentacaoModelos, R = window.Roteiro361; if (!A || !R) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (A._ra362) return; A._ra362 = true;
    const ab = A.abrir; A.abrir = function (tipo) { try { garantir(tipo); } catch (e) { /* ignora */ } return ab.apply(this, arguments); };
    const tr = A.trocar; A.trocar = function (tipo) { try { garantir(tipo); } catch (e) { /* ignora */ } return tr.apply(this, arguments); };
    /* a varredura geral sonda todos os tipos antes de listar */
    const vt = R.varrerTudo; R.varrerTudo = function () { garantirTodos(); return vt.apply(this, arguments); };
  })(0);
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.r361-bar [data-r="varredura"]'); if (!b) return; try { garantirTodos(); } catch (er) { /* ignora */ } setTimeout(marcarVarredura, 60); }, true);
  /** tabela da varredura: situação honesta (automático / parcial / incompleto) com os passos achados */
  function marcarVarredura() {
    const v = document.querySelector('.r361-var'); if (!v || v._ra362) return; v._ra362 = true;
    let auto = 0, parc = 0, inc = 0;
    v.querySelectorAll('tr').forEach((tr) => { const td = tr.querySelectorAll('td'); if (td.length < 6) return; const tipo = td[0].textContent, s = CACHE.get(tipo); if (!s) return;
      const nCad = ((window.Roteiro361.CAMPOS[tipo] || []).length);
      td[3].textContent = s.controles ? s.controles + ' controle(s)' : (td[3].textContent === 'sim' ? 'só botões/informação' : td[3].textContent);
      td[4].textContent = String(nCad);
      if (!s.controles) { td[5].className = ''; td[5].textContent = '✔ automático'; auto++; }
      else if (nCad && !s.semPasso) { td[5].className = ''; td[5].textContent = '✔ completo'; auto++; }
      else if (nCad) { td[5].className = 'novo'; td[5].textContent = '◐ parcial (' + s.semPasso + ' sem passo)'; parc++; }
      else { inc++; } });
    const sp = v.querySelector('header span'); if (sp) sp.textContent += ' · depois da sondagem dos painéis: ' + auto + ' completos, ' + parc + ' parciais, ' + inc + ' incompletos';
  }
  window.RoteiroAuto362 = { sondar, garantir, garantirTodos, CACHE, marcarVarredura };
})();
