# Pesquisa 74 — 261ª rodada (20/10/2026)

Esta rodada cobre:
- o tour "espaçonave" pelo mapa e o modo Diretor;
- o botijão de gás P13 com mangueira e registro ligado aos fogões;
- as máquinas da lavanderia como objetos à parte;
- a lan house;
- a pergunta sobre uma versão nativa (.exe) em C.

## 1. Tour "espaçonave" (`js/cinema-tour.js`, `CinemaTour`)

### Análise da cena
O plano usa só os dados do mapa. Por isso o trajeto não depende do que está montado no 3D naquele momento.
- **Mapa de alturas:** células de ≈ 1 m com o topo de tudo o que existe na célula:
  - objetos;
  - prédios, pela altura de cada gerador: modular, comercial, configurável, arranha-céu compacto e megatorre;
  - paredes;
  - "construções de paredes", isto é, paredes ligadas pelas pontas que viram um bloco.
- **Versão dilatada (3 × 3):** dá a folga para o A* e para a checagem de linha livre.
- **Interiores:**
  - cômodos (`HVACSystem.comodos`);
  - portas, com a normal da parede vinda de `Mapping.resolveDoorWindowPos`;
  - escadas: base e topo calculados pela direção de subida (a mesma conta de `objectTopHeightAt`);
  - passarelas, agrupadas em células de 8 m.

### Geração com semente conhecida
- **Gerador:** mulberry32. A mesma semente com o mesmo cenário dá o mesmo trajeto.
- **Assinatura do cenário:** o trajeto guarda uma assinatura do cenário e avisa quando o cenário mudou.
- **Roteiro:**
  1. Abertura alta.
  2. Vãos entre pares de prédios, em alturas sorteadas abaixo do mais baixo dos dois: o voo passa "no meio", não por cima.
  3. Rasantes a 2–4 m nas ruas e fachadas.
  4. Passagem por baixo das passarelas.
  5. **Interior:**
     - porta do térreo com a frente livre;
     - salas pelo A* de 30 cm dos robôs operários;
     - escada com rasante a 0,9 m acima dos degraus;
     - sala do andar de cima;
     - volta e saída.
  6. Final subindo e abrindo.
- **Pernas externas:**
  - reta, se a linha está livre;
  - senão, A* 2D na altitude do voo, com fila de prioridade em heap;
  - depois do A*, "puxar o barbante": de cada ponto, pula para o ponto mais distante ainda visível em linha livre;
  - sobe logo no começo da perna e desce só no fim.
