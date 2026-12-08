# Pesquisa da 284ª rodada (24/10/2026)

## 1. Por que medir certo: desabamentos por erro de medida ou de cálculo (documentação da Trena — "Medida estimada")
Base da documentação da medida (📏 Trena → 📘 Documentação) e das três bandeiras: **Medida em loco** (amarela, padrão — conferida no local),
**Medida estimada** (vermelha, ≈ — tirada de foto, planta antiga ou "a olho"; precisa ser conferida antes de virar projeto ou compra) e
**Medida de referência** (roxa, ⌖ — cota de outra fonte usada como base: nível, eixo, divisa, projeto aprovado).

| Caso | O que aconteceu | Lição para quem mede |
|---|---|---|
| **Ponte de Quebec (Canadá, 1907)** | O vão foi aumentado de 1 600 para 1 800 pés sem refazer o cálculo do peso próprio; o peso real ficou ~20 % acima do adotado e as cordas inferiores comprimidas flambaram durante a montagem: 75 mortos. | Uma medida (o vão) mudou e o resto continuou valendo "estimado". Mudou a medida, refaz a conta. |
| **Hotel Hyatt Regency (Kansas City, EUA, 1981)** | As passarelas suspensas eram para pendurar num tirante contínuo; na obra o detalhe virou dois tirantes, dobrando a carga na porca/viga da passarela de cima; a ligação já era subdimensionada. 114 mortos. | Detalhe "parecido" não é o mesmo detalhe: a medida/ligação executada tem de ser a do projeto (ou recalculada). |
| **Ponte de Laufenburg (Alemanha–Suíça, 2003)** | A Alemanha usa o "nível do Mar do Norte" e a Suíça o "nível do Mediterrâneo" (≈ 27 cm de diferença). A correção foi aplicada com o sinal trocado e os dois lados chegaram ao meio com **54 cm** de desnível; deu para corrigir antes de concluir. | É o exemplo da "Medida de referência": duas referências diferentes, e o sinal de uma correção, mudam tudo. Anote de onde vem a cota. |
| **Viaduto Batalha dos Guararapes (Belo Horizonte, 2014)** | Viaduto em construção na Av. Pedro I desabou sobre carros e um ônibus (2 mortos, 23 feridos); a Polícia Civil confirmou **erro de cálculo** no projeto do pilar/bloco de apoio (armadura insuficiente). | Uma conta errada no papel vira peso real na obra. Medidas e cálculos precisam de conferência independente. |

Resumo usado na documentação: medida estimada é útil para começar, mas **não pode** ser a base de corte, compra ou cálculo sem ser
conferida em loco; quando a medida vem de outra referência (nível, eixo, projeto), marque como referência e anote qual é.

## 2. Rufo e pingadeira de alumínio (novo objeto)
- **Como os fabricantes vendem**: pelo **"corte"** — a largura da chapa plana antes de dobrar (o desenvolvimento do perfil). Cortes usuais:
  **25, 28, 30, 33 e 50 cm** (SINAPI 1113 — rufo externo/interno corte 33; 1114 — rufo interno corte 50; 1116 — rufo externo corte 25;
  40873 — rufo interno/externo corte 25), em **barras de 2, 3 ou 6 m**; dobradeiras fazem peças de até 10 m sem emenda (Metal Calhas).
- **Materiais**: alumínio, aço galvanizado/galvalume, zinco, cobre ou inox; chapa usual **0,5–0,65 mm** (caderno de encargos da PBH,
  cap. 8, para calhas e rufos). Emendas por **transpasse ≥ 5 cm** com rebite e selante; fixação com bucha/parafuso e selante PU.
- **Tipos** (Metal Calhas, AECweb/fabricantes):
  - **Rufo interno** — embutido na alvenaria (friso no reboco), evita infiltração na junta telhado × parede.
  - **Rufo externo / de encosto** — fixado na face da parede por cima das telhas, com friso na parede e aba sobre a telha.
  - **Rufo pingadeira / capa de muro** — cobre o topo do muro/platibanda, com caimento (2–5 %) e abas laterais terminando na
    **pingadeira** (dobra a 45° para fora), que faz a gota cair longe da parede (evita o escorrido e as manchas).
  - **Rufo capa** — cumeeira (duas abas na inclinação do telhado).
  - **Pingadeira de beiral / testeira** — contorno do telhado: aba sobre a telha + aba vertical cobrindo a testeira + pingadeira.
