/* js/core/GateManager.js — [162ª rodada, 05/10/2026] Cancela automática com laço indutivo, anti-esmagamento e LPR (window.GateManager, classe BarrierGate).
 *
 * Pedido (prompt 10): "classe BarrierGate que gerencie o modelo 3D da cancela [...] laço indutivo: sensor geométrico invisível no piso (plano XZ)
 * antes e embaixo do braço — se a caixa de um veículo cruzar o perímetro, o sensor fica ativo [...] anti-esmagamento: com veículo embaixo do braço,
 * bloqueia o fechamento e avisa na tela de controle [...] openGate()/closeGate() girando o braço 90° com Tween.js no tempo de mercado (1,5 a 3 s
 * conforme o tamanho) [...] LED: vermelho = fechada, amarelo piscante = em movimento, verde = aberta [...] alimentação do quadro da guarita (disjuntor
 * desarmado → sem resposta eletrônica, modo de liberação manual) e cabo de dados até o switch do rack [...] LPR: câmera apontada para o laço lê a placa
 * do carro parado; placa autorizada → o NetworkManager manda o comando pela rede e a cancela abre sozinha [...] serialize(): aberta/fechada, placas
 * autorizadas, circuito que alimenta e integridade do braço".
 *
 * A FÍSICA DO LAÇO INDUTIVO (o que o código imita): uma espira de cabo sob o piso forma um indutor ligado a um oscilador (20–100 kHz). A massa metálica
 * do veículo sobre a espira cria correntes parasitas que REDUZEM a indutância; a frequência do oscilador sobe e o detector fecha o contato "presença".
 * Pessoas não alteram a indutância (por isso a cancela não "vê" pedestres). Aqui: o retângulo do laço (no referencial da cancela) é testado contra a
 * caixa orientada (OBB) de cada CARRO do mapa por eixos separadores (SAT 2D) — sobreposição = massa metálica sobre a espira = ocupado.
 *   - Laço de PRESENÇA (antes do braço, lado de entrada): chegada do veículo → leitura LPR.
 *   - Laço de SEGURANÇA (sob o braço): enquanto ocupado o braço NÃO desce; se ficar ocupado durante a descida, o braço para e volta a subir
 *     (reversão anti-esmagamento). Ao liberar depois da passagem, fecha sozinho em 2 s.
 * ENCADEAMENTO DO TWEEN: abrir → onUpdate (ângulo + LED amarelo piscando) → onComplete (LED verde, agenda o fechamento automático).
 *   fechar → onUpdate (checa o laço de segurança a cada passo: ocupado = stop() + abrir()) → onComplete (LED vermelho).
 * Tempo de movimento: 1,5 s (braço de 3 m) a 6 s (6 m) — cancelas comerciais ajustam 3–6 s; braços curtos de cancelas rápidas chegam a 1,5 s.
 *
 * DADOS: obj.cancela = { aberta, comprimento (m), tempo (s, 0 = automático), placas:[…], autoFechar, integridade (%), circuitoId, manual }
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, NM = () => window.NetworkManager, SM = () => window.SecurityManager, CE = () => window.CameraEngine;
  const RAD = Math.PI / 180;
  const PADRAO = { aberta: false, comprimento: 4, tempo: 0, placas: ['ABC1D23'], autoFechar: true, integridade: 100, manual: false };
  const dados = (o) => Object.assign({}, PADRAO, o.cancela || {});
  const tempoMov = (d) => (+d.tempo > 0 ? +d.tempo : Math.max(1.5, Math.min(6, 1.5 + (d.comprimento - 3) * 1.5)));

  /** Placa Mercosul determinística a partir do id (ABC1D23). */
  function placaPadrao(id) { let h = 0; String(id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); const L = 'ABCDEFGHJKLMNPRSTUVWXYZ', l = (n) => L[n % L.length]; return l(h) + l(h >>> 5) + l(h >>> 10) + ((h >>> 3) % 10) + l(h >>> 15) + String((h >>> 7) % 100).padStart(2, '0'); }
  function placaDoCarro(o) { return String((o.carro && o.carro.placa) || placaPadrao(o.id)).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  // ───────────────────────── geometria dos laços ─────────────────────────
  /** Laços no referencial LOCAL da cancela (x = ao longo do braço, z = sentido do tráfego; +z = lado de entrada). */
  function lacos(d) { const L = d.comprimento; return { seguranca: { x0: 0.35, x1: L, z0: -0.6, z1: 0.6 }, presenca: { x0: 0.35, x1: L, z0: 1.6, z1: 3.6 } }; }
  /** Cantos (mundo) de um objeto retangular (carro) pela OBB. */
  function cantosCarro(o) { const pf = (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo]) || {}, w = (+o.largura || pf.w || 1.75) / 2, d = (+o.profundidade || pf.d || 4.3) / 2, a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), c = Math.cos(a), s = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([lx, lz]) => [o.x + lx * c + lz * s, o.y - lx * s + lz * c]); }
  /** Mundo → local da cancela. */
  function paraLocal(g, p) { const a = window.objAnguloToRotY ? objAnguloToRotY(g.angulo) : -(g.angulo || 0), c = Math.cos(a), s = Math.sin(a), dx = p[0] - g.x, dz = p[1] - g.y; return [dx * c - dz * s, dx * s + dz * c]; }
  /** SAT 2D: retângulo alinhado (laço) × quadrilátero convexo (carro, já no local da cancela). */
  function sobrepoe(r, q) {
    const R = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]], eixos = [[1, 0], [0, 1]];
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; eixos.push([-(b[1] - a[1]), b[0] - a[0]]); }
    return eixos.every(([ax, az]) => { const pr = (P) => P.map((p) => p[0] * ax + p[1] * az); const A = pr(R), B = pr(q); return Math.max(...A) >= Math.min(...B) && Math.max(...B) >= Math.min(...A); });
  }

  // ───────────────────────── malha ─────────────────────────
  function texturaListras(T) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 16; const g = cv.getContext('2d');
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d61f1f' : '#f5f5f5'; g.fillRect(i * 32, 0, 32, 16); }
    const t = new T.CanvasTexture(cv); t.wrapS = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t;
  }
  function construir(engine, obj, baseY, wf, cw) {
    const T = engine.THREE, d = dados(obj), mk = IT().mat(T, wf, cw), g = IT().grupo(engine, obj, baseY);
    const gab = new T.Mesh(new T.BoxGeometry(0.33, 1.0, 0.28), mk(0xf2c230)); gab.position.y = 0.5; g.add(gab);
    const tampa = new T.Mesh(new T.BoxGeometry(0.36, 0.04, 0.31), mk(0x2b2f36)); tampa.position.set(0, 1.02, 0); g.add(tampa);
    const pivo = new T.Group(); pivo.position.set(0.17, 0.88, 0); g.add(pivo);
    const eixo = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.06, 18), mk(0x2b2f36)); eixo.rotation.x = Math.PI / 2; pivo.add(eixo);
    const tex = wf ? null : texturaListras(T); if (tex) tex.repeat.set(d.comprimento / 1.2, 1);
    const braco = new T.Mesh(new T.BoxGeometry(d.comprimento, 0.09, 0.05), wf ? mk(0) : new T.MeshLambertMaterial({ map: tex })); braco.position.x = d.comprimento / 2 + 0.03; pivo.add(braco);
    const ponta = new T.Mesh(new T.BoxGeometry(0.06, 0.1, 0.06), mk(0x16181c)); ponta.position.x = d.comprimento + 0.04; pivo.add(ponta);
    const led = new T.Mesh(new T.SphereGeometry(0.035, 14, 10), wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x222222, emissive: 0xff2020, emissiveIntensity: 1.6 })); led.position.set(0, 1.08, 0); g.add(led);
    const ant = engine._gateRT && engine._gateRT.get(obj.id);
    const rt = { obj, grupo: g, pivo, led, tex, angulo: d.aberta ? 90 : 0, tw: null, movendo: false, ocup: { seguranca: false, presenca: false }, lacosDbg: null };
    if (ant) { rt.angulo = ant.angulo; if (ant.tex) ant.tex.dispose(); }
    pivo.rotation.z = rt.angulo * RAD;
    if (!engine._gateRT) engine._gateRT = new Map(); engine._gateRT.set(obj.id, rt);
    IT().pick(engine, obj, g, 0.4, 1.1, 0.35, baseY + 0.55);
    return rt;
  }

  // ───────────────────────── a classe ─────────────────────────
  class BarrierGate {
    constructor(id) { this.id = id; }
    get map() { return IT().mapaAtivo(); }
    get obj() { return IT().obj(this.id, this.map); }
    get rt() { const e = window.View3D && View3D._engine; return e && e._gateRT ? e._gateRT.get(this.id) : null; }
    dados() { return dados(this.obj || {}); }
    gravar(patch) { IT().gravar(this.id, 'cancela', patch, { refazer: false }); }
    energia() { const o = this.obj; return o ? IR().energizado(this.map, o) : { ok: false, motivo: 'Cancela não encontrada.' }; }
    /** Circuito que alimenta a cancela (pela tomada usada pela fonte). */
    circuito() { const en = this.energia(), E = window.Eletrica; if (!en.tomadaId || !E) return null; const t = IT().obj(en.tomadaId); const id = t && E.eDe(t).circuitoId; const c = id && ((this.map.eletrica || {}).circuitos || []).find((x) => x.id === id); return c ? { id: c.id, nome: c.nome } : null; }
    ocupado(nome) { const o = this.obj; if (!o) return false; const r = lacos(this.dados())[nome]; return (this.map.objects || []).some((c) => c.tipo === 'carro' && (c.piso || 0) === (o.piso || 0) && sobrepoe(r, cantosCarro(c).map((p) => paraLocal(o, p)))); }
    _anguloAtual() { const rt = this.rt; return rt ? rt.angulo : (this.dados().aberta ? 90 : 0); }
    _animar(para, aoTerminar, aoPasso) {
      const rt = this.rt, ms = tempoMov(this.dados()) * 1000 * Math.abs(para - this._anguloAtual()) / 90;
      if (!rt || !window.TWEEN || !(window.View3D && View3D._running) || ms < 30) { if (rt) { rt.angulo = para; rt.pivo.rotation.z = para * RAD; } if (aoTerminar) aoTerminar(); return null; }
      if (rt.tw) try { rt.tw.stop(); } catch (e) { /* ignora */ }
      const k = { a: rt.angulo }; rt.movendo = true;
      rt.tw = new TWEEN.Tween(k).to({ a: para }, ms).easing(TWEEN.Easing.Sinusoidal.InOut)
        .onUpdate(() => { rt.angulo = k.a; rt.pivo.rotation.z = k.a * RAD; if (aoPasso) aoPasso(rt); })
        .onComplete(() => { rt.tw = null; rt.movendo = false; if (aoTerminar) aoTerminar(); })
        .start();
      return rt.tw;
    }
    /** Abre (braço a 90°). Sem energia: não responde eletronicamente (use a liberação manual). */
    openGate(origem) {
      const en = this.energia(); if (!en.ok && !this.dados().manual) return { ok: false, motivo: 'Sem energia (' + en.motivo + ') — use a liberação manual.' };
      if (this.dados().integridade <= 0) return { ok: false, motivo: 'Braço quebrado — substitua o braço.' };
      this.gravar({ aberta: true }); this._log('Abertura' + (origem ? ' — ' + origem : ''));
      this._animar(90, () => { const rt = this.rt; if (rt) rt.aguardaPassagem = performance.now(); this._desgaste(); });
      return { ok: true };
    }
    /** Fecha (braço a 0°) — bloqueado se o laço de segurança estiver ocupado (anti-esmagamento); reverte se ocupar durante a descida. */
    closeGate(origem) {
      const en = this.energia(); if (!en.ok && !this.dados().manual) return { ok: false, motivo: 'Sem energia — a cancela não responde (liberação manual).' };
      if (this.ocupado('seguranca')) { this._aviso('⚠ Obstrução: veículo sob o braço — fechamento bloqueado (anti-esmagamento).'); return { ok: false, obstrucao: true, motivo: 'Veículo sob o braço: fechamento bloqueado.' }; }
      this.gravar({ aberta: false }); this._log('Fechamento' + (origem ? ' — ' + origem : ''));
      this._animar(0, () => this._desgaste(), (rt) => {
        if (rt.angulo > 3 && this.ocupado('seguranca')) {   // reversão: algo entrou sob o braço durante a descida
          try { rt.tw.stop(); } catch (e) { /* ignora */ } rt.tw = null; rt.movendo = false;
          this._aviso('⚠ Obstrução durante o fechamento — braço voltando a subir (anti-esmagamento).');
          this.openGate('reversão anti-esmagamento');
        }
      });
      return { ok: true };
    }
    /** Sem energia: destrava o motor e levanta/abaixa o braço à mão (chave de liberação). */
    liberacaoManual(on) { this.gravar({ manual: !!on }); this._log(on ? 'Liberação manual ATIVADA (motor destravado)' : 'Liberação manual desativada'); }
    _desgaste() { const d = this.dados(); this.gravar({ integridade: Math.max(0, Math.round((d.integridade - 0.002) * 1000) / 1000) }); }
    _log(texto) { const sm = SM(); if (!sm) return; const d = sm.dados(this.map); sm._log(d.eventos, { tipo: 'cancela', texto: '🚧 ' + ((this.obj && this.obj.nome) || 'Cancela') + ': ' + texto }); sm.salvar(this.map); }
    _aviso(t) { this._ultimoAviso = { t: Date.now(), texto: t }; if (window.InfraUI) InfraUI.toast(t, 'error', 3500); this._log(t); }

    // ─────────── LPR ───────────
    /** Câmeras LPR que enxergam o laço de presença (≤ 15 m, dentro do campo de visão). */
    camerasLPR() {
      const o = this.obj, map = this.map; if (!o || !CE()) return [];
      const a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), L = lacos(this.dados()).presenca, lx = (L.x0 + L.x1) / 2, lz = (L.z0 + L.z1) / 2;
      const cx = o.x + lx * Math.cos(a) + lz * Math.sin(a), cz = o.y - lx * Math.sin(a) + lz * Math.cos(a);
      return CE().cameras(map).filter((c) => { const sp = CE().spec(c); if (!sp || !sp.lpr) return false; const dx = cx - c.x, dz = cz - c.y, d = Math.hypot(dx, dz); if (d > 15) return false; if (d < 1) return true; const rot = (window.objAnguloToRotY ? objAnguloToRotY(c.angulo) : -(c.angulo || 0)) - CE().dados(c).pan * RAD; return (dx * Math.sin(rot) + dz * Math.cos(rot)) / d >= Math.cos((sp.fov * RAD) / 2); });
    }
    placasAutorizadas() { const d = this.dados(), sm = SM(), glob = sm ? (sm.dados(this.map).placas || []) : []; return new Set(d.placas.concat(glob).map((p) => String(p).toUpperCase().replace(/[^A-Z0-9]/g, ''))); }
    /** Carro parado no laço de presença + câmera LPR → leitura → autorizada → comando pela rede → openGate(). */
    _lpr(carro) {
      const cams = this.camerasLPR(), map = this.map, placa = placaDoCarro(carro);
      const cam = cams.find((c) => CE().online(map, c)); if (!cam) return null;
      const autorizada = this.placasAutorizadas().has(placa), leitura = { t: Date.now(), hora: window.TimeManager ? TimeManager.horaTexto() : '', placa, autorizada, camera: cam.nome || cam.tipo };
      this.leituras = [leitura].concat(this.leituras || []).slice(0, 20);
      if (!autorizada) { this._log('LPR leu ' + placa + ' — NÃO autorizada (aguardando operador)'); return leitura; }
      // o comando sai da câmera LPR e chega à cancela pela rede (mesma BFS do ping): sem caminho, nada acontece
      if (!NM().alcanca(map, cam, this.obj)) { leitura.falha = 'sem rota de rede câmera → cancela'; this._log('LPR leu ' + placa + ' (autorizada), mas o comando não chegou: sem rota de rede até a cancela'); return leitura; }
      this.openGate('LPR ' + placa + ' autorizada');
      return leitura;
    }

    /** Passo (~2×/s): laços, LPR e fechamento automático. */
    passo() {
      const o = this.obj; if (!o) return; const rt = this.rt, d = this.dados();
      const segAnt = rt ? rt.ocup.seguranca : false, seg = this.ocupado('seguranca'), pres = this.ocupado('presenca');
      if (rt) { rt.ocup.seguranca = seg; rt.ocup.presenca = pres; }
      // LPR: carro parado (deslocamento < 5 cm entre passos) sobre o laço de presença, uma leitura por chegada
      if (pres && !d.aberta) {
        const carro = (this.map.objects || []).find((c) => c.tipo === 'carro' && sobrepoe(lacos(d).presenca, cantosCarro(c).map((p) => paraLocal(o, p))));
        if (carro) { const ant = this._posCarro; this._posCarro = { id: carro.id, x: carro.x, y: carro.y }; const parado = ant && ant.id === carro.id && Math.hypot(ant.x - carro.x, ant.y - carro.y) < 0.05; if (parado && this._lidoId !== carro.id) { this._lidoId = carro.id; this._lpr(carro); } }
      } else if (!pres) { this._lidoId = null; this._posCarro = null; }
      // fechamento automático: o veículo saiu do laço de segurança; ou ninguém passou em 30 s
      if (d.aberta && d.autoFechar && rt && !rt.movendo) {
        if (segAnt && !seg) { clearTimeout(this._tFecha); this._tFecha = setTimeout(() => { if (!this.ocupado('seguranca')) this.closeGate('automático após a passagem'); }, 2000); }
        else if (!seg && !pres && rt.aguardaPassagem && performance.now() - rt.aguardaPassagem > 30000) { rt.aguardaPassagem = null; this.closeGate('automático (30 s sem passagem)'); }
      }
      // circuito que alimenta (para o serialize/painel)
      const c = this.circuito(); if (c && c.id !== d.circuitoId) this.gravar({ circuitoId: c.id });
    }
    /** Por quadro: LED (vermelho fechada, amarelo piscando em movimento, verde aberta) e laços no modo debug. */
    quadro(eng) {
      const rt = this.rt; if (!rt) return; const T = eng.THREE, en = this.energia().ok;
      const e = rt.led.material.emissive; if (e) { const pisca = ((performance.now() / 250) | 0) % 2 === 0; if (!en) { rt.led.material.emissiveIntensity = 0; } else if (rt.movendo) { e.setHex(0xffb000); rt.led.material.emissiveIntensity = pisca ? 2 : 0.1; } else if (rt.angulo > 80) { e.setHex(0x22ee44); rt.led.material.emissiveIntensity = 1.6; } else { e.setHex(0xff2020); rt.led.material.emissiveIntensity = 1.6; } }
      const dbg = IT().debug();
      if (dbg && !rt.lacosDbg) {
        const L = lacos(this.dados()), g = new T.Group(); rt.grupo.add(g); rt.lacosDbg = g;
        ['seguranca', 'presenca'].forEach((k) => { const r = L[k], pts = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1], [r.x0, r.z0]].map(([x, z]) => new T.Vector3(x, 0.02, z)); const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x3dd6ff, depthTest: false })); ln.userData.laco = k; ln.raycast = () => {}; ln.renderOrder = 996; g.add(ln); });
      } else if (!dbg && rt.lacosDbg) { rt.lacosDbg.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); rt.grupo.remove(rt.lacosDbg); rt.lacosDbg = null; }
      if (rt.lacosDbg) rt.lacosDbg.children.forEach((ln) => ln.material.color.setHex(rt.ocup[ln.userData.laco] ? 0xff3030 : 0x3dd6ff));
    }
    serialize() { const d = this.dados(), c = this.circuito(); return { id: this.id, aberta: d.aberta, placas: d.placas.slice(), circuitoId: c ? c.id : (d.circuitoId || null), circuito: c ? c.nome : null, integridade: d.integridade, comprimento: d.comprimento, manual: d.manual }; }
    deserialize(s) { if (!s) return; this.gravar({ aberta: !!s.aberta, placas: Array.isArray(s.placas) ? s.placas : PADRAO.placas, circuitoId: s.circuitoId || null, integridade: isFinite(+s.integridade) ? +s.integridade : 100, manual: !!s.manual }); }
  }

  const GateManager = {
    BarrierGate, placaPadrao, placaDoCarro, lacos, sobrepoe,
    _inst: new Map(),
    get(id) { let g = this._inst.get(id); if (!g) { g = new BarrierGate(id); this._inst.set(id, g); } return g; },
    todas(map) { map = map || IT().mapaAtivo(); return (map ? (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'cancela_auto') : (map.objects || [])) : []).filter((o) => o.tipo === 'cancela_auto').map((o) => this.get(o.id)); },
    passo() { this.todas().forEach((g) => { try { g.passo(); } catch (e) { console.warn('[Cancela]', e); } }); },
    quadro(view, eng) { if (!eng._gateRT) return; eng._gateRT.forEach((rt, id) => { if (!rt.grupo.parent) { if (rt.tex) rt.tex.dispose(); eng._gateRT.delete(id); return; } this.get(id).quadro(eng); }); },
  };
  window.GateManager = GateManager;

  IT().registrar('cancela_auto', {
    rotulo: 'Cancela automática (laço indutivo + LPR)', categoria: 'seguranca',
    perfil: { w: 0.4, d: 0.35, h: 1.1, y0: 0, color: 0xf2c230 },
    icone: '<rect x="3" y="10" width="4" height="11"/><path d="M7 12h14"/><path d="M10 12v-0M13 12v0M16 12v0"/><circle cx="5" cy="8" r="1"/>',
    build: construir,
    panelHtml(obj) {
      const d = dados(obj), g = GateManager.get(obj.id), esc = InfraUI.esc;
      return `<div class="map-panel-section"><div class="map-panel-section-title">🚧 Cancela</div>
        <div class="infra-lin" style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn sm" id="gt-abrir">⬆ Abrir</button><button type="button" class="btn sm secondary" id="gt-fechar">⬇ Fechar</button><button type="button" class="btn sm secondary" id="gt-manual">${d.manual ? '🔒 Encerrar liberação manual' : '🔓 Liberação manual'}</button></div>
        <label class="map-panel-field" title="AF 3000: braço telescópico 2–4 m ou articulado 3 m; aqui 3 a 6 m (o tempo de movimento cresce com o braço)"><span>Braço (m)</span><select id="gt-L">${[3, 3.5, 4, 4.5, 5, 6].map((v) => `<option value="${v}"${+d.comprimento === v ? ' selected' : ''}>${String(v).replace('.', ',')} m</option>`).join('')}</select></label>
        <label class="map-panel-field"><span>Tempo (s)</span><input type="number" id="gt-t" min="0" max="8" step="0.5" value="${d.tempo || 0}" title="0 = automático pelo tamanho do braço (${String(tempoMov(d)).replace('.', ',')} s)"></label>
        <label class="map-panel-field"><span>Placas autorizadas</span><input type="text" id="gt-placas" value="${esc(d.placas.join(', '))}" placeholder="ABC1D23, XYZ9A87"></label>
        <label class="map-panel-field"><span>Fechar sozinha</span><input type="checkbox" id="gt-auto" ${d.autoFechar ? 'checked' : ''}></label>
        <div class="map-panel-field" style="font-size:12px"><span>Integridade do braço</span><span>${String(d.integridade).replace('.', ',')} %</span></div>
        <div class="map-panel-field" style="font-size:12px"><span>Circuito</span><span>${esc((g.circuito() || {}).nome || (d.circuitoId || '—'))}</span></div></div>` + IR().painelHtml(obj);
    },
    wirePanel(panel, obj, ctx) {
      const q = (s) => panel.querySelector(s), g = GateManager.get(obj.id), reabrir = () => { const at = (ctx && ctx._map && (ctx._map.objects || []).find((x) => x.id === obj.id)) || obj; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(at); };
      const msg = (r) => { if (r && !r.ok) InfraUI.toast(r.motivo, 'error', 3000); };
      q('#gt-abrir')?.addEventListener('click', () => msg(g.openGate('botão do painel')));
      q('#gt-fechar')?.addEventListener('click', () => msg(g.closeGate('botão do painel')));
      q('#gt-manual')?.addEventListener('click', () => { g.liberacaoManual(!g.dados().manual); setTimeout(reabrir, 60); });
      q('#gt-L')?.addEventListener('change', (e) => IT().gravar(obj.id, 'cancela', { comprimento: +e.target.value }));
      q('#gt-t')?.addEventListener('change', (e) => IT().gravar(obj.id, 'cancela', { tempo: Math.max(0, +e.target.value || 0) }, { refazer: false }));
      q('#gt-placas')?.addEventListener('change', (e) => IT().gravar(obj.id, 'cancela', { placas: e.target.value.split(/[,;\s]+/).map((p) => p.toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean) }, { refazer: false }));
      q('#gt-auto')?.addEventListener('change', (e) => IT().gravar(obj.id, 'cancela', { autoFechar: e.target.checked }, { refazer: false }));
      IR().ligarPainel(panel, obj, ctx);
    },
    clique3D(entity) { const g = GateManager.get(entity.id), d = g.dados(); const r = d.aberta ? g.closeGate('clique no 3D') : g.openGate('clique no 3D'); if (r && !r.ok) InfraUI.toast(r.motivo, 'error', 3000); return true; },
  });
  IR().registrar('cancela_auto', { rotulo: 'Cancela automática', alimentacao: 'ac', watts: 150, ipBase: 220, portas: [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 da controladora (eletroduto de piso até o rack)', local: [-0.12, 0.08, -0.14], normal: [0, 0, -1] }, { id: 'ac', tipo: 'ac', rotulo: 'Alimentação 110/220 Vca (quadro da guarita)', local: [0.12, 0.08, -0.14], normal: [0, 0, -1] }] });

  // placa no painel do carro
  function ganchoCarro() {
    const def = window.ObjectTypes && ObjectTypes.get('carro'); if (!def || def._placa) return; def._placa = true;
    const p0 = def.panelHtml, w0 = def.wirePanel;
    def.panelHtml = function (obj, ctx) { let h = ''; try { h = p0 ? p0.call(this, obj, ctx) || '' : ''; } catch (e) { h = ''; } return h + `<div class="map-panel-section"><div class="map-panel-section-title">🚗 Placa</div><label class="map-panel-field" title="Placa Mercosul (lida pelas câmeras LPR das cancelas)"><span>Placa</span><input type="text" id="car-placa" maxlength="8" value="${placaDoCarro(obj)}"></label></div>`; };
    def.wirePanel = function (panel, obj, ctx, salvarCampo) { try { if (w0) w0.call(this, panel, obj, ctx, salvarCampo); } catch (e) { console.warn(e); } panel.querySelector('#car-placa')?.addEventListener('change', (e) => IT().gravar(obj.id, 'carro', { placa: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7) }, { refazer: false })); };
  }
  ganchoCarro(); document.addEventListener('DOMContentLoaded', ganchoCarro);

  if (window.TimeManager) TimeManager.on('onTick', () => GateManager.passo());
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => GateManager.quadro(view, eng));
})();
