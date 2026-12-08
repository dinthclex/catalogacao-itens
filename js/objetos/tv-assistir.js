/* =====================================================================================================================
 * js/objetos/tv-assistir.js — [323ª rodada, 02/11/2026] MODO "ASSISTIR TV" (TV de tubo e TVs novas) — window.AssistirTV
 *
 * Pedido verbatim: "Sobre as televisões (de tubo e novas), além de poder ligar/desligar, deve ter um modo para poder assitir tv. Uma posição de
 * câmera em perspectiva pegando a televisão em parte da tela. Outra com a tela da televisão per perto da câmera."
 *
 * Com a TV ligada, E nela (fora dos botões, da antena e da tampa) → "assistir TV". A câmera vai para uma das vistas e fica presa nela (como
 * sentado numa cadeira — o mouse ainda olha em volta):
 *   🛋 Sofá        — de frente, sentado a uma distância confortável (~5 vezes a largura da tela, no mínimo 1,8 m): a TV ocupa parte da tela;
 *   📐 Perspectiva — de lado (a ~35°), em pé, pegando o aparelho e o móvel: a TV em parte da tela, em perspectiva;
 *   🔍 De perto    — a tela da TV enche a vista (a distância é calculada pelo campo de visão da câmera e pelo tamanho da tela).
 * Teclas: V troca a vista · PageUp/PageDown (ou ↑/↓) troca o canal · + / − o volume · E, Esc ou andar (W A S D) sai. A barra embaixo tem os
 * mesmos botões, mais ⏻ (desliga a TV e sai) e, no canal 9, a "tela grande" do Canal Saber.
 * TVs: 'tv-crt' (de tubo, com os canais 2, 4, 7, 9, 11) e 'tv-receptor' (de tubo 29", LED 50", smart 65" — canais das emissoras do mapa).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V3 = () => window.View3D;
  const TIPOS = new Set(['tv-crt', 'tv-receptor']);
  const VISTAS = [['sofa', '🛋 Sofá'], ['perspectiva', '📐 Perspectiva'], ['perto', '🔍 De perto']];
  const S = { o: null, vista: 'sofa', barra: null, trava: null, near: undefined, grav: true };
  const toast = (t, o) => { try { Utils.toast(t, o || { duration: 1800 }); } catch (e) { /* ignora */ } };
  const ligada = (o) => (o.tipo === 'tv-receptor' ? !!(o.receptor && o.receptor.ligado) : !!o.ligado);
  function pickDe(no) { const st = [no]; while (st.length) { const x = st.pop(); const p = x.userData && x.userData.pick; if (p && p.type === 'object' && p.ref) return p; if (x.children) for (let i = x.children.length - 1; i >= 0; i--) st.push(x.children[i]); } return null; }
  /** centro da tela, largura e altura (m) e a frente (fx, fz) */
  function geometria(V, o) {
    const eng = V._engine, T = eng.THREE || window.THREE, box = new T.Box3(); let achou = false;
    ((eng._group && eng._group.children) || []).forEach((c) => { const p = pickDe(c); if (p && (p.ref.id === o.id || p.id === o.id)) { box.expandByObject(c); achou = true; } });
    const a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), fx = Math.sin(a), fz = Math.cos(a);
    const alt = (V._map && V._map.alturaPiso) || 2.8, chao = (o.piso || 0) * alt;
    const reg = window.ObjDet && ObjDet.REG[o.tipo], mod = reg && reg.modelos && reg.modelos[o.modelo || reg.padrao] || {};
    let sw, sh, cy, prof;
    if (o.tipo === 'tv-receptor' && mod.tela) { sw = mod.tela[0]; sh = mod.tela[1]; cy = chao + (+o.elevacao || 0) + (mod.y0 || 0) + (o.modelo === 'crt' ? 0.31 : 0.42); prof = (mod.d || 0.1) / 2; }
    else { const W = +o.largura || mod.w || 0.49, H = +o.altura || mod.h || 0.44; sw = W * 0.8 * (o.modelo === 'tv29' ? 0.86 : 1); sh = sw * 0.75; prof = (+o.profundidade || mod.d || 0.46) / 2; cy = chao + (+o.elevacao || 0) + H * 0.56; }
    let cx = o.x, cz = o.y;
    if (achou && !box.isEmpty()) { const c = box.getCenter(new T.Vector3()); cx = c.x; cz = c.z; if (o.tipo === 'tv-receptor' && o.modelo !== 'crt') cy = c.y; prof = Math.max(0.02, Math.abs((box.max.x - box.min.x) * fx) / 2 + Math.abs((box.max.z - box.min.z) * fz) / 2); }
    return { cx, cy, cz, sw, sh, fx, fz, chao, prof };
  }
  function pose(V, o, vista) {
    const G = geometria(V, o), eng = V._engine, cam = eng.camera3 || {}, fov = (cam.fov || 72) * Math.PI / 180, asp = cam.aspect || 1.6;
    const sx = G.cx + G.fx * G.prof, sz = G.cz + G.fz * G.prof;   /* frente da tela */
    let d, ex, ez, ey;
    if (vista === 'perto') {
      const dv = (G.sh / 2) / Math.tan(fov / 2), dh = (G.sw / 2) / (Math.tan(fov / 2) * asp); d = Math.max(dv, dh) * 1.04 + 0.01;
      ex = sx + G.fx * d; ez = sz + G.fz * d; ey = G.cy;
    } else if (vista === 'perspectiva') {
      d = Math.max(1.4, G.sw * 3.4); const ang = 0.62, rx = G.fx * Math.cos(ang) - G.fz * Math.sin(ang), rz = G.fx * Math.sin(ang) + G.fz * Math.cos(ang);
      ex = sx + rx * d; ez = sz + rz * d; ey = G.chao + 1.62;
    } else {
      d = Math.max(1.8, G.sw * 5); ex = sx + G.fx * d; ez = sz + G.fz * d; ey = G.chao + 1.12;
    }
    const dx = G.cx - ex, dy = G.cy - ey, dz = G.cz - ez;
    return { x: ex, y: ey, z: ez, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)), chao: G.chao, fx: G.fx, fz: G.fz };
  }
  function aplicar(V) {
    const o = S.o; if (!o) return; const p = pose(V, o, S.vista);
    S.trava = { o, x: p.x, y: p.y, z: p.z, chao: p.chao, fx: p.fx, fz: p.fz, assistir323: true };   /* levantar dá um passo para TRÁS (longe da TV) */
    V._sentado = S.trava; Object.assign(V._camera, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch });
    barra();
  }
  function entrar(V, o) {
    if (!V || !V._camera || !o) return; S.o = o; S.grav = V._gravityEnabled;
    const eng = V._engine; if (eng) { S.near = eng._clipNearOverride; eng._clipNearOverride = 0.02; }
    aplicar(V); toast('📺 Assistindo TV — V troca a vista, PgUp/PgDn canal, + / − volume, E sai.', { duration: 3200 });
  }
  function sair(V, semLevantar) {
    V = V || V3(); const o = S.o; S.o = null;
    if (S.barra) { S.barra.remove(); S.barra = null; }
    if (V) {
      const eng = V._engine; if (eng && S.near !== undefined) { eng._clipNearOverride = S.near; S.near = undefined; try { eng.camera3.near = eng._clipNearOverride != null ? eng._clipNearOverride : 0.1; eng.camera3.updateProjectionMatrix(); } catch (e) { /* ignora */ } }
      if (!semLevantar && V._sentado === S.trava) { try { if (window.Interacao && Interacao.levantar) Interacao.levantar(V); else V._sentado = null; } catch (e) { V._sentado = null; } }
    }
    S.trava = null; void o;
  }
  function gravar(o, patch) { const fn = (x) => Object.assign(x, patch); if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, fn); else fn(o); try { if (window.InfraTipos) InfraTipos.salvar(); } catch (e) { /* ignora */ } }
  function canal(dir) {
    const o = S.o; if (!o) return;
    if (o.tipo === 'tv-receptor') { try { window.Receptores && Receptores.proxima(o.id); } catch (e) { /* ignora */ } setTimeout(barra, 60); return; }
    const C = window.CRTFuncional; if (!C) return; const L = C.CANAIS, atual = C.canalDe(o), i = L.indexOf(atual), n = L[(i + (dir > 0 ? 1 : L.length - 1)) % L.length];
    gravar(o, { canalNum: n.n }); const e = C.TELAS.get(o.id); if (e) { e.tOsd = performance.now(); e.t = 0; }
    toast('📺 Canal ' + n.n + ' — ' + n.nome); barra();
  }
  function volume(dir) {
    const o = S.o; if (!o) return;
    if (o.tipo === 'tv-receptor') { toast('🔊 volume pelo controle do aparelho'); return; }
    const v = Math.max(0, Math.min(20, (o.volume != null ? +o.volume : 12) + (dir > 0 ? 2 : -2))); gravar(o, { volume: v });
    const e = window.CRTFuncional && CRTFuncional.TELAS.get(o.id); if (e) { e.tVol = performance.now(); e.t = 0; }
  }
  function desligar() {
    const o = S.o, V = V3(); if (!o) return;
    if (o.tipo === 'tv-receptor') { try { Receptores.alternar(o.id); } catch (e) { /* ignora */ } }
    else { gravar(o, { ligado: false }); try { V._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
    sair(V);
  }
  function trocarVista(v) { const V = V3(); if (!S.o || !V) return; S.vista = v || VISTAS[(VISTAS.findIndex((x) => x[0] === S.vista) + 1) % VISTAS.length][0]; aplicar(V); }
  function barra() {
    const V = V3(), pai = V && V._container && (V._container.querySelector('.view3d-wrap') || V._container); if (!pai || !S.o) return;
    if (!S.barra) {
      const b = document.createElement('div'); b.className = 'tv-assistir323';
      b.style.cssText = 'position:absolute;left:50%;bottom:108px;transform:translateX(-50%);z-index:30;display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:center;background:rgba(10,14,22,.82);border:1px solid #334155;border-radius:10px;padding:5px 8px;color:#e2e8f0;font:12px system-ui,sans-serif;max-width:94%';
      ['pointerdown', 'mousedown', 'click', 'wheel'].forEach((ev) => b.addEventListener(ev, (e) => e.stopPropagation()));
      pai.appendChild(b); S.barra = b;
      b.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'ocultar' || k === 'mostrar') { S.oculta = k === 'ocultar'; barra(); return; } if (k === 'sair') sair(V3()); else if (k === 'off') desligar(); else if (k === 'ch+') canal(1); else if (k === 'ch-') canal(-1); else if (k === 'v+') volume(1); else if (k === 'v-') volume(-1); else if (k === 'grande') { try { const C2 = window.CRTFuncional, c2 = C2 && S.o && C2.canalDe ? C2.canalDe(S.o) : null; if (c2 && c2.n === 9 && window.CanalEducativo) CanalEducativo.telaGrande(); else telaGrande325(S.o); } catch (er) { /* ignora */ } } else if (k.startsWith('vista:')) trocarVista(k.slice(6)); });
    }
    /* [324ª] "o menu que aparece deve ser possível exibir/ocultar" (botão ▾/▴ ou a tecla H) e "O nome do canal deve aparecer na linha de
       cima, para que a janela do menu não fique toda hora mudando de tamanho ao trocar de canal" — 1ª linha: o canal (largura fixa, com
       reticências); 2ª linha: os botões, sempre do mesmo tamanho. A TV LED/smart sem emissoras no mapa mostra os canais do app. */
    const o = S.o, C = window.CRTFuncional, semEmis = o.tipo === 'tv-receptor' && !(o.receptor && o.receptor.estacao), can = C && (o.tipo === 'tv-crt' || semEmis) ? C.canalDe(o) : null;
    const nomeCanal = can ? 'Canal ' + can.n + ' — ' + can.nome : (o.receptor && o.receptor.estacao ? 'Emissora do mapa' : 'Assistindo TV');
    S.barra.style.width = S.oculta ? 'auto' : 'min(760px, 94%)'; S.barra.style.flexDirection = 'column'; S.barra.style.alignItems = 'stretch';
    if (S.oculta) { S.barra.innerHTML = '<button type="button" class="btn secondary sm" data-a="mostrar" title="Mostrar o menu da TV (H)">📺 ▴ menu</button>'; return; }
    S.barra.innerHTML = '<div style="display:flex;align-items:center;gap:6px"><b style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + nomeCanal.replace(/"/g, '&quot;') + '">📺 ' + nomeCanal + '</b><button type="button" class="btn secondary sm" data-a="ocultar" title="Ocultar este menu (H mostra de novo)">▾ ocultar</button></div>'
      + '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:center;margin-top:4px">'
      + VISTAS.map(([k, r]) => '<button type="button" class="btn secondary sm" data-a="vista:' + k + '" title="' + ({ sofa: 'De frente, sentado: a TV ocupa parte da tela', perspectiva: 'De lado, em pé: a TV em perspectiva', perto: 'A tela da TV enche a vista' })[k] + '"' + (k === S.vista ? ' style="border-color:#38bdf8;background:#0c4a6e"' : '') + '>' + r + '</button>').join('')
      + '<button type="button" class="btn secondary sm" data-a="ch-" title="Canal anterior (PageDown ou ↓)">CH▼</button><button type="button" class="btn secondary sm" data-a="ch+" title="Próximo canal (PageUp ou ↑)">CH▲</button>'
      + (o.tipo === 'tv-crt' ? '<button type="button" class="btn secondary sm" data-a="v-" title="Volume (−)">🔉</button><button type="button" class="btn secondary sm" data-a="v+" title="Volume (+)">🔊</button>' : '')
      /* [325ª] "ao apertar os botões (os botões de troca de canal) do menu que aparece, não deve mudar o tamanho da caixa do menu. O botão de
         'tela grande' deve ficar sempre disponível." — o 🖥 tela grande fica em todos os canais (o Canal Saber abre a janela narrada dele;
         os outros, a imagem do canal numa janela grande), então a fileira de botões é sempre a mesma */
      + '<button type="button" class="btn secondary sm" data-a="grande" title="Ver este canal em tela grande (janela)">🖥 tela grande</button>'
      + '<button type="button" class="btn secondary sm" data-a="off" title="Desligar a TV">⏻</button><button type="button" class="btn secondary sm" data-a="sair" title="Parar de assistir (E, Esc ou andar)">✕ Sair</button>'
      + '<span style="opacity:.7;font-size:11px;margin-left:4px">V vista · PgUp/PgDn canal · +/− volume · H menu · E sai</span></div>';
  }
  /** [325ª] tela grande de qualquer canal: a mesma imagem do canal (CRTFuncional.conteudoTv) numa janela 4:3, com o nome do canal */
  let TG = null;
  function telaGrande325(o) {
    if (TG) { TG._fechar(); return; } if (!o || !window.CRTFuncional || !CRTFuncional.conteudoTv) return;
    const el = document.createElement('div'); TG = el;
    el.style.cssText = 'position:fixed;inset:4vh 4vw;z-index:10560;background:#050505;border:1px solid #334155;border-radius:14px;display:flex;flex-direction:column;box-shadow:0 18px 60px rgba(0,0,0,.6);font:13px system-ui,sans-serif;color:#e2e8f0';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #1e293b"><b data-n style="flex:1"></b><button type="button" class="btn secondary sm" data-a="ch-" title="Canal anterior">CH▼</button><button type="button" class="btn secondary sm" data-a="ch+" title="Próximo canal">CH▲</button><button type="button" class="btn secondary sm" data-a="x" title="Fechar (Esc)">✕</button></div><div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0;padding:10px"><canvas width="1024" height="768" style="max-width:100%;max-height:100%;aspect-ratio:4/3;background:#000;border-radius:18px/24px;box-shadow:0 0 0 14px #111827"></canvas></div>';
    document.body.appendChild(el);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), nome = el.querySelector('[data-n]'); let raf = 0;
    const quadro = () => { if (TG !== el) return; if (S.o && S.o.id === o.id) o = S.o; const C = window.CRTFuncional, c = C.canalDe ? C.canalDe(o) : null; nome.textContent = '🖥 ' + (c ? 'Canal ' + c.n + ' — ' + c.nome : 'TV'); g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = true; try { C.conteudoTv(g, 256, 192, o, performance.now(), 0); } catch (e) { /* ignora */ } g.setTransform(1, 0, 0, 1, 0, 0); raf = requestAnimationFrame(quadro); };
    const tecla = (e) => { if (e.key === 'Escape' && TG === el) { e.stopPropagation(); el._fechar(); } };
    el._fechar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', tecla, true); el.remove(); if (TG === el) TG = null; };
    el.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'x') el._fechar(); else if (a.dataset.a === 'ch+') canal(1); else if (a.dataset.a === 'ch-') canal(-1); });
    document.addEventListener('keydown', tecla, true); raf = requestAnimationFrame(quadro);
  }
  /* teclas (antes do 3D) */
  window.addEventListener('keydown', (e) => {
    if (!S.o) return; const V = V3(); if (!V || V._sentado !== S.trava) { sair(V, true); return; }
    if (e.target && /input|textarea|select/i.test(e.target.tagName || '')) return;
    const k = e.code;
    if (k === 'KeyV') { trocarVista(); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'KeyH') { S.oculta = !S.oculta; barra(); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'PageUp' || k === 'ArrowUp') { canal(1); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'PageDown' || k === 'ArrowDown') { canal(-1); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'NumpadAdd' || k === 'Equal' || e.key === '+') { volume(1); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'NumpadSubtract' || k === 'Minus' || e.key === '-') { volume(-1); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'Escape') { sair(V); }
  }, true);
  /* se outra coisa tirar a câmera da trava (levantar com E/WASD), a barra some */
  setInterval(() => { if (!S.o) return; const V = V3(); if (!V || V._sentado !== S.trava || !(V._container && V._container.isConnected)) sair(V, true); }, 400);
  function instalar() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._assistir323) return true; I._assistir323 = true;
    I.registrar({ id: 'assistir-tv-323', prioridade: 33, alvo(m, view) {
      const o = m.obj; if (!o || !TIPOS.has(o.tipo) || !ligada(o) || m.dist > 6) return null;
      if (m.parte && /^(ligar|ch|vol|antena|tampa|luz)/.test(m.parte)) return null;
      return { rotulo: 'assistir TV', executar: () => entrar(view || V3(), o) };
    } });
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 700); setTimeout(() => clearInterval(t), 30000); }
  window.AssistirTV = { entrar, sair, trocarVista, canal, volume, pose, estado: () => ({ ativo: !!S.o, vista: S.vista, id: S.o && S.o.id }) };
})();
