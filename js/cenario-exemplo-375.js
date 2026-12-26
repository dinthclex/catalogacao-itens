/* ============================================================================================================================================
 * js/cenario-exemplo-375.js — [375ª rodada, lote M] CENÁRIO DE EXEMPLO DA TELA DE ABERTURA (window.CenarioExemplo375)
 *
 * Pedido (verbatim, do arquivo 'prompt-IA apresentação do app.txt'): "Botão Secundário: "Carregar Cenário de Exemplo" — fecha a splash screen, entra
 * no modo Mapeamento de ambientes e carrega um pequeno mapa demonstrativo pronto (com alguns objetos, paredes e fotos de exemplo) para o usuário
 * testar o 2D, o 3D (WASD) e as propriedades sem começar do zero."
 *
 * Uma sala de 6 × 4,5 m com mesa de trabalho, computador, geladeira, armário, planta, luminária, porta, janela e duas fotos já vinculadas ao mapa.
 * Vai como código (e não como arquivo .json) porque em file:/// o navegador não deixa o app ler um arquivo da pasta sem o usuário escolher.
 * Um só por app: carregar de novo reabre o mesmo mapa; se ele foi excluído, é criado outra vez. É um mapa comum: pode ser editado e excluído.
 * As fotos são renderizações da própria sala, em js/cenario-exemplo-fotos-375.js.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.CenarioExemplo375) return;
  const ID = 'mapa_cenario_exemplo375', NOME = 'Cenário de exemplo';
  function mapa() {
    let n = 0; const ag = new Date().toISOString(), cam = 'layer_exemplo375', G = Math.PI / 180;
    const o = (tipo, nome, x, y, ex) => Object.assign({ id: 'ex375_' + (++n), tipo, nome, x, y, angulo: 0, piso: 0, elevacao: 0, layerId: cam, criadoEm: ag, components: [] }, ex);
    const w = (id, x1, y1, x2, y2) => ({ id: 'ex375_w' + id, nome: 'Parede.00' + id, x1, y1, x2, y2, height: 2.7, espessura: 0.15, tipo: 'padrao', colorRGB: [222, 214, 200], piso: 0, layerId: cam, criadoEm: ag, components: [] });
    return {
      id: ID, nome: NOME, modo: 'planta', criadoEm: ag, atualizadoEm: ag, layers: [{ id: cam, nome: 'Sala', visivel: true, bloqueada: false, opacidade: 255, criadoEm: ag }], textos: [], points: [], trilha: [], medidas2d: [], tracos2d: [],
      personagem: { versao: 1, personagem2D: { x: 4.9, y: 3.3, angulo: Math.PI * 1.5 - 0.75 }, camera3D: { x: 4.9, y: 1.65, z: 3.3, yaw: Math.PI - 0.75, pitch: 0.12, gravityEnabled: true }, guardadoEm: ag },   /* o 3D abre olhando para a mesa, e não para a parede */
      walls: [w(1, 0, 0, 6, 0), w(2, 6, 0, 6, 4.5), w(3, 6, 4.5, 0, 4.5), w(4, 0, 4.5, 0, 0)],
      portas: [{ id: 'ex375_p1', nome: 'Porta.001', parentWallId: 'ex375_w3', posAoLongoDaParede: 1.1, largura: 0.9, altura: 2.1, tipo: 'madeira', abertura: 'direita', aberta: false, piso: 0, layerId: cam, criadoEm: ag, components: [], comManeneta: true }],
      janelas: [{ id: 'ex375_j1', nome: 'Janela.001', parentWallId: 'ex375_w1', posAoLongoDaParede: 3.1, largura: 1.8, altura: 1.1, alturaPeitoril: 1.05, tipo: 'vidro_correr', aberta: false, piso: 0, layerId: cam, criadoEm: ag, components: [] }],
      objects: [
        o('piso', 'Piso', 3, 2.25, { forma: 'retangulo', largura: 6, profundidade: 4.5, altura: 0.02, elevacao: -0.02, cor: '#b9a688', padrao: 'nenhum' }),
        o('mesa', 'Mesa de trabalho', 3.1, 0.55),
        o('cadeira', 'Cadeira', 3.1, 1.35, { angulo: 180 * G }),
        o('monitor', 'Monitor', 3.1, 0.42, { elevacao: 0.75 }),
        o('teclado', 'Teclado', 3.05, 0.72, { elevacao: 0.75 }),
        o('mouse', 'Mouse', 3.42, 0.72, { elevacao: 0.75 }),
        o('gabinete', 'Computador', 4.15, 0.5),
        o('geladeira', 'Geladeira', 5.5, 3.95, { angulo: 180 * G }),
        o('armario', 'Armário', 0.42, 2.0, { angulo: -90 * G }),
        o('planta', 'Planta', 0.5, 0.55),
        o('lixeira', 'Lixeira', 2.05, 0.4),
        o('luminaria', 'Luminária', 3, 2.25, { elevacao: 2.6 }),
      ],
    };
  }
  /** cria (se preciso), põe como mapa atual e devolve o id */
  async function criar() {
    const L = await DB.getAllMaps(); if (!L.some((m) => m.id === ID)) {
      await DB.importMaps([mapa()], 'ambos'); const F = window.CENARIO_FOTOS375 || [];
      try { const ja = await DB.getPhotosByAmbiente(ID); if (!(ja || []).length) for (const f of F) await DB.addAmbientePhoto({ ambienteId: ID, tipo: 'ambiente', nome: f.nome, setor: '', dataUrl: f.src, thumbDataUrl: f.src, orbs: [], mapaX: f.x, mapaY: f.y, mapaPiso: 0 }); } catch (e) { console.warn('[375ª] fotos do cenário de exemplo', e); }
    }
    await DB.setCurrentMap(ID); return ID;
  }
  /** abre a Planta baixa do cenário (a tela de abertura já deve estar fechada) */
  async function abrir() {
    await criar(); if (window.View3D && View3D._container && View3D._container.isConnected && window.App && App.closeView3D) { try { await App.closeView3D(); } catch (e) { /* segue */ } }
    await App.navigate('mapa'); for (let i = 0; i < 60; i++) { const b = document.getElementById('mapa-entry-planta'); if (b) { b.click(); break; } if (document.getElementById('tbm-view3d-btn')) break; await new Promise((r) => setTimeout(r, 100)); }
    for (let i = 0; i < 60 && !document.getElementById('tbm-view3d-btn'); i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 500)); const f = document.getElementById('bbm-fit-elements'); if (f) f.click(); return true;
  }
  window.CenarioExemplo375 = { ID, NOME, mapa, criar, abrir };
})();
