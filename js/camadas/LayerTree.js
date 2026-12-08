/* =====================================================================================================================
 * js/camadas/LayerTree.js — [227ª] ÁRVORE DE CAMADAS: abas, grupos aninhados e herança de visibilidade (window.LayerTree).
 *
 * Pedidos (prompts "Gerenciador de camadas" 1 e 2): abas de escopo no 1º nível; grupos dentro de grupos (árvore com recuo); qualquer
 * grupo pode ser COMPACTO (todas as camadas dele numa linha só, em grade com mesclas); visibilidade herdada estrita (aba/grupo oculto
 * oculta tudo o que está dentro); tudo lido/gravado na memória (o mapa aberto) e salvo no IndexedDB pela gravação com espera do app.
 *
 * MODELO (só metadados; as camadas continuam em `map.layers`, a ordem de lá continua sendo a ordem de desenho):
 *   map.camadasNos = [{ id, tipo: 'aba'|'grupo', nome, pai: id|null, visivel, formato: 'arvore'|'compacto'|'pasta',
 *                          estilo: 'grade'|'nome', alternar: 'segurar'|'clique', expandido, grade (GridMatrixParser) }]
 *   map.camadasAbaAtiva = id da aba mostrada (null = "Todas")
 *   camada.grupoPai = id do grupo/aba onde ela está (sem = raiz)
 *   camada.visivel = visibilidade EFETIVA (o que 2D/3D já consultam em todo lugar); enquanto um ancestral está oculto, a escolha
 *   própria fica guardada em camada.visivelPropria (assim nada do resto do app precisa saber da árvore).
 * Separado do DOM: o painel (LayerPanelManager.js) e a janela do grupo (GroupLayerSettings.js) só chamam estas funções.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const G = () => window.GridMatrixParser;
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '-' + Math.random().toString(36).slice(2, 10));

  const LayerTree = {
    nos(map) { if (!Array.isArray(map.camadasNos)) map.camadasNos = []; return map.camadasNos; },
    no(map, id) { return id ? (map.camadasNos || []).find((n) => n.id === id) || null : null; },
    camada(map, id) { return (map.layers || []).find((l) => l.id === id) || null; },
    paiIdDe(map, item) { return item.tipo === 'camada' ? (LayerTree.camada(map, item.id) || {}).grupoPai || null : (LayerTree.no(map, item.id) || {}).pai || null; },
    /** Ancestrais (do mais próximo para a raiz) de uma camada ou nó. */
    ancestrais(map, paiId) { const out = [], vistos = new Set(); let n = LayerTree.no(map, paiId); while (n && !vistos.has(n.id)) { vistos.add(n.id); out.push(n); n = LayerTree.no(map, n.pai); } return out; },
    descendeDe(map, noId, ancestralId) { return LayerTree.ancestrais(map, noId).some((n) => n.id === ancestralId); },

    /** Cria aba/grupo. */
    criar(map, tipo, dados) {
      /* [313ª] pedido verbatim: "Há três tipos de agrupamento de camadas: 'Aba', 'pasta' e 'grupo'. Faça com que haja apenas 'Aba' e 'Pasta'.
         Elimine o 'Grupo'." — todo nó que não é aba nasce PASTA (formato 'pasta'); o formato 'arvore' (o antigo "grupo") só vale para a aba
         vista em "Todas". 'compacto' continua só para as camadas FUNDIDAS (🔗 Fundir: várias camadas numa linha só). */
      const n = Object.assign({ id: uid(tipo === 'aba' ? 'laba' : 'lgrp'), tipo, nome: tipo === 'aba' ? 'Aba' : 'Pasta', pai: null, visivel: true,
        formato: tipo === 'aba' ? 'arvore' : 'pasta', estilo: 'grade', alternar: 'segurar', expandido: true, criadoEm: Date.now() }, dados || {});
      if (tipo !== 'aba') n.semPos = true;   /* [229ª] entra na lista do pai no lugar do 1º item colocado dentro (ver mover) */
      if (tipo === 'aba') n.pai = null;
      LayerTree.nos(map).push(n);
      return n;
    },
    /** Converte os grupos antigos (224ª/225ª: camada.grupoCamada + grupoLayout) em grupos compactos da árvore. */
    migrar(map) {
      let mudou = false; const L = map.layers || [];
      const gids = [...new Set(L.filter((l) => l.grupoCamada).map((l) => l.grupoCamada))];
      gids.forEach((gid) => {
        const ms = L.filter((l) => l.grupoCamada === gid), lay = ms[0].grupoLayout || {};
        if (!LayerTree.no(map, gid)) {
          const base = String(ms[0].nome || 'Grupo').replace(/ · \d+$/, '');
          const cols = lay.modo === 'tabela' ? Math.max(1, Math.min(ms.length, +lay.cols || Math.ceil(Math.sqrt(ms.length)))) : ms.length;
          LayerTree.criar(map, 'grupo', { id: gid, nome: base, formato: 'compacto', grade: G().padrao(ms.length, cols) });
        }
        ms.forEach((l) => { l.grupoPai = gid; delete l.grupoCamada; delete l.grupoLayout; });
        mudou = true;
      });
      return mudou;
    },
    /** Camadas (em ordem de desenho) dentro do nó (subárvore inteira); null = todas. */
    camadasDe(map, noId) {
      const L = map.layers || []; if (!noId) return L.slice();
      /* [328ª] "Deve ser possível mover tudo junto na camada também" — o id de uma CAMADA (não de aba/pasta) devolve só ela */
      if (!LayerTree.no(map, noId)) { const c = L.find((l) => l.id === noId); if (c) return [c]; }
      return L.filter((l) => l.grupoPai === noId || (l.grupoPai && LayerTree.descendeDe(map, l.grupoPai, noId)));
    },
    /** [229ª] "a ordem não deve ser aproximada, deve ser exata, pois ou se está antes de uma camada/aba ou se está depois": cada nível
     *  (raiz, aba, grupo em árvore/pasta) guarda a LISTA EXPLÍCITA dos filhos em map.camadasOrdem[pai] = ['c:<camada>', 'n:<nó>', …].
     *  A ordem da lista manda; map.layers (ordem de desenho) é refeita a partir dela (normalizar → busca em profundidade). Itens que
     *  ainda não estão na lista (camada nova, mapa antigo) entram pela posição em map.layers, ao lado do vizinho certo. Grupo compacto
     *  continua na ordem das células (= map.layers). */
    _chaveItem(f) { return (f.tipo === 'camada' ? 'c:' : 'n:') + f.id; },
    _chavePai(paiId) { return paiId || '_raiz'; },
    /** Filhos atuais (sem ordem) de `paiId`: [{tipo, id, ref, i0}] — i0 = 1º índice em map.layers (Infinity se vazio). */
    _filhosBrutos(map, paiId) {
      const L = map.layers || [], idx = new Map(L.map((l, i) => [l.id, i])), out = [];
      L.forEach((l) => { if ((l.grupoPai || null) === (paiId || null)) out.push({ tipo: 'camada', id: l.id, ref: l, i0: idx.get(l.id) }); });
      (map.camadasNos || []).forEach((n) => {
        if ((n.pai || null) !== (paiId || null)) return;
        const cs = LayerTree.camadasDe(map, n.id);
        out.push({ tipo: n.tipo, id: n.id, ref: n, i0: cs.length ? Math.min(...cs.map((l) => idx.get(l.id))) : Infinity });
      });
      return out;
    },
    /** Lista explícita (chaves) do nível `paiId`, já limpa e completada; grava em map.camadasOrdem. */
    lista(map, paiId) {
      const brutos = LayerTree._filhosBrutos(map, paiId), porChave = new Map(brutos.map((f) => [LayerTree._chaveItem(f), f]));
      const pai = LayerTree.no(map, paiId);
      if (pai && pai.formato === 'compacto') {   /* [313ª] camadas fundidas seguem a ordem de map.layers: lista guardada de antes (era pasta) sai */
        if (map.camadasOrdem && map.camadasOrdem[pai.id]) delete map.camadasOrdem[pai.id];
        return brutos.slice().sort((a, b) => a.i0 - b.i0).map(LayerTree._chaveItem);
      }
      if (!map.camadasOrdem || typeof map.camadasOrdem !== 'object') map.camadasOrdem = {};
      const kp = LayerTree._chavePai(paiId), salva = Array.isArray(map.camadasOrdem[kp]) ? map.camadasOrdem[kp] : null;
      let lst;
      if (!salva) {   /* migração: ordem antiga (1º índice; grupo vazio pela posição em que foi solto ou no fim) */
        const k = (f) => (Number.isFinite(f.i0) ? f.i0 : (Number.isFinite(f.ref.ordemVazio) ? f.ref.ordemVazio : 1e9 + (f.ref.criadoEm || 0) / 1e13));
        lst = brutos.slice().sort((a, b) => k(a) - k(b)).map(LayerTree._chaveItem);
        brutos.forEach((f) => { if (f.ref && f.ref.ordemVazio !== undefined) delete f.ref.ordemVazio; });
      } else {
        lst = []; const vistos = new Set();
        salva.forEach((c) => { if (porChave.has(c) && !vistos.has(c)) { vistos.add(c); lst.push(c); } });
        const faltam = brutos.filter((f) => !vistos.has(LayerTree._chaveItem(f))).sort((a, b) => a.i0 - b.i0);
        faltam.forEach((f) => {
          const c = LayerTree._chaveItem(f);
          if (!Number.isFinite(f.i0)) { lst.push(c); return; }   /* nó novo e vazio: no fim (mover/criar acertam o lugar) */
          /* entra antes do 1º irmão que está DEPOIS dele em map.layers (camada nova nasce acima da ativa) */
          const j = lst.findIndex((x) => { const g = porChave.get(x); return g && Number.isFinite(g.i0) && g.i0 > f.i0; });
          if (j >= 0) lst.splice(j, 0, c); else lst.push(c);
        });
      }
      const ant = salva ? salva.join('|') : null;
      if (ant !== lst.join('|')) map.camadasOrdem[kp] = lst;
      return lst;
    },
    /** Filhos diretos (camadas e nós) de `paiId` (null = raiz), na ordem exata da lista. k = posição. */
    filhos(map, paiId) {
      const brutos = LayerTree._filhosBrutos(map, paiId), porChave = new Map(brutos.map((f) => [LayerTree._chaveItem(f), f]));
      return LayerTree.lista(map, paiId).map((c, k) => { const f = porChave.get(c); return f ? { tipo: f.tipo, id: f.id, ref: f.ref, k } : null; }).filter(Boolean);
    },
    /** Grava a lista do nível (só chaves de filhos existentes; o resto é completado por lista()). */
    definirLista(map, paiId, chaves) {
      if (!map.camadasOrdem || typeof map.camadasOrdem !== 'object') map.camadasOrdem = {};
      map.camadasOrdem[LayerTree._chavePai(paiId)] = chaves.slice();
      return LayerTree.lista(map, paiId);
    },
    /** Arruma tudo: referências quebradas, camadas de um grupo sempre juntas na lista, grade dos compactos com todas as camadas. */
    normalizar(map) {
      const nos = LayerTree.nos(map), ids = new Set(nos.map((n) => n.id));
      /* [313ª] só Aba e Pasta: o antigo "grupo em árvore" vira pasta (mesmo conteúdo, mesma posição) */
      nos.forEach((n) => { if (n.tipo !== 'aba' && n.formato !== 'pasta' && n.formato !== 'compacto') n.formato = 'pasta'; if (n.tipo !== 'aba' && /^Grupo( \d+)?$/.test(String(n.nome || ''))) n.nome = String(n.nome).replace(/^Grupo/, 'Pasta'); });
      nos.forEach((n) => { if (n.pai && (!ids.has(n.pai) || n.pai === n.id || LayerTree.descendeDe(map, n.pai, n.id))) n.pai = null; if (n.tipo === 'aba') n.pai = null; });
      /* [313ª] pasta dentro de "camadas fundidas" (dado antigo) sobe para o nível do grupo fundido */
      nos.forEach((n) => { let p = LayerTree.no(map, n.pai), g = 0; while (p && p.formato === 'compacto' && g++ < 64) { n.pai = p.pai || null; p = LayerTree.no(map, n.pai); } });
      (map.layers || []).forEach((l) => { if (l.grupoPai && !ids.has(l.grupoPai)) delete l.grupoPai; });
      if (map.camadasOrdem) Object.keys(map.camadasOrdem).forEach((k) => { if (k !== '_raiz' && !ids.has(k)) delete map.camadasOrdem[k]; });
      if (map.camadasAbaAtiva && !(LayerTree.no(map, map.camadasAbaAtiva) || {}).tipo) map.camadasAbaAtiva = null;
      const nova = [], dfs = (paiId) => LayerTree.filhos(map, paiId).forEach((f) => (f.tipo === 'camada' ? nova.push(f.ref) : dfs(f.id)));
      dfs(null);
      const L = map.layers || [], mudou = nova.length === L.length && nova.some((l, i) => l !== L[i]);
      if (mudou) { L.length = 0; nova.forEach((l) => L.push(l)); }
      nos.forEach((n) => {
        if (n.formato !== 'compacto') return;
        const ms = LayerTree.filhos(map, n.id).filter((f) => f.tipo === 'camada').map((f) => f.id);
        n.grade = G().normalizar(n.grade || G().padrao(ms.length), ms.length);
        G().distribuir(n.grade, ms);
      });
      return mudou;
    },
    /** Visibilidade efetiva = própria E de todos os ancestrais (aba > grupos). */
    aplicarVisibilidade(map) {
      (map.layers || []).forEach((l) => {
        const oculto = LayerTree.ancestrais(map, l.grupoPai).some((n) => n.visivel === false);
        if (oculto) { if (l.visivelPropria === undefined) l.visivelPropria = l.visivel !== false; l.visivel = false; }
        else if (l.visivelPropria !== undefined) { l.visivel = !!l.visivelPropria; delete l.visivelPropria; }
      });
      LayerTree.aplicarBloqueio(map);
    },
    /** [313ª] pedido verbatim: "Verifique se toda a sistemática de diretórios (abas, pastas e camadas) está funcionando corretamente, sem
     *  falhas, sem bugs." — o teste com operações aleatórias achou o "🔒 Bloquear tudo" da aba/pasta só sendo aplicado na hora de marcar:
     *  camada que SAÍA da pasta bloqueada (arrastada, pasta desfeita, aba virando pasta…) continuava bloqueada para sempre (com o estado
     *  próprio guardado em bloqPropria e nunca devolvido), e camada que ENTRAVA (nova, arrastada, colada) ficava editável. Agora o bloqueio
     *  herdado é refeito a cada mudança da árvore, igual à visibilidade: dentro de aba/pasta bloqueada → bloqueada (o estado próprio fica em
     *  bloqPropria); fora → volta ao estado próprio. */
    aplicarBloqueio(map) {
      (map.layers || []).forEach((l) => {
        const acima = LayerTree.ancestrais(map, l.grupoPai).some((n) => n.bloqueada);
        if (acima) { if (l.bloqPropria === undefined) l.bloqPropria = !!l.bloqueada; else if (l.bloqueada === false) l.bloqPropria = false; l.bloqueada = true; }
        else if (l.bloqPropria !== undefined) { l.bloqueada = !!l.bloqPropria; delete l.bloqPropria; }
      });
    },
    visivelProprio(l) { return l.visivelPropria !== undefined ? !!l.visivelPropria : l.visivel !== false; },
    definirVisivelCamada(map, id, v) {
      const l = LayerTree.camada(map, id); if (!l) return;
      if (LayerTree.ancestrais(map, l.grupoPai).some((n) => n.visivel === false)) { l.visivelPropria = !!v; l.visivel = false; } else { l.visivel = !!v; delete l.visivelPropria; }
    },
    definirVisivelNo(map, id, v) { const n = LayerTree.no(map, id); if (n) { n.visivel = !!v; LayerTree.aplicarVisibilidade(map); } },
    /** Move uma camada ou um grupo (com tudo dentro): modo 'antes'|'depois' de `alvo` ({tipo,id}) ou 'dentro' do nó `alvo.id` (null = raiz). */
    mover(map, item, modo, alvo) {
      /* [313ª] (teste de invariantes) "camadas fundidas" (formato 'compacto') guardam só CAMADAS — uma pasta/aba solta ao lado de uma camada
         fundida, ou dentro do grupo fundido, vai para antes/depois do grupo fundido inteiro (antes ela entrava no meio das células) */
      if (item.tipo !== 'camada') {
        const cpt = (no) => no && no.formato === 'compacto';
        if (modo === 'dentro' && alvo && cpt(LayerTree.no(map, alvo.id))) { alvo = { tipo: 'grupo', id: alvo.id }; modo = 'depois'; }
        else if (modo !== 'dentro' && alvo) { const p = LayerTree.no(map, LayerTree.paiIdDe(map, alvo)); if (cpt(p)) alvo = { tipo: 'grupo', id: p.id }; }
        if (alvo && alvo.id === item.id) return false;
      }
      const novoPai = modo === 'dentro' ? (alvo && alvo.id) || null : LayerTree.paiIdDe(map, alvo);
      if (item.tipo !== 'camada') {
        if (!LayerTree.no(map, item.id)) return false;
        if (item.id === novoPai || (novoPai && LayerTree.descendeDe(map, novoPai, item.id))) return false;   // grupo dentro dele mesmo
        if ((LayerTree.no(map, item.id) || {}).tipo === 'aba' && novoPai) return false;   // aba fica sempre na raiz
      } else if (!LayerTree.camada(map, item.id)) return false;
      if (alvo && alvo.tipo === item.tipo && alvo.id === item.id) return false;
      /* [229ª] posição exata: tira a chave da lista do pai antigo e põe na do novo pai, antes/depois do alvo (ou no fim, "dentro") */
      const velhoPai = LayerTree.paiIdDe(map, item), kItem = LayerTree._chaveItem(item);
      const lv = LayerTree.lista(map, velhoPai).slice(), iVelho = lv.indexOf(kItem);
      if (iVelho >= 0) lv.splice(iVelho, 1);
      const destino = modo === 'dentro' ? LayerTree.no(map, novoPai) : null;
      if (destino && destino.semPos && (destino.pai || null) === (velhoPai || null) && LayerTree.camadasDe(map, destino.id).length === 0) {
        const kd = 'n:' + destino.id, j = lv.indexOf(kd); if (j >= 0) lv.splice(j, 1);
        lv.splice(iVelho >= 0 ? Math.min(iVelho, lv.length) : lv.length, 0, kd);   /* grupo recém-criado fica onde o item estava */
      }
      if (destino) delete destino.semPos;
      LayerTree.definirLista(map, velhoPai, lv);
      if (item.tipo === 'camada') { const l = LayerTree.camada(map, item.id); if (novoPai) l.grupoPai = novoPai; else delete l.grupoPai; }
      else { const n = LayerTree.no(map, item.id); n.pai = novoPai; delete n.semPos; }
      const ln = (velhoPai || null) === (novoPai || null) ? lv : LayerTree.lista(map, novoPai).filter((c) => c !== kItem);
      let pos = ln.length;
      if (modo !== 'dentro' && alvo) { const ia = ln.indexOf(LayerTree._chaveItem(alvo)); if (ia >= 0) pos = modo === 'antes' ? ia : ia + 1; }
      ln.splice(pos, 0, kItem);
      LayerTree.definirLista(map, novoPai, ln);
      const pn = LayerTree.no(map, novoPai);
      if (pn && pn.formato === 'compacto' && item.tipo === 'camada' && modo !== 'dentro' && alvo) {   /* compacto: ordem = map.layers */
        const L = map.layers, l = LayerTree.camada(map, item.id), a = alvo.tipo === 'camada' ? LayerTree.camada(map, alvo.id) : null;
        if (a && l !== a) { L.splice(L.indexOf(l), 1); L.splice(L.indexOf(a) + (modo === 'antes' ? 0 : 1), 0, l); }
      } else if (pn && pn.formato === 'compacto' && item.tipo === 'camada' && modo === 'dentro') {   /* entra como última célula */
        const L = map.layers, l = LayerTree.camada(map, item.id), outras = L.filter((x) => x !== l && (x.grupoPai || null) === pn.id);
        if (outras.length) { L.splice(L.indexOf(l), 1); L.splice(L.indexOf(outras[outras.length - 1]) + 1, 0, l); }
      }
      LayerTree.normalizar(map); LayerTree.aplicarVisibilidade(map);
      return true;
    },
    /** Grupo compacto do qual a camada faz parte (ou null). */
    compactoDe(map, layerId) { const l = LayerTree.camada(map, layerId), n = l && LayerTree.no(map, l.grupoPai); return n && n.formato === 'compacto' ? n : null; },
    /** "Fundir" (🔗): junta o item da camada ativa com o item logo abaixo dele (mesmo nível) num grupo compacto. */
    fundirAbaixo(map, layerId) {
      const l = LayerTree.camada(map, layerId); if (!l) return null;
      const g = LayerTree.compactoDe(map, layerId), item = g ? { tipo: 'grupo', id: g.id } : { tipo: 'camada', id: l.id };
      const irmaos = LayerTree.filhos(map, LayerTree.paiIdDe(map, item)), i = irmaos.findIndex((f) => f.id === item.id), prox = irmaos[i + 1];
      if (!prox || (prox.tipo !== 'camada' && prox.ref.formato !== 'compacto')) return null;
      let alvo = g;
      if (!alvo && prox.tipo !== 'camada') alvo = prox.ref;
      if (!alvo) { alvo = LayerTree.criar(map, 'grupo', { nome: String(l.nome || 'Fundidas').replace(/ · \d+$/, ''), formato: 'compacto', pai: l.grupoPai || null, grade: G().padrao(2) }); }
      const juntar = (cam) => { cam.grupoPai = alvo.id; };
      [item, prox].forEach((it) => {
        if (it.tipo === 'camada') juntar(LayerTree.camada(map, it.id));
        else if (it.id !== alvo.id) { LayerTree.filhos(map, it.id).forEach((f) => { if (f.tipo === 'camada') juntar(f.ref); else f.ref.pai = alvo.id; }); map.camadasNos = map.camadasNos.filter((n) => n.id !== it.id); }
      });
      const n = LayerTree.filhos(map, alvo.id).filter((f) => f.tipo === 'camada').length;
      if (alvo.grade && G().blocos(alvo.grade).length < n) G().redimensionar(alvo.grade, Math.min(G().MAX, n), alvo.grade.rows);
      LayerTree.normalizar(map); LayerTree.aplicarVisibilidade(map);
      return alvo;
    },
    /** "Desfundir" (✂️): tira SÓ a camada do grupo compacto; ela fica logo depois do grupo. Sobrou 1 camada => o grupo deixa de existir. */
    desfundir(map, layerId) {
      const g = LayerTree.compactoDe(map, layerId); if (!g) return false;
      LayerTree.mover(map, { tipo: 'camada', id: layerId }, 'depois', { tipo: 'grupo', id: g.id });
      const resto = LayerTree.filhos(map, g.id);
      if (resto.length <= 1) LayerTree.dissolver(map, g.id);
      return true;
    },
    /** Desfaz o grupo (o que está dentro sobe um nível, no mesmo lugar). */
    dissolver(map, noId) {
      const n = LayerTree.no(map, noId); if (!n) return false;
      const fs = LayerTree.filhos(map, noId), lp = LayerTree.lista(map, n.pai).slice(), i = lp.indexOf('n:' + noId);   /* [229ª] no lugar do grupo */
      if (i >= 0) { lp.splice(i, 1, ...fs.map(LayerTree._chaveItem)); LayerTree.definirLista(map, n.pai, lp); }
      fs.forEach((f) => { if (f.tipo === 'camada') { if (n.pai) f.ref.grupoPai = n.pai; else delete f.ref.grupoPai; } else f.ref.pai = n.pai; });
      map.camadasNos = map.camadasNos.filter((x) => x.id !== noId);
      if (map.camadasAbaAtiva === noId) map.camadasAbaAtiva = null;
      LayerTree.normalizar(map); LayerTree.aplicarVisibilidade(map);
      return true;
    },
    /** [235ª] Aba ↔ grupo. Aba vira grupo no mesmo lugar (raiz); grupo vira aba e sobe para a raiz, no lugar do ancestral de 1º nível dele
     *  (abas só existem no 1º nível). O conteúdo continua dentro. */
    /*  [245ª] "deve ser possível transformar uma Aba em uma Pasta e vice versa": `formato` opcional ('pasta' → a aba vira pasta). */
    converter(map, noId, formato) {
      const n = LayerTree.no(map, noId); if (!n) return false;
      if (n.tipo === 'aba') { n.tipo = 'grupo'; if (map.camadasAbaAtiva === n.id) map.camadasAbaAtiva = null; n.formato = 'pasta'; void formato; LayerTree.normalizar(map); return true; }   /* [313ª] aba vira PASTA (não há mais grupo) */
      if (n.pai) {
        const topo = LayerTree.ancestrais(map, n.pai).pop(), velho = LayerTree.lista(map, n.pai).filter((c) => c !== 'n:' + n.id);
        LayerTree.definirLista(map, n.pai, velho);
        const raiz = LayerTree.lista(map, null).filter((c) => c !== 'n:' + n.id), i = topo ? raiz.indexOf('n:' + topo.id) : -1;
        raiz.splice(i >= 0 ? i + 1 : raiz.length, 0, 'n:' + n.id); n.pai = null; LayerTree.definirLista(map, null, raiz);
      }
      /* [255ª] "Ao transformar uma 'Pasta' em 'Aba', o padrão para a 'Aba' deve ser o Formato 'Árvore (uma camada por linha)'" */
      if (n.formato === 'pasta') { n.formato = 'arvore'; n.expandido = true; }
      n.tipo = 'aba'; delete n.semPos; LayerTree.normalizar(map); LayerTree.aplicarVisibilidade(map);
      return true;
    },
    /** Rótulo curto da camada na grade (ex.: C, B, V, H). */
    rotuloCurto(l) {
      if (l.abrevCamada) return String(l.abrevCamada).slice(0, 4);
      const p = String(l.nome || '?').replace(/ · (\d+)$/, ' $1').trim().split(/\s+/).filter(Boolean);
      return (p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || '?').slice(0, 2)).toUpperCase();
    },
  };
  window.LayerTree = LayerTree;
})();
