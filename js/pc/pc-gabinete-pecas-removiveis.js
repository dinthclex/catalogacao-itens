/* =====================================================================================================================
 * js/pc/pc-gabinete-pecas-removiveis.js — [297ª rodada, 28/10/2026] TAMPAS LATERAIS E PAINEL DA FRENTE COMO PEÇAS (window.PCGabPecas)
 *
 * Pedidos (verbatim):
 *   • "Deve ser possível retirar a outra tampa do gabinete. Deve haver detalhes de recorte, furos e dobras, hastes no alumínio ali."
 *   • "Deve ser possível retirar o painel da frente do gabinete e ele ser oco que com dobras, curvas, formato específico."
 *   • "Atualmente, ao tirar a lateral, ela desaparece. Deve ser uma peça como as outras, podendo colocá-la em algum lugar."
 *
 * Como funciona (no "Ver em 3D", mirando o PC):
 *   • E (ou clique) na tampa lateral esquerda → a tampa sai e fica NA MÃO (fantasma); E numa superfície a deixa no cenário (objeto
 *     'pc-tampa-lateral', deitada); E nela pega de novo; com ela na mão, mirando o lado aberto do mesmo gabinete aparece o encaixe verde e E
 *     a recoloca. Esc devolve ao PC. Pelo painel do PC ("Tirar tampa lateral") a tampa fica encostada ao lado do PC.
 *   • A OUTRA tampa (direita, atrás da bandeja da placa-mãe) agora também sai (obj.pc.tampaDirAberta): aparece a bandeja de chapa com o
 *     recorte do backplate do processador, os rasgos de passagem de cabos com as bordas dobradas, os pontos de amarração, as cabeças dos
 *     parafusos dos espaçadores (standoffs), as nervuras prensadas, as dobras (abas) da frente e de trás e os trilhos de cima e de baixo.
 *   • E no painel da frente → ele sai (obj.pc.frenteFora) e vai para a mão (objeto 'pc-painel-frontal'): é OCO — casca de plástico de 2,5 mm
 *     com as laterais curvas de 22 mm, nervuras por dentro, as 6 garras (presilhas) que prendem no chassi, as torres dos parafusos e as
 *     aberturas das baias/USB/botões. Sem ele aparece a parede da frente do chassi (aberturas das baias, grade da ventoinha, furos das garras).
 * Medidas: as do gabinete do catálogo (L × A × P); chapa 0,8 mm; tampa com rebaixo prensado, trilhos enrolados e abas de encaixe.
 * JavaScript global puro; funciona em file:///. Depende de js/pc/pc-3d.js (PCSim3D), js/objetos/mao-itens.js (MaoItens) e ObjDet.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001;
  const S = () => window.PCSim, C = () => window.PCCatalogo, OD = () => window.ObjDet, MAO = () => window.MaoItens;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const _mt = {};
  function mat(T, chave, criar) { if (_mt[chave] && _mt[chave]._T === T) return _mt[chave]; const m = criar(); m.userData.compartilhado = true; m._T = T; _mt[chave] = m; return m; }
  function retArred(T, w, h, r, furo, cx, cy) {
    const s = furo ? new T.Path() : new T.Shape(), x0 = (cx || 0) - w / 2, y0 = (cy || 0) - h / 2; r = Math.min(r, w / 2, h / 2);
    if (furo) { s.moveTo(x0 + r, y0); s.absarc(x0 + r, y0 + r, r, -Math.PI / 2, -Math.PI, true); s.lineTo(x0, y0 + h - r); s.absarc(x0 + r, y0 + h - r, r, Math.PI, Math.PI / 2, true); s.lineTo(x0 + w - r, y0 + h); s.absarc(x0 + w - r, y0 + h - r, r, Math.PI / 2, 0, true); s.lineTo(x0 + w, y0 + r); s.absarc(x0 + w - r, y0 + r, r, 0, -Math.PI / 2, true); s.closePath(); return s; }
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
  }
  const gabDe = (id) => (C() && (C().get('gabinete', id) || C().get('gabinete', 'gab_mid_atx'))) || { L: 0.2, A: 0.45, P: 0.44, tampaSolida: true, cor: 0x1d1f23 };
  const hexCor = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');

  /* ═══════════════════════════ TAMPA LATERAL (peça) ═══════════════════════════ */
  /** Desenha a tampa DEITADA (face de fora para +y), comprimento P em z, altura A em x; base em y = 0. lado 'esq' | 'dir'. */
  function desenharTampa(T, P0, gab, lado, corOpc) {
    if (gab.tiny && window.MiniPC357) { MiniPC357.tampaSolta(T, P0, corOpc); return; }   /* [378ª] mini PC: a tampa é o "U" de cima com a frente oca */
    const A = gab.A - 0.006, P = gab.P - 0.006, cor = corOpc != null ? corOpc : (gab.cor != null ? gab.cor : 0x1d1f23), e = 0.0008;
    const solida = lado === 'dir' || gab.tampaSolida !== false;
    const ch = mat(T, 'gp_chapa_' + cor, () => new T.MeshLambertMaterial({ color: cor })), dentro = mat(T, 'gp_dentro_' + cor, () => new T.MeshLambertMaterial({ color: new T.Color(cor).multiplyScalar(0.8) }));
    if (!solida) {   /* vidro temperado 4 mm com a moldura de chapa e os 4 parafusos de cabeça grande */
      const vd = new T.Mesh(new T.BoxGeometry(A, 0.004, P), mat(T, 'gp_vidro', () => new T.MeshPhongMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.35, specular: 0xffffff, shininess: 90, depthWrite: false }))); vd.position.y = 0.002; vd.renderOrder = 2; P0.add(vd);
      const fum = new T.Mesh(new T.BoxGeometry(A - 0.03, 0.0006, P - 0.03), mat(T, 'gp_fume', () => new T.MeshLambertMaterial({ color: 0x0b0c0f, transparent: true, opacity: 0.25, depthWrite: false }))); fum.position.y = 0.0042; P0.add(fum);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const pz = new T.Mesh(new T.CylinderGeometry(0.0075, 0.0075, 0.006, 20), mat(T, 'gp_paraf_vidro', () => new T.MeshPhongMaterial({ color: 0x1a1b1e, specular: 0x666666, shininess: 50 }))); pz.position.set(a * (A / 2 - 0.02), 0.007, b * (P / 2 - 0.02)); P0.add(pz); });
      return;
    }
    /* chapa (0,8 mm) + rebaixo prensado no meio (sobe 1,5 mm) */
    P0.add(pos(new T.Mesh(new T.BoxGeometry(A, e, P), ch), 0, e / 2, 0));
    const reb = new T.Mesh(new T.ExtrudeGeometry(retArred(T, A * 0.78, P * 0.8, 0.012), { depth: 0.0015, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 6 }), ch); reb.rotation.x = -Math.PI / 2; reb.position.set(0, e, 0.004 * (lado === 'esq' ? 1 : -1)); P0.add(reb);
    /* trilhos enrolados em cima e embaixo (a borda dobrada em "C" que corre no chassi) */
    [-1, 1].forEach((s) => { const tr = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, P - 0.01, 10, 1, true, 0, Math.PI * 1.4), dentro); tr.rotation.x = Math.PI / 2; tr.rotation.y = s > 0 ? Math.PI : 0; tr.position.set(s * (A / 2 - 0.0018), -0.0022 + e, 0); P0.add(tr); P0.add(pos(new T.Mesh(new T.BoxGeometry(0.0008, 0.009, P - 0.012), dentro), s * (A / 2 - 0.004), -0.0045 + e, 0)); });
    /* aba de trás dobrada a 90° (com os 2 furos dos parafusos 6-32 e o rasgo de dedo) e as 5 abas de encaixe (ganchos) da frente */
    const zT = lado === 'esq' ? -P / 2 : P / 2, sZ = lado === 'esq' ? 1 : -1;
    const abaT = new T.Shape(); abaT.moveTo(-A / 2 + 0.006, 0); abaT.lineTo(A / 2 - 0.006, 0); abaT.lineTo(A / 2 - 0.006, 0.009); abaT.lineTo(-A / 2 + 0.006, 0.009); abaT.closePath();
    [0.28, 0.72].forEach((f) => { const fu = new T.Path(); fu.absarc(-A / 2 + A * f, 0.0048, 0.0018, 0, Math.PI * 2, true); abaT.holes.push(fu); });
    const ma = new T.Mesh(new T.ExtrudeGeometry(abaT, { depth: e, bevelEnabled: false, curveSegments: 10 }), dentro); ma.rotation.x = Math.PI / 2 * 0; ma.position.set(0, -0.009, zT + sZ * (lado === 'esq' ? 0 : e)); P0.add(ma);
    for (let i = 0; i < 5; i++) { const x = -A / 2 + A * (i + 0.5) / 5; P0.add(pos(new T.Mesh(new T.BoxGeometry(0.012, 0.0008, 0.008), dentro), x, -0.0045, -zT + sZ * -0.004)); P0.add(pos(new T.Mesh(new T.BoxGeometry(0.012, 0.005, 0.0008), dentro), x, -0.0022, -zT + sZ * -0.0002)); }
    /* rebaixo meia-lua de puxar (embaixo, atrás) */
    const ml = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.0012, 20, 1, false, 0, Math.PI), mat(T, 'gp_ml_' + cor, () => new T.MeshLambertMaterial({ color: new T.Color(cor).multiplyScalar(0.65) }))); ml.position.set(-A / 2 + 0.03, e + 0.0001, zT + sZ * 0.0005); ml.rotation.y = lado === 'esq' ? -Math.PI / 2 : Math.PI / 2; P0.add(ml);
    /* grade sobre a placa de vídeo/processador (furos redondos em quincôncio) só na esquerda */
    if (lado === 'esq' && gab.grelhaLateral) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d'); c.clearRect(0, 0, 256, 256); c.fillStyle = '#000';
      for (let j = 0, y = 8; y < 250; y += 12, j++) for (let x = 8 + (j % 2) * 6; x < 250; x += 12) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
      const tx = new T.CanvasTexture(cv); const gr = new T.Mesh(new T.PlaneGeometry(A * 0.36, P * 0.27), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, color: 0x000000 })); gr.rotation.x = -Math.PI / 2; gr.position.set(-A * 0.17, e + 0.0016, -P * 0.05); P0.add(gr);
    }
  }
  function pos(m, x, y, z) { m.position.set(x, y, z); return m; }

  /* ═══════════════════════════ PAINEL DA FRENTE OCO (peça e PC) ═══════════════════════════ */
  /**
   * Casca oca do painel da frente, DEITADA de costas (frente para +y, topo do painel para −z), base no chão (y = 0):
   * placa de 2,5 mm com as aberturas, laterais curvas de 22 mm, nervuras, 6 garras, 4 torres. Usa os rebaixos/faixa do gabinete das fotos
   * (galvanizado) ou a cor do gabinete nos outros estilos.
   */
  function desenharFrente(T, P0, gab, pecas) {
    const L = gab.L, A = gab.A, prof = 0.022, esp = 0.0025, cor = gab.estilo === 'galvanizado' ? 0x272a30 : (gab.cor != null ? gab.cor : 0x1d1f23);
    const plast = mat(T, 'gp_frente_' + cor, () => new T.MeshPhongMaterial({ color: cor, specular: gab.estilo === 'galvanizado' || gab.estilo === 'brilho' ? 0x9aa0aa : 0x222222, shininess: gab.estilo === 'galvanizado' || gab.estilo === 'brilho' ? 80 : 20, side: T.DoubleSide }));
    const dentro = mat(T, 'gp_frente_in_' + cor, () => new T.MeshLambertMaterial({ color: new T.Color(cor).multiplyScalar(0.7), side: T.DoubleSide }));
    /* contorno (cantos arredondados) com as aberturas: baias de 5,25" (com drive: vazada; sem drive: a tampa da baia fica no lugar), USB, POWER e a tomada de ar */
    const out = retArred(T, L - 0.002, A - 0.002, 0.012), opt = (pecas && pecas.optico) || [];
    const ab = [];
    for (let i = 0; i < (gab.baias525 || 0); i++) { const y = A / 2 - 0.014 - i * 0.043 - 0.0205; ab.push({ w: 0.148, h: 0.042, x: 0, y, tampa: !opt[i] }); }
    const fr = gab.frontal || {}, yU = (gab.frontal && fr.frontalY != null ? fr.frontalY : A - 0.06) - A / 2; if (fr.usbA) { const xs = fr.xUsb || [0.04, 0.054]; ab.push({ w: Math.max(...xs) - Math.min(...xs) + 0.016, h: 0.008, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: yU }); }
    ab.push({ w: L - 0.05, h: 0.016, x: 0, y: -A / 2 + 0.026, grade: true });
    ab.forEach((a) => out.holes.push(retArred(T, a.w, a.h, 0.0015, true, a.x, a.y)));
    const pw = gab.powerPos ? [gab.powerPos[0], gab.powerPos[1] * A - A / 2] : [L / 2 - 0.028, A / 2 - 0.048]; { const f = new T.Path(); f.absarc(pw[0], pw[1], 0.0095, 0, Math.PI * 2, true); out.holes.push(f); }
    const face = new T.Mesh(new T.ExtrudeGeometry(out, { depth: esp, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0025, bevelSegments: 3, curveSegments: 8 }), plast);
    /* casca: placa da frente (no plano XY, frente para +z) → deitada: frente para +y, topo para −z */
    const casca = new T.Group(); casca.add(face); face.position.z = prof - esp;
    /* laterais curvas (anel do contorno extrudado 22 mm) */
    const anel = retArred(T, L - 0.002, A - 0.002, 0.012); anel.holes.push(retArred(T, L - 0.002 - 2 * esp, A - 0.002 - 2 * esp, 0.010, true));
    casca.add(new T.Mesh(new T.ExtrudeGeometry(anel, { depth: prof - esp, bevelEnabled: false, curveSegments: 8 }), plast));
    /* nervuras por dentro (horizontais e verticais, 1,5 mm), as 4 torres dos parafusos e as 6 garras (presilhas) com o dente */
    const nerv = [];
    [-0.25, 0.0, 0.25].forEach((f) => nerv.push([L - 0.01, 0.0015, prof * 0.55, 0, f * A, prof * 0.45]));
    [-0.3, 0.3].forEach((f) => nerv.push([0.0015, A - 0.03, prof * 0.4, f * L, 0, prof * 0.5]));
    nerv.forEach(([w, h, d, x, y, z]) => casca.add(pos(new T.Mesh(new T.BoxGeometry(w, h, d), dentro), x, y, z)));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const tw = new T.Mesh(new T.CylinderGeometry(0.0035, 0.0035, prof - esp, 12), dentro); tw.rotation.x = Math.PI / 2; tw.position.set(a * (L / 2 - 0.016), b * (A / 2 - 0.03), (prof - esp) / 2); casca.add(tw); const fu = new T.Mesh(new T.CylinderGeometry(0.0013, 0.0013, 0.0002, 10), mat(T, 'gp_furo', () => new T.MeshBasicMaterial({ color: 0x000000 }))); fu.rotation.x = Math.PI / 2; fu.position.set(a * (L / 2 - 0.016), b * (A / 2 - 0.03), -0.0001); casca.add(fu); });
    [-0.3, 0.0, 0.3].forEach((f) => [-1, 1].forEach((s) => { const y = f * A, x = s * (L / 2 - esp - 0.001); casca.add(pos(new T.Mesh(new T.BoxGeometry(0.0015, 0.012, 0.014), dentro), x - s * 0.0008, y, -0.006)); const dente = new T.Mesh(new T.CylinderGeometry(0.0001, 0.0028, 0.012, 3), dentro); dente.rotation.set(0, 0, s * Math.PI / 2); dente.position.set(x - s * 0.0025, y, -0.012); casca.add(dente); }));
    /* tampas das baias vazias (com o friso do meio) e a grade de ar */
    ab.filter((a) => a.tampa).forEach((a) => { casca.add(pos(new T.Mesh(new T.BoxGeometry(a.w - 0.003, a.h - 0.003, 0.0025), plast), a.x, a.y, prof - 0.0012)); casca.add(pos(new T.Mesh(new T.BoxGeometry(0.0009, a.h - 0.008, 0.0008), dentro), a.x - 0.006, a.y, prof + 0.0002)); });
    const gr = ab.find((a) => a.grade); if (gr) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = hexCor(cor); c.fillRect(0, 0, 512, 64); for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) { c.clearRect(8 + i * 12.6 + (j % 2) * 6, 10 + j * 18, 8, 8); } const tx = new T.CanvasTexture(cv); casca.add(pos(new T.Mesh(new T.PlaneGeometry(gr.w, gr.h), new T.MeshLambertMaterial({ map: tx, transparent: true, alphaTest: 0.5, side: T.DoubleSide })), gr.x, gr.y, prof - esp / 2)); }
    /* faixa prata com POWER/RESET (gabinete das fotos) e o anel do POWER */
    if (gab.estilo === 'galvanizado') { const st = new T.Mesh(new T.ExtrudeGeometry(retArred(T, L - 0.036, 0.018, 0.009), { depth: 0.0018, bevelEnabled: false }), mat(T, 'gp_prata', () => new T.MeshPhongMaterial({ color: 0xc9cdd3, specular: 0xffffff, shininess: 80 }))); st.position.set(0, pw[1], prof + 0.0012); casca.add(st); }
    const an = new T.Mesh(new T.TorusGeometry(0.0105, 0.0016, 6, 24), dentro); an.position.set(pw[0], pw[1], prof + 0.0005); casca.add(an);
    /* placa do botão/LED por dentro (verde) com o fio até a presilha */
    casca.add(pos(new T.Mesh(new T.BoxGeometry(0.03, 0.014, 0.0016), mat(T, 'gp_pcb', () => new T.MeshLambertMaterial({ color: 0x14532d }))), pw[0], pw[1], 0.006));
    /* deita: frente para +y, topo para −z; base em y = 0 */
    casca.rotation.x = -Math.PI / 2; casca.position.y = 0; P0.add(casca);
    return casca;
  }

  /* ═══════════════════════════ tipos do catálogo (peças soltas) ═══════════════════════════ */
  function registrar() {
    const O = OD(); if (!O || !O.registrar || (O.REG && O.REG['pc-tampa-lateral'])) return !!(O && O.REG && O.REG['pc-tampa-lateral']);
    O.registrar('pc-tampa-lateral', {
      rotulo: 'Tampa lateral de gabinete (peça solta)', padrao: 'chapa', icone: '🪟', mao: true, nomeMao: 'a tampa lateral', naoApoio: true,
      modelos: { chapa: { rotulo: 'Tampa lateral (chapa ou vidro, do gabinete de origem)', info: 'E pega; com ela na mão, mire o lado aberto do gabinete e aperte E para recolocar.', w: 0.45, d: 0.46, h: 0.01, build: (P, c) => { const o = c.obj || {}, gab = gabDe(o.gabinete); const gr = new c.T.Group(); desenharTampa(c.T, gr, gab, o.lado === 'dir' ? 'dir' : 'esq', o.corChapa); c.g.add(gr); } } },
    });
    O.registrar('pc-painel-frontal', {
      rotulo: 'Painel da frente de gabinete (peça solta, oco)', padrao: 'oco', icone: '🔲', mao: true, nomeMao: 'o painel da frente', naoApoio: true,
      modelos: { oco: { rotulo: 'Painel da frente (casca de plástico com garras)', info: 'E pega; com ele na mão, mire a frente aberta do gabinete e aperte E para encaixar.', w: 0.2, d: 0.46, h: 0.025, build: (P, c) => { const o = c.obj || {}, gab = gabDe(o.gabinete); const gr = new c.T.Group(); desenharFrente(c.T, gr, gab, o.pecas || null); c.g.add(gr); } } },
    });
    return true;
  }

  /* ═══════════════════════════ tirar / recolocar ═══════════════════════════ */
  function view() { return window.View3D; }
  function dadosPeca(entity, qual) {
    const d = S().dadosPC(entity), gab = gabDe(d.pecas.gabinete);
    const corU = typeof entity.cor === 'string' && ['#1d1f23', '#15171a', '#16171a', '#141517', '#0d0e10'].indexOf(entity.cor.toLowerCase()) < 0 ? parseInt(entity.cor.slice(1), 16) : null;
    const base = { gabinete: gab.id, pcId: entity.id, nome: qual === 'frente' ? 'Painel da frente — ' + (entity.nome || 'PC') : 'Tampa lateral ' + (qual === 'dir' ? 'direita' : 'esquerda') + ' — ' + (entity.nome || 'PC') };
    if (gab.tiny) return Object.assign(base, { nome: 'Tampa — ' + (entity.nome || 'Mini PC'), modelo: 'chapa', lado: 'esq', largura: gab.L, profundidade: gab.P, altura: gab.A - 0.003, corChapa: typeof entity.cor === 'string' && /^#[0-9a-f]{6}$/i.test(entity.cor) ? parseInt(entity.cor.slice(1), 16) : gab.cor });   /* [378ª] */
    if (qual === 'frente') return Object.assign(base, { modelo: 'oco', pecas: { optico: d.pecas.optico || [] } });
    return Object.assign(base, { modelo: 'chapa', lado: qual, corChapa: corU != null ? corU : (gab.cor != null ? gab.cor : 0x1d1f23) });
  }
  const ehMini = (o) => !!(o && o.tipo === 'pc_mini');
  const CAMPO = { esq: 'tampaAberta', dir: 'tampaDirAberta', frente: 'frenteFora' };
  function aberto(entity, qual) { const pc = entity.pc || {}; return qual === 'esq' ? !!S().dadosPC(entity).tampaAberta : !!pc[CAMPO[qual]]; }
  function gravar(entity, qual, v) { S().gravarPC(entity.id, { [CAMPO[qual]]: v }); }
  /** tira a peça do PC e a põe na mão (Esc devolve) */
  function tirarParaMao(v, entity, qual) {
    if (!MAO() || !registrar()) { gravar(entity, qual, true); return; }
    const dados = dadosPeca(entity, qual), tipo = qual === 'frente' ? 'pc-painel-frontal' : 'pc-tampa-lateral';
    gravar(entity, qual, true);
    MAO().segurar(v, tipo, dados, { desfazer: () => { const o = S().obj(entity.id); if (o) gravar(o, qual, false); } });
    if (ehMini(entity)) { toast('🪟 Tampa do mini PC retirada (sai com o painel da frente e o parafuso de trás) — E deixa na mesa; mirando o mini PC, recoloca.'); return; }
    toast(qual === 'frente' ? '🔲 Painel da frente retirado (é oco: garras, nervuras e torres por dentro) — E deixa no cenário; mirando a frente do PC, encaixa.' : '🪟 Tampa lateral ' + (qual === 'dir' ? 'direita' : 'esquerda') + ' retirada — E deixa no cenário; mirando o lado aberto do PC, recoloca.');
  }
  /** chamado pelo pc-3d (trataClique3D) com a parte mirada; true = tratado */
  function acionar(v, entity, parte, hit, ctx) {
    if (!S() || !entity) return false;
    if (parte === 'tampa' && !aberto(entity, 'esq')) { tirarParaMao(v, entity, 'esq'); return true; }
    if (parte === 'tampaDir' && !aberto(entity, 'dir')) { tirarParaMao(v, entity, 'dir'); return true; }
    if (parte === 'frente' && ctx && ctx.tecla === 'E' && !aberto(entity, 'frente')) { tirarParaMao(v, entity, 'frente'); return true; }
    return false;
  }
  /** encaixes verdes para a peça na mão: o lado/frente aberto de um PC do mesmo gabinete */
  function alvosMao(v, tipo, mao) {
    if (tipo !== 'pc-tampa-lateral' && tipo !== 'pc-painel-frontal') return [];
    const eng = v && v._engine, out = []; if (!eng || !eng._pcRuntime || !S()) return out; const T = eng.THREE, d0 = mao && mao.dados || {};
    eng._pcRuntime.forEach((rt) => {
      if (rt.tipo !== 'desktop' || !rt.obj) return; const o = rt.obj, d = S().dadosPC(o), gab = gabDe(d.pecas.gabinete); if (d0.gabinete && gab.id !== d0.gabinete) return;
      const qual = tipo === 'pc-painel-frontal' ? 'frente' : (d0.lado === 'dir' ? 'dir' : 'esq'); if (!aberto(o, qual)) return;
      rt.grupo.updateMatrixWorld(true);
      if (gab.tiny) { out.push({ w: rt.grupo.localToWorld(new T.Vector3(0, gab.A, 0)), q: rt.grupo.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI)), rotulo: 'cima de ' + (o.nome || 'Mini PC'), acao: 'Recolocar a tampa', encaixar: () => { const ox = S().obj(o.id); if (ox) gravar(ox, qual, false); toast('🪟 Tampa recolocada e parafusada.'); } }); return; }   /* [378ª] */
      const loc = qual === 'frente' ? new T.Vector3(0, gab.A / 2 - 0.0, gab.P / 2 - 0.02) : new T.Vector3((qual === 'esq' ? -1 : 1) * (gab.L / 2 + 0.0005), gab.A / 2, 0);
      const w = rt.grupo.localToWorld(loc), qG = rt.grupo.getWorldQuaternion(new T.Quaternion());
      const qL = qual === 'frente' ? new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)) : new T.Quaternion().setFromEuler(new T.Euler(0, 0, qual === 'esq' ? Math.PI / 2 : -Math.PI / 2));
      out.push({ w, q: qG.clone().multiply(qL), rotulo: qual === 'frente' ? 'frente de ' + (o.nome || 'PC') : 'lado ' + (qual === 'esq' ? 'esquerdo' : 'direito') + ' de ' + (o.nome || 'PC'), acao: qual === 'frente' ? 'Encaixar o painel da frente' : 'Recolocar a tampa lateral', encaixar: () => { const ox = S().obj(o.id); if (ox) gravar(ox, qual, false); toast(qual === 'frente' ? '🔲 Painel da frente encaixado (as garras prenderam no chassi).' : '🪟 Tampa lateral recolocada.'); } });
    });
    return out;
  }
  /** [378ª] onde deixar a tampa do mini PC: ao lado dele, na mesma mesa, se couber sem nada em cima; senão, no chão. A conta de antes (22 cm para o
   *  lado, no chão) servia para gabinete de pé: numa mesa encostada na parede, a tampa ia parar dentro dela. */
  function lugarTampaMini(v, o, gab) {
    const ang = o.angulo || 0, c = Math.cos(ang), s = Math.sin(ang), el = +o.elevacao || 0, alt = (v._map.alturaPiso || 2.8) * (o.piso || 0), T = v._engine.THREE, a = gab.L / 2, b = gab.P / 2, em = (x, z) => ({ x: (o.x || 0) + x * c - z * s, y: (o.y || 0) + x * s + z * c });
    let ms = []; try { ms = MAO().malhasDeApoio(v._engine, {}) || []; } catch (e) { ms = []; } const rc = new T.Raycaster(), baixo = new T.Vector3(0, -1, 0);
    const cabe = (x, z) => [[0, 0], [-a, -b], [a, -b], [-a, b], [a, b], [-a, 0], [a, 0], [0, -b], [0, b]].every(([p, q]) => { const w = em(x + p * 0.96, z + q * 0.96); rc.set(new T.Vector3(w.x, alt + el + 0.35, w.y), baixo); rc.far = 0.5; const h = rc.intersectObjects(ms, false)[0]; return !!h && Math.abs(h.point.y - alt - el) < 0.008; });
    for (const d of [0.02, 0.06, 0.12]) for (const [x, z] of [[-(2 * a + d), 0], [2 * a + d, 0], [-(2 * a + d), 0.06], [2 * a + d, 0.06], [0, 2 * b + d]]) if (cabe(x, z)) return Object.assign(em(x, z), { elevacao: el });
    return Object.assign(em(0, 2 * b + 0.25), { elevacao: 0 });
  }
  /** pelo painel do PC: abrir deixa a tampa encostada ao lado do PC; fechar recolhe a tampa solta desse PC (se houver) */
  function ganchoPainel() {
    const s = S(); if (!s || s._gp297) return !!(s && s._gp297); s._gp297 = true;
    const orig = s.alternarTampa.bind(s);
    s.alternarTampa = function (objId) {
      const ab = orig(objId), v = view(), o = this.obj(objId); if (!v || !v._map || !o || !MAO() || !registrar()) return ab;
      try {
        if (ab && ehMini(o)) { const d = dadosPeca(o, 'esq'), l = lugarTampaMini(v, o, gabDe(d.gabinete)); MAO().criarObjeto(v, Object.assign({ tipo: 'pc-tampa-lateral', x: l.x, y: l.y, piso: o.piso || 0, elevacao: l.elevacao, angulo: o.angulo || 0 }, d)); }
        else if (ab) { const d = dadosPeca(o, 'esq'), gab = gabDe(d.gabinete), ang = o.angulo || 0, dx = -(gab.L / 2 + 0.22); MAO().criarObjeto(v, Object.assign({ tipo: 'pc-tampa-lateral', x: (o.x || 0) + dx * Math.cos(ang), y: (o.y || 0) + dx * Math.sin(ang), piso: o.piso || 0, elevacao: 0, angulo: ang }, d)); }
        else { const solta = (v._map.objects || []).find((q) => q.tipo === 'pc-tampa-lateral' && q.pcId === objId && q.lado !== 'dir'); if (solta) MAO().tirarObjeto(v, solta); }
      } catch (e) { console.warn('[297ª] tampa pelo painel', e); }
      return ab;
    };
    /* [366ª] Bancada: "tirar tampa lateral" dos DOIS lados (o botão alterna para "colocar tampa lateral"): a direita sai/entra igual à esquerda */
    s.alternarTampaDir366 = function (objId) {
      const o = this.obj(objId); if (!o) return; const ab = !(o.pc && o.pc.tampaDirAberta);
      this.comHistorico(ab ? 'Tirar tampa lateral direita' : 'Colocar tampa lateral direita', [objId], () => this.gravarPC(objId, { tampaDirAberta: ab }));
      const v = view(); if (!v || !v._map || !MAO() || !registrar()) return ab;
      try {
        if (ab) { const d = dadosPeca(o, 'dir'), gab = gabDe(d.gabinete), ang = o.angulo || 0, dx = gab.L / 2 + 0.22; MAO().criarObjeto(v, Object.assign({ tipo: 'pc-tampa-lateral', x: (o.x || 0) + dx * Math.cos(ang), y: (o.y || 0) + dx * Math.sin(ang), piso: o.piso || 0, elevacao: 0, angulo: ang }, d)); }
        else { const solta = (v._map.objects || []).find((q) => q.tipo === 'pc-tampa-lateral' && q.pcId === objId && q.lado === 'dir'); if (solta) MAO().tirarObjeto(v, solta); }
      } catch (e) { console.warn('[366ª] tampa direita pelo painel', e); }
      return ab;
    };
    return true;
  }

  /* ═══════════════════════════ no PC: bandeja (sem a tampa direita) e parede da frente (sem o painel) ═══════════════════════════ */
  /** X = contexto do construirDesktop ({ T, mk, add, caixa, cil, pos, gab, lay, chapa, rt, obj, p, d }) */
  function bandeja(X) {
    const { T, add, gab, lay, p } = X, { L, A, P } = lay, corB = gab.corChassi != null ? gab.corChassi : (gab.estilo === 'galvanizado' ? 0xaab0b6 : (X.chapa != null ? X.chapa : 0x2a2d33));
    const xT = L / 2 - 0.004, mb = lay.mb, matB = new T.MeshLambertMaterial({ color: corB, side: T.DoubleSide });
    /* chapa da bandeja (no plano YZ) com os recortes: backplate do processador, passagens de cabo (rasgos de cantos redondos), amarrações */
    const w = P - 0.03, h = A - 0.016, sh = retArred(T, w, h, 0.004);
    const furos = [];
    const zMb = (u) => lay.zR + u, yMb = (v) => lay.yT - v;   /* coordenadas da placa → gabinete */
    if (mb) { const s = lay.sock; furos.push({ w: 0.115, h: 0.095, z: zMb(s.u), y: yMb(s.v), r: 0.006 }); }
    const zFr = mb ? Math.min(P / 2 - 0.05, zMb(lay.wu) + 0.025) : 0.05;
    [0.25, 0.5, 0.75].forEach((f) => furos.push({ w: 0.018, h: 0.055, z: zFr, y: A * f, r: 0.009 }));   /* passagens de cabo na frente da placa */
    furos.push({ w: 0.07, h: 0.016, z: mb ? zMb(lay.wu * 0.55) : 0, y: 0.035, r: 0.008 });   /* passagem de baixo (cabos da fonte/frente) */
    if (gab.psuTopo) furos.push({ w: 0.06, h: 0.014, z: -P / 2 + 0.11, y: lay.yPsu - 0.06, r: 0.007 });   /* passagem dos cabos da fonte de cima */
    for (let i = 0; i < 6; i++) [0, 0.012].forEach((dz) => furos.push({ w: 0.0035, h: 0.0075, z: zFr + 0.03 + dz, y: 0.05 + i * (A - 0.1) / 5, r: 0.0015 }));   /* pontos de amarração (pares de rasgos) */
    furos.forEach((f) => { const zz = Math.max(-w / 2 + f.w / 2 + 0.004, Math.min(w / 2 - f.w / 2 - 0.004, f.z)), yy = Math.max(-h / 2 + f.h / 2 + 0.004, Math.min(h / 2 - f.h / 2 - 0.004, f.y - A / 2)); f.zz = zz; f.yy = yy; sh.holes.push(retArred(T, f.w, f.h, f.r, true, zz, yy)); });
    const ge = new T.ExtrudeGeometry(sh, { depth: 0.0008, bevelEnabled: false, curveSegments: 6 });
    const pl = new T.Mesh(ge, matB); pl.rotation.y = -Math.PI / 2; pl.position.set(xT, A / 2, 0); add(pl, 'carcaca');
    /* bordas dobradas para fora nas passagens de cabo (aro de 2 mm) */
    const aros = []; furos.filter((f) => f.w > 0.01).forEach((f) => { const a = retArred(T, f.w + 0.004, f.h + 0.004, f.r + 0.002); a.holes.push(retArred(T, f.w, f.h, f.r, true)); const m = new T.Mesh(new T.ExtrudeGeometry(a, { depth: 0.002, bevelEnabled: false, curveSegments: 6 }), matB); m.rotation.y = -Math.PI / 2; m.position.set(xT + 0.002, A / 2 + f.yy, f.zz); add(m, 'carcaca'); aros.push(m); });
    /* dobras (abas a 90°) na frente e atrás da bandeja e os trilhos de cima/baixo onde a tampa corre */
    [-1, 1].forEach((s) => add(pos(new T.Mesh(new T.BoxGeometry(0.012, h, 0.0008), matB), xT - 0.006, A / 2, s * w / 2), 'carcaca'));
    [0.006, A - 0.006].forEach((y) => add(pos(new T.Mesh(new T.BoxGeometry(0.008, 0.0008, P - 0.02), matB), xT + 0.003, y, 0), 'carcaca'));
    /* nervuras prensadas (hastes de reforço) na chapa */
    [0.3, 0.7].forEach((f) => { const n = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, w * 0.42, 10, 1, false, 0, Math.PI), matB); n.rotation.set(Math.PI / 2, 0, 0); n.position.set(xT + 0.0004, A * f, P / 2 - w * 0.3); add(n, 'carcaca'); });   /* [299ª] "ao retirar a lateral oposta ao acesso à placa mãe, ficam duas hastes saltadas para fora do chassi": o meio-cilindro estava girado com o eixo em X (furando a chapa para fora); agora deita ao longo da chapa (eixo em Z), com o lado curvo 0,25 mm para fora — a nervura prensada de verdade */
    /* cabeças dos parafusos dos espaçadores da placa (furos de fixação mATX/ATX) vistas por trás e o backplate do cooler */
    if (mb && window.PCGabGalv) {
      const acc = { met: [], fen: [] }, us = [0.0064, 0.1621, lay.wu - 0.012], vs = [0.0102, 0.1651, lay.hv - 0.012];
      us.forEach((u) => vs.forEach((v) => { if (u > lay.wu || v > lay.hv) return; const z = zMb(u), y = yMb(v); const f = furos[0]; if (f && Math.abs(z - f.zz) < f.w / 2 + 0.006 && Math.abs((y - A / 2) - f.yy) < f.h / 2 + 0.006) return; PCGabGalv.parafuso(T, acc, xT + 0.0009, y, z, '+x'); }));
      PCGabGalv.fecharParafusos(T, acc, add, 'carcaca');
      const s = lay.sock, bp = new T.Mesh(new T.BoxGeometry(0.0015, 0.07, 0.07), new T.MeshLambertMaterial({ color: 0x15161a })); bp.position.set(lay.xB + 0.0024, yMb(s.v), zMb(s.u)); add(bp, 'peca:placaMae:0');   /* traseira da placa: backplate / pinos do cooler */
      const pinos = (p && p.cooler) ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [];
      pinos.forEach(([a, b]) => { const pn = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0018, 0.004, 8), new T.MeshLambertMaterial({ color: 0xe9e3d1 })); pn.rotation.z = Math.PI / 2; pn.position.set(lay.xB + 0.004, yMb(s.v) + b * 0.0375, zMb(s.u) + a * 0.0375); add(pn, 'peca:cooler:0'); });
      /* solda e trilhas na traseira da placa (visíveis pelo recorte) */
      const cvS = document.createElement('canvas'); cvS.width = 256; cvS.height = 256; const c = cvS.getContext('2d'); c.fillStyle = '#1b2a22'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#c9cdd2'; for (let i = 0; i < 260; i++) { c.beginPath(); c.arc((i * 73) % 256, (i * 151) % 256, 1.6, 0, 7); c.fill(); } c.strokeStyle = 'rgba(160,200,170,.3)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(0, i * 9); c.lineTo(256, i * 9 + 20); c.stroke(); }
      const tr = new T.Mesh(new T.PlaneGeometry(lay.wu, lay.hv), new T.MeshLambertMaterial({ map: new T.CanvasTexture(cvS), side: T.DoubleSide })); tr.rotation.y = Math.PI / 2; tr.position.set(lay.xB + 0.0018, yMb(lay.hv / 2), zMb(lay.wu / 2)); add(tr, 'peca:placaMae:0');
    }
  }
  /** parede da frente do chassi (gabinetes sem a parede própria) quando o painel da frente está fora */
  function paredeFrontal(X) {
    const { T, add, gab, lay } = X, { L, A, P } = lay, cor = gab.corChassi != null ? gab.corChassi : 0x8f959c, matP = new T.MeshLambertMaterial({ color: cor, side: T.DoubleSide });
    const sh = retArred(T, L - 0.006, A - 0.006, 0.002), nB = gab.baias525 || 0;
    if (nB) sh.holes.push(retArred(T, 0.149, nB * 0.043, 0.001, true, 0, A / 2 - 0.014 - nB * 0.043 / 2 - 0.003));
    /* grade da ventoinha da frente (furos redondos em anel) e os furos das garras do painel */
    const cy = -A / 2 + 0.1; for (let r = 0.012; r < 0.05; r += 0.009) { const n = Math.max(6, Math.round(2 * Math.PI * r / 0.009)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, f = new T.Path(); f.absarc(Math.cos(a) * r, cy + Math.sin(a) * r, 0.0026, 0, Math.PI * 2, true); sh.holes.push(f); } }
    [-0.3, 0.0, 0.3].forEach((f) => [-1, 1].forEach((s) => sh.holes.push(retArred(T, 0.003, 0.013, 0.0008, true, s * (L / 2 - 0.009), f * A))));
    const ge = new T.ExtrudeGeometry(sh, { depth: 0.0008, bevelEnabled: false, curveSegments: 6 }); const pl = new T.Mesh(ge, matP); pl.position.set(0, A / 2, P / 2 - 0.004); add(pl, 'carcaca');
    [-1, 1].forEach((s) => add(pos(new T.Mesh(new T.BoxGeometry(0.0008, A - 0.01, 0.012), matP), s * (L / 2 - 0.004), A / 2, P / 2 - 0.011), 'carcaca'));   /* abas dobradas */
  }

  /* ═══════════════════════════ instalação ═══════════════════════════ */
  function instalar() {
    if (!window.PCSim || !window.ObjDet) return false;
    registrar(); ganchoPainel();
    if (MAO() && !MAO()._gp297) { MAO()._gp297 = true; MAO().registrarAlvos((v, tipo, mao) => alvosMao(v, tipo, mao)); }
    return !!MAO();
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); setTimeout(instalar, 4000); }
  /* documentação (Objetos › documentação) */
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false;
    D_['pc-tampa-lateral'] = { r: 'Tampa lateral de gabinete retirada (chapa ou vidro).', u: 'No PC: E na tampa tira (vai para a mão). E numa superfície deixa; com ela na mão, mire o lado aberto do mesmo gabinete e E recoloca. A direita (atrás da bandeja) também sai.', m: 'A − 6 mm × P − 6 mm do gabinete; chapa 0,8 mm.', faz: 'Rebaixo prensado, trilhos enrolados, aba de trás com os 2 furos 6-32, 5 ganchos na frente e o rebaixo meia-lua de puxar.' };
    D_['pc-painel-frontal'] = { r: 'Painel da frente de gabinete retirado — oco.', u: 'No PC: E no painel da frente tira (o POWER continua funcionando). Mirando a frente aberta do mesmo gabinete com ele na mão, E encaixa.', m: 'L × A do gabinete, 22 mm de profundidade, parede de 2,5 mm.', faz: 'Casca de plástico com as laterais curvas, nervuras, 4 torres de parafuso, 6 garras com dente, aberturas das baias (com as tampas das baias vazias), USB, POWER e a grade de ar.' };
    return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }
  window.PCGabPecas = { dadosPeca, gabDe, aberto, acionar, alvosMao, bandeja, paredeFrontal, desenharTampa, desenharFrente, registrar, instalar };
})();
