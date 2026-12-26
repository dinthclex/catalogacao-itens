/* js/objetos-363d.js — [363ª, lote D] DESTAQUE DO QUE ACABOU DE ENTRAR NO PAINEL + CAMPOS ESMAECIDOS (window.Destaque363).
 *
 * Pedidos (verbatim):
 *  • "Ao clicar nos botões '+ Volume', '+ Abertura' ou '+ Projeção' deve aparecer um destaque visual temporário na seção que acabou de ser
 *    inserida. O destaque aparece e, depois, some para saber que uma alteração aconteceu ali. Implemente essas ideias no objeto Viga também.
 *    e em outros objetos que tenham esse tipo de botão para adicionar (como '+ Volume', '+ Abertura' ou '+ Projeção', '+ Recorte' etc)."
 *  • "ao desativar a opção 'Reentrância neste lado', a lista de volumes adicionados, o botão '+ Volume' e o botão 'Copiar para os 4 lados'
 *    devem ficar desabilitados e esmaecidos."
 *
 * Como funciona:
 *  • Destaque363.marcar(el | () => el): quando o elemento existe (espera até ~1,5 s pela remontagem do painel), rola até ele e acende um
 *    contorno amarelo que some em 1,8 s.
 *  • Qualquer botão de acrescentar dentro de uma janela de propriedades (texto começando com "+" ou "＋", ou data-pvi-add / data-add): antes
 *    do clique guarda o que havia no painel (linhas com data-id e blocos de lista); depois da remontagem destaca o que é novo. Se não der para
 *    saber o que é novo, destaca a seção do botão.
 *  • .pvi363-off: esmaece e desliga tudo o que estiver dentro (campos, botões, listas).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Destaque363) return;
  const css = document.createElement('style');
  css.id = 'destaque363-css';
  css.textContent = ''
    + '.pvi363-off{opacity:.45;pointer-events:none;filter:grayscale(.35)}'
    + '.pvi363-off input,.pvi363-off select,.pvi363-off button,.pvi363-off textarea{cursor:not-allowed}'
    + '@keyframes dest363{0%{box-shadow:0 0 0 3px rgba(250,204,21,.95),0 0 14px rgba(250,204,21,.65);background-color:rgba(250,204,21,.16)}70%{box-shadow:0 0 0 2px rgba(250,204,21,.55),0 0 8px rgba(250,204,21,.25);background-color:rgba(250,204,21,.06)}100%{box-shadow:0 0 0 0 rgba(250,204,21,0);background-color:transparent}}'
    + '.dest363{animation:dest363 1.8s ease-out 1;border-radius:6px}';
  (document.head || document.documentElement).appendChild(css);

  function acender(el) {
    if (!el || !el.isConnected) return false;
    el.classList.remove('dest363'); void el.offsetWidth; el.classList.add('dest363');
    try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignora */ }
    setTimeout(() => el.classList.remove('dest363'), 1900);
    return true;
  }
  /** el pode ser elemento ou função que o devolve (o painel costuma remontar depois do clique). */
  function marcar(el) {
    let n = 0;
    const tentar = () => { const e = typeof el === 'function' ? el() : el; if (acender(e)) return; if (++n < 15) setTimeout(tentar, 100); };
    setTimeout(tentar, 60);
  }

  /* ───── genérico: botões "+ …" nas janelas de propriedades ───── */
  const PAINEL = '.map2d-props-panel, .obj-props-panel, .map-panel, [data-panel-type]';
  const ehAdd = (b) => { if (!b || b.disabled) return false; if (b.hasAttribute('data-pvi-add') || b.hasAttribute('data-add')) return true; const t = String(b.textContent || '').trim(); return /^[+＋➕]/.test(t); };
  const chaves = (raiz) => { const s = new Set(); raiz.querySelectorAll('[data-id]').forEach((e) => s.add(e.tagName + '|' + e.getAttribute('data-id'))); return s; };
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('button'); if (!ehAdd(b)) return;
    if (b.hasAttribute('data-pvi-add')) return;   /* as listas do Pilar/Viga já marcam o item novo pelo id (od-pilar-viga-itens.js) */
    const painel = b.closest(PAINEL); if (!painel) return;
    const antes = chaves(painel), sec = b.closest('.map-panel-section'), titulo = sec && sec.querySelector('.map-panel-section-title') ? sec.querySelector('.map-panel-section-title').textContent : null;
    const rot = String(b.textContent || '').trim();
    setTimeout(() => {
      const p = painel.isConnected ? painel : document.querySelector(PAINEL); if (!p) return;
      const novos = []; p.querySelectorAll('[data-id]').forEach((el) => { if (!antes.has(el.tagName + '|' + el.getAttribute('data-id'))) novos.push(el); });
      const fora = novos.filter((el) => !novos.some((o) => o !== el && o.contains(el)));
      if (fora.length) { acender(fora[fora.length - 1]); return; }
      /* sem ids: a seção do mesmo título (o painel pode ter sido remontado) ou o próprio botão */
      let alvo = null;
      if (titulo) p.querySelectorAll('.map-panel-section-title').forEach((t) => { if (!alvo && t.textContent === titulo) alvo = t.closest('.map-panel-section'); });
      if (!alvo) p.querySelectorAll('button').forEach((x) => { if (!alvo && String(x.textContent || '').trim() === rot) alvo = x.parentElement; });
      acender(alvo);
    }, 260);
  }, true);

  window.Destaque363 = { marcar, acender };
})();

