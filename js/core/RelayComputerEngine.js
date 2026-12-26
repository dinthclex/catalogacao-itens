/* =====================================================================================================================
 * js/core/RelayComputerEngine.js — [234ª rodada, 12/10/2026] EMULADOR LÓGICO DO COMPUTADOR A RELÉ (window.RelayComputerEngine).
 *
 * Pedido (prompt-IA computador a relé, museu e biblioteca): "Crie a classe RelayComputer [...] ciclo de clock regulável (this.clockFrequency
 * entre 0.25Hz e 8Hz) [...] a cada pulso de clock, o sistema altera o estado lógico dos relés correspondentes (Ligar/Desligar) [...]
 * perfurar códigos binários reais de instruções (ex: ADD, SUB, LOAD, STORE) nos cartões ou fitas [...] alterar manualmente valores nos
 * switches dos registradores e ver os resultados sendo computados passo a passo nas lâmpadas de filamento do painel."
 *
 * PORTAS LÓGICAS COM RELÉS (é assim que a máquina calcula — as funções abaixo são usadas de verdade em cada pulso):
 *   • contato NA (normalmente aberto) fecha quando a bobina é energizada; contato NF (normalmente fechado) abre.
 *   • E(a, b)   = contatos NA de a e b em SÉRIE            → a·b
 *   • OU(a, b)  = contatos NA em PARALELO                  → a + b
 *   • NAO(a)    = contato NF                               → ā
 *   • XOU(a, b) = dois ramos em paralelo: (a NA · b NF) + (a NF · b NA)   → a·b̄ + ā·b
 *   • somador completo (2 relés de XOU + 1 de vai-um por bit, como no somador binário de Zuse):
 *       S = (a ⊕ b) ⊕ vem          V = a·b + vem·(a ⊕ b)        → a soma de N bits é a cadeia "vai-um" (ripple carry)
 *   • subtração = A + (NÃO B) + 1 (complemento de dois: contatos NF invertem B e o "vem-um" inicial é 1)
 *   • memória/registrador = relé de AUTORRETENÇÃO (trava): Q' = SET + Q·RESET̄ — um contato NA do próprio relé mantém a bobina ligada
 *   • contador do programa = cadeia de meio-somadores (S = q ⊕ v, V = q·v) com vem-um = 1
 *   • seletores = decodificadores em árvore: cada linha de saída é o E dos contatos (NA/NF) dos bits do endereço
 *
 * MÁQUINA (didática, inspirada no Z3 — acumulador e memória de relés — e no Mark I — programa em fita perfurada):
 *   palavra de N bits (por modelo), memória de M palavras de relés, acumulador A, registrador de operando B, contador de programa PC (6 bits),
 *   registrador de instrução IR (10 bits = código 4 + endereço 6), flags Z (zero) e C (vai-um/empresta), registrador de SAÍDA (lâmpadas)
 *   e uma fileira de CHAVES manuais (entrada). O programa fica na FITA de 12 posições (10 de dados + paridade + furo de arraste); o PC é
 *   a linha da fita (um salto faz a fita correr para trás/para frente, como os laços de fita colada do Mark I).
 *   Instruções (4 bits): 0 NOP · 1 LDA a · 2 STA a · 3 ADD a · 4 SUB a · 5 LDI n · 6 JMP a · 7 JZ a · 8 JC a · 9 OUT · A IN · B AND a ·
 *   C OR a · D XOR a · E SHL · F HLT.  Montagem: "rotulo:", "; comentário", ".dado end valor".
 *   Ciclo de 5 PULSOS por instrução (cada pulso de clock = uma fase): 0 BUSCA (relés do leitor sentem a linha da fita → IR) · 1 DECODIFICA
 *   (uma linha do decodificador e um seletor de palavra) · 2 OPERANDO (B ← memória ou imediato) · 3 EXECUTA (somador/portas → A, flags,
 *   memória, saída) · 4 AVANÇA (PC ← PC + 1 ou destino do salto; a fita anda).
 * Cada pulso devolve a lista de relés que COMUTARAM (para a bobina acender, a palheta colar e o "clique-claque" no áudio).
 * JavaScript global puro (classe ES6); sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* ─────────────── portas de relé ─────────────── */
  const G = {
    E: (a, b) => (a && b ? 1 : 0), OU: (a, b) => (a || b ? 1 : 0), NAO: (a) => (a ? 0 : 1),
    XOU: (a, b) => G.OU(G.E(a, G.NAO(b)), G.E(G.NAO(a), b)),
    somador(a, b, vem) { const x = G.XOU(a, b); return { s: G.XOU(x, vem), v: G.OU(G.E(a, b), G.E(vem, x)) }; },
    trava: (set, reset, q) => G.OU(set, G.E(q, G.NAO(reset))),
  };
  const OPS = ['NOP', 'LDA', 'STA', 'ADD', 'SUB', 'LDI', 'JMP', 'JZ', 'JC', 'OUT', 'IN', 'AND', 'OR', 'XOR', 'SHL', 'HLT'];
  const COM_END = new Set(['LDA', 'STA', 'ADD', 'SUB', 'LDI', 'JMP', 'JZ', 'JC', 'AND', 'OR', 'XOR']);
  const FASES = ['BUSCA', 'DECODIFICA', 'OPERANDO', 'EXECUTA', 'AVANÇA'];
  const bitsDe = (v, n) => { const o = []; for (let i = 0; i < n; i++) o.push((v >>> i) & 1); return o; };
  const valDe = (b) => b.reduce((s, x, i) => s + (x ? 1 << i : 0), 0);

  class RelayComputer {
    /** opc: { bits: 8–24, palavras: 4–64, nome } */
    constructor(opc) {
      opc = opc || {}; this.bits = Math.max(4, Math.min(24, opc.bits || 8)); this.palavras = Math.max(4, Math.min(64, opc.palavras || 16)); this.nome = opc.nome || 'Computador a relé';
      this.clockFrequency = 2; this.isRunning = false; this.parado = false; this.ciclos = 0; this.pulsos = 0; this._acc = 0; this.ouvintes = [];
      /* grupos de relés (ordem = ordem nos bastidores) */
      const N = this.bits; this.grupos = {}; let k = 0; const g = (nome, n) => { this.grupos[nome] = { i0: k, n }; k += n; };
      g('SEQ', 5); g('LEITOR', 11); g('IR', 10); g('DEC', 16); g('PC', 6); g('A', N); g('B', N); g('SOMA', N); g('VAI', N); g('Z', 1); g('C', 1); g('SAIDA', N); g('SEL', this.palavras); g('MEM', this.palavras * N);
      this.total = k; this.rele = new Uint8Array(k); this.fita = []; this.chaves = 0; this.fonte = ''; this.fase = 0; this.ultimo = null; this.erros = [];
    }
    /* ─────────────── acesso aos grupos ─────────────── */
    ler(gr) { const q = this.grupos[gr]; return valDe(Array.from(this.rele.subarray(q.i0, q.i0 + q.n))); }
    _gravar(gr, valor, mud, off) { const q = this.grupos[gr], o = (off || 0); const b = bitsDe(valor >>> 0, q.n); for (let i = 0; i < q.n && o + i < q.n; i++) { const j = q.i0 + o + i; if (this.rele[j] !== b[i]) { this.rele[j] = b[i]; mud.push(j); } } }
    _bit(gr, i, v, mud) { const j = this.grupos[gr].i0 + i; if (this.rele[j] !== v) { this.rele[j] = v; mud.push(j); } }
    mem(a) { const N = this.bits, q = this.grupos.MEM, i0 = q.i0 + a * N; return valDe(Array.from(this.rele.subarray(i0, i0 + N))); }
    _memGravar(a, v, mud) { const N = this.bits, q = this.grupos.MEM, i0 = q.i0 + a * N, b = bitsDe(v >>> 0, N); for (let i = 0; i < N; i++) { const atual = this.rele[i0 + i], novo = G.trava(b[i], 1, 0) /* SET/RESET: escrita apaga e regrava */; if (atual !== novo) { this.rele[i0 + i] = novo; mud.push(i0 + i); } } }
    get A() { return this.ler('A'); } get PC() { return this.ler('PC'); } get SAIDA() { return this.ler('SAIDA'); } get mascara() { return this.bits >= 31 ? 0xffffffff : (1 << this.bits) - 1; }
    on(fn) { this.ouvintes.push(fn); return () => { this.ouvintes = this.ouvintes.filter((f) => f !== fn); }; }
    _emitir(ev) { this.ouvintes.forEach((f) => { try { f(ev); } catch (e) { console.warn('[RelayComputer]', e); } }); }

    /* ─────────────── montagem (assembler) ─────────────── */
    static montar(texto) {
      const linhas = String(texto || '').split(/\r?\n/), rot = {}, prog = [], dados = [], erros = []; let pc = 0;
      linhas.forEach((l) => { const s = l.replace(/;.*/, '').trim(); if (!s) return; const m = s.match(/^([A-Za-z_]\w*):\s*(.*)$/); if (m) { rot[m[1].toLowerCase()] = pc; if (m[2].trim() && !/^\.dado/i.test(m[2].trim())) pc++; return; } if (/^\.dado/i.test(s)) return; pc++; });
      pc = 0;
      linhas.forEach((l, nl) => {
        let s = l.replace(/;.*/, '').trim(); if (!s) return; const m = s.match(/^([A-Za-z_]\w*):\s*(.*)$/); if (m) s = m[2].trim(); if (!s) return;
        const d = s.match(/^\.dado\s+(\d+)\s+(-?\d+)$/i); if (d) { dados.push([+d[1], +d[2]]); return; }
        const [mn, arg] = s.split(/\s+/); const op = OPS.indexOf(String(mn).toUpperCase()); if (op < 0) { erros.push('linha ' + (nl + 1) + ': instrução "' + mn + '" desconhecida'); pc++; return; }
        let a = 0; if (COM_END.has(OPS[op])) { if (arg == null) erros.push('linha ' + (nl + 1) + ': ' + OPS[op] + ' precisa de endereço'); else if (/^\d+$/.test(arg)) a = +arg; else if (rot[arg.toLowerCase()] != null) a = rot[arg.toLowerCase()]; else erros.push('linha ' + (nl + 1) + ': rótulo "' + arg + '" não existe'); }
        if (a > 63) erros.push('linha ' + (nl + 1) + ': endereço ' + a + ' > 63'); prog.push((op << 6) | (a & 63)); pc++;
      });
      return { codigos: prog, dados, erros };
    }
    static desmontar(c) { const op = OPS[(c >> 6) & 15], a = c & 63; return COM_END.has(op) ? op + ' ' + a : op; }
    /** linha da fita: 10 bits de dados + paridade par (bit 10) */
    static linhaFita(c) { let p = 0; for (let i = 0; i < 10; i++) p ^= (c >> i) & 1; return (c & 1023) | (p << 10); }

    /* ─────────────── carga / estado ─────────────── */
    carregarFonte(texto) {
      const r = RelayComputer.montar(texto); this.erros = r.erros; if (r.erros.length) return r; this.fonte = texto; this.fita = r.codigos.slice(); const mud = [];
      r.dados.forEach(([a, v]) => { if (a < this.palavras) this._memGravar(a, v & this.mascara, mud); }); this.reiniciar(); this._emitir({ tipo: 'fita', fita: this.fita }); return r;
    }
    reiniciar() { const mud = []; ['SEQ', 'LEITOR', 'IR', 'DEC', 'PC', 'A', 'B', 'SOMA', 'VAI', 'Z', 'C', 'SEL'].forEach((g) => this._gravar(g, 0, mud)); this.fase = 0; this.parado = false; this.ciclos = 0; this._emitir({ tipo: 'pulso', mudou: mud, fase: 0, acao: 'reinicio' }); }
    exportar() { const mem = []; for (let a = 0; a < this.palavras; a++) mem.push(this.mem(a)); return { fonte: this.fonte, fita: this.fita.slice(), mem, A: this.A, PC: this.PC, SAIDA: this.SAIDA, chaves: this.chaves, clock: this.clockFrequency, fase: this.fase, Z: this.ler('Z'), C: this.ler('C') }; }
    importar(e) {
      if (!e) return; const mud = []; if (e.fonte != null) this.fonte = e.fonte; if (Array.isArray(e.fita)) this.fita = e.fita.slice(); if (Array.isArray(e.mem)) e.mem.forEach((v, a) => { if (a < this.palavras) this._memGravar(a, v & this.mascara, mud); });
      ['A', 'PC', 'SAIDA', 'Z', 'C'].forEach((g) => { if (e[g] != null) this._gravar(g, e[g], mud); }); if (e.chaves != null) this.chaves = e.chaves & this.mascara; if (e.clock) this.clockFrequency = Math.max(0.25, Math.min(8, e.clock));
    }
    setClock(hz) { this.clockFrequency = Math.max(0.25, Math.min(this.clockMax || 8, +hz || 1)); return this.clockFrequency; }
    setChaves(v) { this.chaves = (v >>> 0) & this.mascara; this._emitir({ tipo: 'chaves', chaves: this.chaves }); }
    run() { if (!this.fita.length) return false; if (this.parado) this.reiniciar(); this.isRunning = true; this._emitir({ tipo: 'estado', isRunning: true }); return true; }
    stop() { this.isRunning = false; this._emitir({ tipo: 'estado', isRunning: false }); }
    /** relógio: chamado a cada quadro com dt (s); dispara um pulso a cada 1/f s */
    tick(dt) { if (!this.isRunning) return 0; this._acc += Math.min(dt, this.clockMax ? 0.25 : 1); const T = 1 / this.clockFrequency, lim = this.clockMax ? 64 : 4; let n = 0; while (this._acc >= T && this.isRunning && n < lim) { this._acc -= T; this.pulso(); n++; } return n; }

    /* ─────────────── um pulso = uma fase do ciclo ─────────────── */
    pulso() {
      const N = this.bits, mud = [], f = this.fase; let acao = FASES[f];
      this._gravar('SEQ', 1 << f, mud);                                                          /* anel de fases (contador em anel de relés) */
      if (f === 0) {   /* BUSCA: os relés do leitor sentem os furos da linha da fita; IR trava a instrução */
        const pc = this.PC; if (pc >= this.fita.length) { this.parado = true; this.isRunning = false; acao = 'FIM DA FITA'; this._emitir({ tipo: 'pulso', mudou: mud, fase: f, acao }); return mud; }
        const lin = RelayComputer.linhaFita(this.fita[pc]); this._gravar('LEITOR', lin, mud); this._gravar('IR', lin & 1023, mud);
      } else if (f === 1) {   /* DECODIFICA: árvore de contatos → uma linha do decodificador e um seletor de palavra */
        const ir = this.ler('IR'), op = (ir >> 6) & 15, a = ir & 63; this._gravar('DEC', 1 << op, mud); this._gravar('SEL', a < this.palavras && COM_END.has(OPS[op]) && OPS[op] !== 'LDI' && !/^J/.test(OPS[op]) ? 1 << a : 0, mud);
        acao += ' ' + OPS[op];
      } else if (f === 2) {   /* OPERANDO: B ← memória (pelo seletor) ou imediato */
        const ir = this.ler('IR'), op = OPS[(ir >> 6) & 15], a = ir & 63; let b = 0;
        if (op === 'LDI') b = a; else if (op === 'IN') b = this.chaves; else if (COM_END.has(op) && !/^J/.test(op) && op !== 'STA') b = a < this.palavras ? this.mem(a) : 0;
        this._gravar('B', b & this.mascara, mud);
      } else if (f === 3) {   /* EXECUTA: somador de relés, portas, memória, saída */
        const ir = this.ler('IR'), op = OPS[(ir >> 6) & 15], a = ir & 63, A = this.A, B = this.ler('B'); let res = A, flagsMudam = false;
        const somar = (x, y, vem) => { const xb = bitsDe(x, N), yb = bitsDe(y, N); let v = vem; const s = []; for (let i = 0; i < N; i++) { const r = G.somador(xb[i], yb[i], v); this._bit('SOMA', i, r.s, mud); this._bit('VAI', i, r.v, mud); s.push(r.s); v = r.v; } return { valor: valDe(s), vai: v }; };
        const porta = (fn) => { const xb = bitsDe(A, N), yb = bitsDe(B, N), s = xb.map((x, i) => fn(x, yb[i])); s.forEach((x, i) => this._bit('SOMA', i, x, mud)); return valDe(s); };
        if (op === 'LDA' || op === 'LDI' || op === 'IN') { res = B; flagsMudam = true; }
        else if (op === 'ADD') { const r = somar(A, B, 0); res = r.valor; this._gravar('C', r.vai, mud); flagsMudam = true; }
        else if (op === 'SUB') { const r = somar(A, (~B) & this.mascara, 1); res = r.valor; this._gravar('C', G.NAO(r.vai), mud); flagsMudam = true; }   /* C = empresta */
        else if (op === 'AND') { res = porta(G.E); flagsMudam = true; } else if (op === 'OR') { res = porta(G.OU); flagsMudam = true; } else if (op === 'XOR') { res = porta(G.XOU); flagsMudam = true; }
        else if (op === 'SHL') { const r = somar(A, A, 0); res = r.valor; this._gravar('C', r.vai, mud); flagsMudam = true; }
        else if (op === 'STA') { if (a < this.palavras) this._memGravar(a, A, mud); }
        else if (op === 'OUT') { this._gravar('SAIDA', A, mud); }
        else if (op === 'HLT') { this.parado = true; this.isRunning = false; acao = 'PARADA (HLT)'; }
        if (flagsMudam) { res &= this.mascara; this._gravar('A', res, mud); this._gravar('Z', res === 0 ? 1 : 0, mud); }
        acao += ' ' + op;
      } else {   /* AVANÇA: contador de programa (meio-somadores) ou destino do salto */
        const ir = this.ler('IR'), op = OPS[(ir >> 6) & 15], a = ir & 63, Z = this.ler('Z'), Cf = this.ler('C');
        let novo; if (op === 'JMP' || (op === 'JZ' && Z) || (op === 'JC' && Cf)) novo = a; else { const qb = bitsDe(this.PC, 6); let v = 1; const s = qb.map((q) => { const r = G.XOU(q, v); v = G.E(q, v); return r; }); novo = valDe(s); }
        this._gravar('PC', novo, mud); this._gravar('DEC', 0, mud); this._gravar('SEL', 0, mud); this.ciclos++; acao += ' → PC ' + novo;
      }
      this.fase = (f + 1) % 5; if (this.parado && f === 3) this.fase = 0; this.pulsos++; this.ultimo = { fase: f, acao, mudou: mud.length };
      this._emitir({ tipo: 'pulso', mudou: mud, fase: f, acao });
      return mud;
    }
    /** executa até parar (para testes): devolve o número de instruções */
    executarTudo(max) { this.run(); let n = 0; while (this.isRunning && n < (max || 20000)) { this.pulso(); n++; } this.isRunning = false; return this.ciclos; }
    nomeDoRele(j) { for (const k of Object.keys(this.grupos)) { const q = this.grupos[k]; if (j >= q.i0 && j < q.i0 + q.n) return k + '[' + (j - q.i0) + ']'; } return '?'; }
  }
  const EXEMPLOS = {
    soma: { nome: 'Soma de dois números', fonte: '; soma 7 + 5 e mostra nas lâmpadas\n        LDA 12\n        ADD 13\n        STA 14\n        OUT\n        HLT\n.dado 12 7\n.dado 13 5' },
    contagem: { nome: 'Contagem regressiva (laço)', fonte: '; conta de 9 até 0\n        LDI 9\n        STA 12\nlaco:   LDA 12\n        OUT\n        JZ fim\n        SUB 13\n        STA 12\n        JMP laco\nfim:    HLT\n.dado 13 1' },
    multiplica: { nome: 'Multiplicação por somas sucessivas', fonte: '; 6 × 4 → endereço 14\n        LDI 0\n        STA 14\nlaco:   LDA 13\n        JZ fim\n        SUB 15\n        STA 13\n        LDA 14\n        ADD 12\n        STA 14\n        JMP laco\nfim:    LDA 14\n        OUT\n        HLT\n.dado 12 6\n.dado 13 4\n.dado 15 1' },
    fibonacci: { nome: 'Sequência de Fibonacci', fonte: '; mostra 0 1 1 2 3 5 8 … até estourar a palavra\n        LDI 0\n        STA 12\n        LDI 1\n        STA 13\nlaco:   LDA 12\n        OUT\n        ADD 13\n        JC fim\n        STA 14\n        LDA 13\n        STA 12\n        LDA 14\n        STA 13\n        JMP laco\nfim:    HLT' },
    chaves: { nome: 'Chaves + constante', fonte: '; lê as chaves do painel, soma 10 e mostra\n        IN\n        ADD 12\n        OUT\n        HLT\n.dado 12 10' },
  };
  window.RelayComputerEngine = { RelayComputer, G, OPS, FASES, EXEMPLOS, montar: RelayComputer.montar, desmontar: RelayComputer.desmontar, linhaFita: RelayComputer.linhaFita };
})();
