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
    if (typeof V._showAberturaCard3D === 'function') { const a0 = V._showAberturaCard3D; V._showAberturaCard3D = function (hit) { const k = hit && hit.type === 'janela' ? 'janela' : 'porta', m = this._map || {}; this._cardAbertura375 = hit && hit.ref ? { kind: k, ref: (m[k === 'janela' ? 'janelas' : 'portas'] || []).find((x) => x.id === hit.ref.id) || hit.ref } : null; return a0.apply(this, arguments); }; }
    V._showObjectCard3D = function (obj) {
      this._cardObj346 = obj; this._cardAbertura375 = null;
      if (obj && modoFicha() === 'so' && ehDisp(obj) && !this._fichaPular346) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrirFicha(this._map, obj, true); return; }
      this._fichaPular346 = false;
      return s0.apply(this, arguments);
    };
    /* o "ℹ️" do duplo clique abre a ficha (objetos do mapa); o resto (paredes, portas…) continua com a ficha antiga */
    if (typeof V._abrirFichaObjeto3D === 'function' && !V._abrirFichaObjeto3D._f350) {
      const f0 = V._abrirFichaObjeto3D;
      V._abrirFichaObjeto3D = function (ent) { const m = this._map, o = ent && (m && (m.objects || []).find((x) => x.id === ent.id)); if (o && cfg().fichaNoInfo350 !== false) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ } abrirFicha(m, o, true); return; } return f0.apply(this, arguments); };
      V._abrirFichaObjeto3D._f350 = true; V._abrirFichaObjeto3D._cartao = f0;   /* [375ª D] o cartão flutuante, direto (js/duplo-clique-375.js) */
    }
    return true;
  }
  /* [375ª D] "No 'Modo Edição', ao apontar para um objeto e clicar, abre-se uma janela com botões. Nessa janela, deve aparecer as informações daquele
     tipo de objeto. […] apontei para o objeto porta 27 e exibiu […] '📐 6 faces · 12 arestas…'" — causas: (1) o cartão de porta/janela é o mesmo dos
     objetos e o complemento lia "o último OBJETO clicado" (_cardObj346), não a porta: os números — e o botão da Ficha — eram de outra coisa;
     (2) a conta da malha parava na caixa invisível do clique (js/malha-contagem-350.js). Agora o cartão guarda o elemento DELE e mostra tipo,
     modelo, medidas, cor e a malha contada na cena. */
  function info375(card, kind, ref) {
    if (card.querySelector('.info375')) return; const chave = kind === 'object' ? ref.tipo : kind, d = document.createElement('div'); d.className = 'info375 malha350'; d.style.cssText = 'font-size:11.5px;margin:6px 0 2px;padding-top:5px;border-top:1px solid var(--border,#334155);line-height:1.45';
    let L = []; try { L = (window.ObjDocs && ObjDocs.fichaElemento && ObjDocs.fichaElemento({ kind, ref }, chave)) || []; } catch (e) { L = []; }
    try { const g = window.MalhaContagem350 && MalhaContagem350.grupoDoObjeto(ref); if (g) L.push(['📐 Malha', MalhaContagem350.linha(MalhaContagem350.contar(g)), 'Contagem como no Blender: faces = polígonos, arestas sem as diagonais internas, vértices sem repetição; triângulos = o que a placa de vídeo desenha']); } catch (e) { /* ignora */ }
    if (!L.length) return; d.innerHTML = L.map((x) => '<div' + (x[2] ? ' title="' + esc(x[2]) + '"' : '') + '><span style="opacity:.65">' + esc(x[0]) + ':</span> ' + esc(x[1]) + '</div>').join(''); card.appendChild(d);
  }
  function ajustarCartao(card) {
    if (card._jo346) return; const ab = window.View3D && View3D._cardAbertura375; if (ab) { card._jo346 = true; info375(card, ab.kind, ab.ref); return; } const V = window.View3D, o = V && V._cardObj346; if (!o) return; card._jo346 = true;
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
    info375(card, 'object', alvo());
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
    lugar: 'lugar', andar: 'andar', posicao: 'posicao', descricao: 'descricao', labelid: 'labelid', 'label id': 'labelid', 'etiqueta de rede': 'labelid' };
  const fonteDe = (rot) => SIN[norm(rot)] || null;
  const REDE = { ip: 'ip', mac: 'mac', mascara: 'mascara', gateway: 'gateway', dns: 'dns', hostname: 'hostname', vlan: 'vlan', labelid: 'labelID' };
  const PADRAO = { vazios: true, grupos: [
    { nome: 'Identificação', campos: ['Nome', 'Tipo', 'Modelo', 'Marca', 'Patrimônio', 'Nº de série'] },
    { nome: 'Rede', campos: ['Nome na rede', 'IP', 'Máscara', 'Gateway', 'DNS', 'MAC', 'VLAN'] },
    { nome: 'Lugar', campos: ['Lugar', 'Andar', 'Posição'] }] };
  /* antigos (346ª: [fonte, rótulo]) viram só o rótulo */
  /* [364ª, lote E] "Essa janela, Ficha do objeto, deve ser generalista. Ou seja, a seção Rede, por exemplo, não deve ter no objeto Pia. [...]
     Deve ser possível editar essa 'Ficha do objeto', apenas para aquele objeto, não o modelo usado para todos os objetos. [...] Para os objetos
     de computador (Gabinete, switch, roteador, hub, modem e outros do tipo), adicione a seção Rede. O campo nome (na seção identificação) deve
     ficar com o nome do objeto, ou seja, deve ser um espelho do campo nome da janela propriedades daquele objeto."
     • layout(o): a estrutura própria do objeto (o.fichaLayout364, montada em "🧩 Montar a ficha" › "Só este objeto") ou o modelo geral; com o
       modelo, o quadro Rede (e os campos de rede soltos) só aparece em computador/equipamento de rede (ehRedeObj) — e nesses ele sempre aparece.
     • Espelhos: Nome ↔ Propriedades › Nome; Nome na rede ↔ Propriedades › Hostname; labelID ↔ Propriedades › labelID (a mesma propriedade do
       objeto). Modelo, Tipo, Lugar, Andar, Posição e Patrimônio vêm do objeto/mapa (só leitura aqui; mudam nas Propriedades). Com a ficha
       aberta, mudar um campo nas Propriedades redesenha a ficha (e vice-versa, ao salvar a ficha). */
  const ehRedeObj = (o) => {
    if (!o) return false; const c = classe(o); if (c && /^(pc|desktop|notebook|servidor|rede|roteador|switch|modem|ap)$/.test(c)) return true;
    /* o tipo e só o começo do rótulo (antes de "(" ou "—"): "Pia de inox com gabinete de madeira" não é gabinete de PC; "Mochila (para notebook)" não é notebook */
    const r0 = String(rotTipo(o.tipo) || '').split(/[(—–,]/)[0], t = norm(String(o.tipo || '').replace(/[-_]/g, ' ') + ' | ' + r0);
    if (/^(pia|lavatorio|armario|banheiro|cozinha|mochila|parede|piso|bolsa|mala|caixa de som)\b/.test(norm(r0)) || /^(pia|lavatorio|armario|parede|piso|mochila)/.test(String(o.tipo || '')) || /peca solta|^tampa|^painel da frente|^fonte|^antena|a rele/.test(norm(rotTipo(o.tipo)))) return !!(o.rede && typeof o.rede === 'object' && (o.rede.ip || o.rede.mac));
    return /gabinete|computador|desktop|notebook|laptop|servidor|server|switch|roteador|router|\bhub\b|modem|access point|ponto de acesso|\bap\b|firewall|\bstorage\b|\bonu\b|\bont\b|patch panel|antena wi ?fi|wi ?fi|mini pc|thin client|all in one|estacao de trabalho|workstation|impressora de rede|camera ip|\bnvr\b|\bdvr\b/.test(t)
      || !!(o.rede && typeof o.rede === 'object' && (o.rede.ip || o.rede.mac || o.rede.hostname));
  };
  const layout = (o) => {
    if (o && o.fichaLayout364 && Array.isArray(o.fichaLayout364.grupos)) { const P = JSON.parse(JSON.stringify(o.fichaLayout364)); if (P.vazios == null) P.vazios = true; P.proprio = true; return P; }
    const B = layoutModelo(); if (!o) return B;
    if (ehRedeObj(o)) { if (!B.grupos.some((g) => norm(g.nome) === 'rede')) B.grupos.splice(Math.min(1, B.grupos.length), 0, JSON.parse(JSON.stringify(PADRAO.grupos[1]))); }
    else { B.grupos = B.grupos.filter((g) => norm(g.nome) !== 'rede').map((g) => Object.assign({}, g, { campos: (g.campos || []).filter((c) => !REDE[fonteDe(c)]) })).filter((g) => g.campos.length); }
    return B;
  };
  const layoutModelo = () => { const L = cfg().fichaDispositivo346; const B = L && Array.isArray(L.grupos) && L.grupos.length ? JSON.parse(JSON.stringify(L)) : JSON.parse(JSON.stringify(PADRAO));
    B.grupos.forEach((g) => { g.campos = (g.campos || []).map((c) => (Array.isArray(c) ? (c[1] || String(c[0]).replace(/^esp:/, '')) : String(c || ''))).filter((c) => c.trim()); }); if (B.vazios == null) B.vazios = true; return B; };
  function rotModelo(o) { try { const d = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo], m = d && d.modelos && d.modelos[o.modelo]; if (m && m.rotulo) return m.rotulo; } catch (e) { /* ignora */ } return o.modelo; }
  /* [364ª E] espelho nas Propriedades abertas do mesmo objeto (os campos que são a mesma propriedade) */
  function espelharPropriedades(o) {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (pn.dataset.entityId !== String(o.id)) return; const rd = (o.rede && typeof o.rede === 'object') ? o.rede : {};
      [['#obj-nome', o.nome || ''], ['#obj-rede-host', rd.hostname || ''], ['#obj-rede-label', rd.labelID || '']].forEach(([sel, v]) => { const i = pn.querySelector(sel); if (i && document.activeElement !== i && i.value !== v) i.value = v; });
    });
  }
  const assinatura = (o) => { try { return JSON.stringify([o.nome, o.descricao, o.rede || null, o.ficha350 || null, o.modelo, o.especificacoes || null, o.piso, o.x, o.y, o.elevacao, o.itemIds || null, o.layerId, o.fichaLayout364 || null]); } catch (e) { return String(Math.random()); } };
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
    return { nome: o.nome || '', tipo: rotTipo(o.tipo), modelo: typeof o.modelo === 'string' ? rotModelo(o) : especPor(o, null, 'modelo'), marca: especPor(o, null, 'marca') || especPor(o, null, 'fabricante'),
      patrimonio: pats || especPor(o, 'patrimônio'), serie: especPor(o, 'nº de série'), hostname: rd.hostname || especPor(o, 'nome na rede'), ip: ip || (rd.modo === 'dhcp' || rd.dhcp === true ? '(DHCP)' : ''), mascara: masc,
      gateway: rd.gateway || especPor(o, 'Gateway'), dns: rd.dns || especPor(o, 'DNS'), mac: rd.mac || especPor(o, 'MAC'), vlan: rd.vlan || especPor(o, 'VLAN'), rede: cidr, lugar,
      andar: (o.piso || 0) ? (o.piso + 'º andar') : 'Térreo', posicao: 'X ' + (+o.x || 0).toFixed(2) + ' · Z ' + (+o.y || 0).toFixed(2) + ((+o.elevacao || 0) > 0.05 ? ' · ' + (+o.elevacao).toFixed(2) + ' m de altura' : ''), descricao: o.descricao || '' };
  }
  const SO_LEITURA = { tipo: 1, lugar: 1, andar: 1, posicao: 1, rede: 1, patrimonio: 1, modelo: 1 };   /* [364ª E] modelo: muda nas Propriedades (o mesmo campo) */   /* vêm do mapa: mudam movendo ou associando */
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
  /* ── [365ª, lote 1] COPIAR / COLAR A FICHA — pedido: "Na janela 'Ficha do objeto', deve ser possível copiar o seu conteúdo de um objeto para
     poder colar em outro objeto. [...] os campos que não podem ser alterados continuam a não ser alterados, por exemplo, os campos 'Tipo',
     'Andar', 'Lugar' e 'Posição'. Ao pressionar o botão copiar, os campos que podem ser copiados devem receber uma animação de destaque
     temporária [...] ao pressionar o botão de colar, deve ter um destaque temporário também para que se saiba os campos que foram alterados.
     Esses destaques devem dar a entender também que tudo que está em 'Especificações', 'Patrimônio' e 'Histórico' também foi afetado. [...]
     Já 'Malha', os 3 campos da seção 'Lugar' e o campo 'Tipo' da seção 'Identificação' são específicos do objeto e não podem ser colados."
     O que vai: os campos da ficha que não são Tipo/Lugar/Andar/Posição (nem a Rede CIDR, que é calculada), + especificações, descrição,
     patrimônio (itemIds) e histórico. O Modelo só vai entre objetos do mesmo tipo (modelo de outro tipo não existe neste). */
  const NAO_COPIA = { tipo: 1, lugar: 1, andar: 1, posicao: 1, rede: 1 };
  const copiavel365 = (fo) => !NAO_COPIA[fo];
  const CHAVE_CLIP = 'fichaCopiada365';
  let clipFicha = null;
  const clipFicha365 = () => { if (clipFicha) return clipFicha; try { const t = sessionStorage.getItem(CHAVE_CLIP); if (t) clipFicha = JSON.parse(t); } catch (e) { /* ignora */ } return clipFicha; };
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  function copiarFicha365(map, o, itens) {
    const L = layout(o), v = valores(map, o, itens), campos = {};
    L.grupos.forEach((g) => (g.campos || []).forEach((rot) => { const fo = fonteDe(rot); if (!copiavel365(fo) || fo === 'patrimonio' || fo === 'modelo') return; const val = valorCampo(o, v, rot); campos[rot] = val === '(DHCP)' ? '' : (val == null ? '' : String(val)); }));
    clipFicha = { origem: o.nome || rotTipo(o.tipo), tipo: o.tipo, modelo: o.modelo == null ? null : o.modelo, campos, ficha350: clone(o.ficha350 || null), descricao: o.descricao || '',
      especificacoes: clone(o.especificacoes || []), itemIds: clone(o.itemIds || []), historico: clone(o.historico || []), quando: Date.now() };
    try { sessionStorage.setItem(CHAVE_CLIP, JSON.stringify(clipFicha)); } catch (e) { /* ignora */ }
    return clipFicha;
  }
  const FOTO = (o) => JSON.stringify({ n: o.nome, d: o.descricao, r: o.rede || null, f: o.ficha350 || null, m: o.modelo == null ? null : o.modelo, e: o.especificacoes || null, i: o.itemIds || null, h: o.historico || null });
  function restaurarFoto(o, x) {
    o.nome = x.n; o.descricao = x.d; const put = (k, val) => { if (val == null) delete o[k]; else o[k] = val; };
    put('rede', x.r); put('ficha350', x.f); put('modelo', x.m); put('especificacoes', x.e); put('itemIds', x.i); put('historico', x.h);
  }
  function colarFicha365(map, o, itens) {
    const c = clipFicha365(); if (!c) { toast('Copie antes a ficha de outro objeto (📋 Copiar ficha).', 'warn'); return null; }
    const antes = FOTO(o), L = layout(o), v0 = valores(map, o, itens), campos = [], secoes = [];
    const vAntes = {}; L.grupos.forEach((g) => (g.campos || []).forEach((rot) => { vAntes[rot] = String(valorCampo(o, v0, rot) || ''); }));
    Object.keys(c.campos || {}).forEach((rot) => gravarCampo(o, rot, c.campos[rot]));
    if (c.ficha350) { o.ficha350 = Object.assign({}, o.ficha350 || {}, clone(c.ficha350)); }
    o.descricao = c.descricao || '';
    if (c.modelo != null && c.tipo === o.tipo) o.modelo = c.modelo;
    const eq = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
    if (!eq(o.especificacoes, c.especificacoes)) { o.especificacoes = clone(c.especificacoes); o.especModificadoEm = Date.now(); secoes.push('espec'); }
    if (!eq(o.itemIds, c.itemIds)) { o.itemIds = clone(c.itemIds); secoes.push('patr'); }
    if (!eq(o.historico, c.historico)) { o.historico = clone(c.historico); secoes.push('hist'); }
    const v1 = valores(map, o, itens); L.grupos.forEach((g) => (g.campos || []).forEach((rot) => { if (String(valorCampo(o, v1, rot) || '') !== vAntes[rot]) campos.push(rot); }));
    const depois = FOTO(o);
    if (antes !== depois) {
      const A = JSON.parse(antes), D = JSON.parse(depois), por = (x) => { restaurarFoto(o, x); salvar(map, o); if (fichaAtual && fichaAtual.o === o && fichaAtual.desenhar) fichaAtual.desenhar(); espelharPropriedades(o); };
      try { History.push({ label: '📥 colar ficha em ' + (o.nome || rotTipo(o.tipo)), undo: () => por(A), redo: () => por(D) }); } catch (er) { /* ignora */ }
      salvar(map, o);
    }
    return { campos, secoes };
  }
  /* destaque temporário: copiar = azul em todos os copiáveis + as 3 seções; colar = verde só no que mudou (+ seções que mudaram) */
  (function css365() { if (document.getElementById('css-cp365')) return; const st = document.createElement('style'); st.id = 'css-cp365';
    st.textContent = '@keyframes cp365c{0%{background:rgba(59,130,246,.55);box-shadow:0 0 0 2px #3b82f6}70%{background:rgba(59,130,246,.22);box-shadow:0 0 0 2px rgba(59,130,246,.6)}100%{background:transparent;box-shadow:0 0 0 0 transparent}}'
      + '@keyframes cp365v{0%{background:rgba(34,197,94,.6);box-shadow:0 0 0 2px #22c55e}70%{background:rgba(34,197,94,.25);box-shadow:0 0 0 2px rgba(34,197,94,.6)}100%{background:transparent;box-shadow:0 0 0 0 transparent}}'
      + '.cp365-copiar{animation:cp365c 2.4s ease-out 1;border-radius:4px}.cp365-colar{animation:cp365v 2.8s ease-out 1;border-radius:4px}'
      + '.cp365-tag{display:inline-block;margin-left:6px;font-size:10.5px;font-weight:600;padding:0 5px;border-radius:8px;vertical-align:1px}.cp365-copiar .cp365-tag{background:#1d4ed8;color:#fff}.cp365-colar .cp365-tag{background:#15803d;color:#fff}';
    document.head.appendChild(st); })();
  function destacar365(raiz, mud, modo) {
    const cls = 'cp365-' + modo, alvos = [];
    raiz.querySelectorAll('[data-cp365]').forEach((el) => { if (!mud || mud.campos.indexOf(el.dataset.cp365) >= 0) alvos.push(el); });
    raiz.querySelectorAll('details[data-cpsec365]').forEach((d) => { if (mud && mud.secoes.indexOf(d.dataset.cpsec365) < 0) return; const sm = d.querySelector('summary'); if (!sm) return; alvos.push(sm);
      const tg = document.createElement('span'); tg.className = 'cp365-tag'; tg.textContent = modo === 'copiar' ? 'copiado' : 'colado'; sm.appendChild(tg); setTimeout(() => tg.remove(), 3000); });
    alvos.forEach((el) => { el.classList.remove('cp365-copiar', 'cp365-colar'); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 3000); });
    return alvos.length;
  }
  let fichaAtual = null;
  async function abrirFicha(map, o, no3D, abrirSecao) {
    let itens = []; try { itens = await DB.getAllItems(); } catch (e) { itens = []; }
    const j = janela(rotBotao(o), 400, { centro: true }); j.el.classList.add('ficha346'); fichaAtual = { j, map, o, no3D, editando: false };
    const abertas = new Set(abrirSecao ? [abrirSecao] : []);
    const desenhar = () => {
      const L = layout(o), v = valores(map, o, itens), ed = fichaAtual.editando;
      let h = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:2px"><b style="font-size:15px">' + ICONE(o) + ' ' + esc(o.nome || rotTipo(o.tipo)) + '</b></div><div style="font-size:12px;opacity:.75;margin-bottom:6px">' + esc([rotTipo(o.tipo), v.lugar, v.andar].filter(Boolean).join(' · ')) + '</div>';
      if (ed) h += '<div style="font-size:12px;background:rgba(59,130,246,.14);border:1px solid rgba(59,130,246,.45);border-radius:6px;padding:4px 7px;margin-bottom:6px">✏️ Editando os valores deste objeto. Campos cinza vêm do mapa (mude movendo ou associando o patrimônio).</div>';
      L.grupos.forEach((g, gi) => {
        const linhas = (g.campos || []).map((rot, ci) => {
          const val = valorCampo(o, v, rot), fo = fonteDe(rot);
          const cp = copiavel365(fo) ? ' data-cp365="' + esc(rot) + '"' : '';
          if (ed) return '<dt style="opacity:.75;align-self:center"' + cp + '>' + esc(rot) + '</dt><dd style="margin:0 0 3px"' + cp + '><input type="text" data-f="' + gi + ':' + ci + '" value="' + esc(val === '(DHCP)' ? '' : val) + '"' + (SO_LEITURA[fo] ? ' disabled title="Vem do mapa"' : '') + ' style="width:100%;box-sizing:border-box;background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:3px 6px;font:inherit' + (SO_LEITURA[fo] ? ';opacity:.55' : '') + '"></dd>';
          if ((val == null || String(val).trim() === '') && !L.vazios) return '';
          return '<dt style="opacity:.7"' + cp + '>' + esc(rot) + '</dt><dd style="margin:0 0 3px;font-weight:600;word-break:break-word"' + cp + '>' + esc(val == null || val === '' ? '—' : val) + '</dd>';
        }).join('');
        if (linhas) h += '<fieldset style="border:1px solid var(--border,#2a303a);border-radius:8px;padding:4px 8px;margin:0 0 6px"><legend style="font-size:12px;padding:0 4px">' + esc(g.nome) + '</legend><dl style="display:grid;grid-template-columns:auto 1fr;gap:1px 10px;margin:0;font-size:12.5px">' + linhas + '</dl></fieldset>';
      });
      h += ed ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0"><button type="button" class="btn sm" data-a="salvar">💾 Salvar</button><button type="button" class="btn secondary sm" data-a="cancelar">Cancelar</button></div>'
        : '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0"><button type="button" class="btn sm" data-a="ir" title="Leva a vista até o objeto">Ir até</button><button type="button" class="btn secondary sm" data-a="editar" title="Escrever os valores dos campos desta ficha (deste objeto)">✏️ Editar</button><button type="button" class="btn secondary sm" data-a="mover" title="Depois clique no chão do mapa (no 3D, mire o chão e clique)">Mover</button><button type="button" class="btn danger sm" data-a="excluir">Excluir</button><button type="button" class="btn secondary sm" data-a="copiarFicha" title="Copia os campos editáveis desta ficha (Nome, Modelo, Marca, Nº de série, rede…) e também as Especificações, o Patrimônio e o Histórico. Tipo, Lugar, Andar, Posição e Malha são deste objeto e não são copiados.">📋 Copiar ficha</button><button type="button" class="btn secondary sm" data-a="colarFicha"' + (clipFicha365() ? ' title="Cola aqui a ficha copiada de: ' + esc(clipFicha365().origem || '') + '"' : ' disabled title="Copie antes a ficha de outro objeto (📋 Copiar ficha)"') + '>📥 Colar ficha</button>' + (window.OtimizacaoHibrida350 ? '<button type="button" class="btn secondary sm" data-a="lod" title="Controle de LOD: quando este tipo de objeto vira caixa impostora ou malha reduzida (longe) e quando fica detalhado (perto)">📉 LOD</button>' : '') + '</div>';
      h += '<div data-un></div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">' + (no3D && modoFicha() === 'so' ? '<button type="button" class="btn secondary sm" data-a="mais">⋯ Mais opções</button>' : '') + '<button type="button" class="btn secondary sm" data-a="montar" title="Montar a ESTRUTURA da ficha (MODELO PARA TODOS os dispositivos): grupos (quadros) e os nomes dos campos. Os valores de cada objeto são escritos em ✏️ Editar.">🧩 Montar a ficha (modelo para todos)…</button></div>';
      j.corpo.innerHTML = h;
      const u = j.corpo.querySelector('[data-un]'), OS = window.ObjectStandard;
      const sec = (id, t, fn) => { const d = document.createElement('details'); d.style.margin = '0 0 6px'; if (abertas.has(id)) d.open = true; d.addEventListener('toggle', () => { if (d.open) abertas.add(id); else abertas.delete(id); }); if (id !== 'malha') d.dataset.cpsec365 = id; d.innerHTML = '<summary style="cursor:pointer;font-weight:600;font-size:12.5px">' + t + '</summary><div style="padding-top:4px"></div>'; u.appendChild(d); fn(d.lastChild); };
      if (OS && OS.especHtml) sec('espec', '📋 Especificações (' + ((o.especificacoes || []).length) + ')', (c) => { c.innerHTML = OS.especHtml(o, 'jf346e', true); OS.wireEspecUi(c, o, 'jf346e', () => { salvar(map, o); }, true); });
      sec('patr', '🔗 Patrimônio' + ((o.itemIds || []).length ? ' (' + o.itemIds.length + ')' : ''), (c) => { c.innerHTML = '<div style="font-size:12.5px">' + (esc(v.patrimonio) || '<span style="opacity:.7">Nenhum patrimônio associado.</span>') + '</div><button type="button" class="btn secondary sm" data-a="patr" style="margin-top:4px">Abrir / associar…</button>'; });
      if (OS && OS.historicoHtml) sec('hist', '📜 Histórico', (c) => { c.innerHTML = OS.historicoHtml(o, 'jf346h'); OS.wireHistoricoUi(c, o, 'jf346h', () => salvar(map, o)); });
      try { if (window.MalhaContagem350) sec('malha', '📐 Malha (faces, arestas, vértices, triângulos)', (c) => { c.innerHTML = MalhaContagem350.htmlDoObjeto(o); }); } catch (e) { /* ignora */ }
      { const d = fichaAtual && fichaAtual.o === o && fichaAtual.dest365; if (d && Date.now() < d.ate) destacar365(j.corpo, d.mud, d.modo); }   /* [365ª] o destaque sobrevive a um redesenho logo depois de colar */
    };
    desenhar(); fichaAtual.desenhar = desenhar;
    /* [364ª E] espelho: mudou nas Propriedades (ou em outro lugar) → a ficha se redesenha; editando, só o campo Nome acompanha */
    { let sig = assinatura(o); const iv = setInterval(() => { if (!j.el.isConnected) { clearInterval(iv); return; } const s2 = assinatura(o); if (s2 === sig) return; sig = s2;
      if (!fichaAtual || fichaAtual.o !== o) return;
      if (!fichaAtual.editando) { const ab = j.corpo.scrollTop; desenhar(); j.corpo.scrollTop = ab; return; }
      const Lq = layout(o); j.corpo.querySelectorAll('input[data-f]').forEach((i) => { const [gi, ci] = i.dataset.f.split(':').map(Number), rot = Lq.grupos[gi] && Lq.grupos[gi].campos[ci]; if (rot && fonteDe(rot) === 'nome' && document.activeElement !== i) i.value = o.nome || ''; }); }, 600); }
    ['pointerdown', 'mousedown', 'keydown', 'keyup', 'wheel'].forEach((t) => j.el.addEventListener(t, (e) => e.stopPropagation()));   /* digitar na ficha não mexe no 3D */
    j.corpo.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, V = window.View3D, MV = window.MapView;
      if (a === 'lod') { try { OtimizacaoHibrida350.abrirLOD(o.tipo); } catch (er) { /* ignora */ } return; }
      if (a === 'ir') irAte(map, o, no3D);
      else if (a === 'editar') { fichaAtual.editando = true; desenhar(); const i = j.corpo.querySelector('input[data-f]:not([disabled])'); if (i) i.focus(); }
      else if (a === 'cancelar') { fichaAtual.editando = false; desenhar(); }
      else if (a === 'salvar') {
        const L = layout(o), antes = JSON.stringify({ n: o.nome, d: o.descricao, r: o.rede || null, f: o.ficha350 || null });
        j.corpo.querySelectorAll('input[data-f]:not([disabled])').forEach((i) => { const [gi, ci] = i.dataset.f.split(':').map(Number), rot = L.grupos[gi] && L.grupos[gi].campos[ci]; if (rot) gravarCampo(o, rot, i.value); });
        const depois = JSON.stringify({ n: o.nome, d: o.descricao, r: o.rede || null, f: o.ficha350 || null });
        if (antes !== depois) { const A = JSON.parse(antes), D = JSON.parse(depois), por = (x) => { o.nome = x.n; o.descricao = x.d; if (x.r) o.rede = x.r; else delete o.rede; if (x.f) o.ficha350 = x.f; else delete o.ficha350; salvar(map, o); if (fichaAtual && fichaAtual.o === o) fichaAtual.desenhar(); };
          try { History.push({ label: '🖧 ficha de ' + (o.nome || rotTipo(o.tipo)), undo: () => por(A), redo: () => por(D) }); } catch (er) { /* ignora */ } salvar(map, o); }
        fichaAtual.editando = false; desenhar(); espelharPropriedades(o); toast('🗂️ Ficha gravada.');
      }
      else if (a === 'copiarFicha') { copiarFicha365(map, o, itens); fichaAtual.dest365 = { mud: null, modo: 'copiar', ate: Date.now() + 1200 }; destacar365(j.corpo, null, 'copiar'); toast('📋 Ficha copiada (campos destacados + Especificações, Patrimônio e Histórico). Abra a ficha de outro objeto e clique em 📥 Colar ficha.'); const bc = j.corpo.querySelector('[data-a="colarFicha"]'); if (bc) bc.disabled = false; }
      else if (a === 'colarFicha') { const mud = colarFicha365(map, o, itens); if (!mud) return; fichaAtual.dest365 = { mud, modo: 'colar', ate: Date.now() + 1200 }; desenhar(); espelharPropriedades(o); toast(mud.campos.length || mud.secoes.length ? '📥 Ficha colada: ' + mud.campos.length + ' campo(s)' + (mud.secoes.length ? ' + ' + mud.secoes.map((x) => ({ espec: 'Especificações', patr: 'Patrimônio', hist: 'Histórico' }[x])).join(', ') : '') + ' (destacados). Ctrl+Z desfaz.' : '📥 Nada mudou: a ficha copiada já é igual a esta.', mud.campos.length || mud.secoes.length ? 'ok' : 'info'); }
      else if (a === 'mover') mover(map, o, no3D, j);
      else if (a === 'excluir') excluir(map, o, no3D, j);
      else if (a === 'mais' && V) { V._fichaPular346 = true; j.fechar(); V._showObjectCard3D(o); }
      else if (a === 'montar') abrirConstrutor(() => desenhar(), o, map);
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
  function abrirConstrutor(aoMudar, oObj, mapObj) {
    /* [364ª E] escopo: "Só este objeto" (o.fichaLayout364) ou "Modelo para todos os objetos" (fichaDispositivo346) */
    let escopo = oObj && oObj.fichaLayout364 ? 'objeto' : 'modelo';
    const j = janela('🧩 Montar a ficha', 440); let L = escopo === 'objeto' ? layout(oObj) : layoutModelo(); delete L.proprio;
    ['pointerdown', 'mousedown', 'keydown', 'keyup', 'wheel'].forEach((t) => j.el.addEventListener(t, (e) => e.stopPropagation()));
    const gravar = () => { const salvarObj = escopo === 'objeto' && oObj; if (salvarObj) { oObj.fichaLayout364 = JSON.parse(JSON.stringify(L)); try { salvar(mapObj || mapaDe(document.body), oObj); } catch (e) { /* ignora */ } }
      Promise.resolve(salvarObj ? null : setCfg({ fichaDispositivo346: JSON.parse(JSON.stringify(L)) })).then(() => { try { aoMudar && aoMudar(); } catch (e) { /* ignora */ } try { fichaAtual && fichaAtual.desenhar && fichaAtual.j.el.isConnected && fichaAtual.desenhar(); } catch (e) { /* ignora */ } }); };
    const inp = 'background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:4px 7px;font:inherit;box-sizing:border-box';
    function desenhar() {
      let h = (oObj ? '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:12.5px;margin-bottom:6px"><b>Vale para:</b><label><input type="radio" name="esc364" value="objeto"' + (escopo === 'objeto' ? ' checked' : '') + '> só este objeto (' + esc(oObj.nome || rotTipo(oObj.tipo)) + ')</label><label><input type="radio" name="esc364" value="modelo"' + (escopo === 'modelo' ? ' checked' : '') + '> modelo para todos os objetos</label>' + (oObj.fichaLayout364 ? '<button type="button" class="btn secondary sm" data-a="semproprio" title="Apaga a estrutura própria deste objeto; ele volta a usar o modelo">↺ Voltar ao modelo</button>' : '') + '</div>' : '')
        + (escopo === 'objeto' ? '<div style="font-size:12.5px;line-height:1.45;background:rgba(59,130,246,.12);border:1px solid rgba(59,130,246,.45);border-radius:7px;padding:6px 8px;margin-bottom:8px">🗂️ <b>Estrutura só deste objeto.</b> O modelo dos outros objetos não muda. Os valores continuam sendo escritos em ✏️ Editar, na ficha.</div><div style="display:none">' : '')
        + '<div style="font-size:12.5px;line-height:1.45;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.45);border-radius:7px;padding:6px 8px;margin-bottom:8px">🌐 <b>Isto é o modelo da ficha: vale para TODOS os objetos</b> (o quadro "Rede" só aparece em computadores e equipamentos de rede) (não só para o objeto aberto). Aqui se monta só a estrutura — os quadros e os nomes dos campos. Os <b>valores</b> de cada objeto são escritos na ficha dele, em <b>✏️ Editar</b>.<br><span style="opacity:.8">Nomes conhecidos (IP, MAC, Máscara, Gateway, DNS, Nome na rede, Patrimônio, Nº de série, Lugar, Andar, Posição) já aparecem preenchidos com o que estiver no objeto; um nome igual ao de uma linha das Especificações mostra o valor dela.</span></div>' + (escopo === 'objeto' ? '</div>' : '') + '<div data-gr></div>';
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
        else if (a === '-g') { if (!window.confirm('Excluir o grupo "' + (L.grupos[gi].nome || '') + '" da ficha ' + (escopo === 'objeto' ? 'deste objeto' : 'de todos os objetos') + '? (os valores já escritos ficam guardados nos objetos)')) return; L.grupos.splice(gi, 1); }
        else if (a === '+c') L.grupos[gi].campos.push('Novo campo');
        else if (a === 'pad') L = JSON.parse(JSON.stringify(PADRAO));
        gravar(); desenhar();
        if (a === '+c') { const ins = j.corpo.querySelectorAll('.lo346 li')[gi]; const c = ins && [...ins.querySelectorAll('[data-cr]')].pop(); if (c) { c.focus(); c.select(); } }
      }));
      j.corpo.querySelector('[data-vaz]').addEventListener('change', (e) => { L.vazios = e.target.checked; gravar(); });
      /* [364ª E] escopo */
      j.corpo.querySelectorAll('input[name="esc364"]').forEach((r) => r.addEventListener('change', () => { escopo = r.value; L = escopo === 'objeto' ? layout(oObj) : layoutModelo(); delete L.proprio; if (escopo === 'objeto') gravar(); desenhar(); }));
      const sp = j.corpo.querySelector('[data-a="semproprio"]'); if (sp) { const sp2 = sp.cloneNode(true); sp.replaceWith(sp2); sp2.addEventListener('click', (e) => { e.stopPropagation(); delete oObj.fichaLayout364; try { salvar(mapObj || mapaDe(document.body), oObj); } catch (er) { /* ignora */ } escopo = 'modelo'; L = layoutModelo(); try { aoMudar && aoMudar(); } catch (er) { /* ignora */ } desenhar(); }); }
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
  window.JanelasObjeto346 = { abrirEspec, abrirHist, abrirFicha, abrirConstrutor, valores, layout, layoutModelo, ehDisp, ehRedeObj, valorCampo, gravarCampo, fonteDe, espelharPropriedades, copiarFicha365, colarFicha365, destacar365, clipFicha365 };
  let n = 0; const iv = setInterval(() => { if (instalarView() || ++n > 300) clearInterval(iv); }, 200);
})();
