/* =====================================================================================================================
 * js/objetos/inventario.js — [281ª rodada, 23/10/2026] INVENTÁRIO DO PERSONAGEM (MOCHILA) + INSPEÇÃO 3D + DOCUMENTAÇÃO TÉCNICA
 *
 * Pedido: "Deve haver um inventário de objetos que ficam com o personagem" (+ prompt-IA inventário.txt):
 *  1. InventoryManager (lógica pura, sem Three.js/DOM): itens { id, name, type (categoria), tipo, modelo, quantity, maxStack, modelPath, docUrl,
 *     dados }; EMPILHA itens idênticos até maxStack, MOVE de posição (arrastar e soltar), divide pilhas e FILTRA por categoria ("só CIs",
 *     "só ferramentas", componentes, fios, peças de PC, chaves…). Guardado no mapa (map.inventario281) — a mochila é do personagem daquele cenário.
 *  2. INSPECIONAR: janela com um canvas three.js próprio (mini-cena isolada, fundo neutro) com o modelo do item em alta definição; arrastar gira
 *     360° (com inércia suave), roda = zoom, botão direito/meio = mover, duplo clique = centralizar.
 *  3. DOCUMENTAÇÃO: painel ao lado com a descrição, a PINAGEM (VCC, GND, entradas/saídas do CI…), limites de tensão/corrente e o
 *     funcionamento; HTML montado dos dados do componente; link para o datasheet (PDF) externo quando houver (docUrl).
 *  4. PEGAR/GUARDAR e USAR: G guarda na mochila o item mirado (ou o que está na mão) com animação (encolhe e voa até a câmera);
 *     I (ou o botão 🎒) abre o inventário; "Usar" (ou arrastar o item para fora da janela) fecha o inventário e põe o item NA MÃO, preso à
 *     mira (raycast) — com os encaixes de sempre (protoboard, ganchos, PCs…). Esc com ele na mão devolve para a mochila.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = () => window.ObjDet;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ═════════════════════════════════════ InventoryManager (lógica pura) ═════════════════════════════════════
  const CATS = [['todos', '🎒 Todos'], ['ci', '🧩 CIs'], ['componente', '🔩 Componentes'], ['ferramenta', '🛠️ Ferramentas'], ['fio', '🧵 Fios e cabos'], ['pc', '🖥️ Peças de PC'], ['chave', '🗝️ Chaves'], ['alimento', '🍎 Alimentos'], ['outro', '📦 Outros']];
  class InventoryManager {
    constructor(capacidade, dados) { this.cap = capacidade || 48; this.slots = new Array(this.cap).fill(null); if (dados && Array.isArray(dados.slots)) dados.slots.slice(0, this.cap).forEach((it, i) => { this.slots[i] = it || null; }); this._seq = (dados && dados.seq) || 1; }
    static chave(it) { return it.tipo + '|' + (it.modelo || '') + '|' + JSON.stringify(it.dados || {}); }
    /** adiciona `quantity` unidades (empilha até maxStack); devolve o que não coube */
    add(item) {
      let resta = Math.max(1, item.quantity || 1); const k = InventoryManager.chave(item), max = Math.max(1, item.maxStack || 1);
      for (let i = 0; i < this.cap && resta > 0; i++) { const s = this.slots[i]; if (s && InventoryManager.chave(s) === k && s.quantity < max) { const n = Math.min(resta, max - s.quantity); s.quantity += n; resta -= n; } }
      for (let i = 0; i < this.cap && resta > 0; i++) { if (!this.slots[i]) { const n = Math.min(resta, max); this.slots[i] = Object.assign({}, JSON.parse(JSON.stringify(item)), { id: 'it' + (this._seq++), quantity: n }); resta -= n; } }
      return resta;
    }
    /** tira n unidades do slot; devolve uma cópia do item com quantity = n (ou null) */
    remove(i, n) { const s = this.slots[i]; if (!s) return null; n = Math.min(s.quantity, Math.max(1, n || 1)); const out = Object.assign(JSON.parse(JSON.stringify(s)), { quantity: n }); s.quantity -= n; if (s.quantity <= 0) this.slots[i] = null; return out; }
    /** move/funde/troca: arrastar do slot a para o b */
    move(a, b) { if (a === b) return; const A = this.slots[a], B = this.slots[b]; if (!A) return; if (B && InventoryManager.chave(A) === InventoryManager.chave(B)) { const max = Math.max(1, A.maxStack || 1), n = Math.min(A.quantity, max - B.quantity); B.quantity += n; A.quantity -= n; if (A.quantity <= 0) this.slots[a] = null; return; } this.slots[a] = B; this.slots[b] = A; }
    split(i) { const s = this.slots[i]; if (!s || s.quantity < 2) return false; const j = this.slots.indexOf(null); if (j < 0) return false; const n = Math.floor(s.quantity / 2); s.quantity -= n; this.slots[j] = Object.assign(JSON.parse(JSON.stringify(s)), { id: 'it' + (this._seq++), quantity: n }); return true; }
    filtrar(cat) { return this.slots.map((s, i) => [i, s]).filter(([, s]) => s && (cat === 'todos' || s.type === cat)); }
    total() { return this.slots.reduce((t, s) => t + (s ? s.quantity : 0), 0); }
    temChave(cod) { return this.slots.some((s) => s && s.tipo === 'chave' && s.dados && s.dados.chave && s.dados.chave.cod === cod); }
    toJSON() { return { slots: this.slots, seq: this._seq }; }
  }

  /* categoria e pilha máxima de um tipo do catálogo */
  function categoriaDe(tipo, modelo) {
    if (/^pc_peca_/.test(tipo) || tipo === 'antena-wifi') return 'pc';
    if (tipo === 'chave') return 'chave';
    if (tipo === 'componente-eletronico') { if (/^(ne555|hc00)$/.test(modelo || '')) return 'ci'; if (/jumper|fio|cabo/.test(modelo || '')) return 'fio'; return 'componente'; }
    if (/cabo|fio|mangueira|extensao|patch/.test(tipo)) return 'fio';
    const C = window.ObjCategorias, cat = (OD() && OD().REG[tipo] && OD().REG[tipo].cat) || (C && C.idDe ? C.idDe(tipo) : '');
    if (cat === 'ferramentas' || /alicate|chave-|martelo|furadeira|multimetro|ferro-solda/.test(tipo)) return 'ferramenta';
    if (cat === 'alimentos') return 'alimento';
    if (cat === 'eletronica') return 'componente';
    return 'outro';
  }
  const maxDe = (tipo, modelo) => (tipo === 'componente-eletronico' ? (/jumper|cabo|fio/.test(modelo || '') ? 5 : 50) : /fixador|alimentos|parafuso/.test(tipo) ? 50 : tipo === 'chave' ? 1 : /copo|prato|talher|pote/.test(tipo) ? 10 : 5);
  const nomeDe = (tipo, modelo, dados) => { const d = OD() && OD().REG[tipo], m = d && d.modelos && d.modelos[modelo]; return (dados && dados.nome) || (m && m.rotulo) || (d && d.rotulo) || tipo; };
  const iconeDe = (tipo) => { const d = OD() && OD().REG[tipo]; return (d && d.icone) || (/^pc_peca_/.test(tipo) ? '🖥️' : '📦'); };
  function itemDe(tipo, dados) {
    const modelo = (dados && dados.modelo) || ''; const D = Object.assign({}, dados || {}); ['x', 'y', 'id', 'piso', 'elevacao', 'angulo', 'semY0', 'layerId', 'criadoEm', '_naoEmpilhar', 'dentroDe'].forEach((k) => delete D[k]);
    const name = (nomeDe(tipo, modelo, D) || '').split(' — ')[0];
    return { name, type: categoriaDe(tipo, modelo), tipo, modelo, quantity: 1, maxStack: maxDe(tipo, modelo), modelPath: 'objdet:' + tipo + '/' + modelo, docUrl: DOCS[modelo] && DOCS[modelo].pdf || null, icone: iconeDe(tipo), dados: D };
  }

  // ═════════════════════════════════════ documentação técnica (componentes) ═════════════════════════════════════
  const DOCS = {
    ne555: { titulo: 'NE555 — temporizador (DIP-8)', pinos: [['1', 'GND', 'Terra'], ['2', 'TRIG', 'Disparo: < ⅓ Vcc liga a saída'], ['3', 'OUT', 'Saída (até 200 mA)'], ['4', 'RESET', 'Ativo em 0 — ligue ao Vcc se não usar'], ['5', 'CTRL', 'Controle (⅔ Vcc); 10 nF ao GND'], ['6', 'THR', 'Limiar: > ⅔ Vcc desliga a saída'], ['7', 'DIS', 'Descarga (coletor aberto)'], ['8', 'VCC', '4,5 a 16 V']], limites: ['Vcc: 4,5 – 16 V (máx. 18 V)', 'Saída: até ±200 mA', 'Dissipação: 600 mW (DIP-8)', 'Astável: f ≈ 1,44 / ((R1 + 2·R2)·C)'], desc: 'Comparadores em ⅓ e ⅔ de Vcc + flip-flop + transistor de descarga. Monoestável (pulso), astável (pisca/oscilador) e PWM.', pdf: 'https://www.ti.com/lit/ds/symlink/ne555.pdf' },
    hc00: { titulo: '74HC00 — 4 portas NAND de 2 entradas (DIP-14)', pinos: [['1', '1A', 'Entrada'], ['2', '1B', 'Entrada'], ['3', '1Y', 'Saída'], ['4', '2A', 'Entrada'], ['5', '2B', 'Entrada'], ['6', '2Y', 'Saída'], ['7', 'GND', 'Terra'], ['8', '3Y', 'Saída'], ['9', '3A', 'Entrada'], ['10', '3B', 'Entrada'], ['11', '4Y', 'Saída'], ['12', '4A', 'Entrada'], ['13', '4B', 'Entrada'], ['14', 'VCC', '2 a 6 V']], limites: ['Vcc: 2 – 6 V', 'VIL ≤ 0,3·Vcc · VIH ≥ 0,7·Vcc (entre os dois: indefinido)', 'Saída: ±4 mA (a 4,5 V)', 'Entradas CMOS NÃO podem ficar flutuando: use pull-up/pull-down (≈ 10 kΩ)'], desc: 'Y = NOT(A AND B). Família HC (CMOS de alta velocidade), atraso típico 8 ns.', pdf: 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf' },
    bc548: { titulo: 'BC548 — transistor NPN de silício (TO-92)', pinos: [['1', 'C', 'Coletor'], ['2', 'B', 'Base'], ['3', 'E', 'Emissor']], limites: ['Vceo: 30 V', 'Ic máx.: 100 mA', 'Ptot: 500 mW', 'hFE: 110 – 800', 'Vbe ≈ 0,65 V (silício)'], desc: 'Uso geral: chave (saturação Vce ≈ 0,1 V) e amplificador. Ib ≈ Ic / 10 para saturar com folga.', pdf: 'https://www.onsemi.com/pdf/datasheet/bc546-d.pdf' },
    resistor_1k: { titulo: 'Resistor de filme de carbono ¼ W', pinos: [['1', '—', 'Terminal'], ['2', '—', 'Terminal']], limites: ['Potência: 0,25 W', 'Tolerância: ±5 % (faixa ouro)', 'Tensão máx.: 250 V'], desc: 'V = R·I; a queda de tensão aparece no simulador (ΔV). Código de cores: 1ª e 2ª faixa = dígitos, 3ª = multiplicador.' },
    led_vermelho: { titulo: 'LED 5 mm', pinos: [['A', 'Anodo', 'Perna longa (+)'], ['K', 'Catodo', 'Perna curta, lado chato da aba (−)']], limites: ['If: 20 mA (máx. 30 mA)', 'Vf: vermelho 1,9 V · verde 2,1 V · azul/branco 3,0–3,2 V', 'Vr máx.: 5 V'], desc: 'Sempre com resistor em série: R = (Vfonte − Vf) / If (ex.: (5 − 1,9) / 0,01 ≈ 330 Ω).' },
    diodo_1n4007: { titulo: '1N4007 — diodo retificador de silício', pinos: [['A', 'Anodo', ''], ['K', 'Catodo', 'Faixa prateada']], limites: ['If: 1 A', 'Vrrm: 1000 V', 'Vf ≈ 0,7 – 1,1 V'], desc: 'Conduz de A para K. Germânio (1N60): Vf ≈ 0,3 V, menor corrente.' },
    eletrolitico_100u: { titulo: 'Capacitor eletrolítico 100 µF 25 V', pinos: [['+', 'Positivo', 'Perna longa'], ['−', 'Negativo', 'Faixa com "−" na capa']], limites: ['Tensão máx.: 25 V', 'Polarizado: invertido aquece e estufa'], desc: 'Armazena carga (Q = C·V); constante de tempo τ = R·C.' },
  };
  ['resistor_330', 'resistor_10k'].forEach((k) => { DOCS[k] = DOCS.resistor_1k; }); ['led_verde', 'led_azul', 'led_3mm'].forEach((k) => { DOCS[k] = DOCS.led_vermelho; });
  function docHtml(it) {
    const d = DOCS[it.modelo], R = OD() && OD().REG[it.tipo], md = R && R.modelos && R.modelos[it.modelo];
    let h = '<h3 style="margin:0 0 6px">' + esc(d ? d.titulo : it.name) + '</h3>';
    h += '<div style="opacity:.85;margin-bottom:8px">' + esc(d ? d.desc : ((md && md.info) || (R && R.rotulo) || '')) + '</div>';
    if (d && d.pinos) h += '<b>Pinagem</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px;font-size:12px">' + d.pinos.map(([n, s, x]) => '<tr><td style="border-bottom:1px solid #334155;padding:2px 4px;width:28px">' + esc(n) + '</td><td style="border-bottom:1px solid #334155;padding:2px 4px;font-weight:700;color:' + (/GND/.test(s) ? '#93c5fd' : /VCC|Anodo|Positivo/.test(s) ? '#fca5a5' : '#e5e7eb') + '">' + esc(s) + '</td><td style="border-bottom:1px solid #334155;padding:2px 4px;opacity:.85">' + esc(x) + '</td></tr>').join('') + '</table>';
    if (d && d.limites) h += '<b>Limites</b><ul style="margin:4px 0 8px 18px;padding:0">' + d.limites.map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>';
    if (it.dados && Object.keys(it.dados).length) { const ks = Object.keys(it.dados).filter((k) => !/^(tipo|modelo|largura|profundidade|altura|cor)$/.test(k) && typeof it.dados[k] !== 'object'); if (ks.length) h += '<b>Dados deste item</b><div style="font-size:12px;opacity:.85">' + ks.map((k) => esc(k) + ': ' + esc(it.dados[k])).join(' · ') + '</div>'; }
    if (it.docUrl) h += '<div style="margin-top:8px"><a href="' + esc(it.docUrl) + '" target="_blank" rel="noopener" style="color:#93c5fd">📄 Abrir o datasheet (PDF) ↗</a></div>';
    return h;
  }

  // ═════════════════════════════════════ estado (por mapa) ═════════════════════════════════════
  const view = () => window.View3D;
  function mapa() { const V = view(); return (V && V._map) || (window.MapView && MapView._map) || null; }
  let INV = null, INVmapa = null;
  function inv() { const m = mapa(); if (!m) return INV || (INV = new InventoryManager(48)); if (INVmapa !== m) { INV = new InventoryManager(48, m.inventario281); INVmapa = m; } return INV; }
  function salvar() { const m = mapa(); if (!m || !INV) return; m.inventario281 = INV.toJSON(); try { if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } atualizarBotao(); }
  function adicionar(item) { const sobra = inv().add(item); salvar(); if (sobra) toast('🎒 A mochila está cheia — ' + sobra + ' unidade(s) não couberam.', 'error'); return sobra; }

  // ═════════════════════════════════════ guardar (G) com animação ═════════════════════════════════════
  function voarAteCamera(v, obj3d, fim) {
    const eng = v._engine, T = eng.THREE; if (!obj3d) { fim(); return; }
    const ini = obj3d.getWorldPosition(new T.Vector3()), s0 = obj3d.scale.clone(), t0 = performance.now(), dur = 380;
    const passo = () => { const t = Math.min(1, (performance.now() - t0) / dur), e = t * t * (3 - 2 * t), cam = v._camera, alvo = new T.Vector3(cam.x, cam.y - 0.35, cam.z); const p = ini.clone().lerp(alvo, e); if (obj3d.parent) { obj3d.parent.worldToLocal(p); obj3d.position.copy(p); } obj3d.scale.copy(s0).multiplyScalar(Math.max(0.05, 1 - e)); if (t < 1) requestAnimationFrame(passo); else fim(); };
    requestAnimationFrame(passo);
  }
  function guardar(v) {
    v = v || view(); if (!v || !v._engine) return false;
    /* 1) o que está na mão (MaoItens) */
    const M = window.MaoItens;
    if (M && M._m) { const m = M._m, it = itemDe(m.tipo, m.dados); const ext = m.ext; m.origem = null; voarAteCamera(v, ext, () => { M.soltar(false); adicionar(it); toast('🎒 ' + it.name + ' guardado(a) na mochila (I abre).'); }); return true; }
    /* 2) peça de PC na mão (PCSim3D) */
    const P3 = window.PCSim3D;
    if (P3 && P3._mao && P3._mao.tipo === 'peca') { const m = P3._mao, tipo = P3.TIPO_DA_FAMILIA[m.familia] && P3.TIPO_DA_FAMILIA[m.familia](m.id); if (!tipo) return false; const it = itemDe(tipo, { peca: Object.assign({ familia: m.familia, id: m.id }, m.sub ? { sub: m.sub } : {}, m.caboFonte ? { caboFonte: m.caboFonte } : {}), nome: ((window.PCCatalogo && PCCatalogo.get(m.familia === 'm2' || m.familia === 'sata' ? 'armaz' : m.familia, m.id)) || {}).rotulo }); it.maxStack = 1; m.origem = null; voarAteCamera(v, m.malha, () => { P3.soltar(false); adicionar(it); toast('🎒 ' + it.name + ' guardado(a) na mochila.'); }); return true; }
    /* 3) item mirado no cenário */
    const eng = v._engine, ray = eng.centerRay(v._camera), hit = eng.pickFromRay(ray.origin, ray.dir); if (!hit || hit.type !== 'object' || !hit.ref) return false;
    const o = hit.ref, dist = Math.hypot((o.x || 0) - v._camera.x, (o.y || 0) - v._camera.z); if (dist > 2.8) { toast('Chegue mais perto para guardar (≤ 2,8 m).', 'error'); return true; }
    const ehMao = (M && M.ehItem && M.ehItem(o.tipo)) || /^pc_peca_/.test(o.tipo); if (!ehMao) { toast('Este objeto não cabe na mochila.', 'error'); return true; }
    let g3 = null; eng._group.children.forEach((x) => { if (!g3 && x.userData && ((x.userData.objRef && x.userData.objRef.id === o.id) || (x.userData.pick && x.userData.pick.ref === o))) g3 = x; });
    const cop = JSON.parse(JSON.stringify(o)); const it = itemDe(o.tipo, cop); if (/^pc_peca_/.test(o.tipo)) it.maxStack = 1;
    voarAteCamera(v, g3, () => { (M && M.tirarObjeto ? M.tirarObjeto : (vv, oo) => window.PCSim3D && PCSim3D.removerObjeto(vv, oo))(v, o); adicionar(it); toast('🎒 ' + it.name + ' guardado(a) na mochila (I abre).'); });
    return true;
  }
  /** USAR: tira 1 unidade e põe NA MÃO (preso à mira, com os encaixes de sempre); Esc devolve para a mochila */
  function usar(i) {
    const v = view(); if (!v || !v._engine) { toast('Abra o Ver em 3D para usar o item.', 'error'); return; }
    const it = inv().remove(i, 1); if (!it) return; salvar(); fechar();
    const devolve = () => { adicionar(Object.assign({}, it, { quantity: 1 })); toast('↩ Devolvido para a mochila.'); };
    if (/^pc_peca_/.test(it.tipo) && window.PCSim3D && it.dados && it.dados.peca) { const p = it.dados.peca; PCSim3D.segurar(v, null, p.familia, p.id, { tipo: 'inventario', dados: Object.assign({ tipo: it.tipo }, it.dados), sub: p.sub || null, devolver: devolve }); try { const cv = v._engine.renderer.domElement; cv.requestPointerLock && cv.requestPointerLock(); } catch (e) { /* ignora */ } return; }
    if (window.MaoItens) { MaoItens.segurar(v, it.tipo, Object.assign({ modelo: it.modelo }, it.dados), { desfazer: devolve }); try { const cv = v._engine.renderer.domElement; cv.requestPointerLock && cv.requestPointerLock(); } catch (e) { /* ignora */ } }
  }
  /* PCSim3D: peça vinda da mochila — Esc devolve para a mochila (não some) */
  (function ganchoPC() { const P3 = window.PCSim3D; if (!P3 || !P3.soltar) { setTimeout(ganchoPC, 600); return; } if (P3._inv281) return; P3._inv281 = true; const s0 = P3.soltar.bind(P3); P3.soltar = function (cancelar) { const m = this._mao; const r = s0(cancelar); if (cancelar && m && m.origem && m.origem.tipo === 'inventario' && m.origem.devolver) m.origem.devolver(); return r; }; })();
  /** largar no chão (na frente do personagem) */
  function largar(i) {
    const v = view(); const m = mapa(); if (!m || !window.MaoItens) return; const it = inv().remove(i, inv().slots[i] ? inv().slots[i].quantity : 1); if (!it) return; salvar();
    const cam = v && v._camera, alt = m.alturaPiso || 2.8, piso = cam ? Math.max(0, Math.floor((cam.y + 0.01) / alt)) : 0, x = cam ? cam.x - Math.sin(cam.yaw || 0) * 0.8 : 0, y = cam ? cam.z + Math.cos(cam.yaw || 0) * 0.8 : 0;
    for (let q = 0; q < Math.min(10, it.quantity); q++) MaoItens.criarObjeto(v || { _map: m }, Object.assign({ tipo: it.tipo, modelo: it.modelo, x: x + q * 0.05, y, piso, elevacao: 0 }, it.dados));
    toast('⬇ ' + it.name + ' deixado(a) no chão.'); renderPainel();
  }

  // ═════════════════════════════════════ interface: botão, painel e inspeção ═════════════════════════════════════
  let painel = null, filtro = 'todos', sel = -1;
  function estilo() { if (document.getElementById('inv281-css')) return; const s = document.createElement('style'); s.id = 'inv281-css'; s.textContent = `
#inv281{position:fixed;inset:6% 8%;z-index:2147482500;background:#0f172a;color:#e5e7eb;border:1px solid #334155;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;font:13px system-ui}
#inv281 header{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #334155}#inv281 header b{font-size:15px}
#inv281 .chips{display:flex;gap:4px;flex-wrap:wrap;padding:6px 12px}#inv281 .chips button{background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:999px;padding:3px 10px;font:inherit;cursor:pointer}#inv281 .chips button.on{background:#2563eb;border-color:#60a5fa}
#inv281 .corpo{flex:1;display:flex;min-height:0}#inv281 .grade{flex:1;overflow:auto;padding:10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px;align-content:start}
#inv281 .slot{height:78px;border:1px solid #334155;border-radius:8px;background:#111827;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:grab;user-select:none}
#inv281 .slot.vazio{opacity:.45;cursor:default}#inv281 .slot.sel{outline:2px solid #fde047}#inv281 .slot.alvo{outline:2px dashed #22c55e}
#inv281 .slot .ic{font-size:26px}#inv281 .slot .nm{font-size:10px;text-align:center;line-height:1.1;max-height:22px;overflow:hidden;padding:0 3px}#inv281 .slot .q{position:absolute;right:5px;bottom:3px;font-weight:700;font-size:12px;color:#fde68a}
#inv281 .lado{width:300px;border-left:1px solid #334155;padding:10px 12px;overflow:auto;display:flex;flex-direction:column;gap:6px}#inv281 .lado button{background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:6px;padding:5px 8px;font:inherit;cursor:pointer;text-align:left}
#inv281i{position:fixed;inset:5% 6%;z-index:2147482600;background:#0b1020;color:#e5e7eb;border:1px solid #334155;border-radius:12px;display:flex;font:13px system-ui;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#inv281i canvas{flex:1;min-width:0;display:block;cursor:grab;border-radius:12px 0 0 12px;background:#d9dde3}#inv281i .doc{width:360px;padding:12px 14px;overflow:auto;border-left:1px solid #334155}
#inv281b{position:absolute;left:12px;bottom:70px;z-index:40;background:rgba(15,23,42,.85);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:6px 10px;font:13px system-ui;cursor:pointer}`; document.head.appendChild(s); }
  function abrir() { estilo(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } if (!painel) { painel = document.createElement('div'); painel.id = 'inv281'; document.body.appendChild(painel); ['keydown', 'wheel', 'mousedown'].forEach((ev) => painel.addEventListener(ev, (e) => e.stopPropagation())); } renderPainel(); }
  function fechar() { if (painel) painel.remove(); painel = null; }
  function renderPainel() {
    if (!painel) return; const I = inv(), lista = I.filtrar(filtro), sx = sel >= 0 ? I.slots[sel] : null;
    const vis = filtro === 'todos' ? I.slots.map((s, i) => [i, s]) : lista;
    painel.innerHTML = '<header><b>🎒 Mochila</b><span style="opacity:.7">' + I.total() + ' itens · ' + I.slots.filter(Boolean).length + '/' + I.cap + ' espaços</span><span style="flex:1"></span><span style="font-size:11px;opacity:.65">G guarda o item mirado/da mão · I abre/fecha · arraste para reorganizar (ou para fora = usar)</span><button data-fechar style="background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:6px;padding:4px 10px">✕</button></header>'
      + '<div class="chips">' + CATS.map(([k, r]) => '<button data-cat="' + k + '"' + (k === filtro ? ' class="on"' : '') + '>' + r + ' (' + (k === 'todos' ? I.slots.filter(Boolean).length : I.filtrar(k).length) + ')</button>').join('') + '</div>'
      + '<div class="corpo"><div class="grade">' + vis.map(([i, s]) => s ? '<div class="slot' + (i === sel ? ' sel' : '') + '" draggable="true" data-i="' + i + '" title="' + esc(s.name) + '"><span class="ic">' + esc(s.icone || '📦') + '</span><span class="nm">' + esc(s.name) + '</span>' + (s.quantity > 1 ? '<span class="q">×' + s.quantity + '</span>' : '') + '</div>' : '<div class="slot vazio" data-i="' + i + '"></div>').join('') + '</div>'
      + '<div class="lado">' + (sx ? '<div style="font-size:28px">' + esc(sx.icone || '📦') + '</div><b>' + esc(sx.name) + '</b><div style="opacity:.75;font-size:12px">' + (CATS.find((c) => c[0] === sx.type) || ['', ''])[1] + ' · ' + sx.quantity + ' de no máx. ' + sx.maxStack + '</div>'
        + '<button data-a="inspecionar">🔍 Inspecionar (3D + documentação)</button><button data-a="usar">✋ Usar (vai para a mão)</button><button data-a="dividir"' + (sx.quantity < 2 ? ' disabled' : '') + '>✂ Dividir a pilha</button><button data-a="largar">⬇ Largar no chão</button>'
        + '<div style="margin-top:6px;font-size:12px;max-height:40%;overflow:auto;border-top:1px solid #334155;padding-top:6px">' + docHtml(sx) + '</div>' : '<div style="opacity:.7">Selecione um item. Para pôr itens na mochila: mire um objeto pequeno (ou segure-o na mão) e aperte <b>G</b>.</div>') + '</div></div>';
    const q = (s) => painel.querySelector(s);
    q('[data-fechar]').onclick = fechar;
    painel.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { filtro = b.dataset.cat; renderPainel(); }; });
    painel.querySelectorAll('.slot').forEach((el) => {
      const i = +el.dataset.i;
      el.onclick = () => { if (I.slots[i]) { sel = i; renderPainel(); } };
      el.ondblclick = () => { if (I.slots[i]) usar(i); };
      el.ondragstart = (e) => { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; painel._arr = i; };
      el.ondragover = (e) => { e.preventDefault(); el.classList.add('alvo'); }; el.ondragleave = () => el.classList.remove('alvo');
      el.ondrop = (e) => { e.preventDefault(); const a = +e.dataTransfer.getData('text/plain'); painel._arr = null; I.move(a, i); if (sel === a) sel = i; salvar(); renderPainel(); };
      el.ondragend = (e) => { const a = painel && painel._arr; if (a == null) return; painel._arr = null; const r = painel.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) usar(a); };   /* arrastar para FORA da janela = usar */
    });
    const ac = (a, fn) => { const b = q('[data-a="' + a + '"]'); if (b) b.onclick = fn; };
    ac('inspecionar', () => inspecionar(sx)); ac('usar', () => usar(sel)); ac('dividir', () => { I.split(sel); salvar(); renderPainel(); }); ac('largar', () => largar(sel));
  }
  /* botão 🎒 no 3D e tecla I / G */
  function atualizarBotao() { const V = view(), c = V && V._container; if (!c) return; let b = c.querySelector('#inv281b'); if (!b) { estilo(); b = document.createElement('button'); b.id = 'inv281b'; b.title = 'Mochila (inventário) — I abre · G guarda o item mirado ou o da mão'; b.addEventListener('click', (e) => { e.stopPropagation(); painel ? fechar() : abrir(); }); (c.querySelector('.view3d-wrap') || c).appendChild(b); } b.textContent = '🎒 ' + inv().total(); }
  setInterval(() => { try { const V = view(); if (V && V._container && V._container.isConnected) atualizarBotao(); } catch (e) { /* ignora */ } }, 1500);
  window.addEventListener('keydown', (e) => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return; const V = view(); const em3D = V && V._container && V._container.isConnected && V._engine;
    if (e.code === 'KeyI' && !e.ctrlKey && !e.metaKey && em3D) { if (document.getElementById('pb280')) return; e.preventDefault(); painel ? fechar() : abrir(); }
    else if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && em3D && document.pointerLockElement && !e.repeat) { if (guardar(V)) { e.preventDefault(); e.stopImmediatePropagation(); } }
    else if (e.code === 'Escape' && painel && !document.getElementById('inv281i')) { e.preventDefault(); fechar(); }
  }, true);

  // ── inspeção 3D (canvas próprio) ──
  function inspecionar(it) {
    if (!it) return; const V = view(), eng = V && V._engine; if (!eng || !eng.THREE) { toast('A inspeção 3D usa o motor do Ver em 3D — abra o 3D.', 'error'); return; }
    const T = eng.THREE, box = document.createElement('div'); box.id = 'inv281i'; box.innerHTML = '<canvas></canvas><div class="doc"><div style="display:flex;gap:6px;align-items:center;margin-bottom:8px"><b style="flex:1">🔍 Inspeção</b><button data-x style="background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:6px;padding:3px 9px">✕</button></div><div style="font-size:11px;opacity:.7;margin-bottom:8px">Arraste = girar 360° · roda = zoom · botão direito/meio = mover · duplo clique = centralizar</div>' + docHtml(it) + '</div>';
    document.body.appendChild(box); ['keydown', 'wheel', 'mousedown', 'contextmenu'].forEach((ev) => box.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); }));
    const cv = box.querySelector('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false }); r.setPixelRatio(Math.min(2, devicePixelRatio)); if (T.SRGBColorSpace) r.outputColorSpace = T.SRGBColorSpace;
    const cena = new T.Scene(); cena.background = new T.Color(0xd9dde3); const cam = new T.PerspectiveCamera(35, 1, 0.001, 50);
    cena.add(new T.HemisphereLight(0xffffff, 0x8a9099, 1.2)); const d1 = new T.DirectionalLight(0xffffff, 1.6); d1.position.set(1, 2, 1.5); cena.add(d1); const d2 = new T.DirectionalLight(0xdbeafe, 0.7); d2.position.set(-1.5, 0.8, -1); cena.add(d2);
    const chao = new T.Mesh(new T.CircleGeometry(5, 48), new T.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.9 })); chao.rotation.x = -Math.PI / 2; cena.add(chao);
    /* constrói o modelo com o motor do 3D e o leva para a mini-cena (mesma técnica do item na mão) */
    const piv = new T.Group(); cena.add(piv);
    try {
      if (/^pc_peca_/.test(it.tipo) && window.PCSim3D && it.dados && it.dados.peca) { const p = it.dados.peca, mk = (c) => new T.MeshStandardMaterial({ color: c }); const res = PCSim3D.malhaPeca(T, (cor, ex) => new T.MeshStandardMaterial(Object.assign({ color: cor }, ex || {})), p.familia, p.id, { avulsa: true }); void mk; piv.add(res.g); }
      else {
        const def = OD() && OD().REG[it.tipo], md = def && (def.modelos[it.modelo] || def.modelos[def.padrao]);
        const tmp = Object.assign({ id: '_insp281', tipo: it.tipo, x: 0, y: 0, elevacao: 0, semY0: true, angulo: 0, modelo: it.modelo, largura: md ? md.w : 0.1, profundidade: md ? md.d : 0.1, altura: md ? md.h : 0.1 }, JSON.parse(JSON.stringify(it.dados || {})));
        const antes = eng._group.children.length, ot = window.ObjectTypes && ObjectTypes.get(it.tipo); if (ot && ot.buildMesh3D) ot.buildMesh3D(eng, tmp, (window.OBJECT3D_PROFILES || {})[it.tipo] || {}, 0, false, 0);
        const novos = eng._group.children.slice(antes); novos.forEach((n) => { eng._group.remove(n); piv.add(n); });
        const dentro = (x) => { let p = x; while (p) { if (p === piv) return true; p = p.parent; } return false; };
        eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !dentro(x)); eng.pickables = (eng.pickables || []).filter((p) => p.ref !== tmp); if (eng._odMoveis) eng._odMoveis.forEach((g) => { if (dentro(g)) eng._odMoveis.delete(g); });
      }
    } catch (e) { console.warn('[281ª] inspeção', e); }
    const bb = new T.Box3().setFromObject(piv), c0 = bb.getCenter(new T.Vector3()), tam = Math.max(0.02, bb.getSize(new T.Vector3()).length());
    piv.position.sub(new T.Vector3(c0.x, bb.min.y, c0.z)); chao.position.y = 0;
    const O = { yaw: 0.7, pitch: 0.45, dist: tam * 1.7, alvo: new T.Vector3(0, (bb.max.y - bb.min.y) / 2, 0), vy: 0, vp: 0, d0: tam * 1.7 };
    let arr = null; cv.addEventListener('mousedown', (e) => { arr = { b: e.button, x: e.clientX, y: e.clientY }; cv.style.cursor = 'grabbing'; });
    addEventListener('mouseup', () => { arr = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('mousemove', (e) => { if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.x = e.clientX; arr.y = e.clientY; if (arr.b === 0) { O.vy = -dx * 0.008; O.vp = dy * 0.006; } else { const k = O.dist * 0.0018, cy = Math.cos(O.yaw), sy = Math.sin(O.yaw); O.alvo.x -= dx * cy * k; O.alvo.z += dx * sy * k; O.alvo.y += dy * k; } });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); O.dist = Math.max(tam * 0.25, Math.min(tam * 8, O.dist * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: false });
    cv.addEventListener('dblclick', () => { O.alvo.set(0, (bb.max.y - bb.min.y) / 2, 0); O.dist = O.d0; });
    let vivo = true; const quadro = () => { if (!vivo) return; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r.getPixelRatio())) r.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
      O.yaw += O.vy; O.pitch = Math.max(-0.2, Math.min(1.45, O.pitch + O.vp)); O.vy *= 0.88; O.vp *= 0.85;   /* inércia suave (amortecida) */
      cam.position.set(O.alvo.x + Math.sin(O.yaw) * Math.cos(O.pitch) * O.dist, O.alvo.y + Math.sin(O.pitch) * O.dist, O.alvo.z + Math.cos(O.yaw) * Math.cos(O.pitch) * O.dist); cam.lookAt(O.alvo); r.render(cena, cam); requestAnimationFrame(quadro); };
    quadro();
    const fecharI = () => { vivo = false; try { r.dispose(); } catch (e) { /* ignora */ } box.remove(); };
    box.querySelector('[data-x]').onclick = fecharI; box.addEventListener('keydown', (e) => { if (e.code === 'Escape') fecharI(); });
    window.addEventListener('keydown', function f(e) { if (!box.isConnected) { window.removeEventListener('keydown', f, true); return; } if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fecharI(); window.removeEventListener('keydown', f, true); } }, true);
  }

  /* dica na mão: "G guarda na mochila" */
  (function dicaMao() { const M = window.MaoItens; if (!M || !M._hud) { setTimeout(dicaMao, 800); return; } if (M._inv281) return; M._inv281 = true; const h0 = M._hud.bind(M); M._hud = function (tit, dica) { return h0(tit, tit ? (dica ? dica + ' · ' : '') + 'G guarda na mochila' : dica); }; })();

  window.InventoryManager = InventoryManager;
  window.Inventario281 = { inv, adicionar, guardar, usar, largar, abrir, fechar, itemDe, categoriaDe, DOCS, docHtml, temChave: (cod) => inv().temChave(cod), CATS };
})();
