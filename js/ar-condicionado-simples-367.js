/* js/ar-condicionado-simples-367.js — [367ª rodada, lote 4] AR-CONDICIONADO SIMPLIFICADO (PADRÃO) + "MODELO 3D" NA APRESENTAÇÃO
 *
 * Pedidos (verbatim):
 *  • "Todos os objetos 'ar condicionado', faça um que fiquem com apenas algumas dezenas ou centenas de faces para definir um modelo mais
 *    simples. Deixe o modelo com mais faces como uma outra opção. O padrão deve ser o mais simples. Nesse simplificação, tente preservar as
 *    características dos objetos. Faça o mesmo que você fez para os gabinetes."
 *  • "Quando houver mais de um modelo no mesmo tipo de objeto, na Apresentação (Em 'Mapa'->'Planta baixa'->janela 'Ferramentas'->'Objetos'->
 *    'Acessar modelos', modo Galeria, ao selecionar um item da lista), deve er possível acessar ambos os modelos de algum jeito."
 *
 * Antes: os aparelhos da 362ª (por dentro, desmontáveis) tinham de 2.000 a 26.600 triângulos cada (split 12k: 5.082; condensadora vertical:
 * 21.394; VRF: 26.602) — numa sala com 4 splits e 4 condensadoras, ~100 mil triângulos só de ar-condicionado.
 * Agora cada modelo tem um SIMPLIFICADO (padrão, obj.detalhe367 ausente) feito de poucas caixas: a carcaça, a frente/grades/serpentinas como
 * TEXTURA (as grades das hélices com os vãos transparentes, para ver a hélice girando atrás), o visor que mostra a temperatura, a aleta
 * motorizada, a hélice que gira (3 pás) e a canaleta — de 40 a ~300 triângulos. O DETALHADO (obj.detalhe367 = 'detalhado') é o da 362ª.
 *  • O detalhado volta sozinho quando o aparelho é DESMONTADO (E › desmontar ou o painel): a desmontagem precisa das peças de verdade; ao
 *    remontar tudo, volta a ser simples.
 *  • Painel de propriedades: "🧊 Modelo 3D" — Simplificado (padrão) / Detalhado.
 *  • Apresentação (Acessar modelos › Galeria › Apresentação): quando o tipo tem mais de um modelo 3D (gabinetes e PCs da 365ª, ar-condicionado),
 *    aparece a linha "Modelo 3D" com os botões Simplificado / Detalhado; vale também para o "Interagir" aberto dali (window.NiveisDetalhe367).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OD = () => window.ObjDet;

  // ─────────────────────────── níveis de detalhe por tipo (registro usado pela Apresentação) ───────────────────────────
  const NIVEIS = [];   // { eh(tipo, modelo) → bool, campo, opcoes: [[valor|null, rótulo]] }
  const ESCOLHA = {};  // tipo → valor escolhido na Apresentação (null = padrão)
  const ND = window.NiveisDetalhe367 = {
    registrar(def) { NIVEIS.push(def); },
    de(tipo, modelo) { return NIVEIS.find((n) => { try { return n.eh(tipo, modelo); } catch (e) { return false; } }) || null; },
    escolha: ESCOLHA,
    /** campos do objeto para a Apresentação/Interagir (ex.: { detalhe367: 'detalhado' }) */
    campos(tipo, modelo) { const n = ND.de(tipo, modelo); if (!n) return null; const v = ESCOLHA[tipo]; return v ? { [n.campo]: v } : null; },
  };
  ND.registrar({ eh: (t, m) => !!(window.GabineteSimples365 && GabineteSimples365.elegivel({ tipo: t, modelo: m || undefined })), campo: 'detalhe365', opcoes: [[null, '🧩 Intermediário'], ['leve', '🧊 Simplificado'], ['detalhado', '🔬 Detalhado']] });   /* [367ª lote 5] 3 modelos dos gabinetes */
  ND.registrar({ eh: (t, m) => t === 'ar-condicionado' && !LEVES[m || 'split12'], campo: 'detalhe367', opcoes: [[null, '🧊 Simplificado'], ['detalhado', '🔬 Detalhado']] });

  // ─────────────────────────── modelos simplificados ───────────────────────────
  const LEVES = {};   /* [380ª] cassete e piso-teto também têm os dois modelos (js/ar-condicionado-380.js) */
  const querDetalhado = (o) => !!o && (o.detalhe367 === 'detalhado' || !!(o.ac362 && o.ac362.desm > 0));

  function texAletas(K, chave, base) {
    return K.textura('acs367al_' + chave, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,44,48,0.55)'; for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(140,96,60,0.55)'; for (let y = 10; y < h; y += 22) g.fillRect(0, y, w, 2); }, 128, 128, { roughness: 0.6, metalness: 0.3 });
  }
  /** grade redonda da hélice: anéis e raios opacos, vãos transparentes (alphaTest) */
  function texGrade(K, chave, fundo, xr, yr, rr) {
    return K.textura('acs367gr_' + chave, (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h);
      const cx = xr * w, cy = yr * h, R = rr * Math.min(w, h); g.clearRect(0, 0, 0, 0); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); g.clearRect(0, 0, w, h); g.restore();
      g.strokeStyle = '#2f3337'; g.lineWidth = 3; for (let i = 1; i <= 7; i++) { g.beginPath(); g.arc(cx, cy, R * i / 7, 0, TAU); g.stroke(); }
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
      g.fillStyle = '#2f3337'; g.beginPath(); g.arc(cx, cy, R * 0.14, 0, TAU); g.fill();
    }, 256, 256, { alphaTest: 0.5, roughness: 0.5 });
  }
  function texMarca(K, nome, fundo, cor) { return K.textura('acs367mk_' + nome + fundo, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 2); }, 160, 48); }
  const plano = (P, T, w, h, mat, x, y, z, opc) => P.add(new T.PlaneGeometry(w, h), mat, x, y, z, opc || {});
  function helice3(P, R, x, y, z, eixo, mat, vel) {
    const rot = eixo === 'y' ? { rx: -Math.PI / 2 } : {};
    P.sub(x, y, z, { gira: { eixo, vel }, parte: 'helice' }, (Q) => Q.sub(0, 0, 0, rot, (Q2) => { for (let i = 0; i < 3; i++) Q2.caixa(R * 0.92, R * 0.42, 0.003, Math.cos(i * TAU / 3) * R * 0.48, Math.sin(i * TAU / 3) * R * 0.48, 0, mat, { rz: i * TAU / 3, rx: 0.35, semArred: true }); Q2.cil(R * 0.16, R * 0.16, 0.03, 0, 0, 0, mat, { rx: Math.PI / 2, seg: 10 }); }));
  }

  function splitS(P, c) {
    const { K, T, W, H, D } = c, branco = K.plastico(c.cor || 0xf3f4f3, 0.35), esc = K.plastico(0x2a2d31, 0.7);
    P.caixa(W, H, D, 0, H / 2, 0, branco, { semArred: true, tinta: true });
    plano(P, T, W - 0.04, H * 0.3, K.textura('acs367spl_frente', (g, w, h) => { g.fillStyle = '#eef0f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5d9dc'; g.fillRect(0, h - 4, w, 4); }, 64, 16), 0, H * 0.62, D / 2 + 0.0006);
    plano(P, T, 0.06, 0.018, texMarca(K, 'Brisa', '#f3f4f3', '#7a8188'), -W / 2 + 0.07, H * 0.42, D / 2 + 0.0008);
    const vi = P.sub(W / 2 - 0.12, H * 0.45, D / 2 + 0.0009, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0)); vi.userData.ac362 = 'visor';
    plano(P, T, W - 0.06, D * 0.7, K.textura('acs367spl_saida', (g, w, h) => { g.fillStyle = '#2a2d31'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9cdd0'; for (let x = 4; x < w; x += 9) g.fillRect(x, 0, 2, h); }, 128, 16), 0, -0.0006, 0, { rx: Math.PI / 2 });
    const fl = P.sub(0, 0.035, D / 2 - 0.025, { parte: 'aleta' }, (R) => R.caixa(W - 0.1, 0.004, 0.065, 0, 0, 0.032, branco, { semArred: true, tinta: true }));
    const s = window.ArCond362 ? ArCond362.st(c.obj) : { ligado: true, aleta: 45 }; fl.rotation.x = s.ligado ? (s.aleta * Math.PI / 180) : 0.08; fl.userData.ac362 = 'flap';
    P.caixa(0.05, 0.9, 0.04, W / 2 + 0.03, H * 0.4 - 0.45, -D / 2 + 0.03, K.plastico(0xf2f2ee, 0.6), { semArred: true });   /* canaleta das tubulações */
    void esc;
  }
  function condS(P, c, o) {
    const { K, T, W, H, D } = c, corp = c.cor || 0xeceeee, corpo = K.plastico(corp, 0.45), galv = K.metal(0xb4b9bf, 0.45), hb = 0.045, nH = o.helices || 1;
    const xDiv = W / 2 - Math.max(0.18, W * 0.3), Wf = xDiv + W / 2, hInt = H - hb - 0.012, alt = hInt / nH;
    P.caixa(W, 0.012, D, 0, hb - 0.006, 0, galv, { semArred: true });
    [-1, 1].forEach((sx) => P.caixa(0.06, hb - 0.012, D + 0.04, sx * (W / 2 - 0.09), (hb - 0.012) / 2, 0, K.pintado(0x5c6167), { semArred: true }));
    P.caixa(W, 0.012, D, 0, H - 0.006, 0, corpo, { semArred: true, tinta: true });                                 /* tampa de cima */
    P.caixa(W / 2 - xDiv, hInt, D, (xDiv + W / 2) / 2, hb + hInt / 2, 0, corpo, { semArred: true, tinta: true });    /* lado do compressor */
    const al = texAletas(K, 'cond', '#9aa1a8');
    plano(P, T, Wf, hInt, al, -W / 2 + Wf / 2, hb + hInt / 2, -D / 2, { ry: Math.PI });                              /* serpentina de trás */
    plano(P, T, D, hInt, al, -W / 2, hb + hInt / 2, 0, { ry: -Math.PI / 2 });                                        /* serpentina da lateral */
    P.caixa(Wf * 0.96, hInt * 0.98, 0.004, -W / 2 + Wf / 2, hb + hInt / 2, -D / 2 + 0.03, K.plastico(0x1d1f22, 0.9), { semArred: true });   /* fundo escuro (atrás da hélice) */
    const cssCor = '#' + (corp >>> 0).toString(16).padStart(6, '0');
    for (let k = 0; k < nH; k++) {
      const yc = hb + alt * (k + 0.5), xg = -W / 2 + Wf / 2, R = Math.min(alt, Wf) * 0.39;
      plano(P, T, Wf, alt, texGrade(K, 'cond' + cssCor, cssCor, 0.5, 0.5, 0.39 * Math.min(alt, Wf) / Math.max(alt, Wf) * (Wf >= alt ? 1 : 1)), xg, yc, D / 2);
      helice3(P, R, xg, yc, D / 2 - 0.06, 'z', K.plastico(0x2b2d31, 0.5), 13);
    }
    plano(P, T, 0.07, 0.022, texMarca(K, o.marca || 'Polar', cssCor, '#5b6168'), xDiv - 0.08, H - 0.05, D / 2 + 0.0008);
    P.caixa(0.08, 0.1, 0.012, W / 2 - 0.08, H * 0.4, D / 2 + 0.006, K.pintado(0xcfd3d6), { semArred: true });                   /* tampa das conexões */
    if (o.suporte) [-1, 1].forEach((sx) => {                                                                                       /* mãos-francesas */
      const x = sx * (W / 2 - 0.1), pr = K.pintado(0x3f4448); P.caixa(0.03, 0.03, D + 0.1, x, -0.015, -0.05, pr, { semArred: true });
      P.caixa(0.03, 0.03, Math.hypot(D + 0.05, 0.4), x, -0.215, -0.025, pr, { rx: -Math.atan2(0.4, D + 0.05), semArred: true });
      P.caixa(0.04, 0.5, 0.01, x, -0.2, -D / 2 - 0.05, pr, { semArred: true });
    });
  }
  function vertS(P, c) {
    const { K, T, W, H, D } = c, corp = c.cor || 0xeceeee, corpo = K.plastico(corp, 0.45), cssCor = '#' + (corp >>> 0).toString(16).padStart(6, '0'), al = texAletas(K, 'vert', '#9aa1a8');
    P.caixa(W, 0.06, D, 0, 0.03, 0, K.pintado(0x5c6167), { semArred: true }); P.caixa(W, 0.1, D, 0, H - 0.05, 0, corpo, { semArred: true, tinta: true });
    const hs = H - 0.16; [[0, D / 2, 0], [0, -D / 2, Math.PI], [W / 2, 0, Math.PI / 2], [-W / 2, 0, -Math.PI / 2]].forEach(([x, z, ry]) => plano(P, T, ry % Math.PI ? D : W, hs, al, x, 0.06 + hs / 2, z, { ry }));
    P.caixa(W * 0.98, 0.004, D * 0.98, 0, H - 0.25, 0, K.plastico(0x1d1f22, 0.9), { semArred: true });
    plano(P, T, W, D, texGrade(K, 'vert' + cssCor, cssCor, 0.5, 0.5, 0.42), 0, H + 0.0005, 0, { rx: -Math.PI / 2 });
    helice3(P, Math.min(W, D) * 0.4, 0, H - 0.14, 0, 'y', K.plastico(0x2b2d31, 0.5), 11);
  }
  function redS(P, c) {
    const { K, T, W, H, D } = c, r = Math.min(W, D) / 2, corp = c.cor || 0xeceeee, cssCor = '#' + (corp >>> 0).toString(16).padStart(6, '0');
    P.add(new T.CylinderGeometry(r, r, H - 0.14, 20, 1, true), texAletas(K, 'red', '#9aa1a8'), 0, 0.06 + (H - 0.14) / 2, 0, {});
    P.cil(r, r, 0.06, 0, 0.03, 0, K.pintado(0x5c6167), { seg: 20 }); P.cil(r + 0.01, r + 0.01, 0.08, 0, H - 0.04, 0, K.plastico(corp, 0.45), { seg: 20, aberto: true, tinta: true });
    P.cil(r * 0.98, r * 0.98, 0.004, 0, H - 0.2, 0, K.plastico(0x1d1f22, 0.9), { seg: 20 });
    P.add(new T.CircleGeometry(r + 0.01, 20), texGrade(K, 'red' + cssCor, cssCor, 0.5, 0.5, 0.48), 0, H, 0, { rx: -Math.PI / 2 });
    helice3(P, r - 0.04, 0, H - 0.12, 0, 'y', K.plastico(0x2b2d31), 12);
    void W; void D;
  }
  function janelaS(P, c, o) {
    const { K, T, W, H, D } = c, corpo = K.plastico(c.cor || 0xf4f5f5, 0.35);
    P.caixa(W, H, D, 0, H / 2, 0, K.pintado(0xd7dbde), { semArred: true });
    plano(P, T, W - 0.01, H - 0.01, K.textura('acs367jan_frente', (g, w, h) => {
      g.fillStyle = '#f4f5f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8ccd0'; for (let i = 0; i < 14; i++) g.fillRect(w * 0.06, h * (0.06 + i * 0.064), w * 0.55, h * 0.025);
      g.fillStyle = '#e9ebec'; g.fillRect(w * 0.7, h * 0.15, w * 0.24, h * 0.7); g.fillStyle = '#8a9096'; [0.35, 0.55].forEach((y) => { g.beginPath(); g.arc(w * 0.82, h * y, w * 0.045, 0, TAU); g.fill(); });
    }, 128, 128), 0, H / 2, D / 2 + 0.0006, {});
    plano(P, T, W - 0.02, H - 0.02, texAletas(K, 'jan', '#9aa1a8'), 0, H / 2, -D / 2 - 0.0006, { ry: Math.PI });
    if (o.caixa) { const m = K.plastico(0x8b6b4a, 0.8); P.caixa(W + 0.08, 0.03, D * 0.8, 0, -0.015, -D * 0.05, m, { semArred: true }); }   /* tábua de apoio */
    void corpo;
  }
  function dutadoS(P, c) {
    const { K, T, W, H, D } = c, galv = K.metal(0xb4b9bf, 0.45);
    P.caixa(W, H, D, 0, H / 2, 0, galv, { semArred: true });
    P.caixa(W * 0.8, H * 0.7, 0.08, 0, H * 0.5, D / 2 + 0.04, galv, { semArred: true });                      /* colarinho de insuflamento */
    plano(P, T, W * 0.8, H * 0.7, K.plastico(0x1d1f22, 0.9), 0, H * 0.5, D / 2 + 0.0805);
    plano(P, T, W * 0.9, H * 0.8, K.textura('acs367dut_filtro', (g, w, h) => { g.fillStyle = '#d9dcdf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa0a6'; for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } }, 64, 64), 0, H * 0.5, -D / 2 - 0.0006, { ry: Math.PI });
    P.caixa(0.1, 0.12, 0.06, W / 2 - 0.08, H * 0.5, D / 2 + 0.03, K.pintado(0xcfd3d6), { semArred: true });
  }
  function portatilS(P, c) {
    const { K, T, W, H, D } = c, corpo = K.plastico(c.cor || 0xf4f5f5, 0.35);
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { semArred: true, tinta: true }); P.caixa(W * 0.8, 0.05, D * 0.6, 0, H - 0.0, 0.0, K.plastico(0x9aa0a6), { semArred: true });
    plano(P, T, W * 0.7, H * 0.35, K.textura('acs367port', (g, w, h) => { g.fillStyle = '#e9ebec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8bcc0'; for (let y = 3; y < h; y += 6) g.fillRect(0, y, w, 2); }, 32, 32), 0, H * 0.7, D / 2 + 0.0006);
    const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0, H * 0.4 + Math.sin(t * Math.PI) * 0.4, -D / 2 - t * 0.8]); } P.tubo(pts, 0.065, K.plastico(0xe0e2e3, 0.7), { curvo: true, seg: 8 });
    void T;
  }
  function simplesDe(k, m) {
    if (window.ArCond380) { const f = ArCond380.simplesDe(k); if (f) return f; }   /* [380ª] simplificados com os mesmos recortes e posições do detalhado */
    const t = m.tipo362 || '';
    if (/^split/.test(k)) return splitS;
    if (k === 'condensadora_vertical') return vertS;
    if (k === 'condensadora_redonda') return redS;
    if (k === 'condensadora_suporte') return (P, c) => condS(P, c, { suporte: true });
    if (k === 'vrf2') return (P, c) => condS(P, c, { helices: 2, marca: 'Polar VRF' });
    if (/^condensadora/.test(k) || t === 'cond') return (P, c) => condS(P, c, {});
    if (k === 'janela_caixa') return (P, c) => janelaS(P, c, { caixa: true });
    if (/^janela/.test(k) || t === 'janela') return (P, c) => janelaS(P, c, {});
    if (k === 'dutado') return dutadoS;
    if (k === 'portatil') return portatilS;
    return null;
  }

  // ─────────────────────────── painel: "🧊 Modelo 3D" ───────────────────────────
  function painelExtra(o) {
    if (LEVES[o.modelo || 'split12']) return '';
    const d = o.detalhe367 === 'detalhado', desm = !!(o.ac362 && o.ac362.desm > 0);
    return '<div class="map-panel-section acs367"><label class="map-panel-field" style="display:flex;justify-content:space-between;gap:6px;align-items:center"><span>🧊 Modelo 3D</span><select data-acs367="detalhe">'
      + '<option value=""' + (d ? '' : ' selected') + '>Simplificado (padrão — poucas faces)</option><option value="detalhado"' + (d ? ' selected' : '') + '>Detalhado (por dentro, desmontável)</option></select></label>'
      + (desm ? '<div style="font-size:11px;opacity:.75">Desmontado: mostra o detalhado até remontar.</div>' : '') + '</div>';
  }
  function wireExtra(panel, o, ctx, salvar) {
    const s = panel.querySelector('[data-acs367="detalhe"]'); if (!s) return;
    s.addEventListener('change', () => { salvar({ detalhe367: s.value || undefined }); try { Utils.toast(s.value ? '🔬 Modelo detalhado neste ar-condicionado.' : '🧊 Modelo simplificado (padrão).', { type: 'ok' }); } catch (e) { /* ignora */ } });
  }

  function instalar() {
    const O = OD(); if (!O || !O.REG || !O.REG['ar-condicionado']) return false;
    const R = O.REG['ar-condicionado']; if (!R._ac362) return false;   /* espera os modelos da 362ª */
    if (R._acs367) return true; R._acs367 = true;
    Object.keys(R.modelos).forEach((k) => {
      const m = R.modelos[k]; if (LEVES[k]) return; const s = simplesDe(k, m); if (!s) return; const b0 = m.build;
      m.build = function (P, c) { if (querDetalhado(c.obj)) return b0.apply(this, arguments); return s(P, c); };
      m.temSimples367 = true;
    });
    const pe = R.painelExtra, we = R.wireExtra;
    R.painelExtra = (o) => painelExtra(o) + (pe ? pe(o) || '' : '');
    R.wireExtra = (panel, o, ctx, salvar) => { try { wireExtra(panel, o, ctx, salvar); } catch (e) { /* ignora */ } if (we) we(panel, o, ctx, salvar); };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 200) setTimeout(() => tentar(n + 1), 250); })(0);

  // ─────────────────────────── Apresentação e Interagir: escolher o modelo 3D ───────────────────────────
  function ganchoApres() {
    const A = window.ApresentacaoModelos, D = window.ObjDocs; if (!A || !A._mostrarInfo || !D || !D._foto || !D._cenaDe) return false; if (A._niv367) return true; A._niv367 = true;
    const f0 = D._foto; D._foto = function (est, tipo, opts) { if (A._est && est === A._est && opts && !opts.peca && !opts.campos) { const cp = ND.campos(tipo, opts.modelo); if (cp) opts = Object.assign({}, opts, { campos: cp }); } return f0.call(this, est, tipo, opts); };
    const c0 = D._cenaDe; D._cenaDe = function (tipo, modelo, pessoa, campos) { const r = c0.apply(this, arguments); try { if (!campos && window.InteragirObjeto && A._el && A._el.isConnected && A._tipo === tipo) { const cp = ND.campos(tipo, modelo); if (cp && r && r.obj) Object.assign(r.obj, cp); } } catch (e) { /* ignora */ } return r; };
    const m0 = A._mostrarInfo; A._mostrarInfo = function (tipo, modelo) {
      const r = m0.apply(this, arguments);
      try {
        const el = this._el; if (!el) return r; let box = el.querySelector('.apres-niv367'); const n = ND.de(tipo, modelo);
        if (!n) { if (box) box.remove(); return r; }
        if (!box) { box = document.createElement('div'); box.className = 'apres-niv367'; box.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0'; const vt = el.querySelector('.apres-vars-tit'); (vt && vt.parentNode ? vt.parentNode : el).insertBefore(box, vt || null); }
        const atual = ESCOLHA[tipo] || null;
        box.innerHTML = '<span style="font-size:12px;opacity:.8" title="Este tipo tem mais de um modelo 3D: o simplificado (padrão, poucas faces) e o detalhado">Modelo 3D</span>' + n.opcoes.map(([v, rot]) => '<button type="button" class="apres-chip' + ((v || null) === atual ? ' ativo' : '') + '" data-niv367="' + (v || '') + '">' + rot + '</button>').join('');
        box.querySelectorAll('[data-niv367]').forEach((b) => { b.onclick = () => { ESCOLHA[tipo] = b.dataset.niv367 || null; this.trocar(this._tipo, this._modelo); }; });
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }
  (function ta(n) { if (!ganchoApres() && n < 200) setTimeout(() => ta(n + 1), 300); })(0);

  window.ArCondSimples367 = { LEVES, querDetalhado, simplesDe, instalar };
})();
