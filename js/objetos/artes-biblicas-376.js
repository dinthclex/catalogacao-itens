/* =====================================================================================================================
 * js/objetos/artes-biblicas-376.js — [376ª] ARTES BASEADAS NA BÍBLIA (domínio público) — window.ArtesBiblicas376.
 *
 * Pedido: "Pesquise sobre artes feitas baseadas na Bíblia que estejam em domínio público, implemente artes para as histórias e menções
 * bíblicas. Coloque como itens independentes no catálogo e como opção de irem aparecendo de acordo com o que está sendo lido no objeto bíblia.
 * Por padrão desabilitado."
 *
 * De onde vêm: as 100 gravuras de "The Doré Bible Gallery", de Gustave Doré (1832-1883), publicadas pelo Projeto Gutenberg (livro 8710), da
 * criação de Eva ao cavalo amarelo do Apocalipse. Cada uma está ligada à passagem que ilustra.
 * O que faz: (1) 100 quadros no catálogo ("Gravura bíblica"), de parede, com moldura e passe-partout; o E lê a passagem; (2) dados para a leitura
 * em foco mostrar a gravura do trecho lido (opção em js/objetos/biblia-leitura-375.js). As imagens ficam em 10 arquivos
 * (assets/artes-biblicas/dore-1.js a dore-10.js), carregados só quando uma gravura daquele grupo aparece; em base64 porque, em file:///, o 3D não
 * pode usar uma imagem solta do disco. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const L = [
    'A criação de Eva|Gênesis 2:18-24',
    'A expulsão do Éden|Gênesis 3:22-24',
    'A morte de Abel|Gênesis 4:1-16',
    'O dilúvio|Gênesis 7:11-24',
    'Noé amaldiçoa Canaã|Gênesis 9:18-27',
    'A torre de Babel|Gênesis 11:1-9',
    'Abraão recebe os três visitantes|Gênesis 18:1-8',
    'A destruição de Sodoma|Gênesis 19:15-28',
    'A despedida de Agar|Gênesis 21:9-14',
    'Agar no deserto|Gênesis 21:15-21',
    'A prova da fé de Abraão|Gênesis 22:1-14',
    'O sepultamento de Sara|Gênesis 23:1-20',
    'Eliézer e Rebeca|Gênesis 24:9-28',
    'Isaque abençoa Jacó|Gênesis 27:1-29',
    'Jacó guarda os rebanhos de Labão|Gênesis 29:1-30',
    'José vendido pelos irmãos|Gênesis 37:12-36',
    'José interpreta o sonho de Faraó|Gênesis 41:1-36',
    'José se dá a conhecer aos irmãos|Gênesis 45:1-16',
    'Moisés nas águas do Nilo|Êxodo 2:1-10',
    'A batalha de Gibeão|Josué 10:5-15',
    'Jael e Sísera|Juízes 4:15-22',
    'O cântico de Débora|Juízes 5:1-31',
    'Jefté e a filha|Juízes 11:29-35',
    'A filha de Jefté e as companheiras|Juízes 11:36-40',
    'Sansão mata o leão|Juízes 14:5-6',
    'Sansão e Dalila|Juízes 16:4-20',
    'A morte de Sansão|Juízes 16:21-31',
    'Noemi e as noras|Rute 1:1-19',
    'Rute e Boaz|Rute 2:1-17',
    'A volta da arca|1 Samuel 6:1-16',
    'Saul e Davi|1 Samuel 18:5-11',
    'Davi poupa Saul|1 Samuel 24:1-22',
    'A morte de Saul|1 Samuel 31:1-10',
    'A morte de Absalão|2 Samuel 18:6-17',
    'Davi chora por Absalão|2 Samuel 18:24-33',
    'Salomão|1 Reis 4:29-34',
    'O julgamento de Salomão|1 Reis 3:16-28',
    'Os cedros para o templo|1 Reis 5:1-18',
    'O profeta morto por um leão|1 Reis 13:11-28',
    'Elias e os mensageiros de Acazias|2 Reis 1:9-16',
    'Elias sobe no carro de fogo|2 Reis 2:1-13',
    'A morte de Jezabel|2 Reis 9:30-37',
    'Ester acusa Hamã|Ester 7:1-10',
    'O profeta Isaías|Isaías 1:1-4',
    'A destruição do exército de Senaqueribe|2 Reis 19:32-37',
    'Baruque|Jeremias 36:1-4',
    'Ezequiel profetiza|Ezequiel 2:1-7',
    'A visão do vale de ossos|Ezequiel 37:1-14',
    'O profeta Daniel|Daniel 1:17-21',
    'A fornalha ardente|Daniel 3:8-28',
    'O banquete de Belsazar|Daniel 5:1-31',
    'Daniel na cova dos leões|Daniel 6:10-23',
    'O profeta Amós|Amós 1:1-2',
    'Jonas prega em Nínive|Jonas 3:1-10',
    'Daniel e os sacerdotes de Bel|Acréscimos a Daniel 14:1-21',
    'Heliodoro castigado no templo|2 Macabeus 3:23-29',
    'O nascimento de Jesus|Lucas 2:1-20',
    'A estrela do Oriente|Mateus 2:1-10',
    'A fuga para o Egito|Mateus 2:13-15',
    'O massacre dos inocentes|Mateus 2:16-18',
    'Jesus entre os doutores|Lucas 2:41-52',
    'Jesus cura os doentes|Mateus 4:23-24',
    'O Sermão do Monte|Mateus 5:1-48',
    'Jesus acalma a tempestade|Mateus 8:23-27',
    'O mudo endemoninhado|Mateus 9:32-34',
    'Jesus na sinagoga|Mateus 13:53-58',
    'As espigas no sábado|Marcos 2:23-28',
    'Jesus anda sobre as águas|Marcos 6:45-52',
    'A entrada em Jerusalém|Mateus 21:1-11',
    'Jesus e o tributo a César|Marcos 12:13-17',
    'A oferta da viúva|Marcos 12:41-44',
    'A filha de Jairo|Marcos 5:22-43',
    'O bom samaritano|Lucas 10:30-33',
    'A chegada à hospedaria|Lucas 10:34-37',
    'O filho pródigo|Lucas 15:11-32',
    'Lázaro e o rico|Lucas 16:19-31',
    'O fariseu e o publicano|Lucas 18:9-14',
    'Jesus e a samaritana|João 4:5-30',
    'Jesus e a mulher adúltera|João 8:1-11',
    'A ressurreição de Lázaro|João 11:30-45',
    'Maria Madalena|João 20:11-18; Marcos 16:9',
    'A última ceia|Mateus 26:17-30',
    'A agonia no jardim|Lucas 22:39-46',
    'A oração no Jardim das Oliveiras|Mateus 26:36-46',
    'A traição de Judas|Marcos 14:41-50',
    'Jesus cai sob a cruz|Marcos 15:20-22',
    'A flagelação|João 19:1-3; Mateus 27:26',
    'A crucificação|Mateus 27:33-44',
    'O fim da crucificação|Mateus 27:45-56',
    'O sepultamento de Jesus|Mateus 27:57-61',
    'O anjo no sepulcro|Mateus 28:1-8',
    'O caminho de Emaús|Lucas 24:13-35',
    'A ascensão|Lucas 24:50-53; Atos 1:6-11',
    'O martírio de Estêvão|Atos 7:54-60',
    'A conversão de Saulo|Atos 9:1-9',
    'A libertação de Pedro|Atos 12:1-11',
    'Paulo em Éfeso|Atos 19:11-20',
    'Paulo ameaçado em Jerusalém|Atos 21:27-40',
    'O naufrágio de Paulo|Atos 27:33-44',
    'A Morte no cavalo amarelo|Apocalipse 6:7-8'];
  const DIM = [0.803,0.781,0.787,0.775,0.796,0.804,0.81,0.782,0.784,0.782,0.804,0.776,0.806,0.754,0.825,0.81,0.778,0.762,0.835,1.287,0.771,0.752,0.828,1.286,0.783,0.782,0.772,0.833,0.793,1.272,0.775,0.771,0.784,0.78,0.786,0.788,0.794,0.791,0.84,0.782,0.774,0.779,0.778,0.824,0.768,0.781,0.785,0.787,0.767,0.778,0.776,0.775,0.816,0.776,0.787,0.773,0.778,0.781,0.835,0.782,0.797,0.777,0.804,0.789,0.79,0.779,0.84,1.266,0.834,0.783,0.787,0.831,0.792,0.789,0.805,0.767,0.815,0.777,0.794,0.769,0.818,0.797,0.782,0.797,0.82,0.823,0.806,0.795,0.799,0.803,0.795,0.821,0.816,0.814,0.807,0.801,0.795,0.808,0.814,0.786];   /* largura ÷ altura de cada gravura */
  const LISTA = L.map((x, i) => { const [t, r] = x.split('|'); return { n: i + 1, t, r, prop: DIM[i] }; });
  const packs = new Map(), imgs = new Map();
  /** promessa: a imagem da gravura n (1 a 100) já decodificada */
  function pacote(n) {
    const p = Math.ceil(n / 10);
    if (!packs.has(p)) packs.set(p, new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/artes-biblicas/dore-' + p + '.js'; s.onload = () => ok(); s.onerror = () => { packs.delete(p); no(new Error('gravura não encontrada')); }; document.head.appendChild(s); })); return packs.get(p);
  }
  function imagem(n) {
    if (imgs.has(n)) return imgs.get(n);
    const r = pacote(n).then(() => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + window.ArteBibDados376[n]; return im.decode().then(() => im); }); r.catch(() => imgs.delete(n)); imgs.set(n, r); return r;
  }
  /** gravuras do versículo gi (índice global da Bíblia) */
  let porGi = null;
  function doVersiculo(BT, gi) { if (!porGi) { porGi = new Map(); LISTA.forEach((a) => BT.refs(a.r).forEach((g) => { if (!porGi.has(g)) porGi.set(g, []); porGi.get(g).push(a); })); } return porGi.get(gi) || []; }

  /* ─────────────── quadros ─────────────── */
  const MOLD = { madeira: ['Madeira escura', 0x3b2414], dourada: ['Dourada', 0xb08a3e], preta: ['Preta', 0x17181a], nenhuma: ['Sem moldura (só a folha)', 0] };
  const mats = new Map();
  function matFolha(T, a, passe) {   /* papel com margem e a gravura impressa; a imagem entra quando o arquivo termina de carregar */
    const k = a.n + '|' + passe; if (mats.has(k)) return mats.get(k); const ph = 1000, cv = document.createElement('canvas'), m = passe ? 0.1 : 0.045; const ih = ph * (1 - 2 * m) - 54, iw = ih * a.prop, W = Math.round(iw + 2 * m * ph); cv.width = W; cv.height = ph; const g = cv.getContext('2d');
    const base = () => { g.fillStyle = passe ? '#efe8d8' : '#e9dfc8'; g.fillRect(0, 0, W, ph); if (passe) { g.strokeStyle = '#b9ab8c'; g.lineWidth = 3; g.strokeRect(m * ph - 7, m * ph - 7, iw + 14, ih + 14); } g.fillStyle = '#4a3f30'; g.textAlign = 'center'; g.font = 'italic 25px Georgia, serif'; g.fillText(a.t, W / 2, ph - m * ph - 12, W - 40); g.font = '16px Georgia, serif'; g.fillText('Gustave Doré  ·  ' + a.r, W / 2, ph - m * ph + 14, W - 40); };
    base(); g.fillStyle = '#8b8170'; g.fillRect(m * ph, m * ph, iw, ih); const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const mt = new T.MeshStandardMaterial({ map: tx, roughness: 0.8, metalness: 0 }); mt.userData.odCompartilhado = true; mt.userData.manterTextura = true; mt.name = 'gravura376'; mats.set(k, mt); mt.userData.prop376 = W / ph;
    const TS = window.TexturasSoltas379;   /* [379ª] só para desenhar aqui: aberta fora do depósito do navegador e fechada em seguida */
    mt.userData.pronto376 = (TS && TS.foto && !imgs.has(a.n) ? pacote(a.n).then(() => TS.foto(window.ArteBibDados376[a.n])) : imagem(a.n)).then((im) => { base(); g.drawImage(im, m * ph, m * ph, iw, ih); if (im.close) im.close(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f3e6cb'; g.fillRect(m * ph, m * ph, iw, ih); g.globalCompositeOperation = 'source-over'; tx.needsUpdate = true; const V = window.View3D; try { if (V && V._engine && V._engine.pedirQuadro) V._engine.pedirQuadro(); } catch (e) { /* ignora */ } }).catch(() => {});
    return mt;
  }
  function quadro(P, c, a) {
    const { K, T, W, H, D } = c, o = c.obj || {}, md = MOLD[o.moldura376] ? o.moldura376 : 'madeira', folha = matFolha(T, a, md !== 'nenhuma');
    if (md === 'nenhuma') { P.caixa(W, H, 0.002, 0, H / 2, -D / 2 + 0.001, K.fosco ? K.fosco(0xe9dfc8) : K.plastico(0xe9dfc8, 0.9)); P.plano(W, H, 0, H / 2, -D / 2 + 0.0026, folha); return; }
    const b = 0.034, mat = md === 'dourada' ? K.metal(MOLD.dourada[1], 0.42) : K.madeira ? K.madeira(MOLD[md][1]) : K.plastico(MOLD[md][1], 0.5); if (md === 'dourada') mat.metalness = 0.5;
    P.caixa(W - 0.006, H - 0.006, 0.006, 0, H / 2, -D / 2 + 0.003, K.plastico(0x6d5a42, 0.9)); P.plano(W - 2 * b + 0.008, H - 2 * b + 0.008, 0, H / 2, -D / 2 + 0.0085, folha);
    /* 4 réguas em meia-esquadria: perfil com rebaixo interno */
    const perf = (s, comp, x, y, rz) => { const f = new T.Shape([[-comp / 2, 0], [comp / 2, 0], [comp / 2 - b, b], [-comp / 2 + b, b]].map((p) => new T.Vector2(p[0], p[1]))); P.extrudar(f, D - 0.004, x, y, -D / 2 + 0.004, mat, { rz }); };
    perf(0, W, 0, 0, 0); perf(0, W, 0, H, Math.PI); perf(0, H, W / 2, H / 2, Math.PI / 2); perf(0, H, -W / 2, H / 2, -Math.PI / 2);
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const deObj = (o) => { const k = window.ObjDet ? ObjDet.modeloDe(o) : o.modelo; return LISTA[(parseInt(String(k).slice(1), 10) || 1) - 1] || LISTA[0]; };
  const ler = (a) => { if (window.Biblia320 && Biblia320.narrar) Biblia320.narrar(a.r); };
  (function registrar(n) {
    const CC = window.CatalogoCasa, OC = window.ObjCategorias; if (!CC || !CC.reg || !window.ObjDet || !OC) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG['gravura-biblica376']) return;
    const l = OC.CATEGORIAS; if (l && !l.some((c) => c.id === 'biblicos')) { const i = l.findIndex((c) => c.id === 'cultura'); l.splice(i >= 0 ? i + 1 : l.length, 0, { id: 'biblicos', label: 'Bíblia — apócrifos e gravuras', cor: '#b08a3e', icone: '📜' }); }
    const modelos = {}; LISTA.forEach((a) => { const h = 0.62, m = 0.1, w = +(((1 - 2 * m - 0.054) * a.prop + 2 * m) * (h - 0.068) + 0.068).toFixed(3); modelos['g' + a.n] = { rotulo: a.t + ' (' + a.r + ')', info: 'Gravura de Gustave Doré; domínio público', w, d: 0.025, h, y0: 1.2, semProto353: true, build: (P, c) => quadro(P, c, a) }; });
    CC.reg('gravura-biblica376', { rotulo: 'Gravura bíblica (Gustave Doré, 100 cenas)', icone: '🖼️', cat: 'biblicos', modelos,
      painelExtra: (o) => { const a = deObj(o); return '<div class="map-panel-section"><div class="map-panel-section-title">🖼️ Gravura de Gustave Doré</div><div style="font-size:12px;margin-bottom:6px"><b>' + esc(a.t) + '</b> · ' + esc(a.r) + '</div><label class="map-panel-field"><span>Moldura</span><select data-mold376>' + Object.keys(MOLD).map((k) => '<option value="' + k + '"' + ((o.moldura376 || 'madeira') === k ? ' selected' : '') + '>' + MOLD[k][0] + '</option>').join('') + '</select></label><button type="button" class="btn secondary sm" data-ler376>🎙️ Ler a passagem</button><div style="font-size:11px;opacity:.75;margin-top:5px">Obra em domínio público: The Doré Bible Gallery, Projeto Gutenberg, livro 8710.</div></div>'; },
      wireExtra: (pn, o, ctx, salvar) => { const s = pn.querySelector('[data-mold376]'), b = pn.querySelector('[data-ler376]'); if (s) s.onchange = () => { o.moldura376 = s.value; salvar({ moldura376: s.value }); }; if (b) b.onclick = () => ler(deObj(o)); } });
  })(0);
  (function interacao() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 700); return; } I.registrar({ id: 'gravura376', prioridade: 12, alvo(m) { const o = m && m.obj; if (!o || o.tipo !== 'gravura-biblica376' || m.dist > 4) return null; const a = deObj(o); return { rotulo: 'ler ' + a.r + ' (' + a.t + ')', executar: () => ler(a) }; } }); })();
  /* a Galeria espera a imagem chegar antes de fotografar */
  (window.Preparo376 = window.Preparo376 || {})['gravura-biblica376'] = (modelo) => { const a = LISTA[(parseInt(String(modelo || 'g1').slice(1), 10) || 1) - 1]; return a ? imagem(a.n).catch(() => {}) : null; };
  window.ArtesBiblicas376 = { LISTA, imagem, doVersiculo, MOLD };
})();
