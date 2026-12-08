/* =====================================================================================================================
 * js/cinema-render-video.js — [309ª rodada, 30/10/2026] RENDERIZAÇÃO DO FILME DO DIRETOR EM ALTA QUALIDADE, QUADRO A QUADRO
 *
 * Pedido verbatim: "Ao gerar o filme em vídeo deve ser possível definir altas configurações, mesmo que demore para produzir cada quadro."
 *
 * A gravação antiga (⏺, MediaRecorder) grava a TELA em tempo real: se o 3D cai para 20 qps, o vídeo fica com 20 qps e a resolução é a da
 * janela. Aqui o filme é RENDERIZADO como no Blender ("Render Animation"): o tempo do filme para (CinemaTour.CT.offline) e cada quadro é
 * feito sem pressa, com a hora exata do quadro:
 *   1. a câmera vai para a pose do quadro e o 3D desenha alguns quadros de "assentamento" (mais no começo e em cada corte), para os
 *      interiores, níveis de detalhe e texturas carregarem;
 *   2. SUPERAMOSTRAGEM: o 3D desenha numa resolução maior (Engine3D.setCustomRes3D) e o quadro é reduzido com suavização alta (antisserrilhado);
 *   3. DESFOQUE DE MOVIMENTO: várias amostras dentro do tempo do obturador (ex.: 180° = metade do quadro), somadas em ponto flutuante e
 *      tiradas a média — o mesmo princípio das "motion blur steps" dos renderizadores;
 *   4. tarjas do aspecto, letreiros e transições são desenhados por cima (os mesmos da prévia);
 *   5. o quadro vai para o codificador do navegador (WebCodecs VideoEncoder) com o carimbo de tempo exato (i / qps) — o vídeo tem a duração
 *      certa por mais lento que seja o 3D — e é empacotado aqui mesmo, sem bibliotecas: MP4 (H.264) ou WebM (VP9/VP8). Ou, como o Blender
 *      recomenda para trabalhos finais, uma SEQUÊNCIA DE PNG (sem perdas) num .zip.
 * Durante a renderização as opções adaptativas do 3D (resolução, distância, LOD, sombras, luzes) ficam desligadas e o limite de qps é tirado;
 * tudo volta ao fim (ou ao cancelar). Deixe a aba do navegador visível: o navegador pausa a animação em abas escondidas.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = () => window.CinemaTour;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };
  const R = { ocupado: false, cancelar: false, q: 0, jan: null, prog: null };
  const fmtT = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return (h ? h + ' h ' : '') + (h || m ? m + ' min ' : '') + ss + ' s'; };

  /* ═════════ bytes ═════════ */
  const u8 = (n) => new Uint8Array([n & 255]);
  const u16 = (n) => new Uint8Array([(n >>> 8) & 255, n & 255]);
  const u32 = (n) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  const u64 = (n) => { const b = new Uint8Array(8); const hi = Math.floor(n / 4294967296), lo = n >>> 0; b.set(u32(hi), 0); b.set(u32(lo), 4); return b; };
  const txt = (s) => new TextEncoder().encode(s);
  /** nó = { parts: Uint8Array[], size } — monta arquivos grandes sem copiar os dados dos quadros */
  function juntar(lista) { const parts = [], add = (c) => { if (c instanceof Uint8Array) { parts.push(c); return c.length; } for (let i = 0; i < c.parts.length; i++) parts.push(c.parts[i]); return c.size; }; let size = 0; lista.forEach((c) => { size += add(c); }); return { parts, size }; }

  /* ═════════ WebM (Matroska/EBML) ═════════ */
  function ebmlId(id) { const out = []; let v = id; while (v > 0) { out.unshift(v & 255); v = Math.floor(v / 256); } return new Uint8Array(out); }
  function ebmlTam(n) { for (let len = 1; len <= 8; len++) { if (n < Math.pow(2, 7 * len) - 1) { const b = new Uint8Array(len); let v = n; for (let i = len - 1; i >= 0; i--) { b[i] = v % 256; v = Math.floor(v / 256); } b[0] |= (0x80 >> (len - 1)); return b; } } throw new Error('EBML: tamanho grande demais'); }
  const ebmlUint = (n) => { if (!n) return new Uint8Array([0]); const out = []; let v = n; while (v > 0) { out.unshift(v % 256); v = Math.floor(v / 256); } return new Uint8Array(out); };
  function E_(id, ...filhos) { const corpo = juntar(filhos), h1 = ebmlId(id), h2 = ebmlTam(corpo.size); return { parts: [h1, h2].concat(corpo.parts), size: h1.length + h2.length + corpo.size }; }
  const Eu = (id, n) => E_(id, ebmlUint(n)), Es = (id, s) => E_(id, txt(s)), Ef = (id, f) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, f); return E_(id, b); }, Eu8 = (id, n) => E_(id, u64(n));
  /** chunks: [{ data, tsMs, key }] em ordem; codecId 'V_VP9' | 'V_VP8' */
  function montarWebM(chunks, W, H, qps, codecId, nome) {
    const cab = E_(0x1A45DFA3, Eu(0x4286, 1), Eu(0x42F7, 1), Eu(0x42F2, 4), Eu(0x42F3, 8), Es(0x4282, 'webm'), Eu(0x4287, 4), Eu(0x4285, 2));
    const durMs = chunks.length ? chunks[chunks.length - 1].tsMs + 1000 / qps : 0;
    const info = E_(0x1549A966, Eu(0x2AD7B1, 1000000), Es(0x4D80, 'catalogacao-itens Diretor'), Es(0x5741, 'catalogacao-itens Diretor'), Es(0x7BA9, nome || 'filme'), Ef(0x4489, durMs));
    const tracks = E_(0x1654AE6B, E_(0xAE, Eu(0xD7, 1), Eu(0x73C5, 1), Eu(0x9C, 0), Es(0x86, codecId), Eu(0x83, 1), Eu(0x23E383, Math.round(1e9 / qps)), E_(0xE0, Eu(0xB0, W), Eu(0xBA, H))));
    /* clusters: um novo a cada quadro-chave (ou a cada ~5 s) */
    const clusters = []; let atual = null;
    chunks.forEach((c) => {
      if (!atual || c.key || c.tsMs - atual.ts > 5000) { atual = { ts: c.tsMs, blocos: [] }; clusters.push(atual); }
      const rel = c.tsMs - atual.ts, cabB = new Uint8Array(4); cabB[0] = 0x81; cabB[1] = (rel >> 8) & 255; cabB[2] = rel & 255; cabB[3] = c.key ? 0x80 : 0;
      atual.blocos.push(E_(0xA3, cabB, c.data));
    });
    const nosCl = clusters.map((k) => E_(0x1F43B675, Eu(0xE7, k.ts), ...k.blocos));
    const seek = (idAlvo, pos) => E_(0x4DBB, E_(0x53AB, ebmlId(idAlvo)), Eu8(0x53AC, pos));
    const tamSeek = E_(0x114D9B74, seek(0x1549A966, 0), seek(0x1654AE6B, 0), seek(0x1C53BB6B, 0)).size;
    let pos = tamSeek + info.size + tracks.size; const posCl = nosCl.map((n) => { const p = pos; pos += n.size; return p; });
    const cues = E_(0x1C53BB6B, ...clusters.map((k, i) => E_(0xBB, Eu(0xB3, k.ts), E_(0xB7, Eu(0xF7, 1), Eu(0xF1, posCl[i])))));
    const seekHead = E_(0x114D9B74, seek(0x1549A966, tamSeek), seek(0x1654AE6B, tamSeek + info.size), seek(0x1C53BB6B, pos));
    const seg = E_(0x18538067, seekHead, info, tracks, ...nosCl, cues);
    return new Blob(juntar([cab, seg]).parts, { type: 'video/webm' });
  }

  /* ═════════ MP4 (ISO BMFF) com H.264 ═════════ */
  function B_(tipo, ...filhos) { const corpo = juntar(filhos), tam = corpo.size + 8; if (tam > 0xFFFFFFFF) { return { parts: [u32(1), txt(tipo), u64(corpo.size + 16)].concat(corpo.parts), size: corpo.size + 16 }; } return { parts: [u32(tam), txt(tipo)].concat(corpo.parts), size: tam }; }
  const FB = (tipo, v, flags, ...filhos) => B_(tipo, new Uint8Array([v, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...filhos);
  const MATRIZ = () => juntar([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map(u32));
  /** chunks: [{ data, ts (µs), key }] em ordem de decodificação; avcC = decoderConfig.description */
  function montarMP4(chunks, W, H, qps, avcC) {
    const ESC = 90000, delta = Math.round(ESC / qps), N = chunks.length, durEsc = N * delta, durMs = Math.round(N * 1000 / qps);
    const ftyp = B_('ftyp', txt('isom'), u32(512), txt('isom'), txt('iso2'), txt('avc1'), txt('mp41'));
    const offsetsCt = chunks.map((c, i) => Math.round(c.ts * ESC / 1e6) - i * delta), temCtts = offsetsCt.some((o) => o !== 0);
    const moov = (offs) => {
      const avc1 = B_('avc1', new Uint8Array(6), u16(1), u16(0), u16(0), u32(0), u32(0), u32(0), u16(W), u16(H), u32(0x00480000), u32(0x00480000), u32(0), u16(1), new Uint8Array(32), u16(0x0018), u16(0xFFFF), B_('avcC', new Uint8Array(avcC)));
      const chaves = []; chunks.forEach((c, i) => { if (c.key) chaves.push(i + 1); });
      const stbl = B_('stbl', FB('stsd', 0, 0, u32(1), avc1), FB('stts', 0, 0, u32(1), u32(N), u32(delta)),
        ...(temCtts ? [FB('ctts', 1, 0, u32(N), ...offsetsCt.map((o) => juntar([u32(1), u32(o >>> 0)])))] : []),
        FB('stss', 0, 0, u32(chaves.length), ...chaves.map(u32)), FB('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
        FB('stsz', 0, 0, u32(0), u32(N), ...chunks.map((c) => u32(c.data.length))), FB('co64', 0, 0, u32(N), ...offs.map(u64)));
      const minf = B_('minf', FB('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)), B_('dinf', FB('dref', 0, 0, u32(1), FB('url ', 0, 1))), stbl);
      const mdia = B_('mdia', FB('mdhd', 0, 0, u32(0), u32(0), u32(ESC), u32(durEsc), u16(0x55C4), u16(0)), FB('hdlr', 0, 0, u32(0), txt('vide'), u32(0), u32(0), u32(0), txt('Diretor\0')), minf);
      const tkhd = FB('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMs), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0), MATRIZ(), u32(W * 65536), u32(H * 65536));
      const mvhd = FB('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0), MATRIZ(), u32(0), u32(0), u32(0), u32(0), u32(0), u32(0), u32(2));
      return B_('moov', mvhd, B_('trak', tkhd, mdia));
    };
    const tamMoov = moov(chunks.map(() => 0)).size, totDados = chunks.reduce((s, c) => s + c.data.length, 0), cabMdat = totDados + 8 > 0xFFFFFFFF ? 16 : 8;
    let p = ftyp.size + tamMoov + cabMdat; const offs = chunks.map((c) => { const o = p; p += c.data.length; return o; });
    const mdat = B_('mdat', ...chunks.map((c) => c.data));
    return new Blob(juntar([ftyp, moov(offs), mdat]).parts, { type: 'video/mp4' });
  }

  /* ═════════ ZIP (sem compressão) para a sequência de PNG ═════════ */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const le16 = (n) => new Uint8Array([n & 255, (n >>> 8) & 255]), le32 = (n) => new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
  function montarZip(arquivos) {
    const partes = [], central = []; let pos = 0;
    arquivos.forEach((a) => {
      const nome = txt(a.nome), crc = crc32(a.data), loc = juntar([le32(0x04034b50), le16(20), le16(0x0800), le16(0), le16(0), le16(0x21), le32(crc), le32(a.data.length), le32(a.data.length), le16(nome.length), le16(0), nome]);
      partes.push(...loc.parts, a.data); central.push(juntar([le32(0x02014b50), le16(20), le16(20), le16(0x0800), le16(0), le16(0), le16(0x21), le32(crc), le32(a.data.length), le32(a.data.length), le16(nome.length), le16(0), le16(0), le16(0), le16(0), le32(0), le32(pos), nome]));
      pos += loc.size + a.data.length;
    });
    const cd = juntar(central), fim = juntar([le32(0x06054b50), le16(0), le16(0), le16(arquivos.length), le16(arquivos.length), le32(cd.size), le32(pos), le16(0)]);
    return new Blob(partes.concat(cd.parts, fim.parts), { type: 'application/zip' });
  }
  function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000); }

  /* ═════════ codificador ═════════ */
  const FORMATOS = { mp4: 'MP4 · H.264 (toca em quase tudo)', vp9: 'WebM · VP9 (melhor qualidade por MB)', vp8: 'WebM · VP8', png: 'Sequência de PNG sem perdas (.zip)' };
  function candidatos(fmt, W, H, qps) {
    if (fmt === 'mp4') { const px = W * H; return px <= 1280 * 720 ? ['avc1.64001f', 'avc1.4d001f', 'avc1.42001f', 'avc1.640028'] : px <= 1920 * 1088 ? (qps > 30 ? ['avc1.64002a', 'avc1.4d402a', 'avc1.640032'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032']) : ['avc1.640033', 'avc1.640034', 'avc1.4d0033']; }
    if (fmt === 'vp9') return ['vp09.00.51.08', 'vp09.00.41.08', 'vp09.00.31.08'];
    if (fmt === 'vp8') return ['vp8'];
    return [];
  }
  async function configurar(fmt, W, H, qps, bps) {
    if (!window.VideoEncoder) return null;
    for (const codec of candidatos(fmt, W, H, qps)) {
      const cfg = { codec, width: W, height: H, bitrate: Math.round(bps), framerate: qps, bitrateMode: 'variable' }; if (fmt === 'mp4') cfg.avc = { format: 'avc' };
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s && s.supported) return s.config || cfg; } catch (e) { /* tenta o próximo */ }
    }
    return null;
  }
  async function formatosDisponiveis() { const out = {}; for (const f of Object.keys(FORMATOS)) out[f] = f === 'png' ? true : !!(await configurar(f, 1920, 1080, 30, 2e7)); return out; }

  /* ═════════ diálogo ═════════ */
  const RES = { '1280x720': '1280 × 720 (HD)', '1920x1080': '1920 × 1080 (Full HD)', '2560x1440': '2560 × 1440 (QHD)', '3840x2160': '3840 × 2160 (4K UHD)', custom: 'Personalizada…' };
  function lerPref() { try { return JSON.parse(localStorage.getItem('cinemaRender309') || 'null') || {}; } catch (e) { return {}; } }
  function gravarPref(p) { try { localStorage.setItem('cinemaRender309', JSON.stringify(p)); } catch (e) { /* ignora */ } }
  async function abrir(opc) {
    opc = opc || {}; const Ct = C(); if (!Ct) return; const F = Ct.filmeAtual(); if (!F || !F.tomadas.length) { toast('O filme não tem tomadas.'); return; }
    if (R.ocupado) { toast('Já há uma renderização em andamento.'); return; } Ct.cssCinema(); if (R.jan) R.jan.remove();
    const T = Ct.duracao(F), pf = Object.assign({ fmt: 'mp4', res: '1920x1080', w: 1920, h: 1080, mbps: 0, ss: 2, mb: 1, obt: 50, assent: 2, corte: 12, ini: 30, dist: 0, lod: true }, lerPref()), E = Ct.eng();
    const distAtual = E && E._config ? (+E._config.renderDistance || 42) : 42;
    const j = R.jan = document.createElement('div'); j.className = 'cinJan'; j.style.cssText += ';left:50%;top:70px;transform:translateX(-50%);width:min(560px,94vw);padding:10px 14px;max-height:84vh;overflow:auto;z-index:10070';
    const op = (o, v) => Object.keys(o).map((k) => '<option value="' + esc(k) + '"' + (String(v) === k ? ' selected' : '') + '>' + esc(o[k]) + '</option>').join('');
    const lin = (r, h, tit) => '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0" title="' + esc(tit || '') + '"><span>' + r + '</span>' + h + '</label>';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>🎞️ Renderizar o filme</b><span style="flex:1"></span><button data-a="x">✕</button></div>'
      + '<div style="font-size:12px;opacity:.8;margin-bottom:6px">Quadro a quadro, com a hora exata de cada quadro: pode demorar bem mais que o filme, mas o vídeo sai com a duração e a fluidez certas. Deixe esta aba visível até terminar.</div>'
      + lin('Intervalo (s)', '<span><input data-k="de" type="number" step="0.1" min="0" value="' + (+(opc.de || 0)).toFixed(2) + '" style="width:80px"> até <input data-k="ate" type="number" step="0.1" min="0" value="' + (+(opc.ate != null ? opc.ate : T)).toFixed(2) + '" style="width:80px"></span>', 'Filme inteiro ou só um trecho (uma cena)')
      + lin('Formato', '<select data-k="fmt">' + op(FORMATOS, pf.fmt) + '</select>')
      + lin('Resolução', '<select data-k="res">' + op(RES, pf.res) + '</select>') + '<div data-custom style="display:' + (pf.res === 'custom' ? 'flex' : 'none') + ';gap:6px;justify-content:flex-end">L <input data-k="w" type="number" min="64" max="7680" step="2" value="' + pf.w + '" style="width:80px"> A <input data-k="h" type="number" min="64" max="4320" step="2" value="' + pf.h + '" style="width:80px"></div>'
      + lin('Quadros por segundo', '<select data-k="qps">' + op({ 24: '24 (cinema)', 25: '25', 30: '30', 50: '50', 60: '60' }, String(F.fps || 30)) + '</select>', 'Vem do filme (inspetor do Diretor)')
      + lin('Taxa de bits (Mbps)', '<input data-k="mbps" type="number" min="1" max="400" step="1" value="' + (pf.mbps || '') + '" placeholder="automática" style="width:110px">', 'Vazio = automática pela resolução (≈ 0,3 bit por pixel por quadro)')
      + lin('Superamostragem (antisserrilhado)', '<select data-k="ss">' + op({ 1: '1× (sem)', 1.5: '1,5×', 2: '2× (4 amostras por pixel)', 3: '3× (9 amostras por pixel)' }, String(pf.ss)) + '</select>', 'O 3D desenha maior e o quadro é reduzido com suavização')
      + lin('Desfoque de movimento', '<select data-k="mb">' + op({ 1: 'Desligado', 2: '2 amostras', 4: '4 amostras', 8: '8 amostras', 16: '16 amostras' }, String(pf.mb)) + '</select>', 'Várias poses dentro do tempo do obturador, somadas')
      + lin('Obturador (% do quadro)', '<input data-k="obt" type="number" min="5" max="100" step="5" value="' + pf.obt + '" style="width:80px">', '50 % = 180°, o padrão do cinema')
      + lin('Espera por quadro (quadros do 3D)', '<input data-k="assent" type="number" min="1" max="30" value="' + pf.assent + '" style="width:80px">', 'Quadros desenhados antes de capturar — dá tempo para texturas e níveis de detalhe')
      + lin('Espera extra em cada corte', '<input data-k="corte" type="number" min="0" max="240" value="' + pf.corte + '" style="width:80px">', 'Num corte a câmera salta: interiores e detalhes do lugar novo precisam carregar')
      + lin('Espera no início', '<input data-k="ini" type="number" min="0" max="600" value="' + pf.ini + '" style="width:80px">')
      + lin('Distância de renderização (m)', '<input data-k="dist" type="number" min="10" max="5000" step="10" value="' + (pf.dist || Math.max(distAtual, 120)) + '" style="width:90px">', 'Só durante a renderização (agora: ' + distAtual + ' m)')
      + lin('Objetos pequenos sempre visíveis', '<input data-k="lod" type="checkbox"' + (pf.lod ? ' checked' : '') + '>', 'Desliga o "objetos pequenos só de perto"')
      + '<div data-est style="font-size:12px;margin:6px 0;opacity:.85"></div><div data-disp style="font-size:11px;opacity:.7"></div>'
      + '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:8px"><button data-a="x">Cancelar</button><button class="rec" data-a="ir">🎞️ Renderizar</button></div>';
    document.body.appendChild(j); Ct.arrastavel(j, j.querySelector('[data-cab]'));
    const ler = () => { const v = (k) => j.querySelector('[data-k="' + k + '"]'); const res = v('res').value; let [w, h] = res === 'custom' ? [+v('w').value, +v('h').value] : res.split('x').map(Number); w = Math.max(64, Math.round(w / 2) * 2); h = Math.max(64, Math.round(h / 2) * 2); return { de: Math.max(0, +v('de').value || 0), ate: Math.min(T, +v('ate').value || T), fmt: v('fmt').value, res, w, h, qps: +v('qps').value, mbps: +v('mbps').value || 0, ss: +v('ss').value, mb: +v('mb').value, obt: cl(+v('obt').value || 50, 5, 100), assent: cl(+v('assent').value || 2, 1, 30), corte: cl(+v('corte').value || 0, 0, 240), ini: cl(+v('ini').value || 0, 0, 600), dist: +v('dist').value || 0, lod: v('lod').checked, nome: opc.nome || F.nome || 'filme' }; };
    const est = () => { const c = ler(), N = Math.max(1, Math.round((c.ate - c.de) * c.qps)), quadros3D = N * (c.assent + Math.max(0, c.mb - 1)) + c.ini, bps = c.mbps ? c.mbps * 1e6 : c.w * c.h * c.qps * 0.3; j.querySelector('[data-custom]').style.display = c.res === 'custom' ? 'flex' : 'none'; j.querySelector('[data-est]').innerHTML = '<b>' + N + '</b> quadros de ' + c.w + ' × ' + c.h + ' (3D a ' + Math.round(c.w * c.ss) + ' × ' + Math.round(c.h * c.ss) + ') · ≈ ' + quadros3D + ' quadros do 3D' + (c.fmt === 'png' ? '' : ' · ≈ ' + Math.round(bps / 8 * (c.ate - c.de) / 1048576) + ' MB a ' + (bps / 1e6).toFixed(0) + ' Mbps'); };
    j.addEventListener('input', est); j.addEventListener('change', est); est();
    formatosDisponiveis().then((d) => { const sel = j.querySelector('[data-k="fmt"]'); [...sel.options].forEach((o) => { if (!d[o.value]) { o.disabled = true; o.textContent += ' — indisponível neste navegador'; } }); if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) sel.value = 'png'; j.querySelector('[data-disp]').textContent = window.VideoEncoder ? 'Codificador de vídeo do navegador (WebCodecs) disponível.' : 'Este navegador não tem o codificador de vídeo (WebCodecs): use a sequência de PNG ou a gravação em tempo real (⏺).'; });
    j.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'x') { j.remove(); R.jan = null; return; } if (b.dataset.a === 'ir') { const c = ler(); gravarPref({ fmt: c.fmt, res: c.res, w: c.w, h: c.h, mbps: c.mbps, ss: c.ss, mb: c.mb, obt: c.obt, assent: c.assent, corte: c.corte, ini: c.ini, dist: c.dist, lod: c.lod }); j.remove(); R.jan = null; renderizar(c); } });
  }

  /* ═════════ progresso ═════════ */
  function janelaProgresso(cfg) {
    const Ct = C(); if (R.prog) R.prog.remove(); const j = R.prog = document.createElement('div'); j.className = 'cinJan'; j.style.cssText += ';right:16px;top:70px;width:360px;padding:10px 12px;z-index:10070';
    const pw = 336, ph = Math.round(pw * cfg.h / cfg.w);
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>🎞️ Renderizando…</b><span style="flex:1"></span></div><canvas data-prev width="' + pw + '" height="' + ph + '" style="width:100%;background:#000;border-radius:6px"></canvas>'
      + '<div style="height:8px;background:rgba(127,127,127,.25);border-radius:4px;margin:6px 0;overflow:hidden"><div data-barra style="height:100%;width:0;background:#dc2626"></div></div><div data-txt style="font:12px ui-monospace,monospace;line-height:1.5"></div><div style="font-size:11px;opacity:.7;margin:4px 0">Deixe esta aba visível. Esc ou "Cancelar" para.</div><div style="text-align:right"><button data-a="cancelar">Cancelar</button></div>';
    document.body.appendChild(j); Ct.arrastavel(j, j.querySelector('[data-cab]')); j.querySelector('[data-a="cancelar"]').onclick = () => { R.cancelar = true; };
    return { prev: j.querySelector('[data-prev]'), barra: j.querySelector('[data-barra]'), txt: j.querySelector('[data-txt]') };
  }

  /* ═════════ renderização ═════════ */
  async function renderizar(cfg) {
    const Ct = C(), E = Ct.eng(), V = window.View3D; if (!E || !V || !E.renderer) { toast('Abra o "Ver em 3D" para renderizar o filme.'); return false; }
    const F = Ct.filmeAtual(); if (!F || !F.tomadas.length) { toast('O filme não tem tomadas.'); return false; }
    const W = cfg.w, H = cfg.h, qps = cfg.qps, T = Ct.duracao(F), de = cl(cfg.de || 0, 0, T), ate = cl(cfg.ate == null ? T : cfg.ate, de, T), N = Math.max(1, Math.round((ate - de) * qps));
    const maxTex = (E.renderer.capabilities && E.renderer.capabilities.maxTextureSize) || 8192, ss = Math.max(1, Math.min(cfg.ss || 1, maxTex / W, maxTex / H, 8192 / W, 8192 / H)), rw = Math.round(W * ss / 2) * 2, rh = Math.round(H * ss / 2) * 2;
    let encoder = null, codecCfg = null; const chunks = [], pngs = []; let avcC = null, erroCod = null;
    if (cfg.fmt !== 'png') {
      const bps = cfg.mbps ? cfg.mbps * 1e6 : W * H * qps * 0.3; codecCfg = await configurar(cfg.fmt, W, H, qps, bps);
      if (!codecCfg) { toast('Este navegador não codifica ' + (FORMATOS[cfg.fmt] || cfg.fmt) + ' em ' + W + ' × ' + H + ' — escolha outro formato ou a sequência de PNG.', 4200); return false; }
      encoder = new VideoEncoder({ output: (ch, meta) => { const b = new Uint8Array(ch.byteLength); ch.copyTo(b); chunks.push({ data: b, ts: ch.timestamp, tsMs: Math.round(ch.timestamp / 1000), key: ch.type === 'key' }); if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcC) { const d = meta.decoderConfig.description; avcC = d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d); } }, error: (e) => { erroCod = e; } });
      encoder.configure(codecCfg);
    }
    /* estado do 3D: guarda, ajusta para a melhor qualidade e devolve no fim */
    const cfg3 = E._config || {}, CHAVES = ['resolucaoAdaptativa3D', 'adaptDistancia3D', 'adaptLodPequenos3D', 'adaptSombras3D', 'adaptLuzes3D', 'fpsLimite', 'renderDistance', 'lodObjetosPequenos3D'], salvo = {}; CHAVES.forEach((k) => { salvo[k] = cfg3[k]; });
    const resSalva = E._customRes ? Object.assign({}, E._customRes) : null, renderProprio = Object.prototype.hasOwnProperty.call(E, 'render'), render0 = E.render;
    const CT = Ct.CT; if (CT.ativo) Ct.pararControle();
    R.ocupado = true; R.cancelar = false; R.q = 0;
    const UI = janelaProgresso(cfg), out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d', { willReadFrequently: cfg.mb > 1 });
    const amostra = cfg.mb > 1 ? document.createElement('canvas') : null; if (amostra) { amostra.width = W; amostra.height = H; }
    const ga = amostra ? amostra.getContext('2d', { willReadFrequently: true }) : null, acc = cfg.mb > 1 ? new Float32Array(W * H * 4) : null;
    const pg = UI.prev.getContext('2d'); const t0 = performance.now(); let feitos = 0, ok = false;
    const esperar = (k) => new Promise((res) => { const alvo = R.q + Math.max(1, k), ti = performance.now(); const tick = () => { if (R.cancelar || !CT.ativo || R.q >= alvo || performance.now() - ti > 20000) { res(); return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    const tecla = (e) => { if (e.key === 'Escape') R.cancelar = true; }; window.addEventListener('keydown', tecla, true);
    try {
      Object.assign(cfg3, { resolucaoAdaptativa3D: false, adaptDistancia3D: false, adaptLodPequenos3D: false, adaptSombras3D: false, adaptLuzes3D: false, fpsLimite: 0 });
      if (cfg.dist > 0) cfg3.renderDistance = cfg.dist; if (cfg.lod) cfg3.lodObjetosPequenos3D = false;
      E.setCustomRes3D({ w: rw, h: rh, fit: 'caber' });
      E.render = function () { const r = render0.apply(this, arguments); R.q++; return r; };
      CT.filme = F; CT.T = T; CT.t = de; CT.ate = null; CT.vel = 1; CT._iTom = undefined; CT.offline = true;
      if (!Ct.iniciarControle('filme')) throw new Error('3D indisponível');
      Ct.atualizarPose(); await esperar(cfg.ini + cfg.assent);
      const cv = () => document.querySelector('#v3d-canvas'); let tomadaAnt = CT._iTom;
      for (let i = 0; i < N; i++) {
        if (R.cancelar || !CT.ativo) break; if (erroCod) throw erroCod;
        const tq = de + i / qps, S = cfg.mb > 1 ? cfg.mb : 1; if (acc) acc.fill(0);
        for (let s = 0; s < S; s++) {
          const ts = S > 1 ? cl(tq + ((s + 0.5) / S - 0.5) * (cfg.obt / 100) / qps, de, Math.max(de, ate - 1e-4)) : tq;
          CT.t = ts; Ct.atualizarPose(); const corte = CT._iTom !== tomadaAnt; tomadaAnt = CT._iTom;
          await esperar((s === 0 ? cfg.assent : 1) + (corte ? cfg.corte : 0)); if (R.cancelar || !CT.ativo) break;
          const c3 = cv(); if (!c3) throw new Error('canvas do 3D sumiu');
          const alvo = S > 1 ? ga : g; alvo.imageSmoothingEnabled = true; alvo.imageSmoothingQuality = 'high'; alvo.fillStyle = '#000'; alvo.fillRect(0, 0, W, H); alvo.drawImage(c3, 0, 0, W, H);
          if (S > 1) { const d = ga.getImageData(0, 0, W, H).data; for (let k = 0; k < d.length; k++) acc[k] += d[k]; }
        }
        if (R.cancelar || !CT.ativo) break;
        if (S > 1) { const img = g.createImageData(W, H), d = img.data; for (let k = 0; k < d.length; k++) d[k] = acc[k] / S; g.putImageData(img, 0, 0); }
        /* tarjas, letreiros e transições do instante exato do quadro (sem disparar a troca de tomada de novo) */
        const ativa = Ct.ativaEm(F, tq), idSalvo = CT._iTom; CT._iTom = ativa ? ativa.tk.id : null; const pf = Ct.poseFilme(F, tq); CT._iTom = idSalvo;
        if (pf && pf.over) Ct.desenharOver(g, W, H, pf.over, true);
        if (encoder) { while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 5)); const fr = new VideoFrame(out, { timestamp: Math.round(i * 1e6 / qps), duration: Math.round(1e6 / qps) }); encoder.encode(fr, { keyFrame: i % Math.max(1, Math.round(qps * 2)) === 0 }); fr.close(); }
        else { const bl = await new Promise((r) => out.toBlob(r, 'image/png')); pngs.push({ nome: 'quadro_' + String(i + 1).padStart(5, '0') + '.png', data: new Uint8Array(await bl.arrayBuffer()) }); }
        feitos = i + 1; const dt = (performance.now() - t0) / 1000, vel = feitos / Math.max(0.001, dt);
        UI.barra.style.width = (100 * feitos / N).toFixed(1) + '%'; pg.drawImage(out, 0, 0, UI.prev.width, UI.prev.height);
        UI.txt.innerHTML = 'Quadro <b>' + feitos + '</b> / ' + N + ' · ' + vel.toFixed(2) + ' qps<br>Passou ' + fmtT(dt) + ' · falta ~' + fmtT((N - feitos) / Math.max(1e-3, vel)) + '<br>' + W + ' × ' + H + ' · 3D ' + rw + ' × ' + rh + (cfg.mb > 1 ? ' · desfoque ' + cfg.mb + '×' : '');
      }
      if (encoder) { await encoder.flush(); if (erroCod) throw erroCod; }
      if (R.cancelar || feitos < N) { toast('⏹ Renderização cancelada no quadro ' + feitos + ' de ' + N + '.', 3200); return false; }
      const base = String(cfg.nome || 'filme').replace(/[^\w\-]+/g, '_') + '_' + W + 'x' + H + '_' + qps + 'qps';
      let blob;
      if (cfg.fmt === 'png') blob = montarZip(pngs);
      else if (cfg.fmt === 'mp4') { if (!avcC) throw new Error('o codificador H.264 não entregou a configuração (avcC)'); blob = montarMP4(chunks, W, H, qps, avcC); }
      else blob = montarWebM(chunks, W, H, qps, cfg.fmt === 'vp8' ? 'V_VP8' : 'V_VP9', cfg.nome);
      const nomeArq = base + (cfg.fmt === 'png' ? '_png.zip' : cfg.fmt === 'mp4' ? '.mp4' : '.webm'); R.ultimo = { blob, nome: nomeArq, quadros: N, chunks: chunks.length };
      baixar(blob, nomeArq); ok = true;
      toast('🎞️ Filme renderizado: ' + nomeArq + ' (' + (blob.size / 1048576).toFixed(1) + ' MB, ' + N + ' quadros em ' + fmtT((performance.now() - t0) / 1000) + ').', 6000);
      return true;
    } catch (e) { console.error('[309ª] renderização do filme', e); toast('⚠️ A renderização falhou: ' + (e && e.message ? e.message : e), 5000); return false; }
    finally {
      window.removeEventListener('keydown', tecla, true);
      try { if (encoder && encoder.state !== 'closed') encoder.close(); } catch (e) { /* ignora */ }
      CT.offline = false; try { if (CT.ativo) Ct.pararControle(); } catch (e) { /* ignora */ }
      if (renderProprio) E.render = render0; else delete E.render;
      CHAVES.forEach((k) => { if (salvo[k] === undefined) delete cfg3[k]; else cfg3[k] = salvo[k]; });
      try { E.setCustomRes3D(resSalva); } catch (e) { /* ignora */ }
      R.ocupado = false; if (R.prog) { R.prog.remove(); R.prog = null; } void ok;
      try { if (window.CinemaDiretor && CinemaDiretor.aberto()) CinemaDiretor.render(); } catch (e) { /* ignora */ }
    }
  }

  window.CinemaRender = { abrir, renderizar, ocupado: () => R.ocupado, cancelar: () => { R.cancelar = true; }, formatosDisponiveis, montarWebM, montarMP4, montarZip, R };
})();
