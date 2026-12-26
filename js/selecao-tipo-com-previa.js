/* js/selecao-tipo-com-previa.js — [333ª] lista de Tipo / Modelo com o RENDER de cada opção ao passar o cursor (window.SelecaoTipoPrevia333).
 *
 * Pedido (verbatim): "Nos campos em que é possível selecionar um outro tipo ou modelo do objeto, ao colocar o cursor em cima de uma das
 * opções, deve aparecer o render daquele tipo ou modelo, assim como aparece na janela 'Ferramentas', em 'Objetos', quando está selecionado
 * um objeto e se coloca o cursor do mouse em cima."
 *
 * A lista nativa do <select> é desenhada pelo sistema operacional e não avisa a página quando o cursor passa sobre uma opção. Por isso,
 * nos campos abaixo, o clique do MOUSE abre uma lista da própria página (mesmas opções, mesma ordem, a escolhida marcada); ao passar o
 * cursor numa opção aparece, ao lado, o render 3D dela (360 × 240, o mesmo estúdio e enquadramento da prévia da janela Objetos):
 *   • Porta › Tipo (#porta-tipo) e Janela › Tipo (#janela-tipo) — a peça solta no estúdio, fechada, com as medidas do tipo;
 *   • Objeto › Modelo (#obj-od-modelo) e a barra "Modelo" da ferramenta Objetos (#toolctx-od-modelo) — o objeto com aquele modelo.
 * Escolher na lista grava pelo MESMO caminho do <select> (evento change). Teclado e toque continuam com a lista nativa (Tab, setas,
 * Alt+↓). As imagens ficam guardadas (memória + IndexedDB 'catalogo-previas-tipos', a chave inclui a versão do app): da 2ª vez é na hora;
 * enquanto a lista está aberta, as 2 opções seguintes à do cursor são preparadas quando o computador está livre.
 * JavaScript global puro; sem dependências; funciona em file:///.
 */
