/* js/core/TroubleshootingEngine.js — [163ª rodada, 05/10/2026] Chamados de manutenção (help desk) com SLA, pontos e saldo (window.TroubleshootingEngine).
 *
 * Pedido (prompt 11, pilar 5): "TroubleshootingEngine gera chamados — impressora atolada, cabo de rede de 115 m, sobrecarga no circuito, desequilíbrio de
 * fases acima de 20 %, rede de proteção rompida — e verifica sozinho quando o problema foi resolvido no simulador; resolver dá pontos e crédito no saldo".
 *
 * DOIS JEITOS DE ABRIR UM CHAMADO:
 *   • INJEÇÃO (botão "Gerar chamado" ou automático a cada N horas simuladas): o motor CRIA a falha no mapa — atola a impressora (PrinterEngine), troca o
 *     patch cord de um PC por um de 115 m (canal > 110 m = sem link, TIA-568: máx. 100 m), liga um aquecedor de 4.500 W numa tomada (o disjuntor do
 *     circuito desarma), pendura 3.500 W numa fase só (desequilíbrio), e o usuário descobre e conserta usando as ferramentas do app;
 *   • DETECÇÃO: condições que surgem sozinhas viram chamado — disjuntor desarmado, desequilíbrio > 20 % (critério do pedido; NBR 5410 recomenda
 *     distribuir as cargas, projeto ≤ 15 %), no-break em sobrecarga, sala acima de 28 °C, cabo > 100 m.
 * VERIFICAÇÃO automática (a cada passo do relógio e quando um sistema avisa): o chamado fecha sozinho quando a
 *   condição some. SLA por tipo (horas simuladas): no prazo = pontos cheios + bônus em R$; atrasado = metade; vencido 2× o prazo = multa de SLA.
 * "Ação corretiva" paga: cada chamado oferece o conserto feito por um técnico terceirizado (custa R$ e metade dos pontos) — o caminho barato é
 *   consertar no simulador.
 * Dados: map.chamados = { lista:[{id,tipo,titulo,texto,alvoId,injetado,aberto,prazoH,status,pontos,bonus,resolvido}], pontos, auto, intervaloH }.
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, TM = () => window.TimeManager, E = () => window.Eletrica, S = () => window.PCSim, NM = () => window.NetworkManager, BM = () => window.BudgetManager, PE = () => window.PrinterEngine;
  const agoraH = () => (TM() ? TM().diaDoAno() * 24 + TM().hora() + (TM().ano || 0) * 8760 : Date.now() / 3.6e6);
  const toast = (m, t) => { if (window.InfraUI) InfraUI.toast(m, t); };
  const simAtiva = (map) => !!(map && map.eletrica && map.eletrica.ativo && E() && E().estado && E().estado.mapaId === map.id && E().estado.res);
  const nomeDe = (o) => (o && (o.nome || (window.BudgetManager ? BudgetManager.rotulo(o.tipo) : o.tipo))) || '?';

  // ─────────────── catálogo de chamados ───────────────
  const TIPOS = {
    atolamento: { rotulo: '🖨️ Impressora com papel atolado', prazoH: 4, pontos: 10, bonus: 150, custoTerc: 180,
      dica: 'Vá até a impressora no 3D, abra o painel dela e use "Remover atolamento" (ou clique no LCD).',
      candidatos: (map) => (map.objects || []).filter((o) => PE() && PE().ehImpressora(o) && !PE().dados(o).atolada),
      injetar: (map, o) => { PE().gravar(o.id, { atolada: { jobId: null, pagina: 1, prog: 0.4, energia: true } }); const r = PE().rt[o.id]; if (r) r.erro = 'atolada'; return 'A impressora "' + nomeDe(o) + '" parou com "Papel atolado nos roletes". Os usuários não conseguem imprimir.'; },
      detectar: (map) => (map.objects || []).filter((o) => PE() && PE().ehImpressora(o) && PE().dados(o).atolada).map((o) => ({ alvoId: o.id, texto: 'A impressora "' + nomeDe(o) + '" está com papel atolado.' })),
      resolvido: (map, c) => { const o = (window.PCSim && PCSim.obj ? PCSim.obj(c.alvoId, map) : (map.objects || []).find((x) => x.id === c.alvoId)); return !o || !PE().dados(o).atolada; },
      corrigir: (map, c) => { PE().removerAtolamento(c.alvoId); } },
    caboPcRede: { rotulo: '🌐 PC sem rede — cabo acima de 100 m', prazoH: 8, pontos: 20, bonus: 300, custoTerc: 650,
      dica: 'Rode "ipconfig" (Vitral) ou "ip a" (Raiz/Pomar) no PC: mídia desconectada. O canal Cat6 tem no máx. 100 m (90 m + 10 m de patch cords). Refaça o cabo (desconecte e conecte de novo um patch cord curto) ou leve um switch para perto do PC.',
      candidatos: (map) => (S() ? S().cabos(map).filter((c) => c.tipo === 'rj45' && !c._comprimento && (map.objects || []).some((o) => (o.id === c.a.obj || o.id === c.b.obj) && /^(desktop|notebook)$/.test(S().classeDe(o.tipo) || ''))) : []),
      injetar: (map, cabo) => { const pcId = ['a', 'b'].map((k) => cabo[k].obj).find((id) => /^(desktop|notebook)$/.test(S().classeDe(((map.objects || []).find((o) => o.id === id) || {}).tipo) || '')); IT().mapas().forEach((m) => (S().cabos(m) || []).forEach((k) => { if (k.id === cabo.id) k._comprimento = 115; })); IT().salvar(map); const pc = (map.objects || []).find((o) => o.id === pcId); return { alvoId: pcId, caboId: cabo.id, texto: 'O usuário do "' + nomeDe(pc) + '" diz que a rede caiu depois da reforma do layout (o cabo foi "esticado" por 115 m).' }; },
      detectar: (map) => (NM() ? NM().hosts(map).filter((o) => /^(desktop|notebook)$/.test(S().classeDe(o.tipo) || '') && (!window.Desempenho || Desempenho.ativo(o)) && (!NM().canalRapido || (NM().canalRapido(map, o) || 0) > 99)).map((o) => ({ o, e: NM().estado(map, o) }))   /* [244ª] filtro rápido do canal antes do estado completo */.filter((x) => x.e.canalM > 100).map((x) => ({ alvoId: x.o.id, texto: 'O canal de rede do "' + nomeDe(x.o) + '" tem ' + String(x.e.canalM).replace('.', ',') + ' m (máx. 100 m).' })) : []),
      resolvido: (map, c) => { const o = (window.PCSim && PCSim.obj ? PCSim.obj(c.alvoId, map) : (map.objects || []).find((x) => x.id === c.alvoId)); if (!o) return true; const e = NM().estado(map, o); return e.link && e.canalM <= 100; },
      corrigir: (map, c) => { IT().mapas().forEach((m) => (S().cabos(m) || []).forEach((k) => { if (k.id === c.caboId || ((k.a.obj === c.alvoId || k.b.obj === c.alvoId) && k._comprimento > 100)) delete k._comprimento; })); IT().salvar(map); } },
    sobrecarga: { rotulo: '⚡ Disjuntor desarmado (sobrecarga)', prazoH: 2, pontos: 25, bonus: 400, custoTerc: 350, requerSim: true,
      dica: 'Abra o painel elétrico (⚡): veja qual circuito desarmou e a corrente. Desligue/retire a carga extra da tomada (aparelho de 4.500 W) e religue o disjuntor.',
      candidatos: (map) => (map.objects || []).filter((o) => E() && E().classeDe(o.tipo) === 'tomada' && E().estado.res.alimentados.has(o.id) && !(o.eletrica && o.eletrica.upsId)),
      injetar: (map, o) => { E().paraTodos(o.id, (x) => { x.eletrica = Object.assign({}, x.eletrica || {}, { aparelhoLigado: true, potencia: 4500, _chamado: 'sobrecarga' }); }); E().atualizar(map); return { alvoId: o.id, texto: 'Alguém ligou um aquecedor de 4.500 W na tomada "' + nomeDe(o) + '" e parte do andar ficou sem energia.' }; },
      detectar: (map) => (simAtiva(map) ? (map.eletrica.circuitos || []).filter((c) => c.desarmado).map((c) => ({ alvoId: c.id, circuito: true, texto: 'O disjuntor do circuito "' + (c.nome || c.id) + '" desarmou.' })) : []),
      resolvido: (map, c) => { if (!simAtiva(map)) return false; if (c.circuito) { const k = (map.eletrica.circuitos || []).find((x) => x.id === c.alvoId); return !k || (!k.desarmado && k.ligado !== false); } const o = (window.PCSim && PCSim.obj ? PCSim.obj(c.alvoId, map) : (map.objects || []).find((x) => x.id === c.alvoId)); if (!o) return true; const e = E().eDe(o); const cargaOk = !(e.aparelhoLigado && +e.potencia > 2500); const circ = (map.eletrica.circuitos || []).find((k) => k.id === e.circuitoId) || null; return cargaOk && E().estado.res.alimentados.has(o.id) && !(circ && circ.desarmado); },
      corrigir: (map, c) => { const o = (window.PCSim && PCSim.obj ? PCSim.obj(c.alvoId, map) : (map.objects || []).find((x) => x.id === c.alvoId)); if (o) E().paraTodos(o.id, (x) => { x.eletrica = Object.assign({}, x.eletrica || {}, { aparelhoLigado: false, potencia: 0 }); }); (map.eletrica.circuitos || []).forEach((k) => { if (k.desarmado) { k.desarmado = false; k.ligado = true; } }); E().atualizar(map); } },
    desequilibrio: { rotulo: '⚖️ Desequilíbrio de fases acima de 20 %', prazoH: 24, pontos: 30, bonus: 500, custoTerc: 900, requerSim: true,
      dica: 'No painel elétrico, veja as correntes R/S/T do quadro. Mude a fase de circuitos monofásicos da fase mais carregada para a menos carregada (ou divida a carga) até a divergência ficar ≤ 20 %.',
      candidatos: (map) => (map.objects || []).filter((o) => E() && E().classeDe(o.tipo) === 'tomada' && E().estado.res.alimentados.has(o.id) && !(o.eletrica && (o.eletrica.aparelhoLigado || o.eletrica.upsId))),
      injetar: (map, o) => { E().paraTodos(o.id, (x) => { x.eletrica = Object.assign({}, x.eletrica || {}, { aparelhoLigado: true, potencia: 2200, _chamado: 'desequilibrio' }); }); E().atualizar(map); return { alvoId: o.id, texto: 'Instalaram um forno elétrico de 2.200 W na tomada "' + nomeDe(o) + '" — a fase dele ficou bem mais carregada que as outras.' }; },
      detectar: (map) => { if (!simAtiva(map)) return []; const f = E().estado.res.fases || {}; return Object.keys(f).filter((q) => (f[q].divergencia || 0) > 20 && ((f[q].R || 0) + (f[q].S || 0) + (f[q].T || 0)) > 3).map((q) => { const o = (window.PCSim && PCSim.obj ? PCSim.obj(q, map) : (map.objects || []).find((x) => x.id === q)); return { alvoId: q, quadro: true, texto: 'O quadro "' + nomeDe(o) + '" está com ' + Math.round(f[q].divergencia) + ' % de divergência entre as fases (R ' + f[q].R.toFixed(1) + ' A · S ' + f[q].S.toFixed(1) + ' A · T ' + f[q].T.toFixed(1) + ' A).' }; }); },
      resolvido: (map, c) => { if (!simAtiva(map)) return false; const f = E().estado.res.fases || {}; const qs = c.quadro ? [c.alvoId] : Object.keys(f); return qs.every((q) => !f[q] || (f[q].divergencia || 0) <= 20); },
      corrigir: (map, c) => { (map.objects || []).forEach((o) => { if (o.eletrica && o.eletrica._chamado === 'desequilibrio') E().paraTodos(o.id, (x) => { x.eletrica = Object.assign({}, x.eletrica, { aparelhoLigado: false, potencia: 0, _chamado: null }); }); }); E().atualizar(map); } },
    nobreak: { rotulo: '🔋 No-break desligado por sobrecarga', prazoH: 2, pontos: 20, bonus: 300, custoTerc: 400,
      dica: 'Abra 🔋 Energia: reduza a carga estabilizada (desmarque tomadas/quadro "Estabilizada" ou desligue aparelhos) para ficar abaixo da potência do no-break e clique "Rearmar".',
      detectar: (map) => (window.PowerContinuity ? PowerContinuity.nobreaks(map).filter((u) => PowerContinuity.estadoUps(map, u).modo === 'sobrecarga').map((u) => ({ alvoId: u.id, texto: 'O no-break "' + nomeDe(u) + '" desligou por sobrecarga e o rack ficou sem energia.' })) : []),
      resolvido: (map, c) => { const u = (window.PCSim && PCSim.obj ? PCSim.obj(c.alvoId, map) : (map.objects || []).find((x) => x.id === c.alvoId)); return !u || PowerContinuity.estadoUps(map, u).modo !== 'sobrecarga'; },
      corrigir: (map, c) => { PowerContinuity.rearmar(c.alvoId); } },
    calor: { rotulo: '🌡️ Sala acima de 28 °C', prazoH: 3, pontos: 15, bonus: 200, custoTerc: 500,
      dica: 'Abra ❄️ Climatização: confira se os fan coils da sala têm energia e água gelada (chiller ligado e na mesma tubulação) e o setpoint do termostato.',
      detectar: (map) => { const h = map.hvac && map.hvac.comodos; if (!h) return []; return Object.keys(h).filter((k) => h[k].T > 28).map((k) => ({ alvoId: k, texto: 'Reclamação de calor: "' + (h[k].nome || 'sala') + '" está a ' + h[k].T.toFixed(1).replace('.', ',') + ' °C.' })); },
      resolvido: (map, c) => { const st = map.hvac && map.hvac.comodos && map.hvac.comodos[c.alvoId]; return !st || st.T <= 27; },
      corrigir: (map, c) => { const st = map.hvac.comodos[c.alvoId]; if (st) st.T = st.setpoint || 23; } },
  };

  const TroubleshootingEngine = {
    TIPOS,
    dados(map) {
      map = map || IT().mapaAtivo(); if (!map) return null; const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.chamados); if (outro && !map.chamados) map.chamados = outro.chamados;
      const d = map.chamados = map.chamados || {}; d.lista = (d.lista || []).filter((c) => c.status !== 'aberto' || TIPOS[c.tipo]);   /* [253ª] chamado aberto de um tipo que não existe mais (ex.: das redes de proteção removidas, em mapas antigos) é ignorado */ d.pontos = d.pontos || 0; if (d.auto == null) d.auto = false; d.intervaloH = d.intervaloH || 8; d.n = d.n || 0;
      IT().mapas().forEach((m) => { if (m.id === map.id) m.chamados = d; }); return d;
    },
    abertos(map) { return this.dados(map).lista.filter((c) => c.status === 'aberto'); },
    _abrir(map, tipo, info, injetado) {
      const d = this.dados(map), T = TIPOS[tipo]; if (d.lista.some((c) => c.status === 'aberto' && c.tipo === tipo && c.alvoId === info.alvoId)) return null;
      d.n++; const c = Object.assign({ id: 'CH-' + String(1000 + d.n), tipo, titulo: T.rotulo, injetado: !!injetado, aberto: agoraH(), abertoTxt: TM() ? TM().dataTexto() + ' ' + TM().horaTexto() : '', prazoH: T.prazoH, status: 'aberto', pontos: T.pontos, bonus: T.bonus }, info);
      d.lista.unshift(c); d.lista = d.lista.slice(0, 60); IT().salvar(map);
      toast('🎫 Novo chamado ' + c.id + ': ' + T.rotulo + ' — ' + c.texto, 'error');
      if (TM()) TM().emit('onTicket', { chamado: c });
      return c;
    },
    /** Injeta uma falha (tipo opcional; senão sorteia entre os possíveis). Devolve o chamado ou null. */
    gerar(tipo) {
      const map = IT().mapaAtivo(); if (!map) return null;
      const possiveis = (tipo ? [tipo] : Object.keys(TIPOS)).filter((k) => { const T = TIPOS[k]; if (!T.injetar) return false; if (T.requerSim && !simAtiva(map)) return false; if (/^(caboPcRede|desequilibrio)$/.test(k) && this.abertos(map).some((c) => c.tipo === k)) return false; try { return T.candidatos(map).length > 0; } catch (e) { return false; } });
      if (!possiveis.length) { toast('Nada para quebrar' + (tipo ? ' desse tipo' : '') + ' agora (coloque impressoras, PCs em rede ou ative a simulação elétrica).'); return null; }
      const k = possiveis[Math.floor(Math.random() * possiveis.length)], T = TIPOS[k], cs = T.candidatos(map), alvo = cs[Math.floor(Math.random() * cs.length)];
      let info = T.injetar(map, alvo); if (typeof info === 'string') info = { alvoId: alvo.id, texto: info };
      return this._abrir(map, k, info, true);
    },
    /** falha crítica avisada por outro sistema (ex.: rede de proteção rompida). */
    falhaCritica(ev) { const map = IT().mapaAtivo(); if (!map || !ev || !TIPOS[ev.tipo]) return; this._abrir(map, ev.tipo, { alvoId: ev.redeId || ev.alvoId, texto: ev.texto || TIPOS[ev.tipo].rotulo }, false); },
    /** Confere os chamados abertos (fecha os resolvidos, aplica SLA) e detecta condições novas. */
    verificar() {
      const map = IT().mapaAtivo(); if (!map) return; const d = this.dados(map), h = agoraH();
      let mudou = false;   /* [184ª] só grava se algum chamado mudou (antes: IT().salvar a cada 2 s, sempre — 10× em 20 s parado) */
      d.lista.forEach((c) => {
        if (c.status !== 'aberto') return; const T = TIPOS[c.tipo]; let ok = false; try { ok = T.resolvido(map, c); } catch (e) { ok = false; }
        if (ok || (h - c.aberto > c.prazoH * 2 && !c.multado)) mudou = true;
        const dt = h - c.aberto;
        if (ok) { const noPrazo = dt <= c.prazoH; const pts = c.terceirizado ? Math.round(c.pontos / 2) : noPrazo ? c.pontos : Math.round(c.pontos / 2), bon = c.terceirizado ? 0 : noPrazo ? c.bonus : Math.round(c.bonus / 2);
          Object.assign(c, { status: 'resolvido', resolvidoTxt: TM() ? TM().dataTexto() + ' ' + TM().horaTexto() : '', tempoH: Math.round(dt * 10) / 10, pontosGanhos: pts, bonusGanho: bon, noPrazo });
          d.pontos += pts; if (bon && BM()) BM().lancar(map, bon, c.id + ' resolvido' + (noPrazo ? ' no prazo' : ' (atrasado)'));
          toast('✅ ' + c.id + ' resolvido' + (noPrazo ? ' no prazo' : ' com atraso') + ': +' + pts + ' pontos' + (bon ? ' e ' + InfraUI.reais(bon) : '') + '.');
          if (TM()) TM().emit('onTicketResolved', { chamado: c });
        } else if (dt > c.prazoH * 2 && !c.multado) { c.multado = true; const multa = Math.round(c.bonus * 0.6); if (BM()) BM().lancar(map, -multa, c.id + ' — SLA estourado'); d.pontos = Math.max(0, d.pontos - Math.round(c.pontos / 2)); toast('⏰ ' + c.id + ' estourou o SLA (' + c.prazoH + ' h): multa de ' + InfraUI.reais(multa) + '.', 'error'); }
      });
      // detecção (sem duplicar)
      Object.keys(TIPOS).forEach((k) => { const T = TIPOS[k]; if (!T.detectar) return; let l = []; try { l = T.detectar(map) || []; } catch (e) { l = []; } l.forEach((info) => { if (d.lista.some((c) => c.status === 'aberto' && (c.alvoId === info.alvoId || (k === 'sobrecarga' && c.tipo === 'sobrecarga')) && (c.tipo === k || (k === 'sobrecarga' && c.tipo === 'sobrecarga')))) return; if (/^(caboPcRede|desequilibrio)$/.test(k) && d.lista.some((c) => c.status === 'aberto' && c.tipo === k)) return;   /* um chamado por vez desses tipos (o injetado aponta a tomada; o detectado, o quadro) */ this._abrir(map, k, info, false); }); });
      if (mudou) IT().salvar(map);   /* chamados novos já gravam em _abrir */
      if (window.ChamadosUI && ChamadosUI.aberto()) ChamadosUI.render();
    },
    /** Técnico terceirizado: conserta na hora, custa R$ e metade dos pontos. */
    terceirizar(id) {
      const map = IT().mapaAtivo(), c = this.dados(map).lista.find((x) => x.id === id); if (!c || c.status !== 'aberto') return; const T = TIPOS[c.tipo];
      try { T.corrigir(map, c); } catch (e) { console.warn('[Chamados]', e); }
      c.terceirizado = true; if (BM()) BM().lancar(map, -T.custoTerc, c.id + ' — técnico terceirizado', 'terceiro'); this.verificar();
    },
    cancelar(id) { const map = IT().mapaAtivo(), c = this.dados(map).lista.find((x) => x.id === id); if (c && c.status === 'aberto') { c.status = 'cancelado'; IT().salvar(map); } },
    passo() {
      const map = IT().mapaAtivo(); if (!map) return; const d = this.dados(map), h = agoraH();
      if (d.auto && (d._ultAuto == null || h - d._ultAuto >= d.intervaloH)) { const primeiro = d._ultAuto == null; d._ultAuto = h; if (!primeiro && Math.random() < 0.7) this.gerar(); }
      const a = performance.now(), iv = (map.objects || []).length > 5000 ? 30000 : 2000; if (this._tv && a - this._tv < iv) return; this._tv = a; this.verificar();   /* [242ª] mapa grande (> 5 mil objetos): confere a cada 30 s — a detecção monta o grafo da rede do mapa inteiro (150 ms no campus) */
    },
    serialize(map) { return JSON.parse(JSON.stringify(this.dados(map))); },
    deserialize(map, s) { if (s) { Object.assign(this.dados(map), s); IT().salvar(map); } },
  };
  window.TroubleshootingEngine = TroubleshootingEngine;
  const TE = TroubleshootingEngine;
  if (TM()) TM().on('onTick', () => { try { TE.passo(); } catch (e) { console.warn('[Chamados]', e); } });

  // ─────────────── painel de chamados ───────────────
  const ChamadosUI = {
    aberto() { return !!document.getElementById('ch-painel'); },
    abrir() { this._p = InfraUI.painel('ch-painel', '🎫 Chamados de manutenção', { largura: 540 }); this.render(); },
    render() {
      const p = this._p, map = IT().mapaAtivo(); if (!p || !map || !this.aberto()) return; if (document.activeElement && p.corpo.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName)) return;
      const d = TE.dados(map), esc = InfraUI.esc, h = agoraH(), ab = d.lista.filter((c) => c.status === 'aberto'), fe = d.lista.filter((c) => c.status !== 'aberto');
      p.corpo.innerHTML = `<div class="infra-kpi"><div>Pontos<b>${d.pontos}</b></div><div>Abertos<b style="color:${ab.length ? '#f59e0b' : '#22c55e'}">${ab.length}</b></div><div>Resolvidos<b>${fe.filter((c) => c.status === 'resolvido').length}</b>${fe.filter((c) => c.noPrazo).length} no prazo</div><div>Saldo<b>${BM() ? InfraUI.reais(BM().saldo(map).saldo) : '—'}</b></div></div>
        <div class="infra-lin"><select id="ch-tipo"><option value="">sortear falha</option>${Object.keys(TIPOS).filter((k) => TIPOS[k].injetar).map((k) => `<option value="${k}">${esc(TIPOS[k].rotulo)}</option>`).join('')}</select><button type="button" class="btn sm" id="ch-gerar">🎲 Gerar chamado</button>
          <label style="font-size:12px"><input type="checkbox" id="ch-auto" ${d.auto ? 'checked' : ''}> automático a cada <input type="number" id="ch-int" min="1" max="72" value="${d.intervaloH}" style="width:44px"> h simuladas</label></div>
        ${ab.map((c) => { const T = TIPOS[c.tipo], dt = h - c.aberto, rest = c.prazoH - dt; return `<div class="pcb-slot" style="display:block;border-left:3px solid ${rest < 0 ? '#ef4444' : '#f59e0b'};padding-left:6px;margin:6px 0"><b>${esc(c.id)}</b> — ${esc(c.titulo)} <span style="font-size:11px;color:var(--text-dim)">aberto ${esc(c.abertoTxt)} · SLA ${c.prazoH} h · ${rest >= 0 ? 'restam ' + InfraUI.num(rest, 1) + ' h' : '<span style="color:#ef4444">atrasado ' + InfraUI.num(-rest, 1) + ' h</span>'}</span>
          <div style="margin:3px 0">${esc(c.texto)}</div><details><summary style="cursor:pointer;font-size:12px">💡 Dica</summary><div style="font-size:12px">${esc(T.dica)}</div></details>
          <div class="infra-lin"><span style="font-size:11.5px">Recompensa: ${c.pontos} pts + ${InfraUI.reais(c.bonus)}</span><button type="button" class="btn sm secondary" data-terc="${c.id}" title="Conserta na hora; custa ${InfraUI.reais(T.custoTerc)} e você ganha só metade dos pontos">👷 Terceirizar (${InfraUI.reais(T.custoTerc)})</button><button type="button" class="btn sm secondary" data-canc="${c.id}">✖</button></div></div>`; }).join('') || '<div class="pcb-msg">Nenhum chamado aberto. 👍</div>'}
        ${fe.length ? '<div class="pcb-sec">Histórico</div><table>' + fe.slice(0, 15).map((c) => `<tr><td>${esc(c.id)}</td><td>${esc(c.titulo)}</td><td>${c.status === 'resolvido' ? (c.terceirizado ? '👷' : c.noPrazo ? '✅' : '🕒') + ' ' + InfraUI.num(c.tempoH, 1) + ' h · +' + c.pontosGanhos + ' pts' : 'cancelado'}</td></tr>`).join('') + '</table>' : ''}`;
      const q = (s) => p.corpo.querySelector(s);
      q('#ch-gerar').onclick = () => { TE.gerar(q('#ch-tipo').value || null); this.render(); };
      q('#ch-auto').onchange = (e) => { d.auto = e.target.checked; d._ultAuto = null; IT().salvar(map); };
      q('#ch-int').onchange = (e) => { d.intervaloH = Math.max(1, Math.min(72, +e.target.value || 8)); IT().salvar(map); e.target.blur(); };
      p.corpo.querySelectorAll('[data-terc]').forEach((b) => { b.onclick = () => { TE.terceirizar(b.dataset.terc); this.render(); }; });
      p.corpo.querySelectorAll('[data-canc]').forEach((b) => { b.onclick = () => { TE.cancelar(b.dataset.canc); this.render(); }; });
    },
  };
  window.ChamadosUI = ChamadosUI;
  setInterval(() => { if (ChamadosUI.aberto()) ChamadosUI.render(); }, 3000);

  // ─────────────── hub "🏢 Infra" (botão do 3D) ───────────────
  const InfraHub = {
    abrir() {
      const p = InfraUI.painel('infra-hub', '🏢 Infraestrutura predial', { largura: 340 }), map = IT().mapaAtivo();
      const ab = map ? TE.abertos(map).length : 0, s = map && BM() ? BM().saldo(map) : null, fp = map && window.PowerContinuity ? PowerContinuity.fatorPotencia(map) : null, rede = map && window.PowerContinuity ? PowerContinuity.redeOk(map) : true;
      const it = [['hvac', '❄️ Climatização (HVAC)', 'chiller, fan coils, termostatos, mapa térmico'], ['energia', '🔋 Energia', (rede ? 'rede normal' : '⚠ CONCESSIONÁRIA EM FALHA') + (fp ? ' · FP ' + InfraUI.num(fp.FP, 2) : '')], ['ns', '🛡️ Serviços de rede', 'DNS, NAS (SMB) e firewall por zonas'], ['orc', '💰 Orçamento', s ? 'saldo ' + InfraUI.reais(s.saldo) : 'materiais, conta de energia, CSV'], ['ch', '🎫 Chamados', ab ? ab + ' aberto(s)' : 'nenhum aberto']];
      p.corpo.innerHTML = it.map(([k, r, sub]) => `<button type="button" class="btn secondary" data-hub="${k}" style="display:block;width:100%;text-align:left;margin:4px 0">${r}<br><span style="font-size:11px;opacity:.75">${InfraUI.esc(sub)}</span></button>`).join('');
      p.corpo.querySelectorAll('[data-hub]').forEach((b) => { b.onclick = () => { p.fechar(); ({ hvac: () => HVACUI.abrir(), energia: () => EnergiaUI.abrir(), ns: () => NSUI.abrir(null, 'dns'), orc: () => BudgetUI.abrir(), ch: () => ChamadosUI.abrir() })[b.dataset.hub](); }; });
    },
  };
  window.InfraHub = InfraHub;
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-infra'); if (b) { e.stopPropagation(); InfraHub.abrir(); } }, true);

  // ─────────────── Configurações 3D (MapConfigExtras) ───────────────
  const abrirI = { hvac: () => HVACUI.abrir(), energia: () => EnergiaUI.abrir(), ns: () => NSUI.abrir(null, 'dns'), orc: () => BudgetUI.abrir(), ch: () => ChamadosUI.abrir() };
  if (window.MapConfigExtras) MapConfigExtras.registrar({
    id: 'infraBasica', ordem: 30,
    html: () => `<div class="mapconfig-section"><h4>🏢 Infraestrutura predial</h4><span class="d" style="display:block;margin-bottom:6px">Climatização (chiller, fan coils, mapa térmico), energia (no-breaks, queda da concessionária, fator de potência), DNS/NAS/firewall, orçamento e chamados de manutenção. Tudo fica salvo no mapa.</span><div style="display:flex;gap:6px;flex-wrap:wrap">${[['hvac', '❄️ Climatização'], ['energia', '🔋 Energia'], ['ns', '🛡️ DNS/NAS/Firewall'], ['orc', '💰 Orçamento'], ['ch', '🎫 Chamados']].map(([k, r]) => `<button type="button" class="btn sm secondary" data-abrir-info="${k}">${r}</button>`).join('')}</div></div>`,
    wire: (modal) => modal.querySelectorAll('[data-abrir-info]').forEach((b) => { b.onclick = () => abrirI[b.dataset.abrirInfo](); }),
  });

  // ─────────────── persistência única (serialize/deserialize de todos os sistemas da 163ª) ───────────────
  window.InfraBasica = {
    serialize(map) { map = map || IT().mapaAtivo(); return { hvac: window.HVACSystem && HVACSystem.serialize(map), energia: window.PowerContinuity && PowerContinuity.serialize(map), netServices: window.NetServices && NetServices.serialize(map), orcamento: BM() && BM().serialize(map), chamados: TE.serialize(map) }; },
    deserialize(map, s) { if (!s) return; map = map || IT().mapaAtivo(); if (s.hvac) HVACSystem.deserialize(map, s.hvac); if (s.energia) PowerContinuity.deserialize(map, s.energia); if (s.netServices) NetServices.deserialize(map, s.netServices); if (s.orcamento) BM().deserialize(map, s.orcamento); if (s.chamados) TE.deserialize(map, s.chamados); },
  };
})();
