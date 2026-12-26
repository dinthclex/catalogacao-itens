# Ver em 3D: travamentos medidos, mira em membros de fusão, "nada muda sozinho", silhueta otimizada, rodapé trocável (363ª, lote C)

## Travamentos — o que o perfil de CPU mostrou (IF-mapa, sala com 16 PCs)
- Perfil de CPU (Chrome DevTools Protocol, 15 s) com o Modo simples aberto por cima do 3D: **7,3 s de 15 s** numa só função — o laço do piso
  inclinado (362ª) que, a cada 0,4 s, para CADA objeto do mapa (7.220) varria TODAS as malhas clicáveis (≈1.700 com a camada "gabinetes"):
  ~12 milhões de comparações por passo → tarefas de 180 ms a 2 s sem parar (o "quadro-lento" de 2–3 s do arquivo de passos, mesmo com 64
  chamadas de desenho). Corrigido: só os pisos inclinados entram, e as malhas são varridas uma vez por passo. Depois: 0 tarefas longas no
  Modo simples.
- 2º lugar: a assinatura das camadas ocultas (433 camadas) refeita a cada teste de colisão — agora no máximo a cada 150 ms.
- O arquivo de passos agora diz QUEM rodou na travada ("diagnostico-fontes-da-travada": as 6 origens — arquivo:linha de quem agendou o
  intervalo/quadro — que mais gastaram nos 2 s anteriores + chamadas, triângulos, geometrias, malhas clicáveis).
- Engines (Unity, Unreal) separam o que é estático (sem "tick": batching, PVS pré-calculado) do que precisa de lógica por quadro, e usam
  orçamento de tempo por quadro para trabalho em segundo plano. No app: a varredura acima rodava "por tick" sobre a cena inteira — o
  contrário disso. O 🏗️ Compilar (PVS + fusão + matrizes congeladas) é o caminho "estático"; agora a tabela vai junto no mapa.

## "Objetos virando caixa toda hora" (Exemplo 360 e IF-mapa)
- Com os campos adaptativos desligados, quem mudava sozinho era o 📉 LOD (351ª/352ª): perto da câmera (1,5 m) o objeto era REMONTADO
  detalhado, num anel de 4 m em "peças simples", e longe voltava a ser leve — cada troca é uma remontagem (um PC detalhado ≈ 1.000 malhas),
  e as geometrias cresciam a cada passo (1.955 → 2.566 no arquivo de passos). Os cartões ⚡/🚀/🏁 também LIGAM a resolução adaptativa.
- ⛔ "Nada muda sozinho" (padrão ligado): nenhum campo adaptativo age e o LOD não troca pela distância (só ao clicar/E, editar, entrar ou
  acessar). Piso da resolução adaptativa: 500 × 300 (configurável).

## Mira em cada PC (fusão)
- Os 16 gabinetes da sala estão FUNDIDOS (🧩 Fundir): uma malha, um registro de mira — a caixa da fusão (4,3 × 4,1 m). Agora cada membro
  guarda a sua caixa (e as geometrias) e a mira escolhe o membro que o raio atravessa primeiro (teste raio × caixa, "slab method"). A fusão
  continua sendo 1 chamada de desenho.

## Silhueta do que a mira atinge (como as engines fazem)
- Unity/Unreal/three.js (OutlinePass): desenhar o objeto selecionado numa máscara (stencil ou render target) e achar a borda num passe de
  tela. Alternativa barata: "inverted hull" (cópia inflada com as faces de trás) — sem tracejado e erra em formas côncavas. Calcular o
  polígono da silhueta na CPU é caro (arestas de contorno por quadro) e não lida com recortes.
- Otimizações aplicadas: máscara em meia resolução, scissor no retângulo do objeto (os passes não tocam o resto da tela) e malhas da máscara
  reaproveitadas (antes: um THREE.Mesh novo por malha a cada quadro). Virou o estilo padrão.

## Faces dos dois lados
- `side: DoubleSide` desenha as faces de trás; em sólidos fechados elas nunca aparecem (ficam atrás das da frente) e só gastam a placa de
  vídeo. Caixas, cilindros fechados, esferas e extrusões passam a usar uma cópia do material só com a frente; planos, telhas e cascas abertas
  continuam com os dois lados.

## Rodapé trocável
- Padrão "hotbar + inventário" dos jogos (Minecraft, The Sims, Roblox): o botão continua no lugar; abrir a mochila e escolher troca o que ele
  faz. Botão direito (PC) ou ⇄ + toque (celular). UX: ação reversível, sem modo escondido (⇄ pisca enquanto espera o toque).

Fontes: three.js — OutlinePass (threejs.org/examples/#webgl_postprocessing_outline); Unity — Static batching e Occlusion culling
(docs.unity3d.com); Unreal — Precomputed Visibility; Chrome DevTools Protocol — Profiler; MDN — Pointer Lock API; MDN — PerformanceObserver
(longtask); Real-Time Rendering, 4ª ed. — cap. 15 (contornos) e 19 (culling); Williams et al. (2005), "An Efficient and Robust Ray–Box
Intersection Algorithm".
