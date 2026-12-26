/* js/rodape-blocos-365.js — [365ª rodada, lote 9] BLOCOS DE CONSTRUÇÃO NO RODAPÉ E MAIS MATERIAIS DE BLOCO (window.RodapeBlocos365)
 *
 * Pedido literal (365ª): "Deve aparecer como opções, além das que já tem para trocar entre os botões do rodapé, alguma ferramenta para tirar
 * blocos do mundo e os próprios tipos de blocos de construção devem poder ser colocados ali. Faça mais tipos de blocos, pesquise sobre
 * materiais e implemente como opção de blocos com suas características visuais também. Por exemplo, os metais com polidez ou anodização,
 * superfícies ásperas ou rugosas etc."
 *
 * • Rodapé do Ver em 3D: na janela "🎒 Trocar o botão do rodapé" entram "⛏️ Tirar bloco" (o Escavar: tira o bloco na mira) e um botão por
 *   material de bloco ("bloco:<material>"): clicar nele escolhe o material e liga o 🟫 Aterrar (colocar bloco).
 * • Materiais novos (pesquisa: assets/pesquisas/…-365-lote9.md — PBR metal/roughness): cada um com cor de base, metalness, roughness e uma
 *   textura procedural que mostra o acabamento:
 *     aço inox polido (espelhado, roughness 0,08), aço escovado (riscos numa direção, 0,35), alumínio anodizado azul / preto / vermelho
 *     / dourado (cor dentro da camada de óxido, acetinado 0,3–0,4), cobre e latão polidos, ferro fundido (áspero 0,85, granulado),
 *     aço corten (ferrugem estável), concreto aparente (poros, 0,95), granito polido (salpicado, 0,15), mármore (veios, 0,2),
 *     borracha (fosca, 0,95), vidro fosco (translúcido).
 *   Os blocos de cada material continuam numa malha fundida só (js/blocos-natureza.js), agora com o material do acabamento.
 */
