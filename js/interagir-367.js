/* js/interagir-367.js — [367ª rodada, lote 7] INTERAGIR COM OBJETOS GRANDES: DISTÂNCIAS AUTOMÁTICAS COM CARIMBO E PERSONAGEM PERTO (window.Interagir367)
 *
 * Pedido (verbatim, 367ª): "Sobre o objeto 'Ponte Hong Kong–Zhuhai–Macau (2018)', ao 'Interagir' na Galeria do catálogo de objetos [...]. Para
 * visualizar este objeto, por exemplo, é necessário ter uma distância de renderização e plano de corte (Far) maiores. Para visualizar, no
 * 'Interagir' (que carrega toda a interface do 'Ver em 3D'), configurações o suficiente devem ser aplicadas para que aquele objeto possa ser
 * visualizado. Acredito que sempre ou na maioria das vezes será quanto as distâncias, então, coloque um controle para isso. Deve ativar
 * automaticamente e ser apenas quando se estiver no modo de 'Interagir'. Um pequeno carimbo deve aparecer na tela informando qual a
 * configuração alterada para que o valor atual e que volta (sendo apenas para aquela interação). Ao entrar no modo 'Interagir', o personagem
 * acaba ficando muito distante da construção da ponte."
 *
 *  • DISTÂNCIAS AUTOMÁTICAS (só no Interagir): ao abrir, mede o objeto (largura × profundidade × altura). Se a distância de renderização ou o
 *    plano de corte distante (Far) do 3D não alcançam o objeto inteiro, eles são aumentados SÓ NO MOTOR desta interação — as configurações 3D
 *    gravadas não mudam (nada é salvo); ao voltar, o motor é desmontado e o próximo 3D abre com os valores de sempre.
 *  • CARIMBO no canto: "🔭 Ajustado para este objeto: Distância de renderização 42 m → 2.110 m · Far 100 m → 2.530 m — só nesta interação; ao
 *    voltar: 42 m / 100 m", com ✕ (esconde) e "Desfazer" (volta aos valores de sempre agora). CONTROLE: "Ajustar as distâncias
 *    automaticamente ao Interagir" (ligado por padrão; localStorage interagirDist367) — no carimbo e nas Configurações 3D (seção Desempenho).
 *  • PERSONAGEM PERTO: antes a distância de partida usava a MAIOR medida do objeto para o lado da profundidade (ponte de 3.600 m × 800 m →
 *    1.800 m ao sul, no meio do mar). Agora: se o modelo tem pontos de visita (as grandes obras têm, p.ex. "No tabuleiro estaiado"), começa no
 *    1º; senão, logo diante da face da frente (metade da PROFUNDIDADE + folga), olhando para o objeto.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Interagir367) return;
  const LS = 'interagirDist367';
  const ligado = () => { try { return localStorage.getItem(LS) !== '0'; } catch (e) { return true; } };
  const fmt = (v) => (v == null || !isFinite(v) ? '∞' : Math.round(v).toLocaleString('pt-BR') + ' m');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let atual = null;   /* { eng, antes:{rd, far}, depois:{rd, far}, el } */

  function medidas(obj) {
    const W = Math.max(+obj.largura || 0, (+obj.raio || 0) * 2, 0.3), D = Math.max(+obj.profundidade || 0, (+obj.raio || 0) * 2, 0.3), H = Math.max(+obj.altura || 0, 0.3);
    return { W, D, H, diag: Math.hypot(W, D, H) };
  }
  function visitaDe(obj) {
    try { const O = window.Obras366 && Obras366.REG && Obras366.REG[obj.tipo]; if (O && O.modelos) { const md = O.modelos[obj.modelo] || O.modelos[Object.keys(O.modelos)[0]]; if (md && md.visitas && md.visitas[0]) return { md, v: md.visitas[0] }; } } catch (e) { /* ignora */ }
    try { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[obj.tipo]; if (!R) return null; const md = R.modelos[obj.modelo] || R.modelos[R.padrao]; return md && md.visitas && md.visitas[0] ? { md, v: md.visitas[0] } : null; } catch (e) { return null; }
  }
  /* posição de partida: 1º ponto de visita (convertido pela escala do objeto) ou diante da face da frente */
  function posicionar(V, obj) {
    const m = medidas(obj), vis = visitaDe(obj);
    if (vis && Math.max(m.W, m.D) > 30) {
      const md = vis.md, sx = m.W / (md.w || m.W), sz = m.D / (md.d || m.D), sy = m.H / (md.h || m.H), c = vis.v[1], a = vis.v[2];
      const cx = c[0] * sx, cy = c[1] * sy, cz = c[2] * sz, dx = a[0] * sx - cx, dy = a[1] * sy - cy, dz = a[2] * sz - cz;
      const P = { x: cx, y: cy, z: cz, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) }; Object.assign(V._camera, P);
      /* o chão do ponto de visita (tabuleiro, terraço…) pode ainda não estar na colisão logo ao abrir: segura o personagem no lugar (sem gravidade)
         até a superfície embaixo dele existir — antes ele caía através do tabuleiro da ponte */
      const g0 = V._gravityEnabled, eye = V.EYE_HEIGHT || 1.6, t0 = performance.now(); V._gravityEnabled = false;
      const iv = setInterval(() => {
        if (!V._container) { clearInterval(iv); return; }
        let h = null; try { h = V._surfaceHeightAt ? V._surfaceHeightAt(P.x, P.z, P.y) : null; } catch (e) { /* ignora */ }
        const pronto = h != null && isFinite(h) && h > P.y - eye - 3;
        if (pronto || performance.now() - t0 > 8000) { clearInterval(iv); if (pronto && Math.hypot(V._camera.x - P.x, V._camera.z - P.z) < 0.5) V._camera.y = h + eye; V._gravityEnabled = g0; }
        else { V._camera.x = P.x; V._camera.y = P.y; V._camera.z = P.z; }
      }, 150);
      return 'visita: ' + vis.v[0];
    }
    /* [377ª] "testei pelo 'Interagir' (na Galeria), porém não foi possível dirigi-lo" — CAUSA: a tela abria a mais de 10 m, do lado oposto ao da
       entrada, e nada dizia onde embarcar. Balões e dirigíveis agora abrem diante da porta (ou do portão da galeria), já com a ação à mão */
    const nv = obj.tipo === 'dirigivel' && window.Dirigiveis377 ? Dirigiveis377.META[obj.modelo || 'blimp'] : null;
    if (nv) {
      const dx = nv.fora[0] - nv.porta[0], dz = nv.fora[2] - nv.porta[2], q = Math.hypot(dx, dz) || 1, x = nv.fora[0] + dx / q * 1.1, z = nv.fora[2] + dz / q * 1.1;
      Object.assign(V._camera, { x, z, yaw: Math.atan2(dx / q, -dz / q), pitch: -0.06 });
      setTimeout(() => { try { Utils.toast('🎈 ' + nv.nome + ': aperte E (ou toque na ação) para embarcar. A bordo, ande até os comandos e aperte E de novo para dirigir.', { type: 'info', duration: 9000 }); } catch (e) { /* ignora */ } }, 900);
      return 'porta de ' + nv.nome;
    }
    const dist = Math.max(1.6, m.D / 2 + Math.min(12, 1.3 + Math.max(m.W, m.H) * 0.08));
    V._camera.x = 0; V._camera.z = -dist; V._camera.yaw = 0; V._camera.pitch = m.H > 3 ? (m.H > 30 ? 0.12 : 0.25) : Math.max(-0.12, Math.atan2(1.65 - m.H * 0.6, dist));   /* [377ª] objeto baixo (drone, caixa, banco): a mira já começa nele, e não no horizonte */
    return 'frente a ' + dist.toFixed(1) + ' m';
  }

  function ajustar(eng, obj) {
    if (!eng || !eng._config) return null;
    const m = medidas(obj), cfg = eng._config, rd0 = +cfg.renderDistance || 42, far0 = Number.isFinite(+cfg.cameraZFar) && +cfg.cameraZFar > 0 ? +cfg.cameraZFar : null;
    const precisa = Math.ceil(Math.min(20000, Math.max(m.diag * 1.05, 10) + 20));   /* ver o objeto inteiro de qualquer ponto dele/da frente */
    const farEfetivo0 = eng.camera3 ? eng.camera3.far : (far0 || rd0 * 2.4);
    const mud = {};
    if (rd0 < precisa) mud.renderDistance = precisa;
    if (far0 != null && far0 < precisa * 1.2) mud.cameraZFar = Math.ceil(precisa * 1.2);
    if (!Object.keys(mud).length && farEfetivo0 >= precisa) return null;
    if (!mud.cameraZFar && farEfetivo0 < precisa) mud.cameraZFar = Math.ceil(precisa * 1.2);
    const fixo = Object.assign({}, mud);
    /* o View3D reaplica as configurações gravadas no motor quando algo muda: esta instância mantém o ajuste por cima */
    const s0 = eng.setConfig;
    eng.setConfig = function (c) { return s0.call(this, atual && atual.eng === this && atual.on ? Object.assign({}, c, fixo) : c); };
    eng.setConfig(Object.assign({}, eng._config));
    try { if (eng.camera3) { eng.camera3.far = Math.max(eng.camera3.far, fixo.cameraZFar || precisa * 1.2); eng.camera3.updateProjectionMatrix(); } } catch (e) { /* ignora */ }
    return { antes: { rd: rd0, far: far0 == null ? farEfetivo0 : far0 }, depois: { rd: fixo.renderDistance || rd0, far: fixo.cameraZFar || farEfetivo0 }, fixo, s0 };
  }
  function desfazer() {
    const A = atual; if (!A || !A.on) return; A.on = false;
    try { const cfg = (window.MapConfig && MapConfig._cache) || {}; A.eng.setConfig({ renderDistance: cfg.renderDistance != null ? cfg.renderDistance : A.aj.antes.rd, cameraZFar: cfg.cameraZFar != null ? cfg.cameraZFar : null }); } catch (e) { /* ignora */ }
    carimbo();
  }
  function refazer() { const A = atual; if (!A || A.on) return; A.on = true; try { A.eng.setConfig(Object.assign({}, A.eng._config)); } catch (e) { /* ignora */ } carimbo(); }
  function carimbo() {
    const A = atual; if (!A || !A.host || !A.host.isConnected) return;
    let el = A.host.querySelector('.int367-carimbo');
    if (!el) { el = document.createElement('div'); el.className = 'int367-carimbo'; el.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:58px;z-index:60;max-width:min(720px,92vw);background:rgba(15,23,42,.9);color:#e2e8f0;border:1px solid rgba(250,204,21,.7);border-radius:9px;padding:5px 10px;font:12px/1.4 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);display:flex;gap:8px;align-items:center;flex-wrap:wrap'; ['pointerdown', 'mousedown', 'click', 'keydown'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation())); A.host.appendChild(el); }
    const aj = A.aj;
    if (!aj) { el.style.display = 'none'; return; }
    el.style.display = '';
    const lin = [];
    if (aj.depois.rd !== aj.antes.rd) lin.push('Distância de renderização <b>' + fmt(aj.antes.rd) + ' → ' + fmt(aj.depois.rd) + '</b>');
    if (aj.depois.far !== aj.antes.far) lin.push('Plano de corte distante (Far) <b>' + fmt(aj.antes.far) + ' → ' + fmt(aj.depois.far) + '</b>');
    el.innerHTML = (A.on ? '🔭 <span style="flex:1 1 320px">Ajustado para ver este objeto inteiro: ' + lin.join(' · ') + ' — <i>só nesta interação</i>; ao voltar: ' + fmt(aj.antes.rd) + ' / ' + fmt(aj.antes.far) + '.</span><button type="button" class="btn sm secondary" data-a="desf" title="Volta agora aos valores das Configurações 3D">Desfazer</button>'
      : '🔭 <span style="flex:1 1 320px">Ajuste desfeito: valores das Configurações 3D (' + fmt(aj.antes.rd) + ' / ' + fmt(aj.antes.far) + ').</span><button type="button" class="btn sm secondary" data-a="ref">Ajustar de novo</button>')
      + '<label style="display:flex;gap:4px;align-items:center;opacity:.85" title="Ligado: ao Interagir com um objeto grande, as distâncias do 3D crescem sozinhas (só durante a interação)"><input type="checkbox" data-a="auto"' + (ligado() ? ' checked' : '') + '> automático</label>'
      + '<button type="button" class="icon-btn sm" data-a="x" title="Esconder o carimbo">✕</button>';
    el.querySelector('[data-a="desf"]') && (el.querySelector('[data-a="desf"]').onclick = desfazer);
    el.querySelector('[data-a="ref"]') && (el.querySelector('[data-a="ref"]').onclick = refazer);
    el.querySelector('[data-a="auto"]').onchange = (e) => { try { localStorage.setItem(LS, e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } };
    el.querySelector('[data-a="x"]').onclick = () => { el.style.display = 'none'; };
  }

  (function gancho(n) {
    const I = window.InteragirObjeto; if (!I || !I.abrir) { if (n < 200) setTimeout(() => gancho(n + 1), 200); return; }
    if (I.abrir._i367) return; const a0 = I.abrir, v0 = I.voltar;
    I.abrir = async function (o) {
      const ok = await a0.apply(this, arguments); if (!ok) return ok;
      try {
        const V = window.View3D, s = I._ensaio(), obj = s && s.mapa && (s.mapa.objects || [])[0]; if (!V || !obj) return ok;
        atual = { eng: V._engine, host: s.el, on: false, aj: null, obj };
        atual.partida = posicionar(V, obj);
        if (ligado()) { atual.aj = ajustar(V._engine, obj); atual.on = !!atual.aj; }
        else { const m = medidas(obj), rd = +((V._engine && V._engine._config) || {}).renderDistance || 42; if (m.diag > rd) { atual.aj = { antes: { rd, far: V._engine.camera3 ? V._engine.camera3.far : null }, depois: { rd, far: null } }; } }
        carimbo();
        if (!ligado() && atual.aj) { const el = s.el.querySelector('.int367-carimbo'); if (el) el.innerHTML = '🔭 <span>Este objeto (' + fmt(medidas(obj).diag) + ') passa da distância de renderização (' + fmt(atual.aj.antes.rd) + '). O ajuste automático está desligado.</span><button type="button" class="btn sm" data-a="lig">Ajustar agora</button>'; const b = el && el.querySelector('[data-a="lig"]'); if (b) b.onclick = () => { atual.aj = ajustar(V._engine, obj); atual.on = !!atual.aj; carimbo(); }; }
      } catch (e) { console.warn('[Interagir367]', e); }
      return ok;
    };
    I.abrir._i367 = true;
    I.voltar = function () { atual = null; return v0.apply(this, arguments); };
  })(0);

  /* opção nas Configurações 3D (seção Desempenho, quando aberta) */
  setInterval(() => {
    const sh = document.querySelector('.mapconfig-sheet--3d') || document.querySelector('.mapconfig-sheet'); if (!sh || sh.querySelector('.int367-cfg')) return;
    const alvo = sh.querySelector('#mc-desempenho3d, [data-secao="desempenho"], .mapconfig-section'); if (!alvo) return;
    const d = document.createElement('label'); d.className = 'int367-cfg'; d.style.cssText = 'display:flex;gap:6px;align-items:center;margin:6px 0;font-size:12.5px';
    d.title = 'Ao Interagir (Apresentação/Galeria) com um objeto grande, a distância de renderização e o plano de corte distante crescem só durante a interação; um carimbo mostra o que mudou';
    d.innerHTML = '<input type="checkbox"' + (ligado() ? ' checked' : '') + '> 🔭 Ajustar as distâncias automaticamente ao Interagir (só durante a interação)';
    d.querySelector('input').onchange = (e) => { try { localStorage.setItem(LS, e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } };
    alvo.appendChild(d);
  }, 1200);

  window.Interagir367 = { medidas, posicionar, ajustar, desfazer, refazer, ligado, _atual: () => atual, esc };
})();
