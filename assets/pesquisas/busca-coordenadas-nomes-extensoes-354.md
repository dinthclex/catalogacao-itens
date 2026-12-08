# Busca de coordenadas tolerante e nomes no mapa clicável das extensões — 354ª rodada, lote H

## 1. Busca de coordenadas (🔍 do Ver em 3D e do Mapa 2D)

**Pedido:** "Prompt para melhorar a busca de coordenadas: 'prompt-IA busca coordenadas (adaptado).txt'".

### O que o parser aceita (`BuscaCoord354.parse`)

| Digitado | Entendido |
|---|---|
| `(0, 0, 0` · `0,0,0)` · `[3 4]` | parênteses/colchetes em qualquer posição são ignorados |
| `0 0 0` · `0,   0,  0` · tabulação | qualquer mistura de espaços e vírgulas separa os eixos |
| `10; 20; 30` · `3,5; 2,25` | com `;` separando, a vírgula vira decimal (3,5 = 3.5) |
| `8m -5.5m` · `100cm, 550cm` · `1.2km 30 0` · `40mm 0` | unidades km/m/cm/mm → metros |
| `@0, 8, 0` · `@ 2 -1` | `@` = todos os eixos relativos (deslocamento) |
| `x, y+8, z` · `x-2 z+3` | eixo pelo nome = "o de agora" ± deslocamento |
| `+0, +8, +0` · `+2 -3` | com algum `+n`, os `±n` da busca são deslocamentos |
| `-3.25, 4` | sem `+` nem `@`, negativo continua absoluto |
| `3,5` | como antes: X = 3, Z = 5 (vírgula sem `;` separa eixos) |

2 valores = X e Z (planta). 3 valores = X, Y (altura), Z; no 2D a altura é ignorada.

### Absoluto × relativo
- Alternador **[ Absoluto | Relativo ]** logo abaixo do campo; a escolha fica lembrada (`localStorage 'busca354.modo'`).
- No modo Absoluto, a digitação relativa (`@`, `x+…`, `+n`) é detectada sozinha e o card avisa: "(relativo detectado pela digitação)".
- Base do relativo: no 3D, a posição da câmera; no 2D, o centro da vista.

### Card de destino
`🧭 Deslocamento (+0, +8, +0) → Ir para (10.2, 40.9, -29.1)` ou `📐 Coordenada absoluta (3.5, 1.6, -8)`, com o botão **Ir ✈️**; **Enter** vai direto. O voo é o de sempre: arco suave no 3D (`flyCameraToArc`) e `flyViewTo` no 2D.

### Decisões
- Sem `eval` nem expressões: só sinais, números, unidades e o nome do eixo, para não executar o que for digitado.
- O sinal solto (`y + 8`, `+ 8`) é juntado ao termo vizinho antes da leitura.
- A vírgula é ambígua (separador × decimal). A regra antiga (`3,5` = dois eixos) foi mantida para não mudar o que já funcionava; o `;` libera a vírgula decimal.

## 2. Nomes dos prédios e das salas no mapa clicável (Ferramentas › Extensões)

**Pedido (verbatim):** "os nomes dos prédios e salas são definidos automáticamente e não se pode mudá-los. [...] Deve ser possível mudar esses nomes (dos prédios e das salas)."

- 🧩 Construtor de extensões › **🚪 Salas** › seção **✏️ Nomes no mapa clicável**: um campo por prédio e por sala (agrupadas por prédio e andar). Campo vazio = o nome automático.
- Os nomes ficam guardados por mapa, em Configurações (`renomearExt354[id do mapa]`), e entram depois do gerador (`MapaSimples342.gerar`). Assim valem na prévia, nos mapas gravados nas extensões, na lista de salas e no modo simples.
- A chave da sala é `prédio|andar|nome automático`, a mesma usada por "ocultar" e "só desenho". Se a planta mudar e a numeração automática das salas mudar junto, um nome pode passar para outra sala; o botão "↺ Voltar todos ao automático" limpa tudo.
- A troca do nome do prédio também atualiza os rótulos, os dispositivos e as estatísticas por prédio.

## 3. Assistente "Requisitar serviços": passos 5 e 6

- **Passo 5 (Especificação):** descreve o **problema**.
- **Passo 6 (Serviço):** escolhe **para onde vai o pedido** (a fila ou o serviço no Znuny).
- O texto do pedido agora traz as duas linhas, "Especificação (problema): …" e "Serviço (para onde vai o pedido): …". Antes, o serviço só ia no campo do chamado e não aparecia na descrição.

## Fontes
- MDN — `MutationObserver`: https://developer.mozilla.org/docs/Web/API/MutationObserver
- MDN — `Number.parseFloat`: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Number/parseFloat
- three.js — `Vector3`: https://threejs.org/docs/#api/en/math/Vector3
