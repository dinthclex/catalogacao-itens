/* js/ver3d-363.js — [363ª, lote C] VER EM 3D: mira em cada membro de uma fusão, "Nada muda sozinho", piso de resolução, LOD desligável,
 * tira simples no F8, botões de recolher por cima, abas de borda do cabeçalho/rodapé, ⚡ Desempenho com resolução e aplicação imediata,
 * rodapé de 9 botões trocável, faces dos dois lados só onde precisa (window.Ver3D363).
 *
 * Pedidos (verbatim, resumidos):
 *  • "no prédio O, numa sala que tem 16 PCs, ao mirar em um PC (gabinete), ele não é destacado. Uma região maior acaba ficando em destaque.
 *    [...] Deve ser possível mirar em cada dispositivo individualmente." — os 16 gabinetes do IF-mapa estão FUNDIDOS (🧩 Fundir, map.fusoes):
 *    uma malha só, e a mira devolvia a caixa da fusão inteira (4,3 m × 4,1 m). Agora a mira acerta a fusão e escolhe o membro que o raio
 *    atravessa primeiro (caixa de cada membro, guardada na fusão — js/fusao-objetos.js): destaque, clique e propriedades são do gabinete.
 *  • "Deve ser possível desligar por completo os campos adaptativos [...] Nem os objetos com mais detalhes ficarem se transformando em caixa
 *    toda hora. Diga-me o que estava acontecendo." — ⛔ "Nada muda sozinho" (Configurações 3D › 🎯 Campos adaptativos, padrão LIGADO):
 *    nenhum campo adaptativo age (mesmo se um cartão de desempenho os ligou) e o nível de detalhe NÃO troca pela distância da câmera.
 *  • "a sistemática de ir baixando a resolução deve ter um limite configurável [...] O limite padrão deve ser 500 (largura) x 300 (altura)".
 *  • "na seção '📉 Nível de detalhe dos objetos (LOD)', deve ter um botão para desativar tudo ali [...] desabilitado e esmaecido."
 *  • "Nas informações (F8), deve ser possível deixar uma tira de texto simples com o fps, número de objetos e número de draw calls. O objeto
 *    (tipo e nome) que está na mira no momento deve aparecer."
 *  • "Ao clicar no botão lateral esquerdo ('+'), o botão de recolher ('<-') deve aparecer imediatamente e acima de todos os botões".
 *  • "o botão 'Telas do app [...]' deve ficar sempre visível e acima de tudo. [...] Um botão na parte de baixo que fica sempre visível,
 *    semelhante ao botão '+' nas laterais [...] controlar o ocultar/exibir o rodapé. [...] em cima [...] o cabeçalho. [...] configurar nas
 *    'configurações 3D'. Por padrão, deve ter esses botões."
 *  • "Na janela que abre ao pressionar o botão '⚡ Desempenho', deve-se ter acesso a resolução da tela." / "a aplicação deve ser imediata."
 *  • "Pesquise por alguma sistemática para poder trocar o que tem nos 9 botões de rodapé do 'Ver em 3D' [...] por inventário" — como a barra
 *    rápida dos jogos (Minecraft): botão direito num botão do rodapé (ou ⇄ e depois tocar no botão) abre a "mochila" de recursos; escolher
 *    um troca aquele botão. Fica gravado (o mesmo layout das Configurações 3D).
 *  • "Verifique se objetos que tem faces nos dois lados estão processando os dois lados desnecessariamente" — sim: materiais "dois lados"
 *    em sólidos FECHADOS (caixas, cilindros, esferas, extrusões) desenham as faces de trás à toa. Esses ganham uma cópia do material só da
 *    frente; folhas, telhas, planos e cascas abertas continuam com os dois lados.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ver3D363) return;
  const V3 = () => window.View3D, MC = () => window.MapConfig, cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const em3D = () => { const v = V3(); return !!(v && v._engine && v._container && v._container.isConnected); };
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 3000 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rebuild = () => { try { const V = V3(); if (V && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } try { if (window.LOD351 && LOD351.refazer) LOD351.refazer(); } catch (e) { /* ignora */ } };

  /* ═════════ A) mira no membro de uma fusão ═════════ */
  function raioCaixa(o, d, c, h) {
    let t0 = 0, t1 = Infinity; const O = [o.x - c.x, o.y - c.y, o.z - c.z], D = [d.x, d.y, d.z], H = [h.x, h.y, h.z];
    for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (Math.abs(O[i]) > H[i]) return null; continue; } let a = (-H[i] - O[i]) / D[i], b = (H[i] - O[i]) / D[i]; if (a > b) { const x = a; a = b; b = x; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null; }
    return t0;
  }
  function refinar(hit, origin, dir) {
    if (!hit || !Array.isArray(hit.membros363) || !hit.membros363.length || !origin || !dir) return hit;
    let best = null, bt = Infinity; for (const p of hit.membros363) { const t = raioCaixa(origin, dir, p.center, p.obb.half); if (t != null && t < bt) { bt = t; best = p; } }
    return best || hit;
  }
  function instalarPick() {
    const E = window.Engine3D; if (!E || !E.prototype.pickFromRay || E.prototype._pick363) return !!(E && E.prototype._pick363); E.prototype._pick363 = true;
    /* o hover devolve uma CÓPIA do registro (sem a lista de membros): acha a fusão pelo fusaoId do objeto */
    const daFusao = (eng, r) => (!r ? null : r.membros363 ? r : (r.ref && r.ref.fusaoId ? (eng.pickables || []).find((q) => q && q.fusaoGrupo === r.ref.fusaoId && q.membros363) : null));
    const ref2 = (eng, r, o, d) => { const f = daFusao(eng, r); if (!f) return r; const m = refinar(f, o, d); return m === f ? r : m; };
    const p0 = E.prototype.pickFromRay; E.prototype.pickFromRay = function (origin, dir) { return ref2(this, p0.apply(this, arguments), origin, dir); };
    const h0 = E.prototype.hoverPick; if (h0) E.prototype.hoverPick = function (camera, rayOverride) { const r = h0.apply(this, arguments); if (!r || !(r.membros363 || (r.ref && r.ref.fusaoId))) return r; const ray = rayOverride || this.centerRay(camera); return ref2(this, r, ray.origin, ray.dir); };
    return true;
  }

  /* ═════════ B) ⛔ Nada muda sozinho + piso da resolução ═════════ */
  const ADAPT = ['resolucaoAdaptativa3D', 'adaptDistancia3D', 'adaptSombras3D', 'adaptLodPequenos3D', 'adaptLuzes3D', 'adaptMalha346', 'adaptVidro346', 'adaptEspelho346', 'adaptAluminio346'];
  const nadaMuda = () => cfg().adaptTudoDesligado363 !== false;
  /* [374ª B] "Ficou variando indefinidamente a resolução" (arquivo 'campos adaptativos variando'): a escala ia 0,63 → 0,40 → 0,63 → 0,40… a cada
     ~2 s. CAUSA: este piso calculava a resolução "cheia" como (tamanho do desenho ATUAL) ÷ (escala nova) — mas o tamanho do desenho só muda
     no quadro seguinte; logo depois de o controlador baixar para 0,40 a conta usava o tamanho antigo, achava que 0,40 ficava abaixo do mínimo
     e subia para 0,63; o controlador via o fps baixo e descia de novo. Cada vai-e-volta realocava o desenho na placa. Agora a resolução cheia
     vem da BASE (resolução personalizada × pixel ratio, ou tamanho do canvas × pixel ratio sem a escala) e o mínimo entra no próprio
     controlador (window.ResMin374), que passa a considerar a resolução "esgotada" nele — não há mais dois donos brigando pela escala. */
  function baseRes(eng) {
    const c = eng._config || {}, cu = eng._customRes;
    if (cu && cu.w > 0 && cu.h > 0) { const pr = +c.pixelRatio350 > 0 ? Math.max(0.05, Math.min(4, +c.pixelRatio350)) : 1; return [cu.w * pr, cu.h * pr]; }
    const cv = eng.canvas, e = eng._escalaAdaptativa || 1; let prc = 1; try { prc = eng._pixelRatioCap() / (c.resolucaoAdaptativa3D ? e : 1); } catch (er) { prc = 1; }
    return [Math.max(1, (cv && cv.clientWidth) || 0) * prc, Math.max(1, (cv && cv.clientHeight) || 0) * prc];
  }
  function eMinPiso(eng) {
    const [W, H] = baseRes(eng); if (!(W > 1 && H > 1)) return 0;
    const mw = Math.max(64, +cfg().resMinW363 || 500), mh = Math.max(64, +cfg().resMinH363 || 300);
    return Math.min(1, Math.max(mw / W, mh / H));
  }
  window.ResMin374 = eMinPiso;
  function piso(eng) {
    const e = eng._escalaAdaptativa || 1; if (e >= 1) return;
    const eMin = eMinPiso(eng); if (e < eMin - 1e-3) { eng._escalaAdaptativa = Math.round(eMin * 100) / 100; eng._lastDpr = 0; eng._lastW = -1; }
  }
  function instalarAdapt() {
    const E = window.Engine3D; if (!E || !E.prototype._atualizarResolucaoAdaptativa || !E.prototype._adapt346) return false; if (E.prototype._adapt363) return true; E.prototype._adapt363 = true;
    const o = E.prototype._atualizarResolucaoAdaptativa;
    E.prototype._atualizarResolucaoAdaptativa = function () {
      const c = this._config || {};
      if (nadaMuda()) { const salvo = {}; ADAPT.forEach((k) => { if (c[k]) { salvo[k] = c[k]; c[k] = false; } }); try { return o.apply(this, arguments); } finally { Object.keys(salvo).forEach((k) => { c[k] = salvo[k]; }); } }
      const r = o.apply(this, arguments); try { piso(this); } catch (e) { /* ignora */ } return r;
    };
    return true;
  }

  /* ═════════ C) Configurações 3D: ⛔, piso, LOD desligável, interface ═════════ */
  function secaoConfig() {
    const sh = [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected && !s.classList.contains('mapconfig-sheet--2d')).pop(); if (!sh) return;
    const ca = sh.querySelector('#mc-campos-adaptativos');
    if (ca && !ca.querySelector('#mc-nada363')) {
      const d = document.createElement('div'); d.id = 'mc-nada363'; d.style.cssText = 'margin:2px 0 8px;padding:6px 8px;border:1px solid rgba(250,204,21,.45);border-radius:8px;background:rgba(250,204,21,.06)';
      d.innerHTML = '<label class="radio-opt" style="margin:0"><input type="checkbox" data-c363="adaptTudoDesligado363"' + (nadaMuda() ? ' checked' : '') + '><span><span class="t">⛔ Nada muda sozinho <span style="font-weight:400;opacity:.85">(padrão do app: LIGADO)</span></span><br><span class="d">Ligado (como vem de fábrica): desliga DE VERDADE os campos abaixo (mesmo os que um cartão de desempenho ligou) e as trocas de detalhe pela distância (📉 LOD: o objeto só ganha detalhe ao clicar/E, editar, entrar nele ou acessar o PC). A resolução e as opções escolhidas ficam como estão. Desligado: valem os campos marcados abaixo (e os que um cartão do 🧩 Customizado ligar).</span></span></label>'
        + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:12.5px" title="Quando a resolução adaptativa baixa a imagem sozinha, ela para neste tamanho (largura × altura em pixels de desenho).">Resolução mínima ao baixar sozinha: <input type="number" min="64" max="4000" step="10" data-c363="resMinW363" value="' + (+cfg().resMinW363 || 500) + '" style="width:70px"> × <input type="number" min="64" max="4000" step="10" data-c363="resMinH363" value="' + (+cfg().resMinH363 || 300) + '" style="width:70px"> px</div>';
      ca.insertBefore(d, ca.querySelector('.d') ? ca.querySelector('.d').nextSibling : ca.firstChild);
    }
    /* [374ª A] só escreve quando muda (antes regravava "disabled" a cada volta, acordando os vigias de mudanças da página) */
    if (ca) { const nm = nadaMuda(); ca.querySelectorAll('.mc-adapt, #mc-res-adaptativa-fps, [data-adapt346], .adapt346-lista input, .adapt346-lista button').forEach((x) => { if (x.disabled !== nm) x.disabled = nm; const lb = x.closest('label'); if (lb && lb.classList.contains('mc-desabilitado') !== nm) lb.classList.toggle('mc-desabilitado', nm); }); if (ca.classList.contains('nada363') !== nm) ca.classList.toggle('nada363', nm); }
    /* [365ª, lote 9] "Verifique se deve haver alguma trava nos cartões" — os cartões continuam aplicáveis (guardam resolução, distância, neblina…),
       mas os campos adaptativos que eles ligam ficam sem efeito enquanto o ⛔ estiver ligado: um aviso no 🧩 Customizado diz isso */
    const cu = sh.querySelector('#mc-sec-customizado');
    if (cu) { let av = cu.querySelector('#mc-nada365'); if (nadaMuda()) { if (!av) { av = document.createElement('div'); av.id = 'mc-nada365'; av.style.cssText = 'margin:4px 0 8px;padding:5px 8px;border:1px solid rgba(250,204,21,.45);border-radius:8px;background:rgba(250,204,21,.06);font-size:12.5px'; av.innerHTML = '⛔ <b>Nada muda sozinho</b> está ligado (🎯 Campos adaptativos): ao aplicar um cartão, a resolução, a distância, a neblina e o resto valem na hora, mas os campos adaptativos que o cartão liga ficam guardados <b>sem agir</b> até desligar o ⛔.'; const h = cu.querySelector('h4'); cu.insertBefore(av, h ? h.nextSibling : cu.firstChild); } } else if (av) av.remove(); }
    const lod = sh.querySelector('#mc-lod351'); decorarLOD(lod);
    if (!sh.querySelector('#mc-ui363')) {
      const ref = sh.querySelector('#mc-lod351') || ca; if (!ref || !ref.parentNode) return;
      const d = document.createElement('details'); d.id = 'mc-ui363'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(148,163,184,.35);border-radius:8px';
      const c = cfg();
      d.innerHTML = '<summary><b>🧭 Interface do Ver em 3D</b></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
        + '<label class="radio-opt"><input type="checkbox" data-c363="tira363"' + (c.tira363 ? ' checked' : '') + '><span><span class="t">Informações (F8) como uma tira simples</span><br><span class="d">Uma linha só: FPS · objetos · chamadas de desenho · 🎯 tipo e nome do que está na mira. F8 mostra/oculta.</span></span></label>'
        /* [366ª] "o título 'Botões de borda do cabeçalho e do rodapé do app' não deve ficar restrito às 'configurações 3D', pois se trata de todo
           o app. Mova esse bloco [...] para as 'configurações do app'" — agora em Configurações do app › ⇕ Cabeçalho e rodapé do app (js/shell-ocultar-361.js) */
        + '<label class="radio-opt"><input type="checkbox" data-c363="facesDuplas363"' + (c.facesDuplas363 !== false ? ' checked' : '') + '><span><span class="t">Dois lados só onde precisa</span><br><span class="d">Sólidos fechados (caixas, cilindros, esferas, extrusões) desenham só a frente das faces; folhas, telhas e planos continuam com os dois lados. Menos trabalho para a placa de vídeo.</span></span></label>'
        + '<div class="d" style="font-size:12px;opacity:.8">🎒 Rodapé de 9 botões: <b>botão direito</b> num botão (ou <b>⇄</b> no fim da barra e depois tocar no botão) troca o que ele faz.</div></div>';
      ref.parentNode.insertBefore(d, ref.nextSibling);
    }
  }
  document.addEventListener('change', async (e) => {
    const k = e.target && e.target.dataset && e.target.dataset.c363; if (!k) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : (e.target.type === 'number' ? Math.max(64, +e.target.value || 0) : e.target.value);
    try { await MC().set({ [k]: v }); } catch (er) { /* ignora */ }
    if (k === 'adaptTudoDesligado363') { toast(v ? '⛔ Nada muda sozinho: campos adaptativos e trocas de detalhe pela distância desligados.' : 'Campos adaptativos voltam a valer (os que estiverem marcados).', 'info'); secaoConfig(); }
    if (k === 'facesDuplas363') rebuild();
  }, true);
  function decorarLOD(box) {
    if (!box) return; const G = window.GraphicsOptimizationConfig; if (!G) return; const at = !!G.get().ativo;
    let b = box.querySelector('.lod363-bt');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm secondary lod363-bt'; b.style.cssText = 'align-self:flex-start;margin:4px 0'; b.addEventListener('click', async (e) => { e.preventDefault(); e.stopPropagation(); const novo = !G.get().ativo; await G.set({ ativo: novo }); try { LOD351.refazer(); } catch (er) { /* ignora */ } decorarLOD(box); toast(novo ? '📉 LOD ativado.' : '📉 LOD desativado: todos os objetos com todos os detalhes.', 'info'); });
      const alvo = box.querySelector('summary') ? box.querySelector('summary').nextElementSibling : box.firstElementChild; if (alvo) alvo.insertBefore(b, alvo.firstChild); else box.appendChild(b); }
    b.textContent = at ? '⏻ Desativar tudo (LOD)' : '✅ Ativar o LOD'; b.title = at ? 'Desliga o nível de detalhe: todos os objetos ficam com todos os detalhes e as opções abaixo ficam esmaecidas.' : 'Liga o nível de detalhe com as opções abaixo.';
    box.classList.toggle('lod363-off', !at);
    /* [371ª] "ao desativar tudo, o campo '➕ Pôr outro tipo de objeto na lista' deve ficar esmaecido também, além de ficar desativado" — CAUSA: a regra
       de esmaecer apontava para .lod351-add, mas o bloco do ➕ se chama .lod352-add (só a busca ficava travada, sem esmaecer). Agora esmaece, trava a
       busca e os resultados (pointer-events) e limpa a busca que estava aberta. */
    { const add = box.querySelector('.lod352-add'); if (add) { add.setAttribute('aria-disabled', at ? 'false' : 'true'); if (!at) { const r = add.querySelector('[data-lod352-res]'), q = add.querySelector('[data-lod352-busca]'); if (r && r.firstChild) r.innerHTML = ''; if (q && q.value) q.value = ''; } } }
    /* [369ª] "o checkbox 'Simplificar os objetos da lista (LOD)' está mais para uma descrição apenas, pois está atuando como o pressionar no botão 'Ativar o LOD'" — era o MESMO interruptor duas vezes; fica só o botão */
    { const cb = box.querySelector('input[data-c="ativo"]'), lb = cb && cb.closest('label'); if (lb && lb.style.display !== 'none') lb.style.display = 'none'; }
    box.querySelectorAll('input,select,button').forEach((x) => { if (x === b || x.dataset.c === 'ativo') return; x.disabled = !at; });
  }

  /* ═════════ D) tira simples no F8 ═════════ */
  const FPS = { n: 0, t: performance.now(), v: 0 };
  /* [374ª A] a tira usa o mesmo fps do F8/HUD (quadros desenhados, App374.fps3D) — antes um laço de requestAnimationFrame próprio contava as voltas
     a 60 por segundo o tempo todo, mesmo fora do 3D */
  Object.defineProperty(FPS, 'v', { get() { try { return window.App374 && App374.fps3D ? App374.fps3D() : 0; } catch (e) { return 0; } } });
  function tira() {
    const V = V3(), c = V && V._container; if (!c || !c.isConnected) return;
    const on = !!cfg().tira363 && !(window.Hud3D && Hud3D.st && Hud3D.st.tudoOculto); c.classList.toggle('tira363-on', !!cfg().tira363);
    let t = c.querySelector('#v3d-tira363'); if (!on) { if (t) t.style.display = 'none'; return; }
    if (!t) { t = document.createElement('div'); t.id = 'v3d-tira363'; (c.querySelector('.view3d-wrap') || c).appendChild(t); }
    t.style.display = '';
    const E = V._engine, ri = E && E.renderer && E.renderer.info; let nObj = 0; try { (E._group ? E._group.children : []).forEach((g) => { if (g.visible) nObj++; }); } catch (e) { /* ignora */ }
    const m = E && E._miraAtual, alvo = m ? (m.ref ? ((m.ref.tipo || m.type) + (m.ref.nome ? ' — ' + m.ref.nome : '')) : (m.type || '')) : '—';
    t.textContent = FPS.v + ' fps · ' + nObj + ' objetos · ' + (ri ? ri.render.calls : 0) + ' chamadas de desenho · 🎯 ' + alvo;
  }

  /* ═════════ E/F) CSS: recolher por cima, tira, abas de borda, LOD esmaecido ═════════ */
  const st = document.createElement('style'); st.id = 'ver3d363-css';
  st.textContent = '.m3d-sidebar-toggle.open,.v3d-objcat-toggle.open{z-index:2147480000!important;transition:background .15s ease!important}'
    + '/* [366ª] a tira simples (F8) fica à DIREITA: à esquerda cobria "WASD mover - espaço pular - shift correr - clique seleciona" */ .tira363-on #v3d-clima,.tira363-on #v3d-angle,.tira363-on #v3d-pos,.tira363-on #v3d-mira,.tira363-on #v3d-objcount,.tira363-on #v3d-geom,.tira363-on #v3d-fps{display:none!important}'
    + '#v3d-tira363{position:absolute;right:8px;left:auto;bottom:6px;z-index:36;max-width:calc(55% - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:rgba(15,23,42,.72);color:#e2e8f0;font:12px ui-monospace,Consolas,monospace;padding:3px 8px;border-radius:6px;pointer-events:none}'
    + '.lod363-off [data-linhas],.lod363-off .lod351-add,.lod363-off .lod352-add,.lod363-off label:not(:first-of-type){opacity:.45}.lod363-off .lod352-add{pointer-events:none}'
    + '#mc-campos-adaptativos.nada363 > label,#mc-campos-adaptativos.nada363 .adapt346-lista{opacity:.45}'
    + '.ab363{position:fixed;left:50%;transform:translateX(-50%);z-index:2147482990;width:46px;height:14px;padding:0;border:1px solid rgba(255,255,255,.22);background:rgba(15,23,42,.55);color:rgba(255,255,255,.85);font:10px/1 system-ui;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s}'
    + '.ab363:hover{background:rgba(37,99,235,.85)}.ab363:active{transform:translateX(-50%) scale(.95)}#ab363-cab{top:0;border-top:0;border-radius:0 0 8px 8px}#ab363-rod{bottom:0;border-bottom:0;border-radius:8px 8px 0 0}'
    + '#sh361-btn{z-index:2147483000!important}'
    + '.hb363-mochila{position:fixed;z-index:2147482800;width:min(520px,94vw);max-height:min(70vh,520px);overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;padding:8px;box-shadow:0 14px 36px rgba(0,0,0,.55);font:13px system-ui,sans-serif}'
    + '.hb363-mochila .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;margin:6px 0}.hb363-mochila .gr button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:inherit;cursor:pointer;font:11.5px system-ui;transition:background .12s,border-color .12s}'
    + '.hb363-mochila .gr button:hover{background:#334155;border-color:#60a5fa}.hb363-mochila .gr button:active{transform:scale(.96)}.hb363-mochila .gr .ic{font-size:20px;line-height:1;width:24px;height:24px;display:flex;align-items:center;justify-content:center}.hb363-mochila .gr .ic svg{width:22px;height:22px}'
    + '.hb365-ordem{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;padding:4px;border:1px dashed #334155;border-radius:8px;touch-action:none}.hb365-chip{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:7px;border:1px solid #334155;background:#1e293b;cursor:grab;font-size:18px;user-select:none}.hb365-chip svg{width:22px;height:22px}.hb365-chip.alvo{border-color:#fbbf24}.hb365-chip.arrasta{cursor:grabbing;opacity:.85;box-shadow:0 0 0 2px #60a5fa;z-index:2;position:relative}'
    + '.v3d-hotbar-slot.hb363-alvo{outline:2px dashed #fbbf24!important;outline-offset:2px}.hb363-troca{min-width:28px}.hb363-modo .v3d-hotbar-slot{animation:hb363p 1s infinite alternate}@keyframes hb363p{to{box-shadow:0 0 0 2px #fbbf24}}';
  (document.head || document.documentElement).appendChild(st);

  /* abas de borda: ocultar/mostrar cabeçalho e rodapé */
  function abas() {
    const S = window.Shell361, modo = cfg().abasBorda363 || 'todas',   /* [364ª] "Esses botões não devem ser exclusivos do 'Ver em 3D'. Devem aparecer em todas as telas do app" */ quer = S && modo !== 'nao' && (modo === 'todas' || em3D());
    const fs = document.fullscreenElement, pai = fs && fs !== document.documentElement ? fs : document.body;
    [['ab363-cab', 'cabecalho', '▴', '▾', 'cabeçalho'], ['ab363-rod', 'rodape', '▾', '▴', 'rodapé']].forEach(([id, k, mostrar, ocultar, nome]) => {
      let b = document.getElementById(id); if (!quer) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'ab363'; b.addEventListener('click', (e) => { e.stopPropagation(); const C = S.config(); S.definir({ [k]: !C[k] }); setTimeout(abas, 50); }); }
      if (b.parentElement !== pai) pai.appendChild(b);
      if (document.body.classList.contains('interagirTela-ativo') || document.body.classList.contains('tc368')) return;   /* [368ª] numa tela cheia (Fotos etc.) o texto/título é de js/telas-cheias-368.js */   /* [367ª] no Interagir o texto/título é de js/rodada-367-1.js (barras do 3D) */
      const oculto = !!S.config()[k], tx = oculto ? (k === 'cabecalho' ? '▾' : '▴') : (k === 'cabecalho' ? '▴' : '▾'), ti = (oculto ? 'Mostrar o ' : 'Ocultar o ') + nome + ' do app'; if (b.textContent !== tx) b.textContent = tx; if (b.title !== ti) b.title = ti;   /* [366ª] só se mudou */
    });
    const t = document.getElementById('sh361-btn'); if (t && t.parentElement !== pai) pai.appendChild(t);
  }

  /* ═════════ G) ⚡ Desempenho: resolução, melhor qualidade e aplicação imediata ═════════ */
  function desempenho() {
    const j = document.querySelector('.desemp354'); if (!j || j.querySelector('.res363') || j.classList.contains('desemp375')) return;   /* [375ª D] a seção 🖥️ Resolução agora faz parte da própria janela (js/desempenho-rapido-354.js) */
    const c = cfg(), cu = c.resolucaoCustom3D, modo = cu ? 'custom' : (c.resolucao3D || 'alta');
    const d = document.createElement('details'); d.className = 'res363'; d.open = true;
    d.innerHTML = '<summary><b>🖥️ Resolução</b> <span data-r363 style="font-size:12px;opacity:.8"></span></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">'
      + '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between"><span>Resolução de renderização</span><select data-r="modo"><option value="alta"' + (modo === 'alta' ? ' selected' : '') + '>Automática (nítido)</option><option value="media"' + (modo === 'media' ? ' selected' : '') + '>Automática (média)</option><option value="baixa"' + (modo === 'baixa' ? ' selected' : '') + '>Automática (mais FPS)</option><option value="custom"' + (modo === 'custom' ? ' selected' : '') + '>Personalizada…</option></select></label>'
      + '<label data-rc style="display:' + (modo === 'custom' ? 'flex' : 'none') + ';gap:6px;align-items:center;justify-content:space-between"><span>Tamanho (px)</span><span><input type="number" data-r="w" min="160" max="7680" step="10" value="' + (cu ? cu.w : 800) + '" style="width:70px"> × <input type="number" data-r="h" min="120" max="4320" step="10" value="' + (cu ? cu.h : 500) + '" style="width:70px"></span></label>'
      + '<label style="display:flex;gap:6px;align-items:center;justify-content:space-between" title="Quando a resolução adaptativa baixa a imagem sozinha, ela para aqui"><span>Mínima ao baixar sozinha</span><span><input type="number" data-r="mw" min="64" max="4000" step="10" value="' + (+c.resMinW363 || 500) + '" style="width:62px"> × <input type="number" data-r="mh" min="64" max="4000" step="10" value="' + (+c.resMinH363 || 300) + '" style="width:62px"></span></label>'
      + '<label style="display:flex;gap:6px;align-items:flex-start"><input type="checkbox" data-r="nada"' + (nadaMuda() ? ' checked' : '') + '> <span>⛔ Nada muda sozinho (sem campos adaptativos nem trocas de detalhe pela distância)</span></label>'
      + '<button type="button" class="btn sm" data-r="melhor" title="Tudo detalhado: texturas, sem low poly, sem LOD, resolução nítida, materiais completos — aplicado na hora (a cena é refeita)">✨ Melhor qualidade (tudo detalhado)</button></div>';
    const ref = j.querySelector('details'); if (ref && ref.parentNode) ref.parentNode.insertBefore(d, ref); else j.appendChild(d);
    const info = () => { const V = V3(), E = V && V._engine, el = d.querySelector('[data-r363]'); if (el && E) el.textContent = '— agora ' + (E._rtPixelW || '?') + ' × ' + (E._rtPixelH || '?') + ' px'; }; info(); const iv = setInterval(() => { if (!d.isConnected) { clearInterval(iv); return; } info(); }, 800);
    d.addEventListener('change', async (e) => {
      const r = e.target.dataset.r; if (!r) return; e.stopPropagation(); const M = MC(); if (!M) return;
      if (r === 'modo') { const v = e.target.value; d.querySelector('[data-rc]').style.display = v === 'custom' ? 'flex' : 'none'; if (v === 'custom') { const w = +d.querySelector('[data-r="w"]').value || 800, h = +d.querySelector('[data-r="h"]').value || 500; await M.set({ resolucaoCustom3D: { w, h, fit: 'caber' } }); } else await M.set({ resolucao3D: v, resolucaoCustom3D: null }); aplicarRes(); }
      else if (r === 'w' || r === 'h') { const w = Math.max(160, +d.querySelector('[data-r="w"]').value || 800), h = Math.max(120, +d.querySelector('[data-r="h"]').value || 500); await M.set({ resolucaoCustom3D: { w, h, fit: 'caber' } }); aplicarRes(); }
      else if (r === 'mw' || r === 'mh') await M.set({ resMinW363: Math.max(64, +d.querySelector('[data-r="mw"]').value || 500), resMinH363: Math.max(64, +d.querySelector('[data-r="mh"]').value || 300) });
      else if (r === 'nada') await M.set({ adaptTudoDesligado363: e.target.checked });
    });
    d.addEventListener('click', async (e) => { if (!e.target.closest('[data-r="melhor"]')) return; e.stopPropagation(); await melhorQualidade(); });
  }
  function aplicarRes() { try { const V = V3(), E = V && V._engine, c = cfg(); if (!E) return; if (E.setCustomRes3D) E.setCustomRes3D(c.resolucaoCustom3D || null); if (E._config) { E._config.resolucao3D = c.resolucao3D; E._config.resolucaoCustom3D = c.resolucaoCustom3D; } E._lastDpr = 0; E._lastW = -1; } catch (e) { /* ignora */ } }
  async function melhorQualidade() {
    const M = MC(); if (!M) return;
    await M.set({ lowPoly3D: false, semTexturas3D: false, materiaisSimples353: false, pixelRatio350: null, resolucao3D: 'alta', resolucaoCustom3D: null, adaptTudoDesligado363: true });
    try { if (window.GraphicsOptimizationConfig) await GraphicsOptimizationConfig.set({ ativo: false }); } catch (e) { /* ignora */ }
    try { if (window.Leve353 && Leve353.desligar) await Leve353.desligar(); } catch (e) { /* ignora */ }
    aplicarRes(); rebuild(); toast('✨ Melhor qualidade aplicada: a cena foi refeita com todos os detalhes.');
  }
  /* cartão aplicado na janela ⚡ Desempenho: a cena é refeita na hora (o que estava em caixa volta detalhado e vice-versa) */
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.desemp354 [data-cartao]')) setTimeout(() => { aplicarRes(); rebuild(); }, 700); }, true);

  /* ═════════ H) rodapé de 9 botões trocável (mochila) ═════════ */
  let MODO_TROCA = false;
  function recursos() {
    const V = V3(), out = [];
    try { (V._HOTBAR_SLOTS || []).forEach((sl) => out.push({ id: sl.tool || 'mirar', label: sl.label, icon: V._hotbarIcone ? V._hotbarIcone(sl) : sl.icon, grupo: 'Ferramentas' })); } catch (e) { /* ignora */ }
    /* [365ª, lote 9] "Deve aparecer como opções [...] alguma ferramenta para tirar blocos do mundo e os próprios tipos de blocos de construção" */
    try { const BN = window.BlocosNatureza346; if (BN && BN.MATS) { out.push({ id: 'escavar365', label: 'Tirar bloco (⛏️ Escavar)', icon: '⛏️', grupo: 'Blocos de construção' }); (BN.ORDEM || Object.keys(BN.MATS)).forEach((k) => { const M = BN.MATS[k]; if (M) out.push({ id: 'bloco:' + k, label: M.nome, icon: (window.RodapeBlocos365 && RodapeBlocos365.icone(k)) || M.ic, grupo: 'Blocos de construção' }); }); } } catch (e) { /* ignora */ }
    try { (typeof Icons !== 'undefined' ? Icons.mapObjectCatalog() : []).forEach((o) => out.push({ id: 'obj:' + o.key, label: o.label, icon: o.svg, grupo: 'Objetos do catálogo' })); } catch (e) { /* ignora */ }
    return out;
  }
  async function trocarSlot(idAntigo, idNovo) {
    const V = V3(); const bar = V && V._container && V._container.querySelector('#v3d-hotbar'); if (!bar) return;
    const atual = [...bar.querySelectorAll('.v3d-hotbar-slot')].map((b) => b.dataset.blid).filter(Boolean); const i = atual.indexOf(idAntigo); if (i < 0) return;
    const nova = atual.slice(); const j = nova.indexOf(idNovo); if (j >= 0) { nova[j] = idAntigo; } nova[i] = idNovo;
    const padroes = (V._HOTBAR_SLOTS || []).map((s) => s.tool || 'mirar');
    const est = { ordem: nova, ocultos: padroes.filter((id) => nova.indexOf(id) < 0), extras: nova.filter((id) => /^(obj:|bloco:|escavar365$)/.test(String(id))) };   /* [365ª] + blocos */
    try { await DB.setSetting('botoesLayout_view3dRodape', est); } catch (e) { /* ignora */ }
    if (V._hotbarLayout) V._hotbarLayout._carregado = false; try { V._renderHotbar(); } catch (e) { /* ignora */ }
    toast('🎒 Botão do rodapé trocado.');
  }
  function mochila(slot) {
    if (window.Ver3D367 && Ver3D367.abrir) { Ver3D367.abrir(slot); return; }   /* [367ª] janela nova: fica aberta até o ✕, várias trocas, adicionar/excluir/reposicionar */
    document.querySelectorAll('.hb363-mochila').forEach((x) => x.remove()); document.querySelectorAll('.hb363-alvo').forEach((x) => x.classList.remove('hb363-alvo'));
    const idAntigo = slot.dataset.blid; slot.classList.add('hb363-alvo');
    const L = recursos(), m = document.createElement('div'); m.className = 'hb363-mochila';
    const grupo = (g, q) => L.filter((x) => x.grupo === g && (!q || (x.label || '').toLowerCase().indexOf(q) >= 0)).map((x) => '<button type="button" data-hb="' + esc(x.id) + '" title="' + esc(x.label) + '"><span class="ic">' + (String(x.icon || '').trim().charAt(0) === '<' ? x.icon : esc(x.icon || '•')) + '</span>' + esc(x.label) + '</button>').join('');
    const pintar = (q) => { m.querySelector('[data-gr="f"]').innerHTML = grupo('Ferramentas', q); m.querySelector('[data-gr="b"]').innerHTML = grupo('Blocos de construção', q); m.querySelector('[data-gr="o"]').innerHTML = grupo('Objetos do catálogo', q); };
    m.innerHTML = '<div style="display:flex;gap:6px;align-items:center"><b style="flex:1">🎒 Trocar o botão do rodapé</b><button type="button" data-hbx style="background:#dc2626;color:#fff;border:0;border-radius:6px;padding:2px 8px;cursor:pointer">✕</button></div>'
      + '<input type="search" placeholder="Buscar…" data-hbq style="width:100%;margin-top:6px;padding:4px 8px;border-radius:6px;border:1px solid #334155;background:#111827;color:#e2e8f0">'
      /* [365ª, lote 9] "deve ser possível reposicionar entre eles com a sistemática de flip" — a ordem do rodapé, arrastável (animação FLIP) */
      + '<div style="font-size:11.5px;opacity:.7;margin-top:6px">Ordem do rodapé — arraste para reposicionar</div><div class="hb365-ordem" data-hbo></div>'
      + '<div style="font-size:11.5px;opacity:.7;margin-top:6px">Ferramentas</div><div class="gr" data-gr="f"></div><div style="font-size:11.5px;opacity:.7">Blocos de construção</div><div class="gr" data-gr="b"></div><div style="font-size:11.5px;opacity:.7">Objetos do catálogo</div><div class="gr" data-gr="o"></div>';
    document.body.appendChild(m); pintar(''); try { ordemFlip(m.querySelector('[data-hbo]'), idAntigo); } catch (e) { /* ignora */ }
    const r = slot.getBoundingClientRect(); m.style.left = Math.max(6, Math.min(window.innerWidth - m.offsetWidth - 6, r.left + r.width / 2 - m.offsetWidth / 2)) + 'px'; m.style.top = Math.max(6, r.top - m.offsetHeight - 8) + 'px';
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => m.addEventListener(t, (e) => e.stopPropagation()));
    const fechar = () => { m.remove(); slot.classList.remove('hb363-alvo'); };
    m.querySelector('[data-hbq]').addEventListener('input', (e) => pintar(String(e.target.value || '').toLowerCase()));
    m.addEventListener('click', (e) => { if (e.target.closest('[data-hbx]')) { fechar(); return; } const b = e.target.closest('[data-hb]'); if (!b) return; fechar(); trocarSlot(idAntigo, b.dataset.hb); });
    setTimeout(() => { const fora = (e) => { if (!m.contains(e.target)) { fechar(); document.removeEventListener('pointerdown', fora, true); } }; document.addEventListener('pointerdown', fora, true); }, 0);
    try { m.querySelector('[data-hbq]').focus(); } catch (e) { /* ignora */ }
  }
  document.addEventListener('contextmenu', (e) => { const s = e.target.closest && e.target.closest('#v3d-hotbar .v3d-hotbar-slot'); if (!s) return; e.preventDefault(); e.stopPropagation(); mochila(s); }, true);
  document.addEventListener('click', (e) => { if (!MODO_TROCA) return; const s = e.target.closest && e.target.closest('#v3d-hotbar .v3d-hotbar-slot'); if (!s) return; e.preventDefault(); e.stopImmediatePropagation(); MODO_TROCA = false; const bar = s.parentElement; if (bar) bar.classList.remove('hb363-modo'); mochila(s); }, true);
  /* [365ª, lote 9] faixa com os botões do rodapé na ordem atual: arrastar reordena com FLIP (First, Last, Invert, Play: mede antes, muda o
     DOM, desloca de volta com transform e anima até zero) e grava a ordem nova na hora */
  function ordemFlip(box, alvo) {
    const V = V3(), bar = V && V._container && V._container.querySelector('#v3d-hotbar'); if (!box || !bar) return;
    const slots = [...bar.querySelectorAll('.v3d-hotbar-slot')].filter((b) => b.dataset.blid && !b.classList.contains('hb363-troca'));
    box.innerHTML = slots.map((b) => '<span class="hb365-chip' + (b.dataset.blid === alvo ? ' alvo' : '') + '" data-id="' + esc(b.dataset.blid) + '" title="' + esc(b.title || b.textContent.trim()) + '">' + ((b.querySelector('.v3d-hotbar-icon') || {}).innerHTML || esc(b.textContent.trim().slice(0, 2))) + '</span>').join('');
    let arr = null;
    const flip = (fn) => { const ch = [...box.children], r0 = new Map(ch.map((c) => [c, c.getBoundingClientRect()])); fn(); ch.forEach((c) => { if (c === arr) return; const a = r0.get(c), b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return; c.style.transition = 'none'; c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; requestAnimationFrame(() => { c.style.transition = 'transform .18s ease'; c.style.transform = ''; }); }); };
    box.addEventListener('pointerdown', (e) => { const c = e.target.closest('.hb365-chip'); if (!c) return; e.preventDefault(); arr = c; c.classList.add('arrasta'); try { c.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    box.addEventListener('pointermove', (e) => {
      if (!arr) return; const sob = document.elementFromPoint(e.clientX, e.clientY), c = sob && sob.closest && sob.closest('.hb365-chip'); if (!c || c === arr || c.parentNode !== box) return;
      const r = c.getBoundingClientRect(), depois = e.clientX > r.left + r.width / 2; flip(() => box.insertBefore(arr, depois ? c.nextSibling : c));
    });
    const soltar = async () => {
      if (!arr) return; arr.classList.remove('arrasta'); arr = null;
      const nova = [...box.children].map((c) => c.dataset.id), padroes = (V._HOTBAR_SLOTS || []).map((x) => x.tool || 'mirar');
      const est = { ordem: nova, ocultos: padroes.filter((id) => nova.indexOf(id) < 0), extras: nova.filter((id) => /^(obj:|bloco:|escavar365$)/.test(String(id))) };
      try { await DB.setSetting('botoesLayout_view3dRodape', est); } catch (er) { /* ignora */ }
      if (V._hotbarLayout) V._hotbarLayout._carregado = false; try { V._renderHotbar(); } catch (er) { /* ignora */ }
    };
    box.addEventListener('pointerup', soltar); box.addEventListener('pointercancel', soltar);
  }
  /* [365ª, lote 9] "Toda vez que se clica em um botão do rodapé, o botão de troca (o mais à direita) fica desaparecendo e resurgindo. Deve ficar
     fixo." — o rodapé é refeito a cada clique (innerHTML) e o ⇄ só voltava no laço de 0,5 s; agora volta na mesma hora, dentro do _renderHotbar */
  function prenderTroca() { const V = V3(); if (!V || !V._renderHotbar || V._renderHotbar._hb365) return; const r0 = V._renderHotbar; V._renderHotbar = function () { const r = r0.apply(this, arguments); try { botaoTroca(); } catch (e) { /* ignora */ } return r; }; V._renderHotbar._hb365 = true; }
  function botaoTroca() {
    prenderTroca();
    const V = V3(), bar = V && V._container && V._container.querySelector('#v3d-hotbar'); if (!bar || bar.classList.contains('hidden') || bar.querySelector('.hb363-troca')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'v3d-hotbar-slot hb363-troca'; b.textContent = '⇄'; b.title = 'Trocar o que um botão do rodapé faz: clique aqui e depois no botão (no PC também dá com o botão direito no botão)';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); MODO_TROCA = !MODO_TROCA; bar.classList.toggle('hb363-modo', MODO_TROCA); if (MODO_TROCA) toast('🎒 Toque no botão do rodapé que vai ser trocado.', 'info'); }, true);
    bar.appendChild(b);
  }

  /* ═════════ I) dois lados só onde precisa ═════════ */
  const FECHADAS = /^(BoxGeometry|SphereGeometry|ExtrudeGeometry|IcosahedronGeometry|DodecahedronGeometry|OctahedronGeometry|TetrahedronGeometry|CapsuleGeometry|TorusGeometry|TorusKnotGeometry)$/;
  const FRENTE = new WeakMap(); let ultCena = null, ultN = -1, ultT = 0;
  function fechada(g) { if (!g) return false; if (FECHADAS.test(g.type)) return true; if (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') return !(g.parameters && g.parameters.openEnded); return false; }
  function faces() {
    if (cfg().facesDuplas363 === false || !em3D()) return; const V = V3(), E = V._engine, T = E.THREE; if (!E._group || !T) return;
    const IC = window.IndiceCena372, n = IC ? IC.versaoDe(E._group) : E._group.children.length, ag = performance.now(); if (E._group === ultCena && n === ultN && ag - ultT < (IC ? 60000 : 10000)) return; ultCena = E._group; ultN = n; ultT = ag;   /* [372ª] só repassa quando a estrutura da cena mudou */
    let trocas = 0; const t0 = performance.now();
    E._group.traverse((m) => {
      if (trocas > 4000 || performance.now() - t0 > 12) return;
      if (!m.isMesh || m.isInstancedMesh || m.userData.frente363 || !fechada(m.geometry)) return; const mt = m.material; if (!mt || Array.isArray(mt) || mt.side !== T.DoubleSide || mt.transparent) return;
      let f = FRENTE.get(mt); if (!f) { f = mt.clone(); f.side = T.FrontSide; f.userData = Object.assign({}, mt.userData, { frente363: true }); FRENTE.set(mt, f); }
      m.material = f; m.userData.frente363 = true; trocas++;
    });
    if (trocas && performance.now() - t0 > 12) ultT = 0;   /* não terminou: continua no próximo passo */
  }

  /* ═════════ [363ª D] 3D fora da tela não se reconstrói ═════════
   * Pedido: "Ao clicar em desconectar (tendo paredes unidas pelos vértices), na janela de propriedades do objeto Parede, acabou travando o app."
   * Achado: várias ações do 2D (desconectar/ligar paredes, parede-vinculos.js) chamam View3D._rebuildScene sempre que View3D._container
   * existe — mesmo com o 3D fechado. Com o 3D desmontado, essa reconstrução refaz a cena inteira à toa, no meio do clique.
   * Agora: se o contêiner do 3D não está na página, a reconstrução fica PENDENTE (diag 'rebuild3d-adiado363') e roda uma vez, quando o 3D
   * volta a aparecer. */
  let rebuildPend = false;
  function instalarRebuild() {
    const V = V3(); if (!V || !V._rebuildScene) return false; if (V._rebuildScene.__g363) return true;
    const orig = V._rebuildScene;
    const g = function () {
      const c = this._container;
      if (c && !c.isConnected) {
        if (!rebuildPend) { try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('rebuild3d-adiado363', { motivo: '3D fora da tela', pilha: String(new Error().stack || '').split('\n').slice(2, 6).map((l) => l.trim()).join(' | ').slice(0, 300) }); } catch (e) { /* ignora */ } }
        rebuildPend = true; return Promise.resolve();
      }
      rebuildPend = false; return orig.apply(this, arguments);
    };
    g.__g363 = true; V._rebuildScene = g; return true;
  }
  setInterval(() => { if (rebuildPend && em3D()) { rebuildPend = false; rebuild(); } }, 700);

  /* ═════════ laço ═════════ */
  let nI = 0; const ivI = setInterval(() => { const a = instalarPick(), b = instalarAdapt(), c = instalarRebuild(); if ((a && b && c) || ++nI > 400) clearInterval(ivI); }, 150);
  setInterval(() => { try { secaoConfig(); } catch (e) { /* ignora */ } try { abas(); } catch (e) { /* ignora */ } try { desempenho(); } catch (e) { /* ignora */ } try { document.querySelectorAll('.lod351').forEach(decorarLOD); } catch (e) { /* ignora */ } }, 600);
  setInterval(() => { try { tira(); } catch (e) { /* ignora */ } try { botaoTroca(); } catch (e) { /* ignora */ } try { faces(); } catch (e) { /* ignora */ } }, 500);
  window.Ver3D363 = { refinar, nadaMuda, piso, melhorQualidade, trocarSlot, mochila, faces, abas, tira, decorarLOD };
})();
