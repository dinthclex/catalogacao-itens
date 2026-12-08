# 206 — [361ª, lote D] Maçanetas (tipos, mecanismos, instalação), janelas (vidro, folhas, veneziana, Janela 16) e portas (135°, placas, marcos)

## Maçanetas — tipos e história
- **Bola (knob)**: a mais antiga em uso doméstico (séc. XIX); metal, porcelana (fim do séc. XIX, com pescoço de latão), **vidro/cristal lapidado**
  (anos 1920–40). Gira o eixo; pouco acessível (exige pegar e torcer).
- **Alavanca (lever)**: reta com roseta (a mais comum hoje), **quadrada moderna** (barra 12–14 mm), **colonial** (braço afinado, ponta em bola,
  roseta trabalhada), **com retorno** (a ponta dobra até a folha — não engancha roupa/bolsa; hospitais e normas de acessibilidade) e **em arco**
  (o braço curva de volta para a folha visto de cima — mesmo objetivo do retorno, com desenho contínuo).
- **Espelho** (placa longa 50 × 210 mm com o furo da chave), **espelho estreito** (30 × 180 mm, portas de perfil de alumínio), **roseta** redonda
  (Ø 50–52 mm), quadrada, oval, ou **oculta** (embutida).
- **Cilíndrica/tubular** de botão (Ø 54 mm, chave no botão de fora, pino de tranca no de dentro). **Banheiro**: tranqueta por dentro e indicador
  livre/ocupado (verde/vermelho) por fora. **Puxadores**: barra (30 cm), tubular longo (1 m, entradas/vidro), alça, concha de embutir.
  **Barra antipânico** (empurrar, rotas de fuga — só do lado de dentro). **Fechadura digital**: espelho largo com teclado/leitor por fora e a caixa
  das pilhas com o botão de trava por dentro (por isso um lado pode ficar "sem maçaneta").

## Mecanismo e instalação
- **Fechadura de embutir (máquina)**: caixa encaixada num rasgo na borda da folha (≈ 75 × 170 × 16 mm de cavidade); **testa** aparafusada na
  borda (rebaixo de 2–3 mm), **lingueta** (trinco de mola, chanfrado) e **lingüeta de chave** (trava); **contra-testa** no batente com o furo.
- **Distância de broca ("máquina")**: do eixo da maçaneta à borda da folha — 40, 45, 55 (a mais comum no Brasil) ou 70 mm. **Quadra**: eixo
  quadrado de 8 mm que atravessa as duas maçanetas. **Cilindro/miolo** da chave abaixo (≈ 85 mm entre eixos).
- **Tubular/cilíndrica**: furo de 54 mm nas faces + 22 mm na borda (sem rasgo de caixa).
- Altura usual do eixo: 1,00–1,05 m do piso.

## Decisões no app
- Por folha e por lado: `el.macanetas361[i] = { frente, tras, roseta }` (vazio = a "Maçaneta" geral). "Nenhuma" deixa o lado vazio.
- Objeto **Maçaneta** (kit): máquina, testa, contra-testa, quadra, rosetas com parafusos passantes, as duas maçanetas e o cilindro;
  "Desmontar (%)" afasta as peças no eixo de montagem (vista explodida); pode ir para a mão (E).
- **Marcos sem z-fighting**: peças fixas das portas ganham polygonOffset (níveis alternados) — o marco ganha da parede e peças coincidentes deixam
  de piscar (Portas 19, 21, 25, Divisórias 13 e 14 tinham faces coincidentes, conferidas por varredura das caixas).
- **Abertura até 135°** (padrão 90°): todos os construtores de porta de giro aceitam até 135°; scripts antigos que pedem 90° vão até o máximo.
- **Porta 16**: placa da frente e placa de trás independentes, 70 cm por padrão, sem remontar a janela de propriedades.

## Janelas
- **Grade**: as Janelas 13–17 tinham construtores próprios que não desenhavam a grade (as outras 15 desenhavam) — corrigido.
- **Vidro** trocável em todas (liso, fosco, canelado): troca dos materiais transparentes e finos depois da montagem (vale para todos os tipos).
- **Folha fixa ↔ que abre**: vidros fixos (14, 15, 21) viram maxim-ar; na 16, cada folha escolhe; nas demais, folhas que abrem podem ficar fixas.
- **Janela 13**: fundo escuro opcional (desligado); aletas: quantidade, ângulo, largura, espessura e formato (reta, em Z, curva).
- **Janela 21**: a 15 com vidro liso transparente.
- **Janela 16**: compensa a folha que NÃO está entre as duas últimas mexidas; a haste entre duas folhas mexe só nelas; editor com snap,
  restaurar, uniforme e janela à parte.
- **E na janela assada**: o Assador só vigiava folhas de porta; as de janela andavam escondidas dentro da malha fundida. Agora a folha de
  janela que se mexe sai da fusão (como a de porta) e o Gravador de passos registra "diagnostico-janela-desassada".
