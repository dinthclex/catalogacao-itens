/* =====================================================================================================================
 * js/objetos/od-caminhao-lixo.js — [280ª rodada, 23/10/2026] CAMINHÃO DE LIXO QUE FUNCIONA (coleta de verdade, itinerário editável, empresa)
 *                                   [281ª rodada, 23/10/2026] CAMINHÃO REALISTA, COLETA AUTOMATIZADA, CONTÊINERES OCOS E SACOS DE LIXO
 *
 * 280ª — "caminhão de lixo que funcione de verdade e tenha itinerário editável e empresa (de serviços urbanos)."
 *  • EMPRESA: o caminhão pertence a uma 'empresa-servicos' (garagem, de onde sai e aonde volta para descarregar quando a caixa enche).
 *  • ITINERÁRIO EDITÁVEL (obj.coleta = { pontos: [[x,y]…], empresaId, ativo, inicio, fim, vel, carga }): "✏️ Editar no 2D" (cada clique
 *    acrescenta um ponto), "🗑️ Gerar pelas lixeiras" (vizinho mais próximo saindo da garagem); rota tracejada e numerada no 2D.
 *
 * 281ª — pedidos: mais detalhes (pesquisa: compactadores de carga traseira de 15 m³ — Usimeca/Hyva Gama 15 e termos de referência de
 * prefeituras, ver assets/pesquisas/pesquisa-281-…); amortecedores nas 4 rodas e nenhuma peça "voando"; faróis que ligam/desligam;
 * sistema de danos; robôs dirigem; coleta automatizada com o basculador; esterçamento de Ackermann; para diante de pedestre (e buzina
 * em 10 % das vezes); segue as estradas; contêineres ocos com laterais paralelas e sacos de lixo de verdade; saco de lixo como objeto
 * preenchível (sai da lixeira para a mão e não some).
 *  • MODELO: o caminhão é montado em TRÊS níveis — raiz (posição/rumo no mapa) → RODAS (cada uma num grupo próprio: as dianteiras dentro
 *    de um PIVÔ que esterça) → CARROCERIA (cabine, chassi, caixa compactadora, tampa traseira, basculador), que balança sobre a suspensão.
 *    Tudo é filho do mesmo grupo do objeto, e a seleção (pick) acompanha o caminhão: nada fica para trás quando ele anda.
 *    Cabine com para-brisa inclinado, portas com janelas e maçanetas, degraus, grade, faróis (material próprio, acendem de verdade +
 *    dois fachos de luz), piscas, para-sol, limpadores, retrovisores, para-choque com faróis de neblina; tanque de diesel, caixa de
 *    baterias, tanques de ar, escapamento vertical, para-lamas, protetores laterais; caixa compactadora com nervuras, faixas
 *    refletivas e o nome da empresa; tampa traseira com a boca de carga, a placa compactadora, os cilindros hidráulicos de içamento,
 *    luzes de trabalho, lanternas/freio, faixas zebradas, estribos e alças dos garis; BASCULADOR (elevador de contêineres) com braços,
 *    pente e garra. O MOTORISTA é um ROBÔ (casca metálica, visor ciano) que gira o volante conforme o esterço.
 *  • DIREÇÃO: modelo de bicicleta (entre-eixos real) com perseguição pura ("pure pursuit") até o próximo ponto; as rodas dianteiras
 *    esterçam com a geometria de ACKERMANN — a de dentro mais que a de fora: tan δᵢ = L/(R − t/2), tan δₑ = L/(R + t/2), R = L/tan δ.
 *  • ESTRADAS: havendo ruas/avenidas ('via-urbana') no mapa e o caminhão sobre uma delas, ele entra no TRÂNSITO da cidade
 *    (js/objetos/od-transito.js): segue a faixa da direita, respeita semáforos e o carro da frente e vai de ponto em ponto pelo caminho
 *    mais curto das ruas (ODRota). Sem ruas, anda livre pelos pontos.
 *  • PEDESTRES: para diante de pedestres, robôs de serviço e de VOCÊ (andando no 3D); a cada parada por pedestre há 10 % de chance de
 *    BUZINAR (buzina a ar de dois tons, WebAudio).
 *  • DANOS (obj.veiculo.dano 0–100, o mesmo campo dos carros): batidas em veículos e objetos sólidos (muro, poste, pilar, portão…)
 *    amassam conforme a velocidade; 20 % riscos e um farol quebrado; 50 % para-choque torto, sem retrovisor, fumaça branca e menos
 *    velocidade; 80 % não anda (pneu murcho, fumaça preta); 100 % FOGO. Painel: barra de dano e "🔧 Consertar".
 *  • COLETA AUTOMATIZADA: quando a traseira passa por um contêiner/lixeira com ≥ 15 %, o caminhão para; o contêiner vai até o pente do
 *    basculador, sobe, tomba sobre a boca (a tampa abre, o lixo cai), desce e VOLTA AO LUGAR onde estava, vazio.
 *  • SUSPENSÃO: cada roda tem a sua lombada (ruído da pista); a carroceria tem molas/amortecedores em arfagem, rolagem e altura
 *    (aceleração, freada, curva e as lombadas das 4 rodas).
 *  • CONTÊINERES ('conteiner-lixo'): 120 L, 240 L, 360 L (2 rodas, norma DIN EN 840) e 1000 L (4 rodízios) — OCOS, de laterais paralelas,
 *    com tampa, pente/munhões para o basculador e SACOS DE LIXO de verdade dentro (quantidade pela ocupação).
 *  • SACO DE LIXO ('saco-lixo', 15–200 L): objeto preenchível (campo "lixo" %, cheio = estufado e amarrado; vazio = dobrado). E numa
 *    lixeira/contêiner com lixo TIRA O SACO (vai para a mão); com o saco na mão, E na boca de um contêiner/lixeira JOGA O SACO lá dentro.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);   /* [283ª] */
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const cfg = (o) => Object.assign({ pontos: [], empresaId: null, ativo: true, inicio: 6, fim: 22, vel: 5.5, carga: 0, farois: 'auto', ruas: true, robo: true }, o.coleta || {});
  const COLETAVEL = (o) => o && (o.tipo === 'lixeira' || o.tipo === 'conteiner-lixo');
  const semente = (s) => { let h = 2166136261; String(s || '').split('').forEach((ch) => { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; };
  /* [281ª] estado de dano: o mesmo dos carros (od-veiculos.js), lido de obj.veiculo */
  const estadoDe = (o) => { if (window.ObjDetVeiculos && ObjDetVeiculos.estadoDe) return ObjDetVeiculos.estadoDe(o); const d = cl(+((o.veiculo || {}).dano) || 0, 0, 100); return { dano: d, nivel: d >= 100 ? 4 : d >= 80 ? 3 : d >= 50 ? 2 : d >= 20 ? 1 : 0 }; };

  // ═════════════════════════════════════ MODELO 3D ═════════════════════════════════════
  const desLixo = (g, w, h) => { const cs = ['#3b3b3b', '#6b4f2a', '#1e3a8a', '#2e7d32', '#f4f4f2', '#b91c1c']; g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = cs[(Math.random() * cs.length) | 0]; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 8, 3 + Math.random() * 8); } };   /* sacos e restos */
  const texRefletivo = (K) => K.textura('refletivo281', (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f4f4f2' : '#d32f2f'; g.fillRect(i * w / 16, 0, w / 16, h); } }, 256, 16, { roughness: 0.35 });
  const texZebra = (K) => K.textura('zebrado281', (g, w, h) => { g.fillStyle = '#f2b705'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = -h; i < w + h; i += 28) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 14, h); g.lineTo(i + 14 + h, 0); g.lineTo(i + h, 0); g.closePath(); g.fill(); } }, 256, 64, { roughness: 0.5 });
  const texRiscos = (K, n) => K.textura('riscos281_' + n, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(60,60,60,.85)'; g.lineWidth = 1.5; const r = semente('r' + n); for (let i = 0; i < 26 * n; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 14); g.stroke(); } g.fillStyle = 'rgba(120,70,30,.35)'; for (let i = 0; i < 10 * n; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 9, 0, TAU); g.fill(); } }, 512, 128, { roughness: 0.8 });
  /** material próprio (não compartilhado): as luzes de cada caminhão acendem sozinhas */
  const matLuz = (T, cor, emi, k) => { const m = new T.MeshStandardMaterial({ color: cor, emissive: emi, emissiveIntensity: k == null ? 0.1 : k, roughness: 0.25, metalness: 0.1 }); m.userData = { proprio281: true }; return m; };

  /** pneu + aro com porcas; eixo da roda = z local (gira em z) */
  function rodaPecas(Q, K, R, larg, lado) {
    const bor = K.borracha(0x151515), bor2 = K.borracha(0x0b0b0b), aco = K.metal(0xc8ccd0, 0.35), escuro = K.metal(0x3a3f45, 0.4);
    Q.cil(R, R, larg, 0, 0, 0, bor, { rx: Math.PI / 2, seg: 28 });
    Q.toro(R - 0.02, 0.02, 0, 0, larg / 2 - 0.02, bor, { seg: 28, segT: 6 }); Q.toro(R - 0.02, 0.02, 0, 0, -larg / 2 + 0.02, bor, { seg: 28, segT: 6 });   /* ombros arredondados */
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; Q.caixa(0.02, 0.045, larg * 0.82, Math.cos(a) * (R + 0.004), Math.sin(a) * (R + 0.004), 0, bor2, { rz: a }); }   /* blocos da banda */
    Q.cil(R * 0.56, R * 0.56, larg + 0.012, 0, 0, 0, aco, { rx: Math.PI / 2, seg: 22 });
    Q.cil(R * 0.36, R * 0.36, 0.02, 0, 0, lado * (larg / 2 + 0.008), escuro, { rx: Math.PI / 2, seg: 18 });   /* cubo */
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; Q.cil(0.017, 0.017, 0.035, Math.cos(a) * R * 0.28, Math.sin(a) * R * 0.28, lado * (larg / 2 + 0.02), K.cromo(), { rx: Math.PI / 2, seg: 6 }); }   /* 10 porcas */
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; Q.cil(0.03, 0.03, 0.005, Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, lado * (larg / 2 + 0.004), bor2, { rx: Math.PI / 2, seg: 10 }); }   /* furos de ventilação */
  }
  /** robô motorista sentado (frente = +x); devolve nada — o volante é montado à parte */
  function roboMotorista(Q, K, T) {
    const casca = K.metal(0xd8dde3, 0.18), junta = K.metal(0x2b3036, 0.45), visor = matLuz(T, 0x0e7490, 0x22d3ee, 1.6);
    Q.caixa(0.36, 0.14, 0.38, 0, 0, 0, junta, { r: 0.03 });   /* quadril no banco */
    Q.caixa(0.3, 0.46, 0.36, -0.03, 0.3, 0, casca, { r: 0.07 }); Q.caixa(0.04, 0.2, 0.2, 0.13, 0.33, 0, K.metal(0x9aa3ad, 0.25), { r: 0.01 });   /* tronco + placa do peito */
    Q.cil(0.05, 0.06, 0.08, -0.02, 0.57, 0, junta, { seg: 12 });
    Q.caixa(0.22, 0.24, 0.2, -0.01, 0.72, 0, casca, { r: 0.07 }); const v = Q.caixa(0.03, 0.06, 0.16, 0.1, 0.74, 0, visor, { r: 0.01, solta: true }); void v;
    [-1, 1].forEach((s) => {   /* braços até o volante e pernas até os pedais */
      Q.esfera(0.06, -0.02, 0.48, s * 0.21, junta, { seg: 10, segV: 8 });
      Q.tubo([[-0.02, 0.48, s * 0.21], [0.14, 0.36, s * 0.24], [0.36, 0.42, s * 0.16]], 0.035, casca, { seg: 8 });
      Q.esfera(0.04, 0.38, 0.43, s * 0.15, junta, { seg: 8, segV: 6 });
      Q.tubo([[0.05, 0, s * 0.1], [0.38, 0.02, s * 0.12], [0.45, -0.4, s * 0.12]], 0.05, casca, { seg: 8 });
      Q.caixa(0.18, 0.06, 0.1, 0.5, -0.43, s * 0.12, junta, { r: 0.02 });
    });
  }
  function caminhao(P, c, s) {
    const { K, T } = c, o = c.obj || {}, st = cfg(o), est = estadoDe(o), emp = empresaDe(o), nome = (emp && emp.nome) || 'LIMPA CIDADE', L = s.L, W = 2.5, cab = 2.25, Rr = 0.52;
    const branco = K.pintado(c.cor || 0xf4f4f2), laranja = K.pintado(s.cor2 || 0xf57c00), preto = K.plastico(0x1b1b1b, 0.5), vidro = K.vidro(0x223344, 0.55), cinza = K.pintado(0x2a2a2a), aco = K.metal(0x8a8f96, 0.4), cromo = K.cromo();
    const xf = L / 2, xb = L / 2 - cab, eixoD = L / 2 - 1.3, eixosT = s.eixos || [-L / 2 + 2.2];
    const meta = { L, W, Rr, eixoD, eixosT, entreEixos: eixoD - eixosT.reduce((a, b) => a + b, 0) / eixosT.length, bitola: W - 0.4, xTras: -L / 2 - 1.9 };
    /* ── RODAS (fora da carroceria: ficam no chão enquanto a carroceria balança) ── */
    const rodas = [];
    [-1, 1].forEach((k) => {   /* dianteiras: pivô (esterça) → roda (gira) */
      let rd = null; const pv = P.sub(eixoD, Rr, k * (W / 2 - 0.2), {}, (Q) => { rd = Q.sub(0, 0, 0, {}, (Rq) => rodaPecas(Rq, K, Rr, 0.3, k)); });
      if (pv) pv.userData.pivo281 = { lado: k }; if (rd) { rd.userData.roda281 = { R: Rr, dianteira: true, lado: k, x: eixoD }; rodas.push(rd); }
    });
    eixosT.forEach((x) => [-1, 1].forEach((k) => {   /* traseiras: rodado duplo */
      const rd = P.sub(x, Rr, k * (W / 2 - 0.32), {}, (Q) => { rodaPecas(Q, K, Rr, 0.26, k); Q.sub(0, 0, -k * 0.29, {}, (Q2) => rodaPecas(Q2, K, Rr, 0.26, -k)); });
      if (rd) rd.userData.roda281 = { R: Rr, dianteira: false, lado: k, x };
    }));
    /* ── CARROCERIA (sobre as molas) ── */
    const corpo = P.sub(0, 0, 0, {}, (B) => {
      /* chassi: longarinas, travessas, eixos, feixes de mola e amortecedores */
      [-1, 1].forEach((k) => B.caixa(L - 0.6, 0.28, 0.1, -0.1, 0.78, k * 0.45, cinza));
      for (let x = -L / 2 + 0.6; x < L / 2 - 0.6; x += 1.2) B.caixa(0.08, 0.2, 0.9, x, 0.78, 0, cinza);
      [eixoD].concat(eixosT).forEach((x) => { B.cil(0.07, 0.07, W - 0.5, x, Rr, 0, cinza, { rx: Math.PI / 2, seg: 10 }); [-1, 1].forEach((k) => { for (let i = 0; i < 4; i++) B.caixa(1.1 - i * 0.18, 0.025, 0.09, x, 0.64 - i * 0.03, k * 0.45, aco); const zAm = x === eixoD ? 0.6 : 0.34; /* [378ª] corpo e haste no mesmo eixo, do eixo da roda ao suporte na longarina (eram dois cilindros desencontrados no ar) */ const pA = [x + 0.08, Rr + 0.04], pB = [x + 0.3, 0.86], pt = (u) => [pA[0] + (pB[0] - pA[0]) * u, pA[1] + (pB[1] - pA[1]) * u, k * zAm]; B.tubo([pt(0), pt(0.62)], 0.035, K.metal(0xd9a400, 0.35), { seg: 8 }); B.tubo([pt(0.55), pt(1)], 0.02, cromo, { seg: 6 }); B.caixa(0.07, 0.07, 0.14, pB[0], pB[1], k * (zAm > 0.45 ? 0.55 : 0.37), cinza); }); });   /* feixes + amortecedores (amarelos) — [315ª] nos eixos traseiros o amortecedor fica por dentro da longarina (z ± 0,34): em z ± 0,6 ele atravessava o pneu interno do rodado duplo */
      /* para-lamas */
      [eixoD].concat(eixosT).forEach((x, i) => [-1, 1].forEach((k) => B.toro(Rr + 0.08, 0.02, x, Rr, k * (W / 2 - (i ? 0.3 : 0.2)), preto, { arco: Math.PI, seg: 18, segT: 4 })));
      eixosT.forEach((x) => [-1, 1].forEach((k) => { B.caixa(0.02, 0.5, 0.55, x - Rr - 0.2, 0.42, k * (W / 2 - 0.32), K.borracha(0x111111)); B.caixa(0.04, 0.04, W / 2 - 0.52, x - Rr - 0.2, 0.67, k * (W / 4 + 0.22), cinza); }));   /* aparabarros — [378ª] presos ao chassi por uma barra */
      /* cabine — [282ª] OCA (antes um sólido extrudado: as janelas eram adesivos escuros e o interior não aparecia): frente baixa com o painel,
         piso, teto, parede de trás, laterais atrás das portas e colunas do para-brisa; vidros transparentes; PORTAS que abrem/fecham (E) com
         vidro, maçaneta e forro. Pedido: "As portas do veículo devem poder ser abertas/fechadas e ter vidro transparente." */
      const vidroT = K.vidro(0xbfd8e6, 0.22);
      const nariz = new T.Shape(); nariz.moveTo(xf - 0.28, 0.95); nariz.lineTo(xf, 0.95); nariz.lineTo(xf, 1.78); nariz.lineTo(xf - 0.12, 2.0); nariz.lineTo(xf - 0.28, 2.0); nariz.closePath();
      B.extrudar(nariz, W, 0, 0, 0, branco, { tinta: true, curva: 6 });
      const teto = new T.Shape(); teto.moveTo(xb, 2.9); teto.lineTo(xf - 0.3, 2.86); teto.quadraticCurveTo(xf - 0.34, 3.02, xf - 0.5, 3.02); teto.lineTo(xb + 0.08, 3.02); teto.quadraticCurveTo(xb, 3.02, xb, 2.94); teto.closePath();
      B.extrudar(teto, W, 0, 0, 0, branco, { tinta: true, curva: 6 });
      B.caixa(cab - 0.3, 0.08, W - 0.02, (xb + xf - 0.28) / 2, 1.16, 0, K.plastico(0x2b2f35, 0.8));   /* piso da cabine — [283ª] 8 cm acima do topo dos pneus da frente (1,04 m): a roda gira e esterça sem raspar */
      B.caixa(cab - 0.3, 0.17, 0.06, (xb + xf - 0.28) / 2, 1.035, 0, K.plastico(0x2b2f35, 0.8));   /* túnel do motor sob o piso (entre as rodas) */
      B.caixa(0.06, 1.95, W, xb + 0.03, 0.95 + 1.95 / 2, 0, branco, { tinta: true });   /* parede de trás */
      const inc = Math.atan2(0.18, 0.86); B.caixa(0.02, 0.86, W - 0.24, xf - 0.205, 2.43, 0, vidroT, { rz: inc });   /* para-brisa (transparente) */
      const frisoP = K.plastico(0x111111, 0.6); B.caixa(0.03, 0.04, W - 0.1, xf - 0.11, 2.0, 0, frisoP, { rz: inc }); B.caixa(0.03, 0.04, W - 0.1, xf - 0.3, 2.87, 0, frisoP);
      B.caixa(0.24, 0.05, W - 0.1, xf - 0.28, 2.95, 0, K.plastico(0x1b1b1b, 0.5), { rz: -0.15 });   /* para-sol externo */
      /* [283ª] LIMPADORES DE VERDADE: "As palhetas do limpador de para-brisa devem estar ligadas ao seu mecanismo e funcionarem de verdade
         podendo ser controladas" — dois eixos na base do para-brisa (no plano do vidro), cada um com braço e palheta que varrem o vidro;
         embaixo, a caixa do motor e o varão que liga os dois eixos. Controle: painel (desligado, intermitente, normal, rápido) ou E no vidro. */
      const pretoF = K.plastico(0x111111, 0.5);
      B.caixa(0.05, 0.05, 0.85, xf - 0.16, 1.97, -0.2, pretoF); B.caixa(0.1, 0.1, 0.16, xf - 0.18, 1.97, -0.75, pretoF);   /* varão da articulação + motor */
      [-0.55, 0.15].forEach((zp, i) => {
        B.sub(xf - 0.11, 2.06, zp, { rz: inc }, (Wq) => {
          Wq.cil(0.025, 0.025, 0.05, 0.01, 0, 0, pretoF, { rz: Math.PI / 2, seg: 10 });   /* eixo */
          Wq.sub(0, 0, 0, { rx: Math.PI / 2 }, (Aq) => { Aq.caixa(0.014, 0.58, 0.022, 0.03, 0.29, 0, pretoF); Aq.caixa(0.012, 0.6, 0.03, 0.006, 0.4, 0, K.borracha(0x0b0b0b)); Aq.caixa(0.02, 0.05, 0.03, 0.02, 0.4, 0, pretoF); }).userData.limp282 = { i };
        });
      });
      [-1, 1].forEach((k) => {
        const zf = k * (W / 2 + 0.005), xp = xf - 1.62;
        B.caixa(xp - xb, 1.78, 0.05, (xb + xp) / 2, 1.12 + 1.78 / 2, k * (W / 2 - 0.025), branco, { tinta: true });   /* lateral atrás da porta — [283ª] começa em 1,12 m (acima do pneu) */
        B.caixa(0.5, 0.55, 0.03, xb + 0.35, 2.45, zf, vidro);   /* janela de trás da cabine (película escura) */
        B.caixa(0.1, 0.9, 0.06, xf - 0.25, 2.43, k * (W / 2 - 0.03), branco, { rz: inc, tinta: true });   /* coluna do para-brisa */
        /* porta (articulada na frente, abre para fora) */
        B.sub(xf - 0.3, 0, k * (W / 2 - 0.025), { movel: { chave: k > 0 ? 'portaDir' : 'portaEsq', tipo: 'porta', eixo: 'y', angulo: k * 1.15, rotulos: ['abrir a porta da cabine', 'fechar a porta da cabine'] } }, (Dp) => {
          Dp.caixa(1.3, 0.88, 0.05, -0.65, 1.56, 0, branco, { tinta: true });   /* parte de baixo — [283ª] a porta começa em 1,12 m: o pneu esterça embaixo dela sem raspar */
          Dp.caixa(0.08, 0.88, 0.05, -1.26, 2.44, 0, branco, { tinta: true }); Dp.caixa(0.06, 0.88, 0.05, -0.03, 2.44, 0, branco, { tinta: true }); Dp.caixa(1.3, 0.05, 0.05, -0.65, 2.875, 0, branco, { tinta: true });   /* moldura da janela */
          Dp.caixa(1.18, 0.86, 0.012, -0.64, 2.44, 0, vidroT);   /* vidro transparente */
          Dp.caixa(1.3, 0.012, 0.01, -0.65, 1.15, k * 0.03, frisoP);   /* friso */
          Dp.caixa(0.14, 0.035, 0.03, -1.15, 1.95, k * 0.035, cromo, { r: 0.01 });   /* maçaneta de fora */
          Dp.caixa(1.15, 0.6, 0.012, -0.65, 1.6, -k * 0.032, K.plastico(0x2b2f35, 0.7)); Dp.caixa(0.1, 0.03, 0.03, -1.1, 1.85, -k * 0.045, cromo);   /* forro e maçaneta de dentro */
        });
        const xd = eixoD + Rr + 0.21; B.caixa(0.28, 0.04, 0.22, xd, 0.8, k * (W / 2 - 0.05), aco); B.caixa(0.28, 0.04, 0.22, xd, 0.48, k * (W / 2 - 0.05), aco); B.caixa(0.03, 0.42, 0.03, xd - 0.15, 0.66, k * (W / 2 - 0.05), aco); B.caixa(0.03, 0.42, 0.03, xd + 0.15, 0.66, k * (W / 2 - 0.05), aco);   /* degraus — [283ª] à frente da roda (antes ficavam em cima dela) */
        B.cil(0.016, 0.016, 0.9, xf - 1.65, 2.0, k * (W / 2 + 0.05), cromo, { seg: 8 });   /* alça de subir */
        if (!(est.nivel >= 2 && k > 0)) { B.tubo([[xf - 0.25, 2.6, k * (W / 2)], [xf - 0.05, 2.62, k * (W / 2 + 0.25)], [xf - 0.05, 2.3, k * (W / 2 + 0.3)]], 0.018, preto, { seg: 6 }); B.caixa(0.06, 0.42, 0.24, xf - 0.04, 2.45, k * (W / 2 + 0.32), preto, { r: 0.02 }); B.caixa(0.01, 0.38, 0.2, xf - 0.075, 2.45, k * (W / 2 + 0.32), K.cromo()); }   /* retrovisores (o direito cai com dano ≥ 50 %) */
        B.caixa(0.05, 0.06, 0.12, xf - 0.35, 1.7, k * (W / 2 + 0.01), matLuz(T, 0xb45309, 0xffa21a, 0.1), { solta: true }).userData.pisca281 = k;   /* pisca lateral */
      });
      /* grade, faróis, para-choque, placa */
      for (let i = 0; i < 6; i++) B.caixa(0.04, 0.035, 1.5, xf + 0.01, 1.3 + i * 0.075, 0, K.plastico(i % 2 ? 0x1b1b1b : 0x3a3a3a, 0.4));
      B.caixa(0.03, 0.08, 0.5, xf + 0.02, 1.76, 0, K.plastico(0x9aa3ad, 0.3));   /* emblema (sem marca) */
      [-1, 1].forEach((k) => {
        const quebrado = est.nivel >= 2 || (est.nivel === 1 && k > 0), m = quebrado ? K.plastico(0x2a2c30, 0.3) : matLuz(T, 0xfff7e0, 0xfff2cc, 0.1);
        const f = B.caixa(0.05, 0.2, 0.36, xf + 0.02, 1.2, k * 0.9, m, { r: 0.02, solta: true }); if (!quebrado) f.userData.farol281 = k;
        B.caixa(0.04, 0.24, 0.42, xf + 0.005, 1.2, k * 0.9, preto, { r: 0.02 });
        B.caixa(0.05, 0.08, 0.12, xf + 0.02, 1.36, k * 1.12, matLuz(T, 0xb45309, 0xffa21a, 0.1), { solta: true }).userData.pisca281 = k;   /* pisca dianteiro */
        B.cil(0.06, 0.06, 0.04, xf + 0.302, 0.8, k * 0.85, matLuz(T, 0xfff7e0, 0xfff2cc, 0.05), { rz: Math.PI / 2, seg: 14, solta: true }).userData.neblina281 = k;   /* farol de neblina */
      });
      B.caixa(0.45, 0.32, W + 0.04, xf + 0.08, 0.78, 0, preto, { rz: est.nivel >= 2 ? 0.08 : 0 });   /* para-choque (torto com dano) */
      /* [283ª] z-fighting: a placa ficava no MESMO plano da frente do para-choque (xf + 0,305) — agora 8 mm à frente */
      B.plano(0.4, 0.13, xf + 0.313, 0.72, 0, K.textura('placa281', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h * 0.22); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.6) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LXO1A81', w / 2, h * 0.62); }, 256, 84), { ry: Math.PI / 2 });
      /* interior: painel, banco, volante e o ROBÔ motorista
         [284ª] "O volante deve ficar posicionado corretamente e poder girar livremente. O painel dentro da cabine deve ser detalhado." — o
         volante entrava no painel (o aro cruzava a caixa do painel); agora fica 22 cm à frente das mãos do robô, inclinado para o motorista,
         com a coluna descendo até o painel por baixo do quadro de instrumentos. Painel novo: tampo acolchoado em dois níveis, capuz do quadro
         de instrumentos com velocímetro e conta-giros (os ponteiros acompanham a velocidade e a rotação do motor), luzes-espia, difusores de
         ar com aletas, console central com rádio e controles do ar, alavanca de câmbio, alavancas de seta/limpador na coluna e porta-luvas. */
      const plP = K.plastico(0x2b2f35, 0.6), plE = K.plastico(0x1a1d21, 0.55), plC = K.plastico(0x3a3f45, 0.5);
      B.caixa(0.34, 0.26, W - 0.2, xf - 0.45, 1.68, 0, plP);   /* corpo do painel */
      B.caixa(0.44, 0.06, W - 0.18, xf - 0.44, 1.84, 0, plE, { r: 0.02 });   /* tampo acolchoado */
      B.caixa(0.06, 0.2, W - 0.24, xf - 0.65, 1.62, 0, plC, { rz: -0.25 });   /* face inclinada para os bancos */
      B.caixa(0.18, 0.13, 0.52, xf - 0.66, 1.92, -0.55, plE, { r: 0.02 });   /* capuz do quadro de instrumentos */
      B.plano(0.46, 0.13, xf - 0.752, 1.88, -0.55, K.textura('quadro283', (g, w, h) => {
        g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h);
        const mostrador = (cx, r, max, passo, rot) => { g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.beginPath(); g.arc(cx, h / 2, r, Math.PI * 0.75, Math.PI * 2.25); g.stroke(); g.fillStyle = '#e2e8f0'; g.font = 'bold ' + Math.round(r * 0.22) + 'px Arial'; g.textAlign = 'center';
          for (let v = 0; v <= max; v += passo) { const a = Math.PI * 0.75 + (v / max) * Math.PI * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.86, h / 2 + Math.sin(a) * r * 0.86); g.lineTo(cx + Math.cos(a) * r, h / 2 + Math.sin(a) * r); g.stroke(); g.fillText(String(v), cx + Math.cos(a) * r * 0.66, h / 2 + Math.sin(a) * r * 0.66 + r * 0.08); }
          g.font = Math.round(r * 0.16) + 'px Arial'; g.fillStyle = '#94a3b8'; g.fillText(rot, cx, h / 2 + r * 0.55); };
        mostrador(w * 0.2, h * 0.42, 120, 20, 'km/h'); mostrador(w * 0.8, h * 0.42, 30, 5, 'rpm ×100');
        g.fillStyle = '#0f172a'; g.fillRect(w * 0.38, h * 0.25, w * 0.24, h * 0.5); g.strokeStyle = '#334155'; g.strokeRect(w * 0.38, h * 0.25, w * 0.24, h * 0.5);
        g.fillStyle = '#22d3ee'; g.font = Math.round(h * 0.12) + 'px Arial'; g.textAlign = 'center'; g.fillText('COMPACTADOR', w / 2, h * 0.42); g.fillStyle = '#86efac'; g.fillText('PRONTO', w / 2, h * 0.6);
        [['#ef4444', 0.4], ['#f59e0b', 0.47], ['#22c55e', 0.53], ['#3b82f6', 0.6]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * 0.86, h * 0.04, 0, Math.PI * 2); g.fill(); });   /* luzes-espia */
      }, 512, 144), { ry: -Math.PI / 2 });
      [[-0.688, 'vel'], [-0.412, 'rpm']].forEach(([z, qual]) => B.sub(xf - 0.756, 1.88, z, { rx: -2.356 }, (Nq) => { Nq.caixa(0.004, 0.045, 0.006, 0, 0.0225, 0, matLuz(T, 0xdc2626, 0xff3b3b, 0.8)); Nq.cil(0.008, 0.008, 0.006, 0, 0, 0, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 10 }); }).userData.ponteiro283 = { qual, a0: 2.36 });   /* ponteiros (giram em x) */
      [-0.95, -0.15, 0.25, 1.0].forEach((z) => { B.caixa(0.02, 0.07, 0.16, xf - 0.62, 1.72, z, plE, { r: 0.01 }); for (let i = 0; i < 4; i++) B.caixa(0.022, 0.006, 0.15, xf - 0.625, 1.695 + i * 0.017, z, plC); });   /* difusores de ar */
      B.caixa(0.32, 0.42, 0.34, xf - 0.62, 1.41, 0, plP, { r: 0.02 });   /* console central */
      B.plano(0.24, 0.07, xf - 0.783, 1.56, 0, K.textura('radio283', (g, w, h) => { g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h); g.fillStyle = '#38bdf8'; g.font = 'bold ' + Math.round(h * 0.42) + 'px Arial'; g.textAlign = 'center'; g.fillText('FM 98,3', w * 0.5, h * 0.62); g.fillStyle = '#475569'; g.fillRect(w * 0.04, h * 0.2, w * 0.08, h * 0.6); g.fillRect(w * 0.88, h * 0.2, w * 0.08, h * 0.6); }, 256, 76), { ry: -Math.PI / 2 });   /* rádio */
      [-0.09, 0, 0.09].forEach((z) => B.cil(0.022, 0.022, 0.025, xf - 0.79, 1.45, z, plC, { rz: Math.PI / 2, seg: 14 }));   /* botões do ar-condicionado */
      B.cil(0.012, 0.015, 0.22, xf - 0.86, 1.5, -0.2, cromo, { rz: 0.35, seg: 8 }); B.esfera(0.035, xf - 0.9, 1.61, -0.2, plE, { seg: 12, segV: 8 }); B.caixa(0.12, 0.02, 0.1, xf - 0.82, 1.4, -0.2, K.borracha(0x111111));   /* alavanca do câmbio + coifa */
      B.caixa(0.02, 0.12, 0.42, xf - 0.62, 1.66, 0.62, plC); B.caixa(0.012, 0.02, 0.06, xf - 0.632, 1.69, 0.62, cromo);   /* porta-luvas */
      B.caixa(0.6, 0.12, 0.6, xf - 1.25, 1.42, -0.55, K.tecido(0x1f2937)); B.caixa(0.12, 0.7, 0.6, xf - 1.55, 1.8, -0.55, K.tecido(0x1f2937));
      B.caixa(0.6, 0.12, 1.0, xf - 1.25, 1.42, 0.45, K.tecido(0x1f2937)); B.caixa(0.5, 0.36, 0.9, xf - 1.25, 1.2, 0.45, K.plastico(0x15181d, 0.8));   /* [378ª] base do banco */
      if (st.robo !== false) { const rb = B.sub(xf - 1.25, 1.55, -0.55, {}, (Q) => roboMotorista(Q, K, T)); if (rb) rb.userData.robo282 = true; }
      /* volante: centro a (xf − 0,86; 1,96), inclinado 0,6 rad para o motorista; a coluna desce para frente até o painel */
      B.sub(xf - 0.86, 1.96, -0.55, { rz: 0.6 }, (Q) => {
        Q.cil(0.028, 0.034, 0.42, 0.21, 0, 0, plE, { rz: Math.PI / 2, seg: 10 });   /* coluna (no eixo do volante) */
        Q.caixa(0.1, 0.09, 0.1, 0.1, 0, 0, plE, { r: 0.02 });   /* carenagem da coluna */
        [-1, 1].forEach((k) => Q.cil(0.007, 0.007, 0.16, 0.09, 0.0, k * 0.1, plC, { rx: Math.PI / 2, rz: 0.2 * k, seg: 6 }));   /* alavancas de seta e de limpador */
        const vol = Q.sub(0, 0, 0, { ry: Math.PI / 2 }, (V) => { V.toro(0.22, 0.022, 0, 0, 0, K.plastico(0x111111, 0.5), { seg: 32, segT: 8 }); [0, 2.1, 4.2].forEach((a) => V.caixa(0.2, 0.03, 0.02, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, K.plastico(0x111111, 0.5), { rz: a })); V.cil(0.06, 0.06, 0.05, 0, 0, 0, K.plastico(0x2b2f35, 0.5), { rx: Math.PI / 2, seg: 16 }); V.caixa(0.05, 0.02, 0.01, 0, 0.02, -0.027, cromo); });
        if (vol) vol.userData.volante281 = true;
      });
      /* tanque de diesel, baterias, tanques de ar, escapamento */
      B.cil(0.28, 0.28, 0.9, xb - 0.6, 0.85, -(W / 2 - 0.35), K.metal(0xc8ccd0, 0.25), { rz: Math.PI / 2, seg: 18 }); B.cil(0.06, 0.06, 0.04, xb - 0.4, 1.14, -(W / 2 - 0.35), preto, { seg: 10 });
      B.caixa(0.6, 0.45, 0.45, xb - 0.6, 0.9, W / 2 - 0.4, preto, { r: 0.02 });
      [-1, 1].forEach((k) => { B.cil(0.12, 0.12, 0.7, xb - 1.5, 0.75, k * 0.75, K.metal(0x5a5f64, 0.4), { rz: Math.PI / 2, seg: 12 }); [-0.22, 0.22].forEach((d) => B.caixa(0.05, 0.05, 0.3, xb - 1.5 + d, 0.865, k * 0.63, cinza)); });   /* balões de ar, com os suportes do chassi */
      B.cil(0.07, 0.07, 1.9, xb - 0.12, 2.35, W / 2 - 0.2, K.metal(0x3a3f45, 0.35), { seg: 12 }); B.cil(0.09, 0.09, 0.9, xb - 0.12, 2.0, W / 2 - 0.2, K.metal(0xc8ccd0, 0.25), { seg: 12 });   /* escapamento vertical com proteção */
      /* protetores laterais (entre eixos) */
      [-1, 1].forEach((k) => [0.5, 0.85].forEach((y) => B.caixa(eixoD - meta.eixosT[0] - 2.2, 0.06, 0.03, (eixoD + meta.eixosT[0]) / 2 - 0.4, y, k * (W / 2 - 0.02), K.pintado(0x9aa3ad))));
      /* [284ª] "há duas hastes cinza horizontais em cada lado que ficam voando": os protetores não tinham suporte — agora há 3 mãos-francesas
         de cada lado, presas na longarina (z ± 0,5) e nas duas barras (montante vertical + braço horizontal), longe dos tanques */
      [-1, 1].forEach((k) => [-1.22, -0.4, 0.7].forEach((x) => {   /* [315ª] pedido verbatim: "Uma das hastes que ficam embaixo do caminhão está cruzando por dentro das rodas de trás." — a mão-francesa de trás (x = −1,7) entrava no pneu do 1º eixo traseiro (x −2,0 ± 0,53); agora fica em −1,22 (dentro do protetor, à frente do pneu) */ const zb = W / 2 - 0.035, zr = 0.5; B.caixa(0.05, 0.41, 0.03, x, 0.675, k * zb, K.pintado(0x9aa3ad)); B.caixa(0.05, 0.05, zb - zr, x, 0.78, k * (zr + zb) / 2, cinza); B.caixa(0.05, 0.05, zb - zr, x, 0.55, k * (zr + zb) / 2, cinza, { rx: k * 0.0 }); B.caixa(0.04, 0.24, 0.02, x, 0.665, k * (zr + 0.01), cinza); }));
      /* giroflex (barra de LED âmbar) */
      const gf = B.caixa(0.25, 0.12, 1.2, xb + 0.4, 3.08, 0, matLuz(T, 0xb45309, 0xffa000, 0.2), { r: 0.03, solta: true }); gf.userData.giroflex280 = true;
      /* caixa compactadora */
      const x0 = -L / 2 + 0.2, x1 = xb - 0.15, lc = x1 - x0, hc = s.H - 1.0;
      if (s.poli) {
        B.caixa(lc * 0.9, 0.2, W - 0.2, (x0 + x1) / 2, 1.0, 0, cinza); B.caixa(1.0, 1.4, 0.2, x1 - 0.6, 1.8, 0, cinza); B.caixa(lc * 0.85, 1.3, W - 0.3, (x0 + x1) / 2 - 0.2, 1.75, 0, laranja, { tinta: true }); [-1, 1].forEach((k) => B.cil(0.05, 0.05, 2.2, x1 - 0.5, 2.2, k * 0.8, K.metal(0xc8ccd0, 0.3), { rz: 0.9, seg: 8 }));
        if (st.carga > 1) B.caixa(lc * 0.8, 0.8 * Math.min(1, st.carga / 100), W - 0.5, (x0 + x1) / 2 - 0.2, 2.0 + 0.4 * Math.min(1, st.carga / 100), 0, K.textura('lixo_monte', desLixo, 128, 128));
      } else {
        /* [283ª] TRASEIRA REFEITA — pedidos: "Ao bascular a caçamba, não deve ser apenas uma textura na parte de trás. A caçamba deve ser oca e
           com objetos dentro", "Não deve ter peças voando. Os mecanismos da parte de trás do caminhão devem ser animados e funcionais", "os
           pneus possam girar livremente sem raspar na estrutura" e "A parte de trás do veículo (laranja com preto) deve ser mais detalhada e
           seus mecanismos devem ser coerentes e funcionais".
           • A caixa agora fica sobre um FALSO CHASSI (y 0,92–1,12 m): o fundo dela passa 8 cm acima do topo dos pneus traseiros (1,04 m).
           • CAIXA OCA: laterais, fundo, frente e teto com 4,5 cm de chapa, revestimento interno de aço, aro reforçado na boca de trás, PLACA
             EJETORA com cilindro telescópico (empurra o lixo para fora na descarga) e o LIXO DE VERDADE dentro (sacos e caixas, pela carga).
           • BASCULAMENTO: articulação traseira (pino e mancais no falso chassi) + CILINDRO TELESCÓPICO DE 3 ESTÁGIOS na frente, preso no chassi e
             no fundo da caixa — os estágios se estendem conforme a caixa sobe (nada fica solto no ar).
           • COMPORTA (tampa traseira): laterais em chapa com o perfil real (painel inclinado em cima, boca de carga atrás, FUNIL de fundo curvo
             embaixo), viga da boca com faixa zebrada, cortina de borracha, PLACA VARREDORA com eixo e manivelas externas movidas por cilindros
             hidráulicos (o ciclo de compactação), CILINDROS DE ABERTURA ligando a caixa à comporta (esticam quando ela abre), travas, lanternas
             (freio, setas, ré), placa, para-choque, estribos e alças para os coletores e o basculador de contêineres na soleira. */
        const yB = 1.12, hcB = s.H - yB, tw = 0.045, aco2 = K.metal(0x5a5f64, 0.45), interior = K.metal(0x4a4f55, 0.62), escuroH = K.metal(0x2a2f35, 0.35);
        B.cil(0.18, 0.18, 0.7, x0 + 0.4, 0.95, -(W / 2 - 0.35), K.metal(0xc8ccd0, 0.3), { rz: Math.PI / 2, seg: 14 });   /* tanque de chorume (atrás das rodas: não encosta nos pneus) — [315ª] 0,7 m de comprimento: o de 0,9 m encostava no pneu do 2º eixo traseiro do 6×2 */
        [-1, 1].forEach((k) => { B.caixa(lc, 0.2, 0.12, (x0 + x1) / 2, yB - 0.1, k * 0.45, cinza); B.caixa(0.18, 0.16, 0.14, x0 + 0.06, yB - 0.05, k * 0.45, aco2); });   /* falso chassi + mancais da articulação */
        B.cil(0.04, 0.04, 1.04, x0, yB, 0, cromo, { rx: Math.PI / 2, seg: 10 });   /* pino da articulação da caçamba */
        /* cilindro de basculamento (telescópico, 3 estágios): preso entre as longarinas e no fundo da caixa */
        /* [315ª] pedido verbatim: "ao 'bascular a caçamba' e 'baixar a caçamba', o mecanismo dos braços hidráulicos deve ser refinado para que as
           movimentações sejam de acordo, todo o mecanismo deve agir de forma síncrona." — o telescópico ia de 0,4 m (fechado) a 4,5 m (11 ×,
           com 3 estágios de 1,7 m saindo de uma camisa de 30 cm). Agora ele fica deitado sob a caixa (como os cilindros de basculamento
           "underbody"): âncora no chassi bem à frente, olhal no fundo da caixa 1,6 m atrás; fechado ≈ 1,6 m (a camisa inteira), aberto ≈ 4,6 m
           com 3 estágios que saem um de dentro do outro, sempre presos nos dois pontos. */
        const hoA = [x1 - 0.55, 0.86], hoB = [x1 - 2.15, yB], hoBase = Math.hypot(hoB[0] - hoA[0], hoB[1] - hoA[1]) - 0.06;
        B.caixa(0.3, 0.06, 0.82, hoA[0], hoA[1] - 0.08, 0, cinza);   /* travessa-suporte */
        [-1, 1].forEach((k) => B.caixa(0.12, 0.16, 0.04, hoA[0], hoA[1] - 0.02, k * 0.16, aco2));   /* orelhas do munhão */
        const hoist = B.sub(hoA[0], hoA[1], 0, {}, (H) => {
          H.cil(0.12, 0.12, hoBase, 0, hoBase / 2, 0, escuroH, { seg: 16 }); H.cil(0.05, 0.05, 0.36, 0, 0, 0, cromo, { rx: Math.PI / 2, seg: 8 });   /* camisa + munhão */
          [0.105, 0.088, 0.071].forEach((r, i) => H.sub(0, 0, 0, {}, (S) => { S.cil(r, r, 1, 0, 0.5, 0, i === 2 ? cromo : K.metal(0xb8bec4, 0.25), { seg: 14 }); if (i === 2) S.cil(0.05, 0.05, 0.3, 0, 1, 0, cromo, { rx: Math.PI / 2, seg: 8 }); }).userData.estagio282 = i + 1);
        });
        if (hoist) hoist.userData.cil282 = { tipo: 'hoist', A: hoA, B: hoB, piv: [x0, yB], base: hoBase, n: 3 };
        const cac = B.sub(x0, yB, 0, { parte: 'cacamba' }, (Qc0) => Qc0.sub(-x0, -yB, 0, {}, (B) => {
          /* ── caixa oca ── */
          const O = [[0, 0], [lc, 0], [lc, hcB * 0.92], [lc - 0.06, hcB * 0.985], [lc - 0.2, hcB], [0.3, hcB], [0.1, hcB * 0.975], [0.02, hcB * 0.93], [0, hcB * 0.88]];
          const I = [[0, tw], [lc - tw, tw], [lc - tw, hcB * 0.92 - 0.02], [lc - 0.2, hcB - tw], [0.3, hcB - tw], [0.09, hcB * 0.975 - tw], [0.02, hcB * 0.93 - tw], [0, hcB * 0.88 - tw]];
          const forma = (pts) => { const sh = new T.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); return sh; };
          [-1, 1].forEach((k) => B.extrudar(forma(O), tw, x0, yB, k * (W / 2 - tw / 2), branco, { tinta: true }));   /* laterais */
          B.extrudar(forma(O.concat(I.slice().reverse())), W - 2 * tw, x0, yB, 0, branco, { tinta: true });   /* fundo, frente e teto (anel) */
          B.caixa(lc - tw - 0.02, 0.006, W - 2 * tw - 0.004, x0 + (lc - tw) / 2 - 0.01 + 0.01, yB + tw + 0.003, 0, interior);   /* revestimento interno */
          [-1, 1].forEach((k) => B.caixa(lc - tw - 0.03, hcB - 2 * tw - 0.16, 0.006, x0 + (lc - tw) / 2, yB + tw + (hcB - 2 * tw - 0.16) / 2 + 0.01, k * (W / 2 - tw - 0.003), interior));
          B.caixa(0.006, hcB - 2 * tw - 0.16, W - 2 * tw - 0.004, x1 - tw - 0.003, yB + tw + (hcB - 2 * tw - 0.16) / 2 + 0.01, 0, interior);
          /* aro reforçado da boca de trás (sem faces no mesmo plano das chapas) */
          B.caixa(0.1, 0.08, W - 0.02, x0 + 0.045, yB + 0.03, 0, aco2); [-1, 1].forEach((k) => B.caixa(0.1, hcB * 0.88 - 0.06, 0.08, x0 + 0.045, yB + (hcB * 0.88) / 2 + 0.02, k * (W / 2 - 0.034), aco2));
          B.caixa(0.1, 0.08, W + 0.012, x0 + 0.045, yB + hcB * 0.88 - 0.035, 0, aco2);
          for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.75) [-1, 1].forEach((k) => B.caixa(0.07, hcB * 0.9, 0.05, x, yB + hcB * 0.45, k * (W / 2 + 0.02), branco));   /* nervuras */
          [-1, 1].forEach((k) => {
            B.caixa(lc, 0.08, 0.06, (x0 + x1) / 2, yB + 0.05, k * (W / 2 + 0.02), cinza);
            /* [315ª] "O detalhe em vermelho nas laterais está embaçado, já o laranja está nítido." — a faixa era uma textura de 256 × 16 px esticada
               em 6 m (borrava com o mipmap) e um plano a 1 mm da chapa (z-fighting de longe). Agora são blocos de verdade vermelho/branco, como a
               faixa laranja, saltados 4 mm da longarina. */
            { const nF = 16, Lf = lc * 0.95, xF0 = (x0 + x1) / 2 - Lf / 2, vm = K.plastico(0xd32f2f, 0.35), bc = K.plastico(0xf4f4f2, 0.35);
              for (let i = 0; i < nF; i++) B.caixa(Lf / nF - 0.004, 0.07, 0.008, xF0 + (i + 0.5) * Lf / nF, yB + 0.18, k * (W / 2 + 0.054), i % 2 ? bc : vm, { semArred: true }); }
            B.caixa(lc * 0.9, 0.35, 0.02, (x0 + x1) / 2, yB + 0.42, k * (W / 2 + 0.03), laranja);
            B.plano(lc * 0.66, 0.7, (x0 + x1) / 2, yB + 1.35, k * (W / 2 + 0.058), CC.rotulo(K, 'lixo_' + nome, { fundo: '#f4f4f2', nome: nome.toUpperCase(), sub: 'COLETA DE RESÍDUOS · SERVIÇOS URBANOS', cor: '#2e7d32', corSub: '#f57c00', w: 512, h: 160, tam: 0.3, nomeY: 0.38, subY: 0.78, tamSub: 0.11 }), { ry: k > 0 ? 0 : Math.PI });
            for (let i = 0; i < 3; i++) B.caixa(0.06, 0.04, 0.03, x0 + 0.6 + i * lc * 0.35, yB + 0.08, k * (W / 2 + 0.05), matLuz(T, 0xb45309, 0xffa21a, 0.6), { solta: true }).userData.lateral281 = true;   /* luzes de posição laterais — [315ª] piscam junto com o giroflex (ver luzes()) */
            if (est.nivel >= 1) B.plano(lc * 0.8, 1.2, (x0 + x1) / 2 + 0.3, yB + 0.9, k * (W / 2 + 0.066), texRiscos(K, Math.min(3, est.nivel)), { ry: k > 0 ? 0 : Math.PI, solta: true }).material.transparent = true;   /* riscos e ferrugem */
          });
          B.caixa(0.06, hcB * 0.7, 0.4, x1 + 0.05, yB + hcB * 0.4, W / 2 - 0.25, aco); for (let y = yB + 0.3; y < yB + hcB * 0.75; y += 0.3) B.cil(0.012, 0.012, 0.4, x1 + 0.09, y, W / 2 - 0.25, aco, { rx: Math.PI / 2, seg: 6 });   /* escada de inspeção */
          B.caixa(0.22, 0.05, 0.36, x1 - 2.15, yB - 0.025, 0, aco2); [-1, 1].forEach((k) => B.caixa(0.14, 0.12, 0.04, x1 - 2.15, yB - 0.07, k * 0.16, aco2));   /* olhal do cilindro de basculamento no fundo da caixa — [315ª] 1,6 m atrás da âncora */
          /* ── placa ejetora + cilindro (na descarga empurra o lixo para fora) ── */
          const ejX = x1 - tw - 0.24, yE = yB + tw + 0.006, hE = hcB * 0.8;
          const ej = B.sub(ejX, yE, 0, {}, (E) => {
            E.caixa(0.06, hE, W - 2 * tw - 0.05, 0, hE / 2, 0, interior);
            [-0.75, 0, 0.75].forEach((z) => E.caixa(0.08, hE * 0.96, 0.06, 0.07, hE / 2, z, aco2));
            E.caixa(0.08, 0.08, W - 2 * tw - 0.08, 0.07, hE * 0.42, 0, aco2);
            [-1, 1].forEach((k) => E.caixa(0.3, 0.05, 0.08, 0.1, 0.03, k * (W / 2 - tw - 0.08), K.plastico(0x1b1b1b, 0.6)));   /* sapatas-guia */
          });
          if (ej) ej.userData.ejetor282 = { base: ejX, curso: Math.max(0.5, lc - 1.6) };
          B.cil(0.1, 0.1, 0.16, x1 - tw - 0.08, yE + hE * 0.42, 0, escuroH, { rz: Math.PI / 2, seg: 14 });   /* camisa do cilindro ejetor (na frente) */
          const hst = B.sub(x1 - tw - 0.1, yE + hE * 0.42, 0, {}, (Hq) => Hq.cil(0.055, 0.055, 1, -0.5, 0, 0, cromo, { rz: Math.PI / 2, seg: 12 }));
          if (hst) { hst.userData.hasteEj282 = { x0: x1 - tw - 0.1 }; hst.scale.x = Math.max(0.02, (x1 - tw - 0.1) - (ejX + 0.11)); }
          /* ── o lixo dentro (sacos e caixas), conforme a carga ── */
          const f = Math.min(1, Math.max(0, st.carga || 0) / 100);
          const cont = B.sub(0, 0, 0, {}, (Qc) => {
            if (f < 0.01) return; const rnd = semente('cx' + (o.id || '') + Math.round(f * 20)), Lf = Math.max(0.5, f * (lc - 1.1)), hF = Math.min(hcB - 0.4, (hcB - 0.4) * (0.35 + 0.75 * f)), n = Math.round(14 + f * 95);
            const mats = [K.plastico(CORES_SACO.preto, 0.5), K.plastico(CORES_SACO.preto, 0.5), K.plastico(CORES_SACO.azul, 0.45), K.plastico(CORES_SACO.verde, 0.45), K.plastico(CORES_SACO.cinza, 0.5), K.plastico(0x8b6b3d, 0.9), K.plastico(0xe5e7eb, 0.4)];
            for (let i = 0; i < n; i++) {
              const x = ejX - 0.25 - rnd() * Lf, y = yB + tw + 0.01 + Math.pow(rnd(), 0.8) * hF, z = (rnd() - 0.5) * (W - 2 * tw - 0.45), mi = (rnd() * mats.length) | 0;
              if (mi === 5) Qc.caixa(0.25 + rnd() * 0.2, 0.18 + rnd() * 0.15, 0.25 + rnd() * 0.2, x, y + 0.1, z, mats[5], { ry: rnd() * 3, rz: (rnd() - 0.5) * 0.6 });   /* caixa de papelão amassada */
              else Qc.add(geoSaco(T, 0.17 + rnd() * 0.1, 0.32 + rnd() * 0.18, rnd), mats[mi], x, y, z, { rx: (rnd() - 0.5) * 1.6, rz: (rnd() - 0.5) * 1.6 });
            }
            const mt = K.textura('lixo_monte', desLixo, 128, 128); Qc.caixa(Lf, Math.max(0.05, hF * 0.7), W - 2 * tw - 0.06, ejX - 0.2 - Lf / 2, yB + tw + Math.max(0.05, hF * 0.7) / 2 + 0.008, 0, mt);   /* massa compactada embaixo */
          });
          if (cont) cont.userData.carga282 = { f };
          /* travas da comporta (pinos na caixa) */
          [-1, 1].forEach((k) => B.cil(0.03, 0.03, 0.08, x0 + 0.04, yB + 0.1, k * (W / 2 + 0.035), cromo, { rx: Math.PI / 2, seg: 8 }));
          /* ── COMPORTA (articulada no alto da boca) ── */
          const yT = yB + hcB * 0.9 + 0.06, hx = x0 - 0.005, hy = yT - 0.04, yAb = yB + 0.98;
          const Ac = [x0 + 0.45, yB + hcB * 0.52], Bt = [x0 - 0.3, yT - 0.4], zC = W / 2 + 0.09, zP = W / 2 + 0.16;
          [-1, 1].forEach((k) => B.caixa(0.12, 0.12, 0.08, Ac[0], Ac[1], k * (W / 2 + 0.05), aco2));   /* olhais dos cilindros de abertura na caixa */
          const comp = B.sub(hx, hy, 0, { parte: 'comporta' }, (Qt0) => Qt0.sub(-hx, -hy, 0, {}, (B) => {
            const SP = [[x0 - 0.01, yT], [x0 - 0.6, yT], [x0 - 1.05, yAb], [x0 - 1.27, yAb], [x0 - 1.27, 1.13], [x0 - 1.0, 0.84], [x0 - 0.35, 0.84], [x0 - 0.01, yB + 0.02]];
            [-1, 1].forEach((k) => B.extrudar(forma(SP), 0.07, 0, 0, k * (W / 2 + 0.025), laranja, { tinta: true }));   /* laterais da comporta */
            B.caixa(0.59, 0.06, W - 0.03, x0 - 0.305, yT - 0.03, 0, laranja);   /* tampo */
            { const dx = -0.45, dy = yAb - yT, Ls = Math.hypot(dx, dy); B.caixa(0.05, Ls, W - 0.03, x0 - 0.6 + dx / 2, yT + dy / 2, 0, laranja, { rz: Math.atan2(-dx, dy) }); }   /* painel inclinado de trás */
            B.caixa(0.24, 0.14, W - 0.03, x0 - 1.15, yAb - 0.07, 0, laranja);   /* viga da boca */
            B.plano(W - 0.2, 0.12, x0 - 1.274, yAb - 0.07, 0, texZebra(K), { ry: -Math.PI / 2 });   /* faixa zebrada */
            /* funil (fundo curvo) */
            const fu = [[x0 - 1.27, 1.13], [x0 - 1.12, 0.93], [x0 - 0.88, 0.855], [x0 - 0.55, 0.865], [x0 - 0.25, 0.97], [x0 - 0.01, yB + 0.03]];
            B.extrudar(forma(fu.concat(fu.slice().reverse().map(([x, y]) => [x, y + 0.04]))), W - 0.03, 0, 0, 0, interior);
            [-1, 1].forEach((k) => B.caixa(1.2, yAb - 0.95, 0.006, x0 - 0.66, (yAb + 0.95) / 2, k * (W / 2 - 0.013), interior));   /* revestimento das laterais */
            B.caixa(0.08, 0.08, W - 0.03, x0 - 1.26, 1.15, 0, preto, { r: 0.02 });   /* soleira com borracha */
            /* placa varredora: eixo, lâmina e manivelas externas (giram juntas) */
            const pv = [x0 - 0.62, yB + 0.85], th0 = -0.55;
            const pl = B.sub(pv[0], pv[1], 0, { rz: th0 }, (Pq) => {
              Pq.caixa(0.05, 0.92, W - 0.12, 0, -0.46, 0, interior); [-0.7, 0, 0.7].forEach((z) => Pq.caixa(0.06, 0.9, 0.05, 0.05, -0.45, z, aco2));
              Pq.cil(0.05, 0.05, W + 0.36, 0, 0, 0, aco2, { rx: Math.PI / 2, seg: 12 });
              [-1, 1].forEach((k) => { Pq.caixa(0.06, 0.32, 0.04, 0, 0.14, k * zP, aco2); Pq.cil(0.03, 0.03, 0.06, 0, 0.3, k * zP, cromo, { rx: Math.PI / 2, seg: 8 }); });
            });
            if (pl) pl.userData.placa282 = { th0 };
            [-1, 1].forEach((k) => {
              const cp = B.sub(x0 - 0.15, yT - 0.25, k * zP, {}, (Cq) => { Cq.cil(0.05, 0.05, 0.55, 0, 0.275, 0, escuroH, { seg: 12 }); Cq.sub(0, 0, 0, {}, (Rq) => Rq.cil(0.026, 0.026, 1, 0, 0.5, 0, cromo, { seg: 8 })).userData.haste282 = { ini: 0.45 }; });
              if (cp) cp.userData.cil282 = { tipo: 'packer', A: [x0 - 0.15, yT - 0.25], piv: pv, cLocal: [0, 0.3] };
              B.caixa(0.1, 0.1, 0.1, x0 - 0.15, yT - 0.25, k * (W / 2 + 0.11), aco2);   /* olhal na lateral */
              B.caixa(0.1, 0.12, 0.08, Bt[0], Bt[1], k * (W / 2 + 0.085), aco2);   /* olhal do cilindro de abertura na comporta */
            });
            /* lixo no funil e cortina de borracha da boca */
            B.sub(x0 - 0.75, 0.9, 0, {}, (Fq) => { const rf = semente('fu' + (o.id || '')); for (let i = 0; i < 7; i++) Fq.add(geoSaco(T, 0.17 + rf() * 0.06, 0.3 + rf() * 0.1, rf), K.plastico([CORES_SACO.preto, CORES_SACO.azul, CORES_SACO.verde][i % 3], 0.5), (rf() - 0.5) * 0.55, 0, (rf() - 0.5) * (W - 0.6), { rz: (rf() - 0.5) * 1.2 }); }).userData.funil282 = true;
            B.sub(x0 - 1.21, yAb - 0.15, 0, { parte: 'comporta' }, (Aq) => { for (let z = -(W - 0.3) / 2 + 0.1; z < (W - 0.3) / 2; z += 0.2) Aq.caixa(0.01, 0.34, 0.19, 0, -0.17, z + 0.05, K.borracha(0x111111)); }).userData.aba282 = true;
            /* lanternas, ré, luzes de trabalho, placa, para-choque, estribos, alças e travas */
            [-1, 1].forEach((k) => {
              const zl = k * (W / 2 + 0.025);
              const fr = B.caixa(0.04, 0.12, 0.09, x0 - 1.285, 1.95, zl, matLuz(T, 0x7f1d1d, 0xef4444, 0.5), { solta: true }); fr.userData.freio281 = true;
              B.caixa(0.04, 0.1, 0.09, x0 - 1.285, 1.81, zl, matLuz(T, 0xb45309, 0xffa21a, 0.1), { solta: true }).userData.pisca281 = k;
              B.caixa(0.04, 0.08, 0.09, x0 - 1.285, 1.69, zl, matLuz(T, 0xe5e7eb, 0xffffff, 0.05), { solta: true }).userData.re282 = true;
              B.caixa(0.06, 0.08, 0.14, x0 - 1.2, yAb + 0.04, k * 0.75, matLuz(T, 0xf8fafc, 0xffffff, 0.1), { solta: true }).userData.trabalho281 = true;
              B.caixa(0.06, 0.36, 0.06, x0 - 1.22, 0.66, k * 0.8, aco2);   /* mão-francesa do para-choque */
              B.caixa(0.36, 0.04, 0.45, x0 - 1.45, 0.58, k * 0.85, K.metal(0x8a8f96, 0.4)); for (let q = 0; q < 4; q++) B.caixa(0.34, 0.006, 0.01, x0 - 1.45, 0.603, k * 0.85 - 0.18 + q * 0.12, preto);   /* estribo (antiderrapante) */
              B.cil(0.02, 0.02, 0.9, x0 - 1.32, 1.6, k * (W / 2 + 0.1), cromo, { seg: 8 }); [1.17, 2.03].forEach((y) => B.caixa(0.08, 0.025, 0.025, x0 - 1.29, y, k * (W / 2 + 0.085), cromo));   /* alça vertical */
              B.caixa(0.08, 0.1, 0.06, x0 - 0.04, yB + 0.1, k * (W / 2 + 0.035), aco2);   /* gancho da trava */
            });
            B.caixa(0.12, 0.15, W - 0.3, x0 - 1.32, 0.5, 0, preto);   /* para-choque */
            B.caixa(0.02, 0.17, 0.44, x0 - 1.285, 0.97, 0, preto); B.plano(0.4, 0.13, x0 - 1.297, 0.97, 0, K.textura('placaT282', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h * 0.22); g.fillStyle = '#111'; g.font = 'bold ' + Math.round(h * 0.55) + 'px Arial'; g.textAlign = 'center'; g.fillText('LXO2B83', w / 2, h * 0.88); }, 256, 84), { ry: -Math.PI / 2 });
            /* BASCULADOR de contêineres na soleira: braços, pente e garra (gira para cima e por cima da boca) */
            const bas = B.sub(x0 - 1.3, 1.25, 0, { parte: 'basculador' }, (Q) => {
              const ama = K.pintado(0xf2b705), esc2 = K.metal(0x5a5f64, 0.4);
              Q.cil(0.05, 0.05, W - 0.3, 0, 0, 0, esc2, { rx: Math.PI / 2, seg: 12 });
              [-1, 1].forEach((k) => { Q.tubo([[0, 0, k * 0.62], [-0.08, -0.18, k * 0.62], [-0.15, -0.32, k * 0.62]], 0.045, ama, { seg: 8 }); Q.cil(0.04, 0.04, 0.5, 0.18, -0.12, k * 0.75, K.metal(0x2a2f35, 0.35), { rz: -0.9, seg: 10 }); Q.cil(0.022, 0.022, 0.35, 0.02, -0.3, k * 0.75, K.cromo(), { rz: -0.9, seg: 8 }); });
              Q.caixa(0.08, 0.08, 1.35, -0.15, -0.32, 0, esc2); for (let z = -0.6; z <= 0.61; z += 0.15) Q.caixa(0.03, 0.08, 0.04, -0.2, -0.3, z, esc2);
              Q.caixa(0.06, 0.05, 1.1, -0.15, -0.75, 0, esc2); [-1, 1].forEach((k) => Q.caixa(0.05, 0.45, 0.05, -0.15, -0.53, k * 0.55, esc2));
              const mk = new T.Object3D(); mk.position.set(-0.19, -0.32, 0); mk.rotation.y = Math.PI / 2; mk.userData.pente281 = true; Q.soltas.push(mk);
            });
            if (bas) bas.userData.bascula280 = { base: 0 };
          }));
          if (comp) comp.userData.comporta282 = { hinge: [hx, hy] };
          /* cilindros de abertura da comporta (presos na caixa e na comporta: esticam quando ela abre) */
          [-1, 1].forEach((k) => {
            const cc = B.sub(Ac[0], Ac[1], k * zC, {}, (Cq) => { Cq.cil(0.06, 0.06, 0.6, 0, 0.3, 0, escuroH, { seg: 12 }); Cq.sub(0, 0, 0, {}, (Rq) => Rq.cil(0.032, 0.032, 1, 0, 0.5, 0, cromo, { seg: 10 })).userData.haste282 = { ini: 0.5 }; });
            if (cc) cc.userData.cil282 = { tipo: 'comporta', A: Ac, Bt, hinge: [hx, hy] };
          });
        }));
        if (cac) cac.userData.cacamba282 = true;
      }
      void hc;
    });
    if (corpo) corpo.userData.carroceria281 = true;
    c._meta281 = meta; c._est281 = est;
    if (est.nivel >= 3) rodas.filter((r) => r.userData.roda281.dianteira && r.userData.roda281.lado < 0).forEach((r) => { r.scale.set(1, 0.92, 1); r.position.y -= 0.04; });   /* pneu murcho */
  }
  /** [281ª] luzes de verdade (dois fachos) e partículas (fumaça/fogo) — depois de montar */
  function depoisCaminhao(g, c) {
    if (c.wf) return; const T = c.T, meta = c._meta281, est = c._est281 || { nivel: 0 }; if (!meta) return;
    g.userData.cl281 = { meta, nivel: est.nivel };
    const corpo = g.children.find((x) => x.userData && x.userData.carroceria281) || g;
    g.userData.cl281.fachos = [-1, 1].map((k) => { const sp = new T.SpotLight(0xfff2d6, 0, 45, 0.42, 0.5, 1.6); sp.position.set(meta.L / 2 + 0.05, 1.2, k * 0.9); const alvo = new T.Object3D(); alvo.position.set(meta.L / 2 + 14, 0, k * 1.2); corpo.add(alvo); sp.target = alvo; sp.castShadow = false; sp.visible = false; corpo.add(sp); return sp; });
  }
  /* ── CONTÊINERES ocos, de laterais paralelas, com sacos de lixo dentro ── */
  const CONTS = {
    l120: { rot: 'Contêiner 120 L (2 rodas, DIN EN 840) — 48 × 55 × 93 cm', W: 0.48, D: 0.55, H: 0.93, cap: 120, rodas: 2, cor: 0x2e7d32 },
    l240: { rot: 'Contêiner 240 L (2 rodas) — 58 × 73 × 107 cm', W: 0.58, D: 0.73, H: 1.07, cap: 240, rodas: 2, cor: 0x2e7d32 },
    l360: { rot: 'Contêiner 360 L (2 rodas) — 60 × 88 × 110 cm', W: 0.6, D: 0.88, H: 1.1, cap: 360, rodas: 2, cor: 0x1e3a8a },
    l1000: { rot: 'Contêiner 1000 L (4 rodízios) — 1,37 × 1,07 × 1,33 m', W: 1.37, D: 1.07, H: 1.33, cap: 1000, rodas: 4, cor: 0x2e7d32 },
  };
  const CORES_SACO = { preto: 0x141414, azul: 0x1d4ed8, verde: 0x15803d, cinza: 0x6b7280, branco: 0xe5e7eb, laranja: 0xea580c };
  /** geometria de um saco cheio (corpo estufado + pescoço amarrado), altura h, raio r */
  function geoSaco(T, r, h, rnd) {
    const pts = [[0, 0], [r * 0.7, 0.01], [r * 0.95, h * 0.12], [r, h * 0.4], [r * 0.92, h * 0.68], [r * 0.6, h * 0.86], [r * 0.18, h * 0.95], [r * 0.08, h], [r * 0.16, h * 1.06], [r * 0.05, h * 1.1], [0, h * 1.1]];
    const g = new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), 14, rnd() * TAU), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.09 * Math.sin(x * 37 + y * 23 + rnd() * 0.2) + 0.06 * Math.sin(z * 41 - y * 17); p.setXYZ(i, x * n, y, z * n); }   /* vincos/dobras do plástico */
    g.computeVertexNormals(); return g;
  }
  function sacosDentro(Q, c, W, D, yBase, hUtil, f, cap) {
    const { T, K } = c; if (f <= 0.02) return; const rnd = semente((c.obj && c.obj.id) || 'c'), volSaco = cap >= 500 ? 100 : cap >= 200 ? 60 : 40, n = Math.max(1, Math.round(cap * f / volSaco));
    const r = Math.min(W, D) * (cap >= 500 ? 0.22 : 0.3), h = r * 1.5, nx = Math.max(1, Math.floor(W / (r * 1.9))), nz = Math.max(1, Math.floor(D / (r * 1.9))), porCamada = nx * nz;
    const cores = [CORES_SACO.preto, CORES_SACO.preto, CORES_SACO.preto, CORES_SACO.azul, CORES_SACO.cinza, CORES_SACO.verde];
    for (let i = 0; i < n; i++) {
      const cam = Math.floor(i / porCamada), j = i % porCamada, ix = j % nx, iz = Math.floor(j / nx), y = yBase + cam * h * 0.72; if (y + h * 0.6 > yBase + hUtil + h * 0.4) break;
      const x = -W / 2 + (ix + 0.5) * W / nx + (rnd() - 0.5) * r * 0.3, z = -D / 2 + (iz + 0.5) * D / nz + (rnd() - 0.5) * r * 0.3, s = 0.85 + rnd() * 0.3;
      Q.add(geoSaco(T, r, h, rnd), K.plastico(cores[(rnd() * cores.length) | 0], 0.32), x, y, z, { sx: s, sy: s * (0.8 + rnd() * 0.3), sz: s, rx: (rnd() - 0.5) * 0.6, rz: (rnd() - 0.5) * 0.6 });
    }
  }
  function conteiner(P, c, s) {
    const { K } = c, o = c.obj || {}, f = Math.max(0, Math.min(100, +o.lixo || 0)) / 100, cor = K.plastico(c.cor || s.cor, 0.5), corEsc = K.plastico(0x1f2937, 0.7), W = s.W, D = s.D, H = s.H;
    const quatro = s.rodas === 4, y0 = quatro ? 0.22 : 0.06, e = quatro ? 0.012 : 0.007, ht = H - (quatro ? 0.08 : 0.06) - y0;   /* altura útil da caixa */
    /* caixa OCA: fundo + 4 paredes (laterais paralelas) + borda */
    P.caixa(W, e * 1.5, D, 0, y0 + e * 0.75, 0, cor, { tinta: true });
    P.caixa(W, ht, e, 0, y0 + ht / 2, D / 2 - e / 2, cor, { tinta: true }); P.caixa(W, ht, e, 0, y0 + ht / 2, -D / 2 + e / 2, cor, { tinta: true });
    P.caixa(e, ht, D, W / 2 - e / 2, y0 + ht / 2, 0, cor, { tinta: true }); P.caixa(e, ht, D, -W / 2 + e / 2, y0 + ht / 2, 0, cor, { tinta: true });
    const yb = y0 + ht; P.caixa(W + 0.04, 0.035, 0.03, 0, yb - 0.015, D / 2 + 0.012, cor); P.caixa(W + 0.04, 0.035, 0.03, 0, yb - 0.015, -D / 2 - 0.012, cor); P.caixa(0.03, 0.035, D, W / 2 + 0.012, yb - 0.015, 0, cor); P.caixa(0.03, 0.035, D, -W / 2 - 0.012, yb - 0.015, 0, cor);
    for (let i = 1; i < 4; i++) { const y = y0 + ht * i / 4; [-1, 1].forEach((k) => P.caixa(0.012, 0.02, D * 0.9, k * (W / 2 + 0.006), y, 0, cor)); }   /* nervuras laterais */
    P.caixa(W * 0.8, 0.045, 0.05, 0, yb - 0.09, D / 2 + 0.03, corEsc);   /* lábio do pente (frente = +z) */
    if (quatro) {
      [-1, 1].forEach((k) => P.cil(0.035, 0.035, 0.08, k * (W / 2 + 0.04), yb - 0.3, 0, K.metal(0x8a8f96, 0.4), { rz: Math.PI / 2, seg: 10 }));   /* munhões */
      /* [377ª] rodízios giratórios de 200 mm iguais aos do carrinho (garfo, eixo e roda separados): giram e gingam quando o contêiner anda */
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => window.Carrinhos376.rodizio(P, K, a * (W / 2 - 0.13), b * (D / 2 - 0.13), y0, true, i, true));
      P.cilDeitado(0.014, W * 0.7, 'x', 0, yb - 0.2, D / 2 + 0.06, corEsc, { seg: 12 }); [-1, 1].forEach((k) => P.caixa(0.03, 0.034, 0.075, k * W * 0.33, yb - 0.2, D / 2 + 0.03, corEsc));   /* barra de empurrar */
    } else {
      P.cil(0.012, 0.012, W + 0.06, 0, 0.1, -D / 2 + 0.07, K.metal(0x8a8f96, 0.4), { rz: Math.PI / 2, seg: 8 });
      [-1, 1].forEach((k) => { P.cil(0.1, 0.1, 0.05, k * (W / 2 - 0.02), 0.1, -D / 2 + 0.07, K.borracha(0x111111), { rz: Math.PI / 2, seg: 16 }); P.cil(0.045, 0.045, 0.055, k * (W / 2 - 0.02), 0.1, -D / 2 + 0.07, K.plastico(0x6b7280, 0.4), { rz: Math.PI / 2, seg: 12 }); });   /* 2 rodas */
      P.cil(0.016, 0.016, W * 0.8, 0, yb + 0.02, -D / 2 - 0.04, cor, { rz: Math.PI / 2, seg: 10 });   /* pega de trás */
    }
    P.sub(0, yb + 0.005, -D / 2 - 0.02, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.95, rotulos: ['abrir o contêiner', 'fechar o contêiner'] } }, (Q) => { Q.caixa(W + 0.06, 0.035, D + 0.05, 0, 0.018, (D + 0.05) / 2, K.plastico(c.cor || s.cor, 0.5)); Q.caixa(0.2, 0.03, 0.04, 0, 0.02, D + 0.04, corEsc); });
    const sacos = P.sub(0, 0, 0, {}, (Q) => sacosDentro(Q, c, W - 2 * e, D - 2 * e, y0 + e * 1.5, ht - 0.05, f, s.cap));
    if (sacos) sacos.userData.sacos281 = true;
    guardados377(P, c, W - 2 * e, D - 2 * e, y0 + e * 1.5 + f * (ht - 0.05) * 0.8, y0 + ht - 0.03);
  }
  /** [377ª] "colocar/retirar objetos dele": o que foi guardado (obj.conteudo375.dentro, js/conter-375.js) aparece dentro, no seu próprio modelo,
   *  arrumado em fileiras e camadas a partir do fundo (ou de cima dos sacos de lixo). */
  function guardados377(P, c, W, D, y0, yMax) {
    const L = ((c.obj && c.obj.conteudo375) || {}).dentro || []; let x = -W / 2, z = -D / 2, y = y0, fila = 0, cam = 0;
    L.forEach((it) => {
      const R = OD.REG[it.tipo], m = R && R.modelos[it.modelo || R.padrao], w = +it.largura || (m && m.w) || 0.2, d = +it.profundidade || (m && m.d) || 0.2, h = +it.altura || (m && m.h) || 0.1;
      if (x + w > W / 2 && x > -W / 2) { x = -W / 2; z += fila + 0.01; fila = 0; } if (z + d > D / 2 && z > -D / 2) { z = -D / 2; x = -W / 2; y += cam + 0.004; cam = 0; fila = 0; } if (y + h * 0.4 > yMax) return;
      const px = Math.min(x + w / 2, W / 2 - w / 2), pz = Math.min(z + d / 2, D / 2 - d / 2); x += w + 0.01; fila = Math.max(fila, d); cam = Math.max(cam, h);
      P.sub(px, y, pz, {}, (Q) => { try { if (m && m.build) m.build(Q, Object.assign({}, c, { obj: it, W: w, D: d, H: h, cor: it.cor != null ? it.cor : null })); else Q.caixa(w, h, d, 0, h / 2, 0, c.K.papel ? c.K.papel(0xc49a6c) : c.K.plastico(0xc49a6c)); } catch (e) { Q.caixa(w, h, d, 0, h / 2, 0, c.K.plastico(0xc49a6c)); } });
    });
  }
  (function conter377(n) {
    const C = window.Conter375; if (!C || !C.registrar) { if (n < 200) setTimeout(() => conter377(n + 1), 300); return; }
    C.registrar('conteiner-lixo', { nome: 'contêiner', comps: (o) => { const s = CONTS[o.modelo] || CONTS.l1000; return [{ id: 'dentro', rotulo: 'contêiner', cap: s.cap >= 1000 ? 40 : 12, interno: [s.W - 0.03, s.D - 0.03, s.H * 0.75] }]; }, aberto: (o) => !!(o.abertos && o.abertos.tampa), abrir: (o) => { try { const E = View3D._engine; E._odMoveis.forEach((g) => { const mv = g.userData.odMovel; if (mv && mv.obj && mv.obj.id === o.id && mv.chave === 'tampa' && !(mv.k > 0.5)) Interacao.alternarMovel(g); }); } catch (e) { /* ignora */ } }, mirado: () => 'dentro', aceita: (it) => (it.tipo === 'conteiner-lixo' ? 'Um contêiner não cabe no outro.' : true) });
  })(0);
  CC.reg('caminhao-lixo', { rotulo: 'Caminhão de lixo (compactador, poliguindaste) — coleta automatizada, robô motorista', icone: '🚛', cat: 'rural', semEmpilhar: true, modelos: {
    compactador_15: { rotulo: 'Caminhão compactador 15 m³ (6×2, 9,6 m)', info: 'Itinerário, empresa, horário, faróis e danos no painel. Com o 3D aberto o robô motorista roda a rota (pelas ruas, se houver), coleta os contêineres com o basculador e descarrega na empresa.', w: 9.6, d: 2.6, h: 3.6, build: (P, c) => caminhao(P, c, { L: 9.6, H: 3.6, eixos: [-2.0, -3.3] }), depois: depoisCaminhao },
    compactador_10: { rotulo: 'Caminhão compactador 10 m³ (4×2, 7,8 m)', w: 7.8, d: 2.6, h: 3.4, build: (P, c) => caminhao(P, c, { L: 7.8, H: 3.4, eixos: [-2.0] }), depois: depoisCaminhao },
    poliguindaste: { rotulo: 'Caminhão poliguindaste (caçamba 5 m³)', w: 7.5, d: 2.6, h: 3.2, build: (P, c) => caminhao(P, c, { L: 7.5, H: 3.2, eixos: [-2.0], poli: true, cor2: 0xf2b705 }), depois: depoisCaminhao },
  },
  painelExtra: (o) => painel(o), wireExtra: (p, o, ctx, salvar) => ligarPainel(p, o, salvar) });
  CC.reg('conteiner-lixo', { rotulo: 'Contêiner de lixo (120, 240, 360, 1000 L) — oco, com sacos de lixo', icone: '🗑️', cat: 'rural', semEmpilhar: true, padrao: 'l1000', modelos: Object.fromEntries(Object.entries(CONTS).map(([k, s]) => [k, { rotulo: s.rot, info: 'Oco, laterais paralelas, tampa (E). Campo "lixo" (%) = quantos sacos tem dentro; enche com o tempo e o caminhão coleta com o basculador. E no corpo tira um saco de lixo.', w: s.W + 0.06, d: s.D + 0.1, h: s.H, build: (P, c) => conteiner(P, c, s) }])),
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🗑️ Lixo</div><label class="map-panel-field"><span>Ocupação (%)</span><input type="range" id="ct-lixo" min="0" max="100" step="5" value="' + Math.round(+o.lixo || 0) + '"></label></div>',
    wireExtra: (p, o, ctx, salvar) => { const r = p.querySelector('#ct-lixo'); if (r) r.addEventListener('change', () => salvar({ lixo: +r.value })); } });
  const capDe = (o) => (o.tipo === 'conteiner-lixo' ? (CONTS[o.modelo] || CONTS.l1000).cap : ({ pedal_inox: 30, pedal_plastico: 15, cesto_tela: 15, seletiva_papel: 50, contentor_120: 120 })[o.modelo] || 30);

  /* ── SACO DE LIXO (objeto preenchível) ── */
  const SACOS = { s15: { rot: 'Saco de lixo 15 L', L: 15 }, s30: { rot: 'Saco de lixo 30 L', L: 30 }, s50: { rot: 'Saco de lixo 50 L', L: 50 }, s100: { rot: 'Saco de lixo 100 L', L: 100 }, s200: { rot: 'Saco de lixo 200 L (reforçado)', L: 200 } };
  const dimSaco = (L) => { const r = Math.cbrt(L / 1000 / (Math.PI * 1.5 * 0.85)); return { r, h: r * 1.5 }; };
  function saco(P, c, s) {
    const { T, K } = c, o = c.obj || {}, f = Math.max(0, Math.min(100, o.lixo == null ? 100 : +o.lixo)) / 100, cor = K.plastico(CORES_SACO[o.corSaco] || CORES_SACO.preto, 0.32), d = dimSaco(s.L);
    if (f < 0.05) { const wv = d.r * 1.6, dv = d.r * 0.9; for (let i = 0; i < 3; i++) P.caixa(wv - i * 0.004, 0.003, dv - i * 0.004, 0, 0.0015 + i * 0.003, 0, cor, { r: 0.002 }); return; }   /* vazio: dobrado */
    const rnd = semente(o.id || 'saco'), k = Math.cbrt(Math.max(0.15, f));
    P.add(geoSaco(T, d.r * k, d.h * Math.max(0.45, f), rnd), cor, 0, 0, 0, {});
    P.toro(d.r * 0.09, 0.006, 0, d.h * Math.max(0.45, f) * 1.07, 0, cor, { seg: 10, segT: 4, ry: 0.5 });   /* nó das alças */
  }
  CC.reg('saco-lixo', { rotulo: 'Saco de lixo (15 a 200 L) — preenchível', icone: '🛍️', cat: 'casa', mao: true, nomeMao: 'o saco de lixo', padrao: 's100', modelos: Object.fromEntries(Object.entries(SACOS).map(([k, s]) => { const d = dimSaco(s.L); return [k, { rotulo: s.rot, info: 'Campo "lixo" (%): cheio = estufado e amarrado; vazio = dobrado. E pega; na mão, E na boca de uma lixeira/contêiner joga o saco lá dentro.', w: d.r * 2, d: d.r * 2, h: d.h * 1.12, build: (P, c) => saco(P, c, s) }]; })),
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🛍️ Saco de lixo</div><label class="map-panel-field"><span>Lixo dentro (%)</span><input type="range" id="sc-lixo" min="0" max="100" step="5" value="' + Math.round(o.lixo == null ? 100 : +o.lixo) + '"></label><label class="map-panel-field"><span>Cor</span><select id="sc-cor">' + Object.keys(CORES_SACO).map((k) => '<option value="' + k + '"' + ((o.corSaco || 'preto') === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label></div>',
    wireExtra: (p, o, ctx, salvar) => { const r = p.querySelector('#sc-lixo'), cr = p.querySelector('#sc-cor'); if (r) r.addEventListener('change', () => salvar({ lixo: +r.value })); if (cr) cr.addEventListener('change', () => salvar({ corSaco: cr.value })); } });

  // ═════════════════════════════════════ EMPRESA / ROTA ═════════════════════════════════════
  function empresaDe(o) { const m = mapa(); if (!m) return null; const st = cfg(o), es = (m.objects || []).filter((q) => q.tipo === 'empresa-servicos'); return es.find((q) => q.id === st.empresaId) || (es.length ? es.reduce((a, b) => (Math.hypot(a.x - o.x, a.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? a : b)) : null); }
  function rotaPelasLixeiras(o) { const m = mapa(), emp = empresaDe(o), ini = emp ? [emp.x, emp.y] : [o.x, o.y], resto = (m.objects || []).filter(COLETAVEL).map((q) => [q.x, q.y]), out = []; let p = ini; while (resto.length) { let bi = 0, bd = 1e18; resto.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); p = resto.splice(bi, 1)[0]; out.push([+(p[0] + 3).toFixed(2), +p[1].toFixed(2)]); } return out; }
  function painel(o) {
    const st = cfg(o), m = mapa(), es = ((m && m.objects) || []).filter((q) => q.tipo === 'empresa-servicos'), emp = empresaDe(o), est = estadoDe(o), R = RT.get(o.id);
    const ck = (attr, on, txt) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" ' + attr + (on ? ' checked' : '') + ' style="width:auto"> <span>' + txt + '</span></label>';
    return '<div class="map-panel-section lixo280"><div class="map-panel-section-title">🚛 Coleta de lixo</div>'
      + '<label class="map-panel-field"><span>Empresa (garagem)</span><select data-emp>' + (es.length ? es.map((e) => '<option value="' + e.id + '"' + (emp && e.id === emp.id ? ' selected' : '') + '>' + esc(e.nome || 'Empresa de serviços') + '</option>').join('') : '<option value="">(nenhuma no mapa)</option>') + '</select></label>'
      + (es.length ? '' : '<button type="button" class="btn btn-sm" data-criaemp>🏢 Criar empresa de serviços urbanos aqui perto</button>')
      + ck('data-ativo', st.ativo, 'Em operação') + ck('data-robo', st.robo !== false, '🤖 Motorista robô (sem ele o caminhão não sai)') + ck('data-ruas', st.ruas !== false, '🛣️ Seguir as ruas (trânsito da cidade) quando houver')
      /* [282ª] motor, câmbio, comporta/caçamba (intertravadas) e compactador */
      + ck('data-motor', st.motor !== false, '🔑 Motor ligado (desligado o caminhão não anda)')
      /* [283ª] limpadores, setas, luzes de freio; entrar como passageiro / dirigir */
      + '<div class="lin" style="display:flex;gap:6px;flex-wrap:wrap"><label class="map-panel-field" style="flex:1"><span>Limpadores</span><select data-limp>' + [['desligado', 'desligados'], ['intermitente', 'intermitente'], ['normal', 'normal'], ['rapido', 'rápido']].map(([v, t]) => '<option value="' + v + '"' + ((st.limpador || 'desligado') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Setas</span><select data-setas>' + [['auto', 'automáticas (curvas)'], ['esquerda', 'esquerda'], ['direita', 'direita'], ['alerta', 'pisca-alerta'], ['desligadas', 'desligadas']].map(([v, t]) => '<option value="' + v + '"' + ((st.setas || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Giroflex (teto)</span><select data-giroflex>' + [['auto', 'automático (em operação)'], ['ligado', 'ligado (piscando)'], ['desligado', 'desligado']].map(([v, t]) => '<option value="' + v + '"' + ((st.giroflex || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Luzes laterais</span><select data-laterais>' + [['piscam', 'piscam com o giroflex'], ['fixas', 'acesas fixas'], ['desligadas', 'desligadas']].map(([v, t]) => '<option value="' + v + '"' + ((st.laterais || 'piscam') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Luzes de freio</span><select data-freios>' + [['auto', 'automáticas (ao frear)'], ['ligados', 'ligadas'], ['desligados', 'desligadas']].map(([v, t]) => '<option value="' + v + '"' + ((st.freios || 'auto') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn btn-sm" data-pass title="No 3D: a câmera vai para o banco do passageiro e você viaja enquanto o robô faz a coleta (E desce, F toma a direção)">🪑 Viajar como passageiro</button><button type="button" class="btn btn-sm" data-dirigir title="No 3D: você assume o volante (E sai com o caminhão parado)">🚛 Dirigir</button></div>'
      + '<div style="font-size:12px;margin:2px 0">⚙️ <span data-cambio282="' + esc(o.id) + '">' + (R ? textoCambio(R) : (st.motor === false ? 'motor desligado' : 'marcha N · 800 rpm · 0 km/h')) + '</span></div>'
      + '<label class="map-panel-field" title="O compactador é ativado depois deste número de coletas (a placa varre o funil para dentro da caixa)"><span>Compactar a cada (coletas)</span><input type="number" data-compac min="1" max="20" step="1" value="' + Math.max(1, +st.compactarCada || 3) + '"></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn btn-sm" data-comporta title="Abre/fecha a comporta traseira (~60°, devagar). Só fecha com a caçamba abaixada.">↥ Comporta traseira</button><button type="button" class="btn btn-sm" data-bascula title="Inclina a caçamba ~40° — só com a comporta totalmente aberta (intertravamento de segurança)">⤴ Bascular a caçamba</button><button type="button" class="btn btn-sm" data-compactar title="Aciona agora o ciclo do compactador">🗜️ Compactar</button></div>'
      + '<div class="lin" style="display:flex;gap:6px"><label class="map-panel-field"><span>Início (h)</span><input type="number" data-ini min="0" max="24" step="0.5" value="' + st.inicio + '"></label><label class="map-panel-field"><span>Fim (h)</span><input type="number" data-fim min="0" max="24" step="0.5" value="' + st.fim + '"></label></div>'
      + '<label class="map-panel-field"><span>Velocidade (km/h)</span><input type="number" data-vel min="5" max="60" step="1" value="' + Math.round(st.vel * 3.6) + '"></label>'
      + '<label class="map-panel-field"><span>Faróis</span><select data-farois>' + [['auto', 'automáticos (acendem à noite)'], ['ligado', 'ligados'], ['desligado', 'desligados']].map(([v, t]) => '<option value="' + v + '"' + (st.farois === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<div style="font-size:12px">Itinerário: <b>' + st.pontos.length + '</b> pontos · carga: <b>' + Math.round(st.carga) + '%</b>' + (R ? ' · ' + (R.rua ? '🛣️ pelas ruas' : '🧭 livre') : '') + '</div>'
      + '<div style="font-size:12px;margin-top:4px">Estado: <b>' + ['Intacto', 'Amassado', 'Muito danificado', 'Inutilizável (não anda)', 'Pegando fogo', 'Carbonizado'][est.nivel] + '</b> (' + Math.round(est.dano) + '%)<div style="height:6px;border-radius:3px;background:#334155;margin-top:3px"><div style="height:6px;border-radius:3px;width:' + Math.round(est.dano) + '%;background:' + (est.dano >= 80 ? '#ef4444' : est.dano >= 50 ? '#f59e0b' : '#22c55e') + '"></div></div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-sm" data-edit>✏️ Editar no 2D</button><button type="button" class="btn btn-sm" data-auto>🗑️ Gerar pelas lixeiras</button><button type="button" class="btn btn-sm" data-limpa>Limpar rota</button><button type="button" class="btn btn-sm" data-desc>Descarregar</button><button type="button" class="btn btn-sm" data-buzina>📯 Buzinar</button><button type="button" class="btn btn-sm" data-conserta>🔧 Consertar</button></div>'
      + '<div style="font-size:11px;opacity:.75">No 2D a rota fica tracejada e numerada. Com o 3D aberto o robô motorista sai da empresa, percorre os pontos (pelas ruas, se o caminhão estiver numa rua), para nos contêineres perto da traseira e os esvazia com o basculador, para diante de pedestres e volta para descarregar quando enche. E na cabine liga/desliga os faróis.</div></div>';
  }
  function ligarPainel(p, o, salvar) {
    const q = (s) => p.querySelector('.lixo280 ' + s), up = (patch) => { const st = Object.assign(cfg(o), patch); o.coleta = st; salvar({ coleta: st }); };
    const e = q('[data-emp]'); if (e) e.addEventListener('change', () => up({ empresaId: e.value || null }));
    const ce = q('[data-criaemp]'); if (ce) ce.addEventListener('click', () => { const m = mapa(); if (!m || !window.Mapping) return; const emp = Mapping.addObject(m, o.x + 14, o.y, 'empresa-servicos', { nome: 'Limpa Cidade — Serviços Urbanos' }); try { if (window.DB) DB.saveMap(m); MapView._redrawDirty = true; if (MapView.render) MapView.render(); } catch (er) { /* ignora */ } up({ empresaId: emp.id }); toast('🏢 Empresa criada (garagem do caminhão).'); });
    [['[data-ativo]', 'ativo'], ['[data-robo]', 'robo'], ['[data-ruas]', 'ruas']].forEach(([s, k]) => { const el = q(s); if (el) el.addEventListener('change', () => { up({ [k]: el.checked }); if (k === 'ruas' && window.ODRota) ODRota.soltar(o); }); });
    [['[data-ini]', 'inicio'], ['[data-fim]', 'fim']].forEach(([s, k]) => { const el = q(s); if (el) el.addEventListener('change', () => up({ [k]: Math.max(0, Math.min(24, +el.value || 0)) })); });
    const vl = q('[data-vel]'); if (vl) vl.addEventListener('change', () => up({ vel: Math.max(5, Math.min(60, +vl.value || 20)) / 3.6 }));
    const fa = q('[data-farois]'); if (fa) fa.addEventListener('change', () => up({ farois: fa.value }));
    const ed = q('[data-edit]'); if (ed) ed.addEventListener('click', () => editar(o));
    const au = q('[data-auto]'); if (au) au.addEventListener('click', () => { const pts = rotaPelasLixeiras(o); up({ pontos: pts }); toast(pts.length ? '🗺️ Rota com ' + pts.length + ' paradas (vizinho mais próximo).' : 'Não há lixeiras/contêineres no mapa.'); });
    const li = q('[data-limpa]'); if (li) li.addEventListener('click', () => up({ pontos: [] }));
    const de = q('[data-desc]'); if (de) de.addEventListener('click', () => up({ carga: 0 }));
    [['[data-limp]', 'limpador'], ['[data-setas]', 'setas'], ['[data-freios]', 'freios'], ['[data-giroflex]', 'giroflex'], ['[data-laterais]', 'laterais']].forEach(([sl, k]) => { const el = q(sl); if (el) el.addEventListener('change', () => up({ [k]: el.value })); });   /* [283ª] */
    const pa = q('[data-pass]'); if (pa) pa.addEventListener('click', () => { const v = window.View3D; if (!v || !v._engine || !v._container || v._container.offsetParent === null) { toast('Abra o 3D (Ver em 3D) para entrar no caminhão.'); return; } entrarPassageiro(v, o); });
    const di = q('[data-dirigir]'); if (di) di.addEventListener('click', () => { const v = window.View3D; if (!v || !v._engine || !v._container || v._container.offsetParent === null) { toast('Abra o 3D (Ver em 3D) para dirigir.'); return; } if (v._passageiro) v._passageiro = null; tomarDirecao(v, o); });
    const mo = q('[data-motor]'); if (mo) mo.addEventListener('change', () => { up({ motor: mo.checked }); toast(mo.checked ? '🔑 Motor ligado (marcha lenta 800 rpm).' : '🔑 Motor desligado.'); });   /* [282ª] */
    const cc = q('[data-compac]'); if (cc) cc.addEventListener('change', () => up({ compactarCada: Math.max(1, Math.min(20, Math.round(+cc.value) || 3)) }));
    const cp = q('[data-comporta]'); if (cp) cp.addEventListener('click', () => alternarComporta(o));
    const ba = q('[data-bascula]'); if (ba) ba.addEventListener('click', () => alternarBascula(o));
    const ca = q('[data-compactar]'); if (ca) ca.addEventListener('click', () => { const R = RT.get(o.id); if (!R) { toast('Abra o 3D para ver o compactador.'); return; } R.comp = { t: 0 }; toast('🗜️ Compactador ativado.'); });
    const bz = q('[data-buzina]'); if (bz) bz.addEventListener('click', () => buzina(0));
    const co = q('[data-conserta]'); if (co) co.addEventListener('click', () => { gravarVeiculo(o, { dano: 0, fogoDesde: null, queimado: false }); toast('🔧 Caminhão consertado.'); });
  }
  function gravarVeiculo(o, patch) { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'veiculo', patch, { refazer: true }); else { o.veiculo = Object.assign({}, o.veiculo || {}, patch); try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } } }

  /* edição do itinerário no 2D: cada clique acrescenta um ponto */
  let ED = null;
  function editar(o) {
    const MV = window.MapView, cv = MV && MV._renderer && MV._renderer.canvas; if (!cv || !MV._renderer) { toast('Abra o mapa 2D para editar a rota.'); return; } if (ED) fimEd();
    const barra = document.createElement('div'); barra.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:99999;background:#0f172a;color:#fff;padding:8px 12px;border-radius:10px;font:13px system-ui;border:1px solid #f57c00;display:flex;gap:8px;align-items:center';
    barra.innerHTML = '🚛 Editando o itinerário: clique no mapa para acrescentar pontos · <button data-u>↶ Desfazer (Backspace)</button><button data-f>✔ Terminar (Enter)</button>'; document.body.appendChild(barra);
    const md = (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopImmediatePropagation(); const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * cv.width / r.width, sy = (e.clientY - r.top) * cv.height / r.height, w = MV._renderer.screenToWorld(sx, sy); const st = cfg(o); st.pontos.push([+w.x.toFixed(2), +(w.y != null ? w.y : w.z).toFixed(2)]); o.coleta = st; try { if (window.DB) DB.saveMap(MV._map); MV._redrawDirty = true; MV.render && MV.render(); } catch (er) { /* ignora */ } };
    const blk = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const kd = (e) => { if (e.code === 'Enter' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fimEd(); } else if (e.code === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); desfazer(); } };
    const desfazer = () => { const st = cfg(o); st.pontos.pop(); o.coleta = st; try { DB.saveMap(MV._map); MV._redrawDirty = true; MV.render && MV.render(); } catch (er) { /* ignora */ } };
    cv.addEventListener('mousedown', md, true); cv.addEventListener('mouseup', blk, true); cv.addEventListener('click', blk, true); window.addEventListener('keydown', kd, true);
    barra.querySelector('[data-u]').addEventListener('click', desfazer); barra.querySelector('[data-f]').addEventListener('click', () => fimEd());
    ED = { o, barra, off: () => { cv.removeEventListener('mousedown', md, true); cv.removeEventListener('mouseup', blk, true); cv.removeEventListener('click', blk, true); window.removeEventListener('keydown', kd, true); } };
  }
  function fimEd() { if (!ED) return; ED.off(); ED.barra.remove(); toast('🗺️ Itinerário com ' + cfg(ED.o).pontos.length + ' pontos.'); try { if (window.MapView && MapView._map && window.DB) DB.saveMap(MapView._map); MapView._redrawDirty = true; if (MapView.render) MapView.render(); } catch (e) { /* ignora */ } ED = null; }

  /* 2D: rota tracejada laranja com os números das paradas e a garagem */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, Rr) => {
    const m = Rr.mapData || mapa(); if (!m) return; const cs = (m.objects || []).filter((o) => o.tipo === 'caminhao-lixo'); if (!cs.length) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    cs.forEach((o) => { const st = cfg(o), emp = empresaDe(o), pts = (emp ? [[emp.x, emp.y]] : []).concat(st.pontos); if (pts.length < 1) return; const sc = pts.map(([x, y]) => Rr.worldToScreen(x, y));
      ctx.strokeStyle = '#f57c00'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.beginPath(); sc.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); if (sc.length > 2) ctx.lineTo(sc[0].x, sc[0].y); ctx.stroke(); ctx.setLineDash([]);
      sc.forEach((p, i) => { ctx.fillStyle = i === 0 && emp ? '#2e7d32' : '#f57c00'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i === 0 && emp ? 'G' : String(emp ? i : i + 1), p.x, p.y); });
      const p = Rr.worldToScreen(o.x, o.y); ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🚛 ' + Math.round(st.carga) + '%' + (estadoDe(o).dano >= 20 ? ' · dano ' + Math.round(estadoDe(o).dano) + '%' : ''), p.x, p.y - 22); });
    ctx.restore();
  });

  // ═════════════════════════════════════ BUZINA (WebAudio) ═════════════════════════════════════
  /** [281ª] buzina a ar de dois tons (≈ 330 e 415 Hz, onda quadrada filtrada); d = distância até a câmera (volume) */
  function buzina(d) {
    const A = window.AudioFX, ctx = A && A._ctx; if (!ctx || ctx.state !== 'running') return false;
    const vol = Math.max(0, 1 - (d || 0) / 120) * 0.12; if (vol <= 0.002) return false; const t = ctx.currentTime, g = ctx.createGain(), fil = ctx.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + 0.55); g.gain.linearRampToValueAtTime(0, t + 0.7);
    [330, 415].forEach((f) => { const os = ctx.createOscillator(); os.type = 'square'; os.frequency.value = f; os.connect(fil); os.start(t); os.stop(t + 0.75); });
    fil.connect(g); g.connect((A.destino && A.destino('veiculos')) || ctx.destination); return true;
  }

  // ═════════════════════════════════════ LAÇO DE OPERAÇÃO (3D) ═════════════════════════════════════
  const RT = new Map();   /* id → estado de execução (não vai para o mapa salvo) */
  const hora = () => { try { if (window.TimeManager && TimeManager.hora) return TimeManager.hora(); } catch (e) { /* ignora */ } return 12; };
  function salvarSim(m) { try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(m, { simulacao: true }); else if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ } }
  const SOLIDOS = /^(muro|portao-metal|tela-protecao|poste|hidrante|pilar|portao-automatico|porteira|cerca|cerca-eletrica|semaforo|ponto-onibus|arvore)$/;
  const VEICULOS = /^(carro|onibus|caminhao-lixo)$/;
  /** peças do grupo 3D (refeitas quando o objeto é reconstruído) */
  function pecas(g) {
    if (g.userData._pc281) return g.userData._pc281;
    const P = { rodas: [], pivos: [], corpo: null, bas: null, pente: null, farois: [], freios: [], piscas: [], neblina: [], trabalho: [], giro: [], volante: null, base: [] };
    g.traverse((x) => { const u = x.userData || {}; if (u.roda281) P.rodas.push(x); if (u.pivo281) P.pivos.push(x); if (u.carroceria281) P.corpo = x; if (u.bascula280) P.bas = x; if (u.pente281) P.pente = x; if (u.farol281) P.farois.push(x); if (u.freio281) P.freios.push(x); if (u.pisca281) P.piscas.push(x); if (u.neblina281) P.neblina.push(x); if (u.trabalho281) P.trabalho.push(x); if (u.giroflex280) P.giro.push(x); if (u.lateral281) (P.lat = P.lat || []).push(x); if (u.volante281) P.volante = x; if (u.cacamba282) P.cac = x; if (u.comporta282) P.comp = x; if (u.aba282) P.aba = x; if (u.placa282) { P.placa = x; P.placa0 = x.rotation.z; } if (u.funil282) P.funil = x;
      /* [283ª] cilindros animados, placa ejetora, lixo da caixa, limpadores, luz de ré e o robô motorista */
      if (u.cil282) (P.cils = P.cils || []).push(x); if (u.ejetor282) P.ejetor = x; if (u.hasteEj282) P.hasteEj = x; if (u.carga282) P.carga = x; if (u.limp282) (P.limp = P.limp || []).push(x); if (u.re282) (P.re = P.re || []).push(x); if (u.robo282) P.robo = x; if (u.ponteiro283) (P.pont = P.pont || []).push(x); });   /* [282ª] caçamba, comporta, aba da boca, placa e funil */
    [...P.pivos, ...P.rodas.filter((r) => !(r.parent && r.parent.userData && r.parent.userData.pivo281))].forEach((x) => P.base.push({ g: x, y: x.position.y, info: (x.userData.roda281 || (x.children[0] && x.children[0].userData.roda281) || {}) }));
    g.userData._pc281 = P; return P;
  }
  const grupoDe = (eng, o) => { const R = RT.get(o.id); if (R && R.g && R.g.parent === eng._group && R.g.userData.objRef === o) return R.g; const g = eng._group.children.find((x) => x.userData && x.userData.objRef === o) || null; if (R) R.g = g; return g; };
  const grupoObj = (eng, q) => eng._group.children.find((x) => x.userData && (x.userData.objRef === q || (x.userData.pick && x.userData.pick.ref === q))) || null;
  /** emissor de partículas compartilhado (fumaça, fogo, lixo caindo) */
  function fx(eng) {
    if (eng._fxLixo281 || !window.ParticleEmitter) return eng._fxLixo281 || null;
    const T = eng.THREE, e = { fumaca: new ParticleEmitter(T, { max: 600, gravidade: 0.6, arrasto: 0.8, tam: 0.35, cresce: 2.2, vida: 2.6, corA: 0xdddddd, alfa: 0.45 }), fogo: new ParticleEmitter(T, { max: 400, gravidade: 2.2, arrasto: 1.2, tam: 0.3, cresce: 0.6, vida: 0.8, corA: 0xffb020, corB: 0xff3b0a, aditivo: true }), lixo: new ParticleEmitter(T, { max: 500, gravidade: -9.81, arrasto: 0.3, tam: 0.06, vida: 1.6, corA: 0x2a2a2a, corB: 0x6b4f2a, alfa: 1, chao: 0.02 }) };
    Object.values(e).forEach((p) => { (eng.scene || eng._group).add(p.pontos); try { const cv = eng.renderer && eng.renderer.domElement; p.ajustarTela(cv ? cv.clientHeight : 700, eng.camera3 ? eng.camera3.fov : 60); } catch (er) { /* ignora */ } });
    eng._fxLixo281 = e; return e;
  }
  /** obstáculos de pedestres: pedestres do trânsito, robôs de serviço e VOCÊ (andando) */
  function pedestres(view, o) {
    const out = []; try { if (window.ODTransito && ODTransito.pedestres) ODTransito.pedestres.forEach((P) => out.push({ x: P.o.x, y: P.o.y })); } catch (e) { /* ignora */ }
    try { if (window.ODServicos && ODServicos.obstaculos) ODServicos.obstaculos().forEach((P) => P && P.o && out.push({ x: P.o.x, y: P.o.y })); } catch (e) { /* ignora */ }
    const cam = view && view._camera, dirigindo = window.View3D && View3D._carroControlado; if (cam && !dirigindo && cam.y < 3.5) out.push({ x: cam.x, y: cam.z, voce: true });
    return out;
  }
  /** algum pedestre na frente (corredor de W/2 + 1,2 m, até 7 m além do para-choque)? */
  function pedNaFrente(view, o, meta) { const a = o.angulo || 0, hx = Math.cos(a), hz = Math.sin(a); return pedestres(view, o).find((p) => { const dx = p.x - o.x, dz = p.y - o.y, fr = dx * hx + dz * hz, la = Math.abs(-dx * hz + dz * hx); return fr > meta.L / 2 - 0.5 && fr < meta.L / 2 + 7 && la < meta.W / 2 + 1.2; }) || null; }
  /** contêiner/lixeira com lixo junto da TRASEIRA (ponto do basculador) */
  function coletavelNaTraseira(m, o, R, meta) {
    const a = o.angulo || 0, hx = Math.cos(a), hz = Math.sin(a);
    let melhor = null;   /* o mais próximo à frente da traseira (até 14 m) — o caminhão freia para a traseira parar ao lado dele */
    (m.objects || []).forEach((q) => { if (!COLETAVEL(q) || (+q.lixo || 0) < 15 || R.feitas.has(q.id)) return; const dx = q.x - o.x, dz = q.y - o.y, fr = dx * hx + dz * hz, la = Math.abs(-dx * hz + dz * hx), falta = fr - meta.xTras; if (falta > -1.8 && falta < 14 && la < 4.5 && (!melhor || falta < melhor.falta)) melhor = { q, falta }; });
    return melhor;
  }
  /** limite para o trânsito (od-transito.js chama para o caminhão): parado coletando, pedestre/você na frente ou quebrado */
  function limite(o, ia) {
    const R = RT.get(o.id); if (!R) return null;
    if (R.modo === 'coletando' || R.modo === 'descarregando' || R.pedParado || R.ponto) { ia.v = Math.min(ia.v, 0.3); return -1; }
    if (R.prox) return Math.sqrt(2 * 1.8 * Math.max(0, R.prox.falta)) + 0.25;   /* freia para parar com a traseira no contêiner */
    return null;
  }
  const extensao = (o) => { const L = { compactador_15: 9.6, compactador_10: 7.8, poliguindaste: 7.5 }[o.modelo] || 9.6; return { f: L / 2 + 0.3, t: L / 2 + 1.1, w: 2.6 }; };
  const naRua = (o) => { const R = RT.get(o.id); return !!(R && R.rua && R.operando); };

  /* coleta automatizada: o contêiner vai ao pente, sobe, tomba, desce e volta ao lugar */
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  function quadroColeta(eng, o, g, R, P, dt, st) {
    const T = eng.THREE, C = R.col, q = C.q; C.t += dt;
    const DUR = { aprox: 2.4, sobe: 2.4, tomba: 2.2, desce: 2.2, volta: 2.4 }, ordem = ['aprox', 'sobe', 'tomba', 'desce', 'volta'];
    let fase = C.fase; if (C.t >= DUR[fase]) { C.t -= DUR[fase]; const i = ordem.indexOf(fase); fase = C.fase = ordem[i + 1] || 'fim'; }
    if (fase === 'fim') {
      if (C.gq) { C.gq.position.copy(C.p0); C.gq.quaternion.copy(C.q0); }
      st.carga = Math.min(100, st.carga + capDe(q) / 150 * ((+q.lixo || 0) / 100) * 10); q.lixo = 0; R.feitas.add(q.id); o.coleta = st;
      toast('🗑️ ' + (q.nome || (q.tipo === 'conteiner-lixo' ? 'Contêiner' : 'Lixeira')) + ' esvaziado(a) pelo basculador — carga ' + Math.round(st.carga) + '%');
      try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(q.id); } catch (e) { /* ignora */ }
      if (P.bas) P.bas.rotation.z = 0; R.modo = 'rodando'; R.col = null; R.aba = 0;
      /* [282ª] "Após algumas coletas, o compactador é ativado para compactar o lixo": a cada N coletas (padrão 3) o funil é varrido para dentro */
      R.funil = (R.funil || 0) + 1; if (R.funil >= Math.max(1, +st.compactarCada || 3)) { R.comp = { t: 0 }; toast('🗜️ Compactador ativado — a placa empurra o lixo do funil para dentro da caixa.'); }
      return;
    }
    const k = Math.min(1, C.t / DUR[fase]), angMax = 2.5;
    const ang = fase === 'sobe' ? -angMax * ease(k) : fase === 'tomba' ? -angMax - Math.sin(k * Math.PI * 6) * 0.05 : fase === 'desce' ? -angMax * (1 - ease(k)) : 0;
    if (P.bas) P.bas.rotation.z = ang;
    R.aba = fase === 'sobe' ? ease(k) : fase === 'tomba' ? 1 : fase === 'desce' ? 1 - ease(Math.max(0, k * 1.4 - 0.4)) : 0;   /* [282ª] aba da boca abre para o lixo entrar */
    if (!C.gq) return;
    /* pose de engate: o pente segura a borda da frente do contêiner */
    g.updateMatrixWorld(true); const mw = P.pente ? P.pente.matrixWorld.clone() : g.matrixWorld.clone();
    const off = new T.Matrix4().makeTranslation(0, -C.hLabio, -C.D / 2 - 0.05), pose = mw.multiply(off), pos = new T.Vector3(), qu = new T.Quaternion(), sc = new T.Vector3(); pose.decompose(pos, qu, sc);
    if (fase === 'aprox' || fase === 'volta') { const t = ease(fase === 'aprox' ? k : 1 - k); C.gq.position.lerpVectors(C.p0, pos, t); C.gq.position.y += Math.sin(t * Math.PI) * 0.04; C.gq.quaternion.slerpQuaternions(C.q0, qu, t); }
    else { C.gq.position.copy(pos); C.gq.quaternion.copy(qu); }
    /* tampa abre ao tombar; sacos somem e o lixo cai na boca */
    if (C.tampa) C.tampa.rotation.x = fase === 'tomba' ? -1.9 * Math.min(1, k * 4) : fase === 'desce' ? -1.9 * (1 - k) : 0;
    if (C.sacos) C.sacos.visible = !(fase === 'tomba' && k > 0.25) && fase !== 'desce';
    if (fase === 'tomba' && k > 0.2 && k < 0.7) { const F = fx(eng); if (F) { const b = new T.Vector3(0, C.hLabio, C.D / 2).applyMatrix4(C.gq.matrixWorld); F.lixo.emitir(Math.ceil(dt * 120), b, { x: 0, y: -0.5, z: 0 }, 0.6, { jit: 0.3 }); } }
  }
  function iniciarColeta(eng, o, R, q) {
    const gq = grupoObj(eng, q), C = { q, gq, fase: 'aprox', t: 0 };
    if (gq) { C.p0 = gq.position.clone(); C.q0 = gq.quaternion.clone(); const s = q.tipo === 'conteiner-lixo' ? (CONTS[q.modelo] || CONTS.l1000) : { D: +q.profundidade || 0.3, H: +q.altura || 0.5 }; C.D = s.D; C.hLabio = (s.H || 0.5) - 0.12; gq.traverse((x) => { const u = x.userData || {}; if (u.sacos281) C.sacos = x; if (u.odMovel && u.odMovel.chave === 'tampa') C.tampa = x; }); }
    R.col = C; R.modo = 'coletando';
  }
  /* ═════════════════ [282ª] MECANISMO TRASEIRO, COMPACTADOR E CÂMBIO ═════════════════
     Prompt "prompt-IA dirigibilidade e caminhão de lixo.txt": tampa traseira abre/fecha com rotação suave (~60°), a caçamba inclina 45°
     SOMENTE com a tampa totalmente aberta (intertravamento) e a tampa só fecha com a caçamba abaixada; câmbio com marchas −1 (ré), 0 (neutro)
     e 1–6, RPM com marcha lenta e limite; motor liga/desliga. R.alvoC / R.alvoB = alvos (0/1) da comporta e da caçamba; R.kc / R.kb = pose. */
  function rtDe(o) { let R = RT.get(o.id); if (!R) { R = { i: 0, modo: 'rodando', t: 0, feitas: new Set(), v: 0, delta: 0 }; RT.set(o.id, R); } return R; }
  function alternarComporta(o) {
    const R = rtDe(o); if (R.modo === 'descarregando') { toast('Aguarde: descarregando.'); return; }
    if (R.alvoC && (R.kb > 0 || R.alvoB)) { toast('🔒 Intertravamento: abaixe a caçamba antes de fechar a comporta.', 'error'); return; }
    R.alvoC = R.alvoC ? 0 : 1; toast(R.alvoC ? '↥ Abrindo a comporta traseira…' : '↧ Fechando a comporta traseira…');
  }
  function alternarBascula(o) {
    const R = rtDe(o); if (R.modo === 'descarregando') { toast('Aguarde: descarregando.'); return; }
    if (!R.alvoB && (R.kc || 0) < 0.999) { toast('🔒 Intertravamento de segurança: abra a comporta traseira por completo antes de bascular a caçamba.', 'error'); return; }
    R.alvoB = R.alvoB ? 0 : 1; R.despeja = R.alvoB && cfg(o).carga > 1 ? 1 : 0; toast(R.alvoB ? '⤴ Basculando a caçamba…' : '⤵ Abaixando a caçamba…');
  }
  const ANG_COMP = -1.05, ANG_BASC = Math.PI / 4, T_COMP = 2.6, T_BASC = 4.2;
  function mecanismo(eng, o, R, P, dt, st) {
    R.kc = R.kc || 0; R.kb = R.kb || 0;
    const aC = R.alvoC ? 1 : 0, aB = R.alvoB ? 1 : 0;
    /* intertravamento: a caçamba só sobe com a comporta toda aberta; a comporta só fecha com a caçamba toda abaixada */
    if (aB > R.kb && R.kc >= 0.999) R.kb = Math.min(1, R.kb + dt / T_BASC); else if (aB < R.kb) R.kb = Math.max(0, R.kb - dt / T_BASC);
    if (aC > R.kc) R.kc = Math.min(1, R.kc + dt / T_COMP); else if (aC < R.kc && R.kb <= 0.0001) R.kc = Math.max(0, R.kc - dt / T_COMP);
    /* [315ª] a comporta é presa à caixa (dobradiça no alto) e os cilindros dela TRAVAM durante o basculamento: caixa, comporta e cilindros giram
       juntos (síncronos). Antes a comporta "contra-girava" para ficar no mesmo ângulo em relação ao chão e os cilindros esticavam até 2 ×. */
    if (P.comp) P.comp.rotation.z = ANG_COMP * ease(R.kc);
    if (P.cac) P.cac.rotation.z = ANG_BASC * ease(R.kb);
    /* aba da boca (abre enquanto o basculador despeja) */
    R.kAba = (R.kAba || 0) + ((R.aba || 0) - (R.kAba || 0)) * Math.min(1, dt * 6); if (P.aba) P.aba.rotation.z = 1.2 * R.kAba;   /* [283ª] a cortina de borracha levanta para dentro */
    /* compactador: a placa desce varrendo o funil e volta (≈ 7 s); o lixo do funil some quando ela passa */
    let fun = Math.min(1, (R.funil || 0) / Math.max(1, +st.compactarCada || 3));
    if (R.comp) {
      R.comp.t += dt; const t = R.comp.t, k = t < 3 ? ease(t / 3) : t < 4 ? 1 : t < 7 ? 1 - ease((t - 4) / 3) : 0;
      if (P.placa) P.placa.rotation.z = P.placa0 + 1.25 * k;   /* [283ª] a lâmina varre da boca para dentro da caixa */
      if (t > 1.5 && R.funil) { R.funil = 0; } if (t >= 7) { R.comp = null; try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } }   /* [283ª] remonta: o lixo compactado aparece dentro da caixa */
      fun = t < 2.2 ? fun * (1 - ease(Math.min(1, t / 2.2))) : 0;
    } else if (P.placa) P.placa.rotation.z = P.placa0;
    if (P.funil) { P.funil.visible = fun > 0.02; P.funil.scale.y = Math.max(0.02, fun); }
    /* [283ª] placa ejetora: com a caçamba erguida e despejando, avança e empurra o lixo para fora pela boca; depois volta */
    const ejAlvo = R.kb > 0.85 && (R.despeja || 0) > 0 ? 1 : 0; R.ej = R.ej || 0; R.ej += Math.sign(ejAlvo - R.ej) * Math.min(Math.abs(ejAlvo - R.ej), dt / 3.5);
    if (P.ejetor) { const E = P.ejetor.userData.ejetor282; P.ejetor.position.x = E.base - ease(R.ej) * E.curso; if (P.hasteEj) P.hasteEj.scale.x = Math.max(0.02, P.hasteEj.userData.hasteEj282.x0 - (P.ejetor.position.x + 0.11)); if (P.carga) { P.carga.position.x = -ease(R.ej) * E.curso * 1.1; P.carga.visible = R.ej < 0.92; } }
    /* [283ª] cilindros hidráulicos: cada um liga dois pontos (âncora fixa e ponto que se move junto da peça), a camisa aponta para o outro
       ponto e a haste (ou os estágios do telescópico) acompanha a distância — nada fica solto */
    (P.cils || []).forEach((g) => cilindro(g, P, R));
    /* lixo caindo da caçamba basculada */
    if (R.kb > 0.85 && (R.despeja || 0) > 0 && P.cac) { const F = fx(eng); if (F) { const T = eng.THREE, b = P.cac.localToWorld(new T.Vector3(-0.3, 0.5, 0)); F.lixo.emitir(Math.ceil(dt * 160), b, { x: 0, y: -0.3, z: 0 }, 0.9, { jit: 0.6 }); } }
  }
  const gira = (p, c, a) => { const dx = p[0] - c[0], dy = p[1] - c[1], co = Math.cos(a), si = Math.sin(a); return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co]; };
  function cilindro(g, P, R) {
    const C = g.userData.cil282; let B;
    if (C.tipo === 'hoist') B = gira(C.B, C.piv, P.cac ? P.cac.rotation.z : 0);
    else if (C.tipo === 'comporta') B = gira(C.Bt, C.hinge, P.comp ? P.comp.rotation.z : 0);
    else if (C.tipo === 'packer') { const a = P.placa ? P.placa.rotation.z : 0; B = [C.piv[0] - C.cLocal[1] * Math.sin(a) + C.cLocal[0] * Math.cos(a), C.piv[1] + C.cLocal[1] * Math.cos(a) + C.cLocal[0] * Math.sin(a)]; }
    if (!B) return; const dx = B[0] - C.A[0], dy = B[1] - C.A[1], d = Math.hypot(dx, dy);
    g.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    g.children.forEach((h) => {
      const u = h.userData || {};
      if (u.haste282) { h.position.y = u.haste282.ini; h.scale.y = Math.max(0.01, d - u.haste282.ini); }
      else if (u.estagio282) { const n = C.n || 3, e = Math.max(0, d - C.base), i = u.estagio282; h.position.y = 0.02 + e * (i - 1) / n; h.scale.y = Math.max(0.01, C.base - 0.02 + e / n); }
    });
  }
  /* [283ª] limpadores: desligado / intermitente (1 passada a cada 4 s) / normal / rápido */
  function limpadores(P, R, st, dt) {
    if (!P.limp || !P.limp.length) return; const modo = st.limpador || 'desligado', vel = { normal: 1.1, rapido: 1.9, intermitente: 1.1 }[modo] || 0;
    R.lf = R.lf || 0; R.lp = R.lp || 0;
    if (vel > 0 || R.lf > 0) {
      if (modo === 'intermitente' && R.lf === 0) { R.lp += dt; if (R.lp < 3) { aplica(0); return; } R.lp = 0; }
      R.lf += dt * (vel || 1.1); if (R.lf >= 1) R.lf = vel > 0 && modo !== 'intermitente' ? R.lf - 1 : 0;
    }
    aplica(R.lf);
    function aplica(f) { const a = Math.PI / 2 - 1.75 * (1 - Math.cos(f * TAU)) / 2; P.limp.forEach((x) => { x.rotation.x = a; }); }
  }
  /** descarga na empresa: abre a comporta → bascula → despeja → abaixa → fecha. Devolve true quando terminou. */
  function descarga(eng, o, R, P, dt, st) {
    const D = R.desc || (R.desc = { f: 'abre', t: 0 }); D.t += dt;
    if (D.f === 'abre') { R.alvoC = 1; if (R.kc >= 1 && D.t > 0.5) { D.f = 'bascula'; D.t = 0; } }
    else if (D.f === 'bascula') { R.alvoB = 1; if (R.kb >= 1) { D.f = 'despeja'; D.t = 0; } }
    else if (D.f === 'despeja') { R.despeja = 1; st.carga = Math.max(0, st.carga - dt * 25); if (D.t > 4) { R.despeja = 0; D.f = 'abaixa'; D.t = 0; } }
    else if (D.f === 'abaixa') { R.alvoB = 0; if (R.kb <= 0) { D.f = 'fecha'; D.t = 0; } }
    else if (D.f === 'fecha') { R.alvoC = 0; if (R.kc <= 0) { R.desc = null; return true; } }
    if (!P.comp || !P.cac) { if (D.t > 12) { R.desc = null; return true; } }   /* modelo poliguindaste: sem comporta */
    return false;
  }
  /** câmbio automático simulado (relações típicas de um 6 marchas de caminhão médio, diferencial 4,1, roda R 0,52 m) */
  const RELACOES = [6.0, 3.8, 2.3, 1.4, 1.0, 0.75], DIF = 4.1, RE = 6.5, LENTA = 800, CORTE = 2600, SOBE = 2100, DESCE = 1000;
  function cambio(R, st, dt) {
    if (st.motor === false) { R.marcha = 'desligado'; R.rpm = 0; return; }
    const v = R.v || 0, rodaRpm = Math.abs(v) / (2 * Math.PI * 0.52) * 60;
    if (v < -0.05) { R.marcha = -1; R.rpmAlvo = Math.max(LENTA, Math.min(CORTE, rodaRpm * RE * DIF)); }
    else if (Math.abs(v) < 0.08) { R.marcha = R.modo === 'rodando' && R.operando ? 1 : 0; R.rpmAlvo = LENTA; }
    else {
      let m = typeof R.marcha === 'number' && R.marcha > 0 ? R.marcha : 1, rpm = rodaRpm * RELACOES[m - 1] * DIF;
      if (rpm > SOBE && m < 6) { m++; rpm = rodaRpm * RELACOES[m - 1] * DIF; } else if (rpm < DESCE && m > 1) { m--; rpm = rodaRpm * RELACOES[m - 1] * DIF; }
      R.marcha = m; R.rpmAlvo = Math.max(LENTA, Math.min(CORTE, rpm + (R.acel > 0.2 ? 150 : 0)));
    }
    R.rpm = (R.rpm || LENTA) + (R.rpmAlvo - (R.rpm || LENTA)) * Math.min(1, dt * 5);
    /* [284ª] ponteiros do quadro: velocímetro 0–120 km/h e conta-giros 0–3000 rpm (arco de 270°, 0 embaixo à esquerda) */
    const Pp = R.g && R.g.userData._pc281; if (Pp && Pp.pont) Pp.pont.forEach((x) => { const f = x.userData.ponteiro283.qual === 'vel' ? Math.min(1, Math.abs(R.v || 0) * 3.6 / 120) : Math.min(1, (R.rpm || 0) / 3000), a = Math.PI * 0.75 + f * Math.PI * 1.5; x.rotation.x = Math.atan2(Math.cos(a), -Math.sin(a)); });
    const agora = performance.now(); if (agora - (R.tPainel || 0) > 300) { R.tPainel = agora; const el = document.querySelector('[data-cambio282="' + (R.g && R.g.userData.objRef ? R.g.userData.objRef.id : '') + '"]'); if (el) el.textContent = textoCambio(R); }
  }
  const textoCambio = (R) => (R.marcha === 'desligado' ? 'motor desligado' : 'marcha ' + (R.marcha === -1 ? 'R (ré)' : R.marcha === 0 ? 'N' : R.marcha + 'ª') + ' · ' + Math.round(R.rpm || 0).toLocaleString('pt-BR') + ' rpm · ' + Math.round(Math.abs(R.v || 0) * 3.6) + ' km/h')
    + (R.kc > 0.01 ? ' · comporta ' + Math.round(R.kc * 100) + '%' : '') + (R.kb > 0.01 ? ' · caçamba ' + Math.round(ANG_BASC * ease(R.kb) * 180 / Math.PI) + '°' : '');
  /* [281ª] suspensão: lombadas por roda + molas/amortecedores da carroceria (arfagem, rolagem, altura) */
  function quadroSuspensao(R, P, o, dt, v, acel, lat) {
    const S = R.susp || (R.susp = { p: 0, vp: 0, r: 0, vr: 0, h: 0, vh: 0, b: P.base.map(() => ({ y: 0, alvo: 0, t: 0 })) });
    const fis = !window.ODFisica || ODFisica.ligada;
    S.b.forEach((b, i) => { b.t -= dt; if (b.t <= 0) { b.t = 0.15 + Math.random() * 0.5; b.alvo = Math.abs(v) > 0.5 && fis ? (Math.random() - 0.5) * 0.035 * Math.min(1, Math.abs(v) / 10) : 0; } b.y += (b.alvo - b.y) * Math.min(1, dt * 10); const e = P.base[i]; if (e && e.g) e.g.position.y = e.y + b.y; });
    let fr = 0, tr = 0, nf = 0, nt = 0, esq = 0, dir = 0; P.base.forEach((e, i) => { const y = S.b[i].y, info = e.info || {}; if (info.dianteira) { fr += y; nf++; } else { tr += y; nt++; } if ((info.lado || 0) > 0) esq += y; else dir += y; });
    fr = nf ? fr / nf : 0; tr = nt ? tr / nt : 0;
    const alvoP = fis ? cl(acel * 0.0045, -0.03, 0.03) + (fr - tr) * 0.12 : 0, alvoR = fis ? cl(-lat * 0.004, -0.04, 0.04) + (esq - dir) * 0.15 : 0, alvoH = (fr + tr) * 0.35;
    const k = 70, c = 2 * 0.45 * Math.sqrt(k), passo = (x, vx, alvo) => { const a = -k * (x - alvo) - c * vx; vx += a * dt; return [x + vx * dt, vx]; };
    [S.p, S.vp] = passo(S.p, S.vp, alvoP); [S.r, S.vr] = passo(S.r, S.vr, alvoR); [S.h, S.vh] = passo(S.h, S.vh, alvoH);
    if (P.corpo) { P.corpo.rotation.z = S.p; P.corpo.rotation.x = S.r; P.corpo.position.y = S.h; }
  }
  /* [281ª] esterço de Ackermann nas rodas dianteiras (δ > 0 vira para +z local, o lado de dentro) */
  function girarRodas(P, R, o) {
    const a = o.angulo || 0, x = o.x, y = o.y;
    if (R.pg == null || !Number.isFinite(R.pg.x)) { R.pg = { x, y, a }; return; }
    const dx = x - R.pg.x, dy = y - R.pg.y, da = Math.atan2(Math.sin(a - R.pg.a), Math.cos(a - R.pg.a)); R.pg = { x, y, a };
    if (Math.hypot(dx, dy) > 5 || Math.abs(da) > 1) return;   /* teletransporte (gancho, edição no 2D): não gira */
    const fx = Math.cos(a), fy = Math.sin(a), sxv = -Math.sin(a), syv = Math.cos(a);
    P.rodas.forEach((r) => {
      const inf = r.userData.roda281 || {}, Rr = inf.R || 0.52, pv = r.parent && r.parent.userData && r.parent.userData.pivo281 ? r.parent : null;
      const xw = inf.x != null ? inf.x : (pv ? pv.position.x : r.position.x), zw = pv ? pv.position.z : r.position.z, d0 = pv ? -pv.rotation.y : 0;
      const hx = Math.cos(d0) * fx + Math.sin(d0) * sxv, hy = Math.cos(d0) * fy + Math.sin(d0) * syv;
      const dist = dx * hx + dy * hy + da * (xw * Math.sin(d0) - zw * Math.cos(d0));
      r.rotation.z -= dist / Rr;
    });
  }
  function ackermann(P, meta, delta) {
    const L = meta.entreEixos, t = meta.bitola; let dE = 0, dD = 0;
    if (Math.abs(delta) > 1e-4) { const Rc = L / Math.tan(Math.abs(delta)), din = Math.atan(L / Math.max(0.5, Rc - t / 2)), dout = Math.atan(L / (Rc + t / 2)); if (delta > 0) { dE = din; dD = dout; } else { dE = -dout; dD = -din; } }   /* roda de dentro esterça mais */
    P.pivos.forEach((pv) => { pv.rotation.y = -(pv.userData.pivo281.lado > 0 ? dE : dD); });
    if (P.volante) P.volante.rotation.z = -delta * 14;   /* relação de direção ≈ 14:1 */
  }
  function luzes(eng, g, P, o, st, R, turno, agora) {
    const noite = (() => { const h = hora(); return h < 6.2 || h > 17.8; })(), est = estadoDe(o), on = est.nivel < 3 && (st.farois === 'ligado' || (st.farois !== 'desligado' && noite && R.operando));
    P.farois.forEach((f) => { f.material.emissiveIntensity = on ? 2.6 : 0.08; }); P.neblina.forEach((f) => { f.material.emissiveIntensity = on && noite ? 1.6 : 0.05; });
    const cl281 = g.userData.cl281; if (cl281 && cl281.fachos) cl281.fachos.forEach((sp) => { sp.visible = on; sp.intensity = on ? 9 : 0; });
    /* [283ª] "As luzes de freio e setas na parte de trás e na frente devem ser funcionais. Podendo ligá-las ou desligá-las": st.freios
       (auto = acende quando freia | ligados | desligados) e st.setas (auto = as do trânsito/da sua direção | esquerda | direita | alerta |
       desligadas); a luz de ré acende engatado em ré. Lado esquerdo = z negativo (lado do motorista). */
    const fm = st.freios || 'auto', freioOn = fm === 'ligados' ? true : fm === 'desligados' ? false : !!R.freando;
    P.freios.forEach((f) => { f.material.emissiveIntensity = freioOn ? 3 : on ? 1 : 0.3; });
    const sm = st.setas || 'auto', seta = sm === 'esquerda' ? -1 : sm === 'direita' ? 1 : sm === 'auto' ? (R.seta || 0) : 0, alerta = sm === 'alerta' || (sm === 'auto' && !!R.alerta);
    const pisca = (agora % 700) < 350; P.piscas.forEach((f) => { const lado = f.userData.pisca281, ativo = seta && Math.sign(seta) === lado; f.material.emissiveIntensity = (alerta || ativo) && pisca ? 3 : 0.08; });
    (P.re || []).forEach((f) => { f.material.emissiveIntensity = (R.v || 0) < -0.05 || R.marcha === -1 ? 2.4 : 0.05; });
    /* [315ª] pedido verbatim: "As luzes laterais devem pisca junto com a luz que fica encima da cabine. Deve ser possível controlá-las também."
       st.giroflex: auto (em operação, no horário) | ligado | desligado; st.laterais: piscam (com o giroflex) | fixas | desligadas. Mesma fase. */
    const gm = st.giroflex || 'auto', giroOn = gm === 'ligado' ? true : gm === 'desligado' ? false : !!(turno && R.operando), fase = Math.sin(agora / 120) > 0;
    P.giro.forEach((x) => { if (x.material) x.material.emissiveIntensity = giroOn ? (fase ? 2.8 : 0.1) : 0.1; });
    const lm = st.laterais || 'piscam';
    (P.lat || []).forEach((x) => { if (x.material) x.material.emissiveIntensity = lm === 'desligadas' ? 0.05 : lm === 'fixas' ? (on || giroOn ? 1.6 : 0.6) : (giroOn ? (fase ? 2.6 : 0.08) : (on ? 1.0 : 0.3)); });
    P.trabalho.forEach((x) => { x.material.emissiveIntensity = R.modo === 'coletando' ? 2.4 : 0.05; });
  }
  function efeitosDano(eng, g, o, dt, meta) {
    const est = estadoDe(o); if (est.nivel < 2) return; const F = fx(eng); if (!F) return; const T = eng.THREE;
    const mp = new T.Vector3(meta.L / 2 - 0.5, 1.9, 0).applyMatrix4(g.matrixWorld);
    if (est.nivel >= 4 || (o.veiculo && o.veiculo.fogoDesde)) { F.fogo.emitir(Math.ceil(dt * 90), mp, { x: 0, y: 1.2, z: 0 }, 0.6, { jit: 1.2 }); F.fumaca.emitir(Math.ceil(dt * 25), mp, { x: 0, y: 1.6, z: 0 }, 0.3, { cor: new T.Color(0x1a1a1a) }); }
    else F.fumaca.emitir(Math.ceil(dt * (est.nivel >= 3 ? 18 : 8)), mp, { x: 0, y: 1.1, z: 0 }, 0.25, { jit: 0.4, cor: new T.Color(est.nivel >= 3 ? 0x222222 : 0xdddddd) });
  }
  function colisao(m, o, R, meta, v) {
    const a = o.angulo || 0, hx = Math.cos(a), hz = Math.sin(a), fx0 = o.x + hx * (meta.L / 2 + 0.3), fz0 = o.y + hz * (meta.L / 2 + 0.3);
    let perto = null, bd = 1e9;
    (m.objects || []).forEach((q) => { if (q === o || !(VEICULOS.test(q.tipo) || SOLIDOS.test(q.tipo))) return; const r = Math.min(3, Math.max(+q.largura || 1, +q.profundidade || 1) / 2), d = Math.hypot(q.x - fx0, q.y - fz0) - r; const fr = (q.x - o.x) * hx + (q.y - o.y) * hz; if (fr < 0) return; if (d < bd) { bd = d; perto = q; } });
    return perto ? { q: perto, d: bd } : null;
  }
  function moverLivre(view, eng, m, o, g, R, P, meta, st, alvo, dt) {
    const a = o.angulo || 0, hx = Math.cos(a), hz = Math.sin(a), est = estadoDe(o);
    let vmax = alvo ? st.vel * (est.nivel >= 2 ? 0.55 : 1) : 0, delta = 0;
    if (alvo) {
      const dx = alvo[0] - o.x, dz = alvo[1] - o.y, d = Math.hypot(dx, dz), lat = -dx * hz + dz * hx, fr = dx * hx + dz * hz, alfa = Math.atan2(lat, fr), ld = Math.max(4, d);
      delta = cl(Math.atan(2 * meta.entreEixos * Math.sin(alfa) / ld), -0.6, 0.6);   /* perseguição pura */
      vmax = Math.min(vmax, Math.sqrt(2 * 1.6 * Math.max(0, d - 0.8)) + 0.6) * (1 - 0.55 * Math.abs(R.delta || 0) / 0.6);
      if (Math.abs(alfa) > 2.2 && d < 6) vmax = Math.min(vmax, 1.2);
    }
    /* obstáculo/colisão */
    const ob = colisao(m, o, R, meta, R.v);
    if (ob && ob.d < 0.2 && R.v > 1.2) { const dano = R.v * 2.4; gravarVeiculo(o, { dano: Math.min(100, Math.round(est.dano + dano)) }); if (ob.q.tipo === 'carro' && window.ObjDetVeiculos && ObjDetVeiculos.danificar) ObjDetVeiculos.danificar(ob.q, R.v * 2, 'batida'); toast('💥 O caminhão de lixo bateu (' + Math.round(R.v * 3.6) + ' km/h) — dano ' + Math.round(Math.min(100, est.dano + dano)) + '%'); R.v = 0; R.bloq = 3; }
    if (ob && ob.d < 6) { vmax = Math.min(vmax, Math.sqrt(2 * 3 * Math.max(0, ob.d - 0.6))); if (ob.d < 0.8) { R.tBloq = (R.tBloq || 0) + dt; if (R.tBloq > 8 && alvo) { R.tBloq = 0; R.i++; toast('🚛 Caminho bloqueado — o robô motorista pulou para o próximo ponto.'); } } } else R.tBloq = 0;
    if (R.bloq > 0) { R.bloq -= dt; vmax = 0; }
    if (R.prox) vmax = Math.min(vmax, Math.sqrt(2 * 1.8 * Math.max(0, R.prox.falta)) + 0.25);   /* parada da coleta */
    if (R.pedParado) vmax = 0;
    const vAnt = R.v; R.v = R.v < vmax ? Math.min(vmax, R.v + 1.6 * dt) : Math.max(vmax, R.v - 4 * dt);
    R.delta = (R.delta || 0) + cl(delta - (R.delta || 0), -0.7 * dt, 0.7 * dt);
    const w = R.v * Math.tan(R.delta) / meta.entreEixos; o.angulo = a + w * dt; o.x += Math.cos(o.angulo) * R.v * dt; o.y += Math.sin(o.angulo) * R.v * dt;
    R.acel = (R.v - vAnt) / Math.max(dt, 1e-3); R.lat = R.v * w; R.freando = R.acel < -0.4 || (R.v < 0.05 && vmax === 0); R.seta = Math.abs(R.delta) > 0.15 ? Math.sign(R.delta) : 0;
  }
  (function gancho() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(gancho, 400); return; } if (E._lixo280) return; E._lixo280 = true; let tSalvar = 0, tEnche = 0;
    E.porQuadro.push((dt, view, eng) => { try {
      eng = eng || (view && view._engine); const m = view && view._map; if (!eng || !eng._group || !m) return; if (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(m, /^(caminhao|conteiner)-lixo$/)) return; dt = Math.min(0.1, dt || 0.016); const agora = performance.now();
      if (agora - tEnche > 30000) { tEnche = agora; (m.objects || []).forEach((o) => { if (o.tipo === 'conteiner-lixo') o.lixo = Math.min(100, (+o.lixo || 0) + 1); }); }
      const F = eng._fxLixo281; if (F) Object.values(F).forEach((p) => p.update(dt));
      (m.objects || []).forEach((o) => {
        if (o.tipo !== 'caminhao-lixo') return;
        const g = grupoDe(eng, o); if (!g) return; const P = pecas(g), meta = (g.userData.cl281 && g.userData.cl281.meta) || { L: 9.6, W: 2.5, entreEixos: 4.8, bitola: 2.1, xTras: -5.8 };
        const st = cfg(o), h = hora(), turno = st.inicio <= st.fim ? h >= st.inicio && h < st.fim : h >= st.inicio || h < st.fim, est = estadoDe(o);
        let R = RT.get(o.id); if (!R) { R = { i: 0, modo: 'rodando', t: 0, feitas: new Set(), v: 0, delta: 0, g }; RT.set(o.id, R); }
        R.operando = st.ativo && st.robo !== false && st.motor !== false && est.nivel < 3 && !(window.View3D && View3D._carroControlado === o);
        const Gr = window.ODTransito && ODTransito.grafo ? ODTransito.grafo() : null, temRua = !!(Gr && Gr.segs && Gr.segs.length && st.ruas !== false);
        if (!temRua && R.rua) { R.rua = false; if (window.ODRota) ODRota.soltar(o); }
        if (temRua && !R.rua && !(R.semRuaAte > agora)) { const r = ODTransito.segDe(Gr, o.x, o.y); if (r) R.rua = true; }
        /* pedestre (ou você) na frente → para; 10 % das vezes buzina */
        const ped = R.operando && R.modo === 'rodando' ? pedNaFrente(view, o, meta) : null, antes = !!R.pedParado; R.pedParado = !!ped;
        if (ped && !antes) { if (Math.random() < 0.1) { const cam = view && view._camera; buzina(cam ? Math.hypot(cam.x - o.x, cam.z - o.y) : 0); } }
        /* emp/garagem e próximo alvo */
        const emp = empresaDe(o), gar = emp ? [emp.x + 8, emp.y] : null; let alvo = null;
        if (st.carga >= 100 && !R.voltar) { R.voltar = true; toast('🚛 Caminhão cheio — voltando à empresa para descarregar.'); if (window.ODRota) ODRota.soltar(o); }
        if (!turno || R.voltar) alvo = gar; else if (st.pontos.length) alvo = st.pontos[R.i % st.pontos.length];
        R.ponto = !alvo && !turno;   /* fora do horário e sem garagem: fica parado onde está */
        /* coleta / descarga em andamento */
        if (R.modo === 'coletando' && R.col) quadroColeta(eng, o, g, R, P, dt, st);
        else if (R.modo === 'descarregando') { if (descarga(eng, o, R, P, dt, st)) { st.carga = 0; R.voltar = false; R.modo = 'rodando'; R.t = 0; o.coleta = st; toast('🏢 Caminhão descarregado na empresa.'); try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } } }   /* [282ª] comporta abre → caçamba bascula → volta → comporta fecha */
        else if (R.operando && turno && !R.voltar) { R.prox = coletavelNaTraseira(m, o, R, meta); if (R.prox && R.prox.falta < 0.7 && R.v < 1.2) { R.v = 0; iniciarColeta(eng, o, R, R.prox.q); R.prox = null; } } else R.prox = null;
        const antesXY = [o.x, o.y, o.angulo || 0];
        if (R.operando && R.modo === 'rodando') {
          if (R.rua && window.ODRota) {
            /* pelas RUAS: o trânsito (od-transito.js) move o caminhão; aqui só escolhemos o destino */
            const RD = o._rotaDest;
            if (alvo && (!RD || RD.fase === 'chegou' || Math.hypot(RD.alvoXZ.x - alvo[0], RD.alvoXZ.z - alvo[1]) > 0.5)) {
              if (RD && RD.fase === 'chegou') ODRota.soltar(o);
              const ok = ODRota.ir(o, alvo[0], alvo[1], () => { if (R.voltar) { R.modo = 'descarregando'; R.t = 0; } else if (turno) { R.i++; if (R.i % Math.max(1, st.pontos.length) === 0) R.feitas.clear(); } });
              if (!ok) { R.rua = false; R.semRuaAte = agora + 15000; }
            }
            if (!alvo && RD) ODRota.soltar(o);
            const ia = ODTransito.ia && ODTransito.ia.get(o.id); R.v = ia ? ia.v : (o._velocidade || 0);
          } else if (alvo) {
            const d = Math.hypot(alvo[0] - o.x, alvo[1] - o.y);
            if (d < 1.5) { if (R.voltar || !turno) { if (R.voltar) { R.modo = 'descarregando'; R.t = 0; } R.v = 0; } else { R.i++; if (R.i % Math.max(1, st.pontos.length) === 0) R.feitas.clear(); } }
            else moverLivre(view, eng, m, o, g, R, P, meta, st, alvo, dt);
          } else { R.v = Math.max(0, R.v - 4 * dt); }
        } else if (!R.rua) R.v = Math.max(0, R.v - 5 * dt);
        /* rua: dinâmica e esterço calculados do movimento que o trânsito fez */
        if (R.rua) { const da = (((o.angulo || 0) - (R.aAnt == null ? (o.angulo || 0) : R.aAnt) + Math.PI * 3) % TAU) - Math.PI, w = da / Math.max(dt, 1e-3), v = Math.max(0.3, Math.abs(o._velocidade || R.v)); R.delta = (R.delta || 0) + (cl(Math.atan(w * meta.entreEixos / v), -0.6, 0.6) - (R.delta || 0)) * Math.min(1, dt * 6); R.acel = o._acel || 0; R.lat = o._lateral || 0; R.freando = !!o._freando || R.v < 0.05; R.seta = o._seta || 0; R.v = o._velocidade || 0; }
        R.aAnt = o.angulo || 0;
        /* [283ª] VOCÊ dirigindo (tomou a direção): a física do carro move o caminhão; aqui só as rodas, o esterço, o freio e as setas */
        const ctrl = !!(window.View3D && View3D._carroControlado === o);
        if (ctrl) { R.v = num(o._vx, num(o._velocidade, 0)); R.delta = num(o._direcao, 0); R.freando = !!o._freando || (R.v > 0.3 && !!(View3D._keys && View3D._keys.KeyS)); R.acel = num(o._acel, 0); const CS = window.CarroSistema && CarroSistema.S; R.seta = CS ? CS.seta || 0 : 0; R.alerta = !!(CS && CS.alerta); R.modo = R.modo === 'coletando' ? 'rodando' : R.modo; }
        if (P.robo) P.robo.visible = !ctrl;   /* o robô sai do banco enquanto você dirige */
        /* POSIÇÃO do grupo inteiro (nada fica para trás) + seleção */
        if (o.x !== R.ux || o.y !== R.uz || (o.angulo || 0) !== R.ua) {
          g.position.x = o.x; g.position.z = o.y; g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0); R.ux = o.x; R.uz = o.y; R.ua = o.angulo || 0;
          if (!R.pick || R.pick.ref !== o) R.pick = (eng.pickables || []).find((k) => k.ref === o) || null;
          if (R.pick) { R.pick.pos.x = o.x; R.pick.pos.z = o.y; if (R.pick.center && R.pick.center !== R.pick.pos) { R.pick.center.x = o.x; R.pick.center.z = o.y; } if (R.pick.obb) R.pick.obb.rotY = -(o.angulo || 0); }
          o._velocidade = R.v; o.coleta = st;
        }
        void antesXY;
        /* rodas giram, esterçam (Ackermann) e a carroceria balança */
        /* [284ª] "Ao andar, as rodas de trás ficam patinando": cada roda girava por R.v (a velocidade COMANDADA pelo robô/trânsito), mesmo
           quando o caminhão não andava aquilo (freado por colisão, pela rota, parado no ponto…) e igual para todas as rodas. Agora a rotação
           vem do DESLOCAMENTO REAL de cada roda (rolamento sem escorregar, Δθ = d / R): d = componente, na direção em que a roda aponta, do
           deslocamento do seu ponto de contato — Δo·h + Δψ·(x·sen δ − z·cos δ) (corpo rígido; h = direção da roda, δ = esterço, só nas
           dianteiras). Assim as de dentro e de fora da curva giram diferente e nada gira com o caminhão parado. */
        girarRodas(P, R, o);
        ackermann(P, meta, R.delta || 0);
        quadroSuspensao(R, P, o, dt, R.v, R.acel || 0, R.lat || 0);
        luzes(eng, g, P, o, st, R, turno, agora);
        mecanismo(eng, o, R, P, dt, st); limpadores(P, R, st, dt); cambio(R, st, dt);   /* [282ª] comporta/caçamba/aba/compactador + câmbio e rotação do motor */
        efeitosDano(eng, g, o, dt, meta);
      });
      if (agora - tSalvar > 20000) { tSalvar = agora; salvarSim(m); try { if (window.MapView) { MapView._redrawDirty = true; if (MapView.render) MapView.render(); } } catch (e) { /* ignora */ } }
    } catch (er) { if (!window._lixoErr281) { window._lixoErr281 = true; console.warn('[281ª] caminhão de lixo', er); } } }); })();

  // ═════════════════════════════════════ INTERAÇÕES (faróis, saco de lixo) ═════════════════════════════════════
  // ═════════════════════ [283ª] DIRIGIR E VIAJAR COMO PASSAGEIRO ═════════════════════
  /* Pedidos: "Deve ser possível entrar pelo banco do passageiro e viajar junto no caminhão, enquanto ele executa as suas operações" e
     "A qualquer momento, deve ser possível tomar a direção do veículo". Passageiro: E com a porta do passageiro (direita) aberta → a câmera
     vai para o banco do passageiro e acompanha o caminhão (o robô continua a rota, coletas e descarga); E desce (pelo lado direito); F toma
     a direção. Motorista: E com a porta do motorista aberta (ou F como passageiro) → você dirige com a física dos carros (W/S, A/D, E sai,
     C câmera, Z/X setas, G alerta); o robô sai do banco e retoma a rota quando você desce. Ficha do veículo (massa, potência, entre-eixos)
     para a física: caminhão 6×2 de 16 t, 280 cv, entre-eixos 6,1 m. */
  const SEAT_PASS = { x: 3.55, y: 2.28, z: 0.5 }, SEAT_MOT = { x: 3.5, y: 2.28, z: -0.55 };
  (function ganchoDirigir() {
    const D = window.ODDirigir; if (!D || !D.espec) { setTimeout(ganchoDirigir, 600); return; } if (D._lixo283) return; D._lixo283 = true;
    const e0 = D.espec, p0 = D.posMotorista;
    D.espec = function (o) { if (o && o.tipo === 'caminhao-lixo') { const L = +o.largura || 9.6; return { L, W: +o.profundidade || 2.5, H: +o.altura || 3.6, wb: L * 0.635, massa: 16000, cv: 280, t100: 48, vmax: 90, pneu: '275/80 R22.5', estilo: 'onibus', nome: 'Caminhão compactador de lixo', motor: { cil: 6, turbo: true, comb: 'Diesel', desc: '6 cilindros turbodiesel, câmbio de 6 marchas' } }; } return e0.apply(this, arguments); };
    D.posMotorista = function (o) { if (o && o.tipo === 'caminhao-lixo') { const L = +o.largura || 9.6; return { x: SEAT_MOT.x * L / 9.6, y: SEAT_MOT.y, z: SEAT_MOT.z }; } return p0 ? p0.apply(this, arguments) : null; };
  })();
  function tomarDirecao(view, o) {
    if (!view || !o || view._carroControlado) return;
    if (view._passageiro && view._passageiro.o === o) view._passageiro = null;
    const R = RT.get(o.id); o._velocidade = R ? R.v || 0 : 0; o._vx = o._velocidade; if (window.ODRota && ODRota.soltar) ODRota.soltar(o);
    if (window.CarroSistema && CarroSistema.embarcar) CarroSistema.embarcar(view, o); else view._entrarNoCarro(o);
    toast('🚛 Você está dirigindo o caminhão — W/S acelera/freia, A/D vira, E sai (parado). O robô volta à rota quando você descer.');
  }
  function entrarPassageiro(view, o) {
    const PZ = window.ODPassageiro; if (!view || !PZ || !PZ.embarcar || view._carroControlado) return;
    PZ.embarcar(view, o, 'caminhao-lixo', Object.assign({}, SEAT_PASS));
    toast('🪑 No banco do passageiro — o caminhão segue com a coleta. E desce · F toma a direção · C câmera de fora.');
  }
  window.addEventListener('keydown', (e) => {
    const view = window.View3D; if (!view || !view._engine || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    const tag = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const P = view._passageiro; if (!P || !P.o || P.o.tipo !== 'caminhao-lixo') return;
    if (e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); const o = P.o, R = RT.get(o.id); if (R && Math.abs(R.v || 0) > 1.5) { toast('Espere o caminhão parar para descer.'); return; } window.ODPassageiro.desembarcar(view, 2.6, (+o.profundidade || 2.5) / 2 + 0.9); toast('Você desceu do caminhão.'); }
    else if (e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); tomarDirecao(view, P.o); }
  }, true);

  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 500); return; } if (I._lixo281) return; I._lixo281 = true;
    /* E na cabine: faróis */
    /* [282ª] E na comporta (traseira) abre/fecha; E na caçamba bascula (intertravado); E na cabine liga/desliga o motor; E na frente, faróis */
    I.registrar({ id: 'comporta-lixo-282', prioridade: 25, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'caminhao-lixo' || mi.movel) return null; const R = RT.get(o.id);
      if (mi.parte === 'comporta') return { rotulo: R && R.alvoC ? 'fechar a comporta traseira' : 'abrir a comporta traseira', executar: () => alternarComporta(o) };
      if (mi.parte === 'cacamba') return { rotulo: R && R.alvoB ? 'abaixar a caçamba' : 'bascular a caçamba', executar: () => alternarBascula(o) };
      return null; } });
    I.registrar({ id: 'motor-lixo-282', prioridade: 23, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'caminhao-lixo' || mi.movel || mi.parte || !mi.ponto) return null; const a = o.angulo || 0, fr = (mi.ponto.x - o.x) * Math.cos(a) + (mi.ponto.z - o.y) * Math.sin(a), L = extensao(o).f - 0.3; if (fr < 1.5 || fr > L - 0.35) return null; const st = cfg(o), on = st.motor !== false;
      return { rotulo: on ? 'desligar o motor' : 'ligar o motor', executar: () => { st.motor = !on; o.coleta = st; toast(on ? '🔑 Motor desligado.' : '🔑 Motor ligado (marcha lenta 800 rpm).'); } }; } });
    I.registrar({ id: 'farois-lixo-281', prioridade: 24, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'caminhao-lixo' || mi.parte === 'basculador' || mi.movel || mi.parte === 'comporta' || mi.parte === 'cacamba' || !mi.ponto) return null; const st = cfg(o), a = o.angulo || 0, fr = (mi.ponto.x - o.x) * Math.cos(a) + (mi.ponto.z - o.y) * Math.sin(a); if (fr < (extensao(o).f - 0.3) - 0.35) return null; const on = st.farois === 'ligado'; return { rotulo: on ? 'desligar os faróis' : 'ligar os faróis', executar: () => { st.farois = on ? 'desligado' : 'ligado'; o.coleta = st; toast(on ? '💡 Faróis desligados.' : '💡 Faróis ligados.'); } }; } });
    /* [283ª] E pela porta aberta: passageiro (direita) ou motorista (esquerda); E no para-brisa: limpadores */
    const local = (o, p) => { const a = o.angulo || 0, c = Math.cos(a), sn = Math.sin(a), dx = p.x - o.x, dz = p.z - o.y; return { x: c * dx + sn * dz, z: -sn * dx + c * dz }; };
    I.registrar({ id: 'cabine-lixo-283', prioridade: 27, alvo(mi, view) { const o = mi.obj; if (!o || o.tipo !== 'caminhao-lixo' || !mi.ponto || mi.movel || (view && (view._carroControlado || view._passageiro))) return null;
      const L = +o.largura || 9.6, q = local(o, mi.ponto); if (q.x < L / 2 - 2.4) return null; const ab = o.abertos || {};
      if (q.z > 0 && ab.portaDir) return { rotulo: 'entrar no banco do passageiro', executar: () => entrarPassageiro(view || window.View3D, o) };
      if (q.z < 0 && ab.portaEsq) return { rotulo: 'dirigir o caminhão', executar: () => tomarDirecao(view || window.View3D, o) };
      return null; } });
    I.registrar({ id: 'limpador-lixo-283', prioridade: 26, alvo(mi) { const o = mi.obj; if (!o || o.tipo !== 'caminhao-lixo' || mi.movel || mi.parte || !mi.ponto) return null; const L = +o.largura || 9.6, q = local(o, mi.ponto), by = (o.piso || 0) * ((mapa() && mapa().alturaPiso) || 2.8) + (o.elevacao || 0);
      if (q.x < L / 2 - 0.45 || mi.ponto.y - by < 1.98) return null; const st = cfg(o), ordem = ['desligado', 'intermitente', 'normal', 'rapido'], i = ordem.indexOf(st.limpador || 'desligado'), prox = ordem[(i + 1) % ordem.length];
      return { rotulo: 'limpador: ' + ({ desligado: 'ligar (intermitente)', intermitente: 'normal', normal: 'rápido', rapido: 'desligar' })[st.limpador || 'desligado'], executar: () => { st.limpador = prox; o.coleta = st; toast('🧽 Limpador: ' + ({ desligado: 'desligado', intermitente: 'intermitente', normal: 'normal', rapido: 'rápido' })[prox]); } }; } });
    /* E numa lixeira/contêiner com lixo (fora da tampa): tira um saco de lixo → mão */
    I.registrar({ id: 'tirar-saco-281', prioridade: 22, alvo(mi, view) { const o = mi.obj; if (!o || !COLETAVEL(o) || (+o.lixo || 0) < 3 || mi.parte === 'tampa' || !window.MaoItens || MaoItens.segurando()) return null; return { rotulo: 'tirar o saco de lixo', executar: () => tirarSaco(view, o) }; } });
  })();
  function tirarSaco(view, o) {
    const cap = capDe(o), vol = cap >= 500 ? 100 : Math.min(100, cap), f0 = +o.lixo || 0, tira = Math.min(f0, vol / cap * 100), fillSaco = Math.round(tira * cap / vol);
    const modelo = vol >= 100 ? 's100' : vol >= 50 ? 's50' : vol >= 30 ? 's30' : 's15';
    o.lixo = Math.round(f0 - tira); try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); if (window.DB && view && view._map) DB.saveMap(view._map); } catch (e) { /* ignora */ }
    MaoItens.segurar(view, 'saco-lixo', { modelo, lixo: Math.max(5, Math.min(100, fillSaco)), corSaco: 'preto' }, { desfazer: () => { o.lixo = Math.min(100, (+o.lixo || 0) + tira); try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } } });
    toast('🛍️ Saco de lixo na mão — E na boca de um contêiner joga lá dentro; E num lugar livre solta no chão (Esc devolve).');
  }
  /* com o saco na mão: a boca das lixeiras/contêineres por perto é um encaixe ("jogar o saco") */
  (function ganchoMao() { const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(ganchoMao, 600); return; } if (M._lixo281) return; M._lixo281 = true;
    M.registrarAlvos((view, tipo) => {
      if (tipo !== 'saco-lixo') return []; const eng = view && view._engine, m = view && view._map, cam = view && view._camera; if (!eng || !m || !cam) return []; const T = eng.THREE, out = [];
      (m.objects || []).forEach((q) => { if (!COLETAVEL(q) || Math.hypot(q.x - cam.x, q.y - cam.z) > 6) return; const h = q.tipo === 'conteiner-lixo' ? (CONTS[q.modelo] || CONTS.l1000).H : (+q.altura || 0.5), w = new T.Vector3(q.x, (q.elevacao || 0) + h + 0.15, q.y);
        out.push({ w, q: new T.Quaternion(), livre: true, dy: 0.05, rotulo: 'boca', acao: 'Jogar o saco no ' + (q.tipo === 'conteiner-lixo' ? 'contêiner' : 'lixo') + ' (' + Math.round(+q.lixo || 0) + '% cheio)', encaixar: (d) => {
          const cap = capDe(q), sv = (SACOS[d.modelo] || SACOS.s100).L * (d.lixo == null ? 100 : +d.lixo) / 100, novo = (+q.lixo || 0) + sv / cap * 100;
          if (novo > 102) { toast('🗑️ Está cheio — o saco ficou no chão ao lado.'); MaoItens.criarObjeto(view, { tipo: 'saco-lixo', x: q.x + 0.6, y: q.y + 0.4, modelo: d.modelo, lixo: d.lixo, corSaco: d.corSaco, largura: 0.4, profundidade: 0.4, altura: 0.5 }); return; }
          q.lixo = Math.min(100, Math.round(novo)); try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(q.id); if (window.DB) DB.saveMap(m); } catch (e) { /* ignora */ } toast('🗑️ Saco jogado — ' + Math.round(q.lixo) + '% cheio.'); } });
      });
      return out;
    });
  })();

  window.CaminhaoLixo = { entrarPassageiro, tomarDirecao, alternarComporta, alternarBascula, textoCambio, cfg, empresaDe, rotaPelasLixeiras, editar, RT, limite, extensao, naRua, buzina, ackermann, CONTS, SACOS, capDe, tirarSaco, estadoDe };
})();
