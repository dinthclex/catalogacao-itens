/* js/core/TextMapComum.js — [171ª rodada, 05/10/2026] MAPAS EM TEXTO: base comum (window.TextMapas).
 *
 * Pedido: "Mapas em texto. Já há implementação para isso em 'configurações do app'->'Importar mapa (.txt)' e 'Baixar mapa de EXEMPLO
 * comentado (.txt)'. Elimine tudo e renove conforme os prompts seguintes sobre isso." O formato antigo (js/maptxt.js, CATALOGACAO-MAPA-TXT-V1)
 * foi REMOVIDO. No lugar dele há dois formatos novos, cada um no seu arquivo:
 *   • js/core/TextDataBridge.js  — texto com TAGS por linha (META/ROOM/WALL/DOOR/WINDOW/OBJ/NODE/WIRE, delimitador "|"): ida e volta sem perda.
 *   • js/core/ASCIIMapParser.js  — PLANTA DESENHADA com caracteres (grade + paredes em box-drawing + "porta" + "jjj" + legenda): legível, aproximada.
 * Este arquivo junta o que os dois usam:
 *   - avisos estruturados (linha, tag, código, mensagem) — uma linha ruim é PULADA e registrada, o resto do arquivo continua;
 *   - resolução do "modelo" do catálogo (nome livre → tipo de objeto do app: exato → apelido → pontuação por palavras do tipo e do rótulo);
 *   - objetos de parede (relógio, tomada, interruptor, quadro…): encaixe na face da parede mais próxima, virados para fora;
 *   - COMPOSTOS (ex.: "g" = estação de trabalho: mesa + gabinete + monitor + teclado + mouse + tomada, com os cabos já ligados);
 *   - ligação automática de cabos do simulador de PC (PCSim.validarCabo → map.pcCabos) e dos equipamentos de rede (RedeEquip.conectar);
 *   - aplicar o mapa lido: descarta a cena 3D antiga (dispose), grava no IndexedDB (DB.saveMap) e marca como mapa atual;
 *   - a janela de importação (resumo + avisos + "Abrir como novo mapa" / "Substituir o mapa atual") e os botões das Configurações.
 *
 * Sem módulos ES nem fetch (o app roda em file:///): tudo em window.*, carregado por <script>.
 */
