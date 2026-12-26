/* js/copiar-terreno-360.js — [360ª, lote G] COPIAR/COLAR COM O TERRENO (escavações e blocos) ENTRE O MAPA 2D E O VER EM 3D, e a BARRA
 * FLUTUANTE DA FERRAMENTA no Modo Edição do 3D (window.CopiarTerreno360).
 *
 * Pedidos (verbatim):
 *  • "Deve ser possível copiar uma região do mapa, além de apenas os objetos, considerando também o terreno modificado (escavações e adição de
 *    blocos de construção). No colar, deve ser possível definir uma altura diferente, além de poder deslocar nos eixos x e z. Por padrão, cola
 *    no mesmo nível de altura do mundo. A não ser que se tenha definido algum ponto de ancoragem previamente. Copiar e colar, deve funcionar, no
 *    2D e 3D, reciprocamente. [...] Prompt para isso: 'prompt-IA copiar e  colar com o terreno junto.txt'. Sobre esse prompt anterior (do
 *    copiar e colar), analise e implemente o que for melhor e mais intuitivo para o nosso projeto."
 *  • "No 'Modo Edição', os controles que tem no cabeçalho do mapa 2D para uma ferramenta específica da janela 'Ferramentas' (do mapa 2D) deve
 *    aparecer em uma barra flutuante. Assim como os recursos de 'Selecionar', 'Copiar', 'Colar', 'Recortar' etc. Por exemplo, para a
 *    ferramenta de colocar o objeto Parede, o 'A|B' (que controla o destaque visual das faces das paredes) deve ficar nessa barra."
 *
 * Do prompt, o que entrou (adaptado ao modelo do app — o terreno aqui é map.subsolo = células ESCAVADAS 'i,j,k' + rampas, e map.tijolos =
 * blocos colocados; o que não está na lista é terra intocada):
 *  • CLIPBOARD RELATIVO: ao copiar (Ctrl+C, botão, 📋 do painel — no 2D ou no 3D) a caixa do que foi copiado (ou a REGIÃO desenhada) leva junto
 *    as células escavadas e as rampas das colunas dessa caixa (só as que existem: o "auto-trim" de altura vem de graça) e os blocos dentro
 *    dela, com posições relativas. A área de transferência continua UMA só (MapView._clipboard): o terreno vai ao lado dela.
 *  • ⬚ REGIÃO: no 2D, arrastar um retângulo copia tudo o que está dentro (objetos, paredes, portas/janelas, textos) + o terreno — mesmo sem
 *    objeto nenhum (só a escavação). No 3D, dois cliques com a mira marcam os cantos.
 *  • COLAR: objetos como sempre (2D: no mesmo lugar ou na vista; 3D: onde a mira aponta) e o terreno com o MESMO deslocamento, encaixado na
 *    grade das células (o deslocamento todo é arredondado para a célula quando há escavação, para objetos e buraco continuarem alinhados).
 *    ΔX / ΔZ / ΔY extras no painel ⛰️ (valem para tudo o que é colado). Por padrão a altura é a MESMA do mundo; com uma 📍 ÂNCORA marcada antes
 *    de copiar, a âncora vai para o ponto da mira no 3D (x, y e z — dá para colar um porão no alto de um morro) ou para o último ponto do mouse
 *    no 2D. Modo "mesclar" (só acrescenta) ou "substituir" (o destino fica igual à origem dentro da caixa: escava e aterra).
 *  • FANTASMA (3D, com o painel ⛰️ aberto): caixa vermelha = escavações, verde = blocos, ciano = objetos, onde vão cair, com a linha de
 *    projeção até o chão — segue a mira. Desfazer/refazer (Ctrl+Z) em passo próprio ("Colar com terreno").
 *  • Recortar com terreno: o terreno da origem é desfeito (as células voltam a ser terra e os blocos saem).
 *  • BARRA DA FERRAMENTA (3D, Modo Edição, logo abaixo da barra 🎯/📋/📥/✂️): os controles do cabeçalho do 2D para a ferramenta atual —
 *    🧱 Parede: Espessura (a mesma do 2D), A|B (faces A e B no 3D), ⇆ inverter e ⛓ cadeia das paredes selecionadas; 🚪/🪟: as dicas do 2D e
 *    A|B; Blocos (tijolo, escavar, aterrar, rampa): troca rápida entre elas; Mirar com paredes selecionadas: A|B ⇆ ⛓ (como a seleção do 2D).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const V = () => window.View3D, MV = () => window.MapView, E3 = () => window.Edicao3DSelecao329;
  const em3D = () => { const v = V(); return !!(v && v._engine && v._container && v._container.isConnected && v._map); };
  const mapaAtivo = () => (em3D() ? V()._map : (MV() && MV()._map) || null);
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const fmt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');

  const CT = { dados: null, ultimoClip: null, regiaoForcada: null, ancora: null, painel: false, opc: { terreno: false, dx: 0, dy: 0, dz: 0, modo: 'mesclar' }, mouse2D: null, regiao3D: null, forcar: false, seguir: null };
  /* [363ª] pedido verbatim: "Sobre copiar/colar com terreno, simplefique esse processo. Deve ser um simples copiar (CTRL+C) e colar (CTRL+V).
     Deve ter uma combinação de atalho especial ou marcar uma opção para que as escavações e blocos [...] seja copiado e seja possível colar em
     outro lugar. Não precisa de âncora, nem de uma janela para isso. Assim como no colar normal, tudo que foi colado ainda fica sujeito a ser
     movimentado [...] O que vai mudar é a opção 'levar escavações e blocos junto ao copiar' marcada ou não. [...] Fica semelhante ao
     CTRL+SHIFT+V do colar paredes junto com as portas e janelas."
     → o painel ⛰️ (região, âncora, ΔX/ΔY/ΔZ, mesclar/substituir) saiu da interface. Ficou: o botão ⛰️ (ligado/desligado) = a opção "levar
       escavações e blocos junto ao copiar"; com ela ligada, Ctrl+V cola os objetos E o terreno da caixa deles. Ctrl+Alt+V cola com o terreno
       mesmo com a opção desligada (Ctrl+Alt+Shift+V: com terreno e com as portas/janelas). O Ctrl+C sempre guarda o terreno da caixa do que
       foi copiado, então dá para decidir na hora de colar. Depois de colar, o terreno colado ACOMPANHA os objetos colados enquanto eles
       continuarem selecionados (arrastar, setas, mover no 3D): as escavações andam em passos de uma célula; os blocos, junto. */
  try { CT.opc.terreno = localStorage.getItem('ct363-terreno') === '1'; } catch (e) { /* ignora */ }
  function opcaoTerreno(v) { if (v === undefined) return CT.opc.terreno; CT.opc.terreno = !!v; try { localStorage.setItem('ct363-terreno', CT.opc.terreno ? '1' : '0'); } catch (e) { /* ignora */ } botoes363(); toast(CT.opc.terreno ? '⛰️ Ligado: copiar/colar leva junto as escavações e os blocos (Ctrl+V).' : '⛰️ Desligado: Ctrl+V cola só os objetos (Ctrl+Alt+V cola com o terreno).', 'info'); return CT.opc.terreno; }
  function botoes363() { document.querySelectorAll('.ct360-btn,[data-ct3]').forEach((b) => { b.classList.toggle('active', CT.opc.terreno); b.setAttribute('aria-pressed', CT.opc.terreno ? 'true' : 'false'); b.title = 'Levar escavações e blocos junto ao copiar/colar: ' + (CT.opc.terreno ? 'LIGADO' : 'desligado') + ' (clique para ' + (CT.opc.terreno ? 'desligar' : 'ligar') + '). Ctrl+Alt+V cola com o terreno mesmo desligado.'; }); }

  /* ═════════════════════════ captura ═════════════════════════ */
  const parse = (s) => String(s).split(',').map(Number);
  function capturar(map, r, yr) {
    const S = map.subsolo, tam = S && +S.tam > 0 ? +S.tam : 1;
    const i0 = Math.floor(r.x0 / tam), i1 = Math.floor((r.x1 - 1e-9) / tam), k0 = Math.floor(r.z0 / tam), k1 = Math.floor((r.z1 - 1e-9) / tam);
    const dentroJ = (j) => !yr || ((j + 1) * tam > yr.y0 - 1e-6 && j * tam < yr.y1 + 1e-6);
    const cel = ((S && S.celulas) || []).map(parse).filter(([i, j, k]) => i >= i0 && i <= i1 && k >= k0 && k <= k1 && dentroJ(j)).map(([i, j, k]) => [i - i0, j, k - k0]);
    const rampas = Object.keys((S && S.rampas) || {}).map((c) => parse(c).concat([+S.rampas[c]])).filter(([i, j, k]) => i >= i0 && i <= i1 && k >= k0 && k <= k1 && dentroJ(j)).map(([i, j, k, d]) => [i - i0, j, k - k0, d]);
    const tij = (map.tijolos || []).filter((t) => t.x >= r.x0 - 1e-6 && t.x <= r.x1 + 1e-6 && t.z >= r.z0 - 1e-6 && t.z <= r.z1 + 1e-6 && (!yr || (t.y >= yr.y0 - 1e-6 && t.y <= yr.y1 + 1e-6))).map(clone);
    const js = cel.map((c) => c[1]);
    return { tam, i0, k0, ni: i1 - i0 + 1, nk: k1 - k0 + 1, rect: Object.assign({}, r), cel, rampas, tij, jMin: js.length ? Math.min(...js) : 0, jMax: js.length ? Math.max(...js) : -1, cx: (r.x0 + r.x1) / 2, cz: (r.z0 + r.z1) / 2, ancora: CT.ancora ? Object.assign({}, CT.ancora) : null, mapaId: map.id, t: Date.now() };
  }
  const temTerreno = (P) => !!(P && (P.cel.length || P.rampas.length || P.tij.length));
  function bboxClip(clip) { const M = MV(); try { const b = M && M._bboxClipboard ? M._bboxClipboard(clip) : null; if (b && Number.isFinite(b.minX) && b.maxX >= b.minX) return { x0: b.minX, x1: b.maxX, z0: b.minY, z1: b.maxY }; } catch (e) { /* ignora */ } return null; }
  /** a área de transferência mudou (cópia no 2D ou no 3D): o terreno da caixa vai junto */
  function vigiar() {
    const M = MV(); if (!M) return; const clip = M._clipboard; if (clip === CT.ultimoClip) return; CT.ultimoClip = clip;
    const map = mapaAtivo(); if (!map) return;
    const reg = CT.regiaoForcada; CT.regiaoForcada = null;
    if (!clip || !clip.length) { if (reg) CT.dados = capturar(map, reg, reg.y0 != null ? reg : null); return; }
    const r = reg || bboxClip(clip); if (!r) { CT.dados = null; return; }
    const P = capturar(map, r, reg && reg.y0 != null ? reg : null); P.clipRef = clip; P.bbObjs = bboxClip(clip);
    CT.dados = temTerreno(P) || reg || CT.ancora ? P : null;
    if (CT.dados && temTerreno(P) && CT.opc.terreno) toast('⛰️ Terreno junto: ' + P.cel.length + ' célula' + (P.cel.length === 1 ? '' : 's') + ' escavada' + (P.cel.length === 1 ? '' : 's') + ' e ' + P.tij.length + ' bloco' + (P.tij.length === 1 ? '' : 's') + (CT.ancora ? ' · com âncora 📍' : '') + '.', 'info');
    if (clip.some((e) => e.fromCut) && temTerreno(P) && CT.opc.terreno) setTimeout(() => limparOrigem(map, P), 0);
    CT.seguir = null;
    painelAtualizar();
  }
  /* ═════════════════════════ aplicar ═════════════════════════ */
  const CAMPOS = ['walls', 'objects', 'portas', 'janelas', 'textos', 'tijolos', 'subsolo'];
  const foto = (m) => { const s = {}; CAMPOS.forEach((k) => { s[k] = m[k] === undefined ? null : clone(m[k]); }); return s; };
  async function atualizar(m, rot) {
    if (em3D() && V()._map === m) { try { await V()._afterMapMutated(); } catch (e) { /* ignora */ } return; }
    const M = MV(); if (M && M._map === m) { try { Mapping.recalcBounds && Mapping.recalcBounds(m); } catch (e) { /* ignora */ } try { await M._saveMap(rot || 'Colar com terreno'); } catch (e) { /* ignora */ } M._redrawDirty = true; return; }
    try { if (window.DB) await DB.saveMap(m); } catch (e) { /* ignora */ }
  }
  function historico(rot, antes, depois) {
    const ap = async (snap) => { const m = mapaAtivo(); if (!m) return; CAMPOS.forEach((k) => { if (snap[k] === null) delete m[k]; else m[k] = clone(snap[k]); }); await atualizar(m, rot); };
    try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(antes), redo: () => ap(depois) }); } catch (e) { /* ignora */ }
  }
  function garantirSub(m, tam) { if (!m.subsolo) m.subsolo = { tam, celulas: [] }; if (!Array.isArray(m.subsolo.celulas)) m.subsolo.celulas = []; return m.subsolo; }
  /** põe o terreno copiado no mapa com o deslocamento (m); devolve { cel, tij, fora } */
  function aplicarTerreno(m, P, DX, DZ, DY, modo) {
    const S0 = m.subsolo, tam = S0 && +S0.tam > 0 ? +S0.tam : P.tam; if (P.cel.length && Math.abs(tam - P.tam) > 1e-9) { toast('⛰️ As células deste mapa têm outro tamanho (' + tam + ' m × ' + P.tam + ' m): as escavações não foram coladas.', 'warn'); }
    const di = Math.round(DX / P.tam), dk = Math.round(DZ / P.tam), dj = Math.round(DY / P.tam), I0 = P.i0 + di, K0 = P.k0 + dk, r = { cel: 0, tij: 0, fora: 0 };
    if ((P.cel.length || P.rampas.length || modo === 'substituir') && Math.abs(tam - P.tam) < 1e-9) {
      const S = garantirSub(m, P.tam); let lista = S.celulas.slice(); const ramp = Object.assign({}, S.rampas || {});
      if (modo === 'substituir' && P.cel.length) { const jA = P.jMin + dj, jB = Math.min(-1, P.jMax + dj); lista = lista.filter((c) => { const [i, j, k] = parse(c); return !(i >= I0 && i < I0 + P.ni && k >= K0 && k < K0 + P.nk && j >= jA && j <= jB); }); Object.keys(ramp).forEach((c) => { const [i, j, k] = parse(c); if (i >= I0 && i < I0 + P.ni && k >= K0 && k < K0 + P.nk && j >= jA && j <= jB) delete ramp[c]; }); }
      const set = new Set(lista);
      P.cel.forEach(([a, j, b]) => { const jj = j + dj; if (jj >= 0 || jj < -40) { r.fora++; return; } const c = (I0 + a) + ',' + jj + ',' + (K0 + b); if (!set.has(c)) { set.add(c); lista.push(c); r.cel++; } });
      P.rampas.forEach(([a, j, b, d]) => { const jj = j + dj; if (jj >= 0 || jj < -40) return; ramp[(I0 + a) + ',' + jj + ',' + (K0 + b)] = d; });
      S.celulas = lista; if (Object.keys(ramp).length) S.rampas = ramp; S._v = (S._v || 0) + 1;
    }
    if (P.tij.length || modo === 'substituir') {
      let tj = (m.tijolos || []).slice();
      if (modo === 'substituir' && P.tij.length) { const ys = P.tij.map((t) => t.y), y0 = Math.min(...ys) + DY, y1 = Math.max(...ys) + DY, R = P.rect; tj = tj.filter((t) => !(t.x >= R.x0 + DX - 1e-6 && t.x <= R.x1 + DX + 1e-6 && t.z >= R.z0 + DZ - 1e-6 && t.z <= R.z1 + DZ + 1e-6 && t.y >= y0 - 1e-6 && t.y <= y1 + 1e-6)); }
      P.tij.forEach((t0) => { const t = clone(t0); t.id = 'tj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); t.x = +(t.x + DX).toFixed(6); t.z = +(t.z + DZ).toFixed(6); t.y = +(t.y + DY).toFixed(6); try { if (window.Mapping && Mapping._nextObjectName) t.nome = Mapping._nextObjectName(m, 'Tijolo'); } catch (e) { /* ignora */ } tj.push(t); r.tij++; });
      m.tijolos = tj;
    }
    return r;
  }
  /** recortar com terreno: a origem volta a ser terra e os blocos saem */
  async function limparOrigem(m, P) {
    const antes = foto(m), S = m.subsolo;
    if (S && P.cel.length) { const set = new Set(P.cel.map(([a, j, b]) => (P.i0 + a) + ',' + j + ',' + (P.k0 + b))); S.celulas = S.celulas.filter((c) => !set.has(c)); if (S.rampas) P.rampas.forEach(([a, j, b]) => { delete S.rampas[(P.i0 + a) + ',' + j + ',' + (P.k0 + b)]; }); S._v = (S._v || 0) + 1; }
    if (P.tij.length) { const ids = new Set(P.tij.map((t) => t.id)); m.tijolos = (m.tijolos || []).filter((t) => !ids.has(t.id)); }
    historico('Recortar terreno', antes, foto(m)); await atualizar(m, 'Recortar terreno');
  }
  /** move os elementos colados (lista {kind,id}) e soma a altura */
  function moverColados(m, refs, ddx, ddz, dy) {
    const ARR = { wall: 'walls', object: 'objects', porta: 'portas', janela: 'janelas', text: 'textos' };
    refs.forEach(({ kind, id }) => { const a = m[ARR[kind]]; const o = a && a.find((x) => String(x.id) === String(id)); if (!o) return;
      if (ddx || ddz) { if (kind === 'wall') { o.x1 = +(o.x1 + ddx).toFixed(6); o.x2 = +(o.x2 + ddx).toFixed(6); o.y1 = +(o.y1 + ddz).toFixed(6); o.y2 = +(o.y2 + ddz).toFixed(6); } else if (!((kind === 'porta' || kind === 'janela') && o.parentWallId) && Number.isFinite(+o.x)) { o.x = +(+o.x + ddx).toFixed(6); o.y = +(+o.y + ddz).toFixed(6); } }
      if (dy) { if (kind === 'object') o.elevacao = +((+o.elevacao || 0) + dy).toFixed(6); else if (kind === 'wall') o.elevacaoBase = +((+o.elevacaoBase || 0) + dy).toFixed(6); } });
  }
  /** depois de um colar (2D ou 3D): corrige o deslocamento (âncora, ΔX/ΔZ/ΔY, grade das células) e cola o terreno */
  async function posColar(m, refs, real) {
    const P = CT.dados && (!CT.dados.clipRef || CT.dados.clipRef === (MV() && MV()._clipboard)) ? CT.dados : null, usar = CT.opc.terreno || CT.forcar;
    CT.forcar = false;
    if (!P || !usar || !temTerreno(P)) return null;
    let DX = real.dx, DZ = real.dz; const DY = 0;
    if (P.cel.length) { DX = Math.round(DX / P.tam) * P.tam; DZ = Math.round(DZ / P.tam) * P.tam; }
    const ddx = +(DX - real.dx).toFixed(6), ddz = +(DZ - real.dz).toFixed(6);
    const antes = foto(m); moverColados(m, refs, ddx, ddz, 0);
    const tj0 = new Set((m.tijolos || []).map((t) => t.id)), c0 = new Set(((m.subsolo && m.subsolo.celulas) || []).slice());
    const r = aplicarTerreno(m, P, DX, DZ, DY, 'mesclar');
    historico('Colar com terreno', antes, foto(m)); await atualizar(m, 'Colar com terreno');
    /* o terreno colado acompanha os objetos colados */
    const ref = refs.find((x) => x.kind !== 'porta' && x.kind !== 'janela') || refs[0];
    const di = Math.round(DX / P.tam), dk = Math.round(DZ / P.tam), alvo = P.cel.map(([x, j, z]) => (P.i0 + di + x) + ',' + j + ',' + (P.k0 + dk + z)).filter((c) => !c0.has(c) || true);
    CT.seguir = { mapId: m.id, ref, pos0: posDe(m, ref), tam: P.tam, base: c0, cel: alvo, tij: (m.tijolos || []).filter((t) => !tj0.has(t.id)).map((t) => t.id), dx: 0, dz: 0, bx: 0, bz: 0 };
    if (r.cel || r.tij) toast('⛰️ Colado com terreno: ' + r.cel + ' célula' + (r.cel === 1 ? '' : 's') + ' escavada' + (r.cel === 1 ? '' : 's') + ' e ' + r.tij + ' bloco' + (r.tij === 1 ? '' : 's') + ' — acompanham os objetos colados enquanto estiverem selecionados.');
    return Object.assign({ DX, DZ, DY }, r);
  }
  const ARRK = { wall: 'walls', object: 'objects', porta: 'portas', janela: 'janelas', text: 'textos' };
  function posDe(m, ref) { const o = ref && (m[ARRK[ref.kind]] || []).find((x) => String(x.id) === String(ref.id)); if (!o) return null; return ref.kind === 'wall' ? { x: (+o.x1 + +o.x2) / 2, z: (+o.y1 + +o.y2) / 2 } : { x: +o.x, z: +o.y }; }
  function selecionado(ref) {
    try { if (em3D()) { const S = E3() && E3().SEL; return !!(S && S.itens && S.itens.has(ref.kind + ':' + ref.id)); } const M = MV(); return !!(M && M._toolSelection && M._toolSelection.has(ref.kind + ':' + ref.id)); } catch (e) { return false; }
  }
  /** o terreno colado anda junto com o que foi colado (enquanto continuar selecionado) */
  async function acompanhar() {
    const G = CT.seguir; if (!G) return; const m = mapaAtivo(); if (!m || m.id !== G.mapId) { CT.seguir = null; return; }
    const p = posDe(m, G.ref); if (!p || !G.pos0) { CT.seguir = null; return; }
    if (!selecionado(G.ref)) { CT.seguir = null; return; }
    const dx = p.x - G.pos0.x, dz = p.z - G.pos0.z, cx = Math.round(dx / G.tam) * G.tam, cz = Math.round(dz / G.tam) * G.tam;
    let mudou = false;
    if (G.cel.length && (Math.abs(cx - G.dx) > 1e-6 || Math.abs(cz - G.dz) > 1e-6)) {
      const di = Math.round((cx - G.dx) / G.tam), dk = Math.round((cz - G.dz) / G.tam), S = m.subsolo;
      /* as células coladas saem do lugar antigo (menos as que já existiam antes do colar — a origem fica) e vão para o novo */
      if (S && Array.isArray(S.celulas)) { const meus = new Set(G.cel.filter((c) => !G.base.has(c))), resto = S.celulas.filter((c) => !meus.has(c)), set = new Set(resto), novos = [];
        const alvo = G.cel.map((c) => { const [i, j, k] = parse(c); return (i + di) + ',' + j + ',' + (k + dk); });
        alvo.forEach((n) => { if (!set.has(n)) { set.add(n); novos.push(n); } });
        if (S.rampas) { const R = {}; Object.keys(S.rampas).forEach((c) => { if (G.cel.indexOf(c) >= 0) { const [i, j, k] = parse(c); R[(i + di) + ',' + j + ',' + (k + dk)] = S.rampas[c]; if (G.base.has(c)) R[c] = S.rampas[c]; } else if (!(c in R)) R[c] = S.rampas[c]; }); S.rampas = R; }
        S.celulas = resto.concat(novos); S._v = (S._v || 0) + 1; G.cel = alvo; }
      G.dx = cx; G.dz = cz; mudou = true;
    }
    if (G.tij.length && (Math.abs(dx - G.bx) > 1e-4 || Math.abs(dz - G.bz) > 1e-4)) {
      const ids = new Set(G.tij); (m.tijolos || []).forEach((t) => { if (ids.has(t.id)) { t.x = +(t.x + dx - G.bx).toFixed(6); t.z = +(t.z + dz - G.bz).toFixed(6); } });
      G.bx = dx; G.bz = dz; mudou = true;
    }
    if (mudou) await atualizar(m, 'Terreno acompanha o colado');
  }
  /** só o terreno (região sem objetos, ou botão "Colar terreno") */
  async function colarSoTerreno() {
    const P = CT.dados, m = mapaAtivo(); if (!P || !temTerreno(P) || !m) { toast('⛰️ Não há terreno copiado (escavações ou blocos).', 'warn'); return null; }
    let alvo = null; if (em3D()) { const p = mira(); alvo = P.ancora ? p : { x: p.x, z: p.z, y: null }; if (!P.ancora) alvo = { x: p.x - P.cx + 0, z: p.z - P.cz + 0 }; } else if (P.ancora && CT.mouse2D) alvo = { x: CT.mouse2D.x, z: CT.mouse2D.z, y: P.ancora.y };
    let DX = 0, DZ = 0, DY = 0;
    if (P.ancora && alvo) { DX = alvo.x - P.ancora.x; DZ = alvo.z - P.ancora.z; if (alvo.y != null) DY = alvo.y - (P.ancora.y || 0); } else if (alvo) { DX = alvo.x; DZ = alvo.z; }
    DX += num(CT.opc.dx, 0); DZ += num(CT.opc.dz, 0); DY += num(CT.opc.dy, 0);
    DX = Math.round(DX / P.tam) * P.tam; DZ = Math.round(DZ / P.tam) * P.tam; if (P.cel.length) DY = Math.round(DY / P.tam) * P.tam;
    const antes = foto(m), r = aplicarTerreno(m, P, DX, DZ, DY, CT.opc.modo); historico('Colar terreno', antes, foto(m)); await atualizar(m, 'Colar terreno');
    toast('⛰️ Terreno colado: ' + r.cel + ' célula(s), ' + r.tij + ' bloco(s).'); return Object.assign({ DX, DZ, DY }, r);
  }

  /* ═════════════════════════ ganchos do colar ═════════════════════════ */
  const ARRS = ['walls', 'objects', 'portas', 'janelas', 'textos'], KIND = { walls: 'wall', objects: 'object', portas: 'porta', janelas: 'janela', textos: 'text' };
  const idsDe = (m) => { const s = new Set(); ARRS.forEach((k) => (m[k] || []).forEach((x) => s.add(k + ':' + x.id))); return s; };
  function bboxRefs(m, refs) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const ad = (x, y, r) => { if (!Number.isFinite(+x) || !Number.isFinite(+y)) return; r = r || 0; a = Math.min(a, +x - r); b = Math.min(b, +y - r); c = Math.max(c, +x + r); d = Math.max(d, +y + r); };
    refs.forEach(({ kind, id }) => { const k = Object.keys(KIND).find((q) => KIND[q] === kind), o = (m[k] || []).find((x) => String(x.id) === String(id)); if (!o) return; if (kind === 'wall') { ad(o.x1, o.y1); ad(o.x2, o.y2); } else if (kind === 'object') ad(o.x, o.y, Math.max(+o.largura || 0, +o.profundidade || 0, (+o.raio || 0) * 2) / 2); else if (!o.parentWallId) ad(o.x, o.y); });
    return Number.isFinite(a) ? { x0: a, x1: c, z0: b, z1: d } : null; }
  function ganchoMapView() {
    const M = MV(); if (!M || typeof M._clipboardPaste !== 'function') return false; if (M._ct360) return true; M._ct360 = true;
    const p0 = M._clipboardPaste;
    M._clipboardPaste = async function () {
      const m = this._map, antes = m ? idsDe(m) : null, P = CT.dados, clip = this._clipboard, bbC = bboxClip(clip || []);
      const r = await p0.apply(this, arguments);
      try { if (m && antes) { const novos = []; ARRS.forEach((k) => (m[k] || []).forEach((x) => { if (!antes.has(k + ':' + x.id)) novos.push({ kind: KIND[k], id: x.id }); }));
        if (novos.length) { const bbN = bboxRefs(m, novos), real = bbC && bbN ? { dx: (bbN.x0 + bbN.x1) / 2 - (bbC.x0 + bbC.x1) / 2, dz: (bbN.z0 + bbN.z1) / 2 - (bbC.z0 + bbC.z1) / 2 } : { dx: 0, dz: 0 };
          await posColar(m, novos, real); } else CT.forcar = false; } } catch (e) { console.warn('[CopiarTerreno360] colar 2D', e); }
      return r;
    };
    /* mouse do 2D (destino da âncora) */
    const cv = M._renderer && M._renderer.canvas; if (cv && !cv._ct360) { cv._ct360 = true; cv.addEventListener('pointermove', (e) => { try { const rc = cv.getBoundingClientRect(), sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height, w = M._renderer.screenToWorld(sx, sy); CT.mouse2D = { x: w.x, z: w.y }; } catch (er) { /* ignora */ } }); }
    return true;
  }
  function ganchoHistory() {
    const H = window.History; if (!H || !H.push || H._ct360) return !!(H && H._ct360); H._ct360 = true;
    const p0 = H.push.bind(H);
    H.push = function (ent) {
      const r = p0(ent);
      if (ent && /^Colar( com portas e janelas)? \(3D\)$/.test(ent.label || '') && em3D()) {
        const v = V(), m = v._map, P = CT.dados, clip = MV() && MV()._clipboard, bbC = bboxClip(clip || []), alvo = mira();
        Promise.resolve().then(() => { const S = E3() && E3().SEL; const refs = S ? [...S.itens.values()] : []; if (!refs.length) return; const bbN = bboxRefs(m, refs), real = bbC && bbN ? { dx: (bbN.x0 + bbN.x1) / 2 - (bbC.x0 + bbC.x1) / 2, dz: (bbN.z0 + bbN.z1) / 2 - (bbC.z0 + bbC.z1) / 2 } : { dx: 0, dz: 0 };
          posColar(m, refs, real).catch((e) => console.warn('[CopiarTerreno360] colar 3D', e)); });
      }
      return r;
    };
    return true;
  }

  /* ═════════════════════════ mira do 3D (com a altura) ═════════════════════════ */
  function mira() {
    const v = V(); if (!v || !v._engine) return { x: 0, y: 0, z: 0 }; const eng = v._engine, cam = v._camera, ray = eng.centerRay(cam), aP = (v._map && v._map.alturaPiso) || 2.8;
    let t = null; try { const h = eng.pickEdicao ? eng.pickEdicao(ray.origin, ray.dir) : eng.pickFromRay(ray.origin, ray.dir); if (h) t = h.t != null ? h.t : (eng._rayPickableT ? eng._rayPickableT(h, ray.origin, ray.dir) : null); } catch (e) { /* ignora */ }
    try { const s = eng.raycastSurface && eng.raycastSurface(ray.origin, ray.dir); if (s && Number.isFinite(s.y)) { const ts = Math.hypot(s.x - ray.origin.x, s.y - ray.origin.y, s.z - ray.origin.z); if (t == null || ts < t) t = ts; } } catch (e) { /* ignora */ }
    const andar = Math.max(0, Math.floor(((+cam.y || 1.6) - 0.2) / aP)), yChao = andar * aP;
    if ((t == null || t > 60) && ray.dir.y < -0.02) { const tc = (yChao - ray.origin.y) / ray.dir.y; if (tc > 0 && tc < 60) t = tc; }
    if (t == null || t > 60) { const d = Math.hypot(ray.dir.x, ray.dir.z) || 1; return { x: cam.x + ray.dir.x / d * 1.5, y: yChao, z: cam.z + ray.dir.z / d * 1.5 }; }
    return { x: ray.origin.x + ray.dir.x * t, y: ray.origin.y + ray.dir.y * t, z: ray.origin.z + ray.dir.z * t };
  }

  /* ═════════════════════════ região ═════════════════════════ */
  function refsNaRegiao(m, r) {
    const dentro = (x, y) => x >= r.x0 - 1e-6 && x <= r.x1 + 1e-6 && y >= r.z0 - 1e-6 && y <= r.z1 + 1e-6, refs = [];
    (m.walls || []).forEach((w) => { if (dentro(w.x1, w.y1) && dentro(w.x2, w.y2)) refs.push({ kind: 'wall', id: w.id }); });
    const ws = new Set(refs.map((x) => String(x.id)));
    (m.objects || []).forEach((o) => { if (dentro(+o.x, +o.y) && (!r.y0 && r.y0 !== 0 || true)) refs.push({ kind: 'object', id: o.id }); });
    ['portas', 'janelas'].forEach((k) => (m[k] || []).forEach((d) => { if (d.parentWallId ? ws.has(String(d.parentWallId)) : dentro(+d.x, +d.y)) refs.push({ kind: KIND[k], id: d.id }); }));
    (m.textos || []).forEach((t) => { if (dentro(+t.x, +t.y)) refs.push({ kind: 'text', id: t.id }); });
    return refs;
  }
  async function copiarRegiao(r) {
    const m = mapaAtivo(); if (!m) return; const refs = refsNaRegiao(m, r); CT.regiaoForcada = r;
    if (em3D()) { if (refs.length && E3()) E3().copiar(m, refs, 'copy'); }
    else { const M = MV(); if (refs.length && M && M._clipboardCutOrCopy) { const ant = M._toolSelection; M._toolSelection = new Set(refs.map((x) => x.kind + ':' + x.id)); try { await M._clipboardCutOrCopy('copy'); } finally { M._toolSelection = ant; } } }
    if (!refs.length) { CT.regiaoForcada = null; CT.dados = capturar(m, r, r.y0 != null ? r : null); }
    else vigiar();
    const P = CT.dados; CT.regiao = r;
    toast('⬚ Região copiada: ' + refs.length + ' elemento(s)' + (P ? ', ' + P.cel.length + ' célula(s) escavada(s), ' + P.tij.length + ' bloco(s)' : '') + (refs.length ? '' : ' — cole o terreno pelo painel ⛰️ (Colar terreno)') + '.');
    painelAtualizar();
  }
  /* 2D: arrastar um retângulo por cima do mapa */
  function regiao2D() {
    const M = MV(), cv = M && M._renderer && M._renderer.canvas; if (!cv) return; const rc = cv.getBoundingClientRect();
    const ov = document.createElement('div'); ov.className = 'ct360-ov'; ov.style.cssText = 'position:fixed;left:' + rc.left + 'px;top:' + rc.top + 'px;width:' + rc.width + 'px;height:' + rc.height + 'px;z-index:9000;cursor:crosshair;background:rgba(34,211,238,.04)';
    const caixa = document.createElement('div'); caixa.style.cssText = 'position:absolute;border:2px dashed #22d3ee;background:rgba(34,211,238,.12);display:none'; ov.appendChild(caixa);
    const dica = document.createElement('div'); dica.textContent = '⬚ Arraste para marcar a região a copiar (Esc cancela)'; dica.style.cssText = 'position:absolute;left:50%;top:10px;transform:translateX(-50%);background:#0f172a;color:#e2e8f0;padding:4px 10px;border-radius:8px;font:12px system-ui'; ov.appendChild(dica);
    document.body.appendChild(ov); let p0 = null;
    const mundo = (e) => { const sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height, w = M._renderer.screenToWorld(sx, sy); return { x: w.x, z: w.y }; };
    const fim = () => { ov.remove(); document.removeEventListener('keydown', esc, true); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fim(); } }; document.addEventListener('keydown', esc, true);
    ov.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); p0 = { cx: e.clientX, cy: e.clientY, w: mundo(e) }; caixa.style.display = 'block'; });
    ov.addEventListener('pointermove', (e) => { if (!p0) return; const x = Math.min(p0.cx, e.clientX) - rc.left, y = Math.min(p0.cy, e.clientY) - rc.top; Object.assign(caixa.style, { left: x + 'px', top: y + 'px', width: Math.abs(e.clientX - p0.cx) + 'px', height: Math.abs(e.clientY - p0.cy) + 'px' }); });
    ov.addEventListener('pointerup', (e) => { if (!p0) return; const w1 = mundo(e), r = { x0: Math.min(p0.w.x, w1.x), x1: Math.max(p0.w.x, w1.x), z0: Math.min(p0.w.z, w1.z), z1: Math.max(p0.w.z, w1.z) }; fim(); if (r.x1 - r.x0 < 0.05 || r.z1 - r.z0 < 0.05) return; copiarRegiao(r); });
  }
  /* 3D: dois cliques com a mira */
  function ganchoClique3D() {
    const v = V(); if (!v || typeof v._cliqueEdicao3D !== 'function' || !v._sel329) return false; if (v._ct360) return true; v._ct360 = true;
    const c0 = v._cliqueEdicao3D;
    v._cliqueEdicao3D = function () {
      if (CT.regiao3D) { const p = mira(); if (CT.regiao3D === 1) { CT.regiao3D = { a: p }; toast('⬚ Canto 1 marcado — mire no canto oposto e clique.', 'info'); return; } const a = CT.regiao3D.a; CT.regiao3D = null; copiarRegiao({ x0: Math.min(a.x, p.x), x1: Math.max(a.x, p.x), z0: Math.min(a.z, p.z), z1: Math.max(a.z, p.z) }); return; }
      if (CT.marcarAncora) { CT.marcarAncora = false; const p = mira(); CT.ancora = { x: p.x, y: p.y, z: p.z }; toast('📍 Âncora marcada (' + fmt(p.x) + '; ' + fmt(p.y) + '; ' + fmt(p.z) + ' m). Copie agora — ao colar, ela vai para o ponto da mira.'); painelAtualizar(); return; }
      return c0.apply(this, arguments);
    };
    return true;
  }

  /* ═════════════════════════ painel ⛰️ ═════════════════════════ */
  let PN = null;
  function painel(mostrar) {
    CT.painel = mostrar == null ? !CT.painel : !!mostrar;
    if (!CT.painel) { if (PN) PN.remove(); PN = null; fantasma(null); return; }
    if (!PN) {
      PN = document.createElement('div'); PN.className = 'ct360-painel';
      PN.style.cssText = 'position:fixed;z-index:2147482000;width:270px;background:rgba(15,20,28,.95);color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:8px 10px;font:12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)';
      PN.addEventListener('pointerdown', (e) => e.stopPropagation()); PN.addEventListener('keydown', (e) => e.stopPropagation());
      PN.addEventListener('click', async (e) => { const b = e.target.closest('[data-ct]'); if (!b) return; e.stopPropagation(); const k = b.dataset.ct;
        if (k === 'x') painel(false); else if (k === 'regiao') { if (em3D()) { CT.regiao3D = 1; toast('⬚ Região no 3D: mire num canto e clique (Modo Edição).', 'info'); } else regiao2D(); }
        else if (k === 'ancora') { if (em3D()) { CT.marcarAncora = true; toast('📍 Mire no ponto de referência e clique.', 'info'); } else { CT.marcarAncora2D = true; toast('📍 Clique no mapa 2D no ponto de referência (a altura vem do campo Âncora Y).', 'info'); } }
        else if (k === 'semancora') { CT.ancora = null; if (CT.dados) CT.dados.ancora = null; }
        else if (k === 'colar') await colarSoTerreno();
        painelAtualizar(); });
      PN.addEventListener('change', (e) => { const k = e.target.dataset.co; if (!k) return; if (k === 'terreno') CT.opc.terreno = e.target.checked; else if (k === 'modo') CT.opc.modo = e.target.value; else if (k === 'ay') { if (CT.ancora) CT.ancora.y = num(String(e.target.value).replace(',', '.'), 0); if (CT.dados && CT.dados.ancora) CT.dados.ancora.y = CT.ancora ? CT.ancora.y : 0; } else CT.opc[k] = num(String(e.target.value).replace(',', '.'), 0); });
      document.body.appendChild(PN);
    }
    painelAtualizar();
  }
  function painelAtualizar() {
    if (!PN) return; const P = CT.dados, o = CT.opc, a = CT.ancora || (P && P.ancora);
    const foco = document.activeElement && PN.contains(document.activeElement) ? document.activeElement.dataset.co : null; if (foco && foco !== 'terreno' && foco !== 'modo') return;
    PN.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="flex:1">⛰️ Copiar/colar com terreno</b><button type="button" class="icon-btn sm" data-ct="x" title="Fechar">✕</button></div>'
      + '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-co="terreno"' + (o.terreno ? ' checked' : '') + '> levar escavações e blocos junto ao copiar</label>'
      + '<div style="margin:6px 0;padding:6px;border-radius:8px;background:#0b1220">' + (P ? '📋 ' + (P.clipRef ? P.clipRef.length + ' elemento(s) + ' : 'só terreno: ') + P.cel.length + ' célula(s) escavada(s), ' + P.rampas.length + ' rampa(s), ' + P.tij.length + ' bloco(s) · caixa ' + fmt(P.rect.x1 - P.rect.x0) + ' × ' + fmt(P.rect.z1 - P.rect.z0) + ' m' : '<span style="opacity:.7">Nada com terreno copiado ainda.</span>') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">' + [['dx', 'ΔX (m)'], ['dz', 'ΔZ (m)'], ['dy', 'ΔY altura (m)']].map(([k, r]) => '<label style="display:flex;flex-direction:column;gap:2px"><span style="opacity:.8">' + r + '</span><input data-co="' + k + '" value="' + fmt(o[k]) + '" style="width:100%;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:2px 4px"></label>').join('') + '</div>'
      + '<label style="display:flex;gap:6px;align-items:center;margin-top:6px">Terreno no destino <select data-co="modo" style="flex:1;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px"><option value="mesclar"' + (o.modo === 'mesclar' ? ' selected' : '') + '>mesclar (só acrescenta)</option><option value="substituir"' + (o.modo === 'substituir' ? ' selected' : '') + '>substituir (fica igual à origem)</option></select></label>'
      + '<div style="margin-top:6px">📍 Âncora: ' + (a ? fmt(a.x) + '; ' + fmt(a.z) + ' · Y <input data-co="ay" value="' + fmt(a.y || 0) + '" style="width:52px;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:1px 3px"> m <button type="button" class="icon-btn sm" data-ct="semancora" title="Tirar a âncora">✖</button>' : '<span style="opacity:.7">nenhuma (cola na mesma altura do mundo)</span>') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn secondary sm" data-ct="regiao" title="' + (em3D() ? 'Dois cliques com a mira marcam os cantos' : 'Arraste um retângulo no mapa') + '">⬚ Copiar região</button><button type="button" class="btn secondary sm" data-ct="ancora" title="Ponto de referência do que vai ser copiado">📍 Marcar âncora</button><button type="button" class="btn secondary sm" data-ct="colar"' + (P && temTerreno(P) ? '' : ' disabled') + ' title="Cola só o terreno (' + (em3D() ? 'na mira' : 'no mesmo lugar + Δ') + ')">📥 Colar só o terreno</button></div>'
      + '<div style="opacity:.7;font-size:11px;margin-top:6px">Ctrl+V cola objetos e terreno juntos (2D: no lugar; 3D: na mira). ' + (em3D() ? 'Fantasma: vermelho = escavação, verde = blocos, ciano = objetos.' : 'Com âncora, ela vai para o último ponto do mouse.') + '</div>';
    posicionar();
  }
  function posicionar() {
    if (!PN) return;
    if (em3D()) { const b = V()._container.querySelector('#v3d-ferr360') || V()._container.querySelector('#v3d-sel329'); const r = b ? b.getBoundingClientRect() : { right: window.innerWidth - 10, bottom: 120 }; PN.style.left = Math.max(6, Math.min(window.innerWidth - 280, r.right - 270)) + 'px'; PN.style.top = (r.bottom + 6) + 'px'; }
    else { const bt = document.querySelector('#tbm-paste'), r0 = bt && bt.getBoundingClientRect(), r = r0 && r0.width ? r0 : { left: 130, bottom: 100 }; PN.style.left = Math.max(6, Math.min(window.innerWidth - 280, r.left - 120)) + 'px'; PN.style.top = (r.bottom + 8) + 'px'; }
  }
  /* 2D: botão ⛰️ ao lado do Colar do cabeçalho + clique da âncora + desenho da região e da âncora */
  setInterval(() => {
    const p = document.querySelector('#tbm-paste'); if (p && !p.parentElement.querySelector('.ct360-btn')) { const b = document.createElement('button'); b.type = 'button'; b.className = (p.className || 'icon-btn') + ' ct360-btn'; b.textContent = '⛰️'; b.addEventListener('click', (e) => { e.stopPropagation(); opcaoTerreno(!CT.opc.terreno); }); p.insertAdjacentElement('afterend', b); botoes363(); }
    if (PN && !em3D() && !document.querySelector('#tbm-paste') && !(V() && V()._container && V()._container.isConnected)) painel(false);
    if (PN) posicionar();
  }, 500);
  document.addEventListener('pointerdown', (e) => { if (!CT.marcarAncora2D || em3D()) return; const M = MV(), cv = M && M._renderer && M._renderer.canvas; if (!cv || e.target !== cv) return; e.stopPropagation(); e.preventDefault(); CT.marcarAncora2D = false; const rc = cv.getBoundingClientRect(), w = M._renderer.screenToWorld((e.clientX - rc.left) * cv.width / rc.width, (e.clientY - rc.top) * cv.height / rc.height); CT.ancora = { x: w.x, y: 0, z: w.y }; toast('📍 Âncora marcada no 2D. Copie agora.'); painelAtualizar(); }, true);
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const a = CT.ancora, rg = CT.dados && CT.dados.rect; if (!a && !(rg && CT.painel)) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (rg && CT.painel) { const p0 = R.worldToScreen(rg.x0, rg.z0), p1 = R.worldToScreen(rg.x1, rg.z1); ctx.setLineDash([6, 4]); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.5; ctx.strokeRect(Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y)); ctx.setLineDash([]); }
    if (a) { const s = R.worldToScreen(a.x, a.z); ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill(); ctx.font = '13px system-ui'; ctx.fillText('📍', s.x - 7, s.y - 8); }
    ctx.restore();
  });

  /* ═════════════════════════ fantasma do 3D ═════════════════════════ */
  let FG = null;
  function fantasma(on) {
    const v = V(), eng = v && v._engine; if (!eng || !eng.scene) return; const T = eng.THREE;
    if (FG && (FG.parent !== eng.scene || !on)) { try { FG.parent && FG.parent.remove(FG); FG.traverse((x) => { x.geometry && x.geometry.dispose(); x.material && x.material.dispose && x.material.dispose(); }); } catch (e) { /* ignora */ } FG = null; }
    if (!on) return; const P = CT.dados; if (!P) return;
    FG = new T.Group(); FG.name = 'fantasma360'; FG.userData.semPick = true; eng.scene.add(FG);
    const p = mira(); let DX, DZ, DY = num(CT.opc.dy, 0);
    const c = P.bbObjs ? { x: (P.bbObjs.x0 + P.bbObjs.x1) / 2, z: (P.bbObjs.z0 + P.bbObjs.z1) / 2 } : { x: P.cx, z: P.cz };
    if (P.ancora) { DX = p.x - P.ancora.x; DZ = p.z - P.ancora.z; DY += p.y - (P.ancora.y || 0); } else { DX = p.x - c.x; DZ = p.z - c.z; }
    DX += num(CT.opc.dx, 0); DZ += num(CT.opc.dz, 0); if (P.cel.length) { DX = Math.round(DX / P.tam) * P.tam; DZ = Math.round(DZ / P.tam) * P.tam; DY = Math.round(DY / P.tam) * P.tam; }
    const caixa = (x0, y0, z0, x1, y1, z1, cor) => { const b = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)); const h = new T.Box3Helper(b, cor); h.material.depthTest = false; h.material.transparent = true; h.renderOrder = 998; h.raycast = () => {}; FG.add(h); return b; };
    let base = null;
    if (P.cel.length) { const t = P.tam, is = P.cel.map((q) => q[0]), ks = P.cel.map((q) => q[2]); base = caixa((P.i0 + Math.min(...is)) * t + DX, (P.jMin) * t + DY, (P.k0 + Math.min(...ks)) * t + DZ, (P.i0 + Math.max(...is) + 1) * t + DX, (P.jMax + 1) * t + DY, (P.k0 + Math.max(...ks) + 1) * t + DZ, 0xef4444); }
    if (P.tij.length) { const xs = P.tij.map((q) => q.x), ys = P.tij.map((q) => q.y), zs = P.tij.map((q) => q.z), m = Math.max(...P.tij.map((q) => Math.max(q.sx || 0.1, q.sy || 0.1, q.sz || 0.1))) / 2; const b = caixa(Math.min(...xs) - m + DX, Math.min(...ys) - m + DY, Math.min(...zs) - m + DZ, Math.max(...xs) + m + DX, Math.max(...ys) + m + DY, Math.max(...zs) + m + DZ, 0x22c55e); base = base || b; }
    if (P.bbObjs) { const b = caixa(P.bbObjs.x0 + DX, DY, P.bbObjs.z0 + DZ, P.bbObjs.x1 + DX, DY + 2.5, P.bbObjs.z1 + DZ, 0x22d3ee); base = base || b; }
    if (base) { const cx = (base.min.x + base.max.x) / 2, cz = (base.min.z + base.max.z) / 2, g = new T.BufferGeometry().setFromPoints([new T.Vector3(cx, base.min.y, cz), new T.Vector3(cx, Math.min(0, base.min.y) - 0.01, cz), new T.Vector3(p.x, p.y, p.z)]); const l = new T.Line(g, new T.LineDashedMaterial({ color: 0xfde68a, dashSize: 0.15, gapSize: 0.1, depthTest: false, transparent: true })); l.computeLineDistances(); l.renderOrder = 998; l.raycast = () => {}; FG.add(l); }
  }
  setInterval(() => { try { if (CT.painel && em3D() && V()._modelarObjetosHabilitado && CT.dados) fantasma(true); else if (FG) fantasma(null); } catch (e) { /* ignora */ } }, 250);

  /* ═════════════════════════ barra da ferramenta (3D, Modo Edição) ═════════════════════════ */
  const LIG = { ab: () => { try { return !!(MapConfig._cache && MapConfig._cache.facesAB3D359); } catch (e) { return false; } } };
  function paredesSel3D() { const S = E3() && E3().SEL, m = V() && V()._map; if (!S || !m) return []; return [...S.itens.values()].filter((x) => x.kind === 'wall').map((x) => (m.walls || []).find((w) => String(w.id) === String(x.id))).filter(Boolean); }
  function conteudoFerramenta() {
    const v = V(), t = v._buildTool, M = MV(), ws = paredesSel3D(), esp = (M && M._paredeEspessura) || 0.12;
    const ab = '<button type="button" class="icon-btn sm' + (LIG.ab() ? ' active' : '') + '" data-f360="ab" style="font-weight:700;min-width:34px" title="Mostrar/ocultar o destaque das faces A e B das paredes (no 3D)">A|B</button>';
    const selW = ws.length ? '<span style="opacity:.75">🧱 ' + ws.length + '</span><button type="button" class="icon-btn sm" data-f360="inv" title="⇆ Trocar a face A pela B (inverter) nas paredes selecionadas">⇆</button><button type="button" class="icon-btn sm" data-f360="cad" title="⛓ Selecionar as paredes ligadas pelos vértices">⛓</button>' : '';
    if (t === 'parede') return '<b>🧱 Parede</b><label style="display:flex;gap:4px;align-items:center" title="A mesma espessura da ferramenta Parede do mapa 2D">Espessura <input data-f360="esp" value="' + fmt(esp) + '" style="width:52px;background:#111827;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:1px 4px"> m</label>' + ab + selW;
    if (t === 'porta' || t === 'janela') return '<b>' + (t === 'porta' ? '🚪 Porta' : '🪟 Janela') + '</b><span style="opacity:.8">mire no CORPO de uma parede e clique para encaixar</span>' + ab;
    if (/^(tijolo|tijolo-pintar|escavar|aterrar|rampa)$/.test(t || '')) return '<b>🧱 Blocos</b>' + [['tijolo', '🧱 Tijolo'], ['escavar', '⛏️ Escavar'], ['aterrar', '🟫 Aterrar'], ['rampa', '🛝 Rampa']].map(([k, r]) => '<button type="button" class="icon-btn sm' + (t === k ? ' active' : '') + '" data-f360="tool:' + k + '">' + r + '</button>').join('') + '<button type="button" class="icon-btn sm' + (CT.opc.terreno ? ' active' : '') + '" data-f360="terreno" title="Levar escavações e blocos junto ao copiar/colar (liga/desliga)">⛰️</button>';
    if (t === 'objeto') { const it = (v._objectCatalog || [])[v._objectIndex]; return '<b>📦 Objeto</b><span style="opacity:.85">' + ((it && (it.label || it.rotulo || it.key)) || '') + '</span><span style="opacity:.7">roda do mouse troca · clique coloca</span>'; }
    if (t === 'remover') return '<b>🗑️ Apagar</b><span style="opacity:.8">mire e clique no que vai sair</span>';
    if (t === 'trena3d') return '<b>📏 Trena</b><span style="opacity:.8">clique no 1º e no 2º ponto</span>';
    if (ws.length) return '<b>Seleção</b>' + ab + selW;
    return '';
  }
  function barraFerramenta() {
    const v = V(); if (!v || !v._container || !v._container.isConnected) return; let b = v._container.querySelector('#v3d-ferr360');
    const s = v._container.querySelector('#v3d-sel329'), on = !!v._modelarObjetosHabilitado && s && s.style.display !== 'none';
    if (!on) { if (b) b.style.display = 'none'; return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'v3d-ferr360';
      b.style.cssText = 'position:absolute;z-index:60;display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:4px 8px;border-radius:10px;background:rgba(15,20,28,.88);border:1px solid #334155;box-shadow:0 4px 14px rgba(0,0,0,.35);font-size:12px;color:#e2e8f0;pointer-events:auto;max-width:560px';
      b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('keydown', (e) => e.stopPropagation());
      b.addEventListener('change', (e) => { if (e.target.dataset.f360 === 'esp') { const M = MV(), val = Math.max(0.005, num(String(e.target.value).replace(',', '.'), 0.12)); if (M) M._paredeEspessura = val; CT.espessura = val; e.target.value = fmt(val); } });
      b.addEventListener('click', (e) => { const x = e.target.closest('[data-f360]'); if (!x || x.tagName === 'INPUT') return; e.stopPropagation(); const k = x.dataset.f360, vv = V();
        if (k === 'ab') { try { MapConfig.set({ facesAB3D359: !LIG.ab() }); } catch (er) { /* ignora */ } }
        else if (k === 'inv') { const I = window.ParedeNomeInverter346, m = vv._map, antes = foto(m); paredesSel3D().forEach((w) => { if (I && I.inverter) I.inverter(m, w); }); historico('⇆ Inverter (3D)', antes, foto(m)); vv._afterMapMutated(); }
        else if (k === 'cad') { const M = MV(), S = E3().SEL, m = vv._map; paredesSel3D().forEach((w) => { let ids = []; try { ids = M && M._connectedWallIds ? (M._map === m ? M._connectedWallIds(w.id) : conectadas(m, w.id)) : conectadas(m, w.id); } catch (er) { ids = conectadas(m, w.id); } ids.forEach((id) => S.itens.set('wall:' + id, { kind: 'wall', id })); }); E3().desenharCaixas(); }
        else if (k === 'terreno') opcaoTerreno(!CT.opc.terreno);
        else if (k.indexOf('tool:') === 0) { const tl = k.slice(5); try { vv._selectBuildTool(vv._buildTool === tl ? null : tl); } catch (er) { /* ignora */ } }
        b._sig = ''; });
      v._container.appendChild(b);
    }
    const sig = [v._buildTool, LIG.ab(), paredesSel3D().length, v._objectIndex, (MV() && MV()._paredeEspessura)].join('|');
    const foco = document.activeElement && b.contains(document.activeElement);
    if (b._sig !== sig && !foco) { b._sig = sig; b.innerHTML = conteudoFerramenta(); }
    if (!b.innerHTML) { b.style.display = 'none'; return; }
    b.style.display = 'flex'; const rs = s.getBoundingClientRect(), rc = v._container.getBoundingClientRect();
    b.style.left = Math.max(6, rs.left - rc.left) + 'px'; b.style.top = (rs.bottom - rc.top + 6) + 'px';
  }
  /** paredes ligadas pelos vértices (quando o mapa do 3D não é o do 2D) */
  function conectadas(m, id) { const ws = m.walls || [], k = (x, y) => Math.round(x * 1000) + ',' + Math.round(y * 1000), vis = new Set([id]), fila = [id]; while (fila.length) { const w = ws.find((q) => q.id === fila.pop()); if (!w) continue; const ps = new Set([k(w.x1, w.y1), k(w.x2, w.y2)]); ws.forEach((q) => { if (vis.has(q.id)) return; if (ps.has(k(q.x1, q.y1)) || ps.has(k(q.x2, q.y2))) { vis.add(q.id); fila.push(q.id); } }); } return [...vis]; }
  /* botão ⛰️ na barra 🎯/📋/📥 do 3D */
  function botao3D() { const v = V(), s = v && v._container && v._container.querySelector('#v3d-sel329'); if (!s || s.querySelector('[data-ct3]')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.dataset.ct3 = '1'; b.textContent = '⛰️ Terreno'; b.addEventListener('click', (e) => { e.stopPropagation(); opcaoTerreno(!CT.opc.terreno); }); const n = s.querySelector('[data-a="n"]'); s.insertBefore(b, n || null); botoes363(); }
  /* espessura da barra vale para as paredes que a ferramenta 🧱 do 3D cria */
  function ganchoParede3D() {
    const v = V(); if (!v || typeof v._placeWithBuildTool !== 'function' || v._esp360) return !!(v && v._esp360); v._esp360 = true;
    const p0 = v._placeWithBuildTool; v._placeWithBuildTool = function () { const ant = window.__parede3D360; window.__parede3D360 = this._buildTool === 'parede'; try { return p0.apply(this, arguments); } finally { window.__parede3D360 = ant; } };
    const Mp = window.Mapping; if (Mp && !Mp._esp360) { Mp._esp360 = true; const aw = Mp.addWall.bind(Mp); Mp.addWall = function (map, x1, y1, x2, y2, extra) { if (window.__parede3D360 && CT.espessura && !(extra && extra.espessura != null)) extra = Object.assign({}, extra || {}, { espessura: CT.espessura }); return aw(map, x1, y1, x2, y2, extra); }; }
    return true;
  }
  setInterval(() => { try { if (em3D()) { botao3D(); barraFerramenta(); ganchoClique3D(); ganchoParede3D(); } vigiar(); } catch (e) { /* ignora */ } }, 300);
  setInterval(() => { acompanhar().catch(() => { /* ignora */ }); }, 250);
  /* Ctrl+Alt+V: cola com as escavações e os blocos (mesmo com a opção desligada); com Shift, também com as portas/janelas */
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || !e.altKey || e.code !== 'KeyV') return; const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const M = MV(); if (!M || !M._clipboard || !M._clipboard.length) return; e.preventDefault(); e.stopImmediatePropagation(); CT.forcar = true; setTimeout(() => { CT.forcar = false; }, 3000);
    if (em3D()) { if (E3() && E3().colar3D) E3().colar3D(e.shiftKey ? { comAberturas: true } : undefined); } else if (M._clipboardPaste) M._clipboardPaste(e.shiftKey ? { comAberturas: true } : undefined);
  }, true);
  (function tentar(n) { const r = [ganchoMapView(), ganchoHistory()]; if (r.some((x) => !x) && n < 150) setTimeout(() => tentar(n + 1), 400); })(0);

  window.CopiarTerreno360 = { CT, opcaoTerreno, acompanhar, capturar, aplicarTerreno, colarSoTerreno, copiarRegiao, posColar, painel, mira, vigiar, barraFerramenta, refsNaRegiao, temTerreno };
})();
