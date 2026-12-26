/* =====================================================================================================================
 * js/objetos/placa-mapa-368.js — [368ª rodada, lote 3] PLACA DE SINALIZAÇÃO COM MAPA ("VOCÊ ESTÁ AQUI") — objeto 'placa-mapa368' e o
 * EDITOR DE PLACAS (modo à parte, generalizado) (window.PlacaMapa368).
 *
 * Pedido (verbatim, resumido): "faça mais uma placa de sinalização [...] Dimensões totais: 73cm x 106,3cm [...] caixa com uma chapa metálica
 * pintada de branco com espessura de 1,5mm. A seção transversal dessas 4 paredes [...] é de 1,5mm x 1,6cm. Uma placa de MDF [...] dentro dessa
 * caixa [...] Entra para dentro 3,4cm a partir de todas as laterais. Após os 3,4cm, tem uma estrutura de metal pintada de branco [...] projeta-se
 * para fora 7mm e entra mais para dentro 7mm [...] como a moldura de um quadro com borda de 7mm. Nos cantos, fica com um recorte de 45 graus
 * [...] Distancia entre a parte de baixo da placa e o chão é de 108,5cm. Essa placa deve poder ser editável em todas as suas partes. [...]
 * faça os desenhos da seta, do ponto, do texto 'Você está aqui'. [...] No canto inferior direito, há um mapa top-down com todos os prédios do
 * instituto de física em destaque (em azul) [...] O conjunto dos 3 está inclinado 40 graus. [...] indicação para o Norte geográfico [...] Deve
 * ter uma sistemática de tirar uma foto top-down do mapa 2D e colocar ali. Há o código do prédio em cada prédio, pode ser o nome da aba e ser
 * editável. Mais para o meio da placa [...] um único prédio em destaque e mais ampliado [...] cobre toda a largura da placa [...] A sistemática
 * da seta é apontar para o ponto. [...] faixa central (em verde lima), com duas seções: título e descrição. A faixa de cima é uma indicação do
 * instituto inteiro. No canto inferior esquerdo, é uma descrição do mapa [...] Nome do prédio (à esquerda), número de identificação do prédio
 * (à direita). Depois, um traço horizontal. Logo abaixo, uma letra identificando o prédio, seguida do andar [...] Abaixo, os setores [...]
 * Faça uma sistemática, um modo à parte para poder editar essa placa [...] de um jeito generalizado. Torne essa placa apenas um exemplo de
 * outros. [...] Tudo deve poder ser editável e ficar estático. Ou deve poder ser de acordo com a posição da placa no mapa, gerando o mapa
 * automaticamente [...] depois de gerar dinamicamente, deve ser possível assar aqueles gráficos gerados, tornando-os fixos. [...] Deve ser
 * possível acessar o escritório e colocar o que for produzido pelas ferramentas que tem no Escritório."
 *
 * MODELO DE DADOS (obj.placa368) — tudo editável no "🗺️ Editor de placas" (botão na janela de propriedades):
 *   dims: { W, H (m, totais da caixa), prof (fundo da caixa, 1,6 cm), chapa (1,5 mm), recuo (3,4 cm), moldura (7 mm), mdf (cm), chao (1,085 m) },
 *   cores: { caixa, moldura, mdf },
 *   secoes: [ seção, … ] empilhadas de cima para baixo; cada uma: { tipo, alt (peso da altura), fundo, … } — tipos:
 *     'cabecalho' { logo:'ufrgs'|'nenhum'|'imagem', img, logoTexto, titulo, cor }
 *     'faixa'     { titulo, descricao (linhas), cor, linhaCor }
 *     'planta'    { modo:'estatico'|'dinamico', img (assada), salas:[{x,y,w,h,t}], numeros:[{x,y,t}], aqui, aba (dinâmico), piso }
 *     'mapa'      { modo, img, formas:[{x,y,w,h,cor,t,tc}], norte:{x,y,ang}, aqui, destaque (nomes de aba separados por vírgula ou /regex/), raio }
 *     'diretorio' { titulo, colunas, predios:[{ nome, numero, andares:[{ id, sub, itens:[…] }] }] }
 *     'imagem'    { img, ajuste:'conter'|'cobrir' } (do Escritório › Desenho, ou de um arquivo)
 *     'linha'     { cols:[seção, …], pesos:[…] } — seções lado a lado (ex.: diretório + mapa)
 *   O "VOCÊ ESTÁ AQUI" (aqui) é sempre o mesmo conjunto: { x, y (0–1 na seção: o PONTO), rot (giro do conjunto, °, positivo = anti-horário), tam, texto, cor } — o ponto
 *   fica onde está a placa; a seta fica ao lado e APONTA para o ponto; o texto acompanha a seta. No modo dinâmico, x/y saem da posição da placa
 *   no mapa; no estático, do que foi gravado (clique na prévia do editor para mudar).
 *   Dinâmico: 'mapa' desenha, visto de cima, as paredes do mapa à volta da placa e os prédios = ABAS da janela Camadas (retângulo de cada aba,
 *   com o NOME DA ABA como código — editável lá); as abas que batem com "destaque" ficam em azul. 'planta' desenha a aba da placa (ou a
 *   escolhida), só o andar da placa, com os textos do mapa como nomes das salas. "📌 Assar" grava o desenho gerado (imagem) e passa a seção
 *   para estático — fica fixo mesmo que o mapa mude.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPO = 'placa-mapa368';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const AZUL = '#1f4f6e', VERDE = '#c3d42c';

  /* ─────────────────────────── exemplo: o quadro do Instituto de Física (fotos "mural e mapa") ─────────────────────────── */
  const P = (nome, numero, andares) => ({ nome, numero, andares });
  const A = (id, sub, itens) => ({ id, sub, itens });
  function exemploIF() {
    const salasTopo = [['Laboratório Ensino Avançado', 0.02, 0.07, 0.11], ['', 0.135, 0.07, 0.04], ['Laboratório Ensino Avançado', 0.18, 0.07, 0.07], ['Setor de Informática', 0.255, 0.07, 0.12], ['Setor de Informática', 0.38, 0.07, 0.085], ['Manutenção Informática', 0.47, 0.07, 0.08], ['Setor de Eletrônica', 0.555, 0.07, 0.075], ['Setor de Eletrônica', 0.635, 0.07, 0.075], ['Setor de Eletrônica', 0.715, 0.07, 0.075]];
    const salasMeio = [['Laboratório Ensino Avançado', 0.06, 0.37, 0.13], ['', 0.195, 0.37, 0.12], ['Setor de Informática', 0.33, 0.27, 0.06, 0.25], ['Setor de Eletrônica', 0.395, 0.37, 0.1], ['Setor de Eletrônica', 0.555, 0.37, 0.075], ['Setor de Eletrônica', 0.635, 0.37, 0.075], ['Setor de Eletrônica', 0.715, 0.37, 0.075]];
    const prof = ['Profa. Márcia Russmann Gallas', 'Prof. Israel Jacob Rabin Baumvol', 'Secretaria Experimental', 'Prof. Rogério Maltez · Prof. José Henrique dos Santos', 'Prof. Livio Amaral', 'Prof. Kepler de Souza Oliveira Filho', 'Prof. Moni Behar', 'Eng. Mauro Pedro Wyrzykowski · Eng. Arthur Boos Jr.', 'Físico Mauro Fin · Prof. Paulo Petry', 'Prof. Henry Boudinov · Prof. Pedro Luis Grande', 'Prof. Paulo Fernando P. Fichtner · Prof. Ricardo Papaleo', 'Prof. Fernando Claudio Zawislak'];
    const salas = salasTopo.concat(salasMeio).map(([t, x, y, w, h]) => ({ t, x, y, w, h: h || 0.2 })).concat(prof.map((t, i) => ({ t, x: 0.02 + i * 0.066, y: 0.7, w: 0.062, h: 0.24 })));
    const numeros = [['201', 0.06, 0.62], ['203', 0.25, 0.32], ['205', 0.43, 0.32], ['207', 0.6, 0.62]].concat(prof.map((_, i) => [String(202 + 2 * i), 0.03 + i * 0.066, 0.67])).map(([t, x, y]) => ({ t, x, y }));
    const formas = [
      ['Instituto de Química', 0.28, 0.34, 0.2, 0.06, '#d6dc8a'], ['Instituto de Química', 0.28, 0.42, 0.2, 0.05, '#d6dc8a'], ['Instituto de Química', 0.5, 0.42, 0.14, 0.05, '#d6dc8a'], ['SALAS DE AULA', 0.28, 0.5, 0.2, 0.05, '#d6dc8a'], ['SALAS DE AULA', 0.28, 0.57, 0.2, 0.05, '#d6dc8a'],
      ['Instituto de Física\n43 132', 0.5, 0.5, 0.15, 0.04, '#1f4f8c', '#fff'], ['43 133', 0.5, 0.56, 0.15, 0.035, '#1f4f8c', '#fff'], ['43 134', 0.5, 0.64, 0.15, 0.035, '#1f4f8c', '#fff'], ['43 135', 0.5, 0.72, 0.15, 0.035, '#1f4f8c', '#fff'], ['Instituto de Física\n43 125', 0.28, 0.64, 0.2, 0.04, '#1f4f8c', '#fff'],
      ['43 173', 0.67, 0.5, 0.04, 0.035, '#1f4f8c', '#fff'], ['43 174', 0.67, 0.55, 0.04, 0.035, '#1f4f8c', '#fff'], ['43 175', 0.67, 0.6, 0.04, 0.035, '#1f4f8c', '#fff'], ['43 176', 0.67, 0.66, 0.04, 0.09, '#1f4f8c', '#fff'],
      ['ICTA', 0.4, 0.2, 0.18, 0.05, '#d6dc8a'], ['SALAS DE AULA', 0.4, 0.27, 0.18, 0.05, '#d6dc8a'], ['Instituto de Filosofia e Ciências Humanas', 0.3, 0.06, 0.2, 0.06, '#d6dc8a'], ['Instituto de Letras', 0.6, 0.34, 0.08, 0.1, '#e3e3dc'],
      ['Instituto de Geociências', 0.28, 0.72, 0.2, 0.04, '#e3e3dc'], ['Instituto de Geociências', 0.28, 0.8, 0.2, 0.04, '#e3e3dc'], ['Instituto de Geociências', 0.5, 0.8, 0.15, 0.04, '#e3e3dc'],
      ['Restaurante Universitário', 0.05, 0.46, 0.1, 0.12, '#b9cc34'], ['TERMINAIS DE TRANSPORTE COLETIVO', 0.66, 0.12, 0.16, 0.08, '#00000000', '#333'], ['Represa IPH', 0.78, 0.45, 0.2, 0.45, '#7ccfc3', '#234'],
    ].map(([t, x, y, w, h, cor, tc]) => ({ t, x, y, w, h, cor, tc: tc || '#333' }));
    return {
      dims: { W: 0.73, H: 1.063, prof: 0.016, chapa: 0.0015, recuo: 0.034, moldura: 0.007, mdf: 0.012, chao: 1.085 },
      cores: { caixa: '#f1f1ec', moldura: '#f4f4f0', mdf: '#f0efe8' },
      secoes: [
        { tipo: 'cabecalho', alt: 0.12, fundo: AZUL, logo: 'ufrgs', logoTexto: 'UFRGS\nUNIVERSIDADE FEDERAL\nDO RIO GRANDE DO SUL', titulo: 'INSTITUTO DE FÍSICA', cor: '#ffffff' },
        { tipo: 'faixa', alt: 0.34, fundo: VERDE, titulo: 'SETOR 1 - Prédio 43 132 - Andar L2', descricao: 'Setor de Eletrônica\nSetor de Informática\n\nLaboratórios de Ensino Avançado\n\nSecretaria da Física Experimental\nSalas de Professores', cor: '#ffffff', linhaCor: '#ffffff' },
        { tipo: 'planta', alt: 0.27, fundo: AZUL, modo: 'estatico', salas, numeros, aqui: { x: 0.8, y: 0.5, rot: 0, tam: 0.8, texto: 'Você está aqui', cor: '#e8412c' } },
        { tipo: 'linha', alt: 0.27, pesos: [0.58, 0.42], cols: [
          { tipo: 'diretorio', fundo: AZUL, titulo: 'DIRETÓRIO - INSTITUTO DE FÍSICA', colunas: 2, predios: [
            P('Prédio', '43 125', [A('H1', '(1º andar)', ['Laboratórios de Ensino', 'Oficina Mecânica para o Ensino', 'Anfiteatro'])]),
            P('Prédio', '43 132', [A('L1', '(1º andar)', ['Laboratório de Física-Química de Superfícies e Interfaces Sólidas', 'Laboratório de Magnetismo - Anexo', 'Laboratório de Altas Pressões e Materiais Avançados - Anexo 1', 'Difratometria de Raios-x', 'Oficina de Vidros', 'Setor de Compras, Almoxarifado', 'Oficina Mecânica', 'Incubadora Tecnológica Hestia']), A('L2', '(2º andar)', ['Setor de Eletrônica', 'Setor de Informática', 'Laboratórios de Ensino Avançado', 'Secretaria da Física Experimental', 'Salas de Professores'])]),
            P('Prédio', '43 133', [A('M1', '(1º andar)', ['Laboratório de Altas Pressões e Materiais Avançados', 'Laboratório de Magnetismo', 'Laboratório de Nanoscopia de Superfícies', 'Laboratório de Laser e Óptica', 'Salas de Professores', 'Salas de Alunos de Pós-graduação']), A('M2', '(2º andar)', ['Grupos de Pesquisa em: Física Computacional', 'Física de Hádrons', 'Fenomenologia de Partículas de Altas Energias', 'Ensino de Física', 'Salas de Professores', 'Salas de Alunos de Pós-graduação'])]),
            P('Prédio', '43 134', [A('N1', '(1º andar)', ['Laboratório de Astrofísica', 'Laboratório de Supercondutividade e Magnetismo', 'Laboratório de Espectroscopia Mössbauer', 'Laboratório de Conformação Nanométrica', 'Salas de Professores', 'Salas de Alunos de Pós-graduação']), A('N2', '(2º andar)', ['Grupos de Pesquisa em: Sistemas Complexos', 'Modelos Teóricos e Computacionais', 'Física de Plasmas', 'Teoria Quântica de Campos e Física-Matemática', 'Secretaria da Pesquisa Teórica', 'Salas de Professores'])]),
            P('Prédio', '43 135', [A('O1', '(1º andar)', ['Biblioteca do Instituto de Física']), A('O2', '(2º andar)', ['Anfiteatro Antônio Estevam Pinheiro Cabral', 'Centro de Referência para o Ensino de Física - CREF', 'Salas de Alunos de Pós-Graduação'])]),
            P('Prédio', '43 173', [A('NI1', '(1º andar)', ['Laboratório de Fabricação de Nanoestruturas', 'Laboratório de Caracterização de Materiais por Raios-x']), A('NI2', '(2º andar)', ['Laboratório de Radiação', 'Serviço de Proteção Radiológica da UFRGS', 'Salas de Professores', 'Salas de Alunos de Pós-Graduação']), A('NI3', '(3º andar)', ['Laboratório de Microanálise', 'Laboratório de Espectroscopia de Elétrons'])]),
            P('Prédio', '43 175', [A('NJ1', '(1º andar)', ['Criogenia']), A('NJ2', '(2º andar)', ['Laboratório de Micro Eletrônica'])]),
            P('Prédio', '43 176', [A('A', 'ADMINISTRAÇÃO', ['Direção', 'Secretaria Única', 'Secretaria Geral', 'Departamento de Física', 'Departamento de Astronomia', 'Comissão de Graduação', 'Programa de Pós-Graduação em Física', 'Programa de Pós-Graduação em Ensino de Física', 'Laboratório de Implantação Iônica', 'Grupos de Pesquisa em: Física Estatística', 'Física Teórica da Matéria Condensada', 'Teoria Quântica de Campos', 'Laboratório Astrofísico de Observação Remota', 'Salas de Professores'])]),
            P('Prédio', '43 164', [A('D1', '(1º andar)', ['Reprografia']), A('D2', '(2º andar)', ['Diretório Acadêmico dos Estudantes de Física (DAEF)'])]),
          ] },
          { tipo: 'mapa', fundo: '#f3f3ee', modo: 'estatico', formas, destaque: 'Física|43 1', raio: 120, norte: { x: 0.9, y: 0.1, ang: -35 }, aqui: { x: 0.655, y: 0.515, rot: 40, tam: 0.8, texto: 'Você está aqui', cor: '#e8412c' } },
        ] },
      ],
    };
  }
  const PAD = exemploIF();
  function dados(o) { const d = (o && o.placa368) || {}; const p = clone(PAD); return { dims: Object.assign(p.dims, d.dims || {}), cores: Object.assign(p.cores, d.cores || {}), secoes: Array.isArray(d.secoes) ? d.secoes : p.secoes }; }

  /* ─────────────────────────── imagens (dataURL) ─────────────────────────── */
  const IMG = new Map();
  function imagem(src, aoCarregar) { if (!src) return null; let it = IMG.get(src); if (!it) { const im = new Image(); it = { im, ok: false, cbs: new Set() }; IMG.set(src, it); im.onload = () => { it.ok = true; it.cbs.forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); it.cbs.clear(); }; im.src = src; } if (it.ok) return it.im; if (aoCarregar) it.cbs.add(aoCarregar); return null; }

  /* ─────────────────────────── desenho (o MESMO na textura 3D e na prévia do editor) ─────────────────────────── */
  function quebrar(g, txt, larg) { const out = []; String(txt || '').split('\n').forEach((par) => { let l = ''; par.split(' ').forEach((w) => { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > larg && l) { out.push(l); l = w; } else l = t; }); out.push(l); }); return out; }
  function caixaTexto(g, t, x, y, w, h, cor, fs0, peso) {
    let fs = fs0, ls; for (let i = 0; i < 12; i++) { g.font = (peso || '') + ' ' + fs.toFixed(1) + 'px Arial, sans-serif'; ls = quebrar(g, t, w * 0.92); if (ls.length * fs * 1.1 <= h * 0.92 || fs < 4) break; fs *= 0.85; }
    g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle'; const y0 = y + h / 2 - (ls.length - 1) * fs * 0.55; ls.forEach((l, i) => g.fillText(l, x + w / 2, y0 + i * fs * 1.1));
  }
  /** o conjunto "você está aqui": ponto + seta apontando para ele + texto; (px,py) = o ponto; rot em graus; s = escala em px */
  function aqui(g, px, py, a, s) {
    if (!a) return; const cor = a.cor || '#e8412c', k = s * (+a.tam || 1);
    g.save(); g.translate(px, py); g.rotate(-(+a.rot || 0) * Math.PI / 180);   /* giro positivo = anti-horário (como no papel) */
    g.fillStyle = cor; g.beginPath(); g.arc(0, 0, k * 0.09, 0, 6.283); g.fill();
    g.strokeStyle = cor; g.lineWidth = k * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * 0.55, 0); g.lineTo(k * 0.18, 0); g.stroke();   /* haste: vem da direita */
    g.beginPath(); g.moveTo(k * 0.14, 0); g.lineTo(k * 0.32, -k * 0.16); g.lineTo(k * 0.32, k * 0.16); g.closePath(); g.fill();   /* ponta: aponta para o ponto */
    g.font = 'bold ' + (k * 0.17).toFixed(1) + 'px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(a.texto == null ? 'Você está aqui' : a.texto, k * 0.18, -k * 0.13);
    g.restore();
  }
  function norte(g, px, py, n, s) {
    if (!n) return; g.save(); g.translate(px, py); g.rotate((+n.ang || 0) * Math.PI / 180); g.strokeStyle = '#222'; g.fillStyle = '#fff'; g.lineWidth = Math.max(1, s * 0.04);
    g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(s * 0.18, s * 0.1); g.lineTo(0, 0); g.lineTo(-s * 0.18, s * 0.1); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#222'; g.font = 'bold ' + (s * 0.3).toFixed(1) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('N', 0, s * 0.15); g.restore();
  }
  function logoUFRGS(g, x, y, h, t, cor) {
    g.save(); g.fillStyle = '#e03a2e'; g.beginPath(); g.moveTo(x + h * 0.32, y + h * 0.05); g.quadraticCurveTo(x + h * 0.52, y + h * 0.2, x + h * 0.38, y + h * 0.35); g.quadraticCurveTo(x + h * 0.32, y + h * 0.25, x + h * 0.26, y + h * 0.35); g.quadraticCurveTo(x + h * 0.16, y + h * 0.18, x + h * 0.32, y + h * 0.05); g.fill();
    const ls = String(t || '').split('\n'); g.fillStyle = cor; g.textBaseline = 'top'; g.textAlign = 'left';
    ls.forEach((l, i) => { g.font = (i === 0 ? 'bold ' + (h * 0.26).toFixed(1) : 'bold ' + (h * 0.095).toFixed(1)) + 'px Arial, sans-serif'; g.fillText(l, x, y + (i === 0 ? h * 0.38 : h * 0.66 + (i - 1) * h * 0.11)); }); g.restore();
  }
  function secaoDesenhar(g, sec, x, y, w, h, ctx) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (sec.fundo) { g.fillStyle = sec.fundo; g.fillRect(x, y, w, h); }
    const U = Math.min(w, ctx.W) / 100;   /* 1 % da largura da placa */
    const T = sec.tipo;
    if (T === 'cabecalho') {
      if (sec.logo === 'ufrgs') logoUFRGS(g, x + w * 0.04, y + h * 0.1, h * 0.8, sec.logoTexto, sec.cor || '#fff');
      else if (sec.logo === 'imagem' && sec.img) { const im = imagem(sec.img, ctx.recarregar); if (im) { const s = Math.min(h * 0.8 / im.height, w * 0.3 / im.width); g.drawImage(im, x + w * 0.04, y + h * 0.1, im.width * s, im.height * s); } }
      g.fillStyle = sec.cor || '#fff'; g.font = 'bold ' + (h * 0.3).toFixed(1) + 'px Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(sec.titulo || '', x + w * 0.96, y + h * 0.55);
    } else if (T === 'faixa') {
      const ht = h * 0.2; g.strokeStyle = sec.linhaCor || '#fff'; g.lineWidth = Math.max(1.5, h * 0.012);
      g.beginPath(); g.moveTo(x, y + g.lineWidth / 2); g.lineTo(x + w, y + g.lineWidth / 2); g.moveTo(x, y + ht); g.lineTo(x + w, y + ht); g.stroke();
      g.fillStyle = sec.cor || '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'bold ' + (ht * 0.48).toFixed(1) + 'px Arial, sans-serif'; g.fillText(sec.titulo || '', x + w * 0.04, y + ht * 0.55);
      const ls = String(sec.descricao || '').split('\n'), fs = Math.min(ht * 0.36, (h - ht) * 0.85 / Math.max(1, ls.length) / 1.25); g.font = 'bold ' + fs.toFixed(1) + 'px Arial, sans-serif'; g.textBaseline = 'top';
      ls.forEach((l, i) => g.fillText(l, x + w * 0.04, y + ht + h * 0.06 + i * fs * 1.25));
    } else if (T === 'planta' || T === 'mapa') {
      const dyn = sec.modo === 'dinamico' && ctx.gerar ? ctx.gerar(sec, w, h) : null;
      const im = dyn ? dyn.cv : (sec.img ? imagem(sec.img, ctx.recarregar) : null);
      if (im) { g.drawImage(im, x, y, w, h); }
      else if (T === 'planta') {
        g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, U * 0.12);
        (sec.salas || []).forEach((s) => { g.fillStyle = s.cor || '#f7f8f8'; g.fillRect(x + s.x * w, y + s.y * h, s.w * w, s.h * h); g.strokeRect(x + s.x * w, y + s.y * h, s.w * w, s.h * h); if (s.t) caixaTexto(g, s.t, x + s.x * w, y + s.y * h, s.w * w, s.h * h, '#1c2b36', U * 1.3); });
        g.fillStyle = '#f5d000'; (sec.salas || []).filter((s) => s.y > 0.6).forEach((s) => g.fillRect(x + (s.x) * w - U * 0.4, y + (s.y + s.h) * h - U * 0.2, U * 0.8, U * 0.8));   /* tachinhas amarelas */
        g.fillStyle = '#ffffff'; g.font = 'bold ' + (U * 1.4).toFixed(1) + 'px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; (sec.numeros || []).forEach((n) => g.fillText(n.t, x + n.x * w, y + n.y * h));
      } else {
        (sec.formas || []).forEach((f) => { g.fillStyle = f.cor || '#ddd'; g.fillRect(x + f.x * w, y + f.y * h, f.w * w, f.h * h); if (f.t) caixaTexto(g, f.t, x + f.x * w, y + f.y * h, f.w * w, f.h * h, f.tc || '#333', U * 1.5, 'bold'); });
      }
      const pa = dyn && dyn.aqui ? dyn.aqui : sec.aqui;
      if (sec.aqui && pa) aqui(g, x + pa.x * w, y + pa.y * h, Object.assign({}, sec.aqui, { x: pa.x, y: pa.y }), Math.min(w, h) * 0.32);
      if (T === 'mapa' && sec.norte) norte(g, x + sec.norte.x * w, y + sec.norte.y * h, sec.norte, Math.min(w, h) * 0.14);
    } else if (T === 'diretorio') {
      g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = 'bold ' + (h * 0.055).toFixed(1) + 'px Arial, sans-serif'; g.fillText(sec.titulo || '', x + w * 0.03, y + h * 0.03);
      const n = Math.max(1, +sec.colunas || 2), cw = (w * 0.96) / n, preds = sec.predios || [];
      /* distribui os prédios nas colunas pelo número de linhas */
      const linhasDe = (p) => 1.4 + p.andares.reduce((s, a) => s + 1 + Math.ceil(a.itens.length / 2), 0);
      const tot = preds.reduce((s, p) => s + linhasDe(p), 0), alvo = tot / n; const cols = Array.from({ length: n }, () => []); let ci = 0, acc = 0;
      preds.forEach((p) => { if (acc + linhasDe(p) / 2 > alvo && ci < n - 1) { ci++; acc = 0; } cols[ci].push(p); acc += linhasDe(p); });
      const maxL = Math.max(...cols.map((c) => c.reduce((s, p) => s + linhasDe(p), 0)), 1), lh = Math.min(h * 0.86 / maxL, h * 0.05);
      cols.forEach((c, i) => { let yy = y + h * 0.12; const x0 = x + w * 0.02 + i * cw, cwi = cw * 0.94;
        c.forEach((p) => {
          g.fillStyle = '#f2d43a'; g.font = 'bold ' + (lh * 0.95).toFixed(1) + 'px Arial'; g.textAlign = 'left'; g.fillText(p.nome || '', x0, yy); g.textAlign = 'right'; g.fillText(p.numero || '', x0 + cwi, yy); yy += lh * 1.05;
          g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, lh * 0.08); g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + cwi, yy); g.stroke(); yy += lh * 0.3;
          const nA = p.andares.length, aw = cwi / Math.max(1, Math.min(2, nA)); let ymax = yy;
          p.andares.forEach((a, j) => { const ax = x0 + (j % 2) * aw; let ay = yy + Math.floor(j / 2) * 0; g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = 'bold ' + (lh * 0.9).toFixed(1) + 'px Arial'; g.fillText(a.id, ax, ay); const wid = g.measureText(a.id + ' ').width; g.font = (lh * 0.55).toFixed(1) + 'px Arial'; g.fillText(a.sub || '', ax + wid, ay + lh * 0.25); ay += lh;
            g.font = (lh * 0.5).toFixed(1) + 'px Arial'; a.itens.forEach((t) => { const ls = quebrar(g, t, aw * 0.95); ls.forEach((l) => { g.fillText(l, ax, ay); ay += lh * 0.55; }); }); ymax = Math.max(ymax, ay); });
          yy = ymax + lh * 0.4; });
      });
    } else if (T === 'imagem') {
      const im = sec.img ? imagem(sec.img, ctx.recarregar) : null;
      if (im) { const s = sec.ajuste === 'cobrir' ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); }
      else caixaTexto(g, '🖼️ (sem imagem — use "Do Escritório" ou "Imagem…")', x, y, w, h, '#888', U * 2);
    } else if (T === 'linha') {
      const cols = sec.cols || [], pes = sec.pesos && sec.pesos.length === cols.length ? sec.pesos : cols.map(() => 1), tp = pes.reduce((a, b) => a + (+b || 0), 0) || 1; let xx = x;
      cols.forEach((c, i) => { const cw = w * (+pes[i] || 0) / tp; secaoDesenhar(g, c, xx, y, cw, h, ctx); xx += cw; });
    }
    if (ctx.sel === sec) { g.strokeStyle = '#ff2fd0'; g.lineWidth = 4; g.setLineDash([10, 6]); g.strokeRect(x + 2, y + 2, w - 4, h - 4); }
    if (ctx.rects) ctx.rects.push({ sec, x, y, w, h });
    g.restore();
  }
  function desenhar(g, W, H, d, ctx) {
    ctx = Object.assign({ W }, ctx || {}); const tot = d.secoes.reduce((s, x) => s + (+x.alt || 0.1), 0) || 1; let y = 0;
    g.fillStyle = AZUL; g.fillRect(0, 0, W, H);
    d.secoes.forEach((s) => { const h = H * (+s.alt || 0.1) / tot; secaoDesenhar(g, s, 0, y, W, h, ctx); y += h; });
    g.fillStyle = '#ffffff'; d.secoes.slice(0, -1).reduce((yy, s) => { const y2 = yy + H * (+s.alt || 0.1) / tot; return y2; }, 0);
  }

  /* ─────────────────────────── modo dinâmico: "foto" de cima do mapa 2D ─────────────────────────── */
  function mapaAtual() { try { if (window.MapView && MapView._map && MapView._map.walls) return MapView._map; } catch (e) { /* ignora */ } try { if (window.View3D && View3D._map) return View3D._map; const E = window.View3D && View3D._engine; if (E && E.mapData) return E.mapData; } catch (e) { /* ignora */ } try { const M = window.MapView; return M && (M._map || M.map) || null; } catch (e) { return null; } }
  function abaDaCamada(m, layerId) {
    const LT = window.LayerTree, l = (m.layers || []).find((x) => x.id === layerId); if (!l || !LT) return null;
    let n = LT.no(m, l.grupoPai); let g = 0; while (n && n.tipo !== 'aba' && g++ < 40) n = LT.no(m, n.pai); return n && n.tipo === 'aba' ? n : null;
  }
  function abasComCaixa(m) {
    const out = new Map(); const add = (lid, x, y) => { const a = abaDaCamada(m, lid); if (!a) return; let b = out.get(a.id); if (!b) { b = { aba: a, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; out.set(a.id, b); } b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); };
    (m.walls || []).forEach((w) => { add(w.layerId, w.x1, w.y1); add(w.layerId, w.x2, w.y2); });
    return [...out.values()].filter((b) => b.x1 > b.x0 && b.y1 > b.y0);
  }
  const DYN = new Map();
  function gerarDinamico(sec, obj, W, H) {
    const m = mapaAtual(); if (!m || !obj) return null;
    const sig = [sec.tipo, sec.destaque, sec.raio, sec.aba, Math.round(W), Math.round(H), obj.x, obj.y, obj.piso, (m.walls || []).length, (m.textos || []).length, (m.camadasNos || []).map((n) => n.nome).join('|')].join(';');
    const ant = DYN.get(obj.id + sec.tipo); if (ant && ant.sig === sig) return ant;
    const cv = document.createElement('canvas'); cv.width = Math.max(64, Math.round(W)); cv.height = Math.max(64, Math.round(H)); const g = cv.getContext('2d');
    const minha = abaDaCamada(m, obj.layerId), caixas = abasComCaixa(m);
    let rx0, ry0, rx1, ry1, walls;
    if (sec.tipo === 'planta') {
      const alvo = sec.aba ? caixas.find((b) => b.aba.nome === sec.aba) : caixas.find((b) => minha && b.aba.id === minha.id);
      const piso = (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(obj) : (obj.piso || 0)); walls = (m.walls || []).filter((w) => (w.piso || 0) === piso && (!alvo || abaDaCamada(m, w.layerId) === alvo.aba));
      if (!walls.length) walls = (m.walls || []).filter((w) => Math.hypot((w.x1 + w.x2) / 2 - obj.x, (w.y1 + w.y2) / 2 - obj.y) < 25);
      rx0 = Math.min(...walls.map((w) => Math.min(w.x1, w.x2)), obj.x); rx1 = Math.max(...walls.map((w) => Math.max(w.x1, w.x2)), obj.x); ry0 = Math.min(...walls.map((w) => Math.min(w.y1, w.y2)), obj.y); ry1 = Math.max(...walls.map((w) => Math.max(w.y1, w.y2)), obj.y);
    } else {
      const re = (() => { const s = String(sec.destaque || '').trim(); if (!s) return null; try { return new RegExp(s.replace(/^\/|\/$/g, ''), 'i'); } catch (e) { return null; } })();
      const dest = caixas.filter((b) => re && re.test(b.aba.nome)); const R = +sec.raio || 120;
      if (dest.length) { rx0 = Math.min(...dest.map((b) => b.x0), obj.x); ry0 = Math.min(...dest.map((b) => b.y0), obj.y); rx1 = Math.max(...dest.map((b) => b.x1), obj.x); ry1 = Math.max(...dest.map((b) => b.y1), obj.y); }
      else { rx0 = obj.x - R / 2; rx1 = obj.x + R / 2; ry0 = obj.y - R / 2; ry1 = obj.y + R / 2; }
      walls = (m.walls || []);
    }
    if (!isFinite(rx0)) { rx0 = obj.x - 10; rx1 = obj.x + 10; ry0 = obj.y - 10; ry1 = obj.y + 10; }
    const mg = 0.08, sx = (cv.width * (1 - 2 * mg)) / Math.max(0.5, rx1 - rx0), sy = (cv.height * (1 - 2 * mg)) / Math.max(0.5, ry1 - ry0), s = Math.min(sx, sy);
    const ox = cv.width / 2 - (rx0 + rx1) / 2 * s, oy = cv.height / 2 - (ry0 + ry1) / 2 * s, P2 = (x, y) => [ox + x * s, oy + y * s];
    g.fillStyle = sec.tipo === 'planta' ? (sec.fundo || AZUL) : (sec.fundo || '#f3f3ee'); g.fillRect(0, 0, cv.width, cv.height);
    if (sec.tipo !== 'planta') {
      const re = (() => { try { return sec.destaque ? new RegExp(String(sec.destaque).replace(/^\/|\/$/g, ''), 'i') : null; } catch (e) { return null; } })();
      caixas.forEach((b) => { const [a0, b0] = P2(b.x0, b.y0), [a1, b1] = P2(b.x1, b.y1); if (a1 < 0 || b1 < 0 || a0 > cv.width || b0 > cv.height) return; const hl = re && re.test(b.aba.nome); g.fillStyle = hl ? '#1f4f8c' : '#d6dc8a'; g.fillRect(a0, b0, a1 - a0, b1 - b0); caixaTexto(g, b.aba.nome, a0, b0, a1 - a0, b1 - b0, hl ? '#fff' : '#333', Math.max(8, cv.width * 0.02), 'bold'); });
    }
    g.strokeStyle = sec.tipo === 'planta' ? '#ffffff' : 'rgba(60,60,60,.55)'; g.lineWidth = sec.tipo === 'planta' ? Math.max(1.5, s * 0.12) : Math.max(0.6, s * 0.08); g.beginPath();
    walls.forEach((w) => { const [a, b] = P2(w.x1, w.y1), [c, d] = P2(w.x2, w.y2); if (Math.max(a, c) < 0 || Math.min(a, c) > cv.width || Math.max(b, d) < 0 || Math.min(b, d) > cv.height) return; g.moveTo(a, b); g.lineTo(c, d); }); g.stroke();
    if (sec.tipo === 'planta') (m.textos || []).forEach((t) => { const [a, b] = P2(t.x, t.y); if (a < 0 || b < 0 || a > cv.width || b > cv.height || (t.piso || 0) !== (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(obj) : (obj.piso || 0))) return; g.fillStyle = '#ffffff'; g.font = 'bold ' + Math.max(8, cv.width * 0.016).toFixed(0) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t.content || '').slice(0, 40), a, b); });
    const [px, py] = P2(obj.x, obj.y);
    const out = { sig, cv, aqui: { x: px / cv.width, y: py / cv.height } }; DYN.set(obj.id + sec.tipo, out); if (DYN.size > 30) DYN.delete(DYN.keys().next().value); return out;
  }

  /* ─────────────────────────── textura da face ─────────────────────────── */
  const TEX = new Map();
  function texturaFace(T, d, obj, pxW) {
    const iw = d.dims.W - 2 * d.dims.recuo, ih = d.dims.H - 2 * d.dims.recuo, W = pxW || 1536, H = Math.round(W * ih / iw);
    const temDyn = JSON.stringify(d.secoes).indexOf('"dinamico"') >= 0;
    const k = JSON.stringify(d.secoes) + '|' + W + (temDyn ? '|' + obj.id + obj.x + ',' + obj.y : '');
    if (TEX.has(k)) return TEX.get(k);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    let pend = false; const recarregar = () => { if (pend) return; pend = true; setTimeout(() => { TEX.delete(k); refazer(obj.id); }, 30); };
    desenhar(g, W, H, d, { recarregar, gerar: (sec, w, h) => gerarDinamico(sec, obj, w, h) });
    const t = new T.CanvasTexture(cv); t.anisotropy = 8; if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    if (TEX.size > 16) { const k0 = TEX.keys().next().value; try { TEX.get(k0).dispose(); } catch (e) { /* ignora */ } TEX.delete(k0); }
    TEX.set(k, t); return t;
  }
  function refazer(id) { try { const E = window.View3D && View3D._engine, o = E && E.mapData && (E.mapData.objects || []).find((x) => x.id === id); if (o) E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }

  /* ─────────────────────────── 3D ─────────────────────────── */
  function build(Pc, ctx) {
    const { T, obj, engine, K } = ctx, d = dados(obj), D = d.dims, W = D.W, H = D.H, e = D.chapa, pf = D.prof, r = D.recuo, mo = D.moldura;
    const mCaixa = K.pintado ? K.pintado(parseInt(String(d.cores.caixa).slice(1), 16)) : K.plastico(0xf1f1ec, 0.5), mMold = K.pintado ? K.pintado(parseInt(String(d.cores.moldura).slice(1), 16)) : mCaixa, mMdf = K.plastico(parseInt(String(d.cores.mdf).slice(1), 16), 0.85);
    /* o objeto fica de costas na parede: frente = +z; o fundo da caixa encosta em z = −pf/2; altura do chão = model.y0 (dims.chao) */
    const z0 = -pf / 2;
    /* caixa: 4 paredes de chapa (1,5 mm × 1,6 cm) */
    Pc.caixa(W, e, pf, 0, H - e / 2, 0, mCaixa, { semArred: true }); Pc.caixa(W, e, pf, 0, e / 2, 0, mCaixa, { semArred: true });
    Pc.caixa(e, H - 2 * e, pf, -W / 2 + e / 2, H / 2, 0, mCaixa, { semArred: true }); Pc.caixa(e, H - 2 * e, pf, W / 2 - e / 2, H / 2, 0, mCaixa, { semArred: true });
    /* MDF preenchendo o vão, face pintada de branco a 2 mm da borda da frente */
    const mdf = Math.min(D.mdf, pf - 0.002); Pc.caixa(W - 2 * e, H - 2 * e, mdf, 0, H / 2, pf / 2 - 0.002 - mdf / 2, mMdf, { semArred: true });
    const zf = pf / 2 - 0.002;   /* frente do MDF */
    /* painel impresso (dentro da moldura) */
    const iw = W - 2 * r, ih = H - 2 * r;
    if (engine) { const m = new T.MeshStandardMaterial({ map: texturaFace(T, d, obj), roughness: 0.55, metalness: 0 }); const pg = new T.PlaneGeometry(iw - 0.002, ih - 0.002); Pc.add(pg, m, 0, H / 2, zf + 0.0012); }
    else Pc.caixa(iw, ih, 0.001, 0, H / 2, zf + 0.0006, K.plastico(0x1f4f6e, 0.6), { semArred: true });
    /* moldura em L (7 mm para fora × 7 mm para dentro), 4 peças com corte de 45° nos cantos */
    const lip = (len, inner) => { const s = new T.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(inner / 2, mo); s.lineTo(-inner / 2, mo); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false }); return g; };
    const ext = (len) => lip(len, len - 2 * mo);
    const ox = iw + 2 * mo * 0, oh = ih;   /* a borda de dentro da moldura coincide com o painel */
    const Lh = ox + 2 * mo, Lv = oh + 2 * mo, zl = zf + 0.0025;
    const gT = ext(Lh); gT.rotateZ(Math.PI); Pc.add(gT, mMold, 0, H / 2 + oh / 2 + mo, zl);           /* em cima (borda larga para fora) */
    const gB = ext(Lh); Pc.add(gB, mMold, 0, H / 2 - oh / 2 - mo, zl);                                 /* embaixo */
    const gL = ext(Lv); gL.rotateZ(-Math.PI / 2); Pc.add(gL, mMold, -ox / 2 - mo, H / 2, zl);           /* esquerda */
    const gR = ext(Lv); gR.rotateZ(Math.PI / 2); Pc.add(gR, mMold, ox / 2 + mo, H / 2, zl);             /* direita */
    /* parte da moldura que entra 7 mm (as abas que prendem o painel) */
    [[0, oh / 2 + 0.0005, ox, 0.001], [0, -oh / 2 - 0.0005, ox, 0.001]].forEach(([x, y, w, t]) => Pc.caixa(w, t, mo, x, H / 2 + y, zf - mo / 2 + 0.0025, mMold, { semArred: true }));
    [[-ox / 2 - 0.0005, 0, 0.001, oh], [ox / 2 + 0.0005, 0, 0.001, oh]].forEach(([x, y, t, h]) => Pc.caixa(t, h, mo, x, H / 2 + y, zf - mo / 2 + 0.0025, mMold, { semArred: true }));
    void z0;
  }

  /* ─────────────────────────── EDITOR DE PLACAS (modo à parte) ─────────────────────────── */
  const TIPOS_SEC = { cabecalho: 'Cabeçalho (logo + título)', faixa: 'Faixa (título + descrição)', planta: 'Planta de um prédio (com "você está aqui")', mapa: 'Mapa de cima (prédios, norte, "você está aqui")', diretorio: 'Diretório (prédios, andares, setores)', imagem: 'Imagem (do Escritório ou de um arquivo)', linha: 'Linha (seções lado a lado)' };
  function secNova(t) {
    const base = { tipo: t, alt: 0.2, fundo: t === 'faixa' ? VERDE : t === 'mapa' ? '#f3f3ee' : AZUL };
    if (t === 'cabecalho') Object.assign(base, { alt: 0.12, logo: 'nenhum', logoTexto: '', titulo: 'TÍTULO', cor: '#ffffff' });
    if (t === 'faixa') Object.assign(base, { titulo: 'Título', descricao: 'Descrição', cor: '#ffffff', linhaCor: '#ffffff' });
    if (t === 'planta') Object.assign(base, { modo: 'dinamico', salas: [], numeros: [], aqui: { x: 0.5, y: 0.5, rot: 0, tam: 1, texto: 'Você está aqui', cor: '#e8412c' } });
    if (t === 'mapa') Object.assign(base, { modo: 'dinamico', formas: [], destaque: '', raio: 120, norte: { x: 0.9, y: 0.12, ang: 0 }, aqui: { x: 0.5, y: 0.5, rot: 40, tam: 0.8, texto: 'Você está aqui', cor: '#e8412c' } });
    if (t === 'diretorio') Object.assign(base, { titulo: 'DIRETÓRIO', colunas: 2, predios: [P('Prédio', '00 000', [A('A1', '(1º andar)', ['Setor'])])] });
    if (t === 'imagem') Object.assign(base, { img: '', ajuste: 'conter' });
    if (t === 'linha') Object.assign(base, { pesos: [0.5, 0.5], cols: [secNova('diretorio'), secNova('mapa')] });
    return base;
  }
  let aberto = null;
  function abrirEditor(obj, salvar) {
    if (aberto) { try { aberto.remove(); } catch (e) { /* ignora */ } }
    const d = dados(obj); let sel = null, caminho = [];
    const J = document.createElement('div'); aberto = J; J.className = 'pm368';
    J.innerHTML = '<style>.pm368{position:fixed;inset:0;z-index:2147482900;background:#0b1220;color:#e2e8f0;display:flex;flex-direction:column;font:13px system-ui,sans-serif}.pm368 .cab{display:flex;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid #334155;flex-wrap:wrap}.pm368 .corpo{flex:1;display:flex;min-height:0}.pm368 .esq{width:270px;overflow:auto;border-right:1px solid #334155;padding:6px}.pm368 .meio{flex:1;display:flex;align-items:center;justify-content:center;min-width:0;background:#1a2333;position:relative}.pm368 .dir{width:360px;overflow:auto;border-left:1px solid #334155;padding:8px}.pm368 select{width:auto;max-width:100%}.pm368 button,.pm368 select{background:#1e293b;color:inherit;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer;font:inherit}.pm368 button:hover{border-color:#60a5fa}.pm368 .it{display:flex;gap:4px;align-items:center;padding:3px 4px;border-radius:6px;cursor:pointer}.pm368 .it.sel{background:#1d4ed8}.pm368 label{display:flex;flex-direction:column;gap:2px;margin:5px 0;font-size:12px}.pm368 input,.pm368 textarea{background:#0f172a;color:inherit;border:1px solid #475569;border-radius:5px;padding:3px 5px;font:12px ui-monospace,monospace}.pm368 textarea{min-height:70px;resize:vertical}.pm368 canvas{max-width:100%;max-height:100%;box-shadow:0 0 0 6px #f1f1ec,0 8px 30px rgba(0,0,0,.6);cursor:crosshair}.pm368 .dica{font-size:11px;opacity:.75;margin:4px 0}</style>'
      + '<div class="cab"><b style="font-size:15px">🗺️ Editor de placas</b><span class="dica" style="flex:1">Seções empilhadas de cima para baixo · clique na prévia para escolher a seção (e para pôr o ponto do "você está aqui")</span>'
      + '<select data-a="exemplo"><option value="">📋 Começar de um exemplo…</option><option value="if">Quadro do Instituto de Física</option><option value="branco">Em branco (cabeçalho + faixa + mapa dinâmico)</option></select>'
      + '<button data-a="salvar" style="background:#15803d">✔ Aplicar na placa</button><button data-a="fechar">✕ Fechar</button></div>'
      + '<div class="corpo"><div class="esq"></div><div class="meio"><canvas width="730" height="1063"></canvas></div><div class="dir"></div></div>';
    document.body.appendChild(J);
    const cv = J.querySelector('canvas'), esq = J.querySelector('.esq'), dir = J.querySelector('.dir');
    let rects = [];
    const pre = () => { const D = d.dims, iw = D.W - 2 * D.recuo, ih = D.H - 2 * D.recuo; cv.width = 900; cv.height = Math.round(900 * ih / iw); const g = cv.getContext('2d'); rects = []; desenhar(g, cv.width, cv.height, d, { sel, rects, recarregar: () => setTimeout(pre, 20), gerar: (sec, w, h) => gerarDinamico(sec, obj, w, h) }); };
    const todas = () => { const out = []; const rec = (arr, pai) => arr.forEach((s, i) => { out.push({ s, arr, i, pai }); if (s.tipo === 'linha') rec(s.cols || [], s); }); rec(d.secoes, null); return out; };
    const lista = () => {
      esq.innerHTML = '<div class="dica">Seções (↑↓ ordem; ✕ exclui)</div>' + todas().map((t, k) => '<div class="it' + (t.s === sel ? ' sel' : '') + '" data-k="' + k + '" style="margin-left:' + (t.pai ? 16 : 0) + 'px"><span style="flex:1">' + esc((TIPOS_SEC[t.s.tipo] || t.s.tipo).split(' (')[0]) + (t.s.titulo ? ' — ' + esc(String(t.s.titulo).slice(0, 18)) : '') + '</span><button data-m="-1" title="Subir">↑</button><button data-m="1" title="Descer">↓</button><button data-x title="Excluir">✕</button></div>').join('')
        + '<div style="margin-top:8px"><select data-a="nova"><option value="">➕ Nova seção…</option>' + Object.keys(TIPOS_SEC).map((k) => '<option value="' + k + '">' + TIPOS_SEC[k] + '</option>').join('') + '</select></div>'
        + '<div class="dica" style="margin-top:10px">A nova seção entra depois da selecionada (dentro da Linha, se a selecionada for uma coluna).</div>';
    };
    const campo = (rot, k, v, tipo, ex) => '<label>' + rot + (tipo === 'area' ? '<textarea data-k="' + k + '">' + esc(v) + '</textarea>' : '<input data-k="' + k + '" type="' + (tipo || 'text') + '" value="' + esc(v) + '" ' + (ex || '') + '>') + '</label>';
    const painel = () => {
      const D = d.dims;
      let h = '<details' + (sel ? '' : ' open') + '><summary><b>📐 Placa (caixa, moldura, MDF, altura)</b></summary>'
        + ['W:Largura total (m)', 'H:Altura total (m)', 'prof:Profundidade da caixa (m)', 'chapa:Chapa da caixa (m)', 'recuo:Recuo até a moldura (m)', 'moldura:Moldura em L (m)', 'mdf:Espessura do MDF (m)', 'chao:Do chão até a base (m)'].map((p) => { const [k, r] = p.split(':'); return campo(r, 'dims.' + k, D[k], 'number', 'step="0.0005"'); }).join('')
        + campo('Cor da caixa', 'cores.caixa', d.cores.caixa, 'color') + campo('Cor da moldura', 'cores.moldura', d.cores.moldura, 'color') + campo('Cor do MDF', 'cores.mdf', d.cores.mdf, 'color') + '</details>';
      if (sel) {
        const s = sel; h += '<div style="margin-top:8px"><b>' + esc(TIPOS_SEC[s.tipo] || s.tipo) + '</b></div>' + campo('Altura (peso)', 'alt', s.alt, 'number', 'step="0.01"') + (s.tipo !== 'linha' ? campo('Cor de fundo', 'fundo', s.fundo || '#1f4f6e', 'color') : '');
        if (s.tipo === 'cabecalho') h += '<label>Logo<select data-k="logo"><option value="nenhum"' + (s.logo === 'nenhum' ? ' selected' : '') + '>Nenhum</option><option value="ufrgs"' + (s.logo === 'ufrgs' ? ' selected' : '') + '>Chama + texto (UFRGS)</option><option value="imagem"' + (s.logo === 'imagem' ? ' selected' : '') + '>Imagem…</option></select></label>' + campo('Texto do logo', 'logoTexto', s.logoTexto, 'area') + campo('Título', 'titulo', s.titulo) + campo('Cor do texto', 'cor', s.cor, 'color');
        if (s.tipo === 'faixa') h += campo('Título', 'titulo', s.titulo) + campo('Descrição (uma linha por Enter)', 'descricao', s.descricao, 'area') + campo('Cor do texto', 'cor', s.cor, 'color') + campo('Cor dos filetes', 'linhaCor', s.linhaCor, 'color');
        if (s.tipo === 'planta' || s.tipo === 'mapa') {
          h += '<label>Modo<select data-k="modo"><option value="estatico"' + (s.modo !== 'dinamico' ? ' selected' : '') + '>Estático (o que está gravado)</option><option value="dinamico"' + (s.modo === 'dinamico' ? ' selected' : '') + '>Dinâmico (gerado do mapa, pela posição da placa)</option></select></label>'
            + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button data-a="assar" title="Grava o desenho gerado como imagem e passa para Estático">📌 Assar (tornar estático)</button>' + (s.img ? '<button data-a="semimg" title="Tira a imagem assada e volta ao desenho por dados">🧽 Tirar a imagem</button>' : '') + '</div>';
          if (s.tipo === 'planta') h += campo('Aba (prédio) no dinâmico — vazio = a aba da placa', 'aba', s.aba || '');
          if (s.tipo === 'mapa') h += campo('Prédios em destaque (nomes de aba; "a|b" ou /regex/)', 'destaque', s.destaque || '') + campo('Raio sem destaque (m)', 'raio', s.raio || 120, 'number') + campo('Norte: giro (°)', 'norte.ang', (s.norte || {}).ang || 0, 'number') + campo('Norte: posição x (0–1)', 'norte.x', (s.norte || {}).x, 'number', 'step="0.01"') + campo('Norte: posição y (0–1)', 'norte.y', (s.norte || {}).y, 'number', 'step="0.01"');
          const a = s.aqui || {}; h += '<div style="margin-top:6px"><b>📍 Você está aqui</b> <span class="dica">(o ponto; a seta aponta para ele)</span></div>' + campo('Texto', 'aqui.texto', a.texto == null ? 'Você está aqui' : a.texto) + campo('Giro do conjunto (°)', 'aqui.rot', a.rot || 0, 'number') + campo('Tamanho', 'aqui.tam', a.tam || 1, 'number', 'step="0.05"') + campo('Cor', 'aqui.cor', a.cor || '#e8412c', 'color') + campo('Ponto x (0–1, estático)', 'aqui.x', a.x, 'number', 'step="0.005"') + campo('Ponto y (0–1, estático)', 'aqui.y', a.y, 'number', 'step="0.005"');
          h += campo(s.tipo === 'planta' ? 'Salas (JSON: [{x,y,w,h,t}] em 0–1)' : 'Formas (JSON: [{x,y,w,h,cor,t,tc}] em 0–1)', s.tipo === 'planta' ? 'json:salas' : 'json:formas', JSON.stringify(s.tipo === 'planta' ? s.salas || [] : s.formas || []), 'area');
          if (s.tipo === 'planta') h += campo('Números (JSON: [{x,y,t}])', 'json:numeros', JSON.stringify(s.numeros || []), 'area');
        }
        if (s.tipo === 'diretorio') h += campo('Título', 'titulo', s.titulo) + campo('Colunas', 'colunas', s.colunas || 2, 'number', 'min="1" max="4"') + '<div class="dica">Prédios em texto: "Prédio | 43 132" numa linha; depois "L1 | (1º andar)"; depois um setor por linha começando com "- ". Linha em branco separa os prédios.</div>' + campo('Prédios, andares e setores', 'dir:predios', dirTexto(s.predios || []), 'area', '');
        if (s.tipo === 'imagem' || s.tipo === 'cabecalho' || s.tipo === 'planta' || s.tipo === 'mapa') h += '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button data-a="escritorio" title="Abre o Desenho do Escritório; o que for feito lá vira a imagem desta seção">🖌️ Do Escritório (Desenho)…</button><label style="display:inline-flex;margin:0"><span class="btn" style="border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer">🖼️ Imagem…</span><input type="file" data-a="arquivo" accept="image/*" style="display:none"></label></div>' + (s.tipo === 'imagem' ? '<label>Ajuste<select data-k="ajuste"><option value="conter"' + (s.ajuste !== 'cobrir' ? ' selected' : '') + '>Conter</option><option value="cobrir"' + (s.ajuste === 'cobrir' ? ' selected' : '') + '>Cobrir</option></select></label>' : '');
        if (s.tipo === 'linha') h += campo('Larguras das colunas (pesos, separados por vírgula)', 'pesos', (s.pesos || []).join(', '));
      } else h += '<div class="dica" style="margin-top:8px">Escolha uma seção na lista ou clique nela na prévia.</div>';
      dir.innerHTML = h;
    };
    const tudo = () => { lista(); painel(); pre(); };
    function dirTexto(ps) { return ps.map((p) => [p.nome + ' | ' + p.numero].concat(...p.andares.map((a) => [a.id + ' | ' + (a.sub || '')].concat(a.itens.map((t) => '- ' + t)))).join('\n')).join('\n\n'); }
    function dirLer(t) { return String(t).split(/\n\s*\n/).map((b) => { const ls = b.split('\n').map((l) => l.trim()).filter(Boolean); if (!ls.length) return null; const [nome, numero] = ls[0].split('|').map((x) => x.trim()); const p = { nome: nome || '', numero: numero || '', andares: [] }; ls.slice(1).forEach((l) => { if (/^-/.test(l)) { if (!p.andares.length) p.andares.push({ id: '', sub: '', itens: [] }); p.andares[p.andares.length - 1].itens.push(l.replace(/^-\s*/, '')); } else { const [id, sub] = l.split('|').map((x) => x.trim()); p.andares.push({ id: id || '', sub: sub || '', itens: [] }); } }); return p; }).filter(Boolean); }
    const set = (o, k, v) => { const ps = k.split('.'); let x = o; ps.slice(0, -1).forEach((p) => { if (!x[p] || typeof x[p] !== 'object') x[p] = {}; x = x[p]; }); x[ps[ps.length - 1]] = v; };
    dir.addEventListener('change', (e) => {
      const k = e.target.dataset.k; if (!k) return; let v = e.target.value;
      if (e.target.type === 'number') v = +String(v).replace(',', '.');
      try {
        if (k.indexOf('dims.') === 0 || k.indexOf('cores.') === 0) set(d, k, v);
        else if (sel && k.indexOf('json:') === 0) sel[k.slice(5)] = JSON.parse(v);
        else if (sel && k === 'dir:predios') sel.predios = dirLer(v);
        else if (sel && k === 'pesos') sel.pesos = String(v).split(',').map((x) => +x.trim() || 0);
        else if (sel) set(sel, k, v);
      } catch (er) { try { Utils.toast('JSON inválido: ' + er.message, { type: 'warn' }); } catch (e2) { /* ignora */ } return; }
      pre(); if (k === 'modo' || k === 'logo') painel();
    });
    dir.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.a; if (!a || !sel) return;
      if (a === 'assar') { const w = 1200, r = rects.find((x) => x.sec === sel), h = r ? Math.round(w * r.h / r.w) : 800; const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const s2 = Object.assign({}, sel, { aqui: null, norte: null }); secaoDesenhar(c2.getContext('2d'), s2, 0, 0, w, h, { W: w, recarregar: () => {}, gerar: (sec, ww, hh) => gerarDinamico(Object.assign({}, sel), obj, ww, hh) });
        const dn = sel.modo === 'dinamico' ? gerarDinamico(sel, obj, w, h) : null; if (dn && dn.aqui && sel.aqui) { sel.aqui.x = +dn.aqui.x.toFixed(4); sel.aqui.y = +dn.aqui.y.toFixed(4); }
        sel.img = c2.toDataURL('image/jpeg', 0.88); sel.modo = 'estatico'; tudo(); try { Utils.toast('📌 Assado: a seção ficou estática com o desenho gerado.', { type: 'ok' }); } catch (er) { /* ignora */ } }
      if (a === 'semimg') { sel.img = ''; tudo(); }
      if (a === 'escritorio') {
        const EC = window.EditorConteudo; if (!EC || !EC.abrir) { try { Utils.toast('O Escritório ainda não carregou.', { type: 'warn' }); } catch (er) { /* ignora */ } return; }
        const r = rects.find((x) => x.sec === sel), larg = (d.dims.W - 2 * d.dims.recuo) * (r ? r.w / cv.width : 1), alt = (d.dims.H - 2 * d.dims.recuo) * (r ? r.h / cv.height : 0.3);
        const alvo = sel;
        EC.abrir({ titulo: 'Seção da placa', envelope: sel.envEsc || { editor: 'conteudo', modo: 'placa', placa: EC.novaPlaca(sel.tipo === 'cabecalho' ? 'branco' : 'quadro') }, largura: larg, altura: alt, acoes: [{ rotulo: '✔ Usar nesta seção da placa', fn: async (env, gerar, ui) => { try { const R = await gerar(); const url = R && (R.dataUrl || (R.canvas && R.canvas.toDataURL('image/png'))); if (url) { alvo.img = url; alvo.envEsc = env; if (alvo.tipo === 'cabecalho') alvo.logo = 'imagem'; else if (alvo.tipo !== 'imagem') alvo.modo = 'estatico'; tudo(); if (ui && ui.fechar) ui.fechar(); } } catch (er) { console.warn(er); } } }] });
      }
    });
    dir.addEventListener('input', (e) => { if (e.target.dataset.a === 'arquivo') return; });
    dir.addEventListener('change', (e) => { if (e.target.dataset.a !== 'arquivo' || !sel) return; const f = e.target.files && e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 1400 / Math.max(im.width, im.height)), c2 = document.createElement('canvas'); c2.width = im.width * s; c2.height = im.height * s; c2.getContext('2d').drawImage(im, 0, 0, c2.width, c2.height); sel.img = c2.toDataURL('image/jpeg', 0.88); if (sel.tipo === 'cabecalho') sel.logo = 'imagem'; else if (sel.tipo !== 'imagem') sel.modo = 'estatico'; tudo(); }; im.src = fr.result; }; fr.readAsDataURL(f); });
    esq.addEventListener('click', (e) => {
      const it = e.target.closest('.it'); if (!it) return; const t = todas()[+it.dataset.k]; if (!t) return;
      if (e.target.dataset.m) { const j = t.i + +e.target.dataset.m; if (j >= 0 && j < t.arr.length) { t.arr.splice(t.i, 1); t.arr.splice(j, 0, t.s); } tudo(); return; }
      if (e.target.hasAttribute('data-x')) { t.arr.splice(t.i, 1); if (t.pai && t.pai.pesos) t.pai.pesos.splice(t.i, 1); if (sel === t.s) sel = null; tudo(); return; }
      sel = t.s; tudo();
    });
    esq.addEventListener('change', (e) => { if (e.target.dataset.a !== 'nova' || !e.target.value) return; const n = secNova(e.target.value); const t = todas().find((x) => x.s === sel); if (t) { t.arr.splice(t.i + 1, 0, n); if (t.pai) { t.pai.pesos = t.pai.pesos || []; t.pai.pesos.splice(t.i + 1, 0, 0.5); } } else d.secoes.push(n); sel = n; tudo(); });
    cv.addEventListener('click', (e) => {
      const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * cv.width / b.width, y = (e.clientY - b.top) * cv.height / b.height;
      const hit = rects.filter((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && r.sec.tipo !== 'linha').pop(); if (!hit) return;
      if (sel === hit.sec && hit.sec.aqui && hit.sec.modo !== 'dinamico') { hit.sec.aqui.x = +((x - hit.x) / hit.w).toFixed(4); hit.sec.aqui.y = +((y - hit.y) / hit.h).toFixed(4); painel(); pre(); return; }
      sel = hit.sec; tudo();
    });
    J.querySelector('[data-a="exemplo"]').addEventListener('change', (e) => { const v = e.target.value; if (!v) return; const n = v === 'if' ? exemploIF() : { dims: d.dims, cores: d.cores, secoes: [secNova('cabecalho'), secNova('faixa'), Object.assign(secNova('mapa'), { alt: 0.5 })] }; d.dims = n.dims; d.cores = n.cores; d.secoes = n.secoes; sel = null; tudo(); });
    J.querySelector('[data-a="fechar"]').onclick = () => { J.remove(); aberto = null; };
    J.querySelector('[data-a="salvar"]').onclick = () => { try { salvar({ placa368: clone(d), largura: d.dims.W, altura: d.dims.H, elevacao: d.dims.chao, profundidade: d.dims.prof }); Utils.toast('🗺️ Placa aplicada.', { type: 'ok' }); } catch (er) { console.warn(er); } };
    document.addEventListener('keydown', function k(e) { if (!J.isConnected) { document.removeEventListener('keydown', k, true); return; } if (e.key === 'Escape' && !e.target.closest('textarea,input')) { J.remove(); aberto = null; } }, true);
    tudo();
    return { d, J, pre, get sel() { return sel; }, set sel(v) { sel = v; tudo(); } };
  }

  /* ─────────────────────────── registro ─────────────────────────── */
  function painelHtml(o) {
    const d = dados(o), n = d.secoes.length, din = JSON.stringify(d.secoes).indexOf('"dinamico"') >= 0;
    return '<div class="map-panel-section" id="pm368"><div class="map-panel-section-title">🗺️ Placa de sinalização com mapa</div><div style="font-size:11px;opacity:.8">' + n + ' seções' + (din ? ' · com partes dinâmicas (geradas pela posição da placa no mapa)' : ' · tudo estático') + '. Caixa ' + Math.round(d.dims.W * 1000) / 10 + ' × ' + Math.round(d.dims.H * 1000) / 10 + ' cm, base a ' + Math.round(d.dims.chao * 1000) / 10 + ' cm do chão.</div><button type="button" class="btn sm" data-pm368="editar" style="margin-top:4px">🗺️ Editar a placa (seções, mapa, "você está aqui")…</button></div>';
  }
  function registrar() {
    const O = window.ObjDet; if (!O || !O.registrar) return false; if (O.REG[TIPO]) return true;
    const D = PAD.dims;
    O.registrar(TIPO, { rotulo: 'Placa de sinalização com mapa ("Você está aqui") — editor de seções, mapa dinâmico/estático', padrao: 'if_ufrgs', icone: '🗺️', semProto353: true, semEmpilhar: true, modelos: {
      if_ufrgs: { rotulo: 'Quadro do Instituto de Física 73 × 106,3 cm (caixa de chapa, MDF, moldura em L, base a 108,5 cm)', w: D.W, d: D.prof, h: D.H, y0: D.chao, semProto353: true, build, depois() {} },
    }, painelExtra: painelHtml, wireExtra: (panel, o, ctx, salvar) => { const b = panel.querySelector('[data-pm368="editar"]'); if (b) b.addEventListener('click', () => abrirEditor(o, salvar)); } });
    const rot = 'Placa de sinalização com mapa ("Você está aqui")', m0 = O.REG[TIPO].modelos.if_ufrgs;
    try { if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[TIPO])) InfraTipos.registrar(TIPO, { rotulo: rot, categoria: 'estrutura', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0, color: 0x1f4f6e }, icone: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M4 6h16M4 10h16"/><circle cx="14" cy="15" r="1.5"/><path d="M19 15h-3"/>', build: () => true }); } catch (e) { /* ignora */ }
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'estrutura'); } catch (e) { /* ignora */ }
    O.registrar(TIPO, O.REG[TIPO]);
    return true;
  }
  let n = 0; const tm = setInterval(() => { let ok = false; try { ok = registrar(); } catch (e) { console.warn('[368] placa-mapa', e); ok = true; } if (ok || ++n > 160) clearInterval(tm); }, 250);
  window.PlacaMapa368 = { TIPO, dados, desenhar, abrirEditor, exemploIF, gerarDinamico, secNova };
})();