- **Suavização — Catmull-Rom centrípeta (α = 0,5):** a uniforme fazia laços com pontos de controle a distâncias muito diferentes. A centrípeta não forma cúspides nem auto-interseções dentro de um segmento. Fontes: [Yuksel — Parameterization of Catmull-Rom Curves](https://cemyuksel.com/research/catmullrom_param/) e [propriedades das Catmull-Rom](https://splines.readthedocs.io/en/0.2.0/euclidean/catmull-rom-properties.html).
- **Reparo:** onde a curva passa abaixo do topo + folga, é inserido um ponto levantado e a curva é amostrada de novo, até 8 vezes. O reparo é determinístico.
- **Teste:** com 7 sementes num bairro de 4 prédios de paredes (até 28 m), houve 0 pontos de risco em todas.

### Voo
- **Velocidade por trecho:**

| Trecho | Velocidade |
|---|---|
| Dentro | 2,4 m/s |
| Escada | 2,8 m/s |
| Rasante | 7 m/s |
| Vão | 9 m/s |
| Abertura | 14 m/s |

- **Câmera:**
  - olhar à frente: 3 m dentro, 10 m fora;
  - inclinação limitada;
  - "roll" nas curvas;
  - filtro exponencial na orientação.
- **Portas:** as fechadas e não trancadas a até 3,5 m abrem, e fecham depois de passar.
- **Interface:** HUD escondido durante o voo; Esc para; Espaço pausa.

## 2. Modo Diretor
A referência é a [Timeline do Cinemachine (Unity)](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/concept-timeline.html): clipes de câmera numa trilha; clipes encostados cortam e clipes sobrepostos fazem fusão ([Cinemachine e Timeline](https://docs.unity3d.com/Packages/com.unity.cinemachine@2.4/manual/CinemachineTimeline.html)).
- **Trilhas:** V1 (câmera) e T1 (letreiros), como num editor de vídeo.
- **Tomadas:** trecho do tour, keyframes, órbita, grua, dolly, fixa e seguir objeto.
- **Campos de cada tomada:** duração, transição de entrada (corte, fusão, fade do preto, fade do branco), FOV, tremor de câmera na mão, movimento suave ou constante, letreiro e legenda.
- **Edição:**
  - cursor arrastável: a câmera mostra o quadro daquele instante;
  - dividir, duplicar, reordenar e apagar tomadas;
  - "📍 Keyframe aqui" e "🎥 Pose atual";
  - aspecto 16:9, 1,85:1, 2,39:1 (tarjas) ou 4:3;
  - exportar e importar JSON.
- **"✨ Filme do trajeto":**
  - corta onde muda o tipo de trecho (exterior, porta, interior, escada, final);
  - trechos longos viram tomadas de até 20 s;
  - abre com grua e letreiro e fecha com órbita.
- **Gravação em WebM:**
  - o canvas do 3D é composto com as tarjas, os letreiros e as transições num canvas de gravação → `captureStream(30)` → `MediaRecorder`;
  - os campos adaptativos ficam desligados durante a gravação;
  - a gravação é em tempo real: o vídeo tem a duração certa, mas com o FPS da máquina.
- **Teste:** um filme de 4 s virou um WebM baixado sozinho no fim.

## 3. Botijão de gás P13 (`js/objetos/od-eletrodomesticos.js`)
- **Botijão P13:**
  - 13 kg de GLP;
  - ≈ Ø 36 × 46–48 cm;
  - tara ≈ 14,5 kg (P13 leve ≈ 8,5 kg);
  - requalificação periódica dos vasilhames (ANP, [relatório de requalificação](https://www.gov.br/anp/pt-br/assuntos/distribuicao-e-revenda/distribuidor/distr/rid/requalificacao/2024-requalificacao-1.pdf)).
  - Modelados: P13, P13 leve e P45.
- **Kit de ligação (NBR 8473 / NBR 8613):**
  - regulador de baixa pressão (2,8 kPa, 2 kg/h);
  - mangueira de PVC com tarja amarela de no máximo 1,25 m, com validade impressa (5 anos);
  - 2 abraçadeiras.
  - Fontes: [kit regulador 2 kg/h com mangueira de 1,25 m](https://www.extra.com.br/kit-regulador-de-gas-baixa-pressao-2kg-completo-valvula-mangueira-125m-e-2-abracadeiras-imar/p/1572042727) e [mangueira flexível de 1,25 m](https://www.telhanorte.com.br/_v/segment/routing/vtex.store@2.x/product/2332426/mangueira-flexivel-para-ligacao-de-gas-38tm-x-38tm-1-25m-roco-2332426/p).
- **No app:**
  - o fogão a gás só acende ligado a um botijão no mesmo andar, a até 1,25 m, com o registro aberto e gás no botijão;
  - "gás encanado" dispensa o botijão;
  - a mangueira é desenhada em 3D, com abraçadeiras, e no 2D;
  - o consumo é por boca (alta/média/baixa ≈ 0,21/0,14/0,07 kg/h) e pelo forno;
  - quando o gás acaba, as chamas apagam;
  - E no botijão abre ou fecha o registro.

## 4. Máquinas da lavanderia como objetos
- `lavadora-industrial` passou para a categoria 🔌 Eletrodomésticos.
- Novos: `secadora-industrial` e `lava-seca-empilhada` (torre com kit de empilhamento).
- A lógica, o display e os alertas são os mesmos da loja.

## 5. Lan house (`js/objetos/od-lan-house.js`, `LanHouse`)
- **Referências:** as lan houses típicas tinham 10–25 máquinas em 25–60 m², cobravam por hora e controlavam o tempo com um programa cliente/servidor, com o servidor na recepção. Fontes: [Hardware.com.br — visão geral das lan houses](https://www.hardware.com.br/?p=79559), [Hardware.com.br — desafios de uma lan house](https://www.hardware.com.br/artigos/jogos-linux/) e [OpenLanhouse](https://pplware.sapo.pt/?p=15267).
- **Implementado:**
  - **PCs:** 16 em baias, com telas animadas (4 jogos em canvas compartilhados), tela de bloqueio e de tempo esgotado e a janelinha do tempo restante por PC;
  - **recepção:** balcão com o servidor, impressora, tabela de preços, geladeira e salgadinhos;
  - **ambiente:** canto dos consoles, RGB animado, quadro elétrico, rack e splits;
  - **controle de tempo (E no balcão):** vendas de tempo, impressões, caixa, histórico e movimento automático com semente;
  - **energia e rede:** sem energia as telas apagam; sem rede aparece "SEM REDE".

## 6. Versão nativa em C (pergunta)
- **Não é simples:** seria reescrever o app inteiro. São centenas de arquivos JS, o three.js (cena, materiais, sombras), a interface em DOM e o 2D em Canvas.
- **O ganho seria menor do que parece:**
  - o JavaScript dos navegadores já é compilado para código de máquina (JIT);
  - os gargalos medidos aqui são a GPU (chamadas de desenho, sombras, pixels) e a montagem de malhas, não o interpretador nem o DOM;
  - o 3D não usa o DOM.
- **Caminhos viáveis:**
  - **visualizador nativo separado** em C/C++ (raylib ou SDL2 + OpenGL), lendo o JSON exportado do mapa e desenhando paredes, pisos e objetos simples. É um projeto à parte, de semanas, sem a lógica toda do app;
  - **WebAssembly (C/C++/Rust)** para os núcleos pesados: A*, culling, física e mapa de alturas, chamados pelo app atual;
  - **Electron/Tauri** para um .exe que empacota o app como está.
