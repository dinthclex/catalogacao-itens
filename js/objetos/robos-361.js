/* js/objetos/robos-361.js — [361ª, lote H] ROBÔS: APP MAIS ROBUSTO (INSTRUÇÕES EDITÁVEIS, REORDENAR, EXPORTAR/IMPORTAR), GRAFO DE PONTOS 2D COM
 * TROCA DE ANDAR (ESCADA, ESCADA DE MARINHEIRO, ELEVADOR, SALTO), ROBÔ LIMPADOR E ROBÔ COPEIRO (HUMANOIDE E OUTRO FORMATO) COM AS TAREFAS
 * ANIMADAS; VARAL E CESTO DE ROUPA (window.Robos361).
 *
 * Pedido (verbatim): "Para todos os robôs do cenário, deve ser possível ter um app acessível pelo sistema simulado de pcs, celular para ver o que
 * estão fazendo e colocar/editar novas instruções. Já deve ter uma sistemática implementada para isso, torne-a mais robusta." — "O deslocar do
 * robô deve ser simples, um grafo de pontos para se deslocar no ambiente em recortes 2D. A transição de um andar para o outro deve ocorrer por
 * uma escada, elevador (ou salto, em caso de não haver nem escada nem elevador). Ações devem poder ser definidas. Deste modo, no app que controla
 * e observa os robôs, fica simples definir novas rotas e ações. Os robôs humanoides devem poder subir e descer escadas com degraus e aquelas
 * escadas de metal verticais." — "O robô limpador deve poder fazer todas as animações de limpar o vaso sanitário, chão, vidros e demais funções.
 * Deve ter o humanoide e outro formato." — "O robô copeiro deve estender as roupas no varal e executar todas as funções de recolher as roupas,
 * colocar no cesto, retirar do cesto, colocar na máquina de lavar, retirar da máquina de lavar, estender as roupas, recolher as roupas e guardar
 * no roupeiro. Deve ter o humanóide e outro formato." — "O robô copeiro deve preparar o café, servir, lavar a louça, guardar nos armários, recolher."
 *
 * O QUE FAZ (sobre o app "🤖 Robôs" de js/objetos/od-robos-programas.js — PC, celular e janela do E):
 *  • Tarefas novas: 🚽 Limpar banheiros (vasos sanitários), 🧽 Passar pano no chão, 🪟 Limpar vidros (janelas), 👕 Lavanderia (ciclo completo
 *    da roupa), ☕ Café (preparar, servir, recolher, lavar a louça, guardar), 🧩 Sequência de instruções (você monta: ir até um objeto ou
 *    ponto, animação, esperar, abrir/fechar/ligar/desligar um objeto) e 📍 Ir pelo grafo.
 *  • Programa: ↑/↓ reordenam, 📤/📥 exportam/importam em JSON; a fila das próximas ações aparece ao vivo.
 *  • GRAFO DE PONTOS (seção "🕸 Grafo" do app): nós por andar (recortes 2D) e ligações do tipo andar, escada, escada de marinheiro,
 *    elevador ou salto. "⚙ Gerar automático" cria nós nos cômodos e nas portas, liga as escadas (pé no andar de baixo, topo no de cima),
 *    elevadores (um nó por andar) e, quando um andar fica sem ligação, um salto. Editar: clique para criar nó, clicar em dois nós liga
 *    (com o tipo escolhido), Shift+clique apaga. "Usar o grafo nas rotas": o robô vai pelo caminho mais curto (Dijkstra) e troca de andar
 *    com a animação certa — humanoides sobem degraus, sobem a escada vertical de mão em mão, pegam o elevador ou saltam.
 *  • Robô limpador (humanoide; base com braço articulado) e robô copeiro (humanoide; base com dois braços): esqueleto de peças (tronco,
 *    cabeça, ombros, cotovelos, quadris, joelhos) animado por tarefa, com ferramenta na mão (escova, esfregão, pano, cesto, roupa, xícara,
 *    bandeja, prato).
 *  • Varal (de chão, de parede, de teto) e Cesto de roupa: o número de peças (e se estão molhadas) muda quando o copeiro trabalha.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RP = () => window.RobosProgramas, OD = () => window.ObjDet;
  const mapa = () => { const V = window.View3D; return (V && V._engine && V._map) || (window.MapView && MapView._map) || null; };
  const eng = () => { const V = window.View3D; return V && V._engine && V._engine._ready ? V._engine : null; };
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o && o.piso) || 0);
  const ROBOS = new Set(['robo-limpador361', 'robo-copeiro361']);
  const RX = { vaso: /^vaso[_-](?!planta|flor|decor)|sanitari|bacia/, varal: /varal/, cesto: /cesto-roupa|cesto/, maquina: /lavadora|maquina-?(de-)?lavar|lava-?seca|lavanderia/, roupeiro: /roupeiro|guarda-?roupa|closet|armario/, cafeteira: /cafeteira/, pia: /^pia|cuba|bancada-pia/, mesa: /^mesa/, armario: /armario|gabinete-cozinha/ };
  const reObj = (re) => (q) => re.test(q.tipo || '') || re.test(String(q.nome || '').toLowerCase());
  function regObj(id, patch, rebuild) {   /* grava no objeto (todas as cópias) e remonta no 3D */
    const m = mapa(); const o = m && (m.objects || []).find((q) => q.id === id); if (!o) return; Object.assign(o, patch);
    try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(id, (x) => Object.assign(x, patch)); } catch (e) { /* ignora */ }
    if (rebuild !== false) { const E = eng(); try { if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
  }

  /* ══════════════ MODELOS ══════════════ (robôs viram de frente para +z, como os outros robôs do app) */
  function humanoide(P, c, s) {
    const { K, H } = c, k = H / 1.7, corpo = K.plastico(s.cor, 0.35), junta = K.metal(0x3a3f46, 0.4), visor = K.plastico(0x0b1220, 0.1), led = K.led ? K.led(s.led) : K.plastico(s.led);
    const quadril = 0.9 * k; P.caixa(0.3 * k, 0.12 * k, 0.18 * k, 0, quadril, 0, junta, { r: 0.02 * k });
    [-1, 1].forEach((l) => { const q = P.sub(l * 0.09 * k, quadril - 0.04 * k, 0, {}, (Q) => { Q.cil(0.05 * k, 0.045 * k, 0.42 * k, 0, -0.21 * k, 0, corpo, { seg: 10 }); Q.esfera(0.055 * k, 0, -0.43 * k, 0, junta, { seg: 8, segV: 6 });
      const j = Q.sub(0, -0.43 * k, 0, {}, (J) => { J.cil(0.045 * k, 0.04 * k, 0.4 * k, 0, -0.2 * k, 0, corpo, { seg: 10 }); J.caixa(0.1 * k, 0.05 * k, 0.2 * k, 0, -0.42 * k, 0.04 * k, junta, { r: 0.01 * k }); }); j.userData.osso361 = l < 0 ? 'joelhoE' : 'joelhoD'; }); q.userData.osso361 = l < 0 ? 'quadrilE' : 'quadrilD'; });
    const tr = P.sub(0, quadril + 0.04 * k, 0, {}, (T) => {
      T.caixa(0.36 * k, 0.5 * k, 0.22 * k, 0, 0.27 * k, 0, corpo, { r: 0.05 * k, tinta: true }); T.caixa(0.2 * k, 0.12 * k, 0.01 * k, 0, 0.34 * k, 0.115 * k, led);
      const cab = T.sub(0, 0.56 * k, 0, {}, (C) => { C.cil(0.04 * k, 0.045 * k, 0.11 * k, 0, 0.005 * k, 0, junta); /* [378ª] o pescoço entra no tronco */ C.esfera(1, 0, 0.15 * k, 0, corpo, { seg: 16, segV: 12, sx: 0.11 * k, sy: 0.13 * k, sz: 0.12 * k }); C.esfera(1, 0, 0.16 * k, 0.06 * k, visor, { seg: 14, segV: 8, sx: 0.09 * k, sy: 0.05 * k, sz: 0.06 * k }); }); cab.userData.osso361 = 'cabeca';
      [-1, 1].forEach((l) => { const om = T.sub(l * 0.22 * k, 0.48 * k, 0, {}, (O) => { O.esfera(0.06 * k, 0, 0, 0, junta, { seg: 10, segV: 8 }); O.cil(0.042 * k, 0.038 * k, 0.3 * k, 0, -0.16 * k, 0, corpo, { seg: 10 });
        const co = O.sub(0, -0.32 * k, 0, {}, (A) => { A.esfera(0.045 * k, 0, 0, 0, junta, { seg: 8, segV: 6 }); A.cil(0.036 * k, 0.032 * k, 0.27 * k, 0, -0.14 * k, 0, corpo, { seg: 10 }); A.caixa(0.06 * k, 0.09 * k, 0.03 * k, 0, -0.32 * k, 0, junta, { r: 0.01 * k });
          if (l > 0) ferramentas(A, c, 0, -0.36 * k, 0, k); }); co.userData.osso361 = l < 0 ? 'cotoveloE' : 'cotoveloD'; }); om.userData.osso361 = l < 0 ? 'ombroE' : 'ombroD'; });
    }); tr.userData.osso361 = 'tronco';
  }
  function base(P, c, s) {   /* "outro formato": base com rodas + coluna + braço(s) articulado(s) */
    const { K, H } = c, k = H / 1.3, corpo = K.plastico(s.cor, 0.35), junta = K.metal(0x3a3f46, 0.4), R = 0.26 * k;
    P.cil(R, R, 0.2 * k, 0, 0.14 * k, 0, corpo, { seg: 32, tinta: true }); P.toro(R, 0.02 * k, 0, 0.06 * k, 0, K.plastico(0x1a1a1a), { rx: Math.PI / 2, seg: 32 }); [-1, 1].forEach((l) => P.cilDeitado(0.05 * k, 0.04 * k, 'x', l * R * 0.85, 0.05 * k, 0, K.plastico(0x1a1a1a)));
    const col = P.sub(0, 0.24 * k, 0, {}, (T) => { T.cil(0.07 * k, 0.08 * k, 0.6 * k, 0, 0.3 * k, 0, junta, { seg: 14 }); T.caixa(0.32 * k, 0.22 * k, 0.2 * k, 0, 0.7 * k, 0, corpo, { r: 0.04 * k });
      const cab = T.sub(0, 0.84 * k, 0, {}, (C) => { C.cil(0.035 * k, 0.045 * k, 0.05 * k, 0, -0.015 * k, 0, junta, { seg: 12 });   /* [378ª] pescoço */ C.caixa(0.22 * k, 0.15 * k, 0.03 * k, 0, 0.08 * k, 0.02 * k, K.tela ? K.tela() : K.plastico(0x0b1220)); C.caixa(0.24 * k, 0.17 * k, 0.04 * k, 0, 0.08 * k, 0, corpo); }); cab.userData.osso361 = 'cabeca';
      const lados = s.doisBracos ? [-1, 1] : [1];
      lados.forEach((l) => { const om = T.sub(l * 0.18 * k, 0.72 * k, 0, {}, (O) => { O.esfera(0.05 * k, 0, 0, 0, junta, { seg: 10, segV: 8 }); O.caixa(0.05 * k, 0.35 * k, 0.05 * k, 0, -0.17 * k, 0, corpo);
        const co = O.sub(0, -0.35 * k, 0, {}, (A) => { A.esfera(0.04 * k, 0, 0, 0, junta, { seg: 8, segV: 6 }); A.caixa(0.04 * k, 0.32 * k, 0.04 * k, 0, -0.16 * k, 0, corpo); [-1, 1].forEach((g) => A.caixa(0.012 * k, 0.06 * k, 0.03 * k, g * 0.02 * k, -0.35 * k, 0, junta));   /* garra */
          if (l > 0) ferramentas(A, c, 0, -0.36 * k, 0, k); }); co.userData.osso361 = l < 0 ? 'cotoveloE' : 'cotoveloD'; }); om.userData.osso361 = l < 0 ? 'ombroE' : 'ombroD'; });
    }); col.userData.osso361 = 'tronco';
  }
  function ferramentas(A, c, x, y, z, k) {   /* ferramentas na mão direita — só a da tarefa fica visível */
    const { K } = c, F = (nome, fn) => { const g = A.sub(x, y, z, {}, fn); g.userData.ferr361 = nome; g.visible = false; };
    F('escova', (Q) => { Q.cil(0.008 * k, 0.008 * k, 0.25 * k, 0, -0.1 * k, 0.05 * k, K.plastico(0x2563eb), { rx: 0.4 }); Q.esfera(0.035 * k, 0, -0.22 * k, 0.1 * k, K.plastico(0xf1f5f9), { seg: 8, segV: 6 }); });
    F('esfregao', (Q) => { Q.cil(0.01 * k, 0.01 * k, 1.0 * k, 0, -0.45 * k, 0.1 * k, K.metal(0xb9bec4, 0.3), { rx: 0.25 }); Q.caixa(0.3 * k, 0.03 * k, 0.1 * k, 0, -0.95 * k, 0.22 * k, K.plastico(0x60a5fa)); });
    F('pano', (Q) => Q.caixa(0.12 * k, 0.015 * k, 0.12 * k, 0, -0.03 * k, 0.04 * k, K.plastico(0xfbbf24)));
    F('rodo', (Q) => { Q.cil(0.008 * k, 0.008 * k, 0.2 * k, 0, -0.08 * k, 0.04 * k, K.plastico(0x111111), { rx: 0.5 }); Q.caixa(0.25 * k, 0.04 * k, 0.015 * k, 0, -0.17 * k, 0.1 * k, K.plastico(0x111111)); });
    F('cesto', (Q) => { Q.torno([[0, 0], [0.18 * k, 0], [0.21 * k, 0.22 * k], [0.205 * k, 0.22 * k], [0.175 * k, 0.004 * k], [0, 0.004 * k]], 0, -0.25 * k, 0.15 * k, K.plastico(0x93c5fd), { seg: 16 }); Q.esfera(1, 0, -0.06 * k, 0.15 * k, K.plastico(0xf472b6), { seg: 8, segV: 5, sx: 0.15 * k, sy: 0.05 * k, sz: 0.15 * k }); });
    F('roupa', (Q) => Q.caixa(0.35 * k, 0.4 * k, 0.01 * k, 0, -0.22 * k, 0.06 * k, K.plastico(0x38bdf8)));
    F('xicara', (Q) => { Q.cil(0.04 * k, 0.03 * k, 0.07 * k, 0, -0.06 * k, 0.05 * k, K.plastico(0xf8fafc), { seg: 12 }); Q.cil(0.07 * k, 0.07 * k, 0.006 * k, 0, -0.1 * k, 0.05 * k, K.plastico(0xf8fafc), { seg: 14 }); });
    F('bandeja', (Q) => { Q.cil(0.17 * k, 0.17 * k, 0.012 * k, 0, -0.05 * k, 0.12 * k, K.metal(0xd0d4d8, 0.25), { seg: 24 }); Q.cil(0.035 * k, 0.03 * k, 0.07 * k, 0, 0.0, 0.12 * k, K.plastico(0xf8fafc), { seg: 12 }); });
    F('prato', (Q) => Q.cil(0.11 * k, 0.09 * k, 0.015 * k, 0, -0.05 * k, 0.06 * k, K.plastico(0xf8fafc), { seg: 20 }));
  }
  /* varal e cesto (roupas = obj.roupas361; molhadas = obj.molhadas361) */
  const CORES = [0x38bdf8, 0xf472b6, 0xfbbf24, 0x34d399, 0xf8fafc, 0xa78bfa, 0xef4444, 0x1e3a8a];
  function varal(P, c, k) {
    const { K, W, D, H, obj } = c, n = cl(Math.round(num(obj && obj.roupas361, 6)), 0, 16), mol = !!(obj && obj.molhadas361), metal = K.metal(0xc9ced3, 0.3), fio = K.plastico(0xe5e7eb);
    let fios = [];
    /* [363ª E] "as hastes não devem ficar voando": os fios agora terminam em travessas presas às pernas (chão), aos braços que saem dos suportes
       da parede (parede) e às barras laterais penduradas no teto por hastes com canopla (teto) — nada fica solto no ar */
    if (k === 'chao') {
      const zA = D * 0.32, xT = W / 2 - 0.05;
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sz) => P.tubo([[sx * W / 2, 0, sz * D / 2], [sx * xT, H, sz * D * 0.15]], 0.008, metal));   /* pernas em "A" */
        P.cilDeitado(0.009, zA * 2 + 0.03, 'z', sx * xT, H, 0, metal);                                          /* travessa de cima (onde os fios prendem) */
        P.cilDeitado(0.006, D * 0.62, 'z', sx * (W / 2 - 0.025), H * 0.45, 0, metal);                            /* travessa de baixo (trava as pernas) */
        [-1, 1].forEach((sz) => P.cil(0.012, 0.012, 0.012, sx * W / 2, 0.006, sz * D / 2, K.borracha(0x222222), { seg: 10 }));   /* ponteiras */
      });
      for (let i = 0; i < 6; i++) { const z = -zA + i * (zA * 2) / 5; P.cilDeitado(0.002, xT * 2, 'x', 0, H + 0.006, z, fio); fios.push([H + 0.006, z]); }
    } else if (k === 'parede') {
      [-1, 1].forEach((sx) => {
        const x = sx * W / 2; P.caixa(0.06, 0.1, 0.012, x, H, -D / 2 + 0.006, metal);                         /* chapa na parede */
        P.caixa(0.025, 0.025, D - 0.02, x, H, 0.002, metal);                                                    /* braço (sai da parede) */
        P.tubo([[x, H - 0.3, -D / 2 + 0.012], [x, H - 0.012, D / 2 - 0.06]], 0.006, metal);                     /* mão-francesa */
        P.caixa(0.04, 0.06, 0.01, x, H - 0.3, -D / 2 + 0.005, metal);
      });
      for (let i = 0; i < 4; i++) { const z = -D / 2 + 0.06 + i * (D - 0.1) / 3; P.cilDeitado(0.002, W, 'x', 0, H + 0.0135, z, fio); fios.push([H + 0.0135, z]); }
    } else {
      const yB = H - 0.18;   /* barras laterais penduradas a 18 cm do teto */
      [-1, 1].forEach((sx) => {
        P.caixa(0.04, 0.04, D, sx * W / 2, yB, 0, metal);
        [-1, 1].forEach((sz) => { P.cil(0.005, 0.005, H - yB - 0.02, sx * W / 2, (yB + H) / 2, sz * (D / 2 - 0.05), metal, { seg: 8 }); P.cil(0.025, 0.025, 0.01, sx * W / 2, H - 0.005, sz * (D / 2 - 0.05), metal, { seg: 14 }); });   /* hastes e canoplas no teto */
      });
      for (let i = 0; i < 5; i++) { const z = -D / 2 + 0.05 + i * (D - 0.1) / 4; P.cilDeitado(0.008, W, 'x', 0, yB - 0.028, z, metal); fios.push([yB - 0.028, z]); }   /* varetas encostadas por baixo das barras */
    }
    const cols = Math.max(1, Math.floor((W - 0.2) / 0.38)); for (let i = 0; i < n; i++) { const [y, z] = fios[Math.floor(i / cols) % fios.length], x = -W / 2 + 0.1 + ((i % cols) + 0.5) * (W - 0.2) / cols, cor = CORES[i % CORES.length];
      P.caixa(0.32, 0.4, 0.008, x, y - 0.2, z, K.plastico(mol ? (cor & 0xcfcfcf) : cor, mol ? 0.3 : 0.8)); P.caixa(0.02, 0.04, 0.012, x - 0.12, y, z, K.madeira(0xd9b98a)); P.caixa(0.02, 0.04, 0.012, x + 0.12, y, z, K.madeira(0xd9b98a)); }
  }
  function cesto(P, c) { const { K, W, H, obj } = c, R = W / 2, n = cl(Math.round(num(obj && obj.roupas361, 0)), 0, 16);
    P.torno([[0, 0], [R * 0.85, 0], [R, H], [R - 0.008, H], [R * 0.85 - 0.008, 0.008], [0, 0.008]], 0, 0, 0, K.plastico(c.cor || 0x93c5fd, 0.6), { seg: 24 });
    for (let i = 0; i < Math.min(n, 10); i++) P.esfera(1, Math.cos(i * 2.4) * R * 0.4, 0.03 + i * H * 0.08, Math.sin(i * 2.4) * R * 0.4, K.plastico(CORES[i % CORES.length], 0.9), { seg: 8, segV: 5, sx: R * 0.45, sy: 0.04, sz: R * 0.4 }); }

  /* ══════════════ ANIMAÇÃO DOS OSSOS ══════════════ */
  const FERR = { 'esfregar-vaso': 'escova', 'passar-pano': 'esfregao', 'limpar-vidro': 'pano', 'secar-vidro': 'rodo', 'recolher-roupa': 'roupa', 'pendurar-roupa': 'roupa', 'carregar-cesto': 'cesto', 'colocar-maquina': 'roupa', 'tirar-maquina': 'roupa', 'guardar-roupeiro': 'roupa', 'preparar-cafe': 'xicara', servir: 'bandeja', recolher: 'xicara', 'lavar-louca': 'prato', 'guardar-armario': 'prato' };
  const ANIMS = { 'esfregar-vaso': 'Esfregar o vaso', 'dar-descarga': 'Dar a descarga', 'passar-pano': 'Passar pano', 'limpar-vidro': 'Limpar o vidro', 'secar-vidro': 'Puxar o rodo', 'recolher-roupa': 'Recolher a roupa', 'pendurar-roupa': 'Estender a roupa', 'carregar-cesto': 'Carregar o cesto', 'colocar-maquina': 'Pôr na máquina', 'tirar-maquina': 'Tirar da máquina', 'guardar-roupeiro': 'Guardar no roupeiro', 'preparar-cafe': 'Preparar o café', servir: 'Servir', recolher: 'Recolher a louça', 'lavar-louca': 'Lavar a louça', 'guardar-armario': 'Guardar no armário', 'subir-escada': 'Subir/descer escada', 'subir-marinheiro': 'Escada vertical (marinheiro)', elevador: 'Elevador', saltar: 'Saltar', acenar: 'Acenar' };
  function pose(B, anim, u, t, andando) {
    const z = (n, v) => { if (B[n]) B[n].rotation.x = v; }, zz = (n, v) => { if (B[n]) B[n].rotation.z = v; }, s = Math.sin, set0 = ['ombroE', 'ombroD', 'cotoveloE', 'cotoveloD', 'quadrilE', 'quadrilD', 'joelhoE', 'joelhoD', 'tronco', 'cabeca']; set0.forEach((n) => { if (B[n]) { B[n].rotation.x = 0; B[n].rotation.z = 0; } });
    if (andando || anim === 'passar-pano') { const f = t * 6; z('quadrilE', s(f) * 0.45); z('quadrilD', -s(f) * 0.45); z('joelhoE', Math.max(0, -s(f)) * 0.6); z('joelhoD', Math.max(0, s(f)) * 0.6); z('ombroE', -s(f) * 0.35); if (!anim) z('ombroD', s(f) * 0.35); }
    switch (anim) {
      case 'esfregar-vaso': z('tronco', 0.55); z('ombroD', -1.0 + s(t * 8) * 0.15); zz('ombroD', s(t * 8) * 0.25); z('cotoveloD', -0.6); z('quadrilE', -0.4); z('quadrilD', -0.4); z('joelhoE', 0.7); z('joelhoD', 0.7); break;
      case 'dar-descarga': z('tronco', 0.3); z('ombroD', -0.9); z('cotoveloD', -0.5 + (u > 0.5 ? 0.3 : 0)); break;
      case 'passar-pano': z('ombroD', -0.5); z('ombroE', -0.5); zz('ombroD', s(t * 3) * 0.4); zz('ombroE', s(t * 3) * 0.4); z('cotoveloD', -0.4); z('cotoveloE', -0.4); z('tronco', 0.2); break;
      case 'limpar-vidro': case 'secar-vidro': z('ombroD', -2.2 + s(t * (anim === 'secar-vidro' ? 2 : 5)) * 0.4); zz('ombroD', -0.2 + Math.cos(t * 5) * 0.3); z('cotoveloD', -0.5); z('cabeca', -0.2); break;
      case 'recolher-roupa': case 'pendurar-roupa': { const k = anim === 'pendurar-roupa' ? u : 1 - u; z('ombroD', -2.5 + s(t * 2) * 0.2); z('ombroE', -2.5 + s(t * 2 + 1) * 0.2); z('cotoveloD', -0.3 * k); z('cotoveloE', -0.3 * k); z('cabeca', -0.35); break; }
      case 'carregar-cesto': z('ombroD', -0.9); z('ombroE', -0.9); z('cotoveloD', -0.9); z('cotoveloE', -0.9); break;
      case 'colocar-maquina': case 'tirar-maquina': z('tronco', 0.7); z('ombroD', -1.2 + s(t * 3) * 0.2); z('ombroE', -1.2 + s(t * 3) * 0.2); z('quadrilE', -0.5); z('quadrilD', -0.5); z('joelhoE', 0.9); z('joelhoD', 0.9); break;
      case 'guardar-roupeiro': case 'guardar-armario': z('ombroD', -1.8 + s(t * 2) * 0.15); z('cotoveloD', -0.4); z('ombroE', -0.6); break;
      case 'preparar-cafe': z('ombroD', -1.2); z('cotoveloD', -0.6 + s(t * 2) * 0.2); z('cabeca', 0.3); z('tronco', 0.1); break;
      case 'servir': case 'recolher': z('ombroD', -1.3 + u * 0.3); z('cotoveloD', -0.3); z('tronco', 0.25); break;
      case 'lavar-louca': z('ombroD', -1.1 + s(t * 7) * 0.12); z('ombroE', -1.1 - s(t * 7) * 0.12); z('cotoveloD', -0.8); z('cotoveloE', -0.8); z('tronco', 0.2); z('cabeca', 0.35); break;
      case 'subir-escada': { const f = u * 18; z('quadrilE', -Math.max(0, s(f)) * 1.0); z('quadrilD', -Math.max(0, -s(f)) * 1.0); z('joelhoE', Math.max(0, s(f)) * 1.2); z('joelhoD', Math.max(0, -s(f)) * 1.2); z('ombroE', s(f) * 0.4); z('ombroD', -s(f) * 0.4); z('tronco', 0.12); break; }
      case 'subir-marinheiro': { const f = u * 22; z('ombroE', -2.6 + Math.max(0, s(f)) * 0.5); z('ombroD', -2.6 + Math.max(0, -s(f)) * 0.5); z('cotoveloE', -0.5); z('cotoveloD', -0.5); z('quadrilE', -Math.max(0, -s(f)) * 0.9); z('quadrilD', -Math.max(0, s(f)) * 0.9); z('joelhoE', Math.max(0, -s(f)) * 1.1); z('joelhoD', Math.max(0, s(f)) * 1.1); break; }
      case 'saltar': { const c = u < 0.25 ? u / 0.25 : u > 0.85 ? (1 - u) / 0.15 : 0; z('quadrilE', -c * 0.9); z('quadrilD', -c * 0.9); z('joelhoE', c * 1.4); z('joelhoD', c * 1.4); z('ombroE', u > 0.25 && u < 0.85 ? -2.6 : 0.4 * c); z('ombroD', u > 0.25 && u < 0.85 ? -2.6 : 0.4 * c); break; }
      case 'acenar': zz('ombroD', -2.6); z('cotoveloD', s(t * 8) * 0.5); break;
      default: break;
    }
  }
  /* quadro: ossos + altura (escada/salto) dos robôs deste módulo */
  const RT = { t: 0, ult: 0, ent: [], xic: new Map() };
  function quadro(dt, view, E) {
    if (!E || !E._group) return; RT.t += Math.min(dt || 0.016, 0.1); const P = RP(); if (!P) return; const m = mapa(); if (!m) return;
    /* [372ª] "verificar gargalos [...] para que o fps seja mais fluido": antes, a cada 0,5 s a cena INTEIRA era percorrida e cada nó com
       odObjId era procurado no mapa com .find() (IF-mapa: 72 mil nós × 7.220 objetos — 218 ms a cada 8 s no perfil). Agora: a lista só é
       refeita quando a estrutura da cena muda (IndiceCena372) ou o mapa muda, e a busca é por Map (id → objeto), só dos tipos de robô. */
    if (RT.t - RT.ult > 0.5 || !RT.ult) {
      RT.ult = RT.t; const IC = window.IndiceCena372, nObj = (m.objects || []).length;
      if (!IC || IC.mudouEm(E._group, 'robos361') || RT.mObj !== m || RT.nObj !== nObj) {
        RT.mObj = m; RT.nObj = nObj; RT.ent = []; const porId = new Map(); (m.objects || []).forEach((q) => { if (q && ROBOS.has(q.tipo)) porId.set(q.id, q); });
        if (porId.size) {
          const cada = (x) => { const id = x.userData && x.userData.odObjId; if (!id) return; const o = porId.get(id); if (!o) return; const B = {}, F = []; x.traverse((y) => { if (y.userData.osso361) B[y.userData.osso361] = y; if (y.userData.ferr361) F.push(y); }); RT.ent.push({ root: x, o, B, F }); };
          if (IC) IC.comMarca(E._group, 'odObjId').forEach(cada); else E._group.traverse(cada);
        }
      }
    }
    RT.ent.forEach((e) => { const r = P.S.rt.get(e.o.id), a = r && r.acoes && r.acoes[0], anim = (r && r.anim) || (a && a.anim) || null, u = r ? r.animU || 0 : 0;
      const pos = e.o.x + ',' + e.o.y, andando = !!(a && a.ir) && e._pos !== pos; e._pos = pos;
      pose(e.B, anim, u, RT.t, andando); const ferr = FERR[anim] || (a && a.ferr) || (r && r.ferr) || null; e.F.forEach((f) => { f.visible = f.userData.ferr361 === ferr; });
      let pv = e.root; while (pv.parent && pv.parent !== E._group) pv = pv.parent; if (pv.userData._pivoRobo) pv.position.y = (r && r.elevY) || 0; });
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._rb361) return; E._rb361 = true; E.porQuadro.push((dt, view, eng0) => { try { quadro(dt, view, eng0); } catch (er) { /* ignora */ } }); })(0);

  /* ══════════════ GRAFO DE PONTOS ══════════════ map.grafoRobos361 = { nos: [{ id, x, z, andar }], arestas: [[a, b, tipo]] } */
  const CUSTO = { andar: 0, escada: 4, marinheiro: 6, elevador: 8, salto: 12 };
  const grafo = (m) => (m.grafoRobos361 = m.grafoRobos361 || { nos: [], arestas: [] });
  let _gid = 0; const novoId = () => 'n' + Date.now().toString(36) + (_gid++);
  function gerarGrafo(m) {
    const G = { nos: [], arestas: [] }, add = (x, z, andar, rot) => { const n = { id: novoId(), x: +x.toFixed(2), z: +z.toFixed(2), andar, rot }; G.nos.push(n); return n; }, liga = (a, b, t) => G.arestas.push([a.id, b.id, t || 'andar']);
    let cs = []; try { cs = window.HVACSystem && HVACSystem.comodos ? HVACSystem.comodos(m) || [] : []; } catch (e) { cs = []; }
    const pip = (x, z, pts) => { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j], ax = a.x != null ? a.x : a[0], az = a.y != null ? a.y : a[1], bx = b.x != null ? b.x : b[0], bz = b.y != null ? b.y : b[1]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) d = !d; } return d; };
    const centros = cs.filter((c) => c.pontos && c.pontos.length > 2).map((c) => { const P = c.pontos.map((p) => [p.x != null ? p.x : p[0], p.y != null ? p.y : p[1]]), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; return { c, n: add(cx, cz, c.piso || 0, c.rotulo || c.nome || 'cômodo') }; });
    (m.portas || []).forEach((d) => { const w = (m.walls || []).find((x) => x.id === d.parentWallId); if (!w) return; const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, t = cl(num(d.posAoLongoDaParede, L / 2) / L, 0, 1), x = w.x1 + (w.x2 - w.x1) * t, z = w.y1 + (w.y2 - w.y1) * t, an = w.piso || d.piso || 0, n = add(x, z, an, 'porta');
      const nx = -(w.y2 - w.y1) / L * 0.6, nz = (w.x2 - w.x1) / L * 0.6; [[x + nx, z + nz], [x - nx, z - nz]].forEach(([px, pz]) => { const cc = centros.find((q) => (q.c.piso || 0) === an && pip(px, pz, q.c.pontos)); if (cc) liga(n, cc.n); }); });
    /* sem cômodos: grade de 3 m em volta dos robôs e dos objetos de destino */
    if (!centros.length) { const andares = new Set((m.objects || []).map(andarDe)); andares.forEach((an) => { const os = (m.objects || []).filter((o) => andarDe(o) === an); if (!os.length) return; const xs = os.map((o) => o.x), zs = os.map((o) => o.y), x0 = Math.floor(Math.min(...xs) / 3) * 3 - 3, x1 = Math.max(...xs) + 3, z0 = Math.floor(Math.min(...zs) / 3) * 3 - 3, z1 = Math.max(...zs) + 3, idx = {};
      if ((x1 - x0) * (z1 - z0) / 9 > 900) return; for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) { idx[x + ',' + z] = add(x, z, an); } Object.keys(idx).forEach((k) => { const [x, z] = k.split(',').map(Number); [[3, 0], [0, 3]].forEach(([dx, dz]) => { const b = idx[(x + dx) + ',' + (z + dz)]; if (b) liga(idx[k], b); }); }); }); }
    const perto = (x, z, an, excl) => { let b = null, bd = 1e9; G.nos.forEach((n) => { if (n.andar !== an || n === excl) return; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } }); return b; };
    /* escadas (degraus e de marinheiro): pé no andar do objeto, topo no andar de cima */
    (m.objects || []).forEach((o) => { const tp = o.tipo || ''; if (!/escada|elevador-cabine/.test(tp) || /rolante/.test(tp) && false) return; const an = andarDe(o);
      if (/elevador-cabine/.test(tp)) { const andares = [...new Set(G.nos.map((n) => n.andar))].sort(); let ant = null; andares.forEach((a) => { const n = add(o.x, o.y, a, 'elevador'); const p = perto(o.x, o.y, a, n); if (p) liga(n, p); if (ant) liga(ant, n, 'elevador'); ant = n; }); return; }
      const marinheiro = /marinheiro|vertical/.test(tp + ' ' + (o.modelo || '') + ' ' + (o.nome || '').toLowerCase()), L = num(o.profundidade, 3) / 2, ang = -(o.angulo || 0), dx = Math.sin(ang) * L, dz = Math.cos(ang) * L;
      const pe = add(o.x - (marinheiro ? 0 : dx), o.y - (marinheiro ? 0 : dz), an, marinheiro ? 'pé da escada vertical' : 'pé da escada'), topo = add(o.x + (marinheiro ? 0 : dx), o.y + (marinheiro ? 0 : dz), an + 1, 'topo da escada');
      liga(pe, topo, marinheiro ? 'marinheiro' : 'escada'); const p1 = perto(pe.x, pe.z, an, pe); if (p1) liga(pe, p1); const p2 = G.nos.filter((n) => n.andar === an + 1 && n !== topo).sort((a, b) => Math.hypot(a.x - topo.x, a.z - topo.z) - Math.hypot(b.x - topo.x, b.z - topo.z))[0]; if (p2) liga(topo, p2); });
    /* andar sem ligação vertical: salto entre os nós mais próximos */
    const andares = [...new Set(G.nos.map((n) => n.andar))].sort((a, b) => a - b);
    for (let i = 1; i < andares.length; i++) { const a = andares[i - 1], b = andares[i]; const tem = G.arestas.some(([p, q, t]) => t !== 'andar' && [p, q].map((id) => G.nos.find((n) => n.id === id).andar).sort().join() === [a, b].sort().join()); if (tem) continue;
      let best = null, bd = 1e9; G.nos.filter((n) => n.andar === a).forEach((p) => G.nos.filter((n) => n.andar === b).forEach((q) => { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; best = [p, q]; } })); if (best) liga(best[0], best[1], 'salto'); }
    m.grafoRobos361 = G; return G;
  }
  function caminhoGrafo(m, de, para) {   /* Dijkstra: de/para = { x, z, andar } → [{ x, z, andar, via }] */
    const G = grafo(m); if (!G.nos.length) return null; const id = new Map(G.nos.map((n) => [n.id, n])), viz = new Map(G.nos.map((n) => [n.id, []]));
    G.arestas.forEach(([a, b, t]) => { const A = id.get(a), B = id.get(b); if (!A || !B) return; const c = Math.hypot(A.x - B.x, A.z - B.z) + (CUSTO[t] || 0); viz.get(a).push([b, c, t]); viz.get(b).push([a, c, t]); });
    const maisPerto = (p) => { let b = null, bd = 1e9; G.nos.forEach((n) => { if (n.andar !== p.andar) return; const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < bd) { bd = d; b = n; } }); return b; };
    const s = maisPerto(de), f = maisPerto(para); if (!s || !f) return null; const dist = new Map([[s.id, 0]]), ant = new Map(), feito = new Set();
    while (true) { let u = null, ud = Infinity; dist.forEach((d, k) => { if (!feito.has(k) && d < ud) { ud = d; u = k; } }); if (u == null || u === f.id) break; feito.add(u); viz.get(u).forEach(([v, c, t]) => { const nd = ud + c; if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); ant.set(v, [u, t]); } }); }
    if (!dist.has(f.id)) return null; const out = []; let k = f.id; while (k) { const n = id.get(k), a = ant.get(k); out.unshift({ x: n.x, z: n.z, andar: n.andar, via: a ? a[1] : null }); k = a ? a[0] : null; }
    out.unshift({ x: de.x, z: de.z, andar: de.andar, via: null }); out.push({ x: para.x, z: para.z, andar: para.andar, via: 'andar' }); return out;
  }
  function acoesDoCaminho(m, r, cam, rot) {   /* caminho do grafo → ações: trechos "ir" por andar + transições animadas */
    const A = [], hP = num(m.alturaPiso, 3), E0 = () => eng(); let seg = [cam[0]];
    const fecha = () => { if (seg.length > 1) A.push({ ir: { x: seg[seg.length - 1].x, z: seg[seg.length - 1].z }, caminho: seg.map((p) => ({ x: p.x, z: p.z })), perto: 0.15, rot: rot || 'indo pelo grafo' }); };
    for (let i = 1; i < cam.length; i++) { const p = cam[i], q = cam[i - 1];
      if (p.via && p.via !== 'andar' && p.andar !== q.andar) { fecha(); const de = q, para = p, tipo = p.via, sobe = para.andar > de.andar, dur = { escada: 6, marinheiro: 7, elevador: 5, salto: 2.2 }[tipo] || 4, anim = { escada: 'subir-escada', marinheiro: 'subir-marinheiro', elevador: 'elevador', salto: 'saltar' }[tipo];
        A.push({ anim, dur, rot: ({ escada: sobe ? '🪜 subindo a escada' : '🪜 descendo a escada', marinheiro: sobe ? '🪜 subindo a escada vertical' : '🪜 descendo a escada vertical', elevador: '🛗 no elevador', salto: '🦘 saltando de andar' })[tipo],
          cada: (u, a, dt, rr) => { const o = rr.o, h = (para.andar - de.andar) * hP; let y = 0;
            if (tipo === 'escada') { o.x = de.x + (para.x - de.x) * u; o.y = de.z + (para.z - de.z) * u; o.angulo = Math.atan2(-(para.x - de.x), para.z - de.z); y = h * u; }
            else if (tipo === 'marinheiro') { o.x = de.x; o.y = de.z; y = h * cl((u - 0.05) / 0.9, 0, 1); }
            else if (tipo === 'elevador') { y = h * (u < 0.2 ? 0 : u > 0.8 ? 1 : (u - 0.2) / 0.6); }
            else { o.x = de.x + (para.x - de.x) * u; o.y = de.z + (para.z - de.z) * u; y = h * u + Math.sin(u * Math.PI) * 1.2; }
            rr.elevY = y; },
          fim: (rr) => { rr.elevY = 0; rr.o.piso = para.andar; rr.o.x = para.x; rr.o.y = para.z; try { const E = E0(); if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(rr.o); } catch (e) { /* ignora */ } if (rr.pv) { const pv = rr.pv.get(rr.o.id); if (pv && pv.parent) pv.parent.remove(pv); rr.pv.delete(rr.o.id); } rr.pose0 = rr.pose0 || {}; rr.pose0[rr.o.id] = { x: rr.o.x, z: rr.o.y, a: rr.o.angulo || 0 }; } });
        seg = [{ x: para.x, z: para.z }]; } else seg.push(p); }
    fecha(); return A;
  }

  /* ══════════════ TAREFAS NOVAS ══════════════ */
  function irAte(m, r, q, perto, rot) {   /* vai até um objeto: pelo grafo (se ligado e houver troca de andar) ou pelo A* do app */
    const o = r.o, p = (RP().programaDe(o) || {}); const de = { x: o.x, z: o.y, andar: andarDe(o) }, para = { x: q.x, z: q.y != null ? q.y : q.z, andar: q.andar != null ? q.andar : andarDe(q) };
    if (p.usarGrafo || de.andar !== para.andar) { const cam = caminhoGrafo(m, de, para); if (cam) { const A = acoesDoCaminho(m, r, cam, rot); const ult = A.filter((a) => a.ir).pop(); if (ult) ult.perto = perto; return A; } if (de.andar !== para.andar) return [{ elevador: para.andar }, { ir: { x: para.x, z: para.z }, perto, rot }]; }
    return [{ ir: { x: para.x, z: para.z }, perto, alvoId: q.id, rot: rot || 'indo até ' + (q.nome || q.tipo || 'o ponto') }];
  }
  const anim = (nome, dur, rot, fim) => ({ anim: nome, dur, rot: rot || ANIMS[nome], cada: () => {}, fim });
  /* [365ª] passos novos da sequência: trajeto nomeado, falar, girar, tarefa num raio, grafo desenhado, base (e repetir, acima) */
  function passo365(m, r, p, H) {
    const q = p.alvo && (m.objects || []).find((x) => x.id === p.alvo);
    if (p.tipo === 'trajeto') return window.RobosUX365 ? RobosUX365.planejarTrajeto(m, r, { trajetoId: p.traj }) : [];
    if (p.tipo === 'falar') return [{ fazer: () => { const tx = p.texto || 'Olá!'; try { Utils.toast('🤖 ' + (r.o.nome || 'Robô') + ': ' + tx, { duration: 3000 }); } catch (e) { /* ignora */ } H.registrar(r, '💬 "' + tx + '"'); if (r.g363) r.g363.fala = { txt: tx, ate: performance.now() + 3500 }; } }, { esperar: 1.2, rot: '💬 falando' }];
    if (p.tipo === 'girar') { const rad = num(p.texto, 360) * Math.PI / 180; return [{ dur: Math.max(0.6, Math.abs(rad) / 2.2), rot: '↻ girando', cada: (u, a, dt, rr) => { if (a.ini == null) a.ini = rr.o.angulo || 0; rr.o.angulo = a.ini + rad * u; rr.dirty = true; } }]; }
    if (p.tipo === 'tarefa') return [{ rot: '🧹 planejando', fazer: () => { let A2 = []; try { A2 = RP().planejar(m, r, { tipo: p.tarefa || 'limpar', escopo: { tipo: 'raio', raio: num(p.texto, 3) }, repetir: 'uma' }) || []; } catch (e) { console.warn('[Robos361] tarefa', e); } r.acoes.splice(1, 0, ...A2); r.total = (r.total || 0) + A2.length; } }];
    if (p.tipo === 'grafo') return [{ rot: '🧭 grafo desenhado', fazer: () => { let A2 = []; try { A2 = window.RobosGrafo363 ? RobosGrafo363.planejarGrafo(m, r, {}) : []; } catch (e) { console.warn('[Robos361] grafo', e); } r.acoes.splice(1, 0, ...A2); r.total = (r.total || 0) + A2.length; } }];
    if (p.tipo === 'base') { const b = RP().baseDe(m, r.o); return irAte(m, r, { x: b.x, y: b.z, andar: b.andar }, 0.25, 'voltando à base'); }
    if (p.tipo === 'ir') { if (q) return irAte(m, r, q, num(p.perto, 0.7)); if (p.x != null) return irAte(m, r, { x: +p.x, y: +p.z, andar: num(p.andar, andarDe(r.o)) }, 0.2); return []; }
    if (p.tipo === 'anim') return [anim(p.nome || 'acenar', num(p.s, 3))];
    if (p.tipo === 'esperar') return [{ esperar: num(p.s, 2), rot: '⏳ esperando' }];
    if (p.tipo === 'interagir' && q) return [{ fazer: () => { const ac = p.acao || 'ligar'; if (ac === 'ligar' || ac === 'desligar') regObj(q.id, { ligado: ac === 'ligar', ligado361: ac === 'ligar' }); else { const ab = {}; Object.keys(q.abertos || { 'porta:0': 0 }).forEach((k) => { ab[k] = ac === 'abrir'; }); regObj(q.id, { abertos: ab }); } H.registrar(r, '🧩 ' + ac + ' ' + (q.nome || q.tipo)); } }];
    return [];
  }
  function descPasso365(o, p) { const T = window.RobosUX365 && p.traj ? RobosUX365.trajetosDe(o).find((k) => k.id === p.traj) : null;
    return { trajeto: '🧵 percorrer "' + (T ? T.nome : '?') + '"', falar: '💬 falar "' + (p.texto || '') + '"', girar: '↻ girar ' + (p.texto || 360) + '°', tarefa: '🧹 ' + (p.tarefa || 'limpar') + ' num raio de ' + (p.texto || 3) + ' m', grafo: '🧭 rodar o grafo desenhado', base: '🏠 voltar à base', repetir: '🔁 repetir os passos anteriores ' + (p.texto || 2) + '×' }[p.tipo] || p.tipo; }
  const PL = {
    'limpar-banheiro': (m, r, t, H) => { const vs = H.objetosNoEscopo(m, r.o, t.escopo, reObj(RX.vaso)); const A = []; if (!vs.length) { H.registrar(r, '⚠️ Nenhum vaso sanitário ' + H.descreverEscopo(m, r.o, t.escopo) + '.'); return A; }
      vs.forEach((q) => { A.push(...irAte(m, r, q, 0.55, 'indo ao vaso ' + (q.nome || ''))); A.push(anim('esfregar-vaso', 7, '🚽 esfregando o vaso')); A.push(anim('dar-descarga', 1.5, '🚽 dando a descarga', (rr) => H.registrar(rr, '🚽 Limpou ' + (q.nome || 'o vaso')))); }); return A; },
    'passar-pano': (m, r, t, H) => { const cel = RP().celulasLimpeza(m, r.o, t.escopo, 'zigue'); if (!cel.length) { H.registrar(r, '⚠️ Nada para passar pano.'); return []; } return cel.map((c, i) => ({ ir: { x: c.x, z: c.z }, perto: 0.08, rot: '🧽 passando pano', anim: 'passar-pano' })); },
    'limpar-vidros': (m, r, t, H) => { const A = [], js = (m.janelas || []).map((j) => { const w = (m.walls || []).find((x) => x.id === j.parentWallId); if (!w) return null; const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, tt = cl(num(j.posAoLongoDaParede, L / 2) / L, 0, 1), nx = -(w.y2 - w.y1) / L, nz = (w.x2 - w.x1) / L, x = w.x1 + (w.x2 - w.x1) * tt, z = w.y1 + (w.y2 - w.y1) * tt;
        const lado = Math.hypot(x + nx * 0.6 - r.o.x, z + nz * 0.6 - r.o.y) < Math.hypot(x - nx * 0.6 - r.o.x, z - nz * 0.6 - r.o.y) ? 1 : -1; return { id: j.id, nome: j.nome || 'janela', x: x + nx * 0.6 * lado, y: z + nz * 0.6 * lado, piso: w.piso || 0, tipo: 'janela' }; }).filter(Boolean);
      const dentro = js.filter((q) => H.objetosNoEscopo(m, r.o, t.escopo, () => true).length === 0 || Math.hypot(q.x - r.o.x, q.y - r.o.y) < 60); if (!dentro.length) { H.registrar(r, '⚠️ Nenhuma janela por perto.'); return A; }
      dentro.forEach((q) => { A.push(...irAte(m, r, q, 0.15, 'indo à ' + q.nome)); A.push(anim('limpar-vidro', 8, '🪟 limpando o vidro')); A.push(anim('secar-vidro', 3, '🪟 puxando o rodo', (rr) => H.registrar(rr, '🪟 Limpou ' + q.nome))); }); return A; },
    lavanderia: (m, r, t, H) => { const acha = (re) => H.objetosNoEscopo(m, r.o, t.escopo, reObj(re)).sort((a, b) => Math.hypot(a.x - r.o.x, a.y - r.o.y) - Math.hypot(b.x - r.o.x, b.y - r.o.y))[0] || (m.objects || []).filter(reObj(re)).sort((a, b) => Math.hypot(a.x - r.o.x, a.y - r.o.y) - Math.hypot(b.x - r.o.x, b.y - r.o.y))[0];
      const va = acha(RX.varal), ce = acha(RX.cesto), mq = acha(RX.maquina), ro = acha(/roupeiro|guarda-?roupa|closet/) || acha(RX.armario), A = [], falta = [];
      if (!va) falta.push('varal'); if (!ce) falta.push('cesto'); if (!mq) falta.push('máquina de lavar'); if (!ro) falta.push('roupeiro'); if (falta.length) H.registrar(r, '⚠️ Faltam no mapa: ' + falta.join(', ') + ' — essas etapas ficam de fora.');
      const n = () => cl(Math.round(num(va && va.roupas361, 6)), 1, 16);
      if (va) { A.push(...irAte(m, r, va, 0.6, 'indo ao varal')); A.push(anim('recolher-roupa', 5, '👕 recolhendo a roupa do varal', (rr) => { rr.leva = n(); regObj(va.id, { roupas361: 0 }); H.registrar(rr, '👕 Recolheu ' + rr.leva + ' peças do varal'); })); }
      if (ce) { A.push(...irAte(m, r, ce, 0.55, 'levando ao cesto')); A.push(anim('carregar-cesto', 2, '🧺 pondo no cesto', (rr) => { regObj(ce.id, { roupas361: num(ce.roupas361, 0) + (rr.leva || 6) }); rr.leva = 0; }));
        A.push(anim('carregar-cesto', 2, '🧺 tirando do cesto', (rr) => { rr.leva = Math.max(1, num(ce.roupas361, 6)); regObj(ce.id, { roupas361: 0 }); })); }
      if (mq) { A.push(...irAte(m, r, mq, 0.7, 'indo à máquina de lavar')); A.push(anim('colocar-maquina', 4, '🌀 pondo a roupa na máquina', (rr) => H.registrar(rr, '🌀 Máquina de lavar ligada')));
        A.push({ esperar: 12, rot: '🌀 lavando (ciclo acelerado)' }); A.push(anim('tirar-maquina', 4, '🌀 tirando a roupa da máquina')); }
      if (va) { A.push(...irAte(m, r, va, 0.6, 'levando ao varal')); A.push(anim('pendurar-roupa', 6, '👕 estendendo a roupa', (rr) => { regObj(va.id, { roupas361: rr.leva || 6, molhadas361: true }); H.registrar(rr, '👕 Estendeu ' + (rr.leva || 6) + ' peças'); }));
        A.push({ esperar: 10, rot: '☀️ esperando secar (acelerado)' }); A.push({ fazer: () => regObj(va.id, { molhadas361: false }) }); A.push(anim('recolher-roupa', 5, '👕 recolhendo a roupa seca', (rr) => { rr.leva = n(); regObj(va.id, { roupas361: 0 }); })); }
      if (ro) { A.push(...irAte(m, r, ro, 0.7, 'indo ao roupeiro')); A.push({ fazer: () => { const ab = {}; Object.keys(ro.abertos || { 'porta:0': 0 }).forEach((k) => { ab[k] = true; }); regObj(ro.id, { abertos: ab }); } });
        A.push(anim('guardar-roupeiro', 5, '🗄 guardando no roupeiro', (rr) => { const ab = {}; Object.keys(ro.abertos || {}).forEach((k) => { ab[k] = false; }); regObj(ro.id, { abertos: ab }); H.registrar(rr, '🗄 Guardou ' + (rr.leva || 0) + ' peças no roupeiro'); rr.leva = 0; })); }
      return A; },
    cafe: (m, r, t, H) => { const acha = (re) => (m.objects || []).filter(reObj(re)).filter((q) => andarDe(q) === andarDe(r.o)).sort((a, b) => Math.hypot(a.x - r.o.x, a.y - r.o.y) - Math.hypot(b.x - r.o.x, b.y - r.o.y))[0];
      const ar = acha(RX.armario), cf = acha(RX.cafeteira), me = acha(RX.mesa), pi = acha(RX.pia), A = [], falta = []; if (!cf) falta.push('cafeteira'); if (!me) falta.push('mesa'); if (!pi) falta.push('pia'); if (!ar) falta.push('armário'); if (falta.length) H.registrar(r, '⚠️ Faltam: ' + falta.join(', ') + '.');
      if (ar) { A.push(...irAte(m, r, ar, 0.65, 'indo pegar a xícara')); A.push(anim('guardar-armario', 2.5, '🗄 pegando a xícara no armário')); }
      if (cf) { A.push(...irAte(m, r, cf, 0.6, 'indo à cafeteira')); A.push(anim('preparar-cafe', 8, '☕ preparando o café', (rr) => { regObj(cf.id, { ligado: true }, false); H.registrar(rr, '☕ Café pronto'); })); }
      if (me) { A.push(...irAte(m, r, me, 0.8, 'levando o café à mesa')); A.push(anim('servir', 3, '🍽 servindo', () => xicaraNaMesa(me, true))); A.push({ esperar: 8, rot: '⏳ esperando terminarem o café' }); A.push(anim('recolher', 2.5, '🍽 recolhendo a louça', () => xicaraNaMesa(me, false))); }
      if (pi) { A.push(...irAte(m, r, pi, 0.6, 'levando à pia')); A.push(anim('lavar-louca', 8, '🧼 lavando a louça')); }
      if (ar) { A.push(...irAte(m, r, ar, 0.65, 'indo guardar')); A.push(anim('guardar-armario', 3, '🗄 guardando no armário', (rr) => H.registrar(rr, '🗄 Louça guardada'))); }
      return A; },
    sequencia: (m, r, t, H) => { const A = []; let desde = []; (t.passos || []).forEach((p) => { const q = p.alvo && (m.objects || []).find((x) => x.id === p.alvo);
      if (p.tipo === 'repetir') { const n = Math.max(1, Math.min(50, Math.round(num(p.texto, 2)))); for (let k = 1; k < n; k++) desde.forEach((pp) => A.push(...passo365(m, r, pp, H))); desde = []; return; }
      desde.push(p); if (/^(trajeto|falar|girar|tarefa|grafo|base)$/.test(p.tipo)) { A.push(...passo365(m, r, p, H)); return; }
      if (p.tipo === 'ir') { if (q) A.push(...irAte(m, r, q, num(p.perto, 0.7))); else if (p.x != null) A.push(...irAte(m, r, { x: +p.x, y: +p.z, andar: num(p.andar, andarDe(r.o)) }, 0.2)); }
      else if (p.tipo === 'anim') A.push(anim(p.nome || 'acenar', num(p.s, 3)));
      else if (p.tipo === 'esperar') A.push({ esperar: num(p.s, 2), rot: '⏳ esperando' });
      else if (p.tipo === 'interagir' && q) A.push({ fazer: () => { const ac = p.acao || 'ligar'; if (ac === 'ligar' || ac === 'desligar') regObj(q.id, { ligado: ac === 'ligar', ligado361: ac === 'ligar' }); else { const ab = {}; Object.keys(q.abertos || { 'porta:0': 0 }).forEach((k) => { ab[k] = ac === 'abrir'; }); regObj(q.id, { abertos: ab }); } H.registrar(r, '🧩 ' + ac + ' ' + (q.nome || q.tipo)); } }); });
      if (!A.length) H.registrar(r, '⚠️ Sequência vazia.'); return A; },
    ir: (m, r, t) => { const p = RP().programaDe(r.o); if (!t.ponto || !(p.usarGrafo || (t.ponto.andar != null && t.ponto.andar !== andarDe(r.o)))) return null; return irAte(m, r, { x: t.ponto.x, y: t.ponto.y, andar: t.ponto.andar != null ? t.ponto.andar : andarDe(r.o) }, 0.25); },
  };
  function xicaraNaMesa(me, por) {
    const E = eng(); if (!E || !E._group) return; const T = E.THREE || window.THREE; let g = RT.xic.get(me.id); if (g && g.parent) g.parent.remove(g); RT.xic.delete(me.id); if (!por) return;
    g = new T.Group(); const mt = new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }); const x = new T.Mesh(new T.CylinderGeometry(0.04, 0.032, 0.07, 14), mt); x.position.y = 0.04; g.add(x); const pr = new T.Mesh(new T.CylinderGeometry(0.075, 0.07, 0.008, 18), mt); g.add(pr); const cafe = new T.Mesh(new T.CircleGeometry(0.035, 14), new T.MeshStandardMaterial({ color: 0x3a2010 })); cafe.rotation.x = -Math.PI / 2; cafe.position.y = 0.072; g.add(cafe);
    g.position.set(me.x, num(me.elevacao, 0) + num(me.altura, 0.75) + 0.005, me.y); g.userData.semPick = true; E._group.add(g); RT.xic.set(me.id, g);
  }

  /* ══════════════ APP: seções novas ══════════════ */
  const TAREFAS_NOVAS = { 'limpar-banheiro': '🚽 Limpar banheiros (vasos)', 'passar-pano': '🧽 Passar pano no chão', 'limpar-vidros': '🪟 Limpar vidros (janelas)', lavanderia: '👕 Lavanderia (ciclo da roupa)', cafe: '☕ Café (preparar, servir, recolher, lavar, guardar)', sequencia: '🧩 Sequência de instruções' };
  const ED = { passos: [], ferr: 'grafo', sel: null, andar: 0 };
  function secaoApp(el, D, o) {
    if (!D || !o || D.querySelector('.rb361')) return; const m = mapa(); const p = RP().programaDe(o); ED.andar = andarDe(o);
    const objs = (m.objects || []).filter((q) => q !== o && !RP().TIPOS.has(q.tipo)).slice(0, 400);
    const box = document.createElement('div'); box.className = 'rb361';
    box.innerHTML = '<style>.rb361 details{margin-top:6px;border:1px solid rgba(127,127,127,.35);border-radius:8px;padding:4px 8px}.rb361 summary{cursor:pointer;font-weight:600}.rb361 .ln{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0}.rb361 canvas{width:100%;height:220px;background:#0b1220;border-radius:6px;cursor:crosshair}.rb361 .fila{font-size:11.5px;opacity:.85;max-height:90px;overflow:auto}</style>'
      + '<details open><summary>📋 Próximas ações (ao vivo)</summary><div class="fila" data-fila></div></details>'
      + '<details><summary>🧩 Montar instruções (sequência)</summary><div class="ln"><select data-pt><option value="ir">📍 Ir até</option><option value="anim">🤖 Animação</option><option value="esperar">⏳ Esperar</option><option value="interagir">🔧 Interagir</option><option value="trajeto">🧵 Percorrer um trajeto nomeado</option><option value="falar">💬 Falar</option><option value="girar">↻ Girar (graus)</option><option value="tarefa">🧹 Tarefa num raio</option><option value="grafo">🧭 Rodar o grafo desenhado</option><option value="base">🏠 Voltar à base</option><option value="repetir">🔁 Repetir os passos anteriores (vezes)</option></select>'
      + '<select data-palvo><option value="">— objeto —</option>' + objs.map((q) => '<option value="' + esc(q.id) + '">' + esc((q.nome || q.tipo) + ' (' + q.tipo + ')') + '</option>').join('') + '</select>'
      + '<select data-panim>' + Object.keys(ANIMS).map((k) => '<option value="' + k + '">' + ANIMS[k] + '</option>').join('') + '</select><select data-pac><option>abrir</option><option>fechar</option><option>ligar</option><option>desligar</option></select>'
      + '<input data-ps type="number" min="0.5" max="120" step="0.5" value="3" style="width:56px" title="segundos"><select data-ptraj title="trajeto nomeado (seção 🧵 Trajetos)"></select><select data-ptar><option value="limpar">🧹 limpar</option><option value="passar-pano">🧽 passar pano</option><option value="arrumar">🧺 arrumar</option><option value="cadeiras">🪑 cadeiras caídas</option><option value="pcs">💻 PCs</option></select><input data-ptxt placeholder="texto" style="width:150px"><button data-x="addp">➕ Passo</button></div><div data-plista style="font-size:12px"></div>'
      + '<div class="ln"><button data-x="seq">➕ No programa</button><button data-x="seqJa">▶ Fazer agora</button><button data-x="limpaP">🗑 Limpar passos</button></div></details>'
      + '<details><summary>🕸 Grafo de pontos (rotas e troca de andar)</summary><div class="ln"><label><input type="checkbox" data-ug' + (p.usarGrafo ? ' checked' : '') + '> Usar o grafo nas rotas</label><button data-x="gerar">⚙ Gerar automático</button><button data-x="limpaG">🗑 Apagar grafo</button>'
      + 'Andar <select data-gand></select> Ferramenta <select data-gferr><option value="no">➕ nó (clique)</option><option value="liga">🔗 ligar 2 nós</option><option value="ir">📍 ir até (clique)</option></select> ligação <select data-gtipo>' + Object.keys(CUSTO).map((k) => '<option value="' + k + '">' + k + '</option>').join('') + '</select></div>'
      + '<canvas data-gcv width="640" height="260"></canvas><div style="font-size:11px;opacity:.8">Shift+clique apaga o nó. Cores: andar (cinza), escada (amarelo), marinheiro (laranja), elevador (azul), salto (rosa).</div></details>'
      + '<details><summary>💾 Exportar / importar o programa</summary><div class="ln"><button data-x="exp">📤 Exportar JSON</button><button data-x="imp">📥 Importar JSON</button></div><textarea data-json style="width:100%;height:70px;font:11px monospace"></textarea></details>';
    D.appendChild(box);
    const q = (s) => box.querySelector(s), m0 = () => mapa();
    const listaP = () => { q('[data-plista]').innerHTML = ED.passos.map((p, i) => '<div>' + (i + 1) + '. ' + esc(descPasso(p)) + ' <button data-x="subp" data-i="' + i + '" title="Subir">↑</button><button data-x="desp" data-i="' + i + '" title="Descer">↓</button><button data-x="delp" data-i="' + i + '">✕</button></div>').join('') || '<i style="opacity:.7">Nenhum passo.</i>'; };
    const descPasso = (p) => { const nm = (id) => { const x = (m0().objects || []).find((k) => k.id === id); return x ? (x.nome || x.tipo) : '?'; }; return p.tipo === 'ir' ? 'ir até ' + (p.alvo ? nm(p.alvo) : '(' + (+p.x).toFixed(1) + ', ' + (+p.z).toFixed(1) + ')') : p.tipo === 'anim' ? 'animação: ' + (ANIMS[p.nome] || p.nome) + ' (' + p.s + ' s)' : p.tipo === 'esperar' ? 'esperar ' + p.s + ' s' : p.tipo === 'interagir' ? p.acao + ' ' + nm(p.alvo) : descPasso365(o, p); };
    /* [365ª] mostra só os campos do tipo de passo escolhido */
    const campos = () => { const tp = q('[data-pt]').value, vis = { palvo: /^(ir|interagir)$/, panim: /^anim$/, pac: /^interagir$/, ps: /^(anim|esperar)$/, ptraj: /^trajeto$/, ptar: /^tarefa$/, ptxt: /^(falar|girar|tarefa|repetir)$/ };
      Object.keys(vis).forEach((k) => { const e = q('[data-' + k + ']'); if (e) e.style.display = vis[k].test(tp) ? '' : 'none'; });
      const t = q('[data-ptxt]'); if (t) { t.placeholder = { falar: 'o que dizer', girar: 'graus (ex.: 360)', tarefa: 'raio em m (ex.: 3)', repetir: 'vezes (ex.: 3)' }[tp] || ''; t.style.width = tp === 'falar' ? '180px' : '90px'; }
      const tj = q('[data-ptraj]'); if (tj && tp === 'trajeto') { const L = window.RobosUX365 ? RobosUX365.trajetosDe(o) : []; tj.innerHTML = L.length ? L.map((k) => '<option value="' + esc(k.id) + '">' + esc(k.nome) + ' (' + k.pontos.length + ' pontos)</option>').join('') : '<option value="">— crie em 🧵 Trajetos —</option>'; } };
    q('[data-pt]').addEventListener('change', campos); campos();
    listaP();
    const andares = () => [...new Set([0, ...(m0().objects || []).map(andarDe), ...grafo(m0()).nos.map((n) => n.andar)])].sort((a, b) => a - b);
    const selA = q('[data-gand]'); selA.innerHTML = andares().map((a) => '<option value="' + a + '"' + (a === ED.andar ? ' selected' : '') + '>' + (a ? a + 'º' : 'térreo') + '</option>').join(''); selA.onchange = () => { ED.andar = +selA.value; desenhar(); };
    const cv = q('[data-gcv]'), g = cv.getContext('2d'); let view = null;
    function desenhar() { const M = m0(), G = grafo(M), ns = G.nos.filter((n) => n.andar === ED.andar), os = (M.objects || []).filter((x) => andarDe(x) === ED.andar), pts = ns.map((n) => [n.x, n.z]).concat(os.map((x) => [x.x, x.y])).concat((M.walls || []).filter((w) => (w.piso || 0) === ED.andar).flatMap((w) => [[w.x1, w.y1], [w.x2, w.y2]]));
      g.fillStyle = '#0b1220'; g.fillRect(0, 0, cv.width, cv.height); if (!pts.length) pts.push([0, 0]); const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, z0 = Math.min(...zs) - 2, z1 = Math.max(...zs) + 2, sc = Math.min(cv.width / (x1 - x0), cv.height / (z1 - z0));
      view = { x0, z0, sc }; const S = (x, z) => [(x - x0) * sc, (z - z0) * sc];
      g.strokeStyle = '#64748b'; g.lineWidth = 2; (M.walls || []).filter((w) => (w.piso || 0) === ED.andar).forEach((w) => { const a = S(w.x1, w.y1), b = S(w.x2, w.y2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      os.forEach((x) => { const a = S(x.x, x.y); g.fillStyle = RP().TIPOS.has(x.tipo) ? '#22c55e' : '#334155'; g.fillRect(a[0] - 2, a[1] - 2, 4, 4); });
      const cor = { andar: '#94a3b8', escada: '#facc15', marinheiro: '#fb923c', elevador: '#38bdf8', salto: '#f472b6' }, id = new Map(G.nos.map((n) => [n.id, n]));
      G.arestas.forEach(([a, b, t]) => { const A = id.get(a), B = id.get(b); if (!A || !B || (A.andar !== ED.andar && B.andar !== ED.andar)) return; const pa = S(A.x, A.z), pb = S(B.x, B.z); g.strokeStyle = cor[t] || '#94a3b8'; g.lineWidth = t === 'andar' ? 1.5 : 3; g.setLineDash(A.andar !== B.andar ? [5, 4] : []); g.beginPath(); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); g.stroke(); g.setLineDash([]); });
      ns.forEach((n) => { const a = S(n.x, n.z); g.fillStyle = n.id === ED.sel ? '#fde047' : '#e2e8f0'; g.beginPath(); g.arc(a[0], a[1], 4.5, 0, TAU); g.fill(); if (n.rot) { g.fillStyle = '#94a3b8'; g.font = '10px sans-serif'; g.fillText(n.rot, a[0] + 6, a[1] - 4); } });
      const ro = (M.objects || []).find((x) => x.id === o.id); if (ro && andarDe(ro) === ED.andar) { const a = S(ro.x, ro.y); g.fillStyle = '#22c55e'; g.beginPath(); g.arc(a[0], a[1], 7, 0, TAU); g.fill(); } }
    desenhar(); box._desenhar = desenhar;
    cv.addEventListener('click', (e) => { if (!view) return; const rc = cv.getBoundingClientRect(), sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height, x = view.x0 + sx / view.sc, z = view.z0 + sy / view.sc, M = m0(), G = grafo(M);
      const hit = G.nos.filter((n) => n.andar === ED.andar).find((n) => Math.hypot(n.x - x, n.z - z) * view.sc < 8); const fe = q('[data-gferr]').value;
      if (e.shiftKey && hit) { G.nos = G.nos.filter((n) => n !== hit); G.arestas = G.arestas.filter(([a, b]) => a !== hit.id && b !== hit.id); salvarMapa(); desenhar(); return; }
      if (fe === 'ir') { RP().executar(o.id, { tipo: 'ir', ponto: { x, y: z, andar: ED.andar }, escopo: { tipo: 'sala' }, repetir: 'uma' }); return; }
      if (fe === 'no' && !hit) { G.nos.push({ id: novoId(), x: +x.toFixed(2), z: +z.toFixed(2), andar: ED.andar }); salvarMapa(); desenhar(); return; }
      if (hit) { if (ED.sel && ED.sel !== hit.id) { G.arestas.push([ED.sel, hit.id, q('[data-gtipo]').value]); ED.sel = null; salvarMapa(); } else ED.sel = hit.id; desenhar(); } });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; e.stopPropagation(); const x = b.dataset.x, M = m0();
      if (x === 'addp') { const tp = q('[data-pt]').value, alvo = q('[data-palvo]').value, traj = q('[data-ptraj]').value, txt = q('[data-ptxt]').value; if ((tp === 'ir' || tp === 'interagir') && !alvo) { try { Utils.toast('Escolha o objeto.', { type: 'error' }); } catch (er) { /* ignora */ } return; } if (tp === 'trajeto' && !traj) { try { Utils.toast('Crie um trajeto na seção 🧵 Trajetos nomeados.', { type: 'error' }); } catch (er) { /* ignora */ } return; }
        const ps = { tipo: tp, alvo, nome: q('[data-panim]').value, acao: q('[data-pac]').value, s: +q('[data-ps]').value || 3 }; if (tp === 'trajeto') ps.traj = traj; if (tp === 'tarefa') ps.tarefa = q('[data-ptar]').value; if (/^(falar|girar|tarefa|repetir)$/.test(tp)) ps.texto = txt || { falar: 'Olá!', girar: '360', tarefa: '3', repetir: '2' }[tp];
        ED.passos.push(ps); listaP(); }
      else if (x === 'subp' || x === 'desp') { const i = +b.dataset.i, j = x === 'subp' ? i - 1 : i + 1; if (j >= 0 && j < ED.passos.length) { const t = ED.passos[i]; ED.passos[i] = ED.passos[j]; ED.passos[j] = t; } listaP(); }
      else if (x === 'delp') { ED.passos.splice(+b.dataset.i, 1); listaP(); }
      else if (x === 'limpaP') { ED.passos = []; listaP(); }
      else if (x === 'seq' || x === 'seqJa') { if (!ED.passos.length) return; const t = { tipo: 'sequencia', passos: JSON.parse(JSON.stringify(ED.passos)), escopo: { tipo: 'sala' }, repetir: 'uma' }; if (x === 'seq') { const pr = RP().programaDe(o); pr.tarefas.push(t); RP().gravarPrograma(o, { tarefas: pr.tarefas }); RP().atualizarApp && RP().renderApp(el, el._rb && el._rb.opc); } else RP().executar(o.id, t); }
      else if (x === 'gerar') { const G = gerarGrafo(M); salvarMapa(); ED.andar = andarDe(o); desenhar(); try { Utils.toast('🕸 Grafo: ' + G.nos.length + ' nós, ' + G.arestas.length + ' ligações.'); } catch (er) { /* ignora */ } }
      else if (x === 'limpaG') { M.grafoRobos361 = { nos: [], arestas: [] }; salvarMapa(); desenhar(); }
      else if (x === 'exp') { q('[data-json]').value = JSON.stringify(RP().programaDe(o), null, 1); }
      else if (x === 'imp') { try { const pr = JSON.parse(q('[data-json]').value); if (!pr || !Array.isArray(pr.tarefas)) throw new Error('JSON sem "tarefas"'); RP().gravarPrograma(o, pr); RP().renderApp(el, el._rb && el._rb.opc); try { Utils.toast('📥 Programa importado (' + pr.tarefas.length + ' tarefas).'); } catch (er) { /* ignora */ } } catch (er) { try { Utils.toast('JSON inválido: ' + er.message, { type: 'error' }); } catch (e2) { /* ignora */ } } }
    });
    q('[data-ug]').addEventListener('change', (e) => RP().gravarPrograma(o, { usarGrafo: e.target.checked }));
    const fila = q('[data-fila]'), tik = setInterval(() => { if (!box.isConnected) { clearInterval(tik); return; } const r = RP().S.rt.get(o.id); fila.innerHTML = r && r.acoes && r.acoes.length ? r.acoes.slice(0, 10).map((a, i) => (i ? '' : '▶ ') + esc(a.rot || (a.ir ? 'andar' : a.esperar != null ? 'esperar ' + a.esperar + ' s' : a.fazer ? 'ação' : a.elevador != null ? 'elevador' : a.recarga ? 'recarregar' : '…'))).join('<br>') + (r.acoes.length > 10 ? '<br>… +' + (r.acoes.length - 10) : '') : '<i style="opacity:.7">Sem ações na fila.</i>'; }, 600);
    ['keydown', 'keyup'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
  }
  function salvarMapa() { try { const V = window.View3D, M = mapa(); if (window.DB && DB.saveMap && M) DB.saveMap(M); else if (window.MapView && MapView._save) MapView._save(); void V; } catch (e) { /* ignora */ } }

  /* ══════════════ registro ══════════════ */
  (function registrar(n) {
    const O = OD(), P = RP(); if (!O || !O.registrar || !P || !P.ext) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (O.REG['robo-limpador361']) return;
    ROBOS.forEach((t) => P.TIPOS.add(t)); Object.assign(P.TAREFAS, TAREFAS_NOVAS); Object.assign(P.ext.planejar, PL); P.ext.app.push(secaoApp);
    O.registrar('robo-limpador361', { rotulo: 'Robô limpador (humanoide ou base com braço) — vaso, chão, vidros', padrao: 'humanoide', icone: '🧽', semEmpilhar: true, modelos: {
      humanoide: { rotulo: 'Robô limpador humanoide — 1,70 m', w: 0.5, d: 0.3, h: 1.7, semProto353: true, build: (P2, c) => humanoide(P2, c, { cor: 0xf1f5f9, led: 0x22d3ee }) },
      base: { rotulo: 'Robô limpador de base com braço articulado — 1,30 m', w: 0.55, d: 0.55, h: 1.3, semProto353: true, build: (P2, c) => base(P2, c, { cor: 0xe2e8f0 }) } },
      painelExtra: () => '<div class="map-panel-section rb361p"><button type="button" class="rb361-app">🤖 Abrir o app dos robôs</button><div style="font-size:11px;opacity:.75;margin-top:3px">Tarefas: limpar banheiros, passar pano, limpar vidros, sequência de instruções; também no PC e no celular (app 🤖 Robôs).</div></div>',
      wireExtra: (panel, obj) => { const b = panel.querySelector('.rb361-app'); if (b) b.onclick = () => RP().abrirJanela(obj.id); } });
    O.registrar('robo-copeiro361', { rotulo: 'Robô copeiro (humanoide ou base com dois braços) — lavanderia e café', padrao: 'humanoide', icone: '🧺', semEmpilhar: true, modelos: {
      humanoide: { rotulo: 'Robô copeiro humanoide — 1,70 m', w: 0.5, d: 0.3, h: 1.7, semProto353: true, build: (P2, c) => humanoide(P2, c, { cor: 0xfef3c7, led: 0xf59e0b }) },
      base: { rotulo: 'Robô copeiro de base com dois braços — 1,30 m', w: 0.6, d: 0.55, h: 1.3, semProto353: true, build: (P2, c) => base(P2, c, { cor: 0xfef3c7, doisBracos: true }) } },
      painelExtra: () => '<div class="map-panel-section rb361p"><button type="button" class="rb361-app">🤖 Abrir o app dos robôs</button><div style="font-size:11px;opacity:.75;margin-top:3px">Tarefas: lavanderia (varal → cesto → máquina → varal → roupeiro) e café (preparar, servir, recolher, lavar, guardar).</div></div>',
      wireExtra: (panel, obj) => { const b = panel.querySelector('.rb361-app'); if (b) b.onclick = () => RP().abrirJanela(obj.id); } });
    O.registrar('varal361', { rotulo: 'Varal (de chão, de parede, de teto) com roupas', padrao: 'chao', icone: '👕', modelos: {
      chao: { rotulo: 'Varal de chão — 1,50 × 0,55 × 0,95 m', w: 1.5, d: 0.55, h: 0.95, build: (P2, c) => varal(P2, c, 'chao') }, parede: { rotulo: 'Varal de parede retrátil — 1,20 m', w: 1.2, d: 0.5, h: 1.8, build: (P2, c) => varal(P2, c, 'parede') }, teto: { rotulo: 'Varal de teto com varetas — 1,20 m', w: 1.2, d: 0.5, h: 2.3, build: (P2, c) => varal(P2, c, 'teto') } },
      painelExtra: (obj) => '<div class="map-panel-section"><label class="map-panel-field"><span>Peças no varal</span><input type="number" class="rb361-roupas" min="0" max="16" value="' + num(obj.roupas361, 6) + '"></label><label class="map-panel-field" style="flex-direction:row;gap:6px"><input type="checkbox" class="rb361-mol"' + (obj.molhadas361 ? ' checked' : '') + ' style="width:auto"> <span>Molhadas</span></label></div>',
      wireExtra: (panel, obj, ctx, salvar) => { const r = panel.querySelector('.rb361-roupas'), mo = panel.querySelector('.rb361-mol'); r.addEventListener('change', () => salvar({ roupas361: +r.value })); mo.addEventListener('change', () => salvar({ molhadas361: mo.checked })); } });
    O.registrar('cesto-roupa361', { rotulo: 'Cesto de roupa', padrao: 'c', icone: '🧺', modelos: { c: { rotulo: 'Cesto de roupa — Ø 45 × 55 cm', w: 0.45, d: 0.45, h: 0.55, build: (P2, c) => cesto(P2, c) } },
      painelExtra: (obj) => '<div class="map-panel-section"><label class="map-panel-field"><span>Peças no cesto</span><input type="number" class="rb361-roupas" min="0" max="16" value="' + num(obj.roupas361, 0) + '"></label></div>',
      wireExtra: (panel, obj, ctx, salvar) => { const r = panel.querySelector('.rb361-roupas'); r.addEventListener('change', () => salvar({ roupas361: +r.value })); } });
  })(0);
  window.Robos361 = { ED, passo365, descPasso365, gerarGrafo, caminhoGrafo, acoesDoCaminho, PL, ANIMS, pose, RT, irAte, xicaraNaMesa };
})();
