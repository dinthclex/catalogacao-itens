/* js/core/InfraUI.js — [161ª rodada, 05/10/2026] Utilidades de interface compartilhadas pelos módulos novos (window.InfraUI).
 *
 * Janelas flutuantes no mesmo visual das do simulador de PC (classe .pc-flutuante de js/pc/pc-ui.js: cabeçalho arrastável .pcb-cab, corpo .pcb-corpo,
 * seções .pcb-sec, linhas .pcb-slot), formatação pt-BR e um gráfico de barras em canvas (sem biblioteca). Usado pelo painel de Tempo e clima e,
 * nas próximas rodadas, pelos painéis de segurança, cancela, HVAC, energia, orçamento e chamados.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.infra-painel input[type=checkbox],.infra-painel input[type=radio]{width:auto;min-width:0}
  .infra-painel input[type=range]{padding:0}
  .infra-painel .infra-lin{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0}
  .infra-painel .infra-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:10px;background:var(--surface-2,#2a2e37);border:1px solid var(--border,#3a3f4a);font-size:11.5px}
  .infra-painel .infra-bt-on{outline:2px solid var(--accent,#3b82f6)}
  .infra-painel .infra-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:4px;margin:4px 0}
  .infra-painel .infra-kpi div{background:var(--surface-2,#2a2e37);border:1px solid var(--border,#3a3f4a);border-radius:6px;padding:4px 6px;font-size:11px;color:var(--text-dim,#aab)}
  .infra-painel .infra-kpi b{display:block;font-size:13.5px;color:var(--text,#e8eaed)}
  .infra-painel .infra-ok{color:#22c55e}.infra-painel .infra-err{color:#ef4444}.infra-painel .infra-warn{color:#f59e0b}
  .infra-painel canvas{width:100%;display:block;background:var(--surface-2,#2a2e37);border-radius:6px}`;
  function css() {
    if (window.PCSimUI && PCSimUI._css) PCSimUI._css();
    if (document.getElementById('infra-css')) return;
    const st = document.createElement('style'); st.id = 'infra-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  const InfraUI = {
    esc,
    css,
    /** Número pt-BR com `casas` decimais. */
    num(v, casas = 1) { return (isFinite(+v) ? +v : 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); },
    reais(v) { return (isFinite(+v) ? +v : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); },
    toast(msg, tipo, ms) { if (window.Utils && Utils.toast) Utils.toast(msg, { type: tipo || 'ok', duration: ms || 1800 }); },
    /** Abre (ou reaproveita) uma janela flutuante. Devolve { el, corpo, fechar }. `opc.largura` em px. */
    painel(id, titulo, opc = {}) {
      css();
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
      let el = document.getElementById(id), novo = false;
      if (!el) {
        novo = true; el = document.createElement('div'); el.id = id; el.className = 'pc-flutuante infra-painel';
        el.innerHTML = '<div class="pcb-cab"><span class="infra-tit"></span><span style="flex:1"></span><button type="button" class="btn sm secondary infra-x" title="Fechar">✕</button></div><div class="pcb-corpo"></div>';
        document.body.appendChild(el);
        if (window.PCSimUI && PCSimUI._arrastavel) PCSimUI._arrastavel(el);
        el.querySelector('.infra-x').onclick = () => { if (opc.aoFechar) try { opc.aoFechar(); } catch (e) { /* ignora */ } el.remove(); };
        // teclas dentro do painel não vazam para o 3D (WASD/E/Esc do Modo Navegação)
        el.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
      }
      if (opc.largura) el.style.width = 'min(' + opc.largura + 'px, calc(100vw - 32px))';
      el.querySelector('.infra-tit').textContent = titulo;
      return { el, corpo: el.querySelector('.pcb-corpo'), novo, fechar: () => el.remove() };
    },
    /** Gráfico de barras simples (canvas): valores[], rótulos[], cores (string ou fn(i)). Respeita o devicePixelRatio. */
    barras(cv, valores, opc = {}) {
      if (!cv) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 300, H = +cv.getAttribute('height') || 90;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
      const g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
      const n = valores.length, max = Math.max(1e-9, opc.max || Math.max(...valores)), pad = 14, bw = (W - 8) / n;
      g.font = '9px system-ui'; g.fillStyle = '#8b93a1';
      valores.forEach((v, i) => {
        const h = (H - pad - 6) * (v / max), x = 4 + i * bw;
        g.fillStyle = typeof opc.cor === 'function' ? opc.cor(i, v) : (opc.cor || '#3b82f6');
        g.fillRect(x + 1, H - pad - h, Math.max(1, bw - 2), h);
        if (opc.rotulos && (n <= 12 || i % Math.ceil(n / 12) === 0)) { g.fillStyle = '#8b93a1'; g.fillText(String(opc.rotulos[i]), x + 1, H - 3); }
      });
      if (opc.titulo) { g.fillStyle = '#c7ccd6'; g.fillText(opc.titulo, 6, 10); }
    },
    /** Gráfico de linha (série temporal) — usado pelo orçamento (custo acumulado). */
    linha(cv, pontos, opc = {}) {
      if (!cv) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 300, H = +cv.getAttribute('height') || 110;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
      const g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
      if (!pontos.length) return; const max = Math.max(1e-9, ...pontos.map((p) => p.y)), x0 = pontos[0].x, x1 = Math.max(x0 + 1e-9, pontos[pontos.length - 1].x);
      g.strokeStyle = opc.cor || '#22c55e'; g.lineWidth = 1.6; g.beginPath();
      pontos.forEach((p, i) => { const x = 6 + (W - 12) * (p.x - x0) / (x1 - x0), y = H - 14 - (H - 26) * (p.y / max); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      g.fillStyle = '#c7ccd6'; g.font = '9px system-ui'; if (opc.titulo) g.fillText(opc.titulo, 6, 10); if (opc.fmt) g.fillText(opc.fmt(max), W - 70, 10);
    },
  };
  window.InfraUI = InfraUI;
})();

/* ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
 * [161ª] InfraTipos — registro de tipos de objeto novos no catálogo (perfil 3D, ícone, categoria, malha própria, painel e clique 3D),
 * mais os utilitários de sempre (mesmo objeto nas cópias 2D/3D do mapa, refazer a malha, salvar e criar o "pick" do objeto).
 * ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const CATS_NOVAS = { seguranca: { id: 'seguranca', label: 'Segurança Eletrônica (CFTV, Alarme, Acesso)', cor: '#e5484d', icone: '🛡️' }, climatizacao: { id: 'climatizacao', label: 'Climatização e Data Center', cor: '#3aa0ff', icone: '❄️' } };
  const InfraTipos = {
    svg,
    /** Garante uma categoria nova na janela Objetos (antes de "Outros"). */
    categoria(id) {
      const C = window.ObjCategorias; if (!C || !CATS_NOVAS[id] || C.CATEGORIAS.some((c) => c.id === id)) return;
      const i = C.CATEGORIAS.findIndex((c) => c.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, CATS_NOVAS[id]);
    },
    /** def: { rotulo, categoria, perfil:{w,d,h,y0,color}, icone (svg interno), especial, build(engine,obj,baseY,wf,cw), aplicarMaterial, panelHtml, wirePanel, clique3D(entity,ctx), duploClique3D } */
    registrar(tipo, def) {
      if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[tipo] = Object.assign({ shape: 'box' }, def.perfil);
      if (window.Icons && Icons.MAP_OBJECT_EXTRAS) Icons.MAP_OBJECT_EXTRAS[tipo] = { label: def.rotulo, svg: svg(def.icone || '<rect x="4" y="4" width="16" height="16" rx="2"/>') };
      if (def.categoria) { this.categoria(def.categoria); if (window.ObjCategorias) ObjCategorias.definir(tipo, def.categoria); }
      if (def.especial !== false && window.ObjCategorias && ObjCategorias.definirTipoUso) ObjCategorias.definirTipoUso(tipo, 'especial');
      if (!window.ObjectTypes) return;
      const reg = ObjectTypes.get(tipo) || {};
      Object.assign(reg, {
        malhaPropria: () => true,
        matchesMesh3D: (o) => o.tipo === tipo,
        buildMesh3D: (engine, obj, perfil, baseY, wf, cw) => def.build(engine, obj, baseY, wf, cw, perfil),
      });
      ['aplicarMaterial', 'panelHtml', 'wirePanel', 'clique3D', 'duploClique3D', 'matchesDraw2D', 'draw2D'].forEach((k) => { if (def[k]) reg[k] = def[k]; });
      reg._infra = true;
      if (def.perfil && def.perfil.y0 > 0) this._alturas[tipo] = def.perfil.y0;
      this._ganchoAltura();
      if (!ObjectTypes.get(tipo)) ObjectTypes.register(tipo, reg);
      this._clique();
    },
    _alturas: {},
    /** Altura de instalação: câmera, sensor, sirene, leitor… nascem na altura de mercado (o motor ignora o y0 do catálogo em objetos 'retângulo'
     *  — ver Mapping.y0Efetivo); colocado no 3D pela mira, vale a altura onde a mira bateu. */
    _ganchoAltura() {
      const M = window.Mapping; if (!M || !M.addObject || M._infraAltura) return; M._infraAltura = true;
      const ao = M.addObject.bind(M);
      M.addObject = (...a) => { const o = ao(...a); try { const y0 = o && InfraTipos._alturas[o.tipo]; const ex = a[4] || {}; if (y0 && typeof ex.elevacao !== 'number' && !(+o.elevacao > 0.01)) { o.elevacao = y0; o.semY0 = true; } } catch (e) { /* ignora */ } return o; };
    },
    /** Clique no 3D → def.clique3D do tipo (antes do cartão genérico). */
    _clique() {
      const OA = window.ObjectAssets; if (!OA || OA._infraClique) return; OA._infraClique = true;
      const orig = OA.dispatchClick3D.bind(OA);
      OA.dispatchClick3D = function (chave, entity, ctx) {
        try { const d = window.ObjectTypes && ObjectTypes.get(chave); if (d && d._infra && d.clique3D && entity && d.clique3D(entity, ctx || {})) return true; } catch (e) { console.warn('[Infra] clique 3D:', e); }
        return orig(chave, entity, ctx);
      };
    },
    mapas() { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; },
    mapaAtivo() { return (window.TimeManager && TimeManager.Mapas.ativo()) || (window.MapView && MapView._map) || null; },
    obj(id, map) { if (map) return (map.objects || []).find((o) => o.id === id) || null; for (const m of this.mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; },
    /** Aplica fn ao objeto em TODAS as cópias abertas (2D e 3D). */
    paraTodos(id, fn) { const vistos = new Set(); this.mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === id); if (o && !vistos.has(o)) { vistos.add(o); fn(o, m); } }); },
    /** Mescla `patch` em obj[chave] em todas as cópias. */
    gravar(id, chave, patch, opc = {}) { this.paraTodos(id, (o) => { o[chave] = Object.assign({}, o[chave] || {}, patch); }); if (opc.refazer !== false) this.refazer(id); this.salvar(null, opc); },   /* [184ª] opc.simulacao repassado ao salvar */
    refazer(id) { const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready || !v._map) return; const o = (v._map.objects || []).find((x) => x.id === id); if (o) try { eng.rebuildObjectIncremental(o); } catch (e) { console.warn('[Infra] 3D:', e); } },
    /** [184ª] opc.simulacao: mudança feita pela SIMULAÇÃO (bateria descarregando, vazamento escorrendo, consumo de insumos pelo
     *  relógio do cenário) — não é alteração da pessoa: junta tudo numa gravação SILENCIOSA a cada 30 s no máximo (pedido verbatim:
     *  "deve salvar coisas só quando houver alterações"). Sem opc: gravação normal (indicador acende). O DB ainda compara a
     *  assinatura do mapa e não grava nada se o conteúdo for igual ao último gravado. */
    salvar(map, opc) {
      map = map || this.mapaAtivo(); if (!map) return;
      if (opc && opc.simulacao) {
        if (this._tSim) return;   /* já há uma gravação da simulação agendada: ela pega o estado mais novo */
        this._tSim = setTimeout(() => { this._tSim = null; this._gravar(map, true); }, 30000);
        return;
      }
      clearTimeout(this._tS);
      this._tS = setTimeout(() => { this._gravar(map, false); }, 300);
    },
    _gravar(map, silencioso) {
      try { if (window.MapView && MapView._map && MapView._map.id === map.id && MapView._saveMap) MapView._saveMap('infra', { silencioso }); else if (window.DB && DB.saveMap) DB.saveMap(map, { silencioso }); } catch (e) { console.warn('[Infra] salvar:', e); }
      if (window.MapView) MapView._redrawDirty = true;
    },
    /** Registra o grupo como objeto clicável (mesmo formato de pick das impressoras/PCs). */
    pick(engine, obj, grupo, W, H, D, yCentro) {
      const pos = { x: obj.x, y: yCentro, z: obj.y };
      const pk = { id: obj.id, type: 'object', pos, center: pos, radius: Math.max(W, D, H) * 0.6, ref: obj, obb: { half: { x: W / 2, y: H / 2, z: D / 2 }, rotY: grupo.rotation.y, shape: 'box', segments: 14 } };
      let n = 0; engine.pickables.push(pk); grupo.traverse((m) => { if (m.isMesh && !m.userData.semPick) { m.userData.pick = pk; engine._pickMeshes.push(m); n++; } });
      /* [379ª] peça feita só de linhas (teia de aranha): sem malha não havia onde clicar, a tecla E não a via e "Itens do projeto" dizia que ela não estava montada. Um alvo que não aparece resolve. */
      if (!n && engine.THREE && !grupo.userData.semPick) { const T = engine.THREE, mt = this._alvo || (this._alvo = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); mt.userData.odCompartilhado = true; mt.name = 'alvo-invisivel'; const m = new T.Mesh(new T.BoxGeometry(Math.max(W, 0.02), Math.max(H, 0.02), Math.max(D, 0.02)), mt); m.position.y = yCentro - grupo.position.y; m.userData.pick = pk; m.userData.cliqueSo = true; m.castShadow = m.receiveShadow = false; grupo.add(m); engine._pickMeshes.push(m); }
      return pk;
    },
    /** Grupo base de um objeto: posição/rotação do mapa (frente local = +z, convenção do app). */
    grupo(engine, obj, baseY) { const T = engine.THREE, g = new T.Group(); g.position.set(obj.x, baseY, obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo) : -(obj.angulo || 0); g.userData.infraTipo = obj.tipo; engine._group.add(g); return g; },
    mat(T, wf, cw) { return (cor, ex) => (wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial(Object.assign({ color: cor }, ex || {}))); },
    /** Modo debug dos sistemas novos (etiquetas de texto, cones de sensores, laços…) — junto com o "debug" do sistema elétrico. */
    debug() { return !!((window.InfraDebug && InfraDebug.ativo) || (window.Eletrica && Eletrica.flags && Eletrica.flags.debug)); },
  };
  window.InfraTipos = InfraTipos;
  window.InfraDebug = window.InfraDebug || { ativo: false, alternar() { this.ativo = !this.ativo; try { window.dispatchEvent(new CustomEvent('infraDebug', { detail: { ativo: this.ativo } })); } catch (e) { /* ignora */ } if (window.InfraUI) InfraUI.toast(this.ativo ? '🐞 Modo debug ligado (etiquetas de texto, sensores, laços)' : 'Modo debug desligado'); return this.ativo; } };
})();
