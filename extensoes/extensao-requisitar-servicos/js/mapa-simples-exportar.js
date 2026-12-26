/* =====================================================================================================================
 * extensao-znuny/js/mapa-simples-exportar.js — [342ª rodada, 12/11/2026] MAPA SIMPLES (caixas) PARA O SISTEMA DE CHAMADOS — window.MapaSimples342
 *
 * Pedido: "Deve ser um mapa simples, sendo os prédios (que tem o térreo e o segundo piso) representados com paredes, pisos e teto. Os pcs,
 * impressoras e demais dispositivos devem ter um extremo lowpoly. Faça duas versões: uma com otimizações o suficiente para poder navegar no
 * mapa ficando detalhado só o que está a alguns metros (20m) da câmera; outra versão com extremo lowpoly." (…) "O projeto
 * 'catalogacao-itens' deve servir para fazer o mapa que será usado nesse sistema de chamados." (…) "os prédios devem ser simples, os
 * telhados não precisam ter aquela infinidade de superfícies. Vá diminuindo, diminuindo os polígonos até que 20 daqueles prédios (já com
 * menos polígonos e otimizados para rodarem no site) como na aba 'L'."
 *
 * Causa: o mapa do app guarda cada peça com todos os detalhes (viga-calha, emendas, pingadeiras, blocos de grês, portas com maçaneta…);
 * um prédio como o da aba "L" tem ~790 peças e dezenas de milhares de triângulos no Ver em 3D. Para rodar dentro de outra página (Znuny)
 * é preciso um desenho muito mais barato.
 *
 * O que faz: lê o mapa do app (walls, portas, janelas, objects, camadas) e devolve um "mapa simples" — só CAIXAS (12 triângulos cada),
 * agrupadas por prédio (aba de camadas) e por célula de 10 m, em até dois níveis:
 *   • perto  (versão "navegável", até o raio de detalhe, 20 m): paredes com os vãos das portas/janelas, folhas e vidros como placas,
 *            pisos, forro, pilares, vigas, móveis (1 caixa cada);
 *   • longe  (e versão "extremo"): paredes de uma mesma linha fundidas num perfil (sem vãos), pisos e telhado fundidos em poucas lajes;
 *            no "extremo" ficam só as paredes de fora, as lajes e o telhado.
 * Peças miúdas (emenda de calha, pingadeira, medidas, luminárias, tomadas, interruptores, eletrodutos e o que tiver menos de 6 cm) saem; o telhado inteiro vira laje(s). Os dispositivos (PC, impressora, projetor,
 * rack, switch…) vão numa lista à parte, com rede (IP, MAC, máscara…), para o visualizador leve desenhar com 1 a 4 caixas.
 *
 * Uso: MapaSimples342.gerar(mapa, { modo: 'navegavel' | 'extremo' | 'completo' (346ª: todos os objetos), raioDetalhe: 20, pecas (347ª: { 'obj:id'|'porta:id'|'janela:id': [caixas] } do 3D), lodCaixaIds (363ª: { id: 1 } objetos que ficam com 1 caixa mesmo com as peças) })  →  objeto pronto para JSON.stringify.
 *      MapaSimples342.baixar('navegavel' | 'extremo')  →  baixa o .json do mapa aberto (no app).
 * JavaScript global puro; sem dependências; funciona em file:/// (e também em Node, para os testes).
 * ===================================================================================================================== */