/* ═════════════ [363ª D] MAÇANETA ANIMADA AO ABRIR E AO FECHAR A PORTA ═════════════
 * Pedido: "Ao abrir e fechar qualquer porta, tendo maçaneta em pelo menos um dos lados, deve ter as animações da maçaneta ao abrir e ao fechar a
 * porta." — quando uma porta muda de fechada para aberta (ou volta), as alavancas dos dois lados descem ~40° e voltam (0,55 s); bolas e
 * fechaduras cilíndricas giram ~60° no próprio eixo. As peças vêm marcadas com o pivô (userData.piv363, portas-macaneta-grade.js). */
(function () {
  'use strict';
  const estado = new Map();   /* id da porta → aberta? */
  const anim = new Map();     /* mesh → { t0, pos, rot, quat, eixo, piv, sinal } */
  function pecas(folha) { const out = []; if (!folha || !folha.traverse) return out; folha.traverse((m) => { if (m.isMesh && m.userData && m.userData.piv363) out.push(m); }); return out; }
  function disparar(eng, el) {
    const rt = eng && eng._doorRuntime && eng._doorRuntime.get(el.id); if (!rt) return;
    const T = eng.THREE, fs = [rt.leafMesh, rt.folha2 && (rt.folha2.mesh || rt.folha2), rt.folha2_265 && rt.folha2_265.mesh].filter(Boolean);
    fs.forEach((f) => pecas(f).forEach((m) => {
      const pv = m.userData.piv363; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      m.updateMatrix(); const c = m.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(m.matrix);
      const z0 = Math.abs(c.z - pv.zb) < Math.abs(c.z - pv.za) ? pv.zb : pv.za; if (Math.abs(c.z - z0) < 0.012) return;   /* roseta/espelho: não giram */
      const a0 = anim.get(m); const base = a0 ? a0.base : { pos: m.position.clone(), quat: m.quaternion.clone() };
      anim.set(m, { t0: performance.now(), base, piv: new T.Vector3(pv.x, pv.y, 0), giro: pv.giro, T });
    }));
    iniciar();
  }
  function passo() {
    if (anim.size) {
      const agora = performance.now();
      anim.forEach((a, m) => {
        const T = a.T, t = Math.min(1, (agora - a.t0) / 550), f = t < 0.35 ? t / 0.35 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4, ang = (a.giro === 'bola' ? 1.05 : 0.7) * Math.sin(f * Math.PI / 2);
        /* as alavancas apontam para a dobradiça; girar em volta de z (normal da folha) pelo eixo da maçaneta: a ponta desce */
        const sinal = m.userData.piv363.sinal375 ? m.userData.piv363.sinal375 : a.giro === 'bola' ? 1 : (a.base.pos.x > a.piv.x + 1e-4 ? -1 : a.base.pos.x < a.piv.x - 1e-4 ? 1 : (m.userData.piv363.hingeSinal || -1));
        const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), sinal * ang);
        m.position.copy(a.base.pos).sub(a.piv).applyQuaternion(q).add(a.piv); m.quaternion.copy(q).multiply(a.base.quat);
        if (t >= 1) { m.position.copy(a.base.pos); m.quaternion.copy(a.base.quat); anim.delete(m); }
      });
    }
    if (anim.size) requestAnimationFrame(passo); else rodando = false;
  }
  let rodando = false; const iniciar = () => { if (!rodando) { rodando = true; requestAnimationFrame(passo); } };   /* só roda enquanto há maçaneta se mexendo */
  setInterval(() => {
    const V = window.View3D, eng = V && V._engine; if (!eng || !V._container || !V._container.isConnected || !V._map) return;
    (V._map.portas || []).forEach((el) => { if (!el || !el.id) return; const ab = !!el.aberta || (+el.anguloAbertura || 0) > 1, ant = estado.get(el.id); estado.set(el.id, ab); if (ant !== undefined && ant !== ab) disparar(eng, el); });
  }, 90);
  window.MacanetaAnim363 = { disparar, anim };
})();

