# Modo só visualização, lista de otimizações, Configurações 3D sem autotrava e editor do prédio do IF — [337ª]

Notas de pesquisa da 337ª rodada (09/11/2026). As medidas são reais, em metros, e as marcas são fictícias.

## 1. Modo só visualização: o que as engines fazem quando nada vai mudar

### Unity

- Objetos marcados como **Static** avisam o motor de que não se mexem.
- Com isso ele pode:
  - juntar as malhas paradas que usam o mesmo material (*static batching*), com menos chamadas de desenho;
  - pré-calcular a **oclusão** (*occlusion culling*): o que está escondido atrás de paredes nem é enviado à placa;
  - pré-calcular a luz (*lightmaps*), em vez de calcular a cada quadro.
- O LOD troca por modelos mais simples o que está longe.

### Unreal

- **HLOD** (*Hierarchical Level of Detail*): ao longe, grupos de peças viram um desenho só, mais simples.
- **Merge Actors**: junta peças paradas numa malha.
- **Instâncias** (ISM/HISM): a mesma peça repetida centenas de vezes é desenhada de uma vez.
- Nos fóruns, a troca é clara:
  - juntar tudo dá menos chamadas de desenho, mas um bloco grande demais não é cortado por partes;
  - instâncias valem para peças repetidas.

### Visualizadores web (three.js)

- O que pesa é o número de **chamadas de desenho**. Ajudam:
  - juntar geometrias (`mergeGeometries`);
  - usar `InstancedMesh` para peças repetidas;
  - deixar paradas as matrizes do que não se mexe.
- **Desenhar sob demanda** (*render on demand*): sem nada mudando, a cena não precisa ser redesenhada. A placa de vídeo descansa e a bateria agradece.

### No app (botão "👁️ Só visualizar" no cabeçalho do Ver em 3D)

1. **Nada é editável.**
   - Ficam travados: o Modo Edição, as ferramentas de construir, Delete, Ctrl+Z/V/X/D e Alt+arrastar.
   - Aparece um aviso quando se tenta.
2. **Desenho sob demanda.**
   - Com a câmera, o mouse e o teclado parados, a cena é redesenhada só *N* vezes por segundo (padrão: 5).
   - A chuva, as portas e o relógio continuam, mais devagar.
   - Ao mexer, o ritmo normal volta na hora.
3. **Perfil de visualização** (opcional, ligado por padrão).
   - Liga:
     - o corte por setor/chunk;
     - o HLOD ao longe;
     - a oclusão pelas paredes;
     - a lógica só nos chunks ativos.
   - Desliga:
     - a montagem periódica (o mapa não vai mudar);
     - as medidas da Trena na cena.
   - Ao sair, os valores de antes voltam.

