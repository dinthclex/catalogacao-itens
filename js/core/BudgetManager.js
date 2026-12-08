/* js/core/BudgetManager.js — [163ª rodada, 05/10/2026] Orçamento da obra e custo de operação (window.BudgetManager).
 *
 * Pedido (prompt 11, pilar 4): "BudgetManager: lista de materiais (BOM) gerada a partir do mapa (equipamentos, metros de cabo, eletrocalhas e
 * tubulações, redes de proteção, etiquetas…) com preços editáveis, exportToCSV(), conta de energia com tarifa de ponta/fora de ponta e multas
 * (reativo e ar-condicionado fora do expediente), gráfico do custo acumulado e saldo da verba".
 *
 * CAPEX (BOM): equipamentos (contagem por tipo × preço unitário), cabos dos PCs (m × R$/m por tipo: Cat6, força), rotas da infraestrutura
 *   (eletrocalha, perfilado, canaleta, eletroduto, tubulação de água fria/quente: m × R$/m + conexões), redes de proteção (insumos da 162ª),
 *   etiquetas e paredes (drywall, m²). Preços de referência de mercado (SP, 2026, sem frete/instalação) — todos editáveis e salvos no mapa.
 * OPEX: energia (kWh por posto tarifário do TimeManager — ponta 18–21 h em dias úteis), excedente de reativo (PowerContinuity, FP < 0,92) e
 *   desperdício: climatização ligada fora do expediente (antes das 7 h, depois das 19 h ou fim de semana) — a energia desse período vira multa interna.
 * SALDO = verba − CAPEX − OPEX + bônus dos chamados resolvidos (TroubleshootingEngine) − multas de SLA.
 * Série do custo acumulado: 1 ponto por hora simulada (até 720 pontos = 30 dias), gráfico de linhas em canvas (InfraUI.linha).
 * exportToCSV(): CSV no padrão do Excel brasileiro (separador ";", vírgula decimal, BOM UTF-8) baixado por Blob — funciona offline (file:///).
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, TM = () => window.TimeManager, S = () => window.PCSim;
  // preços de referência (R$) — unidade, salvo outra indicação
  const PRECOS = {
    pc_gabinete: 3500, workstation: 9000, pc_escritorio: 2900, pc_casa: 1600, pc_casa_preto: 1400, 'piso-patamares': 4800, 'vitrine-exposicao': 9500, notebook: 4200, pc_monitor: 900, teclado: 90, mouse: 45, rack: 2500, switch24: 1800, switch48: 3200, patchpanel24: 450, patchpanel48: 800,
    nobreak_torre: 1400, nobreak_1u: 1900, nobreak_2u: 4200, nobreak_corporativo: 85000, pdu8: 380, servidor_rack: 18000,
    cftv_bullet: 420, cftv_dome: 450, cftv_ptz: 4500, cftv_lpr: 3800, sensor_ivp: 65, sensor_magnetico: 25, sirene: 60, alarme_central: 650, catraca: 6800, leitor_biometrico: 950, fechadura_eletroima: 320,
    servidor_autenticacao: 6500, monitor_cftv: 3600, guarita: 18000, cancela_auto: 7800,
    chiller_ar: 520000, torre_resfriamento: 65000, fancoil: 6800, termostato: 480, banco_capacitores: 9500, servidor_dns: 7200, nas_storage: 4800, firewall_utm: 6200,
    luminaria: 120, 'luminaria-mesa': 90, interruptor: 22, tomada: 28, 'tomada-20a': 32, 'tomada-dupla': 45, quadro: 650, disjuntor: 35, 'ar-condicionado': 3200, ventilador: 280, bandeira: 160,
    mesa: 750, cadeira: 620, armario: 1100, estante: 480, extintor: 180, impressora: 1500,
  };
  const POR_M = { cabo_rj45: 3.2, cabo_ac: 6.5, ec: 48, pf: 26, cn: 16, ed: 12, af: 19, aq: 32, conexao: 18, parede_m2: 95, etiqueta: 0.9 };
  const NOMES_ROTA = { ec: 'Eletrocalha perfurada', pf: 'Perfilado 38×38', cn: 'Canaleta', ed: 'Eletroduto', af: 'Tubo PVC água fria', aq: 'Tubo PPR água quente' };
  const r2 = (x) => Math.round(x * 100) / 100;

  const BudgetManager = {
    PRECOS, POR_M,
    dados(map) {
      map = map || IT().mapaAtivo(); if (!map) return null; const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.orcamento); if (outro && !map.orcamento) map.orcamento = outro.orcamento;
      const d = map.orcamento = map.orcamento || {}; if (d.verba == null) d.verba = 500000; d.precos = d.precos || {}; d.desperdicio = d.desperdicio || { kWh: 0, reais: 0 }; d.serie = d.serie || []; d.bonus = d.bonus || 0; d.multasSla = d.multasSla || 0; d.terceiros = d.terceiros || 0; if (d.expediente == null) d.expediente = [7, 19];
      IT().mapas().forEach((m) => { if (m.id === map.id) m.orcamento = d; }); return d;
    },
    preco(map, chave, padrao) { const p = this.dados(map).precos[chave]; return p != null ? +p : (padrao != null ? padrao : (PRECOS[chave] != null ? PRECOS[chave] : POR_M[chave] != null ? POR_M[chave] : 0)); },
    setPreco(map, chave, v) { this.dados(map).precos[chave] = Math.max(0, +v || 0); IT().salvar(map); },
    rotulo(tipo) { const ic = window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[tipo]; if (ic && ic.label) return ic.label; const p = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tipo]; const ot = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(tipo); return (ot && ot.rotulo) || (p && p.rotulo) || (window.RedeEquip && RedeEquip.REDE_CATALOGO && RedeEquip.REDE_CATALOGO.TIPOS[tipo] && RedeEquip.REDE_CATALOGO.TIPOS[tipo].rotulo) || tipo; },
    /** Lista de materiais: [{ grupo, chave, item, qtd, un, unit, total }] */
    bom(map) {
      map = map || IT().mapaAtivo(); if (!map) return []; const out = [], add = (grupo, chave, item, qtd, un, unit) => { if (!(qtd > 0)) return; out.push({ grupo, chave, item, qtd: r2(qtd), un, unit: r2(unit), total: r2(qtd * unit) }); };
      const CTS = window.CableTraySystem, cont = {};
      (map.objects || []).forEach((o) => { if (!o.tipo || o.visibility === false) return; if (CTS && CTS.ehCT && CTS.ehCT(o.tipo)) return; if (/^(texto|cubo|parede|porta|janela)$/.test(o.tipo)) return; cont[o.tipo] = (cont[o.tipo] || 0) + 1; });
      Object.keys(cont).sort().forEach((t) => { const imp = S() && S().classeDe(t) === 'impressora'; add('Equipamentos', t, this.rotulo(t), cont[t], 'un', this.preco(map, t, imp ? this.preco(map, 'impressora') : undefined)); });
      // cabos dos PCs/impressoras/infra (patch cords e força)
      if (S()) { const porId = new Map((map.objects || []).map((o) => [o.id, o])), d3 = (A, B) => (A && B ? Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) : 0), m = { rj45: 0, ac: 0 };
        S().cabos(map).forEach((c) => { if (m[c.tipo] == null) return; const a = porId.get(c.a.obj), b = porId.get(c.b.obj); if (!a || !b) return; let L = c._comprimento; if (!L) { try { L = d3(S().posPorta(map, a, c.a.porta), S().posPorta(map, b, c.b.porta)) * 1.25; } catch (e) { L = 2; } } m[c.tipo] += Math.max(0.5, L); });
        add('Cabos', 'cabo_rj45', 'Cabo de rede U/UTP Cat6 (patch cords)', m.rj45, 'm', this.preco(map, 'cabo_rj45')); add('Cabos', 'cabo_ac', 'Cabo de força PP 3×1,5 mm²', m.ac, 'm', this.preco(map, 'cabo_ac')); }
      // rotas de infraestrutura (eletrocalhas, eletrodutos, tubulações hidráulicas)
      if (CTS) { const m = {}, cx = {};
        (map.objects || []).forEach((o) => { const t = o.tipo || '', k = (t.match(/^ct-(ec|pf|cn|ed|af|aq)-rota$/) || [])[1]; if (!k) return; try { const rel = (CTS.analise2D(o) || {}).rel || {}; m[k] = (m[k] || 0) + (rel.comprimento || (rel.barras || []).reduce((a, b) => a + (+b.L || 0), 0)); cx[k] = (cx[k] || 0) + ((rel.conexoes || []).length + (rel.emendas || 0)); } catch (e) { /* rota sem análise */ } });
        Object.keys(m).forEach((k) => { add('Infraestrutura', k, NOMES_ROTA[k], m[k], 'm', this.preco(map, k)); add('Infraestrutura', 'conexao', 'Conexões/curvas/emendas — ' + NOMES_ROTA[k], cx[k], 'un', this.preco(map, 'conexao')); });
      }
      // paredes (drywall)
      const alt = map.alturaPiso || 2.8, mp = (map.walls || []).reduce((a, w) => a + Math.hypot(w.x2 - w.x1, w.y2 - w.y1) * (+w.altura || alt), 0); add('Estrutura', 'parede_m2', 'Parede drywall (placa ST + perfis)', mp, 'm²', this.preco(map, 'parede_m2'));
      // etiquetas   /* [253ª] as "redes de proteção" antigas foram removidas (a rede anti-pássaros nova é um objeto comum do mapa) */
      const ne = (map.etiquetas || []).length; add('Identificação', 'etiqueta', 'Etiquetas autoadesivas (patrimônio/aviso)', ne, 'un', this.preco(map, 'etiqueta'));
      return out;
    },
    capex(map) { return r2(this.bom(map).reduce((a, x) => a + x.total, 0)); },
    /** Conta de energia + multas: { kWhPonta, kWhFora, energia, reativo, desperdicio, total } */
    conta(map) {
      map = map || IT().mapaAtivo(); const tm = TM(), d = this.dados(map), k = tm ? tm.kWh : { ponta: 0, foraPonta: 0, custo: 0 };
      const reat = (map.energia && map.energia.reativo && map.energia.reativo.reais) || 0;
      const energia = k.custo != null ? k.custo : (k.ponta * tm.tarifa.ponta + k.foraPonta * tm.tarifa.foraPonta);
      return { kWhPonta: r2(k.ponta || 0), kWhFora: r2(k.foraPonta || 0), energia: r2(energia), reativo: r2(reat), desperdicio: r2(d.desperdicio.reais), total: r2(energia + reat + d.desperdicio.reais) };
    },
    saldo(map) { map = map || IT().mapaAtivo(); const d = this.dados(map), c = this.capex(map), o = this.conta(map).total; return { verba: d.verba, capex: c, opex: o, bonus: r2(d.bonus), multasSla: r2(d.multasSla), terceiros: r2(d.terceiros), saldo: r2(d.verba - c - o + d.bonus - d.multasSla - d.terceiros) }; },
    lancar(map, valor, motivo, tipo) { const d = this.dados(map); if (valor >= 0) d.bonus += valor; else if (tipo === 'terceiro') d.terceiros += -valor; else d.multasSla += -valor; (d.lancamentos = d.lancamentos || []).push({ t: TM() ? TM().dataTexto() + ' ' + TM().horaTexto() : '', valor: r2(valor), motivo }); d.lancamentos = d.lancamentos.slice(-80); IT().salvar(map); },
    /** Climatização ligada fora do expediente? Potência (W) desperdiçada agora. */
    desperdicioW(map) {
      const tm = TM(); if (!tm) return 0; const h = tm.hora(), dia = tm.diaDaSemana(), d = this.dados(map), fora = h < d.expediente[0] || h >= d.expediente[1] || dia === 0 || dia === 6; if (!fora) return 0;
      const E = window.Eletrica; let W = 0;
      (map.objects || []).forEach((o) => { if (o.tipo === 'chiller_ar') W += o._hvacW || 0; else if (o.tipo === 'ar-condicionado' && E) { const e = E.eDe(o); if (e.ligado !== false) W += +e.potencia || 0; } else if (o.tipo === 'fancoil' && window.HVACSystem && HVACSystem._fc && HVACSystem._fc[o.id] && HVACSystem._fc[o.id].on) W += 120; });
      return W;
    },
    passo(dh) {
      const map = IT().mapaAtivo(); if (!map || !(dh > 0)) return; const d = this.dados(map), tm = TM();
      const W = this.desperdicioW(map); if (W > 0) { const kWh = W / 1000 * dh, tar = tm.estado.ponta ? tm.tarifa.ponta : tm.tarifa.foraPonta; d.desperdicio.kWh += kWh; d.desperdicio.reais += kWh * tar; this._avisoDesp(W); }
      const chave = tm.diaDoAno() + ':' + Math.floor(tm.hora()); if (d._ultSerie !== chave) { d._ultSerie = chave; const c = this.conta(map); d.serie.push({ r: tm.dataTexto().slice(0, 5) + ' ' + String(Math.floor(tm.hora())).padStart(2, '0') + 'h', opex: c.total, capex: this.capex(map) }); if (d.serie.length > 720) d.serie.splice(0, d.serie.length - 720); }
    },
    _avisoDesp(W) { const a = performance.now(); if (this._tDesp && a - this._tDesp < 120000) return; this._tDesp = a; if (window.InfraUI) InfraUI.toast('💸 Climatização ligada fora do expediente (' + Math.round(W) + ' W) — a energia desse período entra como desperdício no orçamento.'); },
    /** CSV pt-BR (Excel): devolve o texto e baixa o arquivo. */
    exportToCSV(baixar = true) {
      const map = IT().mapaAtivo(); if (!map) return ''; const n = (x) => String(r2(x)).replace('.', ','), q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
      const linhas = [['Grupo', 'Item', 'Tipo', 'Qtd', 'Un', 'Preço unit. (R$)', 'Total (R$)'].map(q).join(';')];
      this.bom(map).forEach((x) => linhas.push([q(x.grupo), q(x.item), q(x.chave), n(x.qtd), q(x.un), n(x.unit), n(x.total)].join(';')));
      const c = this.conta(map), s = this.saldo(map);
      linhas.push('', [q('Operação'), q('Energia fora de ponta (kWh)'), '', n(c.kWhFora)].join(';'), [q('Operação'), q('Energia na ponta (kWh)'), '', n(c.kWhPonta)].join(';'), [q('Operação'), q('Conta de energia'), '', '', '', '', n(c.energia)].join(';'), [q('Operação'), q('Excedente de reativo (FP < 0,92)'), '', '', '', '', n(c.reativo)].join(';'), [q('Operação'), q('Climatização fora do expediente'), '', '', '', '', n(c.desperdicio)].join(';'));
      linhas.push('', [q('Resumo'), q('Verba'), '', '', '', '', n(s.verba)].join(';'), [q('Resumo'), q('CAPEX (materiais)'), '', '', '', '', n(s.capex)].join(';'), [q('Resumo'), q('OPEX (energia e multas)'), '', '', '', '', n(s.opex)].join(';'), [q('Resumo'), q('Bônus de chamados'), '', '', '', '', n(s.bonus)].join(';'), [q('Resumo'), q('Multas de SLA'), '', '', '', '', n(s.multasSla)].join(';'), [q('Resumo'), q('Técnicos terceirizados'), '', '', '', '', n(s.terceiros)].join(';'), [q('Resumo'), q('Saldo'), '', '', '', '', n(s.saldo)].join(';'));
      const txt = '﻿' + linhas.join('\r\n');
      if (baixar) { try { const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = 'orcamento-' + String(map.nome || map.id || 'mapa').replace(/[^\w-]+/g, '_') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); } catch (e) { console.warn('[Orçamento] CSV', e); } }
      return txt;
    },
    serialize(map) { return JSON.parse(JSON.stringify(this.dados(map))); },
    deserialize(map, s) { if (s) { Object.assign(this.dados(map), s); IT().salvar(map); } },
  };
  window.BudgetManager = BudgetManager;
  if (TM()) { let ult = null; TM().on('onTick', () => { const tm = TM(), agora = tm.diaDoAno() * 24 + tm.hora(); if (ult == null) { ult = agora; return; } let dh = agora - ult; ult = agora; if (dh < 0) dh += 365 * 24; if (dh > 6) dh = 6; try { BudgetManager.passo(dh); } catch (e) { console.warn('[Orçamento]', e); } }); }

  // ─────────────── painel ───────────────
  const BudgetUI = {
    aba: 'bom',
    abrir(aba) { if (aba) this.aba = aba; this._p = InfraUI.painel('orc-painel', '💰 Orçamento e custos', { largura: 620, aoFechar: () => clearInterval(this._t) }); this.render(); clearInterval(this._t); this._t = setInterval(() => { if (!document.getElementById('orc-painel')) { clearInterval(this._t); return; } if (this.aba !== 'bom') this.render(); }, 2000); },
    render() {
      const p = this._p, map = IT().mapaAtivo(); if (!p || !map) return; if (document.activeElement && p.corpo.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      const B = BudgetManager, esc = InfraUI.esc, R$ = InfraUI.reais, s = B.saldo(map), d = B.dados(map);
      let h = `<div class="infra-kpi"><div>Verba<b>${R$(s.verba)}</b></div><div>Materiais (CAPEX)<b>${R$(s.capex)}</b></div><div>Operação (OPEX)<b>${R$(s.opex)}</b></div><div>Chamados<b style="color:#22c55e">+${R$(s.bonus)}</b>${s.multasSla || s.terceiros ? '<span style="color:#ef4444">−' + R$(s.multasSla + s.terceiros) + ' (SLA/terceiros)</span>' : ''}</div><div>Saldo<b style="color:${s.saldo < 0 ? '#ef4444' : '#22c55e'}">${R$(s.saldo)}</b></div></div>
        <div class="infra-lin">${[['bom', '📋 Materiais'], ['energia', '⚡ Energia'], ['grafico', '📈 Custo acumulado']].map(([k, r]) => `<button type="button" class="btn sm${this.aba === k ? '' : ' secondary'}" data-aba="${k}">${r}</button>`).join('')}<span style="flex:1"></span><button type="button" class="btn sm" id="orc-csv">⬇ Exportar CSV</button></div>`;
      if (this.aba === 'bom') {
        const l = B.bom(map); let g0 = '';
        h += `<table><tr><th>Item</th><th>Qtd</th><th>Preço unit.</th><th>Total</th></tr>${l.map((x) => { const cab = x.grupo !== g0 ? `<tr><td colspan="4" style="font-weight:600;padding-top:6px">${esc(x.grupo)}</td></tr>` : ''; g0 = x.grupo; return cab + `<tr><td>${esc(x.item)}</td><td>${InfraUI.num(x.qtd, x.un === 'un' ? 0 : 1)} ${esc(x.un)}</td><td>R$ <input type="number" min="0" step="0.01" style="width:84px" data-preco="${esc(x.chave)}" value="${x.unit}"></td><td>${R$(x.total)}</td></tr>`; }).join('') || '<tr><td>Mapa vazio.</td></tr>'}</table>
          <div class="infra-lin"><span>Verba da obra R$</span><input type="number" min="0" step="1000" id="orc-verba" value="${d.verba}" style="width:110px"><span style="font-size:11px;color:var(--text-dim)">Preços de referência (SP, 2026, sem frete/instalação) — edite à vontade, ficam salvos no mapa.</span></div>`;
      } else if (this.aba === 'energia') {
        const c = B.conta(map), tm = TM(), fp = window.PowerContinuity ? PowerContinuity.fatorPotencia(map) : null;
        h += `<table><tr><td>Fora de ponta</td><td>${InfraUI.num(c.kWhFora, 1)} kWh × ${R$(tm.tarifa.foraPonta)}</td></tr><tr><td>Ponta (18–21 h, dias úteis)</td><td>${InfraUI.num(c.kWhPonta, 1)} kWh × ${R$(tm.tarifa.ponta)}</td></tr><tr><td><b>Conta de energia</b></td><td><b>${R$(c.energia)}</b></td></tr>
          <tr><td>Excedente de reativo ${fp ? '(FP agora ' + InfraUI.num(fp.FP, 3) + ')' : ''}</td><td style="color:${c.reativo ? '#ef4444' : 'inherit'}">${R$(c.reativo)}</td></tr><tr><td>Climatização fora do expediente (${d.expediente[0]}–${d.expediente[1]} h, seg–sex)</td><td style="color:${c.desperdicio ? '#ef4444' : 'inherit'}">${R$(c.desperdicio)} · ${InfraUI.num(d.desperdicio.kWh, 1)} kWh</td></tr><tr><td><b>Total da operação</b></td><td><b>${R$(c.total)}</b></td></tr></table>
          <div class="pcb-msg" style="color:var(--text-dim)">Agora: ${InfraUI.num((tm.estado.potenciaW || 0) / 1000, 2)} kW · posto ${tm.estado.ponta ? '<b style="color:#f59e0b">PONTA</b>' : 'fora de ponta'}. Use o relógio "cenário" acelerado (☀️ Ambiente) para ver a conta crescer.</div>
          <canvas id="orc-hora" width="560" height="120" style="width:100%"></canvas>`;
      } else {
        h += `<canvas id="orc-graf" width="580" height="220" style="width:100%"></canvas><div class="pcb-msg" style="color:var(--text-dim)">1 ponto por hora simulada (últimos 30 dias). Linha = custo de operação acumulado; materiais (CAPEX) na legenda.</div>`;
        if (d.lancamentos && d.lancamentos.length) h += '<div class="pcb-sec">Lançamentos (chamados)</div><table>' + d.lancamentos.slice().reverse().slice(0, 12).map((x) => `<tr><td style="font-size:11px">${esc(x.t)}</td><td>${esc(x.motivo)}</td><td style="color:${x.valor >= 0 ? '#22c55e' : '#ef4444'}">${R$(x.valor)}</td></tr>`).join('') + '</table>';
      }
      p.corpo.innerHTML = h;
      const q = (sel) => p.corpo.querySelector(sel);
      p.corpo.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { this.aba = b.dataset.aba; this.render(); }; });
      q('#orc-csv').onclick = () => { B.exportToCSV(true); InfraUI.toast('⬇ Orçamento exportado em CSV (abre no Excel/LibreOffice).'); };
      p.corpo.querySelectorAll('[data-preco]').forEach((i) => { i.onchange = () => { B.setPreco(map, i.dataset.preco, i.value); i.blur(); this.render(); }; });
      q('#orc-verba') && (q('#orc-verba').onchange = (e) => { d.verba = Math.max(0, +e.target.value || 0); IT().salvar(map); e.target.blur(); this.render(); });
      if (q('#orc-hora')) InfraUI.barras(q('#orc-hora'), TM().kWh.porHora.map((v) => Math.round(v * 100) / 100), { rotulos: TM().kWh.porHora.map((_, i) => (i % 3 ? '' : i + 'h')), cor: (i) => (i >= 18 && i < 21 ? '#ef4444' : '#3b82f6'), titulo: 'kWh por hora do dia (vermelho = ponta)' });
      if (q('#orc-graf')) { const sr = d.serie; InfraUI.linha(q('#orc-graf'), sr.map((x, i) => ({ x: i, y: x.opex })), { titulo: 'Custo de operação acumulado — ' + (sr.length ? sr[0].r + ' a ' + sr[sr.length - 1].r : '') + ' · CAPEX ' + R$(s.capex), fmt: (m) => R$(m) }); }
    },
  };
  window.BudgetUI = BudgetUI;
})();
