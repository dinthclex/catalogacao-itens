# 316ª rodada — estante, cesto, escorredor, xadrez 3D, grua, veículos (rodas, moto, faróis), cinematógrafo, paleteira/empilhadeira, redes, estádios, Coliseu, Torre de Pisa e recursos do renderizador

Pesquisa de apoio às mudanças da 316ª rodada (01/11/2026). Medidas em metros; marcas fictícias.

## 1. Estante de aço — cantoneira perfurada

- As colunas de estante de aço são cantoneiras em "L" de chapa dobrada (abas de ~30 mm, chapa 14–16, ~1,9 mm) com **furos oblongos**
  em fila, a passo regular, para encaixar os parafusos das prateleiras em qualquer altura.
- No app: opção **Furos de verdade (vazados)** — cada aba vira uma extrusão com furos oblongos de 7 × 18 mm a cada 25 mm (dá para ver
  através); a opção **Textura** (padrão, mais leve) mantém o desenho dos furos.

## 2. Cesto de roupa e escorredor

- Cesto: a parede passou a ter as duas faces (perfil fechado: sobe por fora, desce por dentro com a espessura), então a parte oca aparece
  ao abrir a tampa; o retangular virou fundo + 4 paredes.
- Escorredor: os pratos ficam **em pé entre as divisórias** (plano perpendicular ao comprimento do escorredor, ~9° de inclinação), copos de
  boca para baixo na grelha e talheres no porta-talheres. Encaixes: 8 pratos, 3 copos/xícaras/canecas, 4 talheres (inox); 6 pratos
  (plástico). A louça que aparece é **exemplo** (como o mural): no painel "Esvaziar" / "Louça de exemplo"; no 3D, E pega e põe.

## 3. Xadrez

- Janela 2D com casas de tamanho fixo (48 px; grade de 8 × `--q`, o tabuleiro não encolhe).
- Modo 3D: a jogada é feita clicando nas peças/casas do próprio tabuleiro do cenário (raio na malha → casa do ponto atingido; se uma peça
  esconde a casa de destino de um lance possível, vale a casa do plano). Marcas: casa escolhida, lances possíveis, último lance, xeque.

## 4. Grua de torre — subir a escada

- Escadas de grua sobem por dentro do mastro treliçado, com plataformas de descanso (EN 14439 / manuais de fabricantes). O gatilho da
  escalada exigia estar a menos de 60 cm do eixo da escada (dentro do mastro); agora basta estar encostado no mastro.

## 5. Veículos — rodas, suspensão, moto e faróis

- **Giro sem patinar:** θ = distância / raio (raio medido na malha do pneu).
- **Ackermann:** tg δi = L / (Rc − b/2) e tg δo = L / (Rc + b/2), com Rc = L / tg δ (L = entre-eixos, b = bitola) — a roda de dentro
  esterça mais. Empilhadeiras esterçam pelas rodas de trás.
- **Suspensão por roda:** o piso é lido sob cada pneu; o veículo segue o plano das rodas (arfagem e rolagem) e cada roda sobe/desce o que
  sobra (amortecedor independente).
- **Moto:** inclinação na curva tg φ = v² / (g·r) = v·ω / g; o guidão, o garfo, o farol e a roda da frente esterçam juntos.
- **Faróis (CTB):** farol baixo é o de uso normal (inclusive de dia em rodovias de pista simples) e o certo na **neblina** (o alto reflete
  na névoa); o **alto** só em via sem iluminação e sem veículo à frente ou na contramão — usar o alto com alguém vindo ofusca o motorista
  (art. 223 do CTB). No app: 4 modos (alto, baixo, automático, desligado); o automático acende o baixo à noite, na chuva e na neblina
  densa; um veículo com o alto aceso apontado para a câmera produz um clarão na tela.

## 6. Cinematógrafo — o filme correndo

- Projetor de cinema: movimento **intermitente** (garra no Cinématographe Lumière; cruz de malta/Geneva no 35 mm) — o filme anda um
  quadro (passo de 19 mm) em cerca de 1/4 do tempo do quadro com o obturador fechado e fica **parado** na janela no resto do tempo.
- No app: a fita (35 mm de largura) sai da bobina de cima, passa pela janela entre a lâmpada e a objetiva e vai para o saco/bobina de
  baixo, com os quadros do próprio filme e as perfurações; a bobina de cima esvazia e a de baixo enche.

## 7. Logística — paleteira e empilhadeira

