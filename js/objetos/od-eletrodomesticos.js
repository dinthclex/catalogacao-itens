/* =====================================================================================================================
 * js/objetos/od-eletrodomesticos.js — [260ª rodada, 20/10/2026] ELETRODOMÉSTICOS COM FUNCIONAMENTO
 *
 * Pedido: "eletrodomésticos: cafeteiras, fogão, máquina de lavar (com todos os programas de lavagem, com controle eletrônico e mecânico
 * (botão giratório que vai girando sozinho)), etc. Pesquise sobre modelos, tipos, formatos, medidas em sites de fabricantes e no mercado."
 * (pesquisa: assets/pesquisas/pesquisa-260-*.md)
 *
 * • MÁQUINA DE LAVAR ('maquina-lavar') — 5 modelos com as medidas do mercado brasileiro:
 *     superior_digital  carga superior 13 kg, painel digital (≈ 106 × 63 × 71 cm, 12 programas, 4 níveis de água — tipo BWK13);
 *     superior_mecanica carga superior 11 kg com BOTÃO GIRATÓRIO MECÂNICO (timer de cames): o botão é o próprio relógio do ciclo — gira
 *                       sozinho em passos de 6° ("tic") enquanto o motor do timer avança; a posição no mostrador é a etapa
 *                       (Molho → Lavagem → Enxágue → Centrifugação → Desligado). Escolher o programa = girar o botão até a marca dele;
 *     frontal           abertura frontal 11 kg, 1200 rpm, seletor giratório + display (temperatura, rotação);
 *     lava_seca         lava e seca frontal 11/7 kg (programas de secagem);
 *     tanquinho         semiautomática 10 kg com timer mecânico.
 *   Cada programa é uma sequência de etapas (encher, molho, lavar, drenar, centrifugar, enxaguar, aquecer, secar, esfriar) com tempos;
 *   o 3D mostra a água subindo/descendo, o agitador oscilando (carga superior), o cesto/tambor girando na centrifugação (com vibração),
 *   o display com o tempo restante e o botão girando. Abrir a tampa/porta pausa. Velocidade da simulação: tempo real, 10×, 60×, 300×.
 * • FOGÃO ('fogao') — piso 4 bocas (≈ 50 × 60 × 86 cm, forno 58 L), piso 5 bocas com tripla chama, cooktop a gás 4 bocas, cooktop de
 *   indução 4 zonas, industrial 2 bocas. E na boca acende (alto → médio → baixo → apaga) com a chama azul tremulando e o botão girando;
 *   E abaixo do tampo liga/desliga o forno (luz interna e brilho); a porta do forno abre (E/clique duplo).
 * • CAFETEIRAS ('cafeteira', somadas aos modelos da 188ª): italiana (moka), prensa francesa, superautomática de espresso. E em qualquer
 *   cafeteira faz café: vapor, borbulho, café subindo na jarra/xícara (modelos novos) e "☕ Café pronto".
 * • ETC.: liquidificador (lâminas e vórtice), chaleira elétrica (ferve e desliga sozinha), torradeira (pão desce, doura e pula),
 *   air fryer (gaveta, display com tempo/temperatura), lava-louças (porta basculante), secadora (tambor), coifa (luzes e exaustor).
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;
  const V3 = () => window.View3D, MV = () => window.MapView;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };
  const gravar = (id, patch) => { try { if (window.Interacao && Interacao.gravarObj) { Interacao.gravarObj(id, patch); return; } } catch (e) { /* ignora */ } try { InfraTipos.paraTodos(id, (x) => Object.assign(x, patch)); InfraTipos.salvar(null, { simulacao: true }); } catch (e) { /* ignora */ } };
  const som = (id, gen, opc) => { try { if (window.UnifiedAudioManager && UnifiedAudioManager.tocarEm && window.AudioSynthesizer) UnifiedAudioManager.tocarEm(id, (ctx, d) => gen(ctx, d), Object.assign({ cat: 'efeitos', vol: 0.5 }, opc || {})); } catch (e) { /* ignora */ } };
  const bip = (id, vezes) => som(id, (ctx, d) => AudioSynthesizer.bip(ctx, d, { freq: 1900, dur: 0.12, vezes: vezes || 1, pausa: 0.09, vol: 0.35 }));
  const clique = (id) => { try { if (window.UnifiedAudioManager && UnifiedAudioManager.clique) UnifiedAudioManager.clique(id, 0.35); } catch (e) { /* ignora */ } };

  // ─────────────────────────── categoria e registro ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'eletro')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'eletro', label: 'Eletrodomésticos (lavar, cozinhar, café)', cor: '#f97316', icone: '🔌' }); }
  garantirCategoria();
  function reg(tipo, rotulo, padrao, modelos, extra, perfil, icone) {
    const m0 = modelos[padrao];
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'eletro', especial: false, perfil: Object.assign({ w: m0.w, d: m0.d, h: m0.h, y0: 0, color: 0xe5e7eb }, perfil || {}), icone: icone || '<rect x="5" y="3" width="14" height="18" rx="2"/>', build: () => true }); } catch (e) { /* ignora */ }
    OD.registrar(tipo, Object.assign({ rotulo, padrao, modelos, semEmpilhar: true }, extra || {}));
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'eletro'); } catch (e) { /* ignora */ }
  }
  const RT = new Map();   /* id → { g, o, P (partes), tipo, m (modelo), est } */
  function partes(g) { const P = {}; g.traverse((x) => { if (x.userData && x.userData.parte) P[x.userData.parte] = x; }); return P; }
  function depois(g, c) { if (c.wf || !c.engine) return; const ant = RT.get(c.obj.id); RT.set(c.obj.id, { g, o: c.obj, P: partes(g), tipo: c.obj.tipo, m: c.m, est: ant ? ant.est : {}, T: c.T, base: { x: g.position.x, z: g.position.z } }); }
  const mod = (o) => (OD.modeloDe ? OD.modeloDe(o) : o.modelo);
  function malha(part) { let m = null; if (part) part.traverse((x) => { if (!m && x.isMesh) m = x; }); return m; }
  function telaCanvas(R, nome, w, h) {
    R.telas = R.telas || {}; if (R.telas[nome]) return R.telas[nome]; const part = R.P[nome], ms = malha(part); if (!ms) return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new R.T.CanvasTexture(cv); if (R.T.SRGBColorSpace) tx.colorSpace = R.T.SRGBColorSpace;
    ms.material = new R.T.MeshBasicMaterial({ map: tx, toneMapped: false }); return (R.telas[nome] = { cv, g: cv.getContext('2d'), tx });
  }

  // ═════════════════════════════════════ MÁQUINA DE LAVAR ═════════════════════════════════════
  const NIVEIS = { extra_baixo: ['Extra baixo', 0.32], baixo: ['Baixo', 0.48], medio: ['Médio', 0.66], alto: ['Alto / Edredom', 0.86] };
  const E_ = (n, min, x) => (x ? [n, min, x] : [n, min]);
  /** Programas eletrônicos (etapas em minutos). Fontes: manuais e fichas Brastemp/Electrolux/Consul/Samsung/LG (ver pesquisa 73). */
  const PROG_SUP = {
    normal: { rot: 'Normal', et: [E_('encher', 4), E_('lavar', 14), E_('drenar', 2), E_('centrifugar', 3), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 8)] },
    rapido: { rot: 'Rápido (≈ 30 min)', et: [E_('encher', 3), E_('lavar', 7), E_('drenar', 1.5), E_('encher', 3), E_('enxaguar', 4), E_('drenar', 1.5), E_('centrifugar', 6)] },
    pesado: { rot: 'Pesado / Jeans', et: [E_('encher', 4), E_('molho', 15), E_('lavar', 20), E_('drenar', 2), E_('centrifugar', 3), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 5), E_('drenar', 2), E_('centrifugar', 9)] },
    delicado: { rot: 'Delicado', et: [E_('encher', 4), E_('lavar', 8, 'suave'), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 5), E_('drenar', 2), E_('centrifugar', 4)] },
    edredom: { rot: 'Edredom', nivel: 'alto', et: [E_('encher', 6), E_('molho', 10), E_('lavar', 12), E_('drenar', 3), E_('encher', 6), E_('enxaguar', 8), E_('drenar', 3), E_('centrifugar', 6)] },
    brancas: { rot: 'Brancas / Tira-manchas', et: [E_('encher', 4), E_('molho', 30), E_('lavar', 16), E_('drenar', 2), E_('centrifugar', 3), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 8)] },
    antibolinha: { rot: 'Antibolinha', et: [E_('encher', 4), E_('lavar', 10, 'suave'), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 5)] },
    esporte: { rot: 'Roupas esportivas', et: [E_('encher', 4), E_('lavar', 11), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 6)] },
    bebe: { rot: 'Roupas de bebê (enxágue extra)', et: [E_('encher', 4), E_('lavar', 12), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 7)] },
    molho: { rot: 'Molho longo', et: [E_('encher', 4), E_('molho', 60), E_('lavar', 12), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 8)] },
    enxague: { rot: 'Enxágue + centrifugação', et: [E_('encher', 4), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 8)] },
    centrifugar: { rot: 'Só centrifugar', et: [E_('drenar', 1), E_('centrifugar', 9)] },
  };
  const PROG_FRONT = {
    algodao: { rot: 'Algodão', et: [E_('encher', 3), E_('aquecer', 8), E_('lavar', 40), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 10), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 10), E_('drenar', 2), E_('centrifugar', 12)] },
    mistos: { rot: 'Mistos', et: [E_('encher', 3), E_('aquecer', 5), E_('lavar', 28), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 8), E_('drenar', 2), E_('centrifugar', 10)] },
    sinteticos: { rot: 'Sintéticos', et: [E_('encher', 3), E_('lavar', 25, 'suave'), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 8), E_('drenar', 2), E_('centrifugar', 6)] },
    rapido15: { rot: 'Rápido 15 min', et: [E_('encher', 2), E_('lavar', 6), E_('drenar', 1), E_('encher', 2), E_('enxaguar', 2), E_('drenar', 1), E_('centrifugar', 3)] },
    la: { rot: 'Lã / Lavagem à mão', et: [E_('encher', 3), E_('lavar', 12, 'suave'), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 6), E_('drenar', 2), E_('centrifugar', 3)] },
    edredom: { rot: 'Edredom', et: [E_('encher', 4), E_('lavar', 30), E_('drenar', 2), E_('encher', 4), E_('enxaguar', 10), E_('drenar', 2), E_('centrifugar', 8)] },
    bebe: { rot: 'Bebê (enxágue extra, 60 °C)', temp: 60, et: [E_('encher', 3), E_('aquecer', 12), E_('lavar', 35), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 9), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 9), E_('drenar', 2), E_('centrifugar', 10)] },
    vapor: { rot: 'Vapor / Higienizar', temp: 60, et: [E_('aquecer', 10), E_('vapor', 20), E_('esfriar', 5)] },
    enxague: { rot: 'Enxágue + centrifugação', et: [E_('encher', 3), E_('enxaguar', 10), E_('drenar', 2), E_('centrifugar', 9)] },
    centrifugar: { rot: 'Só centrifugar', et: [E_('drenar', 1), E_('centrifugar', 10)] },
    tambor: { rot: 'Limpeza do tambor (90 °C)', temp: 90, et: [E_('encher', 3), E_('aquecer', 20), E_('lavar', 30), E_('drenar', 2), E_('encher', 3), E_('enxaguar', 8), E_('drenar', 2)] },
  };
  const PROG_SECA = { secar: { rot: 'Só secar', et: [E_('secar', 60), E_('esfriar', 8)] }, lavar_secar: { rot: 'Lavar e secar', et: PROG_FRONT.mistos.et.concat([E_('secar', 60), E_('esfriar', 8)]) } };
  /** Timer mecânico (cames): o mostrador inteiro = 360°; o botão anda 6° por passo. Segmentos e minutos por grau. */
  const DIAL = [{ n: 'Molho', a0: 0, a1: 40, mpg: 0.5 }, { n: 'Lavagem', a0: 40, a1: 160, mpg: 0.2 }, { n: 'Enxágue', a0: 160, a1: 250, mpg: 1 / 6 }, { n: 'Centrifugação', a0: 250, a1: 330, mpg: 0.125 }, { n: 'Desligado', a0: 330, a1: 360, mpg: 0 }];
  const MARCAS = { molho: ['Molho longo', 0], pesado: ['Pesado', 40], normal: ['Normal', 80], rapido: ['Rápido', 125], enxague: ['Só enxágue', 160], centrifugar: ['Só centrifugar', 250] };
  const ehMec = (o) => /superior_mecanica|tanquinho/.test(mod(o) || '');
  const ehFront = (o) => /frontal|lava_seca/.test(mod(o) || '');
  function programasDe(o) { const md = mod(o); if (ehMec(o)) return Object.fromEntries(Object.keys(MARCAS).map((k) => [k, { rot: MARCAS[k][0] }])); if (md === 'lava_seca') return Object.assign({}, PROG_FRONT, PROG_SECA); if (md === 'frontal') return PROG_FRONT; return PROG_SUP; }
  function cfgLav(o) { const c = Object.assign({ programa: ehMec(o) ? 'normal' : ehFront(o) ? 'mistos' : 'normal', nivel: 'medio', temp: 'fria', rpm: 1200 }, o.lavadora || {}); if (!programasDe(o)[c.programa]) c.programa = Object.keys(programasDe(o))[0]; return c; }
  /* [360ª] "mesmo ao iniciar a lavagem, parece não estar sendo feita a animação" — o PORQUÊ: a simulação andava em TEMPO REAL (1 minuto
     simulado por minuto) e o ciclo começa pela etapa "enchendo" (≈ 4 min só a água subindo devagar, sem o agitador mexer): parecia parada.
     Agora o padrão é 60× (1 minuto do ciclo por segundo) e fica lembrado (Configurações: lavadoraVel360). */
  const LAV = { vel: 60 };   /* velocidade da simulação (minutos simulados por minuto real) */
  try { setTimeout(function velIni() { const C = window.MapConfig && MapConfig._cache; if (!C) { setTimeout(velIni, 500); return; } if (+C.lavadoraVel360 > 0) LAV.vel = +C.lavadoraVel360; }, 300); } catch (e) { /* ignora */ }
  const estLav = (R) => (R.est.lav = R.est.lav || { estado: 'parada', t: 0, i: 0, ti: 0, agua: 0, ang: 0, angVis: 0, giro: 0 });
  /** Etapa atual {n, f (0..1), rest (min)} a partir do estado. */
  function etapaLav(o, S) {
    const c = cfgLav(o);
    if (ehMec(o)) { const a = S.ang, sg = DIAL.find((d) => a >= d.a0 && a < d.a1) || DIAL[4]; const f = sg.a1 > sg.a0 ? (a - sg.a0) / (sg.a1 - sg.a0) : 1; let n = 'parada';
      if (sg.n === 'Molho') n = f < 0.15 ? 'encher' : 'molho'; else if (sg.n === 'Lavagem') n = f < 0.12 ? 'encher' : 'lavar'; else if (sg.n === 'Enxágue') n = f < 0.12 ? 'drenar' : f < 0.25 ? 'encher' : 'enxaguar'; else if (sg.n === 'Centrifugação') n = f < 0.15 ? 'drenar' : 'centrifugar';
      let rest = 0; DIAL.forEach((d) => { if (d.a1 <= a) return; rest += (d.a1 - Math.max(a, d.a0)) * d.mpg; }); return { n, seg: sg.n, f, rest, total: null }; }
    const P = programasDe(o)[c.programa], et = P.et, e = et[S.i]; if (!e) return { n: 'fim', f: 1, rest: 0 };
    let rest = e[1] - S.ti; for (let k = S.i + 1; k < et.length; k++) rest += et[k][1]; return { n: e[0], suave: e[2] === 'suave', f: S.ti / e[1], rest, total: et.reduce((s, x) => s + x[1], 0) };
  }
  const NOME_ET = { encher: '💧 Enchendo', molho: '🫧 Molho', lavar: '🌀 Lavando', enxaguar: '🔁 Enxaguando', drenar: '⬇️ Drenando', centrifugar: '💨 Centrifugando', aquecer: '🔥 Aquecendo', vapor: '♨️ Vapor', secar: '🌬️ Secando', esfriar: '❄️ Esfriando', fim: '✅ Fim', parada: '⏹ Parada' };
  function iniciarLav(R) {
    const o = R.o, S = estLav(R), c = cfgLav(o);
    if (o.abertos && Object.values(o.abertos).some(Boolean)) { toast('🧺 Feche a ' + (ehFront(o) ? 'porta' : 'tampa') + ' para começar.'); return; }
    /* [360ª] "deve funcionar mesmo não tendo a energia elétrica e a água ligadas à máquina; opções nas propriedades, por padrão ativadas" */
    const rede = recursosLav(o); if (!rede.ok) { toast('🧺 ' + rede.msg); return; }
    if (S.estado === 'pausada') { S.estado = 'lavando'; bip(o.id, 1); return; }
    S.estado = 'lavando'; S.i = 0; S.ti = 0; S.t = 0; if (ehMec(o)) { S.ang = (MARCAS[c.programa] || MARCAS.normal)[1]; S.angVis = S.ang; } bip(o.id, 2);
    toast('🧺 ' + (o.nome || 'Lavadora') + ': ' + (programasDe(o)[c.programa] || {}).rot + ' iniciado' + (ehMec(o) ? ' — o botão vai girando sozinho' : ''), 2600);
  }
  /** [360ª] energia e água: com as opções "funciona sem…" desligadas, precisa de tomada energizada a até 3 m e de uma torneira/registro/tanque a até 2,5 m */
  function recursosLav(o) {
    const m = (V3() && V3()._map) || (window.MapView && MapView._map); if (!m) return { ok: true };
    if (o.semEnergiaOk360 === false) { const tom = (m.objects || []).filter((t) => t && /tomada/i.test(t.tipo || '') && Math.hypot(t.x - o.x, t.y - o.y) <= 3); let en = tom.length > 0; try { const S = window.PCSim; if (en && S && S.tomadaEnergizada) en = tom.some((t) => S.tomadaEnergizada(m, t.id)); } catch (e) { /* ignora */ } if (!en) return { ok: false, msg: 'Sem energia: ligue a máquina numa tomada energizada (até 3 m) — ou marque "Funciona sem energia ligada".' }; }
    if (o.semAguaOk360 === false) { const ag = (m.objects || []).some((t) => t && t.id !== o.id && /torneira|registro|tanque|pia/i.test((t.tipo || '') + ' ' + (t.modelo || '')) && Math.hypot(t.x - o.x, t.y - o.y) <= 2.5); if (!ag) return { ok: false, msg: 'Sem água: precisa de uma torneira/registro/tanque a até 2,5 m — ou marque "Funciona sem água ligada".' }; }
    return { ok: true };
  }
  function pausarLav(R) { const S = estLav(R); if (S.estado === 'lavando') { S.estado = 'pausada'; bip(R.o.id, 1); } }
  function cancelarLav(R) { const S = estLav(R); S.estado = 'parada'; S.i = 0; S.ti = 0; if (ehMec(R.o)) { S.ang = 330; } bip(R.o.id, 1); }
  function quadroLav(R, dt) {
    const o = R.o, S = estLav(R), c = cfgLav(o), P = R.P, md = mod(o), front = ehFront(o), mec = ehMec(o);
    const aberta = o.abertos && Object.values(o.abertos).some(Boolean);
    if (S.estado === 'lavando' && aberta) { S.estado = 'pausada'; toast('⏸ ' + (front ? 'Porta' : 'Tampa') + ' aberta: a lavagem pausou.', 1800); }
    const dmin = S.estado === 'lavando' ? dt * LAV.vel / 60 : 0;
    if (dmin > 0) {
      if (mec) { const sg = DIAL.find((d) => S.ang >= d.a0 && S.ang < d.a1); if (!sg || sg.n === 'Desligado') { S.estado = 'fim'; bip(o.id, 3); } else { S.ang = Math.min(330, S.ang + dmin / sg.mpg); const passo = Math.floor(S.ang / 6) * 6; if (passo !== S.angVis) { S.angVis = passo; clique(o.id); } } }
      else { const et = programasDe(o)[c.programa].et; S.ti += dmin; while (S.i < et.length && S.ti >= et[S.i][1]) { S.ti -= et[S.i][1]; S.i++; } if (S.i >= et.length) { S.estado = 'fim'; bip(o.id, 3); toast('✅ ' + (o.nome || 'Lavadora') + ': ciclo terminado.', 2400); } }
      S.t += dmin;
    }
    const e = S.estado === 'lavando' || S.estado === 'pausada' ? etapaLav(o, S) : { n: S.estado === 'fim' ? 'fim' : 'parada', f: 0, rest: 0 }; R.est.etapa = e;
    const nivel = (NIVEIS[(programasDe(o)[c.programa] || {}).nivel || c.nivel] || NIVEIS.medio)[1], rodando = S.estado === 'lavando';
    let alvoAgua = S.agua; if (rodando) { if (e.n === 'encher') alvoAgua = nivel * Math.min(1, 0.15 + e.f); else if (e.n === 'drenar' || e.n === 'centrifugar' || e.n === 'secar' || e.n === 'esfriar') alvoAgua = 0; else if (/molho|lavar|enxaguar/.test(e.n)) alvoAgua = nivel; else if (e.n === 'aquecer' || e.n === 'vapor') alvoAgua = front ? 0.25 : nivel; }
    S.agua += (alvoAgua - S.agua) * Math.min(1, dt * (rodando ? 0.8 * Math.max(1, LAV.vel / 10) : 0.2));
    /* giro: agitador (carga superior) ou tambor (frontal) */
    const t = performance.now() / 1000; let wAlvo = 0, osc = 0;
    if (rodando) { if (e.n === 'centrifugar') wAlvo = front ? Math.min(30, c.rpm / 40) : 18; else if (/lavar|enxaguar/.test(e.n)) { if (front) wAlvo = (Math.floor(t / 8) % 3 === 2 ? 0 : (Math.floor(t / 8) % 2 ? 1 : -1) * (e.suave ? 3 : 5)); else osc = e.suave ? 0.5 : 0.9; } else if (e.n === 'molho') osc = Math.floor(t / 20) % 4 === 0 ? 0.6 : 0; else if (e.n === 'secar' || e.n === 'vapor') wAlvo = (Math.floor(t / 10) % 2 ? 1 : -1) * 4; }
    S.giro += (wAlvo - S.giro) * Math.min(1, dt * (wAlvo === 0 ? 0.6 : 0.35));
    const cesto = front ? P.tambor : P.cesto; if (cesto) cesto.rotation[front ? 'z' : 'y'] += S.giro * dt;
    if (front && R.tf) TamborFrontal.atualizar(R.tf, dt, { w: S.giro, nivel: cl(S.agua, 0, 1) * 0.36, espuma: /lavar|molho/.test(e.n) && S.agua > 0.1 ? 0.8 : /enxaguar/.test(e.n) ? 0.25 : 0, secar: e.n === 'secar' });   /* [262ª] */
    if (P.agitador) P.agitador.rotation.y = osc ? osc * Math.sin(TAU * 1.1 * t) : P.agitador.rotation.y * (1 - Math.min(1, dt * 3));
    if (P.agua && !(front && R.tf)) { P.agua.visible = S.agua > 0.01; if (front) { P.agua.scale.y = Math.max(0.01, S.agua); } else if (R.aguaVol363) { P.agua.position.y = R.aguaY0; P.agua.scale.y = Math.max(0.001, S.agua * (R.aguaH || 0.5)); } else P.agua.position.y = R.aguaY0 + S.agua * (R.aguaH || 0.5); }
    if (P.roupas) { if (!front) P.roupas.rotation.y = (P.agitador ? P.agitador.rotation.y * 0.6 : 0) + (cesto ? cesto.rotation.y : 0); }
    /* vibração na centrifugação */
    const vib = rodando && e.n === 'centrifugar' ? Math.min(1, Math.abs(S.giro) / 18) * 0.004 : 0; R.g.position.x = R.base.x + (vib ? (Math.random() - 0.5) * vib : 0); R.g.position.z = R.base.z + (vib ? (Math.random() - 0.5) * vib : 0);
    /* botão: mecânico = relógio (passos de 6°); digital = seletor de programa */
    if (P.botao) { if (mec) P.botao.rotation.z = -(S.estado === 'parada' ? (MARCAS[c.programa] || MARCAS.normal)[1] : S.angVis) * Math.PI / 180; else { const ks = Object.keys(programasDe(o)); P.botao.rotation.z = -ks.indexOf(c.programa) / ks.length * TAU * 0.85; } }
    /* display */
    if (P.display && (!R._td || t - R._td > 0.25)) { R._td = t; const D = telaCanvas(R, 'display', 192, 72); if (D) { const g = D.g; g.fillStyle = '#05070a'; g.fillRect(0, 0, 192, 72);
      const ligada = S.estado !== 'parada' || R.est.mexeu; g.fillStyle = S.estado === 'fim' ? '#22c55e' : '#38bdf8'; g.font = 'bold 34px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (ligada) { const r = Math.ceil(e.rest || 0); g.fillText(S.estado === 'fim' ? 'End' : Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'), 96, 28); g.font = '13px system-ui'; g.fillStyle = '#e2e8f0'; g.fillText((S.estado === 'pausada' ? '⏸ ' : '') + (NOME_ET[e.n] || e.n).replace(/^\S+ /, '') + (front ? ' · ' + (c.temp === 'fria' ? 'fria' : c.temp + '°') + ' · ' + c.rpm : ''), 96, 58); }
      D.tx.needsUpdate = true; } }
  }
  function aguaTampa(R) { /* nada: posição base da água guardada no depois */ }
  /* ---- [360ª] peças internas: "As partes internas da máquina devem ser feitas, motor, placa de circuito, tambor. Deve ser possível montar e
     desmontar a máquina, poder retirar a carcaça e ela continuar funcionando (todas as máquinas)." ---- */
  function chassi(P, K, W, D, H) {   /* armação de cantoneira que segura tudo quando a carcaça sai */
    const a = K.metal(0x8a8f96, 0.4), t = 0.025; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => P.caixa(t, H, t, x * (W / 2 - t / 2), H / 2, z * (D / 2 - t / 2), a));
    [0.04, H - t / 2].forEach((y) => { [-1, 1].forEach((z) => P.caixa(W, t, t, 0, y, z * (D / 2 - t / 2), a)); [-1, 1].forEach((x) => P.caixa(t, t, D, x * (W / 2 - t / 2), y, 0, a)); });
  }
  function placaCircuito(P, K, x, y, z, w, h) {
    const pcb = K.textura('pcb360', (g, cw, ch) => { g.fillStyle = '#1f6f43'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#d4b45a'; g.lineWidth = 1.5; for (let i = 0; i < 40; i++) { g.beginPath(); let px = Math.random() * cw, py = Math.random() * ch; g.moveTo(px, py); for (let k = 0; k < 3; k++) { if (k % 2) px += (Math.random() - 0.5) * 60; else py += (Math.random() - 0.5) * 40; g.lineTo(px, py); } g.stroke(); } }, 256, 128, { roughness: 0.5 });
    P.caixa(w, Math.max(0.04, h), 0.003, x, y, z, pcb);
    for (let i = 0; i < 6; i++) P.caixa(0.018, 0.012, 0.008, x - w / 2 + 0.03 + i * (w - 0.06) / 5, y + (i % 2 ? 0.015 : -0.012), z + 0.005, K.plastico(0x111111, 0.6));   /* chips e relés */
    P.cil(0.008, 0.008, 0.02, x + w / 2 - 0.03, y, z + 0.012, K.plastico(0x2563eb), { rx: Math.PI / 2, seg: 10 }); P.cil(0.006, 0.006, 0.016, x + w / 2 - 0.055, y + 0.01, z + 0.01, K.plastico(0x111111), { rx: Math.PI / 2, seg: 10 });   /* capacitores */
  }
  function internasSup(P, c, W, D, r, zc, hB, semC) {
    const K = c.K, tq = K.plastico(0xd1d5db, 0.5), mt = K.pintado(0x4b5563), cobre = K.metal(0xb87333, 0.35);
    P.cil(r + 0.025, r + 0.025, hB - 0.26, 0, 0.12 + (hB - 0.26) / 2, zc, tq, { seg: 28, aberto: true });   /* tanque (cuba externa, fixa) */
    P.cil(r + 0.025, r + 0.025, 0.01, 0, 0.12, zc, tq, { seg: 28 });
    P.cilDeitado(0.06, 0.13, 'x', W * 0.22, 0.17 - 0.06, zc - 0.04, mt, { seg: 16 }); P.cilDeitado(0.062, 0.02, 'x', W * 0.22 - 0.065, 0.11, zc - 0.04, cobre, { seg: 16 });   /* motor (com o enrolamento de cobre aparecendo) */
    P.cil(0.025, 0.025, 0.02, W * 0.22 + 0.07, 0.11, zc - 0.04, K.metal(0x9ca3af), { rz: Math.PI / 2, seg: 14 }); P.cil(0.07, 0.07, 0.015, 0, 0.105, zc, K.metal(0x9ca3af), { seg: 24 });   /* polias */
    P.tubo([[W * 0.22 + 0.07, 0.105, zc - 0.04 - 0.025], [0, 0.105, zc - 0.07], [-0.07, 0.105, zc], [0, 0.105, zc + 0.07], [W * 0.22 + 0.07, 0.105, zc - 0.04 + 0.025]], 0.004, K.borracha(), { curvo: true });   /* correia */
    P.caixa(0.08, 0.06, 0.05, -W * 0.25, 0.1, -D / 2 + 0.08, K.plastico(0x374151));   /* bomba de drenagem */
    [[-0.08, 0xbfdbfe], [0.08, 0x9ca3af]].forEach(([x, cor]) => P.tubo([[x, hB - 0.1, -D / 2 + 0.04], [x, hB - 0.1, -D / 2 - 0.05], [x, 0.3, -D / 2 - 0.08]], 0.009, K.plastico(cor, 0.6), { curvo: true }));   /* mangueiras de entrada e saída */
    if (semC) [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, z]) => P.tubo([[x * (W / 2 - 0.03), hB - 0.05, z * (D / 2 - 0.03)], [x * (r + 0.02) * 0.7, 0.3, zc + z * (r + 0.02) * 0.7]], 0.004, K.metal(0xc0c4c8, 0.3)));   /* varões de suspensão */
  }
  function internasFront(P, c, W, D, H, yc, rT, prof) {
    const K = c.K, mt = K.pintado(0x4b5563), cobre = K.metal(0xb87333, 0.35), zT = D / 2 - 0.09 - prof / 2;
    P.cilDeitado(0.055, 0.14, 'x', W * 0.15, 0.1, zT, mt, { seg: 16 }); P.cilDeitado(0.057, 0.02, 'x', W * 0.15 - 0.075, 0.1, zT, cobre, { seg: 16 });   /* motor embaixo do tambor */
    P.cil(rT * 0.9, rT * 0.9, 0.012, 0, yc, zT - prof / 2 - 0.02, K.metal(0x9ca3af), { rx: Math.PI / 2, seg: 32 }); P.tubo([[W * 0.15 + 0.07, 0.1, zT - prof / 2 - 0.02], [0, yc - rT * 0.9, zT - prof / 2 - 0.02]], 0.004, K.borracha());   /* polia grande e correia */
    [-1, 1].forEach((k) => P.cil(0.014, 0.014, yc - rT - 0.05, k * W * 0.22, (yc - rT - 0.05) / 2 + 0.03, zT, K.metal(0x6b7280), { seg: 10 }));   /* amortecedores */
    P.caixa(W * 0.6, 0.09, 0.15, 0, H - 0.17, zT, K.textura('contrapeso360', (g, w, h) => { g.fillStyle = '#9a9a92'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(60,60,55,.3)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 64, 64, { roughness: 0.95 }));   /* contrapeso de concreto */
    placaCircuito(P, K, 0.02, H - 0.07, D / 2 - 0.05, 0.25, 0.07);
  }
  /* ---- 3D da lavadora ---- */
  function lavSuperior(P, c, opc) {
    const K = c.K, W = c.W, D = c.D, H = c.H, br = K.pintado(c.cor || 0xf4f4f5), inox = K.metal(0xd4d4d8, 0.3), cinza = K.plastico(0x9ca3af, 0.5), hC = opc.tanq ? 0 : 0.16;
    const hB = H - hC, r = Math.min(W, D) * 0.36, zc = opc.tanq ? 0 : 0.04, semC = !!(c.obj && c.obj.semCarcaca360);   /* [360ª] sem a carcaça: funciona igual, com as peças à mostra */
    /* corpo com boca aberta em cima (4 paredes + fundo + aro) */
    if (!semC) { P.caixa(W, hB - 0.04, 0.03, 0, (hB - 0.04) / 2, D / 2 - 0.015, br, { r: 0.01, tinta: true }); P.caixa(W, hB - 0.04, 0.03, 0, (hB - 0.04) / 2, -D / 2 + 0.015, br, { tinta: true });
    P.caixa(0.03, hB - 0.04, D, W / 2 - 0.015, (hB - 0.04) / 2, 0, br, { tinta: true }); P.caixa(0.03, hB - 0.04, D, -W / 2 + 0.015, (hB - 0.04) / 2, 0, br, { tinta: true }); }
    else chassi(P, K, W, D, hB - 0.02);
    internasSup(P, c, W, D, r, zc, hB, semC);
    P.caixa(W - 0.04, 0.06, D - 0.04, 0, 0.05, 0, K.plastico(0x4b5563)); [-1, 1].forEach((kx) => [-1, 1].forEach((kz) => P.cil(0.025, 0.03, 0.04, kx * (W / 2 - 0.06), 0.02, kz * (D / 2 - 0.06), K.borracha(), { seg: 10 })));
    const yT = hB - 0.02, ab = r * 2 + 0.04; if (!semC) { P.caixa(W, 0.04, (D - ab) / 2 + zc, 0, yT, D / 2 - ((D - ab) / 2 + zc) / 2, br, { tinta: true }); P.caixa(W, 0.04, (D - ab) / 2 - zc, 0, yT, -D / 2 + ((D - ab) / 2 - zc) / 2, br, { tinta: true });
    P.caixa((W - ab) / 2, 0.04, ab, W / 2 - (W - ab) / 4, yT, zc, br, { tinta: true }); P.caixa((W - ab) / 2, 0.04, ab, -W / 2 + (W - ab) / 4, yT, zc, br, { tinta: true }); }
    /* [360ª] "verifique se aquela roda mais em cima próximo (ou dentro) da tampa era para ser ali mesmo" — é o ARO da boca do cesto (o
       acabamento de plástico da abertura), mas estava 2 cm acima do tampo, na mesma altura da tampa: a tampa fechada atravessava o anel.
       Agora ele fica rente ao tampo (meio embutido) e mais fino; a tampa fecha por cima dele. */
    if (!semC) P.toro(r + 0.01, 0.007, 0, yT + 0.006, zc, cinza, { rx: Math.PI / 2, seg: 32, segT: 6 });
    /* cesto inox (gira na centrifugação) com furos, agitador e roupas */
    const hc = hB - 0.24;
    P.sub(0, 0.14, zc, { parte: 'cesto' }, (Q) => { Q.cil(r, r, hc, 0, hc / 2, 0, K.textura('cesto_furos', (g, w, h) => { g.fillStyle = '#c7cbd1'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b6068'; for (let y = 6; y < h; y += 12) for (let x = (y / 12 % 2) * 6 + 3; x < w; x += 12) { g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); } }, 256, 128), { seg: 28, aberto: true }); Q.cil(r, r, 0.01, 0, 0.005, 0, inox, { seg: 28 }); Q.toro(r, 0.012, 0, hc, 0, K.plastico(0x6b7280), { rx: Math.PI / 2, seg: 28, segT: 6 }); });
    P.sub(0, 0.15, zc, { parte: 'agitador' }, (Q) => { Q.cil(0.035, 0.07, hc * 0.7, 0, hc * 0.35, 0, K.plastico(0xe5e7eb), { seg: 14 }); for (let i = 0; i < 4; i++) Q.caixa(0.012, hc * 0.18, r * 0.75, 0, hc * 0.09, 0, K.plastico(0xe5e7eb), { ry: i * Math.PI / 4 }); });
    P.sub(0, 0.17, zc, { parte: 'roupas' }, (Q) => { [[0xdc2626, 0.1, 0.05], [0x2563eb, -0.09, 0.08], [0xfacc15, 0.02, -0.11], [0x16a34a, -0.06, -0.06]].forEach(([cor, x, z], i) => Q.esfera(0.06, x, 0.05 + i * 0.03, z, K.tecido ? K.tecido(cor) : K.plastico(cor, 0.9), { sy: 0.45, seg: 10, segV: 6 })); });
    /* [363ª E] "A água deve encher o tambor de acordo com o nível de água configurado" — a água era só um disco (a superfície) que subia; agora é
       um VOLUME (cilindro de 1 m escalado na altura do nível) que começa 2 mm acima do fundo do cesto (antes o disco nascia no mesmo plano do
       fundo de inox: z-fighting no fundo) */
    P.sub(0, 0.152, zc, { parte: 'agua' }, (Q) => { const gA = new Q.T.CylinderGeometry(r - 0.006, r - 0.006, 1, 28, 1, false); gA.translate(0, 0.5, 0); Q.add(gA, K.vidro(0x60a5fa, 0.4), 0, 0, 0, {}); });
    c._aguaY0 = 0.152; c._aguaH = hc - 0.02; c._aguaVol363 = true;
    /* tampa de vidro (dobradiça atrás) */
    const zt0 = -D / 2 + (opc.tanq ? 0.02 : 0.13), dl = D - (opc.tanq ? 0.04 : 0.15);
    P.sub(0, yT + 0.025, zt0, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'x', angulo: -1.35, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => { Q.caixa(W - 0.05, 0.02, dl, 0, 0, dl / 2, opc.tanq ? K.vidro(0xe0f2fe, 0.35) : K.vidro(0xcbd5e1, 0.22), { r: 0.01 }); Q.caixa(W - 0.04, 0.025, 0.05, 0, 0, dl - 0.025, br); Q.caixa(0.18, 0.02, 0.03, 0, 0.02, dl - 0.01, cinza); });
    if (!opc.tanq) {   /* console traseiro */
      if (!semC) P.caixa(W, hC, 0.13, 0, hB + hC / 2 - 0.02, -D / 2 + 0.065, br, { r: 0.02, tinta: true }); else P.caixa(W, 0.012, 0.13, 0, hB - 0.014, -D / 2 + 0.065, K.metal(0x9ca3af, 0.4));
      P.caixa(W - 0.02, hC - 0.03, 0.005, 0, hB + hC / 2 - 0.02, -D / 2 + 0.133, K.plastico(0xe2e8f0, 0.35));
      placaCircuito(P, K, 0, hB + hC / 2 - 0.02, -D / 2 + 0.07, 0.22, hC - 0.05);   /* [360ª] placa de controle atrás do painel */
      if (opc.mec) { P.add(new P.T.PlaneGeometry(0.16, 0.12), dialTex(K), W * 0.25, hB + hC / 2 - 0.02, -D / 2 + 0.137); P.sub(W * 0.25, hB + hC / 2 - 0.02, -D / 2 + 0.15, { parte: 'botao' }, (Q) => { Q.cil(0.035, 0.038, 0.035, 0, 0, 0, K.plastico(0xf1f5f9, 0.4), { rx: Math.PI / 2, seg: 20 }); Q.caixa(0.008, 0.05, 0.012, 0, 0.012, 0.018, K.plastico(0x334155)); Q.caixa(0.006, 0.012, 0.004, 0, 0.028, 0.02, K.pintado(0xdc2626)); }); P.cil(0.02, 0.02, 0.02, -W * 0.25, hB + hC / 2 - 0.02, -D / 2 + 0.145, K.plastico(0xf1f5f9), { rx: Math.PI / 2, seg: 14 }); P.add(new P.T.PlaneGeometry(0.16, 0.035), K.textura('nivel_mec', (g, w, h) => { g.fillStyle = '#e2e8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#334155'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NÍVEL DE ÁGUA', w / 2, h / 2); }, 256, 56), -W * 0.25, hB + hC / 2 + 0.04, -D / 2 + 0.137); }
      else { P.sub(0.02, hB + hC / 2 - 0.02, -D / 2 + 0.136, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.16, 0.06), K.tela(0x05070a), 0, 0, 0)); P.sub(-W * 0.3, hB + hC / 2 - 0.02, -D / 2 + 0.15, { parte: 'botao' }, (Q) => { Q.cil(0.03, 0.033, 0.03, 0, 0, 0, K.cromo(), { rx: Math.PI / 2, seg: 22 }); Q.caixa(0.005, 0.03, 0.008, 0, 0.012, 0.016, K.plastico(0x0ea5e9)); }); for (let i = 0; i < 4; i++) P.cil(0.011, 0.011, 0.01, W * 0.2 + i * 0.045, hB + hC / 2 - 0.035, -D / 2 + 0.14, K.plastico(0x94a3b8), { rx: Math.PI / 2, seg: 12 }); P.cil(0.016, 0.016, 0.012, W * 0.41, hB + hC / 2 - 0.02, -D / 2 + 0.14, K.plastico(0x16a34a), { rx: Math.PI / 2, seg: 14 }); }
    } else { P.add(new P.T.PlaneGeometry(0.15, 0.11), dialTex(K), 0, hB - 0.12, D / 2 + 0.002); P.sub(0, hB - 0.12, D / 2 + 0.02, { parte: 'botao' }, (Q) => { Q.cil(0.032, 0.035, 0.03, 0, 0, 0, K.plastico(0x0ea5e9, 0.4), { rx: Math.PI / 2, seg: 18 }); Q.caixa(0.007, 0.045, 0.01, 0, 0.01, 0.016, K.plastico(0xf8fafc)); }); }
    P.add(new P.T.PlaneGeometry(0.2, 0.04), K.textura('marca_lav_' + (opc.marca || 'Garça'), (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#334155'; g.font = 'bold 30px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opc.marca || 'Garça', w / 2, h / 2); }, 256, 52, { transparent: true }), 0, hB - 0.08 - (opc.tanq ? 0.12 : 0), D / 2 + 0.002);
  }
  function dialTex(K) {
    return K.textura('dial_lavadora', (g, w, h) => {
      g.fillStyle = '#f1f5f9'; g.fillRect(0, 0, w, h); const cx = w * 0.5, cy = h * 0.52, R = h * 0.42, cores = ['#0ea5e9', '#2563eb', '#16a34a', '#f59e0b', '#94a3b8'];
      DIAL.forEach((d, i) => { const a0 = (d.a0 - 90) * Math.PI / 180, a1 = (d.a1 - 90) * Math.PI / 180; g.strokeStyle = cores[i]; g.lineWidth = h * 0.08; g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke(); const am = ((d.a0 + d.a1) / 2 - 90) * Math.PI / 180; g.save(); g.translate(cx + Math.cos(am) * R * 0.66, cy + Math.sin(am) * R * 0.66); g.fillStyle = '#0f172a'; g.font = 'bold ' + Math.round(h * 0.055) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.n.slice(0, d.n === 'Centrifugação' ? 8 : 7), 0, 0); g.restore(); });
      for (let a = 0; a < 360; a += 6) { const r0 = R + h * 0.05, r1 = R + h * (a % 30 ? 0.075 : 0.1), aa = (a - 90) * Math.PI / 180; g.strokeStyle = '#475569'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(aa) * r0, cy + Math.sin(aa) * r0); g.lineTo(cx + Math.cos(aa) * r1, cy + Math.sin(aa) * r1); g.stroke(); }
      Object.keys(MARCAS).forEach((k) => { const a = (MARCAS[k][1] - 90) * Math.PI / 180; g.fillStyle = '#dc2626'; g.beginPath(); g.arc(cx + Math.cos(a) * (R + h * 0.03), cy + Math.sin(a) * (R + h * 0.03), h * 0.018, 0, TAU); g.fill(); });
    }, 256, 192);
  }
  function lavFrontal(P, c, opc) {
    /* [262ª] gabinete OCO com boca redonda (TamborFrontal): o tambor de verdade gira atrás do vidro convexo da porta; antes o corpo era uma
       caixa maciça com um disco preto no mesmo plano da frente (z-fighting) e o tambor ficava escondido dentro dela */
    const K = c.K, W = c.W, D = c.D, H = c.H, br = K.pintado(c.cor || (opc.inox ? 0x9ca3af : 0xf4f4f5)), yc = H * 0.44, rp = W * 0.27, rT = Math.min(W / 2 - 0.045, yc - 0.1), prof = Math.min(D - 0.24, 0.38), TF = window.TamborFrontal;
    const semC = !!(c.obj && c.obj.semCarcaca360);   /* [360ª] */
    if (TF && !semC) TF.corpo(P, K, { T: P.T, W, H, D, yc, r: rp, mat: br, rTambor: rT, cuba: prof });
    else if (semC) { chassi(P, K, W, D, H - 0.01); P.add(new P.T.CylinderGeometry(rT + 0.03, rT + 0.03, prof + 0.04, 32, 1, true), K.metal(0xb8bcc2, 0.35), 0, yc, D / 2 - 0.1 - prof / 2, { rx: Math.PI / 2 }); P.add(new P.T.CircleGeometry(rT + 0.03, 32), K.metal(0xb8bcc2, 0.35), 0, yc, D / 2 - 0.12 - prof, {}); P.add(new P.T.CircleGeometry(rT + 0.03, 32), K.metal(0xb8bcc2, 0.35), 0, yc, D / 2 - 0.121 - prof, { ry: Math.PI });   /* [363ª E] tanque aberto na frente (a gaxeta) e com o fundo 2 cm atrás do fundo do tambor: antes o fundo dos dois ficava no mesmo plano (z-fighting) e a tampa da frente fechava a vista do tambor */ P.toro(rp + 0.006, 0.022, 0, yc, D / 2 - 0.004, K.borracha(), { seg: 36, segT: 8 }); P.caixa(W, 0.1, 0.012, 0, H - 0.07, D / 2 + 0.006 - 0.0, K.plastico(0x9ca3af, 0.4)); }
    else P.caixa(W, H - 0.02, D - 0.02, 0, (H - 0.02) / 2 + 0.01, -0.01, br, { r: 0.02, tinta: true });
    c._tf = { yc, rT, prof, z: D / 2, secadora: !!opc.secadora };
    internasFront(P, c, W, D, H, yc, rT, prof);
    [-1, 1].forEach((kx) => [-1, 1].forEach((kz) => P.cil(0.025, 0.03, 0.03, kx * (W / 2 - 0.06), 0.012, kz * (D / 2 - 0.06), K.borracha(), { seg: 10 })));
    /* porta redonda (dobradiça à esquerda): aro + vidro convexo, fora do plano do painel */
    P.sub(-rp - 0.04, yc, D / 2 + 0.004, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'y', angulo: -1.75, rotulos: ['abrir a porta', 'fechar a porta'] } }, (Q) => { if (TF) TF.porta(Q, K, rp, { inox: opc.inox, dx: rp + 0.04 }); else Q.toro(rp, 0.035, rp + 0.04, 0, 0.02, K.plastico(0xe5e7eb, 0.35), { seg: 36, segT: 10 }); });
    /* painel: gaveta de sabão, seletor, display e botões (camadas separadas por ≥ 4 mm) */
    const yp = H - 0.07; P.caixa(W - 0.02, 0.1, 0.012, 0, yp, D / 2 + 0.006, K.plastico(opc.inox ? 0x1f2937 : 0xf8fafc, 0.35));
    if (!opc.secadora) P.sub(-W * 0.3, yp, D / 2 - 0.1, { movel: { chave: 'gaveta:0', tipo: 'gaveta', curso: [0, 0, 0.18], rotulos: ['abrir a gaveta de sabão', 'fechar a gaveta de sabão'] } }, (Q) => { Q.caixa(W * 0.3, 0.07, 0.22, 0, 0, 0, K.plastico(0xe5e7eb)); Q.caixa(W * 0.3, 0.08, 0.012, 0, 0, 0.123, K.plastico(0xf8fafc)); });
    P.sub(0.02, yp, D / 2 + 0.03, { parte: 'botao' }, (Q) => { Q.cil(0.035, 0.038, 0.03, 0, 0, 0, K.cromo(), { rx: Math.PI / 2, seg: 24 }); Q.caixa(0.006, 0.03, 0.008, 0, 0.015, 0.016, K.plastico(0x0ea5e9)); });
    P.sub(W * 0.27, yp, D / 2 + 0.017, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.16, 0.06), K.tela(0x05070a), 0, 0, 0));
    for (let i = 0; i < 3; i++) P.cil(0.009, 0.009, 0.01, W * 0.17 + i * 0.05, yp - 0.035, D / 2 + 0.016, K.plastico(0x94a3b8), { rx: Math.PI / 2, seg: 10 });
  }
  const MOD_LAV = {
    superior_digital: { rotulo: 'Carga superior 13 kg — painel digital, 12 programas, 4 níveis (106 × 63 × 71 cm)', w: 0.63, d: 0.71, h: 1.06, build: (P, c) => lavSuperior(P, c, { mec: false, marca: 'Garça' }), depois: lavDepois },
    superior_mecanica: { rotulo: 'Carga superior 11 kg — botão giratório mecânico (timer de cames) (98 × 60 × 66 cm)', w: 0.6, d: 0.66, h: 0.98, build: (P, c) => lavSuperior(P, c, { mec: true, marca: 'Garça Clássica' }), depois: lavDepois },
    frontal: { rotulo: 'Abertura frontal 11 kg, 1200 rpm — seletor + display (85 × 60 × 63 cm)', w: 0.6, d: 0.63, h: 0.85, build: (P, c) => lavFrontal(P, c, { inox: false }), depois: lavDepois },
    lava_seca: { rotulo: 'Lava e seca 11/7 kg frontal, inox (85 × 60 × 65 cm)', w: 0.6, d: 0.65, h: 0.85, build: (P, c) => lavFrontal(P, c, { inox: true }), depois: lavDepois },
    tanquinho: { rotulo: 'Tanquinho semiautomático 10 kg — timer mecânico (95 × 52 × 55 cm)', w: 0.52, d: 0.55, h: 0.95, build: (P, c) => lavSuperior(P, c, { mec: true, tanq: true, marca: 'Tanquinho' }), depois: lavDepois },
  };
  function lavDepois(g, c) {
    depois(g, c); const R = RT.get(c.obj.id); if (!R) return; R.aguaY0 = c._aguaY0 != null ? c._aguaY0 : 0.15; R.aguaH = c._aguaH || 0.5; R.aguaVol363 = !!c._aguaVol363; if (R.P.agua) R.P.agua.visible = false;
    /* cesto/tambor são cilindros abertos: vistos por dentro (pela boca ou pelo vidro da porta) precisam das duas faces */
    [R.P.cesto, R.P.tambor].forEach((pt) => { if (pt) pt.traverse((x) => { if (x.isMesh && x.material && !x.material._dupla) { x.material = x.material.clone(); x.material.side = c.T.DoubleSide; x.material._dupla = true; } }); });
    /* [262ª] tambor de verdade (frontal / lava e seca / secadora): partes vivas no centro da boca */
    if (c._tf && window.TamborFrontal) { if (R.tf) TamborFrontal.descartar(R.tf); const tf = TamborFrontal.partes(c.T, { r: c._tf.rT, prof: c._tf.prof, secadora: c._tf.secadora, semente: (c.obj.id || '').length }); tf.g.position.set(0, c._tf.yc, c._tf.z); g.add(tf.g); R.tf = tf; }
  }
  function htmlLav(o) {
    const c = cfgLav(o), R = RT.get(o.id), S = R ? estLav(R) : { estado: 'parada' }, e = R && R.est.etapa, ps = programasDe(o), mec = ehMec(o), front = ehFront(o);
    return '<div class="map-panel-section eletroLav"><div class="map-panel-section-title">🧺 ' + esc(o.nome || 'Máquina de lavar') + (mec ? ' — timer mecânico' : ' — controle eletrônico') + '</div>'
      + '<label class="map-panel-field"><span>Programa' + (mec ? ' (marca no botão)' : '') + '</span><select data-lk="programa">' + Object.keys(ps).map((k) => '<option value="' + k + '"' + (k === c.programa ? ' selected' : '') + '>' + esc(ps[k].rot) + '</option>').join('') + '</select></label>'
      + (front ? '<label class="map-panel-field"><span>Temperatura</span><select data-lk="temp">' + ['fria', '20', '30', '40', '60', '90'].map((v) => '<option value="' + v + '"' + (String(c.temp) === v ? ' selected' : '') + '>' + (v === 'fria' ? 'Fria' : v + ' °C') + '</option>').join('') + '</select></label><label class="map-panel-field"><span>Centrifugação</span><select data-lk="rpm">' + [400, 800, 1000, 1200].map((v) => '<option value="' + v + '"' + (+c.rpm === v ? ' selected' : '') + '>' + v + ' rpm</option>').join('') + '</select></label>'
        : '<label class="map-panel-field"><span>Nível de água</span><select data-lk="nivel">' + Object.keys(NIVEIS).map((k) => '<option value="' + k + '"' + (k === c.nivel ? ' selected' : '') + '>' + NIVEIS[k][0] + '</option>').join('') + '</select></label>')
      + '<label class="map-panel-field"><span>Velocidade da simulação</span><select data-lvel>' + [[1, 'Tempo real'], [10, '10×'], [60, '60× (1 min/s)'], [300, '300×']].map(([v, t]) => '<option value="' + v + '"' + (LAV.vel === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<div data-lst style="font-size:12px;margin:4px 0">' + statusLav(o) + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-sm btn-primary" data-la="ini">▶ Iniciar / continuar</button><button type="button" class="btn btn-sm" data-la="pau">⏸ Pausar</button><button type="button" class="btn btn-sm" data-la="can">⏹ Cancelar</button><button type="button" class="btn btn-sm" data-la360="jan" title="Janela flutuante com o painel da máquina (mirando o painel no 3D, E também abre)">🪟 Painel da máquina</button></div>'
      + '<div style="margin-top:4px;font-size:12px;display:flex;flex-direction:column;gap:2px"><label><input type="checkbox" data-lo360="semEnergiaOk360"' + (o.semEnergiaOk360 !== false ? ' checked' : '') + '> Funciona sem energia elétrica ligada</label><label><input type="checkbox" data-lo360="semAguaOk360"' + (o.semAguaOk360 !== false ? ' checked' : '') + '> Funciona sem água ligada</label><label title="Tira a carcaça (laterais, tampo, frente): aparecem o tanque, o cesto/tambor, o motor, a correia, a placa de controle, a bomba e as mangueiras — e a máquina continua funcionando"><input type="checkbox" data-lo360="semCarcaca360"' + (o.semCarcaca360 ? ' checked' : '') + '> 🔧 Desmontada: sem a carcaça (ver as peças por dentro)</label></div></div>';
  }
  function statusLav(o) {
    const R = RT.get(o.id); if (!R) return 'Abra o "Ver em 3D" para ver a máquina funcionando.'; const S = estLav(R), e = R.est.etapa || etapaLav(o, S), c = cfgLav(o);
    const rest = Math.ceil(e.rest || 0); return '<b>' + ({ parada: '⏹ Parada', lavando: '▶ Lavando', pausada: '⏸ Pausada', fim: '✅ Terminou' }[S.estado]) + '</b>' + (S.estado === 'lavando' || S.estado === 'pausada' ? ' · ' + (NOME_ET[e.n] || e.n) + ' · faltam ' + Math.floor(rest / 60) + 'h' + String(rest % 60).padStart(2, '0') : '') + (ehMec(o) ? '<br>⏱️ Botão em ' + Math.round(S.estado === 'parada' ? (MARCAS[c.programa] || MARCAS.normal)[1] : S.angVis) + '° (' + ((DIAL.find((d) => (S.estado === 'parada' ? (MARCAS[c.programa] || MARCAS.normal)[1] : S.ang) >= d.a0 && (S.estado === 'parada' ? (MARCAS[c.programa] || MARCAS.normal)[1] : S.ang) < d.a1) || DIAL[4]).n) + ') — gira sozinho 6° por passo' : '') + ' · 💧 ' + Math.round(S.agua * 100) + ' %';
  }
  function wireLav(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.eletroLav ' + s); if (!q('[data-la]')) return;
    panel.querySelectorAll('.eletroLav [data-lk]').forEach((el) => el.addEventListener('change', () => { const v = Object.assign({}, obj.lavadora || {}); v[el.dataset.lk] = el.dataset.lk === 'rpm' ? +el.value : el.value; obj.lavadora = v; salvar({ lavadora: v }); const R = RT.get(obj.id); if (R) R.est.mexeu = true; }));
    q('[data-lvel]').addEventListener('change', (e) => { LAV.vel = +e.target.value || 1; try { MapConfig.set({ lavadoraVel360: LAV.vel }); } catch (er) { /* ignora */ } });
    panel.querySelectorAll('.eletroLav [data-lo360]').forEach((el) => el.addEventListener('change', () => { const k = el.dataset.lo360; salvar({ [k]: k === 'semCarcaca360' ? (el.checked || undefined) : (el.checked ? undefined : false) }); }));
    panel.querySelector('.eletroLav [data-la360="jan"]')?.addEventListener('click', () => janelaLav(obj));
    panel.querySelectorAll('.eletroLav [data-la]').forEach((b) => b.addEventListener('click', () => { const R = RT.get(obj.id); if (!R) { toast('Abra o "Ver em 3D" para ligar a máquina.'); return; } ({ ini: iniciarLav, pau: pausarLav, can: cancelarLav })[b.dataset.la](R); const st = q('[data-lst]'); if (st) st.innerHTML = statusLav(obj); }));
    const t = setInterval(() => { const st = q('[data-lst]'); if (!st || !st.isConnected) { clearInterval(t); return; } st.innerHTML = statusLav(obj); }, 700);
  }
  /* [360ª] "Para os objetos máquina de lavar, deve aparecer uma janela flutuante com botão de fechar representado o painel da máquina para
     controlar e mudar os programas." — janela arrastável: visor (tempo, etapa), programas, nível/temperatura/rotação, ▶ ⏸ ⏹ e velocidade. */
  function janelaLav(o) {
    let j = document.querySelector('.lav360-jan[data-id="' + o.id + '"]'); if (j) { j.remove(); }
    j = document.createElement('div'); j.className = 'lav360-jan'; j.dataset.id = o.id;
    j.style.cssText = 'position:fixed;right:24px;top:90px;z-index:9500;width:300px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui;user-select:none';
    const vivo = () => { const m = (V3() && V3()._map) || (window.MapView && MapView._map); return ((m && m.objects) || []).find((x) => x.id === o.id) || o; };
    const desenhar = () => { const ob = vivo(), c = cfgLav(ob), ps = programasDe(ob), R = garantirRT(ob), S = R ? estLav(R) : { estado: 'parada' }, e = R && R.est.etapa || { n: S.estado, rest: 0 }, r = Math.ceil(e.rest || 0), front = ehFront(ob);
      j.innerHTML = '<div data-arr style="display:flex;align-items:center;gap:6px;padding:6px 10px;background:#1e293b;border-radius:12px 12px 0 0;cursor:move"><b style="flex:1">🧺 ' + esc(ob.nome || 'Máquina de lavar') + '</b><button type="button" data-x style="background:#b91c1c;color:#fff;border:0;border-radius:6px;padding:2px 9px;cursor:pointer" title="Fechar">✕</button></div>'
        + '<div style="margin:8px 10px;padding:8px;border-radius:8px;background:#05070a;font-family:ui-monospace,monospace;text-align:center"><div style="font-size:28px;color:' + (S.estado === 'fim' ? '#22c55e' : '#38bdf8') + '">' + (S.estado === 'fim' ? 'End' : S.estado === 'parada' ? '--:--' : Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0')) + '</div><div style="font-size:12px;color:#cbd5e1">' + ({ parada: 'Parada', lavando: 'Lavando', pausada: '⏸ Pausada', fim: 'Terminou' }[S.estado] || S.estado) + (S.estado === 'lavando' || S.estado === 'pausada' ? ' · ' + (NOME_ET[e.n] || e.n) : '') + '</div></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 10px">' + Object.keys(ps).map((k) => '<button type="button" data-pr="' + k + '" style="padding:4px;border-radius:6px;border:1px solid #334155;background:' + (k === c.programa ? '#0ea5e9' : '#1e293b') + ';color:#e2e8f0;cursor:pointer;font-size:11.5px">' + esc(ps[k].rot) + '</button>').join('') + '</div>'
        + '<div style="display:flex;gap:6px;margin:8px 10px;flex-wrap:wrap">' + (front ? '<select data-k="temp">' + ['fria', '20', '30', '40', '60', '90'].map((v) => '<option value="' + v + '"' + (String(c.temp) === v ? ' selected' : '') + '>' + (v === 'fria' ? 'Fria' : v + ' °C') + '</option>').join('') + '</select><select data-k="rpm">' + [400, 800, 1000, 1200].map((v) => '<option value="' + v + '"' + (+c.rpm === v ? ' selected' : '') + '>' + v + ' rpm</option>').join('') + '</select>' : '<select data-k="nivel">' + Object.keys(NIVEIS).map((k) => '<option value="' + k + '"' + (k === c.nivel ? ' selected' : '') + '>' + NIVEIS[k][0] + '</option>').join('') + '</select>')
        + '<select data-vel>' + [[1, 'Tempo real'], [10, '10×'], [60, '60×'], [300, '300×']].map(([v, t]) => '<option value="' + v + '"' + (LAV.vel === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>'
        + '<div style="display:flex;gap:6px;margin:0 10px 10px"><button type="button" data-a="ini" style="flex:1;padding:6px;border-radius:8px;border:0;background:#16a34a;color:#fff;cursor:pointer">▶ Iniciar</button><button type="button" data-a="pau" style="flex:1;padding:6px;border-radius:8px;border:0;background:#ca8a04;color:#fff;cursor:pointer">⏸</button><button type="button" data-a="can" style="flex:1;padding:6px;border-radius:8px;border:0;background:#475569;color:#fff;cursor:pointer">⏹</button></div>'; };
    desenhar(); document.body.appendChild(j);
    j.addEventListener('pointerdown', (e) => { e.stopPropagation(); const h = e.target.closest('[data-arr]'); if (!h || e.target.closest('[data-x]')) return; const r = j.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; const mv = (ev) => { j.style.left = (ev.clientX - ox) + 'px'; j.style.top = (ev.clientY - oy) + 'px'; j.style.right = 'auto'; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    j.addEventListener('keydown', (e) => e.stopPropagation());
    j.addEventListener('click', (e) => { e.stopPropagation(); const ob = vivo();
      if (e.target.closest('[data-x]')) { clearInterval(j._t); j.remove(); return; }
      const pr = e.target.closest('[data-pr]'); if (pr) { const v = Object.assign({}, ob.lavadora || {}, { programa: pr.dataset.pr }); gravar(ob.id, { lavadora: v }); const R = garantirRT(ob); if (R) R.est.mexeu = true; clique(ob.id); setTimeout(desenhar, 60); return; }
      const a = e.target.closest('[data-a]'); if (a) { const R = garantirRT(ob); if (!R) { toast('Abra o "Ver em 3D" para ligar a máquina.'); return; } ({ ini: iniciarLav, pau: pausarLav, can: cancelarLav })[a.dataset.a](R); setTimeout(desenhar, 60); } });
    j.addEventListener('change', (e) => { const ob = vivo(); if (e.target.dataset.vel != null) { LAV.vel = +e.target.value || 1; try { MapConfig.set({ lavadoraVel360: LAV.vel }); } catch (er) { /* ignora */ } return; } const k = e.target.dataset.k; if (!k) return; const v = Object.assign({}, ob.lavadora || {}); v[k] = k === 'rpm' ? +e.target.value : e.target.value; gravar(ob.id, { lavadora: v }); setTimeout(desenhar, 60); });
    j._t = setInterval(() => { if (!j.isConnected) { clearInterval(j._t); return; } if (!j.contains(document.activeElement)) desenhar(); }, 1000);
    return j;
  }
  reg('maquina-lavar', 'Máquina de lavar roupas', 'superior_digital', MOD_LAV, { painelExtra: htmlLav, wireExtra: wireLav, icone: '🧺' }, { color: 0xf4f4f5 }, '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M8 5h3"/>');

  // ═════════════════════════════════════ FOGÃO ═════════════════════════════════════
  const NIV_F = ['apagada', 'alta', 'média', 'baixa'];
  function bocasDe(md) {
    if (md === 'piso_5') return [[-0.2, -0.12, 1], [0.2, -0.12, 1], [-0.2, 0.13, 1], [0.2, 0.13, 1], [0, 0, 1.45]];
    if (md === 'industrial_2') return [[-0.15, 0, 1.5], [0.15, 0, 1.5]];
    if (md === 'cooktop_inducao') return [[-0.14, -0.11, 1.1], [0.14, -0.11, 0.9], [-0.14, 0.11, 0.9], [0.14, 0.11, 1.1]];
    if (md === 'cooktop_4') return [[-0.13, -0.11, 1], [0.13, -0.11, 0.9], [-0.13, 0.11, 0.9], [0.13, 0.11, 1.1]];
    return [[-0.11, -0.13, 0.9], [0.11, -0.13, 1], [-0.11, 0.13, 1], [0.11, 0.13, 0.9]];
  }
  function chama(Q, K, r) { const cor = K.emissor ? K.emissor(0x3b82f6, 2.2) : K.plastico(0x3b82f6); const am = K.emissor ? K.emissor(0xf59e0b, 1.6) : K.plastico(0xf59e0b); for (let i = 0; i < 14; i++) { const a = i * TAU / 14; Q.add(new Q.T.ConeGeometry(0.006 * r, 0.03 * r, 5), i % 7 === 0 ? am : cor, Math.cos(a) * 0.042 * r, 0.015 * r, Math.sin(a) * 0.042 * r, { rz: -Math.cos(a) * 0.5, rx: Math.sin(a) * 0.5 }); } }
  function fogaoGas(P, c, opc) {
    const K = c.K, W = c.W, D = c.D, H = c.H, md = opc.md, inox = K.metal(0xc8ccd2, 0.28), br = opc.inox ? inox : K.pintado(c.cor || 0xf8fafc), preto = K.plastico(0x111827, 0.4), ferro = K.metal(0x1f2937, 0.7);
    const yTop = opc.cooktop ? H : H - 0.02, piso = !opc.cooktop && !opc.industrial;
    /* [378ª] o fogão de piso era um bloco maciço: a porta do forno abria e mostrava a frente branca do bloco. Agora é uma caixa oca — laterais, fundo, base e
       o painel dos botões — com o forno esmaltado de escuro por dentro, as grades de lado a lado, a luz e o queimador à vista */
    if (piso) {
      const ho = H - 0.32, y0 = 0.09, yTf = y0 + ho, esm = K.plastico(0x0f172a, 0.8), br1 = { r: 0.008, tinta: true }; [-1, 1].forEach((s) => { P.caixa(0.02, H - 0.06, D, s * (W / 2 - 0.01), (H - 0.06) / 2 + 0.03, 0, br, br1); P.caixa(0.003, ho, D - 0.03, s * (W / 2 - 0.0215), y0 + ho / 2, -0.005, esm, { semArred: true }); });
      P.caixa(W - 0.04, H - 0.06, 0.02, 0, (H - 0.06) / 2 + 0.03, -D / 2 + 0.01, br, { tinta: true }); P.caixa(W - 0.04, y0 - 0.03, D - 0.01, 0, (y0 + 0.03) / 2, 0.005, br, { tinta: true }); P.caixa(W - 0.04, H - 0.03 - yTf, D - 0.002, 0, (H - 0.03 + yTf) / 2, 0.001, br, { tinta: true });
      P.caixa(W - 0.043, 0.003, D - 0.03, 0, y0 + 0.0015, -0.005, esm, { semArred: true }); P.caixa(W - 0.043, 0.003, D - 0.03, 0, yTf - 0.0015, -0.005, esm, { semArred: true });
       [-1, 1].forEach((kx) => [-1, 1].forEach((kz) => P.cil(0.02, 0.025, 0.03, kx * (W / 2 - 0.04), 0.015, kz * (D / 2 - 0.05), preto, { seg: 10 }))); P.caixa(W, 0.02, D, 0, yTop - 0.01, 0, opc.vidro ? K.vidro(0x111827, 0.85) : inox); P.caixa(W, 0.07, 0.015, 0, yTop + 0.035, -D / 2 + 0.008, inox); }
    else if (opc.industrial) { [-1, 1].forEach((kx) => [-1, 1].forEach((kz) => P.caixa(0.035, H - 0.06, 0.035, kx * (W / 2 - 0.03), (H - 0.06) / 2, kz * (D / 2 - 0.03), ferro))); P.caixa(W, 0.04, D, 0, H - 0.04, 0, ferro); P.caixa(W, 0.02, D, 0, 0.18, 0, ferro); }
    else P.caixa(W, H, D, 0, H / 2, 0, opc.inox ? inox : K.vidro(0x111827, 0.9), { r: 0.006 });
    const bs = bocasDe(md);
    bs.forEach(([x, z, r], i) => {
      P.cil(0.05 * r, 0.055 * r, 0.018, x, yTop + 0.009, z, ferro, { seg: 18 }); P.cil(0.035 * r, 0.035 * r, 0.012, x, yTop + 0.024, z, K.metal(0x0f172a, 0.6), { seg: 16 });
      if (r > 1.3) P.toro(0.06 * r, 0.006, x, yTop + 0.02, z, ferro, { rx: Math.PI / 2, seg: 24, segT: 6 });
      P.sub(x, yTop + 0.03, z, { parte: 'chama:' + i }, (Q) => chama(Q, K, r));
    });
    /* trempes (grades de ferro) */
    const tW = opc.industrial ? W - 0.04 : W - 0.04, tD = D - (piso ? 0.08 : 0.06); for (let k = -2; k <= 2; k++) { P.caixa(tW, 0.012, 0.012, 0, yTop + 0.05, k * tD / 4.2, ferro); P.caixa(0.012, 0.012, tD, k * tW / 4.2, yTop + 0.05, 0, ferro); } [-2, 2].forEach((i) => [-2, 2].forEach((k) => P.caixa(0.012, 0.046, 0.012, i * tW / 4.2, yTop + 0.022, k * tD / 4.2, ferro)));   /* [378ª] pés da trempe */
    /* botões */
    const n = bs.length + (piso ? 1 : 0), yB = piso ? H - 0.1 : opc.industrial ? H - 0.12 : H / 2, zB = opc.cooktop ? D / 2 + 0.006 : D / 2 + 0.012;
    /* [378ª] "partes voando": no fogão industrial os dois registros ficavam soltos embaixo da mesa. Agora há o tubo de gás de perna a perna, com o corpo de
       cada registro, o cano que sobe até o queimador e a entrada da mangueira */
    if (opc.industrial) { const zG = D / 2 - 0.03, lat = K.metal(0xb8923f, 0.35); P.cilDeitado(0.011, W - 0.06, 'x', 0, yB, zG, ferro, { seg: 12 }); P.cilDeitado(0.008, 0.05, 'x', W / 2 + 0.005, yB, zG, lat, { seg: 10 }); bs.forEach(([bx, bz], i) => { const x = (i - (n - 1) / 2) * Math.min(0.07, (W - 0.08) / n); P.cilDeitado(0.009, 0.036, 'z', x, yB, zG + 0.016, lat, { seg: 10 }); P.tubo([[x, yB, zG], [x, yB + 0.012, zG - 0.04], [bx, H - 0.075, bz + 0.03], [bx, H - 0.058, bz]], 0.006, lat, { curvo: true }); }); }
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(0.07, (W - 0.08) / n); P.sub(x, yB, zB, { parte: 'botao:' + i }, (Q) => { Q.cil(0.017, 0.019, 0.022, 0, 0, 0, opc.inox || opc.industrial ? K.cromo() : K.plastico(0x111827, 0.3), { rx: Math.PI / 2, seg: 16 }); Q.caixa(0.004, 0.024, 0.006, 0, 0.005, 0.012, K.plastico(i < bs.length ? 0xf8fafc : 0xf59e0b)); }); }
    if (piso) {   /* forno */
      const yF = 0.09, hF = H - 0.32, wF = W - 0.08;
      P.caixa(W - 0.043, hF, 0.004, 0, yF + hF / 2, -D / 2 + 0.022, K.plastico(0x0f172a, 0.8)); for (let k = 1; k <= 2; k++) { const yG = yF + k * hF / 3, ar = K.metal(0x9ca3af); [-1, 0, 1].forEach((q) => P.caixa(W - 0.046, 0.005, 0.005, 0, yG, q * (D / 2 - 0.05), ar)); for (let i = 0; i < 9; i++) P.caixa(0.003, 0.003, D - 0.09, (i - 4) * (wF - 0.04) / 8, yG + 0.004, 0, ar, { semArred: true }); }   /* grades vazadas */
      P.sub(0, yF + hF - 0.018, -0.05, { parte: 'luzForno' }, (Q) => Q.esfera(0.02, 0, 0, -D / 2 + 0.14, K.emissor(0xfff3c4, 3), { seg: 8, segV: 6 }));
      P.sub(0, yF + 0.04, 0, { parte: 'brasa' }, (Q) => Q.toro(wF * 0.3, 0.006, 0, 0, 0, K.emissor(0x60a5fa, 2.2), { rx: Math.PI / 2, seg: 30, segT: 5 })); P.cilDeitado(0.007, wF * 0.6, 'x', 0, yF + 0.035, 0, ferro, { seg: 8 }); [-1, 1].forEach((s) => P.cil(0.007, 0.007, 0.1, s * wF * 0.29, yF - 0.015, 0, ferro, { seg: 6 }));   /* [378ª] cano do gás que segura o queimador do forno */
      P.sub(0, yF, D / 2 + 0.005, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'x', angulo: 1.35, rotulos: ['abrir o forno', 'fechar o forno'] } }, (Q) => { Q.caixa(W - 0.008, hF + 0.004, 0.03, 0, hF / 2, 0, br); Q.caixa(wF * 0.7, hF * 0.5, 0.034, 0, hF * 0.55, 0, K.vidro(0x111827, 0.75)); Q.cilDeitado(0.012, wF * 0.7, 'x', 0, hF - 0.04, 0.045, K.cromo(), { seg: 10 }); [-1, 1].forEach((k) => Q.caixa(0.02, 0.02, 0.03, k * wF * 0.33, hF - 0.04, 0.025, K.cromo())); });
      P.add(new P.T.PlaneGeometry(0.16, 0.03), K.textura('marca_fogao', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#334155'; g.font = 'bold 32px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Capivara', w / 2, h / 2); }, 256, 52, { transparent: true }), 0, H - 0.16, D / 2 + 0.002);
    }
  }
  function cooktopInducao(P, c) {
    const K = c.K, W = c.W, D = c.D, H = c.H; P.caixa(W, H, D, 0, H / 2, 0, K.vidro(0x0b0b0e, 0.95), { r: 0.006 });
    bocasDe('cooktop_inducao').forEach(([x, z, r], i) => { P.toro(0.085 * r, 0.004, x, H + 0.001, z, K.plastico(0x6b7280, 0.6), { rx: Math.PI / 2, seg: 36, segT: 4 }); P.sub(x, H + 0.002, z, { parte: 'zona:' + i }, (Q) => { Q.toro(0.06 * r, 0.012, 0, 0, 0, K.emissor(0xff3b1f, 0.01), { rx: Math.PI / 2, seg: 36, segT: 6 }); Q.toro(0.035 * r, 0.01, 0, 0, 0, K.emissor(0xff3b1f, 0.01), { rx: Math.PI / 2, seg: 28, segT: 6 }); }); });
    P.sub(0, H + 0.002, D / 2 - 0.05, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.3, 0.05), K.tela(0x05070a), 0, 0, 0, { rx: -Math.PI / 2 }));
  }
  const MOD_FOG = {
    piso_4: { _id: 'piso_4', rotulo: 'Fogão de piso 4 bocas, forno 58 L, acendimento automático (50 × 60 × 86 cm)', w: 0.5, d: 0.6, h: 0.86, build: (P, c) => fogaoGas(P, c, { md: 'piso_4' }), depois },
    piso_5: { _id: 'piso_5', rotulo: 'Fogão de piso 5 bocas com tripla chama, inox, mesa de vidro (76 × 62 × 88 cm)', w: 0.76, d: 0.62, h: 0.88, build: (P, c) => fogaoGas(P, c, { md: 'piso_5', inox: true, vidro: true }), depois },
    cooktop_4: { _id: 'cooktop_4', rotulo: 'Cooktop a gás 4 bocas, vidro temperado (58 × 50 × 8 cm — coloque sobre a bancada)', w: 0.58, d: 0.5, h: 0.08, build: (P, c) => fogaoGas(P, c, { md: 'cooktop_4', cooktop: true }), depois },
    cooktop_inducao: { _id: 'cooktop_inducao', rotulo: 'Cooktop de indução 4 zonas, touch (59 × 52 × 6 cm)', w: 0.59, d: 0.52, h: 0.06, build: (P, c) => cooktopInducao(P, c), depois },
    industrial_2: { _id: 'industrial_2', rotulo: 'Fogão industrial 2 bocas de alta pressão, ferro fundido (62 × 32 × 80 cm)', w: 0.62, d: 0.32, h: 0.8, build: (P, c) => fogaoGas(P, c, { md: 'industrial_2', industrial: true }), depois },
  };
  const estFog = (o) => { const f = o.fogao || {}, n = bocasDe(mod(o)).length; return { bocas: Array.from({ length: n }, (_, i) => +((f.bocas || [])[i]) || 0), forno: +f.forno || 0 }; };
  function alternarBoca(o, i) { const f = estFog(o); if (f.bocas[i] === 0 && !gasOk(o, true)) return 0; f.bocas[i] = (f.bocas[i] + 1) % 4; gravar(o.id, { fogao: f }); if (f.bocas[i] === 1) { for (let k = 0; k < 4; k++) setTimeout(() => clique(o.id), k * 90); } return f.bocas[i]; }
  function alternarForno(o) { const f = estFog(o); if (!f.forno && !gasOk(o, true)) return 0; f.forno = f.forno ? 0 : 180; gravar(o.id, { fogao: f }); for (let k = 0; k < 4; k++) setTimeout(() => clique(o.id), k * 90); return f.forno; }
  function quadroFog(R, dt) {
    const o = R.o, f = estFog(o), P = R.P, t = performance.now() / 1000, md = mod(o);
    consumirGas(R, f, dt);   /* [261ª] gasta o botijão; sem gás as chamas apagam */
    f.bocas.forEach((n, i) => {
      const ch = P['chama:' + i]; if (ch) { ch.visible = n > 0; if (n) { const s = [0, 1.15, 0.85, 0.6][n]; ch.scale.set(s, s * (0.85 + 0.25 * Math.sin(t * 23 + i * 1.7) * Math.sin(t * 7.3 + i)), s); } }
      const z = P['zona:' + i]; if (z) { if (!z._mats) { z._mats = []; z.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); z._mats.push(x.material); } }); } z._mats.forEach((m) => { m.emissiveIntensity += ([0.01, 2.2, 1.4, 0.7][n] - m.emissiveIntensity) * Math.min(1, dt * 2); }); }
      const b = P['botao:' + i]; if (b) b.rotation.z += ([0, -1.57, -2.4, -3.0][n] - b.rotation.z) * Math.min(1, dt * 10);
    });
    const bf = P['botao:' + f.bocas.length]; if (bf) bf.rotation.z += ((f.forno ? -2.2 : 0) - bf.rotation.z) * Math.min(1, dt * 10);
    if (P.luzForno) P.luzForno.visible = !!f.forno; if (P.brasa) { P.brasa.visible = !!f.forno; if (f.forno) P.brasa.scale.setScalar(0.96 + 0.04 * Math.sin(t * 9)); }
    if (P.display && md === 'cooktop_inducao' && (!R._td || t - R._td > 0.3)) { R._td = t; const D = telaCanvas(R, 'display', 256, 44); if (D) { const g = D.g; g.fillStyle = '#05070a'; g.fillRect(0, 0, 256, 44); g.font = 'bold 26px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; f.bocas.forEach((n, i) => { g.fillStyle = n ? '#ef4444' : '#334155'; g.fillText(n ? String(10 - n * 3 + 1) : '–', 32 + i * 64, 22); }); D.tx.needsUpdate = true; } }
  }
  reg('fogao', 'Fogão / cooktop', 'piso_4', MOD_FOG, { icone: '🍳', painelExtra: (o) => htmlFogao(o), wireExtra: (p, o, c, s_) => wireFogao(p, o, c, s_) }, { color: 0xf8fafc }, '<rect x="3" y="4" width="18" height="17" rx="1"/><circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><rect x="6" y="13" width="12" height="6"/>');

  // ═════════════════════════════════════ CAFETEIRAS (modelos somados) ═════════════════════════════════════
  const CAF_NOVOS = {
    italiana: { rotulo: 'Cafeteira italiana (moka) 6 xícaras, alumínio — para o fogão (10 × 10 × 21 cm)', w: 0.1, d: 0.15, h: 0.21, build(P, c) { const K = c.K, al = K.metal(0xb8bcc2, 0.35), pr = K.plastico(0x111827, 0.5); P.cil(0.05, 0.045, 0.08, 0, 0.04, 0, al, { seg: 8 }); P.cil(0.036, 0.05, 0.02, 0, 0.09, 0, al, { seg: 8 }); P.cil(0.044, 0.036, 0.09, 0, 0.145, 0, al, { seg: 8 }); P.cil(0.044, 0.044, 0.012, 0, 0.196, 0, al, { seg: 8 }); P.esfera(0.012, 0, 0.206, 0, pr, { seg: 8, segV: 6 }); P.caixa(0.016, 0.075, 0.016, 0, 0.152, -0.068, pr, { rx: 0.25 }); P.caixa(0.016, 0.012, 0.034, 0, 0.186, -0.05, pr); P.add(new P.T.ConeGeometry(0.012, 0.03, 6), al, 0, 0.17, 0.05, { rx: Math.PI / 2.6 }); P.sub(0, 0.105, 0, { parte: 'cafe' }, (Q) => Q.cil(0.036, 0.036, 0.08, 0, 0.04, 0, K.plastico(0x3b1f0e, 0.2), { seg: 8 })); P.sub(0, 0.21, 0, { parte: 'vapor' }, (Q) => vaporQ(Q, K)); }, depois },
    prensa: { rotulo: 'Prensa francesa 600 mL, vidro e inox (11 × 16 × 21 cm)', w: 0.11, d: 0.16, h: 0.21, build(P, c) { const K = c.K, ix = K.cromo(); P.cil(0.05, 0.05, 0.17, 0, 0.095, 0, K.vidro(0xe0f2fe, 0.25), { seg: 22 }); P.cil(0.052, 0.052, 0.012, 0, 0.006, 0, ix, { seg: 22 }); for (let i = 0; i < 4; i++) P.caixa(0.004, 0.17, 0.006, Math.cos(i * TAU / 4 + 0.4) * 0.053, 0.095, Math.sin(i * TAU / 4 + 0.4) * 0.053, ix); P.caixa(0.016, 0.12, 0.02, 0, 0.11, -0.075, K.plastico(0x111827)); P.cil(0.052, 0.052, 0.015, 0, 0.19, 0, ix, { seg: 22 }); P.sub(0, 0.0, 0, { parte: 'cafe' }, (Q) => Q.cil(0.048, 0.048, 0.13, 0, 0.075, 0, K.plastico(0x3b1f0e, 0.2), { seg: 22 })); P.sub(0, 0.2, 0, { movel: { chave: 'gaveta:0', tipo: 'gaveta', curso: [0, -0.1, 0], rotulos: ['apertar o êmbolo', 'puxar o êmbolo'] } }, (Q) => { Q.cil(0.004, 0.004, 0.16, 0, -0.04, 0, ix, { seg: 6 }); Q.esfera(0.012, 0, 0.045, 0, ix, { seg: 10, segV: 6 }); Q.cil(0.047, 0.047, 0.004, 0, -0.12, 0, ix, { seg: 20 }); }); P.sub(0, 0.21, 0, { parte: 'vapor' }, (Q) => vaporQ(Q, K)); }, depois },
    superautomatica: { rotulo: 'Superautomática de espresso (moedor embutido, display) (24 × 43 × 35 cm)', w: 0.24, d: 0.43, h: 0.35, build(P, c) { const K = c.K, pr = K.plastico(0x111827, 0.35), ix = K.cromo(); /* [378ª] vão da xícara de verdade: o corpo era um bloco maciço e a xícara, o café e o vapor ficavam escondidos dentro dele */ P.caixa(0.24, 0.34, 0.275, 0, 0.17, -0.0775, pr, { r: 0.012 }); P.caixa(0.24, 0.135, 0.15, 0, 0.2725, 0.11, pr, { r: 0.012 }); P.caixa(0.24, 0.03, 0.15, 0, 0.015, 0.11, pr, { r: 0.006 }); [-1, 1].forEach((k) => P.caixa(0.014, 0.2, 0.125, k * 0.113, 0.12, 0.1, pr)); P.caixa(0.2, 0.1, 0.05, 0, 0.29, 0.2, pr, { r: 0.015 }); P.sub(0, 0.29, 0.227, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.11, 0.05), K.tela(0x05070a), 0, 0, 0)); P.caixa(0.08, 0.06, 0.06, 0, 0.22, 0.17, ix); [-1, 1].forEach((k) => P.cil(0.005, 0.005, 0.02, k * 0.012, 0.18, 0.17, ix, { seg: 8 })); P.caixa(0.2, 0.02, 0.12, 0, 0.03, 0.15, ix); P.cil(0.05, 0.05, 0.036, 0, 0.357, -0.1, K.vidro(0x78350f, 0.6), { seg: 18 }); P.sub(0, 0.045, 0.16, { parte: 'xicara' }, (Q) => { Q.cil(0.032, 0.026, 0.06, 0, 0.03, 0, K.pintado(0xf8fafc), { seg: 18 }); Q.toro(0.015, 0.004, 0.035, 0.03, 0, K.pintado(0xf8fafc), { seg: 12, segT: 5 }); }); P.sub(0, 0.05, 0.16, { parte: 'cafe' }, (Q) => Q.cil(0.028, 0.028, 0.05, 0, 0.025, 0, K.plastico(0x3b1f0e, 0.2), { seg: 18 })); P.sub(0, 0.12, 0.16, { parte: 'vapor' }, (Q) => vaporQ(Q, K)); }, depois },
  };
  function vaporQ(Q, K) { const m = K.vidro ? K.vidro(0xffffff, 0.25) : K.plastico(0xffffff); for (let i = 0; i < 5; i++) Q.esfera(0.012 + i * 0.003, (i % 2 ? 1 : -1) * 0.006, i * 0.025, 0, m, { seg: 8, segV: 5 }); }
  function somarCafeteiras() {
    const ant = OD.REG.cafeteira; if (!ant || ant._eletro260) return !!(ant && ant._eletro260);
    OD.registrar('cafeteira', Object.assign({}, ant, { modelos: Object.assign({}, ant.modelos, CAF_NOVOS), _eletro260: true }));
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('cafeteira', 'eletro'); } catch (e) { /* ignora */ }
    return true;
  }
  if (!somarCafeteiras()) { document.addEventListener('DOMContentLoaded', somarCafeteiras); setTimeout(somarCafeteiras, 1200); }
  const CAFE_S = { italiana: 90, prensa: 60, superautomatica: 35, espresso: 30, capsula: 25, eletrica: 70, garrafa: 0 };
  function fazerCafe(o) { const md = mod(o); if (md === 'garrafa') { toast('☕ É uma garrafa térmica: já tem café.'); return; } const R = garantirRT(o); if (!R) { toast('Abra o "Ver em 3D".'); return; } R.est.cafe = { t: 0, dur: CAFE_S[md] || 45 }; som(o.id, (ctx, d) => AudioSynthesizer.bip(ctx, d, { freq: 600, dur: 0.08, vezes: 2, pausa: 0.05, vol: 0.25 })); toast('☕ Fazendo café…', 1600); }
  function quadroCafe(R, dt) {
    const P = R.P, s = R.est.cafe, t = performance.now() / 1000; let f = 1, ativo = false;
    if (s) { s.t += dt; f = Math.min(1, s.t / s.dur); ativo = f < 1; if (!ativo && !s.avisou) { s.avisou = true; bip(R.o.id, 3); toast('☕ ' + (R.o.nome || 'Café') + ' pronto!', 2200); } }
    if (P.cafe) P.cafe.scale.y = Math.max(0.03, s ? f : 0.03), P.cafe.visible = !!s;
    let vap = P.vapor; if (!vap && R.vaporExtra) vap = R.vaporExtra;
    if (vap) { vap.visible = !!(s && (ativo || s.t - s.dur < 20)); if (vap.visible) vap.children.forEach((x, i) => { x.position.y = ((t * 0.08 + i * 0.02) % 0.12); x.scale.setScalar(1 + ((t * 0.5 + i * 0.2) % 1)); }); }
    if (P.display && (!R._td || t - R._td > 0.4)) { R._td = t; const D = telaCanvas(R, 'display', 160, 72); if (D) { const g = D.g; g.fillStyle = '#05070a'; g.fillRect(0, 0, 160, 72); g.fillStyle = '#fbbf24'; g.font = 'bold 18px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ativo ? 'Preparando ' + Math.round(f * 100) + '%' : s ? 'Café pronto' : 'Pronta', 80, 30); g.font = '13px system-ui'; g.fillStyle = '#94a3b8'; g.fillText('Espresso · Lungo · Cappuccino', 80, 56); D.tx.needsUpdate = true; } }
  }

  // ═════════════════════════════════════ ETC. ═════════════════════════════════════
  window.BocasFogao376 = (o) => bocasDe(mod(o));   /* [376ª] centros das bocas, para o calor do modo Acessibilidade */
  const lig = (o) => o.ligado === true;
  const MOD_LIQ = { copo_vidro: { rotulo: 'Liquidificador 1000 W, copo de vidro 2 L, 12 velocidades (18 × 20 × 42 cm)', w: 0.18, d: 0.2, h: 0.42, build(P, c) { const K = c.K, cor = K.pintado(c.cor || 0x991b1b); P.caixa(0.17, 0.12, 0.19, 0, 0.06, 0, cor, { r: 0.03, tinta: true }); P.cil(0.025, 0.025, 0.012, 0, 0.07, 0.096, K.cromo(), { rx: Math.PI / 2, seg: 16 }); P.cil(0.06, 0.07, 0.03, 0, 0.135, 0, K.plastico(0x111827), { seg: 20 }); P.cil(0.075, 0.055, 0.24, 0, 0.27, 0, K.vidro(0xe0f2fe, 0.25), { seg: 4, aberto: true }); P.cil(0.077, 0.077, 0.02, 0, 0.395, 0, K.plastico(0x111827), { seg: 4 }); P.caixa(0.02, 0.15, 0.03, 0.09, 0.27, 0, K.plastico(0x111827)); P.caixa(0.024, 0.016, 0.024, 0.076, 0.335, 0, K.plastico(0x111827)); P.caixa(0.032, 0.016, 0.024, 0.071, 0.205, 0, K.plastico(0x111827)); P.sub(0, 0.16, 0, { parte: 'laminas' }, (Q) => { for (let i = 0; i < 4; i++) Q.caixa(0.07, 0.003, 0.012, 0, i % 2 ? 0.006 : 0, 0, K.cromo(), { ry: i * Math.PI / 4, rz: i % 2 ? 0.3 : -0.3 }); }); P.sub(0, 0.15, 0, { parte: 'conteudo' }, (Q) => Q.add(new Q.T.ConeGeometry(0.055, 0.12, 18, 1, true), K.plastico(0xf97316, 0.3), 0, 0.07, 0, { rx: Math.PI })); }, depois } };
  const MOD_CHA = { eletrica_17: { rotulo: 'Chaleira elétrica 1,7 L inox, desliga sozinha ao ferver (22 × 16 × 25 cm)', w: 0.22, d: 0.16, h: 0.25, build(P, c) { const K = c.K, ix = K.metal(0xd4d4d8, 0.25); P.cil(0.075, 0.075, 0.02, 0, 0.01, 0, K.plastico(0x111827), { seg: 20 }); P.cil(0.07, 0.078, 0.19, 0, 0.115, 0, ix, { seg: 22 }); P.cil(0.06, 0.07, 0.02, 0, 0.215, 0, K.plastico(0x111827), { seg: 20 }); P.caixa(0.025, 0.17, 0.035, -0.095, 0.12, 0, K.plastico(0x111827), { r: 0.01 }); P.add(new P.T.ConeGeometry(0.02, 0.06, 8), ix, 0.085, 0.17, 0, { rz: -1.2 }); P.sub(-0.085, 0.04, 0, { parte: 'led' }, (Q) => Q.caixa(0.006, 0.012, 0.03, 0, 0, 0, K.emissor(0x3b82f6, 2.5))); P.sub(0.1, 0.19, 0, { parte: 'vapor' }, (Q) => vaporQ(Q, K)); }, depois } };
  const MOD_TOR = { dupla: { rotulo: 'Torradeira 2 fatias, 7 níveis de tostagem (28 × 17 × 19 cm)', w: 0.28, d: 0.17, h: 0.19, build(P, c) { const K = c.K, cor = K.pintado(c.cor || 0xe5e7eb); P.caixa(0.27, 0.17, 0.16, 0, 0.09, 0, cor, { r: 0.03, tinta: true }); [-1, 1].forEach((k) => P.caixa(0.15, 0.01, 0.025, 0, 0.175, k * 0.035, K.plastico(0x111827))); P.cil(0.012, 0.012, 0.01, 0.1, 0.05, 0.082, K.plastico(0x111827), { rx: Math.PI / 2, seg: 12 }); P.sub(0.14, 0.15, 0, { parte: 'alavanca' }, (Q) => Q.caixa(0.03, 0.015, 0.03, 0, 0, 0, K.plastico(0x111827))); P.sub(0, 0.16, 0, { parte: 'paes' }, (Q) => [-1, 1].forEach((k) => Q.caixa(0.11, 0.1, 0.015, 0, 0.0, k * 0.035, K.plastico(0xe8c58a, 0.9), { r: 0.01 }))); }, depois } };
  const MOD_AIR = { cesto_4l: { rotulo: 'Air fryer 4 L digital (29 × 36 × 33 cm)', w: 0.29, d: 0.36, h: 0.33, build(P, c) { const K = c.K, pr = K.plastico(c.cor || 0x111827, 0.35); P.cil(0.14, 0.145, 0.32, 0, 0.16, -0.02, pr, { seg: 24, sz: 1.1 }); P.sub(0, 0.3, 0.12, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.1, 0.05), K.tela(0x05070a), 0, 0, 0, { rx: -0.6 })); P.sub(0, 0.02, 0.0, { movel: { chave: 'gaveta:0', tipo: 'gaveta', curso: [0, 0, 0.2], rotulos: ['abrir o cesto', 'fechar o cesto'] } }, (Q) => { Q.caixa(0.2, 0.11, 0.2, 0, 0.07, 0.06, K.plastico(0x1f2937, 0.4), { r: 0.02 }); Q.caixa(0.04, 0.03, 0.1, 0, 0.1, 0.2, pr, { r: 0.01 }); }); }, depois } };
  const MOD_LL = { '12_servicos': { rotulo: 'Lava-louças 12 serviços, inox (60 × 60 × 85 cm)', w: 0.6, d: 0.6, h: 0.85, build(P, c) { const K = c.K, ix = K.metal(0xc8ccd2, 0.3); /* [378ª] "faces invisíveis / partes voando": o gabinete era um bloco maciço, com os cestos soltos ESCONDIDOS dentro — abrindo a porta via-se uma
         chapa. Agora é oco: 5 chapas, 2 cestos aramados nos trilhos, pratos em pé e os braços de esguicho. */
      const liso = K.metal(0x9ca3af, 0.3), arame = K.metal(0x6b7280), louca = K.plastico(0xf8fafc, 0.25);
      [-1, 1].forEach((k) => P.caixa(0.02, 0.84, 0.56, k * 0.29, 0.43, -0.01, ix)); P.caixa(0.56, 0.02, 0.56, 0, 0.84, -0.01, ix); P.caixa(0.56, 0.84, 0.02, 0, 0.43, -0.28, ix); P.caixa(0.56, 0.07, 0.56, 0, 0.045, -0.01, ix); P.caixa(0.56, 0.05, 0.03, 0, 0.805, 0.265, ix);
      [0.17, 0.48].forEach((y, q) => { for (let i = 0; i < 6; i++) P.caixa(0.005, 0.005, 0.5, -0.25 + i * 0.1, y, 0, arame, { semArred: true }); for (let i = 0; i < 4; i++) P.caixa(0.56, 0.005, 0.005, 0, y, -0.24 + i * 0.16, arame, { semArred: true }); [-1, 1].forEach((k) => P.caixa(0.006, 0.09, 0.5, k * 0.268, y + 0.045, 0, arame, { semArred: true }));
        for (let i = -5; i <= 5; i++) P.cil(q ? 0.035 : 0.1, q ? 0.03 : 0.1, q ? 0.09 : 0.008, i * 0.045, y + (q ? 0.0475 : 0.1), q ? (i % 2 ? 0.1 : -0.1) : -0.08, louca, q ? { seg: 10 } : { rz: Math.PI / 2 - 0.12, seg: 14 }); });
      [0.095, 0.43].forEach((y) => { P.caixa(0.44, 0.012, 0.04, 0, y, 0, liso, { r: 0.005 }); P.cil(0.02, 0.02, y > 0.3 ? 0.05 : 0.03, 0, y + (y > 0.3 ? 0.025 : -0.012), 0, liso, { seg: 10 }); }); P.caixa(0.105, 0.008, 0.04, 0, 0.4795, 0, arame, { semArred: true });   /* travessa do cesto que segura o braço do meio */
      P.sub(0, 0.07, 0.295, { movel: { chave: 'porta:0', tipo: 'porta', eixo: 'x', angulo: 1.5, rotulos: ['abrir a lava-louças', 'fechar a lava-louças'] } }, (Q) => { Q.caixa(0.6, 0.72, 0.03, 0, 0.36, 0, ix); Q.caixa(0.5, 0.025, 0.03, 0, 0.66, 0.03, K.cromo()); }); P.sub(0.15, 0.808, 0.2815, { parte: 'display' }, (Q) => Q.add(new Q.T.PlaneGeometry(0.12, 0.03), K.tela(0x05070a), 0, 0, 0)); }, depois } };
  const MOD_SEC = { frontal_10kg: { rotulo: 'Secadora de roupas 10 kg, abertura frontal (60 × 62 × 85 cm)', w: 0.6, d: 0.62, h: 0.85, build(P, c) { lavFrontal(P, c, { inox: false, secadora: true }); }, depois: lavDepois } };
  /* [376ª] Pedido: "Sobre o objeto 'Coifa / depurador', remodele seu modelo de forma alinhada. Coloque mais alguns detalhes específicos desse tipo de
     objeto. Mantenha a quantidade baixa de polígonos". Tudo encosta na parede (z = −D/2) e no eixo do meio: aba de 5 cm com os comandos na frente,
     tronco de pirâmide de fundo reto, duto telescópico em 2 trechos com a grade de saída do depurador; por baixo, 2 filtros de alumínio
     inclinados com puxador, calha de gordura e 2 lâmpadas. */
  function coifa376(P, c) {
    const { K, T } = c, ix = K.metal(0xc8ccd2, 0.28), es = K.metal(0x9aa0a8, 0.4), pr = K.plastico(0x15181c, 0.35), W = 0.6, D = 0.5, zb = -D / 2, e = 0.012, ha = 0.05, yp = 0.26, tw = 0.24, td = 0.21;
    const filtro = K.textura('coifa376filtro', (g, w, h) => { g.fillStyle = '#8d949c'; g.fillRect(0, 0, w, h); g.lineWidth = 2; for (let i = -h; i < w + h; i += 9) { g.strokeStyle = 'rgba(232,236,240,.85)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.strokeStyle = 'rgba(52,58,66,.8)'; g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, 128, 128, { metalness: 0.5, roughness: 0.45 });
    /* aba oca: 4 paredes (os cantos não se repetem) */
    P.caixa(W, ha, e, 0, ha / 2, D / 2 - e / 2, ix); P.caixa(W, ha, e, 0, ha / 2, zb + e / 2, ix); [-1, 1].forEach((s) => P.caixa(e, ha, D - 2 * e, s * (W / 2 - e / 2), ha / 2, 0, ix));
    /* tronco de pirâmide: fundo na vertical, frente e lados inclinados */
    { const a = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, zb], [-W / 2, zb]].map(([x, z]) => [x, ha, z]), b = [[-tw / 2 - 0.006, zb + td + 0.006], [tw / 2 + 0.006, zb + td + 0.006], [tw / 2 + 0.006, zb], [-tw / 2 - 0.006, zb]].map(([x, z]) => [x, yp, z]), V = []; const tri = (p, q, r) => V.push(...p, ...q, ...r);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(a[i], a[j], b[j]); tri(a[i], b[j], b[i]); } tri(b[0], b[1], b[2]); tri(b[0], b[2], b[3]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); g.computeVertexNormals(); P.add(g, ix, 0, 0, 0); }
    P.caixa(tw + 0.012, 0.012, td + 0.006, 0, yp + 0.006, zb + td / 2 + 0.003, es);   /* friso de encontro */
    const y1 = 0.5; P.caixa(tw, y1 - yp - 0.012, td, 0, (yp + 0.012 + y1) / 2, zb + td / 2, ix); P.caixa(tw - 0.008, 0.7 - y1, td - 0.004, 0, (0.7 + y1) / 2, zb + (td - 0.004) / 2, ix);   /* duto: trecho fixo e trecho que corre por dentro */
    [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) P.caixa(0.0024, 0.006, td * 0.62, s * (tw / 2 - 0.004), 0.6 + i * 0.016, zb + td / 2, pr); });   /* grade de saída (modo depurador) */
    /* comandos na aba da frente: 5 teclas, visor da velocidade e a marca */
    const zf = D / 2; P.caixa(0.2, 0.026, 0.002, 0, 0.026, zf + 0.001, pr); [-0.075, -0.05, -0.025, 0.05, 0.075].forEach((x, i) => { P.cilDeitado(0.0075, 0.003, 'z', x, 0.026, zf + 0.0035, es, { seg: 12 }); P.caixa(0.0015, 0.005, 0.0006, x, 0.027, zf + 0.0053, i === 0 ? K.emissor(0xff6b5a, 0.6) : pr); }); P.caixa(0.026, 0.014, 0.001, 0.0125, 0.026, zf + 0.0025, K.emissor(0x7fd6ff, 0.5));
    /* por baixo: forro, 2 filtros inclinados com puxador, calha e lâmpadas */
    const Wi = W - 2 * e, Di = D - 2 * e, yf = 0.03; P.caixa(Wi, 0.004, 0.085, 0, yf, D / 2 - e - 0.0425, es); P.caixa(Wi, 0.004, 0.035, 0, yf, zb + e + 0.0175, es);
    const zc = zb + e + 0.035 + (Di - 0.12) / 2, cf = Di - 0.12; [-1, 1].forEach((s) => { const x = s * Wi / 4; P.caixa(Wi / 2 - 0.006, 0.006, cf, x, yf + 0.004, zc, filtro, { rx: -0.03 }); [-1, 1].forEach((k) => P.caixa(0.008, 0.01, cf, x + k * (Wi / 4 - 0.007), yf + 0.004, zc, es, { rx: -0.03 })); P.caixa(0.06, 0.004, 0.012, x, yf - 0.004, zc + cf / 2 - 0.03, pr); });
    P.caixa(Wi, 0.008, 0.012, 0, yf - 0.006, zb + e + 0.03, ix);   /* calha de gordura */
    [-1, 1].forEach((s, i) => { P.cil(0.03, 0.03, 0.004, s * 0.19, yf - 0.004, D / 2 - e - 0.043, es, { seg: 16 }); P.cil(0.024, 0.024, 0.0015, s * 0.19, yf - 0.0065, D / 2 - e - 0.043, K.vidro(0xeef2f4, 0.6), { seg: 16 }); P.sub(s * 0.19, yf - 0.0083, D / 2 - e - 0.043, { parte: 'luz:' + i }, (Q) => Q.cil(0.022, 0.022, 0.0015, 0, 0, 0, K.emissor(0xfff0cc, 2.2), { seg: 16 })); });
  }
  const MOD_COI = { parede_60: { rotulo: 'Coifa de parede 60 cm, inox, 3 velocidades (60 × 50 × 70 cm)', w: 0.6, d: 0.5, h: 0.7, build: coifa376, depois } };
  /** Painel simples (liga/desliga) — ligado só quando obj.ligado === true (o padrão é desligado). */
  const ETC = (rot, icone) => ({ icone, painelExtra: (obj) => '<div class="map-panel-section eletroEtc"><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-eon' + (lig(obj) ? ' checked' : '') + ' style="width:auto"> <span>' + esc(rot) + '</span></label><div style="font-size:11px;opacity:.75">E perto dele no 3D também liga/desliga.</div></div>', wireExtra: (panel, obj, ctx, salvar) => { const c = panel.querySelector('.eletroEtc [data-eon]'); if (c) c.addEventListener('change', () => { obj.ligado = c.checked; salvar({ ligado: c.checked }); }); } });
  reg('liquidificador', 'Liquidificador', 'copo_vidro', MOD_LIQ, ETC('Ligado', '🥤'), null, '<path d="M8 3h8l-1 12H9z"/><rect x="7" y="16" width="10" height="5" rx="1"/>');
  reg('chaleira-eletrica', 'Chaleira elétrica', 'eletrica_17', MOD_CHA, ETC('Ligada (ferver)', '🫖'), null, '<path d="M6 9h11v10H6z"/><path d="M17 11l3-2"/>');
  reg('torradeira', 'Torradeira', 'dupla', MOD_TOR, ETC('Tostando', '🍞'), null, '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 8V5M16 8V5"/>');
  reg('air-fryer', 'Air fryer (fritadeira sem óleo)', 'cesto_4l', MOD_AIR, ETC('Ligada', '🍟'), null, '<rect x="5" y="3" width="14" height="18" rx="5"/><path d="M8 15h8"/>');
  reg('lava-loucas', 'Lava-louças', '12_servicos', MOD_LL, ETC('Lavando', '🍽️'), null, '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 7h16"/>');
  reg('secadora', 'Secadora de roupas', 'frontal_10kg', MOD_SEC, ETC('Secando', '🌬️'), null, '<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="13" r="5"/>');
  reg('coifa', 'Coifa / depurador', 'parede_60', MOD_COI, ETC('Exaustor ligado', '💨'), { y0: 1.5 }, '<path d="M4 14h16l-4-6H8z"/><rect x="10" y="3" width="4" height="5"/>');
  const T_ON = { 'chaleira-eletrica': 75, torradeira: 50, 'air-fryer': 90, 'lava-loucas': 120, secadora: 120 };
  function quadroEtc(R, dt) {
    const o = R.o, P = R.P, on = lig(o), t = performance.now() / 1000, E = R.est;
    if (on) { E.ton = (E.ton || 0) + dt; } else E.ton = 0;
    const lim = T_ON[o.tipo]; if (on && lim && E.ton > lim) { gravar(o.id, { ligado: false }); bip(o.id, o.tipo === 'chaleira-eletrica' ? 1 : 3); toast({ 'chaleira-eletrica': '🫖 A água ferveu — a chaleira desligou sozinha.', torradeira: '🍞 Torrada pronta!', 'air-fryer': '🍟 Air fryer: pronto!', 'lava-loucas': '🍽️ Louça lavada.', secadora: '🌬️ Roupas secas.' }[o.tipo], 2200); if (o.tipo === 'torradeira') E.pulo = 0.4; E.ton = 0; }
    if (P.laminas) P.laminas.rotation.y += (on ? 60 : 0) * dt;
    if (P.conteudo) { P.conteudo.visible = true; P.conteudo.scale.set(1, on ? 1.4 + 0.1 * Math.sin(t * 30) : 0.5, 1); P.conteudo.rotation.y += (on ? 20 : 0) * dt; }
    if (P.led) P.led.visible = on; if (P.vapor) { P.vapor.visible = on && E.ton > 20; if (P.vapor.visible) P.vapor.children.forEach((x, i) => { x.position.y = (t * 0.1 + i * 0.03) % 0.15; }); }
    if (P.paes) { const alvo = on ? -0.07 : (E.pulo > 0 ? 0.03 : 0); if (E.pulo > 0) E.pulo -= dt; P.paes.position.y += (0.16 + alvo - P.paes.position.y) * Math.min(1, dt * (on ? 6 : 14)); if (on) { if (!P.paes._mats) { P.paes._mats = []; P.paes.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); P.paes._mats.push(x.material); } }); } const k = Math.min(1, E.ton / (lim || 50)); P.paes._mats.forEach((m) => m.color.setRGB(0.91 - 0.45 * k, 0.77 - 0.5 * k, 0.54 - 0.4 * k)); } }
    if (P.alavanca) P.alavanca.position.y += ((on ? 0.06 : 0.15) - P.alavanca.position.y) * Math.min(1, dt * 10);
    if (o.tipo === 'secadora') { const wS = on ? 4 * (Math.floor(t / 12) % 2 ? 1 : -1) : 0; E.wS = (E.wS || 0) + (wS - (E.wS || 0)) * Math.min(1, dt * 1.5); if (R.tf) TamborFrontal.atualizar(R.tf, dt, { w: E.wS, nivel: 0, secar: on }); else if (P.tambor) P.tambor.rotation.z += E.wS * dt; if (P.agua) P.agua.visible = false; }   /* [262ª] tambor de verdade com roupas rolando */
    ['luz:0', 'luz:1'].forEach((k) => { if (P[k]) P[k].visible = on; });
    if (P.display && (!R._td || t - R._td > 0.5)) { R._td = t; const D = telaCanvas(R, 'display', 160, 64); if (D) { const g = D.g; g.fillStyle = '#05070a'; g.fillRect(0, 0, 160, 64); if (on) { const rest = Math.max(0, (lim || 60) - E.ton); g.fillStyle = '#f97316'; g.font = 'bold 26px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.tipo === 'air-fryer' ? '200°  ' + Math.ceil(rest / 6) + "'" : Math.floor(rest / 60) + ':' + String(Math.floor(rest % 60)).padStart(2, '0'), 80, 32); } D.tx.needsUpdate = true; } }
  }


  // ═════════════════════════════════════ [261ª] BOTIJÃO DE GÁS (P13) COM REGULADOR, REGISTRO E MANGUEIRA ═════════════════════════════════════
  /* Pedido: "Sobre os fogões devem ter botijão de gás. Deve haver botijões de gás (P13), com mangueira e válvula."
   * P13: 13 kg de GLP, tara 14,5 kg (P13 Leve 8,5 kg), Ø ≈ 36 cm × ≈ 46–48 cm com a alça; regulador de baixa pressão 2,8 kPa, 2 kg/h
   * (NBR 8473) com registro; mangueira de PVC transparente com tarja amarela, no máximo 1,25 m (NBR 8613, validade 5 anos), presa com
   * abraçadeiras nas duas pontas. P45: Ø ≈ 37 × 129 cm (comércio/central de gás).
   * O fogão a gás só acende com GÁS: um botijão com o registro aberto cuja saída do regulador esteja a até 1,25 m da entrada de gás do
   * fogão (a mangueira aparece no 3D e no 2D), ou a opção "gás encanado". As bocas e o forno gastam o botijão (alta 0,21 kg/h, média
   * 0,14, baixa 0,07, forno 0,25); vazio ou registro fechado, as chamas apagam. */
  const GAS = { vel: 1, lig: new Map(), _t: 0, mang: new Map() };
  const MANG_MAX = 1.25, KG_H = [0, 0.21, 0.14, 0.07], KG_FORNO = 0.25;
  function botijao(P, c, opc) {
    const K = c.K, r = opc.r, H = opc.h, cor = K.pintado(c.cor || opc.cor || 0x1d4ed8), aco = K.metal(0x9ca3af, 0.45), lat = K.metal(0xd6a83e, 0.35), hs = opc.saia;
    P.cil(r * 0.86, r * 0.86, hs, 0, hs / 2, 0, cor, { seg: 28, aberto: true, tinta: true });   /* saia (base) */
    const yb = hs * 0.6, hc = H - hs - r * 0.9; const perfil = [[0, yb], [r * 0.55, yb + 0.005], [r * 0.9, yb + 0.03], [r, yb + 0.08]]; perfil.push([r, yb + hc]); for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; perfil.push([Math.max(0.025, r * Math.cos(a)), yb + hc + r * 0.55 * Math.sin(a)]); }
    P.torno(perfil, 0, 0, 0, cor, { seg: 30, tinta: true });
    P.cil(r + 0.002, r + 0.002, 0.05, 0, yb + hc * 0.55, 0, K.textura('glp_faixa_' + (opc.kg || 13), (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f172a'; g.font = 'bold ' + (h * 0.6 | 0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 3; k++) g.fillText('GLP ' + (opc.kg || 13) + ' kg  ·  INFLAMÁVEL', w * (k + 0.5) / 3, h / 2); }, 512, 40), { seg: 30, aberto: true });   /* faixa */
    const yT = yb + hc + r * 0.55;
    P.toro(r * 0.62, 0.012, 0, yT + 0.07, 0, cor, { rx: Math.PI / 2, seg: 24, segT: 6, tinta: true }); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; P.caixa(0.02, 0.09, 0.012, Math.cos(a) * r * 0.62, yT + 0.03, Math.sin(a) * r * 0.62, cor, { ry: -a, tinta: true }); }   /* alça */
    P.cil(0.018, 0.022, 0.035, 0, yT + 0.015, 0, lat, { seg: 12 });   /* válvula do botijão */
    P.sub(0, yT + 0.035, 0, { parte: 'regulador' }, (Q) => {                                                  /* regulador + registro */
      Q.cil(0.03, 0.03, 0.035, 0, 0.018, 0, K.plastico(0x111827, 0.4), { seg: 16 }); Q.cil(0.04, 0.04, 0.02, 0, 0.045, 0, K.plastico(0x1f2937, 0.4), { seg: 18 });
      Q.cilDeitado(0.008, 0.06, 'x', 0.045, 0.02, 0, lat, { seg: 8 }); Q.cil(0.011, 0.011, 0.012, 0.075, 0.02, 0, lat, { rz: Math.PI / 2, seg: 8 });   /* bico de saída */
      Q.add(new Q.T.PlaneGeometry(0.04, 0.012), K.textura('reg28', (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2,8 kPa', w / 2, h / 2); }, 96, 28), 0, 0.02, 0.031);
    });
    P.sub(0, yT + 0.09, 0, { parte: 'manopla' }, (Q) => { Q.caixa(0.05, 0.012, 0.014, 0, 0, 0, K.plastico(0xdc2626, 0.4)); Q.cil(0.008, 0.008, 0.012, 0, -0.008, 0, K.plastico(0xdc2626), { seg: 8 }); });
  }
  const MOD_GAS = {
    p13: { rotulo: 'Botijão P13 — 13 kg de GLP, tara 14,5 kg, regulador 2,8 kPa e registro (Ø 36 × 47 cm)', w: 0.36, d: 0.36, h: 0.47, build: (P, c) => botijao(P, c, { r: 0.18, h: 0.47, saia: 0.07, kg: 13 }), depois },
    p13_leve: { rotulo: 'Botijão P13 Leve — aço microligado, tara 8,5 kg (Ø 36 × 47 cm)', w: 0.36, d: 0.36, h: 0.47, build: (P, c) => botijao(P, c, { r: 0.18, h: 0.47, saia: 0.07, kg: 13, cor: 0x15803d }), depois },
    p45: { rotulo: 'Cilindro P45 — 45 kg de GLP, comércio/central de gás (Ø 37 × 129 cm)', w: 0.37, d: 0.37, h: 1.29, build: (P, c) => botijao(P, c, { r: 0.185, h: 1.29, saia: 0.1, kg: 45, cor: 0x9ca3af }), depois },
  };
  reg('botijao-gas', 'Botijão de gás (GLP)', 'p13', MOD_GAS, { icone: '🛢️', painelExtra: htmlGas, wireExtra: wireGas }, { color: 0x1d4ed8 }, '<path d="M8 6h8v2a5 5 0 0 1 3 4v8H5v-8a5 5 0 0 1 3-4z"/><path d="M10 3h4v3h-4z"/>');
  const kgCheio = (b) => (mod(b) === 'p45' ? 45 : 13);
  const estGas = (b) => Object.assign({ nivel: kgCheio(b), valvula: 'aberta' }, b.gas || {});
  const ehFogaoGas = (o) => o && o.tipo === 'fogao' && mod(o) !== 'cooktop_inducao';
  const aMundo = (o, lx, lz) => { const a = o.angulo || 0; return { x: o.x + lx * Math.cos(a) - lz * Math.sin(a), z: o.y + lx * Math.sin(a) + lz * Math.cos(a) }; };
  /** Entrada de gás do fogão (local: atrás, à direita, embaixo) e saída do regulador do botijão (mundo, x/z + altura relativa). */
  function entradaFogao(o) { const m = (ObjDet.REG.fogao.modelos[mod(o)] || {}), W = m.w || 0.5, D = m.d || 0.6, cook = /cooktop/.test(mod(o)); const p = aMundo(o, W / 2 - 0.08, -D / 2 - 0.01); p.y = cook ? 0.02 : 0.18; return p; }
  function saidaBotijao(b) { const m = ObjDet.REG['botijao-gas'].modelos[mod(b)] || MOD_GAS.p13, p = aMundo(b, 0.087, 0); p.y = m.h - 0.025; return p; }
  /** Botijão ligado a cada fogão (o mais perto cuja mangueira alcança), recalculado 2× por segundo. */
  function ligacoes(m) {
    const agora = performance.now(); if (GAS._m === m && agora - GAS._t < 500) return GAS.lig; GAS._t = agora; GAS._m = m; GAS.lig = new Map();
    const objs = (m && m.objects) || [], bots = objs.filter((o) => o.tipo === 'botijao-gas'), usados = new Set();
    objs.filter(ehFogaoGas).forEach((f) => { if (f.fogao && f.fogao.encanado) return; const e = entradaFogao(f); let best = null, bd = MANG_MAX; bots.forEach((b) => { if (usados.has(b.id) || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(b, f) : (b.piso || 0) === (f.piso || 0))) return; const s_ = saidaBotijao(b), d = Math.hypot(s_.x - e.x, s_.z - e.z); if (d <= bd) { bd = d; best = b; } }); if (best) { usados.add(best.id); GAS.lig.set(f.id, { b: best, d: bd }); } });
    return GAS.lig;
  }
  function gasOk(f, avisar) {
    if (!ehFogaoGas(f)) return true; if (f.fogao && f.fogao.encanado) return true; const m = mapa(), L = ligacoes(m).get(f.id);
    let msg = null; if (!L) msg = '🔥 Sem gás: coloque um botijão P13 com a saída do regulador a até 1,25 m da entrada de gás do fogão (atrás, à direita) — a mangueira liga sozinha — ou marque "gás encanado".'; else { const g = estGas(L.b); if (g.valvula === 'fechada') msg = '🔥 O registro do botijão está fechado (E no botijão abre).'; else if (g.nivel <= 0.01) msg = '🔥 O botijão está vazio — troque (painel do botijão).'; }
    if (msg && avisar) toast(msg, 3600); return !msg;
  }
  function consumirGas(R, f, dt) {
    const o = R.o; if (!ehFogaoGas(o)) return; const acesas = f.bocas.some((n) => n > 0) || f.forno; if (!acesas) return;
    if (!gasOk(o, false)) { f.bocas = f.bocas.map(() => 0); f.forno = 0; gravar(o.id, { fogao: f }); toast('🔥 As chamas apagaram: ' + (o.fogao && o.fogao.encanado ? 'sem gás.' : 'acabou o gás ou o registro foi fechado.'), 2800); return; }
    if (o.fogao && o.fogao.encanado) return; const L = ligacoes(mapa()).get(o.id); if (!L) return;
    const kgh = f.bocas.reduce((s_, n) => s_ + KG_H[n], 0) + (f.forno ? KG_FORNO : 0), g = estGas(L.b); g.nivel = Math.max(0, g.nivel - kgh * dt * GAS.vel / 3600); L.b.gas = g;
    R.est._gt = (R.est._gt || 0) + dt; if (R.est._gt > 5 || g.nivel <= 0) { R.est._gt = 0; gravar(L.b.id, { gas: Object.assign({}, g, { nivel: +g.nivel.toFixed(4) }) }); }
  }
  function alternarRegistro(b) {
    const g = estGas(b); g.valvula = g.valvula === 'fechada' ? 'aberta' : 'fechada';
    /* [293ª] "Deve ser possível colocar fogo no botijão, fazendo parar de pegar fogo ao desligar a válvula": fechar o registro corta o gás e a chama apaga */
    const apagou = g.valvula === 'fechada' && g.fogo; if (apagou) g.fogo = false;
    gravar(b.id, { gas: g }); clique(b.id); toast(apagou ? '🧯 Registro fechado — sem gás, o fogo apagou.' : g.valvula === 'aberta' ? '🛢️ Registro aberto' : '🛢️ Registro fechado', apagou ? 2600 : 1400); return g.valvula;
  }
  function quadroGas(R) { const g = estGas(R.o); if (R.P.manopla) R.P.manopla.rotation.y += ((g.valvula === 'fechada' ? Math.PI / 2 : 0) - R.P.manopla.rotation.y) * 0.25; }
  /** Mangueiras (malhas só do 3D): tubo de PVC transparente com tarja amarela, com barriga, entre o regulador e o fogão. */
  function mangueiras(view, E) {
    const m = view._map, T = E.THREE || window.THREE; if (!T || !E.scene) return; const L = ligacoes(m), vivos = new Set();
    L.forEach((lg, fid) => {
      const f = (m.objects || []).find((q) => q.id === fid); if (!f) return; const b = lg.b, base = (o) => { const g = E._group && E._group.children.find((x) => x.userData && x.userData.pick && x.userData.pick.ref === o); return g ? g.position.y : (+o.elevacao || 0); };
      const e = entradaFogao(f), s_ = saidaBotijao(b), y0 = base(b) + s_.y, y1 = base(f) + e.y, sig = [s_.x, s_.z, y0, e.x, e.z, y1].map((v) => v.toFixed(3)).join(','), k = fid + '|' + b.id; vivos.add(k);
      let M = GAS.mang.get(k); if (M && M.sig === sig && M.g.parent) return; if (M && M.g.parent) M.g.parent.remove(M.g);
      const dist = Math.hypot(e.x - s_.x, e.z - s_.z), barriga = Math.max(0.05, (MANG_MAX - dist) * 0.35) + 0.08, ym = Math.min(y0, y1) - barriga;
      const pts = [new T.Vector3(s_.x, y0, s_.z), new T.Vector3(s_.x + (e.x - s_.x) * 0.12, y0 - 0.06, s_.z + (e.z - s_.z) * 0.12), new T.Vector3((s_.x + e.x) / 2, Math.max(0.03, ym), (s_.z + e.z) / 2), new T.Vector3(e.x - (e.x - s_.x) * 0.1, y1 - 0.02, e.z - (e.z - s_.z) * 0.1), new T.Vector3(e.x, y1, e.z)];
      const curva = new T.CatmullRomCurve3(pts), g = new T.Group(); g.userData.mangueiraGas = k;
      if (!GAS.matM) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const gg = cv.getContext('2d'); gg.fillStyle = '#e2e8f0'; gg.fillRect(0, 0, 64, 8); gg.fillStyle = '#facc15'; gg.fillRect(0, 2, 64, 3); const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1, 1); GAS.matM = new T.MeshStandardMaterial({ map: tx, roughness: 0.35, transparent: true, opacity: 0.85 }); GAS.matA = new T.MeshStandardMaterial({ color: 0xc0c4c9, metalness: 0.8, roughness: 0.3 }); }
      g.add(new T.Mesh(new T.TubeGeometry(curva, 24, 0.0075, 8, false), GAS.matM));
      [pts[0], pts[4]].forEach((p) => { const a = new T.Mesh(new T.TorusGeometry(0.011, 0.003, 6, 12), GAS.matA); a.position.copy(p); a.lookAt(p.clone().add(curva.getTangent(p === pts[0] ? 0 : 1))); g.add(a); });   /* abraçadeiras */
      E.scene.add(g); GAS.mang.set(k, { g, sig });
    });
    GAS.mang.forEach((M, k) => { if (!vivos.has(k)) { if (M.g.parent) M.g.parent.remove(M.g); GAS.mang.delete(k); } });
  }
  function htmlGas(o) {
    const g = estGas(o), cheio = kgCheio(o), m = mapa(), f = m && [...ligacoes(m).entries()].find(([, L]) => L.b.id === o.id), fo = f && (m.objects || []).find((q) => q.id === f[0]);
    return '<div class="map-panel-section eletroGas"><div class="map-panel-section-title">🛢️ ' + esc(o.nome || 'Botijão de gás') + '</div>'
      + '<div style="font-size:12px;line-height:1.5">Gás: <b>' + g.nivel.toFixed(2) + ' kg</b> de ' + cheio + ' kg (' + Math.round(100 * g.nivel / cheio) + ' %) · Registro: <b data-gest>' + (g.valvula === 'fechada' ? '🔒 fechado' : '🔓 aberto') + '</b><br>' + (fo ? '🔗 Mangueira ligada a <b>' + esc(fo.nome || 'fogão') + '</b> (' + f[1].d.toFixed(2) + ' m de ' + MANG_MAX + ' m)' : '⛓️ Sem fogão ao alcance da mangueira (1,25 m)') + '<br><span style="opacity:.75">Regulador 2,8 kPa / 2 kg/h (NBR 8473) · mangueira PVC com tarja amarela, máx. 1,25 m, validade 5 anos (NBR 8613). Teste de vazamento: espuma de sabão na conexão.</span></div>'
      + '<label class="map-panel-field"><span>Velocidade do consumo</span><select data-gvel>' + [[1, 'Real'], [60, '60×'], [600, '600×'], [3600, '3600× (1 h/s)']].map(([v, t]) => '<option value="' + v + '"' + (GAS.vel === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn btn-sm" data-ga="reg">' + (g.valvula === 'fechada' ? '🔓 Abrir' : '🔒 Fechar') + ' o registro</button><button type="button" class="btn btn-sm" data-ga="troca">🔁 Trocar por um cheio</button></div></div>';
  }
  function wireGas(panel, obj, ctx, salvar) {
    const q = (s_) => panel.querySelector('.eletroGas ' + s_); if (!q('[data-ga]')) return;
    q('[data-gvel]').addEventListener('change', (e) => { GAS.vel = +e.target.value || 1; });
    /* [285ª] "Quando o registro já estiver aberto/fechado, o botão deve trocar ('Abrir o registro' × 'Fechar o registro') e o cadeado ser de acordo":
       o painel não era redesenhado ao clicar (nem quando o registro mudava pelo E no 3D) — o botão e o estado agora acompanham o objeto vivo */
    const vivo = () => { const m = mapa(); return (m && (m.objects || []).find((x) => x.id === obj.id)) || obj; };
    const sincr = () => { const g = estGas(vivo()), b = q('[data-ga="reg"]'), st = q('[data-gest]'); if (b) { const t = g.valvula === 'fechada' ? '🔓 Abrir o registro' : '🔒 Fechar o registro'; if (b.textContent !== t) b.textContent = t; b.title = g.valvula === 'fechada' ? 'O registro está fechado — clique para abrir' : 'O registro está aberto — clique para fechar'; } if (st) { const t = g.valvula === 'fechada' ? '🔒 fechado' : '🔓 aberto'; if (st.textContent !== t) st.textContent = t; } };
    panel.querySelectorAll('.eletroGas [data-ga]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.ga === 'reg') { const v = alternarRegistro(obj); obj.gas = Object.assign(estGas(obj), { valvula: v }); salvar({ gas: obj.gas }); } else { obj.gas = { nivel: kgCheio(obj), valvula: 'aberta' }; salvar({ gas: obj.gas }); toast('🛢️ Botijão trocado: ' + kgCheio(obj) + ' kg.'); } sincr(); }));
    sincr(); const tSin = setInterval(() => { if (!panel.isConnected || !q('[data-ga="reg"]')) { clearInterval(tSin); return; } sincr(); }, 500);
  }
  /* painel do fogão: origem do gás */
  function htmlFogao(o) {
    if (!ehFogaoGas(o)) return '<div class="map-panel-section"><div class="map-panel-section-title">⚡ Indução</div><div style="font-size:12px">Não usa gás: E numa zona liga (potência 1–3).</div></div>';
    const m = mapa(), L = m && ligacoes(m).get(o.id), g = L && estGas(L.b);
    return '<div class="map-panel-section eletroFog"><div class="map-panel-section-title">🔥 Gás do fogão</div><div style="font-size:12px;line-height:1.5">' + (o.fogao && o.fogao.encanado ? '🏠 Gás encanado (rede de rua/central).' : L ? '🛢️ ' + esc(L.b.nome || 'Botijão') + ': ' + g.nivel.toFixed(2) + ' kg · registro ' + (g.valvula === 'fechada' ? '<b style="color:#ef4444">fechado</b>' : 'aberto') + ' · mangueira ' + L.d.toFixed(2) + ' m' : '<b style="color:#ef4444">Sem gás</b> — coloque um botijão a até 1,25 m da entrada (atrás, à direita).') + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-fenc' + (o.fogao && o.fogao.encanado ? ' checked' : '') + ' style="width:auto"> <span>Gás encanado (sem botijão)</span></label></div>';
  }
  function wireFogao(panel, obj, ctx, salvar) { const c = panel.querySelector('.eletroFog [data-fenc]'); if (c) c.addEventListener('change', () => { const f = Object.assign(estFog(obj), { encanado: c.checked }); obj.fogao = f; salvar({ fogao: f }); GAS._t = 0; }); }
  /* 2D: mangueira (amarela) e nível do botijão */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, Rr) => {
    const m = Rr.mapData || mapa(); if (!m) return; const L = ligacoes(m); const bots = (m.objects || []).filter((o) => o.tipo === 'botijao-gas'); if (!L.size && !bots.length) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    L.forEach((lg, fid) => { const f = (m.objects || []).find((q) => q.id === fid); if (!f) return; const a = Rr.worldToScreen(saidaBotijao(lg.b).x, saidaBotijao(lg.b).z), b = Rr.worldToScreen(entradaFogao(f).x, entradaFogao(f).z); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2 + 8, (a.y + b.y) / 2 + 8, b.x, b.y); ctx.stroke(); });
    if (Rr.view.zoom > 60) bots.forEach((o) => { const g = estGas(o), p = Rr.worldToScreen(o.x, o.y); ctx.fillStyle = g.valvula === 'fechada' ? '#ef4444' : '#22c55e'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('GLP ' + Math.round(100 * g.nivel / kgCheio(o)) + '%', p.x, p.y - 18); });
    ctx.restore();
  });

  // ─────────────────────────── laço e interação ───────────────────────────
  function garantirRT(o) {
    let R = RT.get(o.id); if (R && R.g && R.g.parent) return R;
    const E = V3() && V3()._engine; if (!E || !E._group) return null; let g = E._group.children.find((x) => x.userData && x.userData.pick && x.userData.pick.ref === o);
    /* [360ª] "ao pressionar 'E', em algum momento, não funcionava, apenas aparecia a notificação" — o PORQUÊ: o grupo 3D da máquina só era
       procurado entre os filhos DIRETOS do grupo da cena e pela MESMA referência do objeto. Em mapas grandes os objetos ficam dentro de
       grupos de setor/lote (e o objeto do mapa da tela pode ser outra cópia do mesmo id): não achava, e o "executar" do E não fazia nada —
       só aparecia o nome da ação. Agora a busca desce a árvore e compara pelo id. */
    if (!g) { E._group.traverse((x) => { if (g || !x.userData) return; const rf = (x.userData.pick && x.userData.pick.ref) || x.userData.objRef; if (rf && rf.id === o.id && x.userData.parte == null && (x.isGroup || x.type === 'Group')) g = x; }); }
    if (!g) { E._group.traverse((x) => { if (g || !x.userData) return; const rf = (x.userData.pick && x.userData.pick.ref) || x.userData.objRef; if (rf && rf.id === o.id) { let q = x; while (q.parent && q.parent !== E._group && !(q.parent.userData && q.parent.userData.setor)) { const pr = q.parent.userData && ((q.parent.userData.pick && q.parent.userData.pick.ref) || q.parent.userData.objRef); if (!pr || pr.id !== o.id) break; q = q.parent; } g = q; } }); }
    if (!g) return null;
    R = { g, o, P: partes(g), tipo: o.tipo, m: null, est: R ? R.est : {}, T: E.THREE || window.THREE, base: { x: g.position.x, z: g.position.z } };
    if (o.tipo === 'cafeteira' && !R.P.vapor && R.T) { const v = new R.T.Group(); const box = new R.T.Box3().setFromObject(g); v.position.set(0, box.max.y - g.position.y + 0.01, 0); for (let i = 0; i < 5; i++) { const s = new R.T.Mesh(new R.T.SphereGeometry(0.012 + i * 0.003, 8, 5), new R.T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false })); s.position.set((i % 2 ? 1 : -1) * 0.006, i * 0.025, 0); v.add(s); } v.visible = false; g.add(v); R.vaporExtra = v; }
    RT.set(o.id, R); return R;
  }
  function quadro(dt, view, E) {
    if (!E || !E.scene) return; dt = Math.min(0.1, dt || 0.016);
    if ((GAS.mang.size || !(window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view && view._map, /^(fogao|botijao-gas|cooktop)/))) && (!GAS._tm || performance.now() - GAS._tm > 400)) { GAS._tm = performance.now(); try { mangueiras(view, E); } catch (e) { if (!GAS._err) { GAS._err = true; console.warn('[Eletro] mangueiras', e); } } }
    if (!RT.size) return;
    RT.forEach((R, id) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (p !== E.scene) { RT.delete(id); const o0 = (view._map && view._map.objects || []).find((q) => q.id === id) || R.o; const R2 = o0 && garantirRT(o0); if (R2) { R2.est = R.est; if (R.tf && !R2.tf) R2.tf = R.tf; } return; }   /* [360ª] o grupo foi trocado (refeito, agrupado num setor): reencontra pelo id e mantém o estado da lavagem */
      const o = (view._map && view._map.objects || []).find((q) => q.id === id) || R.o; R.o = o;
      try { if (o.tipo === 'maquina-lavar') quadroLav(R, dt); else if (o.tipo === 'fogao') quadroFog(R, dt); else if (o.tipo === 'cafeteira') quadroCafe(R, dt); else if (o.tipo === 'botijao-gas') quadroGas(R); else quadroEtc(R, dt); } catch (e) { if (!R._err) { R._err = true; console.warn('[Eletro]', o.tipo, e); } }
    });
  }
  function regE() {
    const I = window.Interacao; if (!I || !I.registrar || regE.feito) return; regE.feito = true;
    I.registrar({ id: 'eletro', prioridade: 24, alvo(m, view) {
      const o = m.obj; if (!o) return null;
      if (o.tipo === 'maquina-lavar' && m.parte && /^(display|botao)$/.test(m.parte)) return { rotulo: 'abrir o painel da máquina', executar: () => janelaLav(o) };   /* [360ª] */
      if (o.tipo === 'maquina-lavar') { const R = garantirRT(o), S = R ? estLav(R) : null; return { rotulo: S && S.estado === 'lavando' ? 'pausar a lavagem' : 'iniciar a lavagem (' + ((programasDe(o)[cfgLav(o).programa] || {}).rot || '') + ')', executar: () => { const R2 = garantirRT(o); if (!R2) return; if (estLav(R2).estado === 'lavando') pausarLav(R2); else iniciarLav(R2); } }; }
      if (o.tipo === 'fogao') {
        const md = mod(o), H = (ObjDet.REG.fogao.modelos[md] || {}).h || 0.86, a = o.angulo || 0, dx = m.ponto ? m.ponto.x - o.x : 0, dz = m.ponto ? m.ponto.z - o.y : 0, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a);
        const base = (+o.elevacao || 0) + ((window.Mapping && Mapping.alturaPiso && Mapping.alturaPiso(view && view._map, o.piso || 0)) || 0), y = m.ponto ? m.ponto.y - base : H;
        if (/piso_/.test(md) && y < H - 0.12) { const f = estFog(o); return { rotulo: f.forno ? 'desligar o forno' : 'ligar o forno (180 °C)', executar: () => alternarForno(o) }; }
        const bs = bocasDe(md); let bi = 0, bd = 1e9; bs.forEach(([x, z], i) => { const d = Math.hypot(lx - x, lz - z); if (d < bd) { bd = d; bi = i; } }); const n = estFog(o).bocas[bi];
        return { rotulo: (md === 'cooktop_inducao' ? 'zona ' : 'boca ') + (bi + 1) + ': ' + (n === 0 ? 'acender (alta)' : n === 3 ? 'apagar' : 'baixar para ' + NIV_F[n + 1]), executar: () => { alternarBoca(o, bi); } };
      }
      if (o.tipo === 'cafeteira') return { rotulo: 'fazer café', executar: () => fazerCafe(o) };
      if (o.tipo === 'botijao-gas') { garantirRT(o); return { rotulo: (estGas(o).valvula === 'fechada' ? 'abrir' : 'fechar') + ' o registro do botijão (' + estGas(o).nivel.toFixed(1) + ' kg)' + (estGas(o).fogo && estGas(o).valvula !== 'fechada' ? ' — 🔥 apaga o fogo' : ''), executar: () => alternarRegistro(o) }; }
      if (/^(liquidificador|chaleira-eletrica|torradeira|air-fryer|lava-loucas|secadora|coifa)$/.test(o.tipo)) { garantirRT(o); return { rotulo: (lig(o) ? 'desligar ' : 'ligar ') + (ObjDet.REG[o.tipo] ? ObjDet.REG[o.tipo].rotulo.toLowerCase() : o.tipo), executar: () => { gravar(o.id, { ligado: !lig(o) }); clique(o.id); } }; }
      return null;
    } });
  }
  function instalar() { regE(); if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !instalar._q) { instalar._q = true; EnvironmentTimeSystem.porQuadro.push(quadro); } return regE.feito && instalar._q; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }
  document.addEventListener('DOMContentLoaded', instalar);

  // ─────────────────────────── documentação ───────────────────────────
  const DOCS = {
    'maquina-lavar': { r: 'Máquina de lavar roupas que funciona: programas, níveis de água, etapas e centrifugação.', u: 'Escolha o programa nas propriedades (ou deixe o padrão) e aperte E perto dela no 3D para iniciar/pausar. Abrir a tampa/porta pausa. "Velocidade da simulação" acelera o ciclo (60× = 1 minuto por segundo).', m: 'Carga superior digital 106 × 63 × 71 cm (13 kg); mecânica 98 × 60 × 66 cm (11 kg); frontal 85 × 60 × 63 cm (11 kg, 1200 rpm); lava e seca 85 × 60 × 65 cm; tanquinho 95 × 52 × 55 cm.', faz: 'Enche, deixa de molho, lava (agitador oscilando ou tambor girando nos dois sentidos), drena, enxágua, aquece (frontal), centrifuga com vibração e avisa com bipes no fim. No modelo mecânico o botão é o timer: gira sozinho de 6 em 6°, e a posição no mostrador define a etapa.', teclas: 'E — iniciar/pausar · E/clique duplo na tampa, porta ou gaveta de sabão — abrir/fechar' },
    fogao: { r: 'Fogão de piso, cooktop a gás, cooktop de indução e fogão industrial com bocas que acendem e forno.', u: 'Aponte para uma boca e aperte E: alta → média → baixa → apaga. Abaixo do tampo (fogão de piso), E liga/desliga o forno; a porta do forno abre com E/clique duplo.', m: '4 bocas 50 × 60 × 86 cm (forno 58 L); 5 bocas 76 × 62 × 88 cm; cooktop a gás 58 × 50 × 8 cm; indução 59 × 52 × 6 cm; industrial 62 × 32 × 80 cm.', faz: 'Chama azul tremulando proporcional ao nível, botões girando, faíscas (cliques) ao acender, luz e resistência do forno, zonas de indução em brasa e display. Fogão a gás só acende com gás: botijão a até 1,25 m (mangueira) com o registro aberto, ou "gás encanado" no painel; o botijão vai esvaziando.', teclas: 'E — boca/forno · E/clique duplo — porta do forno' },
    'botijao-gas': { r: 'Botijão de gás GLP (P13 e P13 Leve: 13 kg; cilindro P45: 45 kg) com válvula, regulador de baixa pressão (2,8 kPa, 2 kg/h) com registro e mangueira de PVC até o fogão.', u: 'Com um fósforo aceso na mão (caixa de fósforos na mão + R), mire o regulador com o registro aberto e aperte E: o gás pega fogo; fechar o registro (E) corta o gás e apaga. Coloque o botijão com a saída do regulador a até 1,25 m da entrada de gás do fogão (atrás, à direita): a mangueira liga sozinha (3D e 2D). E no botijão abre/fecha o registro. O painel mostra o gás que resta, a velocidade do consumo e "Trocar por um cheio".', m: 'P13: Ø 36 × 47 cm, tara 14,5 kg (Leve: 8,5 kg), 13 kg de GLP. P45: Ø 37 × 129 cm. Mangueira máx. 1,25 m (NBR 8613).', faz: 'Alimenta o fogão: cada boca gasta 0,07–0,21 kg/h e o forno 0,25 kg/h; vazio ou com o registro fechado, as chamas apagam.', teclas: 'E — abrir/fechar o registro' },
    liquidificador: { r: 'Liquidificador com copo de vidro.', u: 'E liga/desliga.', m: '18 × 20 × 42 cm', faz: 'Lâminas girando e vórtice no copo.' },
    'chaleira-eletrica': { r: 'Chaleira elétrica 1,7 L.', u: 'E liga; desliga sozinha ao ferver (75 s).', m: '22 × 16 × 25 cm', faz: 'LED azul, vapor e desligamento automático.' },
    torradeira: { r: 'Torradeira de 2 fatias.', u: 'E abaixa a alavanca; o pão doura e pula sozinho.', m: '28 × 17 × 19 cm', faz: 'Pão descendo, dourando e pulando.' },
    'air-fryer': { r: 'Fritadeira sem óleo 4 L.', u: 'E liga (90 s); a gaveta abre com E/clique duplo.', m: '29 × 36 × 33 cm', faz: 'Display com temperatura e tempo.' },
    'lava-loucas': { r: 'Lava-louças 12 serviços.', u: 'E liga; porta basculante abre.', m: '60 × 60 × 85 cm', faz: 'Display com o tempo restante.' },
    secadora: { r: 'Secadora frontal 10 kg.', u: 'E liga.', m: '60 × 62 × 85 cm', faz: 'Tambor girando nos dois sentidos.' },
    coifa: { r: 'Coifa de parede 60 cm.', u: 'E liga o exaustor e as luzes. Coloque a 65–75 cm acima do fogão.', m: '60 × 50 × 70 cm', faz: 'Luzes de LED.' },
  };
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; Object.keys(DOCS).forEach((k) => { D_[k] = Object.assign({}, D_[k] || {}, DOCS[k]); }); if (D_.cafeteira) D_.cafeteira.u = (D_.cafeteira.u || '') + ' E perto dela faz café (vapor, café subindo na jarra/xícara e aviso "☕ pronto"). Modelos novos: italiana (moka), prensa francesa e superautomática.'; return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }

  window.Eletrodomesticos = { janelaLav, recursosLav, RT, LAV, PROG_SUP, PROG_FRONT, PROG_SECA, DIAL, MARCAS, programasDe, cfgLav, etapaLav, iniciarLav, pausarLav, cancelarLav, alternarBoca, alternarForno, fazerCafe, garantirRT, estFog, bocasDe, GAS, ligacoes, gasOk, estGas, alternarRegistro, entradaFogao, saidaBotijao };
})();
