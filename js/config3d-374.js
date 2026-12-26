/* ============================================================================================================================================
 * js/config3d-374.js — [374ª rodada, lote B] CONFIGURAÇÕES 3D (e 2D): campos adaptativos concluídos, campo de visão horizontal/vertical,
 * imprimir/exportar a janela de configurações, blocos fora dos rótulos (window.Config3D374).
 *
 * Pedidos (verbatim):
 *  • "Os campos adaptativos devem ter a conclusão, ou seja, um ponto que foi concluído e fica naquele estado. Uma notificação deve aparecer,
 *    quando isso acontecer. E uma janelinha com o que ficou definido."
 *  • "Nas 'configurações 3D', deve ter um campo de FOV horizontal e um FOV vertical."
 *  • "Nas 'configurações 3D' [e 2D], na seção '🌐 Geral — vale para tudo', deve ter um botão para imprimir a janela de configurações: em PDF,
 *    em markdown, em texto, em odt ou em formatos de imagem."
 *  • "Ao clicar na região de 'Medir este dispositivo', acaba rolando involuntariamente para a região de informações (F8) [...] deve ficar no
 *    mesmo parte da rolagem" — a causa era uma seção dentro de um <label> (corrigida em orcamento-render-373.js); aqui uma vigia geral tira de
 *    dentro dos rótulos qualquer bloco com controles próprios que tenha caído lá dentro.
 *
 * O que faz:
 *  A. AdaptConcluido374(resumo, fps, alvo): chamado pelo controlador dos campos adaptativos (js/adaptativo-prioridades.js) quando 6 decisões
 *     seguidas não mudam nada → notificação "🎯 Campos adaptativos concluídos" + janelinha no canto do 3D com o degrau de cada campo e os
 *     botões "🔄 Recomeçar a adaptação" e "✕" (some sozinha em 12 s, ou fica enquanto o mouse estiver em cima).
 *  B. Campo de visão: Configurações 3D › 🔭 Campo de visão (FOV) — "FOV vertical (°)" e "FOV horizontal (°)" ligados entre si pela proporção
 *     da tela do 3D (h = 2·atan(tan(v/2)·largura/altura)) e "Manter fixo ao mudar o tamanho da tela: vertical / horizontal". Guardado em
 *     fov374 = { modo, v, h }. Padrão: vertical 72° (como sempre foi). Aplicado à câmera do 3D a cada quadro só quando muda (sem custo).
 *  C. 🖨️ Imprimir / exportar esta janela (2D e 3D, na seção 🌐 Geral): PDF (pela janela de impressão do navegador: "Salvar como PDF"),
 *     Markdown (.md), texto (.txt), ODT (documento do LibreOffice/Word) e imagem (PNG, JPEG ou WebP). O conteúdo é lido da própria janela:
 *     título de cada seção, rótulos, estado das caixas e opções, valores dos campos e as descrições.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Config3D374) return;
  const C = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'info', duration: d || 3500 }); } catch (e) { /* ignora */ } };

  /* ─────────────────────── A. campos adaptativos concluídos ─────────────────────── */
  function janelinha(resumo, fps, alvo) {
    const V = window.View3D, cont = V && V._container; if (!cont || !cont.isConnected) return;
    const box = cont.querySelector('.view3d-wrap') || cont; let el = box.querySelector('#ad374-fim');
    if (!el) { el = document.createElement('div'); el.id = 'ad374-fim'; el.style.cssText = 'position:absolute;right:12px;top:150px;z-index:58;width:min(320px,80%);background:rgba(15,23,42,.95);color:#e2e8f0;border:1px solid rgba(124,192,255,.6);border-radius:10px;padding:10px 12px;font:12.5px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)'; box.appendChild(el); }
    el.innerHTML = '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px"><b style="flex:1">🎯 Campos adaptativos concluídos</b><button type="button" data-x title="Fechar" style="border:0;background:transparent;color:inherit;cursor:pointer;font-size:14px">✕</button></div>'
      + '<div style="opacity:.8;margin-bottom:6px">' + fps + ' fps (alvo ' + alvo + '). O estado fica assim até o fps cair muito, uma configuração mudar ou você recomeçar.</div>'
      + (resumo.length ? '<ul style="margin:0 0 8px;padding-left:18px;line-height:1.5">' + resumo.map((r) => '<li><b>' + esc(r.nome) + '</b>: ' + esc(r.txt) + '</li>').join('') + '</ul>' : '<div style="margin-bottom:8px">Nenhum campo precisou mudar.</div>')
      + '<button type="button" data-r class="btn secondary sm">🔄 Recomeçar a adaptação</button>';
    el.querySelector('[data-x]').onclick = (e) => { e.stopPropagation(); el.remove(); };
    el.querySelector('[data-r]').onclick = (e) => { e.stopPropagation(); window.__adRecomecar374 = true; el.remove(); toast('🔄 Os campos adaptativos voltam a ajustar.'); };
    ['pointerdown', 'mousedown', 'click', 'wheel'].forEach((t) => el.addEventListener(t, (ev) => ev.stopPropagation()));
    let em = false; el.onmouseenter = () => { em = true; }; el.onmouseleave = () => { em = false; };
    clearTimeout(el._t); const fechar = () => { if (!el.isConnected) return; if (em) { el._t = setTimeout(fechar, 2000); return; } el.remove(); }; el._t = setTimeout(fechar, 12000);
  }
  window.AdaptConcluido374 = function (resumo, fps, alvo) {
    const txt = resumo.length ? resumo.map((r) => r.nome + ': ' + r.txt).join(' · ') : 'nenhum campo precisou mudar';
    toast('🎯 Campos adaptativos concluídos (' + fps + ' fps, alvo ' + alvo + '): ' + txt, 'success', 7000);
    janelinha(resumo, fps, alvo);
  };

  /* ─────────────────────── B. campo de visão (FOV) ─────────────────────── */
  const rad = (g) => g * Math.PI / 180, grau = (r) => r * 180 / Math.PI;
  const hDe = (v, asp) => grau(2 * Math.atan(Math.tan(rad(v) / 2) * asp)), vDe = (h, asp) => grau(2 * Math.atan(Math.tan(rad(h) / 2) / asp));
  function fovCfg() { const f = C().fov374 || {}; const v = Math.max(10, Math.min(150, +f.v || 72)); return { modo: f.modo === 'horizontal' ? 'horizontal' : 'vertical', v, h: Math.max(10, Math.min(170, +f.h || 0)) || null }; }
  function aspecto() { const V = window.View3D, E = V && V._engine, c = E && E.camera3; return c && c.aspect > 0 ? c.aspect : (innerWidth / Math.max(1, innerHeight)); }
  function vAlvo(asp) { const f = fovCfg(); if (f.modo === 'horizontal' && f.h) return Math.max(5, Math.min(170, vDe(f.h, asp))); return f.v; }
  (function gancho(k) {
    const E3 = window.Engine3D; if (!E3 || !E3.prototype || !E3.prototype._presentFrame) { if (k < 200) setTimeout(() => gancho(k + 1), 100); return; }
    if (E3.prototype._presentFrame.__fov374) return; const o = E3.prototype._presentFrame;
    const f = function () {
      try {
        const V = window.View3D; if (V && V._engine === this && this.camera3 && !V._fotoCamMode && !V._fotoCam && C().fov374) {
          const cam = this.camera3, alvo = vAlvo(cam.aspect || 1);
          if (Math.abs(cam.fov - alvo) > 0.01) { cam.fov = alvo; cam.updateProjectionMatrix(); }
        }
      } catch (e) { /* ignora */ }
      return o.apply(this, arguments);
    };
    f.__fov374 = true; Object.keys(o).forEach((kk) => { f[kk] = o[kk]; }); E3.prototype._presentFrame = f;
  })(0);
  function secaoFov(sh) {
    if (sh.querySelector('#mc-fov374')) return;
    const alvoSec = [...sh.querySelectorAll('.mapconfig-section')].find((s) => /Atalhos e controles de câmera|Raycasting/.test((s.querySelector('h4') || {}).textContent || ''));
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-fov374';
    const f = fovCfg(), asp = aspecto(), h = f.modo === 'horizontal' && f.h ? f.h : hDe(f.v, asp), v = f.modo === 'horizontal' && f.h ? vDe(f.h, asp) : f.v;
    s.innerHTML = '<h4>🔭 Campo de visão (FOV)</h4><span class="d" style="display:block;margin-bottom:6px">O quanto a câmera do 3D enxerga. Vertical = de cima a baixo da tela; horizontal = de um lado ao outro. Os dois estão ligados pela proporção da tela do 3D (agora ' + asp.toFixed(2).replace('.', ',') + ' : 1): mudar um recalcula o outro. Padrão: 72° na vertical.</span>'
      + '<div style="display:grid;grid-template-columns:1fr 100px;gap:6px 10px;align-items:center;font-size:13px">'
      + '<label for="mc-fov374-v">FOV vertical (°)</label><input id="mc-fov374-v" type="number" min="10" max="150" step="1" value="' + Math.round(v * 10) / 10 + '">'
      + '<label for="mc-fov374-h">FOV horizontal (°)</label><input id="mc-fov374-h" type="number" min="10" max="170" step="1" value="' + Math.round(h * 10) / 10 + '"></div>'
      + '<div style="margin-top:6px;font-size:12.5px">Ao mudar o tamanho da tela do 3D, manter fixo o: <label style="margin-left:6px"><input type="radio" name="mc-fov374-m" value="vertical"' + (f.modo === 'vertical' ? ' checked' : '') + '> vertical</label> <label style="margin-left:6px"><input type="radio" name="mc-fov374-m" value="horizontal"' + (f.modo === 'horizontal' ? ' checked' : '') + '> horizontal</label></div>'
      + '<button type="button" class="btn secondary sm" data-fov374-pad style="margin-top:6px">72° (padrão)</button>';
    if (alvoSec) alvoSec.parentNode.insertBefore(s, alvoSec); else sh.appendChild(s);
    const iv = s.querySelector('#mc-fov374-v'), ih = s.querySelector('#mc-fov374-h');
    const gravar = (o) => { try { MapConfig.set({ fov374: Object.assign({}, fovCfg(), o) }); } catch (e) { /* ignora */ } };
    iv.addEventListener('change', () => { const vv = Math.max(10, Math.min(150, +iv.value || 72)); iv.value = vv; const hh = hDe(vv, aspecto()); ih.value = Math.round(hh * 10) / 10; gravar({ v: vv, h: hh }); });
    ih.addEventListener('change', () => { const hh = Math.max(10, Math.min(170, +ih.value || 100)); ih.value = hh; const vv = vDe(hh, aspecto()); iv.value = Math.round(vv * 10) / 10; gravar({ v: vv, h: hh }); });
    s.querySelectorAll('input[name="mc-fov374-m"]').forEach((r) => r.addEventListener('change', () => gravar({ modo: r.value })));
    s.querySelector('[data-fov374-pad]').addEventListener('click', () => { iv.value = 72; const hh = hDe(72, aspecto()); ih.value = Math.round(hh * 10) / 10; gravar({ v: 72, h: hh, modo: 'vertical' }); s.querySelector('input[value="vertical"]').checked = true; });
  }

  /* ─────────────────────── C. imprimir / exportar a janela de configurações ─────────────────────── */
  const limpo = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  function textoSem(el, sel) { const c = el.cloneNode(true); c.querySelectorAll(sel || 'input,select,textarea,button,script,style,svg,canvas').forEach((x) => x.remove()); return limpo(c.textContent); }
  /** lê a janela: [{ titulo, itens: [{ tipo, rotulo, valor, desc }] }] */
  function ler(sh) {
    const secoes = [];
    sh.querySelectorAll('.mapconfig-section').forEach((sec) => {
      if (sec.offsetParent === null && getComputedStyle(sec).display === 'none') return;
      const h = sec.querySelector('h4, h3'); const titulo = h ? limpo(h.textContent) : ''; const itens = []; const vistos = new Set();
      sec.querySelectorAll('input, select, textarea').forEach((c) => {
        if (vistos.has(c) || c.type === 'hidden' || c.closest('.jan346,.simcorte')) return; vistos.add(c);
        const lab = c.closest('label') || (c.id && sec.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(c.id) : c.id) + '"]'));
        let rot = lab ? textoSem(lab, 'input,select,textarea,button,.d,small,svg') : (c.title || c.name || c.id || '');
        const descEl = lab && lab.querySelector('.d, small'); const desc = descEl ? limpo(descEl.textContent) : '';
        let tipo = c.type, valor;
        if (c.tagName === 'SELECT') { tipo = 'select'; const o = c.options[c.selectedIndex]; valor = o ? limpo(o.textContent) : ''; }
        else if (c.type === 'checkbox') valor = c.checked; else if (c.type === 'radio') { if (!c.checked) return; valor = true; } else valor = c.value;
        if (!rot && !valor) return; itens.push({ tipo, rotulo: rot.slice(0, 300), valor, desc: desc.slice(0, 400) });
      });
      if (titulo || itens.length) secoes.push({ titulo, itens });
    });
    return secoes;
  }
  function tituloJanela(sh) { const h = sh.querySelector('h3'); return h ? limpo(h.textContent) : 'Configurações'; }
  const marca = (it) => (it.tipo === 'checkbox' ? (it.valor ? '[x] ' : '[ ] ') : it.tipo === 'radio' ? '(•) ' : '');
  const valorTxt = (it) => (it.tipo === 'checkbox' || it.tipo === 'radio' ? '' : ': ' + it.valor);
  function md(sh) {
    const S = ler(sh), d = new Date().toLocaleString('pt-BR');
    return '# ' + tituloJanela(sh) + '\n\n_Exportado em ' + d + ' (Catalogação de Itens ' + ((window.Utils && Utils.APP_VERSION) || '') + ')._\n\n'
      + S.map((s) => '## ' + (s.titulo || '(sem título)') + '\n\n' + (s.itens.length ? s.itens.map((it) => '- ' + marca(it) + (it.rotulo || '(sem rótulo)') + valorTxt(it) + (it.desc ? '  \n  _' + it.desc + '_' : '')).join('\n') : '_(sem opções)_') + '\n').join('\n');
  }
  function txt(sh) {
    const S = ler(sh), d = new Date().toLocaleString('pt-BR'), t = tituloJanela(sh);
    return t + '\n' + '='.repeat(t.length) + '\nExportado em ' + d + '\n\n' + S.map((s) => (s.titulo || '(sem título)') + '\n' + '-'.repeat(Math.min(60, (s.titulo || '').length || 12)) + '\n' + s.itens.map((it) => '  ' + marca(it) + (it.rotulo || '') + valorTxt(it) + (it.desc ? '\n      ' + it.desc : '')).join('\n') + '\n').join('\n');
  }
  function html(sh, paraImagem) {
    const S = ler(sh), d = new Date().toLocaleString('pt-BR');
    const css = 'body{font:13px/1.45 system-ui,Segoe UI,Arial,sans-serif;color:#111;background:#fff;margin:24px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px;page-break-after:avoid}ul{margin:0;padding-left:18px}li{margin:2px 0}.d{color:#555;font-size:11.5px}.v{font-weight:600}.m{font-family:ui-monospace,monospace}';
    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(tituloJanela(sh)) + '</title><style>' + css + '</style></head><body' + (paraImagem ? ' style="width:820px"' : '') + '><h1>' + esc(tituloJanela(sh)) + '</h1><div class="d">Exportado em ' + esc(d) + '</div>'
      + S.map((s) => '<h2>' + esc(s.titulo || '(sem título)') + '</h2><ul>' + s.itens.map((it) => '<li><span class="m">' + esc(marca(it)) + '</span>' + esc(it.rotulo) + (valorTxt(it) ? ': <span class="v">' + esc(it.valor) + '</span>' : '') + (it.desc ? '<div class="d">' + esc(it.desc) + '</div>' : '') + '</li>').join('') + '</ul>').join('') + '</body></html>';
  }
  function baixar(nome, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
  /* ODT: pacote ODF mínimo (zip sem compressão: mimetype primeiro, manifest, content.xml, styles.xml) */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
  function zip(arquivos) {
    const enc = new TextEncoder(), partes = [], central = []; let off = 0;
    arquivos.forEach(([nome, conteudo]) => {
      const n = enc.encode(nome), d = typeof conteudo === 'string' ? enc.encode(conteudo) : conteudo, crc = CRC(d);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      partes.push(new Uint8Array(h.buffer), n, d);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), n); off += 30 + n.length + d.length;
    });
    const tamC = central.reduce((s, x) => s + x.length, 0), fim = new DataView(new ArrayBuffer(22)); fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true); fim.setUint32(12, tamC, true); fim.setUint32(16, off, true);
    return new Blob([...partes, ...central, new Uint8Array(fim.buffer)], { type: 'application/vnd.oasis.opendocument.text' });
  }
  function odt(sh) {
    const S = ler(sh), x = (t) => esc(t).replace(/'/g, '&apos;');
    const corpo = '<text:h text:style-name="H1" text:outline-level="1">' + x(tituloJanela(sh)) + '</text:h><text:p text:style-name="D">Exportado em ' + x(new Date().toLocaleString('pt-BR')) + '</text:p>'
      + S.map((s) => '<text:h text:style-name="H2" text:outline-level="2">' + x(s.titulo || '(sem título)') + '</text:h>' + s.itens.map((it) => '<text:p text:style-name="P">' + x(marca(it) + (it.rotulo || '') + valorTxt(it)) + '</text:p>' + (it.desc ? '<text:p text:style-name="D">' + x(it.desc) + '</text:p>' : '')).join('')).join('');
    const content = '<?xml version="1.0" encoding="UTF-8"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">'
      + '<office:automatic-styles><style:style style:name="H1" style:family="paragraph"><style:text-properties fo:font-size="18pt" fo:font-weight="bold"/></style:style><style:style style:name="H2" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.4cm" fo:margin-bottom="0.15cm"/><style:text-properties fo:font-size="13pt" fo:font-weight="bold"/></style:style><style:style style:name="P" style:family="paragraph"><style:paragraph-properties fo:margin-left="0.4cm"/></style:style><style:style style:name="D" style:family="paragraph"><style:paragraph-properties fo:margin-left="0.8cm"/><style:text-properties fo:font-size="9pt" fo:color="#555555"/></style:style></office:automatic-styles>'
      + '<office:body><office:text>' + corpo + '</office:text></office:body></office:document-content>';
    const manifest = '<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>';
    const styles = '<?xml version="1.0" encoding="UTF-8"?><office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:styles/></office:document-styles>';
    return zip([['mimetype', 'application/vnd.oasis.opendocument.text'], ['META-INF/manifest.xml', manifest], ['content.xml', content], ['styles.xml', styles]]);
  }
  function pdf(sh) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; document.body.appendChild(f);
    const doc = f.contentDocument; doc.open(); doc.write(html(sh)); doc.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Não foi possível abrir a impressão: ' + e.message, 'error'); } setTimeout(() => f.remove(), 60000); }, 250);
    toast('🖨️ Na janela de impressão, escolha "Salvar como PDF" como destino.', 'info', 6000);
  }
  async function imagem(sh, tipo) {
    /* HTML → SVG (foreignObject) → canvas → PNG/JPEG/WebP. Alturas muito grandes viram várias imagens (partes de até 16.000 px). */
    const W = 868, h0 = html(sh, true), parser = new DOMParser(), d = parser.parseFromString(h0, 'text/html');
    const medir = document.createElement('div'); medir.style.cssText = 'position:fixed;left:-30000px;top:0;width:' + W + 'px;background:#fff'; medir.innerHTML = '<style>' + d.querySelector('style').textContent + '</style><div style="margin:24px;font:13px/1.45 system-ui,Segoe UI,Arial,sans-serif;color:#111">' + d.body.innerHTML + '</div>';
    document.body.appendChild(medir); const H = Math.ceil(medir.scrollHeight) + 10; const xhtml = new XMLSerializer().serializeToString(medir); medir.remove();
    const PARTE = 16000, n = Math.max(1, Math.ceil(H / PARTE)), mime = tipo === 'jpg' ? 'image/jpeg' : tipo === 'webp' ? 'image/webp' : 'image/png';
    for (let i = 0; i < n; i++) {
      const hh = Math.min(PARTE, H - i * PARTE);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + hh + '"><foreignObject x="0" y="' + (-i * PARTE) + '" width="' + W + '" height="' + H + '">' + xhtml + '</foreignObject></svg>';
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await new Promise((ok, err) => { img.onload = ok; img.onerror = () => err(new Error('o navegador não conseguiu desenhar a janela como imagem')); });
      const cv = document.createElement('canvas'); cv.width = W; cv.height = hh; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, hh); g.drawImage(img, 0, 0);
      const blob = await new Promise((ok) => cv.toBlob(ok, mime, 0.92)); if (!blob) throw new Error('formato de imagem não suportado neste navegador');
      baixar(nomeArq(sh) + (n > 1 ? '-parte' + (i + 1) : '') + '.' + tipo, blob);
    }
    return n;
  }
  function nomeArq(sh) { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return tituloJanela(sh).replace(/[^\wÀ-ÿ]+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); }
  async function exportar(sh, fmt) {
    try {
      if (fmt === 'pdf') return pdf(sh);
      if (fmt === 'md') { baixar(nomeArq(sh) + '.md', new Blob([md(sh)], { type: 'text/markdown;charset=utf-8' })); return; }
      if (fmt === 'txt') { baixar(nomeArq(sh) + '.txt', new Blob([txt(sh)], { type: 'text/plain;charset=utf-8' })); return; }
      if (fmt === 'odt') { baixar(nomeArq(sh) + '.odt', odt(sh)); return; }
      if (fmt === 'png' || fmt === 'jpg' || fmt === 'webp') { const n = await imagem(sh, fmt); if (n > 1) toast('🖼️ A janela é longa: saiu em ' + n + ' imagens.', 'info', 5000); return; }
    } catch (e) { toast('⚠️ Não foi possível exportar: ' + ((e && e.message) || e), 'error', 6000); }
  }
  function botaoImprimir(sh) {
    if (sh.querySelector('[data-imp374]')) return;
    const geral = [...sh.querySelectorAll('.mapconfig-section')].find((s) => /🌐\s*Geral/.test((s.querySelector('h4') || {}).textContent || '')); if (!geral) return;
    const w = document.createElement('div'); w.setAttribute('data-imp374', ''); w.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0 4px';
    w.innerHTML = '<button type="button" class="btn secondary sm" data-imp374-ir title="Gera um arquivo com tudo o que está nesta janela: cada seção, as opções marcadas, os valores e as descrições">🖨️ Imprimir / exportar esta janela</button>'
      + '<select data-imp374-fmt title="Formato"><option value="pdf">PDF (janela de impressão)</option><option value="md">Markdown (.md)</option><option value="txt">Texto (.txt)</option><option value="odt">ODT (LibreOffice / Word)</option><option value="png">Imagem PNG</option><option value="jpg">Imagem JPEG</option><option value="webp">Imagem WebP</option></select>';
    const h4 = geral.querySelector('h4'); (h4 && h4.nextSibling ? geral.insertBefore(w, h4.nextSibling) : geral.appendChild(w));
    w.querySelector('[data-imp374-ir]').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); exportar(sh, w.querySelector('[data-imp374-fmt]').value); });
  }

  /* ─────────────────────── D. blocos com controles próprios que caíram dentro de um <label> ─────────────────────── */
  window.__rotulos374 = [];
  function tirarDeRotulos(sh) {
    sh.querySelectorAll('label div[id]').forEach((d) => {
      if (!/^mc-orc373$|374/.test(d.id)) { if (window.__rotulos374.indexOf(d.id) < 0 && d.querySelector('button, input, select, textarea') && !(d.closest('label').control && d.contains(d.closest('label').control))) window.__rotulos374.push(d.id); return; }   /* só os blocos conhecidos; os outros ficam anotados (diagnóstico) */
      const lab = d.closest('label'); if (!lab || !d.querySelector('button, input, select, textarea')) return;
      const ctl = lab.control; if (ctl && d.contains(ctl)) return;   /* o bloco é o próprio controle do rótulo */
      lab.parentNode.insertBefore(d, lab.nextSibling);
    });
  }

  /* Blocos com controles próprios dentro de um <label> (achados: mc-rel-legenda, mc-cam-zfar-wrap, mc-chunks-wrap, mc-flu365, mc-lat365,
     mc-faces368): clicar no TEXTO deles ativava o rótulo de fora, que leva o foco para o controle do rótulo e faz a janela rolar até ele. Sem
     mexer no lugar deles (o layout continua igual), o clique em texto dentro desses blocos não ativa mais o rótulo de fora. */
  document.addEventListener('click', (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest('.mapconfig-sheet')) return;
    if (t.closest('input, select, textarea, button, a, [contenteditable]')) return;
    const lab = t.closest('label'); if (!lab || !lab.control) return;
    let d = t.closest('div[id]'); if (!d || !lab.contains(d) || d === lab) return;
    if (d.contains(lab.control)) return;
    if (!d.querySelector('button, input, select, textarea')) return;
    e.preventDefault();
  }, true);
  /* [374ª C] Configurações 3D › 🎛️ Rodapé do "Ver em 3D": "Deve ser possível acessar essa janela, também, pela seção" + o ⇄ oculto por padrão */
  function secaoRodape(sh) {
    const sec = [...sh.querySelectorAll('.mapconfig-section')].find((s2) => /Rodapé do .?Ver em 3D/.test((s2.querySelector('h4') || {}).textContent || '')); if (!sec || sec.querySelector('[data-rod374]')) return;
    const w = document.createElement('div'); w.setAttribute('data-rod374', ''); w.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin:6px 0';
    const on = !!(window.Ver3D367 && Ver3D367.mostrarTroca && Ver3D367.mostrarTroca());
    w.innerHTML = '<button type="button" class="btn secondary sm" data-rod374-abrir style="align-self:flex-start" title="Abre a janela onde se escolhe o que cada botão do rodapé faz, a ordem, inclusões e exclusões">🎒 Botões do rodapé do Ver em 3D…</button>'
      + '<label class="radio-opt" style="margin:0"><input type="checkbox" data-rod374-troca' + (on ? ' checked' : '') + '><span><span class="t">Mostrar o botão ⇄ no fim do rodapé</span><br><span class="d">Padrão: escondido. Sem ele a janela abre por aqui, pelo botão direito num botão do rodapé, pelo duplo clique no fundo do rodapé ou pelo botão do meio.</span></span></label>';
    const h4 = sec.querySelector('h4'); (h4 && h4.nextSibling ? sec.insertBefore(w, h4.nextSibling) : sec.appendChild(w));
    w.querySelector('[data-rod374-abrir]').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (window.Ver3D367) Ver3D367.abrir(null); });
    w.querySelector('[data-rod374-troca]').addEventListener('change', (e) => { try { localStorage.setItem((window.Ver3D367 && Ver3D367.LS_TROCA) || 'rodapeTroca367', e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } try { Ver3D367.troca(); } catch (er) { /* ignora */ } });
  }
  /* ─────────────────────── instalação ─────────────────────── */
  let ultSh = null;
  setInterval(() => {
    try {
      document.querySelectorAll('.mapconfig-sheet').forEach((sh) => {
        if (!sh.isConnected) return;
        botaoImprimir(sh); tirarDeRotulos(sh);
        if (!sh.classList.contains('mapconfig-sheet--2d')) { secaoFov(sh); secaoRodape(sh); }
        ultSh = sh;
      });
    } catch (e) { /* ignora */ }
  }, 900);
  window.Config3D374 = { exportar, ler, md, txt, odt, html, fovCfg, hDe, vDe, ult: () => ultSh };
})();
