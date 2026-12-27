/* js/objetos/fisica-363f.js — [363ª rodada, lote F] FÍSICA: JANELA DE CONTROLES DOS INSTRUMENTOS, MODO PLACA DIDÁTICA E MINIMOTORES
 *
 * Pedidos (verbatim):
 *  • "Sobre todos os instrumentosde física, coforme o exemplo 'Exemplo 357ª -- instrumentos de física ligados', refine o seu funcionamento.
 *    Não devem ter peças voando, todos devem poder se mexer em cada um de seus botões, ao interagir com cada um, deve aparecer um painel em
 *    uma janela à parte para efetura os controles (os modelos 3D devem animar os botões e telas de acordo também). [...] Dedique-se mais aos
 *    detalhes de cada instrumento, faça pesquisas sobre a história (caso ainda não tenham) semelhante ao objeto televisão de tubo."
 *  • "Sobre o objeto 'Placa didática de circuitos elétricos', deve funcionar de verdade e poder se interagir como um modo à parte, podendo
 *    colocar e tirar bornes, montar/desmontar peças, ligar na fonte de alimentação, no osciloscópio, no gerador de frequências etc."
 *  • "Sobre o objeto 'Fonte de alimentação didática', deve [...] funcionar de verdade poder controlar a tensão/corrente girar os botões,
 *    colocar/tirar os bornes. Os ponteiros (de tensão e corrente) devem ir de acordo também."
 *  • "os objetos 'dínamo', 'Wimshurst', 'Van de Graaff' e 'Pêndulo' deve se poder interagir, girar/ligar etc."
 *  • "Sobre novos objetos, mini motor dc 3v a 6v, motorzinhos de passo, motor de rotação contínua. Pesquise sobre tipos, modelos, medidas.
 *    Faça engrenagens para ligar neles, mini hélices. Devem ser funcionais e poder funcionar ao serem ligados a pilhas ou baterias."
 * O que faz:
 *  • JANELA DE CONTROLES (window.Fisica363F.abrir(obj)): E (ou 2 cliques) no corpo de qualquer instrumento de física abre uma janela à parte
 *    (arrastável) com os botões giratórios desenhados como os do aparelho (arraste para cima/baixo ou roda do mouse; 2 cliques digita o
 *    valor), teclas, chaves e seletores; cada mudança grava no objeto e refaz o modelo 3D na hora — o botão do 3D gira até a mesma posição,
 *    os ponteiros e as telas acompanham. Abas: 🎛 Controles · 🔌 Ligações (o que está ligado em cada entrada/borne) · 📜 História.
 *  • MODO PLACA DIDÁTICA: janela com a placa vista de cima — clique num encaixe para montar/trocar/desmontar a peça, clique num nó para pôr
 *    ou tirar o borne, arraste de um nó a outro para ligar um fio (clique no fio para tirar); energia externa da fonte/gerador nos nós com
 *    borne; tensões dos nós, correntes e brilho das lâmpadas/LEDs ao vivo. Cada nó vira uma SAÍDA de sinal: o osciloscópio e o multímetro
 *    podem medir "Placa › nó N".
 *  • MINIMOTORES (tipo 'minimotor-363'): FA-130 (3 V), motorredutor N20 (6 V), passo 28BYJ-48 (5 V, 64:1) e servo de rotação contínua
 *    FS90R (4,8–6 V), numa plaquinha com o suporte de pilhas (2 ou 4 AA), bateria de 9 V ou fio para a fonte; chave liga/desliga; acessório
 *    no eixo: hélice de 2 pás, pinhão + engrenagem de 30 dentes ou roda. Gira na velocidade da tensão aplicada; puxa corrente da fonte.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LF = () => window.LabFisica357, LE = () => window.LabEletro357, OD = () => window.ObjDet, TAU = Math.PI * 2;
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const objs = () => ((mapa() || {}).objects || []);
  const objPorId = (id) => objs().find((o) => o.id === id);
  const fmt = (v, u, c) => (LF() ? LF().fmtSI(v, u, c) : (+v).toFixed(2) + ' ' + u);
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };

  /* ─────────────── gravar e refazer o 3D ─────────────── */
  const pend = new Map();
  function gravar(o, patch) {
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch);
    else { Object.assign(o, patch); try { if (window.DB && mapa()) DB.saveMap(mapa()); } catch (e) { /* ignora */ } }
    Object.assign(o, patch); refazer(o.id);
  }
  function refazer(id) {   /* [363ª F] refaz o modelo 3D do objeto (os botões giram, os ponteiros e telas mudam) — no máx. a cada 120 ms */
    if (pend.has(id)) return; pend.set(id, setTimeout(() => { pend.delete(id); try { const E = window.View3D && View3D._engine, o = E && ((E.mapData && (E.mapData.objects || []).find((x) => x.id === id)) || objPorId(id)); if (E && o && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }, 120));
  }
  function grupoMovel(id, chave) { const E = window.View3D && View3D._engine; let g = null; if (!E || !E._group) return null; E._group.traverse((x) => { if (!g && x.userData && x.userData.odMovel && x.userData.odMovel.chave === chave) { let p = x; while (p && !(p.userData && p.userData.odObjId)) p = p.parent; if (p && p.userData.odObjId === id) g = x; } }); return g; }
  const aberto = (o, k, d) => { const a = o && o.abertos; return a && Object.prototype.hasOwnProperty.call(a, k) ? !!a[k] : !!d; };
  function alternar(o, chave, padrao) {
    const g = grupoMovel(o.id, chave); if (g && window.Interacao && Interacao.alternarMovel) { if (!g.userData.odMovel.obj) g.userData.odMovel.obj = o; Interacao.alternarMovel(g); return; }
    const ab = Object.assign({}, o.abertos || {}); ab[chave] = !aberto(o, chave, padrao); gravar(o, { abertos: ab });
  }

  /* ─────────────── fontes de sinal (para os seletores de entrada) ─────────────── */
  function fontesSinal() { const L = [['', '— nada ligado —']]; if (!LF()) return L; objs().forEach((x) => (LF().saidasDe(x) || []).forEach((s) => L.push([x.id + '|' + s.id, (x.nome || (OD() && OD().REG[x.tipo] ? OD().REG[x.tipo].rotulo.split(' (')[0] : x.tipo)) + ' › ' + s.rot]))); return L; }
  const ligaStr = (l) => (l && l.obj ? l.obj + '|' + (l.saida || '') : '');
  const strLiga = (s) => { if (!s) return undefined; const i = s.indexOf('|'); return { obj: s.slice(0, i), saida: s.slice(i + 1) }; };

  /* ─────────────── janela ─────────────── */
  function css() {
    if (document.getElementById('fis363css')) return; const st = document.createElement('style'); st.id = 'fis363css';
    st.textContent = '.fis363{position:fixed;z-index:9600;right:24px;top:90px;width:min(440px,94vw);max-height:80vh;display:flex;flex-direction:column;background:#151a21;color:#e5e7eb;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif}'
      + '.fis363 header{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #334155;cursor:move;user-select:none}.fis363 header b{flex:1}.fis363 .ab{display:flex;gap:4px;padding:6px 10px 0}.fis363 .ab button,.fis363 .bt{background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit}'
      + '.fis363 .ab button.on,.fis363 .bt.on{background:#2563eb;border-color:#3b82f6}.fis363 main{overflow:auto;padding:10px}.fis363 .grade{display:flex;flex-wrap:wrap;gap:12px 10px;align-items:flex-start}.fis363 .kn{display:flex;flex-direction:column;align-items:center;width:84px;gap:3px;text-align:center;font-size:11.5px}'
      + '.fis363 .kn .dial{width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#4b5563,#111827 70%);border:3px solid #9ca3af;position:relative;cursor:grab;touch-action:none}.fis363 .kn .dial{box-sizing:border-box}.fis363 .kn .dial i{position:absolute;inset:0;transform-origin:50% 50%;pointer-events:none}.fis363 .kn .dial i::before{content:"";position:absolute;left:50%;top:3px;width:3px;height:38%;margin-left:-1.5px;background:#fff;border-radius:2px}.fis363 .kn .dial.ativo{border-color:#fbbf24}'
      + '.fis363 .kn .v{font-weight:600;color:#fde68a}.fis363 .linha{display:flex;align-items:center;gap:6px;margin:6px 0;flex-wrap:wrap}.fis363 .linha>span{min-width:120px;opacity:.85}.fis363 select,.fis363 input[type=number]{background:#0b1220;color:#e5e7eb;border:1px solid #374151;border-radius:6px;padding:3px 5px;font:inherit;max-width:250px}'
      + '.fis363 .ler{background:#0b1220;border:1px solid #1f2937;border-radius:8px;padding:6px 8px;margin:8px 0;font:12px ui-monospace,monospace;color:#a7f3d0;white-space:pre-wrap}.fis363 .hist p{margin:0 0 8px;line-height:1.45}.fis363 .hist h4{margin:10px 0 4px;color:#93c5fd}.fis363 svg text{font:11px system-ui;fill:#e5e7eb;pointer-events:none}';
    document.head.appendChild(st);
  }
  let J = null;
  function fechar() { if (!J) return; J.vivo = false; clearInterval(J.t); J.el.remove(); document.removeEventListener('keydown', J.tecla, true); J = null; }
  function arrastavel(el, h) { let a = null; h.addEventListener('pointerdown', (e) => { if (e.target.closest('button,select,input')) return; const r = el.getBoundingClientRect(); a = { x: e.clientX - r.left, y: e.clientY - r.top }; h.setPointerCapture(e.pointerId); }); h.addEventListener('pointermove', (e) => { if (!a) return; el.style.left = Math.max(0, e.clientX - a.x) + 'px'; el.style.top = Math.max(0, e.clientY - a.y) + 'px'; el.style.right = 'auto'; }); h.addEventListener('pointerup', () => { a = null; }); }

  /* botão giratório: def { k, rot, min, max, log, passo, fmt, get(o), set(o, v) } */
  function knobHtml(d, o) { return '<div class="kn" data-kn="' + d.k + '"><div class="dial" title="Gire arrastando em volta do botão (ou para cima/baixo), use a roda do mouse; 2 cliques digita o valor"><i></i></div><div>' + esc(d.rot) + '</div><div class="v"></div></div>'; }
  function frDe(d, v) { return d.lista ? Math.max(0, d.lista.indexOf(v)) / (d.lista.length - 1) : d.log ? Math.log(Math.max(d.min, v) / d.min) / Math.log(d.max / d.min) : (v - d.min) / (d.max - d.min); }
  function vDe(d, fr) { fr = cl(fr, 0, 1); if (d.lista) return d.lista[Math.round(fr * (d.lista.length - 1))]; let v = d.log ? d.min * Math.pow(d.max / d.min, fr) : d.min + (d.max - d.min) * fr; if (d.passo) v = Math.round(v / d.passo) * d.passo; return +v.toPrecision(4); }
  function ligarKnob(el, d, getO) {
    const dial = el.querySelector('.dial'), ind = dial.querySelector('i'), vt = el.querySelector('.v');
    const mostra = () => { const o = getO(); const v = d.get(o), fr = cl(frDe(d, v), 0, 1); ind.style.transform = 'rotate(' + (-135 + 270 * fr) + 'deg)'; vt.textContent = d.fmt ? d.fmt(v) : String(v); };
    let ar = null; const muda = (fr) => { const o = getO(); const v = vDe(d, fr); if (v !== d.get(o)) { d.set(o, v); } mostra(); };
    /* [365ª] CORRIGIDO — "botões giratórios: o pivô no centro do botão, girar relativo ao ponto do clique, sem saltos": o ponteiro gira em
       volta do CENTRO (o elemento inteiro gira, inset 0) e o arraste soma só a VARIAÇÃO do ângulo do mouse em volta do centro desde o
       clique (270° de curso = escala inteira) — o valor parte de onde estava, nunca pula para onde se clicou; arrastar para cima/baixo
       perto do centro continua valendo (sem ângulo definido ali). */
    const angDe = (e) => { const r = dial.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return { a: Math.atan2(dx, -dy), r: Math.hypot(dx, dy) }; };
    dial.addEventListener('pointerdown', (e) => { const p = angDe(e); ar = { y: e.clientY, yU: e.clientY, a: p.a, fr: frDe(d, d.get(getO())), acc: 0 }; dial.classList.add('ativo'); dial.setPointerCapture(e.pointerId); e.preventDefault(); });
    dial.addEventListener('pointermove', (e) => { if (!ar) return; const p = angDe(e);
      if (p.r > 8) { let da = p.a - ar.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; ar.acc += da / (1.5 * Math.PI); }
      else ar.acc += (ar.yU - e.clientY) / 160;
      ar.a = p.a; ar.yU = e.clientY; ar.acc = cl(ar.acc, -ar.fr, 1 - ar.fr); muda(ar.fr + ar.acc); });
    const solta = () => { ar = null; dial.classList.remove('ativo'); };
    dial.addEventListener('pointerup', solta); dial.addEventListener('pointercancel', solta);
    dial.addEventListener('wheel', (e) => { e.preventDefault(); const n = d.lista ? 1 / (d.lista.length - 1) : 0.02; muda(frDe(d, d.get(getO())) + (e.deltaY < 0 ? n : -n)); }, { passive: false });
    dial.addEventListener('dblclick', () => { const r = prompt(d.rot + ' (' + d.min + ' a ' + d.max + '):', String(d.get(getO()))); if (r == null) return; const v = num(r, NaN); if (!Number.isFinite(v)) return; const o = getO(); d.set(o, d.lista ? d.lista.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)) : cl(v, d.min, d.max)); mostra(); });
    return mostra;
  }

  /* ─────────────── definições por tipo ─────────────── */
  const grp = (o, k, padrao) => Object.assign({}, padrao || {}, o[k] || {});
  const setGrp = (o, k, campo, v) => { const g = Object.assign({}, o[k] || {}); g[campo] = v; gravar(o, { [k]: g }); };
  const FAIXAS = [1, 10, 100, 1e3, 1e4, 1e5, 1e6];
  const faixaDe = (f) => { for (const F of FAIXAS) if (f <= F * 2) return F; return 1e6; };
  const DEF = {
    'gerador-funcoes-357': {
      titulo: '〰️ Gerador de funções Frequentix FG-401', liga: 'liga', tampa: true,
      knobs: (o) => { const c = LF().cfgFG(o), F = faixaDe(c.f); return [
        { k: 'f', rot: 'FREQUÊNCIA', min: Math.max(0.2, F / 10), max: Math.min(2e6, F * 2), log: true, fmt: (v) => fmt(v, 'Hz', 4), get: (x) => LF().cfgFG(x).f, set: (x, v) => setGrp(x, 'fg357', 'f', v) },
        { k: 'vpp', rot: 'AMPLITUDE', min: 0, max: 20, passo: 0.1, fmt: (v) => fmt(v, 'Vpp'), get: (x) => LF().cfgFG(x).vpp, set: (x, v) => setGrp(x, 'fg357', 'vpp', v) },
        { k: 'off', rot: 'OFFSET', min: -10, max: 10, passo: 0.1, fmt: (v) => fmt(v, 'V'), get: (x) => LF().cfgFG(x).off, set: (x, v) => setGrp(x, 'fg357', 'off', v) },
        { k: 'duty', rot: 'SIMETRIA', min: 0.05, max: 0.95, passo: 0.01, fmt: (v) => Math.round(v * 100) + ' %', get: (x) => LF().cfgFG(x).duty, set: (x, v) => setGrp(x, 'fg357', 'duty', v) }]; },
      teclas: (o) => { const c = LF().cfgFG(o), F = faixaDe(c.f); return [
        { rot: 'Faixa', itens: FAIXAS.map((x) => [x, fmt(x, 'Hz', 1)]), atual: F, set: (x, v) => setGrp(x, 'fg357', 'f', cl(LF().cfgFG(x).f / faixaDe(LF().cfgFG(x).f) * v, 0.2, 2e6)) },
        { rot: 'Forma', itens: (LF().FORMAS || []).map((f) => [f[0], f[1]]), atual: c.forma, set: (x, v) => setGrp(x, 'fg357', 'forma', v) }]; },
      ler: (o) => { const c = LF().cfgFG(o), on = LF().ligado(o); return on ? 'Saída: ' + c.forma + ' · ' + fmt(c.f, 'Hz', 4) + ' · ' + fmt(c.vpp, 'Vpp') + ' · offset ' + fmt(c.off, 'V') : 'DESLIGADO'; },
      entradas: [] },
    'osciloscopio-357': {
      titulo: '📈 Osciloscópio', liga: 'liga', tampa: true,
      knobs: () => [
        { k: 'v1', rot: 'CH1 VOLTS/DIV', lista: LF().VDIV, min: LF().VDIV[0], max: LF().VDIV[LF().VDIV.length - 1], fmt: (v) => fmt(v, 'V'), get: (x) => LF().cfgOS(x).v1, set: (x, v) => setGrp(x, 'os357', 'v1', v) },
        { k: 'v2', rot: 'CH2 VOLTS/DIV', lista: LF().VDIV, min: LF().VDIV[0], max: LF().VDIV[LF().VDIV.length - 1], fmt: (v) => fmt(v, 'V'), get: (x) => LF().cfgOS(x).v2, set: (x, v) => setGrp(x, 'os357', 'v2', v) },
        { k: 'td', rot: 'TEMPO/DIV', lista: LF().TDIV, min: LF().TDIV[0], max: LF().TDIV[LF().TDIV.length - 1], fmt: (v) => fmt(v, 's'), get: (x) => LF().cfgOS(x).td, set: (x, v) => setGrp(x, 'os357', 'td', v) },
        { k: 'nivel', rot: 'NÍVEL (trigger)', min: -10, max: 10, passo: 0.05, fmt: (v) => fmt(v, 'V'), get: (x) => LF().cfgOS(x).nivel, set: (x, v) => setGrp(x, 'os357', 'nivel', v) },
        { k: 'pos1', rot: 'CH1 POSIÇÃO', min: -4, max: 4, passo: 0.1, fmt: (v) => v.toFixed(1) + ' div', get: (x) => LF().cfgOS(x).pos1, set: (x, v) => setGrp(x, 'os357', 'pos1', v) },
        { k: 'pos2', rot: 'CH2 POSIÇÃO', min: -4, max: 4, passo: 0.1, fmt: (v) => v.toFixed(1) + ' div', get: (x) => LF().cfgOS(x).pos2, set: (x, v) => setGrp(x, 'os357', 'pos2', v) }],
      teclas: (o) => { const c = LF().cfgOS(o); return [
        { rot: 'Acoplamento CH1', itens: [['dc', 'CC'], ['ac', 'CA'], ['gnd', 'GND']], atual: c.acopl1, set: (x, v) => setGrp(x, 'os357', 'acopl1', v) },
        { rot: 'Acoplamento CH2', itens: [['dc', 'CC'], ['ac', 'CA'], ['gnd', 'GND']], atual: c.acopl2, set: (x, v) => setGrp(x, 'os357', 'acopl2', v) },
        { rot: 'Disparo pelo', itens: [[1, 'CH1'], [2, 'CH2']], atual: c.fonteTrig, set: (x, v) => setGrp(x, 'os357', 'fonteTrig', +v) },
        { rot: 'Modo', itens: [['', 'Y × t'], ['1', 'XY']], atual: c.xy ? '1' : '', set: (x, v) => setGrp(x, 'os357', 'xy', v === '1') }]; },
      acoes: [['⚡ AUTOSET', (o) => gravar(o, { os357: LF().autoset(o) })]],
      ler: (o) => { const s1 = LF().sinalDa(o.liga1_357), s2 = LF().sinalDa(o.liga2_357), m = (s) => { if (!s) return 'sem sinal'; const q = LF().medidas(s); return s.f ? fmt(q.f, 'Hz', 3) + ' · ' + fmt(q.vpp, 'Vpp') + ' · ' + fmt(q.vrms, 'V RMS') : fmt(q.vmed, 'V') + ' (CC)'; }; return 'CH1: ' + m(s1) + '\nCH2: ' + m(s2); },
      entradas: [['liga1_357', 'CH1 ligado em'], ['liga2_357', 'CH2 ligado em']] },
    'fonte-lab-357': {
      titulo: '🔋 Fonte de alimentação didática', liga: 'liga', tampa: true,
      knobs: () => [
        { k: 'vcc', rot: 'TENSÃO (CC)', min: 0, max: 30, passo: 0.1, fmt: (v) => fmt(v, 'V'), get: (x) => num(LF().cfgFonte(x).vcc, 12), set: (x, v) => setGrp(x, 'fonte357', 'vcc', v) },
        { k: 'ilim', rot: 'CORRENTE (limite)', min: 0.05, max: 3, passo: 0.05, fmt: (v) => fmt(v, 'A'), get: (x) => num(LF().cfgFonte(x).ilim, 1), set: (x, v) => setGrp(x, 'fonte357', 'ilim', v) },
        { k: 'vca', rot: 'CA (degraus)', lista: [2, 4, 6, 8, 10, 12], min: 2, max: 12, fmt: (v) => v + ' V~', get: (x) => num(LF().cfgFonte(x).vca, 6), set: (x, v) => setGrp(x, 'fonte357', 'vca', v) }],
      ler: (o) => { const e = LF().estadoFonte(o); return e.on ? 'CC: ' + fmt(e.v, 'V') + ' · ' + fmt(e.i, 'A') + (e.cc ? '  ⚠ LIMITANDO CORRENTE (LED CC aceso)' : '') + '\nCA: ' + fmt(e.vca, 'V') + ' RMS, 60 Hz' : 'DESLIGADA'; },
      entradas: [] },
    'multimetro-357': { titulo: '🔢 Multímetro digital', knobs: () => [], teclas: (o) => [{ rot: 'Função (chave rotativa)', itens: [['vdc', 'V ⎓'], ['vac', 'V ~'], ['hz', 'Hz']], atual: o.mm357 || 'vdc', set: (x, v) => gravar(x, { mm357: v }) }], ler: (o) => { const L = LF().leituraMultimetro(o); return 'Visor: ' + L.txt + ' ' + L.un; }, entradas: [['liga1_357', 'Pontas ligadas em']] },
    'medidor-demo-357': { titulo: '🎯 Medidor de demonstração', knobs: () => [], teclas: (o) => [{ rot: 'Escala', itens: LF().ESCALAS.map((e) => [e[0], e[1]]), atual: o.esc357 || 'v10', set: (x, v) => gravar(x, { esc357: v }) }, { rot: 'Medir', itens: [['dc', 'CC'], ['ac', 'CA (RMS)']], atual: o.acdc357 || 'dc', set: (x, v) => gravar(x, { acdc357: v }) }], ler: (o) => { const L = LF().leituraMedidor(o); return 'Ponteiro: ' + (L && L.v != null ? fmt(L.v, 'V') : '—'); }, entradas: [['liga1_357', 'Ligado em']] },
    'cabo-lab-357': { titulo: '🔌 Cabo de laboratório', knobs: () => [{ k: 'comp', rot: 'COMPRIMENTO', min: 0.25, max: 3, passo: 0.05, fmt: (v) => fmt(v, 'm'), get: (x) => num(x.comp357, 1), set: (x, v) => gravar(x, { comp357: v }) }], cabo: true, ler: (o) => (o.a357 && o.b357 ? 'Ligado: ' + o.a357.obj + ' › ' + o.a357.borne + '  ⇄  ' + o.b357.obj + ' › ' + o.b357.borne : 'Solto na mesa (escolha os bornes abaixo)') },
    'dinamo-357': { titulo: '⚙️ Dínamo à manivela', liga: 'manivela', ligaRot: ['▶ Girar a manivela', '■ Parar'], knobs: () => [{ k: 'rps', rot: 'VOLTAS/s', min: 0, max: 4, passo: 0.05, fmt: (v) => v.toFixed(2).replace('.', ','), get: (x) => num(grp(x, 'din357', { rps: 1 }).rps, 1), set: (x, v) => setGrp(x, 'din357', 'rps', v) }], teclas: (o) => [{ rot: 'Saída', itens: [['cc', 'CC (comutador)'], ['ca', 'CA (anéis)']], atual: grp(o, 'din357', { tipo: 'cc' }).tipo, set: (x, v) => setGrp(x, 'din357', 'tipo', v) }], ler: (o) => (aberto(o, 'manivela') ? 'Girando — ' + fmt(window.LabMecanica357 && LabMecanica357.tensaoDinamo ? LabMecanica357.tensaoDinamo(o) : 0, 'V') : 'Parado') },
    'wimshurst-357': { titulo: '⚡ Máquina de Wimshurst', liga: 'manivela', ligaRot: ['▶ Girar a manivela', '■ Parar'], knobs: () => [{ k: 'rps', rot: 'VOLTAS/s', min: 0.2, max: 4, passo: 0.05, fmt: (v) => v.toFixed(2).replace('.', ','), get: (x) => num(grp(x, 'wim357', { rps: 2 }).rps, 2), set: (x, v) => setGrp(x, 'wim357', 'rps', v) }, { k: 'gap', rot: 'DISTÂNCIA DAS ESFERAS', min: 5, max: 60, passo: 1, fmt: (v) => v + ' mm', get: (x) => num(grp(x, 'wim357', { gap: 20 }).gap, 20), set: (x, v) => setGrp(x, 'wim357', 'gap', v) }], teclas: (o) => [{ rot: 'Garrafas de Leyden', itens: [['1', 'ligadas'], ['', 'desligadas']], atual: grp(o, 'wim357', { garrafas: true }).garrafas ? '1' : '', set: (x, v) => setGrp(x, 'wim357', 'garrafas', v === '1') }], ler: (o) => (aberto(o, 'manivela') ? 'Girando — faíscas a cada ' + (num(grp(o, 'wim357', { gap: 20 }).gap, 20) * 3).toFixed(0) + ' kV aprox. (≈ 3 kV/mm no ar seco)' : 'Parado') },
    'van-de-graaff-357': { titulo: '⚡ Gerador de Van de Graaff', liga: 'liga', ligaPadrao: false, ligaRot: ['▶ Ligar o motor da correia', '■ Desligar'], knobs: () => [{ k: 'dist', rot: 'ESFERA DE DESCARGA', min: 1, max: 30, passo: 0.5, fmt: (v) => v + ' cm', get: (x) => num(grp(x, 'vdg357', { dist: 6 }).dist, 6), set: (x, v) => setGrp(x, 'vdg357', 'dist', v) }], ler: (o) => (aberto(o, 'liga') ? 'Correia girando — a esfera acumula carga até a faísca' : 'Desligado') },
    'pendulo-357': { titulo: '🕰️ Pêndulo simples', liga: 'solta', ligaRot: ['▶ Soltar o pêndulo', '■ Segurar'], knobs: () => [{ k: 'L', rot: 'COMPRIMENTO', min: 0.1, max: 1, passo: 0.01, fmt: (v) => fmt(v, 'm'), get: (x) => num(grp(x, 'pend357', { L: 0.5 }).L, 0.5), set: (x, v) => setGrp(x, 'pend357', 'L', v) }, { k: 'amp', rot: 'ÂNGULO INICIAL', min: 2, max: 45, passo: 1, fmt: (v) => v + '°', get: (x) => num(grp(x, 'pend357', { amp: 15 }).amp, 15), set: (x, v) => setGrp(x, 'pend357', 'amp', v) }], ler: (o) => { const L = num(grp(o, 'pend357', { L: 0.5 }).L, 0.5); return 'Período T = 2π√(L/g) = ' + (TAU * Math.sqrt(L / 9.81)).toFixed(3).replace('.', ',') + ' s'; } },
    'placa-lampadas-357': { titulo: '💡 Placa de lâmpadas', knobs: () => [], ler: () => 'As lâmpadas acendem com a tensão da saída escolhida abaixo.', entradas: [['liga1_357', 'Bornes ligados em']] },
    'placa-circuitos-357': { titulo: '🔌 Placa didática de circuitos', knobs: () => [], acoes: [['🧩 Abrir o modo placa (montar o circuito)', (o) => abrirPlaca(o)]], ler: (o) => resumoPlaca(o) },
    'minimotor-363': { titulo: '🔧 Minimotor', liga: 'liga', ligaPadrao: false, ligaRot: ['▶ Ligar a chave', '■ Desligar'], knobs: (o) => (MM[o.modelo || 'fa130'] || MM.fa130).servo ? [{ k: 'pulso', rot: 'PULSO (µs)', min: 900, max: 2100, passo: 10, fmt: (v) => v + ' µs', get: (x) => num(x.pulso363, 1500), set: (x, v) => gravar(x, { pulso363: v }) }] : (MM[o.modelo || 'fa130'] || MM.fa130).passo ? [{ k: 'pps', rot: 'PASSOS/s', min: 50, max: 900, passo: 10, fmt: (v) => v + ' /s', get: (x) => num(x.pps363, 500), set: (x, v) => gravar(x, { pps363: v }) }] : [],
      teclas: (o) => [{ rot: 'Alimentação', itens: [['pilhas2', '2 × AA (3 V)'], ['pilhas4', '4 × AA (6 V)'], ['bat9', 'Bateria 9 V'], ['fonte', 'Fonte (fios)']], atual: o.alim363 || 'pilhas2', set: (x, v) => gravar(x, { alim363: v }) }, { rot: 'No eixo', itens: [['helice', 'Hélice'], ['engrenagem', 'Engrenagens'], ['roda', 'Roda'], ['nada', 'Nada']], atual: o.acess363 || 'helice', set: (x, v) => gravar(x, { acess363: v }) }, { rot: 'Sentido', itens: [[1, '↻'], [-1, '↺ (inverter os fios)']], atual: o.sent363 === -1 ? -1 : 1, set: (x, v) => gravar(x, { sent363: +v }) }],
      ler: (o) => { const e = estadoMM(o); return (e.on ? 'Ligado' : 'Desligado') + ' · ' + fmt(e.v, 'V') + ' · ' + Math.round(Math.abs(e.rpm)) + ' rpm no eixo · ' + fmt(e.i, 'A') + (e.aviso ? '\n⚠ ' + e.aviso : ''); }, entradas: [['liga363', 'Fios ligados em (com "Fonte")']] },
  };
  /* histórias (pesquisa 226 — assets/pesquisas/226-*.md) */
  const HIST = {
    'osciloscopio-357': '<h4>Do papel ao tubo</h4><p>Antes do osciloscópio, as formas de onda eram desenhadas ponto a ponto ou gravadas por galvanômetros de espelho: em 1893 André Blondel chamou de <b>oscilógrafo</b> o seu registrador, e William Duddell fez outro pouco depois.</p><p>Em <b>1897</b> Karl Ferdinand Braun criou o tubo de raios catódicos com uma tela fluorescente — o "tubo de Braun". Em 1899 Jonathan Zenneck acrescentou placas para formar o feixe e um campo magnético para varrê-lo. A palavra "osciloscópio" apareceu em 1907.</p><h4>Varredura disparada</h4><p>Em 1931 Zworykin descreveu o tubo selado de alto vácuo com cátodo aquecido e a General Radio fez um osciloscópio usável fora do laboratório. Nos anos 1930 a Cossor fez o de duplo feixe (muito usado em radar na 2ª Guerra). Em 1946 Howard Vollum e Jack Murdock lançaram o <b>Tektronix 511</b>, com varredura disparada (trigger): a imagem fica parada mesmo com sinais irregulares — o botão NÍVEL desta janela.</p><h4>Digital</h4><p>Em 1963 a Tektronix lançou o tubo de armazenamento biestável (guardava um único pulso). Os osciloscópios digitais (amostram com um conversor A/D e desenham num LCD) se tornaram comuns nos anos 1980 e hoje são quase todos os novos.</p>',
    'gerador-funcoes-357': '<h4>O oscilador da garagem</h4><p>O primeiro produto da Hewlett-Packard, feito em <b>1938/1939</b> na garagem de David Packard em Palo Alto, foi o oscilador de áudio <b>HP 200A</b>: um oscilador em ponte de Wien (tema do mestrado de Bill Hewlett) que usava uma <b>lâmpada incandescente</b> como resistor variável com a temperatura — um controle automático de ganho barato que mantinha a amplitude estável e a distorção baixa. Cobria 35 Hz a 35 kHz em 3 faixas (as teclas de faixa deste gerador fazem o mesmo papel). A Disney comprou 8 do modelo 200B para produzir <i>Fantasia</i>.</p><h4>Geradores de funções</h4><p>Depois vieram os geradores que fazem também onda quadrada, triangular e rampa a partir de um integrador e um comparador (a triangular é a "mãe" das outras; um conformador de diodos arredonda a triangular em seno) e, hoje, os de síntese digital direta (DDS).</p>',
    'multimetro-357': '<h4>Do galvanômetro ao AVO</h4><p>O antepassado do multímetro é o <b>galvanômetro</b> (1820), um detector de corrente de ponteiro móvel — útil no laboratório, mas grande e delicado. Por volta de <b>1920–1923</b> Donald Macadie, engenheiro dos Correios britânicos, criou o <b>AVOmeter</b> (Ampères, Volts, Ohms) num só aparelho portátil; nos anos 1930 ele ganhou mais faixas e a medida em CA.</p><h4>Digital</h4><p>Tentativas de voltímetro digital nos anos 1950 esbarraram na tecnologia; nos anos 1970 os semicondutores baratearam e, em <b>1977</b>, o Fluke 8020A (com um conversor A/D CMOS próprio) foi o primeiro multímetro digital portátil de sucesso — mais de 250 mil vendidos até 1984. Depois vieram o True-RMS (1982) e as categorias de segurança CAT III/IV (1996).</p>',
    'medidor-demo-357': '<h4>Galvanômetro de bobina móvel</h4><p>O galvanômetro nasceu em 1820, logo depois de Ørsted mostrar que a corrente desvia uma bússola. O de <b>bobina móvel</b> (d\'Arsonval, década de 1880) põe uma bobina leve entre os polos de um ímã: o torque é proporcional à corrente, uma mola espiral equilibra e o ponteiro mostra o valor numa escala LINEAR. É o coração de todo medidor analógico — com um resistor em série vira voltímetro; com um em paralelo (shunt), amperímetro. Os medidores gigantes de demonstração mostram isso para a sala inteira.</p>',
    'fonte-lab-357': '<h4>Da tomada à tensão ajustável</h4><p>Uma fonte de bancada linear faz 4 coisas: o <b>transformador</b> baixa os 127/220 V da tomada e isola o circuito; a <b>ponte de diodos</b> retifica; os <b>capacitores eletrolíticos</b> filtram; e o <b>regulador</b> (transistor de potência num dissipador aletado) mantém a tensão escolhida no botão TENSÃO e corta no limite do botão CORRENTE — quando a carga pede mais, a fonte passa a "corrente constante" e o LED CC acende. As fontes de laboratório com regulação a transistor se espalharam nos anos 1960; as chaveadas (mais leves) vieram depois. Abra a tampa (E) para ver cada peça.</p>',
    'dinamo-357': '<h4>Anel de Gramme</h4><p>Em 1871 Zénobe Gramme apresentou o dínamo com induzido em ANEL, que dava corrente contínua quase sem ondulação — o primeiro gerador prático para a indústria. Os dínamos de manivela para demonstração em escolas copiam esse desenho: a roda grande multiplica a rotação por uma correia, o comutador transforma a CA da bobina em CC, e a lâmpada só acende se alguém fizer força (Lenz).</p>',
    'wimshurst-357': '<h4>James Wimshurst</h4><p>O engenheiro inglês James Wimshurst (1832–1903) começou a mexer em máquinas eletrostáticas no início dos anos 1880 e firmou o desenho em <b>1883</b>: dois discos isolantes com plaquinhas de metal na borda giram em sentidos opostos com uma manivela; uma pequena carga numa plaquinha, passando pela escova do outro disco, induz cargas opostas que se multiplicam; pentes coletores separam + e − para duas garrafas de Leyden, até a faísca saltar entre as esferas. Uma máquina de mesa chega a 50–60 kV. Foi usada em laboratórios, salões vitorianos ("beijo elétrico"), para excitar tubos de Crookes e gerar raios X no começo do século XX; hoje está nas escolas e museus.</p>',
    'van-de-graaff-357': '<h4>Robert J. Van de Graaff</h4><p>Em <b>1929</b>, em Princeton, Van de Graaff fez o primeiro modelo com uma fita de seda: 80 000 V. Em 1931 passou de 1 milhão de volts; em 1933, no MIT, uma máquina gigante (esferas de alumínio a 13 m do chão) chegou a 7 milhões de volts. A patente saiu em 1935; em 1937 Harvard usou um para gerar raios X contra tumores. Os de demonstração chegam a 100–500 kV. A correia leva cargas para dentro da esfera, que as espalha por fora (a carga fica na superfície de um condutor).</p>',
    'pendulo-357': '<h4>Galileu e Huygens</h4><p>Conta-se que Galileu notou, observando um lustre da catedral de Pisa, que o tempo de uma oscilação quase não muda com a amplitude (isocronismo, para ângulos pequenos). Christiaan Huygens usou isso no primeiro relógio de pêndulo (1656) e mostrou que T = 2π√(L/g). Por isso o período só depende do comprimento e da gravidade — teste mudando o comprimento nesta janela.</p>',
    'minimotor-363': '<h4>Minimotores</h4><p>O motor de ímã permanente com escovas (como o FA-130 dos brinquedos e kits: 12 300 rpm e 150 mA sem carga a 3 V; 2,1 A travado) tem velocidade quase proporcional à tensão. O motorredutor N20 junta um motor de 12 mm a uma caixa de engrenagens metálica. O motor de passo 28BYJ-48 (5 V, 4 fases unipolar, redução 64:1, Ø 28 mm) anda passo a passo comandado por um driver ULN2003. O servo de rotação contínua FS90R (4,8–6 V, 110–130 rpm) gira sem parar: o pulso de 1,5 ms para, abaixo disso gira para um lado e acima para o outro.</p>',
  };
  HIST['placa-lampadas-357'] = HIST['dinamo-357'];

  /* ─────────────── abrir a janela ─────────────── */
  function abrir(o0, aba) {
    if (!o0 || !DEF[o0.tipo] || !LF()) return false; css(); fechar();
    const id = o0.id, getO = () => objPorId(id) || o0, d = DEF[o0.tipo];
    const el = document.createElement('div'); el.className = 'fis363';
    el.innerHTML = '<header><b>' + esc(d.titulo) + ' — ' + esc(o0.nome || o0.id) + '</b><button class="bt" data-a="fechar" title="Fechar (Esc)">✕</button></header><div class="ab"><button data-aba="ctl">🎛 Controles</button><button data-aba="lig">🔌 Ligações</button>' + (HIST[o0.tipo] ? '<button data-aba="hist">📜 História</button>' : '') + '</div><main></main>';
    document.body.appendChild(el); arrastavel(el, el.querySelector('header'));
    const main = el.querySelector('main');
    J = { el, vivo: true, id, tecla: (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } } };
    document.addEventListener('keydown', J.tecla, true);
    el.querySelector('[data-a="fechar"]').addEventListener('click', fechar);
    let mostras = [], lerEl = null;
    const desenhar = (k) => {
      el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); const o = getO(); mostras = []; lerEl = null;
      if (k === 'hist') { main.innerHTML = '<div class="hist">' + HIST[o.tipo] + '</div>'; return; }
      if (k === 'lig') {
        let h = ''; (d.entradas || []).forEach(([campo, rot]) => { h += '<div class="linha"><span>' + esc(rot) + '</span><select data-ent="' + campo + '">' + fontesSinal().map(([v, r]) => '<option value="' + esc(v) + '"' + (v === ligaStr(o[campo]) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></div>'; });
        const bs = LF().bornesDe(o); if (bs.length) h += '<div class="linha"><span>Bornes deste aparelho</span>' + bs.map((b) => esc(b.rot)).join(' · ') + '</div>';
        const cabos = objs().filter((x) => x.tipo === 'cabo-lab-357' && ((x.a357 && x.a357.obj === o.id) || (x.b357 && x.b357.obj === o.id))); h += '<div class="linha"><span>Cabos nos bornes</span>' + (cabos.length ? cabos.map((x) => esc(x.nome || x.id)).join(', ') : 'nenhum') + '</div>';
        if (d.cabo) { const opB = (k2, l) => { const L = [['', '— solto na mesa —']]; objs().forEach((x) => LF().bornesDe(x).forEach((b) => L.push([x.id + '|' + b.id, (x.nome || x.tipo) + ' › ' + b.rot]))); return '<select data-cb="' + k2 + '">' + L.map(([v, r]) => '<option value="' + esc(v) + '"' + (v === (l ? l.obj + '|' + l.borne : '') ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>'; };
          h += '<div class="linha"><span>Ponta A (pino no borne)</span>' + opB('a', o.a357) + '</div><div class="linha"><span>Ponta B (pino no borne)</span>' + opB('b', o.b357) + '</div><div style="opacity:.7;font-size:12px">Escolher um borne encaixa o pino nele (o cabo sai alinhado com o borne); "solto" tira o pino.</div>'; }
        if (!h) h = '<div style="opacity:.7">Este aparelho não tem entradas.</div>';
        main.innerHTML = h;
        main.querySelectorAll('[data-ent]').forEach((s) => s.addEventListener('change', () => { gravar(getO(), { [s.dataset.ent]: strLiga(s.value) }); }));
        main.querySelectorAll('[data-cb]').forEach((s) => s.addEventListener('change', () => { const l = strLiga(s.value); gravar(getO(), { [s.dataset.cb + '357']: l ? { obj: l.obj, borne: l.saida } : undefined }); }));
        return;
      }
      let h = '<div class="grade">'; const ks = d.knobs ? d.knobs(o) : []; ks.forEach((kd) => { h += knobHtml(kd, o); }); h += '</div>';
      const ts = d.teclas ? d.teclas(o) : []; ts.forEach((t, i) => { h += '<div class="linha"><span>' + esc(t.rot) + '</span>' + t.itens.map(([v, r]) => '<button class="bt' + (String(v) === String(t.atual) ? ' on' : '') + '" data-tc="' + i + '" data-v="' + esc(v) + '">' + esc(r) + '</button>').join('') + '</div>'; });
      h += '<div class="linha">';
      if (d.liga) { const lp = d.ligaPadrao != null ? d.ligaPadrao : d.liga === 'liga', on = aberto(o, d.liga, lp); h += '<button class="bt' + (on ? ' on' : '') + '" data-a="liga">' + (d.ligaRot ? d.ligaRot[on ? 1 : 0] : on ? '⏻ Desligar' : '⏻ Ligar') + '</button>'; }
      if (d.tampa) { const ab = aberto(o, 'tampa363', false); h += '<button class="bt' + (ab ? ' on' : '') + '" data-a="tampa">🔧 ' + (ab ? 'Fechar a tampa' : 'Abrir a tampa (ver por dentro)') + '</button>'; }
      (d.acoes || []).forEach(([r], i) => { h += '<button class="bt" data-ac="' + i + '">' + esc(r) + '</button>'; });
      if (window.LabEstudos357 && LabEstudos357[o.tipo]) h += '<button class="bt" data-a="estudo">🔬 Modo estudo</button>';
      h += '</div><div class="ler"></div><div style="opacity:.65;font-size:11.5px">Os botões giratórios: arraste para cima/baixo, roda do mouse, ou 2 cliques para digitar. O aparelho no 3D acompanha.</div>';
      main.innerHTML = h; lerEl = main.querySelector('.ler');
      main.querySelectorAll('[data-kn]').forEach((kel) => { const kd = ks.find((x) => x.k === kel.dataset.kn); if (kd) { const m = ligarKnob(kel, kd, getO); mostras.push(m); m(); } });
      main.querySelectorAll('[data-tc]').forEach((b) => b.addEventListener('click', () => { const t = ts[+b.dataset.tc]; t.set(getO(), b.dataset.v); setTimeout(() => desenhar('ctl'), 30); }));
      const bl = main.querySelector('[data-a="liga"]'); if (bl) bl.addEventListener('click', () => { alternar(getO(), d.liga, d.ligaPadrao != null ? d.ligaPadrao : d.liga === 'liga'); refazer(id); setTimeout(() => desenhar('ctl'), 120); });
      const bt = main.querySelector('[data-a="tampa"]'); if (bt) bt.addEventListener('click', () => { alternar(getO(), 'tampa363', false); setTimeout(() => desenhar('ctl'), 120); });
      main.querySelectorAll('[data-ac]').forEach((b) => b.addEventListener('click', () => { d.acoes[+b.dataset.ac][1](getO()); setTimeout(() => J && J.vivo && desenhar('ctl'), 60); }));
      const be = main.querySelector('[data-a="estudo"]'); if (be) be.addEventListener('click', () => LabEstudos357[getO().tipo](getO()));
    };
    el.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => desenhar(b.dataset.aba)));
    desenhar(aba || 'ctl');
    J.t = setInterval(() => { if (!J || !J.vivo) return; if (!objPorId(id)) { fechar(); return; } try { if (lerEl && d.ler) lerEl.textContent = d.ler(getO()); } catch (e) { /* ignora */ } }, 300);
    return true;
  }

  /* ─────────────── MODO PLACA DIDÁTICA ─────────────── */
  function resumoPlaca(o) { if (!LE()) return ''; try { const r = LE().resolver(o); return 'Nós: ' + [2, 3, 4, 5, 6].map((n) => n + ' = ' + fmt(r.v[n] || 0, 'V')).join(' · ') + ' (nó 1 = 0 V)'; } catch (e) { return ''; } }
  const PECAS_P = [['vazio', '— desmontar —'], ['lampada', '💡 Lâmpada 6 V'], ['resistor', '▭ Resistor'], ['capacitor', '🔋 Capacitor'], ['chave', '⏻ Chave'], ['led', '🔴 LED'], ['pilhas', '🔋 Pilhas'], ['amperimetro', '🅰 Amperímetro'], ['ponte', '— Ponte']];
  function abrirPlaca(o0) {
    if (!LE()) return; css(); fechar(); const id = o0.id, getO = () => objPorId(id) || o0;
    const el = document.createElement('div'); el.className = 'fis363'; el.style.width = 'min(640px,96vw)';
    el.innerHTML = '<header><b>🧩 Modo placa didática — ' + esc(o0.nome || o0.id) + '</b><button class="bt" data-a="fechar" title="Fechar (Esc)">✕</button></header><main><div style="font-size:12px;opacity:.8;margin-bottom:6px">Clique num ENCAIXE (retângulo) para montar, trocar ou desmontar a peça · clique num NÓ para pôr/tirar o borne · arraste de um nó a outro para ligar um fio · clique num fio para tirar.</div><svg viewBox="-170 -150 340 300" style="width:100%;background:#0f3d2a;border-radius:10px;touch-action:none"></svg><div class="ext"></div><div class="ler"></div></main>';
    document.body.appendChild(el); arrastavel(el, el.querySelector('header'));
    J = { el, vivo: true, id, tecla: (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } } }; document.addEventListener('keydown', J.tecla, true);
    el.querySelector('[data-a="fechar"]').addEventListener('click', fechar);
    const svg = el.querySelector('svg'), NS = 'http://www.w3.org/2000/svg';
    const cfg = () => JSON.parse(JSON.stringify(LE().cfgPlaca(getO())));
    const grava = (c) => { gravar(getO(), { circ357: c }); setTimeout(desenha, 60); };
    const POS = { 3: [-110, -80], 2: [110, -80], 1: [110, 85], 6: [0, 85], 4: [-110, 5], 5: [-110, 90] }, posNo = (n) => POS[n] || [0, 0];   /* esquema: os nós nos cantos e cada encaixe entre os 2 nós dele */
    let arr = null;
    const nEl = (t, at, pai) => { const e = document.createElementNS(NS, t); Object.keys(at).forEach((k) => e.setAttribute(k, at[k])); (pai || svg).appendChild(e); return e; };
    function desenha() {
      const c = cfg(); let r = null; try { r = LE().resolver(getO()); } catch (e) { /* ignora */ } svg.innerHTML = '';
      (c.fios || []).forEach((f, i) => { const a = posNo(+f.a), b = posNo(+f.b); const l = nEl('path', { d: 'M' + a[0] + ' ' + a[1] + ' Q ' + ((a[0] + b[0]) / 2) + ' ' + ((a[1] + b[1]) / 2 - 30) + ' ' + b[0] + ' ' + b[1], stroke: f.cor || '#d32f2f', 'stroke-width': 4, fill: 'none', style: 'cursor:pointer' }); l.addEventListener('click', () => { const c2 = cfg(); c2.fios.splice(i, 1); grava(c2); }); });
      LE().ENCAIXES.forEach((en) => { const A = LE().BLOCOS.find((b) => b.id === en.a), B = LE().BLOCOS.find((b) => b.id === en.b), pa = posNo(A.no), pb = posNo(B.no), s = (c.slots || {})[en.id] || { tipo: 'vazio' }, x = (pa[0] + pb[0]) / 2, z = (pa[1] + pb[1]) / 2, hor = Math.abs(pa[0] - pb[0]) > Math.abs(pa[1] - pb[1]), w = hor ? 92 : 30, h = hor ? 30 : 46, re = r && r.el[en.id];
        nEl('line', { x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], stroke: '#c9a54a', 'stroke-width': 3 });   /* trilha de cobre entre os 2 blocos */
        const br = re && re.brilho ? cl(re.brilho, 0, 1) : 0, cor = s.tipo === 'vazio' ? 'rgba(255,255,255,.08)' : s.tipo === 'lampada' || s.tipo === 'led' ? 'rgba(255,' + Math.round(180 + 60 * br) + ',' + Math.round(60 * (1 - br)) + ',' + (0.25 + 0.7 * br) + ')' : '#1f2937';
        const g = nEl('g', { style: 'cursor:pointer' }); nEl('rect', { x: x - w / 2, y: z - h / 2, width: w, height: h, rx: 5, fill: cor, stroke: '#e5e7eb', 'stroke-dasharray': s.tipo === 'vazio' ? '4 3' : '' }, g);
        const t = nEl('text', { x, y: z + 4, 'text-anchor': 'middle' }, g); t.textContent = (PECAS_P.find((p) => p[0] === s.tipo) || ['', '?'])[1].split(' ')[0] + (re && s.tipo !== 'vazio' ? ' ' + fmt(Math.abs(re.i), 'A', 2) : '');
        g.addEventListener('click', (ev) => menuPeca(ev, en.id, s)); });
      for (let n = 1; n <= 6; n++) { const [x, z] = posNo(n), tem = (c.bornes || [1, 2, 3, 4, 5, 6]).includes(n), v = r ? r.v[n] || 0 : 0;
        const g = nEl('g', { style: 'cursor:pointer' }); nEl('circle', { cx: x, cy: z, r: 13, fill: tem ? '#b91c1c' : '#334155', stroke: '#fde68a', 'stroke-width': 2 }, g); const t = nEl('text', { x, y: z + 4, 'text-anchor': 'middle' }, g); t.textContent = n; const t2 = nEl('text', { x, y: z + 27, 'text-anchor': 'middle' }, g); t2.textContent = fmt(v, 'V');
        g.addEventListener('pointerdown', (e) => { arr = { n, x0: e.clientX, y0: e.clientY }; svg.setPointerCapture(e.pointerId); }); }
      /* energia externa */
      const ex = c.externa || {}, opts = fontesSinal(); el.querySelector('.ext').innerHTML = '<div class="linha"><span>⚡ Energia externa</span><select data-x="liga">' + opts.map(([v, r2]) => '<option value="' + esc(v) + '"' + (v === ligaStr(ex.liga) ? ' selected' : '') + '>' + esc(r2) + '</option>').join('') + '</select></div><div class="linha"><span>+ no nó</span><select data-x="mais">' + [1, 2, 3, 4, 5, 6].map((n) => '<option' + ((ex.mais || 3) === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><span style="min-width:0">− no nó</span><select data-x="menos">' + [1, 2, 3, 4, 5, 6].map((n) => '<option' + ((ex.menos || 1) === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div><div style="font-size:12px;opacity:.75">O osciloscópio, o multímetro e o medidor podem medir qualquer nó: na janela deles, aba 🔌 Ligações, escolha "Placa › nó N".</div>';
      el.querySelectorAll('[data-x]').forEach((s) => s.addEventListener('change', () => { const c2 = cfg(); const k = s.dataset.x; if (k === 'liga') c2.externa = s.value ? Object.assign({ mais: 3, menos: 1 }, c2.externa || {}, { liga: strLiga(s.value) }) : null; else { c2.externa = Object.assign({ mais: 3, menos: 1 }, c2.externa || {}); c2.externa[k] = +s.value; } if (c2.externa) { c2.bornes = Array.from(new Set((c2.bornes || [1, 2, 3, 4, 5, 6]).concat([c2.externa.mais, c2.externa.menos]))); } grava(c2); }));
    }
    svg.addEventListener('pointerup', (e) => { if (!arr) return; const a = arr; arr = null; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); let alvo = 0; for (let n = 1; n <= 6; n++) { const [x, z] = posNo(n); if (Math.hypot(p.x - x, p.y - z) < 16) alvo = n; }
      const c = cfg(); if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 5 || alvo === a.n) { const b = new Set(c.bornes || [1, 2, 3, 4, 5, 6]); if (b.has(a.n)) b.delete(a.n); else b.add(a.n); c.bornes = Array.from(b).sort(); grava(c); return; }
      if (alvo) { c.fios = (c.fios || []).concat([{ a: a.n, b: alvo, cor: ['#d32f2f', '#111111', '#1d4ed8', '#15803d'][(c.fios || []).length % 4] }]); grava(c); } });
    function menuPeca(ev, sid, s) {
      const m = document.createElement('div'); m.className = 'fis363'; m.style.cssText = 'width:240px;left:' + Math.min(innerWidth - 250, ev.clientX) + 'px;top:' + Math.min(innerHeight - 280, ev.clientY) + 'px;right:auto;z-index:9700;padding:8px';
      m.innerHTML = PECAS_P.map(([t, r]) => '<button class="bt' + (s.tipo === t ? ' on' : '') + '" data-p="' + t + '" style="display:block;width:100%;margin:2px 0;text-align:left">' + esc(r) + '</button>').join('') + (s.tipo === 'resistor' ? '<div class="linha"><span style="min-width:0">Ω</span><input type="number" data-r value="' + num(s.r, 100) + '" min="1"></div>' : '') + (s.tipo === 'pilhas' ? '<div class="linha"><span style="min-width:0">V</span><input type="number" data-vv value="' + num(s.v, 6) + '" min="1.5" step="1.5"></div>' : '') + (s.tipo === 'chave' ? '<button class="bt" data-ch style="width:100%">' + (s.fechada === false ? 'Fechar a chave' : 'Abrir a chave') + '</button>' : '');
      document.body.appendChild(m); const sai = (e2) => { if (!m.contains(e2.target)) { m.remove(); document.removeEventListener('pointerdown', sai, true); } }; setTimeout(() => document.addEventListener('pointerdown', sai, true), 0);
      const muda = (f) => { const c = cfg(); c.slots = c.slots || {}; f(c); grava(c); m.remove(); };
      m.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => muda((c) => { if (b.dataset.p === 'vazio') delete c.slots[sid]; else c.slots[sid] = Object.assign({ tipo: b.dataset.p }, b.dataset.p === 'pilhas' ? { v: 6 } : b.dataset.p === 'resistor' ? { r: 100 } : b.dataset.p === 'lampada' ? { v: 6 } : b.dataset.p === 'chave' ? { fechada: true } : {}); })));
      const ri = m.querySelector('[data-r]'); if (ri) ri.addEventListener('change', () => muda((c) => { c.slots[sid].r = Math.max(1, num(ri.value, 100)); }));
      const vi = m.querySelector('[data-vv]'); if (vi) vi.addEventListener('change', () => muda((c) => { c.slots[sid].v = cl(num(vi.value, 6), 1.5, 24); }));
      const ch = m.querySelector('[data-ch]'); if (ch) ch.addEventListener('click', () => muda((c) => { c.slots[sid].fechada = c.slots[sid].fechada === false; }));
    }
    desenha();
    J.t = setInterval(() => { if (!J || !J.vivo) return; const l = el.querySelector('.ler'); if (l) l.textContent = resumoPlaca(getO()); }, 500);
  }

  /* ─────────────── MINIMOTORES ─────────────── */
  const MM = {
    fa130: { rot: 'Motor DC FA-130 (1,5–3 V) — 12 300 rpm e 150 mA sem carga a 3 V; carcaça 20 × 15 × 25 mm, eixo Ø 2 mm', vn: 3, rpm: 12300, i0: 0.15, istall: 2.1, vmax: 4.5, corpo: [0.02, 0.015, 0.025], eixo: 0.001 },
    n20: { rot: 'Motorredutor N20 (3–6 V) — 100 rpm a 6 V, redução 1:298; 12 × 10 × 34 mm, eixo Ø 3 mm em "D"', vn: 6, rpm: 100, i0: 0.04, istall: 0.36, vmax: 7.5, corpo: [0.012, 0.01, 0.034], eixo: 0.0015, red: true },
    byj48: { rot: 'Motor de passo 28BYJ-48 (5 V) — 4 fases, redução 64:1, 2 048 passos/volta; Ø 28 × 20 mm, eixo Ø 5 mm', vn: 5, rpm: 15, i0: 0.24, vmax: 6, corpo: [0.028, 0.028, 0.02], eixo: 0.0025, passo: true },
    fs90r: { rot: 'Servo de rotação contínua FS90R (4,8–6 V) — 110 rpm a 4,8 V, 130 rpm a 6 V; 23,2 × 12,5 × 22 mm, 9 g', vn: 6, rpm: 130, i0: 0.15, vmax: 6.5, corpo: [0.0232, 0.0125, 0.022], eixo: 0.0024, servo: true },
  };
  const ALIM = { pilhas2: 3, pilhas4: 6, bat9: 9 };
  function tensaoMM(o) { const a = o.alim363 || 'pilhas2'; if (a === 'fonte') { const s = LF() && LF().sinalDa(o.liga363); return s ? Math.max(0, s.f ? 0 : (s.dc || 0)) : 0; } return ALIM[a] || 3; }
  function estadoMM(o) {
    const m = MM[o.modelo || 'fa130'] || MM.fa130, on = aberto(o, 'liga', false), v = on ? tensaoMM(o) : 0, sent = o.sent363 === -1 ? -1 : 1; let rpm = 0, i = 0, aviso = '';
    if (v > m.vmax) aviso = fmt(v, 'V') + ' passa do máximo (' + fmt(m.vmax, 'V') + '): o motor esquenta e a escova gasta — use menos tensão.';
    if (m.servo) { const p = num(o.pulso363, 1500), k = cl((p - 1500) / 600, -1, 1); rpm = v >= 4 ? k * m.rpm * Math.min(1, v / m.vn) : 0; i = v >= 4 ? m.i0 * (0.2 + Math.abs(k)) : 0; if (v > 0 && v < 4) aviso = 'O servo precisa de pelo menos 4,8 V.'; }
    else if (m.passo) { rpm = v >= 4 ? num(o.pps363, 500) / 2048 * 60 : 0; i = v >= 4 ? m.i0 : 0; if (v > 0 && v < 4) aviso = 'Com menos de 5 V o motor de passo perde passos (não gira).'; }
    else { rpm = m.rpm * v / m.vn; i = v > 0 ? m.i0 * (0.7 + 0.3 * v / m.vn) : 0; }
    return { on, v, rpm: rpm * sent, i, aviso };
  }
  function minimotor(P, c) {
    const { K, T, W, D, obj } = c, o = obj || {}, m = MM[o.modelo || 'fa130'] || MM.fa130, mad = K.madeira(0xc9a36a), alim = o.alim363 || 'pilhas2', ac = o.acess363 || 'helice';
    const eb = 0.006; P.caixa(W, eb, D, 0, eb / 2, 0, mad, { r: 0.002 });   /* plaquinha de MDF 6 mm */
    /* [365ª] CORRIGIDO — "as hélices e a roda atravessam as plaquinhas": o eixo ficava a 1,6 cm da plaquinha e a hélice (raio 2,6 cm) e a roda
       (1,6 cm) entravam no MDF. Agora o motor fica num suporte alto o bastante para o acessório girar livre (3 mm de folga). */
    const rAc = ac === 'helice' ? 0.027 : ac === 'roda' ? 0.0165 : 0.004, [cw, ch, cl2] = m.corpo, ye = Math.max(eb + Math.max(cw, ch) / 2 + 0.002, eb + rAc + 0.003), xm = W * 0.1, cinza = K.metal(0xb8bdc2, 0.3);
    /* motor deitado (eixo para +x) com a abraçadeira presa na plaquinha */
    if (m.passo) { P.cilDeitado(cw / 2, cl2, 'x', xm, ye, 0, cinza, { seg: 24 }); P.caixa(0.008, 0.007, 0.042, xm + cl2 / 2 - 0.004, ye, 0, cinza); P.caixa(0.016, 0.012, 0.017, xm - 0.004, ye + cw / 2 + 0.004, 0, K.plastico(0x2563eb, 0.5)); }
    else if (m.servo) { P.caixa(cl2, ch, cw, xm, ye, 0, K.plastico(0x111111, 0.5)); P.caixa(0.004, ch * 0.5, 0.032, xm + cl2 / 2 - 0.006, ye, 0, K.plastico(0x111111, 0.5)); }
    else if (m.red) { P.caixa(cl2 * 0.5, ch, cw, xm - cl2 * 0.25, ye, 0, cinza); P.caixa(cl2 * 0.5, ch, cw, xm + cl2 * 0.25, ye, 0, K.metal(0xd4b34a, 0.35)); }   /* [378ª] a caixa de redução terminava antes do eixo: havia um vão entre as duas */
    else { P.caixa(cl2, ch, cw, xm, ye, 0, cinza, { r: 0.003 }); P.cilDeitado(0.004, 0.003, 'x', xm + cl2 / 2 + 0.0015, ye, 0, K.plastico(0xf5f5f0, 0.5)); P.caixa(0.002, 0.003, 0.012, xm - cl2 / 2 - 0.001, ye, 0, K.plastico(0x3a3a3a, 0.5)); }
    P.caixa(0.008, ye - eb + 0.002, Math.max(cw, ch) + 0.006, xm, (ye + eb) / 2, 0, K.plastico(0x374151, 0.5));   /* abraçadeira/suporte */
    const xe = xm + cl2 / 2, Le = 0.012, sh = P.sub(xe, ye, 0, {}, (Q) => {
      Q.cilDeitado(m.eixo, Le, 'x', Le / 2, 0, 0, K.metal(0xd6d9dc, 0.25), { seg: 10 });
      if (ac === 'helice') { Q.cilDeitado(0.004, 0.006, 'x', Le - 0.002, 0, 0, K.plastico(0xdc2626, 0.5), { seg: 12 }); [0, Math.PI].forEach((a) => Q.caixa(0.0015, 0.024, 0.008, Le, Math.cos(a) * 0.014, Math.sin(a) * 0.014, K.plastico(0xdc2626, 0.5), { rx: a, ry: 0.35 })); }
      else if (ac === 'roda') { Q.cilDeitado(0.016, 0.008, 'x', Le - 0.003, 0, 0, K.borracha(0x1a1a1a), { seg: 24 }); Q.cilDeitado(0.011, 0.0085, 'x', Le - 0.003, 0, 0, K.plastico(0xf2c200, 0.5), { seg: 20 }); }
      else if (ac === 'engrenagem') Q.add(engr(T, 10, 0.0005, 0.004), K.plastico(0xf5f5f0, 0.5), Le - 0.003, 0, 0, { rx: 0.5 * TAU / 10 });
    }); sh.userData.giro363 = { rel: 1 };
    if (ac === 'engrenagem') {   /* engrenagem de 30 dentes (módulo 0,5) num eixinho com mancal preso na plaquinha: relação 3:1 */
      const a = 0.0005 * (10 + 30) / 2, yg = ye + a; P.caixa(0.004, yg - eb, 0.008, xe + 0.0125, (yg + eb) / 2, -0.006, K.plastico(0x374151, 0.5));
      const g2 = P.sub(xe + 0.009, yg, 0, {}, (Q) => { Q.add(engr(T, 30, 0.0005, 0.004), K.plastico(0x2563eb, 0.5), 0, 0, 0, { rx: -Math.PI / 2 - 0.41 * TAU / 30 }); Q.cilDeitado(0.0015, 0.014, 'x', 0.002, 0, 0, K.metal(0xd6d9dc, 0.25), { seg: 8 }); }); g2.userData.giro363 = { rel: -1 / 3 }; }
    /* alimentação: suporte de pilhas / bateria / bornes de fio — e a chave */
    const xa = -W * 0.28;
    if (alim === 'pilhas2' || alim === 'pilhas4') { const n = alim === 'pilhas2' ? 2 : 4, wp = 0.0152, wh = n * wp + 0.004;   /* suporte de pilhas AA (Ø 14,5 × 50,5 mm) lado a lado, alternando o sentido */
      P.caixa(wh, 0.004, 0.058, xa, eb + 0.002, 0, K.plastico(0x111111, 0.5)); [-1, 1].forEach((sd) => P.caixa(wh, 0.01, 0.002, xa, eb + 0.009, sd * 0.028, K.plastico(0x111111, 0.5)));
      for (let i = 0; i < n; i++) { const xi = xa - wh / 2 + 0.002 + wp / 2 + i * wp; P.cilDeitado(0.00725, 0.0505, 'z', xi, eb + 0.004 + 0.00725, 0, K.plastico(i % 2 ? 0xc62828 : 0x1f2937, 0.4), { seg: 14 }); P.cilDeitado(0.0025, 0.0015, 'z', xi, eb + 0.004 + 0.00725, (i % 2 ? -1 : 1) * 0.026, K.metal(0xc9ced3, 0.3), { seg: 8 }); } }
    else if (alim === 'bat9') { P.caixa(0.026, 0.017, 0.048, xa, eb + 0.0085, 0, K.plastico(0x1f2937, 0.5)); P.caixa(0.026, 0.0172, 0.012, xa, eb + 0.0086, -0.018, K.plastico(0xf2c200, 0.5)); P.cil(0.003, 0.003, 0.004, xa - 0.006, eb + 0.019, 0.02, K.metal(0xc9ced3, 0.3)); }
    else { [0xc62828, 0x111111].forEach((cor, i) => { P.cil(0.0045, 0.0045, 0.012, xa + (i - 0.5) * 0.016, eb + 0.006, 0, K.plastico(cor, 0.4), { seg: 12 }); }); }
    P.caixa(0.012, 0.006, 0.008, -W * 0.05, eb + 0.003, D * 0.3, K.plastico(0x111111, 0.5));
    P.sub(-W * 0.05, eb + 0.0065, D * 0.3, { movel: { chave: 'liga', tipo: 'gaveta', curso: [0.004, 0, 0], rotulos: ['ligar a chave', 'desligar a chave'] } }, (Q) => Q.caixa(0.004, 0.004, 0.004, -0.002, 0.002, 0, K.plastico(0xdc2626, 0.5)));
    /* fios: alimentação → chave → motor (presos na plaquinha) */
    const yf = eb + 0.0012; P.tubo([[xa + 0.01, yf + 0.006, 0.02], [xa + 0.01, yf, D * 0.3], [-W * 0.05 - 0.006, yf, D * 0.3]], 0.0009, K.plastico(0xc62828, 0.4), { cabo: 1, curvo: true });
    P.tubo([[-W * 0.05 + 0.006, yf, D * 0.3], [xm - cl2 / 2 - 0.006, yf, D * 0.25], [xm - cl2 / 2 - 0.002, ye, 0.003]], 0.0009, K.plastico(0xc62828, 0.4), { cabo: 1, curvo: true });
    P.tubo([[xa + 0.01, yf + 0.006, -0.02], [xa + 0.02, yf, -D * 0.3], [xm - cl2 / 2 - 0.002, ye, -0.003]], 0.0009, K.plastico(0x111111, 0.4), { cabo: 1, curvo: true });
  }
  function engr(T, z, m, larg) { if (window.Objetos361F && Objetos361F.engrenagem) return Objetos361F.engrenagem(T, z, m, larg);
    const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, p = TAU / z, s = new T.Shape(); for (let i = 0; i < z; i++) { const a = i * p; [[rf, a], [ra, a + 0.32 * p], [ra, a + 0.5 * p], [rf, a + 0.82 * p]].forEach(([rr, aa], j) => { const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); }); }
    s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: larg, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -larg / 2); g.rotateY(Math.PI / 2); return g; }

  /* giro dos minimotores (um quadro: só os que estão ligados; a lista é refeita a cada 0,5 s) */
  const GI = { t: 0, lista: [], ang: {} };
  function quadro(dt, view) {
    const E = view && view._engine; if (!E || !E._group) return; GI.t += dt;
    if (GI.t > 0.5) { GI.t = 0; GI.lista = []; const m = mapa(); const vivos = new Map((m ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'minimotor-363') : (m.objects || [])) : []).filter((o) => o.tipo === 'minimotor-363').map((o) => [o.id, o])); if (vivos.size) E._group.children.forEach((r) => { const o = r.userData && vivos.get(r.userData.odObjId); if (!o) return; const gs = []; r.traverse((x) => { if (x.userData && x.userData.giro363) gs.push(x); }); if (gs.length) GI.lista.push({ o, gs }); }); }
    GI.lista.forEach(({ o, gs }) => { const e = estadoMM(o); if (!e.rpm) return; let w = e.rpm / 60 * TAU * dt; const lim = 0.35 * Math.PI; if (Math.abs(w) > lim) w = Math.sign(w) * lim;   /* câmera lenta automática acima de ~0,17 volta por quadro (sem efeito roda de carroça) */
      gs.forEach((g) => { g.rotation.x -= w * g.userData.giro363.rel; }); });
  }

  /* ─────────────── registro ─────────────── */
  function registrar() {
    const R = window.CatalogoCasa; if (!LF() || !OD() || !OD().REG || !R || !R.reg || !OD().REG['fonte-lab-357'] || !window.Interacao || !Interacao.registrar) return false;
    if (OD().REG['minimotor-363']) return true;
    const modelos = {}; Object.keys(MM).forEach((k) => { modelos[k] = { rotulo: MM[k].rot, w: 0.16, d: 0.09, h: 0.05, build: minimotor, cor: 0xc9a36a }; });
    R.reg('minimotor-363', { rotulo: 'Minimotor (DC 3–6 V, motorredutor, passo, rotação contínua) com pilhas, chave e hélice/engrenagens/roda', icone: '🔧', mao: true, padrao: 'fa130', modelos, cat: 'fisica', semProto353: true,
      painelExtra: () => '<div class="map-panel-section"><button type="button" class="btn secondary sm" data-f363="1" style="width:100%">🎛 Abrir os controles</button></div>', wireExtra: (panel, obj) => { const b = panel.querySelector('[data-f363]'); if (b) b.addEventListener('click', () => abrir(obj)); } });
    /* bornes da placa (furo de cima do bloco de cada nó) — os cabos de laboratório encaixam o pino de cima para baixo */
    LF().BORNES['placa-circuitos-357'] = (o) => { if (!LE()) return []; const c = LE().cfgPlaca(o), tem = c.bornes || [1, 2, 3, 4, 5, 6], H = num(o.altura, 0.018), vistos = new Set(), out = [];
      LE().BLOCOS.forEach((B) => { if (vistos.has(B.no) || !tem.includes(B.no)) return; vistos.add(B.no); const ax = B.eixo === 'x' ? [1, 0] : [0, 1], sg = B.ch > 0 ? -1 : 1; out.push({ id: 'n' + B.no, rot: 'nó ' + B.no, local: [B.x + ax[0] * 0.022 * sg, H + 0.0195, B.z + ax[1] * 0.022 * sg], cima: true }); }); return out; };
    /* a placa vira fonte de sinal: cada nó (em relação ao nó 1) */
    LF().SAIDAS['placa-circuitos-357'] = (o) => { if (!LE()) return []; let r; try { r = LE().resolver(o); } catch (e) { return []; } const c = LE().cfgPlaca(o), s = c.externa && c.externa.liga && !GUARD.on ? LF().sinalDa(c.externa.liga) : null;
      const vext = s && s.f ? (s.A || 0) * Math.SQRT1_2 : 0; return [2, 3, 4, 5, 6].map((n) => { const v = r.v[n] || 0; return { id: 'no' + n, rot: 'Placa › nó ' + n, sinal: s && s.f && vext ? Object.assign({}, s, { A: (s.A || 0) * v / vext, off: (s.off || 0) * v / vext }) : { dc: v } }; }); };
    /* corrente puxada da fonte (ponteiro do amperímetro) — com trava contra recursão (a placa lê a tensão da fonte, que lê a corrente da placa) */
    const GUARD = { on: false };
    LF().CARGAS['placa-circuitos-357'] = (x, fonte) => { const c = LE() && LE().cfgPlaca(x), l = c && c.externa && c.externa.liga; if (!l || l.obj !== fonte.id || l.saida !== 'cc' || GUARD.on) return 0; GUARD.on = true; try { const r = LE().resolver(x); return Math.abs((r.el.ext && r.el.ext.i) || 0); } catch (e) { return 0; } finally { GUARD.on = false; } };
    LF().CARGAS['minimotor-363'] = (x, fonte) => { if ((x.alim363 || 'pilhas2') !== 'fonte' || !x.liga363 || x.liga363.obj !== fonte.id || x.liga363.saida !== 'cc' || GUARD.on) return 0; GUARD.on = true; try { return estadoMM(x).i; } finally { GUARD.on = false; } };
    /* [363ª F] E (ou 2 cliques) no CORPO do instrumento abre a janela de controles; nas peças móveis (interruptor, tampa, manivela) continua
       valendo a ação delas */
    Interacao.registrar({ id: 'fisica363-janela', prioridade: 17, alvo(m) { const o = m && m.obj; if (!o || !DEF[o.tipo] || m.movel) return null; return { rotulo: o.tipo === 'placa-circuitos-357' ? 'abrir o modo placa' : 'abrir os controles (' + DEF[o.tipo].titulo.replace(/^\S+\s/, '') + ')', executar: () => (o.tipo === 'placa-circuitos-357' ? abrirPlaca(o) : abrir(o)) }; } });
    const ET = window.EnvironmentTimeSystem; if (ET && ET.porQuadro) ET.porQuadro.push((dt, view) => { try { quadro(dt, view || window.View3D); } catch (e) { /* ignora */ } });
    else { const iv = setInterval(() => { const E2 = window.EnvironmentTimeSystem; if (E2 && E2.porQuadro) { clearInterval(iv); E2.porQuadro.push((dt, view) => { try { quadro(dt, view || window.View3D); } catch (e) { /* ignora */ } }); } }, 500); }
    return true;
  }
  (function tentar(n) { if (!registrar() && n < 80) setTimeout(() => tentar(n + 1), 400); })(0);
  window.Fisica363F = { abrir, abrirPlaca, fechar, DEF, HIST, MM, estadoMM, tensaoMM };
})();
