/* =====================================================================================================================
 * [213ª] RUNTIME DOS PRÉDIOS DE PEÇAS (ModularBuildingEngine + perfil 'arranha-ceu').
 *
 * Pedidos verbatim atendidos aqui: "Faça uma otimização para quando se está dentro do prédio." · "Os elevadores devem ser funcionais, deve ter
 * teclado usável dentro e fora, sistema de acionamento para ir de um andar para o outro, sala de máquinas no terraço." · "Deve haver recepção
 * com recepcionista robô com algumas frases pré-definidas (use o sistema de som que já está implementado)" · "No 'Ver em 3D', ao usar o
 * 'Apagar' [...] e apontar para uma parede do prédio, deve excluir só aquela parede".
 *
 * 1. CORTE POR ANDAR (window.CullingPredial — chamado pelo Engine3D.render depois do corte por distância/setor):
 *      • DENTRO do prédio: só o andar da câmera e os vizinhos (±1) são desenhados; o resto do prédio (paredes, lajes, móveis, equipamentos)
 *        some — dentro de um andar não se vê os outros (a laje e o forro tampam), então é só custo de GPU poupado.
 *      • FORA: a "casca" (lajes, pilares, vigas, pele de vidro, platibanda) aparece; o interior só nos andares perto da altura da câmera e a
 *        menos de 35 m (dá para ver pela fachada de vidro); os SUBSOLOS ficam ocultos (o chão do mundo não tem profundidade e os mostraria).
 *    E CONSTRUÇÃO SOB DEMANDA (stream): ao abrir o 3D, o interior dos andares longe da câmera NÃO é montado — cada andar é construído, aos
 *    poucos (≈ 6 ms por quadro), quando a câmera chega perto ou quando uma câmera de CFTV daquele andar está sendo vista no monitor.
 * 2. SUBSOLOS: Mapping.alturaDoPiso enxerga superfícies abaixo do chão dentro do prédio (lajes, escadas e rampas dos subsolos).
 * 3. ELEVADORES: teclado de despacho por destino no hall (clique → teclado numérico; também pelo teclado do computador), casa de máquinas
 *    viva (polias girando a ω = v/r, visor do quadro de comando com andar e sentido, ronco do motor posicional, gongo na chegada).
 * 4. ROBÔ RECEPCIONISTA: cumprimenta quem se aproxima e fala frases prontas (voz pt-BR do navegador + gongo posicional do sistema de som
 *    UnifiedAudioManager + balão de texto); clique nele para a próxima frase.
 * 5. APAGAR no 3D: peça de prédio sai sozinha (só as malhas dela), sem reconstruir a cena inteira; os grafos do prédio são refeitos.
 * 6. 2D: filtro "Andar mostrado no 2D" do totem (os andares deixam de ficar sobrepostos) e Mapping.getPisos/getAndarDaEntidade por andar.
 * 7. Andar efetivo (Mapping.andarEfetivo): peças do prédio usam piso 0 + elevação absoluta; quem compara "mesmo andar" (tomada mais próxima,
 *    cômodo do fan coil, consumível do banheiro) passa a usar o andar do prédio.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MB = () => window.ModularBuildingEngine;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, tipo) => { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t); };
  const altPiso = (map) => (map && +map.alturaPiso) || 2.8;

  // ═════════════════════════════ 0. ANDAR EFETIVO ═════════════════════════════
  const andarEfetivo = (o) => (o && o.edificioId && o.edificio && typeof o.edificio.andar === 'number' ? o.edificio.andar : (o && o.piso) || 0);
  /** [378ª] dois objetos no mesmo andar. No prédio de peças vale o andar dele; fora dele, o piso e a altura. CAUSA de existir: quem só comparava `piso`
   *  achava que tudo o que está no prédio é do térreo (as peças têm todas piso 0), e pegava a TV, o PC ou a luminária de outro andar. */
  const mesmoAndar = (a, b) => { if (!a || !b) return false; if (a.edificioId && a.edificioId === b.edificioId) return andarEfetivo(a) === andarEfetivo(b); return (a.piso || 0) === (b.piso || 0) && Math.abs((+a.elevacao || 0) - (+b.elevacao || 0)) < 2.6; };
  /** [378ª] a parede, o cômodo ou a porta `w` (esses têm o número do andar em `piso`) é do andar onde está o objeto `o`? */
  const noAndarDe = (w, o) => ((w && w.piso) || 0) === andarEfetivo(o);
  /** [378ª] altura da base do objeto acima do piso do andar dele (nos prédios de peças a elevação é contada a partir da rua) */
  const alturaNoAndar = (map, o) => (+o.elevacao || 0) - (andarEfetivo(o) - (o.piso || 0)) * ((map && map.alturaPiso) || 2.8);
  function ganchoMapping() {
    const M = window.Mapping; if (!M || M._cpGancho) return; M._cpGancho = true;
    M.andarEfetivo = andarEfetivo; M.mesmoAndar = mesmoAndar; M.noAndarDe = noAndarDe; M.alturaNoAndar = alturaNoAndar;
    /* getPisos: as lajes de um prédio de peças são vários retângulos por andar (furos de escadas/poços) e há patamares de escada do tipo
       'piso' — conta UMA laje por andar do prédio (as outras peças 'piso' do prédio não são andares) */
    const gp = M.getPisos.bind(M);
    M.getPisos = function (map) {
      const lista = gp(map); if (!lista.some((o) => o.edificioId)) return lista; const vistos = new Set();
      return lista.filter((o) => { if (!o.edificioId) return true; if (!o.edificio || o.edificio.papel !== 'laje') return false; const k = o.edificioId + ':' + o.edificio.andar; if (vistos.has(k)) return false; vistos.add(k); return true; });
    };
    const ga = M.getAndarDaEntidade.bind(M);
    M.getAndarDaEntidade = function (entity, map) {
      if (!entity || !entity.edificioId || !entity.edificio) return ga(entity, map);
      const pisos = this.getPisos(map); if (!pisos.length) return null; const y = entity.edificio.andar * altPiso(map) + 0.05; let idx = 0;
      for (let i = 0; i < pisos.length; i++) { if (this._alturaBasePiso(pisos[i]) <= y + 0.2) idx = i; else break; } return idx;
    };
  }

  // ═════════════════════════════ 1. CORTE POR ANDAR + CONSTRUÇÃO SOB DEMANDA ═════════════════════════════
  /* peças sempre montadas: a casca vista de fora e o que precisa de malha para funcionar (cabines que andam, câmeras do CFTV, máquinas) */
  const CASCA = new Set(['laje', 'identidade', 'fachada', 'platibanda', 'arrimo', 'casa-maquinas', 'casa-escada', 'rampa', 'chiller', 'reservatorio']);
  /* dentro do prédio, nos andares VIZINHOS (±1) só a estrutura e as escadas aparecem (vê-se pela escada/poço); móveis e equipamentos só no andar da câmera */
  const VIZINHO = new Set(['laje', 'pilar', 'viga', 'fachada', 'escada', 'patamar', 'escada-bomba', 'nucleo', 'rampa', 'cabine', 'arrimo', 'porta']);
  /* peças pequenas (tomada, interruptor, mouse, teclado, termostato…): só a menos de 16 m da câmera — a mais disso ocupam < 1 pixel */
  const raioPequeno = (n) => { const pk = n.userData && n.userData.pick; if (pk && pk.radius) return pk.radius < 0.35; let r = null; n.traverse((x) => { if (r == null && x.userData && x.userData.pick && x.userData.pick.radius) r = x.userData.pick.radius; }); return r != null && r < 0.35; };
  const pequeno = (r) => { const m = Math.max(+r.largura || 0, +r.profundidade || 0, +r.altura || 0); return m > 0 && m < 0.6; };
  const SEMPRE = new Set(['laje', 'identidade', 'pilar', 'viga', 'rampa', 'cabine', 'camera', 'chiller', 'reservatorio', 'maquina', 'limitador', 'comando', 'casa-maquinas', 'casa-escada']);
  /* [232ª] "Nos prédios de peças, as peças de dentro não devem entrar na cena, apenas quando se estiver dentro do prédio." — com a câmera FORA
     só existem na cena as peças EXTERNAS (abaixo); todo o resto (lajes, pilares, núcleo, portas internas, móveis, instalações…) nem é montado,
     e é desmontado (dispose) ao sair. Dentro: só o andar da câmera e os vizinhos (±1). Prédio de pele de vidro: por fora, a casca opaca
     (od-setores.js) substitui também a fachada. */
  const EXT_SEMPRE = new Set(['identidade', 'platibanda', 'arrimo', 'casa-maquinas', 'casa-escada', 'rampa', 'chiller', 'reservatorio', 'maquina', 'comando', 'limitador', 'cabine', 'camera', 'cftv']);
  /* [304ª] pedido verbatim: "mesmo ativando a opção 'A distância de renderização manda', os objetos não estam sendo renderizados até a
     distância escolhida em 'Distância de renderização'. [...] os pisos até são renderizados distantes, porém os pilares não." — num prédio
     de peças SEM a casca opaca de vidro (dá para ver dentro), com a distância mandando, a ESTRUTURA (lajes, pilares e vigas) de todos os
     andares acima do chão é montada e desenhada vista de fora, até a distância de renderização. Móveis e equipamentos seguem por andar. */
  const ESTRUTURA_304 = new Set(['laje', 'pilar', 'viga']);
  const distManda304 = () => { const c = (window.MapConfig && MapConfig._cache) || {}; if (c.distanciaManda299 === false) return 0; const rd = Math.max(3, +c.renderDistance || 42), far = Number.isFinite(+c.cameraZFar) && +c.cameraZFar > 0 ? +c.cameraZFar : Infinity; return Math.min(rd, far); };
  /* [378ª] pedido: "Faça um projeto com todas as otimizações possíveis […] Faça andares com escritórios, outros tipos de salas […] O objetivo é usar todos
     os itens do catálogo de objetos". Causa medida (torre de 13 andares, 7.179 objetos): ao abrir o 3D DENTRO do prédio, o andar da câmera e os dois
     vizinhos eram montados de uma vez, antes do primeiro quadro (mais de 90 s parado, até a aba ficar sem memória), e os móveis dos andares vizinhos
     ocupavam memória sem nunca aparecer. Agora (MapConfig.predioMontagem378):
       'perto'    (padrão) — na hora só a estrutura do andar (paredes, lajes, portas, escadas) e o que está a 4 m; o resto entra por quadro, do mais
                  perto ao mais longe, até o raio de carga ("Carregar só até a distância de corte" e "montar só o que está perto"); dos vizinhos, só a
                  estrutura que aparece pela escada; ao subir ou descer a escada, os móveis do próximo andar já começam a entrar;
       'vizinhos' — também os móveis dos andares vizinhos, depois do andar da câmera (chega pronto; usa cerca do triplo da memória);
       'tudo'     — os três andares de uma vez ao abrir. */
  const modoPredio = () => { const v = ((window.MapConfig && MapConfig._cache) || {}).predioMontagem378; return v === 'tudo' || v === 'vizinhos' ? v : 'perto'; };
  const ehEstrutura = (e, kind) => kind === 'wall' || kind === 'porta' || kind === 'janela' || VIZINHO.has(e.edificio.papel) || CASCA.has(e.edificio.papel);
  const CEL_M = 8, NA_HORA_M = 4;
  /** raio (m) dos móveis dentro do prédio: o mesmo raio de carga do resto do mapa (Infinity = o andar inteiro). */
  const raioMoveis = (eng) => { try { const r = window.SceneStreamer && SceneStreamer.raioCarga ? SceneStreamer.raioCarga(eng) : Infinity; return r > 0 ? r : Infinity; } catch (e) { return Infinity; } };
  /**
   * [379ª] o teclado de destino do hall nascia dentro da parede (3 cm do eixo de uma parede de 15 cm): não aparecia nem respondia. A torre nova já nasce certa; aqui,
   * uma vez por mapa, o das torres que já existiam vai para a face da parede, de costas para ela.
   */
  const JA_TECL = new WeakSet();
  function desenterrarTeclados(m) {
    if (!m || JA_TECL.has(m) || !m.objects) return 0; JA_TECL.add(m); const T = m.objects.filter((o) => o.tipo === 'elevador-teclado' && o.edificioId && (o.modelo || 'parede') === 'parede'); if (!T.length) return 0; const P = new Map(); let n = 0;
    (m.walls || []).forEach((w) => { if (!w.edificioId) return; const k = w.edificioId + '|' + ((w.edificio && w.edificio.andar) || 0); let l = P.get(k); if (!l) { l = []; P.set(k, l); } l.push(w); });
    T.forEach((o) => {
      const L = P.get(o.edificioId + '|' + ((o.edificio && o.edificio.andar) || 0)); if (!L) return; const a = +o.angulo || 0, fx = -Math.sin(a), fy = Math.cos(a); let falta = 0;
      for (const w of L) { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, c = Math.hypot(dx, dy); if (c < 0.05 || Math.abs(dx * fx + dy * fy) > 0.05 * c) continue; const t = ((o.x - w.x1) * dx + (o.y - w.y1) * dy) / (c * c); if (t < -0.01 || t > 1.01) continue; const meia = (+w.espessura || 0.15) / 2, s = (o.x - w.x1) * fx + (o.y - w.y1) * fy; if (s > -meia && s < meia + 0.012) falta = Math.max(falta, meia + 0.021 - s); }
      if (falta > 0.005 && falta < 0.3) { o.x += fx * falta; o.y += fy * falta; n++; }
    }); return n;
  }
  const MEXEM_379 = new Set(['cabine', 'camera', 'cftv', 'maquina', 'comando', 'limitador', 'catraca', 'carro', 'recepcao', 'botoeira']);   /* as mesmas que a fusão por andar nunca juntou (building-baking.js) */
  const FICA_CFTV = 45000;
  const PREF = 'od.predio.stream';
  const prefStream = () => { try { return localStorage.getItem(PREF) !== '0'; } catch (e) { return true; } };
  const CullingPredial = {
    ativo: true, stream: prefStream(), orcamentoMs: 6,
    setStream(v) { this.stream = !!v; try { localStorage.setItem(PREF, v ? '1' : '0'); } catch (e) { /* ignora */ } },
    /** Chamado no início de cada setScene (antes dos objetos). */
    reset(eng, map) { try { desenterrarTeclados(map); } catch (e) { console.warn('[prédio] teclados', e); } if (eng._fundos379) { eng._fundos379.forEach((f) => { if (f.parent) f.parent.remove(f); f.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); }); eng._fundos379 = null; } eng._cp = { adiados: new Map(), montados: new Map(), tFora: new Map(), nIdx: -1, idx: null, predios: null, ultimo: null, camInicial: null, sujo: true }; },
    EXT_SEMPRE,
    /** [232ª] Peça EXTERNA (montada mesmo com a câmera fora)? */
    externa(P, e, kind) {
      const pp = e.edificio && e.edificio.papel; if (EXT_SEMPRE.has(pp) || this.foraDoContorno(P, e)) return true;
      if (pp === 'laje' && e.edificio.andar === P.N) return true;   /* cobertura */
      if (P.casca) return this.ehEntrada(P, e, kind);                /* pele de vidro: a casca opaca faz a fachada por fora; [378ª] a porta de entrada e o portão da garagem ficam nela */
      if (ESTRUTURA_304.has(pp) && (e.edificio.andar || 0) >= 0 && distManda304() > 0) return true;   /* [304ª] a distância manda: estrutura vista de fora */
      if (pp === 'fachada') return true;
      if ((kind === 'porta' || kind === 'janela') && e.parentWallId && P.fach.has(e.parentWallId)) return true;   /* janelas/porta de entrada da fachada */
      return false;
    },
    /** [378ª] porta de entrada ou portão do térreo, na fachada de um prédio de vidro. Causa do defeito (torre do projeto e arranha-céu de exemplo, vistos da
     *  rua): a casca opaca cobria a fachada inteira e a porta era tratada como "peça de dentro"; do lado de fora não havia porta nenhuma. */
    ehEntrada(P, e, kind) { return !!(P && P.casca && e && e.parentWallId && (kind ? kind === 'porta' : true) && e.edificio && e.edificio.andar === 0 && e.edificio.papel === 'porta' && P.fach.has(e.parentWallId)); },
    /** [378ª] peça que pertence ao prédio mas fica FORA do contorno dele (calçada, jardim, hidrômetro, caixas de inspeção até a rua): é cenário, não
     *  "peça de dentro". Antes ela só era montada com a câmera dentro do prédio, então quem chegava pela rua não a via. */
    foraDoContorno(P, e) {
      const w = this._wf || (this._wf = new WeakMap()); let r = w.get(e); if (r && r.x === e.x && r.y === e.y && r.b === P.b) return r.f;
      const x = e.x1 != null ? (e.x1 + e.x2) / 2 : e.x, y = e.y1 != null ? (e.y1 + e.y2) / 2 : e.y; let f = false;
      if (Number.isFinite(x) && Number.isFinite(y) && e.edificio && e.edificio.andar >= 0) { const l = MB().paraLocal(P.b, x, y); f = (Math.abs(l.u) > P.L / 2 + 0.2 || Math.abs(l.v) > P.D / 2 + 0.2) && (+e.elevacao || 0) + Math.max(0.1, +e.altura || 0) > -0.05; }
      w.set(e, r = { x: e.x, y: e.y, b: P.b, f }); return f;
    },
    _predios(eng) {
      const map = eng.mapData, cp = eng._cp; if (!map || !MB()) return [];
      if (cp.predios && cp.predios._n === (map.objects || []).length) return cp.predios;
      const SV = window.SpatialOcclusionVolumeEngine, fach = new Map(); (map.walls || []).forEach((w) => { if (w.edificioId && w.edificio && w.edificio.papel === 'fachada') { let st = fach.get(w.edificioId); if (!st) fach.set(w.edificioId, st = new Set()); st.add(w.id); } });
      const out = MB().totens(map).filter((mk) => mk.modular && mk.modular.gerado).map((mk) => { const b = MB().norm(mk.modular); return { id: mk.id, mk, b, N: b.andares, S: b.subsolos || 0, H: altPiso(map), L: b.largura, D: b.profundidade, casca: !!(SV && SV.cascaPara && SV.cascaPara(mk, map)), fach: fach.get(mk.id) || new Set(), ent: [] }; });
      /* [378ª] portas do térreo na fachada (posição na planta do prédio): é por elas que se entra */
      if (out.length) { const pid = new Map(out.map((P) => [P.id, P])), pw = new Map((map.walls || []).map((w) => [w.id, w])); (map.portas || []).forEach((d) => { const P = d.edificioId && pid.get(d.edificioId); if (!P || !d.edificio || d.edificio.andar !== 0 || !P.fach.has(d.parentWallId)) return; const w = pw.get(d.parentWallId); if (!w) return; const c = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, t = (+d.posAoLongoDaParede || 0) / c, l = MB().paraLocal(P.b, w.x1 + (w.x2 - w.x1) * t, w.y1 + (w.y2 - w.y1) * t); P.ent.push({ u: l.u, v: l.v, l: +d.largura || 0.9, h: (+d.alturaPeitoril || 0) + (+d.altura || 2.1) }); }); }
      out._n = (map.objects || []).length; cp.predios = out; return out;
    },
    _rel(P, cam, eye) {
      const loc = MB().paraLocal(P.b, cam.x, cam.z), dentroXY = Math.abs(loc.u) <= P.L / 2 + 0.3 && Math.abs(loc.v) <= P.D / 2 + 0.3;
      const dist = Math.hypot(Math.max(0, Math.abs(loc.u) - P.L / 2), Math.max(0, Math.abs(loc.v) - P.D / 2));
      /* [378ª] vista Planta: quem manda é o andar escolhido na janela, não a altura da câmera. CAUSA de o andar não aparecer num prédio de peças: a câmera
         da Planta fica uns 20 m acima do piso e contava como alguém no 5º andar; só ele era montado, e o corte a 2,20 m do piso escondia tudo
         (sobrava a grama no lugar da torre). Vale também para o prédio que está no canto da tela, sem a câmera em cima dele. */
      const st = window.Planta3D347 && Planta3D347.estado && Planta3D347.estado(), alc = st ? Math.max(8, (cam.y - (st.base || 0)) * 1.25 + 6) : 0, noAndar = !!st && st.corte != null;
      const pes = noAndar ? (st.base || 0) + 0.1 : cam.y - (eye || 1.65), k = cl(Math.floor((pes + 0.4) / P.H), -P.S, P.N);
      if (noAndar) { const nele = pes > -P.S * P.H - 1 && pes < P.N * P.H + P.H; return { dentro: nele && dist < alc, dentroXY, k, dist, pes, loc, telhado: false, entrando: false, planta: true }; }
      const dentro = dentroXY && pes > -P.S * P.H - 1 && pes < P.N * P.H + 0.5;
      /* [378ª] a cobertura é área externa: de cima dela (voando, ou no alto de um prédio vizinho) se vê o que há no telhado. Antes, a mais de 0,5 m do
         piso da cobertura a câmera já contava como "fora do prédio" e as caixas-d'água, os aquecedores solares e os canos do telhado sumiam. */
      const telhado = !dentro && pes > P.N * P.H - 1.2 && (st ? dist < alc : Math.hypot(dist, Math.max(0, pes - P.N * P.H)) < Math.min(60, Math.max(25, distManda304() || 42)));
      /* [378ª] na porta: a menos de 4 m de uma porta de entrada, o térreo já começa a ser montado, do mais perto ao mais longe. Causa: de 80 a 30 cm da
         fachada a casca já tinha saído e nada do prédio existia ainda (o prédio inteiro sumia), e ao cruzar a porta o andar levava segundos para chegar. */
      const entrando = !dentro && !telhado && pes > -0.4 && pes < P.H - 0.4 && dist < 4 && (P.ent || []).some((p) => Math.hypot(loc.u - p.u, loc.v - p.v) < 4 + p.l / 2);
      return { dentro, dentroXY, k, dist, pes, loc, telhado, entrando };
    },
    /** Andares que devem estar MONTADOS para este prédio (câmera + câmeras do CFTV vistas no monitor). */
    /* [378ª] devolve Map andar → 'tudo' (com móveis) | 'estrutura' (só o que se vê do andar vizinho) | 'cftv' (tudo, sem raio) */
    _desejados(eng, P, R) {
      const s = new Map(), modo = modoPredio(); if (R.planta) { if (R.dentro) s.set(R.k, 'tudo'); } else if (R.dentro) { for (let d = -1; d <= 1; d++) s.set(R.k + d, d === 0 || modo !== 'perto' ? 'tudo' : 'estrutura'); const f = R.pes - R.k * P.H; if (modo === 'perto' && f > 0.75 && f < P.H - 0.4 && R.k + 1 <= P.N) s.set(R.k + 1, 'tudo'); }
      else if (R.telhado) s.set(P.N, 'tudo');   /* [378ª] vista de cima: o que está na cobertura */
      else if (R.entrando) { s.set(0, 'tudo'); if (P.N > 0) s.set(1, 'estrutura'); }   /* o térreo e a laje que é o teto dele */
        /* [232ª] fora: nenhum andar (antes montava os andares perto da câmera para ver pela fachada) */
      const CE = window.CameraEngine, map = eng.mapData;
      if (CE && CE._cams && CE._cams.size && map) { P._camCftv = null; CE._cams.forEach((c, id) => {
        /* [379ª] DEFEITO: perto de um monitor de segurança, virar um pouco a cabeça custava 150 ms por quadro. CAUSA: 3 s depois de o monitor sair da vista, o andar da câmera era desmontado
           inteiro (na garagem do arranha-céu, 17 a 25 carros por andar, 55 ms cada um) e montado de novo quando ele voltava. Agora o que foi montado para a câmera fica por 45 s sem ser
           visto (sem montar mais nada), e entra do mais perto dela ao mais longe, com folga entre as peças pesadas (_construir). */
        const ha = performance.now() - c.pedido; if (ha > FICA_CFTV) return; const o = c._obj379 && c._obj379.id === id && c._mapa379 === map ? c._obj379 : (c._mapa379 = map, c._obj379 = (map.objects || []).find((x) => x.id === id)); if (!o || o.edificioId !== P.id || !o.edificio) return;
        const k = o.edificio.andar, n = s.get(k); if (n === 'tudo') return; if (ha <= 3000) { s.set(k, 'cftv'); const M = P._camCftv || (P._camCftv = new Map()); let L = M.get(k); if (!L) M.set(k, L = []); L.push(MB().paraLocal(P.b, +o.x || 0, +o.y || 0)); } else if (n !== 'cftv') s.set(k, n === 'estrutura' ? 'estrutura-fica' : n || 'fica');
      }); }
      return s;
    },
    /** Setscene: este objeto fica para depois? */
    adiar(eng, obj) { return this.adiarEntidade(eng, obj, 'obj'); },
    /** [232ª] setScene: esta peça (objeto, parede, porta ou janela) fica FORA da cena por enquanto? */
    adiarEntidade(eng, obj, kind) {
      if (!this.ativo || !this.stream || !obj || !obj.edificioId || !obj.edificio || eng.mode === 'wireframe') return false;
      const cp = eng._cp || (this.reset(eng), eng._cp);
      if (!cp.camInicial) { const V = window.View3D; cp.camInicial = (V && V._camera) ? { x: V._camera.x, y: V._camera.y, z: V._camera.z } : { x: 0, y: 1.65, z: 1e6 }; }
      const P = this._predios(eng).find((p) => p.id === obj.edificioId); if (!P) return false;
      if (this.externa(P, obj, kind)) return false;
      const R = this._rel(P, cp.camInicial, 1.65), des = this._desejados(eng, P, R), k = obj.edificio.andar;
      if (des.has(k) && this._naHora(eng, P, R, des.get(k), obj, kind)) { this._vivo(cp, P.id, k, obj, kind); return false; }
      this._guardar(cp, P.id, k, obj, kind);
      return true;
    },
    /** [378ª] esta peça entra já no setScene? (o resto entra por quadro, ver _construir) */
    _naHora(eng, P, R, nivel, e, kind) {
      const modo = modoPredio(); if (modo === 'tudo' || eng.mode === 'wireframe') return true;
      if (e.edificio.andar !== R.k) return false;
      if (ehEstrutura(e, kind)) return true;
      const c = eng._cp.camInicial; return Math.hypot((+e.x || 0) - c.x, (+e.y || 0) - c.z) <= NA_HORA_M;
    },
    /** [378ª] célula de 8 × 8 m (na planta do prédio) da peça: os móveis entram, saem e são fundidos por célula quando o raio é menor que o andar */
    celula(P, e) { const x = e.x1 != null ? (e.x1 + e.x2) / 2 : +e.x || 0, y = e.y1 != null ? (e.y1 + e.y2) / 2 : +e.y || 0, l = MB().paraLocal(P.b, x, y); return Math.floor(l.u / CEL_M) + ',' + Math.floor(l.v / CEL_M); },
    _distCel(cel, loc) { const [a, b] = cel.split(',').map(Number), dx = Math.max(a * CEL_M - loc.u, 0, loc.u - (a + 1) * CEL_M), dy = Math.max(b * CEL_M - loc.v, 0, loc.v - (b + 1) * CEL_M); return Math.hypot(dx, dy); },
    /** divide o interior em células? (raio de carga menor que o andar, ou andar grande)
     *  [378ª] Andar grande também: unificado inteiro, o interior era desenhado todo, com o que está atrás da câmera e longe (torre, andar 11: de 103 mil
     *  para 416 mil triângulos por quadro); passava do "Limite de triângulos" e o orçamento do quadro escondia as peças repetidas pequenas ("As peças
     *  não podem desaparecer"). Por célula, o que está fora da tela não é desenhado e o que está longe usa o nível simples. */
    porCelula(eng, P) { return raioMoveis(eng) < Math.hypot(P.L, P.D) * 0.75 || P.L * P.D > 500; },
    /** [378ª] ainda há peça PEDIDA esperando para ser montada neste andar? (o que está longe fica guardado e não conta) */
    esperando(eng, id, k) { const cp = eng && eng._cp, P = cp && cp.predios && cp.predios.find((p) => p.id === id), l = cp && cp.adiados.get(id), a = l && l.get(k); if (!a || !a.length) return false; if (!P || !P._pend) return true; return P._pend.has(k); },
    /** [378ª] paredes, lajes, portas e escadas do andar k já estão na cena? (a casca da fachada só sai deste andar depois disso) */
    estruturaPronta(eng, id, k) {
      const cp = eng && eng._cp; if (!cp || !this.stream || !this.ativo || eng.mode === 'wireframe') return true;
      const l = cp.adiados.get(id), a = l && l.get(k); return !a || !a.length || (!a._suja && a[a.length - 1]._p > -1000);
    },
    _guardar(cp, id, k, e, kind) {
      let porAndar = cp.adiados.get(id); if (!porAndar) { porAndar = new Map(); cp.adiados.set(id, porAndar); }
      if (!porAndar.has(k)) porAndar.set(k, []); const la = porAndar.get(k); la._suja = true; la.push({ e, kind }); cp.nAdiados = (cp.nAdiados || 0) + 1; (cp.adiadosIds || (cp.adiadosIds = new Set())).add(e.id);
    },
    _vivo(cp, id, k, e, kind) { let m = cp.montados.get(id); if (!m) cp.montados.set(id, m = new Map()); if (!m.has(k)) m.set(k, []); m.get(k).push({ e, kind }); },
    /** Monta UMA peça guardada (objeto pelo _buildOneObjectMesh; parede pelo construirParede do setScene; porta/janela pelo registro). */
    _montarEnt(eng, e, kind) {
      const wf = eng.mode === 'wireframe', antes = eng._group.children.length;
      if (kind === 'wall') { if (typeof eng._construirParede === 'function') eng._construirParede(e); return; }
      if (kind === 'porta' || kind === 'janela') { const d = window.ObjectTypes && ObjectTypes.get(kind); if (d && d.buildMesh3D) d.buildMesh3D(eng, e, eng.mapData); else if (eng._buildDoorOrWindowMesh) eng._buildDoorOrWindowMesh(e, kind, eng.mapData); return; }
      eng._buildOneObjectMesh(e, wf, 0x78c8ff); eng._applyObjMaterialOverride(e, antes);
    },
    /** [232ª] Desmonta (dispose) as peças internas do andar k do prédio P e devolve-as à lista de "guardadas". */
    _desmontarAndar(eng, P, k, so, cels) {
      const cp = eng._cp, m = cp.montados.get(P.id); let lista = m && m.get(k); if (!lista || !lista.length) { if (m) m.delete(k); return 0; }
      if (so) { const fica = lista.filter((x) => !so(x)); lista = lista.filter(so); if (!lista.length) return 0; m.set(k, fica); }   /* [378ª] só uma parte do andar (os móveis, ou as células que ficaram longe) */
      else m.delete(k); const refs = new Set(lista.map((x) => x.e));
      if (window.BuildingBakingManager && BuildingBakingManager.descartarAndar) try { BuildingBakingManager.descartarAndar(eng, P.id, k, so ? cels || 'i' : null); } catch (er) { /* ignora */ }
      const eh = (n) => { const r = n && n.userData && n.userData.pick && n.userData.pick.ref; return !!(r && refs.has(r)); };
      const sair = eng._group.children.filter((n) => { if (eh(n)) return true; let a = false; if (n.traverse) n.traverse((x) => { if (!a && eh(x)) a = true; }); return a; });
      const z = eng._matrizZero || (eng._matrizZero = new eng.THREE.Matrix4().makeScale(0, 0, 0));
      sair.forEach((n) => {
        eng._group.remove(n);
        n.traverse && n.traverse((x) => {
          if (x.userData && x.userData._inst && eng._instancedPools) { const pool = eng._instancedPools[x.userData._inst.poolKey]; if (pool) { pool.mesh.setMatrixAt(x.userData._inst.index, z); pool.mesh.instanceMatrix.needsUpdate = true; } }
          if (eng._glassMeshesAtivos) { const gi = eng._glassMeshesAtivos.indexOf(x); if (gi >= 0) eng._glassMeshesAtivos.splice(gi, 1); }
          if (!x.isMesh && !x.isLine && !x.isPoints) return; try { x.geometry && x.geometry.dispose(); } catch (er) { /* ignora */ }
          const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((mt) => { if (mt && !(mt.userData && (mt.userData.compartilhado || mt.userData.odCompartilhado))) try { if (mt.map && mt.map.isCanvasTexture && !(mt.map.userData && (mt.map.userData.compartilhado || mt.map.userData.odCompartilhado))) mt.map.dispose(); mt.dispose(); } catch (er) { /* ignora */ } });
        });
      });
      eng._pickMeshes = (eng._pickMeshes || []).filter((x) => !eh(x)); eng.pickables = (eng.pickables || []).filter((pk) => !(pk && refs.has(pk.ref)));
      if (eng._dynamicLights) eng._dynamicLights = eng._dynamicLights.filter((Lz) => { const oid = Lz.userData && Lz.userData.ownerObjId, fora = oid && lista.some((x) => x.e.id === oid); if (fora && Lz.parent) Lz.parent.remove(Lz); return !fora; });
      lista.forEach((x) => this._guardar(cp, P.id, k, x.e, x.kind));
      this.agendarCabos(eng);   /* [238ª] os patch cords do andar desmontado saem da cena */
      cp.sujo = true; this._mudou = true; return sair.length;
    },
    /** Monta (aos poucos) os objetos adiados dos andares pedidos. Devolve quantos montou.
     *  [378ª] a fila de cada andar fica em ordem (estrutura, depois os móveis do mais perto ao mais longe), refeita quando a câmera anda 1,5 m; o que está
     *  além do raio, e os móveis dos andares vizinhos, ficam guardados. Quadro lento ganha mais tempo, como no resto do mapa (até 30 % do intervalo). */
    _construir(eng, P, des) {
      const cp = eng._cp, porAndar = cp && cp.adiados.get(P.id); if (!porAndar || !porAndar.size) return 0;
      const t0 = performance.now(), wf = eng.mode === 'wireframe'; let n = 0; void wf;
      const loc = P._R.loc, raio = raioMoveis(eng), LONGE = 1e8, ant = P._ord, sig = [...des].map((x) => x.join(':')).join('|') + '|' + raio, andou = !ant || ant.sig !== sig || Math.hypot(ant.u - loc.u, ant.v - loc.v) >= 1.5;
      if (andou) P._ord = { u: loc.u, v: loc.v, sig };
      if (!P._pend) P._pend = new Set(); else if (P._pend.size) P._pend.forEach((k) => { if (!des.has(k) || !porAndar.has(k)) P._pend.delete(k); });   /* andar que deixou de ser pedido no meio da montagem */
      const ordem = [...des.keys()].filter((k) => porAndar.has(k)).sort((a, b) => Math.abs(a - P._kc) - Math.abs(b - P._kc)), dtQ = cp.tQ ? Math.min(400, t0 - cp.tQ) : 16; cp.tQ = t0;
      const orc = Math.max(this.orcamentoMs, Math.min(40, dtQ * 0.3));
      const prioridade = (x, nivel) => {
        const est = ehEstrutura(x.e, x.kind), viz = nivel === 'estrutura' || nivel === 'estrutura-fica'; if (nivel === 'fica' || (viz && !(est && (VIZINHO.has(x.e.edificio.papel))))) return LONGE * 2;
        if (est) return viz && x.e.edificio.papel !== 'laje' ? -10 : -1000; if (nivel === 'cftv') { const L = P._camCftv && P._camCftv.get(x.e.edificio.andar); if (!L) return 0; const l = MB().paraLocal(P.b, +x.e.x || 0, +x.e.y || 0); let d = 1e4; L.forEach((c) => { d = Math.min(d, Math.hypot(l.u - c.u, l.v - c.v)); }); return d; } if (x._c == null) x._c = this.celula(P, x.e);
        const l = MB().paraLocal(P.b, +x.e.x || 0, +x.e.y || 0), d = Math.hypot(l.u - loc.u, l.v - loc.v); return isFinite(raio) && this._distCel(x._c, loc) > raio ? LONGE + d : d;
      };
      /* [378ª] em duas voltas: primeiro a estrutura do andar da pessoa e as lajes dos vizinhos (a de cima é o teto daqui), depois os móveis e o resto. Antes o
         teto só chegava com o andar inteiro montado: de 2,3 a 5,5 s olhando o céu pelo teto da sala depois de cada salto. */
      for (const volta of [-900, LONGE]) for (const k of ordem) {
        const lista = porAndar.get(k), nivel = des.get(k); if (!lista || performance.now() - t0 >= orc && n > 0) continue;
        if (andou && volta < 0 || lista._suja) { lista.forEach((x) => { x._p = prioridade(x, nivel); }); lista.sort((a, b) => b._p - a._p); lista._suja = false; }
        const pede = (ate) => lista.length && lista[lista.length - 1]._p < (ate || LONGE); if (pede()) P._pend.add(k);
        if (nivel === 'cftv' && t0 < (P._tCftv || 0)) continue;   /* [379ª] a peça pesada anterior deste andar ainda está sendo compensada */
        while (pede(volta) && (n === 0 || performance.now() - t0 < orc)) {
          const o = lista.pop(); if (cp.adiadosIds && !cp.adiadosIds.has(o.e.id)) continue; if (cp.adiadosIds) cp.adiadosIds.delete(o.e.id); const M = eng.mapData, nTot = (M.objects || []).length + (M.walls || []).length + (M.portas || []).length + (M.janelas || []).length; if (cp.vivosN !== nTot || !cp.vivos) { cp.vivos = new Set([].concat(M.objects || [], M.walls || [], M.portas || [], M.janelas || [])); cp.vivosN = nTot; } if (!cp.vivos.has(o.e) || (o.kind === 'obj' && o.e.visibility === false)) continue;   /* [214ª] Set em vez de includes (O(1)); fora do mapa ou oculto: não monta */
          const tp = performance.now(); try { this._montarEnt(eng, o.e, o.kind); } catch (e) { console.warn('[Prédio] montar ' + (o.e.tipo || o.kind), e); }
          this._vivo(cp, P.id, k, o.e, o.kind); n++;
          if (nivel === 'cftv') { const c = performance.now() - tp; if (c > 8) { P._tCftv = performance.now() + Math.min(600, c * 5); break; } }
        }
        if (!lista.length) porAndar.delete(k);
        if (!pede() && P._pend.has(k)) { P._pend.delete(k); this._andarPronto = true; this._cabosPendentes = true; }   /* tudo o que foi pedido deste andar está montado: os patch cords dele entram de uma vez */
      }
      const agora = performance.now();
      if (n) cp.preparar = true;
      if (cp.preparar && (this._andarPronto || !cp.tPrep || agora - cp.tPrep > 250)) {   /* [378ª] as listas do corte por distância são refeitas no máximo 4× por segundo durante a montagem (antes, a cada quadro) */
        cp.preparar = false; cp.tPrep = agora;
        try { eng._setupCullMeshes(); if (eng._setupWallOcclusionMeshes) eng._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ } if (this._andarPronto && window.Eletrica && Eletrica.agendar3D) Eletrica.agendar3D();   /* [378ª] luzes e interruptores do andar */
        if (this._andarPronto && window.PCSim3D && PCSim3D.marcarCabos) { this._andarPronto = false; PCSim3D.marcarCabos(); } if (this._cabosPendentes) { this._cabosPendentes = false; this.agendarCabos(eng); }
      }
      if (n) cp.sujo = true;
      return n;
    },
    /** [378ª] Tira da cena (4× por segundo) os móveis do andar que virou vizinho e as células do andar da câmera que ficaram longe do raio. */
    _aliviar(eng, P, des, agora) {
      const cp = eng._cp, vv = cp.montados && cp.montados.get(P.id); if (!vv || agora - (P._tAliv || 0) < 250) return; P._tAliv = agora;
      const loc = P._R.loc, raio = raioMoveis(eng), lim = raio + 6, tf = cp.tFora;
      [...vv.keys()].forEach((k) => {
        const nivel = des.get(k); if (!nivel || nivel === 'cftv' || nivel === 'fica' || nivel === 'estrutura-fica') return; const lista = vv.get(k), ch = P.id + ':' + k + ':m';
        if (nivel === 'estrutura') {
          const movel = (x) => !(ehEstrutura(x.e, x.kind) && VIZINHO.has(x.e.edificio.papel)); if (lista._n === lista.length && lista._semMovel) return; if (!lista.some(movel)) { lista._n = lista.length; lista._semMovel = true; return; } lista._semMovel = false;
          const t = tf.get(ch); if (t == null) { tf.set(ch, agora); return; } if (agora - t > 1000) { tf.delete(ch); this._desmontarAndar(eng, P, k, movel); }
          return;
        }
        tf.delete(ch); if (!isFinite(raio)) return;
        const a = P._ultAliv; if (a && a.k === k && a.n === lista.length && Math.hypot(a.u - loc.u, a.v - loc.v) < 1.5 && a.raio === raio) return; P._ultAliv = { k, n: lista.length, u: loc.u, v: loc.v, raio };
        const longe = new Map(); lista.forEach((x) => { if (ehEstrutura(x.e, x.kind)) return; if (x._c == null) x._c = this.celula(P, x.e); if (!longe.has(x._c)) longe.set(x._c, this._distCel(x._c, loc) > lim); });
        const cels = new Set([...longe].filter((x) => x[1]).map((x) => x[0])); if (cels.size) this._desmontarAndar(eng, P, k, (x) => x._c != null && cels.has(x._c) && !ehEstrutura(x.e, x.kind), cels);
      });
    },
    /** Índice: nó de topo de _group → peça do prédio (refeito quando _group muda). */
    _indexar(eng) {
      const cp = eng._cp, ch = eng._group.children;
      if (!cp.sujo && cp.nIdx === ch.length && cp.idx) return cp.idx;
      const idx = [], cull = new Set((eng._cullMeshes || []).map((c) => c.mesh)); const refDe = (n) => { const pk = n.userData && n.userData.pick; if (pk && pk.ref) return pk.ref; let r = null; if (n.children && n.children.length) n.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; }); return r; };
      for (let i = 0; i < ch.length; i++) {
        const n = ch[i]; let ref = n.userData && n.userData._cpRef; if (ref === undefined) { ref = refDe(n) || null; n.userData._cpRef = ref; }
        if (!ref || !ref.edificioId || !ref.edificio) continue;
        idx.push({ n, ref, id: ref.edificioId, k: ref.edificio.andar, papel: ref.edificio.papel, fora: this._deFora(eng, ref), entrada: !!ref.parentWallId && this.ehEntrada(cp.predios && cp.predios.find((p) => p.id === ref.edificioId), ref), casca: CASCA.has(ref.edificio.papel), viz: VIZINHO.has(ref.edificio.papel), peq: n.userData._cpPeq != null ? n.userData._cpPeq : (n.userData._cpPeq = pequeno(ref) || raioPequeno(n)), cull: cull.has(n), cv: this.visao(eng, this.chaveCelula(ref)) });
      }
      cp.idx = idx; cp.nIdx = ch.length; cp.sujo = false; return idx;
    },
    /** [379ª] "Sobre essas coisas que você está identificando nos testes, já use para aplicar correções no renderizador." DEFEITO: com a célula única (js/celula-unica-378.js) ligada, o prédio
     *  de peças continuava com a fusão antiga, por andar: material pesado, todos os detalhes e nada escondido atrás de parede. No saguão do arranha-céu de exemplo eram 97 desenhos e 98 mil
     *  triângulos por quadro (63 ms); nas células, 22 e 10 mil (30 ms). As peças do prédio agora também vão para as células, e cada célula é de um andar (a estrutura vista de fora: de 4 em 4)
     *  e de uma classe só, a mesma que decide o corte por andar. Assim a célula inteira aparece ou some junto. O que se mexe (cabine, câmera, máquina, catraca, robô) fica fora. */
    naCelula(ref) { return !!(ref && ref.edificio && !MEXEM_379.has(ref.edificio.papel) && !/^(cftv|camera|limitador|maquina-tracao|monitor_cftv|catraca|porta-automatica|cancela)/.test(String(ref.tipo || ''))); },
    /** prédio, andar e classe da peça, para a chave da célula ('' = não é peça de prédio) */
    chaveCelula(ref) {
      const eng = window.View3D && View3D._engine, cp = eng && eng._cp; if (!cp || !ref || !ref.edificioId || !ref.edificio) return ''; const P = this._predios(eng).find((p) => p.id === ref.edificioId); if (!P) return '';
      const pp = ref.edificio.papel, k = ref.edificio.andar || 0, fora = this.foraDoContorno(P, ref), casca = CASCA.has(pp), est = ESTRUTURA_304.has(pp), c = (fora ? 'f' : '') + (!!ref.parentWallId && this.ehEntrada(P, ref) ? 'e' : '') + (casca ? 'c' : '') + (VIZINHO.has(pp) ? 'v' : '') + (pp === 'rampa' ? 'r' : '') + (est ? 's' : '') || 'i';
      return ref.edificioId + '~' + (casca || est ? 'b' + Math.floor(k / 4) : k) + '~' + c;
    },
    /** o mesmo registro para a célula e para as peças dela: q = último quadro em que alguma peça da classe devia aparecer */
    visao(eng, ch) { const cp = eng && eng._cp; if (!cp || !ch) return null; const M = cp.celVis || (cp.celVis = new Map()); let v = M.get(ch); if (!v) M.set(ch, v = { q: cp.qv || 0, cp }); return v; },
    vendo(v) { return !v || !this.ativo || v.q === (v.cp.qv || 0); },
    _deFora(eng, ref) { const P = eng._cp.predios && eng._cp.predios.find((p) => p.id === ref.edificioId); return !!P && this.foraDoContorno(P, ref); },
    _mostrar(eng, e, deve) {
      const n = e.n; if (e.ref.visibility === false) return;
      /* malhas do corte por distância: o Engine3D reexibe todas a cada quadro — aqui só ESCONDEMOS (nunca reexibe o que a distância cortou) */
      if (e.cull) { if (!deve && n.visible) { n.visible = false; eng._syncInstanceVisibility(n); } n.userData._cpOculto = !deve; return; }
      if (n.userData && n.userData._inst) { if (deve === !n.userData._cpOculto) return; n.visible = deve; n.userData._cpOculto = !deve; eng._syncInstanceVisibility(n); return; }
      if (!deve) { if (n.visible) { n.visible = false; n.userData._cpOculto = true; } else if (!n.userData._cpOculto) n.userData._cpOculto = true; }
      else if (n.userData._cpOculto) { n.visible = true; n.userData._cpOculto = false; }
    },
    /** [379ª] DEFEITO: pelo poço do elevador e pelos vãos (escada, shaft) aparecia a grama do terreno ou a cor do céu, também na vista Planta. CAUSA: os andares que não estão montados não têm
     *  laje, e o chão do mapa passa por dentro do poço, no nível do térreo. Dois planos escuros do tamanho do prédio fecham isso: um logo abaixo da laje mais baixa que está montada (visto só
     *  de cima, pelos vãos dela) e outro no lugar da primeira laje que falta em cima (visto só de baixo). */
    _fundo(eng, P, R, des) {
      const T = eng.THREE; let f = P._fundo379; if (f && f.parent !== eng.scene) f = P._fundo379 = null;
      const ks = R.dentro && this.stream && eng.mode !== 'wireframe' ? [...des.keys()].filter((k) => k >= -P.S && k <= P.N && des.get(k) !== 'cftv' && des.get(k) !== 'fica') : []; if (!ks.length) { if (f) f.visible = false; return; }
      if (!f) {
        f = P._fundo379 = new T.Group(); f.name = 'predio:fundo379'; f.userData.semPick = true; const g = new T.PlaneGeometry(P.L - 0.3, P.D - 0.3);
        const pl = (cor, rx) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: cor, fog: false })); m.rotation.x = rx; m.renderOrder = 4; m.raycast = () => { /* não é clicável */ }; Object.assign(m.userData, { semPick: true, semShader293: true, semOrcamento: true }); f.add(m); return m; };
        f.userData.baixo = pl(0x15171b, -Math.PI / 2); f.userData.cima = pl(0x24272c, Math.PI / 2); f.position.set(P.b.cx, 0, P.b.cy); f.rotation.y = -P.b.ang; eng.scene.add(f); (eng._fundos379 || (eng._fundos379 = [])).push(f);
      }
      const a = Math.min(...ks), c = Math.max(...ks), y = a > 0 || a < 0 ? a * P.H - 0.03 : 0.05; f.visible = true; f.userData.baixo.position.y = y;   /* no térreo, dentro da espessura da laje: acima do terreno, abaixo do piso */
      const u = f.userData.cima; u.visible = !R.planta && c < P.N; if (u.visible) u.position.y = (c + 1) * P.H + 0.02;
    },
    /** Por quadro (Engine3D.render). */
    aplicar(eng, camera) {
      if (!this.ativo || !eng || !eng._group || !eng.mapData || !MB()) return;
      if (!eng._cp) this.reset(eng);
      const predios = this._predios(eng); if (!predios.length) return;
      const V = window.View3D, eye = (V && V.EYE_HEIGHT) || 1.65, cp = eng._cp;
      let montou = 0;
      const agora = performance.now();
      predios.forEach((P) => {
        const R = this._rel(P, camera, eye); P._kc = R.k; P._R = R; const des = this._desejados(eng, P, R);
        if (this.stream) montou += this._construir(eng, P, des); this._fundo(eng, P, R, des);
        /* [232ª] andares que deixaram de ser necessários (saiu do prédio / mudou de andar) saem da cena após 1 s (histerese) */
        const vv = this.stream && cp.montados && cp.montados.get(P.id);
        if (vv) vv.forEach((lista, k) => { const ch = P.id + ':' + k; if (des.has(k)) { cp.tFora.delete(ch); return; } const t = cp.tFora.get(ch); if (t == null) { cp.tFora.set(ch, agora); return; } if (agora - t > 1000) { cp.tFora.delete(ch); this._desmontarAndar(eng, P, k); } });
        if (vv) this._aliviar(eng, P, des, agora);
      });
      if (this._mudou) { this._mudou = false; try { eng._setupCullMeshes(); if (eng._setupWallOcclusionMeshes) eng._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ } }
      void montou;
      const idx = this._indexar(eng), porId = new Map(predios.map((P) => [P.id, P])), H = predios[0].H, qv = cp.qv = (cp.qv || 0) + 1;   /* [379ª] qv: o quadro, para as células do prédio */
      for (let i = 0; i < idx.length; i++) {
        const e = idx[i], P = porId.get(e.id); if (!P) continue; const R = P._R; let deve;
        if (e.papel === 'cabine') { const y = (+e.ref.elevacao || 0); deve = R.dentro ? Math.abs(y / H - R.k) <= 2 : (y >= -0.5 && R.dist < 35); }
        else if (e.fora || (e.entrada && !R.dentro)) deve = true;   /* [378ª] calçada e jardim: como qualquer objeto do mapa; e a porta de entrada, na fachada */
        else if (R.planta) deve = R.dentro && e.k === R.k;
        else if (R.dentro) deve = e.k === R.k || (Math.abs(e.k - R.k) === 1 && e.viz);
        else if (R.pes < -0.5) deve = e.k < 0 || e.k === 0;
        else deve = e.k >= 0 && (e.casca || (R.dist < 20 && Math.abs(e.k - cl(R.k, 0, P.N)) <= 1) || (e.papel === 'rampa' && R.dist < 45) || (R.telhado && e.k === P.N));
        if (e.k < 0 && !R.dentro && R.pes >= -0.5) deve = e.papel === 'rampa' && R.dist < 45;
        if (!deve && !R.dentro && R.pes >= -0.5 && e.k >= 0 && !P.casca && ESTRUTURA_304.has(e.papel)) { const dm = distManda304(); if (dm > 0 && R.dist <= dm) deve = true; }   /* [304ª] */
        if (deve && e.cv) e.cv.q = qv;
        if (deve && e.peq && Math.hypot(e.ref.x - camera.x, e.ref.y - camera.z) > 16) deve = false;
        e.externo378 = e.fora || e.entrada || (R.telhado && e.k === P.N); this._mostrar(eng, e, deve);
      }
      this._cabosRede(eng, porId);
      this._overlayEletrica(eng, porId);
    },
    /** Overlay da elétrica (placas acesas sob as luminárias, LEDs dos quadros — el-app.js): segue o andar da peça. */
    _overlayEletrica(eng, porId) {
      /* [378ª] procurar pelo nome percorria a cena inteira a cada quadro (0,8 ms na torre do projeto de exemplo). A camada é filha direta da cena (el-app.js) */
      const cena = eng.scene; if (!cena) return; let g = eng._ovEletrica378; if (!g || g.parent !== cena) { g = eng._ovEletrica378 = cena.children.find((n) => n.name === 'eletrica:overlay') || null; if (!g) return; }
      g.children.forEach((n) => { const r = n.userData && n.userData._cpRef; if (!r || !r.edificio) return; const P = porId.get(r.edificioId); if (!P) return; const deve = this._visAndar(P, P._R, r.edificio.andar); if (n.visible !== deve) n.visible = deve; });
    },
    /** Andar k (interior) visível para a relação R da câmera? */
    _visAndar(P, R, k) { if (R.dentro) return k === R.k; if (R.telhado && k === P.N) return true; if (R.pes < -0.5) return k <= 0; return k >= 0 && R.dist < 20 && Math.abs(k - cl(R.k, 0, P.N)) <= 1; },
    /** Cabos da rede estruturada (um grupo só, 'cabos-rede'): cada tubo/plugue some com o andar das pontas. */
    _cabosRede(eng, porId) {
      if (window.Cabos378) Cabos378.andares(eng, porId, this);   /* [378ª] desenho simples: a malha de cada região segue o andar das pontas */
      const g = eng._cabosGroup, map = eng.mapData; if (!g) return; const cp = eng._cp;
      if (cp.cabosG !== g || cp.cabosN !== g.children.length) {
        const objs = new Map((map.objects || []).map((o) => [o.id, o])), cab = new Map((map.cabos || []).map((c) => [c.id, c])); cp.cabosG = g; cp.cabosN = g.children.length; cp.cabosIdx = [];
        g.children.forEach((n) => { const c = cab.get(n.userData && n.userData.caboId); if (!c) return; const a = objs.get(c.de && c.de.obj), b = objs.get(c.para && c.para.obj), ea = a && a.edificioId ? a : null, eb = b && b.edificioId ? b : null; if (!ea && !eb) return; cp.cabosIdx.push({ n, id: (ea || eb).edificioId, ka: ea ? ea.edificio.andar : null, kb: eb ? eb.edificio.andar : null }); });
      }
      (cp.cabosIdx || []).forEach((e) => { const P = porId.get(e.id); if (!P) return; const deve = (e.ka != null && this._visAndar(P, P._R, e.ka)) || (e.kb != null && this._visAndar(P, P._R, e.kb)); if (e.n.visible !== deve) e.n.visible = deve; });
    },
    /** [238ª] Refaz os cabos da rede (só os dos andares montados entram — engine3d-rede-mesh.js) um pouco depois da última montagem/desmontagem. */
    agendarCabos(eng) {
      if (!eng || typeof eng.rebuildCabos !== 'function' || !(eng.mapData && (eng.mapData.cabos || []).length)) return;
      clearTimeout(eng._tCabos); eng._tCabos = setTimeout(() => { eng._tCabos = 0; if (!eng._ready || !eng._group) return; try { eng.rebuildCabos(); if (eng._cp) eng._cp.cabosG = null; } catch (e) { console.warn('[Prédio] cabos:', e); } }, 500);
    },
    /** O objeto ainda não foi montado (andar longe, construção sob demanda)? */
    adiado(eng, o) { return !!(eng && eng._cp && eng._cp.adiadosIds && o && eng._cp.adiadosIds.has(o.id)); },
    /** [378ª] peças do prédio já montadas e as que ainda vão entrar em volta da câmera ("Preparando o 3D" conta por aqui; antes só contava as peças
     *  soltas do mapa e dizia "Pronto" com o andar inteiro por montar). A fila de cada andar está em ordem: o que foi pedido fica no fim dela. */
    andamento(eng) {
      const cp = eng && eng._cp, r = { montadas: 0, faltam: 0 }; if (!cp || !this.stream) return r;
      cp.montados.forEach((m) => m.forEach((l) => { r.montadas += l.length; }));
      (cp.predios || []).forEach((P) => { const l = cp.adiados.get(P.id); if (!l || !P._pend) return; P._pend.forEach((k) => { const a = l.get(k); if (!a || !a.length) return; let i = 0, f = a.length; while (i < f) { const m = (i + f) >> 1; if (a[m]._p < 1e8) f = m; else i = m + 1; } r.faltam += a.length - i; }); });
      return r;
    },
    /** Antes de renderizar a câmera de CFTV `id`: mostra o andar dela (devolve a lista para desfazer). */
    antesRT(eng, id) {
      const map = eng && eng.mapData, o = map && (map.objects || []).find((x) => x.id === id); if (!o || !o.edificioId || !o.edificio || !eng._cp || !eng._cp.idx) return null;
      const lista = [], cp = eng._cp, cv = lista.cv = []; cp.idx.forEach((e) => { if (e.id === o.edificioId && Math.abs(e.k - o.edificio.andar) <= 0) { if (e.cv && e.cv.q !== cp.qv) { cv.push(e.cv, e.cv.q); e.cv.q = cp.qv; } if (e.n.userData._cpOculto && !e.n.userData._inst) { e.n.visible = true; lista.push(e.n); } } });
      return lista;
    },
    depoisRT(lista) { if (!lista) return; lista.forEach((n) => { n.visible = false; }); const c = lista.cv || []; for (let i = 0; i < c.length; i += 2) c[i].q = c[i + 1]; },
    /** Remove só as malhas de uma entidade (Apagar no 3D sem reconstruir a cena). */
    removerMalhas(eng, ref) {
      if (!eng || !eng._group || !ref) return 0; const id = ref.id, de = (n) => n && n.userData && n.userData.pick && n.userData.pick.ref && n.userData.pick.ref.id === id;
      const topo = eng._group.children.filter((n) => { if (de(n)) return true; let a = false; n.traverse && n.traverse((x) => { if (!a && de(x)) a = true; }); return a; });
      topo.forEach((n) => {
        eng._group.remove(n);
        n.traverse && n.traverse((x) => {
          if (x.userData && x.userData._inst && eng._instancedPools) { const pool = eng._instancedPools[x.userData._inst.poolKey]; if (pool) { if (!eng._zeroInstMatrix) eng._zeroInstMatrix = new eng.THREE.Matrix4().makeScale(0, 0, 0); pool.mesh.setMatrixAt(x.userData._inst.index, eng._zeroInstMatrix); pool.mesh.instanceMatrix.needsUpdate = true; } }
          if (!x.isMesh) return; try { x.geometry && x.geometry.dispose(); } catch (e) { /* ignora */ }
          const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m && !(m.userData && (m.userData.compartilhado || m.userData.odCompartilhado))) try { m.dispose(); } catch (e) { /* ignora */ } });
        });
      });
      eng._pickMeshes = (eng._pickMeshes || []).filter((m) => !de(m)); eng.pickables = (eng.pickables || []).filter((p) => !(p && p.ref && p.ref.id === id));
      if (eng._dynamicLights) eng._dynamicLights = eng._dynamicLights.filter((L) => { const fora = L.userData && L.userData.ownerObjId === id; if (fora && L.parent) L.parent.remove(L); return !fora; });   /* [379ª] a lâmpada continuava iluminando o teto depois de a luminária ser apagada */
      if (eng._cp) eng._cp.sujo = true; try { eng._setupCullMeshes(); } catch (e) { /* ignora */ }
      return topo.length;
    },
    info(eng) { const cp = eng && eng._cp; let ad = 0; if (cp) cp.adiados.forEach((m) => m.forEach((l) => { ad += l.length; })); return { indexados: cp && cp.idx ? cp.idx.length : 0, adiados: ad, ocultos: cp && cp.idx ? cp.idx.filter((e) => e.n.userData._cpOculto).length : 0 }; },
  };
  window.CullingPredial = CullingPredial;

  /** CFTV: ao renderizar a imagem de uma câmera do prédio, o andar dela precisa estar visível. */
  function ganchoCameraEngine() {
    const CE = window.CameraEngine; if (!CE || CE._cpGancho || !CE._renderizar) return; CE._cpGancho = true;
    const orig = CE._renderizar.bind(CE);
    CE._renderizar = function (eng, c, rtM, id) { const l = CullingPredial.antesRT(eng, id); try { return orig(eng, c, rtM, id); } finally { CullingPredial.depoisRT(l); } };
  }

  // ═════════════════════════════ 2. SUBSOLOS: piso abaixo do chão dentro do prédio ═════════════════════════════
  const _grade = { map: null, n: -1, t: 0, cel: null, glob: null };
  /** Grade espacial (4 m) das peças de prédio com subsolo — consulta O(peças perto) em vez de O(todos os objetos). */
  function gradePecas(map) {
    const agora = performance.now(), objs = (map && map.objects) || [];
    if (_grade.map === map && _grade.n === objs.length && agora - _grade.t < 1500) return _grade;
    const cel = new Map(), T = 4; objs.forEach((o) => {
      if (!o.edificioId || !o.edificio || o.colisaoTopo === false) return; const r = Math.max(+o.largura || 0.5, +o.profundidade || 0.5) * 0.75 + 0.2;
      const i0 = Math.floor((o.x - r) / T), i1 = Math.floor((o.x + r) / T), j0 = Math.floor((o.y - r) / T), j1 = Math.floor((o.y + r) / T);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j; if (!cel.has(k)) cel.set(k, []); cel.get(k).push(o); }
    });
    Object.assign(_grade, { map, n: objs.length, t: agora, cel, T }); return _grade;
  }
  function ganchoPisoSubsolo() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._cpSubsolo) return; M._cpSubsolo = true;
    const orig = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) {
      const r = orig.apply(this, arguments); const lim = opc && opc.limite;
      if (!map || !MB() || lim == null || lim > 0.12) return r;   /* acima do chão: o de sempre */
      const tot = MB().totens(map).find((mk) => { if (!mk.modular || !mk.modular.gerado) return false; const b = MB().norm(mk.modular); if (!(b.subsolos > 0)) return false; const l = MB().paraLocal(b, x, z); return Math.abs(l.u) <= b.largura / 2 && Math.abs(l.v) <= b.profundidade / 2; });
      if (!tot) return r;
      const G = gradePecas(map), lista = G.cel.get(Math.floor(x / G.T) + ',' + Math.floor(z / G.T)) || []; let best = null;
      for (const o of lista) { if (o.edificioId !== tot.id) continue; if (!M.pointInObjectFootprint(o, x, z)) continue; const top = M.objectTopHeightAt(o, x, z, map.alturaPiso, map); if (top <= lim + 1e-4 && (best == null || top > best)) best = top; }
      if (best == null) return r < lim ? r : -1e3;   /* buraco (poço/rampa sem piso): cai */
      return best;
    };
  }

  // ═════════════════════════════ 3. ELEVADORES: teclado de destino, casa de máquinas ═════════════════════════════
  const _maqCache = { sig: '', mapa: new Map() };
  function maquinasDe(map, c) {
    const sig = map.id + ':' + (map.objects || []).length; if (_maqCache.sig !== sig) { _maqCache.sig = sig; _maqCache.mapa = new Map(); (map.objects || []).forEach((o) => { if (!o.edificioId || !o.elevador || !/^(maquina-tracao|limitador-velocidade|quadro-comando-elevador)$/.test(o.tipo)) return; const k = o.edificioId + ':' + o.elevador.n; if (!_maqCache.mapa.has(k)) _maqCache.mapa.set(k, []); _maqCache.mapa.get(k).push(o); }); }
    return _maqCache.mapa.get(c.edificioId + ':' + ((c.elevador && c.elevador.n) || 0)) || [];
  }
  const _som = new Map();
  function gongo(alvo, desce) { const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (!AM || !SY || !AM.tocarEm) return; AM.tocarEm(alvo, (ctx, d) => { SY.bip(ctx, d, { freq: desce ? 880 : 1046, dur: 0.35, vol: 0.22 }); if (desce) SY.bip(ctx, d, { freq: 698, dur: 0.45, vol: 0.22, atraso: 0.38 }); return 1; }, { cat: 'efeitos', vol: 1.6 }); }
  function ganchoElevadores() {
    const M = MB(); if (!M || !M.ganchosElevador || M._cpElev) return; M._cpElev = true;
    M.ganchosElevador.push((map, c, s, dt, eng) => {
      const maqs = maquinasDe(map, c), H = altPiso(map), y = c.elevacao != null ? c.elevacao : 0.15;
      const andar = Math.round((y - 0.15) / H), mk = (map.objects || []).find((o) => o.id === c.edificioId), N = mk ? MB().norm(mk.modular).andares : 1;
      const txt = (andar === 0 ? 'T' : String(andar)) + (s.fase === 'movendo' ? (s.sentido > 0 ? '▲' : '▼') : '');
      maqs.forEach((o) => {
        const p = eng && eng._odPolias && eng._odPolias.get(o.id); if (p && s.dy) p.polia.rotation.x += s.dy / p.raio;   /* ω = v / r */
        const v = eng && eng._odVisores && eng._odVisores.get(o.id); if (v) v.escrever(txt);
      });
      /* ronco do motor na casa de máquinas enquanto a cabine anda; gongo ao chegar */
      const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer, maq = maqs.find((o) => o.tipo === 'maquina-tracao'), idS = 'elev:' + c.id;
      if (AM && SY && maq && AM.createSpatialSource) { if (s.fase === 'movendo' && !_som.has(idS)) { _som.set(idS, true); AM.createSpatialSource(maq.id, (ctx, dest) => SY.maquina(ctx, dest, { tipo: 'chiller', vol: 0.25 }), { id: idS, cat: 'maquinas', continuo: true, vol: 1.4, distMax: 18 }); } else if (s.fase !== 'movendo' && _som.has(idS)) { _som.delete(idS); try { AM.remover(idS); } catch (e) { /* ignora */ } } }
      if (s._faseAnt === 'movendo' && s.fase === 'portas') gongo(c.id, s.sentido < 0);
      s._faseAnt = s.fase; void N;
    });
  }
  /** Teclado do hall (clique no terminal): digite o andar de destino; o visor indica a cabine. */
  function abrirTeclado(ent) {
    const V = window.View3D, map = V && V._map; if (!map || !ent || !ent.edificioId || !ent.edificio) return false;
    const live = (map.objects || []).find((o) => o.id === ent.id) || ent, mk = (map.objects || []).find((o) => o.id === live.edificioId); if (!mk) return false;
    const b = MB().norm(mk.modular), N = b.andares, S = b.subsolos || 0, origem = live.edificio.andar, cont = V._container || document.body;
    const velho = cont.querySelector('.flashcard3d-overlay'); if (velho) velho.remove(); if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
    const el = document.createElement('div'); el.className = 'flashcard3d-overlay mb-teclado'; let buf = '', msg = '';
    const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '⌫'];
    const render = () => {
      el.innerHTML = '<div style="text-align:center;font-weight:700">🛗 Despacho por destino — ' + esc(MB().rotAndar(origem, N)) + '</div>'
        + '<div style="text-align:center;font-size:11px;opacity:.75;margin:2px 0 6px">Andares de ' + (S ? '−' + S : 'T') + ' a ' + (N - 1) + ' · T = 0</div>'
        + '<div style="font-family:monospace;font-size:26px;text-align:center;background:#0b1220;color:#38bdf8;border-radius:6px;padding:6px;min-height:40px">' + (msg || esc(buf || '_')) + '</div>'
        + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:8px">' + teclas.map((t) => '<button type="button" class="btn secondary" data-t="' + t + '" style="font-size:18px;padding:8px 0">' + t + '</button>').join('') + '</div>'
        + '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn primary" data-ok style="flex:1">OK</button><button type="button" class="btn sm" data-x>Fechar</button></div>';
      el.querySelectorAll('[data-t]').forEach((bt) => { bt.onclick = () => tecla(bt.dataset.t); });
      el.querySelector('[data-ok]').onclick = () => ok(); el.querySelector('[data-x]').onclick = fechar;
    };
    const tecla = (t) => { msg = ''; if (t === '⌫') buf = buf.slice(0, -1); else if (t === '−') buf = buf.indexOf('-') < 0 && !buf ? '-' : buf; else if (buf.replace('-', '').length < 2) buf += t; bip(880); render(); };
    const ok = () => {
      const a = parseInt(buf, 10); if (isNaN(a) || a < -S || a > N - 1) { msg = '<span style="color:#f87171;font-size:16px">Andar inválido</span>'; buf = ''; bip(300); render(); return; }
      const r = MB().despachar(map, live.edificioId, origem, a); buf = '';
      if (!r || r.erro) { msg = '<span style="color:#fbbf24;font-size:16px">' + esc((r && r.erro) || 'Sem elevador') + '</span>'; render(); return; }
      msg = '<span style="color:#4ade80">ELEVADOR ' + r.letra + '</span><div style="font-size:12px;color:#cbd5e1">→ ' + esc(MB().rotAndar(a, N)) + ' · ~' + r.espera + ' s</div>'; render(); bip(1046);
      falar('Elevador ' + r.letra + '.'); setTimeout(fechar, 3500);
    };
    const onKey = (e) => { if (!el.isConnected) return; if (/^(Digit|Numpad)\d$/.test(e.code)) tecla(e.code.slice(-1)); else if (e.key === '-' || e.code === 'NumpadSubtract') tecla('−'); else if (e.code === 'Backspace') tecla('⌫'); else if (e.code === 'Enter' || e.code === 'NumpadEnter') ok(); else if (e.code === 'Escape') fechar(); else return; e.preventDefault(); e.stopPropagation(); };
    function fechar() { window.removeEventListener('keydown', onKey, true); el.remove(); }
    const bip = (f) => { const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (AM && SY && AM.tocarEm) AM.tocarEm(live.id, (ctx, d) => SY.bip(ctx, d, { freq: f, dur: 0.07, vol: 0.18 }), { cat: 'efeitos', vol: 1.2 }); };
    window.addEventListener('keydown', onKey, true); render(); cont.appendChild(el); return true;
  }
  function falar(txt) { try { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1; const vz = speechSynthesis.getVoices().find((v) => /pt[-_]BR/i.test(v.lang)); if (vz) u.voice = vz; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) { /* sem voz */ } }

  // ═════════════════════════════ 4. ROBÔ RECEPCIONISTA ═════════════════════════════
  const _balao = new Map();
  function balao(eng, o, texto) {
    if (!eng || !eng.THREE || !eng.scene) return; const T = eng.THREE, ant = _balao.get(o.id); if (ant) { eng.scene.remove(ant.sp); ant.sp.material.map.dispose(); ant.sp.material.dispose(); clearTimeout(ant.tm); }
    /* balão do tamanho do texto (1 a 4 linhas) */
    const med = document.createElement('canvas').getContext('2d'); med.font = '22px system-ui,sans-serif'; const linhas = []; let l = ''; texto.split(' ').forEach((p) => { if (med.measureText(l + ' ' + p).width > 470) { linhas.push(l); l = p; } else l = (l ? l + ' ' + p : p); }); linhas.push(l); const nl = Math.min(4, linhas.length);
    const cv = document.createElement('canvas'), hc = 30 + nl * 28; cv.width = 512; cv.height = hc + 22; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(15,23,42,0.92)'; g.beginPath(); g.moveTo(20, 4); g.lineTo(492, 4); g.quadraticCurveTo(508, 4, 508, 20); g.lineTo(508, hc - 16); g.quadraticCurveTo(508, hc, 492, hc); g.lineTo(280, hc); g.lineTo(256, hc + 20); g.lineTo(232, hc); g.lineTo(20, hc); g.quadraticCurveTo(4, hc, 4, hc - 16); g.lineTo(4, 20); g.quadraticCurveTo(4, 4, 20, 4); g.fill();
    g.fillStyle = '#e0f2fe'; g.font = '22px system-ui,sans-serif'; linhas.slice(0, 4).forEach((t, i) => g.fillText(t, 20, 38 + i * 28));
    const tex = new T.CanvasTexture(cv), sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(2.4, 2.4 * cv.height / cv.width, 1); sp.renderOrder = 999;
    sp.position.set(o.x, (o.piso || 0) * altPiso(eng.mapData) + (+o.elevacao || 0) + 2.15, o.y); eng.scene.add(sp);
    const tm = setTimeout(() => { eng.scene.remove(sp); tex.dispose(); sp.material.dispose(); _balao.delete(o.id); }, 9000); _balao.set(o.id, { sp, tm });
  }
  function proximaFrase(o, eng) {
    const r = o.recepcao || (o.recepcao = {}), fr = (r.frases && r.frases.length) ? r.frases : (window.SkyscraperGenerator ? SkyscraperGenerator.FRASES : ['Olá!']);
    const i = (r.indice || 0) % fr.length, txt = String(fr[i]).replace('{predio}', r.nomePredio || 'nossa torre'); r.indice = i + 1;
    const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (AM && SY && AM.tocarEm) AM.tocarEm(o.id, (ctx, d) => { SY.bip(ctx, d, { freq: 784, dur: 0.12, vol: 0.18 }); SY.bip(ctx, d, { freq: 1175, dur: 0.18, vol: 0.18, atraso: 0.14 }); return 0.4; }, { cat: 'personagens', vol: 1.4 });
    setTimeout(() => falar(txt), 380); balao(eng, o, '🤖 ' + txt); r.ultima = performance.now();
    return txt;
  }
  let _tRec = 0;
  function quadroRecepcao(dt, view, eng) {
    _tRec += dt; if (_tRec < 0.5 || !view || !view._map || !view._camera) return; _tRec = 0;
    const cam = view._camera, eye = view.EYE_HEIGHT || 1.65, H = altPiso(view._map);
    (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(view._map, 'robo-recepcionista') : (view._map.objects || [])).forEach((o) => {
      if (o.tipo !== 'robo-recepcionista' || !o.recepcao || o.recepcao.ativa === false) return; const y = (o.piso || 0) * H + (+o.elevacao || 0);
      const d = Math.hypot(cam.x - o.x, cam.z - o.y); if (d > (o.recepcao.raio || 3.5) || Math.abs(cam.y - eye - y) > 1.2) { if (d > 8) o.recepcao._perto = false; return; }
      if (!o.recepcao._perto || performance.now() - (o.recepcao.ultima || 0) > 25000) { o.recepcao._perto = true; proximaFrase(o, eng); }
    });
  }

  // ═════════════════════════════ 5. APAGAR / EXCLUIR peça de prédio no 3D (incremental) ═════════════════════════════
  function ganchoApagar() {
    const V = window.View3D; if (!V || V._cpApagar || typeof V._confirmDeleteHit !== 'function') return; V._cpApagar = true;
    const orig = V._confirmDeleteHit;
    V._confirmDeleteHit = async function (hit) {
      const ref = hit && hit.ref; if (!ref || !ref.edificioId || !ref.edificio || !this._map || !this._engine || !/^(object|wall|porta|janela)$/.test(hit.type) || ref.tipo === 'edificio-modular') return orig.call(this, hit);
      const pos = hit.center || hit.pos, half = (hit.obb && hit.obb.half) || { x: 0.4, y: 0.4, z: 0.4 };
      const cor = hit.type === 'wall' ? (ref.material === 'vidro' ? '#bfe3ff' : '#cfc9bd') : hit.type === 'porta' ? '#8a5a34' : hit.type === 'janela' ? '#bfe3ff' : (ref.cor || '#8a92a3');
      try { this._engine.spawnDemolishEffect(pos, { x: half.x * 2, y: half.y * 2, z: half.z * 2 }, cor); } catch (e) { /* ignora */ }
      if (hit.type === 'object') Mapping.removeObject(this._map, ref.id); else if (hit.type === 'wall') Mapping.removeWall(this._map, ref.id); else if (hit.type === 'porta') Mapping.removeDoor(this._map, ref.id); else Mapping.removeWindow(this._map, ref.id);
      CullingPredial.removerMalhas(this._engine, ref);
      if (window.Eletrica && Eletrica.agendar3D) Eletrica.agendar3D();   /* [379ª] a luz da luminária apagada (a placa acesa e o halo) continuava no teto por alguns segundos, até a conta da elétrica ser refeita */
      if (MB() && MB().limparEletrica) MB().limparEletrica(this._map);
      Mapping.recalcBounds(this._map); DB.saveMap(this._map); if (MB()) MB().agendar(this._map);
      Utils.toast('Removido 🗑️ — ' + (ref.nome || ref.tipo || 'peça'), { type: 'ok', duration: 1400 });
    };
  }

  // ═════════════════════════════ 6. 2D: um andar do prédio por vez ═════════════════════════════
  function gancho2D() {
    if (typeof Map2DRenderer === 'undefined' || Map2DRenderer.prototype._cpAndar) return; Map2DRenderer.prototype._cpAndar = true;   /* eslint-disable-line no-undef */
    const P = Map2DRenderer.prototype, orig = P._pisoVisible;   /* eslint-disable-line no-undef */
    P._pisoVisible = function (entity, isWall) {
      if (entity && entity.edificioId && entity.edificio && this.mapData) {
        const mk = (this._cpTotens && this._cpTotens.n === (this.mapData.objects || []).length && this._cpTotens.m.get(entity.edificioId)) || (() => { const m = new Map(); (this.mapData.objects || []).forEach((o) => { if (o.tipo === 'edificio-modular') m.set(o.id, o); }); this._cpTotens = { n: (this.mapData.objects || []).length, m }; return m.get(entity.edificioId); })();
        const a = mk && mk.modular && mk.modular.andar2D; if (a != null && a !== '' && entity.edificio.andar !== +a && entity.edificio.papel !== 'cabine') return false;
      }
      return orig.call(this, entity, isWall);
    };
  }

  // ═════════════════════════════ 7. painel do totem: otimização ═════════════════════════════
  function ganchoPainel() {
    const M = MB(); const G = M && M.GERADORES && M.GERADORES['arranha-ceu']; if (!G || G._cpPainel) return; G._cpPainel = true;
    const pe = G.painelExtra, we = G.wireExtra;
    G.painelExtra = (obj) => (pe ? pe(obj) : '') + '<div class="map-panel-section"><div class="map-panel-section-title">⚡ Otimização no 3D</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-cp-stream style="width:auto"' + (CullingPredial.stream ? ' checked' : '') + '><span>Construir o interior de cada andar só quando a câmera chega perto (recomendado)</span></label><div style="font-size:11px;opacity:.75">Dentro do prédio só o andar atual e os vizinhos são desenhados; de fora, a casca e os andares próximos.</div></div>';
    G.wireExtra = (panel, obj, map, t) => { if (we) we(panel, obj, map, t); const c = panel.querySelector('[data-cp-stream]'); if (c) c.addEventListener('change', () => { CullingPredial.setStream(c.checked); toast(c.checked ? '⚡ Construção sob demanda ligada (vale ao reabrir o 3D).' : 'Construção sob demanda desligada (vale ao reabrir o 3D).'); }); };
  }

  // ═════════════════════════════ cliques 3D ═════════════════════════════
  function ganchoCliques() {
    const OT = window.ObjectTypes; if (!OT || OT._cpCliques) return; const t = OT.get('elevador-teclado'), r = OT.get('robo-recepcionista'); if (!t) return; OT._cpCliques = true;
    t._infra = true; t.clique3D = (entity) => abrirTeclado(entity);
    if (r) { r._infra = true; const ant = r.clique3D; r.clique3D = (entity, ctx) => { const V = window.View3D; if (entity && entity.recepcao && V && V._engine) { const o = (V._map.objects || []).find((x) => x.id === entity.id) || entity; proximaFrase(o, V._engine); return true; } return ant ? ant(entity, ctx) : false; }; }
    if (window.InfraTipos && InfraTipos._clique) InfraTipos._clique();
  }

  // ═════════════════════════════ instalação ═════════════════════════════
  function quadro(dt, view, eng) { try { quadroRecepcao(dt, view, eng); } catch (e) { /* ignora */ } ganchoApagar(); ganchoCameraEngine(); }
  function instalar() {
    ganchoMapping(); ganchoPisoSubsolo(); ganchoElevadores(); gancho2D(); ganchoPainel(); ganchoCliques();
    const ETS = window.EnvironmentTimeSystem; if (ETS && ETS.porQuadro && ETS.porQuadro.indexOf(quadro) < 0) ETS.porQuadro.push(quadro);
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
  window.PredioRuntime = { andarEfetivo, mesmoAndar, abrirTeclado, proximaFrase, gradePecas, CullingPredial, balaoTexto: balao };   /* [214ª] balaoTexto: falar() do SDK de scripts */
})();
