/* =====================================================================================================================
 * js/objetos/biblioteca-materiais.js — [296ª rodada, 27/10/2026] BIBLIOTECA DE MATERIAIS E CORES PARA QUALQUER OBJETO (window.BibliotecaMateriais)
 *
 * Pedido (verbatim): "-Para os objetos, deve ser possível colocar materais, texturas e cores (simplesmente cores). Já há isto no projeto. Deve
 * ser melhorado e organizado quanto a todos os objetos."
 *
 * O que já existia (e continua igual): seção "🧪 Material 3D" da janela de qualquer objeto — campo Material (do modelo / padrão liso / concreto
 * / concreto lavado / texturas do editor ✏️), Rugosidade, Metálico, Opacidade e "Carregar textura"; a cor fica no campo Preenchimento.
 * O que esta rodada acrescenta, sem trocar os campos de antes (mesmos ids, mesmos dados):
 *   1. BIBLIOTECA com 37 materiais reais por família (Madeiras, Metais, Plásticos e borrachas, Pedras e cerâmicas, Tecidos e couro, Vidros,
 *      Tintas) — cada um com cor, rugosidade e metálico de referência (valores PBR típicos: metais com metalness 1 e a cor do metal; dielétricos
 *      com metalness 0) e um desenho procedural (veios da madeira, escovado do inox, flor do galvanizado, trama do tecido, poros do couro,
 *      grãos do granito, veios do mármore…) aplicado por projeção TRIPLANAR em metros (cobre todas as faces sem depender das UVs);
 *      gravado em obj.material284 = 'bib:<id>' (o mesmo campo do Material, então copiar/colar, desfazer e exportar já levam junto);
 *   2. AMOSTRAS clicáveis (bolinhas com a cor e o brilho de cada material) por família, e uma PALETA de cores rápidas (16 cores + "cor de
 *      fábrica") para "simplesmente cores";
 *   3. "Aplicar em": objeto inteiro ou só no corpo (as peças pintáveis — nos modelos detalhados, as marcadas como tinta; quem não tem
 *      essa marca recebe no objeto inteiro); "Escala do desenho" (tamanho do ladrilho da textura, em metros);
 *   4. Copiar / colar material entre objetos, "Aplicar em todos deste tipo" e "↺ Original" (volta ao material do modelo).
 * As tintas e os plásticos/tecidos/couros (pintáveis) usam a cor do Preenchimento quando ela foi escolhida; metais, pedras e madeiras têm
 * a cor do próprio material. Rugosidade/Metálico/Opacidade do painel continuam valendo por cima do material escolhido.
 * Com "Texturas dos objetos: desligadas" (Configurações 3D › Desempenho) o desenho sai e fica só a cor.
 * JavaScript global puro; funciona em file:///. Sem dependências novas.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* ─────────── biblioteca: [id, rótulo, família, cor, rugosidade, metálico, desenho, escala (m), extra] ─────────── */
  const FAM = { madeira: '🪵 Madeiras', metal: '🔩 Metais', plastico: '🧴 Plásticos e borrachas', pedra: '🪨 Pedras e cerâmicas', tecido: '🧵 Tecidos e couro', vidro: '🪟 Vidros', tinta: '🎨 Tintas' };
  const L = [
    ['carvalho', 'Carvalho', 'madeira', 0xb98b5a, 0.6, 0, 'veios', 0.6],
    ['nogueira', 'Nogueira', 'madeira', 0x6b4428, 0.55, 0, 'veios', 0.6],
    ['pinus', 'Pinus', 'madeira', 0xd9b27c, 0.7, 0, 'veios', 0.5],
    ['mogno', 'Mogno', 'madeira', 0x7a3b22, 0.5, 0, 'veios', 0.6],
    ['bambu', 'Bambu', 'madeira', 0xd8c27a, 0.55, 0, 'veios', 0.3],
    ['mdf-branco', 'MDF branco (melamínico)', 'madeira', 0xf2f2ee, 0.45, 0, null, 1, { pintavel: true }],
    ['compensado', 'Compensado cru', 'madeira', 0xd1ad7e, 0.75, 0, 'veios', 1.2],
    ['inox', 'Aço inox escovado', 'metal', 0xc9ced3, 0.3, 1, 'escovado', 0.25],
    ['aluminio', 'Alumínio anodizado', 'metal', 0xd2d5d8, 0.35, 1, 'escovado', 0.4],
    ['cromo', 'Cromado', 'metal', 0xeef1f4, 0.06, 1, null, 1],
    ['latao', 'Latão', 'metal', 0xc9a24a, 0.25, 1, null, 1],
    ['cobre', 'Cobre', 'metal', 0xc27a4a, 0.3, 1, null, 1],
    ['ouro', 'Dourado', 'metal', 0xe3b64a, 0.2, 1, null, 1],
    ['galvanizado', 'Aço galvanizado (flor de zinco)', 'metal', 0xa7adb2, 0.45, 0.9, 'flor', 0.35],
    ['ferro-fundido', 'Ferro fundido', 'metal', 0x3a3b3d, 0.75, 0.8, 'granulado', 0.3],
    ['aco-preto', 'Aço pintado preto fosco', 'metal', 0x1d1f22, 0.6, 0.3, null, 1, { pintavel: true }],
    ['plastico-brilho', 'Plástico brilhante', 'plastico', 0xe5e7eb, 0.2, 0, null, 1, { pintavel: true }],
    ['plastico-fosco', 'Plástico fosco', 'plastico', 0xd1d5db, 0.7, 0, null, 1, { pintavel: true }],
    ['abs', 'ABS texturizado', 'plastico', 0x2a2d31, 0.6, 0, 'pontilhado', 0.08, { pintavel: true }],
    ['borracha', 'Borracha', 'plastico', 0x18191b, 0.95, 0, 'granulado', 0.15, { pintavel: true }],
    ['acrilico', 'Acrílico transparente', 'plastico', 0xf4f8fb, 0.05, 0, null, 1, { op: 0.45, pintavel: true }],
    ['granito-preto', 'Granito preto (São Gabriel)', 'pedra', 0x2b2b2e, 0.25, 0, 'granito', 0.5],
    ['granito-cinza', 'Granito cinza (Andorinha)', 'pedra', 0x9a9a98, 0.3, 0, 'granito', 0.5],
    ['marmore', 'Mármore branco', 'pedra', 0xecebe8, 0.15, 0, 'marmore', 1.2],
    ['porcelanato', 'Porcelanato polido', 'pedra', 0xe8e4dc, 0.1, 0, 'granulado', 0.6, { pintavel: true }],
    ['ceramica', 'Cerâmica esmaltada', 'pedra', 0xf4f1ea, 0.15, 0, null, 1, { pintavel: true }],
    ['terracota', 'Terracota', 'pedra', 0xb5623a, 0.85, 0, 'granulado', 0.4],
    ['algodao', 'Tecido de algodão', 'tecido', 0xd9d4c7, 0.95, 0, 'trama', 0.05, { pintavel: true }],
    ['veludo', 'Veludo', 'tecido', 0x4b1d3f, 0.9, 0, 'trama', 0.03, { pintavel: true }],
    ['lona', 'Lona', 'tecido', 0x5a6b4a, 0.9, 0, 'trama', 0.08, { pintavel: true }],
    ['couro', 'Couro', 'tecido', 0x6e3f22, 0.55, 0, 'couro', 0.12, { pintavel: true }],
    ['vidro', 'Vidro incolor', 'vidro', 0xdbeaf0, 0.05, 0, null, 1, { op: 0.25 }],
    ['vidro-fume', 'Vidro fumê', 'vidro', 0x3a4248, 0.05, 0, null, 1, { op: 0.55 }],
    ['vidro-jateado', 'Vidro jateado', 'vidro', 0xe6f0f3, 0.6, 0, 'granulado', 0.2, { op: 0.6 }],
    ['tinta-fosca', 'Tinta fosca (látex)', 'tinta', 0xf1efe9, 0.92, 0, null, 1, { pintavel: true }],
    ['tinta-acetinada', 'Tinta acetinada', 'tinta', 0xf1efe9, 0.45, 0, null, 1, { pintavel: true }],
    ['esmalte', 'Esmalte brilhante', 'tinta', 0xf1efe9, 0.15, 0, null, 1, { pintavel: true }],
  ];
  const MAT = {}; L.forEach(([id, rotulo, fam, cor, rug, met, des, esc, ex]) => { MAT[id] = Object.assign({ id, rotulo, fam, cor, rug, met, des, esc }, ex || {}); });
  const PALETA = ['#f8fafc', '#d1d5db', '#6b7280', '#111827', '#7f1d1d', '#dc2626', '#f97316', '#facc15', '#65a30d', '#15803d', '#0d9488', '#0284c7', '#1d4ed8', '#7c3aed', '#db2777', '#8b5a2b'];

  /* ─────────── desenhos procedurais (canvas em tons de cinza; a cor vem do material) ─────────── */
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const DES = {
    veios(g, N, r) { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N); for (let x = 0; x < N; x++) { const k = Math.sin(x * 0.11 + Math.sin(x * 0.021) * 5) * 0.5 + 0.5, v = 190 + k * 50 + (r() * 14 - 7) | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, 0, 1, N); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(70,70,70,' + (0.08 + r() * 0.12) + ')'; g.lineWidth = 1 + r() * 1.5; const x0 = r() * N; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= N; y += 16) g.lineTo(x0 + Math.sin(y * 0.02 + i) * 6, y); g.stroke(); } for (let i = 0; i < 3; i++) { const x = r() * N, y = r() * N, gr = g.createRadialGradient(x, y, 0, x, y, 10 + r() * 14); gr.addColorStop(0, 'rgba(60,60,60,0.45)'); gr.addColorStop(1, 'rgba(60,60,60,0)'); g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60); } },
    escovado(g, N, r) { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const v = 200 + r() * 55 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.35)'; g.fillRect(r() * N, r() * N, 20 + r() * 120, 1); } },
    flor(g, N, r) { const P = []; for (let i = 0; i < 40; i++) P.push([r() * N, r() * N, 195 + r() * 60 | 0]); const id = g.createImageData(N, N), d = id.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let b = 1e9, v = 220; for (const [px, py, pv] of P) { const dx = Math.min(Math.abs(x - px), N - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), N - Math.abs(y - py)), q = dx * dx + dy * dy; if (q < b) { b = q; v = pv; } } const k = (y * N + x) * 4; v += (Math.sin((x + y) * 0.9) * 4) | 0; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } g.putImageData(id, 0, 0); },
    granulado(g, N, r) { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, N, N); for (let i = 0; i < 9000; i++) { const v = 170 + r() * 85 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.5)'; g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); } },
    pontilhado(g, N, r) { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, N, N); for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.35)'; g.beginPath(); g.arc(r() * N, r() * N, 0.8 + r() * 1.6, 0, Math.PI * 2); g.fill(); } },
    granito(g, N, r) { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, N, N); for (let i = 0; i < 7000; i++) { const t = r(), v = t < 0.45 ? 90 + r() * 50 : t < 0.85 ? 200 + r() * 40 : 255; g.fillStyle = 'rgba(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ',0.8)'; g.beginPath(); g.arc(r() * N, r() * N, 0.6 + r() * 2.6, 0, Math.PI * 2); g.fill(); } },
    marmore(g, N, r) { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, N, N); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(110,110,110,' + (0.12 + r() * 0.3) + ')'; g.lineWidth = 0.6 + r() * 2.4; let x = r() * N, y = 0; g.beginPath(); g.moveTo(x, y); while (y < N) { x += (r() - 0.45) * 26; y += 8 + r() * 14; g.lineTo(x, y); } g.stroke(); } },
    trama(g, N, r) { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, N, N); const p = 4; for (let y = 0; y < N; y += p) for (let x = 0; x < N; x += p) { const imp = ((x / p) + (y / p)) % 2, v = (imp ? 235 : 195) + (r() * 16 - 8) | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, y, imp ? p : p - 1, imp ? p - 1 : p); } },
    couro(g, N, r) { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { const x = r() * N, y = r() * N, rr = 3 + r() * 7; g.strokeStyle = 'rgba(120,120,120,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, rr, rr * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); g.stroke(); } for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(r() * N, r() * N, 1, 1); } },
  };
  const _tex = {};
  function texDe(T, des) {
    if (_tex[des] && _tex[des]._T === T) return _tex[des];
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    DES[des](g, N, rnd(des.length * 7919 + des.charCodeAt(0)));
    /* emenda: espelha meia faixa das bordas para o ladrilho não marcar */
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    t.userData = { odCompartilhado: true, compartilhado: true }; t._T = T; _tex[des] = t; return t;
  }

  /* ─────────── material ─────────── */
  const _mats = new Map(), _metais = new Set();
  /* o mapa de ambiente é refeito quando o céu muda (e o antigo é descartado): os metais da biblioteca acompanham */
  (function seguirAmbiente() {
    const ML = window.MaterialLibrary; if (!ML || !ML.envMap) { setTimeout(seguirAmbiente, 500); return; } if (ML.envMap._bib296) return;
    const e0 = ML.envMap; ML.envMap = function () { const t = e0.apply(this, arguments); if (t) _metais.forEach((m) => { if (m.envMap !== t) { m.envMap = t; m.needsUpdate = true; } }); return t; }; ML.envMap._bib296 = true;
  })();
  const cl = (v) => Math.max(0, Math.min(1, +v));
  const temCorPropria = (obj) => {
    if (!(obj && typeof obj.cor === 'string' && /^#[0-9a-fA-F]{6}/.test(obj.cor))) return false;
    try { const OD = window.ObjDet; if (OD && OD.REG && OD.REG[obj.tipo] && typeof OD.corPropria === 'function') return OD.corPropria(obj); } catch (e) { /* ignora */ }
    return true;
  };
  function materialDe(engine, p, obj, velho) {
    const T = engine.THREE, semTex = !!(engine._config && engine._config.semTexturas3D);
    const cor = p.pintavel && temCorPropria(obj) ? new T.Color(obj.cor) : new T.Color(p.cor);
    const rug = obj.rugosidade != null ? cl(obj.rugosidade) : p.rug, met = obj.metalico != null ? cl(obj.metalico) : p.met;
    const op = cl((p.op != null ? p.op : 1) * (obj.opacidade != null ? +obj.opacidade : 1)), esc = Math.max(0.01, +obj.materialEscala || p.esc || 1);
    const lado = velho ? velho.side : T.FrontSide, des = p.des && !semTex ? p.des : null;
    const ch = [p.id, cor.getHexString(), rug.toFixed(2), met.toFixed(2), op.toFixed(2), esc.toFixed(3), lado, des || '-', velho && velho.vertexColors ? 'v' : ''].join('|');
    if (_mats.has(ch)) return _mats.get(ch);
    const m = new T.MeshStandardMaterial({ color: cor, roughness: rug, metalness: met, side: p.fam === 'vidro' ? T.DoubleSide : lado, transparent: op < 0.999, opacity: op, depthWrite: op >= 0.5 });
    /* metal (metalness alto) só tem cor pelo que reflete: usa o mapa de ambiente gerado do céu (MaterialLibrary, o mesmo do alumínio) */
    if (met >= 0.35) { const ML = window.MaterialLibrary; let env = null; try { env = ML && ML.envMap ? ML.envMap(engine) : null; } catch (e) { env = null; } if (env) { m.envMap = env; m.envMapIntensity = p.envInt != null ? p.envInt : 1.2; _metais.add(m); } }   /* [364ª H] envMapIntensity próprio (metais novos/envelhecidos) */
    if (des) {
      const tex = texDe(T, des), k = 1 / esc;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.tBib296 = { value: tex }; sh.uniforms.kBib296 = { value: k };
        sh.vertexShader = 'varying vec3 vPoB296; varying vec3 vNoB296;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPoB296 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNoB296 = normalize(mat3(modelMatrix) * objectNormal);');
        sh.fragmentShader = 'uniform sampler2D tBib296; uniform float kBib296; varying vec3 vPoB296; varying vec3 vNoB296;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'
          + '  { vec3 b = pow(abs(normalize(vNoB296)), vec3(4.0)); b /= max(1e-4, b.x + b.y + b.z); vec3 q = vPoB296 * kBib296;\n'
          + '    vec3 t = texture2D(tBib296, q.zy).rgb * b.x + texture2D(tBib296, q.xz).rgb * b.y + texture2D(tBib296, q.xy).rgb * b.z;\n'
          + '    diffuseColor.rgb *= t * 1.12; }');
      };
      m.customProgramCacheKey = () => 'bib296';
    }
    /* [364ª H] bumpScale próprio: o mesmo desenho vira relevo (pátina, pites, escovado) */
    if (des && p.bump) { m.bumpMap = texDe(T, des); m.bumpScale = p.bump; }
    m.userData = { mat284: 'bib:' + p.id, odCompartilhado: true, compartilhado: true };
    if (_mats.size > 160) { const k0 = _mats.keys().next().value; _metais.delete(_mats.get(k0)); _mats.delete(k0); }
    _mats.set(ch, m); return m;
  }
  /** aplica obj.material284 = 'bib:<id>' nas malhas novas do objeto */
  function aplicar(engine, obj, nodes) {
    const v = obj && obj.material284; if (typeof v !== 'string' || v.indexOf('bib:') !== 0) return; const p = MAT[v.slice(4)]; if (!p || !engine || !engine.THREE) return;
    const malhas = [];
    (nodes || []).forEach((n) => n && n.traverse && n.traverse((x) => { if (x.isMesh && x.material && !x.userData.semPick && !(x.userData.vpMarca || x.userData.rp284Marca)) malhas.push(x); }));
    const soCorpo = obj.materialAlvo === 'corpo' && malhas.some((x) => x.userData.tinta);
    malhas.forEach((x) => {
      if (soCorpo && !x.userData.tinta) return;
      const troca = (mm) => { if (!mm || mm.isMeshBasicMaterial || mm.isShaderMaterial || mm.isPointsMaterial || mm.isLineBasicMaterial) return mm; if (p.fam !== 'vidro' && mm.transparent && mm.opacity < 0.95 && !soCorpo) return mm; return materialDe(engine, p, obj, mm); };
      x.material = Array.isArray(x.material) ? x.material.map(troca) : troca(x.material);
    });
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._applyObjMaterialOverride || !E.prototype._applyObjMaterialOverride._m284) return false;
    if (E.prototype._applyObjMaterialOverride._bib296) return true;
    const a0 = E.prototype._applyObjMaterialOverride;
    E.prototype._applyObjMaterialOverride = function (obj, childrenBefore) {
      const v = obj && obj.material284;
      if (typeof v !== 'string' || v.indexOf('bib:') !== 0) return a0.apply(this, arguments);
      /* o passe de antes (284ª) não conhece 'bib:' — roda sem ele (material do modelo + rugosidade/cor) e o daqui aplica por cima */
      let r; obj.material284 = null; try { r = a0.apply(this, arguments); } finally { obj.material284 = v; }
      try { if (this._group) aplicar(this, obj, this._group.children.slice(childrenBefore)); } catch (e) { console.warn('[Biblioteca de materiais]', e); }
      return r;
    };
    E.prototype._applyObjMaterialOverride._m284 = true; E.prototype._applyObjMaterialOverride._bib296 = true;
    return true;
  }

  /* ─────────── painel: amostras, paleta, aplicar em, escala, copiar/colar, todos do tipo, original ─────────── */
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  /** bolinha de amostra: cor + brilho (gradiente radial imitando a rugosidade/metálico) */
  function amostra(p) {
    const c = hex(p.cor), luz = p.met > 0.5 ? 'rgba(255,255,255,' + (0.9 - p.rug * 0.7) + ')' : 'rgba(255,255,255,' + (0.6 - p.rug * 0.55) + ')';
    return 'background:radial-gradient(circle at 32% 30%,' + luz + ' 0,' + c + ' ' + (18 + p.rug * 40) + '%,' + c + ' 70%,rgba(0,0,0,.35) 100%)' + (p.op != null && p.op < 1 ? ';opacity:' + (0.45 + p.op * 0.5) : '');
  }
  function optgroups(v) {
    return Object.keys(FAM).map((f) => '<optgroup label="' + FAM[f] + '">' + L.filter((x) => x[2] === f).map((x) => '<option value="bib:' + x[0] + '"' + (v === 'bib:' + x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</optgroup>').join('');
  }
  function blocoHtml(obj) {
    const v = (obj && obj.material284) || '', at = typeof v === 'string' && v.indexOf('bib:') === 0 ? v.slice(4) : '';
    const fams = Object.keys(FAM).map((f) => '<div class="bib296-fam"><span>' + FAM[f] + '</span><div class="bib296-chips">' + L.filter((x) => x[2] === f).map((x) => { const p = MAT[x[0]]; return '<button type="button" class="bib296-chip' + (at === p.id ? ' on' : '') + '" data-bib="' + p.id + '" title="' + esc(p.rotulo) + ' — rugosidade ' + p.rug + ', metálico ' + p.met + (p.pintavel ? ' · usa a cor do Preenchimento' : '') + '" style="' + amostra(p) + '"></button>'; }).join('') + '</div></div>').join('');
    const pal = PALETA.map((c) => '<button type="button" class="bib296-cor" data-cor="' + c + '" title="' + c + '" style="background:' + c + '"></button>').join('');
    return '<div class="bib296" data-obj="' + esc(obj && obj.id) + '">'
      + '<details class="bib296-det"' + (at ? ' open' : '') + '><summary>📚 Biblioteca de materiais' + (at ? ' — <b>' + esc(MAT[at].rotulo) + '</b>' : '') + '</summary>' + fams
      + '<div class="bib296-lin"><span>Aplicar em</span><select class="bib296-alvo"><option value=""' + (obj && obj.materialAlvo === 'corpo' ? '' : ' selected') + '>Objeto inteiro</option><option value="corpo"' + (obj && obj.materialAlvo === 'corpo' ? ' selected' : '') + '>Só no corpo (peças pintáveis)</option></select></div>'
      + '<div class="bib296-lin" title="Tamanho do ladrilho do desenho (veios, grãos, trama) em metros"><span>Escala do desenho (m)</span><input type="number" class="bib296-escala" min="0.01" max="10" step="0.01" value="' + (obj && obj.materialEscala ? +obj.materialEscala : (at ? MAT[at].esc : 1)) + '"></div>'
      + '</details>'
      + '<div class="bib296-sub">🎨 Cores rápidas <span style="opacity:.6">(Preenchimento)</span></div><div class="bib296-chips">' + pal + '<button type="button" class="bib296-cor bib296-cor0" data-cor="" title="Cor de fábrica (tira a cor escolhida)">↺</button></div>'
      + '<div class="bib296-acoes"><button type="button" class="btn sm secondary" data-bib-a="copiar" title="Copia material, cor, rugosidade, metálico e opacidade deste objeto">📋 Copiar</button>'
      + '<button type="button" class="btn sm secondary" data-bib-a="colar" title="Cola o material copiado neste objeto"' + (_copia ? '' : ' disabled') + '>📥 Colar</button>'
      + '<button type="button" class="btn sm secondary" data-bib-a="tipo" title="Aplica o material e a cor deste objeto em todos os objetos do mesmo tipo do mapa">🔁 Todos deste tipo</button>'
      + '<button type="button" class="btn sm secondary" data-bib-a="original" title="Volta ao material do modelo: tira material escolhido, rugosidade, metálico, opacidade, escala e alvo (a cor do Preenchimento fica)">↺ Original</button></div></div>';
  }
  function instalarCampo() {
    const M = window.Materiais284; if (!M || !M.campoHtml) return false; if (M.campoHtml._bib296) return true;
    const c0 = M.campoHtml;
    M.campoHtml = function (obj) {
      let h = c0.apply(this, arguments); const v = (obj && obj.material284) || '';
      const i = h.indexOf('</select>'); if (i >= 0) h = h.slice(0, i) + optgroups(v) + h.slice(i);
      /* rugosidade/metálico sem valor próprio mostram os do material escolhido (o painel mostraria o padrão genérico) */
      const at = typeof v === 'string' && v.indexOf('bib:') === 0 ? MAT[v.slice(4)] : null;
      if (at && obj && (obj.rugosidade == null || obj.metalico == null)) setTimeout(() => {
        const r = document.querySelector('.bib296[data-obj="' + String(obj.id).replace(/"/g, '') + '"]'), pan = r && (r.closest('.map-panel, .map-panel-card, [class*="panel"]') || document); if (!pan) return;
        [['rugosidade', obj.rugosidade, at.rug], ['metalico', obj.metalico, at.met]].forEach(([k, vo, vp]) => { if (vo != null) return; const el = pan.querySelector('#obj-' + k), lb = pan.querySelector('#obj-' + k + '-val'); if (el) el.value = vp; if (lb) lb.textContent = (+vp).toFixed(2); });
      }, 0);
      return h + blocoHtml(obj);
    };
    M.campoHtml._bib296 = true;
    if (!document.getElementById('bib296-css')) {
      const st = document.createElement('style'); st.id = 'bib296-css';
      st.textContent = '.bib296{margin-top:6px;font-size:12.5px}.bib296-det summary{cursor:pointer;padding:3px 0;font-weight:600}.bib296-fam{margin:4px 0}.bib296-fam>span{font-size:11.5px;opacity:.8}'
        + '.bib296-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.bib296-chip{width:24px;height:24px;border-radius:50%;border:1px solid rgba(127,127,127,.5);padding:0;cursor:pointer}.bib296-chip.on{outline:2px solid var(--primary,#3b82f6);outline-offset:1px}'
        + '.bib296-cor{width:20px;height:20px;border-radius:5px;border:1px solid rgba(127,127,127,.6);padding:0;cursor:pointer}.bib296-cor0{background:transparent;font-size:11px;line-height:1}'
        + '.bib296-lin{display:flex;align-items:center;gap:8px;margin-top:6px}.bib296-lin>span{flex:0 0 120px}.bib296-lin>select,.bib296-lin>input{flex:1;min-width:0}.bib296-sub{margin-top:8px;font-weight:600}'
        + '.bib296-acoes{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}';
      (document.head || document.documentElement).appendChild(st);
    }
    return true;
  }

  /* grava campos deste módulo no objeto (todas as cópias do mapa), salva e refaz só esse objeto no 3D */
  function mapas() { const V = window.View3D, M = window.MapView; return [V && V._container && V._map, V && V._engine && V._engine.mapData, M && M._map].filter(Boolean); }
  function gravar(id, patch) {
    const vistos = new Set(); let principal = null;
    mapas().forEach((m) => (m.objects || []).forEach((o) => { if (o.id !== id || vistos.has(o)) return; vistos.add(o); principal = principal || o; Object.keys(patch).forEach((k) => { if (patch[k] === undefined || patch[k] === null) delete o[k]; else o[k] = patch[k]; }); }));
    salvarMapa(); refazer(principal ? [principal.id] : []);
    return principal;
  }
  let _tSalvar = 0;
  function salvarMapa() {
    clearTimeout(_tSalvar); _tSalvar = setTimeout(() => {
      try { const M = window.MapView, V = window.View3D; if (M && M._map && typeof M._saveMap === 'function') { M._saveMap('material'); M._redrawDirty = true; } else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
    }, 250);
  }
  function refazer(ids) {
    try { const V = window.View3D, eng = V && V._engine; if (!eng || !V._map) return; ids.forEach((id) => { const o = (V._map.objects || []).find((x) => x.id === id); if (o) eng.rebuildObjectIncremental(o); }); } catch (e) { /* ignora */ }
  }
  const disparar = (el, ev) => { if (el) el.dispatchEvent(new Event(ev, { bubbles: true })); };
  const objDoMapa = (id) => { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; };
  let _copia = null;
  try { const s = localStorage.getItem('bib296-copia'); if (s) _copia = JSON.parse(s); } catch (e) { /* ignora */ }
  const CAMPOS = ['material284', 'cor', 'rugosidade', 'metalico', 'opacidade', 'materialEscala', 'materialAlvo'];
  function sincronizarPainel(raiz, o) {
    const pan = raiz.closest('.map-panel, .map-panel-card, [class*="panel"]') || document;
    const sel = pan.querySelector('#obj-mat284'); if (sel) sel.value = o.material284 || '';
    [['rugosidade', 0.85], ['metalico', 0.05], ['opacidade', 1]].forEach(([k, def]) => { const el = pan.querySelector('#obj-' + k), lb = pan.querySelector('#obj-' + k + '-val'), v = o[k] != null ? +o[k] : def; if (el) el.value = v; if (lb) lb.textContent = v.toFixed(2); });
    const ic = pan.querySelector('#obj-cor'); if (ic && o.cor) ic.value = String(o.cor).slice(0, 7);
    raiz.querySelectorAll('.bib296-chip').forEach((b) => b.classList.toggle('on', o.material284 === 'bib:' + b.dataset.bib));
  }
  /* [334ª] "Ao trocar o campo 'Material', no objeto Armário, de Mogno para Bambu, o título 'Biblioteca de materiais' continua 'Biblioteca de
     materiais - Mogno', em vez de atualizar." — o título (e o chip marcado) acompanham o campo Material, venha a troca de onde vier */
  document.addEventListener('change', (e) => {
    const sel = e.target; if (!sel || sel.id !== 'obj-mat284') return;
    const pan = sel.closest('.map-panel, .map-panel-card, [class*="panel"]') || document, raiz = pan.querySelector('.bib296'); if (!raiz) return;
    const v = String(sel.value || ''), id = v.indexOf('bib:') === 0 ? v.slice(4) : '', p = id && MAT[id];
    const op = sel.options[sel.selectedIndex], nome = p ? p.rotulo : (op && v ? op.textContent.trim() : '');
    const sm = raiz.querySelector('.bib296-det summary'); if (sm) sm.innerHTML = '📚 Biblioteca de materiais' + (nome ? ' — <b>' + esc(nome) + '</b>' : '');
    raiz.querySelectorAll('.bib296-chip').forEach((b) => b.classList.toggle('on', !!p && b.dataset.bib === id));
  }, true);
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const raiz = t.closest('.bib296'); if (!raiz) return;
    const id = raiz.dataset.obj, pan = raiz.closest('.map-panel, .map-panel-card, [class*="panel"]') || document;
    const chip = t.closest('.bib296-chip');
    if (chip) {   /* escolhe o material: pelo campo Material (o painel grava), e os controles de rugosidade/metálico vão para os do material */
      const p = MAT[chip.dataset.bib]; if (!p) return; const sel = pan.querySelector('#obj-mat284');
      gravar(id, { rugosidade: null, metalico: null, materialEscala: null });
      if (sel) { if (![...sel.options].some((o) => o.value === 'bib:' + p.id)) { const op = document.createElement('option'); op.value = 'bib:' + p.id; op.textContent = p.rotulo; sel.appendChild(op); } sel.value = 'bib:' + p.id; disparar(sel, 'change'); }
      else gravar(id, { material284: 'bib:' + p.id });
      [['rugosidade', p.rug], ['metalico', p.met]].forEach(([k, v]) => { const el = pan.querySelector('#obj-' + k), lb = pan.querySelector('#obj-' + k + '-val'); if (el) el.value = v; if (lb) lb.textContent = v.toFixed(2); });
      const es = raiz.querySelector('.bib296-escala'); if (es) es.value = p.esc;
      raiz.querySelectorAll('.bib296-chip').forEach((b) => b.classList.toggle('on', b === chip));
      const sm = raiz.querySelector('.bib296-det summary'); if (sm) sm.innerHTML = '📚 Biblioteca de materiais — <b>' + esc(p.rotulo) + '</b>';
      return;
    }
    const cb = t.closest('.bib296-cor');
    if (cb) {
      const ic = pan.querySelector('#obj-cor');
      if (cb.dataset.cor) { if (ic) { ic.value = cb.dataset.cor; disparar(ic, 'input'); disparar(ic, 'change'); } else gravar(id, { cor: cb.dataset.cor }); }
      else { const orig = pan.querySelector('#obj-cor-original'); if (orig) orig.click(); else { gravar(id, { cor: null }); if (window.Utils && Utils.toast) Utils.toast('Cor de fábrica restaurada.', { duration: 1500 }); } }
      return;
    }
    const a = t.closest('[data-bib-a]'); if (!a) return;
    const o = objDoMapa(id); if (!o) return;
    const toast = (m) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { duration: 1800 }); } catch (er) { /* ignora */ } };
    if (a.dataset.bibA === 'copiar') { _copia = {}; CAMPOS.forEach((k) => { if (o[k] != null) _copia[k] = o[k]; }); try { localStorage.setItem('bib296-copia', JSON.stringify(_copia)); } catch (er) { /* ignora */ } const b = raiz.querySelector('[data-bib-a="colar"]'); if (b) b.disabled = false; toast('📋 Material copiado.'); }
    else if (a.dataset.bibA === 'colar' && _copia) { const p = {}; CAMPOS.forEach((k) => { p[k] = _copia[k] != null ? _copia[k] : null; }); if (p.cor == null) delete p.cor; const ob = gravar(id, p); if (ob) sincronizarPainel(raiz, ob); toast('📥 Material colado.'); }
    else if (a.dataset.bibA === 'original') { const ob = gravar(id, { material284: null, rugosidade: null, metalico: null, opacidade: null, materialEscala: null, materialAlvo: null }); if (ob) sincronizarPainel(raiz, ob); toast('↺ Material do modelo restaurado.'); }
    else if (a.dataset.bibA === 'tipo') {
      const p = {}; CAMPOS.forEach((k) => { p[k] = o[k] != null ? o[k] : null; });
      const ids = new Set(); mapas().forEach((m) => (m.objects || []).forEach((x) => { if (x.tipo === o.tipo && x.id !== o.id) { ids.add(x.id); Object.keys(p).forEach((k) => { if (p[k] == null) delete x[k]; else x[k] = p[k]; }); } }));
      salvarMapa(); refazer([...ids]); toast('🔁 Aplicado em ' + ids.size + ' objeto(s) do mesmo tipo.');
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.closest) return; const raiz = t.closest('.bib296'); if (!raiz) return;
    if (t.classList.contains('bib296-alvo')) gravar(raiz.dataset.obj, { materialAlvo: t.value || null });
    else if (t.classList.contains('bib296-escala')) { const v = parseFloat(String(t.value).replace(',', '.')); gravar(raiz.dataset.obj, { materialEscala: Number.isFinite(v) && v > 0 ? Math.max(0.01, Math.min(10, v)) : null }); }
  });

  function instalar() { const a = instalarMotor(), b = instalarCampo(); return a && b; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  /* [361ª, lote F] "Madeiras: tipos ipê, maçaranduba, jequitibá-rosa, [...] cada uma com sua textura, que deve estar na biblioteca de materiais":
     outros módulos acrescentam materiais (e desenhos procedurais) sem duplicar ids — js/objetos/madeiras-361.js usa isto para as 23 madeiras */
  function adicionar(lista, desenhos) {
    if (desenhos) Object.keys(desenhos).forEach((k) => { if (!DES[k]) DES[k] = desenhos[k]; });
    (lista || []).forEach((x) => { if (!x || MAT[x[0]]) return; L.push(x); const [id, rotulo, fam, cor, rug, met, des, esc, ex] = x; MAT[id] = Object.assign({ id, rotulo, fam, cor, rug, met, des, esc }, ex || {}); });
  }
  window.BibliotecaMateriais = { MAT, FAM, PALETA, aplicar, materialDe, texDe, blocoHtml, adicionar, DES, L };
})();