- **Paleteira manual:** a unidade de direção (rodas Ø 200 mm, bomba hidráulica e timão) fica no chão; bombeando, a haste da bomba ergue o
  chassi; os roletes de carga (tandem Ø 80 mm) ficam em balanças (bogies) ligadas por hastes que correm dentro dos garfos até a alavanca
  no calcanhar — os roletes descem quando o garfo sobe (patentes "pallet truck with hydraulic lift").
- **Empilhadeira contrabalançada 2,5 t:** entre-eixos ~1,6 m, pneus 7.00-12 / 6.00-9, teto de proteção ~2,15 m, torre dupla de 3,0 m,
  garfos classe II (ISO 2328) de 1 070 × 100 × 40 mm, cilindro de GLP de 20 kg no contrapeso; rodas traseiras de direção.
- **Pegar paletes:** garfos baixos dentro das entradas do palete (4 entradas no PBR), R ergue — o palete sobe apoiado no tablado (a 96 mm
  da base) e acompanha a empilhadeira; F desce até apoiar e solta. NR-11: operador treinado, carga máxima indicada.

## 8. Redes (rede de cordas) e estádios

- Rede de proteção de campo: polietileno, **fio 4 mm, malha 12 × 12 cm** (SINAPI/ORSE), em postes a cada ~3 m com cabo de aço; alambrado
  de arame galvanizado com losango de ~5 cm até 2 m; rede de gol com malha de 10–12 cm.
- Como fazer bem com textura: textura de **uma malha** repetida em metros (escala real), alphaTest (sem ordenar transparência) e
  **mipmaps com cobertura preservada** — ao reduzir a textura, o alfa é reescalado para manter a fração de fio acima do limiar (como o
  "mipMapsPreserveCoverage" dos motores de jogo) e o fio é mantido contínuo (máximo do bloco 2 × 2); anisotropia máxima nos ângulos
  rasantes. Assim a rede fica nítida de perto e não some nem vira borrão de longe.
- Estádio olímpico: pista de 400 m com retas de 84,39 m, curvas de raio 36,5 m e 8 raias de 1,22 m; campo de 105 × 68 m dentro da pista.

## 9. Monumentos

- **Coliseu (Anfiteatro Flaviano):** elipse de ~189 × 156 m, ~48 m de altura, 80 arcos por andar em 3 andares de arcadas (ordens toscana,
  jônica e coríntia) + ático com pilastras e janelas; arena de ~83 × 48 m; travertino. Hoje o anel externo só está completo no lado norte.
- **Torre de Pisa:** 55,86 m (lado baixo) / 56,67 m (lado alto), Ø externo de 15,48 m na base, 8 andares (térreo, 6 galerias, cela dos
  sinos), 207 colunas, 7 sinos; inclinação de ~3,97° hoje (≈ 5,5° antes da estabilização de 1990–2001).

## 10. Recursos do renderizador (os 3 prompts — o 1º arquivo veio vazio)

- **Nanite** é exclusivo da Unreal Engine; no navegador (three.js) o equivalente é LOD + texturas bem filtradas.
- **LOD com 3 níveis** por distância (proporcional ao tamanho do objeto) e **transição por dithering** (padrão de Bayer 4 × 4: o nível que
  sai descarta os pixels que o nível que entra desenha) — evita o "pop-in" sem precisar de transparência ordenada.
- **PBR + Parallax Occlusion Mapping** no MeshStandardMaterial via onBeforeCompile: base tangente pelas derivadas de tela (dFdx/dFdy da
  posição e da UV), ray marching com número de passos entre uMinSamples e uMaxSamples conforme o ângulo (menos passos de frente),
  interpolação entre as duas últimas camadas e textureGrad (gradientes corretos dentro do laço).
- **Mipmaps e anisotropia:** filtro trilinear (LinearMipmapLinearFilter) e anisotropia até o máximo da placa
  (renderer.capabilities.getMaxAnisotropy()).
- **Streaming de texturas e dispose:** 256 px de longe e 1024 px perto (gerada em segundo plano); a de 1024 é liberada quando ninguém
  está perto; materiais clonados do LOD são liberados quando o monumento sai da cena.
- **TWEEN:** voo da vista aérea ao close-up (Torre de Pisa com a inclinação, arena do Coliseu, gramado do estádio), com o TWEEN.update do
  laço do 3D (sem engasgos), interrompido por W/A/S/D.
- **Padrões (Configurações 3D › 🏛️ Monumentos e redes):** todos ligados — o LOD e o streaming reduzem custo e memória, o dithering só
  atua na faixa de troca, o POM só no nível de perto e com passos adaptativos (qualidade média 8–24), os mipmaps de cobertura não custam
  nada no quadro (são gerados uma vez).

