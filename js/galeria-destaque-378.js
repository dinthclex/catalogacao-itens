/* ============================================================================================================================================
 * js/galeria-destaque-378.js — [378ª rodada, lote 4] DESTAQUE DO QUE É NOVO NA GALERIA (window.DestaqueNovos378)
 *
 * Pedido (verbatim): "Nas 'configurações 2D', na seção '🕯️ Objetos novos e luz de vela na Galeria', é sobre o destaque de quando algo novo entra na
 * Galeria de objetos. Deve ter opções por tempo. Por exemplo, nos últimos 3 dias, nas última semana ou uma porção de tempo personalizada. Deve haver
 * outros tipos de destaque também. Opções para aparecer algum destaque no title, no texto informativo no item da Galeria e na renderização (a
 * miniatura)."
 *
 * CAUSA de não dar para escolher por tempo: a lista de novidades guardava só o número da rodada em que cada modelo entrou, sem data. O arquivo
 * js/galeria-novos-377.js agora tem o dia e a hora em que cada modelo entrou no app, versão por versão; o que o usuário cria ou importa entra com a
 * data da criação (js/novosobjetos.js).
 *
 * O QUE FAZ
 *  • O que conta como novo: últimas 24 horas, 3 dias (padrão), semana, 2 semanas, mês, uma porção de tempo à escolha (horas, dias, semanas, meses),
 *    entre duas datas, ou por rodada.
 *  • Onde aparece, cada lugar com as suas opções: na dica (title), no texto do item e na miniatura.
 *  • Na miniatura há dois tipos: a luz DENTRO da cena (vela, vitrine, luar, neon, cor à escolha), que refaz a foto e fica guardada separada da normal,
 *    e o que vai POR CIMA (fita, etiqueta com o tempo, moldura, brilho, estrelas), que é imediato e não refaz nada.
 *  • A Galeria ganha o botão ✨ Novos (mostra só o que é novo) e o ⚙️ ao lado, com estas mesmas opções sem sair dela.
 * Tudo mora em MapConfig luzVela377. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.DestaqueNovos378) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ═════════ opções ═════════ */
  const PADRAO = { regra: 'd3', n: 5, un: 'd', dia0: '', dia1: '', dica: 'quando', dicaOnde: 'fim', selo: 'novo', linha: false, corNome: false, fundoTexto: false, luz: 'vela', modo: 'novos', de: '12-23', ate: '12-25', fita: false, etiqueta: false, moldura: false, brilho: false, estrelas: false, mexe: true, cor: '#ff9a3c' };
  const HORA = 3600e3, DIA = 864e5, UN = { h: [HORA, 'horas'], d: [DIA, 'dias'], s: [7 * DIA, 'semanas'], m: [30 * DIA, 'meses'] };
  const REGRAS = [['Por tempo', [['h24', 'Entrou nas últimas 24 horas'], ['d3', 'Entrou nos últimos 3 dias (padrão)'], ['d7', 'Entrou na última semana'], ['d14', 'Entrou nas últimas 2 semanas'], ['d30', 'Entrou no último mês'], ['livre', 'Entrou nos últimos… (à escolha)'], ['datas', 'Entrou entre duas datas']]],
    ['Por rodada', [['r1', 'Entrou na última rodada'], ['r2', 'Entrou nas 2 últimas rodadas'], ['r3', 'Entrou nas 3 últimas rodadas']]]];
  const DICAS = [['nada', 'Nada'], ['simples', '“objeto novo”'], ['quando', '“objeto novo” e há quanto tempo (padrão)'], ['rodada', '“objeto novo” e a rodada'], ['completa', '“objeto novo” com dia, hora, rodada e versão']];
  const SELOS = [['nada', 'Nenhum'], ['novo', '“novo” (padrão)'], ['tempo', 'Há quanto tempo entrou'], ['novotempo', '“novo” e há quanto tempo']];
  const LUZES = [['nenhuma', 'Nenhuma'], ['vela', '🕯️ Vela (padrão)'], ['vitrine', '🔦 Vitrine: cena escura e um foco de cima'], ['luar', '🌙 Luar: cena escura e luz azul'], ['neon', '🎇 Neon: magenta de um lado, ciano do outro'], ['cor', '🎨 A cor do destaque']];
  const CIMA = [['fita', 'Fita “novo” no canto'], ['etiqueta', 'Etiqueta com há quanto tempo'], ['moldura', 'Moldura acesa'], ['brilho', 'Brilho que passa'], ['estrelas', 'Estrelinhas']];
  const MEXE = ['moldura', 'brilho', 'estrelas'];

  let origem, atual = null;
  /** as opções de agora (o que estiver guardado por cima dos padrões) */
  function cfg() {
    const g = ((window.MapConfig && MapConfig._cache) || {}).luzVela377 || null; if (atual && g === origem) return atual;
    origem = g; const c = Object.assign({}, PADRAO, g || {});
    if (g && !g.regra && (g.rodadas === 1 || g.rodadas === 3)) c.regra = 'r' + g.rodadas;   /* escolha feita quando só havia a opção por rodada */
    if (g && g.selo === true) c.selo = 'novo'; else if (g && g.selo === false) c.selo = 'nada';
    if (c.modo === 'nunca') { c.modo = 'novos'; c.luz = 'nenhuma'; }
    if (!/^#[0-9a-f]{6}$/i.test(c.cor)) c.cor = PADRAO.cor;
    return (atual = c);
  }
  const gravar = (p) => MapConfig.set({ luzVela377: Object.assign({}, cfg(), p) });

  /* ═════════ o que é novo ═════════ */
  /** o começo e o fim do período escolhido (ou quantas rodadas) */
  function periodo(c, agora) {
    const a = agora || Date.now(), r = c.regra; if (r[0] === 'r') return { rodadas: +r.slice(1) || 2 };
    if (r === 'livre') return { de: a - Math.max(1, +c.n || 1) * (UN[c.un] || UN.d)[0], ate: Infinity };
    if (r === 'datas') { const d = (s, fim) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? +new Date(+m[1], m[2] - 1, +m[3] + (fim ? 1 : 0)) - (fim ? 1 : 0) : fim ? Infinity : -Infinity; }; return { de: d(c.dia0), ate: d(c.dia1, true) }; }
    return { de: a - (r === 'h24' ? DIA : (+r.slice(1) || 3) * DIA), ate: Infinity };
  }
  /** quando o modelo entrou: { t, rodada, versao, dia (só o dia é conhecido), importado } ou null */
  function entrada(tipo, modelo) {
    const N = window.NovosObjetos, id = N && N.idadeMs ? N.idadeMs(tipo) : null; if (id != null) return { t: Date.now() - id, importado: true };
    return window.GaleriaNovos377 ? GaleriaNovos377.entrada(tipo, modelo) : null;
  }
  let per = null, perC = null, perT = 0;
  /** a entrada do modelo, se ela conta como nova pelas opções de agora; senão null */
  function novo(tipo, modelo, c, agora) {
    const e = entrada(tipo, modelo); if (!e) return null; const k = c || cfg();
    if (agora || k !== perC || Date.now() - perT > 1000) { per = periodo(k, agora); perC = agora ? null : k; perT = Date.now(); }
    if (per.rodadas) return e.rodada && window.GaleriaNovos377 && GaleriaNovos377.rodadas.indexOf(e.rodada) >= 0 && GaleriaNovos377.rodadas.indexOf(e.rodada) < per.rodadas ? e : null;
    return e.t >= per.de && e.t <= per.ate ? e : null;
  }
  const doisD = (n) => String(n).padStart(2, '0'), diaTxt = (t) => { const d = new Date(t); return doisD(d.getDate()) + '/' + doisD(d.getMonth() + 1) + '/' + d.getFullYear(); }, horaTxt = (t) => { const d = new Date(t); return doisD(d.getHours()) + ':' + doisD(d.getMinutes()); };
  const meiaNoite = (t) => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  /** "há 2 dias", "há uma hora", "hoje" (de quem só se sabe o dia, a conta é por dias) */
  function ha(e, agora) {
    const a = agora || Date.now(), R = (ms) => (window.NovosObjetos ? NovosObjetos.textoRelativo(ms) : ''); if (!e.dia) return R(Math.max(0, a - e.t));
    const n = Math.round((meiaNoite(a) - meiaNoite(e.t)) / DIA); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : R(n * DIA);
  }
  const verbo = (e) => (e.importado ? 'criado ou importado' : 'entrou'), quando = (e) => diaTxt(e.t) + (e.dia ? '' : ' às ' + horaTxt(e.t));
  function dicaDe(e, c) {
    const r = e.rodada ? e.rodada + 'ª rodada' : '';
    if (c.dica === 'nada') return ''; if (c.dica === 'simples') return 'objeto novo'; if (c.dica === 'rodada') return 'objeto novo' + (r ? ' (' + r + ')' : '');
    if (c.dica === 'completa') { const p = [r, e.versao ? 'versão ' + e.versao : ''].filter(Boolean).join(', '); return 'objeto novo, ' + verbo(e) + ' em ' + quando(e) + (p ? ' (' + p + ')' : ''); }
    return 'objeto novo, ' + verbo(e) + ' ' + ha(e) + (r ? ' (' + r + ')' : '');
  }
  const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** a frase para telas que mostram um modelo só (a imagem grande da Galeria) */
  function frase(tipo, modelo) { const e = novo(tipo, modelo); return e ? '✨ Objeto novo: ' + verbo(e) + ' ' + ha(e) + ', em ' + quando(e) + (e.rodada ? ' (' + e.rodada + 'ª rodada)' : '') : ''; }

  /* ═════════ o cartão da Galeria ═════════ */
  const ESTRELAS = [[12, 20, 15, 0], [82, 30, 11, 0.7], [70, 12, 9, 1.5], [24, 66, 10, 1.1], [90, 70, 14, 0.35], [46, 9, 8, 1.9]];
  /** as peças do destaque de um modelo: dica (title inteiro), selo e linha (html), capa (por cima da miniatura) e classes do cartão */
  function pecas(tipo, modelo, base, c0) {
    const c = c0 || cfg(), e = novo(tipo, modelo, c); if (!e) return { novo: false, dica: base, selo: '', linha: '', capa: '', classe: '' };
    const d = dicaDe(e, c), t = ha(e), selo = { novo: 'novo', tempo: t, novotempo: 'novo · ' + t }[c.selo] || '', mv = c.mexe ? '' : ' nv-parado';
    const capa = CIMA.some(([k]) => c[k]) ? '<div class="nv378' + mv + '" aria-hidden="true">' + (c.moldura ? '<i class="nv-mold"></i>' : '') + (c.brilho ? '<i class="nv-bri"></i>' : '') + (c.estrelas ? ESTRELAS.map(([x, y, s, a]) => '<i class="nv-est" style="left:' + x + '%;top:' + y + '%;font-size:' + s + 'px;animation-delay:' + a + 's">✦</i>').join('') : '') + (c.fita ? '<b class="nv-fita">novo</b>' : '') + (c.etiqueta ? '<span class="nv-etq">' + esc(t) + '</span>' : '') + '</div>' : '';
    return { novo: true, dica: !d ? base : c.dicaOnde === 'comeco' ? '✨ ' + maiuscula(d) + ' · ' + base : base + ' · ' + d, selo: selo ? ' <span class="gm-novo377">' + esc(selo) + '</span>' : '',
      linha: c.linha ? '<div class="nv-linha">✨ ' + esc(maiuscula(verbo(e)) + ' ' + t + (e.rodada ? ', na ' + e.rodada + 'ª rodada' : '')) + '</div>' : '', capa, classe: (c.corNome ? ' nv-nome' : '') + (c.fundoTexto ? ' nv-fundo' : '') };
  }
  /** acerta um cartão que já está na página (só escreve se algo mudou) */
  function vestir(card) {
    const [t, m] = card.dataset.chave.split('|'), nome = card.querySelector('.gm-nome'), sub = card.querySelector('.gm-sub'); if (!nome || !sub) return;
    const p = pecas(t, m, sub.textContent), sig = p.dica + '¦' + p.selo + p.linha + p.capa + p.classe; if (card.__nv378 === sig) return; card.__nv378 = sig;
    if (card.title !== p.dica) card.title = p.dica; if (p.novo) card.dataset.novo = '1'; else delete card.dataset.novo;
    card.classList.toggle('nv-nome', / nv-nome/.test(p.classe)); card.classList.toggle('nv-fundo', / nv-fundo/.test(p.classe));
    const troca = (el, onde, pos, html) => { if (el) el.remove(); if (html) onde.insertAdjacentHTML(pos, html); };
    troca(nome.querySelector('.gm-novo377'), nome, 'beforeend', p.selo); troca(card.querySelector('.nv-linha'), sub, 'afterend', p.linha); troca(card.querySelector('.nv378'), card, 'beforeend', p.capa);
  }
  const CSS = '.gm-novo377{display:inline-block;padding:0 6px;border-radius:999px;background:color-mix(in srgb,var(--nv,#ff9a3c) 22%,transparent);color:color-mix(in srgb,var(--nv,#ff9a3c) 72%,var(--text,#fff));font-size:10.5px;font-weight:600;line-height:1.5;vertical-align:1px;white-space:nowrap}'
    + '.nv-nome .gm-nome{color:color-mix(in srgb,var(--nv,#ff9a3c) 80%,var(--text,#fff))}.gm-card.nv-fundo{background:linear-gradient(color-mix(in srgb,var(--nv,#ff9a3c) 26%,transparent) 45%,color-mix(in srgb,var(--nv,#ff9a3c) 9%,transparent))!important}'
    + '.nv-linha{font-size:11px;line-height:1.35;margin-top:3px;color:color-mix(in srgb,var(--nv,#ff9a3c) 72%,var(--text,#fff))}'
    + '.nv378{position:absolute;left:0;right:0;top:0;aspect-ratio:3/2;overflow:hidden;pointer-events:none;border-radius:9px 9px 0 0;z-index:1}.nv378>*{position:absolute;pointer-events:none}'
    + '.nv-mold{inset:0;border:2px solid var(--nv,#ff9a3c);border-radius:9px 9px 0 0;box-shadow:inset 0 0 18px color-mix(in srgb,var(--nv,#ff9a3c) 65%,transparent);animation:nvPulsa 1.6s ease-in-out infinite alternate}'
    + '.nv-bri{top:-20%;bottom:-20%;left:-45%;width:32%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.42),transparent);transform:translateX(0) rotate(14deg);animation:nvPassa 4.5s ease-in-out infinite}'
    + '.nv-est{color:var(--nv,#ff9a3c);font-style:normal;line-height:1;margin:-.5em 0 0 -.5em;text-shadow:0 0 6px color-mix(in srgb,var(--nv,#ff9a3c) 80%,transparent);animation:nvPisca 1.9s ease-in-out infinite alternate}'
    + '.nv-fita{left:-30px;top:13px;width:112px;padding:2px 0;text-align:center;transform:rotate(-45deg);background:var(--nv,#ff9a3c);color:#1b1206;font:700 11px/1.35 system-ui,sans-serif;letter-spacing:.06em;box-shadow:0 1px 5px rgba(0,0,0,.45)}'
    + '.nv-etq{left:6px;bottom:6px;padding:1px 8px;border-radius:999px;background:rgba(10,14,22,.78);color:color-mix(in srgb,var(--nv,#ff9a3c) 70%,#fff);border:1px solid color-mix(in srgb,var(--nv,#ff9a3c) 60%,transparent);font:600 11px/1.5 system-ui,sans-serif}'
    + '@keyframes nvPulsa{from{opacity:.45}to{opacity:1}}@keyframes nvPassa{0%,45%{transform:translateX(0) rotate(14deg)}100%{transform:translateX(620%) rotate(14deg)}}@keyframes nvPisca{from{opacity:.15;transform:scale(.6)}to{opacity:1;transform:scale(1.1)}}'
    + '.nv-parado *{animation:none!important}.nv-parado .nv-bri{left:34%}@media (prefers-reduced-motion:reduce){.nv378 *{animation:none!important}.nv-bri{left:34%}}'
    + '.nv-cfg .nv-grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:2px 16px;margin:4px 0}.nv-cfg .nv-op{display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer;font-size:13px}.nv-cfg .nv-op input{width:auto;margin:0;flex:none}.nv-cfg .nv-linhaop{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;margin:6px 0;font-size:13px}.nv-cfg .nv-linhaop select,.nv-cfg .nv-linhaop input{width:auto;margin:0}.nv-cfg .mc-desabilitado{opacity:.42;pointer-events:none}'
    + '.nv-cfg h5{margin:14px 0 4px;padding-top:10px;border-top:1px dashed rgba(127,127,127,.35);font-size:12.5px;font-weight:700}.nv-previa{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;margin-top:6px}.nv-previa .gm-card{width:230px;flex:none;cursor:default}.nv-balao{max-width:320px;padding:6px 9px;border-radius:6px;border:1px solid var(--border,#3a4250);background:var(--bg-elev-2,#2b3140);font-size:12px;line-height:1.4}';
  function css() { if (document.getElementById('nv378-css')) return; const s = document.createElement('style'); s.id = 'nv378-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ═════════ a luz dentro da cena ═════════ */
  /** nome da luz deste modelo agora ('' = foto normal). Vira o fim da chave da foto guardada: cada luz tem a sua gaveta e a normal continua lá. */
  function luzDe(tipo, modelo) { const c = cfg(); if (c.luz === 'nenhuma') return ''; if (!(c.modo === 'novos' ? novo(tipo, modelo, c) : emTodos())) return ''; return c.luz === 'vela' ? 'vela' : c.luz === 'cor' ? 'luz-' + c.cor.slice(1).toLowerCase() : 'luz-' + c.luz; }
  /** a luz vale hoje para todos os objetos? (sempre, ou no período do ano) */
  function emTodos(d) { const c = cfg(); if (c.luz === 'nenhuma' || c.modo === 'novos') return false; if (c.modo === 'sempre') return true; const x = d || new Date(), h = doisD(x.getMonth() + 1) + '-' + doisD(x.getDate()); return c.de <= c.ate ? h >= c.de && h <= c.ate : h >= c.de || h <= c.ate; }
  /** acende a luz no estúdio, em volta do objeto; devolve a função que apaga e devolve as luzes de antes */
  function acender(E, alvo, raio, dir, luz) {
    if (!luz) return () => {}; const T = E.THREE, novas = [], antes = [], fundo = E.scene.background, r2 = raio * raio;
    const pos = (lado, alt, frente) => new T.Vector3(alvo.x + dir.x * raio * frente + dir.z * raio * lado * 0.7, alvo.y0 + raio * alt, alvo.z + dir.z * raio * frente - dir.x * raio * lado * 0.7);
    const por = (l, p) => { l.position.copy(p); l.userData.vela376 = true; E.scene.add(l); novas.push(l); return l; }, ponto = (cor, forca, p, alcance) => por(new T.PointLight(cor, forca * r2, raio * (alcance || 6), 2), p);
    const escurecer = (k, ceu) => { E.scene.traverse((o) => { if (o.isLight && !o.userData.vela376) { antes.push([o, o.intensity]); o.intensity *= k; } }); if (ceu != null) E.scene.background = new T.Color(ceu); };
    if (luz === 'vela') { ponto(0xff9a3c, 1.5, pos(0.95, 0.42, 0.75)); ponto(0xff9a3c, 1.5, pos(-0.85, 0.34, 0.75)); }
    else if (luz === 'luz-vitrine') { escurecer(0.3, 0x0b0d12); const s = por(new T.SpotLight(0xfff1d6, 78 * r2, raio * 9, 0.4, 0.5, 2), pos(0.35, 4.1, 1.5)); s.target.position.set(alvo.x, alvo.y0 + raio * 0.35, alvo.z); E.scene.add(s.target); novas.push(s.target); }
    else if (luz === 'luz-luar') { escurecer(0.4, 0x0a1226); ponto(0x9cc4ff, 8.5, pos(-1.4, 2.3, 0.8), 8); ponto(0x4f7dff, 2, pos(1.4, 0.7, 0.6)); }
    else if (luz === 'luz-neon') { escurecer(0.32, 0x100a1c); ponto(0xff2fb4, 2.6, pos(-1.35, 0.9, 0.75)); ponto(0x18e4ff, 2.6, pos(1.35, 0.9, 0.75)); }
    else { const cor = new T.Color('#' + luz.slice(4)); escurecer(0.62); ponto(cor, 2.3, pos(1, 0.6, 0.8)); ponto(cor, 2.3, pos(-0.95, 0.5, 0.8)); }
    E.scene.updateMatrixWorld(true); if (E._pool) E._pool.t = 0;
    return () => { novas.forEach((l) => { E.scene.remove(l); if (l.dispose) l.dispose(); }); antes.forEach(([l, i]) => { l.intensity = i; }); E.scene.background = fundo; if (E._pool) E._pool.t = 0; };
  }

  /* ═════════ os controles (Configurações 2D e ⚙️ da Galeria) ═════════ */
  const DIAS = (mm) => new Date(2024, mm, 0).getDate(), MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const todosNovos = () => { try { return GaleriaModelos.cartoes(Object.keys(window.OBJECT3D_PROFILES || {}).filter((t) => !(window.Icons && Icons._objetosExcluidos && Icons._objetosExcluidos.has(t))), (t) => (window.Modelos3DView && Modelos3DView._label ? Modelos3DView._label(t) : t)).map((k) => ({ k, e: entrada(k.tipo, k.modelo) })).filter((x) => x.e); } catch (er) { return []; } };
  let listaT = 0, lista = [];
  const comData = () => { if (Date.now() - listaT > 20000) { lista = todosNovos().sort((a, b) => b.e.t - a.e.t); listaT = Date.now(); } return lista; };
  /** quantos modelos contam como novos agora */
  const quantos = () => { const c = cfg(); return comData().filter((x) => novo(x.k.tipo, x.k.modelo, c)).length; };
  function controles(d, opc) {
    css(); d.classList.add('nv-cfg'); const c = cfg(), ops = (l, v) => l.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + r + '</option>').join(''), sel = (k, l, v) => '<select data-nv="' + k + '">' + ops(l, v) + '</select>', cx = (k, r) => '<label class="nv-op"><input type="checkbox" data-nv="' + k + '"' + (c[k] ? ' checked' : '') + '> <span>' + r + '</span></label>';
    const diaMes = (k) => { const [m, dia] = c[k].split('-').map(Number); return '<select data-nv="' + k + 'D">' + Array.from({ length: 31 }, (_, i) => '<option' + (i + 1 === dia ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select> <select data-nv="' + k + 'M">' + MES.map((x, i) => '<option value="' + (i + 1) + '"' + (i + 1 === m ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>'; };
    d.insertAdjacentHTML('beforeend', '<label class="field"><span class="lbl">O que conta como novo</span><select data-nv="regra">' + REGRAS.map(([g, l]) => '<optgroup label="' + g + '">' + ops(l, c.regra) + '</optgroup>').join('') + '</select></label>'
      + '<div class="nv-linhaop" data-se="livre">Nos últimos <input type="number" data-nv="n" min="1" max="999" step="1" value="' + (+c.n || 5) + '" style="width:5em"> ' + sel('un', Object.keys(UN).map((k) => [k, UN[k][1]]), c.un) + '</div>'
      + '<div class="nv-linhaop" data-se="datas"><label>De <input type="date" data-nv="dia0" value="' + esc(c.dia0) + '"></label><label>até <input type="date" data-nv="dia1" value="' + esc(c.dia1) + '"></label><span class="d" style="font-size:12px;color:var(--text-dim)">em branco = sem limite</span></div>'
      + '<div class="d" data-st style="font-size:12px;color:var(--text-dim);margin:4px 0 6px"></div>'
      + '<label class="nv-linhaop" style="cursor:pointer">Cor do destaque <input type="color" data-nv="cor" value="' + esc(c.cor) + '" style="width:46px;height:28px;padding:2px"><button type="button" class="btn secondary sm" data-corpad>↺ Padrão</button></label>'
      + '<h5>💬 Na dica (title)</h5><div class="nv-linhaop"><label>Mostrar ' + sel('dica', DICAS, c.dica) + '</label><label data-se="dica">Lugar ' + sel('dicaOnde', [['fim', 'no fim (padrão)'], ['comeco', 'no começo']], c.dicaOnde) + '</label></div>'
      + '<h5>📝 No texto do item</h5><div class="nv-linhaop"><label>Selo ao lado do nome ' + sel('selo', SELOS, c.selo) + '</label></div><div class="nv-grade">' + cx('linha', 'Linha dizendo quando entrou') + cx('corNome', 'Nome na cor do destaque') + cx('fundoTexto', 'Fundo do texto na cor do destaque') + '</div>'
      + '<h5>🖼️ Na renderização (a miniatura)</h5><div class="nv-linhaop"><label>Luz dentro da cena ' + sel('luz', LUZES, c.luz) + '</label><label data-se="luz">Vale para ' + sel('modo', [['novos', 'só os objetos novos (padrão)'], ['periodo', 'todos, num período do ano'], ['sempre', 'todos, sempre']], c.modo) + '</label></div>'
      + '<div class="nv-linhaop" data-se="periodo"><label>De ' + diaMes('de') + '</label><label>até ' + diaMes('ate') + '</label></div>'
      + '<div style="font-size:12.5px;margin-top:6px">Por cima da miniatura:</div><div class="nv-grade">' + CIMA.map(([k, r]) => cx(k, r)).join('') + '</div><div data-se="mexe">' + cx('mexe', 'Com movimento (moldura, brilho e estrelinhas)') + '</div>'
      + '<div class="d" style="font-size:12px;color:var(--text-dim);margin-top:4px">A luz refaz a foto do objeto, e a foto com luz fica guardada separada da normal, que volta quando o objeto deixa de ser novo. O que vai por cima aparece na hora.</div>'
      + '<h5>Como fica</h5><div class="nv-previa"><div data-previa></div><div style="flex:1;min-width:180px"><div style="font-size:12px;color:var(--text-dim);margin-bottom:4px">Dica ao parar o mouse:</div><div class="nv-balao" data-balao></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn secondary sm" data-outro title="Mostrar a prévia com outro objeto novo">🔀 Outro objeto</button>' + (opc && opc.naGaleria ? '' : '<button type="button" class="btn secondary sm" data-ir title="Abrir a Galeria mostrando só o que é novo">🖼️ Ver na Galeria</button>') + '</div></div></div>');
    const q = (s) => d.querySelector(s), ql = (s) => [...d.querySelectorAll(s)]; let vez = 0, fotoK = '', pedido = 0;
    const alvoPrevia = () => { const c1 = cfg(), l = comData(), n = l.filter((x) => novo(x.k.tipo, x.k.modelo, c1)); return n.length ? { x: n[vez % n.length], eh: true } : l.length ? { x: l[vez % l.length], eh: false } : null; };
    function previa() {
      const a = alvoPrevia(), box = q('[data-previa]'); if (!a || !window.GaleriaModelos || !GaleriaModelos.cartaoHtml) { box.textContent = ''; return; }
      const k = a.x.k, id = k.tipo + '|' + (k.modelo || ''); box.style.setProperty('--nv', cfg().cor);
      let card = box.firstElementChild; if (!card || card.dataset.chave !== id) { box.innerHTML = GaleriaModelos.cartaoHtml(k); card = box.firstElementChild; card.removeAttribute('tabindex'); const b = card.querySelector('.gm-apres'); if (b) b.remove(); fotoK = ''; } else vestir(card);
      q('[data-balao]').textContent = card.title || '(sem dica)'; card.title = '';
      const luz = luzDe(k.tipo, k.modelo), fk = id + '¦' + luz; if (fk === fotoK) return; fotoK = fk; const n = ++pedido, img = card.querySelector('.gm-img');
      GaleriaModelos.fotoDe(k.tipo, k.modelo).then((u) => { if (n !== pedido || !card.isConnected) return; img.innerHTML = u ? '<img alt="" draggable="false" src="' + u + '" style="width:100%;height:100%;object-fit:cover;display:block">' : '<span>sem imagem 3D</span>'; });
    }
    function pinta() {
      const c1 = cfg(), se = { livre: c1.regra === 'livre', datas: c1.regra === 'datas', dica: c1.dica !== 'nada', luz: c1.luz !== 'nenhuma', periodo: c1.luz !== 'nenhuma' && c1.modo === 'periodo', mexe: MEXE.some((k) => c1[k]) };
      ql('[data-se]').forEach((x) => { const on = se[x.dataset.se]; x.classList.toggle('mc-desabilitado', !on); x.querySelectorAll('input,select').forEach((y) => { y.disabled = !on; }); });
      const l = comData(), n = l.filter((x) => novo(x.k.tipo, x.k.modelo, c1)), u = n[0] || l[0], v = n[n.length - 1], st = q('[data-st]');
      st.textContent = !u ? '' : n.length ? (n.length === 1 ? '1 modelo conta como novo agora: entrou ' : n.length.toLocaleString('pt-BR') + ' modelos contam como novos agora. O mais recente entrou ') + ha(u.e) + ', em ' + quando(u.e) + (n.length > 1 ? '; o mais antigo deles, em ' + diaTxt(v.e.t) : '') + '.' : 'Nada entrou nesse período. A novidade mais recente do catálogo entrou ' + ha(u.e) + ', em ' + quando(u.e) + '.';
      previa();
    }
    const guarda = async () => {
      const v = (k) => { const e = q('[data-nv="' + k + '"]'); return e.type === 'checkbox' ? e.checked : e.value; }, p = {};
      ['regra', 'un', 'dia0', 'dia1', 'dica', 'dicaOnde', 'selo', 'linha', 'corNome', 'fundoTexto', 'luz', 'modo', 'fita', 'etiqueta', 'moldura', 'brilho', 'estrelas', 'mexe', 'cor'].forEach((k) => { p[k] = v(k); });
      p.n = Math.max(1, Math.min(999, Math.round(+v('n')) || 1)); if (document.activeElement !== q('[data-nv="n"]')) q('[data-nv="n"]').value = p.n;
      if (p.dia0 && p.dia1 && p.dia0 > p.dia1) { [p.dia0, p.dia1] = [p.dia1, p.dia0]; q('[data-nv="dia0"]').value = p.dia0; q('[data-nv="dia1"]').value = p.dia1; }
      ['de', 'ate'].forEach((k) => { const m = +v(k + 'M'), di = Math.min(+v(k + 'D'), DIAS(m)); q('[data-nv="' + k + 'D"]').value = di; p[k] = doisD(m) + '-' + doisD(di); });
      await gravar(p); pinta(); naGaleria();
    };
    d.addEventListener('change', guarda); let tc = 0; q('[data-nv="cor"]').addEventListener('input', () => { clearTimeout(tc); tc = setTimeout(guarda, 250); });
    q('[data-corpad]').onclick = (ev) => { ev.preventDefault(); q('[data-nv="cor"]').value = PADRAO.cor; guarda(); };
    q('[data-outro]').onclick = () => { vez++; previa(); }; const ir = q('[data-ir]'); if (ir) ir.onclick = verNaGaleria;
    /* a foto da prévia só é feita quando a seção aparece na tela */
    if (window.IntersectionObserver) { const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); pinta(); } }); io.observe(q('[data-st]')); } else pinta();
  }
  /** leva as opções novas aos cartões da Galeria aberta (mesmo se eles estiverem guardados fora da página por js/fluidez-369.js) */
  function naGaleria() { try { if (window.Cobertura369 && Cobertura369.devolverListas) Cobertura369.devolverListas(); if (window.GaleriaModelos) GaleriaModelos.reobservar(); } catch (e) { /* ignora */ } }
  async function verNaGaleria() {
    GaleriaModelos.definirModo('galeria'); GaleriaModelos.soNovos(true); document.querySelectorAll('.mapconfig-sheet--2d').forEach((s) => { const b = s.closest('.modal-backdrop') || s, x = b.querySelector('#mc-close-top, #mc-close'); if (x) x.click(); else b.remove(); });
    const M = window.MapView, V = window.Modelos3DView; if (M && M._map && M._container && M._container.isConnected && M._openAcessarModelos) await M._openAcessarModelos(); else if (window.App && App.navigate) await App.navigate('modelos3d');
    if (!V || !V._container || !V._container.isConnected) return; if (V._container.querySelector('#gm-grade')) naGaleria(); else V._render();   /* a tela já estava aberta */
  }
  /** a janelinha do ⚙️ da Galeria */
  function janela(perto) {
    const v = document.getElementById('nv378-jan'); if (v) { v.remove(); return; }
    css(); const J = document.createElement('div'); J.id = 'nv378-jan'; J.className = 'x349-esc'; J.setAttribute('role', 'dialog'); J.setAttribute('aria-label', 'Destaque dos objetos novos');
    J.style.cssText = 'position:fixed;z-index:10045;width:min(560px,calc(100vw - 20px));max-height:min(78vh,760px);display:flex;flex-direction:column;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5)';
    J.innerHTML = '<div style="display:flex;gap:8px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250)"><b style="flex:1">✨ Destaque dos objetos novos</b><button type="button" class="btn secondary sm" data-x="fechar" title="Fechar (Esc)">✕ Fechar</button></div><div data-corpo style="overflow:auto;padding:10px 14px 14px;overscroll-behavior:contain"></div>';
    document.body.appendChild(J); const r = perto ? perto.getBoundingClientRect() : { bottom: 90 }, pin = (x, y) => { J.style.left = Math.max(4, Math.min(innerWidth - J.offsetWidth - 4, x)) + 'px'; J.style.top = Math.max(4, Math.min(innerHeight - 60, y)) + 'px'; }; pin(innerWidth - J.offsetWidth - 10, Math.min(innerHeight * 0.2, r.bottom + 6));   /* à direita: a Galeria muda na hora, à vista ao lado */
    const cab = J.firstElementChild; let arr = null; cab.style.cursor = 'move'; cab.style.touchAction = 'none'; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const q = J.getBoundingClientRect(); arr = { x: e.clientX - q.left, y: e.clientY - q.top }; cab.setPointerCapture(e.pointerId); }); cab.addEventListener('pointermove', (e) => { if (arr) pin(e.clientX - arr.x, e.clientY - arr.y); }); ['pointerup', 'pointercancel'].forEach((t) => cab.addEventListener(t, () => { arr = null; }));
    J.querySelector('[data-x]').onclick = () => J.remove(); controles(J.querySelector('[data-corpo]'), { naGaleria: true });
  }
  /* a seção das Configurações 2D */
  function secao() {
    const s2 = document.querySelector('.mapconfig-sheet--2d'); if (!s2 || s2.querySelector('#mc-vela376') || !window.GaleriaModelos || !GaleriaModelos.cartaoHtml) return;
    const secs = s2.querySelectorAll('.mapconfig-section'), ref = secs[secs.length - 1]; if (!ref) return;
    const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-vela376'; d.innerHTML = '<h4>🕯️ Objetos novos e luz de vela na Galeria</h4>'; ref.after(d); controles(d);
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 700);

  const modelosDe = (tipo) => { const D = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo], ms = D && D.modelos ? Object.keys(D.modelos) : []; if (tipo === 'janela') Object.keys(window.WINDOW_TYPES || {}).forEach((k) => ms.push('ferr:' + k)); if (tipo === 'porta') Object.keys(window.DOOR_TYPES || {}).forEach((k) => ms.push('ferr:' + k)); return ms.length ? ms : [null]; };
  /** o objeto tem algum modelo novo? */
  const temNovo = (tipo) => { const c = cfg(); return modelosDe(tipo).some((m) => novo(tipo, m, c)); };
  /** selo da linha do modo Lista: quantos modelos do objeto são novos */
  function seloLista(tipo) {
    const c = cfg(); if (c.selo === 'nada') return ''; const ms = modelosDe(tipo), tot = ms.length, es = ms.map((m) => novo(tipo, m, c)).filter(Boolean); if (!es.length) return '';
    const u = es.reduce((a, b) => (b.t > a.t ? b : a)), t = es.length === tot ? 'novo' : es.length === 1 ? '1 modelo novo' : es.length + ' modelos novos'; css();
    return '<span class="gm-novo377" style="margin-left:8px;--nv:' + esc(c.cor) + '" title="' + esc(maiuscula(dicaDe(u, Object.assign({}, c, { dica: 'completa' })))) + '">' + esc(c.selo === 'novo' ? t : c.selo === 'tempo' ? ha(u) : t + ' · ' + ha(u)) + '</span>';
  }

  window.DestaqueNovos378 = { PADRAO, cfg, gravar, periodo, entrada, novo, ha, frase, pecas, vestir, css, luzDe, emTodos, acender, controles, janela, quantos, temNovo, seloLista, verNaGaleria };
})();
