/* js/pc/gabinete-mexer-375.js — [375ª rodada, lote 10] GABINETES PELA TECLA E: JANELA DE PEÇAS E "MEXER NAS PEÇAS" (window.GabineteMexer375)
 *
 * Pedidos (verbatim): "Sobre os objetos Gabinete, deve ser possível interagir por meio do botão 'E'. Dentre as opções, acessar a janela de peças
 *   do computador. E a outra opção é poder ir clicando nas peças do PC diretamente, laterais, peças internas e conexões." e "Certifique-se de que
 *   (nos 3 submodelos: 'Simplificado', 'Intermediário' e 'Detalhado') a sistemática de colocar e tirar peças, ligar,desligar cabos, abrir/fechar
 *   e olhar por dentro estão funcionando".
 *
 * CAUSAS: (1) nos PCs simulados (Gabinete 1 a 8 e 13) o E tinha lista, mas nenhuma opção dizia o que fazer com a peça mirada, e as partes só
 *   respondiam com a mira travada no centro da tela; (2) os 4 modelos do "Gabinete / CPU" (Gabinete 9 a 12) não respondiam ao E: o modelo
 *   Intermediário (padrão) junta tudo numa malha por material e a tampa deixava de existir como parte móvel; e eles não tinham peças separadas;
 *   (3) com o nível de detalhe em caixa/blocos, o gabinete aberto virava uma malha só (ver js/lod-objetos-351.js › gabineteEmUso375).
 * O que faz:
 *   • E num gabinete: a ação da parte mirada (tirar a memória, soltar o cabo, ligar um cabo na porta…), "🖱️ mexer nas peças (clicar direto)",
 *     acessar, ligar, propriedades e "🧰 janela de peças".
 *   • MEXER NAS PEÇAS: o ponteiro fica solto e a câmera para ao redor do gabinete. O que está sob o ponteiro fica contornado, com o nome e o que
 *     o clique faz. Clique: tira a tampa, solta/encaixa cabo, pega a peça (vai junto com o ponteiro; clique no encaixe verde coloca, clique fora
 *     do gabinete deixa ali). Arrastar gira em volta, a roda aproxima, Esc sai.
 *   • Janela de peças dos Gabinetes 9 a 12 (os outros usam a Bancada de montagem): tirar, colocar, pegar na mão, abrir/fechar.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.GabineteMexer375) return;
  const S = () => window.PCSim, P3 = () => window.PCSim3D, C = () => window.PCCatalogo, GS = () => window.GabineteSimples365;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ehPC = (o) => !!(o && S() && S().classeDe(o.tipo) === 'desktop');
  const ehOD = (o) => !!(o && /^gabinete2?$/.test(o.tipo || ''));
  const eh = (o) => ehPC(o) || ehOD(o);
  const objDe = (v, id) => (v && v._map && (v._map.objects || []).find((x) => x.id === id)) || null;
  const nomeDe = (o) => o.nome || (window.ObjectAssets && ObjectAssets.rotulo && ObjectAssets.rotulo(o.tipo)) || 'Gabinete';
  const soltarPonteiro = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ } };

  /* ═════════════ Gabinete 9 a 12 (ObjDet): tampa e peças ═════════════ */
  const modeloOD = (o) => { try { return ObjDet.modeloDe ? ObjDet.modeloDe(o) : o.modelo || ObjDet.REG[o.tipo].padrao; } catch (e) { return o.modelo || ''; } };
  const TAMPA = { torre_oem: 'lateral350', sff: 'lateral350', gamer_atx: 'vidro350', mini_pc: 'corpo350' };
  const pecasOD = (o) => ((window.GabinetesDetalhe350 && GabinetesDetalhe350.PECAS375) || {})[modeloOD(o)] || [];
  const abertoOD = (o) => !!(o.abertos && o.abertos[TAMPA[modeloOD(o)]]);
  function grupoDe(v, o) { let g = null; ((v._engine && v._engine._group) || { children: [] }).children.forEach((n) => { if (g) return; let ok = n.userData && n.userData.pick && n.userData.pick.ref === o; if (!ok) n.traverse((x) => { if (!ok && x.userData && x.userData.pick && x.userData.pick.ref && x.userData.pick.ref.id === o.id) ok = true; }); if (ok) g = n; }); return g; }
  function movelDe(v, o) { const g = grupoDe(v, o), k = TAMPA[modeloOD(o)]; let m = null; if (g) g.traverse((x) => { if (!m && x.userData && x.userData.odMovel && x.userData.odMovel.chave === k) m = x; }); return m; }
  function refazer(v, o) { try { v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
  function gravarOD(v, o, patch, rotulo, rebuild) {
    const antes = {}; Object.keys(patch).forEach((k) => { antes[k] = o[k] === undefined ? undefined : JSON.parse(JSON.stringify(o[k])); });
    const por = (p) => { Interacao.gravarObj(o.id, p); const vv = window.View3D; if (rebuild !== false && vv && vv._map && vv._engine) { const x = objDe(vv, o.id); if (x) refazer(vv, x); } janelaAtualizar(); };
    por(patch); if (rotulo) try { History.push({ label: rotulo, undo: () => por(antes), redo: () => por(patch) }); } catch (e) { /* ignora */ }
  }
  /** abre/fecha a tampa: com a parte móvel montada, anima; no Intermediário/Simplificado fechado, grava o estado e o gabinete é montado aberto */
  function tampaOD(v, o) {
    const k = TAMPA[modeloOD(o)], ab = abertoOD(o), mv = v && v._engine ? movelDe(v, o) : null;
    if (mv) { Interacao.alternarMovel(mv); setTimeout(janelaAtualizar, 60); return !ab; }
    gravarOD(v, o, { abertos: Object.assign({}, o.abertos || {}, { [k]: !ab }) }, (ab ? 'Fechar' : 'Abrir') + ' a tampa do gabinete'); return !ab;
  }
  const semPeca = (o, id) => !!(o.pecasFora375 && o.pecasFora375[id]);
  /** onde fica a peça (centro `p` e tamanho `t`, no referencial do objeto): guardado ao tirar, para o encaixe verde */
  function centroPeca(v, o, id) {
    const g = grupoDe(v, o); if (!g) return null; const T = v._engine.THREE, b = new T.Box3(), t = new T.Box3(), M4 = new T.Matrix4(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert();
    /* [378ª] a caixa é medida nas coordenadas do gabinete (e guardada): o encaixe verde vale em qualquer ponto do lugar da peça. Só com o centro,
       quem tirava um pente de memória clicando perto da ponta não conseguia pôr de volta no mesmo lugar (a ponta fica a 6 cm do centro). */
    g.traverse((n) => { if (!n.userData || n.userData.parte !== 'peca375:' + id) return; n.traverse((x) => { if (!x.isMesh || !x.geometry) return; if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); b.union(t.copy(x.geometry.boundingBox).applyMatrix4(M4.multiplyMatrices(inv, x.matrixWorld))); }); });
    if (b.isEmpty()) return null; const r4 = (q) => [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]; return { p: r4(b.getCenter(new T.Vector3())), t: r4(b.getSize(new T.Vector3())) };
  }
  function tirarOD(v, o, id, naMao) {
    const p = pecasOD(o).find((x) => x.id === id); if (!p || semPeca(o, id)) return;
    const c = v && v._engine ? centroPeca(v, o, id) : null;
    gravarOD(v, o, { pecasFora375: Object.assign({}, o.pecasFora375 || {}, { [id]: c || { p: null } }) }, 'Tirar: ' + p.rot);
    if (naMao && P3() && v && v._engine) P3().segurar(v, null, p.fam, p.cat, { tipo: 'externo', desfazer: () => porOD(window.View3D, objDe(window.View3D, o.id) || o, id) });
    else toast('🧰 ' + p.rot + ' retirada do gabinete.');
  }
  function porOD(v, o, id) { const f = Object.assign({}, o.pecasFora375 || {}); delete f[id]; const p = pecasOD(o).find((x) => x.id === id); gravarOD(v, o, { pecasFora375: Object.keys(f).length ? f : undefined }, 'Colocar: ' + (p ? p.rot : id)); }
  /** encaixes dos Gabinetes 9 a 12 para a peça na mão (mesma família e encaixe vazio) */
  function encaixesOD(m, v) {
    if (m.tipo !== 'peca' || !v || !v._map || !v._engine) return []; const out = [], T = v._engine.THREE, cam = v._camera;
    (v._map.objects || []).forEach((o) => { if (!ehOD(o) || !o.pecasFora375 || !abertoOD(o)) return; if (cam && Math.hypot(o.x - cam.x, o.y - cam.z) > 4) return; const g = grupoDe(v, o); if (!g) return;
      pecasOD(o).forEach((p) => { const f = o.pecasFora375[p.id]; if (!f || p.fam !== m.familia) return; const w = f.p ? g.localToWorld(new T.Vector3(f.p[0], f.p[1], f.p[2])) : new T.Vector3().setFromMatrixPosition(g.matrixWorld).add(new T.Vector3(0, 0.15, 0));
        const dentro = f.p && f.t ? (O, D) => { const r = new T.Ray(O.clone(), D.clone()).applyMatrix4(g.matrixWorld.clone().invert()), P = new T.Vector3(...f.p), b = new T.Box3().setFromCenterAndSize(P, new T.Vector3(...f.t)); return r.intersectsBox(b); } : null;
        out.push({ w, dentro, q: null, rotulo: p.rot + ' de ' + nomeDe(o), aplicar: () => { porOD(v, o, p.id); toast('✔ Encaixado: ' + p.rot); } }); }); });
    return out;
  }

  /* ═════════════ o que é a parte sob o raio, e o que o clique faz ═════════════ */
  const PC_ABERTO = (o) => !!S().dadosPC(o).tampaAberta;
  const CABO = { atx24: 'o cabo ATX de 24 pinos', eps: 'o cabo EPS do processador', pcie: 'o cabo PCIe da placa de vídeo', sata: 'o cabo de força dos discos', painelFrontal: 'o cabo do painel frontal' };
  const FAM = { placaMae: 'a placa-mãe', cpu: 'o processador', cooler: 'o cooler', ram: 'a memória', gpu: 'a placa de vídeo', psu: 'a fonte', m2: 'o SSD M.2', sata: 'o disco', nic: 'a placa PCIe', optico: 'a unidade de CD/DVD', espelho: 'o espelho das portas' };
  /** lado do modelo fechado (malha única): a chapa em que o raio bateu */
  function ladoPC(o, rt, ponto) {
    const T = rt.engine.THREE, g = rt.grupo, p = g.worldToLocal(ponto.clone()), gab = window.PCGabPecas && PCGabPecas.gabDe ? PCGabPecas.gabDe(S().dadosPC(o).pecas.gabinete) : { L: 0.2, P: 0.44 }; void T;
    if (p.x < -gab.L / 2 + 0.012) return 'tampa'; if (p.x > gab.L / 2 - 0.012) return 'tampaDir'; if (p.z > gab.P / 2 - 0.02) return 'frente'; return null;
  }
  function raio(v) { return P3() && P3().raioDaView ? P3().raioDaView(v) : v._engine.centerRay(v._camera); }
  function sob(v, o, r) {
    r = r || raio(v); const T = v._engine.THREE;
    if (ehPC(o)) {
      const rt = v._engine._pcRuntime && v._engine._pcRuntime.get(o.id); if (!rt) return null;
      let h = P3().parteSob(rt, r);
      if (!h || !h.parte || (rt._leve365 && !/^(porta|tampa)/.test(h.parte))) { const rc = new T.Raycaster(new T.Vector3(r.origin.x, r.origin.y, r.origin.z), new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize()), q = rc.intersectObject(rt.grupo, true)[0]; if (!q) return null; const pp = P3()._portaPerto(rt, q.point, 0.015), ld = pp ? null : ladoPC(o, rt, q.point); h = { parte: pp ? 'porta:' + pp : ld, ponto: q.point }; if (!h.parte) return null; }
      return h;
    }
    const g = grupoDe(v, o); if (!g) return null; g.updateMatrixWorld(true);
    const rc = new T.Raycaster(new T.Vector3(r.origin.x, r.origin.y, r.origin.z), new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize());
    for (const h of rc.intersectObject(g, true)) { let n = h.object, vis = true, parte = null, mv = null; while (n && n !== g.parent) { if (n.visible === false) vis = false; const u = n.userData || {}; if (!parte && u.parte) parte = u.parte; if (!mv && u.odMovel) mv = n; n = n.parent; } if (!vis) continue;
      if (parte && parte.indexOf('peca375:') === 0) return { parte, ponto: h.point }; if (mv) return { parte: 'movel', movel: mv, ponto: h.point }; return { parte: abertoOD(o) ? null : 'tampaOD', ponto: h.point }; }
    return null;
  }
  /** { rotulo, fazer(modoClique) } da parte (null = nada a fazer ali) */
  function acaoDe(v, o, h) {
    if (!h || !h.parte) return null; const pt = h.parte;
    if (ehOD(o)) {
      if (pt === 'tampaOD') return { rotulo: 'abrir a tampa', fazer: () => tampaOD(v, o) };
      if (pt === 'movel') { const mv = h.movel.userData.odMovel, ab = !!(o.abertos && o.abertos[mv.chave]); return { rotulo: (mv.rotulos || ['abrir', 'fechar'])[ab ? 1 : 0], fazer: () => Interacao.alternarMovel(h.movel) }; }
      const p = pecasOD(o).find((x) => 'peca375:' + x.id === pt); if (!p) return null; if (!abertoOD(o)) return { rotulo: 'abrir a tampa', fazer: () => tampaOD(v, o) };
      return { rotulo: 'tirar: ' + p.rot, fazer: () => tirarOD(v, o, p.id, true) };
    }
    const d = S().dadosPC(o), E = () => P3().trataClique3D(o.tipo, o, { view3d: v, map: v._map, tecla: 'E' });
    const tampa = { rotulo: o.tipo === 'pc_mini' ? 'tirar a tampa (sai com a frente)' : 'tirar a tampa lateral', fazer: (cl) => (cl ? S().alternarTampa(o.id) : E()) };
    if (pt === 'tampa' && !d.tampaAberta) return tampa;
    if (pt === 'tampaDir' && !(o.pc && o.pc.tampaDirAberta)) return { rotulo: 'tirar a tampa lateral direita (cabos de trás)', fazer: (cl) => (cl ? S().alternarTampaDir366(o.id) : E()) };
    if (pt === 'frente' && !(o.pc && o.pc.frenteFora)) return { rotulo: 'tirar o painel da frente', fazer: (cl) => (cl ? frente(v, o) : E()) };
    if (pt === 'power') return { rotulo: o.pc && o.pc.ligado ? 'desligar (botão POWER)' : 'ligar (botão POWER)', fazer: E };
    if (pt === 'chavePsu') return { rotulo: 'chave da fonte: ' + (d.chavePsu ? 'desligar (O)' : 'ligar (I)'), fazer: E };
    if (pt.indexOf('porta:') === 0) { const id = pt.slice(6), q = S().portas(o).find((x) => x.id === id), c = S().caboNaPorta(v._map, o.id, id); if (!q) return null; return { rotulo: (c ? 'soltar o cabo de: ' : 'ligar um cabo em: ') + q.rotulo, fazer: () => P3().iniciarCabo(v, o.id, id) }; }
    if (pt.indexOf('cabo:') === 0) { const k = pt.slice(5); if (!d.tampaAberta) return tampa; return { rotulo: (d.cabosInternos[k] === false ? 'encaixar ' : 'soltar ') + (CABO[k] || 'o cabo'), fazer: E }; }
    if (pt === 'peca:painelFrontal:0') return d.tampaAberta ? { rotulo: 'soltar o cabo do painel frontal', fazer: E } : tampa;
    if (pt.indexOf('peca:') === 0 || pt === 'shroud') {
      const [, f, s] = pt === 'shroud' ? ['', 'psu', '0'] : pt.split(':'); if (!d.tampaAberta && f !== 'espelho') return tampa;
      const id = Array.isArray(d.pecas[f]) ? d.pecas[f][+s] : d.pecas[f], it = id && C().get(f === 'm2' || f === 'sata' ? 'armaz' : f, id); if (!id) return null;
      return { rotulo: 'tirar ' + (FAM[f] || 'a peça') + (it && it.rotulo ? ': ' + it.rotulo : ''), fazer: E };
    }
    if (pt.indexOf('tampaSlot:') === 0) return { rotulo: 'tirar a tampinha do slot ' + (+pt.split(':')[1] + 1), fazer: E };
    if (pt.indexOf('vaoSlot:') === 0) return { rotulo: 'pôr a tampinha no slot ' + (+pt.split(':')[1] + 1), fazer: E };
    if (pt.indexOf('antenaTirar:') === 0) return { rotulo: 'desrosquear a antena', fazer: E };
    if (pt.indexOf('antenaPor:') === 0) return { rotulo: 'rosquear a antena', fazer: E };
    if (pt.indexOf('antena:') === 0) return { rotulo: 'inclinar a antena', fazer: E };
    if (pt.indexOf('optico:ejetar:') === 0) return { rotulo: 'abrir/fechar a gaveta de CD/DVD', fazer: E };
    if (pt.indexOf('optico:bandeja:') === 0) return { rotulo: 'trocar o disco da gaveta', fazer: E };
    return null;
  }
  /** painel da frente pelo botão/clique: sai e fica encostado na frente do PC; de novo, volta */
  function frente(v, o) {
    const fora = !!(o.pc && o.pc.frenteFora), G = window.PCGabPecas; S().comHistorico(fora ? 'Encaixar o painel da frente' : 'Tirar o painel da frente', [o.id], () => S().gravarPC(o.id, { frenteFora: !fora }));
    try { if (!window.MaoItens || !G || !G.registrar()) return;
      if (fora) { const s = (v._map.objects || []).find((q) => q.tipo === 'pc-painel-frontal' && q.pcId === o.id); if (s) MaoItens.tirarObjeto(v, s); }
      else { const d = G.dadosPeca(o, 'frente'), gab = G.gabDe(d.gabinete), a = o.angulo || 0, dz = gab.P / 2 + 0.3; MaoItens.criarObjeto(v, Object.assign({ tipo: 'pc-painel-frontal', x: (o.x || 0) - dz * Math.sin(a), y: (o.y || 0) + dz * Math.cos(a), piso: o.piso || 0, elevacao: 0, angulo: a }, d)); }
    } catch (e) { console.warn('[gabinete] painel da frente', e); }
  }

  /* ═════════════ lista do E ═════════════ */
  function cuidaDoE(view) { if (M) return true; try { const m = Interacao.mira(view); return !!(m && m.obj && eh(m.obj) && m.dist <= 3.2); } catch (e) { return false; } }
  const livre = () => !M && !(P3() && P3()._mao) && !(window.MaoItens && MaoItens._m);
  const alvo = (m) => (livre() && m && m.obj && m.dist <= 3.2 && eh(m.obj) ? m.obj : null);
  function registrar() {
    const I = window.Interacao; if (!I || !I.registrar || !P3()) { setTimeout(registrar, 400); return; } if (I._gab375) return; I._gab375 = true;
    I.registrar({ id: 'gab375-parte', prioridade: 28, alvo(m, v) { const o = alvo(m); if (!o || (ehOD(o) && m.movel)) return null; const a = acaoDe(v, o, sob(v, o, v._engine.centerRay(v._camera))); return a ? { rotulo: a.rotulo, executar: () => a.fazer(false) } : null; } });
    I.registrar({ id: 'gab375-mexer', prioridade: 26, alvo(m, v) { const o = alvo(m); return o ? { rotulo: '🖱️ mexer nas peças (clicar direto nelas)', executar: () => entrar(v, o) } : null; } });
    I.registrar({ id: 'gab375-janela', prioridade: 22, alvo(m, v) { const o = alvo(m); return o && ehOD(o) && pecasOD(o).length ? { rotulo: '🧰 abrir a janela de peças do computador', executar: () => { soltarPonteiro(); janela(v, o); } } : null; } });
    I.registrar({ id: 'gab375-props', prioridade: 21, alvo(m, v) { const o = alvo(m); return o && ehOD(o) && typeof v._openObjectProperties3D === 'function' ? { rotulo: '📋 propriedades', executar: () => { soltarPonteiro(); v._openObjectProperties3D(o); } } : null; } });
    P3().encaixesExternos = P3().encaixesExternos || []; P3().encaixesExternos.push(encaixesOD);
  }
  registrar();

  /* ═════════════ janela de peças dos Gabinetes 9 a 12 ═════════════ */
  let jan = null;
  function janela(v, o) {
    if (ehPC(o)) { PCSimUI.abrirBancada(o.id, v && v._engine ? v : null); return; }
    if (jan) jan.el.remove(); const el = document.createElement('div'); el.className = 'gab375-janela'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Peças do computador');
    el.style.cssText = 'position:fixed;right:24px;top:90px;width:340px;max-width:calc(100vw - 24px);max-height:calc(100vh - 130px);overflow:auto;z-index:9400;background:var(--surface,#1e2128);color:var(--text,#e8eaed);border:1px solid var(--border,#3a3f4a);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.45);font-size:13px';
    document.body.appendChild(el); jan = { el, id: o.id, v }; janelaAtualizar();
    el.addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.stopPropagation(); fecharJanela(); } });
    el.addEventListener('pointerdown', (e) => { const c = e.target.closest('.gab375-cab'); if (!c || e.target.closest('button')) return; const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (q) => { el.style.right = 'auto'; el.style.left = Math.max(0, Math.min(innerWidth - 80, q.clientX - dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 40, q.clientY - dy)) + 'px'; }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); e.preventDefault(); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const x = objDe(jan.v, jan.id) || o, a = b.dataset.a, id = b.dataset.i; if (a === 'x') return fecharJanela(); if (a === 'tampa') tampaOD(jan.v, x); else if (a === 'tirar') tirarOD(jan.v, x, id); else if (a === 'por') porOD(jan.v, x, id); else if (a === 'mao') { if (!abertoOD(x)) tampaOD(jan.v, x); tirarOD(jan.v, x, id, true); } else if (a === 'mexer') { const vv = jan.v; fecharJanela(); entrar(vv, x); } janelaAtualizar(); });
  }
  function fecharJanela() { if (jan) jan.el.remove(); jan = null; }
  function janelaAtualizar() {
    if (M) M.sujo = true; if (!jan) return; const o = objDe(jan.v, jan.id); if (!o) return fecharJanela(); const no3D = !!(jan.v && jan.v._engine && jan.v._running), ab = abertoOD(o), bt = (a, i, t, tt) => `<button type="button" class="btn sm secondary" data-a="${a}" data-i="${i}" title="${tt}">${t}</button>`;
    jan.el.innerHTML = `<div class="gab375-cab" style="display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--border,#3a3f4a);cursor:move;position:sticky;top:0;background:inherit"><b style="flex:1">🧰 Peças — ${esc(nomeDe(o))}</b>${bt('x', '', '✕', 'Fechar (Esc)')}</div><div style="padding:8px 10px"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${bt('tampa', '', ab ? '🪟 Fechar a tampa' : '🪟 Abrir a tampa', 'Abre ou fecha a tampa do gabinete')}${no3D ? bt('mexer', '', '🖱️ Mexer nas peças', 'Clicar direto nas peças no 3D') : ''}</div>`
      + pecasOD(o).map((p) => { const f = semPeca(o, p.id); return `<div style="display:flex;gap:6px;align-items:center;padding:4px 0;border-top:1px solid var(--border,#3a3f4a)"><span style="flex:1;${f ? 'opacity:.6' : ''}">${esc(p.rot)}${f ? ' <small>(fora do gabinete)</small>' : ''}</span>${f ? bt('por', p.id, 'Colocar', 'Coloca a peça no lugar') : (no3D ? bt('mao', p.id, '🖐', 'Tira e fica na mão, no 3D') : '') + bt('tirar', p.id, 'Tirar', 'Tira a peça do gabinete')}</div>`; }).join('') + '</div>';
  }

  /* ═════════════ MEXER NAS PEÇAS (ponteiro solto) ═════════════ */
  let M = null;
  /* [378ª] o mini PC é deitado: as peças se veem de cima, e não há "outro lado", "outra tampa" nem painel da frente à parte */
  const deitado = (o) => o.tipo === 'pc_mini' || (ehOD(o) && modeloOD(o) === 'mini_pc');
  const LADOS_D = { cima: ['De cima', 0, 1], frente: ['Frente', 0, 1], esq: ['Lado esquerdo', -1, 0.05], tras: ['Conexões (traseira)', 0, -1], dir: ['Lado direito', 1, 0.05] };
  const LADOS = { esq: ['Lado das peças', -1, 0.05], tras: ['Conexões (traseira)', 0, -1], dir: ['Outro lado', 1, 0.05], frente: ['Frente', 0, 1] };
  function entrar(v, o) {
    if (!v || !v._engine || !v._camera || M) return; soltarPonteiro();
    const T = v._engine.THREE, g = grupoDe(v, o), bx = g ? new T.Box3().setFromObject(g) : null, c = bx && !bx.isEmpty() ? bx.getCenter(new T.Vector3()) : new T.Vector3(o.x, (o.elevacao || 0) + 0.25, o.y), s = bx && !bx.isEmpty() ? bx.getSize(new T.Vector3()).length() : 0.6;
    const cam = v._camera; M = { v, id: o.id, c, dist: Math.max(0.35, s * 1.08), az: 0, el: 0.18, volta: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }, h: null, a: null, sujo: true, t: 0, arr: null };
    const cv = v._engine.canvas || v._engine.renderer.domElement; M.cv = cv;
    M.caixa = new T.Box3Helper(new T.Box3(), 0x22d3ee); M.caixa.material.depthTest = false; M.caixa.renderOrder = 20; M.caixa.visible = false; M.caixa.raycast = () => {}; v._engine._group.add(M.caixa);
    lado(deitado(o) ? 'cima' : 'esq'); barra(); M.dist /= 1 - 0.8 * (M.fora || 0); ouvir(true); gancho(v); refazer(v, o);
  }
  function lado(k) { const o = objDe(M.v, M.id); if (!o) return; const L = (deitado(o) ? LADOS_D : LADOS)[k], a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0); M.az = Math.atan2(L[1], L[2]) + a; M.el = !deitado(o) ? 0.18 : k === 'cima' ? 1.15 : k === 'tras' ? 0.35 : 0.6; }
  function sair() {
    if (!M) return; const m = M; ouvir(false); if (P3()) { if (P3()._mao) P3().soltar(true); P3()._ndc = null; } M = null; if (m.caixa.parent) m.caixa.parent.remove(m.caixa); m.caixa.geometry.dispose(); m.caixa.material.dispose(); if (m.barra) m.barra.remove(); if (m.dica) m.dica.remove(); m.cv.style.cursor = '';
    Object.assign(m.v._camera, m.volta); { const o = objDe(m.v, m.id); if (o) refazer(m.v, o); } if (m.v._vel) { m.v._vel.x = m.v._vel.y = m.v._vel.z = 0; }
  }
  function gancho(v) {
    if (v._gab375) return; v._gab375 = true; const u = v._update;
    v._update = function () { const r = u.apply(this, arguments); if (M && M.v === this) { try { quadro(); } catch (e) { console.warn('[gabinete] mexer nas peças', e); } } return r; };
  }
  function quadro() {
    const v = M.v, cam = v._camera, ce = Math.cos(M.el), P = { x: M.c.x + Math.sin(M.az) * ce * M.dist, y: Math.max(0.06, M.c.y + Math.sin(M.el) * M.dist), z: M.c.z + Math.cos(M.az) * ce * M.dist };
    const fx = M.c.x - P.x, fy = M.c.y - P.y, fz = M.c.z - P.z; Object.assign(cam, P); cam.yaw = Math.atan2(-fx, fz) * SINAL.yaw; cam.pitch = (Math.atan2(fy, Math.hypot(fx, fz)) - (M.desce || 0)) * SINAL.pitch;
    if (v._vel) { v._vel.x = v._vel.y = v._vel.z = 0; } v._grounded = true;
    if (document.pointerLockElement) soltarPonteiro();
    const ag = performance.now(); if ((M.sujo || M.moveu) && ag - M.t > 70 && !M.arr) { M.t = ag; M.sujo = M.moveu = false; olhar(); }
    if (ag - (M.tb || 0) > 500) { M.tb = ag; barra(); }
  }
  const SINAL = { yaw: 1, pitch: 1 };
  /* sentido de yaw/pitch da câmera do app (medido uma vez com o próprio raio do centro) */
  function calibrar(v) { const e = v._engine, c = Object.assign({}, v._camera, { yaw: 0.3, pitch: 0 }), a = e.centerRay(c).dir; SINAL.yaw = a.x < 0 ? 1 : -1; c.yaw = 0; c.pitch = 0.3; SINAL.pitch = e.centerRay(c).dir.y > 0 ? 1 : -1; }
  function raioDoMouse(v) { return M.ndc && v._engine.rayFromScreenPoint ? v._engine.rayFromScreenPoint(M.ndc.x, M.ndc.y) : null; }
  /* memória, cabo e porta têm poucos milímetros: se o ponteiro está sobre uma parte grande (ou vazio), vale a pequena que passa a ~6 px dele */
  const MIUDA = /^(porta:|cabo:|peca:(ram|m2|nic|cpu|painelFrontal)|peca375:(ram|m2))/;
  function sobPerto(v, o, r) {
    const h = sob(v, o, r); if (h && h.parte && MIUDA.test(h.parte)) return h; const q = M.cv.getBoundingClientRect(), dx = 12 / Math.max(200, q.width), dy = 12 / Math.max(200, q.height);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h2 = sob(v, o, v._engine.rayFromScreenPoint(M.ndc.x + a * dx, M.ndc.y + b * dy)); if (h2 && h2.parte && MIUDA.test(h2.parte)) { h2.perto = [M.ndc.x + a * dx, M.ndc.y + b * dy]; return h2; } }
    return h;
  }
  function olhar() {
    const v = M.v, o = objDe(v, M.id); if (!o) return sair(); const r = raioDoMouse(v); M.caixa.visible = false; M.h = M.a = null; let txt = '';
    if (r && P3()._mao) txt = P3()._mao.snap || P3()._mao.ext297 || P3()._mao.alvo ? '🟢 clique para encaixar' : '';
    else if (r) { const T = v._engine.THREE; M.h = sobPerto(v, o, r); M.a = acaoDe(v, o, M.h); if (M.a) { txt = M.a.rotulo; const b = caixaDe(T, v, o, M.h); if (b) { M.caixa.box.copy(b); M.caixa.visible = true; M.caixa.updateMatrixWorld(true); } } }
    M.cv.style.cursor = txt ? 'pointer' : 'grab';
    if (!M.dica) { M.dica = document.createElement('div'); M.dica.className = 'gab375-dica'; M.dica.style.cssText = 'position:fixed;z-index:9300;pointer-events:none;background:rgba(15,23,42,.94);color:#e2e8f0;border:1px solid #22d3ee;border-radius:7px;padding:4px 8px;font:13px system-ui;max-width:320px'; document.body.appendChild(M.dica); }
    M.dica.style.display = txt ? '' : 'none'; if (txt) { M.dica.textContent = txt; M.dica.style.left = Math.min(innerWidth - 330, M.px + 16) + 'px'; M.dica.style.top = Math.min(innerHeight - 40, M.py + 18) + 'px'; }
  }
  function caixaDe(T, v, o, h) {
    const g = ehPC(o) ? (v._engine._pcRuntime.get(o.id) || {}).grupo : grupoDe(v, o); if (!g) return null; const b = new T.Box3(), t = new T.Box3();
    g.traverse((n) => { if (!n.isMesh || !n.geometry || n.visible === false) return; let q = n, p = null; while (q && q !== g.parent) { const u = q.userData || {}; if (ehPC(o) ? u.pcParte : u.parte === h.parte) { p = ehPC(o) ? u.pcParte : u.parte; break; } if (h.movel && q === h.movel) { p = h.parte; break; } q = q.parent; } if (p !== h.parte) return; t.setFromObject(n); b.union(t); });
    if (b.isEmpty()) { b.setFromCenterAndSize(h.ponto, new T.Vector3(0.02, 0.02, 0.02)); } return b.expandByScalar(0.002);
  }
  function clicar() {
    const v = M.v, o = objDe(v, M.id), m = P3()._mao; if (!o) return sair();
    if (m) { P3()._ndc = M.ndc; P3()._atualizarMao(v); if (m.tipo === 'peca' && !m.snap && !m.ext297) { const h = sob(v, o, raioDoMouse(v)); if (h) { toast('Aponte para o encaixe verde da peça, ou clique fora do gabinete para deixá-la ali.', 'error'); return; } P3()._cliqueMao(true); } else P3()._cliqueMao(); M.sujo = true; return; }
    olhar(); if (M.a) { const a = M.a; if (M.h && M.h.perto) P3()._ndc = { x: M.h.perto[0], y: M.h.perto[1] }; try { a.fazer(true); } catch (e) { console.warn('[gabinete] clique', e); } if (P3()._mao) P3()._ndc = M.ndc; setTimeout(() => { if (M) M.sujo = true; }, 250); }
  }
  const EV = {
    pointerdown(e) { if (!M || e.target !== M.cv) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.button === 2) { if (P3()._mao) P3().cancelar(); return; } M.arr = { x: e.clientX, y: e.clientY, az: M.az, el: M.el, andou: false }; },
    pointermove(e) { if (!M) return; const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329()) || M.cv.getBoundingClientRect()); M.px = e.clientX; M.py = e.clientY; M.ndc = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) }; M.moveu = true; P3()._ndc = M.ndc;
      if (M.arr) { const dx = e.clientX - M.arr.x, dy = e.clientY - M.arr.y; if (Math.hypot(dx, dy) > 5) M.arr.andou = true; if (M.arr.andou) { M.az = M.arr.az - dx * 0.008; M.el = Math.max(-1.2, Math.min(1.45, M.arr.el + dy * 0.008)); if (M.dica) M.dica.style.display = 'none'; } } },
    pointerup(e) { if (!M || !M.arr) return; const a = M.arr; M.arr = null; e.stopImmediatePropagation(); if (!a.andou && e.button === 0) { EV.pointermove(e); clicar(); } },
    wheel(e) { if (!M || e.target !== M.cv) return; e.preventDefault(); e.stopImmediatePropagation(); M.dist = Math.max(0.18, Math.min(3, M.dist * (e.deltaY > 0 ? 1.12 : 0.89))); M.moveu = true; },
    keydown(e) { if (!M || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (P3()._mao) P3().cancelar(); else sair(); } else if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); clicar(); } },
    click(e) { if (M && e.target === M.cv) { e.preventDefault(); e.stopImmediatePropagation(); } },
  };
  ['mousedown', 'mouseup', 'dblclick', 'contextmenu'].forEach((k) => { EV[k] = EV.click; });
  function ouvir(liga) { Object.keys(EV).forEach((k) => (liga ? window.addEventListener(k, EV[k], { capture: true, passive: false }) : window.removeEventListener(k, EV[k], { capture: true }))); if (liga) calibrar(M.v); }
  function barra() {
    const v = M.v, o = objDe(v, M.id); if (!o) return sair(); const pc = ehPC(o), d = pc ? S().dadosPC(o) : null, ab = pc ? d.tampaAberta : abertoOD(o);
    const bt = (a, t, tt, on) => `<button type="button" class="btn sm${on ? '' : ' secondary'}" data-a="${a}" title="${tt}">${t}</button>`;
    const h = `<div style="flex-basis:100%;text-align:center"><b>🖱️ Mexendo em ${esc(nomeDe(o))}</b> <small style="opacity:.8">clique na parte · arraste para girar · roda aproxima · Esc sai</small></div>`
      + ((l) => Object.keys(l).map((k) => bt('l-' + k, l[k][0], k === 'cima' ? 'Olhar de cima' : 'Olhar por este lado')).join(''))(deitado(o) ? LADOS_D : LADOS)
      + '<span style="width:1px;align-self:stretch;background:#475569"></span>' + bt('t', ab ? '🪟 Pôr a tampa' : '🪟 Tirar a tampa', o.tipo === 'pc_mini' ? 'A tampa sai junto com o painel da frente' : 'Tampa do lado das peças', ab)
      + (pc ? (o.tipo === 'pc_mini' ? '' : bt('td', o.pc && o.pc.tampaDirAberta ? '🪟 Pôr a outra tampa' : '🪟 Tirar a outra tampa', 'Tampa do lado dos cabos', o.pc && o.pc.tampaDirAberta) + bt('f', o.pc && o.pc.frenteFora ? '🔲 Pôr a frente' : '🔲 Tirar a frente', 'Painel da frente', o.pc && o.pc.frenteFora)) + bt('p', o.pc && o.pc.ligado ? '⏻ Desligar' : '⏻ Ligar', 'Botão POWER', o.pc && o.pc.ligado) : '')
      + bt('j', '🧰 Janela de peças', 'Lista de todas as peças') + bt('x', '✕ Sair', 'Sair (Esc)');
    if (!M.barra) { M.barra = document.createElement('div'); M.barra.className = 'gab375-barra'; M.barra.style.cssText = 'position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:75;display:flex;flex-wrap:wrap;gap:5px;justify-content:center;align-items:center;max-width:min(860px,96%);background:rgba(15,23,42,.94);color:#e2e8f0;border:1px solid #475569;border-radius:12px;padding:8px 10px;font:13px system-ui';
      const ct = v._container; (ct.querySelector('.view3d-wrap') || ct).appendChild(M.barra);
      M.barra.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || !M) return; const a = b.dataset.a, x = objDe(M.v, M.id); if (a === 'x') return sair(); if (a.indexOf('l-') === 0) lado(a.slice(2)); else if (a === 't') { if (ehPC(x)) S().alternarTampa(x.id); else tampaOD(M.v, x); } else if (a === 'td') S().alternarTampaDir366(x.id); else if (a === 'f') frente(M.v, x); else if (a === 'p') S().alternarEnergia(x.id); else if (a === 'j') janela(M.v, x); M.sujo = true; setTimeout(() => { if (M) { M.sujo = true; barra(); } }, 120); }); }
    if (M.barra._h !== h) { M.barra._h = h; M.barra.innerHTML = h; }
    /* [378ª] a barra cobria o pé do gabinete (a fonte de baixo não recebia o clique): a câmera mira mais baixo, e o gabinete fica no meio do espaço livre */
    const q = (v._caixaImagem3D329 && v._caixaImagem3D329()) || M.cv.getBoundingClientRect(), f = q.height > 50 ? Math.max(0, Math.min(0.5, (q.top + q.height - M.barra.getBoundingClientRect().top) / q.height)) : 0;
    if (Math.abs(f - (M.fora || 0)) > 0.01 && v._engine.rayFromScreenPoint) { M.fora = f; const a = v._engine.rayFromScreenPoint(0, 0).dir, b = v._engine.rayFromScreenPoint(0, f).dir, n = (k) => Math.hypot(k.x, k.y, k.z) || 1; M.desce = Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y + a.z * b.z) / n(a) / n(b)))); M.moveu = true; }
  }
  window.GabineteMexer375 = { entrar, sair, janela, fecharJanela, cuidaDoE, sob, acaoDe, tampaOD, tirarOD, porOD, pecasOD, abertoOD, eh, get ativo() { return M; } };
})();
