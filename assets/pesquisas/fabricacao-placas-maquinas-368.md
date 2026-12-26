# 249 — Fabricação caseira e semi-industrial de placas de circuito: processos e máquinas (368ª rodada, lote 6)

## O que já existia no app
- 281ª rodada: **Fresadora CNC 3018** e **Estação automatizada de solda/teste/reparo** (js/eletronica/fabricacao.js), que fabricavam a PCB das protoboards. Agora o painel delas também lista as placas da Bancada de eletrônica.
- Novo: **🛠️ Fábrica de placas** (js/eletronica/fabrica-placas-368.js): trilhas (roteador automático + à mão), fabricar (CNC ou química), furar, soldar, testar.

## Processo 1 — fresagem por isolação (CNC)
1. Cortar a placa virgem (guilhotina, ou fresa de contorno no fim).
2. Limpar o cobre (palha de aço fina/esponja abrasiva + álcool isopropílico) e prender a placa plana (fita dupla face na mesa de sacrifício). Nivelar a altura (autolevel por sonda).
3. Isolar: fresa em V de 20–30° (ponta 0,1–0,2 mm), profundidade ~0,05–0,1 mm, avanço baixo (~60–150 mm/min) e rotação alta (10 000 rpm ou mais no fuso 775 da 3018). Gerber → G-code (FlatCAM e similares).
4. (Opcional) Raspar o cobre que sobra com fresa de topo de 1 mm, para não haver ilhas soltas.
5. Furar: broca de 0,8 mm para componentes comuns e de 1,0–1,2 mm para bornes, relés e barras de pinos. Brocas finas quebram com avanço alto ou placa que se mexe.

## Processo 2 — corrosão química
1. Cortar e limpar o cobre (a gordura dos dedos impede a corrosão).
2. Máscara: toner de impressora a laser em papel couchê/transferência, passado com ferro ou **laminadora** a ~180 °C. Outra opção é placa fotossensível ou filme seco, exposto na **insoladora UV** e revelado.
3. Corroer no **percloreto de ferro**. Morno (40–50 °C) e agitado (bomba de ar com difusor, no **tanque vertical**), leva ~10–30 min. Frio e parado, demora bem mais. Persulfato de sódio é a alternativa mais limpa, ~40–50 °C.
4. Tirar o toner com acetona, lavar e furar na **furadeira de bancada** (micro retífica no suporte).
5. Descarte: o percloreto usado é resíduo perigoso (cobre dissolvido) e não vai para o ralo.

## Solda
- **Estação de solda** com controle de temperatura (~330–350 °C para estanho 60/40, ~350–380 °C sem chumbo), ponta limpa na esponja úmida ou na lã de latão, fluxo. **Ar quente** para retrabalho SMD.
- **Solda por onda** (PTH em série): fluxador → preaquecimento (~100–130 °C) → onda de estanho (~250–260 °C) com a esteira inclinada a ~1–1,5 m/min.
- **Forno de refusão** (SMD): pasta de solda + perfil de temperatura (preaquecimento, imersão, pico ~217–245 °C, resfriamento).

## Teste
- Continuidade com o multímetro: cada rede ligada, redes diferentes isoladas (sem curto), e toda junta soldada. A estação automatizada (281ª) faz isso com pontas de prova e conserta solda fria, curto e trilha faltando.

Fontes: [JLCPCB — Comparing PCB Etching Techniques](https://jlcpcb.com/blog/comparing-pcb-etching-techniques); [DigiKey Maker.io — Chemical Etching](https://www.digikey.com/en/maker/blogs/2024/deep-dive-into-pcb-manufacturing-techniques-chemical-etching); [Hackaday — Toner transfer](https://hackaday.com/2016/09/12/take-your-pcbs-from-good-to-great-toner-transfer); [Wikipedia — PCB milling](https://en.wikipedia.org/wiki/PCB_milling); [Hackaday — Why etch when you can mill](https://hackaday.com/2018/01/04/guide-why-etch-when-you-can-mill); [Fab Academy 2024 — PCB milling](https://fabacademy.org/2024/labs/bangor/assignments/week05/).
