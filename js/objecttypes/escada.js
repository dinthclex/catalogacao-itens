/* js/objecttypes/escada.js
 * Tipo de objeto migrado pro registro (`js/objecttypes/object-type-
 * registry.js`) -- mesmo padrão de mesa.js/pilar.js/cadeira.js. Malha 3D
 * extraída ao pé da letra de `js/engine3d.js` (_buildEscadaMesh); a
 * condição de `matchesMesh3D` é cópia EXATA do `if` que existia no
 * dispatcher original (`_buildOneObjectMeshCore`), preservando a mesma
 * prioridade/comportamento.
 *
 * IMPORTANTE: a Escada é SEMPRE gerada por código a partir das propriedades
 * do próprio objeto (largura, profundidade, altura, degraus) — nunca é
 * carregada de modelo de arquivo (assets/modelos/js/escada.malha.js e
 * escada.config.js existem mas NÃO são usados). Cada escada tem a sua
 * própria malha, altura e detecção de degraus (Mapping.objectTopHeightAt).
 */
/* [148ª rodada] TIPOS DE ESCADA (como os 3 tipos do Guarda-Corpo) — pedido: "deve ter mais um tipo de escada [...] dimensões: largura, 140,5cm; altura,
 * 10 (degraus) x 17,8cm; profundidade, 10 (degraus) x 28cm [...] Esta variação a mais é em cada degrau. O meio do degrau se projeta para fora de modo que passa
 * de 28cm para 32cm. A largura dessa parte que se projeta é de 110,5cm (bem no meio, ficando 15,5cm à direita de quem sobe e 14,5cm à esquerda [...]). A
 * espessura dessa parte que se projeta é de 2cm. A cor é um cinza um pouco mais claro tipo concreto trabalhado."
 *   obj.escadaModelo = 'padrao' (a escada de sempre: 1,30 × 3,00 × 2,00 m, 11 degraus) | 'bocel' (1,405 × 2,80 × 1,78 m, 10 degraus + bocel em cada degrau).
 *   Escolha em tempo real no cabeçalho do 2D (vale para as próximas escadas) e nas propriedades (troca a escada selecionada: medidas e degraus do tipo).
 *   BOCEL: placa de 2 cm na borda de cada pisada, avançando 4 cm sobre o espelho; "quem sobe" anda no sentido +Z local (do degrau 1 ao último) — com
 *   a convenção do 3D (olhando para +Z, o +X fica à ESQUERDA), a direita de quem sobe é −X: o bocel vai de −L/2 + 15,5 cm até +L/2 − 14,5 cm. */
