/* ============================================================================
 * AutomatedRailing — guarda-corpo (passarela plana) e corrimão (escada inclinada) gerados
 * automaticamente a partir de uma sequência de pontos de apoio (THREE.Vector3 no chão/degraus).
 *
 * USO
 *   const r = new AutomatedRailing(pontos, { alturaRailing: 1.1, espacamentoPostes: 1.0,
 *       perfilBarras: 'redondo', espessuraCorrimao: 0.05, quantidadeBarrasIntermediarias: 2,
 *       material: 'inox' }, THREE);          // THREE: opcional se window.THREE existir
 *   scene.add(r.group);
 *   r.updateRailing(novosPontos);            // refaz tudo, liberando a memória anterior
 *   r.dispose();                             // ao remover de vez da cena
 *
 * MATEMÁTICA (resumo — detalhes junto de cada método)
 *   • Segmento A→B:  L = |B − A|,  d = (B − A)/L (direção unitária, já inclui a inclinação em Y).
 *   • Postes: n = max(1, ceil(L / espacamentoPostes)) vãos IGUAIS de passo  s = L / n  (≤ espacamentoPostes).
 *       P_i = A + (B − A)·(i / n),  i = 0..n   (interpolação linear — vale para plano E inclinado: Y também interpola).
 *     O poste i=0 do segmento k+1 coincide com o i=n do segmento k (cantos), então é emitido uma única vez.
 *   • Inclinação do segmento: θ = asin(d.y). Em escada, o poste continua VERTICAL (padrão de obra); com
 *     `posteVertical:false` ele é inclinado para ficar perpendicular ao corrimão:  u = normalize(Y − d·(Y·d)),
 *     comprimento ajustado a H / u.y para manter a MESMA altura vertical H do guarda-corpo.
 *   • Barras horizontais k = 1..m (m = quantidadeBarrasIntermediarias) ficam em  y_k = yTopo · k/(m+1) acima do chão,
 *     e o corrimão em yTopo = H − r (r = raio/meio-lado), de modo que a face de cima do tubo toque exatamente H.
 *     Cada barra acompanha o caminho: ponto_k,i = P_i + (0, y_k, 0). Em escada ela fica paralela ao degrau-nariz.
 * ========================================================================== */
class AutomatedRailing {
  /**
   * @param {THREE.Vector3[]} pontosCaminho trajeto no chão/degraus (mín. 2 pontos)
   * @param {object} [opcoes]
   * @param {number} [opcoes.alturaRailing=1.1]            altura total (m) do chão até o topo do corrimão
   * @param {number} [opcoes.espacamentoPostes=1.0]        distância MÁXIMA aproximada entre postes (m)
   * @param {'redondo'|'quadrado'} [opcoes.perfilBarras='redondo']
   * @param {number} [opcoes.espessuraCorrimao=0.05]       diâmetro (redondo) ou lado (quadrado), em m
   * @param {number} [opcoes.quantidadeBarrasIntermediarias=2]
   * @param {'inox'|'aluminio'|THREE.Material} [opcoes.material='inox']
   * @param {number} [opcoes.cor]                          cor do alumínio pintado (hex)
   * @param {boolean} [opcoes.posteVertical=true]
   * @param {number} [opcoes.espessuraPoste]               diâmetro/lado do poste (padrão = espessuraCorrimao)
   * @param {boolean} [opcoes.fechado=false]              anel fechado (último ponto repete o primeiro)
   * @param {boolean} [opcoes.suavizarCantos=false]        false: quinas em esquadria 45° soldadas; true: curva CatmullRom centrípeta
   * @param {object} [THREE_]                              namespace do Three.js (padrão: window.THREE)
   */
  constructor(pontosCaminho, opcoes = {}, THREE_ = (typeof window !== 'undefined' ? window.THREE : undefined)) {
    if (!THREE_) throw new Error('AutomatedRailing: informe o namespace THREE (3º parâmetro) ou exponha window.THREE.');
    this.THREE = THREE_;
    this.group = new THREE_.Group();
    this.group.name = 'AutomatedRailing';
    this.opcoes = AutomatedRailing._normalizar(opcoes);
    this.pontosCaminho = [];
    this.updateRailing(pontosCaminho);
  }

