/* =====================================================================================================================
 * js/core/MuseumGuideAI.js — [234ª rodada, 12/10/2026] ROBÔS GUIAS (museu e biblioteca) — window.MuseumGuideAI.
 *
 * Pedido: "Implemente um robô humanoide com uma TaskQueue de itinerário fixo ou sob demanda. Ao clicar no robô e solicitar um tour, ele
 * caminha de forma suave pelas calçadas e corredores do museu (usando o grafo viário interno). Ele para em frente a cada peça exposta e
 * exibe balões de fala explicativos via THREE.CSS2DRenderer detalhando o contexto histórico e técnico daquela tecnologia." (o mesmo robô,
 * com outro papel, atende na biblioteca).
 *
 * class GuiaRobo
 *   • corpo: Humanoide (od-humanoide.js, papel 'artista' com a cor do uniforme) num grupo do interior do prédio;
 *   • grafo: { nos: [[x, z]…], arestas: [[i, j]…] } em coordenadas locais do prédio; caminho mais curto por Dijkstra;
 *   • fila de tarefas (TaskQueue): { tipo: 'ir', no } · { tipo: 'olhar', alvo: [x, z] } · { tipo: 'falar', texto } · { tipo: 'gesto', nome } ·
 *     { tipo: 'esperar', t } · { tipo: 'fn', fn } — executadas em ordem; andar = interpolação suave pelos nós (0,9 m/s, curva suavizada,
 *     animação 'andar'); falar = voz sintetizada pt-BR (só com a câmera a menos de 18 m) + balão;
 *   • balão de fala: elemento HTML posicionado sobre a cabeça projetando o ponto 3D na tela a cada quadro (o mesmo que o CSS2DRenderer faz),
 *     some atrás da câmera ou longe;
 *   • posição gravada (callback salvarPos) para voltar ao mesmo lugar quando o interior é remontado; dispose ao sair do prédio.
 * JavaScript global puro (classe ES6); sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function dijkstra(grafo, de, para) {
    const n = grafo.nos.length, dist = new Array(n).fill(Infinity), ant = new Array(n).fill(-1), vis = new Array(n).fill(false), viz = grafo._viz || (grafo._viz = (() => { const v = Array.from({ length: n }, () => []); grafo.arestas.forEach(([a, b]) => { const A = grafo.nos[a], B = grafo.nos[b], d = Math.hypot(A[0] - B[0], A[1] - B[1], (A[2] || 0) - (B[2] || 0) * 1) + Math.abs((A[2] || 0) - (B[2] || 0)) * 2; v[a].push([b, d]); v[b].push([a, d]); }); return v; })());   /* [235ª] nós com altura [x, z, y]: subir/descer escada custa mais */
    dist[de] = 0; for (let k = 0; k < n; k++) { let u = -1; for (let i = 0; i < n; i++) if (!vis[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] === Infinity) break; vis[u] = true; if (u === para) break; viz[u].forEach(([w, d]) => { if (dist[u] + d < dist[w]) { dist[w] = dist[u] + d; ant[w] = u; } }); }
    const cam = []; let u = para; if (dist[para] === Infinity) return [para]; while (u >= 0) { cam.unshift(u); u = ant[u]; } return cam;
  }
  class GuiaRobo {
    /** opc: { T, pai, grafo, no (inicial), pos: [x, z] (gravada), cor, nome, salvarPos(x, z, no), y, voz: { pitch } } */
    constructor(opc) {
      this.opc = opc; this.T = opc.T; this.grafo = opc.grafo; this.no = opc.no || 0; this.fila = []; this.atual = null; this.nome = opc.nome || 'Guia'; this.falas = 0; this.y = opc.y || 0;
      const H = window.Humanoide; this.H = H ? H.criar(this.T, { papel: 'artista', cor: opc.cor || 0x1e3a8a }) : null; this.g = this.H ? this.H.g : new this.T.Group(); this.g.userData.roboHumanoide = true;
      const p0 = opc.pos || this.grafo.nos[this.no], y0 = opc.pos && opc.pos[2] != null ? opc.pos[2] : (!opc.pos && this.grafo.nos[this.no] && this.grafo.nos[this.no][2] != null ? this.grafo.nos[this.no][2] : 0);   /* [235ª] altura do nó (galeria/mezanino) */
      this.g.position.set(p0[0], this.y + y0, p0[1]); this.g.rotation.y = opc.ry || 0; opc.pai.add(this.g);
      if (this.H) { const cr = new this.T.Mesh(new (this.T.BoxGeometry)(0.02, 0.06, 0.14), new this.T.MeshBasicMaterial({ color: 0xfbbf24 })); cr.position.set(0.14, 0.42, 0); this.H.juntas.tronco.add(cr); this.cracha = cr; }
      this.balao = null; this.tFala = 0;
    }
    /** nó mais próximo da posição atual */
    noProximo() { const p = this.g.position, yl = p.y - this.y; let b = 0, bd = Infinity; this.grafo.nos.forEach(([x, z, y], i) => { const d = Math.hypot(x - p.x, z - p.z) + Math.abs((y || 0) - yl) * 4; if (d < bd) { bd = d; b = i; } }); return b; }   /* [235ª] considera o nível */
    tarefa(t) { this.fila.push(t); return this; }
    limpar() { this.fila = []; this.atual = null; this._caminho = null; this.mostrarBalao(null); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignora */ } if (this.H) this.H.tocar('parado', 0.3); return this; }
    ocupado() { return !!(this.atual || this.fila.length); }
    /** paradas: [{ no, olhar: [x, z], texto, titulo }] — itinerário (tour) */
    tour(paradas, intro, fim) { this.limpar(); if (intro) this.tarefa({ tipo: 'falar', texto: intro }); paradas.forEach((p) => { this.tarefa({ tipo: 'ir', no: p.no }); if (p.olhar) this.tarefa({ tipo: 'olhar', alvo: p.olhar }); this.tarefa({ tipo: 'gesto', nome: 'apontar' }); this.tarefa({ tipo: 'falar', texto: p.texto, titulo: p.titulo }); }); if (fim) this.tarefa({ tipo: 'falar', texto: fim }); return this; }
    /** quadro: dt (s), câmera (para voz/balão) */
    passo(dt, cam) {
      if (this.H) this.H.mixer.update(dt);
      if (!this.atual && this.fila.length) { this.atual = this.fila.shift(); this.atual.t = 0; this._iniciar(this.atual, cam); }
      const a = this.atual; if (a) { a.t += dt; if (this._passoTarefa(a, dt, cam)) { this.atual = null; } }
      this._balao(cam);
    }
    _iniciar(a, cam) {
      if (a.tipo === 'ir') { const de = this.noProximo(); this._caminho = dijkstra(this.grafo, de, a.no).map((i) => this.grafo.nos[i]); if (this._caminho.length && Math.hypot(this._caminho[0][0] - this.g.position.x, this._caminho[0][1] - this.g.position.z) < 0.3) this._caminho.shift(); if (this.H) this.H.tocar('andar', 0.25); }
      else if (a.tipo === 'falar') { this.falas++; a.est = 1.6 + String(a.texto).length * 0.058; a.ok = false; this.mostrarBalao(a.texto, a.titulo); this._voz(a, cam); if (this.H) this.H.tocar('acenar', 0.25); }
      else if (a.tipo === 'gesto' && this.H) this.H.tocar(a.nome || 'apontar', 0.25);
    }
    _passoTarefa(a, dt, cam) {
      const g = this.g;
      if (a.tipo === 'ir') {
        const c = this._caminho; if (!c || !c.length) { this.no = a.no; if (this.H) this.H.tocar('parado', 0.3); this._salvar(); return true; }
        /* [235ª] nós com altura: sobe/desce escadas e rampas até as galerias/mezanino (interpolação da altura junto com o passo) */
        const [tx, tz, tyN] = c[0], ty = this.y + (tyN || 0), dx = tx - g.position.x, dz = tz - g.position.z, dy = ty - g.position.y, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy), v = Math.min(d, dt * (Math.abs(dy) > 0.05 ? 0.6 : 0.9));
        if (d < 0.05) { g.position.y = ty; c.shift(); return false; } g.position.x += dx / d * v; g.position.z += dz / d * v; g.position.y += dy / d * v; if (dh > 0.01) this._virar(Math.atan2(-dz, dx), dt * 5); if (a.t > 120) { const u = c[c.length - 1]; g.position.x = u[0]; g.position.z = u[1]; g.position.y = this.y + (u[2] || 0); c.length = 0; } return false;
      }
      if (a.tipo === 'olhar') { const r = Math.atan2(-(a.alvo[1] - g.position.z), a.alvo[0] - g.position.x); this._virar(r, dt * 6); return a.t > 0.7; }
      if (a.tipo === 'gesto') return a.t > 0.4;
      if (a.tipo === 'esperar') return a.t > (a.t0 || a.dur || 1);
      if (a.tipo === 'fn') { try { a.fn(this); } catch (e) { /* ignora */ } return true; }
      if (a.tipo === 'falar') { const fim = a.t > a.est * 2.5 + 3 || (a.ok === true && a.t > 1) || (a.ok === 'timer' && a.t > a.est); if (fim) { this.mostrarBalao(null); if (this.H) this.H.tocar('parado', 0.4); } return fim; }
      return true;
    }
    _virar(alvo, k) { const g = this.g; let d = ((alvo - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; g.rotation.y += d * Math.min(1, k); }
    _voz(a, cam) {
      const ss = window.speechSynthesis, p = this.g.getWorldPosition(new this.T.Vector3()); if (!ss || !window.SpeechSynthesisUtterance || !cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 18) { a.ok = 'timer'; return; }
      try { ss.cancel(); const u = new SpeechSynthesisUtterance(a.texto); u.lang = 'pt-BR'; const vz = (ss.getVoices() || []).find((v) => /pt[-_]BR/i.test(v.lang)); if (vz) u.voice = vz; u.pitch = (this.opc.voz && this.opc.voz.pitch) || 1.1; u.rate = 1.0; u.onend = () => { a.ok = true; }; u.onerror = () => { a.ok = 'timer'; }; ss.speak(u); } catch (e) { a.ok = 'timer'; }
    }
    mostrarBalao(texto, titulo) {
      if (!texto) { if (this.balao) { this.balao.remove(); this.balao = null; } return; }
      if (!this.balao) { const d = document.createElement('div'); d.className = 'balaoFala'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:9995;max-width:340px;background:#fffbeb;color:#1c1917;border:2px solid #b45309;border-radius:12px;padding:8px 11px;font:13px system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);pointer-events:none;transform:translate(-50%,-100%)'; document.body.appendChild(d); this.balao = d; }
      this.balao.innerHTML = '<div style="font-weight:700;color:#92400e;font-size:12px;margin-bottom:3px">🤖 ' + esc(this.nome) + (titulo ? ' — ' + esc(titulo) : '') + '</div>' + esc(texto) + '<div style="position:absolute;left:50%;bottom:-9px;width:14px;height:14px;background:#fffbeb;border-right:2px solid #b45309;border-bottom:2px solid #b45309;transform:translateX(-50%) rotate(45deg)"></div>';
    }
    /** posiciona o balão projetando o ponto acima da cabeça (como o CSS2DRenderer) */
    _balao(cam) {
      if (!this.balao) return; const V = window.View3D, eng = V && V._engine, c3 = eng && eng.camera3, cv = V && V._container && V._container.querySelector('#v3d-canvas'); if (!c3 || !cv) return;
      const p = this.g.localToWorld(new this.T.Vector3(0, 2.15, 0)), vc = p.clone().applyMatrix4(c3.matrixWorldInverse), dist = cam ? Math.hypot(p.x - cam.x, p.z - cam.z) : 0; if (vc.z > -0.2 || dist > 25) { this.balao.style.display = 'none'; return; }
      p.project(c3); const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(cv)) || cv.getBoundingClientRect());   /* [329ª] */ this.balao.style.display = 'block'; this.balao.style.left = Math.round(r.left + (p.x + 1) / 2 * r.width) + 'px'; this.balao.style.top = Math.round(r.top + (1 - p.y) / 2 * r.height) + 'px';
    }
    _salvar() { if (this.opc.salvarPos) try { this.opc.salvarPos(+this.g.position.x.toFixed(2), +this.g.position.z.toFixed(2), this.no, +(this.g.position.y - this.y).toFixed(2)); } catch (e) { /* ignora */ } }
    dispose() { this._salvar(); this.mostrarBalao(null); try { if (window.speechSynthesis && this.falando) speechSynthesis.cancel(); } catch (e) { /* ignora */ } if (this.H) this.H.dispose(); else if (this.g.parent) this.g.parent.remove(this.g); if (this.cracha) { this.cracha.geometry.dispose(); this.cracha.material.dispose(); } }
  }
  window.MuseumGuideAI = { GuiaRobo, dijkstra };
})();
