/* js/fluidez-369.js — [369ª lote 1] travamentos nas Configurações do app, na Apresentação e no Interagir.
 *
 * Pedido: "Tanto na tela de 'configurações do app' quanto na 'Apresentação' e no 'Interagir' [...] fica muito lento. No 'Interagir' é apenas
 * um objeto e na tela de 'configurações do app' é só essa tela, não deveria ficar travando tanto. Faça uma depuração do que está acontecendo,
 * otimize e aplique as correções."
 *
 * O QUE O ARQUIVO DE PASSOS (travamentos múltiplos, 18/12) E A MEDIÇÃO AQUI MOSTRARAM
 *  1. Configurações abertas: atrás delas continuavam rodando (a) as renderizações em lote da Galeria de modelos (~1,3 s de trabalho a cada
 *     ~2 s, cada lote uma tarefa longa), (b) o desenho do mapa 2D a cada quadro e (c) os vigias de janelas medindo a página — que tinha
 *     ~52 mil elementos por causa dos 2.600 cartões da galeria. A pausa da 367ª só valia para a Apresentação e o Interagir.
 *  2. Apresentação e Interagir: o desenho em si é pequeno (5 chamadas, 5 mil triângulos), mas cada quadro era desenhado no canvas
 *     compartilhado do WebGL e COPIADO para o canvas visível (drawImage). Essa cópia obriga a página a esperar a placa de vídeo terminar o
 *     quadro inteiro — no arquivo de passos, "apresentação na tela (_presentFrame)" ocupava 1,4 s de cada 2 s no Interagir.
 *
 * O QUE ESTE ARQUIVO FAZ
 *  A. Cobertura369.coberto(el): diz se um elemento está escondido atrás de uma tela cheia (Configurações, Apresentação, Interagir, Ver em 3D,
 *     modais grandes). Usado pela galeria (pausa as renderizações), pelo mapa 2D (não desenha) e pelo 3D (não desenha o que está coberto).
 *  B. Desenho direto (Engine3D): a vista 3D maior e visível (Apresentação, Interagir, Ver em 3D) passa a ser desenhada DIRETO no canvas do
 *     WebGL, posto na página por cima do canvas dela — sem a cópia e sem a espera. As outras vistas 3D continuam como antes (caminho com
 *     cópia/leitura). Quem precisar da imagem do canvas (foto, toDataURL, drawImage dele) recebe uma cópia feita na hora.
 *     Desligar: Configurações 3D › ⚡ Desempenho › "Desenho direto na tela" (ou localStorage direto369 = '0').
 *  C. Cartões da galeria com content-visibility:auto — o navegador não mede nem pinta os que estão fora da tela.
 */
