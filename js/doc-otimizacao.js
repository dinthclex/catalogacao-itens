/* =====================================================================================================================
 * js/doc-otimizacao.js — [243ª rodada, 14/10/2026] DOCUMENTAÇÃO DA OTIMIZAÇÃO DO "VER EM 3D" — window.DocOtimizacao.
 *
 * Pedido: "Faça uma documentação de todo o processo [de otimização], com desenhos e renderizações, incluindo o formato do frustum,
 * acessível por um botão nas 'configurações 3D'."
 *
 * • Janela própria (modal), aberta pelo botão "📘 Como a otimização funciona" no topo do grupo "⚡ Desempenho e renderização" das
 *   Configurações 3D (mapconfig.js › _reorganizar3D).
 * • Desenhos em SVG feitos aqui mesmo (sem arquivos externos, funciona offline/file:///): a pirâmide truncada do frustum (de lado e de cima),
 *   a grade de blocos (chunks) e os chunks ativos, a fila do "Limite de objetos por quadro" e o HLOD das portas/janelas distantes.
 * • Renderizações: o próprio motor desenhando, de uma câmera alta, as caixas dos blocos (cor = estado) e o frustum da câmera do jogador
 *   (THREE.CameraHelper) — assets/docs/otim-*.jpg.
 * • Os números mostrados (distância, far, raio dos chunks, limite…) são os da configuração ATUAL de quem abre a janela.
 * JavaScript global puro; sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

  /** Frustum visto de LADO (corte vertical): câmera, near, far, ângulo de visão vertical (desenhado no ângulo real); objetos dentro / em
   *  parte / fora. O comprimento é fora de escala (para caber), os valores escritos são os reais. */
  function svgFrustumLado(c) {
    const fovV = (c.fov || 72) * Math.PI / 180, tg = Math.tan(fovV / 2), H = 300, cy = H / 2, cx = 46, L = Math.min(430, (cy - 18) / tg), W = Math.round(cx + L + 150);
    const xF = cx + L, yF = tg * L, xN = cx + 12, yN = tg * 12, topo = (x) => cy - (x - cx) * tg, base = (x) => cy + (x - cx) * tg;
    const caixa = (x, y, w, h, cor, rot, ty) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="2" fill="${cor}" fill-opacity=".9" stroke="#0f172a"/><text x="${(x + w / 2).toFixed(1)}" y="${(ty != null ? ty : y + h + 13).toFixed(1)}" font-size="11" text-anchor="middle" fill="currentColor">${rot}</text>`;
    const xP = cx + L * 0.72, xD = cx + L * 0.5, xO = cx + L * 0.42;
    return `<svg viewBox="0 0 ${W} ${H}" class="docOtim-svg" role="img" aria-label="Frustum visto de lado">
      <defs><linearGradient id="docGrad" x1="0" x2="1"><stop offset="0" stop-color="#38bdf8" stop-opacity=".35"/><stop offset="1" stop-color="#38bdf8" stop-opacity=".08"/></linearGradient></defs>
      <polygon points="${xN},${cy - yN} ${xF},${cy - yF} ${xF},${cy + yF} ${xN},${cy + yN}" fill="url(#docGrad)" stroke="#0284c7" stroke-width="1.5"/>
      <line x1="${cx}" y1="${cy}" x2="${xN}" y2="${cy - yN}" stroke="#0284c7" stroke-dasharray="3 3"/><line x1="${cx}" y1="${cy}" x2="${xN}" y2="${cy + yN}" stroke="#0284c7" stroke-dasharray="3 3"/>
      <line x1="${xN}" y1="${cy - yN - 10}" x2="${xN}" y2="${cy + yN + 10}" stroke="#16a34a" stroke-width="2.5"/><text x="${xN - 2}" y="${cy + yN + 26}" font-size="11" fill="#16a34a">near ${n1(c.near)} m</text>
      <line x1="${xF}" y1="${cy - yF}" x2="${xF}" y2="${cy + yF}" stroke="#dc2626" stroke-width="2.5"/><text x="${xF + 6}" y="${cy - yF + 12}" font-size="11" fill="#dc2626">far ${n1(c.far)} m</text>
      <circle cx="${cx}" cy="${cy}" r="9" fill="#0f172a" stroke="#94a3b8"/><circle cx="${cx + 4}" cy="${cy}" r="3" fill="#38bdf8"/><text x="${cx}" y="${cy - 16}" font-size="11" text-anchor="middle" fill="currentColor">câmera</text>
      <path d="M ${cx + 40 * Math.cos(fovV / 2)} ${cy - 40 * Math.sin(fovV / 2)} A 40 40 0 0 1 ${cx + 40 * Math.cos(fovV / 2)} ${cy + 40 * Math.sin(fovV / 2)}" fill="none" stroke="#f59e0b" stroke-width="1.5"/><text x="${cx + 46}" y="${cy + 4}" font-size="11" fill="#b45309">${Math.round(c.fov || 72)}°</text>
      ${caixa(xD - 15, cy - 20, 30, 40, '#22c55e', 'dentro')}
      ${caixa(xP - 14, topo(xP) - 26, 28, 44, '#f59e0b', 'em parte → conta como dentro', topo(xP) + 32)}
      ${caixa(xO - 14, base(xO) + 10, 28, 26, '#94a3b8', 'fora (abaixo do frustum)')}
      ${caixa(xF + 22, cy - 18, 22, 36, '#94a3b8', 'além do far')}
      <text x="${W - 8}" y="${H - 8}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">comprimento fora de escala · ângulo real</text>
    </svg>`;
  }
  /** Frustum visto de CIMA: o trapézio no chão, a distância de renderização (círculo) e os blocos (chunks) da grade. */
  function svgFrustumCima(c) {
    const W = 640, H = 330, cx = 120, cy = 300, s = 230 / Math.max(c.far, c.rd), fovH = 2 * Math.atan(Math.tan((c.fov || 72) * Math.PI / 360) * (c.aspecto || 1.6));
    const ang = -Math.PI / 2 - 0.35, a1 = ang - fovH / 2, a2 = ang + fovH / 2, F = c.far * s, N = Math.max(c.near * s, 5);
    const P = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const [x1, y1] = P(a1, F), [x2, y2] = P(a2, F), [n1x, n1y] = P(a1, N), [n2x, n2y] = P(a2, N);
    const tam = c.chunk * s, cels = [];
    const dentroTri = (px, py) => { const cr = (ax, ay, bx, by) => (bx - ax) * (py - ay) - (by - ay) * (px - ax); const d1 = cr(cx, cy, x1, y1), d2 = cr(x1, y1, x2, y2), d3 = cr(x2, y2, cx, cy); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    for (let gx = -2; gx < 12; gx++) for (let gy = -12; gy < 2; gy++) {
      const x = cx + gx * tam - tam * 0.3, y = cy + gy * tam + tam * 0.2; if (x > W - 10 || y < 4 || x < 4 || y > H - 8) continue;
      const pts = [[x, y], [x + tam, y], [x, y + tam], [x + tam, y + tam], [x + tam / 2, y + tam / 2]], ent = pts.some(([px, py]) => dentroTri(px, py) && Math.hypot(px - cx, py - cy) <= c.rd * s);
      const ativo = ent && Math.hypot(Math.max(x, Math.min(cx, x + tam)) - cx, Math.max(y, Math.min(cy, y + tam)) - cy) <= c.raioAtivo * s;
      cels.push(`<rect x="${x}" y="${y}" width="${tam}" height="${tam}" fill="${ativo ? '#22c55e' : ent ? '#38bdf8' : 'none'}" fill-opacity="${ativo ? '.35' : ent ? '.22' : '0'}" stroke="#64748b" stroke-opacity=".35"/>`);
    }
    return `<svg viewBox="0 0 ${W} ${H}" class="docOtim-svg" role="img" aria-label="Frustum e blocos vistos de cima">
      ${cels.join('')}
      <circle cx="${cx}" cy="${cy}" r="${c.rd * s}" fill="none" stroke="#a855f7" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${cx + c.rd * s * 0.72}" y="${cy - c.rd * s * 0.72}" font-size="11" fill="#7e22ce">distância de renderização ${n1(c.rd)} m</text>
      <circle cx="${cx}" cy="${cy}" r="${c.raioAtivo * s}" fill="none" stroke="#16a34a" stroke-width="1.5"/><text x="${cx + 8}" y="${cy - c.raioAtivo * s - 4}" font-size="11" fill="#15803d">raio dos chunks ativos ${n1(c.raioAtivo)} m</text>
      <polygon points="${n1x},${n1y} ${x1},${y1} ${x2},${y2} ${n2x},${n2y}" fill="#38bdf8" fill-opacity=".10" stroke="#0284c7" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="7" fill="#0f172a"/><text x="${cx + 10}" y="${cy + 4}" font-size="11" fill="currentColor">câmera</text>
      <rect x="${W - 204}" y="4" width="200" height="66" rx="6" fill="#0f172a" fill-opacity=".72"/><g font-size="11" fill="#e2e8f0"><rect x="${W - 196}" y="12" width="12" height="12" fill="#22c55e" fill-opacity=".5"/><text x="${W - 178}" y="22">bloco ativo (desenha tudo)</text>
      <rect x="${W - 196}" y="32" width="12" height="12" fill="#38bdf8" fill-opacity=".4"/><text x="${W - 178}" y="42">no frustum, longe (grandes + HLOD)</text>
      <rect x="${W - 196}" y="52" width="12" height="12" fill="none" stroke="#64748b"/><text x="${W - 178}" y="62">fora: nem é visitado</text></g>
    </svg>`;
  }
  /** A pirâmide truncada em 3D (perspectiva isométrica simples). */
  function svgFrustum3D() {
    return `<svg viewBox="0 0 640 230" class="docOtim-svg" role="img" aria-label="Frustum em 3D">
      <g stroke="#0284c7" stroke-width="1.5" fill="#38bdf8" fill-opacity=".10">
        <polygon points="70,115 110,95 110,135"/>
        <polygon points="110,95 520,20 520,210 110,135"/>
        <polygon points="110,95 520,20 600,60 190,110" fill-opacity=".05"/>
        <polygon points="520,20 600,60 600,190 520,210" fill-opacity=".18"/>
        <polygon points="110,95 190,110 190,125 110,135" fill="#16a34a" fill-opacity=".35" stroke="#16a34a"/>
      </g>
      <line x1="190" y1="125" x2="600" y2="190" stroke="#0284c7" stroke-dasharray="4 3"/><line x1="190" y1="110" x2="600" y2="60" stroke="#0284c7" stroke-dasharray="4 3"/>
      <circle cx="60" cy="115" r="8" fill="#0f172a"/>
      <g font-size="11" fill="currentColor"><text x="40" y="145">câmera</text><text x="118" y="160" fill="#15803d">plano near</text><text x="540" y="225" fill="#b91c1c">plano far</text><text x="300" y="60">6 planos: near, far, cima, baixo, esquerda, direita</text></g>
    </svg>`;
  }
  /** Fila do limite: ordenada pela distância; só entra o que passou pelo frustum. */
  function svgLimite(lim) {
    const itens = []; for (let i = 0; i < 14; i++) itens.push(i);
    return `<svg viewBox="0 0 640 120" class="docOtim-svg" role="img" aria-label="Limite de objetos por quadro">
      ${itens.map((i) => { const x = 20 + i * 43, ok = i < 9, fora = i === 3 || i === 11; return `<rect x="${x}" y="30" width="36" height="36" rx="4" fill="${fora ? '#e2e8f0' : ok ? '#22c55e' : '#f87171'}" fill-opacity="${fora ? '.5' : '.75'}" stroke="#334155"/><text x="${x + 18}" y="53" font-size="11" text-anchor="middle" fill="#0f172a">${fora ? '↺' : i + 1}</text>`; }).join('')}
      <line x1="${20 + 9 * 43 - 4}" y1="18" x2="${20 + 9 * 43 - 4}" y2="80" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 3"/>
      <g font-size="11" fill="currentColor"><text x="20" y="16">mais perto da câmera →</text><text x="${20 + 9 * 43}" y="16" fill="#b91c1c">limite (${lim})</text>
      <text x="20" y="98">verde: desenhado · vermelho: passou do limite (some neste quadro) · ↺ cinza: fora do frustum — não gasta vaga</text></g>
    </svg>`;
  }
  /** HLOD: portas/janelas de células distantes fundidas numa malha por material. */
  function svgHlod() {
    return `<svg viewBox="0 0 640 140" class="docOtim-svg" role="img" aria-label="HLOD">
      <g stroke="#334155">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${30 + i * 30}" y="40" width="22" height="50" fill="#a16207" fill-opacity=".7"/>`).join('')}</g>
      <text x="30" y="110" font-size="11" fill="currentColor">perto: cada porta/janela é uma malha (abre, fecha, clica)</text>
      <path d="M 230 65 L 300 65" stroke="#0f172a" stroke-width="2" marker-end="url(#docSeta)"/><defs><marker id="docSeta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0f172a"/></marker></defs>
      <rect x="320" y="40" width="172" height="50" fill="#a16207" fill-opacity=".7" stroke="#334155"/><g stroke="#fde68a" stroke-opacity=".6">${[1, 2, 3, 4, 5].map((i) => `<line x1="${320 + i * 29}" y1="40" x2="${320 + i * 29}" y2="90"/>`).join('')}</g>
      <text x="320" y="110" font-size="11" fill="currentColor">longe: UMA malha por material e célula → 1 chamada de desenho</text>
    </svg>`;
  }

  function frente(el) { try { if (window.Janelas351 && Janelas351.porCima) Janelas351.porCima(el); } catch (e) { /* ignora */ } }
  async function abrir() {
    const ja = document.getElementById('doc-otim'); if (ja) { ja.style.display = ''; frente(ja); return ja; }
    const C = window.MapConfig ? await MapConfig.get() : {};
    const rd = Math.max(5, +C.renderDistance || 42), far = Number.isFinite(C.cameraZFar) && C.cameraZFar > 0 ? +C.cameraZFar : Math.max(rd * 2.4, 60), near = Number.isFinite(C.cameraZNear) && C.cameraZNear > 0 ? +C.cameraZNear : 0.1;
    const chunk = Math.max(2, +C.objetoChunkTamanho || 16), raioAtivo = Math.max(4, +C.raioChunksAtivos || 32), lim = Math.max(1, Math.round(+C.objetoLimitePorFrame || 1200)), limOn = C.objetoLimitePorFrameAtivo !== false;
    const modoChunk = C.objetoRenderModo === 'chunk', eng = window.View3D && View3D._engine, fov = (eng && eng.camera3 && eng.camera3.fov) || 72;
    const cv = eng && eng.renderer && eng.renderer.domElement, aspecto = cv && cv.height ? cv.width / cv.height : 1.6;
    const cfgV = { rd, far: Math.min(far, rd * 3), near, chunk, raioAtivo, fov, aspecto };
    const passo = (n, tit, txt) => `<li><b>${n}. ${tit}</b><br>${txt}</li>`;
    /* [375ª D] "estando as duas abertas, o botão que foi clicado deve trazer a outra para a frente" — era uma folha modal que cobria tudo (as duas
       explicações não ficavam à vista juntas) e cada clique criava OUTRA cópia por baixo. Agora é uma janela flutuante, uma só. */
    const bd = document.createElement('div'); bd.id = 'doc-otim'; bd.className = 'docOtimJ'; bd.setAttribute('role', 'dialog'); bd.setAttribute('aria-label', 'Como a otimização funciona'); bd.tabIndex = -1;
    bd.innerHTML = `<div class="docOtim-cab" title="Arraste por aqui para mover; o canto de baixo à direita redimensiona"><b>📘 Como a otimização do "Ver em 3D" funciona</b><button type="button" class="btn secondary sm" data-render title="A outra explicação: como cada quadro é desenhado. Se já estiver aberta, vem para a frente.">🎞️ Como a renderização funciona</button><button type="button" class="btn secondary sm" data-exp title="Salva esta explicação (sozinha ou com as outras duas) como uma página web que funciona sem o app">📤 Exportar página</button><button type="button" class="btn secondary sm" data-fechar title="Fechar (Esc)">✕</button></div>
      <div class="docOtim">
      <p class="d" style="margin-top:6px">Valores desta tela: distância de renderização <b>${n1(rd)} m</b> · plano de corte near <b>${near.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} m</b> / far <b>${n1(far)} m</b> · corte <b>${modoChunk ? 'por setor/chunk (blocos de ' + n1(chunk) + ' m)' : 'por objeto'}</b> · limite de objetos por quadro <b>${limOn ? lim + ' (ligado)' : 'desligado'}</b>.</p>

      <h4>1. O caminho de cada quadro</h4>
      <ol class="docOtim-ol">
        ${passo(1, 'Carregamento por distância', C.cargaPorDistancia !== false ? 'Só ficam MONTADOS os objetos até a distância de renderização ou o Fim (far), o que for menor, + 6 m (agora: ' + n1(Math.max(8, Math.min(rd, far)) + 6) + ' m)' + (C.descarregarLonge !== false ? '; o que fica a mais de 1,25 × isso + 8 m é desmontado e volta quando a câmera chega perto' : '') + '. Pisos, vias, terrenos, lajes, objetos grandes, prédios de peças e o setor onde a câmera está continuam sempre montados.' : 'Desligado: tudo é montado aos poucos, do mais perto ao mais longe.')}
        ${passo(2, 'Distância de renderização', 'Tudo cuja borda está a mais de ' + n1(rd) + ' m da câmera (no plano do chão) é escondido inteiro — custo quase zero (uma conta de distância por bloco ou objeto).')}
        ${passo(3, 'Frustum (o que a câmera enxerga)', 'O frustum é a pirâmide de base retangular, cortada no plano near e no plano far (desenhos abaixo). Com o corte por setor/chunk, só as CAIXAS dos blocos são testadas contra os 6 planos' + (C.chunk3D !== false ? ' — blocos em 3D: cada um é uma caixa de ' + n1(chunk) + ' × ' + n1(chunk) + ' m com ' + n1(+C.chunkAltura || 12) + ' m de altura' : '') + '; um bloco que encosta no frustum (mesmo que só um pedaço) fica. Frustum hierárquico: bloco 100 % dentro aprova os objetos dele sem teste individual; bloco na borda testa objeto por objeto (esfera da caixa real — entrar um pedaço basta).')}
        ${passo(4, 'Chunks ativos, estruturas e detalhes', 'Dos blocos que ficaram, os que estão a até ' + n1(raioAtivo) + ' m (contando a altura, com blocos em 3D) são ATIVOS: estruturas e detalhes. Nos mais longe, só as ESTRUTURAS (tipos marcados em "Estruturas do chunk", paredes, portas, janelas e objetos grandes) e as portas/janelas fundidas em uma malha por material (HLOD).')}
        ${passo(5, 'Limites por quadro (objetos e chamadas de desenho)', (limOn || C.limiteChamadasAtivo ? 'Valem só com as caixas marcadas (' + (limOn ? lim + ' objetos' : 'sem limite de objetos') + ' · ' + (C.limiteChamadasAtivo ? (C.limiteChamadas || 600) + ' chamadas' : 'sem limite de chamadas') + '). ' : 'Os dois limites estão desligados agora. ') + 'Ordem: primeiro as ESTRUTURAS, depois os DETALHES, cada grupo do mais perto ao mais longe — só o que passou pelo frustum (inclusive em parte); no instante em que um dos limites é atingido, para (break). O limite de chamadas usa as chamadas de cada objeto (malhas × materiais, × 2 se projeta sombra) e desconta o chão, o céu, as sombras e o HLOD medidos no quadro anterior.')}
        ${passo(6, 'Modo de visibilidade', C.modoVisibilidade === 'grupo' ? 'Grupo de renderização dinâmico (ligado): no desenho, a árvore que o three.js percorre contém só os nós aprovados + o chão, as luzes e o resto que não é objeto do mapa; o que ficou de fora nem é visitado. Fora do desenho a cena continua inteira.' : 'Inversão de estado (padrão): todos os objetos ficam na cena e só muda o "visível" de quem entra ou sai; os ocultos têm a matriz congelada e o three.js para logo no primeiro teste.')}
        ${passo(7, 'three.js e a placa de vídeo', 'O que sobrou ainda passa pelo teste de frustum por malha do three.js; cada malha visível vira chamadas de desenho (draw calls). Peças assadas (Assar) e andares fundidos entram como uma malha por material.')}
      </ol>

      <h4>2. O formato do frustum</h4>
      ${svgFrustum3D()}
      <p class="d">De lado: o ângulo de visão vertical (${Math.round(fov)}°) abre a pirâmide; nada antes do near nem depois do far é desenhado. Um objeto que cruza um dos planos conta como DENTRO.</p>
      ${svgFrustumLado(cfgV)}
      <p class="d">De cima: o trapézio no chão (ângulo horizontal = vertical × proporção da tela ${n1(aspecto)}), o círculo da distância de renderização e a grade de blocos de ${n1(chunk)} m.</p>
      ${svgFrustumCima(cfgV)}

      <h4>3. Limite de objetos por quadro</h4>
      ${svgLimite(lim)}

      <h4>4. HLOD das portas e janelas distantes</h4>
      ${svgHlod()}

      <h4>5. Renderizações (o próprio motor, com as caixas dos blocos e o frustum desenhados)</h4>
      <div class="docOtim-fotos">
        <figure><img src="assets/docs/otim-chunks.jpg" alt="Blocos do corte por chunk desenhados como caixas" loading="lazy" onerror="this.closest('figure').style.display='none'"><figcaption>Um mapa grande de exemplo (um conjunto de prédios), já assado, visto do alto: a pirâmide laranja é o frustum da câmera (ponto amarelo). Verde = blocos ativos (tudo desenhado); azul = no frustum, mais longe (grandes + HLOD).</figcaption></figure>
        <figure><img src="assets/docs/otim-frustum.jpg" alt="Mesmo lugar visto de fora com a câmera girada" loading="lazy" onerror="this.closest('figure').style.display='none'"><figcaption>A mesma câmera virada para o outro lado: todos os blocos ficam fora do frustum (cinza) e o conjunto inteiro sai do desenho sem testar objeto por objeto.</figcaption></figure>
      </div>

      <h4>6. 🧱 Célula única (o navegador desenhando sem placa de vídeo)</h4>
      <p class="d">Sem placa de vídeo, quem pinta cada ponto da tela é o processador, e cada chamada de desenho também pesa nele. O que está parado em cada quadrado de 12 m vira <b>uma malha só</b>, com as texturas empilhadas: uma sala cheia sai em uma chamada. Cada malha guarda <b>cinco níveis de detalhe</b>, e a cada quadro sai o que o tamanho dela na tela pede. O que está todo atrás de paredes, pisos e prédios não vai para o desenho: uma imagem de profundidade pequena, feita pelo processador, diz o que está tapado. O que se mexe vai em outra malha, cada parte com o seu movimento. Liga e desliga em Configurações 3D › 🚀 Renderização do cenário › 🧱 Célula única.</p>
      <p class="d" data-so-app><a href="assets/docs/rodadas-372-a-378/index.html" target="_blank" rel="noopener" style="color:#7dd3fc">📖 Ver a página com demonstrações de cada técnica</a></p>

      <h4>7. Perguntas frequentes</h4>
      <dl class="docOtim-dl">
        <dt>A neblina pesa?</dt><dd>Não de forma significativa: é uma mistura de cor pela profundidade, feita no próprio sombreamento de cada pixel (umas poucas instruções). Ela não corta nada — o que corta é a distância de renderização e o far; a neblina só esconde a "borda" onde as coisas somem.</dd>
        <dt>Distância de renderização × "Fim" (far) do plano de corte</dt><dd>A distância de renderização esconde OBJETOS inteiros pela distância no chão (conta barata, antes da placa de vídeo). O far é o plano do fundo do frustum: a placa de vídeo descarta cada PIXEL mais longe que ele (inclusive chão, céu, paredes) e ele também entra no teste das caixas. Sem far definido, ele vale 2,4 × a distância de renderização (mínimo 60 m).</dd>
        <dt>Tamanho de cada bloco: 10 m ou 16 m?</dt><dd>Blocos menores cortam mais justo, mas são mais caixas para testar e mais trocas de estado ao andar; maiores são o contrário. Para um mapa inteiro com ruas e prédios espalhados, 16 m é o melhor equilíbrio; 10 m só compensa em áreas muito densas vistas de perto (um andar cheio de objetos). O bloco é uma coluna no chão: não separa andares de um mesmo prédio.</dd>
        <dt>As peças assadas usam THREE.InstancedMesh?</dt><dd>Sim, quando dá: com <b>🧬 Assar com instâncias</b> (painel 🔥 Assar, padrão ligado), as peças <b>idênticas</b> que se repetem 3 ou mais vezes numa célula viram um InstancedMesh; o resto continua fundido numa malha só por material (BufferGeometry fundida). Antes da 245ª, assar era só fusão. O motor também já usava InstancedMesh, por fora do Assador, para objetos simples de catálogo repetidos do mesmo tipo (4 ou mais). Os dois ganham no mesmo ponto — menos chamadas de desenho (menos trabalho da CPU para mandar à placa) —, não no corte de pixels: a placa de vídeo rasteriza e recorta cada triângulo do mesmo jeito, instanciado ou não. A diferença: a instância guarda UMA geometria e uma matriz por cópia (ótimo para milhares de cadeiras iguais); a malha fundida serve para peças diferentes (estrutura) e guarda os vértices de todas. Nos dois casos o teste de frustum do three.js é do conjunto inteiro, não de cada cópia.</dd>
        <dt>Quando uma peça pode virar instância (InstancedMesh)?</dt><dd>Só quando as cópias são <b>idênticas</b>, nas três coisas ao mesmo tempo:<ul><li><b>mesmo modelo</b> (mesmo tipo e mesmo modelo no painel, com os mesmos parâmetros: tipo de seção, nervuras, perna do T…);</li><li><b>mesmas medidas</b> (Largura, Profundidade, Altura iguais — uma viga de 6 m e outra de 5,9 m são duas geometrias diferentes, então ficam na fusão);</li><li><b>mesmo material</b> (mesma textura, transparência e acabamento; materiais lisos de cores diferentes podem dividir a instância, com a cor por cópia).</li></ul>A instância guarda uma geometria só e muda apenas a posição, o giro e a escala de cada cópia (a matriz). <b>Girado, fora de alinhamento ou não paralelo aos outros não importa:</b> a posição e o ângulo de cada cópia vão na matriz dela — só a forma (modelo + medidas) e o material precisam ser iguais. Nome, classe, camada e id também não contam (o copiar e colar troca o nome para mantê-lo único, e mesmo assim as cópias dividem a instância). Por isso, peças que diferem na forma não cabem nela. Peças com script, que se mexem ou acendem também ficam de fora (precisam da malha própria). Dica: para aproveitar, padronize as medidas das peças repetidas (todas as mesas iguais, todos os pilares da fileira com a mesma seção e altura).</dd>
        <dt>"O chão esconde o que está embaixo": Só referência ou Sólido?</dt><dd>Sólido é igual ou mais leve: o chão grava profundidade e a placa de vídeo descarta logo o que estiver embaixo dele (subsolo, tubulações enterradas). Em "Só referência" essas peças continuam sendo pintadas e aparecem através do chão.</dd>
      </dl>
    </div>`;
    const fechar = () => bd.remove();
    ['pointerdown', 'mousedown', 'wheel', 'click', 'dblclick', 'keydown', 'keyup'].forEach((t) => bd.addEventListener(t, (e) => e.stopPropagation()));
    bd.addEventListener('pointerdown', () => frente(bd), true);
    bd.addEventListener('click', (e) => {
      if (e.target.closest('[data-fechar]')) fechar();
      else if (e.target.closest('[data-render]')) { if (window.ComoRenderiza374) ComoRenderiza374.abrir(); }
      else if (e.target.closest('[data-exp]')) { if (window.ExportarExplicacoes375) ExportarExplicacoes375.abrir(['otim']); }
    });
    bd.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
    { const cab = bd.querySelector('.docOtim-cab'); let o = null; const fim = () => { o = null; };
      cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = bd.getBoundingClientRect(); o = { x: e.clientX - r.left, y: e.clientY - r.top }; bd.style.transform = 'none'; bd.style.left = r.left + 'px'; try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
      cab.addEventListener('pointermove', (e) => { if (!o) return; bd.style.left = Math.max(80 - bd.offsetWidth, Math.min(innerWidth - 80, e.clientX - o.x)) + 'px'; bd.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - o.y)) + 'px'; });
      cab.addEventListener('pointerup', fim); cab.addEventListener('pointercancel', fim); }
    document.body.appendChild(bd); frente(bd);
    return bd;
  }
  function estilo() {
    if (document.getElementById('docOtim-css')) return; const st = document.createElement('style'); st.id = 'docOtim-css';
    st.textContent = '.docOtimJ{position:fixed;left:50%;top:48px;transform:translateX(-50%);width:min(780px,calc(100vw - 16px));height:min(86vh,900px);min-width:280px;min-height:160px;z-index:100030;display:flex;flex-direction:column;overflow:hidden;resize:both;background:var(--surface,#0f172a);color:var(--text,#e2e8f0);border:1px solid var(--border,#334155);border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.55);font-size:13px}.docOtim-cab{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid var(--border,#334155);cursor:move;user-select:none}.docOtim-cab b{flex:1;min-width:180px;font-size:14px}.docOtimJ>.docOtim{flex:1;overflow:auto;padding:6px 16px 16px;text-align:left}'
      + '.docOtim h4{margin:16px 0 6px}.docOtim-svg{width:100%;height:auto;display:block;margin:6px 0;color:var(--text,#e5e7eb);background:rgba(127,127,127,.06);border:1px solid var(--border,#334155);border-radius:8px}'
      + '.docOtim-ol{padding-left:18px;margin:4px 0}.docOtim-ol li{margin:6px 0;line-height:1.45;font-size:13px}.docOtim-dl dt{font-weight:700;margin-top:8px;font-size:13px}.docOtim-dl dd{margin:2px 0 0 0;font-size:12.5px;line-height:1.45;opacity:.9}'
      + '.docOtim-fotos{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}.docOtim-fotos figure{margin:0}.docOtim-fotos img{width:100%;border-radius:8px;border:1px solid var(--border,#334155)}.docOtim-fotos figcaption{font-size:11.5px;opacity:.8;margin-top:3px}';
    document.head.appendChild(st);
  }
  window.DocOtimizacao = { abrir: () => { estilo(); return abrir(); }, css: () => { estilo(); return document.getElementById('docOtim-css').textContent; }, svgFrustumLado, svgFrustumCima };
})();
