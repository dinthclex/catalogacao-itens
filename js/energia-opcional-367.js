/* js/energia-opcional-367.js — [367ª rodada, lote 4] "FUNCIONA MESMO SEM ENERGIA ELÉTRICA" em todos os objetos que dependem de energia
 *
 * Pedido (verbatim): "Todos os objetos que dependem de eletricidade devem ter uma opção nas propriedades para funcionarem mesmo sem energia
 * elétrica. Informe quantos tipos de objetos são esses."
 *
 * Quem depende de energia no app (cada sistema decide a energia de um jeito):
 *  • Simulação elétrica (js/eletrica): luminárias e aparelhos (ar-condicionado, chuveiro, motor…) só funcionam com o circuito energizado;
 *  • Simulador de PC (PCSim): tudo que tem porta 'ac' de ENTRADA (gabinetes, monitores, impressoras, projetor, switches, nobreaks, storage,
 *    TVs, roteadores…) segue o cabo de força até a tomada;
 *  • Infraestrutura (InfraRede): câmeras, alarme, catraca, leitor biométrico, cancela… (fonte própria, PoE ou tomada);
 *  • Eletrodomésticos com simulação (máquina de lavar — já tinha "Funciona sem energia elétrica ligada" na 360ª) e o micro-ondas (367ª).
 * A opção nova fica no painel de propriedades de TODOS eles (obj.semEnergia367 = true) e é respeitada pelos quatro sistemas acima:
 *  – PCSim.fonteDeEnergia devolve { ok: true, semEnergia: true } (vale para o PC ligar, monitor acender, impressora, projetor…);
 *  – InfraRede.energizado ganha uma fonte extra (InfraRede.fontesExtras);
 *  – a cascata elétrica marca o aparelho/luminária como alimentado (estado.res.alimentados) antes de aplicar no 2D/3D/painel;
 *  – prédios/lojas da cidade (Kit: estacionamento, residencial, lan house, lavanderia e as máquinas dela) ignoram a falta de energia da cidade;
 *  – na máquina de lavar a opção é a mesma de antes (semEnergiaOk360), sincronizada.
 * Energia367.tipos() lista os tipos (é a contagem do relatório). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TOMADA = /tomada|interruptor|disjuntor|quadro-distribuicao|regua|filtro-linha|extensao/i;
  const EXTRA = { 'micro-ondas': 'Micro-ondas', 'maquina-lavar': 'Máquina de lavar' };
  const temAcEntrada = (o) => { try { const S = window.PCSim; if (!S || !S.portas) return false; return (S.portas(o) || []).some((p) => p && p.tipo === 'ac' && !p.saida && !(S.ehSaidaAc && S.ehSaidaAc(o, p))); } catch (e) { return false; } };
  /** De qual sistema vem a energia do objeto (null = não depende de energia) */
  function sistema(o) {
    if (!o || !o.tipo || TOMADA.test(o.tipo)) return null;
    if (EXTRA[o.tipo]) return 'eletro';
    try { const E = window.Eletrica; const c = E && E.classeDe && E.classeDe(o.tipo); if (c === 'lampada' || c === 'aparelho') return 'eletrica'; } catch (e) { /* ignora */ }
    try { const K = window.Kit; if (K && K.INST && K.INST[o.tipo]) return 'cidade'; } catch (e) { /* ignora */ }
    try { const I = window.InfraRede; if (I && I.def && I.def(o)) return 'infra'; } catch (e) { /* ignora */ }
    if (temAcEntrada(o)) return 'pc';
    return null;
  }
  const depende = (o) => !!sistema(o);
  const ligadoSem = (o) => !!(o && (o.semEnergia367 || (o.tipo === 'maquina-lavar' && o.semEnergiaOk360 !== false)));

  /** Lista dos tipos registrados que dependem de energia (para o relatório): [{ tipo, nome, sistema }] */
  function tipos() {
    const OT = window.ObjectTypes, ids = OT ? (OT._order || Object.keys(OT._defs || {})) : [], out = [];
    ids.forEach((t) => {
      const def = OT.get ? OT.get(t) : null, s = sistema({ tipo: t, id: '__e367', x: 0, y: 0 });
      if (s) out.push({ tipo: t, nome: (def && (def.label || def.nome || def.rotulo)) || t, sistema: s });
    });
    return out;
  }

  // ─────────────────────────── painel de propriedades ───────────────────────────
  function htmlPainel(o) {
    if (!depende(o) || o.tipo === 'maquina-lavar') return '';   /* a máquina de lavar já mostra a mesma opção no bloco dela */
    return '<div class="map-panel-section en367"><label style="display:flex;gap:6px;align-items:flex-start;font-size:12px" title="Para cenários simulados: o aparelho liga e funciona sem cabo, sem tomada e sem circuito energizado (simulação elétrica, simulador de PC e infraestrutura)">'
      + '<input type="checkbox" data-en367="1"' + (o.semEnergia367 ? ' checked' : '') + '> <span>⚡ <b>Funciona mesmo sem energia elétrica</b><br><span style="opacity:.7">ignora cabo de força, tomada, disjuntor e falta de luz</span></span></label></div>';
  }
  function wirePainel(panel, o, salvarCampo) {
    const cb = panel && panel.querySelector('[data-en367]'); if (!cb) return;
    cb.addEventListener('change', () => {
      const v = !!cb.checked;
      if (typeof salvarCampo === 'function') salvarCampo({ semEnergia367: v }); else o.semEnergia367 = v;
      reavaliar();
    });
  }
  function reavaliar() {
    try { const E = window.Eletrica; if (E && E.estado && E.aplicar) E.aplicar(); } catch (e) { /* ignora */ }
    try { const S = window.PCSim; if (S && S.atualizarTudo) S.atualizarTudo(); } catch (e) { /* ignora */ }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
  }

  // ─────────────────────────── ganchos nos sistemas de energia ───────────────────────────
  function ganchoPC() {
    const S = window.PCSim; if (!S || !S.fonteDeEnergia) return false; if (S._en367) return true; S._en367 = true;
    const f0 = S.fonteDeEnergia;
    S.fonteDeEnergia = function (map, obj, prof) { if (obj && obj.semEnergia367) return { ok: true, semCabo: true, semEnergia: true }; return f0.call(this, map, obj, prof); };
    return true;
  }
  function ganchoInfra() {
    const I = window.InfraRede; if (!I || !I.fontesExtras) return false; if (I._en367) return true; I._en367 = true;
    I.fontesExtras.unshift((map, o) => (o && o.semEnergia367 ? { ok: true, fonte: 'simulada', motivo: 'Funciona mesmo sem energia elétrica (opção do objeto).' } : null));
    return true;
  }
  function ganchoEletrica() {
    const E = window.Eletrica; if (!E || !E.aplicar) return false; if (E._en367) return true; E._en367 = true;
    const a0 = E.aplicar;
    E.aplicar = function () {
      try {
        const st = this.estado, res = st && st.res, map = this.mapaAtivo && this.mapaAtivo();
        if (res && res.alimentados && map && st.mapaId === map.id) (map.objects || []).forEach((o) => { if (o && o.semEnergia367 && depende(o)) res.alimentados.add(o.id); });
      } catch (e) { /* ignora */ }
      return a0.apply(this, arguments);
    };
    return true;
  }
  function ganchoLavadora() {
    /* a máquina de lavar decide pelo semEnergiaOk360 (padrão: funciona). Quem marcar a opção nova nela (ex.: colando propriedades) também vale */
    const L = window.Eletrodomesticos; if (!L || !L.recursosLav) return false; if (L._en367) return true; L._en367 = true;
    const r0 = L.recursosLav; L.recursosLav = function (o) { if (o && o.semEnergia367) { const s = o.semEnergiaOk360; o.semEnergiaOk360 = true; try { return r0.call(this, o); } finally { o.semEnergiaOk360 = s; } } return r0.call(this, o); };
    return true;
  }
  function ganchoKit() {
    /* prédios e lojas "da cidade" (estacionamento, residencial, lan house, lavanderia e as máquinas dela): energia da rede da cidade no lote */
    const K = window.Kit; if (!K || !K.energia) return false; if (K._en367) return true; K._en367 = true;
    const e0 = K.energia; K.energia = function (o) { if (o && o.semEnergia367 && o.ligado !== false) return true; return e0.apply(this, arguments); };
    return true;
  }
  let n = 0;
  (function tentar() { const ok = [ganchoPC(), ganchoInfra(), ganchoEletrica(), ganchoLavadora(), ganchoKit()]; if (ok.some((x) => !x) && ++n < 100) setTimeout(tentar, 400); })();

  window.Energia367 = { sistema, depende, ligadoSem, tipos, htmlPainel, wirePainel, reavaliar };
})();
