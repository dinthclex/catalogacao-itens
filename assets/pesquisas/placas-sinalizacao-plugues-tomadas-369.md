# 253. Placas de sinalização e padrões de plugue/tomada (369ª, lote 6)

## Placas de segurança (NBR 13434-2 / instruções técnicas dos bombeiros)
- **Proibição** (vermelho e branco, símbolo preto): círculo com barra a 45°, ex.: proibido fumar (Ø 19,7 cm, anel de 1,8 cm, como na foto), não use o elevador em caso de incêndio.
- **Alerta** (amarelo e preto): triângulo, ex.: risco de choque elétrico (base de 29,9 cm, como na foto), atenção.
- **Orientação e salvamento** (verde e branco, fotoluminescente): saída de emergência com a pessoa correndo, porta e seta (23,9 × 12,5 cm, como nas fotos), SAÍDA, escada de emergência, ponto de encontro, indicador de andar (19,9 × 19,9 cm, contornos 4,5 / 5 / 5 mm), porta corta-fogo.
- **Equipamentos de combate** (vermelho e branco, fotoluminescente): extintor (20 × 20 cm), hidrante/mangotinho, alarme (acionador manual). As placas de extintor ficam a 1,80 m do chão (base).
- **Obrigação** (azul e branco): uso de EPI (óculos). Acessibilidade: símbolo internacional de acesso em azul.
- O filete branco interno e o texto miúdo com a norma e o lote aparecem nas placas das fotos; o símbolo de reciclagem fica no canto.
- Fontes: [IT 15 — Bombeiros MG](https://www.bombeiros.mg.gov.br/images/stories/dat/it/it%2015.pdf), [NT 2-05 — CBMERJ (2023)](https://www.cbmerj.rj.gov.br/wp-content/uploads/2024/05/NT2-05_3Edio_2023.pdf), [IT 05 parte III — Bombeiros PA](https://www.bombeiros.pa.gov.br/wp-content/uploads/2021/04/IT-05-Parte-III-SINALIZACAO-DE-EMERGENCIA.pdf).

## Identificação de sala e banheiro (fotos)
- Placa em duas partes: em cima 15,1 cm (verde na sala, com o setor; clara com o pictograma no banheiro), filete branco de 3 mm e embaixo azul-marinho com o número ou "SANITÁRIO MASCULINO" e o nome do instituto.

## Plugues e tomadas
- **Antigo (o da foto)**: dois pinos chatos paralelos e terra redondo (o "americano", tipo NEMA 5-15), comum em instalações anteriores a 2011.
- **NBR 14136**: pinos redondos de 4 mm (10 A) ou 4,8 mm (20 A), tomada em rebaixo. O plugue de 10 A entra na tomada de 20 A; o de 20 A não entra na de 10 A.
- **Schuko (CEE 7/4)**: dois pinos redondos e terra por contatos laterais.
- **Industrial IEC 60309**: 2P+T 16 A azul (200–250 V), com trava e tampa.
- Na foto, o cabo da mesa vai numa tomada pendente: eletroduto do perfilado do teto e uma tábua de madeira com a tomada; a mesa tem um gancho na perna para guardar o cabo enrolado.

## No app
`js/objetos/placas-tomadas-369.js`: tipos `placa369` (27 modelos, texto/cores/fixação/fotoluminescente, ✏️ Editar no Escritório) e `tomada369` (pendente, de sobrepor, de piso; 5 padrões). Mesas 25/26: padrão do plugue, gancho, cabo enrolado e "➕ Colocar a tomada deste plugue". O simulador de PC recusa plugue e tomada de padrões diferentes.
