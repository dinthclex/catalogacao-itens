# 168 — [350ª, lote D] Gabinetes por dentro, programas do Escritório (Draw, fórmulas, janela de arquivos) e a tela PC

## Gabinetes (medidas usadas nos 4 modelos do "Gabinete / CPU")
- **Espelho de I/O (ATX)**: abertura de 158,75 × 44,45 mm na traseira. Os conectores saem da borda da placa-mãe e atravessam o espelho. Numa torre a abertura fica em pé, no alto da traseira, junto da parede da placa.
- **Slots de expansão**: passo de 20,32 mm (0,8") entre slots. Numa torre os suportes (brackets) ficam **deitados**, empilhados abaixo do espelho de I/O (antes o modelo os desenhava em pé).
  - Suporte de altura cheia: 120 mm.
  - Suporte low-profile: 79,2 mm (SFF).
- **Placas-mãe**:
  - ATX: 305 × 244 mm.
  - Micro-ATX: 244 × 244 mm. As torres corporativas usam placas próprias menores, e o modelo segue isso.
  - Mini-ITX: 170 × 170 mm.
- **Fontes**:
  - ATX: 150 × 86 × 140 mm.
  - SFX: 125 × 63,5 × 100 mm.
  - Flex ATX: 81,5 × 40,5 × 150 mm.
  - Atrás: grade de colmeia, entrada IEC C14 e chave.
- **Memórias e discos**:
  - DIMM: 133,35 mm, em pé ao lado do soquete (eixo vertical numa torre).
  - SODIMM: 69,6 mm.
  - SSD M.2: 2280 (22 × 80 mm).
  - Disco 2,5": 69,85 × 7 × 100 mm.
  - Disco 3,5": 101,6 × 26,1 × 147 mm.
- **Cabos internos**:
  - ATX de 24 pinos na borda da frente da placa.
  - EPS de 4/8 pinos no canto de cima, perto da traseira.
  - SATA de dados (vermelho) e de força.
  - PCIe de 8 pinos na placa de vídeo.
  - Painel frontal (F_PANEL), no canto de baixo.
- **Abertura**:
  - Torre e SFF: tampa lateral esquerda presa por 2 parafusos de dedo atrás; corre para trás e sai.
  - Gamer: vidro temperado com parafusos de dedo nos cantos.
  - Mini PC (tipo NUC): abre **por baixo**. Os 4 parafusos cativos ficam nos pés de borracha. A tampa de baixo carrega a baia de 2,5" ligada à placa por um cabo flat. À vista ficam os 2 SODIMM e o slot M.2. O cooler (blower) fica do outro lado da placa, sob a tampa de cima.

## Escritório
- **LibreOffice Draw**: barra de desenho com seleção, linhas e setas, retângulos, elipses, formas básicas e caixa de texto.
  - Clicar (ou arrastar) na página cria a forma, e as alças redimensionam.
  - Duplo clique numa forma edita o texto dentro dela.
  - Negrito, itálico e cor valem para o texto selecionado.
  - As tabelas permitem mesclar células.
- **Fórmulas como no Google Planilhas**:
  - Ao digitar "=" e o começo do nome aparece a lista das funções.
  - Dentro dos parênteses aparece o cartão de ajuda: sintaxe com o argumento atual em destaque, resumo e exemplo. F1 mostra ou esconde.
  - Os nomes em português seguem o Excel/Calc pt-BR (PROCV, SOMASES, CONT.SES, ÍNDICE, CORRESP, DATADIF…).
- **Janela Abrir/Salvar**: segue o modelo de janela de arquivos dos sistemas operacionais:
  - árvore de pastas (Acesso rápido: Área de trabalho, Documentos, Imagens, Downloads);
  - caminho clicável, busca, nova pasta, renomear e excluir;
  - modos Detalhes e Ícones;
  - nome do arquivo + tipo (filtro por extensão);
  - confirmação dentro da janela.

## Tela PC
- O PC virtual usa a mesma pilha dos PCs do mapa (PCSim/PCOS/NetworkManager). Ele fica num ponto de rede virtual com saída para a rede local do mapa e recebe IP pelo DHCP do mapa (192.168.1.100–199). Pode usar IP fixo pelas configurações de rede do sistema.

## Fontes
- Intel/Advantech — ATX I/O Implementations (espelho de I/O e slots): https://www.advantech.com/en/support/details/reference?id=1+3FF+129 · https://www.scribd.com/document/653137435/ATX-IO-Implementations-11
- Intel NUC — guias do usuário (abrir pela tampa de baixo, SODIMM, M.2, baia de 2,5"): https://kmpic.asus.com/images/nuc/NUC10ixFNHN_UserGuide.pdf · https://kmpic.asus.com/images/nuc/NUC8ixBEH_UserGuide.pdf
- LibreOffice — Getting Started with Draw / Drawing Basic Shapes: https://books.libreoffice.org/en/GS262/GS26207-GettingStartedWithDraw.html · https://books.libreoffice.org/en/DG262/DG26202-DrawingBasicShapes.html
- Google — Adicionar fórmulas e funções (ajuda ao digitar): https://support.google.com/docs/answer/46977?hl=en · https://workspaceupdates.googleblog.com/2021/08/intelligent-formula-and-function-suggestions-in-google-sheets.html
