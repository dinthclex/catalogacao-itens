/* =====================================================================================================================
 * js/os-simulators/app-office-core/EditorConteudo.js — [253ª] EDITOR DE CONTEÚDO DE MURAIS, PLACAS E FOLHAS (window.EditorConteudo).
 *
 * Pedido do usuário: "deve haver uma interface para poder colocar informações como esta placa da foto com texto de diferentes tipos de
 * tamanho, cor, formas (como a seta na parte azul), divisão de células (como a seta na parte azul, também) ou carregar uma imagem" … "gravando
 * em uma textura, para não ficar sempre construindo a imagem" … "a opção de colocar na textura deve ter a opção de selecionar a resolução da
 * 'folha' de impressão".
 *
 * Janela com 4 abas, todas desenhadas pelo MESMO motor (OfficeTextureEngine) que grava a imagem da face:
 *   📝 Documento  — o processador de texto (DocWriter) inteiro: estilos, listas, tabelas com células mescladas, imagens e formas (setas…);
 *   📊 Planilha   — a planilha (SheetCalc) com fórmulas e mesclagem;
 *   🪧 Placa      — editor de SINALIZAÇÃO por células: linhas × células (largura proporcional ou quadrada), cada célula com texto (várias linhas
 *                   de tamanho/cor/negrito/fonte), SETA (8 direções, traço de placa ou bloco), imagem, ou uma GRADE de sub-células (divisão de
 *                   células, como a planta na faixa azul do quadro), bordas, cantos arredondados, filete, e formas livres por cima. Modelos:
 *                   placa direcional com seta (foto da placa suspensa), quadro "você está aqui" (foto do quadro de sinalização), aviso, saída,
 *                   identificação de sala, em branco;
 *   🖼️ Imagem     — uma imagem do dispositivo ocupando a face (conter / cobrir / esticar).
 * Cabeçalho: FOLHA (proporção da face, tamanho real da face ou A4/A3/A5/Carta/Ofício com encaixe e posição), RESOLUÇÃO da folha (presets
 * Rascunho 512 · Normal 1024 · Alta 2048 · Máxima 4096 px de largura), "🖼️ Carregar imagem" e "✔ Aplicar no objeto".
 *
 * CONTRATO com os objetos (js/objetos/od-murais-placas.js): abrir({ obj, face, largura, altura (m), salvar(conteudo) }); conteudo =
 * { dataUrl, resolucao, doc: envelope } — envelope = { editor:'conteudo', modo, documento, planilha, placa, imagem, folha } (reabre igual).
 * Sem obj (menu do app / scripts): abrir({ envelope, largura, altura, acoes:[{rotulo, fn(env, gerar)}] }).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.OfficeCore, E = window.OfficeTextureEngine;
  if (!C || !E) { console.warn('[EditorConteudo] núcleo do escritório ausente'); return; }
  const esc = C.esc;

  // ═══════════════════════════════ MODELOS DE PLACA ═══════════════════════════════
  const L = (texto, tam, cor, ex) => Object.assign({ texto, tam, cor }, ex || {});
  const cel = (larg, ex) => Object.assign({ larg, tipo: 'texto', linhas: [] }, ex || {});
  const sala = (t, ex) => cel(1, Object.assign({ fundo: '#2a5d78', borda: '#ffffff', espBorda: 1.2, alinH: 'center', margem: 4, linhas: [L(t, 16, '#ffffff')] }, ex || {}));
  const MODELOS = {
    direcional: { rotulo: 'Placa direcional com seta (placa suspensa)', placa: () => ({ tipo: 'placa', fundo: '#3f8f2f', fonte: 'Verdana', linhas: [{ alt: 1, celulas: [
      cel('q', { tipo: 'seta', fundo: '#1f2a2c', seta: { dir: 'esq', cor: '#ffffff', estilo: 'traco', tam: 60, esp: 11 } }),
      cel(3.4, { fundo: '#3f8f2f', alinH: 'left', margem: 9, linhas: [L('INSTITUTO DE FÍSICA', 31, '#ffffff'), L('Setor de Eletrônica - Setor de Informática - Gabinetes', 14.5, '#ffffff')] }),
      cel(1.25, { fundo: '#3f8f2f', alinH: 'right', margem: 10, linhas: [L('43 132 - L2', 32, '#ffffff')] }),
    ] }] }) },
    quadro: { rotulo: 'Quadro "você está aqui" (planta em células, seta e mapa)', placa: () => ({ tipo: 'placa', fundo: '#f4f4ef', preenchimento: 2.2, fonte: 'Verdana', linhas: [
      { alt: 1.05, celulas: [cel(1, { fundo: '#17384f', alinH: 'left', margem: 12, linhas: [L('UFRGS', 34, '#ffffff', { negrito: true }), L('UNIVERSIDADE FEDERAL DO RIO GRANDE DO SUL', 8.5, '#ffffff')] }), cel(1.6, { fundo: '#17384f', alinH: 'right', margem: 12, linhas: [L('INSTITUTO DE FÍSICA', 26, '#ffffff', { negrito: true })] })] },
      { alt: 0.7, celulas: [cel(1, { fundo: '#8dbb2f', alinH: 'left', margem: 14, linhas: [L('SETOR 1 - Prédio 43 132 - Andar L2', 42, '#ffffff', { negrito: true })] })] },
      { alt: 2.4, celulas: [cel(1, { fundo: '#c9d64a', alinH: 'left', alinV: 'top', margem: 4, ajuste: 'reduzir', linhas: [L('Setor de Eletrônica', 8, '#2f4a1c'), L('Setor de Informática', 8, '#2f4a1c'), L(' ', 5, '#2f4a1c'), L('Laboratórios de Ensino Avançado', 8, '#2f4a1c'), L(' ', 5, '#2f4a1c'), L('Secretaria da Física Experimental', 8, '#2f4a1c'), L('Salas de Professores', 8, '#2f4a1c')] })] },
      { alt: 2.1, celulas: [
        cel(5.2, { tipo: 'grade', fundo: '#1f4e66', sub: { linhas: [
          { alt: 1, celulas: ['Lab. Física Moderna', 'Sala 202', 'Lab. Ótica', 'Sala de Reuniões', 'Sala 205', 'Sala 206', 'Lab. Eletrônica', 'Informática'].map((t) => sala(t)) },
          { alt: 0.45, celulas: [cel(1, { fundo: '#1f4e66', linhas: [] })] },
          { alt: 1, celulas: ['Sala 211', 'Sala 212', 'Gabinetes', 'Sala 214', 'Secretaria', 'Sala 216', 'Copa', 'WC', 'Escada'].map((t) => sala(t)) },
        ] } }),
        cel(1, { tipo: 'seta', textoComSeta: true, fundo: '#1f4e66', alinH: 'center', alinV: 'top', margem: 6, seta: { dir: 'esq', cor: '#f26b3a', estilo: 'bloco', tam: 46, dy: 16 }, linhas: [L('Você está', 12, '#f26b3a', { negrito: true }), L('aqui', 12, '#f26b3a', { negrito: true })] }),
      ] },
      { alt: 2.3, celulas: [
        cel(1.25, { tipo: 'grade', fundo: '#1f4e66', sub: { linhas: [
          { alt: 0.6, celulas: [cel(1, { fundo: '#1f4e66', alinH: 'left', margem: 8, linhas: [L('DIRETÓRIO - INSTITUTO DE FÍSICA', 42, '#f6d743', { negrito: true })] })] },
          { alt: 1, celulas: [cel(1, { alinH: 'left', margem: 6, linhas: [L('Prédio 43 131', 22, '#f6d743', { negrito: true }), L('Auditório · Biblioteca', 18, '#ffffff')] }), cel(1, { alinH: 'left', margem: 6, linhas: [L('Prédio 43 132', 22, '#f6d743', { negrito: true }), L('Setores 1 e 2 · Salas', 18, '#ffffff')] })] },
          { alt: 1, celulas: [cel(1, { alinH: 'left', margem: 6, linhas: [L('Prédio 43 173', 22, '#f6d743', { negrito: true }), L('Laboratórios de pesquisa', 18, '#ffffff')] }), cel(1, { alinH: 'left', margem: 6, linhas: [L('Prédio 43 175', 22, '#f6d743', { negrito: true }), L('Administração', 18, '#ffffff')] })] },
        ] } }),
        cel(1, { fundo: '#ffffff', borda: '#1f4e66', espBorda: 3, alinH: 'center', linhas: [L('Mapa do campus', 10, '#5b6474', { negrito: true }), L('(selecione a célula e use', 6, '#5b6474'), L('"Carregar imagem")', 6, '#5b6474')] }),
      ] },
    ] }) },
    aviso: { rotulo: 'Aviso (atenção)', placa: () => ({ tipo: 'placa', fundo: '#ffd400', raio: 4, filete: { ativo: true, cor: '#111111', esp: 2.2, margem: 4 }, fonte: 'Arial', linhas: [
      { alt: 1, celulas: [cel(1, { fundo: '#111111', alinH: 'center', linhas: [L('ATENÇÃO', 62, '#ffd400', { negrito: true })] })] },
      { alt: 2.2, celulas: [cel(1, { alinH: 'center', linhas: [L('Área em manutenção', 22, '#111111', { negrito: true }), L('Use o acesso lateral', 16, '#111111')] })] },
    ] }) },
    saida: { rotulo: 'Saída de emergência', placa: () => ({ tipo: 'placa', fundo: '#0b8a3e', fonte: 'Arial', raio: 3, linhas: [{ alt: 1, celulas: [
      cel(1.6, { alinH: 'center', linhas: [L('SAÍDA', 56, '#ffffff', { negrito: true })] }),
      cel('q', { tipo: 'seta', seta: { dir: 'dir', cor: '#ffffff', estilo: 'bloco', tam: 70 } }),
    ] }] }) },
    /* [350ª] modelo "Identificação de sala" com nomes FICTÍCIOS (antes trazia nomes de pessoas reais das fotos) */
    sala: { rotulo: 'Identificação de sala (nomes, número)', placa: () => ({ tipo: 'placa', fundo: '#7cc242', fonte: 'Verdana', linhas: [
      { alt: 2.2, celulas: [cel(1, { fundo: '#7cc242', alinH: 'left', alinV: 'bottom', margem: 8, linhas: [L('MARINA T. ALVES', 7, '#ffffff'), L(' ', 4, '#ffffff'), L('OTÁVIO R. LEMOS', 7, '#ffffff')] })] },
      { alt: 1.1, celulas: [cel(1, { fundo: '#14365a', alinH: 'center', linhas: [L('206', 58, '#ffffff', { negrito: true })] })] },
      { alt: 0.8, celulas: [cel(1, { fundo: '#ffffff', alinH: 'center', linhas: [L('Instituto de Ciências Exatas', 22, '#14365a', { negrito: true })] })] },
    ] }) },
    branco: { rotulo: 'Em branco (uma célula)', placa: () => ({ tipo: 'placa', fundo: '#ffffff', fonte: 'Arial', linhas: [{ alt: 1, celulas: [cel(1, { alinH: 'center', linhas: [L('Texto', 40, '#111111')] })] }] }) },
  };
  function placaPadrao(obj) { return MODELOS[obj && obj.tipo === 'quadro-sinalizacao' ? 'quadro' : 'direcional'].placa(); }

  // ═══════════════════════════════ CSS ═══════════════════════════════
  const CSS = `
.ec-fundo{position:fixed;inset:0;z-index:100050;background:rgba(10,14,22,.55);display:flex;align-items:center;justify-content:center;font:13px "Segoe UI",Roboto,Arial,sans-serif;color:#1d2330}
.ec-jan{width:min(1500px,98vw);height:min(940px,96vh);background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden}
.ec-jan *{box-sizing:border-box}
.ec-cab{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 10px;background:#1f2937;color:#e5e7eb}
.ec-cab .tt{font-weight:600;margin-right:8px;white-space:nowrap}
.ec-cab .abas{display:flex;gap:2px}.ec-cab .abas button{background:#374151;color:#e5e7eb;border:0;border-radius:6px 6px 0 0;padding:6px 12px;cursor:pointer;font:inherit}.ec-cab .abas button.on{background:#fff;color:#111}
.ec-cab label{display:flex;gap:4px;align-items:center;font-size:12px;color:#cbd5e1}
.ec-cab select,.ec-cab input{width:auto;max-width:none;display:inline-block;margin:0;font:inherit;font-size:12px;height:26px;border-radius:4px;border:1px solid #4b5563;background:#111827;color:#e5e7eb;padding:0 4px}
.ec-cab .bt{height:28px;padding:0 12px;border-radius:6px;border:0;cursor:pointer;font:inherit;font-weight:600}
.ec-cab .bt.ap{background:#16a34a;color:#fff}.ec-cab .bt.sec{background:#374151;color:#e5e7eb}.ec-cab .bt.x{background:#7f1d1d;color:#fff}
.ec-cab .esp{flex:1}
.ec-corpo{flex:1;display:flex;min-height:0}
.ec-area{flex:1;min-width:0;position:relative;display:flex;flex-direction:column}
.ec-lado{width:300px;flex:none;border-left:1px solid #dde3ec;background:#f5f7fb;display:flex;flex-direction:column;overflow:auto;padding:8px;gap:6px}
.ec-lado h4{margin:4px 0 2px;font-size:12px;color:#334155;text-transform:uppercase;letter-spacing:.03em}
.ec-prev{background:repeating-conic-gradient(#d9dee6 0 25%,#f2f4f8 0 50%) 0 0/16px 16px;border:1px solid #c9d2df;border-radius:4px;min-height:80px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.ec-prev img{max-width:100%;max-height:340px;display:block}
.ec-inf{font-size:11px;color:#5b6474;line-height:1.4}
.ec-msg{font-size:12px;padding:4px 6px;border-radius:4px;display:none}.ec-msg.ok{display:block;background:#dcfce7;color:#14532d}.ec-msg.err{display:block;background:#fee2e2;color:#7f1d1d}
.ec-pl{display:flex;flex:1;min-height:0}
.ec-pl-centro{flex:1;min-width:0;display:flex;flex-direction:column}
.ec-pl-bar{display:flex;gap:3px;flex-wrap:wrap;align-items:center;padding:4px 6px;border-bottom:1px solid #dde3ec;background:#f5f7fb}
.ec-pl-bar button,.ec-pl-props button{font:inherit;font-size:12px;height:26px;padding:0 7px;border:1px solid #c9d2df;background:#fff;border-radius:4px;cursor:pointer;color:#1d2330}
.ec-pl-bar button:hover,.ec-pl-props button:hover{background:#e3e9f3}.ec-pl-props button.on{background:#d6e2f7;border-color:#9db6e3}
.ec-pl-bar input{width:auto;display:inline-block;margin:0;background:#fff;color:#1d2330;font:inherit;font-size:12px;height:26px;border:1px solid #c9d2df;border-radius:4px;padding:0 3px}
.ec-pl-bar select,.ec-pl-props select,.ec-pl-props input{width:auto;max-width:100%;display:inline-block;margin:0;color:#1d2330;font:inherit;font-size:12px;height:26px;border:1px solid #c9d2df;border-radius:4px;background:#fff;padding:0 4px;color:#1d2330}
.ec-pl-props input[type=color]{width:30px;padding:0 1px}
.ec-pl-tela{flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;background:#9aa3b0;padding:14px}
.ec-pl-tela canvas{box-shadow:0 3px 14px rgba(0,0,0,.35);cursor:pointer;background:#fff}
.ec-pl-props{width:340px;flex:none;border-left:1px solid #dde3ec;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px;background:#fbfcfe}
.ec-pl-props .lin{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.ec-pl-props .lin>span{font-size:11px;color:#5b6474;min-width:58px}
.ec-pl-props fieldset{border:1px solid #dde3ec;border-radius:6px;padding:6px;margin:0;display:flex;flex-direction:column;gap:5px}.ec-pl-props legend{font-size:11px;font-weight:600;color:#334155;padding:0 4px}
.ec-pl-props .tl{display:grid;grid-template-columns:1fr 44px 46px 30px 24px 24px 24px 24px;gap:2px;align-items:center}.ec-pl-props .tl input[type=text]{width:100%}.ec-pl-props .tl button{padding:0;min-width:24px}
.ec-pl-props .dirs{display:grid;grid-template-columns:repeat(3,30px);gap:2px}.ec-pl-props .dirs button{padding:0}
.ec-img{flex:1;display:flex;flex-direction:column;gap:8px;padding:12px;align-items:flex-start}
.ec-pl-ferr{display:flex;gap:3px;flex-wrap:wrap;align-items:center;padding:4px 6px;border-bottom:1px solid #dde3ec;background:#eef2f8}
.ec-pl-ferr button{font:inherit;font-size:13px;min-width:28px;height:28px;padding:0 6px;border:1px solid #c9d2df;background:#fff;border-radius:4px;cursor:pointer;color:#1d2330}.ec-pl-ferr button:hover{background:#e3e9f3}.ec-pl-ferr button.on{background:#2563eb;color:#fff;border-color:#2563eb}
.ec-pl-ferr .sep{width:1px;height:22px;background:#c9d2df;margin:0 3px}.ec-pl-ferr input[type=color]{width:30px;height:28px;padding:1px;border:1px solid #c9d2df;border-radius:4px;background:#fff}
.ec-pl-ferr select{height:28px;font:inherit;font-size:12px;border:1px solid #c9d2df;border-radius:4px;background:#fff;color:#1d2330}
.ec-pl-tela{position:relative}.ec-pl-tela.cruz canvas{cursor:crosshair}.ec-pl-tela.texto canvas{cursor:text}
.ec-ed350{position:absolute;z-index:5;outline:2px solid #2563eb;outline-offset:0;background:rgba(255,255,255,.04);overflow:hidden;white-space:pre-wrap;word-break:break-word;line-height:1.22;cursor:text;box-sizing:border-box}
.ec-ed350 div{min-height:1em}
textarea.ec-ed350{resize:none;border:0;font-family:inherit;padding:2px;background:rgba(255,255,255,.75)}
.ec-app350 .ec-fl,.ec-app350 .ec-fl2{display:none!important}
`;

  const PRESETS = E.PRESETS;
  const FOLHAS = [['face', 'Proporção da face (preenche)'], ['face-real', 'Tamanho real da face'], ['personalizado', 'Personalizada (medidas do Documento)'], ['A4', 'A4'], ['A3', 'A3'], ['A5', 'A5'], ['Carta', 'Carta'], ['Oficio', 'Ofício']];

  /** Envelope novo/normalizado. */
  function envelope(env, obj) {
    env = env && typeof env === 'object' ? C.copia(env) : {};
    const ehPlaca = obj && (obj.tipo === 'placa-suspensa' || obj.tipo === 'quadro-sinalizacao');
    env.editor = 'conteudo'; env.modo = env.modo || (ehPlaca ? 'placa' : 'documento');
    env.folha = Object.assign({ resolucao: ehPlaca ? 2048 : 1024, formato: obj && obj.tipo === 'mural' ? 'A4' : 'face', orientacao: 'retrato', encaixe: 'ajustar', posicao: 'centro' }, env.folha || {});
    if (!env.placa) env.placa = placaPadrao(obj);
    if (!env.imagem) env.imagem = { src: '', ajuste: 'conter', fundo: '#ffffff' };
    return env;
  }
  /** Gera a imagem final (dataURL) do envelope para uma face de largura × altura (m). */
  async function gerar(env, largura, altura, resolucao) {
    const R = await new E().gerar(env, { largura, altura, resolucao: resolucao || (env.folha && env.folha.resolucao) || 1024 });
    return R;
  }

  // ═══════════════════════════════ JANELA ═══════════════════════════════
  let aberta = null;
  function abrir(opc) {
    opc = opc || {};
    if (aberta) aberta.fechar();
    C.injetarCSS(document.body, 'editor-conteudo', CSS);
    const obj = opc.obj || null, face = opc.face || 'conteudo';
    let dims = { largura: C.num(opc.largura, 0), altura: C.num(opc.altura, 0) };
    if ((!dims.largura || !dims.altura) && obj && window.PlacasConteudo) { const d = window.PlacasConteudo.faceDe(obj, face); if (d) dims = d; }
    if (!dims.largura || !dims.altura) dims = { largura: 0.297, altura: 0.21 };
    const atual = obj && obj[face];
    let env = envelope(opc.envelope || (atual && atual.doc && atual.doc.editor === 'conteudo' ? atual.doc : null), obj);
    if (atual && atual.dataUrl && !(atual.doc && atual.doc.editor === 'conteudo')) { env.modo = 'imagem'; env.imagem.src = atual.dataUrl; }
    if (atual && atual.resolucao) env.folha.resolucao = atual.resolucao;

    const nomeFace = obj ? ((obj.nome || (window.ObjDet && ObjDet.REG && ObjDet.REG[obj.tipo] && ObjDet.REG[obj.tipo].rotulo) || obj.tipo) + (face === 'conteudoVerso' ? ' — verso' : obj.tipo === 'placa-suspensa' ? ' — frente' : '')) : (opc.titulo || 'Documento');
    const fundo = document.createElement('div'); fundo.className = 'ec-fundo';
    const presets = PRESETS.map((p) => `<option value="${p.px}">${esc(p.rotulo)}</option>`).join('');
    fundo.innerHTML = `<div class="ec-jan"><div class="ec-cab"><span class="tt">✏️ ${esc(nomeFace)}</span>
      <div class="abas"><button data-aba="documento">📝 Documento</button><button data-aba="planilha">📊 Planilha</button><button data-aba="placa" title="Desenho (antes 🪧 Placa): células com mesclagem, formas e textos clicando direto na folha">✏️ Desenho</button><button data-aba="imagem">🖼️ Imagem</button></div>
      <span class="esp"></span>
      <label class="ec-fl" title="Tamanho da folha na face: na proporção da face (preenche tudo), no tamanho real da face, ou uma folha A4/A3… presa nela">Folha <select data-k="formato">${FOLHAS.map(([v, r]) => `<option value="${v}">${esc(r)}</option>`).join('')}</select></label>
      <label class="ec-fl2"><select data-k="orientacao"><option value="retrato">Retrato</option><option value="paisagem">Paisagem</option></select></label>
      <label class="ec-fl2" title="Como a folha fica na face"><select data-k="encaixe"><option value="ajustar">Ajustar</option><option value="preencher">Esticar</option><option value="real">Tamanho real</option></select></label>
      <label class="ec-fl2"><select data-k="posicao"><option value="centro">Centro</option><option value="sup-esq">Em cima à esq.</option><option value="sup">Em cima</option><option value="sup-dir">Em cima à dir.</option><option value="inf-esq">Embaixo à esq.</option><option value="inf-dir">Embaixo à dir.</option></select></label>
      <label title="Resolução da folha gravada na textura (largura em pixels; a altura sai da proporção da face)">Resolução <select data-k="resolucao">${presets}</select></label>
      <label title="Mostrar/ocultar a prévia na lateral (vale para Documento, Planilha, Placa e Imagem)"><input type="checkbox" data-k="prevlat"> 👁 Prévia lateral</label>
      <button class="bt sec" data-b="imagem" title="Carregar uma imagem do dispositivo: no Documento, insere; na Placa, vai para a célula selecionada; na aba Imagem, ocupa a face">🖼️ Carregar imagem</button>
      ${(opc.acoes || []).map((a, i) => `<button class="bt sec" data-extra="${i}" title="${esc(a.titulo || a.rotulo)}">${esc(a.rotulo)}</button>`).join('')}
      ${opc.salvar ? '<button class="bt ap" data-b="aplicar" title="Grava a folha numa imagem (textura) na resolução escolhida e aplica na face do objeto">✔ Aplicar no objeto</button>' : ''}
      <button class="bt x" data-b="fechar" title="Fechar o editor">✕</button></div>
      <div class="ec-corpo"><div class="ec-area"></div><div class="ec-lado"><h4>Prévia na face</h4><div class="ec-prev"><span class="ec-inf">…</span></div><div class="ec-inf ec-tam"></div>
        <div class="ec-msg"></div><div class="ec-inf">A face: <b>${esc(String(Math.round(dims.largura * 1000) / 10).replace('.', ','))} × ${esc(String(Math.round(dims.altura * 1000) / 10).replace('.', ','))} cm</b>. A imagem é gravada uma vez; depois a face custa o mesmo que qualquer textura.</div></div></div></div>`;
    document.body.appendChild(fundo);
    ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu'].forEach((ev) => fundo.addEventListener(ev, (e) => e.stopPropagation()));
    const q = (s) => fundo.querySelector(s), area = q('.ec-area');
    const st = { dw: null, sc: null, pl: null, aba: null, prevOn: (() => { try { return localStorage.getItem('ec280_prev') !== '0'; } catch (e) { return true; } })() };
    const msg = (t, ok) => { const m = q('.ec-msg'); m.className = 'ec-msg ' + (ok ? 'ok' : 'err'); m.textContent = t; clearTimeout(msg._t); msg._t = setTimeout(() => { m.className = 'ec-msg'; }, 5000); };

    /* folha da face → página do documento/planilha */
    const paginaFolha = () => { const f = env.folha; if (f.formato === 'face' || f.formato === 'face-real' || f.formato === 'personalizado') return E.paginaDaFolha(f, dims.largura, dims.altura);   /* [274ª] + personalizada */ const F = C.FORMATOS[f.formato] || C.FORMATOS.A4, pais = f.orientacao === 'paisagem'; return { largura: pais ? F.h : F.w, altura: pais ? F.w : F.h }; };
    const sincronizarPagina = () => {
      const p = paginaFolha(); st.pagSync = { largura: p.largura, altura: p.altura }; const _p274 = p, formato = C.FORMATOS[env.folha.formato] ? env.folha.formato : 'personalizado';
      if (st.dw) { const d = st.dw.doc.pagina; if (Math.abs(d.largura - p.largura) > 0.05 || Math.abs(d.altura - p.altura) > 0.05) st.dw.definirPagina({ largura: p.largura, altura: p.altura, formato, orientacao: env.folha.orientacao }); }
      if (env.documento) env.documento.pagina = Object.assign({}, env.documento.pagina, { largura: p.largura, altura: p.altura, formato });
      if (st.sc) Object.assign(st.sc.pagina, { largura: p.largura, altura: p.altura, formato }); if (env.planilha) env.planilha.pagina = Object.assign({}, env.planilha.pagina || {}, { largura: p.largura, altura: p.altura, formato, margens: (env.planilha.pagina && env.planilha.pagina.margens) || { sup: 8, inf: 8, esq: 8, dir: 8 }, fundo: (env.planilha.pagina && env.planilha.pagina.fundo != null) ? env.planilha.pagina.fundo : '#ffffff' });
    };
    /* [274ª] "em 'Documento', mesmo mudando o valor da largura (o padrão é 210), não está mudando ao clicar em 'Aplicar no objeto' e acaba
       voltando ao valor de início": a página do Documento era sempre forçada de volta para a da FOLHA do cabeçalho. Agora, se a página foi
       mudada no próprio Documento (largura/altura/formato), a folha passa a segui-la (formato do mercado ou "Personalizada", encaixe Ajustar). */
    const adotarPaginaDoc = () => {
      if (!st.dw || !st.pagSync) return; const d = st.dw.doc.pagina; if (!(Math.abs(d.largura - st.pagSync.largura) > 0.05 || Math.abs(d.altura - st.pagSync.altura) > 0.05)) return;
      if (C.FORMATOS[d.formato] && d.formato !== 'personalizado') { env.folha.formato = d.formato; env.folha.orientacao = d.largura > d.altura ? 'paisagem' : 'retrato'; }
      else { env.folha.formato = 'personalizado'; env.folha.largura = +(+d.largura).toFixed(1); env.folha.altura = +(+d.altura).toFixed(1); }
      if (!env.folha.encaixe || env.folha.encaixe === 'preencher') env.folha.encaixe = 'ajustar';
      st.pagSync = { largura: d.largura, altura: d.altura }; try { cabFolha(); } catch (e) { /* ignora */ }
    };
    const coletar = () => { adotarPaginaDoc(); if (st.dw) env.documento = st.dw.getDocumento(); if (st.sc) env.planilha = st.sc.getPlanilha(); if (st.pl) env.placa = C.copia(st.pl.placa); sincronizarPagina(); return env; };
    const cabFolha = () => {
      const f = env.folha, docLike = env.modo === 'documento' || env.modo === 'planilha';
      fundo.querySelectorAll('.ec-fl,.ec-fl2').forEach((x) => { x.style.display = docLike ? '' : 'none'; });
      const solta = docLike && !(f.formato === 'face' || f.formato === 'face-real');
      fundo.querySelectorAll('.ec-fl2').forEach((x) => { x.style.display = solta ? '' : 'none'; });
      ['formato', 'orientacao', 'encaixe', 'posicao'].forEach((k) => { q(`[data-k="${k}"]`).value = f[k]; });
      const rs = q('[data-k="resolucao"]'); rs.value = String(f.resolucao); if (rs.value !== String(f.resolucao)) { rs.insertAdjacentHTML('beforeend', `<option value="${f.resolucao}">${f.resolucao} px</option>`); rs.value = String(f.resolucao); }
      const [W, H] = E.tamanhoFolha(f.resolucao, dims.largura / dims.altura); q('.ec-tam').innerHTML = `Folha gravada: <b>${W} × ${H} px</b> (${Math.round(W / (dims.largura * 1000) * 25.4)} ppp na face)`;
    };
    /* prévia (resolução baixa, atrasada) */
    let tPrev = 0, nPrev = 0;
    const previa = () => { clearTimeout(tPrev); tPrev = setTimeout(async () => { const n = ++nPrev; try { coletar(); const R = await new E().gerar(env, { largura: dims.largura, altura: dims.altura, resolucao: 640, formato: 'png' }); if (n !== nPrev || !fundo.isConnected) return; q('.ec-prev').innerHTML = ''; const im = new Image(); im.src = R.dataUrl; q('.ec-prev').appendChild(im); previaObjeto(R.dataUrl, im); } catch (e) { q('.ec-prev').innerHTML = '<span class="ec-inf">Prévia indisponível: ' + esc(e.message) + '</span>'; } }, 500); };

    /* [274ª] prévia NO PRÓPRIO OBJETO: vista de frente do mural/placa com a folha por cima (painel "No mural") e, com o 3D aberto, a face do
       objeto mostra a prévia enquanto se edita (sem gravar; ao fechar sem aplicar, volta ao conteúdo gravado). "👁 Ver no 3D" esconde o editor. */
    let previaAplicada = false;
    const PCt = () => window.PlacasConteudo, eng3d = () => (window.View3D && View3D._engine && View3D._engine._ready ? View3D._engine : null);
    function previaObjeto(url, im) {
      if (!obj || !PCt()) return;
      const desenhar = () => { try { const cv = PCt().vistaFrente(obj, face, im, 300); const box = q('.ec-vista'); if (box) { box.innerHTML = ''; cv.style.maxWidth = '100%'; box.appendChild(cv); } } catch (e) { /* ignora */ } };
      if (im.complete) desenhar(); else im.onload = desenhar;
      const viva = q('[data-k="ao-vivo"]'); if (viva && viva.checked && eng3d()) { try { if (PCt().previaNoObjeto(eng3d(), obj, face, url)) previaAplicada = true; } catch (e) { /* ignora */ } }
    }
    function restaurarObjeto() { if (previaAplicada && eng3d() && PCt()) { try { PCt().aplicarConteudo(eng3d(), obj); } catch (e) { /* ignora */ } } previaAplicada = false; }
    if (obj && window.PlacasConteudo) {
      q('.ec-lado').insertAdjacentHTML('beforeend', '<h4 style="margin-top:10px">No ' + (obj.tipo === 'mural' ? 'mural' : 'objeto') + '</h4><div class="ec-vista ec-prev"></div>'
        + '<label class="ec-inf" style="display:flex;gap:6px;align-items:center;margin-top:4px" title="A face do objeto no 3D mostra a prévia enquanto você edita (só grava com Aplicar)"><input type="checkbox" data-k="ao-vivo" checked> Mostrar no objeto 3D enquanto edito</label>'
        + '<button class="bt sec" data-b="ver3d" style="margin-top:6px" title="Esconde o editor para ver o objeto no 3D com a prévia; o botão Voltar ao editor reabre">👁 Ver no 3D</button>');
      q('[data-k="ao-vivo"]').onchange = (e) => { if (e.target.checked) previa(); else restaurarObjeto(); };
      q('[data-b="ver3d"]').onclick = () => {
        if (!eng3d()) { msg('Abra o "Ver em 3D" para ver o objeto (a vista "No mural" acima mostra como fica).'); return; }
        fundo.style.display = 'none'; const b = document.createElement('button'); b.className = 'ec-voltar'; b.textContent = '✏️ Voltar ao editor';
        b.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483000;padding:8px 14px;border-radius:8px;border:0;background:#2563eb;color:#fff;font:600 14px system-ui;box-shadow:0 4px 16px rgba(0,0,0,.4);cursor:pointer';
        b.onclick = () => { b.remove(); fundo.style.display = ''; }; document.body.appendChild(b);
      };
    }

    function mostrar(aba) {
      coletar(); st.aba = aba; env.modo = aba;
      fundo.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === aba));
      if (st.dw) { st.dw.desmontar(); st.dw = null; } if (st.sc) { st.sc.desmontar(); st.sc = null; } if (st.pl) { st.pl.destruir(); st.pl = null; }
      area.innerHTML = '';
      q('.ec-lado').style.display = st.prevOn ? '' : 'none';   /* [280ª] prévia lateral em TODAS as abas (Placa e Imagem também), liga/desliga no cabeçalho */
      if (aba === 'documento') {
        if (!env.documento) { env.documento = window.DocWriter.novo({ pagina: Object.assign(paginaFolha(), { margens: { sup: 15, inf: 15, esq: 15, dir: 15 } }) }); env.documento.blocos = [{ t: 'h1', alin: 'center', runs: [{ texto: 'Aviso' }] }, { t: 'p', runs: [{ texto: 'Escreva aqui o conteúdo do mural.' }] }]; }
        sincronizarPagina();
        st.dw = new window.DocWriter({ documento: env.documento, onChange: previa, zoom: 1 }); st.dw.montar(area);
      } else if (aba === 'planilha') {
        sincronizarPagina();
        st.sc = new window.SheetCalc({ planilha: env.planilha || { pagina: Object.assign({ margens: { sup: 8, inf: 8, esq: 8, dir: 8 }, fundo: '#ffffff' }, paginaFolha()), celulas: { A1: 'Item', B1: 'Qtd', C1: 'Valor', A2: 'Exemplo', B2: '1', C2: '10', A3: 'Total', C3: '=SOMA(C2:C2)' }, estilos: { A1: { b: true, fundo: '#dbe6f6' }, B1: { b: true, fundo: '#dbe6f6' }, C1: { b: true, fundo: '#dbe6f6' }, A3: { b: true } } }, onChange: previa, linhas: 60, colunas: 14 });
        st.sc.montar(area);
      } else if (aba === 'placa') st.pl = editorPlaca(area, env, dims, previa, msg);
      else editorImagem(area, env, previa, msg);
      cabFolha(); previa();
    }
    fundo.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { if (b.dataset.aba !== st.aba) mostrar(b.dataset.aba); }; });
    ['formato', 'orientacao', 'encaixe', 'posicao'].forEach((k) => { q(`[data-k="${k}"]`).onchange = (e) => { env.folha[k] = e.target.value; if (k === 'formato' || k === 'orientacao') sincronizarPagina(); cabFolha(); previa(); }; });
    q('[data-k="resolucao"]').onchange = (e) => { env.folha.resolucao = +e.target.value; cabFolha(); };
    q('[data-b="fechar"]').onclick = () => fechar();
    { const pl = q('[data-k="prevlat"]'); pl.checked = st.prevOn; pl.onchange = () => { st.prevOn = pl.checked; try { localStorage.setItem('ec280_prev', st.prevOn ? '1' : '0'); } catch (e) { /* ignora */ } q('.ec-lado').style.display = st.prevOn ? '' : 'none'; if (st.prevOn) previa(); }; }
    q('[data-b="imagem"]').onclick = async () => {
      const f = await C.escolherArquivo('image/*'); if (!f) return; let url;
      try { url = await C.imagemParaDataURL(f, 2048); } catch (e) { msg('Imagem inválida.'); return; }
      if (st.aba === 'documento' && st.dw) { const im = await C.carregarImagem(url), p = st.dw.doc.pagina, lg = p.largura - p.margens.esq - p.margens.dir; st.dw.adicionarImagem(url, Math.min(lg, im ? lg : 80), 'center'); msg('Imagem inserida no documento.', true); }
      else if (st.aba === 'placa' && st.pl) st.pl.imagemNaCelula(url);
      else { env.imagem.src = url; if (st.aba !== 'imagem') mostrar('imagem'); else mostrar('imagem'); msg('Imagem carregada: ocupa a face inteira.', true); }
      previa();
    };
    (opc.acoes || []).forEach((a, i) => { const b = q(`[data-extra="${i}"]`); if (b) b.onclick = async () => { coletar(); try { await a.fn(C.copia(env), (res) => gerar(env, dims.largura, dims.altura, res), { msg, fechar }); } catch (e) { msg(e.message || String(e)); } }; });
    const aplicar = async () => {
      coletar(); const bt = q('[data-b="aplicar"]'); bt.disabled = true; bt.textContent = '⏳ Gravando…';
      try {
        const R = await gerar(env, dims.largura, dims.altura, env.folha.resolucao);
        const conteudo = { dataUrl: R.dataUrl, resolucao: R.largura, doc: C.copia(env), px: [R.largura, R.altura] };
        opc.salvar(conteudo); previaAplicada = false;
        try { const eng = window.View3D && View3D._engine; if (eng && obj && window.PlacasConteudo) PlacasConteudo.aplicarConteudo(eng, obj); } catch (e) { /* ignora */ }
        msg('Aplicado: ' + R.largura + ' × ' + R.altura + ' px (' + C.kb(C.bytesDataURL(R.dataUrl)) + ').', true);
        if (typeof opc.aoAplicar === 'function') opc.aoAplicar(conteudo);
      } catch (e) { msg('Erro ao gravar: ' + (e.message || e)); console.warn(e); }
      bt.disabled = false; bt.textContent = '✔ Aplicar no objeto';
    };
    if (opc.salvar) q('[data-b="aplicar"]').onclick = aplicar;
    function fechar() { restaurarObjeto(); try { document.querySelectorAll('.ec-voltar').forEach((b) => b.remove()); } catch (e) { /* ignora */ } coletar(); if (st.dw) st.dw.desmontar(); if (st.sc) st.sc.desmontar(); if (st.pl) st.pl.destruir(); fundo.remove(); if (aberta && aberta.fundo === fundo) aberta = null; if (typeof opc.aoFechar === 'function') try { opc.aoFechar(C.copia(env)); } catch (e) { /* ignora */ } }
    aberta = { fundo, fechar, env: () => coletar(), aplicar, mostrar, estado: st, dims };
    /* [314ª] "todos os programas de escritório devem poder ser exportados fazendo parte do app ou individualmente [...] a suíte de programas
       pode ser feita com qualquer agrupamento deles": só as abas (programas) desta versão aparecem — opc.abas ou window.ESCRITORIO_PROGRAMAS
       (gravado pelo 📦 Exportar versão do app); opc.modo escolhe a aba de entrada. */
    { const TODAS = ['documento', 'planilha', 'placa', 'imagem'], lista = Array.isArray(opc.abas) ? opc.abas : (Array.isArray(window.ESCRITORIO_PROGRAMAS) ? window.ESCRITORIO_PROGRAMAS : null), ok = lista ? TODAS.filter((a) => lista.indexOf(a) >= 0) : null;
      if (ok && ok.length) { fundo.querySelectorAll('[data-aba]').forEach((b) => { if (ok.indexOf(b.dataset.aba) < 0) b.style.display = 'none'; }); if (ok.indexOf(env.modo) < 0) env.modo = ok[0]; }
      /* [350ª] "devem ser apps separados: 'Documento', 'Planilha' e o [...] 'Placa' [...] equivalente ao Draw": com um programa só, a janela é
         dele (sem as abas dos outros) e a folha/face do cabeçalho some quando não há objeto */
      if (ok && ok.length === 1) { const ab = fundo.querySelector('.ec-cab .abas'); if (ab) ab.style.display = 'none'; fundo.classList.add('ec-app350'); }
      if (opc.modo && (!ok || ok.indexOf(opc.modo) >= 0)) env.modo = opc.modo; }
    mostrar(env.modo === 'planilha' || env.modo === 'placa' || env.modo === 'imagem' ? env.modo : 'documento');
    return aberta;
  }

  // ═══════════════════════════════ ABA IMAGEM ═══════════════════════════════
  function editorImagem(area, env, previa, msg) {
    const im = env.imagem; const d = document.createElement('div'); d.className = 'ec-img ec-pl-props'; d.style.width = 'auto';
    d.innerHTML = `<p style="margin:0">A imagem ocupa a face inteira. Use <b>🖼️ Carregar imagem</b> no alto para escolher um arquivo do dispositivo.</p>
      <div class="lin"><span>Ajuste</span><select data-k="ajuste"><option value="conter">Conter (sem cortar)</option><option value="cobrir">Cobrir (corta as sobras)</option><option value="esticar">Esticar</option></select></div>
      <div class="lin"><span>Fundo</span><input type="color" data-k="fundo" value="${esc(C.corHex(im.fundo, '#ffffff') || '#ffffff')}"><button type="button" data-k="semfundo">Transparente</button></div>
      <div style="max-width:100%;max-height:60vh;overflow:auto">${im.src ? `<img src="${esc(im.src)}" style="max-width:100%;max-height:58vh">` : '<i>Nenhuma imagem carregada.</i>'}</div>`;
    area.appendChild(d); d.querySelector('[data-k="ajuste"]').value = im.ajuste || 'conter';
    d.querySelector('[data-k="ajuste"]').onchange = (e) => { im.ajuste = e.target.value; previa(); };
    d.querySelector('[data-k="fundo"]').onchange = (e) => { im.fundo = e.target.value; previa(); };
    d.querySelector('[data-k="semfundo"]').onclick = () => { im.fundo = ''; previa(); msg('Fundo transparente (no mural, o revestimento aparece por trás).', true); };
  }

  // ═══════════════════════════════ ABA PLACA ═══════════════════════════════
  function editorPlaca(area, env, dims, previa, msg) {
    const S = { placa: env.placa, sel: '0.0', formaSel: null, desf: [], ref: [], ferr: 'sel', multi: new Set(), ed: null };
    const raiz = document.createElement('div'); raiz.className = 'ec-pl';
    raiz.innerHTML = `<div class="ec-pl-centro"><div class="ec-pl-bar">
        <select data-b="modelo" title="Trocar a placa inteira por um modelo"><option value="">📋 Modelos…</option>${Object.keys(MODELOS).map((k) => `<option value="${k}">${esc(MODELOS[k].rotulo)}</option>`).join('')}</select>
        <button data-b="desf" title="Desfazer (Ctrl+Z)">↶</button><button data-b="ref" title="Refazer (Ctrl+Y)">↷</button>
        <span style="width:8px"></span><b style="font-size:11px;color:#5b6474">Linha</b><button data-b="linAcima" title="Nova linha acima">+ ↑</button><button data-b="linAbaixo" title="Nova linha abaixo">+ ↓</button><button data-b="linExc" title="Excluir a linha">−</button>
        <b style="font-size:11px;color:#5b6474">Célula</b><button data-b="celEsq" title="Nova célula à esquerda">+ ←</button><button data-b="celDir" title="Nova célula à direita">+ →</button><button data-b="celExc" title="Excluir a célula">−</button><button data-b="dividir" title="Dividir a célula em linhas × colunas (sub-células)">⊞ Dividir em</button><input type="number" data-dv="l" value="2" min="1" max="30" style="width:42px" title="Linhas"> × <input type="number" data-dv="c" value="3" min="1" max="30" style="width:42px" title="Colunas"><button data-b="pai" title="Selecionar a célula que contém esta (nível acima)">⤴ Nível acima</button>
        <select data-b="forma" title="Forma livre por cima da placa"><option value="">◇ Forma…</option>${Object.keys(C.FORMAS).filter((k) => k !== 'imagem').map((k) => `<option value="${k}">${C.FORMAS[k].icone} ${esc(C.FORMAS[k].rotulo)}</option>`).join('')}</select>
      </div><div class="ec-pl-ferr" title="Ferramentas de desenho: escolha e clique (ou arraste) na folha">
        <button data-t="sel" class="on" title="Selecionar e mover (Esc)">➤</button><button data-t="texto" title="Caixa de texto: clique onde quer escrever (T)">𝐓</button>
        <button data-t="retangulo" title="Retângulo (R): arraste na folha">▭</button><button data-t="arredondado" title="Retângulo arredondado">▢</button><button data-t="elipse" title="Círculo / elipse (O)">◯</button><button data-t="triangulo" title="Triângulo">△</button>
        <button data-t="linha" title="Linha (L): arraste do início ao fim">╱</button><button data-t="seta" title="Seta (bloco)">➡</button><button data-t="setaLinha" title="Seta de traço">→</button><button data-t="setaDupla" title="Seta dupla">⬌</button><button data-t="estrela" title="Estrela">☆</button><button data-t="imagem" title="Imagem: escolha o arquivo e clique onde ela vai">🖼</button>
        <span class="sep"></span><button data-fm="negrito" title="Negrito (Ctrl+B) — no texto selecionado ou na forma/célula selecionada"><b>N</b></button><button data-fm="italico" title="Itálico (Ctrl+I)"><i>I</i></button><button data-fm="sublinhado" title="Sublinhado (Ctrl+U)"><u>S</u></button>
        <input type="color" data-fm="cor" value="#111111" title="Cor do texto (seleção, forma ou célula)"><button data-fm="maior" title="Aumentar o texto">A+</button><button data-fm="menor" title="Diminuir o texto">A−</button>
        <input type="color" data-fm="preench" value="#2f6fd6" title="Cor de preenchimento da forma / fundo da célula">
        <span class="sep"></span><button data-mg="h" title="Mesclar: Shift+clique escolhe as células da mesma linha; sem escolha, junta com a da direita">⊞→ Mesclar</button><button data-mg="v" title="Mesclar com a célula de baixo (as duas linhas precisam ter as mesmas colunas)">⊞↓</button>
        <span class="sep"></span><button data-ord="frente" title="Trazer a forma para a frente">⬆</button><button data-ord="tras" title="Enviar a forma para trás">⬇</button><button data-ord="dup" title="Duplicar a forma (Ctrl+D)">⧉</button><button data-ord="exc" title="Excluir a forma (Del)">🗑</button>
      </div><div class="ec-pl-tela"><canvas></canvas></div></div><div class="ec-pl-props"></div>`;
    area.appendChild(raiz);
    const cv = raiz.querySelector('canvas'), tela = raiz.querySelector('.ec-pl-tela'), props = raiz.querySelector('.ec-pl-props');
    const eng = new E(); let geo = { w: 1, h: 1, k: 1 }, desenhando = 0;
    const snap = () => { S.desf.push(JSON.stringify(S.placa)); if (S.desf.length > 120) S.desf.shift(); S.ref.length = 0; };
    const celSel = () => E.celulaPorCaminho(S.placa, S.sel);
    const nivel = (cam) => { const p = String(cam).split('/'); const ult = p.pop().split('.').map(Number); let pl = S.placa; p.forEach((s) => { const [li, ci] = s.split('.').map(Number); pl = pl.linhas[li].celulas[ci].sub; }); return { pl, li: ult[0], ci: ult[1], pre: p.join('/') }; };
    async function desenhar() {
      const n = ++desenhando; const r = tela.getBoundingClientRect(), maxW = Math.max(200, r.width - 30), maxH = Math.max(150, r.height - 30), prop = dims.largura / dims.altura;
      let w = maxW, h = w / prop; if (h > maxH) { h = maxH; w = h * prop; }
      const dpr = Math.min(2, window.devicePixelRatio || 1); const W = Math.round(w * dpr), H = Math.round(h * dpr);
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      await E.desenharPlaca(off.getContext('2d'), S.placa, 0, 0, W, H, { selecionada: S.formaSel == null ? S.sel : null, formaSel: S.formaSel });
      if (n !== desenhando) return; cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.getContext('2d').drawImage(off, 0, 0);
      geo = { w: W, h: H, k: dpr }; _ultimo = off;
      extras350(cv.getContext('2d'));
    }
    /* [350ª] alças de redimensionar da forma selecionada, células escolhidas para mesclar e o retângulo da forma sendo criada */
    function extras350(g) {
      const k = geo.w / 1000;
      if (S.multi.size) { const L = E.layoutPlacaProfundo(S.placa, 0, 0, geo.w, geo.h); g.save(); g.fillStyle = 'rgba(37,99,235,.18)'; g.strokeStyle = '#2563eb'; g.lineWidth = 2; L.forEach((R) => { if (S.multi.has(R.caminho)) { g.fillRect(R.x, R.y, R.w, R.h); g.strokeRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2); } }); g.restore(); }
      if (S.criando) { const c = S.criando; g.save(); g.strokeStyle = '#2563eb'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeRect(Math.min(c.x0, c.x1), Math.min(c.y0, c.y1), Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0)); g.restore(); }
      const f = S.formaSel != null && (S.placa.formas || [])[S.formaSel]; if (!f || S.ed) return;
      alcas(f).forEach((a) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#2563eb'; g.lineWidth = 1.5; g.fillRect(a.x - 5, a.y - 5, 10, 10); g.strokeRect(a.x - 5, a.y - 5, 10, 10); });
      void k;
    }
    const alcas = (f) => { const k = geo.w / 1000, x0 = f.x * k, y0 = f.y * k, x1 = (f.x + f.w) * k, y1 = (f.y + Math.max(f.h, 0.01)) * k, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2; return [['nw', x0, y0], ['n', xm, y0], ['ne', x1, y0], ['e', x1, ym], ['se', x1, y1], ['s', xm, y1], ['sw', x0, y1], ['w', x0, ym]].map(([id, x, y]) => ({ id, x, y })); };
    const mudou = (semSnap) => { if (!semSnap) snap(); env.placa = S.placa; desenhar(); previa(); };
    const pontoPlaca = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * geo.w, y: (e.clientY - r.top) / r.height * geo.h }; };
    const formaEm = (p) => { const k = geo.w / 1000, F = S.placa.formas || []; for (let i = F.length - 1; i >= 0; i--) { const f = F[i], cx = (f.x + f.w / 2) * k, cy = (f.y + f.h / 2) * k, a = -C.num(f.rot, 0) * Math.PI / 180, dx = p.x - cx, dy = p.y - cy, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(lx) <= f.w * k / 2 + 4 && Math.abs(ly) <= Math.max(f.h * k, 8) / 2 + 4) return i; } return null; };
    cv.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; if (S.ed) fecharEd(true);
      const p = pontoPlaca(e);
      /* [350ª] ferramenta de criar: clique (tamanho padrão) ou arraste (o retângulo da forma) */
      if (S.ferr !== 'sel') { criar(e, p); return; }
      /* alça da forma selecionada: redimensiona */
      const fs = S.formaSel != null && (S.placa.formas || [])[S.formaSel];
      if (fs) { const a = alcas(fs).find((h) => Math.abs(h.x - p.x) <= 8 && Math.abs(h.y - p.y) <= 8); if (a) { redimensionar(fs, a.id, p); return; } }
      const fi = formaEm(p);
      if (fi != null) {
        S.formaSel = fi; const f = S.placa.formas[fi], x0 = f.x, y0 = f.y, k = geo.w / 1000, p0 = p; let mov = false;
        const mv = (ev) => { const q2 = pontoPlaca(ev); if (!mov) { snap(); mov = true; } f.x = +(x0 + (q2.x - p0.x) / k).toFixed(1); f.y = +(y0 + (q2.y - p0.y) / k).toFixed(1); desenhar(); };
        const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (mov) { previa(); } painel(); };
        addEventListener('mousemove', mv); addEventListener('mouseup', up); painel(); desenhar(); return;
      }
      const cels = E.layoutPlacaProfundo(S.placa, 0, 0, geo.w, geo.h).filter((R) => p.x >= R.x && p.x <= R.x + R.w && p.y >= R.y && p.y <= R.y + R.h);
      if (!cels.length) return; cels.sort((a, b) => b.prof - a.prof);
      /* clicar de novo na mesma célula de uma grade: alterna entre a sub-célula e a célula de fora */
      let alvo = cels[0]; if (e.altKey && cels[1]) alvo = cels[1];
      /* [350ª] Shift+clique: junta células para mesclar */
      if (e.shiftKey) { if (!S.multi.size && S.sel) S.multi.add(S.sel); if (S.multi.has(alvo.caminho)) S.multi.delete(alvo.caminho); else S.multi.add(alvo.caminho); S.sel = alvo.caminho; S.formaSel = null; painel(); desenhar(); return; }
      S.multi.clear(); S.sel = alvo.caminho; S.formaSel = null; painel(); desenhar();
    });
    /* [350ª] "deve ser possível clicar direto onde se quer inserir um texto ou forma e editar ali mesmo": duplo clique numa forma ou numa
       célula de texto abre a edição NA FOLHA (selecione um trecho e use N / I / S / cor / A+ A−) */
    cv.addEventListener('dblclick', (e) => {
      const p = pontoPlaca(e), fi = formaEm(p);
      if (fi != null) { S.formaSel = fi; editarForma(S.placa.formas[fi]); return; }
      const c = celSel(); if (c && (!c.tipo || c.tipo === 'texto' || (c.tipo === 'seta' && c.textoComSeta))) editarCelula(c); else { const i = props.querySelector('.tl input[type=text]'); if (i) { i.focus(); i.select(); } }
    });
    function criar(e, p) {
      const t = S.ferr, k = geo.w / 1000; S.criando = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      const mv = (ev) => { const q2 = pontoPlaca(ev); S.criando.x1 = q2.x; S.criando.y1 = q2.y; desenharRapido(); };
      const up = async () => {
        removeEventListener('mousemove', mv); removeEventListener('mouseup', up); const c = S.criando; S.criando = null;
        const arrastou = Math.abs(c.x1 - c.x0) > 6 || Math.abs(c.y1 - c.y0) > 6, tr = C.ehTraco(t) || t === 'linha';
        let x = Math.min(c.x0, c.x1) / k, y = Math.min(c.y0, c.y1) / k, w = Math.abs(c.x1 - c.x0) / k, h = Math.abs(c.y1 - c.y0) / k;
        if (!arrastou) { w = t === 'texto' ? 260 : t === 'linha' || t === 'setaLinha' ? 200 : 120; h = t === 'texto' ? 70 : t === 'linha' ? 0.01 : t.indexOf('seta') === 0 ? 60 : 100; x = c.x0 / k - (t === 'texto' ? 6 : w / 2); y = c.y0 / k - (t === 'texto' ? h / 2 : h / 2); }
        if (t === 'linha' && arrastou) { x = Math.min(c.x0, c.x1) / k; y = Math.min(c.y0, c.y1) / k; h = Math.max(0.01, h); }
        let src = '';
        if (t === 'imagem') { const fl = await C.escolherArquivo('image/*'); if (!fl) { voltarSel(); desenhar(); return; } try { src = await C.imagemParaDataURL(fl, 2048); } catch (er) { msg('Imagem inválida.'); voltarSel(); return; } if (!arrastou) { const im = await C.carregarImagem(src); if (im && im.naturalWidth) h = w * im.naturalHeight / im.naturalWidth * 2; w *= 2; } }
        snap(); S.placa.formas = S.placa.formas || [];
        const corTxt = C.luminancia(S.placa.fundo || '#ffffff') < 0.5 ? '#ffffff' : '#111111';
        const f = C.novaForma(t, +x.toFixed(1), +y.toFixed(1), { w: +Math.max(4, w).toFixed(1), h: +Math.max(t === 'linha' ? 0.01 : 4, h).toFixed(1), esp: t === 'setaLinha' ? 12 : tr ? 6 : 3, textoTam: 40, preench: tr || t === 'texto' || t === 'imagem' ? '' : (S.corPre || '#2f6fd6'), contorno: tr ? (S.corPre || '#2f6fd6') : '', textoCor: t === 'texto' ? corTxt : '#ffffff', src });
        if (t === 'linha' && arrastou) f.inverter = (c.x1 - c.x0) * (c.y1 - c.y0) < 0;
        if (t === 'texto') f.texto = '';
        S.placa.formas.push(f); S.formaSel = S.placa.formas.length - 1; S.multi.clear(); if (!e.shiftKey) voltarSel(); painel(); mudou(true);
        if (t === 'texto') setTimeout(() => editarForma(f, true), 60);
      };
      addEventListener('mousemove', mv); addEventListener('mouseup', up);
    }
    /* redesenho só das sobreposições (arrastar alça / criar) sem refazer a placa inteira a cada movimento */
    let _ultimo = null;
    function desenharRapido() { const g = cv.getContext('2d'); if (!_ultimo || _ultimo.width !== cv.width) { desenhar(); return; } g.clearRect(0, 0, cv.width, cv.height); g.drawImage(_ultimo, 0, 0); extras350(g); }
    function voltarSel() { S.ferr = 'sel'; raiz.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === 'sel')); tela.classList.remove('cruz', 'texto'); }
    function redimensionar(f, id, p0) {
      const k = geo.w / 1000, o = { x: f.x, y: f.y, w: f.w, h: f.h }; let mov = false;
      const mv = (ev) => { const q2 = pontoPlaca(ev), dx = (q2.x - p0.x) / k, dy = (q2.y - p0.y) / k; if (!mov) { snap(); mov = true; }
        let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h; if (/w/.test(id)) x0 += dx; if (/e/.test(id)) x1 += dx; if (/n/.test(id)) y0 += dy; if (/s/.test(id)) y1 += dy;
        if (ev.shiftKey && o.h > 0.02) { const r = o.w / o.h; if (Math.abs(x1 - x0) / r > Math.abs(y1 - y0)) { const hh = Math.abs(x1 - x0) / r; if (/n/.test(id)) y0 = y1 - hh; else y1 = y0 + hh; } else { const ww = Math.abs(y1 - y0) * r; if (/w/.test(id)) x0 = x1 - ww; else x1 = x0 + ww; } }
        f.x = +Math.min(x0, x1).toFixed(1); f.y = +Math.min(y0, y1).toFixed(1); f.w = +Math.max(2, Math.abs(x1 - x0)).toFixed(1); f.h = +Math.max(f.tipo === 'linha' ? 0.01 : 2, Math.abs(y1 - y0)).toFixed(1); desenhar(); };
      const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (mov) { previa(); painel(); } };
      addEventListener('mousemove', mv); addEventListener('mouseup', up);
    }
    /* edição na folha — forma: textarea sobre a forma (texto dela, na cor e no tamanho reais) */
    function editarForma(f, nova) {
      fecharEd(true); const k = geo.w / 1000 / geo.k, r = cv.getBoundingClientRect(), tr = tela.getBoundingClientRect();
      const ta = document.createElement('textarea'); ta.className = 'ec-ed350'; ta.value = f.texto || ''; ta.spellcheck = false;
      Object.assign(ta.style, { left: (r.left - tr.left + tela.scrollLeft + f.x * k) + 'px', top: (r.top - tr.top + tela.scrollTop + f.y * k) + 'px', width: Math.max(60, f.w * k) + 'px', height: Math.max(24, Math.max(f.h, 10) * k) + 'px', color: f.textoCor || '#111', fontSize: Math.max(8, C.num(f.textoTam, 40) * k) + 'px', fontWeight: f.textoNegrito ? '700' : '400', fontStyle: f.textoItalico ? 'italic' : 'normal', textAlign: f.textoAlin || (f.tipo === 'texto' ? 'left' : 'center'), fontFamily: C.pilhaFonte ? C.pilhaFonte(f.textoFonte || S.placa.fonte) : 'Arial' });
      tela.appendChild(ta); const antes = JSON.stringify(S.placa); let mexeu = false;
      ta.addEventListener('input', () => { if (!mexeu) { S.desf.push(antes); mexeu = true; } f.texto = ta.value; previa(); });
      ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); fecharEd(true); } else if (e.key === 'Enter' && !e.shiftKey && f.tipo === 'texto' && !/\n/.test(ta.value)) { /* Enter quebra a linha; Ctrl+Enter conclui */ } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharEd(true); } const kk = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (kk === 'b' || kk === 'i' || kk === 'u')) { e.preventDefault(); formatar(kk === 'b' ? 'negrito' : kk === 'i' ? 'italico' : 'sublinhado'); } });
      S.ed = { tipo: 'forma', el: ta, f, nova, fim: () => { f.texto = ta.value; if (nova && !String(f.texto).trim()) { const i = S.placa.formas.indexOf(f); if (i >= 0) S.placa.formas.splice(i, 1); S.formaSel = null; } } };
      desenhar(); setTimeout(() => { ta.focus(); ta.select(); }, 0);
    }
    /* célula: área editável com uma linha por <div>, cada uma com o estilo da linha (seleção + N / I / S / cor / A± vale nas linhas tocadas) */
    function editarCelula(c) {
      fecharEd(true); const L = E.layoutPlacaProfundo(S.placa, 0, 0, geo.w, geo.h).find((R) => R.caminho === S.sel); if (!L) return;
      const dk = geo.k, r = cv.getBoundingClientRect(), tr = tela.getBoundingClientRect(), d = document.createElement('div'); d.className = 'ec-ed350'; d.contentEditable = 'true'; d.spellcheck = false;
      const al = c.alinH || 'left', pad = L.h * C.num(c.margem, 8) / 100 / dk;
      Object.assign(d.style, { left: (r.left - tr.left + tela.scrollLeft + L.x / dk) + 'px', top: (r.top - tr.top + tela.scrollTop + L.y / dk) + 'px', width: L.w / dk + 'px', height: L.h / dk + 'px', padding: pad + 'px', textAlign: al, background: c.fundo || S.placa.fundo || '#fff', display: 'flex', flexDirection: 'column', justifyContent: c.alinV === 'top' ? 'flex-start' : c.alinV === 'bottom' ? 'flex-end' : 'center', fontFamily: C.pilhaFonte ? C.pilhaFonte(c.fonte || S.placa.fonte) : 'Arial' });
      const linha = (l) => { const px = L.h / dk * C.num(l.tam, 25) / 100; return `<div data-tam="${C.num(l.tam, 25)}" data-cor="${esc(l.cor || '#ffffff')}" data-n="${l.negrito ? 1 : 0}" data-i="${l.italico ? 1 : 0}" data-s="${l.sublinhado ? 1 : 0}"${l.ajuste ? ` data-aj="${esc(l.ajuste)}"` : ''}${l.fonte ? ` data-f="${esc(l.fonte)}"` : ''} style="font-size:${px.toFixed(1)}px;color:${esc(l.cor || '#ffffff')};font-weight:${l.negrito ? 700 : 400};font-style:${l.italico ? 'italic' : 'normal'};text-decoration:${l.sublinhado ? 'underline' : 'none'}">${Array.isArray(l.trechos) && l.trechos.length && l.trechos.map((r) => r.t).join('') === String(l.texto) ? l.trechos.map((r) => `<span style="${r.n != null ? 'font-weight:' + (r.n ? 700 : 400) + ';' : ''}${r.i != null ? 'font-style:' + (r.i ? 'italic' : 'normal') + ';' : ''}${r.s != null ? 'text-decoration:' + (r.s ? 'underline' : 'none') + ';' : ''}${r.cor ? 'color:' + esc(r.cor) : ''}">${esc(r.t)}</span>`).join('') : (esc(l.texto) || '<br>')}</div>`; };   /* [351ª] trechos */
      d.innerHTML = (c.linhas && c.linhas.length ? c.linhas : [L0(c)]).map(linha).join('');
      tela.appendChild(d); const antes = JSON.stringify(S.placa);
      d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); fecharEd(true); } const kk = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (kk === 'b' || kk === 'i' || kk === 'u')) { e.preventDefault(); formatar(kk === 'b' ? 'negrito' : kk === 'i' ? 'italico' : 'sublinhado'); } });
      d.addEventListener('input', () => { S.ed.mexeu = true; });
      S.ed = { tipo: 'celula', el: d, c, antes, fim: () => { const nov = lerLinhas(d); if (JSON.stringify(nov) !== JSON.stringify(c.linhas || [])) { S.desf.push(antes); c.linhas = nov; } } };
      desenhar(); setTimeout(() => { d.focus(); try { const sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(d); sel.removeAllRanges(); sel.addRange(rg); } catch (er) { /* ignora */ } }, 0);
    }
    const L0 = (c) => L('Texto', 25, C.luminancia(c.fundo || S.placa.fundo || '#fff') < 0.5 ? '#ffffff' : '#111111');
    function lerLinhas(d) {
      const out = []; const vai = (n, herd) => {
        if (n.nodeType === 3) { if (n.textContent) out.push(Object.assign({}, herd, { texto: n.textContent })); return; }
        if (n.nodeName === 'BR') return; const ds = n.dataset || {};
        const st = Object.assign({}, herd, ds.tam != null ? { tam: +ds.tam || 25, cor: ds.cor, negrito: ds.n === '1', italico: ds.i === '1', sublinhado: ds.s === '1' } : {}, ds.aj ? { ajuste: ds.aj } : {}, ds.f ? { fonte: ds.f } : {});
        const filhosBloco = [...n.childNodes].some((x) => x.nodeName === 'DIV' || x.nodeName === 'P');
        if (filhosBloco) { n.childNodes.forEach((x) => vai(x, st)); return; }
        const lin = Object.assign({}, st, { texto: (n.innerText != null ? n.innerText : n.textContent).replace(/\n/g, '') }), tr = trechosDe(n, st);
        if (tr) { if (tr.length === 1) { const r = tr[0]; Object.assign(lin, { negrito: r.n, italico: r.i, sublinhado: r.s, cor: r.cor }); } else { lin.trechos = tr; lin.texto = tr.map((r) => r.t).join(''); } }
        out.push(lin);
      };
      const h0 = { tam: 25, cor: '#ffffff', negrito: false, italico: false, sublinhado: false };
      d.childNodes.forEach((x) => vai(x, h0));
      return out.map((l) => { const r = L(l.texto, l.tam, l.cor); ['negrito', 'italico', 'sublinhado'].forEach((k) => { if (l[k]) r[k] = true; }); if (l.ajuste) r.ajuste = l.ajuste; if (l.fonte) r.fonte = l.fonte; if (l.trechos) r.trechos = l.trechos; return r; });
    }
    /* [351ª] limitação da 350ª "negrito/itálico/cor só por LINHA": lê o formato de cada pedaço de texto da linha (o que o navegador mostra:
       peso, itálico, sublinhado e cor calculados) — devolve null se a linha inteira tem o formato da linha; senão os trechos
       [{ t, n, i, s, cor }] (iguais vizinhos juntos) */
    function trechosDe(div, st) {
      if (!div.isConnected) return null; const hex = (cs) => { const m = String(cs).match(/\d+(\.\d+)?/g); return m ? '#' + m.slice(0, 3).map((x) => (+x | 0).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
      const L2 = [], w = document.createTreeWalker(div, NodeFilter.SHOW_TEXT); let tn;
      while ((tn = w.nextNode())) {
        if (!tn.textContent) continue; const el = tn.parentElement, cs = getComputedStyle(el); let sub = false;
        for (let a = el; a && a !== div.parentNode; a = a.parentElement) { if (a.nodeName === 'U' || /underline/.test(getComputedStyle(a).textDecorationLine || '')) { sub = true; break; } if (a === div) break; }
        const r = { t: tn.textContent.replace(/\n/g, ''), n: (parseInt(cs.fontWeight, 10) || 400) >= 600, i: cs.fontStyle === 'italic', s: sub, cor: hex(cs.color) };
        const u = L2[L2.length - 1]; if (u && u.n === r.n && u.i === r.i && u.s === r.s && u.cor === r.cor) u.t += r.t; else L2.push(r);
      }
      if (!L2.length) return null;
      const cor0 = String(st.cor || '#ffffff').toLowerCase(), igual = (r) => r.n === !!st.negrito && r.i === !!st.italico && r.s === !!st.sublinhado && r.cor === cor0;
      if (L2.length === 1 && igual(L2[0])) return null;
      return L2.map((r) => { const o = { t: r.t }; o.n = r.n; o.i = r.i; o.s = r.s; o.cor = r.cor; return o; });
    }
    /* [352ª] formato num TRECHO selecionado, SEM o document.execCommand (obsoleto). Pedido literal: "Sobre o formato por trecho usa um recurso
       que os navegadores marcam como obsoleto [...] Implemente o recurso equivalente com recursos do navegador que não são obsoletos."
       Como faz (Selection + Range + DOM, padrões vivos): corta os nós de texto nas bordas da seleção (Text.splitText), põe cada pedaço num
       <span> próprio, sempre direto dentro da linha (os spans não se aninham: um span com vizinhos é dividido em 3), e muda o estilo do span.
       Ligar/desligar: se TODO o trecho já tem o formato, tira; senão, põe. Sublinhado da linha inteira é passado para os spans antes (um
       sublinhado de um elemento pai não pode ser "desligado" num filho). lerLinhas lê o estilo calculado e guarda os trechos. */
    function formatarTrecho(ed, k, v) {
      if (['negrito', 'italico', 'sublinhado', 'cor'].indexOf(k) < 0) return false;
      const sel = getSelection(); let rg = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if ((!rg || !ed.el.contains(rg.commonAncestorContainer)) && ed.rg) rg = ed.rg;
      if (!rg || rg.collapsed || !ed.el.contains(rg.commonAncestorContainer)) return false;
      const raiz = ed.el, linhaDe = (n) => { while (n && n.parentNode !== raiz) n = n.parentNode; return n; };
      /* 1) os nós de texto da seleção, cortados nas bordas */
      const sc = rg.startContainer, so = rg.startOffset, ec = rg.endContainer, eo = rg.endOffset, alvos = [];
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); const todos = []; let tn; while ((tn = w.nextNode())) todos.push(tn);
      todos.forEach((t) => {
        if (!t.textContent || !rg.intersectsNode(t)) return;
        let ini = t === sc ? so : 0, fim = t === ec ? eo : t.length; if (ini >= fim) return;
        let a = t; if (fim < a.length) a.splitText(fim); if (ini > 0) a = a.splitText(ini); alvos.push(a);
      });
      if (!alvos.length) return false;
      const sublinhado = (t) => { for (let a = t.parentElement; a && a !== raiz; a = a.parentElement) { if (a.nodeName === 'U' || /underline/.test(getComputedStyle(a).textDecorationLine || '')) return true; } return false; };
      const tem = (t) => { const cs = getComputedStyle(t.parentElement); return k === 'negrito' ? (parseInt(cs.fontWeight, 10) || 400) >= 600 : k === 'italico' ? cs.fontStyle === 'italic' : sublinhado(t); };
      const ligar = k === 'cor' ? null : !alvos.every(tem);
      /* 2) sublinhado vindo da linha: passa para os spans (senão não dá para tirar de um pedaço) */
      if (k === 'sublinhado') new Set(alvos.map(linhaDe)).forEach((L) => { if (!L || !/underline/.test(L.style.textDecoration || getComputedStyle(L).textDecorationLine || '')) return;
        L.style.textDecoration = 'none'; if (L.dataset) L.dataset.s = '0';
        [...L.childNodes].forEach((n) => { if (n.nodeType === 3) { if (!n.textContent) return; const sp = document.createElement('span'); sp.style.textDecoration = 'underline'; L.insertBefore(sp, n); sp.appendChild(n); } else if (n.nodeType === 1 && !n.style.textDecoration) n.style.textDecoration = 'underline'; }); });
      /* 3) cada pedaço no seu próprio span (direto na linha) */
      const isolar = (t) => {
        const p = t.parentElement; if (!p) return null;
        if (p === raiz || p.parentNode === raiz && p === linhaDe(t) && p.nodeName !== 'SPAN') { const sp = document.createElement('span'); p.insertBefore(sp, t); sp.appendChild(t); return sp; }
        if (p.nodeName === 'SPAN' && p.childNodes.length === 1) return p;
        if (p.nodeName === 'SPAN') { const antes = p.cloneNode(false), depois = p.cloneNode(false), meio = p.cloneNode(false); let passou = false;
          [...p.childNodes].forEach((n) => { if (n === t) { meio.appendChild(n); passou = true; } else (passou ? depois : antes).appendChild(n); });
          [antes, meio, depois].forEach((x) => { if (x.childNodes.length) p.parentNode.insertBefore(x, p); }); p.remove(); return meio; }
        const sp = document.createElement('span'); p.insertBefore(sp, t); sp.appendChild(t); return sp;
      };
      const spans = alvos.map(isolar).filter(Boolean);
      spans.forEach((sp) => { if (k === 'negrito') sp.style.fontWeight = ligar ? '700' : '400'; else if (k === 'italico') sp.style.fontStyle = ligar ? 'italic' : 'normal'; else if (k === 'sublinhado') sp.style.textDecoration = ligar ? 'underline' : 'none'; else sp.style.color = v; });
      /* 4) a seleção continua no mesmo trecho */
      try { const r2 = document.createRange(); r2.setStartBefore(spans[0]); r2.setEndAfter(spans[spans.length - 1]); sel.removeAllRanges(); sel.addRange(r2); ed.rg = r2.cloneRange(); } catch (e) { /* ignora */ }
      S.ed.mexeu = true; return true;
    }
    function fecharEd(gravar) {
      const ed = S.ed; if (!ed) return; S.ed = null; if (gravar && ed.fim) ed.fim(); try { ed.el.remove(); } catch (e) { /* ignora */ }
      env.placa = S.placa; painel(); desenhar(); previa();
    }
    /* linhas (<div>) tocadas pela seleção dentro da área editável */
    function linhasDaSelecao(d) {
      const sel = getSelection(), filhos = [...d.children]; let rg = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if (!rg || !d.contains(rg.commonAncestorContainer)) rg = S.ed && S.ed.rg;   /* o seletor de cor tira o foco: vale a última seleção feita na célula */
      if (!rg) return filhos; const out = filhos.filter((x) => rg.intersectsNode(x)); return out.length ? out : filhos;
    }
    document.addEventListener('selectionchange', () => { const ed = S.ed; if (!ed || ed.tipo !== 'celula' || !raiz.isConnected) return; const sel = getSelection(); if (sel && sel.rangeCount) { const rg = sel.getRangeAt(0); if (ed.el.contains(rg.commonAncestorContainer)) ed.rg = rg.cloneRange(); } });
    /* N / I / S / cor / A+ A− — na seleção da edição aberta; senão na forma selecionada; senão nas células escolhidas (todas as linhas) */
    function formatar(k, v) {
      const ed = S.ed;
      if (ed && ed.tipo === 'celula') {
        if (k !== 'maior' && k !== 'menor' && formatarTrecho(ed, k, v)) { ed.el.focus(); return; }   /* [351ª] só o trecho selecionado */
        linhasDaSelecao(ed.el).forEach((x) => { const ds = x.dataset; if (ds.tam == null) { ds.tam = 25; ds.cor = '#ffffff'; ds.n = ds.i = ds.s = 0; }
          if (k === 'negrito') ds.n = ds.n === '1' ? '0' : '1'; else if (k === 'italico') ds.i = ds.i === '1' ? '0' : '1'; else if (k === 'sublinhado') ds.s = ds.s === '1' ? '0' : '1';
          else if (k === 'cor') ds.cor = v; else if (k === 'maior' || k === 'menor') ds.tam = Math.max(2, Math.min(100, +(+ds.tam * (k === 'maior' ? 1.15 : 1 / 1.15)).toFixed(1)));
          const px = parseFloat(ed.el.style.height) * (+ds.tam) / 100; Object.assign(x.style, { fontWeight: ds.n === '1' ? 700 : 400, fontStyle: ds.i === '1' ? 'italic' : 'normal', textDecoration: ds.s === '1' ? 'underline' : 'none', color: ds.cor, fontSize: px.toFixed(1) + 'px' }); });
        ed.el.focus(); return;
      }
      if (ed && ed.tipo === 'forma') { const f = ed.f; if (k === 'negrito') f.textoNegrito = !f.textoNegrito; else if (k === 'italico') f.textoItalico = !f.textoItalico; else if (k === 'cor') f.textoCor = v; else if (k === 'maior' || k === 'menor') f.textoTam = Math.max(4, +(C.num(f.textoTam, 40) * (k === 'maior' ? 1.15 : 1 / 1.15)).toFixed(1)); const ta = ed.el; ta.style.fontWeight = f.textoNegrito ? '700' : '400'; ta.style.fontStyle = f.textoItalico ? 'italic' : 'normal'; ta.style.color = f.textoCor || '#111'; ta.style.fontSize = Math.max(8, C.num(f.textoTam, 40) * geo.w / 1000 / geo.k) + 'px'; previa(); ta.focus(); return; }
      snap();
      const f = S.formaSel != null && (S.placa.formas || [])[S.formaSel];
      if (f) { if (k === 'negrito') f.textoNegrito = !f.textoNegrito; else if (k === 'italico') f.textoItalico = !f.textoItalico; else if (k === 'cor') f.textoCor = v; else if (k === 'preench') { if (C.ehTraco(f.tipo)) f.contorno = v; else f.preench = v; } else if (k === 'maior' || k === 'menor') f.textoTam = Math.max(4, +(C.num(f.textoTam, 40) * (k === 'maior' ? 1.15 : 1 / 1.15)).toFixed(1)); else { S.desf.pop(); return; } painel(); mudou(true); return; }
      const cams = S.multi.size ? [...S.multi] : [S.sel]; let mexeu = false;
      cams.forEach((cam) => { const c = E.celulaPorCaminho(S.placa, cam); if (!c) return; if (k === 'preench') { c.fundo = v; mexeu = true; return; } (c.linhas || []).forEach((l) => { mexeu = true; if (k === 'negrito' || k === 'italico' || k === 'sublinhado') l[k] = !l[k]; else if (k === 'cor') l.cor = v; else if (k === 'maior' || k === 'menor') l.tam = Math.max(1, Math.min(100, +(C.num(l.tam, 25) * (k === 'maior' ? 1.15 : 1 / 1.15)).toFixed(1))); }); });
      if (!mexeu) S.desf.pop(); painel(); mudou(true);
    }
    /* mesclar células: na mesma linha (lado a lado) ou com a de baixo (as duas linhas com as mesmas colunas viram uma linha só; as outras
       colunas ficam como grade de 2 sub-células, para nada mudar de lugar) */
    function mesclar(dir) {
      const N = nivel(S.sel), lin = N.pl.linhas[N.li]; if (!lin) return;
      const numL = (c) => (c.larg === 'q' ? 1 : C.num(c.larg, 1));
      if (dir === 'h') {
        let idx = [];
        if (S.multi.size >= 2) { const ns = [...S.multi].map((cam) => nivel(cam)); if (!ns.every((n) => n.pre === N.pre && n.li === N.li)) { msg('Para mesclar lado a lado, escolha (Shift+clique) células da MESMA linha.'); return; } idx = ns.map((n) => n.ci).sort((a, b) => a - b); for (let i = 1; i < idx.length; i++) if (idx[i] !== idx[i - 1] + 1) { msg('As células escolhidas precisam ser vizinhas.'); return; } }
        else { if (N.ci + 1 >= lin.celulas.length) { msg('Não há célula à direita para mesclar (Shift+clique escolhe outras).'); return; } idx = [N.ci, N.ci + 1]; }
        snap(); const alvo = lin.celulas[idx[0]]; let larg = 0; idx.forEach((i) => { const c = lin.celulas[i]; larg += numL(c); if (i !== idx[0] && c.linhas && c.linhas.some((l) => String(l.texto || '').trim())) alvo.linhas = (alvo.linhas || []).concat(c.linhas); });
        alvo.larg = +larg.toFixed(3); lin.celulas.splice(idx[0] + 1, idx.length - 1); S.sel = (N.pre ? N.pre + '/' : '') + N.li + '.' + idx[0];
      } else {
        const lb = N.pl.linhas[N.li + 1]; if (!lb) { msg('Não há linha abaixo para mesclar.'); return; }
        const mesmas = lb.celulas.length === lin.celulas.length && lin.celulas.every((c, i) => Math.abs(numL(c) - numL(lb.celulas[i])) < 1e-3);
        if (!mesmas) { mesclarColunasDiferentes(N, lin, lb, numL); return; }   /* [351ª] colunas diferentes também */
        snap(); const a1 = C.num(lin.alt, 1), a2 = C.num(lb.alt, 1);
        const nova = { alt: +(a1 + a2).toFixed(3), celulas: lin.celulas.map((c, j) => {
          if (j === N.ci) { const b = lb.celulas[j]; if (b.linhas && b.linhas.some((l) => String(l.texto || '').trim())) c.linhas = (c.linhas || []).concat(b.linhas); return c; }
          return cel(numL(c), { tipo: 'grade', sub: { linhas: [{ alt: a1, celulas: [Object.assign({}, c, { larg: 1 })] }, { alt: a2, celulas: [Object.assign({}, lb.celulas[j], { larg: 1 })] }] } });
        }) };
        N.pl.linhas.splice(N.li, 2, nova); S.sel = (N.pre ? N.pre + '/' : '') + N.li + '.' + N.ci;
      }
      S.multi.clear(); painel(); mudou(true); msg('Células mescladas.', true);
    }
    /* [351ª] limitação da 350ª "mesclar com a de baixo exige colunas iguais": com colunas diferentes, a área mesclada é a faixa da célula
       escolhida, alargada até onde as DUAS linhas têm divisa; o que fica à esquerda e à direita vira grade de 2 sub-linhas (cada uma com as
       suas colunas, nas mesmas larguras de antes), então nada muda de lugar. */
    function mesclarColunasDiferentes(N, lin, lb, numL) {
      const pos = (L) => { const tot = L.reduce((s2, c) => s2 + numL(c), 0) || 1; let x = 0; return L.map((c) => { const a = x / tot; x += numL(c); return { c, a, b: x / tot }; }); };
      const P1 = pos(lin.celulas), P2 = pos(lb.celulas), tem = (P, x) => x < 1e-6 || x > 1 - 1e-6 || P.some((q) => Math.abs(q.b - x) < 1e-4);
      let a = P1[N.ci].a, b = P1[N.ci].b;
      for (let i = 0; i < 40; i++) { let mud = false;
        if (!tem(P2, a)) { a = Math.max(...P2.filter((q) => q.b <= a + 1e-6).map((q) => q.b), 0); mud = true; } if (!tem(P1, a)) { a = Math.max(...P1.filter((q) => q.b <= a + 1e-6).map((q) => q.b), 0); mud = true; }
        if (!tem(P2, b)) { b = Math.min(...P2.filter((q) => q.b >= b - 1e-6).map((q) => q.b), 1); mud = true; } if (!tem(P1, b)) { b = Math.min(...P1.filter((q) => q.b >= b - 1e-6).map((q) => q.b), 1); mud = true; }
        if (!mud) break; }
      snap(); const a1 = C.num(lin.alt, 1), a2 = C.num(lb.alt, 1), den = (x0, x1, P) => P.filter((q) => q.a >= x0 - 1e-6 && q.b <= x1 + 1e-6);
      const grade = (x0, x1) => { const t = den(x0, x1, P1), u = den(x0, x1, P2); if (!t.length && !u.length) return null; const w = x1 - x0, sub = (L) => L.map((q) => Object.assign({}, q.c, { larg: +((q.b - q.a) / w).toFixed(4) }));
        return cel(+w.toFixed(4), { tipo: 'grade', sub: { linhas: [{ alt: a1, celulas: sub(t) }, { alt: a2, celulas: sub(u) }] } }); };
      const meio = den(a, b, P1), baixo = den(a, b, P2), alvo = (meio.find((q) => q.c === lin.celulas[N.ci]) || meio[0]).c;
      meio.concat(baixo).forEach((q) => { if (q.c === alvo) return; if (q.c.linhas && q.c.linhas.some((l) => String(l.texto || '').trim())) alvo.linhas = (alvo.linhas || []).concat(q.c.linhas); });
      alvo.larg = +(b - a).toFixed(4); const esq = a > 1e-6 ? grade(0, a) : null, dir = b < 1 - 1e-6 ? grade(b, 1) : null;
      const cels = [esq, alvo, dir].filter(Boolean); N.pl.linhas.splice(N.li, 2, { alt: +(a1 + a2).toFixed(3), celulas: cels });
      S.sel = (N.pre ? N.pre + '/' : '') + N.li + '.' + (esq ? 1 : 0); S.multi.clear(); painel(); mudou(true);
      msg('Células mescladas' + (Math.abs(b - a - (P1[N.ci].b - P1[N.ci].a)) > 1e-4 ? ' (a área foi até a divisa comum das duas linhas)' : '') + '.', true);
    }
    raiz.querySelector('.ec-pl-ferr').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { S.ferr = b.dataset.t; raiz.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); tela.classList.toggle('cruz', S.ferr !== 'sel' && S.ferr !== 'texto'); tela.classList.toggle('texto', S.ferr === 'texto'); return; }
      if (b.dataset.fm) { e.preventDefault(); formatar(b.dataset.fm); return; }
      if (b.dataset.mg) { mesclar(b.dataset.mg); return; }
      if (b.dataset.ord) { const F = S.placa.formas || [], i = S.formaSel; if (i == null || !F[i]) { msg('Selecione uma forma primeiro.'); return; } snap(); const k = b.dataset.ord;
        if (k === 'frente') { const [f] = F.splice(i, 1); F.push(f); S.formaSel = F.length - 1; } else if (k === 'tras') { const [f] = F.splice(i, 1); F.unshift(f); S.formaSel = 0; }
        else if (k === 'dup') { F.push(Object.assign(C.copia(F[i]), { id: C.uid(), x: F[i].x + 20, y: F[i].y + 20 })); S.formaSel = F.length - 1; } else if (k === 'exc') { F.splice(i, 1); S.formaSel = null; }
        painel(); mudou(true); }
    });
    /* os botões de formatação não tiram o foco/seleção da edição aberta */
    raiz.querySelector('.ec-pl-ferr').addEventListener('mousedown', (e) => { if (e.target.closest('[data-fm]') && e.target.tagName === 'BUTTON') e.preventDefault(); });
    raiz.querySelectorAll('.ec-pl-ferr input[type=color]').forEach((inp) => { inp.addEventListener('input', () => { if (inp.dataset.fm === 'preench') S.corPre = inp.value; }); inp.addEventListener('change', () => formatar(inp.dataset.fm, inp.value)); });
    /* atalhos: escuta na janela inteira do editor (o foco pode estar no fundo, num botão ou num seletor) */
    const janela = document, caixa = area.closest('.ec-fundo') || raiz;
    const tecla = (e) => {
      if (!raiz.isConnected) { janela.removeEventListener('keydown', tecla, true); return; }
      if (!(e.target === document.body || e.target === document.documentElement || caixa.contains(e.target))) return;
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); const t = e.target; const digitando = t && ((t.tagName === 'INPUT' && /^(text|number|search)$/i.test(t.type)) || t.tagName === 'TEXTAREA');
      if (ctrl && k === 'z' && !digitando) { e.preventDefault(); e.stopPropagation(); acao('desf'); } else if (ctrl && k === 'y' && !digitando) { e.preventDefault(); e.stopPropagation(); acao('ref'); }
      else if ((e.key === 'Delete') && !digitando && S.formaSel != null) { e.preventDefault(); snap(); S.placa.formas.splice(S.formaSel, 1); S.formaSel = null; painel(); mudou(true); }
      else if (!digitando && !S.ed && S.formaSel != null && /^Arrow/.test(e.key)) { e.preventDefault(); e.stopPropagation(); const f = S.placa.formas[S.formaSel], d = e.shiftKey ? 10 : 1; snap(); if (e.key === 'ArrowLeft') f.x -= d; else if (e.key === 'ArrowRight') f.x += d; else if (e.key === 'ArrowUp') f.y -= d; else f.y += d; f.x = +f.x.toFixed(1); f.y = +f.y.toFixed(1); mudou(true); }
      else if (ctrl && k === 'd' && !digitando && S.formaSel != null) { e.preventDefault(); e.stopPropagation(); raiz.querySelector('[data-ord="dup"]').click(); }
      else if (e.key === 'Escape' && !digitando && !S.ed) { if (S.ferr !== 'sel') { voltarSel(); } else if (S.formaSel != null || S.multi.size) { S.formaSel = null; S.multi.clear(); painel(); desenhar(); } }
      else if (!digitando && !S.ed && !ctrl && !e.altKey && /^[trol]$/.test(k)) { const m = { t: 'texto', r: 'retangulo', o: 'elipse', l: 'linha' }[k]; const b = raiz.querySelector('[data-t="' + m + '"]'); if (b) { e.preventDefault(); b.click(); } }
    };
    janela.addEventListener('keydown', tecla, true);
    raiz.tabIndex = -1;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => desenhar()) : null; if (ro) ro.observe(tela);

    function acao(id) {
      const N = nivel(S.sel), lin = N.pl.linhas[N.li];
      if (id === 'desf') { if (!S.desf.length) return; S.ref.push(JSON.stringify(S.placa)); S.placa = JSON.parse(S.desf.pop()); if (!celSel()) S.sel = '0.0'; S.formaSel = null; painel(); mudou(true); return; }
      if (id === 'ref') { if (!S.ref.length) return; S.desf.push(JSON.stringify(S.placa)); S.placa = JSON.parse(S.ref.pop()); if (!celSel()) S.sel = '0.0'; painel(); mudou(true); return; }
      if (id === 'pai') { if (N.pre) { S.sel = N.pre; painel(); desenhar(); } else msg('Esta célula já está no nível de cima.'); return; }
      snap();
      const nova = () => cel(1, { linhas: [L('Texto', 30, C.luminancia(lin && lin.celulas[N.ci] && lin.celulas[N.ci].fundo || S.placa.fundo || '#fff') < 0.5 ? '#ffffff' : '#111111')], alinH: 'center', fundo: (lin && lin.celulas[N.ci] && lin.celulas[N.ci].fundo) || '' });
      if (id === 'linAcima' || id === 'linAbaixo') { const i = N.li + (id === 'linAbaixo' ? 1 : 0); N.pl.linhas.splice(i, 0, { alt: lin ? lin.alt : 1, celulas: [nova()] }); S.sel = (N.pre ? N.pre + '/' : '') + i + '.0'; }
      else if (id === 'linExc') { if (N.pl.linhas.length <= 1) { S.desf.pop(); msg('A placa (ou a grade) precisa de pelo menos uma linha.'); return; } N.pl.linhas.splice(N.li, 1); S.sel = (N.pre ? N.pre + '/' : '') + Math.max(0, N.li - 1) + '.0'; }
      else if (id === 'celEsq' || id === 'celDir') { const i = N.ci + (id === 'celDir' ? 1 : 0); lin.celulas.splice(i, 0, nova()); S.sel = (N.pre ? N.pre + '/' : '') + N.li + '.' + i; }
      else if (id === 'celExc') { if (lin.celulas.length <= 1) { if (N.pl.linhas.length > 1) { N.pl.linhas.splice(N.li, 1); S.sel = (N.pre ? N.pre + '/' : '') + '0.0'; } else { S.desf.pop(); msg('A placa precisa de pelo menos uma célula.'); return; } } else { lin.celulas.splice(N.ci, 1); S.sel = (N.pre ? N.pre + '/' : '') + N.li + '.' + Math.max(0, N.ci - 1); } }
      else if (id === 'dividir') { const c = celSel(); const [nl, nc] = dimsDiv(); dividir(c, nl, nc); S.sel = S.sel + '/0.0'; }
      painel(); mudou(true);
    }
    const dimsDiv = () => [C.clamp(Math.round(C.num(raiz.querySelector('[data-dv="l"]').value, 2)), 1, 30), C.clamp(Math.round(C.num(raiz.querySelector('[data-dv="c"]').value, 3)), 1, 30)];
    function dividir(c, nl, nc) {
      const fundo = c.fundo || '', cor = C.luminancia(fundo || S.placa.fundo || '#fff') < 0.5 ? '#ffffff' : '#111111';
      c.tipo = 'grade'; c.sub = { linhas: new Array(nl).fill(0).map(() => ({ alt: 1, celulas: new Array(nc).fill(0).map(() => cel(1, { fundo, borda: cor, espBorda: 1.2, alinH: 'center', margem: 5, linhas: [L('', 25, cor)] })) })) };
    }
    raiz.querySelector('.ec-pl-bar').addEventListener('click', (e) => { const b = e.target.closest('button[data-b]'); if (b) acao(b.dataset.b); });
    raiz.querySelector('[data-b="modelo"]').onchange = (e) => { const k = e.target.value; if (!k || !MODELOS[k]) return; S.modelo368 = k;   /* [368ª] "ao selecionar um dos exemplos, deve ficar o nome da opção selecionado no campo" — o campo mostra o modelo escolhido (antes voltava para "Modelos…") */ snap(); S.placa = MODELOS[k].placa(); S.sel = '0.0'; S.formaSel = null; painel(); mudou(true); msg('Modelo aplicado: ' + MODELOS[k].rotulo + '.', true); };
    raiz.querySelector('[data-b="forma"]').onchange = (e) => { const t = e.target.value; e.target.value = ''; if (!t) return; snap(); S.placa.formas = S.placa.formas || []; const hU = 1000 * dims.altura / dims.largura; const f = C.novaForma(t, 450, Math.max(0, hU / 2 - 40), { w: t === 'linha' ? 200 : 120, h: t === 'linha' ? 0.01 : t.indexOf('seta') === 0 ? 60 : 90, esp: t === 'setaLinha' ? 12 : C.ehTraco(t) ? 6 : 3, textoTam: 40, preench: C.ehTraco(t) || t === 'texto' ? '' : '#f26b3a', contorno: C.ehTraco(t) ? '#f26b3a' : '', textoCor: '#ffffff' }); if (t === 'texto') { f.texto = 'Texto'; f.textoCor = '#111111'; } S.placa.formas.push(f); S.formaSel = S.placa.formas.length - 1; painel(); mudou(true); };

    // ─────────── painel de propriedades ───────────
    const corIn = (k, v, tit) => `<input type="color" data-p="${k}" value="${esc(C.corHex(v, '#ffffff') || '#ffffff')}" title="${esc(tit || '')}">`;
    function painel() {
      const pl = S.placa, c = S.formaSel == null ? celSel() : null, f = S.formaSel != null ? (pl.formas || [])[S.formaSel] : null, N = nivel(S.sel), lin = N.pl.linhas[N.li];
      let h = `<fieldset><legend>Placa</legend><div class="lin"><span>Fundo</span>${corIn('pl.fundo', pl.fundo)}<span>Fonte</span><select data-p="pl.fonte">${Object.keys(C.FONTES).map((x) => `<option${x === (pl.fonte || 'Arial') ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div class="lin"><span>Cantos (%)</span><input type="number" data-p="pl.raio" min="0" max="50" step="0.5" value="${C.num(pl.raio, 0)}" style="width:56px"><span>Borda (%)</span><input type="number" data-p="pl.preenchimento" min="0" max="20" step="0.2" value="${C.num(pl.preenchimento, 0)}" style="width:56px" title="Margem em volta das células, na cor do fundo"></div>
        <div class="lin"><span>Filete</span><input type="checkbox" data-p="pl.filete.ativo"${pl.filete && pl.filete.ativo ? ' checked' : ''}>${corIn('pl.filete.cor', (pl.filete && pl.filete.cor) || '#ffffff', 'Cor do filete')}<input type="number" data-p="pl.filete.esp" min="0.1" max="20" step="0.1" value="${C.num(pl.filete && pl.filete.esp, 2.4)}" style="width:50px" title="Espessura (%)"><input type="number" data-p="pl.filete.margem" min="0" max="30" step="0.5" value="${C.num(pl.filete && pl.filete.margem, 7)}" style="width:50px" title="Afastamento da borda (%)"></div></fieldset>`;
      if (f) {
        h += `<fieldset><legend>Forma: ${esc((C.FORMAS[f.tipo] || {}).rotulo || f.tipo)}</legend>
          <div class="lin"><span>X / Y</span><input type="number" data-f="x" value="${f.x}" style="width:64px"><input type="number" data-f="y" value="${f.y}" style="width:64px"></div>
          <div class="lin"><span>L / A</span><input type="number" data-f="w" value="${f.w}" min="1" style="width:64px"><input type="number" data-f="h" value="${f.h}" min="0.01" style="width:64px"><span>Giro</span><input type="number" data-f="rot" value="${C.num(f.rot, 0)}" style="width:54px"></div>
          <div class="lin"><span>Preench.</span>${corIn('f.preench', f.preench || '#f26b3a')}<button data-fb="semPre">⌫</button><span>Contorno</span>${corIn('f.contorno', f.contorno || '#111111')}<button data-fb="semCon">⌫</button></div>
          <div class="lin"><span>Espessura</span><input type="number" data-f="esp" value="${C.num(f.esp, 3)}" min="0" step="0.5" style="width:54px"></div>
          <div class="lin"><span>Texto</span><input type="text" data-f="texto" value="${esc(f.texto || '')}" style="flex:1">${corIn('f.textoCor', f.textoCor || '#111111')}<input type="number" data-f="textoTam" value="${C.num(f.textoTam, 40)}" min="2" style="width:50px" title="Altura do texto (unidades: a placa tem 1000 de largura)"><button data-fb="neg" class="${f.textoNegrito ? 'on' : ''}"><b>N</b></button></div>
          <div class="lin"><button data-fb="dup">⧉ Duplicar</button><button data-fb="exc">🗑 Excluir</button><button data-fb="sair">✓ Pronto</button></div><div class="ec-inf">Arraste a forma na placa para mover. Unidades: a placa tem 1000 de largura.</div></fieldset>`;
      } else if (c) {
        const tp = c.tipo || 'texto';
        h += `<fieldset><legend>Célula ${esc(S.sel.replace(/\//g, ' › '))}</legend>
          <div class="lin"><span>Tipo</span><select data-c="tipo">${[['texto', 'Texto'], ['seta', 'Seta'], ['imagem', 'Imagem'], ['grade', 'Grade (divisão em células)'], ['vazio', 'Vazia']].map(([v, r]) => `<option value="${v}"${v === tp ? ' selected' : ''}>${r}</option>`).join('')}</select></div>
          <div class="lin"><span>Fundo</span>${corIn('c.fundo', c.fundo || pl.fundo)}<button data-cb="semFundo" title="Sem fundo (mostra o da placa)">⌫</button><span>Borda</span>${corIn('c.borda', c.borda || '#ffffff')}<button data-cb="semBorda" title="Sem borda">⌫</button><input type="number" data-c="espBorda" value="${C.num(c.espBorda, 2)}" min="0.2" max="40" step="0.2" style="width:46px" title="Espessura da borda (‰ da largura da placa)"></div>
          <div class="lin"><span>Largura</span><input type="number" data-c="larg" value="${c.larg === 'q' ? 1 : C.num(c.larg, 1)}" min="0.05" step="0.05" style="width:56px"${c.larg === 'q' ? ' disabled' : ''} title="Peso da largura entre as células da linha"><label style="font-size:11px"><input type="checkbox" data-c="quadrada"${c.larg === 'q' ? ' checked' : ''}> quadrada</label><span>Alt. linha</span><input type="number" data-l="alt" value="${C.num(lin && lin.alt, 1)}" min="0.05" step="0.05" style="width:56px" title="Peso da altura desta linha"></div>`;
        if (tp === 'texto' || (tp === 'seta' && c.textoComSeta)) {
          h += `<div class="lin"><span>Alinhar</span>${[['left', '⯇'], ['center', '≡'], ['right', '⯈']].map(([v, r]) => `<button data-al="${v}" class="${(c.alinH || 'left') === v ? 'on' : ''}">${r}</button>`).join('')}${[['top', '⤒'], ['middle', '↕'], ['bottom', '⤓']].map(([v, r]) => `<button data-av="${v}" class="${(c.alinV || 'middle') === v ? 'on' : ''}">${r}</button>`).join('')}<span>Margem</span><input type="number" data-c="margem" value="${C.num(c.margem, 8)}" min="0" max="45" step="0.5" style="width:46px"></div>
            <div class="ec-inf">Linhas de texto (tamanho = % da altura da célula):</div>
            ${(c.linhas || []).map((l, i) => `<div class="tl" data-i="${i}"><input type="text" data-t="texto" value="${esc(l.texto)}"><input type="number" data-t="tam" value="${C.num(l.tam, 25)}" min="1" max="100" step="0.5" title="Tamanho (% da altura)"><select data-t="ajuste" title="Ajuste desta linha (vazio = o da célula)" style="padding:0;font-size:11px"><option value="">célula</option><option value="quebrar"${l.ajuste === 'quebrar' ? ' selected' : ''}>quebrar</option><option value="reduzir"${l.ajuste === 'reduzir' ? ' selected' : ''}>reduzir</option><option value="linha"${l.ajuste === 'linha' ? ' selected' : ''}>1 linha</option></select>${corIn('t.cor.' + i, l.cor || '#ffffff')}<button data-tb="negrito" class="${l.negrito ? 'on' : ''}" title="Negrito"><b>N</b></button><button data-tb="italico" class="${l.italico ? 'on' : ''}" title="Itálico"><i>I</i></button><button data-tb="sublinhado" class="${l.sublinhado ? 'on' : ''}" title="Sublinhado"><u>S</u></button><button data-tb="exc" title="Excluir a linha">✕</button></div>`).join('')}
            <div class="lin"><button data-cb="maisLinha">+ linha de texto</button></div><div class="lin"><span>Ajuste</span><select data-c="ajuste" title="Quando o texto não cabe na largura da célula">${[['quebrar', 'Quebrar linhas (padrão)'], ['reduzir', 'Reduzir para caber'], ['linha', 'Uma linha só']].map(([v, r]) => `<option value="${v}"${(c.ajuste || (c.encolher === false ? 'linha' : 'quebrar')) === v ? ' selected' : ''}>${r}</option>`).join('')}</select></div>`;
        }
        if (tp === 'seta') {
          const s = c.seta || {}, D = [['esq-cima', '↖'], ['cima', '↑'], ['dir-cima', '↗'], ['esq', '←'], ['', '·'], ['dir', '→'], ['esq-baixo', '↙'], ['baixo', '↓'], ['dir-baixo', '↘']];
          h += `<div class="lin"><span>Direção</span><div class="dirs">${D.map(([v, r]) => v ? `<button data-dir="${v}" class="${(s.dir || 'esq') === v ? 'on' : ''}">${r}</button>` : '<span></span>').join('')}</div></div>
            <div class="lin"><span>Estilo</span><select data-s="estilo"><option value="traco"${s.estilo !== 'bloco' ? ' selected' : ''}>Traço de placa (←)</option><option value="bloco"${s.estilo === 'bloco' ? ' selected' : ''}>Bloco (➡)</option></select>${corIn('s.cor', s.cor || '#ffffff')}</div>
            <div class="lin"><span>Tamanho</span><input type="number" data-s="tam" value="${C.num(s.tam, 78)}" min="5" max="150" style="width:52px" title="% do lado menor da célula"><span>Espessura</span><input type="number" data-s="esp" value="${C.num(s.esp, 12)}" min="1" max="60" style="width:46px"></div>
            <div class="lin"><span>Deslocar</span><input type="number" data-s="dx" value="${C.num(s.dx, 0)}" min="-50" max="50" style="width:52px" title="Para os lados (% da célula)"><input type="number" data-s="dy" value="${C.num(s.dy, 0)}" min="-50" max="50" style="width:52px" title="Para cima/baixo (% da célula)"><label style="font-size:11px"><input type="checkbox" data-c="textoComSeta"${c.textoComSeta ? ' checked' : ''}> com texto</label></div>`;
        }
        if (tp === 'imagem') h += `<div class="lin"><button data-cb="carregar">🖼️ Carregar imagem</button><select data-i="ajuste">${[['conter', 'Conter'], ['cobrir', 'Cobrir'], ['esticar', 'Esticar']].map(([v, r]) => `<option value="${v}"${((c.imagem || {}).ajuste || 'conter') === v ? ' selected' : ''}>${r}</option>`).join('')}</select><span>Margem</span><input type="number" data-c="margem" value="${C.num(c.margem, 4)}" min="0" max="45" style="width:46px"></div>`;
        if (tp === 'grade') h += `<div class="lin"><button data-cb="redividir">⊞ Refazer a grade (L × C da barra)</button></div><div class="lin"><span>Bordas</span>${corIn('g.borda', '#ffffff', 'Cor da borda de todas as sub-células')}<input type="number" data-g="espBorda" value="1.2" min="0.2" max="20" step="0.2" style="width:46px" title="Espessura das bordas internas"><button data-cb="gSemBorda">sem bordas</button></div><div class="ec-inf">Clique numa sub-célula na placa para editá-la (Alt+clique seleciona a grade).</div>`;
        h += '</fieldset>';
      }
      h += `<div class="ec-inf">Clique numa célula para editar. As setas, a divisão em células e as cores ficam gravadas na imagem da face com a resolução escolhida no alto.</div>`;
      props.innerHTML = h; ligarPainel();
    }
    function ligarPainel() {
      const pl = S.placa, c = S.formaSel == null ? celSel() : null, f = S.formaSel != null ? (pl.formas || [])[S.formaSel] : null, N = nivel(S.sel), lin = N.pl.linhas[N.li];
      const ev = (sel, tipo, fn) => props.querySelectorAll(sel).forEach((el) => el.addEventListener(tipo, () => fn(el)));
      const ok = (repintar) => { if (repintar) painel(); mudou(true); };
      ev('[data-p]', 'change', (el) => { snap(); const k = el.dataset.p; let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? C.num(el.value, 0) : el.value;
        if (k.indexOf('pl.filete.') === 0) { pl.filete = Object.assign({ ativo: false, cor: '#ffffff', esp: 2.4, margem: 7 }, pl.filete || {}); pl.filete[k.slice(10)] = v; }
        else if (k.indexOf('pl.') === 0) pl[k.slice(3)] = v;
        else if (k === 'c.fundo' && c) c.fundo = v; else if (k === 'c.borda' && c) { c.borda = v; if (!c.espBorda) c.espBorda = 2; }
        else if (k === 's.cor' && c) { c.seta = Object.assign({}, c.seta, { cor: v }); }
        else if (k.indexOf('t.cor.') === 0 && c) { c.linhas[+k.slice(6)].cor = v; }
        else if (k === 'g.borda' && c && c.sub) { (function todas(p) { p.linhas.forEach((l) => l.celulas.forEach((x) => { x.borda = v; x.espBorda = x.espBorda || 1.2; if (x.sub) todas(x.sub); })); })(c.sub); }
        else if (k.indexOf('f.') === 0 && f) f[k.slice(2)] = v;
        ok(false); });
      if (c) {
        ev('[data-c]', 'change', (el) => { snap(); const k = el.dataset.c;
          if (k === 'tipo') { c.tipo = el.value; if (el.value === 'seta' && !c.seta) c.seta = { dir: 'esq', cor: C.luminancia(c.fundo || pl.fundo || '#000') < 0.5 ? '#ffffff' : '#111111', estilo: 'traco', tam: 70 }; if (el.value === 'grade' && !c.sub) { dividir(c, 2, 3); } if (el.value === 'imagem' && !c.imagem) c.imagem = { src: '', ajuste: 'conter' }; if (el.value === 'texto' && !(c.linhas && c.linhas.length)) c.linhas = [L('Texto', 30, '#ffffff')]; return ok(true); }
          if (k === 'quadrada') { c.larg = el.checked ? 'q' : 1; return ok(true); }
          if (k === 'ajuste') { c.ajuste = el.value; delete c.encolher; return ok(false); }   /* [254ª] quebrar / reduzir / uma linha */
          if (k === 'encolher' || k === 'textoComSeta') { c[k] = el.checked; if (k === 'textoComSeta' && el.checked && !(c.linhas && c.linhas.length)) c.linhas = [L('Texto', 14, (c.seta && c.seta.cor) || '#ffffff')]; return ok(k === 'textoComSeta'); }
          c[k] = C.num(el.value, 1); ok(false); });
        ev('[data-l]', 'change', (el) => { snap(); if (lin) lin.alt = Math.max(0.05, C.num(el.value, 1)); ok(false); });
        ev('[data-al]', 'click', (el) => { snap(); c.alinH = el.dataset.al; ok(true); });
        ev('[data-av]', 'click', (el) => { snap(); c.alinV = el.dataset.av; ok(true); });
        ev('[data-dir]', 'click', (el) => { snap(); c.seta = Object.assign({}, c.seta, { dir: el.dataset.dir }); ok(true); });
        ev('[data-s]', 'change', (el) => { snap(); c.seta = Object.assign({}, c.seta, { [el.dataset.s]: el.tagName === 'SELECT' ? el.value : C.num(el.value, 0) }); ok(false); });
        ev('[data-i]', 'change', (el) => { if (el.closest('.tl')) return; snap(); c.imagem = Object.assign({}, c.imagem, { ajuste: el.value }); ok(false); });
        ev('[data-g]', 'change', (el) => { snap(); const v = C.num(el.value, 1.2); (function todas(p) { p.linhas.forEach((l) => l.celulas.forEach((x) => { if (x.borda) x.espBorda = v; if (x.sub) todas(x.sub); })); })(c.sub); ok(false); });
        props.querySelectorAll('.tl').forEach((row) => {
          const i = +row.dataset.i, l = c.linhas[i];
          row.querySelector('[data-t="texto"]').addEventListener('focus', () => snap());
          row.querySelector('[data-t="texto"]').addEventListener('input', (e) => { l.texto = e.target.value; ok(false); });
          row.querySelector('[data-t="tam"]').addEventListener('change', (e) => { snap(); l.tam = Math.max(1, C.num(e.target.value, 25)); ok(false); });
          row.querySelector('[data-t="ajuste"]').addEventListener('change', (e) => { snap(); if (e.target.value) l.ajuste = e.target.value; else delete l.ajuste; ok(false); });
          row.querySelectorAll('[data-tb]').forEach((b) => b.addEventListener('click', () => { snap(); const k = b.dataset.tb; if (k === 'exc') c.linhas.splice(i, 1); else l[k] = !l[k]; ok(true); }));
        });
        ev('[data-cb]', 'click', (el) => { const k = el.dataset.cb;
          if (k === 'semFundo') { snap(); delete c.fundo; return ok(true); } if (k === 'semBorda') { snap(); delete c.borda; return ok(true); }
          if (k === 'maisLinha') { snap(); c.linhas = c.linhas || []; const u = c.linhas[c.linhas.length - 1]; c.linhas.push(L('Texto', u ? u.tam : 25, u ? u.cor : '#ffffff')); return ok(true); }
          if (k === 'carregar') return carregarImg();
          if (k === 'redividir') { const [nl, nc] = dimsDiv(); snap(); dividir(c, nl, nc); return ok(true); }
          if (k === 'gSemBorda') { snap(); (function todas(p) { p.linhas.forEach((l) => l.celulas.forEach((x) => { delete x.borda; if (x.sub) todas(x.sub); })); })(c.sub); return ok(true); }
        });
      }
      if (f) {
        ev('[data-f]', 'change', (el) => { snap(); const k = el.dataset.f; f[k] = el.type === 'number' ? C.num(el.value, 0) : el.value; ok(false); });
        ev('[data-f="texto"]', 'input', (el) => { f.texto = el.value; ok(false); });
        ev('[data-fb]', 'click', (el) => { const k = el.dataset.fb; if (k === 'sair') { S.formaSel = null; return ok(true); } snap();
          if (k === 'semPre') f.preench = ''; else if (k === 'semCon') f.contorno = ''; else if (k === 'neg') f.textoNegrito = !f.textoNegrito;
          else if (k === 'dup') { pl.formas.push(Object.assign(C.copia(f), { id: C.uid(), x: f.x + 20, y: f.y + 20 })); S.formaSel = pl.formas.length - 1; }
          else if (k === 'exc') { pl.formas.splice(S.formaSel, 1); S.formaSel = null; }
          ok(true); });
      }
    }
    async function carregarImg(url) {
      if (!url) { const f = await C.escolherArquivo('image/*'); if (!f) return; try { url = await C.imagemParaDataURL(f, 2048); } catch (e) { msg('Imagem inválida.'); return; } }
      const c = celSel(); if (!c) return; snap(); c.tipo = 'imagem'; c.imagem = Object.assign({ ajuste: 'conter' }, c.imagem, { src: url }); painel(); mudou(true); msg('Imagem colocada na célula selecionada.', true);
    }
    painel(); setTimeout(desenhar, 0);
    return { get placa() { return S.placa; }, imagemNaCelula: (u) => carregarImg(u), destruir() { fecharEd(true); if (ro) ro.disconnect(); janela.removeEventListener('keydown', tecla, true); raiz.remove(); }, get estado() { return S; }, mesclar, formatar, editarCelula: () => { const c = celSel(); if (c) editarCelula(c); }, fecharEd, selecionar(cam) { S.sel = cam; S.formaSel = null; painel(); desenhar(); }, acao };
  }

  /** [350ª] o Desenho montado em qualquer área (programa "Desenho" dos PCs simulados): devolve { placa, desmontar(), focar() } */
  function montarDesenho(area, placa, opc) {
    opc = opc || {}; C.injetarCSS(area.getRootNode && area.getRootNode() !== document ? area.getRootNode() : document.body, 'editor-conteudo', CSS);
    const env = { placa: placa || MODELOS.branco.placa() }, dims = { largura: C.num(opc.largura, 0.297), altura: C.num(opc.altura, 0.21) };
    area.style.display = 'flex'; area.style.flexDirection = 'column';
    const h = editorPlaca(area, env, dims, () => { if (opc.onChange) try { opc.onChange(env.placa); } catch (e) { /* ignora */ } }, opc.msg || ((t) => { if (opc.aviso) opc.aviso(t); }));
    return { get placa() { return h.placa; }, desmontar: () => h.destruir(), focar: () => {}, h };
  }
  window.EditorConteudo = {
    abrir, gerar, envelope, MODELOS, montarDesenho,
    /** Placa nova a partir de um modelo ('direcional', 'quadro', 'aviso', 'saida', 'sala', 'branco'). */
    novaPlaca(id) { return (MODELOS[id] || MODELOS.branco).placa(); },
    get aberta() { return aberta; },
  };
})();
