/* =====================================================================================================================
 * js/objetos/portas-chaves.js — [281ª rodada, 23/10/2026] CHAVE ÚNICA POR PORTA/PORTÃO + TRANCAR/DESTRANCAR
 *
 * Pedido: "Cada porta, ao ser inserida no cenário, deve ter uma chave única. As portas devem poder ser trancadas/destrancadas. Portões também."
 *  • Toda PORTA do mapa (mapData.portas — todas as folhas: madeira, metal, mola, vidro…) e todo PORTÃO/porta-objeto (portão automático,
 *    porteira, porta de vidro de entrada, portão de metal, muro com portão) recebe um SEGREDO único (obj.chaveCod, ex.: "K7Q-29XM") ao ser
 *    inserido; a CHAVE correspondente (objeto 'chave' do catálogo, com a etiqueta "Porta …") vai para a MOCHILA do personagem (I).
 *    Portas antigas ganham o segredo na primeira vez que alguém tenta trancá-las.
 *  • Trancar/destrancar: com a chave certa NA MÃO, mire a fechadura (a ≤ 4 cm, encaixe verde) e aperte E; ou, com a chave na mochila ou na
 *    mão, aperte T mirando a porta/portão. Só tranca FECHADA. Trancada, a porta não abre (nem por E, clique duplo, mola ou script) e avisa
 *    "🔒 Trancada". Chave errada: "esta chave não é desta porta".
 *  • Painel da porta (2D/3D) e do portão: segredo, estado, "🔒 Trancada" (o editor pode trancar sem a chave), "🔑 Cópia da chave na mochila"
 *    e "♻ Trocar o segredo" (as chaves antigas deixam de abrir).
 *  • 2D: cadeado vermelho sobre as portas/portões trancados.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const TIPOS_OBJ = /^(portao-automatico|porteira|vidro-entrada|portao-metal)$/;
  const ehObjTrancavel = (o) => !!(o && (TIPOS_OBJ.test(o.tipo) || (o.tipo === 'muro' && /portao/.test(o.modelo || ''))) && !(o.tipo === 'vidro-entrada' && o.modelo === 'painel'));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  function novoCod(m) {
    const usados = new Set(); ((m && m.portas) || []).forEach((d) => d.chaveCod && usados.add(d.chaveCod)); ((m && m.objects) || []).forEach((o) => o.chaveCod && usados.add(o.chaveCod));
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = ''; for (let i = 0; i < 7; i++) c += A[(Math.random() * A.length) | 0]; c = c.slice(0, 3) + '-' + c.slice(3); } while (usados.has(c)); return c;
  }
  const nomeDe = (alvo, ehPorta) => (alvo.nome || (ehPorta ? 'Porta' : ({ 'portao-automatico': 'Portão', porteira: 'Porteira', 'vidro-entrada': 'Porta de vidro', 'portao-metal': 'Portão de metal', muro: 'Portão do muro' })[alvo.tipo] || 'Portão'));
  /** dá o segredo e põe a chave na mochila */
  function darChave(alvo, ehPorta, silencioso) {
    const m = mapa(); if (!alvo.chaveCod) alvo.chaveCod = novoCod(m);
    const nome = nomeDe(alvo, ehPorta), n = (((m && m._numChave281) || 0) + 1); if (m) m._numChave281 = n;
    const dados = { modelo: ehPorta ? 'yale' : 'tetra', chave: { e: nome.slice(0, 14), c: ehPorta ? 'bege' : 'azul', n, cod: alvo.chaveCod }, nome: 'Chave — ' + nome + ' (' + alvo.chaveCod + ')' };
    if (window.Inventario281) { const it = Inventario281.itemDe('chave', dados); it.maxStack = 1; Inventario281.adicionar(it); if (!silencioso) toast('🗝️ Chave da ' + nome + ' (' + alvo.chaveCod + ') na mochila (I).'); }
    return alvo.chaveCod;
  }
  /** o personagem tem a chave? (na mão ou na mochila) → 'mao' | 'mochila' | null */
  function temChave(cod) {
    const M = window.MaoItens; if (M && M._m && M._m.tipo === 'chave' && M._m.dados && M._m.dados.chave && M._m.dados.chave.cod === cod) return 'mao';
    if (window.Inventario281 && Inventario281.temChave(cod)) return 'mochila'; return null;
  }
  function existeChaveEmAlgumLugar(cod) { const m = mapa(); if (temChave(cod)) return true; return ((m && m.objects) || []).some((o) => o.tipo === 'chave' && o.chave && o.chave.cod === cod); }
  function salvarMapa() { try { const m = mapa(); if (m && window.DB && DB.saveMap) DB.saveMap(m); if (window.MapView) { MapView._redrawDirty = true; MapView.render && MapView.render(); } } catch (e) { /* ignora */ } }
  /* estado aberto/fechado */
  function portaAberta(el) { const eng = window.View3D && View3D._engine, rt = eng && eng._doorRuntime && eng._doorRuntime.get(el.id); const a = rt && Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : (+el.anguloAbertura || (el.aberta ? 90 : 0)); return a > 3 || !!el.aberta || (+el.anguloFolha2 || 0) > 3; }
  const objAberto = (o) => !!(o.abertos && Object.keys(o.abertos).some((k) => o.abertos[k] > 0.05)) || !!o.portaAberta;
  /** tranca/destranca (com verificação da chave, a não ser que forcar) */
  function alternar(alvo, ehPorta, forcar) {
    if (!alvo.chaveCod) { if (forcar) alvo.chaveCod = novoCod(mapa()); else { darChave(alvo, ehPorta); } }
    if (!forcar) { const t = temChave(alvo.chaveCod); if (!t) { toast(existeChaveEmAlgumLugar(alvo.chaveCod) ? '🔑 Você não está com a chave desta ' + nomeDe(alvo, ehPorta).toLowerCase() + ' (' + alvo.chaveCod + ').' : '🔑 Chave perdida — gere uma cópia no painel da porta.', 'error'); return false; } }
    if (!alvo.trancada && (ehPorta ? portaAberta(alvo) : objAberto(alvo))) { toast('Feche antes de trancar.', 'error'); return false; }
    alvo.trancada = !alvo.trancada;
    if (!ehPorta && window.CatalogoCasa && CatalogoCasa.gravarObj) CatalogoCasa.gravarObj(alvo, { trancada: alvo.trancada, chaveCod: alvo.chaveCod });
    salvarMapa(); toast(alvo.trancada ? '🔒 ' + nomeDe(alvo, ehPorta) + ' trancada.' : '🔓 ' + nomeDe(alvo, ehPorta) + ' destrancada.'); tocarClique();
    return true;
  }
  function tocarClique() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = tocarClique.c || (tocarClique.c = new A()), o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = 1800; g.gain.value = 0.04; o.connect(g); g.connect(c.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.06); o.stop(c.currentTime + 0.07); } catch (e) { /* ignora */ } }

  /* ── 1) inserção: segredo + chave na mochila ── */
  (function ganchoInsercao() {
    const MP = window.Mapping; if (!MP || !MP.addDoor || !MP.addObject) { setTimeout(ganchoInsercao, 400); return; } if (MP._ch281) return; MP._ch281 = true;
    const d0 = MP.addDoor.bind(MP); MP.addDoor = function (map, x, y, extra) { const el = d0(map, x, y, extra); try { if (el && !el.chaveCod && map === mapa() && !(extra && extra.chaveCod)) setTimeout(() => darChave(el, true), 50); } catch (e) { /* ignora */ } return el; };
    const o0 = MP.addObject.bind(MP); MP.addObject = function (map, x, y, tipo, extra) { const o = o0(map, x, y, tipo, extra); try { if (o && !o.chaveCod && !(extra && extra.chaveCod) && map === mapa() && setTimeout) setTimeout(() => { if (ehObjTrancavel(o) && !o.chaveCod) darChave(o, false); }, 80); } catch (e) { /* ignora */ } return o; };
  })();

  /* ── 2) porta trancada não abre: qualquer fonte que mude aberta/anguloAbertura volta ao fechado ── */
  const avisado = new Map();
  (function ganchoMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._updateDoorAnimations) { setTimeout(ganchoMotor, 500); return; } if (E.prototype._ch281) return; E.prototype._ch281 = true;
    const u0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) {
      const ps = this.mapData && this.mapData.portas;
      if (ps) for (const el of ps) { if (!el.trancada) continue; if (el.aberta || (+el.anguloAbertura || 0) > 0 || (+el.anguloFolha2 || 0) > 0) { el.aberta = false; if (el.anguloAbertura != null) el.anguloAbertura = 0; if (el.anguloFolha2) el.anguloFolha2 = 0; const t = avisado.get(el.id) || 0; if (performance.now() - t > 2500) { avisado.set(el.id, performance.now()); toast('🔒 ' + nomeDe(el, true) + ' trancada — destranque com a chave (T).', 'error'); } } }
      return u0.apply(this, arguments);
    };
  })();
  /* portões/portas-objeto: E não abre trancado */
  (function ganchoI() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchoI, 400); return; } if (I._ch281) return; I._ch281 = true;
    I.registrar({ id: 'tranca-281', prioridade: 34, alvo(mi) { const o = mi.obj; if (!o || !ehObjTrancavel(o) || !o.trancada) return null; return { rotulo: '🔒 trancado (T destranca com a chave)', executar: () => toast('🔒 ' + nomeDe(o, false) + ' trancada — destranque com a chave (T, ou E com a chave na mão).', 'error') }; } });
  })();

  /* ── 3) T no 3D: tranca/destranca o que está na mira ── */
  function alvoNaMira(v) {
    const eng = v._engine; if (!eng || !v._camera) return null; const ray = eng.centerRay(v._camera), hit = eng.pickFromRay(ray.origin, ray.dir); if (!hit || !hit.ref) return null;
    const d = hit.pos ? Math.hypot(hit.pos.x - v._camera.x, hit.pos.z - v._camera.z) : 0; if (d > 3) return null;
    if (hit.type === 'porta') { const el = (v._map.portas || []).find((x) => x.id === hit.ref.id) || hit.ref; return { alvo: el, ehPorta: true }; }
    if (hit.type === 'object' && ehObjTrancavel(hit.ref)) return { alvo: hit.ref, ehPorta: false };
    return null;
  }
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || (window.Foco3D && Foco3D.ativo)) return; if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    const V = window.View3D; if (!V || !V._engine || !document.pointerLockElement) return; if (document.getElementById('pb280')) return;
    const a = alvoNaMira(V); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); alternar(a.alvo, a.ehPorta, false);
  }, true);
  /* ── 4) chave NA MÃO: encaixe verde na fechadura → E tranca/destranca (mantém a chave na mão) ── */
  (function ganchoMao() { const M = window.MaoItens; if (!M || !M.registrarAlvos) { setTimeout(ganchoMao, 500); return; } if (M._ch281) return; M._ch281 = true;
    M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'chave') return []; const eng = view._engine, T = eng.THREE, m = view._map, cam = view._camera, out = [], alt = m.alturaPiso || 2.8, cod = mao && mao.dados && mao.dados.chave && mao.dados.chave.cod;
      const add = (alvo, ehPorta, x, y, z) => { if (Math.hypot(x - cam.x, z - cam.z) > 2.5) return; const ok = alvo.chaveCod && alvo.chaveCod === cod; out.push({ w: new T.Vector3(x, y, z), q: new T.Quaternion(), livre: true, manter: true, rotulo: 'fechadura', acao: ok ? (alvo.trancada ? '🔓 Destrancar ' : '🔒 Trancar ') + nomeDe(alvo, ehPorta).toLowerCase() : '✖ Esta chave não é desta ' + nomeDe(alvo, ehPorta).toLowerCase(), encaixar: (d) => { if (!ok) { toast('✖ Esta chave (' + (cod || '—') + ') não é desta ' + nomeDe(alvo, ehPorta).toLowerCase() + '.', 'error'); return d; } alternar(alvo, ehPorta, false); return d; } }); };
      (m.portas || []).forEach((el) => { const piso = el.piso || 0; add(el, true, el.x || 0, piso * alt + 1.02, el.y || 0); });
      (m.objects || []).forEach((o) => { if (!ehObjTrancavel(o)) return; add(o, false, o.x || 0, (o.piso || 0) * alt + (+o.elevacao || 0) + Math.min(1.1, (+o.altura || 2) * 0.5), o.y || 0); });
      return out;
    });
  })();

  /* ── 5) painéis: porta (MapView) e portões (ObjDet) ── */
  function htmlSecao(alvo) {
    /* [286ª] mesmo visual das outras seções da janela (título azul em caixa alta) e o "Trancada" na linha rótulo | caixa */
    return '<div class="map-panel-section ch281"><div class="map-panel-group-title" style="font-size:11px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--accent,#4f8cff);border-bottom:1px solid var(--border,#3a4250);padding:6px 0 2px;margin:4px 0 4px">🔑 Chave e tranca</div>'
      + '<div style="font-size:12px">Segredo: <b style="font-family:monospace">' + (alvo.chaveCod || '— (gerado na 1ª vez)') + '</b> · ' + (alvo.trancada ? '🔒 trancada' : '🔓 destrancada') + '</div>'
      + '<label class="map-panel-field" title="Edição: tranca/destranca sem precisar da chave (só fechada)"><span>Trancada</span><input type="checkbox" data-ch="tranca"' + (alvo.trancada ? ' checked' : '') + '></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-sm" data-ch="copia">🔑 Cópia da chave na mochila</button><button type="button" class="btn btn-sm secondary" data-ch="trocar" title="Gera um segredo novo: as chaves antigas deixam de abrir">♻ Trocar o segredo</button></div>'
      + '<div style="font-size:11px;opacity:.75">No 3D: T (com a chave na mochila ou na mão) ou E com a chave na mão mirando a fechadura.</div></div>';
  }
  function ligarSecao(box, alvo, ehPorta, refazer) {
    const q = (k) => box.querySelector('[data-ch="' + k + '"]'); if (!q('tranca')) return;
    q('tranca').onchange = () => { if (!alternar(alvo, ehPorta, true)) q('tranca').checked = !!alvo.trancada; refazer && refazer(); };
    q('copia').onclick = () => { darChave(alvo, ehPorta); refazer && refazer(); };
    q('trocar').onclick = () => { alvo.chaveCod = novoCod(mapa()); salvarMapa(); toast('♻ Segredo trocado: ' + alvo.chaveCod + ' (as chaves antigas não abrem mais).'); darChave(alvo, ehPorta); refazer && refazer(); };
  }
  (function ganchoPainelPorta() {
    const MV = window.MapView; if (!MV || !MV._openDoorPanel) { setTimeout(ganchoPainelPorta, 600); return; } if (MV._ch281) return; MV._ch281 = true;
    const p0 = MV._openDoorPanel;
    MV._openDoorPanel = function (door) {
      const r = p0.apply(this, arguments);
      try { const el = this._doorPanelEl; if (el && door) { const velho = el.querySelector('.ch281'); if (velho) velho.remove(); const div = document.createElement('div'); div.innerHTML = htmlSecao(door); const sec = div.firstChild; const acoes = el.querySelector('fieldset.map-panel-scripts') || [...el.querySelectorAll('.map-panel-actions')].pop(); if (acoes && acoes.parentNode) acoes.parentNode.insertBefore(sec, acoes); else (el.querySelector('.map-panel-body') || el).appendChild(sec);   /* [286ª] depois de Aparência, antes de Componentes/Histórico/botões (antes ficava depois do Excluir) */ ligarSecao(sec, door, true, () => { const n = document.createElement('div'); n.innerHTML = htmlSecao(door); sec.replaceWith(n.firstChild); ligarSecao(el.querySelector('.ch281'), door, true); }); } } catch (e) { console.warn('[281ª] painel da porta', e); }
      return r;
    };
  })();
  (function ganchoPainelObj() {
    const OD = window.ObjDet; if (!OD || !OD.REG) { setTimeout(ganchoPainelObj, 600); return; }
    ['portao-automatico', 'porteira', 'vidro-entrada', 'portao-metal', 'muro'].forEach((t) => { const d = OD.REG[t]; if (!d) { setTimeout(ganchoPainelObj, 1500); return; } if (d._ch281) return; d._ch281 = true;
      const h0 = d.painelExtra, w0 = d.wireExtra;
      d.painelExtra = (o) => (h0 ? h0(o) || '' : '') + (ehObjTrancavel(o) ? htmlSecao(o) : '');
      d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const sec = panel.querySelector('.ch281'); if (sec) ligarSecao(sec, obj, false, null); };
    });
  })();
  /* ── 6) 2D: cadeado nos trancados ── */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const m = R && (R.mapData || R._map); if (!m) return; const lista = []; (m.portas || []).forEach((d) => { if (d.trancada) lista.push([d.x, d.y]); }); (m.objects || []).forEach((o) => { if (o.trancada && ehObjTrancavel(o)) lista.push([o.x, o.y]); }); if (!lista.length) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = '14px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lista.forEach(([x, y]) => { const p = R.worldToScreen(x, y); ctx.fillStyle = 'rgba(185,28,28,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y - 14, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillText('🔒', p.x, p.y - 14); });
    ctx.restore();
  });
  window.PortasChaves281 = { novoCod, darChave, alternar, temChave, ehObjTrancavel };
})();
