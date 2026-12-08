/* js/mascote-banheiro-357.js — [357ª, lote D] OS MASCOTES VÃO AO BANHEIRO + o JORNAL do catálogo (window.MascoteBanheiro357).
 *
 * Pedido (verbatim): "Sobre os mascotes, eles devem poder ir ao banheiro. Tendo banheiros no cenário, o mascote vai ao banheiro, fecha a porta,
 * senta-se no vaso santiário, lê um jornal (o jornal deve ser um objeto do catálogo existente de verdade) e faz as necessidades de verdade e puxa
 * a descarga."
 *
 * O que faz:
 *  • JORNAL (tipo 'jornal-357', categoria Casa, pode ir na mão): jornal standard (página de 32 × 56 cm) com o nome fictício "Diário do Catálogo";
 *    modelos dobrado (em cima de uma mesa/prateleira), aberto (página dupla) e pilha. É o MESMO construtor que o mascote usa para ler.
 *  • ROTINA DO BANHEIRO (Ovelha ou Urso, js/core/FriendlyCompanionNPC.js): havendo vaso sanitário (BathroomSanitarySystem, classe 'vaso') no andar
 *    alcançável, de tempos em tempos (ou no botão "🚻 Ir ao banheiro agora" do painel 🐑 Mascote) o mascote:
 *      1. pega um jornal do catálogo que esteja no mapa (o objeto some do lugar enquanto ele lê e volta no fim); sem nenhum no mapa, leva um
 *         exemplar do mesmo tipo de objeto;
 *      2. vai até a porta do banheiro (a porta mais perto do vaso que dá para o cômodo dele), abre, entra e FECHA a porta;
 *      3. abre a tampa (se estiver fechada), senta no vaso, abre o jornal e lê (vira as páginas; o balão mostra as manchetes);
 *      4. faz as necessidades de verdade (o cocô cai na água do vaso, com som) e usa o papel higiênico (o suporte/dispenser perto perde papel);
 *      5. levanta, vira e puxa a descarga (som, animação da água e o cocô vai embora), lava as mãos na pia se houver uma no banheiro,
 *      6. abre a porta, sai e a deixa como estava; devolve o jornal.
 *    Se for interrompido (chamado grave, clique nele, troca de mapa), levanta e arruma tudo (jornal, porta e cocô) na hora.
 *  • Painel 🐑 Mascote assistente › "🚻 Banheiro": vai sozinho (sim/não), frequência e o botão "Ir ao banheiro agora".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const M = () => window.FriendlyCompanionNPC, BSS = () => window.BathroomSanitarySystem, OD = () => window.ObjDet, CC = () => window.CatalogoCasa;
  const sortear = (l) => l[Math.floor(Math.random() * l.length)];
  const rotY = (o) => (window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0));
  const FREQ = { rara: 12, normal: 6, frequente: 2.5 };   /* minutos (de uso do 3D) entre as idas, no mínimo */

  /* ═════════════════════════ JORNAL (objeto do catálogo) ═════════════════════════ */
  const PW = 0.32, PH = 0.56;   /* página standard (formato do jornal brasileiro "standard", ~ 32 × 56 cm) */
  const MANCHETES = [
    ['Laboratório de física ganha máquina de Wimshurst', 'Faíscas de 6 cm encantam os alunos na feira de ciências'],
    ['Escola troca PCs antigos por minis de 1 litro', 'Computadores do tamanho de um livro gastam um terço da energia'],
    ['Chuva de novembro enche os reservatórios', 'Represas chegam a 78 % e o racionamento está descartado'],
    ['Biblioteca municipal amplia horário', 'Leitores poderão retirar livros até as 21 h nos dias úteis'],
    ['Time da casa vence o clássico por 2 a 1', 'Gol nos acréscimos garante a vaga na semifinal'],
    ['Feira de troca de livros reúne 3 mil pessoas', 'Organizadores já preparam a próxima edição para março'],
  ];
  function desenharPagina(g, w, h, idx, lado) {
    /* [360ª] "as coisas que são adicionadas devem aparecer nas notícias de um jeito jornalístico": as páginas usam as matérias do Diário do Catálogo (js/noticias-360.js) */
    const LST = (window.Noticias360 && Noticias360.manchetes(12)) || MANCHETES, [tit, sub] = LST[idx % LST.length], s = w / 320;
    g.fillStyle = '#f2eee3'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; g.textBaseline = 'top';
    if (lado === 'capa') {
      g.font = '700 ' + Math.round(34 * s) + 'px Georgia, serif'; g.textAlign = 'center'; g.fillText('Diário do Catálogo', w / 2, 12 * s);
      g.fillRect(10 * s, 54 * s, w - 20 * s, 2 * s); g.font = Math.round(9 * s) + 'px Arial'; g.fillText('Ano XII · nº ' + (window.Noticias360 ? Noticias360.edicao().toLocaleString('pt-BR') : '4.357') + ' · R$ 4,50 · edição fictícia', w / 2, 58 * s); g.fillRect(10 * s, 70 * s, w - 20 * s, 1 * s);
    } else { g.font = '700 ' + Math.round(11 * s) + 'px Georgia, serif'; g.textAlign = 'left'; g.fillText('Diário do Catálogo · ' + (lado === 'esq' ? 'Cidade' : 'Esportes e Cultura'), 10 * s, 10 * s); g.fillRect(10 * s, 26 * s, w - 20 * s, 1 * s); }
    const y0 = lado === 'capa' ? 78 * s : 34 * s; g.textAlign = 'left';
    g.font = '700 ' + Math.round(22 * s) + 'px Georgia, serif'; const pal = tit.split(' '); let lin = '', y = y0;
    pal.forEach((p) => { const t = lin ? lin + ' ' + p : p; if (g.measureText(t).width > w - 20 * s) { g.fillText(lin, 10 * s, y); y += 25 * s; lin = p; } else lin = t; }); if (lin) { g.fillText(lin, 10 * s, y); y += 27 * s; }
    g.font = 'italic ' + Math.round(11 * s) + 'px Georgia, serif'; g.fillText(sub, 10 * s, y); y += 20 * s;
    /* foto (cinza, formas simples) */
    const fx = 10 * s, fw = w * 0.56, fh = fw * 0.66; g.fillStyle = '#9a9a94'; g.fillRect(fx, y, fw, fh); g.fillStyle = '#6f6f69'; g.beginPath(); g.moveTo(fx, y + fh); g.lineTo(fx + fw * 0.35, y + fh * 0.45); g.lineTo(fx + fw * 0.6, y + fh * 0.75); g.lineTo(fx + fw * 0.8, y + fh * 0.5); g.lineTo(fx + fw, y + fh); g.fill(); g.fillStyle = '#cfcfc8'; g.beginPath(); g.arc(fx + fw * 0.78, y + fh * 0.25, fh * 0.12, 0, TAU); g.fill();
    /* colunas de texto (linhas cinza) */
    g.fillStyle = '#5b5b57'; const cols = 4, cw = (w - 20 * s - (cols - 1) * 6 * s) / cols;
    for (let c = 0; c < cols; c++) { const x = 10 * s + c * (cw + 6 * s), ini = x < fx + fw + 4 * s ? y + fh + 8 * s : y; for (let yy = ini; yy < h - 12 * s; yy += 5.5 * s) { if (Math.random() < 0.06) { yy += 6 * s; g.font = '700 ' + Math.round(8 * s) + 'px Georgia'; g.fillText(sortear(LST)[0].slice(0, 22), x, yy); yy += 6 * s; continue; } g.fillRect(x, yy, cw * (0.82 + Math.random() * 0.18), 2.2 * s); } }
  }
  const edJ = () => (window.Noticias360 ? '-' + Noticias360.versao() : '');   /* [360ª] edição nova = textura nova */
  const texPag = (K, idx, lado) => K.textura('jornal357-' + idx + '-' + lado + edJ(), (g, w, h) => desenharPagina(g, w, h, idx, lado), 320, 560);
  /** folha impressa dos dois lados, deitada no plano XZ, com a frente para +y */
  function folha(Q, K, w, d, x, y, z, idx, ladoCima, ladoBaixo) {
    Q.plano(w, d, x, y + 0.0003, z, texPag(K, idx, ladoCima), { rx: -Math.PI / 2 });
    Q.plano(w, d, x, y - 0.0003, z, texPag(K, idx + 1, ladoBaixo), { rx: Math.PI / 2 });
  }
  function jornalDobrado(P, c) { const K = c.K, pap = K.papel ? K.papel(0xeeeadf) : K.plastico(0xeeeadf, 0.9), e = 0.006; P.caixa(PW, e, PH / 2, 0, e / 2, 0, pap); P.plano(PW, PH / 2, 0, e + 0.0004, 0, K.textura('jornal357-capa-dobrada' + edJ(), (g, w, h) => { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 560; desenharPagina(cv.getContext('2d'), 320, 560, 0, 'capa'); g.drawImage(cv, 0, 0, 320, 280, 0, 0, w, h); }, 320, 280), { rx: -Math.PI / 2 }); }
  /** jornal aberto (página dupla). A página da direita é a parte 'pagina357' com o eixo na lombada (gira para virar a página). */
  function jornalAberto(P, c, idx0) {
    const K = c.K, i0 = idx0 || 0;
    P.caixa(0.002, 0.004, PH, 0, 0.002, 0, K.papel ? K.papel(0xe7e2d4) : K.plastico(0xe7e2d4, 0.9));   /* lombada (o volume das folhas dobradas) */
    folha(P, K, PW, PH, -PW / 2, 0.004, 0, i0 + 2, 'esq', 'capa');
    P.sub(0, 0.0045, 0, { parte: 'pagina357' }, (Q) => folha(Q, K, PW, PH, PW / 2, 0, 0, i0 + 3, 'dir', 'esq'));
  }
  function jornalPilha(P, c) { const K = c.K, pap = K.papel ? K.papel(0xeeeadf) : K.plastico(0xeeeadf, 0.9); for (let i = 0; i < 6; i++) { const y = i * 0.0065; P.caixa(PW, 0.006, PH / 2, (i % 2 ? 0.004 : -0.003), y + 0.003, (i % 3 - 1) * 0.004, pap, { ry: (i % 2 ? 0.03 : -0.02) }); } P.plano(PW, PH / 2, 0, 6 * 0.0065 + 0.0004, 0, texPag(K, 0, 'capa'), { rx: -Math.PI / 2 }); }
  function registrarJornal() {
    const R = CC(); if (!OD() || !OD().REG || !R || !R.reg) return false; if (OD().REG['jornal-357']) return true;
    R.reg('jornal-357', { rotulo: 'Jornal (Diário do Catálogo — edição fictícia; dobrado, aberto ou pilha)', icone: '📰', cat: 'casa', mao: true, nomeMao: 'o jornal', modelos: {
      dobrado: { rotulo: 'Jornal dobrado ao meio — 32 × 28 cm, 24 páginas', w: PW, d: PH / 2, h: 0.007, build: jornalDobrado, cor: 0xeeeadf },
      aberto: { rotulo: 'Jornal aberto na página dupla — 64 × 56 cm', w: 2 * PW, d: PH, h: 0.006, build: (P, c) => jornalAberto(P, c, 0), cor: 0xeeeadf },
      pilha: { rotulo: 'Pilha de jornais dobrados (6 edições)', w: PW + 0.01, d: PH / 2 + 0.01, h: 0.04, build: jornalPilha, cor: 0xeeeadf },
    } });
    return true;
  }
  (function tentar(n) { if (!registrarJornal() && n < 80) setTimeout(() => tentar(n + 1), 400); })(0);
  /** monta um jornal do catálogo fora do mapa (o exemplar que o mascote segura), com o mesmo construtor do tipo 'jornal-357' */
  function montarJornal(engine, modelo, idx) {
    const D = OD(), T = engine.THREE; if (!D || !D.kit || !D.Pecas) return null;
    const K = D.kit(engine, false, 0), P = new D.Pecas(T, K), c = { K, T, obj: null, W: PW, D: PH, H: 0.006 };
    if (modelo === 'aberto') jornalAberto(P, c, idx); else jornalDobrado(P, c);
    const g = new T.Group(); P.finalizar(g); g.traverse((m) => { m.raycast = () => {}; m.userData.semPick = true; m.castShadow = true; }); g.userData.semPick = true; return g;
  }

  /* ═════════════════════════ ROTINA DO BANHEIRO ═════════════════════════ */
  const opc = () => { const c = (M() && M().cfg) || {}; const o = c.banheiro357 || {}; return { ativo: o.ativo !== false, freq: o.freq || 'normal' }; };
  const mapasVivos = () => { const V = window.View3D; return [V && V._map, V && V._engine && V._engine.mapData].filter(Boolean).filter((m, i, a) => a.indexOf(m) === i); };
  const pisoDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0));
  function vasos(n) { const m = n.mapa(), B = BSS(); if (!m || !B) return []; return (m.objects || []).filter((o) => B.CAT[o.tipo] && B.CAT[o.tipo].classe === 'vaso' && !o.semEsgoto); }
  /** porta do banheiro: a mais perto do vaso (≤ 5 m, mesmo andar) cujo lado de dentro enxerga o vaso sem atravessar parede */
  function portaDoBanheiro(n, v) {
    const m = n.mapa(); if (!m || !window.Mapping) return null; let melhor = null;
    (m.portas || []).forEach((d) => {
      if (!d.parentWallId || (d.piso || 0) !== pisoDe(v)) return; let p; try { p = Mapping.resolveDoorWindowPos(m, d); } catch (e) { return; } if (!p || !p.wall) return;
      const w = p.wall, L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, nx = -(w.y2 - w.y1) / L, nz = (w.x2 - w.x1) / L, dist = Math.hypot(v.x - p.x, v.y - p.y); if (dist > 5) return;
      const lado = Math.sign((v.x - p.x) * nx + (v.y - p.y) * nz) || 1, dentro = { x: p.x + nx * lado * 0.55, z: p.y + nz * lado * 0.55 }, fora = { x: p.x - nx * lado * 0.6, z: p.y - nz * lado * 0.6 };
      if (!n.caminhoLivre(dentro.x, dentro.z, v.x, v.y)) return;
      if (!melhor || dist < melhor.dist) melhor = { d, dentro, fora, dist, porta: { x: p.x, z: p.y } };
    });
    return melhor;
  }
  function anguloPorta(d) { return (d.anguloAbertura != null && d.anguloAbertura !== '') ? +d.anguloAbertura : (d.aberta ? 90 : 0); }
  function moverPorta(d, ang) { mapasVivos().forEach((m) => { const x = (m.portas || []).find((q) => q.id === d.id); if (x) { x.anguloAbertura = ang; x.aberta = ang > 0; } }); }
  /** malhas 3D de um objeto do mapa (para esconder o jornal que o mascote pegou) */
  function malhasDo(engine, id) {
    /* os grupos do objeto (o mesmo critério de MaoItens.tirarObjeto). Escondidos pela ESCALA (quase 0), não pelo visible: o 3D liga/desliga o visible
       dos objetos pequenos pela distância da câmera e o jornal voltaria a aparecer no lugar enquanto o mascote o lê */
    const deste = (x) => x && x.userData && x.userData.pick && (x.userData.pick.id === id || (x.userData.pick.ref && x.userData.pick.ref.id === id));
    return ((engine && engine._group && engine._group.children) || []).filter((n) => { let a = deste(n); if (!a && n.traverse) n.traverse((x) => { if (deste(x)) a = true; }); return a; });
  }
  function somPlop(pos) { const A = window.UnifiedAudioManager; if (!A || !A.tocarEm) return; try { A.tocarEm(pos, (ctx, dest) => { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.25); return 0.3; }, { cat: 'efeitos', rotulo: 'mascote no banheiro', vol: 0.8, refDistance: 1 }); } catch (e) { /* sem som */ } }
  function somPapel(pos) { const A = window.UnifiedAudioManager; if (!A || !A.tocarEm) return; try { A.tocarEm(pos, (ctx, dest) => { const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.35), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * (0.5 + 0.5 * Math.sin(i / 300)); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.25; s.buffer = b; s.connect(f); f.connect(g); g.connect(dest); s.start(t); return 0.4; }, { cat: 'efeitos', rotulo: 'folhear o jornal', vol: 0.7, refDistance: 1 }); } catch (e) { /* sem som */ } }
  /** o cocô (desenho simples: 3 bolotas marrons empilhadas, como um emoji) */
  function coco(T) { const g = new T.Group(), mat = new T.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.55, metalness: 0.05 }); [[0.03, 0], [0.023, 0.022], [0.014, 0.04]].forEach(([r, y]) => { const s = new T.Mesh(new T.SphereGeometry(r, 12, 8), mat); s.scale.y = 0.62; s.position.y = y; g.add(s); }); const p = new T.Mesh(new T.ConeGeometry(0.008, 0.018, 8), mat); p.position.y = 0.054; g.add(p); g.traverse((m) => { m.raycast = () => {}; }); g.userData.semPick = true; return g; }

  /** Monta a fila de tarefas da ida ao banheiro. Devolve false se não há vaso alcançável. */
  function irAoBanheiro(n, avisar) {
    const Ta = M().Tarefas, B = BSS(); if (!B || !n) return false;
    const lista = vasos(n).filter((v) => pisoDe(v) === n.piso || window.NavegacaoAndares).sort((a, b) => (pisoDe(a) !== n.piso) - (pisoDe(b) !== n.piso) || Math.hypot(a.x - n.pos.x, a.y - n.pos.z) - Math.hypot(b.x - n.pos.x, b.y - n.pos.z));
    const v = lista[0]; if (!v) { if (avisar) n.falar(n.tipo === 'ovelha' ? 'Não achei nenhum banheiro por aqui… 🐑' : 'Não há vaso sanitário neste cenário.', 4, true); return false; }
    const m = n.mapa(), pv = pisoDe(v), ry = rotY(v), D = B.profDe ? B.profDe(v) : 0.6, zc = D / 2 - 0.243, fx = Math.sin(ry), fz = Math.cos(ry);
    const assento = { x: v.x + fx * (zc + 0.03), z: v.y + fz * (zc + 0.03) }, frente = { x: v.x + fx * (D / 2 + 0.28), z: v.y + fz * (D / 2 + 0.28) };
    const porta = portaDoBanheiro(n, v), jornalMapa = (m.objects || []).filter((o) => o.tipo === 'jornal-357' && pisoDe(o) === n.piso && !(+o.elevacao > 1.6)).sort((a, b) => Math.hypot(a.x - n.pos.x, a.y - n.pos.z) - Math.hypot(b.x - n.pos.x, b.y - n.pos.z))[0];
    const pia = (m.objects || []).find((o) => B.CAT[o.tipo] && B.CAT[o.tipo].classe === 'pia' && pisoDe(o) === pv && Math.hypot(o.x - v.x, o.y - v.y) < 4.5 && n.caminhoLivre(o.x, o.y, v.x, v.y));
    const S = n._banho357 = { v, porta, ang0: porta ? anguloPorta(porta.d) : 0, jornalObj: null, escondidas: [], jornal3D: null, coco: null, sentado: false, idx: Math.floor(Math.random() * MANCHETES.length) };
    const q = n.tarefas, add = (t) => { t.banho357 = true; q.adicionar(t); return t; };
    const passo = (rotulo, seg, iniciar, passoFn) => add({ tipo: 'banho', rotulo, limite: seg + 3, iniciar, passo(nn, dt) { return passoFn ? passoFn.call(this, nn, dt) : this.t >= seg; } });
    q.interromper(null);
    if (window.MascoteSuperficies345) n._comp345 = MascoteSuperficies345.opc(n.tipo).comp;   /* (o 345 descarta a fila quando o modo muda: marca o modo atual para a rotina não ser apagada no 1º quadro) */
    if (avisar !== 'silencio') add(Ta.falar(sortear(n.tipo === 'ovelha' ? ['Com licença, preciso ir ao banheiro! 🚻', 'Volto já… a natureza chama! 🐑', 'Hora de uma pausa no banheiro.'] : ['Vou ao banheiro, já volto.', 'Uma pausa rápida no banheiro.']), 3));
    /* 1. o jornal do catálogo que estiver no mapa */
    if (jornalMapa && n.caminhoLivre(n.pos.x, n.pos.z, jornalMapa.x, jornalMapa.y + 0.01) && Math.hypot(jornalMapa.x - n.pos.x, jornalMapa.y - n.pos.z) < 12) {
      const f = n.frenteDe(jornalMapa, 0.3); add(Object.assign(Ta.irPara(f.x, f.z, 'indo pegar o jornal'), { banho357: true }));
      passo('pegando o jornal', 0.8, function (nn) { S.jornalObj = jornalMapa; S.escondidas = malhasDo(nn.engine, jornalMapa.id); S.escondidas.forEach((x) => { x.userData._esc357 = x.scale.x; x.scale.setScalar(1e-4); }); segurar(nn, 'dobrado'); nn.tocar('lembrar'); });
    } else passo('pegando um jornal', 0.3, function (nn) { segurar(nn, 'dobrado'); });
    /* 2. a porta: abre, entra e fecha */
    const ir = (x, z, rot) => { const t = pv !== n.piso ? Ta.irParaAndar(x, z, pv, rot) : Ta.irPara(x, z, rot); t.banho357 = true; q.adicionar(t); };
    if (porta) {
      ir(porta.fora.x, porta.fora.z, 'indo ao banheiro');
      add(Ta.olharPara(porta.porta.x, porta.porta.z));
      passo('abrindo a porta', 0.7, function () { moverPorta(porta.d, 90); });
      add(Object.assign(Ta.irPara(porta.dentro.x, porta.dentro.z, 'entrando no banheiro'), { banho357: true }));
      add(Ta.olharPara(porta.porta.x, porta.porta.z));
      passo('fechando a porta', 0.8, function () { moverPorta(porta.d, 0); });
      add(Object.assign(Ta.irPara(frente.x, frente.z, 'indo ao vaso'), { banho357: true }));
    } else ir(frente.x, frente.z, 'indo ao vaso');
    /* 3. tampa, senta e lê */
    add(Ta.olharPara(v.x, v.y));
    passo('abrindo a tampa', 0.7, function () { const sn = v.sanit || {}; if (sn.tampa !== false && !sn.tampaAberta && !sn.assentoLevantado && B.acaoParteVaso) { try { B.acaoParteVaso(v, 'tampa', { grausPorSeg: 220 }); } catch (e) { /* ignora */ } } });
    passo('sentando no vaso', 0.6, function (nn) { S.chao = nn.pos.y; S.assento = { x: assento.x, z: assento.z, y: nn.pos.y + (+v.elevacao || 0) + 0.4, rumo: ry }; S.sentado = true; S.ref = { x: v.x, z: v.y }; nn.rumo = ry; nn.tocar('idle'); });
    passo('abrindo o jornal', 0.8, function (nn) { segurar(nn, 'aberto'); somPapel(posDe(nn)); });
    const leitura = 9 + Math.random() * 6;
    add({ tipo: 'banho', rotulo: 'lendo o jornal', limite: leitura + 4, banho357: true,
      iniciar(nn) { this.prox = 1.2; this.plop = leitura * 0.55; this.virou = 0; },
      passo(nn, dt) {
        if (this.t >= this.prox) { this.prox = this.t + 3.2 + Math.random() * 1.5; const LH = (window.Noticias360 && Noticias360.manchetes(12)) || MANCHETES, h = LH[(S.idx + this.virou) % LH.length][0]; nn.falar('📰 "' + h + '"', 3); }
        const fase = (this.t % 4.2) / 4.2; if (S.pagina) { S.pagina.rotation.z = fase > 0.82 ? -Math.PI * Math.min(1, (fase - 0.82) / 0.16) : 0; if (fase > 0.97 && !this._v) { this._v = true; this.virou++; somPapel(posDe(nn)); } else if (fase < 0.5) this._v = false; }
        if (this.plop != null && this.t >= this.plop) { this.plop = null; fazer(nn); }
        return this.t >= leitura;
      } });
    /* 4. papel, levanta e descarga */
    passo('usando o papel higiênico', 1.2, function (nn) { segurar(nn, null); somPapel(posDe(nn)); });
    passo('levantando', 0.5, function (nn) { levantar(nn, frente); });
    add(Ta.olharPara(v.x, v.y));
    passo('puxando a descarga', 2.4, function (nn) { nn.tocar('lembrar'); let r = null; try { r = B.acionar(v.id, 'npc'); } catch (e) { /* ignora */ } this.r = r; },
      function (nn, dt) { if (S.coco) { const k = Math.min(1, this.t / 2); S.coco.rotation.y += dt * 9; S.coco.scale.setScalar(Math.max(0.001, 1 - k)); S.coco.position.y = S.cocoY - 0.04 * k; } if (this.t >= 2.3) { tirarCoco(); return true; } return false; });
    add(Ta.falar(n.tipo === 'ovelha' ? 'Descarga dada! 🌀' : 'Pronto. Descarga dada.', 2));
    /* 5. lava as mãos */
    if (pia) { const f = n.frenteDe(pia, 0.32); add(Object.assign(Ta.irPara(f.x, f.z, 'indo lavar as mãos'), { banho357: true })); add(Ta.olharPara(pia.x, pia.y)); passo('lavando as mãos', 3, function () { try { B.acionar(pia.id, 'npc'); } catch (e) { /* ignora */ } }); }
    /* 6. sai e deixa a porta como estava */
    if (porta) {
      add(Object.assign(Ta.irPara(porta.dentro.x, porta.dentro.z, 'saindo do banheiro'), { banho357: true }));
      add(Ta.olharPara(porta.porta.x, porta.porta.z));
      passo('abrindo a porta', 0.7, function () { moverPorta(porta.d, 90); });
      add(Object.assign(Ta.irPara(porta.fora.x, porta.fora.z, 'saindo do banheiro'), { banho357: true }));
      passo('fechando a porta', 0.6, function () { moverPorta(porta.d, S.ang0); });
    }
    passo('devolvendo o jornal', 0.4, function (nn) { devolverJornal(nn); nn._banho357 = null; nn._ultimaIda357 = performance.now(); });
    add(Ta.falar(sortear(n.tipo === 'ovelha' ? ['Ufa! Bem melhor agora. 🌼', 'Voltei! E li as notícias.', 'Mãos lavadas, tudo certo! 🧼'] : ['De volta ao trabalho.', 'Voltei. As notícias estavam boas.']), 3));
    return true;

    function posDe(nn) { return { x: nn.pos.x, y: nn.pos.y + 0.4, z: nn.pos.z }; }
    function segurar(nn, modelo) {
      if (S.jornal3D) { if (S.jornal3D.parent) S.jornal3D.parent.remove(S.jornal3D); S.jornal3D = null; S.pagina = null; }
      if (!modelo) return; const g = montarJornal(nn.engine, modelo, S.idx); if (!g) return; const urso = nn.tipo === 'urso';
      if (modelo === 'aberto') { g.rotation.x = Math.PI / 2 - 0.35; g.position.set(0, urso ? 0.36 : 0.3, urso ? 0.25 : 0.47); g.scale.setScalar(0.7); }   /* na frente do focinho, com os olhos espiando por cima */   /* em pé na frente do rosto (escala de mascote: o jornal "lido" fica a 70 %) */
      else { g.position.set(urso ? 0.16 : 0.12, urso ? 0.3 : 0.38, 0.05); g.rotation.set(0, 0, Math.PI / 2.2); g.scale.setScalar(0.6); }   /* debaixo do braço */
      g.traverse((x) => { if (x.userData && x.userData.parte === 'pagina357') S.pagina = x; });
      nn.grupo.add(g); S.jornal3D = g;
    }
    function fazer(nn) {
      const T = nn.engine.THREE, c = coco(T); c.position.set(v.x + fx * (zc - 0.01), S.chao + (+v.elevacao || 0) + 0.272, v.y + fz * (zc - 0.01)); S.cocoY = c.position.y;
      nn.engine.scene.add(c); S.coco = c; somPlop({ x: c.position.x, y: c.position.y, z: c.position.z }); nn.tocar('preocupar');
    }
  }
  function tirarCoco() { const n = M() && M().npc, S = n && n._banho357; if (!S || !S.coco) return; if (S.coco.parent) S.coco.parent.remove(S.coco); S.coco.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); S.coco = null; }
  function levantar(n, frente) { const S = n._banho357; if (!S || typeof S !== 'object' || !S.sentado) return; S.sentado = false; n.pos.x = frente.x; n.pos.z = frente.z; n.pos.y = S.chao; n._yReal345 = S.chao; n.grupo.rotation.x = 0; }
  function devolverJornal(n) { const S = n._banho357; if (!S || typeof S !== 'object') return; if (S.jornal3D && S.jornal3D.parent) S.jornal3D.parent.remove(S.jornal3D); S.jornal3D = null; S.escondidas.forEach((x) => { x.scale.setScalar(x.userData._esc357 || 1); delete x.userData._esc357; }); S.escondidas = []; }
  /** interrompido no meio: levanta, devolve o jornal, tira o cocô (a descarga "automática") e devolve a porta como estava */
  function arrumar(n) {
    const S = n._banho357; if (!S || typeof S !== 'object') return;
    if (S.sentado) { const ry = rotY(S.v), D = BSS() && BSS().profDe ? BSS().profDe(S.v) : 0.6; levantar(n, { x: S.v.x + Math.sin(ry) * (D / 2 + 0.28), z: S.v.y + Math.cos(ry) * (D / 2 + 0.28) }); }
    devolverJornal(n); tirarCoco(); if (S.porta) moverPorta(S.porta.d, S.ang0); n._banho357 = null;
  }

  /* ═════════════════════════ ganchos no mascote ═════════════════════════ */
  function instalar() {
    const Ma = M(), C = Ma && Ma.FriendlyCompanionNPC; if (!C || !C.prototype) return false; if (C.prototype._banhoInst358) return true;
    if (window.MascoteSuperficies345 && !C.prototype._sup345) return false;   /* espera o 345 embrulhar primeiro (este fica por fora) */
    /* [358ª] a marca de "instalado" era C.prototype._banho357 — o MESMO nome da ida ao banheiro em andamento (n._banho357): todo mascote
       herdava `true`, o vigia achava que havia uma ida ao banheiro sem fila e chamava arrumar(), que dava erro a cada quadro — o mascote
       parava de decidir (girava um pouco, mexia as patas e não saía do lugar). A marca agora tem nome próprio e o vigia só aceita a sessão
       de verdade (objeto com o vaso). */
    C.prototype._banhoInst358 = true;
    const ap0 = C.prototype._aplicarPos, q0 = C.prototype.quadro, sr0 = C.prototype.sortearRotina, disp0 = C.prototype.dispose;
    C.prototype._aplicarPos = function () { const r = ap0.apply(this, arguments); const S = this._banho357; if (S && S.sentado && S.assento) { const a = S.assento; /* só o desenho vai para o assento: a posição lógica fica em frente ao vaso (o 345 não o vê "subindo" no vaso) */ this.grupo.position.set(a.x, a.y, a.z); this.grupo.rotation.y = a.rumo; this.grupo.rotation.x = -0.12; this.hitbox.center.set(a.x, a.y + 0.28, a.z); } return r; };
    C.prototype.quadro = function () {
      const S = this._banho357;
      if (S && typeof S === 'object' && S.v && Object.prototype.hasOwnProperty.call(this, '_banho357')) { const at = this.tarefas.atual; if (!(at && at.banho357) && !this.tarefas.fila.some((t) => t.banho357)) arrumar(this); }   /* a fila do banheiro foi descartada (interrompido): arruma tudo */
      return q0.apply(this, arguments);
    };
    C.prototype.sortearRotina = function () {
      const o = opc(), ia = window.MascoteSuperficies345 ? MascoteSuperficies345.opc(this.tipo) : { comp: 'autonomo' };
      if (o.ativo && (ia.comp === 'autonomo' || ia.comp === 'explorar')) {
        const ult = this._ultimaIda357 || (this._ultimaIda357 = performance.now()), passou = (performance.now() - ult) / 60000;
        if (passou >= (FREQ[o.freq] || 6) && Math.random() < 0.35 && irAoBanheiro(this, 'silencio')) return;
      }
      return sr0.apply(this, arguments);
    };
    C.prototype.dispose = function () { try { arrumar(this); } catch (e) { /* ignora */ } return disp0.apply(this, arguments); };
    return true;
  }
  function instalarPainel() {
    const Ma = M(), P = Ma && Ma.Painel; if (!P || !P.render) return false; if (P._r357) return true; P._r357 = true;
    const r0 = P.render;
    P.render = function () {
      const r = r0.apply(this, arguments);
      try {
        const c = this._p && this._p.corpo; if (!c || c.querySelector('.banho357')) return r; const o = opc();
        const box = document.createElement('div'); box.className = 'banho357'; box.style.cssText = 'margin:10px 0 4px;padding:8px;border:1px solid var(--border,#3a4250);border-radius:8px';
        box.innerHTML = '<div style="font-weight:600;margin-bottom:4px">🚻 Banheiro</div>'
          + '<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" data-b357="ativo"' + (o.ativo ? ' checked' : '') + '> Vai ao banheiro sozinho (havendo vaso sanitário no cenário)</label>'
          + '<label style="display:flex;gap:8px;align-items:center;margin:4px 0">Frequência <select data-b357="freq" style="flex:1">' + [['rara', 'Rara (a cada 12 min ou mais)'], ['normal', 'Normal (6 min ou mais)'], ['frequente', 'Frequente (2,5 min ou mais)']].map(([k, t]) => '<option value="' + k + '"' + (k === o.freq ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
          + '<button type="button" class="btn sm secondary" data-b357="agora">🚻 Ir ao banheiro agora</button>'
          + '<div style="font-size:12px;opacity:.7;margin-top:4px">Pega um 📰 jornal do catálogo (se houver no mapa), fecha a porta, senta, lê, faz as necessidades, dá a descarga, lava as mãos e sai.</div>';
        const ia = c.querySelector('.ia345'); if (ia && ia.parentNode) ia.parentNode.insertBefore(box, ia.nextSibling); else c.appendChild(box);
        const salvar = (k, v) => { const b = Object.assign({}, Ma.cfg.banheiro357 || {}, { [k]: v }); Ma.definir({ banheiro357: b }); };
        box.querySelector('[data-b357="ativo"]').onchange = (e) => salvar('ativo', e.target.checked);
        box.querySelector('[data-b357="freq"]').onchange = (e) => salvar('freq', e.target.value);
        box.querySelector('[data-b357="agora"]').onclick = () => { const n = Ma.npc; if (!n) { if (window.InfraUI) InfraUI.toast('Abra o "Ver em 3D" com o mascote ativo.', 'error'); return; } irAoBanheiro(n, true); };
      } catch (e) { console.warn('[Mascote 357]', e); }
      return r;
    };
    return true;
  }
  window.MascoteBanheiro357 = { irAoBanheiro: (avisar) => { const n = M() && M().npc; return n ? irAoBanheiro(n, avisar == null ? true : avisar) : false; }, arrumar, montarJornal, portaDoBanheiro, vasos, opc, MANCHETES, registrarJornal };
  let k = 0; const iv = setInterval(() => { const a = instalar(), b = instalarPainel(); if ((a && b) || ++k > 240) clearInterval(iv); }, 250);
})();