const EscadaModelos = {
  MODELOS: {
    padrao: { rotulo: 'Padrão (degraus lisos)', largura: 1.3, profundidade: 3.0, altura: 2.0, degraus: 11 },
    bocel: { rotulo: 'Degrau 17,8 × 28 cm (140,5 cm de largura, 10 degraus)', largura: 1.405, profundidade: 2.8, altura: 1.78, degraus: 10,
      bocel: { largura: 1.105, dir: 0.155, esq: 0.145, avanco: 0.04, esp: 0.02, cor: '#b8b5ac' } },
  },
  atual: 'padrao',   // tipo escolhido no cabeçalho do 2D (próximas escadas) — até recarregar a página
  /* [297ª] Pedido (verbatim): "Bocel deve ser uma opção de checkbox, não uma opção do campo 'Tipo de escada'. Ativar o bocel não deve mudar a
   * forma já definida para a escada, nem outras configurações desnecessariamente." O bocel virou obj.escadaBocel (true/false), independente do
   * tipo (que agora só traz medidas e degraus). Escadas antigas do tipo 'bocel' sem o campo continuam com bocel. As folgas laterais do bocel
   * escalam com a largura da escada a partir da largura de referência (140,5 cm). */
  atualBocel: false,   // [297ª] bocel nas próximas escadas (cabeçalho do 2D)
  BOCEL: { largura: 1.105, dir: 0.155, esq: 0.145, avanco: 0.04, esp: 0.02, cor: '#b8b5ac', larguraRef: 1.405 },
  temBocel(obj) { if (!obj) return false; if (obj.escadaBocel === true) return true; if (obj.escadaBocel === false) return false; return obj.escadaModelo === 'bocel'; },
  /* [298ª] Pedido (verbatim): "Sobre o objeto Escada, deve-se ter um controle sobre as dimensões (as 3) e posição do bocel dos degraus."
   * obj.escadaBocelDim = { comp, prof, esp, lateral, avanco } em metros (campo ausente = automático, como antes):
   *   comp    — comprimento ao longo do degrau (automático: largura − folgas laterais de 15,5 + 14,5 cm, escalando com a largura);
   *   prof    — profundidade da placa a partir do nariz (automático: a pisada inteira + o avanço);
   *   esp     — espessura (automático: 2 cm);
   *   lateral — deslocamento para a esquerda (+) ou direita (−) de quem sobe, a partir da posição automática;
   *   avanco  — quanto o nariz da placa avança além do espelho (automático: 4 cm; negativo = recuado).
   * A posição vertical continua em "Bocel acima da pisada" (escadaBocelSaliencia). Valem para a escada reta, com patamar e para os
   * degraus retos da curva; no leque (placa em cunha) valem a espessura e o avanço. */
  bocelDim(obj) { const d = (obj && obj.escadaBocelDim) || {}, ok = (v) => Number.isFinite(v); return { comp: ok(d.comp) && d.comp > 0 ? d.comp : null, prof: ok(d.prof) && d.prof > 0 ? d.prof : null, esp: ok(d.esp) && d.esp > 0 ? d.esp : null, lateral: ok(d.lateral) ? d.lateral : 0, avanco: ok(d.avanco) ? d.avanco : null }; },
  bocelDe(obj) { if (!this.temBocel(obj)) return null; const k = this.bocelDim(obj); if (k.esp == null && k.avanco == null) return this.BOCEL; return Object.assign({}, this.BOCEL, { esp: k.esp != null ? k.esp : this.BOCEL.esp, avanco: k.avanco != null ? k.avanco : this.BOCEL.avanco }); },
  /** [298ª] aplica comprimento, profundidade e deslocamento lateral a uma placa retangular: ax = eixo ao longo do degrau ('x'|'z'), esq = sinal do
   *  lado esquerdo de quem sobe nesse eixo (+1|−1), nariz = chave da borda do nariz ('x0'|'x1'|'z0'|'z1'). */
  /* [305ª] pedido verbatim: "Mesmo no campo 'Deslocamento lateral' estando com 0 e o campo 'Comprimento (ao longo do degrau)' estando com o mesmo valor de
   * Largura da escada, ainda sim, não ficam alinhados, deveriam, pois o deslocamento está em 0 e as medidas de largura são iguais." — com o comprimento
   * informado, a sobra (largura do degrau − comprimento) é repartida entre os dois lados na MESMA proporção das folgas automáticas (15,5 : 14,5); antes
   * o centro ficava preso ao da posição automática (5 mm fora do meio), então comprimento = largura passava 5 mm de um lado. `cheio` = [início, fim]
   * do degrau nesse eixo. Comprimento = largura e deslocamento 0 → placa exatamente nas bordas da escada. */
  _ajBocel(obj, r, ax, esq, nariz, cheio) {
    const k = this.bocelDim(obj); if (k.comp == null && k.prof == null && !k.lateral) return r;
    const a0 = ax + '0', a1 = ax + '1'; let c = (r[a0] + r[a1]) / 2 + k.lateral * esq, h = (r[a1] - r[a0]) / 2;
    if (k.comp != null) {
      h = k.comp / 2;
      if (cheio) { const f0 = Math.min(cheio[0], cheio[1]), f1 = Math.max(cheio[0], cheio[1]), g0 = Math.max(0, r[a0] - f0), g1 = Math.max(0, f1 - r[a1]), sobra = (f1 - f0) - k.comp, s0 = g0 + g1 > 1e-9 ? sobra * g0 / (g0 + g1) : sobra / 2; c = f0 + s0 + h + k.lateral * esq; }
    }
    r[a0] = c - h; r[a1] = c + h;
    if (k.prof != null) { const b = nariz[0], v = r[nariz]; if (nariz[1] === '0') r[b + '1'] = v + k.prof; else r[b + '0'] = v - k.prof; }
    return r;
  },
  /** [297ª] "Espessura da laje": medida na perpendicular do intradorso (inclinação da escada, padrão) ou na vertical (perpendicular ao chão). */
  espVertical(obj) { return !!(obj && obj.escadaEspessuraModo === 'vertical'); },
  /** [306ª] intradorso liso até a quina do degrau mais baixo (true) ou cortado no plano do chão (false, padrão de sempre) */
  intradorsoQuina(obj) { return !!(obj && obj.escadaIntradorsoQuina); },
  /** [358ª] intradorso liso até a quina do degrau de CIMA: a laje inclinada continua até o plano da pisada do último degrau (sem o corte vertical embaixo dele) */
  intradorsoTopo(obj) { return !!(obj && obj.escadaIntradorsoTopo); },
  modeloDe(obj) { return (obj && this.MODELOS[obj.escadaModelo]) ? obj.escadaModelo : 'padrao'; },
  /** Campos que o tipo impõe ao objeto (medidas comerciais e degraus). */
  patch(modelo, bocel) { const m = this.MODELOS[modelo] || this.MODELOS.padrao; const r = { escadaModelo: modelo in this.MODELOS ? modelo : 'padrao', largura: m.largura, profundidade: m.profundidade, altura: m.altura, alturaEscada: m.altura, escadaDegraus: m.degraus }; if (bocel !== undefined) r.escadaBocel = !!bocel; return r; },   /* [297ª] o bocel não vem mais do tipo */
  /** Bocel do degrau i em coordenadas LOCAIS (lx, lz a partir do centro; y a partir da base) — usado no 3D e no 2D. */
  /** Rebaixo do corpo do degrau sob a placa (a placa de 2 cm assenta sobre o degrau; as faixas laterais ficam 2 cm abaixo, como na foto). */
  /* [227ª] pedido: "o bocel deve permanecer com a sua espessura atual, porém reentrância da superfície do degrau deve ser controlável, por padrão, deve ficar a uma
   * distância de 3mm da superfície do degrau para fora, ou seja, deve entrar mais no degrau." → a placa continua com 2 cm, mas o corpo do degrau agora fica só
   * `obj.escadaBocelSaliencia` (padrão 3 mm) abaixo do topo da placa: a placa fica embutida no degrau e sobressai 3 mm da pisada (antes: 20 mm = espessura toda). */
  SALIENCIA_PADRAO: 0.003,
  saliencia(obj) { const B = this.bocelDe(obj); if (!B) return 0; const v = obj && Number.isFinite(obj.escadaBocelSaliencia) ? obj.escadaBocelSaliencia : this.SALIENCIA_PADRAO; return Math.max(0, Math.min(B.esp, v)); },   /* [297ª] bocel pelo checkbox */
  /* [305ª] pedido verbatim: "ao regular o campo 'Bocel acima da pisada (mm)', deve fazer o bocel subir e deixar o piso original sem ser alterado em altura."
   * Antes o corpo do degrau BAIXAVA (rebaixo = saliência) e a placa ficava parada; agora o degrau mantém a altura de projeto (espelho = altura / degraus)
   * e a placa SOBE: topo = pisada + saliência. O bocel é uma extensão, não entra na medida da escada (ver ObjDocs › Escada). */
  /* [306ª] pedido verbatim: "Sobre o bocel da escada, deve ser possível definir se ao modificar suas dimensões os degraus ficam como estão e o bocel vai
   * se projetando para fora ou se os degraus é que vão encolhendo para se adequar as dimensões do bocel (como estava antes)."
   * obj.escadaBocelModo = 'projetar' (padrão, 305ª: o degrau fica com a altura de projeto e a placa sobe/avança para fora) | 'encolher' (até a 304ª:
   * o topo da placa fica na altura de projeto da pisada e o corpo do degrau baixa a "saliência" para dar lugar a ela). */
  MODOS_BOCEL: { projetar: 'Os degraus ficam; o bocel se projeta para fora', encolher: 'Os degraus encolhem para dar lugar ao bocel (como era até a 304ª)' },
  bocelModo(obj) { return obj && obj.escadaBocelModo === 'encolher' ? 'encolher' : 'projetar'; },
  rebaixo(obj) { return this.bocelModo(obj) === 'encolher' ? this.saliencia(obj) : 0; },
  /** [305ª] quanto a placa sobe acima da pisada (≥ 0,4 mm para não brigar com a face de cima do degrau quando a saliência é 0); [306ª] no modo
   *  'encolher' a placa fica no lugar (topo = pisada de projeto) e só os 0,4 mm quando o degrau não baixa nada */
  subidaBocel(obj) { if (this.bocelModo(obj) === 'encolher') return this.saliencia(obj) < 0.0004 ? 0.0004 : 0; return Math.max(0.0004, this.saliencia(obj)); },
  /* [227ª] ESCADA COM CURVA DE 90° (degraus em leque / "winders"), pedido: "Deve ser possível dispor as escadas e ficar, em uma curva de 90 graus, com os degraus
   * seguindo a linha da curva." (foto de referência: degraus em leque num canto). obj.escadaCurva = '' (reta) | 'direita' | 'esquerda' (lado para onde quem sobe vira).
   * A pegada continua sendo o retângulo largura × profundidade do objeto, agora em L: 1º lance subindo em +Z (faixa de largura `escadaLance`), o quadrado do canto
   * dividido em `escadaDegrausCurva` degraus em leque que irradiam do canto interno, e o 2º lance saindo para o lado. Os degraus que sobram (Degraus − leque) são
   * repartidos entre os dois lances na proporção do comprimento de cada um. */
  curvaDe(obj) { if (obj && obj.escadaPatamar && obj.escadaPatamar.ativo) return '';   /* [255ª] com patamar intermediário a curva em leque não vale */
    return obj && (obj.escadaCurva === 'direita' || obj.escadaCurva === 'esquerda') ? obj.escadaCurva : ''; },
  lanceDe(obj) { const L = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3.0); const v = Number.isFinite(obj.escadaLance) && obj.escadaLance > 0 ? obj.escadaLance : Math.min(1.0, L, P); return Math.max(0.3, Math.min(v, L, P)); },
  /** Degraus da escada em curva em coordenadas LOCAIS: [{ poly:[[lx,lz]...], topo (m a partir da base), tipo:'lance1'|'leque'|'lance2', ret? {x0,x1,z0,z1,eixo} }]. */
  degrausCurva(obj) {
    const lado = this.curvaDe(obj); if (!lado) return [];
    const W = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3.0), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2.0);
    const n = Math.max(1, Math.round(obj.escadaDegraus) || 11), Lc = this.lanceDe(obj);
    const k = Math.max(1, Math.min(n, Math.round(obj.escadaDegrausCurva) || 3));
    const len1 = Math.max(0, P - Lc), len2 = Math.max(0, W - Lc), r = n - k;
    let n1 = len1 + len2 > 1e-6 ? Math.round(r * len1 / (len1 + len2)) : 0; if (len1 < 1e-6) n1 = 0; let n2 = r - n1; if (len2 < 1e-6) { n1 = r; n2 = 0; }
    const h = H / n, sx = lado === 'direita' ? 1 : -1;   // 'direita' = vira para −X (a direita de quem sobe olhando +Z): 1º lance encostado em +X
    const X = (x) => x * sx, out = [];
    const xa = W / 2 - Lc, xb = W / 2;   // faixa do 1º lance (antes do espelhamento)
    // 1º lance: z de −P/2 até P/2 − Lc
    for (let i = 0; i < n1; i++) { const z0 = -P / 2 + len1 * i / n1, z1 = -P / 2 + len1 * (i + 1) / n1; out.push({ tipo: 'lance1', poly: [[X(xa), z0], [X(xb), z0], [X(xb), z1], [X(xa), z1]], ret: { x0: Math.min(X(xa), X(xb)), x1: Math.max(X(xa), X(xb)), z0, z1, eixo: 'z', sent: 1 } }); }
    // leque: raios saindo do canto interno C=(xa, P/2−Lc), de +X (0°) até +Z (90°)
    const cx = xa, cz = P / 2 - Lc, ponto = (t) => { const c = Math.cos(t), s = Math.sin(t); const tx = c > 1e-9 ? Lc / c : Infinity, tz = s > 1e-9 ? Lc / s : Infinity, tt = Math.min(tx, tz); return [cx + c * tt, cz + s * tt]; };
    for (let j = 0; j < k; j++) {
      const t0 = (Math.PI / 2) * j / k, t1 = (Math.PI / 2) * (j + 1) / k, p0 = ponto(t0), p1 = ponto(t1), poly = [[cx, cz], p0];
      if (t0 < Math.PI / 4 - 1e-9 && t1 > Math.PI / 4 + 1e-9) poly.push([xb, P / 2]);   // o leque que passa pela quina externa leva o canto junto
      poly.push(p1); out.push({ tipo: 'leque', poly: poly.map(([x, z]) => [X(x), z]) });
    }
    // 2º lance: x de xa até −W/2 (antes do espelhamento), na faixa z de P/2 − Lc até P/2
    for (let i = 0; i < n2; i++) { const x0 = xa - len2 * i / n2, x1 = xa - len2 * (i + 1) / n2; out.push({ tipo: 'lance2', poly: [[X(x0), cz], [X(x0), P / 2], [X(x1), P / 2], [X(x1), cz]], ret: { x0: Math.min(X(x0), X(x1)), x1: Math.max(X(x0), X(x1)), z0: cz, z1: P / 2, eixo: 'x', sent: -sx } }); }
    out.forEach((d, i) => { d.topo = h * (i + 1); d.indice = i; });
    return out;
  },
  /** [228ª] Contorno em "L" da escada em curva (coordenadas locais, metros) — o 2D preenche só isto, não o retângulo inteiro. */
  contornoL(obj) {
    if (this.layoutPatamar) { const Lp = this.layoutPatamar(obj); if (Lp) return Lp.contorno; }   /* [255ª] patamar em L ou U: pegada de verdade */
    const lado = this.curvaDe(obj); if (!lado) return null;
    const W = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3.0), Lc = this.lanceDe(obj), s = lado === 'direita' ? 1 : -1, X = (x) => x * s;
    return [[X(W / 2 - Lc), -P / 2], [X(W / 2), -P / 2], [X(W / 2), P / 2], [X(-W / 2), P / 2], [X(-W / 2), P / 2 - Lc], [X(W / 2 - Lc), P / 2 - Lc]];
  },
  /** Ponto (lx, lz) dentro do polígono? (para colisão/gravidade sobre a escada em curva) */
  dentro(poly, x, z) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; },
  /** Topo (m a partir da base) do degrau da escada em curva sob o ponto local, ou null fora dos degraus (o canto vazio do L). */
  topoCurvaEm(obj, lx, lz) { const ds = this.degrausGerais ? this.degrausGerais(obj) : this.degrausCurva(obj);   /* [255ª] também com patamar */ for (const d of ds) if (this.dentro(d.poly, lx, lz)) return d.topo; return null; },
  /** Placas do bocel (coordenadas locais). [305ª] já com a subida acima da pisada (a geometria base tem o topo da placa rente à pisada). */
  boceis(obj) {
    const L = this._boceisBase(obj); if (!L.length) return L;
    const s = this.subidaBocel(obj); return L.map((q) => Object.assign({}, q, { y0: q.y0 + s, y1: q.y1 + s }));
  },
  _boceisBase(obj) {
    const m = this.MODELOS[this.modeloDe(obj)], B = this.bocelDe(obj); if (!B) return [];   /* [297ª] bocel pelo checkbox (não pelo tipo) */
    { const Lp = this.layoutPatamar ? this.layoutPatamar(obj) : null; if (Lp) return this.boceisPatamar(obj, Lp); }   /* [255ª] */
    if (this.curvaDe(obj)) {   /* [227ª] escada em curva: bocel só nos degraus retos dos dois lances (no leque não há como manter a mesma placa retangular) */
      const b = B, esc = this.lanceDe(obj) / B.larguraRef, out = [];
      this.degrausCurva(obj).forEach((d) => {
        if (!d.ret) {   /* [228ª] "O bocel deve aparecer nos degraus da curva": placa em leque — a cunha do degrau, afastada do canto interno, avançando sobre o espelho */
          const y1 = d.topo, y0 = y1 - b.esp, P = d.poly, C = P[0], pN = P[1], pF = P[P.length - 1];
          const ang = (p) => Math.atan2(p[1] - C[1], p[0] - C[0]), t0 = ang(pN), mIn = Math.max(b.dir, b.esq) * esc * 0.6;
          const dir0 = [Math.cos(t0), Math.sin(t0)], t1 = ang(pF), dir1 = [Math.cos(t1), Math.sin(t1)];
          /* recuo do nariz: perpendicular ao raio do nariz, para o lado de baixo (degrau anterior) */
          const meio = [(pN[0] + pF[0]) / 2 - C[0], (pN[1] + pF[1]) / 2 - C[1]], nrm = [-dir0[1], dir0[0]], sg = (nrm[0] * meio[0] + nrm[1] * meio[1]) > 0 ? -1 : 1, av = [nrm[0] * sg * b.avanco, nrm[1] * sg * b.avanco];
          const ext = P.slice(1, P.length - 1);   /* pontos da borda de fora */
          const poly = [[C[0] + dir0[0] * mIn + av[0], C[1] + dir0[1] * mIn + av[1]], [pN[0] + av[0], pN[1] + av[1]]].concat(ext.slice(1)).concat([pF, [C[0] + dir1[0] * mIn, C[1] + dir1[1] * mIn]]);
          out.push({ poly, y0, y1 });
          return;
        }
        const q = d.ret, y1 = d.topo, y0 = y1 - b.esp;
        if (q.eixo === 'z') out.push(this._ajBocel(obj, { x0: q.x0 + b.dir * esc, x1: q.x1 - b.esq * esc, z0: q.z0 - b.avanco, z1: q.z1, y0, y1 }, 'x', 1, 'z0', [q.x0, q.x1]));   /* [298ª] medidas/posição do bocel */
        else if (q.sent < 0) out.push(this._ajBocel(obj, { x0: q.x0, x1: q.x1 + b.avanco, z0: q.z0 + b.dir * esc, z1: q.z1 - b.esq * esc, y0, y1 }, 'z', 1, 'x1', [q.z0, q.z1]));
        else out.push(this._ajBocel(obj, { x0: q.x0 - b.avanco, x1: q.x1, z0: q.z0 + b.esq * esc, z1: q.z1 - b.dir * esc, y0, y1 }, 'z', -1, 'x0', [q.z0, q.z1]));
      });
      return out;
    }
    const L = Math.max(0.05, obj.largura || m.largura), P = Math.max(0.05, obj.profundidade || m.profundidade), H = Math.max(0.05, obj.altura || obj.alturaEscada || m.altura);
    const n = Math.max(1, Math.round(obj.escadaDegraus) || m.degraus), d = P / n, h = H / n, b = B;
    const esc = L / B.larguraRef;   // a escada esticada pelo gizmo leva o bocel junto (as folgas laterais escalam com a largura)
    const x0 = -L / 2 + b.dir * esc, x1 = L / 2 - b.esq * esc, out = [];
    // [148ª, foto de referência do usuário] a placa clara cobre a PISADA inteira (28 cm) e avança 4 cm sobre o espelho (32 cm no total), com 2 cm de espessura
    for (let i = 0; i < n; i++) { const z1 = -P / 2 + d * i; out.push(this._ajBocel(obj, { x0, x1, z0: z1 - b.avanco, z1: z1 + d, y0: h * (i + 1) - b.esp, y1: h * (i + 1) }, 'x', 1, 'z0', [-L / 2, L / 2])); }   /* [298ª] medidas/posição */
    return out;
  },
};
/* [255ª] PATAMAR INTERMEDIÁRIO e PARTE DE BAIXO DA ESCADA — pedido: "Patamar entre lances de escada [...] O patamar pode ser preenchido até o chão
 * ou com o vão livre, podendo ter ou não pilares [...] controlar a quantidade de pilares, suas dimensões e as dimensões do patamar." e "Parte de baixo
 * da escada [...] 'Maciço' (Preenchido até o chão, Fechada até o Piso), 'Intradorso liso' (rampa lisa por baixo, Monolítica, Laje Inclinada ou Placa
 * de Fundo) ou 'Plissado' (zigue-zague dos degraus, Cascata/Escalonado ou Passo a Passo). Quando não for preenchido até o chão, deve ser possível
 * controlar a espessura." (fotos 'patamar entre dois lances de escada.jpg' e 'escada (sem preenchimento embaixo dos degaus).jpg').
 *   obj.escadaBaixo = 'macico' (padrão, como sempre foi) | 'intradorso' | 'plissado'; obj.escadaEspessura (m, laje sob os degraus; padrão 12 cm —
 *     NBR 6118/literatura: 6–12 cm sob os degraus, 15 cm com revestimento).
 *   obj.escadaPatamar = { ativo, virada: 'reto'|'L'|'U', lado: 'direita'|'esquerda', apos (degraus/espelhos do 1º lance, o último chega no patamar),
 *     prof (m, profundidade do patamar no sentido da subida; NBR 9050: ≥ largura da escada, ≥ 1,20 m), cheio (preenchido até o chão) | vão livre,
 *     esp (espessura da laje do patamar), pilares: { qtd (por fileira), fileiras (1 = no meio, 2 = nas bordas), b, d (seção em m) } }.
 *   A pegada continua sendo Largura × Profundidade do objeto: reto = 1º lance + patamar + 2º lance; L = 1º lance encostado num lado, patamar no canto
 *   e 2º lance saindo para o lado (como a curva de 90°); U = dois lances lado a lado (sobe, patamar na largura toda, volta). "Largura do lance"
 *   (escadaLance) vale para L e U. Com patamar, a curva em leque fica desligada.
 *   Cada lance é UM sólido extrudado do perfil lateral (degraus em cima; embaixo: chão, laje inclinada paralela à linha dos degraus ou a mesma
 *   espessura acompanhando os degraus) — o patamar entra no mesmo perfil do 1º lance, e a laje inclinada encontra a laje do patamar como numa
 *   escada de concreto de verdade (o fundo do patamar continua até encontrar o fundo do lance). */
