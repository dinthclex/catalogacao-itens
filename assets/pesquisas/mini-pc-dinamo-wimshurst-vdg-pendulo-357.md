# 185. Mini PC "Tiny", dínamo didático à manivela, placa de lâmpadas, máquina de Wimshurst, gerador de Van de Graaff e pêndulo simples — [357ª, lote C3]

Pedido (trechos, verbatim): "Implemente o mini PC ... deve ter os mesmos recursos dos outros PCs ... a fonte é externa ... não use a marca real";
"o dínamo didático à manivela ... Deve ser funcional, acender uma lâmpada ... Deve ter um objeto com lâmpadas incadescentes em uma placa";
"Máquina de Wimshurst. O diâmetro da roda é de 30cm e com 3,5mm de espessura ..."; "pesquise por outros e implemente no nosso projeto. Todos funcionais.";
"Sobre os objetos de ensino de física, faça o modo estudo deles, no estilo do feito para o monitor de tubo."

## Mini PC (tipo `pc_mini`, js/pc/mini-pc-357.js)
- Medidas das fotos: 17,9 × 18,2 × 3,4 cm, deitado; carcaça metálica em dois "U" (o de cima sai com o painel da frente depois de tirar 1 parafuso atrás).
- Frente (fictícia **Orvento OrbiCentre**): liga/desliga com LED, entrada de microfone, saída de fone, 2 USB 3.0. Traseira: entrada da fonte externa (DC), 2 DisplayPort, VGA, 4 USB, RJ45.
- Por dentro (tampa aberta): placa compacta, processador com dissipador de cobre, **tubo de calor** até as aletas da grade de trás, **ventoinha radial** (gira quando ligado), pente SO-DIMM e SSD M.2.
- No simulador: classe `desktop` (boot, monitor pelo cabo, rede, USB); peças de fábrica em `PRESETS.pc_mini` (sem placa de vídeo; cooler baixo `cl_blower_tiny` de 22 mm — o gabinete aceita no máximo 25 mm).
- Fonte externa: objeto `fonte-mini-pc-357` ("tijolo" de 65 W com cabo).

## Dínamo didático à manivela (`dinamo-357`) e placa de lâmpadas (`placa-lampadas-357`)
- Medidas do pedido: base 69,9 × 22 × 2,7 cm a 3,9 cm do chão; pés "bola torneada" Ø 4 cm (bola achatada + gargalo com friso); roda Ø 41,7 × 2,3 cm com 5 raios curvos e manivela de madeira; correia de 2,3 cm.
- Polia do induzido estimada em Ø 5 cm → relação 8,34 : 1 (o induzido gira 8,3× mais rápido que a manivela).
- Modelo elétrico: E = k·n (k ≈ 0,9 V por volta/s do induzido) → 1 volta/s na manivela ≈ 7,5 V. Saída **CC** (comutador — anel de Gramme, 1871) ou **CA** (anéis), de frequência = rotação do induzido.
- Lâmpadas de 6 V / 0,3 A: brilho ∝ (V/Vn)²; em série a tensão se divide pelo número de lâmpadas.

## Máquina de Wimshurst (`wimshurst-357`)
- Medidas do pedido: 2 discos de Ø 30 cm × 3,5 mm a 5 mm um do outro; base 35,1 × 20,1 × 1,9 cm a 3 mm do chão.
- Funcionamento (máquina de influência): discos girando em sentidos opostos, setores metálicos, barras neutralizadoras a 90° com escovas, pentes coletores, garrafas de Leyden e centelhador.
- Simulação: a tensão sobe em direção a ~55 kV por volta/s com constante de tempo maior quando as garrafas estão ligadas; rompe o ar a ~3 kV/mm → faísca entre as esferas (mais grossa com as garrafas).

## Gerador de Van de Graaff (`van-de-graaff-357`) e pêndulo simples (`pendulo-357`)
- Van de Graaff escolar: esfera de Ø 25 cm, coluna isolante com correia, motor no pé, esfera de descarga a uma distância ajustável; faísca quando o campo passa de ~3 kV/mm.
- Pêndulo: fio até 90 cm, ângulo de soltura e gravidade (Terra, Lua, Marte, Júpiter); integra θ'' = −(g/L)·sen θ (com amortecimento leve); período T = 2π√(L/g) para pequenas oscilações.

## Modo estudo (estilo do monitor de tubo: abas, câmera lenta, roteiro guiado)
- Dínamo: espira no campo do ímã (CA × CC pelo comutador) e energia da manivela à lâmpada (lei de Lenz).
- Wimshurst: discos/setores/escovas e garrafa de Leyden + faísca. Van de Graaff: a correia leva a carga. Pêndulo: período. Mini PC: por dentro.

## Fontes
- Wimshurst: https://en.wikipedia.org/wiki/Wimshurst_machine · https://www.coe.ufrj.br/~acmq/whyhow.html · https://physics.anu.edu.au/engage/outreach/_files/Wimshurst.pdf
- Dínamo de Gramme: https://en.wikipedia.org/wiki/Gramme_machine · https://nationalmaglab.org/magnet-academy/history-of-electricity-magnetism/museum/gramme-dynamo-1871/ · https://physics.kenyon.edu/EarlyApparatus/Electricity/Generator/Generator.html
- Van de Graaff: https://science.howstuffworks.com/transport/engines-equipment/vdg3.htm · https://hackaday.com/2017/02/16/how-a-van-de-graaff-generator-works