/* ═════════════ [363ª D] PC NO MODO EDIÇÃO: JANELA DE PROPRIEDADES DO PC E DAS PEÇAS ═════════════
 * Pedido: "Sobre o objeto PC (todos eles), no 'Ver em 3D', no 'Modo Edição', não está sendo possível acessar a janela de propriedades deles, nem
 * dos objetos dele (fonte, painel frontal, etc)."
 * Causa: no Modo Edição o clique ia para o simulador de PC (PCSim3D.trataClique3D) — botão POWER, tampa, peças, portas — e o simulador sempre
 * "tratava" o clique, então a janela de propriedades nunca abria.
 * Agora, no Modo Edição: 1 clique abre a janela de propriedades do aparelho e, se a mira está numa peça (fonte, painel frontal, placa, memória,
 * tampa, porta…), um cartão da peça (o que é, modelo, estado, botões "Tirar/agir", "🔧 Bancada"). 2 cliques seguidos no mesmo ponto fazem a ação
 * de sempre (ligar, tirar a tampa, tirar a peça). No Modo Navegação nada muda. */
(function () {
  'use strict';
  const NOMES = { psu: '🔌 Fonte (PSU)', placaMae: '🟩 Placa-mãe', cpu: '🧠 Processador (CPU)', ram: '▤ Memória RAM', gpu: '🎮 Placa de vídeo', cooler: '🌀 Cooler', armaz: '💽 Armazenamento', sata: '💽 Disco SATA', m2: '💽 SSD M.2', painelFrontal: '🔘 Painel frontal', espelho: '🔲 Espelho traseiro (I/O)', fan: '🌀 Ventoinha', optico: '📀 Unidade óptica', rede: '🌐 Placa de rede', wifi: '📶 Placa Wi-Fi' };
  function nomeParte(p) {
    if (!p) return null;
    if (p === 'power') return '⏻ Botão POWER'; if (p === 'tampa') return '▭ Tampa lateral'; if (p === 'chavePsu') return '🔌 Chave da fonte (I/O)'; if (p === 'traseira') return '🔙 Traseira do gabinete'; if (p === 'tela') return '🖥️ Tela'; if (p === 'botaoMonitor') return '⏻ Botão do monitor'; if (p === 'shroud') return '▭ Cobertura da fonte';
    if (p.indexOf('porta:') === 0) return '🔌 Porta ' + p.slice(6).toUpperCase();
    if (p.indexOf('peca:') === 0) { const [, fam, sl] = p.split(':'); return (NOMES[fam] || fam) + (+sl ? ' #' + (+sl + 1) : ''); }
    if (p.indexOf('optico:') === 0) return NOMES.optico; if (p.indexOf('antena') === 0) return '📶 Antena Wi-Fi'; if (p.indexOf('tampaSlot:') === 0 || p.indexOf('vaoSlot:') === 0) return '▯ Tampa de slot de expansão';
    return p;
  }
  function modeloDaPeca(ent, p) {
    try { if (!p || p.indexOf('peca:') !== 0) return null; const [, fam, sl] = p.split(':'), d = PCSim.dadosPC(ent), id = Array.isArray(d.pecas[fam]) ? d.pecas[fam][+sl] : d.pecas[fam]; if (!id) return null; const it = PCCatalogo.get(fam === 'm2' || fam === 'sata' ? 'armaz' : fam, id); return (it && it.rotulo) || id; } catch (e) { return null; }
  }
  function cartao(V, ent, parte, agir) {
    const c = V && V._container; if (!c) return; let k = c.querySelector('#pc363-peca'); if (k) k.remove();
    if (!parte) return;
    k = document.createElement('div'); k.id = 'pc363-peca'; k.className = 'so3d362';
    k.style.cssText = 'position:absolute;right:14px;top:96px;z-index:70;background:rgba(15,23,42,.94);color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:8px 10px;font:12.5px system-ui,sans-serif;max-width:320px;box-shadow:0 6px 22px rgba(0,0,0,.4)';
    const mod = modeloDaPeca(ent, parte), d = (() => { try { return PCSim.dadosPC(ent); } catch (e) { return null; } })();
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
    k.innerHTML = '<div style="display:flex;gap:6px;align-items:center"><b style="flex:1">' + esc(nomeParte(parte)) + '</b><button type="button" data-a="x" class="icon-btn sm" title="Fechar">✕</button></div>'
      + '<div style="opacity:.8;margin:2px 0 6px">de: ' + esc(ent.nome || ent.tipo) + '</div>'
      + (mod ? '<div><span style="opacity:.75">Modelo:</span> ' + esc(mod) + '</div>' : '')
      + (d ? '<div style="opacity:.8">Tampa ' + (d.tampaAberta ? 'aberta' : 'fechada') + ' · ' + (ent.pc && ent.pc.ligado ? 'ligado' : 'desligado') + '</div>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" data-a="agir" title="O mesmo que dois cliques na peça">⚙️ Agir (' + (parte.indexOf('peca:') === 0 ? 'tirar a peça' : parte === 'power' ? 'ligar/desligar' : parte === 'tampa' ? 'tirar/pôr a tampa' : parte.indexOf('porta:') === 0 ? 'levar um cabo' : 'usar') + ')</button>'
      + (d ? '<button type="button" class="btn sm secondary" data-a="bancada">🔧 Bancada</button>' : '') + '</div>'
      + '<div style="opacity:.65;font-size:11px;margin-top:4px">Modo Edição: 1 clique = propriedades · 2 cliques = ação</div>';
    ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => k.addEventListener(ev, (e) => e.stopPropagation()));
    k.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); const a = b.dataset.a; if (a === 'x') k.remove(); else if (a === 'agir') { agir(); k.remove(); } else if (a === 'bancada' && window.PCSimUI) PCSimUI.abrirBancada(ent.id, V); });
    c.appendChild(k);
  }
  (function gancho(n) {
    const P = window.PCSim3D; if (!P || !P.trataClique3D) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } if (P._ed363) return; P._ed363 = true;
    const orig = P.trataClique3D.bind(P);
    P.trataClique3D = function (chave, ent, ctx) {
      if (!(ctx && ctx.modoEdicao) || ctx.tecla || !ent || this._mao) return orig(chave, ent, ctx);
      let cl = null; try { cl = PCSim.classeDe(chave); } catch (e) { cl = null; }
      if (!cl || cl === 'tomada' || cl === 'rede' || cl === 'infra') return orig(chave, ent, ctx);
      const V = (ctx && ctx.view3d) || window.View3D; if (!V || !V._engine) return orig(chave, ent, ctx);
      let parte = null; try { const rt = V._engine._pcRuntime && V._engine._pcRuntime.get(ent.id); const h = rt ? this.parteSob(rt, this.raioDaView(V)) : null; parte = h && h.parte; } catch (e) { parte = null; }
      const chaveDc = ent.id + ':' + (parte || 'corpo');
      if (V._hardwareConfirmaDuploClique && V._hardwareConfirmaDuploClique(chaveDc)) return orig(chave, ent, ctx);   /* 2º clique: a ação de sempre */
      try { V._openObjectProperties3D(ent); } catch (e) { console.warn('[363] propriedades do PC', e); }
      cartao(V, ent, parte, () => { try { orig(chave, ent, Object.assign({}, ctx, { modoEdicao: false })); } catch (e) { /* ignora */ } });
      return true;
    };
  })(0);
  window.PC363 = { nomeParte };
})();

