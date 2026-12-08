/* =====================================================================================================================
 * js/portas-aparencia-sem-refazer-parede.js — [341ª rodada, 11/11/2026] MUDAR A APARÊNCIA DA PORTA SEM REFAZER A PAREDE (window.PortasAparencia341)
 *
 * Pedido (verbatim): "A cor da 'Porta 12' não pode ser mudada e, ao mudar, todos os painéis de divisória ficam piscando."
 *
 * CAUSA: cada mexida no seletor de cor (evento "input", várias vezes por segundo enquanto se arrasta) refazia a porta E a parede-mãe — duas
 * vezes: o refazer incremental do motor e o ajuste do vão da 335ª (que tira a parede, monta de novo, refaz as divisórias por cima e recria as
 * malhas de oclusão de TODAS as paredes). Numa parede de divisória isso troca painéis, perfis e vidros a cada passo e o desenho pisca; com o
 * Assar ligado, a parede assada ainda é refeita no grupo. E a folha da divisória ignorava o campo Cor (seguia o painel da parede) — corrigido
 * em js/objecttypes/portas-reais.js.
 *
 * O QUE FAZ: guarda uma assinatura da GEOMETRIA de cada porta/janela (parede, posição, medidas, tipo, marco, bandeira…). Ao refazer pela janela
 * de propriedades, se só mudou aparência (cor, maçaneta, acabamento, nome, abrir/fechar, scripts…), só a peça é refeita — a parede, as
 * divisórias e a oclusão ficam como estão. Qualquer mudança de medida/posição/tipo continua refazendo tudo como antes.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* campos que NÃO mexem no vão da parede */
  const APARENCIA = new Set(['colorRGB', 'corFolha334', 'acabamentoFolha334', 'corMacaneta334', 'macaneta334', 'semMacaneta341', 'semTrinco341', 'furoTrinco334', 'corGrade334', 'corMarco334',
    'folhaFrente341', 'folhaDentro341', 'nome', 'descricao', 'components', 'aberta', 'anguloAbertura', 'folhas334', 'folhaSecundariaAberta', 'historico', 'patrimonio', 'tags', 'comManeneta',
    'criadoEm', 'atualizadoEm', '_anguloAtualAnim', 'layerId', 'locked', 'visibility']);
  function assinatura(el) {
    const o = {}; Object.keys(el).sort().forEach((k) => { if (!APARENCIA.has(k) && k.charAt(0) !== '_' && typeof el[k] !== 'function') o[k] = el[k]; });
    try { return JSON.stringify(o); } catch (e) { return String(Math.random()); }
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype.rebuildAberturaIncremental !== 'function') return false;
    if (!E.prototype._mfv335 && instalar.n < 40) return false;   /* por fora do ajuste de vão da 335ª (que tem de ver a marca _soFolha341) */
    if (E.prototype._ap341) return true; E.prototype._ap341 = true;
    const r0 = E.prototype.rebuildAberturaIncremental;
    E.prototype.rebuildAberturaIncremental = function (kind, el, paredesExtras) {
      if (!el || (kind !== 'porta' && kind !== 'janela')) return r0.apply(this, arguments);
      const M = this._sigVao341 || (this._sigVao341 = new Map()), chave = kind + ':' + el.id, sig = assinatura(el), ant = M.get(chave);
      const mesmaParede = !(paredesExtras || []).some((w) => w && w !== el.parentWallId);
      M.set(chave, sig);
      if (ant !== sig || !mesmaParede || !this._ready) return r0.apply(this, arguments);
      /* só aparência: refaz a peça; a parede (e as divisórias/oclusão dela) fica */
      const cp = Object.prototype.hasOwnProperty.call(this, '_construirParede') ? this._construirParede : undefined, so = this._setupWallOcclusionMeshes;
      this._soFolha341 = true; this._construirParede = null; this._setupWallOcclusionMeshes = function () {};
      try { return r0.call(this, kind, el, []); }
      finally { this._soFolha341 = false; if (cp === undefined) delete this._construirParede; else this._construirParede = cp; this._setupWallOcclusionMeshes = so; if (so === E.prototype._setupWallOcclusionMeshes) delete this._setupWallOcclusionMeshes; }
    };
    /* assinatura inicial ao montar a cena (a primeira mexida já sai "só aparência") */
    const s0 = E.prototype.setScene;
    if (s0) E.prototype.setScene = function (md) { const r = s0.apply(this, arguments); try { const M = this._sigVao341 = new Map(), m = this.mapData || md || {}; (m.portas || []).forEach((d) => d && M.set('porta:' + d.id, assinatura(d))); (m.janelas || []).forEach((j) => j && M.set('janela:' + j.id, assinatura(j))); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  (function tentar(n) { instalar.n = n; if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 250); })(0);
  window.PortasAparencia341 = { assinatura, APARENCIA };
})();
