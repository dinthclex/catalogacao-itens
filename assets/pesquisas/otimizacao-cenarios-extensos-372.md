# 257 — Cenários extensos e cenários densos: como as engines desenham muito com pouco (372ª rodada)

**Pedido:** testar o Ver em 3D com mapas de muitos objetos, cidades com quilômetros de estradas, cenários densos, fauna e flora animadas,
várias resoluções (total, 800 × 500, 500 × 300) e distâncias (5 km a menos de 100 m), andar e olhar em volta, FrontSide × DoubleSide,
texturas/sombras/vidro; o IF-mapa com e sem telhados; pesquisar como as engines resolvem, implementar, medir de novo e comparar.
O relatório com as capturas está em `assets/docs/desempenho-372/`.

## O que as fontes dizem

**Juntar chamadas de desenho (batching).** Cada malha é ao menos um pedido de desenho à placa de vídeo; o manual do three.js mostra
19 mil caixas indo de menos de 20 fps para 60 fps ao fundir as geometrias numa só — com o custo de não poder mais mexer em cada parte
separadamente ([three.js — Optimize Lots of Objects](https://threejs.org/manual/en/optimize-lots-of-objects.html)). A Unity faz isso de
dois jeitos: o *static batching* junta objetos parados (custa memória e os objetos não podem se mexer) e o *dynamic batching* junta malhas
pequenas na CPU a cada quadro; nos dois casos "a Unity ainda consegue cortar as malhas individualmente", e só se junta o que tem o mesmo
material ([Unity — Draw call batching](https://docs.unity3d.com/2021.3/Documentation/Manual/DrawCallBatching.html),
[Unity — escolher o método](https://docs.unity3d.com/Manual/optimizing-draw-calls-choose-method.html)). O three.js tem o `BatchedMesh`:
um material, muitos objetos, uma chamada (multi-draw), com corte por objeto e `setVisibleAt`/`setMatrixAt`
([three.js — BatchedMesh](https://threejs.org/docs/api/en/objects/BatchedMesh.html)).

**Nível de detalhe hierárquico (HLOD).** A Unreal troca vários atores estáticos por uma malha combinada e simplificada à distância,
"diminuindo o número de chamadas de desenho por quadro" ([Unreal — Hierarchical Level of Detail](https://dev.epicgames.com/documentation/en-us/unreal-engine/hierarchical-level-of-detail?application_version=4.27)).
O nível de detalhe é escolhido pelo tamanho que o objeto ocupa na tela.

**Água e blocos:** nota 258.

## O que a bancada mostrou no app (antes)

1. **O assar não é instantâneo.** O 🔥 Assar automático funde as peças de cada célula de 40 m — mas em tempo de execução, 12 ms por vez
   (e no máximo a cada 2 s enquanto o cenário monta). No IF-mapa com todas as camadas, durante o primeiro minuto quase tudo estava solto:
   olhando para o campus a 15 m de altura, **8.145 chamadas de desenho e 2,3 milhões de triângulos** (7.092 chamadas das peças soltas:
   vigas-calha, emendas, vigas, pilares). Com 1–2 fps, cada quadro dava 12 ms ao assar — ele levava minutos, e o fps baixo o deixava mais
   lento (círculo vicioso). É por isso que "o assar não resolveu": ele resolve, mas chega tarde.
2. **Medidas viram milhares de nós.** As 3.688 medidas da planta do IF-mapa viravam 44.746 nós no 3D (mais que todos os prédios juntos,
   28.040) e 3.688 rótulos HTML reposicionados a cada quadro.
3. **Varreduras da cena inteira.** Uns dez módulos percorriam a cena inteira (72 mil nós) de 0,4 em 0,4 s procurando os poucos nós que lhes
   interessam; o robô ainda procurava cada nó no mapa com `.find()` (7.220 objetos).
4. **Observador de mutações da página inteira.** Um observador das janelas recebia dezenas de milhares de registros por segundo por causa
   dos rótulos (923 ms de CPU a cada 8 s).
5. **Triângulos sem nível de detalhe.** Textos 3D com ~30 mil triângulos cada, obras grandes e células fundidas com todo o detalhe mesmo
   ocupando poucos pixels.
6. **Montagem repetida.** A correção de z-fighting refazia a varredura de triângulos para cada PC igual (435 ms em 8 s ao abrir 5 km).

## O que foi implementado (372ª)

| Técnica das engines | No app |
|---|---|
| Lista de componentes mantida pela engine, em vez de procurar na cena | `js/cena-indice-372.js`: versão da estrutura por nó (sobe no nó e nos ancestrais); listas por marca refeitas só quando algo mudou DENTRO da raiz. Robôs, lâmpadas-piloto, vidros, partes que oscilam, líquidos, luzes de soquete, guias de cota e faces passaram a usá-lo. |
| Cull distance de detalhes pequenos | `js/medidas-3d-372.js`: com mais de 200 medidas, só as a até 40 m da câmera são montadas (máx. 300). |
| LOD por tamanho na tela, gerado automaticamente | `js/lod-malhas-372.js`: malhas com ≥ 3.000 triângulos ganham níveis de ~35 % e ~10 % (meshoptimizer `simplify`/`simplifySloppy`), com os mesmos vértices, escolhidos pelo raio ÷ distância. |
| Static batching em tempo de carga | `js/assador.js`: orçamento adaptativo — com muitas células por fundir, até 90 ms por vez e a cada 0,5 s enquanto o cenário monta. |
| Memória de resultados de pré-processamento | `js/anti-zfighting-365.js`: o resultado fica guardado pela assinatura das geometrias e posições; o 2º PC igual não refaz a varredura. |
| Não forçar layout nem observar o DOM inteiro | `js/ajustes-351.js` vigia só os filhos diretos do body (e ignora os rótulos de medida); `js/app-362.js`, `js/vigia-travamento-362.js` e `js/ferramentas-3d-362.js` usam um ResizeObserver para saber se o 3D está à vista. |
| Instrumentação | `js/bancada-desempenho-372.js`: a mesma bancada nas Configurações 3D, para medir no PC com a placa de vídeo de verdade. |
