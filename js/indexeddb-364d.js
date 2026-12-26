/* [364ª, lote D] "Esse 'trazer de volta' significa retomar do banco de dados (que foi desvinculado, não verdadeiramente excluído) ou o
 * arquivo que está vindo de fora [...]? a conferência bate byte a byte [...]? deve aparecer, ao menos, o que aconteceu: retomado do
 * banco ou carregado por importação."
 * RESPOSTA: excluir um mapa apaga DE VERDADE o registro e os blocos dele no IndexedDB (db.js deleteMap); só fica a "lápide" (o id),
 * que impede cópias antigas de gravá-lo de novo. Então o que volta é SEMPRE o arquivo importado — o banco não tem mais o conteúdo.
 * Para dar a conferência pedida, a exclusão passa a guardar a impressão digital do mapa (SHA-256 do JSON canônico — chaves em
 * ordem — e o tamanho em bytes), e a importação compara o mapa do arquivo com ela: idêntico byte a byte, mesmo conteúdo com outra
 * data de gravação, ou diferente. O resultado aparece na janela de escolha e numa janela de relatório depois da importação. */
(function () {
  'use strict';
  const CHAVE = 'mapasExcluidosDigest364', MAX = 500;
  let dig = null;

  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined || typeof x === 'function') ? 'null' : canon(x)).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined && typeof v[k] !== 'function').map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    }
    return JSON.stringify(v === undefined ? null : v);
  }
  function semData(m) { const c = { ...m }; delete c.atualizadoEm; return c; }
  function fnv(s) { /* reserva quando crypto.subtle não existir: dois FNV-1a de 32 bits (sementes diferentes) */
    let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; }
    return 'fnv-' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
  }
  async function hash(s) {
    const bytes = new TextEncoder().encode(s);
    try {
      if (window.crypto && crypto.subtle) {
        const h = await crypto.subtle.digest('SHA-256', bytes);
        return { h: 'sha256-' + [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join(''), bytes: bytes.length };
      }
    } catch (e) { /* cai no reserva */ }
    return { h: fnv(s), bytes: bytes.length };
  }
  async function impressao(m) {
    const t = await hash(canon(m)), c = await hash(canon(semData(m)));
    return { h: t.h, bytes: t.bytes, hc: c.h, nome: m.nome || '', atualizadoEm: m.atualizadoEm || '' };
  }
  async function carregar() {
    if (dig) return dig;
    let o = {}; try { o = (await DB.getSetting(CHAVE, {})) || {}; } catch (e) { o = {}; }
    dig = (o && typeof o === 'object') ? o : {}; return dig;
  }
  async function gravar() {
    const ks = Object.keys(dig); if (ks.length > MAX) { ks.sort((a, b) => String(dig[a].em).localeCompare(String(dig[b].em))).slice(0, ks.length - MAX).forEach((k) => delete dig[k]); }
    try { await DB.setSetting(CHAVE, dig); } catch (e) { /* ignora */ }
  }

  /* compara um mapa vindo de arquivo com o que foi excluído (mesmo id) */
  async function comparar(m) {
    await carregar(); const d = dig[m.id], f = await impressao(m);
    let estado, txt;
    if (!d) { estado = 'sem-registro'; txt = 'sem registro do conteúdo excluído (excluído antes da v1214) — não dá para conferir'; }
    else if (d.h === f.h) { estado = 'identico'; txt = 'idêntico byte a byte ao que foi excluído (' + f.bytes + ' bytes, ' + f.h.slice(0, 19) + '…)'; }
    else if (d.hc === f.hc) { estado = 'mesmo-conteudo'; txt = 'mesmo conteúdo do que foi excluído; só a data de gravação difere (' + f.bytes + ' bytes)'; }
    else { estado = 'diferente'; txt = 'DIFERENTE do que foi excluído: arquivo ' + f.bytes + ' bytes (' + f.h.slice(7, 19) + '…) × excluído ' + d.bytes + ' bytes (' + d.h.slice(7, 19) + '…)' + (f.bytes === d.bytes ? ', mesmo tamanho mas bytes diferentes' : '') + (d.nome !== f.nome ? ' (nome era "' + d.nome + '")' : ''); }
    return { id: m.id, nome: m.nome || m.id, estado, txt, arquivo: f, excluido: d || null };
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  const ICO = { identico: '✅', 'mesmo-conteudo': '🟰', diferente: '⚠️', 'sem-registro': '❔' };
  function relatorio(lista) {
    if (!lista.length) return;
    const d = document.createElement('div'); d.className = 'bancos354'; d.id = 'idb364-relatorio';
    d.innerHTML = '<div class="cx"><h3><span>♻️ O que aconteceu com os mapas excluídos</span></h3>'
      + '<div class="d"><b>Carregado por importação</b>: o banco não guardava mais esses mapas (a exclusão apaga o registro de verdade; só fica a marca de "excluído"). O conteúdo que entrou veio do arquivo. A conferência compara o arquivo com a impressão digital (SHA-256 + tamanho) gravada na hora da exclusão:</div>'
      + '<div class="mapas" style="max-height:45vh;overflow:auto;margin:8px 0">' + lista.map((r) => '<div style="margin:4px 0">' + ICO[r.estado] + ' <b>' + esc(r.nome) + '</b> — ' + esc(r.volta ? 'carregado por importação' : 'ficou de fora') + '; ' + esc(r.txt) + '</div>').join('') + '</div>'
      + '<div class="bt"><button type="button" class="btn sm" data-ok>OK</button></div></div>';
    document.body.appendChild(d);
    d.querySelector('[data-ok]').onclick = () => d.remove();
  }

  function instalar() {
    const DB = window.DB; if (!DB || !DB.deleteMap || !DB.importMaps || !DB._carregarLapides) return false;
    if (DB._idb364d) return true; DB._idb364d = true;
    const del0 = DB.deleteMap;
    DB.deleteMap = async function (id) {
      try { const m = await DB.getMap(id); if (m && m.id) { await carregar(); dig[id] = { ...(await impressao(m)), em: new Date().toISOString() }; await gravar(); } } catch (e) { console.warn('[364D] impressão do mapa excluído', e); }
      return del0.apply(this, arguments);
    };
    /* a janela de escolha (bancos-indexeddb-354.js) tira a lápide ANTES de importar: lembra quem acabou de ser liberado */
    const recem = new Map(), res0 = DB.ressuscitarMapa;
    DB.ressuscitarMapa = async function (id) { if (DB._lapides && DB._lapides.has(id)) recem.set(id, Date.now()); return res0.apply(this, arguments); };
    const imp0 = DB.importMaps;
    DB.importMaps = async function (maps) {
      let pend = [];
      try { await DB._carregarLapides(); for (const m of maps || []) if (m && m.id && (DB._lapides.has(m.id) || Date.now() - (recem.get(m.id) || 0) < 120000)) pend.push(await comparar(m)); } catch (e) { pend = []; }
      const r = await imp0.apply(this, arguments);
      if (pend.length) {
        for (const p of pend) { recem.delete(p.id); p.volta = !DB._lapides.has(p.id); if (p.volta && dig[p.id]) delete dig[p.id]; }
        if (pend.some((p) => p.volta)) gravar();
        try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('indexeddb-trazer-de-volta', { mapas: pend.map((p) => ({ nome: p.nome, volta: p.volta, estado: p.estado, bytes: p.arquivo.bytes, hash: p.arquivo.h.slice(0, 23) })) }); } catch (e) { /* ignora */ }
        if (!window.__semRelatorio364d) relatorio(pend);
      }
      return r;
    };
    return true;
  }
  window.IndexedDB364D = { comparar, canon, impressao, instalar };
  if (!instalar()) { let n = 0; const t = setInterval(() => { if (instalar() || ++n > 60) clearInterval(t); }, 500); }
})();
