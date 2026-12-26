/* js/objetos/telefonia-360.js — [360ª, lote E] PABX (central de ramais) COM MAIS RAMAIS, TELEFONES IP E O PAINEL DE CADA TELEFONE
 * (window.Telefonia360).
 *
 * Pedidos (verbatim):
 *  • "Deve haver uma central telefônica (como as usadas no mercado, versões com alguns ramais até com muitos ramais), podendo-se ligar telefones e
 *    funcionar de verdade. Ter alguma opção para poder aceitar mais ramais."
 *  • "Sobre telefones ip, deve ter, também, no catálogo de objetos e funcionar de verdade. Ter painel e sistemática de configuração. Reverifique os
 *    modelos para que o fone tenha sulco de encaixe na base e as teclas tenham os símbolos (#, 0, 1, 2 etc). Os sons característicos devem ter
 *    para cada tecla pressionada. Deve ter como configurar qual ramal fica cada telefone nas centrais. Deve aparecer uma janela representando o
 *    painel do telefone para interagir (para todos os telefones, incluisve os digitais (de telefonia ip, voip))."
 *
 * COMO FUNCIONA (sobre o motor de telefonia que já existe — js/core/TelecomManager.js: fios, continuidade, números, chamadas, toque, secretária):
 *  • PABX = modelos novos da "Central telefônica": PABX 2 troncos × 8 ramais, 4 × 16, 8 × 32 (gabinete de parede) e IP-PBX 1U (até 100
 *    ramais SIP). Cada um tem CAPACIDADE de ramais (as placas instaladas); "➕ Placa de ramais" acrescenta 8 (até o máximo do modelo). Ligar um
 *    telefone além da capacidade é recusado ("sem ramal livre").
 *  • RAMAL: telefone ligado a um PABX recebe o 1º ramal livre (201, 202…) — editável no painel do telefone e na lista do PABX. Ramal disca
 *    ramal direto (3 dígitos); o número externo continua sendo o da linha.
 *  • TELEFONES IP: modelos novos do "Telefone": IP básico (visor monocromático), executivo (visor colorido, teclas de linha) e com vídeo. O fone
 *    encaixa num SULCO (berço) da base; as teclas são desenhadas com os símbolos 1–9, *, 0, #. Configuração: ramal, nome no visor, servidor SIP
 *    (o IP do IP-PBX), codec (G.711/G.722/Opus), volume da campainha, DHCP/IP fixo.
 *  • PAINEL DO TELEFONE (janela flutuante, para TODOS os telefones): visor, teclado 1–9 * 0 # com o tom DTMF de cada tecla (as duas
 *    frequências da norma: 697/770/852/941 Hz × 1209/1336/1477 Hz), ligar/desligar, rediscar, viva-voz, lista de ramais e contatos.
 *    Abre pelo E no telefone (atender, se estiver tocando) e pelo painel de propriedades.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, GT = () => window.GlobalTelecomAndRFGridEngine;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, k) => { try { Utils.toast(t, { type: k || 'info', duration: 2800 }); } catch (e) { /* ignora */ } };
  const mdl = (o) => (OD() && OD().modeloDe ? OD().modeloDe(o) : o.modelo);

  /* ═════ PABX ═════ */
  const PABX = {
    pabx8: { rot: 'PABX 2 troncos × 8 ramais (gabinete de parede)', cap: 8, max: 16, w: 0.36, d: 0.09, h: 0.28, y0: 1.4, ip: false },
    pabx16: { rot: 'PABX 4 troncos × 16 ramais (gabinete de parede)', cap: 16, max: 32, w: 0.44, d: 0.1, h: 0.34, y0: 1.4, ip: false },
    pabx32: { rot: 'PABX 8 troncos × 32 ramais (modular, placas)', cap: 32, max: 96, w: 0.48, d: 0.2, h: 0.5, y0: 1.2, ip: false },
    ippbx: { rot: 'IP-PBX 1U (servidor SIP, até 100 ramais IP)', cap: 50, max: 100, w: 0.44, d: 0.32, h: 0.044, y0: 1.0, ip: true },
  };
  const ehPABX = (o) => !!(o && o.tipo === 'central-telefonica' && PABX[mdl(o)]);
  const cfgC = (o) => Object.assign({ ramais: PABX[mdl(o)] ? PABX[mdl(o)].cap : 0, ramal0: 201, ip: '192.168.10.5' }, o.pabx360 || {});
  function buildPABX(P, c, k) {
    const { K, W, H, D } = c, d = PABX[k], cinza = K.pintado(0xdfe2e5), esc2 = K.plastico(0x1f2937, 0.5);
    if (d.ip) {   /* 1U de rack */
      P.caixa(W, H, D, 0, H / 2, 0, K.pintado(0x2b2e33), { r: 0.002 }); P.caixa(W + 0.04, H, 0.003, 0, H / 2, D / 2 + 0.0015, K.metal(0x9ca3af, 0.4));
      for (let i = 0; i < 4; i++) P.caixa(0.0159, 0.0135, 0.004, -0.12 + i * 0.02, H / 2, D / 2 + 0.003, K.plastico(0x0b0b0b));
      for (let i = 0; i < 3; i++) P.sub(0.12 + i * 0.015, H * 0.7, D / 2 + 0.004, { parte: 'led:' + i }, (Q) => Q.caixa(0.004, 0.003, 0.002, 0, 0, 0, K.emissor(i ? 0x22c55e : 0x3b82f6, 1.4)));
      P.add(new P.T.PlaneGeometry(0.1, 0.018), K.textura('ippbx_rot', (g, w, h) => { g.fillStyle = '#2b2e33'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.font = 'bold 20px system-ui'; g.textBaseline = 'middle'; g.fillText('LIGATEL  IP-PBX', 6, h / 2); }, 256, 46), 0.02, H / 2, D / 2 + 0.0035);
      return;
    }
    P.caixa(W, H, D, 0, H / 2, 0, cinza, { r: 0.01 }); P.caixa(W - 0.02, 0.05, 0.004, 0, H - 0.04, D / 2 + 0.002, esc2);
    const nR = d.cap, porLinha = 8, nL = Math.ceil(nR / porLinha); for (let l = 0; l < nL; l++) for (let i = 0; i < porLinha && l * porLinha + i < nR; i++) P.caixa(0.012, 0.009, 0.004, -W / 2 + 0.04 + i * (W - 0.08) / (porLinha - 1), 0.05 + l * 0.022, D / 2 + 0.002, K.plastico(0x111111));   /* RJ-11 dos ramais */
    for (let i = 0; i < 8; i++) P.sub(-W / 2 + 0.04 + i * 0.03, H - 0.04, D / 2 + 0.005, { parte: 'rele:' + i }, (Q) => Q.caixa(0.008, 0.005, 0.003, 0, 0, 0, K.emissor(0x22c55e, 1.2)));
    P.add(new P.T.PlaneGeometry(W * 0.6, 0.03), K.textura('pabx_rot_' + k, (g, w, h) => { g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.fillText('LIGATEL  ' + d.rot.split(' (')[0].replace('PABX ', 'PABX '), 8, h / 2); }, 320, 40), 0, H - 0.04, D / 2 + 0.0045);
  }
  /* ═════ telefones IP ═════ */
  const IPT = {
    ip_basico: { rot: 'Telefone IP básico (visor monocromático, 2 contas SIP, PoE)', w: 0.2, d: 0.2, h: 0.1, cor: 0x2a2d31, visor: 0xb9c7a8, linhas: 2 },
    ip_executivo: { rot: 'Telefone IP executivo (visor colorido 4,3", 6 teclas de linha, Gigabit)', w: 0.24, d: 0.22, h: 0.11, cor: 0x1c1f23, visor: 0x0b3d66, linhas: 6 },
    ip_video: { rot: 'Telefone IP com vídeo (tela de 7" e câmera)', w: 0.26, d: 0.22, h: 0.18, cor: 0x18191c, visor: 0x0b0f14, linhas: 4, video: true },
  };
  const ehIP = (o) => !!(o && o.tipo === 'telefone' && IPT[mdl(o)]);
  function texTeclado(K) {
    return K.textura('teclado_tel360', (g, w, h) => {
      g.fillStyle = '#2a2d31'; g.fillRect(0, 0, w, h); const L = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
      L.forEach(([n, l], i) => { const x = (i % 3) * w / 3, y = Math.floor(i / 3) * h / 4; g.fillStyle = '#e8eaed'; g.beginPath(); g.roundRect ? g.roundRect(x + 6, y + 6, w / 3 - 12, h / 4 - 12, 10) : g.rect(x + 6, y + 6, w / 3 - 12, h / 4 - 12); g.fill(); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(h / 4 * 0.42) + 'px system-ui'; g.fillText(n, x + w / 6, y + h / 8 + (l ? -2 : 6)); if (l) { g.font = Math.round(h / 4 * 0.18) + 'px system-ui'; g.fillText(l, x + w / 6, y + h / 8 + h / 4 * 0.28); } });
    }, 192, 256, { roughness: 0.5 });
  }
  function buildIP(P, c, k) {
    const { K, W, H, D } = c, d = IPT[k], corpo = K.plastico(d.cor, 0.45), inc = 0.42;
    P.caixa(W, 0.035, D, 0, 0.0175, 0, corpo, { r: 0.015 });                                           /* base */
    /* [367ª] "inclinação invertida e fone virado para cima": o tampo girava com a FRENTE para cima (rx negativo levanta o +Z) e as cápsulas
       do fone ficavam para cima. Agora o tampo gira pela borda da frente, subindo para trás (como nos aparelhos reais), um calço fecha o vão
       embaixo da parte de trás e as cápsulas do fone ficam para baixo, apoiadas no berço. */
    P.caixa(W * 0.98, 0.045, D * 0.46, 0, 0.035 + 0.0225, -D * 0.235, corpo, { r: 0.01 });                 /* calço de trás */
    P.sub(0, 0.035, D * 0.46, { rx: inc * 0.5 }, (Q0) => Q0.sub(0, 0, -D * 0.46, {}, (Q) => {
      Q.caixa(W, 0.03, D * 0.92, 0, 0.012, 0, corpo, { r: 0.012 });                                   /* tampo inclinado */
      /* berço do fone (sulco de encaixe): duas abas laterais e o fundo rebaixado, à esquerda */
      const xF = -W / 2 + 0.045; Q.caixa(0.07, 0.006, D * 0.86, xF, 0.026, 0, K.plastico(0x111316, 0.7)); [-1, 1].forEach((s) => Q.caixa(0.008, 0.018, D * 0.86, xF + s * 0.039, 0.033, 0, corpo, { r: 0.003 }));
      Q.caixa(0.03, 0.012, 0.03, xF, 0.033, -D * 0.33, corpo, { r: 0.004 }); Q.caixa(0.03, 0.012, 0.03, xF, 0.033, D * 0.33, corpo, { r: 0.004 });   /* batentes do gancho */
      Q.sub(xF, 0.0625, 0, { parte: 'fone' }, (R) => { R.caixa(0.055, 0.03, D * 0.84, 0, 0, 0, corpo, { r: 0.012 }); [-1, 1].forEach((s) => R.caixa(0.06, 0.035, 0.05, 0, -0.006, s * (D * 0.42 - 0.025), corpo, { r: 0.015 })); });   /* fone encaixado no sulco */
      const xT = W * 0.12; Q.add(new Q.T.PlaneGeometry(W * 0.34, D * 0.38).rotateX(-Math.PI / 2), texTeclado(K), xT, 0.0288, D * 0.2);   /* [367ª] 0,5 mm acima do tampo dava z-fighting */   /* teclado com os símbolos */
      Q.sub(xT, 0.0292, -D * 0.2, { parte: 'tela' }, (R) => R.add(new R.T.PlaneGeometry(W * (d.video ? 0.55 : 0.42), D * 0.24).rotateX(-Math.PI / 2), K.tela(d.visor), 0, 0, 0));
      for (let i = 0; i < d.linhas; i++) Q.caixa(0.012, 0.004, 0.008, W / 2 - 0.02, 0.029, -D * 0.32 + i * 0.016, K.plastico(0x9ca3af));   /* teclas de linha */
      [['viva', 0x1d4ed8], ['mudo', 0xb91c1c], ['transf', 0x374151]].forEach(([, cor], i) => Q.caixa(0.02, 0.005, 0.01, W / 2 - 0.035, 0.029, D * 0.1 + i * 0.022, K.plastico(cor)));
      Q.sub(W / 2 - 0.02, 0.03, -D * 0.42, { parte: 'led' }, (R) => R.caixa(0.008, 0.004, 0.006, 0, 0, 0, K.emissor(0xef4444, 1.2)));
    }));
    if (d.video) P.sub(W * 0.12, 0.14, -D / 2 + 0.03, { rx: -0.25 }, (Q) => { Q.caixa(W * 0.62, 0.14, 0.016, 0, 0, 0, corpo, { r: 0.008 }); Q.caixa(W * 0.56, 0.105, 0.002, 0, -0.006, 0.0085, K.tela(d.visor)); Q.cil(0.005, 0.005, 0.004, 0, 0.058, 0.0095, K.plastico(0x0b0b0b), { rx: Math.PI / 2, seg: 10 }); });   /* [367ª] tela de 7" com a câmera presa na moldura */
    P.tubo([[-W / 2 + 0.01, 0.03, D * 0.3], [-W / 2 - 0.02, 0.02, D * 0.32], [-W / 2 - 0.03, 0.03, D * 0.1], [-W / 2 + 0.01, 0.03, 0]], 0.003, K.plastico(0x111111), { cabo: 1, curvo: true });   /* cordão espiral (simplificado) */
  }

  /* ═════ ramais ═════ */
  function ramalDe(map, id) { const T = map && map.telefonia; return T && T.ramais360 && T.ramais360[id]; }
  function ramaisDoPABX(map, c) { const T = (map.telefonia || {}), out = []; const G = GT(); (map.objects || []).forEach((o) => { if (!G || !G.ehAparelhoFixo(o)) return; const r = G.linhaOk(map, o.id); if (r.centralObj && r.centralObj.id === c.id) out.push({ o, ramal: (T.ramais360 || {})[o.id] }); }); return out; }
  function atribuirRamal(map, o, central, ramal) {
    const T = map.telefonia || (map.telefonia = { fios: [], numeros: {}, log: [] }); T.ramais360 = T.ramais360 || {};
    const usados = new Set(Object.keys(T.ramais360).filter((id) => id !== o.id).map((id) => T.ramais360[id]));
    let r = ramal != null ? String(ramal).replace(/\D/g, '') : null; if (r && usados.has(r)) { toast('O ramal ' + r + ' já é de outro telefone.', 'aviso'); return null; }
    if (!r) { let k = cfgC(central).ramal0; while (usados.has(String(k))) k++; r = String(k); }
    T.ramais360[o.id] = r; return r;
  }
  function instalarMotor() {
    const G = GT(); if (!G || !G.ligarACentral || !G.porNumero) return false; if (G._t360) return true; G._t360 = true;
    /* capacidade: telefone além das placas do PABX → recusado */
    const l0 = G.ligarACentral.bind(G);
    G.ligarACentral = function (id) {
      const map = mapa(); const cs = map ? G.centrais(map) : []; const o = map && (map.objects || []).find((q) => q.id === id);
      if (o && cs.length) { const c = cs.slice().sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
        if (ehPABX(c)) { const ja = ramaisDoPABX(map, c).filter((x) => x.o.id !== id).length; if (ja >= cfgC(c).ramais) { toast('☎️ ' + (c.nome || 'PABX') + ': sem ramal livre (' + cfgC(c).ramais + ' em uso). Acrescente uma placa de ramais no painel do PABX.', 'aviso'); return { ok: false, motivo: 'sem ramal livre' }; } } }
      const r = l0(id);
      try { if (r && r.ok && map) { const c = (map.objects || []).find((q) => q.id === r.central); if (ehPABX(c)) { const ram = atribuirRamal(map, o, c); toast('☎️ Ramal ' + ram + ' (' + (c.nome || 'PABX') + ').'); if (window.DB && DB.saveMap) DB.saveMap(map); } } } catch (e) { /* ignora */ }
      return r;
    };
    /* discar o ramal (3 a 4 dígitos) acha o telefone do ramal */
    const p0 = G.porNumero.bind(G);
    G.porNumero = function (map, num) { map = map || mapa(); const n = String(num || '').replace(/\D/g, ''); const T = map && map.telefonia; if (T && T.ramais360 && n.length >= 2 && n.length <= 4) { const id = Object.keys(T.ramais360).find((k) => T.ramais360[k] === n); if (id) { const o = (map.objects || []).find((q) => q.id === id); if (o) return o; } } return p0(map, num); };
    return true;
  }

  /* ═════ tons DTMF ═════ */
  const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
  let _ac = null;
  function tom(k, ms) {
    try { const f = DTMF[k]; if (!f) return; _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); const t = _ac.currentTime, g = _ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.setValueAtTime(0.12, t + (ms || 140) / 1000); g.gain.exponentialRampToValueAtTime(0.0001, t + (ms || 140) / 1000 + 0.03); g.connect(_ac.destination);
      f.forEach((hz) => { const o = _ac.createOscillator(); o.type = 'sine'; o.frequency.value = hz; o.connect(g); o.start(t); o.stop(t + (ms || 140) / 1000 + 0.05); }); } catch (e) { /* sem áudio */ }
  }

  /* ═════ janela do painel do telefone (todos os telefones) ═════ */
  let _jan = null;
  function abrirPainel(obj, atender) {
    const G = GT(), m = mapa(); if (!G || !m) return null; if (_jan) { try { _jan._fim && _jan._fim(); } catch (e) { /* ignora */ } _jan.remove(); }
    const j = _jan = document.createElement('div'); j.className = 'tel360-jan';
    j.style.cssText = 'position:fixed;right:22px;bottom:80px;z-index:9600;width:270px;background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:16px;font:13px system-ui;box-shadow:0 12px 34px rgba(0,0,0,.5);user-select:none';
    const ip = ehIP(obj), cfg = Object.assign({ nomeVisor: obj.nome || 'Ramal', vol: 70 }, obj.telIP360 || {}); let ch = null, num = '', ult = (obj.telIP360 && obj.telIP360.ultimo) || '', viva = false;
    const r = G.linhaOk(m, obj.id), meu = ramalDe(m, obj.id) || G.numeroDe(m, obj.id) || '—';
    const contatos = () => { const out = []; const T = m.telefonia || {}; Object.keys(T.ramais360 || {}).forEach((id) => { if (id === obj.id) return; const o = (m.objects || []).find((q) => q.id === id); if (o) out.push([T.ramais360[id], o.nome || 'Ramal ' + T.ramais360[id]]); }); (m.objects || []).forEach((o) => { if (o.id === obj.id || (T.ramais360 || {})[o.id]) return; if (G.ehAparelhoFixo(o) || G.ehCelular(o)) { const n = G.numeroDe(m, o.id); if (n) out.push([n, o.nome || o.tipo]); } }); return out.slice(0, 20); };
    const visor = (l1, l2) => { const v = j.querySelector('[data-vis]'); if (v) v.innerHTML = '<div style="font-size:11px;opacity:.75">' + esc(l1 || (cfg.nomeVisor + ' · ' + meu)) + '</div><div style="font:600 20px ui-monospace,monospace;min-height:26px;letter-spacing:1px">' + esc(l2 != null ? l2 : num) + '</div>'; };
    j.innerHTML = '<div data-arr style="display:flex;align-items:center;gap:6px;padding:7px 10px;background:#1f2937;border-radius:16px 16px 0 0;cursor:move"><b style="flex:1">☎️ ' + esc(obj.nome || 'Telefone') + (ip ? ' <span style="font-size:10px;padding:1px 5px;border-radius:6px;background:#0ea5e9">IP</span>' : '') + '</b><button type="button" data-x style="background:#b91c1c;color:#fff;border:0;border-radius:7px;padding:2px 9px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div data-vis style="margin:8px 10px;padding:8px 10px;border-radius:8px;background:' + (ip ? '#0b3d66' : '#b9c7a8') + ';color:' + (ip ? '#e0f2fe' : '#111') + '"></div>'
      + '<div style="font-size:11px;margin:0 10px 6px;opacity:.8" data-st>' + (r.ok ? (ramalDe(m, obj.id) ? 'Ramal ' + esc(ramalDe(m, obj.id)) + ' · ' : '') + esc(r.central || '') : '🔴 ' + esc(r.motivo)) + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 10px">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => '<button type="button" data-k="' + k + '" style="padding:9px 0;border-radius:10px;border:0;background:#e5e7eb;color:#111;font:600 18px system-ui;cursor:pointer">' + k + '<div style="font:9px system-ui;opacity:.6">' + ({ 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' }[k] || '&nbsp;') + '</div></button>').join('') + '</div>'
      + '<div style="display:flex;gap:6px;margin:8px 10px"><button type="button" data-ac="ligar" style="flex:1;padding:8px;border-radius:10px;border:0;background:#16a34a;color:#fff;cursor:pointer">📞 Ligar</button><button type="button" data-ac="fim" style="flex:1;padding:8px;border-radius:10px;border:0;background:#dc2626;color:#fff;cursor:pointer">Desligar</button></div>'
      + '<div style="display:flex;gap:4px;margin:0 10px 8px;flex-wrap:wrap"><button type="button" data-ac="redial" style="flex:1;padding:4px;border-radius:8px;border:1px solid #374151;background:#1f2937;color:#e5e7eb;cursor:pointer">↻ Rediscar</button><button type="button" data-ac="viva" style="flex:1;padding:4px;border-radius:8px;border:1px solid #374151;background:#1f2937;color:#e5e7eb;cursor:pointer">🔊 Viva-voz</button><button type="button" data-ac="apagar" style="flex:1;padding:4px;border-radius:8px;border:1px solid #374151;background:#1f2937;color:#e5e7eb;cursor:pointer">⌫</button></div>'
      + '<select data-cont style="margin:0 10px 10px;width:calc(100% - 20px);background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:8px;padding:4px"><option value="">📒 Ramais e contatos…</option>' + contatos().map(([n, nm]) => '<option value="' + esc(n) + '">' + esc(n) + ' — ' + esc(nm) + '</option>').join('') + '</select>';
    document.body.appendChild(j); visor();
    const FASES = { discando: 'Discando…', chamando: 'Chamando…', conversando: 'Em conversa', ocupado: 'Ocupado', secretaria: 'Secretária atendeu', robo: 'Robô atendeu', muda: 'Linha muda', 'destino-mudo': 'Destino mudo', inexistente: 'Número inexistente', encerrada: 'Encerrada' };
    const ui = { aoMudar(c) { visor((FASES[c.fase] || c.fase) + (c.toques && c.fase === 'chamando' ? ' (' + c.toques + ')' : ''), c.numero); if (c.fase === 'encerrada') { ch = null; setTimeout(() => visor(), 1200); } } };
    if (atender) { const c = G.atender(obj.id); if (c) { ch = c; visor('Em conversa', c.numero || ''); } }
    j.addEventListener('pointerdown', (e) => { e.stopPropagation(); const h = e.target.closest('[data-arr]'); if (!h || e.target.closest('[data-x]')) return; const rr = j.getBoundingClientRect(), ox = e.clientX - rr.left, oy = e.clientY - rr.top; const mv = (ev) => { j.style.left = (ev.clientX - ox) + 'px'; j.style.top = (ev.clientY - oy) + 'px'; j.style.right = 'auto'; j.style.bottom = 'auto'; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    j.addEventListener('keydown', (e) => { e.stopPropagation(); if (DTMF[e.key] !== undefined || /^[0-9*#]$/.test(e.key)) { const b = j.querySelector('[data-k="' + e.key + '"]'); if (b) b.click(); } else if (e.key === 'Enter') j.querySelector('[data-ac="ligar"]').click(); else if (e.key === 'Backspace') j.querySelector('[data-ac="apagar"]').click(); });
    j.tabIndex = 0;
    j.addEventListener('click', (e) => {
      e.stopPropagation(); const k = e.target.closest('[data-k]'); if (k) { tom(k.dataset.k); num += k.dataset.k; visor(ch ? FASES[ch.fase] : null); return; }
      if (e.target.closest('[data-x]')) { if (ch) G.desligar(ch.id); j.remove(); _jan = null; return; }
      const a = e.target.closest('[data-ac]'); if (!a) return; const ac = a.dataset.ac;
      if (ac === 'ligar') { if (ch) return; const n = num || ult; if (!n) return; ult = n; try { obj.telIP360 = Object.assign({}, obj.telIP360 || {}, { ultimo: n }); } catch (er) { /* ignora */ } ch = G.chamar(obj.id, n, ui); num = ''; return; }
      if (ac === 'fim') { if (ch) G.desligar(ch.id); ch = null; num = ''; visor(); return; }
      if (ac === 'redial') { if (ult) { num = ult; visor(); } return; }
      if (ac === 'apagar') { num = num.slice(0, -1); visor(); return; }
      if (ac === 'viva') { viva = !viva; a.style.background = viva ? '#1d4ed8' : '#1f2937'; return; }
    });
    j.addEventListener('change', (e) => { if (e.target.dataset.cont != null && e.target.value) { num = e.target.value; visor(); e.target.value = ''; } });
    j._fim = () => { if (ch) G.desligar(ch.id); };
    setTimeout(() => j.focus(), 30);
    return j;
  }

  /* ═════ registro (modelos, painéis, E) ═════ */
  function regModelos() {
    const R = OD() && OD().REG; if (!R || !R['central-telefonica'] || !R.telefone) return false; if (R.telefone._t360) return true; R.telefone._t360 = true;
    const C = R['central-telefonica'], T = R.telefone;
    Object.keys(PABX).forEach((k) => { const d = PABX[k]; C.modelos[k] = { rotulo: d.rot, w: d.w, d: d.d, h: d.h, y0: d.y0, build: (P, c) => buildPABX(P, c, k) }; });
    Object.keys(IPT).forEach((k) => { const d = IPT[k]; T.modelos[k] = { rotulo: d.rot, w: d.w, d: d.d, h: d.h, build: (P, c) => buildIP(P, c, k) }; });
    const pc0 = C.painelExtra, wc0 = C.wireExtra;
    C.painelExtra = function (obj) { const prev = pc0 ? pc0.apply(this, arguments) || '' : ''; if (!ehPABX(obj)) return prev; const m = mapa(), cf = cfgC(obj), d = PABX[mdl(obj)], L = m ? ramaisDoPABX(m, obj) : [];
      return prev + '<div class="map-panel-section pbx360"><div class="map-panel-section-title">☎️ PABX — ramais</div><div style="font-size:12px">Em uso: <b>' + L.length + '</b> de <b>' + cf.ramais + '</b> (máx. do modelo: ' + d.max + ')' + (d.ip ? ' · servidor SIP ' + esc(cf.ip) : '') + '</div>'
        + '<div style="display:flex;gap:6px;margin:4px 0;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-pb="+">➕ Placa de ramais (+8)</button><button type="button" class="btn secondary sm" data-pb="-">➖ Tirar placa</button>' + (d.ip ? '<label class="map-panel-field" style="flex:1"><span>IP do servidor</span><input type="text" data-pbip value="' + esc(cf.ip) + '"></label>' : '') + '</div>'
        + '<div style="font-size:12px;max-height:160px;overflow:auto">' + (L.length ? L.map((x) => '<div style="display:flex;gap:6px;align-items:center;margin:2px 0"><input type="text" data-ram="' + esc(x.o.id) + '" value="' + esc(x.ramal || '') + '" style="width:56px"><span>' + esc(x.o.nome || x.o.tipo) + '</span></div>').join('') : '<span style="opacity:.7">Nenhum telefone ligado. No painel do telefone: 🔌 Ligar à central.</span>') + '</div>'
        + '<div style="font-size:11px;opacity:.75;margin-top:3px">Ramal disca ramal direto (3 dígitos). Mude o número na caixinha para trocar o ramal do telefone.</div></div>'; };
    C.wireExtra = function (panel, obj, ctx, salvar) {
      if (wc0) wc0.apply(this, arguments); const box = panel.querySelector('.pbx360'); if (!box) return;
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-pb]'); if (!b) return; const cf = cfgC(obj), d = PABX[mdl(obj)], n = Math.max(8, Math.min(d.max, cf.ramais + (b.dataset.pb === '+' ? 8 : -8))); salvar({ pabx360: Object.assign({}, obj.pabx360 || {}, { ramais: n }) }); toast('☎️ PABX com ' + n + ' ramais.'); });
      box.addEventListener('change', (e) => { const m = mapa(); if (!m) return; if (e.target.dataset.pbip != null) { salvar({ pabx360: Object.assign({}, obj.pabx360 || {}, { ip: e.target.value.trim() }) }); return; } const id = e.target.dataset.ram; if (!id) return; const o = (m.objects || []).find((q) => q.id === id); if (o && atribuirRamal(m, o, obj, e.target.value)) { try { DB.saveMap(m); } catch (er) { /* ignora */ } toast('Ramal ' + e.target.value + ' → ' + (o.nome || 'telefone')); } });
    };
    const pt0 = T.painelExtra, wt0 = T.wireExtra;
    T.painelExtra = function (obj) { const prev = pt0 ? pt0.apply(this, arguments) || '' : ''; const m = mapa(), ram = m ? ramalDe(m, obj.id) : null, ip = ehIP(obj), c = Object.assign({ nomeVisor: '', sip: '', codec: 'G.722', vol: 70, dhcp: true, ipFixo: '' }, obj.telIP360 || {});
      return prev + '<div class="map-panel-section tel360"><div class="map-panel-section-title">☎️ Painel e configuração</div><button type="button" class="btn secondary sm" data-tp="painel">🪟 Abrir o painel do telefone</button>'
        + '<label class="map-panel-field"><span>Ramal (no PABX)</span><input type="text" data-tram value="' + esc(ram || '') + '" placeholder="automático"></label>'
        + (ip ? '<label class="map-panel-field"><span>Nome no visor</span><input type="text" data-tc="nomeVisor" value="' + esc(c.nomeVisor) + '"></label><label class="map-panel-field"><span>Servidor SIP (IP-PBX)</span><input type="text" data-tc="sip" value="' + esc(c.sip) + '" placeholder="o IP do PABX"></label><label class="map-panel-field"><span>Codec</span><select data-tc="codec">' + ['G.711 (PCMA)', 'G.722 (HD)', 'Opus'].map((v) => '<option' + (c.codec === v || (v.indexOf(c.codec) === 0) ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label><label class="map-panel-field"><span>Volume da campainha (%)</span><input type="number" min="0" max="100" step="10" data-tc="vol" value="' + c.vol + '"></label><label style="font-size:12px"><input type="checkbox" data-tc="dhcp"' + (c.dhcp ? ' checked' : '') + '> IP por DHCP</label>' + (c.dhcp ? '' : '<label class="map-panel-field"><span>IP fixo</span><input type="text" data-tc="ipFixo" value="' + esc(c.ipFixo) + '"></label>') : '') + '</div>'; };
    T.wireExtra = function (panel, obj, ctx, salvar) {
      if (wt0) wt0.apply(this, arguments); const box = panel.querySelector('.tel360'); if (!box) return;
      box.querySelector('[data-tp="painel"]').addEventListener('click', () => abrirPainel(obj));
      box.addEventListener('change', (e) => { const m = mapa(); if (e.target.dataset.tram != null && m) { const G = GT(), r = G && G.linhaOk(m, obj.id); if (!r || !r.centralObj || !ehPABX(r.centralObj)) { toast('Ligue o telefone a um PABX primeiro (🔌 Ligar à central).', 'aviso'); return; } if (atribuirRamal(m, obj, r.centralObj, e.target.value)) { try { DB.saveMap(m); } catch (er) { /* ignora */ } toast('☎️ Ramal ' + e.target.value + '.'); } return; }
        const k = e.target.dataset.tc; if (!k) return; const v = Object.assign({}, obj.telIP360 || {}); v[k] = e.target.type === 'checkbox' ? e.target.checked : k === 'vol' ? +e.target.value : e.target.value; salvar({ telIP360: v }); });
    };
    return true;
  }
  function regE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (regE.feito) return true; regE.feito = true;
    I.registrar({ id: 'telefone360', prioridade: 27, alvo(m) { if (!m.obj || m.obj.tipo !== 'telefone') return null; const G = GT(); const toca = G && [...G.chamadas.values()].some((ch) => ch.para === m.obj.id && ch.fase === 'chamando'); return { rotulo: toca ? 'atender o telefone (painel)' : 'usar o telefone (painel)', executar: () => abrirPainel(m.obj, toca) }; } });
    return true;
  }
  (function tentar(n) { const r = [regModelos(), instalarMotor(), regE()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  window.Telefonia360 = { PABX, IPT, DTMF, tom, abrirPainel, atribuirRamal, ramalDe, ramaisDoPABX, ehPABX, ehIP };
})();
