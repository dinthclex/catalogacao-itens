/* js/opcoes-por-modelo.js — [335ª] cada opção da janela de PORTA e de JANELA vale só para os modelos certos (window.OpcoesPorModelo335).
 *
 * Pedido (334ª, pendente; 335ª: "Tudo o que ficou pendente da última rodada faça. Desta vez, finalize tudo"): conferir, na mesa, na porta e
 * na janela, que cada opção aparece/vale só para os tipos e modelos em que ela faz efeito.
 *
 * Conferência (varredura de todos os 19 tipos de porta, 15 de janela e 37 modelos de mesa — t/t335-audit*.js):
 *   • MESA: as seções próprias (caixas de tomadas da Mesa 3, estantes da Mesa 10, lado da Mesa 10/19, tomadas das Mesas 25/26, passa-fios
 *     da Mesa 28) já aparecem só no modelo delas — nada a mudar.
 *   • JANELA: as seções de folhas já seguem o tipo; "Bandeira" já fica desativada onde não cabe. Faltava avisar que as janelas de VIDRO
 *     FIXO (Janelas 9 a 12) não abrem: "Aberta (3D)" nelas só abre o vão na parede.
 *   • PORTA: todos os campos apareciam em todos os tipos. Agora o campo que não faz efeito no tipo escolhido fica DESATIVADO, apagado e com
 *     o motivo em amarelo (ex.: "Porta 14 — módulo de passagem: não tem folha"). Nada é apagado dos dados: trocando o tipo, volta a valer.
 *       – Porta 14 (divisória, vão livre): sem folha → abertura, abre para, postigo, mola, braço, calço, aberta/ângulo, maçaneta,
 *         acabamento e cor da folha, trancada e as medidas da folha.
 *       – Porta 13 (divisória de correr): não gira → "Abre para", mola, braço e calço; postigo e maçaneta trocáveis não se aplicam (folha
 *         de correr com puxador do modelo); "Abertura" vira o lado para onde a folha corre e o ângulo, a fração aberta (90° = toda aberta).
 *       – Postigo: não nas portas que já têm vidro/visor (Portas 4, 8, 9, 10), na de X em relevo (5), na de veneziana (15) e na de grade (19).
 *       – Bandeira: não na Porta 4 (a bandeira maxim-ar já é parte do modelo) nem na Porta 16 (a placa metálica ocupa o alto do vão).
 *       – Marco "Sem marco": largura do montante, profundidade e tom do marco não se aplicam.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const POSTIGO_NAO = { aluminio_vidro_bandeira: 'a folha já é de vidro', azul_visor_ret: 'a folha já tem visor de vidro', azul_visor_oval: 'a folha já tem visor de vidro', azul_visor_oval_dupla: 'a folha já tem visor de vidro', metal_amarela_x: 'a folha tem o X em relevo', metal_veneziana_baixa: 'a folha é de veneziana', grade_dupla: 'porta de grade', div_correr: 'folha de correr', div_vao: 'não tem folha' };
  const BANDEIRA_NAO = { aluminio_vidro_bandeira: 'a bandeira maxim-ar já é parte do modelo', metal_amarela_cadeado: 'a placa metálica ocupa o alto do vão' };
  const JANELA_FIXA = { madeira_1vidro: 1, madeira_2vidros: 1, madeira_3relevos: 1, madeira_1vidro_relevos: 1 };

  function estilo() {
    if (document.getElementById('opm335-css')) return;
    const st = document.createElement('style'); st.id = 'opm335-css';
    st.textContent = '.opm335-off{opacity:.45}.opm335-off input,.opm335-off select{pointer-events:none}.opm335-nota{display:block;font-size:11px;color:#facc15;opacity:1;font-weight:400;margin-top:1px}';
    (document.head || document.documentElement).appendChild(st);
  }
  /** desativa (motivo) ou reativa (null) o campo; só reativa o que este módulo desativou */
  function marcar(ctl, motivo, soNota) {
    if (!ctl) return; const lab = ctl.closest('label.map-panel-field, .map-panel-field, label') || ctl.parentElement; if (!lab) return;
    let n = lab.querySelector(':scope > .opm335-nota');
    if (motivo) {
      if (soNota) { lab.classList.remove('opm335-off'); lab.querySelectorAll('[data-opm335]').forEach((i) => { i.disabled = false; delete i.dataset.opm335; }); }
      if (!soNota) { lab.classList.add('opm335-off'); lab.querySelectorAll('input,select,button').forEach((i) => { if (!i.disabled) { i.disabled = true; i.dataset.opm335 = '1'; } }); }
      if (!n) { n = document.createElement('span'); n.className = 'opm335-nota'; lab.appendChild(n); }
      const t = (soNota ? '' : 'Não se aplica: ') + motivo; if (n.textContent !== t) n.textContent = t;
      lab.title = (soNota ? '' : 'Não se aplica a este modelo — ') + motivo;
    } else {
      lab.classList.remove('opm335-off'); lab.querySelectorAll('[data-opm335]').forEach((i) => { i.disabled = false; delete i.dataset.opm335; }); if (n) n.remove();
    }
  }
  /** tipo do elemento: o do dado (a lista mostra "✏️ Personalizado" quando as medidas diferem das do tipo) */
  function tipoDe(pn, kind) {
    const s = pn.querySelector(kind === 'porta' ? '#porta-tipo' : '#janela-tipo'), id = pn.dataset.entityId;
    const ms = [window.MapView && MapView._map, window.View3D && View3D._map].filter(Boolean);
    for (const m of ms) { const el = ((kind === 'porta' ? m.portas : m.janelas) || []).find((x) => x && String(x.id) === String(id)); if (el) return el.tipo || 'padrao'; }
    return s && s.value !== '__personalizado' ? s.value : 'padrao';
  }
  const rotuloTipo = (pn, t) => { const s = pn.querySelector('#porta-tipo, #janela-tipo'); const o = s && [...s.options].find((x) => x.value === t); return o ? o.textContent.trim().split(' — ')[0] : ''; };
  function campoPorRotulo(pn, re) { const l = [...pn.querySelectorAll('label.map-panel-field, .map-panel-field')].find((x) => re.test((x.querySelector('span') || x).textContent || '')); return l && l.querySelector('input,select'); }

  function porta(pn) {
    if (!pn.querySelector('#porta-tipo')) return; const t = tipoDe(pn, 'porta'), nome = rotuloTipo(pn, t);
    const vao = t === 'div_vao', correr = t === 'div_correr', semFolha = vao ? nome + ' — módulo de passagem: não tem folha' : null;
    const naoGira = correr ? nome + ' — porta de correr: a folha não gira' : null;
    const q = (sel) => pn.querySelector(sel);
    marcar(q('#porta-abertura'), semFolha || (correr ? 'na porta de correr, é o lado para onde a folha corre' : null), !semFolha && correr);
    marcar(q('#porta-sentido'), semFolha || (correr ? nome + ' — a folha corre sempre pela frente do trilho' : null));
    marcar(q('#porta-postigo'), semFolha || (POSTIGO_NAO[t] ? nome + ' — ' + POSTIGO_NAO[t] : null));
    marcar(q('#porta-bandeira'), BANDEIRA_NAO[t] ? nome + ' — ' + BANDEIRA_NAO[t] : null);
    pn.querySelectorAll('#porta-molaPorta, #porta-calcoPorta, [id^="porta-mola"], [id^="porta-calco"]').forEach((c) => marcar(c, semFolha || naoGira));
    marcar(q('#porta-aberta'), semFolha);
    marcar(q('.pa334-max'), semFolha || (correr ? 'na porta de correr, 90° = toda aberta' : null), !semFolha && correr);
    marcar(q('.pa334-ang'), semFolha);
    marcar(q('.mg334-mac'), semFolha || (correr ? nome + ' — folha de correr com o puxador do modelo' : null));
    marcar(q('.mg334-ac'), semFolha); marcar(q('.mg334-c'), semFolha);
    const tr = pn.querySelector('.ch281 input, .ch281 select'); marcar(tr, semFolha);
    pn.querySelectorAll('.mfv335 .mfv-n').forEach((c) => { const r = ((c.closest('label') || {}).textContent || ''); if (/folha|Folga/i.test(r)) marcar(c, semFolha); });
    /* marco "Sem marco": os campos de medida/tom do marco não se aplicam */
    const modo = q('.mfv-modo'), sem = modo && modo.value === 'sem';
    pn.querySelectorAll('.marco331 input, .marco331 select').forEach((c) => { if (c.classList.contains('mfv-modo') || c.closest('.mfv335')) return; marcar(c, sem ? 'o marco está em "Sem marco"' : null); });
  }
  function janela(pn) {
    if (!pn.querySelector('#janela-tipo')) return; const t = tipoDe(pn, 'janela');
    marcar(pn.querySelector('#janela-aberta'), JANELA_FIXA[t] ? rotuloTipo(pn, t) + ' — vidro fixo: não abre; "Aberta" só abre o vão na parede (3D)' : null, true);
  }
  function rodar() {
    estilo();
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => { try { porta(pn); } catch (e) { /* ignora */ } });
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => { try { janela(pn); } catch (e) { /* ignora */ } });
  }
  setInterval(rodar, 700);
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.closest && t.closest('.map2d-props-panel[data-panel-type="porta"], .map2d-props-panel[data-panel-type="janela"]')) setTimeout(rodar, 60); }, true);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.OpcoesPorModelo335 = { rodar, marcar, POSTIGO_NAO, BANDEIRA_NAO, JANELA_FIXA };
})();
