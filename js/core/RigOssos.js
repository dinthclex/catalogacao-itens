/* =====================================================================================================================
 * js/core/RigOssos.js — [256ª] ESQUELETO COM OSSOS DE VERDADE PARA ROBÔS (window.RigOssos).
 *
 * Pedido: "Use uma sistemática de 'ossos' para desenvolver articulações realistas para as animações. Deve ser otimizado para não gerar
 * gargalos no 3D."
 *
 * COMO FUNCIONA
 *   • Os ossos são THREE.Bone em hierarquia (a mesma estrutura dos personagens do three.js e da "armadura" do Blender), com a pose de
 *     descanso dada em coordenadas do pai. Um THREE.Skeleton junta os ossos.
 *   • PELE RÍGIDA (rigid skinning): cada peça do robô (casca, junta, pistão, dedo…) é presa a UM osso com peso 1. Todas as peças do
 *     mesmo material viram UMA THREE.SkinnedMesh só — um robô de 23 ossos e ~120 peças desenha em 4 a 6 chamadas (uma por material),
 *     e mexer os ossos não refaz geometria nenhuma: só as 23 matrizes vão para a placa de vídeo (a deformação é feita no shader).
 *   • POSE PROCEDURAL COM MISTURA: cada animação é uma função (t, parâmetros) → ângulos alvo por osso; a pose atual persegue o alvo com
 *     amortecimento exponencial (1 − e^(−k·dt)), o que dá transições suaves entre andar, correr, gestos, agachar… sem tabelas de quadros.
 *   • NÍVEL DE DETALHE DA ANIMAÇÃO: quem chama decide a frequência (perto: todo quadro; médio: 1 a cada 2–3; longe: congelado/oculto).
 * API
 *   const rig = RigOssos.criar(T, [{ nome, pai, pos: [x, y, z] }, …]);
 *   rig.peca(osso, geometria, material, { x, y, z, rx, ry, rz, sx, sy, sz });   // várias vezes
 *   rig.finalizar({ sombra });                                                   // → rig.raiz (THREE.Group) com ossos + malhas
 *   rig.alvo({ osso: [rx, ry, rz] }, k);  rig.aplicar(dt);  rig.definir(osso, [rx, ry, rz])  (pose imediata)
 *   rig.posMundo(osso, [x, y, z], destino)  ·  rig.dirMundo(osso, [x, y, z], destino)  ·  rig.dispose()
 * JavaScript global puro; sem dependências além do three.js do projeto; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';

  function criar(T, ossos) {
    const raiz = new T.Group(); raiz.name = 'rigOssos';
    const bones = [], porNome = {}, info = [];
    ossos.forEach((o, i) => {
      const b = new T.Bone(); b.name = o.nome; b.position.set(o.pos[0] || 0, o.pos[1] || 0, o.pos[2] || 0);
      bones.push(b); porNome[o.nome] = i; info.push({ nome: o.nome, pai: o.pai });
    });
    info.forEach((o, i) => { const pi = o.pai != null ? porNome[o.pai] : undefined; if (pi != null) bones[pi].add(bones[i]); else raiz.add(bones[i]); });
    raiz.updateMatrixWorld(true);
    const descanso = bones.map((b) => b.matrixWorld.clone());   /* pose de descanso (espaço da raiz) */
    const baldes = new Map();   /* material.uuid → { mat, pos, nor, ski, sombra } */
    const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _n = new T.Matrix3();
    const atual = new Float32Array(bones.length * 3), alvo = new Float32Array(bones.length * 3), kOsso = new Float32Array(bones.length).fill(10);
    bones.forEach((b, i) => { atual[i * 3] = alvo[i * 3] = b.rotation.x; atual[i * 3 + 1] = alvo[i * 3 + 1] = b.rotation.y; atual[i * 3 + 2] = alvo[i * 3 + 2] = b.rotation.z; });
    const base = bones.map((b) => b.position.clone());
    const R = {
      T, raiz, bones, porNome, malhas: [], esqueleto: null, base, desloc: {},
      /** Prende uma geometria a um osso (peso 1). opc: x, y, z (no espaço do osso), rx, ry, rz, sx, sy, sz, sombra (false = não projeta) */
      peca(osso, geo, mat, opc) {
        const i = typeof osso === 'number' ? osso : porNome[osso]; if (i == null) { console.warn('[RigOssos] osso inexistente:', osso); return; }
        opc = opc || {};
        let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (!g.attributes.normal) g.computeVertexNormals();
        _e.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); _q.setFromEuler(_e); _p.set(opc.x || 0, opc.y || 0, opc.z || 0); _s.set(opc.sx || 1, opc.sy || 1, opc.sz || 1);
        _m.compose(_p, _q, _s).premultiply(descanso[i]);
        g.applyMatrix4(_m);
        const k = mat.uuid; let B = baldes.get(k); if (!B) { B = { mat, pos: [], nor: [], ski: [], sombra: opc.sombra !== false }; baldes.set(k, B); }
        const P = g.attributes.position.array, N = g.attributes.normal.array, n = g.attributes.position.count;
        for (let v = 0; v < n * 3; v++) { B.pos.push(P[v]); B.nor.push(N[v]); }
        for (let v = 0; v < n; v++) B.ski.push(i);
        g.dispose(); if (g !== geo) { /* a original pode ser compartilhada: não descarta */ }
      },
      /** Cria as malhas com pele (uma por material) e o esqueleto. */
      finalizar(opc) {
        opc = opc || {};
        raiz.updateMatrixWorld(true);
        R.esqueleto = new T.Skeleton(bones);
        baldes.forEach((B) => {
          const n = B.ski.length, geo = new T.BufferGeometry(), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
          for (let v = 0; v < n; v++) { si[v * 4] = B.ski[v]; sw[v * 4] = 1; }
          geo.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(B.nor, 3));
          geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
          geo.computeBoundingBox(); geo.computeBoundingSphere();
          const m = new T.SkinnedMesh(geo, B.mat); m.castShadow = opc.sombra !== false && B.sombra; m.receiveShadow = false;
          m.userData.semAssar = true; m.userData.rigOssos = true;
          raiz.add(m); m.bind(R.esqueleto);
          R.malhas.push(m);
        });
        /* esfera de recorte (frustum) com folga para os membros em movimento: calculada uma vez na pose de descanso */
        const caixa = new T.Box3(); R.malhas.forEach((m) => { m.geometry.computeBoundingBox(); caixa.union(m.geometry.boundingBox); });
        const esf = new T.Sphere(); caixa.getBoundingSphere(esf); esf.radius *= (opc.folga || 1.35);
        R.malhas.forEach((m) => { m.boundingSphere = esf.clone(); });
        baldes.clear();
        return raiz;
      },
      /** Pose alvo: { osso: [rx, ry, rz] } (ossos não citados voltam para 0 se zerar = true). k = rapidez da transição (1/s). */
      alvo(pose, k, zerar) {
        if (zerar) alvo.fill(0);
        for (const nome in pose) { const i = porNome[nome]; if (i == null) continue; const v = pose[nome]; alvo[i * 3] = v[0] || 0; alvo[i * 3 + 1] = v[1] || 0; alvo[i * 3 + 2] = v[2] || 0; if (k) kOsso[i] = k; }
      },
      /** Persegue a pose alvo (amortecimento exponencial) e escreve nos ossos. */
      aplicar(dt) {
        for (let i = 0; i < bones.length; i++) {
          const f = 1 - Math.exp(-kOsso[i] * Math.min(0.25, dt || 0.016)), b = bones[i], j = i * 3;
          atual[j] += (alvo[j] - atual[j]) * f; atual[j + 1] += (alvo[j + 1] - atual[j + 1]) * f; atual[j + 2] += (alvo[j + 2] - atual[j + 2]) * f;
          b.rotation.set(atual[j], atual[j + 1], atual[j + 2]);
          const d = R.desloc[b.name]; if (d) b.position.set(base[i].x + d[0], base[i].y + d[1], base[i].z + d[2]);
        }
      },
      /** Pose imediata de um osso (sem transição). */
      definir(nome, v) { const i = porNome[nome]; if (i == null) return false; const j = i * 3; atual[j] = alvo[j] = v[0] || 0; atual[j + 1] = alvo[j + 1] = v[1] || 0; atual[j + 2] = alvo[j + 2] = v[2] || 0; bones[i].rotation.set(atual[j], atual[j + 1], atual[j + 2]); return true; },
      lerAtual(nome) { const i = porNome[nome]; if (i == null) return null; return [atual[i * 3], atual[i * 3 + 1], atual[i * 3 + 2]]; },
      osso(nome) { const i = porNome[nome]; return i == null ? null : bones[i]; },
      nomes() { return bones.map((b) => b.name); },
      /** Ponto [x, y, z] no espaço do osso → mundo (destino: THREE.Vector3). */
      posMundo(nome, p, destino) { const b = R.osso(nome); destino = destino || new T.Vector3(); if (!b) return destino.set(0, 0, 0); b.updateWorldMatrix(true, false); return destino.set(p[0] || 0, p[1] || 0, p[2] || 0).applyMatrix4(b.matrixWorld); },
      /** Direção [x, y, z] no espaço do osso → mundo (normalizada). */
      dirMundo(nome, d, destino) { const b = R.osso(nome); destino = destino || new T.Vector3(); if (!b) return destino.set(1, 0, 0); b.updateWorldMatrix(true, false); _n.setFromMatrix4(b.matrixWorld); return destino.set(d[0] || 0, d[1] || 0, d[2] || 0).applyMatrix3(_n).normalize(); },
      dispose() { R.malhas.forEach((m) => { try { m.geometry.dispose(); } catch (e) { /* ignora */ } }); try { R.esqueleto && R.esqueleto.dispose(); } catch (e) { /* ignora */ } if (raiz.parent) raiz.parent.remove(raiz); },
    };
    return R;
  }

  /** Mapa de reflexo (equiretangular, desenhado em canvas) para metal polido sem depender de um ambiente na cena: céu claro, faixa do
   *  horizonte, chão escuro e algumas "janelas" de luz — é o que faz o cromo parecer cromo (sem ele, metal fica preto). */
  let _env = null;
  function ambienteReflexo(T) {
    if (_env) return _env;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9cc3ea'); gr.addColorStop(0.42, '#e8f1fa'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.53, '#8e959c'); gr.addColorStop(1, '#2a2d31');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,255,255,0.85)'; [[40, 70, 60, 18], [180, 50, 90, 22], [330, 80, 70, 14], [430, 40, 50, 26]].forEach(([x, y, w, h]) => g.fillRect(x, y, w, h));
    g.fillStyle = 'rgba(40,46,54,0.6)'; for (let x = 0; x < 512; x += 37) g.fillRect(x, 140, 18, 30 + (x % 3) * 8);
    const t = new T.CanvasTexture(cv); t.mapping = T.EquirectangularReflectionMapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    _env = t; return t;
  }

  window.RigOssos = { criar, ambienteReflexo };
})();
