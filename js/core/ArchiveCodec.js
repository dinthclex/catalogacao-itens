/* =====================================================================================================================
 * js/core/ArchiveCodec.js — [235ª rodada, 12/10/2026] ARQUIVOS COMPACTADOS DO BACKUP (window.ArchiveCodec).
 *
 * Pedido: "No botão 'Exportar backup', nas 'configurações do app', adicione uma aba para o compactado. Além de .json e .txt, também, terá o
 * compactado. Deve poder exportar/importar os arquivos compactos que mais são usados: .zip, .rar, .7z e outros. Deve poder distinguir se é
 * um arquivo do mapa ou se é outra coisa que foi compactada. Esta verificação deve ser feita também para o .json e .txt."
 *
 * FORMATOS
 *   .zip       ler e gravar (JSZip, já incluído no app em lib/jszip.min.js; DEFLATE)
 *   .7z        ler: métodos Copy, LZMA, LZMA2 (decodificador LZMA/LZMA2 próprio, portado da especificação de referência LzmaSpec, domínio
 *              público) e Deflate; cabeçalho comum ou comprimido (padrão do 7-Zip). Gravar: arquivo 7z sólido com o método Deflate
 *              (ID 04 01 08 — o 7-Zip abre normalmente) e CRC32 de cada arquivo.
 *   .tar, .tar.gz/.tgz, .gz   ler e gravar (gzip pelo CompressionStream do navegador).
 *   .xz        ler (contêiner xz + LZMA2).
 *   .rar       ler RAR4 e RAR5 com arquivos ARMAZENADOS (método "store"). O algoritmo de compressão do RAR é proprietário e não tem
 *              implementação livre que caiba no app: um .rar comprimido é reconhecido e o app explica como resolver (salvar como .zip ou .7z).
 *              Gravar .rar não é possível pelo mesmo motivo (licença do formato).
 *   .bz2       reconhecido, mas não lido (o app avisa).
 * CLASSIFICAÇÃO (classificar): para cada arquivo — dentro do compactado, ou um .json/.txt solto — diz o que ele é: backup do app (itens,
 *   mapas, fotos…), mapa solto em .json, mapa em texto (tags ou planta ASCII), ou OUTRO conteúdo (não é mapa — ignorado na importação).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* ─────────── CRC32 ─────────── */
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const te = new TextEncoder(), td = new TextDecoder('utf-8');
  const u8 = (x) => (x instanceof Uint8Array ? x : typeof x === 'string' ? te.encode(x) : new Uint8Array(x));
  async function streamar(bytes, ts) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ts)).arrayBuffer()); }
  const gzip = (b) => streamar(b, new CompressionStream('gzip')), gunzip = (b) => streamar(b, new DecompressionStream('gzip'));
  const deflateRaw = (b) => streamar(b, new CompressionStream('deflate-raw')), inflateRaw = (b) => streamar(b, new DecompressionStream('deflate-raw'));

  /* ─────────── detecção pelo conteúdo (assinatura) ─────────── */
  function detectar(b, nome) {
    b = u8(b); const n = String(nome || '').toLowerCase(), s = (i, arr) => arr.every((v, k) => b[i + k] === v);
    if (s(0, [0x50, 0x4B, 0x03, 0x04]) || s(0, [0x50, 0x4B, 0x05, 0x06])) return 'zip';
    if (s(0, [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C])) return '7z';
    if (s(0, [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x01, 0x00])) return 'rar5';
    if (s(0, [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x00])) return 'rar4';
    if (s(0, [0x1F, 0x8B])) return 'gzip';
    if (s(0, [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00])) return 'xz';
    if (s(0, [0x42, 0x5A, 0x68])) return 'bz2';
    if (b.length >= 512 && s(257, [0x75, 0x73, 0x74, 0x61, 0x72])) return 'tar';
    if (/\.tar$/.test(n) && b.length >= 512) return 'tar';
    return null;
  }

  /* ═════════════ LZMA / LZMA2 (decodificador — port da especificação de referência LzmaSpec, domínio público) ═════════════ */
  class RC {
    constructor(b, p) { this.b = b; this.p = p; this.range = 0xFFFFFFFF; this.code = 0; const z = b[this.p++]; for (let i = 0; i < 4; i++) this.code = ((this.code << 8) | b[this.p++]) >>> 0; if (z !== 0 || this.code === this.range) throw new Error('LZMA: fluxo corrompido'); }
    norm() { if (this.range < 0x1000000) { this.range = (this.range << 8) >>> 0; this.code = ((this.code << 8) | this.b[this.p++]) >>> 0; } }
    direto(n) { let r = 0; do { this.range = this.range >>> 1; this.code = (this.code - this.range) >>> 0; const t = 0 - (this.code >>> 31); this.code = (this.code + (this.range & t)) >>> 0; this.norm(); r = (r * 2) + (t + 1); } while (--n); return r; }
    bit(p, i) { let v = p[i]; const bound = (this.range >>> 11) * v; let s; if (this.code < bound) { v += (2048 - v) >>> 5; this.range = bound; s = 0; } else { v -= v >>> 5; this.code = (this.code - bound) >>> 0; this.range = (this.range - bound) >>> 0; s = 1; } p[i] = v; this.norm(); return s; }
    arvore(p, off, n) { let m = 1; for (let i = 0; i < n; i++) m = (m << 1) + this.bit(p, off + m); return m - (1 << n); }
    arvoreRev(p, off, n) { let m = 1, s = 0; for (let i = 0; i < n; i++) { const b = this.bit(p, off + m); m = (m << 1) + b; s |= b << i; } return s; }
  }
  class LenDec { constructor() { this.ch = new Uint16Array(2); this.low = new Uint16Array(128); this.mid = new Uint16Array(128); this.high = new Uint16Array(256); } reset() { [this.ch, this.low, this.mid, this.high].forEach((a) => a.fill(1024)); }
    dec(rc, ps) { if (!rc.bit(this.ch, 0)) return rc.arvore(this.low, ps << 3, 3); if (!rc.bit(this.ch, 1)) return 8 + rc.arvore(this.mid, ps << 3, 3); return 16 + rc.arvore(this.high, 0, 8); } }
  class LzmaDec {
    constructor(out) { this.out = out; this.pos = 0; this.isMatch = new Uint16Array(192); this.isRep = new Uint16Array(12); this.g0 = new Uint16Array(12); this.g1 = new Uint16Array(12); this.g2 = new Uint16Array(12); this.rep0Long = new Uint16Array(192); this.posSlot = new Uint16Array(256); this.posDec = new Uint16Array(115); this.align = new Uint16Array(16); this.len = new LenDec(); this.repLen = new LenDec(); }
    props(lc, lp, pb) { this.lc = lc; this.lp = lp; this.pb = pb; this.lit = new Uint16Array(0x300 << (lc + lp)); }
    reset() { [this.lit, this.isMatch, this.isRep, this.g0, this.g1, this.g2, this.rep0Long, this.posSlot, this.posDec, this.align].forEach((a) => a.fill(1024)); this.len.reset(); this.repLen.reset(); this.state = 0; this.r0 = this.r1 = this.r2 = this.r3 = 0; }
    dist(rc, len) {
      const ls = len < 3 ? len : 3, slot = rc.arvore(this.posSlot, ls << 6, 6); if (slot < 4) return slot;
      const nd = (slot >>> 1) - 1; let d = (2 + (slot & 1)) * Math.pow(2, nd);
      if (slot < 14) d += rc.arvoreRev(this.posDec, d - slot, nd); else { d += rc.direto(nd - 4) * 16; d += rc.arvoreRev(this.align, 0, 4); }
      return d;
    }
    /** decodifica até this.pos === fim (ou marcador de fim) */
    decodificar(rc, fim) {
      const o = this.out, pbm = (1 << this.pb) - 1, lpm = (1 << this.lp) - 1, lc = this.lc;
      while (this.pos < fim) {
        const ps = this.pos & pbm, st = this.state;
        if (!rc.bit(this.isMatch, (st << 4) + ps)) {
          const prev = this.pos > 0 ? o[this.pos - 1] : 0, base = 0x300 * (((this.pos & lpm) << lc) + (prev >>> (8 - lc))); let sym = 1;
          if (st >= 7) { let mb = o[this.pos - this.r0 - 1]; do { const mbit = (mb >>> 7) & 1; mb <<= 1; const b = rc.bit(this.lit, base + ((1 + mbit) << 8) + sym); sym = (sym << 1) | b; if (mbit !== b) break; } while (sym < 0x100); }
          while (sym < 0x100) sym = (sym << 1) | rc.bit(this.lit, base + sym);
          o[this.pos++] = sym - 0x100; this.state = st < 4 ? 0 : st < 10 ? st - 3 : st - 6; continue;
        }
        let len;
        if (rc.bit(this.isRep, st)) {
          if (this.pos === 0) throw new Error('LZMA: repetição sem dados');
          if (!rc.bit(this.g0, st)) { if (!rc.bit(this.rep0Long, (st << 4) + ps)) { this.state = st < 7 ? 9 : 11; o[this.pos] = o[this.pos - this.r0 - 1]; this.pos++; continue; } }
          else { let d; if (!rc.bit(this.g1, st)) d = this.r1; else { if (!rc.bit(this.g2, st)) d = this.r2; else { d = this.r3; this.r3 = this.r2; } this.r2 = this.r1; } this.r1 = this.r0; this.r0 = d; }
          len = this.repLen.dec(rc, ps); this.state = st < 7 ? 8 : 11;
        } else {
          this.r3 = this.r2; this.r2 = this.r1; this.r1 = this.r0; len = this.len.dec(rc, ps); this.state = st < 7 ? 7 : 10;
          this.r0 = this.dist(rc, len); if (this.r0 === 0xFFFFFFFF) return true;   /* marcador de fim */
          if (this.r0 >= this.pos) throw new Error('LZMA: distância inválida');
        }
        len += 2; for (let k = 0; k < len && this.pos < fim; k++) { o[this.pos] = o[this.pos - this.r0 - 1]; this.pos++; }
      }
      return false;
    }
  }
  function lzmaProps(d) { const lc = d % 9; d = (d / 9) | 0; return { lc, lp: d % 5, pb: (d / 5) | 0 }; }
  /** LZMA "cru" (7z, método 03 01 01): props = 5 bytes; tamanho de saída conhecido */
  function lzmaDecode(inp, props, outSize) { const out = new Uint8Array(outSize), dec = new LzmaDec(out), p = lzmaProps(props[0]); dec.props(p.lc, p.lp, p.pb); dec.reset(); dec.decodificar(new RC(inp, 0), outSize); return out; }
  /** tamanho total de saída de um fluxo LZMA2 (lendo só os cabeçalhos dos pedaços) */
  function lzma2Tamanho(inp, p0) { let p = p0 || 0, t = 0; for (;;) { const c = inp[p++]; if (c === 0 || c === undefined) return { t, fim: p }; if (c === 1 || c === 2) { const s = ((inp[p] << 8) | inp[p + 1]) + 1; t += s; p += 2 + s; continue; } if (c < 0x80) throw new Error('LZMA2: pedaço inválido'); t += ((c & 0x1F) << 16) + ((inp[p] << 8) | inp[p + 1]) + 1; const ps = ((inp[p + 2] << 8) | inp[p + 3]) + 1; p += 4 + ((c >>> 5) & 3 >= 2 ? 1 : 0) + ps; } }
  function lzma2Decode(inp, outSize, p0) {
    let p = p0 || 0; if (outSize == null) outSize = lzma2Tamanho(inp, p).t; const out = new Uint8Array(outSize), dec = new LzmaDec(out);
    for (;;) {
      const c = inp[p++]; if (c === 0 || c === undefined) break;
      if (c === 1 || c === 2) { const s = ((inp[p] << 8) | inp[p + 1]) + 1; p += 2; out.set(inp.subarray(p, p + s), dec.pos); dec.pos += s; p += s; continue; }
      const unp = ((c & 0x1F) << 16) + ((inp[p] << 8) | inp[p + 1]) + 1, pk = ((inp[p + 2] << 8) | inp[p + 3]) + 1; p += 4; const modo = (c >>> 5) & 3;
      if (modo >= 2) { const pr = lzmaProps(inp[p++]); dec.props(pr.lc, pr.lp, pr.pb); }
      if (modo >= 1) dec.reset();
      dec.decodificar(new RC(inp, p), dec.pos + unp); p += pk;
    }
    return out;
  }

  /* ═════════════ 7z ═════════════ */
  class Leitor { constructor(b, p) { this.b = b; this.p = p || 0; } byte() { return this.b[this.p++]; }
    num() { const f = this.byte(); let mask = 0x80, v = 0; for (let i = 0; i < 8; i++) { if ((f & mask) === 0) return v + (f & (mask - 1)) * Math.pow(2, 8 * i); v += this.byte() * Math.pow(2, 8 * i); mask >>>= 1; } return v; }
    u32() { const v = this.b[this.p] | (this.b[this.p + 1] << 8) | (this.b[this.p + 2] << 16) | (this.b[this.p + 3] << 24); this.p += 4; return v >>> 0; }
    u64() { const lo = this.u32(), hi = this.u32(); return hi * 4294967296 + lo; }
    bits(n) { const r = []; let m = 0, b = 0; for (let i = 0; i < n; i++) { if (!m) { b = this.byte(); m = 0x80; } r.push(!!(b & m)); m >>>= 1; } return r; }
    bitsOuTodos(n) { const all = this.byte(); return all ? new Array(n).fill(true) : this.bits(n); } }
  function ler7zStreams(L) {
    const S = { packPos: 0, packSizes: [], folders: [], unpackPorFolder: [], subNums: null, subSizes: null, subCrcs: null };
    let id = L.byte();
    if (id === 0x06) { S.packPos = L.num(); const n = L.num(); id = L.byte(); if (id === 0x09) { for (let i = 0; i < n; i++) S.packSizes.push(L.num()); id = L.byte(); } if (id === 0x0A) { const def = L.bitsOuTodos(n); def.forEach((d) => { if (d) L.u32(); }); id = L.byte(); } if (id !== 0x00) throw new Error('7z: PackInfo'); id = L.byte(); }
    if (id === 0x07) {
      if (L.byte() !== 0x0B) throw new Error('7z: Folder'); const nf = L.num(); if (L.byte() !== 0) throw new Error('7z: folders externos não suportados');
      for (let f = 0; f < nf; f++) {
        const nc = L.num(), coders = []; let nOutTot = 0, nInTot = 0;
        for (let c = 0; c < nc; c++) { const fl = L.byte(), idSize = fl & 0x0F, idB = L.b.subarray(L.p, L.p + idSize); L.p += idSize; let nIn = 1, nOut = 1; if (fl & 0x10) { nIn = L.num(); nOut = L.num(); } let props = null; if (fl & 0x20) { const ps = L.num(); props = L.b.subarray(L.p, L.p + ps); L.p += ps; } coders.push({ id: [...idB].map((x) => x.toString(16).padStart(2, '0')).join(''), nIn, nOut, props }); nInTot += nIn; nOutTot += nOut; }
        const bind = []; for (let i = 0; i < nOutTot - 1; i++) bind.push([L.num(), L.num()]); const nPacked = nInTot - bind.length, packed = []; if (nPacked > 1) for (let i = 0; i < nPacked; i++) packed.push(L.num());
        S.folders.push({ coders, bind, packed, nOutTot });
      }
      if (L.byte() !== 0x0C) throw new Error('7z: CodersUnPackSize'); S.folders.forEach((fo) => { fo.unpack = []; for (let i = 0; i < fo.nOutTot; i++) fo.unpack.push(L.num()); });
      id = L.byte(); if (id === 0x0A) { const def = L.bitsOuTodos(nf); def.forEach((d, i) => { if (d) S.folders[i].crc = L.u32(); }); id = L.byte(); }
      if (id !== 0x00) throw new Error('7z: UnpackInfo'); id = L.byte();
    }
    if (id === 0x08) {
      const nf = S.folders.length; S.subNums = new Array(nf).fill(1); id = L.byte();
      if (id === 0x0D) { for (let i = 0; i < nf; i++) S.subNums[i] = L.num(); id = L.byte(); }
      S.subSizes = []; for (let i = 0; i < nf; i++) { const n = S.subNums[i]; if (!n) continue; const tot = S.folders[i].unpack[S.folders[i].unpack.length - 1 - 0]; let soma = 0; const tam = []; if (id === 0x09) { for (let k = 0; k < n - 1; k++) { const s = L.num(); tam.push(s); soma += s; } } tam.push(tamanhoFolder(S.folders[i]) - soma); S.subSizes.push(...tam); }
      if (id === 0x09) id = L.byte();
      if (id === 0x0A) { const tot = S.subNums.reduce((a, b) => a + b, 0), def = L.bitsOuTodos(tot); S.subCrcs = def.map((d) => (d ? L.u32() : null)); id = L.byte(); }
      while (id !== 0x00) { id = L.byte(); }
      id = L.byte();
    }
    if (id !== 0x00) throw new Error('7z: StreamsInfo');
    return S;
  }
  /** tamanho final de um folder = saída que não é entrada de nenhum bind pair */
  function tamanhoFolder(fo) { for (let i = fo.unpack.length - 1; i >= 0; i--) if (!fo.bind.some((b) => b[1] === i)) return fo.unpack[i]; return fo.unpack[fo.unpack.length - 1]; }
  async function decodificarFolder(buf, fo, packIni, packSize) {
    if (fo.coders.length !== 1) throw new Error('7z: cadeia de métodos (' + fo.coders.map((c) => c.id).join('+') + ') não suportada — salve o arquivo sem filtros (só LZMA/LZMA2/Deflate)');
    const c = fo.coders[0], dados = buf.subarray(packIni, packIni + packSize), tam = tamanhoFolder(fo);
    if (c.id === '00') return dados.slice(0, tam);
    if (c.id === '030101') return lzmaDecode(dados, c.props, tam);
    if (c.id === '21') return lzma2Decode(dados, tam);
    if (c.id === '040108') return (await inflateRaw(dados)).subarray(0, tam);
    if (c.id === '06f10701') throw new Error('7z protegido por senha (AES) — não suportado');
    throw new Error('7z: método ' + c.id + ' não suportado (use LZMA, LZMA2 ou Deflate)');
  }
  async function ler7z(buf) {
    buf = u8(buf); const L0 = new Leitor(buf, 12), off = L0.u64(), tam = L0.u64(); let H = new Leitor(buf, 32 + off); const fimHdr = 32 + off + tam;
    if (H.b[H.p] === 0x17) { H.p++; const S = ler7zStreams(H); let pos = 32 + S.packPos; const partes = []; for (let i = 0; i < S.folders.length; i++) { partes.push(await decodificarFolder(buf, S.folders[i], pos, S.packSizes[i])); pos += S.packSizes[i]; } H = new Leitor(partes[0], 0); }
    if (H.byte() !== 0x01) throw new Error('7z: cabeçalho inválido');
    let id = H.byte(), S = null, arquivos = [];
    if (id === 0x02) { while (H.byte() !== 0x00) { /* pula propriedades */ } id = H.byte(); }
    if (id === 0x03) { ler7zStreams(H); id = H.byte(); }
    if (id === 0x04) { S = ler7zStreams(H); id = H.byte(); }
    if (id === 0x05) {
      const n = H.num(); arquivos = Array.from({ length: n }, () => ({ nome: '', vazio: false, dir: false })); let vazios = null, vaziosArq = null;
      for (;;) { const t = H.byte(); if (t === 0x00) break; const sz = H.num(), fim = H.p + sz;
        if (t === 0x0E) { vazios = H.bits(n); vazios.forEach((v, i) => { arquivos[i].vazio = v; }); }
        else if (t === 0x0F) { const nv = vazios ? vazios.filter(Boolean).length : 0; vaziosArq = H.bits(nv); }
        else if (t === 0x11) { H.byte(); let i = 0, s = ''; while (H.p < fim && i < n) { const c = H.b[H.p] | (H.b[H.p + 1] << 8); H.p += 2; if (c === 0) { arquivos[i++].nome = s; s = ''; } else s += String.fromCharCode(c); } }
        H.p = fim; }
      if (vazios) { let k = 0; arquivos.forEach((a) => { if (a.vazio) { a.dir = !(vaziosArq && vaziosArq[k]); k++; } }); }
    }
    const saida = []; if (!S) return arquivos.filter((a) => !a.dir).map((a) => ({ nome: a.nome, dados: new Uint8Array(0) }));
    let pos = 32 + S.packPos, fi = 0, si = 0; const fluxos = [];
    for (let i = 0; i < S.folders.length; i++) { const dados = await decodificarFolder(buf, S.folders[i], pos, S.packSizes[i]); pos += S.packSizes[i]; let o = 0; const nsub = S.subNums ? S.subNums[i] : 1; for (let k = 0; k < nsub; k++) { const t = S.subSizes ? S.subSizes[si] : dados.length; const d = dados.subarray(o, o + t); if (S.subCrcs && S.subCrcs[si] != null && crc32(d) !== S.subCrcs[si]) throw new Error('7z: CRC não confere em um arquivo (arquivo danificado)'); fluxos.push(d); o += t; si++; } }
    arquivos.forEach((a) => { if (a.dir) return; if (a.vazio) saida.push({ nome: a.nome, dados: new Uint8Array(0) }); else saida.push({ nome: a.nome, dados: fluxos[fi++] }); });
    void fimHdr; return saida;
  }
  function wnum(v, out) { if (v < 0x80) { out.push(v); return; } let first = 0, mask = 0x80, i; for (i = 0; i < 8; i++) { if (v < Math.pow(2, 7 * (i + 1))) { first |= Math.floor(v / Math.pow(2, 8 * i)); break; } first |= mask; mask >>>= 1; } out.push(first & 0xFF); for (let k = 0; k < i; k++) out.push(Math.floor(v / Math.pow(2, 8 * k)) & 0xFF); }
  const pushU32 = (o, v) => { o.push(v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF); };
  const pushU64 = (o, v) => { pushU32(o, v >>> 0); pushU32(o, Math.floor(v / 4294967296)); };
  function bitsBytes(arr, o) { let b = 0, m = 0x80; arr.forEach((v) => { if (v) b |= m; m >>>= 1; if (!m) { o.push(b); b = 0; m = 0x80; } }); if (m !== 0x80) o.push(b); }
  /** grava 7z sólido com Deflate */
  async function criar7z(arquivos) {
    const cheios = arquivos.filter((a) => a.dados.length), total = cheios.reduce((s, a) => s + a.dados.length, 0), junto = new Uint8Array(total); let o = 0; cheios.forEach((a) => { junto.set(a.dados, o); o += a.dados.length; });
    const pack = cheios.length ? await deflateRaw(junto) : new Uint8Array(0), h = [0x01];
    if (cheios.length) {
      h.push(0x04, 0x06); wnum(0, h); wnum(1, h); h.push(0x09); wnum(pack.length, h); h.push(0x00);
      h.push(0x07, 0x0B); wnum(1, h); h.push(0x00, 0x01, 0x03, 0x04, 0x01, 0x08); h.push(0x0C); wnum(total, h); h.push(0x0A, 0x01); pushU32(h, crc32(junto)); h.push(0x00);
      h.push(0x08, 0x0D); wnum(cheios.length, h); if (cheios.length > 1) { h.push(0x09); cheios.slice(0, -1).forEach((a) => wnum(a.dados.length, h)); } h.push(0x0A, 0x01); cheios.forEach((a) => pushU32(h, crc32(a.dados))); h.push(0x00);
      h.push(0x00);
    }
    h.push(0x05); wnum(arquivos.length, h);
    if (cheios.length !== arquivos.length) { const ev = []; bitsBytes(arquivos.map((a) => !a.dados.length), ev); h.push(0x0E); wnum(ev.length, h); h.push(...ev); const nv = arquivos.filter((a) => !a.dados.length).length, ef = []; bitsBytes(new Array(nv).fill(true), ef); h.push(0x0F); wnum(ef.length, h); h.push(...ef); }
    const nomes = [0x00]; arquivos.forEach((a) => { for (const ch of a.nome) { const c = ch.charCodeAt(0); nomes.push(c & 0xFF, c >>> 8); } nomes.push(0, 0); }); h.push(0x11); wnum(nomes.length, h); for (const x of nomes) h.push(x);
    h.push(0x00, 0x00);
    const hdr = new Uint8Array(h), sig = []; pushU64(sig, pack.length); pushU64(sig, hdr.length); pushU32(sig, crc32(hdr));
    const sigB = new Uint8Array(sig), cab = new Uint8Array(32); cab.set([0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C, 0x00, 0x04]); const sc = crc32(sigB); cab.set([sc & 0xFF, (sc >>> 8) & 0xFF, (sc >>> 16) & 0xFF, (sc >>> 24) & 0xFF], 8); cab.set(sigB, 12);
    return new Blob([cab, pack, hdr], { type: 'application/x-7z-compressed' });
  }

  /* ═════════════ RAR (somente arquivos armazenados) ═════════════ */
  function vint(b, p) { let v = 0, m = 1, i = p; for (;;) { const x = b[i++]; v += (x & 0x7F) * m; m *= 128; if (!(x & 0x80)) break; } return { v, p: i }; }
  function lerRar(buf, versao) {
    buf = u8(buf); const out = [], dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); let comprimidos = 0;
    if (versao === 'rar5') {
      let p = 8;
      while (p < buf.length) {
        p += 4; let r = vint(buf, p); const hsize = r.v; p = r.p; const ini = p; r = vint(buf, p); const tipo = r.v; p = r.p; r = vint(buf, p); const fl = r.v; p = r.p;
        if (fl & 1) { r = vint(buf, p); p = r.p; } let dsize = 0; if (fl & 2) { r = vint(buf, p); dsize = r.v; p = r.p; }
        if (tipo === 2) { r = vint(buf, p); const ffl = r.v; p = r.p; r = vint(buf, p); const unp = r.v; p = r.p; r = vint(buf, p); p = r.p; if (ffl & 2) p += 4; if (ffl & 4) p += 4; r = vint(buf, p); const comp = r.v; p = r.p; r = vint(buf, p); p = r.p; r = vint(buf, p); const nl = r.v; p = r.p; const nome = td.decode(buf.subarray(p, p + nl)); const dir = !!(ffl & 1);
          const dIni = ini + hsize; if (!dir) { if (((comp >>> 7) & 7) === 0) out.push({ nome, dados: buf.slice(dIni, dIni + unp) }); else comprimidos++; } p = dIni + dsize; continue; }
        if (tipo === 5) break; p = ini + hsize + dsize;
      }
    } else {
      let p = 7;
      while (p + 7 <= buf.length) {
        const tipo = buf[p + 2], fl = dv.getUint16(p + 3, true), hs = dv.getUint16(p + 5, true); let add = 0; if (fl & 0x8000) add = dv.getUint32(p + 7, true);
        if (tipo === 0x74) { const pack = dv.getUint32(p + 7, true), unp = dv.getUint32(p + 11, true), metodo = buf[p + 25], nl = dv.getUint16(p + 26, true), off = (fl & 0x100) ? 8 : 0, nome = td.decode(buf.subarray(p + 32 + off, p + 32 + off + nl)).replace(/\\/g, '/'); const dir = (fl & 0xE0) === 0xE0;
          if (!dir) { if (metodo === 0x30) out.push({ nome, dados: buf.slice(p + hs, p + hs + unp) }); else comprimidos++; } p += hs + pack; continue; }
        if (tipo === 0x7B) break; p += hs + add; if (!hs) break;
      }
    }
    if (!out.length && comprimidos) throw Object.assign(new Error('Este .rar usa a compressão proprietária do RAR, que o app não consegue abrir. Abra-o no WinRAR/7-Zip e salve como .zip ou .7z (ou crie o .rar com o método "Armazenar").'), { name: 'RarComprimido' });
    out.comprimidosIgnorados = comprimidos; return out;
  }

  /* ═════════════ TAR / GZIP / XZ ═════════════ */
  function lerTar(buf) {
    buf = u8(buf); const out = []; let p = 0, nomeLongo = null;
    while (p + 512 <= buf.length) {
      const h = buf.subarray(p, p + 512); if (h.every((x) => x === 0)) break;
      const str = (a, b) => td.decode(h.subarray(a, b)).replace(/\0.*$/s, ''), tam = parseInt(str(124, 136).trim() || '0', 8) || 0, tipo = String.fromCharCode(h[156] || 48), pref = str(345, 500);
      let nome = (pref ? pref + '/' : '') + str(0, 100); if (nomeLongo) { nome = nomeLongo; nomeLongo = null; }
      const dados = buf.slice(p + 512, p + 512 + tam);
      if (tipo === 'L') nomeLongo = td.decode(dados).replace(/\0.*$/s, ''); else if (tipo === '0' || tipo === '\0' || tipo === '7') out.push({ nome, dados });
      p += 512 + Math.ceil(tam / 512) * 512;
    }
    return out;
  }
  function criarTar(arquivos) {
    const partes = [];
    arquivos.forEach((a) => {
      const h = new Uint8Array(512), w = (s, o, len) => { const b = te.encode(s); h.set(b.subarray(0, len), o); }, oct = (v, len) => v.toString(8).padStart(len - 1, '0');
      const nome = a.nome.length > 99 ? a.nome.slice(-99) : a.nome; w(nome, 0, 100); w('0000644', 100, 8); w('0000000', 108, 8); w('0000000', 116, 8); w(oct(a.dados.length, 12), 124, 12); w(oct(Math.floor(Date.now() / 1000), 12), 136, 12); h.fill(32, 148, 156); h[156] = 48; w('ustar', 257, 6); w('00', 263, 2);
      let s = 0; for (let i = 0; i < 512; i++) s += h[i]; w(oct(s, 7) + '\0', 148, 8); partes.push(h, a.dados); const pad = (512 - (a.dados.length % 512)) % 512; if (pad) partes.push(new Uint8Array(pad));
    });
    partes.push(new Uint8Array(1024)); return new Blob(partes, { type: 'application/x-tar' });
  }
  function nomeGzip(buf, padrao) { buf = u8(buf); if (!(buf[3] & 0x08)) return padrao; let p = 10; if (buf[3] & 0x04) p += 2 + (buf[10] | (buf[11] << 8)); let s = ''; while (p < buf.length && buf[p]) s += String.fromCharCode(buf[p++]); return s || padrao; }
  function lerXz(buf) {
    buf = u8(buf); let p = 12; const flags = buf[7] & 0x0F, tamCheck = flags === 0 ? 0 : flags === 1 ? 4 : flags === 4 ? 8 : flags === 10 ? 32 : 4 * Math.ceil(flags / 3); const partes = [];
    while (p < buf.length) {
      if (buf[p] === 0) break;   /* índice → fim dos blocos */
      const hs = (buf[p] + 1) * 4, bf = buf[p + 1]; let q = p + 2; const vli = () => { let v = 0, m = 1; for (;;) { const x = buf[q++]; v += (x & 0x7F) * m; m *= 128; if (!(x & 0x80)) return v; } };
      if (bf & 0x40) vli(); if (bf & 0x80) vli(); const nf = (bf & 3) + 1;
      for (let i = 0; i < nf; i++) { const id = vli(), ps = vli(); if (id !== 0x21) throw new Error('xz: filtro ' + id.toString(16) + ' não suportado (só LZMA2)'); q += ps; }
      const ini = p + hs, info = lzma2Tamanho(buf, ini); partes.push(lzma2Decode(buf, info.t, ini)); p = info.fim; while ((p - ini) % 4) p++; p += tamCheck;
    }
    const tot = partes.reduce((s, x) => s + x.length, 0), out = new Uint8Array(tot); let o = 0; partes.forEach((x) => { out.set(x, o); o += x.length; }); return out;
  }

  /* ═════════════ API ═════════════ */
  /** JSZip (lib/jszip.min.js, já do app) é carregado só quando precisa */
  function garantirJSZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (garantirJSZip._p) return garantirJSZip._p;
    garantirJSZip._p = new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'lib/jszip.min.js'; sc.onload = () => (window.JSZip ? ok(window.JSZip) : ko(new Error('JSZip não carregou'))); sc.onerror = () => { garantirJSZip._p = null; ko(new Error('Não foi possível carregar lib/jszip.min.js')); }; document.head.appendChild(sc); });
    return garantirJSZip._p;
  }
  /** Extrai um compactado → [{ nome, dados: Uint8Array }]. Lança erro com mensagem clara se o formato não puder ser lido. */
  async function extrair(arquivoOuBytes, nome) {
    const bytes = u8(arquivoOuBytes instanceof Blob ? await arquivoOuBytes.arrayBuffer() : arquivoOuBytes); nome = nome || (arquivoOuBytes && arquivoOuBytes.name) || 'arquivo';
    const fmt = detectar(bytes, nome), base = String(nome).replace(/\.(gz|tgz|xz|bz2)$/i, '').replace(/\.tar$/i, '') || 'arquivo';
    if (fmt === 'zip') { await garantirJSZip(); const z = await JSZip.loadAsync(bytes); const out = []; for (const n of Object.keys(z.files)) { const f = z.files[n]; if (!f.dir) out.push({ nome: n, dados: await f.async('uint8array') }); } return out; }
    if (fmt === '7z') return ler7z(bytes);
    if (fmt === 'rar5' || fmt === 'rar4') return lerRar(bytes, fmt);
    if (fmt === 'tar') return lerTar(bytes);
    if (fmt === 'gzip') { const d = await gunzip(bytes); if (detectar(d) === 'tar' || /\.(tgz|tar\.gz)$/i.test(nome)) return lerTar(d); return [{ nome: nomeGzip(bytes, base), dados: d }]; }
    if (fmt === 'xz') { const d = lerXz(bytes); if (detectar(d) === 'tar' || /\.tar\.xz$/i.test(nome)) return lerTar(d); return [{ nome: base, dados: d }]; }
    if (fmt === 'bz2') throw new Error('.bz2 não é suportado pelo app — salve como .zip, .7z, .tar.gz ou .xz.');
    throw new Error('O arquivo não parece ser um compactado conhecido (.zip, .7z, .rar, .tar, .gz, .xz).');
  }
  /* [365ª] ZIP NATIVO — pedido: "a exportação OBJ + MTL (.zip) está lenta: investigue, corrija e informe". MEDIDO: o tempo ia quase todo no
     JSZip (deflate em JavaScript, em fatias assíncronas): 0,65–1,8 s por objeto aqui (mesa 474 KB de texto → 0,67 s; teclado 9,7 MB → 1,8 s),
     várias vezes isso num PC mais lento, além de comprimir de novo os PNG das texturas (que já são comprimidos). Agora o .zip é escrito pelo
     próprio app: deflate NATIVO do navegador (CompressionStream 'deflate-raw', em C++), PNG/JPG/ZIP guardados sem recompressão (método 0),
     CRC-32 por tabela, nomes em UTF-8. O JSZip só fica de reserva (navegador sem CompressionStream ou zip gigante, > 65 000 arquivos / 3,5 GB). */
  const JA_COMPRIMIDO = /\.(png|jpe?g|gif|webp|zip|7z|gz|tgz|xz|bz2|rar|mp3|mp4|ogg|opus|webm|woff2?|glb|pdf)$/i;
  async function criarZipNativo(arquivos) {
    const agora = new Date(), dt = ((agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1)) & 0xFFFF, dd = (((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate()) & 0xFFFF;
    const partes = [], central = []; let off = 0;
    const u16 = (v) => [v & 0xFF, (v >>> 8) & 0xFF], u32 = (v) => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];
    for (const a of arquivos) {
      const nome = te.encode(String(a.nome).replace(/\\/g, '/')), dados = a.dados, crc = crc32(dados);
      let met = 0, comp = dados;
      if (dados.length > 64 && !JA_COMPRIMIDO.test(a.nome)) { const z = await deflateRaw(dados); if (z.length < dados.length) { met = 8; comp = z; } }
      const loc = new Uint8Array([].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(met), u16(dt), u16(dd), u32(crc), u32(comp.length), u32(dados.length), u16(nome.length), u16(0)));
      partes.push(loc, nome, comp);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(met), u16(dt), u16(dd), u32(crc), u32(comp.length), u32(dados.length), u16(nome.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nome);
      off += loc.length + nome.length + comp.length;
    }
    const tamC = central.reduce((t, b) => t + b.length, 0);
    const fim = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(arquivos.length), u16(arquivos.length), u32(tamC), u32(off), u16(0)));
    return new Blob(partes.concat(central, [fim]), { type: 'application/zip' });
  }
  const zipNativoOk = (arquivos) => typeof CompressionStream === 'function' && arquivos.length < 65000 && arquivos.reduce((t, a) => t + a.dados.length, 0) < 3.5e9;
  /** Cria um compactado. formato: 'zip' | '7z' | 'tar' | 'tar.gz' | 'gz'. arquivos: [{ nome, dados (Uint8Array|string) }] → Blob */
  async function criar(formato, arquivos) {
    arquivos = arquivos.map((a) => ({ nome: a.nome, dados: u8(a.dados) }));
    if (formato === 'zip' && zipNativoOk(arquivos)) { try { return await criarZipNativo(arquivos); } catch (e) { console.warn('[ArchiveCodec] zip nativo falhou, usando JSZip', e); } }
    if (formato === 'zip') { await garantirJSZip(); const z = new JSZip(); arquivos.forEach((a) => z.file(a.nome, a.dados)); return z.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }); }
    if (formato === '7z') return criar7z(arquivos);
    if (formato === 'tar') return criarTar(arquivos);
    if (formato === 'tar.gz') return new Blob([await gzip(new Uint8Array(await criarTar(arquivos).arrayBuffer()))], { type: 'application/gzip' });
    if (formato === 'gz') { if (arquivos.length !== 1) throw new Error('.gz guarda um arquivo só — use .tar.gz, .zip ou .7z para vários'); return new Blob([await gzip(arquivos[0].dados)], { type: 'application/gzip' }); }
    if (formato === 'rar') throw new Error('Gravar .rar não é possível (formato proprietário). Use .zip ou .7z.');
    throw new Error('Formato ' + formato + ' desconhecido');
  }
  /** O que é este arquivo? { tipo: 'backup'|'mapa-json'|'mapa-txt'|'outro', rotulo, detalhe, mapa (se for mapa json), formatoTxt } */
  function classificar(nome, conteudo) {
    const n = String(nome || ''), txt = typeof conteudo === 'string' ? conteudo : (() => { try { return td.decode(u8(conteudo)); } catch (e) { return ''; } })();
    const ehJson = /\.json$/i.test(n) || /^\s*[[{]/.test(txt);
    if (ehJson) {
      let j = null; try { j = JSON.parse(txt); } catch (e) { return { tipo: 'outro', rotulo: 'JSON inválido', detalhe: 'não pôde ser lido como JSON (' + e.message.slice(0, 80) + ')' }; }
      /* [302ª] "Ao importar .json, o app deverá implementar o que conseguir ler naquela versão reduzida": banco do Ruidário e projeto
         do VanishCam também são do app (ver js/importar-modulos.js) — antes caíam em "outro JSON" */
      const esp = window.ImportarModulos && ImportarModulos.detectar(j);
      if (esp) return Object.assign({ tipo: 'backup', especial: esp }, ImportarModulos.rotulo(esp, j));
      const arr = (k) => Array.isArray(j && j[k]) && j[k].length;
      if (Array.isArray(j) && j.length && j.every((x) => x && typeof x === 'object' && ('patrimonio' in x || 'descricao' in x || 'tipo' in x))) return { tipo: 'backup', rotulo: 'backup do app (patrimônios)', detalhe: j.length + ' patrimônio(s)' };
      if (j && typeof j === 'object' && !Array.isArray(j) && (arr('items') || arr('maps') || arr('types') || arr('sectors') || arr('mapPhotos') || arr('fotosDeAmbiente') || arr('fotosDeItens') || arr('scripts'))) {
        const partes = []; if (arr('maps')) partes.push(j.maps.length + ' mapa(s)'); if (arr('items')) partes.push(j.items.length + ' patrimônio(s)'); if (arr('mapPhotos') || arr('fotosDeAmbiente')) partes.push(((j.mapPhotos || []).length + (j.fotosDeAmbiente || []).length) + ' foto(s)'); if (arr('scripts')) partes.push(j.scripts.length + ' script(s)');
        return { tipo: 'backup', rotulo: arr('maps') ? 'backup do app com mapa(s)' : 'backup do app', detalhe: partes.join(', ') || 'backup', temMapa: !!arr('maps') };
      }
      if (j && typeof j === 'object' && !Array.isArray(j) && (Array.isArray(j.walls) || Array.isArray(j.objects)) && (j.layers || j.nome || j.id || j.walls)) return { tipo: 'mapa-json', rotulo: 'mapa solto (.json)', detalhe: (j.walls || []).length + ' parede(s), ' + (j.objects || []).length + ' objeto(s)', mapa: j };
      return { tipo: 'outro', rotulo: 'outro JSON (não é mapa nem backup do app)', detalhe: 'chaves: ' + (j && typeof j === 'object' ? Object.keys(j).slice(0, 6).join(', ') : typeof j) };
    }
    const f = window.TextMapas && TextMapas.detectar ? TextMapas.detectar(txt) : null;
    if (f === 'tags') return { tipo: 'mapa-txt', formatoTxt: 'tags', rotulo: 'mapa em texto (tags)', detalhe: (txt.match(/^\s*(WALL|OBJ)\s*\|/gm) || []).length + ' parede(s)/objeto(s)' };
    if (f === 'ascii') return { tipo: 'mapa-txt', formatoTxt: 'ascii', rotulo: 'mapa em planta ASCII', detalhe: 'grade ' + ((txt.match(/grade\s*\[[^\]]+\]/) || [''])[0]) };
    if (f === 'antigo') return { tipo: 'outro', rotulo: 'mapa em texto no formato antigo (não suportado)', detalhe: 'CATALOGACAO-MAPA-TXT-V1' };
    if (/\.(png|jpe?g|gif|webp|bmp|pdf|docx?|xlsx?|exe|dll|mp3|mp4)$/i.test(n)) return { tipo: 'outro', rotulo: 'arquivo que não é mapa', detalhe: 'extensão ' + n.split('.').pop() };
    return { tipo: 'outro', rotulo: /\.txt$/i.test(n) ? 'texto comum (não é mapa)' : 'conteúdo que não é mapa', detalhe: txt ? txt.slice(0, 60).replace(/\s+/g, ' ') + (txt.length > 60 ? '…' : '') : 'binário' };
  }
  const EXT = { zip: '.zip', '7z': '.7z', tar: '.tar', 'tar.gz': '.tar.gz', gz: '.gz' };
  const ACCEPT = '.zip,.7z,.rar,.tar,.gz,.tgz,.xz,.bz2,application/zip,application/x-7z-compressed,application/vnd.rar,application/x-rar-compressed,application/gzip,application/x-tar';
  window.ArchiveCodec = { detectar, extrair, criar, classificar, crc32, EXT, ACCEPT, _int: { criarZipNativo, lzmaDecode, lzma2Decode, ler7z, criar7z, lerRar, lerTar, criarTar, lerXz } };
})();
