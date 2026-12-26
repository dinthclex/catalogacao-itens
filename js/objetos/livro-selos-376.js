/* =====================================================================================================================
 * js/objetos/livro-selos-376.js — [376ª] O LIVRO DOS SETE SELOS COMO OBJETO: um rolo da época, amarrado e selado sete vezes.
 *
 * Pedido: "O livro deve ser um rolo com 7 selos de acordo com o que era feito na época."
 *
 * CAUSA: o livro selado só existia dentro da cena do Apocalipse, preso a um atril; não dava para pôr o rolo em outra mesa.
 *
 * O que é: rolo de 26 cm de altura (a medida mais comum dos rolos antigos), fechado por sete cordões; em cada nó, um bocado de argila (documentos de
 * papiro) ou de cera vermelha (testamento romano, selado por sete testemunhas) marcado com o anel de quem selou, um desenho diferente em cada um.
 * Escrito por dentro e por fora (Apocalipse 5:1), em grego, com letras maiúsculas e sem espaço entre as palavras. O E quebra um selo por vez: as duas
 * metades e o cordão ficam na mesa. Depois do sétimo, o rolo se desenrola; o cilindro afina conforme a folha sai.
 * Os sete desenhos dos anéis são escolha do aplicativo: o texto bíblico não os descreve. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const B = window.Biblico375; if (!B) return; const { cl, sv, PI, SOM, aviso } = B; const L = 0.26, R0 = 0.026, R1 = 0.0225, ABRE = 0.62;
  const uncial = (s) => s.replace(/ /g, '').replace(/Σ/g, 'Ϲ').replace(/Ω/g, 'ω').replace(/Ξ/g, 'Ξ');
  const FORA = uncial('ΚΑΙ ΕΙΔΟΝ ΕΠΙ ΤΗΝ ΔΕΞΙΑΝ ΤΟΥ ΚΑΘΗΜΕΝΟΥ ΕΠΙ ΤΟΥ ΘΡΟΝΟΥ ΒΙΒΛΙΟΝ ΓΕΓΡΑΜΜΕΝΟΝ ΕΣΩΘΕΝ ΚΑΙ ΟΠΙΣΘΕΝ ΚΑΤΕΣΦΡΑΓΙΣΜΕΝΟΝ ΣΦΡΑΓΙΣΙΝ ΕΠΤΑ ');
  const DENTRO = uncial('ΑΞΙΟΣ ΕΙ ΛΑΒΕΙΝ ΤΟ ΒΙΒΛΙΟΝ ΚΑΙ ΑΝΟΙΞΑΙ ΤΑΣ ΣΦΡΑΓΙΔΑΣ ΑΥΤΟΥ ΟΤΙ ΕΣΦΑΓΗΣ ΚΑΙ ΗΓΟΡΑΣΑΣ ΤΩ ΘΕΩ ΕΝ ΤΩ ΑΙΜΑΤΙ ΣΟΥ ΕΚ ΠΑΣΗΣ ΦΥΛΗΣ ΚΑΙ ΓΛΩΣΣΗΣ ΚΑΙ ΛΑΟΥ ΚΑΙ ΕΘΝΟΥΣ ΚΑΙ ΟΤΑΝ ΗΝΟΙΞΕΝ ΤΗΝ ΣΦΡΑΓΙΔΑ ΤΗΝ ΕΒΔΟΜΗΝ ΕΓΕΝΕΤΟ ΣΙΓΗ ΕΝ ΤΩ ΟΥΡΑΝΩ ΩΣ ΗΜΙΩΡΙΟΝ ');
  const SELOS = [['6:1-2', 'O cavalo branco: o arco, a coroa, “vencendo, e para vencer”.'], ['6:3-4', 'O cavalo vermelho: a paz tirada da terra e a grande espada.'], ['6:5-6', 'O cavalo preto: a balança; uma medida de trigo por um denário.'], ['6:7-8', 'O cavalo amarelo: a Morte, e a sepultura seguia com ele.'], ['6:9-11', 'As almas dos mártires debaixo do altar.'], ['6:12-17', 'O grande terremoto, o sol negro, a lua como sangue.'], ['8:1-5', 'Silêncio no céu por quase meia hora.']];
  function papel(g, w, h, pap) {
    g.fillStyle = pap ? '#d3b47c' : '#e9dabb'; g.fillRect(0, 0, w, h); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    if (pap) { for (let y = 0; y < h; y += 2 + r() * 5) { g.fillStyle = (r() < 0.5 ? 'rgba(92,60,22,' : 'rgba(250,228,176,') + (0.05 + r() * 0.12) + ')'; g.fillRect(0, y, w, 1 + r() * 3); } for (let x = 0; x < w; x += 10 + r() * 22) { g.fillStyle = 'rgba(96,64,26,' + (0.04 + r() * 0.07) + ')'; g.fillRect(x, 0, 1 + r() * 2, h); } }
    else for (let i = 0; i < 1200; i++) { g.fillStyle = 'rgba(120,86,44,' + r() * 0.12 + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
  }
  function colunas(g, w, h, n, tx, f, cor) {   /* colunas estreitas, sem espaço entre palavras, como nos rolos */
    const cw = w / n; g.fillStyle = cor; g.font = f + 'px "Times New Roman", Georgia, serif'; g.textAlign = 'left'; let k = 0; for (let c = 0; c < n; c++) for (let y = h * 0.12; y < h * 0.9; y += f * 1.32) { let x = c * cw + cw * 0.09; const fim = (c + 1) * cw - cw * 0.09; for (;;) { const ch = tx[k % tx.length], q = g.measureText(ch).width + f * 0.06; if (x + q > fim) break; g.fillText(ch, x, y); x += q; k++; } }
  }
  /* desenho gravado de cada anel, em relevo baixo sobre a massa */
  const ANEIS = [
    (E, n, c) => { E.toro(n, 0.0034, 0.0006, c, [0, 0, 0], { r: [PI / 2, 0, 0], cl: 'liso', st: 4, seg: 12 }); },                                                    /* círculo */
    (E, n, c) => { for (const r of [0.6, -0.6]) E.cx(n, 0.0085, 0.0011, 0.0012, c, [0, 0, 0], { r: [0, r, 0], cl: 'liso' }); },                                     /* X */
    (E, n, c) => { E.cx(n, 0.0012, 0.0011, 0.0085, c, [0, 0, 0], { cl: 'liso' }); for (const s of [-1, 1]) for (const z of [-0.0022, 0.0004]) E.cx(n, 0.0042, 0.0011, 0.001, c, [s * 0.0019, 0, z], { r: [0, s * 0.6, 0], cl: 'liso' }); },   /* palma */
    (E, n, c) => { for (let i = 0; i < 6; i++) E.cx(n, 0.0044, 0.0011, 0.001, c, [Math.cos(i * PI / 3) * 0.0022, 0, Math.sin(i * PI / 3) * 0.0022], { r: [0, -i * PI / 3, 0], cl: 'liso' }); },   /* estrela */
    (E, n, c) => { E.esf(n, 0.002, c, [0, 0, 0], { s: [2, 0.4, 1], cl: 'liso', seg: 8 }); E.cx(n, 0.0026, 0.0011, 0.0026, c, [0.0042, 0, 0], { r: [0, PI / 4, 0], cl: 'liso' }); },                 /* peixe */
    (E, n, c) => { E.cx(n, 0.0011, 0.0011, 0.008, c, [0, 0, 0], { cl: 'liso' }); E.toro(n, 0.0026, 0.0005, c, [0, 0, 0.0014], { r: [PI / 2, 0, 0], arco: PI, cl: 'liso', st: 4, seg: 10 }); },       /* âncora */
    (E, n, c) => { for (let i = 0; i < 7; i++) E.esf(n, 0.001, c, [i ? Math.cos(i * PI / 3) * 0.003 : 0, 0, i ? Math.sin(i * PI / 3) * 0.003 : 0], { cl: 'liso', seg: 6 }); }];                         /* cacho */
  function modeloDe(pap) {
    const COR = pap ? 0x7a5a42 : 0x9c1a1c, RISCO = pap ? 0x5d4230 : 0x6e0f12, FIO = pap ? 0x9a8355 : 0x7a1f1f;
    return { rotulo: 'Rolo dos sete selos — ' + (pap ? 'papiro, cordões de linho e selos de argila' : 'pergaminho e selos de cera vermelha'), w: 0.68, d: 0.42, h: 0.068, alcance: 3, ref: ['Apocalipse 5:1-10', 'Apocalipse 6:1-17', 'Apocalipse 8:1-5'], refDe: (o) => { const n = B.dados(o).selos | 0; return n < 1 ? 'Apocalipse 5:1-10' : 'Apocalipse ' + SELOS[n - 1][0]; },
      nota: 'Escrito por dentro e por fora (5:1). ' + (pap ? 'Documentos de papiro eram enrolados, amarrados com linho e fechados com argila marcada pelo anel.' : 'O testamento romano levava o selo de sete testemunhas; cera e pergaminho eram usados em documentos.') + ' O desenho de cada anel é escolha do aplicativo.',
      monta(E, g, S) {
        const T = E.T, ZR = -0.07, id = pap ? 'p' : 'g';
        const mF = B.textura(T, 'selos376-fora' + id, 512, 1024, (c, w, h) => { papel(c, w, h, pap); c.save(); c.translate(w, 0); c.rotate(PI / 2); colunas(c, h, w, 3, FORA, 25, 'rgba(58,32,12,.72)'); c.restore(); }, { dupla: true });
        const mD = B.textura(T, 'selos376-dentro' + id, 2048, 860, (c, w, h) => { papel(c, w, h, pap); colunas(c, w, h, 6, DENTRO, 27, '#3a200c'); }, { dupla: true });
        const mP = B.textura(T, 'selos376-ponta' + id, 128, 128, (c, w) => { c.fillStyle = pap ? '#b8955a' : '#dccaa0'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(70,42,14,.8)'; c.lineWidth = 1.5; c.beginPath(); for (let a = 0; a < 50; a += 0.12) { const r = 6 + a * 1.14; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.stroke(); });
        const cilindro = () => { const n = E.no(g, 0, R0, ZR), q = E.no(n, 0, 0, 0), C = new T.CylinderGeometry(1, 1, L, 28, 1, true); C.rotateX(PI / 2); E.malha(q, C, mF); [-1, 1].forEach((s) => { const d = new T.CircleGeometry(1, 28); if (s < 0) d.rotateY(PI); E.malha(q, d, mP, [0, 0, s * L / 2]); }); return [n, q]; };
        const [r1, q1] = cilindro(), [r2, q2] = cilindro();
        /* folha que sai: a largura e a parte visível do texto crescem juntas (o texto não estica) */
        const N = 14, G = new T.PlaneGeometry(1, L, N, 1); G.rotateX(-PI / 2); const fo = E.malha(g, G, mD, [0, 0, ZR]), Pp = G.attributes.position, Uv = G.attributes.uv; let feito = -1; fo.frustumCulled = false; fo.visible = false;
        const folha = (u, r) => { if (Math.abs(u - feito) < 1e-5) return; feito = u; for (let j = 0; j < 2; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, x = (i / N - 0.5) * u, d = u / 2 - Math.abs(x); Pp.setXYZ(k, x, 0.0012 + (d < 0.02 ? r * 0.5 * Math.pow(1 - d / 0.02, 2) : 0), j ? L / 2 : -L / 2); Uv.setX(k, 0.5 + x / ABRE); } Pp.needsUpdate = Uv.needsUpdate = true; G.computeVertexNormals(); };
        folha(0.002, R0); const sl = []; for (let i = 0; i < 7; i++) {
          const z = (i - 3) * 0.033, fio = E.no(g, 0, R0, ZR + z), a = E.no(g, 0, 0, 0), b = E.no(g, 0, 0, 0); E.toro(fio, R0 + 0.0009, 0.0011, FIO, [0, 0, 0], { seg: 26, st: 5 }); 
          const metade = (n, s) => { const P = [new T.Vector2(0, -0.0085 * (1 + 0.05 * Math.sin(i * 3)))]; for (let j = 0; j <= 11; j++) { const an = -PI / 2 + s * j / 11 * PI, r = 0.0092 * (1 + 0.045 * Math.sin(j * 1.9 + i * 2)); P.push(new T.Vector2(Math.cos(an) * r, Math.sin(an) * r)); } if (s < 0) P.reverse(); const sh = new T.Shape(P), H = new T.ExtrudeGeometry(sh, { depth: 0.0036, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1 }); H.rotateX(-PI / 2); H.deleteAttribute('uv'); H.clearGroups(); E.add(n, H, COR, { cl: pap ? 'fosco' : 'liso' }); };
          metade(a, 1); metade(b, -1); const m = E.no(a, 0, 0.0051, 0); ANEIS[i](E, m, RISCO); sl.push([fio, a, b, z, (i - 3) * 0.09, m]);
        }
        const topo = R0 * 2 + 0.0012;
        E.anim((t, dt, S2) => {
          sl.forEach(([fio, a, b, z, xm, m], i) => { const k = S2.v('q' + i, 0.9), s = sv(k), y = topo + 0.05 * Math.sin(PI * s); a.position.set(s * (xm + 0.012), y * (1 - s) + 0.05 * Math.sin(PI * s) * s, (ZR + z) * (1 - s) + 0.15 * s); b.position.set(s * (xm - 0.014), a.position.y, a.position.z + s * 0.006); a.rotation.set(0, s * (0.5 + i * 0.3), 0); b.rotation.set(0, -s * (0.4 + i * 0.2), 0);
            fio.position.set(s * xm, R0 * (1 - s) + 0.0012 * s + 0.03 * Math.sin(PI * s), (ZR + z) * (1 - s) + 0.155 * s); fio.rotation.x = s * PI / 2; fio.scale.set(1, 1 - 0.18 * s, 1); void m; });
          const ab = S2.v('aberto', 3.2), u = sv(ab) * ABRE, r = R0 + (R1 - R0) * sv(ab), jun = cl(u / 0.05, 0, 1), rr = r * (1 - 0.18 * jun); r1.position.set(-u / 2, rr, ZR); r2.position.set(u / 2, rr, ZR); q1.scale.set(rr, rr, 1); q2.scale.set(rr, rr, 1); q1.rotation.z = u / 2 / rr; q2.rotation.z = -u / 2 / rr; r1.visible = u > 1e-4; fo.visible = u > 0.002; if (fo.visible) folha(u, rr);
        });
      },
      acoes: (o, S) => { const n = S.alvo('selos') | 0; return [n < 7 ? ['quebrar o ' + (n + 1) + 'º selo', () => { S.ir('q' + n, 1); S.ir('selos', n + 1); SOM.quebra(); aviso((n + 1) + 'º selo (Apocalipse ' + SELOS[n][0] + '). ' + SELOS[n][1], 6000); if (n === 6) setTimeout(() => { S.ir('aberto', 1); if (SOM.papel) SOM.papel(); }, 1000); }] : ['enrolar e selar de novo', () => { S.ir('aberto', 0); setTimeout(() => { for (let i = 0; i < 7; i++) S.ir('q' + i, 0); S.ir('selos', 0); }, 3300); }]]; } };
  }
  (function vai(n) { const OC = window.ObjCategorias; if (!OC || !OC.CATEGORIAS.some((c) => c.id === 'biblicos')) { if (n < 300) setTimeout(() => vai(n + 1), 300); return; } B.registrar('livro-selos376', { rotulo: 'Rolo dos sete selos', icone: '📜', cat: 'biblicos', padrao: 'papiro', mao: true }, { papiro: modeloDe(true), pergaminho: modeloDe(false) }); })(0);
})();