Object.assign(EscadaModelos, {
  BAIXOS: {
    macico: { rot: 'Maciço (preenchido até o chão)', tit: 'Preenchido até o chão / fechada até o piso — como sempre foi.' },
    intradorso: { rot: 'Intradorso liso (laje inclinada)', tit: 'Rampa lisa por baixo — escada monolítica, laje inclinada ou placa de fundo, paralela à linha dos degraus.' },
    plissado: { rot: 'Plissado (zigue-zague dos degraus)', tit: 'Laje dobrada que acompanha os degraus por baixo — cascata, escalonado ou passo a passo.' },
  },
  baixoDe(obj) { return obj && (obj.escadaBaixo === 'intradorso' || obj.escadaBaixo === 'plissado') ? obj.escadaBaixo : 'macico'; },
  espessuraDe(obj) { const v = obj ? +obj.escadaEspessura : NaN; return Number.isFinite(v) && v > 0 ? Math.max(0.03, Math.min(0.6, v)) : 0.12; },
  /** Patamar normalizado (ou null se desligado). */
  patamarDe(obj) {
    const p = obj && obj.escadaPatamar; if (!p || !p.ativo) return null;
    const n = Math.max(2, Math.round(obj.escadaDegraus) || 11), num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
    const virada = p.virada === 'L' || p.virada === 'U' ? p.virada : 'reto', pil = p.pilares || {};
    const apos = Math.max(1, Math.min(n, Math.round(num(p.apos,   /* [356ª] "Tendo 11 degraus [...] só varia entre 1 e 10, deveria variar entre 1 e 11" — o patamar pode ficar no nível de qualquer degrau, inclusive o último */ virada === 'U' ? Math.ceil(n / 2) : Math.round(n / 2)))));
    return { virada, lado: p.lado === 'esquerda' ? 'esquerda' : 'direita', apos, n, prof: Math.max(0.3, num(p.prof, 1.2)), cheio: !!p.cheio,
      esp: Math.max(0.03, Math.min(0.6, num(p.esp, this.espessuraDe(obj)))), pilaresL: Array.isArray(p.pilaresL) ? p.pilaresL : null,
      pilares: { qtd: Math.max(0, Math.min(8, Math.round(num(pil.qtd, 0)))), fileiras: num(pil.fileiras, 1) >= 2 ? 2 : 1, b: Math.max(0.05, Math.min(1.5, num(pil.b, 0.2))), d: Math.max(0.05, Math.min(1.5, num(pil.d, 0.2))) } };
  },
  /** Escada fora do caso reto simples (curva em leque OU patamar): altura/2D/colisão por polígono de degrau. */
  especial(obj) { return !!(this.patamarDe(obj) || this.curvaDe(obj)); },
  /** Montagem com patamar, em coordenadas LOCAIS (x = largura, z = profundidade, quem sobe começa em −P/2 andando para +Z):
   *  { lances: [{ eixo, sent, s0, a0, a1, yb0, elems: [{ u0, u1, y, pat, cheio }], h }], extra: [caixas do patamar fora dos lances], patamar: {x0,x1,z0,z1,topo},
   *    degraus: [{ poly, topo, ret?, pat? }], pilares: [{ x, z, b, d, y1 }], contorno } */
  layoutPatamar(obj) {
    const pt = this.patamarDe(obj); if (!pt) return null;
    const W = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3.0), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2.0);
    const n = pt.n, k = pt.apos, h = H / n, yp = h * k, tp = pt.esp;
    const sx = pt.lado === 'esquerda' ? -1 : 1, X = (x) => x * sx;
    const lances = [], extra = [], degraus = [];
    let pat, contorno = null;
    const ret = (x0, x1, z0, z1, eixo, sent) => ({ x0: Math.min(X(x0), X(x1)), x1: Math.max(X(x0), X(x1)), z0, z1, eixo, sent: eixo === 'x' ? sent * sx : sent });
    const rect = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
    if (pt.virada === 'reto') {
      const pp = Math.min(pt.prof, P - 0.05 * (n - 1)), d = (P - pp) / (n - 1), elems = [];
      let u = 0;
      for (let i = 0; i < n; i++) {
        const pat_ = i === k - 1, len = pat_ ? pp : d, z0 = -P / 2 + u, z1 = z0 + len, topo = h * (i + 1);
        elems.push({ u0: u, u1: u + len, y: topo, pat: pat_, cheio: pat_ && pt.cheio });
        const r = ret(-W / 2, W / 2, z0, z1, 'z', 1); degraus.push({ poly: rect(r), topo, ret: pat_ ? null : r, pat: pat_ });
        if (pat_) pat = { x0: -W / 2, x1: W / 2, z0, z1, topo };
        u += len;
      }
      lances.push({ eixo: 'z', sent: 1, s0: -P / 2, a0: -W / 2, a1: W / 2, yb0: 0, elems, h });
    } else {
      const Lc = Math.max(0.3, Math.min(this.lanceDe(obj), pt.virada === 'U' ? W / 2 : W, P - 0.1));
      const pp = Math.max(pt.virada === 'L' ? Lc : 0.3, Math.min(pt.prof, P - 0.1)), len1 = P - pp, n1 = k - 1, n2 = n - k;
      /* [282ª] no U os dois lances têm a MESMA pisada (a do lance mais comprido cabe em P − patamar); o lance mais curto começa mais perto do
         patamar. Antes cada lance esticava até o fim da pegada (pisadas diferentes) e mudar "Degraus até o patamar" mexia na profundidade. */
      const ehU = pt.virada === 'U', dU = ehU ? len1 / Math.max(1, n1, n2) : 0, z1s = ehU ? P / 2 - pp - n1 * dU : -P / 2;
      const xa = W / 2 - Lc, xb = W / 2, d1 = ehU ? dU : (n1 > 0 ? len1 / n1 : 0), l1 = n1 * d1, e1 = [];
      for (let i = 0; i < n1; i++) { const z0 = z1s + d1 * i, z1 = z0 + d1, topo = h * (i + 1); e1.push({ u0: d1 * i, u1: d1 * (i + 1), y: topo, pat: false }); const r = ret(xa, xb, z0, z1, 'z', 1); degraus.push({ poly: rect(r), topo, ret: r }); }
      e1.push({ u0: ehU ? l1 : len1, u1: ehU ? l1 + pp : P, y: yp, pat: true, cheio: pt.cheio });
      const a = [X(xa), X(xb)].sort((p, q) => p - q);
      lances.push({ eixo: 'z', sent: 1, s0: z1s, a0: a[0], a1: a[1], yb0: 0, elems: e1, h });
      if (pt.virada === 'L') {
        pat = { x0: Math.min(X(xa), X(xb)), x1: Math.max(X(xa), X(xb)), z0: P / 2 - pp, z1: P / 2, topo: yp };
        degraus.push({ poly: rect(pat), topo: yp, pat: true });
        const len2 = Math.max(0.05, W - Lc), d2 = n2 > 0 ? len2 / n2 : 0, e2 = [];
        for (let j = 0; j < n2; j++) { const x0 = xa - d2 * j, x1 = xa - d2 * (j + 1), topo = h * (k + 1 + j); e2.push({ u0: d2 * j, u1: d2 * (j + 1), y: topo, pat: false }); const r = ret(x1, x0, P / 2 - Lc, P / 2, 'x', -1); degraus.push({ poly: rect(r), topo, ret: r }); }
        lances.push({ eixo: 'x', sent: -sx, s0: X(xa), a0: P / 2 - Lc, a1: P / 2, yb0: yp, inicioPat: { B: yp - tp, cheio: pt.cheio }, elems: e2, h });
        contorno = [[X(xa), -P / 2], [X(W / 2), -P / 2], [X(W / 2), P / 2], [X(-W / 2), P / 2], [X(-W / 2), P / 2 - Lc], [X(xa), P / 2 - Lc]];
      } else {   /* U: patamar na largura toda; o resto dele (fora da faixa do 1º lance) é uma caixa à parte */
        pat = { x0: -W / 2, x1: W / 2, z0: P / 2 - pp, z1: P / 2, topo: yp };
        degraus.push({ poly: rect(pat), topo: yp, pat: true });
        const r0 = [X(-W / 2), X(xa)].sort((p, q) => p - q);
        if (r0[1] - r0[0] > 0.002) extra.push({ x0: r0[0], x1: r0[1], z0: P / 2 - pp, z1: P / 2, y0: pt.cheio ? 0 : yp - tp, y1: yp });
        const d2 = n2 > 0 ? dU : 0, e2 = [], s0 = P / 2 - pp;
        for (let j = 0; j < n2; j++) { const z1 = s0 - d2 * j, z0 = z1 - d2, topo = h * (k + 1 + j); e2.push({ u0: d2 * j, u1: d2 * (j + 1), y: topo, pat: false }); const r = ret(-W / 2, -W / 2 + Lc, z0, z1, 'z', -1); degraus.push({ poly: rect(r), topo, ret: r }); }
        const b2 = [X(-W / 2), X(-W / 2 + Lc)].sort((p, q) => p - q);
        lances.push({ eixo: 'z', sent: -1, s0, a0: b2[0], a1: b2[1], yb0: yp, inicioPat: { B: yp - tp, cheio: pt.cheio }, elems: e2, h });
        const xi = W / 2 - Lc, xo = -W / 2 + Lc, z2e = s0 - n2 * dU;
        contorno = [[X(W / 2), z1s], [X(W / 2), P / 2], [X(-W / 2), P / 2], [X(-W / 2), z2e], [X(xo), z2e], [X(xo), P / 2 - pp], [X(xi), P / 2 - pp], [X(xi), z1s]];   /* [282ª] pegada real (lance mais curto termina antes) */
      }
    }
    /* pilares sob o patamar (só com vão livre): fileiras paralelas a X, encostadas nas bordas do patamar */
    const pilares = [];
    /* [282ª] "colocar no patamar nenhum pilar ou a quantidade que se selecionar, podendo posicioná-los e definir a sua seção transversal, altura
       (podendo ir até o chão ou não)": lista própria (escadaPatamar.pilaresL) — u = ao longo do patamar a partir da borda por onde se chega,
       x = na largura a partir da borda esquerda de quem sobe (+X); sem lista, vale a distribuição antiga (pilares por fileira). */
    if (!pt.cheio && pat && Array.isArray(pt.pilaresL)) {
      const y1 = yp - tp;
      pt.pilaresL.forEach((it) => { if (it.on === false) return; const b = Math.max(0.03, +it.b || 0.2), d = Math.max(0.03, +it.d || 0.2), y0 = it.ateChao === false ? Math.max(0, y1 - Math.max(0.02, +it.alt || 1)) : 0; if (y1 - y0 < 0.02) return; pilares.push({ x: pat.x1 - (+it.x || 0), z: pat.z0 + (+it.u || 0), b, d, y1, y0, circ: it.forma === 'circ', id: it.id }); });
    } else if (!pt.cheio && pt.pilares.qtd > 0 && pat) {
      const pl = pt.pilares, b = Math.min(pl.b, pat.x1 - pat.x0), dd = Math.min(pl.d, pat.z1 - pat.z0), y1 = yp - tp;
      const zs = pl.fileiras === 2 ? [pat.z0 + dd / 2, pat.z1 - dd / 2] : [(pat.z0 + pat.z1) / 2];
      const xs = []; for (let i = 0; i < pl.qtd; i++) xs.push(pl.qtd === 1 ? (pat.x0 + pat.x1) / 2 : pat.x0 + b / 2 + (pat.x1 - pat.x0 - b) * i / (pl.qtd - 1));
      if (y1 > 0.02) zs.forEach((z) => xs.forEach((x) => pilares.push({ x, z, b, d: dd, y1 })));
    }
    return { pt, lances, extra, patamar: pat, degraus, pilares, contorno, h, n, H };
  },
  /** Degraus (polígonos com o topo) de qualquer escada "especial": curva em leque ou com patamar. */
  degrausGerais(obj) { const L = this.layoutPatamar(obj); return L ? L.degraus : this.degrausCurva(obj); },
  /** Perfil lateral (u, y) de um lance: degraus em cima; embaixo conforme o modo. u cresce no sentido da subida a partir de s0. */
  perfilLance(L, modo, t, tp, reb, vert, quina, topo) {   /* [358ª] topo: intradorso até a quina do degrau de cima */   /* [297ª] vert: espessura medida na vertical (senão, na perpendicular da laje inclinada); [306ª] quina: intradorso liso sem o corte no chão */
    const E = L.elems; if (!E.length) return null;
    const top = [[E[0].u0, L.yb0]];
    E.forEach((e) => { const y = e.y - (e.pat ? 0 : reb); top.push([e.u0, y], [e.u1, y]); });
    const uS = E[0].u0, uE = E[E.length - 1].u1, h = L.h, bot = [];
    if (modo === 'plissado') {
      /* offset da linha dos degraus para dentro: pisada → t abaixo; espelho → t para a frente (laje dobrada de espessura constante) */
      let prevY = L.inicioPat ? (L.inicioPat.cheio ? 0 : L.inicioPat.B) : L.yb0 - t;
      const pts = []; if (L.inicioPat) pts.push([uS, prevY]);
      E.forEach((e, i) => {
        const d = e.u1 - e.u0, tt = Math.min(t, d * 0.9);
        const off = e.cheio ? 0 : tt, yb = e.cheio ? 0 : e.y - (e.pat ? tp : t), u = e.u0 + (e.cheio ? 0 : off);
        if (!(i === 0 && L.inicioPat && e.u0 === uS && off === 0)) pts.push([u, prevY]);
        pts.push([u, yb]); prevY = yb;
        if (e.cheio) { /* o bloco do patamar vai até o espelho seguinte + t */ }
      });
      pts.push([uE, prevY]);
      pts.forEach((p) => { p[1] = Math.max(0, p[1]); });
      for (let i = pts.length - 1; i >= 0; i--) bot.push(pts[i]);
    } else {
      /* intradorso (laje inclinada) ou maciço — função por trechos: s1 = fundo do lance antes do patamar, s2 = depois; B = fundo do patamar */
      const iP = E.findIndex((e) => e.pat), pe = iP >= 0 ? E[iP] : null;
      const linha = (grupo) => {
        if (!grupo.length) return null; const e0 = grupo[0], d = e0.u1 - e0.u0, y0 = e0.y - h, k = h / Math.max(1e-6, d), c = vert ? t : t * Math.sqrt(d * d + h * h) / Math.max(1e-6, d);
        return (u) => y0 + (u - e0.u0) * k - c;
      };
      const g1 = iP >= 0 ? E.slice(0, iP) : E.slice(), g2 = iP >= 0 ? E.slice(iP + 1) : [];
      const s1 = linha(g1), s2 = linha(g2), BIG = 1e9;
      let B = null, cheio = false, pU0 = null, pU1 = null;
      if (pe) { B = pe.y - tp; cheio = !!pe.cheio; pU0 = pe.u0; pU1 = pe.u1; }
      else if (L.inicioPat) { B = L.inicioPat.B; cheio = L.inicioPat.cheio; }
      const f1 = (u) => (s1 ? s1(u) : -BIG), f2 = (u) => (s2 ? s2(u) : -BIG);
      let fun;
      if (modo === 'macico') fun = (u) => (pe && !cheio && u >= pU0 - 1e-9 && u <= pU1 + 1e-9 ? B : 0);
      else if (pe) fun = (u) => (cheio ? (u < pU0 ? f1(u) : u > pU1 ? f2(u) : 0) : Math.max(Math.min(s1 ? f1(u) : B, B), f2(u)));
      else if (L.inicioPat) fun = (u) => (cheio ? (s1 ? s1(u) : 0) : Math.max(B, s1 ? s1(u) : -BIG));
      else fun = (u) => f1(u);
      /* trechos contínuos (descontinuidades só nas bordas do patamar cheio/maciço) */
      const trechos = pe && (cheio || modo === 'macico') ? [[uS, pU0], [pU0, pU1], [pU1, uE]] : [[uS, uE]];
      const lin = [s1, s2].filter(Boolean), cands = (a, b) => {
        const us = [a, b], fs = lin.map((f) => [f(0), f(1) - f(0)]).concat(B != null ? [[B, 0]] : []).concat([[0, 0]]);
        for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) { const dm = fs[i][1] - fs[j][1]; if (Math.abs(dm) < 1e-12) continue; const u = (fs[j][0] - fs[i][0]) / dm; if (u > a + 1e-9 && u < b - 1e-9) us.push(u); }
        return us.sort((p, q) => p - q);
      };
      const ptsB = [];
      trechos.forEach(([a, b]) => {
        if (b - a < 1e-9) return; const eps = 1e-7, us = cands(a, b);
        /* [306ª] "Deve ser possível definir se o intradorso liso da escada vai até o final na parte de baixo, terminando na quina da face mais externa do
           degrau mais abaixo. Atualmente a parte lisa embaixo dos degraus (intradorso liso) é cortada no plano do chão." — com `quina`, a laje inclinada
           continua até o plano do 1º espelho (a face da frente do degrau mais baixo desce até encontrar o fundo liso); sem, o fundo para no chão. */
        const piso0 = quina && modo === 'intradorso' ? -1e9 : 0;
        us.forEach((u, i) => { const uu = i === 0 ? u + eps : i === us.length - 1 ? u - eps : u; ptsB.push([u, Math.max(piso0, modo === 'macico' ? fun((a + b) / 2) : fun(uu))]); });
      });
      for (let i = ptsB.length - 1; i >= 0; i--) bot.push(ptsB[i]);
    }
    /* [358ª] "assim como tem a opção 'Intradorso liso até a quina do degrau mais baixo (sem cortar no chão)', deve ter uma opção para a um
       intredorso até o degrau de cima." — com `topo`, o fundo liso do último trecho (sem patamar no fim) segue subindo além do último degrau até
       encontrar o plano da pisada dele: a escada termina em cima numa quina (a ponta que encosta na laje de cima), sem o corte vertical. */
    if (topo && modo === 'intradorso' && E.length && !E[E.length - 1].pat) {
      const gr = (() => { const iP = E.findIndex((e) => e.pat); return iP >= 0 ? E.slice(iP + 1) : E.slice(); })();
      if (gr.length) { const e0 = gr[0], d = e0.u1 - e0.u0, k = h / Math.max(1e-6, d), c = vert ? t : t * Math.sqrt(d * d + h * h) / Math.max(1e-6, d), yT = top[top.length - 1][1], y0 = e0.y - h;
        const uT = e0.u0 + (yT + c - y0) / Math.max(1e-6, k); if (uT > uE + 1e-6) top.push([uT, yT]); }
    }
    /* o fundo no início não pode ficar acima da base do 1º espelho (lance que começa num patamar): o perfil começa nele */
    if (bot.length && Math.abs(bot[bot.length - 1][0] - uS) < 1e-6 && bot[bot.length - 1][1] > top[0][1]) top[0] = bot.pop();
    /* polígono: topo (ida) + fundo (volta); sem pontos repetidos */
    const poly = [];
    top.concat(bot).forEach((p) => { const q = poly[poly.length - 1]; if (!q || Math.abs(q[0] - p[0]) > 1e-6 || Math.abs(q[1] - p[1]) > 1e-6) poly.push(p); });
    const f = poly[0], l = poly[poly.length - 1]; if (poly.length > 1 && Math.abs(f[0] - l[0]) < 1e-6 && Math.abs(f[1] - l[1]) < 1e-6) poly.pop();
    /* remove pontos colineares do meio (vertical/horizontal repetidos) */
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[(i - 1 + poly.length) % poly.length], b = poly[i], c = poly[(i + 1) % poly.length];
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cr) < 1e-10 && ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) > 0) continue;
      out.push(b);
    }
    return out;
  },
  /** Escada reta sem patamar como um lance só (para intradorso/plissado). */
  lanceReto(obj) {
    const P = Math.max(0.05, obj.profundidade || 3.0), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2.0), n = Math.max(1, Math.round(obj.escadaDegraus) || 11), W = Math.max(0.05, obj.largura || 1.3), d = P / n, h = H / n, elems = [];
    for (let i = 0; i < n; i++) elems.push({ u0: d * i, u1: d * (i + 1), y: h * (i + 1), pat: false });
    return { eixo: 'z', sent: 1, s0: -P / 2, a0: -W / 2, a1: W / 2, yb0: 0, elems, h };
  },
  /** Bocel nos degraus retos de uma escada com patamar (a placa avança sobre o espelho no sentido de quem sobe). */
  boceisPatamar(obj, L) {
    const m = this.MODELOS[this.modeloDe(obj)], B = this.bocelDe(obj); if (!B) return [];   /* [297ª] */
    const b = B, esc = (L.pt.virada === 'reto' ? (obj.largura || m.largura) : this.lanceDe(obj)) / B.larguraRef, out = [];
    L.degraus.forEach((dg) => {
      const q = dg.ret; if (!q) return; const y1 = dg.topo, y0 = y1 - b.esp, D = b.dir * esc, Eq = b.esq * esc, A = b.avanco;
      if (q.eixo === 'z' && q.sent > 0) out.push(this._ajBocel(obj, { x0: q.x0 + D, x1: q.x1 - Eq, z0: q.z0 - A, z1: q.z1, y0, y1 }, 'x', 1, 'z0', [q.x0, q.x1]));   /* [298ª] medidas/posição do bocel */
      else if (q.eixo === 'z') out.push(this._ajBocel(obj, { x0: q.x0 + Eq, x1: q.x1 - D, z0: q.z0, z1: q.z1 + A, y0, y1 }, 'x', -1, 'z1', [q.x0, q.x1]));
      else if (q.sent < 0) out.push(this._ajBocel(obj, { x0: q.x0, x1: q.x1 + A, z0: q.z0 + D, z1: q.z1 - Eq, y0, y1 }, 'z', 1, 'x1', [q.z0, q.z1]));
      else out.push(this._ajBocel(obj, { x0: q.x0 - A, x1: q.x1, z0: q.z0 + Eq, z1: q.z1 - D, y0, y1 }, 'z', -1, 'x0', [q.z0, q.z1]));
    });
    return out;
  },
});
/* [282ª] "No campo 'Curva de 90°', ao selecionar 'Vira à direita' ou 'Vira à esquerda' e, no campo 'Parte de baixo', selecionar 'Intradorso liso',
 * a parte de baixo da escada não está ficando lisa, porém está ficando zigue-zague dos degraus." — na curva, o intradorso agora é uma superfície
 * contínua: cada ponto da pegada tem um "índice de degrau" σ (lance 1: ao longo de z; leque: pelo ângulo em volta do canto de dentro; lance 2: ao
 * longo de x) e o fundo fica em y = h·σ − c (c = espessura medida na perpendicular da laje). Nos lances é a laje inclinada; no leque, uma
 * helicoide (cada raio horizontal, subindo com o ângulo) que encontra as lajes dos lances sem degrau. Cada degrau é um sólido com o topo plano e
 * o fundo nessa superfície (as arestas comuns têm a mesma altura dos dois lados, sem frestas). O Plissado continua escalonado. */
