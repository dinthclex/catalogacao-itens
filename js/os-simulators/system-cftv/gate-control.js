/* js/os-simulators/system-cftv/gate-control.js — [162ª rodada, 05/10/2026] Aba "🚧 Controle de Acessos Periféricos" do software de CFTV
 * (window.GateControlUI).
 *
 * Pedido (prompt 10): "dentro do aplicativo de monitoramento (system-cftv), adicione a aba 'Controle de Acessos Periféricos' com os botões de
 * controle remoto para abrir/fechar a cancela por um clique na interface HTML do monitor virtual". O prompt sugeria um gate-control.html; como o app
 * roda aberto direto do arquivo (file:///) e lá o navegador bloqueia carregar outro HTML (fetch/iframe ficam isolados), a aba é montada por este
 * script na própria página (mesma solução da 156ª para o "Acessar o PC").
 *
 * Mostra cada cancela do mapa: estado (aberta/fechada/em movimento), energia (circuito da guarita) e rede, laços indutivos (presença e segurança),
 * últimas leituras LPR, placas autorizadas, botões Abrir/Fechar/Liberação manual e o aviso de obstrução (anti-esmagamento). O comando só chega à
 * cancela se o computador/NVR alcança a cancela pela rede (mesma BFS do ping) — senão, "sem rota".
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GateControlUI = {
    /** Desenha a aba em `c`. `origemId` = PC/NVR de onde sai o comando (precisa alcançar a cancela pela rede). */
    render(c, origemId) {
      const GM = window.GateManager, IT = window.InfraTipos, NM = window.NetworkManager; if (!GM || !IT) { c.innerHTML = '<p>Módulo de cancelas indisponível.</p>'; return; }
      const map = IT.mapaAtivo(), gates = GM.todas(map), origem = origemId && IT.obj(origemId, map);
      if (!gates.length) { c.innerHTML = '<div class="cf-card">Nenhuma cancela no mapa. Coloque uma "Cancela automática" (Objetos › 🛡️ Segurança Eletrônica).</div>'; return; }
      const alcanca = (g) => !origem || (NM && NM.alcanca(map, origem, g.obj));
      const sig = JSON.stringify(gates.map((g) => { const rt = g.rt, d = g.dados(); return [g.id, d.aberta, d.manual, rt && Math.round(rt.angulo), rt && rt.movendo, rt && rt.ocup, g.energia().ok, (g.leituras || []).length, d.placas, g._ultimoAviso && g._ultimoAviso.t, alcanca(g)]; }));
      if (c._sig === sig) return; c._sig = sig;
      c.innerHTML = gates.map((g) => {
        const o = g.obj, d = g.dados(), rt = g.rt, en = g.energia(), circ = g.circuito(), estado = rt && rt.movendo ? '🟡 em movimento' : (rt ? rt.angulo > 80 : d.aberta) ? '🟢 ABERTA' : '🔴 FECHADA';
        const rede = window.InfraRede ? InfraRede.status(map, o).rede : {}, rota = alcanca(g), aviso = g._ultimoAviso && Date.now() - g._ultimoAviso.t < 15000 ? g._ultimoAviso.texto : '';
        return `<div class="cf-card"><div class="cf-lin"><b>🚧 ${esc(o.nome || 'Cancela')}</b><span class="cf-chip">${estado}</span><span class="cf-chip">braço ${String(d.comprimento).replace('.', ',')} m</span><span class="cf-chip">integridade ${String(d.integridade).replace('.', ',')} %</span></div>
          <div class="cf-lin cf-mut">Energia: ${en.ok ? '🟢 ' + esc(circ ? circ.nome : en.fonte) : '🔴 ' + esc(en.motivo) + ' — <b>modo de liberação manual</b>'} · Rede: ${rede.link ? '🟢 ' + esc(rede.ip || '') : '🔴 ' + esc(rede.status || 'sem cabo')}${origem ? ' · Comando daqui: ' + (rota ? '🟢 com rota' : '🔴 sem rota') : ''}</div>
          <div class="cf-lin cf-mut">Laço de presença: ${rt && rt.ocup.presenca ? '🟥 VEÍCULO' : '⬜ livre'} · Laço de segurança (sob o braço): ${rt && rt.ocup.seguranca ? '🟥 VEÍCULO' : '⬜ livre'}</div>
          ${aviso ? `<div class="cf-alerta">${esc(aviso)}</div>` : ''}
          <div class="cf-lin"><button class="cf-bt cf-p" data-g-abrir="${g.id}" ${rota ? '' : 'disabled'}>⬆ Abrir</button><button class="cf-bt" data-g-fechar="${g.id}" ${rota ? '' : 'disabled'}>⬇ Fechar</button><button class="cf-bt" data-g-man="${g.id}">${d.manual ? '🔒 Encerrar liberação manual' : '🔓 Liberação manual'}</button></div>
          <div class="cf-lin"><span class="cf-mut">Placas autorizadas:</span><input class="cf-in" data-g-placas="${g.id}" value="${esc(d.placas.join(', '))}" style="flex:1"></div>
          <div class="cf-mut">Últimas leituras LPR: ${(g.leituras || []).slice(0, 5).map((l) => `<span class="cf-chip">${esc(l.hora)} ${esc(l.placa)} ${l.autorizada ? (l.falha ? '⚠ ' + esc(l.falha) : '✅') : '⛔'}</span>`).join(' ') || '—'}</div></div>`;
      }).join('');
      const g = (id) => GM.get(id), msg = (r) => { if (r && !r.ok && window.InfraUI) InfraUI.toast(r.motivo, 'error', 3000); c._sig = ''; };
      c.querySelectorAll('[data-g-abrir]').forEach((b) => { b.onclick = () => msg(g(b.getAttribute('data-g-abrir')).openGate('software de CFTV')); });
      c.querySelectorAll('[data-g-fechar]').forEach((b) => { b.onclick = () => msg(g(b.getAttribute('data-g-fechar')).closeGate('software de CFTV')); });
      c.querySelectorAll('[data-g-man]').forEach((b) => { b.onclick = () => { const x = g(b.getAttribute('data-g-man')); x.liberacaoManual(!x.dados().manual); c._sig = ''; }; });
      c.querySelectorAll('[data-g-placas]').forEach((i) => { i.onchange = () => { IT.gravar(i.getAttribute('data-g-placas'), 'cancela', { placas: i.value.split(/[,;\s]+/).map((p) => p.toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean) }, { refazer: false }); c._sig = ''; }; });
    },
  };
  window.GateControlUI = GateControlUI;
})();