A parte "juntar as peças paradas" já existia no app: é o **🔥 Assar** (o *static batching*/*Merge Actors* daqui) e o **HLOD** das Configurações 3D. A lista de otimizações aponta quando um mapa tem grupos grandes de peças repetidas fora do Assar.

## 2. Onde fica a lista de otimizações

O botão **⚡ Otimizações** aparece em três lugares:

- no cabeçalho do Ver em 3D;
- no topo das Configurações 3D, ao lado do cadeado;
- na seção "👁️ Modo só visualização".

A lista tem duas partes:

- **O app** (vale para todos os mapas):
  - corte por chunk, HLOD, oclusão, limite por quadro;
  - resolução adaptativa, shaders simples, sombras, luminárias leves;
  - aquecer shaders, FPS fora de foco, refazer só o que mudou;
  - antialiasing e refração;
  - o próprio modo só visualização.

  Cada item mostra ✅ (já está assim) ou 💡 (sugerido), com o botão "Aplicar". No fim fica o cartão "🏁 Melhor desempenho (1000 m)".

- **Este mapa**:
  - o tamanho do mapa;
  - objetos duplicados no mesmo lugar (botão para selecionar);
  - portas soltas copiadas em cima de outras (botão para remover, com Ctrl+Z);
  - malhas próprias com mais de 20 mil vértices;
  - luminárias acima do teto de luzes;
  - centenas de medidas desenhadas no 3D;
  - peças muito repetidas fora do Assar;
  - setorização automática;
  - imagens pesadas guardadas dentro do mapa;
  - camadas ocultas.

## 3. Configurações 3D: autotrava e dependências

**Causa.** A regra "só com a distância personalizada" travava o rótulo inteiro do campo. Esse rótulo contém também o *select* que escolhe "Personalizada…". Com o rótulo travado, não havia como escolher. O mesmo acontecia no Limite de FPS.

**Correções:**

- As duas regras saíram (o campo já fica escondido fora do "Personalizada…").
- O travamento passou a valer só para o próprio campo quando o rótulo tem outro controle.
- Uma verificação automática confere que nenhuma regra trava um campo que ela mesma lê.
- Achado no teste: depois do valor personalizado, escolher um valor pronto (ex.: 80 m) não gravava. O "change" do campo personalizado chegava depois e regravava o personalizado.

**Botões novos, ao lado do cadeado:**

- ⛓️ liga/desliga o bloqueio das dependências.
- 💬 mostra as notas amarelas, que agora ficam escondidas por padrão. A explicação continua no título da opção.

**Cartão 🏁 "Melhor desempenho (1000 m)".** Distância de renderização e Fim (far) de 1000 m. Quem segura o FPS é o que deixa de ser desenhado:

- chunks ativos de 32 m;
- HLOD;
- oclusão;
- 1200 objetos por quadro;
- resolução adaptativa a 50 fps;
- shaders simples;
- sem sombras;
- luminárias leves.

## 4. O padrão de construção do IF-mapa.json (para o editor 🏢)

**Abas por prédio:** "L" (detalhado), "O", "N", "M" e "43 136" (cópias). Dentro de cada uma:

- "descrição": Texto 3D a 10 m, alinhado à esquerda.
- "medidas".
- Uma pasta por nível, de cima para baixo:
  - **telhado**: medidas · viga (quebra-sol) · viga-calha · emendas · vigas (telhado, cima) · junta de dilatação · vigas (telhado, baixo) · forro;
  - **piso 2**: medidas · mobília · paredes (piso 2, cima) · portas · vigas (andar 2) · paredes (piso 2, baixo) · piso · pilares (piso 2) · vigas (piso);
  - **térreo**: medidas · portas (térreo) · paredes (térreo, cima) · paredes (térreo, meio) · peitoril · paredes (térreo, baixo) · viga-parapeito · vigas (andar térreo) · pilares (térreo).

**Medidas achadas:**

- Módulo de 7,5 m entre pilares: 6 vãos, 45 m.
- Largura entre as fachadas: 17,3 m (salas de 5,4 m · corredor central de 2,4 m · salas de 9,6 m).
- Piso a piso de 3,66 m, com laje de 13 cm.
- Paredes de 19 cm: tijolo laminado por fora, drywall por dentro.
- Portas:
  - azuis com visor oval, de 0,98 m (a dupla tem 1,48 m);
  - de metal amarela nas pontas do corredor.
- Telhado:
  - viga-calha em "V" com gomos de 1,25 m, em 3 colunas de 6,64 m, com emendas entre as linhas;
  - forro modular de isopor.

**O editor** gera exatamente essa organização: mesmos nomes, mesma ordem, uma pasta por andar. Os parâmetros são:

- número de pilares e espaçamento (o comprimento sai daí);
- estruturas internas por eixo;
- andares, piso a piso, laje e espessura das paredes;
- as três faixas da largura (salas A, corredor central, salas B);
- entradas à esquerda e à direita, independentes;
- o tipo de cada sala por vão e por andar: gabinete, escritório, sala de reunião ou vazia (a mobília segue o tipo);
- a aba nova ou a aba/pasta de destino.

A prévia 2D mostra a planta por andar e a prévia 3D gira no estúdio da Galeria. É independente dos geradores de objeto único (Edifício modular, Campus IF): aqui o prédio vira paredes, portas, janelas e objetos de verdade, como no IF-mapa.

## 5. Alavanca da bandeira (fotos da pasta "alavanca")

As fotos mostram a basculante alta acionada por uma **haste chata** que desce rente ao marco até uma **alavanca** presa na parede:

- uma chapa triangular com dois parafusos;
- uma barra chata polida, articulada na chapa;
- a ponta dobrada para cima e achatada, como uma colher.

O mecanismo do app (haste, biela e braço, calculados a partir do ângulo da folha) ganhou essa chapa e essa ponta.

O eixo da bandeira pode ficar:

- **em cima** (maxim-ar: a borda de baixo vai para fora);
- **no meio** (pivotante: a de cima entra e a de baixo sai).

Isso vale na Janela 8 e nas bandeiras das janelas de medidas livres. Nas bandeiras da porta de metal amarela, o padrão continua no meio, com a opção "em cima".

## Fontes

- [Static GameObjects — Unity Manual](https://docs.unity.com/en-us/engine/6000.0/manual/working-with-gameobjects/gameobject-fundamentals/static-objects)
- [Occlusion culling: getting started — Unity Manual](https://docs.unity.com/en-us/engine/6000.0/manual/cameras/occlusion-culling/getting-started)
- [Optimization — Batching and Culling (NUS Unity Lab)](https://varlabs.comp.nus.edu.sg/unitylab/learn/optimization_2.html)
- [Lighter 3D Rendering with LOD and Occlusion Culling (Unity)](https://uhiyama-lab.com/en/notes/unity/unity-lod-occlusion-culling/)
- [Hierarchical Level of Detail overview — Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/hierarchical-level-of-detail-overview-in-unreal-engine)
- [Merge actor vs instanced static performance — Unreal Forums](https://forums.unrealengine.com/t/merge-actor-vs-instanced-static-performance/414795)
- [LODs, draw calls and culling — real-time VR for architecture](https://www.studiomatrx.org/students/real-time-vr-for-architecture/lods-draw-calls-and-culling)
- [HLOD — Simplygon (UE5)](https://documentation.simplygon.com/SimplygonSDK_10.4.272.0/ue5/concepts/hlod.html)
- [Optimizing a heavy non-repeating scene — three.js forum](https://discourse.threejs.org/t/question-about-how-to-optimize-performance-for-a-mesh-non-repeating-heavy-scene/88117)
- [Instancing with three.js — Part 1](https://medium.com/@pailhead011/instancing-with-three-js-36b4b62bc127)
- [Merge meshes on import — three.js forum](https://discourse.threejs.org/t/merge-meshes-on-import/21097)
