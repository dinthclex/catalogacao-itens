/* ============================================================================================================================================
 * js/mapa-como-esta.js — [347ª rodada] MAPA "COMO ESTÁ", COM TODOS OS DETALHES, PARA A EXTENSÃO E O MODO SIMPLES (window.MapaComoEsta347)
 *
 * Pedido literal: "Coloque o mapa como está, com todos os detalhes, para a extensão. Os controles adaptativos devem cuidar do fps. O
 * 'Navegável' continua sendo o padrão."
 *
 * Causa: a versão "Completo" (346ª) já levava todos os objetos, mas cada objeto virava UMA caixa do tamanho dele (mesa = bloco maciço,
 *   porta = placa, armário = caixote) — não era o mapa "como está".
 *
 * O que faz: lê as PEÇAS do 3D do app (cada malha de cada objeto, porta e janela: tampo e pés da mesa, batente/folha/puxador da porta na
 *   posição em que está, caixilho e vidro da janela, gavetas, monitores…) e transforma cada peça numa caixa na posição, no tamanho e no giro
 *   de verdade (o visualizador da extensão desenha caixas que giram em torno do eixo vertical; peça inclinada vira a caixa que a envolve).
 *   Essas caixas substituem a caixa única do objeto na versão "Completo" (MapaSimples342.gerar(..., { pecas })). Paredes, pisos, forros,
 *   telhados e rampas continuam como antes (já eram as peças certas). O visualizador cuida do fps (resolução adaptativa e nível de detalhe
 *   automático — 343ª), e o "Navegável" continua o padrão.
 *     • Modo simples (dentro do 3D): botão "Completo" → as peças do que o 3D já montou (o que está na distância de renderização) + o resto
 *       em caixas por objeto.
 *     • 🧊 Mapa simples › "📦 Baixar completo como está": monta o mapa inteiro no 3D (todas as camadas, sem limite de distância — como o
 *       Exportar o mapa em 3D) e baixa o .json/.js da extensão com as peças de tudo.
 *
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MapaComoEsta347) return;
  const hex = (c) => { if (!c) return '#a0a0a0'; const q = (v) => Math.min(255, Math.round(Math.max(0, v) * 255 / 8) * 8).toString(16).padStart(2, '0'); return '#' + q(c.r) + q(c.g) + q(c.b); };   /* cor em degraus de 8: paleta curta */
  const r3 = (v) => Math.round(v * 1000) / 1000;

  /* peças do 3D → { 'obj:id' | 'porta:id' | 'janela:id': [ {x,y,z,w,h,d,a,cor,vidro} ] } */
  function pecas(E) {
    E = E || (window.View3D && View3D._engine); const out = {}; let n = 0; if (!E || !E.scene) return { pecas: out, n };
    const T = E.THREE || window.THREE, M = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), c = new T.Vector3(), ax = [new T.Vector3(), new T.Vector3(), new T.Vector3()], cant = new T.Vector3();
    E.scene.updateMatrixWorld(true);
    const naoNivel0 = (o) => { for (let a = o; a && a.parent; a = a.parent) { const L = a.parent; if (L.isLOD && L.levels && L.levels.length > 1 && L.levels[0].object !== a) return true; } return false; };
    E.scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      const pk = o.userData && o.userData.pick; if (!pk || !pk.id) return;
      const tipo = pk.type === 'object' ? 'obj' : pk.type === 'porta' || pk.type === 'door' ? 'porta' : pk.type === 'janela' ? 'janela' : null; if (!tipo) return;
      if (!o.visible && !(o.userData._inst || o.userData._o346)) { let vis = true; for (let a = o.parent; a; a = a.parent) if (!a.visible) { vis = false; break; } if (!vis) return; }   /* escondida de propósito: fica fora */
      if (naoNivel0(o)) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb || !isFinite(bb.min.x)) return;
      M.copy(o.matrixWorld); bb.getCenter(c); const tam = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z];
      ax[0].set(1, 0, 0).transformDirection(M); ax[1].set(0, 1, 0).transformDirection(M); ax[2].set(0, 0, 1).transformDirection(M);
      M.decompose(p, q, s); const esc = [Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)], dim = tam.map((t, i) => t * esc[i]);
      const cw = c.clone().applyMatrix4(M); let caixa = null;
      const vert = ax.findIndex((v) => Math.abs(v.y) > 0.985);
      if (vert >= 0) { const hor = [0, 1, 2].filter((i) => i !== vert), v0 = ax[hor[0]]; caixa = { x: cw.x, z: cw.z, h: dim[vert], w: dim[hor[0]], d: dim[hor[1]], a: Math.atan2(v0.z, v0.x) }; }
      else {   /* inclinada: a caixa alinhada que envolve os 8 cantos */
        let mnx = Infinity, mny = Infinity, mnz = Infinity, mxx = -Infinity, mxy = -Infinity, mxz = -Infinity;
        for (let k = 0; k < 8; k++) { cant.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(M); mnx = Math.min(mnx, cant.x); mxx = Math.max(mxx, cant.x); mny = Math.min(mny, cant.y); mxy = Math.max(mxy, cant.y); mnz = Math.min(mnz, cant.z); mxz = Math.max(mxz, cant.z); }
        caixa = { x: (mnx + mxx) / 2, z: (mnz + mxz) / 2, h: mxy - mny, w: mxx - mnx, d: mxz - mnz, a: 0 }; cw.y = (mny + mxy) / 2;
      }
      if (!(caixa.w > 0.004 && caixa.h > 0.004 && caixa.d > 0.002) || caixa.w * caixa.h * caixa.d > 400) return;   /* poeira e "caixas" absurdas (céu, chão de apoio) */
      const mt = Array.isArray(o.material) ? o.material[0] : o.material, cor = o.userData._inst && o.material && o.material.color ? o.material.color : mt && mt.color;
      const vidro = !!(mt && ((mt.transmission > 0) || (mt.transparent && mt.opacity < 0.75)));
      const k = tipo + ':' + pk.id; (out[k] = out[k] || []).push({ x: r3(caixa.x), z: r3(caixa.z), y: r3(cw.y - caixa.h / 2), w: r3(caixa.w), h: r3(caixa.h), d: r3(Math.max(0.004, caixa.d)), a: r3(caixa.a), cor: vidro ? '#9fd4e8' : hex(cor), vidro });
      n++;
    });
    return { pecas: out, n };
  }

  /* 🧊 Mapa simples › "📦 Baixar completo como está": mapa inteiro montado no 3D (todas as camadas, sem limite de distância) */
  /* [349ª] só gera (sem baixar): usado também pelo 🧩 Construtor de extensões; `extra` = opções a mais do gerador (nome, ocultarSalas, inventario) */
  async function gerarComoEsta(aoProgresso, extra) {
    const MS = window.MapaSimples342, EX = window.ExportarMapa347;
    const mapa = (window.MapView && MapView._map) || (window.View3D && View3D._map); if (!MS || !mapa) return null;
    if (!(window.View3D && View3D._engine && View3D._map && View3D._map.id === mapa.id)) {
      if (EX && EX.abrir3D) await EX.abrir3D(); else { try { await App.navigate('ver3d'); } catch (e) { /* ignora */ } }
      for (let i = 0; i < 600 && !(window.View3D && View3D._engine && View3D._engine._ready); i++) await new Promise((r) => setTimeout(r, 100));
    }
    let rest = null; try { if (EX && EX.montarTudo) { const r = await EX.montarTudo(aoProgresso); rest = r && r.restaurar; } } catch (e) { console.warn('[como está] montar tudo', e); }
    let ms = null, n = 0;
    try { const P = pecas(View3D._engine); n = P.n; let itens = []; try { itens = window.DB && DB.getAllItems ? await DB.getAllItems() : []; } catch (e) { itens = []; } ms = MS.gerar(View3D._map || mapa, Object.assign({ modo: 'completo', pecas: P.pecas, itens }, extra || {})); }
    finally { if (rest) try { await rest(); } catch (e) { /* ignora */ } }
    return ms ? { ms, pecas: n } : null;
  }
  async function baixarComoEsta(aoProgresso) {
    const MS = window.MapaSimples342, MSJ = window.MapaSimplesJanela342, EX = window.ExportarMapa347, F = window.Utils || {};
    const toast = (t, k, ms) => { try { (F.toast || window.toast || console.log)(t, k, ms); } catch (e) { console.log(t); } };
    const mapa = (window.MapView && MapView._map) || (window.View3D && View3D._map); if (!MS || !mapa) { toast('Abra um mapa antes.', 'warn'); return null; }
    if (!(window.View3D && View3D._engine && View3D._map && View3D._map.id === mapa.id)) {
      if (EX && EX.abrir3D) await EX.abrir3D(); else { try { await App.navigate('ver3d'); } catch (e) { /* ignora */ } }
      for (let i = 0; i < 600 && !(window.View3D && View3D._engine && View3D._engine._ready); i++) await new Promise((r) => setTimeout(r, 100));
    }
    let rest = null; try { if (EX && EX.montarTudo) { const r = await EX.montarTudo(aoProgresso); rest = r && r.restaurar; } } catch (e) { console.warn('[como está] montar tudo', e); }
    let ms = null, n = 0;
    try { const P = pecas(View3D._engine); n = P.n; let itens = []; try { itens = window.DB && DB.getAllItems ? await DB.getAllItems() : []; } catch (e) { itens = []; } ms = MS.gerar(View3D._map || mapa, { modo: 'completo', pecas: P.pecas, itens }); }
    finally { if (rest) try { await rest(); } catch (e) { /* ignora */ } }
    if (!ms) return null;
    const nome = String(ms.nome || 'mapa').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'mapa';
    const salvar = (arq, txt, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = arq; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2500); };
    if (window.MapasServidor348) MapasServidor348.escolher(ms, 'completo como está');   /* [348ª] escolher .json / .js / gravar direto na extensão */
    else { const js = MS.comoJs(ms); salvar(nome + '-simples-completo.json', JSON.stringify(ms), 'application/json'); setTimeout(() => salvar(js.nome, js.texto, 'text/javascript'), 600); }
    toast('🧊 Completo "como está": ' + n + ' peças do 3D em ' + (ms.estatisticas.caixasPerto + ms.estatisticas.caixasLonge) + ' caixas. O .js vai na pasta extensoes\\extensao-znuny\\mapas.', 'success', 9000);
    return { ms, pecas: n };
  }

  /* botão na janela 🧊 Mapa simples, ao lado do "Baixar completo" */
  setInterval(() => {
    const ref = document.querySelector('[data-a="baixar-completo"]'); if (!ref || ref.parentNode.querySelector('[data-a347="como-esta"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.a347 = 'como-esta'; b.textContent = '📦 Baixar completo como está';
    b.title = '[347ª] O mapa como está no 3D, com todos os detalhes: cada peça de cada objeto, porta e janela vira uma caixa (monta o mapa inteiro no 3D antes, sem limite de distância). Os controles adaptativos do visualizador cuidam do fps.';
    b.addEventListener('click', async (e) => { e.stopPropagation(); b.disabled = true; const t0 = b.textContent; try { await baixarComoEsta((a, t) => { b.textContent = '⏳ ' + Math.round(100 * (t ? a / t : 0)) + ' %'; }); } finally { b.disabled = false; b.textContent = t0; } });
    ref.insertAdjacentElement('afterend', b);
  }, 900);
  window.MapaComoEsta347 = { pecas, baixarComoEsta, gerarComoEsta };
})();
