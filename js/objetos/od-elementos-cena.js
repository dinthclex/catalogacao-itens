/* =====================================================================================================================
 * js/objetos/od-elementos-cena.js — [252ª] ELEMENTOS DE CENA do botão "+" esquerdo do Ver em 3D (aba "Criar"), no espírito do Blender
 * (window.ElementosCena).
 *
 * Pedido: "Na seção Lâmpada, deveria introduzir objetos que emitem luz (conforme o programa Blender), porém, atualmente, só insere objetos na
 * cena, alguns sem emitir luz. Na seção 'Outros', o 'Armature' deve tornar-se 'Armadura'. O seu objetivo é ser usado para dar articulações em
 * personagens para poder fazer animações mais realistas [...] O 'Empty' deve tornar-se 'Vazio', pois representa uma coordenada no espaço de
 * mundo 3D sem um volume de objeto definido. Deve estar de acordo com a estrutura de dados usada no motor de renderização 3D. Quanto ao Texto,
 * Lattice, Speaker (deve tornar-se Alto-falante) e Câmera, verifique se o 3D deles está de acordo e estão funcionando."
 *
 * Tipos (objetos do mapa, aparecem no 2D e no 3D, painel de propriedades próprio):
 *   • 'luz' — modelos ponto / sol / holofote / area (os 4 tipos de luz do Blender 2.8+; o "Hemi" saiu do Blender e daqui):
 *       ponto → THREE.PointLight (entra no conjunto fixo de luzes pontuais do motor, eng._dynamicLights);
 *       sol → THREE.DirectionalLight; holofote → THREE.SpotLight (ângulo + mistura = penumbra); área → THREE.RectAreaLight.
 *     Como no Blender, a luz aponta para o −Z local dele, que aqui (Y para cima) é o −Y local do objeto: aponta para BAIXO; girar o objeto
 *     (Rotação X/Z do painel de Transformação) inclina o facho. Potência em watts (padrão 1000 W, como o Blender) → intensidade aproximada.
 *     Desenho no 3D (como o "overlay" do Blender): bulbo + círculos (ponto), sol com raios e linha da direção, cone do facho, retângulo/disco.
 *   • 'vazio' — THREE.Object3D (sem geometria, sem volume, sem colisão) desenhado só com linhas, nos tipos de exibição do Blender: eixos
 *     simples, setas (X vermelho, Y verde, Z azul — o Z do Blender é o Y para cima daqui), seta única, círculo, cubo, esfera e cone.
 *   • 'armadura' — esqueleto de verdade: THREE.Bone em hierarquia + THREE.Skeleton (a mesma estrutura que o three.js usa nos personagens),
 *     ossos desenhados como os octaedros do Blender, modo pose (rotação de cada osso, ao vivo), "Extrudar osso", modelos "Osso único" (o
 *     padrão do Blender) e "Esqueleto humano" (metarig básico), malha de corpo opcional (THREE.SkinnedMesh com pesos de cada osso) e uma
 *     "ação" com quadros-chave (grava a pose num tempo e toca em laço, interpolando as rotações).
 *   • 'lattice' — gaiola de pontos U × V × W (padrão 2 × 2 × 2, como o Blender) que DEFORMA os objetos escolhidos que estão dentro dela
 *     (interpolação trilinear dos deslocamentos dos pontos): mexer num ponto entorta a malha dos objetos ligados.
 *   • 'alto-falante' — fonte de som 3D (THREE.PositionalAudio no barramento "Sons do lugar" do UnifiedAudioManager): tom, acorde, ruído rosa,
 *     bipe ou um arquivo de áudio enviado; volume, tom, distância de referência e máxima, atenuação e o cone direcional (ângulos interno/
 *     externo e volume fora do cone), como as propriedades do Speaker do Blender.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hexN = (c, d) => { if (typeof c === 'number') return c; if (typeof c === 'string' && /^#[0-9a-f]{6}/i.test(c)) return parseInt(c.slice(1, 7), 16); return d; };

  // ─────────────────────────── utilidades de desenho (linhas, peça de clique) ───────────────────────────
  function linhas(T, pts, cor, opc) {
    opc = opc || {}; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const m = opc.tracejado ? new T.LineDashedMaterial({ color: cor, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: opc.op || 0.9, depthTest: opc.sempreVisivel ? false : true })
      : new T.LineBasicMaterial({ color: cor, transparent: true, opacity: opc.op || 0.95, depthTest: opc.sempreVisivel ? false : true });
    const L = new T.LineSegments(g, m); if (opc.tracejado) L.computeLineDistances(); L.userData.semPick = true; L.userData.semAssar = true; L.renderOrder = opc.sempreVisivel ? 900 : 0; L.castShadow = false; return L;
  }
  /** pontos de um círculo (segmentos) no plano: 'xz' (horizontal), 'xy' ou 'yz' */
  function circulo(out, r, plano, cx, cy, cz, seg) {
    seg = seg || 32;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, c0 = Math.cos(a0) * r, s0 = Math.sin(a0) * r, c1 = Math.cos(a1) * r, s1 = Math.sin(a1) * r;
      if (plano === 'xz') out.push(cx + c0, cy, cz + s0, cx + c1, cy, cz + s1);
      else if (plano === 'xy') out.push(cx + c0, cy + s0, cz, cx + c1, cy + s1, cz);
      else out.push(cx, cy + c0, cz + s0, cx, cy + c1, cz + s1);
    }
    return out;
  }
  /** Peça invisível que só serve para o clique/mira (objetos feitos só de linhas — o pick do motor procura malhas). */
  function pecaClique(T, g, w, h, d, y) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    m.position.y = y; m.castShadow = false; m.receiveShadow = false; m.userData.cliqueSo = true; m.userData.semAssar = true; g.add(m); return m;
  }
  const semSombra = (g) => g.traverse((x) => { if (x.isMesh || x.isLine) { x.castShadow = false; if (x.isLine) x.receiveShadow = false; } });
  const corLinha = 0xe5e7eb;

  // ─────────────────────────── categoria na janela Objetos ───────────────────────────
  function garantirCategoria() {
    const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cena')) return;
    const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros');
    C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cena', label: 'Elementos de cena (luzes, vazio, armadura, lattice, alto-falante)', cor: '#facc15', icone: '✨' });
  }
  function reg(tipo, rotulo, icone, def) {
    garantirCategoria(); const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: null, especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: 0xfacc15 }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cena');
    registrar(tipo, Object.assign({ rotulo, naoApoio: true, semEmpilhar: true }, def));
  }
  const ICONES = {
    luz: '<circle cx="12" cy="10" r="5"/><path d="M10 15v3h4v-3M12 2v2M4 10H2M22 10h-2M5.6 3.6l1.4 1.4M18.4 3.6L17 5"/>',
    vazio: '<path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18" stroke-dasharray="2 2"/>',
    armadura: '<path d="M12 3l2 4-2 7-2-7z"/><circle cx="12" cy="3" r="1.2"/><path d="M12 14l-4 6M12 14l4 6M12 8l-5 3M12 8l5 3"/>',
    lattice: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/><circle cx="4" cy="4" r="1"/><circle cx="20" cy="20" r="1"/>',
    'alto-falante': '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13"/>',
  };
  /** Acha o grupo 3D de um objeto já montado (para mexer ao vivo sem refazer a malha). */
  function grupoDe(obj) {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group) return null;
    let achou = null; E._group.children.forEach((n) => { if (achou) return; if (n.userData && n.userData.ecObjId === obj.id) achou = n; });
    return achou;
  }

  // ══════════════════════════════════════════ LUZ ══════════════════════════════════════════
  const LUZ_PAD = { cor: '#ffffff', potencia: 1000, forca: 1, alcance: 12, raio: 0.1, angulo: 45, mistura: 0.15, forma: 'quadrado', tamX: 1, tamY: 1, spread: 180, sombra: false };
  /* [253ª] LUZ DE ÁREA QUE ILUMINA DE VERDADE — a THREE.RectAreaLight só entra no shader do MeshStandard/MeshPhysical, mas paredes, pisos e boa
   *  parte da cena usam MeshLambertMaterial (sala de teste: 40 Lambert, 0 Standard) — a luz de área não acendia nada ali. Os trechos de shader do
   *  three (THREE.ShaderChunk) ganham aqui, uma vez, a parte DIFUSA da luz de área para Lambert e Phong: é a mesma integral exata do polígono
   *  (form factor do LTC com matriz identidade) que o MeshStandard usa no difuso dele, então os dois tipos de material ficam coerentes.
   *  SPREAD (como no Cycles: 180° = emissor comum; menor = luz dirigida, "softbox com colmeia"): o three não tem esse campo; ele vai num
   *  cisalhamento minúsculo entre os eixos X e Y da luz (cosseno entre halfWidth e halfHeight = (1 − spread/180) × 0,001, no máximo 0,06° —
   *  invisível na forma), que o shader lê para atenuar o que fica fora do cone: ângulo entre a normal do painel e a direção a partir do ponto
   *  do painel mais próximo. Luzes de área sem esse código (ex.: as do Modelador) ficam com 180°. Precisa rodar ANTES de o primeiro material
   *  ser compilado com luz de área (o three escolhe o programa pela quantidade de luzes, então a 1ª luz de área já recompila com o trecho novo). */
  let _areaShaderPronto = false;
  function prepararShaderLuzArea(T) {
    if (_areaShaderPronto || !T || !T.ShaderChunk) return; _areaShaderPronto = true;
    const SC = T.ShaderChunk;
    try {
      SC.lights_pars_begin += `
#if NUM_RECT_AREA_LIGHTS > 0
float ecAreaSpread( const in RectAreaLight L, const in vec3 P ) {
	vec3 hw = L.halfWidth; vec3 hh = L.halfHeight;
	float lw = length( hw ); float lh = length( hh );
	if ( lw < 1e-6 || lh < 1e-6 ) return 1.0;
	float d = dot( hw, hh ) / ( lw * lh );
	if ( d < 2e-6 ) return 1.0;
	float meio = clamp( 1.0 - d * 1000.0, 0.005, 1.0 ) * 1.5707963;
	vec3 nEm = - normalize( cross( hw, hh ) );
	vec3 v = P - L.position;
	vec3 q = L.position + hw * clamp( dot( v, hw ) / ( lw * lw ), -1.0, 1.0 ) + hh * clamp( dot( v, hh ) / ( lh * lh ), -1.0, 1.0 );
	vec3 dir = P - q; float len = length( dir );
	if ( len < 1e-4 ) return 1.0;
	float cosA = dot( dir / len, nEm );
	return smoothstep( cos( min( meio * 1.15 + 0.03, 1.5707963 ) ), cos( meio * 0.6 ), cosA );
}
vec3 ecAreaEdgeFF( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 ); float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float ts = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * ts;
}
float ecAreaFormFactor( const in RectAreaLight L, const in vec3 N, const in vec3 P ) {
	vec3 r0 = L.position + L.halfWidth - L.halfHeight;
	vec3 r1 = L.position - L.halfWidth - L.halfHeight;
	vec3 r2 = L.position - L.halfWidth + L.halfHeight;
	vec3 r3 = L.position + L.halfWidth + L.halfHeight;
	if ( dot( cross( r1 - r0, r3 - r0 ), P - r0 ) < 0.0 ) return 0.0;
	vec3 c0 = normalize( r0 - P ); vec3 c1 = normalize( r1 - P ); vec3 c2 = normalize( r2 - P ); vec3 c3 = normalize( r3 - P );
	vec3 f = ecAreaEdgeFF( c0, c1 ) + ecAreaEdgeFF( c1, c2 ) + ecAreaEdgeFF( c2, c3 ) + ecAreaEdgeFF( c3, c0 );
	float l = length( f );
	/* o referencial do LTC do three (T1, T2, N) é de mão esquerda: lá f.z = − dot( f, N ) no espaço da vista */
	return max( ( l * l - dot( f, N ) ) / ( l + 1.0 ), 0.0 );
}
#endif
`;
      const difusa = (mat) => `
#if NUM_RECT_AREA_LIGHTS > 0
void RE_Direct_RectArea_Ec${mat}( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ${mat}Material material, inout ReflectedLight reflectedLight ) {
	reflectedLight.directDiffuse += rectAreaLight.color * ecAreaSpread( rectAreaLight, geometryPosition ) * material.diffuseColor * ecAreaFormFactor( rectAreaLight, geometryNormal, geometryPosition );
}
#define RE_Direct_RectArea RE_Direct_RectArea_Ec${mat}
#endif
`;
      if (SC.lights_lambert_pars_fragment && !/RE_Direct_RectArea/.test(SC.lights_lambert_pars_fragment)) SC.lights_lambert_pars_fragment += difusa('Lambert');
      if (SC.lights_phong_pars_fragment && !/RE_Direct_RectArea/.test(SC.lights_phong_pars_fragment)) SC.lights_phong_pars_fragment += difusa('BlinnPhong');
      const fis = 'vec3 lightColor = rectAreaLight.color;';
      if (SC.lights_physical_pars_fragment && SC.lights_physical_pars_fragment.indexOf(fis) >= 0) SC.lights_physical_pars_fragment = SC.lights_physical_pars_fragment.replace(fis, 'vec3 lightColor = rectAreaLight.color * ecAreaSpread( rectAreaLight, geometryPosition );');
    } catch (e) { console.warn('[Luz de área] shader:', e); }
  }
  const luzCfg = (o) => Object.assign({}, LUZ_PAD, (o && o.luz) || {});
  /* watts do Blender → intensidade do three.js nesta cena (calibrada contra as luminárias do catálogo: 60 W de LED ≈ 1,15) — aproximação */
  const intPonto = (W) => cl(W, 0, 1e6) / 1000 * 3;
  function desenhoLuz(T, g, kind, s, y) {
    const pts = [], cor = hexN(s.cor, 0xffffff), on = true;
    const bulbo = new T.Mesh(new T.SphereGeometry(Math.max(0.035, Math.min(0.15, s.raio * 0.6)), 14, 10), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: on ? 0.95 : 0.4 }));
    bulbo.position.y = y; bulbo.userData.ecBulbo = true; bulbo.castShadow = false; g.add(bulbo);
    if (kind === 'ponto') { circulo(pts, 0.14, 'xz', 0, y, 0); circulo(pts, Math.max(0.05, s.raio), 'xy', 0, y, 0, 20); circulo(pts, Math.max(0.05, s.raio), 'yz', 0, y, 0, 20); pts.push(0, y - 0.14, 0, 0, Math.max(0, y - 0.14) * 0, 0); }
    if (kind === 'sol') { circulo(pts, 0.12, 'xz', 0, y, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pts.push(Math.cos(a) * 0.17, y, Math.sin(a) * 0.17, Math.cos(a) * 0.3, y, Math.sin(a) * 0.3); } pts.push(0, y, 0, 0, y - 1.6, 0); }
    if (kind === 'holofote') {
      const L = 1, r = Math.tan(cl(s.angulo, 1, 179) * D2R / 2) * L, ri = r * (1 - cl(s.mistura, 0, 1));
      circulo(pts, r, 'xz', 0, y - L, 0, 40); if (ri > 0.01) circulo(pts, ri, 'xz', 0, y - L, 0, 40);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pts.push(0, y, 0, Math.cos(a) * r, y - L, Math.sin(a) * r); }
      pts.push(0, y, 0, 0, y - L * 1.3, 0);
    }
    if (kind === 'area') {
      const X = Math.max(0.05, s.tamX), Z = Math.max(0.05, s.forma === 'quadrado' || s.forma === 'disco' ? s.tamX : s.tamY);
      if (s.forma === 'disco' || s.forma === 'elipse') { for (let i = 0; i < 40; i++) { const a0 = i / 40 * TAU, a1 = (i + 1) / 40 * TAU; pts.push(Math.cos(a0) * X / 2, y, Math.sin(a0) * Z / 2, Math.cos(a1) * X / 2, y, Math.sin(a1) * Z / 2); } }
      else pts.push(-X / 2, y, -Z / 2, X / 2, y, -Z / 2, X / 2, y, -Z / 2, X / 2, y, Z / 2, X / 2, y, Z / 2, -X / 2, y, Z / 2, -X / 2, y, Z / 2, -X / 2, y, -Z / 2);
      pts.push(0, y, 0, 0, y - 0.6, 0);
      const face = new T.Mesh(s.forma === 'disco' || s.forma === 'elipse' ? new T.CircleGeometry(0.5, 32) : new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }));
      face.rotation.x = Math.PI / 2; face.scale.set(X, Z, 1); face.position.y = y - 0.002; face.castShadow = false; face.userData.semAssar = true; g.add(face); bulbo.visible = false;
    }
    if (pts.length) g.add(linhas(T, pts, corLinha));
  }
  function depoisLuz(g, c) {
    const { T, obj, engine: eng } = c, kind = window.ObjDet.modeloDe(obj), s = luzCfg(obj), y = 0;
    g.userData.ecObjId = obj.id;
    desenhoLuz(T, g, kind, s, y); pecaClique(T, g, 0.32, 0.32, 0.32, y); semSombra(g);
    if (c.wf || obj.ligado === false) return;
    const cor = new T.Color(hexN(s.cor, 0xffffff));
    if (kind === 'ponto') {
      const luz = new T.PointLight(cor, intPonto(s.potencia), Math.max(0, s.alcance), 2);
      const v = new T.Vector3(0, y, 0); g.updateMatrixWorld(true); g.localToWorld(v); luz.position.copy(v);
      luz.userData.ownerObjId = obj.id; luz.userData._intensidadeOriginal = luz.intensity; luz.userData.odLampada = 'luz-cena';
      const L = eng._dynamicLights = eng._dynamicLights || [];
      for (let i = L.length - 1; i >= 0; i--) if (L[i].userData && L[i].userData.ownerObjId === obj.id) { if (L[i].parent) L[i].parent.remove(L[i]); L.splice(i, 1); }
      eng.scene.add(luz); L.push(luz); g.userData.ecLuz = luz;
      return;
    }
    let luz = null;
    if (kind === 'sol') { luz = new T.DirectionalLight(cor, cl(s.forca, 0, 1000)); }
    if (kind === 'holofote') { luz = new T.SpotLight(cor, intPonto(s.potencia) * 1.6, Math.max(0, s.alcance), cl(s.angulo, 1, 179) * D2R / 2, cl(s.mistura, 0, 1), 2); }
    if (kind === 'area') {
      prepararShaderLuzArea(T);   /* [253ª] antes da 1ª compilação com luz de área */
      const X = Math.max(0.05, s.tamX), Z = Math.max(0.05, s.forma === 'quadrado' || s.forma === 'disco' ? s.tamX : s.tamY), fator = (s.forma === 'disco' || s.forma === 'elipse') ? Math.PI / 4 : 1;
      /* disco/elipse: retângulo de MESMA área (a RectAreaLight só é retangular). Radiância = potência ÷ área (painel maior com os mesmos watts = mais suave).
       *  [253ª] calibrada pelo FLUXO da luz Ponto de mesmos watts (intPonto: I = W/1000 × 3 → fluxo 4πI; painel lambertiano: fluxo = π·L·área → L = 4I/área) */
      luz = new T.RectAreaLight(cor, intPonto(s.potencia) * 4 / Math.max(0.05, X * Z * fator), X * Math.sqrt(fator), Z * Math.sqrt(fator));
      luz.rotation.x = -Math.PI / 2;   /* a RectAreaLight emite para o −Z local dela: girada, emite para baixo (−Y), como a de área do Blender */
      luz.position.set(0, y, 0);
      /* [253ª] spread → cisalhamento minúsculo entre X e Y (ver prepararShaderLuzArea); a matriz fica fixa (matrixAutoUpdate = false) */
      const sp = cl(num(s.spread, 180), 1, 180), delta = (1 - sp / 180) * 1e-3;
      if (delta > 1e-6) { luz.updateMatrix(); luz.matrix.multiply(new T.Matrix4().set(1, delta, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)); luz.matrixAutoUpdate = false; luz.matrixWorldNeedsUpdate = true; }
      if (window.Engine3D && Engine3D._ensureRectAreaLightUniforms) Engine3D._ensureRectAreaLightUniforms();
    }
    if (!luz) return;
    if (kind !== 'area') luz.position.set(0, y, 0); luz.userData.ownerObjId = obj.id; luz.userData._intensidadeOriginal = luz.intensity; luz.userData.ecLuz = true;
    if (luz.target) { luz.target.position.set(0, y - 1, 0); g.add(luz.target); }   /* alvo 1 m abaixo, no referencial do objeto: gira junto com ele */
    if (s.sombra && luz.shadow && kind !== 'area') { luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -0.0004; if (kind === 'sol') { const cam = luz.shadow.camera; cam.left = cam.bottom = -12; cam.right = cam.top = 12; cam.near = 0.1; cam.far = 60; } }
    g.add(luz); g.userData.ecLuz = luz;
  }
  function painelLuz(obj) {
    const s = luzCfg(obj), kind = window.ObjDet.modeloDe(obj), f = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
    let h = '<div class="map-panel-section ec-luz"><div class="map-panel-section-title">💡 Luz (' + ({ ponto: 'Ponto', sol: 'Sol', holofote: 'Holofote', area: 'Área' }[kind]) + ')</div>'
      + '<label class="map-panel-field"><span>Cor</span><input type="color" id="ec-luz-cor" value="' + esc(String(s.cor).slice(0, 7)) + '"></label>';
    if (kind === 'sol') h += f('Força (intensidade)', 'ec-luz-forca', s.forca, ' min="0" max="100"', 'Como a "Força" do sol do Blender: 1 = sol comum');
    else h += f('Potência (W)', 'ec-luz-pot', s.potencia, ' min="0" max="1000000"', 'Watts, como no Blender (padrão 1000 W). Convertida para a intensidade desta cena (aproximação)');
    if (kind === 'ponto' || kind === 'holofote') h += f('Alcance (m, 0 = sem limite)', 'ec-luz-alc', s.alcance, ' min="0" max="1000"', 'Distância em que a luz se apaga por completo') + f('Raio da fonte (m)', 'ec-luz-raio', s.raio, ' min="0" max="5"', 'Tamanho da fonte (como o "Raio" do Blender) — aqui só muda o desenho');
    if (kind === 'holofote') h += f('Tamanho do facho (°)', 'ec-luz-ang', s.angulo, ' min="1" max="179"', 'Ângulo de abertura do cone (Spot Size)') + f('Mistura (0 a 1)', 'ec-luz-mis', s.mistura, ' min="0" max="1" step="0.05"', 'Suavidade da borda do facho (Blend) — vira a penumbra');
    if (kind === 'area') {   /* [253ª] campos como no Blender: Forma, Tamanho (ou X/Y), Spread */
      const xy = s.forma === 'retangulo' || s.forma === 'elipse';
      h += '<label class="map-panel-field" title="Como no Blender: Quadrado e Disco usam um Tamanho só; Retângulo e Elipse usam Tamanho X e Y. Disco e elipse são aproximados por um retângulo de mesma área."><span>Forma</span><select id="ec-luz-forma">' + [['quadrado', 'Quadrado'], ['retangulo', 'Retângulo'], ['disco', 'Disco'], ['elipse', 'Elipse']].map(([v, t]) => '<option value="' + v + '"' + (s.forma === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" title="Largura do painel que emite luz (no Disco, o diâmetro). Com a mesma potência, um painel maior dá luz mais suave e espalhada."><span id="ec-luz-tx-rot">' + (xy ? 'Tamanho X (m)' : 'Tamanho (m)') + '</span><input type="number" step="any" id="ec-luz-tx" value="' + s.tamX + '" min="0.05" max="50"></label>'
        + '<div id="ec-luz-ty-wrap"' + (xy ? '' : ' style="display:none"') + '>' + f('Tamanho Y (m)', 'ec-luz-ty', s.tamY, ' min="0.05" max="50"', 'Profundidade do painel (Retângulo e Elipse)') + '</div>'
        + f('Spread (°)', 'ec-luz-spread', num(s.spread, 180), ' min="1" max="180" step="1"', 'Quanto a luz se espalha a partir do painel, como o Spread do Blender: 180° = espalha para todos os lados (padrão); valores menores = luz dirigida para baixo do painel, como um softbox com colmeia (grade)');
    }
    if (kind !== 'ponto' && kind !== 'area') h += '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="ec-luz-sombra" style="width:auto"' + (s.sombra ? ' checked' : '') + '><span>Projeta sombra</span></label>';
    h += '<div style="font-size:11px;opacity:.75;line-height:1.4;margin-top:4px">A luz aponta para baixo, como no Blender; gire o objeto (Rotação X/Z) para inclinar o facho. ' + (kind === 'ponto' ? 'Entra no conjunto de luzes pontuais da cena (Configurações 3D › "Luzes pontuais ao mesmo tempo").' : kind === 'area' ? 'A luz de área ilumina paredes, pisos e objetos (emite só para o lado de baixo do painel; não projeta sombra).' : '') + ' O campo "Ligado" acende e apaga.</div></div>';
    return h;
  }
  function wireLuz(panel, obj, ctx, salvar) {
    const up = (p) => salvar({ luz: Object.assign({}, luzCfg(obj), p) });
    const n = (id, k, mn, mx) => panel.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: cl(num(e.target.value, LUZ_PAD[k]), mn, mx) }));
    panel.querySelector('#ec-luz-cor')?.addEventListener('change', (e) => up({ cor: e.target.value }));
    n('ec-luz-pot', 'potencia', 0, 1e6); n('ec-luz-forca', 'forca', 0, 1000); n('ec-luz-alc', 'alcance', 0, 1000); n('ec-luz-raio', 'raio', 0, 5); n('ec-luz-ang', 'angulo', 1, 179); n('ec-luz-mis', 'mistura', 0, 1); n('ec-luz-tx', 'tamX', 0.05, 50); n('ec-luz-ty', 'tamY', 0.05, 50);
    n('ec-luz-spread', 'spread', 1, 180);
    panel.querySelector('#ec-luz-forma')?.addEventListener('change', (e) => {
      const v = e.target.value, xy = v === 'retangulo' || v === 'elipse', w = panel.querySelector('#ec-luz-ty-wrap'), r = panel.querySelector('#ec-luz-tx-rot');
      if (w) w.style.display = xy ? '' : 'none'; if (r) r.textContent = xy ? 'Tamanho X (m)' : 'Tamanho (m)';   /* [253ª] mostra/oculta Y na hora */
      up({ forma: v });
    });
    panel.querySelector('#ec-luz-sombra')?.addEventListener('change', (e) => up({ sombra: e.target.checked }));
  }
  reg('luz', 'Luz (ponto, sol, holofote, área)', ICONES.luz, { padrao: 'ponto', painelExtra: painelLuz, wireExtra: wireLuz, modelos: {
    ponto: { rotulo: 'Ponto — luz em todas as direções (lâmpada)', w: 0.3, d: 0.3, h: 0.3, y0: 2.4, build: () => {}, depois: depoisLuz },
    sol: { rotulo: 'Sol — luz paralela vinda de muito longe (só a direção importa)', w: 0.3, d: 0.3, h: 0.3, y0: 4, build: () => {}, depois: depoisLuz },
    holofote: { rotulo: 'Holofote (Spot) — cone de luz com borda suave', w: 0.3, d: 0.3, h: 0.3, y0: 2.6, build: () => {}, depois: depoisLuz },
    area: { rotulo: 'Área — superfície que emite luz (painel, janela, softbox)', w: 1, d: 1, h: 0.05, y0: 2.6, build: () => {}, depois: depoisLuz },
  } });

  // ══════════════════════════════════════════ VAZIO ══════════════════════════════════════════
  function depoisVazio(g, c) {
    const { T, obj, W, H } = c, kind = window.ObjDet.modeloDe(obj), r = Math.max(0.02, W / 2), y = H / 2;
    g.userData.ecObjId = obj.id;
    /* o vazio É o Object3D: posição/rotação/escala sem geometria. As linhas são só o desenho dele (filhas, sem clique nem sombra). */
    const vz = new T.Object3D(); vz.name = 'vazio:' + (obj.nome || obj.id); vz.position.set(0, y, 0); vz.userData.vazio = { id: obj.id, exibicao: kind, tamanho: r }; g.add(vz); g.userData.ecVazio = vz;
    const P = [], cores = [];
    const seg = (a, b) => { P.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
    if (kind === 'eixos') { seg([-r, 0, 0], [r, 0, 0]); seg([0, -r, 0], [0, r, 0]); seg([0, 0, -r], [0, 0, r]); }
    if (kind === 'cubo') { const q = [[-r, -r, -r], [r, -r, -r], [r, -r, r], [-r, -r, r]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; seg(a, b); seg([a[0], r, a[2]], [b[0], r, b[2]]); seg(a, [a[0], r, a[2]]); } }
    if (kind === 'esfera') { circulo(P, r, 'xz', 0, 0, 0); circulo(P, r, 'xy', 0, 0, 0); circulo(P, r, 'yz', 0, 0, 0); }
    if (kind === 'circulo') circulo(P, r, 'xz', 0, 0, 0);
    if (kind === 'cone') { circulo(P, r, 'xz', 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; seg([Math.cos(a) * r, 0, Math.sin(a) * r], [0, 2 * r, 0]); } }
    if (P.length) vz.add(linhas(T, P, corLinha));
    if (kind === 'setas' || kind === 'seta') {
      const eixos = kind === 'seta' ? [[[0, 1, 0], 0xe5e7eb]] : [[[1, 0, 0], 0xef4444], [[0, 1, 0], 0x22c55e], [[0, 0, -1], 0x3b82f6]];   /* X, Z do Blender (= Y para cima daqui) e Y do Blender (= −Z do mapa) */
      eixos.forEach(([d, cor]) => {
        const q = [], e = [d[0] * r, d[1] * r, d[2] * r], p = (k) => [d[0] * r * k, d[1] * r * k, d[2] * r * k];
        q.push(0, 0, 0, ...e);
        const lado = Math.abs(d[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0], b = p(0.82), s = r * 0.07;
        q.push(...e, b[0] + lado[0] * s, b[1] + lado[1] * s, b[2] + lado[2] * s, ...e, b[0] - lado[0] * s, b[1] - lado[1] * s, b[2] - lado[2] * s);
        vz.add(linhas(T, q, cor));
      });
      if (kind === 'setas') {   /* letras X / Y / Z nas pontas (como no Blender: Z para cima) */
        [['X', [1.15 * r, 0, 0], '#ef4444'], ['Z', [0, 1.15 * r, 0], '#22c55e'], ['Y', [0, 0, -1.15 * r], '#3b82f6']].forEach(([t, p, cor]) => {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = cor; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 32, 34);
          const tx = new T.CanvasTexture(cv); const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); sp.scale.set(r * 0.25, r * 0.25, 1); sp.position.set(p[0], p[1], p[2]); sp.userData.semPick = true; vz.add(sp);
        });
      }
    }
    void cores;
    pecaClique(T, g, Math.max(0.1, W), Math.max(0.1, H), Math.max(0.1, c.D), y);
  }
  function painelVazio(obj) {
    const H = +obj.altura || 1, mapa = window.View3D && View3D._map, alt = (mapa && mapa.alturaPiso) || 2.8, yMundo = (obj.piso || 0) * alt + (+obj.elevacao || 0) + H / 2;
    return '<div class="map-panel-section"><div class="map-panel-section-title">✛ Vazio</div><div style="font-size:12px;line-height:1.45">Uma coordenada no espaço, sem volume: no motor é um <b>THREE.Object3D</b> (posição, rotação e escala, sem geometria). As linhas são só a exibição dele — escolha a forma em "Modelo" e o tamanho na largura.<br>Coordenada (mundo): <b>x ' + (+obj.x).toFixed(2) + ' · y ' + yMundo.toFixed(2) + ' · z ' + (+obj.y).toFixed(2) + '</b> m.</div></div>';
  }
  reg('vazio', 'Vazio (coordenada no espaço, sem volume)', ICONES.vazio, { padrao: 'eixos', painelExtra: painelVazio, modelos: {
    eixos: { rotulo: 'Eixos simples', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    setas: { rotulo: 'Setas (X, Y, Z)', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    seta: { rotulo: 'Seta única', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    circulo: { rotulo: 'Círculo', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    cubo: { rotulo: 'Cubo', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    esfera: { rotulo: 'Esfera', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
    cone: { rotulo: 'Cone', w: 1, d: 1, h: 1, y0: 0.5, build: () => {}, depois: depoisVazio },
  } });

  // ══════════════════════════════════════════ ARMADURA ══════════════════════════════════════════
  /* Osso: { nome, pai (índice, −1 = raiz), cab: [x,y,z], cau: [x,y,z] } no referencial da armadura (m; Y para cima, +Z = frente do objeto). */
  const OSSO_UNICO = () => [{ nome: 'Osso', pai: -1, cab: [0, 0, 0], cau: [0, 1, 0] }];
  function esqueletoHumano() {
    const o = [], add = (nome, pai, cab, cau) => { o.push({ nome, pai, cab, cau }); return o.length - 1; };
    const quadril = add('quadril', -1, [0, 0.95, 0], [0, 1.08, 0]);
    const col = add('coluna', quadril, [0, 1.08, 0], [0, 1.3, 0]);
    const peito = add('peito', col, [0, 1.3, 0], [0, 1.45, 0]);
    const pesc = add('pescoço', peito, [0, 1.45, 0], [0, 1.55, 0]);
    add('cabeça', pesc, [0, 1.55, 0], [0, 1.75, 0]);
    [['E', 1], ['D', -1]].forEach(([l, s]) => {
      const omb = add('ombro.' + l, peito, [0.03 * s, 1.42, 0], [0.18 * s, 1.42, 0]);
      const br = add('braço.' + l, omb, [0.18 * s, 1.42, 0], [0.45 * s, 1.42, 0]);
      const ante = add('antebraço.' + l, br, [0.45 * s, 1.42, 0], [0.7 * s, 1.42, 0]);
      add('mão.' + l, ante, [0.7 * s, 1.42, 0], [0.8 * s, 1.42, 0]);
      const cx = add('coxa.' + l, quadril, [0.1 * s, 0.95, 0], [0.1 * s, 0.52, 0]);
      const can = add('canela.' + l, cx, [0.1 * s, 0.52, 0], [0.1 * s, 0.09, 0]);
      add('pé.' + l, can, [0.1 * s, 0.09, 0], [0.1 * s, 0.02, 0.15]);
    });
    return o;
  }
  const ARM_PAD = () => ({ ossos: null, pose: {}, sel: 0, acao: { quadros: [], duracao: 2, tocando: false }, corpo: false });
  function armCfg(o) {
    const a = Object.assign(ARM_PAD(), (o && o.armadura) || {});
    if (!Array.isArray(a.ossos) || !a.ossos.length) a.ossos = window.ObjDet.modeloDe(o) === 'humano' ? esqueletoHumano() : OSSO_UNICO();
    if (!a.acao || !Array.isArray(a.acao.quadros)) a.acao = { quadros: [], duracao: 2, tocando: false };
    return a;
  }
  /** Geometria do osso no formato do Blender: octaedro com a base a 10 % do comprimento, da cabeça (0,0,0) à cauda (0,L,0). */
  function geoOsso(T, L) {
    const w = L * 0.1, b = L * 0.1, v = [0, 0, 0, -w, b, -w, w, b, -w, w, b, w, -w, b, w, 0, L, 0];
    const idx = [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); const q = g.toNonIndexed(); g.dispose(); q.computeVertexNormals(); return q;   /* [378ª] faces planas: com a normal média, o osso em losango ficava sem quinas */
  }
  function depoisArmadura(g, c) {
    const { T, obj } = c, a = armCfg(obj), ossos = a.ossos;
    g.userData.ecObjId = obj.id;
    const bones = ossos.map((o) => { const b = new T.Bone(); b.name = o.nome; return b; });
    ossos.forEach((o, i) => {
      const pai = o.pai >= 0 && o.pai < ossos.length ? ossos[o.pai] : null;
      bones[i].position.set(o.cab[0] - (pai ? pai.cab[0] : 0), o.cab[1] - (pai ? pai.cab[1] : 0), o.cab[2] - (pai ? pai.cab[2] : 0));
      if (pai) bones[o.pai].add(bones[i]);
    });
    const raiz = new T.Group(); raiz.name = 'armadura:' + (obj.nome || obj.id); g.add(raiz);
    bones.forEach((b, i) => { if (!(ossos[i].pai >= 0 && ossos[i].pai < ossos.length)) raiz.add(b); });
    const esqueleto = new T.Skeleton(bones);
    const matOsso = new T.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.6, metalness: 0, transparent: true, opacity: 0.85 }), matSel = new T.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, roughness: 0.5, transparent: true, opacity: 0.9 });
    const dir = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    ossos.forEach((o, i) => {
      dir.set(o.cau[0] - o.cab[0], o.cau[1] - o.cab[1], o.cau[2] - o.cab[2]); const L = Math.max(0.01, dir.length()); dir.normalize();
      const m = new T.Mesh(geoOsso(T, L), i === a.sel ? matSel : matOsso); m.quaternion.setFromUnitVectors(Y, dir); m.castShadow = false; m.userData.ossoIdx = i; m.userData.semAssar = true;
      bones[i].add(m);
      const arame = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x1f2937 })); arame.quaternion.copy(m.quaternion); arame.userData.semPick = true; bones[i].add(arame);
      bones[i].userData.ossoDir = dir.clone(); bones[i].userData.ossoL = L;
    });
    /* malha de corpo opcional: cápsulas ao longo de cada osso, num THREE.SkinnedMesh (pesos: o próprio osso e, perto da cabeça, o pai) */
    if (a.corpo && !c.wf) {
      const pos = [], nor = [], si = [], sw = [], ind = []; const tmp = new T.Vector3(), q = new T.Quaternion();
      ossos.forEach((o, i) => {
        dir.set(o.cau[0] - o.cab[0], o.cau[1] - o.cab[1], o.cau[2] - o.cab[2]); const L = Math.max(0.01, dir.length()); dir.normalize(); q.setFromUnitVectors(Y, dir);
        const r = cl(L * 0.18, 0.02, 0.09), cap = new T.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 4, 10), P = cap.attributes.position, N = cap.attributes.normal, base = pos.length / 3;
        for (let k = 0; k < P.count; k++) {
          tmp.set(P.getX(k), P.getY(k) + L / 2, P.getZ(k)); const t = cl(tmp.y / L, 0, 1); tmp.applyQuaternion(q); pos.push(tmp.x + o.cab[0], tmp.y + o.cab[1], tmp.z + o.cab[2]);
          tmp.set(N.getX(k), N.getY(k), N.getZ(k)).applyQuaternion(q); nor.push(tmp.x, tmp.y, tmp.z);
          const pai = o.pai >= 0 ? o.pai : i, wp = o.pai >= 0 && t < 0.25 ? 0.5 * (1 - t / 0.25) : 0;
          si.push(i, pai, 0, 0); sw.push(1 - wp, wp, 0, 0);
        }
        const I = cap.index.array; for (let k = 0; k < I.length; k++) ind.push(I[k] + base); cap.dispose();
      });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); geo.setIndex(ind);
      const corpo = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ color: hexN(obj.cor, 0xc9a27e), roughness: 0.7 })); corpo.castShadow = true; corpo.frustumCulled = false; corpo.userData.semAssar = true;
      raiz.add(corpo); raiz.updateMatrixWorld(true); corpo.bind(esqueleto); g.userData.ecCorpo = corpo;
    }
    g.userData.ecArmadura = { bones, esqueleto, ossos };
    aplicarPose(g, a.pose);
    const bb = new T.Box3(); ossos.forEach((o) => { bb.expandByPoint(new T.Vector3(...o.cab)); bb.expandByPoint(new T.Vector3(...o.cau)); });
    const sz = new T.Vector3(); bb.getSize(sz); const ct = new T.Vector3(); bb.getCenter(ct);
    const pc = pecaClique(T, g, Math.max(0.15, sz.x + 0.1), Math.max(0.15, sz.y + 0.05), Math.max(0.15, sz.z + 0.1), ct.y); pc.position.x = ct.x; pc.position.z = ct.z;
    if (a.acao && a.acao.tocando && a.acao.quadros.length > 1) tocando.add(obj.id); else tocando.delete(obj.id);
  }
  function aplicarPose(g, pose) {
    const A = g && g.userData.ecArmadura; if (!A) return;
    A.ossos.forEach((o, i) => { const r = (pose && pose[o.nome]) || [0, 0, 0]; A.bones[i].rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R); });
    g.updateMatrixWorld(true);
  }
  /* ação (quadros-chave): interpola as rotações (quatérnios, slerp) entre os quadros, em laço */
  const tocando = new Set(); let tAcao = 0;
  function quadroAcao(dt) {
    if (!tocando.size) return; tAcao += dt || 0.016;
    const V = window.View3D, map = V && V._map; if (!map) return;
    tocando.forEach((id) => {
      const o = (map.objects || []).find((x) => x.id === id), g = o && grupoDe(o); if (!o || !g || !g.userData.ecArmadura) return;
      const a = armCfg(o), Q = a.acao.quadros.slice().sort((p, q) => p.t - q.t); if (Q.length < 2) return;
      const dur = Math.max(Q[Q.length - 1].t, +a.acao.duracao || 2), t = tAcao % dur; let i = 0; while (i < Q.length - 1 && Q[i + 1].t <= t) i++;
      const A0 = Q[i], A1 = Q[(i + 1) % Q.length], t1 = A1.t > A0.t ? A1.t : dur + A1.t, k = cl((t - A0.t) / Math.max(1e-3, t1 - A0.t), 0, 1), T = window.THREE;
      const qa = new T.Quaternion(), qb = new T.Quaternion(), e = new T.Euler();
      g.userData.ecArmadura.ossos.forEach((os, j) => {
        const ra = (A0.pose && A0.pose[os.nome]) || [0, 0, 0], rb = (A1.pose && A1.pose[os.nome]) || [0, 0, 0];
        qa.setFromEuler(e.set(ra[0] * D2R, ra[1] * D2R, ra[2] * D2R)); qb.setFromEuler(e.set(rb[0] * D2R, rb[1] * D2R, rb[2] * D2R));
        g.userData.ecArmadura.bones[j].quaternion.copy(qa).slerp(qb, k);
      });
      g.updateMatrixWorld(true);
    });
  }
  function painelArmadura(obj) {
    const a = armCfg(obj), sel = cl(a.sel | 0, 0, a.ossos.length - 1), o = a.ossos[sel], r = a.pose[o.nome] || [0, 0, 0], cm = (v) => +(v * 100).toFixed(1);
    const sl = (eixo, i) => '<label class="map-panel-field"><span>Rotação ' + eixo + ' (°): <b id="ec-arm-rv' + i + '">' + Math.round(r[i]) + '</b></span><input type="range" min="-180" max="180" step="1" id="ec-arm-r' + i + '" value="' + r[i] + '"></label>';
    const xyz = (pref, v, rot) => '<div style="display:flex;gap:4px">' + ['x', 'y', 'z'].map((k, i) => '<label class="map-panel-field" style="flex:1"><span>' + rot + ' ' + k.toUpperCase() + ' (cm)</span><input type="number" step="any" id="' + pref + i + '" value="' + cm(v[i]) + '"></label>').join('') + '</div>';
    return '<div class="map-panel-section ec-arm"><div class="map-panel-section-title">🦴 Armadura (' + a.ossos.length + ' osso' + (a.ossos.length > 1 ? 's' : '') + ')</div>'
      + '<div style="font-size:11px;opacity:.8;line-height:1.4;margin-bottom:4px">Esqueleto para articular personagens: no motor é uma hierarquia de <b>THREE.Bone</b> com um <b>THREE.Skeleton</b>. Cada osso gira em volta da cabeça dele e leva os filhos junto.</div>'
      + '<label class="map-panel-field"><span>Osso</span><select id="ec-arm-sel">' + a.ossos.map((x, i) => '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + esc(x.nome) + (x.pai >= 0 ? ' ← ' + esc(a.ossos[x.pai] ? a.ossos[x.pai].nome : '') : '') + '</option>').join('') + '</select></label>'
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Modo pose</div>' + sl('X', 0) + sl('Y', 1) + sl('Z', 2)
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="ec-arm-zerar" title="Volta todos os ossos à pose de descanso">↺ Pose de descanso</button></div>'
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Modo edição (osso selecionado)</div>'
      + '<label class="map-panel-field"><span>Nome</span><input type="text" id="ec-arm-nome" value="' + esc(o.nome) + '"></label>'
      + xyz('ec-arm-cab', o.cab, 'Cabeça') + xyz('ec-arm-cau', o.cau, 'Cauda')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="ec-arm-ext" title="Cria um osso filho saindo da cauda do selecionado (E no Blender)">➕ Extrudar osso</button><button type="button" class="btn secondary sm" id="ec-arm-del"' + (a.ossos.length < 2 ? ' disabled' : '') + ' title="Apaga o osso selecionado e os filhos dele">🗑️ Apagar osso</button></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="ec-arm-corpo" style="width:auto"' + (a.corpo ? ' checked' : '') + '><span>Malha de corpo (SkinnedMesh com pesos dos ossos)</span></label>'
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Ação (quadros-chave)</div>'
      + '<div style="font-size:11px;opacity:.8">' + (a.acao.quadros.length ? a.acao.quadros.map((q) => q.t.toFixed(2) + ' s').join(' · ') : 'Nenhum quadro-chave.') + '</div>'
      + '<div style="display:flex;gap:4px;align-items:flex-end;flex-wrap:wrap"><label class="map-panel-field" style="width:90px"><span>Tempo (s)</span><input type="number" step="0.1" min="0" id="ec-arm-t" value="' + (a.acao.quadros.length ? (Math.max(...a.acao.quadros.map((q) => q.t)) + 0.5).toFixed(1) : '0') + '"></label>'
      + '<button type="button" class="btn secondary sm" id="ec-arm-key" title="Grava a pose atual de todos os ossos neste tempo">🔑 Gravar quadro</button>'
      + '<button type="button" class="btn secondary sm" id="ec-arm-play"' + (a.acao.quadros.length < 2 ? ' disabled' : '') + '>' + (a.acao.tocando ? '⏸ Parar' : '▶ Tocar em laço') + '</button>'
      + '<button type="button" class="btn secondary sm" id="ec-arm-limpa"' + (a.acao.quadros.length ? '' : ' disabled') + '>Limpar</button></div></div>';
  }
  function wireArmadura(panel, obj, ctx, salvar) {
    const up = (p) => salvar({ armadura: Object.assign(armCfg(obj), p) });
    const a0 = () => armCfg(obj);
    panel.querySelector('#ec-arm-sel')?.addEventListener('change', (e) => up({ sel: +e.target.value }));
    [0, 1, 2].forEach((i) => {
      const el = panel.querySelector('#ec-arm-r' + i); if (!el) return;
      /* ao vivo (sem refazer a malha): só gira o osso; grava ao soltar */
      el.addEventListener('input', () => { const a = a0(), o = a.ossos[cl(a.sel | 0, 0, a.ossos.length - 1)], r = (a.pose[o.nome] || [0, 0, 0]).slice(); r[i] = +el.value; a.pose[o.nome] = r; obj.armadura = a; const v = panel.querySelector('#ec-arm-rv' + i); if (v) v.textContent = el.value; aplicarPose(grupoDe(obj), a.pose); });
      el.addEventListener('change', () => up({ pose: a0().pose }));
    });
    panel.querySelector('#ec-arm-zerar')?.addEventListener('click', () => up({ pose: {} }));
    panel.querySelector('#ec-arm-nome')?.addEventListener('change', (e) => { const a = a0(), i = cl(a.sel | 0, 0, a.ossos.length - 1), velho = a.ossos[i].nome, novo = String(e.target.value || '').trim() || velho; a.ossos[i].nome = novo; if (a.pose[velho]) { a.pose[novo] = a.pose[velho]; delete a.pose[velho]; } up({ ossos: a.ossos, pose: a.pose }); });
    ['cab', 'cau'].forEach((k) => [0, 1, 2].forEach((j) => panel.querySelector('#ec-arm-' + k + j)?.addEventListener('change', (e) => {
      const a = a0(), i = cl(a.sel | 0, 0, a.ossos.length - 1), v = num(e.target.value, 0) / 100, o = a.ossos[i], d = v - o[k][j]; o[k][j] = v;
      if (k === 'cau') a.ossos.forEach((f) => { if (f.pai === i && Math.abs(f.cab[j] - (o.cau[j] - d)) < 1e-6) f.cab[j] = v; });   /* filhos conectados acompanham a cauda */
      up({ ossos: a.ossos });
    })));
    panel.querySelector('#ec-arm-ext')?.addEventListener('click', () => {
      const a = a0(), i = cl(a.sel | 0, 0, a.ossos.length - 1), o = a.ossos[i], d = [o.cau[0] - o.cab[0], o.cau[1] - o.cab[1], o.cau[2] - o.cab[2]], L = Math.hypot(...d) || 1, k = 0.3 / L;
      let nome = o.nome + '.001', n = 1; while (a.ossos.some((x) => x.nome === nome)) nome = o.nome + '.' + String(++n).padStart(3, '0');
      a.ossos.push({ nome, pai: i, cab: o.cau.slice(), cau: [o.cau[0] + d[0] * k, o.cau[1] + d[1] * k, o.cau[2] + d[2] * k] }); up({ ossos: a.ossos, sel: a.ossos.length - 1 });
    });
    panel.querySelector('#ec-arm-del')?.addEventListener('click', () => {
      const a = a0(), i = cl(a.sel | 0, 0, a.ossos.length - 1), fora = new Set([i]); let mudou = true;
      while (mudou) { mudou = false; a.ossos.forEach((x, j) => { if (!fora.has(j) && fora.has(x.pai)) { fora.add(j); mudou = true; } }); }
      const mapa = []; const novos = []; a.ossos.forEach((x, j) => { if (!fora.has(j)) { mapa[j] = novos.length; novos.push(x); } });
      novos.forEach((x) => { x.pai = x.pai >= 0 && mapa[x.pai] != null ? mapa[x.pai] : -1; }); up({ ossos: novos.length ? novos : OSSO_UNICO(), sel: 0 });
    });
    panel.querySelector('#ec-arm-corpo')?.addEventListener('change', (e) => up({ corpo: e.target.checked }));
    panel.querySelector('#ec-arm-key')?.addEventListener('click', () => { const a = a0(), t = Math.max(0, num(panel.querySelector('#ec-arm-t').value, 0)); const Q = a.acao.quadros.filter((q) => Math.abs(q.t - t) > 1e-3); Q.push({ t, pose: JSON.parse(JSON.stringify(a.pose || {})) }); Q.sort((p, q) => p.t - q.t); up({ acao: Object.assign({}, a.acao, { quadros: Q, duracao: Math.max(Q[Q.length - 1].t + 0.5, 0.5) }) }); });
    panel.querySelector('#ec-arm-play')?.addEventListener('click', () => { const a = a0(); tAcao = 0; up({ acao: Object.assign({}, a.acao, { tocando: !a.acao.tocando }) }); });
    panel.querySelector('#ec-arm-limpa')?.addEventListener('click', () => { const a = a0(); up({ acao: { quadros: [], duracao: 2, tocando: false } }); });
  }
  reg('armadura', 'Armadura (esqueleto para animar personagens)', ICONES.armadura, { padrao: 'osso', painelExtra: painelArmadura, wireExtra: wireArmadura, modelos: {
    osso: { rotulo: 'Osso único (como a armadura nova do Blender)', w: 0.3, d: 0.3, h: 1, build: () => {}, depois: depoisArmadura },
    humano: { rotulo: 'Esqueleto humano (metarig básico, 1,75 m)', w: 1.7, d: 0.4, h: 1.8, build: () => {}, depois: depoisArmadura },
  } });

  // ══════════════════════════════════════════ LATTICE ══════════════════════════════════════════
  const LAT_PAD = { u: 2, v: 2, w: 2, pts: {}, alvos: [], sel: '0,0,0' };
  const latCfg = (o) => { const s = Object.assign({}, LAT_PAD, (o && o.lattice) || {}); s.u = cl(s.u | 0, 2, 16); s.v = cl(s.v | 0, 2, 16); s.w = cl(s.w | 0, 2, 16); s.pts = s.pts || {}; s.alvos = Array.isArray(s.alvos) ? s.alvos : []; return s; };
  /** posição de repouso (local, base em y = 0) do ponto i,j,k e o deslocamento gravado */
  const latRep = (s, W, H, D, i, j, k) => [(i / (s.u - 1) - 0.5) * W, (j / (s.v - 1)) * H, (k / (s.w - 1) - 0.5) * D];
  const latOff = (s, i, j, k) => s.pts[i + ',' + j + ',' + k] || [0, 0, 0];
  function depoisLattice(g, c) {
    const { T, obj, W, H, D } = c, s = latCfg(obj); g.userData.ecObjId = obj.id;
    const P = [], pts = [], pos = (i, j, k) => { const r = latRep(s, W, H, D, i, j, k), o = latOff(s, i, j, k); return [r[0] + o[0], r[1] + o[1], r[2] + o[2]]; };
    for (let i = 0; i < s.u; i++) for (let j = 0; j < s.v; j++) for (let k = 0; k < s.w; k++) {
      const p = pos(i, j, k); pts.push(...p);
      if (i + 1 < s.u) P.push(...p, ...pos(i + 1, j, k)); if (j + 1 < s.v) P.push(...p, ...pos(i, j + 1, k)); if (k + 1 < s.w) P.push(...p, ...pos(i, j, k + 1));
    }
    g.add(linhas(T, P, 0xc4b5fd));
    const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const pp = new T.Points(gp, new T.PointsMaterial({ color: 0x0f172a, size: 7, sizeAttenuation: false })); pp.userData.semPick = true; g.add(pp);
    const [si, sj, sk] = String(s.sel).split(',').map((x) => x | 0), ps = pos(cl(si, 0, s.u - 1), cl(sj, 0, s.v - 1), cl(sk, 0, s.w - 1));
    const gs = new T.BufferGeometry(); gs.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); const psel = new T.Points(gs, new T.PointsMaterial({ color: 0xf97316, size: 11, sizeAttenuation: false, depthTest: false })); psel.renderOrder = 950; psel.userData.semPick = true; g.add(psel);
    /* [378ª] o ponto escolhido aparece por cima de tudo só de perto (para editar); a mais de 8 m ele diminui e fica atrás das paredes — antes um quadrado
       laranja atravessava os prédios a 45 m de distância */
    const vs = new T.Vector3(), vc = new T.Vector3(); psel.onBeforeRender = (r, sc, cam) => { const d = vs.set(ps[0], ps[1], ps[2]).applyMatrix4(psel.matrixWorld).distanceTo(vc.setFromMatrixPosition(cam.matrixWorld)); psel.material.depthTest = d > 8; psel.material.size = d > 8 ? Math.max(2, 88 / d) : 11; };
    pecaClique(T, g, W, H, D, H / 2);
    /* objetos ligados: refeitos para receber a deformação nova (assinatura evita laço: só refaz quando a gaiola mudou) */
    const sig = JSON.stringify([s.u, s.v, s.w, s.pts, W, H, D, obj.x, obj.y, obj.angulo, obj.elevacao]);
    if (g.userData.ecSigAnt !== undefined) return;
    const ant = latSig.get(obj.id); latSig.set(obj.id, sig);
    if (ant !== undefined && ant !== sig) setTimeout(() => refazerAlvos(obj), 0);
  }
  const latSig = new Map();
  function refazerAlvos(lat) {
    const V = window.View3D, E = V && V._engine, map = V && V._map; if (!E || !map) return;
    latCfg(lat).alvos.forEach((id) => { const o = (map.objects || []).find((x) => x.id === id); if (o) try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } });
  }
  /** Deforma as malhas novas de um objeto que está ligado a uma lattice (chamado logo depois de o motor montar o objeto). */
  function deformarPorLattice(eng, obj, nos) {
    const map = eng.mapData; if (!map || !nos.length) return;
    const lats = (map.objects || []).filter((l) => l.tipo === 'lattice' && l.lattice && Array.isArray(l.lattice.alvos) && l.lattice.alvos.indexOf(obj.id) >= 0);
    if (!lats.length) return;
    const T = eng.THREE, alt = map.alturaPiso || 2.8;
    lats.forEach((lat) => {
      const s = latCfg(lat), W = +lat.largura || 1, H = +lat.altura || 1, D = +lat.profundidade || 1;
      const base = new T.Matrix4().compose(new T.Vector3(+lat.x || 0, (lat.piso || 0) * alt + (+lat.elevacao || 0), +lat.y || 0), new T.Quaternion().setFromEuler(new T.Euler(0, window.objAnguloToRotY ? objAnguloToRotY(lat.angulo || 0) : -(lat.angulo || 0), 0)), new T.Vector3(1, 1, 1));
      const inv = base.clone().invert(), v = new T.Vector3();
      const deslocar = (lx, ly, lz) => {
        const fu = (lx / W + 0.5) * (s.u - 1), fv = (ly / H) * (s.v - 1), fw = (lz / D + 0.5) * (s.w - 1);
        if (fu < -1e-6 || fv < -1e-6 || fw < -1e-6 || fu > s.u - 1 + 1e-6 || fv > s.v - 1 + 1e-6 || fw > s.w - 1 + 1e-6) return null;   /* fora da gaiola: não deforma */
        const i0 = cl(Math.floor(fu), 0, s.u - 2), j0 = cl(Math.floor(fv), 0, s.v - 2), k0 = cl(Math.floor(fw), 0, s.w - 2), a = fu - i0, b = fv - j0, cc = fw - k0, out = [0, 0, 0];
        for (let di = 0; di < 2; di++) for (let dj = 0; dj < 2; dj++) for (let dk = 0; dk < 2; dk++) { const p = (di ? a : 1 - a) * (dj ? b : 1 - b) * (dk ? cc : 1 - cc); if (!p) continue; const o = latOff(s, i0 + di, j0 + dj, k0 + dk); out[0] += o[0] * p; out[1] += o[1] * p; out[2] += o[2] * p; }
        return out;
      };
      nos.forEach((n) => { n.updateWorldMatrix(true, true); n.traverse((m) => {   /* recém-montado: a matriz de mundo ainda não foi calculada (pais incluídos) */
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || m.isInstancedMesh || m.isSkinnedMesh) return;
        const mw = m.matrixWorld, mwInv = mw.clone().invert();
        const g2 = m.geometry.clone(), P = g2.attributes.position; let mexeu = false;
        for (let i = 0; i < P.count; i++) {
          v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(mw).applyMatrix4(inv);
          const d = deslocar(v.x, v.y, v.z); if (!d || (!d[0] && !d[1] && !d[2])) continue;
          v.x += d[0]; v.y += d[1]; v.z += d[2]; v.applyMatrix4(base).applyMatrix4(mwInv); P.setXYZ(i, v.x, v.y, v.z); mexeu = true;
        }
        if (mexeu) { g2.computeVertexNormals(); g2.computeBoundingSphere(); g2.computeBoundingBox(); m.geometry = g2; m.userData.deformadoLattice = lat.id; }
        else g2.dispose();
      }); });
    });
  }
  function painelLattice(obj) {
    const s = latCfg(obj), [si, sj, sk] = String(s.sel).split(',').map((x) => x | 0), off = latOff(s, si, sj, sk), cm = (v) => +(v * 100).toFixed(1);
    const map = window.View3D && View3D._map || window.MapView && MapView._map, W = +obj.largura || 1, D = +obj.profundidade || 1;
    const dentro = ((map && map.objects) || []).filter((o) => o !== obj && o.tipo !== 'lattice' && Math.hypot((+o.x || 0) - obj.x, (+o.y || 0) - obj.y) <= Math.max(W, D) * 0.75 + 0.5);
    const selPt = (rot, id, n, v) => '<label class="map-panel-field" style="flex:1"><span>' + rot + '</span><select id="' + id + '">' + Array.from({ length: n }, (_, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select></label>';
    return '<div class="map-panel-section ec-lat"><div class="map-panel-section-title">▧ Lattice (gaiola de deformação)</div>'
      + '<div style="font-size:11px;opacity:.8;line-height:1.4;margin-bottom:4px">Como no Blender: os pontos da gaiola deformam as malhas dos objetos ligados (abaixo) que estão dentro dela.</div>'
      + '<div style="display:flex;gap:4px">' + ['u', 'v', 'w'].map((k) => '<label class="map-panel-field" style="flex:1"><span>Resolução ' + k.toUpperCase() + '</span><input type="number" min="2" max="16" step="1" id="ec-lat-' + k + '" value="' + s[k] + '"></label>').join('') + '</div>'
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Ponto selecionado (laranja)</div><div style="display:flex;gap:4px">' + selPt('U', 'ec-lat-si', s.u, si) + selPt('V', 'ec-lat-sj', s.v, sj) + selPt('W', 'ec-lat-sk', s.w, sk) + '</div>'
      + '<div style="display:flex;gap:4px">' + ['X', 'Y', 'Z'].map((k, i) => '<label class="map-panel-field" style="flex:1"><span>Deslocar ' + k + ' (cm)</span><input type="number" step="any" id="ec-lat-o' + i + '" value="' + cm(off[i]) + '"></label>').join('') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="ec-lat-afunila" title="Aproxima os pontos de cima do centro (afunila 30 %)">⏶ Afunilar o topo</button><button type="button" class="btn secondary sm" id="ec-lat-torce" title="Gira os pontos de cima 25° em volta do eixo vertical">⟲ Torcer</button><button type="button" class="btn secondary sm" id="ec-lat-zera">↺ Zerar pontos</button></div>'
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Objetos deformados</div>'
      + (dentro.length ? dentro.slice(0, 30).map((o) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" class="ec-lat-alvo" data-id="' + esc(o.id) + '" style="width:auto"' + (s.alvos.indexOf(o.id) >= 0 ? ' checked' : '') + '><span>' + esc(o.nome || o.tipo) + '</span></label>').join('') : '<div style="font-size:11px;opacity:.75">Nenhum objeto dentro ou perto da gaiola. Coloque um objeto dentro dela.</div>')
      + '</div>';
  }
  function wireLattice(panel, obj, ctx, salvar) {
    const up = (p) => salvar({ lattice: Object.assign(latCfg(obj), p) });
    ['u', 'v', 'w'].forEach((k) => panel.querySelector('#ec-lat-' + k)?.addEventListener('change', (e) => up({ [k]: cl(num(e.target.value, 2) | 0, 2, 16), pts: {}, sel: '0,0,0' })));
    const selAtual = () => [panel.querySelector('#ec-lat-si').value, panel.querySelector('#ec-lat-sj').value, panel.querySelector('#ec-lat-sk').value].join(',');
    ['si', 'sj', 'sk'].forEach((k) => panel.querySelector('#ec-lat-' + k)?.addEventListener('change', () => up({ sel: selAtual() })));
    [0, 1, 2].forEach((i) => panel.querySelector('#ec-lat-o' + i)?.addEventListener('change', (e) => { const s = latCfg(obj), k = selAtual(), o = (s.pts[k] || [0, 0, 0]).slice(); o[i] = num(e.target.value, 0) / 100; s.pts[k] = o; up({ pts: s.pts, sel: k }); }));
    const topo = (fn) => { const s = latCfg(obj), W = +obj.largura || 1, H = +obj.altura || 1, D = +obj.profundidade || 1; for (let i = 0; i < s.u; i++) for (let k = 0; k < s.w; k++) { const j = s.v - 1, r = latRep(s, W, H, D, i, j, k), o = (s.pts[i + ',' + j + ',' + k] || [0, 0, 0]).slice(); fn(r, o); s.pts[i + ',' + j + ',' + k] = o; } up({ pts: s.pts }); };
    panel.querySelector('#ec-lat-afunila')?.addEventListener('click', () => topo((r, o) => { o[0] -= r[0] * 0.3; o[2] -= r[2] * 0.3; }));
    panel.querySelector('#ec-lat-torce')?.addEventListener('click', () => topo((r, o) => { const x = r[0] + o[0], z = r[2] + o[2], a = 25 * D2R; o[0] = x * Math.cos(a) - z * Math.sin(a) - r[0]; o[2] = x * Math.sin(a) + z * Math.cos(a) - r[2]; }));
    panel.querySelector('#ec-lat-zera')?.addEventListener('click', () => up({ pts: {} }));
    panel.querySelectorAll('.ec-lat-alvo').forEach((cb) => cb.addEventListener('change', () => {
      const s = latCfg(obj), id = cb.dataset.id, antes = s.alvos.slice(); s.alvos = s.alvos.filter((x) => x !== id); if (cb.checked) s.alvos.push(id);
      obj.lattice = s; up({ alvos: s.alvos }); const V = window.View3D, E = V && V._engine, o = V && V._map && (V._map.objects || []).find((x) => x.id === id); if (E && o) try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ }
      void antes;
    }));
  }
  reg('lattice', 'Lattice (gaiola que deforma objetos)', ICONES.lattice, { padrao: 'gaiola', painelExtra: painelLattice, wireExtra: wireLattice, modelos: {
    gaiola: { rotulo: 'Gaiola de deformação 1 × 1 × 1 m', w: 1, d: 1, h: 1, build: () => {}, depois: depoisLattice },
  } });
  /* o motor monta um objeto → se ele estiver ligado a uma lattice, deforma as malhas novas */
  /* [353ª] gargalo medido (cenário do IF, 20 mil objetos): para CADA objeto montado, some() no mapa inteiro procurando lattices (0,9 s na
     entrada do 3D). Agora o conjunto de ids alvo das lattices fica em cache e só é refeito quando a lista de objetos muda de tamanho ou a cada 2 s. */
  const CACHE_LAT353 = new WeakMap();
  function alvosLattice353(m) {
    const objs = m.objects || [], c = CACHE_LAT353.get(m), agora = performance.now();
    if (c && c.n === objs.length && agora - c.t < 2000) return c.s;
    const s = new Set(); for (let i = 0; i < objs.length; i++) { const l = objs[i]; if (l && l.tipo === 'lattice' && l.lattice && Array.isArray(l.lattice.alvos)) l.lattice.alvos.forEach((id) => s.add(id)); }
    CACHE_LAT353.set(m, { n: objs.length, t: agora, s }); return s;
  }
  if (window.ObjDet && ObjDet.Proto353) ObjDet.Proto353.excluirLattice = (eng, obj) => alvosLattice353(eng.mapData).has(obj.id);   /* [353ª] */
  function ganchoMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._ecLattice) return !!E;
    E.prototype._ecLattice = true; const b0 = E.prototype._buildOneObjectMesh;
    E.prototype._buildOneObjectMesh = function (obj) {
      const antes = this._group ? this._group.children.length : 0; const r = b0.apply(this, arguments);
      try { if (obj && this._group && this.mapData && alvosLattice353(this.mapData).has(obj.id)) deformarPorLattice(this, obj, this._group.children.slice(antes)); } catch (e) { console.warn('[Lattice]', e); }
      return r;
    };
    return true;
  }
  if (!ganchoMotor()) document.addEventListener('DOMContentLoaded', ganchoMotor);

  // ══════════════════════════════════════════ ALTO-FALANTE ══════════════════════════════════════════
  const SOM_PAD = { fonte: 'tom', freq: 440, volume: 1, tom: 1, distRef: 1, distMax: 25, atenuacao: 1, coneIn: 360, coneOut: 360, volFora: 1, tocando: true, arquivo: null, arquivoId: '', arquivoNome: '', arquivoTamanho: 0 };
  const somCfg = (o) => Object.assign({}, SOM_PAD, (o && o.altoFalante) || {});
  const _buffers = new Map();   // chave do arquivo → AudioBuffer decodificado
  /* [253ª] ARQUIVOS DE ÁUDIO FORA DO MAPA — o arquivo escolhido fica no IndexedDB 'catalogo-audios' (loja 'arquivos', chave = arquivoId)
   *  e o mapa guarda só a referência { arquivoId, arquivoNome, arquivoTamanho }. Assim o mapa "sabe" qual arquivo deveria tocar: se ele foi
   *  copiado para outro dispositivo (ou o armazenamento foi limpo) sem o áudio, o alto-falante fica mudo, o painel avisa e um toast amigável
   *  aparece uma vez — nada quebra. Mapas antigos com o áudio embutido (`arquivo` = data URL) continuam tocando. */
  const AudiosLocais = {
    _db: null,
    abrir() { if (this._db) return this._db; this._db = new Promise((ok) => { try { if (!window.indexedDB) return ok(null); const r = indexedDB.open('catalogo-audios', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('arquivos'); } catch (e) { /* ignora */ } }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch (e) { ok(null); } }); return this._db; },
    async _tx(modo, fn) { const db = await this.abrir(); if (!db) return null; return new Promise((ok) => { try { const t = db.transaction('arquivos', modo), st = t.objectStore('arquivos'), r = fn(st); t.oncomplete = () => ok(r && 'result' in r ? r.result : true); t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }); },
    salvar(id, blob, meta) { return this._tx('readwrite', (st) => st.put(Object.assign({ blob, salvoEm: Date.now() }, meta || {}), id)); },
    async obter(id) { if (!id) return null; const r = await this._tx('readonly', (st) => st.get(id)); return r && r.blob ? r : null; },
    async existe(id) { return !!(await this.obter(id)); },
  };
  const _faltaAvisada = new Set();
  function avisarFalta(obj, s) {
    const k = s.arquivoId || obj.id; if (_faltaAvisada.has(k)) return; _faltaAvisada.add(k);
    const msg = '🔊 Alto-falante' + (obj.nome ? ' "' + obj.nome + '"' : '') + ': o arquivo de áudio "' + (s.arquivoNome || 'sem nome') + '" não está neste dispositivo (o mapa foi copiado sem ele). Ele fica mudo até você escolher o arquivo de novo no painel do alto-falante.';
    try { if (window.Utils && Utils.toast) Utils.toast(msg, { type: 'warn', duration: 9000 }); else console.warn(msg); } catch (e) { /* ignora */ }
  }
  /** decodifica o áudio do arquivo (IndexedDB ou data URL antigo) → AudioBuffer, ou null se ele faltar / não for áudio válido */
  async function bufferDoArquivo(ctx, s, obj) {
    const chave = s.arquivoId ? 'id:' + s.arquivoId : (s.arquivo ? obj.id + ':' + s.arquivo.length : '');
    if (!chave) return null; if (_buffers.has(chave)) return _buffers.get(chave);
    let arr = null;
    if (s.arquivoId) { const r = await AudiosLocais.obter(s.arquivoId); if (!r) { avisarFalta(obj, s); return null; } arr = await r.blob.arrayBuffer(); }
    else { const b64 = s.arquivo.split(',')[1] || '', bin = atob(b64); arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); arr = arr.buffer; }
    const buf = await ctx.decodeAudioData(arr); _buffers.set(chave, buf); return buf;
  }
  function gerador(s, obj) {
    return (ctx, dest) => {
      const saida = ctx.createGain(); saida.gain.value = 0.25; saida.connect(dest); const nos = [saida]; let parado = false;
      const tom = cl(+s.tom || 1, 0.1, 4);
      if (s.fonte === 'tom' || s.fonte === 'acorde') { (s.fonte === 'acorde' ? [1, 1.26, 1.5] : [1]).forEach((m) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = cl(+s.freq || 440, 20, 8000) * m * tom; o.connect(saida); o.start(); nos.push(o); }); }
      if (s.fonte === 'ruido') {
        const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.6; }   /* ruído rosa (filtro de Voss simplificado) */
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = tom; src.connect(saida); src.start(); nos.push(src);
      }
      if (s.fonte === 'bipe') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = cl(+s.freq || 880, 20, 8000) * tom; g.gain.value = 0; o.connect(g); g.connect(saida); o.start(); nos.push(o, g); const t = setInterval(() => { if (parado) return clearInterval(t); const t0 = ctx.currentTime; g.gain.setValueAtTime(0.8, t0); g.gain.setValueAtTime(0, t0 + 0.12); }, 1000); }
      if (s.fonte === 'arquivo' && (s.arquivoId || s.arquivo)) {
        bufferDoArquivo(ctx, s, obj).then((buf) => { if (!buf || parado) return; const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = tom; src.connect(saida); src.start(); nos.push(src); })
          .catch((e) => console.warn('[Alto-falante] arquivo:', e && e.message));
      }
      return { parar() { parado = true; nos.forEach((n) => { try { n.stop && n.stop(); } catch (e) { /* ignora */ } try { n.disconnect(); } catch (e) { /* ignora */ } }); } };
    };
  }
  const fontesAF = new Map();   // obj.id → id da fonte no UnifiedAudioManager
  function depoisAltoFalante(g, c) {
    const { T, obj } = c, s = somCfg(obj); g.userData.ecObjId = obj.id;
    /* desenho como o ícone do Speaker do Blender: caixa traseira + cone do alto-falante + domo, apontando para a frente (+Z) */
    const K = c.K, corpo = new T.Group(); corpo.position.y = 0.15; g.add(corpo);
    const cone = new T.Mesh(new T.CylinderGeometry(0.13, 0.05, 0.12, 28, 1, true), (() => { const m = K.borracha(0x2b2d31).clone(); m.side = T.DoubleSide; return m; })());   /* [378ª] por dentro a corneta sumia (face de um lado só) */ cone.rotation.x = Math.PI / 2; cone.position.z = 0.04; corpo.add(cone);
    const caixa = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.08, 18), K.metal(0x6b7280)); caixa.rotation.x = Math.PI / 2; caixa.position.z = -0.06; corpo.add(caixa);
    const domo = new T.Mesh(new T.SphereGeometry(0.035, 14, 8, 0, TAU, 0, Math.PI / 2), K.plastico(0x111214)); domo.rotation.x = Math.PI / 2; domo.position.z = -0.021; corpo.add(domo);
    const aro = new T.Mesh(new T.TorusGeometry(0.13, 0.008, 8, 32), K.metal(0x9ca3af)); aro.position.z = 0.1; corpo.add(aro);
    if (s.coneOut < 360) { const P = [], r = Math.tan(Math.min(179, s.coneOut) * D2R / 2) * 0.6; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.push(0, 0, 0.1, Math.cos(a) * r, Math.sin(a) * r, 0.7); } circulo(P, r, 'xy', 0, 0, 0.7, 32); corpo.add(linhas(T, P, 0x93c5fd)); }
    pecaClique(T, g, 0.3, 0.3, 0.3, 0.15);
    const UAM = window.UnifiedAudioManager || window.AudioManagerUnificado || window.SomUnificado;
    const id = 'alto-falante:' + obj.id; fontesAF.set(obj.id, id);
    if (!UAM || !UAM.createSpatialSource || c.wf) return;
    try { UAM.remover && UAM.remover(id); } catch (e) { /* ignora */ }
    if (obj.ligado === false || !s.tocando) return;
    try {
      UAM.createSpatialSource(corpo, gerador(s, obj), { id, cat: 'ambiente3d', continuo: true, vol: cl(+s.volume || 0, 0, 4), refDistance: Math.max(0.05, +s.distRef || 1), rolloff: Math.max(0, +s.atenuacao || 0), distMax: Math.max(1, +s.distMax || 25), modelo: 'inverse', rotulo: 'Alto-falante ' + (obj.nome || '') });
      const f = UAM.fontes && UAM.fontes.get(id); if (f && f.audio && f.audio.setDirectionalCone) f.audio.setDirectionalCone(cl(+s.coneIn, 0, 360), cl(+s.coneOut, 0, 360), cl(+s.volFora, 0, 1));
      if (f && f.audio && f.audio.setMaxDistance) f.audio.setMaxDistance(Math.max(1, +s.distMax || 25));
    } catch (e) { console.warn('[Alto-falante] som:', e); }
  }
  /* alto-falante apagado do mapa (ou cena desmontada): o som sai junto */
  function quadroAltoFalantes() {
    if (!fontesAF.size) return; const V = window.View3D, E = V && V._engine, UAM = window.UnifiedAudioManager;
    fontesAF.forEach((idF, idObj) => { const f = UAM && UAM.fontes && UAM.fontes.get(idF); let vivo = false; if (f && f.alvo && f.alvo.isObject3D) { let p = f.alvo; while (p && p.parent) p = p.parent; vivo = !!(E && E.scene && p === E.scene); } if (!vivo) { try { UAM && UAM.remover(idF); } catch (e) { /* ignora */ } fontesAF.delete(idObj); } });
  }
  function painelAltoFalante(obj) {
    const s = somCfg(obj), f = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
    return '<div class="map-panel-section ec-som"><div class="map-panel-section-title">🔊 Alto-falante (som 3D)</div>'
      + '<label class="map-panel-field"><span>Som</span><select id="ec-som-fonte">' + [['tom', 'Tom contínuo'], ['acorde', 'Acorde'], ['ruido', 'Ruído rosa'], ['bipe', 'Bipe (1 por segundo)'], ['arquivo', 'Arquivo de áudio']].map(([v, t]) => '<option value="' + v + '"' + (s.fonte === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      /* [253ª] o campo de arquivo existe sempre (só some quando o Som não é "Arquivo de áudio"): escolher a opção já mostra o campo e abre o seletor */
      + '<div id="ec-som-arq-wrap"' + (s.fonte === 'arquivo' ? '' : ' style="display:none"') + '><label class="map-panel-field" title="Escolha um arquivo de áudio do dispositivo (mp3, ogg, wav, m4a…). Ele fica guardado neste dispositivo; o mapa guarda só o nome e uma referência — se o mapa for copiado sem o arquivo, o alto-falante fica mudo e avisa, sem quebrar nada."><span>Arquivo de áudio</span><button type="button" class="btn secondary sm" id="ec-som-arq-btn">📂 Escolher arquivo…</button><input type="file" accept="audio/*" id="ec-som-arq" style="display:none"></label>'
      + '<div id="ec-som-arq-estado" style="font-size:11px;line-height:1.4;opacity:.85;margin:-2px 0 6px">' + (s.arquivoId || s.arquivo ? 'Verificando "' + esc(s.arquivoNome || 'arquivo') + '"…' : 'Nenhum arquivo escolhido ainda.') + '</div></div>'
      + '<div id="ec-som-freq-wrap"' + (s.fonte === 'arquivo' || s.fonte === 'ruido' ? ' style="display:none"' : '') + '>' + f('Frequência (Hz)', 'ec-som-freq', s.freq, ' min="20" max="8000"') + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="ec-som-toca" style="width:auto"' + (s.tocando ? ' checked' : '') + '><span>Tocando</span></label>'
      + f('Volume', 'ec-som-vol', s.volume, ' min="0" max="4" step="0.1"') + f('Tom (velocidade)', 'ec-som-tom', s.tom, ' min="0.1" max="4" step="0.1"')
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Distância</div>'
      + f('Distância de referência (m)', 'ec-som-ref', s.distRef, ' min="0.05" max="100"', 'Até esta distância o volume fica cheio') + f('Distância máxima (m)', 'ec-som-max', s.distMax, ' min="1" max="1000"') + f('Atenuação', 'ec-som-at', s.atenuacao, ' min="0" max="10" step="0.1"', 'Quão rápido o som cai com a distância')
      + '<div class="map-panel-section-title" style="font-size:12px;margin-top:6px">Cone (direção = frente do objeto)</div>'
      + f('Ângulo interno (°)', 'ec-som-ci', s.coneIn, ' min="0" max="360"') + f('Ângulo externo (°)', 'ec-som-co', s.coneOut, ' min="0" max="360"') + f('Volume fora do cone (0 a 1)', 'ec-som-vf', s.volFora, ' min="0" max="1" step="0.05"')
      + '<div style="font-size:11px;opacity:.75;line-height:1.4">Toca no barramento "Sons do lugar" (⚙️ › Som). O navegador só libera o áudio depois do primeiro clique na página.</div></div>';
  }
  function wireAltoFalante(panel, obj, ctx, salvar) {
    const up = (p) => salvar({ altoFalante: Object.assign(somCfg(obj), p) });
    const n = (id, k, mn, mx) => panel.querySelector('#' + id)?.addEventListener('change', (e) => up({ [k]: cl(num(e.target.value, SOM_PAD[k]), mn, mx) }));
    const arqIn = panel.querySelector('#ec-som-arq'), arqWrap = panel.querySelector('#ec-som-arq-wrap'), estado = panel.querySelector('#ec-som-arq-estado'), freqWrap = panel.querySelector('#ec-som-freq-wrap');
    const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
    /* [253ª] estado do arquivo: confere no IndexedDB se ele existe neste dispositivo */
    const conferir = async () => {
      if (!estado) return; const c = somCfg(obj);
      if (c.arquivoId) { const ok = await AudiosLocais.existe(c.arquivoId); estado.innerHTML = ok ? '✅ "' + esc(c.arquivoNome || 'arquivo') + '"' + (c.arquivoTamanho ? ' (' + kb(c.arquivoTamanho) + ')' : '') + ' — guardado neste dispositivo.' : '<span style="color:#fbbf24">⚠️ O arquivo "' + esc(c.arquivoNome || 'sem nome') + '" não está neste dispositivo (o mapa foi copiado sem ele). O alto-falante fica mudo até você escolher o arquivo de novo acima.</span>'; }
      else if (c.arquivo) estado.textContent = '✅ "' + (c.arquivoNome || 'arquivo') + '" — embutido no mapa.';
      else estado.textContent = 'Nenhum arquivo escolhido ainda.';
    };
    conferir();
    panel.querySelector('#ec-som-arq-btn')?.addEventListener('click', (e) => { e.preventDefault(); if (arqIn) arqIn.click(); });
    panel.querySelector('#ec-som-fonte')?.addEventListener('change', (e) => {
      const v = e.target.value, c = somCfg(obj);
      if (arqWrap) arqWrap.style.display = v === 'arquivo' ? '' : 'none'; if (freqWrap) freqWrap.style.display = v === 'arquivo' || v === 'ruido' ? 'none' : '';
      up({ fonte: v });
      if (v === 'arquivo' && arqIn && !(c.arquivoId || c.arquivo)) { try { arqIn.click(); } catch (er) { /* sem gesto do usuário: o campo fica visível */ } }
    });
    panel.querySelector('#ec-som-toca')?.addEventListener('change', (e) => up({ tocando: e.target.checked }));
    n('ec-som-freq', 'freq', 20, 8000); n('ec-som-vol', 'volume', 0, 4); n('ec-som-tom', 'tom', 0.1, 4); n('ec-som-ref', 'distRef', 0.05, 100); n('ec-som-max', 'distMax', 1, 1000); n('ec-som-at', 'atenuacao', 0, 10); n('ec-som-ci', 'coneIn', 0, 360); n('ec-som-co', 'coneOut', 0, 360); n('ec-som-vf', 'volFora', 0, 1);
    panel.querySelector('#ec-som-arq')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 40 * 1024 * 1024) { window.Utils && Utils.toast && Utils.toast('Arquivo grande demais (máximo 40 MB).', { type: 'warn' }); return; }
      if (f.type && !/^audio\//.test(f.type) && !/\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|webm)$/i.test(f.name)) { window.Utils && Utils.toast && Utils.toast('Esse arquivo não parece ser de áudio.', { type: 'warn' }); return; }
      const id = 'audio-' + (window.DB && DB.uuid ? DB.uuid() : Date.now().toString(36) + Math.random().toString(36).slice(2));
      if (estado) estado.textContent = 'Guardando "' + f.name + '"…';
      AudiosLocais.salvar(id, f, { nome: f.name, tipo: f.type || '', tamanho: f.size }).then((ok) => {
        if (!ok) { if (estado) estado.textContent = '⚠️ Não deu para guardar o arquivo neste dispositivo (armazenamento cheio ou bloqueado).'; return; }
        up({ arquivoId: id, arquivoNome: f.name, arquivoTamanho: f.size, arquivo: null, fonte: 'arquivo' }); conferir();
      });
    });
  }
  reg('alto-falante', 'Alto-falante (fonte de som 3D)', ICONES['alto-falante'], { padrao: 'padrao', painelExtra: painelAltoFalante, wireExtra: wireAltoFalante, modelos: {
    padrao: { rotulo: 'Alto-falante 30 cm', w: 0.3, d: 0.3, h: 0.3, y0: 1.2, build: () => {}, depois: depoisAltoFalante },
  } });

  // ─────────────────────────── laço ───────────────────────────
  function quadro(dt) { try { quadroAcao(dt); } catch (e) { /* ignora */ } try { quadroAltoFalantes(); } catch (e) { /* ignora */ } }
  const ET = window.EnvironmentTimeSystem; if (ET && ET.porQuadro) ET.porQuadro.push(quadro);

  // ─────────────────────────── criar pela aba "Criar" do Ver em 3D ───────────────────────────
  /** Cria o elemento à frente da câmera (como o Blender coloca no cursor 3D) e abre o painel de propriedades dele. */
  function criar(view, tipo, modelo) {
    if (!view || !view._map || !window.Mapping) return null;
    const c = view._camera, fx = -Math.sin(c.yaw || 0), fz = Math.cos(c.yaw || 0), dist = tipo === 'luz' && modelo === 'sol' ? 3 : 2;
    const o = Mapping.addObject(view._map, c.x + fx * dist, c.z + fz * dist, tipo, { modelo, layerId: view._layerIdParaNovosItens ? view._layerIdParaNovosItens() : undefined });
    const m = window.ObjDet.REG[tipo] && window.ObjDet.REG[tipo].modelos[modelo];
    if (m) { o.largura = m.w; o.profundidade = m.d; o.altura = m.h; if (m.y0 != null) o.elevacao = m.y0; }
    try { window.DB && DB.saveMap(view._map); } catch (e) { /* ignora */ }
    try { if (!view._engine.addObjectIncremental(o)) view._rebuildScene(); } catch (e) { view._rebuildScene && view._rebuildScene(); }
    return o;
  }

  window.ElementosCena = { criar, luzCfg, armCfg, latCfg, somCfg, AudiosLocais, aplicarPose, deformarPorLattice, esqueletoHumano, intPonto, _tocando: tocando };
})();
