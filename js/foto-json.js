/* js/foto-json.js — a foto do ambiente COM as informações dela, em .json (window.FotoJson).
 *
 * [304ª] NOVO — pedidos verbatim:
 *  - "Em 'Mapa'->'Fotos', o botão 'Adicionar foto' (que fica no cabeçalho) deve poder carregar .json gerado pelo app. Pegando só a foto
 *    ou fotos contidos nele e as informações sobre aquela foto que o json carrega."
 *  - "Deve ser ter um botão para exportar o json de uma foto específica (já há um botão para download da foto, porém é só a foto sem as
 *    informações nela), assim como tem um botão para exportar um mapa específico ao lado do nome de cada mapa"
 *  - "verificar o Organizar ('Mapa'->'Organizar') para poder copiar/colar não só a foto mais as informações adicionadas a ela."
 *
 * Formato próprio ({ formato: 'catalogacao-foto', versao: 1, fotos: [...], items: [...] }): o registro inteiro da foto (imagem,
 * miniatura, nome, setor, tipo, marcações/orbs, medidas, traços, posição no mapa…) e os patrimônios marcados nela (para a marcação
 * continuar com nome e número em outro aparelho). Lê também os backups do app (mapPhotos / fotosDeAmbiente + items).
 * Ao importar/colar: a foto entra no mapa escolhido como CÓPIA (id novo se já existir), com as informações; a posição no mapa só fica se
 * for o mesmo mapa de onde ela saiu (noutro mapa ela vai para a 📦 Caixa); patrimônio marcado que não existe aqui entra junto.
 * Copiar/colar (Organizar): o pacote vai para a memória, o localStorage (outra aba) e, se der, a área de transferência (texto).
 * Módulo: fotos. Funciona em file:/// (só <script> comum).
 */
