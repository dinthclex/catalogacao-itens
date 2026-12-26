/* =====================================================================================================================
 * js/objetos/crt-sistemas-tv.js — [314ª rodada, 31/10/2026] PADRÕES DE TV NO TUBO (linhas, varredura, NTSC/PAL/PAL-M/SECAM, 50/60 Hz) E O
 * MODO ESTUDO DA TV E DO MONITOR DE TUBO (window.CRTSistemas).
 *
 * Pedido verbatim: "sobre a TV e monitor de tudo, deve ser possível selecionar se operam com 525 ou 625 linhas, outros valores devem estar
 * presentes (405, 343 e 441, 819, 1125), pesquise sobre. Poder escolher se é varredura progressiva ou entrelaçada. As sistemáticas dos sistemas
 * NTSC (Estados Unidos, Japão e maioria da América Latina), PAL (Europa e outros continentes) E PAL-M (Brasil) devem ser implementadas. Faça um
 * pesquisa sobre o CRT, as tecnologias NTSC, PAL, PAL-M e SECAM, as frequências elétricas de 60Hz e 50Hz e como isso era usado nos circuitos dos
 * aparelhos de TV e monitor e coloque na documentação dos objetos de tubo. Deve ter um modo específico para a documentação da TV e monitor de
 * tubo, todas uma explicação detalhada com exemplos de funcionamento, tempo extremamente lento para ver as linhas sendo impressão (podendo
 * controlar a velocidade), interagir com as configurações para entender o processo de funcionamento do aparelho. Na apresentação do objeto deve
 * ter algum momento que ele é aberto ainda funcionando e o circuito é explicado, o feixe de elétrons a sistemática de troca de canais."
 *
 * NO APARELHO (painel de propriedades da TV de tubo e do monitor de tubo, bloco "📺 Padrão de vídeo"):
 *   • Sistema do aparelho: PAL-M (Brasil) · NTSC · PAL · SECAM · Preto e branco;  • Linhas: 343 · 405 · 441 · 525 · 625 · 819 · 1125;
 *   • Varredura: entrelaçada (2:1) ou progressiva;  • Rede elétrica: automática (a do sistema) · 50 Hz · 60 Hz;
 *   • (TV) Sinal das emissoras: PAL-M (padrão, como no Brasil) · NTSC · PAL · SECAM.
 *   A imagem na tela 3D segue as escolhas: menos linhas = imagem em faixas mais grossas; entrelaçada = um campo de cada vez (as linhas do campo
 *   anterior já apagando); sistema de cor diferente do sinal = imagem em PRETO E BRANCO (o decodificador não reconhece a subportadora — o que
 *   um TV NTSC mostra de uma emissora PAL-M); número de linhas/campos diferente do sinal = a imagem ROLA na vertical (o oscilador vertical não
 *   trava) e rasga na horizontal; rede de 50 Hz com sinal de 60 Hz (ou o contrário) = BARRAS DE ZUMBIDO subindo pela tela (o ripple da fonte
 *   batendo com a deflexão vertical).
 * MODO ESTUDO (📖 Documentação › 🔬 Modo estudo, o botão do painel ou a apresentação › 🔬 Por dentro): janela com
 *   • Varredura em câmera lenta: o ponto do feixe desenhando a tela linha por linha (velocidade de 1× até 1/1 000 000×), campos ímpar/par,
 *     retraço horizontal e vertical, contador de linhas, frequência horizontal, persistência do fósforo;
 *   • Por dentro: corte do tubo — 3 catodos (R, G, B), grades, foco, anodo de ~25 kV, jugo com as correntes dente de serra H e V, máscara de
 *     sombra e as tríades de fósforo;
 *   • Sinal: uma linha de vídeo composto (pulso de sincronismo, pórtico, salva de cor — "burst" —, luminância e croma) e o intervalo vertical;
 *   • Canais: o sintonizador (oscilador local = portadora de vídeo + FI), os canais VHF 2–13 do Brasil, o que acontece ao trocar de canal;
 *   • 50/60 Hz: por que os campos seguem a rede elétrica; • Roteiro guiado (com voz, opcional): o aparelho aberto, funcionando, explicado.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v, c) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 2 : c, minimumFractionDigits: 0 });

  /* ═════════ dados (fontes no fim da documentação e em assets/pesquisas/tv-crt-sistemas-...md) ═════════ */
  const LINHAS = {
    343: { campos: 60, ativas: 320, onde: 'EUA (testes da RCA, 1936–1937); também na URSS e na Polônia antes da 2ª Guerra', obs: 'Um dos primeiros sistemas eletrônicos totalmente entrelaçados.' },
    405: { campos: 50, ativas: 377, onde: 'Reino Unido (BBC, sistema A, 1936–1985), Irlanda e Hong Kong', obs: 'Canal de 5 MHz, modulação positiva e som em AM; 10 125 linhas por segundo.' },
    441: { campos: 50, ativas: 400, onde: 'Alemanha (1937–1944), EUA (RCA, 1938–1941, a 60 campos), França e Itália', obs: 'Usado pela emissora alemã Paul Nipkow e nos primeiros receptores da RCA.' },
    525: { campos: 60, ativas: 480, onde: 'Américas, Japão, Coreia do Sul, Filipinas — sistema M (NTSC e PAL-M)', obs: '15 750 linhas/s no preto e branco; 15 734,26 com a cor (59,94 campos).' },
    625: { campos: 50, ativas: 576, onde: 'Europa, China, Índia, África, Oceania — sistemas B, G, D, K, I, L…', obs: '15 625 linhas por segundo; canais de 7 ou 8 MHz.' },
    819: { campos: 50, ativas: 737, onde: 'França (sistema E, 1949–1983), Bélgica, Luxemburgo, Mônaco', obs: 'Alta definição dos anos 1950: 20 475 linhas/s e canal de 14 MHz.' },
    1125: { campos: 60, ativas: 1035, onde: 'Japão — Hi-Vision/MUSE da NHK (fim dos anos 1980–2007); base do 1080i', obs: 'HDTV analógica: 33 750 linhas/s, imagem 16:9.' },
  };
  const SIS = {
    palm: { nome: 'PAL-M', linhas: 525, hz: 60, sub: '3,575611 MHz', onde: 'Brasil (cores desde 19/02/1972)', cor: 'PAL (U e V com a fase de V invertida a cada linha) sobre o sistema M de 525 linhas e 60 campos, canal de 6 MHz.' },
    ntsc: { nome: 'NTSC', linhas: 525, hz: 60, sub: '3,579545 MHz', onde: 'EUA, Canadá, México, Japão e a maior parte da América Latina', cor: 'I e Q em quadratura na subportadora; o matiz depende da fase (o botão TINT corrige — "Never Twice the Same Color").' },
    pal: { nome: 'PAL', linhas: 625, hz: 50, sub: '4,43361875 MHz', onde: 'Europa ocidental, Ásia, África e Oceania', cor: 'U e V em quadratura com a fase de V invertida a cada linha: um erro de fase numa linha é cancelado pela seguinte (linha de atraso de 64 µs).' },
    secam: { nome: 'SECAM', linhas: 625, hz: 50, sub: 'Db 4,25 MHz / Dr 4,40625 MHz (FM)', onde: 'França, ex-URSS, Leste Europeu e partes da África', cor: 'Db e Dr em linhas alternadas, em FM; a linha de atraso guarda a anterior para ter as duas ao mesmo tempo.' },
    pb: { nome: 'Preto e branco', linhas: null, hz: null, sub: '—', onde: 'qualquer país (anterior à cor)', cor: 'Só a luminância (Y): a subportadora de cor é ignorada.' },
  };
  const ORDEM_LINHAS = [343, 405, 441, 525, 625, 819, 1125];
  const FI = { 525: 45.75, 625: 38.9 };   /* FI de vídeo (MHz) dos receptores */
  const CANAIS_BR = [[2, 55.25], [3, 61.25], [4, 67.25], [5, 77.25], [6, 83.25], [7, 175.25], [8, 181.25], [9, 187.25], [10, 193.25], [11, 199.25], [12, 205.25], [13, 211.25]];

  /** configuração efetiva do aparelho */
  function cfgDe(o) {
    o = o || {}; const sis = SIS[o.tvSistema] ? o.tvSistema : 'palm';
    const lin = LINHAS[+o.tvLinhas] ? +o.tvLinhas : (SIS[sis].linhas || 525);
    const camp = LINHAS[lin].campos, rede = (o.tvRedeHz === 50 || o.tvRedeHz === 60 || o.tvRedeHz === '50' || o.tvRedeHz === '60') ? +o.tvRedeHz : (SIS[sis].hz || camp);
    const prog = o.tvVarredura === 'progressiva', sinal = SIS[o.tvSinal] && o.tvSinal !== 'pb' ? o.tvSinal : 'palm';
    const fh = prog ? lin * camp : lin * camp / 2;
    return { sis, lin, camp, rede, prog, sinal, fh, quadros: prog ? camp : camp / 2, ativas: LINHAS[lin].ativas };
  }
  /**
   * [324ª] "No campo 'Linhas', qualquer outro valor diferente de 525 linhas está causando um andar do que é exibido na tela. Essa é uma
   * característica que acontecia por conta dos reguladores horizontal e vertical, isso deve ser controlável (o ajuste do canhão de elétrons,
   * tanto no modo estudo quanto na janela de propriedades da televisão)."
   * Os osciladores de varredura do aparelho correm livres numa frequência ajustada pelos potenciômetros V-HOLD (vertical) e H-HOLD
   * (horizontal), e o sincronismo do sinal só consegue "puxá-los" (travar) se estiverem perto: faixa de captura de ~5 % no vertical e ~3 %
   * no horizontal. Fora dela, a imagem ROLA na vertical (na diferença de frequências, em quadros por segundo) e RASGA em faixas diagonais na
   * horizontal. Modo "automático" (padrão, como o CAF/AFC dos aparelhos mais novos): o circuito acompanha sozinho e a imagem fica parada.
   * Modo "manual": os botões V-HOLD e H-HOLD (−1…+1 = −25 %…+25 % no vertical, −15 %…+15 % no horizontal) — gire até a imagem parar.
   */
  function sincronismo(c, linSinal, campSinal, modo, vh, hh) {
    if (modo !== 'manual') return { travaV: true, travaH: true, rolaVel: 0, rasgo: 0, fv: campSinal, fh: linSinal * campSinal / 2 };
    const fv = c.camp * (1 + 0.25 * (+vh || 0)), fvS = campSinal, fh = (c.prog ? c.lin * c.camp : c.lin * c.camp / 2) * (1 + 0.15 * (+hh || 0)), fhS = linSinal * campSinal / 2;
    const travaV = Math.abs(fv - fvS) / fvS < 0.05, travaH = Math.abs(fh - fhS) / fhS < 0.03;
    return { travaV, travaH, rolaVel: travaV ? 0 : (fvS - fv) / fvS * 3, rasgo: travaH ? 0 : Math.min(1, Math.abs(fh - fhS) / fhS * 6), fv, fh, fvS, fhS };
  }
  /** o que o aparelho faz com o sinal recebido (TV): cor ok? trava vertical? */
  function decodificacao(o, monitor) {
    const c = cfgDe(o);
    if (monitor) return { cor: c.sis !== 'pb', rola: false, zumbido: c.rede !== c.camp, c, rolaVel: 0, rasgo: 0 };
    const s = SIS[c.sinal], linSinal = s.linhas, campSinal = s.hz;
    const Sx = sincronismo(c, linSinal, campSinal, o.tvSincModo, o.tvVHold, o.tvHHold);
    const travaV = Sx.travaV && Sx.travaH;
    const cor = c.sis !== 'pb' && (c.sis === c.sinal) && (Sx.travaH || o.tvSincModo !== 'manual') && (o.tvSincModo !== 'manual' ? (c.lin === linSinal && c.camp === campSinal) : true);
    return { cor, rola: !Sx.travaV, rolaVel: Sx.rolaVel, rasgo: Sx.rasgo, sx: Sx, zumbido: c.rede !== campSinal, c, motivo: o.tvSincModo !== 'manual' ? (c.lin !== linSinal || c.camp !== campSinal ? 'sincronismo automático: os osciladores acompanham o sinal ' + linSinal + '/' + campSinal + ' (sem cor: o decodificador espera ' + c.lin + ' linhas)' : 'imagem estável e colorida') : !Sx.travaV ? 'V-HOLD fora da faixa: o oscilador vertical corre a ' + fmt(Sx.fv, 1) + ' Hz e o sinal a ' + fmt(Sx.fvS, 2) + ' Hz — a imagem rola; gire o V-HOLD' : !Sx.travaH ? 'H-HOLD fora: ' + fmt(Sx.fh, 0) + ' Hz × ' + fmt(Sx.fhS, 0) + ' Hz — a imagem rasga; gire o H-HOLD' : 'travado pelo ajuste manual' };
  }

  /* ═════════ processamento da tela 3D (chamado por CRTFuncional.pintarTv/pintarMonitor antes da varredura) ═════════ */
  let _peq = null;
  function processar(e, o, t, monitor) {
    const cv = e.cv, g = e.ctx, w = cv.width, h = cv.height, D = decodificacao(o, monitor), c = D.c;
    /* troca de canal: a imagem some um instante e volta rolando até os osciladores travarem no sincronismo da nova emissora */
    if (!monitor) { const ch = o.canalNum != null ? +o.canalNum : null; if (e._canal314 !== undefined && e._canal314 !== ch) e._trocaT = t; e._canal314 = ch; const dtc = t - (e._trocaT || -1e9); if (dtc < 260) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return D; } if (dtc < 900) D.rola = true; }
    /* 1) cor: sem decodificar → luminância */
    if (!D.cor) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = y; } g.putImageData(im, 0, 0); }
    /* 2) linhas: a imagem tem só as linhas ativas (proporcionais à altura da textura) */
    const R = Math.max(24, Math.min(h, Math.round(h * c.ativas / 1035)));
    if (!_peq) _peq = document.createElement('canvas'); _peq.width = w; _peq.height = R; const pg = _peq.getContext('2d');
    pg.imageSmoothingEnabled = true; pg.clearRect(0, 0, w, R); pg.drawImage(cv, 0, 0, w, h, 0, 0, w, R);
    g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    /* 3) rolagem vertical (sem trava) */
    let dy = 0; if (D.rola) { dy = ((Math.floor((t / 1000) * h * (D.rolaVel || 0.35)) % h) + h) % h; }
    const desenhar = (y) => g.drawImage(_peq, 0, 0, w, R, (D.rola ? Math.sin(t / 90) * 3 : 0), y, w, h);
    desenhar(dy); if (dy) { desenhar(dy - h); g.fillStyle = '#000'; g.fillRect(0, dy - Math.round(h * 0.06), w, Math.round(h * 0.06)); }   /* barra preta = intervalo vertical */
    g.imageSmoothingEnabled = true;
    /* 4) estrutura de linhas e entrelaçamento: o campo anterior já está apagando */
    const passo = h / R, campo = Math.floor(t / (1000 / c.camp)) % 2;
    for (let r = 0; r < R; r++) {
      const y0 = r * passo; g.fillStyle = 'rgba(0,0,0,' + (passo >= 2.4 ? 0.42 : 0.18) + ')'; g.fillRect(0, y0 + passo * 0.72, w, Math.max(0.6, passo * 0.28));
      if (!c.prog && (r % 2) !== campo) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y0, w, passo); }
    }
    /* 5) barras de zumbido (rede ≠ campos) */
    if (D.zumbido) { const f = Math.abs((monitor ? c.camp : (SIS[c.sinal].hz || 60)) - c.rede) || 0.5, fase = ((t / 1000) * f * 0.12) % 1; for (let k = 0; k < 2; k++) { const yc = ((fase + k / 2) % 1) * h, gr = g.createLinearGradient(0, yc - h * 0.12, 0, yc + h * 0.12); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, yc - h * 0.12, w, h * 0.24); } }
    /* 6) selo de padrão no canto (some depois de 3 s da última troca) */
    if (performance.now() - (o._tvSeloT || 0) < 3000) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(6, 6, 150, 32); g.fillStyle = '#7CFC9A'; g.font = 'bold 11px monospace'; g.fillText(SIS[c.sis].nome + ' ' + c.lin + (c.prog ? 'p' : 'i') + ' ' + c.rede + 'Hz', 12, 19); g.fillStyle = D.rola || !D.cor ? '#fbbf24' : '#7CFC9A'; g.fillText(D.rola ? 'SEM TRAVA V' : !D.cor ? 'P&B' : 'OK', 12, 32); }
    return D;
  }

  /* ═════════ painel de propriedades ═════════ */
  function opt(v, r, sel) { return '<option value="' + v + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(r) + '</option>'; }
  function painelHtml(o) {
    const c = cfgDe(o), tv = o.tipo === 'tv-crt', D = decodificacao(o, !tv);
    return '<div class="map-panel-field" style="display:block;border:1px solid var(--border,#555);border-radius:6px;padding:6px 8px;margin-top:6px">'
      + '<div style="font-weight:700;margin-bottom:4px">📺 Padrão de vídeo (' + (tv ? 'TV' : 'monitor') + ' de tubo)</div>'
      + '<label class="map-panel-field"><span title="Decodificador de cor e padrão de varredura do aparelho">Sistema do aparelho</span><select id="crt-sis">' + ['palm', 'ntsc', 'pal', 'secam', 'pb'].map((k) => opt(k, SIS[k].nome + ' — ' + SIS[k].onde, c.sis)).join('') + '</select></label>'
      + '<label class="map-panel-field"><span title="Linhas por quadro (inclusive as do intervalo vertical)">Linhas</span><select id="crt-lin">' + ORDEM_LINHAS.map((n) => opt(n, n + ' linhas — ' + LINHAS[n].campos + ' campos/s', c.lin)).join('') + '</select></label>'
      + '<label class="map-panel-field" title="Entrelaçada 2:1: um campo com as linhas ímpares e outro com as pares; progressiva: todas a cada passada"><span>Varredura</span><select id="crt-var">' + opt('entrelacada', 'Entrelaçada 2:1 (campo ímpar + campo par)', c.prog ? 'p' : 'entrelacada') + opt('progressiva', 'Progressiva (todas as linhas em cada passada)', c.prog ? 'progressiva' : 'x') + '</select></label>'
      + '<label class="map-panel-field"><span title="Frequência da rede elétrica onde o aparelho está ligado">Rede elétrica</span><select id="crt-rede">' + opt('auto', 'Automática (' + (SIS[c.sis].hz || c.camp) + ' Hz, a do sistema)', o.tvRedeHz || 'auto') + opt('50', '50 Hz', o.tvRedeHz) + opt('60', '60 Hz', o.tvRedeHz) + '</select></label>'
      + (tv ? '<label class="map-panel-field"><span title="Padrão em que as emissoras do mapa transmitem">Sinal das emissoras</span><select id="crt-sinal">' + ['palm', 'ntsc', 'pal', 'secam'].map((k) => opt(k, SIS[k].nome + (k === 'palm' ? ' (Brasil)' : ''), c.sinal)).join('') + '</select></label>' : '')
      + (tv ? '<label class="map-panel-field"><span title="Como no aparelho de verdade, a interferência vem da antena: interna (orelha de coelho, hastes abertas ou fechadas), externa (limpa) ou nenhuma (só chiado), e da distância às emissoras. Ou fixe um nível para ver o efeito.">📶 Interferência</span><select id="crt-interf">' + [['', 'Real (pela antena e distância) — padrão'], ['nenhuma', 'Nenhuma (sinal perfeito)'], ['leve', 'Leve (um pouco de chuvisco)'], ['moderada', 'Moderada (chuvisco + fantasma)'], ['forte', 'Forte (sem cor, rasgando)'], ['chiado', 'Só chiado (sem sinal)']].map(([v, r]) => opt(v, r, o.tvInterferencia || '')).join('') + '</select></label>' : '')
      + (tv ? '<label class="map-panel-field"><span title="Automático: o aparelho trava sozinho no sinal (imagem parada). Manual: você ajusta os osciladores pelos botões V-HOLD e H-HOLD, como nos aparelhos antigos">⚙️ Sincronismo</span><select id="crt-sinc" title="Automático (trava sozinho) ou manual (V-HOLD/H-HOLD)">' + opt('', 'Automático (trava sozinho)', o.tvSincModo || '') + opt('manual', 'Manual (V-HOLD e H-HOLD)', o.tvSincModo || '') + '</select></label>'
        + '<label class="map-panel-field"><span title="V-HOLD: frequência do oscilador vertical. Fora da faixa de captura (~5 %), a imagem rola para cima ou para baixo">↕ V-HOLD</span><input id="crt-vhold" type="range" min="-1" max="1" step="0.01" value="' + (+o.tvVHold || 0) + '"' + (o.tvSincModo === 'manual' ? '' : ' disabled') + ' title="Gire até a imagem parar de rolar"></label>'
        + '<label class="map-panel-field"><span title="H-HOLD: frequência do oscilador horizontal. Fora da faixa (~3 %), a imagem rasga em faixas diagonais">↔ H-HOLD</span><input id="crt-hhold" type="range" min="-1" max="1" step="0.01" value="' + (+o.tvHHold || 0) + '"' + (o.tvSincModo === 'manual' ? '' : ' disabled') + ' title="Gire até as faixas diagonais sumirem"></label>' : '')
      + '<div style="font-size:11.5px;opacity:.85;margin:2px 0 6px">' + c.lin + ' linhas × ' + c.camp + ' campos → ' + fmt(c.fh, 0) + ' linhas por segundo (' + fmt(1e6 / c.fh, 1) + ' µs por linha), ' + fmt(c.quadros, 2) + ' quadros/s. ' + (tv ? 'Situação: ' + esc(D.motivo) + '.' : '') + '</div>'
      + '<button type="button" class="btn secondary sm" id="crt-estudo" title="Modo estudo: a tela sendo desenhada linha por linha em câmera lenta, o tubo por dentro, o sinal, os canais e os 50/60 Hz">🔬 Modo estudo (como funciona)</button>'
      + '</div>';
  }
  function painelWire(panel, o, ctx, salvar) {
    const q = (s) => panel.querySelector(s), m = (patch) => { o._tvSeloT = performance.now(); Object.assign(o, patch); try { salvar(patch); } catch (e) { /* ignora */ } };
    const sis = q('#crt-sis'); if (sis) sis.onchange = () => { const k = sis.value, L = SIS[k].linhas; m(Object.assign({ tvSistema: k }, L ? { tvLinhas: L } : {})); const l = q('#crt-lin'); if (l && L) l.value = L; };
    const lin = q('#crt-lin'); if (lin) lin.onchange = () => m({ tvLinhas: +lin.value });
    const vr = q('#crt-var'); if (vr) vr.onchange = () => m({ tvVarredura: vr.value });
    const rd = q('#crt-rede'); if (rd) rd.onchange = () => m({ tvRedeHz: rd.value === 'auto' ? null : +rd.value });
    const sn = q('#crt-sinal'); if (sn) sn.onchange = () => m({ tvSinal: sn.value });
    const it = q('#crt-interf'); if (it) it.onchange = () => m({ tvInterferencia: it.value || undefined });   /* [323ª] */
    const sc = q('#crt-sinc'); if (sc) sc.onchange = () => { m({ tvSincModo: sc.value || undefined }); ['#crt-vhold', '#crt-hhold'].forEach((k) => { const e = q(k); if (e) e.disabled = sc.value !== 'manual'; }); };   /* [324ª] */
    const vh = q('#crt-vhold'); if (vh) vh.oninput = () => m({ tvVHold: +vh.value }); const hh = q('#crt-hhold'); if (hh) hh.oninput = () => m({ tvHHold: +hh.value });
    const es = q('#crt-estudo'); if (es) es.onclick = () => estudo({ obj: o });
  }
  function ligarPainel() {
    const O = window.ObjDet; if (!O || !O.REG) return false; let n = 0;
    ['tv-crt', 'monitor-crt'].forEach((t) => {
      const d = O.REG[t]; if (!d) return; n++; if (d._crt314) return; d._crt314 = true;
      const pe = d.painelExtra, we = d.wireExtra;
      d.painelExtra = function (obj) { return (pe ? (pe.apply(this, arguments) || '') : '') + painelHtml(obj); };
      d.wireExtra = function (panel, obj, ctx, salvar) { if (we) { try { we.apply(this, arguments); } catch (e) { /* ignora */ } } painelWire(panel, obj, ctx, salvar); };
    });
    return n === 2;
  }

  /* ═════════ MODO ESTUDO ═════════ */
  let J = null;
  const css = () => {
    if (document.getElementById('crt314-css')) return; const s = document.createElement('style'); s.id = 'crt314-css';
    s.textContent = '.crtE{position:fixed;inset:3vh 3vw;z-index:10010;background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;font:13px system-ui,sans-serif;overflow:hidden}'
      + '.crtE header{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #1e293b;flex-wrap:wrap}.crtE header b{font-size:15px}.crtE .abas{display:flex;gap:4px;flex-wrap:wrap}.crtE .abas button,.crtE .bt{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit}'
      + '.crtE .abas button.on{background:#2563eb;border-color:#3b82f6}.crtE .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:6px 12px;border-bottom:1px solid #1e293b;font-size:12px}.crtE .ctl select,.crtE .ctl input{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:5px;padding:2px 4px}'
      + '.crtE main{flex:1;display:flex;min-height:0}.crtE .palco{flex:1.4;display:flex;align-items:center;justify-content:center;background:#000;min-width:0;position:relative}.crtE canvas{max-width:100%;max-height:100%}'
      + '.crtE .txt{flex:1;overflow:auto;padding:10px 14px;line-height:1.5;min-width:260px;border-left:1px solid #1e293b}.crtE .txt h4{margin:10px 0 4px;color:#93c5fd}.crtE .txt p{margin:4px 0}.crtE .info{position:absolute;left:8px;top:8px;font:12px ui-monospace,monospace;background:rgba(0,0,0,.6);padding:4px 7px;border-radius:6px;color:#a7f3d0;pointer-events:none;white-space:pre}'
      + '.crtE .rot[hidden]{display:none}.crtE .rot{display:flex;gap:6px;align-items:center;padding:6px 12px;border-top:1px solid #1e293b;background:#0f172a}.crtE .rot .passo{flex:1;font-size:12.5px}'
      + '@media (max-width:760px){.crtE{inset:0;border-radius:0}.crtE main{flex-direction:column}.crtE .txt{border-left:0;border-top:1px solid #1e293b;max-height:40%}}';
    document.head.appendChild(s);
  };
  const TEXTOS = {
    varredura: '<h4>A tela é desenhada por um ponto só</h4><p>No tubo, um feixe de elétrons acende o fósforo onde bate. As bobinas do jugo o levam da esquerda para a direita (uma <b>linha</b>) e, bem mais devagar, de cima para baixo (um <b>campo</b>). No fim de cada linha o feixe é apagado e volta rápido (<b>retraço horizontal</b>, as linhas tracejadas); no fim do campo, volta ao topo (<b>retraço vertical</b>).</p><p><b>Entrelaçada 2:1</b>: o 1º campo desenha as linhas ímpares e o 2º as pares — metade das linhas por vez, o dobro de "piscadas" por segundo, sem dobrar a faixa do canal. <b>Progressiva</b>: todas as linhas em cada passada (a frequência horizontal dobra).</p><p>Em 525 linhas/60 campos são 15 734 linhas por segundo: uma linha leva 63,5 µs. Use a <b>velocidade</b> para ver: em 1/100 000× uma linha leva mais de 6 s. A <b>persistência</b> imita o fósforo, que apaga em milissegundos — o olho é que "junta" os campos.</p>',
    dentro: '<h4>Por dentro do tubo (CRT)</h4><p><b>Canhão</b> no pescoço: filamento aquecido (o brilho laranja), 3 <b>catodos</b> (R, G, B) que soltam elétrons, a grade G1 (controla a quantidade = brilho de cada ponto, comandada pelo sinal de vídeo), G2 (screen), G3 (foco) e o <b>anodo</b> de ~25 kV (a ventosa com o fio vermelho grosso, que vem do flyback).</p><p><b>Jugo de deflexão</b>: bobinas horizontais (dente de serra a 15,7 kHz) e verticais (dente de serra a 50/60 Hz). O <b>flyback</b> é o transformador da saída horizontal: no retraço ele gera a alta tensão.</p><p><b>Máscara de sombra</b>: chapa furada a ~1 cm do vidro; cada um dos 3 feixes só enxerga, pelos furos, o fósforo da sua cor (tríades R, G, B). A <b>bobina desmagnetizadora</b> (degauss) desmagnetiza a máscara ao ligar.</p>',
    tela: '<h4>A tela inteira, ponto a ponto</h4><p>A face interna do vidro é coberta por centenas de milhares de pontinhos de <b>fósforo</b> em grupos de três — vermelho, verde e azul: as <b>tríades</b>. Logo atrás fica a <b>máscara de sombra</b>, uma chapa de aço (invar) com um furo por tríade: os três feixes do canhão chegam por ângulos um pouco diferentes e, pelo furo, cada um só alcança o fósforo da sua cor. Na <b>grade de abertura</b> (Trinitron, Sony, 1968) são faixas verticais contínuas e fios esticados; na <b>máscara de fendas</b>, fendas alongadas (comum nas TVs dos anos 80–90).</p>'
      + '<p>Numa TV de 20" a distância entre tríades (dot pitch) é de ~0,7–0,8 mm: ~530 tríades na largura; num monitor, ~0,25–0,28 mm. Note que as <b>linhas</b> da varredura não coincidem com as fileiras de tríades: o feixe é mais largo que um ponto e acende várias tríades de uma vez — a resolução vem da largura de faixa do sinal, não da máscara.</p>'
      + '<p><b>Tela arredondada</b> (calota esférica): mais fácil de fazer resistir ao vácuo e de alinhar a máscara (que acompanha a curva); a imagem "estica" um pouco nas bordas. <b>Tela plana</b> (anos 90): vidro mais grosso, máscara tensionada, sem reflexos curvos. Use a <b>Ampliação</b> e a <b>Velocidade</b> para ver o feixe acendendo ponto a ponto, linha a linha; no <b>3D</b>, o tubo em corte com os três feixes convergindo.</p>',
    sinal: '<h4>Uma linha de vídeo composto</h4><p><b>Sincronismo horizontal</b> (−40 IRE, 4,7 µs): avisa o fim da linha. <b>Pórtico</b> com a <b>salva de cor</b> (burst, ~9 ciclos da subportadora): a referência de fase para decodificar a cor. Depois, a <b>luminância</b> (brilho, 0–100 IRE) com a <b>crominância</b> por cima (a subportadora modulada em amplitude e fase: saturação e matiz).</p><p>No <b>intervalo vertical</b> vêm os pulsos equalizadores e o sincronismo vertical (longo), que trava o oscilador vertical. Se o número de linhas/campos do aparelho não bate com o do sinal, ele não trava: a imagem rola.</p>',
    canais: '<h4>Trocar de canal</h4><p>A antena entrega todas as emissoras ao mesmo tempo. O <b>sintonizador</b> (a caixa metálica com a entrada da antena) tem um amplificador de RF, um <b>oscilador local</b> e um misturador: escolher um canal é escolher a frequência do oscilador = portadora de vídeo do canal + <b>FI</b> (45,75 MHz no sistema M; 38,9 MHz no PAL B/G). A diferença cai sempre na mesma FI, onde ficam os filtros e os amplificadores — por isso todo canal passa pelo mesmo caminho depois.</p><p>Nos aparelhos antigos, o <b>seletor rotativo</b> trocava as bobinas (o "clec"); nos novos, um diodo varicap muda a capacitância com a tensão de sintonia, e a memória guarda as tensões dos canais. Ao trocar, a imagem some um instante: o oscilador vertical e o horizontal precisam travar de novo no sincronismo da nova emissora.</p>',
    rede: '<h4>Da usina à tomada</h4><p><b>Gerador</b> (na usina): o rotor é um eletroímã girando dentro das bobinas do estator; o <b>fluxo magnético</b> que atravessa cada espira cresce, diminui e inverte — e isso empurra os elétrons do fio ora para um lado, ora para o outro (lei de Faraday). Com 2 polos, 3600 rotações por minuto dão 60 Hz (3000 rpm dão 50 Hz). O <b>transformador elevador</b> sobe a tensão (13,8 kV → 138 a 500 kV) para a corrente ficar pequena e perder pouco nas <b>linhas de transmissão</b>; nas <b>subestações abaixadoras</b> ela desce (→ 13,8 kV, a rede de distribuição das ruas) e o <b>transformador do poste</b> entrega 127/220 V à casa, pelo ramal, o medidor e o quadro.</p><p><b>Visão dos elétrons:</b> no cobre, os elétrons livres já se agitam ao acaso (milhares de km/s); a tensão alternada só soma um pequeno "vai e vem" — de micrômetros, 60 vezes por segundo. A energia não é levada pelos elétrons viajando da usina até a casa: ela vai pelo <b>campo eletromagnético</b> em volta dos fios, quase à velocidade da luz. Use a <b>Velocidade</b> (1/50× ≈ um ciclo por segundo) para ver a troca de sentido.</p>'
      + '<h4>Por que o rotor pode parecer parado, tremendo ou girando ao contrário?</h4><p>A tela não mostra o movimento contínuo: mostra <b>fotos</b>, uma a cada quadro (60 por segundo num monitor comum). Entre duas fotos o olho liga cada peça à posição <b>mais próxima</b>. Se o rotor deu uma volta inteira nesse intervalo, as fotos saem iguais e ele parece <b>parado</b>; se deu quase uma volta, parece girar <b>devagar e para trás</b>; se o tempo entre os quadros oscila, ele <b>treme</b>. É o efeito das rodas das carroças nos filmes de faroeste (amostragem no tempo). A 3600 rpm, um rotor visto a 60 quadros por segundo dá exatamente 1 volta por quadro.</p>'
      + '<p>No mundo real, sob luz contínua, o rotor rápido vira um <b>borrão</b>, porque o olho (e o filme, com o obturador aberto) soma tudo o que passou naquele instante. O botão <b>🌀 Giro rápido</b> faz essa conta: cada quadro mostra a média de todas as posições que o rotor ocupou desde o quadro anterior — quanto maior a velocidade, mais comprido o borrão, até virar um disco. Desligado, você vê o efeito da tela, e o canto do desenho informa o giro real e o giro aparente. Sob lâmpadas que piscam (100 ou 120 vezes por segundo) o engano acontece até ao vivo: por isso é perigoso em tornos e serras.</p>'
      + '<h4>50 Hz, 60 Hz e os campos</h4><p>O número de campos por segundo foi escolhido igual à frequência da <b>rede elétrica</b> (60 Hz nas Américas e no Japão; 50 Hz na Europa): a fonte do aparelho antigo deixava um resto de 50/60 Hz (ripple) e os transformadores espalhavam campo magnético. Com os campos na mesma frequência, essa sujeira ficava <b>parada</b> na tela, quase invisível; com frequências diferentes, aparecem <b>barras de zumbido</b> correndo. A iluminação dos estúdios (que pisca a 100/120 Hz) também não "bate" com a câmera.</p><p>Por isso 625/50 (Europa) e 525/60 (EUA, Japão, Brasil). O PAL-M é o PAL "encaixado" no 525/60 brasileiro. A cor NTSC trocou 60 por 59,94 campos para a subportadora não interferir no som.</p>',
  };
  const ROTEIRO = [
    { aba: 'dentro', t: 'Esta é a TV de tubo aberta, ainda ligada. No pescoço do tubo fica o canhão de elétrons: o filamento aceso aquece três catodos — vermelho, verde e azul.', vel: 0 },
    { aba: 'dentro', t: 'Os elétrons são acelerados por cerca de vinte e cinco mil volts, vindos do flyback pelo fio vermelho até a ventosa do anodo. O jugo de bobinas desvia o feixe.', vel: 0 },
    { aba: 'varredura', t: 'Em câmera lenta: o feixe desenha uma linha da esquerda para a direita, apaga, volta, e desenha a próxima. Cada linha leva sessenta e três microssegundos.', vel: 2e-5 },
    { aba: 'varredura', t: 'No modo entrelaçado, o primeiro campo desenha as linhas ímpares e o segundo, as pares. Sessenta campos por segundo no Brasil, cinquenta na Europa.', vel: 3e-4 },
    { aba: 'sinal', t: 'O sinal de cada linha traz o pulso de sincronismo, a salva de cor que serve de referência, e o brilho com a cor por cima.', vel: 0 },
    { aba: 'canais', t: 'Para trocar de canal, o sintonizador muda o oscilador local; a emissora escolhida cai sempre na mesma frequência intermediária, e os osciladores travam de novo.', vel: 0 },
    { aba: 'rede', t: 'Os campos seguem a rede elétrica: sessenta hertz aqui, cinquenta na Europa. Com frequências diferentes, aparecem barras de zumbido correndo pela tela.', vel: 0.004 },
  ];
  function falar(txt, on) { try { if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; const v = speechSynthesis.getVoices().find((x) => /^pt/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }

  /** imagem de teste (cartela) de um sistema */
  function cartela(W, H, cor) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const barras = cor ? ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'] : ['#c0c0c0', '#a8a8a8', '#8f8f8f', '#767676', '#5e5e5e', '#454545', '#2c2c2c'];
    barras.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * W / 7, 0, W / 7 + 1, H * 0.62); });
    g.fillStyle = '#111'; g.fillRect(0, H * 0.62, W, H * 0.38); g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H * 0.5, H * 0.3, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgb(' + [i * 36, i * 36, i * 36] + ')'; g.fillRect(i * W / 8, H * 0.8, W / 8 + 1, H * 0.2); }
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(H * 0.08) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('TESTE', W / 2, H * 0.72);
    return cv;
  }

  const TAU2 = Math.PI * 2;
  function estudo(opc) {
    opc = opc || {}; fechar(); css();
    const o = opc.obj || {}, ini = cfgDe(o);
    const st = { sis: ini.sis, lin: ini.lin, prog: ini.prog, rede: ini.rede, vel: 2e-5, pers: 0.6, aba: opc.aba || 'varredura', tau: 0, rodando: true, ult: performance.now(), roteiro: opc.roteiro ? 0 : -1, voz: !!opc.voz, tipo: o.tipo || 'tv-crt' };
    const el = document.createElement('div'); el.className = 'crtE';
    el.innerHTML = '<header><b>🔬 Modo estudo — ' + (st.tipo === 'monitor-crt' ? 'monitor' : 'TV') + ' de tubo (CRT)</b><div class="abas">'
      + [['varredura', '📺 Varredura'], ['dentro', '⚡ Por dentro'], ['tela', '🔴🟢🔵 Tela e tríades'], ['sinal', '〰️ Sinal'], ['canais', '📡 Canais'], ['rede', '🔌 50/60 Hz']].map(([k, r]) => '<button data-aba="' + k + '">' + r + '</button>').join('')
      + '</div><span style="flex:1"></span><button class="bt" data-a="roteiro" title="O aparelho aberto, funcionando, explicado passo a passo">▶ Roteiro guiado</button><label style="font-size:12px"><input type="checkbox" data-a="voz"' + (st.voz ? ' checked' : '') + '> 🔊 voz</label><button class="bt" data-a="fechar" title="Fechar (Esc)">✕</button></header>'
      + '<div class="ctl"><label title="Decodificador de cor e padrão do aparelho (PAL-M é o do Brasil)">Sistema <select data-k="sis">' + ['palm', 'ntsc', 'pal', 'secam', 'pb'].map((k) => opt(k, SIS[k].nome, st.sis)).join('') + '</select></label>'
      + '<label title="Linhas por quadro (com as do intervalo vertical); o sinal das emissoras é o do sistema">Linhas <select data-k="lin">' + ORDEM_LINHAS.map((n) => opt(n, n, st.lin)).join('') + '</select></label>'
      + '<label title="Entrelaçada: campo ímpar e campo par; progressiva: todas as linhas a cada passada">Varredura <select data-k="prog">' + opt('0', 'entrelaçada', st.prog ? 1 : 0) + opt('1', 'progressiva', st.prog ? 1 : 0) + '</select></label>'
      + '<label title="Frequência da rede elétrica onde o aparelho está ligado">Rede <select data-k="rede">' + opt(50, '50 Hz', st.rede) + opt(60, '60 Hz', st.rede) + '</select></label>'
      + '<label title="1× = tempo real; 1/1 000 000× = uma linha a cada ~1 minuto">Velocidade <input type="range" data-k="vel" min="-6" max="0" step="0.05"> <span data-v="vel"></span></label>'
      + '<label title="Quanto o fósforo demora para apagar (na câmera lenta)">Persistência <input type="range" data-k="pers" min="0" max="0.98" step="0.01" value="' + st.pers + '"></label>'
      + '<label title="Automático: trava sozinho no sinal. Manual: gire V-HOLD e H-HOLD (o ajuste dos osciladores que levam o feixe) até a imagem parar">Sincronismo <select data-x="sinc"><option value="">automático</option><option value="manual">manual</option></select></label>'
      + '<label title="V-HOLD: frequência do oscilador vertical — fora da faixa de captura (~5 %) a imagem rola">V-HOLD <input type="range" data-x="vh" min="-1" max="1" step="0.01" value="0" disabled></label>'
      + '<label title="H-HOLD: frequência do oscilador horizontal — fora da faixa (~3 %) a imagem rasga em faixas diagonais">H-HOLD <input type="range" data-x="hh" min="-1" max="1" step="0.01" value="0" disabled></label>'
      + '<button class="bt" data-a="pausa" title="Pausar/continuar">⏸</button><button class="bt" data-a="linha" title="Avança uma linha">+1 linha</button><button class="bt" data-a="campo" title="Avança um CAMPO inteiro (1/50 ou 1/60 s): o feixe desenha de uma vez todas as linhas de uma passada de cima a baixo — no entrelaçado, metade das linhas (as ímpares ou as pares; o próximo clique completa o quadro com a outra metade); no progressivo, a tela toda">+1 campo</button></div><div class="ctl" data-ctl2 hidden></div>'
      + '<main><div class="palco"><canvas width="640" height="480"></canvas><div class="info"></div></div><div class="txt"></div></main>'
      + '<div class="rot" hidden><button class="bt" data-a="ant">◀</button><span class="passo"></span><button class="bt" data-a="prox">▶</button></div>';
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), info = el.querySelector('.info'), txt = el.querySelector('.txt');
    const fos = document.createElement('canvas'); fos.width = 640; fos.height = 480; const fg = fos.getContext('2d'); fg.fillStyle = '#000'; fg.fillRect(0, 0, 640, 480);
    let img = cartela(640, 480, st.sis !== 'pb'), imgDados = img.getContext('2d').getImageData(0, 0, 640, 480).data;
    const vel = el.querySelector('[data-k="vel"]'); vel.value = Math.log10(st.vel);
    const mostrarVel = () => { const v = Math.pow(10, +vel.value); st.vel = v; el.querySelector('[data-v="vel"]').textContent = v >= 0.999 ? '1×' : '1/' + fmt(Math.round(1 / v), 0) + '×'; };
    mostrarVel(); vel.oninput = mostrarVel;
    el.querySelector('[data-k="pers"]').oninput = (e) => { st.pers = +e.target.value; };
    el.querySelectorAll('.ctl select').forEach((s) => { s.onchange = () => { const k = s.dataset.k; if (k === 'sis') { st.sis = s.value; if (SIS[s.value].linhas) { st.lin = SIS[s.value].linhas; st.rede = SIS[s.value].hz; el.querySelector('[data-k="lin"]').value = st.lin; el.querySelector('[data-k="rede"]').value = st.rede; } img = cartela(640, 480, st.sis !== 'pb'); imgDados = img.getContext('2d').getImageData(0, 0, 640, 480).data; } else if (k === 'lin') st.lin = +s.value; else if (k === 'prog') st.prog = s.value === '1'; else if (k === 'rede') st.rede = +s.value; st.tau = Math.round(st.lin * 0.08 / (st.prog ? 1 : 2) + 1) / fhDe(); fg.fillStyle = '#000'; fg.fillRect(0, 0, 640, 480); }; });
    const rolT = {}, jaFoi = {};   /* [375ª H] rolagem do texto por aba e 1ª visita */
    const aba = (k) => { if (st.aba) rolT[st.aba] = txt.scrollTop; st.aba = k; el.querySelectorAll('.abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === k)); txt.innerHTML = TEXTOS[k] + rodapeTexto(); txt.scrollTop = rolT[k] || 0; opcoesAba(k); jaFoi[k] = true; };
    /* [323ª] opções de cada aba (segunda linha de controles) e o 3D das abas Tela e 50/60 Hz */
    const X = window.CRTEstudoExtras, ctl2 = el.querySelector('[data-ctl2]'), palco = el.querySelector('.palco');
    let giro0 = true; try { giro0 = localStorage.getItem('crtGiro375') !== '0'; } catch (e) { /* ignora */ }
    Object.assign(st, { giro: giro0, canal: 0, canalT: 0, canalAuto: true, canalSobre: -1, tD: 0, passoD: 0, passoTau: 0, sinc: true, vista: '2d', masc: 'delta', curva: true, zoom: 1, seguir: true, eletrons: true, tr: 0, t3: null, r3: null });
    const fechar3D = () => { ['t3', 'r3'].forEach((k) => { if (st[k]) { try { st[k].destruir(); } catch (e) { /* ignora */ } st[k] = null; } }); cv.style.visibility = ''; };
    const abrir3D = () => {
      fechar3D(); if (st.vista !== '3d' || !X || !window.Mini3D) return; const aba0 = st.aba;
      Mini3D.pronto().then(() => {
        if (J !== el || st.vista !== '3d' || st.aba !== aba0 || st.t3 || st.r3) return;
        if (st.aba === 'tela') st.t3 = X.tela3D(palco, fos, { curva: st.curva, mascara: st.masc });
        else if (st.aba === 'rede') st.r3 = X.rede3D(palco, st);
        if (st.t3 || st.r3) { cv.style.visibility = 'hidden'; info.style.zIndex = 3; }
      }).catch(() => { info.textContent = '3D indisponível neste navegador'; });
    };
    const sel = (k, rot, ops, v, fn) => { const l = document.createElement('label'); l.innerHTML = rot + ' <select>' + ops.map(([a, b]) => opt(a, b, v)).join('') + '</select>'; l.querySelector('select').onchange = (e) => fn(e.target.value); ctl2.appendChild(l); return l; };
    const chk = (rot, v, fn, tit) => { const l = document.createElement('label'); l.innerHTML = '<input type="checkbox"' + (v ? ' checked' : '') + '> ' + rot; if (tit) l.title = tit; l.querySelector('input').onchange = (e) => fn(e.target.checked); ctl2.appendChild(l); return l; };
    function opcoesAba(k) {
      fechar3D(); ctl2.innerHTML = ''; ctl2.hidden = !(k === 'dentro' || k === 'tela' || k === 'rede' || k === 'canais'); cv.style.cursor = '';
      if (k === 'dentro') chk('🔗 sincronizar com a Varredura', st.sinc, (v) => { st.sinc = v; }, 'Ligado: o feixe, as correntes do jugo e a tela seguem o mesmo tempo e as mesmas linhas da aba Varredura. Desligado: o feixe desce a tela num passo mais fácil de ver. Nos dois casos vale a Velocidade');
      if (k === 'canais') {   /* [375ª I] */
        const lc = sel('canal', 'Canal', CANAIS_BR.map(([c]) => [String(c), String(c)]), String(CANAIS_BR[st.canal][0]), (v) => escolherCanal(CANAIS_BR.findIndex(([c]) => String(c) === v))); st.selCanal = lc.querySelector('select');
        chk('trocar sozinho', st.canalAuto, (v) => { st.canalAuto = v; }, 'Passa ao próximo canal a cada poucos segundos, a partir do escolhido');
      }
      if (k === 'tela') {
        sel('vista', 'Vista', [['2d', '2D (a tela de frente)'], ['3d', '3D (o tubo em corte)']], st.vista, (v) => { st.vista = v; abrir3D(); });
        sel('masc', 'Máscara', Object.entries(X ? X.MASCARAS : { delta: 'delta' }), st.masc, (v) => { st.masc = v; if (st.t3) st.t3.mascara(v); });
        sel('curva', 'Tela', [['1', 'arredondada (calota)'], ['0', 'plana']], st.curva ? '1' : '0', (v) => { st.curva = v === '1'; if (st.t3) st.t3.curva(st.curva); });
        const z = document.createElement('label'); z.title = 'Ampliação da vista 2D (1× = a tela inteira, ~530 tríades na largura de uma TV de 20")'; z.innerHTML = 'Ampliação <input type="range" min="0" max="1.8" step="0.01" value="' + Math.log10(st.zoom || 1) + '"> <span>' + (st.zoom || 1).toFixed(st.zoom < 10 ? 1 : 0).replace('.', ',') + '×</span>'; const zi = z.querySelector('input'); zi.oninput = () => { st.zoom = Math.pow(10, +zi.value); z.querySelector('span').textContent = st.zoom.toFixed(st.zoom < 10 ? 1 : 0).replace('.', ',') + '×'; }; ctl2.appendChild(z);
        chk('seguir o feixe', st.seguir, (v) => { st.seguir = v; });
        if (st.vista === '3d') abrir3D();
      }
      if (k === 'rede') {
        sel('vista', 'Vista', [['2d', '2D (esquema)'], ['3d', '3D (usina → casa)']], st.vista, (v) => { st.vista = v; abrir3D(); });
        chk('⚛ visão dos elétrons', st.eletrons, (v) => { st.eletrons = v; });
        chk('🌀 giro rápido', st.giro, (v) => { st.giro = v; try { localStorage.setItem('crtGiro375', v ? '1' : '0'); } catch (e) { /* ignora */ } }, 'Ligado: o que gira ou vibra depressa vira um borrão, de acordo com a velocidade (vale no 2D e no 3D). Desligado: cada quadro mostra uma posição só, e o rotor pode parecer parado, tremendo ou girando ao contrário');
        if (!jaFoi.rede && st.vel < 0.004) { vel.value = Math.log10(0.02); mostrarVel(); }   /* 60 Hz a 1/50×: pouco mais de 1 ciclo por segundo */
        if (st.vista === '3d') abrir3D();
      }
    }
    const rodapeTexto = () => { const L = LINHAS[st.lin], S = SIS[st.sis]; return '<h4>Agora: ' + esc(S.nome) + ', ' + st.lin + ' linhas ' + (st.prog ? 'progressivas' : 'entrelaçadas') + ', rede ' + st.rede + ' Hz</h4><p><b>' + st.lin + ' linhas</b>: ' + esc(L.onde) + '. ' + esc(L.obs) + '</p><p><b>' + esc(S.nome) + '</b> (' + esc(S.onde) + '; subportadora ' + esc(S.sub) + '): ' + esc(S.cor) + '</p>'; };
    el.querySelectorAll('.abas button').forEach((b) => { b.onclick = () => { if (st.aba !== b.dataset.aba) aba(b.dataset.aba); }; });
    const passoRot = (i) => { const R = ROTEIRO; if (i < 0 || i >= R.length) { Roteiro375.cancelar(st); st.roteiro = -1; el.querySelector('.rot').hidden = true; return; } st.roteiro = i; const p = R[i]; el.querySelector('.rot').hidden = false; el.querySelector('.rot .passo').textContent = (i + 1) + '/' + R.length + ' — ' + p.t; aba(p.aba); if (p.vel) { vel.value = Math.log10(p.vel); mostrarVel(); } falar(p.t, st.voz); Roteiro375.agendar(st, () => { if (J === el && st.roteiro === i) passoRot(i + 1); }, Math.max(9000, p.t.length * 75)); };   /* [375ª I] roteiro que pausa e continua (js/roteiro-pausavel-375.js) */
    Roteiro375.ligar(st, { topo: el.querySelector('[data-a="roteiro"]'), barra: el.querySelector('.rot'), comecar: () => passoRot(0), encerrar: () => passoRot(-1) });
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'fechar') fechar(); else if (k === 'pausa') { st.rodando = !st.rodando; a.textContent = st.rodando ? '⏸' : '▶'; }
      else if (k === 'linha') st.tau += 1 / fhDe(); else if (k === 'campo') st.tau += 1 / camposDe();   /* [323ª] um campo = 1/(campos por segundo do padrão) — antes usava a rede elétrica, que pode ser diferente */
      else if (k === 'roteiro') passoRot(0); else if (k === 'prox') passoRot(st.roteiro + 1); else if (k === 'ant') passoRot(Math.max(0, st.roteiro - 1));
    });
    el.querySelector('[data-a="voz"]').onchange = (e) => { st.voz = e.target.checked; if (!st.voz) try { speechSynthesis.cancel(); } catch (er) { /* ignora */ } };
    const tecla = (e) => { if (e.key === 'Escape' && J === el) { e.stopPropagation(); fechar(); } }; document.addEventListener('keydown', tecla, true); el._tecla = tecla;
    /* [324ª] sincronismo manual (V-HOLD / H-HOLD) no estudo */
    /* [375ª I] "na aba 'Por dentro', deve ir de acordo com a 'Velocidade'" — CAUSA: este ajuste usava o mesmo nome (st.sinc) da caixa
       "sincronizar com a Varredura" e a apagava ao abrir a janela: a caixa aparecia marcada, mas o desenho corria num relógio próprio, de
       velocidade fixa. O sincronismo manual passou a se chamar sincHold, e o relógio próprio agora também é multiplicado pela Velocidade. */
    Object.assign(st, { sincHold: '', vh: 0, hh: 0, rolaFase: 0 });
    { const sc = el.querySelector('[data-x="sinc"]'), vhI = el.querySelector('[data-x="vh"]'), hhI = el.querySelector('[data-x="hh"]');
      sc.onchange = () => { st.sincHold = sc.value; vhI.disabled = hhI.disabled = sc.value !== 'manual'; }; vhI.oninput = () => { st.vh = +vhI.value; }; hhI.oninput = () => { st.hh = +hhI.value; }; }
    const camposDe = () => LINHAS[st.lin].campos, fhDe = () => (st.prog ? st.lin * camposDe() : st.lin * camposDe() / 2);
    st.tau = Math.round(st.lin * 0.08 / (st.prog ? 1 : 2) + 1) / fhDe();   /* começa logo depois do intervalo vertical (já na 1ª linha visível) */
    aba(st.aba); if (st.roteiro === 0) passoRot(0);

    /* ── desenho por quadro ── */
    let lastLinha = 0;
    function quadroVarredura(dtReal, desenhar) {
      const N = st.lin, fh = fhDe(), linhasCampo = st.prog ? N : N / 2, vbl = Math.round(N * 0.08);
      const tau0 = st.tau; if (st.rodando) st.tau += dtReal * st.vel; const tau1 = st.tau; st.passoTau = tau1 - tau0;
      const l0 = Math.floor(tau0 * fh), l1 = Math.floor(tau1 * fh), xf1 = tau1 * fh - l1;
      /* persistência do fósforo: escurece um pouco a cada quadro, mais quando a câmera lenta é forte */
      const k = st.vel >= 0.05 ? 0.3 : Math.min(0.5, (1 - st.pers) * dtReal * 2); fg.fillStyle = 'rgba(0,0,0,' + k + ')'; fg.fillRect(0, 0, 640, 480);
      const H = 480, alturaLinha = H / (N - vbl) * (st.prog ? 1 : 2) * 0.5 * (st.prog ? 2 : 1);
      const yDe = (li) => { const nc = Math.floor(li / linhasCampo), ln = li - nc * linhasCampo, ativa = ln - vbl / (st.prog ? 1 : 2); if (ativa < 0) return null; const campo = st.prog ? 0 : nc % 2; const yv = st.prog ? ativa : ativa * 2 + campo; return yv / (N - vbl) * H; };
      const SxE = sincronismo({ lin: N, camp: LINHAS[N].campos, prog: st.prog }, SIS[st.sis].linhas || 525, SIS[st.sis].hz || 60, st.sincHold, st.vh, st.hh);
      if (st.rodando) st.rolaFase = (st.rolaFase + dtReal * st.vel * SxE.rolaVel) % 1;   /* [324ª] V-HOLD fora: o quadro escorrega */
      st.sx = SxE;
      const pintarLinha = (li, x0, x1) => { const y = yDe(li); if (y == null || y >= H) return; const yy = Math.floor(y), hh = Math.max(1, Math.round(H / (N - vbl) * 0.8)); const xs = Math.floor(x0 * 640), xe = Math.ceil(x1 * 640); if (xe <= xs) return;
        const sy = ((Math.floor(yy + st.rolaFase * H) % H) + H) % H, dx = SxE.rasgo ? Math.round(SxE.rasgo * (((yy / H) * 2.5 + st.tau * 0.9) % 1 - 0.5) * 0.6 * 640) : 0;
        if (dx) { const a = ((xs + dx) % 640 + 640) % 640, w = xe - xs; if (a + w <= 640) fg.drawImage(img, a, sy, w, hh, xs, yy, w, hh); else { const w1 = 640 - a; fg.drawImage(img, a, sy, w1, hh, xs, yy, w1, hh); fg.drawImage(img, 0, sy, w - w1, hh, xs + w1, yy, w - w1, hh); } }
        else fg.drawImage(img, xs, sy, xe - xs, hh, xs, yy, xe - xs, hh); };
      const maxL = Math.min(l1 - l0, 4000);
      if (l1 === l0) pintarLinha(l1, tau0 * fh - l0, xf1);
      else { pintarLinha(l0, tau0 * fh - l0, 1); for (let li = l1 - maxL + 1; li < l1; li++) pintarLinha(li, 0, 1); pintarLinha(l1, 0, xf1); }
      lastLinha = l1; void alturaLinha;
      { const yf = yDe(l1); st.feixe = { x: xf1, y: yf == null || yf >= H ? null : yf + 1, linha: Math.floor(l1 - Math.floor(l1 / linhasCampo) * linhasCampo) + 1, campo: Math.floor(l1 / linhasCampo) % 2 }; }   /* [323ª] posição do feixe para as abas Por dentro e Tela */
      if (desenhar === false) return;
      g.drawImage(fos, 0, 0);
      /* ponto do feixe e retraço */
      const y = yDe(l1);
      if (st.vel < 0.01 && y != null) { g.fillStyle = '#fff'; g.shadowColor = '#9ff'; g.shadowBlur = 12; g.beginPath(); g.arc(xf1 * 640, y + 1, 3, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,80,80,.55)'; const yp = yDe(l1 - 1); if (yp != null && xf1 < 0.25) { g.beginPath(); g.moveTo(640, yp); g.lineTo(0, y); g.stroke(); } g.setLineDash([]); }
      else if (y == null && st.vel < 0.01) { g.fillStyle = 'rgba(255,80,80,.8)'; g.font = '14px sans-serif'; g.fillText('retraço vertical (feixe apagado, voltando ao topo)', 20, 30); }
      const nc = Math.floor(l1 / linhasCampo), ln = l1 - nc * linhasCampo;
      info.textContent = SIS[st.sis].nome + '  ' + N + (st.prog ? 'p' : 'i') + '  ' + LINHAS[N].campos + ' campos/s  rede ' + st.rede + ' Hz\nlinha ' + (Math.floor(ln) + 1) + ' de ' + Math.round(linhasCampo) + (st.prog ? '' : '  · campo ' + (nc % 2 === 0 ? 'ímpar (1)' : 'par (2)')) + '\nf_H = ' + fmt(fh, 0) + ' Hz  · 1 linha = ' + fmt(1e6 / fh, 1) + ' µs  · tempo simulado ' + fmt(st.tau * 1000, 3) + ' ms';
      if (st.rede !== LINHAS[N].campos) { const f = Math.abs(st.rede - LINHAS[N].campos), yc = ((performance.now() / 1000 * f * 0.1) % 1) * H, gr = g.createLinearGradient(0, yc - 60, 0, yc + 60); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, yc - 60, 640, 120); g.fillStyle = '#fbbf24'; g.font = '13px sans-serif'; g.fillText('barra de zumbido: rede ' + st.rede + ' Hz × ' + LINHAS[N].campos + ' campos/s', 12, H - 12); }
    }
    /* [375ª I] a tela da TV das abas 50/60 Hz: a mesma imagem da Varredura (faixas, TESTE, varredura em andamento e barra de zumbido) */
    const telaTV = document.createElement('canvas'); telaTV.width = 320; telaTV.height = 240; const tg = telaTV.getContext('2d');
    function pintarTV() {
      tg.drawImage(fos, 0, 0, 320, 240); const c = LINHAS[st.lin].campos;
      if (st.rede !== c) { const yc = ((performance.now() / 1000 * Math.abs(st.rede - c) * 0.1) % 1) * 240, gr = tg.createLinearGradient(0, yc - 30, 0, yc + 30); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); tg.fillStyle = gr; tg.fillRect(0, yc - 30, 320, 60); }
    }
    /* [375ª I] aba Canais: "os retângulos que representam os canais … ao clicar neles, deve ativá-los, para que continue a partir daquele que
       foi clicado" — CAUSA: o canal saía da hora do relógio (a cada 2,6 s), sem estado; agora há um canal escolhido e um tempo próprio */
    const Xc = (mhz) => 20 + (mhz - 50) / 170 * 600;
    function escolherCanal(i) { if (i < 0) return; st.canal = i; st.canalT = 0; if (st.selCanal) st.selCanal.value = String(CANAIS_BR[i][0]); }
    const canalEm = (e) => { if (st.aba !== 'canais') return -1; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 640, y = (e.clientY - r.top) / r.height * 480; if (y < 350 || y > 444) return -1; return CANAIS_BR.findIndex(([, m]) => x >= Xc(m - 1.25) && x < Xc(m + 4.75)); };
    cv.addEventListener('pointermove', (e) => { if (st.aba !== 'canais') return; st.canalSobre = canalEm(e); cv.style.cursor = st.canalSobre >= 0 ? 'pointer' : ''; });
    cv.addEventListener('pointerleave', () => { st.canalSobre = -1; });
    cv.addEventListener('click', (e) => { escolherCanal(canalEm(e)); });
    function quadroDentro(dt) {
      const vx = st.rodando ? dt * st.vel : 0; st.passoD = vx / 2e-5; st.tD += st.passoD; if (!st.sinc) { st.passoTau = vx; st.tau += vx; }
      g.fillStyle = '#0b1220'; g.fillRect(0, 0, 640, 480);
      /* tubo em corte: tela à direita, funil, pescoço à esquerda */
      g.strokeStyle = '#64748b'; g.lineWidth = 2; g.fillStyle = '#111827';
      g.beginPath(); g.moveTo(40, 210); g.lineTo(200, 210); g.lineTo(470, 70); g.lineTo(590, 60); g.lineTo(590, 420); g.lineTo(470, 410); g.lineTo(200, 270); g.lineTo(40, 270); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1f2937'; g.fillRect(586, 60, 16, 360);   /* vidro da tela */
      g.fillStyle = '#334155'; g.fillRect(570, 66, 6, 348);   /* máscara de sombra */
      /* canhão: filamento, 3 catodos, grades */
      const voltasFil = st.passoTau * st.rede * 2, fil = voltasFil > 0.3 ? 0.8 : 0.8 + 0.2 * Math.sin(st.tau * st.rede * 2 * TAU2);   /* aquecido pela rede: ondula ao dobro da frequência dela; depressa, só se vê a média */ g.fillStyle = 'rgba(255,140,40,' + fil + ')'; g.fillRect(50, 230, 18, 20);
      [['#ef4444', 225], ['#22c55e', 240], ['#3b82f6', 255]].forEach(([c, y]) => { g.fillStyle = c; g.fillRect(72, y - 4, 12, 8); });
      ['G1', 'G2', 'G3 foco', 'anodo'].forEach((n, i) => { g.fillStyle = '#94a3b8'; g.fillRect(96 + i * 26, 222, 6, 36); g.font = '10px sans-serif'; g.fillText(n, 90 + i * 26, 218 - (i % 2) * 10); });
      /* jugo */
      { const cH = st.passoTau * fhDe() > 0.4 ? 0.5 : Math.abs(((st.tau * fhDe()) % 1) * 2 - 1); g.fillStyle = 'rgb(' + Math.round(130 + 110 * cH) + ',' + Math.round(62 + 60 * cH) + ',9)'; }   /* a corrente das bobinas H */
      g.fillRect(205, 190, 50, 18); g.fillRect(205, 272, 50, 18); g.fillStyle = '#fde68a'; g.font = '11px sans-serif'; g.fillText('jugo (bobinas H e V)', 196, 182);
      /* ventosa do anodo + fio */
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(390, 112, 14, 8, -0.45, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#dc2626'; g.lineWidth = 4; g.beginPath(); g.moveTo(390, 112); g.quadraticCurveTo(360, 30, 250, 40); g.stroke(); g.fillStyle = '#fca5a5'; g.fillText('~25 kV do flyback', 230, 30);
      /* feixes varrendo: posição pela dente de serra */
      const sy = (st.tD * 0.07) % 1, xT = 570, sinc = st.sinc && st.feixe, yT = sinc ? (st.feixe.y == null ? null : 72 + st.feixe.y / 480 * 336) : 72 + sy * 336;
      /* [375ª I] depressa, o feixe passa por muitas alturas dentro de um quadro: em vez de uma linha pulando ao acaso, o leque que ele varreu */
      const leque = Math.min(1, sinc ? st.passoTau * camposDe() : st.passoD * 0.07);
      if (leque > 0.04) { const y1 = yT == null ? 408 : yT, y0 = leque >= 0.9 ? 72 : Math.max(72, y1 - leque * 336), yF = leque >= 0.9 ? 408 : y1; g.fillStyle = 'rgba(190,220,255,.28)'; g.beginPath(); g.moveTo(178, 240); g.lineTo(232, 240); g.lineTo(xT, y0); g.lineTo(xT, yF); g.lineTo(232, 240); g.fill(); g.fillStyle = 'rgba(220,240,255,.8)'; g.fillRect(xT - 1, y0, 3, yF - y0); }
      if (leque >= 0.9) { g.fillStyle = '#cbd5e1'; g.font = '11px sans-serif'; g.fillText('o feixe varre a tela toda a cada quadro', 300, 250); }
      else if (yT != null) [['#ef4444', -6], ['#22c55e', 0], ['#3b82f6', 6]].forEach(([c, d]) => { g.strokeStyle = c; g.lineWidth = 1.4; g.beginPath(); g.moveTo(178, 240 + d / 2); g.quadraticCurveTo(232, 240 + d / 2, xT, yT + d * 0.2); g.stroke(); });
      else { g.fillStyle = '#fca5a5'; g.font = '11px sans-serif'; g.fillText('retraço vertical: feixe apagado', 300, 250); }
      if (sinc) {   /* [323ª] a tela (o fósforo da aba Varredura) ao lado, com o ponto do feixe */
        g.drawImage(fos, 250, 318, 160, 120); g.strokeStyle = '#475569'; g.strokeRect(250, 318, 160, 120);
        if (st.feixe.y != null) { g.fillStyle = '#fff'; g.beginPath(); g.arc(250 + st.feixe.x * 160, 318 + st.feixe.y / 4, 2.5, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#e2e8f0'; g.font = '10px sans-serif'; g.fillText('a tela agora (sincronizada)', 252, 312);
      }
      /* tríades */
      g.fillStyle = '#e2e8f0'; g.fillText('máscara de sombra e tríades (zoom)', 430, 452);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = 440 + i * 18 + (j % 2) * 9, y = 460 + j * 6; ['#ef4444', '#22c55e', '#3b82f6'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(x + k * 4, y, 1.8, 0, Math.PI * 2); g.fill(); }); }
      /* correntes do jugo: dente de serra */
      const fhS = fhDe(), ph0H = (st.tau * fhS) % 1, ph0V = (st.tau * camposDe()) % 1;
      const onda = (y0, f, rot, ph0, passo) => { if (passo > 0.4) { g.fillStyle = 'rgba(167,243,208,.35)'; g.fillRect(30, y0 - 30, 160, 30); g.fillStyle = '#a7f3d0'; g.fillText(rot, 30, y0 + 14); g.fillText(fmt(passo, passo < 10 ? 1 : 0) + ' ciclos por quadro', 52, y0 - 12); return; }   /* mais de meio ciclo por quadro: a onda pareceria andar para trás */
        g.strokeStyle = '#a7f3d0'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= 160; x++) { const ph = ((x / 160) * f + ph0 - f + 1e3) % 1; const v = ph < 0.88 ? ph / 0.88 : 1 - (ph - 0.88) / 0.12; g.lineTo(30 + x, y0 - v * 30); } g.stroke(); g.fillStyle = '#a7f3d0'; g.fillText(rot, 30, y0 + 14); };
      onda(360, 6, 'corrente H: ' + fmt(fhS / 1000, 2) + ' kHz (linhas)', ph0H, st.passoTau * fhS); onda(430, 1.2, 'corrente V: ' + camposDe() + ' Hz (campos)', ph0V, st.passoTau * camposDe());
      { g.strokeStyle = '#f87171'; g.beginPath(); g.moveTo(190, 320); g.lineTo(190, 440); g.stroke(); g.fillStyle = '#f87171'; g.font = '10px sans-serif'; g.fillText('agora', 176, 452); }
      g.fillStyle = '#e2e8f0'; g.font = '11px sans-serif'; g.fillText('filamento', 42, 290); g.fillText('catodos R G B', 66, 300);
      info.textContent = 'Canhão → (feixes R, G, B) → jugo desvia → máscara → fósforo da cor certa\nvelocidade ' + el.querySelector('[data-v="vel"]').textContent + ' · tempo simulado ' + fmt(st.tau * 1000, 3) + ' ms';
    }
    function quadroSinal(t) {
      g.fillStyle = '#0b1220'; g.fillRect(0, 0, 640, 480);
      const y0 = 300, k = 2.2, X = (us) => 20 + us / 63.5 * 600, Y = (ire) => y0 - ire * k;
      g.strokeStyle = '#334155'; g.lineWidth = 1; [0, 7.5, 100, -40].forEach((i) => { g.beginPath(); g.moveTo(20, Y(i)); g.lineTo(620, Y(i)); g.stroke(); g.fillStyle = '#64748b'; g.font = '10px sans-serif'; g.fillText(i + ' IRE', 590, Y(i) - 2); });
      g.strokeStyle = '#a7f3d0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(0), Y(0));
      const cor = st.sis !== 'pb', sub = 3.58;
      for (let us = 0; us <= 63.5; us += 0.02) {
        let v; if (us < 1.5) v = 0; else if (us < 6.2) v = -40; else if (us < 10.9) { v = 0; if (cor && us > 6.8 && us < 9.3) v += 20 * Math.sin(us * sub * 2 * Math.PI); } else { const barra = Math.floor((us - 10.9) / (52.6 / 7)); const L = [75, 67, 56, 48, 36, 28, 15][Math.min(6, barra)]; v = L + (cor && barra > 0 && barra < 7 ? 22 * Math.sin(us * sub * 2 * Math.PI + barra) : 0); }
        g.lineTo(X(us), Y(v));
      }
      g.stroke();
      g.fillStyle = '#fbbf24'; g.font = '12px sans-serif'; g.fillText('sincronismo H (4,7 µs)', X(1.5), Y(-40) + 18); if (cor) g.fillText('salva de cor (burst)', X(6.4), Y(20) - 14); g.fillText('vídeo ativo: luminância' + (cor ? ' + croma' : ''), X(20), Y(100) - 10);
      g.fillStyle = '#e2e8f0'; g.fillText('Uma linha de ' + fmt(1e6 / fhDe(), 1) + ' µs (' + SIS[st.sis].nome + ', subportadora ' + SIS[st.sis].sub + ') — barras coloridas', 20, 40);
      info.textContent = 'tempo →  (µs)';
      void t;
    }
    function quadroCanais(dt) {
      if (st.rodando && st.canalAuto) { st.canalT += dt; if (st.canalT > 2.6) escolherCanal((st.canal + 1) % CANAIS_BR.length); }
      g.fillStyle = '#0b1220'; g.fillRect(0, 0, 640, 480);
      const fi = FI[st.lin === 625 ? 625 : 525] || 45.75, [ch, f] = CANAIS_BR[st.canal], ol = f + fi;
      g.fillStyle = '#e2e8f0'; g.font = 'bold 16px sans-serif'; g.fillText('Canal ' + ch + ' — portadora de vídeo ' + fmt(f, 2) + ' MHz', 20, 40);
      const box = (x, y, w, h, t1, t2, c) => { g.fillStyle = c || '#1e293b'; g.fillRect(x, y, w, h); g.strokeStyle = '#475569'; g.strokeRect(x, y, w, h); g.fillStyle = '#e2e8f0'; g.font = '12px sans-serif'; g.fillText(t1, x + 8, y + 20); if (t2) { g.fillStyle = '#93c5fd'; g.fillText(t2, x + 8, y + 38); } };
      box(20, 90, 110, 50, 'Antena', 'todas as emissoras'); box(160, 90, 110, 50, 'RF', 'amplifica'); box(300, 90, 120, 50, 'Misturador', fmt(ol, 2) + ' − ' + fmt(f, 2)); box(300, 180, 120, 50, 'Oscilador local', fmt(ol, 2) + ' MHz', '#3b0764'); box(450, 90, 170, 50, 'FI ' + fmt(fi, 2) + ' MHz', 'filtros + amplificadores');
      box(450, 180, 170, 50, 'Detector', 'vídeo + som (4,5 MHz)'); box(450, 270, 170, 50, 'Sincronismos', 'travam H e V');
      g.strokeStyle = '#64748b'; [[130, 115, 160, 115], [270, 115, 300, 115], [360, 180, 360, 140], [420, 115, 450, 115], [535, 140, 535, 180], [535, 230, 535, 270]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
      /* espectro: canais VHF */
      const X = Xc; g.strokeStyle = '#334155'; g.beginPath(); g.moveTo(20, 420); g.lineTo(620, 420); g.stroke();
      CANAIS_BR.forEach(([c, mhz], i) => { const on = c === ch; g.fillStyle = on ? '#22c55e' : st.canalSobre === i ? '#94a3b8' : '#475569'; g.fillRect(X(mhz - 1.25), 420 - (on ? 60 : 30), Math.max(3, X(mhz + 4.75) - X(mhz - 1.25)), on ? 60 : 30); g.fillStyle = '#cbd5e1'; g.font = '10px sans-serif'; g.fillText(String(c), X(mhz), 436); });
      g.fillStyle = '#e2e8f0'; g.font = '12px sans-serif'; g.fillText('VHF no Brasil (sistema M, canais de 6 MHz) — o escolhido em verde; clique num canal para ir a ele', 20, 460);
      info.textContent = 'oscilador local = ' + fmt(f, 2) + ' + ' + fmt(fi, 2) + ' = ' + fmt(ol, 2) + ' MHz';
    }
    let raf = 0;
    function laco(t) {
      if (J !== el) return; const dt = Math.min(0.1, (t - st.ult) / 1000); st.ult = t;
      if (st.aba === 'varredura') quadroVarredura(dt);
      else if (st.aba === 'dentro') { if (st.sinc) quadroVarredura(dt, false); else st.feixe = null; quadroDentro(dt); }
      else if (st.aba === 'tela') { quadroVarredura(dt, false); if (st.t3) st.t3.atualizar(st.feixe); else if (X) X.tela2D(g, 640, 480, fos, st.feixe, { zoom: st.zoom, mascara: st.masc, seguir: st.seguir, triades: 530, linhas: LINHAS[st.lin].ativas }); const fe = st.feixe; info.textContent = (fe && fe.y != null ? 'feixe: linha ' + fe.linha + (st.prog ? '' : ' do campo ' + (fe.campo ? 'par' : 'ímpar')) + ' · ' + Math.round(fe.x * 530) + 'ª tríade' : 'retraço vertical') + '\n' + SIS[st.sis].nome + ' ' + st.lin + (st.prog ? 'p' : 'i') + ' · velocidade ' + el.querySelector('[data-v="vel"]').textContent; }
      else if (st.aba === 'rede') { st.tr += dt * st.vel * (st.rodando ? 1 : 0); quadroVarredura(dt, false); pintarTV();
        /* [375ª I] passo = quanto o rotor girou desde o quadro anterior (rad): é o comprimento do borrão */
        const op = { eletrons: st.eletrons, giro: st.giro, passo: TAU2 * st.rede * dt * st.vel * (st.rodando ? 1 : 0), tv: telaTV };
        if (st.r3) st.r3.atualizar(st.tr, st.rede, op); else if (X) X.rede2D(g, 640, 480, st.tr, st.rede, op);
        st.qps = st.qps ? st.qps * 0.95 + 0.05 / Math.max(0.001, dt) : 60; const real = st.rede * 60 * st.vel * (st.rodando ? 1 : 0), dv = real / 60 / st.qps, ap = (dv - Math.round(dv)) * st.qps * 60;
        info.textContent = 'rede ' + st.rede + ' Hz · tempo simulado ' + fmt(st.tr * 1000, 1) + ' ms · velocidade ' + el.querySelector('[data-v="vel"]').textContent + '\nrotor: ' + fmt(real, real < 10 ? 1 : 0) + ' rpm · ' + fmt(dv, dv < 10 ? 2 : 0) + ' volta por quadro (' + fmt(st.qps, 0) + ' quadros/s)' + (dv > 0.5 && !st.giro ? '\nna tela parece ' + (Math.abs(ap) < Math.max(3, real * 0.02) ? 'quase parado' : 'girar a ' + fmt(Math.abs(ap), 0) + ' rpm' + (ap < 0 ? ', para trás' : '')) : ''); }
      else if (st.aba === 'sinal') quadroSinal(t); else quadroCanais(dt);
      raf = requestAnimationFrame(laco);
    }
    J = el; el._parar = () => { cancelAnimationFrame(raf); fechar3D(); Roteiro375.cancelar(st); document.removeEventListener('keydown', tecla, true); try { speechSynthesis.cancel(); } catch (e) { /* ignora */ } };
    raf = requestAnimationFrame(laco);
    el._st = st;
    return el;
  }
  function fechar() { if (J) { try { J._parar(); } catch (e) { /* ignora */ } J.remove(); J = null; } }

  /* ═════════ documentação dos objetos de tubo ═════════ */
  const DOC_EXTRA = ' ·· PADRÕES DE VÍDEO: linhas 343 (RCA, EUA, 1936), 405 (BBC, Reino Unido, 1936–1985, 25 quadros/50 campos, 10 125 linhas/s), 441 (Alemanha 1937–44; RCA 1938–41), 525 (sistema M: Américas, Japão — NTSC e PAL-M, 60 campos, 15 734 linhas/s), 625 (Europa, China, África — PAL e SECAM, 50 campos, 15 625 linhas/s), 819 (França, sistema E, 1949–1983, canal de 14 MHz) e 1125 (Hi-Vision/MUSE do Japão, HDTV analógica). Entrelaçada 2:1: cada quadro em dois campos (ímpar e par), o dobro de piscadas sem dobrar a faixa; progressiva: todas as linhas por passada. NTSC (subportadora 3,579545 MHz, I/Q em quadratura, matiz sensível à fase), PAL (4,43361875 MHz, fase de V invertida a cada linha — erros se cancelam), PAL-M (Brasil, 1972: PAL no 525/60, 3,575611 MHz, canal de 6 MHz; num TV NTSC aparece em preto e branco), SECAM (Db 4,25 e Dr 4,40625 MHz em FM, linhas alternadas). 50/60 Hz: os campos seguem a rede elétrica para que o resto de ondulação da fonte e o campo dos transformadores fiquem PARADOS na tela; com frequências diferentes, barras de zumbido correm. O NTSC colorido passou a 59,94 campos para a subportadora não bater com a portadora de som. Monitores de PC (VGA) são progressivos, 31,5 kHz ou mais. Sintonizador: oscilador local = portadora de vídeo + FI (45,75 MHz no sistema M, 38,9 MHz no PAL B/G).';
  const FONTES = ['Broadcast television systems (Wikipedia): https://en.wikipedia.org/wiki/Broadcast_television_systems', 'PAL-M (Wikipedia): https://en.wikipedia.org/wiki/PAL-M', '343-line television system: https://en.wikipedia.org/wiki/343-line_television_system', '441-line television system: https://en.wikipedia.org/wiki/441_line', 'BVWS — 405 Alive, história do sistema de 405 linhas: https://www.bvws.org.uk/405alive/faq/405_hist.html'];
  function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false;
    ['tv-crt', 'monitor-crt'].forEach((t) => { const d = D[t]; if (!d || d._crt314) return; d._crt314 = true; d.m = (d.m || '') + DOC_EXTRA; d.fontes = (Array.isArray(d.fontes) ? d.fontes : d.fontes ? [d.fontes] : []).concat(FONTES); d.u = (d.u || '') + ' Propriedades › 📺 Padrão de vídeo: sistema (PAL-M, NTSC, PAL, SECAM, P&B), linhas (343 a 1125), varredura entrelaçada/progressiva, rede 50/60 Hz' + (t === 'tv-crt' ? ' e o padrão das emissoras' : '') + '; 🔬 Modo estudo mostra tudo em câmera lenta.'; });
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    ['tv-crt', 'monitor-crt'].forEach((t) => { window.ObjDocsEstudos[t] = [
      { rotulo: '📺 Varredura em câmera lenta', titulo: 'A tela sendo desenhada linha por linha; mude linhas, sistema, varredura, rede e a velocidade', abrir: () => estudo({ obj: { tipo: t }, aba: 'varredura' }) },
      { rotulo: '⚡ Por dentro do tubo', abrir: () => estudo({ obj: { tipo: t }, aba: 'dentro' }) },
      { rotulo: '〰️ O sinal', abrir: () => estudo({ obj: { tipo: t }, aba: 'sinal' }) },
      { rotulo: '📡 Trocar de canal', abrir: () => estudo({ obj: { tipo: t }, aba: 'canais' }) },
      { rotulo: '▶ Roteiro guiado', roteiro: true, titulo: 'O aparelho aberto, funcionando, com o circuito, o feixe de elétrons e a troca de canais explicados', abrir: (o2) => estudo({ obj: { tipo: t }, roteiro: true, voz: !!(o2 && o2.voz) }) },
    ]; });
    return true;
  }
  function instalar() { const a = ligarPainel(), b = docs(); return a && b; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }
  window.CRTSistemas = { LINHAS, SIS, ORDEM_LINHAS, cfgDe, decodificacao, processar, estudo, fechar, painelHtml, CANAIS_BR, FI };
})();
