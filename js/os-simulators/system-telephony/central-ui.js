/* =====================================================================================================================
 * js/os-simulators/system-telephony/central-ui.js — [233ª rodada, 12/10/2026] PAINEL DE CONTROLE DA CENTRAL TELEFÔNICA
 * (window.CentralTelefonicaUI).
 *
 * Aberto pela tecla E na central (ou pelo botão do painel do objeto). Mostra, como o painel de supervisão de uma central a relé:
 *   • estado da central (energia, ligada/desligada, prefixo, tecnologia do modelo, capacidade de linhas);
 *   • quadro de linhas (assinantes): número, aparelho, situação (livre / chamando / em conversa / secretária / MUDA e o motivo — p.ex.
 *     "a parede por onde o fio passava foi apagada"), paredes atravessadas pelo par trançado; botão para testar cada linha;
 *   • aparelhos SEM linha no mapa, com "🔌 Ligar" (tomada na parede + par até a central);
 *   • chamadas em andamento (com os relés comutando: o contador pisca) e o registro (log) das últimas chamadas;
 *   • ligar/desligar a central e mudar o prefixo.
 * Atualiza a cada 0,5 s enquanto aberto; fecha com ✕ ou Esc. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const GT = () => window.GlobalTelecomAndRFGridEngine;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAP = { passo_a_passo: { tec: 'Eletromecânica passo a passo (Strowger) — seletores de 10 passos, pulsos decádicos', cap: 1000 }, crossbar: { tec: 'Eletromecânica crossbar (barras cruzadas) — marcador comum, registradores', cap: 10000 }, digital: { tec: 'Digital CPA-T (comutação temporal, TDM 64 kb/s) — aceita tom (DTMF)', cap: 30000 }, estacao_predio: { tec: 'Estação telefônica (prédio da operadora) — distribuidor geral (DG) + comutação digital', cap: 100000 } };
  const FASE = { discando: 'discando', chamando: 'chamando', conversando: 'em conversa', ocupado: 'ocupado', secretaria: 'secretária', robo: 'robô secretária' };

  const UI = {
    el: null, id: null, _t: null,
    abrir(id) {
      const m = mapa(), c = m && (m.objects || []).find((o) => o.id === id); if (!c || !GT()) return null; UI.fechar(); UI.id = id;
      const d = UI.el = document.createElement('div'); d.id = 'centralTel';
      d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;width:min(760px,94vw);max-height:86vh;overflow:auto;background:#1c1917;color:#f5f5f4;border:3px solid #57534e;border-radius:12px;font:13px system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6)';
      document.body.appendChild(d); d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') UI.fechar(); });
      d.addEventListener('click', UI._clique); d.addEventListener('change', UI._muda);
      UI._esc = (e) => { if (e.key === 'Escape' && UI.el) UI.fechar(); }; window.addEventListener('keydown', UI._esc);
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
      UI.pintar(); UI._t = setInterval(UI.pintar, 500); return d;
    },
    fechar() { clearInterval(UI._t); UI._t = null; if (UI.el) UI.el.remove(); UI.el = null; if (UI._esc) window.removeEventListener('keydown', UI._esc); UI._esc = null; },
    /** Linhas (assinantes) ligadas a esta central: { o, numero, r (linhaOk), estado, paredes } */
    linhas(m, id) {
      const G = GT(), T = m.telefonia || { fios: [] }, out = [];
      (m.objects || []).filter((o) => G.ehAparelhoFixo(o)).forEach((o) => {
        const temFio = (T.fios || []).some((f) => f.a === o.id || f.b === o.id); if (!temFio) return;
        const r = G.linhaOk(m, o.id); let minha = r.centralObj ? r.centralObj.id === id : false;
        if (!minha && !r.ok) { /* linha muda: descobre se o par desta tomada ia para esta central */ const jk = (T.fios || []).filter((f) => f.a === o.id || f.b === o.id).map((f) => (f.a === o.id ? f.b : f.a)); minha = (T.fios || []).some((f) => jk.some((j) => (f.a === j && f.b === id) || (f.b === j && f.a === id))); }
        if (!minha) return;
        const ch = [...G.chamadas.values()].find((x) => (x.de === o.id || x.para === o.id) && x.fase !== 'encerrada');
        const paredes = new Set(); (T.fios || []).forEach((f) => { if ((r.caminho || [o.id]).some((n) => f.a === n || f.b === n)) (f.paredes || []).forEach((w) => paredes.add(w)); });
        out.push({ o, numero: (T.numeros || {})[o.id] || (r.ok ? G.numeroDe(m, o.id) : '—'), r, estado: !r.ok ? 'muda' : ch ? (FASE[ch.fase] || ch.fase) : 'livre', ch, paredes: paredes.size });
      });
      return out.sort((a, b) => String(a.numero).localeCompare(String(b.numero)));
    },
    pintar() {
      const d = UI.el, m = mapa(), G = GT(); if (!d || !m || !G) return; const c = (m.objects || []).find((o) => o.id === UI.id); if (!c) { UI.fechar(); return; }
      const mod = window.ObjDet && ObjDet.modeloDe ? ObjDet.modeloDe(c) : 'passo_a_passo', inf = CAP[mod] || CAP.passo_a_passo, cfg = c.central || {}, semE = window.GlobalPowerGridEngine && GlobalPowerGridEngine.semEnergia && GlobalPowerGridEngine.semEnergia(c);
      const L = UI.linhas(m, c.id), ativas = G.ativasNaCentral(m, c.id), rel = (G._reles && G._reles.get(c.id)) || 0, T = m.telefonia || {};
      const sem = (m.objects || []).filter((o) => G.ehAparelhoFixo(o) && !(T.fios || []).some((f) => f.a === o.id || f.b === o.id));
      const nome = (id) => { const o = (m.objects || []).find((q) => q.id === id); return o ? (o.nome || o.tipo) : '?'; };
      const foco = document.activeElement && d.contains(document.activeElement) ? document.activeElement.getAttribute('data-campo') : null; if (foco) return;   /* não repinta enquanto o prefixo é editado */
      d.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#292524;border-bottom:2px solid #57534e;position:sticky;top:0"><b style="font-size:15px">☎️ ' + esc(c.nome || 'Central telefônica') + '</b><button data-x style="background:none;border:0;color:#fff;font-size:18px;cursor:pointer">✕</button></div>'
        + '<div style="padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:8px">'
        + '<div>' + esc(inf.tec) + '<br><span style="opacity:.7">Capacidade: ' + inf.cap.toLocaleString('pt-BR') + ' linhas · ' + L.length + ' em uso</span></div>'
        + '<div>Estado: <b style="color:' + (semE ? '#f87171' : cfg.ligada === false ? '#fbbf24' : '#4ade80') + '">' + (semE ? 'SEM ENERGIA (apagão)' : cfg.ligada === false ? 'DESLIGADA' : 'EM OPERAÇÃO') + '</b><br>Prefixo: <input data-campo="prefixo" value="' + esc(cfg.prefixo || '') + '" placeholder="automático" style="width:70px;background:#0c0a09;color:#fff;border:1px solid #57534e;border-radius:4px;padding:2px 4px"> <button data-lig class="b">' + (cfg.ligada === false ? 'Ligar central' : 'Desligar central') + '</button></div>'
        + '<div style="grid-column:1/3">Relés comutando: <b data-reles style="font-family:monospace;color:' + (rel || ativas ? '#fde047' : '#a8a29e') + '">' + '▮'.repeat(Math.min(20, ativas * 2 + rel)) + '▯'.repeat(Math.max(0, 20 - Math.min(20, ativas * 2 + rel))) + '</b> · chamadas ativas: <b data-ativas>' + ativas + '</b></div></div>'
        + '<div style="padding:0 14px"><b>Quadro de linhas</b><table style="width:100%;border-collapse:collapse;margin-top:4px">' + '<tr style="opacity:.7;text-align:left"><th>Número</th><th>Aparelho</th><th>Situação</th><th>Paredes</th><th></th></tr>'
        + (L.length ? L.map((l) => '<tr data-linha="' + esc(l.o.id) + '" style="border-top:1px solid #44403c"><td style="font-family:monospace">' + esc(l.numero) + '</td><td>' + esc(l.o.nome || l.o.tipo) + '</td><td style="color:' + (l.estado === 'muda' ? '#f87171' : l.estado === 'livre' ? '#a3e635' : '#fde047') + '">' + esc(l.estado) + (l.estado === 'muda' ? ' — ' + esc(l.r.motivo) : '') + '</td><td>' + l.paredes + '</td><td><button class="b" data-testar="' + esc(l.o.id) + '">Testar</button>' + (l.estado === 'muda' ? ' <button class="b" data-religar="' + esc(l.o.id) + '">Refazer fiação</button>' : '') + '</td></tr>').join('') : '<tr><td colspan="5" style="opacity:.7;padding:6px 0">Nenhum assinante ligado a esta central.</td></tr>') + '</table>'
        + (sem.length ? '<div style="margin-top:10px"><b>Aparelhos sem linha</b>' + sem.slice(0, 20).map((o) => '<div style="padding:3px 0">' + esc(o.nome || o.tipo) + ' <button class="b" data-ligar="' + esc(o.id) + '">🔌 Ligar à central</button></div>').join('') + '</div>' : '')
        + '<div style="margin-top:10px"><b>Chamadas em andamento</b>' + ([...G.chamadas.values()].filter((ch) => ch.fase !== 'encerrada' && L.some((l) => l.o.id === ch.de || l.o.id === ch.para)).map((ch) => '<div style="padding:3px 0">' + esc(nome(ch.de)) + ' → ' + esc(ch.numero) + ' <i>(' + esc(FASE[ch.fase] || ch.fase) + ')</i></div>').join('') || '<div style="opacity:.7">nenhuma</div>') + '</div>'
        + '<div style="margin:10px 0 14px"><b>Registro de chamadas</b>' + ((T.log || []).filter((x) => L.some((l) => l.o.id === x.de || l.o.id === x.para)).slice(0, 12).map((x) => '<div style="padding:2px 0;opacity:.85">' + new Date(x.em).toLocaleTimeString('pt-BR') + ' — ' + esc(nome(x.de)) + ' → ' + esc(x.numero) + ': ' + esc(x.resultado) + (x.recado ? ' · recado: “' + esc(x.recado) + '”' : '') + '</div>').join('') || '<div style="opacity:.7">vazio</div>') + '</div><div data-msg style="color:#fde047;min-height:16px"></div></div>'
        + '<style>#centralTel .b{background:#44403c;color:#fff;border:1px solid #78716c;border-radius:5px;padding:2px 8px;cursor:pointer;font:12px system-ui}#centralTel td,#centralTel th{padding:4px 4px}</style>';
    },
    _clique(e) {
      const G = GT(), m = mapa(); if (!G || !m) return; const t = e.target, msg = (s) => { const x = UI.el && UI.el.querySelector('[data-msg]'); if (x) x.textContent = s; };
      if (t.closest('[data-x]')) return UI.fechar();
      const c = (m.objects || []).find((o) => o.id === UI.id);
      if (t.closest('[data-lig]') && c) { const cfg = Object.assign({}, c.central || {}); cfg.ligada = cfg.ligada === false; G._gravar(c.id, { central: cfg }); setTimeout(UI.pintar, 50); return; }
      const ts = t.closest('[data-testar]'); if (ts) { const r = G.linhaOk(m, ts.dataset.testar); if (r.ok) G.tocar && G.SOM && G.tocar(UI.id, (ctx, d) => G.SOM.bipe(ctx, d, 425, 0.5)); UI.pintar(); msg(r.ok ? '✅ Linha OK: tom de discar presente (' + (r.caminho || []).length + ' nós até a central).' : '🔇 Linha muda: ' + r.motivo); return; }
      const lg = t.closest('[data-ligar]') || t.closest('[data-religar]'); if (lg) { const r = G.ligarACentral(lg.dataset.ligar || lg.dataset.religar); UI.pintar(); msg(r.ok ? '🔌 Ligado — número ' + r.numero : '⚠️ ' + r.motivo); }
    },
    _muda(e) { const G = GT(), m = mapa(); const f = e.target.getAttribute('data-campo'); if (f !== 'prefixo' || !G || !m) return; const c = (m.objects || []).find((o) => o.id === UI.id); if (!c) return; const cfg = Object.assign({}, c.central || {}); cfg.prefixo = String(e.target.value || '').replace(/[^\d]/g, '').slice(0, 4); G._gravar(c.id, { central: cfg }); e.target.blur(); setTimeout(UI.pintar, 50); },
  };
  window.CentralTelefonicaUI = UI;
})();
