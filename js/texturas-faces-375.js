/* js/texturas-faces-375.js — [375ª, lote 7] UMA LISTA DE TEXTURAS PARA AS FACES (Piso + Parede + Biblioteca) (window.Texturas375).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Rampa, deve haver a opção de colocar todas as texturas dos objetos Piso e Parede."
 *  • "Sobre o objeto Patamar, deve ser possível escolher a textura dos lados também. E deve ser possível escolher as texturas de cada um dos pilares,
 *    individualmente."
 *
 * CAUSA de a lista ser curta: a Rampa só conhecia dois concretos no piso, e as faces só ofereciam a Biblioteca de materiais; os desenhos do Piso
 * (PisoCustom.PADROES) e da Parede (ParedeFaces326.MATS) ficavam presos aos construtores deles.
 *
 * O QUE FAZ
 *  • grupos()/opcoes(sel): a lista única, com os nomes que o Piso e a Parede já usam. Chaves: "piso:<padrão>", "par:<material>" e o id da
 *    Biblioteca (sem prefixo, como já era gravado).
 *  • material(eng, chave, cor): o material pronto. As texturas do Piso e da Parede saem com UV em METROS e nos eixos da própria peça: girar ou
 *    inclinar a peça leva o assentamento junto.
 *  • uv(geometria): escreve as UVs em metros por projeção na direção de cada triângulo (sem esticar em nenhuma face).
 * Os materiais ficam guardados (um por chave e cor): cem patamares com o mesmo tijolo usam um só. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Texturas375) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function grupos() {
    const G = [], P = window.PisoCustom, F = window.ParedeFaces326, B = window.BibliotecaMateriais;
    if (P && P.PADROES) G.push(['Do Piso', Object.keys(P.PADROES).filter((k) => k !== 'nenhum' && P.kindDe(k, {})).map((k) => ['piso:' + k, P.PADROES[k]])]);
    if (F && F.MATS) G.push(['Da Parede', F.MATS.map((m) => ['par:' + m[0], m[1]])]);
    if (B) Object.keys(B.FAM).forEach((f) => { const L = B.L.filter((x) => x[2] === f).map((x) => [x[0], x[1]]); if (L.length) G.push([B.FAM[f], L]); });
    return G;
  }
  const opcoes = (sel, vazio) => (vazio == null ? '' : '<option value="">' + esc(vazio) + '</option>') + grupos().map(([g, L]) => '<optgroup label="' + esc(g) + '">' + L.map((x) => '<option value="' + esc(x[0]) + '"' + (sel === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</optgroup>').join('');
  const emMetros = (k) => /^(piso|par):/.test(String(k || ''));
  const existe = (k) => (emMetros(k) ? true : !!(k && window.BibliotecaMateriais && BibliotecaMateriais.MAT[k]));

  /* tamanho do ladrilho (m) dos materiais da Parede que têm imagem: os mesmos números de js/parede-faces.js */
  function passo(tipo) { const F = window.ParedeFaces326, T = F && F.TEX359 && F.TEX359[tipo]; if (T) return [T.m, T.m]; if (tipo === 'ceramica') return [0.41, 0.41]; if (tipo === 'tijolo_laminado' && window.TEXTURA_TIJOLO_LAMINADO) return [TEXTURA_TIJOLO_LAMINADO.larguraM, TEXTURA_TIJOLO_LAMINADO.alturaM]; if (tipo === 'cobogo') return [0.2, 0.2]; return [0.5, 0.5]; }
  const _m = new WeakMap();   /* por THREE/motor: os materiais não passam de um renderizador para outro */
  window.addEventListener('od:motor-fechado', (e) => _m.delete(e.detail.eng));   /* [379ª] */
  function material(eng, chave, cor) {
    if (!eng || !eng.THREE || !chave) return null; const T = eng.THREE; let M = _m.get(eng); if (!M) { M = new Map(); _m.set(eng, M); }
    const id = chave + '|' + (cor || ''), ja = M.get(id); if (ja) return ja; let m = null;
    try {
      if (chave.indexOf('piso:') === 0) { const P = window.PisoCustom; m = P.materialPadrao(eng, { tipo: 'piso', padrao: chave.slice(5) }, T, '#8a92a3', false); if (cor && m.color) m.color.set(cor); }
      else if (chave.indexOf('par:') === 0) {
        const tipo = chave.slice(4), F = window.ParedeFaces326, g = new T.BoxGeometry(1, 1, 1); let ps = passo(tipo);
        if (tipo === 'gres') { /* blocos de arenito: 60 × 25 cm, junta de 1 cm (o desenho da Parede depende da caixa dela) */ const cv = document.createElement('canvas'); cv.width = 480; cv.height = 400; const c = cv.getContext('2d'); c.fillStyle = '#cbbfae'; c.fillRect(0, 0, 480, 400); let sd = 77; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let f = 0; f < 2; f++) for (let i = -1; i < 2; i++) { const x = i * 480 + (f ? 240 : 0) + 4, y = f * 200 + 4, b = 150 + r() * 30; c.fillStyle = 'rgb(' + [b + 22, b, b - 24].map(Math.round).join(',') + ')'; c.fillRect(x, y, 472, 192); } for (let i = 0; i < 9000; i++) { const v = r(); c.fillStyle = v < 0.5 ? 'rgba(90,70,50,.16)' : 'rgba(255,240,220,.14)'; c.fillRect(r() * 480, r() * 400, 1 + r() * 2.5, 1 + r() * 2.5); } const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; m = new T.MeshLambertMaterial({ map: tx, color: cor || 0xffffff }); ps = [0.6, 0.5]; }
        else m = F.materialFace329(T, { id: 't375' }, g, 1, 1, 0, 0, null, tipo, cor || '', 'outras');
        g.dispose();
        ['map', 'bumpMap', 'normalMap', 'roughnessMap'].forEach((k) => { const t0 = m && m[k]; if (!t0) return; const t = t0.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / ps[0], 1 / ps[1]); if (t0.image) t.needsUpdate = true; else { const e = setInterval(() => { if (t0.image && (t0.image.complete !== false)) { t.image = t0.image; t.needsUpdate = true; clearInterval(e); } }, 300); setTimeout(() => clearInterval(e), 15000); } m[k] = t; });
      } else { const B = window.BibliotecaMateriais, p = B && B.MAT[chave]; if (p) return B.materialDe(eng, p, cor ? { cor } : {}, null); }
    } catch (e) { console.warn('[375 textura]', chave, e); m = null; }
    if (m) { m.userData = Object.assign({}, m.userData, { t375: chave }); M.set(id, m); }
    return m;
  }
  /** UVs em metros por projeção, triângulo a triângulo (a geometria tem de ser não indexada). ini/n: trecho de vértices (opcional). Triângulo inclinado (rampa): mede na superfície. */
  function uv(T, g, ini, n) {
    const P = g.attributes.position; let U = g.attributes.uv; if (!U) { U = new T.BufferAttribute(new Float32Array(P.count * 2), 2); g.setAttribute('uv', U); }
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), nn = new T.Vector3(), t = new T.Vector3(), s = new T.Vector3(), fim = n == null ? P.count : ini + n;
    for (let i = ini || 0; i + 2 < fim + 0; i += 3) {
      a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); nn.subVectors(b, a).cross(t.subVectors(c, a)); if (nn.lengthSq() < 1e-14) continue; nn.normalize();
      if (Math.abs(nn.y) > 0.6) { t.set(1, 0, 0).addScaledVector(nn, -nn.x).normalize(); s.crossVectors(nn, t); if (nn.y > 0) s.negate(); if (s.z < 0) s.negate(); s.negate(); }   /* chão/teto: u = largura, v = profundidade */
      else { t.set(nn.z, 0, -nn.x).normalize(); s.crossVectors(nn, t); if (s.y < 0) s.negate(); }   /* de pé: u = ao longo, v = altura */
      [a, b, c].forEach((p, k) => U.setXY(i + k, p.dot(t), p.dot(s)));
    }
    U.needsUpdate = true; return g;
  }
  window.Texturas375 = { grupos, opcoes, emMetros, existe, material, uv, esc };
})();
