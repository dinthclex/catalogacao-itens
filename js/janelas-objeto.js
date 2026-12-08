/* js/janelas-objeto.js — [346ª rodada] ESPECIFICAÇÕES E HISTÓRICO EM JANELAS SEPARADAS, SCRIPTS NA JANELA DE PROPRIEDADES E A FICHA DO
 * DISPOSITIVO (como a aba Dispositivos da extensão) NO 2D E NO 3D, COM CONSTRUTOR DE RÓTULOS, CAMPOS E GRUPOS (window.JanelasObjeto346).
 *
 * Pedidos (verbatim, resumidos):
 *  • "No 'Ver em 3D', no 'Modo Edição', na lista de opções do objeto: 'Scripts' deve ficar na janela de propriedades; 'Especificações' e
 *    'Histórico deste objeto' devem abrir janelas separadas (configurável nas configurações 3D). Na janela de propriedades, uma caixa de
 *    marcar controla as duas (dentro da janela ou em janela separada), padrão janela separada."
 *  • "Faça uma janela com as informações do dispositivo, como a da extensão em 'Dispositivos' (Ir até, Editar, Mover, Excluir), no 2D e no
 *    3D, com um construtor para os rótulos, campos e grupos (fieldsets). Nas configurações 3D: opção de ficar só esta janela, ou unificar
 *    Especificações, Patrimônio e Histórico nela."
 *
 * Causa: no cartão de opções do 3D, "📋 Especificações" e "📜 Histórico" abriam DENTRO do cartão (que crescia e empurrava os botões) e
 * "📜 Scripts" era mais uma opção da lista, embora a janela de propriedades já tenha o grupo Scripts; a ficha de dispositivo com IP/MAC e os
 * botões Ir até/Editar/Mover/Excluir só existia na extensão.
 *
 * O que faz:
 *  • CARTÃO DO 3D: com "Especificações e Histórico em janela separada" (janelasSeparadas346, padrão ligada) os dois botões abrem cada um a
 *    sua janela (arrastável, ✕); desligada, abrem dentro do cartão como antes. "📜 Scripts" sai da lista (scriptsNaPropriedade346, padrão
 *    ligada) — fica no grupo Scripts da janela 📐 Propriedades.
 *  • JANELA DE PROPRIEDADES (2D e 3D): caixa "Especificações e Histórico em janela separada" (a mesma opção). Marcada, os dois blocos
 *    viram os botões "📋 Especificações ↗" e "📜 Histórico ↗"; desmarcada, ficam dentro da janela.
 *  • FICHA DO DISPOSITIVO (aparelhos: computador, impressora, projetor, switch…): título, tipo e lugar, grupos de campos (Identificação, Rede,
 *    Lugar…) e os botões Ir até · Editar · Mover · Excluir. Abre pelo botão "🖧 Ficha do dispositivo" do cartão (3D) e da janela de
 *    propriedades (2D/3D). Configurações 3D › "Ficha do dispositivo": "Botão no cartão" (padrão), "Só a ficha" (clicar num aparelho no Modo
 *    Edição abre direto a ficha, com "⋯ Mais opções" para o cartão) ou "Ficha unificada" (a ficha traz também Especificações, Patrimônio e
 *    Histórico). Os valores vêm do objeto, da rede do simulador e das Especificações (IP/MAC/máscara… reconhecidos como na busca inteligente).
 *  • CONSTRUTOR (botão "🧩 Montar a ficha…" na própria ficha e nas Configurações 3D): grupos com nome (fieldsets), campos com rótulo e
 *    origem (Nome, Tipo, IP, MAC, Máscara, Gateway, DNS, Nome na rede, VLAN, Patrimônio, Nº de série, Lugar, Andar, uma especificação pelo
 *    rótulo…), ordem por arrastar, "mostrar campos vazios" — guardado em fichaDispositivo346.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const separadas = () => cfg().janelasSeparadas346 !== false;
  const modoFicha = () => (['botao', 'so', 'unificada'].indexOf(cfg().janelaDispositivoModo346) >= 0 ? cfg().janelaDispositivoModo346 : 'botao');
  const toast = (t, tipo) => { try { Utils.toast(t, { type: tipo || 'ok' }); } catch (e) { /* ignora */ } };
  const janela = (t, w, c) => window.ListaOrdenavel346.janela(t, w, c);
  const em3D = (el) => { const V = window.View3D; return !!(V && V._container && el && V._container.contains(el)); };
  const mapaDe = (el) => { const V = window.View3D; return (em3D(el) && V._map) || (window.MapView && MapView._map) || (V && V._map); };
  const rotTipo = (t) => { try { return (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(t)) || t || ''; } catch (e) { return t || ''; } };
  const classe = (o) => { try { return window.PCSim && PCSim.classeDe ? PCSim.classeDe(o.tipo) : null; } catch (e) { return null; } };
  const ehDisp = (o) => !!o && !!window.BuscaInteligente346 && BuscaInteligente346.ehDispositivo(o, classe(o), rotTipo(o.tipo));
  const ICONE = (o) => { const c = classe(o), t = String(o.tipo || '').toLowerCase(); return c === 'notebook' ? '💻' : c === 'impressora' || /impressora/.test(t) ? '🖨️' : /projetor/.test(t) ? '📽️' : /switch|roteador|rede/.test(t) || c === 'rede' ? '🌐' : /camera|cftv/.test(t) ? '📷' : /telefone/.test(t) ? '☎️' : '🖥️'; };

  /* ── Especificações / Histórico em janelas ── */
  function salvar(map, o) { try { (window.MapView && MapView._map === map && MapView._saveMap) ? MapView._saveMap() : DB.saveMap(map); } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._map === map && (map.objects || []).some((x) => x.id === o.id)) V._engine?.rebuildObjectIncremental?.(o); } catch (e) { /* ignora */ } }
  const editavel = () => { const V = window.View3D; return V ? V._modelarObjetosHabilitado !== false : true; };
  function abrirEspec(map, o) {
    const OS = window.ObjectStandard; if (!OS || !OS.especHtml) return;
    const j = janela('📋 Especificações — ' + (o.nome || rotTipo(o.tipo) || 'objeto'), 380, { centro: true }), host = document.createElement('div'); j.corpo.appendChild(host);
    host.innerHTML = OS.especHtml(o, 'je346', true); OS.wireEspecUi(host, o, 'je346', () => salvar(map, o), true); j.centrar(); return j;   /* [347ª] "a janela deles deve aparecer bem no meio da tela" */
  }
  function abrirHist(map, o) {
    const OS = window.ObjectStandard; if (!OS || !OS.historicoHtml) return;
    const j = janela('📜 Histórico — ' + (o.nome || rotTipo(o.tipo) || 'objeto'), 380, { centro: true }), host = document.createElement('div'); j.corpo.appendChild(host);
    host.innerHTML = OS.historicoHtml(o, 'jh346'); OS.wireHistoricoUi(host, o, 'jh346', () => salvar(map, o)); j.centrar(); return j;
  }

  /* ── cartão de opções do 3D ── */
  /* [350ª] "Na janela de propriedades dos objetos, tem o botão especificações e o botão histórico. Pesquise algum jeito de embutir eles no
   * 'Ficha do dispositivo', assim só fica um botão que concentra todas as informações. [...] o checkbox 'Especificações e Histórico em janela
   * separada' deve ser eliminado. No 'Ver em 3D', ao apontar para um objeto e der dois cliques, aparece um botão flutuante ('i', de informação)
   * e ao clicar nele, uma ficha aparece. Agora, deve ser a 'Ficha do dispositivo'." — padrão "ficha única" (como a ficha de um ativo nos
   * sistemas de inventário: identificação, campos, especificações, patrimônio e histórico na mesma janela, em seções que abrem e fecham).
   * Em qualquer objeto: aparelhos ganham "🖧 Ficha do dispositivo"; os demais, "🗂️ Ficha do objeto". */
  const rotBotao = (o) => (ehDisp(o) ? '🖧 Ficha do dispositivo' : '🗂️ Ficha do objeto');
  const TIT_BOTAO = 'Tudo deste objeto numa janela só: campos da ficha (editáveis em "Editar"), Especificações, Patrimônio e Histórico, com Ir até · Mover · Excluir';
  function instalarView() {
    const V = window.View3D; if (!V || !V._showObjectCard3D) return false; if (V._jo346) return true; V._jo346 = true;
    const s0 = V._showObjectCard3D;
    V._showObjectCard3D = function (obj) {
      this._cardObj346 = obj;
      if (obj && modoFicha() === 'so' && ehDisp(obj) && !this._fichaPular346) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrirFicha(this._map, obj, true); return; }
      this._fichaPular346 = false;
      return s0.apply(this, arguments);
    };
    /* o "ℹ️" do duplo clique abre a ficha (objetos do mapa); o resto (paredes, portas…) continua com a ficha antiga */
    if (typeof V._abrirFichaObjeto3D === 'function' && !V._abrirFichaObjeto3D._f350) {
      const f0 = V._abrirFichaObjeto3D;
      V._abrirFichaObjeto3D = function (ent) { const m = this._map, o = ent && (m && (m.objects || []).find((x) => x.id === ent.id)); if (o && cfg().fichaNoInfo350 !== false) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrirFicha(m, o, true); return; } return f0.apply(this, arguments); };
      V._abrirFichaObjeto3D._f350 = true;
    }
    return true;
  }
  function ajustarCartao(card) {
    if (card._jo346) return; const V = window.View3D, o = V && V._cardObj346; if (!o) return; card._jo346 = true;
    const map = V._map, alvo = () => (map.objects || []).find((x) => x.id === o.id) || o;
    if (cfg().scriptsNaPropriedade346 !== false) { const b = card.querySelector('#v3d-fc-scripts'); if (b) b.style.display = 'none'; }
    ['#v3d-fc-espec-toggle', '#v3d-obj-hist-toggle'].forEach((q) => { const b = card.querySelector(q); if (b) b.style.display = 'none'; });   /* agora dentro da ficha */
    card.addEventListener('click', (e) => { const b = e.target.closest('#v3d-fc-espec-toggle, #v3d-obj-hist-toggle'); if (!b) return; e.preventDefault(); e.stopPropagation(); abrirFicha(map, alvo(), true, b.id === 'v3d-fc-espec-toggle' ? 'espec' : 'hist'); }, true);
    if (modoFicha() !== 'so' || !ehDisp(o)) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn block sm'; b.style.marginTop = '2px'; b.style.marginBottom = '6px';
      b.textContent = rotBotao(o); b.title = TIT_BOTAO;
      b.addEventListener('click', (e) => { e.stopPropagation(); abrirFicha(map, alvo(), true); });
      const tit = card.firstElementChild; if (tit && tit.nextSibling) card.insertBefore(b, tit.nextSibling); else card.prepend(b);
    }
    /* [350ª] faces, arestas, vértices e triângulos na janela de propriedades do 3D */
    try { if (window.MalhaContagem350) { const gq = MalhaContagem350.grupoDoObjeto(alvo()); if (gq) { const s = MalhaContagem350.contar(gq), d = document.createElement('div'); d.className = 'malha350'; d.style.cssText = 'font-size:11.5px;opacity:.8;margin:2px 0 6px'; d.title = 'Contagem como no Blender: faces = polígonos, arestas sem as diagonais internas, vértices sem repetição; triângulos = o que a placa de vídeo desenha'; d.textContent = '📐 ' + MalhaContagem350.linha(s); card.appendChild(d); } } } catch (e) { /* ignora */ }
  }

  /* ── janela de propriedades (2D e 3D): um botão só ── */
  function ajustarPropriedades(pn) {
    const map = mapaDe(pn); if (!map) return; const o = (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId); if (!o) return;
    const espH = pn.querySelector('#obj-espec-header'), espBloco = espH && espH.closest('.map-panel-field'), hist = pn.querySelector('.map-panel-historico');
    if (espBloco) espBloco.style.display = 'none'; if (hist) hist.style.display = 'none';
    let box = pn.querySelector('.jo346');
    if (box && box.dataset.oid !== String(o.id)) { box.remove(); box = null; }
    if (!box && (espBloco || hist)) {
      box = document.createElement('div'); box.className = 'map-panel-section jo346'; box.style.margin = '6px 0'; box.dataset.oid = String(o.id);
      box.innerHTML = '<button type="button" class="btn secondary sm" data-a="ficha" style="width:100%" title="' + esc(TIT_BOTAO) + '">' + rotBotao(o) + ' <span style="opacity:.7;font-size:11px">(' + ((o.especificacoes || []).length) + ' espec. · histórico)</span></button>';
      const ref = espBloco || hist; ref.parentNode.insertBefore(box, ref);
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const alvo = (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId) || o; abrirFicha(map, alvo, em3D(pn)); });
    }
  }

  /* ── ficha do dispositivo ── */
  /* [350ª] "Ao clicar em 'Montar a ficha...', o primeiro campo (mais largo) deve ser o que define o nome do fieldset [...] e os demais abaixo, deve
   * ser somente uma entrada que define o nome da entrada. Pois é para montar a estrutura da ficha. Os valores que se ligaram a esses nomes devem
   * ser inseridos pelo botão 'Editar' da 'Ficha do dispositivo'." — a estrutura (MODELO, vale para todos os aparelhos) é só: grupos com nome e
   * campos com nome. O valor de cada campo, em cada aparelho, fica no objeto (o.ficha350[nome do campo]) e é escrito em "Editar". Campos com
   * nome conhecido (IP, MAC, Máscara, Patrimônio, Nº de série…) já vêm preenchidos com o que estiver no objeto e, ao editar, gravam também no
   * lugar de origem (o.rede.ip, o.nome…), para a rede simulada e a busca verem o mesmo valor. Campo com o mesmo nome de uma linha das
   * Especificações mostra o valor dela. Nada é inventado: sem valor gravado, o campo fica vazio. */
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const SIN = { nome: 'nome', tipo: 'tipo', modelo: 'modelo', marca: 'marca', fabricante: 'marca', patrimonio: 'patrimonio', 'n de serie': 'serie', 'no de serie': 'serie', 'numero de serie': 'serie', serie: 'serie',
    'nome na rede': 'hostname', hostname: 'hostname', ip: 'ip', 'endereco ip': 'ip', mascara: 'mascara', 'mascara de rede': 'mascara', gateway: 'gateway', dns: 'dns', mac: 'mac', 'endereco mac': 'mac', vlan: 'vlan', rede: 'rede', 'rede cidr': 'rede',
    lugar: 'lugar', andar: 'andar', posicao: 'posicao', descricao: 'descricao' };
  const fonteDe = (rot) => SIN[norm(rot)] || null;
  const REDE = { ip: 'ip', mac: 'mac', mascara: 'mascara', gateway: 'gateway', dns: 'dns', hostname: 'hostname', vlan: 'vlan' };
  const PADRAO = { vazios: true, grupos: [
    { nome: 'Identificação', campos: ['Nome', 'Tipo', 'Modelo', 'Marca', 'Patrimônio', 'Nº de série'] },
    { nome: 'Rede', campos: ['Nome na rede', 'IP', 'Máscara', 'Gateway', 'DNS', 'MAC', 'VLAN'] },
    { nome: 'Lugar', campos: ['Lugar', 'Andar', 'Posição'] }] };
  /* antigos (346ª: [fonte, rótulo]) viram só o rótulo */
  const layout = () => { const L = cfg().fichaDispositivo346; const B = L && Array.isArray(L.grupos) && L.grupos.length ? JSON.parse(JSON.stringify(L)) : JSON.parse(JSON.stringify(PADRAO));
    B.grupos.forEach((g) => { g.campos = (g.campos || []).map((c) => (Array.isArray(c) ? (c[1] || String(c[0]).replace(/^esp:/, '')) : String(c || ''))).filter((c) => c.trim()); }); if (B.vazios == null) B.vazios = true; return B; };
  function especPor(o, nomeCampo, rotulo) {
    const L = Array.isArray(o.especificacoes) ? o.especificacoes : [], BI = window.BuscaInteligente346;
    if (rotulo) { const s = L.find((x) => x && norm(x.label) === norm(rotulo)); return s ? (s.value != null ? s.value : s.valor) : ''; }
    for (const s of L) { if (!s) continue; const v = s.value != null ? s.value : s.valor; if (BI && BI.classificar(s.label, v) === nomeCampo) return v; }
    return '';
  }
  function valores(map, o, itens) {
    const BG = window.BuscaGeral340, rd = Object.assign({}, (o.pc && o.pc.rede) || {}, (o.impressora && o.impressora.rede) || {}, (o.rede && typeof o.rede === 'object') ? o.rede : {});   /* só o que está gravado no objeto */
    let lugar = ''; try { const est = BG && BG.estrutura ? BG.estrutura(map) : null; lugar = est && o.layerId && est.caminho.get(o.layerId) ? est.caminho.get(o.layerId).filter(Boolean).join(' › ') : ''; } catch (e) { /* ignora */ }
    const pats = (o.itemIds || []).map((x) => (itens || []).find((it) => it.id === (x && x.id ? x.id : x))).filter(Boolean).map((it) => it.patrimonio || it.descricao).filter(Boolean).join(', ');
    const ip = rd.ip || especPor(o, 'IP'), masc = rd.mascara || especPor(o, 'Máscara');
    let cidr = ''; try { const INV = window.InventarioRede342; cidr = INV && INV.redeDoIp ? INV.redeDoIp(ip, masc) : ''; } catch (e) { cidr = ''; }
    return { nome: o.nome || '', tipo: rotTipo(o.tipo), modelo: typeof o.modelo === 'string' ? o.modelo : especPor(o, null, 'modelo'), marca: especPor(o, null, 'marca') || especPor(o, null, 'fabricante'),
      patrimonio: pats || especPor(o, 'patrimônio'), serie: especPor(o, 'nº de série'), hostname: rd.hostname || especPor(o, 'nome na rede'), ip: ip || (rd.modo === 'dhcp' || rd.dhcp === true ? '(DHCP)' : ''), mascara: masc,
      gateway: rd.gateway || especPor(o, 'Gateway'), dns: rd.dns || especPor(o, 'DNS'), mac: rd.mac || especPor(o, 'MAC'), vlan: rd.vlan || especPor(o, 'VLAN'), rede: cidr, lugar,
      andar: (o.piso || 0) ? (o.piso + 'º andar') : 'Térreo', posicao: 'X ' + (+o.x || 0).toFixed(2) + ' · Z ' + (+o.y || 0).toFixed(2) + ((+o.elevacao || 0) > 0.05 ? ' · ' + (+o.elevacao).toFixed(2) + ' m de altura' : ''), descricao: o.descricao || '' };
  }
  const SO_LEITURA = { tipo: 1, lugar: 1, andar: 1, posicao: 1, rede: 1, patrimonio: 1 };   /* vêm do mapa: mudam movendo ou associando */
  function valorCampo(o, v, rot) {
    const f = o.ficha350 && Object.prototype.hasOwnProperty.call(o.ficha350, rot) ? o.ficha350[rot] : null; if (f != null && f !== '') return f;
    const fo = fonteDe(rot); if (fo) return v[fo] || ''; return especPor(o, null, rot) || '';
  }
  function gravarCampo(o, rot, val) {
    val = String(val == null ? '' : val).trim(); const fo = fonteDe(rot);
    if (fo === 'nome') { o.nome = val; return; }
    if (fo === 'descricao') { o.descricao = val; return; }
    if (REDE[fo]) { o.rede = (o.rede && typeof o.rede === 'object') ? o.rede : {}; if (val) o.rede[REDE[fo]] = val; else delete o.rede[REDE[fo]]; return; }
    o.ficha350 = o.ficha350 || {}; if (val) o.ficha350[rot] = val; else delete o.ficha350[rot];
  }
  let fichaAtual = null;
  async function abrirFicha(map, o, no3D, abrirSecao) {
    let itens = []; try { itens = await DB.getAllItems(); } catch (e) { itens = []; }
    const j = janela(rotBotao(o), 400, { centro: true }); j.el.classList.add('ficha346'); fichaAtual = { j, map, o, no3D, editando: false };
    const abertas = new Set(abrirSecao ? [abrirSecao] : []);
    const desenhar = () => {
      const L = layout(), v = valores(map, o, itens), ed = fichaAtual.editando;
      let h = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:2px"><b style="font-size:15px">' + ICONE(o) + ' ' + esc(o.nome || rotTipo(o.tipo)) + '</b></div><div style="font-size:12px;opacity:.75;margin-bottom:6px">' + esc([rotTipo(o.tipo), v.lugar, v.andar].filter(Boolean).join(' · ')) + '</div>';
      if (ed) h += '<div style="font-size:12px;background:rgba(59,130,246,.14);border:1px solid rgba(59,130,246,.45);border-radius:6px;padding:4px 7px;margin-bottom:6px">✏️ Editando os valores deste objeto. Campos cinza vêm do mapa (mude movendo ou associando o patrimônio).</div>';
      L.grupos.forEach((g, gi) => {
        const linhas = (g.campos || []).map((rot, ci) => {
          const val = valorCampo(o, v, rot), fo = fonteDe(rot);
          if (ed) return '<dt style="opacity:.75;align-self:center">' + esc(rot) + '</dt><dd style="margin:0 0 3px"><input type="text" data-f="' + gi + ':' + ci + '" value="' + esc(val === '(DHCP)' ? '' : val) + '"' + (SO_LEITURA[fo] ? ' disabled title="Vem do mapa"' : '') + ' style="width:100%;box-sizing:border-box;background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:3px 6px;font:inherit' + (SO_LEITURA[fo] ? ';opacity:.55' : '') + '"></dd>';
          if ((val == null || String(val).trim() === '') && !L.vazios) return '';
          return '<dt style="opacity:.7">' + esc(rot) + '</dt><dd style="margin:0 0 3px;font-weight:600;word-break:break-word">' + esc(val == null || val === '' ? '—' : val) + '</dd>';
        }).join('');
        if (linhas) h += '<fieldset style="border:1px solid var(--border,#2a303a);border-radius:8px;padding:4px 8px;margin:0 0 6px"><legend style="font-size:12px;padding:0 4px">' + esc(g.nome) + '</legend><dl style="display:grid;grid-template-columns:auto 1fr;gap:1px 10px;margin:0;font-size:12.5px">' + linhas + '</dl></fieldset>';
      });
      h += ed ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0"><button type="button" class="btn sm" data-a="salvar">💾 Salvar</button><button type="button" class="btn secondary sm" data-a="cancelar">Cancelar</button></div>'
        : '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0"><button type="button" class="btn sm" data-a="ir" title="Leva a vista até o objeto">Ir até</button><button type="button" class="btn secondary sm" data-a="editar" title="Escrever os valores dos campos desta ficha (deste objeto)">✏️ Editar</button><button type="button" class="btn secondary sm" data-a="mover" title="Depois clique no chão do mapa (no 3D, mire o chão e clique)">Mover</button><button type="button" class="btn danger sm" data-a="excluir">Excluir</button>' + (window.OtimizacaoHibrida350 ? '<button type="button" class="btn secondary sm" data-a="lod" title="[350ª] Controle de LOD: quando este tipo de objeto vira caixa impostora ou malha reduzida (longe) e quando fica detalhado (perto)">📉 LOD</button>' : '') + '</div>';
      h += '<div data-un></div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">' + (no3D && modoFicha() === 'so' ? '<button type="button" class="btn secondary sm" data-a="mais">⋯ Mais opções</button>' : '') + '<button type="button" class="btn secondary sm" data-a="montar" title="Montar a ESTRUTURA da ficha (MODELO PARA TODOS os dispositivos): grupos (quadros) e os nomes dos campos. Os valores de cada objeto são escritos em ✏️ Editar.">🧩 Montar a ficha (modelo para todos)…</button></div>';
      j.corpo.innerHTML = h;
      const u = j.corpo.querySelector('[data-un]'), OS = window.ObjectStandard;
      const sec = (id, t, fn) => { const d = document.createElement('details'); d.style.margin = '0 0 6px'; if (abertas.has(id)) d.open = true; d.addEventListener('toggle', () => { if (d.open) abertas.add(id); else abertas.delete(id); }); d.innerHTML = '<summary style="cursor:pointer;font-weight:600;font-size:12.5px">' + t + '</summary><div style="padding-top:4px"></div>'; u.appendChild(d); fn(d.lastChild); };
      if (OS && OS.especHtml) sec('espec', '📋 Especificações (' + ((o.especificacoes || []).length) + ')', (c) => { c.innerHTML = OS.especHtml(o, 'jf346e', true); OS.wireEspecUi(c, o, 'jf346e', () => { salvar(map, o); }, true); });
      sec('patr', '🔗 Patrimônio' + ((o.itemIds || []).length ? ' (' + o.itemIds.length + ')' : ''), (c) => { c.innerHTML = '<div style="font-size:12.5px">' + (esc(v.patrimonio) || '<span style="opacity:.7">Nenhum patrimônio associado.</span>') + '</div><button type="button" class="btn secondary sm" data-a="patr" style="margin-top:4px">Abrir / associar…</button>'; });
      if (OS && OS.historicoHtml) sec('hist', '📜 Histórico', (c) => { c.innerHTML = OS.historicoHtml(o, 'jf346h'); OS.wireHistoricoUi(c, o, 'jf346h', () => salvar(map, o)); });
      try { if (window.MalhaContagem350) sec('malha', '📐 Malha (faces, arestas, vértices, triângulos)', (c) => { c.innerHTML = MalhaContagem350.htmlDoObjeto(o); }); } catch (e) { /* ignora */ }
    };
    desenhar(); fichaAtual.desenhar = desenhar;
    ['pointerdown', 'mousedown', 'keydown', 'keyup', 'wheel'].forEach((t) => j.el.addEventListener(t, (e) => e.stopPropagation()));   /* digitar na ficha não mexe no 3D */
    j.corpo.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, V = window.View3D, MV = window.MapView;
      if (a === 'lod') { try { OtimizacaoHibrida350.abrirLOD(o.tipo); } catch (er) { /* ignora */ } return; }
      if (a === 'ir') irAte(map, o, no3D);
      else if (a === 'editar') { fichaAtual.editando = true; desenhar(); const i = j.corpo.querySelector('input[data-f]:not([disabled])'); if (i) i.focus(); }
      else if (a === 'cancelar') { fichaAtual.editando = false; desenhar(); }
      else if (a === 'salvar') {
        const L = layout(), antes = JSON.stringify({ n: o.nome, d: o.descricao, r: o.rede || null, f: o.ficha350 || null });
        j.corpo.querySelectorAll('input[data-f]:not([disabled])').forEach((i) => { const [gi, ci] = i.dataset.f.split(':').map(Number), rot = L.grupos[gi] && L.grupos[gi].campos[ci]; if (rot) gravarCampo(o, rot, i.value); });
        const depois = JSON.stringify({ n: o.nome, d: o.descricao, r: o.rede || null, f: o.ficha350 || null });
        if (antes !== depois) { const A = JSON.parse(antes), D = JSON.parse(depois), por = (x) => { o.nome = x.n; o.descricao = x.d; if (x.r) o.rede = x.r; else delete o.rede; if (x.f) o.ficha350 = x.f; else delete o.ficha350; salvar(map, o); if (fichaAtual && fichaAtual.o === o) fichaAtual.desenhar(); };
          try { History.push({ label: '🖧 ficha de ' + (o.nome || rotTipo(o.tipo)), undo: () => por(A), redo: () => por(D) }); } catch (er) { /* ignora */ } salvar(map, o); }
        fichaAtual.editando = false; desenhar(); toast('🖧 Ficha gravada.');
      }
      else if (a === 'mover') mover(map, o, no3D, j);
      else if (a === 'excluir') excluir(map, o, no3D, j);
      else if (a === 'mais' && V) { V._fichaPular346 = true; j.fechar(); V._showObjectCard3D(o); }
      else if (a === 'montar') abrirConstrutor(() => desenhar());
      else if (a === 'patr') { if (no3D && V && V._abrirPatrimoniosDoObjeto3D) V._abrirPatrimoniosDoObjeto3D(o); else if (MV && MV._openObjectPanel) MV._openObjectPanel(o); }
    });
    j.corpo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-f]')) { e.preventDefault(); const s = j.corpo.querySelector('[data-a="salvar"]'); if (s) s.click(); } });
    return j;
  }
  function irAte(map, o, no3D) {
    const BG = window.BuscaGeral340; if (!BG) return;
    const e = { kind: 'object', id: o.id, x: +o.x || 0, z: +o.y || 0, y: +o.elevacao || 0, piso: o.piso || 0, raio: Math.max(+o.largura || 0.6, +o.profundidade || 0.6) / 2, alt: +o.altura || 1, rotulo: o.nome || '' };
    try { if (no3D && window.View3D && View3D._camera) { BG.irPara3D(View3D, e); BG.marcar3D && BG.marcar3D(View3D, e); } else if (window.MapView) BG.irPara2D(MapView, e); } catch (er) { console.warn('[346ª] ir até', er); }
  }
  function mover(map, o, no3D, j) {
    const V = window.View3D, MV = window.MapView;
    if (no3D && V && V._engine) {
      toast('Mire o chão onde o dispositivo deve ficar e clique (Esc cancela).', 'info');
      const pegar = (e) => {
        if (e.type === 'keydown') { if (e.key === 'Escape') { limpar(); toast('Mover cancelado.', 'info'); } return; }
        if (e.button !== 0 || !V._container.contains(e.target) || e.target.closest('.jan346, .flashcard3d-overlay, .map2d-props-panel')) return;
        const E = V._engine, ray = E.centerRay && E.centerRay(V._camera), h = ray && E.raycastMira ? E.raycastMira(ray.origin, ray.dir) : null; if (!h) return;
        e.preventDefault(); e.stopPropagation(); limpar();
        o.x = h.x; o.y = h.z; try { window.Mapping && Mapping.recalcularElevacao && Mapping.recalcularElevacao(map, o); } catch (er) { /* ignora */ }
        try { E.rebuildObjectIncremental(o); } catch (er) { /* ignora */ } salvar(map, o); toast('🖧 Dispositivo movido.'); if (fichaAtual && fichaAtual.desenhar) fichaAtual.desenhar();
      };
      const limpar = () => { window.removeEventListener('mousedown', pegar, true); window.removeEventListener('keydown', pegar, true); };
      setTimeout(() => { window.addEventListener('mousedown', pegar, true); window.addEventListener('keydown', pegar, true); }, 50);
      return;
    }
    if (!MV || !MV._renderer) return;
    toast('Clique no mapa onde o dispositivo deve ficar (Esc cancela).', 'info');
    const cv = MV._renderer.canvas || (MV._container && MV._container.querySelector('canvas'));
    const pegar = (e) => {
      if (e.type === 'keydown') { if (e.key === 'Escape') { limpar(); toast('Mover cancelado.', 'info'); } return; }
      if (e.button !== 0 || !cv || e.target !== cv) return; e.preventDefault(); e.stopPropagation(); limpar();
      const r = cv.getBoundingClientRect(), w = MV._renderer.screenToWorld(e.clientX - r.left, e.clientY - r.top);
      const antes = { x: o.x, y: o.y }; o.x = w.x; o.y = w.y; try { Mapping.recalcularElevacao && Mapping.recalcularElevacao(map, o); } catch (er) { /* ignora */ }
      try { History.push({ label: 'mover dispositivo', undo: () => { o.x = antes.x; o.y = antes.y; MV._saveMap(); MV._redrawDirty = true; }, redo: () => { o.x = w.x; o.y = w.y; MV._saveMap(); MV._redrawDirty = true; } }); } catch (er) { /* ignora */ }
      MV._saveMap(); MV._redrawDirty = true; toast('🖧 Dispositivo movido.'); if (fichaAtual && fichaAtual.desenhar) fichaAtual.desenhar();
    };
    const limpar = () => { window.removeEventListener('pointerdown', pegar, true); window.removeEventListener('mousedown', pegar, true); window.removeEventListener('keydown', pegar, true); };
    setTimeout(() => { window.addEventListener('pointerdown', pegar, true); window.addEventListener('mousedown', pegar, true); window.addEventListener('keydown', pegar, true); }, 50);
  }
  function excluir(map, o, no3D, j) {
    const V = window.View3D, MV = window.MapView;
    if (no3D && V && V._confirmDeleteHit) { j.fechar(); V._confirmDeleteHit({ type: 'object', ref: o, id: o.id }); return; }
    if (!window.confirm('Excluir "' + (o.nome || rotTipo(o.tipo)) + '" do mapa?')) return;
    const ix = (map.objects || []).indexOf(o); if (ix < 0) return; map.objects.splice(ix, 1);
    try { History.push({ label: 'excluir dispositivo', undo: () => { map.objects.splice(ix, 0, o); MV && MV._saveMap(); if (MV) MV._redrawDirty = true; }, redo: () => { const k = map.objects.indexOf(o); if (k >= 0) map.objects.splice(k, 1); MV && MV._saveMap(); if (MV) MV._redrawDirty = true; } }); } catch (e) { /* ignora */ }
    try { if (MV && MV._selectedObjectId === o.id) MV._closePanel(); } catch (e) { /* ignora */ }
    if (MV) { MV._saveMap(); MV._redrawDirty = true; } else DB.saveMap(map);
    j.fechar(); toast('🗑️ Dispositivo excluído (Ctrl+Z desfaz).');
  }

  /* ── construtor da ficha (MODELO para todos os dispositivos) ── */
  function abrirConstrutor(aoMudar) {
    const j = janela('🧩 Montar a ficha — modelo para TODOS os dispositivos', 440); let L = layout();
    ['pointerdown', 'mousedown', 'keydown', 'keyup', 'wheel'].forEach((t) => j.el.addEventListener(t, (e) => e.stopPropagation()));
    const gravar = () => { Promise.resolve(setCfg({ fichaDispositivo346: JSON.parse(JSON.stringify(L)) })).then(() => { try { aoMudar && aoMudar(); } catch (e) { /* ignora */ } try { fichaAtual && fichaAtual.desenhar && fichaAtual.j.el.isConnected && fichaAtual.desenhar(); } catch (e) { /* ignora */ } }); };
    const inp = 'background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:4px 7px;font:inherit;box-sizing:border-box';
    function desenhar() {
      let h = '<div style="font-size:12.5px;line-height:1.45;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.45);border-radius:7px;padding:6px 8px;margin-bottom:8px">🌐 <b>Isto é o modelo da ficha: vale para TODOS os dispositivos</b> (não só para o objeto aberto). Aqui se monta só a estrutura — os quadros e os nomes dos campos. Os <b>valores</b> de cada objeto são escritos na ficha dele, em <b>✏️ Editar</b>.<br><span style="opacity:.8">Nomes conhecidos (IP, MAC, Máscara, Gateway, DNS, Nome na rede, Patrimônio, Nº de série, Lugar, Andar, Posição) já aparecem preenchidos com o que estiver no objeto; um nome igual ao de uma linha das Especificações mostra o valor dela.</span></div><div data-gr></div>';
      h += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><button type="button" class="btn secondary sm" data-a="+g">＋ Grupo (quadro)</button><label style="display:flex;gap:4px;align-items:center;font-size:12.5px"><input type="checkbox" data-vaz' + (L.vazios ? ' checked' : '') + '> Mostrar campos vazios</label><button type="button" class="btn secondary sm" data-a="pad" style="margin-left:auto">De fábrica</button></div>';
      j.corpo.innerHTML = h;
      const gr = j.corpo.querySelector('[data-gr]');
      window.ListaOrdenavel346.montar(gr, { itens: L.grupos.map((g, i) => ({ id: 'g' + i, nome: g.nome || 'Grupo' })), ordem: L.grupos.map((g, i) => 'g' + i), ativos: null,
        aoMudar: (r) => { L.grupos = r.ordem.map((id) => L.grupos[+id.slice(1)]); gravar(); desenhar(); } });
      gr.querySelectorAll('.lo346 li').forEach((li) => {
        const gi = +li.dataset.id.slice(1), g = L.grupos[gi], t = li.querySelector('.lo-t'); li.style.alignItems = 'flex-start';
        t.innerHTML = '<div style="display:flex;gap:4px;align-items:center"><input type="text" data-gn value="' + esc(g.nome) + '" placeholder="Nome do quadro" title="Nome do grupo (legenda do quadro na ficha)" style="' + inp + ';flex:1;font-weight:700;font-size:13.5px"><button type="button" class="lo-b" data-a="-g" data-g="' + gi + '" title="Excluir o grupo">🗑</button></div>'
          + '<div data-cs style="margin:4px 0 0 10px"></div><button type="button" class="btn secondary sm" data-a="+c" data-g="' + gi + '" style="margin:4px 0 0 10px" title="Acrescenta um campo neste quadro">＋ Campo</button>';
        const cs = t.querySelector('[data-cs]');
        (g.campos || []).forEach((rot, ci) => {
          const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:3px;align-items:center;margin-top:3px';
          d.innerHTML = '<input type="text" data-cr value="' + esc(rot) + '" placeholder="Nome do campo" title="Nome do campo (o valor é escrito em ✏️ Editar, na ficha de cada objeto)' + (fonteDe(rot) ? ' — preenchido automaticamente quando o objeto tiver' : '') + '" style="' + inp + ';flex:1;min-width:0">' + (fonteDe(rot) ? '<span title="Nome conhecido: já vem preenchido com o que estiver no objeto" style="font-size:11px;opacity:.7">auto</span>' : '') + '<button type="button" class="lo-b" data-m="-1" title="Subir">↑</button><button type="button" class="lo-b" data-m="1" title="Descer">↓</button><button type="button" class="lo-b" data-x title="Tirar o campo">✕</button>';
          d.querySelector('[data-cr]').addEventListener('change', (e) => { g.campos[ci] = e.target.value.trim() || g.campos[ci]; gravar(); desenhar(); });
          d.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const k = ci + (+b.dataset.m); if (k < 0 || k >= g.campos.length) return; const x = g.campos.splice(ci, 1)[0]; g.campos.splice(k, 0, x); gravar(); desenhar(); }));
          d.querySelector('[data-x]').addEventListener('click', (e) => { e.stopPropagation(); g.campos.splice(ci, 1); gravar(); desenhar(); });
          cs.appendChild(d);
        });
        t.querySelector('[data-gn]').addEventListener('change', (e) => { g.nome = e.target.value; gravar(); });
      });
      j.corpo.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); const a = b.dataset.a, gi = +b.dataset.g;
        if (a === '+g') L.grupos.push({ nome: 'Novo grupo', campos: ['Novo campo'] });
        else if (a === '-g') { if (!window.confirm('Excluir o grupo "' + (L.grupos[gi].nome || '') + '" da ficha de todos os dispositivos? (os valores já escritos ficam guardados nos objetos)')) return; L.grupos.splice(gi, 1); }
        else if (a === '+c') L.grupos[gi].campos.push('Novo campo');
        else if (a === 'pad') L = JSON.parse(JSON.stringify(PADRAO));
        gravar(); desenhar();
        if (a === '+c') { const ins = j.corpo.querySelectorAll('.lo346 li')[gi]; const c = ins && [...ins.querySelectorAll('[data-cr]')].pop(); if (c) { c.focus(); c.select(); } }
      }));
      j.corpo.querySelector('[data-vaz]').addEventListener('change', (e) => { L.vazios = e.target.checked; gravar(); });
    }
    desenhar(); return j;
  }

  /* ── observador: cartões e janelas de propriedades ── */
  setInterval(() => {
    try {
      document.querySelectorAll('.flashcard3d-overlay').forEach((c) => { if (c.querySelector('#v3d-fc-espec-toggle')) ajustarCartao(c); });
      document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((p) => { if (p.isConnected && p.style.display !== 'none') ajustarPropriedades(p); });
    } catch (e) { /* ignora */ }
  }, 300);
  /* opções nas Configurações 3D (logo depois do "Ver tudo") */
  setInterval(() => {
    const ref = document.getElementById('mc-ver-tudo346'); if (!ref || document.getElementById('mc-janelas346')) return;
    const c = cfg(), w = document.createElement('div'); w.id = 'mc-janelas346'; w.style.marginTop = '8px';
    w.innerHTML = '<label class="radio-opt"><input type="checkbox" data-k="scriptsNaPropriedade346"' + (c.scriptsNaPropriedade346 !== false ? ' checked' : '') + '><span><span class="t">"📜 Scripts" só na janela de propriedades (padrão)</span><br><span class="d">Tira o botão Scripts da lista de opções do objeto (o grupo Scripts fica na janela 📐 Propriedades).</span></span></label>'
      + '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" data-k="fichaNoInfo350"' + (c.fichaNoInfo350 !== false ? ' checked' : '') + '><span><span class="t">O "ℹ️" (duplo clique num objeto) abre a 🖧 Ficha (padrão)</span><br><span class="d">Desligado, abre a ficha antiga (só leitura).</span></span></label>'
      + '<label class="field" style="margin-top:6px"><span class="lbl">🖧 Ficha do dispositivo (Especificações, Patrimônio e Histórico ficam dentro dela)</span><select data-k="janelaDispositivoModo346">' + [['botao', 'Botão no cartão (padrão)'], ['so', 'Só a ficha (clicar num aparelho abre a ficha)']].map(([v, t]) => '<option value="' + v + '"' + (v === modoFicha() || (v === 'botao' && modoFicha() === 'unificada') ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<button type="button" class="btn secondary sm" data-a="montar" style="margin-top:4px" title="Estrutura da ficha (modelo para TODOS os dispositivos): grupos e nomes dos campos">🧩 Montar a ficha (modelo para todos)…</button>';
    const lab = ref.closest('label'); lab.parentNode.insertBefore(w, lab.nextSibling);
    w.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('change', () => setCfg({ [i.dataset.k]: i.type === 'checkbox' ? i.checked : i.value })));
    w.querySelector('[data-a="montar"]').addEventListener('click', (e) => { e.preventDefault(); abrirConstrutor(); });
  }, 900);
  window.JanelasObjeto346 = { abrirEspec, abrirHist, abrirFicha, abrirConstrutor, valores, layout, ehDisp, valorCampo, gravarCampo, fonteDe };
  let n = 0; const iv = setInterval(() => { if (instalarView() || ++n > 300) clearInterval(iv); }, 200);
})();
