/* =====================================================================================================================
 * [210ª] BusTransitLine — LINHAS DE ÔNIBUS PROGRAMADAS (prompt 8, parte 2). Tipo 'onibus' (categoria "🏙️ Objetos da cidade"),
 * window.ODOnibus. Os ônibus dirigem no MESMO laço de trânsito dos carros autônomos (js/objetos/od-transito.js), que chama
 * ODOnibus.extensao / manobra / limite.
 *
 * MODELOS (ABNT NBR 15570: largura máxima 2,60 m; padron até 14–15 m com 3º eixo direcional; articulado até 18,6 m):
 *   • padron 13,2 m × 2,55 m × 3,3 m (2 eixos);   • super padron 15 m × 2,6 m (3º eixo direcional atrás);
 *   • articulado 18,6 m: carro dianteiro de 11,2 m + sanfona + reboque de 7,4 m (eixo do reboque a 5,0 m da articulação).
 *   3 portas no lado DIREITO (frente, meio, trás), de folha dupla tipo plug: abrir/fechar = interpolação com TWEEN (Tween.js do app),
 *   1,2 s; 1ª fase sai 5 cm, 2ª desliza 0,55 m cada folha. Letreiro de LED (CanvasTexture âmbar em matriz de pontos) na frente, no lado
 *   e atrás ("102 CIRCULAR CENTRO-GUARITA", "405 DISTRITO INDUSTRIAL"…). Motorista: robô humanoide no posto de condução (lado esquerdo).
 * ARTICULAÇÃO (modelo cinemático de reboque): com o carro dianteiro no rumo θf e o reboque no rumo θr,
 *       dθr/dt = (v / Lr) · sin(θf − θr)        Lr = distância da articulação ao eixo do reboque (5,0 m)
 *   (o reboque "puxa" para o rumo do dianteiro; numa curva de raio R o ângulo de regime é ≈ asin(Lr/R)). A sanfona gira a metade.
 * LINHA E ROTA: obj.onibus = { linha, nome, inicio, fim (h decimais), rota, ativo, cor }. A rota é uma sequência de manobras para os
 *   cruzamentos — R = reto, D = direita, V = retorno — repetida em ciclo (ex.: 'R', 'RDRD'); sem a manobra pedida usa a reserva fixa
 *   reto → direita → retorno (determinística: o ônibus sempre faz o mesmo trajeto). Usa sempre a faixa da direita.
 * PONTOS: cada 'ponto-onibus' do mapa é ligado à rua/avenida onde está; atende os ônibus cuja MÃO passa do lado dele (direita do
 *   sentido de marcha). O ônibus freia pela curva v = √(2·1,3·d) até a porta da frente ficar alinhada ao abrigo, abre as portas,
 *   desembarca (2,1 s por passageiro, porta traseira) e embarca (2,5 s por passageiro, porta da frente — valores do TCQSM), fecha e segue.
 *   Os passageiros são bonecos que chegam ao abrigo (1 a cada 20–60 s, até 5) e andam até a porta.
 * HORÁRIO (TimeManager, relógio do cenário): fora de [início, fim) o letreiro mostra "RECOLHIDO", o ônibus não para nos pontos e não
 *   leva passageiros (volta para a garagem pelo mesmo trajeto). Semáforos, distância do veículo da frente, pedestres e o carro que você
 *   estiver dirigindo são respeitados pelo laço do trânsito; o carro dirigido bate no ônibus (colisores do modelo, inclusive o reboque).
 * PERSISTÊNCIA: posição/rumo ficam no próprio objeto (o.x/o.y/o.angulo, como os carros autônomos) e obj.onibus guarda passageiros a
 *   bordo e o índice da rota (InfraTipos.gravar, gravação silenciosa da simulação a cada 20 s). DISPOSE: letreiros (CanvasTexture) e
 *   bonecos dos pontos são liberados quando o ônibus/ponto sai da cena.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || null;
  const TEMPO = { embarque: 2.5, desembarque: 2.1, portas: 1.2, minimo: 2.0, bFreio: 1.3 };   /* s por passageiro (TCQSM), m/s² */
  const PRESETS = [{ linha: '102', nome: 'CIRCULAR CENTRO-GUARITA' }, { linha: '405', nome: 'DISTRITO INDUSTRIAL' }, { linha: '230', nome: 'TERMINAL HORIZONTE' }, { linha: '718', nome: 'VALE VERDE - ALVORADA' }];
  /* [257ª] modelos pelos fabricantes nacionais (Marcopolo, Caio, Busscar, Comil sobre chassis Mercedes-Benz, Volvo, Scania, VW) e pela
   * ABNT NBR 15570: fl = altura do piso (piso alto 0,88–1,05 m; piso baixo 0,37 m; rodoviário com salão alto sobre os bagageiros). */
  const MODELOS = {
    padron: { rotulo: 'Padron 13,2 m (motor traseiro, 3 portas, piso 0,88 m)', L: 13.2, W: 2.55, H: 3.3, eixos: [4.0, -3.3], portas: [5.35, 0.6, -1.6], art: false, fl: 0.88, motor: 'traseiro', tipo: 'urbano' },
    superpadron: { rotulo: 'Super padron 15 m (3º eixo direcional)', L: 15.0, W: 2.6, H: 3.35, eixos: [4.8, -4.1, -2.75], portas: [6.25, 2.3, -1.3], art: false, fl: 0.88, motor: 'traseiro', tipo: 'urbano', duplos: [false, true, false] },
    articulado: { rotulo: 'Articulado 18,6 m (sanfona, reboque)', L: 18.6, W: 2.55, H: 3.3, eixos: [6.6, -0.6], portas: [8.05, 1.6], art: true, xj: -1.9, Lr: 5.0, Lt: 7.4, eixoReb: -5.0, portaReb: -2.4, fl: 0.88, motor: 'traseiro', tipo: 'urbano' },
    basico: { rotulo: 'Básico 12,4 m (motor dianteiro, piso alto 1,05 m, 3 portas)', L: 12.4, W: 2.5, H: 3.3, eixos: [3.9, -2.05], portas: [5.15, 0.9, -3.4], art: false, fl: 1.05, motor: 'dianteiro', tipo: 'urbano' },
    piso_baixo: { rotulo: 'Piso baixo 12,9 m (sem degraus, 0,37 m, rampa)', L: 12.9, W: 2.55, H: 3.15, eixos: [3.75, -2.6], portas: [5.2, 1.2, -1.1], art: false, fl: 0.37, motor: 'traseiro', tipo: 'urbano' },
    micro: { rotulo: 'Micro-ônibus 8,4 m (1 porta, 2 + 1 bancos)', L: 8.4, W: 2.35, H: 3.0, eixos: [2.55, -1.75], portas: [3.75], folhas: 1, largPorta: 0.8, art: false, fl: 0.8, motor: 'dianteiro', tipo: 'micro', duplos: [false, true] },
    rodoviario: { rotulo: 'Rodoviário 14 m (poltronas, bagageiros, sanitário; salão a 1,40 m)', L: 14.0, W: 2.6, H: 3.75, eixos: [4.55, -3.55, -4.9], portas: [6.1], folhas: 1, largPorta: 0.8, art: false, fl: 1.4, motor: 'traseiro', tipo: 'rodoviario', duplos: [false, true, false] },
  };
  /* [258ª] "Coloque nomes fictícios em todos os veículos. Nenhum deve ter nome de marcas de empresas." — carroceria "Sabiá" sobre chassi "Tatu"
   * (nomes inventados); vão no rótulo do modelo e em letras na lateral esquerda e na traseira do ônibus. */
  const NOMES = { padron: ['Sabiá Cidade', 'Tatu U-280'], superpadron: ['Sabiá Cidade XL', 'Tatu U-320 6×2'], articulado: ['Sabiá Sanfona', 'Tatu A-360'], basico: ['Sabiá Básico', 'Tatu F-170'],
    piso_baixo: ['Sabiá Rente', 'Tatu LE-260'], micro: ['Sabiá Mirim', 'Tatu M-150'], rodoviario: ['Sabiá Estrada', 'Tatu R-420 6×2'] };
  Object.keys(NOMES).forEach((k) => { const m = MODELOS[k]; if (m && !m.nome) { m.nome = NOMES[k][0]; m.chassi = NOMES[k][1]; m.rotulo = m.nome + ' (chassi ' + m.chassi + ') · ' + m.rotulo; } });
  const cfgDe = (o) => { const c = Object.assign({ linha: '102', nome: 'CIRCULAR CENTRO-GUARITA', inicio: 5, fim: 23.5, rota: 'R', ativo: true, cor: '#1d4ed8', passageiros: 0, cobrador: true, ajoelhar: true }, o.onibus || {}); c.rota = String(c.rota || 'R').toUpperCase().replace(/[^RDV]/g, '') || 'R'; return c; };
  const modeloDe = (o) => MODELOS[OD.modeloDe(o)] || MODELOS.padron;
  /** Meia-frente, meia-traseira e largura (para a folga L₁/2 + L₂/2 + 2 m do trânsito). */
  function extensao(o) { const m = modeloDe(o), L = +o.largura || m.L, W = +o.profundidade || m.W; return { f: L / 2, t: L / 2, w: W }; }
  function operando(o) { const c = cfgDe(o); let h = 12; try { if (window.TimeManager && TimeManager.hora) h = TimeManager.hora(); } catch (e) { /* ignora */ } const a = +c.inicio, b = +c.fim; return a <= b ? h >= a && h < b : h >= a || h < b; }
  const textoLetreiro = (o) => { const c = cfgDe(o); return operando(o) ? (c.linha + ' ' + c.nome).trim() : 'RECOLHIDO'; };
  const horaTxt = (h) => { h = ((+h % 24) + 24) % 24; return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60) % 60).padStart(2, '0'); };
  const lerHora = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); return m ? cl(+m[1], 0, 24) + cl(+m[2], 0, 59) / 60 : null; };
  /** local do ônibus (x = frente, z = direita) → mundo (x, z do mapa). */
  const mundo = (o, lx, lz) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: o.x + c * lx - s * lz, z: o.y + s * lx + c * lz }; };

  // ─────────────────────────── letreiro de LED ───────────────────────────
  function desenharLetreiro(L, txt) {
    const g = L.cv.getContext('2d'), w = L.cv.width, h = L.cv.height; g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    let fs = h * 0.72; g.font = 'bold ' + fs + 'px Arial'; while (g.measureText(txt).width > w * 0.95 && fs > 10) { fs -= 1; g.font = 'bold ' + fs + 'px Arial'; }
    g.fillStyle = txt === 'RECOLHIDO' ? '#ff6a00' : '#ffb000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 1);
    g.fillStyle = 'rgba(0,0,0,0.55)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);   /* matriz de pontos */
    L.tex.needsUpdate = true; L.txt = txt;
  }
  function letreiro(T, w, h, larg, alt) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map: tex }), geo = new T.PlaneGeometry(larg, alt); return { cv, tex, mat, geo, txt: null };
  }

  // ─────────────────────────── malha ───────────────────────────
  /* [257ª] "Melhore o objeto ônibus por dentro, pesquise em sites de fabricantes, modelos, tipos, medidas e detalhe o interior e a
   * sistemática do ônibus. Deve ter os amortecedores para dar o molejo assim como os carros."
   * A carroceria deixou de ser um bloco maciço (os bancos ficavam enterrados): agora é uma CASCA — saia e chassi, piso com os poços das
   * portas e os degraus, laterais com janelas de verdade (vidro fixo embaixo e bandeira corrediça em cima, colunas pretas "vidro
   * colado"), cabeceiras sobre as portas, teto com forro, dutos do ar-condicionado e luminárias, frente com para-brisa grande e caixa do
   * letreiro, traseira com vidro e tampa do motor. Medidas pela ABNT NBR 15570 (ver assets/pesquisas/pesquisa-257-…md):
   *   • piso alto ≤ 0,92–1,05 m (padron/básico) · piso baixo ≤ 0,37 m · altura interna ≥ 2,0 m (micro 1,8 m);
   *   • degraus: espelho 12–27,5 cm (suspensão pneumática), piso ≥ 30 cm, borda amarela; 1º degrau ~0,36 m do solo;
   *   • bancos: assento 45 cm de largura (duplo 86 cm), 38–43 cm de profundidade, 38–50 cm de altura; passo de fileira ~72 cm;
   *   • corredor ≥ 55 cm; balaústres Ø 30–40 mm a cada ≤ 2 m, alternados; dois corrimãos superiores a ≤ 1,85 m; alças a 1,65–1,75 m;
   *   • janelas: peitoril 0,70–1,00 m, altura ≥ 0,80 m, 1,10–1,60 m de largura; amarelo de segurança (Munsell 5Y 8/12) nos apoios;
   *   • catraca de 4 braços com vão ≥ 40 cm e braço a 0,90–1,05 m; validador eletrônico; área da cadeira de rodas com cinto e
   *     assento basculante; botões de parada e painel "PARADA SOLICITADA".
   * O interior inteiro fica num sub-grupo ('interior_onibus') que só é desenhado perto da câmera; com "Não exibir o interior dos
   * veículos" (Configurações 3D) ele não é montado e os vidros ficam opacos e foscos. */
  const AMARELO = 0xf2b705;
  const semInterior = (eng) => !!(eng && eng._config && eng._config.veiculosSemInterior3D && !eng._estudio3d);
  /** Robô motorista sentado (frente +x), com alturas a partir do PISO (y = 0 no piso do salão; o chamador desloca para o piso do modelo).
   *  [258ª] banco a 0,45 m do piso (antes o robô ficava sentado no chão), pernas até os pedais, volante quase horizontal e a COLUNA DE
   *  DIREÇÃO descendo até atravessar o piso (lá embaixo ela entra na caixa de direção, montada no chassi — ver `direcao`). */
  function motorista(Q, x, z, fundo) {
    const K = Q.K, farda = K.pintado(0x1e3a8a), pele = K.metal(0x9aa3ad, 0.35), escuro = K.pintado(0x111827), banco = K.tecido(0x334155), metal = K.metal(0x374151, 0.4);
    Q.caixa(0.5, 0.1, 0.5, x - 0.05, 0.45, z, banco, { r: 0.03 }); Q.caixa(0.1, 0.72, 0.5, x - 0.32, 0.86, z, banco, { r: 0.03, rz: 0.08 });   /* banco */
    Q.cil(0.05, 0.07, 0.4, x - 0.05, 0.2, z, metal, { seg: 8 });   /* coluna pneumática do banco (do piso ao assento) */
    Q.caixa(0.24, 0.55, 0.4, x - 0.15, 0.8, z, farda, { r: 0.04 });   /* tronco */
    [-0.1, 0.1].forEach((dz) => { Q.caixa(0.44, 0.13, 0.13, x + 0.1, 0.56, z + dz, escuro); Q.caixa(0.12, 0.5, 0.12, x + 0.33, 0.3, z + dz, escuro); Q.caixa(0.22, 0.06, 0.1, x + 0.4, 0.03, z + dz, K.plastico(0x0b0c0e, 0.6)); });   /* coxas, canelas e pés */
    Q.caixa(0.2, 0.22, 0.2, x - 0.13, 1.2, z, pele, { r: 0.05 }); Q.caixa(0.02, 0.05, 0.14, x - 0.025, 1.22, z, K.emissor(0x38bdf8, 1.4)); Q.caixa(0.24, 0.06, 0.24, x - 0.12, 1.33, z, farda);   /* cabeça, visor, quepe */
    Q.cil(0.04, 0.04, 0.1, x - 0.13, 1.06, z, pele, { seg: 8 });   /* pescoço */
    const xv = x + 0.42, yv = 0.88, inc = 1.15;   /* volante: centro e inclinação (quase deitado, como nos ônibus) */
    [-0.17, 0.17].forEach((dz) => Q.tubo([[x - 0.13, 1.0, z + dz], [x + 0.14, 0.82, z + dz], [xv - 0.12, yv + 0.05, z + dz * 0.75]], 0.04, farda, { seg: 6 }));   /* braços até o aro */
    const fi = 0.4;   /* inclinação do aro em relação à horizontal (normal do aro apontando para o motorista) */
    Q.toro(0.24, 0.025, xv, yv, z, K.borracha(0x111111), { rx: -Math.PI / 2, ry: -fi, seg: 22 });
    Q.cil(0.05, 0.05, 0.06, xv, yv, z, escuro, { rz: fi, seg: 10 });   /* cubo do volante */
    Q.caixa(0.46, 0.02, 0.03, xv, yv, z, escuro, { rz: fi }); Q.caixa(0.03, 0.02, 0.46, xv, yv, z, escuro, { rz: fi });   /* raios */
    /* coluna de direção: do cubo do volante, inclinada para a frente e para baixo, até atravessar o piso */
    const base = [xv + 0.32, fundo != null ? fundo : -0.3, z]; void inc;
    Q.tubo([[xv + 0.02, yv - 0.04, z], [xv + 0.2, 0.42, z], [base[0], 0.02, z], base], 0.032, metal, { seg: 8 });
    Q.caixa(0.16, 0.06, 0.16, base[0], 0.02, z, escuro);   /* coifa de borracha na passagem do piso */
  }
  /** [258ª] Caixa de direção no chassi (debaixo do piso, onde a coluna termina) e a barra de direção até o braço da roda dianteira esquerda. */
  function direcao(Q, xb, fl, zb, xEixo, W) {
    const K = Q.K, aco = K.pintado(0x2b2f35), yb = Math.max(0.28, fl - 0.3);
    Q.caixa(0.26, 0.2, 0.22, xb, yb, zb, aco, { r: 0.03 });   /* caixa de direção (setor) */
    Q.cil(0.029, 0.029, Math.max(0.05, fl - yb), xb, (fl + yb) / 2, zb, K.metal(0x374151, 0.4), { seg: 8 });   /* fim da coluna até a caixa */
    Q.tubo([[xb, yb - 0.1, zb], [xb - 0.05, yb - 0.25, zb + 0.05], [xEixo + 0.32, 0.55, -(W / 2 - 0.42)]], 0.028, aco, { seg: 6 });   /* braço Pitman + barra de direção */
    Q.caixa(0.1, 0.1, 0.1, xEixo + 0.32, 0.55, -(W / 2 - 0.42), aco);   /* braço da manga de eixo */
  }
  /** Geometria da porta: vão (x0 ± larg/2), soleira yP (1º degrau ou o próprio piso baixo), topo e degraus internos. */
  function geoPorta(m, xp) {
    const fl = m.fl, larg = m.folhas === 1 ? (m.largPorta || 0.8) : 1.12, yP = fl > 0.5 ? 0.36 : fl, nD = fl > 0.5 ? Math.ceil((fl - yP) / 0.275 - 0.01) : 0;
    return { x: xp, larg, yP, yTop: Math.min(m.H - 0.36, yP + 1.95), nD, rise: nD ? (fl - yP) / nD : 0, prof: 0.3 };
  }
  /** Porta plug (1 ou 2 folhas) no lado direito (z = +W/2), com os degraus do poço e os corrimãos da entrada. */
  function porta(Q, gp, W, portas) {
    const K = Q.K, nF = gp.larg > 1 ? 2 : 1, lf = gp.larg / nF, hF = gp.yTop - gp.yP;
    for (let i = 0; i < nF; i++) {
      const d = nF === 2 ? (i ? 1 : -1) : 1, xc = gp.x + (nF === 2 ? d * lf / 2 : 0);
      const f = Q.sub(0, 0, 0, { parte: 'porta_onibus' }, (R) => {
        R.caixa(lf - 0.02, hF, 0.04, xc, gp.yP + hF / 2, W / 2 + 0.03, R.K.pintado(0x2a2f36));   /* quadro da folha */
        R.caixa(lf - 0.14, hF - 0.3, 0.02, xc, gp.yP + hF / 2 + 0.05, W / 2 + 0.055, R.K.vidro(0x22303d, 0.55));   /* vidro da folha (porta "flor da pele") */
        R.caixa(0.03, hF * 0.5, 0.03, xc - d * (lf / 2 - 0.06), gp.yP + hF * 0.5, W / 2 + 0.005, R.K.pintado(0x2a2f36));   /* puxador interno */
        R.caixa(lf - 0.04, 0.05, 0.05, xc, gp.yP + 0.03, W / 2 + 0.03, R.K.pintado(0x2a2f36));   /* borracha inferior */
      });
      f.userData.plug = { d, curso: nF === 2 ? lf * 0.98 : lf * 0.95 }; portas.push(f);
    }
    /* trilho superior e mecanismo (caixa do atuador) */
    Q.caixa(gp.larg * 2 + 0.2, 0.08, 0.06, gp.x, gp.yTop + 0.05, W / 2 + 0.02, K.pintado(0x111827));
    /* degraus do poço (espelhos e bordas amarelas) — fazem parte da carroceria (aparecem com a porta aberta) */
    for (let i = 0; i < gp.nD; i++) {
      const yT = gp.yP + i * gp.rise, zA = W / 2 - 0.06 - i * gp.prof, zB = zA - gp.prof;
      Q.caixa(gp.larg - 0.06, yT - 0.3 + 0.001, gp.prof, gp.x, (yT + 0.3) / 2, (zA + zB) / 2, K.pintado(0x4b5563));
      Q.caixa(gp.larg - 0.06, 0.012, 0.03, gp.x, yT + 0.006, zA - 0.015, K.pintado(AMARELO));
    }
    if (gp.nD === 0) Q.caixa(gp.larg - 0.06, 0.012, 0.03, gp.x, gp.yP + 0.006, W / 2 - 0.08, K.pintado(AMARELO));   /* piso baixo: borda amarela na soleira */
  }
  function portaInterior(I, gp, W) {
    /* corrimãos da entrada (Ø 35 mm, amarelos) dos dois lados do vão */
    [-1, 1].forEach((d) => I.tubo([[gp.x + d * (gp.larg / 2 + 0.05), gp.yP + 0.25, W / 2 - 0.12], [gp.x + d * (gp.larg / 2 + 0.05), gp.yP + 0.95, W / 2 - 0.12 - gp.nD * gp.prof * 0.6], [gp.x + d * (gp.larg / 2 + 0.05), gp.yTop - 0.05, W / 2 - 0.12 - gp.nD * gp.prof * 0.6]], 0.0175, I.K.pintado(AMARELO), { seg: 8 }));
  }
  const NOP = { caixa() {}, cil() {}, tubo() {}, toro() {}, esfera() {}, sub() { return null; } };
  /** Rodas (subgrupos que giram): eixo em x, raio 0,5 m; rodado duplo onde pedido. */
  function rodas(Q, xs, W, duplos, lista) {
    xs.forEach((x, i) => [-1, 1].forEach((s) => { const larg = duplos[i] ? 0.5 : 0.3; const r = Q.sub(x, 0.5, s * (W / 2 - 0.22 - larg / 2 + 0.15), { parte: 'roda' }, (R) => { R.cil(0.5, 0.5, larg, 0, 0, 0, R.K.borracha(), { rx: Math.PI / 2, seg: 18 }); R.cil(0.3, 0.3, larg + 0.02, 0, 0, 0, R.K.metal(0xb9bec4, 0.4), { rx: Math.PI / 2, seg: 14 }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; R.cil(0.025, 0.025, larg + 0.04, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, R.K.metal(0x6b7280, 0.4), { rx: Math.PI / 2, seg: 6 }); } }); lista.push(r); }));
  }
  /** [257ª] Suspensão pneumática visível em cada eixo: viga do eixo, bolsas de ar (foles), amortecedores inclinados e barra estabilizadora. */
  function suspensao(Q, xs, W, fl) {
    const K = Q.K, fole = K.borracha(0x1b1c1f), aco = K.pintado(0x2b2f35), cromo = K.metal(0x9aa0a6, 0.35), baixo = fl != null && fl < 0.6;
    xs.forEach((x) => {
      /* [258ª] piso baixo: eixo-portal só nas pontas (dentro das caixas de roda) — uma viga atravessando o salão furaria o piso */
      if (baixo) [-1, 1].forEach((s) => Q.caixa(0.18, 0.16, 0.5, x, 0.5, s * (W / 2 - 0.47), aco)); else Q.caixa(0.18, 0.16, W - 0.55, x, 0.5, 0, aco);   /* viga do eixo (unida às rodas) */
      [-1, 1].forEach((s) => {
        const z = s * (W / 2 - (baixo ? 0.42 : 0.62));
        [-0.32, 0.32].forEach((dx) => { Q.cil(0.14, 0.15, 0.24, x + dx, 0.72, z, fole, { seg: 14 }); Q.cil(0.16, 0.16, 0.03, x + dx, 0.855, z, aco, { seg: 14 }); Q.cil(0.12, 0.12, 0.03, x + dx, 0.585, z, aco, { seg: 14 }); });   /* bolsas de ar */
        Q.cil(0.035, 0.035, 0.32, x + 0.02, 0.62, z - s * 0.17, aco, { rx: s * 0.35, seg: 8 }); Q.cil(0.016, 0.016, 0.2, x + 0.02, 0.85, z - s * 0.12, cromo, { rx: s * 0.35, seg: 6 });   /* amortecedor */
      });
      if (!baixo) Q.cil(0.025, 0.025, W - 0.7, x - 0.45, 0.6, 0, aco, { rx: Math.PI / 2, seg: 6 });   /* barra estabilizadora */
    });
  }
  /** Faixas ao longo de x entre x0 e x1, cortadas pelos intervalos dados → [{ a, b, m (meio), arco, porta }]. */
  function faixas(x0, x1, arcos, portasX) {
    const pts = new Set([x0, x1]); arcos.concat(portasX).forEach(([a, b]) => { if (a > x0 && a < x1) pts.add(a); if (b > x0 && b < x1) pts.add(b); });
    const xs = [...pts].sort((a, b) => a - b), out = [];
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], mm = (a + b) / 2; if (b - a < 0.005) continue; out.push({ a, b, m: mm, arco: arcos.some(([p, q]) => mm > p && mm < q), porta: portasX.some(([p, q]) => mm > p && mm < q) }); }
    return out;
  }
  /** Casca de um módulo entre x0 (trás) e x1 (frente): lateral esquerda (s = −1) e direita (s = +1, com as portas), piso, teto,
   *  frente/traseira. I = Pecas do interior (ou null). */
  function modulo(Q0, I, x0, x1, W, H, cor, eixos, m, opc) {
    const K = (Q0 || I).K, Q = Q0 || NOP, fl = m.fl, branco = K.pintado(0xf3f4f6), coluna = K.pintado(0x16181b), pintura = K.pintado(cor), escuro = K.pintado(0x111827);
    const vid = opc.semInt ? K.borracha(0x1c242c) : K.vidro(0x22303d, 0.55), Lm = x1 - x0, xc = (x0 + x1) / 2, eW = 0.045;
    const ys = fl + (m.tipo === 'rodoviario' ? 0.55 : 0.8), yt = Math.min(H - 0.42, ys + (m.tipo === 'rodoviario' ? 1.15 : 1.0)), yR = H - 0.12, yArco = 1.1;
    const arcos = eixos.map((x) => [x - 0.68, x + 0.68]), gps = opc.portas || [], portasX = gps.map((g) => [g.x - g.larg / 2 - 0.02, g.x + g.larg / 2 + 0.02]);
    const xVidF = opc.frente ? x1 - 0.06 : x1, xVidT = opc.tras ? x0 + 0.06 : x0;
    /* chassi e piso */
    if (fl > 0.6) { Q.caixa(Lm - 0.2, 0.22, 0.16, xc, Math.min(0.6, fl - 0.17), -0.48, escuro); Q.caixa(Lm - 0.2, 0.22, 0.16, xc, Math.min(0.6, fl - 0.17), 0.48, escuro); }   /* longarinas (o piso baixo é monobloco) */
    if (m.tipo === 'rodoviario') { const bA = (eixos[0] - 0.75), bB = eixos[1] + 0.75; if (bA - bB > 1) Q.caixa(bA - bB, fl - 0.42, W - 0.1, (bA + bB) / 2, 0.36 + (fl - 0.42) / 2, 0, escuro); }   /* bagageiros inferiores */
    faixas(x0 + 0.05, x1 - 0.05, [], portasX).forEach((f) => {   /* piso (com o poço da porta recortado) */
      const g = f.porta ? gps.find((p) => Math.abs(p.x - f.m) < p.larg / 2 + 0.1) : null, zR = g && g.nD ? W / 2 - 0.06 - g.nD * g.prof : W / 2 - eW;
      Q.caixa(f.b - f.a, 0.06, zR + W / 2 - eW, f.m, fl - 0.03, (zR - W / 2 + eW) / 2, K.pintado(0x4b5563));
    });
    /* laterais */
    [-1, 1].forEach((s) => {
      const z = s * (W / 2 - eW / 2), F = faixas(x0, x1, arcos, s > 0 ? portasX : []);
      F.forEach((f) => {
        const w = f.b - f.a;
        if (f.porta) { Q.caixa(w, yR - (gps[0] ? Math.min(...gps.map((g) => g.yTop)) : yt) - 0.0, eW, f.m, (yR + Math.min(...gps.map((g) => g.yTop))) / 2 + 0.06, z, branco); return; }   /* cabeceira sobre a porta */
        const y0 = f.arco ? yArco : 0.32; if (ys > y0) Q.caixa(w, ys - y0, eW, f.m, (y0 + ys) / 2, z, pintura);   /* saia e painel abaixo das janelas */
        Q.caixa(w, yR - yt, eW, f.m, (yt + yR) / 2, z, branco);   /* faixa acima das janelas */
        if (I && ys > fl + 0.05) I.caixa(w, ys - fl, 0.02, f.m, (fl + ys) / 2, s * (W / 2 - eW - 0.012), I.K.plastico(0xe5e7eb, 0.6));   /* revestimento interno */
        if (I) I.caixa(w, yR - yt, 0.02, f.m, (yt + yR) / 2, s * (W / 2 - eW - 0.012), I.K.plastico(0xe5e7eb, 0.6));
      });
      /* janelas: corridas sem porta, com colunas pretas a cada ~1,45 m, vidro fixo + bandeira corrediça */
      let corrida = null; const corridas = [];
      F.forEach((f) => { if (f.porta) { if (corrida) corridas.push(corrida); corrida = null; } else if (!corrida) corrida = [f.a, f.b]; else corrida[1] = f.b; }); if (corrida) corridas.push(corrida);
      corridas.forEach(([a0, b0]) => {
        const a = Math.max(a0, xVidT), b = Math.min(b0, xVidF); if (b - a < 0.2) return;
        const n = Math.max(1, Math.round((b - a) / (m.tipo === 'rodoviario' ? 1.9 : 1.45))), passo = (b - a) / n;
        Q.caixa(b - a, yt - ys, 0.012, (a + b) / 2, (ys + yt) / 2, s * (W / 2 - 0.012), vid, { solta: !opc.semInt });
        for (let i = 0; i <= n; i++) {
          let xa = a + i * passo - (i === 0 || i === n ? 0.025 : 0.045), xb = a + i * passo + (i === 0 || i === n ? 0.025 : 0.045);
          if (i === n && b >= xVidF - 1e-6 && opc.frente) xb = x1;   /* [258ª] a última coluna fecha até a quina (sem fresta) */
          if (i === 0 && a <= xVidT + 1e-6 && opc.tras) xa = x0;
          Q.caixa(xb - xa, yt - ys, eW, (xa + xb) / 2, (ys + yt) / 2, z, coluna);
        }
        if (m.tipo !== 'rodoviario') Q.caixa(b - a, 0.03, 0.02, (a + b) / 2, ys + (yt - ys) * 0.58, s * (W / 2 + 0.002), coluna);   /* trilho da bandeira */
        Q.caixa(b - a, 0.025, eW + 0.01, (a + b) / 2, ys, z, coluna); Q.caixa(b - a, 0.025, eW + 0.01, (a + b) / 2, yt, z, coluna);
        if (I && m.tipo === 'rodoviario') { I.caixa(b - a, 0.02, 0.02, (a + b) / 2, yt - 0.03, s * (W / 2 - 0.06), I.K.plastico(0x6b7280, 0.6)); for (let i = 0; i < n; i++) I.caixa(0.12, yt - ys - 0.06, 0.03, a + i * passo + 0.11, (ys + yt) / 2 - 0.01, s * (W / 2 - 0.06), I.K.tecido(0x3b2f5c)); }   /* trilho e cortinas recolhidas junto às colunas */
      });
    });
    /* teto: chapa externa, forro, dutos do ar-condicionado com luminárias de LED, escotilhas */
    Q.caixa(Lm, 0.12, W, xc, H - 0.06, 0, branco, { r: 0.05 });
    [0.3, 0.7].forEach((f) => { const x = x0 + Lm * f; Q.caixa(0.7, 0.06, 0.7, x, H + 0.03, 0, K.pintado(0xd1d5db), { r: 0.02 }); });   /* escotilhas de emergência (60 × 60 cm) */
    if (I) {
      I.caixa(Lm - 0.1, 0.02, W - 0.12, xc, yR - 0.04, 0, I.K.plastico(0xe5e7eb, 0.6));
      [-1, 1].forEach((s) => {
        I.caixa(Lm - 0.3, 0.14, 0.32, xc, yR - 0.12, s * (W / 2 - 0.22), I.K.plastico(0xe5e7eb, 0.6));   /* duto do ar */
        I.caixa(Lm - 0.4, 0.02, 0.05, xc, yR - 0.19, s * (W / 2 - 0.36), I.K.emissor(0xfff7e6, 1.1));   /* luminária de LED */
        for (let x = x0 + 0.8; x < x1 - 0.6; x += 1.6) I.caixa(0.22, 0.01, 0.12, x, yR - 0.195, s * (W / 2 - 0.16), I.K.plastico(0x6b7280, 0.6));   /* difusores */
      });
    }
    /* frente */
    if (opc.frente) {
      const yW = fl > 1 ? 1.05 : Math.max(0.75, fl + 0.3), yWt = H - 0.45;
      /* [258ª] sem z-fighting: as peças da frente ficam ENTRE as laterais (largura W − 2·espessura) — antes a coluna preta do para-brisa
       *  e o painel/cabeceira tinham a face lateral no mesmo plano (z = ±W/2) da lateral azul/branca e "brigavam" na quina */
      const Wi = W - 2 * eW - 0.004;
      Q.caixa(0.06, yW - 0.32, Wi, x1 - 0.03, (0.32 + yW) / 2, 0, pintura, { r: 0.02 });   /* painel frontal */
      Q.caixa(0.04, yWt - yW, W - 0.1, x1 - 0.02, (yW + yWt) / 2, 0, vid, { solta: !opc.semInt });   /* para-brisa */
      Q.caixa(0.08, 0.06, Wi, x1 - 0.03, yW, 0, coluna); Q.caixa(0.08, yR - yWt, Wi, x1 - 0.04, (yWt + yR) / 2, 0, branco);
      [-1, 1].forEach((s) => Q.caixa(0.08, yWt - yW, 0.06, x1 - 0.04, (yW + yWt) / 2, s * (W / 2 - eW - 0.032), coluna));
      Q.caixa(0.2, 0.35, W + 0.03, x1 - 0.06, 0.62, 0, escuro);   /* para-choque (1,5 cm mais largo de cada lado: sem faces coincidentes) */
      [-1, 1].forEach((s) => { Q.caixa(0.04, 0.12, 0.38, x1 + 0.0, 0.98, s * (W / 2 - 0.35), K.emissor(0xf8fbff, 1.6)); Q.caixa(0.04, 0.06, 0.12, x1 + 0.0, 0.98, s * (W / 2 - 0.1), K.emissor(0xffa000, 1.2)); });
      Q.caixa(0.06, 0.34, W - 0.4, x1 + 0.01, H - 0.3, 0, coluna);   /* caixa do letreiro */
      /* [258ª] retrovisores "orelha de coelho": o braço sai da lateral (preso na faixa acima das janelas), vai para a frente e desce até a
       *  carcaça do espelho — antes o braço e o espelho flutuavam ao lado do ônibus */
      [-1, 1].forEach((s) => {
        const pA = [x1 - 0.16, yWt - 0.02, s * (W / 2 - 0.01)], pB = [x1 + 0.06, yWt + 0.06, s * (W / 2 + 0.16)], pC = [x1 + 0.28, yWt - 0.1, s * (W / 2 + 0.2)];
        Q.caixa(0.14, 0.12, 0.03, pA[0], pA[1], s * (W / 2 + 0.003), escuro);   /* base parafusada na lateral */
        Q.tubo([pA, pB, pC], 0.022, escuro, { seg: 6, curvo: true });
        Q.caixa(0.07, 0.44, 0.25, pC[0], pC[1] - 0.24, pC[2], escuro, { r: 0.03 });   /* carcaça */
        Q.caixa(0.01, 0.38, 0.2, pC[0] - 0.037, pC[1] - 0.24, pC[2], K.metal(0xdfe6ee, 0.05));   /* espelho (virado para o motorista) */
      });
      Q.caixa(0.02, 0.02, 0.9, x1 + 0.03, yW + 0.05, -0.3, coluna, { rx: 0.3 }); Q.caixa(0.02, 0.02, 0.9, x1 + 0.03, yW + 0.05, 0.6, coluna, { rx: -0.3 });   /* limpadores */
    }
    /* traseira */
    if (opc.tras) {
      Q.caixa(0.06, yR - 0.32, W - 2 * eW - 0.004, x0 + 0.03, (0.32 + yR) / 2, 0, pintura, { r: 0.02 });   /* [258ª] entre as laterais */
      Q.caixa(0.03, Math.min(0.75, yR - fl - 1.0), W - 0.6, x0 - 0.002, yR - 0.15 - Math.min(0.75, yR - fl - 1.0) / 2, 0, vid, { solta: !opc.semInt });
      Q.caixa(0.2, 0.35, W + 0.03, x0 + 0.06, 0.62, 0, escuro);
      [-1, 1].forEach((s) => Q.caixa(0.04, 0.3, 0.16, x0 - 0.01, 1.15, s * (W / 2 - 0.2), K.emissor(0xff2020, 1.4)));
      if (m.motor === 'traseiro') Q.caixa(0.04, 0.5, 1.4, x0 - 0.01, 0.75, 0, escuro);   /* grade do motor */
    }
    if (opc.ar) Q.caixa(2.8, 0.3, 1.9, opc.ar, H + 0.15, 0, K.pintado(0xd1d5db), { r: 0.06 });   /* condicionador de ar no teto */
    return { ys, yt, yR };
  }
  /** Interior urbano/micro/rodoviário de um módulo: caixas de roda, bancos, balaústres, corrimãos, alças, botões, área da cadeira de
   *  rodas, catraca + validador + cobrador, posto do motorista, tampa do motor, sanitário e bagageiros (rodoviário). Devolve os assentos
   *  (para os passageiros sentados) e as peças animadas. */
  function interiorModulo(I, x0, x1, W, H, eixos, m, opc, cfg, saida) {
    const K = I.K, fl = m.fl, yR = H - 0.12, tecido = K.tecido(m.tipo === 'rodoviario' ? 0x312e81 : 0x1e3a8a), casca = K.plastico(0x9aa3ad, 0.5), amarelo = K.pintado(AMARELO), inox = K.metal(0xc7ccd1, 0.25), vermelho = K.emissor(0xdc2626, 0.6);
    const aisle = m.tipo === 'micro' ? 0.45 : 0.62, bloco = m.tipo === 'micro' ? 0.86 : (W - 0.1 - aisle) / 2, gps = opc.portas || [];
    const ocupado = [];   /* intervalos [xa, xb, lado] sem bancos */
    /* caixas de roda */
    eixos.forEach((x) => [-1, 1].forEach((s) => { const h = 1.18 - fl; if (h > 0.05) { I.caixa(1.36, h, 0.5, x, fl + h / 2, s * (W / 2 - 0.3), K.plastico(0x6b7280, 0.6), { r: 0.04 }); } }));
    /* posto do motorista, catraca, cobrador (só no módulo da frente) */
    let xBancos1 = x1 - 0.3;
    if (opc.frente) {
      const xp = x1 - 0.42, yP = fl + 0.72;
      I.caixa(x1 - 0.065 - (xp - 0.25), 0.22, W / 2 + 0.12, (x1 - 0.065 + xp - 0.25) / 2, yP, -W / 4 + 0.09, K.plastico(0x111827, 0.5), { r: 0.04 });   /* painel (encostado no para-brisa) */
      I.caixa(0.3, yP - 0.11 - fl, W / 2 - 0.13, x1 - 0.215, (fl + yP - 0.11) / 2, -W / 4 - 0.035, K.plastico(0x111827, 0.5));   /* console do painel até o piso (à frente dos pedais) */
      I.caixa(0.012, 0.13, 0.32, xp - 0.26, yP + 0.13, -W / 2 + 0.62, K.textura('painelOnibus', (g, w, h) => { g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e5e7eb'; g.lineWidth = 3; [0.3, 0.7].forEach((f) => { g.beginPath(); g.arc(w * f, h * 0.55, h * 0.32, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); }); g.fillStyle = '#22c55e'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText('AR 8.5 bar', w / 2, h * 0.92); }, 256, 96, { emissive: 0x222222 }), { rz: 0.4 });
      I.caixa(0.15, 0.06, 0.3, xp - 0.1, yP + 0.14, -W / 2 + 1.05, K.plastico(0x111827, 0.5));   /* tela do itinerário / câmeras (sobre o painel) */
      I.caixa(0.3, 0.05, 0.18, xp - 0.05, yP + 0.135, -0.1, K.plastico(0x111827, 0.6));   /* caixa de comandos (portas, ajoelhamento) sobre o painel */
      [[-0.1, 0.04, 0xf97316], [-0.07, 0.04, 0x22c55e], [-0.13, 0.04, 0xef4444]].forEach(([dz, r, c]) => I.cil(0.012, 0.012, 0.02, xp - 0.1, yP + 0.165, dz + 0.05 * (c === 0x22c55e ? 1 : c === 0xef4444 ? -1 : 0), K.emissor(c, 0.8), { seg: 8 }));
      if (m.motor === 'dianteiro') { I.caixa(1.1, 0.55, 0.6, x1 - 1.15, fl + 0.275, -0.05, K.plastico(0x6b7280, 0.6), { r: 0.06 }); }   /* tampa do motor dianteiro */
      const xAnt = x1 - 1.65;   /* anteparo atrás do motorista: chapa + vidro */
      I.caixa(0.04, 0.8, W / 2 - 0.35, xAnt, fl + 0.4, -W / 4 - 0.12, K.plastico(0xe5e7eb, 0.6)); I.caixa(0.02, 0.6, W / 2 - 0.35, xAnt, fl + 1.1, -W / 4 - 0.12, K.vidro(0x22303d, 0.55));
      ocupado.push([xAnt, x1, -1]);
      const g0 = gps[0];
      if (g0) ocupado.push([g0.x - g0.larg / 2 - 0.4, x1, 1]);
      if (m.tipo !== 'rodoviario') {
        const xCat = g0 ? g0.x - g0.larg / 2 - 0.75 : x1 - 2.2, zCat = -0.18, yC = fl;
        /* catraca de 4 braços: pedestal + rotor (gira a cada embarque) + validador */
        I.caixa(0.32, 0.95, 0.3, xCat, yC + 0.475, zCat - 0.12, inox, { r: 0.02 });
        I.caixa(0.36, 0.05, 0.34, xCat, yC + 0.97, zCat - 0.12, K.plastico(0x111827, 0.5));
        saida.catraca = I.sub(xCat, yC + 0.97, zCat - 0.12, { parte: 'catraca' }, (R) => {   /* eixo vertical, 4 braços horizontais (um atravessa o corredor) */
          for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; R.cil(0.02, 0.02, 0.48, 0.25 * Math.cos(a), 0, 0.25 * Math.sin(a), R.K.metal(0xc7ccd1, 0.25), { rz: Math.PI / 2, ry: -a, seg: 8 }); }
          R.cil(0.06, 0.06, 0.1, 0, 0, 0, R.K.metal(0xc7ccd1, 0.25), { seg: 12 });
        });
        I.cil(0.02, 0.02, 1.25, xCat + 0.35, yC + 0.62, zCat - 0.15, inox, { seg: 8 });   /* poste do validador */
        I.caixa(0.08, 0.2, 0.14, xCat + 0.39, yC + 1.28, zCat - 0.15, K.plastico(0x111827, 0.5), { r: 0.02 });
        I.caixa(0.005, 0.07, 0.09, xCat + 0.432, yC + 1.32, zCat - 0.15, K.emissor(0x22c55e, 1.1));   /* tela do validador */
        I.caixa(0.005, 0.04, 0.08, xCat + 0.432, yC + 1.22, zCat - 0.15, K.emissor(0x22c55e, 1.1));   /* área de aproximação do cartão */
        if (cfg.cobrador && m.tipo !== 'micro') {   /* posto do cobrador: banco virado para o corredor, balcão e anteparo de vidro */
          I.caixa(0.45, 0.08, 0.42, xCat - 0.05, fl + 0.62, W / 2 - 0.38, tecido); I.caixa(0.45, 0.5, 0.06, xCat - 0.05, fl + 0.9, W / 2 - 0.12, tecido);
          I.cil(0.04, 0.05, 0.55, xCat - 0.05, fl + 0.3, W / 2 - 0.38, K.plastico(0x111827, 0.5), { seg: 8 });
          I.caixa(0.5, 0.05, 0.3, xCat - 0.05, fl + 0.95, W / 2 - 0.75, K.plastico(0x111827, 0.5)); I.caixa(0.04, 0.92, 0.3, xCat + 0.17, fl + 0.46, W / 2 - 0.75, K.plastico(0xe5e7eb, 0.6));   /* balcão com o pé até o piso */
          I.caixa(0.04, 0.9, 0.6, xCat + 0.3, fl + 0.45, W / 2 - 0.36, K.plastico(0xe5e7eb, 0.6)); I.caixa(0.02, 0.6, 0.6, xCat + 0.3, fl + 1.2, W / 2 - 0.36, K.vidro(0x22303d, 0.55));   /* anteparo: chapa do piso + vidro em cima */
          ocupado.push([xCat - 0.55, xCat + 0.45, 1]);
        }
        ocupado.push([xCat - 0.3, xCat + 0.5, -1]);
        xBancos1 = xCat - 0.45;
        /* painel "PARADA SOLICITADA" no teto, virado para trás */
        I.caixa(0.06, 0.16, 0.8, x1 - 1.0, yR - 0.13, 0.25, K.plastico(0x111827, 0.5));   /* [258ª] preso no forro */
        saida.solicita = new I.T.MeshStandardMaterial({ color: 0x3f0d0d, emissive: 0xff2a2a, emissiveIntensity: 0.05, roughness: 0.4 });
        I.caixa(0.005, 0.1, 0.72, x1 - 1.032, yR - 0.13, 0.25, saida.solicita, { solta: true });
      } else {
        /* rodoviário: divisória do motorista com porta e monitor de TV */
        I.caixa(0.05, yR - fl - 0.05, W / 2 - 0.4, x1 - 1.9, (fl + yR) / 2, -W / 4 - 0.2, K.plastico(0xe5e7eb, 0.6));
        I.caixa(0.05, yR - fl - 0.6, W / 2 - 0.55, x1 - 1.9, (fl + yR - 0.55) / 2, W / 4 + 0.27, K.plastico(0xe5e7eb, 0.6));
        I.caixa(0.04, 0.32, 0.55, x1 - 1.95, yR - 0.21, 0, K.plastico(0x111827, 0.5));   /* monitor preso no teto */
        ocupado.push([x1 - 1.95, x1, -1], [x1 - 1.95, x1, 1]);
        xBancos1 = x1 - 2.1;
      }
    }
    /* área da cadeira de rodas: lado esquerdo, em frente à porta do meio (ou atrás da catraca) */
    const gM = gps.length > 1 ? gps[1] : null;
    if (m.tipo !== 'rodoviario' && (gM || opc.frente) && !opc.semCadeira) {
      const xc = gM ? gM.x : xBancos1 - 0.9, xa = xc - 0.8, xb = xc + 0.8;
      I.caixa(xb - xa, 0.6, 0.04, xc, fl + 0.6, -W / 2 + 0.087, K.plastico(0x6b7280, 0.6), { r: 0.02 });   /* encosto da cadeira de rodas */
      I.caixa(0.6, 0.012, 0.85, xc, fl + 0.006, -W / 2 + 0.55, K.textura('simboloCadeira', (g, w, h) => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(w * 0.48, h * 0.6, h * 0.22, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(w * 0.45, h * 0.2, 7, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(w * 0.45, h * 0.28); g.lineTo(w * 0.45, h * 0.5); g.lineTo(w * 0.7, h * 0.5); g.lineTo(w * 0.78, h * 0.78); g.stroke(); }, 128, 128));
        I.caixa(0.45, 0.06, 0.4, xa + 0.3, fl + 0.48, -W / 2 + 0.3, tecido, { rx: 0 }); I.caixa(0.45, 0.4, 0.05, xa + 0.3, fl + 0.72, -W / 2 + 0.13, tecido);   /* banco basculante */
        I.tubo([[xa + 0.05, fl + 0.75, -W / 2 + 0.1], [xa + 0.05, fl + 0.75, -W / 2 + 0.75], [xb - 0.05, fl + 0.75, -W / 2 + 0.75], [xb - 0.05, fl + 0.75, -W / 2 + 0.1]], 0.016, amarelo, { seg: 6 });   /* barra de apoio */
        I.caixa(0.05, 0.025, 0.57, xc + 0.4, fl + 0.5, -W / 2 + 0.375, K.plastico(0x111827, 0.5));   /* cinto de retenção, preso na parede ([378ª]) */
        ocupado.push([xa, xb, -1]);
    }
    /* portas (lado direito): sem bancos na frente das portas */
    gps.forEach((g) => ocupado.push([g.x - g.larg / 2 - 0.35, g.x + g.larg / 2 + 0.35, 1]));
    /* tampa do motor traseiro (plataforma da última fileira) e degraus do piso baixo */
    let xRear = x0 + 0.15;
    if (opc.tras && m.motor === 'traseiro' && m.tipo !== 'rodoviario') { I.caixa(1.35, 0.42, W - 0.1, x0 + 0.75, fl + 0.21, 0, K.plastico(0x6b7280, 0.6), { r: 0.04 }); }
    if (opc.tras && m.tipo === 'rodoviario') {   /* sanitário na traseira direita */
      I.caixa(1.25, yR - fl - 0.05, 0.05, x0 + 0.75, (fl + yR) / 2, 0.06, K.plastico(0xe5e7eb, 0.6)); I.caixa(0.05, yR - fl - 0.05, W / 2 - 0.12, x0 + 1.38, (fl + yR) / 2, W / 4 + 0.03, K.plastico(0xe5e7eb, 0.6));
      I.caixa(0.03, 1.85, 0.6, x0 + 1.41, fl + 0.95, W / 4 + 0.03, K.plastico(0x6b7280, 0.6)); I.caixa(0.005, 0.15, 0.15, x0 + 1.43, fl + 1.65, W / 4 + 0.03, K.textura('placaWC', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WC', w / 2, h / 2); }, 96, 96));
      ocupado.push([x0, x0 + 1.45, 1]);
      [-1, 1].forEach((s) => { I.caixa(x1 - x0 - 4.6, 0.33, 0.5, (x0 + x1) / 2 - 0.9, yR - 0.215, s * (W / 2 - 0.3), K.plastico(0xe5e7eb, 0.6)); for (let x = x0 + 1.6; x < x1 - 3.3; x += 0.88) I.caixa(0.14, 0.01, 0.08, x, yR - 0.385, s * (W / 2 - 0.42), K.emissor(0xfff1d6, 0.9)); });   /* bagageiros superiores + luzes de leitura */
    }
    /* bancos em fileiras */
    const passo = m.tipo === 'rodoviario' ? 0.88 : 0.72, assentos = [];
    const livre = (xa, xb, s) => !ocupado.some(([a, b, l]) => l === s && xb > a && xa < b);
    const sobreArco = (x) => eixos.some((e) => Math.abs(x - e) < 0.75);
    [-1, 1].forEach((s) => {
      const larg = m.tipo === 'micro' && s > 0 ? 0.47 : bloco, zc = s * (W / 2 - 0.06 - larg / 2), nL = m.tipo === 'micro' && s > 0 ? 1 : 2;
      let fila = 0;
      for (let x = Math.min(xBancos1, x1 - 0.3); x - 0.5 > xRear; x -= passo) {
        const xa = x - 0.48, xb = x + 0.05; if (!livre(xa, xb, s)) continue;
        const yA = fl + 0.45 + (sobreArco(x) ? 1.18 - fl > 0.05 ? (1.18 - fl) * 0.85 : 0 : 0) + (opc.tras && m.motor === 'traseiro' && m.tipo !== 'rodoviario' && x < x0 + 1.45 ? 0.42 : 0);
        const pref = fila < 1 && m.tipo !== 'rodoviario'; fila++;
        bancoDuplo(I, x, yA, zc, larg, s, m.tipo === 'rodoviario', pref, tecido, casca, amarelo, inox, fl);
        for (let k = 0; k < nL; k++) assentos.push([x - 0.2, yA, zc + (nL === 2 ? (k ? 1 : -1) * larg / 4 : 0), s]);
        if (m.tipo !== 'rodoviario' && fila % 2 === (s > 0 ? 0 : 1)) I.cil(0.0175, 0.0175, yR - 0.05 - fl, x - 0.45, fl + (yR - 0.05 - fl) / 2, s * (aisle / 2 + 0.01), amarelo, { seg: 8 });   /* balaústre (do piso ao forro) */
        if (m.tipo !== 'rodoviario' && fila % 4 === (s > 0 ? 2 : 1)) I.caixa(0.03, 0.04, 0.03, x - 0.45, fl + 1.25, s * (aisle / 2 - 0.01), vermelho);   /* botão de parada — [378ª] só onde há balaústre */
      }
    });
    /* corrimãos superiores (2, paralelos, a 1,85 m do piso) com alças nas áreas de pé */
    if (m.tipo !== 'rodoviario') [-1, 1].forEach((s) => {
      const y = Math.min(fl + 1.85, yR - 0.25), z = s * (aisle / 2 + 0.05), a = x0 + 0.6, b = x1 - (opc.frente ? 1.7 : 0.4);
      if (b - a < 0.5) return;
      I.cil(0.0175, 0.0175, b - a, (a + b) / 2, y, z, amarelo, { rz: Math.PI / 2, seg: 8 });
      for (let x = a + 0.2; x < b; x += 2.0) I.cil(0.012, 0.012, yR - 0.05 - y, x, (y + yR - 0.05) / 2, z, inox, { seg: 6 });
      for (let x = a + 0.3; x < b; x += 0.36) if (!livre(x - 0.3, x + 0.3, s) || ocupado.some(([p, q]) => x > p && x < q)) { I.toro(0.06, 0.01, x, y - 0.13, z, K.plastico(0xe5e7eb, 0.6), { segT: 4, seg: 10 }); I.caixa(0.025, 0.07, 0.012, x, y - 0.04, z, K.plastico(0x111827, 0.6)); }   /* alças (pega-mão) */
    });
    /* piso: faixa antiderrapante no corredor e "CUIDADO DEGRAU" no degrau do piso baixo */
    I.caixa(x1 - x0 - 0.6, 0.006, aisle - 0.06, (x0 + x1) / 2, fl + 0.003, 0, K.textura('pisoOnibus', (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) g.fillRect(x, y, 3, 3); }, 64, 64));
    /* câmeras de segurança (domos) e extintor */
    [x1 - 1.2, (x0 + x1) / 2, x0 + 1.0].forEach((x) => I.esfera(0.06, x, yR - 0.06, 0, K.plastico(0x111827, 0.5), { seg: 10, segV: 6, thetaL: Math.PI / 2, rx: Math.PI }));
    if (opc.frente) { I.cil(0.07, 0.07, 0.42, x1 - 1.85, fl + 0.21, -W / 2 + 0.14, vermelho, { seg: 10 });   /* no piso, junto à parede */ }
    /* martelos de emergência nas colunas */
    for (let x = x0 + 1.2; x < x1 - 1.5; x += 2.6) [-1, 1].forEach((s) => I.caixa(0.04, 0.1, 0.02, x, fl + 1.4, s * (W / 2 - 0.067), vermelho));
    return assentos;
  }
  /** Banco duplo (urbano: casca plástica + estofado + pega-mão; rodoviário: poltronas reclináveis com cabeceira e apoio de braço). */
  function bancoDuplo(I, x, yA, zc, larg, s, rodo, pref, tecido, casca, amarelo, inox, fl) {
    const K = I.K;
    if (rodo) {
      [-1, 1].forEach((k) => { const z = zc + k * larg / 4;
        I.caixa(0.5, 0.12, larg / 2 - 0.04, x - 0.2, yA, z, tecido, { r: 0.04 });
        I.caixa(0.12, 0.85, larg / 2 - 0.04, x - 0.5, yA + 0.45, z, tecido, { r: 0.05, rz: 0.22 });
        I.caixa(0.1, 0.18, larg / 2 - 0.12, x - 0.6, yA + 0.92, z, K.tecido(0xe5e7eb), { r: 0.04, rz: 0.22 });   /* capa da cabeceira */
        I.caixa(0.45, 0.04, 0.05, x - 0.25, yA + 0.2, z + (larg / 4 - 0.02) * (k), K.plastico(0x111827, 0.5), { r: 0.015 });   /* apoio de braço */
      });
      I.caixa(0.3, yA - fl - 0.06, 0.08, x - 0.25, (yA + fl) / 2 - 0.03, zc, K.plastico(0x111827, 0.5));   /* pedestal */
      return;
    }
    I.caixa(0.06, yA - fl - 0.05, 0.05, x - 0.22, (yA + fl) / 2 - 0.025, zc - s * (larg / 2 - 0.08), inox);   /* pé do lado do corredor */
    I.caixa(0.44, 0.04, larg - 0.04, x - 0.22, yA - 0.04, zc, casca);   /* estrutura do assento */
    I.caixa(0.42, 0.07, larg - 0.06, x - 0.22, yA + 0.015, zc, pref ? K.tecido(0xd4a017) : tecido, { r: 0.03 });   /* estofado */
    I.caixa(0.05, 0.62, larg - 0.04, x - 0.45, yA + 0.33, zc, pref ? K.pintado(AMARELO) : casca, { r: 0.02, rz: 0.12 });   /* casca do encosto */
    I.caixa(0.03, 0.5, larg - 0.1, x - 0.415, yA + 0.31, zc, pref ? K.tecido(0xd4a017) : tecido, { rz: 0.12 });
    I.cil(0.014, 0.014, 0.26, x - 0.52, yA + 0.67, zc - s * (larg / 2 - 0.12), pref ? amarelo : inox, { rx: Math.PI / 2, seg: 6 });   /* pega-mão no encosto */
  }
  function onibus(P, c) {
    const m = c.m.def, obj = c.obj, cfg = cfgDe(obj), sx = c.W / m.L, W = c.D, H = c.H, cor = c.K.hex(cfg.cor, 0x1d4ed8), portas = [], rds = [], semInt = semInterior(c.engine);
    const mm = Object.assign({}, m, { H }), gps = m.portas.map((x) => geoPorta(mm, x * sx));
    const B = c._bus = { portas, rodas: rds, corpo: null, reboque: null, sanfona: null, sx, assentos: [], interior: [], catraca: null, solicita: null, gps };
    /** Monta um módulo: casca (sempre) + interior num sub-grupo próprio (se ligado). */
    const montar = (Q, x0, x1, ex, opc) => {
      opc.semInt = semInt;
      modulo(Q, null, x0, x1, W, H, cor, ex, m, opc);
      opc.portas.forEach((g) => porta(Q, g, W, portas));
      if (opc.frente) direcao(Q, x1 - 1.0 + 0.42 + 0.32, m.fl, -W / 2 + 0.62, ex[0], W);   /* [258ª] caixa de direção e barra até a roda */
      if (semInt) { Q.caixa(x1 - x0 - 0.2, H - m.fl - 0.35, W - 0.2, (x0 + x1) / 2, (m.fl + H - 0.2) / 2, 0, Q.K.borracha(0x0b0c0e)); return; }   /* sem interior: só o fundo escuro */
      const ig = Q.sub(0, 0, 0, { parte: 'interior_onibus' }, (I) => {
        modulo(null, I, x0, x1, W, H, cor, ex, m, opc);
        opc.portas.forEach((g) => portaInterior(I, g, W));
        B.assentos.push(...interiorModulo(I, x0, x1, W, H, ex, m, opc, cfg, B).map((a) => a.concat([opc.reb ? 1 : 0])));
        if (opc.frente) I.sub(0, m.fl, 0, {}, (R) => motorista(R, x1 - 1.0, -W / 2 + 0.62, Math.max(0.28, m.fl - 0.3) - m.fl));
      });
      B.interior.push(ig);
    };
    if (!m.art) {
      const x0 = -c.W / 2, x1 = c.W / 2, ex = m.eixos.map((x) => x * sx);
      B.corpo = P.sub(0, 0, 0, { parte: 'carroceria' }, (Q) => montar(Q, x0, x1, ex, { frente: true, tras: true, portas: gps, ar: x1 * 0.2 }));
      rodas(P, ex, W, m.duplos || ex.map((x, i) => i === 1), rds); suspensao(P, ex, W, m.fl);
    } else {
      const x1 = c.W / 2, xj = m.xj * sx, ex = m.eixos.map((x) => x * sx), gR = geoPorta(mm, m.portaReb * sx);
      B.corpo = P.sub(0, 0, 0, { parte: 'carroceria' }, (Q) => montar(Q, xj + 0.35, x1, ex, { frente: true, portas: gps, ar: x1 * 0.4 }));
      rodas(P, ex, W, [false, true], rds); suspensao(P, ex, W, m.fl);
      B.sanfona = P.sub(xj, 0, 0, { parte: 'sanfona' }, (Q) => { for (let i = -3; i <= 3; i++) Q.caixa(0.06, H - 0.75, W - 0.12, i * 0.1, 0.45 + (H - 0.75) / 2, 0, Q.K.borracha(i % 2 ? 0x1f2937 : 0x111827)); Q.cil(0.95, 0.95, 0.03, 0, m.fl - 0.01, 0, Q.K.metal(0x9ca3af, 0.4), { seg: 24 }); });   /* sanfona e plataforma giratória */
      B.reboque = P.sub(xj, 0, 0, { parte: 'reboque' }, (Q) => { const Lt = m.Lt * sx, er = m.eixoReb * sx; montar(Q, -Lt, -0.35, [er], { tras: true, reb: true, portas: [gR], ar: -Lt * 0.5 }); rodas(Q, [er], W, [true], rds); suspensao(Q, [er], W, m.fl); });
    }
  }

  // ─────────────────────────── runtime ───────────────────────────
  const _bus = new Map();   /* id → runtime { o, g, eng, def, ... } */
  function depois(g, c) {
    const antigo = _bus.get(c.obj.id); if (antigo) descartar(antigo); if (c.wf) return;
    const T = c.T, m = c.m.def, B = Object.assign({ o: c.obj, g, eng: c.engine, def: m, abert: 0, tw: null, thr: null, fase: 'rodando', t: 0, fila: [], pax: [], ultSalvar: 0, acc: 0, vAnt: 0 }, c._bus);
    const W = c.D, H = c.H, Lf = c.W / 2;
    B.frente = letreiro(T, 512, 64, W - 0.5, 0.28); B.tras = letreiro(T, 256, 64, 0.9, 0.24);
    const fm = new T.Mesh(B.frente.geo, B.frente.mat); fm.position.set(Lf + 0.045, H - 0.32, 0); fm.rotation.y = Math.PI / 2; fm.userData.parte = 'letreiro_frente'; B.corpo.add(fm);
    const lm = new T.Mesh(B.frente.geo, B.frente.mat); lm.scale.set(0.5, 0.8, 1); lm.position.set(Lf - 2.5 * B.sx, H - 0.55, W / 2 + 0.02); lm.userData.parte = 'letreiro_lado'; B.corpo.add(lm);
    const tm = new T.Mesh(B.tras.geo, B.tras.mat); tm.rotation.y = -Math.PI / 2; tm.userData.parte = 'letreiro_tras';
    if (B.reboque) { tm.position.set(-m.Lt * B.sx - 0.035, H - 0.45, 0); B.reboque.add(tm); } else { tm.position.set(-Lf - 0.035, H - 0.45, 0); B.corpo.add(tm); }
    B.malhasLet = [fm, lm, tm];
    if (m.nome) {   /* [258ª] nome do modelo (fictício) na lateral esquerda e na traseira */
      const tx = canvasNome(T, m.nome), mat = new T.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: 0.4, metalness: 0.5 }), geo = new T.PlaneGeometry(1.7, 0.21);
      const ln = new T.Mesh(geo, mat); ln.position.set(Lf - 1.6 * B.sx, m.fl + 0.42, -(W / 2 + 0.015)); ln.rotation.y = Math.PI; B.corpo.add(ln);
      const tn = new T.Mesh(geo, mat); tn.rotation.y = -Math.PI / 2; if (B.reboque) { tn.position.set(-m.Lt * B.sx - 0.036, 1.25, 0); B.reboque.add(tn); } else { tn.position.set(-Lf - 0.036, 1.25, 0); B.corpo.add(tn); }
      B.malhasLet.push(ln, tn); B.nomeMat = mat; B.nomeGeo = geo;
    }
    desenharLetreiro(B.frente, textoLetreiro(c.obj)); desenharLetreiro(B.tras, operando(c.obj) ? cfgDe(c.obj).linha : '---');
    B.rotaIdx = +(c.obj.onibus && c.obj.onibus.rotaIdx) || 0;
    B.sp = { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }; B.aAnt = null; B.lat = 0; B.catAlvo = 0;
    paxSentados(B, T);
    _bus.set(c.obj.id, B);
  }
  function canvasNome(T, txt) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const g = cv.getContext('2d');
    g.font = 'italic bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#374151'; g.strokeText(txt, 256, 34); g.fillStyle = '#e5e7eb'; g.fillText(txt, 256, 34);
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  /** [257ª] Passageiros sentados (InstancedMesh: 2 chamadas de desenho por módulo, quantos o ônibus levar). */
  function paxSentados(B, T) {
    B.sentados = []; if (!B.assentos || !B.assentos.length) return;
    const ordem = B.assentos.map((a, i) => i).sort((a, b) => ((a * 7919) % 101) - ((b * 7919) % 101));
    [0, 1].forEach((reb) => {
      const lista = ordem.map((i) => B.assentos[i]).filter((a) => (a[4] || 0) === reb), pai = reb ? B.reboque : B.corpo; if (!lista.length || !pai) return;
      const gT = new T.BoxGeometry(0.3, 0.52, 0.36), gC = new T.SphereGeometry(0.11, 10, 8), gP = new T.BoxGeometry(0.42, 0.13, 0.3);
      const mT = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), mC = new T.MeshStandardMaterial({ color: 0xc68b62, roughness: 0.7 }), mP = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
      const iT = new T.InstancedMesh(gT, mT, lista.length), iC = new T.InstancedMesh(gC, mC, lista.length), iP = new T.InstancedMesh(gP, mP, lista.length), M = new T.Matrix4(), cor = new T.Color();
      const CR = [0x2563eb, 0xdc2626, 0x16a34a, 0xeab308, 0x7c3aed, 0x0891b2, 0xf97316, 0x334155], PELE = [0xe0b48f, 0x8d5a3b, 0xc68b62, 0xf1c9a5];
      lista.forEach((a, i) => {
        M.makeTranslation(a[0] - 0.12, a[1] + 0.34, a[2]); iT.setMatrixAt(i, M); iT.setColorAt(i, cor.setHex(CR[i % CR.length]));
        M.makeTranslation(a[0] - 0.1, a[1] + 0.74, a[2]); iC.setMatrixAt(i, M); iC.setColorAt(i, cor.setHex(PELE[(i * 3) % PELE.length]));
        M.makeTranslation(a[0] + 0.06, a[1] + 0.08, a[2]); iP.setMatrixAt(i, M);
      });
      [iT, iC, iP].forEach((im) => { im.count = 0; im.frustumCulled = false; im.userData.semPick = true; im.userData.semAssar = true; im.raycast = () => {}; pai.add(im); B.interior.push(im); });
      B.sentados.push({ reb, n: lista.length, malhas: [iT, iC, iP], geos: [gT, gC, gP], mats: [mT, mC, mP] });
    });
  }
  function descartar(B) {
    (B.sentados || []).forEach((S) => { S.malhas.forEach((m) => { if (m.parent) m.parent.remove(m); m.dispose && m.dispose(); }); S.geos.forEach((g) => g.dispose()); S.mats.forEach((m) => m.dispose()); }); B.sentados = [];
    if (B.solicita) try { B.solicita.dispose(); } catch (e) { /* ignora */ }
    if (B.nomeMat) { B.nomeMat.map.dispose(); B.nomeMat.dispose(); B.nomeGeo.dispose(); }   /* [258ª] */
    if (B.tw) try { B.tw.stop(); } catch (e) { /* ignora */ }
    [B.frente, B.tras].forEach((L) => { if (!L) return; L.tex.dispose(); L.mat.dispose(); }); if (B.frente) B.frente.geo.dispose(); if (B.tras) B.tras.geo.dispose();
    B.pax.forEach((p) => tirarPax(p)); B.pax = []; _bus.delete(B.o.id);
  }
  /** Rota: próxima manobra no cruzamento ('reto' | 'direita' | 'retorno'). */
  function manobra(o) {
    const B = _bus.get(o.id), r = cfgDe(o).rota, i = B ? B.rotaIdx : +(o.onibus && o.onibus.rotaIdx) || 0, ch = r[i % r.length];
    if (B) B.rotaIdx = (i + 1) % (r.length * 1000); return ch === 'D' ? 'direita' : ch === 'V' ? 'retorno' : 'reto';
  }

  // ─────────────────────────── pontos de ônibus ───────────────────────────
  let _pts = null;   /* { sig, lista: [{ o, s, t, lado }] } */
  function pontos(Gr) {
    const m = mapa(), os = ((m && m.objects) || []).filter((x) => x.tipo === 'ponto-onibus'), sig = Gr.sig + '#' + os.map((x) => x.id + ':' + x.x + ':' + x.y).join('|');
    if (_pts && _pts.sig === sig) return _pts.lista;
    const lista = []; os.forEach((p) => { const r = window.ODTransito.segDe(Gr, p.x, p.y); if (r) lista.push({ o: p, s: r.s, t: r.p.t, lado: Math.sign(r.p.l) || 1 }); });
    _pts = { sig, lista }; return lista;
  }
  const _filas = new Map();   /* id do ponto → { o, fila: [pax], tProx } */
  /** Para o trânsito: limite de velocidade do ônibus (null = livre; −1 = segura parado) e a máquina de estados da parada. */
  function limite(o, ia, dt) {
    const B = _bus.get(o.id); if (!B) return null; B.ia = ia;
    if (B.fase === 'abrindo' || B.fase === 'parado' || B.fase === 'fechando') { paradaQuadro(B, dt); return B.fase === 'saindo' ? null : -1; }
    if (!operando(o)) return null;   /* recolhido: não para nos pontos */
    if (ia.modo !== 'via') return null; const Gr = window.ODTransito.grafo(); if (!Gr) return null;
    if (B.servido && (B.servido.s !== ia.s || B.servido.dir !== ia.dir)) B.servido = null;
    const e = extensao(o); let melhor = null;
    pontos(Gr).forEach((p) => { if (p.s !== ia.s || p.lado !== ia.dir || (B.servido && B.servido.id === p.o.id)) return; const tAlvo = p.t - ia.dir * (e.f - 1.25), d = (tAlvo - ia.t) * ia.dir; if (d > -1.5 && (!melhor || d < melhor.d)) melhor = { p, d }; });
    if (!melhor) return null;
    /* [257ª] alguém aperta o botão de parada antes do ponto: acende "PARADA SOLICITADA" */
    if (B.alvoPonto !== melhor.p.o.id) { B.alvoPonto = melhor.p.o.id; B.planDes = Math.min(Math.floor(Math.random() * 3), cfgDe(o).passageiros || 0); B.solicitada = B.planDes > 0; }
    if (melhor.d < 0.6 && ia.v < 0.6) { iniciarParada(B, melhor.p, ia); return -1; }
    return Math.sqrt(2 * TEMPO.bFreio * Math.max(0, melhor.d));
  }
  function tweenPortas(B, alvo, fim) {
    if (B.tw) try { B.tw.stop(); } catch (e) { /* ignora */ }
    if (window.TWEEN && TWEEN.Tween) { B.tw = new TWEEN.Tween(B).to({ abert: alvo }, TEMPO.portas * 1000).easing(TWEEN.Easing.Quadratic.InOut).onComplete(() => { B.tw = null; fim(); }).start(); }
    else { B.alvoManual = alvo; B.fimManual = fim; }
  }
  function iniciarParada(B, p, ia) {
    const c = cfgDe(B.o), F = fila(p.o); B.ponto = p; B.servido = { id: p.o.id, s: ia.s, dir: ia.dir }; B.fase = 'abrindo'; B.t = 0;
    B.nDes = Math.min(B.planDes != null ? B.planDes : Math.floor(Math.random() * 3), c.passageiros || 0); B.planDes = null; B.nEmb = F.fila.length; B.feitosDes = 0; B.feitosEmb = 0; B.tPax = 0;
    tweenPortas(B, 1, () => { B.fase = 'parado'; B.t = 0; });
  }
  function paradaQuadro(B, dt) {
    if (B.fase !== 'parado') return; B.t += dt; B.tPax += dt; const o = B.o, F = fila(B.ponto.o), e = extensao(o), xd = B.def.portas[0] * B.sx, xr = B.def.art ? B.def.portas[1] * B.sx : B.def.portas[B.def.portas.length - 1] * B.sx;
    /* embarque pela porta da frente (2,5 s cada) e desembarque pela de trás (2,1 s cada), em paralelo */
    if (B.feitosEmb < B.nEmb && B.tPax >= TEMPO.embarque * B.feitosEmb) { const px = F.fila.shift(); B.feitosEmb++; B.catAlvo += Math.PI / 2;   /* [257ª] gira a catraca */ if (px) { const d = mundo(o, xd, e.w / 2 + 0.4); andarPax(px, d.x, d.z, () => tirarPax(px)); B.pax.push(px); } setPass(o, +1); }
    if (B.feitosDes < B.nDes && B.tPax >= TEMPO.desembarque * B.feitosDes) { B.feitosDes++; setPass(o, -1); const a = mundo(o, xr, e.w / 2 + 0.4), b = mundo(o, xr - 3, e.w / 2 + 4.5), px = novoPax(B.eng, a.x, a.z, o.angulo || 0); if (px) { andarPax(px, b.x, b.z, () => tirarPax(px)); B.pax.push(px); } }
    const dur = Math.max(TEMPO.minimo, TEMPO.embarque * B.nEmb, TEMPO.desembarque * B.nDes);
    if (B.t >= dur && B.feitosEmb >= B.nEmb && B.feitosDes >= B.nDes) { B.fase = 'fechando'; B.solicitada = false; B.alvoPonto = null; tweenPortas(B, 0, () => { B.fase = 'saindo'; }); }
  }
  function setPass(o, d) { const c = cfgDe(o), n = Math.max(0, (c.passageiros || 0) + d); o.onibus = Object.assign({}, o.onibus || {}, { passageiros: n }); }

  // ─────────────────────────── passageiros (bonecos) ───────────────────────────
  const CORES = [0x2563eb, 0xdc2626, 0x16a34a, 0xeab308, 0x7c3aed, 0x0891b2];
  function novoPax(eng, x, z, ang) {
    if (!eng || !eng._group) return null; const T = eng.THREE, K = OD.kit(eng, false, 0), P = new OD.Pecas(T, K), cor = CORES[Math.floor(Math.random() * CORES.length)], pele = K.pintado([0xe0b48f, 0x8d5a3b, 0xc68b62][Math.floor(Math.random() * 3)]);
    const pernas = [-1, 1].map((s) => P.sub(0, 0.9, s * 0.1, { parte: 'perna' }, (Q) => Q.caixa(0.13, 0.86, 0.14, 0, -0.43, 0, Q.K.pintado(0x1f2937))));
    P.caixa(0.24, 0.58, 0.38, 0, 1.22, 0, K.pintado(cor)); P.caixa(0.08, 0.08, 0.08, 0, 1.55, 0, pele); P.esfera(0.12, 0, 1.7, 0, pele, { seg: 10, segV: 8 });
    const g = new T.Group(); P.finalizar(g); g.position.set(x, 0, z); g.rotation.y = -ang; g.userData = { parte: 'passageiro_onibus', pernas }; eng._group.add(g);
    return { g, x, z, alvo: null, fim: null, fase: Math.random() * 6 };
  }
  function andarPax(p, x, z, fim) { p.alvo = { x, z }; p.fim = fim; }
  function tirarPax(p) { if (!p || !p.g) return; if (p.g.parent) p.g.parent.remove(p.g); p.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); p.g = null; }
  function paxQuadro(p, dt) {
    if (!p.g || !p.alvo) return; const dx = p.alvo.x - p.x, dz = p.alvo.z - p.z, d = Math.hypot(dx, dz), v = 1.3, passo = Math.min(d, v * dt);
    if (d > 1e-3) { p.x += dx / d * passo; p.z += dz / d * passo; p.g.rotation.y = -Math.atan2(dz, dx); }
    p.g.position.x = p.x; p.g.position.z = p.z; p.fase += dt * 6.5; p.g.userData.pernas.forEach((pp, i) => { pp.rotation.z = Math.sin(p.fase + i * Math.PI) * 0.45; });
    if (d - passo < 0.05) { const f = p.fim; p.alvo = null; p.fim = null; if (f) f(); }
  }
  function fila(po) {
    let F = _filas.get(po.id); if (!F) { F = { o: po, fila: [], tProx: 2 + Math.random() * 8 }; _filas.set(po.id, F); } return F;
  }
  /** Chegada de passageiros ao abrigo: 1 a cada 20–60 s (só com alguma linha operando e o ponto a até 250 m da câmera), até 5. */
  function filasQuadro(eng, dt, cp, haLinha) {
    const m = mapa(); const vivos = new Set();
    ((window.Desempenho && Desempenho.porTipo) ? Desempenho.porTipo(m, 'ponto-onibus') : ((m && m.objects) || []).filter((x) => x.tipo === 'ponto-onibus')).forEach((po) => {   /* [242ª] índice por tipo */
      vivos.add(po.id); const F = fila(po); F.o = po; F.fila = F.fila.filter((p) => p.g && p.g.parent);
      if (!haLinha || (cp && Math.hypot(po.x - cp.x, po.y - cp.z) > 250)) return;
      F.tProx -= dt; if (F.tProx <= 0) { F.tProx = 20 + Math.random() * 40; if (F.fila.length < 5) { const i = F.fila.length, a = po.angulo || 0, lx = -1.4 + i * 0.7, lz = 0.45, x = po.x + Math.cos(a) * lx - Math.sin(a) * lz, z = po.y + Math.sin(a) * lx + Math.cos(a) * lz, px = novoPax(eng, x, z, a + Math.PI / 2); if (px) F.fila.push(px); } }
    });
    _filas.forEach((F, id) => { if (!vivos.has(id)) { F.fila.forEach(tirarPax); _filas.delete(id); } });
  }

  // ─────────────────────────── por quadro: malha, articulação, portas, letreiro ───────────────────────────
  function quadroOnibus(dt, view, eng) {
    if (!eng) return; dt = Math.min(dt || 0.016, 0.1); const alt = (view && view._map && view._map.alturaPiso) || 2.8;
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : (view && view._camera ? { x: view._camera.x, z: view._camera.z } : null); let haLinha = false;
    _bus.forEach((B) => {
      let p = B.g; while (p && p !== eng._group && p.parent) p = p.parent; if (p !== eng._group) { descartar(B); return; }
      const o = B.o, v = o._velocidade || 0, a = o.angulo || 0; if (operando(o) && cfgDe(o).ativo !== false) haLinha = true;
      B.g.position.set(o.x, (o.piso || 0) * alt + (o.elevacao || 0), o.y); B.g.rotation.y = -a;
      B.rodas.forEach((r) => { r.rotation.z -= v * dt / 0.5; });
      /* [257ª] SUSPENSÃO PNEUMÁTICA (molejo): mola + amortecedor em altura, arfagem e rolagem (ω ≈ 6,3 rad/s ≈ 1 Hz, ζ ≈ 0,45).
       *  Arranque levanta a frente, frenagem afunda; a curva inclina para fora (a_lat = v·dθ/dt); irregularidades do asfalto com a
       *  velocidade; parado no ponto, AJOELHA: o lado das portas desce ~7 cm (NBR: rebaixamento ≥ 60 mm em até 4 s). */
      const acc = (v - B.vAnt) / Math.max(dt, 1e-3); B.vAnt = v; B.acc += (acc - B.acc) * Math.min(1, dt * 4);
      const dA = B.aAnt == null ? 0 : ((a - B.aAnt + Math.PI) % TAU + TAU) % TAU - Math.PI; B.aAnt = a; B.lat += (v * dA / Math.max(dt, 1e-3) - B.lat) * Math.min(1, dt * 5);
      const fis = !window.ODFisica || ODFisica.ligada, cfB = cfgDe(o), ajo = fis && cfB.ajoelhar !== false && B.def.tipo !== 'rodoviario' && (B.fase === 'abrindo' || B.fase === 'parado');
      if (B.corpo && B.sp) {
        const S = B.sp, alvo = fis ? { y: ajo ? -0.035 : 0, p: cl(B.acc * 0.006, -0.03, 0.03), r: cl(-B.lat * 0.012, -0.045, 0.045) + (ajo ? Math.atan(0.07 / (B.def.W || 2.5)) : 0) } : { y: 0, p: 0, r: 0 };
        if (fis && Math.abs(v) > 3 && Math.random() < dt * 1.5) S.vy += (Math.random() - 0.5) * 0.08 * Math.min(1, Math.abs(v) / 15);
        const k = 40, cAm = 5.7, h = Math.min(dt, 0.033);
        ['y', 'p', 'r'].forEach((q) => { const ac = k * (alvo[q] - S[q]) - cAm * S['v' + q]; S['v' + q] += ac * h; S[q] += S['v' + q] * h; });
        S.y = cl(S.y, -0.08, 0.06); S.p = cl(S.p, -0.04, 0.04); S.r = cl(S.r, -0.06, 0.06);
        if (B.corpo.rotation.order !== 'YXZ') B.corpo.rotation.order = 'YXZ';
        B.corpo.position.y = S.y; B.corpo.rotation.z = S.p; B.corpo.rotation.x = S.r;
        [B.reboque, B.sanfona].forEach((g) => { if (!g) return; if (g.rotation.order !== 'YXZ') g.rotation.order = 'YXZ'; g.position.y = S.y; g.rotation.x = S.r; });
      }
      /* [257ª] interior só perto da câmera; catraca; "PARADA SOLICITADA"; passageiros sentados */
      if (B.interior && B.interior.length && cp) { const ve = Math.hypot(cp.x - o.x, cp.z - o.y) < 40; if (B.intVis !== ve) { B.intVis = ve; B.interior.forEach((g) => { g.visible = ve; }); } }
      if (B.catraca) B.catraca.rotation.y += (B.catAlvo - B.catraca.rotation.y) * Math.min(1, dt * 6);
      if (B.solicita) B.solicita.emissiveIntensity = B.solicitada ? (Math.floor(performance.now() / 600) % 2 ? 2.2 : 1.2) : 0.05;
      if (B.sentados && B.sentados.length) { let n = cfgDe(o).passageiros || 0; B.sentados.forEach((S) => { const k2 = Math.min(S.n, n); n -= k2; S.malhas.forEach((im) => { if (im.count !== k2) im.count = k2; }); }); }
      /* articulação: dθr/dt = (v/Lr)·sin(θf − θr) */
      if (B.reboque) { if (B.thr == null) B.thr = a; const Lr = B.def.Lr * B.sx; B.thr += (v / Lr) * Math.sin(a - B.thr) * dt; let rel = B.thr - a; rel = ((rel + Math.PI) % TAU + TAU) % TAU - Math.PI; rel = cl(rel, -0.85, 0.85); B.thr = a + rel; o._artic = rel; B.reboque.rotation.y = -rel; if (B.sanfona) B.sanfona.rotation.y = -rel / 2; }
      /* [258ª] ônibus dirigido pelo jogador: sai do modo "ponto" e as portas seguem a tecla F (o._portaAberta) */
      if (window.View3D && View3D._carroControlado === o) {
        if (B.fase !== 'rodando') { B.fase = 'rodando'; B.solicitada = false; B.alvoPonto = null; }
        const alvoP = o._portaAberta ? 1 : 0; if (B._paCtl !== alvoP) { B._paCtl = alvoP; if (B.tw) try { B.tw.stop(); } catch (e) { /* ignora */ } B.tw = null; B.alvoManual = alvoP; B.fimManual = null; }
      } else if (B._paCtl != null) { B._paCtl = null; B.alvoManual = 0; B.fimManual = null; }
      /* portas (TWEEN ou passo manual) */
      if (B.alvoManual != null) { B.abert += cl(B.alvoManual - B.abert, -dt / TEMPO.portas, dt / TEMPO.portas); if (Math.abs(B.abert - B.alvoManual) < 1e-3) { const f = B.fimManual; B.alvoManual = null; B.fimManual = null; if (f) f(); } }
      const ab = cl(B.abert, 0, 1), sai = Math.min(1, ab / 0.25), des = Math.max(0, (ab - 0.25) / 0.75);
      B.portas.forEach((f) => { f.position.z = 0.05 * sai; f.position.x = f.userData.plug.d * (f.userData.plug.curso || 0.55) * des; });
      if (B.fase === 'saindo') B.fase = 'rodando';
      /* letreiros */
      const txt = textoLetreiro(o); if (txt !== B.frente.txt) { desenharLetreiro(B.frente, txt); desenharLetreiro(B.tras, txt === 'RECOLHIDO' ? '---' : cfgDe(o).linha); }
      /* pick (clique) e colisão acompanham */
      if (!B.pick) B.pick = (eng.pickables || []).find((k) => k.ref === o) || null;
      if (B.pick) { B.pick.pos.x = o.x; B.pick.pos.z = o.y; if (B.pick.center && B.pick.center !== B.pick.pos) { B.pick.center.x = o.x; B.pick.center.z = o.y; } if (B.pick.obb) B.pick.obb.rotY = -a; }
      B.pax = B.pax.filter((px) => px.g); B.pax.forEach((px) => paxQuadro(px, dt));
      /* persistência (gravação silenciosa da simulação): passageiros e índice da rota */
      B.ultSalvar += dt; if (B.ultSalvar > 20) { B.ultSalvar = 0; const patch = { passageiros: cfgDe(o).passageiros, rotaIdx: B.rotaIdx }; if (window.InfraTipos && InfraTipos.gravar) try { InfraTipos.gravar(o.id, 'onibus', patch, { refazer: false, simulacao: true }); } catch (e) { /* ignora */ } else o.onibus = Object.assign({}, o.onibus || {}, patch); }
    });
    filasQuadro(eng, dt, cp, haLinha);
    _filas.forEach((F) => F.fila.forEach((px) => paxQuadro(px, dt)));
  }

  // ─────────────────────────── colisores (carro dirigido × ônibus, inclusive o reboque inclinado) ───────────────────────────
  function colisores(W, D, H, r) {
    const m = modeloDe(r); if (!m.art) return [[0, 0, W, D, H]];
    const sx = W / m.L, xj = m.xj * sx, x1 = W / 2, out = [[(xj + x1) / 2, 0, x1 - xj, D, H]], rel = r._artic || 0, Lt = m.Lt * sx;
    for (let k = 0; k < 3; k++) { const d = Lt * (k + 0.5) / 3; out.push([xj - Math.cos(rel) * d, -Math.sin(rel) * d, Lt / 3, D, H]); }   /* reboque em 3 caixas ao longo do eixo inclinado */
    return out;
  }

  // ─────────────────────────── painel ───────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  /** [257ª] resumo técnico do modelo (NBR 15570) para o painel. */
  function infoModelo(obj) {
    const m = modeloDe(obj), sx = (+obj.largura || m.L) / m.L, g = geoPorta(Object.assign({}, m, { H: +obj.altura || m.H }), m.portas[0] * sx), f = (v) => String((+v).toFixed(2)).replace('.', ',');
    return (m.tipo === 'rodoviario' ? 'Rodoviário' : m.tipo === 'micro' ? 'Micro-ônibus' : 'Urbano') + ' · piso a ' + f(m.fl) + ' m' + (m.fl < 0.5 ? ' (piso baixo, sem degraus)' : ' · ' + g.nD + ' degrau(s) internos de ' + Math.round(g.rise * 100) + ' cm, 1º a ' + f(g.yP) + ' m') + ' · ' + m.portas.length + (m.art ? ' + 1' : '') + ' porta(s) de ' + Math.round(g.larg * 100) + ' cm · motor ' + m.motor + ' · suspensão pneumática (bolsas de ar + amortecedores em cada eixo).';
  }
  function painel(obj) {
    const c = cfgDe(obj), B = _bus.get(obj.id), op = operando(obj);
    const st = B ? '🚌 ' + (op ? 'em operação' : 'RECOLHIDO (fora do horário)') + ' · ' + Math.round((obj._velocidade || 0) * 3.6) + ' km/h · ' + (c.passageiros || 0) + ' passageiros' + (B.fase !== 'rodando' ? ' · parado no ponto (' + B.fase + ')' : '') : 'Abra o 3D para ver o ônibus andar.';
    const ops = PRESETS.map((p, i) => '<option value="' + i + '">' + esc(p.linha + ' ' + p.nome) + '</option>').join('');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚌 Linha de ônibus</div>'
      + '<label class="map-panel-field"><span>Modelo pronto</span><select id="obj-bus-preset"><option value="">— escolher —</option>' + ops + '</select></label>'
      + '<div style="display:grid;grid-template-columns:70px 1fr;gap:4px"><label class="map-panel-field"><span>Linha</span><input id="obj-bus-lin" type="text" value="' + esc(c.linha) + '"></label><label class="map-panel-field"><span>Letreiro</span><input id="obj-bus-nome" type="text" value="' + esc(c.nome) + '"></label></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px"><label class="map-panel-field"><span>Início</span><input id="obj-bus-ini" type="text" value="' + horaTxt(c.inicio) + '"></label><label class="map-panel-field"><span>Fim</span><input id="obj-bus-fim" type="text" value="' + horaTxt(c.fim) + '"></label><label class="map-panel-field"><span>Cor</span><input id="obj-bus-cor" type="color" value="' + esc(c.cor) + '"></label></div>'
      + '<label class="map-panel-field"><span>Rota nos cruzamentos (R reto, D direita, V retorno — repete)</span><input id="obj-bus-rota" type="text" value="' + esc(c.rota) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-bus-on"' + (c.ativo !== false ? ' checked' : '') + ' style="width:auto"> <span>Em circulação (robô motorista; para nos pontos do lado da mão)</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-bus-cob"' + (c.cobrador !== false ? ' checked' : '') + ' style="width:auto"> <span>Posto do cobrador junto à catraca</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-bus-ajo"' + (c.ajoelhar !== false ? ' checked' : '') + ' style="width:auto"> <span>Ajoelhar no ponto (suspensão pneumática baixa ~7 cm do lado das portas)</span></label>'
      + '<div style="font-size:11px;opacity:.78;margin:4px 0;line-height:1.35">' + esc(infoModelo(obj)) + '</div>'
      + '<button type="button" class="btn btn-primary btn-sm" id="obj-bus-ok">Aplicar</button><div style="font-size:11px;opacity:.75;margin-top:4px">' + st + '</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), pr = q('#obj-bus-preset');
    if (pr) pr.addEventListener('change', () => { const p = PRESETS[+pr.value]; if (!p) return; q('#obj-bus-lin').value = p.linha; q('#obj-bus-nome').value = p.nome; });
    const ok = q('#obj-bus-ok'); if (ok) ok.addEventListener('click', () => { const c = cfgDe(obj), ini = lerHora(q('#obj-bus-ini').value), fim = lerHora(q('#obj-bus-fim').value);
      salvar({ onibus: Object.assign({}, obj.onibus || {}, { linha: q('#obj-bus-lin').value.trim().slice(0, 6) || c.linha, nome: q('#obj-bus-nome').value.trim().toUpperCase().slice(0, 40) || c.nome, inicio: ini == null ? c.inicio : ini, fim: fim == null ? c.fim : fim, cor: q('#obj-bus-cor').value, rota: q('#obj-bus-rota').value.toUpperCase().replace(/[^RDV]/g, '') || 'R', ativo: q('#obj-bus-on').checked, cobrador: !!(q('#obj-bus-cob') && q('#obj-bus-cob').checked), ajoelhar: !!(q('#obj-bus-ajo') && q('#obj-bus-ajo').checked) }) });
      if (window.ODTransito && ODTransito.ia) ODTransito.ia.delete(obj.id); });
  }

  // ─────────────────────────── registro ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  const modelos = {}; Object.keys(MODELOS).forEach((k) => { const d = MODELOS[k]; modelos[k] = { rotulo: d.rotulo, w: d.L, d: d.W, h: d.H, def: d, build: onibus, depois, colisores }; });
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('onibus', { rotulo: 'Ônibus urbano (linha programada)', categoria: 'cidade', especial: true, perfil: { w: 13.2, d: 2.55, h: 3.3, y0: 0, color: 0x1d4ed8 }, icone: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M3 11h18M7 17v2M17 17v2"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('onibus', 'cidade');
  OD.registrar('onibus', { rotulo: 'Ônibus urbano', padrao: 'padron', modelos, semEmpilhar: true, naoApoio: true, painelExtra: painel, wireExtra: wire });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroOnibus);
  /* [257ª] piso do ônibus para quem anda no Ver em 3D: o salão (fl), os degraus do poço de cada porta e a soleira; fora disso vale o
   *  cálculo normal (assim dá para subir pela porta e andar no corredor). */
  function pisoOnibus(o, x, y) {
    const m = modeloDe(o), L = +o.largura || m.L, W = +o.profundidade || m.W, sx = L / m.L, a = o.angulo || 0, c = Math.cos(a), sn = Math.sin(a), dx = x - o.x, dz = y - o.y;
    const lx = c * dx + sn * dz, lz = -sn * dx + c * dz; if (Math.abs(lx) > L / 2 - 0.08 || Math.abs(lz) > W / 2 - 0.04) return null;
    const mm = Object.assign({}, m, { H: +o.altura || m.H }), xs = m.art ? m.portas.concat([]) : m.portas;
    for (const xp of xs) { const g = geoPorta(mm, xp * sx); if (Math.abs(lx - g.x) < g.larg / 2 && lz > W / 2 - 0.06 - g.nD * g.prof) { const i = Math.floor((W / 2 - 0.06 - lz) / g.prof); return g.yP + Math.max(0, i) * g.rise; } }
    return m.fl;
  }
  function ganchoPisoOnibus() {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || M._odOnibusPiso) return; M._odOnibusPiso = true; const orig = M.objectTopHeightAt.bind(M);
    M.objectTopHeightAt = function (o, x, y, ap, map) { if (o && o.tipo === 'onibus') { try { const h = pisoOnibus(o, x, y); if (h != null) return (o.elevacao || 0) + h; } catch (e) { /* padrão */ } } return orig(o, x, y, ap, map); };
  }
  ganchoPisoOnibus(); document.addEventListener('DOMContentLoaded', ganchoPisoOnibus);
  window.ODOnibus = { setPass, modeloDe, mundo, pisoOnibus, geoPorta, extensao, manobra, limite, operando, textoLetreiro, cfgDe, onibus: _bus, filas: _filas, pontos, colisores, MODELOS, PRESETS, TEMPO, quadroOnibus };
})();