- **Implementação**: perfil dobrado com espessura real varrido ao longo de um contorno (reto, L, U ou retangular = contorno do telhado), cantos
  em esquadria; recortes por parte (seção inteira, lado de fora, de dentro ou topo); emendas aparentes a cada barra; tampas de cabeceira; e a
  **chapa de prolongamento** nas pontas, no plano da seção (perpendicular à linha do contorno e à extensão da peça), saindo para fora.
  O painel mostra o corte calculado e o corte comercial mais próximo.

## 3. Mobilidade de veículos para simulação (rodas do caminhão "patinando")
- **Rolamento sem escorregamento**: a velocidade do ponto de contato é zero, então a rotação da roda é Δθ = d / R, onde d é o
  deslocamento do centro da roda na direção em que ela aponta (LibreTexts — Rolling motion).
- **Corpo rígido**: o deslocamento de cada roda vem do deslocamento do veículo + a rotação dele: v_roda = v + ω × r (a roda de dentro da
  curva anda menos que a de fora; no modelo de bicicleta/Ackermann só as dianteiras esterçam) — modelo "unicycle/bicycle" (MathWorks).
- O erro anterior era girar todas as rodas pela velocidade **comandada** (do robô/trânsito), mesmo quando o caminhão não andava aquilo
  (freado por colisão, parado na rota) — o que aparece como roda "patinando". A rotação agora sai do deslocamento real de cada roda a cada
  quadro (e não gira em teletransporte). Patinagem de verdade (escorregamento longitudinal, fórmula de Pacejka) fica para quando houver
  tração/atrito simulados (fórum GameDev.net — wheel angular velocity / slip).

## Fontes
- IOP Spark — "Not a level playing field" (ponte de Laufenburg): https://spark.iop.org/not-level-playing-field
- Wikipedia — Laufenburg (Baden): https://en.wikipedia.org/wiki/Laufenburg_(Baden)
- Estado de Minas — Polícia Civil confirma erro de cálculo no viaduto da Pedro I: https://www.em.com.br/app/noticia/gerais/2014/08/28/interna_gerais,563364/policia-civil-confirma-que-houve-erro-de-calculo-na-obra-do-viaduto-que-desabou-na-pedro-i.shtml
- Engineers Ireland — The Quebec Bridge collapse: a preventable failure: https://www.engineersireland.ie/Engineers-Journal/Civil/the-quebec-bridge-collapse-a-preventable-failure-part-1
- NIST — Investigation of the Kansas City Hyatt Regency walkways collapse (NBSIR 82-2465): https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir82-2465.pdf
- Metal Calhas — Rufos e pingadeiras: https://metalcalhas.com.br/rufos-pingadeira/
- Galvo Calhas — Rufo de muro / rufo pingadeira corte 30 (2 m): https://www.galvocalhas.com.br/calhas-rufos-e-condutores/rufo-de-muro-rufo-pingadeira-galvanizado-corte-30-e-2-metros
- AECweb — Rufo pingadeira (barras de 2 e 3 m, galvanizado e alumínio): https://www.aecweb.com.br/produto/rufo-pingadeira/137918
- AECweb — Rufo de encosto com pingadeira: https://www.aecweb.com.br/produto/rufo-de-encosto-com-pingadeira/112695
- Orçamentor (SINAPI 1114 — rufo interno corte 50): https://orcamentor.com/insumo/1114/
- Orçamentor (SINAPI 1113 — rufo externo/interno corte 33): https://orcamentor.com/insumo/1113/
- Orçamentor (SINAPI 1116 — rufo externo corte 25): https://orcamentor.com/insumo/1116/
- Prefeitura de Belo Horizonte — Caderno de encargos, cap. 8 (coberturas, calhas e rufos): https://prefeitura.pbh.gov.br/sites/default/files/estrutura-de-governo/obras-e-infraestrutura/cap08-25-07-31_0.pdf
- GameDev.net — Car physics: wheel angular velocity and wheel spin: https://gamedev.net/forums/topic/719655-car-physics-wheel-angular-velocity-and-wheel-spin
- LibreTexts — Rolling motion (rolamento sem escorregamento): https://phys.libretexts.org/Courses/Berea_College/Introductory_Physics%3A_Berea_College/12%3A_Rotational_Energy_and_Momentum/12.02%3A_Rolling_motion
- MathWorks — Mobile robot kinematics equations (unicycle, bicycle, Ackermann): https://www.mathworks.com/help/robotics/ug/mobile-robot-kinematics-equations.html
