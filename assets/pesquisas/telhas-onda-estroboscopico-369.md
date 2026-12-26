# 255 — Telhas onduladas do mercado, tamanho da onda e o "efeito roda de carroça" (369ª rodada, lote 8)

## Telhas onduladas: medidas de mercado
| Telha | Largura total | Comprimentos | Espessura | Onda (passo × altura) |
|---|---|---|---|---|
| Fibrocimento ondulada (Brasilit e similares) | 1,10 m (útil 1,05 m) | 1,22 · 1,53 · 1,83 · 2,13 · 2,44 · 3,05 · 3,66 m | 5, 6 e 8 mm | 177 × 51 mm (6 ondas) |
| Fibrocimento Maxiplac | 1,064 m | até 4,60 m (ex.: 3,30 m) | 6 e 8 mm | ondas maiores (~1,5×) |
| Fibrocimento Onda 50 | 0,605 m (útil 0,50 m) | 1,85 · 2,30 · 3,20 · 3,70 · 4,10 · 4,60 m | 8 mm | onda alta, ~2× a ondulada comum |
| Fibrocimento Kalhetão 90 / Canalete 90 | ~1,0 m | até 9,2 m | 8 mm | perfil de calha (não é ondulado — estrutural, vence vãos sem terças) |
| Metálica ondulada 17 mm | ~0,95–1,05 m | sob medida | 0,43–0,65 mm | 76 × 17 mm |
| Metálica trapezoidal TP-25 / TP-40 / TP-100 | 1,03 / 0,98 / 0,75 m úteis | sob medida | 0,43–0,80 mm | 25, 40 e 100 mm de altura |

Fontes: catálogo Brasilit "Ondulada" (aecweb.com.br/cls/catalogos/brasilit/ondulada.pdf), página da Telha Onda 50 (aecweb.com.br/produto/telha-de-fibrocimento-onda-50/36841), Telhanorte (Maxiplac 330 × 106,4 cm 6 mm; Kalhetão 90).
Altura e passo das ondas Maxiplac e Onda 50 não estão nas páginas consultadas: os valores do app são aproximados (1,5× e 2×) e ajustáveis.

## Como o app faz
- A telha usa a **largura e a profundidade do objeto** (antes ficava presa às medidas do modelo, por isso "não variava").
- **Tamanho das ondulações** (0,5× a 3×): multiplica o passo E a altura da onda juntos — a onda tem o mesmo desenho, só maior; a largura e o comprimento da telha não mudam e o número de ondas se ajusta. Vale para fibrocimento, translúcida, metálica ondulada e trapezoidal.

## Efeito roda de carroça (dínamo)
Uma roda com N raios é simétrica a cada 360°/N. Se ela anda mais de meia divisão (180°/N) entre dois quadros, o olho liga cada raio ao vizinho de trás e vê a roda girar ao contrário (aliasing temporal, o mesmo da roda de carroça no cinema a 24 quadros/s). A roda do dínamo tem 5 raios (meia divisão = 36°): com o 3D a poucos quadros por segundo a roda "voltava" enquanto a manivela (peça única) ia para a frente. O passo desenhado por quadro agora fica em até 0,45 rad (~26°).
