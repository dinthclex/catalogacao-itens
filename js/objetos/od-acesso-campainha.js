/* js/objetos/od-acesso-campainha.js — [335ª] TECLADO DE CONTROLE DE ACESSO (fechadura digital) e CAMPAINHA (window.AcessoCampainha335).
 *
 * Pedido (verbatim, 334ª): "Sobre o objeto Porta, [...] Além da porta funcionar com a tranca, deve ser possível colocar nela um dispositivo que
 * deve ser digitado uma senha para destravar a porta. Este dispositivo deve ficar ligado a energia elétrica, o teclado com tampa fica do lado
 * de fora e o restante fica do lado de dentro da sala para poder ligar à energia elétrica. Há uma foto ('tranca por código.jpg' [...]), à
 * direita do marco da porta tem o teclado com tampa. À direita da porta antes do marco tem uma campainha. Pesquise sobre, busque por
 * referências medidas, tipos, modelos, documentação. Depois, implemente como dois novos objetos: 'teclado de controle de acesso' (fechadura
 * digital) e 'campainha' (também deve ser ligada na energia elétrica)."
 *
 * TECLADO DE CONTROLE DE ACESSO (tipo 'teclado-acesso'), 3 modelos (medidas típicas de mercado, ver a pesquisa 149):
 *   • teclado — teclado numérico de sobrepor com TAMPA basculante (lado de fora): 8,4 × 13 × 3,2 cm, 12 teclas, LED; E abre a tampa e, aberta,
 *     pede a senha (padrão 1234, campo Senha). Senha certa → a porta ligada a ele destrava por N s (padrão 5 s).
 *   • controladora — central com fonte 12 V (lado de dentro): 20 × 15 × 6 cm, cabo até a tomada/rede.
 *   • eletroima — fechadura eletromagnética de sobrepor (no alto da porta, por dentro): 25 × 4,2 × 6,6 cm, 270 kgf (600 lbf).
 *   Porta ligada: a do campo "Porta" (ou, vazio, a porta mais perto, até 2,5 m). Com energia, a porta fica TRANCADA (não abre por E, duplo
 *   clique, script ou caixa Aberta) até a senha certa. Sem energia, o eletroímã solta (segurança contra incêndio): a porta fica livre.
 * CAMPAINHA (tipo 'campainha'), 2 modelos: botão de campainha (lado de fora, 7 × 7 × 2,5 cm, LED) e campainha "dim-dom" (dentro, 14 × 9 × 5
 *   cm). E no botão toca o "dim-dom" (som sintetizado), se houver energia.
 * ENERGIA (campo Alimentação, os dois objetos): "rede" (ligado na rede elétrica do prédio — padrão), "tomada" (precisa de uma tomada com
 *   energia a até 3 m — pelo simulador de energia, se houver) ou "desligado".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !OD) return;
  function teclado(P, c, s) {
    const { K } = c, o = c.obj || {}, met = K.metal ? K.metal(0x9aa0a6, 0.35) : K.plastico(0x9aa0a6, 0.3), preto = K.plastico(0x161718, 0.5), branco = K.plastico(0xf2f2f0, 0.4);
    if (s.peca === 'teclado') {
      P.caixa(0.084, 0.13, 0.022, 0, 0.065, 0, met, { r: 0.006 });                                            /* corpo de metal */
      P.caixa(0.06, 0.08, 0.002, 0, 0.06, 0.012, preto);                                                         /* placa das teclas */
      for (let i = 0; i < 12; i++) P.caixa(0.014, 0.011, 0.004, -0.019 + (i % 3) * 0.019, 0.088 - Math.floor(i / 3) * 0.018, 0.014, K.plastico(0xd7dadd, 0.4));
      P.caixa(0.006, 0.006, 0.003, 0, 0.118, 0.012, ativo(o) ? K.led(0x22c55e) : K.plastico(0x3a1010, 0.5));     /* LED */
      /* tampa basculante (gira no eixo de cima, para cima) */
      P.sub(0, 0.128, 0.013, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -100 * Math.PI / 180, rotulos: ['abrir a tampa do teclado', 'fechar a tampa do teclado'], dur: 0.35 }, parte: 'acesso-tampa' }, (Q) => {
        const tp = K.plastico(0x2b2d30, 0.5); Q.caixa(0.08, 0.11, 0.002, 0, -0.055, 0.0085, tp); [-1, 1].forEach((k) => { Q.caixa(0.002, 0.11, 0.009, k * 0.039, -0.055, 0.003, tp); Q.caixa(0.076, 0.002, 0.009, 0, k < 0 ? -0.109 : -0.001, 0.003, tp); });   /* [378ª] tampa oca (as teclas atravessavam a tampa maciça) */
      });
      return;
    }
    if (s.peca === 'controladora') {
      P.caixa(0.2, 0.15, 0.06, 0, 0.075, 0, branco, { r: 0.006 }); P.caixa(0.008, 0.008, 0.003, -0.07, 0.13, 0.031, ativo(o) ? K.led(0x22c55e) : K.plastico(0x3a1010, 0.5));
      P.cil(0.004, 0.004, 0.3, 0.08, -0.15, 0, preto);   /* cabo de alimentação descendo */
      return;
    }
    /* eletroímã: corpo + contra-placa */
    P.caixa(0.25, 0.042, 0.066, 0, 0.021, 0, met); P.caixa(0.18, 0.038, 0.012, 0, 0.021, 0.04, K.plastico(0x2b2d30, 0.4));
  }
  function campainha(P, c, s) {
    const { K } = c, o = c.obj || {}, branco = K.plastico(0xf4f4f2, 0.35);
    if (s.peca === 'botao') { P.caixa(0.07, 0.07, 0.025, 0, 0.035, 0, branco, { r: 0.006 }); P.cil(0.014, 0.014, 0.008, 0, 0.035, 0.016, ativo(o) ? K.led(0xfff3c4) : K.plastico(0xdadada, 0.4), { rx: Math.PI / 2, seg: 18 }); return; }
    P.caixa(0.14, 0.09, 0.05, 0, 0.045, 0, branco, { r: 0.01 }); P.cil(0.025, 0.025, 0.004, -0.035, 0.045, 0.027, K.textura ? K.textura('grelha-camp', (g, w, h) => { g.fillStyle = '#bbb'; g.fillRect(0, 0, w, h); g.fillStyle = '#666'; for (let y = 2; y < h; y += 5) g.fillRect(2, y, w - 4, 2); }) : branco, { rx: Math.PI / 2, seg: 18 });
  }
  CC.reg('teclado-acesso', { rotulo: 'Teclado de controle de acesso (fechadura digital)', icone: '🔢', cat: 'casa', modelos: {
    teclado: { rotulo: 'Teclado numérico com tampa (lado de fora) — 8,4 × 13 × 3,2 cm', info: 'E abre a tampa e pede a senha (padrão 1234); a porta ligada destrava por alguns segundos', w: 0.084, d: 0.032, h: 0.13, y0: 1.25, build: (P, c) => teclado(P, c, { peca: 'teclado' }) },
    controladora: { rotulo: 'Controladora com fonte 12 V (lado de dentro) — 20 × 15 × 6 cm', info: 'Liga o teclado e o eletroímã à energia', w: 0.2, d: 0.06, h: 0.15, y0: 1.6, build: (P, c) => teclado(P, c, { peca: 'controladora' }) },
    eletroima: { rotulo: 'Fechadura eletromagnética de sobrepor 270 kgf — 25 × 4,2 × 6,6 cm', info: 'No alto da porta, por dentro; sem energia, solta', w: 0.25, d: 0.066, h: 0.042, y0: 2.05, build: (P, c) => teclado(P, c, { peca: 'eletroima' }) },
  } });
  CC.reg('campainha', { rotulo: 'Campainha (botão e dim-dom)', icone: '🔔', cat: 'casa', modelos: {
    botao: { rotulo: 'Botão de campainha (lado de fora) — 7 × 7 × 2,5 cm', info: 'E toca a campainha (com energia)', w: 0.07, d: 0.025, h: 0.07, y0: 1.3, build: (P, c) => campainha(P, c, { peca: 'botao' }) },
    dimdom: { rotulo: 'Campainha dim-dom (lado de dentro) — 14 × 9 × 5 cm', w: 0.14, d: 0.05, h: 0.09, y0: 2.0, build: (P, c) => campainha(P, c, { peca: 'dimdom' }) },
  } });

  /* ─────────── energia ─────────── */
  const mapaAtual = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  function ativo(o) {
    const modo = o.energia335 || 'rede'; if (modo === 'desligado') return false; if (modo === 'rede') return true;
    const m = mapaAtual(); if (!m) return true;
    const tom = (m.objects || []).filter((t) => t && /tomada/i.test(t.tipo || '') && Math.hypot(t.x - o.x, t.y - o.y) <= 3);
    if (!tom.length) return false;
    try { const S = window.PCSim; if (S && S.tomadaEnergizada) return tom.some((t) => S.tomadaEnergizada(m, t.id)); } catch (e) { /* ignora */ }
    return true;
  }
  /* ─────────── porta trancada até a senha ─────────── */
  const liberadaAte = new Map();   /* id da porta → instante até quando está destravada */
  function portaDe(m, o) {
    if (!m) return null; const ps = m.portas || [];
    if (o.portaId335) return ps.find((d) => d.id === o.portaId335) || null;
    let melhor = null, dm = 2.5; ps.forEach((d) => { let p = d; try { p = Mapping.resolveDoorWindowPos(m, d); } catch (e) { /* ignora */ } const dd = Math.hypot(p.x - o.x, p.y - o.y); if (dd < dm) { dm = dd; melhor = d; } });
    return melhor;
  }
  function tecladosDaPorta(m, d) { return (m.objects || []).filter((o) => o && o.tipo === 'teclado-acesso' && (o.modelo || 'teclado') === 'teclado' && portaDe(m, o) === d); }
  function trancada(m, d) {
    const ts = tecladosDaPorta(m, d); if (!ts.length) return false;
    if (!ts.some(ativo)) return false;   /* sem energia o eletroímã solta */
    return !(liberadaAte.get(d.id) > performance.now());
  }
  const ant = new Map(); let tAviso = 0;
  function vigiar(engine) {
    const m = engine && engine.mapData; if (!m || !(window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'teclado-acesso') : (m.objects || []).filter((o) => o && o.tipo === 'teclado-acesso')).length) return;   /* [379ª] do índice por tipo (era o mapa inteiro, a cada quadro) */
    (m.portas || []).forEach((d) => {
      const a = (d.anguloAbertura != null && d.anguloAbertura !== '') ? +d.anguloAbertura : (d.aberta ? 90 : 0), p0 = ant.has(d.id) ? ant.get(d.id) : a;
      if (a > 0.5 && p0 <= 0.5 && trancada(m, d)) { d.anguloAbertura = 0; d.aberta = false; if (performance.now() - tAviso > 1500) { tAviso = performance.now(); toast('🔒 Porta trancada — digite a senha no teclado de acesso.'); } }
      ant.set(d.id, (d.anguloAbertura != null && d.anguloAbertura !== '') ? +d.anguloAbertura : (d.aberta ? 90 : 0));
    });
  }
  const toast = (t, ms) => { try { Utils.toast(t, { duration: ms || 2400 }); } catch (e) { /* ignora */ } };
  /* ─────────── senha (caixinha própria, sem o prompt do navegador) ─────────── */
  function pedirSenha(o, aoOk) {
    const ja = document.getElementById('acesso335'); if (ja) ja.remove();
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const box = document.createElement('div'); box.id = 'acesso335';
    box.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:100005;background:#1b2230;color:#e2e8f0;border:1px solid #3a4250;border-radius:12px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.6);font:14px system-ui;text-align:center;width:220px';
    box.innerHTML = '<div style="font-weight:700;margin-bottom:8px">🔢 Digite a senha</div><input type="password" inputmode="numeric" maxlength="8" style="width:100%;font-size:20px;text-align:center;letter-spacing:6px;padding:6px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px">'
      + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '✕', '0', '✔'].map((k) => '<button type="button" data-k="' + k + '" style="padding:8px;border-radius:8px;border:1px solid #475569;background:#273244;color:#fff;font-size:16px">' + k + '</button>').join('') + '</div>';
    document.body.appendChild(box); const inp = box.querySelector('input'); inp.focus();
    const fechar = () => box.remove(), conferir = () => { const ok = String(inp.value) === String(o.senha335 || '1234'); fechar(); aoOk(ok); };
    box.addEventListener('click', (e) => { const k = e.target.dataset && e.target.dataset.k; if (!k) return; if (k === '✕') fechar(); else if (k === '✔') conferir(); else { inp.value += k; inp.focus(); } });
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') conferir(); if (e.key === 'Escape') fechar(); });
  }
  /* ─────────── som da campainha ─────────── */
  function dimdom() {
    try { const A = new (window.AudioContext || window.webkitAudioContext)(), t = A.currentTime;
      [[659.3, 0], [523.3, 0.42]].forEach(([f, d]) => { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.35, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.1); o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + 1.2); });
      setTimeout(() => A.close(), 2000); } catch (e) { /* ignora */ }
  }
  function instalar() {
    const I = window.Interacao, E = window.Engine3D; if (!I || !E || !E.prototype._updateDoorAnimations) return false; if (I._ac335) return true; I._ac335 = true;
    const u0 = E.prototype._updateDoorAnimations; E.prototype._updateDoorAnimations = function (dt) { try { vigiar(this); } catch (e) { /* ignora */ } return u0.apply(this, arguments); };
    I.registrar({ id: 'teclado-acesso-335', prioridade: 33, alvo(mi, view) {
      const o = mi.obj; if (!o || o.tipo !== 'teclado-acesso') return null; const md = o.modelo || 'teclado', m = (view && view._map) || mapaAtual();
      if (md !== 'teclado') return { rotulo: (md === 'eletroima' ? 'fechadura eletromagnética' : 'controladora') + (ativo(o) ? ' — com energia' : ' — SEM energia (a porta fica livre)'), executar: () => toast(ativo(o) ? '⚡ Com energia.' : '⚠️ Sem energia: o eletroímã solta e a porta fica livre.') };
      const aberta = !!(o.abertos && o.abertos.tampa);
      if (!aberta || mi.movel) return null;   /* tampa fechada (ou mirando a tampa): quem trata é a parte móvel (abre/fecha a tampa) */   /* tampa fechada: quem trata é a parte móvel (abre a tampa) */
      return { rotulo: 'digitar a senha', executar: () => {
        if (!ativo(o)) { toast('⚠️ Teclado sem energia.'); return; }
        const d = portaDe(m, o); if (!d) { toast('Nenhuma porta ligada a este teclado (campo Porta ou uma porta a até 2,5 m).'); return; }
        pedirSenha(o, (ok) => { if (!ok) { toast('❌ Senha errada.'); return; } const s = Math.max(1, +o.tempo335 || 5); liberadaAte.set(d.id, performance.now() + s * 1000); toast('🔓 Porta destravada por ' + s + ' s.'); });
      } };
    } });
    I.registrar({ id: 'campainha-335', prioridade: 33, alvo(mi) {
      const o = mi.obj; if (!o || o.tipo !== 'campainha' || (o.modelo || 'botao') !== 'botao') return null;
      return { rotulo: 'tocar a campainha', executar: () => { if (!ativo(o)) { toast('🔕 A campainha está sem energia.'); return; } dimdom(); toast('🔔 Dim-dom!', 1200); } };
    } });
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  /* campos na janela do objeto: senha, tempo, porta, alimentação */
  function rodarPainel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      const M = (pn.closest('[class*="v3d"]') && window.View3D && View3D._map) ? View3D : window.MapView; if (!M || !M._map) return;
      const o = (M._map.objects || []).find((x) => x && String(x.id) === pn.dataset.entityId); const atual = pn.querySelector('.ac335');
      if (!o || (o.tipo !== 'teclado-acesso' && o.tipo !== 'campainha')) { if (atual) atual.remove(); return; } if (atual) return;
      const box = document.createElement('div'); box.className = 'map-panel-section ac335'; const en = o.energia335 || 'rede';
      const portas = (M._map.portas || []).map((d) => '<option value="' + d.id + '"' + (o.portaId335 === d.id ? ' selected' : '') + '>' + ((d.nome || d.id) + '').replace(/</g, '&lt;') + '</option>').join('');
      box.innerHTML = '<div class="map-panel-section-title">' + (o.tipo === 'campainha' ? '🔔 Campainha' : '🔢 Controle de acesso') + '</div>'
        + '<label class="map-panel-field"><span>Alimentação</span><select class="ac-en"><option value="rede"' + (en === 'rede' ? ' selected' : '') + '>Ligado na rede elétrica</option><option value="tomada"' + (en === 'tomada' ? ' selected' : '') + '>Numa tomada (até 3 m, com energia)</option><option value="desligado"' + (en === 'desligado' ? ' selected' : '') + '>Desligado</option></select></label>'
        + (o.tipo === 'teclado-acesso' ? '<label class="map-panel-field"><span>Senha</span><input type="text" class="ac-senha" maxlength="8" value="' + (o.senha335 || '1234') + '"></label>'
          + '<label class="map-panel-field"><span>Destrava por (s)</span><input type="number" class="ac-tempo" min="1" max="60" value="' + (+o.tempo335 || 5) + '"></label>'
          + '<label class="map-panel-field"><span>Porta</span><select class="ac-porta"><option value="">A mais perto (até 2,5 m)</option>' + portas + '</select></label>' : '');
      const ref = pn.querySelector('#obj-od-modelo'), lab = ref && ref.closest('.od-sec, .map-panel-section, label'); if (lab && lab.parentNode) lab.parentNode.insertBefore(box, lab.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch) => { Object.assign(o, patch); [window.MapView && MapView._map, window.View3D && View3D._map].forEach((mm) => { const x = mm && (mm.objects || []).find((q) => q.id === o.id); if (x && x !== o) Object.assign(x, patch); }); try { M._saveMap && M._saveMap('Controle de acesso'); } catch (e) { /* ignora */ } };
      box.querySelector('.ac-en').addEventListener('change', (e) => salvar({ energia335: e.target.value }));
      const q = (s) => box.querySelector(s);
      if (q('.ac-senha')) q('.ac-senha').addEventListener('change', (e) => salvar({ senha335: String(e.target.value).replace(/\D/g, '').slice(0, 8) || '1234' }));
      if (q('.ac-tempo')) q('.ac-tempo').addEventListener('change', (e) => salvar({ tempo335: Math.max(1, Math.min(60, Math.round(+e.target.value || 5))) }));
      if (q('.ac-porta')) q('.ac-porta').addEventListener('change', (e) => salvar({ portaId335: e.target.value || null }));
    });
  }
  setInterval(() => { try { rodarPainel(); } catch (e) { /* ignora */ } }, 600);
  window.AcessoCampainha335 = { ativo, trancada, portaDe, dimdom };
})();
