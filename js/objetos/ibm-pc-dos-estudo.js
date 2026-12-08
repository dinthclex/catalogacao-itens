/* =====================================================================================================================
 * js/objetos/ibm-pc-dos-estudo.js — [324ª rodada, 02/11/2026] IBM PC 5150: TELA COMO OS PCs SIMULADOS + COMANDOS DO PC DOS (estudo)
 * (window.IBMPCDos324)
 *
 * Pedido verbatim: "O objeto 'IBM PC 5150' (321ª) deve ser possível utilizá-lo/acessá-lo como os PCs simulados (PCSim). Seu modo estudo
 * deve listar todos os comandos do DOS com descrições, que possam ser testados, em uma aba que tenha a tela com o estilo de época (mesmo
 * estilo do texto e resolução da época). Os comandos devem funcionar no objeto e no estudo."
 *
 *  • 🖥️ Tela (acesso como os PCs simulados): E na tela/teclado do IBM PC (ligado) abre a janela com a tela do monitor 5151 — a MESMA
 *    máquina do objeto (o que se digita aqui aparece no monitor do 3D, as teclas do Model F descem, o drive pisca, a 5152 imprime).
 *  • 📚 Comandos do DOS: a lista dos comandos do PC DOS 1.0/1.1 (internos e externos), com sintaxe, descrição e exemplo; ▶ digita o exemplo
 *    na tela ao lado (que também aceita digitação). Aberto pelo objeto, roda na máquina dele; pelo catálogo, numa máquina própria.
 *  • Tela de época: MDA, 80 × 25 caracteres em células de 9 × 14 pontos (720 × 350), fósforo verde P39 com persistência e linhas de
 *    varredura; o cursor é o sublinhado piscante do MDA.
 *  • Comandos acrescentados ao DOS simulado (321ª): COPY (inclusive COPY CON, termina com F6), DEL/ERASE, REN/RENAME, PAUSE, REM, CHKDSK,
 *    FORMAT, DISKCOPY, DISKCOMP, COMP, SYS, MODE, EDLIN, DEBUG, LINK, EXE2BIN, DIR /W /P e um disco com arquivos de verdade (texto
 *    criado com COPY CON fica no disquete daquela máquina).
 * Comandos que só vieram no DOS 2.0 (CLS, VER) continuam aceitos e aparecem marcados. Sem marcas reais além de "PC DOS"/"5150".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════ 1. os comandos (PC DOS 1.0 de 1981; 1.1 de 1982) ═════════ */
  const COMANDOS = [
    ['DIR', '1.0', 'interno', 'DIR [unidade:][arquivo] [/W] [/P]', 'Lista os arquivos do disquete: nome, extensão, tamanho em bytes e data. /W mostra em colunas (largo); /P para a cada tela cheia.', 'DIR'],
    ['DIR /W', '1.0', 'interno', 'DIR /W', 'Lista só os nomes, 5 por linha (formato largo).', 'DIR /W'],
    ['TYPE', '1.0', 'interno', 'TYPE arquivo', 'Mostra o conteúdo de um arquivo de texto na tela.', 'TYPE README.TXT'],
    ['COPY', '1.0', 'interno', 'COPY origem destino', 'Copia um arquivo. Com CON como origem, o que se digita vira o arquivo (termine com F6 e Enter: ^Z).', 'COPY README.TXT LEIAME.TXT'],
    ['COPY CON', '1.0', 'interno', 'COPY CON arquivo', 'Cria um arquivo de texto digitando: cada Enter é uma linha; F6 (^Z) e Enter gravam.', 'COPY CON NOTA.TXT'],
    ['DEL / ERASE', '1.0', 'interno', 'DEL arquivo', 'Apaga um arquivo (aceita * e ? como curingas).', 'DEL LEIAME.TXT'],
    ['REN / RENAME', '1.0', 'interno', 'REN antigo novo', 'Muda o nome de um arquivo.', 'REN NOTA.TXT NOTAS.TXT'],
    ['DATE', '1.0', 'interno', 'DATE', 'Mostra (e pediria para acertar) a data — o 5150 não tinha relógio com bateria: a data era digitada a cada partida.', 'DATE'],
    ['TIME', '1.0', 'interno', 'TIME', 'Mostra a hora (também digitada a cada partida).', 'TIME'],
    ['PAUSE', '1.0', 'interno', 'PAUSE [comentário]', 'Para e espera uma tecla — usado em arquivos de lote (.BAT).', 'PAUSE'],
    ['REM', '1.0', 'interno', 'REM comentário', 'Comentário (em arquivos de lote não faz nada).', 'REM OLA'],
    ['A: / B:', '1.0', 'interno', 'A:', 'Troca a unidade atual (o 5150 tinha 1 ou 2 drives de 5¼").', 'A:'],
    ['CHKDSK', '1.0', 'externo', 'CHKDSK [unidade:]', 'Verifica o disquete e a memória: bytes totais, em arquivos, livres; memória total e livre.', 'CHKDSK'],
    ['FORMAT', '1.0', 'externo', 'FORMAT unidade: [/S]', 'Prepara um disquete novo (160 KB, uma face, 8 setores/trilha, 40 trilhas). /S copia o sistema (disquete de partida). Aqui é simulado na unidade B: (sem apagar o A:).', 'FORMAT B:'],
    ['DISKCOPY', '1.0', 'externo', 'DISKCOPY A: B:', 'Copia um disquete inteiro, trilha por trilha.', 'DISKCOPY A: B:'],
    ['DISKCOMP', '1.0', 'externo', 'DISKCOMP A: B:', 'Compara dois disquetes trilha por trilha.', 'DISKCOMP A: B:'],
    ['COMP', '1.0', 'externo', 'COMP arq1 arq2', 'Compara dois arquivos byte a byte.', 'COMP README.TXT README.TXT'],
    ['SYS', '1.0', 'externo', 'SYS unidade:', 'Copia os arquivos ocultos do sistema (IBMBIO.COM, IBMDOS.COM) para outro disquete.', 'SYS B:'],
    ['MODE', '1.0', 'externo', 'MODE 40 | 80 | LPT1:...', 'Configura a tela (40 ou 80 colunas na placa colorida), a impressora e a porta serial. No MDA (5151), só 80 colunas.', 'MODE 80'],
    ['EDLIN', '1.0', 'externo', 'EDLIN arquivo', 'O editor de texto de LINHAS do DOS (L lista, I insere, D apaga, E grava e sai). Aqui: L e E.', 'EDLIN README.TXT'],
    ['DEBUG', '1.0', 'externo', 'DEBUG [arquivo]', 'Depurador: mostra registradores (R), memória (D), monta (A) e executa (G). Aqui: R, D e Q (sair).', 'DEBUG'],
    ['LINK', '1.0', 'externo', 'LINK objeto', 'Liga arquivos .OBJ do compilador num .EXE.', 'LINK'],
    ['EXE2BIN', '1.1', 'externo', 'EXE2BIN arq.EXE arq.COM', 'Converte .EXE pequeno em .COM (veio no DOS 1.1).', 'EXE2BIN'],
    ['BASIC / BASICA', '1.0', 'externo', 'BASIC | BASICA', 'Entra no BASIC (Cassette BASIC está na ROM; BASIC e BASICA do disquete). SYSTEM volta ao DOS.', 'BASIC'],
    ['CLS', '2.0', 'interno', 'CLS', 'Limpa a tela (só veio no DOS 2.0, de 1983; no 1.0 limpava-se com o MODE).', 'CLS'],
    ['VER', '2.0', 'interno', 'VER', 'Mostra a versão do DOS (DOS 2.0).', 'VER'],
    ['BRESENHAM / BEZIER', 'demo', 'disquete', 'BRESENHAM | BEZIER', 'Programas de demonstração deste disquete: linhas e curvas pixel por pixel (ver o estudo de algoritmos).', 'BRESENHAM'],
    ['RUN PLOTTER', 'demo', 'disquete', 'RUN PLOTTER', 'Envia PLOTTER.DAT para a plotter Calcomp 565 da cena.', 'RUN PLOTTER'],
    ['PRINT', 'demo', 'disquete', 'PRINT arquivo', 'Manda um arquivo para a impressora 5152 (no DOS 1.0 usava-se COPY arquivo PRN).', 'PRINT README.TXT'],
  ];

  /* ═════════ 2. disco com arquivos de verdade e comandos novos ═════════ */
  function fsDe(dos) {
    if (dos.fs) return dos.fs;
    const IB = window.IBMPC321 || {}, rd = (IB.README || []).join('\r\n');
    const d = '10-31-81', f = {};
    [['COMMAND', 'COM', 3231, '08-04-81'], ['IBMBIO', 'COM', 1920, '08-04-81', 1], ['IBMDOS', 'COM', 6400, '08-04-81', 1], ['BASIC', 'COM', 10880, '08-04-81'], ['BASICA', 'COM', 16256, '08-04-81'], ['FORMAT', 'COM', 2560, '08-04-81'], ['CHKDSK', 'COM', 1395, '08-04-81'], ['DISKCOPY', 'COM', 1216, '08-04-81'], ['DISKCOMP', 'COM', 1124, '08-04-81'], ['COMP', 'COM', 1620, '08-04-81'], ['SYS', 'COM', 896, '08-04-81'], ['MODE', 'COM', 860, '08-04-81'], ['EDLIN', 'COM', 2392, '08-04-81'], ['DEBUG', 'COM', 6049, '08-04-81'], ['LINK', 'EXE', 41856, '08-04-81'], ['README', 'TXT', rd.length, d, 0, rd], ['PLOTTER', 'DAT', 2048, d], ['BRESENHA', 'BAS', 640, d], ['BEZIER', 'BAS', 512, d]]
      .forEach(([n, e, kb, dt, oc, txt]) => { f[n + '.' + e] = { tam: kb, d: dt, oculto: !!oc, txt: txt == null ? null : txt }; });
    dos.fs = f; return f;
  }
  const casa = (pad, nome) => new RegExp('^' + pad.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(nome);
  const nomeOk = (n) => /^[A-Z0-9$&#@!%'()\-{}~_^]{1,8}(\.[A-Z0-9$&#@!%'()\-{}~_^]{0,3})?$/.test(n);
  const hoje = () => { const t = new Date(); return String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0') + '-' + String(t.getFullYear()).slice(2); };
  const livre = (fs) => Math.max(0, 160256 - Object.values(fs).reduce((s, a) => s + Math.ceil(a.tam / 512) * 512, 0));

  function instalarDOS() {
    const IB = window.IBMPC321; if (!IB || !IB.DOS || IB.DOS.prototype._dos324) return !!(IB && IB.DOS && IB.DOS.prototype._dos324);
    const P = IB.DOS.prototype; P._dos324 = true;
    const exec0 = P.exec, tecla0 = P.tecla;
    P.tecla = function (e) {
      if (this.modo === 'pausa') { this.modo = this._antesPausa || 'dos'; this.println(''); this.prompt(); this.sujo = true; return; }
      if (this.modo === 'debug' || this.modo === 'edlin' || this.modo === 'copycon') {
        if (e.key === 'F6' && this.modo === 'copycon') { this.linha += '^Z'; this.print('^Z'); return; }
        if (e.key === 'Enter') { const l = this.linha; this.linha = ''; this.put('\n'); this.execSub(l); return; }
        if (e.key === 'Backspace') { if (this.linha.length) { this.linha = this.linha.slice(0, -1); this.cx = Math.max(0, this.cx - 1); this.txt[this.cy][this.cx] = ' '; this.sujo = true; } return; }
        if (e.key.length === 1) { const c = this.modo === 'copycon' ? e.key : e.key.toUpperCase(); this.linha += c; this.put(c); }
        return;
      }
      return tecla0.apply(this, arguments);
    };
    P.execSub = function (l) {
      if (this.modo === 'copycon') {
        const fim = /\^Z\s*$/.test(l); const t = l.replace(/\^Z\s*$/, ''); if (t || !fim) this._cc.push(t);
        if (fim) { const fs = fsDe(this), txt = this._cc.join('\r\n'); fs[this._ccNome] = { tam: txt.length, d: hoje(), txt }; this.println('        1 Arquivo(s) copiado(s)'); this.modo = 'dos'; this.prompt(); if (this.o.aoDisco) this.o.aoDisco(0.5); }
        return;
      }
      if (this.modo === 'debug') {
        const U = l.trim().toUpperCase();
        if (U === 'Q') { this.modo = 'dos'; this.prompt(); return; }
        if (U === 'R') { this.println('AX=0000  BX=0000  CX=0000  DX=0000  SP=FFEE  BP=0000  SI=0000  DI=0000'); this.println('DS=0905  ES=0905  SS=0905  CS=0905  IP=0100   NV UP DI PL NZ NA PO NC'); this.println('0905:0100 B409          MOV     AH,09'); }
        else if (/^D/.test(U)) { for (let r = 0; r < 4; r++) { const end = (0x100 + r * 16).toString(16).toUpperCase().padStart(4, '0'), b = Array.from({ length: 16 }, (_, i) => ((r * 16 + i) * 37 + 11) & 255); this.println('0905:' + end + '  ' + b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ') + '  ' + b.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')); } }
        else if (U) this.println('    ^ Erro');
        this.print('-'); return;
      }
      if (this.modo === 'edlin') {
        const U = l.trim().toUpperCase(), linhas = this._ed.linhas;
        if (U === 'L' || U === '') linhas.slice(0, 22).forEach((x, i) => this.println(String(i + 1).padStart(8, ' ') + ':*' + x));
        else if (U === 'E' || U === 'Q') { this.modo = 'dos'; this.prompt(); return; }
        else this.println('Entrada invalida (aqui: L lista, E sai)');
        this.print('*'); return;
      }
    };
    P.exec = function (l) {
      if (this.modo === 'basic') return exec0.apply(this, arguments);
      const s = l.trim(), U = s.toUpperCase(), [cmd, ...resto] = U.split(/\s+/), args = resto, arg = resto.join(' '), fs = fsDe(this);
      const fim = () => { this.prompt(); };
      const naoAchou = () => this.println('Arquivo nao encontrado');
      if (cmd === 'DIR') {
        const larga = args.includes('/W'), pag = args.includes('/P'), pad = (args.find((a) => !a.startsWith('/')) || '*.*').replace(/^[AB]:/, '');
        const lst = Object.keys(fs).filter((k) => !fs[k].oculto && casa(pad.includes('.') ? pad : pad + '.*', k));
        this.println(''); this.println(' Volume na unidade ' + (this.drive || 'A') + ' nao tem nome'); this.println(' Diretorio de ' + (this.drive || 'A') + ':\\'); this.println('');
        if (larga) { for (let i = 0; i < lst.length; i += 5) this.println(lst.slice(i, i + 5).map((k) => { const [n, e] = k.split('.'); return (n.padEnd(8) + ' ' + (e || '').padEnd(3)).padEnd(15); }).join('')); }
        else lst.forEach((k) => { const [n, e] = k.split('.'); this.println(n.padEnd(8) + ' ' + (e || '').padEnd(3) + String(fs[k].tam).padStart(10) + '  ' + fs[k].d); });
        this.println(String(lst.length).padStart(9) + ' Arquivo(s) ' + String(livre(fs)).padStart(8) + ' bytes livres');
        if (pag && lst.length > 18) { /* /P: a lista já cabe na tela simulada */ }
        if (this.o.aoDisco) this.o.aoDisco(0.4); return fim();
      }
      if (cmd === 'TYPE') { const f = fs[arg]; if (!f) naoAchou(); else if (f.txt == null) this.println('(arquivo binario — ' + f.tam + ' bytes)'); else f.txt.split(/\r?\n/).forEach((x) => this.println(x)); if (this.o.aoDisco) this.o.aoDisco(0.4); return fim(); }
      if (cmd === 'COPY') {
        if (args[0] === 'CON') { const n = args[1]; if (!n || !nomeOk(n)) { this.println('Nome de arquivo invalido'); return fim(); } this.modo = 'copycon'; this._cc = []; this._ccNome = n; return; }
        const [a, b] = args; if (!a || !b) { this.println('Numero de parametros invalido'); return fim(); }
        if (b === 'PRN' || b === 'LPT1') { const f = fs[a]; if (!f) naoAchou(); else { if (this.o.imprimir) this.o.imprimir((f.txt || '(binario)').split(/\r?\n/)); this.println('        1 Arquivo(s) copiado(s)'); } return fim(); }
        const f = fs[a]; if (!f) { naoAchou(); return fim(); } if (!nomeOk(b)) { this.println('Nome de arquivo invalido'); return fim(); }
        if (f.tam > livre(fs)) { this.println('Disco cheio'); return fim(); }
        fs[b] = { tam: f.tam, d: f.d, txt: f.txt }; this.println('        1 Arquivo(s) copiado(s)'); if (this.o.aoDisco) this.o.aoDisco(0.7); return fim();
      }
      if (cmd === 'DEL' || cmd === 'ERASE') { if (!arg) { this.println('Numero de parametros invalido'); return fim(); } const ks = Object.keys(fs).filter((k) => !fs[k].oculto && casa(arg, k)); if (!ks.length) naoAchou(); else ks.forEach((k) => delete fs[k]); if (this.o.aoDisco) this.o.aoDisco(0.4); return fim(); }
      if (cmd === 'REN' || cmd === 'RENAME') { const [a, b] = args; if (!a || !b) { this.println('Numero de parametros invalido'); return fim(); } if (!fs[a]) naoAchou(); else if (fs[b]) this.println('Arquivo duplicado ou nao encontrado'); else if (!nomeOk(b)) this.println('Nome de arquivo invalido'); else { fs[b] = fs[a]; delete fs[a]; } return fim(); }
      if (cmd === 'PAUSE') { if (arg) this.println(arg); this.println('Tecle qualquer tecla quando pronto . . .'); this._antesPausa = 'dos'; this.modo = 'pausa'; return; }
      if (cmd === 'REM') return fim();
      if (cmd === 'CHKDSK') { const t = Object.values(fs), oc = t.filter((a) => a.oculto), vis = t.filter((a) => !a.oculto), b = (l) => l.reduce((s, a) => s + Math.ceil(a.tam / 512) * 512, 0); this.println(''); this.println('   160256 bytes de espaco total em disco'); this.println(String(b(oc)).padStart(9) + ' bytes em ' + oc.length + ' arquivo(s) oculto(s)'); this.println(String(b(vis)).padStart(9) + ' bytes em ' + vis.length + ' arquivo(s) do usuario'); this.println(String(livre(fs)).padStart(9) + ' bytes disponiveis no disco'); this.println(''); this.println('    65536 bytes de memoria total'); this.println('    53552 bytes livres'); if (this.o.aoDisco) this.o.aoDisco(1.2); return fim(); }
      if (cmd === 'FORMAT') { const u = (args[0] || '').replace(':', ''); if (u !== 'B') { this.println(u === 'A' ? 'Para nao apagar o disquete de demonstracao, formate o B: (simulado)' : 'Especifique a unidade: FORMAT B:'); return fim(); } this.println('Insira um disquete novo na unidade B:'); this.println('e tecle qualquer tecla quando pronto'); this.println('Formatando... Formatacao concluida' + (args.includes('/S') ? '  Sistema transferido' : '')); this.println(''); this.println('   160256 bytes de espaco total em disco'); this.println((args.includes('/S') ? '   150528' : '   160256') + ' bytes disponiveis no disco'); return fim(); }
      if (cmd === 'DISKCOPY') { this.println('Insira o disquete ORIGEM na unidade A:'); this.println('Insira o disquete DESTINO na unidade B:'); this.println('Copiando 1 face(s), 8 setores/trilha, 40 trilhas'); this.println('Copia concluida'); if (this.o.aoDisco) this.o.aoDisco(2); return fim(); }
      if (cmd === 'DISKCOMP') { this.println('Comparando 1 face(s), 8 setores/trilha, 40 trilhas'); this.println('Discos comparados OK'); if (this.o.aoDisco) this.o.aoDisco(2); return fim(); }
      if (cmd === 'COMP') { const [a, b] = args; if (!fs[a] || !fs[b]) naoAchou(); else this.println((fs[a].txt === fs[b].txt && fs[a].tam === fs[b].tam) ? 'Arquivos comparados OK' : 'Arquivos de tamanhos/conteudos diferentes'); return fim(); }
      if (cmd === 'SYS') { this.println((args[0] || '').startsWith('B') ? 'Sistema transferido' : 'Especifique a unidade de destino: SYS B:'); return fim(); }
      if (cmd === 'MODE') { this.println(arg === '80' || !arg ? 'Monitor monocromatico (MDA): 80 colunas x 25 linhas' : arg === '40' ? 'Modo 40 colunas so na placa colorida (CGA) — o 5151 e monocromatico' : 'Parametros aceitos (simulado)'); return fim(); }
      if (cmd === 'EDLIN') { const f = fs[arg]; if (!arg) { this.println('Nome de arquivo deve ser especificado'); return fim(); } this._ed = { nome: arg, linhas: f && f.txt != null ? f.txt.split(/\r?\n/) : [] }; this.println(f ? 'Fim do arquivo de entrada' : 'Arquivo novo'); this.modo = 'edlin'; this.print('*'); return; }
      if (cmd === 'DEBUG') { this.modo = 'debug'; this.print('-'); return; }
      if (cmd === 'LINK') { this.println('IBM Personal Computer Linker'); this.println('Versao 1.00 (simulado)'); this.println('Modulos objeto [.OBJ]: (nenhum neste disquete)'); return fim(); }
      if (cmd === 'EXE2BIN') { this.println('Arquivo nao encontrado (EXE2BIN veio no DOS 1.1)'); return fim(); }
      if (cmd === 'AJUDA' || cmd === 'HELP') { this.println('Comandos: DIR TYPE COPY DEL REN DATE TIME PAUSE REM A: B:'); this.println('Externos: CHKDSK FORMAT DISKCOPY DISKCOMP COMP SYS MODE EDLIN'); this.println('          DEBUG LINK BASIC BASICA  (DOS 2.0: CLS VER)'); this.println('Demos: BRESENHAM BEZIER RUN PLOTTER PRINT README.TXT'); return fim(); }
      if (cmd === 'PRINT' && fs[arg] && fs[arg].txt != null && arg !== 'README.TXT') { if (this.o.imprimir) this.o.imprimir(fs[arg].txt.split(/\r?\n/)); this.println('Imprimindo ' + arg + ' na 5152...'); return fim(); }
      return exec0.apply(this, arguments);
    };
    return true;
  }
  if (!instalarDOS()) { const t = setInterval(() => { if (instalarDOS()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }

  /* ═════════ 3. a tela de época (MDA 720 × 350, 9 × 14, fósforo P39) ═════════ */
  function desenharMDA(g, dos, t) {
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,8,3,0.5)'; g.fillRect(0, 0, 720, 350);   /* persistência do fósforo */
    if (!dos || dos.modo === 'off') return;
    if (dos.gr) { const id = g._id324 || (g._id324 = g.createImageData(720, 348)), d = id.data; for (let i = 0, j = 0; i < dos.gr.length; i++, j += 4) { const v = dos.gr[i] ? 255 : 0; d[j] = v * 0.2; d[j + 1] = v; d[j + 2] = v * 0.4; d[j + 3] = v ? 255 : 0; } const c = g._cv324 || (g._cv324 = document.createElement('canvas')); c.width = 720; c.height = 348; c.getContext('2d').putImageData(id, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); }
    /* o texto só é redesenhado quando muda (camada própria); o brilho do fósforo é a mesma camada borrada por cima */
    const assin = dos.txt.map((l) => l.join('')).join('\n');
    let tc = g._tx324; if (!tc) { tc = g._tx324 = document.createElement('canvas'); tc.width = 720; tc.height = 350; }
    if (g._assin324 !== assin) {
      g._assin324 = assin; const q = tc.getContext('2d'); q.clearRect(0, 0, 720, 350); q.fillStyle = '#41ff7a'; q.textBaseline = 'top'; q.font = 'bold 14px "IBM Plex Mono","Courier New","Liberation Mono",monospace';
      for (let r = 0; r < dos.rows; r++) { const l = dos.txt[r]; for (let c = 0; c < dos.cols; c++) { const ch = l[c]; if (ch && ch !== ' ') q.fillText(ch, c * 9, r * 14 + 1, 9); } }
      let bc = g._bl324; if (!bc) { bc = g._bl324 = document.createElement('canvas'); bc.width = 360; bc.height = 175; } const b = bc.getContext('2d'); b.clearRect(0, 0, 360, 175); b.drawImage(tc, 0, 0, 360, 175);
    }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; g.drawImage(g._bl324, -1, -1, 722, 352); g.globalAlpha = 1; g.drawImage(tc, 0, 0); g.fillStyle = '#41ff7a';
    if ((dos.modo === 'dos' || dos.modo === 'basic' || dos.modo === 'copycon' || dos.modo === 'debug' || dos.modo === 'edlin') && Math.floor(t * 2.5) % 2 === 0) g.fillRect(dos.cx * 9, dos.cy * 14 + 12, 9, 2);
    g.globalCompositeOperation = 'source-over';
  }

  /* ═════════ 4. a janela (🖥️ Tela · 📚 Comandos do DOS) ═════════ */
  let J = null;
  function css() {
    if (document.getElementById('dos324-css')) return; const s = document.createElement('style'); s.id = 'dos324-css';
    s.textContent = '.dosE{position:fixed;inset:2vh 2vw;z-index:10620;background:#0b0f0c;color:#d1fae5;border:1px solid #14532d;border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.65);display:flex;flex-direction:column;font:13px system-ui,sans-serif;overflow:hidden}'
      + '.dosE header{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #14532d;flex-wrap:wrap}.dosE header b{font-size:15px}.dosE button{background:#052e16;color:#bbf7d0;border:1px solid #166534;border-radius:7px;padding:4px 9px;cursor:pointer;font:inherit}.dosE button.on{background:#15803d;color:#fff}'
      + '.dosE main{flex:1;display:flex;min-height:0}.dosE .lista{width:min(46%,560px);overflow:auto;border-right:1px solid #14532d;padding:6px 8px}.dosE .lista[hidden]{display:none}'
      + '.dosE .cmd{border:1px solid #14532d;border-radius:8px;padding:6px 8px;margin:0 0 6px;background:#04120a}.dosE .cmd h5{margin:0 0 2px;font:700 13px "Courier New",monospace;color:#86efac;display:flex;gap:6px;align-items:center}.dosE .cmd h5 small{font:11px system-ui;opacity:.7}.dosE .cmd code{color:#a7f3d0}.dosE .cmd p{margin:2px 0;line-height:1.35}'
      + '.dosE .palco{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a0a0a;min-width:0;padding:10px}.dosE .moldura{background:linear-gradient(#2b2b28,#1c1c1a);padding:22px 26px 30px;border-radius:18px;box-shadow:inset 0 0 0 2px #3a3a36;max-width:100%}'
      + '.dosE .vidro{position:relative;border-radius:14px/18px;overflow:hidden;background:#010401;box-shadow:inset 0 0 40px rgba(0,0,0,.9)}.dosE .vidro canvas{display:block;width:min(100%,940px);aspect-ratio:720/350;image-rendering:pixelated}'
      + '.dosE .vidro:after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.55))}'
      + '.dosE .placa{font:11px "Courier New",monospace;color:#9ca3af;text-align:right;margin-top:6px}.dosE .dica{font-size:12px;opacity:.8;margin-top:8px;text-align:center}';
    document.head.appendChild(s);
  }
  /** opc: { rt (máquina do objeto), aba: 'tela'|'comandos' } */
  function abrir(opc) {
    const o = opc || {};
    if (o.voo && o.rt && !o._voou) { voarPara(o.rt, () => abrir(Object.assign({}, o, { _voou: true }))); return null; }
    if (J) J._fechar(); css();
    const rt = o.rt || null;
    const dos = rt ? rt.dos : new window.IBMPC321.DOS({ disco: true, temB: false });
    if (!rt) { dos.ligar(); }
    else if (!rt.ligado) { rt.ligar(); try { window.Interacao && Interacao.gravarObj && Interacao.gravarObj(rt.obj.id, { pcLigado: true }); } catch (e) { /* ignora */ } }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    const el = document.createElement('div'); el.className = 'dosE'; J = el;
    el.innerHTML = '<header><b>🖥️ IBM PC 5150 — PC DOS ' + (rt ? '(a máquina do objeto)' : '(estudo)') + '</b><button data-a="tela" title="Só a tela do monitor 5151, grande — como os PCs simulados">🖥️ Tela</button><button data-a="comandos" title="Todos os comandos do PC DOS 1.0/1.1 com descrição; ▶ digita o exemplo na tela">📚 Comandos do DOS</button><span style="flex:1"></span>'
      + '<button data-a="reset" title="Desliga e liga de novo (teste de memória, partida pelo disquete)">⏻ Reiniciar</button><button data-a="x" title="Fechar (as teclas voltam para o 3D)">✕</button></header>'
      + '<main><div class="lista" hidden></div><div class="palco"><div class="moldura"><div class="vidro"><canvas width="720" height="350"></canvas></div><div class="placa">5151</div></div><div class="dica">Digite direto (a tela tem o foco). 80 × 25 caracteres de 9 × 14 pontos (720 × 350, MDA), fósforo verde P39. F6 = ^Z (fim do COPY CON). Esc fecha.</div></div></main>';
    document.body.appendChild(el);
    const lista = el.querySelector('.lista');
    lista.innerHTML = '<div style="font-size:12px;opacity:.8;margin:2px 0 8px">PC DOS 1.0 (agosto de 1981, com o 5150) e 1.1 (1982). <b>Internos</b> ficam no COMMAND.COM; <b>externos</b> são programas no disquete. ▶ digita o exemplo na tela ao lado' + (rt ? ' — que é a do objeto no 3D.' : '.') + '</div>'
      + COMANDOS.map(([n, v, ti, sx, d, ex], i) => '<div class="cmd"><h5>' + esc(n) + ' <small>' + (v === 'demo' ? 'demonstração' : 'DOS ' + v) + ' · ' + ti + '</small><span style="flex:1"></span><button data-ex="' + i + '" title="Digitar ' + esc(ex) + ' e Enter na tela">▶ ' + esc(ex) + '</button></h5><p><code>' + esc(sx) + '</code></p><p>' + esc(d) + '</p></div>').join('');
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 720, 350);
    const teclar = (e) => { if (rt) rt.tecla(e); else dos.tecla(e); };
    const digitar = (txt) => { if (dos.modo === 'off' || dos.modo === 'boot') return; if (dos.modo === 'basic' && !/^(BASIC|BASICA)$/.test(txt)) teclar({ key: 'Enter' }); [...txt].forEach((c) => teclar({ key: c })); teclar({ key: 'Enter' }); };
    lista.addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (!b) return; const c = COMANDOS[+b.dataset.ex]; if (dos.modo === 'basic' && c[0] !== 'BASIC / BASICA') { teclar({ key: 'Enter' }); [...'SYSTEM'].forEach((k) => teclar({ key: k })); teclar({ key: 'Enter' }); } if (dos.modo === 'debug' || dos.modo === 'edlin') { teclar({ key: dos.modo === 'debug' ? 'Q' : 'E' }); teclar({ key: 'Enter' }); } digitar(c[5]); if (c[5].startsWith('COPY CON')) { ['LINHA 1 DO ARQUIVO', 'LINHA 2'].forEach((x) => { [...x].forEach((k) => teclar({ key: k })); teclar({ key: 'Enter' }); }); teclar({ key: 'F6' }); teclar({ key: 'Enter' }); } });
    const aba = (k) => { lista.hidden = k !== 'comandos'; el.querySelectorAll('[data-a="tela"],[data-a="comandos"]').forEach((b) => b.classList.toggle('on', b.dataset.a === k)); };
    el.querySelector('[data-a="tela"]').onclick = () => aba('tela'); el.querySelector('[data-a="comandos"]').onclick = () => aba('comandos');
    el.querySelector('[data-a="reset"]').onclick = () => { if (rt) { rt.desligar(); rt.ligar(); } else { dos.desligar(); dos.ligar(); } };
    /* o foco fica numa caixa de texto invisível da janela: os atalhos globais do app (que ignoram teclas digitadas em campos de texto)
       não reagem às letras digitadas no DOS */
    const ta = document.createElement('textarea'); ta.setAttribute('aria-label', 'Teclado do IBM PC'); ta.style.cssText = 'position:absolute;left:-60px;top:0;width:2px;height:2px;opacity:0'; el.appendChild(ta);
    const focar = () => { try { ta.focus({ preventScroll: true }); } catch (e) { /* ignora */ } };
    el.addEventListener('pointerup', (e) => { if (!e.target.closest('select,input')) setTimeout(focar, 0); });
    const kd = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); el._fechar(); return; } const a = document.activeElement; if (a && a !== ta && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (e.ctrlKey || e.metaKey) return; if (e.key.length === 1 || ['Enter', 'Backspace', 'F6', 'Shift'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); teclar(e); try { window.CoreAlgoritmosGraficos && CoreAlgoritmosGraficos.Som && CoreAlgoritmosGraficos.Som.pronto(); } catch (er) { /* ignora */ } } };
    const ku = (e) => { if (J === el) e.stopPropagation(); };
    document.addEventListener('keydown', kd, true); document.addEventListener('keyup', ku, true);
    let raf = 0, t0 = performance.now(), tt = 0, rtT = rt ? rt.t : 0, parado = 0;
    const laco = () => {
      if (J !== el) return; const ag = performance.now(), dt = Math.min(0.1, (ag - t0) / 1000); t0 = ag; tt += dt;
      if (rt) { if (rt.t === rtT) { parado++; if (parado > 2) rt.tick(dt); } else parado = 0; rtT = rt.t; } else dos.tick(dt);
      desenharMDA(g, dos, tt); raf = requestAnimationFrame(laco);
    };
    el._fechar = () => { if (o._voou) voltar(); cancelAnimationFrame(raf); document.removeEventListener('keydown', kd, true); document.removeEventListener('keyup', ku, true); el.remove(); if (J === el) J = null; };
    el.querySelector('[data-a="x"]').onclick = () => el._fechar();
    aba(o.aba === 'comandos' ? 'comandos' : 'tela'); raf = requestAnimationFrame(laco); focar();
    el._dos = dos; return el;
  }
  /* ═════════ 4b. [325ª] "deve ter a animação de ir para a frente da tela e a animação de sair da frente da tela, assim como o sistema
     simulado de PCs" — a câmera voa até a frente do monitor 5151 (a tela ocupa ~80 % da vista), a janela abre; ao fechar, ela volta ao
     jogador. Usa o mesmo gancho do simulador de PCs (PCImersao.ativa/pose no laço do 3D: o jogador não anda durante o voo). ═════════ */
  const VOO = { v: null };
  const suave = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const angL = (a, b, t) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t;
  const mistura = (A, B, t) => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, z: A.z + (B.z - A.z) * t, yaw: angL(A.yaw, B.yaw, t), pitch: A.pitch + (B.pitch - A.pitch) * t });
  function poseTela(rt) {
    const V = window.View3D, m = rt && rt.tela, T = window.THREE; if (!V || !V._engine || !m || !m.parent || !T) return null;
    m.updateWorldMatrix(true, false); const gp = m.geometry.parameters || { width: 0.24, height: 0.18 }, c = new T.Vector3(); m.getWorldPosition(c);
    const n = new T.Vector3(0, 0, 1).transformDirection(m.matrixWorld).normalize(), cam = V._engine.camera3, fov = ((cam && cam.fov) || 60) * Math.PI / 180;
    const d = Math.max((gp.height || 0.18) / (2 * Math.tan(fov / 2)) / 0.8, 0.14), p = { x: c.x + n.x * d, y: c.y + n.y * d, z: c.z + n.z * d };
    const dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, L = Math.hypot(dx, dy, dz) || 1;
    return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx / L, dz / L), pitch: Math.asin(Math.max(-1, Math.min(1, -dy / L))) };
  }
  function ganchoPose() {
    const PI = window.PCImersao; if (!PI || PI._voo324) return !!PI; PI._voo324 = true; const p0 = PI.pose.bind(PI);
    PI.pose = function (view) {
      const v = VOO.v; if (!v) return p0(view);
      const t = suave((performance.now() - v.t0) / v.dur);
      if (v.fase === 'indo') { if (t >= 1) { v.fase = 'dentro'; if (v.aoChegar) { const f = v.aoChegar; v.aoChegar = null; setTimeout(f, 0); } } return mistura(v.de, v.para, t); }
      if (v.fase === 'voltando') { if (t >= 1) { VOO.v = null; if (!PI._im && !PI._cine) PI.ativa = false; return view._camera; } return mistura(v.para, view._camera, t); }
      return v.para;
    };
    return true;
  }
  function voarPara(rt, aoChegar) {
    const V = window.View3D, alvo = poseTela(rt); if (!V || !alvo || !ganchoPose()) { aoChegar(); return; }
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    const de = V._v3dRenderPose ? Object.assign({}, V._v3dRenderPose) : Object.assign({}, V._camera);
    VOO.v = { de: { x: de.x, y: de.y, z: de.z, yaw: de.yaw, pitch: de.pitch }, para: alvo, t0: performance.now(), dur: 900, fase: 'indo', aoChegar };
    window.PCImersao.ativa = true;
  }
  function voltar() { const v = VOO.v; if (!v) return; if (v.fase === 'indo') v.para = mistura(v.de, v.para, suave((performance.now() - v.t0) / v.dur)); v.fase = 'voltando'; v.t0 = performance.now(); v.dur = 700; }
  /* ═════════ 5. entra no estudo do objeto e no "E" do 3D ═════════ */
  function instalarEstudo() {
    const E = window.ObjDocsEstudos; if (!E || !E['ibm-pc-5150']) return false;
    if (E['ibm-pc-5150'].some((x) => x._dos324)) return true;
    E['ibm-pc-5150'].unshift({ _dos324: true, rotulo: '📚 Comandos do DOS (tela de época)', titulo: 'IBM PC 5150 — todos os comandos do PC DOS, testáveis numa tela MDA 80 × 25', abrir: () => { const rt = primeiroRT(); abrir({ rt, aba: 'comandos' }); } });
    return true;
  }
  /** com um IBM PC na cena, o estudo usa a máquina dele (os comandos valem no objeto) */
  function primeiroRT() { const R = window.IBMPC321 && IBMPC321.RTS; if (!R || !R.size) return null; try { const v = window.View3D, sel = v && v._selectedObjId; if (sel && R.get(sel)) return R.get(sel); } catch (e) { /* ignora */ } return R.values().next().value || null; }
  if (!instalarEstudo()) { const t = setInterval(() => { if (instalarEstudo()) clearInterval(t); }, 700); setTimeout(() => clearInterval(t), 30000); }
  window.IBMPCDos324 = { abrir, COMANDOS, desenharMDA, fsDe, voarPara, voltar, poseTela };
})();
