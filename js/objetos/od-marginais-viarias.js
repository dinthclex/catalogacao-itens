/* =====================================================================================================================
 * js/objetos/od-marginais-viarias.js — [247ª rodada, 15/10/2026] EQUIPAMENTOS MARGINAIS DAS ESTRADAS E FERROVIAS + PASSAGENS DE NÍVEL
 * (window.MarginaisViarias, apelido window.LinearInfrastructureFurnitureEngine).
 *
 * Pedido: "Depois de colocado as estradas/trilhos deve fazer a instalação de sinalização (placas e luzes), postes, guard-rails, ligação aos
 * sistemas elétricos e de rede de internet placas. Deve-se observar para o cruzamento de uma estrada com uma linha férrea. Colocar a
 * sinalização, placas e avisos também sonoros e luzes." + prompts 1a/1b (sistemas da cidade: LinearInfrastructureFurnitureEngine).
 *
 * QUANDO INSTALA: estrada ('estrada') ou ferrovia ('ferrovia') CONCLUÍDA — sem obra/planejamento pendente (obj.obra.concluida, fração ≥ 1,
 *   obj.tracado.planejamento etc. são lidos de forma defensiva) — recebe obj.marginais = { ativo, auto, … } na 1ª varredura (a cada 2 s, no laço
 *   do 3D) e os equipamentos aparecem. No painel do objeto (seção "🚦 Marginais", acrescentada por gancho em ObjDet.REG.estrada/ferrovia
 *   .painelExtra/.wireExtra — sem editar aqueles arquivos): "🚦 Instalar marginais" (reinstala), "🗑️ Remover" e o que entra.
 * AMOSTRAGEM DO TRAÇADO: estradas por Tracado.amostrar(obj, 2) (Bézier/arcos + greide); ferrovias pela curva do runtime dos trens
 *   (ODFerrovia.vias → R.C.curva, a mesma do trem — o "s" do cruzamento é o mesmo s dos trens) ou, sem o 3D, por Tracado/ODFerrovia.curvaDe.
 *   Cada amostra vai para o MUNDO: p = obj + R(ângulo)·(x, z); tangente t = R·(tx, tz); normal horizontal n = (−t.z, t.x) — n é o lado DIREITO
 *   de quem anda no sentido +s (mão de direção brasileira). Raio de curvatura R = Δs / Δθ (janela de ±3 amostras).
 * ESTRADA (InstancedMesh: UMA malha por tipo de peça por via — milhares de postes em ~15 chamadas de desenho):
 *   • postes de iluminação LED de 9 m a cada 25 m, lados alternados (na calçada; no acostamento da rodovia; sobre o tabuleiro do viaduto junto
 *     à barreira), braço de 2,2 m para a pista; pulam túneis, a área das passagens de nível e os pontos onde a rede elétrica da cidade
 *     (GlobalPowerGridEngine, postes de 35 m) já pôs um poste com luminária (≤ 7 m). À noite, poste ENERGIZADO acende a luminária
 *     (emissivo) e projeta uma "poça" de luz aditiva no chão — sem luz real (não muda o nº de luzes dos shaders = nada recompila).
 *   • placas: R-19 (velocidade máxima da seção) no início de cada sentido e depois das curvas; A-1/A-2 (curva acentuada à direita/esquerda)
 *     50 m antes de cada curva fechada (trecho com R < 70 m na rua, 90 m na avenida, 180/250 m nas rodovias e giro ≥ 20°) — o sentido da seta
 *     vem do sinal de Δθ e inverte no sentido −s; A-39 (passagem de nível com barreira) 100 m antes de cada passagem de nível.
 *   • defensas metálicas (guard-rail perfil W, postes a cada 2 m): no lado de FORA das curvas fechadas das rodovias e nos 30 m de aproximação
 *     dos viadutos/aterros (o tabuleiro já tem barreira New Jersey); balizadores com refletor âmbar a cada 16 m nos acostamentos das rodovias.
 *   • painel de mensagens variáveis (PMV de LED) em rodovias/avenidas ≥ 200 m, um por sentido: "PASSAGEM DE NÍVEL A 300 m", "TREM PASSANDO —
 *     PARE", "PISTA MOLHADA — REDUZA", "VEL. MÁX. 80 km/h". Só funciona com ENERGIA e REDE.
 * FERROVIA: sinais de bloco (mastro + cabeça com lentes vermelha/verde em instanceColor) a cada 400 m, um por sentido, vermelhos enquanto houver
 *   trem nos 400 m à frente; marcos quilométricos (km 0, 1, 2 …); placas "APITE" 250 m antes de cada passagem de nível (os postes da catenária
 *   são do od-ferrovia).
 * ENERGIA E REDE: postes, sinais e PMV são nós que só funcionam LIGADOS. A cada varredura procura a fonte energizada mais próxima do traçado:
 *   subestação energizada (GlobalPowerGridEngine.energ; sem a rede da cidade: subestação "ativa"), poste da rede elétrica com continuidade
 *   (GPE.postes[].lig), poste avulso, quadro elétrico ligado (quadro / quadro-distribuicao / quadro-parede, sem apagão) ou usina; e a fonte de
 *   dados (rack, switch, armário de telecom, central telefônica, ERB, patch panel). O cabo subterrâneo vai da fonte até o ponto mais próximo da via
 *   (linha tracejada rente ao chão: âmbar = energia, ciano = fibra; caixa de passagem no encontro) e segue enterrado sob a calçada. Sem fonte no
 *   alcance → luzes apagadas, PMV escuro e o painel diz "sem energia".
 * PASSAGEM DE NÍVEL (detectRailRoadCrossings): interseção no plano XZ dos segmentos das polilinhas (mundo) das estradas e ferrovias concluídas,
 *   no mesmo nível (|Δy| < 2 m; a estrada com "Passar por cima automaticamente" vira viaduto e não gera passagem) e com ângulo ≥ 15°. Em cada
 *   uma: tabuleiro de borracha na altura do boleto (0,585 m) com rampas de 6 m, 2 cancelas automáticas (à direita de quem chega, braço de meia
 *   pista listrado), cruz de Santo André, placa "PARE OLHE ESCUTE", 2 lanternas vermelhas que piscam ALTERNADAS (emissivo), linha de retenção
 *   e sineta eletrônica (Web Audio: 3 parciais inarmônicas de sino, "dim" a cada 0,55 s, volume pela distância à câmera e pan estéreo pelo lado,
 *   no barramento 'transporte' do UnifiedAudioManager — respeita o mudo/volume do painel 🔊).
 *   TRENS (ODFerrovia.vias → R.trens: s da frente, dir, v, Ltrem): fecha com um trem a ≤ 150 m (até 400 m nos trens rápidos: 12 s) vindo para o
 *   cruzamento ou OCUPANDO o cruzamento (frente passou e a cauda ainda não, com folga). Lanternas e sineta na hora; as cancelas descem 1,5 s
 *   depois, em 2 s (suavizado); passada a cauda: sineta para, cancelas sobem em 2 s e as lanternas apagam com elas em cima.
 *   TRÂNSITO: MarginaisViarias.bloqueado(idEstrada, s, dir) → { sParada, gap } | false para quem quiser consultar; e os carros autônomos das
 *   estradas (Estradas.ia, od-estradas) freiam (v ≤ √(2·4·gap)) e param na linha de retenção — ajuste feito DEPOIS do quadro deles, sem editar
 *   aquele arquivo. Sobre o tabuleiro os carros sobem a rampa (elevação/arfagem) e quem anda a pé também (Mapping.alturaDoPiso).
 *   CONGELA: câmera a mais de 400 m da passagem ou aba escondida → sem animação e sem som.
 * PERSISTÊNCIA: obj.marginais = { ativo, auto, luzes, guardRails, placas, delineadores, painel, sinais, km, espacamento, estado: { contagens,
 *   energia, rede, cruzamentos } } — gravado com o mapa (gravação silenciosa só quando o estado muda). Kill-switch: MapConfig._cache.marginaisAtivas === false.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const H_DECK = 0.585, MEIO_DECK = 2.0, RAMPA = 6, APROX = 150, PRE = 1.5, DESCE = 2, SOBE = 2, CONGELA = 400;
  const PADRAO = { ativo: true, luzes: true, guardRails: true, placas: true, delineadores: true, painel: true, sinais: true, km: true, espacamento: 25 };
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().marginaisAtivas !== false;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const TR = () => window.Tracado;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const porTipo = (m, t) => (window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, t) : (m.objects || []).filter((o) => o.tipo === t));
  const thetaFrente = (fx, fz) => Math.atan2(fx, fz);      /* rotation.y que leva o +z local para (fx, fz) */
  const thetaEixoX = (vx, vz) => Math.atan2(-vz, vx);      /* rotation.y que leva o +x local para (vx, vz) */

  // ─────────────────────────── estado da obra (leitura defensiva) ───────────────────────────
  function emObra(o) {
    try { if (TR() && TR().obraDe && o && o.obra && TR().obraDe(o)) return true; } catch (e) { /* ignora */ }   /* planta de planejamento (od-tracado) */
    const ob = o && o.obra;
    if (ob && typeof ob === 'object' && !ob.concluida) {
      const f = ob.fracao != null ? +ob.fracao : (ob.total ? (+ob.progresso || 0) / +ob.total : null);
      if (!(f >= 1)) return true;
    }
    const t = o && o.tracado, pl = (t && (t.planejamento || t.planejado || t.projeto)) || o.planejamento;
    if (pl === true) return true;
    if (pl && typeof pl === 'object' && !pl.concluida && !pl.concluido && !(+(pl.progresso != null ? pl.progresso : (pl.fracao != null ? pl.fracao : 0)) >= 1)) return true;
    if (o.planejado === true || o.emObra === true || /^(planejad|projet|obra|em[-_ ]?obra|constru)/i.test(String(o.status || ''))) return true;
    if (o.tipo === 'ferrovia' && window.ODFerrovia && ODFerrovia.vias) { const R = ODFerrovia.vias.get(o.id); if (R && R.emObra) return true; }
    return false;
  }
  const cfgDe = (o) => Object.assign({}, PADRAO, (o && o.marginais) || {});

  // ─────────────────────────── amostragem no mundo ───────────────────────────
  const _am = new WeakMap();
  function mundo(o, pts, base) {
    const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a);
    /* [247ª] alt = altura sobre o relevo (od-tracado novo); tunel = túnel de subsolo OU de montanha — sem eles, cai no greide (y) */
    return pts.map((p) => ({ x: o.x + p.x * c - p.z * s, z: o.y + p.x * s + p.z * c, y: base + p.y, yl: p.y, alt: p.alt != null ? p.alt : p.y, tun: p.tunel != null ? !!p.tunel : p.y < -1.5, tx: p.tx * c - p.tz * s, tz: p.tx * s + p.tz * c, s: p.s, R: p.R }));
  }
  function raios(pts) {
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 3)], b = pts[Math.min(pts.length - 1, k + 3)], da = Math.atan2(b.tz, b.tx) - Math.atan2(a.tz, a.tx), dth = Math.abs(((da + Math.PI * 3) % TAU) - Math.PI), ds = Math.max(1e-3, b.s - a.s);
      pts[k].R = dth < 1e-5 ? 1e6 : ds / dth;
    }
  }
  function amostras(o) {
    const F = window.ODFerrovia, R = o.tipo === 'ferrovia' && F && F.vias ? F.vias.get(o.id) : null;
    const sig = [o.x, o.y, o.angulo || 0, o.elevacao || 0, o.modelo, o.largura, o.profundidade, o.tracado ? JSON.stringify(o.tracado.pts) + (o.tracado.auto === false ? 'm' : 'a') + (o.tracado.fechado ? 'f' : '') : '', R ? R.C.L.toFixed(2) + ':' + (R.g && R.g.position ? R.g.position.y : 0) : '-'].join('|');
    const c = _am.get(o); if (c && c.sig === sig) return c.A;
    let A = null;
    try {
      if (o.tipo === 'estrada' && TR()) {
        const B = TR().amostrar(o, 2); A = { L: B.L, fechado: B.fechado, pts: mundo(o, B.pts, +o.elevacao || 0) };
      } else if (o.tipo === 'ferrovia') {
        let C = R && R.C; const base = R ? ((R.g && R.g.position && R.g.position.y) || 0) : (+o.elevacao || 0);
        const livre = OD.modeloDe(o) === 'livre';
        if (!C && livre && TR()) { const B = TR().amostrar(o, 2); A = { L: B.L, fechado: B.fechado, pts: mundo(o, B.pts, base) }; }
        else {
          if (!C && F && F.curvaDe && window.THREE) { const md = OD.REG.ferrovia && OD.REG.ferrovia.modelos[OD.modeloDe(o)]; C = F.curvaDe(THREE, OD.modeloDe(o), +o.largura || (md ? md.w : 300), +o.profundidade || (md ? md.d : 120), o); }
          if (C) {
            const n = Math.max(8, Math.ceil(C.L / 2)), loc = [];
            for (let i = 0; i <= n; i++) { const u = Math.min(1, i / n), p = C.curva.getPointAt(u), t = C.curva.getTangentAt(u), th = Math.hypot(t.x, t.z) || 1; loc.push({ x: p.x, z: p.z, y: p.y || 0, tx: t.x / th, tz: t.z / th, s: u * C.L }); }
            A = { L: C.L, fechado: !!C.fechada, pts: mundo(o, loc, base) }; raios(A.pts);
          }
        }
      }
    } catch (e) { console.warn('[Marginais] amostras', o.id, e); A = null; }
    if (A) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; A.pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }); A.bb = { x0, x1, z0, z1 }; A.sig = sig; }
    _am.set(o, { sig, A }); return A;
  }
  /** Ponto interpolado a uma distância s (amostras quase uniformes). */
  function noS(A, s) {
    const P = A.pts, L = A.L; s = A.fechado ? ((s % L) + L) % L : cl(s, 0, L);
    const f = s / L * (P.length - 1), i = Math.min(P.length - 2, Math.max(0, Math.floor(f))), u = f - i, a = P[i], b = P[i + 1];
    const tx = a.tx + (b.tx - a.tx) * u, tz = a.tz + (b.tz - a.tz) * u, tl = Math.hypot(tx, tz) || 1;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u, yl: a.yl + (b.yl - a.yl) * u, alt: a.alt + (b.alt - a.alt) * u, tun: u < 0.5 ? a.tun : b.tun, tx: tx / tl, tz: tz / tl, R: Math.min(a.R, b.R), s, i };
  }
  const lado = (p, off) => ({ x: p.x - p.tz * off, z: p.z + p.tx * off });

  // ─────────────────────────── geometrias e materiais (cache por motor) ───────────────────────────
  function rec(eng) {
    if (eng._marginaisVia) return eng._marginaisVia;
    const T = eng.THREE, K = OD.kit(eng, false, 0), G = {}, M = {};
    const jun = (itens) => OD.juntar(T, itens.map(([geo, x, y, z, rx, ry, rz]) => ({ geo, m: new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1)) })));
    /* poste de iluminação: fuste cônico 9 m, braço de 2,2 m para +x, luminária; lente separada (acende) */
    G.posteLuz = jun([[new T.CylinderGeometry(0.07, 0.13, 9, 10), 0, 4.5, 0], [new T.BoxGeometry(2.3, 0.08, 0.08), 1.1, 8.85, 0, 0, 0, Math.atan2(0.45, 2.2)], [new T.BoxGeometry(0.78, 0.13, 0.34), 2.42, 9.12, 0, 0, 0, 0.06], [new T.CylinderGeometry(0.2, 0.2, 0.5, 8), 0, 0.25, 0]]);
    G.lente = jun([[new T.BoxGeometry(0.62, 0.03, 0.26), 2.42, 9.04, 0, 0, 0, 0.06]]);
    G.poca = new T.PlaneGeometry(15, 15); G.poca.rotateX(-Math.PI / 2);
    /* defensa metálica perfil W: fita (dupla face) de 0 a 1 em x; poste de 0,75 m */
    {
      const prof = [[-0.155, 0], [-0.1, 0.04], [-0.04, 0.0], [0.04, 0.0], [0.1, 0.04], [0.155, 0]], pos = [], idx = [];
      prof.forEach(([y, z]) => { pos.push(0, y, z - 0.02, 1, y, z - 0.02); });
      for (let i = 0; i < prof.length - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.translate(0, 0.55, 0); G.defensa = g;
    }
    G.defPoste = jun([[new T.BoxGeometry(0.1, 0.75, 0.15), 0, 0.375, -0.12], [new T.BoxGeometry(0.06, 0.2, 0.18), 0, 0.55, -0.04]]);
    G.balizador = jun([[new T.BoxGeometry(0.1, 1.0, 0.06), 0, 0.5, 0]]);
    G.refletor = jun([[new T.BoxGeometry(0.106, 0.14, 0.066), 0, 0.84, 0]]);
    G.postePlaca = jun([[new T.CylinderGeometry(0.035, 0.035, 2.75, 8), 0, 1.375, -0.04]]);
    G.caixa = jun([[new T.BoxGeometry(0.7, 0.12, 0.7), 0, 0.06, 0]]);
    /* placas: frente (grupo 0, textura) + verso cinza (grupo 1) */
    const placa = (shape) => {
      const f = new T.ShapeGeometry(shape, 24).toNonIndexed(), b = f.clone(); f.computeBoundingBox(); const bb = f.boundingBox, w = bb.max.x - bb.min.x || 1, h = bb.max.y - bb.min.y || 1;
      const uv = f.attributes.uv; for (let i = 0; i < uv.count; i++) { const px = f.attributes.position.getX(i), py = f.attributes.position.getY(i); uv.setXY(i, (px - bb.min.x) / w, (py - bb.min.y) / h); }
      f.translate(0, 0, 0.012); b.rotateY(Math.PI); b.translate(0, 0, -0.012);
      const n = f.attributes.position.count + b.attributes.position.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
      if (!f.attributes.normal) f.computeVertexNormals(); if (!b.attributes.normal) b.computeVertexNormals();
      pos.set(f.attributes.position.array, 0); pos.set(b.attributes.position.array, f.attributes.position.count * 3);
      nor.set(f.attributes.normal.array, 0); nor.set(b.attributes.normal.array, f.attributes.position.count * 3); uvs.set(uv.array, 0);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uvs, 2));
      g.addGroup(0, f.attributes.position.count, 0); g.addGroup(f.attributes.position.count, b.attributes.position.count, 1); f.dispose(); b.dispose(); return g;
    };
    const sq = (w, h, rot) => { const s = new T.Shape(), c = Math.cos(rot || 0), sn = Math.sin(rot || 0), P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [x * c - y * sn, x * sn + y * c]); s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath(); return s; };
    const circ = (r) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, TAU, false); return s; };
    G.placaLosango = placa(sq(0.62, 0.62, Math.PI / 4)); G.placaCirc = placa(circ(0.4)); G.placaRet = placa(sq(0.5, 0.7, 0));
    /* sinal ferroviário: mastro + cabeça; lentes (círculos) com instanceColor */
    G.sinalMastro = jun([[new T.CylinderGeometry(0.06, 0.07, 4.2, 8), 0, 2.1, 0], [new T.BoxGeometry(0.34, 0.8, 0.22), 0, 4.25, 0], [new T.BoxGeometry(0.62, 0.95, 0.03), 0, 4.25, -0.12], [new T.BoxGeometry(0.4, 0.4, 0.5), 0, 0.2, 0]]);
    G.sinalLente = new T.CircleGeometry(0.095, 16); G.sinalLente.translate(0, 0, 0.112);
    G.marco = jun([[new T.BoxGeometry(0.24, 1.0, 0.14), 0, 0.5, 0]]);
    G.marcoFace = new T.PlaneGeometry(0.2, 0.26);
    /* PMV: coluna + braço para −x + caixa do painel; a face (canvas) é malha própria */
    G.pmv = jun([[new T.CylinderGeometry(0.14, 0.18, 6.4, 10), 0, 3.2, 0], [new T.BoxGeometry(3.4, 0.16, 0.16), -1.6, 6.15, 0], [new T.BoxGeometry(3.5, 1.35, 0.32), -2.7, 5.55, 0], [new T.BoxGeometry(0.5, 0.6, 0.5), 0, 0.3, 0]]);
    G.pmvFace = new T.PlaneGeometry(3.25, 1.1);

    /* materiais (compartilhados por todas as vias do motor) */
    const tex = (chave, w, h, des) => OD.canvasTex(T, 'marginaisVia_' + chave, w, h, des);
    M.galv = K.metal(0x9aa1a8, 0.42); M.cinza = K.pintado(0x6b7280); M.preto = K.pintado(0x1f2328); M.branco = K.pintado(0xf1f5f9); M.conc = K.pintado(0xb7b2a8);
    M.defensa = new T.MeshStandardMaterial({ color: 0xb7bec6, metalness: 0.75, roughness: 0.38, side: T.DoubleSide }); M.defensa.userData.odCompartilhado = true;
    M.lenteOn = new T.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe7b8, emissiveIntensity: 2.4, roughness: 0.3 });
    M.lenteOff = new T.MeshStandardMaterial({ color: 0x9ca3af, emissive: 0x000000, roughness: 0.25, metalness: 0.1 });
    M.refletor = new T.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.3 });
    M.lenteSinal = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    M.poca = new T.MeshBasicMaterial({ map: tex('poca', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,226,170,0.9)'); gr.addColorStop(0.35, 'rgba(255,214,150,0.45)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    M.caboEnergia = new T.LineDashedMaterial({ color: 0xf59e0b, dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.8 });
    M.caboRede = new T.LineDashedMaterial({ color: 0x22d3ee, dashSize: 0.8, gapSize: 0.8, transparent: true, opacity: 0.8 });
    Object.keys(M).forEach((k) => { if (M[k] && M[k].userData) M[k].userData.odCompartilhado = true; });
    /* texturas das placas (canvas, cache global do ObjDet) */
    const borda = (g, w, h, cor, lw) => { g.strokeStyle = cor; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, w - lw, h - lw); };
    const losango = (des) => (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 4); g.strokeStyle = '#111'; g.lineWidth = w * 0.05; g.strokeRect(-w * 0.33, -h * 0.33, w * 0.66, h * 0.66); g.restore(); g.save(); g.translate(w / 2, h / 2); des(g, w, h); g.restore(); };
    const seta = (dir) => (g, w) => { g.strokeStyle = '#111'; g.fillStyle = '#111'; g.lineWidth = w * 0.07; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-dir * w * 0.02, w * 0.24); g.lineTo(-dir * w * 0.02, 0); g.quadraticCurveTo(-dir * w * 0.02, -w * 0.12, dir * w * 0.1, -w * 0.12); g.stroke(); g.beginPath(); g.moveTo(dir * w * 0.22, -w * 0.12); g.lineTo(dir * w * 0.08, -w * 0.23); g.lineTo(dir * w * 0.08, -w * 0.01); g.closePath(); g.fill(); };
    const mFrente = (chave, des, w, h) => { const m = new T.MeshStandardMaterial({ map: tex(chave, w || 128, h || 128, des), roughness: 0.45, metalness: 0.05, emissive: 0xffffff, emissiveIntensity: 0.06 }); m.emissiveMap = m.map; m.userData.odCompartilhado = true; return m; };
    M.verso = K.metal(0x8b9097, 0.5);
    M.placa = {
      curvaD: [mFrente('curvaD', losango(seta(1))), M.verso], curvaE: [mFrente('curvaE', losango(seta(-1))), M.verso],
      a39: [mFrente('a39', losango((g, w) => { g.fillStyle = '#111'; g.fillRect(-w * 0.2, -w * 0.02, w * 0.4, w * 0.05); for (let i = -2; i <= 2; i++) g.fillRect(i * w * 0.08 - w * 0.012, -w * 0.12, w * 0.024, w * 0.26); g.fillRect(-w * 0.2, w * 0.1, w * 0.4, w * 0.04); })), M.verso],
      poe: [mFrente('poe', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); borda(g, w, h, '#dc2626', w * 0.07); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = Math.round(h * 0.2); g.font = 'bold ' + fs + 'px sans-serif'; while (g.measureText('ESCUTE').width > w * 0.8 && fs > 8) { fs--; g.font = 'bold ' + fs + 'px sans-serif'; } ['PARE', 'OLHE', 'ESCUTE'].forEach((t, i) => g.fillText(t, w / 2, h * (0.25 + i * 0.25))); }, 128, 180), M.verso],
      apite: [mFrente('apite', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); borda(g, w, h, '#111', w * 0.06); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(h * 0.42) + 'px sans-serif'; g.fillText('A', w / 2, h * 0.42); g.font = 'bold ' + Math.round(h * 0.13) + 'px sans-serif'; g.fillText('APITE', w / 2, h * 0.8); }, 128, 180), M.verso],
    };
    M.vel = (v) => { const k = 'vel' + v; if (!M.placa[k]) M.placa[k] = [mFrente(k, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, TAU); g.fill(); g.strokeStyle = '#dc2626'; g.lineWidth = w * 0.12; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - w * 0.06, 0, TAU); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(h * (v >= 100 ? 0.34 : 0.42)) + 'px sans-serif'; g.fillText(String(v), w / 2, h * 0.47); g.font = 'bold ' + Math.round(h * 0.1) + 'px sans-serif'; g.fillText('km/h', w / 2, h * 0.74); }), M.verso]; return M.placa[k]; };
    M.km = (n) => { const k = 'km' + n; if (!M[k]) { M[k] = new T.MeshStandardMaterial({ map: tex(k, 64, 84, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(h * 0.22) + 'px sans-serif'; g.fillText('KM', w / 2, h * 0.27); g.font = 'bold ' + Math.round(h * (n > 99 ? 0.3 : 0.42)) + 'px sans-serif'; g.fillText(String(n), w / 2, h * 0.66); }), roughness: 0.6, side: T.DoubleSide }); M[k].userData.odCompartilhado = true; } return M[k]; };
    M.listras = new T.MeshStandardMaterial({ map: tex('listras', 128, 16, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f8fafc' : '#dc2626'; g.fillRect(i * w / 8, 0, w / 8, h); } }), roughness: 0.4, metalness: 0.1 });
    M.mastro = new T.MeshStandardMaterial({ map: tex('mastro', 16, 128, (g, w, h) => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#111827' : '#f1f5f9'; g.fillRect(0, i * h / 10, w, h / 10); } }), roughness: 0.45 });
    M.cruz = new T.MeshStandardMaterial({ map: tex('cruz', 128, 24, (g, w, h) => { g.fillStyle = '#dc2626'; g.fillRect(0, 0, w, h); g.fillStyle = '#f8fafc'; g.fillRect(4, 4, w - 8, h - 8); }), roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.05 });
    M.cruz.emissiveMap = M.cruz.map;
    M.deck = K.borracha(0x3a3c40); M.boleto = K.metal(0x9ca3af, 0.35); M.retencao = K.pintado(0xf8fafc);
    [M.listras, M.mastro, M.cruz].forEach((m) => { m.userData.odCompartilhado = true; });
    eng._marginaisVia = { T, K, G, M };
    return eng._marginaisVia;
  }

  /** InstancedMesh a partir de [{x,y,z,ry,rx,rz,sx,sy,sz}]. */
  function instanciar(T, geo, mat, lst, nome) {
    const im = new T.InstancedMesh(geo, mat, Math.max(1, lst.length)), M4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), sc = new T.Vector3();
    lst.forEach((it, i) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ'); q.setFromEuler(e); v.set(it.x, it.y, it.z); sc.set(it.sx || 1, it.sy || 1, it.sz || 1); M4.compose(v, q, sc); im.setMatrixAt(i, M4); });
    im.count = lst.length; im.instanceMatrix.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere();
    im.castShadow = false; im.receiveShadow = false; im.name = 'marginaisVia:' + nome; im.userData.parte = 'marginais_' + nome; im.userData.semPick = true;
    return im;
  }
  /* [378ª] pedido: "Pesquise sobre as melhores técnicas para otimizar e tornar fluido (sem travadinhas) a experiência." Cada tipo de peça da via é UMA
     malha instanciada ao longo de quilômetros: a cada quadro iam para o desenho todos os postes da cidade (≈ 138 mil triângulos), mesmo os que ficam
     depois do plano de corte. Agora as instâncias ao alcance da câmera ficam na frente da lista e a malha desenha só essas (os motores chamam isto de
     corte de instâncias). Refeito quando a câmera anda 8 m ou o plano de corte muda; os 25 m a mais cobrem o caminho até lá. */
  const FOLGA_INST = 25, PASSO_INST = 8;
  function recolherInstancias(eng, r, cp) {
    const cam = eng.camera3, alc = Math.min(900, (cam && cam.far) || 900) + FOLGA_INST, u = r._rec378;
    if (u && u.alc === alc && Math.hypot(u.x - cp.x, u.y - cp.y, u.z - cp.z) < PASSO_INST) return;
    r._rec378 = { alc, x: cp.x, y: cp.y, z: cp.z };
    for (const k in r.ims) {
      const im = r.ims[k], arr = im.instanceMatrix.array; let T0 = im.userData.todas378; if (!T0) { T0 = im.userData.todas378 = arr.slice(0, im.count * 16); im.userData.n378 = -1; }
      const n = T0.length / 16; let q = 0, sig = 0;
      for (let i = 0; i < n; i++) { const o = i * 16, dx = T0[o + 12] - cp.x, dy = T0[o + 13] - cp.y, dz = T0[o + 14] - cp.z; if (dx * dx + dy * dy + dz * dz > alc * alc) continue; sig = (sig * 31 + i + 1) | 0; arr.set(T0.subarray(o, o + 16), q * 16); q++; }
      if (im.userData.n378 === q && im.userData.sig378 === sig) continue;
      im.userData.n378 = q; im.userData.sig378 = sig; im.count = q; im.instanceMatrix.needsUpdate = true; if (q && im.computeBoundingSphere) im.computeBoundingSphere(); else if (im.boundingSphere) { im.boundingSphere.center.set(0, 1e9, 0); im.boundingSphere.radius = 0; }   /* nenhuma por perto: fora do quadro */
    }
  }

  // ─────────────────────────── fontes de energia e de dados ───────────────────────────
  const GPE = () => window.GlobalPowerGridEngine;
  let _fontes = { energia: [], rede: [], sig: '' }, _tFontes = 0;
  function nomeDe(o) { return o.nome || o.rotulo || (o.eletrica && o.eletrica.nomeQuadro) || (o.tipo + ' ' + String(o.id).slice(-4)); }
  function coletarFontes(m) {
    const G = GPE(), ativa = !!(G && G.ativa && G.ativa(m)), en = [], rd = [];
    const energizada = (o) => { if (!ativa) return !(o.subestacao && o.subestacao.ativa === false); if (G.carga) return G.energ && G.energ.has(o.id); return !(o.subestacao && o.subestacao.ativa === false); };
    const servido = (x, z) => { if (!ativa || !G.servido) return true; try { return G.servido(x, z, m); } catch (e) { return true; } };
    (m.objects || []).forEach((o) => {
      const t = o.tipo || '';
      if (t === 'subestacao') { if (energizada(o)) en.push({ o, x: o.x, z: o.y, alc: Math.min(3000, +(o.subestacao && o.subestacao.raio) || 2000), rot: '🏭 Subestação ' + nomeDe(o) }); }
      else if (/^quadro(-distribuicao|-parede)?$/.test(t) && o.eletrica && typeof o.eletrica === 'object' && o.eletrica.ligado !== false)   /* só quadro ELÉTRICO ('quadro' sem eletrica é quadro de parede/lousa) */ { let sem = false; try { sem = ativa && G.semEnergia && G.semEnergia(o); } catch (e) { sem = false; } if (!sem) en.push({ o, x: o.x, z: o.y, alc: 400, rot: '🔌 Quadro ' + nomeDe(o) }); }
      else if (t === 'poste' && o.ligado !== false) { if (servido(o.x, o.y)) en.push({ o, x: o.x, z: o.y, alc: 150, rot: '💡 Poste ' + nomeDe(o) }); }
      else if (window.Usinas && Usinas.ehUsina && Usinas.ehUsina(o)) en.push({ o, x: o.x, z: o.y, alc: 1500, rot: '⚡ Usina ' + nomeDe(o) });
      else if (/^(rack|switch|armario-telecom|central-telefonica|erb|patch-panel)$/.test(t) && o.ligado !== false) rd.push({ o, x: o.x, z: o.y, alc: 1500, rot: ({ rack: '🗄️ Rack ', switch: '🔀 Switch ', 'armario-telecom': '📦 Armário de telecom ', 'central-telefonica': '☎️ Central ', erb: '📡 ERB ', 'patch-panel': '🔌 Patch panel ' }[t] || '') + nomeDe(o) });
    });
    if (ativa && G.postes && G.postes.length) G.postes.forEach((p) => { if (p.lig) en.push({ o: { id: 'gpe:' + p.i, tipo: 'poste-rede' }, x: p.x, z: p.z, alc: 120, rot: '🔌 Poste da rede elétrica', posteRede: true, via: p.via }); });
    const sig = en.map((f) => f.o.id + ':' + Math.round(f.x) + ',' + Math.round(f.z)).join(';') + '|' + rd.map((f) => f.o.id + ':' + Math.round(f.x) + ',' + Math.round(f.z)).join(';');
    _fontes = { energia: en, rede: rd, sig };
    return _fontes;
  }
  /** Fonte mais próxima do traçado (dentro do alcance): { id, rot, dist, de, ate } | null */
  function maisProxima(A, lista) {
    let best = null; if (!A || !lista.length) return null; const P = A.pts, passo = Math.max(1, Math.floor(P.length / 400));
    lista.forEach((f) => {
      if (f.x < A.bb.x0 - f.alc || f.x > A.bb.x1 + f.alc || f.z < A.bb.z0 - f.alc || f.z > A.bb.z1 + f.alc) return;
      let bi = -1, bd = 1e12; for (let i = 0; i < P.length; i += passo) { const d = (P[i].x - f.x) ** 2 + (P[i].z - f.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      for (let i = Math.max(0, bi - passo); i <= Math.min(P.length - 1, bi + passo); i++) { const d = (P[i].x - f.x) ** 2 + (P[i].z - f.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      const d = Math.sqrt(bd); if (d <= f.alc && (!best || d < best.dist)) best = { id: f.o.id, tipo: f.o.tipo, rot: f.rot, dist: d, de: { x: f.x, z: f.z }, ate: P[bi], i: bi };
    });
    return best;
  }

  // ─────────────────────────── passagens de nível (detecção) ───────────────────────────
  let PN = [], _sigPN = '';
  const PN_POR_ESTRADA = new Map(), PN_POR_FERROVIA = new Map();
  function interseca(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, qx = dx - cx, qz = dz - cz, den = rx * qz - rz * qx; if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * qz - (cz - az) * qx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null;
  }
  /** Cruzamentos estrada × ferrovia (concluídas) no plano XZ. Devolve [{ est, fer, C, sE, sF, u, t, sen, nivel }]. */
  function detectRailRoadCrossings(ests, fers) {
    const m = mapa(); if (!ests) { if (!m) return []; ests = porTipo(m, 'estrada').filter((o) => !emObra(o)); fers = porTipo(m, 'ferrovia').filter((o) => !emObra(o)); }
    const out = [];
    ests.forEach((E) => {
      const AE = amostras(E); if (!AE) return;
      fers.forEach((F) => {
        const AF = amostras(F); if (!AF) return;
        if (AE.bb.x1 < AF.bb.x0 || AF.bb.x1 < AE.bb.x0 || AE.bb.z1 < AF.bb.z0 || AF.bb.z1 < AE.bb.z0) return;
        const PE = AE.pts, PF = AF.pts;
        for (let i = 0; i < PE.length - 1; i++) {
          const a = PE[i], b = PE[i + 1], sx0 = Math.min(a.x, b.x), sx1 = Math.max(a.x, b.x), sz0 = Math.min(a.z, b.z), sz1 = Math.max(a.z, b.z);
          if (sx1 < AF.bb.x0 || sx0 > AF.bb.x1 || sz1 < AF.bb.z0 || sz0 > AF.bb.z1) continue;
          for (let j = 0; j < PF.length - 1; j++) {
            const c = PF[j], d = PF[j + 1]; if (Math.max(c.x, d.x) < sx0 || Math.min(c.x, d.x) > sx1 || Math.max(c.z, d.z) < sz0 || Math.min(c.z, d.z) > sz1) continue;
            const h = interseca(a.x, a.z, b.x, b.z, c.x, c.z, d.x, d.z); if (!h) continue;
            const C = { x: a.x + (b.x - a.x) * h.t, z: a.z + (b.z - a.z) * h.t };
            if (out.some((X) => X.est === E && X.fer === F && Math.hypot(X.C.x - C.x, X.C.z - C.z) < 4)) continue;
            const ul = Math.hypot(b.x - a.x, b.z - a.z) || 1, u = { x: (b.x - a.x) / ul, z: (b.z - a.z) / ul }, tl = Math.hypot(d.x - c.x, d.z - c.z) || 1, t = { x: (d.x - c.x) / tl, z: (d.z - c.z) / tl };
            const sen = Math.abs(u.x * t.z - u.z * t.x), yE = a.y + (b.y - a.y) * h.t, yF = c.y + (d.y - c.y) * h.u;
            out.push({ est: E, fer: F, C, sE: a.s + (b.s - a.s) * h.t, sF: c.s + (d.s - c.s) * h.u, u, t, sen, yE, yF, nivel: Math.abs(yE - yF) < 2 && sen >= 0.26 && !(a.tun || c.tun) && (a.alt + (b.alt - a.alt) * h.t) < 0.6 });
          }
        }
      });
    });
    return out;
  }

  // ─────────────────────────── planejamento das peças (estrada) ───────────────────────────
  const RLIM = { rua: 70, avenida: 90, rodovia: 180, rodovia_dupla: 250 };
  function curvasDe(A, Rlim) {
    const P = A.pts, out = []; let ini = -1;
    for (let i = 0; i <= P.length; i++) {
      const dentro = i < P.length && P[i].R < Rlim;
      if (dentro && ini < 0) ini = i;
      if (!dentro && ini >= 0) {
        const a = P[ini], b = P[i - 1], dth = ((Math.atan2(b.tz, b.tx) - Math.atan2(a.tz, a.tx) + Math.PI * 3) % TAU) - Math.PI;
        if (Math.abs(dth) >= 0.35 || (b.s - a.s > 20 && Math.abs(dth) >= 0.2)) out.push({ s0: a.s, s1: b.s, sg: Math.sign(dth) || 1, i0: ini, i1: i - 1 });
        ini = -1;
      }
    }
    return out;
  }
  function planejarEstrada(o, A, c, pns) {
    const ES = window.Estradas, S = ES && ES.secao ? ES.secao(o) : { W: 13, pista: [-3.5, 3.5], calcada: 3, vmax: 40 / 3.6 }, mod = OD.modeloDe(o) || 'rua';
    const W = S.W, calc = !!S.calcada, L = A.L, P = A.pts, I = {}, put = (k, it) => { (I[k] = I[k] || []).push(it); };
    const pnS = pns.map((X) => ({ s: X.sE, r: X.dB + 6 })), pertoPN = (s, extra) => pnS.some((q) => Math.abs(q.s - s) < q.r + (extra || 0));
    const gpe = (GPE() && GPE().postes) ? GPE().postes.filter((p) => String(p.via || '').split(':')[0] === String(o.id)) : [];
    const cont = { postes: 0, placas: 0, defensaM: 0, balizadores: 0, pmv: 0 };
    const elev = (p) => p.alt > 0.5, tunel = (p) => !!p.tun;
    const baseY = (p) => p.y + (calc ? 0.15 : (elev(p) ? 0.03 : 0));
    /* 1) postes de iluminação a cada ~25 m, lados alternados */
    const lum = [];
    if (c.luzes) {
      const esp = cl(+c.espacamento || 25, 10, 80);
      for (let k = 0, s = Math.min(12, L / 2); s < L - 4; s += esp, k++) {
        const p = noS(A, s); if (tunel(p) || pertoPN(s, 6)) continue;
        const sg = k % 2 ? -1 : 1, lat = elev(p) ? W / 2 - 0.6 : (calc ? W / 2 - 0.55 : W / 2 + 0.9), w = lado(p, sg * lat);
        if (gpe.some((q) => Math.hypot(q.x - w.x, q.z - w.z) < 7)) continue;
        const vx = sg * p.tz, vz = -sg * p.tx, ry = thetaEixoX(vx, vz), y = baseY(p);
        put('posteLuz', { x: w.x, y, z: w.z, ry }); put('lente', { x: w.x, y, z: w.z, ry }); put('poca', { x: w.x + vx * 2.4, y: p.y + 0.16, z: w.z + vz * 2.4, ry: 0 });
        lum.push({ x: w.x, z: w.z, s }); cont.postes++;
      }
    }
    /* 2) defensas (guard-rail) — fora das curvas fechadas (rodovias) e aproximações de viadutos/aterros */
    const curvas = curvasDe(A, RLIM[mod] || 90), def = new Set();
    if (c.guardRails) {
      const marca = (s0, s1, sg) => { for (let i = 0; i < P.length; i++) { const s = P[i].s; if (s >= s0 && s <= s1 && !elev(P[i]) && !tunel(P[i]) && !pertoPN(s, 2)) def.add(i + ':' + sg); } };
      if (!calc) curvas.forEach((cv) => marca(cv.s0 - 15, cv.s1 + 15, -cv.sg));
      let ini = -1; for (let i = 0; i <= P.length; i++) { const e = i < P.length && elev(P[i]); if (e && ini < 0) ini = i; if (!e && ini >= 0) { const a = P[ini].s, b = P[i - 1].s; [-1, 1].forEach((sg) => { marca(a - 30, a + 1, sg); marca(b - 1, b + 30, sg); }); ini = -1; } }
      for (let i = 0; i < P.length; i++) [-1, 1].forEach((sg) => {
        if (!def.has(i + ':' + sg)) return; const p = P[i], lat = calc ? W / 2 - 0.12 : W / 2 + 0.35, w = lado(p, sg * lat), y = p.y + (calc ? 0.15 : 0);
        const vx = -sg * p.tz, vz = sg * p.tx;   /* para fora da pista */
        put('defPoste', { x: w.x, y, z: w.z, ry: thetaFrente(-vx, -vz) });
        if (def.has((i + 1) + ':' + sg) && i + 1 < P.length) { const q = P[i + 1], w2 = lado(q, sg * lat), len = Math.hypot(w2.x - w.x, w2.z - w.z); put('defensa', { x: w.x, y, z: w.z, ry: thetaEixoX(w2.x - w.x, w2.z - w.z), sx: len + 0.02, rx: 0, rz: Math.atan2((q.y - p.y), len) }); cont.defensaM += len; }
      });
    }
    /* 3) balizadores nos acostamentos das rodovias */
    if (c.delineadores && !calc) {
      for (let s = 8; s < L - 4; s += 16) {
        const p = noS(A, s); if (elev(p) || tunel(p) || pertoPN(s)) continue;
        [-1, 1].forEach((sg) => { if (def.has(p.i + ':' + sg) || def.has((p.i + 1) + ':' + sg)) return; const w = lado(p, sg * (W / 2 + 0.25)), ry = thetaFrente(p.tx, p.tz); put('balizador', { x: w.x, y: p.y, z: w.z, ry }); put('refletor', { x: w.x, y: p.y, z: w.z, ry }); cont.balizadores++; });
      }
    }
    /* 4) placas (lado direito de quem chega, de frente para ele) */
    const placas = [];
    const placa = (tipoPl, s, dir) => {
      if (L < 30) return; let ss = cl(s, 6, L - 6);
      for (let k = 0; k < 4 && placas.some((q) => q.dir === dir && Math.abs(q.s - ss) < 9); k++) ss = cl(ss - dir * 10, 6, L - 6);
      const p = noS(A, ss); if (tunel(p)) return; const lat = elev(p) ? W / 2 - 0.75 : (calc ? W / 2 - 0.35 : W / 2 + 0.6), w = lado(p, dir * lat), y = baseY(p), ry = thetaFrente(-dir * p.tx, -dir * p.tz);
      put('postePlaca', { x: w.x, y, z: w.z, ry }); put('placa:' + tipoPl, { x: w.x, y: y + 2.25, z: w.z, ry }); placas.push({ s: ss, dir, tipo: tipoPl }); cont.placas++;
    };
    if (c.placas) {
      const v = cl(Math.round((S.vmax || 11.1) * 3.6 / 10) * 10, 20, 120);
      pns.forEach((X) => { placa('a39', X.sE - 100, 1); placa('a39', X.sE + 100, -1); });
      curvas.forEach((cv) => { placa(cv.sg > 0 ? 'curvaD' : 'curvaE', cv.s0 - 50, 1); placa(cv.sg > 0 ? 'curvaE' : 'curvaD', cv.s1 + 50, -1); });
      placa('vel' + v, 25, 1); placa('vel' + v, L - 25, -1);
      curvas.forEach((cv) => { if (cv.s1 + 35 < L - 40) placa('vel' + v, cv.s1 + 35, 1); if (cv.s0 - 35 > 40) placa('vel' + v, cv.s0 - 35, -1); });
    }
    /* 5) PMV (um por sentido) */
    const pmv = [];
    if (c.painel && /rodovia|avenida/.test(mod) && L >= 200) {
      [[45, 1], [L - 45, -1]].forEach(([s, dir]) => { const p = noS(A, s); if (elev(p) || tunel(p)) return; const lat = calc ? W / 2 - 0.45 : W / 2 + 1.3, w = lado(p, dir * lat), ry = thetaFrente(-dir * p.tx, -dir * p.tz); pmv.push({ x: w.x, y: baseY(p), z: w.z, ry, s, dir }); cont.pmv++; });
    }
    return { I, cont, lum, pmv, placas, curvas };
  }
  // ─────────────────────────── planejamento (ferrovia) ───────────────────────────
  function planejarFerrovia(o, A, c, pns) {
    const L = A.L, I = {}, put = (k, it) => { (I[k] = I[k] || []).push(it); }, cont = { sinais: 0, km: 0, placas: 0 }, sinais = [], km = [];
    const pertoPN = (s) => pns.some((X) => Math.abs(X.sF - s) < 30);
    if (c.sinais) {
      const add = (s, dir) => { if (s < 10 || s > L - 10 || pertoPN(s)) return; const p = noS(A, s), w = lado(p, dir * 2.6), ry = thetaFrente(-dir * p.tx, -dir * p.tz); put('sinalMastro', { x: w.x, y: p.y, z: w.z, ry }); sinais.push({ x: w.x, y: p.y, z: w.z, ry, s, dir }); cont.sinais++; };
      for (let s = 120; s < L - 10; s += 400) { add(s, 1); add(s + 200, -1); }
    }
    if (c.km) for (let k = 0; k * 1000 <= L - 1; k++) { const p = noS(A, k * 1000), w = lado(p, -2.7), ry = thetaFrente(p.tz * -1, p.tx); put('marco', { x: w.x, y: p.y, z: w.z, ry }); km.push({ x: w.x, y: p.y, z: w.z, ry, n: k }); cont.km++; }
    if (c.placas) pns.forEach((X) => [[X.sF - 250, 1], [X.sF + 250, -1]].forEach(([s, dir]) => { if (A.fechado) s = ((s % L) + L) % L; else { s = cl(s, 8, L - 8); if (Math.abs(s - X.sF) < 50) return; }   /* via curta: o mais longe possível (≥ 50 m) */ const p = noS(A, s), w = lado(p, dir * 2.4), ry = thetaFrente(-dir * p.tx, -dir * p.tz); put('postePlaca', { x: w.x, y: p.y, z: w.z, ry }); put('placa:apite', { x: w.x, y: p.y + 2.25, z: w.z, ry }); cont.placas++; }));
    return { I, cont, sinais, km, lum: [], pmv: [] };
  }

  // ─────────────────────────── montagem 3D de uma via ───────────────────────────
  const RT = new Map();   /* id da via → runtime */
  let _raiz = null, _eng = null;
  const GEO_DE = { posteLuz: 'posteLuz', lente: 'lente', poca: 'poca', defensa: 'defensa', defPoste: 'defPoste', balizador: 'balizador', refletor: 'refletor', postePlaca: 'postePlaca', sinalMastro: 'sinalMastro', marco: 'marco' };
  function matDe(Rc, k) {
    const M = Rc.M; if (k === 'posteLuz' || k === 'postePlaca' || k === 'defPoste') return M.galv; if (k === 'lente') return M.lenteOff; if (k === 'poca') return M.poca; if (k === 'defensa') return M.defensa;
    if (k === 'balizador') return M.branco; if (k === 'refletor') return M.refletor; if (k === 'sinalMastro') return M.preto; if (k === 'marco') return M.branco; return M.cinza;
  }
  function geoPlaca(Rc, tipo) { return /^vel/.test(tipo) ? Rc.G.placaCirc : (tipo === 'poe' || tipo === 'apite') ? Rc.G.placaRet : Rc.G.placaLosango; }
  function matPlaca(Rc, tipo) { if (/^vel/.test(tipo)) return Rc.M.vel(+tipo.slice(3)); return Rc.M.placa[tipo] || Rc.M.placa.a39; }
  function descartarVia(r) { if (!r) return; if (r.g && r.g.parent) r.g.parent.remove(r.g); if (r.g) r.g.traverse((x) => { if (x.isInstancedMesh && x.dispose) x.dispose(); if (x.userData && x.userData.marginaisViaProprio) { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.map && x.material.userData.marginaisViaProprio) x.material.map.dispose(); if (x.material && x.material.userData && x.material.userData.marginaisViaProprio) x.material.dispose(); } }); }
  function montarVia(eng, o, A, c, pns) {
    const Rc = rec(eng), T = Rc.T, g = new T.Group(); g.name = 'marginaisAtivas:' + o.id; g.userData.parte = 'marginais_via';
    const plano = o.tipo === 'estrada' ? planejarEstrada(o, A, c, pns) : planejarFerrovia(o, A, c, pns), r = { o, g, A, plano, ims: {}, pmv: [], sig: '' };
    Object.keys(plano.I).forEach((k) => {
      const lst = plano.I[k]; if (!lst.length) return;
      let im;
      if (k.startsWith('placa:')) { const tp = k.slice(6); im = instanciar(T, geoPlaca(Rc, tp), matPlaca(Rc, tp), lst, k); }
      else im = instanciar(T, Rc.G[GEO_DE[k]], matDe(Rc, k), lst, k);
      if (k === 'poca') { im.visible = false; im.renderOrder = 2; }
      g.add(im); r.ims[k] = im;
    });
    /* lentes dos sinais ferroviários: 2 por sinal (vermelha em cima, verde embaixo) com instanceColor */
    if (plano.sinais && plano.sinais.length) {
      const lst = []; plano.sinais.forEach((s) => { const c0 = Math.cos(s.ry), s0 = Math.sin(s.ry); void c0; void s0; lst.push({ x: s.x, y: s.y + 4.45, z: s.z, ry: s.ry }, { x: s.x, y: s.y + 4.05, z: s.z, ry: s.ry }); });
      const im = instanciar(T, Rc.G.sinalLente, Rc.M.lenteSinal, lst, 'sinalLente'); const cor = new T.Color(0x222222); for (let i = 0; i < lst.length; i++) im.setColorAt(i, cor); if (im.instanceColor) im.instanceColor.needsUpdate = true; g.add(im); r.lentesSinal = im;
    }
    /* marcos quilométricos: poste instanciado + face com o número (poucas malhas) */
    (plano.km || []).forEach((k) => { [0.071, -0.071].forEach((dz, j) => { const f = new T.Mesh(Rc.G.marcoFace, Rc.M.km(k.n)); f.position.set(k.x, k.y + 0.8, k.z); f.rotation.y = k.ry + (j ? Math.PI : 0); f.translateZ(Math.abs(dz)); f.userData.semPick = true; g.add(f); }); });
    /* PMV: estrutura + face de canvas própria (texto muda pelo estado) */
    (plano.pmv || []).forEach((p) => {
      const est = new T.Mesh(Rc.G.pmv, Rc.M.cinza); est.position.set(p.x, p.y, p.z); est.rotation.y = p.ry; g.add(est);
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 88; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
      const mt = new T.MeshBasicMaterial({ map: tx, toneMapped: false }); mt.userData.marginaisViaProprio = true;
      const face = new T.Mesh(Rc.G.pmvFace, mt); face.position.set(p.x, p.y, p.z); face.rotation.y = p.ry; face.translateX(-2.7); face.translateY(5.55); face.translateZ(0.165); face.userData.marginaisViaProprio = true; g.add(face);
      r.pmv.push(Object.assign({ cv, tx, face, txt: null }, p));
    });
    return r;
  }
  /** Cabos subterrâneos (linhas tracejadas) e caixa de passagem. */
  function montarCabos(eng, r) {
    const Rc = rec(eng), T = Rc.T; if (r.cabos) { r.cabos.forEach((x) => { if (x.parent) x.parent.remove(x); if (x.geometry && x.userData.marginaisViaProprio) x.geometry.dispose(); if (x.isInstancedMesh) x.dispose(); }); }
    r.cabos = [];
    const linha = (lig, mat, dy) => {
      if (!lig) return; const a = lig.de, b = lig.ate, y = (b.y || 0) + 0.05 + dy, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const g = new T.BufferGeometry().setFromPoints([new T.Vector3(a.x, y, a.z), new T.Vector3(a.x + (mx - a.x) * 0.999, y, a.z + (mz - a.z) * 0.999), new T.Vector3(b.x, y, b.z)]);
      const ln = new T.Line(g, mat); ln.computeLineDistances(); ln.userData.marginaisViaProprio = true; ln.userData.semPick = true; ln.name = 'marginaisVia:cabo'; r.g.add(ln); r.cabos.push(ln);
    };
    linha(r.energia, Rc.M.caboEnergia, 0); linha(r.rede, Rc.M.caboRede, 0.02);
    const cx = []; [r.energia, r.rede].forEach((l) => { if (l) cx.push({ x: l.ate.x, y: (l.ate.y || 0) + 0.02, z: l.ate.z, ry: 0 }); });
    if (cx.length) { const im = instanciar(T, Rc.G.caixa, Rc.M.conc, cx, 'caixa'); r.g.add(im); r.cabos.push(im); }
  }

  // ─────────────────────────── passagem de nível (montagem 3D) ───────────────────────────
  function alturaLocal(X, a, b) {
    if (Math.abs(b) > X.W / 2 + 0.3) return 0;
    const dr = Math.abs(a * -X.tl.b + b * X.tl.a); if (dr <= MEIO_DECK) return X.hd; const e = (dr - MEIO_DECK) / X.sen; return e < RAMPA ? X.hd * (1 - e / RAMPA) : 0;
  }
  function localPN(X, x, z) { const dx = x - X.C.x, dz = z - X.C.z; return { a: dx * X.u.x + dz * X.u.z, b: dx * X.n.x + dz * X.n.z }; }
  function prepararPN(X) {
    const ES = window.Estradas, S = ES && ES.secao ? ES.secao(X.est) : { W: 13, pista: [-3.5, 3.5], calcada: 3 };
    X.S = S; X.W = S.W; X.calc = !!S.calcada; X.n = { x: -X.u.z, z: X.u.x };
    X.tl = { a: X.t.x * X.u.x + X.t.z * X.u.z, b: X.t.x * X.n.x + X.t.z * X.n.z };
    const cot = Math.sqrt(Math.max(0, 1 - X.sen * X.sen)) / X.sen; X.Lr = (MEIO_DECK + RAMPA) / X.sen + (X.W / 2) * cot + 1; X.dB = X.Lr + 1.2; X.dParada = X.dB + 1.6;
    X.y0 = X.yE; X.hd = Math.max(0.05, (X.yF + H_DECK) - X.yE); X.folga = (X.W / 2) / X.sen + 4;
    X.id = X.est.id + 'x' + X.fer.id + '@' + Math.round(X.C.x) + ',' + Math.round(X.C.z);
    const ant = PN.find((Y) => Y.id === X.id); X.ativo = ant ? ant.ativo : false; X.cancela = ant ? ant.cancela : 1; X.tAtivo = ant ? ant.tAtivo : 0;
    return X;
  }
  function montarPN(eng, X) {
    const Rc = rec(eng), T = Rc.T, K = Rc.K, M = Rc.M, P = new OD.Pecas(T, K), W = X.W;
    const g = new T.Group(); g.position.set(X.C.x, X.y0, X.C.z); g.rotation.y = -Math.atan2(X.u.z, X.u.x); g.name = 'marginaisAtivas:pn:' + X.id; g.userData.parte = 'passagem_nivel_marginal';
    /* tabuleiro: malha de alturas (só onde fica acima do pavimento) + saias */
    const pos = [], nA = Math.ceil(2 * X.Lr / 0.5), nB = 8, va = (i) => -X.Lr + 2 * X.Lr * i / nA, vb = (j) => -W / 2 + W * j / nB, hh = (a, b) => alturaLocal(X, a, b);
    const quad = (p1, p2, p3, p4) => pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4), y = (h) => h + 0.035;
    for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) {
      const a0 = va(i), a1 = va(i + 1), b0 = vb(j), b1 = vb(j + 1), h00 = hh(a0, b0), h10 = hh(a1, b0), h11 = hh(a1, b1), h01 = hh(a0, b1); if (Math.max(h00, h10, h11, h01) < 0.01) continue;
      quad([a0, y(h00), b0], [a0, y(h01), b1], [a1, y(h11), b1], [a1, y(h10), b0]);
      if (j === 0) quad([a0, 0, b0], [a0, y(h00), b0], [a1, y(h10), b0], [a1, 0, b0]);
      if (j === nB - 1) quad([a1, 0, b1], [a1, y(h11), b1], [a0, y(h01), b1], [a0, 0, b1]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const piso = new T.Mesh(geo, M.deck); piso.receiveShadow = true; piso.userData.marginaisViaProprio = true; g.add(piso);
    const ryT = Math.atan2(X.tl.a, X.tl.b);
    [-1, 1].forEach((s) => { P.caixa(0.075, 0.016, W / X.sen + 0.6, -X.tl.b * s * 0.8, X.hd + 0.04, X.tl.a * s * 0.8, M.boleto, { ry: ryT }); P.caixa(0.06, 0.008, W / X.sen + 0.6, -X.tl.b * s * 0.72, X.hd + 0.036, X.tl.a * s * 0.72, K.plastico(0x0b0b0b), { ry: ryT }); });
    /* lanternas próprias desta passagem (piscam alternadas) */
    X.lamps = [0, 1].map(() => { const m = new T.MeshStandardMaterial({ color: 0x3b0a0a, emissive: 0xff1a1a, emissiveIntensity: 0, roughness: 0.3 }); m.userData.marginaisViaProprio = true; return m; });
    X.hastes = [];
    const ladoPoste = W / 2 - 0.5, yCal = X.calc ? 0.15 : 0;
    [[-1, 1], [1, -1]].forEach(([sa, sb]) => {   /* sa: lado de onde vem (−: sentido +s); sb: lado da pista (direita de quem chega) */
      const a = sa * X.dB, b = sb * ladoPoste, dir = -sa;   /* quem chega anda no sentido "dir" ao longo de u */
      /* linha de retenção (meia pista do sentido) */
      P.caixa(0.35, 0.012, W / 2 - 0.3, a + sa * 1.6, 0.04, sb * (W / 4), M.retencao);
      /* frente da placa voltada para quem chega: local +z → −dir·u (no grupo da PN o u é +x) */
      const ry = thetaFrente(-dir, 0);
      const q = P.sub(a, yCal, b, { ry }, (Q) => {
        Q.cil(0.075, 0.085, 3.7, 0, 1.85, 0, M.mastro, { seg: 12 });
        Q.caixa(0.46, 1.0, 0.4, 0.0, 0.5, -0.32, K.pintado(0x4b5563));   /* armário do mecanismo/baterias */
        Q.caixa(1.0, 0.08, 0.06, 0, 2.55, 0.0, M.preto);
        [-0.34, 0.34].forEach((x, k) => { Q.cil(0.17, 0.17, 0.05, x, 2.55, 0.06, M.preto, { rx: Math.PI / 2, seg: 18 }); Q.cil(0.12, 0.12, 0.03, x, 2.55, 0.095, X.lamps[k], { rx: Math.PI / 2, seg: 18 }); Q.caixa(0.34, 0.03, 0.2, x, 2.72, 0.14, M.preto); });
        [Math.PI / 4, -Math.PI / 4].forEach((rz) => Q.caixa(1.4, 0.24, 0.03, 0, 3.35, 0.06, M.cruz, { rz }));
        Q.add(Rc.G.placaRet, M.placa.poe, 0, 1.85, 0.07, { solta: true });
      });
      void q;
      /* braço: pivô a 1,05 m, estende-se para −x local (para o eixo da pista) e gira em torno do z local */
      const comp = ladoPoste - 0.15, H = new OD.Pecas(T, K);
      const pivo = H.sub(0, 0, 0, {}, (Q) => { Q.caixa(comp, 0.1, 0.1, -comp / 2 - 0.25, 0, 0, M.listras); Q.cil(0.05, 0.05, 0.12, -comp - 0.2, 0.0, 0.06, X.lamps[0], { rx: Math.PI / 2, seg: 8 }); Q.caixa(0.3, 0.3, 0.25, -0.05, 0, 0, K.pintado(0x374151)); });
      const hg = new T.Group(); H.finalizar(hg); hg.position.set(a, yCal + 1.05, b); hg.rotation.y = ry; hg.translateZ(0.2); g.add(hg);
      pivo.rotation.z = -Math.PI / 2 * 0.97; X.hastes.push(pivo);
      /* lado "sb" positivo: o +x local aponta para +n (para fora) — o braço vai para −x = para o eixo: ok nos dois lados (ry inverte junto) */
    });
    P.finalizar(g);
    g.traverse((x) => { if (x.isMesh) { x.userData.semPick = true; x.castShadow = false; } });
    X.g = g; return g;
  }
  function descartarPN(X) { if (!X || !X.g) return; if (X.g.parent) X.g.parent.remove(X.g); X.g.traverse((x) => { if (x.isMesh && x.geometry && !x.geometry.userData.marginaisViaComp && x.geometry !== (_eng && _eng._marginaisVia && _eng._marginaisVia.G.placaRet)) x.geometry.dispose(); }); (X.lamps || []).forEach((m) => m.dispose()); X.g = null; }

  // ─────────────────────────── trens ───────────────────────────
  let _cenaTrens = [], _tCena = 0;
  function trensCena(X, eng) {
    if (!eng) return false;
    if (performance.now() - _tCena > 2000) { _tCena = performance.now(); _cenaTrens = []; (eng._group || eng.scene).traverse((x) => { if (x.userData && x.userData.parte === 'carro_trem') _cenaTrens.push(x); }); }
    const v = new eng.THREE.Vector3(); return _cenaTrens.some((x) => { x.getWorldPosition(v); return Math.hypot(v.x - X.C.x, v.z - X.C.z) < APROX; });
  }
  function trensPerto(X, eng) {
    const F = window.ODFerrovia; if (!F || !F.vias) return trensCena(X, eng);
    const R = F.vias.get(X.fer.id); if (!R || !R.trens || !R.C) return false;
    const L = R.C.L, fech = !!R.C.fechada, Lt = R.Ltrem || 60;
    for (const tr of R.trens) {
      let d = (X.sF - tr.s) * (tr.dir || 1); if (fech) d = ((d % L) + L) % L;
      let atras = (tr.s - X.sF) * (tr.dir || 1); if (fech) atras = ((atras % L) + L) % L;
      if (atras >= -X.folga && atras <= Lt + X.folga) return true;   /* ocupando */
      const alc = Math.min(400, Math.max(APROX, (tr.v || 0) * 12));
      if (d >= 0 && d <= alc && ((tr.v || 0) > 0.3 || d < 40)) return true;   /* aproximando (parado longe não fecha) */
    }
    return false;
  }

  // ─────────────────────────── som (sineta eletrônica) ───────────────────────────
  function sino(vol, pan) {
    try {
      const U = window.UnifiedAudioManager; if (U && U.prefs && U.prefs.ativo === false) return false;
      let ctx = U && U.ctx; if (!ctx && U && U.pronto) { try { U.pronto(); } catch (e) { /* ignora */ } ctx = U.ctx; }
      if (!ctx && window.AudioFX) ctx = AudioFX._ctx; if (!ctx || ctx.state !== 'running') return false;
      const dest = (U && U.destino && U.destino('transporte')) || ctx.destination, t = ctx.currentTime;
      const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pn) { pn.pan.value = cl(pan || 0, -1, 1); pn.connect(dest); }
      [[1240, 1, 0.5], [3420, 0.35, 0.25], [6700, 0.12, 0.12]].forEach(([f, a, dur]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a * vol), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(pn || dest); o.start(t); o.stop(t + dur + 0.05); });
      sino.n = (sino.n || 0) + 1; return true;
    } catch (e) { return false; }
  }

  // ─────────────────────────── painel do objeto (gancho em ObjDet.REG) ───────────────────────────
  function linhaLig(l, tipo) {
    if (!l) return tipo === 'energia' ? '<span style="color:#f87171">⚠️ sem energia</span> — nenhuma subestação, poste energizado ou quadro ligado no alcance' : '<span style="color:#fbbf24">⚠️ sem rede de dados</span> — nenhum rack/switch/armário de telecom no alcance';
    return (tipo === 'energia' ? '⚡ ' : '🌐 ') + esc(l.rot || l.id) + ' — cabo subterrâneo de ' + Math.round(l.dist) + ' m';
  }
  function painelHtml(obj) {
    if (!ligado()) return '';
    const c = cfgDe(obj), e = (obj.marginais && obj.marginais.estado) || {}, r = RT.get(obj.id), ferro = obj.tipo === 'ferrovia', obra = emObra(obj);
    const ct = (r && r.plano && r.plano.cont) || e.cont || {}, lig = r || e;
    const chk = (k, t) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-marginais-via="' + k + '"' + (c[k] !== false ? ' checked' : '') + ' style="width:auto"> <span>' + t + '</span></label>';
    const pns = (r && r.pns) || e.cruzamentos || [];
    const cont = ferro ? ((ct.sinais || 0) + ' sinal(is) de bloco · ' + (ct.km || 0) + ' marco(s) quilométrico(s) · ' + (ct.placas || 0) + ' placa(s) APITE')
      : ((ct.postes || 0) + ' poste(s) de luz · ' + (ct.placas || 0) + ' placa(s) · ' + Math.round(ct.defensaM || 0) + ' m de defensa · ' + (ct.balizadores || 0) + ' balizador(es) · ' + (ct.pmv || 0) + ' painel(is) de mensagens');
    const st = obra ? '🏗️ Em obra — a instalação acontece sozinha quando a obra terminar.' : (c.ativo === false ? '⏸️ Marginais removidas desta via.' : (obj.marginais ? '✅ Instaladas: ' + cont : '⏳ Serão instaladas ao abrir o 3D.'));
    return '<div class="map-panel-section marginaisVia"><div class="map-panel-section-title">🚦 Marginais (sinalização, postes, guard-rails, ligações)</div>'
      + '<div style="font-size:11px;opacity:.85;margin-bottom:4px">' + st + '</div>'
      + (c.ativo !== false && obj.marginais ? '<div style="font-size:11px;opacity:.85;margin-bottom:4px">' + linhaLig(lig.energia, 'energia') + '<br>' + linhaLig(lig.rede, 'rede') + (pns.length ? '<br>🚸 ' + pns.length + ' passagem(ns) de nível com cancelas, lanternas e sineta' : '') + '</div>' : '')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" id="marginaisVia-instalar" title="Instala (ou reinstala) a sinalização, os postes, as defensas e as ligações ao longo da via">🚦 Instalar marginais</button><button type="button" class="btn btn-sm" id="marginaisVia-remover">🗑️ Remover</button></div>'
      + '<details style="margin-top:4px"><summary style="cursor:pointer;font-size:12px">O que instalar</summary>'
      + (ferro ? chk('sinais', 'Sinais de bloco (400 m)') + chk('km', 'Marcos quilométricos') + chk('placas', 'Placas "APITE" antes das passagens de nível')
        : chk('luzes', 'Postes de iluminação LED') + chk('placas', 'Placas (velocidade, curvas, passagem de nível)') + chk('guardRails', 'Defensas metálicas (guard-rail)') + chk('delineadores', 'Balizadores refletivos (rodovias)') + chk('painel', 'Painel de mensagens variáveis (rodovias/avenidas)')
          + '<label class="map-panel-field"><span>Espaçamento dos postes (m)</span><input type="number" min="10" max="80" step="1" data-marginais-via-n="espacamento" value="' + (+c.espacamento || 25) + '"></label>')
      + '</details></div>';
  }
  function ligarPainel(panel, obj, salvar) {
    const q = (s) => panel.querySelector(s), grava = (patch) => { const novo = Object.assign({}, obj.marginais || {}, patch); delete novo.estado; if (typeof salvar === 'function') salvar({ marginais: novo }); else { obj.marginais = novo; if (window.InfraTipos) InfraTipos.salvar(null); } _tScan = 0; _forcar.add(obj.id); };
    const bi = q('#marginaisVia-instalar'); if (bi) bi.addEventListener('click', () => { grava({ ativo: true, auto: false, em: Date.now() }); toast('🚦 Marginais instaladas ao longo da via'); });
    const br = q('#marginaisVia-remover'); if (br) br.addEventListener('click', () => { grava({ ativo: false }); toast('🗑️ Marginais removidas'); });
    panel.querySelectorAll('[data-marginais-via]').forEach((el) => el.addEventListener('change', () => grava({ [el.dataset.marginaisVia]: el.checked })));
    panel.querySelectorAll('[data-marginais-via-n]').forEach((el) => el.addEventListener('change', () => { const v = parseFloat(el.value); if (Number.isFinite(v)) grava({ [el.dataset.marginaisViaN]: cl(v, 10, 80) }); }));
  }
  const toast = (t) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  function ganchosPainel() {
    ['estrada', 'ferrovia'].forEach((tipo) => {
      const d = OD.REG[tipo]; if (!d || (d.painelExtra && d.painelExtra._marginaisVia)) return;
      const p0 = d.painelExtra, w0 = d.wireExtra;
      const p1 = function (obj) { let h = ''; try { h = p0 ? (p0.apply(this, arguments) || '') : ''; } catch (e) { console.warn('[Marginais] painel original', e); } try { h += painelHtml(obj); } catch (e) { console.warn('[Marginais] painel', e); } return h; };
      const w1 = function (panel, obj, ctx, salvar) { if (w0) try { w0.apply(this, arguments); } catch (e) { console.warn('[Marginais] wire original', e); } try { ligarPainel(panel, obj, salvar); } catch (e) { console.warn('[Marginais] wire', e); } };
      p1._marginaisVia = true; w1._marginaisVia = true; d.painelExtra = p1; d.wireExtra = w1;
    });
  }
  ganchosPainel();

  // ─────────────────────────── varredura (a cada 2 s) ───────────────────────────
  let _tScan = 0, _tLuz = 0, _tSino = 0, _tPN = 0, _tParede = 0, _dtParede = 0;
  const _forcar = new Set();
  function limparTudo() { RT.forEach(descartarVia); RT.clear(); PN.forEach(descartarPN); PN = []; PN_POR_ESTRADA.clear(); PN_POR_FERROVIA.clear(); _sigPN = ''; if (_raiz && _raiz.parent) _raiz.parent.remove(_raiz); _raiz = null; }
  function salvarEstado(o, r) {
    const est = { cont: r.plano.cont, energia: r.energia ? { id: r.energia.id, tipo: r.energia.tipo, rot: r.energia.rot, dist: Math.round(r.energia.dist), de: { x: +r.energia.de.x.toFixed(1), z: +r.energia.de.z.toFixed(1) }, ate: { x: +r.energia.ate.x.toFixed(1), z: +r.energia.ate.z.toFixed(1), y: +(r.energia.ate.y || 0).toFixed(2) } } : null,
      rede: r.rede ? { id: r.rede.id, tipo: r.rede.tipo, rot: r.rede.rot, dist: Math.round(r.rede.dist), de: { x: +r.rede.de.x.toFixed(1), z: +r.rede.de.z.toFixed(1) }, ate: { x: +r.rede.ate.x.toFixed(1), z: +r.rede.ate.z.toFixed(1), y: +(r.rede.ate.y || 0).toFixed(2) } } : null,
      cruzamentos: (r.pns || []).map((X) => ({ estrada: X.est.id, ferrovia: X.fer.id, x: +X.C.x.toFixed(2), z: +X.C.z.toFixed(2), sEstrada: +X.sE.toFixed(1), sFerrovia: +X.sF.toFixed(1), angulo: Math.round(Math.asin(cl(X.sen, 0, 1)) * 180 / Math.PI) })) };
    const js = JSON.stringify(est); if (o.marginais && JSON.stringify(o.marginais.estado || null) === js) return;
    if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { x.marginais = Object.assign({}, x.marginais || {}, { estado: JSON.parse(js) }); }); else o.marginais = Object.assign({}, o.marginais || {}, { estado: est });
    if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(null, { simulacao: true });
  }
  function varrer(eng) {
    const m = mapa(); if (!m) return;
    ganchosPainel();
    if (!_raiz || _raiz.parent !== eng.scene) { if (_raiz && _raiz.parent) _raiz.parent.remove(_raiz); _raiz = new eng.THREE.Group(); _raiz.name = 'marginaisAtivas'; _raiz.userData.parte = 'marginaisAtivas'; eng.scene.add(_raiz); RT.forEach((r) => { if (r.g) _raiz.add(r.g); }); PN.forEach((X) => { if (X.g) _raiz.add(X.g); }); }
    const todas = porTipo(m, 'estrada').concat(porTipo(m, 'ferrovia'));
    const concl = todas.filter((o) => !emObra(o));
    /* instalação automática: via concluída que nunca teve marginais */
    concl.forEach((o) => { if (o.marginais === undefined || o.marginais === null) { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { if (!x.marginais) x.marginais = { ativo: true, auto: true, em: Date.now() }; }); else o.marginais = { ativo: true, auto: true, em: Date.now() }; if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(null, { simulacao: true }); } });
    const ativas = concl.filter((o) => cfgDe(o).ativo !== false);
    /* passagens de nível */
    const ests = ativas.filter((o) => o.tipo === 'estrada'), fers = concl.filter((o) => o.tipo === 'ferrovia');
    const sigPN = ests.map((o) => { const A = amostras(o); return o.id + ':' + (A ? A.sig : ''); }).join(';') + '#' + fers.map((o) => { const A = amostras(o); return o.id + ':' + (A ? A.sig : ''); }).join(';');
    if (sigPN !== _sigPN || PN.some((X) => !X.g || X.g.parent !== _raiz)) {
      _sigPN = sigPN; const novos = detectRailRoadCrossings(ests, fers).filter((X) => X.nivel).map(prepararPN);
      PN.forEach(descartarPN); PN = novos; PN_POR_ESTRADA.clear(); PN_POR_FERROVIA.clear();
      PN.forEach((X) => { try { _raiz.add(montarPN(eng, X)); } catch (e) { console.warn('[Marginais] passagem de nível', e); } (PN_POR_ESTRADA.get(X.est.id) || PN_POR_ESTRADA.set(X.est.id, []).get(X.est.id)).push(X); (PN_POR_FERROVIA.get(X.fer.id) || PN_POR_FERROVIA.set(X.fer.id, []).get(X.fer.id)).push(X); });
    }
    /* fontes (energia e rede) */
    const F = coletarFontes(m);
    /* vias */
    const vivos = new Set();
    ativas.forEach((o) => {
      const A = amostras(o); if (!A || A.L < 5) return; vivos.add(o.id);
      const c = cfgDe(o), pns = (o.tipo === 'estrada' ? PN_POR_ESTRADA.get(o.id) : PN_POR_FERROVIA.get(o.id)) || [];
      const nGpe = GPE() && GPE().postes ? GPE().postes.filter((p) => String(p.via || '').split(':')[0] === String(o.id)).length : 0;
      const sc = Object.assign({}, c); delete sc.estado; delete sc.em; delete sc.auto;
      const sig = A.sig + '|' + JSON.stringify(sc) + '|' + pns.map((X) => X.id).join(',') + '|' + nGpe;
      let r = RT.get(o.id);
      if (!r || r.sig !== sig || r.o !== o || _forcar.has(o.id)) {
        const old = r; descartarVia(old);
        try { r = montarVia(eng, o, A, c, pns); } catch (e) { console.warn('[Marginais] via', o.id, e); RT.delete(o.id); return; }
        r.sig = sig; r.pns = pns; RT.set(o.id, r); _raiz.add(r.g); _forcar.delete(o.id); r.sigLig = null;
      }
      /* ligação de energia/rede (refaz os cabos só quando muda) */
      const en = maisProxima(A, F.energia), rd = maisProxima(A, F.rede), sl = (en ? en.id + ':' + Math.round(en.dist) : '-') + '|' + (rd ? rd.id + ':' + Math.round(rd.dist) : '-');
      if (sl !== r.sigLig) { r.sigLig = sl; r.energia = en; r.rede = rd; montarCabos(eng, r); r._luz = null; }
      salvarEstado(o, r);
    });
    RT.forEach((r, id) => { if (!vivos.has(id)) { descartarVia(r); RT.delete(id); } });
  }

  // ─────────────────────────── estados por quadro ───────────────────────────
  function noite() { const TM = window.TimeManager; if (TM && TM.estado && TM.estado.noite != null) return !!TM.estado.noite; const h = TM && typeof TM.gameTime === 'number' ? TM.gameTime : 12; return h < 6 || h >= 18; }
  function atualizarLuzes(eng, cp) {
    const Rc = rec(eng), nt = noite(), W = window.WeatherEnvironmentSystem, molhado = W && (W.estado === 'RAIN' || W.estado === 'STORM');
    RT.forEach((r) => {
      const energ = !!r.energia, acesa = energ && nt, chave = (acesa ? 1 : 0) + (energ ? 2 : 0);
      if (r.ims.lente && r._luz !== chave) { r.ims.lente.material = acesa ? Rc.M.lenteOn : Rc.M.lenteOff; if (r.ims.poca) r.ims.poca.visible = acesa; r._luz = chave; }
      if (r.ims.refletor) r.ims.refletor.material.emissiveIntensity = nt ? 0.9 : 0.35;
      /* sinais ferroviários: vermelho com trem nos 400 m à frente; apagados sem energia */
      if (r.lentesSinal && r.plano.sinais) {
        const R = window.ODFerrovia && ODFerrovia.vias && ODFerrovia.vias.get(r.o.id), L = r.A.L, cor = new Rc.T.Color(); let mud = false; r._cores = r._cores || [];
        r.plano.sinais.forEach((s, i) => {
          let ocup = false; if (R && R.trens) R.trens.forEach((tr) => { let d = (tr.s - s.s) * s.dir; if (R.C && R.C.fechada) d = ((d % L) + L) % L; if (d >= -(R.Ltrem || 60) && d <= 400) ocup = true; });
          const k = !energ ? 0 : (ocup ? 1 : 2); if (r._cores[i] === k) return; r._cores[i] = k; mud = true;
          r.lentesSinal.setColorAt(i * 2, cor.setHex(k === 1 ? 0xff2020 : 0x2a0a0a)); r.lentesSinal.setColorAt(i * 2 + 1, cor.setHex(k === 2 ? 0x22ff66 : 0x0a2a12));
        });
        if (mud && r.lentesSinal.instanceColor) r.lentesSinal.instanceColor.needsUpdate = true;
      }
      /* PMV: só com energia E rede; texto conforme o estado */
      r.pmv.forEach((p) => {
        if (cp && Math.hypot(cp.x - p.x, cp.z - p.z) > 600) return;
        let txt;
        if (!energ) txt = '';
        else if (!r.rede) txt = '·';
        else {
          const pnAdiante = (r.pns || []).map((X) => ({ X, d: (X.sE - p.s) * p.dir })).filter((q) => q.d > 0).sort((a, b) => a.d - b.d)[0];
          if (pnAdiante && pnAdiante.X.ativo) txt = 'TREM PASSANDO|PARE NA CANCELA';
          else if (pnAdiante && pnAdiante.d < 1500) txt = 'PASSAGEM DE NIVEL|A ' + Math.round(pnAdiante.d / 10) * 10 + ' m';
          else if (molhado) txt = 'PISTA MOLHADA|REDUZA A VELOCIDADE';
          else { const ES = window.Estradas, S = ES && ES.secao ? ES.secao(r.o) : null; txt = 'VEL. MAXIMA|' + (S ? Math.round(S.vmax * 3.6) : 60) + ' km/h'; }
        }
        if (txt === p.txt) return; p.txt = txt; desenharPMV(p.cv, txt); p.tx.needsUpdate = true;
      });
    });
  }
  function desenharPMV(cv, txt) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.04)'; for (let x = 2; x < w; x += 4) for (let y = 2; y < h; y += 4) g.fillRect(x, y, 1, 1);
    if (!txt) return; if (txt === '·') { g.fillStyle = '#22c55e'; g.fillRect(w - 10, h - 10, 4, 4); return; }
    const L = txt.split('|'); g.fillStyle = '#ffb000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff9a00'; g.shadowBlur = 6;
    L.forEach((t, i) => { let fs = 30; g.font = 'bold ' + fs + 'px monospace'; while (g.measureText(t).width > w - 12 && fs > 12) { fs -= 2; g.font = 'bold ' + fs + 'px monospace'; } g.fillText(t, w / 2, h * (L.length === 1 ? 0.5 : (i ? 0.72 : 0.3))); });
    g.shadowBlur = 0;
  }
  function animarPN(dt, eng, cp, oculta) {
    let tocar = null; const agora = performance.now();
    PN.forEach((X) => {
      /* histerese: só abre depois de 1,2 s seguidos sem trem (o trem acelerando/freando perto do limite não faz a cancela "tremer") */
      const raw = trensPerto(X, eng); X.tLivre = raw ? 0 : (X.tLivre || 0) + dt; const at = raw || (X.ativo && X.tLivre < 1.2);
      if (at && !X.ativo) X.tAtivo = 0; X.ativo = at; X.tAtivo += dt;
      const alvo = at && X.tAtivo > PRE ? 0 : 1; X.cancela = alvo < X.cancela ? Math.max(0, X.cancela - dt / DESCE) : Math.min(1, X.cancela + dt / SOBE);
      X.fechada = at || X.cancela < 0.99;
      const dist = cp ? Math.hypot(cp.x - X.C.x, cp.z - X.C.z) : 0;
      if (oculta || dist > CONGELA || !X.g) return;   /* congelado: sem animação nem som */
      const k = X.cancela, e = k * k * (3 - 2 * k);
      (X.hastes || []).forEach((h) => { h.rotation.z = -Math.PI / 2 * 0.97 * e; });
      const pisca = X.fechada, on = Math.floor(agora / 500) % 2;
      if (X.lamps) { X.lamps[0].emissiveIntensity = pisca && on ? 3.2 : 0; X.lamps[1].emissiveIntensity = pisca && !on ? 3.2 : 0; }
      if (at && dist < 300 && (!tocar || dist < tocar.d)) tocar = { X, d: dist };
    });
    if (tocar) {
      _tSino -= dt; if (_tSino <= 0) {
        _tSino = 0.55; let pan = 0;
        try { const c = eng.camera3, T = eng.THREE, f = new T.Vector3(); c.getWorldDirection(f); const rx = -f.z, rz = f.x, dx = tocar.X.C.x - cp.x, dz = tocar.X.C.z - cp.z, dl = Math.hypot(dx, dz) || 1, rl = Math.hypot(rx, rz) || 1; pan = (dx * rx + dz * rz) / (dl * rl) * 0.8; } catch (e) { pan = 0; }
        const vol = 0.28 * Math.min(1, 12 / Math.max(12, tocar.d)); MV.ultimoSino = { t: agora, vol, pan, id: tocar.X.id }; sino(vol, pan);
      }
    } else _tSino = 0;
  }
  /** Carros autônomos das estradas: param na linha de retenção e sobem o tabuleiro (ajuste depois do quadro do od-estradas). */
  function transito(m) {
    const ia = window.Estradas && Estradas.ia; if (!ia || !ia.size || !PN.length) return;
    let objs = null; const objDe = (id) => { if (!objs) { objs = new Map(); porTipo(m, 'carro').concat(porTipo(m, 'onibus')).forEach((o) => objs.set(o.id, o)); } return objs.get(id); };
    ia.forEach((q, id) => {
      const lst = q && q.est && PN_POR_ESTRADA.get(q.est.id); if (!lst) return;
      lst.forEach((X) => {
        const ds = (q.s - X.sE);
        if (Math.abs(ds) < X.Lr + 1) {   /* sobre o tabuleiro/rampa */
          const o = objDe(id); if (o) { const l = localPN(X, o.x, o.y), h = alturaLocal(X, l.a, l.b); if (h > 0.005) { const ca = Math.cos(o.angulo || 0), sa = Math.sin(o.angulo || 0), l2 = localPN(X, o.x + ca * 1.5, o.y + sa * 1.5), l3 = localPN(X, o.x - ca * 1.5, o.y - sa * 1.5); o.elevacao = +(X.y0 + h + 0.035).toFixed(3); o._arfagem = Math.atan2(alturaLocal(X, l2.a, l2.b) - alturaLocal(X, l3.a, l3.b), 3); o._noPredio = true; } }
        }
        if (!X.fechada) return;
        const sStop = X.sE - q.dir * X.dParada, gap = (sStop - q.s) * q.dir;
        if (gap < -0.4 || gap > 80) return;
        const vlim = Math.sqrt(2 * 4.0 * Math.max(0, gap)); if (q.v > vlim) q.v = vlim;
        if (gap <= 0.05) { q.s = sStop; q.v = 0; }
      });
    });
  }

  const _v3 = { x: 0, y: 0, z: 0 };
  function quadro(dt, view, eng) {
    if (!eng || !eng.scene) return;
    if (!ligado()) { if (_raiz || RT.size || PN.length) limparTudo(); return; }
    if (_eng !== eng) { limparTudo(); _eng = eng; }
    dt = Math.min(dt || 0.016, 0.1);
    const m = mapa(); if (!m) return;
    _tScan -= Math.max(dt, _dtParede); if (_tScan <= 0) { _tScan = 2; try { varrer(eng); } catch (e) { console.warn('[Marginais] varredura', e); } }
    if (!_raiz) return;
    _raiz.visible = eng.mode !== 'wireframe';
    { const t = performance.now(); _dtParede = _tParede ? Math.min(1, (t - _tParede) / 1000) : dt; _tParede = t; }
    let cp = null; if (eng.camera3) { const v = eng.camera3.getWorldPosition(new eng.THREE.Vector3()); _v3.x = v.x; _v3.y = v.y; _v3.z = v.z; cp = _v3; }
    const oculta = typeof document !== 'undefined' && document.hidden;
    _tLuz -= Math.max(dt, _dtParede); if (_tLuz <= 0) { _tLuz = 0.5; try { atualizarLuzes(eng, cp); } catch (e) { console.warn('[Marginais] luzes', e); } RT.forEach((r) => { if (!cp || !r.A.bb) return; const dx = Math.max(0, r.A.bb.x0 - cp.x, cp.x - r.A.bb.x1), dz = Math.max(0, r.A.bb.z0 - cp.z, cp.z - r.A.bb.z1); r.g.visible = Math.hypot(dx, dz) < 900; if (r.g.visible) recolherInstancias(eng, r, cp); }); }
    /* passagens: relógio de parede (com poucos FPS o dt do quadro vem limitado e as cancelas ficariam lentas demais) */
    const agora = performance.now(), dtR = _tPN ? Math.min(1, (agora - _tPN) / 1000) : dt; _tPN = agora;
    try { animarPN(dtR, eng, cp, oculta); } catch (e) { console.warn('[Marginais] passagens', e); }
    try { transito(m); } catch (e) { console.warn('[Marginais] trânsito', e); }
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* quem anda a pé sobe no tabuleiro da passagem de nível */
  function alturaEm(x, z) { for (const X of PN) { const l = localPN(X, x, z); if (Math.abs(l.a) > X.Lr || Math.abs(l.b) > X.W / 2 + 0.3) continue; const h = alturaLocal(X, l.a, l.b); if (h > 0.005) return X.y0 + h + 0.035; } return null; }
  function ganchoPiso() {
    const Mp = window.Mapping; if (!Mp || !Mp.alturaDoPiso || Mp._marginaisViaPiso) return; Mp._marginaisViaPiso = true; const orig = Mp.alturaDoPiso;
    Mp.alturaDoPiso = function (map, x, z, opc) { const r = orig.apply(this, arguments); if (!PN.length) return r; const y = alturaEm(x, z); if (y == null) return r; const lim = opc && opc.limite; return lim == null || y <= lim + 0.65 ? Math.max(r, y) : r; };
  }
  ganchoPiso();

  // ─────────────────────────── API ───────────────────────────
  const MV = {
    /** Instala (ou reinstala) as marginais numa via. */
    instalar(o) { if (!o) return false; const novo = Object.assign({}, o.marginais || {}, { ativo: true, auto: false, em: Date.now() }); delete novo.estado; if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { x.marginais = Object.assign({}, novo); }); else o.marginais = novo; _forcar.add(o.id); _tScan = 0; if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(null); return true; },
    remover(o) { if (!o) return false; if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { x.marginais = Object.assign({}, x.marginais || {}, { ativo: false }); }); else o.marginais = Object.assign({}, o.marginais || {}, { ativo: false }); _tScan = 0; if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(null); return true; },
    /** Prompt: populateInfrastructureFurniture(splinePath, type) — aqui recebe o objeto da via (o traçado vem dele). */
    populateInfrastructureFurniture(o) { return MV.instalar(o); },
    detectRailRoadCrossings,
    /** O trecho (idEstrada, s, dir) está bloqueado por uma passagem de nível fechada? → { sParada, gap, pn } | false */
    bloqueado(idEstrada, s, dir) {
      const lst = PN_POR_ESTRADA.get(idEstrada); if (!lst) return false;
      for (const X of lst) { if (!X.fechada) continue; if (dir == null) { if (Math.abs(s - X.sE) <= X.dParada + 1) return { sParada: null, gap: 0, pn: X.id }; continue; } const sP = X.sE - dir * X.dParada, gap = (sP - s) * dir; if (gap >= -0.4 && gap < 120) return { sParada: sP, gap, pn: X.id }; }
      return false;
    },
    get cruzamentos() { return PN; },
    get vias() { return RT; },
    fontes: () => _fontes,
    estado(o) { const r = o && RT.get(o.id); return r ? { cont: r.plano.cont, energia: r.energia, rede: r.rede, pns: (r.pns || []).length } : (o && o.marginais && o.marginais.estado) || null; },
    emObra, amostras, alturaEm, sino, quadro, varrer: () => { _tScan = 0; },
    _reset() { limparTudo(); },
    ultimoSino: null,
  };
  window.MarginaisViarias = MV;
  window.LinearInfrastructureFurnitureEngine = MV;
})();
