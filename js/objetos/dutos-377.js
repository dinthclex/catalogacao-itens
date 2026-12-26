/* js/objetos/dutos-377.js — [377ª rodada, lote 7] CONSTRUTOR DA REDE DE DUTOS DO AR CENTRAL (window.Dutos377)
 *
 * Pedido (verbatim): "Sobre os objetos 'Ar central' e os dutos de ar, certifique-se de que é possível ir ligando várias partes para se construir uma
 * sistematica em um andar inteior com várias salas e entre vários andares de um prédio, por exemplo. Há uma sistemática para isso, use-a. Se
 * encontrar alguma dificuldade implemente recursos novos. Informe-me como acessar a sistemática de constução do sistema de ar central (esse modo)."
 *
 * COMO ENTRAR NO MODO
 *   Ver em 3D: olhe para o "Sistema de ar central" (ou para qualquer duto dele) e aperte E → "🌬️ construir a rede de dutos".
 *   Painel de propriedades do objeto (2D ou 3D): "🌬️ Construir no 3D", "🗺️ Construir no mapa 2D" ou "🏢 Projeto automático".
 *   "Duto de ar (HVAC)" avulso: o painel dele tem "🌬️ Continuar com o construtor de dutos" (vira uma rede e as pontas abrem).
 * O QUE DÁ PARA FAZER
 *   ➡️ Levar até: aponte (3D) ou clique (2D) e o duto vai até lá com os retos e as curvas calculados; ⬆️⬇️ sobe ou desce um andar.
 *   💨 Difusor aqui: aponte para o meio da sala; o ramal sai sozinho do trecho mais perto e termina num difusor.
 *   🧩 Peça por peça: a sistemática da 362ª, agora com 16 peças, lado, comprimento e seção, com a peça em fantasma antes de encaixar.
 *   ✏️ Editar: aponte para uma peça pronta, mude medidas, tire só ela ou tudo o que vem depois.
 *   🏢 Projeto automático: lê as salas (paredes fechadas) dos andares escolhidos e monta tronco, prumada, ramais e difusores com as seções calculadas.
 *   Desfazer/refazer, várias pontas abertas (Tab troca), etapa de montagem e fluxo de ar continuam valendo para a rede inteira.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const N = () => window.Dutos377N, O362 = () => window.Objetos362I, V3 = () => window.View3D, MV = () => window.MapView;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), f1 = (v, n) => String((+v).toFixed(n == null ? 1 : n)).replace('.', ','), cm = (v) => Math.round(v * 100);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'info', duration: d || 2800 }); } catch (e) { /* ignora */ } };
  const lerN = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };

  /* ═════════════ mapa, objeto, coordenadas ═════════════ */
  const mapa = () => (V3() && V3()._running && V3()._map) || (MV() && MV()._map) || (V3() && V3()._map) || null;
  const objDe = (id) => { const m = mapa(); return m && (m.objects || []).find((o) => o.id === id); };
  const altAndar = (m) => +(m && m.alturaPiso) || 2.8;
  const quadroObj = (o, m) => { const r = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0); return { c: Math.cos(r), s: Math.sin(r), x: +o.x || 0, z: +o.y || 0, y: (o.piso || 0) * altAndar(m || mapa()) + (+o.elevacao || 0) }; };
  const paraLocal = (q, p) => { const dx = p[0] - q.x, dz = p[2] - q.z; return [dx * q.c - dz * q.s, p[1] - q.y, dx * q.s + dz * q.c]; };
  const paraMundo = (q, p) => [q.x + p[0] * q.c + p[2] * q.s, q.y + p[1], q.z - p[0] * q.s + p[2] * q.c];
  /** Paredes do mapa nas coordenadas do objeto (para as molduras onde o duto atravessa). */
  function paredesLocais(o, m) {
    if (!m || !m.walls) return []; const q = quadroObj(o, m), H = altAndar(m);
    return m.walls.filter((w) => w && w.visibility !== false && !w.diagonal).map((w) => { const y0 = (w.piso || 0) * H + (+w.elevacaoBase || 0), a = paraLocal(q, [+w.x1, y0, +w.y1]), b = paraLocal(q, [+w.x2, y0, +w.y2]); return { x1: a[0], z1: a[2], x2: b[0], z2: b[2], y0: a[1], y1: a[1] + (+w.height || 2.6), esp: +w.espessura || 0.15 }; });
  }
  /** Tudo o que se precisa saber da obra de um objeto. */
  function obraDe(o) {
    const L = O362(), m = mapa(), S = L.accSis(o), s = L.accSt(o), G = L.accGeo(o, S, s, m), raizes = L.accRaizes(S, s, G), ob = new (N().Obra)(raizes, s.rede), perc = ob.perc();
    if (raizes[1] && !perc.itens.some((it) => it.f.raiz === 1) && !o._ret377) perc.pontas = perc.pontas.filter((p) => p.f.raiz !== 1);
    return { o, S, s, G, raizes, ob, perc, q: quadroObj(o, m), Q: N().vazoes(perc, vazSaida(s)) };
  }
  const vazSaida = (s) => cl(+s.vaz || 600, 60, 5000);
  const resumo = (r) => { const q = r.Q.ins || 0; return r.perc.itens.length + ' peça' + (r.perc.itens.length === 1 ? '' : 's') + ' · ' + r.perc.pontas.length + ' ponta' + (r.perc.pontas.length === 1 ? '' : 's') + ' aberta' + (r.perc.pontas.length === 1 ? '' : 's') + (q ? ' · ' + r.Q.nIns + ' saída' + (r.Q.nIns === 1 ? '' : 's') + ', ' + q.toLocaleString('pt-BR') + ' m³/h (≈ ' + f1(q / 680) + ' TR)' : ''); };

  /* ═════════════ gravação com desfazer ═════════════ */
  const HIST = new Map();   /* id → { ant: [json], dep: [json] } */
  const hist = (id) => { if (!HIST.has(id)) HIST.set(id, { ant: [], dep: [] }); return HIST.get(id); };
  function guardar(o, patch) {   /* patch entra em obj.acc362 */
    const h = hist(o.id); h.ant.push(JSON.stringify(o.acc362 || {})); if (h.ant.length > 60) h.ant.shift(); h.dep.length = 0; aplicar(o, Object.assign({}, o.acc362 || {}, patch));
  }
  function aplicar(o, acc) { O362().gravar(o.id, { acc362: acc }, true); redesenhar(); if (UI.id === o.id) { corrigirPonta(); atualizar(); } }
  const redesenhar = () => { const M = MV(); if (M) M._redrawDirty = true; };
  function gravarObra(o, ob, mais) { ob.ordenar(); guardar(o, Object.assign({ rede: ob.pecas, pecas: undefined, etapa: null }, mais || {})); }
  function desfazer(o) { const h = hist(o.id); if (!h.ant.length) { toast('Nada para desfazer nesta rede.'); return false; } h.dep.push(JSON.stringify(o.acc362 || {})); aplicar(o, JSON.parse(h.ant.pop())); return true; }
  function refazer(o) { const h = hist(o.id); if (!h.dep.length) return false; h.ant.push(JSON.stringify(o.acc362 || {})); aplicar(o, JSON.parse(h.dep.pop())); return true; }

  /* ═════════════ salas e andares ═════════════ */
  const areaDe = (pol) => { let A = 0; pol.forEach((p, i) => { const q = pol[(i + 1) % pol.length]; A += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(A) / 2; };
  /** Salas de cada andar: contornos fechados das paredes (portas e janelas são vãos dentro da parede). */
  function salas(m) {
    const NU = window.EletricaNucleo, out = []; if (!m || !NU || !NU.detectarComodos) return out; const walls = (m.walls || []).filter((w) => w && w.visibility !== false), nomes = (m.eletrica && m.eletrica.comodos) || [];
    [...new Set(walls.map((w) => w.piso || 0))].sort((a, b) => a - b).forEach((piso) => { let L = []; try { L = NU.detectarComodos(walls, { piso }); } catch (e) { L = []; } L.forEach((pol, i) => { const A = areaDe(pol); if (A < 1.5) return; const c = pol.reduce((s, p) => [s[0] + p[0] / pol.length, s[1] + p[1] / pol.length], [0, 0]); const nm = nomes.find((k) => (k.piso || 0) === piso && k.pontos && k.pontos.length > 2 && Math.hypot(k.pontos.reduce((s, p) => s + p[0], 0) / k.pontos.length - c[0], k.pontos.reduce((s, p) => s + p[1], 0) / k.pontos.length - c[1]) < 0.6); out.push({ id: piso + ':' + i, piso, pol, A, c, nome: (nm && (nm.rotulo || nm.nome)) || 'Sala ' + (i + 1) }); }); });
    return out;
  }
  const nomeAndar = (k) => (k === 0 ? 'Térreo' : k > 0 ? k + 'º andar' : k === -1 ? 'Subsolo' : 'Subsolo ' + (-k));
  /** Projeto automático: op = { salas: Set de ids, area (m² por difusor), vazao, retorno } */
  function projetar(o, op) {
    const m = mapa(), r = obraDe(o), H = r.G.H, q = r.q, nd = N(), lista = (op.lista || salas(m)).filter((s) => !op.salas || op.salas.has(s.id)), por = new Map(), por2 = new Map(); let areaT = 0;
    lista.forEach((s) => { const pol = s.pol.map((p) => { const l = paraLocal(q, [p[0], 0, p[1]]); return [l[0], l[2]]; }), g = nd.pontosDaSala(pol, op.area || 15); areaT += g.A; const dy = nd.r3((s.piso - (o.piso || 0)) * H); if (!por.has(dy)) { por.set(dy, []); por2.set(dy, []); } por.get(dy).push(...g.pts); if (g.pts.length) { const k = g.pts[g.pts.length - 1]; por2.get(dy).push([k[0] + (g.pts.length > 1 ? 0 : 0.9), k[1] + 1.1]); } });
    const andares = [...por.keys()].sort((a, b) => a - b).map((dy) => ({ dy, pts: por.get(dy) })), n = andares.reduce((s, a) => s + a.pts.length, 0); if (!n) return { ok: false, motivo: 'Nenhuma sala escolhida. A sala precisa ter as paredes fechadas em volta (portas e janelas podem existir).' };
    const vaz = op.vazao || vazSaida(r.s), h = Math.min(r.s.secao[1], 0.4), p = nd.projeto(null, andares, { raizes: r.raizes, vazao: vaz, h, raiz: 0, lona: r.S !== O362().SIS.antigo }); let pecas = p.pecas;
    /* retorno: pelo entreforro (grelhas soltas no forro de cada sala, o mais usado) ou por dutos numa segunda camada, embaixo do insuflamento */
    let ret, resta = 0, yRet = null; const y0 = r.raizes[0].p[1], h2 = Math.min(h, 0.25);
    if (op.retorno === 'forro' && r.G.forro != null) { ret = []; por2.forEach((L, dy) => L.forEach((k) => ret.push([nd.r3(k[0]), nd.r3(y0 + dy), nd.r3(k[1])]))); }
    if (op.retorno === 'duto' && r.raizes[1] && H >= 3.2) {
      const queda = h / 2 + h2 / 2 + 0.12, R = 0.3, Ld = nd.r3((queda - 2 * R * (1 - Math.SQRT1_2)) / Math.SQRT1_2), ob = new nd.Obra(r.raizes, pecas), nP = [...por2.values()].reduce((s, a) => s + a.length, 0), q1 = Math.round(vaz * n / Math.max(1, nP)), [w0, hh] = nd.secao(nP * q1, h2);
      const u = ob.seguir({ pai: null, b: 1 }, [{ p: 'reducao', w: w0, h: hh }, { p: 'curva45', lado: 'B' }, { p: 'reto', L: Math.max(0.1, Ld) }, { p: 'curva45', lado: 'S' }]); const pts = [...por2.keys()].map((dy) => ({ dy, pts: por2.get(dy) }));
      pecas = nd.projeto(null, pts, { raizes: r.raizes, pecas: ob.pecas, ponta: u, vazao: q1, h: h2, raiz: 1, lona: false }).pecas; const dv = nd.desviar(r.raizes, pecas); pecas = dv.pecas; resta = dv.resta; yRet = nd.r3(y0 - queda);
    }
    return { ok: true, pecas, ret, resta, forro: yRet == null ? undefined : nd.r3(yRet - h2 / 2 - 0.08), n, vaz, areaT, andares: andares.length, total: n * vaz };
  }

  /* ═════════════ operações ═════════════ */
  const pontaDe = (r, k) => (k && r.perc.pontas.find((p) => (p.pai || null) === (k.pai || null) && (p.b || 0) === (k.b || 0))) || r.perc.pontas[r.perc.pontas.length - 1] || null;
  const UI = { id: null, modo: null, el: null, ferr: 'levar', ponta: null, peca: 'reto', lado: 'E', L: 2.4, w: 0.4, h: 0.25, chegar: 'aberta', sel: null, andar: 0, fecha: false };
  function corrigirPonta() { const o = objDe(UI.id); if (!o) return; const r = obraDe(o), p = pontaDe(r, UI.ponta); UI.ponta = p ? { pai: p.pai, b: p.b } : null; if (UI.sel && !r.perc.por.has(UI.sel)) UI.sel = null; }
  function pecaAtual() { const P = N().PECAS[UI.peca], c = { p: UI.peca }; if (P.lado) c.lado = UI.peca === 'derivDupla' || UI.peca === 'te' ? (UI.lado === 'S' || UI.lado === 'B' ? 'SB' : 'ED') : UI.lado; if (UI.peca === 'reto') c.L = UI.L; if (['deriv', 'derivDupla', 'te', 'reducao'].includes(UI.peca)) { c.w = UI.w; c.h = UI.h; } return c; }
  function encaixar(o, c) {
    const r = obraDe(o), p = pontaDe(r, UI.id === o.id ? UI.ponta : null); if (!p) { toast('Não há ponta aberta: tire uma tampa ou um difusor de ponta, ou abra um ramal com "💨 Difusor aqui".', 'warn', 4200); return false; }
    const n = r.ob.por(c, p.pai, p.b); if (UI.id === o.id) { const it = r.ob.perc().por.get(n.i); UI.ponta = it && it.S.bocas.length ? { pai: n.i, b: 0 } : null; } gravarObra(o, r.ob); return true;
  }
  /** Leva a ponta ativa até o ponto (coordenadas do mundo). */
  function levar(o, pm, op) {
    op = op || {}; const r = obraDe(o), p = pontaDe(r, UI.id === o.id ? UI.ponta : null); if (!p) { toast('Não há ponta aberta para continuar.', 'warn'); return false; }
    const Q = paraLocal(r.q, pm); if (!op.altura) Q[1] = p.f.p[1]; const rt = rotaDa(p.f, Q); if (!rt) { toast('Não cabe: a curva precisa de ' + f1(N().raioDe(p.f, 'E') * 2) + ' m de lado. Aponte um pouco mais longe ou use uma curva de 45°.', 'warn', 4200); return false; }
    const ult = r.ob.seguir(p, rt.pecas); if (UI.chegar !== 'aberta' && !op.aberta) { r.ob.por({ p: UI.chegar }, ult.pai, ult.b); UI.ponta = null; } else UI.ponta = ult; gravarObra(o, r.ob); return true;
  }
  function rotaDa(f, Q) { const vert = Math.abs(f.t[1]) > 0.7; if (vert) { /* saindo de uma prumada: anda na horizontal nesta altura */ const nd = N(), s = nd.lado(f), d = nd.sub(Q, f.p), b = nd.dot(d, s), c = nd.dot(d, f.n), a = Math.max(nd.raioDe(f, 'E'), nd.raioDe(f, 'S')); const Q2 = nd.soma(nd.soma(nd.soma(f.p, f.t, a), s, Math.abs(b) < 0.4 ? 0 : b), f.n, Math.abs(c) < 0.4 ? 0 : c); return nd.rotaAte(f, Q2, { tol: 0.3 }); } return N().rotaAte(f, Q, { tol: 0.3 }); }
  function difusorEm(o, pm) {
    const r = obraDe(o), Q = paraLocal(r.q, pm), H = r.G.H, k = Math.floor((Q[1] + 0.3) / H), y = r.raizes[0].p[1] + k * H; Q[1] = y;
    const n0 = r.ob.pecas.length, n = N().ramalAte(r.ob, Q, { secao: N().secao(vazSaida(r.s), r.s.secao[1]), raiz: 0 }); if (!n || r.ob.pecas.length === n0) { toast(k ? 'Neste andar ainda não há duto perto. Leve a prumada até ele com "⬆️ Um andar acima".' : 'Nenhum trecho reto alcança este ponto. Leve o tronco até mais perto.', 'warn', 4200); return false; }
    gravarObra(o, r.ob); return true;
  }
  /** Sobe (+1) ou desce (−1) um andar a partir da ponta ativa, com curva, prumada e saída na mesma altura do duto. */
  function mudarAndar(o, d) {
    const r = obraDe(o), p = pontaDe(r, UI.id === o.id ? UI.ponta : null); if (!p) { toast('Não há ponta aberta para subir ou descer.', 'warn'); return false; } const nd = N(), H = r.G.H, y0 = r.raizes[0].p[1]; let ult = p, f = p.f; const l = d > 0 ? 'S' : 'B', v = d > 0 ? 'B' : 'S';
    if (Math.abs(f.t[1]) > 0.7) {   /* já está na prumada: segue mais um andar e deixa a boca deste andar aberta */
      if ((f.t[1] > 0) !== (d > 0)) { toast('Esta prumada vai para o outro lado.', 'warn'); return false; } const k = d > 0 ? Math.floor((f.p[1] - y0 + 0.4) / H) + 1 : Math.ceil((f.p[1] - y0 - 0.4) / H) - 1, alvo = y0 + k * H, [w, h] = [Math.min(f.w, 0.5), Math.min(r.s.secao[1], 0.3)], Ld = h + 0.26, L = Math.abs(alvo - f.p[1]) - Ld / 2; if (L > 0.05) ult = r.ob.seguir(ult, [{ p: 'reto', L: nd.r3(L) }]); const dv = r.ob.por({ p: 'deriv', lado: v, w, h }, ult.pai, ult.b); UI.ponta = { pai: dv.i, b: 0 }; gravarObra(o, r.ob); toast((d > 0 ? '⬆️' : '⬇️') + ' Prumada continuada. Este andar ficou com uma boca aberta (Tab troca de ponta).', 'info', 3600); return true;
    }
    const R1 = nd.raioDe(f, l), k = Math.round((f.p[1] - y0) / H) + d, alvo = y0 + k * H; ult = r.ob.seguir(ult, [{ p: 'curva', lado: l }]); f = r.ob.quadro(ult); const R2 = nd.raioDe(f, v), L = Math.abs(alvo - f.p[1]) - R2; void R1; if (L > 0.05) ult = r.ob.seguir(ult, [{ p: 'reto', L: nd.r3(L) }]); ult = r.ob.seguir(ult, [{ p: 'curva', lado: v }]); UI.ponta = ult; UI.andar = k; gravarObra(o, r.ob); toast((d > 0 ? '⬆️ ' : '⬇️ ') + nomeAndar((o.piso || 0) + k) + ': o duto saiu na mesma altura. A laje ganhou luva e damper corta-fogo.', 'success', 3600); return true;
  }
  /** Peça mais perto de um ponto local. */
  function pecaEm(r, Q, tol) { let b = null, bd = tol || 0.6; const nd = N(); r.perc.itens.forEach((it) => { const f = it.f, L = it.S.L || (it.S.R ? it.S.R : 0.4), d = nd.sub(Q, f.p), a = nd.dot(d, f.t), s = nd.dot(d, nd.lado(f)), n = nd.dot(d, f.n), fa = Math.max(0, -a, a - L), ex = it.c.p === 'curva' ? it.S.R : it.c.p === 'difLat' ? 0.9 : 0, fs = Math.max(0, Math.abs(s) - f.w / 2 - ex), fn = Math.max(0, Math.abs(n) - f.h / 2 - ex), k = Math.hypot(fa, fs, fn) + ex * 0.02; if (k < bd) { bd = k; b = it; } }); return b; }
  function editarPeca(o, i, fn) { const r = obraDe(o); if (fn(r.ob, r.ob.pecas.find((c) => c.i === i), r) === false) return false; gravarObra(o, r.ob); return true; }
  /** Ações antigas (tecla E da 362ª, painel, scripts): encaixar / tirar / projeto. */
  function acao(o, k, v) {
    const DE = { reto6: { p: 'reto', L: 0.6 }, curvaE: { p: 'curva', lado: 'E' }, curvaD: { p: 'curva', lado: 'D' }, derivE: { p: 'difLat', lado: 'E' }, derivD: { p: 'difLat', lado: 'D' }, reto: { p: 'reto', L: 1.2 } };
    if (k === 'encaixar') return encaixar(o, typeof v === 'object' && v ? v : DE[v || O362().accSt(o).prox] || { p: v || 'reto' });
    if (k === 'tirar') { const r = obraDe(o), ult = r.ob.pecas[r.ob.pecas.length - 1]; if (!ult) return false; r.ob.cortar(ult.i); if (UI.id === o.id) UI.ponta = { pai: ult.pai, b: ult.b }; gravarObra(o, r.ob); return true; }
    if (k === 'projeto') { guardar(o, { rede: undefined, pecas: undefined, etapa: null }); return true; } return false;
  }

  /* ═════════════ a barra do construtor (a mesma no 3D e no mapa 2D) ═════════════ */
  const CSS = `.dut377{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:100050;width:min(860px,calc(100vw - 16px));max-height:min(52vh,420px);overflow:auto;background:rgba(15,23,42,.95);color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px/1.35 system-ui,sans-serif;padding:8px 10px}
.dut377 *{box-sizing:border-box}.dut377 .l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.dut377 .l:first-child{margin-top:0}.dut377 button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer;transition:background .15s,transform .08s,border-color .15s}
.dut377 button:hover{background:#334155}.dut377 button:active{transform:scale(.96)}.dut377 button:focus-visible,.dut377 select:focus-visible,.dut377 input:focus-visible{outline:2px solid #38bdf8;outline-offset:1px}.dut377 button.on{background:#0369a1;border-color:#38bdf8;color:#fff}.dut377 button.p{background:#15803d;border-color:#22c55e;color:#fff}.dut377 button.x{margin-left:auto}.dut377 button:disabled{opacity:.45;cursor:default}
.dut377 select,.dut377 input[type=number]{background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:7px;padding:5px 6px;font:inherit}.dut377 input[type=number]{width:74px}.dut377 label{display:inline-flex;gap:5px;align-items:center}.dut377 .d{color:#cbd5e1;font-size:12px}.dut377 b{color:#fff}.dut377 .sl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:3px 10px;margin:4px 0;max-height:150px;overflow:auto;border:1px solid #334155;border-radius:8px;padding:6px}
.dut377.mini .c{display:none}@media (max-width:640px){.dut377{bottom:6px;max-height:44vh}.dut377 button{padding:8px 9px}}`;
  const FERR = { levar: ['➡️ Levar até', 'Aponte para onde o duto deve ir: retos e curvas são calculados'], difusor: ['💨 Difusor aqui', 'Aponte para a sala: o ramal sai do trecho mais perto e termina num difusor'], peca: ['🧩 Peça por peça', 'Escolha a peça e encaixe na ponta ativa (a verde)'], editar: ['✏️ Editar', 'Aponte para uma peça pronta para mudar ou tirar'], auto: ['🏢 Projeto automático', 'Lê as salas dos andares escolhidos e monta a rede inteira'] };
  function montarUI() {
    if (!document.getElementById('dut377-css')) { const st = document.createElement('style'); st.id = 'dut377-css'; st.textContent = CSS; document.head.appendChild(st); }
    const pai = UI.modo === '3d' && V3() && V3()._container ? V3()._container : document.body; if (!UI.el || !UI.el.isConnected || UI.el.parentNode !== pai) { if (UI.el) UI.el.remove(); UI.el = document.createElement('div'); UI.el.className = 'dut377'; UI.el.setAttribute('role', 'region'); UI.el.setAttribute('aria-label', 'Construtor de dutos');
      ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'wheel', 'contextmenu'].forEach((t) => UI.el.addEventListener(t, (e) => e.stopPropagation())); UI.el.addEventListener('click', cliqueUI); UI.el.addEventListener('change', mudouUI); UI.el.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); pai.appendChild(UI.el); }
  }
  const op = (v, r, s) => '<option value="' + v + '"' + (v === s ? ' selected' : '') + '>' + esc(r) + '</option>', bt = (k, r, t, c) => '<button type="button" data-d="' + k + '"' + (t ? ' title="' + esc(t) + '"' : '') + (c ? ' class="' + c + '"' : '') + '>' + r + '</button>';
  const cmp = (k, r, v, min, max, passo, t) => '<label' + (t ? ' title="' + esc(t) + '"' : '') + '>' + r + ' <input type="number" data-n="' + k + '" value="' + v + '" min="' + min + '" max="' + max + '" step="' + passo + '"></label>';
  function descPeca(it) { const c = it.c, P = N().PECAS[c.p]; return P.rot + (N().LADOS[c.lado] ? ' ' + N().LADOS[c.lado] : '') + (it.S.L ? ' · ' + f1(it.S.L, 2) + ' m' : '') + ' · ' + cm(it.f.w) + ' × ' + cm(it.f.h) + ' cm'; }
  function atualizar() {
    if (!UI.el) return; const o = objDe(UI.id); if (!o) { fechar(); return; } const r = obraDe(o), nd = N(), p = pontaDe(r, UI.ponta), tresD = UI.modo === '3d', k = p ? r.perc.pontas.indexOf(p) : -1; if (p) UI.ponta = { pai: p.pai, b: p.b };
    const andarP = p ? nomeAndar((o.piso || 0) + Math.floor((p.f.p[1] + 0.05) / r.G.H)) : ''; let h = '<div class="l"><b>🌬️ Construtor de dutos</b><span class="d" data-r="resumo">' + resumo(r) + '</span>' + bt('mini', UI.fecha ? '▴ Abrir' : '▾ Recolher', 'Recolher ou abrir esta barra', 'x') + bt('desf', '↶', 'Desfazer (Backspace)') + bt('refa', '↷', 'Refazer') + bt('sair', '✕ Sair', 'Sair do construtor (Esc)') + '</div><div class="c">';
    h += '<div class="l" role="toolbar">' + Object.keys(FERR).map((f) => '<button type="button" data-f="' + f + '" aria-pressed="' + (UI.ferr === f) + '" class="' + (UI.ferr === f ? 'on' : '') + '" title="' + esc(FERR[f][1]) + '">' + FERR[f][0] + '</button>').join('') + '</div>';
    if (UI.ferr !== 'auto' && UI.ferr !== 'editar') h += '<div class="l">' + (p ? '<span class="d">Ponta <b>' + (k + 1) + ' de ' + r.perc.pontas.length + '</b> · ' + (p.f.raiz === 1 ? 'retorno' : 'insuflamento') + ' · ' + cm(p.f.w) + ' × ' + cm(p.f.h) + ' cm · ' + andarP + ', a ' + f1(p.f.p[1] - Math.floor((p.f.p[1] + 0.05) / r.G.H) * r.G.H, 2) + ' m do piso</span>' + (r.perc.pontas.length > 1 ? bt('ant', '◀', 'Ponta anterior') + bt('prox', '▶', 'Próxima ponta (Tab)') : '') + bt('sobe', '⬆️ Um andar acima', 'Curva para cima, prumada até a mesma altura no andar de cima e curva de saída (na prumada: segue mais um andar e deixa a boca deste aberta)') + bt('desce', '⬇️ Um andar abaixo', 'O mesmo, para baixo') + bt('fecha', '▮ Fechar as pontas', 'Põe uma tampa cega em todas as pontas abertas') : '<span class="d">Nenhuma ponta aberta. "💨 Difusor aqui" abre ramais nos trechos retos; em "✏️ Editar" dá para tirar uma tampa ou um difusor de ponta.</span>') + '</div>';
    if (UI.ferr === 'levar') h += '<div class="l"><label>Ao chegar <select data-n="chegar">' + op('aberta', 'deixar a ponta aberta', UI.chegar) + op('difusor', 'terminar com difusor de teto', UI.chegar) + op('grelha', 'terminar com grelha', UI.chegar) + op('tampa', 'fechar com tampa', UI.chegar) + '</select></label>' + (tresD ? bt('ir', '➡️ Levar até a mira', 'Atalho: clique ou G', 'p') + '<label title="Ligado: o duto também sobe ou desce até a altura do ponto mirado"><input type="checkbox" data-n="altura"' + (UI.altura ? ' checked' : '') + '> ir também na altura da mira</label>' : '<span class="d">Clique no mapa: o duto vai até lá na mesma altura.</span>') + '</div>';
    if (UI.ferr === 'difusor') h += '<div class="l">' + (tresD ? bt('ir', '💨 Pôr o difusor na mira', 'Atalho: clique ou G', 'p') + '<span class="d">Aponte para o piso, o forro ou o teto da sala.</span>' : '<span class="d">Clique no meio de cada sala. O ramal sai do trecho reto mais perto e atravessa a parede com moldura.</span>') + '</div>';
    if (UI.ferr === 'peca') { const P = nd.PECAS[UI.peca]; h += '<div class="l"><label>Peça <select data-n="peca">' + Object.keys(nd.PECAS).map((x) => op(x, nd.PECAS[x].ico + ' ' + nd.PECAS[x].rot, UI.peca)).join('') + '</select></label>' + (P.lado ? '<label>Lado <select data-n="lado">' + (['derivDupla', 'te'].includes(UI.peca) ? op('E', 'esquerda e direita', UI.lado === 'S' || UI.lado === 'B' ? 'S' : 'E') + op('S', 'para cima e para baixo', UI.lado === 'S' || UI.lado === 'B' ? 'S' : 'E') : Object.keys(nd.LADOS).map((x) => op(x, nd.LADOS[x], UI.lado)).join('')) + '</select></label>' : '') + (UI.peca === 'reto' ? cmp('L', 'Comprimento (m)', UI.L, 0.1, 40, 0.1) : '') + (['deriv', 'derivDupla', 'te', 'reducao'].includes(UI.peca) ? cmp('w', 'Largura (cm)', cm(UI.w), 10, 150, 5) + cmp('h', 'Altura (cm)', cm(UI.h), 10, 80, 5) : '') + '<button type="button" class="p" data-d="enc"' + (p ? '' : ' disabled') + '>＋ Encaixar na ponta</button></div><div class="l"><span class="d">' + esc(P.dica) + (tresD ? ' · Teclas: Enter encaixa, , e . trocam a peça, R muda o lado, + e − o comprimento.' : '') + '</span></div>'; }
    if (UI.ferr === 'editar') { const it = UI.sel && r.perc.por.get(UI.sel); if (!it) h += '<div class="l"><span class="d">' + (tresD ? 'Aponte para uma peça da rede e clique nela (ou aperte G).' : 'Clique numa peça da rede no mapa.') + '</span>' + (tresD ? bt('ir', '✏️ Escolher a peça da mira', '', 'p') : '') + '</div>'; else { const c = it.c, P = nd.PECAS[c.p], dep = r.ob.depois(c.i).size - 1, q = r.Q.Q.get(c.i) || 0, v = q ? q / 3600 / (it.f.w * it.f.h) : 0; h += '<div class="l"><b>' + P.ico + ' ' + esc(descPeca(it)) + '</b>' + (q ? '<span class="d">passa ' + q.toLocaleString('pt-BR') + ' m³/h a ' + f1(v) + ' m/s' + (v > 9 ? ' (rápido demais: vai chiar; aumente a seção)' : v > 0 && v < 1.5 ? ' (folgado)' : '') + '</span>' : '') + '</div><div class="l">' + (c.p === 'reto' ? cmp('eL', 'Comprimento (m)', it.S.L, 0.1, 40, 0.1) : '') + (P.lado && !['derivDupla', 'te'].includes(c.p) ? '<label>Lado <select data-n="elado">' + Object.keys(nd.LADOS).map((x) => op(x, nd.LADOS[x], c.lado)).join('') + '</select></label>' : '') + (['deriv', 'derivDupla', 'te', 'reducao'].includes(c.p) ? cmp('ew', 'Largura (cm)', cm(c.p === 'reducao' ? it.S.w : it.S.ramais[0].fora.w), 10, 150, 5) + cmp('eh', 'Altura (cm)', cm(c.p === 'reducao' ? it.S.h : it.S.ramais[0].fora.h), 10, 80, 5) : '') + bt('so', '🩹 Tirar só esta e emendar', 'O que vem depois encosta na peça anterior') + bt('corta', '🗑️ Tirar daqui em diante' + (dep ? ' (' + (dep + 1) + ' peças)' : ''), 'Tira esta peça e tudo o que vem depois dela') + (c.p === 'reto' && it.S.L > 0.9 ? bt('abre', '┬ Abrir um ramal no meio', 'Põe uma derivação no meio deste reto') : '') + '</div>'; } }
    if (UI.ferr === 'auto') h += autoHTML(o, r);
    h += '</div>'; const foco = document.activeElement && UI.el.contains(document.activeElement) ? (document.activeElement.dataset.n || document.activeElement.dataset.d) : null, rol = UI.el.scrollTop, sl = UI.el.querySelector('.sl'), rs = sl ? sl.scrollTop : 0; UI.el.innerHTML = h; UI.el.classList.toggle('mini', !!UI.fecha); UI.el.scrollTop = rol; const s2 = UI.el.querySelector('.sl'); if (s2) s2.scrollTop = rs; if (foco) { const e = UI.el.querySelector('[data-n="' + foco + '"],[data-d="' + foco + '"]'); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* ignora */ } }
    FANT.sujo = true;
  }
  function autoHTML(o, r) {
    const m = mapa(), L = (UI.salas = salas(m)); if (!UI.marc || UI.marcDe !== o.id) { UI.marcDe = o.id; UI.marc = new Set(L.filter((s) => s.A >= 5 && (s.piso === (o.piso || 0))).map((s) => s.id)); }
    if (!L.length) return '<div class="l"><span class="d">Não encontrei salas neste mapa: o projeto automático lê os contornos fechados das paredes. Sem paredes, use "➡️ Levar até" e "💨 Difusor aqui".</span></div>';
    const pisos = [...new Set(L.map((s) => s.piso))], pr = projetar(o, { lista: L, salas: UI.marc, area: UI.area || 15, vazao: UI.vaz || vazSaida(r.s), retorno: UI.ret });
    return '<div class="l">' + pisos.map((k) => { const Lk = L.filter((s) => s.piso === k), on = Lk.filter((s) => UI.marc.has(s.id)).length; return '<label title="Marcar ou desmarcar todas as salas deste andar"><input type="checkbox" data-pi="' + k + '"' + (on === Lk.length ? ' checked' : '') + '> <b>' + nomeAndar(k) + '</b> <span class="d">' + on + ' de ' + Lk.length + '</span></label>'; }).join('') + '</div><div class="sl">' + L.map((s) => '<label><input type="checkbox" data-sa="' + s.id + '"' + (UI.marc.has(s.id) ? ' checked' : '') + '> ' + (pisos.length > 1 ? (s.piso === 0 ? 'T' : s.piso + 'º') + ' · ' : '') + esc(s.nome) + ' <span class="d">' + f1(s.A, 0) + ' m²</span></label>').join('') + '</div><div class="l">' + cmp('area', 'Um difusor a cada (m²)', UI.area || 15, 4, 60, 1, 'Escritório: 12 a 18 m² por difusor de 60 × 60 cm') + cmp('vaz', 'Vazão por difusor (m³/h)', UI.vaz || vazSaida(r.s), 100, 2000, 50, 'Escritório: cerca de 600 m³/h por difusor (≈ 0,9 TR)') + '<label title="Como o ar volta à máquina. Pelo entreforro: grelhas no forro de cada sala. Por dutos: segunda camada de dutos embaixo da primeira (precisa de andar com 3,2 m ou mais)">Retorno <select data-n="ret">' + op('', 'só a grelha da máquina', UI.ret || '') + (r.G.forro != null ? op('forro', 'grelhas nas salas, pelo entreforro', UI.ret || '') : '') + (r.raizes[1] && r.G.H >= 3.2 ? op('duto', 'dutos de retorno', UI.ret || '') : '') + '</select></label>' + '<button type="button" class="p" data-d="gerar"' + (pr.ok ? '' : ' disabled') + '>🏢 Montar a rede</button></div><div class="l"><span class="d">' + (pr.ok ? pr.n + ' difusores em ' + pr.andares + ' andar' + (pr.andares > 1 ? 'es' : '') + ' · ' + pr.total.toLocaleString('pt-BR') + ' m³/h ≈ ' + f1(pr.total / 680) + ' TR (' + f1(pr.areaT / (pr.total / 680), 0) + ' m² por TR) · ' + pr.pecas.length + ' peças. Troca a rede atual; dá para desfazer.' + (pr.resta ? ' ⚠️ ' + pr.resta + ' difusor' + (pr.resta > 1 ? 'es desceriam' : ' desceria') + ' em cima do duto de retorno: use mais m² por difusor ou o retorno pelo entreforro.' : '') : esc(pr.motivo)) + '</span></div>';
  }
  function cliqueUI(e) {
    const b = e.target.closest('button'); if (!b) return; const o = objDe(UI.id); if (!o) return; if (b.dataset.f) { UI.ferr = b.dataset.f; atualizar(); return; } const k = b.dataset.d;
    if (k === 'sair') return fechar(); if (k === 'mini') { UI.fecha = !UI.fecha; return atualizar(); } if (k === 'desf') return void desfazer(o); if (k === 'refa') return void refazer(o); if (k === 'ant' || k === 'prox') return trocarPonta(k === 'prox' ? 1 : -1);
    if (k === 'sobe') return void mudarAndar(o, 1); if (k === 'desce') return void mudarAndar(o, -1); if (k === 'fecha') { const r = obraDe(o); r.perc.pontas.forEach((p) => r.ob.por({ p: 'tampa' }, p.pai, p.b)); UI.ponta = null; return void gravarObra(o, r.ob); } if (k === 'enc') return void encaixar(o, pecaAtual()); if (k === 'ir') return void agirNaMira();
    if (k === 'so') return void editarPeca(o, UI.sel, (ob) => { ob.emendar(UI.sel); }); if (k === 'corta') return void editarPeca(o, UI.sel, (ob, c) => { UI.ponta = { pai: c.pai, b: c.b }; ob.cortar(UI.sel); });
    if (k === 'abre') return void editarPeca(o, UI.sel, (ob, c, r) => { const it = r.perc.por.get(UI.sel), n = ob.inserir(UI.sel, it.S.L / 2, { p: 'deriv', lado: 'D', w: Math.min(it.f.w, 0.35), h: Math.min(it.f.h, 0.25) }); if (!n) { toast('Este reto é curto demais para uma derivação.', 'warn'); return false; } UI.ponta = { pai: n.i, b: 1 }; });
    if (k === 'gerar') { const r = projetar(o, { lista: UI.salas, salas: UI.marc, area: UI.area || 15, vazao: UI.vaz, retorno: UI.ret }); if (!r.ok) { toast(r.motivo, 'warn', 4500); return; } const acc = { rede: r.pecas, pecas: undefined, etapa: null, vaz: r.vaz, ret: r.ret }; if (r.forro) acc.forro = r.forro; UI.ponta = null; guardar(o, acc); toast('🏢 Rede montada: ' + r.n + ' difusores, ' + r.pecas.length + ' peças. As travessias de parede ganharam moldura' + (r.andares > 1 ? ' e as lajes, luva com damper corta-fogo' : '') + '.', 'success', 4500); }
  }
  function mudouUI(e) {
    const t = e.target, k = t.dataset.n, o = objDe(UI.id); if (!o) return;
    if (t.dataset.pi != null) { UI.salas.filter((s) => s.piso === +t.dataset.pi).forEach((s) => (t.checked ? UI.marc.add(s.id) : UI.marc.delete(s.id))); return atualizar(); } if (t.dataset.sa) { if (t.checked) UI.marc.add(t.dataset.sa); else UI.marc.delete(t.dataset.sa); return atualizar(); }
    if (k === 'altura') UI[k] = t.checked; else if (k === 'ret') UI.ret = t.value; else if (k === 'area') UI.area = cl(lerN(t.value, 15), 4, 60); else if (k === 'vaz') UI.vaz = cl(lerN(t.value, 600), 100, 2000); else if (k === 'L') UI.L = cl(lerN(t.value, 1.2), 0.1, 40); else if (k === 'w') UI.w = cl(lerN(t.value, 40), 10, 150) / 100; else if (k === 'h') UI.h = cl(lerN(t.value, 25), 10, 80) / 100; else if (k === 'peca' || k === 'lado' || k === 'chegar') UI[k] = t.value;
    else if (k === 'eL') return void editarPeca(o, UI.sel, (ob, c) => { c.L = cl(lerN(t.value, 1.2), 0.1, 40); }); else if (k === 'elado') return void editarPeca(o, UI.sel, (ob, c) => { c.lado = t.value; }); else if (k === 'ew') return void editarPeca(o, UI.sel, (ob, c) => { delete c.f; c.w = cl(lerN(t.value, 40), 10, 150) / 100; }); else if (k === 'eh') return void editarPeca(o, UI.sel, (ob, c) => { c.h = cl(lerN(t.value, 25), 10, 80) / 100; });
    atualizar();
  }
  function trocarPonta(d) { const o = objDe(UI.id); if (!o) return; const r = obraDe(o), L = r.perc.pontas; if (!L.length) return; const k = L.indexOf(pontaDe(r, UI.ponta)), n = L[(k + d + L.length) % L.length]; UI.ponta = { pai: n.pai, b: n.b }; UI.andar = Math.floor((n.f.p[1] + 0.05) / r.G.H); atualizar(); redesenhar(); }

  /* ═════════════ Ver em 3D ═════════════ */
  function abrir(id, modo) {
    const o = objDe(id); if (!o || o.tipo !== 'ar-central362') return false; if (UI.id && UI.id !== id) fechar(); const r = obraDe(o); Object.assign(UI, { id, modo, fecha: false, sel: null }); if (!UI.ponta) { const p = pontaDe(r, null); UI.ponta = p ? { pai: p.pai, b: p.b } : null; } if (!r.perc.pontas.length && UI.ferr !== 'auto') UI.ferr = 'difusor';
    if (modo === '3d') try { if (window.Assador && Assador.definirEditando) Assador.definirEditando([id]); } catch (e) { /* ignora */ } montarUI(); atualizar(); redesenhar(); return true;
  }
  function abrir3D(id) { const V = V3(); if (!V || !V._running) { toast('Abra o "Ver em 3D" deste mapa e aperte E olhando para o sistema de ar central.', 'info', 4200); return false; } const ok = abrir(id, '3d'); if (ok) toast('🌬️ Construtor de dutos: ande normalmente, aponte e clique. Esc solta o mouse para usar a barra; Esc de novo sai.', 'info', 5200); return ok; }
  function abrir2D(id) { const M = MV(); if (!M || !M._map || !document.querySelector('#map-canvas')) { toast('Abra o mapa (Planta baixa) para construir no 2D.'); return false; } const ok = abrir(id, '2d'), o = objDe(id), R = M._renderer, V = R && R.view, c = document.querySelector('#map-canvas'), dp = c.width / (c.clientWidth || c.width);
    if (ok && o && V && isFinite(V.cx) && UI.el) { const s = R.worldToScreen(o.x, o.y), hb = (UI.el.offsetHeight + 24) * dp; if (s.x < 60 || s.y < 60 || s.x > c.width - 60 || s.y > c.height - hb - 40) { V.cx = o.x + 2; V.cy = o.y + hb / 2 / (V.zoom || 32); redesenhar(); } } return ok; }   /* a obra fica acima da barra */
  function fechar() { const era = UI.modo; if (UI.el) UI.el.remove(); UI.el = null; UI.id = null; UI.modo = null; UI.ponta = null; UI.sel = null; UI.marc = null; FANT.limpar(); if (era === '3d') try { if (window.Assador && Assador.definirEditando) Assador.definirEditando([]); } catch (e) { /* ignora */ } redesenhar(); }
  /** Ponto da mira no mundo e a peça/ponta debaixo dela. */
  function miraAgora() {
    const V = V3(), o = objDe(UI.id); if (!V || !o || !window.Interacao) return null; const m = Interacao.mira(V, 80); let P; if (m) P = [m.ponto.x, m.ponto.y, m.ponto.z]; else { const c = V._camera, ry = V._engine.centerRay(c), t = Math.abs(ry.dir.y) > 0.02 ? -(ry.origin.y - (o.piso || 0) * altAndar(mapa())) / ry.dir.y : -1; if (t <= 0 || t > 80) return null; P = [ry.origin.x + ry.dir.x * t, ry.origin.y + ry.dir.y * t, ry.origin.z + ry.dir.z * t]; }
    const r = obraDe(o), Q = paraLocal(r.q, P), nd = N(), meu = !!(m && m.obj && m.obj.id === o.id); let ponta = null, bd = 0.55; r.perc.pontas.forEach((p) => { const d = nd.mod(nd.sub(Q, p.f.p)); if (d < bd) { bd = d; ponta = p; } }); return { P, Q, r, ponta, meu, peca: meu ? pecaEm(r, Q, 0.5) : null };
  }
  function agirNaMira() {
    const o = objDe(UI.id), a = miraAgora(); if (!o) return false; if (!a) { toast('Aponte para o piso, uma parede ou o teto.'); return false; } if (a.ponta && a.meu) { UI.ponta = { pai: a.ponta.pai, b: a.ponta.b }; atualizar(); toast('Ponta escolhida.'); return true; }
    if (UI.ferr === 'levar') return levar(o, a.P, { altura: UI.altura }); if (UI.ferr === 'difusor') return difusorEm(o, a.P); if (UI.ferr === 'editar') { if (!a.peca) { toast('Aponte para uma peça da rede.'); return false; } UI.sel = a.peca.c.i; atualizar(); return true; } if (UI.ferr === 'peca') return encaixar(o, pecaAtual()); return false;
  }
  function clique3D() { if (UI.modo !== '3d') return false; agirNaMira(); return true; }
  document.addEventListener('keydown', (e) => {
    if (!UI.modo) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && e.key !== 'Escape') return; if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.key === 'z' || e.key === 'Z') && e.ctrlKey) { const o = objDe(UI.id); if (o) desfazer(o); e.preventDefault(); e.stopImmediatePropagation(); } return; }
    const o = objDe(UI.id), k = e.key; if (!o) return; let ok = true; const ps = Object.keys(N().PECAS), ls = ['E', 'D', 'S', 'B'];
    if (k === 'Escape') { if (document.pointerLockElement) ok = false; else fechar(); } else if (k === 'Tab') trocarPonta(e.shiftKey ? -1 : 1); else if (k === 'Backspace') desfazer(o); else if ((k === 'g' || k === 'G') && UI.modo === '3d') agirNaMira(); else if (k === 'Enter' && UI.ferr === 'peca') encaixar(o, pecaAtual()); else if (k === 'Enter' && UI.modo === '3d' && UI.ferr !== 'auto') agirNaMira();
    else if (k === 'Delete' && UI.sel) editarPeca(o, UI.sel, (ob, c) => { UI.ponta = { pai: c.pai, b: c.b }; ob.cortar(UI.sel); }); else if (UI.ferr === 'peca' && (k === ',' || k === '.')) { UI.peca = ps[(ps.indexOf(UI.peca) + (k === '.' ? 1 : ps.length - 1)) % ps.length]; atualizar(); } else if (UI.ferr === 'peca' && (k === 'r' || k === 'R')) { UI.lado = ls[(ls.indexOf(UI.lado) + 1) % 4]; atualizar(); }
    else if (UI.ferr === 'peca' && (k === '+' || k === '=' || k === '-')) { UI.L = N().r3(cl(UI.L + (k === '-' ? -0.1 : 0.1) * (e.shiftKey ? 10 : 1), 0.1, 40)); atualizar(); } else ok = false;
    if (ok) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* fantasma da próxima peça / do caminho até a mira, e as setas das pontas */
  const FANT = { g: null, t: 0, ch: '', sujo: true,
    limpar() { if (this.g) { this.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (this.g.parent) this.g.parent.remove(this.g); } this.g = null; this.ch = ''; },
    quadro(view, eng) {
      const o = objDe(UI.id); if (!o || !eng || !eng.THREE) { this.limpar(); return; } const ag = performance.now(); if (this.g && this.seta) { const k = 1 + 0.12 * Math.sin(ag / 180); this.seta.scale.setScalar(k); } if (ag - this.t < 110) return; this.t = ag;
      const a = UI.ferr === 'levar' || UI.ferr === 'difusor' ? miraAgora() : null, ch = [UI.ferr, UI.ponta && UI.ponta.pai + ':' + UI.ponta.b, UI.peca, UI.lado, UI.L, UI.w, UI.h, UI.altura, UI.sel, a && a.Q.map((v) => Math.round(v * 8)).join()].join('|'); if (!this.sujo && ch === this.ch && this.g && this.g.parent === eng.scene) return; this.sujo = false; this.limpar(); this.ch = ch;
      const T = eng.THREE, r = a ? a.r : obraDe(o), nd = N(), g = (this.g = new T.Group()); g.position.set(r.q.x, r.q.y, r.q.z); g.rotation.y = Math.atan2(r.q.s, r.q.c); g.userData.semAssar = true; const mk = (c, op2) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op2, depthWrite: false }), malha = (geo, m) => { const x = new T.Mesh(geo, m); x.userData.semPick = true; x.renderOrder = 5; g.add(x); return x; };
      r.perc.pontas.forEach((p) => { const at = UI.ponta && p.pai === UI.ponta.pai && p.b === UI.ponta.b, f = p.f, h = new T.ConeGeometry(0.09, 0.24, 14); h.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(f.t[0], f.t[1], f.t[2]))); const x = malha(h, mk(at ? 0x22c55e : 0x38bdf8, at ? 0.95 : 0.6)); const c = nd.soma(f.p, f.t, 0.2); x.position.set(c[0], c[1], c[2]); x.material.depthTest = false; if (at) this.seta = x; });
      const pilha = { add(geo) { malha(geo, FM); }, caixa(w, h, d, x, y, z) { const ge = new T.BoxGeometry(w, h, d); ge.translate(x, y, z); malha(ge, FM); }, cil(a1, b1, h, x, y, z) { const ge = new T.CylinderGeometry(a1, b1, h, 14); ge.translate(x, y, z); malha(ge, FM); }, sub: () => ({ userData: {} }) }, ok = UI.ferr !== 'editar', FM = mk(ok ? 0x4ade80 : 0xfbbf24, 0.38), mats = new Proxy({}, { get: () => FM });
      let itens = null; const p = pontaDe(r, UI.ponta);
      if (UI.ferr === 'peca' && p) { const ob = r.ob, n = ob.por(pecaAtual(), p.pai, p.b); const it = ob.perc().por.get(n.i); if (it) itens = [it]; } else if (UI.ferr === 'levar' && a && p && !(a.ponta && a.meu)) { const Q = a.Q.slice(); if (!UI.altura) Q[1] = p.f.p[1]; const rt = rotaDa(p.f, Q); if (rt) { const ob = r.ob, k0 = ob.pecas.length, u = ob.seguir(p, rt.pecas); if (UI.chegar !== 'aberta') ob.por({ p: UI.chegar }, u.pai, u.b); const ids = new Set(ob.pecas.slice(k0).map((c) => c.i)); itens = ob.perc().itens.filter((i) => ids.has(i.c.i)); } }
      else if (UI.ferr === 'difusor' && a) { const Q = a.Q.slice(), k = Math.floor((Q[1] + 0.3) / r.G.H); Q[1] = r.raizes[0].p[1] + k * r.G.H; const ant = new Map(r.ob.pecas.map((c) => [c.i, c.L])); if (nd.ramalAte(r.ob, Q, { secao: nd.secao(vazSaida(r.s), r.s.secao[1]), raiz: 0 })) itens = r.ob.perc().itens.filter((i) => !ant.has(i.c.i) && i.c.p !== 'reto' || (!ant.has(i.c.i) && Math.abs(nd.dot(i.f.t, nd.soma([0, 0, 0], i.f.t))) > 0 && i.pai && i.pai.c.p !== 'difBaixo' && !(i.pai.c.p === 'deriv' && i.c.b === 0) && !(i.pai.c.p === 'difLat'))); }
      else if (UI.ferr === 'editar' && UI.sel) { const it = r.perc.por.get(UI.sel); if (it) { const f = it.f, q = Object.assign({}, it, { f: Object.assign({}, f, { w: f.w + 0.05, h: f.h + 0.05 }) }); q.S = nd.saidas(it.c, q.f); itens = [q]; } }
      if (itens && itens.length) try { window.Dutos377M.desenhar(pilha, { itens, pontas: [] }, { T, geo: r.G, fantasma: true, semSuporte: true, mats }); } catch (e) { /* ignora */ }
      eng.scene.add(g);
    } };
  function porQuadro(dt, view, eng) { if (UI.modo !== '3d') return; if (!view || !view._running) { fechar(); return; } FANT.quadro(view, eng); }
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._dut377) { E._dut377 = true; E.porQuadro.push(porQuadro); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);

  /* ═════════════ mapa 2D: desenho da rede em planta e cliques ═════════════ */
  const M2 = { mouse: null };
  function contornos(r) {   /* faixas em planta de cada peça: [{ pts (locais), it }] */
    const nd = N(), out = [], ret = (f, a, L, w) => { const s = nd.lado(f), A = nd.soma(f.p, f.t, a), B = nd.soma(A, f.t, L), k = w / 2; return [nd.soma(A, s, -k), nd.soma(B, s, -k), nd.soma(B, s, k), nd.soma(A, s, k)]; };
    r.perc.itens.forEach((it) => { const { c, f, S } = it, vert = Math.abs(f.t[1]) > 0.7; if (vert) { const s = nd.lado(f), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => nd.soma(nd.soma(f.p, s, i * f.w / 2), f.n, j * f.h / 2)); if (c.p === 'reto' || c.p === 'deriv' || c.p === 'derivDupla') out.push({ it, pts: cs, prumada: true }); (S.ramais || []).forEach((b) => out.push({ it, pts: ret(b.fora, -0.16, 0.16, b.fora.w) })); return; }
      if (c.p === 'curva' || c.p === 'curva45') { const fora = [], den = []; for (let i = 0; i <= 8; i++) { const g = nd.girar(f, S.l, S.g * i / 8, S.R), s = nd.lado(g); fora.push(nd.soma(g.p, s, f.w / 2)); den.push(nd.soma(g.p, s, -f.w / 2)); } out.push({ it, pts: fora.concat(den.reverse()) }); return; }
      if (c.p === 'reducao') { const s = nd.lado(f), B = nd.soma(f.p, f.t, S.L); out.push({ it, pts: [nd.soma(f.p, s, -f.w / 2), nd.soma(B, s, -S.w / 2), nd.soma(B, s, S.w / 2), nd.soma(f.p, s, f.w / 2)] }); return; }
      const L = S.L || (c.p === 'difusor' ? 0.5 : 0.05); out.push({ it, pts: ret(f, 0, L, f.w) }); (S.ramais || []).forEach((b) => { if (Math.abs(b.fora.t[1]) < 0.5) out.push({ it, pts: ret(b.fora, -0.16, 0.16, b.fora.w) }); else out.push({ it, pts: ret(f, S.L / 2 - b.bruto.h / 2, b.bruto.h, b.bruto.w), prumada: true }); });
      if (c.p === 'difusor' || c.p === 'difBaixo') out.push({ it, dif: nd.soma(f.p, f.t, c.p === 'difusor' ? 0.25 : L / 2) }); if (c.p === 'difLat') { const s = nd.lado(f), sg = c.lado === 'E' ? -1 : 1, m = nd.soma(f.p, f.t, L / 2); out.push({ it, dif: nd.soma(m, s, sg * (f.w / 2 + 0.75)), flex: nd.soma(m, s, sg * f.w / 2) }); } });
    return out;
  }
  const CACHE = new WeakMap();   /* o mapa redesenha a cada movimento do mouse: a rede só é recalculada quando muda */
  function obraCache(o) { const m = mapa(), k = [o.x, o.y, o.angulo, o.piso, o.elevacao, o.modelo, altAndar(m), (m.walls || []).length].join(), c = CACHE.get(o); if (c && c.k === k && c.a === o.acc362) return c.r; const r = obraDe(o); CACHE.set(o, { k, a: o.acc362, r }); return r; }
  function desenhar2D(ctx, R) {
    const m = R && R.map || (MV() && MV()._map); if (!m || !m.objects || !N() || !O362()) return; const z = (R.view && R.view.zoom) || 32; if (z < 5) return; let n = 0;
    m.objects.forEach((o) => { if (o.tipo !== 'ar-central362' || o.visibility === false) return; if (!(UI.id === o.id && UI.modo === '2d') && ((R._pisoVisible && !R._pisoVisible(o)) || (R._layerVisible && !R._layerVisible(o.layerId)))) return; /* [378ª] a rede de outro andar do prédio (ou de camada oculta) era desenhada em todos os andares */ n++; const r = obraCache(o), H = r.G.H, meu = UI.id === o.id && UI.modo === '2d', S = (p) => { const w = paraMundo(r.q, p); return R.worldToScreen(w[0], w[2]); }, andarDe = (y) => Math.floor((y + 0.05) / H);
      (r.cont || (r.cont = contornos(r))).forEach((c) => { const k = andarDe(c.it.f.p[1]), aqui = meu ? k === UI.andar : k === 0, ret = c.it.f.raiz === 1; ctx.save(); ctx.globalAlpha = aqui ? 1 : 0.32; if (!aqui) ctx.setLineDash([5, 4]); ctx.lineWidth = c.it.c.i === UI.sel && meu ? 3 : 1.2; ctx.strokeStyle = c.it.c.i === UI.sel && meu ? '#f59e0b' : ret ? '#c2410c' : '#1d4ed8'; ctx.fillStyle = ret ? 'rgba(251,146,60,.28)' : 'rgba(96,165,250,.30)';
        if (c.dif) { const p = S(c.dif), l = 0.6 * z; if (c.flex) { const a = S(c.flex); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p.x, p.y); ctx.lineWidth = Math.max(1.5, 0.2 * z); ctx.strokeStyle = 'rgba(148,163,184,.75)'; ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#1d4ed8'; } ctx.translate(p.x, p.y); ctx.rotate(-Math.atan2(r.q.s, r.q.c)); ctx.fillStyle = '#fff'; ctx.fillRect(-l / 2, -l / 2, l, l); ctx.strokeRect(-l / 2, -l / 2, l, l); ctx.beginPath(); ctx.moveTo(-l / 2, -l / 2); ctx.lineTo(l / 2, l / 2); ctx.moveTo(l / 2, -l / 2); ctx.lineTo(-l / 2, l / 2); ctx.stroke(); }
        else { ctx.beginPath(); c.pts.forEach((p, i) => { const s = S(p); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.closePath(); ctx.fill(); ctx.stroke(); if (c.prumada) { const a = S(c.pts[0]), b = S(c.pts[2]), d = S(c.pts[1]), e = S(c.pts[3]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke(); } }
        ctx.restore(); });
      if (meu) { r.perc.pontas.forEach((p) => { const at = UI.ponta && p.pai === UI.ponta.pai && p.b === UI.ponta.b, k = andarDe(p.f.p[1]), s = S(p.f.p), v = Math.abs(p.f.t[1]) > 0.7, e = S(N().soma(p.f.p, p.f.t, 1)), a = v ? 0 : Math.atan2(e.y - s.y, e.x - s.x); ctx.save(); ctx.globalAlpha = k === UI.andar ? 1 : 0.45; ctx.translate(s.x, s.y); ctx.rotate(a); ctx.fillStyle = at ? '#16a34a' : '#0ea5e9'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); if (v) ctx.arc(0, 0, 8, 0, Math.PI * 2); else { ctx.moveTo(14, 0); ctx.lineTo(-3, -9); ctx.lineTo(-3, 9); ctx.closePath(); } ctx.fill(); ctx.stroke(); ctx.restore(); });
        if (M2.mouse && (UI.ferr === 'levar' || UI.ferr === 'difusor')) { const pr = previa2D(o, r, M2.mouse); if (pr) { ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = 'rgba(74,222,128,.45)'; ctx.strokeStyle = '#15803d'; ctx.lineWidth = 1.5; contornos({ perc: { itens: pr } }).forEach((c) => { if (c.dif) { const p = S(c.dif), l = 0.6 * z; ctx.strokeRect(p.x - l / 2, p.y - l / 2, l, l); return; } ctx.beginPath(); c.pts.forEach((p, i) => { const s = S(p); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.closePath(); ctx.fill(); ctx.stroke(); }); ctx.restore(); } } } });
    void n;
  }
  function previa2D(o, r, w) {
    const nd = N(), Q = paraLocal(r.q, [w.x, 0, w.y]), ant = new Set(r.ob.pecas.map((c) => c.i)); if (UI.ferr === 'levar') { const p = pontaDe(r, UI.ponta); if (!p) return null; Q[1] = p.f.p[1]; const rt = rotaDa(p.f, Q); if (!rt) return null; const u = r.ob.seguir(p, rt.pecas); if (UI.chegar !== 'aberta') r.ob.por({ p: UI.chegar }, u.pai, u.b); }
    else { Q[1] = r.raizes[0].p[1] + UI.andar * r.G.H; if (!nd.ramalAte(r.ob, Q, { secao: nd.secao(vazSaida(r.s), r.s.secao[1]), raiz: 0 })) return null; } return r.ob.perc().itens.filter((i) => !ant.has(i.c.i));
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push(desenhar2D);
  const canvas2 = () => document.querySelector('#map-canvas'), doEvento = (ev) => { const c = canvas2(), M = MV(); if (!c || !M || !M._renderer) return null; const q = c.getBoundingClientRect(), x = (ev.clientX - q.left) * (c.width / q.width), y = (ev.clientY - q.top) * (c.height / q.height); if (ev.target !== c || x < 0 || y < 0 || x > c.width || y > c.height) return null; return { x, y, w: M._renderer.screenToWorld(x, y) }; };
  document.addEventListener('pointermove', (ev) => { if (UI.modo !== '2d') return; const s = doEvento(ev); M2.mouse = s ? s.w : null; redesenhar(); }, true);
  const no2D = (ev) => UI.modo === '2d' && ev.button === 0 && !ev.shiftKey && doEvento(ev);
  ['mousedown', 'click', 'dblclick', 'mouseup'].forEach((t) => document.addEventListener(t, (ev) => { if (no2D(ev)) { ev.stopPropagation(); ev.stopImmediatePropagation(); ev.preventDefault(); } }, true));
  document.addEventListener('pointerdown', (ev) => {
    const s = no2D(ev); if (!s) return; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); const o = objDe(UI.id); if (!o) return fechar(); const r = obraDe(o), M = MV(), R = M._renderer, H = r.G.H;
    let pt = null, bd = 13; r.perc.pontas.forEach((p) => { const w = paraMundo(r.q, p.f.p), q = R.worldToScreen(w[0], w[2]), d = Math.hypot(q.x - s.x, q.y - s.y) + (Math.floor((p.f.p[1] + 0.05) / H) === UI.andar ? 0 : 5); if (d < bd) { bd = d; pt = p; } });
    if (pt) { UI.ponta = { pai: pt.pai, b: pt.b }; UI.andar = Math.floor((pt.f.p[1] + 0.05) / H); atualizar(); redesenhar(); return; }
    const Y = (o.piso || 0) * H + (+o.elevacao || 0) + UI.andar * H + 0.1; if (UI.ferr === 'levar') return void levar(o, [s.w.x, Y, s.w.y]); if (UI.ferr === 'difusor') return void difusorEm(o, [s.w.x, Y, s.w.y]); if (UI.ferr === 'peca') return void encaixar(o, pecaAtual());
    if (UI.ferr === 'editar') { const Q = paraLocal(r.q, [s.w.x, 0, s.w.y]); let b = null, m = 0.45; r.perc.itens.forEach((it) => { const k = Math.floor((it.f.p[1] + 0.05) / H) === UI.andar ? 0 : 0.3, x = pecaEm({ perc: { itens: [it] } }, [Q[0], it.f.p[1], Q[2]], m - k); if (x) { const d = N().sub(Q, N().soma(it.f.p, it.f.t, (it.S.L || 0.4) / 2)), v = k + (it.c.p === 'reto' ? 0.05 : 0) + Math.hypot(d[0], d[2]) * 0.001; if (v < m) { m = v; b = it; } } }); UI.sel = b ? b.c.i : null; atualizar(); redesenhar(); }
  }, true);

  /* ═════════════ painel de propriedades ═════════════ */
  function painel(o) {
    if (!N() || !O362()) return ''; const r = obraDe(o), G = r.G;
    return '<div class="acc377" style="font-size:12px;margin:6px 0"><div style="margin-bottom:4px"><b>Rede de dutos:</b> ' + resumo(r) + '</div><div style="display:flex;flex-wrap:wrap;gap:4px">'
      + '<button type="button" class="btn sm" data-dt="3d" title="Andar pelo prédio e ir ligando as peças (no 3D também dá para apertar E olhando para o sistema)">🌬️ Construir no 3D</button><button type="button" class="btn sm" data-dt="2d" title="Ligar as peças clicando na planta">🗺️ Construir no mapa 2D</button><button type="button" class="btn sm" data-dt="auto" title="Lê as salas dos andares e monta tronco, prumada, ramais e difusores">🏢 Projeto automático</button>'
      + '<button type="button" class="btn sm" data-dt="tirar" title="Tira a última peça encaixada">↩ Tirar a última</button><button type="button" class="btn sm" data-dt="projeto" title="Volta à montagem de demonstração do modelo">⟲ Montagem do modelo</button></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px"><label class="map-panel-field" title="Altura livre até a laje de cima. Vazio = a do modelo, ou a do andar quando o mapa tem mais de um andar"><span>Teto (m)</span><input type="number" data-dtn="teto" step="0.05" min="2" max="8" value="' + (r.s.teto || '') + '" placeholder="' + f1(G.teto, 2) + '"></label><label class="map-panel-field" title="Altura do centro do duto a partir do piso"><span>Eixo do duto (m)</span><input type="number" data-dtn="yd" step="0.05" min="0.3" max="8" value="' + (r.s.yd || '') + '" placeholder="' + f1(G.ini[1], 2) + '"></label><label class="map-panel-field" title="Altura do forro, onde ficam os difusores"><span>Forro (m)</span><input type="number" data-dtn="forro" step="0.05" min="1.8" max="8" value="' + (r.s.forro || '') + '" placeholder="' + (G.forro == null ? 'sem forro' : f1(G.forro, 2)) + '"></label><label class="map-panel-field" title="Usada nas contas de seção e velocidade"><span>Vazão por saída (m³/h)</span><input type="number" data-dtn="vaz" step="50" min="60" max="5000" value="' + vazSaida(r.s) + '"></label></div></div>';
  }
  function ligarPainel(box, o, up) {
    box.addEventListener('change', (e) => { const k = e.target.dataset.dtn; if (!k) return; const v = lerN(e.target.value, 0); up({ [k]: v > 0 ? v : undefined }); });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-dt]'); if (!b) return; const k = b.dataset.dt, tres = V3() && V3()._running && document.querySelector('#v3d-canvas');
      if (k === '3d') { if (tres) abrir3D(o.id); else toast('Abra o "Ver em 3D" deste mapa, olhe para o sistema de ar central e aperte E.', 'info', 4800); } else if (k === '2d') { if (tres) toast('Volte ao mapa 2D e use este mesmo botão no painel do objeto.'); else abrir2D(o.id); } else if (k === 'auto') { UI.ferr = 'auto'; if (tres) abrir(o.id, '3d'); else abrir2D(o.id); } else acao(o, k); });
  }
  /** "Duto de ar (HVAC)" avulso → vira uma rede com as pontas abertas, na mesma posição e com a mesma seção. */
  function doAvulso(o) {
    const m = mapa(), d = ObjDet.medidas(o, null, ObjDet.REG[o.tipo].modelos[ObjDet.modeloDe(o)]), r = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), x = o.x - Math.cos(r) * d.W / 2, y = o.y + Math.sin(r) * d.W / 2, y0 = typeof o.elevacao === 'number' ? o.elevacao : (ObjDet.REG[o.tipo].modelos[ObjDet.modeloDe(o)].y0 || 0);
    const novo = Mapping.addObject(m, x, y, 'ar-central362', { modelo: 'rede', angulo: o.angulo || 0, piso: o.piso || 0, layerId: o.layerId, acc362: { rede: [{ i: 'd0', pai: null, b: 0, p: 'reto', L: N().r3(d.W) }], secao: [N().r3(d.D), N().r3(d.H)], yd: N().r3(y0 + d.H / 2), isol: /isolado/.test(ObjDet.modeloDe(o)) } });
    m.objects = m.objects.filter((k) => k.id !== o.id); try { DB.saveMap(m); } catch (e) { /* ignora */ } const V = V3(), tres = V && V._running; if (tres && V._engine) { try { const g = V._engine._group.children.filter((c) => c.userData && c.userData.odObjId === o.id); g.forEach((c) => V._engine._group.remove(c)); if (V._afterMapMutated) V._afterMapMutated(); else V._engine.rebuildObjectIncremental(novo); } catch (e) { console.warn('[377ª] duto avulso', e); } } redesenhar(); setTimeout(() => (tres ? abrir3D(novo.id) : abrir2D(novo.id)), 350); return novo;
  }
  (function ganchoAvulso(n) { const R = window.ObjDet && ObjDet.REG, d = R && R['duto-hvac']; if (!d) { if (n < 160) setTimeout(() => ganchoAvulso(n + 1), 250); return; } if (d._dut377) return; d._dut377 = true; const p0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (o) => (p0 ? p0(o) || '' : '') + (/^flex/.test(ObjDet.modeloDe(o)) ? '' : '<div class="map-panel-section dut377av"><div class="map-panel-section-title">🌬️ Rede de dutos</div><button type="button" class="btn sm" data-dt-av title="Este trecho vira o começo de uma rede: dá para ligar curvas, derivações, difusores e subir para outros andares">🌬️ Continuar com o construtor de dutos</button></div>');
    d.wireExtra = (panel, o, ctx, salvar) => { if (w0) w0(panel, o, ctx, salvar); const b = panel.querySelector('[data-dt-av]'); if (b) b.addEventListener('click', () => doAvulso(o)); }; })(0);

  window.Dutos377 = { abrir3D, abrir2D, abrir, fechar, modo3D: () => UI.modo === '3d', clique3D, agirNaMira, acao, encaixar, levar, difusorEm, mudarAndar, projetar, salas, obraDe, paredesLocais, painel, ligarPainel, doAvulso, desfazer, refazer, guardar, UI, FANT, desenhar2D, paraMundo, paraLocal, atualizar };
})();
