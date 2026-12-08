/* =====================================================================================================================
 * js/core/DebugSetores.js — [238ª rodada, 13/10/2026] DEBUG: SETORES E CHUNKS COMO CAIXAS (window.DebugSetores).
 *
 * Pedido: "No modo debug, deve dar para ver os setores/chunks como caixas, por exemplo, no teatro, os vários setores das cadeiras e outros
 * também, deve ser mais uma opção habilitar/desabilitar na seção debug, nas 'configurações 3D'."
 *
 * Com "Ativar modo Debug" e "Setores e chunks como caixas" marcados (⚙️ Configurações 3D › 🐞 Debug), o 3D desenha o contorno de cada divisão
 * que os cortes de renderização usam, com cor por tipo (legenda no canto, com as contagens):
 *   • ciano    — blocos de 8 m das malhas fundidas (ChunkCulling: interiores do teatro/ópera, museu, biblioteca, arranha-céu objeto único);
 *   • magenta  — setores da plateia (cadeiras instanciadas por setor de 8 m, teatros) e grupos de mobília instanciada;
 *   • amarelo  — zonas do InteriorCulling (foyer, sala, palco…; núcleo/salas de cada andar) — cinza quando a zona está além da distância
 *                de renderização;
 *   • verde    — andares (setores) dos arranha-céus montados agora (verde forte = andar da câmera; verde claro = vizinho só com o núcleo);
 *                laranja = montado mas oculto; cinza = ainda não montado (prédio de peças: construção sob demanda do CullingPredial);
 *   • azul     — casca opaca dos prédios de peças vistos de fora;
 *   • branco   — caixas volumétricas dos setores de renderização desenhados no mapa (objeto 'setor-render').
 *   • [252ª] GENÉRICO — "Sobre a opção 'Setores e chunks como caixas', ela deve ser genérica, não especificamente para apenas teatro, museu,
 *     biblioteca ou arranha-céu." Agora vale para QUALQUER mapa: os blocos do corte por chunk do motor (verde = ativo, azul = no frustum e longe,
 *     cinza escuro = fora), as células do HLOD (lilás), as células do Assador (laranja) e os setores de oclusão (desenhados em roxo; os da
 *     grade automática em cinza, só os 400 mais perto) — além das divisões próprias de teatro/museu/biblioteca/arranha-céu/prédio de peças.
 * As linhas atravessam paredes (depthTest desligado) para dar para ver os setores de qualquer ponto. Refeito a cada 0,4 s; até 6.000 caixas.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MAX = 6000;
  const COR = { blocoAtivo: 0x4ade80, blocoLonge: 0x38bdf8, blocoFora: 0x475569, hlod: 0xa78bfa, assado: 0xfb923c, setorOcl: 0xc084fc, setorAuto: 0x94a3b8, chunk: 0x22d3ee, setor: 0xe879f9, zona: 0xfacc15, zonaFora: 0x6b7280, andar: 0x22c55e, vizinho: 0x86efac, oculto: 0xf97316, pendente: 0x64748b, casca: 0x3b82f6, volume: 0xf8fafc };
  const ROT = { blocoAtivo: 'Blocos do corte por chunk — ativos', blocoLonge: 'Blocos no frustum, longe (grandes + HLOD)', blocoFora: 'Blocos fora do frustum', hlod: 'Células do HLOD', assado: 'Células do Assador (peças fundidas)', setorOcl: 'Setores de oclusão desenhados', setorAuto: 'Setores da grade automática', chunk: 'Blocos de 8 m (ChunkCulling)', setor: 'Setores instanciados (plateia, mobília)', zona: 'Zonas (InteriorCulling)', andar: 'Andares montados (setores)', pendente: 'Andares ainda não montados', casca: 'Casca opaca (vista de fora)', volume: 'Setores do mapa (caixas)' };
  const DS = { ativo: false, t: 0, grupo: null, cont: {}, zonas: new Set() };

  /* registra os controladores do InteriorCulling (para desenhar as zonas) */
  function ganchoIC() {
    const IC = window.InteriorCulling; if (!IC || IC._ds) return !!IC; IC._ds = true; const c0 = IC.criar;
    IC.criar = function () { const C = c0.apply(this, arguments); try { DS.zonas.add(C); } catch (e) { /* ignora */ } return C; };
    return true;
  }
  const ligadoCfg = (V) => !!(V && typeof V._isDebugAtivo === 'function' && V._isDebugAtivo() && (V._paredeConfig || {}).debugChunksCaixas === true);

  function noCena(o, cena) { let p = o; while (p && p.parent) p = p.parent; return p === cena; }
  function visivel(o) { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }

  function coletar(eng, view) {
    const T = eng.THREE, cena = eng.scene, caixas = [], cont = {}, add = (tipo, cor, pts) => { if (caixas.length >= MAX) return; caixas.push({ cor, pts }); cont[tipo] = (cont[tipo] || 0) + 1; };
    const bb = new T.Box3(), v = new T.Vector3();
    const aabb = (b) => { const a = b.min, c = b.max; return [[a.x, a.y, a.z], [c.x, a.y, a.z], [c.x, a.y, c.z], [a.x, a.y, c.z], [a.x, c.y, a.z], [c.x, c.y, a.z], [c.x, c.y, c.z], [a.x, c.y, c.z]]; };
    const local = (mw, x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map((p) => { v.set(p[0], p[1], p[2]).applyMatrix4(mw); return [v.x, v.y, v.z]; });
    const orient = (cx, cz, a, hw, hd, y0, y1) => { const c = Math.cos(a), s = Math.sin(a), P = (lx, lz, y) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c]; return [P(-hw, -hd, y0), P(hw, -hd, y0), P(hw, hd, y0), P(-hw, hd, y0), P(-hw, -hd, y1), P(hw, -hd, y1), P(hw, hd, y1), P(-hw, hd, y1)]; };
    cena.updateMatrixWorld(true);
    /* 1) blocos do ChunkCulling e setores instanciados */
    cena.traverse((o) => {
      if (o.userData && o.userData.debugCaixas) return;
      if (o.isMesh && o.userData && o.userData.chunkBloco && o.geometry && o.geometry.boundingBox) { bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); add('chunk', visivel(o) ? COR.chunk : COR.zonaFora, aabb(bb)); return; }
      if (o.isInstancedMesh && o.parent && ((o.parent.userData && o.parent.userData.setoresN) || (o.userData && o.userData.setorInfo))) {
        if (!o.boundingBox && o.computeBoundingBox) { try { o.computeBoundingBox(); } catch (e) { /* ignora */ } }
        if (o.boundingBox) { bb.copy(o.boundingBox).applyMatrix4(o.matrixWorld); add('setor', visivel(o) ? COR.setor : COR.zonaFora, aabb(bb)); }
      }
    });
    /* 2) zonas do InteriorCulling */
    DS.zonas.forEach((C) => { const zs = (C && C.zonas) || []; if (!zs.length || !noCena(zs[0].g, cena)) { if (!zs.length || !zs[0].g.parent) DS.zonas.delete(C); return; } zs.forEach((z) => { if (!z.caixa || z.caixa.isEmpty()) { try { if (C.caixas) C.caixas(); } catch (e) { /* ignora */ } } if (z.caixa && !z.caixa.isEmpty()) add('zona', visivel(z.g) ? COR.zona : COR.zonaFora, aabb(z.caixa)); }); });
    /* 3) andares do arranha-céu objeto único */
    const AC = window.ODArranhaCompacto; if (AC && AC.RT) AC.RT.forEach((R) => {
      if (!R.g || !noCena(R.g, cena)) return; const cf = R.cf, mw = R.g.matrixWorld;
      for (let k = 0; k < cf.andares; k++) { const A = R.andares.get(k), y0 = k * AC.PE, cor = !A ? COR.pendente : A.modo === 'cheio' ? COR.andar : A.modo === 'nucleo' ? COR.vizinho : COR.oculto; add(A ? 'andar' : 'pendente', cor, local(mw, -cf.W / 2, y0 + 0.05, -cf.D / 2, cf.W / 2, y0 + AC.PE - 0.05, cf.D / 2)); }
    });
    /* 4) prédios de peças: andares montados/pendentes (CullingPredial) e casca opaca */
    const m = eng.mapData, cp = eng._cp, MB = window.ModularBuildingEngine;
    if (m && MB && MB.totens) { let tot = []; try { tot = MB.totens(m) || []; } catch (e) { tot = []; }
      tot.forEach((mk) => {
        if (!mk.modular || !mk.modular.gerado) return; let b = mk.modular; try { if (MB.norm) b = MB.norm(mk.modular); } catch (e) { /* ignora */ }
        const H = +b.alturaAndar || +mk.modular.alturaAndar || (+m.alturaPiso || 2.8), N = +b.andares || 1, S = +b.subsolos || 0, cx = +b.cx || 0, cz = +b.cy || 0, a = -(+b.ang || 0), hw = (+b.largura || 30) / 2, hd = (+b.profundidade || 22) / 2;
        const mont = cp && cp.montados && cp.montados.get(mk.id), pend = cp && cp.adiados && cp.adiados.get(mk.id);
        for (let k = -S; k < N; k++) { const ok = mont && mont.has(k) && mont.get(k).length, pe = pend && pend.has(k) && pend.get(k).length; if (!ok && !pe) continue; add(ok ? 'andar' : 'pendente', ok ? COR.andar : COR.pendente, orient(cx, cz, a, hw, hd, k * H + 0.05, (k + 1) * H - 0.05)); }
      });
    }
    cena.traverse((o) => { if (o.userData && o.userData.cascaPredio && visivel(o)) { bb.setFromObject(o); if (!bb.isEmpty()) add('casca', COR.casca, aabb(bb)); } });
    /* [252ª] 6) GENÉRICO, qualquer mapa: blocos do corte por chunk do motor, células do HLOD, células do Assador e setores de oclusão */
    const G = eng._corteBlocos;
    if (G && G.blocos) G.blocos.forEach((b) => { if (!b.box || b.box.isEmpty()) return; const k = b.modo === 2 ? 'blocoAtivo' : b.modo === 1 ? 'blocoLonge' : 'blocoFora'; add(k, COR[k], aabb(b.box)); });
    if (G && G.cels && G.RC && G.RC.hlod) G.cels.forEach((ce) => { if (ce.box && !ce.box.isEmpty() && !ce.perto) add('hlod', COR.hlod, aabb(ce.box)); });
    const AS = eng._as; if (AS && AS.celulas) AS.celulas.forEach((C) => { bb.makeEmpty(); (C.malhas || []).forEach((ms) => { if (ms.parent) { const b2 = new T.Box3().setFromObject(ms); if (!b2.isEmpty()) bb.union(b2); } }); if (!bb.isEmpty()) add('assado', COR.assado, aabb(bb)); });
    const SV = window.SpatialOcclusionVolumeEngine;
    if (SV && SV.zonasDe && m) { try { const cam = (view && view._camera) || { x: 0, z: 0 }, autos = []; SV.zonasDe(m).forEach((z) => z.caixas.forEach((b) => { if (z.auto) autos.push([b, Math.hypot(b.x - cam.x, b.z - cam.z)]); else add('setorOcl', COR.setorOcl, orient(b.x, b.z, -(b.a || 0), b.W / 2, b.D / 2, b.y0, b.y1)); })); autos.sort((a, c) => a[1] - c[1]).slice(0, 400).forEach(([b]) => add('setorAuto', COR.setorAuto, orient(b.x, b.z, 0, b.W / 2, b.D / 2, b.y0, b.y1))); } catch (e) { /* ignora */ } }
    /* 5) caixas volumétricas dos setores do mapa */
    if (m) (m.objects || []).forEach((o) => { if (o.tipo !== 'setor-render') return; const H = +m.alturaPiso || 2.8, y0 = (o.piso || 0) * H + (+o.elevacao || 0); add('volume', COR.volume, orient(+o.x || 0, +o.y || 0, -(o.angulo || 0), (+o.largura || 4) / 2, (+o.profundidade || 4) / 2, y0, y0 + (+o.altura || 3))); });
    void view;
    return { caixas, cont };
  }
  const ARESTAS = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  function desenhar(eng, dados) {
    const T = eng.THREE, n = dados.caixas.length, pos = new Float32Array(n * 24 * 3), col = new Float32Array(n * 24 * 3), c = new T.Color(); let o = 0;
    dados.caixas.forEach((b) => { c.setHex(b.cor); ARESTAS.forEach(([i, j]) => { [b.pts[i], b.pts[j]].forEach((p) => { pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2]; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; o += 3; }); }); });
    let L = DS.grupo;
    if (!L || L.parent !== eng.scene) {
      if (L && L.parent) L.parent.remove(L);
      L = DS.grupo = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
      L.name = 'debugChunks:setores'; L.renderOrder = 9999; L.frustumCulled = false; L.userData.debugCaixas = true; L.userData.semPick = true; L.raycast = () => {}; eng.scene.add(L);
    }
    const g = L.geometry; g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setDrawRange(0, n * 24); g.computeBoundingSphere();
  }
  function legenda(view, cont) {
    const wrap = view && view._container && (view._container.querySelector('.view3d-wrap') || view._container); if (!wrap) return;
    let d = wrap.querySelector('#debugCaixas-legenda');
    if (!cont) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('div'); d.id = 'debugCaixas-legenda'; d.className = 'debugCaixas-legenda'; wrap.appendChild(d); }
    const hex = (h) => '#' + h.toString(16).padStart(6, '0');
    const linhas = Object.keys(ROT).filter((k) => cont[k]).map((k) => '<div><i style="background:' + hex(COR[k]) + '"></i>' + ROT[k] + ': <b>' + cont[k] + '</b></div>');
    const html = '<div class="debugCaixas-tit">🐞 Setores e chunks</div>' + (linhas.join('') || '<div style="opacity:.75">Nenhuma divisão nesta cena ainda (o corte por chunk monta os blocos no primeiro quadro).</div>');
    if (d.innerHTML !== html) d.innerHTML = html;
  }
  function limpar(view) { if (DS.grupo) { if (DS.grupo.parent) DS.grupo.parent.remove(DS.grupo); try { DS.grupo.geometry.dispose(); DS.grupo.material.dispose(); } catch (e) { /* ignora */ } DS.grupo = null; } legenda(view, null); DS.ativo = false; }
  function quadro(dt, view, eng) {
    ganchoIC();
    const V = view || window.View3D, on = ligadoCfg(V);
    if (!on) { if (DS.ativo || DS.grupo) limpar(V); return; }
    if (!eng || !eng.scene || !eng.THREE) return;
    const agora = performance.now(); if (DS.ativo && agora - DS.t < 400) return; DS.t = agora; DS.ativo = true;
    try { const d = coletar(eng, V); DS.cont = d.cont; desenhar(eng, d); legenda(V, d.cont); } catch (e) { console.warn('[DebugSetores]', e); }
  }
  function instalar() { ganchoIC(); const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; if (!DS._pq) { DS._pq = true; E.porQuadro.push(quadro); } return true; }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); }
  DS.coletar = coletar; DS.quadro = quadro; DS.COR = COR;
  window.DebugSetores = DS;
})();