(function () {
  'use strict';
  const ALVOS = '#porta-tipo, #janela-tipo, #obj-od-modelo, #toolctx-od-modelo, #obj-padrao, #f281-baixo, #f284-lados';
  /* [375ª D] "na seção 'Desenho de referência', para cada opção, deve apresentar um render de exemplo, assim como o campo Tipo […]. Deve ser para
     aquele tipo de objeto com a textura aplicada nele." — uma cópia do piso/teto do painel (mesma cor, espessura, bordas e configuração do
     desenho; no máximo 3 × 3 m, para a textura aparecer) com a opção aplicada: em cima, embaixo (vista de baixo) ou nas laterais. */
  const TEXT375 = { 'obj-padrao': 'padrao', 'f281-baixo': 'padraoBaixo', 'f284-lados': 'padraoLados' };
  const semCopia = /^(id|x|y|angulo|elevacao|layerId|grupo|grupoId|assado|fusaoId|visibility|historico|pisoPoligono|recortes|furos|nome|_.*)$/;
  function alvoTextura375(sel, v) {
    const pn = sel.closest('.map2d-props-panel, .map-panel, [data-entity-id]'), id = pn && pn.dataset && pn.dataset.entityId; let o = null;
    for (const m of [window.MapView && MapView._map, window.View3D && View3D._map].filter(Boolean)) { o = (m.objects || []).find((x) => x && String(x.id) === String(id)); if (o) break; } if (!o) return null;
    const c = {}; Object.keys(o).forEach((k) => { if (semCopia.test(k)) return; try { c[k] = o[k] && typeof o[k] === 'object' ? JSON.parse(JSON.stringify(o[k])) : o[k]; } catch (e) { /* ignora */ } });
    c.largura = Math.min(+o.largura || 3, 3); c.profundidade = Math.min(+o.profundidade || 3, 3); c[TEXT375[sel.id]] = v; if (sel.id === 'obj-padrao') c.acabamento = v === 'lajota60' ? 'lajota' : 'liso';
    const teto = /^teto/.test(o.tipo), baixo = sel.id === 'f281-baixo' || (teto && sel.id === 'obj-padrao'); if (baixo) c.elevacao = 12; if (sel.id === 'f284-lados') { c.largura = Math.min(c.largura, 1); c.profundidade = Math.min(c.profundidade, 0.8); }
    let h = 0; const s = JSON.stringify(c); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return { chave: 'tex|' + o.tipo + '|' + sel.id + '|' + v + '|' + h + '|' + versao(), tipo: o.tipo, op: { campos: c, vista: 'tres_quartos', dir: baixo ? [0.6, -0.75, 0.9] : sel.id === 'f284-lados' ? [0.7, 0.22, 1] : [0.5, 1, 0.8] } };
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const versao = () => (window.Utils && Utils.APP_VERSION) || '';

  /** o que fotografar para a opção `v` do <select> `sel` → { chave, tipo, op } ou null (sem render: Personalizado etc.) */
  function alvoDe(sel, v) {
    if (TEXT375[sel.id]) return alvoTextura375(sel, v);
    if (!v || v.indexOf('__') === 0 || /personaliz/i.test(v)) return null;
    if (sel.id === 'porta-tipo' || sel.id === 'janela-tipo') {
      const kind = sel.id === 'porta-tipo' ? 'porta' : 'janela', TT = kind === 'porta' ? window.DOOR_TYPES : window.WINDOW_TYPES;
      if (!TT || !TT[v]) return null;
      return { chave: kind + '|' + v + '|' + versao(), tipo: null, op: { peca: { kind, tipo: v }, vista: 'tres_quartos' } };
    }
    let tipo = null;
    if (sel.id === 'toolctx-od-modelo') tipo = window.MapView && MapView._objectStampType;
    else {
      const pn = sel.closest('.map2d-props-panel, .map-panel, [data-entity-id]'), id = pn && pn.dataset && pn.dataset.entityId;
      const listas = [window.MapView && MapView._map, window.View3D && View3D._map].filter(Boolean);
      for (const m of listas) { const o = (m.objects || []).find((x) => x && String(x.id) === String(id)); if (o) { tipo = o.tipo; break; } }
    }
    const D = tipo && window.ObjDet && ObjDet.REG && ObjDet.REG[tipo];
    if (!D || !D.modelos || !D.modelos[v]) return null;
    return { chave: 'obj|' + tipo + '|' + v + '|' + versao(), tipo, op: { modelo: v, vista: 'tres_quartos' } };
  }

  /* ─────────── cache: memória + IndexedDB ─────────── */
  const MEM = new Map();
  let dbP = null;
  function db() { if (dbP) return dbP; dbP = new Promise((res) => { try { const r = indexedDB.open('catalogo-previas-tipos', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('p'); } catch (e) { /* ignora */ } }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); return dbP; }
  async function ler(k) { if (MEM.has(k)) return MEM.get(k); const d = await db(); if (!d) return null; return new Promise((res) => { try { const q = d.transaction('p', 'readonly').objectStore('p').get(k); q.onsuccess = () => { const v = q.result || null; if (v) MEM.set(k, v); res(v); }; q.onerror = () => res(null); } catch (e) { res(null); } }); }
  async function gravar(k, v) { MEM.set(k, v); if (MEM.size > 300) MEM.delete(MEM.keys().next().value); const d = await db(); if (!d) return; try { d.transaction('p', 'readwrite').objectStore('p').put(v, k); } catch (e) { /* cota cheia: fica só na memória */ } }

  /* ─────────── estúdio 3D (um só, reaproveitado; solto 20 s depois do último uso) e fila de fotos ─────────── */
  let est = null, estP = null, tSoltar = 0, fila = Promise.resolve();
  function estudio() { clearTimeout(tSoltar); if (est) return Promise.resolve(est); if (!estP) estP = ObjDocs._criarEstudio(360, 240, { chaoDoMapa: true }).then((e) => { est = e; estP = null; return e; }, (er) => { estP = null; throw er; }); return estP; }
  function soltarDepois() { clearTimeout(tSoltar); tSoltar = setTimeout(() => { if (est) { try { est.dispose(); } catch (e) { /* ignora */ } est = null; } }, 20000); }
  const emAndamento = new Map();
  function render(a) {
    if (emAndamento.has(a.chave)) return emAndamento.get(a.chave);
    const p = (async () => {
      const ja = await ler(a.chave); if (ja) return ja;
      if (!window.ObjDocs || !ObjDocs._criarEstudio || !ObjDocs._foto) return null;
      const r = fila.then(async () => { const e = await estudio(); try { return await ObjDocs._foto(e, a.tipo, a.op); } finally { soltarDepois(); } });
      fila = r.catch(() => null);
      let url = null; try { url = await r; } catch (e) { url = null; }
      if (url) gravar(a.chave, url);
      return url;
    })();
    emAndamento.set(a.chave, p); p.finally(() => emAndamento.delete(a.chave));
    return p;
  }

  /* ─────────── lista própria + cartão da prévia ─────────── */
  /* [334ª] "Sobre selecionar o tipo/modelo do objeto na janela de propriedades de cada objeto, além do traço de destaque à esquerda, deve ter um
     destaque suave de preenchimento de fundo na opção selecionada." — .stp333-op.sel ganhou um fundo azul suave */
  function css() {
    if (document.getElementById('stp333-css')) return; const st = document.createElement('style'); st.id = 'stp333-css';
    st.textContent = '.stp333-lista{position:fixed;z-index:100001;background:var(--bg-elev,#1b2230);color:var(--text,#e2e8f0);border:1px solid var(--border,#3a4250);border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.5);overflow:auto;padding:4px 0;font:13px system-ui,sans-serif}'
      + '.stp333-op{padding:5px 10px;cursor:pointer;white-space:normal;line-height:1.3}.stp333-op:hover,.stp333-op.foco{background:rgba(96,165,250,.22)}.stp333-op.sel{font-weight:700;box-shadow:inset 3px 0 0 #60a5fa;background:rgba(96,165,250,.13)}.stp333-op.sel:hover,.stp333-op.sel.foco{background:rgba(96,165,250,.28)}.stp333-op.off{opacity:.45;cursor:default}'
      + '.stp333-previa{position:fixed;z-index:100002;width:360px;border-radius:10px;overflow:hidden;background:#0f172a;border:1px solid rgba(255,255,255,.25);box-shadow:0 10px 30px rgba(0,0,0,.55);pointer-events:none;color:#e2e8f0;font:12px system-ui}'
      + '.stp333-previa .img{width:360px;height:240px;display:flex;align-items:center;justify-content:center;background:linear-gradient(#7ea7dd,#1c2c4a 55%,#16223a);color:#cfe0ff}.stp333-previa .img img{width:100%;height:100%;object-fit:cover;display:block}'
      + '.stp333-previa .leg{padding:5px 8px;line-height:1.3}';
    document.head.appendChild(st);
  }
  let aberta = null;   /* { sel, lista, previa, pedido } */
  function fechar() { if (!aberta) return; const a = aberta; aberta = null; a.lista.remove(); if (a.previa) a.previa.remove(); document.removeEventListener('pointerdown', a.fora, true); document.removeEventListener('keydown', a.tecla, true); window.removeEventListener('resize', fechar); window.removeEventListener('blur', fechar); }
  function mostrarPrevia(sel, item) {
    if (!aberta) return; const v = item.dataset.v, alvo = alvoDe(sel, v), a = aberta;
    if (!alvo) { if (a.previa) { a.previa.remove(); a.previa = null; } return; }
    if (!a.previa) { a.previa = document.createElement('div'); a.previa.className = 'stp333-previa'; document.body.appendChild(a.previa); }
    const rl = a.lista.getBoundingClientRect(), ri = item.getBoundingClientRect(), W = 360, H = 266;
    const x = rl.right + 10 + W > window.innerWidth ? Math.max(6, rl.left - W - 10) : rl.right + 10, y = Math.max(6, Math.min(window.innerHeight - H - 6, ri.top + ri.height / 2 - H / 2));
    a.previa.style.left = x + 'px'; a.previa.style.top = y + 'px';
    const leg = '<div class="leg"><b>' + esc(item.textContent) + '</b></div>', meu = ++a.pedido, mem = MEM.get(alvo.chave);
    if (mem) { a.previa.innerHTML = '<div class="img"><img alt="" src="' + mem + '"></div>' + leg; prepararVizinhos(sel, item); return; }
    a.previa.innerHTML = '<div class="img">⏳ preparando o render…</div>' + leg;
    render(alvo).then((url) => { if (!aberta || aberta !== a || meu !== a.pedido || !a.previa) return; const box = a.previa.querySelector('.img'); if (box) box.innerHTML = url ? '<img alt="" src="' + url + '">' : 'sem imagem 3D'; prepararVizinhos(sel, item); });
  }
  function prepararVizinhos(sel, item) {
    const ric = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    ric(() => { let b = item; for (let i = 0; i < 2; i++) { b = b && b.nextElementSibling; if (!b || !aberta) return; const al = alvoDe(sel, b.dataset.v); if (al && !MEM.has(al.chave)) render(al); } });
  }
  function abrir(sel) {
    fechar(); css();
    const r = sel.getBoundingClientRect(), lista = document.createElement('div'); lista.className = 'stp333-lista';
    lista.setAttribute('role', 'listbox');
    Array.from(sel.options).forEach((o) => {
      if (o.hidden) return; const d = document.createElement('div'); d.className = 'stp333-op' + (o.selected ? ' sel' : '') + (o.disabled ? ' off' : ''); d.dataset.v = o.value; d.textContent = o.textContent; d.setAttribute('role', 'option'); lista.appendChild(d);
    });
    document.body.appendChild(lista);
    const largura = Math.max(r.width, 300), abaixo = window.innerHeight - r.bottom - 8, acima = r.top - 8, altMax = Math.max(140, Math.min(window.innerHeight * 0.6, Math.max(abaixo, acima)));
    lista.style.width = Math.min(largura, window.innerWidth - 12) + 'px'; lista.style.maxHeight = altMax + 'px';
    lista.style.left = Math.max(6, Math.min(r.left, window.innerWidth - Math.min(largura, window.innerWidth - 12) - 6)) + 'px';
    const h = Math.min(lista.scrollHeight, altMax);
    lista.style.top = (abaixo >= h || abaixo >= acima ? r.bottom + 2 : Math.max(6, r.top - 2 - h)) + 'px';
    const s = lista.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
    const a = aberta = { sel, lista, previa: null, pedido: 0 };
    lista.addEventListener('pointerover', (e) => { const it = e.target.closest && e.target.closest('.stp333-op'); if (!it || it.classList.contains('off')) return; lista.querySelectorAll('.foco').forEach((x) => x.classList.remove('foco')); it.classList.add('foco'); mostrarPrevia(sel, it); });
    lista.addEventListener('pointerleave', () => { if (a.previa) { a.previa.remove(); a.previa = null; } a.pedido++; });
    const escolher = (it) => { if (!it || it.classList.contains('off')) return; const v = it.dataset.v; fechar(); if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } try { sel.focus({ preventScroll: true }); } catch (e) { /* ignora */ } };
    lista.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });
    lista.addEventListener('click', (e) => { e.stopPropagation(); escolher(e.target.closest && e.target.closest('.stp333-op')); });
    /* rolando a lista: a prévia some e volta (para a opção que ficou sob o cursor) quando a rolagem para */
    let px = -1, py = -1, tRol = 0; lista.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
    lista.addEventListener('scroll', () => { if (a.previa) { a.previa.remove(); a.previa = null; } a.pedido++; clearTimeout(tRol); tRol = setTimeout(() => { if (aberta !== a || px < 0) return; const el = document.elementFromPoint(px, py), it = el && el.closest && el.closest('.stp333-op'); if (it && lista.contains(it) && !it.classList.contains('off')) { lista.querySelectorAll('.foco').forEach((x) => x.classList.remove('foco')); it.classList.add('foco'); mostrarPrevia(sel, it); } }, 160); }, { passive: true });
    a.fora = (e) => { if (!lista.contains(e.target)) { if (e.target === sel || sel.contains(e.target)) fechouNoCampo = { sel, t: performance.now() }; fechar(); } };
    a.tecla = (e) => {
      const its = Array.from(lista.querySelectorAll('.stp333-op:not(.off)')), i = its.findIndex((x) => x.classList.contains('foco'));
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const n = its[Math.max(0, Math.min(its.length - 1, (i < 0 ? its.findIndex((x) => x.classList.contains('sel')) : i) + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) { its.forEach((x) => x.classList.remove('foco')); n.classList.add('foco'); n.scrollIntoView({ block: 'nearest' }); mostrarPrevia(sel, n); } return; }
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); escolher(its[i]); }
    };
    setTimeout(() => { if (aberta !== a) return; document.addEventListener('pointerdown', a.fora, true); document.addEventListener('keydown', a.tecla, true); window.addEventListener('resize', fechar); window.addEventListener('blur', fechar); }, 0);
  }

  /* o clique do MOUSE nos campos-alvo abre a lista própria (o toque e o teclado seguem com a lista nativa) */
  let tipoPonteiro = 'mouse', fechouNoCampo = null;   /* clicar de novo no campo com a lista aberta só fecha a lista */
  window.addEventListener('pointerdown', (e) => { tipoPonteiro = e.pointerType || 'mouse'; }, true);
  window.addEventListener('mousedown', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel || e.button !== 0 || tipoPonteiro !== 'mouse' || sel.disabled || !sel.matches(ALVOS)) return;
    e.preventDefault();
    if (fechouNoCampo && fechouNoCampo.sel === sel && performance.now() - fechouNoCampo.t < 500) { fechouNoCampo = null; return; }
    if (aberta && aberta.sel === sel) { fechar(); return; }
    try { sel.focus({ preventScroll: true }); } catch (er) { /* ignora */ }
    abrir(sel);
  }, true);
  /* a janela de propriedades refeita (refresh) tira o <select> da página: a lista some junto */
  setInterval(() => { if (aberta && !aberta.sel.isConnected) fechar(); }, 400);

  window.SelecaoTipoPrevia333 = { abrir, fechar, alvoDe, render, ALVOS, get aberta() { return aberta; } };
})();