  static _normalizar(o = {}) {
    const esp = Math.max(0.005, Number.isFinite(o.espessuraCorrimao) ? o.espessuraCorrimao : 0.05);
    return {
      alturaRailing: Math.max(esp * 2, Number.isFinite(o.alturaRailing) ? o.alturaRailing : 1.1),
      espacamentoPostes: Math.max(0.05, Number.isFinite(o.espacamentoPostes) ? o.espacamentoPostes : 1.0),
      perfilBarras: o.perfilBarras === 'quadrado' ? 'quadrado' : 'redondo',
      espessuraCorrimao: esp,
      quantidadeBarrasIntermediarias: Math.max(0, Math.floor(Number.isFinite(o.quantidadeBarrasIntermediarias) ? o.quantidadeBarrasIntermediarias : 2)),
      material: o.material || 'inox',
      cor: o.cor,
      posteVertical: o.posteVertical !== false,
      espessuraPoste: Number.isFinite(o.espessuraPoste) ? o.espessuraPoste : esp,   // mesmo diâmetro do corrimão: barras encostam no poste sem folga
      suavizarCantos: o.suavizarCantos === true,   // padrão: quinas em esquadria (45°) soldadas; true = curva suave (CatmullRom)
      postesOmitidos: Array.isArray(o.postesOmitidos) ? o.postesOmitidos.slice() : [],
      fechado: !!o.fechado,   // último ponto = primeiro: o corrimão fecha o anel e o último poste (duplicado) não é criado
    };
  }

  /** Recalcula tudo. Libera ANTES a geometria/material anteriores (sem vazar GPU). `novasOpcoes` é opcional (mescla). */
  updateRailing(novosPontos, novasOpcoes) {
    this._limpar();
    if (novasOpcoes) this.opcoes = AutomatedRailing._normalizar({ ...this.opcoes, ...novasOpcoes });
    const T = this.THREE;
    // cópia defensiva + remoção de pontos repetidos (segmento de comprimento 0 geraria divisão por zero)
    const pts = [];
    (novosPontos || []).forEach((p) => { const v = p.clone ? p.clone() : new T.Vector3(p.x, p.y, p.z); if (!pts.length || pts[pts.length - 1].distanceToSquared(v) > 1e-10) pts.push(v); });
    this.pontosCaminho = pts;
    if (pts.length < 2) return this.group;
    this.material = this._criarMaterial();
    const pes = this._distribuirPostes(pts);
    if (this.opcoes.fechado && pes.length > 2 && pes[0].pos.distanceToSquared(pes[pes.length - 1].pos) < 1e-8) pes[pes.length - 1].semPoste = true;
    if (!this.opcoes.fechado && this.opcoes.posteVertical && pes.length > 1) { pes[0].semPoste = true; pes[pes.length - 1].semPoste = true; }   // o corrimão de cima desce e faz o poste das pontas
    // [103ª] trajeto que volta a um ponto já usado (clique sobre um poste existente): UM único poste ali — os corrimões que chegam se ligam nele
    for (let i = 1; i < pes.length; i++) { if (pes[i].semPoste) continue; for (let j = 0; j < i; j++) { if (!pes[j].semPoste && pes[j].pos.distanceToSquared(pes[i].pos) < 0.0025) { pes[i].semPoste = true; break; } } }
    // [104ª] postesOmitidos: índices de vértices cujo poste já existe em OUTRO objeto (clique sobre poste inserido) — não cria um segundo poste no mesmo ponto
    const omit = this.opcoes.postesOmitidos; if (Array.isArray(omit) && omit.length) pes.forEach((q) => { if (q.vert >= 0 && omit.indexOf(q.vert) >= 0) q.semPoste = true; });
    this._construirPostes(pes);
    this._construirBarras(pes);
    return this.group;
  }

