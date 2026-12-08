# Pesquisa: copiar/colar estrutura de camadas, escadas de emergência externas, óculos de aro inteiro e objetos que somem no 3D (295ª rodada, 27/10/2026)

## 1. Copiar e colar em sistemas de arquivos, aplicado a abas/pastas/camadas
O que os sistemas de arquivos fazem e que serviu de modelo:
- **Cópia profunda.** `cp -R pasta destino` copia a pasta com tudo o que está dentro. Se o destino já é uma pasta, a cópia entra **dentro**
  dela (`cp -R clients customers` cria `customers/clients`). `-p` preserva os metadados (datas, dono, permissões).
  - No app: copiar uma pasta/aba/camada leva subpastas, configurações (formato, mover junto, bloqueio, opacidade…), nomes e objetos.
  - Os objetos ganham **ids novos**, e as camadas e os nós também (como um arquivo copiado é outro arquivo).
- **Colar no lugar selecionado.**
  - Com uma aba ou pasta em foco, a cópia entra **dentro** dela.
  - Com uma camada em foco, entra ao lado dela (mesmo pai).
  - Uma aba copiada vira uma aba nova na raiz, logo depois da aba em foco.
- **Não copiar uma pasta para dentro dela mesma.** O GNU `cp` recusa ("cannot copy a directory into itself"), e o teste `into-self` do
  coreutils cobre isso; o Explorer também recusa. O app avisa ("Não dá para colar … dentro dela mesma") e não faz nada.
- **Colar sobre o próprio item = duplicar ao lado.** É o que o Explorer faz ao colar na mesma pasta.
- **Nome repetido só quando colide.**
  - O Explorer usa "Nome - Copy", depois "Nome - Copy (2)"; o modelo do nome dá para mudar no registro.
  - O app só renomeia a raiz colada, e só se já houver um irmão com o mesmo nome: "(cópia)", "(cópia 2)".
  - O que vem dentro mantém os nomes, porque está noutra pasta.
