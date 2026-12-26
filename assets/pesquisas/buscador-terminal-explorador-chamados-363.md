# 230 — Buscador com linguagem natural, comandos e explorador dos 3 sistemas, telas do Raiz OS e sistemas de chamados livres (363ª rodada, lote J)

Pesquisa feita em 13/12/2026 para o lote J da 363ª rodada (páginas lidas; resumo em português).

## Comando CD do Windows (Vitral OS)
- **Microsoft Learn, "cd"** (https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/cd): `cd` sem nada mostra a unidade e a pasta atuais; `cd ..` vai para a pasta de cima; `/d` troca também a unidade; `cd C:` mostra a pasta atual daquela unidade; `cd\` volta à raiz. Com as extensões de comando ligadas, espaços não separam argumentos (`cd pasta com espaço` funciona sem aspas) e o nome passa a ter as maiúsculas/minúsculas do disco.
- Uso no app: `CD ..`, `cd..`, `cd .`, `cd\`, `cd /d`, `chdir` e a ajuda `cd /?` (texto do pedido, com "Pressione qualquer tecla para continuar. . .") seguem essas regras.

## Explorador de arquivos do Windows 10
- **Dummies, "File Explorer Ribbon Tabs in Windows 10"** (https://www.dummies.com/article/file-explorer-ribbon-tabs-in-windows-10-141113): a faixa de opções tem as abas **Arquivo** (nova janela, prompt de comando/PowerShell, opções de pasta, ajuda, fechar), **Início** (grupos Área de Transferência, Organizar, Novo, Abrir, Selecionar), **Compartilhar** (Enviar, Compartilhar com) e **Exibir** (Painéis, Layout, Modo de exibição atual, Mostrar/ocultar, Opções); abas de contexto aparecem conforme o lugar (Computador, Rede).
- Uso no app: o explorador do Vitral OS tem essas quatro abas com os mesmos grupos, painel de navegação, painel de visualização/detalhes, colunas redimensionáveis e ordenáveis e os modos de exibição (ícones grandes, médios, lista, detalhes, blocos). O Raiz OS e o Pomar OS seguem o Arquivos do GNOME e o Finder (barra lateral, seleção laranja/azul, barra de status).

## Sair, desligar e reiniciar no GNOME (Raiz OS)
- **Ajuda do GNOME, "Sair, desligar ou trocar de usuário"** (https://help.gnome.org/users/gnome-help/stable/shell-exit.html.zh_CN): tudo sai do **menu do sistema, à direita da barra de cima**; o botão de desligar abre Suspender, Reiniciar…, Desligar… e Encerrar sessão; o cadeado bloqueia a tela (a senha volta à sessão); "Trocar de usuário" só aparece com mais de uma conta.
- A página não fala do diálogo de confirmação: a contagem de 60 s do diálogo do Raiz OS segue o comportamento conhecido do GNOME, não esta página.

## Sistemas de chamados gratuitos (pasta técnica do 🧩 Construtor de extensões)
- **InvGate, "Open Source Ticketing Systems: 8 Tools Compared"** (https://blog.invgate.com/open-source-ticketing-system): Zammad (AGPL v3, vários canais), **Znuny** (GPL v3, continuação do OTRS Community), **OTOBO** (GPL v3, catálogo e portal de serviços), **osTicket** (GPL, e-mail e formulário web), **GLPI** (GPL v3, chamados com inventário de TI integrado e catálogo), FreeScout (PHP/Laravel, foco em e-mail) e Request Tracker (GPL v2, portal de autoatendimento).
- **Wikipedia, "Comparison of help desk issue tracking software"** (https://en.wikipedia.org/wiki/Comparison_of_help_desk_issue_tracking_software): GLPI em PHP (GPL), Znuny e Request Tracker em Perl (GPL), Zammad em Ruby (AGPL v3).
- Decisão: o construtor oferece Znuny, OTOBO, GLPI, osTicket, Zammad, Request Tracker, FreeScout, CAU (sistema próprio da instituição) e "Outro". A extensão de navegador que entra nas telas do chamado continua sendo a do Znuny; para os outros, a pasta `extensoes/extensao-<sistema>` leva os mapas, o visualizador como página à parte, o inventário em CSV (ponto e vírgula) e um LEIA-ME com o jeito de ligar o mapa àquele sistema.

## Buscador com linguagem natural (sem rede)
- Sem página nova lida para isto: o buscador usa técnicas clássicas e leves de recuperação de informação, todas no próprio navegador: BM25 com radicais em português e sinônimos; na **busca avançada**, trigramas de letras com hash (2048 dimensões, cosseno), realimentação de Rocchio, fusão das listas por posição (RRF) e uma rede de 1 camada (softmax) treinada no próprio aparelho com as perguntas de exemplo (~0,2 s uma vez). Quando a certeza é baixa, mostra "Respostas possíveis" em vez de uma resposta só.
