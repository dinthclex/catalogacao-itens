/* =====================================================================================================================
 * js/bios/bios-fonte-377.js — [377ª rodada, lote 10] A LETRA DAS TELAS DE BIOS EM MODO TEXTO (BiosSim377.Fonte)
 *
 * Pedido literal: "Implemente a navegação, o tipo de letra, mesmo a resolução usada."
 *
 * De onde saiu: a letra foi MEDIDA nas fotos e nos vídeos da pasta 'bios'. 90 quadros do vídeo "tela preta" foram endireitados (perspectiva)
 * e somados; cada letra saiu numa grade de 8 colunas por 16 linhas, com as maiúsculas de 10 linhas e as minúsculas de 7: é a letra do modo
 * texto VGA, 80 colunas × 25 linhas = 640 × 400 pontos (o monitor estica para 16:9). O "I" é a versão larga (7 pontos com a haste de 2) e o
 * "v" termina em ponta. As letras acentuadas (português) não aparecem nas fotos: foram montadas com o mesmo traço de 2 pontos.
 *
 * Cada letra: 16 bytes em hexadecimal, a partir da linha indicada; bit 7 = coluna da esquerda.
 * Este arquivo, como os outros de js/bios, é uma função guardada em BIOS377_PARTES: o "simulador de BIOS" exportado leva o texto dela.
 * ===================================================================================================================== */
