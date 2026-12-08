# Pesquisa 73 — 260ª rodada (20/10/2026)

Esta rodada cobre:
- os campos adaptativos do 3D;
- a precisão do ΔX/ΔY e a grade pontilhada no zoom máximo;
- o 2D com milhares de objetos;
- as emissoras como empresas de jornalismo;
- os robôs programáveis com o app Robôs;
- os eletrodomésticos.

## 1. Campos adaptativos (Configurações 3D)
- **Antes:** a "Resolução adaptativa" fazia duas coisas sob um único liga/desliga: primeiro a resolução, depois a distância de renderização.
- **Agora (`engine3d.js`, `_atualizarResolucaoAdaptativa`):** cada campo tem a sua chave no MapConfig e todos usam o mesmo FPS alvo.

| Ordem | Campo | Chave | Passos |
|---|---|---|---|
| 1 | Resolução | `resolucaoAdaptativa3D` | escala proporcional a √(fps/alvo), até 30 % |
| 2 | Objetos pequenos só de perto | `adaptLodPequenos3D` | 25 → 15 → 8 m (no último passo, raio até 50 cm) |
| 3 | Sombras | `adaptSombras3D` | o mapa de sombra do sol é redesenhado a cada 2/4/8/30 quadros |
| 4 | Luzes dinâmicas | `adaptLuzes3D` | 66/40/20 % das luminárias com luz real |
| 5 | Distância de renderização | `adaptDistancia3D` | −15 % por passo, até 35 % |

- **Neblina:** "Neblina acompanha a distância" (`adaptNeblina3D`) esconde o corte da distância encurtada.
- **Controle:** abaixo de alvo − 2 fps, avança um passo no primeiro campo ligado que ainda pode reduzir. Acima de alvo + 8 fps, devolve um passo na ordem inversa. A medição é feita a cada 1 s, nos quadros realmente desenhados.
- **Rodapé:** mostra o estado de cada campo. Se todos os campos ligados já estão no mínimo, o rodapé avisa.
- **Correção:** mudar outra configuração não desfaz mais o corte encurtado. `setConfig` reaplica `_aplicarNeblinaCorte`.
- **Teste:** com os campos lod, sombra, luzes e distância ligados e alvo 60 no headless (2–3 fps), os campos desceram na ordem lod → sombra → luzes → distância. Ao desligar dois deles, eles voltaram ao normal na hora.

## 2. Mapa 2D: ΔX/ΔY e grade pontilhada
- **ΔX/ΔY:**
  - **Antes:** a precisão era `toFixed(2)` em metros acima de 1 m (1 cm).
  - **Agora:** as casas decimais vêm do limite de snap do mapa (`passoZoomMax`: passo da grade de pontos no zoom máximo, ≈ 0,1 mm) ou do 🧲, se ele for mais fino.
  - **Exemplo:** "ΔX: +1.2346m ΔY: −0.07cm".
- **Grade no zoom máximo:**
  - **Causa:** o Canvas2D guarda a transformação e as coordenadas em float32. No zoom máximo (~480 000 px/m), a 50 m da origem do mundo, as coordenadas chegam a ~2,4·10⁷ px. Nessa grandeza o passo do float32 é de 1–2 px, então os pontos caem numa malha quantizada.
  - **Correção:**
    - a âncora passou a ser o cruzamento da grade mais perto do centro da vista;
    - as posições vêm de índices inteiros;
    - sem giro, tudo é arredondado ao pixel;
    - um único `fill` desenha todos os pontos.

