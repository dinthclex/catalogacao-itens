/* js/core/InfraRede.js — [162ª rodada, 05/10/2026] Dispositivos de infraestrutura como nós da REDE (RJ45) e da ELÉTRICA (window.InfraRede).
 *
 * Pedido (prompt 9): "as catracas e câmeras IP operam como nós no Grafo Global de Redes e Elétrica. Elas exigem uma conexão de cabo de dados RJ45
 * até o Switch/Rack local e alimentação elétrica estável proveniente do disjuntor do cômodo (se o disjuntor cair ou o switch desarmar, as câmeras
 * ficam offline com estática na tela e as catracas travam)". Prompt 10: a cancela precisa de alimentação do quadro da guarita e de cabo de dados
 * até o switch do rack.
 *
 * Como encaixa no que já existe:
 *   - REDE: os tipos registrados aqui viram a classe 'infra' do simulador de PC (js/pc/pc-sistema.js): têm porta RJ45 (e às vezes entrada de energia
 *     'ac'), recebem patch cord pela mesma ferramenta de cabos do PC/impressora e entram no grafo do NetworkManager como HOSTS (IP estático, ping,
 *     limite de 100 m, switch desligado = sem link).
 *   - ENERGIA (energizado):
 *       PoE (802.3af/at): a energia vem pelo próprio cabo de rede → precisa de caminho físico até um switch LIGADO e energizado.
 *       12 V / rede elétrica: cabo de força até uma tomada (pcCabos 'ac') ou, sem cabo, a TOMADA MAIS PRÓXIMA no mesmo cômodo/andar (≤ 8 m: a fonte do
 *       aparelho fica ligada nela). Com a simulação elétrica do mapa desligada = energia ideal (mesma regra das tomadas do simulador de PC).
 *       Switch: ligado + a tomada do cômodo dele energizada (mesma regra). Assim "o disjuntor do cômodo caiu" derruba o switch, que derruba as PoE.
 *   - Nobreak (prompt 11, rodada seguinte): `fontesExtras` permite que um UPS mantenha energizado o que estiver atrás dele.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, NM = () => window.NetworkManager, RE = () => window.RedeEquip, E = () => window.Eletrica;
  const TIPOS = {};   // tipo → { rotulo, alimentacao:'poe'|'ac'|'bateria', watts, portas(obj) → [{id,tipo,rotulo,local,normal}], ipBase, rede:true }

  /** [213ª] Índices por tarefa síncrona (refeitos ao fim da tarefa ou se o nº de objetos/cabos mudar): tomadas por andar, objetos por id e
   *  cabo de força ('ac') por aparelho. Antes cada consulta varria TODOS os objetos/cabos — no arranha-céu (~7 mil objetos, ~1.200 patch
   *  cords) o tick dos PCs e a ronda das câmeras gastavam centenas de ms por quadro só nisso. */
  let _memo = null;
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0));
  function idx(map) {
    const cab = S() && S().cabos ? S().cabos(map) : [], sig = (map.objects || []).length + ':' + cab.length;
    if (_memo && _memo.map === map && _memo.sig === sig && (_memo.tarefa || performance.now() - _memo.t < 3000)) return _memo;   /* [242ª] guardado por até 3 s (antes: refeito a cada tarefa — os 23 mil objetos do campus a cada quadro do simulador de PCs) */
    const m = { map, sig, porId: new Map(), tomadas: new Map(), ac: new Map(), porRack: new Map() };
    (map.objects || []).forEach((o) => { m.porId.set(o.id, o); if (o.rackId) { if (!m.porRack.has(o.rackId)) m.porRack.set(o.rackId, []); m.porRack.get(o.rackId).push(o); } if (E() && E().classeDe(o.tipo) === 'tomada') { const k = andarDe(o); if (!m.tomadas.has(k)) m.tomadas.set(k, []); m.tomadas.get(k).push(o); } });
    cab.forEach((k) => { if (k.tipo !== 'ac') return; if (!m.ac.has(k.a.obj)) m.ac.set(k.a.obj, k); if (!m.ac.has(k.b.obj)) m.ac.set(k.b.obj, k); });
    m.t = performance.now(); m.tarefa = true; _memo = m; Promise.resolve().then(() => { m.tarefa = false; }); return m;
  }
  /** Tomada mais próxima (mesmo andar, ≤ dmax) — para aparelhos com fonte sem cabo desenhado. */
  function tomadaProxima(map, o, dmax) {
    let best = null; (idx(map).tomadas.get(andarDe(o)) || []).forEach((t) => { const d = Math.hypot(t.x - o.x, t.y - o.y); if (d <= (dmax || 8) && (!best || d < best.d)) best = { t, d }; });   /* [213ª] andar efetivo + índice */
    return best && best.t;
  }
  function simAtiva(map) { return !!(map && map.eletrica && map.eletrica.ativo); }
  function tomadaOk(map, id) { return S() && S().tomadaEnergizada ? S().tomadaEnergizada(map, id) : true; }

  const InfraRede = {
    _idx: idx,   /* [213ª] índices por tarefa (usados também pelo PowerContinuity) */
    TIPOS,
    /** fontes extras de energia (ex.: nobreak): fn(map, obj) → { ok, motivo, fonte } | null */
    fontesExtras: [],
    registrar(tipo, def) { TIPOS[tipo] = Object.assign({ alimentacao: 'poe', watts: 4, ipBase: 200 }, def); },
    classe(tipo) { return TIPOS[tipo] ? 'infra' : null; },
    def(o) { return TIPOS[o && o.tipo] || null; },
    portas(o) { const d = this.def(o); if (!d) return []; const ps = (typeof d.portas === 'function' ? d.portas(o) : d.portas) || []; return ps.map((p) => Object.assign({ ativa: true }, p)); },

    // ─────────────── configuração de rede (IP estático, como câmeras/catracas de mercado) ───────────────
    rede(o) {
      const d = this.def(o) || {};
      const r = Object.assign({ modo: 'estatico', hostname: '', ip: '', mascara: '255.255.255.0', gateway: '192.168.1.1', dns: '10.0.0.1' }, o.rede || {});
      let h = 0; String(o.id).split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
      if (!r.ip) {   // primeiro IP livre da faixa do tipo (câmeras .201+, catracas .230+, servidor .10+…), gravado no objeto
        const usados = new Set(); (window.InfraTipos ? InfraTipos.mapas() : []).forEach((m) => (m.objects || []).forEach((x) => { if (x.id !== o.id && x.rede && x.rede.ip) usados.add(x.rede.ip); if (x.id !== o.id && x.impressora && x.impressora.ip) usados.add(x.impressora.ip); }));
        let n = d.ipBase || 200; while (usados.has('192.168.1.' + n) && n < 254) n++;
        r.ip = '192.168.1.' + n;
        if (window.InfraTipos && this.def(o)) InfraTipos.paraTodos(o.id, (x) => { x.rede = Object.assign({}, x.rede || {}, { ip: r.ip }); });
      }
      if (!r.hostname) r.hostname = String(o.nome || d.rotulo || o.tipo).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 15).replace(/-+$/, '') || 'DISP';
      r.mac = r.mac || ['3C', (h >>> 24 & 255), (h >>> 16 & 255), (h >>> 8 & 255), (h & 255), ((h * 13) & 255)].map((x, i) => (i ? x.toString(16).padStart(2, '0') : x)).join(':').toUpperCase();
      return r;
    },
    interfaces(o) { const pt = this.portas(o).find((p) => p.tipo === 'rj45'); return pt ? [{ id: 'eth0', porta: pt.id, nome: 'Ethernet', mbps: 100 }] : []; },

    // ─────────────── energia ───────────────
    /** O aparelho tem energia? { ok, motivo, fonte: 'poe'|'tomada'|'bateria'|'ideal'|'ups', tomadaId?, switchId? } */
    energizado(map, o) {
      map = map || (S() && S().mapaAtivo()); if (!map || !o) return { ok: false, motivo: 'Sem mapa.' };
      for (const fn of this.fontesExtras) { try { const r = fn(map, o); if (r) return r; } catch (e) { /* ignora */ } }
      const d = this.def(o);
      // switches/equipamentos de rede: ligado + tomada do cômodo
      if (RE() && RE().ehEquipRede && RE().ehEquipRede(o.tipo)) {
        const r = RE().garantirRede(o); if (r.ligado === false) return { ok: false, motivo: 'Equipamento desligado.' };
        return this._pelaTomada(map, o);
      }
      if (!d) return this._pelaTomada(map, o);
      if (o.infra && o.infra.ligado === false) return { ok: false, motivo: 'Desligado no próprio aparelho.' };
      if (d.alimentacao === 'poe') {
        const sw = this.switchDaPorta(map, o);
        if (!sw) return { ok: false, motivo: 'Sem PoE: o cabo de rede não chega a um switch.', fonte: 'poe' };
        if ((RE().garantirRede(sw).poe) === false) return { ok: false, motivo: 'O switch "' + (sw.nome || sw.tipo) + '" não tem PoE.', fonte: 'poe' };
        const es = this.energizado(map, sw); if (!es.ok) return { ok: false, motivo: 'Switch sem energia (' + es.motivo + ').', fonte: 'poe', switchId: sw.id };
        return { ok: true, fonte: 'poe', switchId: sw.id };
      }
      if (d.alimentacao === 'bateria') return { ok: true, fonte: 'bateria' };
      const r = this._pelaTomada(map, o);
      if (!r.ok && d.bateria) return { ok: true, fonte: 'bateria', motivo: 'Sem energia da rede — funcionando na bateria interna (' + r.motivo + ')' };   // ex.: central de alarme com bateria selada 7 Ah
      return r;
    },
    _pelaTomada(map, o) {
      const I = idx(map), c = I.ac.get(o.id);   /* [213ª] índice */
      if (c) { const t = I.porId.get(c.a.obj === o.id ? c.b.obj : c.a.obj); if (!t) return { ok: false, motivo: 'Cabo de força solto.' }; return tomadaOk(map, t.id) ? { ok: true, fonte: 'tomada', tomadaId: t.id } : { ok: false, motivo: window.PCSim && PCSim.motivoTomada378 ? PCSim.motivoTomada378(t) : 'A tomada está sem energia (disjuntor desligado/desarmado).', tomadaId: t.id }; }
      const t = tomadaProxima(map, o, 8);
      if (t) return tomadaOk(map, t.id) ? { ok: true, fonte: 'tomada', tomadaId: t.id, implicita: true } : { ok: false, motivo: 'A tomada do cômodo (' + (t.nome || 'tomada') + ') está sem energia — disjuntor desligado/desarmado.', tomadaId: t.id, implicita: true };
      if (!simAtiva(map)) return { ok: true, fonte: 'ideal' };
      return { ok: false, motivo: 'Nenhuma tomada perto (até 8 m) para a fonte do aparelho.' };
    },
    /** Switch alcançado pela porta RJ45 do aparelho (caminho físico: patch cord → espelho → cabo horizontal → patch panel → switch). */
    switchDaPorta(map, o) {
      if (!NM()) return null;
      const adj = NM().grafo(map), ini = o.id + '#', vis = new Set([ini]), fila = [ini];
      while (fila.length) {
        const no = fila.shift();
        if (no !== ini && /#$/.test(no)) { const eq = (map.objects || []).find((x) => x.id === no.slice(0, -1)); if (eq && RE() && RE().ehSwitch && RE().ehSwitch(eq.tipo)) return eq; continue; }
        (adj.get(no) || []).forEach((e) => { if (!vis.has(e.para)) { vis.add(e.para); fila.push(e.para); } });
      }
      // o switch pode estar DESLIGADO (núcleo sem arestas): procura também pela porta física diretamente
      const cabo = S().cabos(map).find((k) => k.tipo === 'rj45' && (k.a.obj === o.id || k.b.obj === o.id));
      if (cabo) { const out = (map.objects || []).find((x) => x.id === (cabo.a.obj === o.id ? cabo.b.obj : cabo.a.obj)); if (out && RE() && RE().ehSwitch && RE().ehSwitch(out.tipo)) return out; }
      return null;
    },
    /** Ligado, com energia e com link de rede? (o que o NetworkManager pergunta: "a pilha de rede funciona?") */
    ativo(map, o) { return this.energizado(map, o).ok && !(o.infra && o.infra.ligado === false); },
    /** Resumo para painéis: { energia, rede, online, ip } */
    status(map, o) {
      map = map || (S() && S().mapaAtivo()); const en = this.energizado(map, o), est = NM() ? NM().estado(map, o) : { link: false };
      return { energia: en, rede: est, online: en.ok && est.link, ip: est.ip || this.rede(o).ip };
    },

    // ─────────────── ligação automática dos cabos ───────────────
    /** Liga o RJ45 do aparelho na porta livre mais próxima (espelho de rede ou switch) e, se tiver entrada de energia, na tomada livre mais perto. */
    ligarAutomatico(id) {
      const map = S().mapaAtivo(), o = S().obj(id, map); if (!o) return { ok: false, motivo: 'Aparelho não encontrado.' };
      const msgs = [];
      this.portas(o).forEach((pt) => {
        if (S().caboNaPorta(map, o.id, pt.id)) return;
        /* [378ª] a altura conta na distância. CAUSA: só com x e y, o ponto "mais perto" podia ser o do andar de baixo */
        const alt = (q) => (window.Mapping && Mapping.yGlobalObjeto ? Mapping.yGlobalObjeto(map, q) : +q.elevacao || 0);
        const ops = S().opcoesDeConexao(map, o, pt.id).map((x) => ({ x, d: Math.hypot(x.obj.x - o.x, x.obj.y - o.y, (alt(x.obj) - alt(o)) * 1.5) })).sort((a, b) => a.d - b.d);
        const alvo = ops[0]; if (!alvo) { msgs.push((pt.tipo === 'rj45' ? 'Rede' : 'Energia') + ': nada livre ao alcance'); return; }
        const r = S().conectar({ obj: o.id, porta: pt.id }, { obj: alvo.x.obj.id, porta: alvo.x.porta.id }, { avisar: false });
        msgs.push((pt.tipo === 'rj45' ? '🌐 ' : '🔌 ') + (r.ok ? 'ligado em ' + (alvo.x.obj.nome || alvo.x.obj.tipo) : r.motivo));
      });
      return { ok: true, motivo: msgs.join(' · ') || 'Nada a ligar.' };
    },

    // ─────────────── bloco comum do painel de propriedades ───────────────
    painelHtml(o) {
      const st = this.status(null, o), d = this.def(o) || {}, r = this.rede(o), esc = window.InfraUI ? InfraUI.esc : String;
      return `<div class="map-panel-section"><div class="map-panel-section-title">🌐 Rede e energia</div>
        <div class="map-panel-field"><span>Estado</span><b>${st.online ? '🟢 online' : '🔴 offline'}</b></div>
        <div class="map-panel-field" style="font-size:12px"><span>Energia</span><span>${st.energia.ok ? '🟢 ' + esc({ poe: 'PoE pelo cabo de rede', tomada: 'tomada' + (st.energia.implicita ? ' do cômodo' : ''), ideal: 'ideal (simulação elétrica desligada)', bateria: 'bateria', ups: 'nobreak' }[st.energia.fonte] || st.energia.fonte) : '⚫ ' + esc(st.energia.motivo)}</span></div>
        <div class="map-panel-field" style="font-size:12px"><span>Rede</span><span>${st.rede.link ? '🟢 ' + esc(st.rede.via || 'link') + (st.rede.canalM ? ' · ' + String(st.rede.canalM).replace('.', ',') + ' m' : '') : '⚫ ' + esc(st.rede.status || 'sem cabo')}</span></div>
        <label class="map-panel-field"><span>IP estático</span><input type="text" id="infra-ip" value="${esc(r.ip)}"></label>
        <label class="map-panel-field"><span>Nome na rede</span><input type="text" id="infra-hn" value="${esc(r.hostname)}" maxlength="15"></label>
        <div class="map-panel-field" style="font-size:11.5px;color:var(--text-dim)"><span>Alimentação</span><span>${esc({ poe: 'PoE (802.3af/at) — energia pelo cabo de rede', ac: 'Fonte na tomada (rede elétrica)', bateria: 'Bateria interna' }[d.alimentacao] || d.alimentacao)}${d.watts ? ' · ' + d.watts + ' W' : ''}</span></div>
        <button type="button" class="btn sm secondary" id="infra-auto" title="Liga o RJ45 na porta livre mais próxima (espelho de rede ou switch) e a energia na tomada livre mais próxima">🔌 Ligar cabos automaticamente</button></div>`;
    },
    ligarPainel(panel, o, ctx) {
      const q = (s) => panel.querySelector(s), reabrir = () => { const at = (ctx && ctx._map && (ctx._map.objects || []).find((x) => x.id === o.id)) || o; if (ctx && ctx._openObjectPanel) ctx._openObjectPanel(at); };
      q('#infra-ip')?.addEventListener('change', (e) => { const v = e.target.value.trim(); if (NM() && !NM().ipValido(v)) { InfraUI.toast('IP inválido.', 'error'); return; } InfraTipos.gravar(o.id, 'rede', { ip: v }, { refazer: false }); });
      q('#infra-hn')?.addEventListener('change', (e) => InfraTipos.gravar(o.id, 'rede', { hostname: e.target.value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 15) }, { refazer: false }));
      q('#infra-auto')?.addEventListener('click', () => { const r = this.ligarAutomatico(o.id); InfraUI.toast(r.motivo, r.ok ? 'ok' : 'error', 3500); setTimeout(reabrir, 120); });
    },
  };
  window.InfraRede = InfraRede;
})();
