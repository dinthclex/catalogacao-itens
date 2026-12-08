/* js/porta-grade-junto.js — [343ª rodada] PORTA DE GRADE JUNTO de uma porta que já existe, do lado escolhido (window.PortaGradeJunto343).
 *
 * Pedido (verbatim, 343ª): "É na porta de nome 'Porta.035' que deve ficar a porta de grade junto, para o lado sul."
 *
 * Causa: a porta de grade (Porta 19, tipo 'grade_dupla', 334ª/341ª) só entrava como uma porta NOVA; para pôr a grade junto de uma porta que
 *   já está no mapa era preciso trocar o tipo à mão, escolher de novo a folha de dentro e ainda acertar de que lado da parede a grade fica.
 *   Nos mapas do usuário a 'Porta.035' (divisória de giro, Porta 12) aparece uma vez em cada cópia do prédio — fazer uma a uma não é prático.
 *
 * O que faz: na janela de Propriedades de qualquer porta (2D e 3D) entra a seção "🔒 Porta de grade junto (mesmo marco)":
 *   • escolhe-se o LADO da parede em que a grade fica (sul/norte numa parede leste–oeste; leste/oeste numa parede norte–sul; o norte é o
 *     alto do mapa 2D sem rotação) e, se quiser, "todas as portas com este nome" (as cópias do prédio);
 *   • a porta vira a Porta 19 ('grade_dupla') com a folha de dentro = o modelo que ela já era (quando esse modelo está na lista de folhas
 *     da Porta 19; senão a folha 'Padrão'), mesma largura/altura/posição; a grade vai para a face do lado pedido (gira o marco meia volta
 *     por 'anguloExtra' quando a face da frente aponta para o outro lado);
 *   • "Tirar a grade" desfaz: volta o tipo e a orientação de antes (guardados em 'gradeJunto343').
 *   Também por código: PortaGradeJunto343.aplicarPorNome(MapView._map, 'Porta.035', 'sul').
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const FOLHAS_DENTRO = ['padrao', 'madeira', 'metal', 'azul_visor_ret', 'azul_visor_oval', 'azul_lisa', 'preta_lambri', 'div_giro'];
  const NOMES = { sul: 'sul', norte: 'norte', leste: 'leste', oeste: 'oeste' }, OPOSTO = { sul: 'norte', norte: 'sul', leste: 'oeste', oeste: 'leste' };
  const esc = (s) => (window.Utils && Utils.escapeHtml ? Utils.escapeHtml(String(s)) : String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));

  /* para onde aponta a face da FRENTE do marco (a da grade): o +z local do marco, girado por rotY = −ângulo; no mapa, +y = sul */
  function frenteAponta(map, d) {
    const pos = window.Mapping && Mapping.resolveDoorWindowPos ? Mapping.resolveDoorWindowPos(map, d) : { angulo: d.angulo || 0 };
    const rotY = -(pos.angulo || 0), vx = Math.sin(rotY), vy = Math.cos(rotY);
    return Math.abs(vy) >= Math.abs(vx) ? (vy > 0 ? 'sul' : 'norte') : (vx > 0 ? 'leste' : 'oeste');
  }
  function ladosPossiveis(map, d) { const f = frenteAponta(map, d); return [f, OPOSTO[f]].sort((a, b) => (a === 'sul' || a === 'leste' ? -1 : 1) - (b === 'sul' || b === 'leste' ? -1 : 1)); }
  const normAng = (a) => { let v = a % (2 * Math.PI); if (v > Math.PI) v -= 2 * Math.PI; if (v <= -Math.PI) v += 2 * Math.PI; return Math.abs(v) < 1e-9 ? 0 : v; };

  function aplicar(map, d, lado) {
    if (!map || !d) return false;
    const possiveis = ladosPossiveis(map, d); if (possiveis.indexOf(lado) < 0) lado = possiveis[0];
    if (!d.gradeJunto343) d.gradeJunto343 = { tipoAntes: d.tipo, anguloExtraAntes: d.anguloExtra || 0, folhaDentroAntes: d.folhaDentro341 || null, folhaFrenteAntes: d.folhaFrente341 || null };
    if (d.tipo !== 'grade_dupla') { d.folhaDentro341 = FOLHAS_DENTRO.indexOf(d.tipo) >= 0 ? d.tipo : 'padrao'; d.tipo = 'grade_dupla'; }
    d.folhaFrente341 = 'grade';
    if (frenteAponta(map, d) !== lado) d.anguloExtra = normAng((d.anguloExtra || 0) + Math.PI);
    d.gradeJunto343.lado = lado;
    return true;
  }
  function tirar(map, d) {
    const g = d && d.gradeJunto343; if (!g) return false;
    d.tipo = g.tipoAntes || 'padrao'; d.anguloExtra = g.anguloExtraAntes || 0;
    if (g.folhaDentroAntes) d.folhaDentro341 = g.folhaDentroAntes; else delete d.folhaDentro341;
    if (g.folhaFrenteAntes) d.folhaFrente341 = g.folhaFrenteAntes; else delete d.folhaFrente341;
    delete d.gradeJunto343; return true;
  }
  const mesmoNome = (map, d) => (map.portas || []).filter((x) => x && x !== d && d.nome && x.nome === d.nome);
  function aplicarPorNome(map, nome, lado) { let n = 0; (map && map.portas || []).forEach((p) => { if (p && p.nome === nome && aplicar(map, p, lado)) n++; }); return n; }

  /* ─────────── janela de Propriedades da porta (2D e 3D) ─────────── */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const map = ctx._map, d = (map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      const junto = !!d.gradeJunto343, lados = ladosPossiveis(map, d), iguais = mesmoNome(map, d).length;
      const assin = [d.id, d.tipo, junto ? d.gradeJunto343.lado : '', lados.join(','), iguais, d.anguloExtra || 0].join('|'), atual = pn.querySelector('.pgj343');
      if (atual && atual.dataset.assin === assin) return; if (atual) atual.remove();
      if (d.tipo === 'grade_dupla' && !junto) return;   /* Porta 19 posta direto: já tem as próprias opções */
      const ladoAtual = junto ? d.gradeJunto343.lado : (lados.indexOf('sul') >= 0 ? 'sul' : lados[0]);
      let h = '<div class="map-panel-section-title">🔒 Porta de grade junto (mesmo marco)</div>'
        + '<label class="map-panel-field" title="De que lado da parede fica a grade de ferro (o norte é o alto do mapa 2D sem rotação). A porta que já existe fica do outro lado, no mesmo marco."><span>Lado da grade</span><select class="pgj343-lado">'
        + lados.map((l) => '<option value="' + l + '"' + (l === ladoAtual ? ' selected' : '') + '>' + NOMES[l] + '</option>').join('') + '</select></label>'
        + (iguais ? '<label class="map-panel-field" title="As cópias do prédio têm portas com o mesmo nome: marque para fazer em todas de uma vez"><span>Todas as ' + (iguais + 1) + ' portas de nome “' + esc(d.nome) + '”</span><input type="checkbox" class="pgj343-todas"></label>' : '')
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 2px">'
        + '<button type="button" class="btn secondary sm pgj343-por">' + (junto ? '↻ Aplicar o lado' : '🔒 Pôr a porta de grade junto') + '</button>'
        + (junto ? '<button type="button" class="btn secondary sm pgj343-tirar">Tirar a grade</button>' : '') + '</div>'
        + (junto ? '<div class="map-panel-hint" style="font-size:11px;opacity:.75">Grade no lado ' + NOMES[d.gradeJunto343.lado] + '; antes: ' + esc(d.gradeJunto343.tipoAntes || '') + '.</div>' : '');
      const box = document.createElement('div'); box.className = 'map-panel-section pgj343'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0'; box.innerHTML = h;
      const ref = pn.querySelector('.mg334'); if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const alvos = () => { const t = box.querySelector('.pgj343-todas'); return [d].concat(t && t.checked ? mesmoNome(map, d) : []); };
      const fim = (n, rot) => { try { ctx._saveMap && ctx._saveMap(rot); } catch (e) { /* ignora */ } try { window.Utils && Utils.toast && Utils.toast(rot + ': ' + n + ' porta(s).', { type: 'ok' }); } catch (e) { /* ignora */ } queueMicrotask(rodar); };
      box.querySelector('.pgj343-por').addEventListener('click', () => { const lado = box.querySelector('.pgj343-lado').value; let n = 0; alvos().forEach((p) => { if (aplicar(map, p, lado)) n++; }); fim(n, '🔒 Porta de grade junto (lado ' + NOMES[lado] + ')'); });
      const bt = box.querySelector('.pgj343-tirar'); if (bt) bt.addEventListener('click', () => { let n = 0; alvos().forEach((p) => { if (tirar(map, p)) n++; }); fim(n, '🔓 Grade tirada'); });
    });
  }
  window.PortaGradeJunto343 = { frenteAponta, ladosPossiveis, aplicar, tirar, aplicarPorNome, _rodar: rodar };
  if (typeof document !== 'undefined') setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 600);
})();