(function () {
  'use strict';
  if (window.Cobertura369) return;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };

  /* ───────────── A. coberto por tela cheia ───────────── */
  const cache = new WeakMap();
  const TTL = 350;
  function cobrePorCima(hit, el, r) {
    /* sobe a partir do elemento achado no centro: se algum ancestral (que não contém el) for fixo/absoluto e cobrir ≥ 80 % de el, el está coberto */
    let n = hit, passos = 0;
    while (n && n !== document.body && n !== document.documentElement && passos++ < 40) {
      if (n.contains(el)) return false;
      const cs = getComputedStyle(n);
      if (cs.position === 'fixed' || cs.position === 'absolute') {
        const q = n.getBoundingClientRect();
        const ix = Math.max(0, Math.min(q.right, r.right) - Math.max(q.left, r.left)), iy = Math.max(0, Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top));
        if (ix * iy >= 0.8 * r.width * r.height && parseFloat(cs.opacity || '1') > 0.5 && cs.visibility !== 'hidden') return true;
      }
      n = n.parentElement;
    }
    return false;
  }
  function calcular(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const vw = innerWidth, vh = innerHeight;
    const x0 = Math.max(0, r.left), x1 = Math.min(vw, r.right), y0 = Math.max(0, r.top), y1 = Math.min(vh, r.bottom);
    if (x1 - x0 < 2 || y1 - y0 < 2) return false;   /* fora da tela: quem decide é o próprio dono */
    /* 3 pontos (centro e dois cantos internos): coberto só se os três estão debaixo de uma tela por cima */
    const pts = [[(x0 + x1) / 2, (y0 + y1) / 2], [x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2], [x0 + (x1 - x0) * 0.8, y0 + (y1 - y0) * 0.8]];
    for (const [x, y] of pts) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === el || el.contains(hit) || hit.contains(el)) return false;
      if (el.parentElement && el.parentElement.contains(hit)) return false;   /* sobreposições da própria vista (HUD, contorno, botões) */
      if (!cobrePorCima(hit, el, { left: x0, right: x1, top: y0, bottom: y1, width: x1 - x0, height: y1 - y0 })) return false;
    }
    return true;
  }
  function coberto(el) {
    if (!el) return false;
    const t = performance.now(), c = cache.get(el);
    if (c && t - c.t < TTL) return c.v;
    let v = false; try { v = calcular(el); } catch (e) { v = false; }
    cache.set(el, { t, v });
    return v;
  }
  window.Cobertura369 = { coberto, calcular, ligado: () => ls('cobertura369', '1') !== '0' };

  /* ───────────── C. cartões da galeria ───────────── */
  try {
    const st = document.createElement('style'); st.id = 'fluidez369-css';
    st.textContent = '.gm-card{content-visibility:auto;contain-intrinsic-size:auto 220px}.modelos3d-row{content-visibility:auto;contain-intrinsic-size:auto 44px}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { /* ignora */ }

  /* ───────────── C2. listas enormes guardadas fora da página enquanto estão cobertas ─────────────
     Dezenas de vigias do app fazem document.querySelectorAll(...) a cada 0,5–2 s; com a galeria de 2.600 cartões (~45 mil elementos) atrás
     das Configurações, só essas buscas somavam ~1,4 s a cada 8 s. Enquanto a grade da galeria (ou a lista de modelos) está escondida atrás de
     uma tela cheia, os cartões saem da página (num fragmento) e voltam, no mesmo lugar e com a mesma rolagem, quando ela aparece de novo. */
  const guardadas = new Set();
  function rolador(el) { let n = el.parentElement; while (n && n !== document.body) { if (n.scrollHeight > n.clientHeight + 4) { const o = getComputedStyle(n).overflowY; if (o === 'auto' || o === 'scroll') return n; } n = n.parentElement; } return null; }
  function guardar(g) {
    if (g.__frag369 || g.children.length < 200) return;
    const sc = rolador(g), h = g.getBoundingClientRect().height;
    const f = document.createDocumentFragment(); g.__n369 = g.children.length;
    g.__minH369 = g.style.minHeight; g.style.minHeight = h + 'px';
    while (g.firstChild) f.appendChild(g.firstChild);
    g.__frag369 = f; g.__sc369 = sc; g.__top369 = sc ? sc.scrollTop : 0; guardadas.add(g);
  }
  const trocas375 = [];
  function devolver(g) {
    const f = g.__frag369; if (!f) return; trocas375.push(performance.now()); if (trocas375.length > 200) trocas375.splice(0, 100); g.__frag369 = null; guardadas.delete(g);
    if (!g.children.length) g.appendChild(f);   /* se a lista foi refeita enquanto estava guardada, a nova fica e a velha é descartada */
    g.style.minHeight = g.__minH369 || '';
    if (g.__sc369) try { g.__sc369.scrollTop = g.__top369; } catch (e) { /* ignora */ }
  }
  function listasGrandes() { const out = []; document.querySelectorAll('#gm-grade').forEach((g) => out.push(g)); const r = document.querySelector('.modelos3d-row'); if (r && r.parentElement && r.parentElement.id !== 'gm-grade') out.push(r.parentElement); guardadas.forEach((g) => { if (!out.includes(g)) out.push(g); }); return out; }
  /* [375ª C] "Ao ir no 'Interagir' do objeto 'sistema de ar central', travava muito." — reproduzido: o objeto não tinha culpa (14 chamadas, 4 mil
     triângulos). Na transição da Apresentação para o Interagir a cobertura oscilava (tela nova ainda transparente) e os 2.700 cartões voltavam para
     a página; cada volta refazia o leiaute de 46 mil elementos, e a rotina que medisse a página em seguida pagava a conta (18 a 23 s por vez no
     arquivo de passos). E a lista de modelos (23 mil elementos, display:none enquanto a galeria aparece) nunca era guardada. Agora:
     • com uma tela cheia de 3D aberta (Interagir, Apresentação) nada volta; • a volta espera duas conferências seguidas;
     • lista com display:none também sai da página e volta antes de ser pintada, no instante em que o display muda. */
  const telaPorCima = (g) => [...document.querySelectorAll('.interagirTela, .apres-fundo')].some((t) => !t.contains(g) && t.isConnected && getComputedStyle(t).display !== 'none');
  const oculta = (g) => g.style.display === 'none';
  const olhos = new WeakMap();
  function vigiarDisplay(g) { if (olhos.has(g)) return; const mo = new MutationObserver(() => { if (g.__frag369 && !oculta(g) && !telaPorCima(g)) devolver(g); }); mo.observe(g, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); olhos.set(g, mo); }
  setInterval(() => {
    if (!Cobertura369.ligado() || ls('guardarListas369', '1') === '0') { guardadas.forEach(devolver); return; }
    listasGrandes().forEach((g) => {
      if (!g.isConnected) { guardadas.delete(g); return; }
      const cob = oculta(g) || coberto(g.__frag369 ? (g.parentElement || g) : g) || telaPorCima(g);
      if (cob) { g.__desc375 = 0; if (!g.__frag369) { vigiarDisplay(g); guardar(g); } }
      else if (g.__frag369 && (g.__desc375 = (g.__desc375 || 0) + 1) >= 2) devolver(g);
    });
  }, 400);
  /** para o arquivo de passos: listas fora da página e quantas voltaram no último minuto (cada volta custa um leiaute inteiro) */
  window.Cobertura369.listas = () => { const a = performance.now() - 60000; return { guardadas: guardadas.size, voltas1min: trocas375.filter((t) => t > a).length }; };
  window.Cobertura369.devolverListas = () => guardadas.forEach(devolver);

  /* ───────────── B. desenho direto do 3D ───────────── */
  const D = window.DesenhoDireto369 = {
    eng: null, ativos: new Map(), trocas: 0, quadrosDiretos: 0, quadrosPulados: 0,
    ligado: () => ls('direto369', '1') !== '0',
    pularCobertos: () => ls('pular3dCoberto369', '1') !== '0',
  };
  let tEsc = 0; const PARADO372 = 4000;
  function canvasDe(E) { const c = E && E._displayCtx && E._displayCtx.canvas; return c && c.isConnected ? c : null; }
  function escolher() {
    const t = performance.now(); if (t - tEsc < 400) return; tEsc = t;
    let melhor = null, area = 0;
    const vw = innerWidth * innerHeight;
    D.ativos.forEach((ult, E) => {
      /* [372ª] CAUSA MEDIDA (bancada da 372ª, IF-mapa e fauna a 1–2 fps): com quadros de mais de 0,7 s o motor era dado como "parado", o
         desenho direto desligava e cada quadro passava a ser COPIADO do canvas do WebGL para o canvas da vista (drawImage = leitura da placa
         de vídeo, ~1 s a cada 8 s no perfil) — o quadro ficava ainda mais lento (círculo vicioso). "Parado" agora é 4 s sem quadro (sair do
         3D continua desligando na hora, pelo dispose). */
      if (t - ult > PARADO372 || !E._ready || !E._eye) { D.ativos.delete(E); return; }
      if (precisaCopia(E)) return;   /* [380ª] foto da câmera em "Trás", vidro por cima dela: o quadro é montado em camadas, só a cópia sabe juntar */
      const c = canvasDe(E); if (!c) return;
      const r = c.getBoundingClientRect(); const a = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)) * Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
      if (a < 0.15 * vw || a <= area) return;
      if (coberto(c)) return;
      melhor = E; area = a;
    });
    if (!D.ligado() || !Engine3D.apresentacaoRapida) melhor = null;   /* [380ª O26] sem o desenho rápido, o quadro vai para o canvas da vista: o do WebGL por cima dele ficava com a imagem velha, e o 3D parecia congelado */
    if (melhor !== D.eng) trocar(melhor);
    if (D.eng) posicionar(D.eng);
  }
  D.agora380 = () => { if (D.eng) posicionar(D.eng); };   /* [380ª O24] quem troca o fundo ou o encaixe do canvas da vista não espera a conferência de 400 ms: a foto em "Trás" piscava preto nesse intervalo */
  function cvShared() { const R = window.Engine3D && Engine3D._sharedRenderer; return R && R.domElement; }
  function posicionar(E) {
    const c = canvasDe(E), cv = cvShared(); if (!c || !cv) return;
    if (cv.previousElementSibling !== c || cv.parentNode !== c.parentNode) c.insertAdjacentElement('afterend', cv);
    const cs = getComputedStyle(c);
    const s = cv.style, L = c.offsetLeft + 'px', T = c.offsetTop + 'px', W = c.clientWidth + 'px', H = c.clientHeight + 'px';
    if (s.position !== 'absolute') s.position = 'absolute';
    if (s.left !== L) s.left = L; if (s.top !== T) s.top = T; if (s.width !== W) s.width = W; if (s.height !== H) s.height = H;
    s.pointerEvents = 'none'; s.display = ''; s.zIndex = cs.zIndex === 'auto' ? '' : cs.zIndex; s.borderRadius = cs.borderRadius;
    /* [370ª] "Caber"/"Original" da resolução personalizada: o canvas da vista tem object-fit (contain/none) e fundo preto, mas o canvas que
       aparece de verdade (o do WebGL, desenhado direto) não copiava isso → com a janela fechada a imagem ficava esticada. Com a janela aberta
       a vista estava "coberta" e voltava a ser desenhada pelo canvas da vista, por isso parecia certo só enquanto a janela estava aberta. */
    if (s.objectFit !== cs.objectFit) s.objectFit = cs.objectFit;
    if (s.objectPosition !== cs.objectPosition) s.objectPosition = cs.objectPosition;
    const bg = cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : cs.backgroundColor; if (s.backgroundColor !== bg) s.backgroundColor = bg;
    cv.dataset.direto369 = '1';
  }
  function trocar(novo, semCopia) {
    const velho = D.eng; D.eng = null;
    const cv = cvShared();
    if (velho) { try { delete canvasDe(velho)?.__dir369; } catch (e) { /* ignora */ } if (!semCopia && velho._ready && velho._displayCtx) { try { orig.call(velho); } catch (e) { /* ignora */ } } }
    if (cv && cv.dataset.direto369) { cv.remove(); delete cv.dataset.direto369; cv.removeAttribute('style'); }
    if (D.sob379) { D.sob379.style.opacity = ''; D.sob379 = null; }
    D.eng = novo; D.trocas++;
    if (novo) { const c = canvasDe(novo); if (c) { c.__dir369 = novo; try { novo._displayCtx.clearRect(0, 0, c.width, c.height); } catch (e) { /* ignora */ }
      /* [379ª] o canvas da vista fica embaixo do canvas do WebGL (mesmo tamanho, fundo preto) e era composto à toa em todos os quadros; com opacidade 0
         o navegador pula a camada, e ele continua recebendo os cliques e o mouse preso */
      c.style.opacity = '0'; D.sob379 = c; } posicionar(novo); }
  }
  /* contexto 2D "mudo": durante o quadro direto o Engine3D desenha no canvas do WebGL (já na tela) e a cópia para o canvas 2D é pulada */
  /* [380ª O25] "depois em 'Sair da câmera', o cenário ficou congelado [...] Tive que sair do 'Ver em 3D' e voltar novamente" — CAUSA MEDIDA: com a foto da
     câmera em "Trás" e opacidade abaixo de 100 %, a cópia do quadro usa beginPath, rect e clip, e este contexto só conhecia sete funções. O erro
     ("ctx.beginPath is not a function") saía do meio do quadro, antes da linha que pede o quadro seguinte, e o 3D parava de vez, com ou sem "Sair da
     câmera". Agora ele responde a todas as funções do contexto 2D (as que devolvem um valor passam pelo de verdade), e a vista que precisa da cópia nem
     entra no desenho direto (Engine3D.precisaCopia380). */
  const MUDO = {}, DEVOLVEM = /^(get|create|measure|is)/;
  Object.getOwnPropertyNames(CanvasRenderingContext2D.prototype).forEach((k) => { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k); if (d && typeof d.value === 'function' && k !== 'constructor') MUDO[k] = DEVOLVEM.test(k) ? function (...a) { return this.__real380[k](...a); } : function () { /* nada: o quadro já está na tela */ }; });
  function ctxMudo(real) { let m = real.__mudo380; if (!m) { m = real.__mudo380 = Object.create(MUDO); m.__real380 = real; m.canvas = real.canvas; } return m; }
  const precisaCopia = (E) => { try { return !!(E.precisaCopia380 && E.precisaCopia380()); } catch (e) { return false; } };
  let orig = null, dentroCopia = false;
  /** faz uma cópia de verdade do quadro atual para o canvas 2D (foto, toDataURL, drawImage dele por outro código) */
  function sincronizar(E) {
    if (!E || dentroCopia || D.eng !== E) return;
    dentroCopia = true; try { orig.call(E); } catch (e) { /* ignora */ } finally { dentroCopia = false; }
  }
  D.sincronizar = sincronizar;
  function instalar() {
    const P = window.Engine3D && Engine3D.prototype; if (!P || P.__fluidez369) return !!P;
    P.__fluidez369 = true; orig = P._presentFrame;
    P._presentFrame = function () {
      if (!this._eye || dentroCopia) return orig.apply(this, arguments);
      const t = performance.now(); D.ativos.set(this, t); escolher();
      const c = canvasDe(this);
      /* vista coberta por uma tela cheia: não desenha (a lógica continua; a última imagem fica) */
      if (c && D.pularCobertos() && Cobertura369.ligado() && D.eng !== this && coberto(c) && t - (this.__ultDesenho369 || 0) < 1000) { D.quadrosPulados++; return; }   /* coberta: 1 quadro por segundo (a imagem por trás de um modal translúcido continua atual) */
      this.__ultDesenho369 = t;
      if (D.eng === this && (precisaCopia(this) || !Engine3D.apresentacaoRapida)) { trocar(null, true); return orig.apply(this, arguments); }   /* [380ª] */
      if (D.eng === this && Engine3D.apresentacaoRapida) {
        const R = this.renderer, cv = R && R.domElement, real = this._displayCtx;
        if (cv && real) {
          const n0 = this._apresentacoesRapidas || 0;
          /* o canvas do WebGL fica exatamente do tamanho da vista (o caminho rápido só cresce o canvas; aqui ele é a própria tela) */
          const pw = this._rtPixelW, ph = this._rtPixelH;
          if (pw >= 1 && ph >= 1 && (cv.width !== pw || cv.height !== ph)) { cv.width = pw; cv.height = ph; }
          this._displayCtx = ctxMudo(real);
          let r; try { r = orig.apply(this, arguments); } finally { this._displayCtx = real; }
          if ((this._apresentacoesRapidas || 0) > n0) {
            if (cv.width !== this._rtPixelW || cv.height !== this._rtPixelH) { cv.width = this._rtPixelW; cv.height = this._rtPixelH; try { orig.apply(this, arguments); } catch (e) { /* ignora */ } }
            D.quadrosDiretos++; return r;
          }
          /* este quadro precisou do caminho com leitura (vidro, máscara da foto-câmera...): esconde o canvas direto e desenha do jeito antigo */
          if (cv.dataset.direto369) cv.style.display = 'none';
          tEsc = 0; trocar(null);
          return orig.apply(this, arguments);
        }
      }
      if (D.eng && D.eng !== this) {
        /* outra vista está usando o canvas do WebGL na tela: esta vai pelo caminho com render target (não mexe no que está à mostra) */
        const ar = Engine3D.apresentacaoRapida; Engine3D.apresentacaoRapida = false;
        try { return orig.apply(this, arguments); } finally { Engine3D.apresentacaoRapida = ar; }
      }
      return orig.apply(this, arguments);
    };
    /* quem lê a imagem do canvas da vista recebe o quadro atual */
    const CP = HTMLCanvasElement.prototype, o1 = CP.toDataURL, o2 = CP.toBlob;
    CP.toDataURL = function () { if (this.__dir369) sincronizar(this.__dir369); return o1.apply(this, arguments); };
    CP.toBlob = function () { if (this.__dir369) sincronizar(this.__dir369); return o2.apply(this, arguments); };
    const X = CanvasRenderingContext2D.prototype, o3 = X.drawImage, o4 = X.getImageData;
    X.drawImage = function (src) { if (src && src.__dir369 && !dentroCopia) sincronizar(src.__dir369); return o3.apply(this, arguments); };
    X.getImageData = function () { if (this.canvas && this.canvas.__dir369 && !dentroCopia) sincronizar(this.canvas.__dir369); return o4.apply(this, arguments); };
    /* ao descartar a vista que está na tela, o canvas do WebGL sai da página */
    const od = P.dispose;
    if (typeof od === 'function') P.dispose = function () { if (D.eng === this) { tEsc = 0; trocar(null); } D.ativos.delete(this); return od.apply(this, arguments); };
    return true;
  }
  if (!instalar()) { let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 120) clearInterval(iv); }, 250); }
  /* vigia leve: se a vista direta parou de desenhar (fechada, escondida, laço parado), devolve o canvas */
  setInterval(() => { if (!D.eng) return; const ult = D.ativos.get(D.eng) || 0; if (performance.now() - ult > PARADO372 || !canvasDe(D.eng)) { tEsc = 0; trocar(null); } }, 500);

  /* ───────────── D. campos das Configurações 3D sempre com o valor que está valendo ─────────────
     Pedido: "Fiz o teste de hardware novamente e, sem fechar a janela de 'configurações 3D', mesmo a opção de Texturas estando ligada, as
     texturas do cenário estavam desligadas." — CAUSA: o teste aplica as opções da faixa do aparelho (faixa 🐢 básica = sem texturas, pixel
     ratio 0,75, sem sombras) direto na configuração, mas os campos da janela já aberta só eram relidos ao abri-la de novo. A cena estava
     certa para a configuração; o campo é que mostrava o valor velho. Agora qualquer mudança feita por fora (teste de hardware, Modo leve,
     campos adaptativos, pré-definições) é refletida nos campos abertos em até ~0,3 s — sem mexer no campo que a pessoa está usando. */
  (function sincronizarCampos() {
    const M = window.MapConfig; if (!M || !M.onChange || !M._presetSincronizarUI) { setTimeout(sincronizarCampos, 600); return; }
    if (M.__sync369) return; M.__sync369 = true;
    let tm = 0;
    M.onChange(() => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        try {
          const modal = document.querySelector('.mapconfig-sheet'); if (!modal || !modal.isConnected || !M._cache) return;
          const foco = document.activeElement, emUso = foco && modal.contains(foco) && /^(SELECT|INPUT|TEXTAREA)$/.test(foco.tagName) ? foco : null;
          const v0 = emUso ? emUso.value : null, c0 = emUso ? emUso.checked : null;
          M._presetSincronizarUI(modal, M._cache);
          if (emUso) { emUso.value = v0; if (emUso.type === 'checkbox') emUso.checked = c0; }
        } catch (e) { /* ignora */ }
      }, 250);
    });
  })();
})();
