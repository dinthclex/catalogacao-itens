/* js/core/TextDataBridge.js — [171ª rodada, 06/10/2026] MAPA EM TEXTO COM TAGS (window.TextDataBridge).
 *
 * Pedido (1 prompt-IA mapas em texto.txt): "módulo de exportação e importação universal baseado em arquivos de texto plano .txt" — uma linha
 * por elemento, propriedades separadas por "|", linhas em branco e começadas por "#" são comentários.
 *
 * FORMATO (cada propriedade é "chave:valor"; a ordem das chaves é livre — também vale a forma POSICIONAL, só os valores na ordem abaixo):
 *   META|nome:Predio Comercial|versao:1.0|clima:CLEAN|tempo:14.5            clima = CLEAN | CLOUDY | RAIN | STORM; tempo = hora do cenário (0–24)
 *       extras: alturaPiso:2.8 (pé-direito de cada andar) · id:<id do mapa de origem>
 *   ROOM|id:room_ti|nome:Setor de TI|pontos:0,0;10,0;10,8;0,8               polígono no plano XZ (pontos "x,z" separados por ";") → cômodo
 *       extra: piso:0
 *   WALL|id:w1|de:0,0|ate:10,0|altura:2.8|espessura:0.15                     parede do ponto A ao ponto B (X,Z em metros)
 *       extras: piso:N · nome:… · dados:… (demais propriedades, JSON codificado)
 *   DOOR|id:d1|paredeId:w1|distanciaInicial:2.0|largura:0.9|altura:2.1     vão a partir do INÍCIO da parede ("de") até a borda do vão
 *   WINDOW|id:win1|paredeId:w2|distanciaInicial:3.5|largura:1.5|altura:1.2|peitoril:1.0
 *       extras: nome · dados · (porta/janela solta, sem parede: pos:x,z|angulo:graus)
 *   OBJ|id:pc1|modelo:mesa_escritorio|pos:3.5,0.0,4.2|rot:0,90,0|escala:1,1,1
 *       modelo = tipo do catálogo do app OU um nome livre (resolvido por TextMapas.resolverModelo) OU um composto ("estacao_trabalho");
 *       pos = X,Y,Z (Y = altura da base no mundo; com só "X,Z" o objeto empilha sozinho no que estiver embaixo); rot = graus (só o Y gira);
 *       extras: piso:N · dim:largura,profundidade,altura (ganha da escala) · cor:#rrggbb · nome:… · patrimonio:123,456 · parede:sim · dados:…
 *   NODE|id:node_pc1|tipo:PC|ip:192.168.1.10|parent:room_ti                 nó lógico (rede/elétrica); extra obj:<id do OBJ>
 *       Sem "obj", o nó se liga ao OBJ de mesmo id (ou ao id sem o prefixo "node_"); um nó PC ligado a uma MESA vira o gabinete em cima dela.
 *       Sem objeto nenhum, um nó com "parent" num cômodo cria o aparelho no meio do cômodo (PC, SWITCH, AP, IMPRESSORA, NOBREAK, SERVIDOR…).
 *   WIRE|de:node_pc1|ate:switch_principal|tipo:RJ45|comprimento:12.4       cabo: RJ45 | AC (energia) | HDMI | DP | VGA | USB | USBC | P2 | ELETRICA
 *       extras: portaDe:… · portaAte:… · ladoDe/ladoAte:tras (patch panel) · cabo:cat6 …
 *       O cabo vira físico quando os dois lados existem e a ligação é válida (simulador de PC / engine de rede / interruptor→lâmpada);
 *       senão fica só LÓGICO em map.grafoLogico (com aviso).
 *
 * IMPORTAÇÃO — ordem estrita, seja qual for a ordem das linhas no arquivo: 1º META e ROOM → 2º WALL → 3º DOOR/WINDOW → 4º OBJ → 5º NODE/WIRE.
 *   Referência inválida (porta numa parede que não existe, WIRE para um nó que não existe, modelo desconhecido, id repetido…) = a linha é
 *   PULADA e entra num aviso estruturado { linha, tag, codigo, msg } (também no console). O mapa NÃO é gravado aqui: quem chama decide
 *   (TextMapas.aplicar → dispose da cena antiga + DB.saveMap no IndexedDB).
 * EXPORTAÇÃO — exportToTXT(map) devolve o texto (com cabeçalhos explicativos) e baixa "maquete_cenario.txt".
 *
 * EXEMPLO DE MAPEAMENTO (linha → dados do app):
 *   WALL|id:w1|de:0,0|ate:10,0|altura:2.8|espessura:0.15   → map.walls.push({ id:'w1', x1:0, y1:0, x2:10, y2:0, height:2.8, espessura:0.15, piso:0 })
 *   DOOR|id:d1|paredeId:w1|distanciaInicial:2|largura:0.9  → map.portas.push({ id:'d1', parentWallId:'w1', posAoLongoDaParede:2.45, largura:0.9 })
 *   OBJ|id:c1|modelo:cadeira|pos:2,0,3|rot:0,90,0           → map.objects.push({ id:'c1', tipo:'cadeira', x:2, y:3, elevacao:0, angulo:−π/2 })
 *   (o "y" do mapa 2D é o Z do 3D; o ângulo do mapa é o rotY do 3D com o sinal trocado)
 */