window.BIOS377_PARTES = window.BIOS377_PARTES || [];
(function (f) { window.BIOS377_PARTES.push(f.toString()); f(); })(function () {
  'use strict';
  const B = window.BiosSim377 = window.BiosSim377 || {}; if (B.Fonte) return;
  /* 'letra linhaInicial bytes' */
  const T = `! 2 183C3C3C1818180018 18|" 1 66666624|# 3 6C6CFE6C6C6CFE6C6C|$ 0 18187CC6C2C07C060686C67C1818|% 4 C2C60C183060C686|& 2 386C6C3876DCCCCCCC76|' 1 30303060|( 2 0C18303030303030180C|) 2 30180C0C0C0C0C0C1830|* 5 663CFF3C66|+ 5 18187E1818|, 9 18181830|- 7 7E|. 10 1818|/ 4 02060C183060C080
0 2 386CC6C6D6D6C6C66C38|1 2 1838781818181818187E|2 2 7CC6060C183060C0C6FE|3 2 7CC606063C060606C67C|4 2 0C1C3C6CCCFE0C0C0C1E|5 2 FEC0C0C0FC060606C67C|6 2 3860C0C0FCC6C6C6C67C|7 2 FEC606060C1830303030|8 2 7CC6C6C67CC6C6C6C67C|9 2 7CC6C6C67E0606060C78
: 4 18180000001818|; 4 1818000000181830|< 3 060C18306030180C06|= 5 7E00007E|> 3 6030180C060C183060|? 2 7CC6C60C1818180018 18|@ 3 7CC6C6DEDEDEDCC07C
A 2 10386CC6C6FEC6C6C6C6|B 2 FC6666667C66666666FC|C 2 3C66C2C0C0C0C0C2663C|D 2 F86C6666666666666CF8|E 2 FE6662687868606266FE|F 2 FE6662687868606060F0|G 2 3C66C2C0C0DEC6C6663A|H 2 C6C6C6C6FEC6C6C6C6C6|I 2 FC3030303030303030FC|J 2 1E0C0C0C0C0CCCCCCC78|K 2 E666666C78786C6666E6|L 2 F06060606060606266FE|M 2 C6EEFEFED6C6C6C6C6C6|N 2 C6E6F6FEDECEC6C6C6C6|O 2 7CC6C6C6C6C6C6C6C67C|P 2 FC6666667C60606060F0|Q 2 7CC6C6C6C6C6C6D6DE7C0C0E|R 2 FC6666667C6C666666E6|S 2 7CC6C660380C06C6C67C|T 2 FCFCB43030303030 3078|U 2 C6C6C6C6C6C6C6C6C67C|V 2 C6C6C6C6C6C6C66C3810|W 2 C6C6C6C6D6D6D6FEEE6C|X 2 C6C66C7C38387C6CC6C6|Y 2 CCCCCCCC783030303078|Z 2 FEC6860C183060C2C6FE
[ 2 3C30303030303030303C|\\ 3 80C0E070381C0E0602|] 2 3C0C0C0C0C0C0C0C0C3C|^ 0 10386CC6|_ 13 FF|\` 0 303018
a 5 780C7CCCCCCC76|b 2 E060607C6666666666 7C|c 5 7CC6C0C0C0C67C|d 2 1C0C0C3C6CCCCCCCCC76|e 5 7CC6FEC0C0C67C|f 2 1C3632307830303030 78|g 5 76CCCCCCCCCC7C0CCC78|h 2 E060606C7666666666E6|i 2 1818003818181818183C|j 2 0606000E06060606060666663C|k 2 E06060666C78786C66E6|l 2 3818181818181818183C|m 5 ECFED6D6D6D6C6|n 5 DC666666666666|o 5 7CC6C6C6C6C67C|p 5 DC66666666667C6060F0|q 5 76CCCCCCCCCC7C0C0C1E|r 5 DC7666606060F0|s 5 7CC660380CC67C|t 2 103030FC30303030361C|u 5 CCCCCCCCCCCC76|v 5 CCCCCCCCCC7830|w 5 C6C6C6D6D6FE6C|x 5 C66C3838386CC6|y 5 C6C6C6C6C6C67E060CF8|z 5 FECC183060C6FE
{ 2 0E18181870181818180E|\u00a6 2 1818181800181818181818|} 2 7018181 80E1818181870|~ 2 76DC
\u00b0 1 386C6C38|\u00a9 2 7C829AA2A2A29A827C|\u00bb 5 D86C361B366CD8|\u00ab 5 1B366CD86C361B|\u00b7 7 1818|\u2022 6 3C7E7E3C`;
  const G = Object.create(null);
  const por = (ch, ini, hex) => { const a = new Uint8Array(16); hex = hex.replace(/\s/g, ''); for (let i = 0; i < hex.length / 2 && ini + i < 16; i++) a[ini + i] = parseInt(hex.substr(i * 2, 2), 16); G[ch] = a; };
  T.split(/\n/).forEach((l) => { l.split(/\|(?=\S \d)/).forEach((x) => { const m = /^(\S) (\d+) ([0-9A-F ]+)$/.exec(x); if (m) por(m[1], +m[2], m[3]); }); });
  por('|', 2, '18181818181818181818 1818'); por(' ', 0, '00');
  /* setas, triângulos e blocos das telas */
  por('\u2191', 2, '183C7E18181818181818'); por('\u2193', 2, '1818181818 18187E3C18'); por('\u2192', 5, '00180CFE0C18'); por('\u2190', 5, '003060FE6030');
  por('\u25ba', 1, '80C0E0F0F8FEF8F0E0C080'); por('\u25c4', 1, '02060E1E3EFE3E1E0E0602'); por('\u25b2', 4, '183C3C7E7EFF'); por('\u25bc', 4, 'FF7E7E3C3C18');
  por('\u2588', 0, 'FF'.repeat(16)); por('\u2591', 0, '1144'.repeat(8)); por('\u2592', 0, '55AA'.repeat(8)); por('\u2584', 7, 'FF'.repeat(9)); por('\u2580', 0, 'FF'.repeat(7)); por('\u2588', 0, 'FF'.repeat(16));
  por('\u00ba', 1, '386C6C6C38007C'); por('\u00aa', 1, '3C6C6C3E007E');
  por('\u221a', 1, '0F0C0C0C0C0CEC6C6C3C1C'); por('\u25a0', 4, '7E7E7E7E7E7E7E');
  /* molduras: traço de 1 ponto na horizontal (linha 7) e de 2 na vertical (colunas 3 e 4), como nas fotos */
  const V = '18', cx = (ch, cima, meio, baixo) => por(ch, 0, cima.repeat(7) + meio + baixo.repeat(8));
  cx('\u2500', '00', 'FF', '00'); cx('\u2502', V, V, V); cx('\u250c', '00', '1F', V); cx('\u2510', '00', 'F8', V); cx('\u2514', V, '1F', '00'); cx('\u2518', V, 'F8', '00');
  cx('\u252c', '00', 'FF', V); cx('\u2534', V, 'FF', '00'); cx('\u251c', V, '1F', V); cx('\u2524', V, 'F8', V); cx('\u253c', V, 'FF', V);
  /* molduras duplas (modelo de duas colunas) */
  const D = (ch, a) => por(ch, 0, a); const v2 = '36';
  D('\u2550', '0000000000FF00FF0000000000000000'); D('\u2551', v2.repeat(16));
  D('\u2554', '0000000000' + '3F3037' + v2.repeat(8)); D('\u2557', '0000000000' + 'FE06F6' + v2.repeat(8)); D('\u255a', v2.repeat(5) + '37303F' + '00'.repeat(8)); D('\u255d', v2.repeat(5) + 'F606FE' + '00'.repeat(8));
  D('\u2560', v2.repeat(5) + '373037' + v2.repeat(8)); D('\u2563', v2.repeat(5) + 'F606F6' + v2.repeat(8)); D('\u2566', '0000000000FF00F7' + v2.repeat(8)); D('\u2569', v2.repeat(5) + 'F700FF' + '00'.repeat(8));
  D('\u256a', '18'.repeat(5) + 'FF00FF' + '18'.repeat(8)); D('\u255f', v2.repeat(7) + '37' + v2.repeat(8)); D('\u2562', v2.repeat(7) + 'F7' + v2.repeat(8)); D('\u2564', '0000000000FF00FF' + '18'.repeat(8)); D('\u2567', '18'.repeat(5) + 'FF00FF' + '00'.repeat(8));
  /* acentos: minúscula com o acento nas linhas 2 e 3; maiúscula encolhida para as linhas 4 a 11, acento em 0 e 1 */
  const AC = { '\u0301': [0x0C, 0x18, 0x30], '\u0300': [0x60, 0x30, 0x18], '\u0302': [0x10, 0x38, 0x6C], '\u0303': [0x00, 0x76, 0xDC], '\u0308': [0x00, 0xCC, 0xCC] };
  const juntar = (ch) => {
    const d = ch.normalize('NFD'); if (d.length !== 2) return null; const b = G[d[0]], s = d[1]; if (!b) return null; const o = new Uint8Array(16);
    if (s === '\u0327') { o.set(b); o[12] = 0x18; o[13] = 0x0C; o[14] = 0x78; return o; }   /* cedilha */
    const ac = AC[s]; if (!ac) return b;
    if (d[0] === d[0].toLowerCase()) { o.set(b); if (d[0] === 'i') { o[2] = o[3] = 0; } o[1] = ac[0]; o[2] = ac[1]; o[3] = ac[2]; return o; }
    /* maiúscula: tira 2 linhas repetidas do miolo (4 e 8) para caber o acento */
    const li = [2, 3, 5, 6, 7, 9, 10, 11]; li.forEach((l, i) => { o[4 + i] = b[l]; }); o[0] = ac[0]; o[1] = ac[1]; o[2] = ac[2]; return o;
  };
  const VAZIO = new Uint8Array(16);
  /** 16 bytes da letra (as acentuadas são montadas na 1ª vez) */
  const glifo = (ch) => { let g = G[ch]; if (g) return g; g = juntar(ch) || (ch.charCodeAt(0) > 126 ? null : G['?']) || VAZIO; G[ch] = g; return g; };
  B.Fonte = { glifo, W: 8, H: 16, tem: (ch) => !!G[ch] || !!juntar(ch) };
});
