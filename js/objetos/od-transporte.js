/* =====================================================================================================================
 * [209ª] TRANSIT CONTROL SYSTEM — parte 1 (prompt 8): áudio dos trens, sinalização em bloco na via inteira e a empresa fictícia
 * "VilaTrilhos Engenharia" (modo gamificação). window.ODTransporte, chamado pelos ganchos de js/objetos/od-ferrovia.js:
 *   depoisVia → criar(R) · quadroFerrovias → preQuadro(R) / limite(R, tr) / quadro(R, dt, cp, view) · descartar → descartar(R)
 *   anunciar → chime(R, estação) · painelVia/wireVia → painel(obj, R) / wire(panel, obj, getR).
 *
 * 1. ÁUDIO (categoria nova 'transporte' do UnifiedAudioManager). UMA fonte THREE.PositionalAudio por composição, presa a uma âncora
 *    que a cada quadro vai para o carro mais perto da câmera (o trem é uma fonte "comprida"). Modelo de distância 'inverse'
 *    (ref 10 m, rolloff 1,2): ganho = 10 / (10 + 1,2·(d − 10)) — um trem ainda se ouve a 100 m. opc.semFrustum: o trem que passa
 *    atrás de você continua soando (o culling por campo de visão do AudioManager não vale para ele).
 *    • INVERSOR DE TRAÇÃO (o "canto" dos trens elétricos): frequência elétrica do motor de indução
 *          f_motor = p · i · v / (π · D)      p = 2 pares de polos, i = 6,3 (redução), D = 0,84 m (roda), v em m/s
 *      (rotações da roda por segundo = v / (π·D); do motor = i · isso; elétrica = p · as do motor). O tom audível é o 6º harmônico
 *      (6 · f_motor, ondulação de torque de um inversor de 6 pulsos): a 90 km/h → f_motor ≈ 119 Hz → tom ≈ 716 Hz. O PITCH SOBE
 *      PROPORCIONALMENTE À VELOCIDADE. Na partida, abaixo de ~43 km/h, soma-se a portadora PWM (~1,2 kHz, modo assíncrono), que some
 *      com a velocidade. Ganho ∝ |aceleração| (tração ou frenagem elétrica) + um fundo baixo enquanto anda.
 *    • RODAS × TRILHOS: ruído de rolamento (rosa, passa-baixa) com ganho ∝ (v / 22)^1,5; JUNTAS a cada 18 m (comprimento do trilho):
 *      cada junta que passa sob o carro gera 4 batidas, uma por eixo, em t + [0; 2,5; 15,05; 17,55] / v (entre-eixos 2,5 m e centros
 *      dos truques a 0,7·L) — o intervalo encurta quando a velocidade sobe ("tá-tá … tá-tá").
 *    • GUINCHO DE FRISO (flange squeal): curvatura local da CatmullRomCurve3 por diferenças finitas da tangente unitária
 *          κ(s) ≈ |T(s + δ) − T(s − δ)| / (2δ),  δ = 5 m;  R = 1/κ
 *      Se R < 250 m e v > 4 m/s → ruído de banda 6,3–10 kHz (passa-banda 7,95 kHz, Q 2,1) + tom de 7,2 kHz com vibrato, ganho
 *      ∝ (250/R − 1) · min(1, v/15). (Estudo da Chalmers no metrô de Estocolmo, curva de R = 213 m: guincho nas bandas de 1/3 de
 *      oitava de 6,3 a 15,8 kHz, em 65 % das passagens pela roda interna.)
 *    • ESTAÇÕES: chime de 3 notas posicional na plataforma (o anúncio por voz continua no speechSynthesis, pt-BR). Estação sem nome
 *      recebe um nome fictício fixo ("Estação Alvorada Central", "Terminal Metrópole X", "Estação Vale Verde"…).
 * 2. SINALIZAÇÃO EM BLOCO: a via inteira é dividida em blocos (~180 m) com um sinal no início de cada um. Vermelho = bloco ocupado por
 *    algum trem ou interditado (VilaTrilhos). O trem de trás para 8 m antes do bloco ocupado seguindo a curva de frenagem
 *    v = √(2·b·d) (b = 0,9 m/s²). Em linha reta (vai e volta) o bloqueio vale para trens no mesmo sentido. Para nunca travar com
 *    várias composições: com k trens de comprimento Lt numa via de comprimento L, um trem parado ocupa no máximo 2 blocos, e o
 *    sistema anda sempre que há ao menos 1 bloco livre além dos ocupados → comprimento do bloco b ≤ (L − k·Lt) / (2k + 1), limitado a
 *    [25 m; 180 m]. Um trem que já passou do ponto de parada (d − 8 < v²/(2·1,3)) segue e é protegido pela distância à cauda do
 *    trem da frente.
 * 3. VILATRILHOS ENGENHARIA (modo gamificação, obj.vilatrilhos.ativo): cada passagem desgasta o bloco
 *          Δdesgaste = 0,35 % · (b/180) · (1 + 3·min(1, 100·κ_méd)) · (carros/8)   (κ_méd = curvatura média do bloco: curvas fechadas
 *          desgastam até 4× mais que a reta)
 *    e pode abrir uma FALHA (trilho danificado ou pane de catenária/alimentação): p = 0,05 %·(b/180) até 50 % de desgaste e
 *    + 3 %·((d − 50)/50)² acima disso (100 % = falha certa). A falha interdita o bloco (sinal vermelho, marcador piscando), abre um
 *    CHAMADO (hora do relógio do cenário) e um robô humanoide de uniforme laranja "VILATRILHOS" sai da estação mais próxima, anda ao
 *    lado da via (1,4 m/s; 3 m/s se o local estiver longe), espera o bloco ficar livre de trens, conserta (20–40 s, faíscas com
 *    gravidade em THREE.Points e som de solda), zera o desgaste, fecha o chamado e volta. Botão "Simular falha" no painel.
 *    PERSISTÊNCIA (InfraTipos.gravar, refazer:false, gravação silenciosa da simulação): obj.vilatrilhos = { ativo, desgaste[],
 *    chamados[], seq } e obj.tremEstado = { trens: [{ s, dir }] } (posição/sentido dos trens: reabrir o mapa continua de onde parou).
 *    DISPOSE: descartar(R) remove as fontes de som, sinais, robô, faíscas e marcadores (geometrias e materiais próprios).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = () => window.ODFerrovia, AMg = () => window.UnifiedAudioManager;
  const BLOCO_MAX = 180, BLOCO_MIN = 25, MARGEM = 8, DELTA_K = 5, B_EMERG = 1.3;
  const ACUS = { pares: 2, reducao: 6.3, roda: 0.84, harmonico: 6, portadora: 1200, junta: 18, Rguincho: 250, vGuincho: 4 };
  /** f_motor = p·i·v/(π·D) — frequência elétrica do motor de tração (Hz). */
  const fMotor = (v) => ACUS.pares * ACUS.reducao * Math.abs(v) / (Math.PI * ACUS.roda);
  const TIPOS_FALHA = { trilho: 'trilho danificado', catenaria: 'pane de catenária', alimentacao: 'pane de alimentação (terceiro trilho)' };
  const CFG = { velAndar: 1.4, velCorrer: 3.0, consertoMin: 20, consertoMax: 40 };   /* ajustável (testes automatizados) */
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const hora = () => { try { if (window.TimeManager && TimeManager.horaTexto) return TimeManager.horaTexto(); } catch (e) { /* ignora */ } const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 3200 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // ─────────────────────────── nomes fictícios das estações ───────────────────────────
  const NOMES = ['Estação Alvorada Central', 'Terminal Metrópole X', 'Estação Vale Verde', 'Estação Jardim das Palmeiras', 'Estação Porto Novo', 'Terminal Horizonte', 'Estação Parque das Águas', 'Estação Bela Aurora', 'Estação Vila Esperança', 'Terminal Cidade Nova', 'Estação Lagoa Serena', 'Estação Monte Claro'];
  const GENERICO = /^\s*(esta[çc][ãa]o(\s+ferrovi[áa]ria)?(\s*\(.*\))?|plataforma.*)?\s*$/i;
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const nomeProprio = (o) => { const a = o && o.estacao && o.estacao.nome; if (a && !GENERICO.test(a)) return a; const b = o && o.nome; if (b && !GENERICO.test(b)) return b; return null; };
  /** Nome da estação: o digitado; sem nome (ou genérico) → nome fictício fixo, sem repetir entre as estações sem nome do mapa. */
  function nomeEstacao(o) {
    const p = nomeProprio(o); if (p) return p; const id = String((o && o.id) || ''), m = mapa();
    const sem = m ? (m.objects || []).filter((x) => x.tipo === 'estacao-ferroviaria' && !nomeProprio(x)).map((x) => String(x.id)).sort() : [id];
    if (sem.indexOf(id) < 0) sem.push(id);
    const usados = new Set();
    for (const i of sem) { let k = hash(i) % NOMES.length, n = 0; while (usados.has(k) && n++ < NOMES.length) k = (k + 1) % NOMES.length; usados.add(k); if (i === id) return NOMES[k]; }
    return NOMES[hash(id) % NOMES.length];
  }

  // ─────────────────────────── curvatura e blocos ───────────────────────────
  function tabelaCurvatura(R) {
    const C = R.C, L = C.L, n = Math.max(2, Math.ceil(L)), k = new Float32Array(n + 1);
    const tan = (s) => C.curva.getTangentAt(C.fechada ? (((s % L) + L) % L) / L : cl(s, 0, L) / L);
    for (let i = 0; i <= n; i++) { const s = i * L / n, a = tan(s + DELTA_K), b = tan(s - DELTA_K); k[i] = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / (2 * DELTA_K); }
    return { k, n };
  }
  /** κ(s) — curvatura local (1/m) na posição s da via. */
  const kappa = (R, s) => { const t = R.vt && R.vt.kap; if (!t) return 0; const i = Math.round(F().wrap(R, s) / R.C.L * t.n); return t.k[cl(i, 0, t.n)]; };
  const idxBloco = (R, s) => cl(Math.floor(F().wrap(R, s) / R.vt.blen), 0, R.vt.nb - 1);
  function montarBlocos(R) {
    const V = R.vt, L = R.C.L, k = R.cfg.composicoes;
    let blen = Math.min(BLOCO_MAX, Math.max(BLOCO_MIN, (L - k * R.Ltrem) / (2 * k + 1)));
    const nb = Math.max(1, Math.ceil(L / blen - 0.25)); blen = L / nb; V.nb = nb; V.blen = blen; V.B = [];
    for (let i = 0; i < nb; i++) {
      const s0 = i * blen, s1 = (i + 1) * blen; let km = 0, soma = 0, n = 0; for (let s = s0; s <= s1; s += 2) { const k = kappa(R, s); km = Math.max(km, k); soma += k; n++; }
      V.B.push({ i, s0, s1, kmax: km, kmed: soma / Math.max(1, n), Rmin: km > 1e-4 ? 1 / km : Infinity, desgaste: 0, passagens: 0, falha: null, ocup: [], verm: null, sinal: null, marca: null });
    }
    /* sinal no início de cada bloco (lado −n, como os sinais antigos), virado para quem vem no sentido +s */
    const K = OD.kit(R.eng, false, 0), Fx = F();
    V.B.forEach((b) => {
      const s = Fx.wrap(R, b.s0 + 0.5), p = Fx.ponto(R, s), t = R.C.curva.getTangentAt(s / R.C.L), g = Fx.sinal(R.T, K);
      g.position.set(p.x + t.z * 2.4, 0, p.z - t.x * 2.4); g.rotation.y = Math.atan2(-t.z, t.x) - Math.PI / 2; g.userData.parte = 'sinal_bloco_' + (b.i + 1); R.g.add(g); b.sinal = g;
    });
  }

  // ─────────────────────────── criação / restauração ───────────────────────────
  function criar(R) {
    R.vt = { kap: null, B: [], nb: 0, blen: 0, ativo: false, chamados: [], seq: 0, robo: null, fx: null, anc: [], sujo: false, tSalvar: 10, tTrens: 15, t: 0, ultimaPos: null };
    const V = R.vt; V.kap = tabelaCurvatura(R); montarBlocos(R);
    const sv = R.obj.vilatrilhos || {}; V.ativo = !!sv.ativo; V.seq = +sv.seq || 0; V.chamados = Array.isArray(sv.chamados) ? sv.chamados.map((c) => Object.assign({}, c)) : [];
    if (Array.isArray(sv.desgaste) && sv.desgaste.length === V.nb) sv.desgaste.forEach((d, i) => { V.B[i].desgaste = cl(+d || 0, 0, 100); });
    if (Array.isArray(sv.passagens) && sv.passagens.length === V.nb) sv.passagens.forEach((d, i) => { V.B[i].passagens = +d || 0; });
    /* chamados ainda abertos: reinterditam o bloco e voltam para a fila (o robô sai de novo) */
    V.chamados.forEach((c) => { if (c.status === 'fechado') return; const b = V.B[c.bloco]; if (!b) { c.status = 'fechado'; c.fechadoEm = hora(); c.obs = 'via refeita'; return; } c.status = 'aberto'; b.falha = { tipo: c.tipo, chamado: c.id }; marcador(R, b); });
    /* posição/sentido dos trens salvos */
    const te = R.obj.tremEstado; if (te && Array.isArray(te.trens) && te.trens.length === R.trens.length) te.trens.forEach((x, i) => { const tr = R.trens[i], s = +x.s; if (isFinite(s)) { tr.s = F().wrap(R, s); tr.dir = x.dir === -1 ? -1 : 1; } });
    /* uma âncora de som por composição (vai para o carro mais perto da câmera) */
    R.trens.forEach((tr, k) => { const a = new R.T.Object3D(); a.name = 'audio-trem-' + (k + 1); R.g.add(a); V.anc.push(a); });
    V.ultimaPos = R.trens.map((t) => t.s);
  }

  // ─────────────────────────── ocupação e limite de marcha ───────────────────────────
  function preQuadro(R) {
    const V = R.vt; if (!V || !V.B.length) return; const Fx = F();
    V.B.forEach((b) => { b.ocup.length = 0; });
    R.trens.forEach((tr) => { const marcar = (d) => { const b = V.B[idxBloco(R, Fx.wrap(R, tr.s - tr.dir * d))]; if (b.ocup.indexOf(tr) < 0) b.ocup.push(tr); }; for (let d = 0; d < R.Ltrem; d += 4) marcar(d); marcar(R.Ltrem); });
  }
  const bloqueado = (R, b, tr) => !!b.falha || b.ocup.some((o) => o !== tr && (R.C.fechada || o.dir === tr.dir));
  /** Distância (m, no sentido da marcha) até onde o trem pode ir: 8 m antes do 1º bloco bloqueado à frente, ou da cauda do trem da
   *  frente. null = livre. */
  function limite(R, tr) {
    const V = R.vt; if (!V || !V.B.length) return null; const Fx = F(), { B, nb, blen } = V, s = tr.s, dir = tr.dir, bi = idxBloco(R, s);
    let best = null;
    for (let j = 1; j < nb; j++) {
      let k = bi + dir * j; if (R.C.fechada) k = ((k % nb) + nb) % nb; else if (k < 0 || k >= nb) break;
      const b = B[k]; if (!bloqueado(R, b, tr)) continue;
      const dEnt = Fx.adiante(R, tr, s, dir > 0 ? b.s0 : b.s1);
      if (!b.falha && dEnt - MARGEM < tr.v * tr.v / (2 * B_EMERG)) continue;   /* já passou do ponto de parada: segue (protegido pela cauda abaixo) */
      best = dEnt - MARGEM; break;
    }
    R.trens.forEach((o) => { if (o === tr || (!R.C.fechada && o.dir !== dir)) return; const d = Fx.adiante(R, tr, s, Fx.wrap(R, o.s - o.dir * R.Ltrem)); if (d > 0 && d < blen * 1.5 + MARGEM) { const dd = d - MARGEM; if (best == null || dd < best) best = dd; } });
    return best == null ? null : Math.max(0, best);
  }

  // ─────────────────────────── por quadro ───────────────────────────
  function quadro(R, dt, cp, view) {
    const V = R.vt; if (!V) return; V.t += dt;
    /* sinais: vermelho se ocupado ou interditado */
    V.B.forEach((b) => { const v = !!b.falha || b.ocup.length > 0; if (v !== b.verm) { b.verm = v; F().corSinal(b.sinal, v); } });
    /* passagens (cabeça do trem entrando num bloco novo) → desgaste e falhas */
    R.trens.forEach((tr) => { const bi = idxBloco(R, tr.s); if (tr._bloco == null) tr._bloco = bi; else if (bi !== tr._bloco) { tr._bloco = bi; passagem(R, V.B[bi], tr); } });
    /* marcadores piscando */
    const pisca = (V.t % 1) < 0.5; V.B.forEach((b) => { if (b.marca && b.marca.userData.luz) b.marca.userData.luz.emissiveIntensity = pisca ? 3 : 0.15; });
    roboQuadro(R, dt); faiscasQuadro(R, dt); audio(R, dt, cp);
    /* persistência: VilaTrilhos a cada 10 s (se mudou), trens a cada 15 s (se andaram) */
    V.tSalvar -= dt; if (V.tSalvar <= 0) { V.tSalvar = 10; if (V.sujo) { V.sujo = false; salvarVT(R); } }
    V.tTrens -= dt; if (V.tTrens <= 0) { V.tTrens = 15; const mudou = R.trens.some((t, i) => Math.abs(t.s - (V.ultimaPos[i] || 0)) > 1); if (mudou) { V.ultimaPos = R.trens.map((t) => t.s); gravar(R, 'tremEstado', { trens: R.trens.map((t) => ({ s: Math.round(t.s * 100) / 100, dir: t.dir })), em: Date.now() }); } }
  }
  function gravar(R, chave, patch) {
    if (window.InfraTipos && InfraTipos.gravar) { try { InfraTipos.gravar(R.obj.id, chave, patch, { refazer: false, simulacao: true }); return; } catch (e) { /* cai no direto */ } }
    R.obj[chave] = Object.assign({}, R.obj[chave] || {}, patch);
  }
  function salvarVT(R, imediato) {
    const V = R.vt, patch = { ativo: V.ativo, seq: V.seq, desgaste: V.B.map((b) => Math.round(b.desgaste * 100) / 100), passagens: V.B.map((b) => b.passagens), chamados: V.chamados.slice(-30) };
    if (imediato && window.InfraTipos && InfraTipos.gravar) { try { InfraTipos.gravar(R.obj.id, 'vilatrilhos', patch, { refazer: false }); return; } catch (e) { /* ignora */ } }
    gravar(R, 'vilatrilhos', patch);
  }
  function passagem(R, b, tr) {
    const V = R.vt; b.passagens++; if (!V.ativo) return;
    const f = V.blen / 180, inc = 0.35 * f * (1 + 3 * Math.min(1, b.kmed * 100)) * (R.cfg.vagoes / 8);   /* κ médio do bloco: a parte em curva desgasta mais */
    b.desgaste = Math.min(100, b.desgaste + inc); V.sujo = true;
    if (b.falha) return; const d = b.desgaste, p = d >= 100 ? 1 : (0.0005 + (d > 50 ? 0.03 * Math.pow((d - 50) / 50, 2) : 0)) * f;
    if (Math.random() < p) abrirFalha(R, b);
  }

  // ─────────────────────────── falhas e chamados ───────────────────────────
  function abrirFalha(R, b, tipo) {
    const V = R.vt; if (!b || b.falha) return null;
    tipo = TIPOS_FALHA[tipo] ? tipo : (R.tt.cat ? (Math.random() < 0.4 ? 'catenaria' : 'trilho') : (Math.random() < 0.3 ? 'alimentacao' : 'trilho'));
    if (tipo === 'catenaria' && !R.tt.cat) tipo = 'alimentacao';
    V.seq++; const ch = { id: 'VT-' + String(V.seq).padStart(4, '0'), bloco: b.i, tipo, abertoEm: hora(), status: 'aberto', fechadoEm: null };
    V.chamados.push(ch);
    while (V.chamados.length > 30) { const k = V.chamados.findIndex((c) => c.status === 'fechado'); if (k < 0) break; V.chamados.splice(k, 1); }
    b.falha = { tipo, chamado: ch.id }; marcador(R, b); V.sujo = true; salvarVT(R, true);
    toast('🦺 VilaTrilhos: chamado ' + ch.id + ' aberto às ' + ch.abertoEm + ' — ' + TIPOS_FALHA[tipo] + ' no bloco ' + (b.i + 1) + ' (bloco interditado).');
    despachar(R); return ch;
  }
  /** "Simular falha": no bloco mais gasto que não esteja com falha (empate → sorteio). Liga o modo gamificação. */
  function simularFalha(R, tipo, bloco) {
    const V = R.vt; if (!V) return null; if (!V.ativo) { V.ativo = true; V.sujo = true; }
    const livres = V.B.filter((b) => !b.falha); if (!livres.length) return null;
    let b = bloco != null ? V.B[bloco] : null;
    if (!b || b.falha) { const mx = Math.max(...livres.map((x) => x.desgaste)); const cand = livres.filter((x) => x.desgaste >= mx - 0.01); b = cand[Math.floor(Math.random() * cand.length)]; }
    return abrirFalha(R, b, tipo);
  }
  function marcador(R, b) {
    if (b.marca || R.vt.B.indexOf(b) < 0) return; const T = R.T, Fx = F(), s = Fx.wrap(R, (b.s0 + b.s1) / 2), p = Fx.ponto(R, s), t = R.C.curva.getTangentAt(s / R.C.L);
    const g = new T.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(-t.z, t.x); g.userData.parte = 'falha_vilatrilhos';   /* local x = ao longo da via, local z = normal (−t.z, t.x) */
    const mats = [], geos = [], add = (geo, mat, x, y, z, rx, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); g.add(m); geos.push(geo); if (mats.indexOf(mat) < 0) mats.push(mat); return m; };
    const luz = new T.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff2a2a, emissiveIntensity: 2.5 }), poste = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }), escuro = new T.MeshStandardMaterial({ color: 0x3b3b3b, metalness: 0.6, roughness: 0.5 });
    add(new T.CylinderGeometry(0.04, 0.04, 1.2, 8), poste, 4, 0.6, 2.05); add(new T.SphereGeometry(0.11, 12, 8), luz, 4, 1.28, 2.05);   /* sinalizador 4 m adiante (o robô trabalha no meio do bloco) */
    [-1, 1].forEach((k) => add(new T.ConeGeometry(0.16, 0.45, 10), poste, k * 7, 0.6, 1.9));   /* cones na margem */
    if (b.falha && b.falha.tipo === 'catenaria') add(new T.CylinderGeometry(0.012, 0.012, 1.8, 6), escuro, 0.3, 4.7, 0, 0, 0.5);   /* fio de contato pendurado */
    else add(new T.BoxGeometry(0.9, 0.09, 0.09), escuro, 0.2, 0.66, 0.8, 0, 0.18);   /* pedaço de trilho trincado/levantado */
    g.userData.luz = luz; g.userData.dispor = () => { geos.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose()); };
    R.g.add(g); b.marca = g;
  }
  function tirarMarcador(b) { if (!b.marca) return; if (b.marca.parent) b.marca.parent.remove(b.marca); b.marca.userData.dispor(); b.marca = null; }

  // ─────────────────────────── robô VilaTrilhos ───────────────────────────
  function texCostas(T) {
    return OD.canvasTex(T, 'vt_costas', 256, 96, (g, w, h) => { g.fillStyle = '#f97316'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.fillRect(0, h * 0.08, w, h * 0.1); g.fillRect(0, h * 0.82, w, h * 0.1); g.fillStyle = '#0f172a'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VILATRILHOS', w / 2, h * 0.5); });
  }
  /** Humanoide (frente +x): pernas e braços em subgrupos (articulações no quadril e no ombro), colete laranja com faixas refletivas,
   *  capacete branco, visor de LED e o nome "VILATRILHOS" nas costas. */
  function malhaRobo(T, K) {
    const P = new OD.Pecas(T, K), lar = K.pintado(0xf97316), cinza = K.pintado(0x374151), refl = K.pintado(0xe5e7eb), pele = K.metal(0x9aa3ad, 0.35);
    P.caixa(0.26, 0.56, 0.44, 0, 1.2, 0, lar, { r: 0.05 }); [1.06, 1.3].forEach((y) => P.caixa(0.27, 0.045, 0.45, 0, y, 0, refl));
    P.caixa(0.22, 0.14, 0.36, 0, 0.88, 0, cinza); P.cil(0.05, 0.06, 0.08, 0, 1.52, 0, pele, { seg: 8 });
    P.caixa(0.22, 0.24, 0.22, 0, 1.68, 0, pele, { r: 0.06 }); P.caixa(0.02, 0.06, 0.16, 0.115, 1.7, 0, K.emissor(0x38bdf8, 1.4));
    P.esfera(0.15, 0, 1.78, 0, K.pintado(0xfafafa), { thetaL: Math.PI / 2 }); P.caixa(0.1, 0.02, 0.3, 0.13, 1.78, 0, K.pintado(0xfafafa));   /* capacete com aba */
    const perna = (z) => P.sub(0, 0.86, z, { parte: 'perna' }, (Q) => { Q.caixa(0.13, 0.78, 0.13, 0, -0.39, 0, Q.K.pintado(0x1f2937)); Q.caixa(0.24, 0.1, 0.14, 0.04, -0.81, 0, Q.K.pintado(0x111111)); });
    const braco = (z) => P.sub(0, 1.44, z, { parte: 'braco' }, (Q) => { Q.caixa(0.11, 0.58, 0.11, 0, -0.29, 0, Q.K.pintado(0xf97316)); Q.caixa(0.12, 0.1, 0.12, 0, -0.62, 0, Q.K.pintado(0x111111)); });
    const pE = perna(0.11), pD = perna(-0.11), bE = braco(0.28), bD = braco(-0.28);
    const tocha = P.sub(0, -0.66, 0, { parte: 'macarico' }, (Q) => { Q.cil(0.025, 0.025, 0.32, 0.12, 0, 0, Q.K.metal(0x6b7280, 0.4), { rz: Math.PI / 2, seg: 8 }); Q.cil(0.02, 0.02, 0.05, 0.3, 0, 0, Q.K.emissor(0x7dd3fc, 2), { rz: Math.PI / 2, seg: 8 }); });
    bD.add(tocha); P.soltas.splice(P.soltas.indexOf(tocha), 1); tocha.visible = false;
    const g = new T.Group(); P.finalizar(g);
    const costas = new T.Mesh(new T.PlaneGeometry(0.4, 0.15), new T.MeshStandardMaterial({ map: K.wf ? null : texCostas(T), roughness: 0.7 })); costas.position.set(-0.132, 1.2, 0); costas.rotation.y = -Math.PI / 2; g.add(costas);
    g.userData = { pE, pD, bE, bD, tocha, costas, parte: 'robo_vilatrilhos' }; return g;
  }
  function estacaoMaisProxima(R, s) {
    const Fx = F(); let best = null, bd = 1e9;
    (R.estacoes || []).forEach((e) => { const d = R.C.fechada ? Math.min(Math.abs(e.s - s), R.C.L - Math.abs(e.s - s)) : Math.abs(e.s - s); if (d < bd) { bd = d; best = e; } });
    if (!best) return { s: R.C.fechada ? 0 : 0, lado: 1, nome: 'pátio da VilaTrilhos' };
    const p = Fx.ponto(R, best.s), t = R.C.curva.getTangentAt(Fx.wrap(R, best.s) / R.C.L), [lx, lz] = Fx.paraLocal(R.obj, best.obj.x, best.obj.y), lado = ((lx - p.x) * -t.z + (lz - p.z) * t.x) >= 0 ? 1 : -1;
    return { s: best.s, lado, nome: best.nome };
  }
  function despachar(R) {
    const V = R.vt; if (!V || V.robo) return; const ch = V.chamados.find((c) => c.status === 'aberto'); if (!ch) return; const b = V.B[ch.bloco]; if (!b) return;
    const sm = (b.s0 + b.s1) / 2, base = estacaoMaisProxima(R, sm), K = OD.kit(R.eng, false, 0), g = malhaRobo(R.T, K);
    R.g.add(g); ch.status = 'em atendimento'; ch.saiuDe = base.nome; V.sujo = true;
    V.robo = { g, ch, b, base, s: base.s, alvo: sm, lado: base.lado, estado: 'indo', t: 0, fase: 0, conserto: CFG.consertoMin + Math.random() * (CFG.consertoMax - CFG.consertoMin) };
    posRobo(R, V.robo, 1);
  }
  /** Passo ao longo da via (sentido mais curto no circuito fechado). */
  function passoS(R, de, para) { if (!R.C.fechada) return para - de; let d = ((para - de) % R.C.L + R.C.L) % R.C.L; if (d > R.C.L / 2) d -= R.C.L; return d; }
  function posRobo(R, r, sentido) {
    const Fx = F(), s = Fx.wrap(R, r.s), p = Fx.ponto(R, s), t = R.C.curva.getTangentAt(s / R.C.L), off = r.lado > 0 ? 2.6 : -3.0;
    r.g.position.set(p.x - t.z * off, 0, p.z + t.x * off);
    if (r.estado === 'consertando' || r.estado === 'aguardando') { const nx = t.z * r.lado, nz = -t.x * r.lado; r.g.rotation.y = Math.atan2(-nz, nx); }   /* de frente para os trilhos */
    else r.g.rotation.y = Math.atan2(-t.z * sentido, t.x * sentido);
  }
  function animarPernas(r, vel, dt) {
    const u = r.g.userData; r.fase += vel * dt * 3.2; const a = vel > 0.05 ? Math.sin(r.fase) * Math.min(0.6, 0.25 + vel * 0.12) : 0;
    u.pE.rotation.z = a; u.pD.rotation.z = -a; if (r.estado !== 'consertando') { u.bE.rotation.z = -a * 0.8; u.bD.rotation.z = a * 0.8; }
  }
  function roboQuadro(R, dt) {
    const V = R.vt, r = V.robo; if (!r) return;
    if (r.estado === 'indo' || r.estado === 'voltando') {
      const alvo = r.estado === 'indo' ? r.alvo : r.base.s, d = passoS(R, r.s, alvo), dist = Math.abs(d), vel = dist > 60 ? CFG.velCorrer : CFG.velAndar, passo = Math.min(dist, vel * dt), sg = d >= 0 ? 1 : -1;
      r.s = F().wrap(R, r.s + sg * passo); animarPernas(r, dist > 0.05 ? vel : 0, dt); posRobo(R, r, sg);
      if (dist - passo < 0.05) {
        if (r.estado === 'indo') { r.estado = 'aguardando'; r.t = 0; posRobo(R, r, sg); }
        else { if (r.g.parent) r.g.parent.remove(r.g); dispor(r.g); V.robo = null; despachar(R); }
      }
    } else if (r.estado === 'aguardando') {
      animarPernas(r, 0, dt);
      if (!r.b.ocup.length) { r.estado = 'consertando'; r.t = 0; r.g.userData.tocha.visible = true; somSolda(R, r, true); }   /* espera a via ficar livre de trens */
    } else if (r.estado === 'consertando') {
      r.t += dt; const u = r.g.userData; u.bD.rotation.z = 1.25 + Math.sin(r.t * 7) * 0.12; u.bE.rotation.z = 0.9;   /* braços à frente (+x): giro +z */ u.pE.rotation.z = 0.25; u.pD.rotation.z = -0.1;
      const fx = faiscas(R); fx.ativo = true; const s = F().wrap(R, r.s), p = F().ponto(R, s), t = R.C.curva.getTangentAt(s / R.C.L), lat = r.lado * 0.8;
      fx.origem.set(p.x - t.z * lat, r.b.falha && r.b.falha.tipo === 'catenaria' ? 1.4 : 0.62, p.z + t.x * lat);
      const h = somSolda(R, r); if (h && h.tique) h.tique();
      if (r.t >= r.conserto) concluir(R, r);
    }
  }
  function concluir(R, r) {
    const V = R.vt, b = r.b, ch = r.ch; b.desgaste = 0; b.falha = null; tirarMarcador(b);
    ch.status = 'fechado'; ch.fechadoEm = hora(); ch.duracao = Math.round(r.conserto);
    r.estado = 'voltando'; r.g.userData.tocha.visible = false; const fx = V.fx; if (fx) fx.ativo = false; somSolda(R, r, false);
    V.sujo = true; salvarVT(R, true); toast('✅ VilaTrilhos: chamado ' + ch.id + ' fechado às ' + ch.fechadoEm + ' — bloco ' + (b.i + 1) + ' liberado.');
  }
  function dispor(g) { g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.isMesh && m.material && !(m.material.userData && m.material.userData.odCompartilhado)) m.material.dispose(); }); }   /* textura das costas é compartilhada (canvasTex): material.dispose() não a libera */
  const idSolda = (R) => 'vt-solda:' + R.obj.id;
  /** Som da solda (arco elétrico): ruído branco em passa-banda 3,5 kHz com crepitação aleatória + zumbido de 120 Hz, preso ao robô. */
  function somSolda(R, r, ligar) {
    const A = AMg(); if (!A || !A.fontes) return null; const id = idSolda(R);
    if (ligar === false) { A.remover(id); return null; }
    if (ligar === true && !A.fontes.has(id)) A.createSpatialSource(r.g, (ctx, dest) => {
      const SY = window.AudioSynthesizer, src = ctx.createBufferSource(); src.buffer = SY.ruido(ctx, 'branco'); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3500; bp.Q.value = 0.9; const g = ctx.createGain(); g.gain.value = 0.05;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const go = ctx.createGain(); go.gain.value = 0.015; const saida = ctx.createGain(); saida.gain.value = 1;
      src.connect(bp); bp.connect(g); g.connect(saida); o.connect(go); go.connect(saida); saida.connect(dest); src.start(); o.start();
      return { tique() { g.gain.setTargetAtTime(0.02 + Math.random() * 0.12, ctx.currentTime, 0.01); }, parar() { try { src.stop(); o.stop(); } catch (e) { /* ignora */ } [src, bp, g, o, go, saida].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }); } };
    }, { id, cat: 'transporte', continuo: true, vol: 2.2, refDistance: 3, rolloff: 1.4, modelo: 'inverse', distMax: 60, rotulo: 'solda VilaTrilhos' });
    const f = A.fontes.get(id); return f && f.handle;
  }

  // ─────────────────────────── faíscas (THREE.Points com gravidade) ───────────────────────────
  function faiscas(R) {
    const V = R.vt; if (V.fx) return V.fx; const T = R.T, N = 90, pos = new Float32Array(N * 3).fill(-1000), vel = new Float32Array(N * 3), vida = new Float32Array(N);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xffb347, size: 0.07, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.userData.parte = 'faiscas_vilatrilhos'; R.g.add(pts);
    V.fx = { pts, geo, mat, pos, vel, vida, N, ativo: false, origem: new T.Vector3(), acc: 0, vivas: 0 }; return V.fx;
  }
  /** Integração explícita: v.y −= g·dt; p += v·dt; ao tocar o lastro (y < 0,4 m) quica com restituição 0,3 e atrito 0,5. */
  function faiscasQuadro(R, dt) {
    const fx = R.vt.fx; if (!fx || (!fx.ativo && !fx.vivas)) return; const { pos, vel, vida, N } = fx; fx.vivas = 0;
    if (fx.ativo) { fx.acc += dt * 140; while (fx.acc >= 1) { fx.acc -= 1; for (let i = 0; i < N; i++) if (vida[i] <= 0) { const a = Math.random() * TAU, h = 0.6 + Math.random() * 1.6; pos[i * 3] = fx.origem.x; pos[i * 3 + 1] = fx.origem.y; pos[i * 3 + 2] = fx.origem.z; vel[i * 3] = Math.cos(a) * h; vel[i * 3 + 1] = 1 + Math.random() * 2.6; vel[i * 3 + 2] = Math.sin(a) * h; vida[i] = 0.3 + Math.random() * 0.6; break; } } }
    for (let i = 0; i < N; i++) {
      if (vida[i] <= 0) continue; vida[i] -= dt; if (vida[i] <= 0) { pos[i * 3 + 1] = -1000; continue; } fx.vivas++;
      vel[i * 3 + 1] -= 9.81 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < 0.4 && vel[i * 3 + 1] < 0) { pos[i * 3 + 1] = 0.4; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.5; vel[i * 3 + 2] *= 0.5; }
    }
    fx.geo.attributes.position.needsUpdate = true; fx.pts.visible = fx.ativo || fx.vivas > 0;
  }

  // ─────────────────────────── áudio dos trens ───────────────────────────
  const idSom = (R, tr) => 'trem:' + R.obj.id + ':' + tr.id;
  /** Gerador procedural de UMA composição (ver cabeçalho): inversor (6·f_motor + portadora PWM), rolamento, juntas, guincho. */
  function geradorTrem(ctx, dest) {
    const SY = window.AudioSynthesizer, fontes = [], nos = [], N = (n) => { nos.push(n); return n; };
    const saida = N(ctx.createGain()); saida.gain.value = 1; saida.connect(dest);
    const ruido = (tipo) => { const s = ctx.createBufferSource(); s.buffer = SY.ruido(ctx, tipo); s.loop = true; s.loopStart = Math.random(); fontes.push(s); return s; };
    const osc = (tipo, f) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; fontes.push(o); return o; };
    const ganho = (v) => { const g = N(ctx.createGain()); g.gain.value = v; return g; };
    const filtro = (tipo, f, q) => { const b = N(ctx.createBiquadFilter()); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
    /* inversor: serra no tom 6·f_motor → passa-banda; + seno puro no mesmo tom; portadora PWM (quadrada ~1,2 kHz) */
    const oT = osc('sawtooth', 80), fT = filtro('bandpass', 480, 3), oH = osc('sine', 80), gT = ganho(0); oT.connect(fT); fT.connect(gT); oH.connect(gT); gT.connect(saida);
    const oP = osc('square', ACUS.portadora), fP = filtro('lowpass', 3000, 0.7), gP = ganho(0); oP.connect(fP); fP.connect(gP); gP.connect(saida);
    /* rolamento */
    const nR = ruido('rosa'), fR = filtro('lowpass', 420, 0.7), gR = ganho(0); nR.connect(fR); fR.connect(gR); gR.connect(saida);
    /* guincho de friso: banda 6,3–10 kHz + tom de 7,2 kHz com vibrato de 6 Hz */
    const nS = ruido('branco'), fS = filtro('bandpass', 7950, 2.1), oS = osc('sine', 7200), lfo = osc('sine', 6), gl = ganho(90), gS = ganho(0), gSt = ganho(0.35);
    nS.connect(fS); fS.connect(gS); lfo.connect(gl); gl.connect(oS.frequency); oS.connect(gSt); gSt.connect(gS); gS.connect(saida);
    const t0 = ctx.currentTime; fontes.forEach((f) => f.start(t0));
    let parado = false; const estado = { tom: 0, fMotor: 0, gTracao: 0, gPortadora: 0, gRolamento: 0, gGuincho: 0, batidas: 0 };
    const alvo = (p, v, k) => { try { p.setTargetAtTime(v, ctx.currentTime, k || 0.08); } catch (e) { /* ignora */ } };
    return {
      estado,
      /** v (m/s), acc (m/s²), Rc (raio local, m) → frequências e ganhos. */
      set(v, acc, Rc) {
        if (parado) return; v = Math.abs(v); const fm = fMotor(v), tom = Math.max(30, ACUS.harmonico * fm), a = Math.min(1, Math.abs(acc) / 0.9);
        const gTr = (v > 0.2 || a > 0.05) ? 0.015 + 0.16 * a : 0, gPo = a > 0.02 ? 0.05 * a * Math.max(0, 1 - v / 12) : 0, gRo = 0.32 * Math.pow(Math.min(1, v / 22), 1.5);
        const gGu = (Rc < ACUS.Rguincho && v > ACUS.vGuincho) ? 0.08 * Math.min(1, ACUS.Rguincho / Rc - 1) * Math.min(1, v / 15) : 0;
        alvo(oT.frequency, tom); alvo(oH.frequency, tom); alvo(fT.frequency, Math.max(60, tom)); alvo(gT.gain, gTr); alvo(gP.gain, gPo); alvo(gR.gain, gRo); alvo(gS.gain, gGu, 0.15);
        Object.assign(estado, { tom, fMotor: fm, gTracao: gTr, gPortadora: gPo, gRolamento: gRo, gGuincho: gGu });
      },
      /** Batida de roda na junta no instante t (s do AudioContext): estalo (ruído em passa-banda) + baque grave descendo. */
      batida(t, forca) {
        if (parado) return; t = Math.max(t, ctx.currentTime + 0.003); estado.batidas++;
        const s = ctx.createBufferSource(); s.buffer = SY.ruido(ctx, 'branco'); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650 + Math.random() * 300; bp.Q.value = 1.1;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45 * forca, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        const th = ctx.createOscillator(); th.type = 'sine'; th.frequency.setValueAtTime(95, t); th.frequency.exponentialRampToValueAtTime(45, t + 0.1);
        const gt = ctx.createGain(); gt.gain.setValueAtTime(0.0001, t); gt.gain.exponentialRampToValueAtTime(0.5 * forca, t + 0.006); gt.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        s.connect(bp); bp.connect(g); g.connect(saida); th.connect(gt); gt.connect(saida);
        s.start(t, Math.random()); s.stop(t + 0.12); th.start(t); th.stop(t + 0.15);
        s.onended = () => [s, bp, g].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }); th.onended = () => [th, gt].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } });
      },
      parar() {
        if (parado) return; parado = true; const t1 = ctx.currentTime;
        try { saida.gain.cancelScheduledValues(t1); saida.gain.setValueAtTime(saida.gain.value, t1); saida.gain.linearRampToValueAtTime(0, t1 + 0.05); } catch (e) { /* ignora */ }
        fontes.forEach((f) => { try { f.stop(t1 + 0.06); } catch (e) { /* ignora */ } });
        setTimeout(() => nos.concat(fontes).forEach((n) => { try { n.disconnect(); } catch (e) { /* ignora */ } }), 150);
      },
      get parado() { return parado; },
    };
  }
  function audio(R, dt, cp) {
    const A = AMg(), V = R.vt; if (!A || !A.fontes || !A.prefs || !A.prefs.ativo) return;
    const L = R.tt.Lc, wb = R.tt.entreEixos || 2.0, eixos = [0, wb, 0.7 * L, 0.7 * L + wb];
    const camL = cp ? R.g.worldToLocal(cp.clone()) : null;
    R.trens.forEach((tr, k) => {
      const anc = V.anc[k]; if (!anc) return;
      /* âncora no carro mais perto da câmera */
      let melhor = tr.carros[0], bd = 1e18; if (camL) tr.carros.forEach((c) => { const d = (c.position.x - camL.x) ** 2 + (c.position.z - camL.z) ** 2; if (d < bd) { bd = d; melhor = c; } });
      anc.position.set(melhor.position.x, 2.0, melhor.position.z);
      const id = idSom(R, tr); if (!A.fontes.has(id)) { A.createSpatialSource(anc, geradorTrem, { id, cat: 'transporte', continuo: true, vol: 1.0, refDistance: 10, rolloff: 1.2, modelo: 'inverse', distMax: 300, semFrustum: true, rotulo: 'trem ' + tr.id + ' (' + (R.obj.nome || R.obj.id) + ')' }); }
      const f = A.fontes.get(id), h = f && f.handle;
      const ci = tr.carros.indexOf(melhor), sc = F().wrap(R, tr.s - tr.dir * (ci * (L + 0.8) + L / 2)), kap = kappa(R, sc), Rc = kap > 1e-5 ? 1 / kap : Infinity;
      tr._Rc = Rc;
      if (h && h.set) h.set(tr.v, tr.acc || 0, Rc);
      /* juntas a cada 18 m: 4 batidas por junta (uma por eixo do carro mais próximo) */
      const n = Math.floor((tr.dist || 0) / ACUS.junta); if (tr._nJ == null) tr._nJ = n;
      if (n > tr._nJ) { if (h && h.batida && tr.v > 3) { const ctx = A.ctx, agora = ctx.currentTime, forca = Math.min(1, 0.35 + tr.v / 25); for (let m = Math.max(tr._nJ + 1, n - 2); m <= n; m++) { const tCruz = agora - ((tr.dist || 0) - m * ACUS.junta) / tr.v; eixos.forEach((e) => h.batida(tCruz + e / tr.v, forca)); } } tr._nJ = n; }
    });
  }
  /** Chime de 3 notas na plataforma (posicional). true = tocou. */
  function chime(R, e) {
    const A = AMg(); if (!A || !A.tocarEm || !A.prefs || !A.prefs.ativo) return false;
    const y = (+e.obj.elevacao || 0) + 4.2, id = A.tocarEm({ x: e.obj.x, y, z: e.obj.y }, (ctx, d) => { [659.3, 523.3, 784.0].forEach((fq, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + i * 0.42; o.type = 'sine'; o.frequency.value = fq; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9); o.connect(g); g.connect(d); o.start(t0); o.stop(t0 + 1); }); return 1.4; }, { cat: 'transporte', vol: 3, refDistance: 8, rolloff: 1, modelo: 'inverse', rotulo: 'chime ' + e.nome });
    return !!id;
  }

  // ─────────────────────────── descarte ───────────────────────────
  function descartar(R) {
    const V = R.vt; if (!V) return; const A = AMg();
    if (A && A.remover) { R.trens.forEach((tr) => A.remover(idSom(R, tr))); A.remover(idSolda(R)); }
    V.B.forEach((b) => { tirarMarcador(b); if (b.sinal) { if (b.sinal.parent) b.sinal.parent.remove(b.sinal); b.sinal.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.isMesh && m.material && !(m.material.userData && m.material.userData.odCompartilhado)) m.material.dispose(); }); b.sinal = null; } });
    if (V.robo) { if (V.robo.g.parent) V.robo.g.parent.remove(V.robo.g); dispor(V.robo.g); V.robo = null; }
    if (V.fx) { if (V.fx.pts.parent) V.fx.pts.parent.remove(V.fx.pts); V.fx.geo.dispose(); V.fx.mat.dispose(); V.fx = null; }
    V.anc.forEach((a) => { if (a.parent) a.parent.remove(a); }); V.anc = [];
    R.vt = null;
  }

  // ─────────────────────────── painel ───────────────────────────
  function painel(obj, R) {
    const sv = obj.vilatrilhos || {}, V = R && R.vt, ativo = V ? V.ativo : !!sv.ativo;
    let corpo = '';
    if (V) {
      const barras = V.B.slice(0, 40).map((b) => { const d = Math.round(b.desgaste), cor = b.falha ? '#ef4444' : d > 70 ? '#f59e0b' : '#22c55e'; return '<div title="Bloco ' + (b.i + 1) + ' · ' + Math.round(b.s0) + '–' + Math.round(b.s1) + ' m · ' + b.passagens + ' passagens' + (isFinite(b.Rmin) ? ' · raio mín. ' + Math.round(b.Rmin) + ' m' : '') + (b.falha ? ' · ' + TIPOS_FALHA[b.falha.tipo] : '') + '" style="display:flex;align-items:center;gap:4px;font-size:10px"><span style="width:26px;text-align:right">' + (b.i + 1) + (b.verm ? '🔴' : '🟢') + '</span><span style="flex:1;height:6px;background:#2a2f38;border-radius:3px;overflow:hidden"><span style="display:block;height:100%;width:' + d + '%;background:' + cor + '"></span></span><span style="width:30px">' + d + '%</span></div>'; }).join('');
      const ch = V.chamados.slice(-6).reverse().map((c) => '<div style="font-size:11px">' + (c.status === 'fechado' ? '✅' : c.status === 'em atendimento' ? '🦺' : '⚠️') + ' <b>' + esc(c.id) + '</b> ' + esc(c.abertoEm) + ' — ' + esc(TIPOS_FALHA[c.tipo] || c.tipo) + ', bloco ' + (c.bloco + 1) + ' · ' + esc(c.status) + (c.fechadoEm ? ' ' + esc(c.fechadoEm) : '') + '</div>').join('') || '<div style="font-size:11px;opacity:.7">Nenhum chamado.</div>';
      const rb = V.robo ? '🤖 Robô ' + ({ indo: 'a caminho', aguardando: 'aguardando a via ficar livre', consertando: 'consertando', voltando: 'voltando para ' + esc(V.robo.base.nome) }[V.robo.estado] || V.robo.estado) + ' (' + esc(V.robo.ch.id) + ')' : '🤖 Robô na base';
      corpo = '<div style="font-size:11px;opacity:.8;margin:2px 0 4px">' + V.nb + ' blocos de ' + Math.round(V.blen) + ' m (sinal no início de cada um) · ' + rb + '</div><div style="max-height:150px;overflow:auto;display:grid;gap:2px">' + barras + '</div><div style="margin-top:6px">' + ch + '</div>';
    } else corpo = '<div style="font-size:11px;opacity:.75">Abra o 3D para ver blocos, desgaste e chamados.</div>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🦺 VilaTrilhos Engenharia</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-vt-on"' + (ativo ? ' checked' : '') + ' style="width:auto"> <span>Modo gamificação (desgaste dos blocos, falhas, chamados e robô de manutenção)</span></label>'
      + corpo
      + '<div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn btn-sm" id="obj-vt-falha">⚠️ Simular falha</button><button type="button" class="btn btn-sm" id="obj-vt-zerar">🧹 Zerar desgaste</button></div>'
      + '<div id="obj-vt-msg" style="font-size:11px;opacity:.8;margin-top:4px"></div></div>';
  }
  function wire(panel, obj, getR) {
    const q = (s) => panel.querySelector(s), msg = (t) => { const m = q('#obj-vt-msg'); if (m) m.textContent = t; };
    const on = q('#obj-vt-on'); if (on) on.addEventListener('change', () => { const R = getR(); if (R && R.vt) { R.vt.ativo = on.checked; salvarVT(R, true); } else if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(obj.id, 'vilatrilhos', { ativo: on.checked }, { refazer: false }); msg(on.checked ? 'Modo gamificação ligado: cada passagem desgasta o bloco.' : 'Modo gamificação desligado.'); });
    const bf = q('#obj-vt-falha'); if (bf) bf.addEventListener('click', () => { const R = getR(); if (!R || !R.vt) { msg('Abra o 3D para simular uma falha.'); return; } const ch = simularFalha(R); if (on) on.checked = true; msg(ch ? 'Chamado ' + ch.id + ' aberto: ' + TIPOS_FALHA[ch.tipo] + ' no bloco ' + (ch.bloco + 1) + '.' : 'Todos os blocos já estão com falha.'); });
    const bz = q('#obj-vt-zerar'); if (bz) bz.addEventListener('click', () => { const R = getR(); if (!R || !R.vt) return; R.vt.B.forEach((b) => { b.desgaste = 0; }); salvarVT(R, true); msg('Desgaste zerado em todos os blocos.'); });
  }

  window.ODTransporte = { criar, preQuadro, limite, quadro, descartar, chime, painel, wire, nomeEstacao, simularFalha, abrirFalha, kappa, fMotor, geradorTrem, CFG, ACUS, NOMES, TIPOS_FALHA, MARGEM };
})();
