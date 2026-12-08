# Mapas sob demanda, comando da báscula, divisória de alumínio com PVC, controle de acesso, mira do 3D, estantes de aço e cor/material — [335ª]

Notas de pesquisa da 335ª rodada (08/11/2026). As medidas são reais, em metros, e as marcas são fictícias.

## 1. Carregar só a lista de mapas (IndexedDB)

- Ler tudo na abertura custa tempo e memória. O mais rápido é ler **só o necessário**:
  - os registros dos mapas (nome, datas, contagens);
  - as partes (chunks) de um mapa apenas quando ele é aberto. Para isso o app usa o índice `mapId` com `getAll(id)`, numa transação só de leitura.
- `getAll` num índice traz tudo de uma vez e é bem mais rápido que percorrer com cursor. Transações curtas e de leitura não travam as gravações.
- Regra de segurança adotada: um mapa "resumo" (não carregado) **nunca regrava as partes**. Renomear salva só o registro do mapa. Exportar e o servidor pedem os mapas completos.

## 2. Comando de janela basculante (alavanca, biela, haste e braço)

- A alavanca fica no montante, a uma altura de mão. Ela gira um tirante (biela), que move uma haste vertical num trilho. A haste empurra o braço preso a cada folha basculante.
- O conjunto é uma cadeia de quatro barras com um elo deslizante (biela-manivela). Dado o ângulo da folha, o ângulo da alavanca é achado por bisseção. Assim os comprimentos de alavanca, biela, haste e braço ficam constantes em qualquer abertura (conferido: braço 0,3524 m, biela 0,2175 m, haste 0,1542 m).
- Os fabricantes de ferragem descrevem comandos de "alavanca + varão" para folhas que giram em eixo horizontal.
- Na janela de 2 bandeiras, cada bandeira tem o seu comando na lateral externa.

## 3. Divisória com perfil de alumínio e PVC, baguetes e balcão

- Divisória "naval" ou de painel: montantes e travessas de aço ou de alumínio, guia no piso e no teto e painéis encaixados.
- Perfis de alumínio podem levar **capas de PVC**, que dão acabamento e escondem o parafuso.
- O vidro fica preso por **baguetes** de PVC ou de alumínio, dos dois lados do perfil.
- Para atendimento (balcão), o vão abre na altura do tampo. Embaixo fica o painel cego; em cima, o vidro ou o vão livre. A travessa e o tampo formam o "T".

## 4. Teclado de controle de acesso e campainha

- A controladora (com a fonte e, muitas vezes, uma bateria) recebe a senha digitada no teclado de fora. Ela corta a alimentação da **fechadura eletroímã** por alguns segundos (tempo de acionamento configurável) e depois volta a travar.
- O eletroímã segura a porta **enquanto está energizado**. Sem energia, ele libera a porta (falha segura). Por isso o app só trava a porta quando o conjunto está ligado (rede ou tomada a até 3 m).
- O teclado fica do lado de fora, com tampa basculante. A controladora e o eletroímã ficam do lado de dentro.
- Campainha: botão do lado de fora e cigarra ou "dim-dom" do lado de dentro.

## 5. Mira do "Ver em 3D" (raycaster)

- O `Raycaster` do three.js devolve os acertos **ordenados por distância**. Testar as malhas reais (e não as caixas de colisão) é o modo "pixel perfect", que já é o padrão de fábrica.
- Regras adotadas para várias partes interagíveis juntas:
  1. Ignorar malhas invisíveis e véus transparentes sem interação própria.
  2. Vale o primeiro acerto, com uma exceção: se ele não tem interação e, até 1,5 cm atrás, há uma parte interagível, vale a parte.
  3. Vale a menor parte que contém o acerto.
  4. A peça que será usada ganha um contorno amarelo.
- Teste: as 8 tomadas de uma caixa da Mesa 3 foram miradas uma a uma, e cada mira acertou a tomada certa.

## 6. Estantes de aço (cantoneiras perfuradas, travamento e reforço)

