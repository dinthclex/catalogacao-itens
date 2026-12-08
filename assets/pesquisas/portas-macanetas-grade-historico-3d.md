# Maçanetas e furo do trinco, porta de grade no mesmo marco, ângulo de abertura e histórico das adições no 3D — [334ª]

Notas de pesquisa da 334ª rodada (08/11/2026). Medidas reais em metros; marcas fictícias.

## 1. Maçanetas e fechaduras

- **Distância de broca ("máquina"):** é a distância da borda da folha até o eixo da maçaneta e do cilindro. Nas fechaduras vendidas no Brasil as mais comuns são 40 mm e 55 mm. O app usa 55 mm.
- **Altura:** a maçaneta fica em torno de 1,0 m do chão.
- **Tipos no app:**
  - alavanca com roseta;
  - alavanca com espelho (placa comprida com o furo da chave);
  - bola;
  - puxador de barra.
- **Furo do trinco:** quando se tira uma fechadura tubular, ficam um furo grande na face (cerca de 54 mm) e um furo menor na borda, por onde passa o trinco (cerca de 22 mm). O app desenha esses dois furos quando se escolhe "sem maçaneta" com "furo do trinco".

## 2. Porta de grade na frente de outra porta

Medidas da foto (dadas pelo usuário): marco de madeira com 150,5 cm de largura e 218,5 cm de altura do chão, de fora a fora.

Montagem:

- A grade fica na face de fora, presa ao marco por dobradiças de pino (gonzos): o pino é aparafusado no marco e o olhal é soldado na grade.
- A porta interna fica na face de dentro, com as suas próprias dobradiças.
- As duas folhas abrem para lados opostos, cada uma sozinha.
- Grade típica: quadro de tubo 3 × 3 cm, barras de 12 mm e fechadura de sobrepor.

## 3. Ângulo de abertura

Uma parede perto da maçaneta limita a abertura (ou pede um batedor). Por isso o app guarda um ângulo máximo por porta.

O script de sempre decide "aberta" pelo critério de "mais de 45°". Com um máximo menor que 90°, o app interpreta o pedido de 90° com a porta já no máximo como "fechar", e o duplo clique continua alternando entre abrir e fechar.

## 4. Desfazer no 3D

Cada adição feita no "Ver em 3D" entra no histórico como um comando com desfazer e refazer (o padrão *Command*): o app compara as listas do mapa antes e depois e guarda só as peças novas.

## Fontes

- [Intelbras — gabarito de furação FR 630 (fechadura digital)](https://backend.intelbras.com/sites/default/files/2024-08/Gabarito_FR_630.pdf)
- [Intelbras — gabarito FR 221V](https://backend.intelbras.com/sites/default/files/2026-04/Gabarito_FR_221V_01-25.pdf)
- [Kabum — fechadura externa 55 mm com espelho (exemplo de "máquina" de 55 mm)](https://www.kabum.com.br/produto/894509/fechadura-design-externa-espelho-grazia-55mm-cromado-813e81755cr-3f)
- [Kabum — fechadura roseta 40 mm (exemplo de 40 mm)](https://www.kabum.com.br/produto/699845/fechadura-roseta-colonial-externa-40mm-725e11555lo-3f)
