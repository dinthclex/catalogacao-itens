/* ============================================================================================================================================
 * js/construtor-extensoes.js — [349ª rodada] 🧩 CONSTRUTOR DE EXTENSÕES: gerar (com um botão) os mapas e a configuração das extensões de
 * navegador a partir do mapa feito no app, com prévia interativa (window.ConstrutorExtensoes349)
 *
 * Pedidos literais: "Sobre a extensão 'extensao-requisitar-servicos' [...] deve ser possível refazê-la clicando em um botão em algum lugar do
 * app que gere as extensões ou mapas para elas. Deve ser possível ocultar as salas dos prédios na geração dos mapas. Por padrão
 * desabilitado." · "Detalhes de nomes como 'Instituto de Física' e outros devem ser possível configurar e os nomes dos passos [...]. As
 * definições de o que é uma sala, deve ser possível fazer. Deve ser possível definir a lista da 'Especificação'. Ainda sim, um único botão
 * deve gerar tudo com configurações pré-definidas." · "Deve ter uma janela interativa para constuir a extensão, as telas (os passos), os
 * botões que vão aparecer e o modo de funcionamento, o mapa que será usado ou na mesma sistemática que no usado na extensão do Znuny
 * (navegável, extremo, completo). Deve ser tão robusto quanto ser possível colocar mais passos, para maior especificação e no outro sentido
 * também (outros institutos, por exemplo). Integrar com o google maps (opcionalmente) ou apenas local (que deve ser o padrão)." · "Esta
 * extensão 'extensao-requisitar-servicos', acabou usando pcs fictícios, deve ser possível gerar tudo de acordo com o mapa feito no app."
 *
 * Causa: o mapa das extensões era um arquivo gerado à parte (mapas/if-navegavel.js) e os nomes/passos do assistente estavam no código; para
 * trocar era preciso baixar o mapa simples e copiar o arquivo à mão, e não havia como mudar nomes, passos e listas.
 *
 * O que faz: janela "🧩 Construtor de extensões" (🧰 Ferramentas do mapa 2D e ➕ › Ferramentas do 3D), com
 *   • ⚡ "Gerar tudo (padrão)": um clique gera, do mapa aberto, os mapas navegável e extremo (e o completo, se marcado) e a configuração do
 *     assistente, com os dispositivos do mapa e os cadastrados (inventário). Com o app aberto por um servidor (PHP ou Node), grava direto
 *     nas pastas extensoes/extensao-znuny e extensoes/extensao-requisitar-servicos; por file:/// baixa um .zip com as mesmas pastas, para
 *     descompactar por cima da pasta do app;
 *   • abas para montar a extensão: 🏷️ nomes e passos (título, nome do instituto, nome de cada passo, passos a mais com as opções),
 *     🚪 salas (o que conta como sala, juntar mesa, ocultar salas), 📋 especificação (a lista de problemas por tipo de equipamento),
 *     🏛️ institutos e mapa (outros institutos — cada um com um mapa do app —, versão do mapa, barra de detalhe, Google Maps opcional),
 *     🔘 botões e modo (quais botões aparecem; transições de câmera);
 *   • PRÉVIA ao lado: o próprio assistente da extensão, rodando com o mapa aberto e a configuração da janela (muda na hora).
 *   A configuração fica guardada no app (construtorExt349) e vai para a extensão como config-assistente.js.
 * JavaScript global puro; funciona em file:/// (gera o .zip) e por servidor (grava direto).
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.ConstrutorExtensoes349) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const MS = () => window.MapaSimples342, SV = () => window.ServidorApp, temServidor = () => !!(SV() && SV().url);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo, ms) => { try { Utils.toast(t, { type: tipo || 'info', duration: ms || 3500 }); } catch (e) { /* ignora */ } };
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'mapa';
  const mapaAberto = () => (window.View3D && View3D._container && View3D._container.isConnected && View3D._map) || (window.MapView && MapView._map) || (window.View3D && View3D._map) || null;
  const GRUPOS = [['pc', '🖥️ PC, notebook, servidor'], ['monitor', '🖵 Monitor'], ['impressora', '🖨️ Impressora'], ['projetor', '📽️ Projetor'], ['rede', '📶 Rede (switch, roteador, rack)'], ['telefone', '☎️ Telefone'], ['outro', '📦 Outro']];
  const ESPEC_PAD = {
    pc: [['Não liga', 'manuten equip'], ['Lento ou travando', 'manuten equip'], ['Monitor sem imagem', 'manuten equip'], ['Teclado ou mouse não funciona', 'manuten equip'], ['Sem rede / sem Internet', 'rede'], ['Programa ou sistema com erro', 'software programa acesso comput'], ['Acesso de usuário (senha, conta)', 'acesso conta senha'], ['Instalar ou atualizar programa', 'software instala'], ['Problema com impressão', 'impress manuten equip'], ['Outro', '']],
    monitor: [['Sem imagem', 'manuten equip'], ['Imagem com defeito', 'manuten equip'], ['Cabo ou conexão', 'manuten equip'], ['Outro', '']],
    impressora: [['Não imprime', 'impress manuten equip'], ['Papel atolado', 'impress manuten equip'], ['Toner ou tinta', 'impress manuten equip'], ['Impressão com falhas', 'impress manuten equip'], ['Não aparece na rede', 'rede'], ['Outro', '']],
    projetor: [['Não liga', 'manuten equip'], ['Sem imagem', 'manuten equip apresenta'], ['Imagem fraca ou com defeito', 'manuten equip'], ['Cabo ou conexão', 'apresenta manuten'], ['Preciso de apoio numa apresentação', 'apresenta videoconfer'], ['Outro', '']],
    rede: [['Ponto de rede sem sinal', 'rede'], ['Wi-Fi fraco ou fora do ar', 'rede'], ['Equipamento de rede desligado', 'rede'], ['Outro', 'rede']],
    telefone: [['Sem linha', 'telefon rede'], ['Ramal não funciona', 'telefon rede'], ['Outro', '']],
    outro: [['Não funciona', 'manuten equip'], ['Outro', '']],
  };
  const padrao = () => ({
    versao: 1, titulo: 'Requisitar serviços de TI pelo mapa', instituto: '',
    passos: { campus: 'Instituição', instituto: 'Instituto', predio: 'Prédio', sala: 'Sala', mesa: 'Mesa / Equipamento', espec: 'Especificação', servico: 'Serviço' },
    usar: { salas: true, servico: true },
    sala: { areaMin: 0, areaMax: 0, soComNome: false, andarInteiro: true, distPosto: 0.8, agrupar: 'distancia', prefixoPredio: 'Prédio' },
    especificacao: JSON.parse(JSON.stringify(ESPEC_PAD)), extras: [], institutos: [], googleMaps: { ativo: false, embutir: false },
    botoes: { andares: true, voltar: true, recomecar: true, dados: true, outraPessoa: true, copiar: true, abrirServico: true },
    mapa: 'navegavel', detalhe: null, transicoes: true, salasOcultas: [], semBotao: [], grupoTipo: {}, nomesEspec: {},
    objSalas: {},   /* [358ª] o que aparece em cada sala: { '<prédio|andar|sala>' ou '*': { g: { '<grupo>': 0 }, o: { '<id>': 0|1 } } } — só da geração */
    /* só da geração (não vão para a extensão) */
    gerar: { znuny: true, requisitar: true, navegavel: true, extremo: true, completo: false, ocultarSalas: false, inventario: true },
  });
  function config() {
    const p = padrao(), g = cfg().construtorExt349; if (!g || typeof g !== 'object') return p;
    const o = Object.assign(p, JSON.parse(JSON.stringify(g)));
    ['passos', 'usar', 'sala', 'googleMaps', 'botoes', 'gerar'].forEach((k) => { o[k] = Object.assign(padrao()[k], g[k] || {}); });
    o.especificacao = Object.assign(JSON.parse(JSON.stringify(ESPEC_PAD)), g.especificacao || {}); o.extras = Array.isArray(g.extras) ? o.extras : []; o.institutos = Array.isArray(g.institutos) ? o.institutos : [];
    o.salasOcultas = Array.isArray(g.salasOcultas) ? g.salasOcultas : []; o.semBotao = Array.isArray(g.semBotao) ? g.semBotao : []; o.grupoTipo = g.grupoTipo && typeof g.grupoTipo === 'object' ? g.grupoTipo : {}; o.nomesEspec = g.nomesEspec && typeof g.nomesEspec === 'object' ? g.nomesEspec : {}; o.objSalas = g.objSalas && typeof g.objSalas === 'object' ? g.objSalas : {};
    return o;
  }
  /* palavras para achar o serviço da página pelo título, deduzidas do texto do problema */
  function pistasDe(t) { const n = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/rede|internet|wi-?fi|sinal|ponto/.test(n)) return 'rede'; if (/impress|papel|toner|tinta/.test(n)) return 'impress manuten equip'; if (/senha|conta|acesso|login/.test(n)) return 'acesso conta senha';
    if (/program|software|sistema|instal|atualiz/.test(n)) return 'software instala'; if (/apresenta|videoconf/.test(n)) return 'apresenta videoconfer'; if (/telefon|ramal|linha/.test(n)) return 'telefon rede'; if (/^outro/.test(n)) return ''; return 'manuten equip'; }
  let C = null, J = null, aba = 'gerar', tGrava = null, tPrev = null, mapasApp = [], previaPronta = false, mapaPrevia = null;
  function guardar() { clearTimeout(tGrava); tGrava = setTimeout(() => { try { MapConfig.set({ construtorExt349: JSON.parse(JSON.stringify(C)) }); } catch (e) { /* ignora */ } }, 500); previa(); }
  /* o que vai para a extensão (sem as opções de geração) */
  function configDaExtensao(c, institutosIds) {
    const o = JSON.parse(JSON.stringify(c)); delete o.gerar; delete o.objSalas; const m = mapaAberto();
    if (!o.instituto) o.instituto = (m && m.nome) || '';
    o.passos = Object.assign({}, o.passos, { instituto: o.instituto });   /* [350ª] o passo 1 é o próprio nome do instituto */
    o.institutos = (o.institutos || []).filter((x) => x && x.nome && x.mapaApp).map((x, i) => ({ nome: x.nome, mapa: (institutosIds && institutosIds[i]) || slug(x.nome) + '-navegavel', endereco: x.endereco || '', lat: x.lat === '' ? null : x.lat, lng: x.lng === '' ? null : x.lng }));
    return o;
  }
  const textoConfig = (o) => '/* extensao-requisitar-servicos/config-assistente.js — configuração do assistente (nomes, passos, listas, botões, mapa).\n * Arquivo GERADO pelo app catalogacao-itens (🧩 Construtor de extensões) em ' + new Date().toISOString() + '. O que faltar aqui vale o padrão do assistente. */\nwindow.CONFIG_ASSISTENTE349 = ' + JSON.stringify(o, null, 2) + ';\n';

  /* ── geração ── */
  async function itensDoApp() { try { return window.DB && DB.getAllItems ? await DB.getAllItems() : []; } catch (e) { return []; } }
  async function gerar(c, aoProgresso) {
    const prog = (t) => { if (aoProgresso) aoProgresso(t); };
    const m = mapaAberto(); if (!m) throw new Error('abra um mapa antes'); if (!MS()) throw new Error('o gerador do mapa simples não carregou');
    const G = c.gerar, itens = await itensDoApp(), nome = c.instituto || m.nome || 'Mapa', base = { itens, nome, salasOcultas: c.salasOcultas || [], ocultarSalas: !!G.ocultarSalas, inventario: G.inventario !== false ? (m.inventarioRede344 || []) : undefined, ocultarIds: ocultosDe(m, c) /* [358ª] */ };
    const arquivos = [], resumo = [];
    const por = (ext, caminho, texto) => arquivos.push({ ext, caminho, texto });
    const modos = ['navegavel', 'extremo', 'completo'].filter((k) => G[k] || (G.requisitar && c.mapa === k) || (k === 'navegavel' && G.requisitar));
    for (const modo of modos) {
      prog('gerando o mapa ' + modo + '…'); await new Promise((r) => setTimeout(r, 30));
      let ms = null;
      if (modo === 'completo' && window.MapaComoEsta347 && MapaComoEsta347.gerarComoEsta) { try { const r = await MapaComoEsta347.gerarComoEsta((a, t) => prog('montando o 3D para o completo… ' + Math.round(100 * (t ? a / t : 0)) + ' %'), { nome, ocultarSalas: base.ocultarSalas, inventario: base.inventario, ocultarIds: base.ocultarIds }); ms = r && r.ms; } catch (e) { console.warn('[Construtor349] completo como está', e); } }
      if (!ms) ms = MS().gerar(m, Object.assign({ modo }, base));
      const js = MS().comoJs(ms), e = ms.estatisticas || {};
      resumo.push(modo + ': ' + (ms.predios || []).length + ' prédio(s), ' + (ms.salas || []).length + ' sala(s), ' + (ms.dispositivos || []).length + ' dispositivo(s), ' + ((e.caixasPerto || 0) + (e.caixasLonge || 0)).toLocaleString('pt-BR') + ' caixas');
      if (G.znuny && G[modo]) por('extensao-znuny', 'mapas/' + js.nome, js.texto);
      if (G.requisitar && (modo === 'navegavel' || modo === c.mapa)) por('extensao-requisitar-servicos', 'mapas/' + js.nome, js.texto);
    }
    /* outros institutos: um mapa navegável por instituto, do mapa do app escolhido para cada um */
    const ids = [];
    if (G.requisitar) for (const [i, it] of (c.institutos || []).filter((x) => x && x.nome && x.mapaApp).entries()) {
      prog('gerando o mapa de ' + it.nome + '…'); let mi = null; try { mi = it.mapaApp === m.id ? m : await DB.getMap(it.mapaApp); } catch (e) { mi = null; }
      if (!mi) { resumo.push('⚠ ' + it.nome + ': o mapa escolhido não está mais no app'); ids[i] = null; continue; }
      const ms = MS().gerar(mi, { modo: 'navegavel', itens, nome: it.nome, ocultarSalas: base.ocultarSalas, inventario: G.inventario !== false ? (mi.inventarioRede344 || []) : undefined }), id = slug(it.nome) + '-navegavel', js = MS().comoJs(ms, id);
      ids[i] = id; por('extensao-requisitar-servicos', 'mapas/' + js.nome, js.texto); resumo.push(it.nome + ': ' + (ms.predios || []).length + ' prédio(s), ' + (ms.salas || []).length + ' sala(s)');
    }
    if (G.requisitar) por('extensao-requisitar-servicos', 'config-assistente.js', textoConfig(configDaExtensao(c, ids)));
    if (!arquivos.length) throw new Error('nada marcado para gerar');
    /* saída: servidor grava direto; file:/// baixa um .zip com as pastas */
    if (temServidor()) {
      const feitos = [];
      for (const a of arquivos) { prog('gravando ' + a.ext + '/' + a.caminho + '…'); const r = await SV().post({ acao: 'gravar-arquivo-extensao', extensao: a.ext, caminho: a.caminho, texto: a.texto }, { prazo: 180000 }); if (!r || !r.ok) throw new Error((r && r.erro) || 'o servidor não gravou ' + a.caminho); feitos.push(r.arquivo); }
      return { modo: 'servidor', arquivos: feitos, resumo };
    }
    prog('compactando…');
    if (!window.JSZip) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/jszip.min.js'; s.onload = ok; s.onerror = () => ko(new Error('não carregou lib/jszip.min.js')); document.head.appendChild(s); });
    const z = new JSZip(); arquivos.forEach((a) => z.file('extensoes/' + a.ext + '/' + a.caminho, a.texto));
    z.file('LEIA-ME-extensoes.txt', 'Arquivos gerados pelo 🧩 Construtor de extensões do catalogacao-itens em ' + new Date().toLocaleString('pt-BR') + '.\r\n\r\nComo usar: descompacte este .zip DENTRO da pasta do app (a que tem o index.html), deixando substituir os arquivos das pastas\r\nextensoes\\extensao-znuny e extensoes\\extensao-requisitar-servicos. Depois recarregue a extensão no navegador (chrome://extensions › ⟳).\r\n\r\nArquivos:\r\n' + arquivos.map((a) => '  extensoes\\' + a.ext + '\\' + a.caminho.replace(/\//g, '\\')).join('\r\n') + '\r\n\r\n' + resumo.join('\r\n') + '\r\n');
    const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'extensoes-geradas-' + slug(nome) + '.zip'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    return { modo: 'zip', arquivos: arquivos.map((x) => 'extensoes/' + x.ext + '/' + x.caminho), resumo, nome: a.download };
  }

  /* ── prévia: o próprio assistente, com o mapa aberto e a configuração da janela ── */
  const SERVICOS_PREVIA = [{ titulo: 'Manutenção de Equipamentos de Informática', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-1', resumo: '' }, { titulo: 'Manutenção de Redes de Computadores', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-2', resumo: '' }, { titulo: 'Instalação de Software', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-3', resumo: '' }, { titulo: 'Impressão', botao: 'Solicitar serviço', url: 'https://exemplo.invalid/servico-4', resumo: '' }];
  function previa(novoMapa) {
    clearTimeout(tPrev); tPrev = setTimeout(async () => {
      const fr = J && J.el.querySelector('iframe.ce349-previa'); if (!fr || !fr.contentWindow || !previaPronta) return;
      const m = mapaAberto(); if (!m || !MS()) return;
      const chave = m.id + '|' + (m.atualizadoEm || '') + '|' + (window.ExtNomes354 ? ExtNomes354.assinatura(m.id) : '') /* [354ª] nomes trocados */ + '|' + C.mapa + '|' + !!C.gerar.ocultarSalas + '|' + (C.instituto || '') + '|' + (C.gerar.inventario !== false) + '|' + ocultosDe(m, C).join(',') /* [358ª] */;
      if (!mapaPrevia || mapaPrevia.chave !== chave) { const modo = C.mapa === 'extremo' ? 'extremo' : 'navegavel'; mapaPrevia = { chave, ms: MS().gerar(m, { modo, itens: await itensDoApp(), nome: C.instituto || m.nome, ocultarIds: ocultosDe(m, C), ocultarSalas: !!C.gerar.ocultarSalas, inventario: C.gerar.inventario !== false ? (m.inventarioRede344 || []) : undefined }) }; novoMapa = true; }
      const c = configDaExtensao(C); c.institutos = [];   /* na prévia vale o mapa aberto (os outros institutos entram só na geração) */
      try { fr.contentWindow.postMessage({ rs349: 'config', config: c, mapa: novoMapa ? mapaPrevia.ms : null, servicos: SERVICOS_PREVIA, passo: 0 }, '*'); } catch (e) { /* ignora */ }
    }, 350);
  }
  window.addEventListener('message', (ev) => { const fr = J && J.el.querySelector('iframe.ce349-previa'); if (!fr || ev.source !== fr.contentWindow) return; if (ev.data && ev.data.rs349 === 'pronto') { previaPronta = true; mapaPrevia = null; previa(true); } });

  /* ── a janela ── */
  function estilo() {
    if (document.getElementById('ce349-css')) return; const s = document.createElement('style'); s.id = 'ce349-css';
    s.textContent = '.ce349{position:fixed;left:50%;top:4%;transform:translateX(-50%);z-index:10055;width:min(1240px,98vw);height:min(92vh,860px);display:flex;flex-direction:column;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.55);font-size:13px}'
      + '.ce349 .cCab{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move;user-select:none}.ce349 .cSub{font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.ce349 .cMeio{flex:1;display:flex;min-height:0}.ce349 .cEsq{width:480px;max-width:50%;display:flex;flex-direction:column;border-right:1px solid var(--border,#3a4250);min-height:0}.ce349 .cDir{flex:1;display:flex;flex-direction:column;min-width:0}'
      + '.ce349 .cAbas{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;border-bottom:1px solid var(--border,#3a4250)}.ce349 .cAbas button{background:transparent;color:inherit;border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px;cursor:pointer;font:inherit}.ce349 .cAbas button.on{background:var(--accent,#4f8cff);color:#fff;border-color:var(--accent,#4f8cff)}'
      + '.ce349 .cCorpo{flex:1;overflow:auto;padding:10px 12px}.ce349 h4{margin:12px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-dim,#9aa4b2)}.ce349 h4:first-child{margin-top:0}'
      + '.ce349 label.c{display:grid;grid-template-columns:170px 1fr;gap:8px;align-items:center;margin:4px 0}.ce349 label.k{display:flex;gap:6px;align-items:flex-start;margin:4px 0}.ce349 input[type=text],.ce349 input[type=number],.ce349 select,.ce349 textarea{background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:5px;padding:4px 7px;font:inherit;width:100%;box-sizing:border-box}.ce349 textarea{min-height:92px;font:12px/1.4 ui-monospace,Consolas,monospace}.ce349 input[type=number]{width:90px}'
      + '.ce349 .dica{font-size:12px;color:var(--text-dim,#9aa4b2);margin:2px 0 6px}.ce349 .cartao{border:1px solid var(--border,#3a4250);border-radius:8px;padding:8px;margin:6px 0}.ce349 .linha{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}'
      + '.ce349 .cRod{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-top:1px solid var(--border,#3a4250)}.ce349 .cRod .msg{flex:1;min-width:160px;font-size:12px;color:var(--text-dim,#9aa4b2)}'
      + '.ce349 iframe.ce349-previa{flex:1;border:0;width:100%;background:#bcd3ea}.ce349 .cDirCab{padding:6px 10px;font-size:12px;color:var(--text-dim,#9aa4b2);border-bottom:1px solid var(--border,#3a4250)}.ce349 pre.log{white-space:pre-wrap;font:12px/1.45 ui-monospace,Consolas,monospace;background:var(--bg,#171a1f);border:1px solid var(--border,#3a4250);border-radius:6px;padding:8px;max-height:220px;overflow:auto}'
      + '@media (max-width:900px){.ce349 .cMeio{flex-direction:column}.ce349 .cEsq{width:100%;max-width:none;border-right:0;border-bottom:1px solid var(--border,#3a4250);max-height:55%}}';
    document.head.appendChild(s);
  }
  const ck = (rot, caminho, dica) => { const v = caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), C); return '<label class="k"><input type="checkbox" data-c="' + caminho + '"' + (v ? ' checked' : '') + '><span>' + rot + (dica ? '<br><span class="dica">' + dica + '</span>' : '') + '</span></label>'; };
  const tx = (rot, caminho, ph, tipo) => { const v = caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), C); return '<label class="c"><span>' + rot + '</span><input type="' + (tipo || 'text') + '" data-c="' + caminho + '" value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (tipo === 'number' ? ' step="any"' : '') + '></label>'; };
  function corpo() {
    const m = mapaAberto(), nm = (m && m.nome) || '—';
    if (aba === 'gerar') return '<h4>Um botão gera tudo</h4><p class="dica">Do mapa aberto (<b>' + esc(nm) + '</b>) saem os mapas das extensões e a configuração do assistente. ' + (temServidor() ? 'O app está aberto por um servidor: os arquivos são gravados direto nas pastas das extensões.' : 'O app está aberto por file:///: sai um .zip com as pastas, para descompactar dentro da pasta do app.') + '</p>'
      + '<div class="linha"><button type="button" class="btn" data-a="padrao" style="font-size:14px;padding:8px 14px">⚡ Gerar tudo (padrão)</button><button type="button" class="btn secondary" data-a="gerar">Gerar com as configurações desta janela</button></div>'
      + '<h4>O que gerar</h4>' + ck('🗺️ Extensão "Mapa e inventário de rede para o Znuny"', 'gerar.znuny', 'mapas/if-navegavel.js, if-extremo.js e if-completo.js') + ck('🧭 Extensão "Requisitar serviços pelo mapa"', 'gerar.requisitar', 'o mapa e o config-assistente.js (nomes, passos, listas e botões)')
      + '<h4>Versões do mapa (Znuny)</h4><div class="linha">' + ck('Navegável', 'gerar.navegavel') + ck('Extremo lowpoly', 'gerar.extremo') + ck('Completo (todos os objetos, como está no 3D)', 'gerar.completo') + '</div><p class="dica">O completo monta o mapa inteiro no "Ver em 3D" antes (leva mais tempo). Nas extensões, a barra ⚡ Fluidez ⇄ Detalhe 🔍 escolhe o quanto desenhar.</p>'
      + '<h4>Conteúdo</h4>' + ck('Incluir os dispositivos cadastrados (🖧 Dispositivos)', 'gerar.inventario', 'além dos equipamentos postos no mapa (PCs, impressoras, racks…), os cadastrados no inventário do mapa') + ck('Ocultar as salas dos prédios', 'gerar.ocultarSalas', 'o mapa sai sem as paredes de dentro e sem a lista de salas (padrão: desligado)')
      + '<pre class="log" data-i="log" style="display:none"></pre>';
    /* [350ª] "no '1 - conjunto', deve ser o que atualmente está no campo 'Nome do instituto'" · "O campo 'Passo acima (outros institutos)' parece
     * estar sem função" (só vale com 2 ou mais institutos: foi para a aba Institutos) · "Ao clicar no botão '+ Passo', em vez de aparecer o
     * número na sequência, por exemplo '7 - novo passo' [...] acabam ficando entre o 5 e o 6, em vez de ficar no final" — os passos a mais são
     * numerados (7, 8…) e vêm depois do 6 no assistente. */
    if (aba === 'nomes') { const nOff = 6;
      return '<h4>Nomes</h4>' + tx('Título do assistente', 'titulo') + tx('Prefixo dos prédios', 'sala.prefixoPredio', 'Prédio')
      + '<p class="dica">O prefixo entra na frente de prédios com nome curto ("L" vira "Prédio L"). Deixe vazio para não usar.</p><h4>Os passos, na ordem</h4>' + tx('1 — conjunto (nome do instituto)', 'instituto', nm + ' (o nome do mapa)') + tx('2 — prédio', 'passos.predio') + tx('3 — sala', 'passos.sala') + tx('4 — mesa / equipamento', 'passos.mesa') + tx('5 — especificação', 'passos.espec') + tx('6 — serviço', 'passos.servico')
      + C.extras.map((x, i) => '<div class="cartao"><div class="linha"><b style="min-width:26px">' + (nOff + i + 1) + ' —</b><input type="text" data-x="' + i + '" data-k="nome" value="' + esc(x.nome || '') + '" placeholder="Nome do passo" style="flex:1"><button type="button" class="btn secondary sm" data-a="x-sobe" data-i="' + i + '" title="Mais cedo">↑</button><button type="button" class="btn secondary sm" data-a="x-desce" data-i="' + i + '" title="Mais tarde">↓</button><button type="button" class="btn secondary sm" data-a="x-tira" data-i="' + i + '" title="Tirar o passo">🗑</button></div><input type="text" data-x="' + i + '" data-k="dica" value="' + esc(x.dica || '') + '" placeholder="Pergunta mostrada (opcional)"><textarea data-x="' + i + '" data-k="opcoes" placeholder="Uma opção por linha" style="margin-top:4px;min-height:64px">' + esc((x.opcoes || []).join('\n')) + '</textarea></div>').join('')
      + '<button type="button" class="btn secondary sm" data-a="x-mais" title="Acrescenta o passo ' + (nOff + C.extras.length + 1) + ' (uma lista de opções; a escolha entra na descrição do pedido)">＋ Passo ' + (nOff + C.extras.length + 1) + '</button>'
      + '<h4>Passos opcionais</h4>' + ck('Passo das salas (3)', 'usar.salas', 'desligado: do prédio vai direto ao andar inteiro') + ck('Passo do serviço (6: os serviços lidos da página)', 'usar.servico', 'desligado: o 6 vira só a descrição pronta para copiar'); }
    if (aba === 'salas') return listaSalas() + painelObjSalas() + '<h4>O que conta como sala</h4><p class="dica">As salas são achadas pelas paredes de cada andar (cômodos fechados). Os nomes vêm do cômodo nomeado no app ou de um texto 3D curto dentro dele.</p>'
      + tx('Área mínima (m²)', 'sala.areaMin', '0 = sem mínimo', 'number') + tx('Área máxima (m²)', 'sala.areaMax', '0 = sem máximo', 'number') + ck('Só as salas com nome', 'sala.soComNome', 'as que ficariam "Sala 1", "Sala 2"… não aparecem') + ck('Sem salas no andar: oferecer o andar inteiro', 'sala.andarInteiro')
      + '<h4>Mesas</h4><label class="c"><span>Agrupar os equipamentos</span><select data-c="sala.agrupar">' + [['distancia', 'Pela distância (campo abaixo)'], ['mesas', 'Pelas mesas do mapa (cada mesa é uma)']].map(([v, t]) => '<option value="' + v + '"' + ((C.sala.agrupar || 'distancia') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + tx('Juntar numa mesa (m)', 'sala.distPosto', '0,8', 'number') + '<p class="dica">Pela distância: equipamentos a menos dessa distância uns dos outros ficam na mesma mesa; <b>0 = não juntar</b> (cada equipamento é uma). Pelas mesas: os equipamentos em cima (ou a até 35 cm) da mesma mesa ficam juntos, e mesas encostadas (0 m) continuam separadas; o que não está em mesa nenhuma segue a distância.</p>'
      + '<h4>Geração do mapa</h4>' + ck('Ocultar as salas dos prédios', 'gerar.ocultarSalas', 'o mapa sai sem as paredes de dentro e sem a lista de salas (padrão: desligado)');
    /* [350ª] "aparece ' | manuten equip'. Acaba ficando confuso, isso é mesmo necessário? Poderia ser apenas o texto e uma quebra de linha." ·
     * "Deve ser possível adicionar mais Especificações, não apenas estas." — só o texto, uma linha por problema; as palavras que ajudam a achar o
     * serviço da página são deduzidas do próprio texto (rede, impressão, senha, programa, apresentação…). Listas novas com nome próprio e os
     * tipos de equipamento que usam cada uma. */
    if (aba === 'espec') { const T = (window.InventarioRede342 && InventarioRede342.TIPOS) || [], R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {};
      const nomeL = (k) => (C.nomesEspec[k] || (GRUPOS.find((g) => g[0] === k) || [0, k])[1]);
      const chaves = GRUPOS.map((g) => g[0]).concat(Object.keys(C.especificacao).filter((k) => !GRUPOS.some((g) => g[0] === k)));
      return '<h4>Lista da especificação</h4><p class="dica">Uma linha por problema (o que a pessoa escolhe no passo "' + esc(C.passos.espec) + '"). Cada tipo de equipamento usa uma lista.</p>'
      + chaves.map((k) => { const prop = !GRUPOS.some((g) => g[0] === k), tipos = T.filter((t) => C.grupoTipo[t] === k);
        return '<div class="cartao">' + (prop ? '<div class="linha"><input type="text" data-en="' + esc(k) + '" value="' + esc(nomeL(k)) + '" style="flex:1;font-weight:700" title="Nome da lista"><button type="button" class="btn secondary sm" data-a="esp-tira" data-e="' + esc(k) + '" title="Excluir a lista">🗑</button></div>' : '<b>' + nomeL(k) + '</b>')
          + '<textarea data-e="' + esc(k) + '" style="margin-top:4px">' + esc((C.especificacao[k] || []).map((x) => x[0]).join('\n')) + '</textarea>'
          + (prop ? '<div class="dica" style="margin-top:4px">Vale para:</div><div style="display:flex;flex-wrap:wrap;gap:2px 10px">' + T.map((t) => '<label style="display:flex;gap:4px;align-items:center;font-size:12.5px"><input type="checkbox" data-gt="' + esc(t) + '" data-e="' + esc(k) + '"' + (C.grupoTipo[t] === k ? ' checked' : '') + '> ' + esc(R[t] || t) + '</label>').join('') + '</div>' + (tipos.length ? '' : '<div class="dica">(nenhum tipo marcado: a lista não aparece)</div>') : '') + '</div>'; }).join('')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="esp-mais">＋ Especificação (lista nova)</button><button type="button" class="btn secondary sm" data-a="espec-pad">Voltar às listas de fábrica</button></div>'; }
    if (aba === 'inst') return '<h4>Mapa usado pelo assistente</h4><label class="c"><span>Versão</span><select data-c="mapa">' + [['navegavel', 'Navegável (padrão)'], ['extremo', 'Extremo lowpoly'], ['completo', 'Completo (todos os objetos)']].map(([v, t]) => '<option value="' + v + '"' + (C.mapa === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
      + '<label class="c"><span>Barra de detalhe (0–10)</span><input type="number" data-c="detalhe" min="0" max="10" step="1" value="' + (C.detalhe == null ? '' : C.detalhe) + '" placeholder="vazio = 5"></label><p class="dica">0 = mais fluido (prédios como caixas); 10 = todos os objetos com todos os detalhes. Na extensão a barra fica em ⚙.</p>'
      + '<h4>Outros institutos (um passo antes)</h4><p class="dica">Com dois ou mais, o assistente começa por um passo de escolha do instituto; cada um usa um mapa guardado no app. Com a lista vazia (ou um só), esse passo não existe e vale só o mapa aberto.</p>' + tx('Nome desse passo', 'passos.campus', 'Instituição')
      + C.institutos.map((x, i) => '<div class="cartao"><div class="linha"><input type="text" data-n="' + i + '" data-k="nome" value="' + esc(x.nome || '') + '" placeholder="Nome do instituto" style="flex:1"><button type="button" class="btn secondary sm" data-a="n-tira" data-i="' + i + '">🗑</button></div><label class="c"><span>Mapa do app</span><select data-n="' + i + '" data-k="mapaApp"><option value="">— escolha —</option>' + mapasApp.map((mm) => '<option value="' + esc(mm.id) + '"' + (x.mapaApp === mm.id ? ' selected' : '') + '>' + esc(mm.nome || mm.id) + '</option>').join('') + '</select></label><label class="c"><span>Endereço (opcional)</span><input type="text" data-n="' + i + '" data-k="endereco" value="' + esc(x.endereco || '') + '"></label><div class="linha"><label>Latitude <input type="number" step="any" data-n="' + i + '" data-k="lat" value="' + esc(x.lat == null ? '' : x.lat) + '"></label><label>Longitude <input type="number" step="any" data-n="' + i + '" data-k="lng" value="' + esc(x.lng == null ? '' : x.lng) + '"></label></div></div>').join('')
      + '<button type="button" class="btn secondary sm" data-a="n-mais">＋ Instituto</button>'
      + '<h4>Google Maps (opcional)</h4>' + ck('Mostrar o atalho "📍 Google Maps" em cada instituto', 'googleMaps.ativo', 'padrão: desligado — o assistente funciona só com os mapas locais, sem internet') + ck('Embutir o mapa do Google na tela dos institutos', 'googleMaps.embutir', 'precisa de internet; usa o endereço ou a latitude/longitude do 1º instituto');
    return '<h4>Botões que aparecem</h4>' + ck('Andares (Térreo, 2º piso…)', 'botoes.andares') + ck('← Voltar', 'botoes.voltar') + ck('Recomeçar', 'botoes.recomecar') + ck('⚙ Mapa e inventário', 'botoes.dados') + ck('Campo "Abrir chamado para outro usuário"', 'botoes.outraPessoa') + ck('Copiar descrição', 'botoes.copiar') + ck('Abrir o serviço escolhido', 'botoes.abrirServico')
      + '<h4>Modo de funcionamento</h4>' + ck('Transições de câmera entre as telas', 'transicoes', 'desligado: cada tela aparece já no lugar, sem animação');
  }
  /* [350ª] "Deve ser possível ocultar salas específicas. Não somente todas ou nenhuma." — as salas achadas no mapa aberto, por prédio e
   * andar, com uma caixa "ocultar" cada (guardado em salasOcultas: "prédio|andar|sala") */
  let salasCache = null;
  function listaSalas() {
    const m = mapaAberto(); if (!m || !MS()) return '';
    const ch = m.id + '|' + (m.atualizadoEm || '') + '|' + (window.ExtNomes354 ? ExtNomes354.assinatura(m.id) : ''); if (!salasCache || salasCache.ch !== ch) { let L = []; try { L = MS().gerar(m, { modo: 'extremo', semNomes354: true }).salas || []; }   /* [354ª] chaves de ocultar/só desenho com os nomes automáticos */ catch (e) { L = []; } salasCache = { ch, L }; }
    const L = salasCache.L; if (!L.length) return '<h4>Salas do mapa</h4><p class="dica">Nenhuma sala fechada achada no mapa aberto.</p>';
    const grupos = {}; L.forEach((q) => { const k = q.predio + ' — ' + q.andar; (grupos[k] = grupos[k] || []).push(q); });
    const oc = C.salasOcultas || [], sb = C.semBotao || [];
    /* [351ª] "apesar de ter um prédio inteiro e, também, com salas, deve ser possível não gerar os botões para clicar neles, ou seja, ficarão
       ali somente como o desenho para referência" — "só desenho": aparece no mapa da extensão, mas sem botão (nem na lista nem clicando) */
    const predios = [...new Set(L.map((q) => q.predio))];
    return '<h4>Prédios — só desenho (sem botão para clicar)</h4><div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-bottom:6px">' + predios.map((pn) => '<label style="display:flex;gap:5px;align-items:center;font-size:12.5px" title="O prédio continua desenhado no mapa da extensão, só como referência: não vira botão nem item da lista (nem as salas dele)"><input type="checkbox" data-sb="' + esc('P|' + pn) + '"' + (sb.indexOf('P|' + pn) >= 0 ? ' checked' : '') + '> 🏢 ' + esc(pn) + '</label>').join('') + '</div>'
      + '<h4>Salas do mapa (' + L.length + ') — “ocultar” tira do mapa; “só desenho” deixa desenhada, sem botão</h4><div style="max-height:240px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 8px">'
      + Object.keys(grupos).map((g) => '<div style="margin:4px 0"><b style="font-size:12px;opacity:.8">' + esc(g) + '</b><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:1px 8px">' + grupos[g].map((q) => { const k = q.predio + '|' + q.andar + '|' + q.nome; return '<div style="display:flex;gap:8px;align-items:center;font-size:12.5px" title="' + esc(q.area) + ' m²"><b style="flex:1;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(q.nome) + '</b><label title="Some do mapa da extensão"><input type="checkbox" data-so="' + esc(k) + '"' + (oc.indexOf(k) >= 0 ? ' checked' : '') + '> ocultar</label><label title="Fica desenhada no mapa, mas não vira botão"><input type="checkbox" data-sb="' + esc(k) + '"' + (sb.indexOf(k) >= 0 ? ' checked' : '') + '> só desenho</label></div>'; }).join('') + '</div></div>').join('')
      + '</div><div class="linha"><button type="button" class="btn secondary sm" data-a="so-nenhuma">Mostrar todas</button></div>';
  }
  /* ── [358ª] OBJETOS NAS SALAS: o que aparece no mapa gerado, por sala (como a janela Camadas: grupos com 👁️ e "só este", e cada objeto) ──
   * Pedido: "As salas são definidas não só como uma representação 2D, mas 3D também. Deve ser possível ocultar objetos nas salas de um jeito
   * mais criterioso. Deve haver ferramentas para isso nessa janela. Por exemplo, em uma sala, pode se ter computadores, mesas e um rack. Deve
   * ser possível deixar visível só o rack. Se for útil, a sistemática da janela 'Camadas' pode ser usada e outros controles por objeto."
   * Regras em C.objSalas: '*' (todas as salas) e cada sala ('prédio|andar|sala'); em cada uma g = grupos ocultos ({ 'd:pc': 0, 'm:cadeira': 0 })
   * e o = objetos com escolha própria (0 oculto, 1 visível, vale mais que o grupo). A sala vale mais que o '*'. */
  let selSala = '*'; const abertosG = new Set();
  const altPisoDe = (m) => +m.alturaPiso || 2.8;
  function grupoDoObj(o) {
    const M = MS(); if (!M) return null; const td = M._tipoDeDispositivo ? M._tipoDeDispositivo(o) : null;
    if (td) { const R = (window.InventarioRede342 && InventarioRede342.ROTULO) || {}; return { k: 'd:' + td, rot: '🖥️ ' + (R[td] || td), disp: true }; }
    const cl = M._classeDoObjeto ? M._classeDoObjeto(o, false) : 'movel'; if (cl !== 'movel') return null;
    const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo], OT = window.ObjectTypes && ObjectTypes.get ? ObjectTypes.get(o.tipo) : null, rot = (R && R.rotulo) || (OT && (OT.label || OT.nome)) || o.tipo;
    return { k: 'm:' + o.tipo, rot: '🪑 ' + String(rot).split(' (')[0].split(' — ')[0].slice(0, 48), disp: false };
  }
  /** objetos (móveis e equipamentos) dentro de cada sala do mapa (mesmo teste da extensão: retângulo da sala e altura do andar) */
  let objSalasCache = null;
  function objetosPorSala(m) {
    const L = (salasCache && salasCache.L) || []; const ch = (salasCache && salasCache.ch) + '|' + (m.objects || []).length; if (objSalasCache && objSalasCache.ch === ch) return objSalasCache.r;
    const H = altPisoDe(m), r = {};
    L.forEach((q) => { r[q.predio + '|' + q.andar + '|' + q.nome] = []; });
    (m.objects || []).forEach((o) => {
      const g = grupoDoObj(o); if (!g) return; const x = +o.x, z = +o.y, y = (+o.elevacao || 0) + (+o.piso || 0) * H;
      const cand = L.filter((q) => q.lim && x >= q.lim[0] - 0.05 && x <= q.lim[2] + 0.05 && z >= q.lim[1] - 0.05 && z <= q.lim[3] + 0.05 && y >= q.y - 0.3 && y < q.y + 3.2).sort((a, b) => a.area - b.area)[0];
      if (cand) r[cand.predio + '|' + cand.andar + '|' + cand.nome].push({ o, g });
    });
    objSalasCache = { ch, r }; return r;
  }
  function visivelNaSala(c, salaK, o, gk) {
    const R = c.objSalas || {}, rs = R[salaK] || {}, rg = R['*'] || {};
    if (rs.o && rs.o[o.id] != null) return !!rs.o[o.id];
    if (rs.g && rs.g[gk] != null) return !!rs.g[gk];
    if (rg.g && rg.g[gk] != null) return !!rg.g[gk];
    return true;
  }
  /** ids dos objetos que não entram no mapa gerado (as regras de cada sala) */
  function ocultosDe(m, c) {
    c = c || C; if (!m || !c || !c.objSalas || !Object.keys(c.objSalas).length) return [];
    if (!salasCache) { try { listaSalas(); } catch (e) { return []; } }
    const por = objetosPorSala(m), out = [];
    Object.keys(por).forEach((k) => por[k].forEach(({ o, g }) => { if (!visivelNaSala(c, k, o, g.k)) out.push(o.id); }));
    return out.sort();
  }
  function painelObjSalas() {
    const m = mapaAberto(); if (!m || !salasCache || !salasCache.L.length) return '';
    const por = objetosPorSala(m), chaves = Object.keys(por).filter((k) => por[k].length); if (selSala !== '*' && !por[selSala]) selSala = '*';
    const lista = selSala === '*' ? chaves.flatMap((k) => por[k].map((x) => Object.assign({ sala: k }, x))) : por[selSala].map((x) => Object.assign({ sala: selSala }, x));
    const grupos = {}; lista.forEach((x) => { const G = grupos[x.g.k] = grupos[x.g.k] || { rot: x.g.rot, disp: x.g.disp, itens: [] }; G.itens.push(x); });
    const ks = Object.keys(grupos).sort((a, b) => (grupos[b].disp - grupos[a].disp) || grupos[a].rot.localeCompare(grupos[b].rot));
    const R = C.objSalas[selSala] || {}, ocultos = ocultosDe(m, C).length;
    const opSala = '<option value="*"' + (selSala === '*' ? ' selected' : '') + '>Todas as salas (regra geral)</option>' + chaves.map((k) => '<option value="' + esc(k) + '"' + (k === selSala ? ' selected' : '') + '>' + esc(k.split('|').join(' › ')) + ' (' + por[k].length + ')' + (C.objSalas[k] ? ' •' : '') + '</option>').join('');
    const linhaG = (gk) => { const G = grupos[gk], vis = selSala === '*' ? !(R.g && R.g[gk] === 0) : G.itens.some((x) => visivelNaSala(C, x.sala, x.o, gk)), todos = selSala !== '*' && G.itens.every((x) => visivelNaSala(C, x.sala, x.o, gk)), ab = abertosG.has(gk) && selSala !== '*';
      return '<div class="og358" style="border-bottom:1px solid var(--border,#3a4250);padding:3px 0"><div style="display:flex;gap:6px;align-items:center"><label style="display:flex;gap:6px;align-items:center;flex:1;cursor:pointer" title="Mostrar/ocultar o grupo inteiro"><input type="checkbox" data-og="' + esc(gk) + '"' + (vis ? ' checked' : '') + (vis && !todos && selSala !== '*' ? ' data-meio="1"' : '') + '><span>' + esc(G.rot) + ' <span class="dica" style="display:inline">(' + G.itens.length + ')</span></span></label>'
        + '<button type="button" class="btn secondary sm" data-a="og-so" data-g="' + esc(gk) + '" title="Só este grupo visível (os outros ficam ocultos), como o &quot;solo&quot; das Camadas">só este</button>'
        + (selSala !== '*' ? '<button type="button" class="btn secondary sm" data-a="og-abre" data-g="' + esc(gk) + '" title="Mostrar cada objeto do grupo">' + (ab ? '▾' : '▸') + '</button>' : '') + '</div>'
        + (ab ? '<div style="padding:2px 0 4px 26px;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1px 8px">' + G.itens.map((x) => { const own = R.o && R.o[x.o.id] != null; return '<label style="display:flex;gap:5px;align-items:center;font-size:12.5px" title="' + esc(x.o.id) + (own ? ' — escolha própria (vale mais que o grupo)' : '') + '"><input type="checkbox" data-oo="' + esc(x.o.id) + '" data-g="' + esc(gk) + '"' + (visivelNaSala(C, x.sala, x.o, gk) ? ' checked' : '') + '><span>' + esc(x.o.nome || x.o.tipo) + (own ? ' <b title="escolha própria">•</b>' : '') + '</span></label>'; }).join('') + '</div>' : '') + '</div>'; };
    return '<h4>👁️ Objetos nas salas (o que aparece no mapa gerado)</h4><p class="dica">Como as Camadas: cada grupo (tipo de equipamento ou de móvel) tem 👁️ e "só este"; dentro da sala, ▸ mostra cada objeto (a escolha de um objeto vale mais que a do grupo, e a da sala vale mais que a geral). Ex.: numa sala com PCs, mesas e um rack, "só este" no Rack deixa só o rack.</p>'
      + '<label class="c"><span>Sala</span><select data-osala="1">' + opSala + '</select></label>'
      + (ks.length ? '<div style="max-height:300px;overflow:auto;border:1px solid var(--border,#3a4250);border-radius:6px;padding:2px 8px" data-scroll358="og">' + ks.map(linhaG).join('') + '</div>' : '<p class="dica">Nenhum móvel ou equipamento nesta sala.</p>')
      + '<div class="linha"><button type="button" class="btn secondary sm" data-a="og-tudo">Mostrar tudo ' + (selSala === '*' ? '(todas as salas)' : 'nesta sala') + '</button><button type="button" class="btn secondary sm" data-a="og-nada">Ocultar tudo ' + (selSala === '*' ? '(todas as salas)' : 'nesta sala') + '</button>' + (Object.keys(C.objSalas).length ? '<button type="button" class="btn secondary sm" data-a="og-zera" title="Apaga as regras de todas as salas">Apagar todas as regras</button>' : '') + '<span class="dica" style="margin:0">' + ocultos + ' objeto(s) oculto(s) no mapa gerado</span></div>';
  }
  function regraOg(acao, gk, id, valor) {
    const m = mapaAberto(), por = m ? objetosPorSala(m) : {}, R = C.objSalas[selSala] = C.objSalas[selSala] || {}; R.g = R.g || {}; R.o = R.o || {};
    const gruposAqui = new Set((selSala === '*' ? Object.values(por).flat() : (por[selSala] || [])).map((x) => x.g.k));
    if (acao === 'grupo') { if (valor) delete R.g[gk]; else R.g[gk] = 0; (selSala === '*' ? [] : (por[selSala] || [])).forEach((x) => { if (x.g.k === gk) delete R.o[x.o.id]; }); }
    else if (acao === 'obj') { R.o[id] = valor ? 1 : 0; }
    else if (acao === 'so') { gruposAqui.forEach((k) => { if (k === gk) delete R.g[k]; else R.g[k] = 0; }); R.o = {}; }
    else if (acao === 'tudo') { R.g = {}; R.o = {}; }
    else if (acao === 'nada') { gruposAqui.forEach((k) => { R.g[k] = 0; }); R.o = {}; }
    if (!Object.keys(R.g).length && !Object.keys(R.o).length) delete C.objSalas[selSala];
    guardar(); desenhar();
  }
  /* [358ª] "ao clicar em um botão da janela, por exemplo, o botão 'Mostrar todas' na aba Salas, acaba dando um salto no scroll [...] deve
   * permanecer no mesmo nível de scroll da janela." — a aba é refeita (innerHTML); a posição do scroll do corpo e das listas roláveis de dentro
   * é guardada antes e devolvida depois (mesma aba) */
  function desenhar() {
    if (!J) return; J.el.querySelectorAll('.cAbas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === aba));
    const cp = J.el.querySelector('.cCorpo'), mesma = cp.dataset.aba358 === aba, top = cp.scrollTop, internos = mesma ? [...cp.querySelectorAll('*')].filter((e) => e.scrollTop > 0).map((e) => [caminhoEl(cp, e), e.scrollTop]) : [];
    const nomes = mesma ? cp.querySelector(':scope > .nomes354') : null;   /* a seção ✏️ Nomes (js/extensoes-nomes-354.js) entra por cima até 0,6 s depois: é guardada e volta na hora, sem empurrar a aba */
    cp.innerHTML = corpo(); cp.dataset.aba358 = aba;
    if (nomes && aba === 'salas') cp.insertBefore(nomes, cp.firstChild);   /* (não data-aba: o clique acha as abas por [data-aba]) */
    if (mesma) { internos.forEach(([c, t]) => { const e = acharEl(cp, c); if (e) e.scrollTop = t; }); cp.scrollTop = top; }
    cp.querySelectorAll('input[data-meio]').forEach((i) => { i.indeterminate = true; });
  }
  const caminhoEl = (raiz, e) => { const c = []; while (e && e !== raiz) { c.unshift([...e.parentNode.children].indexOf(e)); e = e.parentNode; } return c; };
  const acharEl = (raiz, c) => { let e = raiz; for (const i of c) { e = e && e.children[i]; } return e || null; };
  function por(caminho, valor) { const p = caminho.split('.'); let o = C; for (let i = 0; i < p.length - 1; i++) o = o[p[i]] = o[p[i]] || {}; o[p[p.length - 1]] = valor; }
  async function rodar(c, botao) {
    const msg = J.el.querySelector('.cRod .msg'), log = J.el.querySelector('[data-i="log"]'); J.el.querySelectorAll('[data-a="padrao"],[data-a="gerar"]').forEach((b) => { b.disabled = true; });
    try {
      const r = await gerar(c, (t) => { msg.textContent = '⏳ ' + t; });
      msg.textContent = r.modo === 'servidor' ? '💾 Gravado nas pastas das extensões (' + r.arquivos.length + ' arquivo(s)). Recarregue a extensão no navegador.' : '⬇️ Baixado ' + r.nome + ' — descompacte dentro da pasta do app e recarregue a extensão.';
      if (log) { log.style.display = ''; log.textContent = r.arquivos.join('\n') + '\n\n' + r.resumo.join('\n'); }
      toast('🧩 Extensões geradas (' + r.arquivos.length + ' arquivo(s)).', 'success', 5000);
    } catch (e) { msg.textContent = '⚠ Não deu para gerar: ' + e.message; toast('Não deu para gerar: ' + e.message, 'error', 6000); }
    J.el.querySelectorAll('[data-a="padrao"],[data-a="gerar"]').forEach((b) => { b.disabled = false; });
  }
  function abrir() {
    if (J && J.el.isConnected) { J.el.remove(); J = null; return; }
    if (!mapaAberto()) { toast('Abra um mapa antes.', 'warn'); return; }
    estilo(); C = config(); previaPronta = false; mapaPrevia = null;
    const el = document.createElement('div'); el.className = 'ce349'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cCab"><b>🧩 Construtor de extensões</b><span class="cSub">mapas e assistente das extensões de navegador, a partir do mapa aberto</span><span style="flex:1"></span><button type="button" class="icon-btn sm" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="cMeio"><div class="cEsq"><div class="cAbas">' + [['gerar', '⚡ Gerar'], ['nomes', '🏷️ Nomes e passos'], ['salas', '🚪 Salas'], ['espec', '📋 Especificação'], ['inst', '🏛️ Institutos e mapa'], ['botoes', '🔘 Botões e modo']].map(([k, t]) => '<button type="button" data-aba="' + k + '">' + t + '</button>').join('') + '</div><div class="cCorpo"></div></div>'
      + '<div class="cDir"><div class="cDirCab">👁️ Prévia do assistente "Requisitar serviços" com o mapa aberto — muda na hora; os serviços mostrados aqui são de exemplo (na página de verdade vêm dela).</div><iframe class="ce349-previa" title="Prévia do assistente" src="extensoes/extensao-requisitar-servicos/assistente.html?previa=1"></iframe></div></div>'
      + '<div class="cRod"><span class="msg">As mudanças ficam guardadas no app; "Gerar" leva tudo para as extensões.</span><button type="button" class="btn secondary sm" data-a="fabrica">Configuração de fábrica</button></div>';
    document.body.appendChild(el); J = { el };
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cCab'), {}); } catch (e) { /* ignora */ }
    el.addEventListener('click', (e) => {
      const ab = e.target.closest('[data-aba]'); if (ab) { aba = ab.dataset.aba; desenhar(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i;
      if (a === 'fechar') { el.remove(); J = null; }
      else if (a === 'padrao') { const p = padrao(); p.instituto = ''; rodar(p, b); }
      else if (a === 'gerar') rodar(JSON.parse(JSON.stringify(C)), b);
      else if (a === 'fabrica') { if (!window.confirm('Voltar a configuração do construtor à de fábrica?')) return; C = padrao(); guardar(); desenhar(); }
      else if (a === 'x-mais') { C.extras.push(C.extras.length ? { nome: 'Novo passo', dica: '', opcoes: ['Opção 1', 'Opção 2'] } : { nome: 'Urgência', dica: 'Qual a urgência?', opcoes: ['Baixa', 'Média', 'Alta'] }); guardar(); desenhar(); }
      else if (a === 'x-tira') { C.extras.splice(i, 1); guardar(); desenhar(); }
      else if (a === 'x-sobe' && i > 0) { C.extras.splice(i - 1, 0, C.extras.splice(i, 1)[0]); guardar(); desenhar(); }
      else if (a === 'x-desce' && i < C.extras.length - 1) { C.extras.splice(i + 1, 0, C.extras.splice(i, 1)[0]); guardar(); desenhar(); }
      else if (a === 'n-mais') { const m = mapaAberto(); C.institutos.push({ nome: C.institutos.length ? 'Outro instituto' : (C.instituto || (m && m.nome) || 'Instituto'), mapaApp: C.institutos.length ? '' : (m && m.id) || '', endereco: '', lat: '', lng: '' }); guardar(); desenhar(); }
      else if (a === 'n-tira') { C.institutos.splice(i, 1); guardar(); desenhar(); }
      else if (a === 'so-nenhuma') { C.salasOcultas = []; C.semBotao = []; guardar(); desenhar(); }
      else if (a === 'og-so') regraOg('so', b.dataset.g);
      else if (a === 'og-abre') { const g = b.dataset.g; if (abertosG.has(g)) abertosG.delete(g); else abertosG.add(g); desenhar(); }
      else if (a === 'og-tudo') regraOg('tudo');
      else if (a === 'og-nada') regraOg('nada');
      else if (a === 'og-zera') { if (!window.confirm('Apagar as regras de objetos de todas as salas?')) return; C.objSalas = {}; guardar(); desenhar(); }
      else if (a === 'esp-mais') { const id = 'lista' + Date.now().toString(36); C.especificacao[id] = [['Não funciona', ''], ['Outro', '']]; C.nomesEspec[id] = 'Nova especificação'; guardar(); desenhar(); }
      else if (a === 'esp-tira') { const id = b.dataset.e; delete C.especificacao[id]; delete C.nomesEspec[id]; Object.keys(C.grupoTipo).forEach((t) => { if (C.grupoTipo[t] === id) delete C.grupoTipo[t]; }); guardar(); desenhar(); }
      else if (a === 'espec-pad') { C.especificacao = JSON.parse(JSON.stringify(ESPEC_PAD)); guardar(); desenhar(); }
    });
    const mudou = (e) => {
      const i = e.target;
      if (i.dataset.c) { let v = i.type === 'checkbox' ? i.checked : i.type === 'number' ? (i.value === '' ? (i.dataset.c === 'detalhe' ? null : 0) : +i.value) : i.value; por(i.dataset.c, v); guardar(); if (i.dataset.c === 'mapa') mapaPrevia = null; }
      else if (i.dataset.x != null) { const x = C.extras[+i.dataset.x]; if (!x) return; x[i.dataset.k] = i.dataset.k === 'opcoes' ? i.value.split('\n').map((s) => s.trim()).filter(Boolean) : i.value; guardar(); }
      else if (i.dataset.n != null) { const x = C.institutos[+i.dataset.n]; if (!x) return; x[i.dataset.k] = i.value; guardar(); }
      else if (i.dataset.osala) { selSala = i.value; desenhar(); }
      else if (i.dataset.og) regraOg('grupo', i.dataset.og, null, i.checked);
      else if (i.dataset.oo) regraOg('obj', i.dataset.g, i.dataset.oo, i.checked);
      else if (i.dataset.so) { const k = i.dataset.so, L = (C.salasOcultas || []).filter((x) => x !== k); if (i.checked) L.push(k); C.salasOcultas = L; guardar(); }
      else if (i.dataset.sb) { const k = i.dataset.sb, L = (C.semBotao || []).filter((x) => x !== k); if (i.checked) L.push(k); C.semBotao = L; guardar(); }
      else if (i.dataset.gt) { const t = i.dataset.gt; if (i.checked) C.grupoTipo[t] = i.dataset.e; else if (C.grupoTipo[t] === i.dataset.e) delete C.grupoTipo[t]; guardar(); desenhar(); }
      else if (i.dataset.en) { C.nomesEspec[i.dataset.en] = i.value; guardar(); }
      else if (i.dataset.e) { const ant = C.especificacao[i.dataset.e] || []; C.especificacao[i.dataset.e] = i.value.split('\n').map((l) => l.replace(/\s*\|.*$/, '').trim()).filter(Boolean).map((t) => { const a = ant.find((x) => x[0] === t); return [t, a ? a[1] : pistasDe(t)]; }); guardar(); }
    };
    el.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && (e.target.type === 'text' || e.target.type === 'number'))) mudou(e); });
    el.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') mudou(e); });
    desenhar();
    try { if (window.DB && DB.getAllMaps) DB.getAllMaps().then((l) => { mapasApp = (Array.isArray(l) ? l : []).map((m) => ({ id: m.id, nome: m.nome })); if (J && aba === 'inst') desenhar(); }).catch(() => { /* ignora */ }); } catch (e) { /* ignora */ }
  }
  /* entradas: 🧰 Ferramentas do mapa 2D e ➕ › Ferramentas do 3D */
  setInterval(() => {
    const MV = window.MapView, cont = MV && MV._container, tb = cont && cont.querySelector('#map-toolsidebar .map2d-toolsidebar-grid'); if (!tb || tb.querySelector('[data-act="construtor349"]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn map2d-ptool-btn'; b.dataset.act = 'construtor349'; b.innerHTML = '🧩<span>Extensões</span>';
    b.title = '🧩 Construtor de extensões: gera (com um botão) os mapas e a configuração das extensões de navegador a partir do mapa aberto; nomes, passos, salas, lista da especificação, institutos e botões, com prévia';
    b.addEventListener('click', (e) => { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); abrir(); }, true);
    tb.appendChild(b);
  }, 900);
  (function reg(n) { const F = window.Ferr344; if (F && F.botao) { F.botao({ id: 'construtor-ext', html: '🧩 Construtor de extensões', titulo: '🧩 Construtor de extensões: gera os mapas e a configuração das extensões de navegador a partir do mapa aberto (um botão gera tudo), com prévia do assistente', aoClicar: abrir }); return; } if (n < 200) setTimeout(() => reg(n + 1), 200); })(0);
  window.ConstrutorExtensoes349 = { ocultosDe: (m, c) => ocultosDe(m || mapaAberto(), c), abrir, gerar, padrao, config, configDaExtensao, textoConfig, previa, desenhar, get _C() { return C; } };   /* [354ª] previa/desenhar: refazer depois de trocar nomes */
})();