(function (raiz) {
  'use strict';

  var FORMATO = 'catalogacao-mapa-simples', VERSAO = 1;
  /* categorias das caixas (o visualizador usa para ligar/desligar e para as cores de reserva) */
  var CAT = { parede: 0, piso: 1, telhado: 2, forro: 3, pilar: 4, viga: 5, porta: 6, janela: 7, movel: 8, rampa: 9, terreno: 10, paredeInterna: 11 };   /* [343ª] 11 = parede de dentro no nível "longe" (some nos níveis de detalhe 0 e 1) */
  var EPS = 0.012;
  var r3 = function (v) { return Math.round(v * 1000) / 1000; };
  var num = function (v, d) { v = Number(v); return isFinite(v) ? v : (d || 0); };
  var semAcento = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };

  /* ---------- cores ---------- */
  var COR_MATERIAL = { tijolo_laminado: '#b0694c', tijolo: '#b0694c', drywall: '#e6e3da', gres: '#b9a48e', concreto: '#a9aba8', bloco: '#b8b6ae', vidro: '#9cc7dd', madeira: '#8a5a34', reboco: '#e3dfd3' };
  var COR_PADRAO = { parede: '#ddd9cf', piso: '#b0b0b0', telhado: '#8f9498', forro: '#f1efe8', pilar: '#9aa4b2', viga: '#9aa4b2', porta: '#2f6fb3', janela: '#9cc7dd', movel: '#8a6a4a', rampa: '#9c9d98' };
  function hex2(n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? '0' : '') + n.toString(16); }
  function corDe(v, reserva) {
    if (Array.isArray(v) && v.length >= 3) return '#' + hex2(v[0]) + hex2(v[1]) + hex2(v[2]);
    if (typeof v === 'string') {
      var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim());
      if (m) { var h = m[1]; if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return '#' + h.toLowerCase(); }
    }
    return reserva;
  }
  function corPorta(tipo) {
    tipo = String(tipo || '');
    if (/amarel/.test(tipo)) return '#d9a900';
    if (/azul/.test(tipo)) return '#2f6fb3';
    if (/vidro|aluminio|blindex/.test(tipo)) return '#a9c9d8';
    if (/metal|aco|grade|enrolar/.test(tipo)) return '#7d848c';
    if (/div_/.test(tipo)) return '#d8d2c2';
    return '#8a5a34';
  }

  /* ---------- árvore de camadas: camada → prédio (aba ou pasta do topo) ---------- */
  function leitorDeCamadas(mapa) {
    var nos = {}, paiDaCamada = {}, nomeCam = {}, cache = {};
    (mapa.camadasNos || mapa.camadasNos227 || []).forEach(function (n) { if (n && n.id) nos[n.id] = n; });
    var ordem = mapa.camadasOrdem || mapa.camadasOrdem229 || {};
    Object.keys(ordem).forEach(function (k) {
      (ordem[k] || []).forEach(function (c) { c = String(c); if (c.slice(0, 2) === 'c:') paiDaCamada[c.slice(2)] = (k === '_raiz' ? null : k); });
    });
    (mapa.layers || []).forEach(function (l) { nomeCam[l.id] = l.nome || ''; if (paiDaCamada[l.id] === undefined && l.grupoPai) paiDaCamada[l.id] = l.grupoPai; });
    return function (layerId) {
      if (cache[layerId]) return cache[layerId];
      var p = paiDaCamada[layerId], pastas = [], topo = null, guarda = 0;
      while (p && nos[p] && guarda++ < 60) { pastas.unshift(nos[p].nome || ''); topo = nos[p]; p = nos[p].pai; }
      var oculta = false; /* camada invisível continua no mapa simples: quem decide é o mapa, não a vista do momento */
      return (cache[layerId] = { predioId: topo ? topo.id : '_geral', predio: topo ? (topo.nome || 'Prédio') : 'Geral', pastas: pastas, camada: nomeCam[layerId] || '', oculta: oculta });
    };
  }

  /* ---------- caixas ---------- */
  /* caixa interna: { x, z (centro), y (base), w (ao longo de u), d (ao longo de v), h, a (rad, u = (cos a, sin a) no plano x–z), cor, cat } */
  function normAng(c) {
    var a = c.a % Math.PI; if (a < 0) a += Math.PI;
    if (Math.abs(a - Math.PI) < 0.0015) a = 0;
    if (Math.abs(a - Math.PI / 2) < 0.0015) { var t = c.w; c.w = c.d; c.d = t; a = 0; }
    if (Math.abs(a) < 0.0015) a = 0;
    c.a = a; return c;
  }
  /* [350ª] pedido: "Corrimão: a caixa simplificada deve ser inclinada, de poste a poste." — o guarda-corpo de escada/rampa (guardaCorpo.desnivel
     > 0) virava UMA caixa reta com a altura toda; agora vira uma caixa fina por trecho do trajeto, inclinada (campo inc, o mesmo das rampas)
     do ponto de partida ao de chegada do trecho. Trajeto: o mesmo do app (CustomRailing.caminho quando existe; fora do app, as mesmas contas). */
  function caminhoCorrimao(o) {
    try { if (raiz.CustomRailing && raiz.CustomRailing.caminho) return raiz.CustomRailing.caminho(o); } catch (e) { /* segue com as contas próprias */ }
    var c = o.guardaCorpo || {}, des = num(c.desnivel), L = Math.max(0.1, num(o.largura, 3)), D = Math.max(0.1, num(o.profundidade, 0.3)), hx = L / 2, hz = D / 2, base, i;
    if (c.formato === 'livre' && Array.isArray(c.pontos) && c.pontos.length >= 2) { var ref = c.ref || {}, sx = L / Math.max(0.01, num(ref.l, L)), sz = D / Math.max(0.01, num(ref.d, D)); return c.pontos.map(function (q) { return [num(q[0]) * sx, num(q[1]) * sz, num(q[2])]; }); }
    base = c.formato === 'L' ? [[-hx, -hz], [-hx, hz], [hx, hz]] : c.formato === 'U' ? [[-hx, -hz], [-hx, hz], [hx, hz], [hx, -hz]] : c.formato === 'perimetro' ? [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]] : [[-hx, 0], [hx, 0]];
    var tot = 0, acc = 0; for (i = 1; i < base.length; i++) tot += Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]);
    return base.map(function (q, k) { if (k) acc += Math.hypot(q[0] - base[k - 1][0], q[1] - base[k - 1][1]); return [q[0], q[1], c.formato === 'perimetro' || !tot ? 0 : des * acc / tot]; });
  }
  function corrimaoInclinado(o, altPiso) {
    var pts = caminhoCorrimao(o); if (!pts || pts.length < 2) return null;
    var inclinado = false, i; for (i = 1; i < pts.length; i++) if (Math.abs(pts[i][2] - pts[i - 1][2]) > 0.01) inclinado = true;
    if (!inclinado) return null;
    var ang = num(o.angulo), co = Math.cos(ang), si = Math.sin(ang), y0 = num(o.elevacao) + num(o.piso) * altPiso, h = Math.max(0.05, num(o.altura, 1.1)), cor = corDe(o.cor, '#cfd4da'), out = [];
    for (i = 1; i < pts.length; i++) {
      var A = pts[i - 1], B = pts[i], ax = num(o.x) + A[0] * co - A[1] * si, az = num(o.y) + A[0] * si + A[1] * co, bx = num(o.x) + B[0] * co - B[1] * si, bz = num(o.y) + B[0] * si + B[1] * co;
      var dx = bx - ax, dz = bz - az, comp = Math.hypot(dx, dz); if (comp < 0.02) continue;
      /* no visualizador o eixo "d" da caixa aponta para (−sen a, cos a) e inc sobe de −d/2 (início) até +d/2 (fim) */
      out.push({ x: (ax + bx) / 2, z: (az + bz) / 2, y: y0 + A[2], w: 0.05, d: comp, h: h, a: Math.atan2(-dx / comp, dz / comp), cor: cor, cat: CAT.movel, inc: B[2] - A[2] });
    }
    return out.length ? out : null;
  }

  function caixaDeObjeto(o, altPiso, cat, cor) {
    return normAng({ x: num(o.x), z: num(o.y), y: num(o.elevacao) + num(o.piso) * altPiso, w: Math.max(0.01, num(o.largura, 0.5)), d: Math.max(0.01, num(o.profundidade, 0.5)), h: Math.max(0.01, num(o.altura, 0.5)), a: num(o.angulo), cor: cor, cat: cat });
  }

  /* funde retângulos (caixas alinhadas aos eixos, mesma base/altura/cor/categoria) que se encostam e têm a mesma largura no outro eixo */
  function fundirRetangulos(caixas, folga) {
    folga = folga == null ? 0.03 : folga;
    var soltas = [], grupos = {};
    caixas.forEach(function (c) {
      if (c.a !== 0 || c.inc) { soltas.push(c); return; }
      var k = c.cat + '|' + c.cor + '|' + Math.round(c.y * 20) + '|' + Math.round(c.h * 20);
      (grupos[k] = grupos[k] || []).push({ x0: c.x - c.w / 2, x1: c.x + c.w / 2, z0: c.z - c.d / 2, z1: c.z + c.d / 2, y: c.y, h: c.h, cor: c.cor, cat: c.cat });
    });
    var saida = soltas;
    Object.keys(grupos).forEach(function (k) {
      var rs = grupos[k], mudou = true, voltas = 0;
      var passo = function (a0, a1, b0, b1) { /* funde ao longo de a os que têm o mesmo [b0,b1] */
        var porFaixa = {}, fez = false;
        rs.forEach(function (r) { var kk = Math.round(r[b0] / Math.max(folga, 0.02)) + '_' + Math.round(r[b1] / Math.max(folga, 0.02)); (porFaixa[kk] = porFaixa[kk] || []).push(r); });
        var novo = [];
        Object.keys(porFaixa).forEach(function (kk) {
          var l = porFaixa[kk].sort(function (p, q) { return p[a0] - q[a0]; }), at = null;
          l.forEach(function (r) {
            if (at && r[a0] <= at[a1] + folga) { at[a1] = Math.max(at[a1], r[a1]); at[b0] = Math.min(at[b0], r[b0]); at[b1] = Math.max(at[b1], r[b1]); at.y = Math.min(at.y, r.y); fez = true; }
            else { at = r; novo.push(at); }
          });
        });
        rs = novo; return fez;
      };
      while (mudou && voltas++ < 40) { var m1 = passo('x0', 'x1', 'z0', 'z1'), m2 = passo('z0', 'z1', 'x0', 'x1'); mudou = m1 || m2; }
      rs.forEach(function (r) { saida.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, y: r.y, w: r.x1 - r.x0, d: r.z1 - r.z0, h: r.h, a: 0, cor: r.cor, cat: r.cat }); });
    });
    return saida;
  }

  /* corta as caixas alinhadas aos eixos nas linhas da grade de células (para o perto e o longe de células vizinhas nunca se sobreporem) */
  function cortarNaGrade(caixas, cel) {
    var out = [];
    caixas.forEach(function (c) {
      if (c.a !== 0 || c.inc || (c.w <= cel * 0.5 && c.d <= cel * 0.5)) { out.push(c); return; }
      var x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2, xs = [x0], zs = [z0], g;
      for (g = Math.floor(x0 / cel) * cel + cel; g < x1 - 0.05; g += cel) if (g > x0 + 0.05) xs.push(g);
      for (g = Math.floor(z0 / cel) * cel + cel; g < z1 - 0.05; g += cel) if (g > z0 + 0.05) zs.push(g);
      xs.push(x1); zs.push(z1);
      for (var i = 0; i < xs.length - 1; i++) for (var j = 0; j < zs.length - 1; j++)
        out.push({ x: (xs[i] + xs[i + 1]) / 2, z: (zs[j] + zs[j + 1]) / 2, y: c.y, w: xs[i + 1] - xs[i], d: zs[j + 1] - zs[j], h: c.h, a: 0, cor: c.cor, cat: c.cat });
    });
    return out;
  }

  /* ---------- paredes ---------- */
  /* segmento: { x1, z1, x2, z2, y0, y1, esp, cor, id } → linha (ângulo, deslocamento) + intervalo [t0, t1] */
  function linhaDoSegmento(s) {
    var dx = s.x2 - s.x1, dz = s.z2 - s.z1, comp = Math.hypot(dx, dz);
    var a = Math.atan2(dz, dx); a = a % Math.PI; if (a < 0) a += Math.PI; if (Math.abs(a - Math.PI) < 0.004) a = 0;
    if (Math.abs(a) < 0.004) a = 0; if (Math.abs(a - Math.PI / 2) < 0.004) a = Math.PI / 2;
    var ux = Math.cos(a), uz = Math.sin(a), nx = -uz, nz = ux;
    var ta = s.x1 * ux + s.z1 * uz, tb = s.x2 * ux + s.z2 * uz;
    return { a: a, ux: ux, uz: uz, nx: nx, nz: nz, off: ((s.x1 + s.x2) / 2) * nx + ((s.z1 + s.z2) / 2) * nz, t0: Math.min(ta, tb), t1: Math.max(ta, tb), comp: comp };
  }
  function caixaDaLinha(L, t0, t1, y0, y1, esp, cor, cat) {
    var tm = (t0 + t1) / 2;
    return normAng({ x: L.ux * tm + L.nx * L.off, z: L.uz * tm + L.nz * L.off, y: y0, w: t1 - t0, d: esp, h: y1 - y0, a: L.a, cor: cor, cat: cat == null ? CAT.parede : cat });
  }
  /* agrupa segmentos por linha (mesmo ângulo e deslocamento a menos de 6 cm) */
  function agruparPorLinha(segs) {
    var itens = segs.map(function (s) { return { s: s, L: linhaDoSegmento(s) }; }).filter(function (i) { return i.L.comp > 0.02; });
    itens.sort(function (p, q) { return (p.L.a - q.L.a) || (p.L.off - q.L.off); });
    var grupos = [], at = null;
    itens.forEach(function (i) {
      if (at && Math.abs(i.L.a - at.a) < 0.006 && Math.abs(i.L.off - at.offUlt) < 0.06) { at.itens.push(i); at.offUlt = i.L.off; }
      else { at = { a: i.L.a, offUlt: i.L.off, itens: [i] }; grupos.push(at); }
    });
    return grupos;
  }
  /* PERTO: cada parede com os vãos das portas/janelas presas a ela; depois funde pedaços colados iguais */
  function paredesPerto(segs, vaosPorParede) {
    var out = [];
    agruparPorLinha(segs).forEach(function (g) {
      var L0 = g.itens[0].L, pecas = [];
      g.itens.forEach(function (i) {
        var s = i.s, L = i.L, rets = [{ t0: L.t0, t1: L.t1, y0: s.y0, y1: s.y1 }];
        (vaosPorParede[s.id] || []).forEach(function (v) {
          var tc = v.x * L.ux + v.z * L.uz, va = tc - v.larg / 2, vb = tc + v.larg / 2, novo = [];
          rets.forEach(function (r) {
            var a = Math.max(r.t0, va), b = Math.min(r.t1, vb), c = Math.max(r.y0, v.y0), d = Math.min(r.y1, v.y1);
            if (b - a < EPS || d - c < EPS) { novo.push(r); return; }
            if (a - r.t0 > EPS) novo.push({ t0: r.t0, t1: a, y0: r.y0, y1: r.y1 });
            if (r.t1 - b > EPS) novo.push({ t0: b, t1: r.t1, y0: r.y0, y1: r.y1 });
            if (c - r.y0 > EPS) novo.push({ t0: a, t1: b, y0: r.y0, y1: c });
            if (r.y1 - d > EPS) novo.push({ t0: a, t1: b, y0: d, y1: r.y1 });
          });
          rets = novo;
        });
        rets.forEach(function (r) { r.esp = s.esp; r.cor = s.cor; pecas.push(r); });
      });
      /* funde ao longo da linha os pedaços com a mesma faixa de altura, espessura e cor */
      var porFaixa = {};
      pecas.forEach(function (p) { var k = Math.round(p.y0 * 100) + '_' + Math.round(p.y1 * 100) + '_' + Math.round(p.esp * 100) + '_' + p.cor; (porFaixa[k] = porFaixa[k] || []).push(p); });
      Object.keys(porFaixa).forEach(function (k) {
        var l = porFaixa[k].sort(function (p, q) { return p.t0 - q.t0; }), at = null;
        l.forEach(function (p) {
          if (at && p.t0 <= at.t1 + 0.02) at.t1 = Math.max(at.t1, p.t1);
          else { if (at) out.push(caixaDaLinha(L0, at.t0, at.t1, at.y0, at.y1, at.esp, at.cor)); at = { t0: p.t0, t1: p.t1, y0: p.y0, y1: p.y1, esp: p.esp, cor: p.cor }; }
        });
        if (at) out.push(caixaDaLinha(L0, at.t0, at.t1, at.y0, at.y1, at.esp, at.cor));
      });
    });
    return out;
  }
  /* LONGE: perfil de cada linha — une as faixas de altura (fecha janelas e vãos de porta) e junta os trechos vizinhos de mesmo perfil */
  function paredesLonge(segs, opc) {
    var fechaY = opc && opc.fechaY != null ? opc.fechaY : 1.7, fechaT = opc && opc.fechaT != null ? opc.fechaT : 2.6, out = [];
    agruparPorLinha(segs).forEach(function (g) {
      var L0 = g.itens[0].L, cortes = [], esp = 0, corCont = {}, cor = null, corMax = 0;
      g.itens.forEach(function (i) {
        cortes.push(i.L.t0, i.L.t1); esp = Math.max(esp, i.s.esp);
        var peso = (i.L.t1 - i.L.t0) * (i.s.y1 - i.s.y0); corCont[i.s.cor] = (corCont[i.s.cor] || 0) + peso; if (corCont[i.s.cor] > corMax) { corMax = corCont[i.s.cor]; cor = i.s.cor; }
      });
      cortes.sort(function (a, b) { return a - b; });
      var ts = [cortes[0]]; cortes.forEach(function (t) { if (t - ts[ts.length - 1] > 0.02) ts.push(t); });
      var trechos = [];
      for (var k = 0; k < ts.length - 1; k++) {
        var a = ts[k], b = ts[k + 1], meio = (a + b) / 2, faixas = [];
        g.itens.forEach(function (i) { if (i.L.t0 <= meio && i.L.t1 >= meio) faixas.push([i.s.y0, i.s.y1]); });
        faixas.sort(function (p, q) { return p[0] - q[0]; });
        var un = [];
        faixas.forEach(function (f) { var u = un[un.length - 1]; if (u && f[0] <= u[1] + fechaY) u[1] = Math.max(u[1], f[1]); else un.push([f[0], f[1]]); });
        trechos.push({ t0: a, t1: b, f: un });
      }
      /* vão curto sem parede (porta solta) entre dois trechos com parede: herda o perfil do vizinho mais baixo */
      for (var q = 1; q < trechos.length - 1; q++) {
        var tr = trechos[q];
        if (!tr.f.length && tr.t1 - tr.t0 <= fechaT && trechos[q - 1].f.length && trechos[q + 1].f.length) tr.f = trechos[q - 1].f.map(function (f) { return [f[0], f[1]]; });
      }
      var chave = function (f) { return f.map(function (x) { return Math.round(x[0] * 10) + ':' + Math.round(x[1] * 10); }).join(','); };
      var at = null;
      var fecha = function () { if (at) at.f.forEach(function (f) { if (f[1] - f[0] > 0.05 && at.t1 - at.t0 > 0.05) out.push(caixaDaLinha(L0, at.t0, at.t1, f[0], f[1], esp, cor)); }); };
      trechos.forEach(function (tr) {
        if (at && tr.f.length && chave(tr.f) === at.k && tr.t0 <= at.t1 + 0.03) { at.t1 = tr.t1; return; }
        fecha(); at = tr.f.length ? { t0: tr.t0, t1: tr.t1, f: tr.f, k: chave(tr.f) } : null;
      });
      fecha();
    });
    return out;
  }
  /* EXTREMO: fica só com as caixas-parede que são a primeira coisa atingida por raios vindos de fora nas 4 direções (as de fora) */
  function soParedesDeFora(caixas, passo) {
    passo = passo || 0.5;
    var ps = caixas.filter(function (c) { return c.a === 0; }), outras = caixas.filter(function (c) { return c.a !== 0; });
    if (ps.length < 5) return caixas;
    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    ps.forEach(function (c) { minX = Math.min(minX, c.x - c.w / 2); maxX = Math.max(maxX, c.x + c.w / 2); minZ = Math.min(minZ, c.z - c.d / 2); maxZ = Math.max(maxZ, c.z + c.d / 2); });
    var visto = new Array(ps.length).fill(0), i, v;
    /* raios ao longo de x (para cada z) e ao longo de z (para cada x); por faixa de altura (a cada 1,5 m) para pegar recuos entre andares */
    var topo = 0; ps.forEach(function (c) { topo = Math.max(topo, c.y + c.h); });
    for (var y = 0.6; y < topo; y += 1.5) {
      var vivos = []; ps.forEach(function (c, k) { if (c.y <= y && c.y + c.h >= y) vivos.push(k); });
      for (v = minZ + passo / 2; v < maxZ; v += passo) {
        var pri = -1, ult = -1, px = Infinity, ux = -Infinity;
        for (i = 0; i < vivos.length; i++) { var c = ps[vivos[i]]; if (c.z - c.d / 2 <= v && c.z + c.d / 2 >= v) { if (c.x - c.w / 2 < px) { px = c.x - c.w / 2; pri = vivos[i]; } if (c.x + c.w / 2 > ux) { ux = c.x + c.w / 2; ult = vivos[i]; } } }
        if (pri >= 0) { visto[pri]++; visto[ult]++; }
      }
      for (v = minX + passo / 2; v < maxX; v += passo) {
        var pr2 = -1, ul2 = -1, pz = Infinity, uz = -Infinity;
        for (i = 0; i < vivos.length; i++) { var c2 = ps[vivos[i]]; if (c2.x - c2.w / 2 <= v && c2.x + c2.w / 2 >= v) { if (c2.z - c2.d / 2 < pz) { pz = c2.z - c2.d / 2; pr2 = vivos[i]; } if (c2.z + c2.d / 2 > uz) { uz = c2.z + c2.d / 2; ul2 = vivos[i]; } } }
        if (pr2 >= 0) { visto[pr2]++; visto[ul2]++; }
      }
    }
    /* parede "de fora" = atingida de frente ao longo de boa parte do comprimento (não só de raspão pela ponta) */
    return ps.filter(function (c, k) { var comp = Math.max(c.w, c.d), faixas = Math.max(1, Math.ceil(c.h / 1.5)); return visto[k] >= Math.max(2, 0.35 * (comp / passo) * Math.min(faixas, 2)); }).concat(outras);
  }

  /* ---------- salas ---------- */
  /* [343ª] "podendo selecionar uma região (com uma caixa de teste por áreas, salas, mesa de um corredor, etc)" — as salas saem do próprio mapa:
   * em cada andar, as paredes (perfil "longe": vãos de porta já fechados) são pintadas numa grade de 25 cm; o que o lado de fora não alcança e
   * fica ligado entre si é uma sala (≥ 3 m²). Sai o retângulo envolvente, a área e o centro. */
  function detectarSalas(paredes, andares, nomePredio) {
    var ps = paredes.filter(function (c) { return c.cat === CAT.parede || c.cat === CAT.paredeInterna; }), out = [];
    if (ps.length < 4) return out;
    var G = 0.25, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    ps.forEach(function (c) { var rx = (Math.abs(Math.cos(c.a)) * c.w + Math.abs(Math.sin(c.a)) * c.d) / 2, rz = (Math.abs(Math.sin(c.a)) * c.w + Math.abs(Math.cos(c.a)) * c.d) / 2; minX = Math.min(minX, c.x - rx); maxX = Math.max(maxX, c.x + rx); minZ = Math.min(minZ, c.z - rz); maxZ = Math.max(maxZ, c.z + rz); });
    minX -= 1; minZ -= 1; maxX += 1; maxZ += 1;
    var nx = Math.ceil((maxX - minX) / G), nz = Math.ceil((maxZ - minZ) / G); if (nx * nz > 4000000 || nx < 4 || nz < 4) return out;
    andares.forEach(function (an) {
      var corte = an.y + 1.2, g = new Uint8Array(nx * nz), i, k;   /* 0 livre, 1 parede, 2 fora, 3+ sala */
      ps.forEach(function (c) {
        if (c.y > corte || c.y + c.h < corte) return;
        var ca = Math.cos(c.a), sa = Math.sin(c.a), hw = c.w / 2 + G * 0.5, hd = Math.max(c.d / 2, G * 0.6), rx = Math.abs(ca) * hw + Math.abs(sa) * hd, rz = Math.abs(sa) * hw + Math.abs(ca) * hd;
        var i0 = Math.max(0, Math.floor((c.x - rx - minX) / G)), i1 = Math.min(nx - 1, Math.ceil((c.x + rx - minX) / G)), j0 = Math.max(0, Math.floor((c.z - rz - minZ) / G)), j1 = Math.min(nz - 1, Math.ceil((c.z + rz - minZ) / G));
        for (var j = j0; j <= j1; j++) for (var ii = i0; ii <= i1; ii++) { var px = minX + (ii + 0.5) * G - c.x, pz = minZ + (j + 0.5) * G - c.z, u = px * ca + pz * sa, v = -px * sa + pz * ca; if (Math.abs(u) <= hw && Math.abs(v) <= hd) g[j * nx + ii] = 1; }
      });
      var encher = function (ini, marca) {   /* preenchimento por pilha; devolve { n, caixa, soma } */
        var pilha = [ini], n = 0, bx0 = nx, bx1 = 0, bz0 = nz, bz1 = 0, sx = 0, sz = 0; g[ini] = marca;
        while (pilha.length) {
          var q = pilha.pop(), qi = q % nx, qj = (q - qi) / nx; n++; sx += qi; sz += qj; if (qi < bx0) bx0 = qi; if (qi > bx1) bx1 = qi; if (qj < bz0) bz0 = qj; if (qj > bz1) bz1 = qj;
          if (qi > 0 && g[q - 1] === 0) { g[q - 1] = marca; pilha.push(q - 1); } if (qi < nx - 1 && g[q + 1] === 0) { g[q + 1] = marca; pilha.push(q + 1); }
          if (qj > 0 && g[q - nx] === 0) { g[q - nx] = marca; pilha.push(q - nx); } if (qj < nz - 1 && g[q + nx] === 0) { g[q + nx] = marca; pilha.push(q + nx); }
        }
        return { n: n, bx0: bx0, bx1: bx1, bz0: bz0, bz1: bz1, sx: sx / n, sz: sz / n };
      };
      if (g[0] === 0) encher(0, 2);
      var doAndar = [];
      for (k = 0; k < g.length; k++) if (g[k] === 0) {
        var r = encher(k, 3), area = r.n * G * G; if (area < 3) continue;
        doAndar.push({ predio: nomePredio, andar: an.nome, y: an.y, x: r3(minX + (r.sx + 0.5) * G), z: r3(minZ + (r.sz + 0.5) * G), lim: [r3(minX + r.bx0 * G), r3(minZ + r.bz0 * G), r3(minX + (r.bx1 + 1) * G), r3(minZ + (r.bz1 + 1) * G)], area: Math.round(area * 10) / 10, auto: true });
      }
      doAndar.sort(function (a, b) { return (a.lim[1] - b.lim[1]) || (a.lim[0] - b.lim[0]); });
      doAndar.forEach(function (sl, n) { sl.nome = 'Sala ' + (n + 1); out.push(sl); });
    });
    return out;
  }

  /* ---------- dispositivos ---------- */
  var TIPOS_DISP = [
    ['projetor', /projetor|datashow|data-show/], ['impressora', /impressora|multifuncional|plotter|scanner|copiadora/], ['notebook', /notebook|laptop/],
    ['nobreak', /nobreak|no-break|^ups$|estabilizador/], ['rack', /^rack|[-_ ]rack/], ['switch', /switch/], ['roteador', /roteador|router|access[-_ ]?point|ponto-?de-?acesso|wifi|wi-fi|^ap$|^ap[-_ ]/], ['servidor', /servidor|server|^storage/],
    ['telefone', /telefone|voip|ramal/], ['camera', /camera|cftv/], ['monitor', /monitor|^tv$|^tv[-_ ]|televis/],
    ['pc', /^pc$|^pc[-_ ]|computador|desktop|gabinete|workstation|all-?in-?one|^cpu$/]
  ];
  var CLASSE_APP = { desktop: 'pc', notebook: 'notebook', monitor: 'monitor', impressora: 'impressora', infra: 'outro' };
  function tipoDeDispositivo(o) {
    var t = semAcento(o.tipo), i;
    if (/^monitor_cftv/.test(t)) return 'monitor';
    for (i = 0; i < TIPOS_DISP.length; i++) if (TIPOS_DISP[i][1].test(t)) return TIPOS_DISP[i][0];
    /* dentro do app: a classe que o sistema de PCs/rede dá ao tipo (pc_escritorio → desktop, catraca → infra…) */
    try { var cl = raiz.PCSim && raiz.PCSim.classeDe && raiz.PCSim.classeDe(o.tipo); if (cl && CLASSE_APP[cl]) return CLASSE_APP[cl]; } catch (e) { /* segue pelas outras pistas */ }
    if (o.pc && typeof o.pc === 'object' && o.pc.rede) return 'pc';
    if (o.rede && typeof o.rede === 'object' && (o.rede.ip || o.rede.mac)) return 'outro';
    return null;
  }
  /* fora do app (extensão convertendo a exportação do app) não há PCSim nem PrinterEngine: as mesmas contas deles, para o MAC e o nome na
   * rede saírem iguais dos dois lados (PCSim.redeDe em js/pc/pc-sistema.js; PrinterEngine.rede em js/core/PrinterEngine.js) */
  function hashId(id, mult) { var h = 0, t = String(id), i; for (i = 0; i < t.length; i++) h = (Math.imul(h, mult) + t.charCodeAt(i)) >>> 0; return h; }
  function hx(n) { n = n & 255; return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  function redePcComoNoApp(o) {
    var r = { modo: 'dhcp', hostname: '', ip: '', mascara: '255.255.255.0', gateway: '192.168.1.1', dns: '10.0.0.1' }, g = (o.pc && o.pc.rede) || {}, k;
    for (k in g) r[k] = g[k];
    if (!r.hostname) r.hostname = String(o.nome || o.tipo || 'PC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 15) || 'PC';
    var h = hashId(o.id, 31);
    if (!r.mac) r.mac = ['02', hx(h >>> 24), hx(h >>> 16), hx(h >>> 8), hx(h), hx(Math.imul(h, 7))].join(':');
    return r;
  }
  function redeImpressoraComoNoApp(o) {
    var d = o.impressora || {}, h = hashId(o.id, 33);
    return { hostname: String(o.nome || 'IMPRESSORA').replace(/[^A-Za-z0-9]+/g, '-').toUpperCase().slice(0, 15), ip: d.ip, mascara: d.mascara, gateway: d.gateway, mac: '00:1B:A9:' + [hx(h >>> 16), hx(h >>> 8), hx(h)].join(':') };
  }
  /* rede de um objeto SEM alterar o mapa: PC/notebook em obj.pc.rede (padrão DHCP), impressora em obj.impressora, os demais em obj.rede */
  /* [350ª] "Coloquei alguns gabinetes no mapa [...] embora eu não tenha definido nenhum endereço mac, já estava algum ali. Isto não deve
   * acontecer, deve pegar só as informações que foram colocados do objeto. Também estava marcado 'IP por DHCP' como 'sim', sendo que não marquei
   * nada." — antes vinham do simulador (MAC calculado do id, modo DHCP de fábrica). Agora só o que está gravado NO OBJETO: o.rede, o que o
   * usuário configurou no PC (o.pc.rede) ou na impressora (o.impressora.rede) e as concessões do servidor DHCP do mapa (só se o PC pediu IP). */
  function redeDoObjeto(mapa, o, tipo) {
    var r = {}, fontes = [o.rede, o.pc && o.pc.rede, o.impressora && o.impressora.rede, o.impressora].filter(function (x) { return x && typeof x === 'object'; });
    fontes.forEach(function (g) {
      ['ip', 'mac', 'hostname', 'mascara', 'gateway', 'vlan', 'dns'].forEach(function (k) { if ((r[k] == null || r[k] === '') && g[k] != null && g[k] !== '') r[k] = g[k]; });
      if (!r.mascara && (g.netmask || g.mask)) r.mascara = g.netmask || g.mask;
      if (g.dhcp === true || g.modo === 'dhcp') r.dhcp = true;
    });
    if (!r.ip && r.mac && mapa.redeLan && mapa.redeLan.leases && mapa.redeLan.leases[r.mac]) { r.ip = mapa.redeLan.leases[r.mac]; r.dhcp = true; }
    if (r.ip) delete r.dhcp; else if (!r.dhcp) { delete r.mascara; delete r.gateway; delete r.dns; }
    var limpo = {}; Object.keys(r).forEach(function (k) { if (r[k] != null && r[k] !== '' && r[k] !== false) limpo[k] = r[k]; });
    return limpo;
  }

  /* ---------- classificação dos objetos do mapa ---------- */
  var RE_SOME = /^(emenda-calha|pingadeira|medida|cota|seta|linha|traco|luz|luminaria-ponto|ponto-de-luz|texto|abracadeira.*|eletroduto.*|cabo.*|luminaria.*|tomada.*|interruptor.*|disjuntor.*|espelho\d*|caixa_piso\d*)$/;
  var RE_TELHADO = /^(viga-calha|abobada|cupula|cobertura|telha|telhado|laje-cobertura|platibanda|claraboia|domo)/;
  var RE_PAREDE_OBJ = /^(viga-parapeito|parapeito|mureta|muro|peitoril-alvenaria)/;
  /* [346ª] "Coloque na extensão o mapa do app com todos os detalhes e objetos." — versão "completo": só as anotações (medidas, cotas, setas,
   * linhas, textos soltos) saem; luminárias, tomadas, interruptores, eletrodutos, emendas e pingadeiras ficam (1 caixa cada) e a miudeza vai até 2 cm */
  var RE_SOME_COMPLETO = /^(medida|cota|seta|linha|traco|texto)$/;
  /* [358ª] tipos que contam como mesa (agrupar os equipamentos pela mesa em que estão) */
  var RE_MESA358 = /(^|[-_])(mesa|bancada|escrivaninha|estacao[-_]?trabalho|balcao)/;
  function classeDoObjeto(o, completo) {
    var t = semAcento(o.tipo);
    if (t === 'texto3d') return 'rotulo';
    if (completo ? RE_SOME_COMPLETO.test(t) : RE_SOME.test(t)) return 'some';
    if (Math.max(num(o.largura), num(o.profundidade), num(o.altura)) < (completo ? 0.02 : 0.06) && t !== 'texto3d') return 'some'; /* miudeza (menos de 6 cm; 2 cm no completo) */
    if (t === 'piso' || t === 'laje' || t === 'calcada' || t === 'patamar') return 'piso';
    if (/^forro/.test(t)) return 'forro';
    if (RE_TELHADO.test(t)) return 'telhado';
    if (RE_PAREDE_OBJ.test(t)) return 'paredeObj';
    if (t === 'pilar' || t === 'coluna') return 'pilar';
    if (/^viga/.test(t)) return 'viga';
    if (t === 'rampa' || t === 'escada') return 'rampa';
    return 'movel';
  }

  /* ---------- geração ---------- */
  /* [350ª] pedido: "Verificar o z-fighting ao gerar os mapas Navegável, Extremo e Completo; também um teste de z-fighting na geração dos mapas
     do Modo simples." Duas caixas cujas faces de MESMO sentido ficam no mesmo plano (diferença < 1 mm) e se sobrepõem em área piscam no
     visualizador (o depth buffer não sabe qual desenhar: z-fighting). Na geração, as faces de todas as caixas sem giro (a = 0; as giradas e
     inclinadas raramente coincidem) são agrupadas pelo plano (eixo + coordenada em mm); em cada grupo, pares do mesmo sentido que se
     sobrepõem são corrigidos recuando a face da caixa MENOR 2 mm para dentro dela (ou, se ela for fina demais, deslocando a caixa toda 2 mm).
     O resultado vai em estatisticas.zFighting = { achados, corrigidos } e a janela do Mapa simples mostra. */
  function semZFighting(lista, zf, soContar) {
    var EPS = 0.001, REC = 0.002, faces = {}, n = 0;
    lista.forEach(function (c, i) {
      if (c.inc || Math.abs(c.a || 0) > 1e-4) return;
      var x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2, y0 = c.y, y1 = c.y + c.h;
      [['x', -1, x0, z0, z1, y0, y1], ['x', 1, x1, z0, z1, y0, y1], ['z', -1, z0, x0, x1, y0, y1], ['z', 1, z1, x0, x1, y0, y1], ['y', -1, y0, x0, x1, z0, z1], ['y', 1, y1, x0, x1, z0, z1]].forEach(function (f) {
        var k = f[0] + f[1] + ':' + Math.round(f[2] / EPS); (faces[k] = faces[k] || []).push({ c: c, f: f });
      });
    });
    Object.keys(faces).forEach(function (k) {
      var L = faces[k]; if (L.length < 2) return;
      for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
        var A = L[i], B = L[j]; if (A.c === B.c) continue;
        var ou = Math.min(A.f[4], B.f[4]) - Math.max(A.f[3], B.f[3]), ov = Math.min(A.f[6], B.f[6]) - Math.max(A.f[5], B.f[5]);
        if (ou <= 0.005 || ov <= 0.005) continue;
        n++; if (soContar) continue;
        var aA = (A.f[4] - A.f[3]) * (A.f[6] - A.f[5]), aB = (B.f[4] - B.f[3]) * (B.f[6] - B.f[5]), m = aA <= aB ? A : B, c = m.c, ax = m.f[0], sg = m.f[1];
        var dim = ax === 'x' ? 'w' : ax === 'z' ? 'd' : 'h', cen = ax === 'y' ? null : ax;
        var kf = ax + sg; c._zf350 = c._zf350 || {}; if (c._zf350[kf]) continue; c._zf350[kf] = true;
        if (c[dim] > REC * 3) { c[dim] -= REC; if (cen) c[cen] -= sg * REC / 2; else if (sg < 0) c.y += REC; }
        else { if (cen) c[cen] -= sg * REC; else c.y -= sg * REC; }
        if (zf) zf.corrigidos++;
      }
    });
    lista.forEach(function (c) { delete c._zf350; });
    return n;
  }

  function gerar(mapa, opc) {
    var zf350 = { achados: 0, corrigidos: 0, restantes: 0 };
    opc = opc || {};
    var modo = opc.modo === 'extremo' ? 'extremo' : opc.modo === 'completo' ? 'completo' : 'navegavel', completo = modo === 'completo';
    /* [346ª] completo = navegável com TUDO no nível de perto (raio de detalhe que cobre o mapa inteiro) */
    var pecas = completo && opc.pecas ? opc.pecas : null;   /* [347ª] peças do 3D do app (versão "como está"), ver js/mapa-como-esta.js */
    var raio = completo ? 100000 : num(opc.raioDetalhe, 20), cel = num(opc.celula, 10), altPiso = num(mapa.alturaPiso, 2.8);
    var camada = leitorDeCamadas(mapa), predios = {}, ordemPredios = [];
    var predio = function (layerId) {
      var c = camada(layerId), p = predios[c.predioId];
      if (!p) { p = predios[c.predioId] = { id: c.predioId, nome: c.predio, segs: [], perto: [], pisos: [], telhado: [], forro: [], pilares: [], vigas: [], moveis: [], rampas: [], aberturas: [], nParedes: 0, nObjetos: 0 }; ordemPredios.push(p); }
      return p;
    };
    var paleta = [], idxCor = {};
    var cor = function (hex) { if (idxCor[hex] == null) { idxCor[hex] = paleta.length; paleta.push(hex); } return idxCor[hex]; };
    var dispositivos = [], rotulos = [], itensPorId = {};
    (opc.itens || mapa.itens || []).forEach(function (it) { if (it && it.id) itensPorId[it.id] = it; });

    /* paredes */
    var paredePorId = {};
    (mapa.walls || []).forEach(function (w) {
      var p = predio(w.layerId), y0 = num(w.elevacaoBase) + num(w.piso) * altPiso, h = num(w.height, altPiso);
      var c = corDe(w.colorRGB, null) || COR_MATERIAL[w.material] || (w.divisoria ? '#d8d2c2' : COR_PADRAO.parede);
      var s = { id: w.id, x1: num(w.x1), z1: num(w.y1), x2: num(w.x2), z2: num(w.y2), y0: y0, y1: y0 + h, esp: Math.max(0.03, num(w.espessura, 0.15)), cor: c };
      paredePorId[w.id] = s; p.segs.push(s); p.nParedes++;
    });
    /* portas e janelas: vão na parede (se presa) + placa da folha/vidro (só no perto) */
    var vaos = {};
    var todosSegs = Object.keys(paredePorId).map(function (k) { return paredePorId[k]; });
    var paredeSob = function (x, z, y0, alt, ang) {   /* [346ª] parede em que uma porta/janela solta está apoiada */
      var melhor = null, dm = Infinity;
      todosSegs.forEach(function (s) {
        var dx = s.x2 - s.x1, dz = s.z2 - s.z1, L2 = dx * dx + dz * dz; if (L2 < 1e-6) return;
        var t = ((x - s.x1) * dx + (z - s.z1) * dz) / L2; if (t < -0.02 || t > 1.02) return;
        var px = s.x1 + dx * t, pz = s.z1 + dz * t, d = Math.hypot(x - px, z - pz); if (d > s.esp / 2 + 0.12) return;
        if (!(y0 < s.y1 - 0.05 && y0 + alt > s.y0 + 0.05)) return;
        var da = Math.abs(Math.sin(Math.atan2(dz, dx) - ang)); if (da > 0.3) return;
        if (d < dm) { dm = d; melhor = s; }
      });
      return melhor;
    };
    var abertura = function (e, ehPorta) {
      var p = predio(e.layerId), larg = Math.max(0.2, num(e.largura, 0.8)), alt = Math.max(0.2, num(e.altura, 2.1));
      var y0 = num(e.alturaPeitoril) + num(e.elevacaoBase) + num(e.piso) * altPiso;
      var par = e.parentWallId && paredePorId[e.parentWallId], ang = num(e.angulo);
      /* [346ª] "No mapa 'IF-mapa.json' [...] a porta 'Porta.001' (do 2º andar) não é representada. A versão navegável deve preservar a
       * representação das portas e paredes." — a Porta.001 é uma porta SOLTA (sem parentWallId) posta em cima da parede, e aberta: a porta
       * solta e aberta saía do mapa simples ("passagem livre") e a parede, que não sabia da porta, ficava inteira por cima do vão. No térreo
       * parecia certo só porque ali não há parede atrás. Agora a porta solta procura a parede em que está (mesmo alinhamento, dentro da
       * espessura, alturas que se cruzam) e corta o vão nela; aberta, a folha é desenhada aberta (girada 90° na dobradiça). */
      if (!par && !e.parentWallId) par = paredeSob(num(e.x), num(e.y), y0, alt, ang);
      /* [347ª] posição e ângulo como o 3D (Mapping.resolveDoorWindowPos): ao longo da parede pela posAoLongoDaParede e com o anguloExtra */
      var ex = num(e.x), ez = num(e.y);
      if (par && e.parentWallId && e.posAoLongoDaParede != null) { var pdx = par.x2 - par.x1, pdz = par.z2 - par.z1, pL = Math.hypot(pdx, pdz); if (pL > 1e-9) { var pt = Math.max(0, Math.min(pL, num(e.posAoLongoDaParede))); ex = par.x1 + pdx / pL * pt; ez = par.z1 + pdz / pL * pt; } }
      if (par) { (vaos[par.id] = vaos[par.id] || []).push({ x: ex, z: ez, larg: larg, y0: y0, y1: y0 + alt }); ang = Math.atan2(par.z2 - par.z1, par.x2 - par.x1) + (e.parentWallId ? num(e.anguloExtra) : 0); }
      var cor = ehPorta ? corDe(e.colorRGB, null) || corPorta(e.tipo) : COR_PADRAO.janela, cat = ehPorta ? CAT.porta : CAT.janela;
      /* [347ª] "como está" (peças do 3D do app): a porta/janela é desenhada com as peças de verdade (batente, folha na posição em que está, puxador, vidro) */
      var pp = pecas && pecas[(ehPorta ? 'porta:' : 'janela:') + e.id];
      if (pp && pp.length) { pp.forEach(function (c) { p.aberturas.push(normAng({ x: c.x, z: c.z, y: c.y, w: c.w, d: c.d, h: c.h, a: c.a, cor: c.cor, cat: c.vidro ? CAT.janela : cat })); }); return; }
      /* [347ª] "quando a porta for representada e estiver aberta, deve ser com a dobradiça para o lado certo. Algumas portas no mapa 'IF-mapa.json',
       * por exemplo 'Porta.037', 'Porta.039' e 'Porta.010' estão sendo representadas como se a dobradiça fosse para o outro lado." — a folha aberta
       * ficava sempre com a dobradiça na mesma ponta e abrindo para o mesmo lado. Agora segue a MESMA conta do 3D (Engine3D._updateDoorAnimations):
       * dobradiça na ponta de "abertura" (esquerda/direita), abre para o "sentidoAbertura" (frente/trás), no ângulo da porta (anguloAbertura tem
       * prioridade sobre "aberta"; 2 folhas: cada uma na sua ponta, a 2ª com anguloFolha2). */
      var angAb = (e.anguloAbertura != null && e.anguloAbertura !== '') ? num(e.anguloAbertura) : (e.aberta ? 90 : 0);
      var abertaJa = ehPorta && angAb > 25;
      if (abertaJa) {
        var duas = /2f|dupla|_x$/.test(String(e.tipo || '')) || larg >= 1.3 || !!e.ambasFolhas, nf = duas ? 2 : 1, lf = larg / nf, ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
        var hs = e.abertura === 'esquerda' ? -1 : 1, sent = e.sentidoAbertura === 'tras' ? -1 : 1;
        for (var k = 0; k < nf; k++) {
          var sinal = k === 0 ? hs : -hs, phi = (k === 0 ? angAb : (e.anguloFolha2 != null && e.anguloFolha2 !== '' ? num(e.anguloFolha2) : angAb)) * Math.PI / 180;
          var hx = ex + ux * sinal * (larg / 2), hz = ez + uz * sinal * (larg / 2);
          var v0x = -sinal * ux * lf / 2, v0z = -sinal * uz * lf / 2, v1x = nx * sent * lf / 2, v1z = nz * sent * lf / 2;
          var cx = hx + Math.cos(phi) * v0x + Math.sin(phi) * v1x, cz = hz + Math.cos(phi) * v0z + Math.sin(phi) * v1z;
          p.aberturas.push(normAng({ x: cx, z: cz, y: y0, w: lf, d: 0.045, h: alt, a: Math.atan2(cz - hz, cx - hx), cor: cor, cat: cat }));
        }
        return;
      }
      p.aberturas.push(normAng({ x: ex, z: ez, y: y0, w: larg, d: ehPorta ? 0.045 : 0.03, h: alt, a: ang, cor: cor, cat: cat }));
    };
    (mapa.portas || []).forEach(function (e) { abertura(e, true); });
    (mapa.janelas || []).forEach(function (e) { abertura(e, false); });

    /* objetos */
    var objPorId = {}; (mapa.objects || []).forEach(function (o) { if (o && o.id) objPorId[o.id] = o; });
    /* [358ª] "Deve ser possível ocultar objetos nas salas de um jeito mais criterioso [...] em uma sala, pode se ter computadores, mesas e um
     * rack. Deve ser possível deixar visível só o rack." — opc.ocultarIds: ids dos objetos que não entram no mapa gerado (o 🧩 Construtor de
     * extensões calcula a lista pelas regras de cada sala: grupos e objetos, como as camadas) */
    var ocultarIds = {}; (Array.isArray(opc.ocultarIds) ? opc.ocultarIds : []).forEach(function (id) { ocultarIds[id] = 1; });
    /* [358ª] "mesmo tendo uma mesa do lado da outra a 0m de distância uma da outra, poder defini-las como separadas" — as mesas do mapa saem
     * na lista `mesas` (retângulo girado de cada uma) para o assistente agrupar os equipamentos pela mesa em que estão, e não só pela distância */
    var mesas = [];
    (mapa.objects || []).forEach(function (o) {
      if (ocultarIds[o.id]) return;
      var p = predio(o.layerId); p.nObjetos++;
      if (RE_MESA358.test(semAcento(o.tipo)) && !tipoDeDispositivo(o)) { var am = num(o.angulo); mesas.push({ id: o.id, nome: o.nome || '', x: r3(num(o.x)), z: r3(num(o.y)), y: r3(num(o.elevacao) + num(o.piso) * altPiso), l: r3(num(o.largura, 1.2)), p: r3(num(o.profundidade, 0.6)), a: r3(num(o.altura, 0.75)), ang: r3(am) }); }
      var tipoDisp = tipoDeDispositivo(o);
      if (tipoDisp) {
        var pats = (o.itemIds || []).map(function (id) { return itensPorId[id]; }).filter(Boolean);
        var d = { id: o.id, tipo: tipoDisp, nome: o.nome || tipoDisp, predio: p.nome, x: r3(num(o.x)), y: r3(num(o.elevacao) + num(o.piso) * altPiso), z: r3(num(o.y)), ang: r3(num(o.angulo)), l: r3(num(o.largura, 0.4)), p: r3(num(o.profundidade, 0.4)), a: r3(num(o.altura, 0.4)) };
        var rede = redeDoObjeto(mapa, o, tipoDisp); if (Object.keys(rede).length) d.rede = rede;
        if (pats.length) { d.patrimonio = pats.map(function (it) { return it.patrimonio; }).filter(Boolean).join(', '); if (pats[0].descricao) d.descricao = pats[0].descricao; }
        else if (o.patrimonio) d.patrimonio = String(o.patrimonio);
        ['modelo', 'marca', 'serie', 'obs'].forEach(function (k) { if (typeof o[k] === 'string' && o[k]) d[k] = o[k]; });
        if (o.rackId) { var rk = objPorId[o.rackId]; d.ligacao = { rack: rk ? (rk.nome || 'Rack') : String(o.rackId) }; if (o.rackU != null) d.ligacao.u = String(o.rackU); }
        d._pred = p; dispositivos.push(d); return;
      }
      var cls = classeDoObjeto(o, completo);
      if (cls === 'some') return;
      if (cls === 'rotulo') {
        var tx = o.texto3d && typeof o.texto3d.texto === 'string' ? o.texto3d.texto.trim() : '';
        if (tx && tx.length <= 60) rotulos.push({ texto: tx.split(/\s*\n+/).map(function (q) { return q.trim(); }).filter(Boolean).join(' · '), x: r3(num(o.x)), y: r3(num(o.elevacao)), z: r3(num(o.y)) });
        return;
      }
      /* [347ª] "como está": móveis, equipamentos, pilares e vigas com as peças do 3D do app (cada peça uma caixa, na posição e no giro de verdade) */
      var po = pecas && !(opc.lodCaixaIds && opc.lodCaixaIds[o.id]) && pecas['obj:' + o.id];   /* [363ª, J] 📋 LOD por objeto: "Caixa simples" também no Completo */
      if (po && po.length && (cls === 'movel' || cls === 'pilar' || cls === 'viga')) { var catO = cls === 'pilar' ? CAT.pilar : cls === 'viga' ? CAT.viga : CAT.movel, dest = cls === 'pilar' ? p.pilares : cls === 'viga' ? p.vigas : p.moveis;
        po.forEach(function (c) { dest.push(normAng({ x: c.x, z: c.z, y: c.y, w: c.w, d: c.d, h: c.h, a: c.a, cor: c.cor, cat: c.vidro ? CAT.janela : catO })); }); return; }
      if (cls === 'piso') { p.pisos.push(caixaDeObjeto(o, altPiso, CAT.piso, corDe(o.cor, COR_PADRAO.piso))); return; }
      /* [347ª] "Na versão 'Modo simples', o forro e o telhado estão com z-fighting. No 3D, porém, o forro fica debaixo do telhado e é bem mais
       * fino na dimensão altura." — no 3D o forro modular é uma placa fina (o campo altura do objeto não engrossa a placa); alguns forros do IF
       * têm altura 1 m e a caixa invadia o telhado. Agora a caixa do forro tem a espessura da placa (até 5 cm) a partir da elevação. */
      if (cls === 'forro') { var cf = caixaDeObjeto(o, altPiso, CAT.forro, corDe(o.cor, COR_PADRAO.forro)); cf.h = Math.min(cf.h, 0.05); p.forro.push(cf); return; }
      if (cls === 'telhado') { p.telhado.push(caixaDeObjeto(o, altPiso, CAT.telhado, COR_PADRAO.telhado)); return; }
      if (cls === 'pilar') { p.pilares.push(caixaDeObjeto(o, altPiso, CAT.pilar, corDe(o.cor, COR_PADRAO.pilar))); return; }
      if (cls === 'viga') { p.vigas.push(caixaDeObjeto(o, altPiso, CAT.viga, corDe(o.cor, COR_PADRAO.viga))); return; }
      if (cls === 'paredeObj') {
        var cx = caixaDeObjeto(o, altPiso, CAT.viga, corDe(o.cor, COR_PADRAO.viga)); p.vigas.push(cx);
        /* para o longe ela vale como parede (fecha a fachada): segmento ao longo do lado comprido */
        var ao = cx.w >= cx.d, comp = ao ? cx.w : cx.d, esp = ao ? cx.d : cx.w, a = cx.a + (ao ? 0 : Math.PI / 2), ux = Math.cos(a), uz = Math.sin(a);
        p.segs.push({ id: null, soLonge: true, x1: cx.x - ux * comp / 2, z1: cx.z - uz * comp / 2, x2: cx.x + ux * comp / 2, z2: cx.z + uz * comp / 2, y0: cx.y, y1: cx.y + cx.h, esp: Math.max(0.05, esp), cor: cx.cor });
        return;
      }
      if (cls === 'rampa') {
        var rc = { x: num(o.x), z: num(o.y), y: num(o.elevacao), w: num(o.largura, 1.2), d: num(o.profundidade, 3), h: 0.18, a: num(o.angulo), cor: corDe(o.cor, COR_PADRAO.rampa), cat: CAT.rampa, inc: num(o.alturaEscada, num(o.altura, 1)) };
        p.rampas.push(rc); return;
      }
      if (String(o.tipo) === 'guarda-corpo') { var seg = corrimaoInclinado(o, altPiso); if (seg) { seg.forEach(function (c) { p.moveis.push(c); }); return; } }
      p.moveis.push(caixaDeObjeto(o, altPiso, CAT.movel, corDe(o.cor, COR_PADRAO.movel)));
    });

    /* monta cada prédio */
    var est = { modo: modo, predios: 0, pecasDoMapa: (mapa.walls || []).length + (mapa.objects || []).length + (mapa.portas || []).length + (mapa.janelas || []).length, caixasPerto: 0, caixasLonge: 0, triangulosPerto: 0, triangulosLonge: 0, dispositivos: 0, porPredio: [] };
    var salasDetectadas = [];
    var saidaPredios = [], limG = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, maxY: 0 };
    var codifica = function (c) { var v = [r3(c.x), r3(c.y), r3(c.z), r3(c.w), r3(c.h), r3(c.d), r3(c.a), cor(c.cor), c.cat]; if (c.inc) v.push(r3(c.inc)); return v; };
    ordemPredios.forEach(function (p) {
      var aberto = p.nParedes === 0; /* estrutura aberta (passarela): os pilares contam também de longe */
      var segsPerto = p.segs.filter(function (s) { return !s.soLonge; });
      /* telhado: tudo numa(s) laje(s) — mesma base e altura por faixa de 0,5 m */
      var tel = p.telhado.map(function (c) { return normAng({ x: c.x, z: c.z, y: c.y, w: c.w, d: c.d, h: c.h, a: c.a, cor: c.cor, cat: c.cat }); });
      var faixa = {}; tel.forEach(function (c) { var k = Math.round(c.y * 2); var f = faixa[k] = faixa[k] || { y: Infinity, t: -Infinity }; f.y = Math.min(f.y, c.y); f.t = Math.max(f.t, c.y + c.h); });
      tel.forEach(function (c) { var f = faixa[Math.round(c.y * 2)]; c.y = f.y; c.h = Math.max(0.12, Math.min(0.6, f.t - f.y)); });
      var telhado = fundirRetangulos(tel, 0.35);
      var pisos = fundirRetangulos(p.pisos, 0.06);
      var forro = fundirRetangulos(p.forro, 0.3);
      var longe = paredesLonge(p.segs), perto = [], paredesDoPredio = longe.slice();
      if (modo === 'extremo') {
        longe = soParedesDeFora(longe);
        longe = longe.concat(pisos, telhado);
        if (aberto) longe = longe.concat(p.pilares.filter(function (c) { return c.h >= 2; }));
        longe = longe.concat(p.rampas);
      } else {
        /* [343ª] "Deve ser possível ter algum jeito para ajustar o nível de detalhes do mapa.": as paredes de dentro levam outra categoria, para o
         * visualizador poder ficar só com as de fora (nível 1) sem precisar de outro arquivo */
        var deFora = soParedesDeFora(longe); longe.forEach(function (c) { if (deFora.indexOf(c) < 0) c.cat = CAT.paredeInterna; });
        longe = longe.concat(pisos, telhado, p.rampas);
        if (aberto) longe = longe.concat(p.pilares.filter(function (c) { return c.h >= 2; }));
        perto = paredesPerto(segsPerto, vaos).concat(p.aberturas, pisos, forro, telhado, p.pilares, (pecas ? p.vigas : fundirRetangulos(p.vigas, 0.03)), p.moveis, p.rampas);
      }
      if (!longe.length && !perto.length) return;
      zf350.achados += semZFighting(longe, zf350) + semZFighting(perto, zf350); for (var zv = 0; zv < 3 && (semZFighting(longe, null, true) + semZFighting(perto, null, true)); zv++) { semZFighting(longe, zf350); semZFighting(perto, zf350); } zf350.restantes += semZFighting(longe, null, true) + semZFighting(perto, null, true);   /* [350ª] teste de z-fighting na geração (restantes = conferência depois da correção) */
      /* células */
      var celulas = {}, lim = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, maxY: 0 };
      var poe = function (lista, campo, cortar) {
        (cortar ? cortarNaGrade(lista, cel) : lista).forEach(function (c) {
          var ix = modo === 'extremo' ? 0 : Math.floor(c.x / cel), iz = modo === 'extremo' ? 0 : Math.floor(c.z / cel), k = ix + '_' + iz;
          var ce = celulas[k] = celulas[k] || { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, maxY: 0, perto: [], longe: [] };
          var rx = (Math.abs(Math.cos(c.a)) * c.w + Math.abs(Math.sin(c.a)) * c.d) / 2, rz = (Math.abs(Math.sin(c.a)) * c.w + Math.abs(Math.cos(c.a)) * c.d) / 2;
          ce.minX = Math.min(ce.minX, c.x - rx); ce.maxX = Math.max(ce.maxX, c.x + rx); ce.minZ = Math.min(ce.minZ, c.z - rz); ce.maxZ = Math.max(ce.maxZ, c.z + rz); ce.maxY = Math.max(ce.maxY, c.y + c.h + (c.inc || 0));
          ce[campo].push(codifica(c));
        });
      };
      poe(longe, 'longe', modo !== 'extremo'); poe(perto, 'perto', true);
      var listaCel = Object.keys(celulas).map(function (k) {
        var ce = celulas[k]; lim.minX = Math.min(lim.minX, ce.minX); lim.maxX = Math.max(lim.maxX, ce.maxX); lim.minZ = Math.min(lim.minZ, ce.minZ); lim.maxZ = Math.max(lim.maxZ, ce.maxZ); lim.maxY = Math.max(lim.maxY, ce.maxY);
        var o = { lim: [r3(ce.minX), r3(ce.minZ), r3(ce.maxX), r3(ce.maxZ), r3(ce.maxY)], longe: ce.longe }; if (modo !== 'extremo') o.perto = ce.perto; return o;
      });
      var nP = 0, nL = 0; listaCel.forEach(function (c) { nL += c.longe.length; nP += (c.perto || []).length; });
      /* andares: cotas das lajes de piso (do chão para cima) */
      /* [347ª] "na seção 'Andar à mostra', às vezes, aparece '3º piso', '4º piso', mesmo não tendo isso." — os andares saíam de TODA laje de
       * piso com mais de 6 m² (patamares de escada, lajes de cobertura e pisos empilhados por engano viravam "andares"). Agora um andar é uma
       * cota onde COMEÇAM paredes de pé-direito (≥ 2 m; soma de pelo menos 8 m, ou 5 % das paredes do prédio) SOBRE uma laje de piso (até
       * 0,6 m), e dois andares ficam a pelo menos 2 m um do outro; a laje ajusta a altura exata. Sem paredes (estrutura aberta), valem as lajes como antes. */
      var porBase = [], totParede = 0;
      p.segs.forEach(function (sg) { if (sg.soLonge || sg.y1 - sg.y0 < 2) return; var L = Math.hypot(sg.x2 - sg.x1, sg.z2 - sg.z1); totParede += L;   /* só paredes de pé-direito (≥ 2 m): mureta, platibanda e pano sobre janela não fazem andar */ var g = porBase.filter(function (q) { return Math.abs(q.y - sg.y0) < 0.6; })[0]; if (g) { g.L += L; g.y = Math.min(g.y, sg.y0); } else porBase.push({ y: sg.y0, L: L }); });
      var minL = Math.max(8, totParede * 0.05), cotas = [0];
      porBase.sort(function (a, b) { return b.L - a.L; });
      if (porBase.length) porBase.filter(function (q) { return q.L >= minL; }).forEach(function (q) {
        if (cotas.some(function (v) { return Math.abs(v - q.y) < 2; })) return;   /* dois andares não ficam a menos de 2 m um do outro */
        /* [349ª] prédio com muitos andares e sem laje desenhada: cada andar tem menos de 25 % das paredes do prédio e era rejeitado (só o
           térreo aparecia). Também vale o andar cujas paredes somam pelo menos metade do andar com mais paredes. */
        if (q.y > 0.6 && q.L < totParede * 0.25 && q.L < porBase[0].L * 0.5 && !pisos.some(function (c) { var topo = c.y + c.h; return c.w * c.d > 6 && Math.abs(topo - q.y) < 0.6; })) return;   /* andar de cima: laje de piso embaixo das paredes, ou paredes que são boa parte do prédio (≥ 25 %) */
        var y = q.y; pisos.forEach(function (c) { var topo = c.y + c.h; if (c.w * c.d > 6 && topo <= q.y + 0.05 && topo > q.y - 0.6) y = Math.min(y, topo); });
        y = r3(Math.max(0, y)); if (!cotas.some(function (v) { return Math.abs(v - y) < 2; })) cotas.push(y);
      });
      else pisos.forEach(function (c) { var topo = r3(c.y + c.h); if (c.w * c.d > 6 && !cotas.some(function (v) { return Math.abs(v - topo) < 0.6; })) cotas.push(topo); });
      cotas.sort(function (a, b) { return a - b; });
      /* [349ª] "Certifique-se de que todos os mapas [...] conseguem identificar os andares caso tenham mais do que apenas térreo e piso. Isto
       * deve ser dinâmico na geração dos mapas, para habilitar os botões." — os andares saem das paredes e lajes de CADA prédio (acima); o
       * limite era 6 andares por prédio e passou a 60 (os botões dos visualizadores são montados por esta lista, um por andar). */
      var andares = cotas.slice(0, 60).map(function (y, i) { return { nome: i === 0 ? 'Térreo' : (i + 1) + 'º piso', y: y }; });
      saidaPredios.push({ id: p.id, nome: p.nome, lim: [r3(lim.minX), r3(lim.minZ), r3(lim.maxX), r3(lim.maxZ), r3(lim.maxY)], andares: andares, celulas: listaCel });
      detectarSalas(paredesDoPredio, andares, p.nome).forEach(function (sl) { salasDetectadas.push(sl); });
      limG.minX = Math.min(limG.minX, lim.minX); limG.maxX = Math.max(limG.maxX, lim.maxX); limG.minZ = Math.min(limG.minZ, lim.minZ); limG.maxZ = Math.max(limG.maxZ, lim.maxZ); limG.maxY = Math.max(limG.maxY, lim.maxY);
      est.predios++; est.caixasPerto += nP; est.caixasLonge += nL;
      est.porPredio.push({ nome: p.nome, pecasDoMapa: p.nParedes + p.nObjetos, caixasPerto: nP, caixasLonge: nL, triangulosPerto: nP * 12, triangulosLonge: nL * 12, celulas: listaCel.length });
    });
    est.triangulosPerto = est.caixasPerto * 12; est.triangulosLonge = est.caixasLonge * 12;

    /* dispositivos: andar pelo y; prédio pelo retângulo que contém o ponto (se a camada for "Geral") */
    dispositivos.forEach(function (d) {
      var pr = d._pred; delete d._pred;
      var sp = saidaPredios.filter(function (s) { return s.id === pr.id; })[0] || saidaPredios.filter(function (s) { return d.x >= s.lim[0] && d.x <= s.lim[2] && d.z >= s.lim[1] && d.z <= s.lim[3]; })[0];
      if (sp) { d.predio = sp.nome; var an = sp.andares[0]; sp.andares.forEach(function (a) { if (d.y >= a.y - 0.3) an = a; }); d.andar = an ? an.nome : ''; }
    });
    est.dispositivos = dispositivos.length;
    /* [343ª] salas: as detectadas pelas paredes de cada andar (ver detectarSalas) ganham o nome do cômodo que o usuário nomeou no app, ou do
     * texto 3D curto que estiver dentro delas; sem nome, ficam "Sala 1", "Sala 2"… por andar */
    var nomes = [];
    ((mapa.eletrica && mapa.eletrica.comodos) || []).forEach(function (c) {
      if (!c || !Array.isArray(c.pontos) || c.pontos.length < 3 || !c.rotulo || /^c[oô]modo \d+$/i.test(c.rotulo)) return;
      var sx = 0, sz = 0; c.pontos.forEach(function (pt) { sx += pt[0]; sz += pt[1]; });
      nomes.push({ nome: String(c.rotulo), x: sx / c.pontos.length, z: sz / c.pontos.length, y: c.piso != null && num(c.piso) > 0 ? num(c.piso) * altPiso : null });
    });
    rotulos.forEach(function (r) { if (r.texto && r.texto.length <= 28 && r.y < 9) nomes.push({ nome: r.texto, x: r.x, z: r.z, y: r.y > 0.5 ? r.y : null }); });
    var salas = salasDetectadas;
    nomes.forEach(function (n) {
      var cand = salas.filter(function (sl) { return n.x >= sl.lim[0] && n.x <= sl.lim[2] && n.z >= sl.lim[1] && n.z <= sl.lim[3] && (n.y == null || (n.y >= sl.y - 0.4 && n.y < sl.y + 3.2)); });
      cand.sort(function (a, b) { return a.area - b.area; });
      if (cand[0] && cand[0].auto) { cand[0].nome = n.nome; delete cand[0].auto; }
    });
    dispositivos.forEach(function (d) {
      var sl = salas.filter(function (q) { return q.predio === d.predio && d.x >= q.lim[0] && d.x <= q.lim[2] && d.z >= q.lim[1] && d.z <= q.lim[3] && d.y >= q.y - 0.3 && d.y < q.y + 3.2; }).sort(function (a, b) { return a.area - b.area; })[0];
      if (sl && !d.sala) d.sala = sl.nome;
    });
    /* [349ª] "Deve ser possível ocultar as salas dos prédios na geração dos mapas. Por padrão desabilitado." — opc.ocultarSalas: o mapa sai sem
     * a lista de salas (nomes e limites) e sem as paredes de dentro (categoria 11); ficam a casca do prédio, pisos, andares e dispositivos. */
    if (opc.ocultarSalas) {
      salas = [];
      saidaPredios.forEach(function (p) { (p.celulas || []).forEach(function (ce) { ['perto', 'longe'].forEach(function (k) { if (Array.isArray(ce[k])) ce[k] = ce[k].filter(function (b) { return b[8] !== 11; }); }); }); });
      dispositivos.forEach(function (d) { delete d.sala; });
    }
    /* [349ª] "deve ser possível gerar tudo de acordo com o mapa feito no app" — opc.inventario: os dispositivos cadastrados no app (aba
     * Dispositivos; map.inventarioRede344) entram junto com os equipamentos postos no mapa (mesmo id: fica o cadastro, com o lugar do mapa). */
    /* [350ª] "Deve ser possível ocultar salas específicas. Não somente todas ou nenhuma." — opc.salasOcultas: chaves "prédio|andar|sala" */
    if (Array.isArray(opc.salasOcultas) && opc.salasOcultas.length) { var so = {}; opc.salasOcultas.forEach(function (k) { so[k] = 1; }); salas = salas.filter(function (q) { return !so[q.predio + '|' + q.andar + '|' + q.nome]; }); dispositivos.forEach(function (d) { if (d.sala && !salas.some(function (q) { return q.nome === d.sala && q.predio === d.predio && q.andar === d.andar; })) delete d.sala; }); }
    var invExtra = Array.isArray(opc.inventario) ? opc.inventario : (opc.inventario === true && Array.isArray(mapa.inventarioRede344) ? mapa.inventarioRede344 : null);
    if (invExtra) {
      var porIdD = {}; dispositivos.forEach(function (d) { porIdD[d.id] = d; });
      invExtra.forEach(function (d0) {
        if (!d0 || !d0.id || ocultarIds[d0.id]) return;   /* [358ª] oculto na sala */ var a = porIdD[d0.id], c = JSON.parse(JSON.stringify(d0)); delete c._novo; delete c._doMapa;
        if (a) { ['x', 'y', 'z', 'ang', 'l', 'p', 'a', 'predio', 'andar'].forEach(function (k) { if (a[k] != null) c[k] = a[k]; }); if (a.rede) c.rede = Object.assign({}, a.rede, c.rede || {}); if (!c.sala && a.sala) c.sala = a.sala; dispositivos[dispositivos.indexOf(a)] = c; porIdD[c.id] = c; }
        else { dispositivos.push(c); porIdD[c.id] = c; }
      });
    }
    if (!isFinite(limG.minX)) limG = { minX: -10, minZ: -10, maxX: 10, maxZ: 10, maxY: 3 };
    var cam = mapa.camera3D && isFinite(mapa.camera3D.x) ? { x: r3(mapa.camera3D.x), y: r3(num(mapa.camera3D.y, 1.65)), z: r3(mapa.camera3D.z), yaw: r3(num(mapa.camera3D.yaw)), pitch: r3(num(mapa.camera3D.pitch)) } : null;
    return {
      formato: FORMATO, versao: VERSAO, nome: opc.nome || mapa.nome || 'Mapa', origem: 'catalogacao-itens', geradoEm: new Date().toISOString(),
      modo: modo, raioDetalhe: modo === 'extremo' ? 0 : raio, celula: modo === 'extremo' ? 0 : cel,
      limites: { minX: r3(limG.minX), minZ: r3(limG.minZ), maxX: r3(limG.maxX), maxZ: r3(limG.maxZ), maxY: r3(limG.maxY) },
      categorias: Object.keys(CAT), cores: paleta, camera: cam, alturaPiso: altPiso, qualidade: qualidadeDe(opc), predios: saidaPredios, dispositivos: dispositivos, salas: salas, rotulos: rotulos, mesas: mesas, estatisticas: (function () { try { est.zFighting = zf350; } catch (e) { /* ignora */ } return est; })()
    };
  }

  /* [362ª, lote J] qualidade do mapa gerado (texturas, sombras, efeitos): opc.qualidade ou, dentro do app, Configurações 3D › 🧩 Mapa das
     extensões (qualidadeExt362; padrão: tudo ligado). O visualizador leve lê ms.qualidade. */
  function qualidadeDe(opc) {
    if (opc && opc.qualidade && typeof opc.qualidade === 'object') return { texturas: !!opc.qualidade.texturas, sombras: !!opc.qualidade.sombras, efeitos: !!opc.qualidade.efeitos };
    var c = null; try { c = raiz.MapConfig && raiz.MapConfig._cache && raiz.MapConfig._cache.qualidadeExt362; } catch (e) { c = null; }
    c = c && typeof c === 'object' ? c : {}; return { texturas: c.texturas !== false, sombras: c.sombras !== false, efeitos: c.efeitos !== false };
  }
  /* repete um prédio do mapa simples n vezes (teste de carga: "20 daqueles prédios como na aba 'L'") */
  function repetirPredio(ms, nomePredio, n, colunas) {
    var base = ms.predios.filter(function (p) { return p.nome === nomePredio; })[0] || ms.predios[0];
    if (!base) return ms;
    var lx = base.lim[2] - base.lim[0] + 12, lz = base.lim[3] - base.lim[1] + 12, out = JSON.parse(JSON.stringify(ms)); colunas = colunas || 5;
    out.predios = []; out.rotulos = []; out.salas = []; out.dispositivos = [];
    for (var i = 0; i < n; i++) {
      var dx = (i % colunas) * lx, dz = Math.floor(i / colunas) * lz, p = JSON.parse(JSON.stringify(base));
      p.id = base.id + '_' + i; p.nome = base.nome + ' ' + (i + 1);
      p.lim[0] += dx; p.lim[2] += dx; p.lim[1] += dz; p.lim[3] += dz;
      p.celulas.forEach(function (c) { c.lim[0] += dx; c.lim[2] += dx; c.lim[1] += dz; c.lim[3] += dz; ['perto', 'longe'].forEach(function (k) { (c[k] || []).forEach(function (b) { b[0] = r3(b[0] + dx); b[2] = r3(b[2] + dz); }); }); });
      out.predios.push(p);
      (ms.dispositivos || []).forEach(function (d) { if (d.predio === base.nome) { var e = JSON.parse(JSON.stringify(d)); e.id = d.id + '_' + i; e.predio = p.nome; e.x = r3(e.x + dx); e.z = r3(e.z + dz); out.dispositivos.push(e); } });
    }
    var L = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, maxY: 0 };
    out.predios.forEach(function (p) { L.minX = Math.min(L.minX, p.lim[0]); L.minZ = Math.min(L.minZ, p.lim[1]); L.maxX = Math.max(L.maxX, p.lim[2]); L.maxZ = Math.max(L.maxZ, p.lim[3]); L.maxY = Math.max(L.maxY, p.lim[4]); });
    out.limites = L; out.nome = n + ' × ' + base.nome; out.camera = null;
    var eb = ((ms.estatisticas || {}).porPredio || []).filter(function (e) { return e.nome === base.nome; })[0];
    if (eb) out.estatisticas = { modo: ms.modo, predios: n, pecasDoMapa: eb.pecasDoMapa * n, caixasPerto: eb.caixasPerto * n, caixasLonge: eb.caixasLonge * n, triangulosPerto: eb.triangulosPerto * n, triangulosLonge: eb.triangulosLonge * n, dispositivos: out.dispositivos.length, porPredio: [] };
    return out;
  }

  /* ---------- no app: baixar o mapa aberto ---------- */
  function mapaAberto() {
    try { if (raiz.MapView && raiz.MapView._map) return raiz.MapView._map; } catch (e) { /* sem mapa aberto */ }
    return null;
  }
  /* [343ª] "os botões de 'Baixar navegável' e 'Baixar lowpoly extremo' devem fornecer os .js também para colocar na pasta 'extensao-znuny\mapas'":
   * o mesmo mapa simples embrulhado no arquivo que o visualizador carrega por <script> (if-navegavel.js / if-extremo.js) */
  function comoJs(ms, idProprio) {   /* [349ª] idProprio: outro nome de arquivo/chave (letras minúsculas, números e hífen) — um mapa por instituto */
    var id = idProprio && /^[a-z0-9][a-z0-9-]{0,59}$/.test(idProprio) ? idProprio : (ms.modo === 'extremo' ? 'if-extremo' : ms.modo === 'completo' ? 'if-completo' : 'if-navegavel');
    var texto = '/* extensao-znuny/mapas/' + id + '.js — mapa simples "' + String(ms.nome || '').replace(/\*\//g, '') + '" (versão "' + ms.modo + '"), gerado por MapaSimples342.gerar em ' + ms.geradoEm + '.\n'
      + ' * Copie este arquivo para a pasta extensoes\\extensao-znuny\\mapas (no lugar do que está lá) e recarregue a extensão. Arquivo gerado — não editar à mão. */\n'
      + 'window.MAPAS_EMBUTIDOS342 = window.MAPAS_EMBUTIDOS342 || {};\nwindow.MAPAS_EMBUTIDOS342[\'' + id + '\'] = ' + jsonParaJs(ms) + ';\n';
    return { nome: id + '.js', id: id, texto: texto };
  }
  /* [346ª] "Garanta que o .js do mapa da extensão esteja otimizado para o formato e os objetos dele." — o mapa vai como JSON.parse('…') em vez
   * de um literal de objeto: para dados grandes (> 10 kB) o V8 lê JSON bem mais depressa que JavaScript (o analisador de JSON é mais simples
   * que o de JS — v8.dev/blog/cost-of-javascript-2019). As caixas já são listas de números (12 triângulos cada) e as cores uma paleta. */
  function jsonParaJs(ms) {
    var j = JSON.stringify(ms).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\/script/gi, '<\\/script');
    return "JSON.parse('" + j + "')";
  }
  function baixar(modo, mapa) {
    mapa = mapa || mapaAberto();
    if (!mapa) { if (raiz.Utils && raiz.Utils.toast) raiz.Utils.toast('Abra um mapa antes de exportar o mapa simples.'); return null; }
    var ms = gerar(mapa, { modo: modo, itens: raiz.__itensMapaSimples342 || undefined });
    var nome = semAcento(mapa.nome || 'mapa').replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'mapa';
    var blob = new Blob([JSON.stringify(ms)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome + '-simples-' + ms.modo + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return ms;
  }

  var API = { FORMATO: FORMATO, VERSAO: VERSAO, CAT: CAT, gerar: gerar, baixar: baixar, comoJs: comoJs, jsonParaJs: jsonParaJs, repetirPredio: repetirPredio, mapaAberto: mapaAberto,
    _fundirRetangulos: fundirRetangulos, _paredesLonge: paredesLonge, _paredesPerto: paredesPerto, _soParedesDeFora: soParedesDeFora, _tipoDeDispositivo: tipoDeDispositivo, _classeDoObjeto: classeDoObjeto, _ehMesa: function (o) { return RE_MESA358.test(semAcento(o && o.tipo)); } };
  raiz.MapaSimples342 = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
