# 198 · [360ª, lote C] Marco de alumínio, janela de bandeiras com ar-condicionado, texturas roladas, lajota 51, tinta e ação do tempo

## 1. Marco e batente de alumínio em qualquer porta
- O marco de alumínio da Porta 25 é um perfil anodizado natural (champanhe claro, ~4 × 6 cm) que faz as duas funções: é o **marco** (fixo
  no vão) e o **batente** (a folha fecha contra ele). Por isso a opção "Material do marco: Alumínio" troca o material das peças **fixas** da
  porta (montantes, travessa e o U que reveste o vão) pelo mesmo alumínio — a folha continua a do modelo.
- Porta 25 sem veneziana: as aletas saem; fica o marco de alumínio com a travessa (o vão de cima aberto, como uma bandeira vazada).

## 2. Janela de várias bandeiras com ar-condicionado de janela
- A da foto: caixilho branco, larga e baixa (recorte de 197,5 × 89 cm), uma grade de bandeiras de vidro. O aparelho de janela atravessa a
  grade: as bandeiras que ele ocupa são retiradas e o vão que sobra é fechado com chapa; a parte de trás do aparelho (o **condensador**, com
  as aletas e as entradas de ar laterais) precisa ficar **do lado de fora** para trocar calor — por isso ele "sai" pela janela.
- Apoio: **mão-francesa** (suporte em triângulo) de cantoneira: o montante é chumbado/parafusado na parede, o braço horizontal fica sob o
  aparelho e a diagonal transfere o peso para a parede. Aparelhos de 7.500–10.000 BTU/h têm cerca de 47–56 cm × 34–40 cm × 55–60 cm
  (usado: 56 × 40 × 58 cm) e pesam 20–35 kg, daí os dois triângulos.

## 3. Textura rolada, travertino e projetada
- **Rolada**: revestimento acrílico (massa texturizada) aplicado com rolo de textura (espuma rígida, "cabelo de anjo"): o rolo puxa a massa e
  deixa grumos com fendas finas entre eles. **Travertino rolado**: depois do rolo, a desempenadeira passa de leve e achata as pontas (platôs
  ligados). **Projetada**: a massa é jateada com pistola (respingos maiores) e alisada de leve.
- No app: um mapa de altura tileável (ruído suave) cujas **isolinhas** viram a rede de fendas; as ilhas entre elas são os grumos (topo
  áspero na rolada, achatado no travertino, respingos largos na projetada). Do mesmo mapa saem a cor (luz rasante + fundo das fendas
  escuro) e o relevo (bumpMap) — gerados **uma vez** e guardados.

## 4. Lajota 51 × 51: por que o sulco parecia subir
- O relevo já tinha a junta embaixo; o problema era a **cor**: o boleado escurecia até a borda e a junta era um cinza **mais claro** que essa
  faixa — duas linhas escuras com uma clara no meio, que o olho lê como um friso saliente. Agora o fundo do sulco é a parte mais escura, a
  quina de cima tem um fio claro e o boleado é um quarto de círculo mais fundo. A versão escurecida tem a base mais escura, mais manchas e
  limo.

## 5. Tinta sobre a textura, clarear/escurecer e ação do tempo (pesquisa e implementação)
- **Como se faz em motores 3D**: a tinta muda o **albedo** (a cor difusa) e a **rugosidade** (fosco/acetinado/brilhante), mas não a
  **normal**/relevo — por isso o relevo continua visível sob a tinta (o mesmo princípio dos "decals"/camadas de material dos motores PBR).
  Uma demão fina deixa o desenho de baixo aparecer: mistura (lerp) entre a cor do desenho e a cor da tinta pela **cobertura**.
- **Otimizações usadas**: (1) nada de textura nova por objeto — o ajuste é um trecho de shader (onBeforeCompile) aplicado ao material
  clonado de quem usa a opção; (2) o mesmo programa de GPU para todos (customProgramCacheKey 't360'), os valores vão em uniforms;
  (3) a sujeira é **uma** textura de 256 px pré-gerada, projetada pela posição no mundo (sem UV), com escorrimento esticado na vertical
  das paredes; (4) o assador junta peças por "balde" de material — a chave agora inclui os valores da tinta/ação do tempo
  (userData.chaveAssador), senão duas peças com tintas diferentes cairiam no mesmo balde e ficariam com a cor da primeira (foi exatamente
  o que o teste mostrou antes da correção); (5) o trecho entra depois da cor por vértice/instância, então funciona também nas peças
  agrupadas em lote.
- **Clarear/escurecer**: multiplicação da cor (custo zero). **Escala/deslocar/girar** por face da parede: só a matriz de UV da cópia da
  textura (custo zero no quadro).

## Fontes
- AECweb — Textura rolada: https://www.aecweb.com.br/produto/textura-rolada-design/132394
- Zap Imóveis — tipos de textura para parede: https://www.zapimoveis.com.br/blog/casa-e-decoracao/arquitetura/tudo-que-voce-precisa-saber-sobre-textura-para-parede/
- Loja do Mecânico — como aplicar textura na parede: https://www.lojadomecanico.com.br/blog/como-aplicar-textura-parede/
- three.js forum — onBeforeCompile e customProgramCacheKey: https://discourse.threejs.org/t/defines-vs-customprogramcachekey/43711
- three.js forum — onBeforeCompile só uma vez por material: https://discourse.threejs.org/t/onbeforecompile-fires-only-once-although-i-set-needsupdate-true/38614
- three.js forum — tingir sem afetar a textura: https://discourse.threejs.org/t/how-to-change-object-color-of-an-instant-mesh-shader-material-without-tinting-the-texture/81169
