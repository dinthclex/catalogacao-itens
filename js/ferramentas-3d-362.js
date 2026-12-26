/* js/ferramentas-3d-362.js — [362ª, lote B] VER EM 3D: FERRAMENTAS DE CADA OBJETO NO MODO EDIÇÃO, CARIMBO DOS CONTROLES, CONCLUIR PAREDE NO
 * CELULAR, PORTA QUE ABRE E FECHA COM DOIS CLIQUES, ALT + RODA PARA OBJETOS SOBREPOSTOS E PISO INCLINADO (window.Ferramentas3D362).
 *
 * Pedidos (verbatim):
 *  • Parede: "No 'Ver em 3D', no 'Modo Edição', implemente as sistemáticas para o objeto Parede. As ferramentas devem ficar acessíveis, assim como
 *    quando o 'Mirar' [...] está ativo e aparece os botões de recursos (selecionar, copiar, colar etc)."
 *  • "No 'Ver em 3D', deve ter algum carimbo na tela indicando os botões de controle. Por exemplo, o Enter para concluir a parede. Na versão de
 *    celular deve ter um botão em algum lugar da tela para finalizar a parede."
 *  • Piso: "deve ser possível fazer pisos com inclinações. No 'Ver em 3D', no 'Modo Edição', os orbs para controle dos vértices e recortes não
 *    estão aparecendo. [...] deve aparecer as ferramentas de cada objeto especificamente no 'Ver em 3D'."
 *  • Porta: "certifique-se de que no 'Ver em 3D', no 'Modo Navegação', com o dois cliques, a porta abre e também fecha."
 *  • "Do mesmo jeito que tem o segurar o alt e girar a roda do mouse ou usar as setas do teclado para ir varrendo a lista de objetos sobrepostos
 *    [...] deve haver algo semelhante no 'Ver em 3D'. [...] um objeto estar dentro da hit box de outro objeto, impossibilitando de selecioná-lo."
 *
 * O que estava acontecendo
 *  • Porta: o duplo clique abria; depois de aberta, a FOLHA sai da frente da mira (gira para o lado) e o segundo duplo clique acertava o vão vazio
 *    (ou o que estava atrás) — nada fechava. Agora, se a mira passa pelo vão de uma porta aberta (até 6 m), o duplo clique vale para ela.
 *  • Orbs do piso: só apareciam com o piso "selecionado" pelo clique do Modo Navegação antigo; no Modo Edição o clique é de outra ferramenta e o
 *    piso nunca ficava escolhido.
 *
 * Como funciona
 *  • BARRA "FERRAMENTAS DO OBJETO" (Modo Edição): logo abaixo da barra 🎯 Selecionar/Copiar/Colar, mostra as ferramentas do que a mira aponta
 *    (fica no último objeto mirado até mirar outro): 🧱 Parede — ✂️ Dividir aqui, 📐 Perfil (K), ⇆ Inverter, 📋 Propriedades; ▦ Piso —
 *    🔵 Vértices e recortes (liga os orbs), ↗ Inclinação (−/+ e direção), 📋 Propriedades; 🚪 Porta — Abrir/fechar, 📋 Propriedades.
 *  • CARIMBO: com uma ferramenta de construção ativa, um selo no rodapé mostra as teclas (Parede: clique = ponto · Enter = concluir · Esc = sair).
 *    No celular, enquanto a parede está em andamento, aparece o botão "✓ Concluir parede".
 *  • ALT + RODA / ALT + ↑↓: quando a mira atravessa 2 ou mais objetos, um selo junto da mira mostra "1/3 · Nome"; Alt + roda (ou Alt + ↑/↓)
 *    escolhe outro da pilha e o clique, a seleção, o destaque e o duplo clique passam a valer para ele (até a mira sair dali).
 *  • PISO INCLINADO: na janela de propriedades do Piso, "↗ Inclinação (°)" e a direção (sobe para +X, +Y, −X ou −Y do piso); no 3D o piso gira
 *    em torno da borda baixa (a borda baixa fica no lugar). Pisos inclinados não são "assados" (o cozimento os deixaria retos).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const V3 = () => window.View3D, MV = () => window.MapView;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2400 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const celular = () => { try { return !!(window.Utils && Utils.isMobileDevice && Utils.isMobileDevice()); } catch (e) { return false; } };
  const no3D = () => { const V = V3(); return !!(V && V._engine && V._container && V._container.isConnected && (window.IndiceCena372 ? IndiceCena372.visivel3D() : V._container.getClientRects().length)); };   /* [372ª] sem forçar layout */
  const nomeDe = (pk) => { const r = pk && pk.ref; if (!r) return '?'; return r.nome || r.name || (pk.type === 'wall' ? 'Parede' : pk.type === 'porta' ? 'Porta' : pk.type === 'janela' ? 'Janela' : (r.tipo || pk.type)); };

  const st = document.createElement('style'); st.id = 'f3d362-css';
  st.textContent = '#v3d-ferr362{position:absolute;z-index:61;display:flex;gap:4px;align-items:center;flex-wrap:wrap;max-width:calc(100% - 20px);padding:4px 6px;border-radius:10px;background:rgba(15,20,28,.9);border:1px solid #334155;box-shadow:0 4px 14px rgba(0,0,0,.35);font-size:12px;color:#e2e8f0}'
    + '#v3d-ferr362 .t{font-weight:600;padding:0 4px;opacity:.9;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis}#v3d-ferr362 button{transition:background .15s}'
    + '#v3d-carimbo362{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);z-index:62;background:rgba(15,23,42,.86);color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:5px 12px;font:12.5px system-ui,sans-serif;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:94%;pointer-events:auto}'
    + '#v3d-carimbo362 kbd{background:#1e293b;border:1px solid #64748b;border-bottom-width:2px;border-radius:4px;padding:0 5px;font:600 11px ui-monospace,monospace}'
    + '#v3d-carimbo362 button{font:600 14px system-ui;padding:8px 14px;border-radius:9px;border:1px solid #22c55e;background:#15803d;color:#fff;cursor:pointer}'
    + '#v3d-pilha362{position:absolute;left:50%;top:50%;transform:translate(14px,14px);z-index:63;background:rgba(15,23,42,.9);color:#fde68a;border:1px solid #f59e0b;border-radius:8px;padding:3px 8px;font:12px system-ui,sans-serif;pointer-events:none;white-space:nowrap}';
  (document.head || document.documentElement).appendChild(st);

  /* ═════════ alvo da mira (com o último lembrado) ═════════ */
  const A = { alvo: null, dividir: false };   /* [363ª D] dividir: modo "✂️ Dividir" ligado — o clique do Modo Edição divide a parede mirada */
  /* [363ª D] parede selecionada pelo "Selecionar" do Modo Edição? */
  function selW(ref) { try { const it = window.Edicao3DSelecao329 && Edicao3DSelecao329.SEL && Edicao3DSelecao329.SEL.itens; return !!(it && ref && it.has && it.has('wall:' + ref.id)); } catch (e) { return false; } }
  function dividirNaMira(V) {
    const mp = miraPick(); if (!mp || mp.tipo !== 'wall' || !mp.ponto) { toast('✂️ Mire o ponto de uma parede para dividir.', 'warn'); return; }
    const ref = (V._map.walls || []).find((x) => String(x.id) === String(mp.ref.id)) || mp.ref, P = mp.ponto;
    const L = Math.hypot(ref.x2 - ref.x1, ref.y2 - ref.y1) || 1, t = ((P.x - ref.x1) * (ref.x2 - ref.x1) + (P.z - ref.y1) * (ref.y2 - ref.y1)) / L;
    if (t < 0.03 || t > L - 0.03) { toast('✂️ Muito perto da ponta — mire mais para o meio.', 'warn'); return; }
    if (window.Parede362) { const n = Parede362.dividir(V._map, ref.id, t); if (n) toast('✂️ Parede dividida a ' + String(Math.round(t * 100) / 100).replace('.', ',') + ' m da ponta 1 (Ctrl+Z desfaz). O modo Dividir continua ligado; Esc desliga.', 'ok'); }
  }
  function ganchoDividir() {
    const V = V3(); if (!V || typeof V._cliqueEdicao3D !== 'function' || V._div363) return; V._div363 = true;
    const c0 = V._cliqueEdicao3D;
    V._cliqueEdicao3D = function () { if (A.dividir && this._modelarObjetosHabilitado && !this._buildTool) { try { dividirNaMira(this); } catch (e) { console.warn('[363] dividir', e); } return; } return c0.apply(this, arguments); };
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && A.dividir) { A.dividir = false; const V = V3(), b = V && V._container && V._container.querySelector('#v3d-ferr362'); if (b) b.dataset.k = ''; } }, true);
  function miraPick() {
    const V = V3(); if (!V || !window.Interacao || !Interacao.mira) return null;
    let m = null; try { m = Interacao.mira(V, 40); } catch (e) { m = null; }
    const pk = m && m.malha && m.malha.userData && m.malha.userData.pick;
    if (pk && pk.ref) return { tipo: pk.type, ref: pk.ref, ponto: m.ponto ? { x: m.ponto.x, y: m.ponto.y, z: m.ponto.z } : null };
    return null;
  }
  /** [378ª] aparelho com portas para cabos (js/cabos-orbes-378.js) */
  const comPortas = (o) => !!(window.CabosOrbes378 && CabosOrbes378.cfg().ligado && CabosOrbes378.temPortas(o));
  function suportado(a) { if (!a) return false; if (a.tipo === 'wall' || a.tipo === 'porta' || a.tipo === 'janela') return true; return a.tipo === 'object' && a.ref && (comPortas(a.ref) || a.ref.tipo === 'piso' || a.ref.tipo === 'rampa' || (window.PisoCustom && PisoCustom.ehTipo && PisoCustom.ehTipo(a.ref.tipo))); }

  /* ═════════ barra de ferramentas do objeto ═════════ */
  function alvoFixo(V) {
    const m = V._map; if (!m) return null; const COL = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas' }, pega = (t, id) => { const r = COL[t] && (m[COL[t]] || []).find((x) => String(x.id) === String(id)); return r ? { tipo: t, ref: r } : null; };
    const pn = window.Guias375 && Guias375.janela(); if (pn) { const a = pega(pn.dataset.panelType, pn.dataset.entityId); if (a) return a; }
    const ed = V._faces375 ? pega(V._faces375.k, V._faces375.id) : V._pisoEditId ? pega('object', V._pisoEditId) : V._paredeVerts375 != null ? pega('wall', V._paredeVerts375) : V._portas378 != null ? pega('object', V._portas378) /* [378ª] portas à mostra: a barra continua sendo do aparelho */ : null; if (ed) return ed;
    try { const it = window.Edicao3DSelecao329 && Edicao3DSelecao329.SEL && Edicao3DSelecao329.SEL.itens; if (it && it.size === 1) { const s = String([...it.keys()][0]), i = s.indexOf(':'); return pega({ objeto: 'object', obj: 'object' }[s.slice(0, i)] || s.slice(0, i), s.slice(i + 1)); } } catch (e) { /* ignora */ }
    return null;
  }
  function barra() {
    const V = V3(); if (!V || !V._container) return; let b = V._container.querySelector('#v3d-ferr362');
    const edicao = !!V._modelarObjetosHabilitado && no3D() && !V._buildTool;
    if (!edicao) { if (b) b.style.display = 'none'; if (!V._modelarObjetosHabilitado) { V._faces375 = null; V._paredeVerts375 = null; } return; }
    /* [375ª] "deve haver coerência entre o Mirar e o selecionar um objeto com a barra flutuante" — a barra vale para, nesta ordem: a peça com a janela de
       propriedades aberta; a peça em edição (vértices/faces); a única peça selecionada; a peça mirada. Antes, só a mira contava: com a janela da laje
       aberta, bastava olhar para uma parede e os botões passavam a ser dela. */
    const fixo = alvoFixo(V), mp = fixo || miraPick(); if (suportado(mp)) A.alvo = mp; else if (fixo) A.alvo = null; else if (A.alvo && !existe(A.alvo)) A.alvo = null;
    if (!A.alvo) { if (b) b.style.display = 'none'; return; }
    if (!b) { b = document.createElement('div'); b.id = 'v3d-ferr362'; b.className = 'so3d362'; V._container.appendChild(b); ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => b.addEventListener(ev, (e) => e.stopPropagation())); b.addEventListener('click', clique); }
    const a = A.alvo, chave = a.tipo + ':' + a.ref.id + ':' + (a.ref.inclinacao362 || 0) + ':' + (V._pisoEditId === a.ref.id) + ':' + (a.ref.aberta ? 1 : 0) + ':' + (A.dividir ? 'd' : '') + ':' + (a.tipo === 'wall' && selW(a.ref) ? 's' : '') + ':' + (V._faces375 ? V._faces375.id : '') + ':' + V._paredeVerts375 + ':' + (window.Guias375 ? Guias375.ligadas(a.tipo, a.ref) : '') + ':' + (a.ref.inclinacao367 || 0) + ':' + (V._portas378 || '');
    if (b.dataset.k !== chave) {
      b.dataset.k = chave; let h = '';
      const T0 = (ic) => '<span class="t">' + ic + ' ' + esc(nomeDe({ type: a.tipo, ref: a.ref })) + '</span>', bt = (f, rot, tit, on, x) => '<button type="button" class="icon-btn sm' + (on ? ' active' : '') + '"' + (on == null ? '' : ' aria-pressed="' + !!on + '"') + ' data-f="' + f + '" title="' + (tit || '') + '"' + (x || '') + '>' + rot + '</button>';
      const o = a.ref, props = bt('props', '📋 Propriedades', 'Janela de propriedades'), igual = (id) => id != null && String(id) === String(o.id), forma = a.tipo === 'wall' || (window.Faces375 && Faces375.ehLaje(o));
      /* [375ª] botões comuns das peças com forma: faces e linhas guia */
      const comuns = (forma ? bt('faces', '📐 Faces', 'Mostra uma alça em cada face: mire, segure e mova a mira para girar a face no eixo dela (Shift: 15°; perto da vertical, encaixa). Esc sai', !!(V._faces375 && igual(V._faces375.id))) : '') + (window.Guias375 ? bt('guias', '📏 Guias', 'Linhas guia (medidas) desta peça, com a janela de propriedades aberta', Guias375.ligadas(a.tipo, o)) : '');
      if (a.tipo === 'wall') { const sl = selW(o); h = T0('🧱') + bt('vparede', '🔵 Vértices', 'Mostra os vértices do contorno: mire um, segure e mova. Shift + clique no topo ou na base cria um vértice; Alt + clique num azul tira', igual(V._paredeVerts375)) + comuns
        + bt('dividir', '✂️ Dividir' + (A.dividir ? ' (ligado)' : ''), 'Liga/desliga o modo Dividir: com ele ligado, o clique (Modo Edição) divide a parede mirada no ponto da mira — duas paredes com as pontas coincidentes; Ctrl+Z desfaz; Esc desliga', !!A.dividir)
        + bt('perfil', '📐 Perfil (K)', sl ? 'Editor do perfil da parede em janela à parte (tecla K): vértices, alturas das pontas e aberturas' : 'Selecione a parede primeiro (botão Selecionar do Modo Edição) para usar o Perfil (K)', null, sl ? '' : ' disabled style="opacity:.45"') + bt('inverter', '⇆ Inverter', 'Troca as pontas: face A ↔ face B (a forma continua igual)') + props; }
      else if (a.tipo === 'porta' || a.tipo === 'janela') h = T0(a.tipo === 'porta' ? '🚪' : '🪟') + bt('abrir', o.aberta ? '⤺ Fechar' : '⤻ Abrir') + props;
      else if (o.tipo === 'rampa') h = T0('♿') + comuns + props;
      else if (comPortas(o)) h = T0('🔌') + bt('portas', '🔌 Portas', 'Um orb em cada porta do aparelho: verde = livre, amarela = com cabo. Segure numa verde e leve até outra porta para criar o cabo; clique numa amarela para selecionar o cabo dela. Esc fecha', igual(V._portas378)) + props;
      else { const ed = igual(V._pisoEditId), soP = o.tipo === 'piso', inc = +(soP ? o.inclinacao362 : o.inclinacao367) || 0; h = T0('▦') + bt('vertices', '🔵 Vértices', 'Mostra os vértices do contorno e dos recortes: mire um, segure o botão e mova (Shift + clique numa aresta cria vértice; Alt + clique remove)', ed) + (ed ? bt('recorte', '⬚ + Recorte', 'Abre um recorte no meio da peça; depois é só mover os vértices laranja') : '') + comuns
        + '<span class="t" title="' + (soP ? 'Inclinação do piso (gira em torno da borda baixa)' : 'Giro de inclinação (gira no centro da peça)') + '">↗ ' + String(inc).replace('.', ',') + '°</span>' + bt('inc-', '−', 'Menos 1° de inclinação (Shift: 5°)') + bt('inc+', '+', 'Mais 1° de inclinação (Shift: 5°)') + (soP ? bt('incdir', '⟳ ' + ['+X', '+Y', '−X', '−Y'][((+o.inclinacaoDir362 || 0) / 90) & 3], 'Direção da subida: +X, +Y, −X, −Y do piso') : '') + props; }
      b.innerHTML = h;
    }
    b.style.display = 'flex';
    const s = V._container.querySelector('#v3d-sel329'), rc = V._container.getBoundingClientRect();
    if (s && s.style.display !== 'none' && s.getClientRects().length) { const r = s.getBoundingClientRect(); b.style.left = Math.max(6, Math.min(rc.width - b.offsetWidth - 6, r.right - rc.left - b.offsetWidth)) + 'px'; b.style.top = (r.bottom - rc.top + 6) + 'px'; }
    else { b.style.left = Math.max(6, (rc.width - b.offsetWidth) / 2) + 'px'; b.style.top = '96px'; }
    /* [375ª] nunca em cima da janela de propriedades: vai para o lado livre dela */
    const pn = window.Guias375 && Guias375.janela(); if (pn) { const p = pn.getBoundingClientRect(), r = b.getBoundingClientRect(); if (r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top) { const esq = p.left - rc.left - 14, dir = rc.right - p.right - 14; b.style.maxWidth = Math.max(180, Math.max(esq, dir)) + 'px'; b.style.left = (esq >= dir ? Math.max(6, p.left - rc.left - b.offsetWidth - 8) : p.right - rc.left + 8) + 'px'; } } else if (b.style.maxWidth) b.style.maxWidth = '';
  }
  function existe(a) { const V = V3(), m = V && V._map; if (!m || !a) return false; const col = a.tipo === 'wall' ? m.walls : a.tipo === 'porta' ? m.portas : a.tipo === 'janela' ? m.janelas : m.objects; return (col || []).some((x) => x === a.ref || String(x.id) === String(a.ref.id)); }
  function refAtual(a) { const V = V3(), m = V && V._map; const col = a.tipo === 'wall' ? m.walls : a.tipo === 'porta' ? m.portas : a.tipo === 'janela' ? m.janelas : m.objects; return (col || []).find((x) => String(x.id) === String(a.ref.id)) || a.ref; }
  async function clique(e) {
    const bt = e.target.closest('[data-f]'); if (!bt) return; e.stopPropagation(); const V = V3(), a = A.alvo; if (!V || !a) return; const ref = refAtual(a), f = bt.dataset.f;
    if (f === 'dividir') {
      ganchoDividir(); A.dividir = !A.dividir;
      toast(A.dividir ? '✂️ Dividir LIGADO: clique numa parede (no ponto da mira) para dividi-la. Esc ou o mesmo botão desliga.' : '✂️ Dividir desligado: o clique volta a abrir as propriedades.', 'ok');
    } else if (f === 'perfil') { if (!selW(ref)) { toast('📐 Selecione a parede primeiro (Selecionar do Modo Edição) para abrir o Perfil (K).', 'warn'); return; } try { ParedePerfil361.abrirJanela(ref.id); } catch (er) { /* ignora */ } }
    else if (f === 'inverter') { try { const I = window.ParedeNomeInverter346; I.gravar(V, ref, '⇆ Inverter a parede', () => I.inverter(V._map, ref)); toast('⇆ Parede invertida: a face A virou B (a forma continua igual).', 'ok'); } catch (er) { console.warn('[362] inverter', er); } }
    else if (f === 'props') { try { if (a.tipo === 'wall') V._abrirPropsParede3D(ref); else if (a.tipo !== 'object' && V._abrirPropsAbertura3D) V._abrirPropsAbertura3D(ref, a.tipo === 'porta'); else V._openObjectProperties3D(ref);   /* [375ª] porta e janela: a janela delas (a de objeto não tinha os campos) */ } catch (er) { console.warn('[362] propriedades', er); } }
    else if (f === 'abrir') { try { const ab = !ref.aberta; ref.aberta = ab; ref.anguloAbertura = ab ? (+ref.anguloAberturaMax || 90) : 0; if (window.MapView && MapView._saveMap && MapView._map && MapView._map.id === V._map.id) await MapView._saveMap(ab ? 'Abrir' : 'Fechar'); else await DB.saveMap(V._map); await V._afterMapMutated(); } catch (er) { console.warn('[362] abrir', er); } }
    else if (f === 'faces') { const on = V._faces375 && String(V._faces375.id) === String(ref.id); V._faces375 = on ? null : { k: a.tipo, id: ref.id }; if (!on) { V._pisoEditId = null; V._paredeVerts375 = null; toast('📐 Faces: mire uma alça, segure e mova a mira. Shift: 15°. Esc sai.'); } }
    else if (f === 'vparede') { const on = V._paredeVerts375 != null && String(V._paredeVerts375) === String(ref.id); V._paredeVerts375 = on ? null : ref.id; if (!on) { V._faces375 = null; toast('🔵 Vértices da parede: mire um, segure e mova. Shift + clique no topo ou na base cria; Alt + clique num azul tira.'); } }
    else if (f === 'portas') { V._portas378 = String(V._portas378) === String(ref.id) ? null : ref.id; if (V._portas378) { if (window.CabosOrbes378) CabosOrbes378.soltar(); toast('🔌 Portas: segure numa verde e leve até outra porta para criar o cabo. Esc fecha.'); } }
    else if (f === 'guias') { const g = Guias375.ligadas(a.tipo, ref); Guias375.gravar(a.tipo, ref.id, a.tipo === 'wall' ? { guias361: g ? false : null } : { guias362: g ? false : null }, '📏 Linhas guia'); }
    else if (f === 'recorte') { const P = window.PisoCustom; if (P && P.tem(ref)) { const t = Math.max(0.1, Math.min(1, Math.min(ref.largura || 1, ref.profundidade || 1) * 0.3)); P.adicionarFuro(ref, t, t); PisoCustomEdit.e3._gravar(V, ref); } }
    else if (f === 'vertices') { V._faces375 = null; V._paredeVerts375 = null; const P = window.PisoCustom; if (V._pisoEditId === ref.id) { V._pisoEditId = null; } else { if (P && !P.tem(ref) && P.tornarEditavel) { P.tornarEditavel(ref); try { await DB.saveMap(V._map); await V._afterMapMutated(); } catch (er) { /* ignora */ } } V._pisoEditId = ref.id; toast('🔵 Vértices do piso: mire um orb, segure e mova. Shift + clique numa aresta cria; Alt + clique remove.'); } }
    else if (/^inc/.test(f)) { const d = e.shiftKey ? 5 : 1; if (ref.tipo !== 'piso') { Guias375.gravar('object', ref.id, { inclinacao367: Math.max(-90, Math.min(90, Math.round(((+ref.inclinacao367 || 0) + (f === 'inc+' ? d : -d)) * 10) / 10)) }, '🔄 Giro de inclinação'); const b9 = V._container.querySelector('#v3d-ferr362'); if (b9) b9.dataset.k = ''; barra(); return; } const patch = f === 'incdir' ? { inclinacaoDir362: (((+ref.inclinacaoDir362 || 0) + 90) % 360) } : { inclinacao362: Math.max(-45, Math.min(45, Math.round(((+ref.inclinacao362 || 0) + (f === 'inc+' ? d : -d)) * 10) / 10)) }; gravarPiso(ref, patch, '↗ Inclinação do piso'); }
    const b = V._container.querySelector('#v3d-ferr362'); if (b) b.dataset.k = ''; barra();
  }
  function gravarPiso(o, patch, rot) {
    const antes = {}; Object.keys(patch).forEach((k) => { antes[k] = o[k]; });
    const ap = (p) => { Object.keys(p).forEach((k) => { if (p[k] == null || p[k] === 0 && k === 'inclinacao362') delete o[k]; else o[k] = p[k]; }); const M = MV(); try { if (M && M._map && (M._map.objects || []).indexOf(o) >= 0) { M._redrawDirty = true; M._saveMap(rot); } else if (V3() && V3()._map) DB.saveMap(V3()._map); } catch (e) { /* ignora */ } Incl.tocar(); };
    try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(antes), redo: () => ap(patch) }); } catch (e) { /* ignora */ }
    ap(patch);
  }

  /* ═════════ carimbo dos controles + concluir parede (celular) ═════════ */
  const CARIMBO = {
    parede: (V) => '<span>🧱 <b>Parede</b></span><span><kbd>clique</kbd> ponto</span><span><kbd>Enter</kbd> concluir</span><span><kbd>Esc</kbd> sair da ferramenta</span><span><kbd>K</kbd> perfil da parede selecionada</span>' + (V._wallChainStart ? '<span style="color:#fde68a">em andamento…</span>' : ''),
    dividir363: () => '<span>✂️ <b>Dividir parede</b></span><span><kbd>clique</kbd> divide no ponto da mira</span><span><kbd>Ctrl+Z</kbd> desfaz</span><span><kbd>Esc</kbd> desliga</span>',
    selecaoParede363: () => '<span>🧱 <b>Parede selecionada</b></span><span><kbd>K</kbd> perfil (vértices e alturas)</span><span><kbd>Del</kbd> apagar</span><span><kbd>Ctrl+C</kbd>/<kbd>Ctrl+V</kbd> copiar/colar</span>',
    trena3d: () => '<span>📏 <b>Trena 3D</b></span><span><kbd>clique</kbd> ponto</span><span><kbd>Enter</kbd> concluir a sequência</span><span><kbd>Esc</kbd> cancelar</span>',
  };
  function carimbo() {
    const V = V3(); if (!V || !V._container) return; let c = V._container.querySelector('#v3d-carimbo362');
    let chaveC = V._buildTool;
    if (!chaveC && V._modelarObjetosHabilitado) { if (A.dividir) chaveC = 'dividir363'; else if (A.alvo && A.alvo.tipo === 'wall' && selW(A.alvo.ref)) chaveC = 'selecaoParede363'; }
    if (A.dividir && !V._modelarObjetosHabilitado) A.dividir = false;
    const f = no3D() && chaveC && CARIMBO[chaveC];
    if (!f) { if (c) c.style.display = 'none'; return; }
    if (!c) { c = document.createElement('div'); c.id = 'v3d-carimbo362'; c.className = 'so3d362'; V._container.appendChild(c); ['pointerdown', 'mousedown'].forEach((ev) => c.addEventListener(ev, (e) => e.stopPropagation())); c.addEventListener('click', (e) => { const b = e.target.closest('[data-c="concluir"]'); if (!b) return; e.stopPropagation(); concluirParede(); }); }
    const h = f(V) + (V._buildTool === 'parede' && V._wallChainStart && celular() ? '<button type="button" data-c="concluir">✓ Concluir parede</button>' : '');
    if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
    c.style.display = 'flex';
  }
  function concluirParede() { const V = V3(); if (!V || !V._wallChainStart) return; V._wallChainStart = null; toast('Parede concluída ✓', 'ok'); carimbo(); }

  /* ═════════ porta aberta: o 2º duplo clique fecha ═════════ */
  function portaAbertaNoRaio(V, ray) {
    const m = V._map; if (!m || !window.Mapping) return null; const aP = m.alturaPiso || 2.8; let best = null;
    (m.portas || []).forEach((d) => {
      if (!d || !d.aberta || !d.parentWallId) return; const pos = Mapping.resolveDoorWindowPos(m, d), w = pos.wall; if (!w) return;
      const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L = Math.hypot(dx, dz); if (L < 1e-6) return; const nx = -dz / L, nz = dx / L;
      const den = ray.dir.x * nx + ray.dir.z * nz; if (Math.abs(den) < 1e-4) return;
      const t = ((pos.x - ray.origin.x) * nx + (pos.y - ray.origin.z) * nz) / den; if (!(t > 0.05 && t < 6)) return;
      const px = ray.origin.x + ray.dir.x * t, pz = ray.origin.z + ray.dir.z * t, py = ray.origin.y + ray.dir.y * t;
      const ao = (px - pos.x) * dx / L + (pz - pos.y) * dz / L, y0 = (+w.piso || 0) * aP + (+w.elevacaoBase || 0) + (+d.alturaPeitoril || 0);
      if (Math.abs(ao) <= (+d.largura || 0.9) / 2 + 0.05 && py >= y0 - 0.05 && py <= y0 + (+d.altura || 2.1) + 0.05 && (!best || t < best.t)) best = { d, t };
    });
    return best;
  }
  function ganchoPorta(V) {
    if (!V || V._dbl362 || !V._dispatchMouseHit3D) return; V._dbl362 = true; const f0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) {
      if (evento !== 'DoubleClick' || !this._engine || !this._camera) return f0.apply(this, arguments);
      const eng = this._engine, ray = eng.centerRay(this._camera), hit = eng.pickFromRay(ray.origin, ray.dir), cand = portaAbertaNoRaio(this, ray);
      let tHit = Infinity; try { if (hit) tHit = eng._rayPickableT(hit, ray.origin, ray.dir) ?? Infinity; } catch (e) { /* ignora */ }
      if (cand && !(hit && hit.type === 'porta') && cand.t <= tHit + 0.05) {
        const pk = (eng.pickables || []).find((p) => p.type === 'porta' && p.ref && String(p.ref.id) === String(cand.d.id)) || { type: 'porta', ref: cand.d, id: cand.d.id };
        const p0 = eng.pickFromRay; eng.pickFromRay = function () { return pk; };
        try { return f0.apply(this, arguments); } finally { eng.pickFromRay = p0; }
      }
      return f0.apply(this, arguments);
    };
  }

  /* ═════════ Alt + roda: objetos sobrepostos ═════════ */
  const PIL = { lista: [], idx: 0, dir: null, org: null };
  function pilhaDoRaio(eng, ray) {
    const cands = eng._candidatosPick ? eng._candidatosPick(ray) : (eng.pickables || []); const out = [], vistos = new Set();
    for (const p of cands) { if (!p || (eng._isPickExcluded && eng._isPickExcluded(p.type, p.id))) continue; let t = null; try { t = eng._rayPickableT(p, ray.origin, ray.dir); } catch (e) { t = null; } if (t == null || t > 60) continue; const k = p.type + ':' + (p.id != null ? p.id : (p.ref && p.ref.id)); if (vistos.has(k)) continue; vistos.add(k); out.push({ p, t }); }
    return out.sort((a, b) => a.t - b.t);
  }
  const mesmoRaio = (ray) => PIL.dir && Math.abs(ray.dir.x * PIL.dir.x + ray.dir.y * PIL.dir.y + ray.dir.z * PIL.dir.z) > 0.99985 && Math.hypot(ray.origin.x - PIL.org.x, ray.origin.y - PIL.org.y, ray.origin.z - PIL.org.z) < 0.08;
  function ganchoPilha(eng) {
    if (!eng || eng._pil362) return; eng._pil362 = true;
    ['pickFromRay', 'hoverPick'].forEach((fn) => { const f0 = eng[fn]; if (typeof f0 !== 'function') return; eng[fn] = function (a, b) {
      if (PIL.idx > 0 && PIL.lista.length > 1) { const ray = fn === 'pickFromRay' ? { origin: a, dir: b } : (b || this.centerRay(a)); if (ray && ray.dir && mesmoRaio(ray)) return PIL.lista[PIL.idx % PIL.lista.length].p; }
      return f0.apply(this, arguments); }; });
  }
  function atualizarPilha() {
    const V = V3(); let s = V && V._container && V._container.querySelector('#v3d-pilha362');
    if (!no3D() || !V._camera) { if (s && s.style.display !== 'none') s.style.display = 'none'; return; }
    const eng = V._engine; ganchoPilha(eng); ganchoPorta(V);
    const ray = eng.centerRay(V._camera);
    if (!mesmoRaio(ray)) { PIL.idx = 0; PIL.dir = { x: ray.dir.x, y: ray.dir.y, z: ray.dir.z }; PIL.org = { x: ray.origin.x, y: ray.origin.y, z: ray.origin.z }; PIL.lista = pilhaDoRaio(eng, ray); }
    if (PIL.lista.length < 2) { if (s && s.style.display !== 'none') s.style.display = 'none'; return; }
    if (!s) { s = document.createElement('div'); s.id = 'v3d-pilha362'; s.className = 'so3d362'; V._container.appendChild(s); }
    const i = PIL.idx % PIL.lista.length, it = PIL.lista[i];
    const tx366 = '⧉ ' + (i + 1) + '/' + PIL.lista.length + ' · ' + nomeDe(it.p) + ' — Alt + roda (ou Alt + ↑/↓) troca'; if (s.textContent !== tx366) s.textContent = tx366;
    if (s.style.display) s.style.display = '';
  }
  function trocar(d) { if (PIL.lista.length < 2) return false; PIL.idx = (PIL.idx + d + PIL.lista.length) % PIL.lista.length; atualizarPilha(); try { const V = V3(); if (V && V._engine && V._engine.updateHover) V._engine.updateHover(V._camera); } catch (e) { /* ignora */ } return true; }
  document.addEventListener('wheel', (e) => { if (!e.altKey || !no3D()) return; if (trocar(e.deltaY > 0 ? 1 : -1)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  document.addEventListener('keydown', (e) => { if (!e.altKey || !no3D() || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (trocar(e.key === 'ArrowDown' ? 1 : -1)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  /* ═════════ piso inclinado (3D) ═════════ */
  const Incl = { sujo: true, tocar() { this.sujo = true; } };
  function raizDe(eng, o) {
    const ms = (eng._pickMeshes || []).filter((m) => m && m.userData && m.userData.pick && (m.userData.pick.ref === o || (m.userData.pick.ref && String(m.userData.pick.ref.id) === String(o.id))));
    const raizes = new Set(); ms.forEach((m) => { let r = m; while (r.parent && r.parent !== eng._group && r.parent !== eng.scene) r = r.parent; raizes.add(r); });
    return [...raizes];
  }
  /* [363ª] CAUSA DE TRAVADAS: antes, a cada 0,4 s, cada objeto do mapa varria TODAS as malhas clicáveis (raizDe) — no IF-mapa, 7.220 objetos ×
     ~1.700 malhas = 12 milhões de comparações a cada 0,4 s (tarefas de 180 ms a 2 s sem parar, mesmo com o Modo simples por cima). Agora só os
     pisos inclinados (ou que já foram inclinados) entram, e as malhas são varridas UMA vez por passo, num mapa id → raízes. */
  const INC363 = new Set();
  function aplicarIncl() {
    const V = V3(); if (!no3D() || !V._map) return; const eng = V._engine, T = eng.THREE; if (!T) return;
    const alvo = (V._map.objects || []).filter((o) => (+o.inclinacao362) || INC363.has(String(o.id))); if (!alvo.length) return;
    const quer = new Set(alvo.map((o) => String(o.id))), raizes = new Map();
    (eng._pickMeshes || []).forEach((m) => { const pk = m && m.userData && m.userData.pick, id = pk && pk.ref && pk.ref.id != null ? String(pk.ref.id) : null; if (!id || !quer.has(id)) return; let r = m; while (r.parent && r.parent !== eng._group && r.parent !== eng.scene) r = r.parent; if (!raizes.has(id)) raizes.set(id, new Set()); raizes.get(id).add(r); });
    alvo.forEach((o) => {
      const a = +o.inclinacao362 || 0; const lst = [...(raizes.get(String(o.id)) || [])]; if (!lst.length) return;
      if (a) INC363.add(String(o.id)); else INC363.delete(String(o.id));
      lst.forEach((r) => {
        let s = r.userData.i362;
        const mudouFora = s && (!r.position.equals(s.ap.p) || !r.quaternion.equals(s.ap.q));
        if (!s || mudouFora) { s = r.userData.i362 = { base: { p: r.position.clone(), q: r.quaternion.clone() }, ap: { p: r.position.clone(), q: r.quaternion.clone() }, k: '' }; }
        const k = a + '|' + (o.inclinacaoDir362 || 0) + '|' + o.x + '|' + o.y + '|' + (o.angulo || 0) + '|' + o.largura + '|' + o.profundidade;
        if (s.k === k) return; s.k = k;
        if (!a) { r.position.copy(s.base.p); r.quaternion.copy(s.base.q); s.ap.p.copy(r.position); s.ap.q.copy(r.quaternion); return; }
        const dirG = ((+o.inclinacaoDir362 || 0) * Math.PI / 180), ang = -(+o.angulo || 0);
        const lx = Math.cos(dirG), ly = Math.sin(dirG), ca = Math.cos(o.angulo || 0), sa = Math.sin(o.angulo || 0);
        const dx = lx * ca - ly * sa, dz = lx * sa + ly * ca; void ang;
        const half = (Math.abs(lx) > 0.5 ? (+o.largura || 1) : (+o.profundidade || 1)) / 2;
        const bb = new T.Box3(); r.position.copy(s.base.p); r.quaternion.copy(s.base.q); r.updateMatrixWorld(true); bb.setFromObject(r);
        const yBase = isFinite(bb.min.y) ? bb.min.y : s.base.p.y;
        const piv = new T.Vector3(o.x - dx * half, yBase, o.y - dz * half), eixo = new T.Vector3(-dz, 0, dx).normalize(), qR = new T.Quaternion().setFromAxisAngle(eixo, a * Math.PI / 180);
        const p = s.base.p.clone().sub(piv).applyQuaternion(qR).add(piv); r.position.copy(p); r.quaternion.copy(qR.clone().multiply(s.base.q));
        r.updateMatrixWorld(true); s.ap.p.copy(r.position); s.ap.q.copy(r.quaternion);
      });
    });
  }
  /* não assar pisos inclinados: js/assador.js (assavel) */
  /* painel do Piso: inclinação */
  function painelPiso() {
    [MV(), V3()].forEach((M) => {
      const pn = M && (M._panelEl || document.querySelector('.map2d-props-panel[data-panel-type="object"]')); if (!pn || !pn.isConnected || !M._map) return;
      const o = (M._map.objects || []).find((x) => String(x.id) === String(pn.dataset.entityId)); if (!o || !(o.tipo === 'piso' || (window.PisoCustom && PisoCustom.ehTipo && PisoCustom.ehTipo(o.tipo) && !PisoCustom.ehTeto(o.tipo)))) return;
      let d = pn.querySelector('.incl362'); const ae = document.activeElement;
      if (d && d.dataset.id === String(o.id)) { const i = d.querySelector('[data-i362="g"]'), s = d.querySelector('[data-i362="d"]'); if (i && ae !== i) i.value = String(+o.inclinacao362 || 0).replace('.', ','); if (s && ae !== s) s.value = String(+o.inclinacaoDir362 || 0); return; }
      if (d) d.remove(); d = document.createElement('div'); d.className = 'map-panel-section incl362'; d.dataset.id = String(o.id);
      d.innerHTML = '<div class="map-panel-section-title">↗ Inclinação do piso</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field" style="margin:0" title="Graus (−45 a 45). 0 = plano. O piso gira em torno da borda baixa."><span>Inclinação (°)</span><input type="text" inputmode="decimal" data-i362="g" value="' + String(+o.inclinacao362 || 0).replace('.', ',') + '"></label>'
        + '<label class="map-panel-field" style="margin:0" title="Para que lado o piso sobe (eixos do próprio piso)"><span>Sobe para</span><select data-i362="d"><option value="0">+X (largura)</option><option value="90">+Y (profundidade)</option><option value="180">−X</option><option value="270">−Y</option></select></label></div>'
        + '<div style="font-size:11px;opacity:.7">Rampa de acessibilidade: até 8,33 % ≈ 4,76° (NBR 9050). No 3D a borda baixa fica no lugar.</div>';
      const ref = pn.querySelector('.map-panel-actions'); if (ref && ref.parentNode) ref.parentNode.insertBefore(d, ref); else pn.appendChild(d);
      d.querySelector('[data-i362="d"]').value = String(+o.inclinacaoDir362 || 0);
      d.addEventListener('pointerdown', (e) => e.stopPropagation());
      d.querySelector('[data-i362="g"]').addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; gravarPiso(o, { inclinacao362: Math.max(-45, Math.min(45, Math.round(v * 100) / 100)) }, '↗ Inclinação do piso'); });
      d.querySelector('[data-i362="d"]').addEventListener('change', (e) => gravarPiso(o, { inclinacaoDir362: +e.target.value || 0 }, '↗ Direção da inclinação'));
    });
  }
  (function reg(n) { if (window.AoPainel332) AoPainel332(painelPiso); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  setInterval(() => { try { ganchoDividir(); barra(); carimbo(); atualizarPilha(); painelPiso(); } catch (e) { /* ignora */ } }, 250);
  setInterval(() => { try { aplicarIncl(); } catch (e) { /* ignora */ } }, 400);
  window.Ferramentas3D362 = { A, PIL, selW, dividirNaMira, barra, carimbo, concluirParede, portaAbertaNoRaio, pilhaDoRaio, trocar, aplicarIncl, Incl };
})();
