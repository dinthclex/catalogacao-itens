/* js/core/HVACSystem.js — [163ª rodada, 05/10/2026] Climatização de grande porte e simulação térmica por cômodo (window.HVACSystem).
 *
 * Pedido (prompt 11, pilar 1): "Chiller central (área técnica externa), Torre de resfriamento, Fan Coils (evaporadoras de embutir no teto) e
 * Termostatos de parede [...] os Chillers se conectam aos Fan Coils pelas tubulações hidráulicas em 3D (fluxo de água gelada) [...] o Chiller é carga
 * pesada TRIFÁSICA equilibrada e o consumo dele entra no Quadro Geral [...] cada cômodo (RoomZone) calcula roomTemperature [...] sobe com os PCs ativos
 * (+0,5 °C/h por PC), lâmpadas e a temperatura externa; fan coils com energia e água gelada derrubam até o setpoint do termostato [...] mapa térmico
 * por shader (azul ≤ 18 °C, verde ~22 °C, vermelho ≥ 28 °C)".
 *
 * MODELO TÉRMICO (1 nó por cômodo — método de capacitância concentrada):
 *     C · dT/dt = Q_interno + UA · (T_externa − T) − Q_fancoil
 *   C  = 54 kJ/K por m² de piso (ar + móveis + superfícies internas). Calibrado pelo pedido: 1 PC de 150 W num cômodo de 20 m² sem perdas sobe
 *        150 W · 3600 s / (54 kJ/K · 20 m²) = 0,5 °C/h.
 *   UA = 2,5 W/K por m² de piso (paredes, janelas e infiltração — ordem de grandeza de escritório).
 *   Q_interno (W, ASHRAE/NBR 16401): PCs ligados (potência da fonte — quase toda vira calor), lâmpadas acesas, aparelhos ligados, pessoas (opcional,
 *        75 W sensível cada).
 *   Q_fancoil: capacidade nominal × modulação proporcional (0 no setpoint, 100 % a +1 °C), só com energia E água gelada (chiller ligado, energizado e
 *        ligado ao fan coil pela tubulação de água).
 *   Integração por subpassos de 60 s simulados (estável mesmo com o relógio a 3600×).
 * CHILLER: carga térmica = Σ Q_fancoil; potência elétrica = carga / COP + bombas de água gelada (vazão variável: 1,5 % da capacidade × fração da carga, mín. 25 %; 0,1 × 1,5 % parado). COP de condensação a ar cai com o calor externo:
 *   COP = 3,0 − 0,05 · (T_ext − 30) (chiller a ar: EER ≈ 10,3 Btu/Wh ≈ 3,0 W/W nas condições nominais). A potência entra no sistema elétrico como aparelho
 *   TRIFÁSICO (fp 0,82 — motores de compressor) e é atualizada no máximo a cada 5 s (variação > 5 %).
 * ÁGUA GELADA (7 °C ida / 12 °C retorno): fan coil e chiller ligados por TUBULAÇÃO hidráulica (rotas de água fria/quente do app) — grafo de trechos
 *   cujas pontas se tocam (≤ 0,4 m); o chiller e o fan coil precisam estar a ≤ 1,5 m de alguma ponta da mesma rede. Opção "ligação virtual" (sem tubo).
 *
 * DADOS: obj.hvac = { ligado, setpoint (termostato), capacidade (W), ligacao:'tubulacao'|'virtual' }; map.hvac = { comodos:{ id:{ T } }, pessoas:{ id:n } }.
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, TM = () => window.TimeManager, E = () => window.Eletrica, N = () => window.EletricaNucleo;
  const C_M2 = 54000, UA_M2 = 2.5, PESSOA_W = 75;
  const CHILLERS = { chiller_ar: { rotulo: 'Chiller condensação a ar (≈ 60 TR)', capacidade: 210000, cop: 3.0, w: 2.25, d: 2.4, h: 2.3 } };
  const FANCOIL_CAP = 7000;   // W (cassete 4 vias ~ 24.000 BTU/h com água 7/12 °C)

  const dadosDe = (o) => Object.assign({ ligado: true, setpoint: 22, capacidade: o.tipo === 'fancoil' ? FANCOIL_CAP : o.tipo === 'chiller_ar' ? CHILLERS.chiller_ar.capacidade : 0, ligacao: 'tubulacao' }, o.hvac || {});

  // ─────────────── malhas ───────────────
  function construirChiller(eng, obj, baseY, wf, cw) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY), s = CHILLERS.chiller_ar;
    const corpo = new T.Mesh(new T.BoxGeometry(s.w, s.h * 0.75, s.d), mk(0xd5d9de)); corpo.position.y = s.h * 0.375; g.add(corpo);
    for (let i = 0; i < 2; i++) { const v = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.12, 24), mk(0x3a3f47)); v.position.set(0, s.h * 0.75 + 0.06, -0.55 + i * 1.1); g.add(v);
      const pas = new T.Group(); pas.position.set(0, s.h * 0.75 + 0.13, -0.55 + i * 1.1); for (let k = 0; k < 4; k++) { const p = new T.Mesh(new T.BoxGeometry(0.7, 0.01, 0.12), mk(0x23272d)); p.rotation.y = k * Math.PI / 4; pas.add(p); } pas.userData.hvacVentilador = true; g.add(pas); }
    for (const lado of [-1, 1]) { const al = new T.Mesh(new T.BoxGeometry(0.01, s.h * 0.6, s.d * 0.95), mk(0x9aa1a8)); al.position.set(lado * (s.w / 2 + 0.005), s.h * 0.4, 0); g.add(al); }   // serpentinas (aletas do condensador) nas laterais
    [[0.25, 0x2c6fd1], [-0.25, 0x2c6fd1]].forEach(([z, c]) => { const t = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.4, 14), mk(c)); t.rotation.z = Math.PI / 2; t.position.set(-s.w / 2 - 0.2, 0.5, z); g.add(t); });
    IT().pick(eng, obj, g, s.w, s.h, s.d, baseY + s.h / 2);
    return reg(eng, obj, g);
  }
  function construirTorre(eng, obj, baseY, wf, cw) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY);
    const c = new T.Mesh(new T.CylinderGeometry(1.0, 1.2, 2.2, 24), mk(0x6b8fb3)); c.position.y = 1.1; g.add(c);
    const topo = new T.Mesh(new T.CylinderGeometry(0.75, 0.9, 0.35, 24), mk(0x50565e)); topo.position.y = 2.38; g.add(topo);
    const pas = new T.Group(); pas.position.y = 2.6; for (let k = 0; k < 4; k++) { const p = new T.Mesh(new T.BoxGeometry(1.3, 0.015, 0.16), mk(0x23272d)); p.rotation.y = k * Math.PI / 4; pas.add(p); } pas.userData.hvacVentilador = true; g.add(pas);
    IT().pick(eng, obj, g, 2.4, 2.7, 2.4, baseY + 1.35); return reg(eng, obj, g);
  }
  function construirFancoil(eng, obj, baseY, wf, cw) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY);
    const corpo = new T.Mesh(new T.BoxGeometry(0.84, 0.25, 0.84), mk(0xc9ced4)); corpo.position.y = 0.15; g.add(corpo);
    const painel = new T.Mesh(new T.BoxGeometry(0.95, 0.035, 0.95), mk(0xf4f5f6)); painel.position.y = 0.0; g.add(painel);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s = new T.Mesh(new T.BoxGeometry(0.62, 0.006, 0.07), mk(0x8a9097)); s.position.set(Math.sin(a) * 0.36, -0.016, Math.cos(a) * 0.36); s.rotation.y = a; g.add(s); }
    const grelha = new T.Mesh(new T.BoxGeometry(0.5, 0.006, 0.5), mk(0xdfe2e6)); grelha.position.y = -0.017; g.add(grelha);
    const led = new T.Mesh(new T.SphereGeometry(0.008, 8, 6), wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x222222, emissive: 0x3aa0ff, emissiveIntensity: 0 })); led.position.set(0.4, -0.02, 0.4); g.add(led);
    IT().pick(eng, obj, g, 0.95, 0.3, 0.95, baseY + 0.1); const rt = reg(eng, obj, g); rt.led = led; return rt;
  }
  function construirTermostato(eng, obj, baseY, wf, cw) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY);
    g.add(new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.022), mk(0xf4f5f6)));
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    const tela = new T.Mesh(new T.PlaneGeometry(0.066, 0.05), wf ? mk(0) : new T.MeshBasicMaterial({ map: tex })); tela.position.set(0, 0.008, 0.0115); g.add(tela);
    IT().pick(eng, obj, g, 0.09, 0.09, 0.03, baseY); const rt = reg(eng, obj, g); rt.tela = { cv, tex, sig: '' }; return rt;
  }
  function reg(eng, obj, g) { if (!eng._hvacRT) eng._hvacRT = new Map(); const ant = eng._hvacRT.get(obj.id); if (ant && ant.tela) ant.tela.tex.dispose(); const rt = { obj, grupo: g, vent: [] }; g.traverse((n) => { if (n.userData.hvacVentilador) rt.vent.push(n); }); eng._hvacRT.set(obj.id, rt); return rt; }

  // ─────────────── rede hidráulica (água gelada) ───────────────
  /** Grafo das rotas de tubulação hidráulica: componentes conexos pelas pontas (≤ 0,4 m). Devolve fn(ponto) → id do componente (≤ 1,5 m) ou null. */
  function redeHidraulica(map) {
    const CTS = window.CableTraySystem; if (!CTS) return () => null;
    const rotas = (map.objects || []).filter((o) => /^ct-(af|aq)-rota$/.test(o.tipo || '')).map((o) => { let pts = []; try { pts = CTS.pontosMundo ? CTS.pontosMundo(o) : []; } catch (e) { pts = []; } if (!pts || !pts.length) pts = ((o.calha && o.calha.pontos) || []).map((p) => (Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p)); return { id: o.id, pts: pts.map((p) => [p.x != null ? p.x : p[0], p.z != null ? p.z : (p.y != null ? p.y : p[1])]) }; }).filter((r) => r.pts.length);
    const pai = {}; const acha = (a) => (pai[a] === a ? a : (pai[a] = acha(pai[a]))); rotas.forEach((r) => { pai[r.id] = r.id; });
    for (let i = 0; i < rotas.length; i++) for (let j = i + 1; j < rotas.length; j++) { const A = rotas[i], B = rotas[j]; if (A.pts.some((p) => B.pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 0.4))) pai[acha(A.id)] = acha(B.id); }
    return (x, z) => { for (const r of rotas) if (r.pts.some((p) => Math.hypot(p[0] - x, p[1] - z) <= 1.5)) return acha(r.id); return null; };
  }

  /** [378ª] em que cômodo está cada peça e a rede de água gelada: só são refeitos quando alguma coisa muda de lugar. CAUSA: a cada passo da simulação (10
   *  por segundo) todas as peças do mapa eram testadas contra todos os cômodos; na torre do projeto de exemplo (8.847 × 112) isso era o maior gasto da
   *  lógica, uns 3 ms por quadro. A conferência agora é uma soma das posições. */
  let lugAnt = null;
  function lugares(H, map, objs, cs) {
    let h = objs.length * 7 + cs.length * 13, n = 0;
    const p = (v) => { n = (n + 1) % 9973; h = (h * 1.000003 + (+v || 0) * (n + 1)) % 1e12; };
    for (let i = 0; i < objs.length; i++) { const o = objs[i], ed = o.edificio; p(o.x); p(o.y); p((o.piso || 0) + (ed && +ed.andar || 0) * 101); if (o.tipo === 'ct-af-rota' || o.tipo === 'ct-aq-rota') { p(o.angulo); (((o.calha || {}).pontos) || []).forEach((q) => { if (Array.isArray(q)) { p(q[0]); p(q[1]); p(q[2]); } else { p(q.x); p(q.y); p(q.z); } }); } }
    for (let i = 0; i < cs.length; i++) { const c = cs[i]; p(c.piso); (c.pontos || []).forEach((q) => { p(q.x); p(q.y); }); }
    if (lugAnt && lugAnt.map === map && lugAnt.h === h && lugAnt.cs.length === cs.length && lugAnt.cs.every((c, i) => c === cs[i].id)) { const v = lugAnt; if (objs.length === v.lista.length && objs.every((o, i) => o === v.lista[i])) return v; }
    const porComodo = new Map(cs.map((c) => [c.id, []])); objs.forEach((o) => { const c = H.comodoDe(map, o, cs); if (c) porComodo.get(c.id).push(o); });
    return (lugAnt = { map, h, lista: objs.slice(), cs: cs.map((c) => c.id), porComodo, rede: redeHidraulica(map) });
  }

  const HVACSystem = {
    CHILLERS, FANCOIL_CAP,
    mapaTermico: false,
    dados(map) { map = map || IT().mapaAtivo(); if (!map) return null; const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.hvac); if (outro && !map.hvac) map.hvac = outro.hvac; map.hvac = map.hvac || {}; map.hvac.comodos = map.hvac.comodos || {}; map.hvac.pessoas = map.hvac.pessoas || {}; IT().mapas().forEach((m) => { if (m.id === map.id) m.hvac = map.hvac; }); return map.hvac; },
    comodos(map) { const cs = (map.eletrica && map.eletrica.comodos) || []; if (!cs.length && E()) { try { E().sincronizarComodos(map); } catch (e) { /* ignora */ } } return ((map.eletrica && map.eletrica.comodos) || []).filter((c) => (c.pontos || []).length >= 3); },
    comodoDe(map, o, cs) { const Z = N(); if (!Z) return null; return (cs || this.comodos(map)).find((c) => (c.piso || 0) === (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0)) && new Z.RoomZone(c).isDeviceInside({ x: o.x, y: o.y })) || null; },
    area(c) { return new (N().RoomZone)(c).area(); },
    /** O fan coil recebe água gelada? (chiller ligado+energizado e mesma rede hidráulica, ou ligação virtual) */
    aguaGelada(map, fc, ctx) {
      if (fc.hvac && fc.hvac.semAguaGelada) return { ok: false, motivo: 'Sem água gelada: a prumada do prédio está interrompida (chiller desligado ou trecho apagado).' };   /* [213ª] ModularBuildingEngine.reavaliar */
      const d = dadosDe(fc), chillers = ctx.chillers.filter((c) => dadosDe(c).ligado && energia(map, c).ok);
      if (!chillers.length) return { ok: false, motivo: 'Sem chiller ligado e com energia.' };
      if (d.ligacao === 'virtual') return { ok: true, chiller: chillers[0] };
      const rf = ctx.rede(fc.x, fc.y); if (rf == null) return { ok: false, motivo: 'Fan coil sem tubulação de água gelada por perto (≤ 1,5 m de uma rota hidráulica).' };
      const ch = chillers.find((c) => ctx.rede(c.x, c.y) === rf); return ch ? { ok: true, chiller: ch } : { ok: false, motivo: 'A tubulação do fan coil não chega a um chiller.' };
    },
    /** Carga térmica interna (W) de um cômodo. */
    cargaInterna(map, c, objsNo) {
      let W = 0; const Ee = E(), st = Ee && Ee.estado, simOn = !!(map.eletrica && map.eletrica.ativo && st && st.res && st.mapaId === map.id);
      objsNo.forEach((o) => {
        const S = window.PCSim, cl = S && S.classeDe(o.tipo);
        if (cl === 'desktop' || cl === 'notebook') { const r = S.rt[o.id]; if (r && r.fase && r.fase !== 'desligado') W += cl === 'notebook' ? 45 : 150; return; }
        const ce = Ee && Ee.classeDe(o.tipo);
        if (ce === 'lampada') { if (!simOn || st.res.alimentados.has(o.id)) W += (+Ee.eDe(o).potencia || 36) * 0.85; }
        else if (ce === 'aparelho' && o.tipo !== 'chiller_ar' && o.tipo !== 'fancoil' && o.tipo !== 'torre_resfriamento') { const e = Ee.eDe(o); if (e.ligado !== false && (!simOn || st.res.alimentados.has(o.id))) W += +e.potencia || 0; }
        else if (IR() && IR().def(o) && IR().energizado(map, o).ok) W += IR().def(o).watts || 0;
      });
      return W + (this.dados(map).pessoas[c.id] || 0) * PESSOA_W;
    },
    /** Passo térmico (dtH horas simuladas). */
    passo(dtH) {
      const map = IT().mapaAtivo(); if (!map || !TM() || !(dtH > 0)) return;
      const objs = map.objects || [], temHVAC = objs.some((o) => /^(chiller_ar|fancoil|termostato|torre_resfriamento)$/.test(o.tipo)); if (!temHVAC && !this.mapaTermico) return;
      const cs = this.comodos(map), dh = this.dados(map), Text = TM().estado.temperatura == null ? TM().temperaturaExterna() : TM().estado.temperatura;
      const lug = lugares(this, map, objs, cs), ctx = { chillers: objs.filter((o) => o.tipo === 'chiller_ar'), rede: lug.rede }, porComodo = lug.porComodo;
      let cargaChiller = 0; const estFc = {};
      cs.forEach((c) => {
        if (window.MapaExtenso && !MapaExtenso.comodoAtivo(c)) return;   /* [170ª] cômodo fora da vista (mapa extenso): simulação térmica hiberna, o estado fica parado */
        const st = dh.comodos[c.id] = dh.comodos[c.id] || { T: Text }; const A = Math.max(4, this.area(c)), C = C_M2 * A, UA = UA_M2 * A, no = porComodo.get(c.id) || [];
        const termo = no.find((o) => o.tipo === 'termostato'), sp = termo ? dadosDe(termo).setpoint : 22, fcs = no.filter((o) => o.tipo === 'fancoil');
        const Qint = this.cargaInterna(map, c, no); let restante = dtH * 3600;
        // disponibilidade de cada fan coil (energia + água gelada) avaliada 1× por passo; a modulação muda a cada subpasso
        const disp = fcs.map((fc) => { const d = dadosDe(fc); if (!d.ligado) return { fc, d, ok: false, motivo: 'desligado' }; const en = energia(map, fc); if (!en.ok) return { fc, d, ok: false, motivo: 'sem energia — ' + en.motivo }; const ag = this.aguaGelada(map, fc, ctx); return { fc, d, ok: ag.ok, motivo: ag.motivo, chiller: ag.chiller && ag.chiller.id }; });
        let Qfc = 0, modMed = 0, n = 0;
        while (restante > 0) {
          const dt = Math.min(60, restante); restante -= dt; Qfc = 0;
          const mod = Math.max(0, Math.min(1, (st.T - sp + 0.5) / 1.0));   // proporcional: 0 % meio grau abaixo do alvo, 100 % meio grau acima
          disp.forEach((x) => { if (x.ok) Qfc += x.d.capacidade * mod; });
          st.T += (Qint + UA * (Text - st.T) - Qfc) * dt / C; modMed += mod; n++;
        }
        modMed = n ? modMed / n : 0;
        disp.forEach((x) => { estFc[x.fc.id] = { on: x.ok && modMed > 0.01, mod: x.ok ? modMed : 0, motivo: x.ok ? (modMed > 0.01 ? '' : 'no setpoint') : x.motivo, chiller: x.chiller }; });
        Qfc = disp.reduce((a, x) => a + (x.ok ? x.d.capacidade * modMed : 0), 0);
        st.T = Math.round(st.T * 100) / 100; st.setpoint = sp; st.Qint = Math.round(Qint); st.Qfc = Math.round(Qfc); st.nome = c.rotulo; st.area = Math.round(A * 10) / 10;
        cargaChiller += Qfc;
      });
      this._fc = estFc; this._ultimo = { Text, cargaChiller, t: Date.now() };
      // potência elétrica do chiller (dinâmica) → sistema elétrico (trifásico)
      ctx.chillers.forEach((ch) => {
        const d = dadosDe(ch), on = d.ligado && energia(map, ch).ok, cop = Math.max(2, 3.0 - 0.05 * (Text - 30)), parte = cargaChiller / Math.max(1, ctx.chillers.length);
        const P = on ? Math.round(parte / cop + d.capacidade * 0.015 * (parte > 0 ? Math.max(0.25, Math.min(1, parte / d.capacidade)) : 0.1)) : 0; /* compressores (carga/COP) + bombas de água gelada (vazão variável) */ ch._hvacW = P; ch._hvacCop = cop; ch._hvacCarga = Math.round(parte);
        const e = (ch.eletrica || {}), atual = +e.potencia || 0, agora = Date.now();
        if ((Math.abs(P - atual) > Math.max(300, atual * 0.05) || (P === 0) !== (atual === 0)) && (!ch._tPot || agora - ch._tPot > 5000)) { ch._tPot = agora; IT().paraTodos(ch.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { potencia: P, esquema: 'tri', fp: 0.82 }); }); }
      });
      IT().salvar(map, { simulacao: true });   /* [184ª] temperatura dos cômodos muda pela simulação: gravação silenciosa ≤ 1×/30 s */
    },
    /** Por quadro: ventiladores girando, LED do fan coil, telinha do termostato e o mapa térmico. */
    quadro(view, eng, dt) {
      if (eng._hvacRT) eng._hvacRT.forEach((rt, id) => {
        if (!rt.grupo.parent) { if (rt.tela) rt.tela.tex.dispose(); eng._hvacRT.delete(id); return; }
        const o = rt.obj, map = view._map;
        if (rt.vent.length) { const on = o.tipo === 'chiller_ar' ? (o._hvacCarga || 0) > 0 : (this._ultimo && this._ultimo.cargaChiller > 0); rt.vent.forEach((v) => { v.rotation.y += (on ? 9 : 0) * dt; }); }
        if (rt.led && rt.led.material.emissive) { const f = this._fc && this._fc[id]; rt.led.material.emissiveIntensity = f && f.on ? 1.5 : 0; }
        if (rt.tela && map) { const c = this.comodoDe(map, o), st = c && this.dados(map).comodos[c.id], sig = st ? st.T.toFixed(1) + '|' + dadosDe(o).setpoint : '—'; if (sig !== rt.tela.sig) { rt.tela.sig = sig; const g = rt.tela.cv.getContext('2d'); g.fillStyle = '#0b2030'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#7fe0ff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText(st ? st.T.toFixed(1) + '°' : '--', 64, 48); g.font = '18px sans-serif'; g.fillStyle = '#ffd27f'; g.fillText('SP ' + dadosDe(o).setpoint + '°C', 64, 82); rt.tela.tex.needsUpdate = true; } }
      });
      this._mapa3D(view, eng);
    },

    // ─────────────── mapa térmico (shader) ───────────────
    _matTermico(T) {
      return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 22 }, uTempo: { value: 0 } },
        vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }',
        // gradiente: ≤18 °C azul, 22 °C verde, ≥28 °C vermelho; leve ondulação ("calor subindo") para o mapa não parecer um piso pintado
        fragmentShader: `uniform float uT; uniform float uTempo; varying vec3 vP;
vec3 cor(float t){ vec3 az = vec3(0.12,0.35,1.0), vd = vec3(0.1,0.85,0.35), vm = vec3(1.0,0.15,0.1); if (t <= 22.0) return mix(az, vd, clamp((t - 18.0) / 4.0, 0.0, 1.0)); return mix(vd, vm, clamp((t - 22.0) / 6.0, 0.0, 1.0)); }
void main(){ float o = 0.5 + 0.5 * sin(vP.x * 2.3 + vP.z * 1.7 + uTempo * 1.4); vec3 c = cor(uT) * (0.85 + 0.15 * o); gl_FragColor = vec4(c, 0.42 + 0.1 * o);
  #include <colorspace_fragment>
}` });
    },
    _mapa3D(view, eng) {
      const map = view._map, T = eng.THREE, ativo = this.mapaTermico && map;
      if (!ativo) { if (eng._termico) { eng._termico.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); if (eng._termico.parent) eng._termico.parent.remove(eng._termico); eng._termico = null; this._sigT = ''; } return; }
      const cs = this.comodos(map), sig = JSON.stringify(cs.map((c) => [c.id, c.pontos, c.piso])), alt = map.alturaPiso || 2.8;
      if (!eng._termico || sig !== this._sigT || eng._termico.parent !== eng.scene) {
        if (eng._termico) { eng._termico.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); if (eng._termico.parent) eng._termico.parent.remove(eng._termico); }
        const g = eng._termico = new T.Group(); g.name = 'hvac:mapa-termico'; eng.scene.add(g); this._sigT = sig;
        cs.forEach((c) => {
          const sh = new T.Shape(c.pontos.map((p) => new T.Vector2(p[0], -p[1]))), piso = new T.Mesh(new T.ShapeGeometry(sh), this._matTermico(T)); piso.rotation.x = -Math.PI / 2; piso.position.y = (c.piso || 0) * alt + 0.03; piso.userData.comodo = c.id; g.add(piso);
          // "paredes" do cômodo: faixas verticais coladas no perímetro, do chão até 2,4 m
          const pts = c.pontos, cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cz = pts.reduce((q, p) => q + p[1], 0) / pts.length; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const m = new T.Mesh(new T.PlaneGeometry(L, 2.4), this._matTermico(T)), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; if ((cx - mx) * nx + (cz - mz) * nz < 0) { nx = -nx; nz = -nz; } m.position.set(mx + nx * 0.09, (c.piso || 0) * alt + 1.2, mz + nz * 0.09); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.comodo = c.id; g.add(m); }
        });
        g.traverse((n) => { n.raycast = () => {}; n.userData.semPick = true; n.userData.skip2D = true; n.renderOrder = 6; });
      }
      const dh = this.dados(map), t = performance.now() / 1000;
      eng._termico.children.forEach((m) => { const st = dh.comodos[m.userData.comodo]; m.material.uniforms.uT.value = st ? st.T : 22; m.material.uniforms.uTempo.value = t; });
    },
    alternarMapaTermico(on) { this.mapaTermico = on == null ? !this.mapaTermico : !!on; if (window.InfraUI) InfraUI.toast(this.mapaTermico ? '🌡️ Mapa térmico ligado (azul ≤ 18 °C · verde 22 °C · vermelho ≥ 28 °C)' : 'Mapa térmico desligado'); return this.mapaTermico; },
    serialize(map) { map = map || IT().mapaAtivo(); return JSON.parse(JSON.stringify(this.dados(map))); },
    deserialize(map, s) { if (!s) return; const d = this.dados(map); Object.assign(d, s); IT().salvar(map); },
  };
  window.HVACSystem = HVACSystem;

  // ─────────────── registro dos tipos + elétrica ───────────────
  const panelHvac = (obj) => {
    const d = dadosDe(obj), map = IT().mapaAtivo(), esc = InfraUI.esc;
    let h = `<div class="map-panel-section"><div class="map-panel-section-title">❄️ Climatização</div><label class="map-panel-field"><span>Ligado</span><input type="checkbox" id="hv-on" ${d.ligado ? 'checked' : ''}></label>`;
    if (obj.tipo === 'termostato') h += `<label class="map-panel-field" title="Temperatura alvo do cômodo (os fan coils do cômodo modulam para chegar nela)"><span>Setpoint (°C)</span><input type="number" id="hv-sp" min="16" max="30" step="0.5" value="${d.setpoint}"></label>`;
    if (obj.tipo === 'fancoil') { const f = HVACSystem._fc && HVACSystem._fc[obj.id]; h += `<label class="map-panel-field"><span>Água gelada</span><select id="hv-lig"><option value="tubulacao"${d.ligacao === 'tubulacao' ? ' selected' : ''}>pela tubulação hidráulica</option><option value="virtual"${d.ligacao === 'virtual' ? ' selected' : ''}>ligação virtual (sem tubo)</option></select></label><div class="map-panel-field" style="font-size:12px"><span>Estado</span><span>${f ? (f.on ? '🟢 resfriando ' + Math.round((f.mod || 0) * 100) + ' %' : '⚪ ' + esc(f.motivo || 'no setpoint')) : '…'}</span></div><div class="map-panel-field" style="font-size:12px"><span>Capacidade</span><span>${(d.capacidade / 1000).toFixed(1).replace('.', ',')} kW (água 7/12 °C)</span></div>`; }
    if (obj.tipo === 'chiller_ar') h += `<div class="map-panel-field" style="font-size:12px"><span>Carga</span><span>${((obj._hvacCarga || 0) / 1000).toFixed(1).replace('.', ',')} kW térmicos · ${((obj._hvacW || 0) / 1000).toFixed(1).replace('.', ',')} kW elétricos · COP ${(obj._hvacCop || 3).toFixed(2).replace('.', ',')}</span></div><div class="map-panel-field" style="font-size:12px"><span>Ficha</span><span>${esc(CHILLERS.chiller_ar.rotulo)} — 210 kW (60 TR), R-410A, trifásico</span></div>`;
    const c = map && HVACSystem.comodoDe(map, obj), st = c && HVACSystem.dados(map).comodos[c.id];
    if (st) h += `<div class="map-panel-field" style="font-size:12px"><span>${esc(c.rotulo)}</span><span>🌡️ ${st.T.toFixed(1).replace('.', ',')} °C (alvo ${st.setpoint} °C) · calor interno ${st.Qint} W</span></div>`;
    h += '<button type="button" class="btn sm secondary" id="hv-painel">❄️ Painel de climatização</button></div>';
    // [163ª] o termostato não é carga; chiller, torre e fan coil ligam no circuito do quadro como qualquer aparelho
    if (obj.tipo !== 'termostato' && window.Eletrica && Eletrica.painelObjetoHtml) { try { h += Eletrica.painelObjetoHtml(obj); } catch (er) { /* ignora */ } }
    return h;
  };
  const wireHvac = (panel, obj) => {
    const q = (s) => panel.querySelector(s);
    q('#hv-on')?.addEventListener('change', (e) => { IT().gravar(obj.id, 'hvac', { ligado: e.target.checked }, { refazer: false }); IT().paraTodos(obj.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { ligado: e.target.checked }); }); if (E() && E().estado) E().atualizar(); });
    if (E() && E().ligarPainelObjeto) try { E().ligarPainelObjeto(panel, obj, null, null); } catch (er) { /* painel elétrico é opcional */ }
    q('#hv-sp')?.addEventListener('change', (e) => IT().gravar(obj.id, 'hvac', { setpoint: Math.max(16, Math.min(30, +e.target.value || 22)) }, { refazer: false }));
    q('#hv-lig')?.addEventListener('change', (e) => IT().gravar(obj.id, 'hvac', { ligacao: e.target.value }, { refazer: false }));
    q('#hv-painel')?.addEventListener('click', () => window.HVACUI && HVACUI.abrir());
  };
  const R = (t, d) => IT().registrar(t, Object.assign({ categoria: 'climatizacao', panelHtml: panelHvac, wirePanel: wireHvac }, d));
  R('chiller_ar', { rotulo: 'Chiller (água gelada, condensação a ar)', perfil: { w: 2.25, d: 2.4, h: 2.3, y0: 0, color: 0xd5d9de }, icone: '<rect x="2" y="8" width="20" height="12" rx="1"/><circle cx="8" cy="5" r="3"/><circle cx="16" cy="5" r="3"/>', build: construirChiller });
  R('torre_resfriamento', { rotulo: 'Torre de resfriamento', perfil: { w: 2.4, d: 2.4, h: 2.7, y0: 0, color: 0x6b8fb3 }, icone: '<path d="M6 21l2-14h8l2 14z"/><path d="M8 4h8M10 2h4"/>', build: construirTorre });
  R('fancoil', { rotulo: 'Fan coil cassete (embutir no teto)', perfil: { w: 0.95, d: 0.95, h: 0.3, y0: 2.6, color: 0xf4f5f6 }, icone: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10M7 17h10M7 7v10M17 7v10"/><rect x="10" y="10" width="4" height="4"/>', build: construirFancoil });
  R('termostato', { rotulo: 'Termostato de parede', perfil: { w: 0.09, d: 0.03, h: 0.09, y0: 1.5, color: 0xf4f5f6 }, icone: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 7v6"/><circle cx="12" cy="15" r="2"/>', build: construirTermostato });
  // elétrica: chiller = carga TRIFÁSICA pesada no quadro; torre e fan coils = aparelhos
  function eletrica() {
    const Ee = E(); if (!Ee || Ee._hvac) return; Ee._hvac = true;
    Object.assign(Ee.CLASSE, { chiller_ar: 'aparelho', torre_resfriamento: 'aparelho', fancoil: 'aparelho' });
    Object.assign(Ee.PADRAO, { chiller_ar: { potencia: 6300, esquema: 'tri', fp: 0.82 }, torre_resfriamento: { potencia: 4000, esquema: 'tri', fp: 0.85 }, fancoil: { potencia: 120, esquema: 'mono', fp: 0.8 } });
  }
  eletrica(); document.addEventListener('DOMContentLoaded', eletrica);
  // energia dos equipamentos (chiller, torre, fan coil): pelo circuito do quadro quando a simulação elétrica está ativa; sem ela, energia ideal
  // (exceto na queda da concessionária — PowerContinuity). Não entram no InfraRede: não são hosts de rede (não ganham IP).
  function energia(map, o) {
    const st = E() && E().estado, sim = !!(map.eletrica && map.eletrica.ativo && st && st.res && st.mapaId === map.id);
    if (!sim) return (window.PowerContinuity && !PowerContinuity.redeOk(map)) ? { ok: false, motivo: 'Queda da concessionária.' } : { ok: true, fonte: 'ideal' };
    return st.res.alimentados.has(o.id) ? { ok: true, fonte: 'circuito' } : { ok: false, motivo: 'Circuito do quadro desligado/desarmado ou sem ligação ao quadro.' };
  }
  HVACSystem.energia = energia;
  // relógio: passo térmico com o tempo simulado decorrido
  if (TM()) { let ult = null; TM().on('onTick', () => { const tm = TM(), agora = tm.diaDoAno() * 24 + tm.hora(); if (ult == null) { ult = agora; return; } let dh = agora - ult; ult = agora; if (dh < 0) dh += 365 * 24; if (dh > 6) dh = 6; try { HVACSystem.passo(dh); } catch (e) { console.warn('[HVAC]', e); } }); }
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => HVACSystem.quadro(view, eng, dt));
  // (o consumo do chiller/fan coils entra no kWh pelo próprio sistema elétrico: são 'aparelho' com potência dinâmica — sem fonte extra, para não contar 2×)

  // ─────────────── painel ───────────────
  const HVACUI = {
    abrir() { this._p = InfraUI.painel('hvac-painel', '❄️ Climatização (HVAC)', { largura: 460, aoFechar: () => clearInterval(this._t) }); this.render(); clearInterval(this._t); this._t = setInterval(() => { if (!document.getElementById('hvac-painel')) { clearInterval(this._t); return; } this.render(); }, 1500); },
    render() {
      const p = this._p, map = IT().mapaAtivo(); if (!p || !map) return; const dh = HVACSystem.dados(map), cs = HVACSystem.comodos(map), u = HVACSystem._ultimo || {}, esc = InfraUI.esc;
      const ch = (map.objects || []).filter((o) => o.tipo === 'chiller_ar');
      const foco = document.activeElement && p.corpo.contains(document.activeElement); if (foco) return;
      p.corpo.innerHTML = `<div class="infra-kpi"><div>Temperatura externa<b>${InfraUI.num(u.Text != null ? u.Text : (TM() ? TM().temperaturaExterna() : 25), 1)} °C</b></div><div>Carga dos fan coils<b>${InfraUI.num((u.cargaChiller || 0) / 1000, 1)} kW</b></div><div>Chiller (elétrico)<b>${InfraUI.num(ch.reduce((a, o) => a + (o._hvacW || 0), 0) / 1000, 1)} kW</b>trifásico</div></div>
        <div class="infra-lin"><button type="button" class="btn sm${HVACSystem.mapaTermico ? '' : ' secondary'}" id="hv-mt">🌡️ Mapa térmico ${HVACSystem.mapaTermico ? 'ligado' : 'desligado'}</button></div>
        <div class="pcb-sec">Cômodos</div><table>${cs.map((c) => { const st = dh.comodos[c.id] || {}; const T = st.T; return `<tr><td>${esc(c.rotulo)}</td><td><b style="color:${T == null ? '#999' : T <= 18 ? '#3b82f6' : T >= 28 ? '#ef4444' : T >= 25 ? '#f59e0b' : '#22c55e'}">${T == null ? '—' : InfraUI.num(T, 1) + ' °C'}</b></td><td>alvo ${st.setpoint || 22} °C</td><td>${st.Qint != null ? st.Qint + ' W' : ''}</td><td>${st.Qfc ? '❄️ ' + InfraUI.num(st.Qfc / 1000, 1) + ' kW' : ''}</td><td>👥 <input type="number" min="0" max="50" style="width:46px" data-pess="${c.id}" value="${dh.pessoas[c.id] || 0}"></td></tr>`; }).join('') || '<tr><td>Nenhum cômodo (desenhe paredes fechadas).</td></tr>'}</table>
        <div class="pcb-msg" style="color:var(--text-dim)">Modelo: C·dT/dt = calor interno (PCs, lâmpadas, aparelhos, pessoas 75 W) + UA·(T externa − T) − fan coils. Fan coils só resfriam com energia e água gelada (chiller ligado na mesma tubulação hidráulica, ou ligação virtual).</div>`;
      p.corpo.querySelector('#hv-mt').onclick = () => { HVACSystem.alternarMapaTermico(); this.render(); };
      p.corpo.querySelectorAll('[data-pess]').forEach((i) => { i.onchange = () => { dh.pessoas[i.getAttribute('data-pess')] = Math.max(0, +i.value || 0); IT().salvar(map); }; });
    },
  };
  window.HVACUI = HVACUI;
})();
