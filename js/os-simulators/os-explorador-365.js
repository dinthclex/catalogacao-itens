/* =====================================================================================================================
 * js/os-simulators/os-explorador-365.js — [365ª rodada, lote 8] EXPLORADOR DOS 3 SISTEMAS, PARTE 2 (window.Explorador365, window.Lixeira365)
 *
 * Pedido (resumo; o texto inteiro está em assets/pesquisas/os-explorador-area-de-trabalho-365.md): no Vitral OS, "Acesso rápido", "Este
 * Computador" e "Rede" clicáveis como no Windows; "Este Computador" com as seções "Pastas (n)" e "Dispositivos e unidades (n)" (disco
 * como retângulo com o quanto está ocupado e os textos, e uma "Unidade de USB (D:)" acinzentada quando não há nada plugado); atalhos do
 * Acesso rápido com o pino (fixar/desafixar; os demais surgem com o uso); "Este Computador" com Área de Trabalho, Documentos, Downloads,
 * Imagens, Músicas, Objetos 3D, Vídeos e Disco Local (C:), todos com o ">" clicável; abas e botões do topo; janela de Propriedades com as
 * abas Geral / Segurança / Detalhes / Versões Anteriores, generalizada pelo tipo de arquivo, ícones feitos do zero; Raiz OS e Pomar OS no
 * mesmo nível; Lixeira nos 3 sistemas (DEL manda para a lixeira; SHIFT+DEL exclui definitivamente, com a janela perguntando).
 *
 * O que tem aqui (o os-explorador-363j.js chama estes ganchos; sem este arquivo ele funciona como antes):
 *  • ICO: ícones SVG desenhados do zero (pastas com emblema, disco, pendrive, computador, rede, lixeira vazia/cheia, arquivo por tipo).
 *  • Lixeira365: a lixeira de cada unidade é a pasta oculta ".Lixeira365" (como o $Recycle.Bin): mover, restaurar, excluir, esvaziar.
 *  • Lugares especiais do explorador: "#pc" (Este Computador / Outros locais / Computador), "#rede", "#lix" (Lixeira / Lixo), "#ar" (Acesso
 *    rápido: pastas frequentes e arquivos recentes) — itens, lista em seções, painel de navegação, abas da faixa de opções e ações.
 *  • Propriedades: Vitral (abas por tipo: arquivo, pasta, unidade, item da lixeira; OK / Cancelar / Aplicar), Raiz (Básico / Permissões /
 *    Abrir com) e Pomar (Informações com seções recolhíveis). Atributos, comentários, permissões, "abre com", ícone de pasta: guardados por
 *    arquivo (localStorage "explorador365meta", como as datas do terminal). Somente leitura vale de verdade (salvar é recusado).
 *  • Versões anteriores: ao sobrescrever um arquivo pequeno (até 20 KB), a versão de antes vai para a pasta oculta ".Versoes365" (até 3).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Explorador365) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dd = (n) => String(n).padStart(2, '0');
  const fmtData = (d) => (d ? dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + dd(d.getHours()) + ':' + dd(d.getMinutes()) : '');
  const fmtDataLonga = (d) => (d ? d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + dd(d.getHours()) + ':' + dd(d.getMinutes()) + ':' + dd(d.getSeconds()) : '');
  const milhar = (n) => Math.round(n || 0).toLocaleString('pt-BR');
  const tamTxt = (b) => (b == null ? '' : b < 1024 ? b + ' bytes' : b < 1048576 ? (b / 1024).toFixed(2).replace('.', ',') + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(2).replace('.', ',') + ' MB' : (b / 1073741824).toFixed(1).replace('.', ',') + ' GB');
  const gbTxt = (g) => (g >= 1000 ? (g / 1000).toFixed(2).replace('.', ',') + ' TB' : g >= 100 ? Math.round(g) + ' GB' : g.toFixed(1).replace('.', ',') + ' GB');
  const naDisco = (b) => Math.max(b ? 4096 : 0, Math.ceil((b || 0) / 4096) * 4096);
  const extDe = (n) => { const m = String(n).toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; };
  const LIX = '.Lixeira365', VER = '.Versoes365';

  /* ═════════════ ícones (SVG próprios, 32×32) ═════════════ */
  const svg = (px, corpo) => '<svg class="i365" viewBox="0 0 32 32" width="' + px + '" height="' + px + '" style="vertical-align:middle;flex:none">' + corpo + '</svg>';
  const EMB = {
    desk: '<rect x="11" y="15" width="11" height="7" rx="1" fill="#2f7fd3"/><rect x="15" y="22" width="3" height="2" fill="#5a6b7f"/>',
    docs: '<rect x="12" y="13" width="9" height="11" rx="1" fill="#fff" stroke="#8a9bb0" stroke-width=".8"/><path d="M14 16h5M14 18h5M14 20h3" stroke="#6b84a3" stroke-width=".9"/>',
    down: '<path d="M16.5 13v8m-3.5-3.5 3.5 3.5 3.5-3.5" stroke="#2f7fd3" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M12 24h9" stroke="#2f7fd3" stroke-width="1.6"/>',
    img: '<rect x="11" y="14" width="11" height="9" rx="1" fill="#e8f3ff" stroke="#6b84a3" stroke-width=".8"/><path d="M12 22l3-4 2.5 2.5L19 19l2.5 3z" fill="#3c9a4a"/><circle cx="19.5" cy="16.5" r="1.2" fill="#f2b51d"/>',
    mus: '<path d="M15 23.5a1.8 1.8 0 1 1-1.8-1.8c.6 0 1.1.2 1.8.6V14l6-1.6v9a1.8 1.8 0 1 1-1.8-1.8c.6 0 1.1.2 1.8.6v-5.6l-6 1.6" fill="#2f7fd3"/>',
    vid: '<rect x="11" y="14" width="11" height="9" rx="1" fill="#33405a"/><path d="M15 16v5l4.5-2.5z" fill="#fff"/>',
    o3d: '<path d="M16.5 12.5l5 2.6v5.6l-5 2.7-5-2.7v-5.6z" fill="#6ec1f0" stroke="#2f7fd3" stroke-width=".8"/><path d="M11.5 15.1l5 2.6 5-2.6M16.5 17.7v5.7" stroke="#2f7fd3" stroke-width=".8" fill="none"/>',
    rede: '<circle cx="16.5" cy="18.5" r="5" fill="#e8f3ff" stroke="#2f7fd3"/><path d="M11.5 18.5h10M16.5 13.5c-2.5 3-2.5 7 0 10m0-10c2.5 3 2.5 7 0 10" stroke="#2f7fd3" fill="none" stroke-width=".8"/>',
  };
  const ICO = {
    pasta: (px, emb, cor) => svg(px, '<path d="M2 8a2 2 0 0 1 2-2h7l2.5 2.5H28a2 2 0 0 1 2 2V12H2z" fill="' + (cor ? cor : '#d9a521') + '"/><path d="M2 11.5h28v14.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="' + (cor ? cor : '#f6c94e') + '"/><path d="M2 11.5h28" stroke="#fff3c4" stroke-width=".8"/>' + (EMB[emb] || '')),
    disco: (px, sistema) => svg(px, '<rect x="3" y="11" width="26" height="12" rx="2" fill="#c9d1db" stroke="#7d8896"/><rect x="5" y="14" width="18" height="2" rx="1" fill="#9aa5b3"/><rect x="5" y="18" width="12" height="2" rx="1" fill="#9aa5b3"/><circle cx="26" cy="20" r="1.3" fill="#2ecc71"/>' + (sistema ? '<rect x="22" y="4" width="8" height="8" rx="1.5" fill="#2f7fd3"/><path d="M24 8h4M26 6v4" stroke="#fff" stroke-width="1.2"/>' : '')),
    usb: (px, vazio) => svg(px, '<rect x="4" y="12" width="17" height="10" rx="2" fill="' + (vazio ? '#d5d9df' : '#4d5b6e') + '" stroke="' + (vazio ? '#a9b0ba' : '#2c3644') + '"/><rect x="21" y="13.5" width="8" height="7" rx="1" fill="' + (vazio ? '#e6e8eb' : '#c9d1db') + '" stroke="#8a95a3"/><rect x="23" y="15" width="1.6" height="1.6" fill="#8a95a3"/><rect x="25.6" y="15" width="1.6" height="1.6" fill="#8a95a3"/>' + (vazio ? '' : '<circle cx="8" cy="17" r="1.2" fill="#ff9f43"/>')),
    pc: (px) => svg(px, '<rect x="3" y="5" width="26" height="17" rx="1.5" fill="#33405a"/><rect x="5" y="7" width="22" height="13" fill="#5aa9ee"/><path d="M5 20 27 7v13z" fill="#7fc0f5" opacity=".5"/><rect x="13" y="22" width="6" height="3" fill="#8a95a3"/><rect x="9" y="25" width="14" height="2" rx="1" fill="#6b7686"/>'),
    host: (px, tipo) => svg(px, tipo === 'impressora' ? '<rect x="8" y="4" width="16" height="8" fill="#fff" stroke="#8a95a3"/><rect x="4" y="11" width="24" height="11" rx="2" fill="#5b6778"/><rect x="8" y="19" width="16" height="9" fill="#fff" stroke="#8a95a3"/><circle cx="24" cy="15" r="1.2" fill="#2ecc71"/>'
      : tipo === 'infra' ? '<rect x="3" y="11" width="26" height="9" rx="1.5" fill="#3b4656"/><g fill="#2ecc71"><rect x="6" y="14" width="2" height="2"/><rect x="10" y="14" width="2" height="2"/><rect x="14" y="14" width="2" height="2"/><rect x="18" y="14" width="2" height="2"/></g><path d="M7 20v5m6-5v5m6-5v5" stroke="#8a95a3"/>'
        : '<rect x="3" y="5" width="26" height="16" rx="1.5" fill="#33405a"/><rect x="5" y="7" width="22" height="12" fill="#7fc0f5"/><rect x="13" y="21" width="6" height="3" fill="#8a95a3"/><path d="M16 24v5M10 29h12" stroke="#2f7fd3" stroke-width="1.6"/>'),
    rede: (px) => svg(px, '<rect x="11" y="3" width="10" height="7" rx="1" fill="#33405a"/><rect x="2" y="21" width="10" height="7" rx="1" fill="#33405a"/><rect x="20" y="21" width="10" height="7" rx="1" fill="#33405a"/><path d="M16 10v5M7 21v-6h18v6" stroke="#2f7fd3" stroke-width="1.6" fill="none"/>'),
    lixeira: (px, cheia) => svg(px, '<path d="M7 9h18l-1.8 19a1.5 1.5 0 0 1-1.5 1.3H10.3A1.5 1.5 0 0 1 8.8 28z" fill="#dfe6ee" stroke="#7d8896"/><path d="M12 12l.6 14m3.4-14v14m4-14-.6 14" stroke="#9aa5b3"/>' + (cheia ? '<path d="M9 9l3-5 5 3 3-4 4 6z" fill="#fff" stroke="#9aa5b3" stroke-width=".8"/><path d="M14 6.5l4 2" stroke="#6ec1f0"/>' : '') + '<rect x="5" y="7.5" width="22" height="2.2" rx="1" fill="#b5c0cc"/>'),
    rapido: (px) => svg(px, '<path d="M16 3l3.8 8 8.7 1-6.4 6 1.7 8.6L16 22.3 8.2 26.6 9.9 18 3.5 12l8.7-1z" fill="#2f7fd3"/>'),
    arquivo: (px, ext) => {
      const e = ext || '', cor = /^(doc|docx|odt|rtf)$/.test(e) ? '#2b62c4' : /^(csv|xls|xlsx|ods|planilha)$/.test(e) ? '#1e8e4a' : /^(ppt|pptx|odp|apresentacao)$/.test(e) ? '#d2552e' : /^html?$/.test(e) ? '#e57a1f' : /^(png|jpe?g|gif|bmp|webp)$/.test(e) ? '#8a4fd1' : /^(zip|rar|7z)$/.test(e) ? '#c79a12' : /^(mp3|wav|ogg)$/.test(e) ? '#d1366a' : /^(mp4|avi|mkv)$/.test(e) ? '#33405a' : '#7d8896';
      const rot = e ? e.slice(0, 4).toUpperCase() : '';
      return svg(px, '<path d="M7 2h13l6 6v21a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#8a95a3"/><path d="M20 2v6h6" fill="#e6eaf0" stroke="#8a95a3"/>'
        + (/^(zip|rar|7z)$/.test(e) ? '<path d="M14 2v20" stroke="' + cor + '" stroke-width="3" stroke-dasharray="2 2"/><rect x="12.5" y="21" width="3" height="4" fill="' + cor + '"/>' : /^(png|jpe?g|gif|bmp|webp)$/.test(e) ? '<path d="M9 23l4-5 3 3 2-2 5 4z" fill="' + cor + '"/><circle cx="19" cy="14" r="1.8" fill="#f2b51d"/>' : '<path d="M10 12h12M10 15h12M10 18h9" stroke="#c3cad3"/>')
        + (rot ? '<rect x="4" y="22" width="' + Math.max(13, rot.length * 4.6 + 4) + '" height="7" rx="1" fill="' + cor + '"/><text x="' + (4 + Math.max(13, rot.length * 4.6 + 4) / 2) + '" y="27.4" fill="#fff" font-size="5.6" font-family="Segoe UI,Arial,sans-serif" font-weight="700" text-anchor="middle">' + esc(rot) + '</text>' : ''));
    },
  };
  const PASTAS_WIN = [['Área de trabalho', 'desk', 'Área de Trabalho'], ['Documentos', 'docs'], ['Downloads', 'down'], ['Imagens', 'img'], ['Músicas', 'mus'], ['Objetos 3D', 'o3d'], ['Vídeos', 'vid']];
  const EMB_DE = { 'área de trabalho': 'desk', documentos: 'docs', downloads: 'down', imagens: 'img', 'músicas': 'mus', 'objetos 3d': 'o3d', 'vídeos': 'vid', mesa: 'desk' };

  /* ═════════════ metadados por arquivo (atributos, comentários, permissões, abre com…) ═════════════ */
  const MK = 'explorador365meta';
  let META = null;
  const meta = () => { if (!META) { try { META = JSON.parse(localStorage.getItem(MK) || '{}'); } catch (e) { META = {}; } } return META; };
  let tMeta = null; const gravarMeta = () => { clearTimeout(tMeta); tMeta = setTimeout(() => { try { localStorage.setItem(MK, JSON.stringify(meta())); } catch (e) { /* cheio */ } }, 120); };
  const M = (un, nome) => meta()[un + '|' + nome] || {};
  const setM = (un, nome, patch) => { const k = un + '|' + nome, o = Object.assign({}, meta()[k] || {}, patch); Object.keys(o).forEach((x) => { if (o[x] === undefined || o[x] === null || o[x] === '') delete o[x]; }); if (Object.keys(o).length) meta()[k] = o; else delete meta()[k]; gravarMeta(); };
  const moverMeta = (un, de, para) => { const m = meta(); Object.keys(m).forEach((k) => { if (k === un + '|' + de || k.indexOf(un + '|' + de + '/') === 0) { m[un + '|' + para + k.slice((un + '|' + de).length)] = m[k]; delete m[k]; } }); gravarMeta(); };

  /* preferências por PC (acesso rápido fixado, frequência, recentes, rótulos de unidade, compartilhamentos) */
  const PK = 'explorador365pref';
  const prefPC = (PC) => { try { return (JSON.parse(localStorage.getItem(PK) || '{}'))[PC] || {}; } catch (e) { return {}; } };
  const gravarPrefPC = (PC, patch) => { let t = {}; try { t = JSON.parse(localStorage.getItem(PK) || '{}'); } catch (e) { t = {}; } t[PC] = Object.assign({}, t[PC] || {}, patch); try { localStorage.setItem(PK, JSON.stringify(t)); } catch (e) { /* ignora */ } };

  /* ═════════════ PCOS: somente leitura, versões anteriores, data de criação, ganchos ═════════════ */
  const aoSalvar = [];
  function instalarPCOS() {
    const P = window.PCOS; if (!P || P._e365) return !!P; P._e365 = true;
    const s0 = P.salvarArquivo;
    P.salvarArquivo = function (un, nome, texto, opc) {
      const limpo = this._limpar ? this._limpar(nome) : nome; let ant = null;
      try { ant = (this._arqs(un) || {})[limpo]; } catch (e) { ant = null; }
      if (ant != null && M(un, limpo).ro && !P._e365livre) return { ok: false, motivo: 'Acesso negado: "' + String(limpo).split('/').pop() + '" é somente leitura (Propriedades › Atributos).' };
      const r = s0.apply(this, arguments);
      try {
        if (r && r.ok) {
          const n = r.nome || limpo;
          if (ant == null && !/^\.(Lixeira365|Versoes365)\//.test(n)) setM(un, n, { criado: M(un, n).criado || Date.now() });
          if (ant != null && String(ant) !== String(texto) && String(ant).length <= 20480 && !/^\./.test(n) && !/(^|\/)\.pasta$/.test(n) && !P._e365livre) {
            const base = VER + '/' + n + '/'; P._e365livre = true;
            try { s0.call(this, un, base + Date.now(), ant); const vs = this.arquivos(un).filter((a) => a.nome.indexOf(base) === 0).map((a) => a.nome).sort(); vs.slice(0, Math.max(0, vs.length - 3)).forEach((v) => this.apagarArquivo(un, v)); } finally { P._e365livre = false; }
          }
          aoSalvar.forEach((f) => { try { f(un, n, texto); } catch (e) { /* ignora */ } });
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    const r0 = P.renomearArquivo; if (r0) P.renomearArquivo = function (un, de, para) { const r = r0.apply(this, arguments); try { if (r && r.ok !== false) moverMeta(un, de, this._limpar ? this._limpar(para) : para); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  (function tentar(n) { if (!instalarPCOS() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  const versoes = (P, un, nome) => P.arquivos(un).filter((a) => a.nome.indexOf(VER + '/' + nome + '/') === 0).map((a) => ({ nome: a.nome, quando: +a.nome.split('/').pop(), tam: a.tam, texto: a.texto })).filter((v) => v.quando > 0).sort((a, b) => b.quando - a.quando);

  /* ═════════════ Lixeira ═════════════ */
  const Lixeira365 = {
    indice(P, un) { const a = P.arquivos(un).find((x) => x.nome === LIX + '/indice.json'); try { return (a && JSON.parse(a.texto)) || []; } catch (e) { return []; } },
    _gravar(P, un, l) { P._e365livre = true; try { P.salvarArquivo(un, LIX + '/indice.json', JSON.stringify(l)); } finally { P._e365livre = false; } },
    /** Move arquivos/pastas da unidade para a lixeira dela. Devolve quantos itens foram. */
    mover(P, un, nomes) {
      const idx = this.indice(P, un); let n = 0; P._e365livre = true;
      try {
        nomes.forEach((nm) => {
          if (!nm || nm.indexOf(LIX) === 0) return; const todos = P.arquivos(un).filter((a) => a.nome === nm || a.nome.indexOf(nm + '/') === 0); if (!todos.length) return;
          const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), curto = nm.split('/').pop(), pasta = !(todos.length === 1 && todos[0].nome === nm);
          todos.forEach((a) => P.salvarArquivo(un, LIX + '/' + id + '/' + curto + a.nome.slice(nm.length), a.texto));
          P.apagarArquivo(un, nm); idx.push({ id, nome: nm, curto, pasta, tam: todos.reduce((t, a) => t + (a.tam || 0), 0), quando: Date.now() }); n++;
        });
      } finally { P._e365livre = false; }
      this._gravar(P, un, idx); return n;
    },
    listar(P, PC) { const out = []; (P.unidades(PC) || []).forEach((u) => this.indice(P, u.id).forEach((x) => out.push(Object.assign({ un: u.id, letra: u.letra }, x)))); return out.sort((a, b) => b.quando - a.quando); },
    restaurar(P, un, id) {
      const idx = this.indice(P, un), x = idx.find((q) => q.id === id); if (!x) return null; const pre = LIX + '/' + id + '/' + x.curto;
      let destino = x.nome, k = 2; const existe = (d) => P.arquivos(un).some((a) => a.nome === d || a.nome.indexOf(d + '/') === 0);
      while (existe(destino)) destino = x.nome.replace(/(\.[^./]+)?$/, ' (' + k++ + ')$1');
      P._e365livre = true; try { P.arquivos(un).filter((a) => a.nome === pre || a.nome.indexOf(pre + '/') === 0).forEach((a) => P.salvarArquivo(un, destino + a.nome.slice(pre.length), a.texto)); P.apagarArquivo(un, LIX + '/' + id); } finally { P._e365livre = false; }
      this._gravar(P, un, idx.filter((q) => q.id !== id)); return destino;
    },
    excluir(P, un, id) { P.apagarArquivo(un, LIX + '/' + id); this._gravar(P, un, this.indice(P, un).filter((q) => q.id !== id)); },
    esvaziar(P, PC) { let n = 0; (P.unidades(PC) || []).forEach((u) => { const l = this.indice(P, u.id); if (!l.length) return; n += l.length; P.apagarArquivo(u.id, LIX); }); return n; },
    conteudo(P, un, id) { const x = this.indice(P, un).find((q) => q.id === id); if (!x) return []; const pre = LIX + '/' + id + '/' + x.curto; return P.arquivos(un).filter((a) => a.nome === pre || a.nome.indexOf(pre + '/') === 0); },
  };

  /* ═════════════ unidades: capacidade e uso ═════════════ */
  function capacidade(P, PC, u) {
    if (u.gb) return u.gb; const m = String(u.disco || '').match(/(\d+(?:[.,]\d+)?)\s*(TB|GB)/i); if (m) return parseFloat(m[1].replace(',', '.')) * (/tb/i.test(m[2]) ? 1000 : 1);
    if (u.id === PC) { try { const i = P.info(PC) || {}; const d = (i.discos || []).join(' ').match(/(\d+)\s*(TB|GB)/i); if (d) return +d[1] * (/tb/i.test(d[2]) ? 1000 : 1); } catch (e) { /* ignora */ } }
    return u.tipo === 'pendrive' ? 64 : 256;
  }
  function uso(P, PC, u, so) {
    const cap = capacidade(P, PC, u) * 1e9 * 0.931, arqs = P.arquivos(u.id).reduce((t, a) => t + (a.tam || 0), 0);
    const sist = u.id === PC ? ({ win: 41.6, unix: 17.9, mac: 24.3 }[so] || 30) * 1e9 : u.tipo === 'pendrive' ? 0.02e9 : 0.12e9;
    const usado = Math.min(cap, sist + arqs); return { total: cap, usado, livre: cap - usado, frac: usado / cap };
  }
  const gb = (b) => gbTxt(b / 1073741824);

  /* ═════════════ lugares especiais do explorador ═════════════ */
  const esp = (X) => typeof X.un === 'string' && X.un[0] === '#';
  function rotuloLugar(X, u) { const so = X.so; return u === '#pc' ? (so === 'win' ? 'Este Computador' : so === 'unix' ? 'Outros locais' : 'Computador') : u === '#rede' ? 'Rede' : u === '#lix' ? (so === 'mac' ? 'Lixo' : 'Lixeira') : u === '#ar' ? 'Acesso rápido' : u; }
  function pastaDesk(P, PC) { const T3 = window.Terminal363J; const ps = T3 ? T3.conteudo(P, PC, '').pastas : []; return ps.find((p) => /^área de trabalho$/i.test(p)) || ps.find((p) => /^mesa$/i.test(p)) || 'Área de trabalho'; }
  function garantirPastasWin(X) {
    const { P, PC } = X, T3 = window.Terminal363J; if (!T3) return; const ps = T3.conteudo(P, PC, '').pastas.map((p) => p.toLowerCase());
    PASTAS_WIN.forEach(([p]) => { if (ps.indexOf(p.toLowerCase()) < 0 && !(p === 'Área de trabalho' && ps.indexOf('área de trabalho') >= 0)) { try { P.novaPasta ? P.novaPasta(PC, p) : P.salvarArquivo(PC, p + '/.pasta', ''); } catch (e) { /* ignora */ } } });
  }
  function hosts(X) {
    try {
      const S = window.PCSim, NM = window.NetworkManager, m = S && S.mapaAtivo && S.mapaAtivo(); if (!NM || !m) return [];
      const eu = (m.objects || []).find((o) => o.id === X.PC); const tab = NM.tabela(m);
      return tab.filter((h) => h.o.id !== X.PC && h.e && h.e.ip && !(h.o.impressora && h.o.impressora.conexao === 'usb')).map((h) => { const cl = S.classeDe(h.o.tipo); let ok = false; try { ok = eu ? NM.alcanca(m, eu, h.o) : false; } catch (e) { ok = false; } return { id: h.o.id, nome: (h.e.hostname || (S.redeDe ? S.redeDe(h.o).hostname : '') || h.o.nome || 'HOST'), ip: h.e.ip, tipo: cl === 'impressora' ? 'impressora' : cl === 'infra' ? 'infra' : 'pc', ok, rot: h.o.nome || '' }; }).filter((h) => h.ok);
    } catch (e) { return []; }
  }
  function itens(X) {
    const { P, PC, so } = X, u = X.un;
    if (u === '#pc') {
      const out = [];
      if (so === 'win') { garantirPastasWin(X); const T3 = window.Terminal363J, ps = T3 ? T3.conteudo(P, PC, '').pastas : []; PASTAS_WIN.forEach(([p, emb, rot]) => { const real = ps.find((x) => x.toLowerCase() === p.toLowerCase()) || p; out.push({ esp: 'pasta', grupo: 'pastas', nome: '#f:' + real, curto: rot || real, tipo: 'Pasta do sistema', emb, abrir: () => X.ir(PC, real) }); }); }
      else if (so === 'unix') out.push({ esp: 'pasta', grupo: 'pastas', nome: '#f:', curto: 'Pasta pessoal', tipo: 'Pasta', emb: '', abrir: () => X.ir(PC, '') });
      X.us().forEach((un) => out.push({ esp: 'unid', grupo: 'unid', nome: '#u:' + un.id, curto: so === 'unix' && un.id === PC ? 'Computador (' + gbTxt(capacidade(P, PC, un)) + ')' : X.nomeU(un), tipo: un.tipo === 'pendrive' ? (so === 'win' ? 'Unidade de USB' : 'Unidade removível') : (so === 'win' ? 'Disco Local' : 'Volume'), u: un, uso: uso(P, PC, un, so), abrir: () => X.ir(un.id, '') }));
      if (so === 'win' && !X.us().some((x) => x.tipo === 'pendrive')) { const letras = X.us().map((x) => x.letra); const l = 'DEFGHIJ'.split('').map((c) => c + ':').find((c) => letras.indexOf(c) < 0) || 'D:'; out.push({ esp: 'usbvazio', grupo: 'unid', nome: '#usb', curto: 'Unidade de USB (' + l + ')', tipo: 'Unidade de USB', abrir: () => (X.ctx.os375 ? X.ctx.os375.inserirDisco(l, ICO.usb(48), (u) => X.ir(u.id, '')) : X.ctx.aviso('Insira um disco na Unidade de USB (' + l + ').')) }); }
      if (so !== 'win') hosts(X).forEach((h) => out.push({ esp: 'host', grupo: 'rede', nome: '#h:' + h.id, curto: h.nome, tipo: h.tipo === 'impressora' ? 'Impressora' : h.tipo === 'infra' ? 'Dispositivo de rede' : 'Computador', h, abrir: () => abrirHost(X, h) }));
      return out;
    }
    if (u === '#rede') return hosts(X).map((h) => ({ esp: 'host', grupo: h.tipo === 'impressora' ? 'imp' : h.tipo === 'infra' ? 'infra' : 'pcs', nome: '#h:' + h.id, curto: h.nome, tipo: h.tipo === 'impressora' ? 'Impressora' : h.tipo === 'infra' ? 'Infraestrutura de rede' : 'Computador', h, abrir: () => abrirHost(X, h) }));
    if (u === '#lix') return Lixeira365.listar(P, PC).map((x) => ({ esp: 'lix', nome: '#l:' + x.un + ':' + x.id, curto: x.curto, pasta: x.pasta, tam: x.tam, data: new Date(x.quando), tipo: x.pasta ? 'Pasta de arquivos' : X.tipoDe({ nome: x.curto }), x, local: X.caminhoU(x.un, x.nome.split('/').slice(0, -1).join('/')), abrir: () => X.ctx.aviso((so === 'win' ? 'Para abrir este item, restaure-o primeiro (Restaurar).' : 'Itens na lixeira não podem ser abertos. Restaure-o primeiro.')) }));
    if (u === '#ar') {
      const pf = prefPC(PC), fix = fixados(X), freq = Object.entries(pf.freq || {}).filter(([k, n]) => n >= 2 && !fix.some((f) => f.k === k)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => ({ k, un: k.split('|')[0], p: k.split('|').slice(1).join('|') }));
      const out = fix.concat(freq).map((f) => ({ esp: 'pasta', grupo: 'freq', nome: '#q:' + f.k, curto: (f.p || '').split('/').pop() || X.nomeU(X.us().find((x) => x.id === f.un) || X.us()[0]), tipo: 'Pasta', emb: EMB_DE[String(f.p).toLowerCase()] || '', fix: fix.some((q) => q.k === f.k), local: X.caminhoU(f.un, f.p), abrir: () => X.ir(f.un, f.p) }));
      (pf.recentes || []).slice(0, 20).forEach((r) => { const a = P.arquivos(r.un).find((q) => q.nome === r.nome); if (a) out.push({ esp: 'rec', grupo: 'rec', nome: '#r:' + r.un + '|' + r.nome, curto: r.nome.split('/').pop(), tam: a.tam, data: new Date(r.t), tipo: X.tipoDe({ nome: r.nome }), local: X.caminhoU(r.un, r.nome.split('/').slice(0, -1).join('/')), abrir: () => X.abrirArq(r.un, r.nome) }); });
      return out;
    }
    return [];
  }
  function fixados(X) {
    const pf = prefPC(X.PC); if (pf.fixados) return pf.fixados.map((k) => ({ k, un: k.split('|')[0], p: k.split('|').slice(1).join('|') }));
    const dk = pastaDesk(X.P, X.PC); return [dk, 'Downloads', 'Documentos', 'Imagens'].map((p) => ({ k: X.PC + '|' + p, un: X.PC, p }));
  }
  function alternarFixo(X, un, p) { const l = fixados(X).map((f) => f.k), k = un + '|' + p, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else l.push(k); gravarPrefPC(X.PC, { fixados: l }); }
  function visitou(X, un, p) { if (!p || String(un)[0] === '#') return; const pf = prefPC(X.PC), f = Object.assign({}, pf.freq || {}); f[un + '|' + p] = (f[un + '|' + p] || 0) + 1; gravarPrefPC(X.PC, { freq: f }); }
  function abriuArquivo(X, un, nome) { const pf = prefPC(X.PC), l = (pf.recentes || []).filter((r) => !(r.un === un && r.nome === nome)); l.unshift({ un, nome, t: Date.now() }); gravarPrefPC(X.PC, { recentes: l.slice(0, 30) }); setM(un, nome, { acessado: Date.now() }); }
  function abrirHost(X, h) {
    const win = X.so === 'win', r = X.P.terminal ? X.P.terminal(X.PC, 'net view \\\\' + h.nome, 'win') : null, linhas = (r && r.linhas) || [];
    const comp = linhas.filter((l) => /\s(Disco|Disk)\s/i.test(l) || /^\S+\s+Disco/.test(l)).map((l) => l.trim().split(/\s+/)[0]);
    X.ctx.abrirJanela({ titulo: (win ? '\\\\' : 'smb://') + h.nome, icone: '🖧', w: 460, h: 300, multi: true, render(c) {
      c.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">' + ICO.host(40, h.tipo) + '<div><b>' + esc(h.nome) + '</b><div class="mut">' + esc(h.ip) + (h.rot ? ' · ' + esc(h.rot) : '') + '</div></div></div>'
        + (comp.length ? '<div class="mut">Pastas compartilhadas (clique para abrir):</div>' + comp.map((p) => '<div class="lin" data-share375="' + esc(p) + '" role="button" tabindex="0" title="Abrir ' + (win ? '\\\\' : 'smb://') + esc(h.nome) + (win ? '\\' : '/') + esc(p) + '" style="cursor:pointer;padding:5px 6px;border-radius:5px">' + ICO.pasta(22, 'rede') + ' ' + esc(p) + '</div>').join('')
          : '<p class="mut">' + (h.tipo === 'impressora' ? 'Impressora de rede — adicione-a pelo programa Impressoras.' : 'Nenhuma pasta compartilhada neste dispositivo.') + '</p>') + '<pre class="mut" style="white-space:pre-wrap;font-size:11px;max-height:120px;overflow:auto">' + esc(linhas.join('\n')) + '</pre>'
        + (h.tipo === 'pc' && window.RedePares375 ? '<button data-conv375 style="margin-top:6px">💬 Enviar mensagem</button>' : '');
      /* [375ª N] a pasta do vizinho abre com um clique (antes só havia a instrução de mapear); mensagem direta para o computador */
      c.querySelectorAll('[data-share375]').forEach((d) => { d.onclick = () => window.RedePares375 && RedePares375.abrirPasta(X, h.nome, d.dataset.share375); d.onkeydown = (e) => { if (e.key === 'Enter') d.onclick(); }; });
      const cv = c.querySelector('[data-conv375]'); if (cv) cv.onclick = () => X.ctx.abrirApp('conversa375', { com: h.id });
    } });
  }

  /* ── lista dos lugares especiais (seções recolhíveis) ── */
  const CSS = `
.ex3 .sec365{padding:4px 10px 10px}.ex3 .sec365 .cab{display:flex;align-items:center;gap:6px;color:#1e3287;font-size:13px;margin:6px 0 4px;cursor:pointer}.ex3 .sec365 .cab::after{content:'';flex:1;border-top:1px solid #e2e2e2;margin-left:6px}
.ex3 .sec365 .cab .sv{font-size:9px;width:10px;color:#555;display:inline-block;transition:transform .1s}.ex3 .sec365.fech .cab .sv{transform:rotate(-90deg)}.ex3 .sec365.fech .itens{display:none}
.ex3 .sec365 .itens{display:flex;flex-wrap:wrap;gap:2px}
.ex3 .sec365 .it.tile{display:flex;align-items:center;gap:8px;width:252px;padding:4px 6px;cursor:default}
.ex3 .sec365 .it.tile.pz{width:190px}.ex3 .sec365 .it .nm{font-size:12px;color:#1f1f1f}.ex3 .sec365 .it small{display:block;color:#6d6d6d;font-size:11px}
.ex3 .barra365{height:13px;width:160px;background:#e6e6e6;border:1px solid #bcbcbc;margin:2px 0}.ex3 .barra365 i{display:block;height:100%;background:#26a0da}.ex3 .barra365.cheia i{background:#da2626}
.ex3 .it.vaz365 .nm{color:#8b8b8b}.ex3 .it.vaz365 svg{opacity:.75}
.ex3 .nav .n .pin{margin-left:auto;opacity:.55;padding:0 3px;cursor:pointer}.ex3 .nav .n .pin:hover{opacity:1}
.ex3 .nav .tw.ch{font-size:11px;color:#777;transition:transform .1s}.ex3 .nav .tw.ch.ab{transform:rotate(90deg)}.ex3 .nav .tw.ch:hover{color:#0078d7}
.ex3 .nav .n.raiz365{font-weight:400}.ex3 .nav .n .i365{margin-right:2px}
.ex3.unix .sec365 .cab{color:#3d3d3d;font-weight:bold}.ex3.unix .sec365 .it.tile{width:100%;border-bottom:1px solid #e6e6e6;border-radius:0}.ex3.unix .barra365{width:120px;border-radius:3px;border:0;background:#d6d1cd}.ex3.unix .barra365 i{background:#e95420}
.ex3.mac .sec365 .cab{color:#8a8a8a;font-weight:600;font-size:11px}.ex3.mac .barra365{width:120px;border-radius:4px;border:0;height:6px;background:#d8d8d8}.ex3.mac .barra365 i{background:#0063e1}
.ex3 .lixbar365{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#f2f2f2;border-bottom:1px solid #e2e2e2}.ex3.unix .lixbar365{background:#ebebeb}.ex3.mac .lixbar365{background:#f6f6f6}
.ex3 .lixbar365 button{border:1px solid #c6c6c6;background:#fff;padding:3px 10px;border-radius:3px}.ex3.unix .lixbar365 button,.ex3.mac .lixbar365 button{border-radius:6px}
`;
  const SEC_ROT = { pastas: 'Pastas', unid: 'Dispositivos e unidades', rede: 'Locais de rede', pcs: 'Computador', imp: 'Impressoras', infra: 'Infraestrutura de rede', freq: 'Pastas frequentes', rec: 'Arquivos recentes' };
  const SEC_ROT_UNIX = { pastas: 'Neste computador', unid: 'Neste computador', rede: 'Redes' }, SEC_ROT_MAC = { pastas: 'Locais', unid: 'Locais', rede: 'Rede' };
  function icone(X, it, px) {
    px = px || 16;
    if (it.esp === 'unid') return it.u.tipo === 'pendrive' ? ICO.usb(px) : ICO.disco(px, it.u.id === X.PC);
    if (it.esp === 'usbvazio') return ICO.usb(px, true);
    if (it.esp === 'host') return ICO.host(px, it.h.tipo);
    if (it.esp === 'pasta') return ICO.pasta(px, it.emb);
    if (it.pasta) { const mm = M(X.un, it.nome); return ICO.pasta(px, mm.emb || EMB_DE[String(it.curto).toLowerCase()] || '', mm.cor); }
    return ICO.arquivo(px, extDe(it.curto || it.nome));
  }
  function lista(X, l) {
    const so = X.so, win = so === 'win', u = X.un, sel = X.sel, fech = X.secFech || (X.secFech = new Set());
    const cls = (it) => 'it' + (sel.has(it.nome) ? ' sel' : '');
    if (u === '#lix') {
      const bar = '<div class="lixbar365">' + ICO.lixeira(22, l.length > 0) + '<span style="flex:1">' + (l.length ? l.length + ' ite' + (l.length === 1 ? 'm' : 'ns') + ' · ' + tamTxt(l.reduce((t, x) => t + (x.tam || 0), 0)) : (win ? 'A Lixeira está vazia.' : so === 'mac' ? 'O Lixo está vazio.' : 'A lixeira está vazia')) + '</span><button data-ac="lix:restsel" title="Restaurar os itens selecionados ao local original">Restaurar</button><button data-ac="lix:esvaziar" title="Excluir para sempre tudo o que está na lixeira">' + (so === 'mac' ? 'Esvaziar' : win ? 'Esvaziar Lixeira' : 'Esvaziar') + '</button></div>';
      if (!l.length) return bar + '<div class="vazio">' + ICO.lixeira(64, false) + '<br>' + (win ? 'Esta pasta está vazia.' : so === 'mac' ? 'O Lixo está vazio' : 'A lixeira está vazia') + '</div>';
      return bar + '<table><thead><tr><th style="width:220px">Nome</th><th style="width:220px">Local original</th><th style="width:130px">Data de exclusão</th><th style="width:80px">Tamanho</th><th style="width:130px">Tipo de item</th></tr></thead><tbody>' + l.map((it, i) => '<tr class="' + cls(it) + '" data-i="' + i + '" title="' + esc(it.curto + '\nLocal original: ' + it.local) + '"><td>' + icone(X, it, 16) + ' ' + esc(it.curto) + '</td><td class="m">' + esc(it.local) + '</td><td class="m">' + fmtData(it.data) + '</td><td class="m">' + (it.pasta ? '' : tamTxt(it.tam)) + '</td><td class="m">' + esc(it.tipo) + '</td></tr>').join('') + '</tbody></table>';
    }
    if (!l.length) return '<div class="vazio">' + (u === '#rede' ? (win ? 'Nenhum computador ou dispositivo foi encontrado na rede. Verifique o cabo de rede e o switch.' : 'Nenhum dispositivo encontrado na rede.') : u === '#ar' ? 'Depois que você abrir alguns arquivos, mostraremos os mais recentes aqui.' : 'Vazio') + '</div>';
    const grupos = []; l.forEach((it, i) => { let g = grupos.find((x) => x.k === it.grupo); if (!g) grupos.push(g = { k: it.grupo, l: [] }); g.l.push([it, i]); });
    const rotG = (k) => (so === 'unix' ? SEC_ROT_UNIX[k] : so === 'mac' ? SEC_ROT_MAC[k] : null) || SEC_ROT[k] || k;
    /* Raiz/Pomar juntam pastas e unidades numa seção só */
    const gs = so === 'win' ? grupos : grupos.reduce((a, g) => { const k = rotG(g.k), x = a.find((y) => y.rot === k); if (x) x.l = x.l.concat(g.l); else a.push({ k: g.k, rot: k, l: g.l.slice() }); return a; }, []);
    return gs.map((g) => '<div class="sec365' + (fech.has(g.k) ? ' fech' : '') + '"><div class="cab" data-sec="' + g.k + '"><span class="sv">▾</span>' + esc(g.rot || rotG(g.k)) + (win ? ' (' + g.l.length + ')' : '') + '</div><div class="itens">' + g.l.map(([it, i]) => {
      if (it.esp === 'unid') { const us = it.uso; return '<div class="' + cls(it) + ' tile" data-i="' + i + '" title="' + esc(it.curto + '\nEspaço livre: ' + gb(us.livre) + '\nTamanho total: ' + gb(us.total)) + '">' + icone(X, it, 40) + '<div><div class="nm">' + esc(it.curto) + '</div><div class="barra365' + (us.frac > 0.9 ? ' cheia' : '') + '"><i style="width:' + Math.max(1, Math.round(us.frac * 100)) + '%"></i></div><small>' + (so === 'win' ? gb(us.livre) + ' livres de ' + gb(us.total) : so === 'unix' ? gb(us.usado) + ' / ' + gb(us.total) + ' disponível' : gb(us.livre) + ' disponíveis de ' + gb(us.total)) + '</small></div></div>'; }
      if (it.esp === 'usbvazio') return '<div class="' + cls(it) + ' tile vaz365" data-i="' + i + '" title="Nenhum dispositivo de armazenamento USB conectado. Espete um pendrive no PC para usar esta unidade.">' + icone(X, it, 40) + '<div><div class="nm">' + esc(it.curto) + '</div></div></div>';
      if (it.esp === 'rec') return '<div class="' + cls(it) + ' tile" data-i="' + i + '" style="width:100%" title="' + esc(it.local) + '">' + icone(X, it, 20) + '<div style="flex:1;display:flex;gap:12px"><span class="nm" style="min-width:220px">' + esc(it.curto) + '</span><small>' + esc(it.local) + '</small></div></div>';
      return '<div class="' + cls(it) + ' tile' + (it.esp === 'pasta' && so === 'win' ? ' pz' : '') + '" data-i="' + i + '" title="' + esc(it.curto + (it.local ? '\n' + it.local : '') + (it.h ? '\n' + it.h.ip : '')) + '">' + icone(X, it, 40) + '<div><div class="nm">' + esc(it.curto) + '</div>' + (it.h ? '<small>' + esc(it.h.ip) + '</small>' : it.esp === 'pasta' && it.local ? '<small>' + esc(it.local) + (it.fix ? ' 📌' : '') + '</small>' : so === 'win' && it.esp === 'pasta' ? '<small>' + esc(X.caminhoU(X.PC, it.nome.slice(3))) + '</small>' : '') + '</div></div>';
    }).join('') + '</div></div>').join('');
  }
  function ligarLista(X) { X.R.querySelectorAll('.sec365 .cab').forEach((cb) => { cb.onclick = () => { const k = cb.dataset.sec, f = X.secFech || (X.secFech = new Set()); if (f.has(k)) f.delete(k); else f.add(k); cb.parentElement.classList.toggle('fech'); }; }); }

  /* ── painel de navegação ── */
  function navWin(X) {
    const { P, PC } = X, L = [], T3 = window.Terminal363J, ex = X.expand;
    const ch = (k, tem) => '<span class="tw ch' + (ex.has(k) ? ' ab' : '') + '" data-tw="' + esc(k) + '" title="' + (ex.has(k) ? 'Recolher' : 'Expandir') + '">' + (tem ? '›' : '') + '</span>';
    const n = (u, p, nivel, ico, rot, extra, kExp, tem) => '<div class="n' + (X.un === u && X.pasta === p ? ' sel' : '') + '" data-u="' + esc(u) + '" data-p="' + esc(p) + '" style="padding-left:' + (4 + nivel * 14) + 'px" title="' + esc(rot) + '">' + (kExp ? ch(kExp, tem) : '<span class="tw"></span>') + ico + ' ' + esc(rot) + (extra || '') + '</div>';
    const arvore = (u, dir, nivel) => { const cont = T3 ? T3.conteudo(P, u.id, dir) : { pastas: [] }; cont.pastas.filter((p) => !/^\./.test(p)).forEach((p) => { const cam = (dir ? dir + '/' : '') + p, k = u.id + '|' + cam, tem = T3 && T3.conteudo(P, u.id, cam).pastas.some((q) => !/^\./.test(q)); L.push(n(u.id, cam, nivel, ICO.pasta(16, EMB_DE[p.toLowerCase()]), p, '', k, tem || !ex.has(k))); if (ex.has(k)) arvore(u, cam, nivel + 1); }); };
    /* Acesso rápido */
    L.push('<div class="n raiz365' + (X.un === '#ar' ? ' sel' : '') + '" data-u="#ar" data-p="" title="Acesso rápido: pastas fixadas e frequentes, arquivos recentes">' + ch('#ar', true) + ICO.rapido(16) + ' Acesso rápido</div>');
    if (ex.has('#ar')) {
      const fix = fixados(X), pf = prefPC(PC), freq = Object.entries(pf.freq || {}).filter(([k, c]) => c >= 3 && !fix.some((f) => f.k === k)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => ({ k, un: k.split('|')[0], p: k.split('|').slice(1).join('|') }));
      fix.concat(freq).forEach((f) => { const fixo = fix.some((q) => q.k === f.k), rot = (f.p || '').split('/').pop() || f.un; L.push(n(f.un, f.p, 1, ICO.pasta(16, EMB_DE[rot.toLowerCase()]), /^área de trabalho$/i.test(rot) ? 'Área de Trabalho' : rot, fixo ? '<span class="pin" data-pin="' + esc(f.k) + '" title="Desafixar do Acesso rápido">📌</span>' : '', null)); });
    }
    /* Este Computador */
    L.push('<div class="n raiz365' + (X.un === '#pc' ? ' sel' : '') + '" data-u="#pc" data-p="" title="Este Computador: pastas do usuário, discos e unidades">' + ch('#pc', true) + ICO.pc(16) + ' Este Computador</div>');
    if (ex.has('#pc')) {
      const ps = T3 ? T3.conteudo(P, PC, '').pastas : [];
      PASTAS_WIN.forEach(([p, emb, rot]) => { const real = ps.find((x) => x.toLowerCase() === p.toLowerCase()); if (!real) return; const k = PC + '|' + real, tem = T3 && T3.conteudo(P, PC, real).pastas.some((q) => !/^\./.test(q)); L.push(n(PC, real, 1, ICO.pasta(16, emb), rot || real, '', k, tem || !ex.has(k))); if (ex.has(k)) arvore({ id: PC }, real, 2); });
      X.us().forEach((u) => { const k = 'u:' + u.id; L.push(n(u.id, '', 1, u.tipo === 'pendrive' ? ICO.usb(16) : ICO.disco(16, u.id === PC), X.nomeU(u), '', k, true)); if (ex.has(k)) arvore(u, '', 2); });
    }
    /* Rede */
    L.push('<div class="n raiz365' + (X.un === '#rede' ? ' sel' : '') + '" data-u="#rede" data-p="" title="Rede: computadores e dispositivos alcançáveis por este PC">' + ch('#rede', true) + ICO.rede(16) + ' Rede</div>');
    if (ex.has('#rede')) hosts(X).forEach((h) => L.push('<div class="n" data-host="' + esc(h.id) + '" style="padding-left:32px" title="' + esc(h.nome + ' — ' + h.ip) + '"><span class="tw"></span>' + ICO.host(16, h.tipo) + ' ' + esc(h.nome) + '</div>'));
    L.push('<div class="n raiz365' + (X.un === '#lix' ? ' sel' : '') + '" data-u="#lix" data-p="" title="Lixeira" style="margin-top:6px"><span class="tw"></span>' + ICO.lixeira(16, Lixeira365.listar(P, PC).length > 0) + ' Lixeira</div>');
    return L.join('');
  }
  function navExtra(X) {   /* Raiz e Pomar: Lixeira / Lixo, Outros locais / Computador, Rede */
    const so = X.so, n = (u, ico, rot) => '<div class="n' + (X.un === u ? ' sel' : '') + '" data-u="' + u + '" data-p=""><span class="tw"></span>' + ico + ' ' + esc(rot) + '</div>';
    const cheia = Lixeira365.listar(X.P, X.PC).length > 0;
    if (so === 'unix') return n('#lix', ICO.lixeira(16, cheia), 'Lixeira') + n('#pc', ICO.pc(16), 'Outros locais');
    return n('#pc', ICO.pc(16), 'Computador') + n('#rede', ICO.rede(16), 'Rede') + n('#lix', ICO.lixeira(16, cheia), 'Lixo');
  }
  function ligarNav(X) {
    X.R.querySelectorAll('.nav [data-pin]').forEach((p) => { p.onclick = (e) => { e.stopPropagation(); const k = p.dataset.pin; alternarFixo(X, k.split('|')[0], k.split('|').slice(1).join('|')); X.desenhar(); }; });
    X.R.querySelectorAll('.nav [data-host]').forEach((n) => { n.onclick = () => { const h = hosts(X).find((x) => x.id === n.dataset.host); if (h) abrirHost(X, h); }; });
    X.R.querySelectorAll('.nav .n[data-u]').forEach((n) => { n.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); const u = n.dataset.u, p = n.dataset.p; if (u[0] === '#') { X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => X.ir(u, '') }, { t: 'Abrir em nova janela', ic: '🗔', fn: () => X.ctx.abrirApp('computador', { unidade: u, pasta: '' }) }].concat(u === '#lix' ? ['-', { t: 'Esvaziar Lixeira', ic: '🗑️', fn: () => acao(X, 'lix:esvaziar') }] : [])); return; } const fixo = fixados(X).some((f) => f.k === u + '|' + p); X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => X.ir(u, p) }, { t: 'Abrir em nova janela', ic: '🗔', fn: () => X.ctx.abrirApp('computador', { unidade: u, pasta: p }) }, '-'].concat(p ? [{ t: fixo ? 'Desafixar do Acesso rápido' : 'Fixar no Acesso rápido', ic: '📌', fn: () => { alternarFixo(X, u, p); X.desenhar(); } }, '-'] : []).concat([{ t: 'Propriedades', ic: '🔧', fn: () => propriedades(X, p ? [{ pasta: true, nome: p, curto: p.split('/').pop(), un: u }] : [], u) }])); }; });
  }

  /* ── faixa de opções (Vitral) dos lugares especiais ── */
  function abasWin(X) {
    if (X.un === '#pc') return { abas: [['computador', 'Computador', 'Propriedades, abrir, renomear, mapear unidade de rede, configurações'], ['exibir', 'Exibir']], botoes: { computador: [['props', '🔧', 'Propriedades', 'Propriedades (Alt+Enter)'], ['abrir', '📂', 'Abrir', 'Abrir (Enter)'], ['pc:renomear', '✏️', 'Renomear', 'Renomear a unidade selecionada (F2)'], 'sep', ['pc:midia', '📺', 'Acessar mídia', 'Procurar servidores de mídia na rede'], ['pc:mapear', '🖧', 'Mapear unidade de rede', 'Mapear uma pasta compartilhada como unidade (net use)'], ['pc:local', '➕', 'Adicionar um local de rede', 'Adicionar um atalho para um local de rede'], 'sep', ['pc:config', '⚙️', 'Abrir Configurações', 'Configurações do sistema'], ['pc:desinst', '📦', 'Desinstalar ou alterar um programa', 'Programas instalados (Loja de programas)'], ['pc:sistema', '🖥️', 'Propriedades do sistema', 'Processador, memória, discos, nome do computador'], ['pc:gerenciar', '🧰', 'Gerenciar', 'Gerenciamento do computador: discos e volumes']] } };
    if (X.un === '#lix') return { abas: [['inicio', 'Início'], ['compart', 'Compartilhar'], ['exibir', 'Exibir'], ['lixeira', 'Gerenciar', 'Ferramentas da Lixeira']], botoes: { lixeira: [['lix:esvaziar', '🗑️', 'Esvaziar Lixeira', 'Excluir para sempre todos os itens da Lixeira'], ['lix:props', '🔧', 'Propriedades da Lixeira', 'Tamanho máximo e confirmação'], 'sep', ['lix:resttudo', '↩️', 'Restaurar todos os itens', 'Devolve todos os itens ao local original'], ['lix:restsel', '↩️', 'Restaurar os itens selecionados', 'Devolve os itens selecionados ao local original']] } };
    if (X.un === '#rede') return { abas: [['rede', 'Rede'], ['exibir', 'Exibir']], botoes: { rede: [['props', '🔧', 'Propriedades', 'Propriedades'], ['abrir', '📂', 'Abrir', 'Abrir'], 'sep', ['pc:mapear', '🖧', 'Mapear unidade de rede', 'Mapear uma pasta compartilhada'], ['rede:central', '🌐', 'Central de Rede e Compartilhamento', 'Configurações de rede deste PC'], ['rede:imp', '🖨️', 'Adicionar dispositivos e impressoras', 'Programa Impressoras']] } };
    if (X.un === '#ar') return { abas: [['inicio', 'Início'], ['compart', 'Compartilhar'], ['exibir', 'Exibir']], botoes: {} };
    return null;
  }
  function acao(X, k, e) {
    const { P, PC, ctx, so } = X, s = X.selecionados(), win = so === 'win';
    switch (k) {
      case 'lix:esvaziar': { const n = Lixeira365.listar(P, PC).length; if (!n) { ctx.aviso(win ? 'A Lixeira está vazia.' : 'A lixeira está vazia.'); return true; } X.confirmar(win ? (n === 1 ? 'Tem certeza de que deseja excluir permanentemente este item?' : 'Tem certeza de que deseja excluir permanentemente estes ' + n + ' itens?') : so === 'mac' ? 'Tem certeza de que deseja apagar permanentemente os itens do Lixo? Esta ação não pode ser desfeita.' : 'Esvaziar todos os itens da lixeira? Todos os itens na lixeira serão excluídos permanentemente.', win ? 'Excluir Vários Itens' : 'Esvaziar', () => { Lixeira365.esvaziar(P, PC); X.sel.clear(); X.desenhar(); try { ctx.desenharIcones(); } catch (er) { /* ignora */ } }); return true; }
      case 'lix:resttudo': Lixeira365.listar(P, PC).forEach((x) => Lixeira365.restaurar(P, x.un, x.id)); X.sel.clear(); X.desenhar(); try { ctx.desenharIcones(); } catch (er) { /* ignora */ } return true;
      case 'lix:restsel': { const l = s.filter((x) => x.esp === 'lix'); if (!l.length) { ctx.aviso('Selecione os itens a restaurar.'); return true; } l.forEach((x) => Lixeira365.restaurar(P, x.x.un, x.x.id)); X.sel.clear(); X.desenhar(); try { ctx.desenharIcones(); } catch (er) { /* ignora */ } return true; }
      case 'lix:props': propLixeira(X); return true;
      case 'pc:renomear': { const it = s.find((x) => x.esp === 'unid'); if (!it) { ctx.aviso('Selecione uma unidade.'); return true; } X.pedir('Renomear', X.nomeU(it.u).replace(/\s*\([A-Z]:\)$/, ''), (t) => { const pf = prefPC(PC), r = Object.assign({}, pf.rotulos || {}); r[it.u.id] = t.slice(0, 32); gravarPrefPC(PC, { rotulos: r }); X.desenhar(); }); return true; }
      case 'pc:midia': ctx.aviso('Nenhum servidor de mídia foi encontrado na rede.'); return true;
      case 'pc:mapear': case 'pc:local': mapear(X, k === 'pc:local'); return true;
      case 'pc:config': case 'rede:central': ctx.abrirApp('rede'); return true;
      case 'pc:desinst': ctx.abrirApp('loja'); return true;
      case 'pc:sistema': ctx.abrirApp('sobre'); return true;
      case 'pc:gerenciar': gerenciar(X); return true;
      case 'rede:imp': ctx.abrirApp('impressoras'); return true;
      default: return false;
    }
    void e;
  }
  function mapear(X, soAtalho) {
    const { ctx, P, PC } = X, hs = hosts(X);
    ctx.abrirJanela({ titulo: soAtalho ? 'Adicionar Local de Rede' : 'Mapear unidade de rede', icone: '🖧', w: 470, h: 280, multi: true, render(c, j) {
      const livres = 'ZYXWVUTSRQPONMLKJIHG'.split('').map((l) => l + ':').filter((l) => !X.us().some((u) => u.letra === l));
      c.innerHTML = '<p style="margin:0 0 8px">' + (soAtalho ? 'Especifique o local do seu site ou da pasta na rede.' : 'Que pasta de rede você deseja mapear? Especifique a letra da unidade para a conexão e a pasta à qual você deseja se conectar:') + '</p>' + (soAtalho ? '' : '<div class="lin"><span style="width:70px">Unidade:</span><select id="l">' + livres.map((l) => '<option>' + l + '</option>').join('') + '</select></div>') + '<div class="lin"><span style="width:70px">Pasta:</span><input type="text" id="p" style="flex:1" list="hs365" placeholder="\\\\servidor\\compartilhamento"><datalist id="hs365">' + hs.map((h) => '<option value="\\\\' + esc(h.nome) + '\\">').join('') + '</datalist></div><div class="mut">Exemplo: \\\\NAS01\\arquivos</div><pre id="r" class="mut" style="white-space:pre-wrap;font-size:11px"></pre><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">Concluir</button><button class="btn" id="cc">Cancelar</button></div>';
      const fechar = () => { try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
      c.querySelector('#cc').onclick = fechar;
      c.querySelector('#ok').onclick = () => { const p = c.querySelector('#p').value.trim(); if (!/^\\\\[^\\]+\\.+/.test(p)) { c.querySelector('#r').textContent = 'O caminho deve ter a forma \\\\servidor\\compartilhamento.'; return; } if (soAtalho) { const pf = prefPC(PC); gravarPrefPC(PC, { locaisRede: (pf.locaisRede || []).concat([p]) }); fechar(); ctx.aviso('Local de rede adicionado: ' + p); return; } const r = P.terminal(PC, 'net use ' + c.querySelector('#l').value + ' ' + p, 'win'); const txt = ((r && r.linhas) || []).join('\n'); c.querySelector('#r').textContent = txt; if (/êxito|sucesso|conclu/i.test(txt)) setTimeout(() => { fechar(); X.desenhar(); }, 700); };
    } });
  }
  function gerenciar(X) {
    const { ctx, P, PC, so } = X;
    ctx.abrirJanela({ titulo: 'Gerenciamento do computador — Gerenciamento de disco', icone: '🧰', w: 720, h: 320, multi: true, render(c) {
      c.innerHTML = '<table><thead><tr><th>Volume</th><th>Layout</th><th>Tipo</th><th>Sistema de arquivos</th><th>Status</th><th>Capacidade</th><th>Espaço livre</th><th>% livre</th></tr></thead><tbody>' + X.us().map((u) => { const us = uso(P, PC, u, so); return '<tr><td>' + (u.tipo === 'pendrive' ? ICO.usb(16) : ICO.disco(16, u.id === PC)) + ' ' + esc(X.nomeU(u)) + '</td><td>Simples</td><td>Básico</td><td>' + (u.tipo === 'pendrive' ? 'FAT32' : 'NTFS') + '</td><td>Íntegro (' + (u.id === PC ? 'Inicialização, Arquivo de Paginação, Despejo de Memória, ' : '') + 'Partição Primária)</td><td>' + gb(us.total) + '</td><td>' + gb(us.livre) + '</td><td>' + Math.round((1 - us.frac) * 100) + ' %</td></tr>'; }).join('') + '</tbody></table>'
        + '<div style="margin-top:10px">' + X.us().map((u, i) => { const us = uso(P, PC, u, so); return '<div style="display:flex;border:1px solid #bbb;margin:4px 0;font-size:12px"><div style="width:110px;padding:4px;background:#eee;border-right:1px solid #bbb">' + (u.tipo === 'pendrive' ? 'Removível' : 'Disco ' + i) + '<br>Básico<br>' + gb(us.total) + '<br>Online</div><div style="flex:1;padding:4px;border-top:6px solid #2f5fb3"><b>' + esc(X.nomeU(u)) + '</b><br>' + gb(us.total) + ' ' + (u.tipo === 'pendrive' ? 'FAT32' : 'NTFS') + '<br>Íntegro (Partição Primária)</div></div>'; }).join('') + '</div>';
    } });
  }

  /* ═════════════ Propriedades ═════════════ */
  const PROG_ROT = { documentos: ['📝', 'Documento'], planilhas: ['📊', 'Planilha'], navegador: ['🌍', 'Navegador'], bloco: ['🗒️', 'Bloco de notas / Anotador'], desenho: ['✏️', 'Desenho'], pdf352: ['📕', 'PDF'] };
  const progPadrao = (nome) => (window.OSArquivos && OSArquivos.PROG ? OSArquivos.PROG(nome) : 'bloco');
  const progDe = (un, nome) => M(un, nome).prog || (meta()['#ext|' + extDe(nome)] || {}).prog || progPadrao(nome);
  function dadosItem(X, it, un) {
    const { P } = X; un = un || it.un || X.un; const T3 = window.Terminal363J;
    if (it.esp === 'unid') return { tipo: 'unid', u: it.u, un: it.u.id };
    if (it.esp === 'lix') return { tipo: 'lix', x: it.x, un: it.x.un };
    if (it.esp === 'pasta' && /^#f:/.test(it.nome)) return dadosItem(X, { pasta: true, nome: it.nome.slice(3), curto: it.curto }, X.PC);
    if (it.esp === 'host') return { tipo: 'host', h: it.h };
    const nome = it.nome, todos = it.pasta ? P.arquivos(un).filter((a) => a.nome.indexOf(nome + '/') === 0) : [], a = it.pasta ? null : P.arquivos(un).find((q) => q.nome === nome);
    const md = T3 ? T3.dataDe(un, nome) : new Date(), mm = M(un, nome);
    return { tipo: it.pasta ? 'pasta' : 'arq', un, nome, curto: nome.split('/').pop(), a, texto: a ? String(a.texto || '') : '', tam: it.pasta ? todos.reduce((t, q) => t + (q.tam || 0), 0) : (a ? a.tam : 0), nArq: todos.filter((q) => !/(^|\/)\.pasta$/.test(q.nome)).length, nPastas: it.pasta && T3 ? (function conta(d) { const c = T3.conteudo(P, un, d); return c.pastas.length + c.pastas.reduce((t, p) => t + conta(d + '/' + p), 0); })(nome) : 0, mod: md, criado: new Date(mm.criado || md.getTime()), acessado: new Date(mm.acessado || md.getTime()), mm };
  }
  function hostname(X) { try { return (X.P.configRede(X.PC) || {}).hostname || 'PC'; } catch (e) { return 'PC'; } }
  function propriedades(X, itensSel, unForcado) {
    const so = X.so, s = itensSel || X.selecionados();
    let alvo = s[0];
    if (!alvo) { if (X.un === '#pc' || X.un === '#rede' || X.un === '#ar') { X.ctx.abrirApp('sobre'); return; } if (X.un === '#lix') { propLixeira(X); return; } alvo = X.pasta ? { pasta: true, nome: X.pasta, curto: X.pasta.split('/').pop() } : { esp: 'unid', u: X.us().find((u) => u.id === X.un) || X.us()[0], nome: '#u:' + X.un }; }
    if (s.length > 1) { const tot = s.reduce((t, it) => t + (dadosItem(X, it, unForcado).tam || 0), 0); X.ctx.abrirJanela({ titulo: 'Propriedades', icone: '🔧', w: 360, h: 220, multi: true, render(c) { c.innerHTML = '<div style="display:flex;gap:10px;align-items:center">' + ICO.arquivo(32, '') + '<b>' + s.length + ' itens</b></div><hr><dl style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px"><dt>Tipo:</dt><dd style="margin:0">Vários tipos</dd><dt>Local:</dt><dd style="margin:0">' + esc(X.caminhoU(X.un, X.pasta)) + '</dd><dt>Tamanho:</dt><dd style="margin:0">' + tamTxt(tot) + ' (' + milhar(tot) + ' bytes)</dd></dl>'; } }); return; }
    const d = dadosItem(X, alvo, unForcado);
    if (d.tipo === 'host') { abrirHost(X, d.h); return; }
    if (so === 'win') return propWin(X, alvo, d);
    if (so === 'unix') return propUnix(X, alvo, d);
    return propMac(X, alvo, d);
  }
  const CSSP = '<style>.pw365{display:flex;flex-direction:column;height:100%;font:12px "Segoe UI",system-ui,sans-serif;color:#1f1f1f;background:#f0f0f0;margin:-10px;padding:8px}.pw365 .tabs{display:flex;gap:0;margin-bottom:-1px;position:relative;z-index:1;flex-wrap:wrap}.pw365 .tabs button{border:1px solid #d9d9d9;border-bottom:0;background:#f0f0f0;padding:3px 9px;font:inherit;cursor:pointer;margin-right:-1px}.pw365 .tabs button.on{background:#fff;padding-bottom:5px;margin-top:-2px}.pw365 .pg{flex:1;background:#fff;border:1px solid #d9d9d9;padding:10px 12px;overflow:auto}.pw365 .pg[hidden]{display:none}.pw365 .gr{display:grid;grid-template-columns:128px 1fr;gap:7px 6px;align-items:center}.pw365 .gr .v{word-break:break-all}.pw365 hr{border:0;border-top:1px solid #d9d9d9;margin:9px 0}.pw365 .rod{display:flex;justify-content:flex-end;gap:6px;padding-top:8px}.pw365 .rod button,.pw365 .b365{min-width:74px;padding:3px 10px;border:1px solid #adadad;background:#e1e1e1;font:inherit;cursor:pointer}.pw365 .rod button:hover,.pw365 .b365:hover{background:#e5f1fb;border-color:#0078d7}.pw365 .rod button:disabled{color:#a0a0a0;background:#ececec;border-color:#cfcfcf;cursor:default}.pw365 .rod .p{border-color:#0078d7}.pw365 input[type=text]{border:1px solid #7a7a7a;padding:2px 4px;font:inherit;border-radius:0}.pw365 .lst{border:1px solid #828790;height:84px;overflow:auto;margin:3px 0 6px}.pw365 .lst div{padding:2px 4px;cursor:default}.pw365 .lst div.sel{background:#cce8ff}.pw365 table.pm{width:100%;border-collapse:collapse;border:1px solid #828790}.pw365 table.pm td,.pw365 table.pm th{border:0;padding:2px 6px;font-weight:400}.pw365 table.pm th{text-align:center;width:64px}.pw365 table.pm td.c{text-align:center}.pw365 table.det{width:100%;border-collapse:collapse}.pw365 table.det th{text-align:left;font-weight:400;color:#4c607a;border-bottom:1px solid #e5e5e5;padding:2px 4px;position:sticky;top:0;background:#fff}.pw365 table.det td{padding:2px 4px;border:0}.pw365 table.det tr.g td{color:#1e3287;padding-top:7px}.pw365 table.det td.v{cursor:text}.pw365 table.det td.v:hover{background:#e5f3ff}.pw365 .estr{color:#c5c5c5;cursor:pointer;letter-spacing:1px}.pw365 .estr b{color:#f2b51d;font-weight:400}.pw365 a{color:#0066cc;cursor:pointer;text-decoration:underline}.pw365 .pizza{display:flex;align-items:center;gap:18px;justify-content:center;margin:6px 0}.pw365 .cx{display:inline-block;width:12px;height:12px;border:1px solid #888;vertical-align:middle;margin-right:5px}</style>';
  const cb = (id, on, rot, dis) => '<label style="display:inline-flex;align-items:center;gap:4px;margin-right:14px"><input type="checkbox" data-f="' + id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + rot + '</label>';
  function janelaProp(X, titulo, abas, aplicar, w, h) {
    return X.ctx.abrirJanela({ titulo, icone: '🔧', w: w || 380, h: h || 500, multi: true, render(c, j) {
      c.innerHTML = CSSP + '<div class="pw365"><div class="tabs">' + abas.map((a, i) => '<button data-t="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(a[0]) + '</button>').join('') + '</div>' + abas.map((a, i) => '<div class="pg" data-pg="' + i + '"' + (i ? ' hidden' : '') + '>' + a[1] + '</div>').join('') + '<div class="rod"><button class="p" data-r="ok">OK</button><button data-r="cc">Cancelar</button><button data-r="ap" disabled>Aplicar</button></div></div>';
      const R = c.querySelector('.pw365'), ap = R.querySelector('[data-r=ap]'), fechar = () => { try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
      R.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { R.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); R.querySelectorAll('[data-pg]').forEach((p) => { p.hidden = p.dataset.pg !== b.dataset.t; }); }; });
      const mudou = () => { ap.disabled = false; }; R.addEventListener('input', mudou); R.addEventListener('change', mudou); R._mudou = mudou;
      R.querySelector('[data-r=cc]').onclick = fechar; ap.onclick = () => { if (aplicar(R) !== false) ap.disabled = true; }; R.querySelector('[data-r=ok]').onclick = () => { if (ap.disabled || aplicar(R) !== false) fechar(); };
      abas.forEach((a) => { if (a[2]) try { a[2](R, c); } catch (e) { console.warn('[Explorador365] aba', e); } });
    } });
  }
  function abasSeguranca(X, d) {
    const hn = hostname(X), obj = X.caminhoU(d.un, d.nome), base = { 'Usuários Autenticados': ['mod', 'le', 'l', 'g'], SISTEMA: ['ct', 'mod', 'le', 'l', 'g'], Administradores: ['ct', 'mod', 'le', 'l', 'g'], usuario: ['ct', 'mod', 'le', 'l', 'g'], Usuários: ['le', 'l'] }, per = Object.assign({}, base, d.mm.perms || {});
    const nomes = Object.keys(base), rotN = (n) => (n === 'usuario' ? 'usuario (' + hn + '\\usuario)' : n === 'Administradores' ? 'Administradores (' + hn + '\\Administradores)' : n === 'Usuários' ? 'Usuários (' + hn + '\\Usuários)' : n), P6 = [['ct', 'Controle total'], ['mod', 'Modificar'], ['le', 'Ler e executar'], ['l', 'Leitura'], ['g', 'Gravar'], ['esp', 'Permissões especiais']];
    const html = '<div>Nome do objeto:&nbsp; <span class="v">' + esc(obj) + '</span></div><div style="margin-top:8px">Nomes de grupo ou de usuário:</div><div class="lst" data-us>' + nomes.map((n, i) => '<div data-n="' + esc(n) + '" class="' + (i === 1 ? 'sel' : '') + '">' + (n === 'usuario' ? '👤' : '👥') + ' ' + esc(rotN(n)) + '</div>').join('') + '</div><div style="display:flex;align-items:center"><span style="flex:1">Para alterar permissões, clique em Editar.</span><button class="b365" data-ed>Editar...</button></div><table class="pm" style="margin-top:8px"><thead><tr><th style="text-align:left;width:auto" data-pt>Permissões para SISTEMA</th><th>Permitir</th><th>Negar</th></tr></thead><tbody data-pm></tbody></table><div style="display:flex;align-items:center;margin-top:8px"><span style="flex:1">Para permissões especiais ou configurações avançadas, clique em Avançadas.</span><button class="b365" data-av>Avançadas</button></div>';
    const ligar = (R) => {
      let atual = 'SISTEMA', edit = false; const pm = R.querySelector('[data-pm]');
      const desenhar = () => { R.querySelector('[data-pt]').textContent = 'Permissões para ' + (atual === 'usuario' ? 'usuario' : atual); const l = per[atual] || [], neg = (d.mm.negar || {})[atual] || []; pm.innerHTML = P6.map(([k, r]) => '<tr><td>' + r + '</td><td class="c">' + (edit && k !== 'esp' ? '<input type="checkbox" data-pp="' + k + '"' + (l.indexOf(k) >= 0 ? ' checked' : '') + '>' : (l.indexOf(k) >= 0 ? '✓' : '')) + '</td><td class="c">' + (edit && k !== 'esp' ? '<input type="checkbox" data-pn="' + k + '"' + (neg.indexOf(k) >= 0 ? ' checked' : '') + '>' : (neg.indexOf(k) >= 0 ? '✓' : '')) + '</td></tr>').join(''); };
      R.querySelectorAll('[data-us] [data-n]').forEach((el) => { el.onclick = () => { R.querySelectorAll('[data-us] [data-n]').forEach((q) => q.classList.toggle('sel', q === el)); atual = el.dataset.n; desenhar(); }; });
      R.querySelector('[data-ed]').onclick = () => { edit = !edit; R.querySelector('[data-ed]').textContent = edit ? 'Concluir edição' : 'Editar...'; desenhar(); };
      pm.addEventListener('change', (e) => { const t = e.target, k = t.dataset.pp || t.dataset.pn; if (!k) return; if (t.dataset.pp) { const l = (per[atual] || []).filter((x) => x !== k); if (t.checked) l.push(k); per[atual] = l; } else { const ng = Object.assign({}, d.mm.negar || {}), l = (ng[atual] || []).filter((x) => x !== k); if (t.checked) l.push(k); ng[atual] = l; d.mm.negar = ng; } R._perms = { perms: Object.assign({}, per), negar: d.mm.negar }; });
      R.querySelector('[data-av]').onclick = () => X.ctx.abrirJanela({ titulo: 'Configurações de Segurança Avançadas para ' + (d.curto || obj), icone: '🛡️', w: 520, h: 280, multi: true, render(cc) { cc.innerHTML = '<div>Nome: ' + esc(obj) + '</div><div>Proprietário: usuario (' + esc(hn) + '\\usuario)</div><table style="margin-top:8px"><thead><tr><th>Tipo</th><th>Entidade</th><th>Acesso</th><th>Herdada de</th></tr></thead><tbody>' + nomes.map((n) => '<tr><td>' + (((d.mm.negar || {})[n] || []).length ? 'Negar' : 'Permitir') + '</td><td>' + esc(rotN(n)) + '</td><td>' + ((per[n] || []).indexOf('ct') >= 0 ? 'Controle total' : (per[n] || []).indexOf('mod') >= 0 ? 'Modificar' : 'Ler e executar') + '</td><td>' + esc(X.caminhoU(d.un, '')) + '</td></tr>').join('') + '</tbody></table>'; } });
      desenhar();
    };
    return ['Segurança', html, ligar];
  }
  function abaVersoes(X, d) {
    const vs = d.tipo === 'arq' ? versoes(X.P, d.un, d.nome) : [];
    const html = '<div style="display:flex;gap:10px;align-items:flex-start">' + svg(32, '<circle cx="16" cy="16" r="13" fill="#e8f3ff" stroke="#2f7fd3" stroke-width="2"/><path d="M16 8v8l5 3" stroke="#2f7fd3" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M4 6v6h6" stroke="#2f7fd3" stroke-width="2" fill="none"/>') + '<div>As versões anteriores vêm do Histórico de Arquivos ou de pontos de restauração. (No Vitral OS: as 3 últimas versões de cada arquivo de até 20 KB, guardadas ao salvar por cima.)</div></div><div style="margin-top:10px">Versões ' + (d.tipo === 'pasta' ? 'de pasta' : 'de arquivo') + ':</div><table class="det" style="border:1px solid #828790;margin-top:3px"><thead><tr><th>Nome</th><th>Data de modificação</th></tr></thead><tbody data-vs>' + (vs.length ? '<tr class="g"><td colspan="2">' + (Date.now() - vs[0].quando < 7 * 864e5 ? 'Esta semana' : 'Anteriores') + ' (' + vs.length + ')</td></tr>' + vs.map((v, i) => '<tr data-v="' + i + '" style="cursor:default"><td>' + ICO.arquivo(14, extDe(d.curto)) + ' ' + esc(d.curto) + '</td><td>' + fmtData(new Date(v.quando)) + '</td></tr>').join('') : '<tr><td colspan="2" style="color:#6d6d6d;padding:14px 6px">Não há versões anteriores disponíveis.</td></tr>') + '</tbody></table><div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px"><button class="b365" data-va disabled>Abrir</button><button class="b365" data-vr disabled>Restaurar</button></div>';
    const ligar = (R) => {
      let at = -1; R.querySelectorAll('[data-vs] [data-v]').forEach((tr) => { tr.onclick = () => { at = +tr.dataset.v; R.querySelectorAll('[data-vs] [data-v]').forEach((q) => { q.style.background = q === tr ? '#cce8ff' : ''; }); R.querySelector('[data-va]').disabled = R.querySelector('[data-vr]').disabled = false; }; tr.ondblclick = () => R.querySelector('[data-va]').click(); });
      R.querySelector('[data-va]').onclick = () => { const v = vs[at]; if (v && window.OSArquivos) X.ctx.abrirJanela(X.ctx.APPS[progDe(d.un, d.nome)] || X.ctx.APPS.bloco, { unidade: d.un, nome: d.curto.replace(/(\.[^.]+)?$/, ' (' + fmtData(new Date(v.quando)).replace(/[/:]/g, '-') + ')$1'), texto: v.texto }); };
      R.querySelector('[data-vr]').onclick = () => { const v = vs[at]; if (!v) return; X.confirmar('Tem certeza de que deseja restaurar a versão anterior de "' + d.curto + '" (' + fmtData(new Date(v.quando)) + ')? O arquivo atual será substituído (e vira uma versão anterior).', 'Versões Anteriores', () => { const r = X.P.salvarArquivo(d.un, d.nome, v.texto); X.ctx.aviso(r && r.ok ? 'A versão foi restaurada.' : (r && r.motivo) || 'Não foi possível restaurar.'); X.desenhar(); }); };
    };
    return ['Versões Anteriores', html, ligar];
  }
  function detalhesLista(X, d) {
    const e = extDe(d.curto), img = /^(png|jpe?g|gif|bmp|webp)$/.test(e), txt = d.texto, mm = d.mm, hn = hostname(X);
    let conteudo = null;
    if (/^(txt|doc|docx|rtf|html?|md|csv)$/.test(e)) { let t = txt; if (/^doc/.test(e) && /^\s*\{/.test(t)) { try { t = JSON.stringify(JSON.parse(t)).replace(/"[a-zA-Z]+":/g, ' ').replace(/[{}[\]",]/g, ' '); } catch (er) { /* ignora */ } } if (/^html?$/.test(e)) t = t.replace(/<[^>]+>/g, ' '); const pal = (t.match(/[A-Za-zÀ-ÿ0-9]+/g) || []).length; conteudo = [['Contagem de palavras', milhar(pal)], ['Contagem de caracteres', milhar(t.replace(/\s/g, '').length)], ['Linhas', milhar(t.split('\n').length)], ['Páginas', String(Math.max(1, Math.ceil(pal / 500)))]]; }
    if (/^planilha$/.test(e)) { let n = 0; try { n = Object.keys((JSON.parse(txt) || {}).celulas || {}).length; } catch (er) { n = 0; } conteudo = [['Células preenchidas', milhar(n)]]; }
    const D = [['Descrição'], ['Título', mm.titulo || '', 'titulo'], ['Assunto', mm.assunto || '', 'assunto'], ['Classificação', '#estr'], ['Marcas', mm.marcas || '', 'marcas'], ['Comentários', mm.coment || '', 'coment'], ['Origem'], ['Autores', mm.autores || '', 'autores'], [img ? 'Data de captura' : 'Data de criação do conteúdo', fmtData(d.criado)], ['Programa', (PROG_ROT[progDe(d.un, d.nome)] || ['', ''])[1]], ['Direitos autorais', mm.direitos || '', 'direitos']];
    if (img) D.push(['Imagem'], ['ID da imagem', ''], ['Dimensões', '#dim'], ['Largura', '#larg'], ['Altura', '#alt'], ['Resolução horizontal', '96 dpi'], ['Resolução vertical', '96 dpi'], ['Intensidade de bits', '32'], ['Compactação', ''], ['Unidade de resolução', '2'], ['Representação de cores', 'sRGB']);
    if (conteudo) D.push(['Conteúdo']); if (conteudo) conteudo.forEach((x) => D.push(x));
    D.push(['Arquivo'], ['Nome', d.curto], ['Tipo de item', X.tipoDe({ nome: d.curto }) + (e ? ' (.' + e + ')' : '')], ['Caminho da pasta', X.caminhoU(d.un, d.nome.split('/').slice(0, -1).join('/'))], ['Data de criação', fmtData(d.criado)], ['Data de modificação', fmtData(d.mod)], ['Tamanho', tamTxt(d.tam)], ['Atributos', (mm.arq !== false ? 'A' : '') + (mm.ro ? 'R' : '') + (mm.oc ? 'H' : '')], ['Disponibilidade', ''], ['Status offline', ''], ['Compartilhado com', ''], ['Proprietário', hn + '\\usuario'], ['Computador', hn + ' (este computador)']);
    return D;
  }
  function abaDetalhes(X, d) {
    const D = detalhesLista(X, d);
    const html = '<div style="height:calc(100% - 26px);overflow:auto"><table class="det"><thead><tr><th style="width:42%">Propriedade</th><th>Valor</th></tr></thead><tbody>' + D.map((x) => (x.length === 1 ? '<tr class="g"><td colspan="2">' + esc(x[0]) + '</td></tr>' : '<tr><td>' + esc(x[0]) + '</td><td' + (x[2] ? ' class="v" data-e="' + x[2] + '" title="Clique para editar"' : '') + '>' + (x[1] === '#estr' ? '<span class="estr" data-estr>' + [1, 2, 3, 4, 5].map((i) => (i <= (d.mm.nota || 0) ? '<b data-n="' + i + '">★</b>' : '<span data-n="' + i + '">★</span>')).join('') + '</span>' : /^#(dim|larg|alt)$/.test(x[1]) ? '<span data-' + x[1].slice(1) + '>…</span>' : esc(x[1])) + '</td></tr>')).join('') + '</tbody></table></div><div style="margin-top:6px"><a data-rm>Remover Propriedades e Informações Pessoais</a></div>';
    const ligar = (R) => {
      const pg = R.querySelector('[data-estr]') && R.querySelector('[data-estr]').closest('.pg'); if (!pg) return; R._det = Object.assign({}, R._det || {});
      pg.querySelectorAll('td.v[data-e]').forEach((td) => { td.onclick = () => { if (td.querySelector('input')) return; const k = td.dataset.e, v = R._det[k] != null ? R._det[k] : (d.mm[k] || ''); td.innerHTML = '<input type="text" style="width:100%" value="' + esc(v) + '">'; const i = td.querySelector('input'); i.focus(); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }; i.onblur = () => { R._det[k] = i.value; td.textContent = i.value; R._mudou(); }; }; });
      pg.querySelector('[data-estr]').onclick = (e) => { const n = +(e.target.dataset.n || 0); if (!n) return; R._det.nota = n === (R._det.nota != null ? R._det.nota : d.mm.nota) ? 0 : n; pg.querySelector('[data-estr]').innerHTML = [1, 2, 3, 4, 5].map((i) => (i <= R._det.nota ? '<b data-n="' + i + '">★</b>' : '<span data-n="' + i + '">★</span>')).join(''); R._mudou(); };
      pg.querySelector('[data-rm]').onclick = () => X.confirmar('Remover as propriedades pessoais (Título, Assunto, Classificação, Marcas, Comentários, Autores, Direitos autorais) de "' + d.curto + '"?', 'Remover Propriedades', () => { ['titulo', 'assunto', 'marcas', 'coment', 'autores', 'direitos'].forEach((k) => { R._det[k] = ''; }); R._det.nota = 0; pg.querySelectorAll('td.v[data-e]').forEach((td) => { td.textContent = ''; }); pg.querySelector('[data-estr]').innerHTML = [1, 2, 3, 4, 5].map((i) => '<span data-n="' + i + '">★</span>').join(''); R._mudou(); });
      const t = d.texto; if (/^data:image\//.test(t)) { const im = new Image(); im.onload = () => { const q = (s, v) => { const el = pg.querySelector('[data-' + s + ']'); if (el) el.textContent = v; }; q('dim', im.naturalWidth + ' x ' + im.naturalHeight); q('larg', im.naturalWidth + ' pixels'); q('alt', im.naturalHeight + ' pixels'); }; im.src = t; } else ['dim', 'larg', 'alt'].forEach((s) => { const el = pg.querySelector('[data-' + s + ']'); if (el) el.textContent = ''; });
    };
    return ['Detalhes', html, ligar];
  }
  function propWin(X, it, d) {
    const hn = hostname(X);
    if (d.tipo === 'unid') {
      const u = d.u, us = uso(X.P, X.PC, u, 'win'), ang = us.frac * Math.PI * 2, x = 50 + 40 * Math.sin(ang), y = 50 - 40 * Math.cos(ang), fs = u.tipo === 'pendrive' ? 'FAT32' : 'NTFS';
      const pizza = '<svg viewBox="0 0 100 70" width="120" height="84"><ellipse cx="50" cy="42" rx="42" ry="24" fill="#5b2a86"/><rect x="8" y="30" width="84" height="12" fill="#5b2a86"/><ellipse cx="50" cy="30" rx="42" ry="24" fill="#c06ad8"/><path d="M50 30L50 6A42 24 0 ' + (us.frac > 0.5 ? 1 : 0) + ' 1 ' + (50 + 42 * Math.sin(ang)).toFixed(2) + ' ' + (30 - 24 * Math.cos(ang)).toFixed(2) + 'Z" fill="#2b78d0"/></svg>';
      void x; void y;
      const geral = '<div style="display:flex;gap:10px;align-items:center">' + (u.tipo === 'pendrive' ? ICO.usb(32) : ICO.disco(32, u.id === X.PC)) + '<input type="text" data-f="rot" style="flex:1" value="' + esc(X.nomeU(u).replace(/\s*\([A-Z]:\)$/, '')) + '"></div><hr><div class="gr"><span>Tipo:</span><span>' + (u.tipo === 'pendrive' ? 'Unidade USB' : 'Disco Local') + '</span><span>Sistema de arquivos:</span><span>' + fs + '</span></div><hr><div class="gr" style="grid-template-columns:18px 110px 1fr 70px"><span class="cx" style="background:#2b78d0"></span><span>Espaço usado:</span><span style="text-align:right">' + milhar(us.usado) + ' bytes</span><span style="text-align:right">' + gb(us.usado) + '</span><span class="cx" style="background:#c06ad8"></span><span>Espaço livre:</span><span style="text-align:right">' + milhar(us.livre) + ' bytes</span><span style="text-align:right">' + gb(us.livre) + '</span></div><hr><div class="gr" style="grid-template-columns:128px 1fr 70px"><span>Capacidade:</span><span style="text-align:right">' + milhar(us.total) + ' bytes</span><span style="text-align:right">' + gb(us.total) + '</span></div><div class="pizza">' + pizza + '<div>Unidade ' + esc(u.letra) + '<br><br><button class="b365" data-limp>Limpeza de Disco</button></div></div><hr>' + cb('comp', false, 'Compactar esta unidade para economizar espaço em disco') + '<br>' + cb('idx', true, 'Permitir que os arquivos desta unidade tenham o conteúdo indexado além das propriedades de arquivo');
      const ferr = '<fieldset style="border:1px solid #d9d9d9"><legend>Verificação de erros</legend><div style="display:flex;gap:8px;align-items:center">' + svg(28, '<circle cx="14" cy="14" r="10" fill="#e8f3ff" stroke="#2f7fd3"/><path d="M9 14l3.5 3.5L19 10" stroke="#1e8e4a" stroke-width="2.4" fill="none"/>') + '<span style="flex:1">Esta opção verificará a unidade em busca de erros no sistema de arquivos.</span><button class="b365" data-chk>Verificar</button></div></fieldset><fieldset style="border:1px solid #d9d9d9;margin-top:10px"><legend>Otimizar e desfragmentar unidade</legend><div style="display:flex;gap:8px;align-items:center"><span style="flex:1">A otimização da unidade do computador pode ajudá-lo a operar com mais eficiência.</span><button class="b365" data-otm>Otimizar</button></div></fieldset><div data-fr style="margin-top:8px;color:#1e8e4a"></div>';
      const hw = '<div>Todas as unidades de disco:</div><table class="det" style="border:1px solid #828790"><thead><tr><th>Nome</th><th>Tipo</th></tr></thead><tbody>' + X.us().map((q) => '<tr><td>' + (q.tipo === 'pendrive' ? ICO.usb(14) : ICO.disco(14)) + ' ' + esc(q.disco || q.rotulo || 'Disco') + '</td><td>' + (q.tipo === 'pendrive' ? 'Unidades de disco (USB)' : 'Unidades de disco') + '</td></tr>').join('') + '</tbody></table><hr><div class="gr"><span>Fabricante:</span><span>(Unidades de disco padrão)</span><span>Local:</span><span>' + (u.tipo === 'pendrive' ? 'Porta USB' : 'Barramento ' + (/nvme/i.test(u.disco || '') ? 'PCIe (M.2)' : 'SATA')) + '</span><span>Status do dispositivo:</span><span>Este dispositivo está funcionando corretamente.</span></div>';
      const comp = '<div>' + ICO.disco(24) + ' Compartilhamento de Arquivos e Pastas em Rede</div><div style="margin:8px 0 0 30px">' + esc(X.nomeU(u)) + '<br>Não Compartilhado</div><hr><div>Compartilhamento Avançado</div><div class="mut" style="margin:4px 0">Defina permissões personalizadas, crie vários compartilhamentos e defina outras opções avançadas de compartilhamento.</div><button class="b365" data-cav>Compartilhamento Avançado...</button>';
      const vers = abaVersoes(X, { tipo: 'unid', curto: u.letra });
      janelaProp(X, 'Propriedades de ' + X.nomeU(u), [['Geral', geral, (R) => {
        R.querySelector('[data-limp]').onclick = () => limpeza(X, u);
      }], ['Ferramentas', ferr, (R) => {
        R.querySelector('[data-chk]').onclick = () => { const f = R.querySelector('[data-fr]'); f.textContent = 'Verificando ' + u.letra + '…'; setTimeout(() => { f.textContent = 'Sua unidade foi verificada com êxito. O Vitral OS verificou a unidade e não encontrou erros.'; }, 900); };
        R.querySelector('[data-otm]').onclick = () => { const f = R.querySelector('[data-fr]'); f.textContent = 'Analisando… 0% fragmentado'; setTimeout(() => { f.textContent = 'OK (0% fragmentado) — ' + (u.tipo === 'pendrive' ? 'Unidade removível' : /nvme|ssd/i.test(u.disco || '') ? 'Unidade de estado sólido: retrim executado' : 'Unidade de disco rígido: otimizada'); }, 900); };
      }], ['Hardware', hw], ['Compartilhamento', comp, (R) => { R.querySelector('[data-cav]').onclick = () => X.ctx.aviso('Compartilhamento avançado: compartilhe pastas (Propriedades da pasta › Compartilhamento).'); }], abasSeguranca(X, { un: u.id, nome: '', curto: u.letra, mm: {} }), vers], (R) => {
        const r = R.querySelector('[data-f=rot]').value.trim(); const pf = prefPC(X.PC), rr = Object.assign({}, pf.rotulos || {}); if (r && r !== X.nomeU(u).replace(/\s*\([A-Z]:\)$/, '')) { rr[u.id] = r.slice(0, 32); gravarPrefPC(X.PC, { rotulos: rr }); X.desenhar(); }
      }, 400, 540);
      return;
    }
    if (d.tipo === 'lix') {
      const x = d.x; janelaProp(X, 'Propriedades de ' + x.curto, [['Geral', '<div style="display:flex;gap:10px;align-items:center">' + (x.pasta ? ICO.pasta(32) : ICO.arquivo(32, extDe(x.curto))) + '<b>' + esc(x.curto) + '</b></div><hr><div class="gr"><span>Origem:</span><span class="v">' + esc(X.caminhoU(x.un, x.nome.split('/').slice(0, -1).join('/'))) + '</span><span>Excluído em:</span><span>' + fmtDataLonga(new Date(x.quando)) + '</span></div><hr><div class="gr"><span>Tipo:</span><span>' + esc(x.pasta ? 'Pasta de arquivos' : X.tipoDe({ nome: x.curto })) + '</span><span>Tamanho:</span><span>' + tamTxt(x.tam) + ' (' + milhar(x.tam) + ' bytes)</span><span>Tamanho em disco:</span><span>' + tamTxt(naDisco(x.tam)) + '</span></div>']], () => true, 360, 330);
      return;
    }
    const mm = d.mm, e = extDe(d.curto), pasta = d.tipo === 'pasta', prog = pasta ? null : progDe(d.un, d.nome);
    const geral = '<div style="display:flex;gap:10px;align-items:center">' + (pasta ? ICO.pasta(32, mm.emb || EMB_DE[d.curto.toLowerCase()], mm.cor) : ICO.arquivo(32, e)) + '<input type="text" data-f="nome" style="flex:1" value="' + esc(d.curto) + '"></div><hr><div class="gr">'
      + (pasta ? '<span>Tipo:</span><span>Pasta de arquivos</span>' : '<span>Tipo de arquivo:</span><span>' + esc(X.tipoDe({ nome: d.curto })) + (e ? ' (.' + esc(e) + ')' : '') + '</span><span>Abre com:</span><span style="display:flex;gap:6px;align-items:center"><span data-prog style="flex:1">' + esc((PROG_ROT[prog] || ['📄', prog]).join(' ')) + '</span><button class="b365" data-alt>Alterar...</button></span>')
      + '</div><hr><div class="gr"><span>Local:</span><span class="v">' + esc(X.caminhoU(d.un, d.nome.split('/').slice(0, -1).join('/'))) + '</span><span>Tamanho:</span><span>' + tamTxt(d.tam) + ' (' + milhar(d.tam) + ' bytes)</span><span>Tamanho em disco:</span><span>' + tamTxt(pasta ? d.nArq * 4096 : naDisco(d.tam)) + ' (' + milhar(pasta ? d.nArq * 4096 : naDisco(d.tam)) + ' bytes)</span>' + (pasta ? '<span>Contém:</span><span>' + milhar(d.nArq) + ' Arquivo' + (d.nArq === 1 ? '' : 's') + ', ' + milhar(d.nPastas) + ' Pasta' + (d.nPastas === 1 ? '' : 's') + '</span>' : '') + '</div><hr><div class="gr"><span>Criado em:</span><span>' + fmtDataLonga(d.criado) + '</span>' + (pasta ? '' : '<span>Modificado em:</span><span>' + fmtDataLonga(d.mod) + '</span><span>Acessado em:</span><span>' + fmtDataLonga(d.acessado) + '</span>') + '</div><hr><div style="display:flex;align-items:center"><span style="width:110px">Atributos:</span>' + cb('ro', mm.ro, pasta ? 'Somente leitura (Aplica-se apenas a arquivos na pasta)' : 'Somente leitura') + '</div><div style="display:flex;align-items:center;margin-left:110px">' + cb('oc', mm.oc, 'Oculto') + '<button class="b365" data-avc style="margin-left:auto">Avançados...</button></div>';
    const abas = [['Geral', geral, (R) => {
      const alt = R.querySelector('[data-alt]'); if (alt) alt.onclick = () => escolherProg(X, d, (p, sempre) => { R._prog = p; R._progSempre = sempre; R.querySelector('[data-prog]').textContent = (PROG_ROT[p] || ['📄', p]).join(' '); R._mudou(); });
      R.querySelector('[data-avc]').onclick = () => avancados(X, d, R);
    }]];
    if (pasta) {
      const comp = Object.assign({}, prefPC(X.PC).compart || {}), k = d.un + '|' + d.nome, on = !!comp[k];
      abas.push(['Compartilhamento', '<div>' + ICO.pasta(24, 'rede') + ' Compartilhamento de Arquivos e Pastas em Rede</div><div style="margin:8px 0 0 30px">' + esc(d.curto) + '<br><span data-cst>' + (on ? 'Compartilhado' : 'Não Compartilhado') + '</span></div><div style="margin:8px 0">Caminho de Rede:<br><span data-cmn>' + (on ? '\\\\' + esc(hn) + '\\' + esc(comp[k]) : 'Não Compartilhado') + '</span></div><button class="b365" data-cmp>' + (on ? 'Parar de compartilhar' : 'Compartilhar...') + '</button><hr><div>Proteção por Senha</div><div class="mut" style="margin:4px 0">Pessoas sem uma conta de usuário e senha neste computador podem acessar pastas compartilhadas com todos.</div>', (R) => { R.querySelector('[data-cmp]').onclick = () => { const c2 = Object.assign({}, prefPC(X.PC).compart || {}); if (c2[k]) delete c2[k]; else c2[k] = d.curto; gravarPrefPC(X.PC, { compart: c2 }); const ok = !!c2[k]; R.querySelector('[data-cst]').textContent = ok ? 'Compartilhado' : 'Não Compartilhado'; R.querySelector('[data-cmn]').textContent = ok ? '\\\\' + hn + '\\' + d.curto : 'Não Compartilhado'; R.querySelector('[data-cmp]').textContent = ok ? 'Parar de compartilhar' : 'Compartilhar...'; if (ok) X.ctx.aviso('A pasta "' + d.curto + '" está compartilhada: \\\\' + hn + '\\' + d.curto); }; }]);
    }
    abas.push(abasSeguranca(X, d));
    if (!pasta) abas.push(abaDetalhes(X, d));
    abas.push(abaVersoes(X, d));
    if (pasta) abas.push(['Personalizar', '<div>Que tipo de pasta você deseja?</div><div style="margin:4px 0 0 10px">Otimizar esta pasta para:<br><select data-f="emb" style="width:100%;margin-top:3px">' + [['', 'Itens gerais'], ['docs', 'Documentos'], ['img', 'Imagens'], ['mus', 'Músicas'], ['vid', 'Vídeos']].map(([k2, r]) => '<option value="' + k2 + '"' + ((mm.emb || '') === k2 ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div><hr><div>Ícones de pastas</div><div class="mut" style="margin:4px 0">Você pode alterar a cor do ícone da pasta.</div><div style="display:flex;gap:6px;flex-wrap:wrap" data-cores>' + ['', '#e74c3c', '#2ecc71', '#3498db', '#9b59b6', '#95a5a6', '#e67e22'].map((cor) => '<span data-cor="' + cor + '" style="cursor:pointer;padding:2px;border:1px solid ' + ((mm.cor || '') === cor ? '#0078d7' : 'transparent') + '">' + ICO.pasta(28, '', cor || null) + '</span>').join('') + '</div><div style="margin-top:8px"><button class="b365" data-rcor>Restaurar Padrão</button></div>', (R) => { R.querySelectorAll('[data-cor]').forEach((sp) => { sp.onclick = () => { R._cor = sp.dataset.cor; R.querySelectorAll('[data-cor]').forEach((q) => { q.style.borderColor = q === sp ? '#0078d7' : 'transparent'; }); R._mudou(); }; }); R.querySelector('[data-rcor]').onclick = () => { R._cor = ''; R.querySelector('[data-f=emb]').value = ''; R._mudou(); }; }]);
    janelaProp(X, 'Propriedades de ' + d.curto, abas, (R) => aplicarProp(X, d, R), 380, 520);
  }
  function aplicarProp(X, d, R) {
    const q = (f) => R.querySelector('[data-f="' + f + '"]'), patch = {};
    if (q('ro')) patch.ro = q('ro').checked || undefined; if (q('oc')) patch.oc = q('oc').checked || undefined;
    if (q('emb')) patch.emb = q('emb').value || undefined; if (R._cor != null) patch.cor = R._cor || undefined;
    if (R._prog) { if (R._progSempre) { meta()['#ext|' + extDe(d.curto)] = { prog: R._prog }; gravarMeta(); } else patch.prog = R._prog; }
    if (R._det) Object.keys(R._det).forEach((k) => { patch[k] = R._det[k] === '' || R._det[k] === 0 ? undefined : R._det[k]; });
    if (R._perms) Object.assign(patch, R._perms);
    if (R._avc) Object.assign(patch, R._avc);
    setM(d.un, d.nome, patch); Object.assign(d.mm, patch);
    const novo = q('nome') && q('nome').value.trim();
    if (novo && novo !== d.curto) {
      if (/[\\/:*?"<>|]/.test(novo)) { X.ctx.aviso('Um nome de arquivo não pode conter nenhum dos seguintes caracteres: \\ / : * ? " < > |'); return false; }
      const pai = d.nome.split('/').slice(0, -1).join('/'), para = (pai ? pai + '/' : '') + novo;
      if (X.P.arquivos(d.un).some((a) => a.nome === para || a.nome.indexOf(para + '/') === 0)) { X.ctx.aviso('Já existe um arquivo com o mesmo nome neste local.'); return false; }
      if (d.mm.ro && d.tipo === 'arq') { X.ctx.aviso('Acesso negado: o arquivo é somente leitura.'); return false; }
      const r = X.P.renomearArquivo(d.un, d.nome, para); if (r && r.ok === false) { X.ctx.aviso(r.motivo); return false; } d.nome = para; d.curto = novo;
    }
    X.desenhar(); try { X.ctx.desenharIcones(); } catch (e) { /* ignora */ } return true;
  }
  function avancados(X, d, R) {
    const mm = Object.assign({}, d.mm, R._avc || {});
    X.ctx.abrirJanela({ titulo: 'Atributos Avançados', icone: '⚙️', w: 420, h: 300, multi: true, render(c, j) {
      c.innerHTML = CSSP + '<div class="pw365" style="margin:-10px"><div class="pg"><div style="display:flex;gap:10px">' + svg(28, '<rect x="5" y="3" width="18" height="24" rx="1" fill="#fff" stroke="#8a95a3"/><circle cx="20" cy="20" r="6" fill="#2f7fd3"/><path d="M20 17v6M17 20h6" stroke="#fff" stroke-width="1.6"/>') + '<div>Escolha as configurações que você deseja para ' + (d.tipo === 'pasta' ? 'esta pasta' : 'este arquivo') + '.</div></div><fieldset style="border:1px solid #d9d9d9;margin-top:8px"><legend>Atributos de arquivo e índice</legend>' + cb('arq', mm.arq !== false, (d.tipo === 'pasta' ? 'A pasta' : 'O arquivo') + ' está pronto para ser arquivado') + '<br>' + cb('idx', mm.idx !== false, 'Permitir que ' + (d.tipo === 'pasta' ? 'os arquivos desta pasta' : 'este arquivo') + ' tenham o conteúdo indexado além das propriedades de arquivo') + '</fieldset><fieldset style="border:1px solid #d9d9d9;margin-top:8px"><legend>Atributos de compactação ou criptografia</legend>' + cb('comp', mm.comp, 'Compactar o conteúdo para economizar espaço em disco') + '<br>' + cb('cripto', mm.cripto, 'Criptografar o conteúdo para proteger os dados') + '</fieldset></div><div class="rod"><button class="p" data-r="ok">OK</button><button data-r="cc">Cancelar</button></div></div>';
      const fechar = () => { try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
      c.querySelector('[data-r=cc]').onclick = fechar;
      c.querySelector('[data-r=ok]').onclick = () => { const g = (f) => c.querySelector('[data-f=' + f + ']').checked; R._avc = { arq: g('arq') ? undefined : false, idx: g('idx') ? undefined : false, comp: g('comp') || undefined, cripto: g('cripto') || undefined }; R._mudou(); fechar(); };
    } });
  }
  function escolherProg(X, d, cb2) {
    const atual = progDe(d.un, d.nome), lista = Object.keys(PROG_ROT).filter((k) => X.ctx.APPS[k]);
    X.ctx.abrirJanela({ titulo: 'Como você deseja abrir este arquivo?', icone: '❔', w: 380, h: 360, multi: true, render(c, j) {
      c.innerHTML = '<div style="font-size:15px;margin-bottom:8px">Como você deseja abrir ' + esc(d.curto) + '?</div>' + lista.map((k) => '<div class="lin" data-p="' + k + '" style="cursor:pointer;padding:4px 6px;border:1px solid ' + (k === atual ? '#0078d7' : 'transparent') + '"><span style="font-size:22px">' + PROG_ROT[k][0] + '</span> ' + esc(PROG_ROT[k][1]) + '</div>').join('') + '<label class="lin"><input type="checkbox" id="sempre"> Sempre usar este aplicativo para abrir arquivos .' + esc(extDe(d.curto) || '(sem extensão)') + '</label><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">OK</button></div>';
      let esc2 = atual; c.querySelectorAll('[data-p]').forEach((el) => { el.onclick = () => { esc2 = el.dataset.p; c.querySelectorAll('[data-p]').forEach((q) => { q.style.borderColor = q === el ? '#0078d7' : 'transparent'; }); }; el.ondblclick = () => c.querySelector('#ok').click(); });
      c.querySelector('#ok').onclick = () => { cb2(esc2, c.querySelector('#sempre').checked); try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
    } });
  }
  function limpeza(X, u) {
    const lix = Lixeira365.indice(X.P, u.id), tl = lix.reduce((t, x) => t + (x.tam || 0), 0), vs = X.P.arquivos(u.id).filter((a) => a.nome.indexOf(VER + '/') === 0), tv = vs.reduce((t, a) => t + (a.tam || 0), 0);
    X.ctx.abrirJanela({ titulo: 'Limpeza de Disco para ' + X.nomeU(u), icone: '🧹', w: 420, h: 300, multi: true, render(c, j) {
      c.innerHTML = '<p style="margin:0 0 8px">Você pode usar a Limpeza de Disco para liberar até ' + tamTxt(tl + tv) + ' de espaço em disco em ' + esc(X.nomeU(u)) + '.</p><div>Arquivos a serem excluídos:</div><div style="border:1px solid #828790;padding:4px;margin:4px 0"><label class="lin"><input type="checkbox" id="l" checked> 🗑️ Lixeira <span class="mut" style="margin-left:auto">' + tamTxt(tl) + '</span></label><label class="lin"><input type="checkbox" id="v"> 🕘 Versões anteriores de arquivos <span class="mut" style="margin-left:auto">' + tamTxt(tv) + '</span></label></div><div class="lin" style="justify-content:flex-end"><button class="btn p" id="ok">OK</button><button class="btn" id="cc">Cancelar</button></div>';
      const fechar = () => { try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
      c.querySelector('#cc').onclick = fechar;
      c.querySelector('#ok').onclick = () => { X.confirmar('Tem certeza de que deseja excluir permanentemente esses arquivos?', 'Limpeza de Disco', () => { if (c.querySelector('#l').checked && lix.length) X.P.apagarArquivo(u.id, LIX); if (c.querySelector('#v').checked && vs.length) X.P.apagarArquivo(u.id, VER); fechar(); X.desenhar(); }); };
    } });
  }
  function propLixeira(X) {
    const { P, PC, ctx } = X, pf = prefPC(PC), conf = pf.lixConf !== false;
    ctx.abrirJanela({ titulo: 'Propriedades da Lixeira', icone: '🗑️', w: 380, h: 360, multi: true, render(c, j) {
      c.innerHTML = CSSP + '<div class="pw365"><div class="tabs"><button class="on">Geral</button></div><div class="pg"><table class="det" style="border:1px solid #828790"><thead><tr><th>Local da Lixeira</th><th>Espaço Disponível</th></tr></thead><tbody>' + X.us().map((u) => '<tr><td>' + ICO.lixeira(14) + ' ' + esc(X.nomeU(u)) + '</td><td>' + gb(uso(P, PC, u, 'win').livre) + '</td></tr>').join('') + '</tbody></table><fieldset style="border:1px solid #d9d9d9;margin-top:10px"><legend>Configurações do local selecionado</legend><label class="lin"><input type="radio" name="lx" checked> Tamanho personalizado: Tamanho máximo (MB): <input type="text" value="' + (pf.lixMax || 10240) + '" style="width:70px" data-f="max"></label><label class="lin"><input type="radio" name="lx" data-f="direto"' + (pf.lixDireto ? ' checked' : '') + '> Não mover arquivos para a Lixeira. Remover arquivos imediatamente quando excluídos.</label></fieldset><label class="lin"><input type="checkbox" data-f="conf"' + (conf ? ' checked' : '') + '> Exibir caixa de diálogo de confirmação de exclusão</label></div><div class="rod"><button class="p" data-r="ok">OK</button><button data-r="cc">Cancelar</button></div></div>';
      const fechar = () => { try { j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } };
      c.querySelector('[data-r=cc]').onclick = fechar;
      c.querySelector('[data-r=ok]').onclick = () => { gravarPrefPC(PC, { lixConf: c.querySelector('[data-f=conf]').checked, lixDireto: c.querySelector('[data-f=direto]').checked, lixMax: +c.querySelector('[data-f=max]').value || 10240 }); fechar(); };
    } });
  }
  /* ── Raiz OS: Propriedades do Arquivos (Básico / Permissões / Abrir com) ── */
  function propUnix(X, it, d) {
    const mm = d.mm || {};
    if (d.tipo === 'unid') { const u = d.u, us = uso(X.P, X.PC, u, 'unix'); janelaProp(X, 'Propriedades de ' + X.nomeU(u), [['Básico', '<div style="display:flex;gap:10px;align-items:center">' + (u.tipo === 'pendrive' ? ICO.usb(40) : ICO.disco(40)) + '<b style="font-size:14px">' + esc(X.nomeU(u)) + '</b></div><hr><div class="gr"><span>Tipo:</span><span>' + (u.tipo === 'pendrive' ? 'Volume removível' : 'Volume') + '</span><span>Sistema de arquivos:</span><span>' + (u.tipo === 'pendrive' ? 'vfat' : 'ext4') + '</span><span>Uso:</span><span><div class="barra365" style="width:180px;height:10px;background:#d6d1cd"><i style="display:block;height:100%;width:' + Math.round(us.frac * 100) + '%;background:#e95420"></i></div></span><span>Usado:</span><span>' + gb(us.usado) + '</span><span>Livre:</span><span>' + gb(us.livre) + '</span><span>Capacidade total:</span><span>' + gb(us.total) + '</span></div>']], () => true, 380, 360); return; }
    if (d.tipo === 'lix') return propWin(X, it, d);
    const pasta = d.tipo === 'pasta', e = extDe(d.curto), acc = mm.ro ? 'Somente leitura' : 'Leitura e escrita', prog = pasta ? null : progDe(d.un, d.nome);
    const basico = '<div style="display:flex;gap:10px;align-items:center">' + (pasta ? ICO.pasta(44, mm.emb, mm.cor) : ICO.arquivo(44, e)) + '<div style="flex:1"><div>Nome</div><input type="text" data-f="nome" style="width:100%" value="' + esc(d.curto) + '"></div></div><hr><div class="gr"><span>Tipo:</span><span>' + esc(pasta ? 'Pasta (inode/directory)' : X.tipoDe({ nome: d.curto }) + ' (' + (e || 'binário') + ')') + '</span><span>' + (pasta ? 'Conteúdo:' : 'Tamanho:') + '</span><span>' + (pasta ? milhar(d.nArq + d.nPastas) + ' itens, totalizando ' + tamTxt(d.tam) : tamTxt(d.tam) + ' (' + milhar(d.tam) + ' bytes)') + '</span><span>Pasta pai:</span><span class="v">' + esc(X.caminhoU(d.un, d.nome.split('/').slice(0, -1).join('/'))) + '</span></div><hr><div class="gr"><span>Acessado:</span><span>' + fmtDataLonga(d.acessado) + '</span><span>Modificado:</span><span>' + fmtDataLonga(d.mod) + '</span><span>Criado:</span><span>' + fmtDataLonga(d.criado) + '</span></div>' + (pasta ? '' : '<hr>' + cb('oc', mm.oc, 'Oculto (o nome passa a valer como arquivo oculto no Arquivos)'));
    const sel = (f, v, ops) => '<select data-f="' + f + '">' + ops.map((o) => '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
    const ops = pasta ? ['Criar e excluir arquivos', 'Acessar arquivos', 'Listar arquivos apenas', 'Nenhum'] : ['Leitura e escrita', 'Somente leitura', 'Nenhum'];
    const perm = '<div class="gr" style="grid-template-columns:120px 1fr"><span>Proprietário:</span><span>Eu</span><span>Acesso:</span><span>' + sel('acc', pasta ? (mm.ro ? 'Acessar arquivos' : 'Criar e excluir arquivos') : acc, ops) + '</span></div><hr><div class="gr" style="grid-template-columns:120px 1fr"><span>Grupo:</span><span>usuario</span><span>Acesso:</span><span>' + sel('accg', mm.accg || (pasta ? 'Acessar arquivos' : 'Somente leitura'), ops) + '</span></div><hr><div class="gr" style="grid-template-columns:120px 1fr"><span>Outros</span><span></span><span>Acesso:</span><span>' + sel('acco', mm.acco || (pasta ? 'Acessar arquivos' : 'Somente leitura'), ops) + '</span></div><hr>' + (pasta ? '<button class="b365" data-anx>Alterar permissões para arquivos anexados…</button>' : cb('exec', mm.exec, 'Permitir execução do arquivo como programa')) + '<hr><div class="gr" style="grid-template-columns:120px 1fr"><span>Contexto de segurança:</span><span>desconhecido</span></div>';
    const abas = [['Básico', basico], ['Permissões', perm, (R) => { const b = R.querySelector('[data-anx]'); if (b) b.onclick = () => X.ctx.aviso('As permissões dos arquivos de dentro seguem as da pasta.'); }]];
    if (!pasta) abas.push(['Abrir com', '<div>Selecione um aplicativo para abrir “' + esc(d.curto) + '” e outros arquivos do tipo “' + esc(X.tipoDe({ nome: d.curto })) + '”</div><div class="lst" style="height:150px">' + Object.keys(PROG_ROT).filter((k) => X.ctx.APPS[k]).map((k) => '<div data-pp="' + k + '" class="' + (k === prog ? 'sel' : '') + '">' + PROG_ROT[k][0] + ' ' + esc(PROG_ROT[k][1]) + (k === progDe(d.un, d.nome) ? ' <span class="mut">(padrão)</span>' : '') + '</div>').join('') + '</div><div style="display:flex;gap:6px;justify-content:flex-end"><button class="b365" data-red>Redefinir</button><button class="b365" data-def>Definir como padrão</button></div>', (R) => { let at = prog; R.querySelectorAll('[data-pp]').forEach((el) => { el.onclick = () => { at = el.dataset.pp; R.querySelectorAll('[data-pp]').forEach((q) => q.classList.toggle('sel', q === el)); }; }); R.querySelector('[data-def]').onclick = () => { R._prog = at; R._progSempre = true; R._mudou(); }; R.querySelector('[data-red]').onclick = () => { delete meta()['#ext|' + e]; gravarMeta(); R._prog = progPadrao(d.nome); R._progSempre = false; R._mudou(); }; }]);
    janelaProp(X, 'Propriedades de “' + d.curto + '”', abas, (R) => { const a = R.querySelector('[data-f=acc]'); R._avc = { ro: a && /Somente|Acessar|Listar|Nenhum/.test(a.value) ? true : undefined, accg: R.querySelector('[data-f=accg]').value, acco: R.querySelector('[data-f=acco]').value }; const ex = R.querySelector('[data-f=exec]'); if (ex) R._avc.exec = ex.checked || undefined; return aplicarProp(X, d, R); }, 420, 470);
  }
  /* ── Pomar OS: Informações (seções recolhíveis, aplica na hora) ── */
  function propMac(X, it, d) {
    const mm = d.mm || {};
    const sec = (k, rot, corpo, aberta) => '<div class="ms365"><div class="mc" data-ms="' + k + '" style="cursor:pointer;font-weight:600;padding:4px 0;border-top:1px solid #ddd"><span class="sv" style="display:inline-block;width:12px;transition:transform .1s;' + (aberta ? 'transform:rotate(90deg)' : '') + '">›</span> ' + rot + '</div><div data-mb="' + k + '" style="padding:2px 0 8px 14px' + (aberta ? '' : ';display:none') + '">' + corpo + '</div></div>';
    let corpo;
    if (d.tipo === 'unid') { const u = d.u, us = uso(X.P, X.PC, u, 'mac'); corpo = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">' + (u.tipo === 'pendrive' ? ICO.usb(48) : ICO.disco(48)) + '<div><b>' + esc(X.nomeU(u)) + '</b><div class="mut">Modificado: ' + fmtData(new Date()) + '</div></div></div>' + sec('g', 'Geral:', '<div class="gr"><span>Tipo:</span><span>Volume</span><span>Formato:</span><span>' + (u.tipo === 'pendrive' ? 'MS-DOS (FAT32)' : 'APFS') + '</span><span>Capacidade:</span><span>' + gb(us.total) + '</span><span>Disponível:</span><span>' + gb(us.livre) + '</span><span>Usado:</span><span>' + milhar(us.usado) + ' bytes (' + gb(us.usado) + ' em disco)</span></div>', true) + sec('p', 'Compartilhamento e Permissões:', '<div>Você pode ler e gravar</div>', false); }
    else if (d.tipo === 'lix') return propWin(X, it, d);
    else {
      const pasta = d.tipo === 'pasta', e = extDe(d.curto), prog = pasta ? null : progDe(d.un, d.nome);
      corpo = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">' + (pasta ? ICO.pasta(48, mm.emb, mm.cor) : ICO.arquivo(48, e)) + '<div><b>' + esc(d.curto) + '</b> <span class="mut">' + tamTxt(d.tam) + '</span><div class="mut">Modificado: ' + fmtData(d.mod) + '</div></div></div>'
        + sec('c', 'Comentários:', '<textarea data-f="coment" rows="3" style="width:100%">' + esc(mm.coment || '') + '</textarea>', false)
        + sec('g', 'Geral:', '<div class="gr"><span>Tipo:</span><span>' + esc(pasta ? 'Pasta' : X.tipoDe({ nome: d.curto })) + '</span><span>Tamanho:</span><span>' + milhar(d.tam) + ' bytes (' + tamTxt(naDisco(d.tam)) + ' em disco)' + (pasta ? ' para ' + milhar(d.nArq) + ' itens' : '') + '</span><span>Onde:</span><span class="v">' + esc(X.caminhoU(d.un, d.nome.split('/').slice(0, -1).join('/'))) + '</span><span>Criado:</span><span>' + fmtDataLonga(d.criado) + '</span><span>Modificado:</span><span>' + fmtDataLonga(d.mod) + '</span></div><div style="margin-top:6px">' + cb('modelo', mm.modelo, 'Modelo') + cb('ro', mm.ro, 'Bloqueado') + '</div>', true)
        + sec('m', 'Mais Informações:', '<div class="gr"><span>Última abertura:</span><span>' + fmtDataLonga(d.acessado) + '</span></div>', false)
        + sec('n', 'Nome e Extensão:', '<input type="text" data-f="nome" style="width:100%" value="' + esc(d.curto) + '"><div style="margin-top:4px">' + cb('ocext', mm.ocext, 'Ocultar extensão') + '</div>', true)
        + (pasta ? '' : sec('a', 'Abrir com:', '<select data-f="prog" style="width:100%">' + Object.keys(PROG_ROT).filter((k) => X.ctx.APPS[k]).map((k) => '<option value="' + k + '"' + (k === prog ? ' selected' : '') + '>' + PROG_ROT[k][0] + ' ' + esc(PROG_ROT[k][1]) + '</option>').join('') + '</select><div class="mut" style="margin:4px 0">Use este aplicativo para abrir todos os documentos como este.</div><button class="b365" data-tudo>Alterar Tudo…</button>', false))
        + sec('v', 'Pré-Visualização:', pasta ? ICO.pasta(96, mm.emb, mm.cor) : (/^(png|jpe?g|gif|bmp|webp)$/.test(e) && /^data:image\//.test(d.texto) ? '<img src="' + esc(d.texto) + '" style="max-width:100%;max-height:140px">' : '<pre style="white-space:pre-wrap;font-size:10px;max-height:120px;overflow:auto;background:#fafafa;border:1px solid #eee;padding:4px">' + esc(d.texto.slice(0, 600)) + '</pre>'), false)
        + sec('p', 'Compartilhamento e Permissões:', '<div>' + (mm.ro ? 'Você só pode ler' : 'Você pode ler e gravar') + '</div><table class="det" style="border:1px solid #ccc;margin-top:4px"><thead><tr><th>Nome</th><th>Privilégio</th></tr></thead><tbody>' + [['usuario (Eu)', 'eu'], ['staff', 'staff'], ['everyone', 'todos']].map(([n, k]) => '<tr><td>👤 ' + n + '</td><td><select data-pv="' + k + '">' + ['Ler e Gravar', 'Somente Leitura', 'Somente Gravar (Caixa)', 'Sem Acesso'].map((o) => '<option' + (((mm.priv || {})[k] || (k === 'eu' ? (mm.ro ? 'Somente Leitura' : 'Ler e Gravar') : 'Somente Leitura')) === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select></td></tr>').join('') + '</tbody></table>', false);
    }
    X.ctx.abrirJanela({ titulo: 'Informações de ' + (d.curto || X.nomeU(d.u)), icone: 'ℹ️', w: 300, h: 560, multi: true, render(c) {
      c.innerHTML = CSSP + '<div class="pw365" style="background:#ececec;font:12px -apple-system,Helvetica,sans-serif"><div class="pg" style="background:#ececec;border:0">' + corpo + '</div></div>';
      const R = c.querySelector('.pw365'); R._mudou = () => {};
      R.querySelectorAll('[data-ms]').forEach((h) => { h.onclick = () => { const b = R.querySelector('[data-mb="' + h.dataset.ms + '"]'), ab = b.style.display === 'none'; b.style.display = ab ? '' : 'none'; h.querySelector('.sv').style.transform = ab ? 'rotate(90deg)' : ''; }; });
      if (d.tipo === 'unid') return;
      const aplicar = () => { const g = (f) => R.querySelector('[data-f="' + f + '"]'); const patch = { coment: g('coment').value || undefined, modelo: g('modelo').checked || undefined, ro: g('ro').checked || undefined, ocext: g('ocext').checked || undefined }; const pv = {}; R.querySelectorAll('[data-pv]').forEach((s) => { pv[s.dataset.pv] = s.value; }); patch.priv = pv; if (pv.eu === 'Somente Leitura') patch.ro = true; const p = g('prog'); if (p && p.value !== progDe(d.un, d.nome)) patch.prog = p.value; setM(d.un, d.nome, patch); Object.assign(d.mm, patch); const nn = g('nome').value.trim(); if (nn && nn !== d.curto) { const pai = d.nome.split('/').slice(0, -1).join('/'), para = (pai ? pai + '/' : '') + nn; if (!/[/:]/.test(nn) && !X.P.arquivos(d.un).some((a) => a.nome === para || a.nome.indexOf(para + '/') === 0)) { const r = X.P.renomearArquivo(d.un, d.nome, para); if (!r || r.ok !== false) { d.nome = para; d.curto = nn; } } } X.desenhar(); };
      R.addEventListener('change', aplicar);
      const t = R.querySelector('[data-tudo]'); if (t) t.onclick = () => { const p = R.querySelector('[data-f=prog]').value; X.confirmar('Tem certeza de que deseja alterar todos os documentos similares para que sejam abertos com o aplicativo “' + PROG_ROT[p][1] + '”?', 'Abrir com', () => { meta()['#ext|' + extDe(d.curto)] = { prog: p }; gravarMeta(); }); };
    } });
  }

  /* ═════════════ exclusão (DEL → lixeira; SHIFT+DEL → definitivo, com confirmação) ═════════════ */
  function excluir(X, perm) {
    const { P, PC, so, ctx } = X, s = X.selecionados().filter((it) => !it.esp || it.esp === 'lix' || it.esp === 'rec'); if (!s.length) return;
    const win = so === 'win', pf = prefPC(PC);
    if (X.un === '#lix') { X.confirmar(win ? (s.length === 1 ? 'Tem certeza de que deseja excluir permanentemente este arquivo?' : 'Tem certeza de que deseja excluir permanentemente estes ' + s.length + ' itens?') : 'Excluir permanentemente ' + (s.length === 1 ? '“' + s[0].curto + '”' : s.length + ' itens') + '? Esta ação não pode ser desfeita.', win ? 'Excluir Arquivo' : 'Excluir', () => { s.forEach((it) => Lixeira365.excluir(P, it.x.un, it.x.id)); X.sel.clear(); X.desenhar(); }); return; }
    const lista = s.map((it) => (it.esp === 'rec' ? { un: it.nome.slice(3).split('|')[0], nome: it.nome.slice(3).split('|').slice(1).join('|'), curto: it.curto } : { un: X.un, nome: it.nome, curto: it.curto, pasta: it.pasta }));
    const bloqueado = lista.find((x) => M(x.un, x.nome).ro && !x.pasta); if (bloqueado && !perm) { /* somente leitura também vai para a lixeira, como no Windows */ }
    const direto = perm || pf.lixDireto;
    if (direto) {
      X.confirmar(win ? (lista.length === 1 ? 'Tem certeza de que deseja excluir permanentemente ' + (lista[0].pasta ? 'esta pasta' : 'este arquivo') + '?\n\n' + lista[0].curto : 'Tem certeza de que deseja excluir permanentemente estes ' + lista.length + ' itens?') : so === 'mac' ? 'Tem certeza de que deseja apagar ' + (lista.length === 1 ? '“' + lista[0].curto + '”' : lista.length + ' itens') + ' imediatamente? Esta ação não pode ser desfeita.' : 'Tem certeza de que deseja excluir permanentemente ' + (lista.length === 1 ? '“' + lista[0].curto + '”' : 'os ' + lista.length + ' itens selecionados') + '? Se você excluir um item, ele será perdido permanentemente.', win ? (lista.length === 1 ? (lista[0].pasta ? 'Excluir Pasta' : 'Excluir Arquivo') : 'Excluir Vários Itens') : 'Excluir permanentemente', () => { lista.forEach((x) => P.apagarArquivo(x.un, x.nome)); X.sel.clear(); X.desenhar(); try { ctx.desenharIcones(); } catch (e) { /* ignora */ } });
      return;
    }
    const porUn = {}; lista.forEach((x) => { (porUn[x.un] = porUn[x.un] || []).push(x.nome); });
    let n = 0; Object.keys(porUn).forEach((u) => { n += Lixeira365.mover(P, u, porUn[u]); });
    X.sel.clear(); X.desenhar(); try { ctx.desenharIcones(); } catch (e) { /* ignora */ }
    if (n && so !== 'win') ctx.aviso((lista.length === 1 ? '“' + lista[0].curto + '” movido' : lista.length + ' itens movidos') + (so === 'mac' ? ' para o Lixo' : ' para a lixeira'));
    X.desfazer = { tipo: 'excluir', itens: lista };
  }
  function menuItemEsp(X, e) {
    const s = X.selecionados(), it = s[0], so = X.so;
    if (!it) return false;
    if (it.esp === 'lix') { X.menu(e, [{ t: 'Restaurar', ic: '↩️', fn: () => acao(X, 'lix:restsel') }, '-', { t: 'Excluir', ic: '❌', fn: () => excluir(X, true) }, '-', { t: 'Propriedades', ic: '🔧', fn: () => propriedades(X) }]); return true; }
    if (it.esp === 'unid' || it.esp === 'usbvazio') { X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => it.abrir() }].concat(X.ctx.os375 && it.esp === 'usbvazio' ? [{ t: 'Conectar dispositivo USB…', ic: '🔌', fn: () => X.ctx.os375.janelaConectar(() => X.desenhar()) }] : [], [{ t: 'Abrir em nova janela', ic: '🗔', off: !it.u, fn: () => X.ctx.abrirApp('computador', { unidade: it.u.id, pasta: '' }) }, '-', { t: 'Fixar no Acesso rápido', ic: '📌', off: !it.u, fn: () => { alternarFixo(X, it.u.id, ''); X.desenhar(); } }, '-', { t: 'Formatar...', ic: '💽', off: !it.u || it.u.id === X.PC, fn: () => X.confirmar('AVISO: a formatação apagará TODOS os dados deste disco (' + X.nomeU(it.u) + '). Para formatar o disco, clique em Sim.', 'Formatar ' + X.nomeU(it.u), () => { X.P.arquivos(it.u.id).forEach((a) => X.P.apagarArquivo(it.u.id, a.nome)); X.desenhar(); }) }, { t: 'Ejetar', ic: '⏏️', off: !it.u || it.u.tipo !== 'pendrive', fn: () => { if (X.ctx.os375) { X.ctx.os375.ejetar(it.u.id); setTimeout(() => X.desenhar(), 80); } } }, '-', { t: 'Renomear', ic: '✏️', off: !it.u, fn: () => acao(X, 'pc:renomear') }, '-', { t: 'Propriedades', ic: '🔧', off: !it.u, fn: () => propriedades(X) }])); return true; }
    if (it.esp === 'pasta') { const k = it.nome.slice(3), un0 = /^#q:/.test(it.nome) ? k.split('|')[0] : X.PC, p0 = /^#q:/.test(it.nome) ? k.split('|').slice(1).join('|') : k, fixo = fixados(X).some((f) => f.k === un0 + '|' + p0); X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => it.abrir() }, { t: 'Abrir em nova janela', ic: '🗔', fn: () => X.ctx.abrirApp('computador', { unidade: un0, pasta: p0 }) }, '-', { t: fixo ? 'Desafixar do Acesso rápido' : 'Fixar no Acesso rápido', ic: '📌', fn: () => { alternarFixo(X, un0, p0); X.desenhar(); } }].concat(/^#q:/.test(it.nome) && !fixo ? [{ t: 'Remover do Acesso rápido', ic: '✖️', fn: () => { const pf = prefPC(X.PC), f = Object.assign({}, pf.freq || {}); delete f[k]; gravarPrefPC(X.PC, { freq: f }); X.desenhar(); } }] : []).concat(['-', { t: 'Propriedades', ic: '🔧', fn: () => propriedades(X, [{ pasta: true, nome: p0, curto: it.curto }], un0) }])); return true; }
    if (it.esp === 'host') { X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => it.abrir() }, { t: 'Mapear unidade de rede...', ic: '🖧', fn: () => mapear(X, false) }]); return true; }
    if (it.esp === 'rec') { X.menu(e, [{ t: 'Abrir', ic: '📂', fn: () => it.abrir() }, { t: 'Abrir local do arquivo', ic: '📁', fn: () => { const k = it.nome.slice(3); X.ir(k.split('|')[0], k.split('|').slice(1).join('|').split('/').slice(0, -1).join('/')); } }, '-', { t: 'Remover do Acesso rápido', ic: '✖️', fn: () => { const pf = prefPC(X.PC), k = it.nome.slice(3); gravarPrefPC(X.PC, { recentes: (pf.recentes || []).filter((r) => r.un + '|' + r.nome !== k) }); X.desenhar(); } }]); return true; }
    void so; return false;
  }

  window.Lixeira365 = Lixeira365;
  window.Explorador365 = { ICO, CSS, esp, itens, lista, ligarLista, navWin, navExtra, ligarNav, abasWin, acao, propriedades, excluir, menuItemEsp, rotuloLugar, icone, visitou, abriuArquivo, progDe, M, setM, meta, prefPC, gravarPrefPC, fixados, alternarFixo, uso, capacidade, hosts, pastaDesk, versoes, aoSalvar, EMB_DE, PASTAS_WIN, tamTxt, fmtData };
})();
