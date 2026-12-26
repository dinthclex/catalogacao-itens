# 239. Explorador de arquivos, Lixeira, área de trabalho e Planilha do setor nos 3 sistemas (365ª rodada, lote 8)

Referências: o Explorador de Arquivos do Windows 10/11 (e o "Meu Computador" do Windows 7/8), o Arquivos (Nautilus) do GNOME e o Finder do macOS. Os prints da área de trabalho citados no pedido não puderam ser lidos nesta rodada (a pasta Desktop não estava liberada), então tudo foi feito pelo comportamento conhecido desses sistemas.

## Este Computador (Vitral OS, parecido com o Windows)
- **Seções recolhíveis** com contagem: "Pastas (7)" (Área de trabalho, Documentos, Downloads, Imagens, Músicas, Objetos 3D, Vídeos, cada uma com o seu emblema) e "Dispositivos e unidades (n)".
- **Unidade**: ícone do disco (o do sistema tem o logotipo), rótulo "Disco Local (C:)", barra de uso azul (vermelha acima de 90%) e "X GB livres de Y GB". Sem pendrive aparece a "Unidade de USB (D:)" cinza, que só abre com "Insira um disco".
- **Painel de navegação**: Acesso rápido (pastas fixadas com o alfinete 📌, que desafixa com um clique, e as pastas frequentes), Este Computador (filhos com a setinha › que expande), Rede (os computadores da rede do mapa) e Lixeira.
- **Faixa de opções** por lugar: Computador (Propriedades, Abrir, Renomear, Acessar mídia, Mapear unidade de rede, Adicionar um local de rede, Abrir Configurações, Desinstalar ou alterar um programa, Propriedades do sistema, Gerenciar), Exibir e a guia "Gerenciar" da Lixeira.

## Propriedades por tipo de item
- **Arquivo**: Geral (nome, tipo, "Abre com" + Alterar, local, tamanho e tamanho em disco, datas de criação/modificação/acesso, Somente leitura, Oculto, Avançados: arquivamento, indexação, compactar, criptografar), Segurança (grupos e usuários, tabela Permitir/Negar), Detalhes (título, assunto, classificação em estrelas, marcas, comentários, autores, direitos autorais; dimensões nas imagens; "Remover Propriedades e Informações Pessoais") e Versões Anteriores.
- **Pasta**: mais Compartilhamento e Personalizar (tipo de pasta e cor). **Unidade**: gráfico de pizza de uso, Limpeza de Disco, Ferramentas (verificar, otimizar), Hardware.
- **Versões anteriores**: ao regravar um arquivo pequeno (até 20 KB), a versão de antes é guardada numa pasta oculta (as 3 mais recentes), e pode ser aberta ou restaurada.
- No **Raiz OS** (GNOME) as Propriedades são Básico / Permissões / Abrir com; no **Pomar OS** (macOS) é a janela "Informações" com seções recolhíveis que aplicam na hora.

## Lixeira
- **DEL** manda para a Lixeira sem perguntar (como no Windows 10+); **SHIFT+DEL** pergunta "Tem certeza de que deseja excluir permanentemente…?" e apaga de vez. Dentro da Lixeira, excluir é sempre permanente.
- Cada item guarda o local original e a data; "Restaurar" devolve para o mesmo lugar (com " (2)" se o nome já existir). Raiz e Pomar mostram um aviso curto "movido para a Lixeira", como o GNOME e o macOS.
- Propriedades da Lixeira: tamanho máximo, "Não mover arquivos para a Lixeira" e "Exibir caixa de diálogo de confirmação".

## Área de trabalho
- **Menu do botão direito do Vitral** com a lista do pedido: Exibir (ícones grandes/médios/pequenos, Organizar automaticamente, Alinhar ícones à grade, Mostrar ícones), Classificar por, Atualizar, Colar, Colar atalho, Desfazer (Renomear/Excluir/Novo/Mover/Copiar), opções gráficas (rotação, resolução, Ctrl+Alt+setas), Novo (Pasta, Atalho, Documento, Planilha, Apresentação, Imagem de bitmap, Pasta compactada), Configurações de exibição e Personalizar. Mudanças de tela pedem "Manter estas configurações?" com 15 s, como no Windows.
- **Grade por sistema**: Vitral e Raiz alinham à grade por padrão (o Windows encaixa, o GNOME também); o Pomar começa livre e os ícones ficam do lado direito, como no macOS, com "Limpar" e "Limpar por".
- Soltar um ícone na Lixeira manda para ela; soltar numa pasta move para dentro.

## Planilha do setor como arquivo
- Antes ela era uma tabela HTML que se redesenhava a cada 1,5 s; dentro do sistema simulado (Shadow DOM) a verificação de foco olhava o `document.activeElement`, que lá dentro é o hospedeiro, então a célula clicada era apagada e refeita. Agora o foco é lido do `getRootNode()`.
- O robô grava a planilha nos PCs como **arquivo do programa Planilha** (`Documentos/Planilha do setor/<setor>.planilha`), com título mesclado, faixas ENTRADA/SAÍDA coloridas, bordas e larguras; as células de dados ficam em formato **Texto** para o nº de patrimônio não virar "12.345".
- Salvar o arquivo no programa Planilha devolve as linhas ao robô (as linhas existentes mantêm o seu identificador). O **CSV** sai pelo botão "⬇ CSV" do próprio programa (separador ";", como o Excel em português). Junto fica uma versão **.html** que abre no Navegador e é refeita a cada mudança.
