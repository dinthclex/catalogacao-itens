/* js/core/ASCIIMapParser.js — [171ª rodada, 06/10/2026] PLANTA BAIXA DESENHADA EM TEXTO (window.ASCIIMapParser).
 *
 * Pedido (2 prompt-IA mapas em texto.txt): ler um .txt com a planta desenhada em caracteres ASCII / Extended ASCII, calcular as medidas
 * reais pelo cabeçalho da grade e reconstruir a cena (paredes, portas, janelas, objetos, cabos) — e o caminho inverso, exportToASCIIMap().
 *
 * SINTAXE
 *   nome: Sala de TI                      (opcional) nome do mapa
 *   altura_piso 2.8                       (opcional) pé-direito de cada andar (Y do bloco ÷ altura_piso = andar)
 *   'Sala de TI' [0, 0]                   (opcional) cabeçalho de BLOCO: nome + origem [X, Z] ou [X, Y, Z] — vários blocos no mesmo arquivo
 *   grade [21 x 10] = [7.2m x 7.0m]       colunas × linhas = largura (X) × comprimento (Z): célula = 7,2/21 m em X e 7,0/10 m em Z
 *   origem [X, Y, Z]                      (opcional) deslocamento do bloco (padrão 0,0,0)
 *   altura_parede 2.8 · espessura 0.15    (opcionais) paredes deste bloco
 *   <linhas da grade>                     as N linhas seguintes (comentários "#" não contam) — espaços à esquerda contam!
 *   legenda:                              a partir daqui, "chave = modelo [modificadores]" (vale para todos os blocos)
 * POSIÇÃO: o caractere da coluna c, linha l fica centrado em (origem.X + c·célulaX, origem.Y, origem.Z + l·célulaZ).
 * PAREDES: │ ─ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ║ ═ ╔ ╗ ╚ ╝ ╠ ╣ ╦ ╩ ╬ | - + █ ▓ — cada caractere liga só nas direções que desenha (┌ liga para a
 *   direita e para baixo; │ para cima e para baixo; █, + e ╬ para todos os lados). Sequências ligadas viram UMA parede, cortada nos
 *   cruzamentos (┬ ├ ┼ …) para as quinas se unirem; um caractere de parede isolado vira um bloco do tamanho da célula.
 * VÃOS: a palavra "porta" dentro de uma parede = porta (a posição BASE é o "p": o vão começa na borda do "p" e tem a largura da legenda
 *   "porta = largura 0.9"; em parede vertical vale "porta" escrita de cima para baixo ou só um "p"). Letras "j" repetidas (ex.: ─jjjj─) =
 *   janela que ocupa exatamente aquelas células (peitoril/altura da legenda "j = janela peitoril 1.0 altura 1.2").
 * OBJETOS: "." e espaço são vazios. Os outros caracteres são procurados na LEGENDA (chave mais longa primeiro: "re" antes de "r").
 *   "g" = estação de trabalho (composto: mesa + gabinete + monitor + teclado + mouse + tomada, cabos ligados — js/core/TextMapComum.js).
 *   Modificadores da legenda: "virado para o norte|sul|leste|oeste" (a FRENTE do objeto aponta para lá) · "rot 90" (graus) ·
 *   "altura 2.1" (altura da base, m) · "na parede" (encosta na parede mais próxima, virado para fora — relógio, tomada, interruptor e quadro
 *   já vão para a parede sozinhos). Sem direção, móveis encostados numa parede ficam de costas para ela.
 * Legenda padrão (o arquivo pode trocar): g = estacao_trabalho · c = cadeira · m = mesa · a = armario · r = rack.
 *
 * [172ª] VÁRIOS ANDARES: o Y da origem do bloco ÷ altura_piso = andar (2.8 → 1º andar). "eee" = escada (legenda "escada que sobe para o
 *   sul"; a 1ª célula é o 1º degrau; rotação por THREE.Quaternion; vence um pé-direito — Blondel 17,5 × 28 cm) e vira a aresta vertical do
 *   js/core/NavegacaoAndares.js (único caminho entre andares da Ovelha/Urso). Blocos de andar ≥ 1 ganham laje (objeto Piso) com furo onde a
 *   escada chega. "pr" = projetor no teto (Y = altura da parede − haste − corpo, corpo invertido no suporte; sem direção, aponta para a parede
 *   mais longe); "no teto" na legenda vale para outros objetos. Exportação: um bloco por conjunto de paredes ligadas em cada andar.
 * A importação NÃO grava sozinha: devolve { map, avisos, resumo } para TextMapas.aplicar (dispose da cena antiga + IndexedDB).
 * A exportação é APROXIMADA (posições na grade, portas com a largura comum): para ida e volta sem perda use o formato com tags.
 */
