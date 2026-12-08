# Pesquisa: PC de laboratório das fotos, 3D que refaz só o que mudou, cabo ajustável, biblioteca de materiais, jardinagem viva e render realista progressivo (296ª rodada, 27/10/2026)

## 1. PC de laboratório e peças de bancada (fotos do usuário)
O que as fotos mostram e como virou modelo (marcas reais trocadas por fictícias):
- **Gabinete minitorre de chapa galvanizada.** Frente preta biselada com faixa prata (POWER, RESET e LED), 2 tampas de baia 5,25",
  grade perfurada embaixo.
  - Por dentro: parede frontal com recortes e arcos do ventilador, gaiola de discos com abas e furos, trilhos de cima com furos em
    "fechadura", suporte da fonte no alto, bandeja da placa-mãe.
  - Tipo novo `pc_laboratorio`, gabinete `gab_lab_galvanizado`: 18 × 37 × 39 cm (L × A × P), fonte no alto, lateral sólida, 4 slots de
    expansão, 2 baias 5,25" e 2 de 3,5".
- **Espelho traseiro de I/O.**
  - A ATX 2.2 define a abertura do espelho em 158,75 × 44,45 mm (6,25 × 1,75"), o mesmo usado pelos espelhos avulsos de Mini-ITX.
  - O espelho agora é uma chapa com os **furos reais** das portas que a placa tem (PS/2, VGA, USB, rede, áudio…), com as molas de
    aterramento. Antes era uma placa lisa.
- **Parafusos.**
  - O padrão de chassi e fonte é o 6-32 UNC, de cabeça sextavada com flange e fenda Phillips.
  - Agora aparecem na fonte (4), nas tampas dos slots e na lateral. As tampas dos slots seguem o padrão "+ − +" das fotos.
- **Plugues com formato real.**
  - VGA/DVI: capa com nervuras para pegar, parafusos de dedo serrilhados, alívio de tensão com anéis.
  - PS/2 de teclado: blindagem redonda com 6 pinos e chave.
  - USB 3.0 tipo B do case de HD: casinha metálica com a língua azul.
- **Placa de vídeo passiva.** Dissipador preto aletado e saídas DVI, S-Video e VGA (conector `svideo` novo).
- **Bancada.**
  - Testador de fonte ATX com visor.
  - Case de HD externo: deitado ou em pé, com gaveta que abre e o HD dentro; marca fictícia "ARQUIVA".
  - Suporte do case, fonte 12 V e parafuso 6-32 avulso.

## 2. "Ao alterar um objeto, apenas aquele objeto deve ser alterado"
- **Antes.** Várias ações chamavam `View3D._rebuildScene` → `Engine3D.setScene`, que descarta e recria a cena inteira.
- **Agora.**
  - Compara a lista que seria desenhada com a fotografia da última vez (assinatura de cada objeto).
  - Só objetos mudaram: cada um é refeito sozinho (adicionar / remover / refazer incremental).
  - Objeto alterado **fora do frustum** da câmera (esfera envolvente + 2 m) fica pendente. É refeito ao entrar na vista (conferência 4×/s).
  - Paredes, portas, janelas ou mais de 80 objetos de uma vez continuam refazendo tudo.
- **Mesma ideia usada na jardinagem.** O vaso só é refeito quando a "assinatura visível" muda, e só se estiver à vista.

## 3. Cabo ajustável (vassoura, rodo, pá de lixo, pazinha)
- **Referências de mercado.**
  - Vassoura/rodo: cabo de 1,20 m (há 0,80 a 1,60 m; telescópicos até 2,2 m), Ø 22–24 mm, rosca italiana.
  - Pá de lixo longa: cabo de 75 cm.
  - Pazinha: cabo de 12 cm, Ø 28–32 mm.
- **O que se ajusta (`obj.cabo`).** Comprimento, diâmetro, material, cor, ponta (tampa, gancho, furo) e empunhadura emborrachada.
- **Medida do objeto.** A altura (ou profundidade) acompanha pelo `medidasPara` do modelo, então o modelo **não** vira "Personalizado".

## 4. Biblioteca de materiais e cores
- **Valores PBR.**
  - Metais: metalness 1, e a cor do metal é o F0 (inox ~0,78, latão, cobre e ouro nos tons de referência).
  - Dielétricos: metalness 0 e F0 ≈ 0,04.
  - Rugosidade por acabamento: polido 0,05–0,15, acetinado 0,3–0,5, fosco 0,8–0,95.
  - Referências: base "Physically Based" e as tabelas de material da Roblox/ShapeDiver.
- **Metal sem ambiente fica preto.** Os metais usam o mapa de ambiente gerado do céu (o mesmo do alumínio, `MaterialLibrary.envMap`).
- **Textura independente das UVs.** O desenho (veios, escovado, flor do galvanizado, trama, couro, granito, mármore) é aplicado por
  projeção **triplanar** em metros, como o concreto da 284ª.

## 5. Jardinagem viva
- **Ciclos reais (dias).**
  - Alface: germina em 4, colheita em ~40 (pacotes de sementes indicam 45–55 dias).
  - Girassol anão: ~70.
  - Tomate-cereja: ~65 depois do transplante.
  - Manjericão: ~45.
  - Maranta: crescimento lento; quer a terra sempre úmida, sem encharcar, e as folhas de baixo secam com a idade.
- **Biologia analítica.**
  - A umidade cai em linha reta: evaporação do vaso mais o consumo da planta, que cresce com o tamanho.
  - Isso dá os instantes exatos em que cruza 95 %, 15 % e 0 %.
  - Crescimento e saúde são integrados nesses intervalos, sem simular passo a passo.
- **Níveis.**
  - Desligado: nada roda.
  - Simples (padrão): só tempo.
  - Normal: + umidade e saúde.
  - Completo: + tweens próprios (brotar, crescer, folha nova abrindo, poda encolhendo), folhas murchas e secas, e partículas `THREE.Points`
    em arco balístico.
- **Terra.** Seca: marrom-claro, rugosidade 0,9. Molhada: marrom-escuro, rugosidade 0,4. Em 11 degraus de material em cache.
- **Folhas.** Planos finos de dupla face projetavam "acne" de sombra (manchas pretas). A sombra agora sai só da face da frente
  (`shadowSide: FrontSide`).

## 6. Render realista progressivo (path tracing próprio, sem dependências)
- **Modelo.** O `three-gpu-pathtracer` mostra o caminho: BVH em texturas float, acumulação progressiva em blocos (tiles) e GGX
  (Trowbridge-Reitz). Ele seria dependência nova, então o path tracer foi escrito no projeto.
- **BVH.**
  - SAH com 12 caixas no maior eixo dos centróides (Wald 2007: quase a qualidade do SAH completo, construção bem mais rápida).
  - Folhas de até 4 triângulos.
  - Construída em **fatias de poucos ms por quadro** (geradores JS), para o 3D não parar.
- **Material GGX.** Amostragem da normal de microfaceta (Walter et al. 2007).
  - Peso = F·G·(v·h)/((n·v)(n·h)).
  - Lambert por cosseno; Fresnel de Schlick.
  - Vidro: Fresnel decide reflexão ou refração; vidro fino atravessa sem desviar.
- **Neblina.**
  - Usa a **mesma lei** da neblina do 3D (linear near/far ou exponencial²) em cada trecho, sem ruído.
  - "Raios de sol" (opcional): uma amostra no trecho, com raio de sombra e fase Henyey-Greenstein (g = 0,6; pbrt §11.2).
  - Uma primeira versão sorteava a distância livre (meio homogêneo). Dava granulado e neblina mais densa que a do 3D, por isso foi trocada.
- **Não travar.**
  - Os blocos por quadro se ajustam pelo tempo do quadro (alvo de FPS escolhido).
  - A leitura para a janela é **assíncrona**: `readPixels` num Pixel Buffer Object + `fenceSync`; os bytes só são copiados quando
    `getSyncParameter` diz SIGNALED. Evita o "GPU stall due to ReadPixels".
- **Câmera.**
  - A do personagem é fotografada no clique.
  - A do objeto Câmera vem de `CameraPin.paraThree()`: um `THREE.PerspectiveCamera` montado sob demanda, com a mesma pose e FOV do
    "Ver através desta câmera".
  - O objeto continua sendo dado (JSON).

## Fontes
- [ATX Specification 2.2 (xdevs)](https://xdevs.com/doc/_PC_HW/Form_factors/atx2_2.pdf)
- [Mini ITX I/O shield dimensions (SFF.net)](https://smallformfactor.net/forum/threads/mini-itx-i-o-shield-dimensions.14323/)
- [three-gpu-pathtracer (GitHub)](https://github.com/gkjohnson/three-gpu-pathtracer)
- [Wald 2007 — On fast construction of SAH-based BVHs](https://www.sci.utah.edu/~wald/Publications/2007/ParallelBVHBuild/fastbuild.pdf)
- [Building good BVHs (Saarland, slides)](https://graphics.cg.uni-saarland.de/courses/cg1-2018/slides/Building_good_BVHs.pdf)
- [Walter et al. 2007 — Microfacet Models for Refraction through Rough Surfaces](https://www.cs.cornell.edu/~srm/publications/EGSR07-btdf.html)
- [Matt Pharr — Let's Stop Calling it "GGX"](https://pharr.org/matt/blog/2022/05/06/trowbridge-reitz)
- [pbrt 3ed — 11.2 Phase Functions](https://pbr-book.org/3ed-2018/Volume_Scattering/Phase_Functions)
- [MDN — WebGL2RenderingContext.clientWaitSync()](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/clientWaitSync)
- [Babylon.js forum — Speeding up readPixels](https://forum.babylonjs.com/t/speeding-up-readpixels/12739)
- [Physically Based — banco de valores PBR (80.lv)](https://80.lv/articles/physically-based-a-database-of-pbr-values-for-real-world-materials/)
- [ShapeDiver — Metalness / Roughness](https://help.shapediver.com/doc/metalness-roughness)
- [Roblox — Material reference](https://create.roblox.com/docs/art/modeling/material-reference)
- [Johnny's Seeds — Sunland Lettuce](https://www.johnnyseeds.com/vegetables/lettuce/romaine-lettuce-cos/sunland-lettuce-seed-4788.11.html)
- [Johnny's Seeds — Teddy Bear Sunflower](https://www.johnnyseeds.com/flowers/sunflowers/dwarf-sunflowers/teddy-bear-sunflower-seed-1437.11.html)
- [Epic Gardening — Prayer plant (Maranta)](https://www.epicgardening.com/prayer-plant/)