Object.assign(EscadaModelos, {
  solidosCurvaIntradorso(obj, esp, reb, THREE) {
    const lado = this.curvaDe(obj); if (!lado) return [];
    const W = Math.max(0.05, obj.largura || 1.3), P = Math.max(0.05, obj.profundidade || 3.0), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2.0);
    const n = Math.max(1, Math.round(obj.escadaDegraus) || 11), Lc = this.lanceDe(obj), k = Math.max(1, Math.min(n, Math.round(obj.escadaDegrausCurva) || 3));
    const len1 = Math.max(0, P - Lc), len2 = Math.max(0, W - Lc), r = n - k;
    let n1 = len1 + len2 > 1e-6 ? Math.round(r * len1 / (len1 + len2)) : 0; if (len1 < 1e-6) n1 = 0; let n2 = r - n1; if (len2 < 1e-6) { n1 = r; n2 = 0; }
    const h = H / n, sx = lado === 'direita' ? 1 : -1, xa = W / 2 - Lc, xb = W / 2, cx = xa, cz = P / 2 - Lc;
    const d1 = n1 > 0 ? len1 / n1 : 0, d2 = n2 > 0 ? len2 / n2 : 0, dm = (n1 + n2) > 0 ? (len1 + len2) / (n1 + n2) : (Math.PI / 4 * Lc) / k;
    const c = this.espVertical(obj) ? esp : esp * Math.sqrt(dm * dm + h * h) / Math.max(1e-6, dm), yb = (sg) => (this.intradorsoQuina(obj) ? h * sg - c : Math.max(0, h * sg - c));   /* [297ª] vertical ou perpendicular */   /* [306ª] até a quina do 1º degrau (sem o corte no chão) */
    const ponto = (t) => { const co = Math.cos(t), si = Math.sin(t), tx = co > 1e-9 ? Lc / co : Infinity, tz = si > 1e-9 ? Lc / si : Infinity, tt = Math.min(tx, tz); return [cx + co * tt, cz + si * tt]; };
    const out = [];
    const solido = (laço, triFundo, yTop) => {   /* laço: [[x, z, yFundo]…] (contorno, com o canto do leque duplicado); triFundo: [[x,y,z]×3…] */
      const pos = [], up = [], down = [], lados = [];
      const topo2 = []; laço.forEach(([x, z]) => { const q = topo2[topo2.length - 1]; if (!q || Math.hypot(q[0] - x, q[1] - z) > 1e-7) topo2.push([x, z]); }); if (topo2.length > 2 && Math.hypot(topo2[0][0] - topo2[topo2.length - 1][0], topo2[0][1] - topo2[topo2.length - 1][1]) < 1e-7) topo2.pop();
      const tris = THREE.ShapeUtils.triangulateShape(topo2.map(([x, z]) => new THREE.Vector2(x, z)), []);
      tris.forEach(([a, b, d]) => up.push([topo2[a][0], yTop, topo2[a][1]], [topo2[b][0], yTop, topo2[b][1]], [topo2[d][0], yTop, topo2[d][1]]));
      triFundo.forEach((t) => down.push(t[0], t[1], t[2]));
      for (let i = 0; i < laço.length; i++) { const A = laço[i], B = laço[(i + 1) % laço.length]; if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 1e-7) continue; lados.push([A[0], A[2], A[1]], [B[0], B[2], B[1]], [B[0], yTop, B[1]], [A[0], A[2], A[1]], [B[0], yTop, B[1]], [A[0], yTop, A[1]]); }
      let gx = 0, gz = 0; topo2.forEach(([x, z]) => { gx += x; gz += z; }); gx /= topo2.length; gz /= topo2.length;
      const empurra = (lst, quer) => { for (let i = 0; i < lst.length; i += 3) { let a = lst[i], b = lst[i + 1], d = lst[i + 2]; a = [a[0] * sx, a[1], a[2]]; b = [b[0] * sx, b[1], b[2]]; d = [d[0] * sx, d[1], d[2]];
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const nn = Math.hypot(nx, ny, nz); if (nn < 1e-12) continue; let ok;
        /* [283ª] "tiras transparentes" no intradorso liso da curva: o helicoide do leque tem, junto do canto de dentro, triângulos VERTICAIS
           (o eixo do leque é uma reta vertical); a orientação deles pelo sinal de ny era arbitrária e metade sumia (culling) vista de baixo.
           Esses triângulos do fundo entram com as duas faces (uma de cada lado; não se sobrepõem porque só uma aparece de cada lado). */
        if (quer === 'down' && Math.abs(ny) < 0.08 * nn) { finos.push(pos.length / 3); pos.push(...a, ...b, ...d, ...a, ...d, ...b); continue; }
        if (quer === 'down') { const sg2 = ny < 0 ? 1 : -1; mD[0] += nx * sg2 / nn; mD[1] += ny * sg2 / nn; mD[2] += nz * sg2 / nn; }
        if (quer === 'up') ok = ny > 0; else if (quer === 'down') ok = ny < 0; else { const mx = (a[0] + b[0] + d[0]) / 3 - gx * sx, mz = (a[2] + b[2] + d[2]) / 3 - gz; ok = nx * mx + nz * mz > 0; }
        if (ok) pos.push(...a, ...b, ...d); else pos.push(...a, ...d, ...b); } };
      const finos = [], mD = [0, 0, 0];
      empurra(up, 'up'); empurra(down, 'down'); empurra(lados, 'lado');
      if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      /* os triângulos verticais do eixo do leque recebem a normal média do fundo (sombreado contínuo, sem listras claras) */
      const ml = Math.hypot(mD[0], mD[1], mD[2]); if (finos.length && ml > 1e-9) { const nA = g.attributes.normal; finos.forEach((v0) => { for (let q = 0; q < 6; q++) nA.setXYZ(v0 + q, mD[0] / ml, mD[1] / ml, mD[2] / ml); }); nA.needsUpdate = true; }
      out.push(g);
    };
    let ind = 0;
    const retangulo = (x0, x1, z0, z1, sgF) => {   /* sgF(x, z) → σ */
      const L = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, z, yb(sgF(x, z))]), t = L.map(([x, z, y]) => [x, y, z]);
      solido(L, [[t[0], t[1], t[2]], [t[0], t[2], t[3]]], h * (ind + 1) - reb); ind++;
    };
    for (let i = 0; i < n1; i++) retangulo(xa, xb, -P / 2 + d1 * i, -P / 2 + d1 * (i + 1), (x, z) => (z + P / 2) / d1);
    for (let j = 0; j < k; j++) {
      const t0 = (Math.PI / 2) * j / k, t1 = (Math.PI / 2) * (j + 1) / k, s0 = n1 + j, s1 = n1 + j + 1, m = 6, ts = [];
      for (let q = 0; q <= m; q++) ts.push(t0 + (t1 - t0) * q / m); if (t0 < Math.PI / 4 - 1e-9 && t1 > Math.PI / 4 + 1e-9) ts.push(Math.PI / 4); ts.sort((a, b) => a - b);
      const sg = (t) => s0 + (t - t0) / (t1 - t0) * (s1 - s0), Q = ts.map((t) => { const [x, z] = ponto(t); return [x, z, yb(sg(t))]; });
      const laço = [[cx, cz, yb(s0)]].concat(Q).concat([[cx, cz, yb(s1)]]), fundo = [];
      for (let q = 0; q < ts.length - 1; q++) { const ya = yb(sg(ts[q])), yb2 = yb(sg(ts[q + 1])), A = Q[q], B = Q[q + 1]; fundo.push([[cx, ya, cz], [A[0], A[2], A[1]], [B[0], B[2], B[1]]], [[cx, ya, cz], [B[0], B[2], B[1]], [cx, yb2, cz]]); }
      solido(laço, fundo, h * (ind + 1) - reb); ind++;
    }
    for (let i = 0; i < n2; i++) retangulo(xa - d2 * (i + 1), xa - d2 * i, cz, P / 2, (x) => n1 + k + (xa - x) / d2);
    return out;
  },
});
window.EscadaModelos = EscadaModelos;

