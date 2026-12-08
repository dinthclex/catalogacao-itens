/* =====================================================================================================================
 * js/clipboard-estrutura-abas.js — [324ª rodada, 02/11/2026] COPIAR/COLAR ENTRE ABAS DO NAVEGADOR: CAMADAS, PASTAS, ABAS E IMAGENS GRANDES
 * (window.ClipboardEstruturaAbas)
 *
 * Pedido verbatim: "Deve ser possível copiar e colar camadas, objetos, abas/pastas (com suas subpastas, camadas, objetos) e imagens e tudo
 * o que for possível copiar e colar de uma aba do navegador para outra."
 *
 * O que já existia: OBJETOS passavam de uma aba para outra (288ª — pacote JSON no localStorage + área de transferência do sistema). Faltava:
 *  • CAMADA / PASTA / ABA (com subpastas, camadas, configurações e objetos) — a cópia da janela Camadas (MapView._camadasClip, 284ª/295ª)
 *    ficava só na memória da aba. Agora ela também vai para o localStorage (e, se não couber, para o IndexedDB, que as abas da mesma origem
 *    compartilham) e para a área de transferência do sistema; ao colar, vale a cópia MAIS NOVA entre todas as abas (estrutura × objetos);
 *  • cópias GRANDES (imagens coladas no mapa viram objetos com a imagem embutida; passavam do limite do localStorage e só iam pela área de
 *    transferência, que o navegador pode bloquear) — agora vão também para o IndexedDB e são adotadas quando a aba volta a ter foco.
 * Colar vindo de outra aba é sempre CÓPIA (ids novos). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LS = 'clipboardEstrutura324', DBK = 'clipboardGrande324', MARCA = 'catalogacao-estrutura-324';
  const ABA = 'aba324_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  function instalar() {
    const MV = window.MapView; if (!MV || MV._clip324) return !!(MV && MV._clip324); MV._clip324 = true;
    /* ─── estrutura (camada/pasta/aba): propriedade com getter/setter — vale para Ctrl+C/Ctrl+V e para os botões 📋/📄 ─── */
    let interno = MV._camadasClip || null;
    const lerLS = () => { try { const j = JSON.parse(localStorage.getItem(LS) || 'null'); return j && j.tipo === MARCA && j.clip ? j : null; } catch (e) { return null; } };
    let grandeEstr = null;   /* pacote vindo do IndexedDB (grande demais para o localStorage) */
    const adotarEstr = (p) => { if (!p || p.aba === ABA || !p.clip || !((p.clip.t || 0) > ((interno && interno.t) || 0))) return false; interno = JSON.parse(JSON.stringify(p.clip)); interno._outraAba324 = p.mapaNome || 'outra aba'; return true; };
    Object.defineProperty(MV, '_camadasClip', {
      configurable: true,
      get() { adotarEstr(lerLS()); adotarEstr(grandeEstr); return interno; },
      set(v) {
        interno = v;
        if (!v || v._outraAba324) return;
        const p = { tipo: MARCA, versao: 1, aba: ABA, mapaNome: MV._map && MV._map.nome, clip: v }, txt = JSON.stringify(p);
        let ok = false; try { localStorage.setItem(LS, txt); ok = true; } catch (e) { ok = false; }
        if (!ok) { try { localStorage.removeItem(LS); } catch (e) { /* ignora */ } try { DB.setSetting(DBK, { tipo: 'estrutura', p, t: Date.now() }); } catch (e) { /* ignora */ } }
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {}); } catch (e) { /* ignora */ }
      },
    });
    /* ─── objetos grandes (imagens embutidas): se o pacote da 288ª não coube no localStorage, vai para o IndexedDB ─── */
    const c0 = MV._clipboardCutOrCopy;
    if (typeof c0 === 'function') MV._clipboardCutOrCopy = async function () {
      const t0 = this._clipboardT288 || 0, r = await c0.apply(this, arguments);
      try {
        const CA = window.ClipboardAbas288;
        if (CA && this._clipboard && this._clipboard.length && (this._clipboardT288 || 0) > t0) {
          let noLS = false; try { const j = JSON.parse(localStorage.getItem(CA.LS) || 'null'); noLS = !!(j && j.t === this._clipboardT288); } catch (e) { noLS = false; }
          if (!noLS) { const p = CA.pacote(this); p.aba324 = ABA; DB.setSetting(DBK, { tipo: 'objetos', p, t: Date.now() }); }
        }
      } catch (e) { console.warn('[Clipboard 324]', e); }
      return r;
    };
    /* ao voltar para esta aba: pega a cópia grande da outra aba (IndexedDB) se for a mais nova */
    const buscarGrande = async () => {
      try {
        const g = await DB.getSetting(DBK, null); if (!g || !g.p) return;
        if (g.tipo === 'estrutura') { if (g.p.aba !== ABA) { grandeEstr = g.p; } return; }
        const CA = window.ClipboardAbas288; if (!CA || g.p.aba324 === ABA) return;
        if (CA.adotar(MV, g.p)) toast('📋 Cópia grande de "' + (g.p.mapaNome || 'outra aba') + '" pronta — Ctrl+V cola aqui.');
      } catch (e) { /* ignora */ }
    };
    window.addEventListener('focus', buscarGrande); document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarGrande(); });
    window.addEventListener('storage', (ev) => { if (ev.key !== LS || !ev.newValue) return; try { const p = JSON.parse(ev.newValue); if (p && p.aba !== ABA && MV._map) toast('📋 ' + ((p.clip && p.clip.foco && p.clip.foco.tipo === 'camada') ? 'Camada' : 'Pasta/aba') + ' "' + ((p.clip && p.clip.nome) || '') + '" copiada em outra aba — na janela Camadas, escolha o destino e Ctrl+V.'); } catch (e) { /* ignora */ } });
    /* colar a estrutura vinda de outra aba: o aviso diz de onde veio */
    const CE = window.Camadas284;
    if (CE && CE.colarEstrutura && !CE._c324) { CE._c324 = true; const ce0 = CE.colarEstrutura; CE.colarEstrutura = function (mv, clip) { const r = ce0.apply(this, arguments); if (clip && clip._outraAba324) toast('📋 Colado de "' + clip._outraAba324 + '" (outra aba).'); return r; }; }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 20000); }
  window.ClipboardEstruturaAbas = { ABA, LS, DBK };
})();