- **Objetos × estrutura.** A área de transferência guarda os dois tipos, e vale a cópia **mais recente** (a mesma regra da 294ª).
  - Botões do cabeçalho com uma pasta/aba/camada em foco: copiam a estrutura. O título diz o quê ("Copiar pasta "X" — com subpastas,
    camadas, configurações, nomes e objetos").
  - Com objetos selecionados no mapa (clique no canvas, "Selecionar tudo"): copiam os objetos.
- **Bug corrigido.**
  - Sequência: "Selecionar tudo" na configuração de uma pasta → Copiar no cabeçalho → clicar numa camada de outra aba → Colar.
  - Resultado antes: os objetos voltavam para as camadas de origem. O colar mantinha a camada de cada objeto quando a camada ativa não tinha
    mudado desde a cópia; clicar na camada pelo painel não era contado como mudança.
  - Agora os objetos colam **sempre na camada ativa da aba ativa**. O comportamento antigo virou opção: Configurações 2D › 🌐 Geral › "manter a
    camada de origem".
  - Aba selecionada sem camada ativa nela continua recusando ("a camada ativa está em outra aba").

## 2. Arrastar abas: três modos (Configurações 2D › Camadas)
- **Qualquer parte da aba reordena** (padrão). A aba inteira é marcada com `data-arrasto-proprio`, que o "arrastar para rolar" ignora.
- **Só o quadrado do olho reordena.** O resto da aba rola a barra; "Todas" ganha uma alça ⠿.
- **Não reordena.** Arrastar em qualquer parte rola a barra.
- Testado nos três modos, puxando pelo texto e pelo olho: reordena só onde deve, e rola no resto.

## 3. Hover da parede selecionada
- A faixa tracejada branca (largura constante na tela) era desenhada só no ramo "não selecionada".
- Agora sai também no ramo da seleção, por baixo do anel ciano.

## 4. Escada: seta de subida no 2D
- Convenção de planta baixa: uma linha de percurso pelo eixo dos degraus, com um **círculo no 1º degrau** e uma **seta no último**, e o rótulo
  "SOBE" (como na rampa).
- O percurso passa pelo centro de cada degrau, em ordem de altura.
  - O patamar (que vem na lista como um "degrau" grande) fica de fora, e a linha dobra em ângulo reto dentro dele: um canto no L, ida e
    volta no U.
  - Na escada em leque, o percurso acompanha a curva.
- É opcional ("Seta de subida no 2D" nas propriedades). Com ela ligada, o ícone do catálogo sai, porque a seta já é a representação.

## 5. Escadas externas de emergência / rota de fuga
**Tipos**
- **Escada de incêndio "fire escape"** (prédios antigos dos EUA): sacadas metálicas em cada andar, ligadas por lances; escada de descida
  (drop ladder) até a calçada; às vezes uma escada até a cobertura.
  - Regras de referência (código de NY, IBC/NFPA 101):
    - a sacada mais baixa fica a no máximo 18 ft (5,5 m) do chão;
    - materiais incombustíveis;
    - carga de 100 lb/ft² (≈ 4,8 kPa);
    - corrimão superior e intermediário dos dois lados;
    - inspeção e certificação a cada 5 anos.
  - Usada só em prédios existentes; prédios novos usam escadas protegidas.
- **Escada aberta externa (NBR 9077 / ITs dos Corpos de Bombeiros)**: lances e patamares fora do prédio. Exigências da IN 09 do CBMSC:
  - largura mínima de 1,20 m (1,65 m em algumas ocupações);
  - patamares a cada 3,70 m de desnível e em toda mudança de direção (mínimo 80 cm);
  - guarda-corpo de **1,30 m** na escada aberta externa;
  - corrimão dos dois lados, entre 0,80 e 0,92 m;
  - degraus com espelho de 16–18 cm e piso de 27–32 cm (Blondel: 63 ≤ 2h + p ≤ 65 cm);
  - piso incombustível e antiderrapante.
- **Escada metálica autoportante**: lances e patamares apoiados em **montantes próprios** (pilares de perfil tubular com placa de base),
  só travados na fachada.
  - Duas disposições comuns:
    - montantes nas **quinas externas** (a frente apoiada nos pilares, o fundo junto à parede);
    - um **pórtico central** (dois montantes no meio, um na frente e um junto à parede, com travessa sob cada patamar).
  - É a solução quando a fachada não aguenta mãos-francesas (alvenaria fraca, revestimento) ou quando a escada fica afastada do prédio.

**No app**
- A escada de incêndio aceita **1 sacada**: só a escada de descida e, se marcado, o acesso à cobertura.
- **Sustentação**:
  - "Fixada ao prédio": mãos-francesas chumbadas, como antes.
  - "Montantes próprios": tubo 10 × 10 cm do chão até o guarda-corpo da última sacada, com placa de base e um console em cada sacada. Duas
    posições: quinas externas ou centro. No 2D, os montantes aparecem como quadrados.
- **A "haste no meio da passagem"**: quem chega pelo lance de baixo sai do alçapão pelo lado longo, em direção à parede. Atravessavam essa
  saída:
  - o corrimão do lado da parede, que subia até 0,90 m acima da sacada de cima;
  - uma barra de apoio da grade, que cruzava a abertura do alçapão;
  - as mãos-francesas do meio, que cruzavam a cabeça de quem sobe.
- **Correções da passagem**:
  - O corrimão do lado da parede agora termina sob o piso de cima, com um montante de arremate.
  - As barras de apoio da grade param na borda do alçapão.
  - As mãos-francesas do meio vão só até o corredor junto à parede; as das pontas ficam rentes às bordas laterais.

## 6. Óculos esportivo de aro inteiro ("full-rim wrap")
- **Curva de base** (curvatura da lente):
  - 4: óculos de grau;
  - 6: moda/lifestyle;
  - **8**: a maioria dos óculos de esporte, envolvente, com boa proteção contra luz e vento laterais;
  - 10: lente escudo.
- O modelo da 294ª era de lente escudo com meia armação. O novo tem **duas lentes, cada uma com o aro inteiro em volta**, na curva 8:
  - lente retangular arredondada que afina e desce para as têmporas;
  - ponte dupla (barra de cima e ponte do nariz) e plaquetas de borracha;
  - hastes esculpidas com ponteira;
  - aro de nylon grafite fosco com friso laranja;
  - lentes espelhadas âmbar → vermelho.
- Medidas: lente 58 × 40 mm, ponte 16 mm, frente 142 mm, hastes 128 mm. Desenho genérico, sem marca.
- Escolha em Configurações 3D › Debug › Modelo do óculos.

## 7. Objetos que somem no Ver em 3D (só o fundo) e voltam
- Não reproduzido no navegador sem GPU dos testes, que não compila shaders em paralelo. Dois caminhos podem deixar a tela vazia por
  instantes:
  1. **Objeto escondido até o shader ficar pronto** (aquecedor da 292ª). Num lote grande (troca de setores), muitos objetos somem juntos.
     - Agora o objeto fica visível com um **material provisório** (Lambert da mesma cor, compartilhado), trocado pelo material real quando o
       programa fica pronto.
  2. **Oclusão por GPU** (consultas de oclusão). Uma leitura falsa pode dar quase tudo como oculto: buffer sem profundidade, viewport ou
     scissor trocados, quadro de transição.
     - Agora um quadro em que mais de 70 % dos blocos visíveis dão "oculto" é tratado como suspeito e não conta.
     - Um bloco só some depois de 3 leituras negativas seguidas.
     - O desenho de prova pula alvos sem profundidade e preserva viewport e scissor.
     - A opção passou a vir **desligada** por padrão (migração única).

## 8. Camadas do 3D × Camadas do 2D
- O 3D carrega o mapa do banco num objeto separado do que o 2D edita.
  - Do 3D para o 2D já havia o espelho.
  - Do 2D para o 3D, não: ocultar no 2D refazia a cena com a visibilidade antiga.
- Agora a visibilidade (camadas, abas, grupos/pastas, inclusive a "visibilidade própria" de quem está dentro de um grupo oculto) e o
  bloqueio são sincronizados nos dois sentidos, e vale quem mudou por último.
  - A sincronia roda na hora da mudança e, como rede de segurança, a cada 0,4 s; isso pega desfazer/refazer e caminhos antigos.
  - Quando a mudança vem do 2D, o 3D só refaz a cena, sem regravar o mapa dele, para não sobrescrever outras edições do 2D.
- Testado: ocultar no 2D some do 3D (e a janela do 3D marca 🚫); mostrar no 3D volta no 2D; desfazer no 2D chega ao 3D.

## Fontes
- Cp (Unix) — https://en.wikipedia.org/wiki/Cp_(Unix)
- coreutils, teste `cp/into-self.sh` — https://git.stg.centos.org/source-git/coreutils/blob/2723c6de118a173000469bc9dbf44a9a4768368e/f/tests/cp/into-self.sh
- Change the copied file name template in Windows 10 — https://winaero.com/change-the-copied-file-name-template-in-windows-10/
- Fire Escapes (InspectAPedia) — https://inspectapedia.com/Stairs/Fire-Escapes.php
- CBMSC, Instrução Normativa 09 — Saídas de Emergência — https://documentoscbmsc.cbm.sc.gov.br/uploads/de639d2717028f8965debc0d93dff115.pdf
- What is the base curve of sunglasses (SportRx) — https://www.sportrx.com/blog/what-is-the-base-curve-of-sunglasses/
