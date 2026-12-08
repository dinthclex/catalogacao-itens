# Pesquisa 270 — pisos configuráveis, rodapé, esquadrias, pia, cadeiras, fluidez e interface

**Rodada:** 270ª (21/10/2026)

**Pedido:** lista de ajustes sobre os exemplos 263 a 269, mais itens de interface. Fotos de referência:

- manta vinílica (sala do laboratório);
- rodapé da parede (madeira, porta azul);
- pastas `refs/cadeira 1` e `refs/cadeira 2`.

## 1. Pisos (Piso › "Desenho de referência")

Configuração gravada em `obj.pisoRef`, com uma seção por desenho: `cesteiro`, `granilite` e `manta`. Os lados seguem o referencial do próprio piso:

- cima = −y (em cima no 2D);
- baixo = +y;
- esquerda = −x;
- direita = +x.

### Placa cesteiro 21 × 21

- **Faixa de concreto aparente** opcional junto de cada borda: padrão 21 cm, ajustável por lado (0 = sem faixa), com junta de dilatação entre o concreto e as placas.
- **Limo** pela ação do tempo, com intensidade em %:
  - manchas verdes concentradas junto das bordas (distribuição exponencial a partir da borda);
  - verde nas juntas das placas, mais forte perto das bordas, como o limo que cresce onde a água da chuva escorre e demora a secar.
- **Técnica:** a placa continua sendo a textura repetida de sempre, com relevo. A faixa e o limo são uma camada por objeto (canvas com transparência) misturada no shader, a mesma técnica da faixa antiga da manta.

### Granilite do corredor

- **Sequência** padrão 125 C, 125 C, 250 E, 250 E (C = clara, E = escura), editável em texto, por exemplo "125C 125C 250E 250E", e repetida ao longo do lado comprido.
- **Borda** de 16,5 cm do mesmo material da placa clara, em peças de 125 cm.
- **Também configuráveis:** junta (mm), nº de colunas e as duas cores.

### Manta vinílica azul + azul-marinho

- O desenho é um padrão que se repete: peça clara de 125 × 100 cm e azul-marinho de 125 × 25 cm.
- Espaço de 0 a 6 mm entre as peças, com o concreto aparente na fresta.
- O módulo começa no canto do piso. Direção, deslocamento e cores são configuráveis.

## 2. Parede: rodapé e "degrau" do revestimento

- **Rodapé:**
  - **Material:** madeira (veios, verniz), MDF branco, cerâmica, granito, PVC, alumínio ou pintura.
  - **Medidas:** altura (padrão 10 cm, como na foto) e espessura (padrão 1,5 cm).
  - **Faces:** as duas, A ou B. O rodapé de madeira tem um frisinho no topo.
  - **Medidas de mercado:** os rodapés de MDF e PVC mais vendidos têm 7 cm × 15 mm; os de madeira maciça costumam ter de 7 a 15 cm.
  - **Onde aparece:** só nas caixas da parede que tocam o piso, então para no vão das portas. Com revestimento em faixas, fica por fora dele.
- **Revestimento em faixas:** opção "Degrau entre as cores".
  - Desligada, a barra fica com a mesma espessura da parte de cima: some a borda azul aparente entre os carpetes.
  - O filete continua sendo outra opção.

## 3. Esquadrias

- **Porta 5 (amarela):** dobradiça de solda (tipo "gonzo"), comum em portas e portões de aço.
  - Duas metades de 4,1 cm (8,2 cm no total) e pino.
  - Fica aparente na face, sobre a fresta: a metade de baixo soldada no marco, a de cima soldada na folha.
  - 3 por folha.
- **Bandeira maxim-ar**, na esquadria e na Porta 4:
  - Articulada em cima, abre a parte de baixo para fora, com braços de articulação.
  - O comando é uma alavanca: punho que gira 90°, colocado na travessa do lado das dobradiças (na esquadria, no perfil sob a bandeira).
  - E/clique na alavanca ou na bandeira alterna `bandeiraAberta` (Porta 4) ou `aberta` (esquadria), com animação de 0,6 s.

## 4. Pia de inox

