/* js/objeto-cor-material-clareza.js — [335ª] COR, MATERIAL E TEXTURA dos objetos: o que vale onde, aplicação na hora e "Cor de fábrica"
 * (window.CorMaterial335).
 *
 * Pedido (334ª, pendente; a 335ª pediu "Tudo o que ficou pendente da última rodada faça. Desta vez, finalize tudo, antes de prosseguirmos
 * para mais atualizações."): deixar claro o que cada campo de cor/material/textura muda, aplicar na hora, o "Cor de fábrica" voltar a
 * amostra do Preenchimento e do Contorno, e uma seção na documentação/apresentação explicando esta parte.
 *
 *   • QUADRO "🎨 O que vale agora" na janela do objeto (logo abaixo do Contorno): diz, para ESTE objeto, o que o Preenchimento faz no 2D e
 *     no 3D, o que o Contorno faz, qual material está valendo e se há textura carregada. A ordem de prioridade no 3D é:
 *       🖼️ textura carregada (imagem)  >  Material (lista / Biblioteca)  >  cor do Preenchimento  >  cores de fábrica do modelo.
 *     Campo que não tem efeito no 3D com a combinação atual fica marcado ("só no 2D" / "coberto pela textura").
 *   • TEXTURA CARREGADA passa a aparecer de verdade no 3D: antes ela só valia em peças com material "Standard" — nas peças Lambert (a maioria
 *     dos objetos simples) e nos modelos detalhados (armário, mesa…) a imagem era ignorada. Agora cobre o objeto (ou só o corpo, quando
 *     "Aplicar em" = Só no corpo), com a imagem como é; "Tingir a textura com a cor do Preenchimento" (opcional) multiplica pela cor.
 *   • "↺ Cor de fábrica" ao lado do Preenchimento (todos os objetos) e o ↺ das Cores rápidas: voltam a cor do modelo e ATUALIZAM as amostras
 *     do Preenchimento e do Contorno na hora (antes a amostra continuava mostrando a cor tirada); o contorno volta a acompanhar o
 *     Preenchimento. "↺" ao lado do Contorno: só o contorno volta a acompanhar o Preenchimento.
 *   • Documentação do app (Configurações 2D › 📖): itens "🎨 Cor, material e textura" na área Janelas de propriedades + uma dica de uso.
 * JavaScript global puro; sem dependências; funciona em file:///.
 */
