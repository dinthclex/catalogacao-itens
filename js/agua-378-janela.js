/* ============================================================================================================================================
 * js/agua-378-janela.js — [378ª rodada, lote 8] JANELA "💧 ÁGUA E ESGOTO" (window.Agua378Janela)
 *
 * Pedido (verbatim): "Quando for fazer a rede de esgoto e água completos, use todos os elementos que envolvem água e esgoto, deste conexões,
 * tubos, vaso sanitário, caixa de água, todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
 *
 * CAUSA de precisar de uma janela: a água de cada peça agora é contada (js/agua-378.js), mas num prédio com centenas de peças não dá para ir de
 * uma em uma no 3D para ver nível, encher, esvaziar ou descobrir qual não recebe água.
 *
 * O QUE TEM
 *  • 🌊 Caminho da água: esquema animado da rua à estação (hidrômetro, cisterna, bombas, caixas, aparelhos, esgoto, tratamento) com o nível e a
 *    vazão de cada etapa; clicar numa etapa abre as peças dela.
 *  • 🪣 Níveis: cada compartimento com litros, encher, esvaziar, usar a peça e ir até ela.
 *  • 🔧 Registros e bombas: abre e fecha registros, pontos de água e boias; liga bombas; leitura dos hidrômetros.
 *  • 🧪 Teste das peças: enche e esvazia tudo, usa cada aparelho, confere se há água nos canos e mostra o que passou e o que falhou.
 *  • ⚙️ Ajustes: velocidade, falta de água na rua, chuva de teste, raio-x no 3D, desenho no 2D; balanço dos litros que entraram e saíram.
 * Também: seção "💧 Água" nas propriedades de cada peça (2D e 3D), botão em ➕ › Ferramentas e na janela 🧰 Ferramentas do 2D, e a barra do modo
 * raio-x (regra da 378ª: modo especial sempre mostra os controles e a saída).
 *
 * DESEMPENHO: com a janela fechada nada roda aqui. Aberta, só a aba à vista é atualizada (3 vezes por segundo; o esquema, 20 quadros por segundo),
 * e só o que mudou é escrito na página. JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Agua378Janela || !window.Agua378) return;
  const A = window.Agua378, cl = (v, a, b) => Math.max(a, Math.min(b, v)), W = (n) => window[n];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V3 = () => W('View3D'), em3D = () => { const v = V3(); return !!(v && v._engine && v._container && v._container.isConnected); };
  const nf = (v, d) => (+v || 0).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 });
  /** litros com a casa decimal que faz sentido para o tamanho */
  const lit = (v) => (v >= 1e6 ? nf(v / 1000, 0) + ' m³' : v >= 100 ? nf(v, 0) + ' L' : v >= 1 ? nf(v, 1) + ' L' : nf(v * 1000, 0) + ' mL');
  const vz = (q) => (q < 0.0005 ? 'parada' : q * 60 < 1 ? nf(q * 60000, 0) + ' mL/min' : q * 60 < 200 ? nf(q * 60, 1) + ' L/min' : nf(q, 1) + ' L/s');
  const toast = (t, tipo) => { try { Utils.toast(t, { type: tipo || 'info' }); } catch (e) { /* ignora */ } };
  const css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');

  /* ═════════════ grupos ═════════════ */
  const GRUPOS = [
    ['obras', '🏭', 'Estações, usina e lava-jato', /^(eta|ete|usina-|roda-dagua|lava-jato)/], ['esgoto', '🕳️', 'Caixas de esgoto e tratamento', /^(caixa_|fossa|filtro_an|biodig|rede_publica)/],
    ['caixas', '🛢️', "Caixas d'água, cisternas e tanques", /^(ct-ha-caixa|reservatorio-agua|cisterna378|tanque364|templo374)/], ['bombas', '⚙️', 'Bombas e boias', /^(bomba-agua378|boia-caixa378)$/],
    ['vasos', '🚽', 'Vasos e mictórios', /^(vaso|mictorio)/], ['pias', '🚰', 'Pias, lavatórios e ralos', /^(pia|lavatorio|bancada_cubas|ralo)/], ['banho', '🚿', 'Chuveiros e água quente', /^(chuveiro|aquecedor)/],
    ['beber', '🥤', 'Água de beber', /^(bebedouro|filtro-agua|garrafa|jarra|copo|caneca)/], ['maquinas', '🧺', 'Lavadoras', /^(maquina-lavar|lava-|lavadora|lavanderia)/], ['jardim', '🌱', 'Jardim', /^(torneira-jardim|mangueira|aspersor|regador|pulveriz)/],
    ['incendio', '🧯', 'Incêndio', /^(hidrante|caixa-hidrante)/], ['ar', '❄️', 'Ar central (água gelada)', /^(chiller|torre_resf|fancoil)/], ['chuva', '🌧️', 'Água de chuva', /calha|canaleta|tampa-bueiro/], ['outros', '💧', 'Outras peças', /./],
  ];
  const grupoDe = (o) => (o.tipo === 'cisterna378' && o.modelo === 'chuva_1000' ? 'chuva' : GRUPOS.find((g) => g[3].test(o.tipo))[0]);
  /** nome do objeto no catálogo (com o do modelo, quando ele tem vários) */
  const rotTipo = (t, k) => { let r = ''; try { const D = W('ObjDet') && ObjDet.REG && ObjDet.REG[t], ks = D && D.modelos ? Object.keys(D.modelos) : [], ex = W('Icons') && ((Icons.MAP_OBJECT_EXTRAS || {})[t] || (Icons.MAP_OBJECTS || {})[t]); r = (ks.length > 1 && k && D.modelos[k] && D.modelos[k].rotulo) || (D && D.rotulo) || (ex && ex.label) || ''; } catch (e) { r = ''; } r = String(r || t).replace(/\s*[(:—].*$/, ''); return r.length > 52 ? r.slice(0, 50) + '…' : r; };
  /** nome da peça; o automático (tipo.001) vira o nome do objeto no catálogo com o número */
  const nomeDe = (o) => { const n = o.nome || '', m = /^(.*)\.(\d+)$/.exec(n); if (n && !(m && m[1].toLowerCase() === String(o.tipo).toLowerCase())) return n; return rotTipo(o.tipo, A.modelo(o)) + (m ? ' ' + (+m[2]) : ''); };
  const bombaTxt = (a) => (a.est.ligada ? ((a.est.vazao || 0) > 1e-4 ? 'bombeando ' + vz(a.est.vazao) : 'ligada, sem água na sucção') : 'parada');
  const onde = (a) => { const m = (A.rede() || {}).map || {}, alt = +m.alturaPiso || 2.8, k = a.o.edificio && a.o.edificio.andar != null ? +a.o.edificio.andar : Math.floor((a.y + 0.1) / alt); return k === 0 ? 'térreo' : k < 0 ? 'subsolo' : k + 'º andar'; };
  /** leva até a peça, no 3D ou no 2D */
  function ir(id) {
    const R = A.rede(), a = R && (R.ap.get(id) || R.canos.get(id) || R.tubos.get(id)); if (!a) return; const o = a.o || (a.pc && a.pc.o), BG = W('BuscaGeral340'); if (!o || !BG) return; const d = A.medidas(o, A.modelo(o)), P = a.pc && a.pc.ps ? a.pc.ps : a, y = P.y != null ? P.y : +o.elevacao || 0;
    const e = { kind: 'object', id: o.id, mundo: true, x: +(P.x != null ? P.x : o.x) || 0, z: +(P.z != null ? P.z : o.y) || 0, y, piso: o.piso || 0, raio: cl(Math.max(d.W, d.D) / 2, 0.2, 40), W: d.W, D: d.D, alt: d.H || 1, rotulo: nomeDe(o) };
    try { if (em3D()) BG.irPara3D(V3(), e); else if (W('MapView')) BG.irPara2D(MapView, e); } catch (er) { console.warn('[Agua378] ir até', er); }
  }

  /* ═════════════ usar uma peça ═════════════ */
  const chave = (o, chs, v) => { const ab = Object.assign({}, o.abertos || {}); [].concat(chs).forEach((c) => { ab[c] = v; }); A.gravarObj(o, { abertos: ab }); };
  /** liga (ou desliga) a peça do jeito dela. Devolve o que fez, ou '' se ela não tem uso próprio */
  function usar(ap, lig) {
    const o = ap.o, t = o.tipo, k = ap.k; let r = '';
    if (/^vaso/.test(t)) { if (lig) { const V = W('VasoDetalhado'); if (!(V && V.descarga && V.descarga(o, 6))) A.evento(o, 'descarga', 6); } r = 'descarga'; }
    else if (/^mictorio/.test(t)) { if (lig) { const M = W('MictorioColetivo'); if (!(t === 'mictorio_coletivo' && M && M.descarga(o))) A.evento(o, 'descarga', 2); } else if (ap.est.cont) A.evento(o, 'registro', 0); r = 'descarga'; }
    else if (/^(pia|lavatorio_suspenso|bancada_cubas|pia-gabinete-357)$/.test(t)) { const n = ap.lista.filter((c) => /^cuba/.test(c.id)).length; chave(o, n > 1 ? ap.lista.filter((c) => /^cuba/.test(c.id)).map((c, i) => 'torneira:' + i) : ['torneira'], lig); r = 'torneira'; }
    else if (t === 'tanque364' && ap.lista.some((c) => c.s.proprio)) { chave(o, ap.lista.map((c, i) => (i ? 'torneira:' + i : 'torneira')), lig); r = 'torneira'; }
    else if (t === 'tanque364') { chave(o, 'saida378', lig); r = 'válvula de saída'; }
    else if (t === 'chuveiro-eletrico') { chave(o, 'registro', lig); r = 'registro do chuveiro'; }
    else if (/^bebedouro/.test(t)) { chave(o, 'torneira:a', lig); r = 'torneira gelada'; }
    else if (/^(torneira-jardim|aspersor)$/.test(t)) { A.gravarObj(o, { ligado: !!lig }); if (t === 'torneira-jardim') A.refaz(o); if (W('AguaPorque380')) AguaPorque380.mexeu(o, !!lig); r = 'água'; }
    else if (t === 'mangueira') { chave(o, ['registro378', 'esguicho378'], lig); r = 'esguicho'; } else if (t === 'caixa-hidrante') { chave(o, ['registro378', 'esguicho378'], lig); r = 'registro e esguicho'; } else if (t === 'hidrante') { chave(o, 'registro378', lig); r = 'registro'; }
    else if (/^(filtro-agua|aquecedor-solar-363)$/.test(t)) { if (k === 'pvt') return ''; chave(o, 'torneira378', lig); r = 'torneira'; } else if (/^(lava-loucas|lavadora-industrial|lava-seca-empilhada|lavanderia|lava-jato)$/.test(t)) { chave(o, 'lavar378', lig); r = 'lavagem'; }
    else if (t === 'maquina-lavar') { const M = W('Eletrodomesticos'), c = ap.comps.tambor; if (lig) { if (M && M.lavar378) M.lavar378(o); else c.man = 1; } else c.man = -1; r = 'água no tanque'; }
    else if (/^(ct-ha-caixa|reservatorio-agua|cisterna378)/.test(t)) { if (A.limpezaLigada(ap) !== !!lig) A.alternaLimpeza(ap); r = 'registro de limpeza'; }
    else if (t === 'bomba-agua378') { A.gravarObj(o, { bomba378: lig ? 'ligada' : 'auto' }); r = 'bomba'; } else if (t === 'regador') { if (lig) A.definir(o.id, 'agua', 1); chave(o, 'regar378', lig); A.refaz(o); r = 'rega'; }
    else if (ap.def.recebe) { if (lig) { ap.def.recebe(ap, 10); } r = 'balde de 10 L'; } else if (ap.def.esgoto) { if (lig) ap.ent = (ap.ent || 0) + 20; r = '20 L de esgoto'; }
    A.acordar(); return r;
  }

  /* ═════════════ janela ═════════════ */
  const ABAS = [['caminho', '🌊 Caminho da água'], ['niveis', '🪣 Níveis'], ['registros', '🔧 Registros e bombas'], ['teste', '🧪 Teste das peças'], ['ajustes', '⚙️ Ajustes e balanço']];
  const S = { j: null, aba: 'caminho', foco: null, filtro: '', abertos: new Set(['caixas']), linhas: [], t: 0, base: null, fl: {}, sujo: true, R: null, raf: 0 };
  function estilo() {
    if (document.getElementById('ag378-css')) return; const s = document.createElement('style'); s.id = 'ag378-css';
    s.textContent = '.ag378 .jCorpo{min-height:300px}.ag378 .ag-abas{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}.ag378 .ag-abas button[aria-selected=true]{outline:2px solid var(--primary,#4f8cff);font-weight:600}'
      + '.ag378 details{border:1px solid var(--border,#3a4250);border-radius:8px;margin:6px 0;padding:4px 8px}.ag378 summary{cursor:pointer;font-weight:600;padding:2px 0;display:flex;gap:8px;align-items:center}.ag378 summary small{font-weight:400;color:var(--text-dim,#9aa4b2)}'
      + '.ag378 .ag-l{display:grid;grid-template-columns:minmax(150px,1.1fr) minmax(230px,2fr) auto;gap:4px 10px;align-items:center;border-top:1px solid var(--border,#3a4250);padding:5px 0;content-visibility:auto;contain-intrinsic-size:auto 34px}.ag378 .ag-l.foco{background:rgba(79,140,255,.13)}'
      + '.ag378 .ag-l small{color:var(--text-dim,#9aa4b2)}.ag378 .ag-c{display:grid;grid-template-columns:minmax(80px,1fr) minmax(60px,1fr) 108px auto;gap:6px;align-items:center;font-size:12px;margin:1px 0}.ag378 .ag-b{height:12px;border-radius:6px;background:rgba(127,140,160,.25);overflow:hidden;position:relative}.ag378 .ag-b i{position:absolute;inset:0;transform-origin:left;display:block;border-radius:6px}'
      + '.ag378 .ag-n{text-align:right;font-variant-numeric:tabular-nums}.ag378 .ag-bt{display:flex;gap:4px;flex-wrap:wrap}.ag378 .ag-bt .btn,.ag378 .ag-l .btn,.ag378 .ag-c .btn{padding:2px 7px;font-size:12px;min-height:0}.ag378 canvas{width:100%;display:block;border-radius:8px;border:1px solid var(--border,#3a4250);touch-action:manipulation}'
      + '.ag378 .ag-ok{color:#22a55b}.ag378 .ag-no{color:#e0533d}.ag378 label{display:inline-flex;gap:6px;align-items:center}.ag378 .ag-aviso{border:1px solid #d9a441;border-radius:8px;padding:6px 8px;margin:6px 0}@media (max-width:640px){.ag378 .ag-l{grid-template-columns:1fr}.ag378 .ag-c{grid-template-columns:1fr 1fr auto}.ag378 .ag-c>span:first-child{grid-column:1/-1}}'
      + '.ag378-sec .ag-b{height:10px;border-radius:5px;background:rgba(127,140,160,.25);overflow:hidden;position:relative;flex:1;min-width:60px}.ag378-sec .ag-b i{position:absolute;inset:0;transform-origin:left;display:block}';
    document.head.appendChild(s);
  }
  function abrir(id, aba) {
    if (!W('Ferr344')) return null; estilo(); S.foco = id || null; if (aba) S.aba = aba; else if (id) S.aba = 'niveis';
    const R = A.rede(); if (id && R) { const a = R.ap.get(id); if (a) S.abertos.add(grupoDe(a.o)); else if (R.canos.has(id)) S.aba = 'registros'; }
    if (S.j && S.j.el.isConnected) { desenhar(); return S.j; }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    S.j = Ferr344.janela({ classe: 'ag378', titulo: '💧 Água e esgoto', sub: '', largura: 900, aoFechar: () => { S.j = null; S.linhas = []; cancelAnimationFrame(S.raf); S.raf = 0; } });
    S.j.el.addEventListener('click', clique); S.j.el.addEventListener('change', muda); S.j.el.addEventListener('input', digita);
    if (!S.base) zerar(); desenhar(); return S.j;
  }
  const btn = (a, rot, tit, ex) => '<button type="button" class="btn sm secondary" data-a="' + a + '"' + (tit ? ' title="' + esc(tit) + '"' : '') + (ex || '') + '>' + rot + '</button>';
  function desenhar() {
    if (!S.j) return; const c = S.j.corpo, R = A.rede(); S.R = R; S.linhas = []; cancelAnimationFrame(S.raf); S.raf = 0;
    const vazio = !R || R.vazia || (!R.aps.length && !R.canos.size && !R.tubos.size);
    c.innerHTML = '<div class="ag-abas" role="tablist">' + ABAS.map((a) => '<button type="button" class="btn sm secondary" role="tab" data-aba="' + a[0] + '" aria-selected="' + (a[0] === S.aba) + '">' + a[1] + '</button>').join('') + '</div><div class="ag-corpo"></div>';
    const q = c.querySelector('.ag-corpo');
    if (A.cfg().ativo === false && S.aba !== 'ajustes') { q.innerHTML = '<div class="ag-aviso">A água está desligada: as peças não enchem nem esvaziam. ' + btn('ligar', '💧 Ligar a água') + '</div>'; rodape(); return; }
    if (vazio && S.aba !== 'ajustes') { q.innerHTML = '<div class="ag-aviso">' + (R ? 'Este mapa não tem peças de água nem de esgoto. Elas estão na Galeria: vasos, pias, caixas d’água, tubos, conexões, bombas, ralos, caixas de inspeção…' : 'Abra um mapa (2D ou 3D) para ver a água dele.') + '</div>'; rodape(); return; }
    ({ caminho: abaCaminho, niveis: abaNiveis, registros: abaRegistros, teste: abaTeste, ajustes: abaAjustes })[S.aba](q, R); rodape(); atualizar(true);
  }
  function rodape() { if (!S.j) return; S.j.rod.innerHTML = '<span class="jDica" data-r="res"></span><span style="flex:1"></span>' + btn('esvaziarTudo', '⬇️ Esvaziar tudo', 'Todos os compartimentos vão a zero em 6 segundos; depois cada peça volta a funcionar sozinha') + btn('encherTudo', '⬆️ Encher tudo', 'Todos os compartimentos vão ao máximo em 6 segundos; depois cada peça volta a funcionar sozinha') + btn('usarTodos', '🚿 Usar todos os aparelhos', 'Dá descarga em todos os vasos e abre todas as torneiras, chuveiros e ralos por 10 segundos'); }

  /* — Níveis — */
  const barra = (n) => '<div class="ag-c" data-k="' + esc(n.id) + '"><span>' + esc(n.s.rot || n.id) + '</span><div class="ag-b" title="' + esc((A.LINHA[n.s.linha || 'fria'] || {}).rot || '') + '"><i style="background:' + css((A.LINHA[n.s.linha || 'fria'] || A.LINHA.fria).cor) + '"></i></div><span class="ag-n"></span><span class="ag-bt">' + (n.s.fixo ? '' : btn('encher', '⬆', 'Encher este compartimento') + btn('esvaziar', '⬇', 'Esvaziar este compartimento')) + '</span></div>';
  const linha = (a) => '<div class="ag-l' + (a.id === S.foco ? ' foco' : '') + '" data-id="' + esc(a.id) + '"><div><b>' + esc(nomeDe(a.o)) + '</b><br><small>' + esc(onde(a)) + '<span data-r="est"></span></small></div><div>' + a.lista.map(barra).join('') + '</div><div class="ag-bt">' + btn('usar', '▶ usar', 'Usa a peça por 8 segundos (descarga, torneira, registro…)') + btn('ir', '📍', 'Ir até a peça') + '</div></div>';
  function porGrupo(R) { const G = new Map(GRUPOS.map((g) => [g[0], []])), f = S.filtro.toLowerCase(); R.aps.forEach((a) => { if (!a.lista.length) return; if (f && !(nomeDe(a.o) + ' ' + a.o.tipo + ' ' + onde(a) + ' ' + a.lista.map((n) => n.s.rot).join(' ')).toLowerCase().includes(f)) return; G.get(grupoDe(a.o)).push(a); }); return G; }
  function abaNiveis(q, R) {
    q.innerHTML = '<div class="jLinha"><input type="text" data-f="filtro" placeholder="Filtrar por nome, tipo ou andar" style="flex:1;min-width:180px" value="' + esc(S.filtro) + '"><span class="jDica">⬆ e ⬇ levam 6 segundos de ponta a ponta</span></div><div data-r="grupos"></div>'; grupos(q.querySelector('[data-r="grupos"]'), R);
  }
  function grupos(q, R) {
    const G = porGrupo(R); S.linhas = []; q.innerHTML = GRUPOS.filter((g) => G.get(g[0]).length).map((g) => '<details data-g="' + g[0] + '"' + (S.abertos.has(g[0]) || S.filtro ? ' open' : '') + '><summary>' + g[1] + ' ' + g[2] + ' <small data-r="soma"></small></summary><div></div></details>').join('') || '<div class="jDica">Nada com esse filtro.</div>';
    q.querySelectorAll('details').forEach((d) => { const L = G.get(d.dataset.g), enche = () => { const c = d.lastElementChild; if (d.open && !c.firstChild) { c.innerHTML = L.slice(0, 400).map(linha).join('') + (L.length > 400 ? '<div class="jDica">Mostrando 400 de ' + L.length + ': use o filtro para achar as outras.</div>' : ''); c.querySelectorAll('.ag-l').forEach((el) => { const a = R.ap.get(el.dataset.id); S.linhas.push({ el, a, est: el.querySelector('[data-r="est"]'), cs: [...el.querySelectorAll('.ag-c')].map((x) => ({ n: a.comps[x.dataset.k], i: x.querySelector('i'), t: x.querySelector('.ag-n') })) }); }); atualizar(true); } if (!d.open) { S.linhas = S.linhas.filter((l) => !d.contains(l.el)); c.textContent = ''; } };
      d._L = L; d.addEventListener('toggle', () => { if (d.open) S.abertos.add(d.dataset.g); else S.abertos.delete(d.dataset.g); enche(); }); enche(); });
    const f = S.foco && q.querySelector('.ag-l.foco'); if (f) setTimeout(() => f.scrollIntoView({ block: 'center' }), 60);
  }
  /** escreve só o que mudou */
  const poe = (el, k, v) => { if (!el || el['_v' + k] === v) return; el['_v' + k] = v; if (k === 't') el.textContent = v; else if (k === 'x') el.style.transform = 'scaleX(' + v + ')'; else el.setAttribute(k, v); };
  function estadoTxt(a) { const e = a.est, s = []; if (Object.keys(a.seca).some((k) => a.seca[k])) s.push('sem água'); if (e.jato > 1e-4) s.push('saindo ' + vz(e.jato)); if (e.desc > 0) s.push('descarga'); else if (e.sifao) s.push('sifão puxando'); if (a.def.bomba) s.push(bombaTxt(a)); if (A.rede().transborda.has(a)) s.push('transbordando'); return s.length ? ' · ' + s.join(', ') : ''; }

  /* — Registros e bombas — */
  function abaRegistros(q, R) {
    const L = []; R.canos.forEach((c) => { const m = A.papel(c.pc); if (/^registro|ponto_agua|^torneira$|hidrometro|^tampao$|^plug$/.test(m)) L.push({ c, m }); }); const B = R.aps.filter((a) => a.def.bomba), C = R.aps.filter((a) => a.def.tanque && /^(ct-ha-caixa|reservatorio-agua|cisterna378)/.test(a.o.tipo)); let n = { agua: 0, esg: 0, L: 0, V: 0 }; R.canos.forEach((c) => { if (c.linha === 'esgoto') n.esg++; else n.agua++; n.L += c.q; n.V += c.V; }); let lt = 0; R.tubos.forEach((t) => { lt += t.L; });
    const pad = (o) => (o.c.pc.f && o.c.pc.f.fechado378 ? false : !/^(ponto_agua|tampao|plug)$/.test(o.m));
    q.innerHTML = '<div class="jDica">' + n.agua + ' peças de tubulação de água e ' + n.esg + ' de esgoto encaixadas; ' + R.tubos.size + ' trechos de coletor (' + nf(lt, 0) + ' m).</div>'
      + '<h4>Registros, pontos, torneiras e tampões</h4>' + (L.length ? '<table><thead><tr><th>Peça</th><th>Onde</th><th class="n">Vazão agora</th><th></th></tr></thead><tbody>' + L.slice(0, 500).map((x) => { const o = x.c.pc.o, ps = x.c.pc.ps; return '<tr data-id="' + esc(o.id) + '" data-m="' + x.m + '" data-pad="' + (pad(x) ? 1 : 0) + '"><td>' + esc(nomeDe(o)) + '</td><td>' + esc(onde({ o, y: ps.y })) + '</td><td class="n" data-r="vz"></td><td class="ag-bt">' + (x.m === 'hidrometro' ? '<span data-r="hid"></span>' : btn('girar', '', '')) + btn('ir', '📍', 'Ir até a peça') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="jDica">Nenhum registro encaixado nos canos deste mapa.</div>')
      + '<h4>Bombas</h4>' + (B.length ? '<table><tbody>' + B.map((a) => '<tr data-id="' + esc(a.id) + '" data-bomba="1"><td>' + esc(nomeDe(a.o)) + '</td><td>' + esc(onde(a)) + '</td><td data-r="vz"></td><td class="ag-bt"><select data-f="bomba">' + [['auto', 'automática (boia)'], ['ligada', 'ligada'], ['desligada', 'desligada']].map((m) => '<option value="' + m[0] + '"' + ((a.o.bomba378 || 'auto') === m[0] ? ' selected' : '') + '>' + m[1] + '</option>').join('') + '</select>' + btn('ir', '📍', 'Ir até a bomba') + '</td></tr>').join('') + '</tbody></table>' : '<div class="jDica">Nenhuma bomba neste mapa.</div>')
      + '<h4>Boia e limpeza das caixas</h4>' + (C.length ? '<table><tbody>' + C.map((a) => '<tr data-id="' + esc(a.id) + '"><td>' + esc(nomeDe(a.o)) + '</td><td>' + esc(onde(a)) + '</td><td><label><input type="checkbox" data-f="boia"' + (A.API.aberto(a.o, 'boia378', true) ? ' checked' : '') + '> entrada pela boia</label></td><td><label><input type="checkbox" data-f="limpeza"' + (A.limpezaLigada(a) ? ' checked' : '') + '> registro de limpeza aberto</label></td></tr>').join('') + '</tbody></table>' : '<div class="jDica">Nenhuma caixa d’água neste mapa.</div>');
    S.linhas = [...q.querySelectorAll('tr[data-id]')].map((el) => ({ el, a: R.ap.get(el.dataset.id), c: R.canos.get(el.dataset.id), vz: el.querySelector('[data-r="vz"]'), hid: el.querySelector('[data-r="hid"]'), g: el.querySelector('[data-a="girar"]') }));
  }

  /* — Teste — */
  const T = { rodando: null, res: null, fase: '', ver: null };
  const ate = (f, ms) => new Promise((r) => { const t0 = performance.now(), v = () => { if (f() || performance.now() - t0 > ms) r(); else setTimeout(v, 60); }; v(); });
  /** Teste automático: enche e esvazia cada compartimento, usa cada peça e confere a água nos canos. Devolve { pecas, canos, resumo }.
   *  O tempo da água anda sozinho, em fatias de 14 ms por quadro: medir no relógio de verdade levava 25 s numa casa e não acabava num prédio com 1.100 canos.
   *  Com op.devagar (caixinha "devagar") anda no tempo real, para ver a água subir e descer dentro das peças. */
  function testar(op) {
    if (T.rodando) return T.rodando; op = op || {}; const R = A.rede(); if (!R) return Promise.resolve(null); const fase = (t) => { T.fase = t; if (op.aoAndar) op.aoAndar(t); S.sujo = true; atualizar(true); };
    T.rodando = (async () => {
      const vel = A.cfg().vel, L = R.aps.filter((a) => !op.ids || op.ids.indexOf(a.id) >= 0), nos = []; if (vel !== 1) A.gravarCfg({ vel: 1 }); L.forEach((a) => a.lista.forEach((n) => { if (!n.s.fixo) nos.push({ a, n, q0: n.q, max: 0, min: 1 }); }));
      const volta = [], somaQ = (a) => a.lista.reduce((x, n) => x + n.q, 0), espera = op.devagar ? (s) => { const t0 = R.t || 0; return ate(() => (R.t || 0) - t0 >= s || A.rede() !== R, s * 6000 + 4000); } : (s) => new Promise((pronto) => { let t = 0; const v = () => { const f = performance.now() + 14; while (t < s - 1e-6 && A.rede() === R && performance.now() < f) { t += 0.1; R.t = (R.t || 0) + 0.1; A.passo(0.1, 0.1); } if (t >= s - 1e-6 || A.rede() !== R) pronto(); else setTimeout(v, 0); }; v(); }), uso = new Map(), cv = new Map();
      T.ver = () => { nos.forEach((x) => { const f = x.n.q / x.n.V; if (f > x.max) x.max = f; if (f < x.min) x.min = f; }); uso.forEach((u, a) => { u.dq = Math.max(u.dq || 0, Math.abs(somaQ(a) - u.q0), (a.passou || 0) - u.p0); const v = Math.max(+a.est.jato || 0, a.q || 0, +a.est.vazao || 0, ...a.lista.map((n) => Math.abs(n.vaz))); if (v > u.v) u.v = v; if (Object.keys(a.seca).some((k) => a.seca[k])) u.seca = true; }); R.canos.forEach((c) => { if (c.vaz > (cv.get(c.id) || 0)) cv.set(c.id, c.vaz); }); R.tubos.forEach((c) => { if (c.vaz > (cv.get(c.id) || 0)) cv.set(c.id, c.vaz); }); };
      try {
        fase('Enchendo ' + nos.length + ' compartimentos'); nos.forEach((x) => { x.max = x.n.q / x.n.V; x.n.man = 1; }); A.acordar(); await espera(7);
        fase('Esvaziando ' + nos.length + ' compartimentos'); nos.forEach((x) => { x.min = 1; x.n.man = -1; }); A.acordar(); await espera(7);
        nos.forEach((x) => { x.n.man = 0; x.n.mf = null; x.n.q = Math.max(x.q0, x.a.def.tanque ? x.n.V * 0.6 : 0); }); A.acordar(); await espera(1);
        /* 5 litros acima da borda nas caixas com cano no ladrão: a água tem de sair por ele */
        let lad = 0; L.forEach((a) => { const c = a.def.tanque && a.comps[a.def.tanque]; if (c && a.pc && a.pc.portas.some((p) => p.lig && A.uDe(p.pt) === 'dreno')) { c.q = c.V + 5; lad++; } }); if (lad) { fase('Transbordando ' + lad + (lad > 1 ? ' caixas' : ' caixa') + ' pelo ladrão'); await espera(1.5); }
        nos.forEach((x) => { if (x.a.def.tanque) x.n.q = x.n.V * 0.8; });
        /* registros e torneiras fechados são abertos durante o teste e voltam como estavam */
        if (!op.ids) R.canos.forEach((c) => { const m = A.papel(c.pc), ch = m === 'torneira' ? 'torneira' : /^(registro|ponto_agua)/.test(m) ? 'registro364' : ''; if (!ch || A.API.aberto(c.pc.o, ch, m !== 'torneira' && m !== 'ponto_agua' && !(c.pc.f && c.pc.f.fechado378))) return; const o = c.pc.o; volta.push([o, o.abertos]); o.abertos = Object.assign({}, o.abertos, { [ch]: true }); });
        const usa = L.filter((a) => a.lista.length); fase('Usando ' + usa.length + ' peças'); usa.forEach((a) => uso.set(a, { v: 0, dq: 0, q0: somaQ(a), p0: a.passou || 0, rot: usar(a, true) })); await espera(6); usa.forEach((a) => usar(a, false)); await espera(1.5);
      } finally { T.ver = null; volta.forEach(([o, ab]) => { if (ab) o.abertos = ab; else delete o.abertos; }); nos.forEach((x) => { x.n.man = 0; x.n.mf = null; x.n.q = x.q0; }); if (vel !== 1) A.gravarCfg({ vel }); A.acordar(); }
      const pecas = L.filter((a) => a.lista.length).map((a) => { const cs = nos.filter((x) => x.a === a), u = uso.get(a) || {}, ruim = cs.filter((x) => x.max < 0.9 || x.min > (x.n.s.min || 0) + 0.1), solta = a.def.bomba && !(a.pc && a.pc.portas.filter((q) => q.lig).length > 1), semUso = u.rot && !(u.v > 1e-5) && !(u.dq > 0.004); const motivo = ruim.length ? ruim.map((x) => (x.n.s.rot || x.n.id) + ': de ' + Math.round(x.min * 100) + ' a ' + Math.round(x.max * 100) + ' %').join('; ') : semUso ? (solta ? 'sem cano na sucção ou na saída' : u.seca ? 'não chegou água ao usar' : 'a água não andou ao usar') : ''; return { id: a.id, tipo: a.o.tipo, modelo: a.k, nome: nomeDe(a.o), onde: onde(a), comps: cs.map((x) => ({ id: x.n.id, rot: x.n.s.rot || x.n.id, V: x.n.V, piso: x.n.s.min || 0, max: x.max, min: x.min })), uso: u.rot || '', vazao: u.v || 0, ok: !motivo, motivo }; });
      const canos = []; if (!op.ids) { R.canos.forEach((c) => { const cheio = c.q / c.V, v = cv.get(c.id) || 0, solto = c.pc.portas.filter((p) => !p.lig && !p.emb378).length; const seco = c.linha !== 'esgoto' && cheio < 0.5 && !(v > 0); canos.push({ id: c.id, tipo: c.pc.o.tipo, modelo: c.pc.o.modelo || '', nome: nomeDe(c.pc.o), linha: c.linha, cheio, vazao: v, solto, ok: !seco, motivo: seco ? (c.pc.portas.every((p) => !p.lig && !p.emb378) ? 'solto: sem nada encaixado' : 'sem água: registro fechado antes dele ou sem fonte') : '' }); }); R.tubos.forEach((t) => { const v = cv.get(t.id) || 0, ar = !v && ((t.o.esgoto || {}).ventilacao || /^ventila/i.test(t.o.nome || '')); canos.push({ id: t.id, tipo: 'esgoto_tubo', nome: nomeDe(t.o), linha: 'esgoto', cheio: t.q / t.V, vazao: v, ok: v > 0 || !!ar, motivo: ar ? 'ventilação: por ele só passa ar' : v > 0 ? '' : 'nada passou por ele' }); }); }
      const nc = pecas.reduce((s, p) => s + p.comps.length, 0), okC = pecas.reduce((s, p) => s + p.comps.filter((c) => c.max >= 0.9 && c.min <= c.piso + 0.1).length, 0); zerar(); T.res = { quando: Date.now(), mapa: R.map.id, pecas, canos, resumo: { pecas: pecas.length, pecasOk: pecas.filter((p) => p.ok).length, comps: nc, compsOk: okC, canos: canos.length, canosOk: canos.filter((c) => c.ok).length } }; return T.res;
    })().finally(() => { T.rodando = null; T.fase = ''; if (S.j && S.aba === 'teste') desenhar(); });
    return T.rodando;
  }
  function abaTeste(q, R) {
    const r = T.res && T.res.mapa === R.map.id ? T.res : null, s = r && r.resumo; let h = '<div class="jLinha">' + btn('testar', T.rodando ? '⏳ Testando' : '🧪 Testar todas as peças deste mapa', 'Os níveis voltam ao que eram.', T.rodando ? ' disabled' : '') + '<span class="jDica" data-r="fase">' + esc(T.fase || 'Enche e esvazia cada compartimento, usa cada aparelho e confere a água nos canos. Os níveis voltam ao que eram.') + '</span></div><div class="jLinha"><label><input type="checkbox" data-f="devagar"' + (S.devagar ? ' checked' : '') + (T.rodando ? ' disabled' : '') + '> devagar, no tempo real (uns 25 segundos), para ver a água subir e descer dentro das peças</label></div>';
    if (r) {
      const li = (x) => '<tr data-id="' + esc(x.id) + '"><td class="' + (x.ok ? 'ag-ok' : 'ag-no') + '">' + (x.ok ? '✔ passou' : '✖ falhou') + '</td><td>' + esc(x.nome) + '</td><td>' + esc(x.onde || (A.LINHA[x.linha] || {}).rot || '') + '</td><td>' + esc(x.motivo || (x.comps ? x.comps.map((c) => c.rot + ' ' + lit(c.V)).join('; ') + (x.uso ? '; ' + x.uso + ' ' + vz(x.vazao) : '') : x.vazao > 0 ? 'passou ' + vz(x.vazao) : 'com água parada')) + '</td><td>' + btn('ir', '📍', 'Ir até a peça') + '</td></tr>', ruins = r.pecas.concat(r.canos).filter((x) => !x.ok), bons = r.pecas.filter((x) => x.ok);
      h += '<div class="jLinha"><b>' + s.compsOk + ' de ' + s.comps + '</b> compartimentos encheram e esvaziaram · <b>' + s.pecasOk + ' de ' + s.pecas + '</b> peças passaram · <b>' + s.canosOk + ' de ' + s.canos + '</b> canos e conexões com água</div>';
      h += ruins.length ? '<h4>Falharam (' + ruins.length + ')</h4><table><tbody>' + ruins.slice(0, 200).map(li).join('') + '</tbody></table>' : '<div class="jLinha ag-ok">Nenhuma falha.</div>';
      h += '<details><summary>Peças que passaram <small>' + bons.length + '</small></summary><table><tbody>' + bons.slice(0, 600).map(li).join('') + '</tbody></table></details>';
    }
    q.innerHTML = h;
  }

  /* — Ajustes e balanço — */
  const ENTRA = [['rua', 'Entrou da rua'], ['chuva', 'Chuva recolhida'], ['pipa', 'Posto pelos botões ⬆ e ⬇']], SAI = [['esgoto', 'Foi para a rede de esgoto'], ['jardim', 'Regou o jardim ou infiltrou'], ['chao', 'Caiu no chão'], ['bebida', 'Foi bebido'], ['vapor', 'Evaporou na torre de ar'], ['tratado', 'Saiu tratado da estação']];
  const guardada = (R) => { let s = 0; R.aps.forEach((a) => { if (a.def.foraConta) return; a.lista.forEach((n) => { s += n.q; }); }); R.canos.forEach((c) => { s += c.q; }); R.tubos.forEach((t) => { s += t.q; }); return s; };
  function zerar() { const R = A.rede(); S.base = R ? { R, tot: Object.assign({}, R.tot), g: guardada(R) } : null; }
  const sel = (f, v, L) => '<select data-f="' + f + '">' + L.map((x) => '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
  function abaAjustes(q, R) {
    const c = A.cfg(), on = c.ativo !== false, dis = on ? '' : ' style="opacity:.5;pointer-events:none" aria-disabled="true"', nMapa = R && R.map ? R.map.nome || 'este mapa' : '';
    q.innerHTML = '<div class="jLinha"><label><input type="checkbox" data-f="ativo"' + (on ? ' checked' : '') + '> Água de verdade nas peças (encher, esvaziar, escoar)</label></div><div' + dis + '>'
      + '<div class="jLinha"><label>Velocidade ' + sel('vel', c.vel, [[0, 'parada'], [1, 'tempo real'], [10, '10 vezes'], [60, '60 vezes (1 min por segundo)'], [600, '600 vezes (10 min por segundo)']]) + '</label><label><input type="checkbox" data-f="ruaAberta"' + (c.ruaAberta !== false ? ' checked' : '') + '> Há água na rua</label><label>Chuva de teste ' + sel('chuva', +c.chuva || 0, [[0, 'a do clima do cenário'], [20, 'fraca (20 mm/h)'], [60, 'forte (60 mm/h)'], [150, 'temporal (150 mm/h)']]) + '</label></div>'
      + '<div class="jLinha"><label>Água dentro de canos e caixas fechadas (raio-x no 3D) ' + sel('raiox', c.raiox, [['mira', 'só do que está na mira'], ['perto', 'de tudo que está perto'], ['nunca', 'não mostrar']]) + '</label><label>até <input type="number" data-f="raio" min="4" max="60" step="1" value="' + (+c.raio || 14) + '"> m</label></div>'
      + '<div class="jLinha"><label><input type="checkbox" data-f="rotulos"' + (c.rotulos !== false ? ' checked' : '') + '> Mostrar litros e vazão da peça na mira</label><label><input type="checkbox" data-f="d2"' + (c.d2 !== false ? ' checked' : '') + '> Água andando e níveis no mapa 2D</label></div>'
      + (R && !R.vazia ? '<h4>Balanço dos litros <span style="text-transform:none">(' + esc(nMapa) + ')</span></h4><table><tbody>' + ENTRA.map((e) => '<tr><td>➕ ' + e[1] + '</td><td class="n" data-t="' + e[0] + '"></td></tr>').join('') + SAI.map((e) => '<tr><td>➖ ' + e[1] + '</td><td class="n" data-t="' + e[0] + '"></td></tr>').join('') + '<tr><td>🛢️ Guardado agora em caixas, peças e canos</td><td class="n" data-t="_g"></td></tr><tr><td><b>Diferença da conta</b> (entrou − saiu − variação do que está guardado)</td><td class="n" data-t="_d"></td></tr></tbody></table><div class="jLinha">' + btn('zerar', '↺ Zerar o balanço') + '</div>' : '') + '</div>';
    S.linhas = [...q.querySelectorAll('[data-t]')].map((el) => ({ el, t: el.dataset.t }));
  }

  /* — Caminho da água (esquema animado) — */
  const NO = {   /* x, y, largura, altura, título, grupos */
    rua: [14, 296, 96, 74, 'Rua', []], cist: [150, 300, 128, 70, 'Cisterna', []], bomba: [318, 306, 74, 58, 'Bombas', ['bombas']], caixa: [298, 26, 142, 70, "Caixas d'água", ['caixas']], quente: [478, 26, 96, 58, 'Água quente', ['banho']],
    vasos: [478, 112, 108, 38, 'Vasos', ['vasos']], pias: [600, 112, 108, 38, 'Pias e ralos', ['pias']], banho: [478, 158, 108, 38, 'Chuveiros', ['banho']], beber: [600, 158, 108, 38, 'Água de beber', ['beber']], maquinas: [478, 204, 108, 38, 'Lavadoras', ['maquinas']], ar: [600, 204, 108, 38, 'Ar central', ['ar']], jardim: [478, 250, 108, 38, 'Jardim', ['jardim']], incendio: [600, 250, 108, 38, 'Incêndio', ['incendio']],
    insp: [612, 318, 104, 52, 'Caixas de esgoto', ['esgoto']], trata: [748, 318, 104, 52, 'Tratamento', ['esgoto', 'obras']], chuva: [748, 26, 104, 58, 'Água de chuva', ['chuva']],
  };
  function resumo(R) {
    const N = {}; Object.keys(NO).forEach((k) => { N[k] = { n: 0, q: 0, V: 0, v: 0, linha: 'fria' }; }); const soma = (k, a, cs) => { const x = N[k]; x.n++; (cs || a.lista).forEach((n) => { x.q += n.q; x.V += n.V; x.v += Math.max(0, n.vaz); if (n.s.linha) x.linha = n.s.linha; }); x.v += Math.max(0, +a.est.jato || 0); };
    const ys = R.aps.filter((a) => a.def.bomba).map((a) => a.y), yb = ys.length ? Math.min(...ys) + 1.5 : -1e9;
    R.aps.forEach((a) => { const g = grupoDe(a.o), t = a.o.tipo; if (!a.lista.length) return; if (g === 'caixas') soma(t === 'cisterna378' || a.y < yb ? 'cist' : 'caixa', a); else if (g === 'bombas') { if (a.def.bomba) { N.bomba.n++; N.bomba.v += +a.est.vazao || 0; N.bomba.lig = N.bomba.lig || a.est.ligada; N.bomba.q += a.lista[0].q; N.bomba.V += a.lista[0].V; } } else if (g === 'banho') soma(/^aquecedor/.test(t) ? 'quente' : 'banho', a); else if (g === 'esgoto') soma(/^(fossa|filtro_an|biodig)/.test(t) ? 'trata' : 'insp', a); else if (t === 'ete') soma('trata', a); else if (N[g]) soma(g, a); });
    N.quente.linha = 'quente'; N.insp.linha = N.trata.linha = 'esgoto'; N.chuva.linha = 'pluvial'; const e = (R.tot.esgoto || 0), r = (R.tot.rua || 0), t = performance.now(), f = S.fl; if (f.R !== R) { f.R = R; f.t = t; f.e = e; f.r = r; f.vr = f.ve = 0; } const dt = (t - f.t) / 1000; if (dt > 0.4) { f.vr = Math.max(0, r - f.r) / dt; f.ve = Math.max(0, e - f.e) / dt; f.t = t; f.e = e; f.r = r; }
    let ve = 0; R.tubos.forEach((x) => { if (x.vaz > ve) ve = x.vaz; }); N.fluxo = { rua: f.vr, esg: Math.max(ve, f.ve), apar: Object.keys(NO).filter((k) => NO[k][0] === 478 || NO[k][0] === 600).reduce((s, k) => s + (k === 'quente' ? 0 : N[k].v), 0), bomba: N.bomba.v, chuva: A.chuva() > 0 && N.chuva.n ? 0.4 : 0 }; let h = 0; R.canos.forEach((c) => { if (c.hid) h++; }); N.rua.n = 1; N.rua.hid = h; N.rua.eta = R.aps.some((a) => a.o.tipo === 'eta'); N.ete = R.aps.some((a) => a.o.tipo === 'ete'); N.pub = R.aps.some((a) => a.o.tipo === 'rede_publica'); return N;
  }
  function abaCaminho(q, R) {
    q.innerHTML = '<canvas class="ag-cv" role="img" aria-label="Esquema do caminho da água, da rua ao tratamento de esgoto"></canvas><div class="jLinha"><span class="jDica" data-r="leg">Clique numa etapa para abrir as peças dela. As etapas apagadas não existem neste mapa.</span><span style="flex:1"></span>' + (em3D() ? btn('passeio', '🎬 Seguir a água no 3D', 'A câmera vai da rua à estação de esgoto, uma etapa por vez') : '') + '</div>';
    const cv = q.querySelector('canvas'), LW = 866, LH = 392; S.cv = cv; let tq = 0; cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LW, y = (e.clientY - r.top) / r.height * LH, k = Object.keys(NO).find((n) => { const d = NO[n]; return x >= d[0] && x <= d[0] + d[2] && y >= d[1] && y <= d[1] + d[3]; }); if (!k || !NO[k][5].length && k !== 'cist') return; S.abertos = new Set(k === 'cist' ? ['caixas'] : NO[k][5]); S.filtro = ''; S.aba = 'niveis'; desenhar(); });
    const passo = (t) => { if (!S.j || S.aba !== 'caminho' || !cv.isConnected) return; S.raf = requestAnimationFrame(passo); if (t - tq < 48 || document.hidden) return; tq = t; try { pintar(cv, LW, LH, t / 1000); } catch (e) { console.warn('[Agua378] esquema', e); cancelAnimationFrame(S.raf); } }; S.raf = requestAnimationFrame(passo);
  }
  function pintar(cv, LW, LH, t) {
    const R = A.rede(); if (!R) return; const r = cv.clientWidth || 800, dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r * dpr), h = Math.round(r * LH / LW * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!S.cor || S.corT !== document.documentElement.className + document.body.className) { const g = getComputedStyle(S.j.el); S.cor = { tx: g.color, fundo: g.backgroundColor, bd: g.borderTopColor }; S.corT = document.documentElement.className + document.body.className; }
    if (!S.N || t - S.Nt > 0.3 || S.NR !== R) { S.N = resumo(R); S.Nt = t; S.NR = R; } const N = S.N, g = cv.getContext('2d'), C = S.cor, F = N.fluxo; g.setTransform(w / LW, 0, 0, w / LW, 0, 0); g.clearRect(0, 0, LW, LH); g.lineJoin = 'round'; g.lineCap = 'round';
    /* terreno, prédio e telhado */
    g.fillStyle = 'rgba(122,96,64,.20)'; g.fillRect(0, 290, LW, LH - 290); g.strokeStyle = C.bd; g.lineWidth = 1.5; g.strokeRect(290, 104, 430, 186); g.beginPath(); g.moveTo(276, 104); g.lineTo(734, 104); g.stroke();
    const cano = (P, linha, q, on) => { g.setLineDash([]); g.globalAlpha = on ? 1 : 0.22; g.lineWidth = 9; g.strokeStyle = C.bd; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); if (on) { g.lineWidth = 5.5; g.strokeStyle = css((A.LINHA[linha] || A.LINHA.fria).cor); g.stroke(); if (q > 1e-4) { g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.85)'; g.setLineDash([7, 13]); g.lineDashOffset = -(t * (22 + 60 * Math.min(1, Math.sqrt(q)))) % 20; g.stroke(); g.setLineDash([]); } } g.globalAlpha = 1; };
    const sx = 292, temC = N.cist.n > 0, temB = N.bomba.n > 0, temX = N.caixa.n > 0, ap = Object.keys(NO).some((k) => (NO[k][0] === 478 || NO[k][0] === 600) && k !== 'quente' && N[k].n), esg = N.insp.n || N.trata.n || R.tubos.size;
    if (temC) { cano([[110, 340], [150, 340]], 'fria', F.rua, true); if (temB) { cano([[278, 340], [318, 340]], 'fria', F.bomba, true); cano([[356, 306], [356, 96]], 'fria', F.bomba, temX); } else cano([[278, 330], [sx, 330], [sx, 60], [298, 60]], 'fria', F.apar, temX); } else cano([[110, 334], [126, 334], [126, 60], [298, 60]], 'fria', F.rua, true);
    cano([[440, 74], [460, 74], [460, 290 - 21]], 'fria', F.apar, ap); [131, 177, 223, 269].forEach((y, i) => { const a = ['vasos', 'banho', 'maquinas', 'jardim'][i], b = ['pias', 'beber', 'ar', 'incendio'][i]; cano([[460, y], [478, y]], 'fria', N[a].v + N[b].v, N[a].n + N[b].n > 0); if (N[b].n) cano([[586, y], [600, y]], 'fria', N[b].v, true); }); cano([[440, 46], [478, 46]], 'fria', 0, N.quente.n > 0);
    cano([[726, 112], [726, 344], [716, 344]], 'esgoto', F.esg, !!(ap && esg)); [131, 177, 223].forEach((y, i) => cano([[708, y], [726, y]], 'servida', N[['pias', 'beber', 'ar'][i]].v + N[['vasos', 'banho', 'maquinas'][i]].v, !!(ap && esg))); cano([[716, 356], [748, 356]], 'esgoto', F.esg, N.trata.n > 0 && N.insp.n > 0); cano([[800, 84], [800, 120], [745, 120], [745, 300]], 'pluvial', F.chuva, N.chuva.n > 0);
    Object.keys(NO).forEach((k) => {
      const d = NO[k], n = N[k], [x, y, l, a, tit] = d, on = n.n > 0; g.globalAlpha = on ? 1 : 0.32; g.fillStyle = C.fundo; g.beginPath(); g.roundRect(x, y, l, a, 8); g.fill();
      if (on && n.V > 0) { const f = cl(n.q / n.V, 0, 1), hy = y + a - f * (a - 3), cor = css((A.LINHA[n.linha] || A.LINHA.fria).cor); g.save(); g.beginPath(); g.roundRect(x + 1.5, y + 1.5, l - 3, a - 3, 7); g.clip(); g.fillStyle = cor; g.globalAlpha = 0.42; g.beginPath(); g.moveTo(x, y + a); g.lineTo(x, hy); for (let i = 0; i <= 12; i++) g.lineTo(x + l * i / 12, hy + (f > 0.01 && f < 0.995 ? Math.sin(t * 2.4 + i * 0.9) * 1.6 : 0)); g.lineTo(x + l, y + a); g.fill(); g.restore(); }
      g.globalAlpha = on ? 1 : 0.4; g.strokeStyle = C.bd; g.lineWidth = 1.6; g.beginPath(); g.roundRect(x, y, l, a, 8); g.stroke(); g.fillStyle = C.tx; g.textAlign = 'center'; g.font = '600 12px system-ui,sans-serif'; const baixa = a < 45; g.fillText(tit, x + l / 2, y + (baixa ? 15 : 18)); g.font = '11px system-ui,sans-serif';
      const l1 = k === 'rua' ? (A.cfg().ruaAberta === false ? 'sem água' : vz(F.rua)) : k === 'bomba' ? (on ? (n.lig ? vz(n.v) : 'paradas') : '') : on ? (n.V > 0 ? Math.round(n.q / n.V * 100) + ' % de ' + lit(n.V) : '') : 'não há'; g.fillText(l1, x + l / 2, y + (baixa ? 30 : 34)); if (!baixa) { const l2 = k === 'rua' ? (n.hid ? n.hid + (n.hid > 1 ? ' hidrômetros' : ' hidrômetro') : n.eta ? 'da ETA' : '') : on ? n.n + (n.n > 1 ? ' peças' : ' peça') : ''; if (l2) g.fillText(l2, x + l / 2, y + 49); } g.globalAlpha = 1;
    });
    g.fillStyle = C.tx; g.textAlign = 'left'; g.font = '11px system-ui,sans-serif'; g.globalAlpha = 0.8; g.fillText(N.ete ? 'segue para a ETE e volta limpo ao rio' : N.pub ? 'segue pela rede pública' : '', 612, 386); g.globalAlpha = 1;
  }

  /* — passeio seguindo a água (3D) — */
  const PS = { L: null, i: 0, t: 0, auto: true, iv: 0 };
  function paradas(R) {
    const L = [], add = (rot, a) => { if (a && !L.some((x) => x.id === a.id)) L.push({ rot, id: a.id }); }, ap = (f) => R.aps.find(f); let h = null; R.canos.forEach((c) => { if (!h && c.hid) h = c; });
    add('🏭 estação que trata a água', ap((a) => a.o.tipo === 'eta')); add('🔢 hidrômetro: a água entra', h); add('🛢️ cisterna', ap((a) => a.o.tipo === 'cisterna378' && a.k !== 'chuva_1000')); add('⚙️ bomba: empurra para cima', ap((a) => a.def.bomba)); add("🛢️ caixa d'água de cima", R.aps.filter((a) => a.def.tanque && grupoDe(a.o) === 'caixas' && a.o.tipo !== 'cisterna378').sort((a, b) => b.y - a.y)[0]);
    let rg = null; R.canos.forEach((c) => { if (!rg && /^registro/.test(A.papel(c.pc)) && c.q > 0) rg = c; }); add('🔧 registro', rg); add('🚰 pia', ap((a) => /^(pia|lavatorio|bancada_cubas)/.test(a.o.tipo))); add('🚿 chuveiro', ap((a) => a.o.tipo === 'chuveiro-eletrico')); add('🚽 vaso', ap((a) => /^vaso/.test(a.o.tipo)));
    add('🕳️ caixa de gordura', ap((a) => a.o.tipo === 'caixa_gordura')); add('🕳️ caixa de inspeção', ap((a) => a.o.tipo === 'caixa_inspecao')); add('🧫 tratamento no terreno', ap((a) => /^(fossa|biodig|filtro_an)/.test(a.o.tipo))); add('🚇 rede pública', ap((a) => a.o.tipo === 'rede_publica')); add('🏭 estação de esgoto', ap((a) => a.o.tipo === 'ete')); return L;
  }
  function passeio() {
    const R = A.rede(); if (!R || !em3D()) { toast('Abra o Ver em 3D para seguir a água.', 'warn'); return; } const L = paradas(R); if (!L.length) { toast('Este mapa não tem peças de água.', 'warn'); return; } if (S.j) S.j.fechar(); PS.L = L; PS.i = -1; PS.auto = true; clearInterval(PS.iv); PS.iv = setInterval(() => { if (!PS.L) { clearInterval(PS.iv); return; } if (PS.auto && performance.now() - PS.t > 7000) { if (PS.i >= PS.L.length - 1) pararPasseio(); else vaiPara(PS.i + 1); } }, 400); vaiPara(0);
  }
  function vaiPara(i) { if (!PS.L) return; PS.i = cl(i, 0, PS.L.length - 1); PS.t = performance.now(); const p = PS.L[PS.i], a = A.ap(p.id); ir(p.id); if (a) { usar(a, true); setTimeout(() => usar(a, false), 5000); } }
  function pararPasseio() { PS.L = null; clearInterval(PS.iv); }

  /* ═════════════ eventos ═════════════ */
  const DESL = new Map();
  function usarPor(a, s) { const r = usar(a, true); if (!r) return ''; clearTimeout(DESL.get(a.id)); DESL.set(a.id, setTimeout(() => { DESL.delete(a.id); usar(a, false); }, s * 1000)); return r; }
  function clique(e) {
    const ab = e.target.closest('[data-aba]'); if (ab) { S.aba = ab.dataset.aba; S.foco = null; desenhar(); return; } const b = e.target.closest('[data-a]'); if (!b || b.dataset.a === 'fechar') return; const R = A.rede(), id = (b.closest('[data-id]') || {}).dataset, a = R && id && R.ap.get(id.id), k = (b.closest('[data-k]') || {}).dataset, q = b.dataset.a;
    if (q === 'encher' || q === 'esvaziar') { if (a) A.encher(a.id, k ? k.k : null, q === 'encher' ? 1 : -1); } else if (q === 'usar') { if (a) { const r = usarPor(a, 8); if (r) toast(nomeDe(a.o) + ': ' + r); else toast('Esta peça trabalha sozinha: use ⬆ e ⬇ para ver a água.'); } } else if (q === 'ir') { if (id) ir(id.id); }
    else if (q === 'girar') { const c = R.canos.get(id.id); if (c) { const o = c.pc.o, ch = id.m === 'torneira' ? 'torneira' : /^(tampao|plug)$/.test(id.m) ? 'tampao380' : 'registro364', pad = id.m === 'torneira' ? false : id.pad === '1', ab = A.alterna(o, ch, pad); A.refaz(o); if (W('AguaPorque380')) AguaPorque380.mexeu(o, ab); atualizar(true); } }
    else if (q === 'encherTudo' || q === 'esvaziarTudo') { if (R) { const v = q === 'encherTudo' ? 1 : -1; R.aps.forEach((x) => x.lista.forEach((n) => { if (!n.s.fixo) n.man = v; })); A.acordar(); } } else if (q === 'usarTodos') { if (R) { let n = 0; R.aps.forEach((x) => { if (!x.lista.length || /^(ct-ha-caixa|reservatorio|cisterna|bomba|tanque364)/.test(x.o.tipo) && !x.lista.some((c) => c.s.proprio)) return; if (usarPor(x, 10)) n++; }); toast(n + ' peças em uso por 10 segundos'); } }
    else if (q === 'testar') { testar({ devagar: S.devagar }); desenhar(); } else if (q === 'zerar') { zerar(); atualizar(true); } else if (q === 'ligar') { A.gravarCfg({ ativo: true }); setTimeout(() => { refazCena(); desenhar(); }, 450); } else if (q === 'passeio') passeio();
  }
  /** peças cujo desenho muda com a simulação ligada ou desligada (água parada de enfeite) */
  function refazCena() { try { const R = A.rede(), v = V3(), m = R ? R.map : v && v._map; if (!em3D() || !m) return; (m.objects || []).forEach((o) => { if (/^(eta|ete|fossa_septica|torneira-jardim)$/.test(o.tipo)) A.refaz(o); }); } catch (e) { /* ignora */ } }
  function muda(e) {
    const f = e.target.dataset && e.target.dataset.f; if (!f || f === 'filtro') return; if (f === 'devagar') { S.devagar = e.target.checked; return; } const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value, tr = e.target.closest('[data-id]'), a = tr && A.ap(tr.dataset.id);
    if (f === 'bomba') { if (a) { A.gravarObj(a.o, { bomba378: v }); A.acordar(); } return; } if (f === 'limpeza') { if (a && A.limpezaLigada(a) !== v) { A.alternaLimpeza(a); if (W('AguaPorque380')) AguaPorque380.mexeu(a.o, v); } A.acordar(); return; } if (f === 'boia') { if (a) chave(a.o, 'boia378', v); A.acordar(); return; }
    A.gravarCfg({ [f]: f === 'raiox' ? v : typeof v === 'boolean' ? v : f === 'raio' ? cl(+v || 14, 4, 60) : +v }); if (f === 'ativo') setTimeout(() => { refazCena(); desenhar(); }, 450);
    try { if (W('Agua378Cena')) { Agua378Cena.E.sujo = true; Agua378Cena.pedir2D(); } } catch (er) { /* ignora */ }
  }
  let tf = 0; function digita(e) { if (!e.target.dataset || e.target.dataset.f !== 'filtro') return; S.filtro = e.target.value.trim(); clearTimeout(tf); tf = setTimeout(() => { const q = S.j && S.j.corpo.querySelector('[data-r="grupos"]'), R = A.rede(); if (q && R) { grupos(q, R); atualizar(true); } }, 180); }

  /* ═════════════ atualização ═════════════ */
  function atualizar(ja) {
    if (!S.j || !S.j.el.isConnected) return; const t = performance.now(); if (!ja && t - S.t < 320) return; S.t = t; const R = A.rede(); if (R !== S.R) { if (S.base && S.base.R !== R) zerar(); if (!T.rodando) { desenhar(); return; } }
    const res = S.j.rod.querySelector('[data-r="res"]'); if (R && !R.vazia) { let n = 0; R.aps.forEach((a) => { n += a.lista.length; }); poe(res, 't', R.aps.length + ' peças, ' + n + ' compartimentos, ' + (R.canos.size + R.tubos.size) + ' canos e conexões · ' + lit(guardada(R)) + ' guardados'); } else poe(res, 't', ''); if (!R) return;
    if (S.aba === 'niveis') { S.linhas.forEach((l) => { if (!l.a) return; l.cs.forEach((c) => { if (!c.n) return; poe(c.i, 'x', cl(c.n.q / c.n.V, 0, 1).toFixed(3)); poe(c.t, 't', lit(c.n.q) + ' / ' + lit(c.n.V)); }); poe(l.est, 't', estadoTxt(l.a)); }); S.j.corpo.querySelectorAll('details').forEach((d) => { if (!d._L) return; let q = 0, V = 0; d._L.forEach((a) => a.lista.forEach((n) => { q += n.q; V += n.V; })); poe(d.querySelector('[data-r="soma"]'), 't', d._L.length + (d._L.length > 1 ? ' peças' : ' peça') + ' · ' + lit(q) + ' de ' + lit(V)); }); }
    else if (S.aba === 'registros') S.linhas.forEach((l) => { if (l.c) { const o = l.c.pc.o, tor = l.el.dataset.m === 'torneira', tp = /^(tampao|plug)$/.test(l.el.dataset.m), ab = A.API.aberto(o, tor ? 'torneira' : tp ? 'tampao380' : 'registro364', !tor && l.el.dataset.pad === '1'), pq = ab && l.c.vaz <= 1e-4 && W('AguaPorque380') ? AguaPorque380.porque(o.id) : null; poe(l.vz, 't', l.c.vaz > 1e-4 ? vz(l.c.vaz) : Math.round(l.c.q / l.c.V * 100) + ' % cheio' + (pq ? ' · ' + pq.c : '')); poe(l.vz, 'title', pq ? 'Não sai água: ' + pq.t : ''); if (l.g) poe(l.g, 't', tp ? (ab ? '🟢 sem o tampão · pôr' : '🔴 tampado · tirar') : ab ? '🟢 aberto · fechar' : '🔴 fechado · abrir'); if (l.hid) poe(l.hid, 't', nf((+o.litros376 || 0) / 1000, 3) + ' m³'); } else if (l.a && l.vz) poe(l.vz, 't', bombaTxt(l.a)); });
    else if (S.aba === 'teste') poe(S.j.corpo.querySelector('[data-r="fase"]'), 't', T.fase || (S.j.corpo.querySelector('[data-r="fase"]') || {}).textContent || '');
    else if (S.aba === 'ajustes' && S.linhas.length) { if (!S.base || S.base.R !== R) zerar(); const b = S.base, d = (k) => (R.tot[k] || 0) - (b.tot[k] || 0), g = guardada(R), en = ENTRA.reduce((s, x) => s + d(x[0]), 0), sa = SAI.reduce((s, x) => s + (x[0] === 'tratado' ? 0 : d(x[0])), 0) + (R.ete ? d('tratado') : 0); S.linhas.forEach((l) => poe(l.el, 't', l.t === '_g' ? lit(g) : l.t === '_d' ? nf(en - sa - (g - b.g), 2) + ' L' : lit(d(l.t)))); }
  }
  A.ouvir(() => { if (T.ver) T.ver(); if (S.j) atualizar(false); SEC.forEach(pintaSec); });

  /* ═════════════ seção nas propriedades de cada peça (2D e 3D) ═════════════ */
  const SEC = new Set();
  function pintaSec(x) { if (!x.el.isConnected) { SEC.delete(x); return; } const a = A.ap(x.id); if (!a) return; x.cs.forEach((c) => { const n = a.comps[c.k]; if (!n) return; poe(c.i, 'x', cl(n.q / n.V, 0, 1).toFixed(3)); poe(c.t, 't', lit(n.q) + ' / ' + lit(n.V)); }); }
  function secao(p, o) {
    const a = A.ap(o.id), R = A.rede(), c = !a && R && (R.canos.get(o.id) || R.tubos.get(o.id)); if ((!a || !a.lista.length) && !c || p.querySelector('.ag378-sec')) return; estilo(); const d = document.createElement('div'); d.className = 'map-panel-section ag378-sec';
    d.innerHTML = '<div class="map-panel-section-title">💧 Água</div>' + (a ? a.lista.map((n) => '<div data-k="' + esc(n.id) + '" style="display:flex;gap:6px;align-items:center;font-size:12px;margin:3px 0"><span style="min-width:92px">' + esc(n.s.rot || n.id) + '</span><div class="ag-b"><i style="background:' + css((A.LINHA[n.s.linha || 'fria'] || A.LINHA.fria).cor) + '"></i></div><span class="ag-n" style="min-width:96px;text-align:right;font-variant-numeric:tabular-nums"></span>' + (n.s.fixo ? '' : '<button type="button" class="btn sm" data-ag="1" title="Encher">⬆</button><button type="button" class="btn sm" data-ag="-1" title="Esvaziar">⬇</button>') + '</div>').join('') : '<div style="font-size:12px;opacity:.85">Cabem ' + lit(c.V) + ' de ' + ((A.LINHA[c.linha] || {}).rot || 'água') + '; agora tem ' + lit(c.q) + ' (' + Math.round(c.q / c.V * 100) + ' %).</div>') + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' + (a ? '<button type="button" class="btn sm" data-ag="usar">▶ Usar por 8 s</button>' : '') + '<button type="button" class="btn sm secondary" data-ag="abrir">💧 Água e esgoto…</button></div>';
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-ag]'); if (!b) return; const q = b.dataset.ag, x = A.ap(o.id); if (q === 'abrir') abrir(o.id); else if (q === 'usar') { if (x && !usarPor(x, 8)) toast('Esta peça trabalha sozinha: use ⬆ e ⬇ para ver a água.'); } else A.encher(o.id, b.closest('[data-k]').dataset.k, +q); });
    const cab = p.querySelector('.map-panel-section'), pai = p.querySelector('.map-panel-body') || p; if (cab && cab.parentNode) cab.parentNode.insertBefore(d, cab.nextSibling); else pai.appendChild(d);
    if (a) { const x = { el: d, id: o.id, cs: [...d.querySelectorAll('[data-k]')].map((l) => ({ k: l.dataset.k, i: l.querySelector('i'), t: l.querySelector('.ag-n') })) }; SEC.add(x); pintaSec(x); }
  }
  function ganchoPainel(n) {
    const M = W('MapView'); if (!M || typeof M._openObjectPanel !== 'function') { if (n < 200) setTimeout(() => ganchoPainel(n + 1), 400); return; } if (M._openObjectPanel._ag378) return; const f0 = M._openObjectPanel;
    const f = function (o) { const r = f0.apply(this, arguments), pos = () => { try { const p = this._panelEl; if (p && o && A.cfg().ativo !== false) secao(p, o); } catch (e) { console.warn('[Agua378] painel', e); } }; if (r && typeof r.then === 'function') r.then(pos, pos); else pos(); return r; }; Object.keys(f0).forEach((k) => { f[k] = f0[k]; }); f._ag378 = true; M._openObjectPanel = f;
  }
  ganchoPainel(0);

  /* ═════════════ onde abrir e modos especiais ═════════════ */
  (function botao(n) { const F = W('Ferr344'); if (!F) { if (n < 100) setTimeout(() => botao(n + 1), 300); return; } F.botao({ id: 'agua378', html: '💧 Água e esgoto', titulo: 'Água e esgoto: o caminho da rua à estação, níveis, encher e esvaziar, registros, bombas e teste de todas as peças', aoClicar: () => abrir() }); })(0);
  (function modos(n) {
    const M = W('Modos378'); if (!M) { if (n < 100) setTimeout(() => modos(n + 1), 300); return; } const vels = [1, 10, 60, 600];
    M.registrar({ id: 'agua378-raiox', onde: '3d', rot: '💧 Raio-x da água', nome: () => '💧 Raio-x da água', ativo: () => (A.cfg().ativo !== false && A.cfg().raiox === 'perto' && em3D() && A.rede() && !A.rede().vazia ? { v: A.cfg().vel } : null),
      itens: (c) => [{ t: 'E', f: 'usar a peça da mira', k: 'KeyE' }, { t: '💧', f: 'níveis, encher e esvaziar', a: () => abrir() }, { t: '⏩', f: 'velocidade da água: ' + (c.v === 1 ? 'tempo real' : c.v + ' vezes'), a: () => A.gravarCfg({ vel: vels[(vels.indexOf(+c.v) + 1) % vels.length] }) }, { t: '👓', f: 'só a peça da mira', a: () => A.gravarCfg({ raiox: 'mira' }) }], sair: () => ({ t: '✕', f: 'sair do raio-x', a: () => A.gravarCfg({ raiox: 'mira' }) }), leve: true, texto: () => 'Mostra a água dentro de canos, caixas e peças fechadas perto do personagem. Liga em 💧 Água e esgoto › Ajustes.' });
    M.registrar({ id: 'agua378-passeio', onde: '3d', rot: '🎬 Seguir a água', fixo: true, nome: () => '🎬 Seguindo a água' + (PS.L ? ': ' + PS.L[PS.i].rot : ''), conta: () => (PS.L ? String(PS.i + 1).padStart(String(PS.L.length).length, '\u2007') + ' de ' + PS.L.length : ''), ativo: () => (PS.L && em3D() ? { i: PS.i, a: PS.auto } : null),
      itens: (c) => [{ t: '⏮', f: 'etapa anterior', a: () => vaiPara(PS.i - 1), foco: true, antes: true }, { t: '⏭', f: 'próxima etapa', a: () => (PS.i >= PS.L.length - 1 ? pararPasseio() : vaiPara(PS.i + 1)), foco: true }, { t: c.a ? '⏸' : '▶', f: c.a ? 'ficar nesta etapa' : 'seguir sozinho', w: '13em', a: () => { PS.auto = !PS.auto; PS.t = performance.now(); } }, { t: '💧', f: 'janela Água e esgoto', a: () => abrir(PS.L && PS.L[PS.i].id) }], sair: () => ({ t: '✕', f: 'parar o passeio', a: pararPasseio }), texto: () => 'A câmera vai da entrada da água até a estação de esgoto. Abre em 💧 Água e esgoto › Caminho da água.' });
  })(0);

  window.Agua378Janela = { abrir, fechar: () => { if (S.j) S.j.fechar(); }, usar, testar, resultado: () => T.res, ir, passeio, pararPasseio, paradas, grupoDe, GRUPOS, resumo, nomeDe, estado: S };
})();
