/* ============================================================================================================================================
 * js/familias-objetos-350.js — [350ª rodada] FAMÍLIAS DE OBJETOS NO CATÁLOGO: busca por sinônimos, numeração e "Variações" entre tipos
 * (window.FamiliasObjetos350)
 *
 * Pedidos literais (resumo): "a busca por 'gabinete' mostra resultados repetidos (9) — explique por quê"; "todos os modelos de 'pc' devem
 * estar nas VARIAÇÕES (pc = sinônimo de gabinete)"; "numere os gabinetes"; o mesmo para monitores (inclusive o de tubo), teclados e mouses.
 *
 * Causa: o catálogo tem DUAS gerações desses objetos — as caixas simples antigas (gabinete, gabinete2, monitor, monitor2, teclado, teclado2,
 * mouse, mouse2) e as do sistema de PCs simulados (pc_gabinete, pc_escritorio, pc_casa, pc_laboratorio, pc_monitor, pc_teclado, pc_mouse…),
 * cada uma num tipo diferente e com nomes parecidos ("Gabinete / CPU", "PC de mesa (gabinete montável)") — por isso pareciam repetidos. Na
 * galeria, cada variação de cada tipo é um cartão, então a mesma busca dava mais cartões. E a busca procurava o texto em qualquer lugar da
 * palavra: "pc" achava "PCD" (lavatório), "PCIe", "recePCão" (balcão)… — 33 resultados, a maioria sem nada a ver.
 *
 * O que faz:
 *   • FAMÍLIAS (gabinete, monitor, teclado, mouse): os tipos de cada família ganham um número fixo ("Gabinete 3") mostrado na lista, na
 *     galeria e nas Variações da apresentação; as Variações passam a listar TODOS os tipos da família (clicar troca o objeto mostrado).
 *   • BUSCA: sem acento, por início de palavra, e com sinônimos (pc = gabinete = computador = cpu = desktop; monitor = tela = display;
 *     teclado = keyboard; mouse = rato). "pc" acha os gabinetes, não mais "PCD" nem "recepção".
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.FamiliasObjetos350) return;
  const FAMILIAS = {
    gabinete: { nome: 'Gabinete', tipos: ['pc_gabinete', 'pc_escritorio', 'pc_casa', 'pc_casa_preto', 'pc_antigo', 'pc_laboratorio', 'pc_laboratorio_atx', 'workstation', 'gabinete', 'pc_mini'], seq: true },   /* [365ª] sem o 'gabinete2' (os MESMOS modelos do 'gabinete': era o 9.x = 10.x) e numeração seguida pelos modelos (Gabinete 9…12) */
    monitor: { nome: 'Monitor', tipos: ['pc_monitor', 'pc_monitor_s16', 'pc_monitor_a16', 'pc_monitor_a20', 'pc_monitor_h17', 'monitor', 'monitor2', 'monitor-crt'] },
    teclado: { nome: 'Teclado', tipos: ['pc_teclado', 'teclado', 'teclado2'] },
    mouse: { nome: 'Mouse', tipos: ['pc_mouse', 'mouse', 'mouse2'] },
  };
  const SINONIMOS = [
    ['pc', 'gabinete', 'computador', 'cpu', 'desktop', 'torre', 'workstation'],
    ['monitor', 'tela', 'display', 'crt', 'lcd'],
    ['teclado', 'keyboard'],
    ['mouse', 'rato'],
    ['projetor', 'datashow', 'projecao'],
  ];
  const sa = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const palavras = (s) => sa(s).split(/[^a-z0-9]+/).filter(Boolean);
  const famDe = (tipo) => { for (const k in FAMILIAS) if (FAMILIAS[k].tipos.indexOf(tipo) >= 0) return k; return null; };
  /* só os tipos que existem neste app (catálogo/ícones) contam na numeração */
  const existe = (t) => !!((window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t]) || (window.Icons && Icons.MAP_OBJECTS && Icons.MAP_OBJECTS[t]) || (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[t]));
  function membros(fam) { const F = FAMILIAS[fam]; return F ? F.tipos.filter(existe) : []; }
  /* [365ª] "renumere os gabinetes identificados como 9.x (10.x) para números sequenciais": nas famílias com seq, um tipo com vários modelos
     ocupa um número por modelo (o 'gabinete', com 4 modelos, vira Gabinete 9, 10, 11 e 12) */
  function nModelos(tipo) { try { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo]; const n = R && R.modelos ? Object.keys(R.modelos).length : 1; return Math.max(1, n); } catch (e) { return 1; } }
  function numero(tipo) { const f = famDe(tipo); if (!f) return 0; const L = membros(f); const i = L.indexOf(tipo); if (i < 0) return 0; if (!FAMILIAS[f].seq) return i + 1; let n = 1; for (let k = 0; k < i; k++) n += nModelos(L[k]); return n; }
  function rotuloNumerado(tipo) { const f = famDe(tipo), n = numero(tipo); if (!f || !n) return ''; const q = FAMILIAS[f].seq ? nModelos(tipo) : 1; return FAMILIAS[f].nome + ' ' + n + (q > 1 ? '–' + (n + q - 1) : ''); }
  /** [365ª] rótulo de um modelo (índice i) de um tipo da família: "Gabinete 11" (seq) ou "Monitor 6.2" */
  function rotuloModelo(tipo, i) { const f = famDe(tipo), n = numero(tipo); if (!f || !n) return ''; return FAMILIAS[f].seq ? FAMILIAS[f].nome + ' ' + (n + i) : FAMILIAS[f].nome + ' ' + n + '.' + (i + 1); }
  function rotuloTipo(t) { try { const ex = (window.Icons && ((Icons.MAP_OBJECT_EXTRAS || {})[t] || (Icons.MAP_OBJECTS || {})[t])) || null; if (ex && ex.label) return ex.label; } catch (e) { /* ignora */ } try { if (window.ObjDocs && ObjDocs.dados) { const d = ObjDocs.dados(t); if (d && d.nome) return d.nome; } } catch (e) { /* ignora */ } return t; }
  /* texto extra que entra na chave de busca de um tipo (família, número e sinônimos) */
  function chaveExtra(tipo) { const f = famDe(tipo); if (!f) return ''; const s = SINONIMOS.find((g) => g.indexOf(f) >= 0) || [f];
    /* [351ª] os nomes dos modelos do tipo também (buscar "mini pc" acha o Gabinete / CPU, modelo Mini PC) */
    let mods = ''; try { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo]; if (R && R.modelos) mods = ' ' + Object.keys(R.modelos).map((k) => R.modelos[k].rotulo || '').join(' '); } catch (e) { /* ignora */ }
    return ' ' + rotuloNumerado(tipo) + ' ' + s.join(' ') + mods; }
  /** a busca q casa com o texto? sem acento; cada palavra de q tem de ser começo de alguma palavra do texto (ou de um sinônimo dela) */
  function casa(q, texto) {
    const Q = palavras(q); if (!Q.length) return true; const P = palavras(texto);
    return Q.every((w) => { const alt = (SINONIMOS.find((g) => g.indexOf(w) >= 0) || [w]); return alt.some((a) => P.some((p) => (a.length <= 2 ? p === a : p.indexOf(a) === 0))) || (w.length >= 4 && P.some((p) => p.indexOf(w) >= 0)); });   /* palavra de 1–2 letras ("pc") só casa com a palavra inteira: não acha mais "PCD", "PCIe" */
  }
  /** Variações da apresentação: os outros tipos da família, numerados (id 'tipo:<tipo>') */
  function variacoesDaFamilia(tipo) {
    const f = famDe(tipo); if (!f) return [];
    return membros(f).map((t) => ({ id: 'tipo:' + t, rotulo: rotuloNumerado(t) + ' — ' + rotuloTipo(t), tipoFamilia: t, atual: t === tipo }));
  }
  window.FamiliasObjetos350 = { FAMILIAS, SINONIMOS, famDe, membros, numero, rotuloNumerado, rotuloModelo, nModelos, chaveExtra, casa, variacoesDaFamilia, semAcento: sa };
})();
