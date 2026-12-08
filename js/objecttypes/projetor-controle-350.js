/* ============================================================================================================================================
 * js/objecttypes/projetor-controle-350.js — [350ª rodada] PROJETOR FUNCIONANDO (imagem na parede/tela, menu na imagem, entradas) E CONTROLE
 * REMOTO DETALHADO (objeto 'controle-projetor' + janela do controle) — window.ProjetorControle350
 *
 * Pedido literal (resumo): "Projetor: haste no teto; pode ser invertido; funcionamento real: ligar, 'sem sinal', entradas HDMI/VGA, projeção
 * com luz; sistema e controles; vários modelos; controle remoto detalhado: pilhas, botões de borracha, interação ao aproximar da tela."
 *
 * Causa: o projetor era só um modelo (corpo, lente, um feixe translúcido fixo de 3,2 m); não projetava nada, não tinha entradas nem menu, e
 * não havia propriedades nem controle.
 *
 * O que faz:
 *   • PROJEÇÃO: com o projetor ligado, um raio sai da lente na direção do feixe; onde ele bate (parede, quadro, tela de projeção abaixada)
 *     aparece a imagem — largura = distância ÷ razão de projeção do modelo, proporção do modelo (4:3, 16:10) —, desenhada como luz (não depende
 *     da iluminação da cena). Ao ligar: ~3 s de aquecimento com o logotipo; depois a imagem da entrada escolhida: sem cabo ligado, a tela azul
 *     "Sem sinal — HDMI 1" (como os reais) ou o padrão de teste (menu). Desligar tem ~2 s de resfriamento (o LED pisca).
 *   • MENU NA IMAGEM (o "sistema" do projetor): Entrada, Brilho, Keystone, Montagem (mesa/teto, frente/traseira), Padrão de teste, Sair — navegação
 *     pelas setas e OK do controle; Fonte troca a entrada; A/V Mute apaga a imagem; Congelar.
 *   • CONTROLE REMOTO: objeto 'controle-projetor' (corpo, teclas de borracha, botão vermelho de energia, janela do infravermelho, tampa das pilhas
 *     e 2 pilhas AAA). Mirar o controle (ou o projetor) e apertar E "aproxima o controle da tela": abre a janela com o controle desenhado em
 *     tamanho grande, com as mesmas teclas; sem pilhas (ou carga zerada) as teclas não fazem nada; a tampa das pilhas abre na janela.
 *     O controle age sobre o projetor indicado nele (ou o mais perto).
 *   • PROPRIEDADES DO PROJETOR (painel do objeto): modelo, no teto (haste em m), invertido, ligado, entrada, "🎛️ Controle remoto".
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.ProjetorControle350) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = () => window.Projetor;
  const V = () => window.View3D;
  const mapas = () => { const L = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  const objPorId = (id) => { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; };
  const ESTADO = new Map();   /* id → { t0Liga, t0Desliga, menu, sel, congelado, mudo } (só em memória: o que muda na hora) */
  const est = (id) => { let e = ESTADO.get(id); if (!e) { e = { t0Liga: 0, t0Desliga: 0, menu: false, sel: 0, mudo: false, congelado: false, msg: '', tMsg: 0 }; ESTADO.set(id, e); } return e; };

  /* grava obj.projetor nos dois mapas (2D e 3D), reconstrói só o projetor e salva */
  function gravar(id, patch, rebuild) {
    let alvo = null; mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === id); if (o) { o.projetor = Object.assign({}, o.projetor || {}, patch); alvo = alvo || o; } });
    const v = V(); if (rebuild !== false && v && v._engine && v._engine._ready && v._map) { const o = (v._map.objects || []).find((x) => x.id === id); if (o) { try { v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } } }
    try { const m = (V() && V()._map) || (window.MapView && MapView._map); if (V() && V()._saveMap) V()._saveMap('projetor'); else if (window.DB && DB.saveMap && m) DB.saveMap(m); } catch (e) { /* ignora */ }
    return alvo;
  }

  /* ─────────────────────────── imagem projetada ─────────────────────────── */
  const TELAS = new Map();   /* id → { cv, ctx, tex, quad, sig } */
  function desenhar(o, tl) {
    const d = P().dados(o), MD = P().modeloDe(o), e = est(o.id), c = tl.ctx, w = tl.cv.width, h = tl.cv.height, agora = performance.now();
    const ent = (MD.entradas || ['HDMI 1'])[(+d.fonte || 0) % (MD.entradas || ['HDMI 1']).length];
    c.save(); c.clearRect(0, 0, w, h);
    if (e.mudo) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); }
    else if (agora - e.t0Liga < 3000) {   /* aquecendo: logotipo */
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const a = Math.min(1, (agora - e.t0Liga) / 1200); c.globalAlpha = a; c.fillStyle = '#e5e7eb'; c.font = 'bold ' + Math.round(h * 0.12) + 'px Arial'; c.textAlign = 'center'; c.fillText(MD.nome.split(' (')[0], w / 2, h * 0.5); c.font = Math.round(h * 0.05) + 'px Arial'; c.fillText('aquecendo a lâmpada…', w / 2, h * 0.62); c.globalAlpha = 1;
    } else if (d.teste) {   /* padrão de teste (barras e grade) */
      const cores = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f', '#000']; cores.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 8, 0, w / 8 + 1, h * 0.7); });
      c.fillStyle = '#111'; c.fillRect(0, h * 0.7, w, h * 0.3); c.strokeStyle = '#888'; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * w / 16, h * 0.7); c.lineTo(i * w / 16, h); c.stroke(); }
      c.fillStyle = '#fff'; c.font = Math.round(h * 0.05) + 'px Arial'; c.fillText('Padrão de teste — ' + MD.nome.split(' (')[0], 12, h * 0.95);
    } else if ((tl.sinal = sinalDe(o)) && tl.sinal.info) {   /* [351ª] imagem do PC que chega pelo cabo (HDMI/VGA) */
      imagemDoPC(c, w, h, tl, tl.sinal);
    } else {   /* sem sinal: tela azul do projetor */
      const sn = tl.sinal || {};
      c.fillStyle = '#0b3d91'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center';
      c.font = 'bold ' + Math.round(h * 0.07) + 'px Arial'; c.fillText('Sem sinal', w / 2, h * 0.45); c.font = Math.round(h * 0.05) + 'px Arial'; c.fillText('Entrada: ' + ent, w / 2, h * 0.55);
      /* [351ª] diz o motivo (sem cabo / computador desligado) e onde há sinal */
      const dica = !sn.cabo ? 'Nenhum cabo nesta entrada. Ligue um cabo HDMI/VGA do computador (🔌 Conexões do projetor).' : sn.motivo || 'Verifique o cabo e a fonte de vídeo.';
      c.font = Math.round(h * 0.035) + 'px Arial'; c.globalAlpha = 0.85; c.fillText(dica, w / 2, h * 0.66);
      if (sn.outras && sn.outras.length) c.fillText('Há cabo em: ' + sn.outras.join(', ') + ' — aperte FONTE no controle.', w / 2, h * 0.72); else c.fillText('Aperte FONTE no controle para trocar de entrada.', w / 2, h * 0.72);
      c.globalAlpha = 1;
    }
    c.textAlign = 'left';
    const brilho = Math.max(10, Math.min(100, +d.brilho || 80)) / 100; if (brilho < 1 && !e.mudo) { c.fillStyle = 'rgba(0,0,0,' + (1 - brilho) * 0.7 + ')'; c.fillRect(0, 0, w, h); }
    if (e.menu && !e.mudo) {   /* menu na imagem */
      const IT = itensMenu(o), x0 = w * 0.06, y0 = h * 0.08, lw = w * 0.5, lh = h * 0.085;
      c.fillStyle = 'rgba(15,23,42,.88)'; c.fillRect(x0, y0, lw, lh * (IT.length + 1.4)); c.strokeStyle = '#60a5fa'; c.lineWidth = 2; c.strokeRect(x0, y0, lw, lh * (IT.length + 1.4));
      c.fillStyle = '#93c5fd'; c.font = 'bold ' + Math.round(lh * 0.5) + 'px Arial'; c.fillText('MENU', x0 + 14, y0 + lh * 0.75);
      IT.forEach((it, i) => { const y = y0 + lh * (i + 1.25); if (i === e.sel) { c.fillStyle = '#1d4ed8'; c.fillRect(x0 + 6, y, lw - 12, lh * 0.9); } c.fillStyle = '#fff'; c.font = Math.round(lh * 0.42) + 'px Arial'; c.fillText(it.rot, x0 + 16, y + lh * 0.6); c.textAlign = 'right'; c.fillText(it.val || '', x0 + lw - 16, y + lh * 0.6); c.textAlign = 'left'; });
    }
    if (e.msg && agora - e.tMsg < 2500) { c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(w * 0.6, h * 0.84, w * 0.37, h * 0.1); c.fillStyle = '#fde68a'; c.font = Math.round(h * 0.045) + 'px Arial'; c.fillText(e.msg, w * 0.62, h * 0.905); }
    c.restore();
    if (!e.mudo) efeitoProjecao(tl, d);   /* [351ª] "A projeção deve ter efeito de projeção" */
    tl.tex.needsUpdate = true;
  }

  /* ─────────────────────────── [351ª] entrada de vídeo por cabo e efeito de projeção ───────────────────────────
     Pedido literal: "O projetor deve poder receber imagem do PC por cabo, funcionando assim como um motior que recebe a imagem por cabo e a
     exibe. No caso do projetor, é projetando. A projeção deve ter efeito de projeção."
     Causa: o projetor não tinha portas no simulador de PC (PCSim.portas devolvia []) — não dava para ligar um cabo nele — e a imagem era
     sempre "Sem sinal". Agora: portas HDMI 1/HDMI 2/VGA e a entrada de força atrás do corpo (as mesmas do modelo), o cabo liga pelo
     🔌 Conexões do painel ou levando a ponta no 3D, e a entrada escolhida (FONTE no controle) mostra o que o computador da outra ponta
     mostra num monitor: POST, menu de boot, carregando e a área de trabalho viva (a mesma foto da sessão do PC). */
  const PORTA_DA_ENTRADA = (rot) => (/VGA/i.test(rot) ? 'vga1' : /HDMI\s*2/i.test(rot) ? 'hdmi2' : 'hdmi1');
  function portasProjetor(o) {
    const MD = P().modeloDe(o), W = MD.W, H = MD.H, D = MD.D, E = MD.entradas || ['HDMI 1'], out = [];
    /* traseira do corpo (z = −D/2), na altura do meio — local em relação à base (o grupo fica em base + H/2) */
    E.forEach((rot, i) => { const id = PORTA_DA_ENTRADA(rot), vga = id === 'vga1'; out.push({ id, tipo: vga ? 'vga' : 'hdmi', rotulo: 'Projetor — entrada ' + rot, local: [-W / 2 + 0.05 + i * 0.045, H / 2, -D / 2 - 0.003], normal: [0, 0, -1], ativa: true }); });
    out.push({ id: 'ac', tipo: 'ac', rotulo: 'Projetor — entrada de energia (cabo de força)', local: [W / 2 - 0.05, H / 2, -D / 2 - 0.003], normal: [0, 0, -1], ativa: true });
    return out;
  }
  function registrarPortas() {
    const S = window.PCSim; if (!S || !S.registrarRegua || registrarPortas.feito) return !!registrarPortas.feito; registrarPortas.feito = true;
    S.registrarRegua({ eh: (o) => !!o && o.tipo === 'projetor', portas: portasProjetor, ligada: () => true });
    /* cabo de vídeo até um projetor no teto: HDMI/VGA de instalação chegam a 15 m (o limite de 5 m/3 m é de cabo de mesa) */
    const v0 = S.validarCabo; S.validarCabo = function (map, a, b) {
      const r = v0.apply(this, arguments); if (!r || !/^Longe demais/.test(r)) return r;
      const oa = this.obj(a.obj, map), ob = this.obj(b.obj, map); if (!oa || !ob || (oa.tipo !== 'projetor' && ob.tipo !== 'projetor')) return r;
      const pa = this.portas(oa).find((p) => p.id === a.porta); if (!pa || (pa.tipo !== 'hdmi' && pa.tipo !== 'vga')) return r;
      const A = this.posPorta(map, oa, a.porta), B = this.posPorta(map, ob, b.porta), dist = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.25;
      return dist > 15 ? 'Longe demais: precisa de ~' + dist.toFixed(1) + ' m de cabo (máx. 15 m para projetor).' : null;
    };
    return true;
  }
  let n3 = 0; const iv3 = setInterval(() => { if (registrarPortas() || ++n3 > 80) clearInterval(iv3); }, 300);
  const mapaDo = (o) => { for (const m of mapas()) if ((m.objects || []).indexOf(o) >= 0) return m; return (window.PCSim && PCSim.mapaAtivo && PCSim.mapaAtivo()) || mapas()[0]; };
  /** O que chega na entrada escolhida: { ent, cabo, pc, info (para PCSim3D.pintarTela) | motivo, outras: [entradas com cabo] } */
  function sinalDe(o) {
    const S = window.PCSim; if (!S || !S.caboNaPorta) return null;
    const map = mapaDo(o); if (!map) return null;
    const d = P().dados(o), E = P().modeloDe(o).entradas || ['HDMI 1'], i = (+d.fonte || 0) % E.length, ent = E[i];
    const res = { ent, cabo: null, pc: null, info: null, motivo: '', outras: [] };
    E.forEach((r, k) => { if (k !== i && S.caboNaPorta(map, o.id, PORTA_DA_ENTRADA(r))) res.outras.push(r); });
    const cabo = S.caboNaPorta(map, o.id, PORTA_DA_ENTRADA(ent)); if (!cabo) return res;
    const outro = cabo.a.obj === o.id ? cabo.b : cabo.a, pc = S.obj(outro.obj, map); res.cabo = cabo; if (!pc) return res; res.pc = pc;
    const r = S.rt[pc.id] || {}, ep = (S.estadoDe && S.estadoDe(map, pc)) || {};
    if (!r.fase || r.fase === 'desligado') { res.motivo = 'O computador da outra ponta (' + (pc.nome || pc.tipo) + ') está desligado.'; return res; }
    if (r.fase === 'semPost') { res.motivo = 'O computador ligou mas não dá vídeo (sem memória/processador).'; return res; }
    const pt = S.portas(pc).find((q) => q.id === outro.porta);
    if (!pt || !pt.ativa || (String(pt.id).indexOf('_gpu') >= 0 && !ep.gpuEnergizada)) { res.motivo = 'A saída de vídeo usada no computador não está ativa (placa de vídeo sem energia?).'; return res; }
    const agora = performance.now();
    res.info = { modo: 'pc', pc, fase: r.fase, so: r.so, dt: agora - r.t0, t: agora, motivos: ep.motivos, durMenu: S.DUR.menu, hostname: pc.pc && pc.pc.rede && pc.pc.rede.hostname, rt: r };
    if (r.fase === 'desktop' && window.PCSessao) { const v = V(), cam = v && v._camera, perto = !cam || Math.hypot(cam.x - o.x, cam.z - o.y) < 25; if (perto) { try { res.info.foto = PCSessao.foto(pc.id); res.info.fotoVer = PCSessao.versaoFoto(pc.id); } catch (e) { /* sem foto: resumo */ } } }
    return res;
  }
  /* pinta a tela do PC (o mesmo desenho do monitor) num quadro à parte e escala para a imagem do projetor, com um leve desfoque de lente */
  function imagemDoPC(c, w, h, tl, sn) {
    const PC3 = window.PCSim3D; if (!PC3 || !PC3.pintarTela) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); return; }
    if (!tl.pc) { const cv = document.createElement('canvas'); cv.width = Math.round(360 * w / h); cv.height = 360; tl.pc = { cv, ctx: cv.getContext('2d'), sig: '' }; }
    const i = sn.info, anim = i.fase !== 'desktop' ? Math.floor(i.t / 160) : Math.floor(Date.now() / 30000);
    const sig = sn.pc.id + '|' + i.fase + '|' + (i.so || '') + '|' + anim + '|' + (i.fotoVer || 0);
    if (sig !== tl.pc.sig) { tl.pc.sig = sig; try { PC3.pintarTela(tl.pc, i); } catch (e) { tl.pc.ctx.fillStyle = '#000'; tl.pc.ctx.fillRect(0, 0, tl.pc.cv.width, tl.pc.cv.height); } }
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    try { c.filter = 'blur(0.5px)'; } catch (e) { /* sem filtro */ }
    c.drawImage(tl.pc.cv, 0, 0, w, h); try { c.filter = 'none'; } catch (e) { /* ignora */ }
  }
  /* efeito de projeção: o preto não é preto (luz da lâmpada vazando), centro mais claro (hot-spot) e cantos mais escuros (vinheta), e o
     keystone deforma a imagem em trapézio (o menu corrige: valor 0 = retângulo) */
  function efeitoProjecao(tl, d) {
    const c = tl.ctx, w = tl.cv.width, h = tl.cv.height;
    c.save();
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(22,24,30,1)'; c.globalAlpha = 0.55; c.fillRect(0, 0, w, h);   /* preto levantado */
    c.globalAlpha = 1; const g1 = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.55); g1.addColorStop(0, 'rgba(255,250,235,0.10)'); g1.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = g1; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; const g2 = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.38)'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
    c.restore();
    const k = Math.max(-30, Math.min(30, +d.keystone || 0)); if (!k) return;
    if (!tl.ks) { tl.ks = document.createElement('canvas'); } tl.ks.width = w; tl.ks.height = h; const kc = tl.ks.getContext('2d'); kc.drawImage(tl.cv, 0, 0);
    c.clearRect(0, 0, w, h); const passo = 3, f = Math.abs(k) / 100;
    for (let y = 0; y < h; y += passo) { const t = k > 0 ? 1 - y / h : y / h, lw = w * (1 - f * t); c.drawImage(tl.ks, 0, y, w, passo, (w - lw) / 2, y, lw, passo); }
  }

  function itensMenu(o) {
    const d = P().dados(o), MD = P().modeloDe(o), E = MD.entradas || ['HDMI 1'];
    return [
      { k: 'fonte', rot: 'Entrada', val: E[(+d.fonte || 0) % E.length] },
      { k: 'brilho', rot: 'Brilho', val: (+d.brilho || 80) + ' %' },
      { k: 'keystone', rot: 'Keystone (trapézio)', val: String(+d.keystone || 0) },
      { k: 'montagem', rot: 'Montagem', val: (d.teto ? 'Teto' : 'Mesa') + ((d.invertido != null ? d.invertido : d.teto) ? ', invertida' : '') },
      { k: 'teste', rot: 'Padrão de teste', val: d.teste ? 'Ligado' : 'Desligado' },
      { k: 'sair', rot: 'Sair', val: '' },
    ];
  }
  /* [351ª] energia: com o cabo de força ligado, precisa de energia na tomada (sem o cabo, como antes: liga sempre) */
  /* [352ª] pedido: "Deve ser um recurso para os objetos que tem de ter o cabo de energia para poder funcionar como gabinete, monitor, impressora,
     projetor e outros. Deve haver algum jeito para marcar que liga mesmo sem cabo" — o projetor agora segue a mesma regra (PCSim.fonteDeEnergia:
     cabo de força numa tomada com energia, ou "⚡ Liga sem cabo de força" no aparelho / para todos) */
  function energizado(o) { const S = window.PCSim; if (!S || !S.fonteDeEnergia) return true; const map = mapaDo(o); if (!map) return true; migrar(map); try { return S.fonteDeEnergia(map, o).ok; } catch (e) { return true; } }
  /* mapas de antes da 352ª: os projetores que já existiam sem cabo de força ficam marcados "⚡ Liga sem cabo" (como funcionavam); os novos
     seguem a regra do cabo. Uma vez por mapa (map.energia352Migrado). */
  function migrar(map) {
    if (!map || map.energia352Migrado) return; map.energia352Migrado = true; const S = window.PCSim;
    const cr = String(map.criadoEm || ''); if (cr && cr >= '2026-11-18') return;   /* mapa novo (desta versão em diante): sem migração */
    (map.objects || []).forEach((p) => { if (p && p.tipo === 'projetor' && !(p.energia352 && 'semCabo' in p.energia352) && !(S && S.caboNaPorta && S.caboNaPorta(map, p.id, 'ac'))) p.energia352 = Object.assign({}, p.energia352 || {}, { semCabo: true, autoMigrado352: true }); });
  }
  /* raio da lente → superfície; quad com a imagem */
  function atualizarProjecao(eng) {
    const T = eng.THREE, vivos = new Set();
    (eng._group ? eng._group.children : []).forEach((g) => {
      const pj = g.userData && g.userData.proj350, o = g.userData && g.userData.pick && g.userData.pick.ref; if (!pj || !o) return;
      const d = P().dados(o), e = est(o.id); if (!d.ligado || !energizado(o)) return; vivos.add(o.id);
      let tl = TELAS.get(o.id); const MD = pj.MD;
      if (!tl || tl.eng !== eng) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 / (MD.aspecto || 4 / 3)); const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tl = { cv, ctx: cv.getContext('2d'), tex, quad: null, eng, sig: '' }; TELAS.set(o.id, tl); if (!e.t0Liga) e.t0Liga = performance.now() - 3100; }
      g.updateMatrixWorld(true);
      const s = pj.inv ? -1 : 1, lente = new T.Vector3(-0.075, s * 0.004, pj.D / 2 + 0.03).applyMatrix4(g.matrixWorld);
      const dir = new T.Vector3(0, s * Math.sin(0.1), Math.cos(0.1)).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())).normalize();
      /* tela de projeção abaixada na frente (até ~25° do eixo da lente): a imagem é apontada e ajustada nela, como se faz ao instalar
         (deslocamento de lente + zoom) */
      let telaAlvo = null;
      (eng._group.children || []).forEach((tg) => { const u = tg.userData && tg.userData.tela350; if (!u || !u.tec || u.tec.scale.y < 0.25) return; const c = u.tec.getWorldPosition(new T.Vector3()), v = c.clone().sub(lente), dd = v.length(); if (dd < 0.3 || dd > 30) return; v.normalize(); if (v.dot(dir) > Math.cos(0.45) && (!telaAlvo || dd < telaAlvo.dd)) telaAlvo = { u, c, v, dd }; });
      if (telaAlvo) dir.copy(telaAlvo.v);
      const sig = [lente.x, lente.y, lente.z, dir.x, dir.y, dir.z].map((v) => v.toFixed(3)).join('|');
      if (sig !== tl.sig || !tl.quad || !tl.quad.parent) {
        tl.sig = sig; const rc = new T.Raycaster(lente, dir, 0.05, 40);
        const alvos = (eng._pickMeshes || []).filter((m) => m && m.isMesh && m.visible !== false && !(m.userData.pick && m.userData.pick.ref === o) && !m.userData.semPick);
        const hit = rc.intersectObjects(alvos, false)[0];
        if (tl.quad) { tl.quad.parent && tl.quad.parent.remove(tl.quad); tl.quad.geometry.dispose(); tl.quad = null; }
        if (tl.feixe) { tl.feixe.parent && tl.feixe.parent.remove(tl.feixe); tl.feixe.geometry.dispose(); tl.feixe.material.dispose(); tl.feixe = null; }
        if (hit) {
          const dist = hit.distance; let larg = Math.max(0.2, dist / (MD.razao || 1.5)), alt = larg / (MD.aspecto || 4 / 3);
          if (telaAlvo && hit.object.userData.tela350) { const wT = (telaAlvo.u.tec.geometry.parameters.width || 1.7) * 0.96, hT = telaAlvo.u.tec.scale.y * 0.96; larg = Math.min(larg * 3, wT); alt = larg / (MD.aspecto || 4 / 3); if (alt > hT) { alt = hT; larg = alt * (MD.aspecto || 4 / 3); } }
          const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : dir.clone().negate(); if (n.dot(dir) > 0) n.negate();
          const q = new T.Mesh(new T.PlaneGeometry(larg, alt), new T.MeshBasicMaterial({ map: tl.tex, toneMapped: false, transparent: true, opacity: 0.96, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
          q.position.copy(hit.point).addScaledVector(n, 0.004); q.lookAt(q.position.clone().add(n)); q.userData.semPick = true; q.userData.projecao350 = o.id; q.renderOrder = 3; q.raycast = () => {};
          eng._group.add(q); tl.quad = q; tl.dist = dist;
          /* feixe de luz: pirâmide translúcida da lente até os 4 cantos da imagem */
          q.updateMatrixWorld(true); const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new T.Vector3(a * larg / 2, b * alt / 2, 0).applyMatrix4(q.matrixWorld));
          const inv = new T.Matrix4().copy(eng._group.matrixWorld).invert(), pts = [lente.clone()].concat(cs).map((v) => v.applyMatrix4(inv)), arr = [];
          [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1]].forEach((t) => t.forEach((i) => arr.push(pts[i].x, pts[i].y, pts[i].z)));
          const gf = new T.BufferGeometry(); gf.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
          const fx = new T.Mesh(gf, new T.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.035, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
          fx.userData.semPick = true; fx.raycast = () => {}; eng._group.add(fx); tl.feixe = fx;
        }
      }
      if (tl.quad && !e.congelado) desenhar(o, tl);
    });
    TELAS.forEach((tl, id) => { if (!vivos.has(id) || tl.eng !== eng) { if (tl.feixe) { if (tl.feixe.parent) tl.feixe.parent.remove(tl.feixe); tl.feixe.geometry.dispose(); tl.feixe.material.dispose(); } if (tl.quad && tl.quad.parent) tl.quad.parent.remove(tl.quad); if (tl.quad) { tl.quad.geometry.dispose(); tl.quad.material.dispose(); } tl.tex.dispose(); TELAS.delete(id); } });
  }
  setInterval(() => { try { const v = V(), eng = v && v._engine; if (eng && eng._ready && v._container && v._container.isConnected && P()) atualizarProjecao(eng); } catch (e) { console.warn('[350ª] projeção', e); } }, 200);

  /* ─────────────────────────── teclas (controle ou painel) ─────────────────────────── */
  function projetorAlvo(controle) {
    const id = controle && controle.controle350 && controle.controle350.projetor; if (id) { const o = objPorId(id); if (o) return o; }
    const m = (V() && V()._map) || (window.MapView && MapView._map); if (!m) return null; const ref = controle || (V() && V()._camera ? { x: V()._camera.x, y: V()._camera.z } : { x: 0, y: 0 });
    let best = null, bd = Infinity; (m.objects || []).forEach((o) => { if (o.tipo !== 'projetor') return; const dd = Math.hypot(o.x - ref.x, o.y - ref.y); if (dd < bd) { bd = dd; best = o; } }); return best;
  }
  function tecla(proj, k) {
    if (!proj) return 'Nenhum projetor no mapa.';
    const d = P().dados(proj), MD = P().modeloDe(proj), e = est(proj.id), E = MD.entradas || ['HDMI 1'], msg = (t) => { e.msg = t; e.tMsg = performance.now(); return t; };
    if (k === 'power') { if (d.ligado) { if (!e.confirmaDesl || performance.now() - e.confirmaDesl > 4000) { e.confirmaDesl = performance.now(); return msg('Desligar? Aperte ⏻ de novo'); } e.confirmaDesl = 0; e.menu = false; gravar(proj.id, { ligado: false }); return 'Projetor desligado (resfriando).'; } if (!energizado(proj)) { const S = window.PCSim, f = S && S.fonteDeEnergia ? S.fonteDeEnergia(mapaDo(proj), proj) : {}; return msg('Sem energia: ' + (f.motivo || 'ligue o cabo de força numa tomada') + ' (ou marque ⚡ Liga sem cabo de força em 🔌 Conexões).'); }   /* [352ª] */
      e.t0Liga = performance.now(); e.mudo = false; gravar(proj.id, { ligado: true }); return 'Projetor ligado — aquecendo.'; }
    if (!d.ligado) return 'O projetor está desligado (⏻ liga).';
    if (k === 'fonte') { const f = ((+d.fonte || 0) + 1) % E.length; gravar(proj.id, { fonte: f }, false); return msg('Entrada: ' + E[f]); }
    if (k === 'mudo') { e.mudo = !e.mudo; return e.mudo ? 'Imagem apagada (A/V Mute).' : 'Imagem de volta.'; }
    if (k === 'congelar') { e.congelado = !e.congelado; return msg(e.congelado ? 'Imagem congelada' : 'Imagem ao vivo'); }
    if (k === 'menu') { e.menu = !e.menu; e.sel = 0; return e.menu ? 'Menu aberto.' : 'Menu fechado.'; }
    if (k === 'voltar') { e.menu = false; return 'Menu fechado.'; }
    if (k === 'vol+' || k === 'vol-') return msg('Volume ' + (k === 'vol+' ? '+' : '−') + ' (alto-falante interno)');
    const IT = itensMenu(proj);
    if (e.menu) {
      if (k === 'cima') e.sel = (e.sel + IT.length - 1) % IT.length;
      else if (k === 'baixo') e.sel = (e.sel + 1) % IT.length;
      else if (k === 'esq' || k === 'dir' || k === 'ok') {
        const it = IT[e.sel], dd = k === 'esq' ? -1 : 1;
        if (it.k === 'sair' && k === 'ok') e.menu = false;
        else if (it.k === 'fonte') gravar(proj.id, { fonte: ((+d.fonte || 0) + dd + E.length) % E.length }, false);
        else if (it.k === 'brilho') gravar(proj.id, { brilho: Math.max(10, Math.min(100, (+d.brilho || 80) + dd * 10)) }, false);
        else if (it.k === 'keystone') gravar(proj.id, { keystone: Math.max(-30, Math.min(30, (+d.keystone || 0) + dd)) }, false);
        else if (it.k === 'teste') gravar(proj.id, { teste: !d.teste }, false);
        else if (it.k === 'montagem') { const inv = d.invertido != null ? d.invertido : d.teto; gravar(proj.id, { invertido: !inv }); }
      }
      return 'Menu: ' + IT[e.sel].rot;
    }
    if (k === 'keystone+' || k === 'keystone-') { gravar(proj.id, { keystone: Math.max(-30, Math.min(30, (+d.keystone || 0) + (k === 'keystone+' ? 1 : -1))) }, false); return msg('Keystone ' + (+P().dados(proj).keystone || 0)); }
    return '';
  }

  /* ─────────────────────────── janela do controle remoto ("aproximar da tela") ─────────────────────────── */
  let jan = null;
  const CSS = `.ctl350-f{position:fixed;left:50%;bottom:-460px;transform:translateX(-50%);z-index:10095;transition:bottom .35s cubic-bezier(.2,.9,.3,1.2);display:flex;gap:14px;align-items:flex-end}
.ctl350-f.on{bottom:18px}
.ctl350{width:168px;padding:16px 14px 18px;border-radius:34px 34px 46px 46px;background:linear-gradient(160deg,#3a3e45,#1c1e22 60%);box-shadow:0 18px 40px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.15);color:#e5e7eb;font:11px system-ui,sans-serif;position:relative}
.ctl350 .ir{height:10px;margin:-6px 36px 10px;border-radius:6px;background:linear-gradient(#111,#2b0a0a)}
.ctl350 .lin{display:flex;justify-content:space-between;gap:6px;margin:6px 0}
.ctl350 button{border:0;cursor:pointer;color:#e5e7eb;background:radial-gradient(circle at 40% 30%,#6b7280,#3f444c 70%);border-radius:10px;padding:6px 0;flex:1;font:600 10.5px system-ui,sans-serif;box-shadow:0 2px 0 #111,inset 0 1px 0 rgba(255,255,255,.18)}
.ctl350 button:active{transform:translateY(1px);box-shadow:0 1px 0 #111}
.ctl350 button.pw{background:radial-gradient(circle at 40% 30%,#f87171,#b91c1c 70%);border-radius:50%;width:40px;height:40px;flex:none}
.ctl350 .cruz{display:grid;grid-template-columns:repeat(3,38px);grid-template-rows:repeat(3,32px);gap:4px;justify-content:center;margin:10px 0}
.ctl350 .cruz button{border-radius:8px}.ctl350 .cruz .ok{border-radius:50%;background:radial-gradient(circle at 40% 30%,#93c5fd,#1d4ed8 70%)}
.ctl350 .marca{text-align:center;opacity:.7;font-size:10px;letter-spacing:2px;margin-top:8px}
.ctl350 .tampa{position:absolute;left:14px;right:14px;bottom:10px;height:30px;border-top:1px dashed rgba(255,255,255,.18)}
.ctl350-lado{width:230px;background:var(--surface,#151a22);border:1px solid var(--border,#334155);border-radius:10px;padding:10px;color:var(--text,#e5e7eb);font:12px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.ctl350-lado .pilhas{display:flex;gap:6px;margin:6px 0}.ctl350-lado .pilha{width:70px;height:18px;border-radius:4px;background:linear-gradient(90deg,#16a34a var(--c),#334155 var(--c));border:1px solid #64748b;position:relative}
.ctl350-lado .pilha:after{content:'';position:absolute;right:-5px;top:5px;width:4px;height:8px;background:#94a3b8;border-radius:1px}`;
  function abrirControle(controleObj, projObj) {
    if (!document.getElementById('ctl350-css')) { const st = document.createElement('style'); st.id = 'ctl350-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (jan) jan.remove();
    const proj = projObj || projetorAlvo(controleObj); const C0 = controleObj ? Object.assign({ pilhas: true, carga: 100 }, controleObj.controle350 || {}) : { pilhas: true, carga: 100 };
    jan = document.createElement('div'); jan.className = 'ctl350-f';
    const B = (k, t, tit, cls) => `<button type="button" data-k="${k}"${cls ? ' class="' + cls + '"' : ''} title="${esc(tit)}">${t}</button>`;
    jan.innerHTML = `<div class="ctl350" title="Controle remoto do projetor (teclas de borracha). Aponte para o projetor e aperte as teclas."><div class="ir" title="Janela do infravermelho"></div>
      <div class="lin">${B('power', '⏻', 'Liga / desliga (para desligar, aperte 2 vezes)', 'pw')}<span style="flex:1"></span>${B('fonte', 'FONTE', 'Troca a entrada (HDMI 1, HDMI 2, VGA)')}</div>
      <div class="lin">${B('mudo', 'A/V MUTE', 'Apaga a imagem sem desligar')}${B('congelar', 'CONGELAR', 'Congela a imagem')}</div>
      <div class="cruz"><span></span>${B('cima', '▲', 'Para cima (menu)')}<span></span>${B('esq', '◀', 'Esquerda (menu: diminui)')}${B('ok', 'OK', 'Confirma (menu)', 'ok')}${B('dir', '▶', 'Direita (menu: aumenta)')}<span></span>${B('baixo', '▼', 'Para baixo (menu)')}<span></span></div>
      <div class="lin">${B('menu', 'MENU', 'Abre o menu na imagem')}${B('voltar', 'VOLTAR', 'Fecha o menu')}</div>
      <div class="lin">${B('vol-', 'VOL −', 'Volume do alto-falante interno')}${B('vol+', 'VOL +', 'Volume do alto-falante interno')}</div>
      <div class="lin">${B('keystone-', '⏢ −', 'Keystone (corrige o trapézio)')}${B('keystone+', '⏢ +', 'Keystone (corrige o trapézio)')}</div>
      <div class="marca">VISOR · RC-35</div><div class="tampa" title="Tampa das pilhas (embaixo, atrás)"></div></div>
      <div class="ctl350-lado"><b>🎛️ Controle remoto</b><div style="opacity:.8;margin:4px 0" data-alvo>${proj ? 'Projetor: ' + esc(proj.nome || 'Projetor') + ' — ' + esc(P().modeloDe(proj).nome) : 'Nenhum projetor no mapa.'}</div>
      <div><b>Pilhas</b> (2 × AAA 1,5 V)${controleObj ? '' : ' — controle de mão (sem objeto no mapa)'}</div><div class="pilhas"><span class="pilha" style="--c:${C0.pilhas ? C0.carga : 0}%"></span><span class="pilha" style="--c:${C0.pilhas ? C0.carga : 0}%"></span></div>
      ${controleObj ? '<button type="button" class="btn secondary sm" data-pilhas>' + (C0.pilhas ? '🔋 Abrir a tampa e tirar as pilhas' : '🔋 Colocar 2 pilhas novas') + '</button>' : ''}
      <div data-msg style="margin-top:8px;min-height:32px;color:#fde68a"></div><button type="button" class="btn sm" data-x style="background:#dc2626;color:#fff;margin-top:4px">✕ Guardar o controle</button></div>`;
    document.body.appendChild(jan); requestAnimationFrame(() => jan.classList.add('on'));
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => jan.addEventListener(t, (ev) => ev.stopPropagation()));
    const msgEl = jan.querySelector('[data-msg]');
    jan.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) { jan.classList.remove('on'); const j = jan; setTimeout(() => j.remove(), 400); jan = null; return; }
      if (b.hasAttribute('data-pilhas') && controleObj) { const c = Object.assign({ pilhas: true, carga: 100 }, controleObj.controle350 || {}), P352 = window.Pilhas352, ctlO = objPorId(controleObj.id) || controleObj; let msg352 = '';
        /* [352ª] "as AAA (usadas no controle do projetor) devem ser objetos do cenário": tirar põe as 2 pilhas no cenário, ao lado do controle; colocar usa as 2 AAA mais próximas (até 3 m) ou, sem elas, 2 novas */
        let novo; if (c.pilhas) { novo = { pilhas: false, carga: c.carga }; if (P352) { P352.soltar(ctlO, 2, 'aaa', c.carga); msg352 = 'As 2 pilhas AAA foram tiradas e estão ao lado do controle.'; } }
        else { const r = P352 ? P352.pegar(ctlO, 2, 'aaa') : { n: 0 }; novo = { pilhas: true, carga: r.n ? r.carga : 100 }; msg352 = r.n ? 'Colocadas as 2 pilhas AAA que estavam perto (' + Math.round(r.carga) + ' % de carga).' : '2 pilhas AAA novas colocadas.'; } mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === controleObj.id); if (o) o.controle350 = Object.assign({}, o.controle350 || {}, novo); }); try { const v = V(); if (v && v._engine && v._map) { const o = (v._map.objects || []).find((x) => x.id === controleObj.id); if (o) v._engine.rebuildObjectIncremental(o); } if (v && v._saveMap) v._saveMap('pilhas'); } catch (e) { /* ignora */ } abrirControle(objPorId(controleObj.id) || controleObj, proj); if (msg352) setTimeout(() => { const j = document.querySelectorAll('[data-msg]'); const el = j[j.length - 1]; if (el) el.textContent = msg352; }, 0); return; }
      const k = b.dataset.k; if (!k) return;
      const c = controleObj ? Object.assign({ pilhas: true, carga: 100 }, (objPorId(controleObj.id) || controleObj).controle350 || {}) : { pilhas: true, carga: 100 };
      if (!c.pilhas || c.carga <= 0) { msgEl.textContent = 'Nada acontece: o controle está sem pilhas.'; return; }
      msgEl.textContent = tecla(projetorAlvo(controleObj) || proj, k) || '';
    });
    return jan;
  }

  /* ─────────────────────────── objeto 'controle-projetor' (3D) ─────────────────────────── */
  const SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="6" r="1.2" fill="#ef4444" stroke="#ef4444"/><circle cx="12" cy="12" r="2"/><path d="M10 17h4M10 19h4"/></svg>';
  if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES['controle-projetor'] = { shape: 'box', w: 0.048, d: 0.165, h: 0.022, y0: 0.75, color: 0x2b2e33 };
  if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS['controle-projetor'] = { label: 'Controle remoto do projetor (pilhas AAA, teclas de borracha) — 350ª', svg: SVG };
  if (window.ObjCategorias) { ObjCategorias.definir('controle-projetor', 'escritorio'); if (ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso('controle-projetor', 'basico'); }
  function construirControle(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, g = new T.Group(), c = Object.assign({ pilhas: true }, obj.controle350 || {});
    baseY += (perfil && perfil.y0) || 0;
    const mat = (cor, ex) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.55, metalness: 0.05 }, ex || {}));
    const add = (m, x, y, z, parte) => { m.position.set(x, y, z); if (parte) m.userData.parte = parte; g.add(m); return m; };
    const W = 0.048, L = 0.165, H = 0.018;
    add(new T.Mesh(new T.BoxGeometry(W, H, L - 0.02), mat(0x2b2e33)), 0, H / 2, 0, 'corpo');
    [-1, 1].forEach((sg) => { const cp = add(new T.Mesh(new T.CylinderGeometry(W / 2, W / 2, H, 16, 1, false, 0, Math.PI), mat(0x2b2e33)), 0, H / 2, sg * (L / 2 - 0.02 + 0.0)); cp.rotation.y = sg > 0 ? -Math.PI / 2 : Math.PI / 2; cp.scale.set(1, 1, 0.42); });
    add(new T.Mesh(new T.BoxGeometry(W * 0.55, H * 0.45, 0.004), wf ? mat(0) : new T.MeshStandardMaterial({ color: 0x1a0606, roughness: 0.05, metalness: 0.2 })), 0, H * 0.55, L / 2 - 0.006, 'ir');
    const borr = mat(0x5b6069, { roughness: 0.9 }), top = H + 0.0015;
    add(new T.Mesh(new T.CylinderGeometry(0.0055, 0.0055, 0.003, 14), mat(0xc0262d, { roughness: 0.8 })), -0.012, top, L / 2 - 0.028, 'tecla');
    add(new T.Mesh(new T.BoxGeometry(0.011, 0.003, 0.007), borr), 0.012, top, L / 2 - 0.028, 'tecla');
    [-0.012, 0.012].forEach((x) => add(new T.Mesh(new T.BoxGeometry(0.014, 0.003, 0.007), borr), x, top, L / 2 - 0.045, 'tecla'));
    const cz = 0.0; add(new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, 0.003, 18), mat(0x2f62d9, { roughness: 0.85 })), 0, top, cz, 'tecla');
    [[0, 0.015], [0, -0.015], [0.015, 0], [-0.015, 0]].forEach(([x, z]) => add(new T.Mesh(new T.BoxGeometry(0.009, 0.003, 0.009), borr), x, top, cz + z, 'tecla'));
    for (let i = 0; i < 3; i++) [-0.012, 0.012].forEach((x) => add(new T.Mesh(new T.BoxGeometry(0.014, 0.003, 0.006), borr), x, top, -0.03 - i * 0.012, 'tecla'));
    add(new T.Mesh(new T.BoxGeometry(W * 0.84, 0.0008, 0.06), mat(0x24272b)), 0, 0.0004, -0.04, 'tampaPilhas');   /* tampa das pilhas, embaixo */
    if (c.pilhas) [-0.009, 0.009].forEach((x) => { const p = add(new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.0445, 12), mat(0x1f6feb, { metalness: 0.3 })), x, 0.0065, -0.04, 'pilha'); p.rotation.x = Math.PI / 2; });
    g.position.set(obj.x, baseY, obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
    engine._group.add(g);
    const centro = { x: obj.x, y: baseY + H / 2, z: obj.y }, pick = { id: obj.id, type: 'object', pos: centro, center: centro, radius: 0.1, ref: obj, obb: { half: { x: W / 2, y: H / 2 + 0.003, z: L / 2 }, rotY: g.rotation.y, shape: 'box', segments: 14 } };
    engine.pickables.push(pick); g.userData.pick = pick; g.traverse((m) => { if (m.isMesh) { m.userData.pick = pick; engine._pickMeshes.push(m); } });
    return g;
  }
  if (window.ObjectTypes) ObjectTypes.register('controle-projetor', {
    malhaPropria: () => true, matchesMesh3D: (o) => o.tipo === 'controle-projetor', aplicarMaterial: () => {},
    buildMesh3D(engine, obj, perfil, baseY, wf, cw) { construirControle(engine, obj, perfil, baseY, wf, cw); },
    panelHtml(obj) { const c = Object.assign({ pilhas: true, carga: 100 }, obj.controle350 || {}), m = (window.MapView && MapView._map) || (V() && V()._map), ps = ((m && m.objects) || []).filter((o) => o.tipo === 'projetor');
      return `<div class="map-panel-field" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px"><b>🎛️ Controle remoto</b>
        <label class="map-panel-field" title="Projetor que este controle comanda (vazio = o mais perto)"><span>Projetor</span><select id="ctl350-proj"><option value="">(o mais perto)</option>${ps.map((p) => `<option value="${esc(p.id)}"${c.projetor === p.id ? ' selected' : ''}>${esc(p.nome || p.id)}</option>`).join('')}</select></label>
        <div style="font-size:12px;opacity:.8">Pilhas: ${c.pilhas ? '2 × AAA (' + c.carga + ' %)' : 'sem pilhas'}</div><button type="button" class="btn sm" id="ctl350-abrir">🎛️ Usar o controle</button></div>`; },
    wirePanel(panel, obj) { const s = panel.querySelector('#ctl350-proj'); if (s) s.addEventListener('change', () => { mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === obj.id); if (o) o.controle350 = Object.assign({}, o.controle350 || {}, { projetor: s.value || null }); }); try { if (window.MapView && MapView._saveMap) MapView._saveMap('controle'); } catch (e) { /* ignora */ } }); const b = panel.querySelector('#ctl350-abrir'); if (b) b.onclick = () => abrirControle(objPorId(obj.id) || obj); },
  });

  /* [352ª] "Acessar o PC" pela projeção: o PC da entrada escolhida (ou de qualquer entrada com cabo) */
  function acessarPC(proj) {
    const S = window.PCSim, PI = window.PCImersao, V0 = V(); if (!S || !PI) return false;
    if (!V0 || !V0._engine || !V0._engine._ready) { if (window.Utils && Utils.toast) Utils.toast('Abra o Ver em 3D para acessar o PC pela projeção.', { type: 'error' }); return false; }
    const sn = sinalDe(proj), map = mapaDo(proj); let pc = sn && sn.pc;
    if (!pc) { const c = S.cabosDe(map, proj.id).find((k) => ['hdmi', 'vga'].indexOf(k.tipo) >= 0); if (c) pc = S.obj(c.a.obj === proj.id ? c.b.obj : c.a.obj, map); }
    if (!pc) { if (window.Utils && Utils.toast) Utils.toast('Nenhum computador ligado no projetor (ligue um cabo HDMI/VGA em 🔌 Conexões).', { type: 'error' }); return false; }
    return PI.entrar(V0, pc.id, proj.id);
  }
  /* [351ª] painel: o que chega em cada entrada + o bloco 🔌 Conexões do simulador de PC (cabos HDMI/VGA/força) */
  function painelSinal(obj) {
    const S = window.PCSim, U = window.PCSimUI; if (!S || !U || !U.conexoesHtml) return '';
    const map = mapaDo(obj); if (!map) return ''; registrarPortas();
    const E = P().modeloDe(obj).entradas || [], lin = E.map((r) => { const c = S.caboNaPorta(map, obj.id, PORTA_DA_ENTRADA(r)); if (!c) return `<div>${esc(r)}: <i>sem cabo</i></div>`; const o2 = S.obj(c.a.obj === obj.id ? c.b.obj : c.a.obj, map), f = o2 && (S.rt[o2.id] || {}).fase; return `<div>${esc(r)}: ⟵ ${esc(o2 ? (o2.nome || o2.tipo) : '?')} ${f && f !== 'desligado' ? '(ligado)' : '(desligado)'}</div>`; }).join('');
    let cx = ''; try { cx = U.conexoesHtml(map, obj); } catch (e) { cx = ''; }
    return `<div class="pc-bloco" style="margin-top:6px;font-size:12px" title="Ligue um cabo HDMI ou VGA de uma saída de vídeo do computador numa entrada do projetor; a entrada escolhida (FONTE) mostra a imagem dele.">${lin}${cx}</div>`;
  }
  /* painel do projetor (propriedades) */
  function ligarPainelProjetor() {
    const OT = window.ObjectTypes, def = OT && OT.get('projetor'); if (!def || def._p350) return !!def; def._p350 = true;
    def.panelHtml = function (obj) {
      const d = P().dados(obj), MD = P().modeloDe(obj), E = MD.entradas || [], inv = d.invertido != null ? d.invertido : d.teto;
      return `<div class="map-panel-field" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:4px"><b>📽️ Projetor</b>
        <label class="map-panel-field" title="Modelo (marca fictícia): brilho, resolução, proporção da imagem e razão de projeção (distância ÷ largura da imagem)"><span>Modelo</span><select data-pj="modelo">${Object.keys(P().MODELOS).map((k) => `<option value="${k}"${k === d.modelo ? ' selected' : ''}>${esc(P().MODELOS[k].nome)}</option>`).join('')}</select></label>
        <label class="map-panel-field" title="Preso no teto por uma haste (tubo) — a elevação do objeto é a base do corpo"><span>No teto (haste)</span><span><input type="checkbox" data-pj="teto"${d.teto ? ' checked' : ''}> <input type="number" data-pj="haste" min="0.05" max="2" step="0.05" value="${d.haste}" style="width:64px"> m</span></label>
        <label class="map-panel-field" title="Corpo de cabeça para baixo (é como se instala no teto; o menu do projetor tem a mesma opção em Montagem)"><span>Invertido</span><input type="checkbox" data-pj="invertido"${inv ? ' checked' : ''}></label>
        <label class="map-panel-field"><span>Ligado</span><input type="checkbox" data-pj="ligado"${d.ligado ? ' checked' : ''}></label>
        <label class="map-panel-field" title="Entrada de vídeo escolhida"><span>Entrada</span><select data-pj="fonte">${E.map((t, i) => `<option value="${i}"${(+d.fonte || 0) === i ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <button type="button" class="btn sm" data-pj-ctl>🎛️ Controle remoto</button> <button type="button" class="btn sm" data-pj-acessar title="[352ª] Acessar o PC ligado nesta entrada: a câmera vai até a imagem projetada e o sistema abre nela (Ver em 3D aberto)">🖥️ Acessar o PC pela projeção</button>${painelSinal(obj)}</div>`;
    };
    def.wirePanel = function (panel, obj, ctx) {
      panel.querySelectorAll('[data-pj]').forEach((el) => el.addEventListener('change', () => { const k = el.dataset.pj, v = el.type === 'checkbox' ? el.checked : (k === 'haste' ? Math.max(0.05, +el.value || 0.3) : k === 'fonte' ? +el.value : el.value); if (k === 'ligado' && v) est(obj.id).t0Liga = performance.now(); gravar(obj.id, { [k]: v }); }));
      const b = panel.querySelector('[data-pj-ctl]'); if (b) b.onclick = () => abrirControle(null, objPorId(obj.id) || obj);
      try { if (window.PCSimUI && PCSimUI.ligarPainel) PCSimUI.ligarPainel(panel, obj, ctx); } catch (e) { /* ignora */ }   /* [351ª] */
      const ba = panel.querySelector('[data-pj-acessar]'); if (ba) ba.onclick = () => acessarPC(objPorId(obj.id) || obj);   /* [352ª] */
    };
    return true;
  }
  let n = 0; const iv = setInterval(() => { if ((window.Projetor && ligarPainelProjetor()) || ++n > 60) clearInterval(iv); }, 300);

  /* E no projetor ou no controle */
  function ganchoE() {
    if (!window.Interacao || !Interacao.registrar) return false;
    Interacao.registrar({ id: 'controle-projetor350', prioridade: 25, alvo(m) {
      if (!m || !m.obj) return null;
      if (m.obj.tipo === 'controle-projetor') return { rotulo: 'pegar o controle remoto (aproximar da tela)', executar: () => abrirControle(m.obj) };
      if (m.obj.tipo === 'projetor') { const d = P().dados(m.obj); return { rotulo: d.ligado ? 'abrir o controle remoto do projetor' : 'ligar o projetor', executar: () => { if (!P().dados(m.obj).ligado) tecla(m.obj, 'power'); else abrirControle(null, m.obj); } }; }
      return null;
    } });
    return true;
  }
  let n2 = 0; const iv2 = setInterval(() => { if (ganchoE() || ++n2 > 60) clearInterval(iv2); }, 300);

  window.ProjetorControle350 = { abrirControle, tecla, projetorAlvo, estado: est, telas: TELAS, itensMenu, portas: portasProjetor, sinalDe, PORTA_DA_ENTRADA, acessarPC, energizado };
})();
