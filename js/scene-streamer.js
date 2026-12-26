/* =====================================================================================================================
 * [214ª] CARREGAMENTO PROGRESSIVO DO CENÁRIO 3D (SceneStreamer).
 *
 * Pedido verbatim: "Otimize o carregamento dos objetos e a construção do cenário. Só porque tem 20000 itens não quer dizer que deve
 * carregar todos de uma única vez, carregue em segundo plano, mesmo que o cenário vá 'se montando'. Carregue blocos de alguns objetos
 * mais próximos do personagem e vá carregando em lotes (tanto no 2D quanto no 3D)."
 *
 * COMO FUNCIONA (3D — o 2D está em mapview.js, Map2DRenderer._lote2D):
 *   • No setScene (Engine3D), com mais de LIMIAR objetos, só entram NA HORA: os objetos a até RAIO_INICIAL m do personagem e os
 *     "estruturais" grandes (pisos, vias, terrenos, ferrovias, lajes — o chão em que se pisa e o que se vê de longe). O resto vai para
 *     uma FILA ordenada pela distância ao personagem.
 *   • A cada quadro (Engine3D.render) a fila é montada em LOTES, os mais próximos primeiro, com orçamento de ORCAMENTO_MS por quadro;
 *     a ordem é refeita a cada 0,5 s com a posição ATUAL do personagem (andou para outro lado → aquele lado passa na frente).
 *   • Um aviso discreto no canto ("🧱 Montando o cenário… 62 %") some ao terminar.
 *   • Peças de prédio de peças continuam com o corte/streaming por ANDAR do CullingPredial (od-predio-runtime.js) — este só cuida do
 *     resto do mapa. Objeto refeito antes da vez (script, painel, Apagar) sai da fila (não duplica malha).
 * Configuração: localStorage 'od.cena.lotes' = '0' desliga (monta tudo de uma vez, como antes).
 *
 * [244ª] CARREGAR SÓ ATÉ O CORTE + DESCARREGAR O QUE FICA LONGE. Pedido: "No mapa campus do Vale UFRGS, mesmo colocando o Fim (Far) da frustum
 * em 10 m, não houve alteração da quantidade de objetos carregados (6471 de 23552). A frustum deve controlar isto, assim como os chunks/setores e
 * o limite de objetos renderizados." Antes a fila montava TUDO (só a ordem seguia a distância). Agora:
 *   • raio de carga = min(distância de renderização, Fim/far da câmera) + 6 m de folga (Configurações 3D › "Carregar só até a distância de corte");
 *     a fila só monta o que está dentro dele — o resto espera a câmera chegar perto;
 *   • com "Descarregar o que fica longe", a cada 1 s os objetos montados por este carregamento que ficaram a mais de 1,25 × o raio + 8 m são
 *     desmontados (malhas e materiais liberados, até 400 por vez) e voltam para a fila;
 *   • continuam sempre montados: pisos, vias, terrenos, lajes e objetos grandes (≥ 8 m), peças de prédio de peças (corte por andar), imagens e
 *     o que anda (veículos, robôs, pessoas).
 *
 * [255ª] OPÇÕES DA MONTAGEM (Configurações 3D › Desempenho › "Montagem do cenário em segundo plano"). Pedido: "mesmo estando parado olhando para
 * uma direção fixa, o cenário fica sendo 'montado' de tempos em tempos. Opções como frequência, o que montar e quando." Causa: o raio de carga
 * usava o `camera3.far` do quadro, que a neblina do clima/hora (EnvironmentTimeSystem) move o tempo todo — o raio encolhia (descarregava) e
 * crescia (remontava) com a câmera parada; e a reavaliação rodava incondicional a cada 0,5 s/1 s. Agora o raio usa o Fim escolhido e a
 * reavaliação só acontece com motivo. Chaves (MapConfig): montagemAoEntrar3D / montagemMapaMuda3D ('lotes' | 'raio' | 'tudo'),
 * montagemAoMover3D, montagemPeriodica3D + montagemIntervalo3D (s), montagemPasso3D (m), montagemEstruturasNaHora3D, montagemRaioDetalhes3D (m),
 * montagemOrcamento3D / montagemOrcamentoMax3D (ms por quadro), montagemOcioso3D, montagemAviso3D; HLOD: hlodOrcamento3D (residencia-chunks.js).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LIMIAR = 250, RAIO_INICIAL = 30, ORCAMENTO_MS = 8, GRANDE_M = 8;
  const MOVEL = /^(carro|onibus|robo|pedestre|humanoide|elevador|trem|locomotiva|vagao|caminhao|moto|bicicleta|aviao|helicoptero|barco|drone|cachorro|gato|npc|mascote)/;
  /* [255ª] Opções da montagem (Configurações 3D › Desempenho › "Montagem do cenário em segundo plano"). */
  const num = (v, pad, a, b) => { const n = +v; return Number.isFinite(n) && v !== '' && v !== null ? Math.max(a, Math.min(b, n)) : pad; };
  const descEst = (eng) => { const c = (eng && eng._config) || {}; return c.descarregarEstruturas372 !== false && c.cargaPorDistancia !== false && c.descarregarLonge !== false; };   /* [372ª] */
  function opc(eng) {
    const c = (eng && eng._config) || {};
    return {
      entrar: c.montagemAoEntrar3D || 'lotes',          // 'lotes' | 'raio' (na hora o que está no raio de carga) | 'tudo' (tudo de uma vez)
      mapaMuda: c.montagemMapaMuda3D || 'lotes',        // idem, quando a cena é refeita porque o mapa mudou
      mover: c.montagemAoMover3D !== false,             // andar carrega/descarrega pelo raio
      periodica: c.montagemPeriodica3D !== false,       // reavalia de tempos em tempos (só se algo mudou)
      intervalo: num(c.montagemIntervalo3D, 1, 0.25, 30) * 1000,
      passo: num(c.montagemPasso3D, 2, 0.25, 50),       // m que a câmera precisa andar para reavaliar
      estruturas: c.montagemEstruturasNaHora3D !== false,
      raioDet: c.distanciaManda299 === false ? num(c.montagemRaioDetalhes3D, 0, 0, 500) : 0, // 0 = detalhes pequenos seguem o raio de carga — [300ª] com "A distância de renderização manda" ligada (padrão) nenhum detalhe deixa de ser montado dentro da distância ("se é 150m então todos os objetos dentro dos 150m devem ser renderizados")
      orc: num(c.montagemOrcamento3D, ORCAMENTO_MS, 1, 60),
      orcMax: num(c.montagemOrcamentoMax3D, 40, 1, 200),
      ocioso: c.montagemOcioso3D !== false,
      aviso: c.montagemAviso3D !== false,
    };
  }
  const DETALHE_M = 0.6;   /* [255ª] "detalhe pequeno": pegada menor que isto */
  /** [244ª] raio de carga (m) e se o descarregamento está ligado — Configurações 3D (MapConfig.cargaPorDistancia / descarregarLonge).
   *  [255ª] usa o Fim (far) ESCOLHIDO (Configurações 3D / override), não o `camera3.far` do quadro: a neblina do clima/hora (EnvironmentTimeSystem)
   *  aproxima e afasta esse plano o tempo todo, o raio oscilava junto e o cenário era descarregado e remontado de tempos em tempos com a câmera
   *  parada ("Montando o cenário em segundo plano… x %" sem nada mudar). */
  function raioCarga(eng) {
    const c = eng._config || {}; if (c.cargaPorDistancia === false) return Infinity;
    const rd = eng._renderDistance ? eng._renderDistance() : 42;
    const farU = eng._clipFarOverride != null ? eng._clipFarOverride : (Number.isFinite(+c.cameraZFar) && +c.cameraZFar > 0 ? +c.cameraZFar : Infinity);
    const folga = Number.isFinite(+c.montagemFolga353) && c.montagemFolga353 !== '' && c.montagemFolga353 != null ? Math.max(0, Math.min(30, +c.montagemFolga353)) : 6;   /* [353ª] folga configurável (Modo leve: 2 m) */
    /* [375ª D] "mesmo tendo milhares de objetos (12000, por exemplo) deve ter uma opção de os objetos ir sendo carregados. […] A mapa de um único prédio é
       muito mais rápido. Verifique a possibilidade de usar essa ideia" — montar só o que está a até N m da câmera (o resto chega conforme se anda),
       independente da distância de renderização: o mapa grande fica com a carga de um prédio só. */
    const perto = c.cargaPerto375 && c.cargaPerto375.ativo ? Math.max(8, Math.min(500, +c.cargaPerto375.m || 30)) : Infinity;
    return Math.min(Math.max(Math.min(8, rd), Math.min(rd, farU)) + folga, perto);
  }
  const descarregarLigado = (eng) => { const c = eng._config || {}; return c.cargaPorDistancia !== false && c.descarregarLonge !== false; };
  const TIPOS_SEMPRE = /^(piso|via-urbana|terreno|terreno-|ferrovia|estacao-ferroviaria|edificio-modular|calcada|rio|lago|ponte|tunel)/;
  const ligado = () => { try { return localStorage.getItem('od.cena.lotes') !== '0'; } catch (e) { return true; } };

  const SceneStreamer = {
    ativo: true, raioCarga,   /* [378ª] o interior dos prédios de peças usa o mesmo raio */
    reset(eng) {
      const objs = (eng.mapData && eng.mapData.objects) || [];
      /* [255ª] cena refeita do MESMO mapa (o mapa mudou com o Ver em 3D aberto) usa a opção "Quando o mapa muda"; a 1ª montagem, "Ao entrar" */
      const mid = eng.mapData && eng.mapData.id, refeita = !!(eng._ssMapaId && eng._ssMapaId === mid); eng._ssMapaId = mid;
      const O = opc(eng), modo = refeita ? O.mapaMuda : O.entrar;
      eng._ss = { fila: [], total: 0, feitos: 0, tOrdem: 0, usar: this.ativo && ligado() && modo !== 'tudo' && objs.length > LIMIAR, modo, refeita, cam: null, ids: null, idsN: -1, marcadosFeitos: new Set(), vivos: new Set(), descarregados: 0, tDesc: 0, raio: null, chk: null };
    },
    /** setScene: este objeto fica para depois? */
    adiar(eng, obj) {
      const ss = eng._ss; if (!ss || !ss.usar || !obj || eng.mode === 'wireframe') return false;
      if (obj.edificioId) return false;   /* prédio de peças: CullingPredial */
      /* [241ª] objeto de setor onde a câmera não está: nem entra na fila (o próprio setor monta quando a câmera entrar) — antes a fila tinha
         os ~20 mil objetos dos setores fechados do campus e levava minutos para ser esvaziada, um "não" de cada vez */
      const SV = window.SpatialOcclusionVolumeEngine; if (SV && SV.bloqueado && SV.bloqueado(eng, obj)) return true;
      if (!ss.cam) { const V = window.View3D, c = V && V._camera; ss.cam = c ? { x: c.x, z: c.z } : { x: 0, z: 0 }; }
      const tam = Math.max(+obj.largura || 0, +obj.profundidade || 0, (+obj.raio || 0) * 2);
      const O = opc(eng), estrutura = tam >= GRANDE_M || TIPOS_SEMPRE.test(obj.tipo || '') || obj.forma === 'imagem';
      if (estrutura && O.estruturas) { if (descEst(eng) && !MOVEL.test(obj.tipo || '')) (ss.estVivas || (ss.estVivas = new Set())).add(obj); return false; }   /* [372ª] estrutura também pode sair quando ficar além da distância visível */
      const d = Math.hypot((+obj.x || 0) - ss.cam.x, (+obj.y || 0) - ss.cam.z) - tam / 2;
      if (!MOVEL.test(obj.tipo || '') && !estrutura) ss.vivos.add(obj);   /* [244ª] candidato a descarregar quando ficar longe */
      const R = raioCarga(eng), det = !estrutura && tam < DETALHE_M && O.raioDet > 0 && O.raioDet < R;
      /* [255ª] "raio": monta na hora tudo o que está no raio de carga (detalhes pequenos, no raio deles) — sem a montagem em lotes depois */
      const naHora = ss.modo === 'raio' ? (det ? O.raioDet : R) : Math.min(RAIO_INICIAL, det ? O.raioDet : R);
      if (d <= naHora) return false;
      ss.vivos.delete(obj); ss.fila.push({ o: obj, d, dr: d, det, est: estrutura }); ss.total++;
      return true;
    },
    /** [255ª] distância "efetiva" na fila: um detalhe pequeno só entra a até o raio dos detalhes (mesma comparação com o raio de carga) */
    _dEf(e, R, O) { if (e.est && this._rdVis > R) return e.dr - (this._rdVis - R); return e.det && O.raioDet > 0 && O.raioDet < R ? e.dr + (R - O.raioDet) : e.dr; },
    _idsVivos(eng) { const ss = eng._ss, objs = (eng.mapData && eng.mapData.objects) || []; if (ss.idsN !== objs.length || !ss.ids) { ss.ids = new Set(objs); ss.idsN = objs.length; } return ss.ids; },
    /** Por quadro: monta o próximo lote (mais perto primeiro). Orçamento ADAPTATIVO: 8 ms num quadro normal; máquina lenta (quadro longo)
     *  ganha até 40 ms por quadro (30 % do intervalo), senão a montagem levaria minutos. Sobra de tempo ocioso do navegador
     *  (requestIdleCallback) também é usada para montar mais objetos entre os quadros. */
    quadro(eng, camera) {
      const ss = eng && eng._ss; if (!ss || !ss.usar) return;
      const agora = performance.now(), O = opc(eng); ss.raio = raioCarga(eng); try { this._rdVis = eng._renderDistance ? Math.max(eng._renderDistance(), eng.camera3 ? Math.min(eng.camera3.far, 1e6) : 0) : 0; } catch (e) { this._rdVis = 0; }
      /* [255ª] Reavaliação (reordenar a fila pela posição da câmera + descarregar o que ficou longe) só quando há motivo — antes era
         incondicional a cada 0,5 s / 1 s: "Ao mover-se" = a câmera andou ≥ "passo" m (no máximo 4×/s); "Periodicamente" = a cada "intervalo" s,
         se o raio de carga ou a fila mudaram (config, objeto novo). Parado e sem mudanças, nada é reavaliado nem remontado. Com "Ao mover-se"
         desligado a referência fica presa na posição em que a cena foi montada. */
      const ref = O.mover ? camera : (ss.cam || camera);
      const chk = ss.chk, andou = !chk || Math.hypot(ref.x - chk.x, ref.z - chk.z) >= O.passo, raioMudou = !chk || Math.abs((chk.raio === Infinity ? 1e9 : chk.raio) - (ss.raio === Infinity ? 1e9 : ss.raio)) >= 1, filaMudou = !chk || chk.n !== ss.fila.length + ss.vivos.size;
      const desde = agora - ss.tOrdem;
      const porMover = O.mover && andou && desde >= 250;
      const porTempo = O.periodica && (raioMudou || filaMudou) && desde >= O.intervalo;
      if (!chk || porMover || porTempo) {
        ss.tOrdem = agora;
        if (descarregarLigado(eng) && (andou || raioMudou) && !(eng._andando378 && eng._andando378() && agora - (ss.tDesc378 || 0) < 3000)) { ss.tDesc378 = agora; try { this._descarregar(eng, ref, O); } catch (e) { console.warn('[Cena] descarregar', e); } }
        const cx = ref.x, cz = ref.z, R = ss.raio;
        ss.fila.forEach((e) => { const tam = Math.max(+e.o.largura || 0, +e.o.profundidade || 0, (+e.o.raio || 0) * 2); e.dr = Math.hypot((+e.o.x || 0) - cx, (+e.o.y || 0) - cz) - tam / 2; e.d = this._dEf(e, R, O); });
        ss.fila.sort((a, b) => b.d - a.d);   /* o mais perto fica no FIM (pop) */
        ss.chk = { x: ref.x, z: ref.z, raio: ss.raio, n: ss.fila.length + ss.vivos.size };
      }
      const pendentes = ss.fila.length && ss.fila[ss.fila.length - 1].d <= ss.raio;   /* [244ª] só o que está dentro do raio de carga */
      if (!pendentes) { if (ss.total && !ss.fim) { ss.fim = true; this._hud(null); if (ss.montouDesdeFim !== false) { if (eng._ms378 > 45 && ss.tDep378 && agora - ss.tDep378 < 2500) ss.fim = false; else { ss.tDep378 = agora; this._depois(eng); ss.montouDesdeFim = false; } } }   /* [378ª] andando, a fila perto esvazia e enche o tempo todo: o acabamento (listas de corte + cabos) roda no máximo a cada 2,5 s com o quadro lento */ return; }
      ss.fim = false;
      const dtQ = ss.tQ ? agora - ss.tQ : 16; ss.tQ = agora; ss.camUlt = camera;
      /* [378ª] andando com o quadro lento, a peça que ainda está longe não toma mais 30 % do quadro (até 40 ms de uma vez): 10 ms; o que está a menos de
         10 m da câmera continua com o orçamento cheio (não falta nada por perto) */
      const andando = eng._andando378 && eng._andando378() && ss.fila[ss.fila.length - 1].d > 10;
      this._montar(eng, andando ? Math.min(10, Math.max(4, O.orc)) : Math.min(Math.max(O.orc, O.orcMax), Math.max(O.orc, dtQ * 0.3)));
      if (O.aviso) this._hud(Math.round(ss.feitos / Math.max(1, ss.total) * 100)); else this._hud(null);
      if (O.ocioso && !ss.ocioso && typeof window.requestIdleCallback === 'function') { ss.ocioso = true; window.requestIdleCallback((dl) => { ss.ocioso = false; if (eng._ss !== ss || !ss.fila.length) return; this._montar(eng, Math.max(0, Math.min(30, dl.timeRemaining() - 2))); }, { timeout: 200 }); }
    },
    _montar(eng, orcamento) {
      const ss = eng._ss, vivos = this._idsVivos(eng), wf = eng.mode === 'wireframe', t0 = performance.now(); let n = 0;
      while (ss.fila.length && (n === 0 || performance.now() - t0 < orcamento)) {
        if (ss.raio != null && ss.fila[ss.fila.length - 1].d > ss.raio) break;   /* [244ª] o resto está além do raio de carga */
        const ent = ss.fila.pop(), o = ent.o; ss.feitos++;
        if (!vivos.has(o) || o.visibility === false || ss.marcadosFeitos.has(o.id)) continue;
        if (!MOVEL.test(o.tipo || '') && !ent.est) ss.vivos.add(o); else if (ent.est && descEst(eng) && !MOVEL.test(o.tipo || '')) (ss.estVivas || (ss.estVivas = new Set())).add(o); ss.montouDesdeFim = true;   /* [255ª] estrutura (mesmo vinda da fila) nunca é descarregada */        const antes = eng._group.children.length;
        try { eng._buildOneObjectMesh(o, wf, 0x78c8ff); eng._applyObjMaterialOverride(o, antes); } catch (e) { console.warn('[Cena] montar ' + o.tipo, e); }
        n++;
      }
      const agora = performance.now();
      if (n) { ss.sujo = true; if (!ss.tSetup || agora - ss.tSetup > (eng._andando378 && eng._andando378() ? 4000 : 250)) { ss.tSetup = agora; this._setup(eng); } }
      return n;
    },
    _setup(eng) { const ss = eng._ss; ss.sujo = false; try { eng._setupCullMeshes(); } catch (e) { /* ignora */ } try { if (eng._setupWallOcclusionMeshes) eng._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ } if (eng._cp) eng._cp.sujo = true; if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos(); },
    _depois(eng) { this._setup(eng); if (window.Eletrica && Eletrica.agendar3D) Eletrica.agendar3D();   /* [378ª] luzes e interruptores do que acabou de ser montado */ try { if (eng.rebuildCabos) eng.rebuildCabos(); } catch (e) { /* ignora */ } },
    _hud(pct) {
      const V = window.View3D, cont = V && V._container; if (!cont) return; let el = cont.querySelector('#ss-hud');
      if (pct == null) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'ss-hud'; el.style.cssText = 'position:absolute;left:12px;bottom:64px;z-index:40;background:rgba(15,23,42,.82);color:#e2e8f0;font:12px system-ui,sans-serif;padding:4px 10px;border-radius:999px;pointer-events:none'; cont.appendChild(el); }
      el.textContent = '🧱 Montando o cenário em segundo plano… ' + pct + ' %';
    },
    /** O objeto foi montado por outro caminho (refeito incremental) → não montar de novo. */
    marcarFeito(eng, id) { if (eng && eng._ss) eng._ss.marcadosFeitos.add(id); if (eng && eng._cp && eng._cp.adiadosIds) eng._cp.adiadosIds.delete(id); },
    /* [375ª A] `perto` = o que ainda falta montar DENTRO do raio de carga (a fila também guarda, para sempre, o que está longe) */
    info(eng) { const ss = eng && eng._ss; return ss ? { usar: ss.usar, total: ss.total, feitos: ss.feitos, fila: ss.fila.length, perto: ss.chk && ss.raio != null ? ss.fila.reduce((n, e) => n + (e.d <= ss.raio ? 1 : 0), 0) : ss.fila.length, raio: ss.raio === Infinity ? null : ss.raio, vivos: ss.vivos ? ss.vivos.size : 0, descarregados: ss.descarregados || 0 } : null; },
    /** [244ª] Desmonta os objetos (montados por este carregamento) que ficaram longe e devolve-os à fila. */
    _descarregar(eng, camera, O) {
      const ss = eng._ss, R = ss.raio; if (!isFinite(R) || (!ss.vivos.size && !(ss.estVivas && ss.estVivas.size))) return 0;
      O = O || opc(eng);
      const lim = R * 1.25 + 8, cx = camera.x, cz = camera.z, objsVivos = this._idsVivos(eng), sai = [];
      const usaDet = O.raioDet > 0 && O.raioDet < R, limDet = O.raioDet * 1.25 + 4;
      for (const o of ss.vivos) {
        if (!objsVivos.has(o)) { ss.vivos.delete(o); continue; }
        const tam = Math.max(+o.largura || 0, +o.profundidade || 0, (+o.raio || 0) * 2), d = Math.hypot((+o.x || 0) - cx, (+o.y || 0) - cz) - tam / 2;
        const det = usaDet && tam < DETALHE_M;   /* [255ª] detalhe pequeno: sai ao passar do raio dos detalhes */
        if (d > (det ? limDet : lim)) { sai.push({ o, d, dr: d, det }); if (sai.length >= 400) break; }
      }
      /* [372ª] "cidades com várias estradas (kilômetros)": andando 2,8 km pela cidade de teste as geometrias na placa iam de 429 para 2.015 e o
         navegador de teste ficou sem memória — as estruturas (prédios, estradas, peças grandes) nunca eram descarregadas. Como o World Partition
         da Unreal (células fora do alcance são descarregadas), a estrutura que fica além da distância VISÍVEL (+20 % e 40 m de folga) sai da
         cena e volta para a fila; ela é montada de novo quando entra na distância visível (não só no raio de carga dos móveis).
         Configurações 3D › 🔻 LOD automático… › "Descarregar estruturas além da distância visível" (padrão ligado). */
      if (ss.estVivas && ss.estVivas.size && descEst(eng) && sai.length < 400) {
        const limEst = Math.max(lim, (this._rdVis || 0) * 1.2 + 40);
        for (const o of ss.estVivas) {
          if (!objsVivos.has(o)) { ss.estVivas.delete(o); continue; }
          const tam = Math.max(+o.largura || 0, +o.profundidade || 0, (+o.raio || 0) * 2), d = Math.hypot((+o.x || 0) - cx, (+o.y || 0) - cz) - tam / 2;
          if (d > limEst) { sai.push({ o, d, dr: d, det: false, est: true }); if (sai.length >= 400) break; }
        }
      }
      if (!sai.length || typeof eng.descarregarObjetos !== 'function') return 0;
      const n = eng.descarregarObjetos(sai.map((e) => e.o));
      sai.forEach((e) => { e.d = this._dEf(e, R, O); ss.vivos.delete(e.o); if (ss.estVivas) ss.estVivas.delete(e.o); ss.marcadosFeitos.delete(e.o.id); ss.fila.push(e); });
      ss.fila.sort((a, b) => b.d - a.d); ss.descarregados += sai.length; ss.total += sai.length;
      return n;
    },
  };
  window.SceneStreamer = SceneStreamer;

  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._ssGancho) return; E.prototype._ssGancho = true;
    const r0 = E.prototype.rebuildObjectIncremental;
    /* [372ª] "cidades com várias estradas (kilômetros)": o objeto que está na fila (descarregado por estar longe, ou ainda não montado) não é
       remontado por quem pede "refazer este objeto" — a sincronização 2D→3D (MapView._sync3DLive, ao gravar o mapa) pedia isso para TODOS
       os objetos sem malha viva, e os 312 prédios da cidade de teste, descarregados pelo carregamento por distância, voltavam todos para a cena
       (e nunca mais saíam, porque não estavam mais na fila). Ele será montado com os dados atuais quando entrar no raio; a fila é reordenada
       já no próximo quadro (o objeto pode ter sido movido para perto). */
    SceneStreamer.naFila = function (eng, obj) {
      const ss = eng && eng._ss; if (!ss || !ss.usar || !ss.fila || !ss.fila.length || !obj) return null;
      const k = ss.fila.length + '|' + ss.feitos + '|' + ss.total;
      if (ss._idxK !== k) { ss._idx = new Map(); ss.fila.forEach((e) => ss._idx.set(e.o, e)); ss._idxK = k; }
      return ss._idx.get(obj) || null;
    };
    /* [378ª] "sem travadinhas" — CAUSA MEDIDA de travadas de vários segundos: a peça montada pelo carregamento por distância não ganhava a "linha
       de base" (posição/tamanho que a malha representa). Na gravação seguinte do mapa a sincronização 2D→3D achava que TODAS elas eram
       desconhecidas e refazia uma por uma — 1.786 peças, ~8 ms cada: 17 s parado, logo depois de andar pelo mapa. Agora quem monta grava a base. */
    const b378 = E.prototype._buildOneObjectMesh;
    if (typeof b378 === 'function') E.prototype._buildOneObjectMesh = function (obj) { const r = b378.apply(this, arguments); if (this._liveBase && obj && obj.id && this._liveSnap) { try { this._liveBase.set(obj, this._liveSnap(obj)); } catch (e) { /* ignora */ } } return r; };
    if (typeof r0 === 'function') E.prototype.rebuildObjectIncremental = function (obj) { if (obj && obj.id && SceneStreamer.naFila(this, obj) && !this._ss.marcadosFeitos.has(obj.id)) { this._ss.chk = null; return true; }   /* [372ª] */
      if (obj && obj.id) { SceneStreamer.marcarFeito(this, obj.id); if (this._cp && this._cp.adiados && obj.edificioId && obj.edificio) { const l = this._cp.adiados.get(obj.edificioId), a = l && l.get(obj.edificio.andar); if (a) { const i = a.findIndex((x) => x === obj || (x && x.e === obj)); if (i >= 0) a.splice(i, 1); } if (window.CullingPredial && CullingPredial._vivo && this._cp.montados) CullingPredial._vivo(this._cp, obj.edificioId, obj.edificio.andar, obj, 'obj'); } }   /* [232ª] entradas { e, kind } e registro do que está montado */ return r0.apply(this, arguments); };
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
})();