## Fontes

- Unity — TextureImporter.mipMapsPreserveCoverage: https://docs.unity3d.com/ScriptReference/TextureImporter-mipMapsPreserveCoverage.html
- NVIDIA Research — Hashed Alpha Testing (Wyman, 2017): https://research.nvidia.com/sites/default/files/pubs/2017-02_Hashed-Alpha-Testing/Wyman2017Hashed.pdf
- Orçamentor (SINAPI) — Rede de proteção de polietileno, fio 4 mm, malha 12 × 12 cm: https://orcamentor.com/insumo/44684/
- Navirai/MS — orçamento de rede para quadra: https://transparencia.navirai.ms.gov.br/wp-content/uploads/2021/09/orcamento-rede-para-quadra-engeluga.pdf
- three.js — MeshStandardMaterial: https://threejs.org/docs/pages/MeshStandardMaterial.html
- three.js forum — Parallax mapping with MeshStandardMaterial: https://discourse.threejs.org/t/parallax-mapping-with-meshstandardmaterial-pbr/6105
- PlayCanvas — Parallax mapping: https://developer.playcanvas.com/user-manual/graphics/physical-rendering/parallax-mapping/
- SBCODE — Anisotropic filtering in three.js: https://sbcode.net/threejs/anistropic
- Cesium — Smoother LOD transitions with dithered opacity masking: https://cesium.com/blog/2022/10/20/smoother-lod-transitions-in-cesium-for-unreal/
- OpenMW — Object fade in and LOD cross-fade: https://gitlab.com/OpenMW/openmw/-/issues/6632
- Wikipedia — Intermittent mechanism: https://en.wikipedia.org/wiki/Intermittent_mechanism
- Wikipedia — Geneva drive: https://en.wikipedia.org/wiki/Geneva_drive
- Jungheinrich — How does a pallet truck work: https://www.jungheinrich-profishop.ch/en/profi-guide/how-does-a-pallet-truck-work
- Google Patents — US4497501A Pallet truck with hydraulic lift: https://patents.google.com/patent/US4497501
- Global Industrial — What is a pallet jack and how does it work: https://www.globalindustrial.com/knowledge-center/article/what-is-a-pallet-jack-how-does-it-work-and-how-to-maintain-one
- Yale — ficha técnica GP2.0–3.5N: https://dev.yale.com/globalassets/coms/yale/brazil/documents/ice-pneumatic/gp2.0-3.5n_ficha-técnica.pdf
- Crown — especificações C-B 2,5–3,5 t: https://www.crown.com/content/dam/crown/pdfs/pt-br/specifications/portuguese-spec-c-b-25-35.pdf
- Caterpillar — garfos de palete (classes ISO 2328): https://www.cat.com/pt_BR/products/new/accessories/fork-accessories/pallet-fork-tines/1000024239.html
- Manitowoc — tower crane manual: https://www.manitowoc.com/media/18041/download
- EN 14439 (gruas de torre) — catálogo: https://standards.globalspec.com/std/14462359/nen-en-14439
- The Contact Patch — Ackermann geometry: https://the-contact-patch.com/book/road/c0504-ackermann-geometry
- Firgelli — Ackermann steering linkage: https://www.firgelliauto.com/blogs/mechanisms/ackermann-steering-linkage
- arXiv — The Physics of Motorcycles and Fast Bicycles (lean and counter-steering): https://arxiv.org/pdf/1611.03857
- CTB Digital — comentário ao art. 224: https://ctbdigital.com.br/comentario/comentario224/
- Consulta de Placa — Farol alto e o art. 223 do CTB: https://consultadeplaca.net/blog/farol-desregulado-e-luz-alta-artigo-223-ctb
- Jovem Pan — Como usar o farol de neblina corretamente: https://jovempan.com.br/noticias/brasil/como-usar-o-farol-de-neblina-corretamente-e-evitar-multas-no-transito.html
- AECweb — Cantoneira perfurada: https://www.aecweb.com.br/produto/cantoneira-perfurada/55814
- Seguro Viagem — Coliseu de Roma, guia: https://www.seguroviagem.srv.br/blog/coliseu-roma-guia-completo/
- World History Encyclopedia — Colosseum: https://www.worldhistory.org/Colosseum/
- Toda Matéria — Torre de Pisa: https://www.todamateria.com.br/torre-de-pisa/
- Geography Worlds — Leaning Tower of Pisa: https://geographyworlds.com/blog/leaning-tower-pisa-guide/
- Univates — Estádio olímpico (pista de atletismo): https://univates.br/media/centro_cultural/estadio_olimpico.pdf