(function () {
  'use strict';

  const TM = {};

  // ───────────────────────── utilidades de texto/número ─────────────────────────
  /** "Cadeira Ergonômica" → "cadeira_ergonomica" (sem acento, minúsculas, espaços/hífens viram "_"). */
  TM.norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[\s\-]+/g, '_');
  /** Número com vírgula ou ponto ("2,8" e "2.8"); `def` se não der. */
  TM.num = (v, def) => { const n = parseFloat(String(v == null ? '' : v).trim().replace(',', '.')); return isFinite(n) ? n : def; };
  /** Número curto para o arquivo: até `d` casas, sem zeros à direita (2.80 → "2.8", 0.0001 → "0"). */
  TM.fmt = (n, d) => { const v = +(+n || 0).toFixed(d == null ? 3 : d); return String(Object.is(v, -0) ? 0 : v); };
  /** "1,2;3,4" ou "1,2,3" → [1,2,3] (aceita espaços). */
  TM.vetor = (s) => String(s == null ? '' : s).split(/[,;\s]+/).filter((x) => x !== '').map((x) => TM.num(x, NaN));
  const RAD = Math.PI / 180;
  TM.RAD = RAD;

  // ───────────────────────── avisos estruturados ─────────────────────────
  /** Lista de avisos: { linha, tag, codigo, msg }. Cada um também vai para o console (console.warn) — "log de aviso técnico estruturado". */
  class Avisos {
    constructor(origem) { this.origem = origem || 'TextMap'; this.lista = []; }
    add(linha, tag, codigo, msg, extra) {
      const a = Object.assign({ linha: linha || 0, tag: tag || '', codigo: codigo || 'AVISO', msg: msg || '' }, extra || {});
      this.lista.push(a);
      try { console.warn('[' + this.origem + '] linha ' + a.linha + (a.tag ? ' (' + a.tag + ')' : '') + ' ' + a.codigo + ': ' + a.msg, a); } catch (e) { /* console indisponível */ }
      return a;
    }
    get length() { return this.lista.length; }
  }
  TM.Avisos = Avisos;

  // ───────────────────────── catálogo: nome livre → tipo do app ─────────────────────────
  /** Apelidos fixos (nomes de mercado/dos prompts → tipo do app). Valor string = tipo; objeto = { tipo, extra } (propriedades a mais). */
  TM.APELIDOS = {
    mesa_escritorio: 'mesa', escrivaninha: 'mesa', mesa_reuniao: 'mesa', bancada: 'mesa',
    cadeira_ergonomica: 'cadeira', cadeira_escritorio: 'cadeira', cadeira_giratoria: 'cadeira',
    rack_servidor: 'rack', rack_rede: 'rack', rack_parede: 'rack', servidor: 'servidor_rack',
    computador: 'pc_escritorio', pc: 'pc_escritorio', desktop: 'pc_escritorio', gabinete_pc: 'pc_escritorio', cpu: 'pc_escritorio', estacao: 'pc_escritorio',
    monitor_pc: 'pc_monitor', tela: 'pc_monitor', teclado_pc: 'pc_teclado', mouse_pc: 'pc_mouse',
    switch: 'switch24', switch_rede: 'switch24', switch_principal: 'switch24', patch_panel: 'patchpanel24',
    nobreak: 'nobreak_torre', ups: 'nobreak_torre', ar: 'ar-condicionado', ar_condicionado: 'ar-condicionado', split: 'ar-condicionado',
    lampada: 'luminaria', luz: 'luminaria', ap: 'access_point', wifi: 'access_point', roteador: 'access_point',
    tomada: 'tomada-dupla', tomada_dupla: 'tomada-dupla', tomada_simples: 'tomada', interruptor: 'interruptor',
    relogio: 'relogio', relogio_parede: 'relogio', escada: 'escada', projetor_teto: 'projetor', datashow: 'projetor', data_show: 'projetor',
  };
  /** Prefixos: qualquer nome que comece assim vira o tipo (ex.: "relogio_analogico_continuo" → relógio; a 173ª refina o modelo). */
  TM.PREFIXOS = [['relogio', 'relogio'], ['escada', 'escada'], ['projetor', 'projetor'], ['cadeira', 'cadeira'], ['mesa', 'mesa'], ['armario', 'armario']];

  /** Todos os tipos conhecidos agora (perfis 3D registrados por todos os módulos: base, PC, impressoras, tomadas, rede…). */
  TM.tipos = () => Object.keys(window.OBJECT3D_PROFILES || {});
  TM.rotulo = (tipo) => { try { return (window.Mapping && Mapping._labelForObjectType) ? Mapping._labelForObjectType(tipo) : tipo; } catch (e) { return tipo; } };

  /** Resolve um "modelo" do arquivo para { tipo, extra } — ou null. Ordem: exato → normalizado → apelido → prefixo → pontuação
   *  (1ª palavra precisa bater com o tipo ou com o rótulo; cada palavra a mais que aparece soma; empate = tipo mais curto). */
  TM.resolverModelo = function (nome) {
    if (!nome) return null;
    const P = window.OBJECT3D_PROFILES || {}, bruto = String(nome).trim();
    if (P[bruto]) return { tipo: bruto, extra: {} };
    const n = TM.norm(bruto);
    if (P[n]) return { tipo: n, extra: {} };
    if (P[n.replace(/_/g, '-')]) return { tipo: n.replace(/_/g, '-'), extra: {} };
    const ap = TM.APELIDOS[n];
    if (ap) { const r = typeof ap === 'string' ? { tipo: ap, extra: {} } : { tipo: ap.tipo, extra: Object.assign({}, ap.extra || {}) }; if (P[r.tipo]) return r; }
    for (const [pre, tipo] of TM.PREFIXOS) if ((n === pre || n.indexOf(pre + '_') === 0) && P[tipo]) return { tipo, extra: {} };
    const tok = n.split('_').filter(Boolean); if (!tok.length) return null;
    let melhor = null;
    TM.tipos().forEach((k) => {
      const kn = TM.norm(k), ln = TM.norm(TM.rotulo(k)), kt = kn.split('_'), lt = ln.split('_');
      const t0 = tok[0];
      if (!(kt.indexOf(t0) >= 0 || lt.indexOf(t0) >= 0 || kn.indexOf(t0) === 0)) return;
      let s = 10;
      for (let i = 1; i < tok.length; i++) if (tok[i].length > 1 && (kn.indexOf(tok[i]) >= 0 || ln.indexOf(tok[i]) >= 0)) s += 3;
      s -= kn.length * 0.01;
      if (!melhor || s > melhor.s) melhor = { s, tipo: k };
    });
    return melhor ? { tipo: melhor.tipo, extra: {} } : null;
  };

  // ───────────────────────── geometria: paredes ─────────────────────────
  /** Parede mais próxima de (x, z) no mesmo piso: { wall, dist, px, pz (ponto na linha central), nx, nz (normal da parede para o ponto), esp }. */
  TM.paredeMaisProxima = function (map, x, z, maxDist, piso) {
    let best = null;
    (map.walls || []).forEach((w) => {
      if ((w.piso || 0) !== (piso || 0)) return;
      const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz; if (L2 < 1e-9) return;
      const t = Math.max(0, Math.min(1, ((x - w.x1) * dx + (z - w.y1) * dz) / L2)), px = w.x1 + dx * t, pz = w.y1 + dz * t, d = Math.hypot(x - px, z - pz);
      if (d > (maxDist == null ? 1e9 : maxDist) || (best && d >= best.dist)) return;
      const L = Math.sqrt(L2); let nx = -dz / L, nz = dx / L;
      if ((x - px) * nx + (z - pz) * nz < 0) { nx = -nx; nz = -nz; }
      best = { wall: w, dist: d, px, pz, nx, nz, esp: w.espessura || 0.12, t };
    });
    return best;
  };
  /** Ângulo do objeto (convenção do mapa: rotY do 3D = −angulo) para a FRENTE local (+z) apontar na direção (nx, nz). */
  TM.anguloParaFrente = (nx, nz) => -Math.atan2(nx, nz);
  /** [171ª] Modelos 3D cuja FRENTE não é o +z local (conferido no 3D: a cadeira nasce com o assento virado para −z). Somado ao ângulo quando
   *  a legenda diz "virado para…" ou quando o objeto fica de costas para a parede. */
  TM.FRENTE_OFFSET = { cadeira: Math.PI };
  TM.anguloFrenteTipo = (tipo, nx, nz) => TM.anguloParaFrente(nx, nz) + (TM.FRENTE_OFFSET[tipo] || 0);
  /** Direção (norte/sul/leste/oeste) para onde aponta a frente de um objeto. */
  TM.direcaoDaFrente = (tipo, angulo) => { const th = -((angulo || 0) - (TM.FRENTE_OFFSET[tipo] || 0)), fx = Math.sin(th), fz = Math.cos(th); return Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'leste' : 'oeste') : (fz > 0 ? 'sul' : 'norte'); };
  /** Direções escritas ("norte", "sul", "leste", "oeste", "n", "s", "l"/"e", "o"/"w") → vetor no plano (norte = −Z, leste = +X). */
  TM.DIRECOES = { norte: [0, -1], n: [0, -1], sul: [0, 1], s: [0, 1], leste: [1, 0], l: [1, 0], e: [1, 0], oeste: [-1, 0], o: [-1, 0], w: [-1, 0] };
  /** local (lx, lz) de um objeto em (X, Z) com `angulo` → mundo. */
  TM.localParaMundo = (X, Z, angulo, lx, lz) => { const th = -angulo, c = Math.cos(th), s = Math.sin(th); return { x: X + lx * c + lz * s, z: Z - lx * s + lz * c }; };

  /** Tipos que vão PRESOS NA PAREDE (altura padrão do centro, m). A legenda pode trocar com "altura X". */
  TM.DE_PAREDE = { relogio: 2.1, tomada: 0.3, 'tomada-dupla': 0.3, 'tomada-tripla': 0.3, 'tomada-20a': 0.3, interruptor: 1.1, 'interruptor-tomada': 1.1, 'quadro-parede': 1.2, 'ar-condicionado': 2.2, espelho1: 0.3, espelho2: 0.3, espelho4: 0.3, extintor: 0.9 };
  TM.ehDeParede = (tipo) => Object.prototype.hasOwnProperty.call(TM.DE_PAREDE, tipo);

  /** Encosta `obj` (já criado) na face da parede mais próxima (até `maxDist`): posição na face + metade da profundidade, virado para fora. */
  TM.fixarNaParede = function (map, obj, maxDist) {
    const pw = TM.paredeMaisProxima(map, obj.x, obj.y, maxDist == null ? 1.5 : maxDist, obj.piso || 0); if (!pw) return null;
    const fp = (window.Mapping && Mapping.objectFootprintFor) ? Mapping.objectFootprintFor(obj) : {};
    const CCS = window.CommercialClockSystem;   /* [173ª] relógios: profundidade física do modelo (o 2D usa uma pegada maior, só para enxergar) */
    const prof = CCS && CCS.ehRelogio(obj.tipo) ? CCS.profundidade(obj) : Math.min(0.4, (obj.profundidade || fp.profundidade || (fp.raio ? 0.04 : 0.05)));
    const off = pw.esp / 2 + prof / 2 + 0.003;
    obj.x = pw.px + pw.nx * off; obj.y = pw.pz + pw.nz * off; obj.angulo = TM.anguloParaFrente(pw.nx, pw.nz);
    obj.paredeId = pw.wall.id;
    return pw;
  };

  // ───────────────────────── criação de objetos ─────────────────────────
  /** Cria um objeto pelo caminho normal do app (Mapping.addObject: nome, camada, componentes, forma padrão…). `o` = { tipo, x, z, angulo,
   *  elevacao (null = empilhamento automático), piso, extra }. Devolve o objeto. */
  TM.criarObjeto = function (map, o) {
    const extra = Object.assign({}, o.extra || {});
    extra.piso = o.piso || 0; extra.angulo = o.angulo || 0;
    if (typeof o.elevacao === 'number' && isFinite(o.elevacao)) extra.elevacao = o.elevacao;
    return Mapping.addObject(map, o.x, o.z, o.tipo, extra);
  };

  // ───────────────────────── cabos automáticos ─────────────────────────
  const PCS = () => window.PCSim;
  /** Liga um cabo do tipo `tipo` ('ac'|'hdmi'|'dp'|'vga'|'usb'|'p2'|'rj45'…) entre os objetos `A` e `B` na primeira dupla de portas livres e
   *  válidas (PCSim.validarCabo: mesmo conector, portas livres, alcance do cabo, mesmo andar). Grava em map.pcCabos. Devolve o cabo ou o motivo. */
  TM.ligarCabo = function (map, A, B, tipo, opc) {
    const S = PCS(); if (!S || !A || !B) return { ok: false, motivo: 'Simulador de PC indisponível.' };
    opc = opc || {};
    const pa = S.portas(A).filter((p) => p.tipo === tipo && (opc.portaA ? p.id === opc.portaA : true)), pb = S.portas(B).filter((p) => p.tipo === tipo && (opc.portaB ? p.id === opc.portaB : true));
    const ordem = (l) => l.slice().sort((x, y) => (y.ativa ? 1 : 0) - (x.ativa ? 1 : 0));
    let ultimo = 'Sem porta ' + tipo.toUpperCase() + ' livre.';
    for (const p of ordem(pa)) for (const q of ordem(pb)) {
      const a = { obj: A.id, porta: p.id }, b = { obj: B.id, porta: q.id }, motivo = S.validarCabo(map, a, b);
      if (motivo) { ultimo = motivo; continue; }
      const cabo = { id: 'cabo_' + Math.random().toString(36).slice(2, 9), tipo, a, b };
      S.cabos(map).push(cabo);
      return { ok: true, cabo };
    }
    return { ok: false, motivo: ultimo };
  };
  /** Cabo de rede entre dois equipamentos de rede (switch ↔ patch panel…) pela engine de rede, na primeira porta livre de cada um. */
  TM.ligarRede = function (map, A, B, opc) {
    const R = window.RedeEquip; if (!R || !R.conectar) return { ok: false, motivo: 'Engine de rede indisponível.' };
    opc = opc || {};
    const livres = (o, lado) => { const sp = R.especificar(o.tipo); return ((sp && sp.portas) || []).filter((q) => (q.tipo === 'rj45' || q.tipo === 'keystone') && !(R.caboDaPorta && R.caboDaPorta(map, o.id, q.n, lado))).map((q) => q.n); };
    const la = opc.ladoA || 'frente', lb = opc.ladoB || 'frente';
    const na = opc.portaA != null ? [+opc.portaA] : livres(A, la), nb = opc.portaB != null ? [+opc.portaB] : livres(B, lb);
    if (!na.length || !nb.length) return { ok: false, motivo: 'Sem porta livre no equipamento de rede.' };
    const r = R.conectar(map, A, na[0], B, nb[0], { tipo: opc.cabo, length: opc.comprimento, ladoA: la, ladoB: lb });
    return r && r.ok ? { ok: true, cabo: r.cabo } : { ok: false, motivo: (r && r.erro) || 'Falha ao ligar.' };
  };

  // ───────────────────────── COMPOSTOS ─────────────────────────
  /** Registro de compostos: nome → fn(map, ctx) onde ctx = { x, z, angulo|null, piso, avisos, linha, tag, mods }. Devolve a lista de objetos.
   *  A legenda do ASCII e o OBJ das tags aceitam o nome do composto como "modelo" (ex.: "g = estacao_trabalho"). */
  TM.COMPOSTOS = {};
  TM.registrarComposto = (nome, fn) => { TM.COMPOSTOS[TM.norm(nome)] = fn; };
  TM.ehComposto = (nome) => !!TM.COMPOSTOS[TM.norm(nome)];

  /** Estação de trabalho ("g"): mesa comercial (1,20 × 0,60 × 0,74 m) com o gabinete (PC de escritório) à direita de quem senta, monitor no
   *  centro ao fundo, teclado e mouse à frente; tomada dupla na parede atrás da mesa (ou atrás da mesa, sem parede perto); cabos ligados:
   *  energia do PC e do monitor na tomada, vídeo (HDMI → DisplayPort → VGA, o que houver) e USB do teclado e do mouse no PC.
   *  Orientação: sem direção na legenda, as COSTAS da mesa ficam para a parede mais próxima (até 1,5 m) — quem senta fica de frente para ela. */
  TM.registrarComposto('estacao_trabalho', function (map, ctx) {
    const av = ctx.avisos, piso = ctx.piso || 0;
    let X = ctx.x, Z = ctx.z, ang = ctx.angulo;
    const pw = TM.paredeMaisProxima(map, X, Z, 1.5, piso);
    if (ang == null) ang = pw ? TM.anguloParaFrente(pw.nx, pw.nz) : 0;
    /* encosta: se a parede está perto demais (a mesa a atravessaria), afasta o centro até 3 cm da face */
    if (pw && ctx.angulo == null) { const min = pw.esp / 2 + 0.3 + 0.03; if (pw.dist < min) { X = pw.px + pw.nx * min; Z = pw.pz + pw.nz * min; } }
    const L = (lx, lz) => TM.localParaMundo(X, Z, ang, lx, lz);
    const base = { piso };
    const mesa = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'mesa', x: X, z: Z, angulo: ang, elevacao: 0 }));
    const topo = (window.Mapping && Mapping.objectTopHeight) ? Mapping.objectTopHeight(mesa) : 0.74;
    /* frente de quem senta = +z local (o monitor olha para +z); a direita de quem senta (olhando para −z) é +x */
    const p = L(0.4, -0.06), pc = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'pc_escritorio', x: p.x, z: p.z, angulo: ang, elevacao: topo }));
    const m = L(-0.08, -0.16), mon = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'pc_monitor', x: m.x, z: m.z, angulo: ang, elevacao: topo }));
    const t = L(-0.08, 0.12), tec = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'pc_teclado', x: t.x, z: t.z, angulo: ang, elevacao: topo }));
    const u = L(0.22, 0.14), mou = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'pc_mouse', x: u.x, z: u.z, angulo: ang, elevacao: topo }));
    /* tomada: na face da parede atrás da mesa (mesma direção), senão atrás da mesa a 30 cm do chão */
    const tr = L(0.3, -0.34);
    const tom = TM.criarObjeto(map, Object.assign({}, base, { tipo: 'tomada-dupla', x: tr.x, z: tr.z, angulo: ang, elevacao: 0.3 }));
    const fix = pw ? TM.fixarNaParede(map, tom, 1.0) : null;
    if (!fix && av) av.add(ctx.linha, ctx.tag || 'g', 'SEM_PAREDE', 'Estação de trabalho sem parede a menos de 1 m: a tomada ficou atrás da mesa.');
    const lista = [mesa, pc, mon, tec, mou, tom];
    const grupo = 'est_' + Math.random().toString(36).slice(2, 8);
    lista.forEach((o) => { o.compostoId = grupo; o.composto = 'estacao_trabalho'; });
    /* cabos: energia, vídeo e USB */
    const falhas = [];
    const tenta = (A, B, tipos, rot) => { for (const tp of tipos) { const r = TM.ligarCabo(map, A, B, tp); if (r.ok) return true; if (tp === tipos[tipos.length - 1]) falhas.push(rot + ': ' + r.motivo); } return false; };
    tenta(pc, tom, ['ac'], 'energia do PC'); tenta(mon, tom, ['ac'], 'energia do monitor');
    tenta(mon, pc, ['hdmi', 'dp', 'vga', 'usbc'], 'vídeo'); tenta(tec, pc, ['usb'], 'teclado'); tenta(mou, pc, ['usb'], 'mouse');
    if (falhas.length && av) av.add(ctx.linha, ctx.tag || 'g', 'CABO', 'Estação de trabalho: cabo(s) não ligado(s) — ' + falhas.join('; '));
    return lista;
  });

  // ───────────────────────── [172ª] ESCADAS e LAJES dos andares ─────────────────────────
  /** Escada que liga o andar `piso` ao de cima. `x, z` = centro do PRIMEIRO degrau (onde se começa a subir: o "eee" da planta);
   *  `dir` = [dx, dz] sentido da subida no mapa (norte = [0, −1]). A rotação vem de um THREE.Quaternion (do +Z local para a direção da subida)
   *  convertido para o ângulo do objeto (yaw). Degraus pela regra de Blondel (espelho ≈ 17,5 cm, piso 28 cm: 2e + p ≈ 63 cm); a altura total
   *  é o pé-direito (do Y do bloco até o Y do andar de cima). `cel` = tamanho da célula no sentido da subida (o 1º degrau começa na borda dela). */
  TM.ESPELHO = 0.175; TM.PISADA = 0.28;
  TM.criarEscada = function (map, o) {
    const H = o.H || map.alturaPiso || 2.8, dx = o.dir[0], dz = o.dir[1], n = Math.hypot(dx, dz) || 1, gx = dx / n, gz = dz / n;
    let ang = TM.anguloParaFrente(gx, gz);
    const TH = window.THREE;
    if (TH && TH.Quaternion) {
      const q = new TH.Quaternion().setFromUnitVectors(new TH.Vector3(0, 0, 1), new TH.Vector3(gx, 0, gz));
      const e = new TH.Euler().setFromQuaternion(q, 'YXZ'); ang = -e.y;   /* rotY do 3D = −ângulo do mapa */
    }
    const degraus = Math.max(3, Math.round(H / TM.ESPELHO)), P = degraus * TM.PISADA, L = o.largura > 0 ? o.largura : 1.2, cel = o.cel || 0;
    const cx = o.x + gx * (P / 2 - cel / 2), cz = o.z + gz * (P / 2 - cel / 2);
    const esc = TM.criarObjeto(map, { tipo: 'escada', x: cx, z: cz, angulo: ang, elevacao: 0, piso: o.piso || 0,
      extra: { escadaModelo: 'padrao', escadaDegraus: degraus, ligaAndares: { de: o.piso || 0, para: (o.piso || 0) + 1 } } });
    Object.assign(esc, { largura: L, profundidade: P, altura: H, alturaEscada: H });   /* depois do addObject: a forma padrão (1,30 × 3,00) não pode ganhar */
    return esc;
  };
  /** [172ª] Direção (das 4) com a parede mais LONGE de (x, z) no andar — um projetor no teto aponta para a parede do fundo (a da tela). */
  TM.direcaoMaisLonga = function (map, x, z, piso) {
    let melhor = [0, -1], dMax = -1;
    [[0, -1], [0, 1], [1, 0], [-1, 0]].forEach(([dx, dz]) => {
      let d = 40;
      (map.walls || []).forEach((w) => {
        if ((w.piso || 0) !== (piso || 0)) return;
        const ex = w.x2 - w.x1, ez = w.y2 - w.y1, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return;
        const t = ((w.x1 - x) * ez - (w.y1 - z) * ex) / den, u = ((w.x1 - x) * dz - (w.y1 - z) * dx) / den;
        if (t > 0.05 && u >= 0 && u <= 1 && t < d) d = t;
      });
      if (d > dMax) { dMax = d; melhor = [dx, dz]; }
    });
    return melhor;
  };
  /** 4 cantos (mundo) da pegada de um objeto retangular. */
  TM.cantos = function (o) {
    const th = -(o.angulo || 0), c = Math.cos(th), s = Math.sin(th), L = (o.largura || 1) / 2, P = (o.profundidade || 1) / 2;
    return [[-L, -P], [L, -P], [L, P], [-L, P]].map(([lx, lz]) => [o.x + lx * c + lz * s, o.y - lx * s + lz * c]);
  };
  /** Laje do andar `piso` (≥ 1) sobre o retângulo [x0..x1] × [z0..z1], com FUROS nas escadas que chegam nela vindas do andar de baixo.
   *  Vai como objeto "Piso" (CustomFloor) do andar térreo com elevação = piso × pé-direito − espessura: assim o topo fica exatamente no Y do
   *  andar e o personagem (colisão por elevação, Mapping.alturaDoPiso) consegue subir a escada e andar em cima. */
  TM.criarLaje = function (map, o) {
    const H = map.alturaPiso || 2.8, esp = 0.12, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, w = (o.x1 - o.x0) / 2, d = (o.z1 - o.z0) / 2;
    const laje = TM.criarObjeto(map, { tipo: 'piso', x: cx, z: cz, angulo: 0, elevacao: o.piso * H - esp, piso: 0, extra: { lajeDoAndar: o.piso, nome: 'Laje do andar ' + o.piso } });
    Object.assign(laje, { forma: 'retangulo', largura: w * 2, profundidade: d * 2, altura: esp });
    const furos = (map.objects || []).filter((e) => e.tipo === 'escada' && e.ligaAndares && e.ligaAndares.para === o.piso).map((e) => TM.cantos(e))
      .filter((cs) => cs.some(([x, z]) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1))
      .map((cs) => cs.map(([x, z]) => [Math.max(-w + 0.02, Math.min(w - 0.02, x - cx)), Math.max(-d + 0.02, Math.min(d - 0.02, z - cz))]));
    laje.pisoPoligono = { contorno: [[-w, -d], [w, -d], [w, d], [-w, d]], furos };
    return laje;
  };

  // ───────────────────────── aplicar o mapa lido (dispose + IndexedDB) ─────────────────────────
  /** Descarta a cena 3D atual (malhas, geometrias e materiais via dispose) antes de trocar o mapa. */
  TM.descartarCena = function () {
    const V = window.View3D;
    try { if (V && V._running && V.unmount) V.unmount(); } catch (e) { console.warn('[TextMap] View3D.unmount:', e); }
    try { const eng = V && V._engine; if (eng && eng._disposeGroupContents) eng._disposeGroupContents(); } catch (e) { console.warn('[TextMap] dispose:', e); }
  };
  /** Grava o mapa lido. modo 'novo' = mapa novo (id novo); 'substituir' = ocupa o lugar do mapa `alvoId` (mesmo id, mesmo pai).
   *  Devolve o mapa gravado. */
  TM.aplicar = async function (map, opc) {
    opc = opc || {};
    TM.descartarCena();
    if (opc.modo === 'substituir' && opc.alvoId) {
      const antigo = (window.PSM && PSM.mapa(opc.alvoId)) || await DB.getMap(opc.alvoId);   /* [217ª] lê o estado em RAM (síncrono) */
      map.id = opc.alvoId;
      if (antigo) { map.parentId = antigo.parentId || null; map.criadoEm = antigo.criadoEm || map.criadoEm; }
    }
    try { Mapping.ensureNewFields(map); } catch (e) { /* mapa já completo */ }
    try { if (Mapping.ensureAllElementsLayered) Mapping.ensureAllElementsLayered(map); } catch (e) { /* idem */ }
    Mapping.recalcBounds(map);
    /* [172ª] "sincronize os dados com o IndexedDB em formato de Chunks regionais": mapa espalhado (blocos longe uns dos outros) ou muito
     *  grande liga o modo extenso (js/core/LargeMapSystem.js) e pede a partição em blocos regionais assim que o mapa abrir no 2D
     *  (MapaExtenso.particionar trabalha sobre o mapa aberto — ver o gancho em LargeMapSystem.desenhar2D). */
    try {
      const b = map.bounds || {}, ext = Math.max((b.maxX || 0) - (b.minX || 0), (b.maxY || 0) - (b.minY || 0));
      if (window.MapaExtenso && (ext > TM.LIMITE_EXTENSO_M || (map.objects || []).length > TM.LIMITE_EXTENSO_OBJ) && !(map.extenso && map.extenso.ativo)) {
        map.extenso = Object.assign({}, map.extenso || {}, { ativo: true, particionarAoAbrir: true });
      }
    } catch (e) { console.warn('[TextMap] extenso:', e); }
    map.atualizadoEm = DB.nowISO ? DB.nowISO() : new Date().toISOString();
    /* [217ª] o mapa lido entra no estado em RAM (PersistenceStateManager.activeState) na hora e vai ao disco numa ÚNICA transação,
     *  já repartido em blocos regionais (ver js/persistence-state.js) — nenhuma leitura do IndexedDB durante a montagem. */
    await DB.saveMap(map, { immediate: true });
    await DB.setCurrentMap(map.id);
    try { if (window.OrganizeView && OrganizeView.invalidate) OrganizeView.invalidate(); } catch (e) { /* tela não montada */ }
    try { if (window.MapView && MapView._map && MapView._map.id === map.id) MapView._map = map; } catch (e) { /* idem */ }
    return map;
  };

  // ───────────────────────── detecção do formato + janela de importação ─────────────────────────
  /** 'tags' | 'ascii' | 'antigo' | null */
  TM.detectar = function (texto) {
    const t = String(texto || '');
    if (/^\s*CATALOGACAO-MAPA-TXT-V1/m.test(t)) return 'antigo';
    if (/^\s*(META|ROOM|WALL|DOOR|WINDOW|OBJ|NODE|WIRE)\s*\|/m.test(t)) return 'tags';
    if (/grade\s*\[\s*\d+\s*[x×X]\s*\d+\s*\]/.test(t)) return 'ascii';
    if (/[│─┌┐└┘├┤┬┴┼║═╔╗╚╝╠╣╦╩╬┃━┏┓┗┛]/.test(t) || /^\s*\+-{2,}[-+]*\+\s*$/m.test(t)) return 'ascii';   /* [315ª] desenho de paredes sem o cabeçalho "grade" */
    return null;
  };
  /** Lê o texto no formato detectado: { formato, map, avisos (lista), resumo }. */
  TM.ler = async function (texto) {
    const f = TM.detectar(texto);
    if (f === 'tags') { const r = await new window.TextDataBridge().importFromTXT(texto); return Object.assign({ formato: f }, r); }
    if (f === 'ascii') { const r = await new window.ASCIIMapParser(window.MapaTxtCorrespondencia && MapaTxtCorrespondencia.opcoesImport ? MapaTxtCorrespondencia.opcoesImport() : {}).parse(texto); return Object.assign({ formato: f }, r); }   /* [315ª] célula padrão e caracteres sem legenda pelas opções da correspondência */
    if (f === 'antigo') throw new Error('Este .txt está no formato antigo (CATALOGACAO-MAPA-TXT-V1), que foi substituído na 171ª rodada. Veja os exemplos novos em Configurações ("📄 Exemplo comentado (tags)" / "🔤 Exemplo comentado (planta ASCII)").');
    throw new Error('Formato não reconhecido: o arquivo precisa ter linhas com tags (META|…, WALL|…, OBJ|…) ou uma planta ASCII (desenho de paredes │ ─ ┌ ┐ … ou + - |, com ou sem "grade [C x L] = [Wm x Cm]").');
  };
  TM.resumo = (map) => ({ paredes: (map.walls || []).length, portas: (map.portas || []).length, janelas: (map.janelas || []).length, objetos: (map.objects || []).length,
    comodos: ((map.eletrica && map.eletrica.comodos) || []).length, cabos: (map.pcCabos || []).length + (map.cabos || []).length, nos: ((map.grafoLogico && map.grafoLogico.nos) || []).length });

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Lê o arquivo escolhido e abre a janela de confirmação (resumo, avisos, novo × substituir). */
  TM.importarArquivo = async function (file) {
    let r;
    try { r = await TM.ler(await file.text()); }
    catch (err) { console.warn('[TextMap] leitura:', err.message); toast(err.message, 'danger', 9000); return null; }
    const s = TM.resumo(r.map);
    if (!s.paredes && !s.objetos && !s.portas && !s.janelas) { toast('Nenhuma parede, porta, janela ou objeto encontrado neste arquivo.', 'warn', 6500); return null; }
    let atual = null; try { atual = await DB.getOrCreateSingleMap(); } catch (e) { /* sem mapa */ }
    return new Promise((resolve) => {
      const modal = document.createElement('div'); modal.className = 'modal-backdrop'; modal.id = 'textmap-import';
      const todos = r.avisos || [], av = todos.filter((a) => a.nivel !== 'info'), info = todos.filter((a) => a.nivel === 'info');
      const lista = (l) => l.map((a) => '<div style="padding:2px 0;border-bottom:1px solid var(--border,#333)"><code>linha ' + a.linha + (a.tag ? ' ' + esc(a.tag) : '') + '</code> <b>' + esc(a.codigo) + '</b> — ' + esc(a.msg) + '</div>').join('');
      modal.innerHTML = '<div class="modal-sheet" style="max-width:600px;text-align:left"><div class="handle"></div>'
        + '<h3 style="margin-top:0">📄 Importar mapa em texto</h3>'
        + '<p style="font-size:13px;margin:4px 0 8px">Arquivo <b>' + esc(file.name) + '</b> — formato <b>' + (r.formato === 'tags' ? 'texto com tags (TextDataBridge)' : 'planta ASCII (ASCIIMapParser)') + '</b>.<br>'
        + 'Mapa <b>' + esc(r.map.nome) + '</b>: ' + s.paredes + ' parede(s), ' + s.portas + ' porta(s), ' + s.janelas + ' janela(s), ' + s.objetos + ' objeto(s), ' + s.comodos + ' cômodo(s), ' + s.cabos + ' cabo(s)' + (s.nos ? ', ' + s.nos + ' nó(s) lógico(s)' : '') + '.</p>'
        + (av.length ? '<details' + (av.length <= 6 ? ' open' : '') + ' style="font-size:12px;margin-bottom:8px"><summary>⚠️ ' + av.length + ' aviso(s) — o que tinha problema foi pulado ou ajustado; o resto foi lido</summary><div style="max-height:180px;overflow:auto;margin-top:4px">' + lista(av) + '</div></details>' : '<p style="font-size:12px;color:var(--text-dim)">Nenhum aviso.</p>')
        + (info.length ? '<details style="font-size:12px;margin-bottom:8px"><summary>ℹ️ ' + info.length + ' observação(ões) (modelos aproximados, objetos criados)</summary><div style="max-height:150px;overflow:auto;margin-top:4px">' + lista(info) + '</div></details>' : '')
        + '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end">'
        + '<button class="btn secondary sm" data-a="cancelar">Cancelar</button>'
        + (r.formato === 'ascii' && window.MapaTxtCorrespondencia ? '<button class="btn secondary sm" data-a="corresp" title="[315ª] Abre o texto ao lado da planta 2D/3D para conferir/corrigir antes de gravar">🔍 Ver correspondência</button>' : '')
        + (atual ? '<button class="btn secondary sm" data-a="substituir" title="Apaga o conteúdo do mapa atual e coloca este no lugar (mesmo mapa, mesmo id)">♻️ Substituir o mapa atual (' + esc(atual.nome) + ')</button>' : '')
        + '<button class="btn sm" data-a="novo" title="Cria um mapa novo com este conteúdo e passa a usá-lo">➕ Abrir como novo mapa</button></div></div>';
      document.body.appendChild(modal);
      const fim = (v) => { modal.remove(); resolve(v); };
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) fim(null); });
      modal.querySelectorAll('button[data-a]').forEach((b) => { b.onclick = async () => {
        const a = b.dataset.a; if (a === 'cancelar') return fim(null);
        if (a === 'corresp') { fim(null); file.text().then((t) => MapaTxtCorrespondencia.abrir({ texto: t, nome: file.name })); return; }   /* [315ª] */
        if (a === 'substituir' && !confirm('Substituir TODO o conteúdo do mapa "' + (atual && atual.nome) + '" pelo do arquivo? (itens e fotos vinculados não são apagados)')) return;
        b.disabled = true;
        try {
          const map = await TM.aplicar(r.map, { modo: a, alvoId: atual && atual.id });
          toast('Mapa "' + map.nome + '" importado ✓' + (av.length ? ' (' + av.length + ' aviso(s) — veja o console)' : '') + ' — abra Mapa › Planta baixa.', 'ok', 6000);
          fim(map);
        } catch (err) { console.error('[TextMap] gravar:', err); toast('Erro ao gravar o mapa: ' + err.message, 'danger', 7000); b.disabled = false; }
      }; });
    });
  };

  function toast(msg, type, duration) { try { if (window.Utils && Utils.toast) Utils.toast(msg, { type: type || 'ok', duration: duration || 3000 }); } catch (e) { /* sem UI */ } }
  TM.toast = toast;
  TM.LIMITE_EXTENSO_M = 300; TM.LIMITE_EXTENSO_OBJ = 3000;
  /** Baixa um texto como arquivo .txt (Utils.downloadText do app). */
  TM.baixar = (texto, nome) => { if (window.Utils && Utils.downloadText) Utils.downloadText(texto, nome, 'text/plain', { notify: false }); };

  window.TextMapas = TM;
})();
