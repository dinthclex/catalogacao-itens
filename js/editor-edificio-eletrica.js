/* =====================================================================================================================
 * js/editor-edificio-eletrica.js — [341ª rodada, 11/11/2026] SISTEMA ELÉTRICO POR ANDAR NO EDITOR DE PRÉDIOS (window.EdificioEletrica341)
 *
 * Pedido (verbatim): "No editor de prédio, deve haver o sistema elétrico de cada andar: fios, luminárias, interruptores (qual tecla acende qual
 * grupo de luminárias), disjuntores, quadro e tomadas."
 *
 * Gerado junto com o prédio (js/editor-edificio-if.js › "Gerar"), por andar, em uma pasta "elétrica" dentro da pasta do andar:
 *   • QUADRO de distribuição (QD-1, QD-2…) no corredor (ponta esquerda, direita ou meio), com a lista de DISJUNTORES gravada nele
 *     (obj.eletrica341.disjuntores): geral, DR 30 mA das tomadas e um disjuntor por circuito — iluminação 10 A (cabo 1,5 mm²), tomadas 20 A
 *     (cabo 2,5 mm²); cada circuito com as salas que atende, a carga (VA) e a corrente. Ideia da NBR 5410 (circuitos separados de iluminação e
 *     de tomadas, DR nas tomadas, seção mínima 1,5 mm² para luz e 2,5 mm² para tomadas).
 *   • LUMINÁRIAS em grade em cada sala (espaçamento máximo escolhido), paralelas à fachada, no teto (ou sob o forro).
 *   • INTERRUPTOR ao lado da porta, por dentro, a 1,10 m: uma TECLA por fileira de luminárias (a fileira da janela, a do meio, a do corredor —
 *     até 3 teclas; "uma tecla" acende tudo). Cada luminária guarda a sua tecla/grupo e o interruptor guarda, por tecla, quais luminárias acende
 *     (obj.eletrica341.teclas) — aparece na janela de propriedades do objeto (aba de dados) e pode ser usado por scripts.
 *   • TOMADAS 2P+T no perímetro de cada sala (espaçamento escolhido, longe da porta), baixas (0,30 m) ou médias (1,10 m); banheiro: uma média.
 *   • FIOS: eletrodutos no teto — tronco ao longo do corredor saindo do quadro, ramal até cada sala, ao longo de cada fileira de luminárias,
 *     descida até o interruptor; das tomadas, a volta pelo perímetro a 0,30 m e a subida até o teto (o nome diz os cabos de cada trecho).
 * Opções na seção "⚡ Elétrica" do editor (e por andar: ligar/desligar a elétrica daquele andar). Medidas em metros; marcas fictícias.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ELE_PADRAO = { ativo: true, quadro: 'esquerda', tensao: 220, luminaria: 'tubular', espLum: 2.5, teclas: 'fileira', espTom: 3, alturaTom: 'baixa', eletrodutos: true, andaresSem: [] };
  const LUM = { tubular: { rot: 'Calha tubular LED 2 × 18 W (1,20 m)', w: 1.2, d: 0.16, h: 0.09, va: 40 }, painel: { rot: 'Painel LED 60 × 60 (40 W)', w: 0.62, d: 0.62, h: 0.04, va: 45 }, plafon: { rot: 'Plafon LED redondo (24 W)', w: 0.3, d: 0.3, h: 0.05, va: 26 } };
  const r3 = (v) => +(+v).toFixed(3);
  const PADRAO_DISJ = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125, 150, 175, 200, 225, 250];

  /* tipo "tomada" (não havia no catálogo): perfil de caixa + ícone */
  function registrarTomada() {
    try { if (typeof OBJECT3D_PROFILES !== 'undefined' && !OBJECT3D_PROFILES.tomada) OBJECT3D_PROFILES.tomada = { shape: 'box', w: 0.08, d: 0.03, h: 0.12, y0: 0.3, color: 0xf4f4f2 }; } catch (e) { /* ignora */ }
    try { if (typeof MAP_OBJECT_EXTRAS !== 'undefined' && !MAP_OBJECT_EXTRAS.tomada && typeof _iconSvg === 'function') MAP_OBJECT_EXTRAS.tomada = { label: 'Tomada (2P+T)', svg: _iconSvg('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="12" r="4.2"/><circle cx="10.4" cy="11.2" r=".8"/><circle cx="13.6" cy="11.2" r=".8"/><circle cx="12" cy="13.8" r=".8"/>') }; } catch (e) { /* ignora */ }
    try { if (window.ObjectTypes && ObjectTypes.register && !(ObjectTypes.get && ObjectTypes.get('tomada'))) ObjectTypes.register('tomada', { matchesMesh3D(obj, perfil) { return obj.tipo === 'tomada' && perfil.shape === 'box'; }, buildMesh3D(engine, obj, perfil, baseY, wf, cw) { engine._buildGenericCatalogMesh(obj, perfil, baseY, wf, cw); } }); } catch (e) { /* ignora */ }
  }
  registrarTomada(); document.addEventListener('DOMContentLoaded', registrarTomada);

  /** gera a elétrica de todos os andares (ctx do editor; ctx.salas341 e ctx.andares341 preenchidos na geração das salas) */
  function gerar(ctx) {
    const p = ctx.p, E = Object.assign({}, ELE_PADRAO, p.ele || {}); if (!E.ativo) return null;
    const lum = LUM[E.luminaria] || LUM.tubular, V = +E.tensao === 127 ? 127 : 220, esp = ctx.esp, H = ctx.H, laje = ctx.laje, nA = ctx.nA;
    const forroUlt = !!(p.det && p.det.forro && p.det.telhado), sem = new Set((E.andaresSem || []).map(Number)), resumo = [];
    for (let k = 0; k < nA; k++) {
      if (sem.has(k)) continue;
      const A = (ctx.andares341 || [])[k]; if (!A) continue;
      const g = ctx.nomeNivel(k), G = g + '/elétrica', z = k * H, zt = z + H - laje, teto = (k === nA - 1 && forroUlt) ? zt - 1.03 : zt;
      const lQ = ctx.cam(G, 'quadro'), lL = ctx.cam(G, 'luminárias'), lI = ctx.cam(G, 'interruptores'), lT = ctx.cam(G, 'tomadas'), lE = E.eletrodutos ? ctx.cam(G, 'eletrodutos (fios)') : null;
      const vMid = (A.vC0 + A.vC1) / 2, uQ = E.quadro === 'direita' ? A.uR1 - 0.7 : E.quadro === 'meio' ? (A.uR0 + A.uR1) / 2 : A.uR0 + 0.7, nomeQD = 'QD-' + (k + 1);
      const duto = (u1, v1, u2, v2, elev, nome, extra) => { if (!lE) return; const du = u2 - u1, dv = v2 - v1, L = Math.hypot(du, dv); if (L < 0.05) return; ctx.obj(lE, 'eletroduto', (u1 + u2) / 2, (v1 + v2) / 2, 0.025, L, 0.025, elev, Math.atan2(du, dv), Object.assign({ nome, cor: '#5b6470' }, extra || {})); };
      const desce = (u, v, y0, y1, nome, extra) => { if (!lE || y1 - y0 < 0.05) return; ctx.obj(lE, 'eletroduto', u, v, 0.025, 0.025, y1 - y0, y0, 0, Object.assign({ nome, cor: '#5b6470' }, extra || {})); };
      const salas = (ctx.salas341 || []).filter((s) => s.k === k);
      const ilum = [], tug = [];   /* cargas por sala → circuitos */
      salas.forEach((s, si) => {
        const rot = s.rot + ' ' + s.ld + (s.i + 1), ehBanh = /^banheiro/.test(s.tipo), ehEsc = s.tipo === 'escada';
        const u1 = s.u1 + esp / 2, u2 = s.u2 - esp / 2, vF = s.ld === 'A' ? s.va + esp / 2 : s.vb - esp / 2, vC = s.ld === 'A' ? s.vb - esp / 2 : s.va + esp / 2;   /* vF = lado da fachada; vC = lado do corredor */
        const du = u2 - u1, dvT = Math.abs(vC - vF); if (du < 0.8 || dvT < 0.8) return;
        /* luminárias em grade (fileiras paralelas à fachada, numeradas da janela para o corredor) */
        const nU = Math.max(1, Math.ceil(du / E.espLum)), nV = Math.max(1, Math.ceil(dvT / E.espLum)), sg = vC > vF ? 1 : -1;
        const fileiras = [];
        for (let j = 0; j < nV; j++) {
          const v = vF + sg * dvT * (j + 0.5) / nV, ids = [];
          for (let i = 0; i < nU; i++) { const u = u1 + du * (i + 0.5) / nU; const o = ctx.obj(lL, 'luminaria', u, v, lum.w, lum.d, lum.h, teto - lum.h - 0.01, 0, { nome: 'Luminária — ' + rot + ' (fileira ' + (j + 1) + ')', cor: '#f2f3f5', eletrica341: { quadro: nomeQD, sala: rot, fileira: j + 1 } }); ids.push(o); }
          fileiras.push({ v, objs: ids });
          duto(u1 + du * 0.5 / nU, v, u1 + du * (nU - 0.5) / nU, v, teto - 0.03, 'Eletroduto (luminárias, ' + rot + ', fileira ' + (j + 1) + ') — 2 × 1,5 mm² + retorno');
        }
        /* teclas: uma por fileira (até 3: junto à janela, meio, corredor) ou uma só */
        const nT = E.teclas === 'uma' ? 1 : Math.min(3, fileiras.length), grupos = Array.from({ length: nT }, () => []);
        fileiras.forEach((f, j) => { const t = nT === 1 ? 0 : Math.min(nT - 1, Math.floor(j * nT / fileiras.length)); grupos[t].push(f); });
        const nomeGrupo = (t) => nT === 1 ? 'todas as luminárias' : nT === 2 ? (t === 0 ? 'fileira(s) da janela' : 'fileira(s) do corredor') : ['fileira da janela', 'fileira do meio', 'fileira do corredor'][t];
        /* interruptor ao lado da porta (por dentro, do lado da sala que fica mais longe da ponta) */
        const lado = s.portaU + s.portaL / 2 + 0.2 < u2 - 0.15 ? 1 : -1, uI = s.portaU + lado * (s.portaL / 2 + 0.15), vI = vC + (vF - vC > 0 ? 1 : -1) * 0.025;
        const teclas = grupos.map((gs, t) => ({ tecla: t + 1, grupo: nomeGrupo(t), luminarias: [].concat(...gs.map((f) => f.objs.map((o) => o.id))) }));
        const intr = ctx.obj(lI, 'interruptor', uI, vI, 0.04 + 0.03 * nT, 0.04, 0.12, z + 1.04, vF > vC ? 0 : Math.PI, { nome: 'Interruptor ' + nT + ' tecla' + (nT > 1 ? 's' : '') + ' — ' + rot, cor: '#eef0f2', eletrica341: { quadro: nomeQD, sala: rot, teclas } });
        grupos.forEach((gs, t) => gs.forEach((f) => f.objs.forEach((o) => { o.eletrica341.tecla = t + 1; o.eletrica341.grupo = nomeGrupo(t); o.eletrica341.interruptor = intr.id; o.nome += ' · tecla ' + (t + 1); })));
        /* ramal do corredor até a sala, e descida até o interruptor */
        duto(uI, vMid, uI, fileiras[fileiras.length - 1].v, teto - 0.03, 'Eletroduto (ramal ' + rot + ') — iluminação e retornos');
        duto(uI, fileiras[fileiras.length - 1].v, u1 + du * 0.5 / nU, fileiras[fileiras.length - 1].v, teto - 0.03, 'Eletroduto (ramal ' + rot + ')');
        desce(uI, vI, z + 1.16, teto - 0.03, 'Eletroduto (descida do interruptor, ' + rot + ') — ' + (nT + 1) + ' fios');
        const nLum = fileiras.reduce((n, f) => n + f.objs.length, 0);
        ilum.push({ sala: rot, va: nLum * lum.va, pontos: nLum, intr });
        if (ehEsc) return;
        /* tomadas: perímetro (fachada, pontas e corredor, fora da porta), a cada espTom; banheiro: uma média perto da porta */
        const yT = E.alturaTom === 'media' || ehBanh ? 1.04 : 0.24, tomadas = [];
        const addT = (u, v, ang, parede) => tomadas.push(ctx.obj(lT, 'tomada', u, v, 0.08, 0.03, 0.12, z + yT, ang, { nome: 'Tomada 2P+T 10 A — ' + rot + ' (' + parede + ')', cor: '#f4f4f2', eletrica341: { quadro: nomeQD, sala: rot } }));
        if (ehBanh) addT(uI + lado * 0.5, vI, vF > vC ? 0 : Math.PI, 'junto à porta');
        else {
          const passos = (L) => { const n = Math.max(1, Math.floor((L - 0.6) / E.espTom) + 1), out = []; for (let i = 0; i < n; i++) out.push(n === 1 ? L / 2 : 0.3 + (L - 0.6) * i / (n - 1)); return out; };
          passos(du).forEach((t) => addT(u1 + t, vF + sg * 0.02, vF > vC ? Math.PI : 0, 'fachada'));
          passos(dvT).forEach((t) => { addT(u1 + 0.02, vF + sg * t, -Math.PI / 2, 'ponta'); addT(u2 - 0.02, vF + sg * t, Math.PI / 2, 'ponta'); });
          passos(du).forEach((t) => { const u = u1 + t; if (Math.abs(u - s.portaU) < s.portaL / 2 + 0.35 || Math.abs(u - uI) < 0.25) return; addT(u, vC - sg * 0.02, vF > vC ? 0 : Math.PI, 'corredor'); });
          /* volta pelo perímetro a 0,30 m e subida até o teto no canto do corredor */
          const yD = z + yT + 0.14; duto(u1 + 0.05, vF + sg * 0.05, u2 - 0.05, vF + sg * 0.05, yD, 'Eletroduto (tomadas, ' + rot + ', fachada) — 3 × 2,5 mm² (F, N, T)');
          duto(u1 + 0.05, vF + sg * 0.05, u1 + 0.05, vC - sg * 0.05, yD, 'Eletroduto (tomadas, ' + rot + ', ponta) — 3 × 2,5 mm²');
          duto(u2 - 0.05, vF + sg * 0.05, u2 - 0.05, vC - sg * 0.05, yD, 'Eletroduto (tomadas, ' + rot + ', ponta) — 3 × 2,5 mm²');
          desce(u1 + 0.05, vC - sg * 0.05, yD, teto - 0.03, 'Eletroduto (subida das tomadas, ' + rot + ') — 3 × 2,5 mm²');
        }
        tug.push({ sala: rot, va: tomadas.length * 100, pontos: tomadas.length, objs: tomadas });
      });
      /* tronco no corredor (do quadro às pontas atendidas) e subida do quadro */
      const us = (ctx.salas341 || []).filter((s) => s.k === k).map((s) => s.portaU);
      if (us.length) { const ua = Math.min(uQ, ...us) - 0.3, ub = Math.max(uQ, ...us) + 0.3; duto(Math.max(A.uR0 + 0.2, ua), vMid, Math.min(A.uR1 - 0.2, ub), vMid, teto - 0.03, 'Eletroduto (tronco do corredor, ' + g + ') — circuitos de ' + nomeQD); }
      /* circuitos: iluminação até 1 270 VA (127 V) / 2 200 VA (220 V) por circuito; tomadas idem e até 10 pontos */
      const limVA = V === 127 ? 1270 : 2200, circ = [];
      const agrupar = (lista, tipo, maxPts) => { let cur = null; lista.forEach((x) => { if (!cur || cur.va + x.va > limVA || cur.pontos + x.pontos > maxPts) { cur = { id: 'C' + (circ.length + 1), tipo, salas: [], va: 0, pontos: 0 }; circ.push(cur); } cur.salas.push(x.sala); cur.va += x.va; cur.pontos += x.pontos; x.circ = cur.id; }); };
      agrupar(ilum, 'iluminação', 40); agrupar(tug, 'tomadas', 10);
      ilum.forEach((x) => { const t = x.intr; if (t) t.eletrica341.circuito = x.circ; });
      ctx.out.objects.forEach((o) => { const e = o.eletrica341; if (!e || e.quadro !== nomeQD || e.circuito) return; const l = (o.tipo === 'tomada' ? tug : ilum).find((x) => x.sala === e.sala); if (l) e.circuito = l.circ; });
      const disj = circ.map((c) => { const I = c.va / V, In = c.tipo === 'iluminação' ? 10 : 20; return { id: c.id, rotulo: (c.tipo === 'iluminação' ? 'Iluminação' : 'Tomadas') + ' — ' + c.salas.join(', '), tipo: c.tipo, In, curva: c.tipo === 'iluminação' ? 'B' : 'C', polos: 1, cabo: c.tipo === 'iluminação' ? '1,5 mm²' : '2,5 mm²', cargaVA: Math.round(c.va), corrente: +I.toFixed(1), pontos: c.pontos, dr: c.tipo === 'tomadas' }; });
      const totVA = circ.reduce((n, c) => n + c.va, 0), Ig = totVA * 0.8 / V, Ing = PADRAO_DISJ.find((x) => x >= Ig * 1.25) || 250;
      disj.unshift({ id: 'DG', rotulo: 'Geral do ' + nomeQD, tipo: 'geral', In: Math.max(40, Ing), curva: 'C', polos: V === 127 ? 2 : 3, cargaVA: Math.round(totVA), corrente: +(totVA / V).toFixed(1) }, { id: 'DR', rotulo: 'DR 30 mA (circuitos de tomadas)', tipo: 'dr', In: Math.max(40, Ing), sensibilidade: '30 mA', polos: 2 });
      const quadro = ctx.obj(lQ, 'disjuntor', uQ, A.vC0 + esp / 2 + 0.06, 0.45, 0.1, 0.6, z + 1.2, Math.PI, { nome: nomeQD + ' — quadro de distribuição (' + g + ', ' + circ.length + ' circuitos)', cor: '#d9dde2', eletrica341: { quadro: nomeQD, tensao: V, disjuntores: disj, totalVA: Math.round(totVA) } });
      desce(uQ, A.vC0 + esp / 2 + 0.06, z + 1.8, teto - 0.03, 'Eletroduto (saída do ' + nomeQD + ')');
      resumo.push({ k, nome: g, quadro: nomeQD, quadroId: quadro.id, circuitos: disj, luminarias: ilum.reduce((n, x) => n + x.pontos, 0), tomadas: tug.reduce((n, x) => n + x.pontos, 0), interruptores: ilum.length, totalVA: Math.round(totVA) });
    }
    ctx.out.eletrica341 = resumo;
    return resumo;
  }

  /** seção do formulário do editor */
  function secaoHtml(st, H) {
    const E = Object.assign({}, ELE_PADRAO, st.ele || {}), sem = new Set((E.andaresSem || []).map(Number));
    const sl = (k, rot, lista, val, tit) => '<label class="eCampo" title="' + H.esc(tit || '') + '"><span>' + rot + '</span><select data-ele="' + k + '">' + H.selO(lista, String(val)) + '</select></label>';
    const nc = (k, rot, val, tit) => '<label class="eCampo" title="' + H.esc(tit || '') + '"><span>' + rot + '</span><input type="text" inputmode="decimal" data-ele="' + k + '" value="' + H.esc(String(val).replace('.', ',')) + '"></label>';
    const cb = (k, rot, val, tit) => '<label class="eChk" title="' + H.esc(tit || '') + '"><input type="checkbox" data-ele="' + k + '"' + (val ? ' checked' : '') + '> ' + rot + '</label>';
    let andares = ''; for (let k = st.andares - 1; k >= 0; k--) andares += '<label class="eChk"><input type="checkbox" data-ele-andar="' + k + '"' + (sem.has(k) ? '' : ' checked') + '> ' + H.nomeNivel(k) + '</label>';
    return H.secao('ele', '⚡ Elétrica (por andar)', '<div class="eDica">Por andar: quadro de distribuição com os disjuntores, luminárias em grade, interruptor ao lado da porta (cada tecla acende uma fileira), tomadas no perímetro e os eletrodutos (fios) no teto. Fica em "&lt;andar&gt; › elétrica".</div>'
      + '<div class="eLinha">' + cb('ativo', 'Gerar a elétrica', E.ativo) + cb('eletrodutos', 'Eletrodutos (fios)', E.eletrodutos, 'Tronco no corredor, ramais, fileiras de luminárias, descidas e a volta das tomadas') + '</div>'
      + '<div class="eLinha"><span class="eDica">andares:</span>' + andares + '</div>'
      + sl('quadro', 'Quadro (QD) no corredor', [['esquerda', 'Na ponta esquerda'], ['meio', 'No meio'], ['direita', 'Na ponta direita']], E.quadro)
      + sl('tensao', 'Tensão dos circuitos', [['127', '127 V (fase-neutro)'], ['220', '220 V']], E.tensao, 'Limite por circuito: 1 270 VA em 127 V, 2 200 VA em 220 V')
      + sl('luminaria', 'Luminária', Object.keys(LUM).map((k) => [k, LUM[k].rot]), E.luminaria)
      + nc('espLum', 'Espaçamento máx. das luminárias (m)', E.espLum, 'Distância máxima entre luminárias (a grade de cada sala sai disso)')
      + sl('teclas', 'Teclas do interruptor', [['fileira', 'Uma tecla por fileira (até 3)'], ['uma', 'Uma tecla acende tudo']], E.teclas, 'Fileiras paralelas à janela: a da janela, a do meio e a do corredor')
      + nc('espTom', 'Tomadas: uma a cada (m)', E.espTom, 'Perímetro das salas (longe da porta)')
      + sl('alturaTom', 'Altura das tomadas', [['baixa', 'Baixa (0,30 m)'], ['media', 'Média (1,10 m)']], E.alturaTom)
      + '<div class="eEleResumo" data-ele-resumo style="font-size:12px;line-height:1.45;margin-top:6px"></div>');
  }
  /** resumo (quadro de cargas) do último prédio gerado na prévia */
  function resumoHtml(r, esc) {
    if (!r || !r.length) return '<span class="eDica">Sem elétrica (desligada).</span>';
    return r.map((a) => '<details><summary><b>' + esc(a.nome) + '</b> — ' + esc(a.quadro) + ': ' + a.circuitos.length + ' disjuntores, ' + a.luminarias + ' luminárias, ' + a.interruptores + ' interruptores, ' + a.tomadas + ' tomadas, ' + (a.totalVA / 1000).toFixed(1).replace('.', ',') + ' kVA</summary>'
      + '<table style="width:100%;border-collapse:collapse;font-size:11px"><tr><th style="text-align:left">Disj.</th><th style="text-align:left">Circuito</th><th>A</th><th>Cabo</th><th>VA</th></tr>'
      + a.circuitos.map((c) => '<tr><td>' + esc(c.id) + '</td><td>' + esc(c.rotulo) + '</td><td style="text-align:center">' + c.In + (c.curva ? ' ' + c.curva : '') + '</td><td style="text-align:center">' + esc(c.cabo || (c.sensibilidade || '')) + '</td><td style="text-align:right">' + (c.cargaVA != null ? c.cargaVA : '') + '</td></tr>').join('') + '</table></details>').join('');
  }
  window.EdificioEletrica341 = { ELE_PADRAO, LUM, gerar, secaoHtml, resumoHtml, registrarTomada };
})();
