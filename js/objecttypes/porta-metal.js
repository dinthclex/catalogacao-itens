/* js/objecttypes/porta-metal.js — [174ª rodada, 06/10/2026] PORTAS DE METAL AMARELAS (window.MetalDoors), medidas das fotos do usuário.
 *
 * Pedido: "3 novos objetos: 2 portas e um banco de praça. Enviei-te as imagens e aqui estão as medidas de referência" (Instituto de Física).
 * São TIPOS DE PORTA (Porta › Tipo, no 2D e no 3D) — continuam sendo portas de verdade: presas na parede (cortam o vão), abrem e fecham com
 * clique / scripts (anguloAbertura) e aparecem no 2D. Escolher o tipo preenche largura e altura com as medidas do conjunto (batente incluso).
 *
 *   metal_amarela_2f  — 2 folhas de 85,5 cm (contorno 6 cm; 4 vidros de 71,5 × 24 cm em cada folha; chapa embaixo), espessura 3,5 cm,
 *                       batente (armadura) de 3,9 cm, bandeira com 2 vidros de 76,5 × 37,5 cm. Vão total 178,8 × 265,4 cm.
 *   metal_amarela_1f  — folha maior de 81,2 cm (chapa de 69 cm embaixo; vidros de 68 cm de largura: 55, 16 e 48 cm de altura; contorno 6 cm)
 *                       + folha menor de 34 cm (vidros de 22 cm, contorno 4 cm), batente de 4 cm, bandeira com 2 vidros. Vão 123,2 × 274 cm.
 * A folha PRINCIPAL (com a maçaneta) fica do lado da dobradiça escolhida em "Abertura" e anima como qualquer porta (engine3d
 * _updateDoorAnimations). A outra folha fica presa pelo ferrolho de baixo — "Abrir as duas folhas" (porta.ambasFolhas) faz ela abrir junto.
 * [175ª] Medidas CORRIGIDAS pelo usuário (folhas de 2,10 m, barras 8 cm / 6 cm, baguetes 2 cm / 1 cm, bandeira da 1f 63 cm com vidros 77 e 26 × 51 cm,
 * largura total da 1f = 123 cm → 1,23 × 2,73 m). Ver os comentários em MODELOS.
 *
 * Malha low-poly: cada folha = 1 malha de metal (caixas mescladas numa geometria só) + os vidros (o mesmo vidro do resto do app,
 * Engine3D._buildGlassPane) + maçaneta/dobradiças; o batente/bandeira = 1 malha mesclada + vidros. Sem textura.
 */
