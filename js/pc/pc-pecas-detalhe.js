/* =====================================================================================================================
 * [192ª] Peças de PC DETALHADAS (window.PCPecasDet) — malhas por MARCA/LINHA para memória RAM, SSD NVMe, SSD SATA, HD 2,5" e 3,5"
 * (com os DISCOS de verdade dentro e tampa que abre), placa de vídeo (aberta, blower, perfil baixo), fonte (ATX/SFX, modular),
 * placas de expansão PCIe (rede RJ45/SFP+, Wi-Fi, som, captura) e o nome da marca na placa-mãe.
 *
 * Pedido verbatim: "Sobre as peças do PC (fonte,hd/ssd,ram,placas de vídeo,rede,outras,placas mãe), aidicione mais tipos, também.
 * [...] HDs e SSDs [...]; memória RAM [...]; Os HDs devem ter
 * verdadeiramente discos dentro e poder serem abertos."
 *
 * Integração: js/pc/pc-3d.js malhaPeca() chama PCPecasDet.construir(...) antes do desenho genérico (devolve true quando desenhou)
 * e PCPecasDet.extra(...) depois da placa-mãe. Os dados (medidas, marca, linha, estilo) estão em js/pc/pc-catalogo.js.
 * Orientações: as MESMAS do pc-3d.js (RAM/GPU/placas: contato em x = 0, a peça cresce para -x; comprimento em +z (GPU/placas) ou
 * y (RAM); discos SATA deitados: largura em x, espessura em y, comprimento em z, conectores em -z).
 * HD aberto: ctx.aberto (obj.peca.aberto — caixa "Tampa aberta" no painel da peça avulsa). Os pratos ficam num rotor (gira com o PC ligado).
 * Marcas aparecem só como TEXTO (sem logotipos). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* [378ª] cabo que faz parte do aparelho: respeita o desenho simples dos cabos (js/cabos-simples-378.js) */
  const tuboCabo378 = (T, curva, seg, r, lados) => (window.Cabos378 ? Cabos378.tubo(T, curva, seg, r, lados) : new T.TubeGeometry(curva, seg, r, lados, false));
  const TAU = Math.PI * 2;
  const _tx = {};
  /** Textura de rótulo (canvas) com cache. */
  function tex(T, chave, w, h, desenhar) {
    if (_tx[chave]) return _tx[chave];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; _tx[chave] = t; return t;
  }
  const fonte = (g, px, peso) => { g.font = (peso || 'bold') + ' ' + px + 'px Arial, Helvetica, sans-serif'; };
  const texto = (g, s, x, y, px, cor, alin, peso) => { fonte(g, px, peso); g.fillStyle = cor; g.textAlign = alin || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  /** [192ª] Etiqueta plana: textura `map` (w × h) no ponto p, voltada para a normal n, com o texto correndo na direção r (base ortonormal). */
  function etiqueta(T, mk, g, map, w, h, p, n, r, extra) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mk(0xffffff, Object.assign({ map, polygonOffset: true, polygonOffsetFactor: -2 }, extra || {})));
    const X = new T.Vector3(r[0], r[1], r[2]).normalize(), Z = new T.Vector3(n[0], n[1], n[2]).normalize(), Y = new T.Vector3().crossVectors(Z, X);
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); m.position.set(p[0], p[1], p[2]); g.add(m); return m;
  }

  // ─────────────────────────── MEMÓRIA RAM ───────────────────────────
  const RAM_ESTILO = {
    baixa: { cor: '#16171a', txt: '#e5e7eb', marca: 'CORSÁRIO', linha: 'SENTINELA BAIXA', topo: 'pente' },
    sentinela: { cor: '#1a1b1e', txt: '#f3f4f6', marca: 'CORSÁRIO', linha: 'SENTINELA', topo: 'liso' },
    sentinela_rgb: { cor: '#202226', txt: '#f3f4f6', marca: 'CORSÁRIO', linha: 'SENTINELA RGB', topo: 'luz' },
    fera: { cor: '#121315', txt: '#f87171', marca: 'REINO', linha: 'FERA', topo: 'chanfro' },
    fera_rgb: { cor: '#121315', txt: '#f3f4f6', marca: 'REINO', linha: 'FERA RGB', topo: 'luz' },
    cerne_pro: { cor: '#3a3d42', txt: '#e5e7eb', marca: 'Cerne', linha: 'PRO', topo: 'liso' },
    coroa: { cor: '#c9ccd1', txt: '#16171a', faixa: '#16171a', marca: 'GLÁDIO', linha: 'COROA RGB', topo: 'asa' },
    serra: { cor: '#b3141b', txt: '#111111', marca: 'GLÁDIO', linha: 'SERRA', topo: 'serra' },
  };
  function ram(T, mk, it, g, H) {
    const C = it.comprimentoMm ? it.comprimentoMm / 1000 : 0.13335, ddr5 = it.tipo === 'DDR5', es = RAM_ESTILO[it.estilo];
    const pcb = it.pcb != null ? it.pcb : (ddr5 ? 0x1d2433 : 0x14532d), hp = 0.03125;
    /* [297ª] placa recortada com os contatos um a um (js/pc/pc-memorias-detalhadas.js); sem dissipador ("nu"), também os chips */
    if (window.PCMemorias && !it.comprimentoMm) { PCMemorias.base(T, mk, it, g, H, { semChips: !!es }); if (!es) return; }
    else {
    g.add(H.pos(H.caixa(T, mk, hp, C, 0.0012, pcb), -hp / 2, 0, 0));
    /* [281ª] entalhes (chave) por geração — cada uma tem a(s) posição(ões) própria(s) e não encaixa na outra: SDRAM 168 pinos (2 entalhes),
       DDR 184 pinos, DDR2/DDR3 240 pinos (em posições diferentes), DDR4 288 e DDR5 288 (quase no centro). Distâncias do centro do pente, em m. */
    const ENT = { SDRAM: [-0.0331, 0.0122], DDR: [0.0084], DDR2: [0.0047], DDR3: [-0.0122], DDR4: [-0.0099], DDR5: [0.0] }, ents = ENT[it.tipo] || ENT.DDR4;
    const lim = [-C / 2 + 0.002].concat(...ents.map((x) => [x - 0.002, x + 0.002])).concat([C / 2 - 0.002]);
    for (let i = 0; i < lim.length; i += 2) { const a = lim[i], b = lim[i + 1]; g.add(H.pos(H.caixa(T, mk, 0.0035, b - a, 0.0013, it.tipo === 'SDRAM' || it.tipo === 'DDR' ? 0xd8c27a : 0xd4af37), -0.0018, (a + b) / 2, 0)); }   /* contatos dourados (estanhados nas antigas) */
    if (it.tipo === 'SDRAM' || it.tipo === 'DDR' || it.tipo === 'DDR2') [-1, 1].forEach((k) => g.add(H.pos(H.caixa(T, mk, 0.004, 0.0035, 0.0013, pcb), -hp + 0.002, k * (C / 2 - 0.0018), 0)));   /* recortes laterais das travas (visual) */
    }
    if (!es) {   /* pente "nu": chips de memória dos dois lados e etiqueta da marca */
      const n = it.chips || 8, wC = 0.0095;
      [-1, 1].forEach((k) => { for (let i = 0; i < n; i++) g.add(H.pos(H.caixa(T, mk, 0.0105, wC, 0.0011, 0x1a1a1c), -0.016, -C / 2 + 0.01 + i * (C - 0.02) / (n - 1), k * 0.0011)); });
      const et = tex(T, 'ram_et_' + it.id, 256, 64, (c, w, h) => { c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, w, h); texto(c, it.marca || '', 8, 18, 22, '#1d4ed8'); texto(c, (it.gb || '') + 'GB ' + it.tipo + '-' + (it.mts || ''), 8, 44, 16, '#111'); c.fillStyle = '#111'; for (let x = 150; x < 248; x += 3) c.fillRect(x, 32, (x * 7) % 3 ? 1 : 2, 24); });
      etiqueta(T, mk, g, et, 0.04, 0.0072, [-0.026, C * 0.2, 0.0019], [0, 0, 1], [0, 1, 0]);
      return;
    }
    const h = (it.alturaMm || 34) / 1000, alt = h - 0.003, e = 0.0011, xC = -0.003 - alt / 2;
    const lado = tex(T, 'ram_lado_' + it.estilo, 512, 128, (c, w, hh) => {
      c.fillStyle = es.cor; c.fillRect(0, 0, w, hh);
      if (es.faixa) { c.fillStyle = es.faixa; c.fillRect(0, hh * 0.62, w, hh * 0.38); }
      c.strokeStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w * 0.55 + i * 18, 0); c.lineTo(w * 0.45 + i * 18, hh); c.stroke(); }
      texto(c, es.marca, 24, hh * 0.32, 34, es.txt); texto(c, es.linha, 24, hh * 0.72, 26, es.faixa ? '#e5e7eb' : es.txt, 'left', '600');
      texto(c, it.tipo + '  ' + (it.gb || '') + 'GB  ' + (it.mts || '') + ' MT/s', w - 20, hh * 0.72, 18, es.faixa ? '#cbd5e1' : es.txt, 'right', '500');
    });
    [-1, 1].forEach((k) => { g.add(H.pos(H.caixa(T, mk, alt, C - 0.002, e, parseInt(es.cor.slice(1), 16)), xC, 0, k * 0.0034)); etiqueta(T, mk, g, lado, C - 0.004, alt - 0.001, [xC, 0, k * (0.0034 + e / 2 + 0.0001)], [0, 0, k], [0, k, 0]); });   /* dissipadores (duas faces) com o nome da marca/linha */
    const xt = -0.003 - alt;
    if (es.topo === 'pente') { for (let i = 0; i < 24; i++) g.add(H.pos(H.caixa(T, mk, 0.003, 0.0035, 0.0078, 0x1d1e21), xt - 0.0012, -C / 2 + 0.004 + i * (C - 0.008) / 23, 0)); }
    else if (es.topo === 'serra') { for (let i = 0; i < 9; i++) g.add(H.pos(H.caixa(T, mk, 0.004 + (i % 2) * 0.003, 0.012, 0.0078, 0x9c1218), xt - 0.002 - (i % 2) * 0.0015, -C / 2 + 0.008 + i * (C - 0.016) / 8, 0)); }
    else if (es.topo === 'chanfro') { g.add(H.pos(H.caixa(T, mk, 0.002, C * 0.6, 0.0078, 0x1a1b1d), xt - 0.001, -C * 0.18, 0)); g.add(H.pos(H.caixa(T, mk, 0.0045, C * 0.3, 0.0078, 0x1a1b1d), xt - 0.002, C * 0.3, 0)); }
    else if (es.topo === 'asa') { g.add(H.pos(H.caixa(T, mk, 0.004, C - 0.004, 0.0084, 0xd4d7dc), xt - 0.002, 0, 0)); const lz = H.caixa(T, mk, 0.0035, C - 0.02, 0.0062, 0x222222, { emissive: 0x000000 }); lz.position.set(xt - 0.0055, 0, 0); lz.userData.pcLed = 'rgb'; g.add(lz); }
    if (es.topo === 'luz' || it.rgb && es.topo !== 'asa') { const lz = H.caixa(T, mk, 0.006, C - 0.008, 0.0066, 0xf2f2f2, { emissive: 0x000000 }); lz.position.set(xt - 0.003, 0, 0); lz.userData.pcLed = 'rgb'; g.add(lz); }
    else g.add(H.pos(H.caixa(T, mk, 0.0015, C - 0.003, 0.0078, 0x2a2b2e), xt - 0.0007, 0, 0));
  }

  // ─────────────────────────── ARMAZENAMENTO ───────────────────────────
  const ROT = {
    sansao_s9: { bg: '#141414', a: 'SANSÃO', b: 'S9 PRO', ca: '#f5f5f5', cb: '#9ca3af' },
    sansao_s8: { bg: '#141414', a: 'SANSÃO', b: 'S8', ca: '#f5f5f5', cb: '#9ca3af' },
    od_preto: { bg: '#0b0b0c', a: 'OD PRETO', b: 'P85', ca: '#f5f5f5', cb: '#d1d5db' },
    od_azul_m2: { bg: '#1e4fa8', a: 'OD Azul', b: 'A58', ca: '#ffffff', cb: '#dbeafe' },
    reino_trilha: { bg: '#121212', a: 'REINO', b: 'TRILHA', ca: '#f5f5f5', cb: '#ef4444' },
    reino_corcel: { bg: '#121212', a: 'REINO', b: 'CORCEL', ca: '#f5f5f5', cb: '#ef4444' },
    cerne_c3: { bg: '#1b2a3a', a: 'Cerne', b: 'C3 Mais', ca: '#ffffff', cb: '#93c5fd' },
    maralto_brasa: { bg: '#0f1f17', a: 'MAR ALTO', b: 'Brasa', ca: '#ffffff', cb: '#f97316' },
    sansao_s7: { bg: '#1a1a1a', a: 'SANSÃO', b: 'SSD S7', ca: '#f5f5f5', cb: '#cbd5e1' },
    reino_r4: { bg: '#2a2c30', a: 'REINO', b: 'R4', ca: '#f5f5f5', cb: '#ef4444' },
    od_azul_sata: { bg: '#1e4fa8', a: 'OD Azul', b: 'A51 SSD', ca: '#ffffff', cb: '#dbeafe' },
    cerne_c5: { bg: '#20262e', a: 'Cerne', b: 'C5', ca: '#ffffff', cb: '#93c5fd' },
    od_azul_hd: { bg: '#1e4fa8', a: 'OD Azul', b: 'Desktop Hard Drive', ca: '#ffffff', cb: '#dbeafe', etiqueta: true },
    od_vermelho_hd: { bg: '#b91c1c', a: 'OD Vermelho', b: 'NAS Hard Drive', ca: '#ffffff', cb: '#fee2e2', etiqueta: true },
    od_roxo_hd: { bg: '#6d28d9', a: 'OD Roxo', b: 'Surveillance', ca: '#ffffff', cb: '#ede9fe', etiqueta: true },
    maralto_onda: { bg: '#f4f4f2', a: 'MAR ALTO', b: 'Onda', ca: '#0f5132', cb: '#111111', etiqueta: true },
    maralto_farol: { bg: '#1c1c1c', a: 'MAR ALTO', b: 'Farol', ca: '#f97316', cb: '#f5f5f5', etiqueta: true },
    od_azul_25: { bg: '#1e4fa8', a: 'OD Azul', b: 'Mobile 2.5"', ca: '#ffffff', cb: '#dbeafe', etiqueta: true },
    maralto_onda_25: { bg: '#f4f4f2', a: 'MAR ALTO', b: 'Onda 2.5', ca: '#0f5132', cb: '#111111', etiqueta: true },
    generico: { bg: '#3a3f47', a: 'SSD', b: '', ca: '#e5e7eb', cb: '#9ca3af' },
  };
  function rotulo(T, it, w, h) {
    const r0 = ROT[it.rotuloEstilo] || ROT.generico, r = (!ROT[it.rotuloEstilo] && /^hdd/.test(it.tipo || '')) ? Object.assign({}, r0, { a: 'HD', b: (it.rpm ? it.rpm + ' RPM · ' : '') + 'SATA' }) : r0;   /* [299ª] HD sem marca não sai mais com o rótulo "SSD" */
    return tex(T, 'rot_' + it.id + '_' + w, w, h, (c, W, Hh) => {
      c.fillStyle = r.bg; c.fillRect(0, 0, W, Hh);
      if (r.etiqueta) { c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(W * 0.04, Hh * 0.56, W * 0.92, Hh * 0.38); }
      texto(c, r.a, W * 0.06, Hh * (r.etiqueta ? 0.17 : 0.3), Hh * (r.etiqueta ? 0.12 : 0.2), r.ca);
      texto(c, r.b, W * 0.06, Hh * (r.etiqueta ? 0.36 : 0.62), Hh * (r.etiqueta ? 0.11 : 0.16), r.cb, 'left', '600');
      if (r.etiqueta) {
        const cap = it.gb >= 1000 ? (it.gb / 1000) + 'TB' : it.gb + 'GB';
        texto(c, cap + (it.rpm ? '  ·  ' + it.rpm + ' RPM' : ''), W * 0.08, Hh * 0.64, Hh * 0.06, '#111', 'left', '600');
        texto(c, (it.modelo || '') + '   SATA 6Gb/s', W * 0.08, Hh * 0.74, Hh * 0.045, '#333', 'left', '500');
        c.fillStyle = '#111'; for (let x = W * 0.08; x < W * 0.6; x += 3) c.fillRect(x, Hh * 0.8, ((x * 13) | 0) % 3 ? 1 : 2, Hh * 0.08);
        c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(W * 0.7, Hh * 0.78, Hh * 0.12, Hh * 0.12);
      } else if (it.gb) texto(c, it.gb >= 1000 ? (it.gb / 1000) + 'TB' : it.gb + 'GB', W * 0.94, Hh * 0.86, Hh * 0.14, r.ca, 'right');
    });
  }
  function conectoresSata(T, mk, H, g, x0, y, z, esp) {
    /* [299ª] receptáculos de verdade (língua em L, contatos um a um — js/pc/pc-conexoes-sata.js); a face de encaixe fica 0,3 mm para fora da
       traseira (sem dividir o plano com a parede da carcaça) e o PC encaixa o plugue do cabo exatamente ali */
    if (window.PCSata) { const zf = z + 0.0012; const d = PCSata.receptaculo(T, 'dados'); d.position.set(x0 + 0.0062, y, zf); g.add(d); const e = PCSata.receptaculo(T, 'energia'); e.position.set(x0 + 0.0271, y, zf); g.add(e); return; }
    g.add(H.pos(H.caixa(T, mk, 0.0122, Math.min(esp, 0.006), 0.004, 0x111111), x0 + 0.004, y, z));   /* dados 7 pinos */
    g.add(H.pos(H.caixa(T, mk, 0.0224, Math.min(esp, 0.006), 0.004, 0x111111), x0 + 0.024, y, z));   /* energia 15 pinos */
  }
  function nvme(T, mk, it, g, H) {
    const L = (it.comprimentoMm || 80) / 1000, W = 0.022;
    g.add(H.pos(H.caixa(T, mk, 0.0008, W, L, it.pcb != null ? it.pcb : 0x111111), -0.0004, 0, L / 2));
    g.add(H.pos(H.caixa(T, mk, 0.0009, W * 0.85, 0.004, 0xd4af37), -0.00045, 0, 0.002));                       /* contatos (chave M) */
    const semi = H.cil(T, mk, 0.0018, 0.0018, 0.0009, 12, 0xd4af37); semi.rotation.z = Math.PI / 2; semi.position.set(-0.00045, 0, L - 0.0015); g.add(semi);
    if (it.dissipador) {
      const hs = (it.dissipador.alturaMm || 8) / 1000, cor = it.dissipador.cor != null ? it.dissipador.cor : 0x1d1e21;
      g.add(H.pos(H.caixa(T, mk, hs - 0.001, 0.0243, L - 0.004, cor), -0.0008 - (hs - 0.001) / 2, 0, L / 2));
      for (let i = 0; i < 12; i++) g.add(H.pos(H.caixa(T, mk, 0.0025, 0.0245, 0.0026, cor), -0.0008 - hs + 0.0008, 0, 0.006 + i * (L - 0.012) / 11));
      etiqueta(T, mk, g, rotulo(T, it, 512, 128), L * 0.6, 0.018, [-0.0008 - hs - 0.0005, 0, L * 0.5], [-1, 0, 0], [0, 0, 1]);
      return;
    }
    g.add(H.pos(H.caixa(T, mk, 0.0012, 0.012, 0.012, 0x2b2d31), -0.0014, 0, 0.012));                           /* controlador */
    [0.034, 0.056].forEach((z) => g.add(H.pos(H.caixa(T, mk, 0.0013, 0.015, 0.016, 0x1f2023), -0.0014, 0, z)));   /* NAND */
    etiqueta(T, mk, g, rotulo(T, it, 512, 128), L * 0.82, W - 0.001, [-0.0024, 0, L * 0.47], [-1, 0, 0], [0, 0, 1]);   /* etiqueta sobre os chips */
  }
  function ssd25(T, mk, it, g, H) {
    const W = 0.0699, E = (it.espessuraMm || 7) / 1000, L = 0.1;
    g.add(H.pos(H.caixa(T, mk, W, E - 0.0005, L, it.corCaixa != null ? it.corCaixa : 0x2a2c30), 0, 0, 0));
    etiqueta(T, mk, g, rotulo(T, it, 512, 384), L - 0.008, W - 0.004, [0, (E - 0.0005) / 2 + 0.0002, 0.002], [0, 1, 0], [0, 0, 1]);
    conectoresSata(T, mk, H, g, -W / 2 + 0.006, -E * 0.1, -L / 2 - 0.0015, E);
    for (const k of [-1, 1]) for (const z of [-0.035, 0.035]) { const fu = H.cil(T, mk, 0.0015, 0.0015, 0.0004, 10, 0x0b0b0b); fu.rotation.z = Math.PI / 2; fu.position.set(k * (W / 2 + 0.0001), 0, z); g.add(fu); }
  }
  /** HD (3,5" ou 2,5"): carcaça de alumínio fundido, PCB embaixo, tampa com etiqueta; por dentro: pratos, eixo, braço atuador com cabeças,
   *  ímã da bobina, rampa de estacionamento e filtro. ctx.aberto: tampa retirada (deitada ao lado). */
  function hd(T, mk, it, g, H, fans, ctx) {
    const d35 = it.tipo === 'hdd35', W = d35 ? 0.1016 : 0.0699, L = d35 ? 0.147 : 0.1002, E = (it.espessuraMm || (d35 ? 26.1 : 7)) / 1000;
    const alu = 0xa3a8ae, piso = 0.003, parede = 0.0035, alt = E - 0.0012, yb = -E / 2;
    const corpo = (w, h, d, x, y, z, cor) => g.add(H.pos(H.caixa(T, mk, w, h, d, cor != null ? cor : alu), x, y, z));
    corpo(W, piso, L, 0, yb + 0.0016 + piso / 2, 0);                                                              /* fundo da carcaça */
    const yw = yb + 0.0016 + piso + (alt - piso) / 2;   /* paredes: do fundo até a borda da tampa */
    corpo(parede, alt - piso, L, -W / 2 + parede / 2, yw, 0); corpo(parede, alt - piso, L, W / 2 - parede / 2, yw, 0);
    corpo(W, alt - piso, parede, 0, yw, -L / 2 + parede / 2); corpo(W, alt - piso, parede, 0, yw, L / 2 - parede / 2);
    corpo(W - 0.008, 0.0016, L - 0.03, 0, yb + 0.0008, 0.008, d35 ? 0x0f3d24 : 0x14532d);                         /* PCB (embaixo) */
    for (let i = 0; i < 5; i++) corpo(0.008, 0.0012, 0.008, -W * 0.3 + i * 0.012, yb - 0.0002, -L * 0.2 + (i % 2) * 0.012, 0x1a1a1c);   /* chips da placa */
    conectoresSata(T, mk, H, g, -W / 2 + 0.008, yb + 0.004, -L / 2 - 0.0015, E);
    if (d35) { [-1, 1].forEach((k) => [-0.06, 0, 0.0415].forEach((z) => { const f = H.cil(T, mk, 0.0017, 0.0017, 0.0006, 10, 0x2b2b2b); f.rotation.z = Math.PI / 2; f.position.set(k * (W / 2 + 0.0002), -E * 0.15, z); g.add(f); })); }   /* furos de fixação 6-32 */
    /* ── interior ── */
    const yIn = yb + 0.0016 + piso, Rp = d35 ? 0.0475 : 0.0325, sx = d35 ? 0 : 0.002, sz = d35 ? L / 2 - 0.054 : L / 2 - 0.038;
    const nP = Math.max(1, it.pratos || 1), passo = Math.min(0.004, (alt - piso - 0.004) / (nP + 1));
    const wrap = new T.Group(); wrap.position.set(sx, yIn, sz); wrap.rotation.x = -Math.PI / 2; g.add(wrap);   /* rotor: z local = eixo vertical */
    const rotor = new T.Group(); wrap.add(rotor); fans.push(rotor);
    for (let i = 0; i < nP; i++) {
      const p = H.cil(T, mk, Rp, Rp, 0.00127, 64, 0xe6e9ee, { emissive: 0x2a2d33 }); p.rotation.x = Math.PI / 2; p.position.z = 0.003 + (i + 0.5) * passo; rotor.add(p);   /* prato espelhado */
      const furo = H.cil(T, mk, 0.0125, 0.0125, 0.0013, 24, 0x9aa0a6); furo.rotation.x = Math.PI / 2; furo.position.z = p.position.z; rotor.add(furo);
    }
    const topoP = 0.003 + nP * passo;
    const cubo = H.cil(T, mk, 0.0126, 0.0126, topoP + 0.0015, 24, 0xc9ccd1); cubo.rotation.x = Math.PI / 2; cubo.position.z = (topoP + 0.0015) / 2; rotor.add(cubo);
    const grampo = H.cil(T, mk, 0.016, 0.016, 0.0008, 24, 0xd6d9dd); grampo.rotation.x = Math.PI / 2; grampo.position.z = topoP + 0.0018; rotor.add(grampo);   /* grampo dos pratos */
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, pa = H.cil(T, mk, 0.0012, 0.0012, 0.0008, 8, 0x6b7280); pa.rotation.x = Math.PI / 2; pa.position.set(Math.cos(a) * 0.0105, Math.sin(a) * 0.0105, topoP + 0.0024); rotor.add(pa); }
    /* atuador: eixo (pivô) perto dos conectores, braços sobre os pratos, cabeças na ponta; ímã da bobina (VCM) atrás */
    const px = d35 ? W / 2 - 0.022 : W / 2 - 0.014, pz = d35 ? -L / 2 + 0.03 : -L / 2 + 0.022, ang = Math.atan2(sz - pz, sx - px) + 0.38, braco = Math.hypot(sz - pz, sx - px) - Rp * 0.35;
    const piv = H.cil(T, mk, d35 ? 0.0065 : 0.0045, d35 ? 0.0065 : 0.0045, topoP + 0.002, 20, 0x8b9099); piv.position.set(px, yIn + (topoP + 0.002) / 2, pz); g.add(piv);
    const atuador = new T.Group(); atuador.position.set(px, yIn, pz); atuador.rotation.y = -ang; g.add(atuador);
    for (let i = 0; i < nP; i++) [-1, 1].forEach((s) => {
      const y = 0.003 + (i + 0.5) * passo + s * 0.0012; if (y < 0.0012) return;
      const br = H.caixa(T, mk, braco, 0.0006, d35 ? 0.006 : 0.004, 0xb7bcc3); br.position.set(braco / 2, y, 0); atuador.add(br);
      const ca = H.caixa(T, mk, 0.0035, 0.0007, 0.0022, 0x111111); ca.position.set(braco + 0.0015, y - s * 0.0004, 0); atuador.add(ca);   /* cabeça de leitura/gravação */
    });
    const bob = H.caixa(T, mk, 0.012, 0.0022, d35 ? 0.018 : 0.012, 0xb87333); bob.position.set(-0.008, 0.003 + nP * passo / 2, 0); atuador.add(bob);   /* bobina */
    corpo(d35 ? 0.03 : 0.02, Math.min(0.006, alt - piso - 0.001), d35 ? 0.026 : 0.016, px - 0.006, yIn + Math.min(0.006, alt - piso - 0.001) / 2, pz - 0.004, 0x3a3d42);   /* ímã (VCM) */
    corpo(0.006, topoP, 0.008, sx + Rp * 0.78, yIn + topoP / 2, sz - Rp * 0.62, 0x111111);                         /* rampa de estacionamento */
    corpo(0.012, Math.min(0.008, alt - piso - 0.001), 0.003, -W / 2 + 0.012, yIn + 0.004, sz + Rp * 0.6, 0xf5f5f0);   /* filtro de recirculação */
    const flex = H.caixa(T, mk, 0.02, 0.0002, 0.006, 0xd97706); flex.position.set(px - 0.016, yIn + 0.004, pz + 0.006); flex.rotation.z = Math.PI / 2; g.add(flex);   /* cabo flexível (âmbar) */
    /* tampa com etiqueta e parafusos */
    const tampa = new T.Group(); g.add(tampa);
    tampa.add(H.pos(H.caixa(T, mk, W - 0.002, 0.0008, L - 0.002, 0xc3c7cc), 0, 0, 0));
    const r = ROT[it.rotuloEstilo] || ROT.generico;
    etiqueta(T, mk, tampa, rotulo(T, it, 512, 640), W * 0.84, L * 0.62, [0, 0.0006, d35 ? 0.012 : 0.006], [0, 1, 0], [1, 0, 0]);
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0]].forEach(([kx, kz]) => { const pf = H.cil(T, mk, 0.0018, 0.0018, 0.0006, 6, 0x8b9099); pf.position.set(kx * (W / 2 - 0.006), 0.0006, kz * (L / 2 - 0.007)); tampa.add(pf); });
    [[sx, sz], [px, pz]].forEach(([x, z]) => { const pf = H.cil(T, mk, 0.0022, 0.0022, 0.0006, 6, 0x8b9099); pf.position.set(x, 0.0006, z); tampa.add(pf); });   /* parafusos do eixo e do pivô */
    void r;
    if (ctx && ctx.aberto) { tampa.position.set(W + 0.012, yb + 0.0004, 0); tampa.rotation.z = 0; }   /* aberto: tampa deitada ao lado, os pratos à mostra */
    else tampa.position.set(0, yb + 0.0016 + alt + 0.0004, 0);
  }

  // ─────────────────────────── PLACA DE VÍDEO ───────────────────────────
  function gpu(T, mk, it, g, fans, H, ctx) {
    const L = it.comprimentoMm / 1000, esp = Math.max(0.018, it.slots * 0.0203) - 0.004, alt = (it.alturaMm || (it.perfilBaixo ? 69 : 115)) / 1000;
    const marca = it.marca || '', est = it.estilo || 'aberto';
    const cor = it.cor != null ? it.cor : (marca === 'Ômega' ? 0x1b1c1f : marca === 'Ícone' ? 0x22262e : 0x24272c), acento = it.acento != null ? it.acento : (marca === 'Ômega' ? 0xb91c1c : marca === 'Ícone' ? 0x2563eb : 0x9aa0a6);
    const xc = -alt / 2 - 0.005, yp = 0.009;   /* PCB perto do slot (y = 0,009), corpo para -y */
    g.add(H.pos(H.caixa(T, mk, alt, 0.0016, L * 0.96, 0x111814), xc, yp, L / 2 - 0.01));                                 /* PCB */
    g.add(H.pos(H.caixa(T, mk, 0.0075, 0.0018, 0.07, 0xd4af37), -0.0035, yp, it.perfilBaixo ? 0.035 : 0.045));           /* contatos PCIe */
    g.add(H.pos(H.caixa(T, mk, alt * 0.95, 0.002, L * 0.94, 0x2b2e33), xc, yp + 0.002, L / 2 - 0.01));                     /* backplate */
    const yC = yp - 0.0008 - esp / 2;
    if (est === 'passivo') {   /* [296ª] placa das fotos: dissipador de alumínio PRETO de aletas (sem ventoinha) preso por 2 molas, o resto da placa à mostra */
      const Lh = Math.min(L * 0.6, 0.11), zh = L * 0.42, hh = esp * 0.85, xh = xc - alt * 0.06;
      g.add(H.pos(H.caixa(T, mk, alt * 0.62, 0.0025, Lh, 0x141518), xh, yp - 0.0025, zh));                                     /* base do dissipador */
      for (let i = 0; i < 14; i++) g.add(H.pos(H.caixa(T, mk, alt * 0.62, hh, 0.0011, 0x1a1b1f), xh, yp - 0.0025 - hh / 2, zh - Lh / 2 + 0.003 + i * (Lh - 0.006) / 13));   /* aletas */
      [-1, 1].forEach((s2) => g.add(H.pos(H.cil(T, mk, 0.0022, 0.0022, 0.004, 10, 0xd4af37), xh + s2 * alt * 0.27, yp + 0.003, zh)));   /* pinos de mola (presilhas) */
      for (let i = 0; i < 4; i++) g.add(H.pos(H.caixa(T, mk, 0.012, 0.0012, 0.009, 0x0b0b0c), xc + alt * 0.33, yp - 0.0014, 0.02 + i * 0.016));   /* memórias */
      for (let i = 0; i < 9; i++) g.add(H.pos(H.cil(T, mk, 0.003, 0.003, 0.007, 10, 0x2f3a4a), xc + alt * 0.3 - (i % 3) * 0.008, yp - 0.0045, L * 0.78 + Math.floor(i / 3) * 0.009));   /* capacitores */
    } else if (est === 'blower') {   /* blower: carenagem fechada, ventoinha radial na ponta, ar sai pelo suporte */
      g.add(H.pos(H.caixa(T, mk, alt * 0.95, esp - 0.002, L * 0.97, cor), xc, yC, L / 2 - 0.011));
      const v = H.ventoinha(T, mk, Math.min(alt * 0.8, 0.065), 'y', false); v.g.position.set(xc, yC - esp / 2 - 0.0005, L - 0.045); g.add(v.g); fans.push(v.rotor);
      g.add(H.pos(H.caixa(T, mk, 0.004, 0.003, L * 0.6, acento), -alt - 0.006, yC, L * 0.35));
    } else {
      const nF = it.fans || 2, aletas = H.caixa(T, mk, alt * 0.9, esp * 0.55, L * 0.9, 0x9ea4ab); aletas.position.set(xc, yC + esp * 0.18, L / 2 - 0.01); g.add(aletas);   /* dissipador de aletas */
      for (let i = 0; i < 26; i++) g.add(H.pos(H.caixa(T, mk, 0.0006, esp * 0.55, L * 0.88, 0xc7ccd2), -0.008 - i * (alt * 0.85) / 25, yC + esp * 0.18, L / 2 - 0.01));
      g.add(H.pos(H.caixa(T, mk, alt * 0.97, esp * 0.42, L * 0.97, cor), xc, yC - esp * 0.26, L / 2 - 0.011));             /* carenagem */
      const dF = Math.min(alt * 0.86, (L - 0.03) / nF - 0.006);
      for (let k = 0; k < nF; k++) { const v = H.ventoinha(T, mk, dF, 'y', false); v.g.position.set(xc, yC - esp / 2 - 0.0012, 0.02 + (k + 0.5) * ((L - 0.03) / nF)); g.add(v.g); fans.push(v.rotor); }
      [-1, 1].forEach((s) => g.add(H.pos(H.caixa(T, mk, 0.003, 0.004, L * 0.9, acento), xc + s * (alt * 0.48), yC - esp / 2, L / 2 - 0.01)));
      if (it.tubos) for (let t = 0; t < it.tubos; t++) { const tb = H.cil(T, mk, 0.003, 0.003, L * 0.7, 8, 0xb87333); tb.rotation.x = Math.PI / 2; tb.position.set(-alt - 0.004, yC + esp * 0.2 - t * 0.006, L * 0.45); g.add(tb); }
    }
    /* rótulo no topo (lado oposto ao slot) e conector de força */
    const nome = tex(T, 'gpu_nome_' + it.id, 512, 64, (c, w, h) => { c.fillStyle = '#111215'; c.fillRect(0, 0, w, h); texto(c, (it.serie || (marca === 'Ômega' ? 'RUBI' : marca === 'Ícone' ? 'ÍCONE LUME' : 'VERDIA VX')), 16, h / 2, 30, marca === 'Ômega' ? '#ef4444' : marca === 'Ícone' ? '#60a5fa' : '#76b900'); texto(c, it.parceiro || '', w - 16, h / 2, 22, '#e5e7eb', 'right'); });
    etiqueta(T, mk, g, nome, L * 0.55, Math.min(esp, 0.03) * 0.9, [-alt - 0.006, yC, L * 0.4], [-1, 0, 0], [0, 0, 1]);
    if (it.conector && it.conector !== 'nenhum') g.add(H.pos(H.caixa(T, mk, 0.008, 0.009, it.conector === '2x8p' ? 0.04 : 0.02, 0x111111), -alt - 0.009, yp - 0.006, L * 0.7));
    /* suporte (bracket) com as saídas */
    const hb = it.perfilBaixo ? 0.0792 : 0.12, bw = esp + 0.004;
    const zb = ctx && ctx.zSup != null ? ctx.zSup : -0.025, dz = zb + 0.025;   /* [276ª] suporte encostado por dentro da traseira */
    g.add(H.pos(H.caixa(T, mk, hb, bw, 0.0012, 0xb8bdc4), -hb / 2, yC, zb));
    g.add(H.pos(H.caixa(T, mk, 0.0008, bw, 0.011, 0xb8bdc4), -hb + 0.0004, yC, zb + 0.0055));   /* aba dobrada (parafuso) */
    (it.saidas || []).forEach((s, i) => { const h = it.saidasMini ? 0.008 : s === 'hdmi' ? 0.015 : 0.017;   /* mini DisplayPort na placa de workstation */ g.add(H.pos(H.caixa(T, mk, h, 0.006, 0.0016, 0x111111), -0.012 - i * 0.02, yC - (i % 2) * 0.005 * (it.slots > 1 ? 1 : 0), -0.0255 + dz)); });
    if (est !== 'blower') for (let i = 0; i < 10; i++) g.add(H.pos(H.caixa(T, mk, 0.0035, bw * 0.5, 0.0013, 0x1a1b1d), -0.06 - i * 0.005 * (it.perfilBaixo ? 0.4 : 1), yC + bw * 0.15, -0.0252 + dz));
  }

  // ─────────────────────────── FONTE ───────────────────────────
  function psu(T, mk, it, g, fans, H, ctx) {
    const sfx = it.formato === 'SFX', W = sfx ? 0.125 : 0.15, A = sfx ? 0.0635 : 0.086, P = (it.profMm || (sfx ? 100 : 140)) / 1000;
    const cor = it.cor != null ? it.cor : 0x1c1c1f;
    g.add(H.pos(H.caixa(T, mk, W, A, P, cor), 0, 0, 0));
    /* grade da ventoinha (embaixo) */
    if (it.fanTraseira) {
      /* [263ª] fonte genérica das fotos: ventoinha de 80 mm na TRASEIRA com grade de arame (anéis + raios), chave I/O, seletor 110/220 V vermelho
         e entrada C14 à esquerda; em cima/embaixo, só furos de ventilação; chapa galvanizada (it.cor) */
      const dF = 0.08, xF = W * 0.17, zF = -P / 2, v = H.ventoinha(T, mk, dF * 0.95, 'z', false); v.g.position.set(xF, 0, zF + 0.012); g.add(v.g); fans.push(v.rotor);
      g.add(H.pos(H.caixa(T, mk, dF + 0.006, dF + 0.006, 0.001, 0x0b0b0c), xF, 0, zF - 0.0003));   /* abertura escura atrás da grade */
      [0.04, 0.03, 0.02, 0.011].forEach((r) => { const a = new T.Mesh(new T.TorusGeometry(r, 0.0012, 5, 32), mk(0xc9ccd1, { metalness: 0.7, roughness: 0.35 })); a.position.set(xF, 0, zF - 0.0025); g.add(a); });
      for (let k = 0; k < 4; k++) { const b = H.caixa(T, mk, 0.0016, dF, 0.0016, 0xc9ccd1, { metalness: 0.7 }); b.rotation.z = k * Math.PI / 4; b.position.set(xF, 0, zF - 0.0025); g.add(b); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(H.pos(H.cil(T, mk, 0.003, 0.003, 0.003, 8, 0x8a8f96), xF + a * 0.036, b * 0.036, zF - 0.0016)));   /* parafusos */
      g.add(H.pos(H.caixa(T, mk, 0.013, 0.018, 0.004, 0x0e0e0e), -0.035, 0.025, zF - 0.002));   /* chave I/O ([263ª] acima da entrada C14; a tecla instalada é a 'chavePsu' do pc-3d) */
      if (ctx && ctx.avulsa) { g.add(H.pos(H.caixa(T, mk, 0.006, 0.008, 0.002, 0x1a1a1a), -0.035, 0.025, zF - 0.0045)); g.add(H.pos(H.caixa(T, mk, 0.028, 0.02, 0.004, 0x0e0e0e), -0.035, 0, zF - 0.002)); }   /* fonte solta: tecla e entrada C14 */
      g.add(H.pos(H.caixa(T, mk, 0.012, 0.007, 0.004, 0xb91c1c), -0.035, -0.026, zF - 0.002));   /* seletor 110/220 V (abaixo da C14) */
      const fur = tex(T, 'psu_furos_lat', 128, 64, (c, w, h) => { c.fillStyle = '#9ea3a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2d30'; for (let y = 6; y < h; y += 10) for (let x = 6; x < w; x += 10) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } });
      etiqueta(T, mk, g, fur, W * 0.5, P * 0.3, [0, -A / 2 - 0.0004, P * 0.15], [0, -1, 0], [1, 0, 0]);
    } else {
    const dV = sfx ? 0.092 : (it.fanMm || 120) / 1000, v = H.ventoinha(T, mk, dV, 'y', false); v.g.position.set(0, -A / 2 - 0.0005, sfx ? 0 : 0.0); g.add(v.g); fans.push(v.rotor);
    for (let i = -3; i <= 3; i++) g.add(H.pos(H.caixa(T, mk, dV, 0.001, 0.0018, 0x2a2a2d), 0, -A / 2 - 0.0012, i * dV / 7));
    const anel = new T.Mesh(new T.TorusGeometry(dV / 2, 0.0015, 6, 32), mk(0x2a2a2d)); anel.rotation.x = Math.PI / 2; anel.position.set(0, -A / 2 - 0.0012, 0); g.add(anel);
    /* traseira (-z): colmeia, entrada C14, chave */
    const colm = tex(T, 'psu_colmeia', 128, 128, (c, w, h) => { c.fillStyle = '#26262a'; c.fillRect(0, 0, w, h); c.fillStyle = '#060607'; for (let y = 4; y < h; y += 9) for (let x = 4 + ((y / 9) % 2) * 4.5; x < w; x += 9) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; c.lineTo(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6); } c.fill(); } });
    etiqueta(T, mk, g, colm, W * 0.62, A * 0.82, [-W * 0.16, 0, -P / 2 - 0.0004], [0, 0, -1], [-1, 0, 0]);
    g.add(H.pos(H.caixa(T, mk, 0.028, 0.02, 0.004, 0x0e0e0e), W * 0.3, A * 0.12, -P / 2 - 0.002));
    g.add(H.pos(H.caixa(T, mk, 0.008, 0.012, 0.004, 0x0e0e0e), W * 0.3, -A * 0.25, -P / 2 - 0.002));
    }
    /* frente (+z): soquetes modulares */
    if (it.modular && it.modular !== 'nao') { const n = it.modular === 'full' ? 12 : 6; for (let i = 0; i < n; i++) g.add(H.pos(H.caixa(T, mk, 0.016, 0.008, 0.002, 0x0a0a0a), -W / 2 + 0.018 + (i % 6) * (W - 0.03) / 5, A * (i < 6 ? 0.18 : -0.18), P / 2 + 0.001)); }
    /* etiqueta lateral (+x) com marca e potência */
    const et = tex(T, 'psu_et_' + it.id, 512, 256, (c, w, h) => { c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h); texto(c, it.marca || 'FONTE ATX', 24, h * 0.24, 44, '#f3f4f6'); texto(c, it.linha || '', 24, h * 0.5, 34, '#cbd5e1', 'left', '600'); texto(c, it.watts + ' W', w - 24, h * 0.5, 56, '#facc15', 'right'); texto(c, it.selo && it.selo !== '—' ? '80 PLUS ' + it.selo.toUpperCase() : '', 24, h * 0.8, 26, '#e5e7eb', 'left', '600'); });
    if (it.etiquetaBranca) {   /* [263ª] etiqueta branca da fonte genérica (tabela de saídas), no lado de dentro (-x), como nas fotos */
      const eb = tex(T, 'psu_etb_' + it.id, 512, 256, (c, w, h) => { c.fillStyle = '#f3f4f6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(150, 40 + i * 30); c.lineTo(w - 20, 40 + i * 30); c.stroke(); } for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(150 + i * 50, 40); c.lineTo(150 + i * 50, 130); c.stroke(); } texto(c, it.watts + 'W', 24, h * 0.82, 64, '#dc2626', 'left'); texto(c, 'FONTE PARA PC', 150, h * 0.82, 30, '#111', 'left', '700'); texto(c, it.linha || '', 150, h * 0.95, 22, '#1d4ed8', 'left', '700'); c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(60, 30); c.lineTo(100, 100); c.lineTo(20, 100); c.fill(); });
      etiqueta(T, mk, g, eb, P * 0.75, A * 0.75, [-W / 2 - 0.0004, 0, 0], [-1, 0, 0], [0, 0, 1]);
    } else etiqueta(T, mk, g, et, P * 0.8, A * 0.8, [W / 2 + 0.0004, 0, 0], [1, 0, 0], [0, 0, -1]);
    if (ctx && ctx.caboAc) {
      const cv = new T.CatmullRomCurve3([new T.Vector3(W * 0.3, A * 0.12, -P / 2), new T.Vector3(W * 0.3, A * 0.1, -P / 2 - 0.04), new T.Vector3(W * 0.3, -0.03, -P / 2 - 0.1), new T.Vector3(W * 0.5, -0.04, -P / 2 - 0.17)]);
      g.add(new T.Mesh(tuboCabo378(T, cv, 24, 0.0035, 6), mk(0x1b1b1b)));
      if (H.plugue) { const pl = H.plugue(T, 'ac', true); pl.position.set(W * 0.5, -0.04, -P / 2 - 0.17); pl.rotation.y = Math.PI / 2; g.add(pl); }
    }
    if (ctx && ctx.avulsa) [[0.03, 0.006, 0.2, true], [0.0, 0.004, 0.16], [-0.03, 0.004, 0.18], [-0.055, 0.003, 0.14]].forEach(([x, r, comp, b24], i) => {
      if (i < 2) { const mk299 = new T.Object3D(); mk299.position.set(x * W / 0.15, A * 0.3, P / 2); mk299.userData.saidaChicote299 = i === 0 ? 24 : 8; g.add(mk299); }   /* [299ª] onde o chicote sai da fonte: o testador liga o cabo dali */
      if (ctx.semChicote24 && i < 2) return;   /* [297ª] o 24 pinos e o EPS estão ligados ao testador de fonte (cabos desenhados pelo testador) */
      /* [297ª] "Verifique se não tem peças voando ou soltas": os chicotes da fonte solta subiam e terminavam no ar (conector a 1,1 × a altura da
         fonte) — agora saem da face, descem e DEITAM na superfície, com o conector apoiado */
      const z0 = P / 2, yB = -A / 2 + r; const cv = new T.CatmullRomCurve3([new T.Vector3(x * W / 0.15, A * 0.3, z0), new T.Vector3(x * W / 0.15, A * 0.3, z0 + 0.025), new T.Vector3(x * W / 0.15 + 0.008, yB + 0.012, z0 + comp * 0.45), new T.Vector3(x * W / 0.15 + 0.004, yB, z0 + comp * 0.75), new T.Vector3(x * W / 0.15, yB, z0 + comp)]);
      g.add(new T.Mesh(tuboCabo378(T, cv, 16, r, 6), mk(0x111111)));
      g.add(H.pos(H.caixa(T, mk, b24 ? 0.052 : 0.02, 0.012, 0.016, i === 3 ? 0x111111 : 0xf2f2f2), x * W / 0.15, -A / 2 + 0.006, z0 + comp + 0.008));
    });
  }

  /** [273ª] "a placa de rede sem fio tem apenas uma antena, não duas, faça um detalhamento maior na antena, com articulação": antena
   *  dipolo de Wi-Fi com conector RP-SMA — porca sextavada e corpo rosqueado dourados no espelho da placa, base recartilhada preta, ARTICULAÇÃO
   *  (dobradiça com 2 orelhas na base e o nó no corpo, pino), colar giratório, corpo de borracha que afina e ponta arredondada (~16 cm).
   *  pose: 0 = em pé, 1 = inclinada 45°, 2 = deitada para trás (clique/E na antena alterna). Origem do conector: espelho em z = −0,0262.
   *  Malhas marcadas com userData.pcAntena (o pc-3d troca a pose pelo clique). */
  /** [273ª] "a placa de rede sem fio tem apenas uma antena, não duas, faça um detalhamento maior na antena, com articulação": antena
   *  dipolo de Wi-Fi com conector RP-SMA — base recartilhada preta, ARTICULAÇÃO (dobradiça com 2 orelhas na base e o nó no corpo, pino), colar
   *  giratório, corpo de borracha que afina e ponta arredondada (~16 cm). pose: 0 = em pé, 1 = inclinada 45°, 2 = deitada para trás.
   *  [276ª] "ao colocar a placa de rede sem fio, a conexão com a antena é projetada para fora; os tamanhos e medidas devem ser coerentes; além de
   *  movimentar o braço articulado, deve ser possível colocar/retirar a antena":
   *   • o CONECTOR RP-SMA é da placa: porca sextavada (8 mm) presa no suporte (bracket), que fica encostado por dentro da traseira, e o corpo
   *     rosqueado (1/4"-36, Ø 6,35 mm) atravessando a abertura do slot e saindo 7,5 mm para fora do gabinete (ctx.zTras = face de fora);
   *   • a ANTENA rosqueia na ponta do conector (a base recartilhada cobre a rosca). ctx.semAntena: só o conector (clique nele rosqueia);
   *   • marcas: pcAntena (corpo/articulação: muda a pose), pcAntenaBase (base: desrosqueia), pcAntenaConector (conector sem antena: rosqueia).
   *  zb = z do suporte (bracket) da placa. */
  function antenaWifi(T, mk, H, g, x, ctx, zb) {
    const ouro = (r, h, seg) => H.cil(T, mk, r, r, h, seg || 16, 0xd4af37, { metalness: 0.9, roughness: 0.25 }), preto = 0x141414;
    const zFora = ctx.zTras != null ? ctx.zTras : zb - 0.0047, zE = zFora - 0.0075, y0 = -0.001;   /* zE: ponta da rosca, 7,5 mm além da face de fora */
    const con = new T.Group(); con.position.set(x, y0, 0); g.add(con);
    const deitado = (grp, m, z0, z1) => { m.rotation.x = Math.PI / 2; m.position.z = (z0 + z1) / 2; grp.add(m); return m; };
    deitado(con, ouro(0.0046, 0.0022, 6), zb - 0.0006, zb - 0.0028);                                     /* porca sextavada no suporte */
    deitado(con, ouro(0.0046, 0.0012, 6), zb + 0.0006, zb + 0.0018);                                     /* contraporca por dentro */
    deitado(con, ouro(0.00318, Math.abs(zE - (zb - 0.0006)) + 0.0002), zb - 0.0006, zE);                 /* corpo rosqueado */
    for (let z = zb - 0.003; z > zE + 0.0004; z -= 0.0007) { const r = new T.Mesh(new T.TorusGeometry(0.00318, 0.00028, 4, 14), mk(0xb8962e, { metalness: 0.9 })); r.position.z = z; con.add(r); }   /* fios da rosca */
    deitado(con, H.cil(T, mk, 0.0011, 0.0011, 0.0004, 10, 0xe8e2c8), zE + 0.0001, zE - 0.0003);          /* isolante do pino central */
    con.traverse((m) => { if (m.isMesh && ctx.semAntena) m.userData.pcAntenaConector = true; });
    if (ctx.semAntena) return con;
    /* antena: a base recartilhada rosqueia sobre os últimos 6,5 mm da rosca */
    const a = new T.Group(); a.position.set(x, y0, zE + 0.0065); g.add(a);
    const base = deitado(a, H.cil(T, mk, 0.0048, 0.0048, 0.011, 20, preto, { roughness: 0.7 }), 0, -0.011);
    const rib = []; for (let k = 0; k < 16; k++) { const ang = k / 16 * Math.PI * 2, rb = H.caixa(T, mk, 0.0007, 0.0007, 0.0095, 0x0a0a0a); rb.position.set(Math.cos(ang) * 0.0049, Math.sin(ang) * 0.0049, -0.0055); rb.rotation.z = ang; a.add(rb); rib.push(rb); }
    /* dobradiça: 2 orelhas na base, pino atravessando (eixo x) */
    const orelhas = [-1, 1].map((s) => { const o = H.pos(H.caixa(T, mk, 0.0016, 0.009, 0.007, preto, { roughness: 0.6 }), s * 0.0034, 0, -0.0132); a.add(o); return o; });
    const pino = H.cil(T, mk, 0.0009, 0.0009, 0.0092, 10, 0x9ca3af, { metalness: 0.9 }); pino.rotation.z = Math.PI / 2; pino.position.set(0, 0, -0.0142); a.add(pino);
    [base, pino].concat(rib, orelhas).forEach((m) => { m.userData.pcAntenaBase = true; });
    /* parte de cima, articulada no pino */
    const art = new T.Group(); art.position.set(0, 0, -0.0142); art.rotation.x = -[0, Math.PI / 4, Math.PI / 2][Math.max(0, Math.min(2, (ctx.antena || 0) | 0))]; a.add(art);
    const no = H.cil(T, mk, 0.0042, 0.0042, 0.0048, 18, preto, { roughness: 0.6 }); no.rotation.z = Math.PI / 2; art.add(no);   /* nó da dobradiça (entre as orelhas) */
    art.add(H.pos(H.caixa(T, mk, 0.0048, 0.008, 0.0074, preto, { roughness: 0.6 }), 0, 0.004, 0));
    const colar = H.cil(T, mk, 0.0047, 0.0047, 0.005, 20, 0x1f1f1f, { roughness: 0.5 }); colar.position.y = 0.0105; art.add(colar);   /* colar giratório */
    const anelC = new T.Mesh(new T.TorusGeometry(0.0047, 0.0003, 4, 20), mk(0x333333)); anelC.rotation.x = Math.PI / 2; anelC.position.y = 0.0132; art.add(anelC);
    const corpo = H.cil(T, mk, 0.0043, 0.0056, 0.15, 24, preto, { roughness: 0.85 }); corpo.position.y = 0.0133 + 0.075; art.add(corpo);   /* corpo de borracha (afina) */
    const fr = new T.Mesh(new T.TorusGeometry(0.005, 0.0003, 4, 22), mk(0x262626)); fr.rotation.x = Math.PI / 2; fr.position.y = 0.06; art.add(fr);   /* emenda do molde */
    const ponta = new T.Mesh(new T.SphereGeometry(0.0043, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mk(preto, { roughness: 0.85 })); ponta.position.y = 0.0133 + 0.15; art.add(ponta);
    art.traverse((m) => { if (m.isMesh) m.userData.pcAntena = true; });
    return a;
  }

  // ─────────────────────────── PLACAS DE EXPANSÃO PCIe (rede, Wi-Fi, som, captura) ───────────────────────────
  function expansao(T, mk, it, g, H, ctx) {
    const comp = (it.comprimentoMm || 120) / 1000, altP = (it.alturaMm || 68) / 1000, pcbCor = it.pcb != null ? it.pcb : 0x0d4a2a, xc = -altP / 2 - 0.004;
    g.add(H.pos(H.caixa(T, mk, altP, 0.0016, comp, pcbCor), xc, 0.004, comp / 2 - 0.02));
    const pinos = (it.pcieX || 1) === 1 ? 0.025 : (it.pcieX === 4 ? 0.039 : 0.089);
    g.add(H.pos(H.caixa(T, mk, 0.0075, 0.0018, pinos, 0xd4af37), -0.0035, 0.004, 0.012 + pinos / 2));
    const lp = it.perfilBaixo, hb = lp ? 0.0792 : 0.12;
    const zb = ctx && ctx.zSup != null ? ctx.zSup : -0.025;   /* [276ª] suporte encostado por dentro da traseira, centrado na abertura do slot (y −1 mm) */
    g.add(H.pos(H.caixa(T, mk, hb, 0.0184, 0.0012, 0xb8bdc4), -hb / 2, -0.001, zb));
    g.add(H.pos(H.caixa(T, mk, 0.0008, 0.0184, 0.011, 0xb8bdc4), -hb + 0.0004, -0.001, zb + 0.0055));   /* aba dobrada (ponta longe da placa-mãe, onde vai o parafuso) */
    const chip = it.dissipador ? H.caixa(T, mk, 0.03, 0.012, 0.03, 0x2b3b52) : H.caixa(T, mk, 0.014, 0.003, 0.014, 0x22252a);
    chip.position.set(xc, it.dissipador ? 0.011 : 0.0065, comp * 0.5); g.add(chip);
    if (it.marcaTexto) { const t = tex(T, 'exp_' + it.id, 256, 64, (c, w, h) => { c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h); texto(c, it.marcaTexto, w / 2, h / 2, 26, '#e5e7eb', 'center'); }); etiqueta(T, mk, g, t, 0.03, 0.012, [xc, (it.dissipador ? 0.017 : 0.008) + 0.0003, comp * 0.5], [0, 1, 0], [0, 0, 1]); }
    const n = it.portas || (it.porta ? 1 : 0);
    if (it.porta === 'rj45') for (let i = 0; i < n; i++) g.add(H.pos(H.caixa(T, mk, 0.016, 0.014, 0.022, 0xb0b4ba), -0.016 - i * 0.02, 0.012, -0.012));
    if (it.porta === 'sfp') for (let i = 0; i < n; i++) { g.add(H.pos(H.caixa(T, mk, 0.0145, 0.0098, 0.048, 0xc3c7cc), -0.016 - i * 0.02, 0.01, 0.0)); g.add(H.pos(H.caixa(T, mk, 0.01, 0.0055, 0.0012, 0x111111), -0.016 - i * 0.02, 0.01, -0.0255)); }
    if (it.wifi) { const n = it.antenas || 2, xs = n === 1 ? [-0.06] : [-0.05, -0.085]; xs.forEach((x) => antenaWifi(T, mk, H, g, x, ctx || {}, zb)); }   /* [273ª] antena detalhada e articulada — [276ª] conector RP-SMA da placa + antena removível */
    if (it.classe === 'som') { [0xe5e7eb, 0x22c55e, 0x111111, 0xf97316, 0xec4899].forEach((cc, i) => { const j = H.cil(T, mk, 0.0035, 0.0035, 0.008, 12, cc); j.rotation.x = Math.PI / 2; j.position.set(-0.012 - i * 0.0115, 0.006, -0.028); g.add(j); }); for (let i = 0; i < 6; i++) g.add(H.pos(H.cil(T, mk, 0.003, 0.003, 0.008, 10, 0x1e3a8a), -0.03 - (i % 3) * 0.009, 0.009, comp * 0.25 + Math.floor(i / 3) * 0.01)); }
    if (it.classe === 'captura') { g.add(H.pos(H.caixa(T, mk, 0.015, 0.0055, 0.012, 0x111111), -0.02, 0.008, -0.03)); g.add(H.pos(H.caixa(T, mk, 0.015, 0.0055, 0.012, 0x111111), -0.045, 0.008, -0.03)); g.add(H.pos(H.caixa(T, mk, altP * 0.95, 0.012, comp * 0.9, 0x111111), xc, 0.011, comp / 2 - 0.02)); }
  }

  // ─────────────────────────── [276ª] COOLER BOX (padrão dos processadores de 1ª a 9ª geração, soquete IC-0/IC-1) ───────────────────────────
  /** "Detalhe mais a ventoinha. Há quatro hastes, quatro engates para a placa-mãe e um dissipador com várias chapas. Pesquise sobre." — o cooler
   *  box de mercado (ex.: o das placas LGA115x): dissipador RADIAL de alumínio extrudado (Ø ≈ 90 mm, ~50 aletas curvas em volta de um núcleo
   *  cilíndrico, base lisa que encosta no processador), ventoinha de 80 mm × 7 pás por cima, presa numa moldura plástica preta da qual saem as
   *  QUATRO HASTES (também os raios que seguram o motor) até as QUATRO PERNAS com os ENGATES de pressão (push-pin: pé fendido preto que entra no
   *  furo da placa e o pino branco que trava, com a seta de giro para soltar), nos cantos de um quadrado de 75 × 75 mm. Altura total 47 mm.
   *  Orientação do pc-3d: a placa-mãe no plano YZ, o cooler cresce para −x a partir da face do processador (x = 0); a placa fica em x = +8 mm. */
  function coolerBox(T, mk, it, g, fans, H) {
    const alu = mk(0xb3b8be), aluE = mk(0x9ea3a9), preto = 0x141416, NA = 52, R0 = 0.0148, R1 = 0.0455, x0 = -0.0015, x1 = -0.0345;
    /* base + núcleo */
    { const b = H.pos(H.cil(T, mk, 0.019, 0.019, 0.0015, 32, 0xc4c8cd), -0.00075, 0, 0); b.rotation.z = Math.PI / 2; g.add(b); }   /* base lisa (encosta no processador) */
    const nucleo = H.cil(T, mk, R0, R0, x0 - x1 + 0.001, 28, 0xa8adb3); nucleo.rotation.z = Math.PI / 2; nucleo.position.x = (x0 + x1) / 2; g.add(nucleo);
    /* aletas: cada uma em 2 trechos (curva varrida), todas numa geometria só */
    const partes = [], mtx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    const aleta = (ang, ra, rb, desvio) => {
      const rm = (ra + rb) / 2, len = rb - ra, a = ang + desvio, geo = new T.BoxGeometry(x0 - x1 - (rb > 0.04 ? 0.004 : 0), len, 0.0007);
      v.set((x0 + x1) / 2 - (rb > 0.04 ? 0.002 : 0), Math.cos(ang + desvio * 0.5) * rm, Math.sin(ang + desvio * 0.5) * rm);
      /* o box tem o comprimento em y; gira em x para ficar radial (ângulo a) */
      e.set(a, 0, 0); q.setFromEuler(e); mtx.compose(v, q, sc); geo.applyMatrix4(mtx); partes.push(geo.toNonIndexed());
    };
    for (let i = 0; i < NA; i++) { const ang = i / NA * TAU; aleta(ang, R0 - 0.0005, (R0 + R1) / 2, 0); aleta(ang + 0.07, (R0 + R1) / 2 - 0.0004, R1, 0.22); }
    const n = partes.reduce((s, gg) => s + gg.attributes.position.count, 0), P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3); let o = 0;
    partes.forEach((gg) => { P3.set(gg.attributes.position.array, o * 3); N3.set(gg.attributes.normal.array, o * 3); o += gg.attributes.position.count; gg.dispose(); });
    const ga = new T.BufferGeometry(); ga.setAttribute('position', new T.BufferAttribute(P3, 3)); ga.setAttribute('normal', new T.BufferAttribute(N3, 3));
    g.add(new T.Mesh(ga, alu)); void aluE;
    /* moldura plástica: anel em volta da ventoinha + 4 hastes (raios do motor e braços até os cantos) + 4 pernas com os engates */
    const xa = -0.0405, rA = 0.0415;
    const anel = new T.Mesh(new T.CylinderGeometry(rA + 0.003, rA + 0.003, 0.0075, 40, 1, true), mk(preto, { side: T.DoubleSide })); anel.rotation.z = Math.PI / 2; anel.position.x = xa; g.add(anel);
    const borda = new T.Mesh(new T.RingGeometry(rA - 0.001, rA + 0.003, 40), mk(preto, { side: T.DoubleSide })); borda.rotation.y = Math.PI / 2; borda.position.x = -0.0441; g.add(borda);
    const cubo = H.cil(T, mk, 0.0135, 0.0135, 0.004, 24, preto); cubo.rotation.z = Math.PI / 2; cubo.position.x = -0.0452; g.add(cubo);   /* suporte do motor (fixo) */
    const D = 0.0375;   /* metade do quadrado de 75 mm */
    for (let k = 0; k < 4; k++) {
      const ang = Math.PI / 4 + k * Math.PI / 2, cy = Math.cos(ang), cz = Math.sin(ang), rc = Math.hypot(D, D);
      /* haste: do cubo ao anel (raio do motor, por cima das pás) e do anel até o canto */
      const h1 = H.caixa(T, mk, 0.0028, rA - 0.012, 0.0042, preto); h1.position.set(-0.0458, cy * (0.012 + (rA - 0.012) / 2), cz * (0.012 + (rA - 0.012) / 2)); h1.rotation.x = ang; g.add(h1);
      const h2 = H.caixa(T, mk, 0.004, rc - rA + 0.006, 0.0065, preto); h2.position.set(-0.042, cy * (rA + (rc - rA) / 2), cz * (rA + (rc - rA) / 2)); h2.rotation.x = ang; g.add(h2);
      /* perna (desce até a placa) e o engate push-pin */
      const yP = cy * rc, zP = cz * rc;
      const perna = H.cil(T, mk, 0.0042, 0.0042, 0.0415, 14, preto); perna.rotation.z = Math.PI / 2; perna.position.set(-0.02075, yP, zP); g.add(perna);   /* desce até encostar na placa (x = +8 mm − folga) */
      const pe = H.cil(T, mk, 0.0034, 0.0026, 0.012, 12, preto); pe.rotation.z = Math.PI / 2; pe.position.set(0.006, yP, zP); g.add(pe);   /* pé fendido (atravessa o furo da placa) */
      g.add(H.pos(H.caixa(T, mk, 0.011, 0.0007, 0.0072, 0x050505), 0.0065, yP, zP));   /* fenda */
      const pino = H.cil(T, mk, 0.0032, 0.0032, 0.006, 14, 0xf2f2ee); pino.rotation.z = Math.PI / 2; pino.position.set(-0.0444, yP, zP); g.add(pino);   /* pino de trava (branco) */
      const seta = H.caixa(T, mk, 0.0003, 0.0045, 0.0009, 0x2a2a2a); seta.position.set(-0.0475, yP, zP); seta.rotation.x = ang; g.add(seta);   /* seta "gire para soltar" */
    }
    /* rotor: cubo com o adesivo + 7 pás curvas ([278ª] cada pá uma chapa única torcida — antes 4 trechos). O pc-3d gira os rotores em z: o rotor fica num
       grupo virado para o eixo x (z local = +x) */
    /* [276ª] "a ventoinha fica logo acima do dissipador, podendo girar livremente": o rotor fica 1 mm acima das aletas (x = −34,5 mm), dentro do
       anel da moldura (pás até Ø 78 mm, anel Ø 81 mm) e abaixo dos raios que seguram o motor — nada encosta nas pás, que giram soltas com o PC
       ligado. O adesivo fica no motor (parte fixa, presa nas 4 hastes), não nas pás. */
    const eixoG = new T.Group(); eixoG.position.x = -0.0392; eixoG.rotation.y = Math.PI / 2; g.add(eixoG);
    const rotor = new T.Group(); eixoG.add(rotor);
    const hub = H.cil(T, mk, 0.0128, 0.0128, 0.0062, 28, 0x18181a); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    const adesivo = tex(T, 'cooler_box_adesivo', 128, 128, (c, w, h) => { c.fillStyle = '#1b1c1f'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, TAU); c.fill(); c.strokeStyle = '#3a3c41'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, TAU); c.stroke(); texto(c, 'DC 12V 0.20A', w / 2, h * 0.38, 13, '#cbd5e1', 'center'); texto(c, 'FAN', w / 2, h * 0.55, 15, '#e5e7eb', 'center'); texto(c, 'ÍCONE', w / 2, h * 0.72, 12, '#94a3b8', 'center'); });
    const ad = new T.Mesh(new T.CircleGeometry(0.0118, 28), mk(0xffffff, { map: adesivo })); ad.rotation.y = -Math.PI / 2; ad.position.x = -0.0473; g.add(ad);
    /* [278ª] "cada uma das pás da ventoinha deve ser uma chapa única entortada, não várias chapinhas uma do lado da outra": cada pá é UMA
       superfície contínua (malha própria, dupla face) do cubo (r = 12,5 mm) à ponta (r = 39 mm): a corda alarga para fora, a pá se curva
       para trás (varredura) e a inclinação cresce do pé à ponta (torção), com um leve abaulado no meio da corda. */
    const paGeo = (() => {
      const nu = 10, nv = 5, pos = [], idx = [], r0 = 0.0125, r1 = 0.039;
      for (let iu = 0; iu <= nu; iu++) {
        const u = iu / nu, r = r0 + (r1 - r0) * u, corda = 0.0085 + 0.005 * u, incl = 0.32 + 0.30 * u, av = 0.28 * u * u + 0.05 * u;
        for (let iv = 0; iv <= nv; iv++) {
          const v = iv / nv - 0.5, s2 = v * corda, th = av + s2 * Math.cos(incl) / r, z = s2 * Math.sin(incl) + 0.0009 * (1 - 4 * v * v);
          pos.push(Math.cos(th) * r, Math.sin(th) * r, z);
        }
      }
      for (let iu = 0; iu < nu; iu++) for (let iv = 0; iv < nv; iv++) { const a = iu * (nv + 1) + iv, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return gg;
    })();
    const paMat = mk(0x202024, { side: T.DoubleSide });
    for (let i = 0; i < 7; i++) { const pa = new T.Mesh(paGeo, paMat); pa.rotation.z = i / 7 * TAU; rotor.add(pa); }
    fans.push(rotor);
  }

  // ─────────────────────────── [377ª] COOLER DE TORRE (120 mm) ───────────────────────────
  /** "Sobre o objeto 'Cooler do processador (peça avulsa)', está com z-fighting. Verifique se o bloco era para representar folhas de alumínio. Se
   *  sim, coloque uma textura que resalte isso." — Sim: o bloco cinza representava a pilha de folhas (aletas) de alumínio.
   *  CAUSA do z-fighting: (1) os tubos de cobre tinham exatamente o comprimento do bloco e as pontas ficavam no mesmo plano da face de cima e da de
   *  baixo; (2) a face do bloco (22,5 mm) coincidia com a moldura da ventoinha (35 − 12,5 mm), que ainda entrava nele; (3) na torre dupla a segunda
   *  ventoinha atravessava uma das pilhas e a primeira ficava solta, 27 mm à frente.
   *  AGORA: base de cobre niquelado que encosta no processador, 4 tubos em U que saem dos lados dela e atravessam a pilha (as pontas passam 3 mm
   *  da última folha), pilha de 54 folhas com textura (fio claro da chapa, sombra do vão) e mipmaps, ventoinha a 0,6 mm das folhas, presa por
   *  dois grampos de arame. Eixos: a placa no plano YZ e o cooler cresce para −x. */
  function texFolhas(T) {
    return tex(T, 'cooler_folhas377', 512, 64, (c, w, h) => {
      const n = 18, p = w / n; c.fillStyle = '#3d4248'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) { const x = i * p, g = c.createLinearGradient(x, 0, x + p, 0); g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.2, '#c9ced4'); g.addColorStop(0.34, '#8d939a'); g.addColorStop(0.42, '#3a3f45'); g.addColorStop(0.75, '#1d2024'); g.addColorStop(1, '#4b5157'); c.fillStyle = g; c.fillRect(x, 0, p + 0.5, h); }
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.03 + 0.07 * ((i * 37 % 100) / 100)).toFixed(3) + ')'; c.fillRect((i * 97) % w, (i * 53) % h, 1, 5); }   /* escovado leve */
    });
  }
  function texFolhaTopo(T) {
    return tex(T, 'cooler_topo377', 256, 96, (c, w, h) => {
      c.fillStyle = '#c3c8ce'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { c.fillStyle = 'rgba(' + (y * 57 % 2 ? '255,255,255' : '60,66,74') + ',' + (0.04 + (y * 31 % 7) / 90).toFixed(3) + ')'; c.fillRect(0, y, w, 1); }
      c.strokeStyle = 'rgba(70,76,84,.65)'; c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.strokeRect(7, 7, w - 14, h - 14);
    });
  }
  function coolerTorre(T, mk, it, g, fans, H) {
    const hz = it.alturaMm / 1000, dupla = it.tipo === 'torre2', LY = 0.12, LZ = 0.045, x1 = -hz + 0.003, x0 = x1 + 0.12, FAN = 0.025, simples = !!window.PCPecasSimples352;   /* pilha de 120 mm no alto; as pontas dos tubos completam a altura */
    const folga = 0.0006, zs = dupla ? [-(LZ + FAN) / 2 - folga, (LZ + FAN) / 2 + folga] : [0], cobre = 0xc07a45, niq = 0xc6cbd1;
    const cx = (x0 + x1) / 2, comp = x0 - x1, fio = texFolhas(T); if (fio.wrapS !== T.RepeatWrapping) { fio.wrapS = T.RepeatWrapping; fio.repeat.set(3, 1); fio.needsUpdate = true; }
    const lado = mk(0xffffff, { map: fio }), topo = mk(0xffffff, { map: texFolhaTopo(T) });
    zs.forEach((z) => { const b = new T.Mesh(new T.BoxGeometry(comp, LY, LZ), [topo, topo, lado, lado, lado, lado]); b.position.set(cx, 0, z); g.add(b); });
    if (!simples) zs.forEach((z) => { [-1, 1].forEach((s) => { const r = H.caixa(T, mk, comp - 0.004, 0.0012, 0.012, 0xb3b9c0); r.position.set(cx, s * (LY / 2 + 0.0006), z); g.add(r); }); });   /* dobra das folhas que trava uma na outra */
    /* base: bloco que encosta no processador (x = 0), tampa e travessa com os 2 parafusos de mola */
    const lb = dupla ? 0.046 : 0.04; g.add(H.pos(H.caixa(T, mk, 0.0035, 0.04, lb, 0xb87345), -0.00175, 0, 0)); g.add(H.pos(H.caixa(T, mk, 0.0105, 0.0395, lb - 0.001, niq), -0.00875, 0, 0));
    g.add(H.pos(H.caixa(T, mk, 0.0022, 0.016, 0.084, 0x3a3f46), -0.0152, 0, 0));
    [-1, 1].forEach((s) => { const m = H.cil(T, mk, 0.0032, 0.0032, 0.0115, 14, 0xaeb4bb); m.rotation.z = Math.PI / 2; m.position.set(-0.0105, 0, s * 0.0375); g.add(m); const c = H.cil(T, mk, 0.0046, 0.0046, 0.003, 16, 0x8b9199); c.rotation.z = Math.PI / 2; c.position.set(-0.0179, 0, s * 0.0375); g.add(c); });
    /* tubos de calor em U: passam por dentro da base (entre os dois blocos) e sobem dos dois lados */
    if (!simples) for (let i = 0; i < 4; i++) {
      const zb = (i - 1.5) * 0.0085, za = dupla ? zs[i % 2] + (i < 2 ? -0.011 : 0.011) : (i - 1.5) * 0.0105, ya = i % 2 ? 0.046 : 0.03, xb = -0.0065, R = 0.0032, topoX = -hz;
      const pc = new T.CurvePath(), V = (x, y, z) => new T.Vector3(x, y, z), rc = 0.01;
      const A = V(topoX, -ya, za), B1 = V(xb - 0.024, -ya, za), C1 = V(xb, -ya + rc * 0.2, zb), D1 = V(xb, -0.019, zb), D2 = V(xb, 0.019, zb), C2 = V(xb, ya - rc * 0.2, zb), B2 = V(xb - 0.024, ya, za), E = V(topoX, ya, za);
      pc.add(new T.LineCurve3(A, B1)); pc.add(new T.QuadraticBezierCurve3(B1, C1, D1)); pc.add(new T.LineCurve3(D1, D2)); pc.add(new T.QuadraticBezierCurve3(D2, C2, B2)); pc.add(new T.LineCurve3(B2, E));
      g.add(new T.Mesh(new T.TubeGeometry(pc, 64, R, 10, false), mk(cobre)));
      [A, E].forEach((p) => { const c = new T.Mesh(new T.SphereGeometry(R, 10, 5, 0, TAU, 0, Math.PI / 2), mk(cobre)); c.rotation.z = Math.PI / 2; c.scale.y = 0.6; c.position.copy(p); g.add(c); });   /* ponta selada */
    }
    /* ventoinhas de 120 mm: a 0,6 mm das folhas, com os grampos de arame */
    const zf = dupla ? [zs[1] + (LZ + FAN) / 2 + folga, 0] : [(LZ + FAN) / 2 + folga];
    zf.forEach((z, k) => { const v = H.ventoinha(T, mk, 0.116, 'z', true, true); v.g.position.set(cx, 0, z); g.add(v.g); fans.push(v.rotor);
      { const d = new T.Mesh(new T.CylinderGeometry(0.0592, 0.0592, FAN - 0.0014, 36, 1, true), mk(0x1c1c20, { side: T.DoubleSide })); d.rotation.x = Math.PI / 2; v.g.add(d); }   /* duto fechado entre as duas molduras */
      if (!simples && k === 0) [-1, 1].forEach((s) => { const y = s * 0.0632, zF = z + FAN / 2 + 0.0008, zA = z - FAN / 2 - 0.016; const pts = [[x1 + 0.0085, s * 0.053, zF], [x1 + 0.0085, y, zF], [x1 + 0.03, y, zA], [x0 - 0.03, y, zA], [x0 - 0.0085, y, zF], [x0 - 0.0085, s * 0.053, zF]].map((p) => new T.Vector3(p[0], p[1], p[2])); const cp = new T.CurvePath(); for (let i = 1; i < pts.length; i++) cp.add(new T.LineCurve3(pts[i - 1], pts[i])); g.add(new T.Mesh(new T.TubeGeometry(cp, 60, 0.0006, 5, false), mk(0xd7dbe0))); }); });
  }

  // ─────────────────────────── API ───────────────────────────
  const PCPecasDet = {
    coolerTorre,
    /** Desenha a peça detalhada; devolve true quando a peça é tratada aqui. */
    construir(T, mk, familia, it, ctx, g, fans, H) {
      if (!it) return false;
      if (familia === 'ram' && (it.estilo || it.marca)) { ram(T, mk, it, g, H); return true; }
      if ((familia === 'm2' || familia === 'sata') && it.tipo === 'nvme' && it.rotuloEstilo) { nvme(T, mk, it, g, H); return true; }
      if (familia === 'sata' && it.tipo === 'sata25' && it.rotuloEstilo) { ssd25(T, mk, it, g, H); return true; }
      if (familia === 'sata' && (it.tipo === 'hdd35' || it.tipo === 'hdd25')) { hd(T, mk, it, g, H, fans, ctx); return true; }
      if (familia === 'gpu') { gpu(T, mk, it, g, fans, H, ctx); return true; }   /* [276ª] + ctx (zSup) */
      if (familia === 'psu') { psu(T, mk, it, g, fans, H, ctx); return true; }
      if (familia === 'nic') { expansao(T, mk, it, g, H, ctx); return true; }
      if (familia === 'cooler' && it.tipo === 'box') { coolerBox(T, mk, it, g, fans, H); return true; }   /* [276ª] */
      return false;
    },
    /** Acréscimos depois do desenho genérico (placa-mãe: nome da marca no dissipador do chipset e na tampa do I/O; dissipadores de M.2). */
    extra(T, mk, familia, it, g, H) {
      if (familia !== 'placaMae' || !it) return;
      const [hv, wu] = ((window.PCCatalogo && PCCatalogo.FORMATO_MM[it.formato]) || [305, 244]).map((v) => v / 1000);
      const nome = tex(T, 'mb_nome_' + it.id, 512, 96, (c, w, h) => { c.fillStyle = '#1b1d21'; c.fillRect(0, 0, w, h); texto(c, it.marca || it.chipset || '', 18, h * 0.32, 34, it.marcaCor || '#e5e7eb'); texto(c, it.linha || it.chipset || '', 18, h * 0.72, 26, '#9ca3af', 'left', '600'); });
      etiqueta(T, mk, g, nome, 0.05, 0.0095, [-0.0092, -Math.min(hv - 0.05, 0.22), Math.min(wu - 0.04, 0.17)], [-1, 0, 0], [0, 0, 1]);
      etiqueta(T, mk, g, nome, 0.15, 0.028, [-0.0303, -0.085, 0.006], [-1, 0, 0], [0, -1, 0]);
      if (it.m2Dissipador) for (let i = 0; i < Math.min(2, it.m2); i++) g.add(H.pos(H.caixa(T, mk, 0.006, 0.026, 0.084, 0x3b3f46), -0.004, -Math.min(hv - 0.02, 0.175 - 0.03 + i * 0.07), 0.092));
      if (it.wifi) [0.02, 0.05].forEach((u) => { const an = H.cil(T, mk, 0.003, 0.003, 0.006, 8, 0xd4af37); an.rotation.z = Math.PI / 2; an.position.set(-0.031, -0.01, u); g.add(an); });
    },
  };
  window.PCPecasDet = PCPecasDet;
})();
