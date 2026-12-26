/* js/pc/pc-imersao.js — [155ª rodada, 05/10/2026] Monitor no Modo Navegação, "Acessar o PC", ponte PCOS e ligação cinemática de cabos (window.PCImersao).
 *
 * Pedidos (05/10, 02:17):
 *  - "Ao dar dois cliques no monitor no Ver em 3D › Modo Navegação, deve aparecer uma janela flutuante, independente do zoom [...] fica por um tempo e
 *    permanece enquanto o cursor estiver perto, depois some devagar. Ela oferece 'Acessar o PC' → usar o PC como um computador de verdade."
 *    → janelaMonitor(): caixa de tamanho FIXO em px que acompanha a posição projetada do monitor; fica ≥ 5 s, continua enquanto a mira/cursor estiver
 *      a ≤ 140 px dela (ou com o cursor em cima) e some em 1,5 s. Botões: 🖥️ Acessar o PC (tecla F ou Enter), ⏻ PC, ⏻ Monitor.
 *  - Duplo clique por SCRIPT (como a Porta): monitor, notebook, gabinete e impressoras ganham Script + EventTrigger "Ao Clicar Duas Vezes" de fábrica
 *    (objetos novos via Mapping.addObject; antigos migram ao abrir o 3D). O código pode ser editado no painel 🎬 Script do objeto.
 *  - "Acessar o PC": a câmera vai suavemente para a frente da tela (pose própria, como o voo da câmera de foto), o mouse é liberado e a TELA vira o
 *    sistema simulado (iframe js/os-simulators/system-<so>/index.html?pc=ID, 1280×720 escalado sobre o retângulo projetado da tela). Fora da área de
 *    trabalho (desligado, POST, menu de dual boot, erro) a própria tela 3D mostra o boot e os botões ficam embaixo. Esc ou "⏏ Sair" voltam.
 *  - window.PCOS: ponte entre os sistemas simulados e o mapa (rede, terminal, App Central da Maquete, loja de programas, impressoras, arquivos/pendrive,
 *    som — só com as caixas ligadas por USB + P2 —, mouse/teclado exigidos para cursor/digitação).
 *  - "Onde seleciono o tipo de animação [...] cabo saindo de uma ponta a outra, clicar em 'Ligar' e a câmera aparecer atrás do pc?"
 *    → Configurações 3D › 🖥️ Simulador de PC › Modo de ligação de cabos (Manual | Cinemático) + botão "▶ Ligar com animação" em 🔌 Conexões.
 *      ligarCinematico(): a câmera vai para trás do aparelho, o cabo-fantasma cresce de uma porta até a outra, o plugue encaixa, o cabo de verdade é
 *      criado (PCSim.conectar) e a câmera volta para o jogador.
 */