(function () {
  'use strict';
  if (window.RodapeBlocos365) return;
  const NOVOS = {
    aco_polido: { nome: 'Aço inox polido', ic: '🪞', cor: '#d9dde2', acab: { metal: 1, rug: 0.08, tex: 'polido' }, nat: 'metal polido: reflete como espelho, estável' },
    aco_escovado: { nome: 'Aço escovado', ic: '🔩', cor: '#b9bec5', acab: { metal: 1, rug: 0.35, tex: 'escovado' }, nat: 'riscos finos numa direção (escovado)' },
    anod_azul: { nome: 'Alumínio anodizado azul', ic: '🟦', cor: '#2f6fd6', acab: { metal: 0.85, rug: 0.32, tex: 'anodizado' }, nat: 'camada de óxido colorida: acetinado, não descasca' },
    anod_preto: { nome: 'Alumínio anodizado preto', ic: '⬛', cor: '#26282c', acab: { metal: 0.8, rug: 0.38, tex: 'anodizado' }, nat: 'anodizado preto fosco-acetinado' },
    anod_vermelho: { nome: 'Alumínio anodizado vermelho', ic: '🟥', cor: '#c4232e', acab: { metal: 0.85, rug: 0.32, tex: 'anodizado' }, nat: 'anodizado vermelho' },
    anod_dourado: { nome: 'Alumínio anodizado dourado', ic: '🟨', cor: '#d4a63a', acab: { metal: 0.9, rug: 0.3, tex: 'anodizado' }, nat: 'anodizado dourado (champanhe)' },
    cobre: { nome: 'Cobre polido', ic: '🟧', cor: '#c8754a', acab: { metal: 1, rug: 0.18, tex: 'polido' }, nat: 'polido; com o tempo escureceria (pátina)' },
    latao: { nome: 'Latão polido', ic: '🎺', cor: '#d6b45a', acab: { metal: 1, rug: 0.16, tex: 'polido' }, nat: 'liga de cobre e zinco, brilho dourado' },
    ferro_fundido: { nome: 'Ferro fundido', ic: '⚙️', cor: '#4a4c50', acab: { metal: 0.75, rug: 0.85, tex: 'aspero' }, nat: 'áspero, granulado de fundição' },
    corten: { nome: 'Aço corten', ic: '🟫', cor: '#8e4a26', acab: { metal: 0.35, rug: 0.9, tex: 'ferrugem' }, nat: 'ferrugem estável que protege o aço' },
    concreto: { nome: 'Concreto aparente', ic: '🧊', cor: '#9a9a96', acab: { metal: 0, rug: 0.95, tex: 'concreto' }, nat: 'rugoso, com poros e marcas de fôrma' },
    granito: { nome: 'Granito polido', ic: '⚫', cor: '#5b5a5c', acab: { metal: 0, rug: 0.15, tex: 'granito' }, nat: 'pedra polida salpicada (quartzo, feldspato, mica)' },
    marmore: { nome: 'Mármore', ic: '⚪', cor: '#e9e6e1', acab: { metal: 0, rug: 0.22, tex: 'marmore' }, nat: 'branco com veios cinzentos, polido' },
    borracha: { nome: 'Borracha', ic: '◼️', cor: '#1d1d1f', acab: { metal: 0, rug: 0.96, tex: 'liso' }, nat: 'fosca, não reflete' },
    vidro_fosco: { nome: 'Vidro fosco', ic: '🧊', cor: '#cfe3ea', acab: { metal: 0, rug: 0.55, tex: 'fosco', alfa: 0.55 }, nat: 'translúcido, jateado' },
    /* [374ª C] "deve ter não somente o vidro fosco, mas também o vidro (que não é o fosco)" — vidro comum: transparente, liso e com reflexo leve */
    vidro: { nome: 'Vidro', ic: '🔷', cor: '#d6eef5', acab: { metal: 0, rug: 0.05, tex: 'liso', alfa: 0.22 }, nat: 'transparente e liso (dá para ver o que está atrás)' },
  };
  function instalarMats() {
    const BN = window.BlocosNatureza346; if (!BN || !BN.MATS) return false; if (BN._m365) return true; BN._m365 = true;
    Object.keys(NOVOS).forEach((k) => { if (!BN.MATS[k]) BN.MATS[k] = NOVOS[k]; if (Array.isArray(BN.ORDEM) && BN.ORDEM.indexOf(k) < 0) BN.ORDEM.push(k); });
    return true;
  }

  /* ---------- texturas procedurais (canvas) por acabamento ---------- */
  const TEX = {};
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function textura(T, tipo, cor) {
    const k = tipo + '|' + cor; if (TEX[k]) return TEX[k];
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rnd(tipo.length * 977 + cor.length);
    g.fillStyle = cor; g.fillRect(0, 0, S, S);
    const pontos = (n, a, b, al, cl) => { for (let i = 0; i < n; i++) { g.fillStyle = cl(R()); g.globalAlpha = al; const r = a + R() * (b - a); g.beginPath(); g.arc(R() * S, R() * S, r, 0, 7); g.fill(); } g.globalAlpha = 1; };
    if (tipo === 'escovado') { for (let y = 0; y < S; y++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,' + (0.04 + R() * 0.1) + ')' : 'rgba(0,0,0,' + (0.03 + R() * 0.08) + ')'; g.fillRect(0, y, S, 1); } }
    else if (tipo === 'polido') { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    else if (tipo === 'anodizado') { pontos(1800, 0.4, 1, 0.12, (v) => (v < 0.5 ? '#ffffff' : '#000000')); const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    else if (tipo === 'aspero') { pontos(5000, 0.5, 1.6, 0.35, (v) => (v < 0.5 ? '#2c2d30' : '#6d7075')); }
    else if (tipo === 'ferrugem') { pontos(2600, 1, 5, 0.35, (v) => (v < 0.33 ? '#6b3417' : v < 0.66 ? '#a85a2a' : '#c27a3c')); pontos(400, 3, 10, 0.18, () => '#3c1e0e'); }
    else if (tipo === 'concreto') { pontos(4000, 0.4, 1.4, 0.4, (v) => (v < 0.5 ? '#7b7b77' : '#b3b3ae')); pontos(160, 0.8, 2.4, 0.7, () => '#4a4a47'); g.strokeStyle = 'rgba(60,60,58,.25)'; g.lineWidth = 1; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(0, i * S / 3); g.lineTo(S, i * S / 3); g.stroke(); } }
    else if (tipo === 'granito') { pontos(3500, 0.6, 2.2, 0.85, (v) => (v < 0.4 ? '#1f1f21' : v < 0.75 ? '#8d8a88' : v < 0.93 ? '#c9c2bb' : '#b46f5e')); }
    else if (tipo === 'marmore') { for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(110,110,118,' + (0.15 + R() * 0.3) + ')'; g.lineWidth = 0.6 + R() * 2.2; g.beginPath(); let x = R() * S, y = 0; g.moveTo(x, y); while (y < S) { x += (R() - 0.5) * 26; y += 8 + R() * 18; g.lineTo(x, y); } g.stroke(); } }
    else if (tipo === 'fosco') { pontos(3000, 0.4, 1.2, 0.15, () => '#ffffff'); }
    const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 8; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    TEX[k] = tx; return tx;
  }
  /* material da malha fundida dos blocos de um material (js/blocos-natureza.js, buildAll): a cor já vem na textura do acabamento
     (sem texturas: só a cor, com o mesmo metalness/roughness) */
  function materialBloco(T, mat, semTex) {
    const M = (window.BlocosNatureza346 && BlocosNatureza346.MATS[mat]) || {}, a = M.acab || {}, cor = M.cor || '#999999';
    const o = { color: semTex ? cor : '#ffffff', metalness: a.metal != null ? a.metal : 0, roughness: a.rug != null ? a.rug : 0.8 };
    if (!semTex) o.map = textura(T, a.tex || 'liso', cor);
    if (a.alfa) { o.transparent = true; o.opacity = a.alfa; o.depthWrite = false; }
    const m = new T.MeshStandardMaterial(o); if (a.metal > 0.5) m.envMapIntensity = 1.1; m.userData.acab365 = mat;
    return m;
  }
  /* ícone (amostra de cor) para o rodapé e a janela de troca */
  function icone(k) { const M = (window.BlocosNatureza346 && BlocosNatureza346.MATS[k]); if (!M) return ''; const cor = M.topo || M.cor; return '<span style="display:inline-block;width:20px;height:20px;border-radius:4px;background:' + cor + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)' + (M.acab && M.acab.metal > 0.5 ? ',inset -6px -6px 10px rgba(255,255,255,.35)' : '') + '"></span>'; }

  /* ---------- rodapé: bloco:<material> e ⛏️ tirar bloco ---------- */
  function instalarRodape() {
    const V = window.View3D; if (!V || !V._hotbarDefExtra || !V._ativarSlotRodape) return false; if (V._rb365) return true; V._rb365 = true;
    const de0 = V._hotbarDefExtra, at0 = V._ativarSlotRodape;
    V._hotbarDefExtra = function (id) {
      const s = String(id);
      if (s === 'escavar365') return { id, extra: true, tool: 'escavar', icon: '⛏️', label: 'Tirar bloco' };
      if (s.indexOf('bloco:') === 0) { const k = s.slice(6), M = window.BlocosNatureza346 && BlocosNatureza346.MATS[k]; return M ? { id, extra: true, tool: 'aterrar', blocoMat: k, icon: icone(k) || M.ic, label: M.nome } : null; }
      return de0.apply(this, arguments);
    };
    V._ativarSlotRodape = function (id) {
      const s = String(id);
      if (s === 'escavar365') { this._selectBuildTool(this._buildTool === 'escavar' ? null : 'escavar'); return; }
      if (s.indexOf('bloco:') === 0) { const k = s.slice(6); Promise.resolve(window.MapConfig && MapConfig.set({ blocoMaterial346: k })).then(() => { if (this._buildTool !== 'aterrar') this._selectBuildTool('aterrar'); else this._renderHotbar(); }); return; }
      return at0.apply(this, arguments);
    };
    /* o botão do bloco fica aceso quando o Aterrar está ativo com aquele material */
    const hh0 = V._hotbarBtnHtml;
    V._hotbarBtnHtml = function (slot) {
      let h = hh0.apply(this, arguments);
      if (slot && slot.blocoMat) { const on = this._buildTool === 'aterrar' && (window.MapConfig && MapConfig._cache && MapConfig._cache.blocoMaterial346) === slot.blocoMat; h = h.replace('class="v3d-hotbar-slot', 'class="v3d-hotbar-slot' + (on ? ' active' : '')).replace(/ active([^"]*) active/, ' active$1'); }
      if (slot && slot.id === 'escavar365' && this._buildTool === 'escavar') h = h.replace('class="v3d-hotbar-slot', 'class="v3d-hotbar-slot active');
      return h;
    };
    return true;
  }
  let n = 0; const iv = setInterval(() => { const a = instalarMats(), b = instalarRodape(); if ((a && b) || ++n > 600) clearInterval(iv); }, 200);
  window.RodapeBlocos365 = { NOVOS, materialBloco, textura, icone };
})();
