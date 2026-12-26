/* =====================================================================================================================
 * js/usar-aparelho-379.js — [379ª] A TECLA E NOS APARELHOS QUE SÓ RESPONDIAM AO TOQUE NA TELA (window.UsarAparelho379)
 *
 * Pedido (literal): "Após fazer essa integração, continue com os testes que faltavam e novos testes que possam surgir." — o teste que faltava era
 * "tomadas e interruptores de andar alto por clique" e "elevador e escada entre andares da torre".
 *
 * DEFEITO: mirando num interruptor, no teclado do elevador, na botoeira, no painel da cabine, na central de alarme, na catraca, no monitor das câmeras,
 * na cancela, no relógio de ponto ou nas louças do banheiro, a tecla E não oferecia nada, e dois cliques só abriam a janela de informações.
 * CAUSA: a ação desses aparelhos fica no "clique 3D" do tipo (clique3D / onModelClick). Desde que o clique simples passou a prender o mouse e os dois
 * cliques viraram "informações" (165ª/166ª), só o toque no celular ainda chegava lá. O comentário da 313ª já dizia "o clique (e a tecla E) aciona", mas
 * a tecla nunca foi ligada.
 *
 * O QUE FAZ: registra essas ações na lista geral da tecla E (js/interacao.js), com o nome do que vai acontecer. São ações de RESERVA: só aparecem quando a
 * peça não tem outra ação própria (telefone, PC, ar-condicionado e afins ficam como estão). Exceções: no quadro de luz, abrir a porta e mexer nos
 * disjuntores são coisas diferentes; no interruptor e na tomada, acionar vem antes de tirar a placa. Nesses, as duas entram na lista. Quem executa continua sendo o clique 3D de cada aparelho.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.UsarAparelho379) return;
  const eletricaLigada = (m) => !!(window.Eletrica && m && m.eletrica && m.eletrica.ativo);
  const eD = (o) => { try { return Eletrica.eDe(o) || {}; } catch (e) { return o.eletrica || {}; } };
  /** está dentro desta cabine? (prédio em peças: o controlador do prédio; cabine solta: o teste do próprio Ver em 3D) */
  function dentroDaCabine(o, view) {
    try { const M = window.ModularBuildingEngine; if (o.edificioId && M && M.cabineDaCamera) { const c = M.cabineDaCamera(view); return !!c && c.id === o.id; } return !!(view && view._jogadorDentroDaCabine && view._jogadorDentroDaCabine(o)); } catch (e) { return false; }
  }
  /* o que a tecla E vai fazer em cada tipo: texto fixo ou função (o, view, mapa) → texto | null (null = nada a fazer agora) */
  const FIXOS = {
    'elevador-teclado': (o) => (o.edificioId && o.edificio ? 'digitar o andar de destino (elevador)' : null),
    'elevador-botao-chamada': (o) => (o.chamando ? null : 'chamar o elevador'),
    'elevador-cabine': (o, view) => (dentroDaCabine(o, view) ? 'escolher o andar (painel do elevador)' : null),
    disjuntor: (o, v, m) => (eletricaLigada(m) ? 'abrir os disjuntores' : o.ligado === false ? 'ligar o disjuntor' : 'desligar o disjuntor'),
    'quadro-distribuicao': (o, v, m) => (eletricaLigada(m) ? 'abrir os disjuntores' : null),
    alarme_central: 'abrir a central de alarme', catraca: 'abrir o controle de acesso', leitor_biometrico: 'abrir o controle de acesso', monitor_cftv: 'ver as câmeras',
    cancela_auto: (o) => { try { const g = window.GateManager && GateManager.get(o.id), d = g && g.dados(); return d && d.aberta ? 'fechar a cancela' : 'abrir a cancela'; } catch (e) { return 'abrir ou fechar a cancela'; } },
    servidor_dns: 'abrir o painel do servidor DNS', nas_storage: 'abrir o painel do armazenamento', firewall_utm: 'abrir o painel do firewall', relogio_ponto: 'bater o ponto',
    vaso_caixa_acoplada: 'dar a descarga', vaso_valvula: 'dar a descarga', vaso_caixa_elevada: 'dar a descarga', vaso_caixa_externa: 'dar a descarga', mictorio_coletivo: 'dar a descarga',
    lavatorio_suspenso: 'abrir a torneira', bancada_cubas: 'abrir a torneira', secador_maos: 'secar as mãos',
    dispenser_papel_higienico: 'pegar papel higiênico', suporte_papel_higienico: 'pegar papel higiênico', dispenser_sabonete: 'pegar sabonete', dispenser_papel_toalha: 'pegar papel toalha',
  };
  function rotulo(o, view) {
    if (!o || !o.tipo) return null; const m = (view && view._map) || null, f = FIXOS[o.tipo]; if (f) return typeof f === 'function' ? f(o, view, m) : f;
    const cl = window.Eletrica && Eletrica.classeDe ? Eletrica.classeDe(o.tipo) : null;
    if (cl === 'interruptor') { const lig = eletricaLigada(m) ? eD(o).ligado !== false : o.ligado !== false; return (lig ? 'desligar' : 'ligar') + ' (interruptor)'; }
    if (cl === 'tomada' && eletricaLigada(m)) return (eD(o).aparelhoLigado ? 'desligar' : 'ligar') + ' o aparelho desta tomada';
    if (cl === 'aparelho' && eletricaLigada(m)) return (eD(o).ligado !== false ? 'desligar' : 'ligar') + ' o aparelho';
    return null;
  }
  /** o mesmo caminho do clique: elétrica → clique 3D do tipo → modelo do tipo */
  function usar(o, view) {
    const V = view || window.View3D, OA = window.ObjectAssets; if (!V || !OA) return false; const vivo = ((V._map && V._map.objects) || []).find((x) => x.id === o.id) || o;
    const ir = () => { try { return !!OA.dispatchClick3D(vivo.tipo, vivo, { view3d: V, DB: window.DB, Utils: window.Utils, map: V._map }); } catch (e) { console.warn('[379ª] usar aparelho', e); return false; } };
    if (OA.ensureModelLoaded && !(OA.getModel && OA.getModel(vivo.tipo)) && /^(disjuntor|interruptor|elevador)/.test(vivo.tipo)) { Promise.resolve(OA.ensureModelLoaded(vivo.tipo)).then(ir, ir); return true; }   /* o arquivo do modelo é lido uma vez; sem isto o 1º E cairia no cartão genérico */
    return ir();
  }
  const def = (id, prioridade, reserva, serve) => ({ id, prioridade, reserva379: reserva, alvo(m, view) { const o = m && m.obj; if (!o || !serve(o) || (view && view._modelarObjetosHabilitado)) return null; const r = rotulo(o, view); return r ? { rotulo: r, executar: () => usar(o, view) } : null; } });
  (function registrar(n) {
    if (!window.Interacao || !Interacao.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 200); return; }
    if (Interacao.handlers.some((h) => h.id === 'usar-379')) return;
    const quadro = (o) => o.tipo === 'disjuntor' || o.tipo === 'quadro-distribuicao', placa = (o) => { const c = window.Eletrica && Eletrica.classeDe ? Eletrica.classeDe(o.tipo) : null; return c === 'interruptor' || c === 'tomada'; };
    /* interruptor e tomada: antes de "desencaixar a placa" (prioridade 6, js/eletrica/placa-abrir-377.js). Com a mira na moldura, o E tirava a placa sem nem oferecer acender a luz; na tecla, aciona direto */
    Interacao.registrar(def('placa-379', 7, false, placa)); Interacao.registrar(def('quadro-379', -5, false, quadro)); Interacao.registrar(def('usar-379', -100, true, (o) => !quadro(o) && !placa(o)));
    /* termostato: só se mexia na temperatura pela janela de propriedades do mapa; um grau por vez, de 16 a 30 °C, como no campo de lá */
    [-1, 1].forEach((d) => Interacao.registrar({ id: 'termostato-379' + (d < 0 ? 'frio' : 'quente'), prioridade: d < 0 ? 4 : 3, alvo(m, view) {
      const o = m && m.obj; if (!o || o.tipo !== 'termostato' || (view && view._modelarObjetosHabilitado) || !window.InfraTipos) return null; const a = o.hvac && o.hvac.setpoint != null ? +o.hvac.setpoint : 22, v = Math.max(16, Math.min(30, a + d)); if (v === a) return null; const t = String(v).replace('.', ',') + ' °C';
      return { rotulo: (d < 0 ? 'mais frio: ' : 'mais quente: ') + t, executar: () => { InfraTipos.gravar(o.id, 'hvac', { setpoint: v }, { refazer: false }); try { Utils.toast('🌡️ Termostato em ' + t, { duration: 1400 }); } catch (e) { /* ignora */ } } };
    } }));
  })(0);
  window.UsarAparelho379 = { rotulo, usar, FIXOS, dentroDaCabine };
})();
