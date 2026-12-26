/* js/interacoes-375.js — [375ª K] PEGAR COM O E, MENU DO E E SCRIPTS NA SEÇÃO "🎛️ Interações" (window.Interacoes375)
 *
 * Pedido (verbatim): "deve ser simples definir se um determidado objeto pode ser pegado com a interação do E… na janela de propriedades, na seção
 * '🎛️ Interações'. Também deve ser simples a controlação do submenu de opções quando se pressiona o 'E' e se tem várias opções. Certifique-se de
 * que essa sistemática está vinculada com os scripts do app, podendo fazer executar um script, além das ações pré-definidas."
 *
 * CAUSA: "pode ir para a mão" era uma marca fixa do catálogo (mao: true) e a lista do E saía na ordem interna dos módulos; não havia onde mudar.
 * O QUE FAZ, na própria seção do painel (2D e 3D), sem abrir outra janela:
 *  • "Pode ser pegado com o E" (vale também para tipos que o catálogo não deixa pegar) e "Pode guardar outros objetos".
 *  • "Menu do E": as opções do objeto, com liga/desliga, nome e ordem; "sempre mostrar a lista". A primeira ligada é a que o E faz.
 *  • "📜 Executar um script com o E": cria a opção já com a ação de script (editor das interações).
 *  • "Usar em todos deste modelo": copia as escolhas para o modelo, neste mapa. O que o objeto define vale mais que o do modelo.
 * Dados: obj.pegar375, obj.conter375, obj.menuE375 = { ocultas: [chave], nomes: { 'chave§rótulo': novo }, ordem: [chave], sempre }, e no mapa
 * map.menuModelo375['tipo|modelo'] = { pegar, conter, menu }.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const I4 = () => window.Interacoes374, esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), cop = (x) => JSON.parse(JSON.stringify(x));
  const mapa = () => (I4() ? I4().mapas()[0] : null), doModelo = (o) => { const m = mapa(); return (m && m.menuModelo375 && I4() && m.menuModelo375[I4().chaveModelo(o)]) || {}; };
  /** true/false = definido no objeto ou no modelo; null = o que o catálogo disser */
  function pega(o) { if (o.pegar375 != null) return !!o.pegar375; const p = doModelo(o).pegar; return p == null ? null : !!p; }
  const pegaCatalogo = (o) => !!(window.MaoItens && MaoItens.ehItem(o.tipo));
  function menu(o) { return Object.assign({ ocultas: [], nomes: {}, ordem: [], sempre: false }, doModelo(o).menu || {}, o.menuE375 || {}); }
  const chave = (r, m) => { const mv = r.id === 'movel' && m && m.movel && m.movel.userData.odMovel; return r.id + (mv ? '|' + mv.chave : ''); };
  function arrumar(L, c) { if (!c.ordem.length) return L; const p = (k) => { const i = c.ordem.indexOf(k); return i < 0 ? 999 : i; }; return L.map((x, i) => [x, i]).sort((a, b) => p(a[0].k375) - p(b[0].k375) || a[1] - b[1]).map((x) => x[0]); }
  const VISTAS = {};   /* o que já apareceu para cada modelo nesta sessão */
  function filtro(out, m) {
    const o = m && m.obj; if (!o || !out.length || !I4()) return out; out.forEach((r) => { r.k375 = chave(r, m); }); const V = VISTAS[I4().chaveModelo(o)] = VISTAS[I4().chaveModelo(o)] || {}; out.forEach((r) => { V[r.k375] = r.rotulo; });
    if (!o.menuE375 && !doModelo(o).menu) return out; const c = menu(o); let L = out.filter((r) => c.ocultas.indexOf(r.k375) < 0); L.forEach((r) => { const n = c.nomes[r.k375 + '§' + r.rotulo]; if (n) r.rotulo = n; }); L = arrumar(L, c); if (c.sempre && L[0]) L[0].lista375 = true; return L;
  }
  (function liga(n) { const I = window.Interacao; if (!I || !I.registrar || !I4()) { if (n < 300) setTimeout(() => liga(n + 1), 200); return; } I.filtro375 = filtro; })(0);
  /** opções que o objeto oferece: pergunta a cada interação como se cada parte dele estivesse na mira (nada é executado) */
  function sondar(o) {
    const V = window.View3D, E = V && V._running && V._engine, L = [], vis = new Set(), g = E && I4() ? I4().grupoDe(o) : null, I = window.Interacao; if (!g || !I) return L; const alvos = [{ malha: null, parte: null, movel: null }], ja = new Set();
    g.traverse((x) => { let p = null, mv = null; for (let q = x; q && q !== g.parent; q = q.parent) { if (!p && q.userData.parte) p = q.userData.parte; if (!mv && q.userData.odMovel) mv = q; } if (!alvos[0].malha && x.isMesh) alvos[0].malha = x; const k = (p || '') + '|' + (mv ? mv.uuid : ''); if (x.isMesh && !ja.has(k) && ja.size < 60) { ja.add(k); alvos.push({ malha: x, parte: p, movel: mv }); } });
    if (!alvos[0].malha) return L; const T = E.THREE; alvos.forEach((a) => { const m = Object.assign({ ponto: a.malha.getWorldPosition(new T.Vector3()), dist: 0.8, obj: V._map.objects.find((x) => x.id === o.id) || o, raiz: g }, a); (I.handlers || []).forEach((h) => { if (/^(rede-ligar-cabo|script-interagir-361)$/.test(h.id)) return; let r = null; try { r = h.alvo(m, V); } catch (e) { r = null; } if (!r) return; const k = chave({ id: h.id }, m); if (vis.has(k)) return; vis.add(k); L.push({ k375: k, rotulo: r.rotulo }); }); }); return L;
  }
  function opcoes(o) { const L = sondar(o), v = I4() ? VISTAS[I4().chaveModelo(o)] || {} : {}; Object.keys(v).forEach((k) => { if (!L.some((x) => x.k375 === k)) L.push({ k375: k, rotulo: v[k] }); }); return arrumar(L, menu(o)); }
  function gravarModelo(o, p) { I4().mapas().forEach((m) => { m.menuModelo375 = m.menuModelo375 || {}; m.menuModelo375[I4().chaveModelo(o)] = cop(p); }); I4().salvarMapa(mapa()); }
  function painel(sec, obj) {
    let box = sec.querySelector('.int375'); if (!box) { box = document.createElement('div'); box.className = 'int375'; sec.insertBefore(box, sec.children[1] || null); } const o = I4().objPorId(obj.id) || obj, c = menu(o), pg = pega(o), pode = pg == null ? pegaCatalogo(o) : pg, L = opcoes(o), ct = o.conter375 || doModelo(o).conter || {}, proprio = window.Conter375 && Conter375.defDe({ tipo: o.tipo });
    const ck = (k, on, t, ti) => '<label style="display:flex;gap:7px;align-items:center;margin:4px 0;cursor:pointer" title="' + ti + '"><input type="checkbox" style="width:auto" data-i5="' + k + '"' + (on ? ' checked' : '') + '><span>' + t + '</span></label>';
    const rep = L.map((r) => r.rotulo); box.innerHTML = ck('pegar', pode, '🖐 Pode ser pegado com o E', 'Com a mira no objeto, o E o leva para a mão; E de novo deixa onde você mirar') + (window.Conter375 ? (proprio ? '<div style="font-size:12px;opacity:.75;margin:4px 0">📥 Este objeto já guarda outros objetos.</div>' : ck('conter', ct.on, '📥 Pode guardar outros objetos', 'O E passa a mostrar o que está dentro; com um objeto na mão, dá para guardá-lo aqui')) : '')
      + '<div style="font-weight:600;margin:8px 0 2px">Menu do E</div>' + (L.length ? L.map((r, i) => { const on = c.ocultas.indexOf(r.k375) < 0; return '<div style="display:flex;gap:4px;align-items:center;margin:3px 0' + (on ? '' : ';opacity:.5') + '"><input type="checkbox" style="width:auto" data-i5on="' + i + '"' + (on ? ' checked' : '') + ' title="Aparece no menu">' + (rep.indexOf(r.rotulo) !== rep.lastIndexOf(r.rotulo) ? '<small style="opacity:.7;min-width:1.4em">' + ((/:(\d+)$/.exec(r.k375) || [0, i])[1] * 1 + 1) + 'ª</small>' : '') + '<input type="text" data-i5nome="' + i + '" value="' + esc(c.nomes[r.k375 + '§' + r.rotulo] || r.rotulo) + '" title="' + esc((r.k375.split('|')[1] ? 'Parte: ' + r.k375.split('|')[1].replace(/:(\d+)$/, (x, n) => ' ' + (+n + 1)) + '. ' : '') + 'Texto no menu (apague para voltar ao original)') + '" style="flex:1;min-width:0"><button type="button" class="btn sm secondary" data-i5mv="' + i + ',-1" title="Subir (a primeira é a que o E faz)"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn sm secondary" data-i5mv="' + i + ',1" title="Descer"' + (i < L.length - 1 ? '' : ' disabled') + '>↓</button></div>'; }).join('') + ck('sempre', c.sempre, 'Mostrar a lista mesmo com uma opção só', 'Desligado: com uma opção só, o E faz direto') : '<div style="font-size:12px;opacity:.75">' + (window.View3D && View3D._running ? 'Este objeto não tem opções próprias no E. Crie uma abaixo.' : 'As opções próprias do objeto aparecem aqui com o Ver em 3D aberto.') + '</div>')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button type="button" class="btn sm" data-i5script>📜 Executar um script com o E…</button><button type="button" class="btn sm secondary" data-i5mod title="As escolhas acima passam a valer para todos os objetos deste modelo neste mapa">🧩 Usar em todos deste modelo</button>' + (o.menuE375 || o.pegar375 != null ? '<button type="button" class="btn sm secondary" data-i5zero title="Volta às opções do modelo ou do catálogo">↺ Padrão</button>' : '') + '</div>';
    const grava = (p) => { Object.keys(p).forEach((k) => { if (p[k] === undefined) { I4().mapas().forEach((m) => { const x = (m.objects || []).find((y) => y.id === o.id); if (x) delete x[k]; }); delete o[k]; delete obj[k]; delete p[k]; } }); I4().gravarObj(o, p); Object.assign(obj, p); painel(sec, obj); }, gm = (f) => { const n = cop(menu(o)); f(n); grava({ menuE375: n }); };
    if (box._on) box.removeEventListener('change', box._on); if (box._ck) box.removeEventListener('click', box._ck);
    box._on = (e) => { const t = e.target, d = t.dataset; if (d.i5 === 'pegar') grava({ pegar375: t.checked }); else if (d.i5 === 'conter') grava({ conter375: Object.assign({ cap: 20 }, ct, { on: t.checked }) }); else if (d.i5 === 'sempre') gm((n) => { n.sempre = t.checked; }); else if (d.i5on) { const k = L[+d.i5on].k375; gm((n) => { n.ocultas = n.ocultas.filter((x) => x !== k); if (!t.checked) n.ocultas.push(k); }); } else if (d.i5nome) { const q = L[+d.i5nome].rotulo, r = L[+d.i5nome].k375 + '§' + q; gm((n) => { const v = t.value.trim(); if (!v || v === q) delete n.nomes[r]; else n.nomes[r] = v; }); } };
    box._ck = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.i5mv) { const [i, s] = d.i5mv.split(',').map(Number), q = L.map((x) => x.k375), j = i + s; if (j < 0 || j >= q.length) return; [q[i], q[j]] = [q[j], q[i]]; gm((n) => { n.ordem = q; }); }
      else if ('i5script' in d) { const f = Object.assign({ regras: [], doModelo: 'somar' }, cop(o.interacoes374 || {})); f.regras.push({ id: 'r' + Math.random().toString(36).slice(2, 8), rotulo: 'executar o script', gatilho: 'E', acoes: [{ tipo: 'script', origem: 'escrito aqui', codigo: '' }] }); I4().gravarObj(o, { interacoes374: f }); obj.interacoes374 = f; I4().abrir(o, 'objeto', f.regras.length - 1); }
      else if ('i5mod' in d) { gravarModelo(o, { pegar: pode, conter: ct.on ? ct : undefined, menu: menu(o) }); try { Utils.toast('🧩 Vale para todos deste modelo neste mapa.'); } catch (x) { /* ignora */ } painel(sec, obj); } else if ('i5zero' in d) grava({ menuE375: undefined, pegar375: undefined }); };
    box.addEventListener('change', box._on); box.addEventListener('click', box._ck);
  }
  window.Interacoes375 = { pega, menu, filtro, sondar, opcoes, painel, doModelo };
})();
