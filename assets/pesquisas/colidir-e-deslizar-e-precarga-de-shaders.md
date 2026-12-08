# Colidir e deslizar no andar do personagem; pré-carga dos shaders do "olhar por dentro" (328ª rodada, 03/11/2026)

Base da colisão lateral nova (`js/colisao-deslizante.js`, `View3D._moverDeslizando`) e da pré-carga do modo "olhar por dentro" (`js/objetos/ver-por-dentro.js`).

## O problema: avançar → verificar → empurrar para fora
- **Antes:** a cada quadro o personagem andava o passo inteiro. A colisão (`View3D._resolveCollision`) via que ele tinha entrado no objeto e o empurrava para fora.
- **Resultado:** com a tecla apertada contra uma parede, o passo entrava e o empurrão tirava, quadro após quadro. A câmera ia e voltava alguns centímetros (vai e vem).

## Como os jogos resolvem: "collide and slide"
- **Princípio:** o movimento desejado não é aplicado inteiro. Ele é **recortado pelo plano de contato**: tira-se a componente que entra na superfície (projeção no plano) e só a parte paralela é aplicada. Assim o personagem **desliza** pela parede.
- **Iteração:** repete-se umas 3 vezes, porque o resto do deslocamento pode bater noutra superfície. Os planos encontrados vão sendo juntados.
- **Cantos:** dois planos que se contradizem (um canto côncavo) não deixam direção livre no plano do chão. O movimento para.
- **Depenetração:** no fim, uma correção pequena só para o resíduo numérico.
- **Origem:** Fauerby ("Improved Collision detection and Response") com a revisão de Nettle (arXiv 1211.0059), e o `move_and_slide` dos controladores de personagem (Avian/Bevy, Godot, Unity, Roblox).

## No app
- **A sonda:** a cadeia de colisão existente (paredes, objetos, malhas, prédios, trens, subsolo…) continua a mesma: `_resolveCollision(x, z, pés)` devolve a posição corrigida. Ela vira a **sonda**:
  1. testa o destino;
  2. o empurrão que ela daria revela a normal do plano;
  3. o deslocamento é projetado nesse plano;
  4. testa de novo.
- **Planos:** quase iguais (produto escalar ≥ 0,996) são juntados.
- **Encostado com a tecla apertada:** o passo para dentro é zerado antes de mover.
- **Medição** (andar contra um objeto por 3 s):
  - antes: 54 inversões de sentido, amplitude de 7,6 cm;
  - agora: nenhuma.

## Pré-carga: por que travava ao entrar no objeto
- **Os programas do WebGL** (three.js r160) são compilados na primeira vez em que um material aparece. A **chave do programa inclui a quantidade de luzes** da cena.
- **As travadas:** o modo "olhar por dentro" acende uma luz e troca os materiais por clones de duas faces. Cada material novo e cada mudança no número de luzes custa uma compilação, e cada uma é uma travada.
- **Achado:** o "pool" de luzes (`residencia-chunks.js`) esconde as luzes pontuais acesas candidatas e as copia para as luzes do pool.
  - A luz do modo, ao acender, era tratada como candidata e escondida. O número de luzes pontuais mudava de 7 para 6, e todos os programas eram recompilados (10 de uma vez).
  - A luz agora é marcada como do pool (`userData.poolLuz`). A contagem não muda.
- **Pré-carga:**
  - a luz e a luz ambiente do modo são criadas desligadas (intensidade 0) **antes** de montar a cena, ao carregar cada cena;
  - os clones de duas faces são feitos uma vez e guardados até recarregar a página;
  - em tempo ocioso (`requestIdleCallback`), `renderer.compile` compila os programas de 12 materiais por vez, em malhas de mentira com as geometrias originais.
  - **Medição:** ao entrar num objeto, 0 programas novos (eram 10).

## Fontes
- Nettle — Improved Collision detection and Response (revisão do texto de Fauerby): https://pdf.arxiv.org/pdf/1211.0059
- Avian (Bevy) — move_and_slide: https://idanarye.github.io/bevy-tnua/src/avian3d/character_controller/move_and_slide.rs.html
- three.js — WebGLRenderer.compile / compileAsync (documentação): https://threejs.org/docs/#api/en/renderers/WebGLRenderer.compile