class EscadaMeshBuilder {
    _buildEscadaMesh(obj, perfil, baseY, wireframe, colWireframe) {
      const THREE = this.THREE;
      const largura = Math.max(0.05, obj.largura || perfil.w || 1.3);
      const profundidadeTotal = Math.max(0.05, obj.profundidade || perfil.d || 3.0);
      const alturaTotal = Math.max(0.05, obj.altura || obj.alturaEscada || perfil.h || 2.0); // própria desta escada [59ª: a Altura editada (Transformação/painel) vale; alturaEscada é só o valor inicial]
      // Degraus: se `obj.escadaDegraus` não foi configurado pelo usuário, o
      // padrão agora ESCALA com `alturaTotal` visando ~18cm por degrau (medida
      // realista de escada de verdade — ~17-19cm é o padrão de construção).
      // Pra um andar de 4m isso dá `4/0.18 ≈ 22` degraus, bem mais realista
      // que o antigo padrão fixo de 11 (que, aplicado a 4m em vez dos 2m
      // originais, resultaria em degraus de ~36cm de altura — quase o dobro do
      // realista, e beirando o limite de STEP_MAX=0.6m em view3d.js que
      // permite ao jogador "subir andando" sem pular; degraus muito mais altos
      // que isso travariam a subida). Um valor CUSTOMIZADO pelo usuário
      // (`obj.escadaDegraus`) sempre tem prioridade — nunca sobrescrito aqui.
      const degraus = Math.max(1, Math.round(obj.escadaDegraus) || 11); // padrão de fábrica = 11, o mesmo mostrado na janela de propriedades
      const stepDepth = profundidadeTotal / degraus;
      const stepHeight = alturaTotal / degraus;
      const mat = wireframe
        ? new THREE.MeshBasicMaterial({ color: colWireframe, wireframe: true })
        : new THREE.MeshLambertMaterial({ color: perfil.color });
      const rotY = objAnguloToRotY(obj.angulo); // ver objAnguloToRotY — bate com a rotação do 2D
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const meshes = [];
      const _reb = window.EscadaModelos ? window.EscadaModelos.rebaixo(obj) : 0;   // [148ª] tipo 'bocel': corpo mais baixo sob a placa ([227ª] padrão 3 mm, controlável)
      const _curva = window.EscadaModelos ? window.EscadaModelos.degrausCurva(obj) : [];
      /* [255ª] parte de baixo (maciço / intradorso liso / plissado) e patamar intermediário: cada lance vira UM sólido extrudado do perfil lateral */
      const EM = window.EscadaModelos, _baixo = EM && EM.baixoDe ? EM.baixoDe(obj) : 'macico', _esp = EM && EM.espessuraDe ? EM.espessuraDe(obj) : 0.12;
      const _lay = EM && EM.layoutPatamar ? EM.layoutPatamar(obj) : null;
      const _lances = _lay ? _lay.lances : (!_curva.length && _baixo !== 'macico' && EM && EM.lanceReto ? [EM.lanceReto(obj)] : null);
      const local = (geo) => { const m = new THREE.Mesh(geo, mat); m.position.set(obj.x, baseY, obj.y); m.rotation.y = rotY; meshes.push(m); return m; };
      if (_lances) {
        const temBocel = EM.boceis(obj).length > 0, tp = _lay ? _lay.pt.esp : _esp;
        _lances.forEach((L) => {
          const pf = EM.perfilLance(L, _baixo, _esp, tp, temBocel ? _reb : 0, EM.espVertical(obj), EM.intradorsoQuina(obj), EM.intradorsoTopo && EM.intradorsoTopo(obj)); if (!pf || pf.length < 3) return;   /* [306ª] + até a quina */
          const sh = new THREE.Shape(); pf.forEach(([u, y], i) => (i ? sh.lineTo(u, y) : sh.moveTo(u, y)));
          const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, L.a1 - L.a0), bevelEnabled: false });
          /* (u, y, w) → local: no eixo z, z = s0 + sent·u e x = a0 + w ou a1 − w; no eixo x, x = s0 + sent·u e z = a0/a1 ± w (sempre com determinante +1, faces para fora) */
          const M = new THREE.Matrix4();
          if (L.eixo === 'z') { const cw = -L.sent; M.set(0, 0, cw, cw > 0 ? L.a0 : L.a1, 0, 1, 0, 0, L.sent, 0, 0, L.s0, 0, 0, 0, 1); }
          else { const cw = L.sent; M.set(L.sent, 0, 0, L.s0, 0, 1, 0, 0, 0, 0, cw, cw > 0 ? L.a0 : L.a1, 0, 0, 0, 1); }
          geo.applyMatrix4(M); geo.computeVertexNormals(); local(geo);
        });
        if (_lay) {
          _lay.extra.forEach((q) => { const g = new THREE.BoxGeometry(q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0); g.translate((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, (q.z0 + q.z1) / 2); local(g); });
          _lay.pilares.forEach((p) => { const y0 = p.y0 || 0, hh = p.y1 - y0; const g = p.circ ? new THREE.CylinderGeometry(p.b / 2, p.b / 2, hh, 24) : new THREE.BoxGeometry(p.b, hh, p.d); if (p.circ) g.scale(1, 1, p.d / p.b); g.translate(p.x, y0 + hh / 2, p.z); local(g); });   /* [282ª] altura própria / redondo */
        }
      } else if (_curva.length && _baixo === 'intradorso' && EM.solidosCurvaIntradorso) {   /* [282ª] curva + intradorso liso: laje inclinada / helicoidal por baixo */
        const temBocel = EM.boceis(obj).length > 0;
        EM.solidosCurvaIntradorso(obj, _esp, temBocel ? _reb : 0, THREE).forEach((g) => local(g));
      } else if (_curva.length) {   /* [227ª] escada em curva de 90°: cada degrau é o polígono (reto ou em leque) extrudado da base até o topo dele */
        const temBocel = window.EscadaModelos.boceis(obj).length > 0;
        const hDeg = alturaTotal / degraus;
        _curva.forEach((d) => {
          const topo = d.topo - (temBocel ? _reb : 0);   /* [228ª] o leque também tem bocel */
          /* [255ª] em curva, intradorso/plissado viram degraus escalonados: cada degrau só com a espessura da laje por baixo (vão livre embaixo) */
          const y0 = _baixo === 'macico' ? 0 : Math.max(0, d.topo - hDeg - _esp);
          const sh = new THREE.Shape(); d.poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
          const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.005, topo - y0), bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
          const m = new THREE.Mesh(geo, mat); m.position.set(obj.x, baseY + y0, obj.y); m.rotation.y = rotY; meshes.push(m);
        });
      }
      for (let i = 0; i < (_curva.length || _lances ? 0 : degraus); i++) {
        const h = stepHeight * (i + 1) - _reb;
        const geo = new THREE.BoxGeometry(largura, h, stepDepth);
        const m = new THREE.Mesh(geo, mat);
        // Desloca cada degrau ao longo da profundidade LOCAL (eixo Z antes de
        // girar), a partir do início do lance — MESMA convenção local->mundo
        // de `_buildMesaMesh` (wx = x + lx·cos + lz·sin; wz = y - lx·sin + lz·cos).
        const lx = 0, lz = -profundidadeTotal / 2 + stepDepth * (i + 0.5);
        const wx = obj.x + lx * cos + lz * sin;
        const wz = obj.y - lx * sin + lz * cos;
        m.position.set(wx, baseY + h / 2, wz);
        m.rotation.y = rotY;
        meshes.push(m);
      }
      // [148ª rodada] bocel (tipo 'bocel'): placa clara na borda de cada pisada, avançando sobre o espelho
      const _bc = window.EscadaModelos ? window.EscadaModelos.boceis(obj) : [];
      if (_bc.length) {
        const mb = window.EscadaModelos.BOCEL;   /* [297ª] */
        const matB = wireframe ? mat : new THREE.MeshLambertMaterial({ color: new THREE.Color(mb.cor) });
        _bc.forEach((q) => {
          if (q.poly) {   /* [228ª] placa em leque */
            const sh = new THREE.Shape(); q.poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
            const g2 = new THREE.ExtrudeGeometry(sh, { depth: q.y1 - q.y0, bevelEnabled: false }); g2.rotateX(-Math.PI / 2);
            const m2 = new THREE.Mesh(g2, matB); m2.position.set(obj.x, baseY + q.y0, obj.y); m2.rotation.y = rotY; m2.userData.bocel297 = true; meshes.push(m2); return;
          }
          const geo = new THREE.BoxGeometry(q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0), m = new THREE.Mesh(geo, matB);
          const lx = (q.x0 + q.x1) / 2, lz = (q.z0 + q.z1) / 2;
          m.position.set(obj.x + lx * cos + lz * sin, baseY + (q.y0 + q.y1) / 2, obj.y - lx * sin + lz * cos); m.rotation.y = rotY; m.userData.bocel297 = true;
          meshes.push(m);
        });
      }
      /* [297ª] "Deve ser possível colocar as mesmas texturas do Piso" — degraus/patamar (em cima), laterais, embaixo e o bocel (js/objecttypes/escada-acabamentos.js) */
      if (!wireframe && window.EscadaAcabamentos) try { window.EscadaAcabamentos.aplicar(this, obj, meshes, rotY, baseY); } catch (e) { console.warn('[297ª] acabamento da escada', e); }
      meshes.forEach((m) => this._group.add(m));
      const objPos = { x: obj.x, y: baseY + alturaTotal / 2, z: obj.y };
      const objPick = { id: obj.id, type: 'object', pos: objPos, center: objPos, radius: Math.max(largura, profundidadeTotal) * 0.6, ref: obj, obb: { half: { x: largura / 2, y: alturaTotal / 2, z: profundidadeTotal / 2 }, rotY, shape: 'box', segments: 14 } };
      this.pickables.push(objPick);
      meshes.forEach((m) => { m.userData.pick = objPick; this._pickMeshes.push(m); });
    }
}

