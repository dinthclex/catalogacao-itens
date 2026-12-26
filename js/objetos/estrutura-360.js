/* js/objetos/estrutura-360.js — [360ª, lote B] PATAMAR (ALTURA × ESPESSURA), ESCADA (SETA DE SUBIDA PADRÃO), PEITORIL (INCLINAÇÃO EM GRAUS),
 * VIGA (ENCOSTAR A ABERTURA EM CIMA/EMBAIXO), TESOURA DE UMA ÁGUA E TELHADO AVULSO (ex-"Casa do robô (Telhado)") (window.Estrutura360).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Patamar, os campos 'Altura (m)' e 'Espessura da laje (cm)' devem se relacionar."
 *  • "Sobre o objeto Escada, a opção 'Seta de subida no 2D' deve vir habilitada, por padrão."
 *  • Peitoril: "É possível definir a inclinação por um valor em centímetros pelo campo 'Inclinação de topo (cm de queda)'. Deve ser possível,
 *    também, definir pelo ângulo de inclinação. Um valor deve se relacionar com o outro."
 *  • Viga: "Deve haver dois botões, com a mesma sistemática, que se relacionem com o campo 'Deslocamento lateral (cm)' [...] Posicione os botões
 *    verticalmente, em vez de horizontalmente como no outro caso."
 *  • "Sobre o objeto Tesoura de telhado, deve ter uma tesoura de apenas uma água."
 *  • "Sobre o objeto 'Casa do robô (Telhado)', troque o nome para algo que se refira apenas a construção (para as três que há: 1 água, 2 águas e
 *    cone). Refaça o modelo, pois as hastes de madeira acabaram ficando para fora e, também, estão gerando z-fighting. No 2D, deve indicar as
 *    águas visualmente."
 *
 * PATAMAR: a laje vai de (Altura − Espessura) até a Altura (o nível do piso). Espessura maior que a Altura sobe a Altura junto; Altura menor
 *   que a Espessura baixa a Espessura junto. A linha embaixo dos campos mostra de onde a onde vai a laje e o vão livre embaixo.
 * ESCADA: escada nova nasce com a seta de subida no 2D (as que já existem ficam como estão). As texturas da parede (pedra grês, concreto
 *   lavado, reboco, granito, mármore, madeira, pastilha, pedra ferro…) entraram no Acabamento da escada (js/objecttypes/escada-acabamentos.js).
 * PEITORIL: "Inclinação do topo (graus)" ao lado do campo em cm: queda = tan(ângulo) × largura que inclina (a peça toda, só a aba da frente ou
 *   a parte depois da faixa plana, conforme "Onde inclina").
 * VIGA: em cada abertura, ▲ / ▼ ao lado do "Deslocamento lateral": encosta o furo na face de cima / de baixo da viga (furo de frente a trás) ou
 *   na face da frente / de trás (furo de cima a baixo), com o valor exato no campo.
 * TESOURA DE UMA ÁGUA (meia-tesoura): linha, perna inclinada, montante na ponta alta e montantes + diagonais entre eles (como a Howe).
 * TELHADO AVULSO: nomes de construção; os panos de telha apoiam nos oitões (sem sobra de madeira para fora nem faces coincidentes), cumeeira
 *   por cima, testeiras por baixo do beiral; no 2D: a cumeeira/linha alta e setas de cada água (para onde a água escorre).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const OD = () => window.ObjDet;
  const pf = (s) => parseFloat(String(s).replace(',', '.'));
  const toast = (t, k) => { try { Utils.toast(t, { type: k || 'info', duration: 3200 }); } catch (e) { /* ignora */ } };

  /* ═════════════ PATAMAR ═════════════ */
  function patamar() {
    const d = OD() && OD().REG.patamar; if (!d || d._p360) return !!(d && d._p360); d._p360 = true;
    const w0 = d.wireExtra;
    d.wireExtra = function (panel, obj, ctx, salvar) {
      if (w0) w0.apply(this, arguments);
      const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
      const esp = () => num((vivo().patamar282 || {}).espessura, 0.12), alt = () => num(vivo().altura, 0.9);
      const info = () => { const t = Math.min(esp(), alt()), H = alt(), ch = !!(vivo().patamar282 || {}).cheio; let el = panel.querySelector('.pt360-info'); const sec = panel.querySelector('.pat282'); if (!sec) return; if (!el) { el = document.createElement('div'); el.className = 'pt360-info'; el.style.cssText = 'font-size:11px;margin:2px 0 4px;padding:3px 6px;border-radius:6px;background:rgba(56,189,248,.1)'; const f = panel.querySelector('#pt-esp'); (f && f.closest('label') ? f.closest('label') : sec.firstElementChild).after(el); }
        el.textContent = '↕ Laje de ' + (t * 100).toFixed(1).replace('.', ',') + ' cm: de ' + ((H - t) * 100).toFixed(1).replace('.', ',') + ' a ' + (H * 100).toFixed(1).replace('.', ',') + ' cm do chão' + (ch ? (((vivo().patamar282 || {}).blocoAlt != null) ? ' · bloco embaixo: ' + (Math.min(H - t, +vivo().patamar282.blocoAlt) * 100).toFixed(1).replace('.', ',') + ' cm' : ' · bloco embaixo até o chão') : ' · vão livre embaixo: ' + ((H - t) * 100).toFixed(1).replace('.', ',') + ' cm'); };
      panel._info375 = info;   /* [375ª] refeito a cada mudança do objeto (js/guias-forma-375.js) */
      const fE = panel.querySelector('#pt-esp');
      if (fE) fE.addEventListener('change', () => { const v = Math.min(1, pf(fE.value) / 100); if (!Number.isFinite(v)) return; if (v > alt() + 1e-6) { salvar({ altura: +v.toFixed(4) }); const fa = panel.querySelector('#obj-altura'); if (fa && document.activeElement !== fa) fa.value = String(+v.toFixed(4)); toast('⬛ A espessura passou da Altura: o patamar subiu para ' + (v * 100).toFixed(1).replace('.', ',') + ' cm (a laje começa no chão).'); } setTimeout(info, 50); });
      const fA = panel.querySelector('#obj-altura');
      if (fA && !fA._pt360) { fA._pt360 = true; fA.addEventListener('change', () => setTimeout(() => { const H = alt(), t = esp(); if (t > H + 1e-6) { const v = Math.max(0.03, H); salvar({ patamar282: Object.assign({}, vivo().patamar282 || {}, { espessura: +v.toFixed(4) }) }); const f = panel.querySelector('#pt-esp'); if (f) f.value = (v * 100).toFixed(1); toast('⬛ A Altura ficou menor que a espessura da laje: a laje encolheu para ' + (v * 100).toFixed(1).replace('.', ',') + ' cm.'); } info(); }, 60)); }
      info();
    };
    return true;
  }

  /* ═════════════ ESCADA: seta de subida padrão ═════════════ */
  function escada() {
    const Mp = window.Mapping; if (!Mp || typeof Mp.addObject !== 'function') return false; if (Mp._esc360) return true; Mp._esc360 = true;
    const a0 = Mp.addObject;
    Mp.addObject = function (map, x, y, tipo, extra) { const o = a0.apply(this, arguments); try { if (o && o.tipo === 'escada' && !(extra && 'escadaSeta2D' in extra) && o.escadaSeta2D === undefined) o.escadaSeta2D = true; } catch (e) { /* ignora */ } return o; };
    return true;
  }

  /* ═════════════ PEITORIL: inclinação em graus ═════════════ */
  function peitoril() {
    const d = OD() && OD().REG.pingadeira; if (!d || !d.wireExtra || d._i360) return !!(d && d._i360); d._i360 = true;
    const w0 = d.wireExtra;
    d.wireExtra = function (panel, obj, ctx, salvar) {
      if (w0) w0.apply(this, arguments);
      const fi = panel.querySelector('#pg-inc'); if (!fi || panel.querySelector('#pg-incg')) return;
      const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
      const larg = () => { const o = vivo(), s = (window.PingadeiraForma359 && PingadeiraForma359.pgCfg) ? PingadeiraForma359.pgCfg(o) : (o.pingadeira || {}); const D = num(o.profundidade, num(s.espParede, 0.15) + num(s.projFrente, 0.05) + num(s.projTras, 0.02)); return Math.max(0.005, s.ondeInclina === 'aba' ? num(s.projFrente, 0.05) : s.ondeInclina === 'plano' ? D - num(s.planoLarg, 0) : D); };
      const graus = () => { const q = pf(fi.value) / 100; return Number.isFinite(q) ? Math.atan(q / larg()) * 180 / Math.PI : 0; };
      const lb = document.createElement('label'); lb.className = 'map-panel-field'; lb.title = 'Ângulo do topo (a mesma inclinação do campo em cm): queda = tan(ângulo) × largura que inclina (' + (larg() * 100).toFixed(1).replace('.', ',') + ' cm, conforme "Onde inclina")';
      lb.innerHTML = '<span>Inclinação do topo (graus)</span><input type="text" inputmode="decimal" id="pg-incg" value="' + (+graus().toFixed(3)).toString().replace('.', ',') + '">';
      fi.closest('label').after(lb);
      const fg = lb.querySelector('#pg-incg');
      fg.addEventListener('change', () => { const a = pf(fg.value); if (!Number.isFinite(a)) return; const q = Math.tan(Math.max(0, Math.min(60, a)) * Math.PI / 180) * larg() * 100; fi.value = (+q.toFixed(4)).toString().replace('.', ','); fi.dispatchEvent(new Event('change', { bubbles: true })); });
      fi.addEventListener('input', () => { if (document.activeElement !== fg) fg.value = (+graus().toFixed(3)).toString().replace('.', ','); });
    };
    return true;
  }

  /* ═════════════ VIGA: encostar a abertura em cima / embaixo ═════════════ */
  function objDoPainel(pn) { const id = pn.dataset.entityId; const ms = [window.View3D && View3D._map, window.MapView && MapView._map]; for (const m of ms) { const o = m && (m.objects || []).find((x) => String(x.id) === String(id)); if (o) return o; } return null; }
  function vigaBotoes() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      const o = objDoPainel(pn); if (!o || o.tipo !== 'viga') return;
      pn.querySelectorAll('.pvi-item[data-pvi="ab"]').forEach((it) => {
        const inp = it.querySelector('input[data-f="desl"]'); if (!inp || inp.dataset.enc360) return; inp.dataset.enc360 = "1";
        const dirSel = it.querySelector('select[data-f="dir"]'), cb = () => (dirSel ? dirSel.value === 'cb' : false);
        const col = document.createElement('span'); col.className = 'v360-enc'; col.style.cssText = 'display:inline-flex;flex-direction:column;gap:2px;margin-left:4px;vertical-align:middle';
        const mk = (s, t) => '<button type="button" class="btn secondary sm" data-v360="' + s + '" style="padding:0 5px;line-height:1.1;min-width:0;font-size:11px" title="' + t + '">' + (s > 0 ? '▲' : '▼') + '</button>';
        col.innerHTML = mk(1, cb() ? 'Encostar na face da FRENTE da viga (o valor exato vai para o Deslocamento lateral)' : 'Encostar na face de CIMA da viga (o furo rente ao topo; o valor exato vai para o Deslocamento lateral)') + mk(-1, cb() ? 'Encostar na face de TRÁS da viga' : 'Encostar na face de BAIXO da viga (rente ao fundo)');
        const lb = inp.closest('label'); lb.style.position = 'relative'; const wrap = document.createElement('span'); wrap.style.cssText = 'display:flex;align-items:center;gap:2px'; inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp); wrap.appendChild(col);
        col.addEventListener('click', (e) => {
          const b = e.target.closest('[data-v360]'); if (!b) return; e.preventDefault(); const sg = +b.dataset.v360, o2 = objDoPainel(pn) || o, lg = pf((it.querySelector('input[data-f="larg"]') || {}).value) / 100;
          const lado = cb() ? num(o2.profundidade, 0.15) : num(o2.altura, 0.4); if (!Number.isFinite(lg)) return;
          const v = sg * Math.max(0, (lado - lg) / 2) * 100; inp.value = String(+v.toFixed(4)); inp.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
    });
  }

  /* ═════════════ TESOURA DE UMA ÁGUA ═════════════ */
  function barra(P, a, b, h, t, z, mat) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-4) return; P.caixa(L, h, t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, mat, { rz: Math.atan2(dy, dx), semArred: true }); }
  function umaAgua(P, c) {
    const { K, W, H, D, obj, cor } = c, s = (obj && obj.tesoura) || {}, mad = K.madeira(cor != null ? cor : 0xc49a6c), t = Math.max(0.02, D), hP = Math.max(0.03, Math.min(0.4, num(s.hBanzo, 0.12))), hA = Math.max(0.02, Math.min(0.4, num(s.hAlma, 0.10)));
    const n = Math.max(2, Math.round(num(s.paineis, 0)) || Math.max(2, Math.round(W / 1.2)));
    const xA = -W / 2, xB = W / 2, th = Math.atan2(H - hP, W - hP / 2), yC = (x) => hP / 2 + (x - xA) * Math.tan(th), sob = (x) => yC(x) - hP / (2 * Math.cos(th));
    P.caixa(W, hP, t, 0, hP / 2, 0, mad, { semArred: true });                                                                    /* linha */
    barra(P, [xA, hP / 2], [xB - hP / 2, H - hP / 2], hP, t - 0.002, 0, mad);                                                   /* perna (a água) */
    P.caixa(hP, H, t - 0.004, xB - hP / 2, H / 2, 0, mad, { semArred: true });                                                   /* montante da ponta alta */
    const xs = []; for (let i = 1; i < n; i++) xs.push(xA + i * W / n); xs.push(xB - hP);
    xs.forEach((x, i) => { if (i < xs.length - 1) barra(P, [x, hP], [x, sob(x)], hA, t - 0.006, 0, mad); if (i > 0 || xs.length === 1) { const x0 = i > 0 ? xs[i - 1] : xA + W / n * 0.5; barra(P, [x0, hP], [x, sob(x)], hA * 0.9, t - 0.01, 0, mad); } });   /* montantes e diagonais */
  }
  function tesoura() {
    const d = OD() && OD().REG['tesoura-telhado']; if (!d) return false; if (d._u360) return true; d._u360 = true;
    d.modelos.umaAgua = { rotulo: 'Tesoura de uma água (meia-tesoura) — vão 4 m, altura 1,2 m (30 %)', info: 'Apoiada numa parede mais alta de um lado: perna única, montante na ponta alta', w: 4.0, d: 0.06, h: 1.2, y0: 2.6, build: (P, c) => umaAgua(P, c) };
    const p0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = function (obj) {
      if ((obj && obj.modelo) !== 'umaAgua') return p0 ? p0.apply(this, arguments) : '';
      const s = obj.tesoura || {}, W = num(obj.largura, 4), H = num(obj.altura, 1.2), inc = Math.atan(H / W) * 180 / Math.PI;
      const c = (rot, id, val, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="text" inputmode="decimal" id="' + id + '" value="' + String(val).replace('.', ',') + '"></label>';
      return '<div class="map-panel-section"><div class="map-panel-section-title">◺ Tesoura de uma água</div>'
        + c('Inclinação (graus)', 'tu-inc', +inc.toFixed(2), 'Muda a Altura (ponta alta) mantendo o vão (Largura)') + '<div style="font-size:11px;opacity:.75;margin:-2px 0 4px">= ' + (H / W * 100).toFixed(1) + ' %</div>'
        + c('Número de painéis (0 = automático)', 'tu-n', Math.round(num(s.paineis, 0)), 'Montantes entre a ponta baixa e a alta') + c('Perna e linha (cm)', 'tu-hp', +(num(s.hBanzo, 0.12) * 100).toFixed(1), 'Altura da seção das peças principais') + c('Montantes e diagonais (cm)', 'tu-ha', +(num(s.hAlma, 0.10) * 100).toFixed(1), 'Altura da seção das almas') + '</div>';
    };
    d.wireExtra = function (panel, obj, ctx, salvar) {
      if ((obj && obj.modelo) !== 'umaAgua') return w0 ? w0.apply(this, arguments) : undefined;
      const up = (p) => salvar({ tesoura: Object.assign({}, obj.tesoura || {}, p) });
      const on = (id, fn) => panel.querySelector('#' + id)?.addEventListener('change', (e) => { const v = pf(e.target.value); if (Number.isFinite(v)) fn(v); });
      on('tu-inc', (v) => salvar({ altura: +(Math.tan(Math.max(1, Math.min(75, v)) * Math.PI / 180) * num(obj.largura, 4)).toFixed(4) }));
      on('tu-n', (v) => up({ paineis: Math.max(0, Math.min(40, Math.round(v))) })); on('tu-hp', (v) => up({ hBanzo: Math.max(3, v) / 100 })); on('tu-ha', (v) => up({ hAlma: Math.max(2, v) / 100 }));
    };
    return true;
  }

  /* ═════════════ TELHADO AVULSO ═════════════ */
  function telhadoBuild(P, c, s) {
    const { K, W, H, D, T } = c, b = 0.15, et = 0.035, mad = K.madeira(0x8a5a33), cap = K.pintado(0x7a3524);
    const tel = OD().texMetro ? OD().texMetro(c, 'telha360', (g, w, h) => { g.fillStyle = '#a4533e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += h / 4) { const gr = g.createLinearGradient(0, y, 0, y + h / 4); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(0, y, w, h / 4); } for (let x = 0; x < w; x += w / 4) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, h); } }, 0.4, 0.4, { roughness: 0.75 }) : K.pintado(0xa4533e);
    if (s.cone) {
      const R = Math.min(W, D) / 2; P.add(new T.ConeGeometry(R, H, 32, 1, true), tel, 0, H / 2, 0, { tinta: true });
      /* [363ª D] "Sobre o telhado cônico, olhando pela parte de baixo, está invisível." — o cone era uma casca só de fora. Agora a telha tem
       * espessura: um cone interno (forro de madeira, faces para dentro) 3,5 cm abaixo e um anel fechando a borda de baixo. */
      const ri = Math.max(0.02, R - et), hi = Math.max(0.02, H * ri / R), forro = K.madeira(0x9a6a3c).clone ? K.madeira(0x9a6a3c).clone() : K.madeira(0x9a6a3c);
      forro.side = T.BackSide; P.add(new T.ConeGeometry(ri, hi, 32, 1, true), forro, 0, hi / 2, 0, {});
      P.add(new T.RingGeometry(ri, R, 32, 1), K.madeira(0x8a5a33), 0, 0.0005, 0, { rx: Math.PI / 2 });
      P.add(new T.TorusGeometry(R - 0.05, 0.03, 8, 32), mad, 0, 0.04, 0, { rx: Math.PI / 2 });   /* frechal por DENTRO (não encosta na telha) */
      P.esfera(0.06, 0, H + 0.02, 0, cap); return;
    }
    const ef = et / 2 + 0.003;   /* o pano fica 3 mm acima do plano dos oitões: sem faces coincidentes (era o z-fighting) */
    if (s.umaAgua) {
      /* alta em −z, baixa em +z; o beiral só desce (+b na ponta baixa) */
      const a = Math.atan2(H, D), Ls = Math.hypot(H, D), L = Ls + b;
      P.caixa(W + 2 * b, et, L, 0, H / 2 - Math.sin(a) * b / 2 + Math.cos(a) * ef, Math.cos(a) * b / 2 + Math.sin(a) * ef, tel, { rx: a, tinta: true, semArred: true });
      [-1, 1].forEach((k) => { const tri = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(D / 2, H)]); P.extrudar(tri, 0.03, k * (W / 2 - 0.015), 0, 0, mad, { ry: Math.PI / 2 }); });   /* oitões (triângulo retângulo; a ponta alta vai para −z) */
      P.caixa(W - 0.06, 0.08, 0.06, 0, H - 0.09 * Math.tan(a) - 0.045, -D / 2 + 0.03, mad, { semArred: true });   /* terça alta, por baixo do pano */
      /* [361ª] "o sarrafo da parte da frente ainda está aparecendo sobre a telha. Posicione-o mais para dentro da estrutura de modo que não apareça
         sobre a telha e fique em baixo dela." — na ponta baixa o pano está a poucos milímetros do chão do telhado; o frechal (6 cm de altura) ficava
         rente à borda e furava a telha. Agora ele entra até onde o pano passa 1 cm acima do topo dele. */
      const hf = 0.06, zFr = Math.max(-D / 2 + 0.1, D / 2 - (hf + 0.01) * D / Math.max(0.05, H) - 0.025);
      P.caixa(W - 0.06, hf, 0.05, 0, hf / 2, zFr, mad, { semArred: true });                                 /* frechal da ponta baixa, por baixo do pano */
      return;
    }
    /* 2 águas: os panos apoiam nos oitões e se encontram na cumeeira; capa da cumeeira por cima; terça por baixo */
    const a = Math.atan2(H, D / 2), L = Math.hypot(H, D / 2) + b;
    [-1, 1].forEach((k) => P.caixa(W + 2 * b, et, L, 0, H / 2 - Math.sin(a) * b / 2 + Math.cos(a) * ef, k * (D / 4 + Math.cos(a) * b / 2 + Math.sin(a) * ef), tel, { rx: k * a, tinta: true, semArred: true }));
    P.cilDeitado(0.07, W + 2 * b + 0.02, 'x', 0, H + et, 0, cap, { seg: 12 });                                                     /* cumeeira (capa) */
    P.caixa(W - 0.06, 0.08, 0.06, 0, H - 0.03 * Math.tan(a) - 0.045, 0, mad, { semArred: true });                                 /* terça da cumeeira, por baixo */
    [-1, 1].forEach((k) => { const tri = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(0, H)]); P.extrudar(tri, 0.03, k * (W / 2 - 0.015), 0, 0, mad, { ry: Math.PI / 2 }); });   /* oitões dentro da projeção */
  }
  function telhado() {
    const d = OD() && OD().REG['casa-robo-telhado']; if (!d) return false; if (d._t360) return true; d._t360 = true;
    d.rotulo = 'Telhado avulso (1 água, 2 águas, cônico)';
    const M = d.modelos;
    if (M.duas_aguas) { M.duas_aguas.rotulo = 'Telhado de 2 águas — telhas cerâmicas, oitões e cumeeira'; M.duas_aguas.build = (P, c) => telhadoBuild(P, c, {}); }
    if (M.uma_agua) { M.uma_agua.rotulo = 'Telhado de 1 água (meia-água) — telhas cerâmicas'; M.uma_agua.build = (P, c) => telhadoBuild(P, c, { umaAgua: true }); }
    if (M.conico) { M.conico.rotulo = 'Telhado cônico de telhas (coreto, torre)'; M.conico.build = (P, c) => telhadoBuild(P, c, { cone: true }); }
    try { if (window.Icons && Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS['casa-robo-telhado']) Icons.MAP_OBJECT_EXTRAS['casa-robo-telhado'].label = d.rotulo; if (window.Icons && Icons.LIBRARY && Icons.LIBRARY['casa-robo-telhado']) Icons.LIBRARY['casa-robo-telhado'].label = d.rotulo; } catch (e) { /* ignora */ }
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('casa-robo-telhado', 'estrutura'); } catch (e) { /* ignora */ }
    /* 2D: as águas */
    const OT = window.ObjectTypes; if (OT && OT.get) { const t = OT.get('casa-robo-telhado') || {}; t.matchesDraw2D = (o) => o.tipo === 'casa-robo-telhado'; t.draw2D = (R, ctx, o, box, sc, sw) => desenhar2D(ctx, o, box, sw); if (!OT.get('casa-robo-telhado')) OT.register('casa-robo-telhado', t); if (OT._neg2D) OT._neg2D.clear(); }
    return true;
  }
  function seta(ctx, x0, y0, x1, y1, s) { const a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - s * Math.cos(a - 0.45), y1 - s * Math.sin(a - 0.45)); ctx.lineTo(x1 - s * Math.cos(a + 0.45), y1 - s * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); }
  function desenhar2D(ctx, o, box, sw) {
    const w = box.w, h = box.h, mod = o.modelo || 'duas_aguas', s = Math.max(5, Math.min(14, Math.min(w, h) * 0.12));
    ctx.save(); ctx.fillStyle = 'rgba(164,83,62,.30)'; ctx.strokeStyle = 'rgba(122,53,36,.95)'; ctx.lineWidth = Math.max(1, sw * 0.8);
    if (mod === 'conico') { const r = Math.min(w, h) / 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(122,53,36,.95)'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; seta(ctx, Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, s); } ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.fill(); ctx.restore(); return; }
    ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = 'rgba(122,53,36,.95)';
    if (mod === 'uma_agua') { ctx.lineWidth = Math.max(2, sw * 1.6); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.stroke(); ctx.lineWidth = Math.max(1, sw * 0.8); [-0.25, 0.25].forEach((f) => seta(ctx, f * w, -h * 0.3, f * w, h * 0.35, s)); }
    else { ctx.setLineDash([6, 3]); ctx.lineWidth = Math.max(1.5, sw * 1.2); ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = Math.max(1, sw * 0.8); [-0.25, 0.25].forEach((f) => { seta(ctx, f * w, -h * 0.08, f * w, -h * 0.42, s); seta(ctx, f * w, h * 0.08, f * w, h * 0.42, s); }); }
    ctx.restore();
  }

  (function tentar(n) { const r = [patamar(), escada(), peitoril(), tesoura(), telhado()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { vigaBotoes(); } catch (e) { /* ignora */ } }, 500);
  window.Estrutura360 = { umaAgua, telhadoBuild, desenhar2D };
})();
