/* =====================================================================================================================
 * js/os-simulators/terminal-363j.js — [363ª rodada, lote J] TERMINAL DOS 3 SISTEMAS COM PASTAS DE VERDADE, HELP COMPLETO, "/?" COM PAUSA
 * E "man" COM PAGINADOR (window.Terminal363J).
 *
 * Pedido (verbatim, resumido): "Pesquise sobre os comandos embutidos dos 3 sistemas e implemente no nosso projeto. No 'Vitral OS' (que simula
 * o Windows), testei o comando 'CD ..' (que serve para retornar um diretório), porém não foi reconhecido. 'CD .' faz ir para o mesmo
 * diretório [...] ao se digitar o comando help no windows, aparece: [lista ASSOC … WMIC] Implemente esses comandos e outros do tipo [...]
 * o comando 'CD /?' faz aparecer informações sobre esse comando: [...] Pressione qualquer tecla para continuar. . . [...] pressionando
 * qualquer tecla, aparece o restante [...] Faça isso para os 3 sistemas [...] Pesquise sobre as telas do Ubuntu [...] Sobre o terminal e
 * estilos usados. Torne mais fiel a representação."
 *
 * Causa: o terminal da 155ª (js/core/TerminalEngine.js) só tinha comandos de rede (ipconfig, ping, netsh…) e um prompt fixo
 * ("C:\Users\usuario>"): não havia pasta atual, então CD, DIR, TYPE, MD… não existiam; o HELP tinha 2 linhas.
 *
 * O que faz (substitui o programa "Terminal" dos 3 sistemas — OSComum.substituirApp):
 *  • PASTA ATUAL de verdade sobre os arquivos do PC (os mesmos do 🗂️ Arquivos): Vitral OS — C:\, D:\, E:\ (pendrive); Raiz OS e Pomar OS —
 *    "~" é o disco C:, os pendrives em /media/<letra>. CD/CHDIR (.., ., \, unidade:, /D, aspas e espaços), DIR (/W /B /S /A), TYPE, MD/MKDIR,
 *    RD/RMDIR (/S /Q), DEL/ERASE, COPY, XCOPY, MOVE, REN/RENAME, TREE (/F), PUSHD/POPD, FIND, FINDSTR, SORT, MORE, FC/COMP, ATTRIB, VOL,
 *    LABEL, TITLE, COLOR, PROMPT, SET, PATH, ECHO (com > e >> para arquivo), DATE, TIME, VER, SYSTEMINFO, TASKLIST, TASKKILL, SHUTDOWN,
 *    START, CHCP, ASSOC, FTYPE, PAUSE, CLS, EXIT; e "|" para MORE, FIND, FINDSTR e SORT. Os de rede (ipconfig, ping…) continuam no
 *    TerminalEngine.
 *  • HELP = a lista do Windows (ASSOC … WMIC); "HELP comando" e "comando /?" mostram a ajuda de cada um; com mais linhas que a janela,
 *    pausa em "Pressione qualquer tecla para continuar. . ." (qualquer tecla segue; Ctrl+C interrompe), como o cmd.exe.
 *  • Raiz OS (bash do Ubuntu) e Pomar OS (zsh do macOS): help (lista dos comandos internos do bash), man <comando> num paginador tipo less
 *    em tela cheia ("Manual page ls(1) line 1 (press h for help or q to quit)": Espaço/f avança a página, Enter/j uma linha, b volta, q sai),
 *    <comando> --help, ls (-l -a -1), cd (~ .. - /), pwd, cat, less/more, head, tail, mkdir (-p), rmdir, rm (-r), cp (-r), mv, touch, tree,
 *    grep, wc, sort, find, echo (> >>), whoami, id, date, cal, uname, uptime, free, ps, df, history, sudo, shutdown/poweroff/reboot,
 *    apt (simulado), open/say/sw_vers (Pomar).
 *  • VISUAL: Vitral — Prompt de Comando preto (Consolas, cinza); Raiz — GNOME Terminal do Ubuntu (fundo berinjela #300A24, Ubuntu Mono,
 *    prompt verde "usuario@host" e caminho azul, título "usuario@host: ~"); Pomar — Terminal do macOS (perfil Basic: fundo branco, Menlo,
 *    prompt "usuario@host ~ %", título "usuario — -zsh — 80×24").
 *  • Datas dos arquivos: PCOS.salvarArquivo passa a guardar a hora de modificação (localStorage, por unidade e arquivo); arquivos antigos
 *    mostram a hora em que foram vistos pela primeira vez.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Terminal363J || !window.OSComum) return;

  /* ─────────────────────────── datas de modificação dos arquivos ─────────────────────────── */
  const META_K = 'arqMeta363j'; let META = null;
  const meta = () => { if (META) return META; try { META = JSON.parse(localStorage.getItem(META_K) || '{}'); } catch (e) { META = {}; } return META; };
  let _tm = null; const gravarMeta = () => { clearTimeout(_tm); _tm = setTimeout(() => { try { localStorage.setItem(META_K, JSON.stringify(meta())); } catch (e) { /* ignora */ } }, 400); };
  function dataDe(un, nome) { const M = meta(), k = un + '|' + nome; if (!M[k]) { M[k] = Date.now(); gravarMeta(); } return new Date(M[k]); }
  function tocar(un, nome) { meta()[un + '|' + nome] = Date.now(); gravarMeta(); }
  (function envolver() {
    const P = window.PCOS; if (!P || P._meta363j) return; P._meta363j = true;
    const s0 = P.salvarArquivo; P.salvarArquivo = function (u, n, t) { const r = s0.apply(this, arguments); try { if (r && r.ok) tocar(u, r.nome || n); } catch (e) { /* ignora */ } return r; };
    const r0 = P.renomearArquivo; if (r0) P.renomearArquivo = function (u, de, para) { const r = r0.apply(this, arguments); try { if (r && r.ok) tocar(u, para); } catch (e) { /* ignora */ } return r; };
  })();
  const dd = (n) => String(n).padStart(2, '0');
  const fmtData = (d) => dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + '/' + d.getFullYear();
  const fmtHora = (d) => dd(d.getHours()) + ':' + dd(d.getMinutes());
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  /* ─────────────────────────── sistema de arquivos sobre PCOS ─────────────────────────── */
  function conteudo(P, un, dir) {
    const pre = dir ? dir + '/' : '', pastas = new Set(), arqs = []; let existe = !dir;
    P.arquivos(un).forEach((a) => { if (pre && a.nome.indexOf(pre) !== 0) return; existe = true; const resto = a.nome.slice(pre.length); const i = resto.indexOf('/'); if (i >= 0) pastas.add(resto.slice(0, i)); else if (resto && resto !== '.pasta') arqs.push({ nome: resto, caminho: a.nome, tam: a.tam, texto: a.texto }); });
    return { existe, pastas: [...pastas].sort((a, b) => a.localeCompare(b, 'pt')), arqs: arqs.sort((a, b) => a.nome.localeCompare(b.nome, 'pt')) };
  }
  function ehPasta(P, un, dir) { if (!dir) return true; const pre = dir + '/'; return P.arquivos(un).some((a) => a.nome.indexOf(pre) === 0); }
  function arquivo(P, un, caminho) { return P.arquivos(un).find((a) => a.nome === caminho) || null; }
  /** Acerta maiúsculas/minúsculas como no disco (Windows não diferencia). */
  function casar(P, un, dir, nome, win) { if (!win) return nome; const c = conteudo(P, un, dir), l = nome.toLowerCase(); return c.pastas.find((x) => x.toLowerCase() === l) || (c.arqs.find((x) => x.nome.toLowerCase() === l) || {}).nome || nome; }

  /* ─────────────────────────── textos de ajuda ─────────────────────────── */
  const LISTA_WIN = `ASSOC          Exibe ou modifica associações de extensões de arquivo.
ATTRIB         Exibe ou altera atributos de arquivos.
BREAK          Define ou limpa a verificação estendida CTRL+C.
BCDEDIT        Define propriedades no banco de dados de inicialização para
               controlar o carregamento da inicialização.
CACLS          Exibe ou modifica listas de controle de acesso de arquivos.
CALL           Chama um programa em lotes por meio de outro.
CD             Exibe o nome do diretório atual ou faz alterações nele.
CHCP           Exibe ou define o número da página de código ativa.
CHDIR          Exibe o nome do diretório atual ou faz alterações nele.
CHKDSK         Verifica um disco e exibe um relatório de status.
CHKNTFS        Exibe ou modifica a verificação do disco na inicialização.
CLS            Limpa a tela.
CMD            Inicia uma nova instância do interpretador de comandos do
               Vitral OS.
COLOR          Define as cores padrão do primeiro plano e da tela de fundo
               do console.
COMP           Compara o conteúdo de dois arquivos ou grupos de arquivos.
COMPACT        Exibe ou altera a compactação de arquivos em partições NTFS.
CONVERT        Converte volumes FAT em NTFS. Não é possível converter a
               unidade atual.
COPY           Copia um ou mais arquivos para outro local.
DATE           Exibe ou ajusta a data.
DEL            Exclui um ou mais arquivos.
DIR            Exibe uma lista de arquivos e subdiretórios em um diretório.
DISKPART       Exibe ou configura propriedades de partição de disco.
DOSKEY         Edita linhas de comando, volta a chamar comandos do Vitral OS e
               cria macros.
DRIVERQUERY    Exibe status e propriedades do driver de dispositivo atual.
ECHO           Exibe mensagens ou ativa/desativa o eco de comandos.
ENDLOCAL       Encerra a localização de alterações de ambiente em um arquivo em lotes.
ERASE          Exclui um ou mais arquivos.
EXIT           Sai do programa CMD.EXE (interpretador de comandos).
FC             Compara dois arquivos ou grupos de arquivos e exibe as
               diferenças entre eles.
FIND           Procura uma cadeia de caracteres de texto em um ou mais arquivos.
FINDSTR        Procura cadeias de caracteres em arquivos.
FOR            Executa um determinado comando para cada arquivo em um grupo de arquivos.
FORMAT         Formata um disco para ser usado com o Vitral OS.
FSUTIL         Exibe ou configura as propriedades do sistema de arquivos.
FTYPE          Exibe ou modifica os tipos de arquivo utilizados em
               associações de extensões de arquivo.
GOTO           Direciona o interpretador de comandos do Vitral OS para uma
               linha identificada em um programa em lotes.
GPRESULT       Exibe informações de política de grupo para o computador ou usuário.
GRAFTABL       Permite que o Vitral OS exiba um conjunto de caracteres
               estendidos em modo gráfico.
HELP           Fornece informações de ajuda sobre comandos do Vitral OS.
ICACLS         Exibir, modificar, fazer backup ou restaurar ACLs de
               arquivos e diretórios.
IF             Realiza processamento condicional em arquivos em lotes.
LABEL          Cria, altera ou exclui o rótulo de volume de um disco.
MD             Cria um diretório.
MKDIR          Cria um diretório.
MKLINK         Cria Links Simbólicos e Links Físicos
MODE           Configura um dispositivo do sistema.
MORE           Exibe a saída fazendo pausa a cada tela.
MOVE           Move um ou mais arquivos de um diretório para outro
               diretório.
OPENFILES      Exibe arquivos abertos por usuários remotos para um compartilhamento de arquivo.
PATH           Exibe ou define um caminho de pesquisa para arquivos executáveis.
PAUSE          Suspende o processamento de um arquivo em lotes e exibe uma mensagem.
POPD           Restaura o valor anterior do diretório atual salvo por
               PUSHD.
PRINT          Imprime um arquivo de texto.
PROMPT         Altera o prompt de comando do Vitral OS.
PUSHD          Salva o diretório atual e o altera em seguida.
RD             Remove um diretório.
RECOVER        Recupera informações legíveis de um disco com defeito ou danificado.
REM            Grava comentários (observações) em arquivos em lotes ou no CONFIG.SYS.
REN            Altera o nome de um ou mais arquivos.
RENAME         Altera o nome de um ou mais arquivos.
REPLACE        Substitui arquivos.
RMDIR          Remove um diretório.
ROBOCOPY       Utilitário avançado para copiar arquivos e árvores de diretório
SET            Exibe, define ou remove variáveis de ambiente do Vitral OS.
SETLOCAL       Inicia a localização de alterações de ambiente em um arquivo em lotes.
SC             Exibe ou configura serviços (processos em segundo plano).
SCHTASKS       Agenda a execução de comandos e programas em um computador.
SHIFT          Altera a posição dos parâmetros substituíveis em um arquivo em lotes.
SHUTDOWN       Permite o desligamento local ou remoto adequado do computador.
SORT           Classifica a entrada.
START          Inicia uma janela separada para executar um programa ou comando especificado.
SUBST          Associa um caminho a uma letra de unidade.
SYSTEMINFO     Exibe a configuração e propriedades específicas da máquina.
TASKLIST       Exibe todas as tarefas em execução no momento, inclusive serviços.
TASKKILL       Termina ou interrompe um processo ou aplicativo em execução.
TIME           Exibe ou ajusta a hora do sistema.
TITLE          Define o título da janela para uma sessão do CMD.EXE.
TREE           Exibe graficamente a estrutura de diretórios de uma unidade
               ou caminho.
TYPE           Exibe o conteúdo de um arquivo de texto.
VER            Exibe a versão do Vitral OS.
VERIFY         Faz com que o Vitral OS verifique se os arquivos estão gravados
               corretamente em um disco.
VOL            Exibe o rótulo de volume e o número de série de um disco.
XCOPY          Copia arquivos e árvores de diretórios.
WMIC           Exibe informações WMI em um comando interativo do shell.`;
  const RESUMO_WIN = {}; LISTA_WIN.replace(/^([A-Z]+)\s+([^\n]+(?:\n {15}[^\n]+)*)/gm, (m, c, d) => { RESUMO_WIN[c] = d.replace(/\n\s+/g, ' '); return m; });
  /* ajuda detalhada (o texto do CD /? é o do pedido) */
  const DET_WIN = {
    CD: `Exibe o nome da pasta ou altera a pasta atual.

CHDIR [/D] [unidade:][caminho]
CHDIR[..]
CD [/D] [unidade:][caminho]
CD[..]

  ..   Especifica que você quer ir para a pasta pai.

Digite CD unidade: para exibir a pasta atual na unidade especificada.
Digite CD sem parâmetros para exibir a unidade e pasta atuais.

Use a chave /D para alterar a unidade atual e a pasta atual dentro
desta unidade.

Se as extensões de comando estiverem ativadas, o CHDIR será alterado como
a seguir:

A cadeia de caracteres da pasta atual será convertida para usar a mesma
diferenciação de maiúsculas e minúsculas que os nomes no disco. Portanto,
CD C:\\TEMP na verdade definiria a pasta atual como C:\\Temp se estivesse assim
no disco.

O comando CHDIR não trata espaços como delimitadores, portanto é possível usar
CD para um nome de subpasta que contenha um espaço sem colocar o nome
entre aspas. Por exemplo:

    cd \\winnt\\profiles\\username\\programs\\start menu

é o mesmo que:

    cd "\\winnt\\profiles\\username\\programs\\start menu"

que é o que deveria ser digitado se as extensões estivessem desativadas.`,
    DIR: `Exibe uma lista de arquivos e subpastas em uma pasta.

DIR [unidade:][caminho][arquivo] [/A[[:]atributos]] [/B] [/S] [/W] [/O[[:]ordem]]

  [unidade:][caminho][nome_de_arquivo]
              Especifica a unidade, a pasta e/ou arquivos a serem listados.
  /A          Exibe arquivos com atributos especificados (D = pastas).
  /B          Usa formatação básica (sem informações de cabeçalho ou resumo).
  /O          Lista por arquivos na ordem classificada.
  ordem        N  Por nome (alfabética)      S  Por tamanho (menor primeiro)
               E  Por extensão (alfabética)  -  Prefixo para inverter a ordem
  /S          Exibe arquivos na pasta especificada e em todas as subpastas.
  /W          Usa o formato de lista ampla.

As opções podem estar predefinidas na variável de ambiente DIRCMD.`,
    TYPE: `Exibe o conteúdo de um ou mais arquivos de texto.

TYPE [unidade:][caminho]nome_de_arquivo`,
    MD: `Cria uma pasta.

MKDIR [unidade:]caminho
MD [unidade:]caminho

Se as extensões de comando estiverem ativadas, o MKDIR será alterado como
a seguir:

O MKDIR cria as pastas intermediárias no caminho, se necessário.
Por exemplo, supondo que \\a não exista:

    mkdir \\a\\b\\c\\d

é o mesmo que:

    mkdir \\a
    chdir \\a
    mkdir b
    chdir b
    mkdir c
    chdir c
    mkdir d`,
    RD: `Remove (exclui) uma pasta.

RMDIR [/S] [/Q] [unidade:]caminho
RD [/S] [/Q] [unidade:]caminho

    /S      Remove todas as pastas e arquivos da pasta
            especificada, além da própria pasta. Usado para remover
            uma árvore de pastas.

    /Q      Modo silencioso, não pede confirmação para remover uma árvore
            de pastas com /S`,
    DEL: `Exclui um ou mais arquivos.

DEL [/P] [/F] [/S] [/Q] nomes
ERASE [/P] [/F] [/S] [/Q] nomes

  nomes         Especifica uma lista de um ou mais arquivos ou pastas.
                Curingas podem ser usados para excluir vários arquivos. Se
                uma pasta for especificada, todos os arquivos dentro dela
                serão excluídos.

  /P            Pede confirmação antes de excluir cada arquivo.
  /F            Força a exclusão de arquivos somente leitura.
  /S            Exclui arquivos especificados de todas as subpastas.
  /Q            Modo silencioso, não pede confirmação para excluir com
                curingas globais.`,
    COPY: `Copia um ou mais arquivos para outro local.

COPY [/Y | /-Y] origem [destino]

  origem       Especifica o arquivo ou arquivos a serem copiados.
  destino      Especifica a pasta e/ou nome de arquivo para os novos arquivos.
  /Y           Suprime o prompt para você confirmar se deseja substituir um
               arquivo de destino existente.

Para acrescentar arquivos, especifique um único arquivo para destino, mas
vários arquivos para origem (usando curingas ou o formato arq1+arq2+arq3).`,
    XCOPY: `Copia arquivos e árvores de pastas.

XCOPY origem [destino] [/S] [/E] [/Y]

  /S           Copia pastas e subpastas, exceto as vazias.
  /E           Copia pastas e subpastas, inclusive as vazias.
  /Y           Suprime o prompt de confirmação de substituição.`,
    MOVE: `Move arquivos e renomeia arquivos e pastas.

Para mover um ou mais arquivos:
MOVE [/Y | /-Y] [unidade:][caminho]arquivo1[,...] destino

Para renomear uma pasta:
MOVE [/Y | /-Y] [unidade:][caminho]nome_pasta1 nome_pasta2`,
    REN: `Renomeia um ou mais arquivos.

RENAME [unidade:][caminho]nome_de_arquivo1 nome_de_arquivo2.
REN [unidade:][caminho]nome_de_arquivo1 nome_de_arquivo2.

Observe que você não pode especificar uma nova unidade ou caminho para o
arquivo de destino.`,
    TREE: `Exibe graficamente a estrutura de pastas de uma unidade ou caminho.

TREE [unidade:][caminho] [/F] [/A]

   /F   Exibe os nomes dos arquivos de cada pasta.
   /A   Use ASCII em vez de caracteres estendidos.`,
    CLS: `Limpa a tela.

CLS`,
    ECHO: `Exibe mensagens ou ativa ou desativa o eco de comandos.

  ECHO [ON | OFF]
  ECHO [mensagem]

Digite ECHO sem parâmetros para exibir a configuração atual do eco.`,
    EXIT: `Sai do programa CMD.EXE (interpretador de comandos) ou do script em lotes atual.

EXIT [/B] [código_de_saída]`,
    HELP: `Fornece informações de ajuda sobre comandos do Vitral OS.

HELP [comando]

    comando - exibe informações de ajuda sobre o comando.`,
    COLOR: `Define as cores padrão do primeiro plano e da tela de fundo do console.

COLOR [atr]

  atr        Especifica o atributo de cor da saída do console

Os atributos de cor são especificados por DOIS dígitos hexadecimais -- o
primeiro corresponde à cor de fundo; o segundo à cor do primeiro plano.
Cada dígito pode ter apenas um dos seguintes valores:

    0 = Preto          8 = Cinza
    1 = Azul           9 = Azul claro
    2 = Verde          A = Verde claro
    3 = Verde-água     B = Verde-água claro
    4 = Vermelho       C = Vermelho claro
    5 = Roxo           D = Lilás
    6 = Amarelo        E = Amarelo claro
    7 = Branco         F = Branco brilhante

Se nenhum argumento for passado, este comando restaurará a cor de antes
do CMD.EXE ser executado.

Exemplo: "COLOR fc" produz vermelho claro em branco brilhante`,
    TITLE: `Define o título da janela do prompt de comando.

TITLE [cadeia_de_caracteres]

  cadeia_de_caracteres   Especifica o título da janela do prompt de comando.`,
    DATE: `Exibe ou define a data.

DATE [/T | data]

Digite DATE sem parâmetros para exibir a data atual e ser solicitado
a informar uma nova data. Pressione ENTER para manter a mesma data.

No Vitral OS simulado a data acompanha o relógio do computador real.`,
    TIME: `Exibe ou define a hora do sistema.

TIME [/T | hora]

Digite TIME sem parâmetros para exibir a hora atual.`,
    VER: `Exibe a versão do Vitral OS.

VER`,
    VOL: `Exibe o rótulo de volume do disco e o número de série, se existirem.

VOL [unidade:]`,
    SET: `Exibe, define ou remove variáveis de ambiente do cmd.exe.

SET [variável=[cadeia_de_caracteres]]

  variável  Especifica o nome da variável de ambiente.
  cadeia_de_caracteres
            Especifica uma série de caracteres a ser atribuída à variável.

Digite SET sem parâmetros para exibir as variáveis de ambiente atuais.`,
    FIND: `Procura uma cadeia de caracteres de texto em um ou mais arquivos.

FIND [/V] [/C] [/N] [/I] "cadeia" [[unidade:][caminho]nome_de_arquivo[ ...]]

  /V         Exibe todas as linhas que NÃO contêm a cadeia especificada.
  /C         Exibe somente o número de linhas que contêm a cadeia.
  /N         Exibe o número de cada linha junto com a linha.
  /I         Ignora maiúsculas e minúsculas ao procurar a cadeia.
  "cadeia"   Especifica a cadeia de caracteres de texto a ser localizada.

Se o caminho não for especificado, FIND procura o texto digitado no prompt
ou redirecionado de outro comando (ex.: TYPE arquivo.txt | FIND "texto").`,
    MORE: `Exibe a saída fazendo pausa a cada tela.

MORE [unidade:][caminho]nome_de_arquivo
comando | MORE

Pressione qualquer tecla para ver a próxima página; Ctrl+C interrompe.`,
    SORT: `Classifica a entrada.

SORT [/R] [[unidade:][caminho]nome_de_arquivo]
comando | SORT [/R]

  /R    Inverte a ordem de classificação, ou seja, classifica de Z para A.`,
    ATTRIB: `Exibe ou altera atributos de arquivos.

ATTRIB [+R | -R] [+A | -A] [+S | -S] [+H | -H] [unidade:][caminho][arquivo]

  R   Atributo de arquivo somente leitura.
  A   Atributo de arquivo morto.
  S   Atributo de arquivo do sistema.
  H   Atributo de arquivo oculto.`,
    PUSHD: `Armazena a pasta atual para uso pelo comando POPD e depois
altera para a pasta especificada.

PUSHD [caminho | ..]`,
    POPD: `Altera para a pasta armazenada pelo comando PUSHD.

POPD`,
    PROMPT: `Altera o prompt de comando do cmd.exe.

PROMPT [texto]

  texto    Especifica um novo prompt de comando.

  $P   Unidade e caminho atuais      $G   > (sinal de maior)
  $N   Unidade atual                 $D   Data atual
  $T   Hora atual                    $_   Retorno de carro e avanço de linha
  $$   $ (cifrão)

Digite PROMPT sem parâmetros para restaurar o padrão ($P$G).`,
    PATH: `Exibe ou define um caminho de pesquisa para arquivos executáveis.

PATH [[unidade:]caminho[;...][;%PATH%]
PATH ;

Digite PATH ; para limpar todas as configurações de caminho de pesquisa.
Digite PATH sem parâmetros para exibir o caminho atual.`,
    SHUTDOWN: `Uso: shutdown [/s | /r [/fw] | /l | /a] [/t xxx]

    /s         Desligar o computador.
    /r         Desligar e reiniciar o computador.
    /fw        Com /r: a próxima partida abre a BIOS.
    /l         Fazer logoff (sair do computador e voltar ao 3D).
    /a         Anular um desligamento do sistema.
    /t xxx     Definir o tempo limite antes do desligamento para xxx segundos.`,
    TASKLIST: `TASKLIST [/FI filtro] [/FO formato]

Descrição:
    Esta ferramenta exibe uma lista dos processos em execução no momento
    neste computador (no Vitral OS simulado: as janelas abertas e os
    serviços do sistema).`,
    TASKKILL: `TASKKILL [/F] [/IM nome_da_imagem] [/PID id_do_processo]

Descrição:
    Esta ferramenta é usada para terminar tarefas por identificação de
    processo (PID) ou nome da imagem.

    /IM   nome_da_imagem   Nome da imagem do processo a ser terminado.
    /PID  id_do_processo   PID do processo a ser terminado (veja TASKLIST).
    /F                     Força o término do processo.`,
    SYSTEMINFO: `SYSTEMINFO [/FO formato]

Descrição:
    Esta ferramenta exibe informações sobre a configuração do sistema
    operacional de um computador, incluindo o processador, a memória e
    as placas de rede.`,
    START: `Inicia uma janela separada para executar um programa ou comando especificado.

START ["título"] [comando/programa]

    No Vitral OS simulado: START notepad, START explorer, START chrome
    (Navegador), START calc, START cmd e START <arquivo> (abre com o
    programa associado).`,
    CHCP: `Exibe ou define o número da página de código ativa.

CHCP [nnn]

  nnn   Especifica o número de uma página de código.

Digite CHCP sem um parâmetro para exibir o número da página de código ativa.`,
    PAUSE: `Suspende o processamento de um programa em lotes e exibe a mensagem
    Pressione qualquer tecla para continuar. . .`,
    PRINT: `Imprime um arquivo de texto.

PRINT [/D:dispositivo] [[unidade:][caminho]nome_de_arquivo[...]]`,
    FC: `Compara dois arquivos ou grupos de arquivos e exibe as diferenças
entre eles

FC [/C] [/N] [unidade1:][caminho1]arquivo1 [unidade2:][caminho2]arquivo2

  /C         Ignora maiúsculas e minúsculas.
  /N         Exibe os números de linha em uma comparação ASCII.`,
    ASSOC: `Exibe ou modifica associações de extensões de arquivo

ASSOC [.ext[=[tipo_de_arquivo]]]

  .ext            Especifica a extensão de arquivo à qual associar o tipo.
  tipo_de_arquivo Especifica o tipo de arquivo a ser associado à extensão.

Digite ASSOC sem parâmetros para exibir as associações de arquivo atuais.`,
    LABEL: `Cria, altera ou exclui o rótulo de volume de um disco.

LABEL [unidade:][rótulo]`,
    IPCONFIG: `USO:
    ipconfig [/all]

onde
    Opções:
       /?        Exibe esta mensagem de ajuda
       /all      Exibe informações de configuração completas.`,
    PING: `Uso: ping [-t] [-n contagem] nome_do_destino

Opções:
    -t             Executar ping no host especificado até ser interrompido.
    -n contagem    Número de solicitações de eco a serem enviadas.

    (No Vitral OS simulado o ping percorre os cabos e switches do mapa.)`,
  };
  ['CHDIR'].forEach((k) => { DET_WIN[k] = DET_WIN.CD; }); DET_WIN.MKDIR = DET_WIN.MD; DET_WIN.RMDIR = DET_WIN.RD; DET_WIN.ERASE = DET_WIN.DEL; DET_WIN.RENAME = DET_WIN.REN; DET_WIN.COMP = DET_WIN.FC; DET_WIN.FINDSTR = DET_WIN.FIND.replace('FIND [', 'FINDSTR [').replace(/^Procura uma/, 'Procura cadeias de caracteres em arquivos. Procura uma');
  function ajudaWin(c) {
    c = c.toUpperCase(); if (DET_WIN[c]) return DET_WIN[c].split('\n');
    if (RESUMO_WIN[c]) return [RESUMO_WIN[c], '', c + ' [opções]', '', '(No Vitral OS simulado este comando existe só para consulta: ele', 'não altera o sistema. Veja HELP para a lista completa.)'];
    return ['Este comando não tem suporte do utilitário de ajuda. Tente "' + c.toLowerCase() + ' /?".'];
  }

  /* bash (Raiz OS) e zsh (Pomar OS) */
  const BASH_HELP = `GNU bash, versão 5.2.21(1)-release (x86_64-pc-linux-gnu)
Estes comandos de shell são definidos internamente. Digite 'help' para ver
esta lista. Digite 'help nome' para saber mais sobre a função 'nome'.
Use 'info bash' para saber mais sobre o shell em geral.
Use 'man -k' ou 'info' para saber mais sobre comandos não presentes nesta lista.

Um asterisco (*) próximo ao nome significa que o comando está desabilitado.

 alias [-p] [nome[=valor] ... ]          history [-c] [n]
 bg [job_spec ...]                       jobs [-lnprs] [jobspec ...]
 cd [-L|[-P [-e]] [-@]] [dir]            kill [-s sigspec | -n signum] pid
 command [-pVv] comando [arg ...]        let arg [arg ...]
 echo [-neE] [arg ...]                   local [option] nome[=valor] ...
 exit [n]                                logout [n]
 export [-fn] [nome[=valor] ...]         popd [-n] [+N | -N]
 false                                   printf [-v var] formato [argumentos]
 fg [job_spec]                           pushd [-n] [+N | -N | dir]
 for NOME [in PALAVRAS ... ] ; do CO>    pwd [-LP]
 function nome { COMANDOS ; } ou nom>    read [-ers] [-p prompt] nome ...
 help [-dms] [padrão ...]                set [-abefhkmnptuvxBCEHPT] [-o nom>
 if COMANDOS; then COMANDOS; [ elif >    source arquivo [argumentos]
 true                                    type [-afptP] nome [nome ...]
 umask [-p] [-S] [modo]                  unset [-f] [-v] [-n] [nome ...]
 while COMANDOS; do COMANDOS; done       { COMANDOS ; }

Comandos de programas (veja "man comando"): ls, cat, less, more, head, tail,
mkdir, rmdir, rm, cp, mv, touch, tree, grep, wc, sort, find, whoami, id,
date, cal, uname, uptime, free, ps, df, lsusb, ip, ifconfig, ping,
traceroute, hostname, sudo, apt, shutdown, poweroff, reboot, clear, man.`;
  const MAN = {
    ls: ['LS(1)', 'ls - lista o conteúdo de diretórios', 'ls [OPÇÃO]... [ARQUIVO]...', 'Lista informações sobre os ARQUIVOs (por padrão, o diretório atual). As entradas são ordenadas alfabeticamente.', ['-a, --all', 'não ignora entradas iniciadas por .'], ['-l', 'usa o formato de listagem longa (permissões, dono, tamanho, data)'], ['-1', 'lista um arquivo por linha'], ['-h, --human-readable', 'com -l, mostra tamanhos como 1K 234M 2G'], ['-R, --recursive', 'lista os subdiretórios recursivamente']],
    cd: ['CD(1posix)', 'cd - muda o diretório de trabalho', 'cd [diretório]', 'Muda o diretório atual do shell. Sem argumento vai para o diretório pessoal (~). "cd .." sobe um nível; "cd -" volta ao diretório anterior; "cd /" vai para a raiz.'],
    pwd: ['PWD(1)', 'pwd - mostra o nome do diretório de trabalho atual', 'pwd [OPÇÃO]...', 'Mostra o caminho completo do diretório atual.'],
    cat: ['CAT(1)', 'cat - concatena arquivos e mostra na saída padrão', 'cat [OPÇÃO]... [ARQUIVO]...', 'Concatena os ARQUIVOs e os mostra.', ['-n, --number', 'numera todas as linhas']],
    less: ['LESS(1)', 'less - o contrário de more', 'less [arquivo]', 'Mostra um arquivo uma tela por vez. Espaço ou f: próxima tela; b: tela anterior; Enter ou j: próxima linha; k: linha anterior; g: início; G: fim; q: sair.'],
    more: ['MORE(1)', 'more - filtro para paginação', 'more [arquivo]', 'Mostra o texto uma tela por vez. Espaço: próxima tela; Enter: próxima linha; q: sair.'],
    head: ['HEAD(1)', 'head - mostra a primeira parte de arquivos', 'head [-n N] [ARQUIVO]...', 'Mostra as 10 primeiras linhas de cada ARQUIVO.', ['-n, --lines=N', 'mostra as N primeiras linhas']],
    tail: ['TAIL(1)', 'tail - mostra a última parte de arquivos', 'tail [-n N] [ARQUIVO]...', 'Mostra as 10 últimas linhas de cada ARQUIVO.', ['-n, --lines=N', 'mostra as N últimas linhas']],
    mkdir: ['MKDIR(1)', 'mkdir - cria diretórios', 'mkdir [OPÇÃO]... DIRETÓRIO...', 'Cria o(s) DIRETÓRIO(s), se ainda não existirem.', ['-p, --parents', 'sem erro se existir; cria os diretórios pais, se preciso']],
    rmdir: ['RMDIR(1)', 'rmdir - remove diretórios vazios', 'rmdir [OPÇÃO]... DIRETÓRIO...', 'Remove o(s) DIRETÓRIO(s), se estiverem vazios.'],
    rm: ['RM(1)', 'rm - remove arquivos ou diretórios', 'rm [OPÇÃO]... [ARQUIVO]...', 'Remove cada ARQUIVO especificado. Por padrão, não remove diretórios.', ['-r, -R, --recursive', 'remove diretórios e seu conteúdo recursivamente'], ['-f, --force', 'ignora arquivos inexistentes, nunca pergunta']],
    cp: ['CP(1)', 'cp - copia arquivos e diretórios', 'cp [OPÇÃO]... ORIGEM DESTINO', 'Copia ORIGEM para DESTINO, ou várias ORIGENs para DIRETÓRIO.', ['-r, -R, --recursive', 'copia diretórios recursivamente']],
    mv: ['MV(1)', 'mv - move (renomeia) arquivos', 'mv [OPÇÃO]... ORIGEM DESTINO', 'Renomeia ORIGEM para DESTINO, ou move ORIGEM(s) para DIRETÓRIO.'],
    touch: ['TOUCH(1)', 'touch - muda a data dos arquivos', 'touch ARQUIVO...', 'Atualiza a data de modificação de cada ARQUIVO para a hora atual. Um ARQUIVO que não existe é criado vazio.'],
    tree: ['TREE(1)', 'tree - lista o conteúdo de diretórios em formato de árvore', 'tree [-a] [-d] [diretório...]', 'Lista recursivamente os diretórios e arquivos com recuos em forma de árvore.', ['-d', 'lista só os diretórios']],
    grep: ['GREP(1)', 'grep - mostra linhas que combinam com padrões', 'grep [OPÇÃO...] PADRÕES [ARQUIVO...]', 'Procura PADRÕES em cada ARQUIVO (ou na entrada, depois de "|").', ['-i', 'ignora maiúsculas/minúsculas'], ['-n', 'mostra o número da linha'], ['-v', 'mostra as linhas que NÃO combinam'], ['-c', 'mostra só a contagem']],
    wc: ['WC(1)', 'wc - mostra a contagem de linhas, palavras e bytes de cada arquivo', 'wc [OPÇÃO]... [ARQUIVO]...', 'Mostra linhas, palavras e bytes.', ['-l', 'só linhas'], ['-w', 'só palavras'], ['-c', 'só bytes']],
    sort: ['SORT(1)', 'sort - ordena linhas de arquivos de texto', 'sort [-r] [ARQUIVO]...', 'Escreve a concatenação ordenada dos ARQUIVOs.', ['-r, --reverse', 'inverte a ordem']],
    find: ['FIND(1)', 'find - busca arquivos numa hierarquia de diretórios', 'find [caminho] [-name padrão] [-type f|d]', 'Percorre a árvore de diretórios a partir de caminho e mostra os nomes que casam com a expressão.'],
    echo: ['ECHO(1)', 'echo - mostra uma linha de texto', 'echo [STRING]...', 'Mostra a(s) STRING(s) na saída padrão. Com > arquivo grava num arquivo; com >> acrescenta.'],
    whoami: ['WHOAMI(1)', 'whoami - mostra o ID de usuário efetivo', 'whoami', 'Mostra o nome do usuário atual.'],
    date: ['DATE(1)', 'date - mostra ou define a data e a hora do sistema', 'date [OPÇÃO]...', 'Mostra a data e a hora atuais.'],
    uname: ['UNAME(1)', 'uname - mostra informações do sistema', 'uname [-a]', 'Mostra o nome do kernel.', ['-a, --all', 'mostra todas as informações']],
    df: ['DF(1)', 'df - informa o uso de espaço do sistema de arquivos', 'df [-h]', 'Mostra o espaço usado e disponível em cada sistema de arquivos montado.'],
    ps: ['PS(1)', 'ps - informa um instantâneo dos processos atuais', 'ps [aux]', 'Mostra os processos em execução.'],
    free: ['FREE(1)', 'free - mostra a quantidade de memória livre e usada no sistema', 'free [-h]', 'Mostra a memória total, usada, livre e de troca (swap).'],
    sudo: ['SUDO(8)', 'sudo - executa um comando como outro usuário', 'sudo comando', 'Executa o comando como superusuário (root). No Raiz OS simulado não pede senha.'],
    shutdown: ['SHUTDOWN(8)', 'shutdown - desliga, reinicia ou interrompe a máquina', 'shutdown [-h|-r] [now]', 'Desliga (-h, -P) ou reinicia (-r) o computador.'],
    apt: ['APT(8)', 'apt - interface de linha de comando', 'apt [opções] comando', 'Gerenciador de pacotes: update, upgrade, install, remove, list. No Raiz OS simulado só mostra a saída típica.'],
    ping: ['PING(8)', 'ping - envia ICMP ECHO_REQUEST para hosts da rede', 'ping [-c contagem] destino', 'Envia pacotes de eco para o destino; no simulador percorre os cabos e switches do mapa.'],
    ip: ['IP(8)', 'ip - mostra / manipula rotas, dispositivos e túneis', 'ip a | ip addr add IP/prefixo dev eth0 | ip route add default via GW', 'Mostra e configura as interfaces de rede.'],
    man: ['MAN(1)', 'man - uma interface para os manuais de referência do sistema', 'man [seção] página', 'Mostra a página de manual num paginador. Espaço avança, b volta, q sai.'],
    help: ['BASH-BUILTINS(7)', 'help - mostra informações sobre os comandos internos', 'help [-dms] [padrão ...]', 'Mostra informações breves sobre os comandos internos do shell.'],
    clear: ['CLEAR(1)', 'clear - limpa a tela do terminal', 'clear', 'Limpa a tela, se possível.'],
    history: ['HISTORY(3)', 'history - lista o histórico de comandos', 'history [-c]', 'Mostra os comandos digitados nesta janela.'],
    open: ['OPEN(1)', 'open - abre arquivos e diretórios', 'open [-a aplicativo] arquivo', 'Abre um arquivo com o aplicativo padrão (Pomar OS), ou uma pasta no Finder.'],
    say: ['SAY(1)', 'say - converte texto em fala audível', 'say texto', 'Fala o texto (síntese de voz do navegador).'],
    sw_vers: ['SW_VERS(1)', 'sw_vers - mostra a versão do sistema operacional', 'sw_vers', 'Mostra o nome do produto, a versão e o build.'],
  };
  function paginaMan(nome, mac) {
    const m = MAN[nome]; if (!m) return null; const [cab, nm, sin, desc, ...ops] = m, L = [];
    const titulo = cab + ' '.repeat(Math.max(2, 30 - cab.length)) + (mac ? 'Manual de Comandos Gerais' : 'Comandos do Usuário') + ' '.repeat(6) + cab;
    L.push(titulo, '', 'NOME', '       ' + nm, '', 'SINOPSE', '       ' + sin, '', 'DESCRIÇÃO');
    desc.match(/.{1,66}(\s|$)/g).forEach((x) => L.push('       ' + x.trim())); L.push('');
    ops.forEach(([o, d]) => { L.push('       ' + o); d.match(/.{1,60}(\s|$)/g).forEach((x) => L.push('              ' + x.trim())); L.push(''); });
    L.push('AUTOR', '       Página de manual do ' + (mac ? 'Pomar OS' : 'Raiz OS') + ' simulado.', '', (mac ? 'Pomar OS' : 'GNU coreutils 9.4') + ' '.repeat(20) + 'dezembro de 2026' + ' '.repeat(16) + cab);
    return L;
  }
  function usoUnix(nome) { const m = MAN[nome]; if (!m) return null; const [, nm, sin, desc, ...ops] = m; return ['Uso: ' + sin, nm.replace(/^\S+ - /, ''), ''].concat(desc.match(/.{1,74}(\s|$)/g).map((x) => x.trim())).concat(ops.length ? [''].concat(ops.map(([o, d]) => '  ' + o.padEnd(22) + d)) : []); }

  /* ─────────────────────────── utilidades de linha de comando ─────────────────────────── */
  /** Separa em argumentos respeitando aspas. */
  function args(s) { const out = []; let cur = '', q = null, tem = false; for (const ch of s) { if (q) { if (ch === q) q = null; else cur += ch; continue; } if (ch === '"' || ch === "'") { q = ch; tem = true; continue; } if (/\s/.test(ch)) { if (cur || tem) { out.push(cur); cur = ''; tem = false; } continue; } cur += ch; } if (cur || tem) out.push(cur); return out; }
  /** Divide por | e > fora de aspas. */
  function dividir(s) { const partes = []; let cur = '', q = null, redir = null; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === q) q = null; cur += ch; continue; } if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; } if (ch === '|') { partes.push(cur.trim()); cur = ''; continue; } if (ch === '>') { const ap = s[i + 1] === '>'; redir = { ap, alvo: s.slice(i + (ap ? 2 : 1)).trim().replace(/^["']|["']$/g, '') }; break; } cur += ch; } partes.push(cur.trim()); return { partes: partes.filter((x, i) => x || i === 0), redir }; }
  const curinga = (p) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  const tamFmt = (n) => (n < 1024 ? n + '' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + 'K' : (n / 1048576).toFixed(1).replace('.', ',') + 'M');
  const milhar = (n) => n.toLocaleString('pt-BR');

  /* ─────────────────────────── o interpretador ─────────────────────────── */
  function novoEstado(ctx) {
    const so = ctx.CONF.so, P = ctx.P, us = P.unidades(ctx.PC), c = us[0] || { id: ctx.PC, letra: 'C:' };
    const st = { so, win: so === 'win', un: c.id, dir: '', ant: null, pilha: [], hist: [], env: { USERNAME: 'usuario', COMPUTERNAME: '', OS: 'Vitral_OS', PATH: 'C:\\Vitral\\system32;C:\\Vitral', PROMPT: '$P$G', HOME: so === 'mac' ? '/Users/usuario' : '/home/usuario', USER: 'usuario', SHELL: so === 'mac' ? '/bin/zsh' : '/bin/bash' }, titulo: null, cor: null, rotulos: {} };
    if (st.win && ehPasta(P, c.id, 'Users/usuario')) st.dir = 'Users/usuario';
    return st;
  }
  const unidade = (ctx, st, id) => ctx.P.unidades(ctx.PC).find((u) => u.id === (id || st.un));
  const host = (ctx) => (((ctx.P.configRede(ctx.PC) || {}).hostname) || 'pc');
  function caminhoTxt(ctx, st, un, dir) {
    const u = unidade(ctx, st, un) || { letra: 'C:' };
    if (st.win) return u.letra + '\\' + (dir || '').split('/').filter(Boolean).join('\\');
    const base = u.id === ctx.PC ? '~' : '/media/' + u.letra.replace(':', '');
    return base + (dir ? '/' + dir : '');
  }
  function absUnix(ctx, st, un, dir) { const t = caminhoTxt(ctx, st, un, dir); return t.replace(/^~/, st.so === 'mac' ? '/Users/usuario' : '/home/usuario'); }
  function promptTxt(ctx, st) {
    if (st.win) { const p = (st.env.PROMPT || '$P$G'); const d = new Date(); return p.replace(/\$P/gi, caminhoTxt(ctx, st, st.un, st.dir)).replace(/\$G/gi, '>').replace(/\$N/gi, (unidade(ctx, st) || { letra: 'C:' }).letra.replace(':', '')).replace(/\$D/gi, fmtData(d)).replace(/\$T/gi, fmtHora(d) + ':' + dd(d.getSeconds()) + ',00').replace(/\$_/g, '\n').replace(/\$\$/g, '$'); }
    if (st.so === 'mac') return 'usuario@' + host(ctx) + ' ' + (caminhoTxt(ctx, st, st.un, st.dir).split('/').pop() || '/') + ' % ';
    return 'usuario@' + host(ctx).toLowerCase() + ':' + caminhoTxt(ctx, st, st.un, st.dir) + '$ ';
  }
  /** Resolve um caminho digitado → { un, dir } (dir = caminho dentro da unidade, com "/") ou { erro } */
  function resolver(ctx, st, alvo) {
    const P = ctx.P, us = P.unidades(ctx.PC); let un = st.un, partes;
    alvo = String(alvo == null ? '' : alvo).trim();
    if (st.win) {
      alvo = alvo.replace(/\//g, '\\'); const m = /^([A-Za-z]):(.*)$/.exec(alvo);
      if (m) { const u = us.find((x) => x.letra.toUpperCase() === m[1].toUpperCase() + ':'); if (!u) return { erro: 'O sistema não pode encontrar a unidade especificada.' }; un = u.id; alvo = m[2]; partes = alvo.startsWith('\\') ? [] : (un === st.un ? st.dir.split('/').filter(Boolean) : []); if (!alvo.startsWith('\\') && un !== st.un) partes = ((st.dirs || {})[un] || '').split('/').filter(Boolean); }
      else partes = alvo.startsWith('\\') ? [] : st.dir.split('/').filter(Boolean);
      alvo.split('\\').forEach((p) => { if (!p || p === '.') return; if (/^\.{2,}$/.test(p)) { partes.pop(); return; } partes.push(casar(P, un, partes.join('/'), p, true)); });
      return { un, dir: partes.join('/') };
    }
    if (alvo === '-') { if (!st.ant) return { erro: 'OLDPWD não definido' }; return { un: st.ant.un, dir: st.ant.dir }; }
    if (alvo === '' || alvo === '~') return { un: ctx.PC, dir: '' };
    if (alvo.startsWith('~/')) { un = ctx.PC; partes = []; alvo = alvo.slice(2); }
    else if (alvo.startsWith('/')) {
      const mm = /^\/media\/(?:usuario\/)?([A-Za-z])(\/.*)?$/.exec(alvo), mh = /^\/(?:home|Users)\/usuario(\/.*)?$/.exec(alvo);
      if (mm) { const u = us.find((x) => x.letra[0].toUpperCase() === mm[1].toUpperCase()); if (!u) return { erro: 'Arquivo ou diretório inexistente' }; un = u.id; partes = []; alvo = mm[2] || ''; }
      else if (mh) { un = ctx.PC; partes = []; alvo = mh[1] || ''; }
      else if (alvo === '/' || alvo === '/home' || alvo === '/media') return { un: ctx.PC, dir: '', raizSis: alvo };
      else return { erro: 'Arquivo ou diretório inexistente' };
    } else partes = st.dir.split('/').filter(Boolean);
    alvo.split('/').forEach((p) => { if (!p || p === '.') return; if (p === '..') { partes.pop(); return; } partes.push(p); });
    return { un, dir: partes.join('/') };
  }
  /** Separa "pasta/arquivo" → { un, dir, nome } */
  function resolverArq(ctx, st, alvo) { const sepRe = st.win ? /[\\/]/ : /\//; const t = String(alvo || ''); const i = Math.max(t.lastIndexOf('/'), st.win ? t.lastIndexOf('\\') : -1); let base = i >= 0 ? t.slice(0, i) || (st.win ? '\\' : '/') : '', nome = i >= 0 ? t.slice(i + 1) : t; if (st.win && /^[A-Za-z]:$/.test(base)) base += '\\'; if (st.win && i < 0 && /^[A-Za-z]:/.test(nome)) { base = nome.slice(0, 2); nome = nome.slice(2); } const r = base ? resolver(ctx, st, base) : { un: st.un, dir: st.dir }; if (r.erro) return r; void sepRe; return { un: r.un, dir: r.dir, nome: st.win ? casar(ctx.P, r.un, r.dir, nome, true) : nome }; }
  const juntar = (dir, nome) => (dir ? dir + '/' : '') + nome;

  /* ─────────── execução de UM comando (sem pipe) → { linhas, limpar, sair, paginar } ─────────── */
  function exec(ctx, st, linha, entrada) {
    const P = ctx.P, win = st.win, a = args(linha), c0 = (a[0] || ''), cmd = c0.toLowerCase(), r = a.slice(1);
    const L = (x) => ({ linhas: Array.isArray(x) ? x : String(x).split('\n') });
    if (!c0) return { linhas: [] };
    /* unidade sozinha ("D:") */
    if (win && /^[a-z]:$/i.test(c0) && a.length === 1) { const u = P.unidades(ctx.PC).find((x) => x.letra.toUpperCase() === c0.toUpperCase()); if (!u) return L('O sistema não pode encontrar a unidade especificada.'); st.dirs = st.dirs || {}; st.dirs[st.un] = st.dir; st.un = u.id; st.dir = st.dirs[u.id] || ''; return L([]); }
    /* CD. / CD.. / cd\ (sem espaço) */
    const mcd = win && /^(cd|chdir)(\.{1,2}|\\.*)$/i.exec(c0); if (mcd) return exec(ctx, st, mcd[1] + ' ' + mcd[2] + (r.length ? ' ' + r.join(' ') : ''), entrada);
    /* ajuda: "comando /?" e "comando --help" */
    if (win && r.includes('/?')) return { linhas: ajudaWin(cmd), paginar: true };
    if (!win && (r.includes('--help'))) { const u = usoUnix(cmd); if (u) return L(u); }
    if (win) return execWin(ctx, st, linha, a, cmd, r, entrada, L);
    return execUnix(ctx, st, linha, a, cmd, r, entrada, L);
  }

  function listarArvore(P, un, dir, comArq, prefixo, out, ascii) {
    const c = conteudo(P, un, dir), V = ascii ? '|   ' : '│   ';
    if (comArq && c.arqs.length) { c.arqs.forEach((x) => out.push(prefixo + (c.pastas.length ? V : '    ') + x.nome)); out.push(prefixo + (c.pastas.length ? V.trimEnd() : '')); }
    c.pastas.forEach((p, i) => { const ult = i === c.pastas.length - 1; out.push(prefixo + (ascii ? (ult ? '\\---' : '+---') : (ult ? '└───' : '├───')) + p); listarArvore(P, un, juntar(dir, p), comArq, prefixo + (ult ? '    ' : V), out, ascii); });
  }

  function copiarArvore(P, deUn, deCam, paraUn, paraCam, mover) { const todos = P.arquivos(deUn).filter((x) => x.nome === deCam || x.nome.indexOf(deCam + '/') === 0); let n = 0; todos.forEach((x) => { const novo = paraCam + x.nome.slice(deCam.length); const rr = P.salvarArquivo(paraUn, novo, x.texto); if (rr.ok && !/\/\.pasta$/.test(novo)) n++; }); if (mover && todos.length) P.apagarArquivo(deUn, deCam); return n; }

  function execWin(ctx, st, linha, a, cmd, r, entrada, L) {
    const P = ctx.P, C = (s) => s.toUpperCase(), sw = (x) => r.some((y) => y.toUpperCase() === x), pos = r.filter((x) => !/^\/./.test(x));
    switch (cmd) {
      case 'cls': return { linhas: [], limpar: true };
      case 'exit': return { linhas: [], sair: true };
      case 'help': if (r[0]) return { linhas: ajudaWin(r[0]), paginar: true }; return { linhas: ['Para obter mais informações sobre um comando específico, digite HELP nome_do_comando'].concat(LISTA_WIN.split('\n'), ['', 'Para obter mais informações sobre ferramentas, consulte a referência a linhas de comando na ajuda online.']), paginar: true };
      case 'cd': case 'chdir': {
        let alvo = linha.replace(/^\s*\S+\s*/, '').replace(/(^|\s)\/d(\s|$)/i, ' ').trim().replace(/^"|"$/g, '');
        if (!alvo) return L(caminhoTxt(ctx, st, st.un, st.dir));
        if (/^[a-z]:$/i.test(alvo) && !/\/d/i.test(linha)) { const u = P.unidades(ctx.PC).find((x) => x.letra.toUpperCase() === alvo.toUpperCase()); if (!u) return L('O sistema não pode encontrar a unidade especificada.'); return L(caminhoTxt(ctx, st, u.id, u.id === st.un ? st.dir : ((st.dirs || {})[u.id] || ''))); }
        const d = resolver(ctx, st, alvo); if (d.erro) return L(d.erro);
        if (!ehPasta(P, d.un, d.dir)) return L(arquivo(P, d.un, d.dir) ? 'O nome da pasta é inválido.' : 'O sistema não pode encontrar o caminho especificado.');
        if (d.un !== st.un && !/\/d/i.test(linha)) { st.dirs = st.dirs || {}; st.dirs[d.un] = d.dir; return L([]); }
        st.dirs = st.dirs || {}; st.dirs[st.un] = st.dir; st.un = d.un; st.dir = d.dir; return L([]);
      }
      case 'dir': {
        const alvo = pos.join(' '), bare = sw('/B'), larga = sw('/W'), rec = sw('/S'), soPastas = r.some((x) => /^\/A:?D$/i.test(x));
        let d = alvo ? resolver(ctx, st, alvo) : { un: st.un, dir: st.dir }, filtro = null;
        if (!d.erro && !ehPasta(P, d.un, d.dir)) { const f = resolverArq(ctx, st, alvo); if (!f.erro) { d = { un: f.un, dir: f.dir }; filtro = curinga(f.nome); } }
        if (d.erro || !ehPasta(P, d.un, d.dir)) return L('O sistema não pode encontrar o caminho especificado.');
        const u = unidade(ctx, st, d.un), out = [], tot = { a: 0, p: 0, b: 0 };
        if (!bare) out.push(' O volume na unidade ' + u.letra.replace(':', '') + ' ' + (st.rotulos[u.id] ? 'é ' + st.rotulos[u.id] : (u.id === ctx.PC ? 'é Sistema' : 'é ' + (u.rotulo || 'Disco'))), ' O Número de Série do Volume é ' + serie(u.id), '');
        const um = (dir) => {
          const c = conteudo(P, d.un, dir); if (!bare) out.push(' Pasta de ' + caminhoTxt(ctx, st, d.un, dir), '');
          const ps = c.pastas.filter((x) => !filtro || filtro.test(x)), as = soPastas ? [] : c.arqs.filter((x) => !filtro || filtro.test(x.nome));
          if (bare) { ps.forEach((x) => out.push(rec ? caminhoTxt(ctx, st, d.un, juntar(dir, x)) : x)); as.forEach((x) => out.push(rec ? caminhoTxt(ctx, st, d.un, juntar(dir, x.nome)) : x.nome)); }
          else if (larga) { const itens = (dir ? ['[.]', '[..]'] : []).concat(ps.map((x) => '[' + x + ']'), as.map((x) => x.nome)); for (let i = 0; i < itens.length; i += 4) out.push(itens.slice(i, i + 4).map((x) => x.padEnd(18)).join('')); }
          else {
            const dPasta = dataDe(d.un, dir || '.'); if (dir) { out.push(fmtData(dPasta) + '  ' + fmtHora(dPasta) + '    <DIR>          .', fmtData(dPasta) + '  ' + fmtHora(dPasta) + '    <DIR>          ..'); }
            ps.forEach((x) => { const t = dataDe(d.un, juntar(dir, x)); out.push(fmtData(t) + '  ' + fmtHora(t) + '    <DIR>          ' + x); });
            as.forEach((x) => { const t = dataDe(d.un, x.caminho); out.push(fmtData(t) + '  ' + fmtHora(t) + milhar(x.tam).padStart(18) + ' ' + x.nome); tot.b += x.tam; });
          }
          tot.a += as.length; tot.p += ps.length + (dir ? 2 : 0);
          if (!bare && !rec) out.push(String(as.length).padStart(15) + ' arquivo(s)' + milhar(as.reduce((s, x) => s + x.tam, 0)).padStart(15) + ' bytes');
          if (!bare && rec) { out.push(String(as.length).padStart(15) + ' arquivo(s)' + milhar(as.reduce((s, x) => s + x.tam, 0)).padStart(15) + ' bytes', ''); }
          if (rec) c.pastas.forEach((p) => um(juntar(dir, p)));
        };
        um(d.dir);
        if (!bare) { if (rec) out.push('     Total de arquivos listados:', String(tot.a).padStart(15) + ' arquivo(s)' + milhar(tot.b).padStart(15) + ' bytes'); out.push(String(tot.p).padStart(15) + ' pasta(s)   ' + milhar(livres(u)).padStart(15) + ' bytes disponíveis'); }
        if (!out.length || (bare && !out.length)) return L('Arquivo não encontrado');
        return { linhas: out, paginar: rec };
      }
      case 'type': case 'more': {
        if (!pos.length) { if (cmd === 'more' && entrada) return { linhas: entrada, paginar: true, mais: true }; return L(cmd === 'type' ? 'A sintaxe do comando está incorreta.' : ''); }
        const out = []; for (const nm of pos) { const f = resolverArq(ctx, st, nm); const x = f.erro ? null : arquivo(P, f.un, juntar(f.dir, f.nome)); if (!x) { out.push('O sistema não pode encontrar o arquivo especificado.'); continue; } if (pos.length > 1) out.push('', nm, '', ''); out.push(...String(x.texto).replace(/\r/g, '').split('\n')); }
        return { linhas: out, paginar: cmd === 'more', mais: cmd === 'more' };
      }
      case 'md': case 'mkdir': {
        if (!pos.length) return L('A sintaxe do comando está incorreta.'); const out = [];
        pos.forEach((nm) => { const d = resolver(ctx, st, nm); if (d.erro) { out.push(d.erro); return; } if (ehPasta(P, d.un, d.dir) && d.dir) { out.push('Já existe uma subpasta ou um arquivo ' + nm + '.'); return; } const rr = P.novaPasta ? P.novaPasta(d.un, d.dir) : P.salvarArquivo(d.un, d.dir + '/.pasta', ''); if (rr && rr.ok === false) out.push(rr.motivo); else tocar(d.un, d.dir); });
        return L(out);
      }
      case 'rd': case 'rmdir': {
        if (!pos.length) return L('A sintaxe do comando está incorreta.'); const out = [];
        pos.forEach((nm) => { const d = resolver(ctx, st, nm); if (d.erro || !d.dir || !ehPasta(P, d.un, d.dir)) { out.push('O sistema não pode encontrar o arquivo especificado.'); return; } const c = conteudo(P, d.un, d.dir); if ((c.pastas.length || c.arqs.length) && !sw('/S')) { out.push('A pasta não está vazia.'); return; } if (d.un === st.un && (st.dir === d.dir || st.dir.indexOf(d.dir + '/') === 0)) { out.push('O processo não pode acessar o arquivo porque ele está sendo usado por outro processo.'); return; } P.apagarArquivo(d.un, d.dir); });
        return L(out);
      }
      case 'del': case 'erase': {
        if (!pos.length) return L('A sintaxe do comando está incorreta.'); const out = []; let n = 0;
        pos.forEach((nm) => { const f = resolverArq(ctx, st, nm); if (f.erro) { out.push(f.erro); return; } const cam = juntar(f.dir, f.nome); if (ehPasta(P, f.un, cam) && !/[*?]/.test(f.nome)) { conteudo(P, f.un, cam).arqs.forEach((x) => { P.apagarArquivo(f.un, x.caminho); n++; }); return; } const re = curinga(f.nome), alvos = conteudo(P, f.un, f.dir).arqs.filter((x) => re.test(x.nome)); if (!alvos.length) { out.push('Não foi possível encontrar ' + caminhoTxt(ctx, st, f.un, cam)); return; } alvos.forEach((x) => { P.apagarArquivo(f.un, x.caminho); n++; }); });
        return L(out);
      }
      case 'copy': case 'xcopy': case 'move': {
        if (pos.length < 1) return L('A sintaxe do comando está incorreta.');
        const orig = resolverArq(ctx, st, pos[0]); if (orig.erro) return L(orig.erro);
        const camO = juntar(orig.dir, orig.nome), ehDirO = ehPasta(P, orig.un, camO) && !/[*?]/.test(orig.nome);
        let dest = pos[1] ? resolver(ctx, st, pos[1]) : { un: st.un, dir: st.dir }; if (dest.erro) return L(dest.erro);
        const destEhPasta = ehPasta(P, dest.un, dest.dir) && (!pos[1] || !arquivo(P, dest.un, dest.dir));
        if (ehDirO) { if (cmd === 'copy') return L(conteudo(P, orig.un, camO).arqs.map((x) => { P.salvarArquivo(dest.un, juntar(dest.dir, x.nome), x.texto); return x.nome; }).concat(['        ' + conteudo(P, orig.un, camO).arqs.length + ' arquivo(s) copiado(s).'])); const n = copiarArvore(P, orig.un, camO, dest.un, destEhPasta && pos[1] && cmd === 'move' ? juntar(dest.dir, orig.nome) : dest.dir, cmd === 'move'); return L(cmd === 'move' ? '        1 pasta(s) movida(s).' : n + ' Arquivo(s) copiado(s)'); }
        const re = curinga(orig.nome), alvos = conteudo(P, orig.un, orig.dir).arqs.filter((x) => re.test(x.nome)); if (!alvos.length) return L('O sistema não pode encontrar o arquivo especificado.');
        const out = []; alvos.forEach((x) => { const destino = destEhPasta ? juntar(dest.dir, x.nome) : dest.dir; if (destino === x.caminho && dest.un === orig.un) { out.push('O arquivo não pode ser copiado sobre si mesmo.'); return; } const rr = P.salvarArquivo(dest.un, destino, x.texto); if (!rr.ok) { out.push(rr.motivo); return; } if (cmd === 'move') P.apagarArquivo(orig.un, x.caminho); if (alvos.length > 1 || cmd === 'xcopy') out.push(caminhoTxt(ctx, st, orig.un, x.caminho)); });
        out.push(cmd === 'move' ? '        ' + alvos.length + ' arquivo(s) movido(s).' : cmd === 'xcopy' ? alvos.length + ' Arquivo(s) copiado(s)' : '        ' + alvos.length + ' arquivo(s) copiado(s).');
        return L(out);
      }
      case 'ren': case 'rename': {
        if (pos.length < 2) return L('A sintaxe do comando está incorreta.'); const f = resolverArq(ctx, st, pos[0]); if (f.erro) return L(f.erro);
        if (/[\\/:]/.test(pos[1])) return L('A sintaxe do comando está incorreta.'); const de = juntar(f.dir, f.nome);
        if (!arquivo(P, f.un, de) && !ehPasta(P, f.un, de)) return L('O sistema não pode encontrar o arquivo especificado.');
        if (arquivo(P, f.un, juntar(f.dir, pos[1])) || (ehPasta(P, f.un, juntar(f.dir, pos[1])) && pos[1].toLowerCase() !== f.nome.toLowerCase())) return L('Existe um arquivo duplicado, ou o arquivo não pode ser encontrado.');
        const rr = P.renomearArquivo(f.un, de, juntar(f.dir, pos[1])); return L(rr.ok ? [] : rr.motivo);
      }
      case 'tree': {
        const d = pos[0] ? resolver(ctx, st, pos.join(' ')) : { un: st.un, dir: st.dir }; if (d.erro || !ehPasta(P, d.un, d.dir)) return L('Caminho inválido - ' + (pos[0] || ''));
        const u = unidade(ctx, st, d.un), out = ['Listagem de caminhos de pasta para o volume ' + (st.rotulos[u.id] || (u.id === ctx.PC ? 'Sistema' : u.rotulo)), 'O número de série do volume é ' + serie(u.id), caminhoTxt(ctx, st, d.un, d.dir).replace(/\\$/, '') + (d.dir ? '' : '\\').replace(/\\\\$/, '\\')];
        const antes = out.length; listarArvore(P, d.un, d.dir, sw('/F'), '', out, sw('/A')); if (out.length === antes) out.push('Não existem subpastas'); return { linhas: out, paginar: true };
      }
      case 'pushd': { st.pilha.push({ un: st.un, dir: st.dir }); if (pos[0]) { const rr = execWin(ctx, st, 'cd /d ' + pos.join(' '), args('cd /d ' + pos.join(' ')), 'cd', ['/d'].concat(pos), null, L); if (rr.linhas.length) st.pilha.pop(); return rr; } return L([]); }
      case 'popd': { const p = st.pilha.pop(); if (p) { st.un = p.un; st.dir = p.dir; } return L([]); }
      case 'echo': {
        const t = linha.replace(/^\s*echo/i, ''); if (/^\.\s*$/.test(t) || /^[.(]/.test(t)) return L(t.slice(1)); const tt = t.trim();
        if (!tt) return L('ECHO ' + (st.ecoOff ? 'está desativado.' : 'está ativado.')); if (/^off$/i.test(tt)) { st.ecoOff = true; return L([]); } if (/^on$/i.test(tt)) { st.ecoOff = false; return L([]); }
        return L(tt.replace(/%(\w+)%/g, (m, v) => (st.env[v.toUpperCase()] != null ? st.env[v.toUpperCase()] : m)));
      }
      case 'title': st.titulo = linha.replace(/^\s*title\s*/i, ''); return { linhas: [], titulo: st.titulo };
      case 'color': { const v = (r[0] || '07').toLowerCase(); if (!/^[0-9a-f]{2}$/.test(v) || v[0] === v[1]) return L(v[0] === v[1] ? '' : DET_WIN.COLOR.split('\n')); st.cor = v; return { linhas: [], cor: v }; }
      case 'prompt': st.env.PROMPT = linha.replace(/^\s*prompt\s*/i, '') || '$P$G'; return L([]);
      case 'set': {
        const t = linha.replace(/^\s*set\s*/i, ''); if (!t) return L(Object.keys(st.env).sort().map((k) => k + '=' + st.env[k]));
        const i = t.indexOf('='); if (i < 0) { const l = Object.keys(st.env).filter((k) => k.toUpperCase().startsWith(t.toUpperCase())); return L(l.length ? l.map((k) => k + '=' + st.env[k]) : 'Variável de ambiente ' + t + ' não definida'); }
        const k = t.slice(0, i).trim().toUpperCase(), v = t.slice(i + 1); if (v === '') delete st.env[k]; else st.env[k] = v; return L([]);
      }
      case 'path': if (!r.length) return L('PATH=' + st.env.PATH); st.env.PATH = linha.replace(/^\s*path\s*=?\s*/i, '').replace(/^;$/, ''); return L([]);
      case 'date': { const d = new Date(); return L(sw('/T') ? fmtData(d) : ['A data atual é: ' + ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ' ' + fmtData(d), '(No Vitral OS simulado a data acompanha o relógio do computador real.)']); }
      case 'time': { const d = new Date(); return L(sw('/T') ? fmtHora(d) : 'A hora atual é: ' + fmtHora(d) + ':' + dd(d.getSeconds()) + ',' + dd(Math.floor(d.getMilliseconds() / 10))); }
      case 'ver': return L(['', 'Vitral OS [versão 11.0.2610] (sistema simulado)']);
      case 'vol': { const u = pos[0] ? P.unidades(ctx.PC).find((x) => x.letra.toUpperCase() === pos[0].toUpperCase()) : unidade(ctx, st); if (!u) return L('O sistema não pode encontrar a unidade especificada.'); return L([' O volume na unidade ' + u.letra.replace(':', '') + ' é ' + (st.rotulos[u.id] || (u.id === ctx.PC ? 'Sistema' : u.rotulo)), ' O Número de Série do Volume é ' + serie(u.id)]); }
      case 'label': { const u = unidade(ctx, st); st.rotulos[u.id] = pos.filter((x) => !/^[a-z]:$/i.test(x)).join(' ') || ''; return L([]); }
      case 'chcp': return L('Página de código ativa: ' + (r[0] && /^\d+$/.test(r[0]) ? (st.cp = r[0]) : (st.cp || 850)));
      case 'pause': return { linhas: [], pausa: true };
      case 'rem': return L([]);
      case 'attrib': { const d = pos[0] ? resolverArq(ctx, st, pos[0]) : null; const lista = d && !d.erro ? conteudo(P, d.un, d.dir).arqs.filter((x) => curinga(d.nome).test(x.nome)) : conteudo(P, st.un, st.dir).arqs; if (!lista.length) return L('Arquivo não encontrado - ' + (pos[0] || '*')); return L(lista.map((x) => 'A          ' + caminhoTxt(ctx, st, d && !d.erro ? d.un : st.un, x.caminho))); }
      case 'assoc': { const A = { '.txt': 'txtfile', '.doc': 'Vitral.Documento', '.planilha': 'Vitral.Planilha', '.csv': 'Vitral.Planilha.CSV', '.html': 'htmlfile', '.htm': 'htmlfile', '.bat': 'batfile', '.mp3': 'Vitral.Midia', '.png': 'pngfile' }; if (pos[0] && A[pos[0].toLowerCase()]) return L(pos[0] + '=' + A[pos[0].toLowerCase()]); if (pos[0]) return L('Associação de arquivo não encontrada para a extensão ' + pos[0]); return L(Object.keys(A).map((k) => k + '=' + A[k])); }
      case 'ftype': return L(['txtfile=%SystemRoot%\\system32\\ANOTADOR.EXE %1', 'htmlfile="C:\\Program Files\\Navegador\\navegador.exe" -- "%1"', 'Vitral.Documento="C:\\Program Files\\Escritorio\\documentos.exe" "%1"', 'Vitral.Planilha="C:\\Program Files\\Escritorio\\planilhas.exe" "%1"']);
      case 'find': case 'findstr': {
        const opI = r.some((x) => /^\/I$/i.test(x)), opV = r.some((x) => /^\/V$/i.test(x)), opC = r.some((x) => /^\/C$/i.test(x)), opN = r.some((x) => /^\/N$/i.test(x)); const ps = pos.slice(); const padrao = ps.shift(); if (padrao == null) return L(cmd === 'find' ? 'FIND: formato de parâmetro incorreto' : 'FINDSTR: argumento ausente após /C.');
        const testa = (l) => { const ok = opI ? l.toLowerCase().includes(padrao.toLowerCase()) : l.includes(padrao); return opV ? !ok : ok; };
        const filtra = (linhas, cab) => { const out = []; let n = 0; linhas.forEach((l, i) => { if (testa(l)) { n++; if (!opC) out.push((opN ? '[' + (i + 1) + ']' : '') + l); } }); if (cab != null) return ['', '---------- ' + cab.toUpperCase() + (opC ? ': ' + n : '')].concat(out); return opC ? [String(n)] : out; };
        if (!ps.length) return L(entrada ? filtra(entrada) : []);
        const out = []; ps.forEach((nm) => { const f = resolverArq(ctx, st, nm); const x = f.erro ? null : arquivo(P, f.un, juntar(f.dir, f.nome)); if (!x) { out.push('Arquivo não encontrado - ' + nm.toUpperCase()); return; } out.push(...filtra(String(x.texto).replace(/\r/g, '').split('\n'), cmd === 'find' ? nm : null).map((l) => (cmd === 'findstr' && ps.length > 1 ? nm + ':' : '') + l)); });
        return L(out);
      }
      case 'sort': { let ls = entrada || []; if (pos[0]) { const f = resolverArq(ctx, st, pos[0]); const x = f.erro ? null : arquivo(P, f.un, juntar(f.dir, f.nome)); if (!x) return L('O sistema não pode encontrar o arquivo especificado.'); ls = String(x.texto).replace(/\r/g, '').split('\n'); } ls = ls.slice().sort((x, y) => x.localeCompare(y, 'pt', { sensitivity: 'base' })); if (sw('/R')) ls.reverse(); return L(ls); }
      case 'fc': case 'comp': {
        if (pos.length < 2) return L('FC: número de nomes de arquivo inválido'); const ab = pos.slice(0, 2).map((nm) => { const f = resolverArq(ctx, st, nm); return f.erro ? null : arquivo(P, f.un, juntar(f.dir, f.nome)); }); if (!ab[0] || !ab[1]) return L('FC: não é possível abrir ' + (ab[0] ? pos[1] : pos[0]) + ' - O arquivo ou pasta não existe');
        const [x, y] = ab.map((f) => String(f.texto).replace(/\r/g, '').split('\n')), out = ['Comparando os arquivos ' + pos[0].toUpperCase() + ' e ' + pos[1].toUpperCase()]; const ign = r.some((z) => /^\/C$/i.test(z)); const eq = (p, q) => (ign ? String(p).toLowerCase() === String(q).toLowerCase() : p === q);
        let dif = 0; for (let i = 0; i < Math.max(x.length, y.length); i++) if (!eq(x[i], y[i])) { dif++; out.push('***** ' + pos[0].toUpperCase(), (x[i] != null ? x[i] : ''), '***** ' + pos[1].toUpperCase(), (y[i] != null ? y[i] : ''), '*****', ''); }
        if (!dif) out.push('FC: nenhuma diferença encontrada'); return L(out);
      }
      case 'systeminfo': { const inf = (P.info && P.info(ctx.PC)) || {}, e = (P.rede && P.rede(ctx.PC)) || {}; return { linhas: ['', 'Nome do host:                              ' + host(ctx).toUpperCase(), 'Nome do sistema operacional:               Vitral OS 11 Pro (simulado)', 'Versão do sistema operacional:             11.0.2610 N/A compilação 2610', 'Fabricante do sistema operacional:         Vitral', 'Proprietário registrado:                   usuario', 'Data da instalação original:               01/12/2026, 08:00:00', 'Tempo de Inicialização do Sistema:         ' + fmtData(new Date(inf.iniciadoEm || Date.now())) + ', ' + fmtHora(new Date(inf.iniciadoEm || Date.now())), 'Modelo do sistema:                         ' + (inf.nome || 'PC'), 'Processador(es):                           ' + (inf.cpu || 'Processador'), 'Placa-mãe:                                 ' + (inf.placaMae || '—'), 'Memória:                                   ' + ((inf.ram || []).join(' + ') || '—'), 'Discos:                                    ' + ((inf.discos || []).join(', ') || '—'), 'Vídeo:                                     ' + (inf.gpu || '—'), 'Local de entrada:                          pt-br;Português (Brasil)', 'Fuso horário:                              (UTC-03:00) Brasília', 'Placa(s) de Rede:                          1 NIC(s) instalado(s).', '                                           [01]: Ethernet', '                                                 Nome da conexão: Ethernet', '                                                 DHCP ativado:    ' + (e.modo === 'dhcp' ? 'Sim' : 'Não'), '                                                 Endereço(s) IP', '                                                 [01]: ' + (e.ip || '—')], paginar: true }; }
      case 'tasklist': { const ps = tarefas(ctx); return { linhas: ['', 'Nome da imagem                 PID Nome da sessão       Sessão#  Uso de memória', '========================= ======== ================ =========== ==============='].concat(ps.map((p) => p.img.padEnd(25) + String(p.pid).padStart(9) + ' ' + p.ses.padEnd(16) + String(p.ses === 'Services' ? 0 : 1).padStart(12) + (milhar(p.mem) + ' K').padStart(16))), paginar: true }; }
      case 'taskkill': {
        const ps = tarefas(ctx), im = (r[r.findIndex((x) => /^\/IM$/i.test(x)) + 1] || '').toLowerCase(), pid = +(r[r.findIndex((x) => /^\/PID$/i.test(x)) + 1] || 0);
        const alvo = ps.filter((p) => (im && p.img.toLowerCase() === im) || (pid && p.pid === pid)); if (!alvo.length) return L('ERRO: o processo "' + (im || pid) + '" não foi encontrado.');
        const out = []; alvo.forEach((p) => { if (!p.j) { out.push('ERRO: o processo "' + p.img + '" com PID ' + p.pid + ' não pôde ser finalizado.', 'Motivo: este é um processo crítico do sistema.'); return; } try { p.j.el.querySelector('.x').click(); } catch (e) { /* ignora */ } out.push('ÊXITO: o processo "' + p.img + '" com PID ' + p.pid + ' foi finalizado.'); });
        return L(out);
      }
      case 'shutdown': {
        if (sw('/A')) { clearTimeout(st.tDesl); st.tDesl = null; return L('O logoff foi cancelado.'); } const t = +(r[r.findIndex((x) => /^\/T$/i.test(x)) + 1] || 30); const k = sw('/R') ? 'r' : sw('/L') ? 'l' : sw('/S') ? 's' : null;
        if (!k) return L(DET_WIN.SHUTDOWN.split('\n')); if (k === 'l') { setTimeout(() => P.sair && P.sair(), 600); return L([]); }
        clearTimeout(st.tDesl); st.tDesl = setTimeout(() => { if (k === 'r' && sw('/FW') && window.BiosPC377) BiosPC377.entrar(ctx.PC); else if (k === 'r') P.reiniciar(ctx.PC); else P.desligar(ctx.PC); }, Math.min(60, Math.max(0, t)) * 1000);
        if (ctx.aviso) ctx.aviso('O Vitral OS será ' + (k === 'r' ? 'reiniciado' : 'desligado') + ' em ' + Math.min(60, Math.max(0, t)) + ' segundo(s). (shutdown /a cancela)'); return L([]);
      }
      case 'start': { const alvo = pos.filter((x) => !/^"/.test(x)).join(' ').toLowerCase(); const MAPA = { notepad: 'bloco', 'notepad.exe': 'bloco', explorer: 'computador', 'explorer.exe': 'computador', chrome: 'navegador', msedge: 'navegador', calc: 'calculadora', cmd: 'terminal', 'cmd.exe': 'terminal' }; if (!alvo || alvo === 'cmd') { ctx.abrirApp('terminal'); return L([]); } if (MAPA[alvo] && ctx.APPS[MAPA[alvo]]) { ctx.abrirApp(MAPA[alvo]); return L([]); } const f = resolverArq(ctx, st, alvo); if (!f.erro && arquivo(P, f.un, juntar(f.dir, f.nome)) && window.OSArquivos) { OSArquivos.abrirArquivo(ctx, f.un, juntar(f.dir, f.nome)); return L([]); } return L('O Vitral OS não pode encontrar \'' + alvo + '\'. Verifique se o nome foi digitado corretamente e tente novamente.'); }
      case 'print': { const f = pos[0] ? resolverArq(ctx, st, pos[0]) : null; const x = f && !f.erro ? arquivo(P, f.un, juntar(f.dir, f.nome)) : null; if (!x) return window.TerminalEngine ? TerminalEngine.executar(ctx.PC, linha, 'win') : L('Não foi possível imprimir.'); const rr = P.imprimir(ctx.PC, null, f.nome, x.texto); return L(rr.ok ? caminhoTxt(ctx, st, f.un, juntar(f.dir, f.nome)) + ' está sendo impresso em ' + rr.impressora : rr.motivo); }
      case 'cmd': return L(['Vitral OS [versão 11.0.2610]', '(c) Vitral. Sistema simulado. Todos os direitos reservados.']);
      case 'doskey': if (sw('/HISTORY')) return L(st.hist.slice()); return L([]);
      case 'chkdsk': return { linhas: ['O tipo do sistema de arquivos é NTFS.', 'O rótulo do volume é Sistema.', '', 'AVISO! O parâmetro /F não foi especificado.', 'Executando CHKDSK no modo somente leitura.', '', 'Estágio 1: examinando a estrutura básica do sistema de arquivos...', 'Estágio 2: examinando a vinculação de nomes de arquivos...', 'Estágio 3: examinando descritores de segurança...', '', 'O Vitral OS examinou o sistema de arquivos e não encontrou problemas.', 'Nenhuma outra ação é necessária.'], atraso: 160 };
      case 'driverquery': return { linhas: ['Nome do módulo  Nome de exibição           Tipo de driver  Data do vínculo', '=============== ========================== =============== ===================', 'ACPI            Driver ACPI                Kernel', 'disk            Driver de disco            Kernel', 'e1i68x64        Placa de rede Ethernet     Kernel', 'HidUsb          Driver de entrada USB      Kernel', 'kbdhid          Driver de teclado HID      Kernel', 'mouhid          Driver de mouse HID        Kernel', 'usbstor         Armazenamento USB          Kernel'], paginar: true };
      case 'wmic': return L(r.length ? (/cpu/i.test(r[0]) ? ['Name', ((P.info && P.info(ctx.PC)) || {}).cpu || 'Processador'] : /os/i.test(r[0]) ? ['Caption', 'Vitral OS 11 Pro (simulado)'] : /diskdrive/i.test(r[0]) ? ['Model'].concat(((P.info && P.info(ctx.PC)) || {}).discos || ['Disco']) : ['Classe de alias inválida.']) : ['wmic:root\\cli>', '(No Vitral OS simulado: wmic cpu, wmic os, wmic diskdrive.)']);
      case 'mode': return L(['', 'Status do dispositivo CON:', '-----------------------------', '    Linhas:          ' + (st.linhas || 25), '    Colunas:         ' + (st.colunas || 80), '    Taxa de teclado: 31', '    Atraso teclado:  1', '    Página de código:' + String(st.cp || 850).padStart(6)]);
      case 'subst': return L([]);
      case 'verify': return L('VERIFY está ' + (r[0] ? (st.verify = /on/i.test(r[0])) ? 'ativado.' : 'desativado.' : st.verify ? 'ativado.' : 'desativado.'));
      case 'break': return L('BREAK está ' + (st.brk ? 'ativado' : 'desativado'));
      case 'format': case 'convert': case 'diskpart': case 'bcdedit': case 'recover': case 'fsutil': case 'compact': case 'chkntfs': case 'icacls': case 'cacls': case 'mklink': case 'openfiles': case 'sc': case 'schtasks': case 'gpresult': case 'graftabl': case 'robocopy': case 'replace':
        return L(['Acesso negado.', '(No Vitral OS simulado ' + C(cmd) + ' não altera o sistema. Digite ' + C(cmd) + ' /? para a ajuda.)']);
      case 'call': case 'for': case 'goto': case 'if': case 'shift': case 'setlocal': case 'endlocal':
        return L(C(cmd) + ' só tem efeito dentro de programas em lotes (.bat). Digite ' + C(cmd) + ' /? para a ajuda.');
      default: break;
    }
    return null;
  }

  function execUnix(ctx, st, linha, a, cmd, r, entrada, L) {
    const P = ctx.P, mac = st.so === 'mac', op = (ch) => r.some((x) => /^-[a-zA-Z]+$/.test(x) && x.includes(ch)), pos = r.filter((x) => !/^-/.test(x)), sh = mac ? 'zsh' : 'bash';
    const naoAchou = (nm) => (mac ? cmd + ': ' + nm + ': No such file or directory' : cmd + ": não foi possível acessar '" + nm + "': Arquivo ou diretório inexistente");
    const lerArq = (nm) => { const f = resolverArq(ctx, st, nm); return f.erro ? null : arquivo(P, f.un, juntar(f.dir, f.nome)); };
    switch (cmd) {
      case 'clear': return { linhas: [], limpar: true };
      case 'exit': case 'logout': return { linhas: [], sair: true };
      case 'help': if (mac) return L(['zsh: help: o zsh não tem o comando help — use "man zsh" ou "man <comando>".', 'Comandos do Pomar OS simulado: ls, cd, pwd, cat, less, head, tail, mkdir, rmdir, rm, cp, mv, touch,', 'tree, grep, wc, sort, find, echo, whoami, date, cal, uname, sw_vers, uptime, ps, df, open, say,', 'ping, ifconfig, hostname, sudo, shutdown, reboot, history, clear, man, exit.']); if (r[0]) { const u = usoUnix(r[0]); return L(u || 'bash: help: nenhum tópico de ajuda corresponde a `' + r[0] + "'.  Tente `help help' ou `man -k " + r[0] + "' ou `info " + r[0] + "'."); } return { linhas: BASH_HELP.split('\n'), paginar: true };
      case 'man': { if (!r[0]) return L(mac ? 'Qual página de manual você quer?\nPor exemplo, tente "man man".' : 'Qual página de manual você deseja?\nPor exemplo, tente "man man".'); const nm = r[r.length - 1], pg = paginaMan(nm, mac) || (nm === 'zsh' || nm === 'bash' ? BASH_HELP.split('\n') : null); if (!pg) return L(mac ? 'No manual entry for ' + nm : 'Nenhuma entrada de manual para ' + nm); return { linhas: pg, pager: true, titulo: 'Manual page ' + nm + '(' + ((MAN[nm] || ['X(1)'])[0].match(/\((\w+)\)/) || [0, '1'])[1] + ')' }; }
      case 'pwd': return L(absUnix(ctx, st, st.un, st.dir));
      case 'cd': { const alvo = r.join(' '); const d = resolver(ctx, st, alvo); if (d.erro) return L(sh + ': cd: ' + alvo + ': ' + (mac ? 'no such file or directory' : d.erro)); if (d.raizSis) { const ant = { un: st.un, dir: st.dir }; st.ant = ant; st.un = ctx.PC; st.dir = ''; return L(alvo === '-' ? [absUnix(ctx, st, st.un, st.dir)] : ['(' + alvo + ' no simulador: a pasta pessoal ~ é o disco do PC; pendrives em /media/<letra>)']); } if (!ehPasta(P, d.un, d.dir)) return L(sh + ': cd: ' + alvo + ': ' + (arquivo(P, d.un, d.dir) ? (mac ? 'not a directory' : 'Não é um diretório') : (mac ? 'no such file or directory' : 'Arquivo ou diretório inexistente'))); st.ant = { un: st.un, dir: st.dir }; st.un = d.un; st.dir = d.dir; return L(alvo === '-' ? [absUnix(ctx, st, st.un, st.dir)] : []); }
      case 'ls': case 'dir': {
        const longo = op('l'), todos = op('a'), um = op('1'), rec = op('R'), hum = op('h'), alvos = pos.length ? pos : ['.'], out = [];
        const fmtL = (nome, tam, d, pasta) => (pasta ? 'drwxr-xr-x 2' : '-rw-r--r-- 1') + (st.so === 'mac' ? '  usuario  staff ' : ' usuario usuario ') + (hum ? tamFmt(tam) : String(tam)).padStart(hum ? 5 : 8) + ' ' + MES[d.getMonth()] + ' ' + String(d.getDate()).padStart(2) + ' ' + fmtHora(d) + ' ' + nome;
        const lista = (un, dir, cab) => { const c = conteudo(P, un, dir); if (cab) out.push(cab + ':'); const itens = (todos ? ['.', '..'] : []).map((n) => ({ n, p: true })).concat(c.pastas.map((n) => ({ n, p: true })), c.arqs.map((x) => ({ n: x.nome, t: x.tam, cam: x.caminho }))).sort((x, y) => x.n.localeCompare(y.n, 'pt')); if (longo) { out.push('total ' + Math.ceil(c.arqs.reduce((s, x) => s + x.tam, 0) / 1024) * 4); itens.forEach((it) => out.push(fmtL(it.p ? '\u0001' + it.n + '\u0002' : it.n, it.p ? 4096 : it.t, dataDe(un, it.cam || juntar(dir, it.n)), it.p))); } else if (um) itens.forEach((it) => out.push(it.p ? '\u0001' + it.n + '\u0002' : it.n)); else { const w = Math.max(8, ...itens.map((x) => x.n.length + 2)); const por = Math.max(1, Math.floor(78 / w)); for (let i = 0; i < itens.length; i += por) out.push(itens.slice(i, i + por).map((it) => (it.p ? '\u0001' + it.n + '\u0002' : it.n) + ' '.repeat(Math.max(1, w - it.n.length))).join('').trimEnd()); } if (rec) c.pastas.forEach((p) => { out.push(''); lista(un, juntar(dir, p), caminhoTxt(ctx, st, un, juntar(dir, p)).replace(/^~/, '.')); }); };
        alvos.forEach((al, i) => { const d = resolver(ctx, st, al); if (d.erro) { out.push(naoAchou(al)); return; } if (!ehPasta(P, d.un, d.dir)) { const x = arquivo(P, d.un, d.dir); if (x) out.push(longo ? fmtL(al, x.tam, dataDe(d.un, x.nome)) : al); else out.push(naoAchou(al)); return; } lista(d.un, d.dir, alvos.length > 1 ? al : ''); if (i < alvos.length - 1) out.push(''); });
        return { linhas: out, cores: true };
      }
      case 'cat': case 'less': case 'more': case 'head': case 'tail': {
        const n = +(r[r.indexOf('-n') + 1] || (r.find((x) => /^-\d+$/.test(x)) || '-10').slice(1)) || 10, arqs = pos.filter((x) => !(r[r.indexOf(x) - 1] === '-n'));
        let ls = []; if (!arqs.length) { if (!entrada) return L(cmd === 'cat' ? [] : 'Missing filename ("less --help" for help)'); ls = entrada; } else for (const nm of arqs) { const x = lerArq(nm); if (!x) { if (ehPasta(P, (resolver(ctx, st, nm).un), resolver(ctx, st, nm).dir)) return L(cmd + ': ' + nm + ': ' + (mac ? 'Is a directory' : 'É um diretório')); return L(cmd + ': ' + nm + ': ' + (mac ? 'No such file or directory' : 'Arquivo ou diretório inexistente')); } ls = ls.concat(String(x.texto).replace(/\r/g, '').split('\n')); }
        if (cmd === 'head') return L(ls.slice(0, n)); if (cmd === 'tail') return L(ls.slice(-n));
        if (cmd === 'cat') return L(op('n') ? ls.map((l, i) => String(i + 1).padStart(6) + '  ' + l) : ls);
        return { linhas: ls, pager: true, titulo: arqs[0] || '' };
      }
      case 'mkdir': { const out = []; pos.forEach((nm) => { const d = resolver(ctx, st, nm); if (d.erro) { out.push(naoAchou(nm)); return; } if (ehPasta(P, d.un, d.dir) && d.dir) { if (!op('p')) out.push("mkdir: não foi possível criar o diretório '" + nm + "': Arquivo existe"); return; } const pai = d.dir.split('/').slice(0, -1).join('/'); if (pai && !ehPasta(P, d.un, pai) && !op('p')) { out.push("mkdir: não foi possível criar o diretório '" + nm + "': Arquivo ou diretório inexistente"); return; } P.novaPasta(d.un, d.dir); tocar(d.un, d.dir); }); return L(pos.length ? out : 'mkdir: falta operando\nTente "mkdir --help" para mais informações.'); }
      case 'rmdir': { const out = []; pos.forEach((nm) => { const d = resolver(ctx, st, nm); if (d.erro || !d.dir || !ehPasta(P, d.un, d.dir)) { out.push("rmdir: falhou em remover '" + nm + "': Arquivo ou diretório inexistente"); return; } const c = conteudo(P, d.un, d.dir); if (c.pastas.length || c.arqs.length) { out.push("rmdir: falhou em remover '" + nm + "': Diretório não vazio"); return; } P.apagarArquivo(d.un, d.dir); }); return L(out); }
      case 'rm': { const out = []; pos.forEach((nm) => { const f = resolverArq(ctx, st, nm); if (f.erro) { if (!op('f')) out.push("rm: não foi possível remover '" + nm + "': Arquivo ou diretório inexistente"); return; } const re = curinga(f.nome), cam = juntar(f.dir, f.nome); if (ehPasta(P, f.un, cam) && !/[*?]/.test(f.nome)) { if (!op('r') && !op('R')) { out.push("rm: não foi possível remover '" + nm + "': É um diretório"); return; } P.apagarArquivo(f.un, cam); return; } const alvos = conteudo(P, f.un, f.dir).arqs.filter((x) => (/[*?]/.test(f.nome) ? re.test(x.nome) : x.nome === f.nome)); if (!alvos.length && !op('f')) out.push("rm: não foi possível remover '" + nm + "': Arquivo ou diretório inexistente"); alvos.forEach((x) => P.apagarArquivo(f.un, x.caminho)); }); return L(out); }
      case 'cp': case 'mv': {
        if (pos.length < 2) return L(cmd + ': falta o operando arquivo\nTente "' + cmd + ' --help" para mais informações.'); const destA = pos[pos.length - 1], d = resolver(ctx, st, destA); if (d.erro) return L(naoAchou(destA)); const destPasta = ehPasta(P, d.un, d.dir) && !arquivo(P, d.un, d.dir); const out = [];
        pos.slice(0, -1).forEach((nm) => { const f = resolverArq(ctx, st, nm); if (f.erro) { out.push(naoAchou(nm)); return; } const cam = juntar(f.dir, f.nome); if (ehPasta(P, f.un, cam)) { if (cmd === 'cp' && !op('r') && !op('R')) { out.push("cp: -r não especificado; omitindo diretório '" + nm + "'"); return; } copiarArvore(P, f.un, cam, d.un, destPasta ? juntar(d.dir, f.nome) : d.dir, cmd === 'mv'); return; } const x = arquivo(P, f.un, cam); if (!x) { out.push(cmd + ": não foi possível obter estado de '" + nm + "': Arquivo ou diretório inexistente"); return; } const novo = destPasta ? juntar(d.dir, f.nome) : d.dir; if (novo === cam && d.un === f.un) { out.push(cmd + ": '" + nm + "' e '" + destA + "' são o mesmo arquivo"); return; } P.salvarArquivo(d.un, novo, x.texto); if (cmd === 'mv') P.apagarArquivo(f.un, cam); });
        return L(out);
      }
      case 'touch': { pos.forEach((nm) => { const f = resolverArq(ctx, st, nm); if (f.erro) return; const cam = juntar(f.dir, f.nome), x = arquivo(P, f.un, cam); if (x) tocar(f.un, cam); else P.salvarArquivo(f.un, cam, ''); }); return L(pos.length ? [] : 'touch: falta o operando arquivo'); }
      case 'tree': { const d = pos[0] ? resolver(ctx, st, pos[0]) : { un: st.un, dir: st.dir }; if (d.erro || !ehPasta(P, d.un, d.dir)) return L((pos[0] || '.') + ' [error opening dir]'); const out = [pos[0] || '.']; let nd = 0, na = 0; const rec = (dir, pre) => { const c = conteudo(P, d.un, dir), its = c.pastas.map((p) => ({ p })).concat(op('d') ? [] : c.arqs.map((x) => ({ a: x.nome }))); its.forEach((it, i) => { const ult = i === its.length - 1; out.push(pre + (ult ? '└── ' : '├── ') + (it.p ? '\u0001' + it.p + '\u0002' : it.a)); if (it.p) { nd++; rec(juntar(dir, it.p), pre + (ult ? '    ' : '│   ')); } else na++; }); }; rec(d.dir, ''); out.push('', nd + ' director' + (nd === 1 ? 'y' : 'ies') + (op('d') ? '' : ', ' + na + ' file' + (na === 1 ? '' : 's'))); return { linhas: out, cores: true }; }
      case 'grep': {
        const ps = pos.slice(), padrao = ps.shift(); if (padrao == null) return L('Uso: grep [OPÇÃO]... PADRÕES [ARQUIVO]...\nTente "grep --help" para mais informações.'); let re; try { re = new RegExp(padrao, op('i') ? 'i' : ''); } catch (e) { re = new RegExp(padrao.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), op('i') ? 'i' : ''); }
        const filtra = (ls, pref) => { const out = []; let n = 0; ls.forEach((l, i) => { const ok = re.test(l) !== op('v'); if (ok) { n++; if (!op('c')) out.push((pref || '') + (op('n') ? (i + 1) + ':' : '') + l); } }); return op('c') ? [(pref || '') + n] : out; };
        if (!ps.length) return L(entrada ? filtra(entrada) : []); const out = []; ps.forEach((nm) => { const x = lerArq(nm); if (!x) { out.push('grep: ' + nm + ': Arquivo ou diretório inexistente'); return; } out.push(...filtra(String(x.texto).replace(/\r/g, '').split('\n'), ps.length > 1 ? nm + ':' : '')); }); return L(out);
      }
      case 'wc': { const conta = (ls, nm) => { const t = ls.join('\n'); const l = ls.length, w = (t.match(/\S+/g) || []).length, c = new Blob([t]).size; const v = op('l') ? [l] : op('w') ? [w] : op('c') ? [c] : [l, w, c]; return v.map((x) => String(x).padStart(op('l') || op('w') || op('c') ? 1 : 7)).join(' ') + (nm ? ' ' + nm : ''); }; if (!pos.length) return L(entrada ? conta(entrada) : ''); return L(pos.map((nm) => { const x = lerArq(nm); return x ? conta(String(x.texto).replace(/\r/g, '').split('\n'), nm) : 'wc: ' + nm + ': Arquivo ou diretório inexistente'; })); }
      case 'sort': { let ls = entrada || []; if (pos[0]) { const x = lerArq(pos[0]); if (!x) return L('sort: não foi possível ler: ' + pos[0] + ': Arquivo ou diretório inexistente'); ls = String(x.texto).replace(/\r/g, '').split('\n'); } ls = ls.slice().sort((x, y) => x.localeCompare(y, 'pt')); if (op('r')) ls.reverse(); return L(ls); }
      case 'find': { const ini = pos[0] && !/^-/.test(r[0]) ? pos[0] : '.', nmI = r.indexOf('-name'), tpI = r.indexOf('-type'), re = nmI >= 0 ? curinga(r[nmI + 1] || '*') : null, tp = tpI >= 0 ? r[tpI + 1] : null; const d = resolver(ctx, st, ini === '.' ? '' : ini); if (d.erro || !ehPasta(P, d.un, d.dir)) return L("find: '" + ini + "': Arquivo ou diretório inexistente"); const out = []; const rec = (dir, rel) => { if ((!tp || tp === 'd') && (!re || re.test(rel.split('/').pop()))) out.push(rel); const c = conteudo(P, d.un, dir); c.arqs.forEach((x) => { if ((!tp || tp === 'f') && (!re || re.test(x.nome))) out.push(rel + '/' + x.nome); }); c.pastas.forEach((p) => rec(juntar(dir, p), rel + '/' + p)); }; rec(d.dir, ini); return { linhas: out, paginar: true }; }
      case 'echo': { const t = linha.replace(/^\s*echo\s?/, ''); return L(args(t).join(' ').replace(/\$(\w+)/g, (m, v) => (st.env[v] != null ? st.env[v] : ''))); }
      case 'whoami': return L('usuario');
      case 'id': return L(mac ? 'uid=501(usuario) gid=20(staff) groups=20(staff),12(everyone),80(admin)' : 'uid=1000(usuario) gid=1000(usuario) grupos=1000(usuario),4(adm),24(cdrom),27(sudo),46(plugdev)');
      case 'date': { const d = new Date(); return L(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ' ' + String(d.getDate()).padStart(2) + ' ' + MES[d.getMonth()] + ' ' + d.getFullYear() + ' ' + fmtHora(d) + ':' + dd(d.getSeconds()) + ' -03'); }
      case 'cal': { const d = new Date(), y = d.getFullYear(), m = d.getMonth(), nomes = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], t = nomes[m] + ' ' + y, out = [' '.repeat(Math.floor((20 - t.length) / 2)) + t, 'Do Se Te Qu Qu Se Sá']; let l = '   '.repeat(new Date(y, m, 1).getDay()); const n = new Date(y, m + 1, 0).getDate(); for (let i = 1; i <= n; i++) { l += String(i).padStart(2) + ' '; if ((new Date(y, m, i).getDay()) === 6) { out.push(l.trimEnd()); l = ''; } } if (l) out.push(l.trimEnd()); return L(out); }
      case 'uname': return L(op('a') ? (mac ? 'Darwin ' + host(ctx) + ' 24.1.0 Darwin Kernel Version 24.1.0 (Pomar OS simulado) x86_64' : 'Linux ' + host(ctx).toLowerCase() + ' 6.10.0-sim #1 SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux') : (mac ? 'Darwin' : 'Linux'));
      case 'sw_vers': return L(['ProductName:\t\tPomar OS', 'ProductVersion:\t\t15.1', 'BuildVersion:\t\t24B83 (simulado)']);
      case 'uptime': { const inf = (P.info && P.info(ctx.PC)) || {}, min = Math.max(1, Math.round((Date.now() - (inf.iniciadoEm || Date.now() - 60000)) / 60000)); return L(' ' + fmtHora(new Date()) + ':' + dd(new Date().getSeconds()) + ' up ' + (min < 60 ? min + ' min' : Math.floor(min / 60) + ':' + dd(min % 60)) + ',  1 user,  load average: 0,08, 0,12, 0,10'); }
      case 'free': return L(['               total        usada        livre    compart.  buff/cache   disponível', 'Mem.:           15Gi        2,1Gi         11Gi       312Mi        2,4Gi         13Gi', 'Swap:          2,0Gi           0B        2,0Gi']);
      case 'ps': { const ps = tarefas(ctx); return L(op('a') || /aux/.test(r.join('')) ? ['USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND'].concat(ps.map((p) => (p.ses === 'Services' ? 'root' : 'usuario').padEnd(10) + String(p.pid).padStart(6) + '  0.0  0.' + (p.pid % 9) + ' ' + String(p.mem * 4).padStart(6) + ' ' + String(p.mem).padStart(5) + ' ?        Ss   ' + fmtHora(new Date()) + '   0:00 ' + p.unix)) : ['    PID TTY          TIME CMD', String(4000 + (st.hist.length % 50)).padStart(7) + ' pts/0    00:00:00 ' + sh, String(4100 + st.hist.length).padStart(7) + ' pts/0    00:00:00 ps']); }
      case 'history': if (op('c')) { st.hist.length = 0; return L([]); } return L(st.hist.map((h, i) => String(i + 1).padStart(5) + '  ' + h));
      case 'sudo': { if (!r.length) return L('uso: sudo -h | -K | -k | -V\nuso: sudo [-AbEHknPS] comando'); const sub = linha.replace(/^\s*sudo\s+/, ''); const rr = exec(ctx, st, sub, entrada); if (rr) return rr; return null; }
      case 'systemctl': if (r[0] === 'reboot' && window.BiosPC377 && r.includes('--firmware-setup')) { setTimeout(() => BiosPC377.entrar(ctx.PC), 900); return L([]); }   /* [377ª] reinicia e abre a BIOS */
        if (r[0] === 'reboot' || r[0] === 'poweroff') return exec(ctx, st, r[0], entrada); return L(['systemctl: use reboot, poweroff ou reboot --firmware-setup (abre a BIOS).']);
      case 'shutdown': case 'poweroff': case 'reboot': case 'halt': {
        const reinicia = cmd === 'reboot' || op('r'); if (cmd === 'shutdown' && op('c')) { clearTimeout(st.tDesl); return L([]); }
        const agora = cmd !== 'shutdown' || r.includes('now') || r.includes('+0'); const ms = agora ? 1200 : 60000; clearTimeout(st.tDesl); st.tDesl = setTimeout(() => { if (reinicia) P.reiniciar(ctx.PC); else P.desligar(ctx.PC); }, ms);
        return L(agora ? [] : ['Shutdown scheduled for ' + new Date(Date.now() + 60000).toLocaleString('pt-BR') + ', use \'shutdown -c\' to cancel.']);
      }
      case 'apt': case 'apt-get': {
        if (/^(update)$/.test(r[0])) return { linhas: ['Atingido:1 http://br.archive.raizos.org/raiz noble InRelease', 'Atingido:2 http://br.archive.raizos.org/raiz noble-updates InRelease', 'Atingido:3 http://security.raizos.org/raiz noble-security InRelease', 'Lendo listas de pacotes... Pronto', 'Construindo árvore de dependências... Pronto', 'Lendo informação de estado... Pronto', 'Todos os pacotes estão atualizados.'], atraso: 260 };
        if (/^(install|remove|upgrade)$/.test(r[0])) return { linhas: ['E: Não foi possível abrir o arquivo de trava /var/lib/dpkg/lock-frontend - open (13: Permissão negada)', 'E: Não foi possível obter trava do frontend dpkg (/var/lib/dpkg/lock-frontend). Você é root?', '(No Raiz OS simulado os programas são instalados pela 🛍️ Loja.)'] };
        return L(['apt 2.7.14 (amd64)', 'Uso: apt [opções] comando', '', 'Comandos mais usados: list, search, show, install, remove, update, upgrade']);
      }
      case 'open': { const alvo = pos[0]; if (!alvo) return L('Usage: open [-a <application>] <file>'); if (alvo === '.' || ehPasta(P, resolver(ctx, st, alvo).un, resolver(ctx, st, alvo).dir)) { const d = resolver(ctx, st, alvo === '.' ? '' : alvo); ctx.abrirApp('computador', { unidade: d.un, pasta: d.dir }); return L([]); } const f = resolverArq(ctx, st, alvo); if (!f.erro && arquivo(P, f.un, juntar(f.dir, f.nome)) && window.OSArquivos) { OSArquivos.abrirArquivo(ctx, f.un, juntar(f.dir, f.nome)); return L([]); } return L('The file ' + absUnix(ctx, st, st.un, juntar(st.dir, alvo)) + ' does not exist.'); }
      case 'say': try { const u = new SpeechSynthesisUtterance(pos.join(' ')); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch (e) { /* ignora */ } return L([]);
      case 'nano': case 'vi': case 'vim': case 'gedit': case 'xdg-open': { const alvo = pos[0]; const f = alvo ? resolverArq(ctx, st, alvo) : null; if (f && !f.erro) { const cam = juntar(f.dir, f.nome), x = arquivo(P, f.un, cam); ctx.abrirJanela(ctx.APPS.bloco, { unidade: f.un, nome: cam, texto: x ? x.texto : '' }); return L(cmd === 'xdg-open' || cmd === 'gedit' ? [] : ['(' + cmd + ' aberto no 🗒️ Anotador)']); } ctx.abrirApp('bloco'); return L([]); }
      default: break;
    }
    return null;
  }
  function serie(id) { let h = 0; String(id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); const s = h.toString(16).toUpperCase().padStart(8, '0').slice(0, 8); return s.slice(0, 4) + '-' + s.slice(4); }
  function livres(u) { return Math.round(((u && u.gb) || 930) * 1073741824 * 0.93); }
  function tarefas(ctx) {
    const base = [['System', 'systemd', 4, 140], ['Registry', 'kthreadd', 120, 8820], ['smss.exe', 'rcu_gp', 412, 1060], ['csrss.exe', 'dbus-daemon', 688, 5240], ['winlogon.exe', 'gdm', 812, 7600], ['services.exe', 'NetworkManager', 860, 9120], ['explorer.exe', 'gnome-shell', 3280, 98340]];
    const L = base.map(([img, unix, pid, mem]) => ({ img, unix, pid, mem, ses: pid < 3000 ? 'Services' : 'Console' }));
    const raiz = ctx.raiz, js = raiz ? [...raiz.querySelectorAll('.jan')] : [];
    js.forEach((el, i) => { const tt = ((el.querySelector('.tt') || {}).textContent || 'app').replace(/^\S+\s+/, '').trim(); const img = tt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '') + '.exe'; L.push({ img, unix: img.replace(/\.exe$/, ''), pid: 4200 + i * 36, mem: 24000 + i * 3112, ses: 'Console', j: { el } }); });
    return L;
  }

  /** Linha completa: pipes, redirecionamento e eco. */
  function executar(ctx, st, linha) {
    st.hist.push(linha); const { partes, redir } = dividir(linha); let res = null, entrada = null;
    for (let i = 0; i < partes.length; i++) {
      const p = partes[i]; let r = exec(ctx, st, p, entrada);
      if (!r) { const a0 = (args(p)[0] || ''); r = window.TerminalEngine ? TerminalEngine.executar(ctx.PC, p, st.so) : null; if (!r || (r.linhas && r.linhas.length === 1 && /não é reconhecido|comando não encontrado/.test(r.linhas[0]))) r = { linhas: [st.win ? "'" + a0 + "' não é reconhecido como um comando interno" : (st.so === 'mac' ? 'zsh: command not found: ' + a0 : a0 + ': comando não encontrado'), ...(st.win ? ['ou externo, um programa operável ou um arquivo em lotes.'] : [])] }; }
      res = r; entrada = (r.linhas || []).map((x) => String(x).replace(/[\u0001\u0002]/g, ''));
    }
    if (redir && res) {
      const f = resolverArq(ctx, st, redir.alvo); if (f.erro) return { linhas: [f.erro] }; const cam = juntar(f.dir, f.nome), x = arquivo(ctx.P, f.un, cam), txt = entrada.join(st.win ? '\r\n' : '\n');
      const rr = ctx.P.salvarArquivo(f.un, cam, redir.ap && x ? x.texto + (x.texto && !/\n$/.test(x.texto) ? (st.win ? '\r\n' : '\n') : '') + txt : txt); return { linhas: rr.ok ? [] : [rr.motivo] };
    }
    return res;
  }

  /* ─────────────────────────── interface (janela do terminal) ─────────────────────────── */
  const CSS = `
.t363{position:relative;height:100%;display:flex;flex-direction:column}
.t363 .term{flex:1;padding:6px 8px;white-space:pre-wrap;word-break:break-all;overflow:auto;outline:none}
.t363 .term .pr{white-space:pre}
.t363 .term input{width:auto;min-width:40px;flex:1}
.t363 .lin363{display:flex;align-items:baseline}
.t363.win .term{background:#0c0c0c;color:#cccccc;font:14px Consolas,"Cascadia Mono","Lucida Console","DejaVu Sans Mono",monospace;line-height:1.2}
.t363.unix .term{background:#300a24;color:#ffffff;font:14px "Ubuntu Mono","DejaVu Sans Mono","Liberation Mono",monospace;line-height:1.25}
.t363.unix .u{color:#8ae234;font-weight:bold}.t363.unix .p{color:#729fcf;font-weight:bold}.t363.unix .dir{color:#729fcf;font-weight:bold}
.t363.mac .term{background:#ffffff;color:#000000;font:12px Menlo,Monaco,"DejaVu Sans Mono",monospace;line-height:1.3}
.t363.mac .dir{color:#2a5ea8;font-weight:bold}
.t363 .pausa{opacity:.9}
.t363 .pager{position:absolute;inset:0;display:flex;flex-direction:column;z-index:3}
.t363 .pager pre{flex:1;margin:0;padding:6px 8px;overflow:hidden;font:inherit;white-space:pre-wrap}
.t363 .pager .st{padding:0 8px;white-space:pre}
.t363.win .pager{background:#0c0c0c;color:#ccc;font:14px Consolas,monospace}
.t363.unix .pager{background:#300a24;color:#fff;font:14px "Ubuntu Mono","DejaVu Sans Mono",monospace;line-height:1.25}
.t363.mac .pager{background:#fff;color:#000;font:12px Menlo,"DejaVu Sans Mono",monospace;line-height:1.3}
.t363 .pager .st{background:currentColor}.t363 .pager .st span{filter:invert(1)}
.t363.unix .pager .st,.t363.mac .pager .st{background:none}.t363.unix .pager .st span{background:#fff;color:#300a24;filter:none}.t363.mac .pager .st span{background:#000;color:#fff;filter:none}
.t363 .pager b{font-weight:bold}
.t363.unix .abas363{display:flex;align-items:center;gap:6px;background:#2b2b2b;color:#ddd;font:12px Ubuntu,"DejaVu Sans",sans-serif;padding:3px 6px;border-bottom:1px solid #1a1a1a}
.t363.unix .abas363 button{background:#3a3a3a;color:#eee;border:0;border-radius:5px;padding:2px 8px;cursor:pointer}.t363.unix .abas363 button:hover{background:#4a4a4a}
.t363.unix .abas363 .tt363{flex:1;text-align:center;font-weight:600}
`;
  const COR_CMD = ['#0c0c0c', '#0037da', '#13a10e', '#3a96dd', '#c50f1f', '#881798', '#c19c00', '#cccccc', '#767676', '#3b78ff', '#16c60c', '#61d6d6', '#e74856', '#b4009e', '#f9f1a5', '#f2f2f2'];

  function render(c, j, extra, ctx) {
    const so = ctx.CONF.so, win = so === 'win', st = novoEstado(ctx), P = ctx.P;
    c.style.padding = '0';
    c.innerHTML = '<style>' + CSS + '</style><div class="t363 ' + so + '">' + (so === 'unix' ? '<div class="abas363"><button title="Nova aba / nova janela">＋</button><span class="tt363"></span><button title="Pesquisar (Ctrl+Shift+F)">🔍</button><button title="Menu">☰</button></div>' : '') + '<div class="term" tabindex="-1"></div></div>';
    const box = c.querySelector('.t363'), t = c.querySelector('.term');
    const tt = j.el.querySelector('.tt');
    const tituloPadrao = () => (win ? 'Prompt de Comando' : so === 'mac' ? 'usuario — -zsh — ' + (st.colunas || 80) + '×' + (st.linhas || 24) : 'usuario@' + host(ctx).toLowerCase() + ': ' + caminhoTxt(ctx, st, st.un, st.dir));
    const atualizarTitulo = () => { const tx = st.titulo || tituloPadrao(); if (tt) tt.textContent = (win ? '⌨️  ' : '') + tx; const a = c.querySelector('.tt363'); if (a) a.textContent = tx; };
    t.appendChild(document.createTextNode(win ? 'Vitral OS [versão 11.0.2610]\n(c) Vitral. Sistema simulado. Todos os direitos reservados.\n\n' : so === 'mac' ? 'Last login: ' + new Date().toDateString() + ' on ttys000\n' : 'Bem-vindo ao Raiz OS 24.04 LTS (GNU/Linux 6.10.0-sim x86_64)\n\n * Documentação:  digite help ou man <comando>\n\n'));
    const linha = document.createElement('div'); linha.className = 'lin363'; const pr = document.createElement('span'); pr.className = 'pr'; const inp = document.createElement('input'); inp.type = 'text'; inp.spellcheck = false; inp.autocomplete = 'off'; linha.append(pr, inp); t.appendChild(linha);
    const esc = (s) => String(s).replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]));
    const promptHTML = () => { const p = promptTxt(ctx, st); if (so !== 'unix') return esc(p); const m = /^(.*?):(.*)\$ $/.exec(p); return m ? '<span class="u">' + esc(m[1]) + '</span>:<span class="p">' + esc(m[2]) + '</span>$ ' : esc(p); };
    const pintarPrompt = () => { pr.innerHTML = promptHTML(); atualizarTitulo(); };
    const escrever = (s, cores) => { const d = document.createElement('div'); const txt = String(s); if (cores && /[\u0001\u0002]/.test(txt)) d.innerHTML = esc(txt).replace(/\u0001([^\u0002]*)\u0002/g, '<span class="dir">$1</span>'); else d.textContent = txt.replace(/[\u0001\u0002]/g, '') || '\u00a0'; linha.before(d); t.scrollTop = t.scrollHeight; };
    const ecoar = (cmd) => { const d = document.createElement('div'); d.innerHTML = (st.ecoOff ? '' : promptHTML()) + esc(cmd); linha.before(d); };
    const aplicarCor = () => { if (!st.cor) { t.style.background = ''; t.style.color = ''; inp.style.color = ''; return; } t.style.background = COR_CMD[parseInt(st.cor[0], 16)]; t.style.color = COR_CMD[parseInt(st.cor[1], 16)]; inp.style.color = 'inherit'; };
    const linhasTela = () => { const lh = parseFloat(getComputedStyle(t).lineHeight) || 17; return Math.max(5, Math.floor((t.clientHeight - 12) / lh)); };
    st.linhas = 25; st.colunas = 80;
    /* seleção, copiar/colar, menu do sistema (361ª) */
    if (window.Terminal361) { try { Terminal361.ligar({ j, t, inp, SR: ctx.raiz && ctx.raiz.getRootNode ? ctx.raiz.getRootNode() : document, win, fechar: () => { const x = j.el.querySelector('.x'); if (x) x.click(); }, escrever: (s2) => escrever(s2), barraTarefas: () => { /* o botão de minimizar atualiza a barra */ } }); } catch (e) { console.warn('[Terminal363J]', e); } } else t.addEventListener('mousedown', () => setTimeout(() => inp.focus(), 0));
    /* o tema padrão do 361ª (preto) vale para o Vitral; Raiz e Pomar usam o visual próprio (GNOME Terminal / Terminal do macOS) enquanto o padrão não for mudado em Propriedades */
    const P361 = window.Terminal361 && Terminal361.PADROES; if (!win && (!P361 || (P361.fundo === '#0c0c0c' && P361.texto === '#cccccc'))) { ['background', 'color', 'fontSize'].forEach((k) => { t.style[k] = ''; }); inp.style.color = ''; inp.style.caretColor = ''; inp.style.fontSize = ''; }
    t.addEventListener('click', () => { if (!String((ctx.raiz && ctx.raiz.getRootNode && ctx.raiz.getRootNode().getSelection ? ctx.raiz.getRootNode().getSelection() : window.getSelection()) || '')) inp.focus(); });
    pintarPrompt(); setTimeout(() => inp.focus(), 50);
    let ocupado = false, hi = 0; const hist = [];
    /* ── pausa "Pressione qualquer tecla para continuar. . ." (cmd.exe) e "--Mais--" ── */
    function pausar(msg, fim) { ocupado = true; const d = document.createElement('div'); d.className = 'pausa'; d.textContent = msg; linha.before(d); t.scrollTop = t.scrollHeight; pr.textContent = ''; inp.value = ''; inp.focus(); const k = (e) => { e.preventDefault(); e.stopImmediatePropagation(); inp.removeEventListener('keydown', k, true); const cancelar = e.ctrlKey && (e.key === 'c' || e.key === 'C'); if (msg.startsWith('--')) d.remove(); else d.textContent = msg; ocupado = false; fim(cancelar ? 'c' : e.key); }; inp.addEventListener('keydown', k, true); }
    function paginarInline(L, mais, cores, fim) {
      let i = 0; const passo = () => { const n = linhasTela() - 1; const ate = Math.min(L.length, i + n); for (; i < ate; i++) escrever(L[i], cores); if (i >= L.length) { fim(); return; } pausar(mais ? '-- Mais (' + Math.round(100 * i / L.length) + '%) --' : 'Pressione qualquer tecla para continuar. . .', (k) => { if (k === 'c' || (mais && (k === 'q' || k === 'Q'))) { if (k === 'c') escrever('^C'); fim(); return; } if (mais && k === 'Enter') { escrever(L[i++], cores); if (i >= L.length) fim(); else passo2(); return; } passo(); }); };
      const passo2 = () => pausar('-- Mais (' + Math.round(100 * i / L.length) + '%) --', (k) => { if (k === 'c' || k === 'q' || k === 'Q') { fim(); return; } if (k === 'Enter') { escrever(L[i++], cores); if (i >= L.length) fim(); else passo2(); return; } passo(); });
      passo();
    }
    /* ── paginador tipo less/man em tela cheia (Raiz e Pomar) ── */
    function pager(L, titulo, fim) {
      ocupado = true; const pg = document.createElement('div'); pg.className = 'pager'; pg.innerHTML = '<pre></pre><div class="st"><span></span></div>'; box.appendChild(pg);
      const pre = pg.querySelector('pre'), stl = pg.querySelector('.st span'); let topo = 0, busca = null;
      const n = () => { const lh = parseFloat(getComputedStyle(pre).lineHeight) || 17; return Math.max(4, Math.floor((pre.clientHeight - 10) / lh)); };
      const neg = (s) => esc(s).replace(/^([A-ZÇÃÕÉ][A-ZÇÃÕÉ ]{2,})$/, '<b>$1</b>');
      const desenhar = () => { const k = n(); topo = Math.max(0, Math.min(topo, Math.max(0, L.length - k))); pre.innerHTML = L.slice(topo, topo + k).map(neg).join('\n') + (topo + k > L.length ? '\n' + '~\n'.repeat(Math.max(0, topo + k - L.length - 1)) : ''); const fimTxt = topo + k >= L.length; stl.textContent = titulo ? ' ' + titulo + ' line ' + (topo + 1) + (fimTxt ? '/' + L.length + ' (END)' : '') + ' (press h for help or q to quit)' : (fimTxt ? '(END)' : ':'); };
      desenhar(); inp.value = ''; pr.textContent = ''; inp.focus();
      const sair = () => { inp.removeEventListener('keydown', k, true); pg.remove(); ocupado = false; fim(); };
      const k = (e) => {
        e.preventDefault(); e.stopImmediatePropagation(); const kk = e.key, pgN = n();
        if (busca != null) { if (kk === 'Enter') { const re = busca.toLowerCase(); const i = L.findIndex((l, ii) => ii > topo && l.toLowerCase().includes(re)); if (i >= 0) topo = i; busca = null; desenhar(); } else if (kk === 'Escape') { busca = null; desenhar(); } else if (kk === 'Backspace') { busca = busca.slice(0, -1); stl.textContent = '/' + busca; } else if (kk.length === 1) { busca += kk; stl.textContent = '/' + busca; } return; }
        if (kk === 'q' || kk === 'Q' || (e.ctrlKey && (kk === 'c' || kk === 'C'))) { sair(); return; }
        if (kk === ' ' || kk === 'f' || kk === 'PageDown' || kk === 'z') topo += pgN; else if (kk === 'b' || kk === 'PageUp' || kk === 'w') topo -= pgN; else if (kk === 'Enter' || kk === 'j' || kk === 'ArrowDown' || kk === 'e') topo += 1; else if (kk === 'k' || kk === 'ArrowUp' || kk === 'y') topo -= 1; else if (kk === 'g' || kk === 'Home') topo = 0; else if (kk === 'G' || kk === 'End') topo = L.length; else if (kk === 'd') topo += Math.floor(pgN / 2); else if (kk === 'u') topo -= Math.floor(pgN / 2); else if (kk === '/') { busca = ''; stl.textContent = '/'; return; } else if (kk === 'h' || kk === 'H') { stl.textContent = ' Espaço/f: avança  b: volta  Enter/j: linha  k: linha acima  g/G: início/fim  /texto: busca  q: sai '; return; }
        desenhar();
      };
      inp.addEventListener('keydown', k, true); pg.addEventListener('mousedown', (e) => { e.preventDefault(); inp.focus(); }); pg.addEventListener('wheel', (e) => { topo += e.deltaY > 0 ? 3 : -3; desenhar(); e.preventDefault(); }, { passive: false });
    }
    function mostrar(r, fim) {
      if (!r) { fim(); return; } if (r.limpar) { while (linha.previousSibling) linha.previousSibling.remove(); }
      if (r.sair) { const x = j.el.querySelector('.x'); if (x) x.click(); return; }
      if (r.titulo != null && !r.pager) st.titulo = r.titulo || null; if (r.cor) aplicarCor();
      const L = r.linhas || [];
      if (r.pausa) { pausar('Pressione qualquer tecla para continuar. . .', () => fim()); return; }
      if (r.pager && !win) { pager(L.map((x) => String(x).replace(/[\u0001\u0002]/g, '')), r.titulo, fim); return; }
      if ((r.paginar || r.pager) && L.length > linhasTela() - 1) { paginarInline(L, r.mais || (r.pager && !win), r.cores, fim); return; }
      if (r.atraso) { linha.style.visibility = 'hidden'; let i = 0; const prox = () => { if (i < L.length) { escrever(L[i++], r.cores); setTimeout(prox, r.atraso); } else { linha.style.visibility = ''; fim(); } }; prox(); return; }
      L.forEach((x) => escrever(x, r.cores)); fim();
    }
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation(); if (ocupado) { e.preventDefault(); return; }
      if (e.key === 'ArrowUp') { if (hi > 0) inp.value = hist[--hi] || ''; e.preventDefault(); return; }
      if (e.key === 'ArrowDown') { if (hi < hist.length) inp.value = hist[++hi] || ''; e.preventDefault(); return; }
      if (e.key === 'Tab') { e.preventDefault(); completar(); return; }
      if (e.ctrlKey && (e.key === 'l' || e.key === 'L') && !win) { e.preventDefault(); while (linha.previousSibling) linha.previousSibling.remove(); return; }
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && !inp.selectionEnd) { ecoar(inp.value + '^C'); inp.value = ''; return; }
      if (e.key !== 'Enter') return;
      const cmd = inp.value; inp.value = ''; ecoar(cmd); if (cmd.trim()) { hist.push(cmd); hi = hist.length; }
      if (!cmd.trim()) { if (win) escrever(''); pintarPrompt(); return; }
      let r; try { r = executar(ctx, st, cmd); } catch (er) { console.warn('[Terminal363J]', er); r = { linhas: ['Erro: ' + er.message] }; }
      ocupado = true; pr.textContent = '';
      mostrar(r, () => { ocupado = false; if (win && !(r && r.limpar)) escrever(''); pintarPrompt(); inp.focus(); t.scrollTop = t.scrollHeight; });
    });
    /* Tab completa nomes de arquivos e pastas da pasta atual */
    function completar() {
      const v = inp.value, m = /(\S*)$/.exec(v), parte = m[1].replace(/^["']/, ''); const i = Math.max(parte.lastIndexOf('/'), win ? parte.lastIndexOf('\\') : -1); const base = i >= 0 ? parte.slice(0, i + 1) : '', ini = i >= 0 ? parte.slice(i + 1) : parte;
      const d = base ? resolver(ctx, st, base) : { un: st.un, dir: st.dir }; if (d.erro) return; const c = conteudo(P, d.un, d.dir), cands = c.pastas.map((p) => p + (win ? '' : '/')).concat(c.arqs.map((x) => x.nome)).filter((x) => (win ? x.toLowerCase().startsWith(ini.toLowerCase()) : x.startsWith(ini)));
      if (cands.length === 1) { let novo = base + cands[0]; if (/\s/.test(novo)) novo = '"' + novo + '"'; inp.value = v.slice(0, v.length - m[1].length) + novo; }
      else if (cands.length > 1 && !win) { ecoar(v); escrever(cands.join('  ')); pintarPrompt(); }
    }
    j.salvarEstado = () => ({});
    const ro = window.ResizeObserver ? new ResizeObserver(() => { const lh = parseFloat(getComputedStyle(t).lineHeight) || 17, cw = (parseFloat(getComputedStyle(t).fontSize) || 14) * 0.6; st.linhas = Math.max(5, Math.floor(t.clientHeight / lh)); st.colunas = Math.max(20, Math.floor((t.clientWidth - 16) / cw)); if (so === 'mac') atualizarTitulo(); }) : null; if (ro) { ro.observe(t); const f0 = j.fim; j.fim = () => { ro.disconnect(); clearTimeout(st.tDesl); if (f0) f0(); }; }
  }

  OSComum.substituirApp('terminal', { titulo: 'Terminal', icone: '⌨️', w: 680, h: 420, multi: true, render });
  window.Terminal363J = { executar, exec, novoEstado, resolver, promptTxt, ajudaWin, LISTA_WIN, DET_WIN, MAN, paginaMan, dataDe, tocar, conteudo, args, dividir };
})();