/* [20/09/2026 UTC] Desenho 2D (Mapa) -- extraído de `mapview.js`
 * `Map2DRenderer._drawFormaShape`. MESMO FORMATO que os demais tipos
 * (`matchesDraw2D`/`draw2D`, substituição completa -- pedido verbatim do
 * usuário: "Relógio e escada devem ficar no mesmo 'formato' que os demais
 * objetos") -- antes este arquivo usava um hook `drawOverlay2D` aditivo só
 * seu (desenhava as linhas dos degraus e deixava o ícone comum ser
 * desenhado depois, fora daqui); agora desenha as linhas dos degraus E o
 * ícone do catálogo, os dois por conta própria, igual `relogio.js` faz com
 * o mostrador/ponteiros. `ctx` já chega transladado/rotacionado pro centro
 * local do objeto (mesma convenção 0,0=centro de sempre). */
function escadaDraw2D(renderer, ctx, obj, iconBoxPx, strokeColor, strokeW) {
  // Cor de contraste FIXA (preto ou branco translúcido, escolhida pela
  // luminância de `obj.cor`) -- nunca a mesma cor do preenchimento
  // (`strokeColor`), senão a linha do degrau fica invisível (0% de
  // contraste) quando o preenchimento é sólido.
  const degraus = Math.max(1, Math.round(obj.escadaDegraus) || 11);
  const [dr, dg, db] = _hexToRgbArr(obj.cor || '#8a92a3');
  const luminanciaFill = (0.299 * dr + 0.587 * dg + 0.114 * db) / 255;
  const corDegrau = luminanciaFill > 0.55 ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.5)';
  ctx.save();
  ctx.strokeStyle = corDegrau;
  ctx.lineWidth = Math.max(1, strokeW * 0.6);
  ctx.setLineDash([]);
  ctx.beginPath();
  const _curva2D = window.EscadaModelos ? (window.EscadaModelos.degrausGerais ? window.EscadaModelos.degrausGerais(obj) : window.EscadaModelos.degrausCurva(obj)) : [];   /* [255ª] + patamar */
  if (_curva2D.length) {   /* [227ª] escada em curva: contorno de cada degrau (retos e em leque); o canto vazio do L fica tracejado */
    const kx = iconBoxPx.w / Math.max(0.05, obj.largura || 1), kz = iconBoxPx.h / Math.max(0.05, obj.profundidade || 1);
    _curva2D.forEach((d) => d.poly.forEach(([x, z], i) => (i ? ctx.lineTo(x * kx, z * kz) : ctx.moveTo(x * kx, z * kz))) || ctx.closePath());
    ctx.stroke();
    /* [255ª] patamar: contorno mais forte, "PATAMAR" escrito e os pilares embaixo dele (tracejados — ficam sob a laje) */
    const _lp = window.EscadaModelos.layoutPatamar ? window.EscadaModelos.layoutPatamar(obj) : null;
    if (_lp && _lp.patamar) {
      const q = _lp.patamar; ctx.save(); ctx.lineWidth = Math.max(1.5, strokeW * 1.2); ctx.strokeRect(q.x0 * kx, q.z0 * kz, (q.x1 - q.x0) * kx, (q.z1 - q.z0) * kz);
      const fs = Math.max(7, Math.min(13, Math.min((q.x1 - q.x0) * kx, (q.z1 - q.z0) * kz) * 0.18)); ctx.fillStyle = corDegrau; ctx.font = fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if ((q.x1 - q.x0) * kx > fs * 5) ctx.fillText('patamar', (q.x0 + q.x1) / 2 * kx, (q.z0 + q.z1) / 2 * kz);
      ctx.setLineDash([3, 2]); ctx.lineWidth = Math.max(1, strokeW * 0.6); _lp.pilares.forEach((pp) => ctx.strokeRect((pp.x - pp.b / 2) * kx, (pp.z - pp.d / 2) * kz, pp.b * kx, pp.d * kz)); ctx.restore();
    }
    const Lc = window.EscadaModelos.lanceDe(obj), W = Math.max(0.05, obj.largura || 1), P = Math.max(0.05, obj.profundidade || 1), sx = obj.escadaCurva === 'direita' ? 1 : -1;
    const ax = sx > 0 ? -W / 2 : W / 2 - (W - Lc), vw = W - Lc, vh = P - Lc;
    void ax; void vw; void vh;   /* [228ª] o canto vazio não é mais desenhado: o preenchimento do objeto já sai em "L" (EscadaModelos.contornoL) */
    ctx.beginPath();
  } else
  for (let i = 1; i < degraus; i++) {
    const ly = -iconBoxPx.h / 2 + (iconBoxPx.h / degraus) * i;
    ctx.moveTo(-iconBoxPx.w / 2, ly);
    ctx.lineTo(iconBoxPx.w / 2, ly);
  }
  ctx.stroke();
  // [148ª rodada] bocel: faixa clara avançando 4 cm sobre cada linha de degrau (mesma geometria do 3D, em escala)
  const _bc = window.EscadaModelos ? window.EscadaModelos.boceis(obj) : [];
  if (_bc.length) {
    const kx = iconBoxPx.w / Math.max(0.05, obj.largura || 1), kz = iconBoxPx.h / Math.max(0.05, obj.profundidade || 1);
    ctx.fillStyle = window.EscadaModelos.BOCEL.cor;   /* [297ª] */ ctx.strokeStyle = corDegrau; ctx.lineWidth = Math.max(0.6, strokeW * 0.4);
    _bc.forEach((q) => { ctx.beginPath(); if (q.poly) { q.poly.forEach(([x, z], i) => (i ? ctx.lineTo(x * kx, z * kz) : ctx.moveTo(x * kx, z * kz))); ctx.closePath(); } else ctx.rect(q.x0 * kx, q.z0 * kz, (q.x1 - q.x0) * kx, Math.max(1, (q.z1 - q.z0) * kz)); ctx.fill(); ctx.stroke(); });
  }
  ctx.restore();
  // Ícone do catálogo por cima -- mesmo trecho que `_drawFormaShape` fazia
  // pra QUALQUER `obj.tipo` sem tratamento especial (ver `_getIconImage`
  // em mapview.js); replicado aqui pra escada ficar auto-suficiente, igual
  // os demais tipos que usam `draw2D`.
  const img = renderer._getIconBitmap ? renderer._getIconBitmap(obj.tipo) : renderer._getIconImage(obj.tipo);   /* [290ª] bitmap fixo + teto de tamanho */
  if (img && !obj.escadaSeta2D && (img.getContext || (img.complete && img.naturalWidth))) {   /* [295ª] com a seta de subida, o ícone sai (a seta é a representação) */
    const iconSize = Math.min(Math.min(iconBoxPx.w, iconBoxPx.h) * 0.6, renderer._iconTamMax2D ? renderer._iconTamMax2D() : 160);
    ctx.drawImage(img, -iconSize / 2, -iconSize / 2, iconSize, iconSize);
  }
  if (obj.escadaSeta2D) escadaSetaSobe2D(ctx, obj, iconBoxPx, strokeW, luminanciaFill);   /* [295ª] seta de subida (opcional) */
}

/* [295ª rodada, 27/10/2026] Pedido (verbatim): "No mapa 2D, a representação dos objetos Escada devem ter uma seta indicando para onde sobe, assim
 * como o objeto rampa. Isto deve ser opcional (está representação alternativa), podendo ser ativado/desativado nas propriedades."
 * Convenção de desenho técnico de escadas em planta: linha de percurso pelo meio dos degraus, com um círculo no 1º degrau e a seta no último
 * ("SOBE"). O percurso passa pelo centro de cada degrau em ordem de altura — acompanha a curva em leque e os lances em L/U (cruzando o patamar). */
