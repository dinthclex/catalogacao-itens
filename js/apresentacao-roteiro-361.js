/* js/apresentacao-roteiro-361.js — [361ª, lote J] SUBMODO "ROTEIRO" DA APRESENTAÇÃO DOS OBJETOS: mostra, uma coisa de cada vez e com título, tudo o
 * que dá para fazer com o objeto; roteiro gerado por uma VARREDURA ("crawler") de cada tipo, acessível, ditado e editável (window.Roteiro361).
 *
 * Pedido (verbatim): "Sobre o modo 'Apresentação' dos objetos [...] deve ter um submodo de apresentação para ir mostrando tudo que é possível
 * fazer com aquele objeto. Ir trocando as configurações (podendo mostrar a janela de configurações sendo ativada com destaques também, de forma
 * opcional, por padrão desativado) e exibindo, no objeto, tudo que pode ser modificado, configurado nele. Dimensões (aumentando e diminuindo
 * [...]), rotações (rotacionar para um lado e, depois, para o outro [...]), presença ou não de partes/peças, variação de texturas [...]. Cada
 * coisa a seu tempo [...]. Os títulos devem ir aparecendo [...] ('aumentar ou diminuir a largura'). Cada objeto com a sua especificidade:
 * televisão, escada, pilar. Para objetos com várias partes, montar tudo, desmontar tudo, em uma vista de explosão [...] e implosão [...]. E,
 * também, uma peça por vez. Pesquise como esse tipo de sistemática pode ser implementada [...] faça uma varredura em todos os objetos [...]
 * faça um 'crawler' para verificar novas funcionalidades e objetos ainda não cadastrados e sem scripts de apresentação ou incompletos. [...] O
 * script de apresentação deve poder ser acessado e ditado. Tendo um botão para voltar ao que era"
 *
 * COMO FUNCIONA
 *  • GERADOR (o "crawler" de cada objeto): ao abrir o roteiro, o objeto montado no estúdio é inspecionado — medidas do modelo, variações (modelos
 *    do tipo e da família), partes móveis (gavetas/portas/tampas do ObjDet), partes que giram, peças (malhas e subconjuntos), se aceita os
 *    materiais da biblioteca, e as configurações próprias cadastradas para o tipo (Roteiro361.registrar) — e vira uma lista de PASSOS:
 *    apresentação → largura ↔ → profundidade ↔ → altura ↔ → girar para um lado e para o outro → cada variação → cada configuração própria
 *    (ligar, transparente, vento, floração…) → abrir/fechar cada parte móvel → girar as peças giratórias → texturas/materiais → VISTA EXPLODIDA
 *    (desmontar tudo) e IMPLOSÃO (montar tudo) → uma peça por vez → de volta ao original. Cada passo tem título na tela, texto falado e duração.
 *  • TOCADOR: ▶/⏸, ⏮/⏭, velocidade; "📜 Roteiro" mostra a lista (liga/desliga passos, ir a um passo, copiar o roteiro em texto/JSON); "🔊 Ditar"
 *    lê o roteiro inteiro; "Destacar a janela de configurações" (DESLIGADO por padrão) mostra uma janela de propriedades com o campo em uso
 *    em destaque e o valor mudando; "↩ Voltar ao que era" para e devolve o objeto ao modelo, medidas, cores e pose de antes.
 *  • VARREDURA GERAL (🕷): percorre todos os tipos do catálogo e mostra quantos modelos/opções cada um tem, quais têm configurações próprias sem
 *    passo cadastrado no roteiro (incompletos) e quais são novos desde a última varredura (guardada neste navegador).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2), vaiVolta = (u) => Math.sin(u * Math.PI);
  const AP = () => window.ApresentacaoModelos;
  /* configurações próprias por tipo: [{ rot, campos, falar }] — usadas como passos (o objeto é remontado com esses campos) */
  const CAMPOS = {};
  function registrar(tipo, lista) { CAMPOS[tipo] = (CAMPOS[tipo] || []).concat(lista); }
  registrar('motor361', [{ rot: 'Ligar o motor', campos: { ligado361: true }, falar: 'Ligado: o eixo e a ventoinha giram.' }]);
  registrar('redutor361', [{ rot: 'Carcaça transparente: as engrenagens à vista', campos: { transp361: true } }]);
  registrar('forma361', [{ rot: 'Acabamento antiaderente', campos: { acab361: 'antiaderente' } }, { rot: 'Vidro refratário', campos: { acab361: 'vidro' } }, { rot: 'Silicone', campos: { acab361: 'silicone' } }]);
  registrar('cortina-leve361', [{ rot: 'Vento forte', campos: { vento361: 1 } }]);
  registrar('arvore-madeira361', [{ rot: 'Sem flores / com flores', campos: { floracao361: false } }]);
  registrar('peca-madeira361', [{ rot: 'Espécie: ipê', campos: { especie361: 'ipe' } }, { rot: 'Espécie: carvalho', campos: { especie361: 'carvalho' } }, { rot: 'Espécie: MDF', campos: { especie361: 'mdf' } }]);
  registrar('varal361', [{ rot: 'Varal vazio', campos: { roupas361: 0 } }, { rot: 'Roupas molhadas', campos: { roupas361: 8, molhadas361: true } }]);
  registrar('cesto-roupa361', [{ rot: 'Cesto cheio', campos: { roupas361: 10 } }]);
  registrar('inseto361', [{ rot: 'Mais indivíduos no grupo', campos: { qtd361: 16 } }]);
  registrar('pilar', [{ rot: 'Cantos arredondados', campos: { cantosArred: true } }]);

  const R = { el: null, passos: [], i: 0, rodando: false, vel: 1, destacar: false, orig: null, raf: 0, gen: 0, t0: 0 };
  /* ─────────── objeto no estúdio ─────────── */
  const E = () => { const a = AP(); return a && a._est && a._est.engine; };
  function raiz() { const e = E(); if (!e || !e._group) return null; let r = null; e._group.children.forEach((n) => { if (r) return; if ((n.userData && n.userData.odObjId) || (n.userData && n.userData.pick && /^(object|porta|janela)$/.test(n.userData.pick.type))) r = n; }); if (!r) { e._group.traverse((n) => { if (!r && n.userData && n.userData.pick && /^(object|porta|janela)$/.test(n.userData.pick.type)) { let p = n; while (p.parent && p.parent !== e._group) p = p.parent; r = p; } }); } return r; }
  function pecas(r) {   /* peças: filhos diretos com malha (subconjuntos e malhas por material); se só houver uma, desce um nível */
    let L = r.children.filter((c) => { let m = false; c.traverse((x) => { if (x.isMesh || x.isLineSegments) m = true; }); return m; });
    if (L.length === 1 && L[0].children.length > 1) L = L[0].children.filter((c) => { let m = false; c.traverse((x) => { if (x.isMesh) m = true; }); return m; });
    return L.slice(0, 40);
  }
  const nomePeca = (p, i) => { const u = p.userData || {}; const n = u.parte || u.osso361 || u.ferr361 || (u.odMovel && u.odMovel.chave) || (p.material && p.material.name) || (p.name) || ''; return n ? String(n).replace(/[:_]/g, ' ') : 'Peça ' + (i + 1); };
  function guardar(r) {
    const st = []; r.traverse((x) => { st.push([x, x.position.clone(), x.rotation.clone(), x.scale.clone(), x.visible, x.material || null]); }); return st;
  }
  function restaurar(st) { (st || []).forEach(([x, p, ro, s, v, m]) => { x.position.copy(p); x.rotation.copy(ro); x.scale.copy(s); x.visible = v; if (m && x.material !== m) x.material = m; }); }
  async function remontar(campos) {   /* monta de novo no estúdio com campos do objeto */
    const a = AP(); if (!a || !a._est) return; const tipo = a._tipo, modelo = a._modelo;
    try { await ObjDocs._foto(a._est, tipo, { modelo: modelo || undefined, campos: campos || undefined, vista: 'tres_quartos' }); } catch (e) { console.warn('[Roteiro361]', e); }
  }
  /* ─────────── geração do roteiro (inspeção) ─────────── */
  function gerar() {
    const a = AP(), r = raiz(); if (!a || !r) return []; const tipo = a._tipo, info = a._texto(tipo, a._modelo), d = info.d, m = info.m, P = [];
    const med = m && m.w ? { L: m.w, P: m.d, A: m.h } : null;
    P.push({ id: 'intro', titulo: d.nome + (m ? ' — ' + m.rotulo : ''), falar: 'Apresentação de ' + d.nome + '. Vamos ver tudo o que dá para configurar.', dur: 3, campo: null });
    [['x', 'largura', 'L'], ['z', 'profundidade', 'P'], ['y', 'altura', 'A']].forEach(([ax, nome, k]) => P.push({ id: 'dim-' + nome, titulo: 'Aumentar e diminuir a ' + nome, falar: 'Aumentar e diminuir a ' + nome + '.', dur: 4, campo: nome.charAt(0).toUpperCase() + nome.slice(1) + ' (cm)', valor: med ? Math.round(med[k] * 100) : null,
      anim: (u, ctx) => { const f = u < 0.5 ? 1 + 0.35 * vaiVolta(u * 2) : 1 - 0.25 * vaiVolta((u - 0.5) * 2); ctx.r.scale.set(ax === 'x' ? ctx.s0.x * f : ctx.s0.x, ax === 'y' ? ctx.s0.y * f : ctx.s0.y, ax === 'z' ? ctx.s0.z * f : ctx.s0.z); return med ? Math.round(med[k] * 100 * f) : null; } }));
    P.push({ id: 'girar', titulo: 'Girar para um lado e, depois, para o outro', falar: 'Giro em Y: para um lado e depois para o outro.', dur: 5, campo: 'Giro em Y (°)', valor: 0,
      anim: (u, ctx) => { const g = u < 0.5 ? Math.sin(u * 2 * Math.PI) * 90 : -Math.sin((u - 0.5) * 2 * Math.PI) * 90; ctx.r.rotation.y = ctx.ry0 + g * Math.PI / 180; return Math.round(g); } });
    const ms = (d.modelos || []).filter((x) => !String(x.id).startsWith('tipo:')).slice(0, 10);
    /* [363ª] "Essa segunda apresentação ('Tocar roteiro') deve ser somente para o objeto selecionado, não ir varrendo os demais objetos do mesmo tipo" — as variações (outros modelos do mesmo tipo) saíram do roteiro */
    if (ms.length > 1 && R.variacoes) ms.forEach((x) => P.push({ id: 'mod-' + x.id, titulo: 'Variação: ' + x.rotulo, falar: 'Variação: ' + x.rotulo + '.', dur: 3.2, campo: 'Modelo', valor: x.rotulo, troca: { modelo: x.id } }));
    (CAMPOS[tipo] || []).forEach((c, i) => P.push({ id: 'cfg-' + i, titulo: c.rot, falar: c.falar || c.rot + '.', dur: 3.5, campo: c.rot.replace(/:.*$/, ''), valor: Object.values(c.campos).map((v) => (v === true ? 'sim' : v === false ? 'não' : v)).join(', '), campos: c.campos }));
    if (window.ObjDet && ObjDet.REG[tipo] && ObjDet.REG[tipo].ligaDesliga) P.push({ id: 'cfg-ligado', titulo: 'Desligar / ligar', falar: 'Desligar e ligar.', dur: 3, campo: ObjDet.REG[tipo].ligaDesliga, valor: 'desligado', campos: { ligado: false } });
    const moveis = []; r.traverse((x) => { if (x.userData && x.userData.odMovel) moveis.push(x); });
    moveis.slice(0, 12).forEach((g, i) => { const mv = g.userData.odMovel, rot = (mv.rotulos && mv.rotulos[0]) || ('abrir ' + String(mv.chave || 'parte').replace(/[:_]/g, ' ')); P.push({ id: 'movel-' + i, titulo: rot.charAt(0).toUpperCase() + rot.slice(1) + ' e fechar', falar: rot + ' e fechar.', dur: 3.5, campo: 'Parte móvel', valor: mv.chave,
      anim: (u) => { try { ObjDet.aplicarPose(g, ease(vaiVolta(u))); } catch (e) { /* ignora */ } return Math.round(vaiVolta(u) * 100) + ' %'; } }); });
    const giram = []; r.traverse((x) => { const u = x.userData || {}; if (u.odGira || u.rot361) giram.push(x); });
    if (giram.length) P.push({ id: 'gira', titulo: 'Peças que giram (' + giram.length + ')', falar: 'As peças giratórias em movimento.', dur: 4, campo: 'Ligado', valor: 'sim', anim: (u, ctx, dt) => { giram.forEach((g) => { const ug = g.userData.odGira || g.userData.rot361; g.rotation[ug.eixo || 'y'] += 6 * (ug.rel || 1) * dt; }); return null; } });
    if (window.BibliotecaMateriais) [['carvalho', 'Madeira (carvalho)'], ['inox', 'Aço inox escovado'], ['granito', 'Pedra (granito)']].filter(([id]) => BibliotecaMateriais.MAT[id]).forEach(([id, rot]) => P.push({ id: 'mat-' + id, titulo: 'Textura / material: ' + rot, falar: 'Material: ' + rot + '.', dur: 2.6, campo: 'Material 3D', valor: rot, material: id }));
    const pcs = pecas(r);
    if (pcs.length > 1) {
      P.push({ id: 'explodir', titulo: 'Vista explodida: desmontar tudo', falar: 'Vista explodida: todas as peças se afastam.', dur: 3.5, campo: 'Peças', valor: pcs.length, anim: (u, ctx) => { if (!R.ex) R.ex = ctx; explodir(R.ex, pcs, ease(u)); return pcs.length + ' peças'; } });
      P.push({ id: 'implodir', titulo: 'Implosão: montar tudo', falar: 'Implosão: tudo volta para o lugar.', dur: 3.5, campo: 'Peças', valor: pcs.length, anim: (u) => { if (R.ex) explodir(R.ex, pcs, 1 - ease(u)); return null; } });
      pcs.slice(0, 14).forEach((p, i) => P.push({ id: 'peca-' + i, titulo: 'Peça ' + (i + 1) + ' de ' + pcs.length + ': ' + nomePeca(p, i), falar: nomePeca(p, i) + '.', dur: 1.8, campo: 'Peça', valor: nomePeca(p, i), so: p }));
      P.push({ id: 'presenca', titulo: 'Presença ou não das peças (uma a uma)', falar: 'Tirando e recolocando cada peça.', dur: Math.min(8, 0.6 * pcs.length + 1), campo: 'Peças visíveis', valor: pcs.length, anim: (u) => { const k = Math.floor(u * pcs.length * 2); pcs.forEach((p, i) => { p.visible = k < pcs.length ? i >= k : i < k - pcs.length; }); return null; } });
    }
    P.push({ id: 'fim', titulo: 'Fim — de volta ao original', falar: 'Fim da apresentação.', dur: 2, campo: null, volta: true });
    P.forEach((p) => { p.ativo = true; }); return P;
  }
  function explodir(ctx, pcs, k) {   /* cada peça se afasta do centro do objeto, na direção do seu próprio centro */
    const T = E().THREE; if (!ctx.cen) { ctx.r.updateMatrixWorld(true); const b = new T.Box3().setFromObject(ctx.r); ctx.cen = b.getCenter(new T.Vector3()); ctx.tam = b.getSize(new T.Vector3()).length() || 1;
      ctx.ex = new Map(pcs.map((p, i) => { const bb = new T.Box3().setFromObject(p); let d = (bb.isEmpty() ? ctx.cen.clone() : bb.getCenter(new T.Vector3())).sub(ctx.cen); if (d.lengthSq() < 1e-8) d.set(Math.cos(i * 2.4), 0.5, Math.sin(i * 2.4)); d.normalize(); const w0 = p.parent.localToWorld(p.position.clone()); return [p, { p0: p.position.clone(), w0, d }]; })); }
    pcs.forEach((p) => { const e = ctx.ex.get(p); if (!e || !p.parent) return; const alvo = e.w0.clone().add(e.d.clone().multiplyScalar(ctx.tam * 0.3 * k)); p.position.copy(p.parent.worldToLocal(alvo)); });
  }

  /* ─────────── tocador ─────────── */
  function titulo(t, sub) { const a = AP(); const palco = a && a._el && a._el.querySelector('.apres-palco'); if (!palco) return; let b = palco.querySelector('.r361-tit'); if (!b) { b = document.createElement('div'); b.className = 'r361-tit'; palco.appendChild(b); } b.innerHTML = t ? '<b>' + esc(t) + '</b>' + (sub != null && sub !== '' ? '<span>' + esc(sub) + '</span>' : '') : ''; b.style.opacity = t ? 1 : 0; }
  function cfgJanela(p, valor) {
    const a = AP(); const palco = a && a._el && a._el.querySelector('.apres-palco'); if (!palco) return; let j = palco.querySelector('.r361-cfg'); if (!R.destacar) { if (j) j.remove(); return; }
    if (!j) { j = document.createElement('div'); j.className = 'r361-cfg'; palco.appendChild(j); }
    const campos = [...new Set(R.passos.filter((x) => x.ativo && x.campo).map((x) => x.campo))];
    j.innerHTML = '<div class="r361-cfg-t">⚙️ Propriedades do objeto</div>' + campos.map((c) => '<div class="r361-cfg-l' + (p && p.campo === c ? ' on' : '') + '"><span>' + esc(c) + '</span><i>' + esc(p && p.campo === c && valor != null ? valor : '…') + '</i></div>').join('');
  }
  async function executar(i) {
    const a = AP(); if (!a || !a._est) return; const gen = ++R.gen; R.i = i; const p = R.passos[i]; if (!p) { parar(true); return; }
    if (!p.ativo) { proximo(); return; } listar();
    const r0 = raiz(); if (!r0) return;
    if (p.troca) { await new Promise((res) => { a.trocar(a._tipo, p.troca.modelo); setTimeout(res, 700); }); }
    else if (p.campos) await remontar(p.campos);
    else if (p.volta) { await voltarAoQueEra(false); }
    if (gen !== R.gen) return;
    const r = raiz(); if (!r) return; const ctx = { r, s0: r.scale.clone(), ry0: r.rotation.y, st: guardar(r) };
    if (p.material && window.BibliotecaMateriais) { try { BibliotecaMateriais.aplicar(E(), { material284: 'bib:' + p.material }, [r]); } catch (e) { /* ignora */ } }
    if (p.so) r.traverse((x) => { if (x.isMesh) { let q = x, dentro = false; while (q) { if (q === p.so) { dentro = true; break; } q = q.parent; } if (!dentro) x.visible = false; } });
    titulo(p.titulo, p.valor != null ? String(p.valor) : ''); cfgJanela(p, p.valor); try { a.falar(p.falar || p.titulo); } catch (e) { /* ignora */ }
    const dur = (p.dur || 3) / R.vel; let ult = performance.now(), t = 0;
    await new Promise((res) => { const passo = (agora) => { if (gen !== R.gen) { res(); return; } if (!R.rodando) { ult = agora; R.raf = requestAnimationFrame(passo); return; } const dt = Math.min(0.1, (agora - ult) / 1000) * R.vel; ult = agora; t += dt / (p.dur || 3); const u = Math.min(1, t);
      if (p.anim) { const v = p.anim(u, ctx, dt); if (v != null) { titulo(p.titulo, String(v)); cfgJanela(p, v); } } a._quadros329 = 0; if (u >= 1) { res(); return; } R.raf = requestAnimationFrame(passo); }; void dur; R.raf = requestAnimationFrame(passo); });
    if (gen !== R.gen) return;
    if (p.so || p.material || p.id === 'presenca' || (p.anim && !/^(explodir|implodir)$/.test(p.id))) { restaurar(ctx.st); if (p.material) await remontar(null); }
    if (p.campos) await remontar(null);
    if (p.id === 'implodir' && R.ex) { restaurar(R.ex.st); R.ex = null; }
    if (p.troca && R.orig) { /* fica na variação até o fim (volta no último passo) */ }
    proximo();
  }
  function proximo() { if (!R.rodando) return; const j = R.i + 1; if (j >= R.passos.length) { parar(true); return; } setTimeout(() => executar(j), 250); }
  function iniciar(desde) { const a = AP(); if (!a || !a._est) return; if (!R.passos.length) R.passos = gerar(); if (!R.orig) R.orig = { modelo: a._modelo, auto: a._st && a._st.auto }; if (a._st) a._st.auto = false; R.rodando = true; ui(); executar(desde || 0); }
  function parar(fim) { R.rodando = false; R.gen++; if (R.raf) cancelAnimationFrame(R.raf); if (fim) { titulo('✔ Roteiro concluído', ''); setTimeout(() => titulo(''), 2000); } ui(); }
  async function voltarAoQueEra(pararTambem) {
    const a = AP(); if (pararTambem !== false) parar(); if (!a) return; const o = R.orig;
    if (o) { if (a._modelo !== o.modelo) await new Promise((res) => { a.trocar(a._tipo, o.modelo); setTimeout(res, 700); }); else await remontar(null); if (a._st && pararTambem !== false) a._st.auto = !!o.auto; }
    titulo(pararTambem !== false ? '↩ De volta ao que era' : ''); if (pararTambem !== false) { R.orig = null; setTimeout(() => titulo(''), 1500); } cfgJanela(null);
  }
  function ditar() { const a = AP(); if (!a) return; const txt = R.passos.filter((p) => p.ativo).map((p, i) => (i + 1) + '. ' + p.titulo + '.').join(' '); const v0 = a.vozLigada(); if (!v0) a.definirVoz(true); a.falar('Roteiro de apresentação. ' + txt); if (!v0) setTimeout(() => { /* mantém a voz ligada enquanto dita */ }, 0); }
  function textoRoteiro() { const a = AP(); return 'Roteiro — ' + (a ? a._tipo : '') + '\n' + R.passos.map((p, i) => (p.ativo ? '✔' : '✘') + ' ' + (i + 1) + '. ' + p.titulo + ' (' + p.dur + ' s)' + (p.campo ? ' — campo: ' + p.campo : '')).join('\n'); }
  /* ─────────── interface (dentro da Apresentação) ─────────── */
  function css() { if (document.getElementById('r361-css')) return; const s = document.createElement('style'); s.id = 'r361-css';
    s.textContent = '.r363-tg{position:absolute;right:10px;top:10px;z-index:4;padding:4px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.35);background:rgba(10,14,22,.7);color:#fff;cursor:pointer;font-size:13px;transition:background .15s,transform .08s}.r363-tg:hover{background:rgba(30,41,59,.9)}.r363-tg:active{transform:scale(.95)}.r363-tg.on{background:#0369a1;border-color:#38bdf8}'
      + '.r361-bar select,.r361-bar select option{background:#0f172a!important;color:#f1f5f9!important}'
      + '.r361-bar{position:absolute;left:10px;top:10px;right:96px;display:flex;flex-wrap:wrap;gap:5px;align-items:center;z-index:3}.r361-bar button,.r361-bar select{width:auto;padding:3px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.3);background:rgba(10,14,22,.6);color:#fff;cursor:pointer;font-size:12.5px}.r361-bar label{color:#dbe7ff;font-size:12px;display:flex;gap:4px;align-items:center;text-shadow:0 1px 2px #000}.r361-bar input{width:auto;margin:0}'
      + '.r361-tit{position:absolute;left:50%;bottom:54px;transform:translateX(-50%);z-index:3;background:rgba(10,14,22,.78);color:#fff;border-radius:10px;padding:8px 16px;font-size:17px;text-align:center;transition:opacity .3s;pointer-events:none;max-width:90%}.r361-tit span{display:block;font-size:13px;color:#fde68a;margin-top:2px}'
      + '.r361-cfg{position:absolute;right:10px;top:48px;z-index:3;width:210px;background:rgba(248,250,252,.95);color:#0f172a;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.4);font-size:12px;overflow:hidden}.r361-cfg-t{background:#1e293b;color:#fff;padding:5px 8px;font-weight:600}.r361-cfg-l{display:flex;justify-content:space-between;padding:4px 8px;border-bottom:1px solid #e2e8f0}.r361-cfg-l.on{background:#fef08a;outline:2px solid #f59e0b;font-weight:700}'
      + '.r361-lista{position:absolute;left:10px;top:46px;bottom:60px;width:290px;z-index:3;background:rgba(10,14,22,.88);color:#e2e8f0;border-radius:8px;overflow:auto;font-size:12px;padding:6px}.r361-lista div{display:flex;gap:5px;align-items:center;padding:2px 3px;border-radius:4px;cursor:pointer}.r361-lista div.on{background:#1d4ed8}.r361-lista input{width:auto;margin:0}'
      + '.r361-var{position:fixed;inset:24px;z-index:100002;background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;font:12.5px system-ui,sans-serif}.r361-var header{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #1e293b}.r361-var main{flex:1;overflow:auto;padding:8px 12px}.r361-var table{border-collapse:collapse;width:100%}.r361-var td,.r361-var th{border-bottom:1px solid #1e293b;padding:3px 6px;text-align:left}.r361-var .inc{color:#fbbf24}.r361-var .novo{color:#4ade80}';
    document.head.appendChild(s); }
  function ui() {
    const a = AP(); const palco = a && a._el && a._el.querySelector('.apres-palco'); if (!palco) return; css(); let b = palco.querySelector('.r361-bar');
    /* [363ª] "todos aqueles botões devem aparecer quando um botão for pressionado. Este botão deve ficar no canto superior direito" — ☰ mostra/esconde a barra */
    let tg = palco.querySelector('.r363-tg');
    if (!tg) { tg = document.createElement('button'); tg.type = 'button'; tg.className = 'r363-tg'; tg.title = 'Mostrar/ocultar os controles do roteiro (tocar, passos, velocidade, lista…)'; tg.textContent = '🎬 ☰'; palco.appendChild(tg);
      tg.addEventListener('pointerdown', (e) => e.stopPropagation()); tg.addEventListener('click', (e) => { e.stopPropagation(); R.barra363 = !R.barra363; const bb = palco.querySelector('.r361-bar'); if (bb) bb.style.display = R.barra363 ? '' : 'none'; tg.classList.toggle('on', !!R.barra363); }); }
    if (!b) { b = document.createElement('div'); b.className = 'r361-bar'; palco.appendChild(b); b.style.display = R.barra363 ? '' : 'none';
      b.innerHTML = '<button data-r="play" title="▶ Tocar (play) o roteiro: tudo o que dá para fazer com o objeto, uma coisa por vez, com títulos. Clique de novo para pausar.">▶ Tocar roteiro</button><button data-r="ant" title="Passo anterior">⏮</button><button data-r="prox" title="Próximo passo">⏭</button><select data-r="vel" title="Velocidade"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option><option value="3">3×</option><option value="4">4×</option><option value="5">5×</option></select>'
        + '<button data-r="lista" title="Ver / editar o roteiro">📜 Ver / editar o roteiro</button><button data-r="ditar" title="Ditar o roteiro (voz)">🔊 Ditar</button><label title="Mostra a janela de propriedades com o campo em uso em destaque (padrão: desligado)"><input type="checkbox" data-r="cfg"> Destacar configurações</label><button data-r="voltar" title="Parar e voltar o objeto ao que era">↩ Voltar ao que era</button><button data-r="varredura" title="Varredura de todos os objetos (roteiros e opções)">🕷</button>';
      b.addEventListener('click', (e) => { const x = e.target.closest('[data-r]'); if (!x || x.tagName === 'SELECT' || x.tagName === 'INPUT') return; e.stopPropagation(); const k = x.dataset.r;
        if (k === 'play') { if (R.rodando) parar(); else iniciar(R.i && R.i < R.passos.length - 1 ? R.i : 0); }
        else if (k === 'ant' || k === 'prox') { if (!R.passos.length) R.passos = gerar(); const j = Math.max(0, Math.min(R.passos.length - 1, R.i + (k === 'ant' ? -1 : 1))); if (!R.orig) R.orig = { modelo: a._modelo, auto: a._st && a._st.auto }; R.rodando = true; ui(); executar(j); }
        else if (k === 'lista') { const l = palco.querySelector('.r361-lista'); if (l) l.remove(); else { if (!R.passos.length) R.passos = gerar(); listar(true); } }
        else if (k === 'ditar') { if (!R.passos.length) R.passos = gerar(); ditar(); }
        else if (k === 'voltar') voltarAoQueEra(true);
        else if (k === 'varredura') varredura(); });
      b.querySelector('[data-r="vel"]').onchange = (e) => { R.vel = +e.target.value || 1; }; const cb = b.querySelector('[data-r="cfg"]'); cb.checked = R.destacar; cb.onchange = () => { R.destacar = cb.checked; cfgJanela(R.passos[R.i]); };
      ['pointerdown', 'wheel'].forEach((ev) => b.addEventListener(ev, (e) => e.stopPropagation())); }
    const pl = b.querySelector('[data-r="play"]'); pl.textContent = R.rodando ? '⏸ Pausar roteiro' : '▶ Tocar roteiro'; pl.classList.toggle('r362-tocando', !!R.rodando);   /* [362ª] "deve ficar claro que o botão roteiro serve para dar play" */
  }
  function listar(abrir) {
    const a = AP(); const palco = a && a._el && a._el.querySelector('.apres-palco'); if (!palco) return; let l = palco.querySelector('.r361-lista'); if (!l && !abrir) return; if (!l) { l = document.createElement('div'); l.className = 'r361-lista'; palco.appendChild(l); }
    l.innerHTML = '<div style="justify-content:space-between;cursor:default"><b>📜 Roteiro (' + R.passos.length + ' passos)</b><span><button data-l="copiar" title="Copiar o roteiro em texto">📋 Texto</button><button data-l="json" title="Copiar o roteiro em JSON">{ } JSON</button><button data-l="regerar" title="Gerar de novo (varrer o objeto)">↻ Gerar de novo</button></span></div>'
      + R.passos.map((p, i) => '<div data-i="' + i + '" class="' + (i === R.i && R.rodando ? 'on' : '') + '"><input type="checkbox" data-a="' + i + '"' + (p.ativo ? ' checked' : '') + '> ' + (i + 1) + '. ' + esc(p.titulo) + '</div>').join('');
    l.onclick = async (e) => { e.stopPropagation(); const cb = e.target.closest('[data-a]'); if (cb) { R.passos[+cb.dataset.a].ativo = cb.checked; return; } const bt = e.target.closest('[data-l]');
      if (bt) { const k = bt.dataset.l; if (k === 'regerar') { R.passos = gerar(); listar(true); return; } const t = k === 'json' ? JSON.stringify(R.passos.map((p) => ({ id: p.id, titulo: p.titulo, dur: p.dur, ativo: p.ativo, campo: p.campo || null })), null, 1) : textoRoteiro(); try { await navigator.clipboard.writeText(t); bt.textContent = '✔'; } catch (er) { const ta = document.createElement('textarea'); ta.value = t; l.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) { /* ignora */ } ta.remove(); } return; }
      const d = e.target.closest('[data-i]'); if (d) { if (!R.orig) R.orig = { modelo: a._modelo, auto: a._st && a._st.auto }; R.rodando = true; ui(); executar(+d.dataset.i); } };
    ['pointerdown', 'wheel'].forEach((ev) => l.addEventListener(ev, (e) => e.stopPropagation()));
  }
  /* ─────────── varredura geral (crawler) ─────────── */
  const LS = 'roteiro361.varridos';
  function varrerTudo() {
    const out = [], OD = window.ObjDet, OT = window.ObjectTypes, vistos = new Set(); let ant = []; try { ant = JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { ant = []; } const antS = new Set(ant);
    const tipos = new Set(Object.keys((OD && OD.REG) || {})); try { (OT && OT.list ? OT.list() : Object.keys((OT && OT._reg) || {})).forEach((t) => tipos.add(typeof t === 'string' ? t : t.tipo)); } catch (e) { /* ignora */ } try { Object.keys(window.OBJECT3D_PROFILES || {}).forEach((t) => tipos.add(t)); } catch (e) { /* ignora */ }
    tipos.forEach((t) => { if (!t || vistos.has(t)) return; vistos.add(t); const d = OD && OD.REG[t]; const nm = d ? Object.keys(d.modelos).length : 0, proprias = !!(d && (d.painelExtra || d.ligaDesliga)), reg = (CAMPOS[t] || []).length;
      let txt = null; try { txt = window.ObjDocs && ObjDocs.dados ? ObjDocs.dados(t) : null; } catch (e) { txt = null; }
      out.push({ tipo: t, nome: (d && d.rotulo) || (txt && txt.nome) || t, modelos: nm || ((txt && txt.modelos) || []).length, proprias, passosProprios: reg, incompleto: proprias && !reg, novo: ant.length > 0 && !antS.has(t) }); });
    try { localStorage.setItem(LS, JSON.stringify([...vistos])); } catch (e) { /* ignora */ }
    return out.sort((a, b) => (b.incompleto - a.incompleto) || (b.novo - a.novo) || a.nome.localeCompare(b.nome, 'pt'));
  }
  function varredura() {
    css(); const L = varrerTudo(), inc = L.filter((x) => x.incompleto).length, nov = L.filter((x) => x.novo).length; const old = document.querySelector('.r361-var'); if (old) old.remove();
    const v = document.createElement('div'); v.className = 'r361-var'; v.innerHTML = '<header><b>🕷 Varredura dos roteiros de apresentação</b><span style="opacity:.8">' + L.length + ' tipos · ' + inc + ' com opções próprias sem passo cadastrado · ' + nov + ' novos desde a última varredura</span><span style="flex:1"></span><button data-v="fechar" title="Fechar a varredura">✕ Fechar</button></header>'
      + '<main><p style="opacity:.8">Todo objeto ganha um roteiro automático (medidas, rotação, variações, partes móveis e giratórias, materiais, explosão/implosão, peça por peça). "Incompleto" = o tipo tem configurações próprias no painel que ainda não viraram passo cadastrado (Roteiro361.registrar).</p><table><tr><th>Tipo</th><th>Nome</th><th>Modelos</th><th>Opções próprias</th><th>Passos próprios</th><th>Situação</th></tr>'
      + L.map((x) => '<tr><td>' + esc(x.tipo) + '</td><td>' + esc(x.nome) + '</td><td>' + x.modelos + '</td><td>' + (x.proprias ? 'sim' : '—') + '</td><td>' + x.passosProprios + '</td><td class="' + (x.incompleto ? 'inc' : x.novo ? 'novo' : '') + '">' + (x.incompleto ? '⚠ incompleto' : x.novo ? '🆕 novo' : '✔ automático') + '</td></tr>').join('') + '</table></main>';
    document.body.appendChild(v); v.querySelector('[data-v="fechar"]').onclick = () => v.remove(); return L;
  }
  /* ─────────── gancho na Apresentação ─────────── */
  (function gancho(k) {
    const a = AP(); if (!a) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (a._r361) return; a._r361 = true;
    const ab0 = a.abrir; a.abrir = async function () { parar(); R.passos = []; R.orig = null; R.i = 0; const r = await ab0.apply(this, arguments); setTimeout(ui, 50); return r; };
    const tr0 = a.trocar.bind(a); a.trocar = function (tipo, modelo) { if (!R.rodando) { R.passos = []; R.i = 0; } return tr0(tipo, modelo); };
    const fe0 = a.fechar.bind(a); a.fechar = function () { R.gen++; R.rodando = false; if (R.raf) cancelAnimationFrame(R.raf); return fe0(); };
  })(0);
  window.Roteiro361 = { registrar, CAMPOS, gerar, iniciar, parar, voltarAoQueEra, ditar, textoRoteiro, varredura, varrerTudo, R, raiz, pecas };
})();