(function () {
  'use strict';
  const S = () => window.PCSim;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const toast = (m, t, d) => window.Utils && Utils.toast && Utils.toast(m, { type: t || 'ok', duration: d || 2200 });
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const lerpA = (a, b, t) => (window.Cam3DMath && Cam3DMath.lerpAngle ? Cam3DMath.lerpAngle(a, b, t) : a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t);
  const lerpPose = (A, B, t) => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, z: A.z + (B.z - A.z) * t, yaw: lerpA(A.yaw, B.yaw, t), pitch: A.pitch + (B.pitch - A.pitch) * t });
  /** yaw/pitch da câmera do app (cameraForward: x = -cos p·sin y, y = -sin p, z = cos p·cos y) para olhar de `p` na direção `d`. */
  const olhar = (p, alvo) => { const dx = alvo.x - p.x, dy = alvo.y - p.y, dz = alvo.z - p.z, L = Math.hypot(dx, dy, dz) || 1; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx / L, dz / L), pitch: Math.asin(Math.max(-1, Math.min(1, -dy / L))) }; };

  // ───────────────────────── scripts de fábrica (duplo clique no Modo Navegação) ─────────────────────────
  const CAB = (titulo, funcs) => ['/**', ' * ' + titulo, ' * Funções (chame de outros Scripts): ' + funcs, ' */', 'function Start() {}', 'function Update() {}', 'var _debounceAte = 0;'];
  const SCRIPTS = {
    monitor: CAB('MONITOR — DUPLO CLIQUE (Ver em 3D › Modo Navegação) abre a janelinha flutuante com "🖥️ Acessar o PC" e os botões de energia.', 'janela(), acessar(), ligar(), desligar(), estaLigado(), computador() → id do PC no cabo de vídeo, temImagem()').concat([
      'function aoClicarDuasVezes() { var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300; janela(); }',
      'function janela() { PCImersao.janelaMonitor(window.View3D, obj.id); }',
      'function acessar() { var pc = computador(); if (pc) PCImersao.entrar(window.View3D, pc, obj.id); }',
      'function estaLigado() { return PCSim.dadosMonitor(obj).ligado; }',
      'function ligar() { if (!estaLigado()) PCSim.alternarEnergia(obj.id); }',
      'function desligar() { if (estaLigado()) PCSim.alternarEnergia(obj.id); }',
      'function computador() { var f = PCSim.videoDoMonitor(map, obj)[0]; return f ? f.pc.id : null; }',
      'function temImagem() { var st = PCSim.estadoDe(map, obj); return !!(st && st.sinal); }', '']).join('\n'),
    notebook: CAB('NOTEBOOK — DUPLO CLIQUE (Modo Navegação) abre a janelinha flutuante ("🖥️ Acessar o PC", ⏻).', 'janela(), acessar(), ligar(), desligar(), estaLigado(), fase()').concat([
      'function aoClicarDuasVezes() { var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300; janela(); }',
      'function janela() { PCImersao.janelaMonitor(window.View3D, obj.id); }',
      'function acessar() { PCImersao.entrar(window.View3D, obj.id, obj.id); }',
      'function estaLigado() { return !!(obj.pc && obj.pc.ligado); }',
      'function ligar() { if (!estaLigado()) PCSim.alternarEnergia(obj.id); }',
      'function desligar() { if (estaLigado()) PCSim.alternarEnergia(obj.id); }',
      'function fase() { return (PCSim.rt[obj.id] || {}).fase || "desligado"; }', '']).join('\n'),
    desktop: CAB('PC (GABINETE) — DUPLO CLIQUE (Modo Navegação) aperta o botão POWER (liga/desliga).', 'ligar(), desligar(), alternar(), reiniciar(), fase(), checar() → checkSystemFunctionality, acessar()').concat([
      'function aoClicarDuasVezes() { var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300; alternar(); }',
      'function alternar() { var on = PCSim.alternarEnergia(obj.id); var st = PCSim.checkSystemFunctionality(map, obj); if (typeof Utils !== "undefined" && Utils.toast) Utils.toast((obj.nome || "PC") + (on ? (st.hasPower ? ": ligando…" : ": sem energia — " + (st.motivos[0] || "")) : ": desligado"), { duration: 1600 }); return on; }',
      'function ligar() { if (!(obj.pc && obj.pc.ligado)) alternar(); }',
      'function desligar() { if (obj.pc && obj.pc.ligado) alternar(); }',
      'function reiniciar() { PCSim.reiniciar(obj.id); }',
      'function fase() { return (PCSim.rt[obj.id] || {}).fase || "desligado"; }',
      'function checar() { return PCSim.checkSystemFunctionality(map, obj); }',
      'function acessar() { PCImersao.entrar(window.View3D, obj.id); }', '']).join('\n'),
    impressora: CAB('IMPRESSORA — DUPLO CLIQUE (Modo Navegação) abre a janelinha flutuante com "🖨️ Acessar a impressora" (painel de toque), ⏻ e o painel completo.', 'janela(), acessar(), painel(), ligar(), desligar(), status(), imprimir(titulo, texto), paginaDeTeste(), reporPapel(), removerAtolamento()').concat([
      'function aoClicarDuasVezes() { var agora = Date.now(); if (agora < _debounceAte) return; _debounceAte = agora + 300; janela(); }',
      'function janela() { PCImersao.janelaMonitor(window.View3D, obj.id); }',
      'function acessar() { PCImersao.entrarImpressora(window.View3D, obj.id); }',
      'function painel() { PrinterUI.abrirPainel(obj.id); }',
      'function ligar() { if (!PrinterEngine.dados(obj).ligado) PrinterEngine.alternarEnergia(obj.id); }',
      'function desligar() { if (PrinterEngine.dados(obj).ligado) PrinterEngine.alternarEnergia(obj.id); }',
      'function status() { return PrinterEngine.status(obj); }',
      'function imprimir(titulo, texto) { return PrinterEngine.enfileirar(obj.id, { titulo: titulo || "Script", texto: texto || "", origemNome: "script" }); }',
      'function paginaDeTeste() { return PrinterEngine.paginaDeTeste(obj.id); }',
      'function reporPapel() { PrinterEngine.reporPapel(obj.id); }',
      'function removerAtolamento() { PrinterEngine.removerAtolamento(obj.id); }', '']).join('\n'),
  };
  function scriptDe(o) { const cl = S() && S().classeDe(o.tipo); return cl === 'monitor' ? SCRIPTS.monitor : cl === 'notebook' ? SCRIPTS.notebook : cl === 'desktop' ? SCRIPTS.desktop : cl === 'impressora' ? SCRIPTS.impressora : null; }
  function garantirComponentes(o) {
    if (o && Array.isArray(o.components) && SCRIPTS.impressora && /^impressora_/.test(o.tipo || '')) {   // [156ª] script de fábrica antigo → novo (janelinha + Acessar a impressora)
      const sc = o.components.find((c) => c.type === 'Script' && typeof c.code === 'string' && c.code.indexOf('abre o painel da impressora.') >= 0);
      if (sc) { sc.code = SCRIPTS.impressora; return true; }
    }
    if (!o || (Array.isArray(o.components) && o.components.length)) return false;
    const code = scriptDe(o); if (!code) return false;
    const g = window.Utils && Utils.uid ? (p) => Utils.uid(p) : (p) => p + '_' + Math.random().toString(36).slice(2, 10), sid = g('comp'), tid = g('comp');
    o.components = [{ id: sid, type: 'Script', enabled: true, code }, { id: tid, type: 'EventTrigger', enabled: true, events: [{ event: 'onDoubleClick', actions: [{ targetComponentId: sid, method: 'aoClicarDuasVezes', args: [] }] }] }];
    return true;
  }
  function ganchoAddObject() {
    if (!window.Mapping || !Mapping.addObject || Mapping._pcImersao) return; Mapping._pcImersao = true;
    const ao = Mapping.addObject.bind(Mapping);
    Mapping.addObject = function (...a) { const o = ao(...a); try { garantirComponentes(o); } catch (e) { /* ignora */ } return o; };
  }
  ganchoAddObject(); document.addEventListener('DOMContentLoaded', ganchoAddObject);

  // ───────────────────────── geometria da tela (monitor / notebook) ─────────────────────────
  function telaInfo(view, id) {
    const eng = view && view._engine; if (!eng) return null;
    let rt = (eng._pcRuntime && eng._pcRuntime.get(id)) || (eng._impRT && eng._impRT.get(id)), m = rt && (rt.telaMesh || rt.lcdMesh);   // [156ª] impressora: visor
    /* [352ª] "O 'Acessar o PC' não abre a partir do projetor. Isto deve funcionar." — a "tela" do projetor é a imagem projetada (o quad na
       parede/tela de projeção, js/objecttypes/projetor-controle-350.js) */
    if (!m && window.ProjetorControle350 && ProjetorControle350.telas) { const tl = ProjetorControle350.telas.get(id); if (tl && tl.quad && tl.quad.parent && tl.eng === eng) { m = tl.quad; rt = { projetor: true, tl }; } }
    if (!m || !m.parent) return null;
    const T = eng.THREE; m.updateWorldMatrix(true, false);
    const gp = m.geometry.parameters || { width: 0.5, height: 0.3 }, c = new T.Vector3(); m.getWorldPosition(c);
    const n = new T.Vector3(0, 0, 1).transformDirection(m.matrixWorld).normalize();
    const cantos = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => new T.Vector3(sx * gp.width / 2, sy * gp.height / 2, 0).applyMatrix4(m.matrixWorld));
    const topo = rt.lcdMesh ? new T.Vector3().setFromMatrixPosition(m.matrixWorld).add(new T.Vector3(0, 0.08, 0)) : new T.Vector3(0, gp.height / 2 + 0.03, 0).applyMatrix4(m.matrixWorld);
    return { rt, c, n, w: gp.width, h: gp.height, cantos, topo, T, eng };
  }
  /** Distância livre (m) de (x,z) na direção (dx,dz) até a parede mais próxima do mapa (descontada meia espessura), até `max`. */
  /* [352ª] a tela pode estar simplificada (nível de detalhe, js/lod-objetos-351.js: sem a tela viva): detalha na hora e tenta de novo */
  function telaInfoDet(view, id) {
    let ti = telaInfo(view, id); if (ti) return ti;
    const L = window.LOD351, eng = view && view._engine, o = view && view._map && (view._map.objects || []).find((x) => x.id === id);
    if (L && L.LEVES && L.LEVES.has(id) && eng && o) { try { L.promover(id, 120, 'acessando'); L.LEVES.delete(id); eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } ti = telaInfo(view, id); }
    return ti;
  }
  function espacoLivre(map, x, z, dx, dz, max) {
    let best = max;
    (map.walls || []).forEach((w) => {
      const ex = w.x2 - w.x1, ez = w.y2 - w.y1, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return;
      const t = ((w.x1 - x) * ez - (w.y1 - z) * ex) / den, u = ((w.x1 - x) * dz - (w.y1 - z) * dx) / den;
      if (t > 0 && u >= -0.02 && u <= 1.02) { const L = Math.hypot(ex, ez) || 1, cos = Math.abs(dx * ez - dz * ex) / L; best = Math.min(best, t - ((w.espessura || 0.12) / 2) / Math.max(0.2, cos)); }
    });
    return Math.max(0, best);
  }
  function projetar(eng, v) {
    const cam = eng.camera3, cv = eng.canvas || (eng.renderer && eng.renderer.domElement); if (!cam || !cv) return null;
    const p = v.clone().project(cam), r = cv.getBoundingClientRect();
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, atras: p.z > 1, r };
  }

  // ───────────────────────── CSS ─────────────────────────
  const CSS = `#pcm-jan{position:fixed;width:236px;z-index:99880;background:rgba(22,25,31,.94);color:#e8eaed;border:1px solid #3a3f4a;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45);font:12.5px system-ui,sans-serif;padding:8px 9px;transition:opacity .25s;pointer-events:auto}
  #pcm-jan .t{font-weight:600;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} #pcm-jan .s{color:#aab3c2;font-size:11.5px;margin-bottom:6px}
  #pcm-jan .b{display:flex;gap:4px;flex-wrap:wrap} #pcm-jan button{flex:1 1 auto;padding:4px 6px;font-size:12px;border-radius:6px;border:1px solid #4a5160;background:#2a2f39;color:#e8eaed;cursor:pointer}
  #pcm-jan button.p{background:#2563eb;border-color:#2563eb} #pcm-jan button:disabled{opacity:.45;cursor:default} #pcm-jan .k{color:#8b93a3;font-size:10.5px;margin-top:5px}
  #pcm-jan:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(22,25,31,.94)}
  #pcm-scrim{position:fixed;inset:0;z-index:99900;background:transparent}
  #pcm-barra{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99920;display:flex;gap:6px;align-items:center;background:rgba(18,20,26,.92);color:#e8eaed;border:1px solid #3a3f4a;border-radius:10px;padding:5px 8px;font:12.5px system-ui,sans-serif;max-width:calc(100vw - 24px);flex-wrap:wrap}
  #pcm-barra button,#pcm-acoes button{padding:4px 9px;font-size:12px;border-radius:6px;border:1px solid #4a5160;background:#2a2f39;color:#e8eaed;cursor:pointer} #pcm-barra button.p,#pcm-acoes button.p{background:#2563eb;border-color:#2563eb}
  #pcm-tela{position:fixed;z-index:99910;overflow:hidden;background:transparent} #pcm-tela.imp{overflow:visible}
  #pcm-acoes{position:fixed;z-index:99920;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;transform:translateX(-50%);font:12.5px system-ui,sans-serif;color:#e8eaed}
  #pcm-acoes .m{background:rgba(18,20,26,.85);padding:4px 9px;border-radius:6px;border:1px solid #3a3f4a}
  #pcm-conf{position:fixed;inset:0;z-index:99960;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35);font:14px system-ui,sans-serif}
  #pcm-conf .c{background:#1c2028;color:#e8eaed;border:1px solid #3a3f4a;border-radius:12px;padding:16px 18px;box-shadow:0 18px 50px rgba(0,0,0,.6);min-width:280px;text-align:center}
  #pcm-conf .c b{display:block;font-size:16px;margin-bottom:12px} #pcm-conf button{padding:7px 16px;margin:0 4px;font-size:14px;border-radius:8px;border:1px solid #4a5160;background:#2a2f39;color:#e8eaed;cursor:pointer} #pcm-conf button.p{background:#2563eb;border-color:#2563eb}
  #pcm-conf .k{color:#8b93a3;font-size:11.5px;margin-top:10px}`;
  function garantirCss() { if (document.getElementById('pcm-css')) return; const st = document.createElement('style'); st.id = 'pcm-css'; st.textContent = CSS; document.head.appendChild(st); }

  const FASES_BOOT = ['post', 'bios', 'logo', 'menu', 'carregando', 'erroPost', 'semDisco', 'superaquecido', 'travado', 'semPost'];
  const SO_NOME = { win: 'Vitral OS', unix: 'Raiz OS', mac: 'Pomar OS' };
  const nomeSO = (pcId, so) => (window.PCSessao ? PCSessao.nomeSO(pcId, so) : SO_NOME[so] || so);   // [166ª] nome trocado pelo usuário

  const PCImersao = {
    ativa: false,        // true = a câmera do 3D está sob controle daqui (imersão ou animação de cabo): View3D._update pausa e o _loop usa pose()
    _im: null,           // imersão { view, pcId, telaId, de, para, t0, dur, fase:'indo'|'dentro'|'voltando' }
    _cine: null,         // animação de cabo
    _jan: null,          // janelinha do monitor { id, t0, perto, el }
    SCRIPTS, garantirComponentes,
    view3dAtiva() { const v = window.View3D; return !!(v && v._engine && v._engine._ready && v._container && v._container.offsetParent); },
    modoCabos() { return cfg().modoLigacaoCabos === 'cinematico' ? 'cinematico' : 'manual'; },
    /** Pose da câmera renderizada enquanto `ativa` (view3d._loop). */
    pose(view) {
      const agora = performance.now();
      if (this._cine) return this._poseCine(view, agora);
      const im = this._im; if (!im) { this.ativa = false; return view._camera; }
      if (im.fase === 'indo') { const t = ease((agora - im.t0) / im.dur); if (t >= 1) { im.fase = 'dentro'; this._montarOverlay(); } return lerpPose(im.de, im.para, t); }
      if (im.fase === 'voltando') { const t = ease((agora - im.t0) / im.dur); if (t >= 1) { this._im = null; this.ativa = false; return view._camera; } return lerpPose(im.para, view._camera, t); }
      return im.para;
    },

    // ───────────────────────── janelinha flutuante do monitor ─────────────────────────
    janelaMonitor(view, id) {
      view = view || window.View3D; if (!view || !view._engine) return;
      const map = view._map, o = S().obj(id, map); if (!o) return;
      if (cfg().janelaMonitor3D === false) { S().alternarEnergia(id); return; }
      garantirCss();
      let el = document.getElementById('pcm-jan'); if (!el) { el = document.createElement('div'); el.id = 'pcm-jan'; document.body.appendChild(el); el.addEventListener('mouseenter', () => { if (this._jan) this._jan.hover = true; }); el.addEventListener('mouseleave', () => { if (this._jan) this._jan.hover = false; }); }
      /* [366ª] monitor no nível de detalhe "leve" (longe): sem a tela viva a janelinha se fechava no mesmo instante — detalha antes */
      try { telaInfoDet(view, id); } catch (e) { /* ignora */ }
      this._jan = { id, view, t0: performance.now(), perto: performance.now(), el, hover: false, sig: '' };
      el.style.opacity = '1'; el.style.display = '';
      this._renderJanela(true); this._posJanela();
    },
    _pcDaTela(map, o) { const cl = S().classeDe(o.tipo); if (cl === 'notebook' || cl === 'desktop') return o; const f = S().videoDoMonitor(map, o); const st = S().estadoDe(map, o); const s = st && st.sinal && f.find((x) => x.pc.id === st.sinal.pcId); return (s || f[0] || {}).pc || null; },
    _renderJanela(forcar) {
      const j = this._jan; if (!j) return; const map = j.view._map, o = S().obj(j.id, map); if (!o) return this.fecharJanela();
      const cl = S().classeDe(o.tipo);
      if (cl === 'impressora') return this._renderJanelaImp(j, o, forcar);   // [156ª]
      const pc = this._pcDaTela(map, o), r = pc ? (S().rt[pc.id] || {}) : {}, st = S().estadoDe(map, o) || {};
      const linha = window.PCSimUI ? PCSimUI.linhaEstado(map, o) : '';
      const ligPC = !!(pc && pc.pc && pc.pc.ligado), ligMon = cl === 'monitor' ? S().dadosMonitor(o).ligado : null;
      const dg = cl === 'monitor' && window.PCVideo366 ? PCVideo366.diag(map, o) : null;   /* [366ª] por que está sem sinal + ação */
      const sig = [linha, ligPC, ligMon, r.fase, pc && pc.id, dg && dg.texto].join('|'); if (!forcar && sig === j.sig) return; j.sig = sig;
      j.el.innerHTML = `<div class="t">${cl === 'notebook' ? '💻' : '🖥️'} ${esc(o.nome || (cl === 'notebook' ? 'Notebook' : 'Monitor'))}</div>
        <div class="s">${esc(linha)}${pc && cl === 'monitor' ? '<br>PC: ' + esc(pc.nome || 'computador') + ' — ' + esc(r.fase && r.fase !== 'desligado' ? (r.fase === 'desktop' ? nomeSO(pc.id, r.so) || 'sistema' : r.fase) : 'desligado') : cl === 'monitor' ? '<br>Sem cabo de vídeo ligado num computador.' : ''}</div>
        <div class="b"><button class="p" data-a="acessar" ${pc ? '' : 'disabled'} title="Usar o computador como um de verdade (tecla F ou Enter)">🖥️ Acessar o PC</button>
        ${pc ? `<button data-a="pc" title="Botão POWER do computador">⏻ PC ${ligPC ? 'desligar' : 'ligar'}</button>` : ''}${cl === 'monitor' ? `<button data-a="mon" title="Botão do monitor">⏻ Monitor</button>` : ''}<button data-a="x" title="Fechar">✕</button></div>
        ${dg && pc && ligPC ? `<div class="s" style="color:#fbbf24;margin-top:4px">⚠️ ${esc(dg.texto)}</div><div class="b">${dg.acoes.map((x, i) => `<button class="p" data-a="dg${i}">${esc(x.rot)}</button>`).join('')}</div>` : ''}
        <div class="k">F / Enter: acessar · some sozinha quando a mira se afasta</div>`;
      j.el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); const a = b.getAttribute('data-a');
        if (a.indexOf('dg') === 0 && dg) { const ac = dg.acoes[+a.slice(2)]; if (ac) ac.fazer(); setTimeout(() => this._renderJanela(true), 120); return; }
        if (a === 'acessar') this._acessarDaJanela();
        else if (a === 'pc' && pc) { S().alternarEnergia(pc.id); setTimeout(() => this._renderJanela(true), 80); }
        else if (a === 'mon') { S().alternarEnergia(o.id); setTimeout(() => this._renderJanela(true), 80); }
        else if (a === 'x') this.fecharJanela();
      }));
    },
    /** [156ª] Janelinha da impressora: "🖨️ Acessar a impressora", ⏻, painel. */
    _renderJanelaImp(j, o, forcar) {
      const PE = window.PrinterEngine; if (!PE) return;
      const d = PE.dados(o), st = PE.status(o), sig = [st, d.ligado, d.papel, Math.round(d.toner)].join('|'); if (!forcar && sig === j.sig) return; j.sig = sig;
      const cor = { verde: '#22c55e', laranja: '#ff9800', vermelho: '#ff2a2a', off: '#666' }[PE.led(o)];
      j.el.innerHTML = `<div class="t">🖨️ ${esc(o.nome || PE.familia(o).rotulo)}</div><div class="s"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${cor};margin-right:5px"></span>${esc(st)} · papel ${d.papel} · ${esc(PE.familia(o).consumivel)} ${Math.round(d.toner)} %${d.conexao === 'usb' ? '' : '<br>IP ' + esc(d.ip)}</div>
        <div class="b"><button class="p" data-a="acessar" title="Usar o painel da impressora (tecla F ou Enter)">🖨️ Acessar a impressora</button><button data-a="pw">⏻ ${d.ligado ? 'Desligar' : 'Ligar'}</button><button data-a="painel" title="Painel completo">🛠️</button><button data-a="x" title="Fechar">✕</button></div>
        <div class="k">F / Enter: acessar · some sozinha quando a mira se afasta</div>`;
      j.el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); const a = b.getAttribute('data-a');
        if (a === 'acessar') this._acessarDaJanela(); else if (a === 'pw') { PE.alternarEnergia(o.id); setTimeout(() => this._renderJanela(true), 80); }
        else if (a === 'painel' && window.PrinterUI) { this.fecharJanela(); PrinterUI.abrirPainel(o.id); } else if (a === 'x') this.fecharJanela();
      }));
    },
    _acessarDaJanela() {
      const j = this._jan; if (!j) return; const map = j.view._map, o = S().obj(j.id, map); if (!o) return;
      if (S().classeDe(o.tipo) === 'impressora') { this.fecharJanela(); this.entrarImpressora(j.view, o.id); return; }
      const pc = this._pcDaTela(map, o); this.fecharJanela(); if (pc) this.entrar(j.view, pc.id, o.id);
    },
    fecharJanela() { const el = document.getElementById('pcm-jan'); if (el) el.remove(); this._jan = null; },
    _posJanela() {
      const j = this._jan; if (!j) return; let ti = telaInfo(j.view, j.id); if (!ti && !j.det366) { j.det366 = true; ti = telaInfoDet(j.view, j.id); } if (!ti) return this.fecharJanela();
      const p = projetar(ti.eng, ti.topo); if (!p) return;
      const el = j.el, w = 236, h = el.offsetHeight || 110;
      if (p.atras) { el.style.visibility = 'hidden'; return; } el.style.visibility = '';
      el.style.left = Math.round(Math.max(4, Math.min(window.innerWidth - w - 4, p.x - w / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(window.innerHeight - h - 4, p.y - h - 12))) + 'px';
      // "perto": mira (centro da tela, com pointer lock) ou cursor real a ≤ 140 px da janelinha
      const mira = !!document.pointerLockElement || !this._mouse, mx = mira ? p.r.left + p.r.width / 2 : this._mouse.x, my = mira ? p.r.top + p.r.height / 2 : this._mouse.y;
      const bx = Math.max(parseFloat(el.style.left), Math.min(mx, parseFloat(el.style.left) + w)), by = Math.max(parseFloat(el.style.top), Math.min(my, parseFloat(el.style.top) + h + 40));
      if (j.hover || Math.hypot(mx - bx, my - by) <= 140) j.perto = performance.now();
    },
    _tickJanela(agora) {
      const j = this._jan; if (!j) return;
      if (this.ativa) { j.el.style.display = 'none'; return; } j.el.style.display = '';
      this._posJanela(); if (!this._jan) return;
      this._renderJanela(false);
      const fim = Math.max(j.t0 + 5000, j.perto + 900), fade = 1500;
      if (agora > fim + fade) return this.fecharJanela();
      j.el.style.opacity = agora > fim ? String(Math.max(0, 1 - (agora - fim) / fade)) : '1';
    },

    // ───────────────────────── imersão: "Acessar o PC" / "Acessar a impressora" ─────────────────────────
    /** [352ª] pedido: "quando o gabinete tiver mais de uma tela ou projetor ligado a ele, na sistemática do 'acessar pc' deve ser possivel
     *  selecionar entre as múltiplas saídas de vídeo." — monitores e projetores com cabo de vídeo vindo deste PC:
     *  [{ id, tipo:'monitor'|'projetor', nome, porta, imagem (mostrando este PC agora) }] */
    saidasDoPC(map, pcId) {
      const out = []; if (!map) return out;
      (map.objects || []).forEach((m) => {
        if (S().classeDe(m.tipo) === 'monitor') { const f = S().videoDoMonitor(map, m).find((x) => x.pc.id === pcId); if (!f) return; const st = S().estadoDe(map, m) || {}; out.push({ id: m.id, tipo: 'monitor', nome: m.nome || 'Monitor', porta: (f.porta || {}).rotulo || '', imagem: !!(st.sinal && st.sinal.pcId === pcId) }); }
        else if (m.tipo === 'projetor') { const C = S().cabosDe(map, m.id).filter((c) => ['hdmi', 'vga', 'dp', 'usbc', 'dvi'].indexOf(c.tipo) >= 0 && (c.a.obj === pcId || c.b.obj === pcId)); if (!C.length) return; let im = false; try { const sn = window.ProjetorControle350 && ProjetorControle350.sinalDe(m); im = !!(sn && sn.info && sn.pc && sn.pc.id === pcId); } catch (e) { /* ignora */ } out.push({ id: m.id, tipo: 'projetor', nome: m.nome || 'Projetor', porta: C[0].tipo.toUpperCase(), imagem: im }); }
      });
      return out;
    },
    /** [352ª] troca a saída de vídeo durante o acesso: a câmera vai da tela atual até a outra (monitor ↔ projeção) */
    trocarSaida(novoId) {
      const im = this._im; if (!im || im.tipo !== 'pc' || im.fase === 'voltando' || novoId === im.telaId) return false;
      const view = im.view, ti = telaInfoDet(view, novoId);
      if (!ti) { const o2 = S().obj(novoId, view._map); toast(o2 && o2.tipo === 'projetor' ? 'Projetor desligado ou sem energia: ligue-o para acessar pela projeção.' : 'Essa tela não está no 3D agora.', 'error', 3000); this._renderBarra(); return false; }
      const cam = ti.eng.camera3, fov = (cam && cam.fov ? cam.fov : 60) * Math.PI / 180, asp = cam && cam.aspect ? cam.aspect : 16 / 9;
      const d = Math.max(ti.h / (2 * Math.tan(fov / 2)) / 0.82, ti.w / (2 * Math.tan(fov / 2) * asp) / 0.9, 0.16), pos = { x: ti.c.x + ti.n.x * d, y: ti.c.y + ti.n.y * d, z: ti.c.z + ti.n.z * d };
      if (this._os) { if (this._os._sessao && window.PCSessao) PCSessao.estacionar(im.pcId); else { try { this._os.destruir(); } catch (e) { /* ignora */ } } this._os = null; }
      ['pcm-tela', 'pcm-acoes'].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
      const atual = im.fase === 'indo' ? lerpPose(im.de, im.para, ease((performance.now() - im.t0) / im.dur)) : im.para;
      im.de = { x: atual.x, y: atual.y, z: atual.z, yaw: atual.yaw, pitch: atual.pitch }; im.para = olhar(pos, ti.c); im.telaId = novoId; im.t0 = performance.now(); im.dur = 900; im.fase = 'indo'; im.sigFase = '';
      this._renderBarra(); return true;
    },
    /** Entra no computador `pcId` pela tela `telaId` (monitor ligado nele por cabo de vídeo, ou o próprio notebook). */
    entrar(view, pcId, telaId) {
      view = view || window.View3D; if (!view || !view._engine || !view._engine._ready) { toast('Abra o Ver em 3D para acessar o computador.', 'error'); return false; }
      const map = view._map, pc = S().obj(pcId, map); if (!pc) return false;
      if (!telaId) {
        if (S().classeDe(pc.tipo) === 'notebook') telaId = pc.id;
        else { const L = this.saidasDoPC(map, pcId); const ok = L.find((x) => x.imagem && telaInfoDet(view, x.id)) || L.find((x) => telaInfoDet(view, x.id)) || L[0]; telaId = (ok || {}).id; }   /* [352ª] monitor ou projetor */
      }
      const ti = telaId && telaInfoDet(view, telaId);
      if (!ti) { const o2 = telaId && S().obj(telaId, map); toast(o2 && o2.tipo === 'projetor' ? 'O projetor ligado neste computador está desligado (ou sem energia): ligue-o (E no projetor ou no controle remoto) para acessar pela projeção.' : 'Nenhum monitor ou projetor ligado a este computador por cabo de vídeo (HDMI/DisplayPort/VGA).', 'error', 3600); return false; }
      // distância para a tela ocupar ~82 % da altura (ou 90 % da largura) da vista
      const cam = ti.eng.camera3, fov = (cam && cam.fov ? cam.fov : 60) * Math.PI / 180, asp = cam && cam.aspect ? cam.aspect : 16 / 9;
      const d = Math.max(ti.h / (2 * Math.tan(fov / 2)) / 0.82, ti.w / (2 * Math.tan(fov / 2) * asp) / 0.9, 0.16);
      return this._iniciar(view, { tipo: 'pc', pcId, telaId, ti, d });
    },
    /** [156ª] "Acessar a impressora": a câmera vai até o visor e o painel de toque (firmware) abre grande na tela. */
    entrarImpressora(view, impId) {
      view = view || window.View3D; if (!view || !view._engine || !view._engine._ready) { toast('Abra o Ver em 3D para acessar a impressora.', 'error'); return false; }
      const ti = telaInfo(view, impId); if (!ti) { toast('Impressora sem visor no 3D.', 'error'); return false; }
      return this._iniciar(view, { tipo: 'impressora', pcId: impId, telaId: impId, ti, d: 0.42 });
    },
    _iniciar(view, cfg0) {
      if (this._cine || (this._im && this._im.fase !== 'voltando')) return false;
      this.fecharJanela();
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
      const ti = cfg0.ti, d = cfg0.d, pos = { x: ti.c.x + ti.n.x * d, y: ti.c.y + ti.n.y * d, z: ti.c.z + ti.n.z * d };
      const de = view._v3dRenderPose ? Object.assign({}, view._v3dRenderPose) : Object.assign({}, view._camera);
      this._im = { view, tipo: cfg0.tipo, pcId: cfg0.pcId, telaId: cfg0.telaId, de: { x: de.x, y: de.y, z: de.z, yaw: de.yaw, pitch: de.pitch }, para: olhar(pos, ti.c), t0: performance.now(), dur: 900, fase: 'indo' };
      this.ativa = true; garantirCss();
      // película que segura os cliques (sem pointer lock, sem andar) + barra de cima (sempre visível: ⏏ Sair)
      let sc = document.getElementById('pcm-scrim'); if (!sc) { sc = document.createElement('div'); sc.id = 'pcm-scrim'; document.body.appendChild(sc); ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach((ev) => sc.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); })); sc.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false }); }
      let bar = document.getElementById('pcm-barra'); if (!bar) { bar = document.createElement('div'); bar.id = 'pcm-barra'; document.body.appendChild(bar); ['mousedown', 'click'].forEach((ev) => bar.addEventListener(ev, (e) => e.stopPropagation())); }
      this._renderBarra();
      return true;
    },
    /** Esc durante o acesso: pergunta se quer sair (pedido: "Ao pressionar esc, deve surgir um botão perguntando se deseja sair do acesso ao pc"). */
    confirmarSair() {
      const im = this._im; if (!im || im.fase === 'voltando') return;
      let el = document.getElementById('pcm-conf'); if (el) { el.remove(); return; }   // Esc de novo = continuar
      garantirCss(); el = document.createElement('div'); el.id = 'pcm-conf';
      el.innerHTML = `<div class="c"><b>${im.tipo === 'impressora' ? 'Deseja sair do acesso à impressora?' : 'Deseja sair do acesso ao PC?'}</b><button class="p" data-c="sair">⏏ Sair</button><button data-c="ficar">Continuar</button><div class="k">Enter = sair · Esc = continuar</div></div>`;
      document.body.appendChild(el);
      ['mousedown', 'click'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      el.querySelector('[data-c="sair"]').onclick = () => { el.remove(); this.sair(); };
      el.querySelector('[data-c="ficar"]').onclick = () => el.remove();
      el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
      setTimeout(() => { const b = el.querySelector('[data-c="sair"]'); if (b) b.focus(); }, 0);
    },
    sair() {
      const im = this._im; if (!im || im.fase === 'voltando') return;
      if (this._os) { if (this._os._sessao && window.PCSessao) PCSessao.estacionar(im.pcId); else { try { this._os.destruir(); } catch (e) { /* ignora */ } } this._os = null; }   // [166ª] a tela continua viva
      ['pcm-tela', 'pcm-acoes', 'pcm-barra', 'pcm-scrim', 'pcm-conf'].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
      if (im.fase === 'indo') { const t = ease((performance.now() - im.t0) / im.dur); im.para = lerpPose(im.de, im.para, t); }
      im.fase = 'voltando'; im.t0 = performance.now(); im.dur = 700;
    },
    _renderBarra() {
      const bar = document.getElementById('pcm-barra'), im = this._im; if (!bar || !im) return;
      const map = im.view._map;
      if (im.tipo === 'impressora') {
        const o = S().obj(im.pcId, map), PE = window.PrinterEngine;
        bar.innerHTML = `<b>🖨️ ${esc((o && o.nome) || 'Impressora')}</b><span style="color:#aab3c2">${esc(o && PE ? PE.status(o) : '')}</span><button data-b="painel" title="Painel completo (papel, toner, IP, filas)">🛠️ Painel</button><button data-b="web" title="Página web da impressora">🌐 Página web</button><button class="p" data-b="sair" title="Volta para o Ver em 3D (Esc)">⏏ Sair (Esc)</button>`;
      } else {
        const pc = S().obj(im.pcId, map), r = S().rt[im.pcId] || {};
        bar.innerHTML = `<b>🖥️ ${esc((pc && pc.nome) || 'Computador')}</b><span style="color:#aab3c2">${esc(r.fase && r.fase !== 'desligado' ? (r.fase === 'desktop' ? nomeSO(im.pcId, r.so) || '' : r.fase) : 'desligado')}</span>
          <button data-b="pw">⏻ ${pc && pc.pc && pc.pc.ligado ? 'Desligar' : 'Ligar'}</button><button data-b="rs" ${r.fase && r.fase !== 'desligado' ? '' : 'disabled'}>↻ Reiniciar</button><button class="p" data-b="sair" title="Volta para o Ver em 3D (Esc)">⏏ Sair (Esc)</button>`;
        /* [352ª] várias telas/projetores neste PC: escolha da saída de vídeo */
        const SD = pc && S().classeDe(pc.tipo) !== 'notebook' ? this.saidasDoPC(map, im.pcId) : [];
        if (SD.length > 1) { const sl = document.createElement('label'); sl.title = 'Saídas de vídeo deste computador (monitores e projetores com cabo): a câmera vai até a escolhida'; sl.style.cssText = 'display:flex;gap:4px;align-items:center'; sl.innerHTML = '🖵 Saída <select data-b="saida" style="font-size:12px;border-radius:6px;background:#2a2f39;color:#e8eaed;border:1px solid #4a5160;padding:2px 4px">' + SD.map((x) => `<option value="${esc(x.id)}"${x.id === im.telaId ? ' selected' : ''}>${x.tipo === 'projetor' ? '📽️' : '🖥️'} ${esc(x.nome)}${x.porta ? ' (' + esc(x.porta) + ')' : ''}${x.imagem ? '' : ' — sem imagem'}</option>`).join('') + '</select>'; bar.insertBefore(sl, bar.querySelector('[data-b="sair"]')); const se = sl.querySelector('select'); se.addEventListener('change', () => this.trocarSaida(se.value)); ['mousedown', 'click', 'keydown'].forEach((ev) => se.addEventListener(ev, (e) => e.stopPropagation())); }
      }
      bar.querySelectorAll('button[data-b]').forEach((b) => b.addEventListener('click', () => {
        const k = b.getAttribute('data-b');
        if (k === 'sair') this.sair(); else if (k === 'pw') { S().alternarEnergia(im.pcId); setTimeout(() => this._renderBarra(), 80); } else if (k === 'rs') S().reiniciar(im.pcId);
        else if (k === 'painel' && window.PrinterUI) PrinterUI.abrirPainel(im.pcId); else if (k === 'web' && window.PrinterUI) PrinterUI.abrirEws(im.pcId);
      }));
    },
    _montarOverlay() {
      const im = this._im; if (!im) return;
      let tela = document.getElementById('pcm-tela'); if (!tela) {
        tela = document.createElement('div'); tela.id = 'pcm-tela'; document.body.appendChild(tela);
        // as teclas digitadas no sistema simulado param aqui (não chegam ao 3D: WASD, E, L…); o Esc sobe para a pergunta de saída
        tela.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
        tela.addEventListener('keyup', (e) => e.stopPropagation());
        ['mousedown', 'click', 'dblclick', 'wheel', 'contextmenu'].forEach((ev) => tela.addEventListener(ev, (e) => e.stopPropagation()));
      }
      tela.classList.toggle('imp', im.tipo === 'impressora');
      let ac = document.getElementById('pcm-acoes'); if (!ac) { ac = document.createElement('div'); ac.id = 'pcm-acoes'; document.body.appendChild(ac); ['mousedown', 'click'].forEach((ev) => ac.addEventListener(ev, (e) => e.stopPropagation())); }
      im.sigFase = ''; this._tickOverlay();
    },
    /** Por quadro (dentro): acompanha o retângulo projetado da tela; troca entre o sistema simulado e os botões do boot conforme a fase. */
    _tickOverlay() {
      const im = this._im; if (!im || im.fase !== 'dentro') return;
      const tela = document.getElementById('pcm-tela'), ac = document.getElementById('pcm-acoes'); if (!tela || !ac) return;
      const ti = telaInfo(im.view, im.telaId); if (!ti) { this.sair(); return; }
      const ps = ti.cantos.map((v) => projetar(ti.eng, v)).filter(Boolean); if (ps.length < 4) return;
      const x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x)), y0 = Math.min(...ps.map((p) => p.y)), y1 = Math.max(...ps.map((p) => p.y));
      if (im.tipo === 'impressora') {
        // painel de toque grande, "saindo" do visor (centro no visor, limitado à janela)
        const W = Math.min(window.innerWidth - 24, 860), Hh = Math.round(W * 420 / 800), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const L = Math.max(12, Math.min(window.innerWidth - W - 12, cx - W / 2)), T = Math.max(56, Math.min(window.innerHeight - Hh - 12, cy - Hh / 2));
        Object.assign(tela.style, { left: Math.round(L) + 'px', top: Math.round(T) + 'px', width: W + 'px', height: Hh + 'px', pointerEvents: 'auto' });
        if (!this._os && window.PrinterFirmware && PrinterFirmware.montarPainel) { this._os = PrinterFirmware.montarPainel(tela, im.pcId); this._os.tipo = 'impressora'; }
        if (this._os) this._os.ajustar(W, Hh);
        ac.innerHTML = ''; if (!im._b || performance.now() - im._b > 1000) { im._b = performance.now(); this._renderBarra(); }
        return;
      }
      Object.assign(tela.style, { left: Math.round(x0) + 'px', top: Math.round(y0) + 'px', width: Math.round(x1 - x0) + 'px', height: Math.round(y1 - y0) + 'px' });
      ac.style.left = Math.round((x0 + x1) / 2) + 'px'; ac.style.top = Math.round(Math.min(window.innerHeight - 44, y1 + 8)) + 'px';
      const map = im.view._map, pc = S().obj(im.pcId, map), r = S().rt[im.pcId] || {}, mon = S().obj(im.telaId, map), clM = mon && S().classeDe(mon.tipo);
      let st = clM === 'monitor' ? (S().estadoDe(map, mon) || {}) : null, temImg = clM !== 'monitor' || !!(st.sinal && st.sinal.pcId === im.pcId);
      if (mon && mon.tipo === 'projetor') { let sn = null; try { sn = window.ProjetorControle350 && ProjetorControle350.sinalDe(mon); } catch (e) { sn = null; } st = { energizado: !!(window.Projetor && Projetor.dados(mon).ligado) }; temImg = !!(sn && sn.info && sn.pc && sn.pc.id === im.pcId); }   /* [352ª] pela projeção */
      const fase = r.fase || 'desligado', modo = !temImg ? (st && !st.energizado ? 'monOff' : 'semSinal') : fase === 'desktop' ? 'desktop:' + r.so + ':' + (window.PCSessao ? PCSessao._boot[im.pcId] || 0 : (r.t0 | 0)) : fase;
      // [166ª] boot desenhado em HTML (nítido) e atualizado a cada quadro (contagem, linhas do POST, barra)
      if (modo === im.sigFase && window.PCSessao && temImg && FASES_BOOT.indexOf(fase) >= 0) { const inter = PCSessao.telaBoot(tela, im.pcId, fase); tela.style.pointerEvents = inter ? 'auto' : 'none'; }
      if (this._os && this._os.ajustar) this._os.ajustar(x1 - x0, y1 - y0);
      if (modo === im.sigFase) return; im.sigFase = modo;
      this._renderBarra();
      if (this._os) { if (this._os._sessao && window.PCSessao) PCSessao.estacionar(im.pcId); else { try { this._os.destruir(); } catch (e) { /* ignora */ } } this._os = null; }
      tela.innerHTML = ''; ac.innerHTML = '';
      if (modo.indexOf('desktop:') === 0 && window.PCSessao) {   // [166ª] a tela viva do PC (a mesma que aparece no monitor do 3D e que fica como foi deixada)
        const inst = PCSessao.anexar(im.pcId, tela, x1 - x0, y1 - y0); if (inst) { this._os = { _sessao: true, ajustar: (w, h) => inst.ajustar(w, h), destruir() {}, fecharMenu: () => inst.fecharMenu() }; tela.style.pointerEvents = 'auto'; return; }
      }
      if (modo.indexOf('desktop:') === 0) {
        // [156ª] o sistema é montado AQUI (Shadow DOM), sem <iframe>: no file:/// o iframe ficava isolado do app → tela preta e Esc preso
        const host = document.createElement('div'); host.style.cssText = 'position:absolute;inset:0'; tela.appendChild(host);
        if (window.OSComum && OSComum.montar) { this._os = OSComum.montar(host, im.pcId, r.so || 'win', (x1 - x0) / Math.max(1, y1 - y0)); this._os.ajustar(x1 - x0, y1 - y0); }
        else host.innerHTML = '<div style="color:#fff;padding:20px;font:14px system-ui">Sistema simulado indisponível.</div>';
        tela.style.pointerEvents = 'auto';
        return;
      }
      tela.style.pointerEvents = 'none';
      if (window.PCSessao && temImg && FASES_BOOT.indexOf(fase) >= 0) { const inter = PCSessao.telaBoot(tela, im.pcId, fase); tela.style.pointerEvents = inter ? 'auto' : 'none'; }
      const B = (rot, fn, p) => { const b = document.createElement('button'); b.textContent = rot; if (p) b.className = 'p'; b.onclick = fn; ac.appendChild(b); };
      const M = (t) => { const s = document.createElement('span'); s.className = 'm'; s.textContent = t; ac.appendChild(s); };
      if (modo === 'monOff' && mon && mon.tipo === 'projetor') { M('Projetor desligado ou sem energia.'); B('⏻ Ligar o projetor', () => window.ProjetorControle350 && ProjetorControle350.tecla(mon, 'power'), true); }
      else if (modo === 'semSinal' && mon && mon.tipo === 'projetor') { M('O projetor está noutra entrada (ou o cabo está numa saída inativa): aperte FONTE.'); B('FONTE (trocar a entrada)', () => window.ProjetorControle350 && ProjetorControle350.tecla(mon, 'fonte'), true); }
      else if (modo === 'monOff') { M('Monitor desligado ou sem energia.'); B('⏻ Ligar o monitor', () => S().alternarEnergia(im.telaId), true); }
      else if (fase === 'desligado') { M(temImg ? 'Computador desligado.' : 'Monitor sem sinal: computador desligado ou cabo de vídeo numa saída inativa.'); if (!(pc && pc.pc && pc.pc.ligado)) B('⏻ Ligar o computador', () => S().alternarEnergia(im.pcId), true); else M('Botão ligado, mas sem energia: ' + (((S().checkSystemFunctionality(map, pc) || {}).motivos || [])[0] || 'verifique o cabo de força')); }
      else if (modo === 'semSinal') { const dg = mon && window.PCVideo366 ? PCVideo366.diag(map, mon) : null; M(dg ? dg.texto : 'Sem sinal: confira o cabo de vídeo (saída da placa de vídeo ou da placa-mãe com vídeo integrado).'); if (dg) dg.acoes.forEach((x) => B(x.rot, () => { x.fazer(); im.sigFase = ''; }, true)); }   /* [366ª] */
      else if (fase === 'menu') { M(window.PCSessao ? 'Escolha o sistema na tela (↑ ↓ Enter) ou em ⚙ Gerenciar sistemas.' : 'Escolha o sistema:'); if (!window.PCSessao) ['win', 'unix', 'mac'].forEach((so) => B(SO_NOME[so], () => S().escolherSO(im.pcId, so), so === r.so)); }
      else if (fase === 'travado' || fase === 'erroPost' || fase === 'semPost' || fase === 'semDisco' || fase === 'superaquecido') { M('O computador parou (' + fase + ').'); B('↻ Reiniciar', () => S().reiniciar(im.pcId), true); if (window.BiosPC377 && fase !== 'travado' && fase !== 'semPost') B('⚙️ Entrar na BIOS', () => BiosPC377.entrar(im.pcId)); B('⏻ Desligar', () => S().alternarEnergia(im.pcId)); }
      else if (window.BiosPC377 && BiosPC377.acoes(im.pcId, fase, B, M, ac)) { /* [377ª] botões da BIOS embaixo da tela */ }
      else M('Iniciando… (' + fase + ')');
      B('⏏ Sair', () => this.sair());
    },

    // ───────────────────────── ligação cinemática de cabos ─────────────────────────
    /** a/b = { obj, porta }. A câmera vai para trás do aparelho, o cabo cresce de `a` até `b`, encaixa e a câmera volta. `fim()` ao terminar. */
    ligarCinematico(view, a, b, fim) {
      view = view || window.View3D; const map = view && view._map; if (!this.view3dAtiva() || !map) { const r = S().conectar(a, b); if (!r.ok) toast(r.motivo, 'error'); if (fim) fim(r); return r; }
      const motivo = S().validarCabo(map, a, b); if (motivo) { toast(motivo, 'error', 3000); if (fim) fim({ ok: false, motivo }); return { ok: false, motivo }; }
      if (this._cine || this._im) return { ok: false, motivo: 'Outra animação em andamento.' };
      const oa = S().obj(a.obj, map), ob = S().obj(b.obj, map);
      // a câmera fica atrás do COMPUTADOR (ou do aparelho que não é tomada/periférico): o plugue chega nele
      const hostB = !!S().HOSTS[S().classeDe(ob.tipo)], hostA = !!S().HOSTS[S().classeDe(oa.tipo)];
      let ini = a, alvo = b; if (hostA && !hostB) { ini = b; alvo = a; } else if (!hostA && !hostB && S().classeDe(ob.tipo) === 'tomada') { ini = b; alvo = a; }
      const oi = S().obj(ini.obj, map), ot = S().obj(alvo.obj, map), A = S().posPorta(map, oi, ini.porta), B = S().posPorta(map, ot, alvo.porta), tipo = (A.porta || {}).tipo || 'usb';
      const eng = view._engine, T = eng.THREE, K = S().CONECTORES[tipo] || { cor: 0x222222, raio: 0.003 };
      // curva: sai pela normal de cada porta e "barriga" para baixo (cabo pendurado)
      const nA = new T.Vector3(A.nx || 0, A.ny || 0, A.nz || 0), nB = new T.Vector3(B.nx || 0, B.ny || 0, B.nz || 0);
      const pA = new T.Vector3(A.x, A.y, A.z), pB = new T.Vector3(B.x, B.y, B.z), dist = pA.distanceTo(pB), folga = Math.min(0.5, 0.08 + dist * 0.25);
      const c1 = pA.clone().addScaledVector(nA, 0.06 + dist * 0.15), c2 = pB.clone().addScaledVector(nB, 0.06 + dist * 0.15), meio = c1.clone().lerp(c2, 0.5); meio.y = Math.min(meio.y, Math.min(pA.y, pB.y)) - folga;
      const curva = new T.CatmullRomCurve3([pA, pA.clone().addScaledVector(nA, 0.03), c1, meio, c2, pB.clone().addScaledVector(nB, 0.05), pB.clone().addScaledVector(nB, 0.012)]);
      const mat = new T.MeshLambertMaterial({ color: K.cor, emissive: 0x112233 }), grupo = new T.Group(); eng.scene.add(grupo);
      const plugue = new T.Mesh(new T.BoxGeometry(K.raio * 4.2, K.raio * 3.2, 0.022), new T.MeshLambertMaterial({ color: tipo === 'ac' ? 0x1b1b1b : tipo === 'rj45' ? 0xbfe3ff : 0x30343a, emissive: 0x111111 })); grupo.add(plugue);
      const anel = new T.Mesh(new T.RingGeometry(0.008, 0.014, 24), new T.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0, side: T.DoubleSide, depthTest: false })); anel.position.copy(pB).addScaledVector(nB, 0.002); anel.lookAt(pB.clone().add(nB)); grupo.add(anel);
      // câmera: atrás do aparelho-alvo, olhando a porta (afastada pela normal da porta, um pouco acima e de lado)
      // espaço livre atrás do aparelho até a parede (PC encostado na parede: a câmera sobe e olha de cima, sem atravessar a parede)
      const nH = new T.Vector3(nB.x, 0, nB.z); if (nH.lengthSq() < 1e-6) nH.set(0, 0, 1); nH.normalize();
      const livre = espacoLivre(map, pB.x, pB.z, nH.x, nH.z, 1.2), dCam = Math.max(0.08, Math.min(0.55 + dist * 0.12, livre - 0.12));
      const lado = new T.Vector3(-nH.z, 0, nH.x), posCam = pB.clone().addScaledVector(nH, dCam).addScaledVector(lado, 0.18).add(new T.Vector3(0, 0.22 + Math.max(0, 0.45 - dCam) * 1.1, 0));
      const de = view._v3dRenderPose ? Object.assign({}, view._v3dRenderPose) : Object.assign({}, view._camera);
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
      this.fecharJanela();
      this._cine = { view, a, b, fim, eng, T, grupo, mat, plugue, anel, curva, pB, nB, posCam, de: { x: de.x, y: de.y, z: de.z, yaw: de.yaw, pitch: de.pitch }, t0: performance.now(), D: [900, 1700, 550, 850], tubo: null, feito: false, prog: -1 };
      this.ativa = true;
      return { ok: true, animando: true };
    },
    _poseCine(view, agora) {
      const c = this._cine, T = c.T, D = c.D, t = agora - c.t0, f1 = D[0], f2 = f1 + D[1], f3 = f2 + D[2], f4 = f3 + D[3];
      const pCam = { x: c.posCam.x, y: c.posCam.y, z: c.posCam.z };
      // ponto que a câmera olha: acompanha a ponta do cabo crescendo e termina na porta
      const g = Math.max(0, Math.min(1, (t - f1) / D[1])), ponta = c.curva.getPointAt(Math.max(0.001, g));
      const foco = c.pB.clone().lerp(ponta, t < f2 ? 0.45 : 0);
      const alvoPose = olhar(pCam, foco);
      if (g !== c.prog && g > 0) { c.prog = g; this._crescerCabo(c, g); }
      if (t >= f2 && t < f3) { const k = ease((t - f2) / D[2]); c.plugue.position.copy(c.pB).addScaledVector(c.nB, 0.012 * (1 - k) + 0.004); c.anel.material.opacity = Math.sin(k * Math.PI) * 0.9; }
      if (t >= f3 && !c.feito) { c.feito = true; const r = S().conectar(c.a, c.b); if (!r.ok) toast(r.motivo, 'error'); c.r = r; c.eng.scene.remove(c.grupo); c.grupo.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }
      if (t < f1) return lerpPose(c.de, alvoPose, ease(t / f1));
      if (t < f3) return alvoPose;
      if (t < f4) return lerpPose(alvoPose, view._camera, ease((t - f3) / D[3]));
      const fim = c.fim, r = c.r; this._cine = null; this.ativa = !!this._im; if (fim) try { fim(r); } catch (e) { /* ignora */ }
      return view._camera;
    },
    _crescerCabo(c, g) {
      const T = c.T, n = Math.max(2, Math.round(40 * g)), pts = []; for (let i = 0; i <= n; i++) pts.push(c.curva.getPointAt((i / n) * g));
      if (c.tubo) { c.grupo.remove(c.tubo); c.tubo.geometry.dispose(); }
      const K = S().CONECTORES[(S().portas(S().obj(c.a.obj, c.view._map)).find((p) => p.id === c.a.porta) || {}).tipo] || { raio: 0.003 };
      c.tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, K.raio, 8, false), c.mat); c.grupo.add(c.tubo);
      const p = pts[pts.length - 1], q = pts[Math.max(0, pts.length - 2)]; c.plugue.position.copy(p); c.plugue.lookAt(p.clone().add(p.clone().sub(q).normalize()));
    },

    // ───────────────────────── por quadro (PCSim3D.tick) ─────────────────────────
    tick(view, t) {
      const agora = performance.now();
      if (agora - (this._tMig || 0) > 2000) { this._tMig = agora; try { const vistos353 = this._vistos353 || (this._vistos353 = new WeakSet()); (view._map.objects || []).forEach((o) => { if (vistos353.has(o)) return; vistos353.add(o); /* [353ª] cada objeto só é conferido uma vez (antes: os 20 mil a cada 2 s) */ if (S().classeDe(o.tipo) && garantirComponentes(o)) { const o2 = window.MapView && MapView._map && (MapView._map.objects || []).find((x) => x.id === o.id); if (o2 && o2 !== o) { if (!(o2.components && o2.components.length)) o2.components = JSON.parse(JSON.stringify(o.components)); else garantirComponentes(o2); } } }); } catch (e) { /* ignora */ } }
      this._tickJanela(agora);
      if (this._im && this._im.fase === 'dentro') this._tickOverlay();
    },
  };
  window.PCImersao = PCImersao;

  // teclas ([156ª]): F/Enter com a janelinha aberta = Acessar; Esc no acesso = pergunta "Deseja sair?"; o que for digitado no sistema simulado
  // (Shadow DOM em #pcm-tela) chega nele e para ali (ver _montarOverlay); fora do sistema, nada vaza para o 3D enquanto a câmera está aqui.
  window.addEventListener('keydown', (e) => {
    const cam = e.composedPath ? e.composedPath() : [e.target], real = cam[0] || e.target;
    const campo = real && (real.tagName === 'INPUT' || real.tagName === 'TEXTAREA' || real.tagName === 'SELECT' || real.isContentEditable);
    const noOverlay = cam.some((n) => n && n.id && /^(pcm-tela|pcm-conf|pcm-barra|pcm-acoes|imp-painel|imp-ews)$/.test(n.id));
    if (PCImersao.ativa) {
      const conf = document.getElementById('pcm-conf');
      if (conf) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); conf.remove(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); conf.remove(); PCImersao.sair(); } return; }
      if (PCImersao._im && !campo && window.BiosPC377 && BiosPC377.teclaImersao(PCImersao._im.pcId, e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); return; }   /* [377ª] DEL, F2 e F11 na partida; na BIOS, todas as teclas (Esc inclusive) */
      if (e.key === 'Escape' && PCImersao._im) {
        if (document.getElementById('imp-painel') || document.getElementById('imp-ews')) return;   // Esc fecha primeiro o painel aberto por cima
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (PCImersao._os && PCImersao._os.fecharMenu && PCImersao._os.fecharMenu()) return;
        PCImersao.confirmarSair(); return;
      }
      if (!noOverlay && !campo) { e.stopPropagation(); e.stopImmediatePropagation(); }
      return;
    }
    if (PCImersao._jan && !campo && (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); PCImersao._acessarDaJanela(); }
  }, true);
  window.addEventListener('mousemove', (e) => { PCImersao._mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });

  // ───────────────────────── ponte com os sistemas simulados (js/os-simulators/*) ─────────────────────────
  const SOFTWARES = [
    { id: 'navegador', nome: 'Navegador Brisa', icone: '🌐', mb: 310, desc: 'Navegador de internet (simulado).' },
    { id: 'office', nome: 'Escritório Livre', icone: '📝', mb: 820, desc: 'Editor de texto, planilha e apresentações.' },
    { id: 'cad', nome: 'Planta CAD Lite', icone: '📐', mb: 1450, desc: 'Desenho técnico 2D.' },
    { id: 'antivirus', nome: 'Escudo Antivírus', icone: '🛡️', mb: 260, desc: 'Proteção em tempo real.' },
    { id: 'midia', nome: 'Toca Tudo', icone: '🎵', mb: 95, desc: 'Reprodutor de áudio e vídeo.' },
    { id: 'imagem', nome: 'Pincel Pro', icone: '🎨', mb: 640, desc: 'Editor de imagens.' },
    { id: 'jogo', nome: 'Corrida 3D', icone: '🏎️', mb: 4200, desc: 'Jogo (exige placa de vídeo dedicada).', gpu: true },
    { id: 'zip', nome: 'Compacta+', icone: '🗜️', mb: 12, desc: 'Compactador de arquivos.' },
  ];
  const mapa = () => S().mapaAtivo();
  const pcObj = (id) => S().obj(id, mapa());
  let _ac = null;
  const PCOS = {
    SOFTWARES,
    info(pcId) {
      const o = pcObj(pcId); if (!o) return null; const cl = S().classeDe(o.tipo), r = S().rt[pcId] || {}, C = window.PCCatalogo;
      const out = { id: pcId, nome: o.nome || (cl === 'notebook' ? 'Notebook' : 'PC'), classe: cl, so: r.so, fase: r.fase, hostname: S().redeDe(o).hostname, iniciadoEm: r.t0 };
      if (cl === 'desktop') { const p = S().dadosPC(o).pecas, g = (f, id) => (C.get(f, id) || {}).rotulo; out.cpu = g('cpu', p.cpu); out.placaMae = g('placaMae', p.placaMae); out.gpu = g('gpu', p.gpu) || (out.cpu ? 'Vídeo integrado' : ''); out.ram = p.ram.filter(Boolean).map((k) => g('ram', k)); out.discos = p.m2.concat(p.sata).filter(Boolean).map((k) => g('armaz', k)); out.temGpu = !!p.gpu; out.psu = g('psu', p.psu); }
      else { out.cpu = 'Processador móvel'; out.ram = ['16 GB (soldada)']; out.discos = ['SSD NVMe 512 GB']; out.gpu = 'Vídeo integrado'; }
      return out;
    },
    perifericos(pcId) { const o = pcObj(pcId); return o ? S().perifericosDe(mapa(), o) : { teclado: false, mouse: false, som: false, pendrives: [], impressorasUsb: [] }; },
    // rede
    rede(pcId) { const o = pcObj(pcId); return o && window.NetworkManager ? NetworkManager.estado(mapa() || NetworkManager.SEM_MAPA375, o) : null; }   /* [375ª J] sem mapa aberto: rede virtual vazia */,
    configRede(pcId) { const o = pcObj(pcId); return o ? S().redeDe(o) : null; },
    definirRede(pcId, patch) {
      const o = pcObj(pcId); if (!o) return { ok: false, motivo: 'PC não encontrado.' };
      if (patch.modo === 'estatico') { const NM = window.NetworkManager; if (!NM.ipValido(patch.ip)) return { ok: false, motivo: 'IP inválido.' }; if (patch.mascara && !NM.ipValido(patch.mascara)) return { ok: false, motivo: 'Máscara inválida.' }; if (patch.gateway && !NM.ipValido(patch.gateway)) return { ok: false, motivo: 'Gateway inválido.' }; }
      S().gravarPC(pcId, { rede: Object.assign({}, (o.pc && o.pc.rede) || {}, patch) }, { rebuild: false }); return { ok: true };
    },
    terminal(pcId, linha, so) { return window.TerminalEngine ? TerminalEngine.executar(pcId, linha, so) : { linhas: ['Terminal indisponível.'] }; },
    // App Central da Maquete: cômodos, luzes, interruptores e circuitos do sistema elétrico
    appCentral() {
      const E = window.Eletrica, map = mapa(); if (!E || !map) return { ok: false, motivo: 'Sistema elétrico indisponível.' };
      const M = E.montarModelo(map), d = E.dados(map), st = E.estado && E.estado.mapaId === map.id ? E.estado : null, alim = st && st.res ? st.res.alimentados : null;
      const comodos = (M.comodos || []).map((c) => ({ id: c.id, nome: (c._dados && c._dados.rotulo) || c.rotulo || 'Cômodo', itens: [] })); const semComodo = { id: '_', nome: 'Fora dos cômodos', itens: [] };
      M.dispositivos.forEach((dv) => { if (['interruptor', 'lampada', 'tomada'].indexOf(dv.classe) < 0) return; const c = comodos.find((x) => x.id === dv.roomID) || semComodo; c.itens.push({ id: dv.id, nome: dv.nome, classe: dv.classe, ligado: dv.ligado, aparelho: dv.aparelhoLigado, energizado: alim ? alim.has(dv.id) : null, cargaPC: S().cargaNaTomada(map, dv.id) }); });
      const circuitos = (d.circuitos || []).map((c) => ({ id: c.id, nome: c.nome, disjuntorA: c.disjuntorA, ligado: c.ligado !== false, desarmado: !!c.desarmado, carga: st && st.res && st.res.cargas ? Math.round(st.res.cargas[c.id] || 0) : null }));
      return { ok: true, ativo: !!d.ativo, comodos: comodos.concat(semComodo.itens.length ? [semComodo] : []).filter((c) => c.itens.length), circuitos };
    },
    alternarInterruptor(id) { return window.Eletrica ? Eletrica.alternarInterruptor(id) : null; },
    alternarCircuito(id, ligar) { if (window.Eletrica) Eletrica.alternarCircuito(id, ligar); },
    ativarEletrica(on) { if (window.Eletrica) Eletrica.ativar(mapa(), on); },
    // loja de programas
    softwares(pcId) { const o = pcObj(pcId); return ((o && o.pc && o.pc.softwares) || []).slice(); },
    instalar(pcId, swId) {
      const o = pcObj(pcId), sw = SOFTWARES.find((x) => x.id === swId); if (!o || !sw) return { ok: false, motivo: 'Programa não encontrado.' };
      if (sw.gpu && !(this.info(pcId) || {}).temGpu) return { ok: false, motivo: 'Este programa exige placa de vídeo dedicada.' };
      const l = this.softwares(pcId); if (l.indexOf(swId) < 0) l.push(swId); S().gravarPC(pcId, { softwares: l }, { rebuild: false }); return { ok: true };
    },
    desinstalar(pcId, swId) { S().gravarPC(pcId, { softwares: this.softwares(pcId).filter((x) => x !== swId) }, { rebuild: false }); return { ok: true };
    },
    // impressoras
    impressorasDisponiveis(pcId) { const o = pcObj(pcId); if (!o || !window.PrintServerManager) return []; return PrintServerManager.disponiveis(mapa(), o).map((x) => ({ id: x.o.id, nome: x.o.nome || PrinterEngine.familia(x.o).rotulo, ip: x.ip, viaUsb: x.viaUsb, viaRede: x.viaRede, alcanca: x.alcanca, status: x.status })); },
    impressorasInstaladas(pcId) { const o = pcObj(pcId); if (!o || !window.PrintServerManager) return []; return PrintServerManager.instaladas(o).map((x) => { const io = x.tipo !== 'fila' && S().obj(x.id); return Object.assign({}, x, { status: io ? PrinterEngine.status(io) : x.tipo === 'fila' ? 'fila do servidor' : 'removida do mapa', fila: io ? PrinterEngine.dados(io).fila.slice(-10) : [] }); }); },
    filasDoServidor() { return window.PrintServerManager ? PrintServerManager.dados(mapa()).filas.map((f) => ({ id: f.id, nome: f.nome, n: f.impressoras.length })) : []; },
    adicionarImpressora(pcId, alvo) { return PrintServerManager.adicionar(mapa(), pcId, alvo); },
    removerImpressora(pcId, id) { PrintServerManager.remover(pcId, id); },
    impressoraPadrao(pcId, id) { PrintServerManager.definirPadrao(pcId, id); },
    imprimir(pcId, impId, titulo, texto) { if (!window.PrintServerManager) return { ok: false, motivo: 'Sem servidor de impressão.' }; return PrintServerManager.enviar(mapa(), pcId, impId, titulo, texto); },
    cancelarTrabalho(impId, jobId) { if (window.PrinterEngine) PrinterEngine.cancelar(impId, jobId); },
    // arquivos: "C:" (disco do PC) e cada pendrive espetado ("E:", "F:"…)
    // [166ª] arquivos: pastas (nome com "/", ex.: "Documentos/carta.doc"; pasta vazia = "pasta/.pasta"), um drive por disco instalado (C:, D:…) e os pendrives
    unidades(pcId) {
      const o = pcObj(pcId); if (!o) return []; const p = this.perifericos(pcId), cl = S().classeDe(o.tipo), C = window.PCCatalogo;
      let discos = ['Disco local'];
      if (cl === 'desktop') { const pc = S().dadosPC(o).pecas, ds = (pc.m2 || []).concat(pc.sata || []).filter(Boolean); discos = ds.length ? ds.map((id) => ((C && C.get('armaz', id)) || {}).rotulo || 'Disco') : []; }
      const out = discos.map((rot, i) => ({ id: i === 0 ? pcId : pcId + '::d' + i, letra: 'CDEFG'[i] + ':', rotulo: i === 0 ? 'Disco local' : rot, tipo: 'disco', disco: rot }));
      const letras = 'CDEFGHIJ'.slice(Math.max(1, out.length) + 1);
      return out.concat(p.pendrives.map((pd, i) => ({ id: pd.id, letra: (letras[i] || 'Z') + ':', rotulo: pd.nome || 'Pendrive', tipo: 'pendrive', gb: (pd.pc && pd.pc.gb) || 64 })));
    },
    _loc(unidadeId) { const m = String(unidadeId).match(/^(.*)::d(\d+)$/); return m ? { id: m[1], campo: 'arquivosD' + m[2] } : { id: unidadeId, campo: 'arquivos' }; },
    _arqs(unidadeId) { const L = this._loc(unidadeId), o = pcObj(L.id); return o ? Object.assign({}, (o.pc && o.pc[L.campo]) || {}) : null; },
    _limpar(nome) { return String(nome || '').replace(/\\/g, '/').split('/').map((x) => x.replace(/[:*?"<>|]/g, '').trim()).filter((x) => x && x !== '.' && x !== '..').join('/'); },
    arquivos(unidadeId) { const a = this._arqs(unidadeId) || {}; return Object.keys(a).sort().map((n) => ({ nome: n, texto: a[n], tam: String(a[n] || '').length })); },
    salvarArquivo(unidadeId, nome, texto) { const L = this._loc(unidadeId), a = this._arqs(unidadeId); if (!a) return { ok: false, motivo: 'Unidade não encontrada (pendrive removido?).' }; nome = this._limpar(nome) || 'sem nome.txt'; a[nome] = String(texto == null ? '' : texto); const pasta = nome.lastIndexOf('/') > 0 ? nome.slice(0, nome.lastIndexOf('/')) + '/.pasta' : null; if (pasta && pasta !== nome) delete a[pasta]; S().gravarPC(L.id, { [L.campo]: a }, { rebuild: false }); return { ok: true, nome }; },
    apagarArquivo(unidadeId, nome) { const L = this._loc(unidadeId), a = this._arqs(unidadeId); if (!a) return; const pre = nome.replace(/\/$/, '') + '/'; Object.keys(a).forEach((k) => { if (k === nome || k.indexOf(pre) === 0) delete a[k]; }); S().gravarPC(L.id, { [L.campo]: a }, { rebuild: false }); },
    /** Renomeia/move um arquivo ou pasta (dentro da mesma unidade). */
    renomearArquivo(unidadeId, de, para) { const L = this._loc(unidadeId), a = this._arqs(unidadeId); if (!a) return { ok: false, motivo: 'Unidade não encontrada.' }; para = this._limpar(para); if (!para) return { ok: false, motivo: 'Nome inválido.' }; const pre = de.replace(/\/$/, '') + '/'; let n = 0; Object.keys(a).forEach((k) => { if (k === de) { a[para] = a[k]; delete a[k]; n++; } else if (k.indexOf(pre) === 0) { a[para + '/' + k.slice(pre.length)] = a[k]; delete a[k]; n++; } }); if (!n) return { ok: false, motivo: 'Não encontrado.' }; S().gravarPC(L.id, { [L.campo]: a }, { rebuild: false }); return { ok: true }; },
    novaPasta(unidadeId, caminho) { return this.salvarArquivo(unidadeId, this._limpar(caminho) + '/.pasta', ''); },
    // som: só com as caixas ligadas (USB + P2) — beep pelo WebAudio
    som(pcId, tipo) {
      if (!this.perifericos(pcId).som) return false;
      /* [168ª] canal dedicado do PC no som unificado (som 3D saindo do gabinete); sem ele, o contexto próprio de antes */
      const canal = window.UnifiedAudioManager && UnifiedAudioManager.canalPC ? UnifiedAudioManager.canalPC(pcId) : null;
      try { const ac = canal ? canal.ctx : (_ac = _ac || new (window.AudioContext || window.webkitAudioContext)()), saida = canal ? canal.destino : ac.destination; const _ac2 = ac; const notas = tipo === 'inicio' ? [523, 659, 784] : tipo === 'erro' ? [220, 180] : tipo === 'musica' ? [392, 440, 494, 523, 494, 440, 392] : [880];
        notas.forEach((f, i) => { const o = _ac2.createOscillator(), g = _ac2.createGain(), t0 = _ac2.currentTime + i * 0.16; o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.26 * (PCOS.volume375 ? PCOS.volume375(pcId) : 0.7)), t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15); o.connect(g); g.connect(saida); o.start(t0); o.stop(t0 + 0.16); }); } catch (e) { return false; }
      return true;
    },
    desligar(pcId) { const o = pcObj(pcId); if (o && o.pc && o.pc.ligado) S().alternarEnergia(pcId); },
    reiniciar(pcId) { S().reiniciar(pcId); },
    sair() { PCImersao.sair(); },
  };
  window.PCOS = PCOS;
})();