(function () {
  'use strict';
  const AMARELO = '#f2c318';
  /* [175ª] CORREÇÃO das medidas pelo usuário: "altura das folhas: 2,10 m na porta de 2 folhas e 2,10 m na outra também; as demais medidas
   * são as diferenças"; "barras entre os vidros (2cm + 4cm + 2cm = 8cm) para a de 1 folha maior e outra folha menor; (1cm + 4cm + 1cm = 6cm)
   * para a de 2 folhas do mesmo tamanho; as larguras para ambas é a largura das folhas (o que sobra das medidas)".
   * Modelo: cada vidro tem um BAGUETE (filete) em volta, de 2 cm (1f) ou 1 cm (2f), que fica por cima do metal; as medidas de vidro são as
   * VISÍVEIS (entre baguetes). Barra entre vidros = baguete + 4 cm de metal + baguete. Montante = contorno + baguete. Topo = contorno + baguete.
   * A chapa de baixo é o que sobra: folha − vidros − barras − topo.
   *   1f: contorno 6 cm (folha maior) e 4 cm (folha menor); vidros 55/16/48 (de baixo p/ cima) nas DUAS folhas → chapa = 2,10 − 1,19 − 0,16 − 0,08 = 0,67;
   *       largura do vidro = folha − 2×contorno − 2×baguete → 81,2 − 12 − 4 = 65,2 cm e 34 − 8 − 4 = 22 cm (= os 22 cm medidos antes).
   *   2f: contorno 6 cm; 4 vidros de 24 cm → chapa = 2,10 − 0,96 − 0,18 − 0,07 = 0,89; vidro = 85,5 − 12 − 2 = 71,5 cm (= o medido). */
  function linhasFolha(alturaFolha, vidros, barra, topo) {
    const soma = vidros.reduce((a, v) => a + v, 0) + barra * (vidros.length - 1) + topo, L = [['p', +(alturaFolha - soma).toFixed(4)]];
    vidros.forEach((v, i) => { L.push(['v', v]); if (i < vidros.length - 1) L.push(['b', barra]); });
    L.push(['b', topo]); return L;
  }
  const folha = (w, contorno, bead, linhas, principal) => ({ w, vidroW: +(w - 2 * contorno - 2 * bead).toFixed(4), bead, linhas, principal: !!principal });
  const LINHAS_2F = linhasFolha(2.10, [0.24, 0.24, 0.24, 0.24], 0.01 + 0.04 + 0.01, 0.06 + 0.01);
  const LINHAS_1F = linhasFolha(2.10, [0.55, 0.16, 0.48], 0.02 + 0.04 + 0.02, 0.06 + 0.02);
  const MODELOS = {
    metal_amarela_2f: { label: 'Metal amarela — 2 folhas de 85,5 cm com bandeira (178,8 × 265,4 cm)', batente: 0.039, esp: 0.035, alturaFolha: 2.10, travessa: 0.06,
      folhas: [folha(0.855, 0.06, 0.01, LINHAS_2F, true), folha(0.855, 0.06, 0.01, LINHAS_2F)],
      bandeira: { h: 0.455, bead: 0.01, vidros: [[0.765, 0.375], [0.765, 0.375]], pivotante: true } },   /* [220ª] os 2 janelões da bandeira abrem girando no eixo horizontal do centro */
    /* [175ª] bandeira da 1f pelo usuário: altura "4cm + 2cm + 51cm (vidro) + 2cm + 4cm" (travessa, baguete, vidro, baguete, batente) e largura
     * "4+2+77(vidro)+2+4+2+26(vidro)+2+4 = 123cm" (batente, baguete, vidro da folha maior, baguete, montante, baguete, vidro da menor, baguete, batente).
     * Total: 1,23 × (2,10 + 0,63) = 1,23 × 2,73 m. */
    metal_amarela_1f: { label: 'Metal amarela — folha 81,2 cm + folha 34 cm com bandeira (123 × 273 cm)', batente: 0.04, esp: 0.035, alturaFolha: 2.10, travessa: 0.04,
      folhas: [folha(0.812, 0.06, 0.02, LINHAS_1F, true), folha(0.34, 0.04, 0.02, LINHAS_1F)],
      bandeira: { h: 0.55, bead: 0.02, vidroH: 0.51, colunas: [0.77, 0.26], montante: 0.04 } },
  };
  Object.keys(MODELOS).forEach((k) => { const m = MODELOS[k]; m.W = m.bandeira.colunas ? +(2 * m.batente + m.bandeira.colunas.reduce((a, c) => a + c + 2 * m.bandeira.bead, 0) + m.bandeira.montante * (m.bandeira.colunas.length - 1)).toFixed(4) : m.folhas.reduce((a, f) => a + f.w, 0) + 2 * m.batente; m.H = m.alturaFolha + m.travessa + m.bandeira.h + m.batente; });
  const ehMetal = (el) => !!(el && MODELOS[el.tipo]);

  /** Mescla caixas [{w,h,d,x,y,z}] numa BufferGeometry só (uma malha = uma chamada de desenho). */
  function mesclar(T, caixas) {
    const pos = [], nor = [], uv = [], idx = []; let base = 0;
    caixas.forEach((c) => {
      if (!(c.w > 0 && c.h > 0 && c.d > 0)) return;
      const g = new T.BoxGeometry(c.w, c.h, c.d); g.translate(c.x || 0, c.y || 0, c.z || 0);
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, I = g.index.array;
      for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
      for (let i = 0; i < U.length; i++) uv.push(U[i]);
      for (let i = 0; i < I.length; i++) idx.push(I[i] + base);
      base += P.length / 3; g.dispose();
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeBoundingSphere(); return geo;
  }

  /** Folha (grupo com origem no CENTRO da folha): metal mesclado + vidros + dobradiças (+ maçaneta/fechadura na principal, ferrolho na outra).
   *  `lado` = +1 se a dobradiça fica no +x local da folha, −1 se no −x. */
  function construirFolha(engine, f, H, esp, lado, matMetal, matCromo, wf, cw, semPostigo) {
    const T = engine.THREE, g = new T.Group(), W = f.w, montante = (W - f.vidroW) / 2, cx = [];
    // montantes (laterais) na altura toda
    cx.push({ w: montante, h: H, d: esp, x: -W / 2 + montante / 2, y: 0, z: 0 }, { w: montante, h: H, d: esp, x: W / 2 - montante / 2, y: 0, z: 0 });
    let y = -H / 2; const vidros = [];
    f.linhas.forEach(([t, h]) => {
      const yc = y + h / 2;
      if (t === 'b') cx.push({ w: f.vidroW, h, d: esp, x: 0, y: yc, z: 0 });
      else if (t === 'v') { if (semPostigo) cx.push({ w: f.vidroW, h, d: esp * 0.45, x: 0, y: yc, z: 0 }); else vidros.push({ w: f.vidroW, h, y: yc }); }   /* [223ª] postigo desligado: chapa no lugar do vidro */
      else {
        // chapa: travessa de baixo (contorno) + chapa recuada + moldura interna (o retângulo estampado das fotos)
        const rodape = Math.min(0.06, h * 0.3), hp = h - rodape, ycp = y + rodape + hp / 2, ins = 0.025, fio = 0.012;
        cx.push({ w: f.vidroW, h: rodape, d: esp, x: 0, y: y + rodape / 2, z: 0 });
        cx.push({ w: f.vidroW, h: hp, d: esp * 0.45, x: 0, y: ycp, z: 0 });
        [-1, 1].forEach((s) => {
          const zf = s * (esp * 0.225 + 0.002);
          cx.push({ w: f.vidroW - 2 * ins, h: fio, d: 0.004, x: 0, y: ycp + hp / 2 - ins - fio / 2, z: zf }, { w: f.vidroW - 2 * ins, h: fio, d: 0.004, x: 0, y: ycp - hp / 2 + ins + fio / 2, z: zf });
          cx.push({ w: fio, h: hp - 2 * ins, d: 0.004, x: -f.vidroW / 2 + ins + fio / 2, y: ycp, z: zf }, { w: fio, h: hp - 2 * ins, d: 0.004, x: f.vidroW / 2 - ins - fio / 2, y: ycp, z: zf });
        });
      }
      y += h;
    });
    // baguetes dos vidros (o "quadro duplo" das fotos) — [175ª] por FORA do vidro visível, por cima do metal (2 cm na 1f, 1 cm na 2f), nas 2 faces
    const bd = f.bead || 0.012;
    vidros.forEach((v) => [-1, 1].forEach((s) => {
      const zf = s * (esp / 2 + 0.003);
      cx.push({ w: v.w + 2 * bd, h: bd, d: 0.006, x: 0, y: v.y + v.h / 2 + bd / 2, z: zf }, { w: v.w + 2 * bd, h: bd, d: 0.006, x: 0, y: v.y - v.h / 2 - bd / 2, z: zf });
      cx.push({ w: bd, h: v.h, d: 0.006, x: -v.w / 2 - bd / 2, y: v.y, z: zf }, { w: bd, h: v.h, d: 0.006, x: v.w / 2 + bd / 2, y: v.y, z: zf });
    }));
    const metal = new T.Mesh(mesclar(T, cx), matMetal); metal.userData.parte = 'folha'; g.add(metal);
    vidros.forEach((v) => { const vm = engine._buildGlassPane ? engine._buildGlassPane(v.w - 0.004, v.h - 0.004) : new T.Mesh(new T.PlaneGeometry(v.w, v.h), new T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 })); vm.position.set(0, v.y, 0); g.add(vm); });
    // dobradiças (3) na borda da dobradiça
    const xh = lado * (W / 2 + 0.004);
    [-H / 2 + 0.25, 0, H / 2 - 0.25].forEach((yy) => { const d = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.10, 8), matCromo); d.position.set(xh, yy, 0); g.add(d); });
    let maneta = null;
    const xl = -lado * (W / 2 - montante / 2);   // borda livre
    if (f.principal) {
      // fechadura (espelho nas 2 faces) + alavanca: pivô no eixo da maçaneta, braço apontando para a dobradiça
      const yM = -H / 2 + 1.05;
      [-1, 1].forEach((s) => { const e = new T.Mesh(new T.BoxGeometry(0.03, 0.2, 0.004), matCromo); e.position.set(xl, yM - 0.04, s * (esp / 2 + 0.002)); g.add(e); });
      maneta = new T.Group(); maneta.position.set(xl, yM, 0); g.add(maneta);
      [-1, 1].forEach((s) => {
        const eixo = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.05, 8), matCromo); eixo.rotation.x = Math.PI / 2; eixo.position.z = s * (esp / 2 + 0.025); maneta.add(eixo);
        const braco = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.12, 8), matCromo); braco.rotation.z = Math.PI / 2; braco.position.set(lado * 0.06, 0, s * (esp / 2 + 0.05)); maneta.add(braco);
      });
    }
    /* [181ª] TRAVA/FERROLHO EM "L" de chão nas DUAS folhas (pedido: "um pedaço de metal em L, que entra uma parte no chão de modo que não é
     * possível abri-la"): guias fixas na face + haste vertical de Ø 12 mm com a alça dobrada em L. Descida, a ponta entra 3 cm no piso.
     * O sub-grupo `ferrolho` sobe/desce (userData.desce = deslocamento); duplo clique nele alterna (MetalDoors.duploClique). */
    const fer = new T.Group(); fer.userData.parte = 'ferrolho'; fer.userData.folha = f.principal ? 1 : 2;
    const zf = esp / 2 + 0.012, xf = xl + lado * 0.035;
    [[0.13], [0.33]].forEach(([yy]) => { const gui = new T.Mesh(new T.BoxGeometry(0.03, 0.025, 0.014), matCromo); gui.position.set(xf, -H / 2 + yy, esp / 2 + 0.007); gui.userData.parte = 'ferrolho'; g.add(gui); });
    const haste = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.36, 10), matCromo); haste.position.set(0, 0.18, 0); haste.userData.parte = 'ferrolho'; fer.add(haste);
    const alca = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.06, 10), matCromo); alca.rotation.z = Math.PI / 2; alca.position.set(lado * 0.03, 0.34, 0); alca.userData.parte = 'ferrolho'; fer.add(alca);
    const bola = new T.Mesh(new T.SphereGeometry(0.01, 8, 6), matCromo); bola.position.set(lado * 0.06, 0.34, 0); bola.userData.parte = 'ferrolho'; fer.add(bola);
    fer.userData.yCima = -H / 2 + 0.035; fer.userData.yBaixo = -H / 2 - 0.03;   /* levantada: ponta 3,5 cm acima do chão; descida: 3 cm dentro do piso */
    fer.children.slice().forEach((c) => { const k = c.clone(); k.position.z -= 2 * zf; fer.add(k); });   /* a trava aparece nas duas faces (dá para soltar dos dois lados) */
    g.children.filter((c) => c.userData.parte === 'ferrolho' && c.isMesh).forEach((c) => { const k = c.clone(); k.position.z = -c.position.z; g.add(k); });
    fer.position.set(xf, fer.userData.yCima, zf); g.add(fer);
    if (!f.principal) { const fe2 = new T.Mesh(new T.BoxGeometry(0.016, 0.16, 0.012), matCromo); fe2.position.set(xl, H / 2 - 0.1, esp / 2 + 0.008); g.add(fe2); }   /* ferrolho de cima (fixo) */
    g.userData.ferrolho = fer;
    if (wf) g.traverse((o) => { if (o.isMesh) o.material = new T.MeshBasicMaterial({ color: cw, wireframe: true }); });
    return { g, maneta };
  }

  /** Posição/rotação de uma folha aberta `phi` rad (mesma conta de Engine3D._buildDoorOrWindowMesh/_updateDoorAnimations). */
  function pose(c, ang, largura, hingeSign, phi, rotY, sw) {
    sw = sw || 1;   /* [223ª] lado para o qual a folha abre (−1 = para trás) */
    const ax = Math.cos(ang), az = Math.sin(ang), px = -Math.sin(ang) * sw, pz = Math.cos(ang) * sw;
    const hx = c.x + ax * hingeSign * (largura / 2), hz = c.z + az * hingeSign * (largura / 2);
    const v0x = -hingeSign * ax * (largura / 2), v0z = -hingeSign * az * (largura / 2), v1x = px * (largura / 2), v1z = pz * (largura / 2);
    return { x: hx + Math.cos(phi) * v0x + Math.sin(phi) * v1x, z: hz + Math.cos(phi) * v0z + Math.sin(phi) * v1z, rotY: rotY + hingeSign * phi * sw };
  }

  const MetalDoors = {
    MODELOS, ehMetal, mesclar,
    /** Medidas do conjunto (batente incluso) para preencher largura/altura ao escolher o tipo. */
    presetDe(tipo) { const m = MODELOS[tipo]; return m ? { largura: +m.W.toFixed(3), altura: +m.H.toFixed(3), colorRGB: null } : {}; },
    /** [223ª] altura do conjunto sem a bandeira (folha + batente de cima). */
    alturaSemBandeira(m) { return m.alturaFolha + m.batente; },
    /** [223ª] folhas iguais (2 folhas do mesmo tamanho) → rótulos "esquerda/direita" em vez de "maior/menor". */
    folhasIguais(tipo) { const m = MODELOS[tipo]; return !!(m && m.folhas.length === 2 && Math.abs(m.folhas[0].w - m.folhas[1].w) < 0.005); },

    /** Monta o conjunto no motor 3D (chamado pelo gancho de Engine3D.prototype._buildDoorOrWindowMesh). */
    construir(engine, el, mapData) {
      const T = engine.THREE, m = MODELOS[el.tipo], wf = engine.mode === 'wireframe', cw = 0x78c8ff;
      const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
      const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
      const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = pisoY + (el.elevacaoBase || 0) + (el.alturaPeitoril || 0);   /* [214ª] Y local da porta */
      if (el.tipo === 'metal_amarela_1f' && Math.abs((el.largura || 0) - 1.232) < 0.002 && Math.abs((el.altura || 0) - 2.74) < 0.002) { el.largura = m.W; el.altura = m.H; }   /* [175ª] medida antiga (174ª) → corrigida */
      /* [223ª] "A postigo (partes de vidro embutidas na folha) deve ser opcional, por padrão habilitado. A bandeira deve ser opcional, por padrão
         habilitada." Sem bandeira o conjunto termina no batente de cima das folhas (altura do conjunto = folha + batente). */
      const comPostigo = el.postigo !== false, comBandeira = el.bandeira !== false, mH = comBandeira ? m.H : MetalDoors.alturaSemBandeira(m);
      const W = el.largura || m.W, H = el.altura || mH, sx = W / m.W, sy = H / mH, prof = Math.max(0.06, Math.min(0.25, (parede && parede.espessura) || 0.12));
      const corHex = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : new T.Color(AMARELO).getHex();
      const matMetal = new T.MeshLambertMaterial({ color: corHex });   /* Lambert como as outras portas: o amarelo vivo das fotos não escurece na sombra */
      const matCromo = new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 });
      const ang = pos.angulo || 0, rotY = window.objAnguloToRotY ? objAnguloToRotY(ang) : -ang, ax = Math.cos(ang), az = Math.sin(ang);
      const mundo = (lx, lz) => ({ x: pos.x + lx * ax - lz * az, z: pos.y + lx * az + lz * ax });   /* local (ao longo do vão, perpendicular) → mapa */
      const hingeSign = el.abertura === 'esquerda' ? -1 : 1, swAbre = el.sentidoAbertura === 'tras' ? -1 : 1;
      // ── batente + travessa + bandeira (estático) ──
      const b = m.batente, hF = m.alturaFolha, cxs = [], Hy = (y) => y - mH / 2;   // y local a partir do chão → centro do quadro
      cxs.push({ w: b, h: mH, d: prof, x: -m.W / 2 + b / 2, y: 0, z: 0 }, { w: b, h: mH, d: prof, x: m.W / 2 - b / 2, y: 0, z: 0 }, { w: m.W - 2 * b, h: b, d: prof, x: 0, y: mH / 2 - b / 2, z: 0 });
      if (comBandeira) cxs.push({ w: m.W - 2 * b, h: m.travessa, d: prof * 0.7, x: 0, y: Hy(hF + m.travessa / 2), z: 0 });
      // bandeira: uma célula por folha, alinhada com elas (do lado da dobradiça para o outro), vidro centrado e o resto em metal
      const yB0 = hF + m.travessa, hb = m.bandeira.h, vidrosB = [], bdB = m.bandeira.bead || 0, basculantes = [];
      if (!comBandeira) { /* [223ª] sem bandeira: nada acima das folhas além do batente */ }
      else if (m.bandeira.colunas) {
        /* [175ª] bandeira com layout explícito (medidas do usuário), a 1ª coluna do lado da dobradiça (em cima da folha maior) */
        const vh = m.bandeira.vidroH, yc = Hy(yB0 + hb / 2), mvert = (hb - vh) / 2, n = m.bandeira.colunas.length;
        let xa = hingeSign > 0 ? m.W / 2 - b : -m.W / 2 + b;   // anda do lado da dobradiça para o outro
        const passo = (w, tipo) => { const x0 = hingeSign > 0 ? xa - w : xa; xa = hingeSign > 0 ? xa - w : xa + w; return x0 + w / 2; };
        m.bandeira.colunas.forEach((vw, i) => {
          const xm = passo(vw + 2 * bdB);
          cxs.push({ w: vw + 2 * bdB, h: mvert, d: prof * 0.5, x: xm, y: Hy(yB0 + mvert / 2), z: 0 }, { w: vw + 2 * bdB, h: mvert, d: prof * 0.5, x: xm, y: Hy(yB0 + hb - mvert / 2), z: 0 });
          cxs.push({ w: bdB, h: vh, d: prof * 0.5, x: xm - vw / 2 - bdB / 2, y: yc, z: 0 }, { w: bdB, h: vh, d: prof * 0.5, x: xm + vw / 2 + bdB / 2, y: yc, z: 0 });
          vidrosB.push({ x: xm, y: yc, w: vw, h: vh });
          if (i < n - 1) { const xmm = passo(m.bandeira.montante); cxs.push({ w: m.bandeira.montante, h: hb, d: prof * 0.7, x: xmm, y: yc, z: 0 }); }
        });
      } else {
        let xc = hingeSign > 0 ? m.W / 2 - b : -m.W / 2 + b;
        m.folhas.forEach((f, i) => {
          const x0 = hingeSign > 0 ? xc - f.w : xc, xm = x0 + f.w / 2, [vw, vh] = m.bandeira.vidros[i] || [f.w - 0.09, hb - 0.08];
          const mlat = (f.w - vw) / 2, mvert = (hb - vh) / 2, yc = Hy(yB0 + hb / 2);
          if (m.bandeira.pivotante) {
            /* [220ª] "a parte de cima são dois janelões que devem se abrir também, girando pelos seus centros em uma linha horizontal":
             * fica fixo só um aro de 2 cm (o batente da célula); o caixilho de dentro (metal + baguetes + vidro) vira um grupo que gira no
             * eixo X local, no centro da célula (MetalDoors.animarFolha2 anima; duplo clique ou o painel abrem/fecham). */
            const aro = Math.min(0.02, mlat * 0.5, mvert * 0.5);
            cxs.push({ w: aro, h: hb, d: prof * 0.5, x: x0 + aro / 2, y: yc, z: 0 }, { w: aro, h: hb, d: prof * 0.5, x: x0 + f.w - aro / 2, y: yc, z: 0 });
            cxs.push({ w: f.w - 2 * aro, h: aro, d: prof * 0.5, x: xm, y: Hy(yB0 + aro / 2), z: 0 }, { w: f.w - 2 * aro, h: aro, d: prof * 0.5, x: xm, y: Hy(yB0 + hb - aro / 2), z: 0 });
            basculantes.push({ x: xm, y: yc, w: f.w - 2 * aro - 0.004, h: hb - 2 * aro - 0.004, vw, vh, i });
          } else {
            cxs.push({ w: mlat, h: hb, d: prof * 0.5, x: x0 + mlat / 2, y: yc, z: 0 }, { w: mlat, h: hb, d: prof * 0.5, x: x0 + f.w - mlat / 2, y: yc, z: 0 });
            cxs.push({ w: vw, h: mvert, d: prof * 0.5, x: xm, y: Hy(yB0 + mvert / 2), z: 0 }, { w: vw, h: mvert, d: prof * 0.5, x: xm, y: Hy(yB0 + hb - mvert / 2), z: 0 });
            vidrosB.push({ x: xm, y: yc, w: vw, h: vh });
          }
          xc = hingeSign > 0 ? xc - f.w : xc + f.w;
        });
      }
      // baguetes da bandeira (filetes salientes nas 2 faces, por fora do vidro)
      if (bdB) vidrosB.forEach((v) => [-1, 1].forEach((s) => {
        const zf = s * (prof * 0.25 + 0.003);
        cxs.push({ w: v.w + 2 * bdB, h: bdB, d: 0.006, x: v.x, y: v.y + v.h / 2 + bdB / 2, z: zf }, { w: v.w + 2 * bdB, h: bdB, d: 0.006, x: v.x, y: v.y - v.h / 2 - bdB / 2, z: zf });
        cxs.push({ w: bdB, h: v.h, d: 0.006, x: v.x - v.w / 2 - bdB / 2, y: v.y, z: zf }, { w: bdB, h: v.h, d: 0.006, x: v.x + v.w / 2 + bdB / 2, y: v.y, z: zf });
      }));
      const quadro = new T.Group();
      const qm = new T.Mesh(mesclar(T, cxs), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : matMetal); qm.userData.parte = 'batente'; quadro.add(qm);
      vidrosB.forEach((v) => { const vm = engine._buildGlassPane ? engine._buildGlassPane(v.w - 0.004, v.h - 0.004) : new T.Mesh(new T.PlaneGeometry(v.w, v.h)); vm.position.set(v.x, v.y, 0); quadro.add(vm); });
      /* [220ª] janelões basculantes da bandeira (grupo por janelão, girando no eixo X local) */
      const bascRT = basculantes.map((bc) => {
        const gb = new T.Group(), cb = [], ml = (bc.w - bc.vw) / 2, mv = (bc.h - bc.vh) / 2, d = prof * 0.42;
        cb.push({ w: ml, h: bc.h, d, x: -bc.w / 2 + ml / 2, y: 0, z: 0 }, { w: ml, h: bc.h, d, x: bc.w / 2 - ml / 2, y: 0, z: 0 });
        cb.push({ w: bc.vw, h: mv, d, x: 0, y: -bc.h / 2 + mv / 2, z: 0 }, { w: bc.vw, h: mv, d, x: 0, y: bc.h / 2 - mv / 2, z: 0 });
        if (bdB) [-1, 1].forEach((s) => { const zf = s * (d / 2 + 0.003); cb.push({ w: bc.vw + 2 * bdB, h: bdB, d: 0.006, x: 0, y: bc.vh / 2 + bdB / 2, z: zf }, { w: bc.vw + 2 * bdB, h: bdB, d: 0.006, x: 0, y: -bc.vh / 2 - bdB / 2, z: zf }, { w: bdB, h: bc.vh, d: 0.006, x: -bc.vw / 2 - bdB / 2, y: 0, z: zf }, { w: bdB, h: bc.vh, d: 0.006, x: bc.vw / 2 + bdB / 2, y: 0, z: zf }); });
        const mm = new T.Mesh(mesclar(T, cb), wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : matMetal); gb.add(mm);
        const vm = engine._buildGlassPane ? engine._buildGlassPane(bc.vw - 0.004, bc.vh - 0.004) : new T.Mesh(new T.PlaneGeometry(bc.vw, bc.vh)); gb.add(vm);
        [-1, 1].forEach((s) => { const pino = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.03, 8), matCromo); pino.rotation.z = Math.PI / 2; pino.position.set(s * (bc.w / 2 + 0.008), 0, 0); gb.add(pino); });   /* pinos do eixo */
        const alca = new T.Mesh(new T.BoxGeometry(0.1, 0.012, 0.02), matCromo); alca.position.set(0, -bc.h / 2 + mv / 2, d / 2 + 0.012); gb.add(alca);   /* puxador do caixilho */
        gb.position.set(bc.x, bc.y, 0);
        /* [337ª] "Deve ser possível definir se o eixo de rotação da bandeira fica no meio ou em cima." — el.eixoBandeira337 === 'topo': o janelão gira na
         *  borda de cima (maxim-ar, a de baixo vai para fora); padrão: no meio (pivotante, como antes). As peças descem meia altura e o eixo sobe. */
        if (el.eixoBandeira337 === 'topo') { gb.children.forEach((o) => { o.position.y -= bc.h / 2; if (o.geometry && o.geometry.type === 'CylinderGeometry') o.position.y = 0; }); gb.position.y = bc.y + bc.h / 2; }
        const ang = basculanteAlvo(el, bc.i); gb.rotation.x = -ang * Math.PI / 180;
        gb.traverse((o) => { if (o.isMesh) { o.userData.parte = 'basculante'; o.userData.basculante = bc.i; } });
        quadro.add(gb);
        return { g: gb, i: bc.i, ang };
      });
      quadro.scale.set(sx, sy, 1); quadro.position.set(pos.x, baseY + H / 2, pos.y); quadro.rotation.y = rotY;
      engine._group.add(quadro);
      const half = { x: W / 2, y: H / 2, z: prof / 2 }, pPos = { x: pos.x, y: baseY + H / 2, z: pos.y };
      const pickQ = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, H) / 2, obb: { half, rotY } };
      engine.pickables.push(pickQ); quadro.traverse((o) => { if (o.isMesh) { o.userData.pick = pickQ; engine._pickMeshes.push(o); } }); quadro.userData.pick = pickQ;
      // ── folhas ──
      const alvo = (el.anguloAbertura !== undefined && el.anguloAbertura !== null) ? Math.max(0, Math.min(135, el.anguloAbertura)) : (el.aberta ? 90 : 0);
      const phi = alvo * Math.PI / 180, yF = baseY + (hF * sy) / 2;
      let xcur = hingeSign * (m.W / 2 - b);   // borda do lado da dobradiça (local, sem escala)
      const somaF = m.folhas.reduce((a, f) => a + f.w, 0), kF = Math.min(1, (m.W - 2 * b) / somaF);   /* [175ª] 1f: 115,2 cm de folhas num vão de 115 cm → aperta 2 mm */
      let rt = null;
      m.folhas.forEach((f, i) => {
        const centroL = (xcur - hingeSign * f.w * kF / 2) * sx; xcur -= hingeSign * f.w * kF;
        const principal = !!f.principal, hs = principal ? hingeSign : -hingeSign;
        const c = mundo(centroL, 0);
        const { g, maneta } = construirFolha(engine, f, hF, m.esp, principal ? hingeSign : -hingeSign, matMetal, matCromo, wf, cw, !comPostigo);
        g.scale.set(sx * kF, sy, 1);
        const fer = travas(el), ab2 = el.anguloFolha2 != null ? Math.max(0, Math.min(90, +el.anguloFolha2)) * Math.PI / 180 : (el.ambasFolhas ? phi : 0);
        const largura = f.w * kF * sx, ab = principal ? (fer.f1 ? 0 : phi) : (fer.f2 ? 0 : ab2), p = pose(c, ang, largura, hs, ab, rotY, swAbre);
        const F0 = g.userData.ferrolho; if (F0) F0.position.y = (principal ? fer.f1 : fer.f2) ? F0.userData.yBaixo : F0.userData.yCima;
        g.position.set(p.x, yF, p.z); g.rotation.y = p.rotY; engine._group.add(g);
        const pp = { x: p.x, y: yF, z: p.z }, pick = { id: el.id, type: 'porta', ref: el, pos: pp, center: pp, radius: Math.max(largura, hF * sy) / 2, obb: { half: { x: largura / 2, y: hF * sy / 2, z: m.esp / 2 }, rotY: p.rotY } };
        engine.pickables.push(pick); g.traverse((o) => { if (o.isMesh) { o.userData.pick = pick; engine._pickMeshes.push(o); } }); g.userData.pick = pick;
        const info = { pos: { x: c.x, y: c.z, angulo: ang }, largura, altura: hF * sy, baseY, rotY, sw: swAbre };
        g.traverse((o) => { if (o.isMesh) o.userData.folhaMetal = principal ? 1 : 2; });
        if (principal) { rt = { leafMesh: g, pivotInfo: info, manetaMesh: maneta ? [maneta] : null, metal: true, folha2: null, ferrolho1: g.userData.ferrolho, anguloAtualAnim: (el.anguloAbertura != null && el.anguloAbertura !== '') ? Math.max(0, Math.min(90, +el.anguloAbertura)) : (el.aberta ? 90 : 0) }; }   /* [332ª] o estado da animação nasce no ângulo em que a folha foi montada */
        else if (rt) rt.folha2 = { mesh: g, info, hingeSign: hs, ang: ab * 180 / Math.PI, ferrolho: g.userData.ferrolho };   /* a principal é sempre a 1ª da lista */
      });
      if (rt) { rt.basculantes = bascRT; rt.quadro = quadro; if (!engine._doorRuntime) engine._doorRuntime = new Map(); engine._doorRuntime.set(el.id, rt); }
    },

    /** Por quadro (depois da animação da folha principal): a 2ª folha só abre com "Abrir as duas folhas". */
    animarFolha2(engine, dt) {
      const portas = engine.mapData && engine.mapData.portas; if (!portas || !engine._doorRuntime) return;
      for (const el of portas) {
        const rt = engine._doorRuntime.get(el.id); if (!rt || !rt.metal) continue;
        /* [220ª] janelões basculantes: ~90°/s até o ângulo pedido (porta.basculantes = [graus, graus]) */
        /* [329ª] "ao dar dois clique nas bandeiras no 'Modo Navegação', no 'Ver em 3D', demora para a porta fazer a troca de estado entre
           fechado e aberto" — o passo usava o dt do motor, que é limitado por quadro: num PC sem placa de vídeo (poucos quadros por segundo)
           os 45° levavam vários segundos. Agora o passo usa o tempo REAL desde o último quadro (até 0,25 s) e anda a 150°/s. */
        (rt.basculantes || []).forEach((B) => { const alvoB = basculanteAlvo(el, B.i), dB = alvoB - B.ang; if (Math.abs(dB) < 0.05) { B._t329 = 0; if (B.ang === alvoB) return; B.ang = alvoB; } else B.ang += Math.sign(dB) * Math.min(Math.abs(dB), 150 * dtReal329(B, dt)); B.g.rotation.x = -B.ang * Math.PI / 180; });
        if (!rt.folha2) continue;
        const fer = travas(el);
        [[rt.ferrolho1, fer.f1], [rt.folha2.ferrolho, fer.f2]].forEach(([G, desce]) => { if (!G) return; const y = desce ? G.userData.yBaixo : G.userData.yCima, d = y - G.position.y; if (Math.abs(d) > 1e-4) G.position.y += Math.sign(d) * Math.min(Math.abs(d), 0.4 * Math.max(0.016, dt || 0)); });
        const F = rt.folha2, alvo = fer.f2 ? 0 : (el.anguloFolha2 != null ? Math.max(0, Math.min(90, +el.anguloFolha2)) : (el.ambasFolhas ? (rt.anguloAtualAnim != null ? rt.anguloAtualAnim : ((el.anguloAbertura != null) ? el.anguloAbertura : (el.aberta ? 90 : 0))) : 0));
        const d = alvo - F.ang; if (Math.abs(d) < 0.05) { F._t329 = 0; if (F.ang === alvo) continue; F.ang = alvo; } else F.ang += Math.sign(d) * Math.min(Math.abs(d), 180 * dtReal329(F, dt));
        const I = F.info, p = pose({ x: I.pos.x, z: I.pos.y }, I.pos.angulo, I.largura, F.hingeSign, F.ang * Math.PI / 180, I.rotY, I.sw);
        F.mesh.position.set(p.x, I.baseY + I.altura / 2, p.z); F.mesh.rotation.y = p.rotY;
        const pk = F.mesh.userData.pick; if (pk) { pk.pos = { x: p.x, y: I.baseY + I.altura / 2, z: p.z }; pk.center = pk.pos; if (pk.obb) pk.obb.rotY = p.rotY; }
      }
    },

    /** Símbolo 2D: cada folha com o seu arco (a principal na cor cheia, a fixa tracejada), a partir da dobradiça de cada uma. */
    desenho2D(ctx, door, larguraPx, cor) {
      const m = MODELOS[door.tipo]; if (!m) return false;
      const k = larguraPx / m.W, hs = door.abertura === 'esquerda' ? -1 : 1, graus = door.anguloAbertura != null ? door.anguloAbertura : (door.aberta ? 90 : 0);
      const swD = door.sentidoAbertura === 'tras' ? -1 : 1; if (swD < 0) ctx.scale(1, -1);   /* [223ª] abre para o outro lado */
      let xcur = hs * (m.W / 2 - m.batente) * k;
      m.folhas.forEach((f) => {
        const w = f.w * k, principal = !!f.principal, hinge = principal ? xcur : xcur - hs * w, sinal = principal ? hs : -hs;
        const fechado = sinal > 0 ? Math.PI : 0, aberto = Math.PI / 2, g = principal ? graus : (door.anguloFolha2 != null ? +door.anguloFolha2 : (door.ambasFolhas ? graus : 0)), a = fechado + (aberto - fechado) * g / 90;
        ctx.strokeStyle = cor; ctx.lineWidth = principal ? 1.5 : 1; ctx.setLineDash(principal ? [4, 3] : [2, 3]);
        ctx.beginPath(); ctx.arc(hinge, 0, w, Math.min(fechado, aberto), Math.max(fechado, aberto), false); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(hinge, 0); ctx.lineTo(hinge + w * Math.cos(a), w * Math.sin(a)); ctx.stroke();
        xcur -= hs * w;
      });
      if (swD < 0) ctx.scale(1, -1);
      return true;
    },
  };

  /** [181ª] Estado das travas: f1 = folha principal, f2 = folha secundária; true = DESCIDA (entra no piso, a folha não abre).
   *  Padrão do pedido: a folha menor fica com a trava descida; a maior, levantada. */
  /** [329ª] passo de animação pelo tempo real (s) desde o último quadro desta peça — no 1º quadro de um movimento, o dt do motor; até 0,25 s */
  function dtReal329(o, dt) { const t = performance.now(), d = o._t329 ? (t - o._t329) / 1000 : Math.max(0, dt || 0); o._t329 = t; return Math.max(Math.max(0, dt || 0), Math.min(0.25, d)); }
  function travas(el) { const t = el.ferrolhos || {}; return { f1: t.f1 === true, f2: t.f2 !== false }; }
  /** [220ª] ângulo (graus, 0 = fechado … 75) pedido para o janelão i da bandeira: porta.basculantes = [a0, a1]. */
  function basculanteAlvo(el, i) { const a = (el && el.basculantes && typeof el.basculantes === 'object') ? +el.basculantes[i] : 0;   /* [221ª] aceita também o formato {0:…,1:…} gravado por engano antes */ return Number.isFinite(a) ? Math.max(0, Math.min(75, a)) : 0; }
  const BASC_ABERTO = 45;
  /** Grava um campo da porta em TODAS as cópias abertas (2D, 3D e o mapa do motor) e salva uma vez. */
  function gravarPorta(id, patch) {
    const V = window.View3D, mapas = [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean), vistos = new Set();
    mapas.forEach((m) => (m.portas || []).forEach((d) => { if (d.id === id && !vistos.has(d)) { vistos.add(d); Object.keys(patch).forEach((k) => { d[k] = Array.isArray(patch[k]) ? patch[k].slice() : (patch[k] && typeof patch[k] === 'object') ? Object.assign({}, patch[k]) : patch[k];   /* [221ª] lista (basculantes) continua lista — antes virava {0:…,1:…} e o janelão não abria */ }); } }));
    try { if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
  }
  const avisar = (msg) => { try { if (window.InfraUI) InfraUI.toast(msg); else if (window.Utils && Utils.toast) Utils.toast(msg); } catch (e) { /* ignora */ } };
  /** [181ª] Duplo clique 3D na porta amarela: o raio decide QUAL peça foi acertada — trava (sobe/desce), folha principal ou folha menor.
   *  Devolve true quando tratou (aí o script padrão da porta não roda, para não abrir a outra folha junto). */
  function duploClique(view) {
    const eng = view && view._engine; if (!eng || !eng._doorRuntime) return false;
    const ray = eng.centerRay(view._camera), T = eng.THREE, rc = new T.Raycaster(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize(), 0.05, 6);
    const alvos = []; eng._doorRuntime.forEach((rt, id) => { if (!rt.metal) return; alvos.push({ id, obj: rt.leafMesh }); if (rt.folha2) alvos.push({ id, obj: rt.folha2.mesh }); (rt.basculantes || []).forEach((B) => alvos.push({ id, obj: B.g })); });
    if (!alvos.length) return false;
    let melhor = null; alvos.forEach((a) => { const h = rc.intersectObject(a.obj, true)[0]; if (h && (!melhor || h.distance < melhor.h.distance)) melhor = { h, id: a.id }; });
    if (!melhor) return false;
    const geral = eng.pickFromRay(ray.origin, ray.dir); if (geral && geral.ref && geral.ref.id !== melhor.id && geral.t != null && geral.t < melhor.h.distance - 0.05) return false;   /* outra coisa na frente */
    const el = (eng.mapData.portas || []).find((d) => d.id === melhor.id); if (!el) return false;
    if (melhor.h.object.userData && melhor.h.object.userData.parte === 'basculante') {   /* [220ª] janelão da bandeira: abre/fecha só ele */
      const i = melhor.h.object.userData.basculante, atual = [0, 1].map((k) => basculanteAlvo(el, k));
      while (atual.length <= i) atual.push(0);
      atual[i] = basculanteAlvo(el, i) > 1 ? 0 : BASC_ABERTO; MetalDoors.gravarPorta(el.id, { basculantes: atual });
      avisar(atual[i] ? '🪟 Janelão da bandeira aberto (gira no eixo do meio)' : '🪟 Janelão da bandeira fechado');
      return true;
    }
    let o = melhor.h.object, ehTrava = false; while (o) { if (o.userData && o.userData.parte === 'ferrolho') { ehTrava = true; break; } o = o.parent; }
    const folha = melhor.h.object.userData.folhaMetal || 1, t = travas(el), rt = eng._doorRuntime.get(el.id);
    const angAtual = folha === 1 ? (rt && Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : (+el.anguloAbertura || 0)) : (rt && rt.folha2 ? rt.folha2.ang : 0);
    if (ehTrava) {
      const k = folha === 1 ? 'f1' : 'f2';
      if (!t[k] && angAtual > 3) { avisar('Feche a folha antes de descer a trava.'); return true; }
      t[k] = !t[k]; MetalDoors.gravarPorta(el.id, { ferrolhos: t }); avisar(t[k] ? '🔒 Trava descida — a folha ' + (folha === 1 ? 'maior' : 'menor') + ' não abre' : '🔓 Trava levantada — a folha ' + (folha === 1 ? 'maior' : 'menor') + ' pode abrir');
      return true;
    }
    if ((folha === 1 && t.f1) || (folha === 2 && t.f2)) { avisar('🔒 Esta folha está presa pela trava no chão — dê dois cliques na trava (pino em L, embaixo) para levantá-la.'); return true; }
    if (folha === 1) MetalDoors.gravarPorta(el.id, { anguloAbertura: angAtual > 45 ? 0 : 90, aberta: !(angAtual > 45) });
    else MetalDoors.gravarPorta(el.id, { anguloFolha2: angAtual > 45 ? 0 : 90, ambasFolhas: false });
    return true;
  }
  MetalDoors.travas = travas; MetalDoors.duploClique = duploClique; MetalDoors.gravarPorta = gravarPorta; MetalDoors.basculanteAlvo = basculanteAlvo; MetalDoors.BASC_ABERTO = BASC_ABERTO;
  MetalDoors.temBasculantes = (tipo) => !!(MODELOS[tipo] && MODELOS[tipo].bandeira.pivotante);
  (function ganchoClique() {
    const V = window.View3D; if (!V || V._metalDoorsClique) { if (!V) document.addEventListener('DOMContentLoaded', ganchoClique); return; }
    V._metalDoorsClique = true; const d0 = V._dispatchMouseHit3D;
    V._dispatchMouseHit3D = function (evento) { if (evento === 'DoubleClick') { try { if (duploClique(this)) return; } catch (e) { console.warn('[Portas de metal] clique', e); } } return d0.apply(this, arguments); };
  })();

  // tipos no catálogo de portas (Porta › Tipo, no 2D e no 3D)
  function registrar() {
    const D = window.DOOR_TYPES; if (!D) return false;
    Object.keys(MODELOS).forEach((k) => { if (!D[k]) D[k] = { label: MODELOS[k].label, color: AMARELO, material: 'metal', metalAmarela: true }; });
    return true;
  }
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);

  // ganchos no motor 3D (sem mexer no engine3d.js): construção e animação da 2ª folha
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._metalDoorsHook) {
    E.prototype._metalDoorsHook = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind === 'porta' && ehMetal(el) && mapData) {
        const antes = this._group ? this._group.children.length : 0;
        try { MetalDoors.construir(this, el, mapData); } catch (e) { console.warn('[Portas de metal]', e); return b0.call(this, el, kind, mapData); }
        try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        return;
      }
      return b0.call(this, el, kind, mapData);
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0.call(this, dt); try { MetalDoors.animarFolha2(this, dt); } catch (e) { /* ignora */ } return r; };
  }

  window.MetalDoors = MetalDoors;
})();
