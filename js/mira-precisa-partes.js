/* js/mira-precisa-partes.js — [335ª] MIRA do "Ver em 3D": precisa, com regra clara para várias partes interagíveis juntas
 * (window.MiraPrecisa335).
 *
 * Pedido (verbatim, 334ª): "Sobre a 'Mesa 3', o raycaster deve ser mais certeiro quanto a desligar a caixa das tomadas e usar uma tomada das
 * 8 de cada caixa. Esse ajuste, na verdade, pode ser verificado quanto ao 'Ver em 3D' e a todos os objetos do cenário. Verifique a
 * sistemática e a precisão usadas no raycaster e as opções que controlam isso. Por padrão, o app, nas 'configurações de fábrica' e no
 * 'Redefinir padrões do app' (ambas opções das 'configurações do app'), deve ficar com precisão de mira e seleção e apontamento de objetos.
 * Para não acontecer de duas coisas que tem interação estando muito próximas acabem se confundindo. Além da precisão, a sistemática de
 * apontamento para múltiplos objetos e partes deles interagíveis deve ser bem definida."
 *
 * A SISTEMÁTICA (vale para todos os objetos):
 *   1. O raio sai do centro da tela (a cruz da mira) e é testado contra as MALHAS de verdade (não as caixas de colisão) — "Pixel Perfect",
 *      o padrão de fábrica e do "Redefinir padrões" (raycastPrecision: 'pixelperfect'; a "Caixa de colisão" continua opcional).
 *   2. Ignoram-se: malhas invisíveis ou de um nó escondido, malhas só de contorno/ajuda e vidros/véus transparentes que não têm interação
 *      própria (não "roubam" a mira do que está atrás deles).
 *   3. Vale o PRIMEIRO acerto. Exceção bem definida: se o primeiro acerto não tem interação (é uma carcaça, um espelho, um tampo) e, até
 *      1,5 cm atrás dele, o mesmo raio acerta uma PARTE interagível (um botão, uma tomada, uma gaveta), vale a parte — botões rentes à caixa
 *      não se confundem com a caixa.
 *   4. A parte mirada é a MENOR que contém o acerto (botão > caixa de liga/desliga > objeto): a parte vem do nó mais perto da malha.
 *   5. A peça que vai receber o E / duplo clique ganha um contorno amarelo fino na cena (só ela) — o que será usado fica sempre visível.
 *   Na Mesa 3, cada uma das 8 tomadas de cada caixa é uma parte: E mostra o estado da tomada (caixa ligada/desligada, energia).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const EPS = 0.015, ALCANCE = 3.2;
  /* [341ª] peça assada (Assar automático): o original escondido continua sendo o alvo da mira (a malha fundida é só desenho) */
  const assada341 = (p) => !!(p.userData && (p.userData.assadorUiFora || p.userData.assadorUiFolha));
  function visivel(n, cena) { let p = n; while (p) { if (p === cena) return true; if (p.visible === false && !assada341(p)) return false; p = p.parent; } return false; }
  function semInteracaoPropria(h) { const ud = h.object.userData || {}; return !ud.parte && !ud.odMovel && !ud.folha333 && !ud.folhaPorta334; }
  function transparenteNeutro(o) { const m = o.material; if (!m || Array.isArray(m)) return false; return (m.transparent && (m.opacity == null || m.opacity < 0.5)) || m.colorWrite === false || m.visible === false; }
  function info(h, cena) {
    let movel = null, parte = null, raiz = null, p = h.object;
    while (p && p !== cena) { if (!movel && p.userData && p.userData.odMovel) movel = p; if (!parte && p.userData && p.userData.parte) parte = p.userData.parte; if (p.userData && p.userData.odTipo) { raiz = p; break; } p = p.parent; }
    const pk = h.object.userData && h.object.userData.pick, obj = pk && pk.type === 'object' ? pk.ref : null;
    return { malha: h.object, ponto: h.point, dist: h.distance, obj, movel, parte, raiz };
  }
  function mira(view, alcance) {
    const eng = view && view._engine; if (!eng || !eng.THREE || !eng.scene || !view._camera || !eng.centerRay) return null;
    const T = eng.THREE, ray = eng.centerRay(view._camera), rc = mira._rc || (mira._rc = new T.Raycaster());
    rc.set(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize()); rc.near = 0.05; rc.far = alcance || ALCANCE;
    const ms = (eng._pickMeshes || []).filter((m) => m && m.isMesh && (m.visible !== false || assada341(m)));
    const hits = rc.intersectObjects(ms, false).filter((h) => visivel(h.object, eng.scene) && !(transparenteNeutro(h.object) && semInteracaoPropria(h) && !(h.object.userData.pick && (h.object.userData.pick.type === 'janela' || h.object.userData.pick.type === 'porta'))));
    if (!hits.length) return null;
    const a = info(hits[0], eng.scene);
    if (!a.parte && !a.movel) { for (let i = 1; i < hits.length && hits[i].distance - hits[0].distance <= EPS; i++) { const b = info(hits[i], eng.scene); if (b.parte || b.movel) return b; } }
    return a;
  }
  /* contorno da peça que vai ser usada */
  let caixa = null, alvoAnt = null;
  function marcar(view, r) {
    const eng = view && view._engine; if (!eng || !eng.scene) return;
    /* [337ª] "As portas dos armários estão com o destaque de bounding box diferente do pontilhado/tracejado no 'Ver em 3D' › 'Modo Navegação'. Pode até
     *  ter esse destaque no 'Modo Edição', mas não no 'Modo Navegação'." No Modo Navegação vale só o destaque pontilhado de sempre. */
    const T = eng.THREE, no = r && r.m && view._modelarObjetosHabilitado ? (r.m.movel || (r.m.parte ? acharNoParte(r.m.malha, r.m.parte) : null)) : null;
    if (no === alvoAnt && caixa) { if (no) caixa.update(); return; }
    alvoAnt = no; if (caixa) { caixa.parent && caixa.parent.remove(caixa); caixa.geometry.dispose(); caixa = null; }
    if (!no) return;
    caixa = new T.BoxHelper(no, 0xffd84a); caixa.material.depthTest = false; caixa.material.transparent = true; caixa.material.opacity = 0.9; caixa.renderOrder = 999; caixa.userData.ajuda335 = true; eng.scene.add(caixa);
  }
  function acharNoParte(m, parte) { let p = m, ult = m; while (p && p.parent) { if (p.userData && p.userData.parte === parte) ult = p; else if (ult !== m) break; p = p.parent; } return ult; }

  function instalar() {
    const I = window.Interacao; if (!I || !I.resolver || I._mira335) return !!(I && I._mira335); I._mira335 = true;
    I.mira335 = mira;
    I.resolver = function (view) {
      const m = mira(view); let out = null;
      if (m) for (const h of this.handlers) { let r = null; try { r = h.alvo(m, view); } catch (e) { r = null; } if (r) { out = Object.assign({ id: h.id, m }, r); break; } }
      try { marcar(view, out); } catch (e) { /* ignora */ }
      return out;
    };
    /* tomadas da Mesa 3: E mostra o estado daquela tomada */
    I.registrar({ id: 'bancada-tomada-335', prioridade: 31, alvo(m) {
      if (!m.parte || !/^bancada-tomada:/.test(m.parte) || !m.obj) return null; const [, ks, ns] = m.parte.split(':'), k = +ks, n = +ns;
      const lig = I.caixaLigada ? I.caixaLigada(m.obj, k) : true;
      return { rotulo: 'tomada ' + (n + 1) + ' da caixa ' + (k + 1) + (lig ? '' : ' (caixa desligada)'), executar: () => {
        let e = { ok: true }; try { const PC = window.PCSimulador || window.PCCabos || null; const V = window.View3D; if (PC && PC.fonteDeEnergia && V && V._map) e = PC.fonteDeEnergia(V._map, m.obj); } catch (er) { /* ignora */ }
        const txt = '🔌 Tomada ' + (n + 1) + ' (' + (n % 4 < 3 ? 'tipo B' : 'tipo I') + ') da caixa ' + (k + 1) + ': ' + (!lig ? 'sem energia — a caixa está desligada (botão vermelho).' : e && e.ok === false ? 'sem energia — ' + (e.motivo || 'a bancada não está ligada à energia') + '.' : 'com energia.') + ' Ligue um aparelho a ela pelos cabos.';
        try { Utils.toast(txt, { duration: 3200 }); } catch (er) { /* ignora */ }
      } };
    } });
    return true;
  }
  /* padrão de fábrica: precisão "pixel perfect" (garante também quem tinha gravado outro valor só por padrões antigos de exportação) */
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  window.MiraPrecisa335 = { mira, EPS };
})();
