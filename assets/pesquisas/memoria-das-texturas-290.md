# Memória das texturas: a mesma imagem guardada três vezes (379ª)

Notas da 379ª rodada, lote 3. As medidas são do navegador de teste (sem placa de vídeo, 2 núcleos, 8 GB): servem para comparar uma com a outra, não para prever o número do seu computador.

## 1. O que foi visto

No mapa de exemplo da 378ª, aba "Torre do catálogo", a página passava de 4 GB depois de visitar os 13 andares, e a aba do navegador fechava sozinha por falta de memória. A v1329 fazia o mesmo.

Cada placa, quadro, painel, visor e rótulo do 3D é uma imagem desenhada num *canvas*. Essa imagem ficava em três lugares:

| Lugar | Para que serve | Até quando ficava |
|---|---|---|
| Canvas | Desenhar a imagem, uma vez só | Para sempre: o depósito de texturas dos objetos nunca é esvaziado |
| Placa de vídeo | Pintar o objeto | Até o 3D fechar, mesmo com o andar já desmontado |
| Malha única (atlas ou camadas) | Pintar tudo numa chamada | Enquanto a malha existir |

Sem placa de vídeo, a coluna "placa de vídeo" também é memória do computador. Só os canvas somavam 1,6 GB, ou 1.594 MB em cerca de 1.400 imagens.

## 2. O que passou a ser feito

1. **Canvas sem uso adormece.** Passando do limite, os que estão parados há mais tempo são compactados sem perda (formato QOI, num trabalhador à parte) e o canvas fica com 1 ponto. O objeto do canvas é o mesmo; quem guarda uma referência a ele não percebe.
2. **Qualquer uso acorda.** Mandar para a placa, desenhar com ele, desenhar nele com um contexto guardado, exportar ou ler: a imagem volta antes de o comando valer, com cor, fonte e transformação como estavam. Quem é redesenhado (relógio, visor, tela) fica 10 minutos sem adormecer.
3. **Textura que não aparece sai da placa.** Passando do limite, saem as que não são desenhadas há 45 segundos de 3D em movimento. Voltam sozinhas quando a peça reaparece.
4. **Foto da face do gabinete.** O modelo detalhado usado só para fotografar as faces ficava inteiro na placa. Agora sai depois da foto: de 5.500 para 2.800 malhas na placa, na mesma volta pela torre.

Limite automático: 96 MB em computador de até 4 GB, 256 MB nos outros. Muda em Configurações 3D › 🧠 Memória das texturas.

## 3. Por que QOI

| Formato | Compactar | Voltar | Serve? |
|---|---|---|---|
| PNG ou WebP (`toBlob`) | O resultado chega depois | Só carregando uma imagem, que também chega depois | Não: quem precisa da imagem precisa dela agora |
| `CompressionStream` | Chega depois | Chega depois | Não |
| QOI | Uma passada, num trabalhador à parte | Uma passada, na hora: 5 ms em média, 88 ms no pior desenho medido | Sim |

O QOI guarda cada ponto como repetição, volta a uma de 64 cores recentes ou diferença pequena para o anterior. Medido em 540 desenhos da torre (1.243 MB): ficaram com 23 % do tamanho, tanto as placas quanto as gravuras.

## 4. Medidas

| Mapa | Antes: página | Depois: página |
|---|---|---|
| Torre do catálogo, 13 andares | Passava de 4 GB; com todas as gravuras e pinturas no disco, a aba fechava | 2,7 GB, e a volta inteira termina |
| Mapa de trabalho grande | 1.278 MB | 1.151 MB |
| Mapa de trabalho médio | 593 MB | 602 MB (não passa do limite: nada a fazer) |

Quatro voltas seguidas pela torre: 849, 898, 966 e 933 MB de memória do JavaScript. Não cresce sem parar.

Imagem: ida, volta e cena refeita em quatro andares, com e sem a economia, 0,0 % de diferença. Dois canvas com os mesmos comandos sorteados, um deles adormecendo a qualquer momento (400 sequências, 3.948 sonos): iguais ponto a ponto. A exceção é a sombra borrada desenhada depois de acordar, que muda até 6 níveis em 255 na beirada.

## 5. Dois defeitos antigos que apareceram no caminho

**A gravura cinza.** Com a malha única em modo atlas, a gravura entrava antes de a imagem chegar do disco e ficava com o retângulo cinza de espera. A malha guardava um ladrilho por imagem e não olhava se o desenho tinha mudado. Agora o ladrilho é repintado no mesmo lugar, sem remontar a célula. Quem muda pela terceira vez sai da malha e é desenhado à parte.

**Trocar o filtro mandava todas as imagens de novo.** O filtro da textura (nítido, suave, "rápido") é só um parâmetro na placa, mas a troca era feita pedindo o reenvio da imagem. No desenho por software isso copiava todas as imagens da cena. E quem vigia "o desenho mudou?" via 135 quadros redesenhados e passava a desenhá-los um a um, para sempre. Agora o parâmetro muda direto: 0 imagens reenviadas, contra 5 a 7 numa cena pequena, com a mesma imagem na tela.

## 6. Regras para objeto novo

- Desenhe a textura num canvas e use `THREE.CanvasTexture`: ela entra na conta sozinha.
- Pode guardar o contexto e redesenhar quando quiser. Não é preciso saber se o canvas está adormecido.
- Canvas que recebe desenho a todo momento e não deve ser compactado: `canvas._fica379 = true`.
- Para mudar só o filtro ou a nitidez em ângulo: `Ritmo375.filtrar(renderer, textura, true)`, e não `needsUpdate`.

## Fontes

Nenhuma página da internet foi consultada nesta parte. O formato QOI é conhecido e foi escrito de memória, conferido de ida e volta com imagens do próprio app; o resto são medidas do navegador de teste e leitura do código do app e do three.js r160 que vai junto com ele.

Arquivos: `js/texturas-soltas-379.js`, `js/superficie-375.js`, `js/ritmo-375.js`, `js/celula-unica-378.js`, `js/gabinete-simplificado-365.js`, `js/engine3d.js`.
