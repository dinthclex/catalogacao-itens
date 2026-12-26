/* =====================================================================================================================
 * js/objetos/radio-estudo-3em1.js — [314ª rodada, 31/10/2026] RÁDIO: MODELOS NOVOS (DE MESA AM/FM, 3 EM 1 COM CD E FITA, RÁDIO-CD PORTÁTIL)
 * E O MODO ESTUDO "COMO FUNCIONA" (super-heteródino, AM × FM, CD e fita)
 *
 * Pedido verbatim: "rádio (apenas o aparelho, outro modelo com tocador de fita e CD tudo em um como os disponíveis no mercado)" e "Para o objeto
 * rádio e para o objeto cinematógrafo, deve ter o mesmo processo de pesquisa, documentação e apresentação detalhada com componentes, peças
 * encaixes, funcionalmente."
 *
 *  • Modelos novos no tipo existente 'radio-receptor' (js/objetos/od-telecom.js — que já sintoniza as emissoras do mapa): rádio de mesa AM/FM
 *    (só o aparelho), MICRO SYSTEM 3 em 1 (rádio + toca-fitas + CD, com duas caixas de som), rádio-CD-cassete portátil ("boombox").
 *    Painel (3 em 1/boombox): fonte RÁDIO / CD / FITA e faixa; a gaveta do CD e a porta da fita abrem (E nelas); o visor mostra a fonte.
 *  • 🔬 Modo estudo (📖 Documentação, painel e apresentação › 🔬 Por dentro): o rádio aberto funcionando — antena, sintonizador (bobina +
 *    capacitor variável), oscilador local e misturador, frequência intermediária (455 kHz em AM, 10,7 MHz em FM), detector, amplificador e
 *    alto-falante, com o dial, as ondas (portadora, AM, FM) e o espectro; abas do CD (laser de 780 nm lendo os "pits") e da fita (cabeçote
 *    magnético a 4,76 cm/s); roteiro guiado com voz.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function visor(K, chave, txt, lig) { return lig ? K.textura('visor314_' + chave + txt, (g, w, h) => { g.fillStyle = '#0b1f17'; g.fillRect(0, 0, w, h); g.fillStyle = '#5eead4'; g.font = 'bold ' + Math.round(h * 0.55) + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 256, 64, { emissive: 0x0f766e, emissiveIntensity: 0.6 }) : K.plastico(0x0b1215, 0.3); }
  const textoVisor = (o) => { const r = o.receptor || {}, f = o.fonte314 || 'radio'; if (f === 'cd') return 'CD  ' + String(o.faixa314 || 1).padStart(2, '0') + '  0:42'; if (f === 'fita') return 'TAPE  ▶ A'; return r.estacao && r.estacao.freq ? (r.estacao.freq > 50 ? 'FM ' + (+r.estacao.freq).toFixed(1) : 'AM ' + r.estacao.freq) : 'FM  98.5'; };
  function mesa(P, c) {
    const { K, obj } = c, lig = !!(obj && obj.receptor && obj.receptor.ligado);
    P.caixa(0.32, 0.14, 0.14, 0, 0.07, 0, K.plastico(0x7c5a3a, 0.5), { r: 0.012 });
    P.caixa(0.15, 0.11, 0.004, -0.07, 0.07, 0.071, K.tecido(0x2f2a26));
    P.caixa(0.12, 0.035, 0.004, 0.085, 0.1, 0.071, K.plastico(0xfef3c7, 0.4));
    P.sub(0.085, 0.1, 0.075, { parte: 'ponteiro' }, (Q) => Q.caixa(0.002, 0.03, 0.002, 0, 0, 0, K.pintado(0xdc2626)));
    [0.05, 0.12].forEach((x) => P.cil(0.015, 0.015, 0.014, x, 0.04, 0.076, K.plastico(0x1f2937, 0.4), { rx: Math.PI / 2, seg: 18 }));
    P.caixa(0.06, 0.012, 0.01, 0.085, 0.145, 0, K.plastico(0x1f2937, 0.4));   /* chave AM/FM */
    P.cil(0.0025, 0.0025, 0.35, -0.13, 0.3, -0.05, K.cromo(), { rz: 0.35, seg: 6 });   /* antena telescópica (FM) */
    P.sub(0.13, 0.12, 0.072, { parte: 'luz' }, (Q) => Q.cil(0.003, 0.003, 0.002, 0, 0, 0, K.emissor(0xef4444, 1.6), { rx: Math.PI / 2, seg: 8 }));
    if (!lig) { /* luz apagada é controlada pelo laço do od-telecom (parte 'luz') */ }
  }
  function tres(P, c, s) {
    const { K, obj } = c, lig = !!(obj && obj.receptor && obj.receptor.ligado), pr = K.plastico(0x1c1c1e, 0.35), prata = K.metal(0xb8bdc4, 0.3);
    const W = s.W, H = s.H, D = s.D, cx = s.boom ? 0 : 0;
    /* unidade central */
    P.caixa(W, H, D, cx, H / 2, 0, s.boom ? K.plastico(0x2b2d31, 0.4) : prata, { r: 0.01 });
    if (s.boom) { P.caixa(W * 0.9, 0.025, 0.03, 0, H + 0.03, 0, pr); [-1, 1].forEach((k) => P.caixa(0.02, 0.04, 0.03, k * W * 0.42, H + 0.012, 0, pr)); }   /* alça */
    /* visor */
    P.caixa(W * 0.42, H * 0.12, 0.003, 0, H * 0.82, D / 2 + 0.002, visor(K, s.boom ? 'b' : 't', obj ? textoVisor(obj) : 'FM 98.5', lig), { semArred: true });
    P.sub(W * 0.3, H * 0.82, D / 2 + 0.004, { parte: 'luz' }, (Q) => Q.cil(0.003, 0.003, 0.002, 0, 0, 0, K.emissor(0x22c55e, 1.6), { rx: Math.PI / 2, seg: 8 }));
    P.sub(-W * 0.3, H * 0.82, D / 2 + 0.003, { parte: 'ponteiro' }, (Q) => Q.caixa(0.002, 0.012, 0.002, 0, 0, 0, K.pintado(0xdc2626)));
    /* CD: gaveta (micro system) ou tampa por cima (boombox) */
    if (s.boom) P.sub(0, H + 0.002, -D * 0.1, { parte: 'cd', movel: { chave: 'cd', tipo: 'porta', eixo: 'x', angulo: -1.4, rotulos: ['abrir a tampa do CD', 'fechar a tampa do CD'] } }, (Q) => { Q.cil(0.075, 0.075, 0.006, 0, 0, 0.075, pr, { seg: 32 }); Q.cil(0.06, 0.06, 0.001, 0, 0.0035, 0.075, K.vidro(0x94a3b8, 0.4), { seg: 32 }); });
    else P.sub(0, H * 0.62, D / 2 - 0.02, { parte: 'cd', movel: { chave: 'cd', curso: [0, 0, 0.13], suave: true, rotulos: ['abrir a gaveta do CD', 'fechar a gaveta do CD'] } }, (Q) => { Q.caixa(W * 0.72, 0.012, 0.15, 0, 0, -0.06, pr); Q.cil(0.06, 0.06, 0.0012, 0, 0.007, -0.06, K.metal(0xe5e7eb, 0.15), { seg: 32 }); Q.caixa(W * 0.72, 0.016, 0.004, 0, 0, 0.014, prata); });
    /* toca-fitas: porta basculante com janela */
    P.sub(s.boom ? -W * 0.18 : 0, s.boom ? H * 0.35 : H * 0.36, D / 2 + 0.002, { parte: 'fita', movel: { chave: 'fita', tipo: 'porta', eixo: 'x', angulo: -0.5, rotulos: ['abrir o toca-fitas', 'fechar o toca-fitas'] } }, (Q) => { Q.caixa(0.115, 0.07, 0.004, 0, 0, 0, pr); Q.caixa(0.075, 0.025, 0.001, 0, 0.006, 0.0025, K.vidro(0x64748b)); });
    ['⏮', '▶', '⏭', '⏹', '⏺', '⏏'].forEach((r, i) => P.caixa(0.014, 0.008, 0.008, (s.boom ? -W * 0.18 : 0) - 0.045 + i * 0.018, (s.boom ? H * 0.35 : H * 0.36) - 0.052, D / 2 + 0.004, i === 4 ? K.plastico(0xb91c1c, 0.4) : K.metal(0xc0c5cb, 0.3)));
    /* botão de volume e sintonia */
    [[W * 0.36, H * 0.4], [W * 0.36, H * 0.18]].forEach(([x, y]) => P.cil(0.018, 0.018, 0.012, s.boom ? W * 0.12 : x, y, D / 2 + 0.006, K.metal(0x9ca3af, 0.3), { rx: Math.PI / 2, seg: 20 }));
    /* alto-falantes: caixas separadas (micro system) ou embutidos (boombox) */
    const falante = (Q, R) => { Q.cil(R, R, 0.006, 0, 0, 0, K.tecido(0x18181b), { rx: Math.PI / 2, seg: 28 }); Q.cil(R * 0.3, R * 0.3, 0.008, 0, 0, 0.003, K.plastico(0x0a0a0a, 0.6), { rx: Math.PI / 2, seg: 18 }); };
    if (s.boom) [-1, 1].forEach((k) => P.sub(k * W * 0.35, H * 0.45, D / 2 + 0.003, {}, (Q) => falante(Q, H * 0.28)));
    else [-1, 1].forEach((k) => { const x = k * (W / 2 + 0.03 + 0.09); P.caixa(0.17, 0.26, 0.2, x, 0.13, -0.01, K.madeira(0x3b2a1e), { r: 0.006 }); P.sub(x, 0.16, 0.091, {}, (Q) => falante(Q, 0.06)); P.sub(x, 0.06, 0.091, {}, (Q) => falante(Q, 0.025)); P.tubo([[x - k * 0.085, 0.03, -0.1], [k * W / 2, 0.02, -0.1]], 0.0015, K.plastico(0x111111, 0.6), { cabo: 1 }); });
  }
  (function modelos() {
    const d = OD.REG['radio-receptor']; if (!d) { setTimeout(modelos, 700); return; } if (d.modelos.mesa_amfm) return;
    d.modelos.mesa_amfm = { rotulo: 'Rádio de mesa AM/FM (só o aparelho) 32 × 14 × 14 cm', info: 'E liga/troca de estação (emissoras do mapa).', w: 0.32, d: 0.14, h: 0.14, build: (P, c) => mesa(P, c) };
    d.modelos.tres_em_um = { rotulo: 'Micro system 3 em 1: rádio AM/FM + toca-fitas + CD, com 2 caixas de som', info: 'Painel: fonte rádio/CD/fita. E na gaveta do CD ou na porta da fita abre e fecha.', w: 0.62, d: 0.24, h: 0.26, build: (P, c) => tres(P, c, { W: 0.24, H: 0.22, D: 0.24 }) };
    d.modelos.radio_cd_portatil = { rotulo: 'Rádio-CD-cassete portátil ("boombox") 48 × 26 × 22 cm', w: 0.48, d: 0.22, h: 0.3, build: (P, c) => tres(P, c, { W: 0.48, H: 0.24, D: 0.22, boom: true }) };
    /* painel: fonte (rádio/CD/fita) para os modelos com toca-fitas e CD */
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (/^(tres_em_um|radio_cd_portatil)$/.test(obj.modelo || '') ? '<div class="map-panel-section"><div class="map-panel-section-title">💿 Fonte</div><label class="map-panel-field"><span>Tocar</span><select id="r3-fonte">' + [['radio', '📻 Rádio'], ['cd', '💿 CD'], ['fita', '📼 Fita cassete']].map(([k, r]) => '<option value="' + k + '"' + ((obj.fonte314 || 'radio') === k ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><label class="map-panel-field"><span>Faixa do CD</span><input type="number" id="r3-faixa" min="1" max="99" value="' + (obj.faixa314 || 1) + '"></label></div>' : '') + '<div class="map-panel-section"><button type="button" class="btn secondary sm" id="r3-estudo">🔬 Como funciona o rádio</button></div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const f = panel.querySelector('#r3-fonte'); if (f) f.addEventListener('change', () => salvar({ fonte314: f.value })); const n = panel.querySelector('#r3-faixa'); if (n) n.addEventListener('change', () => salvar({ faixa314: Math.max(1, Math.min(99, +n.value || 1)) })); const e = panel.querySelector('#r3-estudo'); if (e) e.addEventListener('click', () => estudo({})); };
  })();

  /* ═════════ MODO ESTUDO ═════════ */
  const ROT = [
    { p: 'antena', t: 'A antena capta ao mesmo tempo as ondas de todas as emissoras: tensões minúsculas, de microvolts, em milhares de frequências.' },
    { p: 'sintonia', t: 'O sintonizador é uma bobina e um capacitor variável. Girando o botão, o capacitor muda e o circuito ressoa numa só frequência: a da emissora escolhida.' },
    { p: 'oscilador', t: 'No rádio super-heteródino, um oscilador local gera uma frequência que anda junto com a sintonia. O misturador combina as duas e sempre sobra a mesma diferença: a frequência intermediária.' },
    { p: 'fi', t: 'A frequência intermediária é fixa: 455 quilohertz no AM e 10,7 megahertz no FM. Como não muda, os filtros e amplificadores dela podem ser muito seletivos e fortes.' },
    { p: 'detector', t: 'O detector tira o som de dentro da onda. No AM, o som está na altura, a amplitude, e um diodo segue o contorno. No FM, o som está na variação da frequência.' },
    { p: 'audio', t: 'O amplificador de áudio aumenta o sinal e o alto-falante, com a bobina móvel e o ímã, empurra o ar: é o som que você ouve.' },
    { p: 'cd', t: 'No CD, um laser infravermelho de 780 nanômetros lê pequenas covas, os pits, numa trilha em espiral de seis quilômetros, de dentro para fora, a cerca de um metro e trinta por segundo.' },
    { p: 'fita', t: 'Na fita cassete, o som está gravado como magnetismo. A fita passa pelo cabeçote a 4,76 centímetros por segundo, puxada pelo cabrestante e pelo rolete de pressão.' },
  ];
  function falar(txt, on) { try { if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = speechSynthesis.getVoices().find((x) => /^pt/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }
  const EMIS = { am: [[580, 'Rádio Serra'], [740, 'Vale AM'], [1020, 'Capital'], [1290, 'Litoral'], [1530, 'Norte AM']], fm: [[89.3, 'Clássica'], [94.1, 'Cidade FM'], [98.5, 'Mix'], [102.7, 'Notícias'], [106.3, 'Jovem']] };

  /* ═════════ [315ª] RÁDIOS DE VERDADE + CHIADO ═════════
     Pedido verbatim: "Sobre a documentação explicativa de funcionamento do objeto rádio, ao variar o sintonizador deve ser possível sintonizar
     as rádios de verdade, caso o dispositivo que tiver rodando o app tenha esta capacidade. Rádios locais devem estar disponíveis. Chiado e
     ruído característicos enquanto se sintoniza e movimenta o sintonizador devem estar presentes."
     O navegador não acessa o sintonizador de FM do aparelho (não existe API para isso); "de verdade" = as transmissões das emissoras pela
     internet (as mesmas que estão no ar), pelo diretório aberto Radio Browser (radio-browser.info, com CORS). Com a internet disponível:
       • LOCAIS: 📍 "perto de mim" (localização do navegador, com permissão) ou a UF escolhida; ordenadas pela distância/popularidade;
       • cada emissora vai para o dial pela frequência do nome ("98,5 FM", "1020 AM"); as sem frequência ficam nos espaços livres (marcadas ◌);
       • o áudio entra conforme a sintonia chega na emissora; entre emissoras, o CHIADO (ruído branco filtrado, gerado pelo Web Audio) e,
         enquanto o botão gira, estalos e assobios de batimento; a lista fica guardada 24 h (funciona offline o que já veio).
     Sem internet ou sem permissão, continua com as emissoras fictícias da explicação. */
  const UFS = [['', 'Brasil (todas)'], ['Acre', 'AC'], ['Alagoas', 'AL'], ['Amapá', 'AP'], ['Amazonas', 'AM'], ['Bahia', 'BA'], ['Ceará', 'CE'], ['Distrito Federal', 'DF'], ['Espírito Santo', 'ES'], ['Goiás', 'GO'], ['Maranhão', 'MA'], ['Mato Grosso', 'MT'], ['Mato Grosso do Sul', 'MS'], ['Minas Gerais', 'MG'], ['Pará', 'PA'], ['Paraíba', 'PB'], ['Paraná', 'PR'], ['Pernambuco', 'PE'], ['Piauí', 'PI'], ['Rio de Janeiro', 'RJ'], ['Rio Grande do Norte', 'RN'], ['Rio Grande do Sul', 'RS'], ['Rondônia', 'RO'], ['Roraima', 'RR'], ['Santa Catarina', 'SC'], ['São Paulo', 'SP'], ['Sergipe', 'SE'], ['Tocantins', 'TO']];
  const SERV = ['de1.api.radio-browser.info', 'de2.api.radio-browser.info', 'nl1.api.radio-browser.info', 'at1.api.radio-browser.info', 'fi1.api.radio-browser.info'];
  const LSR = 'radioReal315';
  const lsLer = () => { try { return JSON.parse(localStorage.getItem(LSR) || '{}') || {}; } catch (e) { return {}; } };
  const lsGravar = (v) => { try { localStorage.setItem(LSR, JSON.stringify(v)); } catch (e) { /* ignora */ } };
  async function api(caminho) {
    let ult = null;
    for (const sv of SERV.slice().sort(() => Math.random() - 0.5)) {
      try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000); const r = await fetch('https://' + sv + caminho, { signal: ctl.signal, headers: { Accept: 'application/json' } }); clearTimeout(t); if (r.ok) return await r.json(); ult = new Error('HTTP ' + r.status); } catch (e) { ult = e; }
    }
    throw ult || new Error('sem resposta');
  }
  /** frequência no nome/etiquetas: FM 87,5–108 MHz ou AM 530–1700 kHz */
  function freqDe(e) {
    const t = ((e.name || '') + ' ' + (e.tags || '')).replace(/,/g, '.');
    let m = t.match(/(?:^|[^\d])((?:8[7-9]|9\d|10[0-8])\.\d)(?!\d)/); if (m) return { banda: 'fm', f: +m[1] };
    m = t.match(/(?:^|[^\d])((?:8[7-9]|9\d|10[0-8]))\s*(?:fm|mhz)/i); if (m) return { banda: 'fm', f: +m[1] };
    m = t.match(/(?:^|[^\d])(\d{3,4})\s*(?:am|khz|om)\b/i); if (m && +m[1] >= 530 && +m[1] <= 1700) return { banda: 'am', f: +m[1] };
    return null;
  }
  const distKm = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  /** lista no dial: [{ fr, n, url, inet (sem frequência), km }] por banda */
  function montarDial(lista) {
    const out = { fm: [], am: [] }, usados = { fm: new Set(), am: new Set() }, sem = [];
    lista.forEach((e) => { const url = (e.url_resolved || e.url || '').trim(); if (!url || !/^https?:/i.test(url)) return; const q = freqDe(e), it = { n: (e.name || 'Emissora').trim().slice(0, 40), url, km: e._km, uf: e.state || '' };
      if (q) { const k = q.banda === 'fm' ? q.f.toFixed(1) : String(q.f); if (usados[q.banda].has(k)) return; usados[q.banda].add(k); out[q.banda].push(Object.assign(it, { fr: q.f })); } else sem.push(it); });
    /* sem frequência no nome: espaços livres do FM, a cada 0,4 MHz (marcadas como internet) */
    let fr = 87.9; sem.slice(0, 40).forEach((it) => { while (fr < 108 && out.fm.some((x) => Math.abs(x.fr - fr) < 0.3)) fr += 0.2; if (fr <= 107.9) { out.fm.push(Object.assign(it, { fr: +fr.toFixed(1), inet: true })); fr += 0.4; } });
    out.fm.sort((a, b) => a.fr - b.fr); out.am.sort((a, b) => a.fr - b.fr);
    return out;
  }
  async function carregarReais(opc) {
    const ls = lsLer(), chave = opc.geo ? 'geo:' + opc.geo.map((v) => v.toFixed(1)).join(',') : 'uf:' + (opc.uf || '');
    if (ls.cache && ls.cache.chave === chave && Date.now() - ls.cache.em < 864e5) return ls.cache.lista;
    let lista = [];
    if (opc.geo) {
      try { lista = await api('/json/stations/search?geo_lat=' + opc.geo[0] + '&geo_long=' + opc.geo[1] + '&geo_distance=150000&hidebroken=true&order=clickcount&reverse=true&limit=200'); } catch (e) { lista = []; }
      if (!lista.length) { const todas = await api('/json/stations/search?countrycode=BR&has_geo_info=true&hidebroken=true&order=clickcount&reverse=true&limit=1500'); lista = todas.filter((e) => e.geo_lat != null && e.geo_long != null); }
      lista.forEach((e) => { if (e.geo_lat != null && e.geo_long != null) e._km = distKm(opc.geo[0], opc.geo[1], +e.geo_lat, +e.geo_long); });
      lista = lista.filter((e) => e._km == null || e._km < 250).sort((a, b) => (a._km || 999) - (b._km || 999)).slice(0, 160);
    } else lista = await api('/json/stations/search?countrycode=BR' + (opc.uf ? '&state=' + encodeURIComponent(opc.uf) : '') + '&hidebroken=true&order=clickcount&reverse=true&limit=200');
    const enxuta = lista.map((e) => ({ name: e.name, url_resolved: e.url_resolved, url: e.url, tags: e.tags, state: e.state, _km: e._km }));
    ls.cache = { chave, em: Date.now(), lista: enxuta }; lsGravar(ls);
    return enxuta;
  }
  /** chiado: ruído branco filtrado + estalos ao girar; o áudio da emissora entra pela sintonia */
  function criarSom() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const ac = new AC(), n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.6;
    const hs = ac.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 5000; hs.gain.value = 6;
    const gChiado = ac.createGain(); gChiado.gain.value = 0;
    const osc = ac.createOscillator(), gAss = ac.createGain(); osc.type = 'sine'; osc.frequency.value = 800; gAss.gain.value = 0; osc.connect(gAss); gAss.connect(ac.destination); osc.start();   /* assobio de batimento entre emissoras */
    src.connect(bp); bp.connect(hs); hs.connect(gChiado); gChiado.connect(ac.destination); src.start();
    const audio = document.createElement('audio'); audio.preload = 'none'; audio.crossOrigin = null;   /* [323ª] não "new Audio()": o three.js (lib/three.global.js) cria um Audio global (de áudio 3D) que esconde o do navegador depois que o 3D abre — o chiado e as rádios de verdade falhavam com "reading 'context'" */
    /* [325ª] "Os controles acabam não funcionando quando o botão 'Rádios de verdade (pela internet)' está desativado." — sem as rádios
       da internet não havia som nenhum (só o desenho mudava). Agora as emissoras fictícias da explicação também "tocam": uma melodia
       sintetizada por emissora (escala pentatônica), que some no chiado conforme a sintonia sai dela */
    const prog = ac.createOscillator(), prog2 = ac.createOscillator(), gProg = ac.createGain(), lpP = ac.createBiquadFilter(); prog.type = 'triangle'; prog2.type = 'sine'; gProg.gain.value = 0; lpP.type = 'lowpass'; lpP.frequency.value = 4000;
    prog.connect(lpP); prog2.connect(lpP); lpP.connect(gProg); gProg.connect(ac.destination); prog.start(); prog2.start();
    return { ac, gChiado, gAss, osc, audio, prog, prog2, gProg, lpP, nota: -1, url: null, giro: 0, parar() { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) { /* ignora */ } try { ac.close(); } catch (e) { /* ignora */ } } };
  }

  let J = null;
  function estudo(opc) {
    const o = opc || {}; if (J) { J._parar(); J.remove(); J = null; }
    if (!document.getElementById('rad314-css')) { const s = document.createElement('style'); s.id = 'rad314-css'; s.textContent = '.radE{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10500;width:min(1180px,97vw);max-height:94vh;overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui}.radE .cab{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #334155;cursor:move}.radE .cab b{flex:1}.radE canvas{display:block;width:100%;background:#020617}.radE .ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:8px 12px}.radE .txt{padding:6px 14px 12px;line-height:1.5}.radE .txt h4{margin:8px 0 4px}.radE .rot{background:#1e293b;border-radius:8px;padding:8px 12px;margin:0 12px 10px}.radE .rot[hidden]{display:none}.radE button,.radE select{font:inherit;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer}.radE .abas button.on{background:#2563eb;color:#fff}.radE [data-g="fita"] button.on{background:#2563eb;color:#fff;border-color:#60a5fa}.radE .ctl[hidden]{display:none}.radE .ctl.abas{border-bottom:1px solid #1e293b;padding-top:4px}.radE .ctl+.ctl{padding-top:2px}.radE .palco{position:relative}.radE .ctl label{display:inline-flex;gap:4px;align-items:center}'; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'radE'; J = el;
    /* [323ª] "O controle de velocidade deve servir para todas as abas, as abas devem ficar encima (assim com na televisão) e as opções logo abaixo
       (assim como na televisão)." — abas no alto; 1ª linha: velocidade (para todas as abas); depois as opções da aba; o desenho; o texto. */
    el.innerHTML = '<div class="cab"><b>📻 Rádio — como funciona</b><button data-a="rot">▶ Roteiro guiado</button><label><input type="checkbox" data-a="voz"' + (o.voz ? ' checked' : '') + '> voz</label><button data-a="x">✕</button></div>'
      + '<div class="ctl abas"><button data-aba="radio" class="on">📻 O rádio por dentro</button><button data-aba="ondas">〰️ AM × FM</button><button data-aba="cd">💿 CD / DVD / Blu-ray</button><button data-aba="fita">📼 Fita cassete</button></div>'
      + '<div class="ctl"><label title="1× = tempo real; à esquerda, câmera lenta (até 1/10 000×)">Velocidade <input type="range" data-a="vel" min="-4" max="0" step="0.05" value="-1" style="width:180px"> <span data-v="vel"></span></label><button data-a="pausa" title="Pausar/continuar">⏸</button><span data-v="aba" style="opacity:.75"></span></div>'
      + '<div class="ctl" data-g="radio"><label>Faixa <select data-a="banda"><option value="fm">FM 88–108 MHz</option><option value="am">AM 530–1700 kHz</option></select></label><button data-a="ant" title="Estação anterior (gira o sintonizador, com o chiado)">⏮</button><label>Sintonia <input type="range" min="0" max="1000" value="520" data-a="sint" style="width:260px"></label><button data-a="prox" title="Próxima estação (gira o sintonizador, com o chiado)">⏭</button><span data-v="f"></span></div>'
      + '<div class="ctl" data-g="radio" data-real><label><input type="checkbox" data-a="real"> 📡 Rádios de verdade (pela internet)</label><label>Local <select data-a="uf">' + UFS.map(([v, r]) => '<option value="' + v + '">' + r + '</option>').join('') + '</select></label><button data-a="perto" title="Usa a localização do aparelho (ou, se ela não vier, a aproximada pela rede) para listar as emissoras perto de você">📍 Perto de mim</button><label>Volume <input type="range" min="0" max="100" value="80" data-a="vol" style="width:90px"></label><span data-v="real" style="opacity:.8"></span></div>'
      + '<div class="ctl" data-g="cd" hidden><label>Mídia <select data-a="midia">' + (window.RadioMidias ? Object.entries(RadioMidias.MIDIAS).map(([k, m]) => '<option value="' + k + '">' + m.nome + '</option>').join('') : '') + '</select></label><label>Tipo <select data-a="tipo">' + (window.RadioMidias ? Object.entries(RadioMidias.TIPOS).map(([k, t]) => '<option value="' + k + '">' + t + '</option>').join('') : '') + '</select></label><label>Ação <select data-a="acao"><option value="ler">ler (reproduzir)</option><option value="gravar">gravar</option></select></label><label>Vista <select data-a="vista"><option value="2d">2D</option><option value="3d">3D</option></select></label><label title="Do disco inteiro (120 mm) até os pits (nanômetros)">Ampliação <input type="range" data-a="zoom" min="0" max="5.4" step="0.01" value="0" style="width:180px"> <span data-v="zoom">1×</span></label><label title="Posição do cabeçote (carrinho óptico) em mm do centro do disco: do começo da trilha (dentro) até a borda. Também: clique/arraste no disco (no 3D, clique no disco ou Shift+arraste)">Posição do cabeçote <input type="range" data-a="raio" min="23" max="58" step="0.1" value="23" style="width:140px"> <span data-v="raio">23 mm</span></label><button data-a="batida" title="Simula uma batida no aparelho: o disco balança girando, com o som; o servo de foco sobe e desce a lente para acompanhar">💥 Batida</button><span data-v3d></span></div>'
      + '<div class="ctl" data-g="fita" hidden><label>Fita <select data-a="fitaT"><option value="c60">C60</option><option value="c90" selected>C90</option><option value="c120">C120</option></select></label><label>Tipo <select data-a="fitaTipo"><option value="I">I (óxido de ferro)</option><option value="II">II (cromo)</option><option value="IV">IV (metal)</option></select></label><label>Lado <select data-a="lado"><option>A</option><option>B</option></select></label><button data-a="fm-play" title="Tocar: o cabrestante puxa a fita a 4,76 cm/s">▶ Tocar</button><button data-a="fm-gravar" title="Gravar: apaga e grava">⏺ Gravar</button><button data-a="fm-parado" title="Parar">⏹ Parar</button><button data-a="fm-ff" title="Avanço rápido (o rolo da direita puxa)">⏩</button><button data-a="fm-rew" title="Rebobinar até o começo (o rolo da esquerda puxa; para sozinho no início)">⏪ Rebobinar</button><span data-v="fitaSt" style="opacity:.8"></span><label>Vista <select data-a="vistaF"><option value="2d">2D</option><option value="3d">3D</option></select></label></div>'
      + '<div class="palco"><canvas width="920" height="420"></canvas></div><div class="rot" data-rot hidden></div><div class="txt" data-txt></div>';
    document.body.appendChild(el);
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    const TXT = {
      radio: '<h4>O receptor super-heteródino (Armstrong, 1918)</h4><p><b>Antena</b> → <b>sintonizador</b> (bobina + capacitor variável: f = 1 / 2π√LC) → <b>misturador</b> com o <b>oscilador local</b> (que acompanha a sintonia) → <b>frequência intermediária</b> fixa (AM 455 kHz; FM 10,7 MHz), filtrada e amplificada → <b>detector</b> (AM: diodo + capacitor seguem o envelope; FM: discriminador/relação ou PLL) → <b>amplificador de áudio</b> → <b>alto-falante</b> (bobina móvel no campo do ímã). O CAG (controle automático de ganho) evita que uma emissora forte "estoure".</p><p>Os rádios valvulados usavam válvulas (conversora, FI, detectora/pré, saída e retificadora); os portáteis, transistores; os atuais, um único chip com sintonia digital (PLL) e o visor.</p>',
      ondas: '<h4>AM e FM</h4><p><b>AM</b> (modulação em amplitude, 530–1700 kHz no Brasil, canais de 10 kHz): a altura da portadora segue o som. Ondas médias contornam a Terra e, à noite, refletem na ionosfera — alcance de centenas de km, mas com chiado (ruído também é variação de amplitude).</p><p><b>FM</b> (modulação em frequência, 88–108 MHz, canais de 200 kHz, desvio de ±75 kHz): a frequência da portadora varia com o som e a altura fica constante — som de alta fidelidade e estéreo (sub-portadora de 38 kHz e piloto de 19 kHz), alcance de linha de visada (~50–100 km). Desde 2013 o AM brasileiro migra para a faixa estendida de FM (76–88 MHz).</p>',
      cd: '<h4>CD (Compact Disc, Philips e Sony, 1982)</h4><p>Disco de policarbonato de 120 mm com uma camada refletora de alumínio. A música é gravada em <b>pits</b> (covas) de 0,5 µm de largura numa trilha em espiral de passo 1,6 µm e ~5,7 km, lida de DENTRO para FORA pelo laser de <b>780 nm</b> a velocidade linear constante (1,2–1,4 m/s: o disco gira de ~500 a ~200 rpm). A borda pit/plano reflete menos luz: são os "1"; amostragem 44,1 kHz, 16 bits, estéreo; correção de erros CIRC. Até 74–80 min.</p><p>No micro system, a <b>gaveta</b> leva o disco ao prato; o carrinho óptico (lente com bobinas de foco e trilha) anda no trilho.</p>',
      fita: '<h4>Fita cassete (Philips, 1963)</h4><p>Fita de poliéster com óxido de ferro (tipo I), cromo (II) ou metal (IV), 3,81 mm de largura, a <b>4,76 cm/s</b>. O <b>cabrestante</b> (eixo girando a velocidade constante) e o <b>rolete de pressão</b> puxam a fita; o <b>cabeçote</b> de gravação/reprodução (um eletroímã com uma fenda finíssima) lê ou grava o campo magnético; o cabeçote de apagamento vem antes. A gravação usa uma <b>polarização</b> de alta frequência (~100 kHz). Duas faixas estéreo por lado: vira-se a fita para o lado B.</p>',
    };
    /* [323ª] textos novos do CD/DVD/BD (tipos e gravação) e da fita (rolos e cabeçote) */
    TXT.cd += '<h4>O leitor por dentro</h4><p>No 3D: o <b>motor do prato</b> (sem escovas, 9 bobinas e rotor externo) gira o disco preso pelo <b>grampo magnético</b>; a <b>unidade óptica</b> corre em duas guias, levada pela <b>cremalheira dentada</b> e pelas <b>engrenagens</b> do motor do carrinho; dentro dela, o diodo laser → grade de difração (3 feixes: o central lê, os laterais dão o erro de trilha) → divisor de feixe → colimadora → espelho de 45° → <b>lente objetiva</b> no <b>atuador</b> (bobina de foco e de trilha entre ímãs N/S, presa por 4 fios que também levam a corrente). A luz que volta vai ao <b>fotodiodo de 4 quadrantes</b>: a soma é o sinal RF (os bits); a diferença entre as diagonais (A+C − B+D, com a lente cilíndrica do método astigmático) é o <b>erro de foco</b>. O <b>flat cable</b> leva tudo à placa (DSP/decodificador, driver, amplificador de RF). <b>💥 Batida</b>: o disco balança; o servo de foco sobe e desce a lente (centenas de vezes por segundo, no real) para manter o ponto na camada — o FE volta a zero. O risquinho vermelho no disco é só uma <b>marca de referência</b> para ver o giro (não é uma peça).</p>';
    TXT.cd += '<h4>Sincronia</h4><p>O disco gira a velocidade LINEAR constante (CLV): perto do centro, ~500 rpm; na borda, ~200 rpm no CD. O carrinho do laser anda uma trilha (1,6 µm) por volta. No 2D, o que passa sob o ponto do laser é exatamente o que aparece no <b>sinal do fotodiodo</b> (claro no land — a luz volta —, escuro no pit — a profundidade de ¼ do comprimento de onda faz a luz refletida no fundo e na borda se anular) e nos <b>bits</b>: cada borda pit↔land é um "1"; o comprimento entre bordas (3 a 11 períodos T no CD) dá os "0". Use a <b>Ampliação</b> (até ~250 mil×) para descer do disco inteiro até os pits e a <b>Velocidade</b> para ver bit a bit.</p><p><b>DVD</b>: laser vermelho de 650 nm e lente de NA 0,6 → ponto menor, trilha de 0,74 µm, pits de 0,4 µm: 4,7 GB por camada (duas camadas: a de cima é semitransparente). <b>Blu-ray</b>: laser azul-violeta de 405 nm, NA 0,85, cobertura de só 0,1 mm, trilha de 0,32 µm: 25 GB por camada.</p>';
    const TXT_CD_TIPO = {
      rom: '<h4>Prensado (somente leitura)</h4><p>Fabricado por <b>injeção</b>: um molde (o "stamper", de níquel, feito a partir de um original gravado a laser em vidro) prensa os pits no policarbonato derretido; depois vem a camada de alumínio (por vaporização), a laca e o rótulo. Os pits são relevo físico — não dá para mudar.</p>',
      r: '<h4>Gravável uma vez (CD-R / DVD-R / BD-R)</h4><p>Entre o policarbonato e a camada refletora (prata ou ouro) há uma camada de <b>corante orgânico</b> (cianina, ftalocianina ou azo — por isso a cor azulada, verde ou dourada). O disco já vem com um <b>sulco-guia em espiral</b> que ondula levemente ("wobble", 22,05 kHz no CD) — o gravador lê essa ondulação para saber a velocidade e o endereço (ATIP).</p>',
      rw: '<h4>Regravável (CD-RW / DVD-RW / BD-RE)</h4><p>A camada de gravação é uma <b>liga de mudança de fase</b> (AgInSbTe ou GeSbTe) entre duas camadas dielétricas. No estado <b>cristalino</b> ela reflete bem (como um land); no <b>amorfo</b>, reflete menos (como um pit). A refletividade é menor que a de um CD prensado (~20 % × 70 %), por isso aparelhos muito antigos não liam CD-RW.</p>',
    };
    const TXT_GRAVAR = {
      r: '<h4>Gravando (−R)</h4><p>O laser sobe de ~0,7 mW (leitura) para <b>~20 mW</b> (mais nas velocidades altas) em <b>pulsos</b> calculados para cada comprimento de marca (a "estratégia de escrita"). No foco, o corante absorve a luz, passa de ~250 °C e se <b>decompõe</b>: fica mais escuro e deforma o policarbonato — a <b>marca</b> reflete menos, como um pit. Os espaços sem pulso ficam como lands. Uma vez queimado, não volta: por isso "grava uma vez".</p>',
      rw: '<h4>Gravando (−RW)</h4><p>Três potências: <b>escrita</b> (~12–14 mW) funde a liga acima de ~600 °C e o resfriamento é tão rápido que ela endurece <b>amorfa</b> (a marca); <b>apagamento</b> (~5–7 mW) aquece a ~200 °C por mais tempo e ela <b>recristaliza</b> (vira land de novo — é assim que regrava por cima); <b>leitura</b> (~0,7 mW) não muda nada. A liga aguenta ~1 000 regravações.</p>',
    };
    TXT.fita += '<h4>Os rolos e o cabeçote</h4><p>O raio de cada rolo é calculado pela fita enrolada nele: r = √(r_cubo² + comprimento × espessura / π) — com o cubo de 11 mm, uma C90 (135 m de fita de 12 µm) vai de 11 mm a ~24 mm. O <b>cabrestante</b> puxa a fita a 4,76 cm/s constantes; por isso o rolo que recolhe gira <b>mais devagar</b> à medida que enche (ω = v / r) e o que alimenta, mais depressa. No avanço/rebobinamento o rolete se afasta e os rolos são puxados direto pelo motor (~9× mais rápido).</p><p><b>Cabeçote de gravação/reprodução</b>: um <b>núcleo em anel</b> de material magnético macio (permalloy ou ferrite) com uma <b>bobina</b> e um corte finíssimo — o <b>entreferro</b>, de ~1 µm — virado para a fita. Gravando, a corrente da bobina (o áudio somado a uma <b>polarização de ~100 kHz</b>, que deixa a gravação linear) faz o campo sair pelo entreferro e magnetizar as partículas da fita. Tocando, os pequenos ímãs da fita passando pelo entreferro fazem o fluxo no núcleo variar e induzem uma tensão de milivolts na bobina — o som. O <b>cabeçote de apagamento</b>, antes, apaga com um campo forte de alta frequência. A <b>almofada de feltro</b> com a mola (na própria fita) aperta a fita contra o cabeçote.</p>';
    const txt = el.querySelector('[data-txt]'), aba = (k) => { el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); Estudo320.guardarAba(txt, k, () => { txt.innerHTML = TXT[k]; }); st.aba = k; el.querySelectorAll('[data-g]').forEach((r) => { r.hidden = !(r.dataset.g === k || (r.dataset.g === 'radio' && (k === 'radio' || k === 'ondas'))); }); if (st._abrir3D) st._abrir3D(); if (st._textoCd) st._textoCd(); const vI = el.querySelector('[data-a="vel"]'); if (vI) { vI.min = k === 'cd' ? -9 : -4; vI.title = k === 'cd' ? '1× = tempo real; até 1/1 000 000 000× (bit a bit sendo lido ou gravado)' : '1× = tempo real; à esquerda, câmera lenta'; if (+vI.value < +vI.min) { vI.value = vI.min; vI.oninput && vI.oninput(); } } };
    /* [324ª] "Todas as opções devem ter 'title' explicando de forma resumida" — dicas curtas para os controles que ainda não tinham */
    const TIT324 = { rot: 'Passeio narrado pelas partes, passo a passo', voz: 'Ler os textos em voz alta (síntese de voz do navegador)', x: 'Fechar o estudo', banda: 'AM (ondas médias, amplitude) ou FM (frequência modulada, 88–108 MHz)', sint: 'Girar o dial: muda a frequência que o oscilador local seleciona', prox: 'Pular para a próxima estação', ant: 'Voltar para a estação anterior', real: 'Usar estações de verdade (lista pública) em vez das fictícias', uf: 'Estado das estações reais', perto: 'Escolher as estações mais próximas (pede a localização ao navegador)', vol: 'Volume do som do rádio', pausa: 'Pausar/continuar a animação', midia: 'Qual mídia óptica: CD, DVD ou Blu-ray (muda laser, passo da trilha e tamanho dos pits)', tipo: 'Prensado (pits de fábrica), gravável uma vez (corante) ou regravável (liga de mudança de fase)', acao: 'Ler (o laser só ilumina) ou gravar (o laser esquenta e marca)', vista: '2D esquemático ou 3D com câmera livre', zoom: 'Do disco inteiro até os pits', fitaT: 'Duração da fita: muda o comprimento e a espessura (C60, C90, C120)', fitaTipo: 'Tipo de óxido: I (ferro), II (cromo), IV (metal) — muda o chiado e o brilho', lado: 'Lado A ou B (a fita vira; os carretéis trocam de papel)', 'fm-play': 'Tocar: o cabrestante puxa a fita a 4,76 cm/s', 'fm-gravar': 'Gravar: a cabeça de apagamento limpa antes da de gravação', 'fm-ff': 'Avançar rápido: o carretel da direita puxa direto (bem mais rápido)', 'fm-rew': 'Rebobinar: o carretel da esquerda puxa direto', vistaF: '2D esquemático ou 3D com câmera livre' };
    const st = { banda: 'fm', sint: 0.52, lento: 10, vel: 0.1, t: 0, midia: 'cd74', tipo: 'rom', gravar: false, vistaCd: '2d', zoom: 1, fita: 'c90', tipoFita: 'I', lado: 'A', modo: 'play', vistaF: '2d', pos: 0, alvoSint: null, m3: null, aba: 'radio', voz: !!o.voz, dest: null, tRot: 0, real: null, som: null, vol: 0.8, girando: 0 }; el._st = st; el.querySelectorAll('[data-a]').forEach((c) => { const k = c.dataset.a, alvo = c.closest('label') || c; if (TIT324[k] && !alvo.title) alvo.title = TIT324[k]; });
    { /* [315ª] rádios de verdade */
      const ls = lsLer(), uf = el.querySelector('[data-a="uf"]'), info = el.querySelector('[data-v="real"]'), ck = el.querySelector('[data-a="real"]');
      if (ls.uf != null) uf.value = ls.uf;
      const carregar = async (opc) => {
        info.textContent = '⏳ buscando emissoras…';
        try { const lista = await carregarReais(opc); st.real = montarDial(lista); info.textContent = '✔ ' + (st.real.fm.length + st.real.am.length) + ' emissoras' + (opc.geo ? ' perto de você' : opc.uf ? ' de ' + opc.uf : ' do Brasil') + ' — gire a sintonia';
          if (!st.real[st.banda].length && st.real[st.banda === 'fm' ? 'am' : 'fm'].length) { st.banda = st.banda === 'fm' ? 'am' : 'fm'; el.querySelector('[data-a="banda"]').value = st.banda; } }
        catch (e) { st.real = null; info.textContent = '⚠️ sem acesso ao diretório de rádios (internet?) — usando as emissoras da explicação'; }
      };
      const ligar = async () => { if (!st.som) st.som = criarSom(); if (st.som && st.som.ac.state === 'suspended') try { await st.som.ac.resume(); } catch (e) { /* ignora */ } const l = lsLer(); await carregar(l.geo ? { geo: l.geo } : { uf: uf.value }); };
      ck.onchange = async () => { const l = lsLer(); l.ligado = ck.checked; lsGravar(l); if (ck.checked) await ligar(); else { st.real = null; if (st.som) { try { st.som.audio.pause(); } catch (e) { /* ignora */ } st.som.url = null; } info.textContent = 'emissoras da explicação (sem internet)'; } };
      uf.onchange = async () => { const l = lsLer(); l.uf = uf.value; delete l.geo; lsGravar(l); if (ck.checked) await carregar({ uf: uf.value }); };
      /* [323ª] "Mesmo com a localização ativada, fica a mensagem '📍 pedindo a localização…' e não sai disso": o pedido podia ficar sem
         resposta (sem aviso de permissão — comum por file:/// —, ou o serviço de localização do sistema demorando) e o tempo-limite do
         navegador só conta depois da permissão. Agora: confere a permissão antes, um vigia de 9 s e, sem resposta ou sem permissão, a
         localização APROXIMADA PELA REDE (ipwho.is, pelo endereço de internet — nível de cidade); se nada der, pede a UF. */
      el.querySelector('[data-a="perto"]').onclick = async () => {
        const usar = async (lat, lon, origem) => { const l = lsLer(); l.geo = [lat, lon]; l.ligado = true; lsGravar(l); ck.checked = true; if (!st.som) st.som = criarSom(); try { st.som && await st.som.ac.resume(); } catch (e) { /* ignora */ } info.textContent = '📍 ' + origem + ' — buscando emissoras…'; await carregar({ geo: l.geo }); };
        const porRede = async (motivo) => {
          info.textContent = '📍 ' + motivo + ' — tentando a localização aproximada pela rede…';
          for (const u of ['https://get.geojs.io/v1/ip/geo.json', 'https://ipwho.is/?fields=success,latitude,longitude,city,region']) {   /* GeoJS e ipwho.is: gratuitos, sem chave, com CORS */
            try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000); const r = await fetch(u, { signal: ctl.signal }); clearTimeout(t); const j = await r.json(); if (j && j.success !== false && j.latitude != null && isFinite(+j.latitude)) { await usar(+j.latitude, +j.longitude, 'aproximada pela rede' + (j.city ? ' (' + j.city + (j.region ? ', ' + j.region : '') + ')' : '')); return; } } catch (e) { /* tenta o próximo */ }
          }
          info.textContent = '⚠️ ' + motivo + '. Escolha a UF na lista ao lado.';
        };
        if (!navigator.geolocation) { await porRede('este navegador não informa a localização'); return; }
        try { if (navigator.permissions && navigator.permissions.query) { const ps = await navigator.permissions.query({ name: 'geolocation' }); if (ps.state === 'denied') { await porRede('a localização está bloqueada para esta página (cadeado/ícone na barra de endereço)'); return; } } } catch (e) { /* sem a API de permissões */ }
        info.textContent = '📍 pedindo a localização…'; let feito = false;
        const vigia = setTimeout(() => { if (feito) return; feito = true; porRede('o navegador não respondeu à localização' + (location.protocol === 'file:' ? ' (aberto por file:///)' : '')); }, 9000);
        try {
          navigator.geolocation.getCurrentPosition(async (p) => { if (feito) return; feito = true; clearTimeout(vigia); await usar(p.coords.latitude, p.coords.longitude, 'localização do aparelho'); },
            (er) => { if (feito) return; feito = true; clearTimeout(vigia); porRede(er && er.code === 1 ? 'localização negada' : 'localização indisponível agora'); }, { timeout: 8000, maximumAge: 6e5, enableHighAccuracy: false });
        } catch (e) { feito = true; clearTimeout(vigia); porRede('a localização falhou'); }
      };
      el.querySelector('[data-a="vol"]').oninput = (e) => { st.vol = +e.target.value / 100; };
      /* [325ª] "E acaba ficando os dois sons ao mesmo tempo." — o rádio do cenário (estações de verdade, 323ª) continuava tocando junto com o
         estudo: com o estudo aberto, os rádios do cenário ficam mudos (voltam ao fechar). "No modo estudo deve aparecer a rádio que está
         tocando no momento" — a linha abaixo mostra a emissora do rádio do cenário e sintoniza ela aqui com um clique */
      /* [326ª] "Deve ter uma opção para que o rádio do cenário continue tocando, enquanto o estudo está aberto. Por padrão, deve continuar
         tocando." — caixa "🔊 Rádio do cenário continua tocando" (MapConfig.radioCenaNoEstudo326, padrão ligado); desligada = mudo como na 325ª */
      const cenaToca326 = () => { try { return ((window.MapConfig && MapConfig._cache) || {}).radioCenaNoEstudo326 !== false; } catch (e) { return true; } };
      try { if (window.RadioSomReal) RadioSomReal.R.mudo = !cenaToca326(); } catch (e) { /* ignora */ }
      { const lin = document.createElement('div'); lin.className = 'ctl'; lin.dataset.g = 'radio'; lin.dataset.cena325 = '1'; lin.innerHTML = '<label title="Ligado (padrão): o rádio do cenário continua tocando com o estudo aberto (os dois sons juntos). Desligado: fica mudo enquanto o estudo está aberto e volta ao fechar." style="display:inline-flex;align-items:center;gap:4px;margin-right:8px"><input type="checkbox" data-a="cena-toca326"' + (cenaToca326() ? ' checked' : '') + '> 🔊 Rádio do cenário continua tocando</label>' + '<span data-v="cena" style="opacity:.9"></span><button data-a="cena-sint" title="Sintonizar no estudo a emissora que o rádio do cenário está tocando" hidden>🎯 Sintonizar esta aqui</button>'; el.querySelector('[data-real]').after(lin);
        const cenaAtual = () => { const RS = window.RadioSomReal; if (!RS) return null; let e = null; RS.R.rt.forEach((x) => { if (!e && x.est) e = x; }); return e; };
        const mostrarCena = () => { const e = cenaAtual(), sp = el.querySelector('[data-v="cena"]'), b = el.querySelector('[data-a="cena-sint"]'); if (!sp) return; if (e) { sp.textContent = '🔊 Tocando no cenário (' + (e.o.nome || 'rádio') + '): ' + e.est.banda + ' ' + String(e.est.fr).replace('.', ',') + ' — ' + e.est.n + ' (pausado enquanto o estudo está aberto)'; b.hidden = false; } else { sp.textContent = '🔇 Nenhum rádio do cenário tocando estação de verdade agora.'; b.hidden = true; } };
        mostrarCena(); st._mostrarCena = mostrarCena;
        el.querySelector('[data-a="cena-toca326"]').onchange = (e) => { const v = !!e.target.checked; try { if (window.MapConfig && MapConfig.set) MapConfig.set({ radioCenaNoEstudo326: v }); } catch (er) { /* ignora */ } try { if (window.RadioSomReal) RadioSomReal.R.mudo = !v; } catch (er) { /* ignora */ } };   /* [326ª] */
        el.querySelector('[data-a="cena-sint"]').onclick = async () => { const e = cenaAtual(); if (!e) return; const RS = window.RadioSomReal, L = RS && RS.R.lista; if (L && L.length) { st.real = { fm: L.filter((x) => x.banda === 'FM').map((x) => ({ fr: x.fr, n: x.n, url: x.url, inet: x.inet, uf: x.uf })), am: L.filter((x) => x.banda === 'AM').map((x) => ({ fr: x.fr, n: x.n, url: x.url, uf: x.uf })) }; } ck.checked = true; const l = lsLer(); l.ligado = true; lsGravar(l); if (!st.som) st.som = criarSom(); try { await st.som.ac.resume(); } catch (er) { /* ignora */ } st.banda = e.est.banda === 'AM' ? 'am' : 'fm'; el.querySelector('[data-a="banda"]').value = st.banda; st.alvoSint = st.banda === 'fm' ? (e.est.fr - 88) / 20 : (e.est.fr - 530) / 1170; info.textContent = '✔ mesma lista do rádio do cenário'; };
      }
      if (ls.ligado) { ck.checked = true; ligar(); } else { st.som = criarSom(); info.textContent = 'emissoras da explicação (sem internet) — marque 📡 para as de verdade'; }   /* volta ligado como estava (a janela abre por um clique: o áudio pode começar) */
    }
    el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => aba(b.dataset.aba); }); aba(o.aba || 'radio');
    el.querySelector('[data-a="banda"]').onchange = (e) => { st.banda = e.target.value; };
    el.querySelector('[data-a="sint"]').oninput = (e) => { const v = +e.target.value / 1000; st.girando = Math.min(1, st.girando + Math.abs(v - st.sint) * 40 + 0.15); st.sint = v; };
    /* [323ª] velocidade (todas as abas), opções do CD/DVD e da fita, estação anterior/próxima com o chiado */
    const velI = el.querySelector('[data-a="vel"]'), mostrarVel = () => { st.vel = Math.pow(10, +velI.value); el.querySelector('[data-v="vel"]').textContent = st.vel >= 0.999 ? '1×' : '1/' + Math.round(1 / st.vel).toLocaleString('pt-BR') + '×'; }; velI.oninput = mostrarVel; mostrarVel();
    el.querySelector('[data-a="pausa"]').onclick = (e) => { st.pausa = !st.pausa; e.target.textContent = st.pausa ? '▶' : '⏸'; };
    const liga = (sel, fn) => { const x = el.querySelector(sel); if (x) x.onchange = (e) => fn(e.target.value); };
    liga('[data-a="midia"]', (v) => { st.midia = v; }); liga('[data-a="tipo"]', (v) => { st.tipo = v; if (v === 'rom') { st.gravar = false; el.querySelector('[data-a="acao"]').value = 'ler'; } textoCd(); });
    liga('[data-a="acao"]', (v) => { if (v === 'gravar' && st.tipo === 'rom') { el.querySelector('[data-a="acao"]').value = 'ler'; el.querySelector('[data-a="tipo"]').value = 'r'; st.tipo = 'r'; } st.gravar = v === 'gravar'; textoCd(); });
    liga('[data-a="vista"]', (v) => { st.vistaCd = v; abrir3D(); }); liga('[data-a="vistaF"]', (v) => { st.vistaF = v; abrir3D(); });
    liga('[data-a="fitaT"]', (v) => { st.fita = v; st.pos = 0; }); liga('[data-a="fitaTipo"]', (v) => { st.tipoFita = v; }); liga('[data-a="lado"]', (v) => { st.lado = v; st.pos = 0; });
    /* [324ª] posição do cabeçote: controle, clique/arraste no disco (2D) e no 3D */
    const raioI = el.querySelector('[data-a="raio"]');
    st._porRaio = (r) => { if (!window.RadioMidias) return; const rr = RadioMidias.porRaio(st, r); raioI.value = rr.toFixed(1); el.querySelector('[data-v="raio"]').textContent = rr.toFixed(1).replace('.', ',') + ' mm'; };
    raioI.oninput = () => st._porRaio(+raioI.value);
    el.querySelector('[data-a="batida"]').onclick = () => { if (window.RadioMidias && RadioMidias.batida) RadioMidias.batida(st); };
    { let arr = false; const cvR = el.querySelector('.palco canvas'); const xy = (e) => { const r = cvR.getBoundingClientRect(); return [(e.clientX - r.left) * cvR.width / r.width, (e.clientY - r.top) * cvR.height / r.height]; };
      const aplicar = (e) => { const inf = st._infoCd; if (st.aba !== 'cd' || !inf || !inf.discoVisivel) return; const [x, y] = xy(e); if (x > inf.areaW) return; const r = Math.hypot(x - inf.ox, y - inf.oy) / inf.pxPorMm; if (r >= 20 && r <= 60) st._porRaio(r); };
      cvR.addEventListener('pointerdown', (e) => { arr = true; aplicar(e); }); cvR.addEventListener('pointermove', (e) => { if (arr) aplicar(e); }); window.addEventListener('pointerup', () => { arr = false; }); }
    const zI = el.querySelector('[data-a="zoom"]'); zI.oninput = () => { st.zoom = Math.pow(10, +zI.value); el.querySelector('[data-v="zoom"]').textContent = st.zoom >= 1000 ? Math.round(st.zoom / 1000).toLocaleString('pt-BR') + ' mil×' : st.zoom.toFixed(st.zoom < 10 ? 1 : 0).replace('.', ',') + '×'; };
    /* [328ª] "quando a fita chegar no fim, deve parar, pois a fita acabou em um sentido, tendo que rebobinar, para tocar novamente" — no fim do
       lado, ▶/⏺/⏩ não andam (o mecanismo desarma de novo e avisa); no começo, ⏪ não anda. Só ⏪ (ou virar o lado) libera para tocar. */
    ['play', 'gravar', 'ff', 'rew', 'parado'].forEach((k) => { el.querySelector('[data-a="fm-' + k + '"]').onclick = () => {
      const RMf = window.RadioMidias, Lf = ((RMf && RMf.FITAS[st.fita]) || { comp: 1e9 }).comp, pf = st.pos || 0;
      if (k !== 'rew' && k !== 'parado' && pf >= Lf - 1e-6) { st.modo = 'parado'; st.fimMsg = 'a fita acabou neste sentido — ⏪ rebobine (ou vire o lado) para tocar de novo'; textoFita(); marcarFita(); return; }
      if (k === 'rew' && pf <= 1e-6) { st.modo = 'parado'; st.fimMsg = 'a fita já está no começo'; textoFita(); marcarFita(); return; }
      st.modo = k; st.fimMsg = k === 'parado' ? 'parado' : null; textoFita(); marcarFita(); }; });
    /* [325ª] botão do modo atual destacado; no fim da fita o mecanismo desarma sozinho (st._aoParar) */
    const marcarFita = () => { el.querySelectorAll('[data-a^="fm-"]').forEach((b) => b.classList.toggle('on', b.dataset.a === 'fm-' + st.modo)); const sp = el.querySelector('[data-v="fitaSt"]'); if (sp) sp.textContent = st.modo === 'parado' && st.fimMsg ? '⏹ ' + st.fimMsg : ''; };
    st._aoParar = marcarFita; marcarFita();
    const textoCd = st._textoCd = () => { if (st.aba === 'cd') txt.innerHTML = TXT.cd + (TXT_CD_TIPO[st.tipo] || '') + (st.gravar ? TXT_GRAVAR[st.tipo === 'rw' ? 'rw' : 'r'] : ''); };
    const textoFita = () => { if (st.aba === 'fita') txt.innerHTML = TXT.fita; };
    /* estações: ⏮ / ⏭ giram o sintonizador até a próxima, com o chiado e os assobios no caminho */
    const listaAtual = () => { const reais = st.real && st.real[st.banda] && st.real[st.banda].length ? st.real[st.banda] : null; return reais ? reais.map((r) => r.fr) : EMIS[st.banda].map((x) => x[0]); };
    const sintDe = (fr) => (st.banda === 'fm' ? (fr - 88) / 20 : (fr - 530) / 1170);
    const pular = (dir) => { const fs = listaAtual().map(sintDe).filter((u) => u >= 0 && u <= 1).sort((a, b) => a - b); if (!fs.length) return; const atual = st.alvoSint != null ? st.alvoSint : st.sint; let alvo = dir > 0 ? fs.find((u) => u > atual + 0.004) : fs.slice().reverse().find((u) => u < atual - 0.004); if (alvo == null) alvo = dir > 0 ? fs[0] : fs[fs.length - 1]; st.alvoSint = alvo; st.anim = null; if (!st.som) { st.som = criarSom(); } try { st.som && st.som.ac.state === 'suspended' && st.som.ac.resume(); } catch (e) { /* ignora */ } };
    el.querySelector('[data-a="prox"]').onclick = () => pular(1); el.querySelector('[data-a="ant"]').onclick = () => pular(-1);
    /* [325ª] "na barra amarela que indica a faixa com a haste vermelha, deve ser possível clicar para definir a frequência por ali. O arraste
       deve funcionar também." — clique: a haste vai até o ponto (acelera e desacelera); arrastar: a haste segue o ponteiro, com o chiado */
    { const cvD = el.querySelector('.palco canvas'); let arr = null;
      const uDe = (e) => { const r = cvD.getBoundingClientRect(), x = (e.clientX - r.left) * cvD.width / r.width, y = (e.clientY - r.top) * cvD.height / r.height; return { u: Math.max(0, Math.min(1, (x - 20) / (cvD.width - 40))), dentro: y >= 10 && y <= 80 && x >= 14 && x <= cvD.width - 14 }; };
      const somPronto = () => { if (!st.som) st.som = criarSom(); try { st.som && st.som.ac.state === 'suspended' && st.som.ac.resume(); } catch (er) { /* ignora */ } };
      cvD.addEventListener('pointerdown', (e) => { if (st.aba !== 'radio' && st.aba !== 'ondas') return; const q = uDe(e); if (!q.dentro) return; arr = { x: e.clientX, mov: false, u: q.u }; somPronto(); try { cvD.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } e.preventDefault(); });
      cvD.addEventListener('pointermove', (e) => { if (st.aba === 'radio' || st.aba === 'ondas') { const q = uDe(e); cvD.style.cursor = q.dentro || arr ? 'ew-resize' : ''; } if (!arr) return; if (!arr.mov && Math.abs(e.clientX - arr.x) < 4) return; arr.mov = true; const q = uDe(e); st.alvoSint = null; st.anim = null; st.girando = Math.min(1, st.girando + Math.abs(q.u - st.sint) * 40 + 0.15); st.sint = q.u; const si = el.querySelector('[data-a="sint"]'); if (si) si.value = Math.round(st.sint * 1000); });
      const soltar = () => { if (!arr) return; if (!arr.mov) st.alvoSint = arr.u; arr = null; };
      cvD.addEventListener('pointerup', soltar); cvD.addEventListener('pointercancel', () => { arr = null; });
      cvD.title = 'Clique ou arraste na faixa amarela para sintonizar'; }
    /* 3D do CD e da fita */
    const palco = el.querySelector('.palco');
    const fechar3D = () => { if (st.m3) { try { st.m3.destruir(); } catch (e) { /* ignora */ } st.m3 = null; } cv.style.visibility = ''; st._ov = null; const v3 = el.querySelector('[data-v3d]'); if (v3) v3.innerHTML = ''; };
    /* [324ª] no 3D do CD: botões de câmera e os bits/sinal/números na tela (copiados do 2D, que continua calculando por trás) */
    const montarExtras3D = () => {
      if (!st.m3 || st.aba !== 'cd') return; const v3 = el.querySelector('[data-v3d]');
      if (v3 && st.m3.vistas) { v3.innerHTML = ''; st.m3.vistas.forEach(([k, r]) => { const b = document.createElement('button'); b.textContent = r; b.title = 'Levar a câmera: ' + r; b.onclick = () => st.m3.irVista(k); v3.appendChild(b); }); }
      st._ov = true; /* o 3D ocupa só a área do disco; o canvas 2D por baixo continua mostrando os bits, o sinal e os números */
    };
    const abrir3D = () => { fechar3D(); const quer = (st.aba === 'cd' && st.vistaCd === '3d') || (st.aba === 'fita' && st.vistaF === '3d'); if (!quer || !window.Mini3D || !window.RadioMidias) return; const aba0 = st.aba; Mini3D.pronto().then(() => { if (J !== el || st.aba !== aba0 || st.m3) return; st.m3 = aba0 === 'cd' ? RadioMidias.cd3D(palco, st) : RadioMidias.fita3D(palco, st); if (st.m3) { if (aba0 === 'cd') montarExtras3D(); else cv.style.visibility = 'hidden'; } }).catch(() => {}); };
    st._abrir3D = abrir3D; st._fechar3D = fechar3D;
    el.querySelector('[data-a="voz"]').onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    const rotEl = el.querySelector('[data-rot]');
    const passo = (i) => { /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */ if (i < 0 || i >= ROT.length) { Roteiro375.cancelar(st); st.dest = null; rotEl.hidden = true; return; } const R = ROT[i]; st.dest = R.p; if (R.p === 'cd') aba('cd'); else if (R.p === 'fita') aba('fita'); else if (R.p === 'detector') aba('ondas'); else aba('radio'); rotEl.hidden = false; rotEl.innerHTML = '<b>' + (i + 1) + '/' + ROT.length + '</b> ' + R.t + ' <button data-a="prox">Próximo ▶</button>'; rotEl.querySelector('[data-a="prox"]').onclick = () => passo(i + 1); falar(R.t, st.voz); Roteiro375.agendar(st, () => passo(i + 1), Math.max(7000, R.t.length * 75)); };
    Roteiro375.ligar(st, { topo: el.querySelector('[data-a="rot"]'), barra: rotEl, comecar: () => passo(0), encerrar: () => passo(-1) }); if (o.roteiro) setTimeout(() => passo(0), 300);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height; let raf = 0, t0 = performance.now();
    const caixa = (x, y, w, h, rot, p, cor) => { g.fillStyle = st.dest === p ? '#854d0e' : (cor || '#1e293b'); g.strokeStyle = st.dest === p ? '#facc15' : '#475569'; g.lineWidth = st.dest === p ? 3 : 1; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.textAlign = 'center'; rot.split('\n').forEach((l, i) => g.fillText(l, x + w / 2, y + h / 2 + 4 + (i - (rot.split('\n').length - 1) / 2) * 14)); g.textAlign = 'left'; };
    const seta = (x1, y1, x2, y2) => { g.strokeStyle = '#64748b'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 7, y2 - 4); g.lineTo(x2 - 7, y2 + 4); g.fill(); };
    const onda = (x, y, w, h, fn, cor) => { g.strokeStyle = cor; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= w; i++) { const v = fn(i / w); i ? g.lineTo(x + i, y - v * h) : g.moveTo(x + i, y - v * h); } g.stroke(); };
    function quadro() {
      const agora = performance.now(), dt = Math.min(0.1, (agora - t0) / 1000); t0 = agora; const dtS = st.pausa ? 0 : dt * st.vel; st.t += dtS; st.dt = dtS;   /* [323ª] a velocidade vale para todas as abas */
      /* [325ª] "O movimento deve iniciar em aceleração, ir rápido e desacelerar no ponto do clique." — curva suave (cúbica entra-e-sai),
         com a duração crescendo com a distância (0,35 s perto, ~1,3 s de ponta a ponta) */
      if (st.alvoSint != null) {
        if (!st.anim || st.anim.para !== st.alvoSint) { const dist = Math.abs(st.alvoSint - st.sint); st.anim = { de: st.sint, para: st.alvoSint, t0: agora, dur: 350 + 950 * Math.min(1, dist) }; }
        const A = st.anim, u = Math.min(1, (agora - A.t0) / A.dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        st.sint = A.de + (A.para - A.de) * e; st.girando = Math.min(1, 0.4 + Math.sin(Math.PI * u)); const si = el.querySelector('[data-a="sint"]'); if (si) si.value = Math.round(st.sint * 1000);
        if (u >= 1) { st.sint = A.para; st.alvoSint = null; st.anim = null; }
      }
      if (st._mostrarCena && Math.floor(agora / 1000) !== st._cenaT) { st._cenaT = Math.floor(agora / 1000); st._mostrarCena(); }
      g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
      const fm = st.banda === 'fm', f = fm ? 88 + st.sint * 20 : 530 + st.sint * 1170, reais = st.real && st.real[st.banda] && st.real[st.banda].length ? st.real[st.banda] : null, lista = reais ? reais.map((r) => [r.fr, r.n, r]) : EMIS[st.banda], larg = fm ? 0.15 : 6;
      const est = lista.map(([fr, n, r]) => ({ fr, n, r, d: Math.abs(fr - f) })).sort((a, b) => a.d - b.d)[0], forca = Math.max(0, 1 - est.d / larg);
      /* [315ª] som: emissora de verdade conforme a sintonia + chiado entre emissoras + estalos/assobio ao girar */
      st.girando = Math.max(0, st.girando - dt * 2.5);
      if (st.som) {
        const S = st.som, now = S.ac.currentTime, alvo = forca > 0.08 && est.r ? est.r.url : null;
        if (alvo !== S.url) { S.url = alvo; try { if (alvo) { S.audio.src = alvo; S.audio.play().catch(() => {}); } else { S.audio.pause(); } } catch (e) { /* ignora */ } }
        const sinal = forca * forca, tocando = S.url && !S.audio.paused && S.audio.readyState >= 2;
        S.audio.volume = Math.max(0, Math.min(1, st.vol * (tocando ? sinal : 0)));
        const ch = st.vol * (0.06 + 0.32 * (1 - sinal) + 0.25 * st.girando * (Math.random() < 0.3 ? 1 : 0.4));
        S.gChiado.gain.setTargetAtTime(Math.min(0.6, ch), now, 0.03);
        S.gAss.gain.setTargetAtTime(st.vol * (forca > 0.15 && forca < 0.75 ? 0.04 * (1 - forca) : 0), now, 0.05); S.osc.frequency.setTargetAtTime(200 + est.d / larg * 2400, now, 0.05);
        if (S.prog) {   /* [325ª] emissora fictícia: melodia sintetizada (uma por emissora), no volume do sinal */
          const ficticia = !est.r, PENT = [0, 2, 4, 7, 9, 12, 14, 16], semente = Math.round(est.fr * 10), passoN = Math.floor(st.t / (st.vel || 1) * 3.2);
          if (ficticia && passoN !== S.nota) { S.nota = passoN; const k = PENT[(semente * 7 + passoN * (3 + semente % 5)) % PENT.length], base = 196 * Math.pow(2, (semente % 7) / 12); S.prog.frequency.setTargetAtTime(base * Math.pow(2, k / 12), now, 0.01); S.prog2.frequency.setTargetAtTime(base / 2 * Math.pow(2, PENT[(passoN >> 2) % 4] / 12), now, 0.02); }
          S.lpP.frequency.setTargetAtTime(fm ? 9000 : 3200, now, 0.1);
          S.gProg.gain.setTargetAtTime(ficticia ? st.vol * 0.09 * sinal : 0, now, 0.04);
        }
      }
      el.querySelector('[data-v="f"]').textContent = (fm ? f.toFixed(1) + ' MHz' : Math.round(f) + ' kHz') + (forca > 0.2 ? ' — ' + est.n : ' — chiado');
      if (st.aba === 'cd' || st.aba === 'fita') { midias(); raf = requestAnimationFrame(quadro); return; }
      /* dial e espectro */
      g.fillStyle = '#fef3c7'; g.fillRect(20, 14, W - 40, 60); g.fillStyle = '#78350f'; g.font = '11px system-ui';
      /* [325ª] "a barra amarela acaba ficando com a impressão das duas máscaras de frequências (estações de rádio, uma por cima da outra)" —
         com centenas de emissoras de verdade os rótulos perto da sintonia eram desenhados todos, um por cima do outro. Agora: um risco por
         emissora (as sem frequência no nome, "◌", mais claras), rótulos em 2 linhas sem encostar um no outro, e a emissora sintonizada
         numa etiqueta própria acima da haste */
      { const xs = (fr) => 20 + ((fr - (fm ? 88 : 530)) / (fm ? 20 : 1170)) * (W - 40), fim = [-999, -999]; g.font = '10.5px system-ui';
        lista.forEach(([fr, n, r]) => { const x = xs(fr); g.fillStyle = r && r.inet ? 'rgba(120,53,15,.4)' : '#78350f'; g.fillRect(x - 1, 54, 2, 18); });
        g.fillStyle = '#78350f'; lista.forEach(([fr, n, r]) => { const x = xs(fr), rot = (r && r.inet ? '◌ ' : '') + String(fr).replace('.', ',') + ' ' + String(n).slice(0, 12), w = g.measureText(rot).width; for (let k = 0; k < 2; k++) { if (x - w / 2 > fim[k] + 6) { g.fillText(rot, x - w / 2, k ? 50 : 38); fim[k] = x + w / 2; break; } } });
        if (forca > 0.2) { const x = xs(est.fr), rot = String(est.fr).replace('.', ',') + ' — ' + String(est.n).slice(0, 28), w = g.measureText(rot).width + 10, x0 = Math.max(20, Math.min(W - 20 - w, x - w / 2)); g.fillStyle = '#7f1d1d'; g.fillRect(x0, 16, w, 14); g.fillStyle = '#fff'; g.fillText(rot, x0 + 5, 27); }
        g.font = '11px system-ui'; }
      for (let k = 0; k <= 10; k++) { const x = 20 + k / 10 * (W - 40); g.fillRect(x, 66, 1, 8); }
      g.fillStyle = '#dc2626'; g.fillRect(20 + st.sint * (W - 40) - 1.5, 16, 3, 56); if (st.dest === 'sintonia') { g.strokeStyle = '#facc15'; g.lineWidth = 3; g.strokeRect(18, 12, W - 36, 64); }
      /* diagrama em blocos */
      const y = 110, h = 52;
      caixa(20, y, 90, h, 'antena', 'antena'); seta(110, y + h / 2, 130, y + h / 2);
      caixa(130, y, 120, h, 'sintonizador\nL + C variável', 'sintonia'); seta(250, y + h / 2, 270, y + h / 2);
      caixa(270, y, 110, h, 'misturador', 'oscilador'); caixa(270, y + 70, 110, 40, 'oscilador local', 'oscilador', '#312e81'); seta(325, y + 70, 325, y + h);
      seta(380, y + h / 2, 400, y + h / 2); caixa(400, y, 120, h, 'FI ' + (fm ? '10,7 MHz' : '455 kHz') + '\nfiltro + amplif.', 'fi'); seta(520, y + h / 2, 540, y + h / 2);
      caixa(540, y, 110, h, fm ? 'discriminador\n(FM)' : 'detector\n(diodo AM)', 'detector'); seta(650, y + h / 2, 670, y + h / 2);
      caixa(670, y, 100, h, 'amplificador\nde áudio', 'audio'); seta(770, y + h / 2, 790, y + h / 2);
      /* alto-falante vibrando */
      const som = (u) => Math.sin(TAU * (u * 3 + st.t * 2)) * 0.6 + Math.sin(TAU * (u * 7 + st.t * 5)) * 0.25, cone = forca * som(0) * 6;
      g.fillStyle = st.dest === 'audio' ? '#854d0e' : '#334155'; g.fillRect(795, y + 10, 18, 32); g.beginPath(); g.moveTo(813, y + 10); g.lineTo(840 + cone, y - 10); g.lineTo(840 + cone, y + h + 10); g.lineTo(813, y + 42); g.fill(); g.fillStyle = '#94a3b8'; g.fillText('alto-falante', 790, y + h + 26);
      /* ondas em cada etapa */
      const yo = 300, hw = 30, ruido = (u) => (Math.sin(u * 997 + st.t * 61) * Math.sin(u * 431 + st.t * 37)) * (1 - forca) * 0.5;
      const port = (u, cyc) => fm ? Math.sin(TAU * (u * cyc + Math.sin(TAU * (u * 2 + st.t)) * 3)) : (0.55 + 0.4 * som(u)) * Math.sin(TAU * u * cyc);
      g.fillStyle = '#94a3b8'; g.font = '11px system-ui';
      g.fillText('na antena: todas as emissoras + ruído', 20, yo - 46); onda(20, yo, 240, hw, (u) => (port(u, 40) * 0.5 + Math.sin(TAU * u * 57 + 1) * 0.3 + Math.sin(TAU * u * 23) * 0.2 + ruido(u)) * 0.8, '#64748b');
      g.fillText('sintonizada (' + (fm ? 'FM' : 'AM') + ')', 280, yo - 46); onda(280, yo, 200, hw, (u) => port(u, 32) * forca + ruido(u), '#38bdf8');
      g.fillText('na FI (frequência fixa)', 500, yo - 46); onda(500, yo, 160, hw, (u) => port(u, 14) * forca + ruido(u) * 0.5, '#a78bfa');
      g.fillText('som (detector → áudio)', 680, yo - 46); onda(680, yo, 220, hw, (u) => som(u) * forca + ruido(u), '#22c55e');
      g.fillStyle = '#e2e8f0'; g.font = 'bold 13px system-ui'; g.fillText(forca > 0.2 ? '📻 ' + est.n + ' — sinal ' + Math.round(forca * 100) + '%' : '📻 fora de estação: só chiado (gire a sintonia)', 20, H - 60);
      g.font = '12px system-ui'; g.fillStyle = '#94a3b8'; g.fillText('oscilador local = sintonia ' + (fm ? '+ 10,7 MHz → ' + (f + 10.7).toFixed(1) + ' MHz' : '+ 455 kHz → ' + Math.round(f + 455) + ' kHz') + ' · a diferença sempre dá a FI', 20, H - 40);
      raf = requestAnimationFrame(quadro);
    }
    /* [323ª] CD/DVD/BD e fita: 2D detalhado (radio-midias-cd-fita.js) ou o 3D */
    function midias() {
      const RM = window.RadioMidias; if (!RM) { desenharMidia(); return; }
      if (st.aba === 'cd') {
        const info = st._infoCd = RM.cd2D(g, W, H, st);
        if (st.m3) { st.m3.atualizar(st, info); const bx = st.m3.P && st.m3.P.box; if (bx && st._ov) { const dir = (100 - info.areaW / W * 100).toFixed(2) + '%', baixo = (124 / H * 100).toFixed(2) + '%'; if (bx.style.right !== dir) { bx.style.right = dir; bx.style.bottom = baixo; } } }
      }
      else { if (st.m3) { const k = { dt: st.dt }; RM.fita2D(st._gOff || (st._gOff = document.createElement('canvas').getContext('2d')), W, H, Object.assign(st, k)); st.m3.atualizar(st); } else RM.fita2D(g, W, H, st); }
    }
    function desenharMidia() {
      if (st.aba === 'cd') {
        const cx = 230, cy = 210, rot = st.t * 8; g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(cx, cy, 170, 0, TAU); g.fill(); g.fillStyle = '#020617'; g.beginPath(); g.arc(cx, cy, 24, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(100,116,139,.6)'; for (let r = 50; r < 165; r += 6) { g.beginPath(); g.arc(cx, cy, r, rot % TAU, rot % TAU + 5); g.stroke(); }
        const rl = 50 + ((st.t * 4) % 115); g.fillStyle = st.dest === 'cd' ? '#facc15' : '#ef4444'; g.beginPath(); g.arc(cx + rl, cy, 6, 0, TAU); g.fill(); g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('laser 780 nm (anda de dentro para fora)', cx + rl - 60, cy + 26);
        /* trilha ampliada com pits */
        g.fillStyle = '#e5e7eb'; g.fillRect(470, 120, 420, 60); for (let i = 0; i < 30; i++) { const x = 470 + ((i * 37 + st.t * 300) % 420), w = 10 + (i * 13) % 30; g.fillStyle = '#64748b'; g.fillRect(x, 140, w, 20); }
        g.fillStyle = '#ef4444'; g.beginPath(); g.arc(680, 150, 5, 0, TAU); g.fill(); g.fillStyle = '#94a3b8'; g.fillText('trilha ampliada: pits de 0,5 µm (bordas = "1"), passo 1,6 µm', 470, 200);
        const bits = Array.from({ length: 24 }, (_, i) => ((Math.floor(st.t * 300 / 37) + i) * 7) % 3 === 0 ? 1 : 0).join(''); g.fillStyle = '#22c55e'; g.font = '14px monospace'; g.fillText(bits, 470, 240); g.font = '12px system-ui'; g.fillStyle = '#94a3b8'; g.fillText('44 100 amostras/s × 16 bits × 2 canais = 1,41 Mbit/s', 470, 270);
      } else {
        g.fillStyle = '#111827'; g.fillRect(120, 90, 680, 220); [300, 620].forEach((x, k) => { g.fillStyle = '#5b3a20'; g.beginPath(); g.arc(x, 200, k ? 70 : 50, 0, TAU); g.fill(); g.fillStyle = '#e5e7eb'; g.save(); g.translate(x, 200); g.rotate(st.t * (k ? 3 : 4)); for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.fillRect(-3, 10, 6, 10); } g.restore(); });
        g.strokeStyle = '#7c2d12'; g.lineWidth = 3; g.beginPath(); g.moveTo(300, 250); g.lineTo(380, 300); g.lineTo(540, 300); g.lineTo(620, 270); g.stroke();
        caixa(430, 300, 60, 30, 'cabeçote', 'fita', '#334155'); caixa(395, 300, 30, 30, 'apaga', 'x', '#3f3f46'); g.fillStyle = '#a3a3a3'; g.beginPath(); g.arc(540, 312, 8, 0, TAU); g.fill(); g.fillStyle = '#18181b'; g.beginPath(); g.arc(556, 322, 11, 0, TAU); g.fill();
        g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('cabrestante + rolete de pressão (4,76 cm/s)', 500, 350);
        for (let i = 0; i < 16; i++) { const x = 380 + ((i * 10 + st.t * 60) % 160); g.fillStyle = (i % 2) ? '#ef4444' : '#3b82f6'; g.fillRect(x, 296, 6, 4); } g.fillText('domínios magnéticos na fita (o som gravado)', 380, 286);
      }
    }
    raf = requestAnimationFrame(quadro);
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } }; document.addEventListener('keydown', tecla, true);
    const fechar = () => { el._parar(); el.remove(); if (J === el) J = null; };
    el._parar = () => { try { if (window.RadioSomReal) RadioSomReal.R.mudo = false; } catch (e) { /* ignora */ } try { fechar3D(); } catch (e) { /* ignora */ } try { st.som && st.som.parar(); } catch (e) { /* ignora */ } st.som = null; cancelAnimationFrame(raf); Roteiro375.cancelar(st); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } };
    el.querySelector('[data-a="x"]').onclick = fechar;
    return el;
  }
  window.ObjDocsEstudos = window.ObjDocsEstudos || {};
  window.ObjDocsEstudos['radio-receptor'] = [
    { rotulo: '📻 O rádio por dentro', abrir: () => estudo({ aba: 'radio' }) }, { rotulo: '〰️ AM × FM', abrir: () => estudo({ aba: 'ondas' }) },
    { rotulo: '💿 CD', abrir: () => estudo({ aba: 'cd' }) }, { rotulo: '📼 Fita cassete', abrir: () => estudo({ aba: 'fita' }) },
    { rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'O rádio aberto, funcionando: antena, sintonia, oscilador, FI, detector, áudio, CD e fita', abrir: (o2) => estudo({ roteiro: true, voz: !!(o2 && o2.voz) }) },
  ];
  let tentDocs = 0;
  (function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D || (!D['radio-receptor'] && tentDocs++ < 25)) { setTimeout(docs, 600); return; }   /* espera a doc própria do od-telecom (carrega depois) */
    const d = D['radio-receptor'] || (D['radio-receptor'] = { r: 'Aparelho de rádio.' });
    if (!d._r314) { d._r314 = true; d.m = (d.m || '') + ' Receptor super-heteródino: antena → sintonizador LC (capacitor variável) → misturador + oscilador local → FI fixa (455 kHz AM / 10,7 MHz FM) → detector (diodo de envelope no AM; discriminador/PLL no FM) → amplificador de áudio → alto-falante. AM 530–1700 kHz (canais de 10 kHz); FM 88–108 MHz (canais de 200 kHz, desvio ±75 kHz, estéreo com piloto de 19 kHz). Micro system 3 em 1: rádio + toca-fitas (4,76 cm/s, cabeçote magnético, cabrestante) + CD (laser 780 nm, 44,1 kHz/16 bits, leitura de dentro para fora a 1,2–1,4 m/s).'; d.u = (d.u || '') + ' Modelos novos: rádio de mesa AM/FM, micro system 3 em 1 (gaveta do CD e porta da fita abrem; painel: fonte rádio/CD/fita) e rádio-CD-cassete portátil. 🔬 Como funciona: o rádio aberto funcionando, com roteiro guiado.'; d.fontes = (Array.isArray(d.fontes) ? d.fontes : d.fontes ? [d.fontes] : []).concat(['Superheterodyne receiver (Wikipedia): https://en.wikipedia.org/wiki/Superheterodyne_receiver', 'FM broadcasting (Wikipedia): https://en.wikipedia.org/wiki/FM_broadcasting', 'Anatel — Plano Básico de Distribuição de Canais de FM/OM: https://www.gov.br/anatel', 'IEC 60908 (Red Book, CD de áudio)', 'IEC 60094 (cassete de áudio)']); }

  })();
  window.RadioEstudo = { estudo, lsLer, lsGravar, carregarReais, montarDial, criarSom, freqDe, EMIS, UFS };   /* [323ª] o rádio do cenário também usa as emissoras de verdade (radio-som-real.js) */
})();
