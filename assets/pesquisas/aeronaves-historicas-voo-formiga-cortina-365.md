# 237 — Aviões históricos (14-bis, Wright Flyer, Blériot XI, planador de Otto Lilienthal), modelo simples de voo, dirigíveis, formiga robô e cortinas de duas folhas (365ª, lote 6)

Fontes consultadas: Wikipedia (Santos-Dumont 14-bis; Lilienthal Normalsegelapparat), Smithsonian NASM (Lilienthal glider,
A19060001000), Otto-Lilienthal-Museum Anklam (olma/e213), This Day in Aviation (23/10/1906), além de dados técnicos conhecidos.

## 14-bis (Santos-Dumont, 1906)
- Estrutura de **bambu** e pinho, juntas de **alumínio**, entelagem de **seda japonesa** envernizada, estais de **corda de piano** (aço).
- Asas em **células de Hargrave** (caixas de pipa): 3 de cada lado, com **diedro** de ~10°; envergadura ~11,5 m, comprimento ~9,7 m.
- Na frente, uma célula-**canard** presa ao nariz por uma **junta universal (cardã)**: inclina para cima/baixo (profundor) e gira para os
  lados (leme) — é a parte móvel que "direciona o vento". O piloto ia **em pé** num cesto de vime e comandava por cabos.
- Motor **Antoinette V8 50 cv** atrás, hélice propulsora de ~2,5 m (pás de alumínio em braços de aço). Trem: 2 rodas de bicicleta com **eixo**
  e amortecedores, mais um patim de madeira sob o nariz.
- 23/10/1906: ~60 m; 12/11/1906: 220 m a ~41 km/h (já com **ailerons octogonais** nas células de fora).
- No app: as células, as nervuras, os estais em X, a viga em caixa da fuselagem, o canard com garfo e cardã (parte `canard365`), o cesto pendurado
  por 4 varetas, o V8 com escapes, as rodas com raios e o eixo entre elas, o patim; ailerons `aileron365:e|d`.

## Wright Flyer (1903)
- Abeto (spruce) e freixo, entelagem de musselina, estais de aço. Profundor **duplo na frente** e leme **duplo atrás**.
- Motor de **4 cilindros em linha, deitado**, ~12 cv, refrigerado a água: radiador vertical preso num montante, tanque de gasolina pendurado,
  volante na frente; **2 correntes de bicicleta** em tubos-guia até as **2 hélices de 2,6 m contra-rotativas** (uma corrente cruzada em "8").
- Piloto **deitado** num **berço de quadril**: deslizando o quadril, torce as asas (warping) e move o leme ao mesmo tempo. Esquis; decolava de
  um trilho contra o vento (~40 km/h de vento em Kitty Hawk).
- No app: partes `profundor365`, `leme365`, `berco365`; hélices giram em sentidos opostos.

## Blériot XI (1909)
- Fuselagem em treliça de freixo com estais; asa com torção por cabos; **cabana (pilone)** acima da asa com cabos de cima, e **cabos de baixo
  presos ao quadro do trem** (antes ficavam soltos no ar); Anzani 3 cilindros em leque, 25 cv, hélice tratora; **roda de cauda**.

## Planador de Otto Lilienthal ("Normalsegelapparat", 1894)
- Envergadura 6,7 m, ~13 m², ~20 kg; **costelas de salgueiro** irradiando do ombro como a asa do morcego (dobrável para guardar), longarina de
  bambu, entelagem de algodão ("Shirting") encerado; cauda com deriva e **profundor articulado** (sobe para evitar o mergulho).
- O piloto se pendura pelos **antebraços** e controla **deslocando o corpo** (quadril e pernas) — para a frente, para trás e para os lados.
  Decolava **correndo morro abaixo contra o vento** (Fliegeberg, 15 m). Mais de 2 000 voos, até ~250 m.
- No app: "ossos" do piloto (`tronco365`, `quadril365:e|d`, `joelho365:e|d`): as pernas correm na decolagem e, no ar, o corpo balança com o comando.

## Modelo de voo usado (arcade, estável)
- O profundor escolhe o **ângulo de ataque** α; fator de carga n = (V/Vestol)² · α / αmáx (αmáx = 0,25 rad); acima de 0,30 rad a asa **estola**.
- A trajetória γ muda com (g/V)·(n·cos φ − cos γ); a curva é coordenada (ψ̇ = g·n·sen φ / V); arrasto ∝ V² até a velocidade máxima a pleno.
- **Estabilidade**: sem comando, α vai para o valor que traz γ de volta a zero (limitado a 0,22 rad, margem do estol) — como um avião bem
  compensado; sem motor ele plana descendo com L/D da ficha (Lilienthal ≈ 3,6).
- Chão: atrito de rolagem cai à medida que a asa sustenta o peso; decola quando n > 1; o chão é o do mapa (relevo/topo dos objetos), então
  é possível **saltar de um morro**; pouso duro acima de 3,5 m/s de descida, inclinado ou de nariz.
- Fichas: 14-bis Vestol 34 km/h / máx 45; Wright 34 / 49 com vento de frente de 16 km/h; Blériot 50 / 76; Lilienthal 31 com vento de 16 km/h.

## Dirigíveis
- Gôndolas/cabines ocas com janelas, painel, rodas de leme e assentos; a cabine do Zeppelin passa a ficar presa ao casco (antes flutuava 3 m
  abaixo); no Zeppelin NT as hélices laterais ficam **atrás** da nacele, dentro do anel (não cruzam mais o pilone); cabos mais grossos (não
  "pontilham" ao longe).

## Formiga robô e formigueiro
- Formiga: cabeça (antenas **cotoveladas** — escapo + funículo — e mandíbulas), mesossoma com 3 pares de pernas, **pecíolo** e gáster.
- Marcha em **tripé alternado**: dianteira e traseira de um lado + a do meio do outro lado se movem juntas (sempre 3 pés no chão).
- No app: E no formigueiro (ou botão no painel) usa a formiga robô (a do mapa, se houver perto, ou uma emprestada); 3ª pessoa por padrão,
  V troca para os olhos do robô; ela sobe o monte acompanhando a inclinação e desce pelos olheiros até as câmaras.

## Cortinas de duas folhas
- Cada folha presa na sua ponta do varão; ao abrir, recolhe-se franzindo (largura × 0,22, dobras × 2,3) em ~1,2 s; o vento (massa-mola)
  continua agindo, menos no pano recolhido (−60 %).
