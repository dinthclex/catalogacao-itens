# Compor a versão de produção

Junta e otimiza um projeto web para publicar, com o Vite. O projeto original só é lido; o resultado sai na pasta `dist`, na raiz dele.

É preciso ter o [Node.js](https://nodejs.org) 22.12 ou mais novo (ou 20.19, da linha 20). A primeira vez baixa o Vite e precisa de internet.

| Modo | Windows | Linux e macOS |
|---|---|---|
| Direto | dois cliques em `compilar-producao.bat` | `sh compilar-producao.sh` |
| Com perguntas | `compilar-producao.bat --menu` | `sh compilar-producao.sh --menu` |
| Programa com janela | `abrir-programa.bat` | `sh abrir-programa.sh` |
| Página interativa | `abrir-pagina.bat` | `sh abrir-pagina.sh` |
| Vite direto | `npx vite build --config vite.config.js` | o mesmo |

A página também abre com dois cliques em `pagina/index.html`, só para consultar e montar o comando.

Todas as opções: `--ajuda`. Só olhar o projeto: `--analisar`. Abrir o resultado num servidor local: `--servir`.
Outro projeto: `--projeto=C:\pasta\do\site`.

## Perfis
Cada arquivo de `projetos/` guarda as opções de um projeto. Além das opções da tela, um perfil aceita:
- `listas`: arquivos do projeto que guardam a lista dos próprios arquivos e precisam ser refeitos;
- `ajustes`: trocas de texto feitas só na cópia (`arquivo`, `de`, `para`, `motivo`). Se o trecho não for achado, a composição avisa e segue.

`pagina/perfil.js` é uma cópia de `projetos/catalogacao-itens.json`. Quem mudar um muda o outro; os testes conferem.

## Como funciona
1. `preparar-entrada.mjs` lê os scripts da página, na ordem. A lista nunca é fixa.
2. `nucleo/pacotes.mjs` junta os scripts comuns. `const`, `let` e `class` do topo continuam valendo para a página toda, um erro num arquivo não para os outros, e quem precisa achar a própria tag fica de fora.
3. O Vite cuida do CSS e dos módulos ES.
4. `nucleo/plugin.mjs` copia os outros arquivos, `nucleo/offline.mjs` acerta o service worker e `nucleo/conferir.mjs` confere.

## Limites
- A pasta de saída é esvaziada a cada composição (menos `.git`), mas só se tiver a marca `.compor.json`.
- Senhas e chaves (`.env`, `.pem`, `.key`, `config.php`) nunca são copiadas.
- Scripts comuns não são traduzidos para navegadores antigos.
- Nomes de arquivo em mensagens de erro passam a ser os dos pacotes. Para depurar, use `--compactar=nada` ou `--mapas`.

Testes: `npm run testar`.
