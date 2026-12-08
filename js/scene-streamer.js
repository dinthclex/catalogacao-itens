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
    return Math.max(Math.min(8, rd), Math.min(rd, farU)) + folga;
  }
  const descarregarLigado = (eng) => { const c = eng._config || {}; return c.cargaPorDistancia !== false && c.descarregarLonge !== false; };
  const TIPOS_SEMPRE = /^(piso|via-urbana|terreno|terreno-|ferrovia|estacao-ferroviaria|edificio-modular|calcada|rio|lago|ponte|tunel)/;
  const ligado = () => { try { return localStorage.getItem('od.cena.lotes') !== '0'; } catch (e) { return true; } };

  const SceneStreamer = {
    ativo: true,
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
      if (estrutura && O.estruturas) return false;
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
    _dEf(e, R, O) { return e.det && O.raioDet > 0 && O.raioDet < R ? e.dr + (R - O.raioDet) : e.dr; },
    _idsVivos(eng) { const ss = eng._ss, objs = (eng.mapData && eng.mapData.objects) || []; if (ss.idsN !== objs.length || !ss.ids) { ss.ids = new Set(objs); ss.idsN = objs.length; } return ss.ids; },
    /** Por quadro: monta o próximo lote (mais perto primeiro). Orçamento ADAPTATIVO: 8 ms num quadro normal; máquina lenta (quadro longo)
     *  ganha até 40 ms por quadro (30 % do intervalo), senão a montagem levaria minutos. Sobra de tempo ocioso do navegador
     *  (requestIdleCallback) também é usada para montar mais objetos entre os quadros. */
    quadro(eng, camera) {
      const ss = eng && eng._ss; if (!ss || !ss.usar) return;
      const agora = performance.now(), O = opc(eng); ss.raio = raioCarga(eng);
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
        if (descarregarLigado(eng) && (andou || raioMudou)) { try { this._descarregar(eng, ref, O); } catch (e) { console.warn('[Cena] descarregar', e); } }
        const cx = ref.x, cz = ref.z, R = ss.raio;
        ss.fila.forEach((e) => { const tam = Math.max(+e.o.largura || 0, +e.o.profundidade || 0, (+e.o.raio || 0) * 2); e.dr = Math.hypot((+e.o.x || 0) - cx, (+e.o.y || 0) - cz) - tam / 2; e.d = this._dEf(e, R, O); });
        ss.fila.sort((a, b) => b.d - a.d);   /* o mais perto fica no FIM (pop) */
        ss.chk = { x: ref.x, z: ref.z, raio: ss.raio, n: ss.fila.length + ss.vivos.size };
      }
      const pendentes = ss.fila.length && ss.fila[ss.fila.length - 1].d <= ss.raio;   /* [244ª] só o que está dentro do raio de carga */
      if (!pendentes) { if (ss.total && !ss.fim) { ss.fim = true; this._hud(null); if (ss.montouDesdeFim !== false) this._depois(eng); ss.montouDesdeFim = false; } return; }
      ss.fim = false;
      const dtQ = ss.tQ ? agora - ss.tQ : 16; ss.tQ = agora; ss.camUlt = camera;
      this._montar(eng, Math.min(Math.max(O.orc, O.orcMax), Math.max(O.orc, dtQ * 0.3)));
      if (O.aviso) this._hud(Math.round(ss.feitos / Math.max(1, ss.total) * 100)); else this._hud(null);
      if (O.ocioso && !ss.ocioso && typeof window.requestIdleCallback === 'function') { ss.ocioso = true; window.requestIdleCallback((dl) => { ss.ocioso = false; if (eng._ss !== ss || !ss.fila.length) return; this._montar(eng, Math.max(0, Math.min(30, dl.timeRemaining() - 2))); }, { timeout: 200 }); }
    },
    _montar(eng, orcamento) {
      const ss = eng._ss, vivos = this._idsVivos(eng), wf = eng.mode === 'wireframe', t0 = performance.now(); let n = 0;
      while (ss.fila.length && (n === 0 || performance.now() - t0 < orcamento)) {
        if (ss.raio != null && ss.fila[ss.fila.length - 1].d > ss.raio) break;   /* [244ª] o resto está além do raio de carga */
        const ent = ss.fila.pop(), o = ent.o; ss.feitos++;
        if (!vivos.has(o) || o.visibility === false || ss.marcadosFeitos.has(o.id)) continue;
        if (!MOVEL.test(o.tipo || '') && !ent.est) ss.vivos.add(o); ss.montouDesdeFim = true;   /* [255ª] estrutura (mesmo vinda da fila) nunca é descarregada */        const antes = eng._group.children.length;
        try { eng._buildOneObjectMesh(o, wf, 0x78c8ff); eng._applyObjMaterialOverride(o, antes); } catch (e) { console.warn('[Cena] montar ' + o.tipo, e); }
        n++;
      }
      const agora = performance.now();
      if (n) { ss.sujo = true; if (!ss.tSetup || agora - ss.tSetup > 250) { ss.tSetup = agora; this._setup(eng); } }
      return n;
    },
    _setup(eng) { const ss = eng._ss; ss.sujo = false; try { eng._setupCullMeshes(); } catch (e) { /* ignora */ } try { if (eng._setupWallOcclusionMeshes) eng._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ } if (eng._cp) eng._cp.sujo = true; if (window.PCSim3D && PCSim3D.marcarCabos) PCSim3D.marcarCabos(); },
    _depois(eng) { this._setup(eng); try { if (eng.rebuildCabos) eng.rebuildCabos(); } catch (e) { /* ignora */ } },
    _hud(pct) {
      const V = window.View3D, cont = V && V._container; if (!cont) return; let el = cont.querySelector('#ss-hud');
      if (pct == null) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'ss-hud'; el.style.cssText = 'position:absolute;left:12px;bottom:64px;z-index:40;background:rgba(15,23,42,.82);color:#e2e8f0;font:12px system-ui,sans-serif;padding:4px 10px;border-radius:999px;pointer-events:none'; cont.appendChild(el); }
      el.textContent = '🧱 Montando o cenário em segundo plano… ' + pct + ' %';
    },
    /** O objeto foi montado por outro caminho (refeito incremental) → não montar de novo. */
    marcarFeito(eng, id) { if (eng && eng._ss) eng._ss.marcadosFeitos.add(id); if (eng && eng._cp && eng._cp.adiadosIds) eng._cp.adiadosIds.delete(id); },
    info(eng) { const ss = eng && eng._ss; return ss ? { usar: ss.usar, total: ss.total, feitos: ss.feitos, fila: ss.fila.length, raio: ss.raio === Infinity ? null : ss.raio, vivos: ss.vivos ? ss.vivos.size : 0, descarregados: ss.descarregados || 0 } : null; },
    /** [244ª] Desmonta os objetos (montados por este carregamento) que ficaram longe e devolve-os à fila. */
    _descarregar(eng, camera, O) {
      const ss = eng._ss, R = ss.raio; if (!isFinite(R) || !ss.vivos.size) return 0;
      O = O || opc(eng);
      const lim = R * 1.25 + 8, cx = camera.x, cz = camera.z, objsVivos = this._idsVivos(eng), sai = [];
      const usaDet = O.raioDet > 0 && O.raioDet < R, limDet = O.raioDet * 1.25 + 4;
      for (const o of ss.vivos) {
        if (!objsVivos.has(o)) { ss.vivos.delete(o); continue; }
        const tam = Math.max(+o.largura || 0, +o.profundidade || 0, (+o.raio || 0) * 2), d = Math.hypot((+o.x || 0) - cx, (+o.y || 0) - cz) - tam / 2;
        const det = usaDet && tam < DETALHE_M;   /* [255ª] detalhe pequeno: sai ao passar do raio dos detalhes */
        if (d > (det ? limDet : lim)) { sai.push({ o, d, dr: d, det }); if (sai.length >= 400) break; }
      }
      if (!sai.length || typeof eng.descarregarObjetos !== 'function') return 0;
      const n = eng.descarregarObjetos(sai.map((e) => e.o));
      sai.forEach((e) => { e.d = this._dEf(e, R, O); ss.vivos.delete(e.o); ss.marcadosFeitos.delete(e.o.id); ss.fila.push(e); });
      ss.fila.sort((a, b) => b.d - a.d); ss.descarregados += sai.length; ss.total += sai.length;
      return n;
    },
  };
  window.SceneStreamer = SceneStreamer;

  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._ssGancho) return; E.prototype._ssGancho = true;
    const r0 = E.prototype.rebuildObjectIncremental;
    if (typeof r0 === 'function') E.prototype.rebuildObjectIncremental = function (obj) { if (obj && obj.id) { SceneStreamer.marcarFeito(this, obj.id); if (this._cp && this._cp.adiados && obj.edificioId && obj.edificio) { const l = this._cp.adiados.get(obj.edificioId), a = l && l.get(obj.edificio.andar); if (a) { const i = a.findIndex((x) => x === obj || (x && x.e === obj)); if (i >= 0) a.splice(i, 1); } if (window.CullingPredial && CullingPredial._vivo && this._cp.montados) CullingPredial._vivo(this._cp, obj.edificioId, obj.edificio.andar, obj, 'obj'); } }   /* [232ª] entradas { e, kind } e registro do que está montado */ return r0.apply(this, arguments); };
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
})();
