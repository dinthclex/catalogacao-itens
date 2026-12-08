/* =====================================================================================================================
 * js/camadas/GridMatrixParser.js — [227ª] MOTOR DA GRADE DE UM GRUPO COMPACTO (window.GridMatrixParser).
 *
 * Pedido (prompt "Modelo de grade repartida"): "a grade do meio deve permitir a mesclagem de células horizontais e verticais (colspan e
 * rowspan lógicos na UI) [...] Dá para reaproveitar a sistemática do app de planilha dos pcs simulados." — a planilha dos PCs simulados
 * (js/table.js / os-apps) não tem mesclagem, então a lógica foi escrita aqui no mesmo espírito (endereços linha,coluna; retângulos).
 * Só matemática — nada de DOM. A grade fica em `grupo.grade` (dentro de map.camadasNos, gravada junto com o mapa):
 *   { cols, rows, mesclas: [{ r, c, cs, rs }], celulas: { 'r,c': layerId } }   ('r,c' = célula-âncora do bloco, base 0)
 * Um BLOCO é uma célula solta ou uma mescla inteira; cada bloco aponta para no máximo UMA camada.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MAX = 16;
  const chave = (r, c) => r + ',' + c;
  const lerChave = (k) => { const [r, c] = String(k).split(',').map((x) => parseInt(x, 10)); return { r, c }; };
  const dentro = (m, r, c) => r >= m.r && r < m.r + m.rs && c >= m.c && c < m.c + m.cs;
  const cruza = (a, b) => a.r < b.r + b.rs && b.r < a.r + a.rs && a.c < b.c + b.cs && b.c < a.c + a.cs;

  class GridMatrixParser {
    /** Grade válida (cria uma de `n` células em linha se não houver). */
    static normalizar(g, n) {
      g = g && typeof g === 'object' ? g : {};
      const cols = Math.max(1, Math.min(MAX, Math.round(+g.cols) || Math.max(1, Math.min(MAX, n || 1))));
      const rows = Math.max(1, Math.min(MAX, Math.round(+g.rows) || 1));
      const mesclas = (Array.isArray(g.mesclas) ? g.mesclas : [])
        .map((m) => ({ r: Math.max(0, m.r | 0), c: Math.max(0, m.c | 0), cs: Math.max(1, m.cs | 0), rs: Math.max(1, m.rs | 0) }))
        .map((m) => ({ r: m.r, c: m.c, cs: Math.min(m.cs, cols - m.c), rs: Math.min(m.rs, rows - m.r) }))
        .filter((m) => m.r < rows && m.c < cols && m.cs >= 1 && m.rs >= 1 && (m.cs > 1 || m.rs > 1));
      const ok = [];   // mesclas que se sobrepõem: fica a primeira
      mesclas.forEach((m) => { if (!ok.some((o) => cruza(o, m))) ok.push(m); });
      const out = { cols, rows, mesclas: ok, celulas: {} };
      const ancoras = new Set(GridMatrixParser.blocos(out).map((b) => b.key));
      Object.keys(g.celulas || {}).forEach((k) => { if (ancoras.has(k) && g.celulas[k]) out.celulas[k] = g.celulas[k]; });
      return out;
    }
    /** Blocos em ordem de leitura: [{ r, c, cs, rs, key, layerId }]. */
    static blocos(g) {
      const out = [], cob = new Set();
      (g.mesclas || []).forEach((m) => { for (let r = m.r; r < m.r + m.rs; r++) for (let c = m.c; c < m.c + m.cs; c++) if (r !== m.r || c !== m.c) cob.add(chave(r, c)); });
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
        const k = chave(r, c); if (cob.has(k)) continue;
        const m = (g.mesclas || []).find((x) => x.r === r && x.c === c) || { r, c, cs: 1, rs: 1 };
        out.push({ r, c, cs: m.cs, rs: m.rs, key: k, layerId: (g.celulas || {})[k] || null });
      }
      return out;
    }
    /** Bloco que contém a célula (r, c). */
    static blocoEm(g, r, c) { return GridMatrixParser.blocos(g).find((b) => dentro(b, r, c)) || null; }
    /** Mescla o retângulo (r0,c0)-(r1,c1); mesclas que o tocam entram inteiras. Devolve as camadas que ficaram sem bloco. */
    static mesclar(g, r0, c0, r1, c1) {
      let R = { r: Math.min(r0, r1), c: Math.min(c0, c1), rs: Math.abs(r1 - r0) + 1, cs: Math.abs(c1 - c0) + 1 };
      for (let mudou = true; mudou;) {   // expande até não cortar nenhuma mescla ao meio
        mudou = false;
        (g.mesclas || []).forEach((m) => {
          if (!cruza(R, m)) return;
          const r = Math.min(R.r, m.r), c = Math.min(R.c, m.c), r2 = Math.max(R.r + R.rs, m.r + m.rs), c2 = Math.max(R.c + R.cs, m.c + m.cs);
          if (r !== R.r || c !== R.c || r2 !== R.r + R.rs || c2 !== R.c + R.cs) { R = { r, c, rs: r2 - r, cs: c2 - c }; mudou = true; }
        });
      }
      const cobertos = GridMatrixParser.blocos(g).filter((b) => cruza(R, b));
      const camadas = cobertos.map((b) => b.layerId).filter(Boolean);
      g.mesclas = (g.mesclas || []).filter((m) => !cruza(R, m));
      cobertos.forEach((b) => { delete g.celulas[b.key]; });
      if (R.rs > 1 || R.cs > 1) g.mesclas.push(R);
      if (camadas.length) g.celulas[chave(R.r, R.c)] = camadas[0];
      return camadas.slice(1);
    }
    /** Desfaz as mesclas que tocam o retângulo (as células voltam a ser soltas; a camada fica na âncora). */
    static separar(g, r0, c0, r1, c1) {
      if (r1 == null) { r1 = r0; c1 = c0; }
      const R = { r: Math.min(r0, r1), c: Math.min(c0, c1), rs: Math.abs(r1 - r0) + 1, cs: Math.abs(c1 - c0) + 1 };
      const n0 = (g.mesclas || []).length;
      g.mesclas = (g.mesclas || []).filter((m) => !cruza(R, m));
      return n0 - g.mesclas.length;
    }
    /** Muda colunas/linhas (mesclas cortadas na borda; o que sair da grade perde a célula). */
    static redimensionar(g, cols, rows) {
      const n = GridMatrixParser.normalizar(Object.assign({}, g, { cols, rows }), 1);
      g.cols = n.cols; g.rows = n.rows; g.mesclas = n.mesclas; g.celulas = n.celulas;
      return g;
    }
    /** Garante que cada camada de `ids` está em exatamente um bloco (as que sobram vão para os blocos livres; falta bloco => +1 linha). */
    static distribuir(g, ids) {
      const quer = new Set(ids), vistos = new Set();
      Object.keys(g.celulas).forEach((k) => { const id = g.celulas[k]; if (!quer.has(id) || vistos.has(id)) delete g.celulas[k]; else vistos.add(id); });
      const faltam = ids.filter((id) => !vistos.has(id));
      let guarda = 0;
      while (faltam.length && guarda++ < 64) {
        const livres = GridMatrixParser.blocos(g).filter((b) => !b.layerId);
        if (!livres.length) {
          if (g.rows < MAX) g.rows++; else if (g.cols < MAX) g.cols++; else break;
          continue;
        }
        livres.forEach((b) => { if (faltam.length) g.celulas[b.key] = faltam.shift(); });
      }
      return g;
    }
    /** Põe a camada no bloco `key`; quem estava lá vai para onde ela estava (ou para um bloco livre). */
    static atribuir(g, key, layerId) {
      const ant = Object.keys(g.celulas).find((k) => g.celulas[k] === layerId) || null;
      const ocup = g.celulas[key] || null;
      if (ant) delete g.celulas[ant];
      g.celulas[key] = layerId;
      if (ocup && ocup !== layerId) {
        if (ant && ant !== key) g.celulas[ant] = ocup;
        else GridMatrixParser.distribuir(g, Object.values(g.celulas).concat([ocup]));
      }
      return g;
    }
    /** Grade "pronta" para n camadas em linha (ou tabela de `cols` colunas). */
    static padrao(n, cols) { const c = Math.max(1, Math.min(MAX, cols || n || 1)); return { cols: c, rows: Math.max(1, Math.ceil((n || 1) / c)), mesclas: [], celulas: {} }; }
    /** Estilo CSS grid de um bloco. */
    static estilo(b) { return `grid-row:${b.r + 1} / span ${b.rs};grid-column:${b.c + 1} / span ${b.cs}`; }
  }
  GridMatrixParser.chave = chave;
  GridMatrixParser.lerChave = lerChave;
  GridMatrixParser.MAX = MAX;
  window.GridMatrixParser = GridMatrixParser;
})();