(function () {
  'use strict';
  const HEX = /^#[0-9a-fA-F]{6}/;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ───────────── cor de fábrica e estado ───────────── */
  function corFabrica(o) {
    try { const d = window.Mapping && Mapping.defaultShapeForTipo ? Mapping.defaultShapeForTipo(o.tipo) : null; if (d && HEX.test(d.cor || '')) return d.cor.slice(0, 7).toLowerCase(); } catch (e) { /* ignora */ }
    return null;
  }
  function matPadraoDe(o) { try { const d = window.ObjectTypes && ObjectTypes.get ? ObjectTypes.get(o.tipo) : null; return d && typeof d.materialPadrao === 'function' ? d.materialPadrao(o) : null; } catch (e) { return null; } }
  const ehOD = (o) => !!(window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]);
  function corPropria(o) {
    if (!(typeof o.cor === 'string' && HEX.test(o.cor))) return false;
    const f = corFabrica(o); return !(f && o.cor.slice(0, 7).toLowerCase() === f);
  }
  const semTex364 = () => { try { const V = window.View3D, E = V && V._engine; if (E && E._config) return !!E._config.semTexturas3D; const C = window.MapConfig && MapConfig.get3D ? MapConfig.get3D() : null; return !!(C && C.semTexturas3D); } catch (e) { return false; } };
  function estado(o) {
    const v = typeof o.material284 === 'string' ? o.material284 : '', BM = window.BibliotecaMateriais, bib = v.indexOf('bib:') === 0 && BM && BM.MAT ? BM.MAT[v.slice(4)] : null;
    const tex = !!o.texturaUrl, tinge = !!o.texturaTinge335, od = ehOD(o), def = window.ObjectTypes && ObjectTypes.get ? ObjectTypes.get(o.tipo) : null;
    let mat = 'modelo', matNome = 'o do modelo', cor3d;
    if (v === 'padrao') { mat = 'padrao'; matNome = 'Material padrão (liso)'; }
    else if (v === 'cor') { mat = 'padrao'; matNome = 'Cor do Preenchimento (só a cor)'; }   /* [364ª D] */
    else if (v === 'concreto' || v === 'lavado') { mat = 'concreto'; matNome = v === 'lavado' ? 'Concreto lavado' : 'Concreto aparente'; }
    else if (v.indexOf('tex:') === 0) { mat = 'textura-editor'; matNome = 'textura do Editor de texturas'; }
    else if (bib) { mat = bib.pintavel ? 'bib-pintavel' : 'bib'; matNome = bib.rotulo; }
    else if (v) { mat = 'outro'; matNome = v; }
    if (tex) cor3d = tinge ? 'tinge a imagem carregada (multiplica as cores dela)' : 'não muda o 3D — a imagem carregada aparece como é (marque "Tingir" para misturar)';
    else if (mat === 'textura-editor') cor3d = 'não muda o 3D — a textura do Editor tem as cores dela';
    else if (mat === 'bib') cor3d = 'não muda o 3D — "' + matNome + '" tem cor própria (só os materiais pintáveis, como MDF branco, aço pintado e plásticos, usam a cor)';
    else if (mat === 'bib-pintavel') cor3d = 'é a cor da tinta do material "' + matNome + '"';
    else if (mat === 'padrao') cor3d = 'pinta o objeto inteiro (material liso, só a cor)';
    else if (mat === 'concreto') cor3d = 'tinge o concreto';
    else if (od) cor3d = corPropria(o) ? (semTex364() ? 'pinta as peças PINTÁVEIS e, com as texturas desligadas, as peças de textura (madeira, tecido…) ficam com esta cor, lisas; metal e vidro mantêm a cor real' : 'pinta as peças PINTÁVEIS e TINGE as peças com textura (madeira, tecido…: a textura × esta cor); metal e vidro mantêm a cor real') : 'cores de fábrica do modelo (nenhuma cor escolhida)';
    else if (def && typeof def.aplicarMaterial === 'function') cor3d = 'pinta o corpo da peça (suportes e conexões mantêm o material deles)';
    else cor3d = 'pinta o objeto no 3D';
    const ignora3d = /^não muda o 3D/.test(cor3d);
    return { v, mat, matNome, tex, tinge, od, cor3d, ignora3d, proprio: corPropria(o), contornoProprio: typeof o.corContorno === 'string' && HEX.test(o.corContorno) };
  }

  /* ───────────── gravar (todas as cópias do objeto), salvar, refazer no 3D e redesenhar o 2D ───────────── */
  function mapas() { const V = window.View3D, M = window.MapView; return [V && V._container && V._map, V && V._engine && V._engine.mapData, M && M._map].filter(Boolean); }
  function objDe(id) { for (const m of mapas()) { const o = (m.objects || []).find((x) => x && String(x.id) === String(id)); if (o) return o; } return null; }
  let _tS = 0;
  function gravar(id, patch, rotulo) {
    const vistos = new Set();
    mapas().forEach((m) => (m.objects || []).forEach((o) => { if (!o || String(o.id) !== String(id) || vistos.has(o)) return; vistos.add(o); Object.keys(patch).forEach((k) => { if (patch[k] == null) delete o[k]; else o[k] = patch[k]; }); }));
    clearTimeout(_tS); _tS = setTimeout(() => { try { const M = window.MapView, V = window.View3D; if (M && M._map && typeof M._saveMap === 'function') M._saveMap(rotulo || '🎨 Cor'); else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 120);
    refazer(id);
  }
  function refazer(id) {
    try { const V = window.View3D, e = V && V._engine; if (e && V._container && V._container.isConnected) { const o = (e.mapData && (e.mapData.objects || []).find((x) => x && String(x.id) === String(id))) || objDe(id); if (o) e.rebuildObjectIncremental(o); } } catch (e) { /* ignora */ }
    try { if (window.MapView) { MapView._redrawDirty = true; if (typeof MapView._redraw === 'function' && MapView._renderer) MapView._redraw(); } } catch (e) { /* ignora */ }
  }

  /* ───────────── motor 3D: textura carregada vale em qualquer objeto ───────────── */
  const _tex = new Map(), _mats = new Map();
  function texturaDe(T, url) {
    let t = _tex.get(url); if (t) return t;
    t = new T.TextureLoader().load(url); t.wrapS = t.wrapT = T.RepeatWrapping; if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    if (_tex.size > 40) _tex.delete(_tex.keys().next().value);
    _tex.set(url, t); return t;
  }
  let _nUrl = 0; const _idUrl = new Map();
  const idDaUrl = (u) => { if (!_idUrl.has(u)) _idUrl.set(u, ++_nUrl); return _idUrl.get(u); };
  function materialTex(engine, o, velho) {
    const T = engine.THREE, cl = (x) => Math.max(0, Math.min(1, +x));
    const cor = o.texturaTinge335 && typeof o.cor === 'string' && HEX.test(o.cor) ? o.cor.slice(0, 7) : '#ffffff';
    const rug = o.rugosidade != null ? cl(o.rugosidade) : 0.8, met = o.metalico != null ? cl(o.metalico) : 0, op = o.opacidade != null ? cl(o.opacidade) : 1;
    const lado = velho && velho.side != null ? velho.side : T.FrontSide;
    const ch = [idDaUrl(o.texturaUrl), cor, rug, met, op, lado].join('|');
    let m = _mats.get(ch); if (m) return m;
    m = new T.MeshStandardMaterial({ map: texturaDe(T, o.texturaUrl), color: new T.Color(cor), roughness: rug, metalness: met, side: lado, transparent: op < 0.999, opacity: op });
    m.userData = { compartilhado: true, odCompartilhado: true, _texturaUrlAplicada: 'ccm335' };
    if (_mats.size > 80) _mats.delete(_mats.keys().next().value);
    _mats.set(ch, m); return m;
  }
  function aplicarTextura(engine, o, nodes) {
    if (!o || !o.texturaUrl || !engine || !engine.THREE) return;
    const malhas = [];
    (nodes || []).forEach((n) => n && n.traverse && n.traverse((x) => { if (x.isMesh && x.material && !(x.userData && (x.userData.semPick || x.userData.vpMarca || x.userData.rp284Marca || x.userData.semTinta))) malhas.push(x); }));
    const soCorpo = o.materialAlvo === 'corpo' && malhas.some((x) => x.userData && x.userData.tinta);
    malhas.forEach((x) => {
      if (soCorpo && !x.userData.tinta) return;
      const troca = (mm) => { if (!mm || mm.isMeshBasicMaterial || mm.isShaderMaterial || mm.isPointsMaterial || mm.isLineBasicMaterial || mm.isSpriteMaterial) return mm; if (mm.transparent && mm.opacity < 0.95) return mm; /* vidro continua vidro */ return materialTex(engine, o, mm); };
      x.material = Array.isArray(x.material) ? x.material.map(troca) : troca(x.material);
    });
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype._applyObjMaterialOverride !== 'function') return false;
    const a0 = E.prototype._applyObjMaterialOverride; if (a0._ccm335) return true;
    if (!a0._bib296 && Date.now() - _t0 < 8000) return false;   /* espera a Biblioteca de materiais embrulhar primeiro (este fica por fora) */
    E.prototype._applyObjMaterialOverride = function (obj, childrenBefore) {
      const r = a0.apply(this, arguments);
      try { if (obj && obj.texturaUrl && this._group) aplicarTextura(this, obj, this._group.children.slice(childrenBefore)); } catch (e) { console.warn('[CorMaterial335] textura', e); }
      return r;
    };
    Object.keys(a0).forEach((k) => { E.prototype._applyObjMaterialOverride[k] = a0[k]; });
    E.prototype._applyObjMaterialOverride._ccm335 = true;
    return true;
  }
  const _t0 = Date.now();
  (function tentar() { if (!instalarMotor()) setTimeout(tentar, 300); })();

  /* ───────────── janela do objeto: quadro "o que vale agora", marcas e botões de fábrica ───────────── */
  function estilo() {
    if (document.getElementById('ccm335-css')) return;
    const st = document.createElement('style'); st.id = 'ccm335-css';
    st.textContent = '.ccm335{margin:4px 0 8px;padding:7px 9px;border-radius:8px;border:1px solid rgba(250,204,21,.35);background:rgba(250,204,21,.07);font-size:12px;line-height:1.45}'
      + '.ccm335 b{font-weight:700}.ccm335 .ccm-l{margin:1px 0}.ccm335 .ccm-ord{opacity:.75;font-size:11.5px;margin-top:4px}.ccm335 a{color:var(--primary,#60a5fa);cursor:pointer;text-decoration:underline}'
      + '.ccm335-nota{display:block;font-size:11px;opacity:.8;font-weight:400;color:#facc15}.ccm335-apagado input[type=color]{opacity:.55}'
      + '.ccm335-fab{padding:1px 6px!important;min-height:0!important;font-size:12px!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  function nota(lab, txt) {
    if (!lab) return; let n = lab.querySelector(':scope > span:first-child .ccm335-nota');
    const sp = lab.querySelector(':scope > span:first-child'); if (!sp) return;
    if (!txt) { if (n) n.remove(); return; }
    if (!n) { n = document.createElement('span'); n.className = 'ccm335-nota'; sp.appendChild(n); }
    if (n.textContent !== txt) n.textContent = txt;
  }
  function atualizarPainel(pn) {
    const o = objDe(pn.dataset.entityId), ic = pn.querySelector('#obj-cor'); if (!o || !ic) return;
    const s = estado(o), labCor = ic.closest('label'), icc = pn.querySelector('#obj-cor-contorno'), labCont = icc && icc.closest('label');
    const sel = pn.querySelector('#obj-mat284'), labMat = sel && sel.closest('label');
    /* marcas nos campos */
    nota(labCor, s.ignora3d ? (s.tex ? '3D: coberto pela textura' : '3D: o material tem cor própria') + ' · vale no 2D' : '');
    if (labCor) labCor.classList.toggle('ccm335-apagado', s.ignora3d);
    nota(labCont, 'só no 2D (linha em volta)' + (s.contornoProprio ? '' : ' · acompanha o Preenchimento'));
    nota(labMat, s.tex ? 'coberto pela 🖼️ textura carregada' : '');
    /* amostras: mostram o que está valendo (cor escolhida ou a de fábrica) */
    const fab = corFabrica(o) || (matPadraoDe(o) || {}).cor || '#8a92a3', vCor = (s.proprio || (typeof o.cor === 'string' && HEX.test(o.cor))) ? o.cor.slice(0, 7) : fab;
    if (document.activeElement !== ic && ic.value.toLowerCase() !== vCor.toLowerCase()) ic.value = vCor;
    if (icc && document.activeElement !== icc) { const vc = s.contornoProprio ? o.corContorno.slice(0, 7) : vCor; if (icc.value.toLowerCase() !== vc.toLowerCase()) icc.value = vc; }
    /* botões ↺ */
    if (labCor && !pn.querySelector('#obj-cor-original')) {
      let b = labCor.querySelector('.ccm335-fab-cor');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm ccm335-fab ccm335-fab-cor'; b.textContent = '↺'; b.title = 'Cor de fábrica: tira a cor escolhida (Preenchimento e Contorno) e volta às cores do modelo'; ic.insertAdjacentElement('afterend', b); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); corDeFabrica(pn); }); }
      b.style.visibility = s.proprio || s.contornoProprio ? '' : 'hidden';
    }
    if (labCont && icc) {
      let b = labCont.querySelector('.ccm335-fab-cont');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm ccm335-fab ccm335-fab-cont'; b.textContent = '↺'; b.title = 'Contorno de fábrica: volta a acompanhar o Preenchimento';
        const w = document.createElement('span'); w.style.cssText = 'display:inline-flex;gap:4px;align-items:center'; icc.parentNode.insertBefore(w, icc); w.appendChild(icc); w.appendChild(b);
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); const ob = objDe(pn.dataset.entityId); if (!ob) return; gravar(ob.id, { corContorno: null }, '🎨 Contorno de fábrica'); atualizarPainel(pn); toast('↺ Contorno de fábrica: acompanha o Preenchimento.'); }); }
      b.style.visibility = s.contornoProprio ? '' : 'hidden';
    }
    /* quadro */
    let q = pn.querySelector('.ccm335');
    if (!q) { q = document.createElement('div'); q.className = 'ccm335'; const ref = labCont || labCor; ref.parentNode.insertBefore(q, ref.nextSibling); q.addEventListener('pointerdown', (e) => e.stopPropagation()); }
    const h = '<div class="ccm-l"><b>🎨 O que vale agora</b> · <a class="ccm-doc" title="Abre a documentação desta parte">o que é cada campo?</a></div>'
      + '<div class="ccm-l">• <b>Preenchimento</b> — 2D: fundo do desenho. 3D: ' + esc(s.cor3d) + '.</div>'
      + '<div class="ccm-l">• <b>Contorno</b> — só no 2D' + (s.contornoProprio ? ' (cor própria)' : ' (acompanha o Preenchimento)') + '.</div>'
      + '<div class="ccm-l">• <b>Material</b> — ' + esc(s.matNome) + (s.tex ? ' <i>(coberto pela textura)</i>' : '') + '.</div>'
      + '<div class="ccm-l">• <b>Textura carregada</b> — ' + (s.tex ? '🖼️ sim: cobre ' + (o.materialAlvo === 'corpo' ? 'só o corpo' : 'o objeto') + ' no 3D (no 2D não aparece)' + ' <label style="display:inline-flex;gap:4px;align-items:center;margin-left:4px"><input type="checkbox" class="ccm-tinge"' + (s.tinge ? ' checked' : '') + '>Tingir com a cor do Preenchimento</label>' : 'nenhuma') + '.</div>'
      + '<div class="ccm-ord">Prioridade no 3D: 🖼️ textura carregada › Material › cor do Preenchimento › cores de fábrica do modelo. Rugosidade, metálico e opacidade valem sempre. Tudo muda na hora.</div>';
    if (q._h !== h) { q.innerHTML = h; q._h = h;
      q.querySelector('.ccm-doc').addEventListener('click', () => { try { window.DocApp && DocApp.abrir({ k: 'paineis:cor-material-335' }); } catch (e) { /* ignora */ } });
      const tg = q.querySelector('.ccm-tinge'); if (tg) tg.addEventListener('change', () => { const ob = objDe(pn.dataset.entityId); if (ob) { gravar(ob.id, { texturaTinge335: tg.checked || null }, '🖼️ Tingir textura'); atualizarPainel(pn); } });
    }
  }
  const toast = (m) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { duration: 1700 }); } catch (e) { /* ignora */ } };
  function corDeFabrica(pn) {
    const o = objDe(pn.dataset.entityId); if (!o) return;
    const orig = pn.querySelector('#obj-cor-original'); if (orig) { orig.click(); return; }   /* tipos com material padrão próprio (eletrocalhas…): o caminho deles */
    const f = corFabrica(o);
    gravar(o.id, { cor: f || null, corContorno: null }, '🎨 Cor de fábrica');
    atualizarPainel(pn); toast('↺ Cor de fábrica restaurada.');
  }
  /* ↺ das Cores rápidas (Biblioteca de materiais): passa a usar o mesmo caminho (e atualiza as amostras) */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('.bib296-cor0'); if (!b) return;
    const pn = b.closest('.map2d-props-panel[data-panel-type="object"]'); if (!pn || pn.querySelector('#obj-cor-original')) return;
    e.preventDefault(); e.stopImmediatePropagation(); corDeFabrica(pn);
  }, true);
  /* mudanças de cor, material e textura: o quadro acompanha na hora (e a cor escolhida no seletor vai para o 3D/2D sem esperar) */
  document.addEventListener('input', (e) => { const t = e.target; if (!t || !/^obj-(cor|cor-contorno)$/.test(t.id)) return; const pn = t.closest('.map2d-props-panel[data-panel-type="object"]'); if (pn) setTimeout(() => atualizarPainel(pn), 0); }, true);
  document.addEventListener('change', (e) => { const t = e.target; if (!t || !/^obj-(cor|cor-contorno|mat284)$/.test(t.id) && !(t.closest && t.closest('.bib296'))) return; const pn = t.closest('.map2d-props-panel[data-panel-type="object"]'); if (pn) setTimeout(() => atualizarPainel(pn), 30); }, true);
  document.addEventListener('click', (e) => { const t = e.target; if (!t || !t.closest || !t.closest('.bib296')) return; const pn = t.closest('.map2d-props-panel[data-panel-type="object"]'); if (pn) setTimeout(() => atualizarPainel(pn), 60); });
  function rodar() { estilo(); document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => { if (pn.isConnected && pn.querySelector('#obj-cor')) try { atualizarPainel(pn); } catch (e) { /* ignora */ } }); }
  setInterval(rodar, 700);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  /* ───────────── documentação do app ───────────── */
  (function doc() {
    const INV = window.DOC_APP_INVENTARIO, D = window.DOC_APP_DADOS; if (!INV || !Array.isArray(INV.itens)) return;
    const G = '🎨 Objeto — cor, material e textura';
    const it = (id, rotulo, desc, opcoes) => ({ k: 'paineis:' + id, area: 'paineis', grupo: G, sub: '', tipo: 'secao', id, rotulo, desc, opcoes: opcoes || [], render: '<span class="docapp-objicone">🎨</span>' });
    INV.itens.push(
      it('cor-material-335', 'Cor, material e textura — o que vale onde', 'Cada objeto tem quatro camadas de aparência. No 3D vale a de cima que estiver definida: (1) 🖼️ Textura carregada (uma imagem sua) › (2) Material (lista "Material" e Biblioteca de materiais) › (3) cor do Preenchimento › (4) cores de fábrica do modelo. Rugosidade, metálico e opacidade valem por cima de qualquer uma. No 2D valem só o Preenchimento (fundo) e o Contorno (linha). A janela do objeto mostra o quadro "🎨 O que vale agora" com o resultado para aquele objeto, e marca em amarelo o campo que não tem efeito no 3D com a combinação atual.', ['Textura carregada', 'Material', 'Preenchimento', 'Cores de fábrica']),
      it('cor-preench-335', 'Preenchimento', '2D: cor de fundo do desenho do objeto. 3D: nos objetos simples pinta o objeto; nos modelos detalhados (armário, mesa, cadeira…) pinta só as peças pintáveis (corpo, portas, tampo pintado) — madeira, metal, vidro e tecido mantêm a cor real. Com um material da Biblioteca que não é pintável (madeiras, metais crus, pedras) ou com textura, a cor não muda o 3D (só o 2D). Muda na hora, no 2D e no 3D.'),
      it('cor-contorno-335', 'Contorno', 'Só no 2D: a linha em volta do desenho. Sem cor própria, acompanha o Preenchimento; o ↺ ao lado faz voltar a acompanhar.'),
      it('cor-fabrica-335', '↺ Cor de fábrica', 'O ↺ ao lado do Preenchimento (e o ↺ das Cores rápidas) tira as cores escolhidas (Preenchimento e Contorno): o modelo volta às cores reais e as amostras do Preenchimento e do Contorno passam a mostrar a cor de fábrica na hora.'),
      it('cor-mat-335', 'Material e Biblioteca de materiais', 'A lista Material troca o material do objeto: o do modelo, Material padrão (liso, só a cor), concretos, texturas do Editor e os 37 materiais da Biblioteca (madeiras, metais, pedras, plásticos, tecidos, vidros). "Aplicar em: Só no corpo" deixa as ferragens e o vidro como são. O título da Biblioteca mostra o material escolhido.', ['Material do objeto', 'Material padrão', 'Biblioteca', 'Só no corpo']),
      it('cor-textura-335', '🖼️ Textura carregada', 'Uma imagem do seu aparelho cobre o objeto no 3D (ou só o corpo, com "Aplicar em: Só no corpo"), com as cores da imagem. "Tingir com a cor do Preenchimento" mistura a cor. Ela tem prioridade sobre o Material. No 2D a imagem não aparece. "✕ Remover textura" volta ao que estava.')
    );
    if (D && Array.isArray(D.DICAS)) D.DICAS.push({ id: 'cor-nao-muda-335', titulo: 'Troquei a cor e o objeto não mudou no 3D', onde: ['obj-cor', 'obj-mat284', 'obj-textura-input', 'Preenchimento', 'cor-material-335', 'cor-preench-335', 'area:paineis'],
      texto: 'Veja o quadro "🎨 O que vale agora" na janela do objeto. Se há textura carregada ou um material com cor própria (madeira, metal cru, pedra), a cor do Preenchimento só vale no 2D — escolha um material pintável (MDF branco, aço pintado, plástico) ou "Material padrão", ou marque "Tingir" na textura. Nos modelos detalhados a cor pinta só as peças pintáveis.' });
  })();

  window.CorMaterial335 = { estado, corFabrica, aplicarTextura, atualizarPainel };
})();