function escadaPercurso2D(obj) {
  const EM = window.EscadaModelos, W = Math.max(0.05, obj.largura || 1), P = Math.max(0.05, obj.profundidade || 1);
  const ds = EM ? (EM.degrausGerais ? EM.degrausGerais(obj) : EM.degrausCurva(obj)) : [];
  if (!ds || !ds.length) { const n = Math.max(1, Math.round(obj.escadaDegraus) || 11), p = P / n; return [[0, -P / 2 + p / 2], [0, P / 2 - p * 0.35]]; }
  const cen = (poly) => { let x = 0, z = 0; poly.forEach(([a, b]) => { x += a; z += b; }); return [x / poly.length, z / poly.length]; };
  const L = EM.layoutPatamar ? EM.layoutPatamar(obj) : null, qP = L && L.patamar;
  const ehPatamar = (d) => qP && Math.abs((+d.topo || 0) - (+qP.topo || 0)) < 1e-4 && d.poly.length === 4 && Math.abs(Math.min(...d.poly.map((p) => p[0])) - qP.x0) < 1e-3 && Math.abs(Math.max(...d.poly.map((p) => p[1])) - qP.z1) < 1e-3;   /* o patamar vem na lista como um "degrau" grande */
  const pts = ds.filter((d) => !ehPatamar(d)).sort((a, b) => (+a.topo || 0) - (+b.topo || 0)).map((d) => cen(d.poly));
  if (L && L.patamar && pts.length > 2) {   /* o maior salto entre degraus vizinhos é a travessia do patamar: o percurso dobra em ângulo reto dentro dele */
    let iM = 0, dM = -1; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (d > dM) { dM = d; iM = i; } }
    const q = L.patamar, A = pts[iM], B = pts[iM + 1], A0 = pts[Math.max(0, iM - 1)], qz = (q.z0 + q.z1) / 2, qx = (q.x0 + q.x1) / 2, tol = 0.05;
    const vertical = Math.abs(A[1] - A0[1]) >= Math.abs(A[0] - A0[0]);   /* 1º lance anda em z (para baixo/cima na planta)? */
    let ins;
    if (Math.abs(A[0] - B[0]) < tol || Math.abs(A[1] - B[1]) < tol && !vertical) ins = [[vertical ? A[0] : qx, vertical ? qz : A[1]]];   /* em linha (reto) */
    else if (Math.abs(A[1] - B[1]) < tol * 4 && vertical) ins = [[A[0], qz], [B[0], qz]];   /* U: desce, atravessa o patamar e volta */
    else if (Math.abs(A[0] - B[0]) < tol * 4 && !vertical) ins = [[qx, A[1]], [qx, B[1]]];
    else ins = [vertical ? [A[0], B[1]] : [B[0], A[1]]];   /* L: canto do patamar */
    pts.splice(iM + 1, 0, ...ins);
  }
  void W; return pts;
}
function escadaSetaSobe2D(ctx, obj, box, strokeW, lumFill) {
  const pts = escadaPercurso2D(obj); if (pts.length < 2) return;
  const kx = box.w / Math.max(0.05, obj.largura || 1), kz = box.h / Math.max(0.05, obj.profundidade || 1), P = pts.map(([x, z]) => [x * kx, z * kz]);
  const cor = lumFill > 0.55 ? 'rgba(17,24,39,0.85)' : 'rgba(255,255,255,0.9)', fundo = lumFill > 0.55 ? 'rgba(255,255,255,0.7)' : 'rgba(17,24,39,0.6)';
  const mn = Math.min(box.w, box.h), lw = Math.max(1.5, Math.min(3.5, mn * 0.02, strokeW * 3)), tam = Math.max(6, Math.min(18, mn * 0.12));
  const traco = (c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  ctx.save(); ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  traco(fundo, lw + 2.5); traco(cor, lw);
  const [xa, ya] = P[0]; ctx.fillStyle = cor; ctx.strokeStyle = fundo; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(xa, ya, Math.max(2.5, tam * 0.3), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const [x1, y1] = P[P.length - 1], [x0, y0] = P[P.length - 2], ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.translate(x1, y1); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-tam, -tam * 0.55); ctx.lineTo(-tam, tam * 0.55); ctx.closePath(); ctx.fillStyle = cor; ctx.strokeStyle = fundo; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fill();
  ctx.restore();
  const fs = Math.max(7, Math.min(12, Math.min(box.w, box.h) * 0.16));
  if (Math.max(box.w, box.h) > fs * 6) {   /* "SOBE" junto do 1º degrau, sem girar com o texto de cabeça para baixo */
    ctx.save(); ctx.font = 'bold ' + fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const [xb, yb] = P[1], dx = xb - xa, dy = yb - ya, d = Math.hypot(dx, dy) || 1, ox = -dy / d * (fs * 1.1), oy = dx / d * (fs * 1.1);
    ctx.lineWidth = 3; ctx.strokeStyle = fundo; ctx.fillStyle = cor; ctx.strokeText('SOBE', xa + ox, ya + oy); ctx.fillText('SOBE', xa + ox, ya + oy); ctx.restore();
  }
}

window.ObjectTypes.register('escada', {
  matchesMesh3D(obj, perfil) { return obj.tipo === 'escada' && perfil.shape === 'box'; },
  buildMesh3D(engine, obj, perfil, baseY, wireframe, colWireframe) {
    EscadaMeshBuilder.prototype._buildEscadaMesh.call(engine, obj, perfil, baseY, wireframe, colWireframe);
  },
  matchesDraw2D(obj) { return obj.tipo === 'escada'; },
  draw2D: escadaDraw2D,
  panelHtml: (obj) => escadaPainelHtml(obj),
  wirePanel: (panel, obj, ctx, salvar) => escadaWirePainel(panel, obj, ctx, salvar),
});

/* [255ª] Painel "Parte de baixo e patamar" (gancho genérico panelHtml/wirePanel do ObjectTypes — aparece nas propriedades da escada, 2D e 3D). */
function escadaPainelHtml(obj) {
  const EM = window.EscadaModelos; if (!EM || !obj) return '';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cm = (m) => Math.round(m * 1000) / 10;
  const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + esc(tit) + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
  const sel = (rot, id, ops, v, tit, ex) => '<label class="map-panel-field" title="' + esc(tit) + '"><span>' + rot + '</span><select id="' + id + '"' + (ex || '') + '>' + ops.map(([k, r, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + (t ? ' title="' + esc(t) + '"' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
  const bx = EM.baixoDe(obj), pt = EM.patamarDe(obj), L = pt ? EM.layoutPatamar(obj) : null;
  let h = '<div class="map-panel-section"><div class="map-panel-section-title">🪜 Parte de baixo e patamar</div>'
    + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Representação alternativa no mapa 2D: linha de percurso pelo meio dos degraus, com um círculo no 1º degrau e a seta apontando para onde a escada sobe (como na rampa)."><input type="checkbox" id="obj-esc-seta"' + (obj.escadaSeta2D ? ' checked' : '') + '> Seta de subida no 2D</label>'   /* [295ª] */
    + sel('Parte de baixo', 'obj-esc-baixo', Object.keys(EM.BAIXOS).map((k) => [k, EM.BAIXOS[k].rot, EM.BAIXOS[k].tit]), bx, 'Maciço: preenchido até o chão (fechada até o piso). Intradorso liso: rampa lisa por baixo (monolítica, laje inclinada, placa de fundo). Plissado: zigue-zague dos degraus por baixo (cascata, escalonado, passo a passo). Na escada em curva (leque), intradorso e plissado ficam escalonados.')
    + campo('Espessura da laje (cm)', 'obj-esc-esp', cm(EM.espessuraDe(obj)), ' min="3" max="60" step="0.5"' + (bx === 'macico' ? ' disabled' : ''), 'Espessura da laje por baixo dos degraus (no intradorso liso, medida como escolhido abaixo; no plissado, a mesma em pisadas e espelhos). Usual: 8 a 15 cm.')
    /* [297ª] "no campo 'Espessura da laje', deve ser possível definir a medida ou perpendicular ao intradorso liso (inclinação da escada) ou vertical (perpendicular em relação ao chão)" */
    /* [306ª] intradorso liso: cortado no chão (padrão) ou até a quina da face da frente do degrau mais baixo */
    + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (bx === 'intradorso' ? '' : ';opacity:.55') + '" title="Ligado: o fundo liso (laje inclinada) continua até o plano da face da frente do degrau mais baixo, e essa face desce até encontrar o fundo — a escada termina numa quina, sem o trecho reto no chão. Abaixo do plano do chão ele só aparece com o chão escavado ou a escada elevada. Desligado (padrão): o fundo é cortado no plano do chão."><input type="checkbox" id="obj-esc-quina" style="width:auto"' + (EM.intradorsoQuina(obj) ? ' checked' : '') + (bx === 'intradorso' ? '' : ' disabled') + '><span>Intradorso liso até a quina do degrau mais baixo (sem cortar no chão)</span></label>'
    + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (bx === 'intradorso' ? '' : ';opacity:.55') + '" title="[358ª] Ligado: o fundo liso continua subindo além do último degrau até o plano da pisada dele — a escada termina em cima numa quina (a ponta que encosta na laje de cima), sem o corte vertical embaixo do último degrau. Vale para o trecho que termina num degrau (não num patamar)."><input type="checkbox" id="obj-esc-topo358" style="width:auto"' + (EM.intradorsoTopo(obj) ? ' checked' : '') + (bx === 'intradorso' ? '' : ' disabled') + '><span>Intradorso liso até a quina do degrau de cima</span></label>'
    + sel('Medida da espessura', 'obj-esc-esp-modo', [['perpendicular', 'Perpendicular ao intradorso (inclinação da escada)'], ['vertical', 'Vertical (perpendicular ao chão)']], EM.espVertical(obj) ? 'vertical' : 'perpendicular', 'Perpendicular: a espessura é a da laje inclinada, medida em ângulo reto com o fundo liso. Vertical: medida no prumo, do canto do degrau até o fundo (a laje fica mais fina na perpendicular).', bx === 'intradorso' ? '' : ' disabled')
    + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Patamar entre dois lances (descanso). NBR 9050: obrigatório a cada 3,20 m de desnível e em mudança de direção; comprimento mínimo igual à largura da escada (≥ 1,20 m). Com patamar, a curva em leque fica desligada."><input type="checkbox" id="obj-esc-pat" style="width:auto"' + (pt ? ' checked' : '') + '><span>Patamar entre lances</span></label>';
  if (pt) {
    const vir = pt.virada === 'reto' ? 'reto' : pt.virada + '-' + pt.lado, pl = pt.pilares;
    h += sel('Formato', 'obj-esc-pat-vir', [['reto', 'Reto (patamar no meio do lance)'], ['L-direita', 'Em L, vira à direita de quem sobe'], ['L-esquerda', 'Em L, vira à esquerda de quem sobe'], ['U-direita', 'Em U (volta), vira à direita'], ['U-esquerda', 'Em U (volta), vira à esquerda']], vir, 'Reto: 1º lance, patamar e 2º lance em linha. L: o 2º lance sai para o lado. U: o 2º lance volta ao lado do 1º. A pegada (Largura × Profundidade) é ajustada para manter a pisada dos degraus.')
      + campo('Degraus até o patamar', 'obj-esc-pat-apos', pt.apos, ' min="1" max="' + pt.n + '" step="1"', 'Quantos espelhos o 1º lance sobe (o último chega no patamar); o 2º lance sobe o resto.')
      + campo('Profundidade do patamar (cm)', 'obj-esc-pat-prof', cm(L && L.patamar ? (pt.virada === 'L' || pt.virada === 'U' ? L.patamar.z1 - L.patamar.z0 : L.patamar.z1 - L.patamar.z0) : pt.prof), ' min="30" max="1000" step="1"', 'Comprimento do patamar no sentido de quem sobe (NBR 9050: no mínimo a largura da escada e 1,20 m). A largura do patamar acompanha a escada (no U, a largura toda dos dois lances).')
      + (pt.virada !== 'reto' ? campo('Largura de cada lance (cm)', 'obj-esc-pat-lance', cm(EM.lanceDe(obj)), ' min="30" max="600" step="1"', 'Faixa onde se pisa em cada lance (no L, também a largura do patamar).') : '')
      + sel('Embaixo do patamar', 'obj-esc-pat-cheio', [['vao', 'Vão livre (laje)'], ['cheio', 'Preenchido até o chão']], pt.cheio ? 'cheio' : 'vao', 'Preenchido: um bloco maciço do chão até o patamar. Vão livre: só a laje do patamar (com ou sem pilares).')
      + campo('Espessura do patamar (cm)', 'obj-esc-pat-esp', cm(pt.esp), ' min="3" max="60" step="0.5"' + (pt.cheio ? ' disabled' : ''), 'Espessura da laje do patamar.')
      + (!pt.cheio && window.Itens282 && L && L.patamar ? window.Itens282.secao(escadaCfgPilares(obj, L)) : (pt.cheio ? '<div style="font-size:11px;opacity:.7">Patamar preenchido até o chão: sem pilares.</div>' : ''));   /* [282ª] pilares um a um (posição, seção, altura) */
    void pl;
  }
  /* medidas dos degraus (conferência com a NBR 9050: espelho 16–18 cm, piso 28–32 cm, 63 ≤ p + 2e ≤ 65 cm) */
  try {
    const n = Math.max(1, Math.round(obj.escadaDegraus) || 11), H = Math.max(0.05, obj.altura || obj.alturaEscada || 2), e = H / n;
    let p = Math.max(0.05, obj.profundidade || 3) / n;
    if (L) { const r = L.degraus.find((d) => d.ret); if (r) p = r.ret.eixo === 'z' ? r.ret.z1 - r.ret.z0 : r.ret.x1 - r.ret.x0; }
    const bl = p + 2 * e, ok = e >= 0.159 && e <= 0.181 && p >= 0.279 && p <= 0.321 && bl >= 0.629 && bl <= 0.651;
    h += '<div style="font-size:11px;opacity:.8;margin-top:3px">Espelho ' + cm(e).toFixed(1).replace('.', ',') + ' cm · piso ' + cm(p).toFixed(1).replace('.', ',') + ' cm · p + 2e = ' + cm(bl).toFixed(1).replace('.', ',') + ' cm ' + (ok ? '✓ dentro da NBR 9050' : '(NBR 9050: espelho 16–18, piso 28–32, p + 2e 63–65 cm)') + '</div>';
  } catch (e) { /* ignora */ }
  h += '</div>';
  if (window.EscadaAcabamentos) h += window.EscadaAcabamentos.painelHtml(obj);   /* [297ª] texturas como as do Piso */
  return h;
}
/* [282ª] lista de pilares do patamar (Itens282): u = ao longo do patamar (da borda por onde se chega), x = na largura (da borda esquerda de quem
   sobe); sem lista gravada, mostra os pilares da distribuição antiga já convertidos. */
function escadaPilaresAtuais(obj, L) {
  const pt = L.pt, q = L.patamar; if (Array.isArray(pt.pilaresL)) return pt.pilaresL;
  return (L.pilares || []).map((p, i) => ({ id: 'ep' + i, nome: 'Pilar ' + (i + 1), on: true, u: +(p.z - q.z0).toFixed(4), x: +(q.x1 - p.x).toFixed(4), b: p.b, d: p.d, ateChao: true, alt: 1, forma: 'ret' }));
}
function escadaCfgPilares(obj, L) {
  const q = L.patamar, Wp = q.x1 - q.x0, Dp = q.z1 - q.z0, IT = window.Itens282, r4 = (v) => +(+v).toFixed(4);
  return { id: 'esc282-pil', pref: 'escpl', titulo: '🏛️ Pilares sob o patamar', rotNovo: 'Pilar', lista: escadaPilaresAtuais(obj, L), dica: 'Nenhum (patamar apoiado nos lances) ou quantos quiser. Posição pelo centro do pilar: ao longo = a partir da borda por onde se chega ao patamar; na largura = a partir da borda esquerda de quem sobe.',
    campos: [{ f: 'u', rot: 'Ao longo (cm)', minV: 0 }, { f: 'x', rot: 'Na largura (cm, da esquerda)' }, { f: 'b', rot: 'Seção — largura (cm)', minV: 0.03 }, { f: 'd', rot: 'Seção — profundidade (cm)', minV: 0.03 },
      { f: 'forma', rot: 'Seção', tipo: 'sel', ops: [['ret', 'Retangular'], ['circ', 'Redonda (Ø = largura)']] }, { f: 'ateChao', rot: 'Vai até o chão', tipo: 'chk', tit: 'Desmarcado: o pilar desce só a Altura abaixo da laje do patamar' }, { f: 'alt', rot: 'Altura (cm)', minV: 0.02, se: (it) => it.ateChao === false }],
    snaps: [{ rot: '⇤', tit: 'Borda esquerda', f: 'x', v: (it) => r4((+it.b || 0.2) / 2) }, { rot: '◎', tit: 'Centro da largura', f: 'x', v: () => r4(Wp / 2) }, { rot: '⇥', tit: 'Borda direita', f: 'x', v: (it) => r4(Wp - (+it.b || 0.2) / 2) },
      { rot: '⤒', tit: 'Borda de chegada', f: 'u', v: (it) => r4((+it.d || 0.2) / 2) }, { rot: '↕', tit: 'Meio do patamar', f: 'u', v: () => r4(Dp / 2) }, { rot: '⤓', tit: 'Borda do fundo', f: 'u', v: (it) => r4(Dp - (+it.d || 0.2) / 2) }],
    novo: (lst) => { const u = lst[lst.length - 1] || { u: 0.1, x: 0.1, b: 0.2, d: 0.2, ateChao: true, alt: 1, forma: 'ret' }; return Object.assign({}, u, { id: IT.uid('ep'), nome: 'Pilar ' + (lst.length + 1), on: true, x: r4(Math.min(Wp - (+u.b || 0.2) / 2, (+u.x || 0) + 0.5)) }); } };
}
function escadaWirePainel(panel, obj, ctx, salvar) {
  const EM = window.EscadaModelos; if (!EM || !panel) return;
  const q = (id) => panel.querySelector('#' + id);
  const num = (el) => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
  const reabrir = () => setTimeout(() => {
    if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop;
    Promise.resolve(ctx._openObjectPanel(vivo(), ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
  }, 0);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  /* pisada atual (para manter o tamanho dos degraus quando a pegada muda) */
  const pisada = (o) => { const L = EM.layoutPatamar(o); if (L) { const r = L.degraus.find((d) => d.ret); if (r) return r.ret.eixo === 'z' ? r.ret.z1 - r.ret.z0 : r.ret.x1 - r.ret.x0; } return Math.max(0.05, o.profundidade || 3) / Math.max(1, Math.round(o.escadaDegraus) || 11); };
  /* pegada (largura × profundidade) que mantém a pisada d para o patamar pt */
  const pegada = (o, cfg, d, Lc) => {
    const n = Math.max(2, Math.round(o.escadaDegraus) || 11), k = Math.max(1, Math.min(n, Math.round(cfg.apos))), pp = cfg.prof;
    if (cfg.virada === 'L') { const p2 = Math.max(pp, Lc); return { largura: r3(Lc + (n - k) * d), profundidade: r3((k - 1) * d + p2), escadaLance: r3(Lc), patProf: p2 }; }
    if (cfg.virada === 'U') { const poco = Math.max(0, (o.largura || 2 * Lc) - 2 * EM.lanceDe(o)); return { largura: r3(2 * Lc + (cfg._poco != null ? cfg._poco : poco)), profundidade: r3(Math.max(k - 1, n - k) * d + pp), escadaLance: r3(Lc), patProf: pp }; }
    return { largura: r3(Lc), profundidade: r3((n - 1) * d + pp), patProf: pp };
  };
  const gravarPatamar = (mud, reab) => {
    const o = vivo(), atual = Object.assign({}, o.escadaPatamar || {}), novo = Object.assign({}, atual, mud);
    const d = pisada(o), pt0 = EM.patamarDe(o), Lc0 = pt0 && pt0.virada !== 'reto' ? EM.lanceDe(o) : (o.largura || 1.3);
    const Lc = mud._lance != null ? mud._lance : Lc0; delete novo._lance;
    /* [282ª] no U, mudar "Degraus até o patamar" mantém a pegada (as pisadas se ajustam) — antes a profundidade mudava "do nada" */
    const apenasAposU = 'apos' in mud && pt0 && pt0.virada === 'U' && !('virada' in mud) && !('prof' in mud) && !('_lance' in mud) && !('ativo' in mud);
    const geo = !apenasAposU && ('virada' in mud || 'apos' in mud || 'prof' in mud || '_lance' in mud || 'ativo' in mud);
    const patch = { escadaPatamar: novo };
    if (geo && novo.ativo) {
      const ptN = EM.patamarDe(Object.assign({}, o, { escadaPatamar: novo }));
      const cfg = { virada: ptN.virada, apos: ptN.apos, prof: ptN.prof };
      if (ptN.virada === 'U' && pt0 && pt0.virada !== 'U') cfg._poco = 0.1;
      if (ptN.virada === 'U' && !('apos' in mud) && pt0 && pt0.virada !== 'U') { cfg.apos = Math.ceil(ptN.n / 2); novo.apos = cfg.apos; }
      const pg = pegada(o, cfg, d, Lc); novo.prof = pg.patProf; patch.largura = pg.largura; patch.profundidade = pg.profundidade; if (pg.escadaLance) patch.escadaLance = pg.escadaLance;
      if (o.escadaCurva) patch.escadaCurva = '';
    } else if (geo && !novo.ativo && pt0) {   /* desligou: volta a ser um lance reto com a mesma pisada */
      const n = Math.max(1, Math.round(o.escadaDegraus) || 11); patch.profundidade = r3(n * d); patch.largura = r3(Lc0);
    }
    salvar(patch); if (reab) reabrir();
  };
  q('obj-esc-seta')?.addEventListener('change', (e) => { salvar({ escadaSeta2D: !!e.target.checked }); });   /* [295ª] seta de subida no 2D */
  q('obj-esc-baixo')?.addEventListener('change', (e) => { salvar({ escadaBaixo: e.target.value }); reabrir(); });
  q('obj-esc-esp')?.addEventListener('change', (e) => { const v = num(e.target); if (v != null) salvar({ escadaEspessura: Math.max(0.03, Math.min(0.6, v / 100)) }); });
  q('obj-esc-quina')?.addEventListener('change', (e) => salvar({ escadaIntradorsoQuina: !!e.target.checked }));   /* [306ª] */
  q('obj-esc-topo358')?.addEventListener('change', (e) => salvar({ escadaIntradorsoTopo: !!e.target.checked }));   /* [358ª] */
  q('obj-esc-esp-modo')?.addEventListener('change', (e) => salvar({ escadaEspessuraModo: e.target.value === 'vertical' ? 'vertical' : 'perpendicular' }));   /* [297ª] */
  if (window.EscadaAcabamentos) { window.EscadaAcabamentos.ligarPainel(panel, obj, ctx, salvar); window.EscadaAcabamentos.ligarGuias(panel, obj, ctx); }   /* [297ª] texturas e guias visuais */
  q('obj-esc-pat')?.addEventListener('change', (e) => {
    const o = vivo(), on = e.target.checked, n = Math.max(2, Math.round(o.escadaDegraus) || 11);
    if (on) gravarPatamar({ ativo: true, virada: (o.escadaPatamar && o.escadaPatamar.virada) || 'reto', apos: (o.escadaPatamar && o.escadaPatamar.apos) || Math.round(n / 2), prof: (o.escadaPatamar && o.escadaPatamar.prof) || Math.max(1.2, Math.min(3, o.largura || 1.3)) }, true);
    else gravarPatamar({ ativo: false }, true);
  });
  q('obj-esc-pat-vir')?.addEventListener('change', (e) => { const [v, lado] = e.target.value.split('-'); gravarPatamar({ virada: v, lado: lado || 'direita' }, true); });
  q('obj-esc-pat-apos')?.addEventListener('change', (e) => { const v = num(e.target); if (v != null) gravarPatamar({ apos: Math.round(v) }, true); });
  q('obj-esc-pat-prof')?.addEventListener('change', (e) => { const v = num(e.target); if (v != null && v > 0) gravarPatamar({ prof: Math.max(0.3, v / 100) }, true); });
  q('obj-esc-pat-lance')?.addEventListener('change', (e) => { const v = num(e.target); if (v != null && v > 0) gravarPatamar({ _lance: Math.max(0.3, v / 100) }, true); });
  q('obj-esc-pat-cheio')?.addEventListener('change', (e) => gravarPatamar({ cheio: e.target.value === 'cheio' }, true));
  q('obj-esc-pat-esp')?.addEventListener('change', (e) => { const v = num(e.target); if (v != null) gravarPatamar({ esp: Math.max(0.03, Math.min(0.6, v / 100)) }); });
  const pil = (k, conv) => (e) => { const v = num(e.target); if (v == null) return; const o = vivo(); gravarPatamar({ pilares: Object.assign({}, (o.escadaPatamar && o.escadaPatamar.pilares) || {}, { [k]: conv(v) }) }); };
  { const L0 = EM.layoutPatamar(vivo()); if (L0 && L0.patamar && window.Itens282) { const cfg = escadaCfgPilares(vivo(), L0); cfg.gravar = (lista) => { const o = vivo(); salvar({ escadaPatamar: Object.assign({}, o.escadaPatamar || {}, { pilaresL: lista }) }); }; cfg.redesenhar = reabrir; window.Itens282.ligar(panel, cfg); } }   /* [282ª] */
  q('obj-esc-pil-qtd')?.addEventListener('change', pil('qtd', (v) => Math.max(0, Math.min(8, Math.round(v)))));
  q('obj-esc-pil-fil')?.addEventListener('change', pil('fileiras', (v) => (v >= 2 ? 2 : 1)));
  q('obj-esc-pil-b')?.addEventListener('change', pil('b', (v) => Math.max(0.05, Math.min(1.5, v / 100))));
  q('obj-esc-pil-d')?.addEventListener('change', pil('d', (v) => Math.max(0.05, Math.min(1.5, v / 100))));
}