## 3. Mapa 2D com milhares de objetos (`js/mapa2d-desempenho.js`)
- **Fontes:**
  - [Lucidchart — Big content in a little canvas](https://app.lucid.co/techblog/2015/05/19/big-content-in-a-little-canvas): índice espacial (rbush), redesenho parcial e camada separada para a seleção;
  - [AG Grid — Optimising HTML5 Canvas Rendering](https://blog.ag-grid.com/optimising-html5-canvas-rendering-best-practices-and-techniques): camadas, culling e lotes de desenho.
- **Quadro em cache no movimento (refinamento progressivo):**
  - Durante o arraste, o giro e a roda do mouse, o último quadro completo é reaproveitado por transformação afim: s₁ = C + z₁·Rot(r₁)·(w₀ − w₁) + (z₁/z₀)·Rot(r₁ − r₀)·(s₀ − C).
  - O quadro é refeito a cada 0,35 s e quando a vista para.
- **Grade espacial:** células de √(área/n)·3 m (entre 2 e 64 m). Só as células que cruzam a tela são consultadas. A grade é refeita quando o array muda ou a cada 1 s.
- **Orçamento por prioridade:**
  - No máximo N objetos têm o desenho completo.
  - Os selecionados, os em destaque e os com patrimônio associado vêm primeiro. Depois vem o critério escolhido: mais acima, maior na tela ou camada ativa.
  - O excedente vira um ponto da cor do objeto ou não é desenhado.
- **Teste com 12 000 objetos e zoom afastado (ms por quadro, headless):**

| Configuração | ms por quadro |
|---|---|
| Sem nada | 170–240 |
| Grade espacial | 130–145 |
| Grade + limite 2 000 | 45–78 |
| Quadro em cache durante o gesto | 0–1 |

## 4. Emissoras como empresas de jornalismo (`js/objetos/od-jornalismo.js`)
- **Como funciona uma cobertura de TV:**
  - a pauta sai da redação;
  - uma equipe externa (repórter + repórter cinematográfico) vai numa unidade móvel ("link") com mastro telescópico de micro-ondas ou parabólica de satélite;
  - no local, a equipe ergue o link e entra ao vivo;
  - em cidades grandes, há também o helicóptero.
  - Referências: [Intercom — telejornalismo e unidades móveis](https://sistemas.intercom.org.br/pdf/submissao/regional/6/053120232123336477e505ac0a2.pdf) e [Link móvel da RBS TV](https://acontecendoaqui.com.br/?p=7888).
- **Implementado:**
  - **Fontes dos acontecimentos:**
    - chamados da central dos robôs policiais;
    - carro pegando fogo ou destruído;
    - acidente (dano > 60 %);
    - perseguição policial;
    - pautas manuais.
  - **Despacho:**
    - vai a emissora livre mais perto, dentro do raio e com gravidade ≥ à mínima;
    - com gravidade ≥ 4, cobrem duas emissoras.
  - **Rota (ODRota):** usa o Dijkstra do táxi sobre (segmento, sentido). Plano B quando a rede está desconectada ou o trânsito está hibernando longe da câmera.
  - **No local:** o mastro sobe, repórter e cinegrafista descem na calçada e entra a manchete "🔴 AO VIVO" no `BroadcastManager`. Depois a equipe desmonta e volta.
  - **Novo objeto 'emissora-jornalismo':** sede ou sucursal.
- **Teste:** pauta criada → unidade móvel pelas ruas (só reto, direita e retorno) → estacionou → AO VIVO → manchete no topo.

## 5. Robôs programáveis e app Robôs (`js/objetos/od-robos-programas.js`)
- **Tarefas:**
  - limpar (grade de 35 cm dentro dos cômodos, desviando dos móveis);
  - cadeiras caídas (`Interacao.levantarCadeira`);
  - arrumar (lugares da mesa a cada 60 cm, sem duas cadeiras no mesmo lugar, cadeira de frente para a mesa; portas e gavetas fechadas);
  - PCs (`PCSim.checkSystemFunctionality`: chave I/O, tampa, POWER, religar o que travou, relatório do que precisa de peça);
  - ir;
  - base.
- **Escopo:** sala (cômodos de `HVACSystem.comodos`), andar, prédio (troca de andar "pelo elevador"), raio ou mapa.
- **Rotas:** A* do robô operário (30 cm, paredes com vãos de porta).
- **Bateria:** recarrega na casa-robo abaixo de 15 %.
- **Padrões de cobertura para robô de limpeza:** boustrofédon (zigue-zague), espiral e perímetro + zigue-zague. São os padrões clássicos de "coverage path planning" de aspiradores robôs.
- **Teste:** "arrume a sala" levantou a cadeira caída e pôs 3 cadeiras em 3 lugares diferentes da mesa. O PC sem cabo de força foi relatado como "Cabo de força desconectado". A limpeza em zigue-zague avançou célula a célula. O app apareceu no celular e na janela.

## 6. Eletrodomésticos (`js/objetos/od-eletrodomesticos.js`)
- **Máquina de lavar:**
  - **Referência de carga superior:** [Brastemp BWK13 (13 kg)](https://www.brastemp.com.br/maquina-de-lavar-brastemp-13kg-branca-com-ciclo-tira-manchas-advanced-e-ciclo-antibolinha-bwk13ab-326125395/p) — 12 programas, 4 níveis de água (extra baixo a alto/edredom), painel digital, 98–106 × 62–63,5 × 70–75 cm, 38 kg.
  - **Frontal e superior:** [Electrolux — frontal ou superior](https://loja.electrolux.com.br/inspira/blog/lavadora-frontal-ou-superior-black-friday) — até 15 programas, 7 níveis de centrifugação. Frontais até 11 kg, mais suaves e empilháveis. Superiores de 11 a 18 kg, com programas rápidos.
  - **Timer mecânico:** [Firgelli — Cam Timer Mechanism](https://www.firgelliauto.com/blogs/mechanisms/cam-timer). Um motor de engrenagens gira o eixo de cames em velocidade constante, e cada came aciona um contato. O tempo de cada etapa = ângulo do came ÷ velocidade angular. Nas lavadoras, o botão é o próprio eixo e avança em passos (catraca) enquanto o motor do timer roda.
  - **Modelado:** mostrador de 360° com Molho 0–40°, Lavagem 40–160°, Enxágue 160–250°, Centrifugação 250–330° e Desligado. Os passos são de 6°. Os minutos por grau variam por segmento. Escolher o programa = girar até a marca (Molho longo, Pesado, Normal, Rápido, Só enxágue, Só centrifugar).
- **Fogão:**
  - [Fogão de piso Consul CFO4, 4 bocas, forno 58 L](https://www.extra.com.br/fogao-de-piso-com-4-bocas-automatico-forno-58-litros-cfo4-consul/p/1567269743).
  - Medidas usadas: 50 × 60 × 86 cm. Modelo de 5 bocas: 76 × 62 × 88 cm. Cooktop a gás: 58 × 50 cm. Indução: 59 × 52 cm.
- **Cafeteiras:** italiana (moka), prensa francesa e superautomática, somadas aos modelos da 188ª.
- **Demais:** liquidificador 1000 W, chaleira 1,7 L, torradeira 2 fatias, air fryer 4 L, lava-louças 12 serviços (60 × 60 × 85 cm), secadora 10 kg e coifa de 60 cm, com as medidas típicas do mercado.

## 7. Versão para PC sem navegador (pergunta)
O app já é uma PWA que roda em `file:///`, então empacotá-lo é simples. Opções:
- **Electron:** Chromium + Node num .exe, ≈ 150 MB.
  - Carrega `index.html` direto.
  - Dá acesso ao disco e a janelas nativas.
- **Tauri:** usa o WebView2 do Windows, ≈ 5–10 MB.
  - Exige o Rust para compilar.
- **"Instalar app" do Chrome/Edge:** a PWA vira janela própria, sem barra de endereço, mas não é um .exe.

Pontos de atenção:
- o service worker e o IndexedDB passam a viver no perfil do app;
- WebGL e WebAudio funcionam igual;
- a `file://` dentro do Electron dispensa servidor local.
