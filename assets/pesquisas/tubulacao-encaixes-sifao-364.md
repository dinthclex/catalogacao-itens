# 231 — Tubulação com encaixes (conectores), fluxo de água, sifão sanfonado, buchas/luvas de redução e borracha de vedação (364ª rodada, lote F)

Pesquisa feita em 13/12/2026 para o lote F da 364ª rodada (páginas lidas; resumo em português).

## Como os programas e os jogos ligam tubos
- **Autodesk, "About Connectors in Families" (Revit)** (https://help.autodesk.com/cloudhelp/2018/ENU/Revit-Customize/files/GUID-F9FCBE97-55AE-4263-8AF7-6D6F8EA68B6A.htm): as famílias (peças) levam CONECTORES presos numa face; a seta do conector mostra de onde a outra peça encaixa, então a orientação tem de estar certa; ligar conectores define o fluxo através da família; o primeiro conector de um tipo é o "principal".
- **Satisfactory Wiki, "Pipelines"** (https://satisfactory.wiki.gg/wiki/Pipelines): cada trecho de tubo tem duas pontas e cada ponta liga a uma máquina, a um suporte ou a uma junção/bomba/válvula; o volume de cada trecho vem do comprimento; o fluido enche primeiro os trechos mais baixos e precisa de "head lift" (altura) para subir; a rede pode ser esvaziada por trecho ou inteira.
- Uso no app: cada peça declara portas {posição, direção para fora, bitola, ponta}; ligação = portas coincidentes (≤ 1,2 cm), apontando uma contra a outra, compatíveis; o sistema é o grafo das peças ligadas; a água anda pelo grafo a partir das fontes (registro aberto, pia com torneira aberta), para em registro fechado/tampão/plugue e derrama na ponta livre. Limitação assumida: a água não considera a altura (não há "head lift" nem enchimento por gravidade).

## Sifão sanfonado e vedação
- **Wavin, ficha técnica "Sifão"** (https://mediahub.wavin.com/m/3258ae7aff615ab9/original/FT-Sifao.pdf): sifão extensível com entrada 7/8", 1¼" ou 1½" (lado da válvula) e saída DN 40 ou DN 50 (lado da parede); comprimento ≈ 330 a 700 mm; copo extensível 235 a 400 mm; a sobreporca leva uma junta (borracha) de vedação na entrada; formar a curva em "U" para ter o fecho hídrico de 50 mm; a ponta (luneta) pode ser cortada para DN 48/40/38; testar abrindo a torneira e reapertar se vazar.
- Uso no app: o sifão tem as duas pontas como portas flexíveis (aceitam 32 a 50 mm e as roscas de 1¼"/1½"); ao chegar perto de uma porta, a ponta ESTICA até ela (até 70 cm entre as pontas) e o corpo forma o "U"; cada ponta tem a sobreporca com rosca e a borracha de vedação (opção no painel: sem ela a junta pinga).

## Luvas e buchas de redução
- **AECweb, "Bucha de redução curta PVC"** (https://www.aecweb.com.br/produto/bucha-de-reducao-curta-pvc/140366): bucha de redução curta soldável em PVC, bitolas 25×20, 32×25, 40×32, 50×40, 60×50 e 85×75 mm; existe também a bucha de redução longa.
- Uso no app: modelos de luva de redução soldável, luva de redução roscável (fêmea × fêmea), luva soldável e com rosca (LR, mista), bucha de redução curta e longa (soldável), bucha de redução roscável (macho × fêmea) e niple de redução (macho × macho); em todos o diâmetro de cada lado e o tipo de cada ponta são escolhidos no painel do objeto. A janela de ligações sugere a peça certa quando duas bitolas diferentes encostam.

## Medidas usadas
- Diâmetros externos: soldável 20/25/32/40/50/60/75 mm, esgoto DN 100 = 110 mm; roscas BSP ½" 21,3 mm, ¾" 26,9 mm, 1" 33,7 mm, 1¼" 42,4 mm, 1½" 48,3 mm (tabelas de tubo de aço/BSP); parede ≈ 7,5 % do diâmetro (mín. 1,6 mm); bolsa: 0,9 × diâmetro de profundidade (18 a 60 mm) e 3,5 mm de parede.
