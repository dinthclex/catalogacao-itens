# Pesquisa 279 — exportar, personagem 2D↔3D, medidas no 3D, placa cesteiro, histórico, viga-parapeito, inicialização, colar e desempenho

**Rodada:** 279ª (23/10/2026)

## 1. Nome do arquivo na exportação

- **Onde:** o campo "📄 Nome do arquivo" fica logo abaixo de "O que vai nessa exportação:" (js/settings.js, `_openExportModal`).
- **Nome automático:**
  - formato `NomeDoMapa-catalogacao-<backup|mapa|mapas|patrimonios|imagens>-AAAA-MM-DD_hh-mm`;
  - com mais de um mapa marcado: `PrimeiroMapa_e_mais_N_mapas-…`;
  - o nome é limpo de acentos e de caracteres inválidos.
- **Edição:**
  - editado à mão, fica o que foi digitado (só os caracteres proibidos em nomes de arquivo viram "_");
  - apagado, volta ao automático.
- **Formato:**
  - "Tudo junto" usa `nome.json`;
  - "Um arquivo por categoria" usa `nome-<categoria>.json`;
  - "Um arquivo por item": cada mapa começa com o nome dele (`NomeDoMapa-catalogacao-mapa-….json`).

## 2. Posição do personagem 2D ↔ 3D

- **Causa:** ao entrar no 3D, o estado guardado do último "Ver em 3D" (`View3D._v3dEstadoSalvo`) sobrescrevia sempre a posição do personagem 2D. Quem andava no 2D (Modo Navegação) e entrava de novo no 3D voltava para onde tinha saído do 3D.
- **Correção:**
  - ao sair do 3D, guarda-se a posição do personagem 2D gravada (`p2d`);
  - ao entrar, se o personagem 2D andou mais de 5 cm (ou girou), valem a posição e a direção do 2D;
  - a altura, o pitch e a gravidade continuam os guardados.
- **3D → 2D:** já gravava `MapView._personagem2D`. O ponto de vista do 2D ao voltar segue a opção "🔭 Voltar ao mapa 2D" das Configurações 2D ("Centrada no personagem" centraliza nele).

## 3. Medida (Trena) no 3D

O rótulo das medidas salvas usava `dist.toFixed(2) + 'm'`, por isso 1,75 cm aparecia como "0.02m". Agora usa o mesmo formatador do 2D:

- `MapView._formatMedida2DLabel(dist, m.passo)`: cm abaixo de 1 m, vírgula decimal e as casas que o passo da Trena exige;
- o valor manual, quando a medida é manual;
- o "≈" das medidas estimadas.

Os rótulos auxiliares (alturas, guias) também passam por esse formato (`_fmtM279`).

## 4. Placa cesteiro

**Bloco:** 379 cm / 15 = 25,27 cm.

- 2 × 2 quadrados de 12,63 cm, cada um com 5 filetes.
- Os quadrados em diagonal têm a mesma direção: horizontal em cima à esquerda e embaixo à direita; vertical nos outros dois.
- Sulco de 4 mm entre os filetes e entre os quadrados, formando o "+" no meio do bloco.
- Rejunte na borda do bloco.

**Sobra:**

- `inteiras` (padrão) vale também sem a faixa de concreto: o que não dá um bloco inteiro vira cimento, dividido entre os dois lados do eixo, ou só nos lados que têm faixa.
- `inteiras: false`: o bloco seguinte cortado na borda.

## 5. Histórico

- **Ferramenta Apagar:**
  - já empilhava os passos, mas a janela do Histórico aberta não se atualizava em `push()` (só em desfazer/refazer), por isso a exclusão "não aparecia";
  - agora `push()` redesenha a janela.
