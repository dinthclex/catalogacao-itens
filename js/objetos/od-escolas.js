/* =====================================================================================================================
 * js/objetos/od-escolas.js — [237ª rodada, 13/10/2026] ESCOLAS + SIRENE TEMPORIZADA (window.ODEscolas).
 *
 * Pedido: "Deve ter uma escola, com salas de aula, pátio, grades, portão de entrada/saída, estacionamento, quadra, sirene para as aulas" +
 * prompt-IA: "Instancie o complexo da Escola de forma modular a partir do ASCIIMapParser (Salas de aula, pátio, grades, portões e quadra).
 * SIRENE DE AULAS: Conecte o objeto Sirene de Teto diretamente ao relógio do TimeManager. Crie ouvintes de eventos para horários específicos
 * de turnos. Ao atingir o gatilho de hora, dispare via UnifiedAudioManager um áudio de sirene contínuo gerado de forma procedural via
 * OscillatorNode (onda quadrada/senoidal) que se propaga por toda a região do chunk da escola." + "pesquise sobre todos os tipos que há
 * [...] Implemente cada um como um objeto à parte". Pesquisa: §50.
 *
 * TIPOS (cada um um objeto à parte):
 *   escola-infantil     EMEI/creche: térrea, salas maiores com solário coberto, mesas coletivas sextavadas com cadeirinhas, parquinho
 *                       (escorregador, balanços, gangorra, gira-gira, tanque de areia), quadra pequena descoberta, cores vivas, sinal musical.
 *   escola-fundamental  padrão FNDE de 12 salas: dois pavilhões de salas (7,2 × 7,2 m, 35 alunos) com pátio coberto entre eles, refeitório,
 *                       biblioteca, informática, secretaria, quadra poliesportiva COBERTA com arquibancada, estacionamento, mastro,
 *                       campainha elétrica.
 *   escola-vertical     escola urbana em lote pequeno: 3 pavimentos com corredor central e escada, pátio coberto no térreo, QUADRA NA
 *                       COBERTURA com alambrado, sirene de motor.
 *   escola-tecnica      ensino médio técnico: salas, oficinas e laboratórios com telhado em SHED (dente de serra, luz do sul), auditório,
 *                       quadra coberta, estacionamento grande, três turnos (manhã, tarde e noite), sinal musical.
 *   escola-rural        escola rural multisseriada: duas salas com grupos por série, cozinha, varanda, cisterna e caixa d'água, mastro,
 *                       campo de terra com traves de madeira, cerca de madeira com porteira e a SINETA tocada à mão.
 * MONTAGEM MODULAR PELO ASCIIMapParser: cada tipo é montado por módulos (fileira de salas, bloco, zona) numa grade de caracteres; o texto
 *   resultante ("grade [C x L] = [W x D]", paredes + - |, portas p, janelas jj) é lido pelo ASCIIMapParser (as mesmas rotinas da importação de
 *   plantas em texto) e as paredes/portas/janelas que ele devolve viram a geometria e a colisão; letras de zona marcam pátio coberto (X),
 *   quadra (Q), estacionamento (V), parquinho (B), campo (K), escada (E), sirene (S), mastro (M), cisterna (C), sineta (N) e o tipo de cada
 *   sala (A aula, L laboratório/oficina, D administração, R refeitório/cozinha, W banheiros, F biblioteca, T auditório). As medidas do objeto
 *   (largura × profundidade) entram no cabeçalho da grade: mudar a Largura/Profundidade redimensiona o complexo inteiro. O painel mostra o
 *   texto da planta.
 * SIRENE (class SireneEscolar): ouvinte do TimeManager ('onTick'); horários de cada turno (entrada, troca de aula, recreio, saída); no
 *   gatilho toca um som procedural (OscillatorNode quadrada/serrilhada/senoidal) pelo UnifiedAudioManager com distância de referência do
 *   tamanho do lote — ouve-se igual em toda a escola. Objeto separado "Sirene escolar (de teto)" usa o mesmo relógio. Estado dos turnos
 *   (em andamento/concluído no dia) gravado no objeto (activeState → IndexedDB em lote).
 * PORTÕES: de pedestres (abre girando) e de veículos (de correr); automáticos nos horários de entrada/saída ou pela tecla E / painel; com
 *   colisão quando fechados. Recreio: alunos (robôs humanoides menores) brincam no pátio.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODCivico) return;
  const OD = window.ObjDet, C = window.ODCivico, TAU = Math.PI * 2, cl = C.cl;

  /* ═════════════════════════════ horários ═════════════════════════════ */
  const H = (hh, mm) => hh + mm / 60;
  const TURNO = (t, lista) => lista.map(([hh, mm, tipo]) => ({ h: H(hh, mm), tipo, turno: t }));
  const HORARIOS = {
    padrao: TURNO('manha', [[7, 0, 'entrada'], [7, 50, 'aula'], [8, 40, 'aula'], [9, 30, 'recreio'], [9, 50, 'fimRecreio'], [10, 40, 'aula'], [11, 30, 'saida']]).concat(TURNO('tarde', [[13, 0, 'entrada'], [13, 50, 'aula'], [14, 40, 'aula'], [15, 30, 'recreio'], [15, 50, 'fimRecreio'], [16, 40, 'aula'], [17, 30, 'saida']])),
    infantil: TURNO('manha', [[7, 30, 'entrada'], [9, 30, 'recreio'], [10, 0, 'fimRecreio'], [11, 30, 'saida']]).concat(TURNO('tarde', [[13, 0, 'entrada'], [15, 0, 'recreio'], [15, 30, 'fimRecreio'], [17, 0, 'saida']])),
    tecnica: null, rural: TURNO('manha', [[7, 0, 'entrada'], [9, 30, 'recreio'], [9, 50, 'fimRecreio'], [11, 30, 'saida']]),
  };
  HORARIOS.tecnica = HORARIOS.padrao.concat(TURNO('noite', [[19, 0, 'entrada'], [19, 45, 'aula'], [20, 30, 'recreio'], [20, 45, 'fimRecreio'], [21, 30, 'aula'], [22, 15, 'saida']]));
  const ROT_EV = { entrada: 'entrada', aula: 'troca de aula', recreio: 'recreio', fimRecreio: 'fim do recreio', saida: 'saída' }, ROT_TURNO = { manha: 'manhã', tarde: 'tarde', noite: 'noite' };

  /* ═════════════════════════════ tipos ═════════════════════════════ */
  const TIPOS = {
    'escola-infantil': { rot: 'Escola de educação infantil (EMEI/creche: solário, parquinho, mesas coletivas)', W: 48, D: 44, C: 27, R: 25, hp: 3.2, andares: 1, sinal: 'musical', horario: 'infantil', telhado: 'ceramico', parede: 0xfde68a, barra: 0xf59e0b, piso: 'grama', mobilia: 'grupos', cerca: 'gradil',
      montar(G) { G.bloco(3, 1, [5, 5, 5, 5, 5], 3, 'baixo', ['A']); G.zona(8, 1, 9, 25, 'X'); G.zona(11, 1, 18, 11, 'B'); G.zona(11, 14, 17, 25, 'Q'); G.bloco(19, 1, [4, 4, 4, 4], 2, 'baixo', ['D', 'W', 'R', 'D']); G.zona(20, 19, 23, 25, 'V'); G.put(8, 12, 'S'); G.put(10, 13, 'M'); G.linha(24, 7, 'GG'); G.linha(24, 19, 'ZZZZ'); } },
    'escola-fundamental': { rot: 'Escola de ensino fundamental (padrão FNDE 12 salas, quadra coberta, pátio coberto)', W: 72, D: 66, C: 40, R: 37, hp: 3.2, andares: 1, sinal: 'campainha', horario: 'padrao', telhado: 'ceramico', parede: 0xe5e7eb, barra: 0x1d4ed8, piso: 'concreto', mobilia: 'fileiras', cerca: 'gradil', quadraCoberta: true,
      montar(G) { G.zona(2, 2, 12, 25, 'Q'); G.bloco(14, 2, [4, 4, 4, 4, 4, 4], 3, 'baixo', ['A']); G.bloco(14, 28, [6, 3, 3], 3, 'baixo', ['R', 'W', 'W']); G.zona(19, 2, 23, 37, 'X'); G.bloco(24, 2, [4, 4, 4, 4, 4, 4], 3, 'cima', ['A']); G.bloco(24, 28, [6, 4], 3, 'cima', ['F', 'L']); G.bloco(30, 2, [4, 4, 4], 2, 'baixo', ['D', 'D', 'W']); G.zona(31, 18, 35, 33, 'V'); G.put(21, 14, 'S'); G.put(33, 36, 'M'); G.linha(36, 8, 'GG'); G.linha(36, 22, 'ZZZZZ'); } },
    'escola-vertical': { rot: 'Escola vertical urbana (3 pavimentos, quadra na cobertura)', W: 36, D: 44, C: 20, R: 24, hp: 3.4, andares: 3, sinal: 'sirene', horario: 'padrao', telhado: 'laje', parede: 0xf3f4f6, barra: 0x0f766e, piso: 'concreto', mobilia: 'fileiras', cerca: 'gradil', quadraTopo: true,
      montar(G, k) { G.bloco(2, 1, [4, 4, 4, 5], 3, 'baixo', k ? ['A'] : ['D', 'F', 'R', 'W']); G.bloco(9, 1, [4, 4, 4, 5], 3, 'cima', k ? ['A'] : ['L', 'D', 'R', 'W']); for (let r = 7; r <= 8; r++) { G.put(r, 1, '|'); G.put(r, 18, '|'); } G.zona(7, 14, 8, 17, 'E'); if (!k) { G.zona(15, 1, 19, 11, 'X'); G.zona(15, 13, 21, 18, 'V'); G.put(16, 6, 'S'); G.put(21, 3, 'M'); G.linha(23, 5, 'GG'); G.linha(23, 14, 'ZZZ'); } } },
    'escola-tecnica': { rot: 'Escola técnica de ensino médio (oficinas em shed, auditório, 3 turnos)', W: 92, D: 72, C: 51, R: 40, hp: 3.4, andares: 1, sinal: 'musical', horario: 'tecnica', telhado: 'laje', parede: 0xd6d3d1, barra: 0x9a3412, piso: 'concreto', mobilia: 'fileiras', cerca: 'gradil', quadraCoberta: true, shed: 'L',
      montar(G) { G.zona(1, 2, 10, 26, 'Q'); G.bloco(12, 2, [4, 4, 4, 4, 4, 4, 4, 4], 3, 'baixo', ['A']); G.bloco(12, 36, [6, 6], 3, 'baixo', ['W', 'R']); G.zona(17, 2, 20, 48, 'X'); G.bloco(21, 2, [8, 8, 8, 8], 4, 'cima', ['L']); G.bloco(21, 36, [12], 4, 'cima', ['T']); G.bloco(29, 2, [4, 4, 4, 4], 2, 'baixo', ['D', 'D', 'F', 'W']); G.zona(30, 20, 37, 48, 'V'); G.put(18, 25, 'S'); G.put(34, 15, 'M'); G.linha(39, 9, 'GG'); G.linha(39, 30, 'ZZZZZ'); } },
    'escola-rural': { rot: 'Escola rural multisseriada (sineta, cisterna, campo de terra, porteira)', W: 40, D: 36, C: 22, R: 20, hp: 3.0, andares: 1, sinal: 'sineta', horario: 'rural', telhado: 'ceramico', parede: 0xf5f5dc, barra: 0x166534, piso: 'grama', mobilia: 'multisseriada', cerca: 'madeira',
      montar(G) { G.bloco(4, 4, [5, 5, 3], 3, 'baixo', ['A', 'A', 'R']); G.zona(9, 4, 10, 17, 'X'); G.zona(12, 2, 17, 14, 'K'); G.put(10, 3, 'N'); G.put(12, 17, 'M'); G.put(3, 19, 'C'); G.linha(19, 8, 'GG'); G.linha(19, 15, 'ZZZ'); } },
  };

  /* ═════════════════════════════ grade ASCII modular ═════════════════════════════ */
  class GradeEscola {
    constructor(nc, nr) { this.C = nc; this.R = nr; this.g = Array.from({ length: nr }, () => Array(nc).fill('.')); }
    put(r, c, ch) { if (r >= 0 && r < this.R && c >= 0 && c < this.C) this.g[r][c] = ch; }
    linha(r, c, s) { for (let i = 0; i < s.length; i++) this.put(r, c + i, s[i]); }
    zona(r0, c0, r1, c1, ch) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.put(r, c, ch); }
    /** Módulo "fileira de salas": larguras em células entre paredes, prof = linhas internas, portas 'baixo' | 'cima' (o outro lado tem janelas). */
    bloco(r, c, larguras, prof, portas, marcas) {
      const parede = (rr, tipo) => {
        let xx = c; larguras.forEach((w) => { this.put(rr, xx, '+'); for (let k = 1; k < w; k++) this.put(rr, xx + k, '-'); if (tipo === 'porta') this.put(rr, xx + 1, 'p'); else if (w >= 4) { const n = w >= 8 ? 4 : w >= 6 ? 3 : 2, s = xx + 1 + Math.floor((w - 1 - n) / 2); for (let k = 0; k < n; k++) this.put(rr, s + k, 'j'); } xx += w; });
        this.put(rr, xx, '+');
      };
      parede(r, portas === 'cima' ? 'porta' : 'janela'); parede(r + prof + 1, portas === 'cima' ? 'janela' : 'porta');
      for (let rr = r + 1; rr <= r + prof; rr++) { let xx = c; larguras.forEach((w) => { this.put(rr, xx, '|'); xx += w; }); this.put(rr, xx, '|'); }
      let xx = c; larguras.forEach((w, i) => { this.put(r + 1 + Math.floor(prof / 2), xx + Math.floor(w / 2), marcas[i % marcas.length]); xx += w; });
    }
    linhas() { return this.g.map((l) => l.join('')); }
  }
  const ZONAS = 'XQVBKESMCNGZ', SALAS = 'ALDRWFT', BARREIRA = '+-|pjPJ';
  /** Texto da planta (sintaxe do ASCIIMapParser) — zonas e marcadores viram '.' no texto lido pelo parser (só paredes, portas e janelas). */
  function textoPlanta(t, W, D, grades) {
    const out = ['nome: ' + t.rot.split(' (')[0], 'altura_piso ' + t.hp];
    grades.forEach((G, k) => { out.push("'pavimento " + k + "' [0, " + (k * t.hp).toFixed(2) + ', 0]', 'grade [' + G.C + ' x ' + G.R + '] = [' + W.toFixed(2) + 'm x ' + D.toFixed(2) + 'm]', 'altura_parede ' + t.hp, 'espessura 0.2'); G.linhas().forEach((l) => out.push(l)); });
    out.push('legenda:', 'porta = porta largura 1.0', 'j = janela peitoril 1.1 altura 1.3');
    return out.join('\n');
  }
  const limpar = (txt) => txt.split('\n').map((l) => (/^(nome|altura|grade|espessura|legenda|porta|j =|')/.test(l) ? l : l.replace(new RegExp('[' + ZONAS + SALAS + ']', 'g'), '.'))).join('\n');
  /** Lê o texto com as rotinas do ASCIIMapParser (síncronas: estrutura → legenda → blocos) e devolve paredes/portas/janelas. */
  function lerComParser(txt) {
    const AP = window.ASCIIMapParser, TM = window.TextMapas; if (!AP || !TM || !window.Mapping) return null;
    try {
      const p = new AP(), av = new TM.Avisos('escola'), doc = p._estrutura(txt, av), map = Mapping.newMap({ nome: 'planta-escola' }), leg = p._legenda(doc, av);
      if (doc.H > 1) map.alturaPiso = doc.H; const ctx = { map, av, leg, H: map.alturaPiso || 3, avisados: {}, lajes: [] };
      doc.blocos.filter((b) => b.rows).forEach((b) => p._bloco(b, ctx)); return { map, avisos: av.lista || [] };
    } catch (e) { console.warn('[Escola] ASCIIMapParser', e); return null; }
  }
  const _cache = new Map();
  function layout(tipo, W, D) {
    const k = tipo + '|' + W.toFixed(2) + '|' + D.toFixed(2); if (_cache.has(k)) return _cache.get(k);
    const t = TIPOS[tipo], grades = []; for (let a = 0; a < t.andares; a++) { const G = new GradeEscola(t.C, t.R); t.montar(G, a); grades.push(G); }
    const texto = textoPlanta(t, W, D, grades), lido = lerComParser(limpar(texto)), cw = W / t.C, ch = D / t.R;
    const X = (c) => c * cw - (t.C - 1) * cw / 2, Z = (r) => r * ch - (t.R - 1) * ch / 2;
    const L = { t, W, D, cw, ch, X, Z, texto, grades, paredes: [], portas: [], janelas: [], zonas: {}, salas: [], hp: t.hp };
    if (lido) {
      const m = lido.map, ox = (t.C - 1) * cw / 2, oz = (t.R - 1) * ch / 2;
      (m.walls || []).forEach((w) => L.paredes.push({ id: w.id, x1: w.x1 - ox, z1: w.y1 - oz, x2: w.x2 - ox, z2: w.y2 - oz, piso: w.piso || 0, h: w.height || t.hp, esp: w.espessura || 0.2 }));
      (m.portas || []).forEach((d) => L.portas.push({ w: d.parentWallId, pos: d.posAoLongoDaParede, larg: d.largura || 1, alt: d.altura || 2.1 }));
      (m.janelas || []).forEach((j) => L.janelas.push({ w: j.parentWallId, pos: j.posAoLongoDaParede, larg: j.largura || 1.2, alt: j.altura || 1.3, peit: j.alturaPeitoril != null ? j.alturaPeitoril : 1.1 }));
      L.avisos = lido.avisos.length;
    }
    /* zonas (caixas envolventes por letra, no pavimento 0) */
    grades.forEach((G, a) => {
      for (let r = 0; r < G.R; r++) for (let c = 0; c < G.C; c++) { const chr = G.g[r][c]; if (ZONAS.indexOf(chr) < 0) continue; const key = a ? chr + a : chr; const z = L.zonas[key] || (L.zonas[key] = { r0: r, r1: r, c0: c, c1: c, n: 0, a }); z.r0 = Math.min(z.r0, r); z.r1 = Math.max(z.r1, r); z.c0 = Math.min(z.c0, c); z.c1 = Math.max(z.c1, c); z.n++; }
      /* salas: preenchimento a partir do marcador, limitado pelas paredes/portas/janelas */
      for (let r = 0; r < G.R; r++) for (let c = 0; c < G.C; c++) {
        const chr = G.g[r][c]; if (SALAS.indexOf(chr) < 0) continue; const vis = new Set([r + ',' + c]), fila = [[r, c]]; let r0 = r, r1 = r, c0 = c, c1 = c;
        while (fila.length && vis.size < 400) { const [rr, cc] = fila.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const nr = rr + dr, nc = cc + dc, kk = nr + ',' + nc; if (nr < 0 || nc < 0 || nr >= G.R || nc >= G.C || vis.has(kk) || BARREIRA.indexOf(G.g[nr][nc]) >= 0) return; vis.add(kk); fila.push([nr, nc]); r0 = Math.min(r0, nr); r1 = Math.max(r1, nr); c0 = Math.min(c0, nc); c1 = Math.max(c1, nc); }); }
        if (vis.size >= 400) continue;
        const janCima = G.g[r0 - 1] && G.g[r0 - 1].slice(c0, c1 + 1).some((x) => x === 'j');
        L.salas.push({ tipo: chr, piso: a, x0: X(c0) - cw + 0.12, x1: X(c1) + cw - 0.12, z0: Z(r0) - ch + 0.12, z1: Z(r1) + ch - 0.12, janelaNorte: janCima });   /* a parede fica no centro da célula vizinha: a sala vai até a face dela */
      }
    });
    Object.values(L.zonas).forEach((z) => { z.x0 = X(z.c0) - cw / 2; z.x1 = X(z.c1) + cw / 2; z.z0 = Z(z.r0) - ch / 2; z.z1 = Z(z.r1) + ch / 2; z.cx = (z.x0 + z.x1) / 2; z.cz = (z.z0 + z.z1) / 2; z.w = z.x1 - z.x0; z.d = z.z1 - z.z0; });
    /* blocos de prédio (paredes ligadas) por pavimento → caixas para pisos/telhados */
    L.predios = []; for (let a = 0; a < t.andares; a++) {
      const ws = L.paredes.filter((w) => w.piso === a), pai = ws.map((_, i) => i), raiz = (i) => (pai[i] === i ? i : (pai[i] = raiz(pai[i]))), toca = (p, q) => [[p.x1, p.z1], [p.x2, p.z2]].some(([x, z]) => [[q.x1, q.z1], [q.x2, q.z2]].some(([u, v]) => Math.hypot(x - u, z - v) < 0.3) || (x >= Math.min(q.x1, q.x2) - 0.2 && x <= Math.max(q.x1, q.x2) + 0.2 && z >= Math.min(q.z1, q.z2) - 0.2 && z <= Math.max(q.z1, q.z2) + 0.2));
      for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) if (toca(ws[i], ws[j]) || toca(ws[j], ws[i])) pai[raiz(i)] = raiz(j);
      const grp = new Map(); ws.forEach((w, i) => { const r = raiz(i); if (!grp.has(r)) grp.set(r, { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, piso: a }); const b = grp.get(r); b.x0 = Math.min(b.x0, w.x1, w.x2); b.x1 = Math.max(b.x1, w.x1, w.x2); b.z0 = Math.min(b.z0, w.z1, w.z2); b.z1 = Math.max(b.z1, w.z1, w.z2); });
      grp.forEach((b) => { if (b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1) { b.x0 -= 0.1; b.x1 += 0.1; b.z0 -= 0.1; b.z1 += 0.1; L.predios.push(b); } });
    }
    /* portões (última linha) */
    const ult = grades[0].g[t.R - 1]; L.portoes = []; ['G', 'Z'].forEach((chr) => { const cs = []; ult.forEach((x, c) => { if (x === chr) cs.push(c); }); if (cs.length) L.portoes.push({ tipo: chr === 'G' ? 'pedestre' : 'veiculos', x0: X(cs[0]) - cw / 2, x1: X(cs[cs.length - 1]) + cw / 2 }); });
    _cache.set(k, L); return L;
  }

  /* ═════════════════════════════ geometria auxiliar ═════════════════════════════ */
  function planoRep(T, w, h, ru, rv) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; }
  const matGrade = (K) => K.textura('escolaTex:grade', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1f2937'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); }, 128, 128, { transparent: true, alphaTest: 0.5, side: K.T.DoubleSide, metalness: 0.6, roughness: 0.4 });
  const matAlambrado = (K) => K.textura('escolaTex:alambrado', (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#9ca3af'; g.lineWidth = 3; for (let i = -h; i < w + h; i += 18) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, 128, 128, { transparent: true, alphaTest: 0.4, side: K.T.DoubleSide, metalness: 0.5, roughness: 0.5 });
  const matQuadra = (K, w, d, cor) => K.textura('escolaTex:quadra' + Math.round(w) + 'x' + Math.round(d) + (cor || ''), (g, W2, H2) => {
    g.fillStyle = cor || '#2f6f4f'; g.fillRect(0, 0, W2, H2); const sx = W2 / w, sz = H2 / d, ml = 1.2, cw2 = w - 2 * ml, cd = d - 2 * ml, X = (x) => (ml + x) * sx, Y = (z) => (ml + z) * sz;
    g.fillStyle = '#1e5a8a'; g.fillRect(X(0), Y(0), cw2 * sx, cd * sz);
    g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, 0.08 * sx); g.strokeRect(X(0), Y(0), cw2 * sx, cd * sz); g.beginPath(); g.moveTo(X(cw2 / 2), Y(0)); g.lineTo(X(cw2 / 2), Y(cd)); g.stroke(); g.beginPath(); g.arc(X(cw2 / 2), Y(cd / 2), 3 * sx, 0, TAU); g.stroke();
    [0, cw2].forEach((x0) => { const s = x0 ? -1 : 1; g.beginPath(); g.arc(X(x0), Y(cd / 2 - 1.5), Math.min(6, cd / 2.5) * sx, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? 0 : Math.PI, s < 0); g.lineTo(X(x0 + s * Math.min(6, cd / 2.5)), Y(cd / 2 + 1.5)); g.arc(X(x0), Y(cd / 2 + 1.5), Math.min(6, cd / 2.5) * sx, 0, 0); g.stroke(); });
    g.strokeStyle = '#facc15'; [0, cw2].forEach((x0) => { const s = x0 ? -1 : 1; g.strokeRect(Math.min(X(x0), X(x0 + s * 5.8)), Y(cd / 2 - 2.45), 5.8 * sx, 4.9 * sz); g.beginPath(); g.arc(X(x0 + s * 1.2), Y(cd / 2), Math.min(6.75, cd / 2.2) * sx, -Math.PI / 2, Math.PI / 2, s < 0); g.stroke(); });
    g.strokeStyle = '#ef4444'; [-3, 3].forEach((dx) => { g.beginPath(); g.moveTo(X(cw2 / 2 + dx), Y(Math.max(0, cd / 2 - 4.5))); g.lineTo(X(cw2 / 2 + dx), Y(Math.min(cd, cd / 2 + 4.5))); g.stroke(); });
  }, 512, Math.max(128, Math.round(512 * d / w)), { roughness: 0.7 });
  const matVagas = (K, w, d) => K.textura('escolaTex:vagas' + Math.round(w) + 'x' + Math.round(d), (g, W2, H2) => {
    g.fillStyle = '#3f3f46'; g.fillRect(0, 0, W2, H2); const sx = W2 / w, sz = H2 / d; g.strokeStyle = '#f5f5f5'; g.lineWidth = Math.max(2, 0.12 * sx);
    const fila = (z0, z1) => { for (let x = 0.6; x + 2.5 <= w - 0.4; x += 2.5) { g.beginPath(); g.moveTo(x * sx, z0 * sz); g.lineTo(x * sx, z1 * sz); g.stroke(); } };
    fila(0.2, Math.min(5, d / 2 - 0.5)); if (d > 12) fila(d - 5, d - 0.2);
    g.fillStyle = '#2563eb'; g.fillRect(0.7 * sx, 0.3 * sz, 2.3 * sx, Math.min(4.6, d / 2 - 0.8) * sz); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(1.6 * sx) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('♿', 1.85 * sx, 2.8 * sz);
  }, 512, Math.max(128, Math.round(512 * d / w)), { roughness: 0.9 });
  const matQuadroNegro = (K) => K.textura('escolaTex:quadro', (g, w, h) => { g.fillStyle = '#1f4d3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b5a2b'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '28px "Comic Sans MS", cursive'; g.fillText('Bom dia, turma!', 40, 60); g.font = '22px "Comic Sans MS", cursive'; g.fillText('Hoje: frações  ½ + ¼ = ¾', 40, 110); g.fillText('Leitura: pág. 42', 40, 150); }, 512, 200, { roughness: 0.85 });
  const matBandeira = (K) => K.textura('escolaTex:bandeira', (g, w, h) => { g.fillStyle = '#009c3b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(w * 0.08, h / 2); g.lineTo(w / 2, h * 0.08); g.lineTo(w * 0.92, h / 2); g.lineTo(w / 2, h * 0.92); g.closePath(); g.fill(); g.fillStyle = '#002776'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.24, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = h * 0.04; g.beginPath(); g.arc(w / 2, h * 0.9, h * 0.5, -2.3, -0.84); g.stroke(); }, 256, 180, { side: K.T.DoubleSide, roughness: 0.8 });

  /* ═════════════════════════════ exterior (montado pelo layout) ═════════════════════════════ */
  function exterior(P, c, tipo) {
    const K = c.K, T = P.T, L = layout(tipo, c.W, c.D), t = L.t, W = c.W, D = c.D, hp = t.hp;
    const mPar = K.pintado(t.parede), mBar = K.pintado(t.barra), mPiso = K.pintado(0xd6d3d1), vidro = K.vidro(0xa5c8dc, 0.35), grade = matGrade(K), concreto = K.pintado(0xb8b5ae), telha = K.pintado(0xb45309), laje = K.pintado(0xd4d4d8);
    /* terreno */
    P.add(planoRep(T, W, D, 1, 1), t.piso === 'grama' ? K.pintado(0x4d7c3a) : K.pintado(0xa8a29e), 0, 0.012, 0, { rx: -Math.PI / 2 });
    /* paredes (com vãos de porta e janela devolvidos pelo ASCIIMapParser) */
    L.paredes.forEach((w) => {
      const dx = w.x2 - w.x1, dz = w.z2 - w.z1, len = Math.hypot(dx, dz); if (len < 0.05) return; const ux = dx / len, uz = dz / len, ry = -Math.atan2(dz, dx), y0 = w.piso * hp, e = 0.2;
      const vaos = L.portas.filter((d) => d.w === w.id).map((d) => ({ a: d.pos - d.larg / 2, b: d.pos + d.larg / 2, porta: true, alt: Math.min(2.2, hp - 0.3) })).concat(L.janelas.filter((j) => j.w === w.id).map((j) => ({ a: j.pos - j.larg / 2, b: j.pos + j.larg / 2, peit: j.peit, alt: j.alt }))).sort((p, q) => p.a - q.a);
      const peca = (a, b, ya, yb, mat) => { const l = b - a; if (l < 0.02 || yb - ya < 0.02) return; const m = (a + b) / 2; P.caixa(l, yb - ya, e, w.x1 + ux * m, y0 + (ya + yb) / 2, w.z1 + uz * m, mat, { ry }); };
      const cheia = (a, b) => { peca(a, b, 0, 1.0, mBar); peca(a, b, 1.0, hp, mPar); };
      let s = 0; vaos.forEach((v) => {
        cheia(s, Math.max(s, v.a)); const m = (v.a + v.b) / 2, cx = w.x1 + ux * m, cz = w.z1 + uz * m;
        if (v.porta) { peca(v.a, v.b, v.alt, hp, mPar); P.caixa(0.05, v.alt, v.b - v.a - 0.06, cx + uz * (v.b - v.a) * 0.45 + ux * 0.0, y0 + v.alt / 2, cz - ux * (v.b - v.a) * 0.45, K.madeira(0x8a5a33), { ry: ry + Math.PI / 2 }); }
        else { peca(v.a, v.b, 0, v.peit, mBar); peca(v.a, v.b, v.peit + v.alt, hp, mPar); P.add(new T.PlaneGeometry(v.b - v.a, v.alt), vidro, cx, y0 + v.peit + v.alt / 2, cz, { ry }); P.add(planoRep(T, v.b - v.a, v.alt, (v.b - v.a) / 0.9, 1), grade, cx - uz * 0.13, y0 + v.peit + v.alt / 2, cz + ux * 0.13, { ry }); }   /* vidro + grade de proteção por fora */
        s = v.b;
      });
      cheia(s, len);
    });
    /* pisos das salas */
    L.salas.forEach((s) => P.caixa(s.x1 - s.x0 + 0.2, 0.04, s.z1 - s.z0 + 0.2, (s.x0 + s.x1) / 2, s.piso * hp + 0.03, (s.z0 + s.z1) / 2, s.tipo === 'W' ? K.pintado(0xe5e7eb) : mPiso));
    /* lajes entre pavimentos, cobertura e telhados */
    const furo = L.zonas.E;
    L.predios.forEach((b) => {
      const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, yTopo = (b.piso + 1) * hp;
      if (b.piso + 1 < t.andares) retMenos(b, furo ? { x0: furo.x0, x1: furo.x1, z0: furo.z0, z1: furo.z1 } : null).forEach((r) => P.caixa(r.x1 - r.x0, 0.2, r.z1 - r.z0, (r.x0 + r.x1) / 2, yTopo + 0.1, (r.z0 + r.z1) / 2, laje));
      else if (t.telhado === 'ceramico') { P.caixa(w + 0.2, 0.15, d + 0.2, cx, yTopo + 0.07, cz, laje); C.duasAguas(P, telha, cx, yTopo + 0.15, cz, w, d, Math.min(w, d) * 0.2, w >= d ? 'x' : 'z', 0.7); }
      else { P.caixa(w, 0.25, d, cx, yTopo + 0.12, cz, laje); [[w, 0.2, 0, -d / 2], [w, 0.2, 0, d / 2], [0.2, d, -w / 2, 0], [0.2, d, w / 2, 0]].forEach(([a, bb, ox, oz]) => P.caixa(a, 0.9, bb, cx + ox, yTopo + 0.7, cz + oz, mPar));   /* platibanda */
        if (t.shed) { const lab = L.salas.filter((s) => s.tipo === t.shed); if (lab.length && lab.some((s) => s.x0 >= b.x0 - 0.5 && s.x1 <= b.x1 + 0.5 && s.z0 >= b.z0 - 0.5 && s.z1 <= b.z1 + 0.5)) { const n = Math.max(2, Math.round(d / 4)), pz = d / n; for (let i = 0; i < n; i++) { const z0 = b.z0 + i * pz, s = new T.Shape(); s.moveTo(0, 0); s.lineTo(pz, 0); s.lineTo(pz, 2.0); s.lineTo(0, 0); const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(-Math.PI / 2); P.add(g, K.metal(0x9ca3af, 0.5), b.x1, yTopo + 0.25, z0); P.add(new T.PlaneGeometry(w, 1.9), vidro, cx, yTopo + 0.25 + 1.0, z0 + pz, {}); } } }
      }
    });
    /* escada (escola vertical): 2 lances por pavimento dentro da zona E */
    if (furo) for (let a = 0; a + 1 < t.andares; a++) { const lw = furo.d / 2 - 0.05, comp = furo.w - 1.4, y0 = a * hp, ym = y0 + hp / 2; C.escada(P, concreto, null, furo.x0 + comp / 2, furo.z0 + lw / 2, lw, comp, y0, ym, 'x', 1, false); P.caixa(1.42, 0.15, furo.d, furo.x1 - 0.71, ym - 0.07, furo.cz, concreto); C.escada(P, concreto, null, furo.x0 + comp / 2, furo.z1 - lw / 2, lw, comp, ym, y0 + hp, 'x', -1, false); }
    /* zonas */
    const Z = L.zonas;
    if (Z.X) { const z = Z.X, hc = 3.4; P.caixa(z.w, 0.08, z.d, z.cx, hc, z.cz, K.metal(0xd1d5db, 0.45)); for (let x = z.x0 + 0.3; x <= z.x1 - 0.2; x += 4.5) [z.z0 + 0.3, z.z1 - 0.3].forEach((zz) => P.cil(0.08, 0.08, hc, x, hc / 2, zz, K.metal(0x6b7280), { seg: 8 })); P.caixa(z.w, 0.05, z.d, z.cx, 0.025, z.cz, concreto); }
    if (Z.Q && !t.quadraTopo) quadra(P, K, Z.Q, 0.03, !!t.quadraCoberta, t.quadraCoberta ? null : true);
    if (t.quadraTopo && L.predios.length) { const b = L.predios.filter((x) => x.piso === t.andares - 1).sort((p, q) => (q.x1 - q.x0) * (q.z1 - q.z0) - (p.x1 - p.x0) * (p.z1 - p.z0))[0]; if (b) quadra(P, K, { x0: b.x0 + 0.4, x1: b.x1 - 0.4, z0: b.z0 + 0.4, z1: b.z1 - 0.4, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, w: b.x1 - b.x0 - 0.8, d: b.z1 - b.z0 - 0.8 }, t.andares * hp + 0.26, false, true); }
    if (Z.V) { P.add(new T.PlaneGeometry(Z.V.w, Z.V.d), matVagas(K, Z.V.w, Z.V.d), Z.V.cx, 0.022, Z.V.cz, { rx: -Math.PI / 2 }); for (let x = Z.V.x0 + 1.85; x <= Z.V.x1 - 1.2; x += 2.5) P.caixa(1.4, 0.12, 0.18, x, 0.08, Z.V.z0 + 4.4, concreto); }
    if (Z.B) parquinho(P, K, Z.B);
    if (Z.K) { P.add(new T.PlaneGeometry(Z.K.w, Z.K.d), K.pintado(0x9a6b42), Z.K.cx, 0.02, Z.K.cz, { rx: -Math.PI / 2 }); [Z.K.x0 + 0.6, Z.K.x1 - 0.6].forEach((x) => { [-1.5, 1.5].forEach((dz) => P.cil(0.06, 0.07, 2.0, x, 1.0, Z.K.cz + dz, K.madeira(0x7c5a3a), { seg: 6 })); P.cil(0.05, 0.05, 3.1, x, 2.0, Z.K.cz, K.madeira(0x7c5a3a), { seg: 6, rx: Math.PI / 2 }); }); }
    if (Z.M) { P.cil(0.06, 0.08, 9, Z.M.cx, 4.5, Z.M.cz, K.metal(0xd1d5db), { seg: 8 }); P.add(new T.PlaneGeometry(1.8, 1.26), matBandeira(K), Z.M.cx + 0.95, 8.2, Z.M.cz, {}); P.cil(0.4, 0.5, 0.4, Z.M.cx, 0.2, Z.M.cz, concreto, { seg: 10 }); }
    if (Z.C) { P.cil(1.6, 1.6, 1.6, Z.C.cx, 0.8, Z.C.cz, K.pintado(0xe7e5e4), { seg: 18 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => P.caixa(0.15, 5, 0.15, Z.C.cx + 3 + sx * 0.8, 2.5, Z.C.cz + sz * 0.8, K.madeira(0x6b4423))); P.caixa(1.9, 0.12, 1.9, Z.C.cx + 3, 5.04, Z.C.cz, K.madeira(0x6b4423)); P.cil(0.9, 0.9, 1.2, Z.C.cx + 3, 5.7, Z.C.cz, K.pintado(0x60a5fa), { seg: 14 }); }   /* [378ª] plataforma da caixa d'água (os quatro postes não a tocavam) */
    if (Z.N) { P.caixa(0.12, 2.4, 0.12, Z.N.cx, 1.2, Z.N.cz, K.madeira(0x6b4423)); P.caixa(0.7, 0.1, 0.1, Z.N.cx + 0.3, 2.4, Z.N.cz, K.madeira(0x6b4423)); }
    perimetro(P, K, L, W, D);
    return L;
  }
  /** retângulo b menos o furo h → até 4 retângulos */
  function retMenos(b, h) { if (!h || h.x1 <= b.x0 || h.x0 >= b.x1 || h.z1 <= b.z0 || h.z0 >= b.z1) return [b]; const out = [], x0 = Math.max(b.x0, h.x0), x1 = Math.min(b.x1, h.x1); if (h.z0 > b.z0) out.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: h.z0 }); if (h.z1 < b.z1) out.push({ x0: b.x0, x1: b.x1, z0: h.z1, z1: b.z1 }); const za = Math.max(b.z0, h.z0), zb = Math.min(b.z1, h.z1); if (x0 > b.x0) out.push({ x0: b.x0, x1: x0, z0: za, z1: zb }); if (x1 < b.x1) out.push({ x0: x1, x1: b.x1, z0: za, z1: zb }); return out.filter((r) => r.x1 - r.x0 > 0.05 && r.z1 - r.z0 > 0.05); }
  function quadra(P, K, z, y, coberta, alambrado) {
    const T = P.T, longoX = z.w >= z.d, w = longoX ? z.w : z.d, d = longoX ? z.d : z.w, ry = longoX ? 0 : Math.PI / 2, rot = (x, zz) => (longoX ? [z.cx + x, z.cz + zz] : [z.cx - zz, z.cz + x]);
    P.add(new T.PlaneGeometry(w, d), matQuadra(K, w, d), z.cx, y + 0.005, z.cz, { rx: -Math.PI / 2, rz: longoX ? 0 : Math.PI / 2 });
    const branco = K.pintado(0xf8fafc), ferro = K.metal(0x374151), cw2 = w - 2.4;
    [-1, 1].forEach((s) => {
      const gx = s * cw2 / 2; [-1.5, 1.5].forEach((dz) => { const [x, zz] = rot(gx, dz); P.cil(0.05, 0.05, 2, x, y + 1, zz, branco, { seg: 8 }); }); { const [x, zz] = rot(gx, 0); P.caixa(longoX ? 0.1 : 3.1, 0.1, longoX ? 3.1 : 0.1, x, y + 2, zz, branco); }   /* traves de futsal */
      const [bx, bz] = rot(gx + s * 0.8, 0); P.cil(0.08, 0.1, 3.4, bx, y + 1.7, bz, ferro, { seg: 8 }); const [tx, tz] = rot(gx - s * 0.4, 0); P.caixa(longoX ? 0.05 : 1.8, 1.05, longoX ? 1.8 : 0.05, tx, y + 3.4, tz, K.pintado(0xf1f5f9)); P.caixa(longoX ? 1.22 : 0.1, 0.1, longoX ? 0.1 : 1.22, (bx + tx) / 2, y + 3.3, (bz + tz) / 2, ferro); { const [sx, sz] = rot(gx - s * 0.42, 0); P.caixa(0.08, 0.04, 0.08, sx, y + 3.05, sz, K.metal(0xea580c)); }   /* [378ª] braço do poste até a tabela e suporte do aro */ const [ax, az] = rot(gx - s * 0.65, 0); P.toro(0.23, 0.015, ax, y + 3.05, az, K.metal(0xea580c), { rx: Math.PI / 2, seg: 16 });   /* tabelas de basquete */
    });
    [-1, 1].forEach((s) => { const [x, zz] = rot(0, s * (d / 2 - 0.9)); P.cil(0.05, 0.05, 2.43, x, y + 1.21, zz, ferro, { seg: 8 }); }); { const [x, zz] = rot(0, 0); P.caixa(longoX ? 0.02 : d - 1.8, 0.9, longoX ? d - 1.8 : 0.02, x, y + 1.98, zz, K.textura('escolaTex:rede', (g, W2, H2) => { g.clearRect(0, 0, W2, H2); g.strokeStyle = '#e5e7eb'; g.lineWidth = 2; for (let i = 0; i < W2; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H2); g.stroke(); } for (let j = 0; j < H2; j += 10) { g.beginPath(); g.moveTo(0, j); g.lineTo(W2, j); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, 0, W2, 8); }, 128, 64, { transparent: true, alphaTest: 0.4, side: T.DoubleSide })); }   /* rede de vôlei */
    if (coberta) {
      /* [378ª] cobertura em arco: 57° de abertura, beiral em cima dos pilares e um arco metálico por par de pilares. Antes a casca saía deitada de lado (uma
         parede curva que descia 11,5 m abaixo do chão) e a quadra "coberta" ficava sem teto. */
      const hC = 7.5, al = 0.5, meia = d / 2 + 1, R = meia / Math.sin(al), yA = y + hC - 1.4 - R * Math.cos(al), gC = new T.CylinderGeometry(R, R, w + 1, 24, 1, true, -al, 2 * al); gC.rotateZ(Math.PI / 2); gC.rotateX(-Math.PI / 2); if (!longoX) gC.rotateY(Math.PI / 2);
      const telha = K.metal(0xcbd5e1, 0.45), telhaV = K.wf || !telha.clone ? telha : Object.assign(telha.clone(), { side: T.DoubleSide }); P.add(gC, telhaV, z.cx, yA, z.cz, {});
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 5) P.tubo(Array.from({ length: 11 }, (_, i) => { const a = al * (i / 5 - 1), [px, pz] = rot(x, (R - 0.09) * Math.sin(a)); return [px, yA + (R - 0.09) * Math.cos(a), pz]; }), 0.08, K.metal(0x475569), { seg: 6 });
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 5) [-1, 1].forEach((s) => { const [px, pz] = rot(x, s * (d / 2 + 0.6)); P.caixa(0.3, hC - 1.2, 0.3, px, y + (hC - 1.2) / 2, pz, K.metal(0x475569)); }); for (let k = 0; k < 3; k++) { const [px, pz] = rot(0, -(d / 2 + 0.2 + k * 0.45)); P.caixa(longoX ? w * 0.8 : 0.45, 0.4 * (k + 1), longoX ? 0.45 : w * 0.8, px, y + 0.2 * (k + 1), pz, K.pintado(0x94a3b8)); } }   /* cobertura em arco + arquibancada */
    if (alambrado) { const al = matAlambrado(K), hA = 3; [[w, 0, -d / 2], [w, 0, d / 2], [d, Math.PI / 2, -w / 2], [d, Math.PI / 2, w / 2]].forEach(([l, r, ox, oz]) => { const [px, pz] = r ? rot(oz, 0) : rot(0, oz); void ox; P.add(planoRep(T, l, hA, l / 1.2, hA / 1.2), al, px, y + hA / 2, pz, { ry: r + ry }); }); }
  }
  function parquinho(P, K, z) {
    const T = P.T; P.add(new T.PlaneGeometry(z.w, z.d), K.pintado(0xe7c48f), z.cx, 0.022, z.cz, { rx: -Math.PI / 2 });
    const az = K.pintado(0x2563eb), vm = K.pintado(0xdc2626), am = K.pintado(0xfacc15), vd = K.pintado(0x16a34a), x0 = z.x0, zz = z.z0;
    /* escorregador */ C.escada(P, az, null, x0 + 2, zz + 2.2, 0.6, 1.4, 0, 1.5, 'z', 1, false); P.caixa(0.9, 0.08, 0.9, x0 + 2, 1.5, zz + 3.3, am); { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(2.6, -1.45); s.lineTo(2.6, -1.4); s.lineTo(0, 0.05); const g = new T.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }); g.translate(0, 0, -0.275); g.rotateY(-Math.PI / 2); P.add(g, vm, x0 + 2, 1.5, zz + 3.75); }
    /* balanço (pórtico em A) */ const bx = x0 + 5.5, bz = zz + 2.5; [-1.5, 1.5].forEach((dx) => { [-0.75, 0.75].forEach((dz) => P.tubo([[bx + dx, 0, bz + dz], [bx + dx, 2.35, bz]], 0.05, vd, { seg: 6 })); }); P.cil(0.05, 0.05, 3.2, bx, 2.35, bz, vd, { seg: 6, rz: Math.PI / 2 }); [-0.75, 0.75].forEach((dx) => { [-0.2, 0.2].forEach((q) => P.cil(0.008, 0.008, 1.88, bx + dx + q, 1.4, bz, K.metal(0x9aa0a6, 0.4), { seg: 4 })); P.caixa(0.48, 0.03, 0.2, bx + dx, 0.45, bz, am); });   /* [378ª] as pernas abriam para cima (não chegavam à travessa) e faltavam os balanços */
    /* gangorra */ P.caixa(3, 0.08, 0.3, x0 + 2.5, 0.45, zz + z.d - 2, am, { rz: 0.15 }); P.caixa(0.3, 0.45, 0.3, x0 + 2.5, 0.22, zz + z.d - 2, az);
    /* gira-gira */ P.cil(1.1, 1.1, 0.08, x0 + z.w - 2.5, 0.45, zz + z.d - 2.5, vm, { seg: 20 }); P.cil(0.05, 0.05, 1.2, x0 + z.w - 2.5, 0.6, zz + z.d - 2.5, am, { seg: 6 });
    /* tanque de areia */ P.caixa(2.6, 0.25, 2.6, x0 + z.w - 2.4, 0.12, zz + 2, K.madeira(0xa16207)); P.caixa(2.3, 0.2, 2.3, x0 + z.w - 2.4, 0.15, zz + 2, K.pintado(0xf5deb3));
  }
  function perimetro(P, K, L, W, D) {
    const t = L.t, T = P.T, gr = matGrade(K), muro = K.pintado(t.parede), barra = K.pintado(t.barra), mad = K.madeira(0x7c5a3a);
    const lado = (x1, z1, x2, z2, frente) => {
      const len = Math.hypot(x2 - x1, z2 - z1), ry = -Math.atan2(z2 - z1, x2 - x1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2; if (len < 0.1) return;
      if (t.cerca === 'madeira') { const n = Math.max(1, Math.round(len / 2.5)); for (let i = 0; i <= n; i++) { const f = i / n; P.cil(0.06, 0.07, 1.4, x1 + (x2 - x1) * f, 0.7, z1 + (z2 - z1) * f, mad, { seg: 6 }); } [0.4, 0.8, 1.2].forEach((y) => P.caixa(len, 0.06, 0.03, mx, y, mz, mad, { ry })); return; }
      if (frente) { P.caixa(len, 0.6, 0.25, mx, 0.3, mz, barra, { ry }); P.add(planoRep(T, len, 1.8, len / 0.9, 1), gr, mx, 1.5, mz, { ry }); const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const f = i / n; P.caixa(0.3, 2.5, 0.3, x1 + (x2 - x1) * f, 1.25, z1 + (z2 - z1) * f, barra); } }
      else { P.caixa(len, 2.2, 0.2, mx, 1.1, mz, muro, { ry }); P.caixa(len, 0.08, 0.3, mx, 2.22, mz, barra, { ry }); }
    };
    const hw = W / 2, hd = D / 2; lado(-hw, -hd, hw, -hd); lado(-hw, -hd, -hw, hd); lado(hw, -hd, hw, hd);
    let x = -hw; L.portoes.slice().sort((a, b) => a.x0 - b.x0).forEach((g) => { lado(x, hd, g.x0, hd, true); x = g.x1; }); lado(x, hd, hw, hd, true);
  }

  /* ═════════════════════════════ portões, sirene e alunos (partes vivas) ═════════════════════════════ */
  const RT = new Map();
  function montarVivo(R) {
    const T = R.T, K = OD.kit(R.eng, false), L = R.L, t = L.t, g = new T.Group(); g.name = 'escolaGrupo:vivo'; R.g.add(g); const hd = R.D / 2;
    R.portoes = L.portoes.map((p) => {
      const larg = p.x1 - p.x0, pg = new T.Group(); g.add(pg);
      if (t.cerca === 'madeira') { const mad = K.madeira(0x8b6b45); pg.position.set(p.x0, 0, hd); for (let k = 0; k < 4; k++) { const m = new T.Mesh(new (T.BoxGeometry)(larg, 0.08, 0.05), mad); m.position.set(larg / 2, 0.3 + k * 0.32, 0); pg.add(m); } const dg = new T.Mesh(new (T.BoxGeometry)(Math.hypot(larg, 1), 0.08, 0.05), mad); dg.position.set(larg / 2, 0.75, 0); dg.rotation.z = Math.atan2(1, larg); pg.add(dg); return { p, g: pg, k: 0, alvo: 0, tipo: 'gira', larg }; }
      const gr = matGrade(K), fr = K.metal(0x1f2937, 0.4), h = 2.1, m = new T.Mesh(planoRep(T, larg - 0.1, h, (larg - 0.1) / 0.9, 1), gr); m.position.set(larg / 2, h / 2 + 0.05, 0); pg.add(m);
      [[larg, 0.06, larg / 2, h + 0.05], [larg, 0.06, larg / 2, 0.08], [0.06, h, 0.03, h / 2 + 0.05], [0.06, h, larg - 0.03, h / 2 + 0.05]].forEach(([a, b, x, y]) => { const q = new T.Mesh(new (T.BoxGeometry)(a, b, 0.06), fr); q.position.set(x, y, 0); pg.add(q); });
      pg.position.set(p.x0, 0, hd); if (p.tipo === 'veiculos') { const trilho = new T.Mesh(new (T.BoxGeometry)(larg * 2, 0.04, 0.08), fr); trilho.position.set(p.x0, 0.02, hd); g.add(trilho); }
      return { p, g: pg, k: 0, alvo: 0, tipo: p.tipo === 'veiculos' ? 'corre' : 'gira', larg };
    });
    /* sirene (de teto, sob a cobertura do pátio / na parede) */
    const zs = L.zonas.S || L.zonas.N; R.posSirene = zs ? [zs.cx, t.sinal === 'sineta' ? 2.4 : 3.2, zs.cz] : [0, 3, 0];
    if (t.sinal === 'sineta') { const s = new T.Group(); s.position.set(zs.cx + 0.55, 2.3, zs.cz); g.add(s); const b = new T.Mesh(new (T.CylinderGeometry)(0.07, 0.13, 0.18, 14, 1, true), K.metal(0xb8860b, 0.3)); b.position.y = -0.1; s.add(b); R.sineta = s; }
    else { const s = new T.Group(); s.position.set(...R.posSirene); g.add(s); const corpo = new T.Mesh(new (T.CylinderGeometry)(0.14, 0.2, 0.22, 16), K.pintado(0xb91c1c)); corpo.position.y = -0.12; s.add(corpo); const haste = new T.Mesh(new (T.CylinderGeometry)(0.03, 0.03, 0.4, 8), K.pintado(0x9ca3af)); haste.position.y = 0.19; s.add(haste);   /* [378ª] haste até o teto */ const luz = new T.Mesh(new (T.SphereGeometry)(0.06, 10, 8), new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2020, emissiveIntensity: 0 })); luz.position.y = -0.26; s.add(luz); R.luzSirene = luz; R.matsVivo.push(luz.material); }
    R.vivo = g;
  }
  function animarPortoes(R, dt) {
    const T0 = (R.obj.escola || {}).portoes || {}, auto = T0.auto !== false, h = C.horaOuRelogio(), ev = (R.sch && R.sch.lista) || [];
    const janela = ev.some((e) => (e.tipo === 'entrada' || e.tipo === 'saida') && h >= e.h - 0.25 && h <= e.h + 0.25);
    let mudou = false;
    R.portoes.forEach((p) => {
      const aberto = auto ? janela : !!T0[p.p.tipo]; p.alvo = aberto ? 1 : 0; if (p.k !== p.alvo) { p.k += Math.sign(p.alvo - p.k) * Math.min(Math.abs(p.alvo - p.k), dt * 0.6); mudou = true; }
      if (p.tipo === 'corre') p.g.position.x = p.p.x0 - p.larg * p.k * 0.98; else p.g.rotation.y = -1.45 * p.k;
    });
    const fech = R.portoes.filter((p) => p.k < 0.95).map((p) => [p.p.x0, R.D / 2, p.p.x1, R.D / 2, 0, 2.2, 0.2]), sig = fech.length + ':' + fech.map((x) => x[0].toFixed(1)).join();
    if (sig !== R._sigPort) { R._sigPort = sig; if (window.Estruturas) Estruturas.extra(R.obj, 'portoes', fech.length ? { paredes: fech } : null); }
    return mudou;
  }

  /* ═════════════════════════════ SIRENE (ouvinte do TimeManager) ═════════════════════════════ */
  class SireneEscolar {
    /** dono: { obj, posMundo() → Vector3, raio (m), tipoSinal, horario } */
    constructor(dono) { this.d = dono; this.lista = HORARIOS[dono.horario] || HORARIOS.padrao; this.ultimo = null; this.tocando = 0; this.eventos = []; }
    /** chamado a cada 'onTick' do TimeManager (e a cada quadro): dispara os horários cruzados desde a última hora vista */
    tick(h) {
      if (h == null || !isFinite(h)) return; const u = this.ultimo; this.ultimo = h; if (u == null) return;
      let dif = h - u; if (dif < 0) dif += 24; if (dif <= 0 || dif > 0.5) return;   /* salto grande (mudança manual da hora): não toca nada */
      this.lista.forEach((e) => { const passou = u <= h ? (e.h > u && e.h <= h) : (e.h > u || e.h <= h); if (passou) this.disparar(e); });
    }
    disparar(e) {
      this.eventos.push({ e, t: Date.now() }); if (this.eventos.length > 20) this.eventos.shift(); this.tocar(); const d = this.d;
      try { if (window.TimeManager && TimeManager.emit) TimeManager.emit('onSchoolBell', { id: d.obj.id, evento: e.tipo, turno: e.turno, hora: e.h }); } catch (er) { /* ignora */ }
      if (d.aoDisparar) d.aoDisparar(e);
    }
    /** som procedural contínuo (OscillatorNode) pelo UnifiedAudioManager, com distância de referência = raio do lote */
    tocar() {
      const d = this.d, p = d.posMundo(), tipo = d.tipoSinal, mud = d.obj.escola && d.obj.escola.mudo; this.tocando = performance.now();
      if (mud || !p) return;
      this.durLig = tipo === 'sirene' ? 6 : tipo === 'campainha' ? 4 : 4.5;
      const gen = tipo === 'sirene' ? (ctx, dest) => C.sirene(ctx, dest, 6) : tipo === 'musical' ? (ctx, dest) => C.sinalMusical(ctx, dest) : tipo === 'sineta' ? (ctx, dest) => { let tt = 0; for (let k = 0; k < 10; k++) { const t0 = k * 0.28; setTimeout(() => { try { C.sino(ctx, dest, 1180, 0.55, 0.9); } catch (er) { /* ignora */ } }, t0 * 1000); tt = t0; } return tt + 1.2; } : (ctx, dest) => C.campainha(ctx, dest, 4);
      C.tocarEm(p, gen, { cat: 'alarmes', ref: Math.max(12, d.raio || 30), rolloff: 1.0, vol: 0.9 });
    }
    proximo(h) { const l = this.lista.slice().sort((a, b) => a.h - b.h); return l.find((e) => e.h > h) || l[0]; }
  }
  let _ouvinte = null;
  function ligarRelogio() { const T = window.TimeManager; if (_ouvinte || !T || !T.on) return; _ouvinte = T.on('onTick', (d) => { const h = d && d.hora != null ? d.hora : C.horaOuRelogio(); RT.forEach((R) => { if (R.sch) R.sch.tick(h); }); SIRENES.forEach((S) => S.sch.tick(h)); }); }
  /** turno: entrada → em andamento; saída → concluído (gravado no objeto: activeState → IndexedDB em lote) */
  function registrarTurno(R, e) {
    const dia = (() => { try { return window.TimeManager.diaDoAno(); } catch (er) { return 0; } })(), es = R.obj.escola || {}, tur = Object.assign({}, es.turnos && es.turnos.dia === dia ? es.turnos : { dia });
    if (e.tipo === 'entrada') tur[e.turno] = 'em andamento'; else if (e.tipo === 'saida') tur[e.turno] = 'concluído'; else if (!tur[e.turno]) tur[e.turno] = 'em andamento';
    gravar(R, { turnos: tur, ultimoSinal: { tipo: e.tipo, turno: e.turno, h: e.h } });
  }
  function gravar(R, patch) { const v = Object.assign({}, R.obj.escola || {}, patch); R.obj.escola = v; try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { escola: v }); } catch (er) { /* ignora */ } }

  /* ═════════════════════════════ interior (mobília) ═════════════════════════════ */
  /** carteira (mesa + cadeira) como InstancedMesh por material */
  function instancias(T, K, g, montar, mats4, nome) {
    if (!mats4.length) return; const Q = new OD.Pecas(T, K); montar(Q); const tmp = new T.Group(); Q.finalizar(tmp);
    tmp.children.forEach((m) => { const im = new T.InstancedMesh(m.geometry, m.material, mats4.length); mats4.forEach((M, i) => im.setMatrixAt(i, M)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = nome; im.castShadow = false; im.receiveShadow = true; g.add(im); });
  }
  function montarInterior(R) {
    const T = R.T, K = OD.kit(R.eng, false), L = R.L, t = L.t, g = new T.Group(); g.name = 'escolaGrupo:interior'; R.g.add(g); const P = new OD.Pecas(T, K), hp = t.hp, mats = [];
    const m4 = (x, y, z, ry, s) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s || 1, s || 1, s || 1));
    const mesas = [], cadeiras = [], grupos = [], cadInf = [], quadro = matQuadroNegro(K), lum = K.emissor(0xfffbeb, 1.3);
    L.salas.forEach((s) => {
      const y = s.piso * hp + 0.05, w = s.x1 - s.x0, d = s.z1 - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      [-0.25, 0.25].forEach((f) => P.caixa(Math.min(1.2, w * 0.4), 0.04, 0.3, cx + f * w, (s.piso + 1) * hp - 0.04, cz, lum));
      if (s.tipo === 'A') {
        const f = s.janelaNorte ? 1 : -1, xq = f > 0 ? s.x1 : s.x0;   /* alunos olham para +x (janelas à esquerda, ao norte) ou −x */
        P.caixa(0.11, 1.28, Math.min(3.6, d - 1) + 0.08, xq, y + 1.5, cz, K.madeira(0x6b4423)); P.add(new T.PlaneGeometry(Math.min(3.6, d - 1), 1.2), quadro, xq - f * 0.058, y + 1.5, cz, { ry: f > 0 ? -Math.PI / 2 : Math.PI / 2 });   /* [378ª] moldura presa à parede (o quadro pairava 8 cm na frente dela) */ P.caixa(1.2, 0.05, 0.6, xq - f * 1.2, y + 0.75, cz + d * 0.25, K.madeira(0x8a5a33)); P.caixa(1.1, 0.7, 0.05, xq - f * 1.2, y + 0.38, cz + d * 0.25 + 0.27, K.madeira(0x6b4423));
        if (t.mobilia === 'grupos') { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const gx = s.x0 + w * (0.3 + i * 0.35) - f * 0.3, gz = s.z0 + d * (0.3 + j * 0.4); grupos.push(m4(gx, y, gz)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cadInf.push(m4(gx + Math.cos(a) * 0.75, y, gz + Math.sin(a) * 0.75, -a - Math.PI / 2, 0.75)); } } }
        else { const filas = t.mobilia === 'multisseriada' ? 3 : Math.max(3, Math.floor((d - 1.2) / 1.05)), cols = Math.max(3, Math.floor((w - 2.6) / 0.85)); for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) { const gx = (f > 0 ? xq - 2.3 - i * 0.85 : xq + 2.3 + i * 0.85), gz = s.z0 + 0.8 + j * ((d - 1.6) / Math.max(1, filas - 1)) + (t.mobilia === 'multisseriada' && j === 1 ? 0.6 : 0); mesas.push(m4(gx, y, gz, f > 0 ? Math.PI / 2 : -Math.PI / 2)); cadeiras.push(m4(gx - f * 0.42, y, gz, f > 0 ? Math.PI / 2 : -Math.PI / 2)); } }
      } else if (s.tipo === 'L') { for (let x = s.x0 + 1.2; x < s.x1 - 1; x += 2.4) { P.caixa(1.8, 0.9, 0.8, x, y + 0.45, s.z0 + 0.6, K.pintado(0x6b7280)); P.caixa(1.8, 0.05, 0.8, x, y + 0.92, s.z0 + 0.6, K.madeira(0x9a6b3f)); P.caixa(0.5, 0.35, 0.3, x, y + 1.1, s.z0 + 0.5, K.plastico(0x1f2937)); } for (let x = s.x0 + 1.8; x < s.x1 - 1.5; x += 3) { P.caixa(1.4, 1.1, 0.7, x, y + 0.55, cz + 0.6, K.pintado(0x1d4ed8)); P.cil(0.12, 0.12, 0.6, x, y + 1.2, cz + 0.6, K.metal(0x9ca3af), { seg: 10, rz: Math.PI / 2 }); } }
      else if (s.tipo === 'R') { for (let x = s.x0 + 1.2; x < s.x1 - 0.8; x += 2.2) for (let z = s.z0 + 1.2; z < s.z1 - 0.8; z += 2.2) { P.caixa(1.8, 0.05, 0.8, x, y + 0.75, z, K.pintado(0xf8fafc)); P.caixa(0.1, 0.72, 0.1, x, y + 0.36, z, K.metal(0x6b7280)); [-0.65, 0.65].forEach((dz) => { P.caixa(1.8, 0.05, 0.3, x, y + 0.45, z + dz, K.pintado(0x93c5fd)); [-0.7, 0.7].forEach((dx) => P.caixa(0.05, 0.43, 0.24, x + dx, y + 0.215, z + dz, K.metal(0x6b7280))); }); }   /* [378ª] pés dos bancos */ P.caixa(w - 1, 0.9, 0.6, cx, y + 0.45, s.z0 + 0.35, K.metal(0xd1d5db, 0.3)); }
      else if (s.tipo === 'W') { for (let x = s.x0 + 0.6; x < s.x1 - 0.4; x += 1.1) { P.caixa(0.05, 1.9, 1.3, x, y + 1.0, s.z0 + 0.7, K.pintado(0x93c5fd)); if (x + 0.8 < s.x1) /* [378ª] o último vaso atravessava a parede do banheiro */ P.caixa(0.4, 0.42, 0.55, x + 0.5, y + 0.21, s.z0 + 0.4, K.pintado(0xf8fafc)); } P.caixa(w * 0.6, 0.85, 0.5, cx, y + 0.42, s.z1 - 0.3, K.pintado(0xe5e7eb)); }
      else if (s.tipo === 'F') { for (let x = s.x0 + 0.6; x < s.x1 - 0.5; x += 1.0) P.caixa(0.9, 2.0, 0.35, x, y + 1.0, s.z0 + 0.25, K.madeira(0x7c4a1e)); for (let i = 0; i < 2; i++) { const xm = cx + (i - 0.5) * 2.4; P.caixa(1.6, 0.05, 0.9, xm, y + 0.75, cz + 0.5, K.madeira(0x9a6b3f)); [-0.68, 0.68].forEach((dx) => P.caixa(0.05, 0.73, 0.75, xm + dx, y + 0.365, cz + 0.5, K.madeira(0x7c4a1e))); } }   /* [378ª] as mesas da biblioteca e da administração eram só o tampo, no ar */
      else if (s.tipo === 'T') { const n = Math.floor((d - 3) / 0.9); /* [378ª] plateia em degraus, mais alta no fundo (as fileiras subiam para o lado do palco e sem piso embaixo) */ for (let i = 0; i < n; i++) { const hy = (n - 1 - i) * 0.15, zf = s.z0 + 1.2 + i * 0.9; if (hy > 0) P.caixa(w - 0.4, hy, i ? 0.9 : 1.5, cx, y + hy / 2, i ? zf : zf - 0.3, K.pintado(0x9c8f80)); for (let x = s.x0 + 1; x < s.x1 - 1; x += 0.6) cadeiras.push(m4(x, y + hy, zf, Math.PI)); } P.caixa(w - 0.4, 0.6, 2.2, cx, y + 0.3, s.z1 - 1.2, K.madeira(0x5b3a1f)); P.add(new T.PlaneGeometry(w * 0.6, 2.4), K.emissor(0xdbeafe, 0.9), cx, y + 2.2, s.z1 - 0.12, { ry: Math.PI }); }
      else if (s.tipo === 'D') { P.caixa(1.4, 0.05, 0.7, cx, y + 0.75, cz, K.madeira(0x7c4a1e)); [-0.6, 0.6].forEach((dx) => P.caixa(0.05, 0.73, 0.6, cx + dx, y + 0.365, cz, K.madeira(0x6b4423))); P.caixa(0.5, 0.35, 0.05, cx, y + 0.95, cz - 0.2, K.plastico(0x111827)); P.caixa(0.9, 1.9, 0.45, s.x0 + 0.6, y + 0.95, s.z0 + 0.3, K.pintado(0x9ca3af)); }
    });
    P.finalizar(g);
    const metal = t.barra, tampoCor = 0xd9b98c;
    instancias(T, K, g, (Q) => { Q.caixa(0.6, 0.03, 0.45, 0, 0.71, 0, K.madeira(tampoCor)); [[-0.27, -0.19], [0.27, -0.19], [-0.27, 0.19], [0.27, 0.19]].forEach(([x, z]) => Q.cil(0.012, 0.012, 0.7, x, 0.35, z, K.pintado(metal), { seg: 5 })); Q.caixa(0.5, 0.02, 0.32, 0, 0.55, 0.0, K.pintado(metal)); }, mesas, 'escolaGrupo:mesas');
    instancias(T, K, g, (Q) => { Q.caixa(0.4, 0.03, 0.4, 0, 0.43, 0, K.madeira(tampoCor)); Q.caixa(0.4, 0.28, 0.03, 0, 0.7, 0.19, K.madeira(tampoCor)); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([x, z]) => Q.cil(0.011, 0.011, 0.43, x, 0.21, z, K.pintado(metal), { seg: 5 })); }, cadeiras, 'escolaGrupo:cadeiras');
    instancias(T, K, g, (Q) => { Q.cil(0.6, 0.6, 0.04, 0, 0.55, 0, K.pintado(0xf472b6), { seg: 6 }); Q.cil(0.05, 0.05, 0.53, 0, 0.27, 0, K.metal(0x6b7280), { seg: 6 }); }, grupos, 'escolaGrupo:mesas-coletivas');
    instancias(T, K, g, (Q) => { Q.caixa(0.38, 0.03, 0.38, 0, 0.42, 0, K.pintado(0x60a5fa)); Q.caixa(0.38, 0.28, 0.03, 0, 0.62, 0.18, K.pintado(0xfacc15)); Q.cil(0.02, 0.02, 0.42, 0, 0.21, 0, K.metal(0x6b7280), { seg: 5 }); }, cadInf, 'escolaGrupo:cadeirinhas');
    R.nCarteiras = mesas.length + grupos.length;
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null);
    return { g, mats };
  }
  /* alunos no recreio */
  function alunos(R, dt, ativo) {
    const z = R.L.zonas.X || R.L.zonas.Q || R.L.zonas.K || R.L.zonas.B; if (!z) return;
    if (ativo && !R.turma) { R.turma = C.multidao(R.T, R.g, 10, { escala: [0.62, 0.68, 0.58], cores: [0xffffff, 0x1d4ed8, 0xdc2626, 0xffffff, 0x16a34a, 0xf59e0b], vel: 1.3 }); R.turma.lista.forEach((r) => { r.g.position.set(z.x0 + Math.random() * z.w, 0.05, z.z0 + Math.random() * z.d); }); }
    if (!ativo && R.turma) { R.turma.dispose(); R.turma = null; }
    if (!R.turma) return; R.turma.lista.forEach((r) => { if (!r.alvo && Math.random() < dt * 0.4) R.turma.ir(r, z.x0 + 0.5 + Math.random() * (z.w - 1), z.z0 + 0.5 + Math.random() * (z.d - 1), null, null, Math.random() < 0.3 ? 'acenar' : 'parado'); }); R.turma.passo(dt);
  }

  /* ═════════════════════════════ quadro ═════════════════════════════ */
  function dentroLote(R, p, m) { return Math.abs(p.x) < R.W / 2 + m && Math.abs(p.z) < R.D / 2 + m && p.y < R.L.t.andares * R.L.t.hp + 8; }
  function quadro(dt0, view) {
    ligarRelogio(); if (!RT.size && !SIRENES.size) return; const agora = performance.now(), dt = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; C.vistoDeLonge(view);
    const h = C.horaOuRelogio();
    SIRENES.forEach((S, id) => { if (!S.g.parent) { SIRENES.delete(id); return; } S.sch.tick(h); const lig = agora - S.sch.tocando < (S.sch.durLig || 5) * 1000 && S.sch.tocando > 0; if (S.luz) S.luz.material.emissiveIntensity = lig ? (Math.sin(agora / 90) > 0 ? 2 : 0.2) : 0;
      /* [363ª G] rotor com a mesma inércia do som (sobe com τ = 1 s, desce com τ = 1,6 s) */
      if (S.rotor) { S.w += ((lig ? 1 : 0) - S.w) * (1 - Math.exp(-dt / (lig ? 1.0 : 1.6))); if (S.w > 0.002) S.rotor.rotation.y += S.w * dt * 40; } });
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R, true); RT.delete(id); return; }
      R.sch.tick(h);
      const p = cam ? C.camLocal(R, cam) : null; if (!p || Math.hypot(p.x, p.z) > Math.max(R.W, R.D) + 220) return;
      if (!R.vivo) montarVivo(R);
      animarPortoes(R, dt);
      const toc = agora - R.sch.tocando < 5500; if (R.luzSirene) R.luzSirene.material.emissiveIntensity = toc ? (Math.sin(agora / 90) > 0 ? 2.2 : 0.2) : 0; if (R.sineta) R.sineta.rotation.z = toc ? Math.sin(agora / 70) * 0.7 : 0;
      const recreio = R.sch.lista.some((e, i, l) => e.tipo === 'recreio' && h >= e.h && h < ((l.find((x) => x.tipo === 'fimRecreio' && x.turno === e.turno) || { h: e.h + 0.33 }).h)) || R.recreioForcado;
      alunos(R, dt, recreio && Math.hypot(p.x, p.z) < Math.max(R.W, R.D) + 60);
      const d = dentroLote(R, p, 4);
      if (d) { R.tFora = 0; if (!R.int) R.int = montarInterior(R); } else if (R.int) { R.tFora = (R.tFora || 0) + dt; if (R.tFora > 2) { C.descartarGrupo(R.int.g, R.int.mats); R.int = null; } }
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function descartar(R, tudo) {
    if (R.int) { C.descartarGrupo(R.int.g, R.int.mats); R.int = null; }
    if (R.turma) { R.turma.dispose(); R.turma = null; }
    if (tudo && R.vivo) { C.descartarGrupo(R.vivo, R.matsVivo); R.vivo = null; if (window.Estruturas) Estruturas.extra(R.obj, 'portoes', null); }
  }

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const d = OD.REG[o.tipo] && OD.REG[o.tipo].modelos.padrao, W = +o.largura || d.w, D = +o.profundidade || d.d, L = layout(o.tipo, W, D), t = L.t, out = { paredes: [], lajes: [], rampas: [], blocos: [] }, hp = t.hp;
    L.paredes.forEach((w) => {
      const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1); if (len < 0.05) return; const ux = (w.x2 - w.x1) / len, uz = (w.z2 - w.z1) / len, y0 = w.piso * hp;
      const vaos = L.portas.filter((p) => p.w === w.id).map((p) => [p.pos - p.larg / 2, p.pos + p.larg / 2]).sort((a, b) => a[0] - b[0]); let s = 0;
      vaos.forEach(([a, b]) => { if (a > s + 0.02) out.paredes.push([w.x1 + ux * s, w.z1 + uz * s, w.x1 + ux * a, w.z1 + uz * a, y0, y0 + hp, 0.2]); out.paredes.push([w.x1 + ux * a, w.z1 + uz * a, w.x1 + ux * b, w.z1 + uz * b, y0 + 2.2, y0 + hp, 0.2]); s = b; });
      if (len > s + 0.02) out.paredes.push([w.x1 + ux * s, w.z1 + uz * s, w.x2, w.z2, y0, y0 + hp, 0.2]);
    });
    const furo = L.zonas.E;
    L.predios.forEach((b) => { const y = (b.piso + 1) * hp + 0.2; if (b.piso + 1 < t.andares) retMenos(b, furo).forEach((r) => out.lajes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, y })); else if (t.telhado === 'laje') out.lajes.push({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, w: b.x1 - b.x0, d: b.z1 - b.z0, y: y + 0.05 }); });
    if (furo) for (let a = 0; a + 1 < t.andares; a++) { const lw = furo.d / 2 - 0.05, comp = furo.w - 1.4, y0 = a * hp, ym = y0 + hp / 2; out.rampas.push({ x: furo.x0 + comp / 2, z: furo.z0 + lw / 2, w: comp, d: lw, y0, y1: ym, eixo: 'x', sobe: 1 }); out.lajes.push({ x: furo.x1 - 0.65, z: furo.cz, w: 1.3, d: furo.d, y: ym }); out.rampas.push({ x: furo.x0 + comp / 2, z: furo.z1 - lw / 2, w: comp, d: lw, y0: ym, y1: y0 + hp, eixo: 'x', sobe: -1 }); }
    const hw = W / 2, hd = D / 2, hM = t.cerca === 'madeira' ? 1.4 : 2.2; out.paredes.push([-hw, -hd, hw, -hd, 0, hM, 0.2], [-hw, -hd, -hw, hd, 0, hM, 0.2], [hw, -hd, hw, hd, 0, hM, 0.2]);
    let x = -hw; L.portoes.slice().sort((a, b) => a.x0 - b.x0).forEach((g) => { if (g.x0 > x) out.paredes.push([x, hd, g.x0, hd, 0, hM, 0.25]); x = g.x1; }); if (hw > x) out.paredes.push([x, hd, hw, hd, 0, hM, 0.25]);
    return out;
  }
  if (window.Estruturas) Estruturas.registrar(/^escola-/, estruturas);

  /* ═════════════════════════════ registro, painel, tecla E ═════════════════════════════ */
  function painel(obj) {
    const t = TIPOS[obj.tipo], es = obj.escola || {}, R = RT.get(obj.id), lista = HORARIOS[t.horario], h = C.horaOuRelogio(), prox = R && R.sch ? R.sch.proximo(h) : null, tur = es.turnos || {};
    const L = R ? R.L : null, nSalas = L ? L.salas.filter((s) => s.tipo === 'A').length : '—';
    return '<div class="map-panel-section escolaPainel"><div class="map-panel-section-title">🏫 ' + C.esc(t.rot.split(' (')[0]) + '</div>'
      + '<div style="font-size:12px;margin-bottom:4px">' + nSalas + ' salas de aula · sinal: <b>' + ({ campainha: 'campainha elétrica', sirene: 'sirene de motor', musical: 'sinal musical', sineta: 'sineta de mão' })[t.sinal] + '</b>' + (prox ? ' · próximo: <b>' + C.hhmm(prox.h) + '</b> (' + ROT_EV[prox.tipo] + ', ' + ROT_TURNO[prox.turno] + ')' : '') + '</div>'
      + '<div style="font-size:11px;max-height:110px;overflow:auto;border:1px solid rgba(148,163,184,.3);border-radius:6px;padding:4px">' + lista.map((e) => C.hhmm(e.h) + ' — ' + ROT_EV[e.tipo] + ' (' + ROT_TURNO[e.turno] + ')').join('<br>') + '</div>'
      + '<div style="font-size:11px;margin-top:4px">Turnos hoje: ' + (['manha', 'tarde', 'noite'].filter((k) => lista.some((e) => e.turno === k)).map((k) => ROT_TURNO[k] + ' ' + (tur[k] || 'aguardando')).join(' · ')) + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-primary btn-sm" data-sinal>🔔 Tocar o sinal agora</button><button type="button" class="btn btn-sm" data-portao>🚪 Abrir/fechar portões</button><button type="button" class="btn btn-sm" data-recreio>⚽ Recreio agora</button><button type="button" class="btn btn-sm" data-ascii>📄 Planta em texto (ASCIIMapParser)</button></div>'
      + '<label class="map-panel-field" style="margin-top:6px"><input type="checkbox" data-auto' + ((es.portoes || {}).auto !== false ? ' checked' : '') + '> Portões automáticos (abrem 15 min antes e depois da entrada e da saída)</label>'
      + '<label class="map-panel-field"><input type="checkbox" data-mudo' + (es.mudo ? ' checked' : '') + '> Silenciar o sinal</label></div>';
  }
  function wire(panel, obj) {
    const q = (s) => panel.querySelector('.escolaPainel ' + s); if (!q('[data-sinal]')) return; const R = () => RT.get(obj.id), sem3D = () => C.toast('Abra o "Ver em 3D" para ouvir o sinal e ver os portões.', 'warn');
    const grav = (patch) => { const v = Object.assign({}, obj.escola || {}, patch); obj.escola = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { escola: v }); };
    q('[data-sinal]').onclick = () => { const r = R(); if (!r) { sem3D(); return; } r.sch.tocar(); };
    q('[data-portao]').onclick = () => alternarPortoes(obj);
    q('[data-recreio]').onclick = () => { const r = R(); if (!r) { sem3D(); return; } r.recreioForcado = !r.recreioForcado; };
    q('[data-auto]').onchange = (e) => grav({ portoes: Object.assign({}, (obj.escola || {}).portoes || {}, { auto: e.target.checked }) });
    q('[data-mudo]').onchange = (e) => grav({ mudo: e.target.checked });
    q('[data-ascii]').onclick = () => { const d = OD.REG[obj.tipo].modelos.padrao, L = layout(obj.tipo, +obj.largura || d.w, +obj.profundidade || d.d); const w = document.createElement('div'); w.className = 'civ-modal'; w.innerHTML = '<div class="civ-modal-caixa"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>📄 Planta em texto — lida pelo ASCIIMapParser</b><button type="button" class="btn btn-sm" data-x>✕</button></div><div style="font-size:11px;opacity:.8;margin-bottom:4px">+ - | paredes · p porta · jj janela · X pátio coberto · Q quadra · V estacionamento · B parquinho · K campo · E escada · S sirene · M mastro · C cisterna · N sineta · G/Z portões · A sala de aula · L laboratório/oficina · D administração · R refeitório · W banheiros · F biblioteca · T auditório</div><pre>' + C.esc(L.texto) + '</pre></div>'; document.body.appendChild(w); w.querySelector('[data-x]').onclick = () => w.remove(); w.onclick = (e) => { if (e.target === w) w.remove(); }; };
  }
  function alternarPortoes(obj) { const es = obj.escola || {}, p = Object.assign({}, es.portoes || {}), aberto = !(p.pedestre && p.veiculos); p.auto = false; p.pedestre = aberto; p.veiculos = aberto; const v = Object.assign({}, es, { portoes: p }); obj.escola = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { escola: v }); C.toast(aberto ? '🚪 Portões abrindo.' : '🚪 Portões fechando.'); }
  Object.keys(TIPOS).forEach((tipo) => {
    const t = TIPOS[tipo];
    OD.registrar(tipo, { rotulo: t.rot, padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire,
      modelos: { padrao: { rotulo: t.rot + ' — lote ' + t.W + ' × ' + t.D + ' m', w: t.W, d: t.D, h: t.andares * t.hp + 1.5,
        build(P, c) { exterior(P, c, tipo); },
        depois(g0, c) {
          if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant, true); const L = layout(tipo, c.W, c.D);
          const R = { id: c.obj.id, obj: c.obj, tipo, g: g0, eng: c.engine, T: c.T, L, W: c.W, D: c.D, int: null, vivo: null, matsVivo: [] };
          R.sch = new SireneEscolar({ obj: c.obj, horario: t.horario, tipoSinal: t.sinal, raio: Math.hypot(c.W, c.D) / 2, posMundo: () => { const ps = R.posSirene || [0, 3, 0]; return C.mundo(R, ps[0], ps[1], ps[2]); }, aoDisparar: (e) => registrarTurno(R, e) });
          RT.set(c.obj.id, R); ligarRelogio();
        } } } });
    C.definirCategoria(tipo);
    C.docs(tipo, { r: t.rot + '.', u: 'Montada pelo ASCIIMapParser a partir de módulos (salas, pátio, quadra, portões) — o painel mostra a planta em texto. A sirene toca sozinha nos horários dos turnos (relógio do cenário); portões automáticos na entrada e na saída ou pela tecla E; alunos no pátio no recreio. Largura/Profundidade do objeto redimensionam o complexo.', m: 'Sala de aula ~7,2 × 7,2 m para 35 alunos (padrões FNDE); quadra poliesportiva 28 × 15 m (futsal/handebol) com basquete e vôlei; aulas de 50 min com recreio de 20 min. Pesquisa: assets/pesquisas §50.' });
  });

  /* ═════════════════════════════ objeto "Sirene escolar (de teto)" ═════════════════════════════ */
  const SIRENES = new Map();
  OD.registrar('sirene-escolar', { rotulo: 'Sirene escolar (de teto / parede, ligada ao relógio do cenário)', padrao: 'teto', semEmpilhar: true,
    painelExtra: (obj) => { const st = obj.sirene || {}; return '<div class="map-panel-section sirenePainel"><div class="map-panel-section-title">🔔 Sirene escolar</div><label class="map-panel-field">Horário <select data-hor class="input" style="font-size:12px">' + [['padrao', 'Padrão (manhã e tarde)'], ['tecnica', 'Técnica (3 turnos)'], ['infantil', 'Educação infantil'], ['rural', 'Rural (manhã)']].map(([v, r]) => '<option value="' + v + '"' + ((st.horario || 'padrao') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><label class="map-panel-field">Som <select data-som class="input" style="font-size:12px">' + [['campainha', 'Campainha elétrica'], ['sirene', 'Sirene de motor'], ['musical', 'Sinal musical']].map(([v, r]) => '<option value="' + v + '"' + ((st.som || 'sirene') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><button type="button" class="btn btn-primary btn-sm" data-tocar>🔔 Tocar agora</button></div>'; },
    wireExtra: (panel, obj) => { const q = (s) => panel.querySelector('.sirenePainel ' + s); if (!q('[data-tocar]')) return; const grav = (p) => { const v = Object.assign({}, obj.sirene || {}, p); obj.sirene = v; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, { sirene: v }); const S = SIRENES.get(obj.id); if (S) { S.sch.lista = HORARIOS[v.horario || 'padrao'] || HORARIOS.padrao; S.sch.d.tipoSinal = v.som || 'sirene'; } }; q('[data-hor]').onchange = (e) => grav({ horario: e.target.value }); q('[data-som]').onchange = (e) => grav({ som: e.target.value }); q('[data-tocar]').onclick = () => { const S = SIRENES.get(obj.id); if (S) S.sch.tocar(); else C.toast('Abra o "Ver em 3D" para ouvir a sirene.', 'warn'); }; },
    modelos: {
      /* [363ª G] "Sobre os objetos 'Sirene de teto' e 'Sirene de parede (corneta)', remodele de modo que não fique sobrepostas as peças." — antes:
         na de teto, um cilindro preto solto a 5 cm do chão do objeto (abaixo da campânula, sem ligação) e a lâmpada dentro dele; na de parede, a
         corneta (25 cm) atravessava a placa de fixação. Agora as peças são empilhadas cota a cota, cada uma encostando na anterior, como numa
         sirene de motor real: base → haste → motor (com aletas) → carcaça do estator com janelas → ROTOR (gira de verdade quando toca) → tampa
         → lâmpada. A de parede: placa → flange → motor → estator → corneta exponencial com borda (a corneta começa onde o estator termina). */
      teto: { rotulo: 'Sirene de teto (motor, rotor e estator, voltada para baixo)', w: 0.3, d: 0.3, h: 0.35, y0: 2.95, pendura: true, build(P, c) { sireneTeto(P, c); }, depois: depoisSirene },
      parede: { rotulo: 'Sirene de parede (corneta)', w: 0.32, d: 0.3, h: 0.32, y0: 2.6, build(P, c) { sireneParede(P, c); }, depois: depoisSirene },
    } });
  function sireneTeto(P, c) {
    const K = c.K, H = c.H, ver = K.pintado(0xb91c1c), cinza = K.pintado(0x9ca3af), esc = K.metal(0x4b5563, 0.4);
    P.cil(0.09, 0.09, 0.012, 0, H - 0.006, 0, K.pintado(0xe5e7eb), { seg: 20 });                       // base no teto (H−0,012 … H)
    [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2 + Math.PI / 4; P.cil(0.007, 0.007, 0.004, Math.cos(a) * 0.07, H - 0.014, Math.sin(a) * 0.07, esc, { seg: 6 }); }); // cabeças dos parafusos
    P.cil(0.016, 0.016, 0.05, 0, H - 0.037, 0, esc, { seg: 10 });                                       // haste (H−0,062 … H−0,012)
    P.cil(0.075, 0.075, 0.11, 0, H - 0.117, 0, cinza, { seg: 22 });                                     // motor (H−0,172 … H−0,062)
    for (let i = 0; i < 4; i++) P.cil(0.079, 0.079, 0.006, 0, H - 0.08 - i * 0.022, 0, cinza, { seg: 22 }); // aletas de refrigeração (encostadas no motor)
    P.caixa(0.03, 0.026, 0.02, 0, H - 0.1, 0.083, esc);                                                // prensa-cabo / caixa de ligação
    P.cil(0.12, 0.12, 0.03, 0, H - 0.187, 0, ver, { seg: 28, tinta: true });                           // tampa superior do estator (H−0,202 … H−0,172)
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.caixa(0.022, 0.042, 0.012, Math.cos(a) * 0.113, H - 0.223, Math.sin(a) * 0.113, ver, { ry: -a + Math.PI / 2 }); } // colunas entre as janelas do estator
    P.cil(0.12, 0.12, 0.03, 0, H - 0.259, 0, ver, { seg: 28, tinta: true });                           // tampa inferior (H−0,274 … H−0,244)
    P.cil(0.05, 0.06, 0.012, 0, H - 0.28, 0, esc, { seg: 16 });                                         // soquete da lâmpada (encosta na tampa)
  }
  function sireneParede(P, c) {
    const K = c.K, H = c.H, D = c.D, zb = -D / 2, y = H * 0.55, ver = K.pintado(0xb91c1c), cinza = K.pintado(0x9ca3af), esc = K.metal(0x4b5563, 0.4), RX = Math.PI / 2;
    P.caixa(0.16, 0.2, 0.012, 0, y, zb + 0.006, K.pintado(0xe5e7eb));                                   // placa na parede (zb … zb+0,012)
    [[-0.06, 0.08], [0.06, 0.08], [-0.06, -0.08], [0.06, -0.08]].forEach(([x, dy]) => P.cil(0.007, 0.007, 0.004, x, y + dy, zb + 0.014, esc, { seg: 6, rx: RX }));
    P.cil(0.085, 0.085, 0.012, 0, y, zb + 0.018, esc, { seg: 20, rx: RX });                             // flange (zb+0,012 … +0,024)
    P.cil(0.068, 0.068, 0.1, 0, y, zb + 0.074, cinza, { seg: 22, rx: RX });                              // motor (… +0,124)
    for (let i = 0; i < 4; i++) P.cil(0.072, 0.072, 0.006, 0, y, zb + 0.04 + i * 0.024, cinza, { seg: 22, rx: RX });
    P.cil(0.1, 0.1, 0.05, 0, y, zb + 0.149, ver, { seg: 26, rx: RX, tinta: true });                       // estator (… +0,174)
    /* corneta exponencial r(z) = r0·e^(m·z): perfil de BAIXO para CIMA (externo) e de volta (interno) → normais certas dos dois lados */
    const L = D - 0.174 - 0.002, r0 = 0.045, r1 = Math.min(0.14, H * 0.44), m = Math.log(r1 / r0) / L, ext = [], int = [];
    for (let i = 0; i <= 12; i++) { const z = L * i / 12, r = r0 * Math.exp(m * z); ext.push([r + 0.004, z]); int.unshift([r - 0.002, Math.min(L, z + 0.002)]); }
    P.torno(ext.concat([[r1 + 0.008, L], [r1 + 0.008, L + 0.002]], int), 0, y, zb + 0.174, ver, { rx: RX, seg: 28 });
  }
  function depoisSirene(g0, c) {
    if (c.wf) return; const st = c.obj.sirene || {}, T = c.T, teto = OD.modeloDe(c.obj) !== 'parede', H = c.H || 0.35, D = c.D || 0.3;
    /* [363ª G] lâmpada e ROTOR: a lâmpada encosta no soquete (teto) ou no alto do motor (parede); o rotor (cubo + 8 pás) gira com a inércia do motor */
    const luz = new T.Mesh(new (T.SphereGeometry)(0.034, 14, 10, 0, Math.PI * 2, 0, teto ? Math.PI : Math.PI / 2), new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2020, emissiveIntensity: 0, roughness: 0.3 }));
    if (teto) luz.position.set(0, H - 0.286, 0); else luz.position.set(0, H * 0.55 + 0.066, -D / 2 + 0.074); g0.add(luz);
    const rotor = new T.Group(), mr = new T.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.4 }), cubo = new T.Mesh(new (T.CylinderGeometry)(teto ? 0.03 : 0.022, teto ? 0.03 : 0.022, teto ? 0.04 : 0.03, 16), mr); rotor.add(cubo);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = teto ? 0.1 : 0.042, pa = new T.Mesh(new (T.BoxGeometry)(rr - 0.03, teto ? 0.038 : 0.026, 0.006), mr); pa.position.set(Math.cos(a) * (rr + 0.03) / 2, 0, Math.sin(a) * (rr + 0.03) / 2); pa.rotation.y = -a; rotor.add(pa); }
    if (teto) rotor.position.set(0, H - 0.223, 0); else { rotor.rotation.x = Math.PI / 2; rotor.position.set(0, H * 0.55, -D / 2 + 0.16); } g0.add(rotor);
    const S = { g: g0, luz, rotor, w: 0 }; S.sch = new SireneEscolar({ obj: c.obj, horario: st.horario || 'padrao', tipoSinal: st.som || 'sirene', raio: 25, posMundo: () => { g0.updateWorldMatrix(true, false); return new T.Vector3().setFromMatrixPosition(g0.matrixWorld); } });
    SIRENES.set(c.obj.id, S); ligarRelogio();
  }
  C.definirCategoria('sirene-escolar');
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'escola', prioridade: 13, alvo(m) { if (!m.obj || !/^escola-/.test(m.obj.tipo)) return null; return { rotulo: 'abrir/fechar os portões da escola', executar: () => alternarPortoes(m.obj) }; } });
    /* [378ª] "Para objetos que deveriam ter algum funcionamento mecânico ou outro tipo, porém não tem": a sirene só tocava pelo relógio ou pelo painel */
    I.registrar({ id: 'sirene-escolar', prioridade: 13, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'sirene-escolar' || m.dist > 6) return null; const S = SIRENES.get(o.id); return S ? { rotulo: 'tocar o sinal', executar: () => S.sch.tocar() } : null; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500); setTimeout(ligarRelogio, 2000);
  window.ODEscolas = { RT, TIPOS, HORARIOS, SIRENES, layout, lerComParser, GradeEscola, SireneEscolar, estruturas, alternarPortoes };
})();
