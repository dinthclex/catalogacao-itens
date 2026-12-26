/* =====================================================================================================================
 * js/config3d-relacoes-corte.js — QUAIS OPÇÕES DAS CONFIGURAÇÕES 3D ATUAM JUNTAS (window.Config3DRelacoesCorte)
 *
 * [300ª rodada, 29/10/2026] Pedidos (verbatim): "As opções que atuam em conjunto com o corte da 'Distância de renderização' e do far devem
 * ficar claro que atuam em conjunto. As opções que atuam com base em outras também." e "Sobre as opções de corte, deve ter algum desenho
 * renderizado representativa que deve aparecer em uma janela à parte para poder se ter noção do que acontece quando se ativa/desativa,
 * seleciona/deseleciona cada opção dessas." (o desenho: js/simulador-corte-3d.js).
 *
 * Depois que o modal das Configurações 3D é montado (MapConfig.open › _reorganizar3D), cada opção da lista REL ganha:
 *   • 🔗 selo "distância/Fim" (borda azul à esquerda) — atua JUNTO com a Distância de renderização e o Fim (far) da câmera: o corte final é o
 *     menor dos dois, e estas opções cortam, carregam ou escondem a partir dele (ou dentro dele);
 *   • ↳ selo "depende de …" — só faz efeito com outra opção ligada/escolhida (ex.: o raio dos chunks ativos só vale com "Só os chunks
 *     ativos com tudo" ligado E o corte "Por setor/chunk");
 *   • uma linha de ESTADO ao vivo, com os números atuais: ✂️ corta dentro da distância · ⏸ sem efeito dentro dela porque "A distância de
 *     renderização manda" está ligada (padrão) · ⛔ inativa porque a opção da qual depende está desligada · ✅ não corta nada;
 *   • o title da opção ganha as mesmas explicações (com quem atua junto e de quem depende).
 * Junto da Distância de renderização fica o quadro-resumo "🔗 Atuam junto com a distância e o Fim" (cada item leva até a opção) e o botão
 * "🖼️ Simulador do corte". Passar o mouse numa opção destaca no simulador (se aberto) o que ela corta.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
  /* ─────────── leitura do formulário (o valor na tela vale na hora, antes de gravar) ─────────── */
  function leitor(sheet) {
    const el = (id) => sheet.querySelector('#' + id), C = (window.MapConfig && MapConfig._cache) || {};
    const on = (id, def) => { const e = el(id); return e ? !!e.checked : def; };
    const sv = (id, def) => { const e = el(id); return e ? e.value : def; };
    const nv = (id, def) => { const e = el(id); const v = e ? parseFloat(String(e.value).replace(',', '.')) : NaN; return Number.isFinite(v) ? v : def; };
    const rdSel = sv('mc-render-distance', String(C.renderDistance || 42)), rd = Math.max(3, rdSel === 'custom' ? nv('mc-render-distance-custom', C.renderDistance || 42) : (+rdSel || 42));
    const farU = Number.isFinite(+C.cameraZFar) && +C.cameraZFar > 0 ? +C.cameraZFar : null, far = farU != null ? farU : Math.max(rd * 2.4, 60);
    const v = {
      rd, far, farU, corte: Math.min(rd, far), manda: on('mc-distancia-manda299', C.distanciaManda299 !== false),
      neb: on('mc-neblina-3d', C.neblina3DAtiva !== false), nebLim: on('mc-neblina-limite292', C.neblinaNoLimite292 === true),
      modo: sv('mc-objeto-render-modo', C.objetoRenderModo || 'chunk'), tam: nv('mc-objeto-chunk-tam', +C.objetoChunkTamanho || 16),
      ativos: on('mc-chunks-ativos', C.chunksAtivos !== false), raio: nv('mc-raio-chunks', +C.raioChunksAtivos || 32), grande: nv('mc-raio-grande', +C.raioObjetoGrande || 2),
      cabos: nv('mc-raio-cabos', +C.raioCabos || 10), cabDet: sv('mc-cabos378-aspecto', (C.cabos378 || {}).aspecto || 'fita') === 'tubo', hlod: on('mc-hlodRaiz', C.hlodPortasJanelas !== false), hcel: nv('mc-hlod-cel', +C.hlodCelula || 48),
      logica: on('mc-logica-chunks', C.logicaChunksAtivos !== false), raioLog: nv('mc-raio-logica', +C.raioLogica || 40),
      c3d: on('mc-chunk3d', C.chunk3D !== false), alt: nv('mc-chunk-alt', +C.chunkAltura || 12),
      carga: on('mc-carga', C.cargaPorDistancia !== false), descarga: on('mc-descarga', C.descarregarLonge !== false),
      pre: on('mc-precarga290-on', C.precargaSetores290 !== false), preRaio: nv('mc-precarga290-raio', Number.isFinite(+C.precargaRaio290) ? +C.precargaRaio290 : 24),
      ocl: on('mc-oclusao-paredes', C.oclusaoParedes !== false), oclGpu: on('mc-oclusao-gpu', C.oclusaoGPU === true),
      lim: on('mc-limite-frame-ativo', C.objetoLimitePorFrameAtivo !== false), limN: nv('mc-limite-frame-valor', +C.objetoLimitePorFrame || 1200),
      dc: on('mc-limite-dc-ativo', C.limiteChamadasAtivo === true), dcN: nv('mc-limite-dc', +C.limiteChamadas || 600),
      lod: nv('mc-lod-pequenos', +C.lodObjetosPequenos3D || 0), aDist: on('mc-adapt-dist', !!C.adaptDistancia3D), aLod: on('mc-adapt-lod', !!C.adaptLodPequenos3D),
      aNeb: on('mc-adapt-neblina', C.adaptNeblina3D !== false), raioDet: nv('mc-montagem-raio-det', +C.montagemRaioDetalhes3D || 0),
      periodica: on('mc-montagem-periodica', C.montagemPeriodica3D !== false), mover: on('mc-montagem-mover', C.montagemAoMover3D !== false),
      esp: sv('mc-espelho3d', C.espelho3D || 'reflexo'), trena: nv('mc-trena-dist292', Number.isFinite(+C.trena3DDistMax292) ? +C.trena3DDistMax292 : 30),
      adapt: ['mc-res-adaptativa', 'mc-adapt-lod', 'mc-adapt-sombras', 'mc-adapt-luzes', 'mc-adapt-dist'].some((id) => on(id, false)),
    };
    return v;
  }
  /* ─────────── as relações ───────────
     conj: atua junto com a distância/Fim · dep: [ [id, nome legível, (v) → satisfeita?] ] · estado(v) → [ícone, texto] · sim: chave do simulador */
  const CHUNK = ['mc-objeto-render-modo', 'Corte "Por setor/chunk"', (v) => v.modo === 'chunk'];
  const OBJETO = ['mc-objeto-render-modo', 'Corte "Por objeto"', (v) => v.modo === 'objeto'];
  const ATIVOS = ['mc-chunks-ativos', '"Só os chunks ativos com tudo"', (v) => v.ativos];
  const MANDA_TXT = (v) => ['⏸', 'Sem efeito dentro de ' + n1(v.corte) + ' m: "A distância de renderização manda" está ligada (tudo dentro dela é desenhado). Volta a valer se ela for desligada.'];
  const REL = [
    { id: 'mc-distancia-manda299', nome: 'A distância de renderização manda', conj: true, sim: 'manda',
      estado: (v) => v.manda ? ['✅', 'Tudo a até ' + n1(v.corte) + ' m é desenhado. As opções marcadas com ⏸ não tiram nada de dentro dessa distância. Os limites por quadro, quando habilitados, continuam valendo.'] : ['✂️', 'Desligada: chunks ativos, raio dos cabos, objetos pequenos só de perto e a distância adaptativa podem tirar objetos de dentro de ' + n1(v.corte) + ' m.'] },
    { id: 'mc-neblina-3d', nome: 'Neblina', conj: true, sim: 'neblina',
      estado: (v) => v.neb ? ['🌫️', 'A neblina engrossa até ' + n1(v.corte) + ' m (o corte fica escondido nela).'] : ['👁️', 'Sem neblina: o corte em ' + n1(v.corte) + ' m aparece como uma borda.'] },
    { id: 'mc-neblina-limite292', nome: 'Neblina marca o limite da cena', conj: true, sim: 'nebLim', dep: [['mc-neblina-3d', '"Neblina no Ver em 3D"', (v) => v.neb]],
      estado: (v) => v.nebLim ? ['🌫️', 'Limpa até ' + n1(v.corte * 0.4) + ' m (40 %) e cobrindo tudo em ' + n1(v.corte) + ' m; o Fim fica logo depois.'] : ['—', 'Neblina no padrão.'] },
    { id: 'mc-neblina-horizonte', nome: 'Neblina no horizonte', dep: [['mc-neblina-3d', '"Neblina no Ver em 3D"', (v) => v.neb]], sim: 'neblina' },
    { id: 'mc-objeto-render-modo', nome: 'Corte por objeto ou por setor/chunk', conj: true, sim: 'modo',
      estado: (v) => v.modo === 'chunk' ? ['🧱', 'Blocos de ' + n1(v.tam) + ' m testados contra ' + n1(v.corte) + ' m e o frustum: o bloco que encosta na distância entra inteiro.'] : ['🔍', 'Cada objeto é testado: some quando a borda dele passa de ' + n1(v.corte) + ' m.'] },
    { id: 'mc-objeto-chunk-tam', nome: 'Tamanho do bloco', conj: true, dep: [CHUNK], sim: 'tam' },
    { id: 'mc-modo-vis', nome: 'Modo de visibilidade', dep: [CHUNK], sim: 'modo',
      estado: () => ['—', 'Não muda o que aparece; só como o three.js percorre a cena.'] },
    { id: 'mc-chunks-ativos', nome: 'Só os chunks ativos com tudo', conj: true, dep: [CHUNK], sim: 'raio', anula: true,
      estado: (v) => !v.ativos ? ['✅', 'Desligado: todo bloco a até ' + n1(v.corte) + ' m com tudo.'] : v.raio >= v.corte ? ['✅', 'O raio (' + n1(v.raio) + ' m) já cobre a distância (' + n1(v.corte) + ' m): nada é cortado.'] : ['✂️', 'De ' + n1(v.raio) + ' a ' + n1(v.corte) + ' m só objetos com raio ≥ ' + n1(v.grande) + ' m, paredes e estrutura; o resto não é desenhado.'] },
    { id: 'mc-raio-chunks', nome: 'Raio dos chunks ativos', conj: true, dep: [CHUNK, ATIVOS], sim: 'raio', anula: true },
    { id: 'mc-raio-grande', nome: 'Além do raio, só objetos com raio ≥', conj: true, dep: [CHUNK, ATIVOS], sim: 'grande', anula: true },
    { id: 'mc-raio-cabos', nome: 'Raio dos cabos', conj: true, dep: [CHUNK, ATIVOS, ['mc-cabos378-aspecto', 'Desenho dos cabos "Detalhado"', (v) => v.cabDet]], sim: 'cabos', anula: true,
      estado: (v) => v.cabos >= v.corte ? ['✅', 'Cobre a distância inteira.'] : ['✂️', 'Cabos e patch cords só a até ' + n1(v.cabos) + ' m (fios finos a até ' + n1(Math.min(3, v.cabos)) + ' m).'] },
    { id: 'mc-hlodRaiz', nome: 'HLOD (fundidos ao longe)', conj: true, dep: [CHUNK, ATIVOS], sim: 'hlod', anula: true,
      estado: (v) => !v.hlod ? ['—', 'Desligado.'] : v.raio >= v.corte ? ['—', 'Sem células distantes dentro da distância (o raio cobre tudo).'] : ['▦', 'De ' + n1(v.raio) + ' a ' + n1(v.corte) + ' m, paredes, portas, janelas e objetos grandes de cada célula de ' + n1(v.hcel) + ' m viram uma malha só (são os mesmos objetos, desenhados juntos).'] },
    { id: 'mc-hlod-cel', nome: 'Célula do HLOD', dep: [['mc-hlodRaiz', '"HLOD"', (v) => v.hlod]], sim: 'hlod' },
    { id: 'mc-logica-chunks', nome: 'Lógica só nos chunks ativos', sim: 'logica',
      estado: (v) => v.logica ? ['⚙️', 'Scripts, PCs e física só a até ' + n1(v.raioLog) + ' m (não muda o que é desenhado).'] : ['—', 'Lógica em todo o mapa.'] },
    { id: 'mc-raio-logica', nome: 'Raio da lógica', dep: [['mc-logica-chunks', '"Lógica só nos chunks ativos"', (v) => v.logica]], sim: 'logica' },
    { id: 'mc-orc-logica', nome: 'Orçamento de lógica', dep: [['mc-logica-chunks', '"Lógica só nos chunks ativos"', (v) => v.logica]] },
    { id: 'mc-chunk3d', nome: 'Blocos em 3D', conj: true, dep: [CHUNK], sim: 'chunk3d',
      estado: (v) => v.c3d ? ['🧱', 'Blocos com ' + n1(v.alt) + ' m de altura: o raio dos chunks ativos conta também a altura da câmera.'] : ['—', 'Blocos só no chão (sem altura).'] },
    { id: 'mc-chunk-alt', nome: 'Altura do bloco', dep: [CHUNK, ['mc-chunk3d', '"Blocos em 3D"', (v) => v.c3d]], sim: 'chunk3d' },
    { id: 'mc-carga', nome: 'Carregar só até a distância de corte', conj: true, sim: 'carga',
      estado: (v) => v.carga ? ['📦', 'Monta objetos só até ' + n1(Math.max(8, v.corte) + 6) + ' m (distância/Fim + 6 m); pisos, vias e objetos grandes sempre.'] : ['📦', 'Monta o mapa inteiro (mais memória).'] },
    { id: 'mc-descarga', nome: 'Descarregar o que fica longe', conj: true, dep: [['mc-carga', '"Carregar só até a distância de corte"', (v) => v.carga]], sim: 'carga' },
    { id: 'mc-precarga290-on', nome: 'Pré-carga dos setores', conj: true, dep: [CHUNK], sim: 'precarga',
      estado: (v) => v.pre ? ['🔄', 'Blocos a até ' + n1(Math.min(v.preRaio, v.corte)) + ' m sempre prontos e frustum de carga mais largo — só dentro de ' + n1(v.corte) + ' m (não desenha nada a mais).'] : ['—', 'Desligada.'] },
    ...['mc-precarga290-raio', 'mc-precarga290-margem', 'mc-precarga290-atraso', 'mc-precarga290-trocas', 'mc-precarga290-gpu'].map((id) => ({ id, dep: [CHUNK, ['mc-precarga290-on', '"Pré-carregar setores"', (v) => v.pre]], sim: 'precarga', conj: id === 'mc-precarga290-raio' })),
    { id: 'mc-oclusao-paredes', nome: 'Oclusão pelas paredes', conj: true, sim: 'ocl',
      estado: (v) => v.ocl ? ['🧱', 'Dentro de ' + n1(v.corte) + ' m, o que está escondido atrás das paredes não é desenhado (não apareceria na tela). Vale mesmo com "A distância manda".'] : ['—', 'Desligada.'] },
    { id: 'mc-oclusao-gpu', nome: 'Oclusão na GPU', conj: true, sim: 'oclGpu',
      estado: (v) => v.oclGpu ? ['🧱', 'Blocos tapados por qualquer coisa saem do desenho (1 a 3 quadros de atraso ao girar). Vale mesmo com "A distância manda".'] : ['—', 'Desligada.'] },
    { id: 'mc-limite-frame-ativo', nome: 'Limite de objetos por quadro', conj: true, sim: 'limite', anulaLim: true,
      estado: (v) => v.lim ? ['✂️', 'Mais de ' + v.limN + ' objetos na vista: o resto (do mais longe) não é desenhado naquele quadro.'] : ['✅', 'Sem limite.'] },
    { id: 'mc-limite-frame-valor', nome: 'Limite de objetos', conj: true, dep: [['mc-limite-frame-ativo', '"Limitar objetos renderizados por quadro"', (v) => v.lim]], sim: 'limite', anulaLim: true },
    { id: 'mc-limite-dc-ativo', nome: 'Limite de chamadas de desenho', conj: true, sim: 'limDc', anulaLim: true,
      estado: (v) => v.dc ? ['✂️', 'Mais de ' + v.dcN + ' chamadas de desenho: o resto não é desenhado naquele quadro.'] : ['✅', 'Sem limite.'] },
    { id: 'mc-limite-dc', nome: 'Limite de chamadas', conj: true, dep: [['mc-limite-dc-ativo', '"Limitar chamadas de desenho por quadro"', (v) => v.dc]], sim: 'limDc', anulaLim: true },
    { id: 'mc-lod-pequenos', nome: 'Objetos pequenos só de perto', conj: true, dep: [OBJETO], sim: 'lod', anula: true,
      estado: (v) => !v.lod ? ['✅', 'Desligado.'] : ['✂️', 'Objetos com raio < 25 cm só a até ' + v.lod + ' m.'] },
    { id: 'mc-adapt-dist', nome: 'Distância adaptativa', conj: true, sim: 'adaptDist', anula: true,
      estado: (v) => v.aDist ? ['✂️', 'Com FPS abaixo do alvo, a distância encolhe até ' + n1(v.corte * 0.35) + ' m (35 %).'] : ['✅', 'A distância não encolhe sozinha.'] },
    { id: 'mc-adapt-neblina', nome: 'Neblina acompanha a distância', conj: true, dep: [['mc-adapt-dist', '"5. Distância de renderização" (campo adaptativo)', (v) => v.aDist]], sim: 'adaptDist', anula: true },
    { id: 'mc-adapt-lod', nome: 'Objetos pequenos só de perto (adaptativo)', conj: true, dep: [OBJETO], sim: 'lod', anula: true,
      estado: (v) => v.aLod ? ['✂️', 'Com FPS abaixo do alvo, objetos pequenos só a até 25 → 15 → 8 m.'] : ['✅', 'Desligado.'] },
    { id: 'mc-res-adaptativa-fps', nome: 'FPS alvo', dep: [['mc-res-adaptativa', 'algum campo adaptativo ligado', (v) => v.adapt]] },
    { id: 'mc-montagem-raio-det', nome: 'Detalhes pequenos só a até', conj: true, sim: 'raioDet', anula: true,
      estado: (v) => !v.raioDet ? ['✅', '0 = os detalhes seguem o raio de carga.'] : v.raioDet >= v.corte ? ['✅', 'Cobre a distância inteira.'] : ['✂️', 'Detalhes pequenos (pegada < 60 cm) só são montados a até ' + n1(v.raioDet) + ' m.'] },
    { id: 'mc-montagem-intervalo', nome: 'Intervalo', dep: [['mc-montagem-periodica', '"Periodicamente"', (v) => v.periodica]] },
    { id: 'mc-montagem-passo', nome: 'Passo ao mover-se', dep: [['mc-montagem-mover', '"Ao mover-se"', (v) => v.mover]] },
    { id: 'mc-dist-espelho3d', nome: 'Reflexo até', dep: [['mc-espelho3d', 'Espelhos "Reflexo em tempo real"', (v) => v.esp === 'reflexo']] },
    { id: 'mc-trena-dist292', nome: 'Medidas da Trena: mostrar até', conj: true,
      estado: (v) => !v.trena ? ['📏', '0 = as medidas aparecem até a distância de renderização (' + n1(v.rd) + ' m).'] : ['📏', 'Medidas só a até ' + n1(Math.min(v.trena, v.corte)) + ' m (nunca além da distância/Fim).'] },
  ];
  const ICONE_DEP = '↳';
  function linhaDe(el) {
    if (!el) return null;
    if (el.id === 'mc-res-adaptativa-fps') return el.closest('label') || el.parentElement;
    return el.closest('label.radio-opt, label.field, label, .field') || el.parentElement;
  }
  function textoDe(linha) { return linha && (linha.querySelector('.t') || linha.querySelector('.lbl') || linha.querySelector(':scope > span')); }
  function estilo() {
    if (document.getElementById('mc-rel-css')) return; const st = document.createElement('style'); st.id = 'mc-rel-css';
    st.textContent = '.mc-rel-conj{box-shadow:inset 3px 0 0 #38bdf8;padding-left:8px!important;border-radius:4px}'
      + '.mc-rel-dep:not(.mc-rel-conj){box-shadow:inset 3px 0 0 rgba(167,139,250,.75);padding-left:8px!important;border-radius:4px}'
      + '.mc-rel-chip{display:inline-block;max-width:100%;font-size:10.5px;line-height:1.35;padding:0 6px;margin:2px 0 0 6px;border-radius:9px;vertical-align:1px;white-space:normal;font-weight:600;cursor:help}'
      + 'label.mc-rel-conj,label.mc-rel-dep,.field.mc-rel-conj,.field.mc-rel-dep{flex-wrap:wrap}'
      + '.mc-rel-chip.c{background:rgba(56,189,248,.16);color:#0ea5e9;border:1px solid rgba(56,189,248,.45)}'
      + '.mc-rel-chip.d{background:rgba(167,139,250,.14);color:#8b5cf6;border:1px solid rgba(167,139,250,.45)}'
      + '.mc-rel-estado{display:block;flex-basis:100%;font-size:11.5px;line-height:1.35;margin:3px 0 0;opacity:.85;font-weight:400}'
      + '.mc-rel-estado.x{color:#f59e0b}.mc-rel-estado.p{color:#94a3b8}.mc-rel-estado.i{color:#a1a1aa}'
      + '.mc-rel-inativa{opacity:.55}'
      + '.mc-rel-legenda{margin:8px 0 4px;padding:8px 10px;border:1px solid rgba(56,189,248,.45);border-radius:8px;background:rgba(56,189,248,.06);font-size:12px;line-height:1.45}'
      + '.mc-rel-legenda b{color:#0ea5e9}.mc-rel-legenda .lst{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}'
      + '.mc-rel-legenda .lst button{font-size:11px;padding:1px 7px;border-radius:9px;border:1px solid rgba(56,189,248,.45);background:transparent;color:inherit;cursor:pointer}'
      + '.mc-rel-legenda .lst button:hover{background:rgba(56,189,248,.18)}'
      + '.mapconfig-sheet.mc-rel-oculto .mc-rel-chip,.mapconfig-sheet.mc-rel-oculto .mc-rel-estado,.mapconfig-sheet.mc-rel-oculto .mc-rel-legenda{display:none!important}'
      + '.mc-rel-toggle{display:flex;align-items:center;gap:6px;margin:4px 0 6px;font-size:12px}'
      + '.mc-rel-pisca{animation:mcRelPisca 1.4s ease-out 1}@keyframes mcRelPisca{0%{background:rgba(250,204,21,.45)}100%{background:transparent}}';
    document.head.appendChild(st);
  }
  /** monta selos, linhas de estado, quadro-resumo e ouvintes */
  function aplicar(modal) {
    const sheet = modal && (modal.querySelector('.mapconfig-sheet') || modal); if (!sheet || !sheet.querySelector('#mc-render-distance')) return false;
    estilo();
    const itens = [];
    REL.forEach((r) => {
      const el = sheet.querySelector('#' + r.id), linha = linhaDe(el); if (!el || !linha || linha._rel300) return; linha._rel300 = r;
      const tx = textoDe(linha) || linha, chips = [];
      if (r.conj) { const c = document.createElement('span'); c.className = 'mc-rel-chip c'; c.textContent = '🔗 distância/Fim'; c.title = 'Atua junto com a "Distância de renderização" e o "Fim (far)" da câmera: o corte final da cena é o MENOR dos dois, e esta opção corta, carrega ou esconde a partir dele (ou dentro dele). Veja o efeito no 🖼️ Simulador do corte.'; chips.push(c); linha.classList.add('mc-rel-conj'); }
      if (r.dep && r.dep.length) { const c = document.createElement('span'); c.className = 'mc-rel-chip d'; c.textContent = ICONE_DEP + ' depende de ' + r.dep.map((d) => d[1]).join(' + '); c.title = 'Só faz efeito com ' + r.dep.map((d) => d[1]).join(' e ') + '. Clique para ir até lá.'; c.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); irPara(sheet, r.dep[0][0]); }); chips.push(c); linha.classList.add('mc-rel-dep'); }
      if (tx.tagName === 'SPAN' && tx.parentElement === linha && linha.classList.contains('field')) chips.forEach((c) => tx.appendChild(c)); else chips.forEach((c) => tx.appendChild(c));
      const est = document.createElement('span'); est.className = 'mc-rel-estado'; est.addEventListener('click', (e) => e.preventDefault()); linha.appendChild(est);
      if (!linha._tituloBase300) linha._tituloBase300 = linha.getAttribute('title') || '';
      linha.addEventListener('mouseenter', () => { if (window.SimuladorCorte3D && r.sim) SimuladorCorte3D.destacar(r.sim); });
      linha.addEventListener('mouseleave', () => { if (window.SimuladorCorte3D && r.sim) SimuladorCorte3D.destacar(null); });
      itens.push({ r, el, linha, est });
    });
    /* [304ª] pedido verbatim: "Aquelas explicações e rótulos que aparecem, na seção 'Desempenho 3D', a respeito do que cada opção atua junto com
       outras deve ser possível desativar/ativar, por meio de um botão, por padrão desativado." — botão logo abaixo de "A distância de
       renderização manda"; desligado esconde os selos (🔗/↳), as linhas de estado e o quadro-resumo (as dicas ao passar o mouse continuam). */
    const C304 = (window.MapConfig && MapConfig._cache) || {};
    const aplicarVis304 = (lig) => { sheet.classList.toggle('mc-rel-oculto', !lig); const b = sheet.querySelector('#mc-rel-toggle304'); if (b) { b.textContent = lig ? '🔗 Esconder o que atua junto (selos e explicações)' : '🔗 Mostrar o que atua junto (selos e explicações)'; b.classList.toggle('active', lig); b.setAttribute('aria-pressed', lig ? 'true' : 'false'); } };
    if (!sheet.querySelector('#mc-rel-toggle304')) {
      const ancora = linhaDe(sheet.querySelector('#mc-distancia-manda299')) || sheet.querySelector('#mc-render-distance').closest('label');
      const box = document.createElement('div'); box.className = 'mc-rel-toggle';
      box.innerHTML = '<button type="button" class="btn secondary sm" id="mc-rel-toggle304" title="Mostra/esconde, em cada opção da seção, os selos (🔗 atua junto com a distância/Fim, ↳ depende de) e a linha com o que ela faz agora, além do quadro-resumo. Padrão: escondido."></button>';
      if (ancora) ancora.after(box);
      box.querySelector('button').addEventListener('click', () => { const lig = sheet.classList.contains('mc-rel-oculto'); aplicarVis304(lig); try { if (window.MapConfig && MapConfig.set) MapConfig.set({ relacoesCorteVisiveis304: lig }); } catch (e) { /* segue */ } });
    }
    aplicarVis304(C304.relacoesCorteVisiveis304 === true);
    /* quadro-resumo junto da Distância de renderização */
    const distLab = sheet.querySelector('#mc-render-distance').closest('label');
    let leg = sheet.querySelector('#mc-rel-legenda');
    if (!leg && distLab) {
      leg = document.createElement('div'); leg.id = 'mc-rel-legenda'; leg.className = 'mc-rel-legenda';
      const mandaLab = linhaDe(sheet.querySelector('#mc-distancia-manda299')); (sheet.querySelector('.mc-rel-toggle') || mandaLab || distLab).after(leg);   /* [304ª] logo abaixo do botão de mostrar/esconder */
    }
    const atualizar = () => {
      const v = leitor(sheet);
      itens.forEach(({ r, linha, est }) => {
        const faltando = (r.dep || []).filter((d) => !d[2](v));
        let ic, txt, cls = '';
        if (faltando.length) { ic = '⛔'; txt = 'Inativa: ' + faltando.map((d) => d[1]).join(' e ') + (faltando.length > 1 ? ' não estão' : ' não está') + ' ligado/escolhido.'; cls = 'i'; }
        else if ((r.anula || (r.anulaLim && v.limSusp)) && v.manda && !(r.id === 'mc-raio-cabos' && v.cabos >= v.corte)) { [ic, txt] = MANDA_TXT(v); cls = 'p'; }
        else if (r.estado) { [ic, txt] = r.estado(v); cls = ic === '✂️' ? 'x' : ''; }
        else { ic = ''; txt = ''; }
        est.textContent = txt ? ic + ' ' + txt : ''; est.className = 'mc-rel-estado ' + cls; est.style.display = txt ? '' : 'none';
        linha.classList.toggle('mc-rel-inativa', !!faltando.length);
        /* [324ª] "As opções dependentes devem ficar esmaecidas e desabilitadas." — além de esmaecer, desabilita os campos da opção inativa */
        linha.querySelectorAll('input,select,textarea').forEach((i) => { i.disabled = !!faltando.length; });
        const extra = [];
        if (r.conj) extra.push('🔗 Atua junto com a Distância de renderização (' + n1(v.rd) + ' m) e o Fim/far (' + n1(v.far) + ' m' + (v.farU == null ? ', automático' : '') + '): vale o menor, ' + n1(v.corte) + ' m.');
        if (r.anulaLim) extra.push('Limite habilitado vale sempre; só fica suspenso com "A distância manda também suspende os limites" marcada em Orçamento do quadro.');   /* [375ª C] */
        if (r.anula) extra.push('⏸ Com "A distância de renderização manda" ligada (padrão), não tira nada de dentro dessa distância.');
        if (r.dep && r.dep.length) extra.push(ICONE_DEP + ' Depende de: ' + r.dep.map((d) => d[1]).join(' e ') + '.');
        if (txt) extra.push('Agora: ' + txt);
        linha.title = (linha._tituloBase300 ? linha._tituloBase300 + '\n\n' : '') + extra.join('\n');
      });
      if (leg) {
        const conj = itens.filter((x) => x.r.conj && x.r.nome);
        leg.innerHTML = '<div>🔗 <b>Atuam junto com a Distância de renderização (' + n1(v.rd) + ' m) e o Fim/far (' + n1(v.far) + ' m' + (v.farU == null ? ', automático' : '') + ')</b> — o corte da cena é o menor dos dois: <b>' + n1(v.corte) + ' m</b>. '
          + (v.manda ? 'Com "A distância de renderização manda" ligada, tudo dentro dele é desenhado; as opções com ⏸ só valeriam além dele.' : '<span style="color:#f59e0b">"A distância de renderização manda" está desligada: as opções com ✂️ podem tirar objetos de dentro dele.</span>') + '</div>'
          + '<div class="lst">' + conj.map((x) => { const t = x.est.textContent || ''; return '<button type="button" data-ir="' + x.r.id + '" title="' + (t || x.r.nome).replace(/"/g, '&quot;') + ' — clique para ir até a opção">' + (t ? t.split(' ')[0] + ' ' : '') + x.r.nome + '</button>'; }).join('') + '</div>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button type="button" class="btn secondary sm" data-sim300 title="Abre, numa janela à parte, um desenho da cena vista de cima/em 3D com a câmera, o frustum, a distância, o Fim e os raios de cada opção: o que é desenhado, o que é cortado e por quê — muda na hora a cada opção ligada, desligada ou escolhida.">🖼️ Simulador do corte</button><span style="opacity:.75">' + ICONE_DEP + ' = depende de outra opção · borda azul = atua junto com a distância/Fim</span></div>';
        leg.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => irPara(sheet, b.getAttribute('data-ir'))));
        const bs = leg.querySelector('[data-sim300]'); if (bs) bs.addEventListener('click', () => { if (window.SimuladorCorte3D) SimuladorCorte3D.abrir(); });
      }
    };
    let pend = 0; const agendar = () => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; try { atualizar(); } catch (e) { console.warn('[300ª] relações', e); } }); };
    sheet.addEventListener('change', agendar); sheet.addEventListener('input', agendar);
    if (window.MapConfig && MapConfig.onChange) { const fn = () => { if (!sheet.isConnected) { MapConfig.offChange && MapConfig.offChange(fn); return; } agendar(); }; MapConfig.onChange(fn); }
    atualizar();
    /* botão do simulador também junto do "📘 Como a otimização funciona" e no topo do bloco dos chunks */
    const doc = sheet.querySelector('#mc-doc-otim');
    if (doc && !sheet.querySelector('#mc-sim300-btn')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.id = 'mc-sim300-btn'; b.textContent = '🖼️ Simulador do corte'; b.title = 'Janela à parte com o desenho da cena: o que cada opção de corte faz (distância, Fim/far, chunks ativos, cabos, HLOD, limites, oclusão…), ao vivo.'; b.style.cssText = 'display:block; margin:0 0 10px'; b.addEventListener('click', () => { if (window.SimuladorCorte3D) SimuladorCorte3D.abrir(); }); doc.after(b); }
    const wrap = sheet.querySelector('#mc-chunks-wrap');
    if (wrap && !wrap.querySelector('[data-sim300w]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm'; b.setAttribute('data-sim300w', '1'); b.textContent = '🖼️ Ver no simulador o que estas opções cortam'; b.style.cssText = 'margin:0 0 8px'; b.addEventListener('click', () => { if (window.SimuladorCorte3D) SimuladorCorte3D.abrir(); }); wrap.prepend(b); }
    return true;
  }
  function irPara(sheet, id) {
    const el = sheet.querySelector('#' + id); if (!el) return; const det = el.closest('details'); if (det && !det.open) det.open = true;
    const l = linhaDe(el) || el; try { if (window.Blindagem378) Blindagem378.rolarAte(l); else l.scrollIntoView({ block: 'center' }); } catch (e) { l.scrollIntoView(); }
    l.classList.remove('mc-rel-pisca'); void l.offsetWidth; l.classList.add('mc-rel-pisca');
  }
  window.Config3DRelacoesCorte = { aplicar, leitor, REL };
})();