- **Ralo:** válvula de escoamento de cuba (as de 3 ½" são as comuns em pia de cozinha).
  - Furo de verdade no fundo da cuba, com flange e grelha em cruz dentro do furo.
  - Corpo oco, escuro por dentro, com a porca do adaptador por fora.
- **Torneira:** alavanca móvel (`obj.abertos.torneira`).
  - A água é animada pela pose da alavanca: jato com filetes que rolam, respingo, lâmina que se espalha no fundo em 0,8 s, redemoinho no ralo e descida pela válvula.

## 5. Outros objetos

- **Cúpula de fechamento:** na forma em "L" (cilindros), o "Arco da saia" não era usado. Agora:
  - abaixo de 180°, a saia só desce nas colunas cujo ângulo na planta está dentro do arco;
  - acima de 180°, a saia continua atrás do lado aberto, seguindo a elipse da planta, com tampas.
- **Cadeira empilhável (cadeira 1):** cada travessa passa colada na perna, do lado de dentro do "U", com cordão de solda. As pontas passam 1,4 cm para fora com ponteira de borracha, como na foto.
- **Cadeira universitária (cadeira 2):** a capa plástica de trás termina entre a 1ª e a 2ª fileira de furos do encosto (18,3 cm).
- **PC preto:** a chapa traseira tem o recorte ATX da fonte (150 × 86 mm). Sem a fonte, fica o vão.

## 6. Fluidez (exemplos 268 e 269)

### Mundo procedural

- O que é gerado entra assado no grupo "🌍 Mundo procedural": fusão por material em células de 40 m e instâncias para os prédios repetidos.
- O tipo `predio-estilo` passou a poder ser assado.
- **Medido** na cidade francesa, câmera a 30 m:
  - sem assar: 425 chamadas e 170 mil triângulos, com quase nada além dos 48 m carregados em volta;
  - assado: 474 chamadas e 176 mil triângulos, com a cidade inteira aparecendo.
  - Ou seja, o mesmo custo para muito mais cidade.
- Fica como opção no painel ("🔥 Assar o que for gerado", padrão ligado).

### Metrô

- As malhas mescladas de cada trecho de túnel e de cada estação são cortadas em blocos de 30 m pelo ChunkCulling (os mesmos "chunks" dos teatros).
- **Medido** na estação E30:
  - na plataforma: 122 mil triângulos com blocos, contra 146 mil sem;
  - olhando o túnel: 72 mil, contra 125 mil (−42%);
  - em troca, +15% de chamadas.

## 7. Interface

- **Mapa › trocar de mapa:** ⬆️ Importar e ⬇️ Exportar ao lado de "Mapas", os mesmos do Catálogo nas configurações do app.
- **Organizar › Grade:**
  - **Largura do cartão:** o cartão do mapa ficava limitado a 1400 px e as colunas passavam da caixa. Agora não tem limite.
  - **Nitidez:** com `will-change: transform` o Chrome reaproveita a camada rasterizada na escala antiga, e por isso a imagem ficava embaçada no zoom. O `will-change` agora sai 80 ms depois do último passo de pan/zoom, e a camada é redesenhada nítida.
  - **Ordem das fotos:** além de `map.fotoOrder`, cada foto grava `ordem`, e `DB.getPhotosByAmbiente` ordena por ela. Assim a ordem não é desfeita por uma gravação de cópia antiga do mapa e aparece igual em Mapa › Fotos. As cópias do mapa em memória recebem a mesma ordem.
- **Organizar › Cartões:** saíram os botões Selecionar, Laço, Elipse, Mover seleção, Mover selecionados e Mão.
- **Exportar backup › Compactado:** "Mapa atual em texto com tags (.txt)" vem desmarcado.

## Fontes

- [Gonzo (dobradiça de solda) — AECweb](https://www.aecweb.com.br/produto/gonzo/46557)
- [Porta de aço tipo meia-cana — AECweb](https://www.aecweb.com.br/produto/porta-de-aco-tipo-meia-cana-mista/52330)
- [Janela maxim-ar de alumínio — Telhanorte](https://www.telhanorte.com.br/janela-maximar-linha-25-1s-100x60cm-branca-atlantica-978094/p)
- [Rodapé de MDF 7 cm × 15 mm — MadeiraMadeira](https://www.madeiramadeira.com.br/-233125.html)
- [Rodapé PVC 7 cm × 15 mm — MadeiraMadeira](https://www.madeiramadeira.com.br/rodape-pvc-liso-7cmx15mmx2-40m-caixa-com-14-4m-linear-preto-bariri-801496.html)
- [Válvula de escoamento 3 ½" inox — Telhanorte](https://www.telhanorte.com.br/valvula-de-escoamento-para-pias-e-cubas-3-12-inox-tramontina-1474570/p)
- [Válvula 3 ½" aço inox 304 — AECweb](https://www.aecweb.com.br/produto/valvula-312-aco-inox-304-com-pino-metal/117531)
- [Re-rastering composited layers on scale change — Chrome for Developers](https://developer.chrome.com/blog/re-rastering-composite)