  /**
   * DISTRIBUIÇÃO DOS POSTES.  Para cada segmento A→B:
   *   L = |B − A| (comprimento 3D, já considera a subida da escada);
   *   n = max(1, ceil(L / espacamentoPostes))  → número de VÃOS; passo real s = L/n ≤ espacamentoPostes (vãos iguais);
   *   P_i = A + (B − A)·(i/n) = lerp(A, B, i/n), i = 0..n  → x, y e z interpolam juntos; em passarela y é constante,
   *   em escada y cresce linearmente (a razão y/L é o seno da inclinação). O 1º ponto de cada segmento (exceto o
   *   primeiro) é descartado pois repete o último do anterior. Retorna [{ pos, dir }] — `dir` = tangente do segmento.
   */
  _distribuirPostes(pts) {
    const T = this.THREE, saida = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const A = pts[k], B = pts[k + 1], L = A.distanceTo(B), n = Math.max(1, Math.ceil(L / this.opcoes.espacamentoPostes - 1e-9));
      const dir = new T.Vector3().subVectors(B, A).normalize();
      for (let i = (k === 0 ? 0 : 1); i <= n; i++) saida.push({ pos: new T.Vector3().lerpVectors(A, B, i / n), dir, vert: i === 0 ? k : (i === n ? k + 1 : -1) });
    }
    return saida;
  }

  _criarMaterial() {
    const T = this.THREE, m = this.opcoes.material;
    if (m && m.isMaterial) { this._materialExterno = m; return m; }   // do chamador: não é descartado aqui
    // Metal só "aparece" com reflexo: use scene.environment (PMREM/HDRI) — sem envMap metalness 1 fica escuro.
    if (m === 'aluminio') return new T.MeshStandardMaterial({ color: this.opcoes.cor != null ? this.opcoes.cor : 0xcfd4da, metalness: 0.6, roughness: 0.45, side: T.DoubleSide });
    return new T.MeshStandardMaterial({ color: this.opcoes.cor != null ? this.opcoes.cor : 0xe6e9ee, metalness: 1.0, roughness: 0.2, side: T.DoubleSide });
  }

  /**
   * POSTES: um cilindro unitário (altura 1, base na origem) compartilhado e escalado em Y para o comprimento.
   * Vertical: comprimento H' = yTopo, base no pé P_i. Inclinado (posteVertical:false): eixo u = Y − d(Y·d) normalizado
   * (componente de Y perpendicular ao corrimão); comprimento yTopo / u.y garante a mesma altura vertical.
   */
  _construirPostes(pes) {
    const T = this.THREE, o = this.opcoes, r = o.espessuraCorrimao / 2, yTopo = o.alturaRailing - r;
    const quadrado = o.perfilBarras === 'quadrado', e = o.espessuraPoste;
    const geo = quadrado ? new T.BoxGeometry(e, 1, e) : new T.CylinderGeometry(e / 2, e / 2, 1, 14);
    geo.translate(0, 0.5, 0);   // base em y=0, topo em y=1 → scale.y = comprimento
    const Y = new T.Vector3(0, 1, 0);
    pes.forEach(({ pos, dir, semPoste }) => {
      if (semPoste) return;
      const mesh = new T.Mesh(geo, this.material); mesh.name = 'poste';
      let eixo = Y, comp = yTopo;
      if (!o.posteVertical) {
        const u = Y.clone().addScaledVector(dir, -Y.dot(dir));
        if (u.lengthSq() > 1e-8) { u.normalize(); eixo = u; comp = yTopo / Math.max(0.2, u.y); }
      }
      mesh.position.copy(pos); mesh.scale.y = comp;
      mesh.quaternion.setFromUnitVectors(Y, eixo);
      this.group.add(mesh);
    });
  }

  /** Corrimão (k = m+1, no topo) + m barras intermediárias em y_k = yTopo·k/(m+1). Cada uma é um tubo/perfil ao longo da curva. */
  _construirBarras(pes) {
    const T = this.THREE, o = this.opcoes, r = o.espessuraCorrimao / 2, yTopo = o.alturaRailing - r, m = o.quantidadeBarrasIntermediarias;
    for (let k = 1; k <= m + 1; k++) {
      const y = yTopo * k / (m + 1), topo = k === m + 1;
      let geo;
      // CORRIMÃO DE CIMA (trajeto aberto, postes verticais): nas duas pontas o tubo DOBRA PARA BAIXO e vira o próprio poste da extremidade — um canto de quadro
      // (esquadria a 45°) soldado, sem abertura. As barras intermediárias NÃO prolongam: terminam no eixo do poste (dentro do tubo), com tampa.
      const dropEnds = topo && !o.fechado && o.posteVertical;
      const comPes = (arr) => dropEnds ? [new T.Vector3(arr[0].x, this.pontosCaminho[0].y, arr[0].z), ...arr, new T.Vector3(arr[arr.length - 1].x, this.pontosCaminho[this.pontosCaminho.length - 1].y, arr[arr.length - 1].z)] : arr;
      if (o.suavizarCantos) {
        let pontos = comPes(pes.map(({ pos }) => new T.Vector3(pos.x, pos.y + y, pos.z)));
        if (o.fechado && pontos.length > 3 && pontos[0].distanceToSquared(pontos[pontos.length - 1]) < 1e-8) pontos = pontos.slice(0, -1);
        const curva = new T.CatmullRomCurve3(pontos, !!o.fechado, 'centripetal'), seg = Math.max(8, pontos.length * 8);
        geo = o.perfilBarras === 'quadrado' ? this._varrerQuadrado(curva, seg, o.espessuraCorrimao) : new T.TubeGeometry(curva, seg, r, 12, false);
      } else if (!topo) {
        // [104ª] BARRAS DE BAIXO: cada trecho é um tubo reto que vai só até o EIXO do poste vertical (sem esquadria, sem prolongar) — a quina externa da junção some.
        const vs = this.pontosCaminho.map((p) => new T.Vector3(p.x, p.y + y, p.z)), nSeg = o.fechado ? vs.length : vs.length - 1;
        for (let i = 0; i < nSeg; i++) {
          if (vs[i].distanceToSquared(vs[(i + 1) % vs.length]) < 1e-8) continue;   // [140ª] trajeto fechado com o 1º ponto repetido no fim (perímetro): trecho de comprimento 0 gerava NaN e sumia com a barra/estrutura
          const g = this._varrerEsquadria([vs[i], vs[(i + 1) % vs.length]], false, o.perfilBarras === 'quadrado', o.espessuraCorrimao);
          const mm = new T.Mesh(g, this.material); mm.name = 'barra-intermediaria-' + k; this.group.add(mm);
        }
        continue;
      } else {
        // ESQUADRIA: só os vértices do trajeto original (retos entre eles); cada quina é cortada no plano bissetor (45° num canto de 90°)
        const vs = comPes(this.pontosCaminho.map((p) => new T.Vector3(p.x, p.y + y, p.z)));
        geo = this._varrerEsquadria(vs, o.fechado, o.perfilBarras === 'quadrado', o.espessuraCorrimao);
      }
      const mesh = new T.Mesh(geo, this.material); mesh.name = topo ? 'corrimao' : 'barra-intermediaria-' + k;
      this.group.add(mesh);
    }
  }

  /** Curva com quinas vivas (CurvePath de LineCurve3) para suavizarCantos:false. */
  _curvaPoligonal(pontos) {
    const T = this.THREE, cp = new T.CurvePath();
    for (let i = 0; i < pontos.length - 1; i++) cp.add(new T.LineCurve3(pontos[i], pontos[i + 1]));
    return cp;
  }

  /**
   * QUINAS EM ESQUADRIA (como o canto de um quadro) E TUBO FECHADO. Cada segmento do trajeto é um prisma (tubo redondo ou perfil quadrado) cujas
   * duas bocas são cortadas no PLANO BISSETOR da quina: normal m = normalize(d₀ + d₁) (d = direção unitária de cada segmento). Um ponto P do perfil, que
   * partiria perpendicular ao eixo d, é projetado para o plano que passa pelo vértice V:   P' = P − d · ((P − V)·m) / (d·m).
   * Os dois segmentos vizinhos usam o MESMO plano, então as bocas coincidem exatamente (solda sem fresta; num canto de 90° o corte é de 45°).
   * Pontas livres do trajeto recebem TAMPA (leque de triângulos), então nenhum tubo fica aberto. fechado=true une o último ao primeiro vértice.
   */
  _varrerEsquadria(v, fechado, quadrado, lado, planoA, planoB) {   // [139ª] planoA/planoB (opcionais): normal do plano de corte das pontas LIVRES (inicial/final) — inclinado em relação ao eixo, para fechar a boca contra a face de uma conexão
    const T = this.THREE, Y = new T.Vector3(0, 1, 0), N = quadrado ? 4 : 14, h = lado / 2, r = lado / 2;
    const m = fechado ? v.length - 1 : v.length, nSeg = fechado ? m : m - 1;
    const prof = []; for (let k = 0; k < N; k++) { if (quadrado) { const q = [[-h, -h], [h, -h], [h, h], [-h, h]][k]; prof.push(q); } else { const a = k / N * Math.PI * 2; prof.push([r * Math.cos(a), r * Math.sin(a)]); } }
    const dirs = []; for (let i = 0; i < nSeg; i++) dirs.push(new T.Vector3().subVectors(v[(i + 1) % m], v[i]).normalize());
    const quadro = (d) => { const s = new T.Vector3().crossVectors(d, Y); if (s.lengthSq() < 1e-8) s.set(1, 0, 0); s.normalize(); return [s, new T.Vector3().crossVectors(s, d).normalize()]; };
    const miter = (d0, d1) => { const q = new T.Vector3().addVectors(d0, d1); return q.length() < 1e-3 ? d0.clone() : q.normalize(); };
    const anel = (V, d, s, u, mm) => prof.map(([a, b]) => { const P = V.clone().addScaledVector(s, a).addScaledVector(u, b); const k = new T.Vector3().subVectors(P, V).dot(mm) / d.dot(mm); return P.addScaledVector(d, -k); });
    const pos = [], nor = [], idx = [];
    const tri = (A, B, C) => { pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z); };
    for (let i = 0; i < nSeg; i++) {
      const d = dirs[i], [s, u] = quadro(d), i0 = v[i], i1 = v[(i + 1) % m];
      const okP = (n) => n && Math.abs(n.dot(d)) > 0.3, mA = (fechado || i > 0) ? miter(dirs[(i - 1 + nSeg) % nSeg], d) : (okP(planoA) ? planoA.clone().normalize() : d), mB = (fechado || i < nSeg - 1) ? miter(d, dirs[(i + 1) % nSeg]) : (okP(planoB) ? planoB.clone().normalize() : d);
      const A = anel(i0, d, s, u, mA), B = anel(i1, d, s, u, mB);
      if (quadrado) {
        for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; tri(A[j], A[j2], B[j2]); tri(A[j], B[j2], B[j]); }
        if (!fechado && i === 0) { tri(A[0], A[2], A[1]); tri(A[0], A[3], A[2]); }
        if (!fechado && i === nSeg - 1) { tri(B[0], B[1], B[2]); tri(B[0], B[2], B[3]); }
      } else {
        const base = pos.length / 3;
        for (let k = 0; k < N; k++) { const nn = s.clone().multiplyScalar(prof[k][0] / r).addScaledVector(u, prof[k][1] / r); pos.push(A[k].x, A[k].y, A[k].z); nor.push(nn.x, nn.y, nn.z); }
        for (let k = 0; k < N; k++) { const nn = s.clone().multiplyScalar(prof[k][0] / r).addScaledVector(u, prof[k][1] / r); pos.push(B[k].x, B[k].y, B[k].z); nor.push(nn.x, nn.y, nn.z); }
        for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; idx.push(base + k, base + k2, base + N + k2, base + k, base + N + k2, base + N + k); }
        const tampa = (ring, c, nrm, inv) => { const b0 = pos.length / 3; pos.push(c.x, c.y, c.z); nor.push(nrm.x, nrm.y, nrm.z); ring.forEach((p) => { pos.push(p.x, p.y, p.z); nor.push(nrm.x, nrm.y, nrm.z); }); for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; if (inv) idx.push(b0, b0 + 1 + k2, b0 + 1 + k); else idx.push(b0, b0 + 1 + k, b0 + 1 + k2); } };
        if (!fechado && i === 0) tampa(A, i0, d.clone().negate(), true);
        if (!fechado && i === nSeg - 1) tampa(B, i1, d.clone(), false);
      }
    }
    // inverte o sentido dos triângulos para as faces ficarem voltadas PARA FORA (verificado em teste)
    if (quadrado) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    if (quadrado) g.computeVertexNormals(); else { g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); }
    return g;
  }

  /**
   * Perfil QUADRADO (ExtrudeGeometry com extrudePath foi removido do Three moderno): varredura manual.
   * Em cada amostra t: tangente T = curva.getTangentAt(t); N = normalize(T × Y) (horizontal, perpendicular ao trajeto);
   * B = N × T (aprox. vertical, mesmo em escada). Os 4 cantos são  C ± (s/2)N ± (s/2)B. Quadras entre amostras viram
   * faces planas (vértices duplicados → arestas vivas) e as pontas ganham tampas.
   */
  _varrerQuadrado(curva, seg, lado) {
    const T = this.THREE, h = lado / 2, Y = new T.Vector3(0, 1, 0), aneis = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, c = curva.getPointAt(t), tg = curva.getTangentAt(t).normalize();
      let n = new T.Vector3().crossVectors(tg, Y); if (n.lengthSq() < 1e-8) n.set(1, 0, 0); n.normalize();
      const b = new T.Vector3().crossVectors(n, tg).normalize();
      aneis.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => c.clone().addScaledVector(n, a * h).addScaledVector(b, d * h)));
    }
    const pos = [], quad = (p0, p1, p2, p3) => pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) quad(aneis[i][j], aneis[i][(j + 1) % 4], aneis[i + 1][(j + 1) % 4], aneis[i + 1][j]);
    const a0 = aneis[0], a1 = aneis[seg];
    quad(a0[3], a0[2], a0[1], a0[0]); quad(a1[0], a1[1], a1[2], a1[3]);   // tampas
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return g;
  }

  /** Percorre o grupo, descarta geometrias/materiais (shared: Set evita dispose duplo) e esvazia o grupo. */
  _limpar() {
    const vistos = new Set();
    const lixo = [];
    this.group.traverse((o) => { if (o.isMesh) lixo.push(o); });
    lixo.forEach((mesh) => {
      if (mesh.geometry && !vistos.has(mesh.geometry)) { vistos.add(mesh.geometry); mesh.geometry.dispose(); }
      [].concat(mesh.material || []).forEach((m) => { if (m && m !== this._materialExterno && !vistos.has(m)) { vistos.add(m); m.dispose(); } });
    });
    for (let i = this.group.children.length - 1; i >= 0; i--) this.group.remove(this.group.children[i]);
    this.material = null;
  }

  /** Libera tudo e tira o grupo da cena (chamar ao excluir o objeto). */
  dispose() { this._limpar(); if (this.group.parent) this.group.parent.remove(this.group); }
}

if (typeof window !== 'undefined') window.AutomatedRailing = AutomatedRailing;
if (typeof module !== 'undefined' && module.exports) module.exports = AutomatedRailing;