(function () {
  'use strict';
  const FORMATO = 'catalogacao-foto';
  const LS = 'fotoCopiada304';
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'ok', duration: d || 3500 }); } catch (e) { /* ignora */ } };
  const nomeArq = (s) => window.AmbientePhotos && AmbientePhotos._nomeArquivo377 ? AmbientePhotos._nomeArquivo377(s, 'foto') : String(s || 'foto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(0, 60) || 'foto';
  const limpar = (f) => { const c = Object.assign({}, f); Object.keys(c).forEach((k) => { if (k[0] === '_') delete c[k]; }); return c; };

  const FotoJson = {
    FORMATO,
    _copia: null,

    /** Pacote de uma ou mais fotos (registros completos do banco) + os patrimônios marcados nelas. */
    async pacote(fotoIds) {
      const fotos = [];
      for (const id of fotoIds) { const f = await DB.getAmbientePhoto(id); if (f) fotos.push(limpar(f)); }
      /* [312ª] o vanishCam é informação da foto: se ela é a foto de uma 📷 Câmera do mapa (map.cameras[].fotoId), os dados do vanishCam
         ficam na câmera — vão junto no .json, nos mesmos campos de uma foto comum (mapaVanishCam / mapaVanishCamProjeto). */
      for (const f of fotos) {
        if (f.mapaVanishCam || f.mapaVanishCamProjeto) continue;
        try { const m = f.ambienteId ? await DB.getMap(f.ambienteId) : null; const c = m && (m.cameras || []).find((x) => x && x.fotoId === f.id); if (c) { if (c.vanishCam) f.mapaVanishCam = c.vanishCam; if (c.vanishCamProjeto) f.mapaVanishCamProjeto = c.vanishCamProjeto; if (c.vanishCamDefinidoEm) f.mapaVanishCamDefinidoEm = c.vanishCamDefinidoEm; } } catch (e) { /* segue */ }
      }
      const idsItens = new Set(); fotos.forEach((f) => (f.orbs || []).forEach((o) => { if (o && o.itemId) idsItens.add(o.itemId); }));
      const items = [];
      for (const id of idsItens) { try { const it = await DB.getItem(id); if (it) items.push(limpar(it)); } catch (e) { /* item sumiu */ } }
      let mapaOrigem = null;
      try { const m = fotos[0] && fotos[0].ambienteId ? await DB.getMap(fotos[0].ambienteId) : null; if (m) mapaOrigem = { id: m.id, nome: m.nome || '' }; } catch (e) { /* segue */ }
      return { formato: FORMATO, versao: 1, exportadoEm: new Date().toISOString(), mapaOrigem, fotos, items };
    },

    /** ⬇️ baixa o .json de uma foto. */
    async exportar(fotoId) {
      const p = await this.pacote([fotoId]);
      if (!p.fotos.length) { toast('Foto não encontrada.', 'warn'); return; }
      const f = p.fotos[0], nome = (f.nome ? nomeArq(f.nome) : 'foto-' + nomeArq(f.id)) + '.json';
      const blob = new Blob([JSON.stringify(p)], { type: 'application/json' });
      if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome);
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
      toast(`⬇️ ${nome} — a foto com ${(f.orbs || []).length} marcação(ões), ${(f.medidas || []).length} medida(s), ${p.items.length} patrimônio(s)${f.mapaVanishCamProjeto || f.mapaVanishCam ? ' e o vanishCam' : ''}`);
    },

    /** Fotos e patrimônios de qualquer .json do app (pacote de foto ou backup). null = não tem foto. */
    ler(j) {
      if (!j || typeof j !== 'object') return null;
      if (j.formato === FORMATO && Array.isArray(j.fotos)) return { fotos: j.fotos, items: j.items || [], mapaOrigem: j.mapaOrigem || null };
      const fotos = [].concat(Array.isArray(j.mapPhotos) ? j.mapPhotos : [], Array.isArray(j.fotosDeAmbiente) ? j.fotosDeAmbiente : []).filter((f) => f && f.dataUrl);
      if (!fotos.length) return null;
      return { fotos, items: Array.isArray(j.items) ? j.items : [], mapaOrigem: null };
    },

    /** Põe as fotos do pacote no mapa `mapId` (cópias), com as informações. Devolve as fotos gravadas. */
    async importar(pac, mapId) {
      const gravadas = []; let itensNovos = 0;
      // patrimônios marcados que não existem aqui entram junto (mesmo id: a marcação continua apontando para eles)
      const precisa = new Set(); pac.fotos.forEach((f) => (f.orbs || []).forEach((o) => { if (o && o.itemId) precisa.add(o.itemId); }));
      for (const it of pac.items || []) {
        if (!it || !it.id || !precisa.has(it.id)) continue;
        let existe = null; try { existe = await DB.getItem(it.id); } catch (e) { /* segue */ }
        if (!existe && DB.putItemRaw) {
          try {
            let mapaDele = null; try { mapaDele = it.ambienteId ? await DB.getMap(it.ambienteId) : null; } catch (e) { /* segue */ }
            const rec = Object.assign({}, it); if (!mapaDele) { rec.ambienteId = mapId; delete rec.mapaX; delete rec.mapaY; delete rec.mapaPiso; }   // o mapa dele não existe aqui: fica neste, sem lugar (📦 Caixa)
            await DB.putItemRaw(rec); itensNovos++;
          } catch (e) { console.warn('[FotoJson] patrimônio', e); }
        }
      }
      for (const f0 of pac.fotos) {
        const f = limpar(f0);
        let ja = null; try { ja = f.id ? await DB.getAmbientePhoto(f.id) : null; } catch (e) { /* segue */ }
        const mesmoMapa = f.ambienteId === mapId;
        const base = Object.assign({}, f, { id: ja || !f.id ? undefined : f.id, ambienteId: mapId });
        if (!mesmoMapa) { base.mapaX = null; base.mapaY = null; base.mapaPiso = null; base.mapaLayerId = null; base.mapaAuto = false; }   // noutro mapa: vai para a 📦 Caixa
        const novo = await DB.addAmbientePhoto(base);
        // o que addAmbientePhoto não guarda (medidas, traços, ordem…) volta por cima, com o id/mapa novos
        const extras = {}; Object.keys(f).forEach((k) => { if (!(k in novo) && !['id', 'ambienteId', 'criadoEm', 'atualizadoEm'].includes(k)) extras[k] = f[k]; });
        if (!mesmoMapa) delete extras.mapaAuto;
        const fin = Object.keys(extras).length ? await DB.saveAmbientePhoto(Object.assign({}, novo, extras)) : novo;
        gravadas.push(fin);
      }
      try { window.OrganizeView && OrganizeView.invalidate && OrganizeView.invalidate(); } catch (e) { /* ignora */ }
      return { fotos: gravadas, itensNovos };
    },

    /** Lê um File .json e importa no mapa. */
    async importarArquivo(file, mapId) {
      let j; try { j = JSON.parse(await file.text()); } catch (e) { toast(file.name + ': não é um .json válido.', 'danger'); return null; }
      const pac = this.ler(j);
      if (!pac) { toast(file.name + ': não tem foto do ambiente (o .json precisa ser gerado pelo app).', 'warn', 5000); return null; }
      const r = await this.importar(pac, mapId);
      const nOrbs = r.fotos.reduce((s, f) => s + (f.orbs || []).length, 0), nMed = r.fotos.reduce((s, f) => s + (f.medidas || []).length, 0);
      toast(`📥 ${file.name}: ${r.fotos.length} foto(s) com ${nOrbs} marcação(ões) e ${nMed} medida(s)${r.itensNovos ? ` · ${r.itensNovos} patrimônio(s) marcado(s) entraram junto` : ''}`, 'ok', 5000);
      return r;
    },

    // ───────────── copiar / colar (Organizar) ─────────────
    async copiar(fotoIds) {
      const p = await this.pacote(fotoIds); if (!p.fotos.length) return;
      p.t = Date.now(); this._copia = p;
      try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) { /* foto grande demais para o localStorage: fica só nesta aba */ }
      try { if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(JSON.stringify(p)); } catch (e) { /* sem permissão: segue */ }
      const f = p.fotos[0];
      toast(`📋 Foto "${f.nome || '(sem nome)'}" copiada com as informações (${(f.orbs || []).length} marcação(ões), ${(f.medidas || []).length} medida(s)) — 📥 no cartão do mapa para colar.`, 'ok', 4500);
      document.documentElement.classList.add('tem-foto-copiada304');
    },
    copiada() {
      let ls = null; try { const t = localStorage.getItem(LS); ls = t ? JSON.parse(t) : null; } catch (e) { /* ignora */ }
      const m = this._copia; if (!ls) return m; if (!m) return ls; return (ls.t || 0) > (m.t || 0) ? ls : m;
    },
    async colar(mapId) {
      const p = this.copiada(); if (!p || !p.fotos || !p.fotos.length) { toast('Nenhuma foto copiada ainda (📋 numa foto do Organizar).', 'warn'); return null; }
      const r = await this.importar(p, mapId);
      toast(`📥 ${r.fotos.length} foto(s) colada(s) com as informações${r.itensNovos ? ` · ${r.itensNovos} patrimônio(s) entraram junto` : ''}.`);
      return r;
    },
  };

  /* Organizar: 📋 (copiar a foto) e 📥 (colar no mapa) — um ouvinte só, para os dois modos (Cartões e Grade) */
  document.addEventListener('click', async (e) => {
    const cp = e.target.closest && e.target.closest('.organize-foto-copiar304');
    const cl = !cp && e.target.closest && e.target.closest('.organize-colar-foto304');
    if (!cp && !cl) return;
    e.preventDefault(); e.stopPropagation();
    if (cp) { await FotoJson.copiar([cp.dataset.fotoId]); return; }
    const OV = window.OrganizeView;
    if (OV && (OV._pendingActions || []).length) { toast('Aplique (ou descarte) as alterações pendentes do Organizar antes de colar.', 'warn', 4500); return; }
    const r = await FotoJson.colar(cl.dataset.mapId);
    if (r && OV && OV.reload) { try { OV._dirty = true; await OV.reload(); } catch (er) { /* ignora */ } }
  }, true);
  try { if (localStorage.getItem(LS)) document.documentElement.classList.add('tem-foto-copiada304'); } catch (e) { /* ignora */ }

  window.FotoJson = FotoJson;
})();