- As colunas são cantoneiras de aço com furos em série, onde as prateleiras se aparafusam na altura desejada.
- O travamento é feito com **diagonais (mãos-francesas ou "X")** nas laterais e, às vezes, no fundo.
- Prateleiras para carga maior levam **reforços** (travessas ou tubos) por baixo.
- Os fabricantes vendem os reforços em conjuntos separados.

## 7. Cor, material e textura — o que vale onde

- Prioridade no 3D:
  1. textura carregada (imagem);
  2. material (lista ou Biblioteca);
  3. cor do Preenchimento;
  4. cores de fábrica do modelo.
- Rugosidade, metálico e opacidade valem sempre.
- No 2D valem só o Preenchimento (fundo) e o Contorno (linha).
- Nos modelos detalhados, a cor pinta só as peças marcadas como pintáveis.
- Achado: a textura carregada não chegava ao 3D nas peças Lambert nem nos modelos detalhados. Foi corrigido.

## Fontes

- [Janela basculante — o que é (Sienge)](https://sienge.com.br/blog/janela-basculante-o-que-e/)
- [Ficha técnica de comando/alavanca para janelas (Giesse — FAC CDM 30)](https://products.tyman-international.com/pub/media/scambio/GIESSE/SCHEDA_TECNICA/PT/FAC_CDM_30.pdf)
- [Alavanca para janelas (AECweb)](https://www.aecweb.com.br/produto/alavanca/46558)
- [BR8106688A — Janela basculante ajustável (Google Patents)](https://patents.google.com/patent/BR8106688A/en)
- [Divisória naval — baguete (AECweb)](https://www.aecweb.com.br/produto/divisoria-naval-baguete/30528)
- [Divisória naval — batente (AECweb)](https://www.aecweb.com.br/produto/divisoria-naval-batente/30524)
- [SINAPI — Caderno técnico: instalações de divisórias (Caixa)](https://www.caixa.gov.br/Downloads/sinapi-cadernos-tecnicos/SINAPI-CT-INSTALACOES-DE-DIVISORIAS-DIVERSAS.pdf)
- [Especificação de divisórias (ORSE — CEHOP/SE)](https://orse.cehop.se.gov.br/esp/ES00068.pdf)
- [Esquemas de ligação de controlador de acesso (Intelbras, PDF)](https://backend.intelbras.com/sites/default/files/2021-01/Principais%20esquemas%20de%20liga%C3%A7%C3%A3o%20no%20controlador%20de%20acesso%20Digiprox%20SA%20202.pdf)
- [Guia de controle de acesso (Control iD, PDF)](https://www.controlid.com.br/manual/idaccess-guia.pdf)
- [Controle de acesso para porta (Mercado Livre — blog)](https://www.mercadolivre.com.br/blog/controle-de-acesso-porta/1)
- [Best practices for persisting application state with IndexedDB (web.dev)](https://web.dev/indexeddb-best-practices)
- [Speeding up IndexedDB reads and writes (Nolan Lawson)](https://nolanlawson.com/2021/08/22/speeding-up-indexeddb-reads-and-writes)
- [IDBIndex.getAll (docs)](https://docs.w3cub.com/dom/idbindex/getall)
- [Raycaster — documentação do three.js](https://threejs.org/docs/pages/Raycaster)
- [Raycasting: two objects with the same distance (fórum three.js)](https://discourse.threejs.org/t/raycasting-two-objects-with-the-same-distance/3869)
- [Conjunto de travessas de reforço para estante metálica (Leroy Merlin PT)](https://www.leroymerlin.pt/produtos/conjunto-2-travessas-reforco-para-estante-metalica-aco-cinza-60-cm-14440853.html)
- [Cantoneira metálica perfurada (Telhanorte)](https://www.telhanorte.com.br/cantoneira-metalica-perfurada-3-metros-placo-436801/p)
- [Especificação de estantes de aço (TCE-SP, PDF)](https://www4.tce.sp.gov.br/licitacao/sites/licitacao/files/01_conjunto_a.pdf)
