/* =====================================================================================================================
 * js/busca-geral.js — [340ª rodada, 11/11/2026] BUSCA GERAL NOS MAPAS — window.BuscaGeral340
 *
 * Pedido: "Nos botões de busca que tem no app (rodapé do app e na tela 'Ver em 3D', o botão de busca que tem lá) deve ser simples buscar
 * um gabinete (pc), monitor, projetor, impressora, sala, prédio pelo número de ip, mac, nome, alguma característica que tenha no objeto.
 * Certifique-se de que isso está acontecendo e a movimentação da câmera de uma ponto até o outro é fluida."
 *
 * Antes: a busca do Ver em 3D e a do 2D só comparavam o TIPO do objeto (e o patrimônio); a aba Buscar do rodapé só achava patrimônios.
 *
 * O QUE ENTRA NO ÍNDICE (por mapa, refeito quando o mapa muda):
 *   • objetos: nome, tipo (rótulo e chave), modelo, sinônimos da classe ("pc", "computador", "gabinete", "monitor", "projetor",
 *     "impressora"…), rede (IP fixo ou do DHCP, MAC, hostname), peças do PC pelo nome do catálogo (processador, memórias, discos, placa de
 *     vídeo…), patrimônios associados, e TODO texto guardado no objeto (qualquer característica), além de onde ele está (aba › pasta ›
 *     camada e cômodo);
 *   • salas/cômodos (map.eletrica.comodos), textos e etiquetas do mapa;
 *   • prédios, abas, pastas e camadas (pelo nome; o lugar é o centro do que há dentro);
 *   • portas e janelas com nome; câmeras; patrimônios com posição.
 * COMO COMPARA: sem acento e sem maiúsculas; vários termos = todos têm de aparecer; MAC aceita ":" "-" "." ou nada entre os pares; IP por
 *   pedaço ("192.168.1." acha a sub-rede). O resultado diz ONDE bateu (ex.: "IP 192.168.1.20").
 * PARA ONDE VAI: no 3D a câmera voa em arco e pousa a 1,5–6 m do alvo, olhando para ele, na altura do andar dele (antes pousava DENTRO do
 *   objeto, no térreo), e um marcador pisca sobre o alvo; no 2D a vista afasta só o necessário para a viagem caber na tela.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const SEP = /[\s\-_./:()›,;|]/;
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const soHex = (s) => norm(s).replace(/[^0-9a-f]/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = () => window.PCSim, CAT = () => window.PCCatalogo;
  const rotTipo = (t) => { try { return (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(t)) || t; } catch (e) { return t; } };

  /* sinônimos por classe do sistema de PCs e por pedaço do tipo */
  const SIN_CLASSE = { desktop: 'pc computador gabinete desktop cpu torre', notebook: 'notebook laptop computador portatil pc', monitor: 'monitor tela display', impressora: 'impressora printer', rede: 'rede switch roteador', infra: 'rede ip', teclado: 'teclado', mouse: 'mouse', som: 'caixa de som alto-falante', pendrive: 'pendrive usb' };
  const SIN_TIPO = [[/projetor|datashow/, 'projetor datashow'], [/impressora|multifuncional/, 'impressora printer'], [/monitor|^tv|televis/, 'monitor tela tv'], [/switch/, 'switch rede'], [/roteador|router|access|^ap\b|wifi/, 'roteador wifi access point rede'], [/servidor|rack/, 'servidor rack'], [/camera|cftv/, 'camera cftv'], [/predio|edificio|arranha|bloco/, 'predio edificio bloco'], [/(^|[^a-z])(pc|desktop|gabinete|computador)([^a-z]|$)/, 'pc computador gabinete']];
  const ICONE_CLASSE = { desktop: '🖥️', notebook: '💻', monitor: '🖥️', impressora: '🖨️', rede: '🌐', infra: '🌐' };
  const PULA_CHAVE = /^(id|layerId|grupoId|itemIds|components|x|y|z|piso|angulo|elevacao|largura|profundidade|altura|pontos|vertices|faces|customMesh|src|cor|color|forma|criadoEm|atualizadoEm|assado|script|scripts|grafo|pose|trajeto|_.*)$/;
  const ROT_CHAVE = [[/(^|[._])ip$/i, 'IP'], [/mac$/i, 'MAC'], [/host/i, 'nome na rede'], [/patrim/i, 'patrimônio'], [/serie|serial/i, 'nº de série'], [/modelo/i, 'modelo'], [/marca|fabric/i, 'marca'], [/texto|rotulo|legenda/i, 'texto'], [/descri/i, 'descrição'], [/obs|nota/i, 'observação'], [/setor|local|sala/i, 'local']];
  const rotChave = (cam) => { for (const [re, r] of ROT_CHAVE) if (re.test(cam)) return r; const p = cam.split('.'); return p[p.length - 1]; };
  const pareceId = (v) => /^(obj|layer|lgrp|laba|cmd|wall|porta|jan|item|cab)[_-][a-z0-9]{4,}$/i.test(v) || /^data:|^blob:|^https?:\/\//i.test(v) || /^#[0-9a-f]{3,8}$/i.test(v);

  /** todos os textos guardados num objeto: [[rótulo, valor]] (até 4 níveis; ignora coordenadas, malhas, ids e imagens) */
  function textosDe(o, limite) {
    const out = [], vis = new Set(); let n = 0; limite = limite || 80;
    const ir = (v, cam, nivel) => {
      if (v == null || n >= limite) return;
      if (typeof v === 'string') { const t = v.trim(); if (t && t.length <= 200 && !pareceId(t)) { out.push([rotChave(cam), t]); n++; } return; }
      if (v === true) { const p = cam.split('.'); out.push(['', p[p.length - 1]]); n++; return; }
      if (typeof v !== 'object' || nivel >= 4 || vis.has(v)) return; vis.add(v);
      if (Array.isArray(v)) { if (v.length > 40) return; v.forEach((x) => ir(x, cam, nivel + 1)); return; }
      Object.keys(v).forEach((k) => { if (PULA_CHAVE.test(k)) return; ir(v[k], cam ? cam + '.' + k : k, nivel + 1); });
    };
    ir(o, '', 0); return out;
  }
  /** rede de um objeto sem alterar o mapa: { ip, mac, hostname, modo } */
  function redeDe(map, o, cl) {
    const r = {};
    try {
      if ((cl === 'desktop' || cl === 'notebook') && S() && S().redeDe) { const c = S().redeDe(o); r.mac = c.mac; r.hostname = c.hostname; r.modo = c.modo; if (c.modo === 'estatico' && c.ip) r.ip = c.ip; }
      else if (cl === 'impressora' && window.PrinterEngine && PrinterEngine.rede) { const c = PrinterEngine.rede(o) || {}; r.ip = c.ip; r.mac = c.mac; r.hostname = c.hostname; }
      else if (o.rede && typeof o.rede === 'object') { r.ip = o.rede.ip; r.mac = o.rede.mac; r.hostname = o.rede.hostname; }
      if (!r.ip && r.mac && map.redeLan && map.redeLan.leases && map.redeLan.leases[r.mac]) { r.ip = map.redeLan.leases[r.mac]; r.dhcp = true; }
    } catch (e) { /* ignora */ }
    return r;
  }
  /** peças do PC pelo nome do catálogo */
  function pecasDe(o) {
    const out = []; try { const C = CAT(), P = S(); if (!C || !P || !P.dadosPC) return out; const pecas = P.dadosPC(o).pecas || {};
      Object.keys(pecas).forEach((cat) => { const v = pecas[cat]; (Array.isArray(v) ? v : [v]).forEach((k) => { if (!k || typeof k !== 'string') return; let it = null; try { it = C.get(cat, k); } catch (e) { it = null; } out.push([cat, (it && (it.rotulo || it.nome)) ? (it.rotulo || it.nome) + ' ' + k : k]); }); });
    } catch (e) { /* ignora */ } return out;
  }
  const dentro = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) c = !c; } return c; };

  /** caminho "aba › pasta › camada" de cada camada e a caixa (planta) do que há em cada camada e em cada nó */
  function estrutura(map) {
    const nos = new Map((map.camadasNos || []).map((n) => [n.id, n])), paiCam = new Map(), ordem = map.camadasOrdem && typeof map.camadasOrdem === 'object' ? map.camadasOrdem : {};
    Object.keys(ordem).forEach((pai) => { (Array.isArray(ordem[pai]) ? ordem[pai] : []).forEach((ref) => { if (typeof ref === 'string' && ref.indexOf('c:') === 0) paiCam.set(ref.slice(2), pai); }); });
    (map.camadasNos || []).forEach((n) => { const cel = n.grade && n.grade.celulas; if (cel && typeof cel === 'object') Object.values(cel).forEach((id) => { if (typeof id === 'string' && !paiCam.has(id)) paiCam.set(id, n.id); }); });
    (map.layers || []).forEach((l) => { if (l.grupoPai && !paiCam.has(l.id)) paiCam.set(l.id, l.grupoPai); });
    const caminhoNo = (id) => { const p = []; let n = nos.get(id), g = 0; while (n && g++ < 12) { p.unshift(n.nome || ''); n = nos.get(n.pai); } return p; };
    const caminho = new Map(), cx = new Map(), une = (k, x, y, el) => { let b = cx.get(k); if (!b) cx.set(k, (b = { x0: x, x1: x, y0: y, y1: y, e0: el, e1: el, n: 0 })); if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; if (el < b.e0) b.e0 = el; if (el > b.e1) b.e1 = el; b.n++; };
    (map.layers || []).forEach((l) => { const pai = paiCam.get(l.id); caminho.set(l.id, (pai ? caminhoNo(pai) : []).concat([l.nome || ''])); });
    const ancestrais = (lid) => { const out = ['c:' + lid]; let id = paiCam.get(lid), g = 0; while (id && nos.has(id) && g++ < 12) { out.push('n:' + id); id = nos.get(id).pai; } return out; };
    const anc = new Map(); const ancDe = (lid) => { let a = anc.get(lid); if (!a) anc.set(lid, (a = ancestrais(lid))); return a; };
    (map.objects || []).forEach((o) => { if (!o || !o.layerId || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return; const el = +o.elevacao || 0; ancDe(o.layerId).forEach((k) => une(k, o.x, o.y, el)); });
    (map.walls || []).forEach((w) => { if (!w || !w.layerId) return; const a = ancDe(w.layerId), el = +w.elevacao || 0; a.forEach((k) => { une(k, w.x1, w.y1, el); une(k, w.x2, w.y2, el); }); });
    return { nos, caminho, cx };
  }

  /** índice do mapa: lista de entradas { kind, id, icone, rotulo, tipoRot, x, z, y, piso, raio, alt, campos:[[rót, valor, peso]], texto, hex } */
  function indexar(map, itens) {
    const E = [], est = estrutura(map), comodos = (map.eletrica && map.eletrica.comodos) || [], itPorId = new Map((itens || []).map((it) => [it.id, it]));
    const add = (e) => { e.campos = e.campos.filter((c) => c[1] != null && String(c[1]).trim() !== ''); e.texto = e.campos.map((c) => norm(c[1])); e.hex = e.campos.filter((c) => c[0] === 'MAC').map((c) => soHex(c[1])).join(' '); E.push(e); };
    const comodoDe = (o) => { if (!comodos.length) return ''; const k = comodos.find((c) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(c, o) : (c.piso || 0) === (o.piso || 0)) && Array.isArray(c.pontos) && c.pontos.length > 2 && dentro(o.x, o.y, c.pontos)); return k ? (k.rotulo || k.nome || '') : ''; };
    (map.objects || []).forEach((o) => {
      if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return;
      let cl = null; try { cl = S() && S().classeDe ? S().classeDe(o.tipo) : null; } catch (e) { cl = null; }
      const tr = o.tipo ? rotTipo(o.tipo) : (o.customMesh ? (o.malha317 || 'Malha 3D') : (o.forma || 'Objeto')), campos = [];
      campos.push(['nome', o.nome, 100], ['tipo', tr, 70], ['tipo', o.tipo, 60], ['modelo', typeof o.modelo === 'string' ? o.modelo : '', 60]);
      const sin = SIN_CLASSE[cl] ? SIN_CLASSE[cl] : SIN_TIPO.filter(([re]) => re.test(norm(o.tipo || '') + ' ' + norm(tr))).map((x) => x[1]).join(' ').trim(); if (sin) campos.push(['', sin, SIN_CLASSE[cl] ? 105 : 55]);   /* "pc", "monitor", "impressora"… acham primeiro os aparelhos dessa classe */
      if (cl || (o.rede && typeof o.rede === 'object')) { const r = redeDe(map, o, cl); campos.push(['IP', r.ip, 95], ['MAC', r.mac, 95], ['nome na rede', r.hostname, 90]); if (r.modo === 'dhcp' && !r.ip) campos.push(['', 'dhcp', 20]); }
      if (cl === 'desktop' || cl === 'notebook') pecasDe(o).forEach(([cat, v]) => campos.push([cat, v, 45]));
      (o.itemIds || []).forEach((id) => { const it = itPorId.get(id); if (it) campos.push(['patrimônio', it.patrimonio, 95], ['patrimônio', it.descricao, 60]); });
      textosDe(o).forEach(([r, v]) => { if (v !== o.nome && v !== o.tipo && v !== o.modelo) campos.push([r, v, 35]); });
      /* [346ª] busca inteligente: IP/MAC/máscara… das Especificações, pelo rótulo, pelo valor e pelo tipo do objeto (js/busca-inteligente.js) */
      try { if (window.BuscaInteligente346) BuscaInteligente346.camposEsp(o, cl, tr).forEach((c) => campos.push(c)); } catch (e) { /* ignora */ }
      const onde = o.layerId && est.caminho.get(o.layerId) ? est.caminho.get(o.layerId).filter(Boolean).join(' › ') : '', cmd = comodoDe(o);
      campos.push(['em', onde, 25], ['cômodo', cmd, 30]);
      add({ kind: 'object', id: o.id, icone: ICONE_CLASSE[cl] || '🧊', rotulo: o.nome || tr, tipoRot: tr, x: o.x, z: o.y, y: +o.elevacao || 0, piso: o.piso || 0, raio: Math.max(+o.largura || 0.6, +o.profundidade || 0.6) / 2, alt: +o.altura || 1, onde, campos });
    });
    comodos.forEach((c) => { const P = c.pontos || []; if (P.length < 3) return; let sx = 0, sy = 0, r = 0; P.forEach((p) => { sx += p[0]; sy += p[1]; }); sx /= P.length; sy /= P.length; P.forEach((p) => { r = Math.max(r, Math.hypot(p[0] - sx, p[1] - sy)); });
      add({ kind: 'comodo', id: c.id, icone: '🚪', rotulo: c.rotulo || c.nome || 'Cômodo', tipoRot: 'Sala / cômodo', x: sx, z: sy, y: 0, piso: c.piso || 0, raio: r, alt: 2.8, onde: '', campos: [['nome', c.rotulo || c.nome, 100], ['', 'sala comodo ambiente', 50]].concat(textosDe(c, 12).map(([k, v]) => [k, v, 35])) }); });
    const caixa = (k) => est.cx.get(k);
    (map.camadasNos || []).forEach((n) => { const b = caixa('n:' + n.id); if (!b || !n.nome) return; const aba = n.tipo === 'aba', pred = aba || /pr[eé]dio|bloco|edif/i.test(n.nome);
      add({ kind: aba ? 'aba' : 'pasta', id: n.id, icone: pred ? '🏢' : '📁', rotulo: n.nome, tipoRot: aba ? 'Aba / prédio' : 'Pasta', x: (b.x0 + b.x1) / 2, z: (b.y0 + b.y1) / 2, y: b.e0, piso: 0, raio: Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2, alt: Math.max(2.8, b.e1 - b.e0 + 2.8), area: true, onde: '', campos: [['nome', n.nome, 100], ['', pred ? 'predio bloco edificio aba' : 'pasta andar grupo', 50], ['', b.n + ' elemento(s)', 0]] }); });
    (map.layers || []).forEach((l) => { const b = caixa('c:' + l.id); if (!b || !l.nome) return; const cam = est.caminho.get(l.id) || [];
      add({ kind: 'camada', id: l.id, icone: '🗂️', rotulo: l.nome, tipoRot: 'Camada', x: (b.x0 + b.x1) / 2, z: (b.y0 + b.y1) / 2, y: b.e0, piso: 0, raio: Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2, alt: Math.max(2.8, b.e1 - b.e0 + 2.8), area: true, onde: cam.slice(0, -1).filter(Boolean).join(' › '), campos: [['nome', l.nome, 90], ['em', cam.slice(0, -1).filter(Boolean).join(' › '), 25], ['', 'camada', 40]] }); });
    [['textos', '🔤', 'Texto do mapa'], ['etiquetas', '🏷️', 'Etiqueta'], ['cameras', '📷', 'Câmera'], ['portas', '🚪', 'Porta'], ['janelas', '🪟', 'Janela']].forEach(([lista, ic, rot]) => { (Array.isArray(map[lista]) ? map[lista] : []).forEach((t) => {
      if (!t || typeof t !== 'object') return; const x = Number.isFinite(t.x) ? t.x : Number.isFinite(t.x1) ? (t.x1 + t.x2) / 2 : NaN, y = Number.isFinite(t.y) ? t.y : Number.isFinite(t.y1) ? (t.y1 + t.y2) / 2 : NaN; if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const tx = textosDe(t, 12); const nome = t.nome || t.texto || t.rotulo || t.label || ''; if (!nome && (lista === 'portas' || lista === 'janelas')) return; if (!nome && !tx.length) return;
      add({ kind: lista, id: t.id, icone: ic, rotulo: nome || rot, tipoRot: rot, x, z: y, y: +t.elevacao || 0, piso: t.piso || 0, raio: 0.5, alt: 2, onde: '', campos: [['nome', nome, 100], ['', norm(rot), 50]].concat(tx.map(([k, v]) => [k, v, 35])) }); }); });
    (itens || []).forEach((it) => { if (typeof it.mapaX !== 'number' || it.mapaAuto) return; add({ kind: 'item', id: it.id, icone: '📦', rotulo: it.descricao || it.patrimonio || 'Patrimônio', tipoRot: 'Patrimônio', x: it.mapaX, z: it.mapaY, y: 0, piso: it.mapaPiso || 0, raio: 0.4, alt: 1, onde: '', campos: [['patrimônio', it.patrimonio, 100], ['descrição', it.descricao, 90], ['tipo', it.tipo, 60], ['local', it.setor, 50]] }); });
    return E;
  }
  const _cache = new WeakMap();
  function indice(map, itens) {
    const sig = (map.objects || []).length + ':' + (map.layers || []).length + ':' + (map.camadasNos || []).length + ':' + (itens || []).length + ':' + (map.atualizadoEm || ''), c = _cache.get(map), ag = Date.now();
    if (c && c.sig === sig && ag - c.t < 4000) return c.E;
    const E = indexar(map, itens); _cache.set(map, { sig, t: ag, E }); return E;
  }

  /** busca: { total, resultados:[{ e (entrada), pontos, bateu: 'IP 192.168.1.20' }] } */
  function buscar(map, consulta, opc) {
    opc = opc || {}; const q = norm(consulta).trim(); if (!q || !map) return { total: 0, resultados: [] };
    const termos = q.split(/\s+/).filter(Boolean), E = opc.indice || indice(map, opc.itens), out = [];
    const tHex = termos.map((t) => (/^[0-9a-f]{2}([:\-.][0-9a-f]{2}){1,5}$/.test(t) || /^[0-9a-f]{4}(\.[0-9a-f]{4}){1,2}$/.test(t) || /^[0-9a-f]{6,12}$/.test(t)) ? soHex(t) : null);
    for (const e of E) {
      let pontos = 0, ok = true, bateu = null, pesoBateu = -1;
      for (let i = 0; i < termos.length && ok; i++) {
        const t = termos[i]; let melhor = -1, cm = null;
        for (let k = 0; k < e.texto.length; k++) { const tx = e.texto[k]; let p = tx.indexOf(t); if (p >= 0 && t.length <= 2 && !/[.:]/.test(t)) { p = -1; let de = 0; for (;;) { const i2 = tx.indexOf(t, de); if (i2 < 0) break; if ((i2 === 0 || SEP.test(tx[i2 - 1])) && (i2 + t.length === tx.length || SEP.test(tx[i2 + t.length]))) { p = i2; break; } de = i2 + 1; } }   /* termo curtinho ("pc", "tv", "ap") só vale como palavra inteira: "pc" não acha "Cabine PCD" */
          if (p < 0) continue; const aj = window.BuscaInteligente346 ? BuscaInteligente346.ajuste(t, e.campos[k], tx, p) : 0; if (aj === null) continue;   /* [346ª] pedaço de IP só no começo de um octeto; IP antes da máscara */
          const peso = e.campos[k][2] || 0, pts = peso + aj + (tx === t ? 30 : p === 0 ? 15 : (/[\s\-_./:]/.test(tx[p - 1]) ? 8 : 0)); if (pts > melhor) { melhor = pts; cm = e.campos[k]; } }
        if (melhor < 0 && tHex[i] && e.hex && e.hex.indexOf(tHex[i]) >= 0) { melhor = 95; cm = e.campos.find((c) => c[0] === 'MAC'); }
        if (melhor < 0) { ok = false; break; }
        pontos += melhor; if (cm && cm[0] && cm[0] !== 'nome' && (cm[2] || 0) > pesoBateu) { pesoBateu = cm[2] || 0; bateu = cm; }
      }
      if (!ok) continue;
      const ic346 = bateu && window.BuscaInteligente346 ? BuscaInteligente346.iconeDe(bateu[0]) : '';   /* [346ª] ícone do campo (🌐 IP, 🔗 MAC…) */
      out.push({ e, pontos: pontos / termos.length + (e.kind === 'object' ? 2 : 0), bateu: bateu ? (ic346 ? ic346 + ' ' : '') + bateu[0] + ' ' + bateu[1] : '', campo: bateu ? bateu[0] : '' });
    }
    out.sort((a, b) => b.pontos - a.pontos || String(a.e.rotulo).localeCompare(String(b.e.rotulo), 'pt-BR', { numeric: true }));
    const lim = opc.limite || 80; return { total: out.length, resultados: out.slice(0, lim) };
  }
  /** texto de apoio da linha de resultado */
  function subtitulo(r, eixo) {
    const e = r.e, p = []; if (r.bateu) p.push(r.bateu.length > 60 ? r.bateu.slice(0, 57) + '…' : r.bateu);
    if (e.tipoRot && norm(e.tipoRot) !== norm(e.rotulo)) p.push(e.tipoRot); if (e.onde) p.push(e.onde);
    p.push('X=' + e.x.toFixed(1) + ' ' + (eixo || 'Z') + '=' + e.z.toFixed(1) + (e.y > 0.05 ? ' · ' + e.y.toFixed(1) + ' m de altura' : '')); return p.join(' · ');
  }

  // ─────────────────────────── ir até o resultado ───────────────────────────
  /** 2D: voa a vista até a entrada e seleciona o objeto */
  function irPara2D(mv, e) {
    mv = mv || window.MapView; if (!mv || !mv._renderer) return;
    const z = e.area ? null : 150, fim = () => { try { if (e.kind === 'object') { mv._renderer.selectedObjectId = e.id; if ('selectedObjectId' in mv) mv.selectedObjectId = e.id; mv._redrawDirty = true; } } catch (er) { /* ignora */ } };
    let zoomPct = z; if (e.area && mv._renderer.canvas) { const cv = mv._renderer.canvas, dpr = mv._renderer.dpr || 1, pxm = Math.min(cv.width, cv.height) * 0.8 / Math.max(2 * e.raio, 2), cem = (typeof zoomPctToViewZoom === 'function') ? zoomPctToViewZoom(100, dpr) : 40 * dpr; zoomPct = Math.max(2, Math.min(150, Math.round(pxm / cem * 100))); }   /* a área inteira (sala, prédio, pasta, camada) cabe na tela */
    if (!e.area && mv._renderer.canvas) { const cv = mv._renderer.canvas, dpr = mv._renderer.dpr || 1, pxm = Math.min(cv.width, cv.height) * 0.22 / Math.max(2 * (e.raio || 0.3), 0.3), cem = (typeof zoomPctToViewZoom === 'function') ? zoomPctToViewZoom(100, dpr) : 40 * dpr; zoomPct = Math.max(2, Math.min(150, Math.round(pxm / cem * 100))); }   /* o objeto achado ocupa perto de 1/5 da tela, com a vizinhança à vista (antes: sempre 150 % da escala real — só cabiam 20 cm de mapa) */
    if (typeof mv.flyViewTo === 'function') mv.flyViewTo(e.x, e.z, { zoomPct: zoomPct || 150, onComplete: fim }); else if (mv.centerViewOnPoint) { mv.centerViewOnPoint(e.x, e.z, zoomPct || 150); fim(); }
  }
  /** 3D: pousa a 1,5–6 m do alvo (ou vendo a área toda), olhando para ele, na altura do andar dele; marca o alvo por alguns segundos */
  /** a base da peça na altura do mundo. O índice guarda a altura acima do andar da peça; sem somar o andar, o achado do 2º piso em diante levava a câmera
   *  e o marcador para o térreo. Quem já manda a altura do mundo (🧭 Itens do projeto, 💧 Água) marca `mundo: true`. */
  /** [378ª] cano de esgoto e eletrocalha: o x, y do objeto é o meio da caixa que envolve o traçado e a altura dele é a do térreo, porque os pontos já trazem a deles. CAUSA de o
   *  Buscar levar para o térreo quem procurava um ramal do 5º andar. O alvo passa a ser o meio do trecho mais comprido (usado também pela janela "🧭 Itens do projeto"). */
  function doTracado(m, o) {
    let P = null; try { P = o.tipo === 'esgoto_tubo' ? UndergroundSewageSystem.pontosMundo(o) : o.calha && Array.isArray(o.calha.pontos) && window.CableTraySystem ? CableTraySystem.pontosMundo(o) : null; } catch (er) { /* fica com o centro */ }
    if (!P || P.length < 2) return null; let mj = null;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 0.4; if (!mj || L > mj.L) mj = { L, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }; }
    return { x: mj.x, z: mj.z, y: mj.y + (+o.piso || 0) * (+m.alturaPiso || 2.8), raio: 0.35, W: 0.3, D: 0.3, alt: 0.12 };
  }
  function noMundo(v, e) {
    if (e.mundo || e.area) return e; const m = v._map || {}, M = window.Mapping; let y = +e.y || 0;
    try { const o = e.kind === 'object' ? (m.objects || []).find((x) => x.id === e.id) : null, tr = o && doTracado(m, o); if (tr) return Object.assign({}, e, tr, { mundo: true }); y = o && M && M.yGlobalObjeto ? M.yGlobalObjeto(m, o) : (+e.piso || 0) * (+m.alturaPiso || 2.8) + y; } catch (er) { /* fica com a do índice */ }
    return Object.assign({}, e, { y, mundo: true });
  }
  /** peça comprida (viga, duto, eletrocalha, trem, muro): vale a largura e a altura dela, não a metade do comprimento; senão a viga de 46 m punha a câmera
   *  33 m para fora do prédio */
  function raioVisto(v, e) {
    let W = +e.W || 0, D = +e.D || 0; if (!(W && D) && e.kind === 'object') { const o = ((v._map || {}).objects || []).find((x) => x.id === e.id); if (o) { W = +o.largura || 0; D = +o.profundidade || 0; } }
    const mx = Math.max(W, D), mn = Math.min(W, D); return W && D && mx > 1.5 && mx > mn * 4 ? Math.min(e.raio, Math.max(0.5, mn * 1.5, Math.min(+e.alt || 0, mx) * 0.6)) : e.raio;
  }
  /** [378ª] "O objetivo é usar todos os itens do catálogo de objetos para testá-los": ONDE POUSAR para ver a peça. O pouso só conferia se havia piso; quem
   *  chegava por trás de uma parede parava na sala vizinha, olhando para a parede, e uma obra de 300 m punha a câmera dentro dela. Agora cada posição em
   *  volta da peça perde pontos se houver parede ou móvel alto no caminho e ganha se ficar do lado da frente; em sala apertada, chega mais perto. */
  function pouso(v, e, recuo, dx, dz, olho, perto) {
    const m = v._map || {}, M = window.Mapping, H = +m.alturaPiso || 2.8, alc = recuo + 1.5, PA = [], CX = [], meu = e.kind === 'object' ? (m.objects || []).find((o) => o.id === e.id) : null, ab = e.kind === 'porta' || e.kind === 'janela' ? (m[e.kind + 's'] || []).find((o) => o.id === e.id) : null;
    const yo0 = e.y + 0.3, yo1 = e.y + Math.max(1.4, Math.min(e.alt || 1, 3)), segDist = (px, pz, a) => { const wx = a.x2 - a.x1, wz = a.y2 - a.y1, L2 = wx * wx + wz * wz, t = L2 ? Math.max(0, Math.min(1, ((px - a.x1) * wx + (pz - a.y1) * wz) / L2)) : 0; return Math.hypot(px - a.x1 - wx * t, pz - a.y1 - wz * t); };
    (m.walls || []).forEach((w) => { if (ab && w.id === ab.parentWallId) return; const y0 = (+w.piso || 0) * H + (+w.elevacao || 0); if (y0 + (+w.height || 2.8) < yo0 || y0 > yo1 || segDist(e.x, e.z, w) > alc) return; PA.push(w); });
    (m.objects || []).forEach((o) => {
      if (o === meu || Math.abs((+o.x || 0) - e.x) > alc + 4 || Math.abs((+o.y || 0) - e.z) > alc + 4 || !((+o.altura || 0) > 1.1) || o.visibility === false) return; let y = 0; try { y = M.yGlobalObjeto(m, o); } catch (er) { y = +o.elevacao || 0; } if (y + o.altura < e.y + 0.9 || y > e.y + 1.5) return;
      const c = { x: +o.x, z: +o.y, c: Math.cos(+o.angulo || 0), s: Math.sin(+o.angulo || 0), a: (+o.largura || 0.4) / 2, b: (+o.profundidade || 0.4) / 2 }; if (dentroDe(c, e.x, e.z, 0.05)) return; CX.push(c);   /* o armário que guarda a peça e a mesa em que ela está não atrapalham */
    });
    const cruza = (w, ax, az, bx, bz) => { const rx = bx - ax, rz = bz - az, sx = w.x2 - w.x1, sz = w.y2 - w.y1, d = rx * sz - rz * sx; if (Math.abs(d) < 1e-9) return false; const t = ((w.x1 - ax) * sz - (w.y1 - az) * sx) / d, u = ((w.x1 - ax) * rz - (w.y1 - az) * rx) / d; return t > 0 && t < 1 && u >= 0 && u <= 1; };
    const tapa = (c, ax, az, bx, bz) => { for (let k = 1; k < 12; k++) if (dentroDe(c, ax + (bx - ax) * k / 12, az + (bz - az) * k / 12, 0)) return true; return false; };
    const fr = meu && !(meu.calha || meu.tipo === 'esgoto_tubo') ? [-Math.sin(+meu.angulo || 0), Math.cos(+meu.angulo || 0)] : null, a0 = Math.atan2(-dz, -dx), L = [];
    /* [379ª] porta e janela: de frente para a parede em que estão, de qualquer um dos dois lados. CAUSA de o percurso mostrar a porta de quina, de dentro do vão da porta
       vizinha: a parede não dizia onde é a frente, e valia a direção de quem vinha andando ao longo dela */
    const pw = ab && (m.walls || []).find((w) => w.id === ab.parentWallId), lp = pw ? Math.hypot(pw.x2 - pw.x1, pw.y2 - pw.y1) || 1 : 1, fa = pw ? [-(pw.y2 - pw.y1) / lp, (pw.x2 - pw.x1) / lp] : ab ? [-Math.sin(+ab.angulo || 0), Math.cos(+ab.angulo || 0)] : null;
    [1, 0.7, 0.45].forEach((f, j) => { if (j && recuo * f < 0.75) return; [0, 0.785, -0.785, 1.571, -1.571, 2.356, -2.356, 3.1416].concat(fr ? [Math.atan2(fr[1], fr[0]) - a0] : fa ? [Math.atan2(fa[1], fa[0]) - a0, Math.atan2(-fa[1], -fa[0]) - a0] : []).forEach((da, i) => {
      const a = a0 + da, ux = Math.cos(a), uz = Math.sin(a), rc9 = perto ? perto(ux, uz, recuo * f) : recuo * f, cx = e.x + ux * rc9, cz = e.z + uz * rc9; let n = -(i % 8) * 0.02 - j * 0.6; if (fr) n += 1.6 * (ux * fr[0] + uz * fr[1]); else if (fa) n += 2.4 * Math.abs(ux * fa[0] + uz * fa[1]);
      if (PA.some((w) => cruza(w, cx, cz, e.x + ux * 0.02, e.z + uz * 0.02))) n -= 60; else if (PA.some((w) => segDist(cx, cz, w) < 0.35 + (+w.espessura || 0.15) / 2)) n -= 10;
      if (CX.some((c) => dentroDe(c, cx, cz, 0.25))) n -= 25; else if (CX.some((c) => tapa(c, cx, cz, e.x, e.z))) n -= 12; L.push({ cx, cz, n });
    }); });
    /* o piso só é medido nas melhores: andar certo vale mais que tudo (nada de pousar no ar, do lado de fora do prédio). Num prédio de peças o andar é conhecido: a câmera
       fica de pé nele, e não em cima do forro, da mesa ou da laje de cima */
    const ed = meu && meu.edificioId && meu.edificio && meu.edificio.andar != null ? +meu.edificio.andar * H : null;
    /* [379ª] peça de teto ou do alto da parede (forro, luminária, duto, ar-condicionado): vê-se do chão do andar dela. CAUSA de a câmera pousar em cima do forro vizinho, cair
       através dele e terminar olhando para o chão: o piso era procurado na altura da própria peça */
    let alto = null; if (meu && ed == null) try { const D = ObjDet.REG[meu.tipo], md = D && D.modelos && D.modelos[ObjDet.modeloDe(meu)], b9 = (+meu.piso || 0) * H; if ((+(md && md.y0) || +(D && D.y0) || 0) >= 1.7 && e.y - b9 >= 1.7) alto = b9; } catch (er) { /* sem modelo no catálogo */ }
    const pe = ed != null ? Math.min(e.y + 0.5, ed + 0.4) : alto != null ? alto + 0.5 : e.y + 0.5, nota = (sup) => (ed != null ? (sup < ed - 0.7 ? -40 : 0) : sup * 2), teto = nota(pe);
    L.sort((a, b) => b.n - a.n); let bom = null, vistos = 0;
    for (const q of L) { if (bom && (bom.t > q.n + teto || vistos > 13)) break; vistos++; const sup = +v._surfaceHeightAt(q.cx, q.cz, pe); if (!Number.isFinite(sup) || sup > pe) continue; const t = q.n + nota(sup); if (!bom || t > bom.t) bom = Object.assign(q, { sup, t }); }
    return bom && bom.sup > (ed != null ? ed : e.y) - 3.2 ? Object.assign(bom, { alto: alto != null }) : null;
  }
  const dentroDe = (c, x, z, f) => { const px = x - c.x, pz = z - c.z; return Math.abs(px * c.c + pz * c.s) <= c.a + f && Math.abs(-px * c.s + pz * c.c) <= c.b + f; };
  function irPara3D(v, e) {
    v = v || window.View3D; if (!v || !v._camera || typeof v.flyCameraToArc !== 'function') return; e = noMundo(v, e); if (!e.area) e = Object.assign({}, e, { raio: raioVisto(v, e) });
    const cam = v._camera, olho = +v.EYE_HEIGHT || 1.6; let dx = e.x - cam.x, dz = e.z - cam.z; const dist = Math.hypot(dx, dz);
    if (dist < 0.05) { dx = -Math.sin(cam.yaw || 0); dz = Math.cos(cam.yaw || 0); } else { dx /= dist; dz /= dist; }   /* frente da câmera = (−sen yaw, cos yaw) */
    /* [379ª] com a "Distância de renderização" curta (36 m, por exemplo), torre, grua e obra grande eram vistas de 35 a 200 m, fora do alcance: chegava-se a um campo vazio. O
       recuo, contado da beirada da peça, não passa de 55 % do alcance (a névoa começa em 75 %) */
    const eng9 = v._engine, alc9 = eng9 && eng9._renderDistance ? Math.max(+eng9._renderDistance() || 0, (eng9._rdCidade && +eng9._rdCidade()) || 0) : 0, ob9 = e.kind === 'object' && !e.area ? ((v._map || {}).objects || []).find((x) => x.id === e.id) : null, an9 = ob9 && !ob9.calha && ob9.tipo !== 'esgoto_tubo' ? +ob9.angulo || 0 : 0, lg9 = +e.W || 0, pr9 = +e.D || 0;
    const perto = alc9 > 0 && !e.area ? (ux, uz, r) => { const c = Math.cos(an9), s = Math.sin(an9), a = Math.abs(ux * c + uz * s), b = Math.abs(-ux * s + uz * c), borda = lg9 && pr9 ? Math.min(a > 1e-6 ? lg9 / 2 / a : 1e9, b > 1e-6 ? pr9 / 2 / b : 1e9) : +e.raio || 0; return Math.min(r, borda + Math.max(3, alc9 * 0.55)); } : null;
    const alt = e.alt || 1, recuo = e.area ? Math.max(4, Math.min(120, e.raio * 1.15 + 3)) : Math.max(1.5, e.raio <= 3.6 ? e.raio * 1.3 + 1.3 : Math.min(420, e.raio * 1.25 + 4), alt > 3.5 ? Math.min(420, (alt - 1.6) * 0.8) : 0);   /* peça alta ou larga: de longe o bastante para caber na vista */
    const rec9 = perto ? perto(-dx, -dz, recuo) : recuo, centroY = e.y + (alt <= 2 || e.area ? Math.min(alt, 2) / 2 : Math.min(alt / 2, 1 + rec9 * 0.35)), dest = { x: e.x - dx * rec9, z: e.z - dz * rec9, y: e.area ? e.y + Math.max(olho, recuo * 0.45) : Math.max(e.y < -1.9 ? e.y + olho : olho /* [378ª] peça de subsolo: a câmera ia para o térreo, em cima da laje */, e.y + (alt < 1.2 ? Math.max(olho - 0.75, 0.9) : olho)) };
    if (!e.area && typeof v._surfaceHeightAt === 'function') {
      try { const b = pouso(v, e, recuo, dx, dz, olho, perto); if (b) { dest.x = b.cx; dest.z = b.cz; dest.y = b.alto || v._gravityEnabled !== false ? b.sup + olho : Math.max(b.sup + olho, Math.min(e.y + Math.min(alt, 4) + 0.25, b.sup + olho + 0.6)); /* [379ª] com a gravidade ligada a câmera cai para os pés no chão: a direção do olhar já sai certa de lá */ } } catch (er) { console.warn('[Busca] pouso', er); }
    }
    v.flyCameraToArc(dest.x, dest.z, dest.y, { olhar340: { x: e.x, y: centroY, z: e.z }, suave340: true, onComplete: () => { try { marcar3D(v, e); } catch (er) { /* ignora */ } } });
    try { marcar3D(v, e); } catch (er) { /* ignora */ }
  }
  /** marcador que pisca sobre o alvo (seta + anel), por ~6 s */
  let _marca = null;
  function marcar3D(v, e) {
    const eng = v && v._engine, T = eng && eng.THREE; if (!eng || !T || !eng.scene) return;
    e = noMundo(v, e);
    if (_marca) { try { _marca.g.parent && _marca.g.parent.remove(_marca.g); _marca.mats.forEach((m) => m.dispose()); _marca.geos.forEach((g) => g.dispose()); } catch (er) { /* ignora */ } cancelAnimationFrame(_marca.raf); _marca = null; }
    const g = new T.Group(); g.name = 'busca340:marcador'; g.userData.semPick = true; g.userData.skip2D = true;
    const mat = new T.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.95, depthTest: false }), mat2 = new T.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.55, depthTest: false, side: T.DoubleSide });
    const r = Math.max(0.12, Math.min(1.2, (e.raio || 0.4) * 0.5)), gc = new T.ConeGeometry(r * 0.55, r * 1.3, 16), ga = new T.RingGeometry(Math.max(0.2, e.area ? Math.min(e.raio, 30) : e.raio * 1.15), Math.max(0.2, e.area ? Math.min(e.raio, 30) : e.raio * 1.15) + Math.max(0.03, r * 0.12), 48);
    const seta = new T.Mesh(gc, mat); seta.rotation.x = Math.PI; seta.renderOrder = 9999; const anel = new T.Mesh(ga, mat2); anel.rotation.x = -Math.PI / 2; anel.renderOrder = 9998;
    const topo = e.y + (e.area ? 0 : (e.alt || 1)); seta.position.set(0, topo + r * 1.2, 0); anel.position.set(0, e.y + 0.03, 0); g.add(seta); g.add(anel); g.position.set(e.x, 0, e.z); eng.scene.add(g);
    const t0 = performance.now(), m = { g, mats: [mat, mat2], geos: [gc, ga], raf: 0 }; _marca = m;
    const passo = () => { const t = (performance.now() - t0) / 1000; if (_marca !== m) return; if (t > 6.5 || !g.parent) { try { g.parent && g.parent.remove(g); m.mats.forEach((x) => x.dispose()); m.geos.forEach((x) => x.dispose()); } catch (er) { /* ignora */ } if (_marca === m) _marca = null; return; }
      seta.position.y = topo + r * 1.2 + Math.abs(Math.sin(t * 3.2)) * r * 0.9; seta.rotation.y = t * 2; const fade = t > 5.3 ? Math.max(0, 1 - (t - 5.3) / 1.2) : 1; mat.opacity = 0.95 * fade; mat2.opacity = (0.35 + 0.25 * Math.sin(t * 5)) * fade; m.raf = requestAnimationFrame(passo); };
    m.raf = requestAnimationFrame(passo);
  }

  /** linhas de resultado prontas para os diálogos de busca do 2D e do 3D */
  function linhas(map, consulta, opc) {
    const r = buscar(map, consulta, opc); return { total: r.total, linhas: r.resultados.map((x) => ({ e: x.e, rotulo: x.e.icone + ' ' + x.e.rotulo, sub: subtitulo(x, opc && opc.eixo) })) };
  }
  /** busca em todos os mapas gravados (aba Buscar do rodapé): [{ map: { id, nome }, e, rotulo, sub }] */
  const _todos = { t: 0, lista: null };
  async function buscarEmTodos(consulta, opc) {
    opc = opc || {}; const DBx = window.DB; if (!DBx || !DBx.getAllMaps || !norm(consulta).trim()) return { total: 0, linhas: [] };
    const ag = Date.now(); if (!_todos.lista || ag - _todos.t > 20000)   /* a lista de mapas é relida no máximo a cada 20 s */ { try { _todos.lista = await DBx.getAllMaps(); } catch (e) { _todos.lista = []; } _todos.t = ag; }
    const out = []; let total = 0;
    for (const m of _todos.lista || []) { if (!m || !Array.isArray(m.objects)) continue; let r; try { r = buscar(m, consulta, { limite: opc.limitePorMapa || 40 }); } catch (e) { continue; } total += r.total; r.resultados.forEach((x) => { if (x.e.kind === 'item') return; out.push({ map: m, pontos: x.pontos, e: x.e, rotulo: x.e.icone + ' ' + x.e.rotulo, sub: subtitulo(x) }); }); }
    out.sort((a, b) => b.pontos - a.pontos); return { total, linhas: out.slice(0, opc.limite || 60) };
  }

  window.BuscaGeral340 = { norm, indexar, indice, buscar, linhas, subtitulo, textosDe, redeDe, irPara2D, irPara3D, pouso, doTracado, noMundo, marcar3D, buscarEmTodos, estrutura, esc, _limpar: () => { _todos.lista = null; }, _limparIndice: () => { _todos.lista = null; } };
})();