(function () {
  'use strict';
  const TM = () => window.TextMapas;
  const N = 1, E = 2, S = 4, W = 8;
  const OPOSTO = { 1: 4, 2: 8, 4: 1, 8: 2 };
  const PASSO = { 1: [-1, 0], 2: [0, 1], 4: [1, 0], 8: [0, -1] };   // [dLinha, dColuna]
  /** Direções que cada caractere de parede desenha. */
  const DIRS = {
    '|': N | S, '│': N | S, '║': N | S, '┃': N | S, '-': E | W, '─': E | W, '═': E | W, '━': E | W,
    '┌': E | S, '╔': E | S, '╭': E | S, '┏': E | S, '┐': W | S, '╗': W | S, '╮': W | S, '┓': W | S,
    '└': N | E, '╚': N | E, '╰': N | E, '┗': N | E, '┘': N | W, '╝': N | W, '╯': N | W, '┛': N | W,
    '├': N | S | E, '╠': N | S | E, '┣': N | S | E, '┤': N | S | W, '╣': N | S | W, '┫': N | S | W,
    '┬': E | W | S, '╦': E | W | S, '┳': E | W | S, '┴': E | W | N, '╩': E | W | N, '┻': E | W | N,
    '┼': 15, '╬': 15, '╋': 15, '+': 15, '█': 15, '▓': 15, '■': 15,
  };
  /** Máscara → caractere (exportação). */
  const CHAR = { 0: '█', 1: '│', 4: '│', 5: '│', 2: '─', 8: '─', 10: '─', 6: '┌', 12: '┐', 3: '└', 9: '┘', 7: '├', 13: '┤', 14: '┬', 11: '┴', 15: '┼' };
  const VAZIOS = { ' ': 1, '.': 1, '·': 1, '\t': 1 };
  const LEGENDA_PADRAO = { g: 'estacao_trabalho', c: 'cadeira', m: 'mesa', a: 'armario', r: 'rack', pr: 'projetor no teto', eee: 'escada que sobe para o norte', re: 'relogio_analogico_continuo', rd: 'relogio_digital_7_segmentos', x: 'extintor na parede' };   /* [172ª] pr e eee — [315ª] + re, rd, x (os do exemplo comentado) para arquivos sem legenda; eee sobe para o norte ("o app precisa ter ações padrão") */
  /* [315ª] pedido verbatim: "Estava observando o exemplo do ASCII 'Exemplo comentado (planta ASCII)' e o 'importar' deve ser mais robusto. [...]
     'mapa.txt', só os mapas, sem configurações deles; 'mapa 2.txt', coordenadas da segunda sala; 'mapa 3.txt', sem configurações das salas e
     sem o texto 'legenda:'; 'mapa 4.txt', apenas a sala, sem configurações e sem legenda (o app deve ter ações padrão para resolver isso)."
     • DESENHO SEM "grade [C x L]": linhas seguidas com caracteres de parede (│ ─ ┌ … ou + - | em caixa) viram um bloco sozinhas; a célula
       padrão é 0,35 × 0,70 m (a mesma proporção do exemplo, configurável: opc.celulaX / opc.celulaZ) e a posição segue o desenho no
       arquivo (salas mais abaixo no texto ficam mais ao sul, mais à direita ficam mais a leste);
     • COORDENADAS SOLTAS: uma linha "4.5, 2.8, 0" (ou "[4.5, 2.8, 0]", "4,5; 2,8; 0") antes de um desenho é a origem dele [X, Y, Z]
       (com 2 números, [X, Z]); Y = 2,8 põe a sala no 1º andar;
     • LEGENDA SEM "legenda:": linhas "chave = modelo …" fora dos desenhos entram na legenda;
     • SEM LEGENDA: a legenda padrão (g, c, m, a, r, re, rd, x, pr, eee, porta, j…) e a política dos caracteres desconhecidos
       (opc.desconhecidos: 'ignorar' | 'perguntar' (opc.perguntar(lista) → { char: modelo }) | 'definir' (opc.mapaChars { char: modelo })). */
  const RE_DESENHO = /[│─┌┐└┘├┤┬┴┼║═╔╗╚╝╠╣╦╩╬┃━┏┓┗┛┣┫┳┻╋█▓■╭╮╰╯]/;
  const ehDesenho = (raw) => RE_DESENHO.test(raw) || /^\s*[+|][-+|.\w ]*[+|]\s*$/.test(raw) || /^\s*\+-{2,}/.test(raw);
  const RE_COORD = /^\s*[\[(]?\s*(-?\d+(?:[.,]\d+)?)\s*([;,])\s*(-?\d+(?:[.,]\d+)?)\s*(?:\2\s*(-?\d+(?:[.,]\d+)?))?\s*[\])]?\s*$/;
  const RE_LEG_SOLTA = /^(\S{1,16})\s*[=:]\s*\S/;
  const RE_GRADE = /^\s*grade\s*\[\s*(\d+)\s*[x×X]\s*(\d+)\s*\](?:\s*=\s*\[\s*([\d.,]+)\s*m?\s*[x×X]\s*([\d.,]+)\s*m?\s*\])?/i;
  const RE_BLOCO = /^\s*['"‘’“”]([^'"‘’“”]+)['"‘’“”]\s*\[([^\]]*)\]\s*$/;
  const RE_ORIGEM = /^\s*origem\s*\[([^\]]*)\]/i;
  const RE_NUMLINHA = /^\s*(altura_parede|altura_piso|pe_direito|espessura|celula)\s*[:=]?\s*([\d.,]+)\s*m?\s*$/i;

  /** Valor da legenda → { modelo, dir:[dx,dz]|null, rot:graus|null, altura, largura, peitoril, elevacao, parede, teto, texto }. */
  function lerValorLegenda(valor) {
    const T = TM(), txt = String(valor || '').trim(), tok = txt.split(/\s+/), n = tok.map((t) => T.norm(t));
    const spec = { tam: null, modelo: tok[0] || '', dir: null, rot: null, altura: null, largura: null, peitoril: null, elevacao: null, haste: null, parede: false, teto: false, desce: false, texto: txt };
    for (let i = 1; i < n.length; i++) {
      const t = n[i], prox = T.num(tok[i + 1], NaN);
      if (['norte', 'sul', 'leste', 'oeste'].indexOf(t) >= 0) spec.dir = T.DIRECOES[t];
      else if ((t === 'rot' || t === 'rotacao' || t === 'graus') && isFinite(prox)) { spec.rot = prox; i++; }
      else if (t === 'altura' && isFinite(prox)) { spec.altura = prox; i++; }
      else if (t === 'largura' && isFinite(prox)) { spec.largura = prox; i++; }
      else if (t === 'peitoril' && isFinite(prox)) { spec.peitoril = prox; i++; }
      else if ((t === 'elevacao' || t === 'elev' || t === 'y') && isFinite(prox)) { spec.elevacao = prox; i++; }
      else if (t === 'tam' && tok[i + 1]) { const v = String(tok[i + 1]).split(/[x×X]/).map((q) => T.num(q, NaN)); if (v.length >= 2 && v.every((q) => isFinite(q) && q > 0)) spec.tam = v; i++; }   /* [321ª] tam LxPxA (m): tamanho real do objeto */
      else if (t === 'haste' && isFinite(prox)) { spec.haste = prox; i++; }
      else if (t === 'desce' || t === 'descendo') spec.desce = true;
      else if (t === 'parede' || t === 'na_parede') spec.parede = true;
      else if (t === 'teto' || t === 'no_teto') spec.teto = true;
    }
    return spec;
  }

  class ASCIIMapParser {
    constructor(opc) { this.opc = opc || {}; }

    // ═════════════════════════════ LEITURA DO ARQUIVO ═════════════════════════════
    /** Separa cabeçalho global, blocos (cada um com a sua grade) e legenda. */
    _estrutura(texto, av) {
      const T = TM(), linhas = String(texto || '').replace(/^﻿/, '').split(/\r?\n/);
      const doc = { nome: null, H: null, blocos: [], legenda: [] };
      let bloco = null, emLegenda = false, pendente = null, ln0Desenho = null;
      const opc = this.opc || {}, cwA = +opc.celulaX > 0 ? +opc.celulaX : 0.35, chA = +opc.celulaZ > 0 ? +opc.celulaZ : 0.7;
      const novoBloco = (nome, ln) => { bloco = { nome: nome || 'mapa ' + (doc.blocos.length + 1), ln, origem: [0, 0, 0], cols: 0, rows: 0, W: null, L: null, celula: null, alturaParede: null, espessura: null, grade: [], lnGrade: 0 }; doc.blocos.push(bloco); return bloco; };
      for (let i = 0; i < linhas.length; i++) {
        const raw = linhas[i].replace(/\s+$/, ''), s = raw.trim(), ln = i + 1;
        if (!s || s.charAt(0) === '#') continue;
        const mb = RE_BLOCO.exec(raw);
        if (mb) { emLegenda = false; novoBloco(mb[1].trim(), ln); const v = T.vetor(mb[2]); bloco.origem = v.length >= 3 ? [v[0], v[1], v[2]] : [v[0] || 0, 0, v[1] || 0]; continue; }
        if (/^legenda\s*:?\s*$/i.test(s)) { emLegenda = true; continue; }
        if (emLegenda && !ehDesenho(raw)) { doc.legenda.push({ s, ln }); continue; }
        if (emLegenda) emLegenda = false;
        const mn = /^nome\s*:\s*(.+)$/i.exec(s); if (mn && !bloco) { doc.nome = mn[1].trim(); continue; }
        const mo = RE_ORIGEM.exec(s);
        if (mo) { const v = T.vetor(mo[1]); const o = v.length >= 3 ? [v[0], v[1], v[2]] : [v[0] || 0, 0, v[1] || 0]; (bloco || novoBloco(null, ln)).origem = o; continue; }
        const mx = RE_NUMLINHA.exec(s);
        if (mx) { const k = mx[1].toLowerCase(), v = T.num(mx[2], NaN); if (k === 'altura_piso' || k === 'pe_direito') doc.H = v; else { const b = bloco || novoBloco(null, ln); if (k === 'altura_parede') b.alturaParede = v; else if (k === 'espessura') b.espessura = v; else b.celula = v; } continue; }
        const mg = RE_GRADE.exec(s);
        if (mg) {
          const b = (bloco && !bloco.rows) ? bloco : novoBloco(null, ln);
          b.cols = +mg[1]; b.rows = +mg[2]; b.lnGrade = ln;
          if (mg[3]) { b.W = T.num(mg[3], NaN); b.L = T.num(mg[4], NaN); }
          // as N linhas seguintes (sem contar comentários) são a grade
          let j = i + 1;
          while (b.grade.length < b.rows && j < linhas.length) {
            const r = linhas[j].replace(/\r$/, '');
            if (r.trim().charAt(0) === '#' && !DIRS[r.trim().charAt(0)]) { j++; continue; }
            if (RE_BLOCO.test(r) || /^\s*legenda\s*:?\s*$/i.test(r) || RE_GRADE.test(r)) break;
            /* antes da 1ª linha da grade: ajustes do bloco (altura_parede, espessura, origem) e linhas vazias não contam */
            if (!b.grade.length) {
              if (!r.trim()) { j++; continue; }
              const mx2 = RE_NUMLINHA.exec(r.trim()), mo2 = RE_ORIGEM.exec(r.trim());
              if (mx2) { const k = mx2[1].toLowerCase(), v = T.num(mx2[2], NaN); if (k === 'altura_piso' || k === 'pe_direito') doc.H = v; else if (k === 'altura_parede') b.alturaParede = v; else if (k === 'espessura') b.espessura = v; else b.celula = v; j++; continue; }
              if (mo2) { const v = T.vetor(mo2[1]); b.origem = v.length >= 3 ? [v[0], v[1], v[2]] : [v[0] || 0, 0, v[1] || 0]; j++; continue; }
            }
            b.grade.push({ txt: r, ln: j + 1 }); j++;
          }
          if (b.grade.length < b.rows) av.add(ln, 'grade', 'GRADE_INCOMPLETA', 'A grade declara ' + b.rows + ' linhas, mas só ' + b.grade.length + ' foram encontradas.');
          i = j - 1; continue;
        }
        /* [315ª] coordenadas soltas → origem do próximo desenho */
        const mcd = RE_COORD.exec(s);
        if (mcd) { const n = (v) => T.num(String(v).replace(',', '.'), 0), v = [n(mcd[1]), n(mcd[3])].concat(mcd[4] != null ? [n(mcd[4])] : []); pendente = { o: v.length >= 3 ? [v[0], v[1], v[2]] : [v[0], 0, v[1]], ln }; continue; }
        /* [315ª] desenho sem o cabeçalho "grade": as linhas seguidas com paredes formam um bloco */
        if (ehDesenho(raw)) {
          const b = novoBloco(null, ln); b.auto = true; b.lnGrade = ln;
          let j = i; while (j < linhas.length && linhas[j].trim() && (ehDesenho(linhas[j]) || !RE_LEG_SOLTA.test(linhas[j].trim()))) { b.grade.push({ txt: linhas[j].replace(/\s+$/, ''), ln: j + 1 }); j++; }
          b.rows = b.grade.length; b.cols = Math.max(...b.grade.map((g) => Array.from(g.txt).length));
          b.W = b.cols * cwA; b.L = b.rows * chA; b.celAuto = [cwA, chA];
          if (ln0Desenho == null) ln0Desenho = ln;
          if (pendente) { b.origem = pendente.o; b.origemLn = pendente.ln; pendente = null; }
          else b.origem = [0, 0, (ln - ln0Desenho) * chA];
          av.add(ln, 'grade', 'GRADE_AUTOMATICA', 'Desenho sem "grade [C x L] = [Wm x Cm]": ' + b.cols + ' × ' + b.rows + ' células de ' + T.fmt(cwA, 2) + ' × ' + T.fmt(chA, 2) + ' m (origem ' + b.origem.map((v) => T.fmt(v, 2)).join(', ') + ').', { nivel: 'info' });
          i = j - 1; continue;
        }
        /* [315ª] legenda sem a linha "legenda:" */
        if (RE_LEG_SOLTA.test(s)) { doc.legenda.push({ s, ln }); continue; }
        av.add(ln, '', 'LINHA_IGNORADA', 'Linha fora de uma grade ignorada: ' + s.slice(0, 50));
      }
      if (pendente && doc.blocos.length) { const b = doc.blocos[doc.blocos.length - 1]; if (b.auto && !b.origemLn) b.origem = pendente.o; }
      return doc;
    }

    /** Legenda (padrão + arquivo): chave → spec. Chaves especiais: "porta" (largura) e "j" (peitoril/altura da janela). */
    _legenda(doc, av) {
      const leg = {};
      if (!(this.opc && this.opc.legendaPadrao === false)) Object.keys(LEGENDA_PADRAO).forEach((k) => { leg[k] = Object.assign(lerValorLegenda(LEGENDA_PADRAO[k]), { padrao: true }); });   /* [315ª] opc.legendaPadrao = false: "ignora tudo" o que o arquivo não define */
      const mc = (this.opc && this.opc.mapaChars) || {};
      Object.keys(mc).forEach((k) => { if (mc[k] && !DIRS[k] && !VAZIOS[k]) leg[k] = Object.assign(lerValorLegenda(mc[k]), { padrao: true, definido: true }); });   /* [315ª] caracteres definidos pelo usuário */
      doc.legenda.forEach(({ s, ln }) => {
        const m = /^(\S+)\s*[=:]\s*(.+)$/.exec(s);
        if (!m) { av.add(ln, 'legenda', 'LEGENDA_INVALIDA', 'Use "chave = modelo": ' + s.slice(0, 40)); return; }
        const k = m[1], spec = lerValorLegenda(m[2]); spec.ln = ln;
        if (DIRS[k] || VAZIOS[k]) { av.add(ln, 'legenda', 'CHAVE_RESERVADA', '"' + k + '" é caractere de parede/vazio e não pode ir na legenda.'); return; }
        leg[k] = spec;
      });
      return leg;
    }

    // ═════════════════════════════ IMPORTAÇÃO ═════════════════════════════
    /** Lê o texto → { map, avisos, resumo }. */
    async parse(texto, _repeticao) {
      /* [321ª] MAPA EXATO: a seção "exato:" (linhas "@linha:coluna {json}") dá, para o objeto escrito naquela célula do texto, todos os campos
         dele (posição, elevação, ângulo, tamanho, modelo…) — a ida e volta sem perda para os objetos. As linhas da seção viram vazias aqui
         (a numeração das linhas do resto do texto não muda). */
      const exatos = []; {
        const ls = String(texto || '').split('\n'); let em = false;
        for (let i = 0; i < ls.length; i++) { const l = ls[i]; if (/^\s*exato\s*:\s*$/i.test(l)) { em = true; ls[i] = ''; continue; } if (!em) continue; const m2 = l.match(/^\s*@\+\s+(\{.*\})\s*$/); if (m2) { try { exatos.push({ novo: true, d: JSON.parse(m2[1]) }); } catch (e) { /* idem */ } ls[i] = ''; continue; }
          const m = l.match(/^\s*@(\d+):(\d+)\s+(\{.*\})\s*$/); if (m) { try { exatos.push({ l: +m[1], c: +m[2], d: JSON.parse(m[3]) }); } catch (e) { /* linha inválida: ignorada */ } ls[i] = ''; } else if (/^\s*(#|$)/.test(l)) ls[i] = ''; else em = false; }
        if (exatos.length || /^\s*exato\s*:/im.test(texto)) texto = ls.join('\n');
      }
      const T = TM(), av = new T.Avisos('ASCIIMapParser'), doc = this._estrutura(texto, av);
      if (!doc.blocos.some((b) => b.rows)) { av.add(0, 'grade', 'SEM_GRADE', 'Nenhum desenho de paredes nem linha "grade [C x L] = [Wm x Cm]" encontrados.'); }
      const map = Mapping.newMap({ nome: doc.nome || (doc.blocos.length === 1 && doc.blocos[0].nome && !/^mapa \d+$/.test(doc.blocos[0].nome) ? doc.blocos[0].nome : 'Planta importada') });
      if (doc.H > 1) map.alturaPiso = doc.H;
      const leg = this._legenda(doc, av);
      const ctx = { map, av, leg, H: map.alturaPiso || 2.8, avisados: {}, lajes: [] };
      ctx.desconhecidos = {};
      doc.blocos.filter((b) => b.rows).forEach((b) => this._bloco(b, ctx));
      /* [315ª] caracteres sem legenda: perguntar (uma vez) e ler de novo com as respostas */
      const desc = Object.keys(ctx.desconhecidos);
      if (desc.length && !_repeticao && this.opc && this.opc.desconhecidos === 'perguntar' && typeof this.opc.perguntar === 'function') {
        let resp = null; try { resp = await this.opc.perguntar(desc.map((c) => ({ char: c, n: ctx.desconhecidos[c].n, ln: ctx.desconhecidos[c].ln }))); } catch (e) { resp = null; }
        if (resp && Object.keys(resp).some((k) => resp[k])) { this.opc = Object.assign({}, this.opc, { mapaChars: Object.assign({}, this.opc.mapaChars || {}, resp) }); return this.parse(texto, true); }
      }
      ctx.lajes.forEach((l) => T.criarLaje(map, l));
      if (exatos.length) {
        const porCel = new Map(); (map.objects || []).forEach((o) => { if (o._txt) porCel.set(o._txt.l0 + ':' + o._txt.c0, o); });
        let n = 0; exatos.forEach((e) => { if (e.novo) { const d = Object.assign({}, e.d); if (!d.tipo || !isFinite(+d.x) || !isFinite(+d.y)) return; const o = Mapping.addObject(map, +d.x, +d.y, d.tipo, {}); if (!o) return; ['id', 'layerId', '_txt', 'criadoEm', 'itemIds', 'components'].forEach((k) => delete d[k]); Object.assign(o, d); if (d.elevacao != null) o._elevAuto = false; n++; return; }
          const o = porCel.get(e.l + ':' + e.c); if (!o) { av.add(e.l, 'exato', 'EXATO_SEM_OBJETO', 'Linha ' + e.l + ', coluna ' + e.c + ': nenhum objeto nessa célula — ignorado.'); return; }
          const d = Object.assign({}, e.d); ['id', 'layerId', '_txt', 'criadoEm', 'itemIds', 'components'].forEach((k) => delete d[k]); if (d.tipo && d.tipo !== o.tipo) delete d.tipo;
          Object.assign(o, d); if (d.elevacao != null) o._elevAuto = false; n++; });
        av.add(0, 'exato', 'EXATO', n + ' objeto(s) com os valores exatos da seção "exato:".', { nivel: 'info' });
      }
      /* escada que não chega em laje nenhuma (andar de cima não desenhado): avisa — a aresta de navegação existe, mas lá em cima não há piso */
      (map.objects || []).filter((o) => o.tipo === 'escada' && o.ligaAndares).forEach((e) => { if (!ctx.lajes.some((l) => l.piso === e.ligaAndares.para && e.x > l.x0 - 1 && e.x < l.x1 + 1 && e.y > l.z0 - 1 && e.y < l.z1 + 1)) av.add(e._ln || 0, 'eee', 'ESCADA_SEM_ANDAR', 'A escada "' + (e.nome || e.id) + '" sobe para o andar ' + e.ligaAndares.para + ', mas nenhum bloco desse andar cobre o topo dela.'); delete e._ln; });
      Mapping.recalcBounds(map);
      /* [315ª] origem no texto (_txt) de cada parede/vão/objeto: fica só para a janela de correspondência (opc.manterTxt) */
      if (!(this.opc && this.opc.manterTxt)) ['walls', 'portas', 'janelas', 'objects'].forEach((k) => (map[k] || []).forEach((e) => { delete e._txt; }));
      return { map, avisos: av.lista, resumo: T.resumo(map), desconhecidos: Object.keys(ctx.desconhecidos || {}).map((c) => ({ char: c, n: ctx.desconhecidos[c].n, ln: ctx.desconhecidos[c].ln })) };
    }

    /** Um bloco: grade → paredes, vãos e objetos. */
    _bloco(b, ctx) {
      const T = TM(), av = ctx.av, map = ctx.map;
      const R = b.rows, C = b.cols;
      let cw = b.W > 0 ? b.W / C : (b.celula || 0), ch = b.L > 0 ? b.L / R : (b.celula || 0);
      if (!(cw > 0) || !(ch > 0)) { cw = ch = 0.5; av.add(b.lnGrade, 'grade', 'SEM_MEDIDA', 'Grade sem "= [Wm x Cm]": célula de 0,5 m.'); }
      const [ox, oy, oz] = b.origem, piso = Math.round(oy / ctx.H);
      if (Math.abs(oy - piso * ctx.H) > 0.05) av.add(b.ln, 'bloco', 'Y_ARREDONDADO', 'Y = ' + oy + ' não é múltiplo do pé-direito (' + ctx.H + ' m): bloco no andar ' + piso + '.');
      const hP = b.alturaParede > 0 ? b.alturaParede : ctx.H, esp = b.espessura > 0 ? b.espessura : 0.15;
      const X = (c) => ox + c * cw, Z = (r) => oz + r * ch;
      ctx.bloco = { piso, cw, ch, hP, nome: b.nome };   /* [172ª] escadas (célula no sentido da subida), objetos de teto (altura da parede) */
      // matriz de caracteres (linhas mais curtas completadas com espaço)
      const g = [], lnDe = [];
      for (let r = 0; r < R; r++) {
        const lin = b.grade[r] ? Array.from(b.grade[r].txt) : [];
        if (lin.length > C && lin.slice(C).some((x) => !VAZIOS[x])) av.add(b.grade[r].ln, 'grade', 'LINHA_LONGA', 'Linha com ' + lin.length + ' caracteres (a grade tem ' + C + '): o excesso foi ignorado.');
        g.push(Array.from({ length: C }, (_, c) => lin[c] || ' ')); lnDe.push(b.grade[r] ? b.grade[r].ln : b.lnGrade);
      }
      const kind = g.map((l) => l.map(() => 0)), mask = g.map((l) => l.map(() => 0));
      const dentro = (r, c) => r >= 0 && r < R && c >= 0 && c < C;
      const tem = (r, c, d) => dentro(r, c) && kind[r][c] > 0 && (mask[r][c] & d);
      // 1) paredes
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const d = DIRS[g[r][c]]; if (d) { kind[r][c] = 1; mask[r][c] = d; } }
      // 2) portas: "porta" na horizontal / vertical (encostada numa parede), ou um "p" sozinho no meio de uma parede
      /* [175ª] + qualquer chave da legenda cujo modelo é PORTA (ex.: "por = porta azul de metal largura 0.8", pedido do usuário no esboço do
       * banheiro): a palavra-chave dentro da parede vira porta com a largura/tipo/cor dessa legenda. Chaves mais longas primeiro. */
      const tokensPorta = [{ tok: 'porta', spec: ctx.leg.porta || null }].concat(Object.keys(ctx.leg).filter((k) => k !== 'porta' && k.length > 1 && /^porta/.test(T.norm(ctx.leg[k].modelo || ''))).map((k) => ({ tok: k.toLowerCase(), spec: ctx.leg[k] }))).sort((a, b2) => b2.tok.length - a.tok.length);
      ctx.tokensPorta = tokensPorta.map((t) => t.tok);
      const portas = [];
      tokensPorta.forEach(({ tok, spec }) => {
        const n = tok.length;
        for (let r = 0; r < R; r++) { const s = g[r].join('').toLowerCase(); let i = s.indexOf(tok);
          while (i >= 0) { if (Array.from({ length: n }, (_, k) => k).every((k) => kind[r][i + k] === 0) && (tem(r, i - 1, E) || tem(r, i + n, W))) { for (let k = 0; k < n; k++) { kind[r][i + k] = 2; mask[r][i + k] = E | W; } portas.push({ r, c: i, horiz: true, spec, tok }); } i = s.indexOf(tok, i + 1); } }
        for (let c = 0; c < C; c++) { const s = g.map((l) => l[c]).join('').toLowerCase(); let i = s.indexOf(tok);
          while (i >= 0) { if (Array.from({ length: n }, (_, k) => k).every((k) => kind[i + k][c] === 0) && (tem(i - 1, c, S) || tem(i + n, c, N))) { for (let k = 0; k < n; k++) { kind[i + k][c] = 2; mask[i + k][c] = N | S; } portas.push({ r: i, c, horiz: false, spec, tok }); } i = s.indexOf(tok, i + 1); } }
      });
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (kind[r][c] || (g[r][c] !== 'p' && g[r][c] !== 'P')) continue;
        if (tem(r - 1, c, S) && tem(r + 1, c, N)) { kind[r][c] = 2; mask[r][c] = N | S; portas.push({ r, c, horiz: false }); }
        else if (tem(r, c - 1, E) && tem(r, c + 1, W)) { kind[r][c] = 2; mask[r][c] = E | W; portas.push({ r, c, horiz: true }); }
      }
      // 3) janelas: "j" repetidos encostados numa parede (horizontal primeiro, depois vertical)
      const janelas = [], ehJ = (r, c) => dentro(r, c) && kind[r][c] === 0 && (g[r][c] === 'j' || g[r][c] === 'J');
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (!ehJ(r, c) || ehJ(r, c - 1)) continue;
        let f = c; while (ehJ(r, f + 1)) f++;
        if (tem(r, c - 1, E) || tem(r, f + 1, W)) { for (let k = c; k <= f; k++) { kind[r][k] = 3; mask[r][k] = E | W; } janelas.push({ r, c0: c, c1: f, horiz: true }); }
      }
      for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
        if (!ehJ(r, c) || ehJ(r - 1, c)) continue;
        let f = r; while (ehJ(f + 1, c)) f++;
        if (tem(r - 1, c, S) || tem(f + 1, c, N)) { for (let k = r; k <= f; k++) { kind[k][c] = 3; mask[k][c] = N | S; } janelas.push({ c, r0: r, r1: f, horiz: false }); }
      }
      // 4) ligações e trechos de parede (cortados nos cruzamentos)
      const liga = (r, c, d) => { const [dr, dc] = PASSO[d]; return tem(r, c, d) && tem(r + dr, c + dc, OPOSTO[d]); };
      const trechos = [], usado = g.map((l) => l.map(() => false));
      const parede = (x1, z1, x2, z2, info) => { const w = Mapping.addWall(map, x1, z1, x2, z2, { height: hP, espessura: esp, piso }); w._bloco = b; trechos.push(Object.assign({ w }, info)); usado[info.r0][info.c0] = true;
        w._txt = info.horiz ? { l0: lnDe[info.r], l1: lnDe[info.r], c0: info.a, c1: info.b } : { l0: lnDe[info.a], l1: lnDe[info.b], c0: info.c, c1: info.c }; return w; };   /* [315ª] */
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (!kind[r][c] || !liga(r, c, E) || liga(r, c, W)) continue;
        let f = c; const cortes = [c];
        while (liga(r, f, E)) { f++; if (liga(r, f, E) && kind[r][f] === 1 && (liga(r, f, N) || liga(r, f, S))) cortes.push(f); }
        cortes.push(f);
        for (let k = 0; k < cortes.length - 1; k++) parede(X(cortes[k]), Z(r), X(cortes[k + 1]), Z(r), { horiz: true, r, a: cortes[k], b: cortes[k + 1], r0: r, c0: cortes[k] });
        for (let k = c; k <= f; k++) usado[r][k] = true;
      }
      for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
        if (!kind[r][c] || !liga(r, c, S) || liga(r, c, N)) continue;
        let f = r; const cortes = [r];
        while (liga(f, c, S)) { f++; if (liga(f, c, S) && kind[f][c] === 1 && (liga(f, c, E) || liga(f, c, W))) cortes.push(f); }
        cortes.push(f);
        for (let k = 0; k < cortes.length - 1; k++) parede(X(c), Z(cortes[k]), X(c), Z(cortes[k + 1]), { horiz: false, c, a: cortes[k], b: cortes[k + 1], r0: cortes[k], c0: c });
        for (let k = r; k <= f; k++) usado[k][c] = true;
      }
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (kind[r][c] !== 1 || usado[r][c] || [N, E, S, W].some((d) => liga(r, c, d))) continue;
        const vert = (mask[r][c] & (N | S)) && !(mask[r][c] & (E | W));   // bloco isolado: uma célula de parede
        if (vert) parede(X(c), Z(r) - ch / 2, X(c), Z(r) + ch / 2, { horiz: false, c, a: r, b: r, r0: r, c0: c, bloco: true });
        else parede(X(c) - cw / 2, Z(r), X(c) + cw / 2, Z(r), { horiz: true, r, a: c, b: c, r0: r, c0: c, bloco: true });
      }
      // 5) vãos nas paredes
      const lp = ctx.leg.porta, lj = ctx.leg.j;
      const larguraPorta = (lp && lp.largura > 0) ? lp.largura : 0.9;
      const vaoNa = (horiz, linhaOuCol, ini, fim, larg, ln, oQue) => {
        /* trecho que contém o centro do vão; ini/fim em metros ao longo do eixo */
        const meio = (ini + fim) / 2;
        const t = trechos.filter((k) => k.horiz === horiz && (horiz ? k.r === linhaOuCol : k.c === linhaOuCol)).map((k) => {
          const a = horiz ? Math.min(k.w.x1, k.w.x2) : Math.min(k.w.y1, k.w.y2), b2 = horiz ? Math.max(k.w.x1, k.w.x2) : Math.max(k.w.y1, k.w.y2);
          return { k, a, b: b2, d: meio < a ? a - meio : meio > b2 ? meio - b2 : 0 };
        }).sort((x, y) => x.d - y.d)[0];
        if (!t || t.d > Math.max(cw, ch)) { av.add(ln, oQue, 'SEM_PAREDE', oQue + ' fora de uma parede — ignorada.'); return null; }
        const len = t.b - t.a; let L = larg;
        if (L > len) { L = Math.max(0.3, len * 0.95); av.add(ln, oQue, 'VAO_MAIOR_QUE_PAREDE', oQue + ' de ' + TM().fmt(larg, 2) + ' m num trecho de ' + TM().fmt(len, 2) + ' m: reduzida para ' + TM().fmt(L, 2) + ' m.'); }
        let c0 = Math.max(t.a, Math.min(t.b - L, ini));
        return { w: t.k.w, pos: c0 + L / 2 - t.a, larg: L };
      };
      portas.forEach((p) => {
        const sp = (p.spec && p.spec !== lp) ? p.spec : null, extra = sp ? ASCIIMapParser.portaDaLegenda(sp) : {};
        const larg = extra.largura || larguraPorta, alt = extra.altura || ((lp && lp.altura > 0) ? lp.altura : 2.1);
        const ln = lnDe[p.r], ini = p.horiz ? X(p.c) - cw / 2 : Z(p.r) - ch / 2;
        const v = vaoNa(p.horiz, p.horiz ? p.r : p.c, ini, ini + larg, larg, ln, 'porta'); if (!v) return;
        const w = v.w, pt = { x: w.x1 + (w.x2 - w.x1) * v.pos / Math.hypot(w.x2 - w.x1, w.y2 - w.y1), z: w.y1 + (w.y2 - w.y1) * v.pos / Math.hypot(w.x2 - w.x1, w.y2 - w.y1) };
        const d = Mapping.addDoor(map, pt.x, pt.z, Object.assign({}, extra.campos || {}, { parentWallId: w.id, posAoLongoDaParede: v.pos, largura: v.larg, altura: alt, angulo: Math.atan2(w.y2 - w.y1, w.x2 - w.x1), piso }));
        if (d) d._txt = p.horiz ? { l0: lnDe[p.r], l1: lnDe[p.r], c0: p.c, c1: p.c + (p.tok ? Array.from(p.tok).length - 1 : 0) } : { l0: lnDe[p.r], l1: lnDe[Math.min(R - 1, p.r + (p.tok ? Array.from(p.tok).length - 1 : 0))], c0: p.c, c1: p.c };   /* [315ª] */
        if (d && extra.campos) Object.assign(d, extra.campos);   /* tipo/cor/abertura da legenda (addDoor pode ter preenchido o padrão) */
      });
      janelas.forEach((j) => {
        const ln = lnDe[j.horiz ? j.r : j.r0], ini = j.horiz ? X(j.c0) - cw / 2 : Z(j.r0) - ch / 2, fim = j.horiz ? X(j.c1) + cw / 2 : Z(j.r1) + ch / 2;
        const v = vaoNa(j.horiz, j.horiz ? j.r : j.c, ini, fim, fim - ini, ln, 'janela'); if (!v) return;
        const w = v.w, L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), pt = { x: w.x1 + (w.x2 - w.x1) * v.pos / L, z: w.y1 + (w.y2 - w.y1) * v.pos / L };
        const jn = Mapping.addWindow(map, pt.x, pt.z, { parentWallId: w.id, posAoLongoDaParede: v.pos, largura: v.larg, altura: (lj && lj.altura > 0) ? lj.altura : 1.2, alturaPeitoril: (lj && lj.peitoril != null) ? lj.peitoril : 1.0, angulo: Math.atan2(w.y2 - w.y1, w.x2 - w.x1), piso });
        if (jn) jn._txt = j.horiz ? { l0: lnDe[j.r], l1: lnDe[j.r], c0: j.c0, c1: j.c1 } : { l0: lnDe[j.r0], l1: lnDe[j.r1], c0: j.c, c1: j.c };   /* [315ª] */
      });
      // 6) objetos pela legenda (chave mais longa primeiro)
      const chaves = Object.keys(ctx.leg).filter((k) => k !== 'porta' && k !== 'j' && (ctx.tokensPorta || []).indexOf(k.toLowerCase()) < 0).sort((a, b2) => b2.length - a.length);
      for (let r = 0; r < R; r++) {
        let c = 0;
        while (c < C) {
          const ch0 = g[r][c];
          if (kind[r][c] || VAZIOS[ch0]) { c++; continue; }
          const k = chaves.find((kk) => { const a = Array.from(kk); return a.every((x, i) => c + i < C && !kind[r][c + i] && g[r][c + i] === x); });
          if (!k) {
            if (ctx.desconhecidos) { const dd = ctx.desconhecidos[ch0] || (ctx.desconhecidos[ch0] = { n: 0, ln: lnDe[r] }); dd.n++; }   /* [315ª] */
            if (!ctx.avisados[ch0]) { ctx.avisados[ch0] = true; av.add(lnDe[r], 'grade', 'CARACTERE_DESCONHECIDO', 'O caractere "' + ch0 + '" (coluna ' + c + ') não é parede, vão nem chave da legenda — ignorado (avisado só uma vez).'); }
            c++; continue;
          }
          const n = Array.from(k).length;
          { const antes = new Set((map.objects || []).map((x) => x.id)); this._objeto(ctx, ctx.leg[k], k, X(c + (n - 1) / 2), Z(r), piso, lnDe[r], n);
            (map.objects || []).forEach((x) => { if (!antes.has(x.id)) x._txt = { l0: lnDe[r], l1: lnDe[r], c0: c, c1: c + n - 1, chave: k }; }); }   /* [315ª] origem no texto */
          c += n;
        }
      }
      // [172ª] andares de cima ganham LAJE (com furo onde a escada de baixo chega) — criada no fim, depois de todos os blocos
      if (piso >= 1) {
        const ws = (map.walls || []).filter((w) => w._bloco === b), xs = [], zs = [];
        if (ws.length) ws.forEach((w) => { xs.push(w.x1, w.x2); zs.push(w.y1, w.y2); }); else { xs.push(ox, ox + (C - 1) * cw); zs.push(oz, oz + (R - 1) * ch); }
        ctx.lajes.push({ piso, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
      }
      (map.walls || []).forEach((w) => { if (w._bloco === b) delete w._bloco; });
    }

    /** Instancia o objeto (ou composto) de uma chave da legenda em (x, z). */
    _objeto(ctx, spec, chave, x, z, piso, ln, nCel) {
      const T = TM(), map = ctx.map, av = ctx.av;
      const angC = spec.dir ? T.anguloParaFrente(spec.dir[0], spec.dir[1]) : (spec.rot != null ? -spec.rot * T.RAD : null);
      if (T.ehComposto(spec.modelo)) return T.COMPOSTOS[T.norm(spec.modelo)](map, { x, z, angulo: angC, piso, avisos: av, linha: ln, tag: chave, mods: spec });
      const res = T.resolverModelo(spec.modelo);
      if (!res) { if (!ctx.avisados['m:' + chave]) { ctx.avisados['m:' + chave] = true; av.add(spec.ln || ln, 'legenda', 'MODELO_DESCONHECIDO', 'Chave "' + chave + '" = "' + spec.modelo + '": modelo não existe no catálogo — objetos ignorados.'); } return null; }
      if (!spec.padrao && !ctx.avisados['a:' + chave] && T.norm(res.tipo).replace(/-/g, '_') !== T.norm(spec.modelo)) { ctx.avisados['a:' + chave] = true; av.add(spec.ln || ln, 'legenda', 'MODELO_APROXIMADO', '"' + chave + '" = "' + spec.modelo + '" → "' + res.tipo + '" (' + T.rotulo(res.tipo) + ').', { nivel: 'info' }); }
      const ang = spec.dir ? T.anguloFrenteTipo(res.tipo, spec.dir[0], spec.dir[1]) : angC;
      // [172ª] ESCADA (eee): direção da legenda ("sobe para o sul"; "desce para o sul" = sobe para o norte), do Y do bloco até o andar de cima
      if (res.tipo === 'escada') {
        let dir = spec.dir;
        if (!dir) { dir = [0, -1]; if (!ctx.avisados['d:' + chave]) { ctx.avisados['d:' + chave] = true; av.add(spec.ln || ln, 'legenda', 'ESCADA_SEM_DIRECAO', '"' + chave + '": diga para onde a escada sobe (ex.: "escada que sobe para o sul") — usando norte.'); } }
        if (spec.desce) dir = [-dir[0], -dir[1]];
        const B = ctx.bloco || { cw: 0.5, ch: 0.5, hP: ctx.H }, ns = Math.abs(dir[1]) > Math.abs(dir[0]);
        const larg = spec.largura > 0 ? spec.largura : (ns ? Math.max(0.8, (nCel || 1) * B.cw) : 1.2);
        const e = T.criarEscada(map, { x, z, dir, piso, H: ctx.H, largura: larg, cel: ns ? B.ch : B.cw }); e._ln = ln;
        return e;
      }
      // [172ª] OBJETOS DE TETO (pr = projetor; "no teto" na legenda): Y = altura da parede do bloco − haste − altura do corpo, orientação invertida
      if (res.tipo === 'projetor' || spec.teto) {
        const B = ctx.bloco || { hP: ctx.H }, perfil = (window.OBJECT3D_PROFILES || {})[res.tipo] || {}, hCorpo = perfil.h || 0.1;
        const haste = res.tipo === 'projetor' ? (spec.haste != null ? spec.haste : 0.3) : (spec.haste || 0);
        const dirP = spec.dir || (res.tipo === 'projetor' ? T.direcaoMaisLonga(map, x, z, piso) : null);
        const o = T.criarObjeto(map, { tipo: res.tipo, x, z, angulo: dirP ? T.anguloFrenteTipo(res.tipo, dirP[0], dirP[1]) : (ang || 0), elevacao: Math.max(0, B.hP - haste - hCorpo - (res.tipo === 'projetor' ? 0.034 : 0)), piso,
          extra: Object.assign({}, res.extra, { noTeto: true }, res.tipo === 'projetor' ? { projetor: { teto: true, haste, ligado: false } } : {}) });
        return o;
      }
      const deParede = spec.parede || T.ehDeParede(res.tipo);
      let elev = spec.elevacao != null ? spec.elevacao : (spec.altura != null ? spec.altura : (deParede ? (T.DE_PAREDE[res.tipo] != null ? T.DE_PAREDE[res.tipo] : 1.5) : null));
      const o = T.criarObjeto(map, { tipo: res.tipo, x, z, angulo: ang || 0, elevacao: elev, piso, extra: Object.assign({}, res.extra, spec.teto ? { noTeto: true } : {}) });
      if (o && spec.tam) { o.largura = spec.tam[0]; o.profundidade = spec.tam[1]; if (spec.tam[2] > 0) o.altura = spec.tam[2]; }   /* [321ª] tamanho real (vigas, pisos…) em vez do padrão do tipo */
      if (o && spec.elevacao != null) { o.elevacao = spec.elevacao; o.semY0 = true; o._elevAuto = false; }   /* [321ª] elevação dada: sem empilhamento automático (pisos não sobem em cima de vigas) */
      if (deParede) { if (!T.fixarNaParede(map, o, 1.5)) av.add(ln, chave, 'SEM_PAREDE', '"' + chave + '" (' + res.tipo + ') vai na parede, mas não há parede a menos de 1,5 m.'); }
      else if (ang == null) {
        /* de costas para a parede quando encostado nela */
        const fp = Mapping.objectFootprintFor(o), prof = fp.profundidade || (fp.raio ? fp.raio * 2 : 0.5);
        const pw = T.paredeMaisProxima(map, o.x, o.y, prof / 2 + 0.4, piso);
        if (pw) o.angulo = T.anguloFrenteTipo(o.tipo, pw.nx, pw.nz);
      }
      return o;
    }

    // ═════════════════════════════ EXPORTAÇÃO ═════════════════════════════
    /** [172ª] Agrupa por andar e, dentro do andar, por CONJUNTOS DE PAREDES LIGADAS (pontas que se tocam ou cruzam, até 6 cm) — cada conjunto
     *  vira um bloco com a sua própria origem (salas isoladas não geram uma grade gigante entre elas). Objetos vão para o conjunto cuja caixa
     *  (+60 cm) os contém; os que sobram formam grupos por proximidade (≤ 5 m). Nome do bloco = cômodo que contém o centro, senão "Bloco N". */
    _grupos(map, walls, obs) {
      const pisos = Array.from(new Set(walls.map((w) => w.piso || 0).concat(obs.map((o) => o.piso || 0)))).sort((a, b) => a - b), out = [];
      const dSeg = (px, pz, w) => { const dx = w.x2 - w.x1, dz = w.y2 - w.y1, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - w.x1) * dx + (pz - w.y1) * dz) / l)); return Math.hypot(px - w.x1 - dx * t, pz - w.y1 - dz * t); };
      const cruza = (a, b) => { const d = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const A = [a.x1, a.y1], B = [a.x2, a.y2], C = [b.x1, b.y1], D = [b.x2, b.y2]; return d(A, B, C) * d(A, B, D) < 0 && d(C, D, A) * d(C, D, B) < 0; };
      const comodos = (map.eletrica && map.eletrica.comodos) || [];
      const dentroPol = (x, z, pts) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };
      let nBloco = 0;
      pisos.forEach((piso) => {
        const ws = walls.filter((w) => (w.piso || 0) === piso), pai = ws.map((_, i) => i), acha = (i) => (pai[i] === i ? i : (pai[i] = acha(pai[i])));
        for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) {
          const a = ws[i], b = ws[j];
          if (Math.min(dSeg(a.x1, a.y1, b), dSeg(a.x2, a.y2, b), dSeg(b.x1, b.y1, a), dSeg(b.x2, b.y2, a)) < 0.06 || cruza(a, b)) pai[acha(i)] = acha(j);
        }
        const comps = new Map(); ws.forEach((w, i) => { const r = acha(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(w); });
        const gs = [...comps.values()].map((l) => { const xs = l.flatMap((w) => [w.x1, w.x2]), zs = l.flatMap((w) => [w.y1, w.y2]); return { piso, ws: l, os: [], x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
        const soltos = [];
        obs.filter((o) => (o.piso || 0) === piso).forEach((o) => {
          const cand = gs.filter((g) => o.x >= g.x0 - 0.6 && o.x <= g.x1 + 0.6 && o.y >= g.z0 - 0.6 && o.y <= g.z1 + 0.6).sort((a, b) => (a.x1 - a.x0) * (a.z1 - a.z0) - (b.x1 - b.x0) * (b.z1 - b.z0));
          if (cand.length) cand[0].os.push(o); else soltos.push(o);
        });
        // objetos fora de qualquer conjunto de paredes: aglomerados por proximidade (≤ 5 m)
        soltos.forEach((o) => { const g = gs.find((x) => !x.ws.length && x.os.some((p) => Math.hypot(p.x - o.x, p.y - o.y) <= 5)); if (g) g.os.push(o); else gs.push({ piso, ws: [], os: [o] }); });
        gs.forEach((g) => {
          const xs = g.ws.flatMap((w) => [w.x1, w.x2]).concat(g.os.map((o) => o.x)), zs = g.ws.flatMap((w) => [w.y1, w.y2]).concat(g.os.map((o) => o.y));
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
          const k = comodos.find((c) => (c.piso || 0) === piso && (c.pontos || []).length > 2 && dentroPol(cx, cz, c.pontos));
          nBloco++; g.nome = (k ? (k.rotulo || k.id) : (g.ws.length ? 'Bloco ' + nBloco : 'Objetos soltos ' + nBloco)) + (piso ? ' — andar ' + piso : '');
          out.push(g);
        });
      });
      return out;
    }

    /** Texto da planta em ASCII (um bloco por sala/conjunto de paredes ligadas, em cada andar). opc.celula = tamanho da célula (m); padrão automático (≥ 0,2 m). */
    toText(map, opc) {
      opc = opc || {};
      const T = TM(), f = T.fmt, H = map.alturaPiso || 2.8, S2 = window.PCSim;
      const obs = (map.objects || []).filter((o) => !(o.tipo === 'piso' && o.lajeDoAndar != null)), walls = map.walls || [];   /* lajes geradas pela importação voltam sozinhas */
      const grupos = this._grupos(map, walls, obs);
      // compostos (mesa + PC + monitor em cima) → "g"; os objetos consumidos não viram caractere próprio
      const consumidos = new Set(), compostos = [];
      const cl = (o) => (S2 ? S2.classeDe(o.tipo) : null);
      obs.filter((o) => o.tipo === 'mesa').forEach((m) => {
        const top = Mapping.objectTopHeight(m), fp = Mapping.objectFootprintFor(m), L = (fp.largura || 1.2) / 2 + 0.02, P = (fp.profundidade || 0.6) / 2 + 0.02;
        const loc = (o) => { const th = -(m.angulo || 0), c = Math.cos(th), s = Math.sin(th), dx = o.x - m.x, dz = o.y - m.y; return { lx: dx * c - dz * s, lz: dx * s + dz * c }; };
        const filhos = obs.filter((o) => o !== m && (o.piso || 0) === (m.piso || 0) && Math.abs((o.elevacao || 0) - top) < 0.06 && ['desktop', 'monitor', 'teclado', 'mouse'].indexOf(cl(o)) >= 0 && (() => { const p = loc(o); return Math.abs(p.lx) <= L && Math.abs(p.lz) <= P; })());
        if (!filhos.some((o) => cl(o) === 'desktop') || !filhos.some((o) => cl(o) === 'monitor')) return;
        const ids = new Set(filhos.map((o) => o.id));
        const toms = (map.pcCabos || []).filter((k) => ids.has(k.a.obj) || ids.has(k.b.obj)).map((k) => (ids.has(k.a.obj) ? k.b.obj : k.a.obj)).filter((id) => { const o = obs.find((x) => x.id === id); return o && cl(o) === 'tomada'; });
        [m].concat(filhos).forEach((o) => consumidos.add(o.id)); toms.forEach((id) => consumidos.add(id));
        compostos.push({ m, piso: m.piso || 0 });
      });
      // legenda: uma chave por (tipo, direção)
      const reservado = { p: 1, j: 1, e: 1, g: 1, o: 1, t: 1 }, usadas = { eee: true, pr: true }, legenda = [], chaveDe = {};
      const chavesEsc = ['eee', 'EEE', 'e2e', 'e3e', 'e4e', 'e5e'], chavesPr = ['pr', 'PR', 'p2r', 'p3r'];
      const pool = 'cmarxlbkdfhinqsuvwyzABCDFGHIKLMNOQRSTUVWXYZ123456789@$%&*!?;~^'.split('');
      const chave = (modelo, dir, sufixo) => {
        const id = modelo + '|' + (dir || '') + '|' + (sufixo || ''); if (chaveDe[id]) return chaveDe[id];
        let k = null;
        if (modelo === 'estacao_trabalho' && !usadas.g) k = 'g';
        if (modelo === 'escada') { k = chavesEsc.find((x) => !chaveDe['#' + x]) || null; if (k) chaveDe['#' + k] = 1; }
        if (modelo === 'projetor' && /teto/.test(sufixo || '')) { k = chavesPr.find((x) => !chaveDe['#' + x]) || null; if (k) chaveDe['#' + k] = 1; }
        if (!k) { const l = T.norm(T.rotulo(modelo) || modelo).charAt(0); if (l && !usadas[l] && !reservado[l] && /[a-z]/.test(l)) k = l; }
        if (!k) k = pool.find((x) => !usadas[x] && !reservado[x]);
        if (!k) { let i = 1; while (usadas['z' + i]) i++; k = 'z' + i; }
        usadas[k] = true; chaveDe[id] = k;
        legenda.push(k + ' = ' + modelo + (modelo === 'escada' ? (dir ? ' que sobe para o ' + dir : '') : (dir ? ' virado para o ' + dir : '')) + (sufixo ? ' ' + sufixo : ''));
        return k;
      };
      const out = [];
      out.push('# ════════════════════════════════════════════════════════════════════════════');
      out.push('# PLANTA EM TEXTO (ASCIIMapParser) — catalogacao-itens — exportada em ' + new Date().toLocaleString('pt-BR'));
      out.push('# Um bloco por sala/conjunto de paredes ligadas, em cada andar: cabeçalho \'nome\' [X, Y, Z] (origem; Y = andar × altura_piso),');
      out.push('# "grade [colunas x linhas] = [largura x comprimento]" e a grade. "eee" = escada (sobe até o andar de cima), "pr" = projetor no teto.');
      out.push('# O caractere da coluna c, linha l fica em (X + c·célula, Y, Z + l·célula). Paredes em box-drawing; "porta" e "j" = vãos.');
      out.push('# Exportação APROXIMADA (tudo encaixado na grade). Para ida e volta sem perda use "texto com tags".');
      out.push('# Abra num editor com fonte monoespaçada e sem quebra automática de linha.');
      out.push('# ════════════════════════════════════════════════════════════════════════════');
      out.push('nome: ' + String(map.nome || 'Planta').replace(/[\r\n]+/g, ' '));
      out.push('altura_piso ' + f(H));
      const avisosExp = [];
      const larguras = (map.portas || []).map((d) => +(+d.largura || 0.9).toFixed(2));
      const larguraPorta = larguras.length ? +Object.entries(larguras.reduce((a, v) => { a[v] = (a[v] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1])[0][0] : 0.9;
      const jan = (map.janelas || [])[0];
      const exatoLinhas = [], exatoSoltos = [], limpa = (o) => { const d = {}; Object.keys(o).forEach((k) => { if (/^_/.test(k) || ['id', 'layerId', 'criadoEm', 'itemIds', 'components', 'nome'].indexOf(k) >= 0) return; d[k] = o[k]; }); return d; };
      grupos.forEach((grp) => {
        const piso = grp.piso, ws = grp.ws, os = grp.os, exatoGrp = [];
        const xs = [], zs = []; ws.forEach((w) => { xs.push(w.x1, w.x2); zs.push(w.y1, w.y2); }); os.forEach((o) => { xs.push(o.x); zs.push(o.y); });
        if (!xs.length) return;
        const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs), ext = Math.max(maxX - minX, maxZ - minZ);
        const s = opc.celula > 0 ? opc.celula : Math.max(0.2, Math.ceil(ext / 160 / 0.05) * 0.05);
        const ox = Math.floor(minX / s) * s, oz = Math.floor(minZ / s) * s;
        const C = Math.round((maxX - ox) / s) + 2, R = Math.round((maxZ - oz) / s) + 2;
        const cx = (x) => Math.round((x - ox) / s), rz = (z) => Math.round((z - oz) / s);
        const mk = Array.from({ length: R }, () => new Array(C).fill(0)), parede = Array.from({ length: R }, () => new Array(C).fill(false)), diag = Array.from({ length: R }, () => new Array(C).fill(false));
        const txt = Array.from({ length: R }, () => new Array(C).fill(' '));
        const marca = (r, c, m) => { if (r >= 0 && r < R && c >= 0 && c < C) { mk[r][c] |= m; parede[r][c] = true; } };
        const info = new Map();   // parede → { horiz, linha/coluna, a, b } na grade
        ws.forEach((w) => {
          const c1 = cx(w.x1), r1 = rz(w.y1), c2 = cx(w.x2), r2 = rz(w.y2);
          if (r1 === r2) { const a = Math.min(c1, c2), b = Math.max(c1, c2); for (let c = a; c <= b; c++) marca(r1, c, (c > a ? W : 0) | (c < b ? E : 0)); info.set(w, { horiz: true, r: r1, a, b }); }
          else if (c1 === c2) { const a = Math.min(r1, r2), b = Math.max(r1, r2); for (let r = a; r <= b; r++) marca(r, c1, (r > a ? N : 0) | (r < b ? S : 0)); info.set(w, { horiz: false, c: c1, a, b }); }
          else {
            /* diagonal: escada de células 4-conectadas em "█" */
            let c = c1, r = r1; const dc = Math.sign(c2 - c1), dr = Math.sign(r2 - r1), nC = Math.abs(c2 - c1), nR = Math.abs(r2 - r1);
            let i = 0, j = 0; marca(r, c, 0); diag[r][c] = true;
            while (i < nC || j < nR) { if ((i + 0.5) / nC < (j + 0.5) / nR) { c += dc; i++; } else { r += dr; j++; } marca(r, c, 0); if (r >= 0 && r < R && c >= 0 && c < C) diag[r][c] = true; }
            avisosExp.push('parede ' + (w.nome || w.id) + ' (andar ' + piso + ') diagonal: desenhada em degraus de "█"');
          }
        });
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (parede[r][c]) txt[r][c] = diag[r][c] ? '█' : (CHAR[mk[r][c]] || '┼');
        // vãos
        const escreveVao = (el, porta) => {
          const w = el.parentWallId && ws.find((ww) => ww.id === el.parentWallId), inf = w && info.get(w);
          if (!inf) { if ((el.piso || 0) === piso) avisosExp.push((porta ? 'porta ' : 'janela ') + (el.nome || el.id) + ' fora de parede reta: não desenhada'); return; }
          const p = Mapping.resolveDoorWindowPos(map, el), L = el.largura || (porta ? 0.9 : 1.2);
          const ini = (inf.horiz ? p.x : p.y) - L / 2, o0 = inf.horiz ? ox : oz;
          if (porta) {
            let k0 = Math.round((ini - o0) / s + 0.5);
            if (inf.horiz) {
              if (inf.b - inf.a - 1 < 5) { avisosExp.push('porta ' + (el.nome || el.id) + ': parede curta demais para escrever "porta"'); txt[inf.r][Math.max(inf.a + 1, Math.min(inf.b - 1, k0))] = 'p'; return; }
              k0 = Math.max(inf.a + 1, Math.min(inf.b - 5, k0)); 'porta'.split('').forEach((ch, i) => { txt[inf.r][k0 + i] = ch; });
            } else { k0 = Math.max(inf.a + 1, Math.min(inf.b - 1, k0)); txt[k0][inf.c] = 'p'; }
          } else {
            const fim = ini + L; let k0 = Math.round((ini - o0) / s + 0.5), k1 = Math.round((fim - o0) / s - 0.5); if (k1 < k0) k1 = k0;
            k0 = Math.max(inf.a + 1, k0); k1 = Math.min(inf.b - 1, k1);
            for (let k = k0; k <= k1; k++) { if (inf.horiz) { if (txt[inf.r][k] === '─') txt[inf.r][k] = 'j'; } else if (txt[k][inf.c] === '│') txt[k][inf.c] = 'j'; }
          }
        };
        (map.portas || []).forEach((d) => escreveVao(d, true)); (map.janelas || []).forEach((j) => escreveVao(j, false));
        // objetos
        const livre = (r, c) => r >= 0 && r < R && c >= 0 && c < C && txt[r][c] === ' ';
        const poe = (k, x, z, nome) => {
          const a = Array.from(k), r0 = rz(z), c0 = cx(x) - Math.floor((a.length - 1) / 2);
          for (let raio = 0; raio <= 3; raio++) for (let dr = -raio; dr <= raio; dr++) for (let dc = -raio; dc <= raio; dc++) {
            if (Math.max(Math.abs(dr), Math.abs(dc)) !== raio) continue;
            if (a.every((_, i) => livre(r0 + dr, c0 + dc + i))) { a.forEach((ch, i) => { txt[r0 + dr][c0 + dc + i] = ch; }); return { r: r0 + dr, c: c0 + dc }; }
          }
          avisosExp.push('objeto ' + nome + ' (andar ' + piso + ') sem célula livre por perto: não desenhado'); return false;
        };
        compostos.filter((k) => grp.os.indexOf(k.m) >= 0).forEach((k) => poe(chave('estacao_trabalho', T.direcaoDaFrente('mesa', k.m.angulo)), k.m.x, k.m.y, k.m.nome || k.m.id));
        os.forEach((o) => {
          if (consumidos.has(o.id)) return;
          if (o.tipo === 'escada') {
            /* o "eee" marca o 1º degrau: centro − sentido × (profundidade/2 − meia célula) */
            const a = o.angulo || 0, gx = -Math.sin(a), gz = Math.cos(a), P = o.profundidade || 3, k = P / 2 - s / 2;
            poe(chave('escada', T.direcaoDaFrente('escada', a), 'largura ' + f(o.largura || 1.2, 2)), o.x - gx * k, o.y - gz * k, o.nome || o.id); return;
          }
          if (o.tipo === 'projetor' && o.projetor && o.projetor.teto) { poe(chave('projetor', T.direcaoDaFrente('projetor', o.angulo), 'no teto haste ' + f(o.projetor.haste || 0.3, 2)), o.x, o.y, o.nome || o.id); return; }
          const deParede = T.ehDeParede(o.tipo);
          /* [321ª] tamanho real e elevação na legenda (antes as vigas e os pisos voltavam com o tamanho padrão e empilhados uns nos outros);
             ângulo que não é norte/sul/leste/oeste vai em graus ("rot") */
          let suf = deParede ? 'na parede' : '', dir = null;
          if (!deParede) {
            const fp = Mapping.objectFootprintFor ? Mapping.objectFootprintFor(o) : o, q = (v) => +(+v).toFixed(2), L = +o.largura || fp.largura, Pp = +o.profundidade || fp.profundidade, A = +o.altura;
            if (L > 0 && Pp > 0) suf += 'tam ' + [q(L), q(Pp)].concat(A > 0 ? [q(A)] : []).join('x');
            suf += ' elev ' + q(+o.elevacao || 0);   /* sempre (mesmo 0): sem ela a leitura empilha o objeto no que estiver embaixo */
            const ag = ((o.angulo || 0) * 180 / Math.PI) % 90; if (Math.abs(ag) > 2 && Math.abs(Math.abs(ag) - 90) > 2) suf += ' rot ' + q(-(o.angulo || 0) * 180 / Math.PI); else dir = T.direcaoDaFrente(o.tipo, o.angulo);
            suf = suf.trim();
          }
          const okPoe = poe(chave(o.tipo, dir, suf), o.x, o.y, o.nome || o.id);
          if (okPoe && opc.exato) exatoGrp.push({ r: okPoe.r, c: okPoe.c, o });
          else if (!okPoe && opc.exato) exatoSoltos.push(o);   /* sem célula livre: vai inteiro na seção exato ("@+") */
        });
        // a grade cresce para fora? (objeto empurrado para fora) — corta colunas/linhas vazias do fim
        let Rf = R; while (Rf > 1 && txt[Rf - 1].every((x) => x === ' ')) Rf--;
        if (Rf === 1 && txt[0].every((x) => x === ' ')) return;   /* [321ª] bloco sem nada desenhado (tudo foi para a seção exato): não escreve uma grade vazia */
        let Cf = 1; txt.slice(0, Rf).forEach((l) => { for (let c = C - 1; c >= 0; c--) if (l[c] !== ' ') { Cf = Math.max(Cf, c + 1); break; } });
        const altW = ws.length ? +Object.entries(ws.reduce((a, w) => { const v = f(w.height || H, 2); a[v] = (a[v] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1])[0][0] : H;
        const espW = ws.length ? +Object.entries(ws.reduce((a, w) => { const v = f(w.espessura || 0.12, 3); a[v] = (a[v] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1])[0][0] : 0.15;
        out.push('');
        out.push("'" + grp.nome.replace(/['"\[\]]/g, '') + "' [" + f(ox) + ', ' + f(piso * H) + ', ' + f(oz) + ']');
        out.push('grade [' + Cf + ' x ' + Rf + '] = [' + f(Cf * s) + 'm x ' + f(Rf * s) + 'm]');
        out.push('altura_parede ' + f(altW)); out.push('espessura ' + f(espW));
        const l0 = out.length + 1;   /* nº (1-based) da linha da 1ª fileira da grade no arquivo */
        for (let r = 0; r < Rf; r++) out.push(txt[r].slice(0, Cf).join('').replace(/\s+$/, ''));
        exatoGrp.forEach((e) => { if (e.r < Rf) exatoLinhas.push('@' + (l0 + e.r) + ':' + e.c + ' ' + JSON.stringify(limpa(e.o))); });
      });
      out.push('');
      out.push('legenda:');
      out.push('porta = largura ' + f(larguraPorta));
      out.push('j = janela peitoril ' + f(jan ? (jan.alturaPeitoril != null ? jan.alturaPeitoril : 1) : 1) + ' altura ' + f(jan ? jan.altura || 1.2 : 1.2));
      legenda.forEach((l) => out.push(l));
      exatoSoltos.forEach((o) => exatoLinhas.push('@+ ' + JSON.stringify(limpa(o))));
      if (opc.exato && exatoLinhas.length) { out.push(''); out.push('# MAPA EXATO: cada linha "@linha:coluna {campos}" dá os valores exatos do objeto escrito naquela célula (posição, elevação, ângulo, tamanho…).'); out.push('exato:'); exatoLinhas.forEach((l) => out.push(l)); }
      if (avisosExp.length) { out.push(''); out.push('# Avisos da exportação:'); avisosExp.forEach((a) => out.push('#   - ' + a)); }
      out.push('');
      return out.join('\n');
    }
    /** Gera a planta ASCII do mapa (ou do ativo) e baixa "maquete_planta_ascii.txt". Devolve o texto. */
    exportToASCIIMap(map, nome, opc) {
      map = map || (window.MapView && MapView._map) || (window.View3D && View3D._map);
      if (!map) throw new Error('Nenhum mapa aberto.');
      const texto = this.toText(map, opc);
      TM().baixar(texto, nome || 'maquete_planta_ascii.txt');
      return texto;
    }

    /** Arquivo de EXEMPLO comentado (fictício). */
    static exemplo() {
      return [
        '# ════════════════════════════════════════════════════════════════════════════',
        '# EXEMPLO COMENTADO — PLANTA EM TEXTO (ASCIIMapParser) — mapa FICTÍCIO',
        '# ════════════════════════════════════════════════════════════════════════════',
        '# Abra num editor com fonte MONOESPAÇADA e sem quebra automática de linha (o desenho precisa ficar alinhado).',
        '# Linhas começadas por "#" são comentários.',
        '#',
        '# CABEÇALHO DA GRADE:  grade [colunas x linhas] = [largura(X) x comprimento(Z)]',
        '#   (no 1º bloco abaixo) 31 colunas × 10 linhas = 9,3 m × 7,0 m → cada célula tem 9,3/31 = 0,30 m em X e 7,0/10 = 0,70 m em Z.',
        '#   O caractere da coluna c, linha l fica centrado em (origem.X + c × 0,30, origem.Y, origem.Z + l × 0,70).',
        '#   Para várias salas/andares no mesmo arquivo, comece cada bloco com  \'nome\' [X, Z]  ou  \'nome\' [X, Y, Z]  (Y = 2.8 → 1º andar).',
        '#',
        '# PAREDES:  │ ─ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ (ou ║ ═ ╔ ╗ ╚ ╝ ╠ ╣ ╦ ╩ ╬, ou | - +, ou █).',
        '#   Cada caractere liga só para os lados que desenha: ┌ liga para a direita e para baixo; ┬ para os lados e para baixo.',
        '# VÃOS:  a palavra "porta" dentro da parede = porta (começa na borda do "p"; largura na legenda "porta = largura 0.9").',
        '#        Em parede vertical, um "p" sozinho (ou "porta" escrita de cima para baixo).',
        '#        "j" repetidos (jjjjj) = janela do tamanho exato dessas células (peitoril e altura na legenda "j = …").',
        '# VAZIO:  "." e espaço.   OBJETOS: qualquer outro caractere é procurado na legenda (a chave mais longa primeiro: "re" antes de "r").',
        '#   "g" = estação de trabalho: mesa + gabinete + monitor + teclado + mouse + tomada, com os cabos já ligados;',
        '#         a mesa fica de costas para a parede mais próxima.',
        '#   Relógio, tomada, interruptor, quadro e extintor vão para a parede mais próxima sozinhos ("na parede" força os outros).',
        '#   "virado para o norte|sul|leste|oeste" = para onde aponta a FRENTE do objeto (norte = para cima na planta).',
        '#   "eee" = escada até o andar de cima (a Ovelha e o Urso só trocam de andar por ela); "pr" = projetor no teto.',
        '',
        'nome: Escritório de exemplo (ASCII)',
        'altura_piso 2.8',
        '',
        "'Escritório' [0, 0]",
        'grade [31 x 10] = [9.3m x 7.0m]',
        'altura_parede 2.8',
        'espessura 0.15',
        '┌──jjjjjj──────┬────jjjjj─────┐',
        '│..g.....g..re.│..........rd..│',
        '│..c.....c.....│..............│',
        '│..............│..............│',
        '│..............p..............│',
        '│.....pr.......│....m.........│',
        '│..............│..............│',
        '│r.............│..............│',
        '│a.............│.........eee.x│',
        '└──────porta───┴────porta─────┘',
        '',
        '# 2º BLOCO: um andar acima (Y = 2.8 = altura_piso), sobre a sala da direita. A escada "eee" de baixo chega aqui;',
        '# a laje deste andar é criada sozinha, com o furo da escada.',
        "'Mezanino' [4.5, 2.8, 0]",
        'grade [16 x 10] = [4.8m x 7.0m]',
        'altura_parede 2.6',
        '┌──jjjj────────┐',
        '│..g...........│',
        '│..c...........│',
        '│..............│',
        '│..............│',
        '│..............│',
        '│..............│',
        '│..............│',
        '│..............│',
        '└──────────────┘',
        '',
        'legenda:',
        '# chave = modelo do catálogo (ou nome parecido) [modificadores]',
        'porta = largura 0.9',
        'j = janela peitoril 1.0 altura 1.2',
        'g = estacao_trabalho',
        'c = cadeira_ergonomica virada para o norte',
        're = relogio_analogico_continuo',
        'rd = relogio_digital_7_segmentos',
        'r = rack_servidor',
        'a = armario',
        'm = mesa_escritorio',
        'x = extintor na parede',
        '# eee = escada: a 1ª célula é o 1º degrau; sobe até o andar de cima (altura_piso). "desce para o sul" = sobe para o norte.',
        'eee = escada que sobe para o norte',
        '# pr = projetor preso no teto (corpo invertido, haste de 30 cm), virado para a parede mais longe se não disser a direção.',
        'pr = projetor no teto haste 0.3',
        '',
      ].join('\n');
    }
  }

  /** [175ª] Legenda de porta → { largura, altura, campos:{tipo, colorRGB, abertura} }. Ex.: "porta azul de metal largura 0.8",
   *  "porta metal_amarela_1f", "porta de madeira abre para a esquerda". O tipo vem do catálogo de portas (DOOR_TYPES) quando o nome aparece. */
  ASCIIMapParser.portaDaLegenda = function (spec) {
    const T = TM(), txt = T.norm(spec.texto || spec.modelo || ''), out = { campos: {} };
    if (spec.largura > 0) out.largura = spec.largura; if (spec.altura > 0) out.altura = spec.altura;
    const D = window.DOOR_TYPES || {}, tipo = Object.keys(D).sort((a, b) => b.length - a.length).find((k) => k !== 'padrao' && txt.indexOf(T.norm(k)) >= 0);
    if (tipo) { out.campos.tipo = tipo; if (window.MetalDoors && MetalDoors.presetDe) { const pr = MetalDoors.presetDe(tipo); if (pr.largura && !out.largura) out.largura = pr.largura; if (pr.altura && !out.altura) out.altura = pr.altura; } }
    else if (/madeira/.test(txt)) out.campos.tipo = 'madeira'; else if (/metal|ferro|aco/.test(txt)) out.campos.tipo = 'metal';
    const CORES = { azul: [37, 84, 160], vermelh: [150, 50, 40], amarel: [242, 195, 24], branc: [235, 235, 232], cinza: [140, 145, 150], verde: [47, 140, 70], marrom: [110, 52, 36], preta: [30, 30, 32], preto: [30, 30, 32] };
    const cor = Object.keys(CORES).find((c) => txt.indexOf(c) >= 0); if (cor) out.campos.colorRGB = CORES[cor].slice();
    if (/esquerda/.test(txt)) out.campos.abertura = 'esquerda'; else if (/direita/.test(txt)) out.campos.abertura = 'direita';
    return out;
  };

  window.ASCIIMapParser = ASCIIMapParser;
})();