- **Limite:** `MAX` virou `Infinity`. O limite opcional vem de `MapConfig.historicoLimite` (0 = sem limite).
- **Guardar ao recarregar** (`MapConfig.historicoGuardarRecarga`, padrão desligado). Os comandos são funções e não dá para gravá-los, então:
  - a cada passo que muda o mapa, guarda-se a diferença do mapa: chaves trocadas e, nas listas com id, só as entidades que mudaram, as removidas e a ordem, nos dois sentidos;
  - tudo vai para `DB 'historicoGuardado'`;
  - o "antes" vem de fotos estáveis do mapa tiradas 350 ms depois de cada `DB.saveMap` (e ao abrir o mapa) — no momento do passo, a foto estável ainda é a de antes da mudança;
  - ao recarregar, os passos voltam como comandos que aplicam essas diferenças;
  - chaves que só existem de um lado nunca são apagadas.

## 6. Viga-parapeito — perna do T

- **Distância:** `pernaBase` = distância da borda de baixo da placa até a face de baixo da perna. Objetos com `pernaPos` (o centro) continuam no lugar: base = pernaPos − espessura/2.
- **Inclinações:**
  - `incCima` e `incBaixo` em graus (±60): positivo afina a perna até a ponta;
  - seção em trapézio, extrudada ao longo da largura da perna.
- **Guias no 3D** (`DestaqueVP`, mesmo esquema do destaque das reentrâncias do pilar/viga): a face do campo em edição fica em azul-claro e a cota em amarelo.
  - "Distância": da borda de baixo da placa até a face de baixo da perna.
  - "Projeção": a ponta.
  - "Largura": as pontas laterais.
  - "Espessura": as duas faces.
  - "Inclinações": a face inclinada com a horizontal de referência.
- **2D:**
  - a perna é desenhada atrás da placa (lado −y local), azul-claro enquanto se edita;
  - `ObjDet.extensao2D` informa essa área para a caixa do "Mover selecionados".

## 7. Inicialização

- **Antes:** os blocos de todos os mapas eram lidos num único `getAll()`. O app ficava ocupado remontando tudo, e a barra ("Abrindo banco de dados (0s/8s)") não andava nem mudava de texto.
- **Agora:**
  - a leitura é feita em lotes de 250 blocos (uma transação por lote, com pausa entre eles);
  - `window.BootProgresso` mostra "Carregando os mapas… N de M blocos";
  - uma faixa animada só com `transform` continua correndo mesmo com a thread principal ocupada (animação no compositor).

## 8. Colar + Mover selecionados

- A caixa do gizmo filtrava pela camada ativa. O Colar mantém a camada de origem quando a camada ativa não mudou, e com isso parte do que foi colado ficava fora. Agora a seleção do Colar (`_colados279`) entra inteira, e se move junto.
- A caixa usava largura × profundidade sem a rotação. Agora usa os 4 cantos do retângulo girado, mais a extensão própria (perna do T).

## 9. Desempenho do 2D com 300+ selecionados

- **Setas:**
  - `Mapping.updateObject` buscava o objeto e recalculava os limites do mapa inteiro para cada item;
  - agora a gravação é direta e o `recalcBounds` é feito uma vez só;
  - as buscas por id usam índice (`_acharPorId`).
- **Quadro do desenho:**
  - `ObjectTypes.tryDraw2D` percorria todos os tipos para cada objeto; agora tenta o próprio tipo e usa um cache negativo de 1 s;
  - os ícones menores que 7 px não são desenhados.
- **Medido** (headless, 350 selecionados, zoom afastado):
  - quadro de 36 ms → 7 ms;
  - tecla de 2,4 ms → 1,3 ms.

## 10. Gravidade no 3D

- **Causa:** caindo rápido, os pés atravessavam o topo de uma laje ou objeto num único quadro. A busca só considerava superfícies até um degrau acima da posição nova.
- **Correção** (teste de linha entre os quadros): descendo, vale também a superfície mais alta que estava abaixo dos pés no quadro anterior; se a queda passou por ela, o personagem pousa nela.
- **Teste:** queda de 25 m sobre uma laje a 3 m pousa a 3,12 + 1,65 m.
