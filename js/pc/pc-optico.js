/* =====================================================================================================================
 * js/pc/pc-optico.js — [273ª rodada, 21/10/2026] UNIDADE ÓPTICA (CD/DVD) como PEÇA do PC (window.PCOptico).
 *
 * Pedido (verbatim): "Sobre o último pc feito ('Minitorre de casa preta'), […] Deve ser possível retirar e colocar o driver de CD/DVD.
 * O driver de CD/DVD deve ser funcional e poder ser aberto, tendo os detalhes na parte de dentro."
 *
 *   • PEÇA: família 'optico' do catálogo (js/pc/pc-catalogo.js, OPTICOS), uma por baia de 5,25". Sai e entra como as outras peças (tampa
 *     lateral aberta → clique/E no corpo do drive; peça avulsa "pc_peca_optico" no cenário). Sem o drive, a baia fica com a tampa plástica.
 *   • MALHA (medidas de mercado de um drive de 5,25" com gaveta): corpo 146 × 41,5 × 170 mm de chapa (tampa de cima galvanizada com o
 *     rótulo e os furos; laterais pretas com os furos de parafuso M3), frente (bezel) de 148,5 × 42 mm com a porta da gaveta, o botão de
 *     ejetar, o LED, o furo de emergência e o nome; atrás os conectores SATA de dados e de energia.
 *     DENTRO: a GAVETA (tray) com o rebaixo de 120 mm e o de 80 mm, o rasgo do mecanismo, a cremalheira por baixo e a porta frontal; o
 *     MECANISMO (traverse): chassi flutuante, motor do eixo (spindle) com o prato de 3 esferas de centragem, a CABEÇA ÓPTICA (sled) com a
 *     lente sobre dois trilhos de aço, o motor de passo com o fuso, as engrenagens da gaveta, a placa de circuito e o cabo flat laranja.
 *     Sem a tampa de cima (peça avulsa: "Sem a tampa de cima") tudo isso fica à vista.
 *   • FUNCIONA: com o PC energizado, clique/E no botão de ejetar (ou na porta da gaveta) abre/fecha a gaveta (motorizada, ~1 s). Com a
 *     gaveta aberta, clique no disco/gaveta troca o disco (nenhum → CD-R "Trabalho de Ciências" → DVD de instalação → nenhum). No sistema
 *     do PC, o programa Arquivos mostra a unidade (D: — "Unidade de DVD"), com os arquivos do disco (somente leitura) e o botão ⏏ Ejetar.
 *     O estado fica em obj.pc.opticos = [{ aberta, disco }] (um por baia).
 * Convenção da peça: origem no centro do corpo do drive; frente = +z; base do drive em y = −0,0207. JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const S = () => window.PCSim, C = () => window.PCCatalogo;
  const W = 0.146, H = 0.0415, D = 0.17, CURSO = 0.135;   /* corpo e curso da gaveta (m) */

  /* ─────────────── discos (arquivos de verdade, somente leitura) ─────────────── */
  const DISCOS = {
    cd_trabalho: {
      rotulo: 'CD-R "Trabalho de Ciências"', midia: 'CD-R', cor: '#c7a35a',
      arquivos: {
        'LEIAME.txt': 'Trabalho de Ciências — Sistema Solar\r\nAbra o arquivo index.html no Navegador.\r\nGravado em CD-R (somente leitura).',
        'index.html': '<!doctype html>\n<html><head><meta charset="utf-8"><title>Sistema Solar</title><link rel="stylesheet" href="estilo.css"></head>\n<body>\n<h1>🪐 Sistema Solar</h1>\n<p>Clique num planeta para ver a distância até o Sol.</p>\n<div id="planetas"></div>\n<p id="info" class="info">—</p>\n<p><button id="quiz">Fazer o quiz</button> <a href="galeria.html">Galeria →</a></p>\n<script src="script.js"></script>\n</body></html>',
        'galeria.html': '<!doctype html>\n<html><head><meta charset="utf-8"><title>Galeria</title><link rel="stylesheet" href="estilo.css"></head>\n<body>\n<h1>Galeria</h1>\n<canvas id="cv" width="420" height="220"></canvas>\n<p><a href="index.html">← Voltar</a></p>\n<script>\nconst c = document.getElementById("cv").getContext("2d");\nlet t = 0;\nfunction quadro() {\n  c.fillStyle = "#0b1020"; c.fillRect(0, 0, 420, 220);\n  c.fillStyle = "#fbbf24"; c.beginPath(); c.arc(210, 110, 22, 0, 7); c.fill();\n  [[50, 4, "#94a3b8"], [75, 6, "#f59e0b"], [100, 7, "#3b82f6"], [130, 5, "#ef4444"]].forEach(([r, s, cor], i) => {\n    const a = t / (20 + i * 12); c.strokeStyle = "#1e293b"; c.beginPath(); c.arc(210, 110, r, 0, 7); c.stroke();\n    c.fillStyle = cor; c.beginPath(); c.arc(210 + Math.cos(a) * r, 110 + Math.sin(a) * r * 0.8, s, 0, 7); c.fill();\n  });\n  t++; requestAnimationFrame(quadro);\n}\nquadro();\n</script>\n</body></html>',
        'estilo.css': 'body { font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; padding: 16px; }\nh1 { color: #fbbf24; }\n.planeta { display: inline-block; margin: 4px; padding: 6px 10px; border-radius: 14px; background: #1e293b; cursor: pointer; }\n.planeta:hover { background: #334155; }\n.info { font-size: 18px; }\na { color: #93c5fd; }\nbutton { padding: 6px 12px; }',
        'script.js': 'const P = [["Mercúrio", 58], ["Vênus", 108], ["Terra", 150], ["Marte", 228], ["Júpiter", 778], ["Saturno", 1434]];\nconst box = document.getElementById("planetas");\nP.forEach(([n, d]) => { const s = document.createElement("span"); s.className = "planeta"; s.textContent = n; s.onclick = () => { document.getElementById("info").textContent = n + ": " + d + " milhões de km do Sol"; console.log("clicou em", n); }; box.appendChild(s); });\ndocument.getElementById("quiz").onclick = () => { const r = prompt("Qual é o maior planeta?", "Júpiter"); alert(r && r.trim().toLowerCase() === "júpiter" ? "Certo! 🎉" : "Não — é Júpiter."); };',
      },
    },
    dvd_instalacao: {
      rotulo: 'DVD de instalação do Raiz OS', midia: 'DVD-ROM', cor: '#9ca3af',
      arquivos: {
        'LEIAME.txt': 'Raiz OS — mídia de instalação (simulada).\r\nAbra instalar.html no Navegador.',
        'autorun.inf': '[autorun]\r\nopen=instalar.html\r\nicon=raiz.ico\r\nlabel=RAIZ_OS',
        'instalar.html': '<!doctype html>\n<html><head><meta charset="utf-8"><title>Instalação</title>\n<style>body{font-family:Arial,sans-serif;background:#111827;color:#f9fafb;padding:24px}.barra{height:18px;background:#374151;border-radius:9px;overflow:hidden;width:420px}.barra i{display:block;height:100%;width:0;background:#22c55e;transition:width .2s}button{padding:8px 16px;margin-top:12px}</style></head>\n<body>\n<h1>🌱 Instalar o Raiz OS</h1>\n<p id="msg">Pronto para instalar (simulação — nada é gravado no disco).</p>\n<div class="barra"><i id="b"></i></div>\n<button id="ir">Instalar</button>\n<script>\nlet p = 0, h = null;\ndocument.getElementById("ir").onclick = () => {\n  if (h) return; const fases = ["Copiando arquivos", "Instalando pacotes", "Configurando o sistema", "Concluindo"];\n  h = setInterval(() => { p += 2; document.getElementById("b").style.width = p + "%"; document.getElementById("msg").textContent = fases[Math.min(3, Math.floor(p / 25))] + "… " + p + "%"; if (p >= 100) { clearInterval(h); document.getElementById("msg").textContent = "Concluído (simulação)."; } }, 80);\n};\n</script>\n</body></html>',
      },
    },
  };
  const ORDEM = [null, 'cd_trabalho', 'dvd_instalacao'];

  /* ─────────────── estado (obj.pc.opticos) ─────────────── */
  function estado(o, slot) { const a = (o && o.pc && Array.isArray(o.pc.opticos)) ? o.pc.opticos : []; return Object.assign({ aberta: false, disco: null }, a[slot] || {}); }
  function gravarEstado(o, slot, patch) {
    const a = ((o.pc && Array.isArray(o.pc.opticos)) ? o.pc.opticos : []).slice(); while (a.length <= slot) a.push({ aberta: false, disco: null });
    a[slot] = Object.assign({}, estado(o, slot), patch); S().gravarPC(o.id, { opticos: a }, { rebuild: false });
  }

  /* ─────────────── texturas ─────────────── */
  const _tx = {};
  function tex(T, chave, w, h, fn) { if (_tx[chave]) return _tx[chave]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true }; _tx[chave] = t; return t; }
  function texRotulo(T, it) {
    return tex(T, 'opt_rot_' + it.id, 512, 300, (c, w, h) => {
      c.fillStyle = '#eef0f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = 'bold 34px Arial'; c.fillText(it.marcaTexto || 'DVD RW', 24, 52);
      c.font = '20px Arial'; ['Super Multi ' + (it.leGrava || ''), 'Modelo: GH-24NSD', 'DC 5V 1.5A  12V 1.0A', 'Fabricado para Sino+'].forEach((s, i) => c.fillText(s, 24, 96 + i * 30));
      for (let x = 24; x < 300; x += 3) if ((x * 13) % 7 < 4) c.fillRect(x, 220, (x % 3) + 1, 46); c.font = '16px monospace'; c.fillText('S/N K3HF2810437', 320, 250);
      c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(330, 120, 150, 80); c.font = 'bold 15px Arial'; c.fillText('CLASS 1', 356, 150); c.fillText('LASER PRODUCT', 340, 176);
    });
  }
  function texBezel(T, it) {
    return tex(T, 'opt_bez_' + it.id, 512, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h); const claro = (it.corBezel || 0) > 0x808080; c.fillStyle = claro ? '#4b5563' : '#cfd3d8'; c.textBaseline = 'middle'; c.font = 'bold 40px Arial'; c.fillText(it.marcaTexto || 'DVD RW', 8, h / 2);
      c.font = '26px Arial'; c.fillText(it.tipo === 'bd' ? 'Blu-ray Disc' : 'DVD±R DL', 230, h / 2);
    });
  }
  function texDisco(T, id) {
    const d = DISCOS[id] || {}; return tex(T, 'opt_disco_' + id, 256, 256, (c, w, h) => {
      const g = c.createConicGradient ? c.createConicGradient(0, w / 2, h / 2) : null;
      if (g) { ['#d1d5db', '#a5f3fc', '#f0abfc', '#fde68a', '#bbf7d0', '#d1d5db', '#c4b5fd', '#fecaca', '#d1d5db'].forEach((cc, i, a) => g.addColorStop(i / (a.length - 1), cc)); c.fillStyle = g; } else c.fillStyle = '#d1d5db';
      c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
      if (d.cor) { c.fillStyle = d.cor; c.globalAlpha = 0.35; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.19, 0, 7); c.fill();
      c.fillStyle = '#1f2937'; c.font = 'bold 15px Arial'; c.textAlign = 'center'; c.fillText(d.midia || 'CD', w / 2, h * 0.2);
    });
  }

  /* ─────────────── malha ─────────────── */
  /** it = item do catálogo; ctx = { aberta, disco, semTampa, avulsa }; H = utilitários do pc-3d (caixa, cil, pos). Devolve nada (preenche g). */
  function malha(T, mk, it, g, ctx, Hh) {
    ctx = ctx || {}; const { caixa, cil, pos } = Hh, y0 = -H / 2, zF = D / 2;
    const chapaPreta = 0x1d1e21, galv = 0xb9bec4, bezelCor = it.corBezel != null ? it.corBezel : 0x0b0c0f;
    /* corpo de chapa: fundo, laterais, traseira; tampa de cima (galvanizada, com o rótulo) */
    g.add(pos(caixa(T, mk, W, 0.0008, D, chapaPreta, { metalness: 0.5 }), 0, y0 + 0.0004, 0));
    [-1, 1].forEach((s) => {
      g.add(pos(caixa(T, mk, 0.0008, H, D, chapaPreta, { metalness: 0.5 }), s * (W / 2 - 0.0004), 0, 0));
      [-0.06, 0.02, 0.07].forEach((z) => [-0.006, 0.008].forEach((y) => { const f = cil(T, mk, 0.0016, 0.0016, 0.0009, 10, 0x050505); f.rotation.z = Math.PI / 2; f.position.set(s * (W / 2 + 0.0001), y, z); g.add(f); }));   /* furos M3 */
    });
    g.add(pos(caixa(T, mk, W, H, 0.0008, chapaPreta, { metalness: 0.5 }), 0, 0, -D / 2 + 0.0004));
    if (!ctx.semTampa) {
      g.add(pos(caixa(T, mk, W, 0.0008, D, galv, { metalness: 0.6, roughness: 0.4 }), 0, H / 2 - 0.0004, 0));
      const rt = new T.Mesh(new T.PlaneGeometry(0.095, 0.056), new T.MeshLambertMaterial({ map: texRotulo(T, it) })); rt.rotation.x = -Math.PI / 2; rt.position.set(-0.012, H / 2 + 0.0002, -0.03); g.add(rt);
      for (let i = 0; i < 5; i++) g.add(pos(caixa(T, mk, 0.004, 0.0002, 0.012, 0x6b7280), 0.05, H / 2 + 0.0001, 0.05 - i * 0.02));   /* respiros */
    }
    /* traseira: SATA de dados (7 pinos) e de energia (15 pinos), jumper e a placa de circuito por dentro */
    if (window.PCSata) {   /* [299ª] receptáculos SATA de verdade (dados à esquerda de quem olha a traseira, energia ao lado), 0,3 mm para fora da chapa */
      const rd = PCSata.receptaculo(T, 'dados'); rd.position.set(0.045, y0 + 0.008, -D / 2 - 0.0003); g.add(rd);
      const re = PCSata.receptaculo(T, 'energia'); re.position.set(0.016, y0 + 0.008, -D / 2 - 0.0003); g.add(re);
      g.add(pos(caixa(T, mk, 0.008, 0.0045, 0.0016, 0x1a1a1a), -0.02, y0 + 0.008, -D / 2 - 0.0008));   /* jumper/pinos de modo (tampados) */
    } else {
    g.add(pos(caixa(T, mk, 0.018, 0.006, 0.006, 0x111111), 0.045, y0 + 0.008, -D / 2 - 0.002));
    g.add(pos(caixa(T, mk, 0.026, 0.006, 0.006, 0x111111), 0.012, y0 + 0.008, -D / 2 - 0.002));
    g.add(pos(caixa(T, mk, 0.012, 0.0015, 0.004, 0xd4af37), 0.045, y0 + 0.008, -D / 2 - 0.0052)); g.add(pos(caixa(T, mk, 0.02, 0.0015, 0.004, 0xd4af37), 0.012, y0 + 0.008, -D / 2 - 0.0052));
    }
    g.add(pos(caixa(T, mk, 0.13, 0.0016, 0.05, 0x14532d), 0, y0 + 0.003, -D / 2 + 0.03));   /* placa de circuito */
    [[0.03, -0.065, 0.012], [-0.02, -0.07, 0.008], [0.0, -0.055, 0.006]].forEach(([x, z, l]) => g.add(pos(caixa(T, mk, l, 0.0015, l, 0x111111), x, y0 + 0.0045, z)));
    /* MECANISMO (traverse): chassi, motor do eixo, cabeça óptica nos trilhos, motor de passo + fuso, cabo flat */
    const yM = y0 + 0.012, zEixo = 0.0;
    g.add(pos(caixa(T, mk, 0.075, 0.0015, 0.12, 0x2b2d31, { metalness: 0.4 }), -0.005, yM - 0.004, -0.005));
    const sp = cil(T, mk, 0.0115, 0.0115, 0.0035, 24, 0xc7cbd0, { metalness: 0.8, roughness: 0.25 }); sp.position.set(0, yM + 0.002, zEixo); g.add(sp);
    const hub = cil(T, mk, 0.0075, 0.0075, 0.004, 20, 0x9ca3af, { metalness: 0.8 }); hub.position.set(0, yM + 0.0055, zEixo); g.add(hub);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, b = new T.Mesh(new T.SphereGeometry(0.0012, 8, 6), mk(0xe5e7eb, { metalness: 0.9 })); b.position.set(Math.cos(a) * 0.0068, yM + 0.0072, zEixo + Math.sin(a) * 0.0068); g.add(b); }
    const mot = cil(T, mk, 0.013, 0.013, 0.006, 20, 0x374151, { metalness: 0.6 }); mot.position.set(0, yM - 0.0018, zEixo); g.add(mot);
    [-0.012, 0.012].forEach((x) => { const tr = cil(T, mk, 0.0013, 0.0013, 0.07, 8, 0xd1d5db, { metalness: 0.9, roughness: 0.2 }); tr.rotation.x = Math.PI / 2; tr.position.set(x, yM + 0.0005, -0.045); g.add(tr); });   /* trilhos */
    const sled = new T.Group(); sled.position.set(0, yM + 0.0012, -0.032); g.add(sled);
    sled.add(pos(caixa(T, mk, 0.03, 0.006, 0.022, 0x111827, { metalness: 0.3 }), 0, 0, 0));
    sled.add(pos(caixa(T, mk, 0.008, 0.002, 0.008, 0x0b0b0b), 0, 0.0035, 0.003));
    const lente = new T.Mesh(new T.SphereGeometry(0.0022, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mk(0x60a5fa, { metalness: 0.2, roughness: 0.05, emissive: 0x0b1e3a })); lente.position.set(0, 0.0045, 0.003); sled.add(lente);
    [-1, 1].forEach((s) => sled.add(pos(caixa(T, mk, 0.003, 0.003, 0.012, 0xb45309), s * 0.009, 0.0035, -0.004)));   /* bobinas do atuador */
    const fuso = cil(T, mk, 0.0011, 0.0011, 0.06, 8, 0xc0c4c8, { metalness: 0.9 }); fuso.rotation.x = Math.PI / 2; fuso.position.set(0.019, yM, -0.045); g.add(fuso);
    for (let k = 0; k < 14; k++) { const r = new T.Mesh(new T.TorusGeometry(0.0013, 0.00025, 4, 10), mk(0x9ca3af)); r.position.set(0.019, yM, -0.073 + k * 0.004); g.add(r); }   /* rosca */
    const pas = cil(T, mk, 0.0045, 0.0045, 0.009, 14, 0x6b7280, { metalness: 0.6 }); pas.rotation.x = Math.PI / 2; pas.position.set(0.019, yM, -0.08); g.add(pas);   /* motor de passo */
    const flat = new T.Mesh(new T.PlaneGeometry(0.012, 0.06), mk(0xf59e0b, { roughness: 0.6 })); flat.rotation.x = -Math.PI / 2; flat.position.set(-0.022, y0 + 0.0042, -0.06); g.add(flat);
    /* engrenagens da gaveta (motor de carga) junto da frente, à esquerda */
    [[-0.06, 0.06, 0.008], [-0.052, 0.072, 0.005], [-0.064, 0.074, 0.004]].forEach(([x, z, r]) => { const e = cil(T, mk, r, r, 0.0025, 16, 0xf3f4f6, { roughness: 0.6 }); e.position.set(x, y0 + 0.006, z); g.add(e); });
    /* FRENTE (bezel): moldura, nome, LED, furo de emergência e botão de ejetar (clique/E abre e fecha) */
    /* o bezel é feito em 4 partes em volta do vão da gaveta (a porta da gaveta fecha o vão) */
    g.add(pos(caixa(T, mk, W + 0.0025, 0.009, 0.007, bezelCor, { metalness: 0.15, roughness: 0.25 }), 0, -H / 2 + 0.0045, zF + 0.0035));
    g.add(pos(caixa(T, mk, W + 0.0025, H - 0.009 - 0.024, 0.007, bezelCor, { metalness: 0.15, roughness: 0.25 }), 0, H / 2 - (H - 0.033) / 2, zF + 0.0035));
    [-1, 1].forEach((s) => g.add(pos(caixa(T, mk, (W + 0.0025 - 0.132) / 2, 0.024, 0.007, bezelCor, { metalness: 0.15, roughness: 0.25 }), s * (0.066 + (W + 0.0025 - 0.132) / 4), -H / 2 + 0.009 + 0.012, zF + 0.0035)));
    const nome = new T.Mesh(new T.PlaneGeometry(0.056, 0.007), new T.MeshBasicMaterial({ map: texBezel(T, it), transparent: true, depthWrite: false })); nome.position.set(-0.04, -H / 2 + 0.0045, zF + 0.0072); g.add(nome);
    const led = caixa(T, mk, 0.003, 0.0016, 0.0008, 0x14532d, { emissive: 0x000000 }); led.position.set(0.035, -H / 2 + 0.0045, zF + 0.0072); led.userData.pcLed = 'hdd'; g.add(led);
    const furo = cil(T, mk, 0.0007, 0.0007, 0.001, 8, 0x000000); furo.rotation.x = Math.PI / 2; furo.position.set(0.045, -H / 2 + 0.0045, zF + 0.0072); g.add(furo);
    const ej = caixa(T, mk, 0.012, 0.0045, 0.002, 0x2a2c31, { metalness: 0.3 }); ej.position.set(0.058, -H / 2 + 0.0045, zF + 0.0076); ej.userData.pcEjetar = true; g.add(ej);
    /* GAVETA (desliza em +z): bandeja com os rebaixos de 120 e 80 mm, o rasgo do mecanismo, a cremalheira e a porta frontal */
    const gav = new T.Group(); gav.userData.pcGaveta = { curso: CURSO }; const k0 = ctx.aberta ? 1 : 0; gav.position.z = k0 * CURSO; g.add(gav);
    const yB = -H / 2 + 0.017, prof = 0.165;
    { const sh = new T.Shape(), w2 = 0.064; sh.moveTo(-w2, 0); sh.lineTo(w2, 0); sh.lineTo(w2, -prof); sh.lineTo(-w2, -prof); sh.closePath();
      const rs = new T.Path(), zc = -(zF - 0.004) + 0.0; rs.moveTo(-0.017, zc - 0.0195); rs.lineTo(0.017, zc - 0.0195); rs.lineTo(0.017, -prof + 0.012); rs.lineTo(-0.017, -prof + 0.012); rs.closePath(); sh.holes.push(rs);   /* rasgo do mecanismo (do centro até o fundo) */
      const fe = new T.Path(); fe.absarc(0, zc, 0.0175, 0, Math.PI * 2, true); sh.holes.push(fe);   /* furo do prato */
      const ge = new T.ExtrudeGeometry(sh, { depth: 0.0022, bevelEnabled: false, curveSegments: 24 }); ge.rotateX(Math.PI / 2); ge.translate(0, yB, zF - 0.001);
      const base = new T.Mesh(ge, mk(0x0e0f11, { roughness: 0.55 })); base.userData.pcBandeja = true; gav.add(base);
      [[0.061, 0.0016], [0.041, 0.0014]].forEach(([r, h]) => { const ri = new T.Mesh(new T.TorusGeometry(r, 0.0011, 4, 64), mk(0x1f2125, { roughness: 0.5 })); ri.rotation.x = Math.PI / 2; ri.position.set(0, yB + h * 0.4, zF - 0.001 + zc); ri.userData.pcBandeja = true; gav.add(ri); });
      for (let i = 0; i < 18; i++) gav.add(pos(caixa(T, mk, 0.0018, 0.002, 0.0028, 0x2a2c31), -0.06, yB - 0.0032, zF - 0.02 - i * 0.0072));   /* cremalheira por baixo */
      [-1, 1].forEach((s) => gav.add(pos(caixa(T, mk, 0.003, 0.004, prof, 0x111214), s * 0.0655, yB - 0.001, zF - 0.001 - prof / 2)));   /* guias laterais */
      /* disco no prato (gira com a gaveta fechada e o PC lendo) */
      if (ctx.disco && DISCOS[ctx.disco]) {
        const dg = new T.Group(); dg.position.set(0, yB + 0.0012, zF - 0.001 + zc); gav.add(dg);
        const dm = new T.Mesh(new T.RingGeometry(0.0075, 0.06, 64, 1), new T.MeshPhongMaterial({ map: texDisco(T, ctx.disco), specular: 0xffffff, shininess: 120, side: T.DoubleSide })); dm.rotation.x = -Math.PI / 2; dm.userData.pcBandeja = true; dg.add(dm);
        dm.geometry.attributes.uv && (() => { const p = dm.geometry.attributes.position, uv = dm.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.12 + 0.5, p.getY(i) / 0.12 + 0.5); uv.needsUpdate = true; })();
        gav.userData.pcDisco = dg;
      }
    }
    const porta = caixa(T, mk, 0.131, 0.0235, 0.0065, bezelCor, { metalness: 0.15, roughness: 0.22 }); porta.position.set(0, -H / 2 + 0.009 + 0.012, zF + 0.0035); porta.userData.pcEjetar = true; gav.add(porta);
    gav.add(pos(caixa(T, mk, 0.12, 0.0006, 0.0004, 0x2f3238), 0, -H / 2 + 0.0215, zF + 0.0069));   /* friso da porta */
    return gav;
  }

  /* ─────────────── interação (chamada pelo pc-3d) ─────────────── */
  /** Abre/fecha a gaveta do drive `slot` do PC `o` (motorizada: precisa do PC energizado). */
  function alternarGaveta(view, o, slot) {
    const st = S().estadoDe(view._map, o) || {}, toast = (m, ty) => { if (window.Utils && Utils.toast) Utils.toast(m, { type: ty || 'ok', duration: 1800 }); };
    if (!st.placaEnergizada) { toast('⏏ A gaveta é motorizada: ligue o PC (com energia) para abrir. Desligado, só pelo furo de emergência.', 'error'); return; }
    const e = estado(o, slot), ab = !e.aberta; gravarEstado(o, slot, { aberta: ab });
    toast(ab ? '⏏ Gaveta aberta' + (e.disco ? ' — ' + DISCOS[e.disco].rotulo : ' (vazia: clique na gaveta para pôr um disco)') : '⏏ Gaveta fechada' + (e.disco ? ': lendo ' + DISCOS[e.disco].rotulo + ' (Arquivos › unidade de DVD)' : ''));
  }
  /** Com a gaveta aberta: troca o disco (nenhum → CD-R → DVD → nenhum). */
  function trocarDisco(view, o, slot) {
    const e = estado(o, slot), toast = (m) => { if (window.Utils && Utils.toast) Utils.toast(m, { duration: 1800 }); };
    if (!e.aberta) { toast('Abra a gaveta primeiro (botão ⏏ no drive).'); return; }
    const prox = ORDEM[(ORDEM.indexOf(e.disco) + 1) % ORDEM.length]; gravarEstado(o, slot, { disco: prox }); S().reconstruir3D(o.id);
    toast(prox ? '💿 ' + DISCOS[prox].rotulo + ' na gaveta' : '💿 Disco retirado da gaveta');
  }
  /** Por quadro: gaveta desliza até o estado gravado (~1 s), disco gira com a gaveta fechada e o PC ligado. */
  function tick(rt, delta) {
    (rt.gavetas || []).forEach((q) => {
      const e = estado(rt.obj, q.slot), alvo = e.aberta ? 1 : 0; if (q.k == null) q.k = alvo;
      if (Math.abs(q.k - alvo) > 1e-3) { q.k += Math.sign(alvo - q.k) * Math.min(Math.abs(alvo - q.k), delta * 1.1); q.g.position.z = q.k * CURSO; }
      const dg = q.g.userData.pcDisco; if (dg && q.k < 0.01 && rt.est && rt.est.placaEnergizada) dg.rotation.y += delta * 40;
    });
  }

  /* ─────────────── sistema operacional: unidade de DVD (somente leitura) ─────────────── */
  function ganchoOS() {
    const P = window.PCOS; if (!P || P._opt273) return !!(P && P._opt273); P._opt273 = true;
    const un0 = P.unidades.bind(P), arqs0 = P._arqs.bind(P), salv0 = P.salvarArquivo.bind(P), apg0 = P.apagarArquivo.bind(P), ren0 = P.renomearArquivo ? P.renomearArquivo.bind(P) : null;
    const opt = (id) => { const m = /^(.*)::o(\d+)$/.exec(String(id)); return m ? { pc: m[1], slot: +m[2] } : null; };
    P.unidades = function (pcId) {
      const l = un0(pcId), o = S() && S().obj(pcId); if (!o || S().classeDe(o.tipo) !== 'desktop') return l;
      const p = S().dadosPC(o).pecas, discos = l.filter((u) => u.tipo === 'disco'), resto = l.filter((u) => u.tipo !== 'disco'), ops = [];
      (p.optico || []).forEach((id, i) => { if (!id) return; const it = C().get('optico', id) || {}, e = estado(o, i), d = e.disco && DISCOS[e.disco];
        ops.push({ id: pcId + '::o' + i, letra: '', rotulo: d && !e.aberta ? d.rotulo : (it.tipo === 'bd' ? 'Unidade de Blu-ray' : 'Unidade de DVD'), tipo: 'optico', aberta: e.aberta, semDisco: !d || e.aberta, disco: it.rotulo }); });
      const letras = 'CDEFGHIJKLMNOPQRSTUVWXY'; let i = discos.length;
      ops.forEach((u) => { u.letra = letras[i++] + ':'; }); resto.forEach((u) => { if (u.tipo === 'pendrive') u.letra = (letras[i++] || 'Z') + ':'; });
      return discos.concat(ops, resto);
    };
    P._arqs = function (id) { const q = opt(id); if (!q) return arqs0(id); const o = S().obj(q.pc); if (!o) return null; const e = estado(o, q.slot), d = e.disco && !e.aberta && DISCOS[e.disco]; return d ? Object.assign({}, d.arquivos) : {}; };
    const so = { ok: false, motivo: 'Disco óptico: somente leitura (CD-R/DVD finalizado).' };
    P.salvarArquivo = function (id, n, t) { return opt(id) ? so : salv0(id, n, t); };
    P.apagarArquivo = function (id, n) { if (opt(id)) return so; return apg0(id, n); };
    if (ren0) P.renomearArquivo = function (id, a, b) { return opt(id) ? so : ren0(id, a, b); };
    P.ejetar = function (id) { const q = opt(id); if (!q) return { ok: false, motivo: 'Não é uma unidade óptica.' }; const o = S().obj(q.pc), v = window.View3D; if (!o) return { ok: false }; if (v && v._map) alternarGaveta(v, o, q.slot); else gravarEstado(o, q.slot, { aberta: !estado(o, q.slot).aberta }); return { ok: true }; };
    return true;
  }
  if (!ganchoOS()) { const t = setInterval(() => { if (ganchoOS()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }

  window.PCOptico = { DISCOS, ORDEM, CURSO, W, H, D, estado, gravarEstado, malha, alternarGaveta, trocarDisco, tick };
})();