(function () {
  'use strict';
  const TM = () => window.TextMapas;
  const RAD = Math.PI / 180;

  /** Ordem dos valores na forma POSICIONAL (ex.: "WALL|w1|0,0|10,0|2.8|0.15"). */
  const ORDEM = {
    META: ['nome', 'versao', 'clima', 'tempo'], ROOM: ['id', 'nome', 'pontos'], WALL: ['id', 'de', 'ate', 'altura', 'espessura'],
    DOOR: ['id', 'paredeId', 'distanciaInicial', 'largura', 'altura', 'peitoril'], WINDOW: ['id', 'paredeId', 'distanciaInicial', 'largura', 'altura', 'peitoril'],
    OBJ: ['id', 'modelo', 'pos', 'rot', 'escala'], NODE: ['id', 'tipo', 'ip', 'parent'], WIRE: ['de', 'ate', 'tipo', 'comprimento'],
  };
  /** Fase de cada tag na importação (ordem hierárquica de dependência). */
  const FASE = { META: 1, ROOM: 1, WALL: 2, DOOR: 3, WINDOW: 3, OBJ: 4, NODE: 5, WIRE: 5 };
  /** Tipo do cabo no arquivo → conector do app. */
  const CABO = { RJ45: 'rj45', REDE: 'rj45', CAT5: 'rj45', CAT5E: 'rj45', CAT6: 'rj45', CAT6A: 'rj45', ETHERNET: 'rj45', AC: 'ac', ENERGIA: 'ac', FORCA: 'ac', POWER: 'ac',
    HDMI: 'hdmi', DP: 'dp', DISPLAYPORT: 'dp', VGA: 'vga', USB: 'usb', USBC: 'usbc', 'USB-C': 'usbc', P2: 'p2', AUDIO: 'p2', ELETRICA: 'eletrica', COMANDO: 'eletrica', INTERRUPTOR: 'eletrica' };
  /** NODE tipo → tipo de objeto criado quando o nó não tem objeto. */
  const NO_TIPO = { PC: 'pc_escritorio', DESKTOP: 'pc_escritorio', COMPUTADOR: 'pc_escritorio', NOTEBOOK: 'notebook', SWITCH: 'switch24', PATCH: 'patchpanel24', PATCHPANEL: 'patchpanel24',
    AP: 'access_point', ACCESSPOINT: 'access_point', ROTEADOR: 'access_point', IMPRESSORA: 'impressora', PRINTER: 'impressora', NOBREAK: 'nobreak_torre', UPS: 'nobreak_torre',
    SERVIDOR: 'servidor_rack', SERVER: 'servidor_rack', TOMADA: 'tomada-dupla', RACK: 'rack', MONITOR: 'pc_monitor' };
  /** classe do simulador → NODE tipo exportado. */
  const CLASSE_NO = { desktop: 'PC', notebook: 'NOTEBOOK', rede: 'SWITCH', infra: 'INFRA', impressora: 'IMPRESSORA' };
  const IP_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

  /** Campos que o formato já cobre (não vão em "dados"). */
  const BASE_OBJ = ['id', 'x', 'y', 'tipo', 'piso', 'angulo', 'elevacao', 'semY0', '_elevAuto', 'largura', 'profundidade', 'altura', 'cor', 'nome', 'itemIds', 'criadoEm', 'layerId', 'classes', 'forma', 'raio', 'lados'];
  const BASE_WALL = ['id', 'x1', 'y1', 'x2', 'y2', 'height', 'espessura', 'piso', 'nome', 'criadoEm', 'layerId'];
  const BASE_VAO = ['id', 'parentWallId', 'posAoLongoDaParede', 'x', 'y', 'angulo', 'largura', 'altura', 'alturaPeitoril', 'piso', 'nome', 'criadoEm', 'layerId'];

  /** Texto seguro para um valor (sem "|" nem quebra de linha). */
  const limpo = (s) => String(s == null ? '' : s).replace(/[|\r\n]+/g, ' ').trim();
  /** Propriedades que sobram (fora de `base`) → JSON codificado (encodeURIComponent: sem "|" nem ":" soltos) — ida e volta sem perda. */
  function dadosDe(el, base) {
    const r = {}; let n = 0;
    Object.keys(el).forEach((k) => { if (base.indexOf(k) >= 0 || k.charAt(0) === '_' || el[k] === undefined) return; r[k] = el[k]; n++; });
    return n ? encodeURIComponent(JSON.stringify(r)) : '';
  }
  function lerDados(s, av, ln, tag) {
    if (!s) return null;
    try { return JSON.parse(decodeURIComponent(s)); } catch (e) { av.add(ln, tag, 'DADOS_INVALIDOS', 'Campo "dados" ilegível — ignorado.'); return null; }
  }
  /** Ponto dentro do polígono [[x,z],…] (raio par-ímpar). */
  function dentro(px, pz, pts) {
    let d = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if (((zi > pz) !== (zj > pz)) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) d = !d; }
    return d;
  }
  const centroide = (pts) => { let x = 0, z = 0; pts.forEach((p) => { x += p[0]; z += p[1]; }); return { x: x / pts.length, z: z / pts.length }; };

  class TextDataBridge {
    constructor(opc) { this.opc = opc || {}; }

    // ═════════════════════════════ PARSER DE LINHAS ═════════════════════════════
    /** "WALL|id:w1|de:0,0" → { tag:'WALL', c:{ id:'w1', de:'0,0' } }. Valores sem "chave:" ocupam a posição seguinte da ORDEM da tag. */
    parseLinha(linha) {
      const partes = linha.split('|'), tag = partes.shift().trim().toUpperCase(), c = {}, ord = ORDEM[tag] || [];
      let pos = 0;
      partes.forEach((p) => {
        const m = /^\s*([A-Za-zÀ-ú_][\wÀ-ú]*)\s*:(.*)$/.exec(p);
        if (m) c[m[1]] = m[2].trim();
        else if (pos < ord.length) { while (pos < ord.length && c[ord[pos]] != null) pos++; if (pos < ord.length) c[ord[pos++]] = p.trim(); }
      });
      return { tag, c };
    }

    // ═════════════════════════════ IMPORTAÇÃO ═════════════════════════════
    /** Lê o conteúdo de um .txt (string, normalmente vindo de FileReader/File.text()) → { map, avisos, resumo }. Não grava nada. */
    async importFromTXT(fileContent) {
      const T = TM(), av = new T.Avisos('TextDataBridge');
      const regs = [];
      String(fileContent || '').replace(/^﻿/, '').split(/\r?\n/).forEach((raw, i) => {
        const s = raw.trim(); if (!s || s.charAt(0) === '#') return;
        if (s.indexOf('|') < 0) { av.add(i + 1, '', 'LINHA_INVALIDA', 'Linha sem "|" — ignorada: ' + s.slice(0, 40)); return; }
        const r = this.parseLinha(s); r.ln = i + 1;
        if (!FASE[r.tag]) { av.add(r.ln, r.tag, 'TAG_DESCONHECIDA', 'Tag "' + r.tag + '" não existe (use META, ROOM, WALL, DOOR, WINDOW, OBJ, NODE, WIRE).'); return; }
        regs.push(r);
      });
      const fase = (n) => regs.filter((r) => FASE[r.tag] === n);
      const meta = regs.find((r) => r.tag === 'META');
      if (regs.filter((r) => r.tag === 'META').length > 1) av.add(regs.filter((r) => r.tag === 'META')[1].ln, 'META', 'META_REPETIDO', 'Só o primeiro META vale.');
      const map = Mapping.newMap({ nome: (meta && meta.c.nome) || 'Mapa importado' });
      const ctx = { map, av, ids: new Set(), nos: {}, H: 2.8 };
      // 1º META + ROOM
      if (meta) this._meta(meta, ctx);
      fase(1).filter((r) => r.tag === 'ROOM').forEach((r) => this._room(r, ctx));
      // 2º WALL
      fase(2).forEach((r) => this._wall(r, ctx));
      // 3º DOOR / WINDOW
      fase(3).forEach((r) => this._vao(r, ctx));
      // 4º OBJ (async: patrimônio)
      for (const r of fase(4)) await this._obj(r, ctx);
      // 5º NODE, depois WIRE
      fase(5).filter((r) => r.tag === 'NODE').forEach((r) => this._node(r, ctx));
      fase(5).filter((r) => r.tag === 'WIRE').forEach((r) => this._wire(r, ctx));
      Mapping.recalcBounds(map);
      return { map, avisos: av.lista, resumo: T.resumo(map) };
    }

    _idLivre(r, ctx, prefixo) {
      let id = limpo(r.c.id);
      if (!id) return (window.Utils && Utils.uid) ? Utils.uid(prefixo) : prefixo + '_' + Math.random().toString(36).slice(2, 9);
      if (ctx.ids.has(id)) { ctx.av.add(r.ln, r.tag, 'ID_REPETIDO', 'O id "' + id + '" já foi usado — linha pulada.'); return null; }
      ctx.ids.add(id); return id;
    }

    _meta(r, ctx) {
      const T = TM(), m = ctx.map, c = r.c;
      m.textoVersao = c.versao || '1.0';
      const H = T.num(c.alturaPiso, NaN); if (H > 1) m.alturaPiso = H;
      ctx.H = m.alturaPiso || 2.8;
      m.ambiente = m.ambiente || {};
      if (c.clima) {
        const e = String(c.clima).toUpperCase();
        if (['CLEAN', 'CLOUDY', 'DRIZZLE', 'RAIN', 'STORM'].indexOf(e) >= 0) m.ambiente.clima = { estado: e, intensidadeChuva: 1, automatico: false };
        else ctx.av.add(r.ln, 'META', 'CLIMA_INVALIDO', 'Clima "' + c.clima + '" desconhecido (CLEAN, CLOUDY, RAIN ou STORM).');
      }
      if (c.tempo != null && c.tempo !== '') {
        const h = T.num(c.tempo, NaN);
        if (isFinite(h) && h >= 0 && h <= 24) m.ambiente.tempo = { fonte: 'cenario', gameTime: h % 24, velocidade: 60 };
        else ctx.av.add(r.ln, 'META', 'TEMPO_INVALIDO', 'Hora "' + c.tempo + '" fora de 0–24.');
      }
      if (c.id) m.idOrigem = limpo(c.id);
    }

    _room(r, ctx) {
      const T = TM(), id = this._idLivre(r, ctx, 'cmd'); if (!id) return;
      const pts = String(r.c.pontos || '').split(';').map((p) => T.vetor(p)).filter((v) => v.length >= 2 && isFinite(v[0]) && isFinite(v[1])).map((v) => [v[0], v[1]]);
      if (pts.length < 3) { ctx.av.add(r.ln, 'ROOM', 'POLIGONO_INVALIDO', 'Cômodo "' + id + '" com menos de 3 pontos válidos — pulado.'); return; }
      const m = ctx.map; m.eletrica = m.eletrica || {}; m.eletrica.comodos = m.eletrica.comodos || [];
      m.eletrica.comodos.push({ id, rotulo: limpo(r.c.nome) || id, pontos: pts, origem: 'manual', isCustomPerimeter: true, piso: Math.round(T.num(r.c.piso, 0)) });
    }

    _wall(r, ctx) {
      const T = TM(), c = r.c, a = T.vetor(c.de), b = T.vetor(c.ate);
      if (a.length < 2 || b.length < 2 || ![a[0], a[1], b[0], b[1]].every(isFinite)) { ctx.av.add(r.ln, 'WALL', 'COORDENADA_INVALIDA', 'Parede "' + (c.id || '?') + '" sem "de:x,z" e "ate:x,z" válidos — pulada.'); return; }
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01) { ctx.av.add(r.ln, 'WALL', 'PAREDE_NULA', 'Parede "' + (c.id || '?') + '" com comprimento zero — pulada.'); return; }
      const id = this._idLivre(r, ctx, 'wall'); if (!id) return;
      const extra = Object.assign({}, lerDados(c.dados, ctx.av, r.ln, 'WALL') || {}, { id, height: T.num(c.altura, ctx.H), espessura: T.num(c.espessura, 0.15), piso: Math.round(T.num(c.piso, 0)) });
      if (c.nome) extra.nome = limpo(c.nome);
      if (!(extra.height > 0)) extra.height = ctx.H;
      if (!(extra.espessura > 0)) extra.espessura = 0.15;
      Mapping.addWall(ctx.map, a[0], a[1], b[0], b[1], extra);
    }

    _vao(r, ctx) {
      const T = TM(), c = r.c, porta = r.tag === 'DOOR', m = ctx.map;
      const larg = T.num(c.largura, porta ? 0.9 : 1.2), alt = T.num(c.altura, porta ? 2.1 : 1.2), peit = porta ? 0 : T.num(c.peitoril, 1.0);
      const extra = Object.assign({}, lerDados(c.dados, ctx.av, r.ln, r.tag) || {}, { largura: larg, altura: alt, alturaPeitoril: peit });
      if (c.nome) extra.nome = limpo(c.nome);
      let x, z;
      if (c.paredeId) {
        const w = (m.walls || []).find((ww) => ww.id === limpo(c.paredeId));
        if (!w) { ctx.av.add(r.ln, r.tag, 'PAREDE_INEXISTENTE', (porta ? 'Porta' : 'Janela') + ' "' + (c.id || '?') + '" referencia a parede "' + c.paredeId + '", que não existe no arquivo — linha pulada.'); return; }
        const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
        let d0 = T.num(c.distanciaInicial, NaN);
        if (!isFinite(d0)) { ctx.av.add(r.ln, r.tag, 'DISTANCIA_INVALIDA', 'Sem "distanciaInicial" — linha pulada.'); return; }
        if (larg > len) { ctx.av.add(r.ln, r.tag, 'VAO_MAIOR_QUE_PAREDE', 'Vão de ' + larg + ' m numa parede de ' + T.fmt(len, 2) + ' m — linha pulada.'); return; }
        if (d0 < 0 || d0 + larg > len + 1e-6) { const d1 = Math.max(0, Math.min(len - larg, d0)); ctx.av.add(r.ln, r.tag, 'FORA_DA_PAREDE', 'O vão passava da ponta da parede: distância ajustada de ' + d0 + ' para ' + T.fmt(d1, 3) + ' m.'); d0 = d1; }
        const pos = d0 + larg / 2, ux = (w.x2 - w.x1) / len, uz = (w.y2 - w.y1) / len;
        x = w.x1 + ux * pos; z = w.y1 + uz * pos;
        Object.assign(extra, { parentWallId: w.id, posAoLongoDaParede: pos, angulo: Math.atan2(w.y2 - w.y1, w.x2 - w.x1), piso: w.piso || 0 });
      } else if (c.pos) {
        const p = T.vetor(c.pos); if (p.length < 2 || !isFinite(p[0]) || !isFinite(p[1])) { ctx.av.add(r.ln, r.tag, 'COORDENADA_INVALIDA', 'Vão solto sem "pos:x,z" válido — pulado.'); return; }
        x = p[0]; z = p[1]; extra.angulo = T.num(c.angulo, 0) * RAD; extra.piso = Math.round(T.num(c.piso, 0));
      } else { ctx.av.add(r.ln, r.tag, 'SEM_PAREDE', (porta ? 'Porta' : 'Janela') + ' "' + (c.id || '?') + '" sem "paredeId" (nem "pos") — linha pulada.'); return; }
      const id = this._idLivre(r, ctx, porta ? 'porta' : 'janela'); if (!id) return; extra.id = id;
      if (porta) Mapping.addDoor(m, x, z, extra); else Mapping.addWindow(m, x, z, extra);
    }

    async _obj(r, ctx) {
      const T = TM(), c = r.c, m = ctx.map;
      const p = T.vetor(c.pos);
      if (p.length < 2 || !p.every(isFinite)) { ctx.av.add(r.ln, 'OBJ', 'COORDENADA_INVALIDA', 'Objeto "' + (c.id || '?') + '" sem "pos:x,y,z" válido — pulado.'); return; }
      const X = p[0], Y = p.length >= 3 ? p[1] : null, Z = p.length >= 3 ? p[2] : p[1];
      const rot = T.vetor(c.rot || '0,0,0'), ry = rot.length >= 3 ? rot[1] : (rot.length === 1 ? rot[0] : 0);
      if (rot.length >= 3 && (Math.abs(rot[0]) > 0.01 || Math.abs(rot[2]) > 0.01)) ctx.av.add(r.ln, 'OBJ', 'ROTACAO_IGNORADA', 'Só a rotação em Y é usada (X e Z ignorados) no objeto "' + (c.id || '?') + '".');
      const piso = Math.round(T.num(c.piso, 0)), angulo = isFinite(ry) ? -ry * RAD : 0;
      const elev = Y == null ? null : Y - piso * ctx.H;
      const modelo = limpo(c.modelo);
      if (!modelo) { ctx.av.add(r.ln, 'OBJ', 'SEM_MODELO', 'Objeto "' + (c.id || '?') + '" sem "modelo" — pulado.'); return; }
      // composto (ex.: estacao_trabalho): vários objetos de uma vez
      if (T.ehComposto(modelo)) {
        const temRot = c.rot != null && c.rot !== '';
        const lista = T.COMPOSTOS[T.norm(modelo)](m, { x: X, z: Z, angulo: temRot ? angulo : null, piso, avisos: ctx.av, linha: r.ln, tag: 'OBJ' });
        if (c.id && lista && lista[0]) { const id = this._idLivre(r, ctx, 'obj'); if (id) { const velho = lista[0].id; lista[0].id = id; (m.pcCabos || []).forEach((k) => { [k.a, k.b].forEach((e) => { if (e.obj === velho) e.obj = id; }); }); } }
        return;
      }
      const res = T.resolverModelo(modelo);
      if (!res) { ctx.av.add(r.ln, 'OBJ', 'MODELO_DESCONHECIDO', 'Modelo "' + modelo + '" não existe no catálogo — objeto "' + (c.id || '?') + '" pulado.'); return; }
      if (TM().norm(res.tipo) !== TM().norm(modelo) && T.norm(res.tipo).replace(/-/g, '_') !== T.norm(modelo)) ctx.av.add(r.ln, 'OBJ', 'MODELO_APROXIMADO', '"' + modelo + '" → "' + res.tipo + '" (' + T.rotulo(res.tipo) + ').', { nivel: 'info' });
      const id = this._idLivre(r, ctx, 'obj'); if (!id) return;
      const extra = Object.assign({}, res.extra, { id });
      if (c.nome) extra.nome = limpo(c.nome);
      if (c.cor && /^#?[0-9a-f]{6}$/i.test(c.cor)) extra.cor = c.cor.charAt(0) === '#' ? c.cor : '#' + c.cor;
      const o = T.criarObjeto(m, { tipo: res.tipo, x: X, z: Z, angulo, elevacao: elev, piso, extra });
      // dimensões: "dim" ganha da "escala"
      const dim = T.vetor(c.dim);
      if (dim.length >= 2 && dim.every((v) => v > 0)) { o.largura = dim[0]; o.profundidade = dim[1]; if (dim[2] > 0) o.altura = dim[2]; }
      else {
        const e = T.vetor(c.escala || '1'), sx = e[0] || 1, sy = e.length >= 3 ? e[1] : sx, sz = e.length >= 3 ? e[2] : (e[1] || sx);
        if ([sx, sy, sz].some((v) => Math.abs(v - 1) > 1e-6)) {
          const ds = Mapping.defaultShapeForTipo(res.tipo) || {}, perfil = (window.OBJECT3D_PROFILES || {})[res.tipo] || {};
          if (ds.raio) { o.raio = ds.raio * sx; } else { o.largura = (o.largura || ds.largura || perfil.w || 0.5) * sx; o.profundidade = (o.profundidade || ds.profundidade || perfil.d || 0.5) * sz; }
          o.altura = (o.altura || perfil.h || ds.altura || 0.5) * sy;
        }
      }
      const dados = lerDados(c.dados, ctx.av, r.ln, 'OBJ'); if (dados) { delete dados.id; Object.assign(o, dados); }
      if (/^(sim|s|true|1)$/i.test(c.parede || '')) { if (!T.fixarNaParede(m, o, 1.5)) ctx.av.add(r.ln, 'OBJ', 'SEM_PAREDE', 'Objeto "' + id + '" marcado "parede:sim" sem parede a menos de 1,5 m.'); }
      if (c.patrimonio) {
        o.itemIds = [];
        for (const num of String(c.patrimonio).split(/[,;]/).map((s) => s.trim()).filter(Boolean)) {
          /* [217ª] índice em RAM montado uma vez por importação (antes: uma varredura de todos os itens por patrimônio) */
          if (!ctx._patrimonios) { try { ctx._patrimonios = window.DB && DB.mapaPatrimonios ? await DB.mapaPatrimonios() : new Map(); } catch (e) { ctx._patrimonios = new Map(); } }
          let item = ctx._patrimonios.get(num) || null;
          if (!item) { try { item = window.DB && DB.getItemByPatrimonio ? await DB.getItemByPatrimonio(num) : null; } catch (e) { item = null; } }
          if (item) o.itemIds.push({ id: item.id, em: DB.nowISO(), patrimonio: num });
          else ctx.av.add(r.ln, 'OBJ', 'PATRIMONIO_NAO_ENCONTRADO', 'Patrimônio "' + num + '" (objeto ' + id + ') não está cadastrado neste aparelho — vínculo não recriado.');
        }
      }
    }

    _acharObj(ctx, id) { return id ? (ctx.map.objects || []).find((o) => o.id === id) || null : null; }

    _node(r, ctx) {
      const T = TM(), c = r.c, m = ctx.map, S = window.PCSim;
      const id = limpo(c.id); if (!id) { ctx.av.add(r.ln, 'NODE', 'SEM_ID', 'Nó sem id — pulado.'); return; }
      if (ctx.nos[id]) { ctx.av.add(r.ln, 'NODE', 'ID_REPETIDO', 'Nó "' + id + '" repetido — pulado.'); return; }
      const tipo = String(c.tipo || '').toUpperCase().replace(/[\s_-]+/g, ''), ip = limpo(c.ip), parent = limpo(c.parent);
      let o = this._acharObj(ctx, limpo(c.obj)) || this._acharObj(ctx, id) || this._acharObj(ctx, id.replace(/^(node|no|n)_/i, ''));
      if (c.obj && !this._acharObj(ctx, limpo(c.obj))) ctx.av.add(r.ln, 'NODE', 'OBJ_INEXISTENTE', 'O nó "' + id + '" aponta para o objeto "' + c.obj + '", que não existe.');
      const cl = (oo) => (S && oo) ? S.classeDe(oo.tipo) : null;
      /* nó PC ligado a uma MESA: o PC é o gabinete em cima dela (ou um novo) */
      if (o && o.tipo === 'mesa' && /^(PC|DESKTOP|COMPUTADOR)$/.test(tipo)) {
        const top = Mapping.objectTopHeight(o), fp = Mapping.objectFootprintFor(o), L = (fp.largura || 1.2) / 2, P = (fp.profundidade || 0.6) / 2;
        const em = (m.objects || []).find((x) => x !== o && cl(x) === 'desktop' && Math.abs((x.piso || 0) - (o.piso || 0)) < 1 && Math.abs((x.elevacao || 0) - top) < 0.05 && Math.abs(x.x - o.x) < L && Math.abs(x.y - o.y) < P);
        if (em) o = em;
        else { const p = T.localParaMundo(o.x, o.y, o.angulo || 0, L - 0.15, -0.06); o = T.criarObjeto(m, { tipo: 'pc_escritorio', x: p.x, z: p.z, angulo: o.angulo || 0, elevacao: top, piso: o.piso || 0, extra: { id: 'pc_' + id } }); ctx.av.add(r.ln, 'NODE', 'PC_CRIADO', 'Nó "' + id + '" (PC) apontava para uma mesa: gabinete criado em cima dela.', { nivel: 'info' }); }
      }
      if (!o) {
        const tipoObj = NO_TIPO[tipo];
        const room = parent && ((m.eletrica && m.eletrica.comodos) || []).find((k) => k.id === parent);
        const pai = parent && ctx.nos[parent] && this._acharObj(ctx, ctx.nos[parent].obj);
        if (tipoObj && (room || pai)) {
          const res = T.resolverModelo(tipoObj), n = Object.keys(ctx.nos).length;
          const ctr = room ? centroide(room.pontos) : { x: pai.x + 0.8, z: pai.y };
          const off = room ? { x: (n % 3 - 1) * 0.9, z: Math.floor(n / 3) % 3 * 0.9 } : { x: 0, z: 0 };
          o = T.criarObjeto(m, { tipo: res ? res.tipo : tipoObj, x: ctr.x + off.x, z: ctr.z + off.z, angulo: 0, elevacao: null, piso: room ? (room.piso || 0) : (pai.piso || 0), extra: { id: (this._acharObj(ctx, id) ? 'obj_' : '') + id } });
          ctx.av.add(r.ln, 'NODE', 'OBJ_CRIADO', 'Nó "' + id + '" (' + tipo + ') sem objeto: "' + o.tipo + '" criado ' + (room ? 'no meio do cômodo "' + (room.rotulo || parent) + '"' : 'ao lado de "' + parent + '"') + '.', { nivel: 'info' });
        } else ctx.av.add(r.ln, 'NODE', 'NO_SO_LOGICO', 'Nó "' + id + '" sem objeto no mapa' + (tipoObj ? ' e sem cômodo/pai para posicionar' : ' (tipo "' + (c.tipo || '') + '")') + ': fica só no grafo lógico.');
      }
      if (ip && !/^dhcp$/i.test(ip)) {
        if (!IP_RE.test(ip)) ctx.av.add(r.ln, 'NODE', 'IP_INVALIDO', 'IP "' + ip + '" inválido no nó "' + id + '".');
        else if (o) {
          const k = cl(o);
          if (k === 'desktop' || k === 'notebook') { o.pc = o.pc || {}; o.pc.rede = Object.assign({}, o.pc.rede || {}, { modo: 'estatico', ip }); }
          else o.rede = Object.assign({ mascara: '255.255.255.0', gateway: '192.168.1.1' }, o.rede || {}, { modo: 'estatico', ip });
        }
      }
      if (parent && !ctx.nos[parent] && !((m.eletrica && m.eletrica.comodos) || []).some((k) => k.id === parent) && !this._acharObj(ctx, parent)) ctx.av.add(r.ln, 'NODE', 'PARENT_INEXISTENTE', 'O "parent" "' + parent + '" do nó "' + id + '" não é cômodo, nó nem objeto (definidos antes).');
      const no = { id, tipo: tipo || '', ip: ip || '', parent: parent || '', obj: o ? o.id : null };
      ctx.nos[id] = no;
      m.grafoLogico = m.grafoLogico || { nos: [], fios: [] }; m.grafoLogico.nos.push(no);
    }

    _wire(r, ctx) {
      const T = TM(), c = r.c, m = ctx.map, S = window.PCSim, R = window.RedeEquip;
      const de = limpo(c.de), ate = limpo(c.ate);
      const ponta = (id) => (ctx.nos[id] ? { no: ctx.nos[id], obj: this._acharObj(ctx, ctx.nos[id].obj) } : (this._acharObj(ctx, id) ? { no: null, obj: this._acharObj(ctx, id) } : null));
      const A = ponta(de), B = ponta(ate);
      if (!A || !B) { ctx.av.add(r.ln, 'WIRE', 'REFERENCIA_INEXISTENTE', 'Cabo "' + de + '" → "' + ate + '": ' + [!A ? '"' + de + '"' : '', !B ? '"' + ate + '"' : ''].filter(Boolean).join(' e ') + ' não existe(m) como NODE nem OBJ — linha pulada.'); return; }
      const tipoTxt = String(c.tipo || 'RJ45').toUpperCase().replace(/\s+/g, ''), tipo = CABO[tipoTxt];
      const fio = { de, ate, tipo: tipoTxt, comprimento: T.num(c.comprimento, null), fisico: null };
      m.grafoLogico = m.grafoLogico || { nos: [], fios: [] };
      let motivo = null;
      if (!tipo) motivo = 'tipo "' + c.tipo + '" desconhecido';
      else if (!A.obj || !B.obj) motivo = 'um dos nós não tem objeto no mapa';
      else if (tipo === 'eletrica') {
        m.eletrica = m.eletrica || {}; m.eletrica.ligacoes = m.eletrica.ligacoes || [];
        const l = { id: 'lig_' + Math.random().toString(36).slice(2, 9), de: A.obj.id, para: B.obj.id }; m.eletrica.ligacoes.push(l); fio.fisico = l.id;
      } else if (S) {
        const ra = S.classeDe(A.obj.tipo) === 'rede', rb = S.classeDe(B.obj.tipo) === 'rede';
        let res;
        if (tipo === 'rj45' && ra && rb && R) res = T.ligarRede(m, A.obj, B.obj, { portaA: c.portaDe, portaB: c.portaAte, ladoA: c.ladoDe, ladoB: c.ladoAte, cabo: c.cabo, comprimento: fio.comprimento || 0 });
        else res = T.ligarCabo(m, A.obj, B.obj, tipo, { portaA: c.portaDe, portaB: c.portaAte });
        if (res.ok) fio.fisico = res.cabo.id; else motivo = res.motivo;
      } else motivo = 'simulador de PC indisponível';
      if (motivo) ctx.av.add(r.ln, 'WIRE', 'LIGACAO_LOGICA', 'Cabo ' + tipoTxt + ' "' + de + '" → "' + ate + '" ficou só lógico: ' + motivo + '.');
      m.grafoLogico.fios.push(fio);
    }

    // ═════════════════════════════ EXPORTAÇÃO ═════════════════════════════
    /** Texto do mapa no formato com tags (sem baixar). */
    toText(map) {
      const T = TM(), f = T.fmt, L = [], S = window.PCSim, H = map.alturaPiso || 2.8;
      const efetiva = (o) => (o.elevacao || 0) + (o.semY0 ? 0 : (((window.OBJECT3D_PROFILES || {})[o.tipo] || {}).y0 || 0));
      L.push('# ════════════════════════════════════════════════════════════════════════════');
      L.push('# MAQUETE EM TEXTO (TextDataBridge) — catalogacao-itens — exportado em ' + new Date().toLocaleString('pt-BR'));
      L.push('# Uma linha por elemento; propriedades "chave:valor" separadas por "|"; linhas começadas por "#" são comentários.');
      L.push('# Coordenadas em metros: X para a direita (leste), Z para baixo na planta (sul), Y para cima. Rotação em graus (Y).');
      L.push('# Importar: Configurações › "📄 Importar mapa em texto (.txt)". Ordem de leitura: META/ROOM → WALL → DOOR/WINDOW → OBJ → NODE/WIRE.');
      L.push('# "dados:" guarda as demais propriedades do elemento (JSON codificado) — pode apagar, o elemento volta com os padrões.');
      L.push('# ════════════════════════════════════════════════════════════════════════════');
      L.push('');
      L.push('# === METADADOS DO MAPA ===');
      const amb = map.ambiente || {}, tm = window.TimeManager;
      let hora = amb.tempo && amb.tempo.fonte === 'cenario' ? amb.tempo.gameTime : null;
      if (hora == null) { try { if (tm && typeof tm.hora === 'function') hora = tm.hora(); } catch (e) { hora = null; } }
      L.push('META|nome:' + limpo(map.nome) + '|versao:1.0|clima:' + ((amb.clima && amb.clima.estado) || 'CLEAN') + (hora != null ? '|tempo:' + f(hora, 2) : '') + '|alturaPiso:' + f(H) + '|id:' + map.id);
      const comodos = (map.eletrica && map.eletrica.comodos) || [];
      L.push(''); L.push('# === COMODOS / REGIOES (polígonos 2D no plano XZ) ===');
      comodos.forEach((k) => { if ((k.pontos || []).length >= 3) L.push('ROOM|id:' + limpo(k.id) + '|nome:' + limpo(k.rotulo || k.id) + '|pontos:' + k.pontos.map((p) => f(p[0]) + ',' + f(p[1])).join(';') + (k.piso ? '|piso:' + k.piso : '')); });
      L.push(''); L.push('# === PAREDES (segmento do ponto "de" ao ponto "ate") ===');
      (map.walls || []).forEach((w) => {
        const d = dadosDe(w, BASE_WALL);
        L.push('WALL|id:' + limpo(w.id) + '|de:' + f(w.x1) + ',' + f(w.y1) + '|ate:' + f(w.x2) + ',' + f(w.y2) + '|altura:' + f(w.height || H) + '|espessura:' + f(w.espessura || 0.12)
          + (w.piso ? '|piso:' + w.piso : '') + (w.nome ? '|nome:' + limpo(w.nome) : '') + (d ? '|dados:' + d : ''));
      });
      L.push(''); L.push('# === ELEMENTOS ACOPLADOS (portas e janelas; distanciaInicial = do início da parede até a borda do vão) ===');
      const vao = (el, porta) => {
        const w = el.parentWallId && (map.walls || []).find((ww) => ww.id === el.parentWallId), d = dadosDe(el, BASE_VAO);
        let s = (porta ? 'DOOR' : 'WINDOW') + '|id:' + limpo(el.id);
        if (w) s += '|paredeId:' + limpo(w.id) + '|distanciaInicial:' + f((el.posAoLongoDaParede || 0) - (el.largura || 0) / 2);
        else { const p = Mapping.resolveDoorWindowPos(map, el); s += '|pos:' + f(p.x) + ',' + f(p.y) + '|angulo:' + f((p.angulo || 0) / RAD, 2) + (el.piso ? '|piso:' + el.piso : ''); }
        s += '|largura:' + f(el.largura || (porta ? 0.8 : 1.2)) + '|altura:' + f(el.altura || (porta ? 2.1 : 1.2));
        if (!porta) s += '|peitoril:' + f(el.alturaPeitoril != null ? el.alturaPeitoril : 1);
        if (el.nome) s += '|nome:' + limpo(el.nome);
        if (d) s += '|dados:' + d;
        L.push(s);
      };
      (map.portas || []).forEach((el) => vao(el, true)); (map.janelas || []).forEach((el) => vao(el, false));
      L.push(''); L.push('# === OBJETOS E MÓVEIS (modelo do catálogo, posição X,Y,Z, rotação em graus, escala) ===');
      (map.objects || []).forEach((o) => {
        const ds = Mapping.defaultShapeForTipo(o.tipo) || {}, perfil = (window.OBJECT3D_PROFILES || {})[o.tipo] || {};
        const Y = (o.piso || 0) * H + efetiva(o), rotY = -(o.angulo || 0) / RAD;
        const sx = o.largura && (ds.largura || perfil.w) ? o.largura / (ds.largura || perfil.w) : 1, sz = o.profundidade && (ds.profundidade || perfil.d) ? o.profundidade / (ds.profundidade || perfil.d) : 1, sy = o.altura && perfil.h ? o.altura / perfil.h : 1;
        const pat = (o.itemIds || []).map((e) => e.patrimonio).filter((p) => p != null && p !== '').join(',');
        const d = dadosDe(o, BASE_OBJ);
        L.push('OBJ|id:' + limpo(o.id) + '|modelo:' + o.tipo + '|pos:' + f(o.x) + ',' + f(Y) + ',' + f(o.y) + '|rot:0,' + f(rotY, 2) + ',0|escala:' + f(sx, 3) + ',' + f(sy, 3) + ',' + f(sz, 3)
          + (o.piso ? '|piso:' + o.piso : '') + (o.largura && o.profundidade ? '|dim:' + f(o.largura) + ',' + f(o.profundidade) + (o.altura ? ',' + f(o.altura) : '') : '')
          + (o.cor ? '|cor:' + o.cor : '') + (o.nome ? '|nome:' + limpo(o.nome) : '') + (pat ? '|patrimonio:' + limpo(pat) : '') + (d ? '|dados:' + d : ''));
      });
      L.push(''); L.push('# === REDES E ELÉTRICA (nós lógicos e conexões) ===');
      const comodoDe = (o) => { const k = comodos.find((cc) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(cc, o) : (cc.piso || 0) === (o.piso || 0)) && dentro(o.x, o.y, cc.pontos || [])); return k ? k.id : ''; };
      const nosFeitos = new Set(), gl = map.grafoLogico || { nos: [], fios: [] };
      const ipDe = (o) => { const k = S ? S.classeDe(o.tipo) : null; if (k === 'desktop' || k === 'notebook') { const rr = S.redeDe(o); return rr.modo === 'estatico' && rr.ip ? rr.ip : 'dhcp'; } return o.rede && o.rede.ip ? o.rede.ip : 'dhcp'; };
      /* 1º os nós lógicos do arquivo de origem (com o IP atual do objeto); 2º os aparelhos de rede que ainda não têm nó */
      (gl.nos || []).forEach((n) => {
        const o = n.obj && (map.objects || []).find((x) => x.id === n.obj);
        if (nosFeitos.has(n.id)) return; nosFeitos.add(n.id); if (o) nosFeitos.add(o.id);
        L.push('NODE|id:' + limpo(n.id) + '|tipo:' + (n.tipo || '') + '|ip:' + (o ? ipDe(o) : (n.ip || '')) + '|parent:' + limpo(n.parent || (o ? comodoDe(o) : '')) + (o ? '|obj:' + o.id : ''));
      });
      (map.objects || []).forEach((o) => {
        const k = S ? S.classeDe(o.tipo) : null; if (!CLASSE_NO[k] || nosFeitos.has(o.id)) return;
        L.push('NODE|id:' + limpo(o.id) + '|tipo:' + CLASSE_NO[k] + '|ip:' + ipDe(o) + '|parent:' + comodoDe(o) + '|obj:' + limpo(o.id)); nosFeitos.add(o.id);
      });
      const comp = (a, b) => { try { const A = S.posPorta(map, S.obj(a.obj, map), a.porta), B = S.posPorta(map, S.obj(b.obj, map), b.porta); return f(Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.25, 2); } catch (e) { return ''; } };
      const fisicos = new Set();
      (map.pcCabos || []).forEach((k) => { fisicos.add(k.id); L.push('WIRE|de:' + k.a.obj + '|ate:' + k.b.obj + '|tipo:' + String(k.tipo).toUpperCase() + '|comprimento:' + comp(k.a, k.b) + '|portaDe:' + k.a.porta + '|portaAte:' + k.b.porta); });
      (map.cabos || []).forEach((k) => {
        if (!k.de || !k.para) return; fisicos.add(k.id);
        L.push('WIRE|de:' + k.de.obj + '|ate:' + k.para.obj + '|tipo:' + (/^fibra/.test(k.tipo) ? 'FIBRA' : 'RJ45') + '|comprimento:' + f(k.length || 0, 2) + '|portaDe:' + k.de.porta + '|portaAte:' + k.para.porta + '|cabo:' + k.tipo
          + (k.de.lado === 'tras' ? '|ladoDe:tras' : '') + (k.para.lado === 'tras' ? '|ladoAte:tras' : ''));
      });
      ((map.eletrica && map.eletrica.ligacoes) || []).forEach((l) => { if (l.auto) return; fisicos.add(l.id); L.push('WIRE|de:' + l.de + '|ate:' + l.para + '|tipo:ELETRICA'); });
      (gl.fios || []).forEach((w) => { if (w.fisico && fisicos.has(w.fisico)) return; if (w.fisico) return; L.push('WIRE|de:' + w.de + '|ate:' + w.ate + '|tipo:' + w.tipo + (w.comprimento != null ? '|comprimento:' + f(w.comprimento, 2) : '')); });
      L.push('');
      return L.join('\n');
    }
    /** Gera o texto do mapa (ou do mapa ativo) e dispara o download de "maquete_cenario.txt". Devolve o texto. */
    exportToTXT(map, nome) {
      map = map || (window.MapView && MapView._map) || (window.View3D && View3D._map);
      if (!map) throw new Error('Nenhum mapa aberto.');
      const texto = this.toText(map);
      TM().baixar(texto, nome || 'maquete_cenario.txt');
      return texto;
    }

    /** Arquivo de EXEMPLO comentado (fictício): sala de TI com recepção, portas, janelas, móveis, PCs, switch e cabos. */
    static exemplo() {
      return [
        '# ════════════════════════════════════════════════════════════════════════════',
        '# EXEMPLO COMENTADO — MAQUETE EM TEXTO COM TAGS (TextDataBridge) — mapa FICTÍCIO',
        '# ════════════════════════════════════════════════════════════════════════════',
        '# Cada linha = um elemento. Primeiro vem a TAG, depois as propriedades "chave:valor" separadas por "|".',
        '# Linhas vazias e linhas começadas por "#" são ignoradas (comentários).',
        '# Medidas em METROS. Planta vista de cima: X cresce para a direita (leste), Z cresce para baixo (sul), Y é a altura.',
        '# A ordem das linhas no arquivo não importa: a importação lê META/ROOM, depois WALL, DOOR/WINDOW, OBJ e por fim NODE/WIRE.',
        '# Uma linha com referência inválida (ex.: porta numa parede que não existe) é pulada e aparece na lista de avisos.',
        '',
        '# === METADADOS DO MAPA ===',
        '# nome · versao · clima (CLEAN = céu limpo, CLOUDY = nublado, RAIN = chuva, STORM = tempestade) · tempo (hora do cenário, 14.5 = 14h30)',
        '# alturaPiso = pé-direito de cada andar (o Y de um andar é piso × alturaPiso)',
        'META|nome:Predio Comercial (exemplo)|versao:1.0|clima:CLEAN|tempo:14.5|alturaPiso:2.8',
        '',
        '# === COMODOS / REGIOES (polígonos 2D no plano XZ: pontos "x,z" separados por ";") ===',
        'ROOM|id:room_ti|nome:Setor de TI|pontos:0,0;10,0;10,8;0,8',
        'ROOM|id:room_rec|nome:Recepção|pontos:10,0;15,0;15,8;10,8',
        '',
        '# === PAREDES (segmento do ponto "de" ao ponto "ate" — X,Z; altura e espessura em metros) ===',
        'WALL|id:w1|de:0,0|ate:10,0|altura:2.8|espessura:0.15',
        'WALL|id:w2|de:10,0|ate:10,8|altura:2.8|espessura:0.15',
        'WALL|id:w3|de:10,8|ate:0,8|altura:2.8|espessura:0.15',
        'WALL|id:w4|de:0,8|ate:0,0|altura:2.8|espessura:0.15',
        'WALL|id:w5|de:10,0|ate:15,0|altura:2.8|espessura:0.15',
        'WALL|id:w6|de:15,0|ate:15,8|altura:2.8|espessura:0.15',
        'WALL|id:w7|de:15,8|ate:10,8|altura:2.8|espessura:0.15',
        '',
        '# === ELEMENTOS ACOPLADOS (sempre ligados a uma parede: paredeId + distanciaInicial = do ponto "de" da parede até a borda do vão) ===',
        '# DOOR: largura e altura do vão.  WINDOW: + peitoril (altura do chão até a base da janela).',
        'DOOR|id:d1|paredeId:w2|distanciaInicial:3.5|largura:0.9|altura:2.1',
        'DOOR|id:d2|paredeId:w7|distanciaInicial:1.5|largura:1.2|altura:2.1',
        'WINDOW|id:win1|paredeId:w1|distanciaInicial:2.0|largura:1.5|altura:1.2|peitoril:1.0',
        'WINDOW|id:win2|paredeId:w1|distanciaInicial:6.5|largura:1.5|altura:1.2|peitoril:1.0',
        'WINDOW|id:win3|paredeId:w6|distanciaInicial:3.0|largura:2.0|altura:1.2|peitoril:1.0',
        '# Esta linha é um ERRO DE PROPÓSITO (a parede w99 não existe): é pulada com o aviso PAREDE_INEXISTENTE.',
        'DOOR|id:d_erro|paredeId:w99|distanciaInicial:1.0|largura:0.8|altura:2.1',
        '',
        '# === OBJETOS E MÓVEIS ===',
        '# modelo = tipo do catálogo do app (mesa, cadeira, rack, pc_escritorio, pc_monitor, impressora…) ou um nome livre parecido',
        '#          ("mesa_escritorio", "cadeira_ergonomica", "rack_servidor", "impressora_laser" — o mais parecido é escolhido e avisado);',
        '#          ou o COMPOSTO "estacao_trabalho": mesa + gabinete + monitor + teclado + mouse + tomada, com os cabos já ligados.',
        '# pos = X,Y,Z (Y = altura da base: 0 = chão; 0.74 = em cima de uma mesa). Com só "X,Z" o objeto empilha sozinho no que estiver embaixo.',
        '# rot = graus em X,Y,Z (só o Y gira o objeto). escala = multiplicador das medidas padrão (ou "dim:largura,profundidade,altura").',
        'OBJ|id:est1|modelo:estacao_trabalho|pos:2.0,0,1.2|rot:0,0,0',
        'OBJ|id:est2|modelo:estacao_trabalho|pos:4.5,0,1.2|rot:0,0,0',
        'OBJ|id:mesa1|modelo:mesa_escritorio|pos:7.5,0.0,4.2|rot:0,90,0|escala:1,1,1',
        'OBJ|id:prnt1|modelo:impressora_laser|pos:7.5,0.74,4.2|rot:0,90,0|escala:1,1,1',
        'OBJ|id:cad1|modelo:cadeira_ergonomica|pos:2.0,0,2.1|rot:0,0,0',
        'OBJ|id:cad2|modelo:cadeira_ergonomica|pos:4.5,0,2.1|rot:0,0,0',
        'OBJ|id:rack1|modelo:rack_servidor|pos:9.4,0,7.2|rot:0,180,0',
        'OBJ|id:sw1|modelo:switch24|pos:6.0,0,7.4|rot:0,180,0',
        'OBJ|id:arm1|modelo:armario|pos:0.6,0,6.5|rot:0,90,0|dim:0.8,0.45,1.9|cor:#7c8494',
        'OBJ|id:rel1|modelo:relogio|pos:12.5,2.1,0.1|rot:0,0,0|parede:sim',
        'OBJ|id:pc_rec|modelo:computador|pos:12.5,0,4.0',
        '',
        '# === REDES E ELÉTRICA (nós lógicos e conexões) ===',
        '# NODE: id · tipo (PC, NOTEBOOK, SWITCH, AP, IMPRESSORA, SERVIDOR, NOBREAK…) · ip ("dhcp" ou fixo) · parent (cômodo ou outro nó).',
        '#       Sem "obj:", o nó se liga ao OBJ de mesmo id (ou sem o prefixo "node_"). Nó PC apontando para uma mesa = gabinete em cima dela.',
        '#       Nó sem objeto, com parent num cômodo = o aparelho é criado no meio do cômodo.',
        'NODE|id:switch_principal|tipo:SWITCH|ip:192.168.1.2|parent:room_ti|obj:sw1',
        'NODE|id:node_est1|tipo:PC|ip:192.168.1.10|parent:room_ti|obj:est1',
        'NODE|id:node_mesa1|tipo:PC|ip:192.168.1.11|parent:room_ti|obj:mesa1',
        'NODE|id:node_rec|tipo:PC|ip:dhcp|parent:room_rec|obj:pc_rec',
        'NODE|id:ap_rec|tipo:AP|ip:192.168.1.5|parent:room_rec',
        '# WIRE: de · ate (ids de NODE ou de OBJ) · tipo (RJ45, AC, HDMI, DP, VGA, USB, P2, ELETRICA) · comprimento (m, informativo).',
        '#       O cabo é ligado de verdade quando possível (portas livres, alcance); senão fica só lógico, com aviso.',
        'WIRE|de:node_est1|ate:switch_principal|tipo:RJ45|comprimento:12.4',
        'WIRE|de:node_mesa1|ate:switch_principal|tipo:RJ45|comprimento:6.0',
        'WIRE|de:node_rec|ate:ap_rec|tipo:RJ45|comprimento:3.0',
        '',
      ].join('\n');
    }
  }

  window.TextDataBridge = TextDataBridge;
})();
