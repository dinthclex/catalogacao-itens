/* =====================================================================================================================
 * js/pc/pc-sozinho-377.js — [377ª rodada, lote 10] BASE DA PÁGINA "PC SIMULADO SOZINHO"
 *
 * Pedido: "Certifique-se de que é possível exportar o sistema simulado de PCs como página web (o PC da janela 'Ferramentas', no mapa 2D)."
 *
 * Este arquivo NÃO entra no index.html do app: é o primeiro script da página que js/bios/exportar-pc-377.js gera. Ele põe no lugar do app o
 * mínimo que o simulador de PCs espera e depois abre a tela PC (js/pc/tela-pc-350.js) na página inteira:
 *  • window.PC_SOZINHO377 (escrito antes dele pela exportação) = { id, titulo, barra, estado: {so, pc}, guardado: {chave: texto} };
 *  • um mapa vazio, para a rede do PC (DHCP, IP, ping) ter onde funcionar;
 *  • o armazenamento do navegador separado por página: o que se faz aqui não toca no do app, mesmo com os dois abertos por file:///
 *    (no Chrome, todas as páginas file:/// dividem o mesmo localStorage).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.PC_SOZINHO377 = window.PC_SOZINHO377 || {}; const PRE = 'pc377.' + (C.id || 'pc') + '.';
  C.sem = C.sem || ['central', 'planilha-setor363', 'conversa375', 'macs376'];   /* programas que só servem com um mapa aberto */

  /* ── armazenamento só desta página: chave com prefixo; o que veio na exportação aparece enquanto não for trocado ── */
  let real = null; try { real = window.localStorage; real.setItem(PRE + '_', '1'); real.removeItem(PRE + '_'); } catch (e) { real = null; }
  const mem = new Map(), ap = PRE + '_apagadas'; let apagadas = {}; const veio = C.guardado || {};
  const pega = (k) => { if (real) return real.getItem(PRE + k); return mem.has(k) ? mem.get(k) : null; };
  try { apagadas = JSON.parse((real && real.getItem(ap)) || '{}') || {}; } catch (e) { apagadas = {}; }
  const anotar = () => { try { if (real) real.setItem(ap, JSON.stringify(apagadas)); } catch (e) { /* sem espaço */ } };
  const nomes = () => { const s = new Set(Object.keys(veio).filter((k) => !apagadas[k])); if (real) { for (let i = 0; i < real.length; i++) { const k = real.key(i); if (k.indexOf(PRE) === 0 && k !== ap) s.add(k.slice(PRE.length)); } } else mem.forEach((v, k) => s.add(k)); return [...s]; };
  const loja = {
    getItem(k) { k = String(k); const v = pega(k); return v != null ? v : (!apagadas[k] && Object.prototype.hasOwnProperty.call(veio, k) ? veio[k] : null); },
    setItem(k, v) { if (C.semGravar) return; k = String(k); v = String(v); if (real) real.setItem(PRE + k, v); else mem.set(k, v); if (apagadas[k]) { delete apagadas[k]; anotar(); } },
    removeItem(k) { k = String(k); if (real) real.removeItem(PRE + k); else mem.delete(k); if (Object.prototype.hasOwnProperty.call(veio, k)) { apagadas[k] = 1; anotar(); } },
    clear() { nomes().forEach((k) => loja.removeItem(k)); }, key(i) { const n = nomes()[i]; return n == null ? null : n; }, get length() { return nomes().length; },
  };
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: () => loja }); } catch (e) { /* o navegador não deixa trocar: usa o dele */ }
  /** apaga o que foi feito nesta página e volta ao que veio no arquivo */
  C.original = () => { C.semGravar = true; if (real) Object.keys(real).filter((k) => k.indexOf(PRE) === 0).forEach((k) => real.removeItem(k)); location.reload(); };

  /* ── o mapa vazio da rede ── */
  const mapa = { id: 'rede377', nome: 'Rede simulada', modo: 'planta', walls: [], portas: [], janelas: [], textos: [], points: [], layers: [], objects: [], pcCabos: [] };
  try { const g = JSON.parse(loja.getItem('mapa377') || 'null'); if (g) Object.assign(mapa, g, { objects: [], walls: [] }); } catch (e) { /* começa vazio */ }
  const guardarMapa = () => { try { loja.setItem('mapa377', JSON.stringify(mapa)); } catch (e) { /* sem espaço */ } };
  window.MapView = { _map: mapa, _redrawDirty() {}, _saveMap: guardarMapa };

  const abrir = () => { document.title = C.titulo || document.title; const h = document.getElementById('pc') || document.body; if (window.TelaPC350) TelaPC350.montar(h, { voltar: false, barra: C.barra !== false }); else h.textContent = 'O simulador de PCs não carregou.'; };
  if (document.readyState === 'complete') setTimeout(abrir, 0); else window.addEventListener('load', abrir);
})();