/* ═════════════ [363ª D] NOVO OBJETO: "PC por descrição" ═════════════
 * Pedido: "Sobre os objetos PC (Gabinete), deve ter um recurso, um objeto à parte, que é por descrição. Por exemplo, poder definir que tem 4 portas
 * USB atrás e 2 na frente, 1 display port, uma serial (DB-9), placa de vídeo offboard, placa de rede offboard, placa de rede sem fio offboard,
 * painel frontal, fonte etc."
 * Um gabinete torre montado a partir da descrição: cada número/checkbox do painel vira peça no modelo (portas no espelho traseiro e no painel
 * frontal, placas nos slots de expansão com os conectores no suporte, fonte com ventoinha, entrada IEC e chave). Nada solto: tudo sai das faces
 * do gabinete. Medidas: torre mATX 18 × 38 × 36 cm (editáveis pela Largura/Altura/Profundidade). */
(function () {
  'use strict';
  const PAD = { usbTras: 4, usbFrente: 2, usbC: 0, dp: 1, hdmi: 1, vga: 1, dvi: 0, serial: 1, paralela: 0, ps2: 1, rj45: 1, audio: 3, gpu: false, gpuSaidas: 'hdmi+dp', redeOff: false, wifiOff: false, painelFrontal: true, fonte: true, fonteBaixo: true, optico: false, cor: '#1d1f23' };
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cfg = (o) => Object.assign({}, PAD, (o && o.desc363) || {});
  function build(P, c) {
    const { K, W, H, D, obj } = c, s = cfg(obj), corpo = K.pintado(s.cor), preto = K.plastico(0x111214, 0.6), metal = K.metal(0xb9bec4, 0.35), azul = K.plastico(0x1d4ed8, 0.5), amarelo = K.plastico(0xd4a017, 0.5), verde = K.plastico(0x2e7d32, 0.5);
    const e = 0.0008, zT = -D / 2, zF = D / 2;   /* traseira em −z, frente em +z */
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { tinta: true });
    /* pés */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => P.cil(0.012, 0.014, 0.012, sx * (W / 2 - 0.0125), 0.0061, sz * (D / 2 - 0.03), preto, { seg: 12 }));
    /* ── traseira: espelho de I/O (placa-mãe), slots de expansão, fonte ── */
    /* [378ª] no desktop compacto (10 × 30 cm) a chapa da fonte ATX de 15 cm passava 5 cm da lateral e os 7 slots iam até 2 cm abaixo do fundo: fonte TFX
       (8,8 × 6,5 cm) e só os slots que cabem entre a fonte e o espelho */
    const fL = Math.min(0.15, W - 0.012), fA = W < 0.15 ? 0.065 : 0.086, kF = fA / 0.086, fy = s.fonteBaixo ? 0.007 + fA / 2 : H - 0.007 - fA / 2, ioY0 = s.fonteBaixo ? H - 0.06 : Math.max(H - 0.15, 0.176), ioX = -W / 2 + 0.045;
    P.caixa(0.16 * 0 + 0.045, 0.16, 0.002, ioX, ioY0 - 0.08, zT - 0.001, metal);   /* espelho (I/O shield) 4,5 × 16 cm */
    const porta = (w, h, d, x, y, m, borda) => { P.caixa(w + 0.002, h + 0.002, 0.003, x, y, zT - 0.0015, borda || preto); P.caixa(w, h, 0.002, x, y, zT - 0.0035, m); };
    let y = ioY0 - 0.012; const linha = (hgt) => { const yy = y - hgt / 2; y -= hgt + 0.006; return yy; };
    for (let i = 0; i < Math.min(2, s.ps2); i++) { const yy = linha(0.014); P.cil(0.0065, 0.0065, 0.003, ioX, yy, zT - 0.003, i ? verde : K.plastico(0x6b21a8, 0.5), { rx: Math.PI / 2, seg: 14 }); }
    if (s.serial) for (let i = 0; i < Math.min(2, s.serial); i++) { const yy = linha(0.012); porta(0.031, 0.011, 0.003, ioX, yy, K.plastico(0x0e7490, 0.5), metal); }
    if (s.paralela) { const yy = linha(0.012); porta(0.04, 0.011, 0.003, ioX, yy, K.plastico(0xbe185d, 0.5), metal); }
    if (s.vga) { const yy = linha(0.012); porta(0.031, 0.011, 0.003, ioX, yy, azul, metal); }
    if (s.dvi) { const yy = linha(0.012); porta(0.037, 0.011, 0.003, ioX, yy, K.plastico(0xf3f4f6, 0.5), metal); }
    for (let i = 0; i < s.hdmi; i++) { const yy = linha(0.006); porta(0.015, 0.0055, 0.003, ioX, yy, preto, metal); }
    for (let i = 0; i < s.dp; i++) { const yy = linha(0.006); porta(0.016, 0.0055, 0.003, ioX, yy, preto, metal); }
    const usbT = cl(Math.round(num(s.usbTras, 4)), 0, 12); for (let i = 0; i < usbT; i += 2) { const yy = linha(0.015); [0, 1].forEach((k) => { if (i + k < usbT) porta(0.0125, 0.005, 0.003, ioX, yy - 0.0035 + k * 0.0075, i < 2 ? preto : azul, metal); }); }
    for (let i = 0; i < s.usbC; i++) { const yy = linha(0.004); porta(0.009, 0.0032, 0.003, ioX, yy, preto, metal); }
    if (s.rj45) { const yy = linha(0.014); porta(0.016, 0.013, 0.003, ioX, yy, preto, metal); }
    for (let i = 0; i < Math.min(6, s.audio); i++) { const yy = linha(0.007); P.cil(0.0035, 0.0035, 0.003, ioX, yy, zT - 0.003, [verde, K.plastico(0x60a5fa, 0.5), K.plastico(0xf9a8d4, 0.5), preto, K.plastico(0xf97316, 0.5), K.plastico(0x9ca3af, 0.5)][i], { rx: Math.PI / 2, seg: 12 }); }
    /* slots de expansão (7): tampas, ou o suporte da placa offboard com os conectores */
    const slotX = W / 2 - 0.035, slot0 = s.fonteBaixo ? H - 0.19 : H - 0.29, placas = [];
    if (s.gpu) placas.push('gpu', 'gpu'); if (s.redeOff) placas.push('rede'); if (s.wifiOff) placas.push('wifi');
    for (let i = 0; i < 7; i++) {
      const yy = slot0 - i * 0.0203; if (yy < (s.fonte && s.fonteBaixo ? fA + 0.018 : 0.02)) break; P.caixa(0.012 * 0 + 0.02, 0.016, 0.0015, slotX - 0.02, yy, zT - 0.0008, metal);   /* tampa/suporte */
      const p = placas[i]; if (!p) { [-0.006, 0, 0.006].forEach((dx) => P.caixa(0.003, 0.012, 0.001, slotX - 0.02 + dx, yy, zT - 0.0018, preto)); continue; }
      if (p === 'gpu' && placas[i - 1] !== 'gpu') { const sa = String(s.gpuSaidas || 'hdmi+dp').split('+'); sa.forEach((t, k) => porta(t === 'dvi' ? 0.03 : t === 'vga' ? 0.024 : 0.012, 0.006, 0.003, slotX - 0.03 + k * 0.016 - (sa.length - 1) * 0.004, yy, t === 'vga' ? azul : t === 'dvi' ? K.plastico(0xf3f4f6, 0.5) : preto, metal)); }
      else if (p === 'gpu') { [-0.012, -0.004, 0.004, 0.012].forEach((dx) => P.caixa(0.005, 0.01, 0.001, slotX - 0.02 + dx, yy, zT - 0.0018, preto)); }   /* grade de ventilação da 2ª chapa da GPU */
      else if (p === 'rede') porta(0.016, 0.013, 0.003, slotX - 0.02, yy, preto, metal);
      else if (p === 'wifi') { [-1, 1].forEach((k) => { P.cil(0.0035, 0.0035, 0.008, slotX - 0.02 + k * 0.007, yy, zT - 0.004, metal, { rx: Math.PI / 2, seg: 10 }); P.cil(0.0055, 0.0045, 0.17, slotX - 0.02 + k * 0.007, yy + 0.085, zT - 0.0085, preto, { seg: 12 }); }); }   /* 2 antenas presas no conector */
    }
    /* fonte: chapa, ventoinha com grade, entrada IEC e chave */
    if (s.fonte) {
      const fx = -W / 2 + 0.005 + fL / 2, eF = fL / 0.15; P.caixa(fL, fA, 0.002, fx, fy, zT - 0.001, K.pintado(0x26282c));
      P.cil(0.038 * kF, 0.038 * kF, 0.002, fx + 0.025 * eF, fy, zT - 0.0025, preto, { rx: Math.PI / 2, seg: 24 });
      for (let k = 1; k <= 3; k++) P.add(new c.T.TorusGeometry(0.011 * k * kF, 0.0008, 4, 24), metal, fx + 0.025 * eF, fy, zT - 0.004, {});
      porta(0.022, 0.016, 0.003, fx - 0.05 * eF, fy + 0.018 * kF, preto, K.pintado(0x26282c)); porta(0.008, 0.012, 0.003, fx - 0.05 * eF, fy - 0.018 * kF, K.plastico(0xb91c1c, 0.5), preto);
    }
    /* ── frente: painel frontal ── */
    P.caixa(W - 0.004, H - 0.01, 0.012, 0, H / 2, zF + 0.006, preto, { tinta: false });
    if (s.painelFrontal) {
      const yt = H - 0.035;
      P.cil(0.009, 0.009, 0.004, 0, yt, zF + 0.0135, metal, { rx: Math.PI / 2, seg: 20 }); P.cil(0.0015, 0.0015, 0.002, 0.02, yt, zF + 0.0125, K.plastico(0x22c55e, 0.3), { rx: Math.PI / 2, seg: 8 });   /* power + LED */
      P.cil(0.004, 0.004, 0.003, -0.02, yt, zF + 0.013, metal, { rx: Math.PI / 2, seg: 12 });   /* reset */
      const uf = cl(Math.round(num(s.usbFrente, 2)), 0, 8); for (let i = 0; i < uf; i++) { const x = (i - (uf - 1) / 2) * 0.02; P.caixa(0.0145, 0.0065, 0.002, x, yt - 0.025, zF + 0.0125, metal); P.caixa(0.0125, 0.005, 0.002, x, yt - 0.025, zF + 0.0135, i < 1 ? preto : azul); }
      [-1, 1].forEach((k) => P.cil(0.0035, 0.0035, 0.002, 0.012 * k, yt - 0.042, zF + 0.0125, k < 0 ? verde : K.plastico(0xf9a8d4, 0.5), { rx: Math.PI / 2, seg: 10 }));
    }
    if (s.optico) { P.caixa(0.148, 0.042, 0.004, 0, H - 0.1, zF + 0.0135, K.plastico(0x18191b, 0.4)); P.caixa(0.012, 0.004, 0.002, 0.058, H - 0.112, zF + 0.016, metal); }
    for (let i = 0; i < 9; i++) P.caixa(W * 0.6, 0.004, 0.002, 0, 0.06 + i * 0.016, zF + 0.0125, K.plastico(0x0b0c0d, 0.7));   /* entradas de ar na frente */
  }
  function painel(o) {
    const s = cfg(o), n = (k, rot, a, b) => '<label class="map-panel-field" style="flex:1 1 44%"><span>' + rot + '</span><input type="number" data-d363="' + k + '" min="' + a + '" max="' + b + '" step="1" value="' + num(s[k], 0) + '"></label>', cb = (k, rot) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;flex:1 1 44%"><input type="checkbox" data-d363="' + k + '" style="width:auto"' + (s[k] ? ' checked' : '') + '><span>' + rot + '</span></label>';
    return '<div class="map-panel-section d363"><div class="map-panel-section-title">🖥️ Descrição do PC</div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + n('usbTras', 'USB atrás', 0, 12) + n('usbFrente', 'USB na frente', 0, 8) + n('usbC', 'USB-C atrás', 0, 4) + n('dp', 'DisplayPort (placa-mãe)', 0, 3) + n('hdmi', 'HDMI (placa-mãe)', 0, 3) + n('vga', 'VGA', 0, 1) + n('dvi', 'DVI', 0, 1) + n('serial', 'Serial DB-9', 0, 2) + n('paralela', 'Paralela DB-25', 0, 1) + n('ps2', 'PS/2', 0, 2) + n('rj45', 'Rede onboard (RJ-45)', 0, 1) + n('audio', 'Áudio (P2)', 0, 6)
      + cb('gpu', 'Placa de vídeo offboard') + '<label class="map-panel-field" style="flex:1 1 44%"><span>Saídas da placa de vídeo</span><select data-d363="gpuSaidas">' + [['hdmi+dp', 'HDMI + DP'], ['hdmi+dp+dp', 'HDMI + 2 DP'], ['dvi+hdmi+vga', 'DVI + HDMI + VGA'], ['vga', 'Só VGA']].map(([v, t]) => '<option value="' + v + '"' + (s.gpuSaidas === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + cb('redeOff', 'Placa de rede offboard') + cb('wifiOff', 'Placa Wi-Fi offboard (2 antenas)') + cb('painelFrontal', 'Painel frontal (power, reset, USB, áudio)') + cb('fonte', 'Fonte') + cb('fonteBaixo', 'Fonte embaixo') + cb('optico', 'Unidade óptica')
      + '<label class="map-panel-field" style="flex:1 1 44%"><span>Cor</span><input type="color" data-d363="cor" value="' + s.cor + '"></label></div></div>';
  }
  (function registrar(n) {
    const OD = window.ObjDet; if (!OD || !OD.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (OD.REG && OD.REG['pc-descricao363']) return;
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('pc-descricao363', { rotulo: 'PC por descrição (portas, placas e peças escolhidas)', categoria: 'informatica', especial: false, perfil: { w: 0.18, d: 0.36, h: 0.38, y0: 0, color: 0x1d1f23 }, icone: '<rect x="7" y="3" width="10" height="18" rx="1"/><circle cx="12" cy="6" r="1"/>', build: () => true }); } catch (e) { /* ignora */ }
    OD.registrar('pc-descricao363', { rotulo: 'PC por descrição — gabinete montado pelas portas, placas e peças que você marcar', padrao: 'torre', icone: '🖥️',
      modelos: { torre: { rotulo: 'Torre mATX 18 × 38 × 36 cm', w: 0.18, d: 0.36, h: 0.38, build }, mini: { rotulo: 'Desktop compacto 10 × 30 × 30 cm', w: 0.1, d: 0.3, h: 0.3, build }, grande: { rotulo: 'Torre ATX 21 × 46 × 44 cm', w: 0.21, d: 0.44, h: 0.46, build } },
      painelExtra: painel,
      wireExtra: (panel, obj, ctx, salvar) => { panel.querySelector('.d363')?.addEventListener('change', (e) => { const t = e.target, k = t.dataset.d363; if (!k) return; const v = Object.assign({}, obj.desc363 || {}); v[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.round(+t.value || 0) : t.value; obj.desc363 = v; salvar({ desc363: v }); }); } });
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('pc-descricao363', 'informatica'); } catch (e) { /* ignora */ }
  })(0);
})();
