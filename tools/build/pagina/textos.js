/* pagina/textos.js: os textos dos modos de usar, dos lugares para publicar e das dúvidas */
window.TEXTOS = {
  niveis: {
    nada: 'Os arquivos são só encostados um no outro. O const do topo vira um nome declarado no início do pacote: no original, um script podia perguntar por ele antes de existir sem dar erro, e isso precisa continuar valendo.',
    seguro: 'Saem comentários e espaços. Nenhum nome muda, então código que lê o próprio texto, monta trabalhadores (Web Workers) ou aparece no console continua igual. É o nível padrão.',
    sintaxe: 'Trechos são reescritos numa forma mais curta que dá o mesmo resultado. Funções que só rodam uma vez podem ser desmontadas.',
    completo: 'Os nomes de dentro das funções também encurtam. Os nomes que a página toda enxerga, como Config e total, não mudam, porque outro script pode depender deles.'
  },
  modos: [
    { id: 'win', rotulo: 'Windows: dois cliques (.bat)', titulo: 'compilar-producao.bat', passos: ['Abra a pasta tools\\build do projeto.', 'Dê dois cliques em compilar-producao.bat. Na primeira vez ele baixa o Vite sozinho.', 'Quando aparecer Pronto, o resultado está na pasta dist, na raiz do projeto.', 'Para mudar opções, abra um terminal nessa pasta e escreva as opções depois do nome, ou use --menu para responder perguntas.'], cmd: ['compilar-producao.bat', 'compilar-producao.bat --menu', 'compilar-producao.bat --zip --conferir=navegador'] },
    { id: 'nix', rotulo: 'Linux e macOS: terminal (.sh)', titulo: 'compilar-producao.sh', passos: ['Abra um terminal na pasta tools/build do projeto.', 'Rode o comando com sh na frente; assim não é preciso dar permissão de execução.', 'O resultado fica na pasta dist, na raiz do projeto.'], cmd: ['sh compilar-producao.sh', 'sh compilar-producao.sh --menu', 'sh compilar-producao.sh --projeto=/caminho/de/outro/site --saida=publicar'] },
    { id: 'prog', rotulo: 'Programa com janela (qualquer sistema)', titulo: 'abrir-programa', passos: ['No Windows, dê dois cliques em abrir-programa.bat. No Linux e no macOS, rode sh abrir-programa.sh.', 'Escolha o perfil, ou comece do zero e procure a pasta do seu projeto.', 'Analisar mostra o que existe no projeto e sugere opções. Compor grava o resultado.', 'Salvar perfil guarda as opções para a próxima vez.'], nota: 'A janela usa o Chrome, o Edge, o Brave ou o Chromium que já estiver no computador. Sem nenhum deles, o programa abre numa aba do navegador padrão.', foto: 'programa.webp', cmd: ['abrir-programa.bat', 'sh abrir-programa.sh'] },
    { id: 'pag', rotulo: 'Esta página, ligada à ferramenta', titulo: 'abrir-pagina', passos: ['Rode abrir-pagina.bat no Windows ou sh abrir-pagina.sh no Linux e no macOS.', 'A página abre no navegador com o botão Compor agora funcionando.', 'Deixe a janela de texto aberta enquanto usar.'], nota: 'A ferramenta só atende este computador, e com uma chave nova a cada abertura. Outros sites e outros aparelhos da rede não conseguem usá-la.', cmd: ['abrir-pagina.bat', 'sh abrir-pagina.sh'] },
    { id: 'vite', rotulo: 'Vite direto (npx)', titulo: 'npx vite build', passos: ['Na pasta tools/build, rode npm ci uma vez.', 'Chame o Vite com o arquivo de configuração daqui.', 'Outras opções entram pela variável COMPOR_OPCOES, em JSON; o perfil, por COMPOR_PERFIL.'], cmd: ['npx vite build --config vite.config.js'] },
    { id: 'acao', rotulo: 'GitHub Actions (automático)', titulo: 'A cada envio, publicar no GitHub Pages', passos: ['No repositório, em Settings, Pages, escolha GitHub Actions como origem.', 'Crie o arquivo ao lado em .github/workflows/publicar.yml.', 'A cada envio para a ramificação main, o GitHub compõe e publica. A pasta dist não precisa ir para o repositório.'], codigo: `name: Publicar
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  publicar:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: sh tools/build/compilar-producao.sh
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - uses: actions/deploy-pages@v4` }
  ],
  lugares: [
    { rotulo: 'GitHub Pages', passos: ['Deixe ligado Preparar para o GitHub Pages.', 'O jeito mais simples é o modo GitHub Actions, acima.', 'Sem ele: envie o conteúdo de dist para uma ramificação, como gh-pages, e escolha essa ramificação em Settings, Pages.'], nota: 'O GitHub Pages recusa arquivos com mais de 100 MB e pede sites de até 1 GB.' },
    { rotulo: 'Netlify ou Cloudflare Pages', passos: ['Em Regras de cache do servidor, escolha Netlify e Cloudflare.', 'Arraste a pasta dist para a área de envio do serviço, ou ligue o repositório e use sh tools/build/compilar-producao.sh como comando e dist como pasta.'], nota: 'Confira no serviço o limite de tamanho por arquivo do seu plano.' },
    { rotulo: 'Servidor próprio (Apache, Nginx, IIS)', passos: ['Copie o conteúdo de dist para a pasta do site.', 'No Apache, gere o .htaccess em Regras de cache do servidor.', 'No Nginx, gere cópias comprimidas e ligue gzip_static.'], nota: 'Para o uso sem internet, o endereço precisa ser https ou localhost.' },
    { rotulo: 'Pasta, pendrive ou rede interna', passos: ['Deixe ligado Funcionar em file:///.', 'Copie a pasta dist inteira.', 'Abra o index.html com dois cliques.'], nota: 'Em file:/// não há service worker, e nem é preciso: os arquivos já estão ali. Os dados que o site guarda no navegador ficam ligados ao endereço, então os da cópia não se misturam com os do original.' }
  ],
  duvidas: [
    ['O projeto original muda?', 'Não. A ferramenta só lê o projeto e grava na pasta de saída. Essa pasta só é esvaziada quando tem a marca de uma composição anterior.'],
    ['Serve para outro projeto?', 'Serve para sites com index.html, com scripts comuns ou módulos ES. Escolha a pasta em Projeto e use Analisar para ver sugestões. Projetos React, Vue ou Svelte precisam de Usar o vite.config do projeto e de Não copiar os outros arquivos.'],
    ['Por que alguns scripts ficam fora dos pacotes?', 'Porque procuram a própria tag na página para descobrir em que pasta estão, ou porque são regravados depois da publicação. O botão Analisar mostra quais e o motivo.'],
    ['O 3D pode ser baixado só quando alguém abre o 3D?', 'Só se o projeto pedir esses arquivos na hora de usar. A ferramenta não adivinha isso em scripts comuns, porque qualquer um deles pode depender de outro já carregado. Arquivos que o projeto já carrega sob demanda continuam assim.'],
    ['Por que não um arquivo só?', 'Dá para fazer, mas o navegador baixa e lê vários pacotes ao mesmo tempo, e uma mudança pequena não obriga a baixar tudo de novo.'],
    ['Alguma coisa quebrou só no composto. E agora?', 'Componha com a compactação em Nenhuma. Se funcionar, o problema está na compactação. Se não, ponha o script suspeito em Scripts que ficam de fora. A conferência no navegador compara os erros do original e do composto.']
  ]
};
