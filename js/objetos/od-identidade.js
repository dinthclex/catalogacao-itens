/* =====================================================================================================================
 * [214ª] IDENTIDADE CORPORATIVA — NOME + SLOGAN (prompt 13, fila do contexto: "identidade corporativa NOME + SLOGAN (o totem já guarda
 * modular.nome/slogan)").
 *
 * O nome, o slogan e a COR DA MARCA ficam no totem do prédio (objeto 'edificio-modular', campos modular.nome / modular.slogan /
 * modular.corMarca) e se espalham pelas peças de sinalização do próprio prédio — tipo novo 'letreiro-corporativo' (catálogo: cidade):
 *   • fachada_luminoso — letreiro de coroamento no alto da fachada (caixa de 30 cm com face retroiluminada; acende à noite);
 *   • parede_recepcao — painel de marca atrás do balcão da recepção (monograma + nome + slogan);
 *   • testeira — faixa de marquise sobre a entrada.
 * Cada letreiro ligado a um prédio (edificioId) LÊ o texto do totem na hora de montar; trocar nome/slogan/cor no painel do totem refaz
 * só os letreiros desse prédio (sem regerar o prédio) e o robô recepcionista passa a falar o nome novo ({predio}). Um letreiro solto (sem
 * prédio) tem os próprios campos no painel. O monograma é gerado das iniciais do nome (ex.: "Torre Atlântica" → "TA").
 * Medidas de referência (pesquisa, seção 27): letras-caixa de coroamento com 0,6–1,2 m de altura em fachadas de 40–60 m; painel de
 * recepção de 3–4 m × 1,2–1,6 m a 1,2 m do piso; testeira de marquise de 0,6–0,9 m.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, canvasTex } = window.ObjDet;
  const MB = () => window.ModularBuildingEngine;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /** Nome, slogan e cor efetivos de um letreiro (do totem do prédio, se ligado a um; senão os campos próprios). */
  function identidade(obj, map) {
    map = map || (window.View3D && View3D._map) || (window.MapView && MapView._map);
    const mk = obj && obj.edificioId && map ? (map.objects || []).find((o) => o.id === obj.edificioId && o.modular) : null;
    const m = mk ? mk.modular : null, uso = m && MB() && MB().USOS ? MB().USOS[m.uso] : null, L = (obj && obj.letreiro) || {};
    const nome = (L.texto || L.nome || (m && m.nome) || (uso && uso.nome) || 'EMPRESA').trim(), slogan = (L.slogan != null ? L.slogan : (m && m.slogan)) || '';
    const cor = L.cor || (m && m.corMarca) || (uso && uso.cor) || '#1e3a8a';
    return { nome, slogan, cor, mk };
  }
  const iniciais = (n) => String(n).split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÀ-Ú]/.test(p)).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || String(n).slice(0, 2).toUpperCase();
  /** Monograma (quadrado arredondado na cor da marca com as iniciais). */
  function monograma(g, x, y, s, cor, txt) {
    const r = s * 0.18; g.fillStyle = cor; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + s, y, x + s, y + s, r); g.arcTo(x + s, y + s, x, y + s, r); g.arcTo(x, y + s, x, y, r); g.arcTo(x, y, x + s, y, r); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 ' + Math.round(s * 0.46) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + s / 2, y + s / 2 + s * 0.03);
  }
  function caberFonte(g, txt, peso, maxW, maxH) { let f = maxH; g.font = peso + ' ' + f + 'px system-ui,sans-serif'; while (f > 8 && g.measureText(txt).width > maxW) { f -= 2; g.font = peso + ' ' + f + 'px system-ui,sans-serif'; } return f; }

  /** Textura do letreiro (chave inclui o texto → cache por conteúdo). */
  function texLetreiro(T, modelo, id) {
    const W = modelo === 'parede_recepcao' ? 1024 : 2048, H = modelo === 'parede_recepcao' ? 400 : (modelo === 'testeira' ? 160 : 320);
    const chave = 'letreiro_' + modelo + '_' + (id.nome + '|' + id.slogan + '|' + id.cor).replace(/[^\w|#]/g, '_').slice(0, 90);
    return canvasTex(T, chave, W, H, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      if (modelo === 'parede_recepcao') {
        g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = id.cor; g.fillRect(0, h - 18, w, 18);
        monograma(g, 60, 70, 200, id.cor, iniciais(id.nome));
        g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#0f172a'; caberFonte(g, id.nome.toUpperCase(), '800', w - 340, 96); g.fillText(id.nome.toUpperCase(), 300, 190);
        if (id.slogan) { g.fillStyle = '#475569'; caberFonte(g, id.slogan, 'italic 500', w - 340, 44); g.fillText(id.slogan, 302, 262); }
        return;
      }
      /* fachada / testeira: fundo escuro, letras claras com brilho, monograma na cor da marca */
      g.fillStyle = 'rgba(8,12,20,0.96)'; g.fillRect(0, 0, w, h);
      const s = h * (modelo === 'testeira' ? 0.8 : 0.72); monograma(g, h * 0.14, (h - s) / 2, s, id.cor, iniciais(id.nome));
      const x0 = h * 0.14 + s + h * 0.12, maxW = w - x0 - h * 0.12;
      g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = id.cor; g.shadowBlur = 18; g.fillStyle = '#ffffff';
      const fN = caberFonte(g, id.nome.toUpperCase(), '800', maxW, id.slogan && modelo !== 'testeira' ? h * 0.48 : h * 0.62);
      g.fillText(id.nome.toUpperCase(), x0, id.slogan && modelo !== 'testeira' ? h * 0.58 : h * 0.5 + fN * 0.36);
      if (id.slogan && modelo !== 'testeira') { g.shadowBlur = 0; g.fillStyle = '#cbd5e1'; caberFonte(g, id.slogan, 'italic 500', maxW, h * 0.2); g.fillText(id.slogan, x0 + 4, h * 0.86); }
    });
  }
  function letreiro(P, c, modelo) {
    const { K, W, H, D, T, obj } = c, id = identidade(obj), tx = texLetreiro(T, modelo, id);
    const face = K.wf ? K.plastico() : (() => { const C = c.engine._odMats, k = 'letreiroFace_' + tx.uuid; if (!C.has(k)) { const m = new T.MeshStandardMaterial({ map: tx, emissiveMap: modelo === 'parede_recepcao' ? null : tx, emissive: modelo === 'parede_recepcao' ? 0x000000 : 0xffffff, emissiveIntensity: modelo === 'parede_recepcao' ? 0 : 0.85, roughness: 0.4, metalness: 0.05 }); m.userData.odCompartilhado = true; C.set(k, m); } return C.get(k); })();
    const corpo = K.pintado(modelo === 'parede_recepcao' ? 0xe5e7eb : 0x1f2937);
    P.caixa(W, H, D, 0, H / 2, 0, corpo, { tinta: true });
    P.sub(0, H / 2, D / 2 + 0.002, { parte: 'f378:face' }, (Q) => Q.plano(W - 0.04, H - 0.04, 0, 0, 0, face));
    if (modelo === 'fachada_luminoso') { [-1, 1].forEach((k) => P.caixa(0.08, 1.2, 0.08, k * W * 0.35, -0.6, -D / 2 + 0.05, K.metal(0x6b7280, 0.5))); P.caixa(W, 0.05, 0.05, 0, -0.03, D / 2 + 0.03, K.emissor(parseInt(id.cor.slice(1), 16) || 0x1e3a8a, 1.0)); }   /* mãos-francesas e filete de LED na cor da marca */
    if (modelo === 'testeira') P.caixa(W + 0.1, 0.06, D + 0.4, 0, H + 0.03, 0.15, K.metal(0x9ca3af, 0.4));   /* chapéu da marquise */
  }
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('letreiro-corporativo', { rotulo: 'Letreiro corporativo (nome + slogan)', categoria: 'cidade', perfil: { w: 14, d: 0.3, h: 2.2, y0: 0, color: 0x1f2937 }, icone: '<rect x="2" y="7" width="20" height="9" rx="1"/><rect x="4" y="9" width="5" height="5"/><path d="M11 11h9M11 14h6"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('letreiro-corporativo', 'cidade');
  registrar('letreiro-corporativo', { rotulo: 'Letreiro corporativo (nome + slogan)', padrao: 'fachada_luminoso',
    painelExtra: (obj) => { const id = identidade(obj); if (id.mk) return '<div class="map-panel-section"><div class="map-panel-section-title">🏢 Identidade</div><div style="font-size:12px">Nome, slogan e cor vêm do totem <b>' + esc(id.mk.nome || 'do prédio') + '</b>: <b>' + esc(id.nome) + '</b>' + (id.slogan ? ' — <i>' + esc(id.slogan) + '</i>' : '') + '. Mude no painel do totem.</div></div>';
      const L = obj.letreiro || {}; return '<div class="map-panel-section"><div class="map-panel-section-title">🏢 Identidade</div><label class="map-panel-field"><span>Nome</span><input id="obj-let-nome" value="' + esc(L.texto || '') + '" placeholder="EMPRESA"></label><label class="map-panel-field"><span>Slogan</span><input id="obj-let-slogan" value="' + esc(L.slogan || '') + '"></label><label class="map-panel-field"><span>Cor da marca</span><input type="color" id="obj-let-cor" value="' + esc(L.cor || '#1e3a8a') + '"></label></div>'; },
    wireExtra: (panel, obj, ctx, salvarCampo) => { const g = (k, el) => { const L = Object.assign({}, obj.letreiro || {}); L[k] = el.value; salvarCampo({ letreiro: L }); }; [['texto', '#obj-let-nome'], ['slogan', '#obj-let-slogan'], ['cor', '#obj-let-cor']].forEach(([k, s]) => { const el = panel.querySelector(s); if (el) el.addEventListener('change', () => g(k, el)); }); },
    modelos: {
      fachada_luminoso: { rotulo: 'Letreiro de coroamento retroiluminado (fachada) 14 × 2,2 m', w: 14, d: 0.3, h: 2.2, build: (P, c) => letreiro(P, c, 'fachada_luminoso') },
      parede_recepcao: { rotulo: 'Painel de marca da recepção 4 × 1,6 m (parede)', w: 4, d: 0.05, h: 1.6, y0: 1.2, build: (P, c) => letreiro(P, c, 'parede_recepcao') },
      testeira: { rotulo: 'Testeira de marquise 6 × 0,8 m', w: 6, d: 0.25, h: 0.8, y0: 3.0, build: (P, c) => letreiro(P, c, 'testeira') },
    } });

  /** Refaz no 3D os letreiros (e o totem) de um prédio — chamado ao mudar nome/slogan/cor no totem. */
  function aplicar(map, edificioId) {
    const V = window.View3D, eng = V && V._engine; if (!map) return 0; let n = 0;
    (map.objects || []).forEach((o) => {
      if (o.tipo === 'robo-recepcionista' && o.edificioId === edificioId && o.recepcao) { const mk = (map.objects || []).find((x) => x.id === edificioId); if (mk && mk.modular && mk.modular.nome) o.recepcao.nomePredio = mk.modular.nome; }
      if ((o.tipo === 'letreiro-corporativo' && o.edificioId === edificioId) || o.id === edificioId) { n++; if (eng && eng._ready && V._map === map) try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
    });
    if (window.MapView) MapView._redrawDirty = true; return n;
  }
  window.IdentidadeCorporativa = { identidade, aplicar, iniciais };
})();
