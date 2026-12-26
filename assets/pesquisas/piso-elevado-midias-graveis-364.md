# 232 — Tipos de módulo de piso elevado, mídias graváveis (CD/DVD/BD/pendrive), boot por mídia e caixas de disco (364ª rodada, lote G)

Pesquisa feita em 13/12/2026 para o lote G da 364ª rodada (páginas lidas; resumo em português).

## Piso elevado: construções e tipos de módulo (placa 60 × 60 cm)
- **Construções** (accessfloorsystems.com, "Types of panels"): aço preenchido com cimentício ("Concore"), aço com núcleo de madeira (woodcore), todo aço (all steel) e alumínio fundido. A mesma família (mesma estrutura de pedestais e longarinas) tem vários tampos intercambiáveis.
- **Tampos cegos**: HPL antiestático (o mais comum em CPD), vinílico condutivo (ESD, laboratórios de eletrônica), carpete em placa (escritório) e aço sem revestimento.
- **Tampos de ar** (accessfloorsystems.com, "Air flow options"):
  - perfurado de 25 a 32 % de área aberta (com HPL);
  - perfurado direcional ("DirectPerf", 28 a 32 %), que joga o ar para a frente dos racks;
  - grelha de alumínio de 56 a 68 % (Tate GrateAire 56 % em alumínio nu, Infinity 55/66 %, ASM 32 %);
  - registro (damper) opcional, para regular a vazão;
  - grelha 6" × 18" e difusor redondo (swirl).
  - Fabricante nacional (AECweb, "Placas perfuradas para pisos elevados"): placa de aço com **1764 furos de 6 mm**, damper opcional, aceita vários revestimentos.
- **Tampos de serviço**:
  - placa com abertura (pega) para levantar;
  - passa-cabos com escova (grommet);
  - placa "blanking" (tampa cega para fechar vão);
  - caixa de tomada para piso elevado (AECweb, Fab Pisos): fixada sob o piso, num furo da placa, com tampa do mesmo acabamento do piso e dois ou mais pontos.
  - Visor de inspeção (vidro laminado em moldura de aço): visto em catálogos como "vision panel".
- **No app**:
  - 13 tipos, cada um também como objeto solto do catálogo ("Módulo de piso elevado 60 × 60 cm (solto)"): liso HPL, perfurado 25 %, perfurado direcional 30 %, grelha 56 %, grelha com damper, difusor, abertura para mão, passa-cabos, caixa de tomadas, carpete, vinílico condutivo, aço nu e visor de vidro.
  - Ferramenta: a ventosa (puxador de placa) tira a placa sem ferramenta. A placa retirada é apoiada ao lado (em cima da placa vizinha) ou, por opção do app, "flutua" acima do vão.

## Mídias ópticas graváveis
- **iFixit, "Optical Disc Types"**:
  - CD-R ~700 MB/80 min (gravável uma vez);
  - CD-RW regravável (~1000 vezes);
  - DVD-R/DVD+R 4,7 GB (uma vez);
  - DVD-RW/DVD+RW 4,7 GB (~1000 regravações);
  - DVD-RAM;
  - DL 8,5 GB.
  - Comentário na mesma página: BD regravável de 25/50 GB.
- **Regras usadas no app** (padrão de mercado):
  - ROM (prensado) só lê.
  - O R grava em sessões: só acrescenta, não apaga nem sobrescreve, até ser "finalizado" (multissessão).
  - O RW/RE apaga e regrava.
  - Gravador de DVD±RW grava CD e DVD. Gravador BD-RE grava também BD. Leitor DVD-ROM só lê e não lê BD.
- **Imagem inicializável (ISO 9660 + El Torito/UEFI)**: o firmware procura um carregador `EFI/BOOT/BOOTX64.EFI` na mídia. Se o arquivo for apagado, a mídia deixa de dar boot (o app usa essa regra).
- **Menu de inicialização**: como nos PCs reais, aparece "pressione uma tecla para iniciar pelo CD/DVD…" por alguns segundos. Sem resposta, o PC segue para o disco interno. Sem disco ou sem sistema, inicia direto pela mídia (modo live), e de lá dá para instalar no disco.
- **Tamanhos das imagens fictícias do app** (próximos de distros reais):
  - mínima/netinstall 620 MB (cabe num CD);
  - live 2,4 GB (DVD);
  - instalador 3,8 GB (DVD);
  - instalação 5,4 GB (não cabe em DVD de 4,7 GB: BD ou pendrive ≥ 8 GB).

## Caixas de disco
- **Jewel case** (142 × 125 × 10,4 mm): bandeja preta com cubo (rosácea) e tampa de acrílico transparente que gira na lombada. O livreto fica sob a tampa e o encarte de trás sob a bandeja.
- **Amaray** (DVD, 190 × 135 × 14 mm, preta) e **caixa de Blu-ray** (171 × 135 × 11 mm, azul translúcida): abrem como livro. Têm o cubo de travar no lado direito, presilhas do encarte à esquerda e a arte numa luva transparente por fora; a faixa do topo traz "DVD VIDEO" ou "Blu-ray Disc".

## Fontes lidas
- https://www.accessfloorsystems.com/raised-floor-info/types-of-panels.html
- https://www.accessfloorsystems.com/products/air-flow-options.html
- https://www.aecweb.com.br/produto/placas-perfuradas-para-pisos-elevados/19129
- https://www.aecweb.com.br/produto/caixa-de-tomada-fab/35818
- https://www.ifixit.com/Wiki/Optical_Disc_Types
